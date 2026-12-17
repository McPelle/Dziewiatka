// Łatka 1.17.1 — kalibracja korespondencji punktów skanera: detektor gry na renderach NASZEJ głowy (kilka osób, kilka ujęć),
// promień z kamery portretu przez każdy wykryty punkt → miejsce na siatce → mediana w układzie siatki bazowej → najbliższy punkt
// powierzchni (trójkąt + współrzędne barycentryczne). Wynik: <TMP>/korespondencja.json → generuj-dane.ts → danePunktow.ts.
//   npx tsx scripts/latka1171/kalibracja.ts
import fs from "node:fs"; import path from "node:path";
import { otworz, TMP } from "./przegladarka";
import { OWAL } from "../../src/engine/skanerTwarzy/punkty";

const OSOBY = [101, 2024, 777777].map((d) => ({ dna: d, seed: `kz${d}`, wiek: 24, rola: "zawodnik" as const }));
const NEUTRALNE: Record<string, number> = { fryzura: 2, dlugosc: 0, zarost: 0, okulary: 0, usmiech: 0 };
const WIDOKI: { obrot: number; pochylenie: number }[] = [];
for (const o of [-0.28, -0.14, 0, 0.14, 0.28]) for (const p of [-0.1, 0, 0.1]) WIDOKI.push({ obrot: o, pochylenie: p });
const ROZ = 768;

type Bary = number[] | null;
function najblizszy(base: number[], idx: number[], q: number[]): [number, number, number, number, number, number, number] {
  let best: [number, number, number, number, number, number, number] = [0, 0, 0, 1, 0, 0, 1e9];
  const V = (i: number) => [base[i * 3], base[i * 3 + 1], base[i * 3 + 2]];
  const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (let t = 0; t < idx.length; t += 3) {
    const a = V(idx[t]), b = V(idx[t + 1]), c = V(idx[t + 2]);
    let bb = 0; for (let j = 0; j < 3; j++) { const lo = Math.min(a[j], b[j], c[j]), hi = Math.max(a[j], b[j], c[j]); bb += Math.max(0, lo - q[j], q[j] - hi) ** 2; }
    if (Math.sqrt(bb) > best[6]) continue;
    // najbliższy punkt trójkąta (Ericson, „Real-Time Collision Detection”)
    const ab = sub(b, a), ac = sub(c, a), ap = sub(q, a);
    const d1 = dot(ab, ap), d2 = dot(ac, ap); let u = 1, v = 0, w = 0;
    const bp = sub(q, b), d3 = dot(ab, bp), d4 = dot(ac, bp); const cp = sub(q, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
    const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
    if (d1 <= 0 && d2 <= 0) { u = 1; v = 0; w = 0; }
    else if (d3 >= 0 && d4 <= d3) { u = 0; v = 1; w = 0; }
    else if (vc <= 0 && d1 >= 0 && d3 <= 0) { const s = d1 / (d1 - d3); u = 1 - s; v = s; w = 0; }
    else if (d6 >= 0 && d5 <= d6) { u = 0; v = 0; w = 1; }
    else if (vb <= 0 && d2 >= 0 && d6 <= 0) { const s = d2 / (d2 - d6); u = 1 - s; v = 0; w = s; }
    else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const s = (d4 - d3) / (d4 - d3 + (d5 - d6)); u = 0; v = 1 - s; w = s; }
    else { const den = 1 / (va + vb + vc); v = vb * den; w = vc * den; u = 1 - v - w; }
    const p = [a[0] * u + b[0] * v + c[0] * w, a[1] * u + b[1] * v + c[1] * w, a[2] * u + b[2] * v + c[2] * w];
    const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    if (d < best[6]) best = [idx[t], idx[t + 1], idx[t + 2], u, v, w, d];
  }
  return best;
}

async function main() {
  const p = await otworz();
  try {
    await p.wywolaj("przygotuj");
    const baza = await p.wywolaj<{ base: number[]; idx: number[] }>("daneBazy");
    const zebrane: number[][][] = Array.from({ length: 478 }, () => []);
    let udane = 0;
    for (const o of OSOBY) for (const w of WIDOKI) {
      const u = await p.wywolaj<string | null>("renderuj", o, NEUTRALNE, { ...w, rozmiar: ROZ });
      if (!u) { console.log("brak renderu", o.dna, w); continue; }
      if (o.dna === OSOBY[0].dna && w.obrot === 0 && w.pochylenie === 0) fs.writeFileSync(path.join(TMP, "kalibracja_render.png"), Buffer.from(u.split(",")[1], "base64"));
      const d = await p.wywolaj<{ punkty: number[] } | null>("wykryj", u);
      if (!d) { console.log("brak twarzy", o.dna, w); continue; }
      const h = await p.wywolaj<Bary[]>("promienie", o, NEUTRALNE, { ...w, rozmiar: ROZ }, d.punkty);
      udane++;
      h.forEach((b, i) => {
        if (!b) return;
        if (OWAL.includes(i) && Math.abs(w.obrot) > 0.15) return; // kontur twarzy (sylwetka) tylko z ujęć prawie z przodu
        const q = [0, 1, 2].map((j) => baza.base[b[0] * 3 + j] * b[3] + baza.base[b[1] * 3 + j] * b[4] + baza.base[b[2] * 3 + j] * b[5]);
        zebrane[i].push(q);
      });
    }
    console.log(`ujęć z twarzą: ${udane}/${OSOBY.length * WIDOKI.length}`);
    const kor: Record<string, number[]> = {}; const rozrzut: number[] = [];
    zebrane.forEach((lista, i) => {
      if (lista.length < 3) { console.log("mało trafień punktu", i, lista.length); return; }
      const med = [0, 1, 2].map((j) => { const s = lista.map((q) => q[j]).sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; });
      const r = Math.sqrt(lista.reduce((a, q) => a + (q[0] - med[0]) ** 2 + (q[1] - med[1]) ** 2 + (q[2] - med[2]) ** 2, 0) / lista.length) * 1000;
      rozrzut.push(r);
      const n = najblizszy(baza.base, baza.idx, med);
      kor[i] = n.slice(0, 6);
    });
    rozrzut.sort((a, b) => a - b);
    console.log(`punktów: ${Object.keys(kor).length}, rozrzut położeń (mm): mediana ${rozrzut[Math.floor(rozrzut.length / 2)].toFixed(2)}, 90% ${rozrzut[Math.floor(rozrzut.length * 0.9)].toFixed(2)}`);
    const wyj = path.join(TMP, "korespondencja.json");
    fs.writeFileSync(wyj, JSON.stringify({ opis: "kalibracja 1.17.1", ujecia: udane, korespondencja: kor }));
    console.log(wyj);
  } finally { await p.zamknij(); }
}
main().catch((e) => { console.error(e); process.exit(1); });
