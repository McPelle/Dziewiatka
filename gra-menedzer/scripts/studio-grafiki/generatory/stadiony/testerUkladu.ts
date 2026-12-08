// Tester układu trybun (engine/ukladTrybun.ts) i planu reklam sponsorów (sponsorzyStadionu3d.planReklamStadionu):
// dla pojemności 300–80 000 i każdej lokalizacji domyślna pozycja ducha jest poprawna (bez kolizji, ≥ pas bezpieczeństwa),
// środek boiska / pas boczny / tyłem do boiska / poza działką → błąd; reklamy tylko po podpisaniu umowy i tylko w klubie gracza.
//   npx tsx scripts/studio-grafiki/generatory/stadiony/testerUkladu.ts
import { domyslnaPozycja, obrysyIstniejacych, walidujPozycje, wymiaryTrybuny } from "../../../../src/engine/ukladTrybun";
import { planReklamStadionu } from "../../../../src/ui/three/sponsorzyStadionu3d";
import type { Konstrukcja, Strona } from "../../../../src/engine/projektTrybuny";
let bl = 0, n = 0; const zle = (t: string) => { bl++; console.log("BŁĄD", t); };
const STRONY: Strona[] = ["zachodnia", "wschodnia", "polnocna", "poludniowa", "naroznik"];
// warianty jak wariantyRozbudowy: dostawka 10%, rozbudowa 20% (nadbudowa — wolno na istniejącą trybunę), nowa trybuna 40% (wolne miejsce)
const statN: Record<string, number> = {};
for (const poj of [300, 1200, 3000, 8000, 15000, 30000, 45000, 80000]) for (const k of ["wal", "modulowa", "stalowa", "zelbetowa"] as Konstrukcja[]) for (const st of STRONY) for (const [wi, ul] of [[0, 0.1], [1, 0.2], [2, 0.4]] as [number, number][]) {
  const miejsca = Math.max(100, Math.round(poj * ul)); const w = wymiaryTrybuny(miejsca, k); const ist = obrysyIstniejacych(poj); n++; const rozb = wi < 2;
  const p = domyslnaPozycja(st, w, ist, rozb); const wa = walidujPozycje(p, w, ist, rozb);
  if (!wa.ok) { if (!rozb && poj >= 30000) { statN.nowaNieMiesci = (statN.nowaNieMiesci ?? 0) + 1; continue; } zle(`${poj}/${k}/${st}/w${wi}: domyślna pozycja niepoprawna — ${wa.bledy.join(" ")}`); }
}
console.log("wielkie stadiony bez miejsca na OSOBNĄ trybunę (gra proponuje wtedy rozbudowę):", statN.nowaNieMiesci ?? 0);
const w = wymiaryTrybuny(3000, "stalowa"), ist = obrysyIstniejacych(8000);
const przyp: [string, Parameters<typeof walidujPozycje>[0], boolean][] = [
  ["środek boiska", { x: 0, z: 0, rot: 0 }, false], ["pas boczny (2 m od linii)", { x: 0, z: 34 + 2 + w.gl / 2, rot: 0 }, false],
  ["tyłem do boiska", { x: 0, z: 120, rot: 180 }, false], ["poza działką", { x: 0, z: 200, rot: 0 }, false],
  ["daleko za główną", { x: 0, z: 110, rot: 0 }, true], ["bokiem 90°", { x: 0, z: 110, rot: 90 }, false],
];
for (const [opis, p, ok] of przyp) { n++; const r = walidujPozycje(p, w, ist); if (r.ok !== ok) zle(`${opis}: oczekiwano ${ok ? "OK" : "błędu"}, jest ${r.ok ? "OK" : r.bledy.join(" ")}`); else console.log(`ok   ${opis}: ${r.ok ? "OK" : r.bledy[0]}${r.uwagi.length ? " · " + r.uwagi[0] : ""}`); }
// reklamy
const klub: any = { id: "k1", poziom: 1, nazwa: "Test" };
const s: any = { mojKlub: "k1", sezon: 2026, sponsorzy: [{ nazwa: "Arena Kruszywa", typ: "stadionowy", sezonDo: 2028 }, { nazwa: "Mleczarnia Gródek", typ: "glowny", sezonDo: 2026 }, { nazwa: "Stary Kontrakt", typ: "trybuna", sezonDo: 2024 }] };
const r1 = planReklamStadionu(s, klub); n++;
if (!r1.some((x) => x.rodzaj === "dach") || !r1.some((x) => x.rodzaj === "mata")) zle("brak dachu/maty po podpisaniu umowy");
if (r1.some((x) => x.sponsor === "Stary Kontrakt")) zle("wygasła umowa nadal widoczna");
if (planReklamStadionu({ ...s, mojKlub: "inny" }, klub).length) zle("reklamy gracza na cudzym stadionie");
if (planReklamStadionu({ ...s, sponsorzy: [] }, klub).length) zle("reklamy bez umów");
if (planReklamStadionu(s, { ...klub, poziom: 6 }).some((x) => x.rodzaj === "mata")) zle("maty 3D poniżej szczebla centralnego");
console.log("reklamy:", r1.map((x) => `${x.rodzaj}=${x.sponsor}`).join(", "));
console.log(`\nTESTER UKŁADU: ${n} przypadków, błędów: ${bl}`); process.exitCode = bl ? 1 : 0;
