// Mierzalny wpływ całego personelu (rozbudowa #1153). Każda rola dokłada się do jednego z kanałów, które silnik gry już
// czyta (bez nowych równoległych mechanik):
//   • `st.bonus` → sztab.ts → poziomSztabu → modRozwoj (trening), modKontuzja/skrocenieKontuzji (urazy), bonusRegeneracji
//     i modZmeczenie (regeneracja), rownowaga.mnoznikAnalityka (analiza rywala), skauting.ts (raporty, misje, zasięg);
//   • `st.efekty.sfg` → generatorTreningu/przygotowanie.ts (mnożnik stałych fragmentów, hak bez importu);
//   • akademia: zarejestrujWplywSztabuAkademii (koordynator, trener rozwoju, trener bramkarzy akademii);
//   • morale szatni: chemia sztab–trener (zycieRozbudowa.ts, raz w tygodniu).
// Malejące zwroty: w każdej roli liczy się najlepszy w pełni, drugi w 55%, trzeci w 30% itd.; osoby „tylko na mecze”
// w połowie, funkcje łączone w 60%. Premie są przycięte — personel dopełnia etaty `Klub.sztab`, nie zastępuje ich.
import { zarejestrujWplywSztabuAkademii } from "../akademia/rozwoj";
import type { RolaSztabu, StanGry, Zawodnik } from "../types";
import { placePersonelu, pulapPlac, sportowy, widelki } from "./etaty";
import { poziomZAtr } from "./osoby";
import type { CzlonekSztabu, EfektyPersonelu, RolaPersonelu, StanPersonelu } from "./typy";

const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const cwierc = (v: number) => Math.round(v * 4) / 4;
/** Jakość robocza 1–5 (kryzys zadowolenia −1, staż/kurs — nieobecność). */
export function jakoscRobocza(c: CzlonekSztabu): number {
  if (c.staz) return 0;
  return Math.max(1, poziomZAtr(c.atr) - (c.zadowolenie < 25 ? 1 : 0)) * (c.tylkoMecze ? 0.5 : 1) * (c.wolontariusz ? 0.8 : 1);
}
/** Siła zespołu osób w roli z malejącymi zwrotami (1; 0,55; 0,3; 0,17…). */
export function zespol(q: number[]): number {
  return [...q].sort((a, b) => b - a).reduce((a, v, i) => a + v * Math.pow(0.55, i), 0);
}
function jakosciRoli(st: StanPersonelu, r: RolaPersonelu, zadanie?: string): number[] {
  const out: number[] = [];
  for (const c of st.osoby) {
    if (c.rola === r) { if (!zadanie || c.zadanie === zadanie) out.push(jakoscRobocza(c)); }
    else if (!zadanie && c.funkcje?.includes(r)) out.push(jakoscRobocza(c) * 0.6);
  }
  return out;
}
const Z = (st: StanPersonelu, r: RolaPersonelu, zad?: string) => zespol(jakosciRoli(st, r, zad));
const zrW = (st: StanPersonelu, wagi: Partial<Record<RolaPersonelu, number>>) => Object.entries(wagi).reduce((a, [r, w]) => a + Z(st, r as RolaPersonelu) * (w ?? 0), 0);
const ma = (st: StanPersonelu, kod: string) => st.osoby.some((o) => !o.staz && o.smaczki.some((x) => x.kod === kod));

/** Premie do poziomu etatów `Klub.sztab` (cache `st.bonus`). */
export function premieEtatow(st: StanPersonelu): Partial<Record<RolaSztabu, number>> {
  const b: Partial<Record<RolaSztabu, number>> = {};
  // trening: II/III asystenci, trener indywidualny, trener rozwoju; zadanie „trening” u I asystenta
  const tren = zrW(st, { asystent2: 1, trenerIndywidualny: 0.7, trenerRozwoju: 0.35, trenerSfg: 0.2 }) * (st.osoby.some((o) => o.rola === "asystent2" && o.zadanie === "trening") ? 1.2 : 1);
  b.asystent = Math.min(1.25, tren * 0.26 + (Z(st, "asystent", "trening") >= 4 ? 0.25 : 0));
  b.bramkarzy = Math.min(0.75, Z(st, "asystentBramkarzy") * 0.15 + Z(st, "bramkarzyAkademii") * 0.04);
  // urazy i powroty: fizjoterapeuci, masażyści, lekarz, ortopeda, dietetyk, kucharz; „złota ręka”
  const lekW = st.osoby.some((o) => o.rola === "lekarz" && o.zadanie === "powroty") ? 0.9 : 0.7;
  const med = zrW(st, { fizjo2: 1, masazysta: 0.45, lekarz: lekW, ortopeda: 0.4, dietetyk: 0.3, kucharz: 0.12 }) + Z(st, "kondycja", "rehab") * 0.3 + Z(st, "kondycja2", "rehab") * 0.3 + (ma(st, "zlotaReka") ? 1 : 0);
  b.fizjo = Math.min(2, med * 0.2);
  // regeneracja i zmęczenie: motoryczni, dietetyk, kuchnia, logistyka podróży
  const kon = zrW(st, { kondycja2: 1, dietetyk: 0.5, kucharz: 0.3, kierowca: 0.15, teamManager: 0.2 }) + (Z(st, "kondycja", "obciazenia") >= 3 ? 1.2 : 0) + Z(st, "analitykDanych", "obciazenia") * 0.3;
  b.kondycja = Math.min(1.5, kon * 0.2);
  // analiza rywala: analitycy danych, trener SFG, zadania „rywal/rywale”, dron
  const dron = st.osoby.some((o) => o.rola === "analityk" && o.zadanie === "dron" && o.smaczki.some((x) => x.kod === "dron"));
  const an = zrW(st, { analitykDanych: 0.8, trenerSfg: 0.5 }) + Z(st, "asystent", "rywal") * 0.5 + Z(st, "asystent2", "rywal") * 0.5 + Z(st, "szefSkautingu", "rywale") * 0.4 + Z(st, "skaut", "rywale") * 0.3 + (dron ? 2.5 : 0);
  b.analityk = Math.min(1.5, an * 0.2);
  // skauting: więcej skautów = więcej raportów i zasięgu (malejące zwroty), analityk rynku, dyrektor sportowy
  const sk = zespol(st.osoby.filter((o) => o.rola === "skaut").map((o) => jakoscRobocza(o) * 0.9)) + Z(st, "analitykRynku") * 0.7 + (Z(st, "dyrektorSportowy") >= 3 ? 1 : 0);
  b.skaut = Math.min(2, sk * 0.22);
  for (const r of Object.keys(b) as RolaSztabu[]) { b[r] = cwierc(b[r] ?? 0); if (!b[r]) delete b[r]; }
  return b;
}

/** Chemia sztab–trener 0–100: zaufanie trenera, zadowolenie, ludzie trenera, legendy klubu, otwarte spory. */
export function chemiaSztabu(st: StanPersonelu): number {
  const os = st.osoby.filter(sportowy);
  if (!os.length) return 50;
  const sr = os.reduce((a, c) => a + c.relacjaTrener * 0.6 + c.zadowolenie * 0.4, 0) / os.length;
  const zt = os.filter((o) => o.zTrenerem).length * 3;
  const leg = os.some((o) => o.smaczki.some((x) => x.kod === "legenda" || x.kod === "wierny")) ? 3 : 0;
  const spory = st.decyzje.filter((d) => d.kod === "konflikt").length * 8;
  return Math.round(cl(sr + zt + leg - spory, 0, 100));
}

/** Pełny opis wpływu (cache `st.efekty`; UI: karta „Wpływ sztabu”). */
export function efektyPersonelu(s: StanGry, st: StanPersonelu): EfektyPersonelu {
  const k = s.kluby[s.mojKlub];
  const b = st.bonus;
  const sfgOs = Math.max(Z(st, "trenerSfg") * 0.02, 0) + Z(st, "asystent", "sfg") * 0.008 + Z(st, "asystent2", "sfg") * 0.006 + (ma(st, "zeszytSfg") ? 0.01 : 0);
  const skauci = st.osoby.filter((o) => o.rola === "skaut" && !o.staz);
  const obszary = new Set(skauci.map((o) => o.zadanie ?? "region"));
  if (st.osoby.some((o) => o.rola === "analitykRynku")) { obszary.add("polska"); obszary.add("zagranica"); }
  const chemia = chemiaSztabu(st);
  const mlodziez = cl(Z(st, "koordynatorAkademii") * 0.012 + Z(st, "trenerRozwoju") * 0.01 + Z(st, "ochronaDzieci") * 0.002, 0, 0.12);
  return {
    trening: Math.round(((b.asystent ?? 0) * 0.06 + (b.bramkarzy ?? 0) * 0.04) * 1000) / 1000,
    urazy: Math.round((b.fizjo ?? 0) * 0.1 * 1000) / 1000,
    regeneracja: Math.round(((b.kondycja ?? 0) * 2 + (b.fizjo ?? 0) * 1.5) * 10) / 10,
    analiza: Math.round((b.analityk ?? 0) * 0.012 * 1000) / 1000,
    sfg: Math.round(cl(sfgOs, 0, 0.12) * 1000) / 1000,
    raporty: Math.round((skauci.reduce((a, c, i) => a + (0.6 + jakoscRobocza(c) * 0.12) * Math.pow(0.8, i), 0) + (st.osoby.some((o) => o.rola === "analitykRynku") ? 0.7 : 0) + (st.osoby.some((o) => o.rola === "szefSkautingu") ? 0.5 : 0)) * 10) / 10,
    regiony: obszary.size,
    mlodziez: Math.round(mlodziez * 1000) / 1000,
    morale: Math.round(cl((chemia - 50) / 50, -1, 1) * 0.6 * 100) / 100,
    chemia,
    place: placePersonelu(st), pulap: k ? pulapPlac(s) : 0,
    sportowy: st.osoby.filter(sportowy).length, widelki: widelki(k?.poziom ?? 9),
  };
}

// Hak akademii: rozwój juniorów zależy od koordynatora, trenera rozwoju i trenera bramkarzy akademii (bramkarze).
zarejestrujWplywSztabuAkademii((s: StanGry, z: Zawodnik) => {
  const st = s.personel?.klubId === s.mojKlub ? s.personel : undefined;
  if (!st?.efekty) return 1;
  const br = z.poz === "BR" ? Z(st, "bramkarzyAkademii") * 0.01 + Z(st, "asystentBramkarzy", "akademia") * 0.008 : 0;
  return 1 + Math.min(0.15, st.efekty.mlodziez + br);
});
