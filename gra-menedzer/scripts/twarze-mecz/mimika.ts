// TEST mimiki i podpisu twarzy: każdy zawodnik świata gry ma inną twarz, spoczynkowa mina jest neutralna, a ta sama emocja wygląda u każdego inaczej.
// Użycie: npx tsx scripts/twarze-mecz/mimika.ts [nr ścieżki=0]
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { morfyMimiki, parametryTwarzy, type EmocjaTwarzy, type ParametryTwarzy } from "../../src/ui/three/twarzParametry";
import type { StanGry } from "../../src/engine/types";

const l0 = console.log; ustawZiarno(4646); console.log = () => {}; const s = nowaGra("Mimika", SCIEZKI[+(process.argv[2] ?? 0)]) as StanGry; console.log = l0;
let bledy = 0; const ok = (w: boolean, t: string) => { if (!w) { bledy++; l0(`  ✗ ${t}`); } }, q = (a: number[], p: number) => [...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];
const P: ParametryTwarzy[] = Object.values(s.zawodnicy).filter((z) => z?.dna != null).map((z) => parametryTwarzy({ dna: z!.dna!, seed: `${z!.imie} ${z!.nazwisko}`, wiek: z!.wiek, kraj: z!.kraj, rola: "zawodnik" } as never));
// podpis twarzy: rysy (bez miny) co 0,08, karnacja, włosy, oczy, brwi
const podpis = (p: ParametryTwarzy) => Object.entries(p.morfy).filter(([n]) => !/^e_/.test(n)).map(([n, w]) => `${n}${Math.round(w / 0.08)}`).join(",") + `|${p.skora.map((x) => Math.round(x * 24))}|${p.fryzura3d}${p.fryzura}|${p.oczy.map((x) => Math.round(x * 10))}|${Math.round(p.brwiGrub * 10)}`;
const Z = new Set(P.map(podpis)); l0(`twarze: ${P.length}, powtórzonych podpisów ${P.length - Z.size}`); ok(Z.size === P.length, "powtórzona twarz");
// neutralna mina: bilans brwi (ściągnięte − uniesione) i ust (kąciki w górę − w dół)
const N = P.map((p) => morfyMimiki(p.mimika, {})), brwi = N.map((w) => w.e_brwiDL + w.e_brwiDP - w.e_brwiWew * 2 - w.e_brwiZewL - w.e_brwiZewP), usta = N.map((w) => w.e_usmL + w.e_usmP - 2 * w.e_smutek);
l0(`spoczynek: brwi mediana ${q(brwi, 0.5).toFixed(2)} (5% ${q(brwi, 0.05).toFixed(2)}, 95% ${q(brwi, 0.95).toFixed(2)}), usta mediana ${q(usta, 0.5).toFixed(2)}`); ok(Math.abs(q(brwi, 0.5)) < 0.12 && q(brwi, 0.95) < 0.45, "spoczynkowe brwi nie są neutralne");
// ta sama emocja u różnych osób (w spoczynku różni kształt twarzy, mina ma być spokojna u wszystkich)
const E: Record<string, EmocjaTwarzy> = { radość: { radosc: 1 }, złość: { zlosc: 1 }, skupienie: { skupienie: 1 }, zmęczenie: { zmeczenie: 1 }, smutek: { smutek: 1 }, zdziwienie: { zdziwienie: 1 }, krzyk: { krzyk: 1 }, spoczynek: {} };
for (const [n, e] of Object.entries(E)) { const W = P.map((p) => Object.values(morfyMimiki(p.mimika, e))), S = new Set(W.map((w) => w.map((x) => Math.round(x / 0.02)).join(","))); let suma = 0, ile = 0, blisko = 9; for (let i = 0; i < W.length; i += 7) for (let j = i + 1; j < W.length; j += 11) { const d = W[i].reduce((a, x, k) => a + Math.abs(x - W[j][k]), 0); suma += d; ile++; if (d < blisko) blisko = d; }
  l0(`${n}: powtórzonych min ${W.length - S.size}, średnia różnica między osobami ${(suma / ile).toFixed(2)}, najbliższa para ${blisko.toFixed(3)}`); ok(n === "spoczynek" || W.length - S.size <= W.length * 0.002, `${n}: powtórzone miny`); ok(suma / ile > (n === "spoczynek" ? 0.25 : 0.6), `${n}: osoby pokazują to tak samo`); }
const mr = P.map((p) => p.mimika.mruganie); l0(`mruganie na minutę: ${q(mr, 0.05).toFixed(0)}–${q(mr, 0.95).toFixed(0)}`);
const fr: Record<string, number> = {}; for (const p of P) { const k = p.fryzura3d ?? ["krótko", "maszynka", "", "ogolona"][p.fryzura] ?? "malowana"; fr[k] = (fr[k] ?? 0) + 1; } l0("fryzury:", Object.entries(fr).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round((v / P.length) * 100)}%`).join(", "));
const mlodzi = P.filter((p) => p.wiek < 19); l0(`do 18 lat z brodą: ${mlodzi.filter((p) => p.zarost >= 2).length} z ${mlodzi.length}`); ok(!mlodzi.some((p) => p.zarost >= 2), "nastolatek z pełną brodą");
l0(bledy ? `✗ błędów: ${bledy}` : "WYNIK: OK"); process.exit(bledy ? 1 : 0);
