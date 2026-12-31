// Próba podobieństwa twarzy (plan 3.8; G65, 1.2a): 1200 osób z DNA ze wszystkich grup na meczu (zawodnicy, sędziowie, trenerzy, sztab, juniorzy, dzieci z eskorty, kibice, stewardzi, policja, dziennikarze; także kobiety) — żadne dwie nie mogą wyglądać tak samo.
// Potem chód i postawa (SR1): tempo, długość kroku, wymach rąk, garb, pochylenie, rozstaw stóp, barki, biodra — każda osoba porusza się po swojemu, z wiekiem ciężej.
// Porównanie po tym, co widać: kształt głowy i twarzy (morfy w swoich zakresach), karnacja, oczy, włosy, linia włosów, zarost, brwi, wiek skóry.
// Użycie: npx tsx scripts/grafika4k/podobienstwo.ts [ile osób]
import { parametryTwarzy, zakresMorfu, type ParametryTwarzy } from "../../src/ui/three/twarzParametry";

const ILE = +(process.argv[2] ?? 1200), ROLE = ["zawodnik", "sedzia", "trener", "kibic", "sztab", "junior", "dziecko", "steward", "policjant", "dziennikarz"], KOBIETY = new Set(["kibic", "sztab", "steward", "policjant", "dziennikarz", "dziecko"]);
const barwa = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export type Osoba = { id: string; p: ParametryTwarzy; w: number[] };
let nazwy: string[] = [];
/** odległość wyglądu: 0 — bliźniaki, ok. 1 — zupełnie inne osoby */
export const roznica = (a: Osoba, b: Osoba) => {
  let s = 0; for (let k = 0; k < a.w.length; k++) s += (a.w[k] - b.w[k]) ** 2; const bryla = Math.sqrt(s / a.w.length), p = a.p, q = b.p;
  return bryla * 1.6 + barwa(p.skora, q.skora) * 0.5 + barwa(p.wlosy, q.wlosy) * 0.35 + barwa(p.oczy, q.oczy) * 0.2 + (p.fryzura3d === q.fryzura3d && p.fryzura === q.fryzura ? 0 : 0.18) + (p.zarost === q.zarost ? 0 : 0.12) + Math.abs(p.linia - q.linia) * 0.3 + Math.abs(p.brwiGrub - q.brwiGrub) * 0.1 + Math.abs(p.wiek - q.wiek) * 0.004;
};
/** Osoba do porównania z parametrów twarzy. */
export const doPorownania = (id: string, p: ParametryTwarzy): Osoba => { if (!nazwy.length) nazwy = Object.keys(p.morfy).filter((n) => !/^e_/.test(n) && zakresMorfu(n)); return { id, p, w: nazwy.map((n) => { const [a, b] = zakresMorfu(n)!; return ((p.morfy[n] ?? 0) - a) / Math.max(1e-6, b - a); }) }; };
const start = async () => { const osoby: Osoba[] = Array.from({ length: ILE }, (_, i) => {
  const rola = ROLE[i % ROLE.length], seed = `${rola}:${i}`, nr = Math.floor(i / ROLE.length), p = parametryTwarzy({ seed, dna: Math.imul(i + 1, 2654435761) >>> 0, rola: rola === "dziecko" ? "junior" : rola, ...(rola === "dziecko" ? { dziecko: true } : {}), plec: KOBIETY.has(rola) && nr % 5 < 2 ? "K" : "M", wiek: rola === "dziecko" ? 9 : rola === "junior" ? 15 + (nr % 5) : rola === "zawodnik" ? 17 + (nr * 7) % 20 : 24 + (nr * 11) % 45 } as Parameters<typeof parametryTwarzy>[0]);
  return doPorownania(seed, p);
});
const pary: [number, string, string][] = []; let suma = 0, n = 0, blizniaki = 0;
for (let i = 0; i < ILE; i++) { let m = 9, kto = -1; for (let j = 0; j < ILE; j++) { if (j === i) continue; const d = roznica(osoby[i], osoby[j]); suma += d; n++; if (d < m) { m = d; kto = j; } } if (i < kto || m > 0) pary.push([m, osoby[i].id, osoby[kto].id]); if (m < 0.05) blizniaki++; }
pary.sort((a, b) => a[0] - b[0]);
console.log(`osób ${ILE}, cech bryły ${nazwy.length}, średnia różnica ${(suma / n).toFixed(3)}, najbliższy sąsiad: najmniej ${pary[0][0].toFixed(3)}, mediana ${pary[pary.length >> 1][0].toFixed(3)}`);
console.log("najbardziej podobne:", pary.slice(0, 5).map(([d, a, b]) => `${a} – ${b} (${d.toFixed(3)})`).join("; "));
const gr = new Map<string, number[]>(); for (const [d, a] of pary) { const g = a.split(":")[0]; (gr.get(g) ?? gr.set(g, []).get(g)!).push(d); } console.log("najbliższy sąsiad wg grup (najmniej / mediana):", [...gr.entries()].map(([g, v]) => { v.sort((x, y) => x - y); return `${g} ${v[0].toFixed(2)} / ${v[v.length >> 1].toFixed(2)}`; }).join("; "));
console.log(blizniaki ? `✗ prawie jednakowych twarzy: ${blizniaki}` : "✓ żadnych bliźniaków");
await import("../testy-gry/srodowisko"); await import("../studio-grafiki/generatory/stadiony/atrapaDom"); const { stylZDna } = await import("../../src/ui/three/pilkarzModel"); let zle = 0;
for (const [rola, wiek] of [["sedzia", 34], ["trener", 48], ["sztab", 45], ["zawodnik", 25]] as const) { const C = ["tempo", "krok", "wymach", "garb", "pochyl", "stopy", "barki", "bioda", "skretBarkow", "podskok"] as const, st = Array.from({ length: 400 }, (_, i) => stylZDna(Math.imul(i + 5000, 2654435761) >>> 0, rola as never, wiek)), min = C.map((c) => Math.min(...st.map((s) => s[c]))), roz = C.map((c, k) => Math.max(...st.map((s) => s[c])) - min[k] || 1);
  const W = st.map((s) => C.map((c, k) => (s[c] - min[k]) / roz[k])), naj = W.map((a, i) => Math.min(...W.map((b, j) => (i === j ? 9 : Math.sqrt(a.reduce((x, v, k) => x + (v - b[k]) ** 2, 0) / C.length))))).sort((x, y) => x - y), stary = stylZDna(Math.imul(5000, 2654435761) >>> 0, rola as never, 72); if (naj[0] < 0.02) zle++;
  console.log(`chód i postawa, ${rola}, 400 osób: najbliższy sąsiad ${naj[0].toFixed(3)}, mediana ${naj[200].toFixed(3)}; tempo ${Math.min(...st.map((s) => s.tempo)).toFixed(2)}–${Math.max(...st.map((s) => s.tempo)).toFixed(2)}, krok ${Math.min(...st.map((s) => s.krok)).toFixed(2)}–${Math.max(...st.map((s) => s.krok)).toFixed(2)}; ta sama osoba w wieku ${wiek} i 72 lat: tempo ${st[0].tempo.toFixed(2)} → ${stary.tempo.toFixed(2)}, garb ${st[0].garb.toFixed(3)} → ${stary.garb.toFixed(3)}`); }
console.log(zle ? "✗ są osoby o tym samym chodzie" : "✓ każdy chodzi po swojemu"); process.exit(blizniaki || zle ? 1 : 0); };
if (process.argv[1]?.endsWith("podobienstwo.ts")) void start();
