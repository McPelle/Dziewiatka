// KS1: jeden kolor skóry na całym ciele. Ta sama osoba w równym białym świetle (bez cieni i odbić): średni kolor policzka, czoła, szyi, przedramienia, dłoni i uda
// z bliska (plan 0), na planie średnim (1) i z kamery TV (2). Wynik: różnica ΔE (CIE76) części ciała względem twarzy i tej samej części między planami.
//   node scripts/grafika4k/arkusz3d.mjs kolorSkory <plik.jpg> [--ile 8] [--od 0] [--duze 1 — duże zdjęcia do oglądania] [--male 1 — plany w skali kamery] [--rgb 1 — średnie barwy]
import * as THREE from "three";
import { ladujModelPilkarza } from "../../src/ui/three/pilkarzModel";
import { animuj, stworzPostac, type Postac } from "../../src/ui/three/zawodnik3d";
import { ustawLodSceny } from "../../src/ui/three/lodKsztalt";
import { opcjeModeluUbioru, warstwyPoUtworzeniu } from "../../src/ui/ubior3d";
import { ubiorZawodnika } from "../../src/engine/generatorUbioru";

const par = new URLSearchParams(location.search), ILE = +(par.get("ile") ?? 8), OD = +(par.get("od") ?? 0), KRAJE = ["Polska", "Brazylia", "Nigeria", "Polska", "Hiszpania", "Japonia", "Polska", "Senegal"];
/** Część ciała: warunek na położenie wierzchołka w pozie spoczynkowej modelu [m]. */
const CZESCI: [string, (x: number, y: number, z: number) => boolean][] = [
  ["policzek", (x, y, z) => Math.abs(x) > 0.024 && Math.abs(x) < 0.044 && y > 1.715 && y < 1.742 && z > 0.09], ["czoło", (x, y, z) => Math.abs(x) < 0.035 && y > 1.80 && y < 1.822 && z > 0.1],
  ["szyja", (x, y, z) => Math.abs(x) < 0.04 && y > 1.628 && y < 1.648 && z > 0.05 /* nad kołnierzem */], ["przedramię", (x, y, z) => Math.abs(x) > 0.44 && Math.abs(x) < 0.51 && y > 1.19 && y < 1.32 && z > 0.05], ["dłoń", (x, y) => Math.abs(x) > 0.585 && Math.abs(x) < 0.64 && y < 1.2], ["udo", (x, y, z) => Math.abs(x) > 0.05 && Math.abs(x) < 0.15 && y > 0.57 && y < 0.64 && z > 0.02],
  ["broda", (x, y, z) => Math.abs(x) < 0.02 && y > 1.655 && y < 1.675 && z > 0.1], ["spodenki", (x, y, z) => Math.abs(x) > 0.03 && Math.abs(x) < 0.13 && y > 0.8 && y < 0.88 && z > 0.05], ["koszulka", (x, y, z) => Math.abs(x) < 0.1 && y > 1.15 && y < 1.3 && z > 0.08], ["getr", (x, y, z) => Math.abs(x) < 0.2 && y > 0.24 && y < 0.36 && z > 0.02], ["but", (x, y, z) => Math.abs(x) < 0.3 && y > 0.03 && y < 0.085 && z > 0.03]];
/** Która siatka: skóra, a dla stroju — część o tej nazwie (dalsze plany mają jedną scaloną siatkę). */
const SIATKA: Record<string, RegExp> = { spodenki: /^Spodenki$/, koszulka: /^Koszulka$/, getr: /^(Getry|Skarpety)$/, but: /^Buty$/ };
/** Dopuszczalna różnica ΔE: szyja leży w cieniu brody, but i getr mają z bliska wzór i cień szwów, które z daleka się uśredniają. */
const PROG: Record<string, number> = { szyja: 12, but: 23, getr: 16, broda: 12, czoło: 12 }; const prog = (n: string) => PROG[n] ?? 9;
const lab = (c: number[]): number[] => { const l = c.map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }), f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), X = f((0.4124 * l[0] + 0.3576 * l[1] + 0.1805 * l[2]) / 0.95047), Y = f(0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]), Z = f((0.0193 * l[0] + 0.1192 * l[1] + 0.9505 * l[2]) / 1.08883); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
const dE = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

async function start() {
  document.body.style.cssText = "margin:0;background:#20242b;color:#e8edf4;font:600 13px system-ui"; if (!(await ladujModelPilkarza())) throw new Error("model postaci się nie wczytał");
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NoToneMapping; const sc = new THREE.Scene(); sc.background = new THREE.Color(0x000000); sc.add(new THREE.HemisphereLight(0xffffff, 0xffffff, Math.PI));
  const opis: string[] = [], tab = document.createElement("div"); tab.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;padding:6px;width:1500px"; document.body.appendChild(tab); let zle = 0; const zl: string[] = []; const maks: Record<string, number> = {}, planM: Record<string, number> = {};
  for (let i = OD; i < OD + ILE; i++) {
    const dna = Math.imul(i + 1, 2654435761) >>> 0, kraj = KRAJE[i % KRAJE.length], st = { koszulka: "#1f4fb4", dodatek: "#ffffff", wzor: "jednolity", spodenki: "#ffffff", getry: "#1f4fb4" }, ub = ubiorZawodnika({ id: `ks${i}`, dna }, { temp: 18, organizator: "PZPN" } as never, st as never, "pole"), p = stworzPostac({ model: true, rola: "zawodnik", seed: i + 1, dna, osoba: `ks${i}`, ...st, skora: 1, twarzOs: { dna, seed: `osoba ${i}`, wiek: 20 + ((i * 5) % 14), kraj, rola: "zawodnik" }, ...opcjeModeluUbioru(ub) } as never) as Postac; warstwyPoUtworzeniu(p.rig, ub); sc.add(p.g); if (p.twarzM?.zywa) p.twarzM.zywa.nieruchoma = true;
    const L: (number[] | null)[][] = [], RGB: (number[] | null)[][] = []; const kom = document.createElement("div"); kom.style.cssText = "background:#2b3038;padding:4px"; kom.innerHTML = `<div>${i + 1}. ${kraj}</div>`; const rz = document.createElement("div"); rz.style.display = "flex"; kom.appendChild(rz); tab.appendChild(kom);
    for (const lod of [0, 1, 2] as const) {
      const wys = !par.get("male") ? 1400 : lod === 0 ? 1400 : lod === 1 ? 420 : 110, szer = Math.round(wys * 0.62), kam = new THREE.PerspectiveCamera(lod === 0 ? 14 : 4, szer / wys, 0.1, 80), d = 1.06 / Math.tan((kam.fov * Math.PI) / 360); kam.position.set(0, 1.0, d); kam.lookAt(0, 1.0, 0); r.setSize(szer, wys);
      ustawLodSceny(p.g, lod); p.twarzM?.zywa?.wymusLod?.((2 - lod) as 0 | 1 | 2); for (let k = 0; k < 5; k++) { animuj(p, 0, 0.05); ustawLodSceny(p.g, lod); r.render(sc, kam); await new Promise((ok) => setTimeout(ok, k ? 60 : i === OD && lod === 0 ? 2600 : 200)); } p.g.updateMatrixWorld(true); r.render(sc, kam);
      const gl = r.getContext(), px = new Uint8Array(szer * wys * 4); gl.readPixels(0, 0, szer, wys, gl.RGBA, gl.UNSIGNED_BYTE, px); const v = new THREE.Vector3(), suma = CZESCI.map(() => [0, 0, 0, 0]);
      p.g.traverseVisible((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const cz = String(m.userData.czesc ?? ""), scal = m.geometry.userData.scalone as string | undefined, P = m.geometry.getAttribute("position"), pas = CZESCI.map(([n]) => (SIATKA[n] ? SIATKA[n].test(cz) || scal === "StrojLod" : /^(Skora|Przedramie|Dlonie)$/.test(cz) || scal === "SkoraLod")); if (!pas.some(Boolean)) return;
        for (let q = 0; q < P.count; q++) { const x = P.getX(q), y = P.getY(q), z = P.getZ(q); CZESCI.forEach(([n, war], c) => { if (!pas[c] || !war(x, y, z)) return; m.getVertexPosition(q, v); v.applyMatrix4(m.matrixWorld).project(kam); const X = Math.round((v.x * 0.5 + 0.5) * szer), Y = Math.round((v.y * 0.5 + 0.5) * wys); if (X < 0 || Y < 0 || X >= szer || Y >= wys) return; const a = (Y * szer + X) * 4; if ((!SIATKA[n] && px[a + 2] > px[a] * 1.35) || px[a] + px[a + 1] + px[a + 2] < 24) return; /* koszulka, tło */ for (let k = 0; k < 3; k++) suma[c][k] += px[a + k]; suma[c][3]++; }); } });
      RGB.push(suma.map((s) => (s[3] > 2 ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : null))); L.push(suma.map((s) => (s[3] > 2 ? lab([s[0] / s[3], s[1] / s[3], s[2] / s[3]]) : null))); const im = new Image(); im.src = r.domElement.toDataURL("image/png"); im.style.cssText = `height:${par.get("duze") ? 900 : 330}px`; await im.decode(); rz.appendChild(im);
    }
    const tw = L[0][0]!; const w1 = CZESCI.map(([n], c) => { const a = L[0][c]; if (!a || SIATKA[n] || n === "broda") return ""; const e = dE(a, tw); maks[n] = Math.max(maks[n] ?? 0, e); if (e > prog(n) && n !== "czoło" && n !== "szyja") zle++; /* czoło bywa pod włosami, szyja leży w cieniu brody */ return `${n} ${e.toFixed(1)}`; }).slice(1).filter(Boolean).join("  "), w2 = [1, 2].map((l) => `plan ${l}: ` + CZESCI.map(([n], c) => { const a = L[l][c], b = L[0][c]; if (!a || !b) return `${n} —`; const e = dE(a, b); planM[n + l] = Math.max(planM[n + l] ?? 0, e); if (e > prog(n)) { zle++; zl.push(`${i + 1} ${n}${l} ${e.toFixed(1)}`); } return `${n} ${e.toFixed(1)}`; }).join(" ")).join(" | ");
    if (par.get("rgb")) CZESCI.forEach(([n], c) => opis.push(`rgb ${i + 1} ${n} ` + RGB.map((q) => (q[c] ? q[c]!.map((x) => x.toFixed(0)).join(",") : "—")).join(" ")));
    opis.push(`${String(i + 1).padStart(2)} ${kraj.padEnd(9)} twarz L ${tw[0].toFixed(0)} a ${tw[1].toFixed(0)} b ${tw[2].toFixed(0)} · ΔE do policzka: ${w1} || ten sam punkt między planami — ${w2}`); sc.remove(p.g);
  }
  opis.push("największa różnica do policzka: " + Object.entries(maks).map(([n, e]) => `${n} ${e.toFixed(1)}`).join(", "), "największa różnica między planami: " + Object.entries(planM).map(([n, e]) => `${n} ${e.toFixed(1)}`).join(", "), `WYNIK: ${zle ? "BŁĘDY " + zle + ": " + zl.join(", ") : "OK"} (próg ΔE 9; szyja 12, but 23, getr 16, broda i czoło 12)`);
  (window as unknown as { opis3d: string[] }).opis3d = opis; (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start().catch((e) => { document.title = "BŁĄD " + e; console.error("start", e); });
