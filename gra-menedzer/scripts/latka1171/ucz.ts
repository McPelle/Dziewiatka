// Łatka 1.17.1 — uczenie skanera twarzy na renderach NASZEJ głowy ze znanymi parametrami (bez zdjęć prawdziwych osób).
//   npx tsx scripts/latka1171/ucz.ts zbior [n] [ziarno] [dna0] [plik]  — render (przód + bok) → detektor → punkty + prawda (JSON, bez pikseli)
//   npx tsx scripts/latka1171/ucz.ts model    — stały błąd detektora na każdym punkcie + wagi grup punktów → danePunktow.ts
//   npx tsx scripts/latka1171/ucz.ts ksztalt  — rozkład a priori (populacja twarzy gry) i kalibracja odczytu morfów → kalibracja.ts
// Dlaczego: detektor (sieć uczona na zdjęciach ludzi) „ściąga” każdą twarz do swojej przeciętnej i myli się na konturze
// (sylwetka przesuwa się po powierzchni głowy). Mierzymy to na twarzach o znanych parametrach i korygujemy: odczyt
// mnożymy przez zmierzone wzmocnienie, a morfy, których punkty twarzy nie mierzą, zostawiamy na średniej populacji.
import fs from "node:fs"; import path from "node:path";
import { MORFY_SKANU, dopasujKsztalt, modelPunktow, type ModelPunktow } from "../../src/engine/skanerTwarzy";
import * as PK from "../../src/engine/skanerTwarzy/punkty";
import { opcjeSkanu } from "../../src/ui/skaner/adapter";
import { wartosciBazowe } from "../../src/ui/zawodnik/wygladSchemat";
import { zakresMorfu } from "../../src/ui/three/twarzParametry";
import { budujDane, zapisz, type Korekta } from "./generuj-dane";

const GRA = path.resolve(__dirname, "../..");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.L1171_TMP || path.join(fs.existsSync(SCR) ? SCR : "/tmp", "l1171");
const sr = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const POLE = 2 * Math.atan(Math.tan((17 * Math.PI) / 360)); // kamera portretu gry (fov 17°)
/** Szum punktów przy dopasowaniu z rozkładem populacji [m] (dobrany na zbiorze testowym: 0,002–0,005 daje to samo po kalibracji). */
export const SZUM = 0.0035;
/** Wagi grup punktów (mnożnik wagi z punkty.ts): kontur twarzy to sylwetka, nie stały punkt skóry — prawie nic nie mówi. */
export const WAGI_GRUP: Record<string, number> = { owal: 0.15, wnetrze: 0.3, nos: 1, klucz: 1 };
const KLUCZ = new Set([...PK.OKO_P, ...PK.OKO_L, ...PK.USTA_ZEWN, ...PK.USTA_WEWN, ...PK.BREW_P_GORA, ...PK.BREW_P_DOL, ...PK.BREW_L_GORA, ...PK.BREW_L_DOL, ...PK.TECZOWKA_P, ...PK.TECZOWKA_L]);
export const grupaPunktu = (id: number) => (PK.OWAL.includes(id) ? "owal" : PK.NOS.includes(id) ? "nos" : KLUCZ.has(id) ? "klucz" : "wnetrze");

// ——— twarze testowe: kształt innej losowej twarzy gry (rozkład populacji), losowe kolory, fryzury i zarost ———
export type Twarz = { dna: number; v: Record<string, number>; bok: number };
export function losujTwarze(n: number, ziarno: number, dna0: number): Twarz[] {
  let s = ziarno >>> 0; const r = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
  const out: Twarz[] = [];
  for (let k = 0; k < n; k++) {
    const dna = dna0 + k * 7919; const v: Record<string, number> = {};
    const inna = wartosciBazowe(Math.floor(r() * 1e9), 180, 24);
    for (const m of MORFY_SKANU) { const [a, b] = zakresMorfu(m) ?? [-0.5, 0.5]; const x = inna["m_" + m]; v["m_" + m] = Math.round((Number.isFinite(x) ? x : Math.min(0, a) * 0.5 + (b - Math.min(0, a)) * 0.5 * r()) * 100) / 100; }
    Object.assign(v, {
      ksztaltGlowy: 0, karnacja: Math.round((k % 4 === 3 ? 3 + r() * 3.5 : r() * 3) * 10) / 10, odcien: 0, kolorOczu: Math.floor(r() * 10),
      kolorWlosow: [0, 1, 2, 3, 4, 5, 6, 10][Math.floor(r() * 8)], fryzura: [0, 1, 2, 4, 6][k % 5], dlugosc: 1, linia: 0, pasemka: 0,
      zarost: [0, 1, 3, 4, 0, 6, 2, 5][k % 8], zarostGest: 0.75 + r() * 0.25, brwiGrub: Math.round((0.45 + r() * 0.75) * 100) / 100, brwiGest: 0.85, brwiLuk: 0, brwiKat: 0,
      usmiech: 0, okulary: 0, piegi: 0, pieprzyki: 0, blizna: 0, nosLamany: 0, znamie: 0, opalenizna: 0, rumieniec: 0.2,
    });
    out.push({ dna, v, bok: k % 2 ? 0.62 : -0.62 });
  }
  return out;
}

/** Runda 2: te same kształty, karnacje i oczy co `losujTwarze` (ten sam strumień losowy), ale pełny wachlarz fryzur
 *  (wszystkie style edytora i długości), kolorów włosów, linii włosów (zakola) i zarostu — z drugiego, osobnego generatora. */
export function losujTwarzeR2(n: number, ziarno: number, dna0: number): Twarz[] {
  let s = (ziarno ^ 0x5bd1e995) >>> 0; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const DL = [1, 0.5, 0, 1.6, 1.6, 1.8, 2.2, 2.2, 2.2, 2.2, 2.6, 2.6]; // FRYZURY_EDYTORA[].dl
  return losujTwarze(n, ziarno, dna0).map((t, k) => {
    const f = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 0, 2, 6][k % 14];
    const dl = f === 2 ? 0 : Math.round((DL[f] * (0.85 + r() * 0.3) + (f >= 6 && f <= 8 && r() < 0.3 ? 0.7 : 0)) * 10) / 10;
    const zarost = [0, 1, 2, 3, 4, 5, 6, 0, 0, 0][Math.floor(r() * 10)];
    const linia = r() < 0.2 ? Math.round((0.04 + r() * 0.04) * 200) / 200 : 0;
    // bez opaski na włosy (sprzęt meczowy z DNA zasłania linię włosów — na selfie jej nie ma)
    return { ...t, v: { ...t.v, fryzura: f, dlugosc: dl, zarost, linia, kolorWlosow: Math.floor(r() * 11), opaskaWlosy: 0 } };
  });
}

type Det = { punkty: number[]; mimika: Record<string, number>; szer: number; wys: number };
type Probka = { dna: number; v: Record<string, number>; przod: Det | null; bok: Det | null };
async function zbior(n: number, ziarno: number, dna0: number, plik: string) {
  const { otworz } = await import("./przegladarka");
  const p = await otworz(); await p.wywolaj("przygotuj"); const zb: Probka[] = [];
  try {
    for (const t of losujTwarze(n, ziarno, dna0)) {
      const osoba = { dna: t.dna, seed: `kz${t.dna}`, wiek: 24, rola: "zawodnik" };
      const det = async (w: object) => { const d = await p.wywolaj<Det | null>("wykryj", await p.wywolaj<string>("renderuj", osoba, t.v, { ...w, rozmiar: 640 })); return d ? { punkty: d.punkty, mimika: d.mimika, szer: d.szer, wys: d.wys } : null; };
      zb.push({ dna: t.dna, v: t.v, przod: await det({ obrot: 0.04, pochylenie: 0.03 }), bok: await det({ obrot: t.bok, pochylenie: 0.02 }) });
    }
  } finally { await p.zamknij(); }
  fs.writeFileSync(plik, JSON.stringify(zb)); console.log(`${plik}: ${zb.length} twarzy`);
}

const widok = (d: Det) => ({ punkty: d.punkty, szer: d.szer, wys: d.wys, pole: POLE, mimika: d.mimika });
function wczytajUczace() {
  const pliki = fs.readdirSync(TMP).filter((f) => /^zb_uczacy.*\.json$/.test(f));
  if (!pliki.length) throw new Error(`brak zbioru uczącego w ${TMP} — najpierw: ucz.ts zbior`);
  return pliki.flatMap((f) => JSON.parse(fs.readFileSync(path.join(TMP, f), "utf8")) as Probka[]).filter((z) => z.przod).map((z) => {
    const baza = wartosciBazowe(z.dna, 180, 24); const o = opcjeSkanu({ dna: z.dna, wiek: 24, rola: "zawodnik" }, baza, baza);
    return { z, o, st: o.przedKsztaltem!({ karnacja: z.v.karnacja, odcien: 0 }) };
  });
}
const zakresPrawdy = (v: Record<string, number>) => Object.fromEntries(MORFY_SKANU.map((m) => [m, [v["m_" + m], v["m_" + m] + 1e-6] as [number, number]]));

// ——— model: stały błąd detektora na punkt (średnia reszt przy prawdziwych parametrach) ———
function model() {
  const kor = JSON.parse(fs.readFileSync(path.join(TMP, "korespondencja.json"), "utf8")).korespondencja;
  const zb = wczytajUczace();
  const M0 = modelPunktow(budujDane(kor));
  const M: ModelPunktow = { ...M0, wagi: Float64Array.from(M0.ids, (id) => WAGI_GRUP[grupaPunktu(id)]) };
  const n = M.n; const off = new Float64Array(n * 3);
  for (const x of zb) {
    const r = dopasujKsztalt([widok(x.z.przod!)], { morfy: MORFY_SKANU, stale: x.st.stale, przesuniecia: x.st.przesuniecia, zakresy: zakresPrawdy(x.z.v), model: M, reszty: true }).reszty![0];
    for (let i = 0; i < n * 3; i++) off[i] += r[i] / zb.length;
  }
  const korekta: Korekta = { przesun: {}, wagi: {} };
  M.ids.forEach((id, i) => { korekta.przesun[id] = [off[i * 3], off[i * 3 + 1], off[i * 3 + 2]].map((x) => +x.toFixed(6)) as [number, number, number]; korekta.wagi[id] = WAGI_GRUP[grupaPunktu(id)]; });
  const sredniPrz = sr(M.ids.map((_, i) => Math.hypot(off[i * 3], off[i * 3 + 1], off[i * 3 + 2]) * 1000));
  console.log(`stały błąd detektora: średnio ${sredniPrz.toFixed(2)} mm na punkt (${zb.length} twarzy)`);
  fs.writeFileSync(path.join(TMP, "korekta.json"), JSON.stringify(korekta));
  zapisz(kor, path.join(GRA, "src/engine/skanerTwarzy/danePunktow.ts"), " + korekta ucz.ts", korekta);
}

// ——— kształt: populacja gry (a priori) + kalibracja odczytu morfu (wzmocnienie, przesunięcie) dla przodu i przodu + boku ———
function ksztalt() {
  const zb = wczytajUczace();
  const POP = Array.from({ length: 3000 }, (_, k) => wartosciBazowe(1000 + k * 7919, 180, 24));
  const pop: Record<string, [number, number]> = {};
  for (const m of MORFY_SKANU) {
    const x = POP.map((v) => v["m_" + m]).filter(Number.isFinite);
    if (x.length < 100) { pop[m] = [0, 0.15]; continue; } // morf bez wartości z DNA (np. kształt brwi) — wąski rozkład wokół 0
    const mu = sr(x); pop[m] = [mu, Math.sqrt(sr(x.map((y) => (y - mu) ** 2)))];
  }
  const srednia = Object.fromEntries(MORFY_SKANU.map((m) => [m, pop[m][0]])), sigma = Object.fromEntries(MORFY_SKANU.map((m) => [m, pop[m][1]]));
  const wyniki: Record<string, number[]>[] = [];
  for (const dwa of [false, true]) {
    const F: Record<string, number[]> = {}, T: Record<string, number[]> = {};
    for (const x of zb) {
      if (dwa && !x.z.bok) continue;
      const w = dopasujKsztalt([widok(x.z.przod!), ...(dwa ? [widok(x.z.bok!)] : [])], { morfy: MORFY_SKANU, stale: x.st.stale, przesuniecia: x.st.przesuniecia, zakresy: x.o.zakresy, srednia, sigma, szum: SZUM });
      for (const m of MORFY_SKANU) { (F[m] ??= []).push(w.morfy[m]); (T[m] ??= []).push(x.z.v["m_" + m]); }
    }
    const k: Record<string, number[]> = {};
    for (const m of MORFY_SKANU) {
      const mu = pop[m][0], f = F[m].map((x) => x - mu), t = T[m].map((x) => x - mu), mf = sr(f), mt = sr(t);
      let g = sr(f.map((x, i) => (x - mf) * (t[i] - mt))) / (sr(f.map((x) => (x - mf) ** 2)) + 1e-6); g = Math.max(0, Math.min(4, g));
      const c = mt - g * mf;
      const blad = sr(t.map((y, i) => Math.abs(c + g * f[i] - y))), blad0 = sr(t.map((y) => Math.abs(y)));
      const zysk = 1 - blad / Math.max(1e-6, blad0);
      k[m] = zysk >= 0.1 && g >= 0.2 ? [+g.toFixed(3), +c.toFixed(3), +zysk.toFixed(2)] : [0, 0, 0];
    }
    wyniki.push(k); console.log(`${dwa ? "przód + bok" : "przód"}: ` + MORFY_SKANU.map((m) => `${m} ×${k[m][0]} (${Math.round(k[m][2] * 100)}%)`).join(", "));
  }
  const ks: Record<string, number[]> = {};
  for (const m of MORFY_SKANU) ks[m] = [+pop[m][0].toFixed(3), +pop[m][1].toFixed(3), wyniki[0][m][0], wyniki[0][m][1], wyniki[1][m][0], wyniki[1][m][1], Math.max(wyniki[0][m][2], wyniki[1][m][2])];
  const plik = path.join(GRA, "src/engine/skanerTwarzy/kalibracja.ts"); const txt = fs.readFileSync(plik, "utf8");
  const i0 = txt.indexOf("export const KALIBRACJA: Kalibracja = "); const i1 = txt.indexOf("; //", i0);
  const kal = JSON.parse(txt.slice(i0 + "export const KALIBRACJA: Kalibracja = ".length, i1));
  kal.ksztalt = ks; kal.szumKsztaltu = SZUM;
  fs.writeFileSync(plik, txt.slice(0, i0) + `export const KALIBRACJA: Kalibracja = ${JSON.stringify(kal)}` + txt.slice(i1));
  console.log("zapisano", plik, `(${zb.length} twarzy uczących)`);
}

const [tryb, ...a] = process.argv[1]?.includes("ucz") ? process.argv.slice(2) : [];
if (tryb === "zbior") zbior(+(a[0] ?? 120), +(a[1] ?? 777), +(a[2] ?? 90001), a[3] ?? path.join(TMP, "zb_uczacy.json")).catch((e) => { console.error(e); process.exit(1); });
else if (tryb === "model") model();
else if (tryb === "ksztalt") ksztalt();
else if (tryb) { console.error("tryb: zbior | model | ksztalt"); process.exit(1); }
