// Koszt włosów: ile trójkątów i ile czasu liczenia ma fryzura na każdym planie (1 — zbliżenie, 0,6 — plan średni, 0,35 — boisko), średnio i najwięcej w każdym stylu. Te same osoby co w twarze.ts.
//   node scripts/grafika4k/arkusz3d.mjs liczWlosy wynik.jpg [--k 60] [--kib 40] [--m 60] [--json 1]    (porównanie przed/po: ten sam plik w kopii ze starszym kodem)
import * as THREE from "three";
import { ladujModelPilkarza } from "../../src/ui/three/pilkarzModel";
import { stworzPostac } from "../../src/ui/three/zawodnik3d";
import { parametryTwarzy } from "../../src/ui/three/twarzParametry";
import { geometriaWlosow, glowaKart4k } from "../../src/ui/three/wlosy/wlosyModelu";
import { zMaszynka } from "../../src/ui/three/wlosy/fryzKrotka";

const par = new URLSearchParams(location.search), KRAJE = "Polska,Polska,Polska,Brazylia,Polska,Nigeria,Hiszpania,Polska".split(",");
async function start() {
  document.body.style.cssText = "margin:0;background:#20242b;color:#e8edf4;font:13px system-ui"; if (!(await ladujModelPilkarza())) throw new Error("model postaci się nie wczytał");
  const opis: string[] = [], dane: Record<string, unknown>[] = [], p = stworzPostac({ model: true, rola: "zawodnik", seed: 1, dna: 1, koszulka: "#ffffff", spodenki: "#ffffff", getry: "#ffffff", skora: 1 } as never)!;
  let sk: THREE.SkinnedMesh | null = null; p.g.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.morphTargetDictionary?.brwi_kat != null) sk ??= m; }); const g = glowaKart4k(sk!);
  for (const [kto, ile, rola] of [["K", +(par.get("k") ?? 60), "sedzia"], ["Kib", +(par.get("kib") ?? 40), "kibic"], ["M", +(par.get("m") ?? 60), "zawodnik"]] as const) { const K = kto !== "M", st = new Map<string, number[][]>();
    for (let i = 0; i < ile; i++) { const os = { dna: Math.imul(i + 1, 2654435761) >>> 0, seed: `osoba ${i}`, wiek: K ? 18 + ((i * 13) % 50) : 18 + ((i * 7) % 18), kraj: KRAJE[i % KRAJE.length], rola, ...(K ? { plec: "K" } : {}) }, pt = zMaszynka(parametryTwarzy(os as never)) /* włosy malowane dostają w scenie krótki meszek */, w: number[] = [];
      for (const l of [1, 0.6, 0.35]) { const t0 = performance.now(), geo = geometriaWlosow(pt, l, g); w.push((geo?.index?.count ?? 0) / 3, performance.now() - t0); geo?.dispose(); }
      const s = pt.fryzura3d ?? "malowana"; st.set(s, [...(st.get(s) ?? []), w]); dane.push({ kto, nr: i + 1, styl: s, w: w.map(Math.round) }); if (i % 10 === 9) await new Promise((ok) => setTimeout(ok, 0)); }
    const wiersz = (n: string, L: number[][]) => { const sr = (k: number) => L.reduce((a, x) => a + x[k], 0) / L.length, nj = (k: number) => Math.max(...L.map((x) => x[k])); return `${kto.padEnd(3)} ${n.padEnd(12)} ${String(L.length).padStart(3)} os.  ` + [0, 2, 4].map((k) => `${(sr(k) / 1000).toFixed(1).padStart(6)} (do ${(nj(k) / 1000).toFixed(1).padStart(5)}) tys., ${sr(k + 1).toFixed(0).padStart(4)} ms`).join("   |  "); };
    for (const [n, L] of [...st].sort()) opis.push(wiersz(n, L)); opis.push(wiersz("RAZEM", [...st.values()].flat())); }
  if (par.get("json")) opis.push("JSON " + JSON.stringify(dane));
  const d = document.createElement("div"); d.style.cssText = "white-space:pre;font-family:monospace;padding:8px"; d.textContent = opis.filter((x) => !x.startsWith("JSON")).join("\n"); document.body.appendChild(d);
  (window as unknown as { opis3d: string[] }).opis3d = opis; (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start().catch((e) => { document.title = "BŁĄD " + e; console.error("start", e); });
