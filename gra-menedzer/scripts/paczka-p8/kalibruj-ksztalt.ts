// Paczka P8, runda 4 — kalibracja proporcji twarzy na renderach NASZEJ głowy o znanych parametrach (bez zdjęć):
// render (losowe morfy tożsamości + tusza/chudość/policzki/czoło/pochodzenie) → detektor → skaner z opcjeP8 → porównanie.
// Wynik: wzmocnienie i przesunięcie odczytu każdego morfu (detektor „ściąga” twarze do przeciętnej) → kalibracja-zdjec.json (pole `proporcje`).
//   npx tsx scripts/paczka-p8/kalibruj-ksztalt.ts [liczba renderów, domyślnie 60]
import fs from "node:fs";
import path from "node:path";
import { KALIBRACJA, MORFY_SKANU, skanujTwarz, type ObrazRGBA } from "../../src/engine/skanerTwarzy";
import { wartosciBazowe } from "../../src/ui/zawodnik/wygladSchemat";
import { haszDna } from "../../src/engine/dna";
import { MORFY_DODATKOWE, STALE_DODATKOWE, ZAKRESY_DODATKOWE, opcjeP8, type KalibracjaZdjec } from "./korekta";

type Det = { punkty: number[]; mimika: Record<string, number>; szer: number; wys: number; rgba: string; ile: number };
const N = +(process.argv[2] ?? 60);
let ziarno = 4242; const R = () => { ziarno = (ziarno * 1103515245 + 12345) >>> 0; return ziarno / 4294967296; };
const gauss = () => (R() + R() + R() + R() - 2) * 0.866;

async function main() {
  const { otworz } = await import("../latka1171/przegladarka");
  const p = await otworz(); await p.wywolaj("przygotuj");
  const pary: Record<string, [number, number][]> = {};
  try {
    for (let i = 0; i < N; i++) {
      const dna = haszDna(`p8-kal:${i}`), wiek = 20 + Math.floor(R() * 16);
      const baza = wartosciBazowe(dna, 182, wiek);
      const v: Record<string, number> = { ...baza };
      const kk = KALIBRACJA.ksztalt ?? {};
      for (const m of MORFY_SKANU) { const [mu, sd] = kk[m] ?? [0, 0.3]; v["m_" + m] = Math.max(-0.9, Math.min(1, mu + gauss() * sd)); }
      for (const m of MORFY_DODATKOWE) { const [a, b] = ZAKRESY_DODATKOWE[m]; v["m_" + m] = m === "azja" || m === "afryka" ? (R() < 0.7 ? 0 : R() * 0.9) : a + (b - a) * (0.1 + R() * 0.8); }
      for (const [m, x] of Object.entries(STALE_DODATKOWE)) v["m_" + m] = x;
      v.zarost = 0; v.fryzura = 2; // krótko, bez zarostu — kalibracja kształtu
      const os = { dna, seed: `p8kal${i}`, wiek, rola: "zawodnik" };
      const u = await p.wywolaj<string>("renderuj", os, v, { obrot: (R() - 0.5) * 0.3, pochylenie: (R() - 0.5) * 0.1, rozmiar: 640 });
      const det = await p.wywolaj<Det | null>("wykryj", u); if (!det) continue;
      const buf = Buffer.from(det.rgba, "base64");
      const obraz: ObrazRGBA = { szer: det.szer, wys: det.wys, dane: new Uint8Array(buf.buffer, buf.byteOffset, buf.length) };
      const w = skanujTwarz({ punkty: det.punkty, szer: det.szer, wys: det.wys, obraz, mimika: det.mimika, ileTwarzy: 1 }, null, { ...opcjeP8({ dna, wiek, rola: "zawodnik" }, baza, { sr: 1.5, pc: 0.1 }, false), bezKolorow: true });
      if (!w.ok || !w.dopasowanie) continue;
      for (const m of [...MORFY_SKANU, ...MORFY_DODATKOWE]) (pary[m] ??= []).push([v["m_" + m], w.dopasowanie.morfy[m]]);
      if (i % 10 === 9) console.log(`  ${i + 1}/${N}`);
    }
  } finally { await p.zamknij(); }
  // Odczyt skanera jest ściągnięty ku przeciętnej (rozkład a priori, szum punktów). Dla morfów wyraźnie mierzalnych (r ≥ 0,4)
  // przywracamy pełną skalę populacji: prawda ≈ my + (sd_prawdy / sd_odczytu)·(odczyt − mx) — twarz tak wyrazista jak
  // prawdziwe; słabo mierzalne: estymator najmniejszego błędu (r·sd_p/sd_o), czyli blisko przeciętnej.
  const wynik: Record<string, [number, number, number, number]> = {};
  for (const [m, xy] of Object.entries(pary)) {
    const n = xy.length, mx = xy.reduce((a, q) => a + q[1], 0) / n, my = xy.reduce((a, q) => a + q[0], 0) / n;
    const sxx = xy.reduce((a, q) => a + (q[1] - mx) ** 2, 0), syy = xy.reduce((a, q) => a + (q[0] - my) ** 2, 0), sxy = xy.reduce((a, q) => a + (q[1] - mx) * (q[0] - my), 0);
    const r = sxy / Math.sqrt(Math.max(1e-12, sxx * syy)), sk = Math.sqrt(syy / Math.max(1e-12, sxx));
    const g = Math.max(0, Math.min(4, r >= 0.4 ? sk : r * sk));
    wynik[m] = [+mx.toFixed(3), +my.toFixed(3), +g.toFixed(3), +r.toFixed(3)];
    console.log(m.padEnd(14), "n", n, "korelacja", r.toFixed(2), "skala", g.toFixed(2));
  }
  const plik = path.join(__dirname, "kalibracja-zdjec.json");
  const kal = JSON.parse(fs.readFileSync(plik, "utf8")) as KalibracjaZdjec;
  kal.proporcje = wynik as unknown as KalibracjaZdjec["proporcje"]; fs.writeFileSync(plik, JSON.stringify(kal));
}
void main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
