// TEST: pary butów w całym świecie gry — powtórki, podobne pary, najmniejsza różnica w jednej marce (korki i halówki osobno), trwałość par, układy podeszew.
// Użycie: npx tsx scripts/korki/pary.ts [ile ścieżek=2] [--hala]
// Miary: „podobna para” = ten sam znak, kolor cholewki, akcent i wzór (odciskWizualny — miara z paczki P2); „cechy” = 10 cech widocznych gołym okiem.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import * as GK from "../../src/engine/generatorKorkow";
import type { StanGry, Klub } from "../../src/engine/types";

const ile = Number(process.argv[2] ?? 2), hala = process.argv.includes("--hala"), cisza = <T,>(f: () => T): T => { const l = console.log; console.log = () => {}; try { return f(); } finally { console.log = l; } };
const G = GK as unknown as Record<string, unknown>, cechy = G.cechyPary as ((b: GK.SprzetButow, hala?: boolean) => string[]) | undefined, halowki = G.halowkiZRejestru as typeof GK.sprzetZRejestru | undefined;
let bledy = 0; const ok = (w: boolean, t: string) => { if (!w) { bledy++; console.log(`  ✗ ${t}`); } };
for (const sc of SCIEZKI.slice(0, ile)) {
  ustawZiarno(4646); const st = cisza(() => nowaGra("Pary", sc)) as StanGry, data = new Date(st.sezon, 7, 15); GK.ustawCzasSprzetu(st.sezon, data);
  const t0 = performance.now(); cisza(() => GK.rejestrujSwiatSprzetu(st as never, data)); const t1 = performance.now();
  const P: { k: string; b: GK.SprzetButow; c: string[] }[] = [];
  for (const k of Object.values(st.kluby) as Klub[]) for (const id of k.zawodnicy ?? []) { const z = st.zawodnicy[id]; if (!z) continue; const o = { id: z.id, dna: z.dna, wiek: z.wiek, poziom: k.poziom, umiej: z.umiej, poz: z.poz, bramkarz: z.poz === "BR" }, b = hala && halowki ? halowki(o) : GK.sprzetZRejestru(o); P.push({ k: k.id, b, c: cechy ? cechy(b, hala) : [] }); }
  const licz = (L: typeof P) => { const z = new Set<string>(); let n = 0; for (const p of L) { if (z.has(p.b.odciskWizualny)) n++; z.add(p.b.odciskWizualny); } return n; };
  const klucze = [...new Set(P.map((p) => p.k))], wK = new Map<string, typeof P>(); for (const p of P) { if (!wK.has(p.k)) wK.set(p.k, []); wK.get(p.k)!.push(p); }
  const wDruzynie = klucze.map((k) => licz(wK.get(k)!)), mecze: number[] = []; for (let i = 0; i < 400; i++) mecze.push(licz([...wK.get(klucze[(i * 7) % klucze.length])!, ...wK.get(klucze[(i * 13 + 5) % klucze.length])!]));
  const syg = new Set(P.map((p) => p.b.sygnatura)).size, rozne = (a: string[], b: string[]) => a.reduce((s, x, i) => s + (x !== b[i] ? 1 : 0), 0); let min = 99; const hist: Record<number, number> = {};
  const mk = new Map<string, typeof P>(); for (const p of P) { const m = p.b.marka.id; if (!mk.has(m)) mk.set(m, []); mk.get(m)!.push(p); }
  if (cechy) for (const L of mk.values()) for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { const r = rozne(L[i].c, L[j].c); hist[r] = (hist[r] ?? 0) + 1; min = Math.min(min, r); }
  const war = new Map<string, number>(); for (const p of P) { const v = (G.wariantButa as ((b: GK.SprzetButow) => { opis: string }) | undefined)?.(p.b).opis ?? p.b.kroj; war.set(v, (war.get(v) ?? 0) + 1); }
  const jas = (p: (typeof P)[number]) => { const k = p.b.kolorystyka.baza; const n = parseInt(k.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx - mn < 40 ? (mx < 80 ? "czarne" : mn > 190 ? "białe" : "szare") : "kolorowe"; }, kol = new Map<string, number>(); for (const p of P) kol.set(jas(p), (kol.get(jas(p)) ?? 0) + 1);
  console.log(`${sc.id}: par ${P.length}, powtórzonych ${P.length - syg}, podobnych w świecie ${licz(P)}, w drużynie maks. ${Math.max(...wDruzynie)}, w meczu maks. ${Math.max(...mecze)} (mecze z podobną parą ${mecze.filter((x) => x).length}/400), najmniejsza różnica w marce ${min === 99 ? "—" : `${min}/10`} ${JSON.stringify(hist).slice(0, 90)}; wariant>0: ${P.filter((p) => p.b.wariant).length}, maks. ${Math.max(...P.map((p) => p.b.wariant))}; czas ${(t1 - t0).toFixed(0)} ms`);
  console.log(`   warianty ${[...war].map(([a, b]) => `${a} ${Math.round((b / P.length) * 100)}%`).join(", ")}; cholewki ${[...kol].map(([a, b]) => `${a} ${Math.round((b / P.length) * 100)}%`).join(", ")}; marek ${mk.size}, największa ${Math.max(...[...mk.values()].map((l) => l.length))}`);
  if (!cechy) continue;
  ok(P.length === syg && licz(P) === 0, "powtórzone albo podobne pary w świecie"); ok(Math.max(...mecze) === 0 && Math.max(...wDruzynie) === 0, "podobne pary w meczu lub drużynie"); ok(min >= GK.MIN_ROZNIC, `najmniejsza różnica w marce ${min}`);
  // cztery warianty (skarpeta / niskie × sznurówki / bez): co najmniej po 3 modele, korki i halówki
  for (const h of [false, true]) { const M = new Map<string, Set<string>>(); for (const p of P) { const b = h ? GK.halowkiZRejestru({ id: p.b.id }) : p.b, w = GK.wariantButa(b), kl = `${w.skarpeta ? "skarpeta" : "niskie"}/${w.sznurowki ? "sznurówki" : "bez"}`; if (!M.has(kl)) M.set(kl, new Set()); M.get(kl)!.add(b.model); } console.log(`   modele ${h ? "halówek" : "korków"} na wariant: ${[...M].map(([k, v]) => `${k} ${v.size}`).join(", ")}`); ok(M.size === 4 && [...M.values()].every((v) => v.size >= 3), "za mało modeli w którymś wariancie"); }
  // trwałość: nowy pakiet producenta i wczytanie gry nie zmieniają par noszonych dłużej
  const obraz = () => new Map(P.map((p) => { const b = GK.sprzetZRejestru({ id: p.b.id }); return [p.b.id, { t: `${b.model}|${b.odciskWizualny}`, od: `${b.od.sezon}.${b.od.pakiet}` }]; })), A = obraz(); GK.ustawCzasSprzetu(st.sezon, new Date(st.sezon, 11, 1)); GK.przydzielParySwiata(st as never); const B = obraz(), zm = [...A].filter(([i, a]) => B.get(i)!.od === a.od && B.get(i)!.t !== a.t).length;
  const pam = JSON.parse(JSON.stringify(GK.pamiecPar() ?? {})); GK.wyczyscPamiecSprzetu(); GK.ustawCzasSprzetu(st.sezon, new Date(st.sezon, 11, 1)); GK.wczytajPary(pam); GK.przydzielParySwiata(st as never); const C = obraz(), zw = [...B].filter(([i, b]) => C.get(i)!.t !== b.t).length;
  console.log(`   trwałość: inna para mimo braku zmiany butów ${zm}, po wczytaniu gry ${zw}`); ok(zm <= P.length * 0.005 && zw === 0, "zawodnik zmienił buty bez powodu");
}
// układ kołków i bieżnik: każdy model świata inny, na każdej nawierzchni
{ const M = new Set<string>(); for (const m of GK.MARKI) for (const l of m.linie) for (const p of l.poziomy) for (let g = 1; g <= 12; g++) { const suf = { elita: "Elita", pro: "Pro", akademia: "Akademia", klub: "Klub", market: "" }[p]; M.add(`${m.nazwa} ${l.nazwa} ${g}${suf && l.kategoria !== "budzet" && l.kategoria !== "dziecieca" ? " " + suf : ""}`); }
  for (const r of ["FG", "SG", "AG", "MG", "TF", "IC"] as const) { const Z = new Map<string, string>(); let dub = 0; for (const n of M) { const k = GK.podpisPodeszwy(GK.modelPodeszwy(r === "IC" ? `${n} Hala` : n, r)); if (Z.has(k)) dub++; Z.set(k, n); } console.log(`podeszwy ${r}: modeli ${M.size}, powtórzonych układów ${dub}`); ok(dub === 0, `powtórzony układ podeszwy ${r}`); } }
console.log(bledy ? `✗ błędów: ${bledy}` : "WYNIK: OK"); process.exit(bledy ? 1 : 0);
