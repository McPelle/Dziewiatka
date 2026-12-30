// PL7: żadna piłka w grze się nie powtarza. Zbiera piłki wszystkich rozgrywek (ligi, puchary, związki i podokręgi, Europa, hala, plaża, kadry,
// piłki gospodarzy) i sprawdza: (1) podpis genów nigdy nie wraca, (2) obraz różni się od wszystkich piłek tego samego sezonu i od
// wcześniejszych edycji tych samych rozgrywek. Uruchomienie: npx tsx scripts/pilki-rozgrywek/unikalne.ts [--lata=OD-DO] [--lista]
import { SCIEZKI } from "../../src/data/sciezki";
import { ZPN } from "../../src/engine/zpn";
import { KATALOG, gospodarzeR } from "../../src/engine/naszywkiReprezentacji";
import { CYKL } from "../../src/engine/gospodarzeTurniejow/turnieje";
import { rokCyklu } from "../../src/engine/gospodarzeTurniejow/regionalne";
import { podpisDna } from "../../src/engine/pilkaRozgrywek/dna";
import { malujPilke, maMalarza } from "../../src/engine/pilkaRozgrywek/malowanie";
import { indeksyTekstury } from "../../src/engine/pilkaRozgrywek/wzory";
import { turniejEliminacji } from "../../src/engine/pilkaRozgrywek/eliminacje";
import { pilkaDlaTozsamosci, pilkaFP, pilkaWpisu, type PilkaMeczu } from "../../src/engine/pilki";
import { tozsamoscLigi, tozsamoscPucharuOkregowego, tozsamoscPucharuPolski, tozsamoscPucharuZpn, tozsamoscSuperpucharu, tozsamoscSuperpucharuUefa, tozsamoscUefa } from "../../src/engine/realizmMeczu/oprawaRozgrywek/tozsamosc";
import type { StanGry } from "../../src/engine/types";
const arg = process.argv.find((x) => x.startsWith("--lata="))?.slice(7).split("-").map(Number), OD = arg?.[0] ?? 2026, DO = arg?.[1] ?? 2086, LISTA = process.argv.includes("--lista");
const T0 = Date.now(), W = 40, H = 20, PROG_ROK = 17, PROG_EDYCJE = 13; // średnia różnica barwy punktu (0–255) — poniżej tego piłki wyglądają podobnie
const obrazM = (p: PilkaMeczu): Uint8ClampedArray => { const d = new Uint8ClampedArray(W * H * 4); malujPilke(p.wzor, p.barwy, W, H, d, maMalarza(p.wzor) ? null : indeksyTekstury(p.wzor, W, H), undefined, p.dna); return d; };
const WAGA = Array.from({ length: H }, (_, j) => Math.sin(((j + 0.5) / H) * Math.PI)), SW = WAGA.reduce((a, b) => a + b, 0) * W * 3;
const roznica = (a: Uint8ClampedArray, b: Uint8ClampedArray) => { let s = 0; for (let j = 0; j < H; j++) { let w = 0; for (let i = 0; i < W; i++) { const o = (j * W + i) * 4; w += Math.abs(a[o] - b[o]) + Math.abs(a[o + 1] - b[o + 1]) + Math.abs(a[o + 2] - b[o + 2]); } s += w * WAGA[j]; } return s / SW; };
type T = Parameters<typeof pilkaDlaTozsamosci>[1]; const ligi: [string, T][] = [], byly = new Set<string>();
for (const s of SCIEZKI) s.ligi.forEach((l, i) => { const t = tozsamoscLigi(l.nazwa, i + 1) as T, p = pilkaDlaTozsamosci({ sezon: 2060, kluby: {} } as unknown as StanGry, t), k = p.dna?.k ?? l.nazwa; if (byly.has(k)) return; byly.add(k); ligi.push([l.nazwa, t]); });
for (const z of Object.values(ZPN)) { ligi.push([`Puchar ${z.kod}`, tozsamoscPucharuZpn(z, "1/8 finału") as T], [`Superpuchar ${z.kod}`, tozsamoscSuperpucharu(z) as T]); }
ligi.push(["STS Puchar Polski", tozsamoscPucharuPolski("1/8") as T], ["STS Puchar Polski — finał", tozsamoscPucharuPolski("final") as T], ["Superpuchar Polski", tozsamoscSuperpucharu() as T]);
for (const u of ["LM", "LE", "LK"] as const) { ligi.push([u, tozsamoscUefa(u, "liga" as never) as T]); if (u === "LM") ligi.push(["LM finał", tozsamoscUefa(u, "final" as never) as T]); }
void tozsamoscPucharuOkregowego;
const jest = (w: (typeof KATALOG)[number], r: number) => w.cykl ? !!(CYKL as Record<string, { rok: (r: number) => boolean }>)[w.cykl]?.rok(r) : w.cyklD ? rokCyklu(w.cyklD, r) : r % 2 === 0;
const KADRY = KATALOG.filter((w) => (w.typ === "turniej" || w.typ === "finaly" || w.typ === "eliminacje") && !turniejEliminacji(w));
const FP: [string, Parameters<typeof pilkaFP>[0]][] = [["Futsal Ekstraklasa", { dysc: "futsal", poziom: 1, nazwa: "", klucz: "" }], ["1. Liga Futsalu", { dysc: "futsal", poziom: 2, nazwa: "", klucz: "" }], ["2. Liga Futsalu", { dysc: "futsal", poziom: 3, nazwa: "", klucz: "" }],
  ...Object.values(ZPN).map((z) => [`Futsal ${z.woj}`, { dysc: "futsal", poziom: 4, nazwa: "", klucz: `f:${z.woj}` }] as [string, Parameters<typeof pilkaFP>[0]]),
  ["Puchar futsalu", { dysc: "futsal", poziom: 1, nazwa: "", klucz: "", faza: "puchar" }], ["Superpuchar futsalu", { dysc: "futsal", poziom: 1, nazwa: "", klucz: "", faza: "superpuchar" }], ["Plaża 1", { dysc: "plaza", poziom: 1, nazwa: "", klucz: "" }], ["Plaża 2", { dysc: "plaza", poziom: 2, nazwa: "", klucz: "" }], ["Plaża puchar", { dysc: "plaza", poziom: 1, nazwa: "", klucz: "", faza: "puchar" }], ["Plaża finał", { dysc: "plaza", poziom: 1, nazwa: "", klucz: "", faza: "final" }]];
const podpisy = new Map<string, string>(), hist = new Map<string, { r: number; o: Uint8ClampedArray }[]>(); let n = 0, zleP = 0, zleR = 0, zleE = 0, min = 999, minE = 999; const wyn: string[] = [];
const KLUBY = Array.from({ length: 12 }, (_, i) => `klub-${i * 7919}`);
for (let r = OD; r <= DO; r++) {
  if (Date.now() - T0 > 1000 * 60 * 25) { console.log("przerwano: limit czasu"); process.exit(2); }
  const s = { sezon: r, kluby: {} } as unknown as StanGry, L: [string, PilkaMeczu][] = [];
  for (const [nz, t] of ligi) L.push([nz, pilkaDlaTozsamosci(s, t)]); L.push(["Superpuchar UEFA", pilkaDlaTozsamosci(s, tozsamoscSuperpucharuUefa(r) as T)]);
  for (const [nz, o] of FP) L.push([nz, pilkaFP({ ...o, sezon: r })]);
  for (const w of KADRY) if (jest(w, r)) { const g = w.typ === "eliminacje" ? [] : gospodarzeR(w, r); L.push([w.klucz, pilkaWpisu(undefined, w, r, g)]); if (w.typ === "turniej" && w.kat[0] === "A") L.push([`${w.klucz} finał`, pilkaWpisu(undefined, w, r, g, "Finał")]); }
  for (const k of KLUBY) L.push([`gospodarz ${k}`, pilkaDlaTozsamosci(s, { klucz: "sparing", rodzaj: "sparing", poziom: 9, zpn: "", nazwa: "Mecz towarzyski" } as T, k)]);
  // w jednym związku żaden wzór nie występuje w dwóch klasach
  const wz = new Map<string, string>(); for (const [nz, p] of L) { const [, z, rodz] = p.dna?.k.split("|") ?? []; if (!z || rodz !== "liga") continue; const q = `${z}|${p.wzor}`, b = wz.get(q); if (b) { zleR++; if (wyn.length < 40) wyn.push(`${r}: ${nz} — wzór ${p.wzor} ma też ${b}`); } wz.set(q, nz); }
  const ob = L.map(([, p]) => obrazM(p));
  L.forEach(([nz, p], i) => { n++;
    const pd = p.dna ? podpisDna(p.dna) : `${p.id}|${p.wzor}|${JSON.stringify(p.barwy)}`, b = podpisy.get(pd); if (b && p.dna) { zleP++; if (wyn.length < 40) wyn.push(`podpis: ${nz} ${r} = ${b}`); } podpisy.set(pd, `${nz} ${r}`);
    for (let j = 0; j < i; j++) { if (!p.dna && !L[j][1].dna) continue; /* dwie prawdziwe piłki ze zdjęć (np. jedna piłka 1.–3. ligi) zostają takie jak w rzeczywistości */ const d = roznica(ob[i], ob[j]); if (d < min) min = d; if (d < PROG_ROK) { zleR++; if (wyn.length < 40 || LISTA) wyn.push(`${r}: ${nz} ~ ${L[j][0]} (${d.toFixed(1)}; ${p.wzor}/${L[j][1].wzor}${p.dna ? "" : ", zdjęcie"}${L[j][1].dna ? "" : ", zdjęcie"})`); } }
    const h = hist.get(nz) ?? []; for (const e of h) { const d = roznica(ob[i], e.o); if (d < minE) minE = d; if (d < PROG_EDYCJE) { zleE++; if (wyn.length < 40 || LISTA) wyn.push(`${nz}: ${r} ~ ${e.r} (${d.toFixed(1)}; ${p.wzor})`); } } h.push({ r, o: ob[i] }); hist.set(nz, h); });
}
wyn.forEach((x) => console.log(`✗ ${x}`));
console.log(`${zleP + zleR + zleE ? "✘" : "✓"} piłki unikalne: ${n} piłek (${OD}–${DO}), powtórzone geny ${zleP}, podobne w tym samym roku ${zleR} (najbliższe ${min.toFixed(1)}), podobne do dawnej edycji ${zleE} (najbliższe ${minE.toFixed(1)})`);
process.exit(zleP + zleR + zleE ? 1 : 0);
