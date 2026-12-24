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
import { nowyPracownik, oddajNaRynek, pensjaSztabu, roleDlaPoziomu, wymogiLicencyjne } from "../sztab";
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

/** MODEL GRY (sesja 5, sonda sztabu AI — P1): szansa w sezonie, że specjalista 5★ NA sufitie klubu (szczeble 1–2, sufit 5★)
 *  przejdzie do innego klubu tego szczebla (czołowy klub poprawia sztab; jego dotychczasowy specjalista wraca na rynek).
 *  Bez tego rozwój AI (szansaRozwojuAI, +1★) nie miał przeciwwagi tam, gdzie nikt nie przerasta sufitu: standard
 *  Ekstraklasy/I ligi rósł o +0,3–1★ w 10 sezonów. Przedział decyzji koordynatora 10–15%; 15%, bo przejście w obrębie
 *  szczebla oddaje tylko różnicę „wypchnięty (zwykle 4★) − następca z rynku” (model uproszczony: przy 12% dryf ~+0,2★
 *  w 10 sezonów, przy 15% ~+0,1★). Liczba modelowa, bez źródła (brak danych o rotacji sztabów w Polsce). */
export const SZANSA_ODEJSCIA_NA_SUFICIE = 0.15;
/** Szansa podkupienia specjalisty ponad sufit klubu (przerósł klub). */
export const SZANSA_PODKUPIENIA_PONAD_SUFIT = 0.35;

/** Klub docelowy odejścia: realny klub AI (nie klub prowadzony w grze, nie rezerwa), który specjalistę zatrzyma (sufit ≥ jego
 *  poziom) i ma w tej roli słabszego specjalistę (albo wakat). Ponad sufit — NAJBLIŻSZY wyższy szczebel, który go zatrzyma
 *  (krok w górę, nie od razu Ekstraklasa); na sufitie — ten sam szczebel (inny klub). W puli szczebla wygrywa najmocniejszy
 *  obecny etat poniżej poziomu specjalisty (czołowy klub poprawia sztab). Brak kandydata → brak odejścia (osoba nie znika). */
function klubDocelowy(s: StanGry, od: Klub, rola: RolaSztabu, p: Pracownik, ponad: boolean, los: Los): Klub | undefined {
  const kand = Object.values(s.kluby).filter((b) => aktywny(b) && b.id !== od.id && b.id !== s.mojKlub && !b.rezerwaDla && !!b.sztab
    && (ponad ? b.poziom < od.poziom : b.poziom === od.poziom) && sufitKlubu(b.poziom) >= p.poziom && roleDlaPoziomu(b.poziom).includes(rola)
    && (b.sztab[rola]?.poziom ?? 0) < p.poziom);
  if (!kand.length) return undefined;
  const best = Math.max(...kand.map((b) => b.poziom));
  const naSzcz = kand.filter((b) => b.poziom === best);
  const maks = Math.max(...naSzcz.map((b) => b.sztab![rola]?.poziom ?? 0));
  const pula = naSzcz.filter((b) => (b.sztab![rola]?.poziom ?? 0) === maks).sort((a, b) => a.id.localeCompare(b.id));
  return los.z(pula);
}

/** Kluby AI (i klub zawodnika w karierze zawodnika — decyduje klub): rozwój i rotacja etatów `Klub.sztab`. Zwraca kronikę. */
export function rozwojSztabuKlubow(s: StanGry): string[] {
  const kron: string[] = [];
  const personelGracza = personelAktywny() && !!personelOdczyt(s);
  const przeniesieni = new Set<string>(); // kto w tym sezonie zmienił klub — nie odchodzi drugi raz i nie rozwija się podwójnie
  for (const k of Object.values(s.kluby)) {
    if (!aktywny(k) || !k.sztab) continue;
    const prowadzony = k.id === s.mojKlub;
    if (prowadzony && !s.karieraZawodnika) continue; // menedżer: rozwój przez personel (rozwojPersonelu) i jego decyzje
    if (prowadzony && personelGracza) continue;      // klub zawodnika z pełnym personelem — rozwojPersonelu (lustro przez synchronizuj)
    const sufit = sufitKlubu(k.poziom);
    for (const rola of Object.keys(k.sztab) as RolaSztabu[]) {
      const p = k.sztab[rola]; if (!p) continue;
      const idP = p.id ?? `${p.imie}${p.nazwisko}`;
      if (przeniesieni.has(idP)) continue;
      const los = new Los("rozwojSztabu", k.id, rola, idP, s.sezon);
      // podkupienie: kto przerósł klub, odchodzi do mocniejszego (najbliższy wyższy szczebel); MODEL GRY (P1): 5★ na sufitie
      // (szczeble 1–2) odchodzi z szansą 15% do innego klubu tego szczebla. Osoba przechodzi do REALNEGO klubu (jego dotychczasowy specjalista tej
      // roli wraca na rynek sztabu), a klub zatrudnia następcę z rynku szczebla.
      const ponad = p.poziom > sufit, naSuficie = p.poziom >= 5 && p.poziom === sufit;
      const odchodzi = ponad ? los.szansa(SZANSA_PODKUPIENIA_PONAD_SUFIT) : naSuficie && los.szansa(SZANSA_ODEJSCIA_NA_SUFICIE);
      const cel = odchodzi ? klubDocelowy(s, k, rola, p, ponad, los) : undefined;
      if (cel) {
        // 2.1.21 [sztab] W6: następca etatu wymaganego licencją z co najmniej wymaganym minimum (po dopelnijWymogiAI na przełomie
        // nikt inny by tego nie sprawdził do następnego sezonu — klub AI obsadza w terminie od razu)
        // Na sufitie (P1): następca z rynku szczebla (losowy poziom), podniesiony do minimum licencyjnego — nie „o stopień niżej”,
        // bo wtedy odejście 5★ niczego by nie zmieniało w rolach wymaganych licencją.
        const min = wymogiLicencyjne(k.poziom).find((w) => w.rola === rola)?.minPoziom;
        // następca z ziarna (klub, rola, odchodzący, sezon) — ten sam w obu trybach i przy powtórce przełomu
        const nast = zLosem({ ziarno: ziarnoZ(`nastepcaSztabu|${k.id}|${rola}|${idP}|${s.sezon}`) },
          () => nowyPracownik(s, rola, k.poziom, min && ponad ? { poziom: Math.max(min, Math.min(sufit, p.poziom - 1)) } : {}));
        if (min && nast.poziom < min) { nast.poziom = min; nast.pensja = pensjaSztabu(min, k.poziom); }
        k.sztab[rola] = nast;
        const stary = cel.sztab![rola];
        if (stary) oddajNaRynek(s, stary, false);
        p.pensja = pensjaSztabu(p.poziom, cel.poziom);
        p.kontraktDo = s.sezon + (cel.poziom <= 3 ? los.int(1, 4) : cel.poziom <= 6 ? los.int(1, 3) : los.int(1, 2));
        cel.sztab![rola] = p; przeniesieni.add(idP);
        if (prowadzony) kron.push(`👔 ${imieINazwisko(p)} (${rola}) odchodzi do klubu ${cel.nazwa} — ${k.nazwa} zatrudnia następcę: ${imieINazwisko(k.sztab[rola]!)}.`);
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
