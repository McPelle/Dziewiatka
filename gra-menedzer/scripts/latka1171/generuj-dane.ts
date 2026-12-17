// Łatka 1.17.1 — generator danych modelu punktów skanera twarzy (src/engine/skanerTwarzy/danePunktow.ts).
// Wejście: korespondencja punkt detektora → punkt NASZEJ siatki głowy (trójkąt + współrzędne barycentryczne), wyznaczona
// przez scripts/latka1171/kalibracja.mjs (detektor na renderach naszej głowy + promienie z kamery portretu).
// Wyjście: pozycje bazowe punktów (int16) i przesunięcia od morfów (int8 na morf, skala na morf) — mały plik bez całej siatki.
//   npx tsx scripts/latka1171/generuj-dane.ts <korespondencja.json> [--korekta korekta.json] [--wyjscie plik.ts]
//   (korekta: stały błąd detektora na punkt i wiarygodność punktów — scripts/latka1171/ucz.ts model)
//   npx tsx scripts/latka1171/generuj-dane.ts --sztuczna <plik.ts>   (losowe punkty — tylko do testu samego solvera)
import fs from "node:fs";
import { daneGlowy } from "../../src/ui/three/twarz3d";
import { doBase64, type DanePunktowSurowe } from "../../src/engine/skanerTwarzy/model";
import { OWAL, OKO_L, OKO_P, BREW_L_DOL, BREW_L_GORA, BREW_P_DOL, BREW_P_GORA, USTA_WEWN, USTA_ZEWN, NOS, TECZOWKA_L, TECZOWKA_P } from "../../src/engine/skanerTwarzy/punkty";

/** Morfy w modelu punktów: tożsamość (suwaki), mimika (zakłócenie), stałe (wiek, pochodzenie, tusza, płeć). */
export const MORFY_MODELU = [
  "nos_dl", "nos_szer", "nos_garb", "nos_czubek", "nos_wysun", "nos_skrzydla", "nos_luk", "nos_dol", "szczeka", "broda_wysun", "broda_dl", "broda_szer", "broda_dolek",
  "kosci_pol", "policzki", "pol_zapad", "oczy_rozstaw", "oczy_wiel", "oczy_kat", "oczy_powieka", "oczy_wory", "oczy_glab", "brwi_kat", "brwi_wys", "brwi_luk", "czolo_wys",
  "czolo_poch", "skronie", "uszy_wiel", "uszy_odst", "usta_szer", "usta_gorna", "usta_dolna", "usta_kaciki", "glowa_szer", "glowa_dl", "glowa_kwadr", "glowa_okr", "tusza", "szyja",
  "e_usmL", "e_usmP", "e_szczeka", "e_mrugL", "e_mrugP", "e_szerOczy", "e_brwiWew", "e_brwiDL", "e_brwiDP", "e_rozciag", "e_dziobek", "e_mruzL", "e_mruzP",
  "mlody", "stary", "afryka", "azja", "waga", "chudy", "kobieta",
];
const ZNACZACE = new Set([...OWAL, ...OKO_L, ...OKO_P, ...BREW_L_DOL, ...BREW_L_GORA, ...BREW_P_DOL, ...BREW_P_GORA, ...USTA_WEWN, ...USTA_ZEWN, ...NOS, ...TECZOWKA_L, ...TECZOWKA_P]);

export type Kor = Record<string, [number, number, number, number, number, number]>; // id → [v0, v1, v2, b0, b1, b2]
export interface Korekta { przesun: Record<string, [number, number, number]>; wagi: Record<string, number> }

export function budujDane(kor: Kor, korekta?: Korekta): DanePunktowSurowe {
  const d = daneGlowy();
  // punkty: wszystkie znaczące + co drugi punkt wnętrza siatki (wnętrze waży mało, a model ma być mały)
  const ids = Object.keys(kor).map(Number).filter((id) => ZNACZACE.has(id) || id % 2 === 0).sort((a, b) => a - b);
  const n = ids.length;
  const baza = new Float64Array(n * 3);
  ids.forEach((id, i) => { const [a, b, c, wa, wb, wc] = kor[id]; for (let j = 0; j < 3; j++) baza[i * 3 + j] = d.base[a * 3 + j] * wa + d.base[b * 3 + j] * wb + d.base[c * 3 + j] * wc; });
  if (korekta) ids.forEach((id, i) => { const d = korekta.przesun[id]; if (d) for (let j = 0; j < 3; j++) baza[i * 3 + j] += d[j]; });
  const R = Math.max(...Array.from(baza, Math.abs)) * 1.001;
  const b16 = new Int16Array(n * 3); for (let i = 0; i < n * 3; i++) b16[i] = Math.round((baza[i] / R) * 32767);
  const morfy = MORFY_MODELU.filter((m) => d.morfy.has(m));
  const skale: number[] = []; const dl = new Int16Array(morfy.length * n * 3);
  morfy.forEach((m, k) => {
    const mf = d.morfy.get(m)!; const pelne = new Map<number, number>(); for (let j = 0; j < mf.i.length; j++) pelne.set(mf.i[j], j);
    const del = new Float64Array(n * 3);
    ids.forEach((id, i) => { const [a, b, c, wa, wb, wc] = kor[id]; for (const [v, w] of [[a, wa], [b, wb], [c, wc]] as const) { const j = pelne.get(v); if (j == null) continue; for (let q = 0; q < 3; q++) del[i * 3 + q] += mf.d[j * 3 + q] * w; } });
    const s = Math.max(1e-9, ...Array.from(del, Math.abs)); skale.push(s);
    for (let i = 0; i < n * 3; i++) dl[k * n * 3 + i] = Math.round((del[i] / s) * 32767);
  });
  const u8 = (a: Int16Array) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  return { wersja: 1, punkty: ids, morfy, R, baza: doBase64(u8(b16)), skale: skale.map((x) => +x.toPrecision(6)), delty: doBase64(u8(dl)), ...(korekta ? { wagi: ids.map((id) => +(korekta.wagi[id] ?? 1).toFixed(3)) } : {}) };
}

export function zapisz(kor: Kor, wyj: string, opis: string, korekta?: Korekta) {
  const dane = budujDane(kor, korekta);
  const txt = `// WYGENEROWANE (scripts/latka1171/generuj-dane.ts${opis}) — nie edytować ręcznie.
// Punkty gęstej siatki twarzy na NASZEJ głowie 3D (ui/three/zasoby/glowa3d) i ich przesunięcia od morfów — model skanera twarzy.
export const DANE_PUNKTOW = ${JSON.stringify(dane)};
`;
  fs.writeFileSync(wyj, txt);
  console.log(`${wyj}: ${dane.punkty.length} punktów, ${dane.morfy.length} morfów, ${(txt.length / 1024).toFixed(0)} KB`);
}

const a = process.argv.slice(2);
if (!process.argv[1]?.includes("generuj-dane")) { /* import jako moduł (ucz.ts) */ }
else if (a[0] === "--sztuczna") {
  const d = daneGlowy(); const B = d.base; const kor: Kor = {};
  let s = 12345; const r = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
  const kand: number[] = []; for (let t = 0; t < d.grupy[0][1]; t += 3) { const v = d.idx[t]; if (B[v * 3 + 2] > -0.02 && Math.abs(B[v * 3]) < 0.075 && B[v * 3 + 1] > -0.13 && B[v * 3 + 1] < 0.09) kand.push(t); }
  for (let id = 0; id < 478; id++) { const t = kand[Math.floor(r() * kand.length)]; const u = r(), w = r() * (1 - u); kor[id] = [d.idx[t], d.idx[t + 1], d.idx[t + 2], u, w, 1 - u - w]; }
  zapisz(kor, a[1], " --sztuczna");
} else {
  const wi = a.indexOf("--wyjscie"), ki = a.indexOf("--korekta");
  zapisz(JSON.parse(fs.readFileSync(a[0], "utf8")).korespondencja, wi >= 0 ? a[wi + 1] : "src/engine/skanerTwarzy/danePunktow.ts", ki >= 0 ? " + korekta ucz.ts" : "", ki >= 0 ? JSON.parse(fs.readFileSync(a[ki + 1], "utf8")) : undefined);
}
