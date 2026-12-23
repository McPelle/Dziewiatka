// 2.1.20 (sesja 5, G5.18): kibic z bliska Z MODELU POSTACI 4K (zamiast brył-pudełek ~200 trójkątów) — ta sama anatomia
// co zawodnik, uproszczona do ~900 trójkątów (meshoptimizer), wypieczona w 3 pozach klipami gry: siedzi („siedzi”), stoi
// („stoi”), ręce w górze z szalikiem („trzymaSzal”). Atrybuty jak dotychczasowa geometria kibica (zasoby/kibic3d.ts):
// position = siedzi, aP1/aN1 = stoi, aP2/aN2 = ręce w górze, aCzL = (część, położenie w części) — ten sam shader tłumu
// (ruch, doping, młyn, fala, ubiór z pogody, barwy klubu, starzenie z DNA). Wynik: src/ui/three/zasoby/kibic4kDane.ts.
//   MESHOPT_JS=…/meshoptimizer/index.js npx tsx scripts/postac4k/kibic4k.mts
import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { wczytajModel, macierzeKosci, pozujCzesc } from "../parytet-trybow/straznikStroju";
import { PILKARZ_GLB } from "../../src/ui/three/modelPilkarza";

const { MeshoptSimplifier } = await import(process.env.MESHOPT_JS ?? "meshoptimizer");
await MeshoptSimplifier.ready;
const CEL_TROJKATOW = +(process.env.KIBIC_TROJKATY ?? 900);
/** Skala do wysokości ~1,5 m i poziom stóp względem punktu miejsca — jak bryły kibica (SK 0,84 × 1,8 m, PODLOGA −0,56). */
const KORONA = 1.886, SKALA = (0.84 * 1.8) / KORONA, PODLOGA = -0.56;

const m = wczytajModel(PILKARZ_GLB);
// spodnie z nogawek spodenek: nogawka zwężona do uda (osie ud z lajkr), żeby nie było „szortów na getrach”
{ const sp = m.czesci.get("Spodenki"), la = m.czesci.get("Lajkry");
  if (sp && la) { let sx = 0, sz = 0, nl = 0; for (let i = 0; i < la.P.length; i += 3) { sx += Math.abs(la.P[i]); sz += la.P[i + 2]; nl++; } const ox = sx / nl, oz = sz / nl;
    for (let i = 0; i < sp.P.length; i += 3) { const y = sp.P[i + 1], x = sp.P[i]; if (y > 0.95 || Math.abs(x) < 0.01) continue;
      const f = 0.8 + 0.2 * Math.min(1, Math.max(0, (y - 0.65) / 0.3)), cx = Math.sign(x) * ox; sp.P[i] = cx + (x - cx) * f; sp.P[i + 2] = oz + (sp.P[i + 2] - oz) * f; } }
  // getry: góra (pod kolanem) zwężona do obwodu nogawki — bez uskoku spodnie/łydka; środek łydki z pasów wysokości getrów
  const ge = m.czesci.get("Getry");
  if (ge) { const pas = new Map<string, [number, number, number]>(); const kl = (x: number, y: number) => `${Math.sign(x)}:${Math.round(y * 20)}`;
    for (let i = 0; i < ge.P.length; i += 3) { const k = kl(ge.P[i], ge.P[i + 1]), a = pas.get(k) ?? [0, 0, 0]; a[0] += ge.P[i]; a[1] += ge.P[i + 2]; a[2]++; pas.set(k, a); }
    for (let i = 0; i < ge.P.length; i += 3) { const y = ge.P[i + 1]; if (y < 0.4) continue; const a = pas.get(kl(ge.P[i], y))!, cx = a[0] / a[2], cz = a[1] / a[2];
      const f = 1 - 0.14 * Math.min(1, (y - 0.4) / 0.15); ge.P[i] = cx + (ge.P[i] - cx) * f; ge.P[i + 2] = cz + (ge.P[i + 2] - cz) * f; } } }
// dłonie: palce zsunięte ku środkowemu (segment po segmencie) — po uproszczeniu zwarta dłoń z kciukiem, nie 5 igieł
{ const dl = m.czesci.get("Dlonie"), stawy: number[] = m.J.skins[0].joints, nazwy = stawy.map((w) => m.J.nodes[w].name ?? ""); // JOINTS_0 → indeks w skins[0].joints
  if (dl) { const n = dl.P.length / 3, glowna = new Int32Array(n);
    for (let i = 0; i < n; i++) { let b = 0; for (let k = 1; k < 4; k++) if (dl.W[i * 4 + k] > dl.W[i * 4 + b]) b = k; glowna[i] = dl.J[i * 4 + b]; }
    const sr = new Map<number, [number, number, number, number]>();
    for (let i = 0; i < n; i++) { const a = sr.get(glowna[i]) ?? [0, 0, 0, 0]; a[0] += dl.P[i * 3]; a[1] += dl.P[i * 3 + 1]; a[2] += dl.P[i * 3 + 2]; a[3]++; sr.set(glowna[i], a); }
    const c = (j: number) => { const a = sr.get(j); return a ? [a[0] / a[3], a[1] / a[3], a[2] / a[3]] : null; };
    for (let i = 0; i < n; i++) { const nm = nazwy[glowna[i]], r = /^(index|ring|pinky)_(0\d)_([lr])$/.exec(nm); if (!r) continue;
      const cel = c(nazwy.indexOf(`middle_${r[2]}_${r[3]}`)), wl = c(glowna[i]); if (!cel || !wl) continue;
      const f = r[1] === "pinky" ? 0.8 : 0.7; for (let k = 0; k < 3; k++) dl.P[i * 3 + k] += (cel[k] - wl[k]) * f; } } }
const POZY: [string, number][] = [["siedzi", 0.5], ["stoi", 0.5], ["trzymaSzal", 0.6]];
// siedzący: klip „siedzi” trzyma ręce rozłożone (ławka rezerwowych) — kibic na krzesełku kładzie dłonie na udach: całe ramię
// obrócone wokół barku tak, by dłoń trafiła nad środek uda (ten sam hak korekty rąk, co w strażniku stroju)
const naUdach = (poz: Record<string, THREE.Vector3>) => (["l", "r"] as const).map((st) => {
  const bark = poz[`upperarm_${st}`], dl = poz[`hand_${st}`], cel = poz[`thigh_${st}`].clone().lerp(poz[`calf_${st}`], 0.6).add(new THREE.Vector3(0, 0.11, 0)); cel.x = bark.x * 0.92; // nad udem, w linii barku (ręka nie wchodzi w tułów)
  return { strona: st, bark, q: new THREE.Quaternion().setFromUnitVectors(dl.clone().sub(bark).normalize(), cel.sub(bark).normalize()) };
});
const MAC = POZY.map(([k, t], i) => { const g = globalThis as { __korektaRak?: unknown }, stary = g.__korektaRak; if (i === 0) g.__korektaRak = naUdach;
  try { return macierzeKosci(m, k, t, 0.1); } finally { g.__korektaRak = stary; } });
/** Kod części kibica (shader): 0 szyja, 1 rękaw, 1.1 przedramię, 1.25 tułów, 2 nogi (spodnie), 3 buty, 4 głowa, 5 dłonie; null — pomiń.
 *  Warstwy jak w ubraniu kibica: głowa + szyja ze skóry (oczy zamykają oczodoły), koszulka, przedramiona i dłonie, nogi ze skóry
 *  od pasa w dół jako spodnie (bez spodenek, getrów i skarpet piłkarza), buty. Skóra pod koszulką i czepek włosów — pominięte
 *  (włosy maluje shader tłumu na czaszce). Grupa = osobne upraszczanie: warstwy nie zapadają się w siebie. */
function kod(nm: string, x: number, y: number): [number, string] | null {
  switch (nm) {
    case "Skora": return y > 1.6 ? [4, "glowa"] : y > 1.52 ? [0, "glowa"] : y < 1.02 ? [2, "nogi"] : null;
    case "Spodenki": case "Lajkry": case "Skarpety": return [2, "nogi"]; // + lajkry i skóra nóg pod getrami (węższa od getrów — bez uskoku pod kolanem)
    case "Oczy": return null; // głowa jako bryła (bez gałek)
    case "Koszulka": return [1.25, "kosz"]; // rękaw i tułów jednym kodem — bez przejść przez „przedramię” (skóra) w interpolacji
    case "Przedramie": return [1.1, "rece"];
    case "Dlonie": return [5, "dlonie"];
    case "Buty": return [3, "buty"];
    default: return null;
  }
}
const CELE: Record<string, number> = { glowa: 285, kosz: 215, rece: 60, dlonie: 100, nogi: 185, buty: 60 };
const skalaCelu = CEL_TROJKATOW / Object.values(CELE).reduce((a, b) => a + b, 0);
// zbiór trójkątów (spoczynek) z mapą wierzchołka scalonego → (część, wierzchołek); osobne listy indeksów na grupę
const P: number[] = [], zrodlo: { c: string; v: number; kod: number }[] = [], grupy = new Map<string, number[]>(), mapa = new Map<string, number>();
for (const [nm, c] of m.czesci) {
  for (let t = 0; t < c.T.length; t += 3) {
    const a = c.T[t], b = c.T[t + 1], d = c.T[t + 2];
    const cx = (c.P[a * 3] + c.P[b * 3] + c.P[d * 3]) / 3, cy = (c.P[a * 3 + 1] + c.P[b * 3 + 1] + c.P[d * 3 + 1]) / 3, kg = kod(nm, cx, cy); if (kg == null) continue;
    const [k, gr] = kg; const idx = grupy.get(gr) ?? []; grupy.set(gr, idx);
    for (const v of [a, b, d]) {
      const kl = `${c.P[v * 3].toFixed(4)},${c.P[v * 3 + 1].toFixed(4)},${c.P[v * 3 + 2].toFixed(4)},${k}`; let j = mapa.get(kl);
      if (j === undefined) { j = zrodlo.length; mapa.set(kl, j); zrodlo.push({ c: nm, v, kod: k }); P.push(c.P[v * 3], c.P[v * 3 + 1], c.P[v * 3 + 2]); }
      idx.push(j);
    }
  }
}
const PF = Float32Array.from(P), uproszczone: number[] = [];
for (const [gr, idx] of grupy) {
  const cel = Math.round(CELE[gr] * skalaCelu) * 3;
  // głowa: bryła bez wnęk oczu i ust (grupowanie przestrzenne) — z daleka twarz to kolor skóry, włosy i czapka z shadera tłumu;
  // wnęki z uproszczonej twarzy dawały z bliska ciemne „oczodoły” (zgłoszenie: kibice jak czaszki)
  let [w] = gr === "glowa" ? [MeshoptSimplifier.simplifySloppy(Uint32Array.from(idx), PF, 3, null, cel, 1)[0]] : MeshoptSimplifier.simplify(Uint32Array.from(idx), PF, 3, cel, 1, gr === "kosz" ? ["Permissive"] : []); // brzegi zostają: kolano, nadgarstek // nogi: brzegi warstw zostają (pierścień kolan, kostki)
  if (w.length > cel * 1.3) [w] = [MeshoptSimplifier.simplifySloppy(Uint32Array.from(idx), PF, 3, null, cel, 1)[0] ?? w];
  if (process.env.KIBIC_DEBUG) console.log(`  ${gr}: ${idx.length / 3} → ${w.length / 3}`); uproszczone.push(...w);
}
// zwarcie: tylko użyte wierzchołki
const uzyte = [...new Set(uproszczone)].sort((x, y) => x - y), nowy = new Map(uzyte.map((v, i) => [v, i]));
const n = uzyte.length, ind = Uint16Array.from(uproszczone, (v) => nowy.get(v)!);
// pozy: skórowanie każdej części raz na pozę
const poz = MAC.map((M) => { const r = new Map<string, { P: Float32Array; N: Float32Array }>(); for (const [nm, c] of m.czesci) r.set(nm, pozujCzesc(c, M, {})); return r; });
const wyj = [0, 1, 2].map(() => ({ P: new Float32Array(n * 3), N: new Float32Array(n * 3) }));
uzyte.forEach((j, i) => { const z = zrodlo[j]; for (let p = 0; p < 3; p++) { const s = poz[p].get(z.c)!; for (let k = 0; k < 3; k++) { wyj[p].P[i * 3 + k] = s.P[z.v * 3 + k] * SKALA + (k === 1 ? PODLOGA : 0); wyj[p].N[i * 3 + k] = s.N[z.v * 3 + k]; } } });
// stopy na podłodze w pozach stojących (klipy przesuwają miednicę), siedzący — stopy na podłodze rzędu
for (let p = 0; p < 3; p++) { let mn = 1e9; for (let i = 0; i < n; i++) mn = Math.min(mn, wyj[p].P[i * 3 + 1]); for (let i = 0; i < n; i++) wyj[p].P[i * 3 + 1] += PODLOGA - mn + 0.0; }
// aCzL: część + położenie w części (−0,5..0,5) w pozie spoczynkowej (pasy szalika, końce szalika)
const czl = new Float32Array(n * 3), bb = new Map<number, [number, number, number, number]>();
// głowa (kod 4): x = głębokość (przód +0,5 … tył −0,5), nie szerokość — shader maluje włosy z położenia w spoczynku (bez łat przy odchylonej głowie)
const lx = (z: { kod: number }, j: number) => (z.kod === 4 ? P[j * 3 + 2] : P[j * 3]);
uzyte.forEach((j) => { const z = zrodlo[j], x = lx(z, j), y = P[j * 3 + 1]; const b = bb.get(z.kod) ?? [1e9, 1e9, -1e9, -1e9]; bb.set(z.kod, [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]); });
uzyte.forEach((j, i) => { const z = zrodlo[j], b = bb.get(z.kod)!; czl[i * 3] = z.kod; czl[i * 3 + 1] = (lx(z, j) - b[0]) / Math.max(1e-6, b[2] - b[0]) - 0.5; czl[i * 3 + 2] = (P[j * 3 + 1] - b[1]) / Math.max(1e-6, b[3] - b[1]) - 0.5; });
// zapis: Float16 nie ma w każdym silniku JS — pozycje/normalne jako Int16 (pozycje ±2,5 m, normalne ±1)
const q = (a: Float32Array, s: number) => Int16Array.from(a, (x) => Math.round(Math.max(-1, Math.min(1, x / s)) * 32767));
const czesci = [q(wyj[0].P, 2.5), q(wyj[0].N, 1), q(wyj[1].P, 2.5), q(wyj[1].N, 1), q(wyj[2].P, 2.5), q(wyj[2].N, 1), q(czl, 6)];
const bufor = Buffer.concat([...czesci.map((a) => Buffer.from(a.buffer)), Buffer.from(ind.buffer)]);
const cel = path.join(path.dirname(new URL(import.meta.url).pathname), "../../src/ui/three/zasoby/kibic4kDane.ts");
fs.writeFileSync(cel, `// Kibic z bliska z modelu postaci 4K (scripts/postac4k/kibic4k.ts) — wygenerowane, nie edytować ręcznie.\n// ${n} wierzchołków, ${ind.length / 3} trójkątów; Int16: P0,N0,P1,N1,P2,N2 (×${n}×3), aCzL (×${n}×3, skala 6), indeksy Uint16.\nexport const KIBIC4K_N = ${n}, KIBIC4K_T = ${ind.length / 3};\nexport const KIBIC4K_DANE = "${bufor.toString("base64")}";\n`);
console.log(`kibic 4K: ${n} wierzchołków, ${ind.length / 3} trójkątów, ${(bufor.length / 1024).toFixed(1)} kB → ${path.relative(process.cwd(), cel)}`);
