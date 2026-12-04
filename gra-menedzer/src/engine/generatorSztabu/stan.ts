// Stan sztabu i personelu klubu gracza (`s.personel`, opcjonalny — stare zapisy dostają go leniwie): budowa z obecnego
// sztabu (`Klub.sztab`), z ludzi „Życia klubu” (kierownik, lekarz, masażysta, kitman, gospodarz, rzecznik…) i z obsady
// szczebla; synchronizacja lustra `Klub.sztab` (gwiazdki z atrybutów) i cache dla innych modułów (premie, koszt, braki).
import { osobyKlubu } from "../generatorZyciaKlubu/ludzie";
import { Los } from "../generatorSwiata/los";
import { brakiLicencyjne as brakiEtatow } from "../sztab";
import { wymaganaLicencja } from "../licencje";
import type { Pracownik, RolaSztabu, StanGry } from "../types";
import { funkcjeLaczone, obsadaSzczebla, wymogiPersonelu } from "./obsada";
import { kontekstKlubu, nowyCzlonek, poziomZAtr, zOsobyKlubu, zPracownika, Z_ZYCIA, kwZJakosci, pensjaRoli } from "./osoby";
import { DEF, licencjaZKw, nazwaRoli, Z_RDZENIA } from "./role";
import type { CzlonekSztabu, RolaPersonelu, StanPersonelu } from "./typy";
import { imieINazwisko } from "../odmiana";

let wylaczony = false;
/** Wyłączenie modułu (laboratorium dryfu: porównanie „przed/po”). */
export function ustawPersonel(wl: boolean) { wylaczony = !wl; }
export const personelAktywny = () => !wylaczony;

const RDZEN_Z: Partial<Record<RolaPersonelu, RolaSztabu>> = { asystent: "asystent", bramkarzy: "bramkarzy", fizjo: "fizjo", kondycja: "kondycja", analityk: "analityk", szefSkautingu: "skaut" };
export const rdzenRoli = (r: RolaPersonelu) => RDZEN_Z[r];

/** Lustro osoby w `Klub.sztab` (etat widziany przez resztę gry). */
export function doPracownika(c: CzlonekSztabu, poprzedni?: Pracownik): Pracownik {
  return {
    ...(poprzedni ?? {}), id: c.id, dna: c.dna, imie: c.imie, nazwisko: c.nazwisko, rola: c.rdzen, poziom: poziomZAtr(c.atr), pensja: c.pensja,
    wiek: c.wiek, kontraktTyp: c.forma === "spolecznie" ? "amator" : c.forma === "zlecenie" || c.forma === "zaMecz" || c.forma === "dyzur" ? "polprofesjonalny" : "zawodowy",
    kontraktDo: c.umowaDo, lata: poprzedni?.lata ?? Math.max(1, c.wiek - 28), ...(c.kraj ? { kraj: c.kraj, polski: c.polski } : {}),
  };
}

/** Odczyt bez tworzenia (null, gdy brak albo inny klub). */
export function personelOdczyt(s: StanGry): StanPersonelu | null {
  const p = s.personel;
  return p && p.klubId === s.mojKlub ? p : null;
}

/** Stan personelu klubu gracza (tworzy przy pierwszym użyciu i po zmianie klubu). */
export function stanPersonelu(s: StanGry): StanPersonelu {
  const p = s.personel;
  if (p && p.klubId === s.mojKlub) return p;
  const nowy = zbudujPersonel(s, p ?? null);
  s.personel = nowy;
  synchronizuj(s);
  return nowy;
}

function zbudujPersonel(s: StanGry, poprzedni: StanPersonelu | null): StanPersonelu {
  const k = s.kluby[s.mojKlub];
  const st: StanPersonelu = { v: 1, klubId: k.id, osoby: [], decyzje: [], dziennik: [], typer: {}, pamiec: {}, bonus: {}, kosztKolejki: 0, brakiLicencji: [] };
  const ctx = kontekstKlubu(k);
  const los = new Los("obsada", k.id, s.sezon);
  let ludzie: ReturnType<typeof osobyKlubu> = [];
  try { ludzie = osobyKlubu(s, k.id); } catch { /* bardzo stary zapis */ }
  const uzyte = new Set<string>();
  // 1) etaty Klub.sztab — te same osoby
  for (const [rola, pr] of Object.entries(k.sztab ?? {}) as [RolaSztabu, Pracownik | undefined][]) {
    if (!pr) continue;
    const c = zPracownika(s, ctx, Z_RDZENIA[rola], pr); c.rdzen = rola;
    st.osoby.push(c); uzyte.add(c.rola);
  }
  // 2) obsada szczebla (osoby z „Życia klubu” mają pierwszeństwo — ta sama twarz w rozmowach)
  for (const m of obsadaSzczebla(k.poziom)) {
    if (RDZEN_Z[m.rola]) continue; // etaty główne istnieją tylko w Klub.sztab (sztab.ts: roleDlaPoziomu) — tu tylko lustro
    if (uzyte.has(m.rola) && (m.ile ?? 1) <= 1) continue;
    const ile = m.ile ?? 1;
    for (let i = 0; i < ile; i++) {
      if (!los.szansa(m.szansa)) continue;
      const zz = i === 0 ? ludzie.find((o) => Z_ZYCIA[o.rola] === m.rola) : undefined;
      const c = zz ? zOsobyKlubu(s, ctx, m.rola, zz, m) : nowyCzlonek(s, ctx, m.rola, `${k.id}:${m.rola}:${i}`, { forma: m.forma, tylkoMecze: m.tylkoMecze, kwMax: m.kwMax, kwMin: m.kwMin });
      if (st.osoby.some((x) => x.id === c.id)) continue;
      st.osoby.push(c); uzyte.add(m.rola);
    }
  }
  // 3) psycholog ze współpracy w planie treningu
  if (s.planTreningu?.psycholog && !uzyte.has("psycholog")) st.osoby.push(nowyCzlonek(s, ctx, "psycholog", `${k.id}:psycholog:wsp`, { forma: "zlecenie", kwMax: 3 }));
  // 4) funkcje łączone (niższe ligi)
  const fl = funkcjeLaczone(k.poziom, new Set(st.osoby.map((o) => o.rola)));
  for (const o of st.osoby) if (fl[o.rola]) o.funkcje = fl[o.rola];
  // 5) zmiana klubu — zaufani ludzie trenera mogą przyjść z nim (decyzje)
  if (poprzedni && poprzedni.klubId !== k.id) {
    const zaufani = poprzedni.osoby.filter((o) => ["asystent", "asystent2", "analityk", "kondycja", "bramkarzy"].includes(o.rola) && (o.zTrenerem || o.relacjaTrener >= 72)).slice(0, 2);
    for (const o of zaufani) st.decyzje.push({
      id: `zt:${o.id}:${s.sezon}`, kod: "zTrenerem", tytul: `${imieINazwisko(o)} chce iść z Tobą`,
      tekst: `${imieINazwisko(o)} (${nazwaRoli(o.rola, o.plec).toLowerCase()}) pracował${o.plec === "K" ? "a" : ""} z Tobą w poprzednim klubie i jest gotow${o.plec === "K" ? "a" : "y"} przejść razem z Tobą. Zarząd nowego klubu zapłaci odprawę obecnej osobie na tym stanowisku.`,
      opcje: [{ kod: "tak", tekst: "Zabieram ze sobą", skutek: "przychodzi z Tobą (zaufanie, ale koszt odprawy)" }, { kod: "nie", tekst: "Zostaje w starym klubie", skutek: "zostajesz ze sztabem nowego klubu" }],
      domyslna: "nie", doDnia: (s.licznikDni ?? 0) + 7, dane: { osoba: JSON.stringify({ ...o, rdzen: undefined }) },
    });
  } else if (!poprzedni && k.poziom <= 6) {
    // start kariery: jeden z asystentów „przyszedł z trenerem” (smaczek + zaufanie)
    const a = st.osoby.find((o) => o.rola === "asystent2") ?? (k.poziom >= 4 ? st.osoby.find((o) => o.rola === "asystent") : undefined);
    if (a && los.szansa(0.5)) { a.zTrenerem = true; a.relacjaTrener = Math.max(a.relacjaTrener, 80); a.smaczki.push({ kod: "zTrenerem", opis: "Przyszedł razem z Tobą — znacie się z kursu trenerskiego i z poprzedniej pracy." }); }
  }
  return st;
}

/** Synchronizacja z `Klub.sztab` (inne moduły zatrudniają/zwalniają etaty) + cache dla reszty gry. */
export function synchronizuj(s: StanGry): void {
  const st = personelOdczyt(s); if (!st) return;
  const k = s.kluby[s.mojKlub]; if (!k) return;
  const ctx = kontekstKlubu(k);
  k.sztab ??= {};
  for (const rola of Object.keys(Z_RDZENIA) as RolaSztabu[]) {
    const pr = k.sztab[rola];
    const c = st.osoby.find((o) => o.rdzen === rola);
    if (!pr && c) { st.osoby = st.osoby.filter((o) => o !== c); continue; } // odszedł (wygasła umowa, zwolnienie poza ekranem Sztab)
    if (pr && (!c || c.id !== (pr.id ?? `${pr.imie}|${pr.nazwisko}`))) {
      if (c) st.osoby = st.osoby.filter((o) => o !== c);
      const nowy = zPracownika(s, ctx, Z_RDZENIA[rola], pr); nowy.rdzen = rola;
      st.osoby = st.osoby.filter((o) => o.id !== nowy.id);
      st.osoby.push(nowy);
    }
  }
  // lustro: gwiazdki i wiek z personelu; umowa i pensja z etatu (sztab.ts przedłuża/zwalnia)
  for (const c of st.osoby) if (c.rdzen) {
    const pr = k.sztab[c.rdzen]!;
    c.pensja = pr.pensja; c.umowaDo = pr.kontraktDo; c.wiek = pr.wiek ?? c.wiek;
    pr.poziom = poziomZAtr(c.atr); pr.dna = c.dna;
  }
  // greenkeeper ↔ moduł murawy (engine/murawa): jego greenkeeper jest źródłem prawdy (zatrudnia, płaci, ocenia murawę)
  const g = s.murawa?.greenkeeper;
  if (g) {
    st.osoby = st.osoby.filter((o) => o.rola !== "greenkeeper" || o.id === g.id);
    let c = st.osoby.find((o) => o.id === g.id);
    if (!c) { c = nowyCzlonek(s, ctx, "greenkeeper", `murawa:${g.id}`, { forma: g.etat === "etat" ? "etat" : g.etat === "pol" ? "zlecenie" : "spolecznie", zrodlo: "murawa" }); st.osoby.push(c); }
    Object.assign(c, { id: g.id, imie: g.imie, nazwisko: g.nazwisko, wiek: g.wiek, dna: g.dna, plec: /a$/.test(g.imie) && !/^(Kuba|Barnaba|Kosma)$/.test(g.imie) ? "K" : "M", pensja: Math.round(g.pensja / 4.3), zrodlo: "murawa" });
    c.atr = { mur: g.um.agronomia, masz: g.um.maszyny, zima: g.um.zima, wod: g.um.koszenie, osz: g.um.organizacja };
  }
  // psycholog ↔ współpraca w planie treningu (generatorTreningu): plan jest źródłem prawdy o współpracy
  const pt = s.planTreningu;
  if (pt) {
    const ps = st.osoby.find((o) => o.rola === "psycholog");
    if (pt.psycholog && !ps) st.osoby.push(nowyCzlonek(s, ctx, "psycholog", `${k.id}:psycholog:${s.sezon}`, { forma: "zlecenie", kwMax: 3 }));
    if (!pt.psycholog && ps) st.osoby = st.osoby.filter((o) => o !== ps);
  }
  przelicz(s, st);
}

/** Jakość robocza osoby (gwiazdki z atrybutów, minus kryzys zadowolenia). */
export function jakosc(c: CzlonekSztabu | undefined): number {
  if (!c) return 0;
  return Math.max(1, poziomZAtr(c.atr) - (c.zadowolenie < 25 ? 1 : 0));
}
export const wRoli = (st: StanPersonelu, r: RolaPersonelu) => st.osoby.filter((o) => o.rola === r);
export const pierwszy = (st: StanPersonelu, r: RolaPersonelu) => st.osoby.find((o) => o.rola === r);
/** Czy rolę ktoś pełni (także jako funkcję łączoną). */
export const pelniona = (st: StanPersonelu, r: RolaPersonelu) => st.osoby.some((o) => o.rola === r || o.funkcje?.includes(r));
/** Ważność licencji trenerskiej: 3 lata od wydania/przedłużenia; przedłużenie wymaga 15 h doszkalania w cyklu. */
export const licencjaWazna = (c: CzlonekSztabu, sezon: number) => !DEF[c.rola].trener || c.licencjaOd == null || sezon <= c.licencjaOd + 3;

/** Premie do poziomu etatów (czytane przez sztab.ts → poziomSztabu bez importu), koszt i braki licencyjne. */
export function przelicz(s: StanGry, st: StanPersonelu): void {
  const k = s.kluby[s.mojKlub];
  const q = (r: RolaPersonelu) => wRoli(st, r).reduce((a, c) => Math.max(a, jakosc(c)), 0);
  const zad = (r: RolaPersonelu, kod: string) => wRoli(st, r).some((c) => c.zadanie === kod);
  const b: StanPersonelu["bonus"] = {};
  if (personelAktywny()) {
    const as2 = q("asystent2");
    b.asystent = (as2 >= 3 || (as2 >= 2 && zad("asystent2", "trening")) ? 1 : 0) + (zad("asystent", "trening") && q("asystent") >= 4 ? 1 : 0);
    const med = 0.4 * q("fizjo2") + 0.2 * q("masazysta") + 0.25 * q("lekarz") * (zad("lekarz", "powroty") ? 1.3 : 1) + 0.1 * q("dietetyk") + (zad("kondycja", "rehab") ? 0.4 : 0);
    b.fizjo = Math.min(2, Math.floor(med / 1.3));
    b.kondycja = (q("dietetyk") >= 3 ? 1 : 0) + (zad("kondycja", "obciazenia") && q("kondycja") >= 3 ? 1 : 0);
    const dron = st.osoby.some((o) => o.rola === "analityk" && o.smaczki.some((x) => x.kod === "dron") && o.zadanie === "dron");
    b.analityk = (zad("asystent", "rywal") || zad("asystent2", "rywal") || zad("szefSkautingu", "rywale") || zad("skaut", "rywale") ? 1 : 0) + (dron ? 1 : 0);
    const skauci = wRoli(st, "skaut").reduce((a, c) => a + (jakosc(c) >= 2 ? 0.5 : 0.25), 0) + (q("dyrektorSportowy") >= 3 ? 0.5 : 0);
    b.skaut = Math.min(2, Math.floor(skauci));
    for (const r of Object.keys(b) as RolaSztabu[]) { b[r] = Math.max(0, Math.min(r === "skaut" ? 2 : 1, b[r] ?? 0)); if (!b[r]) delete b[r]; } // umiarkowanie: personel dopełnia etat, nie zastępuje go
  }
  st.bonus = b;
  // koszt: osoby spoza etatów Klub.sztab (etaty liczy sztab.ts); psycholog płatny w planie treningu
  st.kosztKolejki = personelAktywny() ? st.osoby.filter((c) => !c.rdzen && c.rola !== "psycholog" && c.zrodlo !== "murawa").reduce((a, c) => a + c.pensja, 0) : 0;
  // braki licencyjne (dla ekranu i procedury licencyjnej PZPN)
  const braki: string[] = [];
  for (const w of wymogiPersonelu(k.poziom)) {
    const kand = st.osoby.filter((o) => o.rola === w.rola || (w.zamienniki ?? []).includes(o.rola) || o.funkcje?.includes(w.rola));
    if (!kand.some((o) => o.kw >= w.minKw && licencjaWazna(o, s.sezon)) && w.kat !== "C") braki.push(w.opis);
  }
  try { for (const x of brakiEtatow(s)) braki.push(x.opis); } catch { /* */ }
  for (const c of st.osoby) if (DEF[c.rola].trener && !licencjaWazna(c, s.sezon)) braki.push(`${nazwaRoli(c.rola, c.plec).toLowerCase()} ${c.nazwisko}: licencja wygasła (brak doszkalania)`);
  st.brakiLicencji = [...new Set(braki)];
}

/** Licencja trenerska wymagana od pierwszego trenera na szczeblu klubu gracza (do figuranta i UI). */
export function wymaganaTrenera(s: StanGry): "C" | "B" | "A" | "PRO" {
  const k = s.kluby[s.mojKlub];
  return wymaganaLicencja(k.poziom, s.ligi[k.poziom - 1]?.nazwa, s.sciezka) as "C" | "B" | "A" | "PRO";
}
const RANGA: Record<string, number> = { brak: -1, GC: 0, C: 0, B: 1, A: 2, PRO: 3 };
/** Członkowie sztabu z licencją wystarczającą do prowadzenia drużyny na tym szczeblu (kandydaci na „trenera w protokole”). */
export function zLicencjaPierwszego(s: StanGry, st: StanPersonelu): CzlonekSztabu[] {
  const w = RANGA[wymaganaTrenera(s)];
  return st.osoby.filter((o) => (o.rola === "asystent" || o.rola === "asystent2") && RANGA[licencjaZKw(o.rola, o.kw)] >= w && licencjaWazna(o, s.sezon));
}
export { kwZJakosci, pensjaRoli };

/** Migracja zapisu (ui/zapis.ts): stare zapisy bez personelu — nic (stan powstaje leniwie); uzupełnienie brakujących pól. */
export function migrujPersonel(s: StanGry): void {
  const p = s.personel as Partial<StanPersonelu> | undefined;
  if (!p) return;
  if (!p.klubId || !Array.isArray(p.osoby)) { s.personel = undefined; return; }
  p.v ??= 1; p.decyzje ??= []; p.dziennik ??= []; p.typer ??= {}; p.pamiec ??= {}; p.bonus ??= {}; p.kosztKolejki ??= 0; p.brakiLicencji ??= [];
  for (const o of p.osoby) { o.atr ??= {}; o.smaczki ??= []; o.zadowolenie ??= 60; o.relacjaTrener ??= 50; o.urodziny ??= "01.01"; o.od ??= s.sezon; o.forma ??= "zlecenie"; o.kw ??= 0; }
}
