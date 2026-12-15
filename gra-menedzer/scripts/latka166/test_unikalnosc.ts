// Łatka 1.6.6 — unikalność twarzy: 10 000 osób (DNA z roli i id, jak w grze) → parametryTwarzy; duplikaty pełnego wektora
// parametrów i „bliźniaki” (wszystkie parametry ciągłe w 2% zakresu + te same cechy dyskretne). Liczy też wymiary przestrzeni.
//   npx tsx scripts/latka166/test_unikalnosc.ts [N]
import "../testy-gry/srodowisko";
import { parametryTwarzy } from "../../src/ui/three/twarzParametry";
import { dnaOsoby, type RolaOsoby } from "../../src/engine/dna";

const N = +(process.argv[2] ?? 10000);
const ROLE: RolaOsoby[] = ["zawodnik", "sztab", "inna", "sedzia", "kibic", "policjant", "steward", "dziennikarz", "prezes", "trener"];
const KRAJE = ["Polska", "Polska", "Polska", "Niemcy", "Nigeria", "Japonia", "Brazylia", "Ukraina"];
type Wek = { ciagle: number[]; dyskr: string };
const liscie = (o: unknown, pre = "", out: [string, number | string][] = []) => {
  if (typeof o === "number") out.push([pre, o]); else if (typeof o === "string" || typeof o === "boolean") out.push([pre, String(o)]);
  else if (Array.isArray(o)) o.forEach((x, i) => liscie(x, `${pre}[${i}]`, out)); else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) liscie(v, pre ? `${pre}.${k}` : k, out);
  return out;
};
const wek: Wek[] = []; const klucze = new Set<string>(); let pelneDup = 0;
for (let i = 0; i < N; i++) {
  const rola = ROLE[i % ROLE.length]; const dna = dnaOsoby(rola, `osoba-${i}`);
  const p = parametryTwarzy({ seed: `Osoba ${i}`, dna, wiek: 20 + (i * 7) % 55, kraj: KRAJE[i % KRAJE.length], rola });
  const l = liscie(p); const k = JSON.stringify(l);
  if (klucze.has(k)) pelneDup++; klucze.add(k);
  // ciągłe = liczby niecałkowite gdziekolwiek w próbce; dyskretne = reszta
  wek.push({ ciagle: l.filter(([, v]) => typeof v === "number").map(([, v]) => v as number), dyskr: l.filter(([, v]) => typeof v !== "number").map(([, v]) => v).join("|") });
}
const D = wek[0].ciagle.length;
const min = Array(D).fill(Infinity), max = Array(D).fill(-Infinity);
for (const w of wek) w.ciagle.forEach((v, j) => { if (v < min[j]) min[j] = v; if (v > max[j]) max[j] = v; });
const zmienne = [...Array(D).keys()].filter((j) => max[j] - min[j] > 1e-9);
// bliźniaki: kubełki 2% zakresu na pierwszych 12 zmiennych → porównanie wszystkich zmiennych w kubełku
const kub = new Map<string, number[]>();
wek.forEach((w, i) => { const k = zmienne.slice(0, 12).map((j) => Math.floor(((w.ciagle[j] - min[j]) / (max[j] - min[j])) * 50)).join(",") + "#" + w.dyskr; (kub.get(k) ?? kub.set(k, []).get(k)!).push(i); });
let blizniaki = 0;
for (const idx of kub.values()) for (let a = 0; a < idx.length; a++) for (let b = a + 1; b < idx.length; b++) {
  const A = wek[idx[a]], B = wek[idx[b]];
  if (zmienne.every((j) => Math.abs(A.ciagle[j] - B.ciagle[j]) <= 0.02 * (max[j] - min[j]))) blizniaki++;
}
console.log(`próbka: ${N} osób (${ROLE.length} ról, ${new Set(KRAJE).size} krajów, wiek 20–74)`);
console.log(`parametrów liczbowych twarzy: ${D}, w tym zmiennych w próbce: ${zmienne.length}`);
console.log(`identyczne wektory parametrów: ${pelneDup}`);
console.log(`„bliźniaki” (wszystkie parametry w 2% zakresu, te same cechy dyskretne): ${blizniaki}`);
console.log(`przestrzeń: ≥ 50^${zmienne.length} ≈ 10^${(zmienne.length * Math.log10(50)).toFixed(0)} rozróżnialnych kombinacji (krok 2% na parametr)`);
process.exit(pelneDup || blizniaki ? 1 : 0);
