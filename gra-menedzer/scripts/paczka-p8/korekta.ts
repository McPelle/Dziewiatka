// Paczka P8 — „runda 3” skanera: korekta odczytów dla zdjęć PRAWDZIWYCH (reportażowych). Silnik skanera był strojony na
// renderach naszej głowy (runda 2) — na zdjęciach z boiska balans bieli z białek oczu, klasyfikator fryzury i zarostu
// działają słabo (pomiar na przeglądzie ręcznym ok. 160 zdjęć: fryzura „kręcone” u 88% osób, karnacja ±1,4).
// Tu te same cechy obrazu, które liczy skaner (engine/skanerTwarzy: kolory, cechy zarostu), trafiają do modeli
// douczonych na zdjęciach (scripts/paczka-p8/kalibruj.ts → kalibracja-zdjec.json):
//   • karnacja — regresja grzbietowa: kolor skóry przed i po korekcie światła, brwi, włosy + rozkład karnacji kraju (engine/karnacja),
//   • kolor włosów — regresja (czarne → ciemny brąz → jasny brąz → blond),
//   • zarost — klasyfikator skanera (uczSiec/rozklad, ta sama sieć co runda 2): bez zarostu / kilkudniowy / broda / bródka z wąsami,
//   • kształt twarzy — dopasowanie skanera (morfy) + runda 4: tusza i rysy pochodzenia też ze zdjęcia, skala odczytu
//     z kalibracji na renderach o znanych parametrach (kalibruj-ksztalt.ts), bez ściągania ku przeciętnej,
//   • fryzura — runda 4: najczęstszy styl (fryzuraWzoru), nie losowanie z DNA; długości ze zdjęcia nie odczytujemy wiarygodnie.
import { KALIBRACJA, type OpcjeSkanu } from "../../src/engine/skanerTwarzy";
import { opcjeSkanu } from "../../src/ui/skaner/adapter";
import { zakresMorfu } from "../../src/ui/three/twarzParametry";
import type { RolaOsoby } from "../../src/engine/dna";
import { rozklad, type Klasyfikator } from "../../src/engine/skanerTwarzy/cechy";
import { probkaKarnacji } from "../../src/engine/karnacja";
import type { Surowe } from "./twarze";

export interface KalibracjaZdjec {
  wersja: number;
  karnacja: { mu: number[]; sd: number[]; w: number[]; b: number };
  kolorWlosow: { mu: number[]; sd: number[]; w: number[]; b: number };
  zarost: Klasyfikator;
  /** ściągnięcie morfów ku średniej populacji (0..1) */ ksztalt: number;
  /** runda 4: kalibracja odczytu morfów na renderach o znanych parametrach — morf → [średni odczyt, średnia prawdziwa, wzmocnienie, korelacja] */
  proporcje?: Record<string, [number, number, number, number]>;
  /** jakość z walidacji krzyżowej (do raportu) */ ocena: Record<string, number>;
}

/** Rozkład karnacji a priori dla kraju (jak w grze: engine/karnacja) — średnia i udział ciemnej (≥ 4). */
export function priorKraju(kraj: string): { sr: number; pc: number } {
  let s = 7; const R = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
  const a: number[] = Array.from({ length: 3000 }, () => probkaKarnacji(kraj, R));
  return { sr: Math.round(srd(a) * 1000) / 1000, pc: Math.round((a.filter((x) => x >= 4).length / a.length) * 1000) / 1000 };
}

const srd = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const lin = (u: number) => (u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4);
const L = (a: number[]) => a.map((x) => Math.log(lin(x) + 1e-3));
const sr = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

/** Cechy karnacji: kolor skóry po korekcie skanera i przed nią (÷ mnożniki balansu), barwa, brwi/włosy względem skóry, kraj. */
export function cechyKarnacji(s: Surowe, prior: { sr: number; pc: number }): number[] {
  const sk = (s.skora ?? [0.6, 0.45, 0.35]).map(lin), raw = sk.map((x, i) => x / (s.mnoz[i] || 1));
  const br = (s.brwi ?? [0.15, 0.1, 0.08]).map(lin), wl = (s.wlosy ?? s.wlosyPas ?? [0.1, 0.08, 0.06]).map(lin);
  const bi = s.bialka?.length ? s.bialka.map(lin) : null;
  const pc = (s.policzki?.length ? s.policzki : s.skora ?? [0.6, 0.45, 0.35]).map(lin); // skóra policzków bez odblasków (twarze.ts)
  return [...sk.map((x) => Math.log(x + 1e-3)), ...raw.map((x) => Math.log(x + 1e-3)), Math.log(sk[0] / sk[1]), Math.log(sk[2] / sk[1]), Math.log(raw[0] / raw[1]), Math.log(raw[2] / raw[1]),
    Math.log(s.ekspozycja), s.balans ? 1 : 0, ...br.map((x) => Math.log(x + 1e-3)), Math.log(sr(br) / sr(sk)), ...wl.map((x) => Math.log(x + 1e-3)), Math.log(sr(wl) / sr(sk)), s.nasycenie, prior.sr, prior.pc,
    ...pc.map((x) => Math.log(x + 1e-3)), Math.log(pc[0] / pc[1]), Math.log(pc[2] / pc[1]), Math.log(sr(br) / sr(pc)),
    // skóra względem białek oczu (biały punkt odniesienia; brak białek → 0 i flaga)
    bi ? Math.log(sr(pc) / Math.max(0.02, sr(bi))) : 0, bi ? Math.log(pc[1] / Math.max(0.02, bi[1])) : 0, bi ? 1 : 0];
}
/** Cechy koloru włosów. */
export function cechyKoloruWlosow(s: Surowe, prior: { sr: number; pc: number }): number[] {
  const w = (s.wlosy ?? s.wlosyPas ?? [0.1, 0.08, 0.06]).map(lin), sk = (s.skora ?? [0.6, 0.45, 0.35]).map(lin), br = (s.brwi ?? [0.15, 0.1, 0.08]).map(lin);
  const w8 = s.wl8?.length ? s.wl8 : null; // pas nad czołem (twarze.ts wlosyP8): jasność względem skóry, nasycenie
  return [...w.map((x) => Math.log(x + 1e-3)), ...w.map((x, i) => Math.log(x / (s.mnoz[i] || 1) + 1e-3)), Math.log(sr(w) / sr(sk)), ...L(s.brwi ?? [0.15, 0.1, 0.08]), Math.log(sr(br) / sr(sk)), prior.pc, s.nasycenie,
    w8 ? Math.log(Math.max(0.05, w8[1])) : 0, w8 ? w8[7] : 0, w8 ? w8[0] : 0];
}
/** Cechy zarostu: ciemnienie wargi, brody, żuchwy i policzków względem skóry (pomiar skanera, kolory.ts) + kraj.
 *  (Cechy klasyfikatora rundy 2 na zdjęciach z boiska dawały gorszy wynik — walidacja krzyżowa w kalibruj.ts.) */
export const cechyZarostu = (s: Surowe, prior: { sr: number; pc: number }): number[] => [...(s.zar ?? [0, 0, 0, 0]), prior.pc];

/** Fryzura z wzoru (runda 4): długości włosów nie da się wiarygodnie odczytać ze zdjęć z boiska (klasyfikator nie przebił
 *  najczęstszej klasy — kalibruj.ts), więc zamiast losowania z DNA: najczęstszy styl — u ciemnej karnacji krótko przy skórze
 *  (maszynka), u zawodników krótkie boki z grzywką do góry, u trenerów i sędziów krótkie. Dane tekstowe (cechyRealnych:
 *  dredy, loki, długie) mają w grze pierwszeństwo. Zwraca [indeks FRYZURY_EDYTORA, długość]. */
export function fryzuraWzoru(karnacja: number | undefined, rola: string): [number, number] {
  if ((karnacja ?? 0) >= 4.5) return [1, 0.5];
  return rola === "zawodnik" ? [4, 1.5] : [0, 1];
}

const liniowo = (x: number[], m: { mu: number[]; sd: number[]; w: number[]; b: number }) => m.b + x.reduce((a, v, i) => a + m.w[i] * ((v - m.mu[i]) / (m.sd[i] || 1)), 0);
/** Klasy zarostu modelu → pole edytora (NAZWY_ZAROSTU skanera). */
export const ZAROST_KLASY = [0, 1, 2, 4] as const;
/** Kolor włosów: 0 czarne, 1 ciemny brąz, 2 jasny brąz, 3 blond → indeks palety edytora (KOLORY_WLOSOW_EDYTOR). */
// (runda 4: jasny brąz nie może zostać ciemnym — progi przesunięte: 2 = jasny brąz → #7c5a35 / #a27b48, 3 = blond → #cdb07a)
const KOLOR_WLOSOW_EDYTORA = (x: number) => (x < 0.45 ? 0 : x < 0.8 ? 1 : x < 1.15 ? 2 : x < 1.5 ? 3 : x < 1.95 ? 4 : x < 2.5 ? 5 : 6);

/** Odczyt skanera (v) + surowe cechy → parametry do gry. `tylkoKolory` — kształt z DNA (głowa obrócona). */
/** Środki odczytów morfów na zdjęciach-wzorach (średnia, rozrzut; tusza osobno dla trenerów i sędziów). */
export type RefOdczytow = Record<string, { mu: number; sd: number; muInni?: number }>;

export function korekta(v: Record<string, number>, s: Surowe, prior: { sr: number; pc: number }, k: KalibracjaZdjec, rola = "zawodnik", ref?: RefOdczytow, azjata = false): Record<string, number> {
  const o: Record<string, number> = {};
  const kk = KALIBRACJA.ksztalt ?? {};
  // kształt (runda 4): odczyt skanera → skala populacji z kalibracji na renderach (kalibruj-ksztalt.ts) — bez ściągania ku
  // przeciętnej dla cech wyraźnie mierzalnych. Środek: średni odczyt na WSZYSTKICH zdjęciach-wzorach (ref, twarze.ts) — zdjęcia
  // z boiska mają wspólne przesunięcie (perspektywa, światło), które nie jest cechą osoby. Tusza: sportowcy szczuplejsi.
  // Jakość zdjęcia (obrót głowy) zmniejsza wychylenie od przeciętnej.
  const q = Math.max(0.55, Math.min(1, 1 - Math.max(0, Math.abs(s.yaw) - 0.15) * 1.1));
  if (!s.tylkoKolory) for (const [kl, x] of Object.entries(v)) if (kl.startsWith("m_")) {
    const m = kl.slice(2), pr = k.proporcje?.[m], r = ref?.[m];
    const mu = m === "tusza" ? (rola === "zawodnik" ? -0.25 : 0.1) : pr ? pr[1] : kk[m]?.[0] ?? 0;
    const sdPop = m === "tusza" ? 0.3 : m === "afryka" || m === "azja" ? 0.3 : kk[m]?.[1] ?? 0.3;
    const srodek = r ? (m === "tusza" && rola !== "zawodnik" && r.muInni != null ? r.muInni : r.mu) : pr ? pr[0] : mu;
    const g = pr ? Math.min(pr[2], r && r.sd > 1e-3 ? (1.2 * sdPop) / r.sd : 4) : k.ksztalt;
    const y = mu + g * (x - srodek);
    const z = ZAKRESY_DODATKOWE[m] ?? zakresMorfu(m) ?? [-1, 1.2];
    o[kl] = Math.round(Math.max(z[0], Math.min(z[1], mu + (y - mu) * q)) * 100) / 100;
  }
  // stałe dodatkowe (waga, chudy, policzki zapadnięte, czoło) — neutralnie zamiast losowania z DNA; bez kształtu (głowa obrócona)
  // tusza = przeciętna sportowca, nie losowa
  for (const [m, x] of Object.entries(STALE_DODATKOWE)) o["m_" + m] = x;
  if (s.tylkoKolory || o.m_tusza == null) o.m_tusza = rola === "zawodnik" ? -0.25 : 0.1;
  const kolorowe = s.nasycenie >= 0.08 && !!s.skora; // czarno-białe zdjęcie: bez kolorów (z DNA i kraju)
  if (kolorowe) {
    o.karnacja = Math.round(Math.max(0, Math.min(7.4, liniowo(cechyKarnacji(s, prior), k.karnacja))) * 10) / 10;
    if (v.odcien != null) o.odcien = v.odcien;
    if (s.wlosy || s.wlosyPas) o.kolorWlosow = KOLOR_WLOSOW_EDYTORA(liniowo(cechyKoloruWlosow(s, prior), k.kolorWlosow));
    if (v.kolorOczu != null) o.kolorOczu = o.karnacja >= 4 ? (v.kolorOczu === 1 ? 1 : 0) : v.kolorOczu; // ciemna karnacja — ciemne oczy
  }
  if (v.linia != null && s.pokrycie > 0.2) o.linia = Math.max(-0.02, Math.min(0.06, v.linia));
  for (const kl of ["brwiGrub", "brwiGest", "brwiLuk", "brwiKat"]) if (v[kl] != null) o[kl] = v[kl];
  if (s.cZ.length) {
    const p = rozklad(cechyZarostu(s, prior), k.zarost, ZAROST_KLASY.length);
    const z = ZAROST_KLASY[p.indexOf(Math.max(...p))];
    o.zarost = z; o.zarostGest = z === 0 ? 0 : Math.max(0.45, Math.min(1, v.zarostGest ?? 0.6));
  }
  // rysy pochodzenia: połowa z punktów twarzy, połowa z karnacji (jak w grze); azjatyckie tylko dla krajów Azji Wschodniej
  if (o.m_afryka != null || o.karnacja != null) {
    const ciemna = Math.max(0, Math.min(1, ((o.karnacja ?? 1) - 3.8) / 1.8));
    o.m_afryka = Math.round(Math.max(0, Math.min(1, s.tylkoKolory || o.m_afryka == null ? ciemna * 0.75 : 0.5 * o.m_afryka + 0.5 * ciemna * 0.75)) * 100) / 100;
  }
  o.m_azja = azjata ? Math.max(0.5, o.m_azja ?? 0.8) : 0;
  { const [fr, dl] = fryzuraWzoru(o.karnacja, rola); o.fryzura = fr; o.dlugosc = dl; }
  o.ksztaltGlowy = 0; o.opaskaWlosy = 0;
  return o;
}

/** Runda 4 (P8, po uwagach gracza „wszyscy mają tę samą pucołowatą głowę”): proporcje CAŁEJ twarzy też ze zdjęcia.
 *  Tusza, waga, chudość, zapadnięcie policzków, wysokość czoła i rysy pochodzenia były dotąd stałymi z DNA (losowa tusza
 *  u sportowca = okrągła twarz u każdego). Teraz dopasowuje je skaner (te same punkty twarzy, ten sam model głowy). */
// waga i chudy (morfy „ciała” twarzy, prawie współliniowe z tuszą) — punkty ich nie rozróżniają: zero, a pełność niesie tusza
// zapadnięcie policzków i wysokość czoła — na renderach o znanych parametrach punkty ich nie mierzą (r < 0,25): neutralnie, nie z DNA
export const MORFY_DODATKOWE = ["tusza", "afryka", "azja"];
export const STALE_DODATKOWE: Record<string, number> = { waga: 0, chudy: 0, pol_zapad: 0, czolo_wys: 0 };
export const ZAKRESY_DODATKOWE: Record<string, [number, number]> = { tusza: [-0.7, 0.9], afryka: [0, 1], azja: [0, 1] };

/** Opcje skanu P8: opcje kreatora (adapter.opcjeSkanu) + morfy dodatkowe; ich przyrosty starzenia liczone jak dla suwaków. */
export function opcjeP8(osoba: { dna: number; wiek: number; rola: RolaOsoby }, baza: Record<string, number>, prior: { sr: number; pc: number }, azjata: boolean): OpcjeSkanu {
  const o = opcjeSkanu(osoba, baza, baza);
  const zera = Object.fromEntries([...MORFY_DODATKOWE, ...Object.keys(STALE_DODATKOWE)].map((m) => ["m_" + m, 0]));
  const gracz = osoba.rola === "zawodnik";
  return {
    ...o,
    zakresy: { ...o.zakresy, ...ZAKRESY_DODATKOWE },
    morfyDodatkowe: MORFY_DODATKOWE,
    // a priori: sportowiec szczupły; rysy pochodzenia — jak rozkład karnacji kraju (słabo, zdjęcie decyduje)
    srednia: { tusza: gracz ? -0.15 : 0.15, afryka: prior.pc * 0.7, azja: azjata ? 0.8 : 0 },
    sigma: { tusza: 1.2, afryka: 0.4 + prior.pc * 1.5, azja: azjata ? 1.0 : 0.1 },
    przedKsztaltem: (kol) => {
      const r = o.przedKsztaltem!({ ...kol, ...zera });
      const stale = { ...(r.stale ?? {}) }, przesuniecia = { ...(r.przesuniecia ?? {}) };
      for (const m of MORFY_DODATKOWE) { const d = stale[m] ?? 0; delete stale[m]; if (Math.abs(d) > 1e-4) przesuniecia[m] = d; } // suwak 0 → to, co dodaje starzenie
      // waga/chudy: w grze suwak 0 (wzór) + starzenie — w dopasowaniu tak samo (stale = to, co da gra)
      return { stale, przesuniecia };
    },
  };
}
