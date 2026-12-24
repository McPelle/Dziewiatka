// Paczka P5 (punkt 25) — sztab szkoleniowy W CZASIE, jeden mechanizm dla obu karier i dla klubów AI:
//  • rozwój pracowników: doświadczenie podnosi umiejętności (młodsi szybciej, staże i kursy pomagają, niezadowolenie hamuje,
//    po sześćdziesiątce bywa spadek formy zawodowej); licencja/kwalifikacja rośnie WYŁĄCZNIE przez ukończony kurs
//    (zarzadzanie.ts: kursDla/wyslijNaKurs — koszty i długości kursów z licencje.ts) — nigdy „sama z siebie”;
//  • kluby AI (rywale): specjaliści rozwijają się z doświadczeniem i kursami (gwiazdki etatu `Klub.sztab`), a ten, kto
//    przerósł klub (poziom ponad to, na co stać klub danego szczebla), bywa podkupiony przez mocniejszy klub — klub AI
//    zatrudnia następcę (rotacja); tak samo w klubie zawodnika w karierze zawodnika (decyduje klub, nie gracz);
//  • kariera zawodnika: klub zawodnika sam wysyła ludzi na kursy (gdy stać go na to) i sam obsadza wakaty po odejściach —
//    gracz-zawodnik widzi skutki (trening, medycyna, skauting liczą się z tego samego sztabu co u menedżera).
// Wpływ sztabu na trening, urazy i skauting — sztab.ts (poziomSztabu → modRozwoj, modKontuzja, skrocenieKontuzji) dla klubu
// prowadzonego w grze; rownowaga/ (względem standardu szczebla) dla każdego klubu, w tym urazy meczowe rywali (P5).
// Liczby rozwoju to model gry (bez źródła — brak oficjalnych danych o tempie rozwoju pracowników sztabu; patrz docs/LUKI_P5.txt).
import { Los } from "../generatorSwiata/los";
import { dopasujDoBudzetuAI, nowyPracownik, oddajNaRynek, pensjaSztabu, wymogiLicencyjne } from "../sztab";
import { standardSztabu } from "../rownowaga";
import type { Klub, Pracownik, RolaSztabu, StanGry } from "../types";
import { imieINazwisko } from "../odmiana";
import { zLosem, ziarnoZ } from "../losuj";
import { kursDla, wyslijNaKurs } from "./zarzadzanie";
import { personelAktywny, personelOdczyt, przelicz, synchronizuj } from "./stan";
import { nazwaRoli } from "./role";
import type { CzlonekSztabu } from "./typy";

/** Sufit jakości specjalisty, którego klub danego szczebla zatrzyma (to samo co sufit zatrudnienia w sztab.ts). */
export const sufitKlubu = (poziomKlubu: number): number => (poziomKlubu <= 2 ? 5 : poziomKlubu <= 4 ? 4 : poziomKlubu <= 6 ? 3 : 2);
const aktywny = (k?: Klub) => !!k && !k.pozaLiga && !k.pozaPiramida && !k.wycofany;

/** Szansa awansu o stopień w sezonie (specjalista klubu AI): wiek i doświadczenie. */
export function szansaRozwojuAI(p: Pick<Pracownik, "wiek" | "lata" | "poziom">): number {
  const w = p.wiek ?? 45;
  const baza = w <= 38 ? 0.2 : w <= 48 ? 0.12 : w <= 56 ? 0.06 : 0;
  return p.poziom >= 5 ? 0 : baza * ((p.lata ?? 5) <= 3 ? 1.2 : 1);
}

/** MODEL GRY (sesja 5, P1 — decyzja koordynatora, wariant a): szansa w sezonie, że specjalista 5★ NA sufitie klubu (szczeble
 *  1–2, sufit 5★) WYJDZIE z piramidy — do klubu za granicą, do sztabu reprezentacji albo na przerwę bez klubu (rynek).
 *  Bez tego rozwój AI (szansaRozwojuAI, +1★) nie miał przeciwwagi tam, gdzie nikt nie przerasta sufitu: standard
 *  Ekstraklasy/I ligi rósł o +0,4–0,6★ w 10 sezonów, a przejście do innego klubu piramidy (pierwsza wersja P1) niczego nie
 *  zmieniało — jakość zostawała w szczeblu. 12% — decyzja (10–15%); liczba modelowa, bez źródła. */
export const SZANSA_ODEJSCIA_NA_SUFICIE = 0.12;
/** Szansa podkupienia specjalisty ponad sufit klubu (przerósł klub). */
export const SZANSA_PODKUPIENIA_PONAD_SUFIT = 0.35;

/** Poziom następcy TYPOWY dla szczebla: standard szczebla (średnia AI, rownowaga/standardSztabu) zaokrąglony losowo
 *  (część ułamkowa = szansa na wyższy), w granicach 1–sufit, nie niżej niż minimum licencyjne. */
function poziomTypowy(s: StanGry, k: Klub, rola: RolaSztabu, los: Los): number {
  const st = standardSztabu(s, k.poziom, rola) || 1;
  const p = Math.floor(st) + (los.f() < st - Math.floor(st) ? 1 : 0);
  const min = wymogiLicencyjne(k.poziom).find((w) => w.rola === rola)?.minPoziom ?? 1;
  return Math.max(min, Math.max(1, Math.min(sufitKlubu(k.poziom), p)));
}

/** Specjaliści poza piramidą, których czas minął, wracają jako kandydaci na rynek sztabu (ta sama osoba: id, imię, historia). */
function powrotyZPozaPiramidy(s: StanGry): void {
  const lista = s.sztabPozaPiramida; if (!lista?.length) return;
  const zostaja: Pracownik[] = [];
  for (const p of lista) {
    if ((p.poza?.powrot ?? 0) > s.sezon) { zostaja.push(p); continue; }
    if ((p.wiek ?? 0) >= 64) continue; // w międzyczasie zakończył karierę (jak emerytura w sztabNowySezon)
    oddajNaRynek(s, { ...p, poza: undefined }, false);
  }
  s.sztabPozaPiramida = zostaja;
}

/** Kluby AI (i klub zawodnika w karierze zawodnika — decyduje klub): rozwój i rotacja etatów `Klub.sztab`. Zwraca kronikę. */
export function rozwojSztabuKlubow(s: StanGry): string[] {
  const kron: string[] = [];
  const personelGracza = personelAktywny() && !!personelOdczyt(s);
  for (const p of s.sztabPozaPiramida ?? []) if (p.wiek != null && (p.poza?.od ?? 0) < s.sezon) p.wiek++;
  powrotyZPozaPiramidy(s);
  for (const k of Object.values(s.kluby)) {
    if (!aktywny(k) || !k.sztab) continue;
    const prowadzony = k.id === s.mojKlub;
    if (prowadzony && !s.karieraZawodnika) continue; // menedżer: rozwój przez personel (rozwojPersonelu) i jego decyzje
    if (prowadzony && personelGracza) continue;      // klub zawodnika z pełnym personelem — rozwojPersonelu (lustro przez synchronizuj)
    const sufit = sufitKlubu(k.poziom);
    for (const rola of Object.keys(k.sztab) as RolaSztabu[]) {
      const p = k.sztab[rola]; if (!p) continue;
      const idP = p.id ?? `${p.imie}${p.nazwisko}`;
      const los = new Los("rozwojSztabu", k.id, rola, idP, s.sezon);
      // podkupienie: kto przerósł klub, odchodzi do mocniejszego (wraca na rynek sztabu — nie znika); MODEL GRY (P1): 5★ na
      // sufitie (szczeble 1–2) z szansą 12% wychodzi z piramidy (zagranica / reprezentacja / przerwa) i wraca po 1–3 sezonach
      const ponad = p.poziom > sufit, naSuficie = p.poziom >= 5 && p.poziom === sufit;
      if (ponad ? los.szansa(SZANSA_PODKUPIENIA_PONAD_SUFIT) : naSuficie && los.szansa(SZANSA_ODEJSCIA_NA_SUFICIE)) {
        // 2.1.21 [sztab] W6: następca etatu wymaganego licencją z co najmniej wymaganym minimum (po dopelnijWymogiAI na przełomie
        // nikt inny by tego nie sprawdził do następnego sezonu — klub AI obsadza w terminie od razu)
        const min = wymogiLicencyjne(k.poziom).find((w) => w.rola === rola)?.minPoziom;
        // następca z ziarna (klub, rola, odchodzący, sezon) — ten sam w obu trybach i przy powtórce przełomu; na sufitie (P1)
        // poziom TYPOWY dla szczebla (standard szczebla), ponad sufit — jak dotąd (o stopień niżej, w roli wymaganej)
        const poz = naSuficie ? poziomTypowy(s, k, rola, los) : min ? Math.max(min, Math.min(sufit, p.poziom - 1)) : undefined;
        const nast = zLosem({ ziarno: ziarnoZ(`nastepcaSztabu|${k.id}|${rola}|${idP}|${s.sezon}`) },
          () => nowyPracownik(s, rola, k.poziom, poz != null ? { poziom: poz } : {}));
        if (min && nast.poziom < min) { nast.poziom = min; nast.pensja = pensjaSztabu(min, k.poziom); }
        k.sztab[rola] = dopasujDoBudzetuAI(s, k, rola, nast); // hak finansów (S6): klub nie podpisuje umowy ponad stan kasy
        let dokad = "do mocniejszego klubu";
        if (naSuficie) {
          const d = los.z(["zagranica", "reprezentacja", "rynek"] as const);
          (s.sztabPozaPiramida ??= []).push({ ...p, kontraktTyp: undefined, kontraktDo: undefined, poza: { dokad: d, od: s.sezon, powrot: s.sezon + los.int(1, 3) } });
          dokad = d === "zagranica" ? "do klubu za granicą" : d === "reprezentacja" ? "do sztabu reprezentacji" : "na przerwę od pracy w klubie";
        } else oddajNaRynek(s, p, false);
        if (prowadzony) kron.push(`👔 ${imieINazwisko(p)} (${rola}) odchodzi ${dokad} — ${k.nazwa} zatrudnia następcę: ${imieINazwisko(k.sztab[rola]!)}.`);
        continue;
      }
      if (los.szansa(szansaRozwojuAI(p))) {
        p.poziom = Math.min(5, p.poziom + 1);
        p.pensja = Math.max(p.pensja, pensjaSztabu(p.poziom, k.poziom));
        if (prowadzony) kron.push(`🎓 ${imieINazwisko(p)} (${rola}) podniósł kwalifikacje — teraz ${p.poziom}★.`);
      }
    }
  }
  return kron;
}

/** Przyrost umiejętności osoby personelu w sezonie: liczba punktów (może być ujemna po sześćdziesiątce). */
export function przyrostPersonelu(c: Pick<CzlonekSztabu, "wiek" | "zadowolenie" | "staze">, los: Los): number {
  const w = c.wiek;
  let n = w <= 35 ? (los.szansa(0.6) ? 2 : 1) : w <= 50 ? (los.szansa(0.45) ? 1 : 0) : w <= 60 ? (los.szansa(0.2) ? 1 : 0) : (los.szansa(0.25) ? -1 : 0);
  if (n > 0 && (c.staze ?? 0) > 0 && los.szansa(0.3)) n++;
  if (n > 0 && c.zadowolenie < 35 && los.szansa(0.5)) n--;
  return n;
}

/** Personel klubu prowadzonego w grze (obie kariery): rozwój atrybutów z doświadczenia. Kwalifikacje — tylko kursy. */
export function rozwojPersonelu(s: StanGry): string[] {
  if (!personelAktywny()) return [];
  const st = personelOdczyt(s); if (!st) return [];
  const out: string[] = [];
  for (const c of st.osoby) {
    const los = new Los("rozwojPersonelu", c.id, s.sezon);
    const n = przyrostPersonelu(c, los);
    if (!n) continue;
    const klucze = Object.keys(c.atr).sort();
    if (!klucze.length) continue;
    for (let i = 0; i < Math.abs(n); i++) {
      const k = klucze[los.int(0, klucze.length - 1)];
      c.atr[k] = Math.max(1, Math.min(20, c.atr[k] + Math.sign(n)));
    }
    if (n >= 2) out.push(`📈 ${imieINazwisko(c)} (${nazwaRoli(c.rola, c.plec).toLowerCase()}) zrobił${c.plec === "K" ? "a" : ""} duży postęp w pracy — sezon doświadczeń procentuje.`);
  }
  synchronizuj(s); przelicz(s, st);
  return out.slice(0, 2);
}

/** Kariera zawodnika: klub zawodnika (AI) sam wysyła ludzi na kursy, gdy stać go na to (kasa > 4× koszt), najwyżej dwie
 *  osoby na sezon — najpierw ci z najniższą kwalifikacją. Menedżer decyduje sam (zakładka Sztab). Zwraca id wysłanych. */
export function kursyKlubuAI(s: StanGry): string[] {
  if (!s.karieraZawodnika || !personelAktywny()) return [];
  const st = personelOdczyt(s); const k = s.kluby[s.mojKlub]; if (!st || !k) return [];
  const out: string[] = [];
  const kand = st.osoby.filter((c) => !c.kurs && !c.wolontariusz && c.wiek <= 58).map((c) => ({ c, kr: kursDla(s, c) })).filter((x) => x.kr && k.kasa > x.kr.koszt * 4)
    .sort((a, b) => a.c.kw - b.c.kw || a.c.id.localeCompare(b.c.id));
  for (const { c } of kand.slice(0, 2)) if (!wyslijNaKurs(s, c.id)) out.push(c.id); // wiadomość wysyła wyslijNaKurs
  return out;
}

/** Przełom sezonu (sezon.ts, po sztabNowySezon i personelNowySezon): rozwój, rotacja, kursy w KZ. Kronika → wiadomości. */
export function sztabWCzasieNowySezon(s: StanGry): void {
  kursyKlubuAI(s);
  const msg = [...rozwojSztabuKlubow(s), ...rozwojPersonelu(s)];
  for (const t of msg.slice(0, 4)) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t });
}
