// TESTER UBIORU KIBICÓW (trybuny 3D): czy publika jest zróżnicowana i w barwach — dla Ekstraklasy, III ligi i klasy B,
// przez kilka sezonów (wszystkie kolejki terminarza: data → pora roku → koszulki/kurtki, szaliki, czapki).
// Liczy tak samo jak shadery (zasoby/ubiorKibicow.ts: progi z DNA kibica, ten sam ułamek DNA co aDna.x w stadion3d.ts).
// Dodatkowo strażnik regresji „beżowej publiki”: we fragmencie shadera kolor instancji to USE_COLOR (three r170) —
// samo `#ifdef USE_INSTANCING_COLOR` wyłącza cały ubiór (atlas z Blendera jest biały).
//   npx tsx scripts/kibice-kolory/tester.ts [--sezony 3] [--kibicow 2500]
import fs from "node:fs";
import path from "node:path";
import { nowaGra } from "../../src/engine/swiat";
import { dateKolejki, kalendarzSzczebla } from "../../src/engine/kalendarz";
import { dnaTla } from "../../src/engine/dna";
import { barwyKlubu } from "../../src/data/barwy";
import { ciemniej, czapkiZDaty, progKurtki, ubiorKibica, zimaZDaty, zimaZTemperatury } from "../../src/ui/three/zasoby/ubiorKibicow";
import type { Klub, StanGry } from "../../src/engine/types";

const arg = (n: string, d: number) => { const i = process.argv.indexOf(n); return i > 0 ? +process.argv[i + 1] : d; };
const SEZONY = arg("--sezony", 3), N = arg("--kibicow", 2500);
const fr = (x: number) => x - Math.floor(x);
let bledy = 0; const blad = (t: string) => { bledy++; console.log("  BŁĄD: " + t); };

// ——— 1. strażnik shaderów ———
const GRA = path.resolve(__dirname, "../..");
for (const plik of ["src/ui/three/stadion3d.ts", "src/ui/three/zasoby/kibic3d.ts", "src/ui/three/pogodaSwiatlo/sezon3d.ts"]) {
  const kod = fs.readFileSync(path.join(GRA, plik), "utf8");
  // fragmenty shaderów kibiców: każde #ifdef USE_INSTANCING_COLOR po fragmentShader musi mieć alternatywę USE_COLOR
  const frag = kod.split("fragmentShader").slice(1).join("\n");
  const zle = frag.split("\n").filter((l) => /^\s*#ifdef USE_INSTANCING_COLOR/.test(l));
  if (zle.length) blad(`${plik}: ${zle.length}× „#ifdef USE_INSTANCING_COLOR” we fragmencie (w three r170 nie istnieje — użyj #if defined(USE_INSTANCING_COLOR) || defined(USE_COLOR))`);
}
{ const st = fs.readFileSync(path.join(GRA, "src/ui/three/stadion3d.ts"), "utf8");
  if (!/aKurtka/.test(st) || !/ubiorKibica\(/.test(st)) blad("stadion3d.ts: brak ubioru z DNA (aKurtka / ubiorKibica)");
  if (!/BUDZET_3D = [^\n;]*\b700\b/.test(st)) blad("stadion3d.ts: zmieniony wspólny budżet kibiców 3D (700)"); }

// ——— 2. symulacja trybun ———
const s = nowaGra("Tester kibiców") as StanGry;
const ligaNa = (pred: (n: string, p: number) => boolean) => s.ligi.find((l) => pred(l.nazwa, l.poziom));
const wybrane: [string, ReturnType<typeof ligaNa>][] = [
  ["Ekstraklasa", ligaNa((_, p) => p === 1)],
  ["III liga", ligaNa((n, p) => /III liga/i.test(n) || p === 4)],
  ["klasa B", ligaNa((n) => /klasa b/i.test(n))],
];
const MIES = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];
for (const [opis, liga] of wybrane) {
  if (!liga) { blad(`brak ligi: ${opis}`); continue; }
  const klub: Klub = s.kluby[liga.kluby[0]]; const gosc: Klub = s.kluby[liga.kluby[1]];
  const [k1, k2] = barwyKlubu(klub.nazwa), [g1, g2] = barwyKlubu(gosc.nazwa);
  console.log(`\n${opis}: ${klub.nazwa} (${k1}/${k2}) — goście ${gosc.nazwa} (${g1}/${g2})`);
  const kal = kalendarzSzczebla(liga.nazwa, liga.poziom), nK = Math.max(1, liga.terminarz.length);
  const wgMies = new Map<number, { zima: number; czapki: number; kurtki: number; szal: number; klub: number; kolory: number; gosc: number; n: number }>();
  for (let sz = 0; sz < SEZONY; sz++) for (let k = 0; k < nK; k++) {
    const d = dateKolejki((s.sezon ?? 2026) + sz, nK, k, kal), zima = zimaZDaty(d), czapki = czapkiZDaty(d);
    const kolory = new Set<string>(); let kurtki = 0, szal = 0, wBarwach = 0, czap = 0, wBarwachG = 0, nG = 0;
    for (let i = 0; i < N; i++) {
      const g = i % 20 === 0; // ok. 5% sektor gości
      const dna = dnaTla("kibic", `${klub.nazwa}:S:0`, i + k * 7919 + sz * 104729), ind = ((dna >>> 2) % 9973) / 9973;
      const u = ubiorKibica(dna, g ? g1 : k1, g ? g2 : k2, { gosc: g });
      const maKurtke = fr(ind * 11.17 + 0.37) < progKurtki(zima), maSzal = fr(ind * 5.71 + 0.11) < 0.07 + (0.36 - 0.07) * zima, maCzap = fr(ind * 7.31 + 0.13) < czapki;
      const wierzch = maKurtke ? u.kurtka : u.koszulka; kolory.add(wierzch);
      const barwy = g ? [g1, g2] : [k1, k2];
      // kurtka klubowa = dokładnie ta barwa, którą nadaje gra; lista odcieni neutralnych nie wystarcza, bo każda kurtka ma własny odcień
      const klubowo = barwy.includes(u.koszulka) && !maKurtke || maSzal || (maCzap && fr(ind * 3.7) < 0.48) || (maKurtke && barwy.some((b) => ciemniej(b, 0.72) === u.kurtka));
      if (g) { nG++; if (klubowo) wBarwachG++; continue; }
      if (maKurtke) kurtki++; if (maSzal) szal++; if (klubowo) wBarwach++; if (maCzap) czap++;
    }
    const nD = N - nG, m = d.getMonth(), w = wgMies.get(m) ?? { zima: 0, czapki: 0, kurtki: 0, szal: 0, klub: 0, kolory: 0, gosc: 0, n: 0 };
    w.zima += zima; w.czapki += czap / nD; w.kurtki += kurtki / nD; w.szal += szal / nD; w.klub += wBarwach / nD; w.kolory += kolory.size; w.gosc += wBarwachG / Math.max(1, nG); w.n++; wgMies.set(m, w);
  }
  console.log("  mies.  kolejek  kurtki  szaliki  czapki  w barwach  goście w barwach  różnych barw wierzchu");
  for (const [m, w] of [...wgMies].sort((a, b) => ((a[0] + 5) % 12) - ((b[0] + 5) % 12))) {
    const p = (x: number) => `${Math.round((x / w.n) * 100)}%`.padStart(6);
    console.log(`  ${MIES[m].padEnd(6)} ${String(w.n).padStart(6)}  ${p(w.kurtki)}  ${p(w.szal)}   ${p(w.czapki)}   ${p(w.klub)}      ${p(w.gosc)}             ${Math.round(w.kolory / w.n)}`);
    const kurt = w.kurtki / w.n, klubU = w.klub / w.n, gU = w.gosc / w.n, kol = w.kolory / w.n;
    if ([11, 0, 1].includes(m) && kurt < 0.8) blad(`${opis} ${MIES[m]}: zimą tylko ${Math.round(kurt * 100)}% w kurtkach`);
    if (([6, 7].includes(m) && kurt > 0.2) || (m === 5 && kurt > 0.3)) blad(`${opis} ${MIES[m]}: latem ${Math.round(kurt * 100)}% w kurtkach`);
    if ([11, 0, 1].includes(m) && w.czapki / w.n < 0.4) blad(`${opis} ${MIES[m]}: zimą za mało czapek`);
    if ([5, 6, 7].includes(m) && w.czapki / w.n > 0.01) blad(`${opis} ${MIES[m]}: czapki zimowe latem`);
    if (klubU < 0.35 || klubU > 0.85) blad(`${opis} ${MIES[m]}: udział barw klubu ${Math.round(klubU * 100)}% (oczekiwane 35–85%)`);
    if (gU < 0.55) blad(`${opis} ${MIES[m]}: sektor gości tylko ${Math.round(gU * 100)}% w barwach gości`);
    if (kol < 8) blad(`${opis} ${MIES[m]}: mało zróżnicowany ubiór (${Math.round(kol)} barw)`);
  }
}
// ——— 3. temperatura dnia meczu (studio pogody) ———
for (const [t, min, max] of [[30, 0, 0], [18, 0.15, 0.3], [10, 0.55, 0.7], [0, 1, 1], [-12, 1, 1]] as const) {
  const z = zimaZTemperatury(t); if (z < min - 1e-9 || z > max + 1e-9) blad(`zimaZTemperatury(${t}) = ${z.toFixed(2)} (oczekiwane ${min}–${max})`);
}
console.log(bledy ? `\n${bledy} błędów` : "\nOK — publika zróżnicowana, w barwach, zimą kurtki i czapki, latem koszulki");
process.exit(bledy ? 1 : 0);
