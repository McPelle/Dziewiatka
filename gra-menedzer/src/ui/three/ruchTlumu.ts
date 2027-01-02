// UBR1g — ruch ubrań widzów, gości honorowych i maskotki (projekt wspólny: docs/RUCH_UBRAN.md sesji strojów, funkcja `ruchTlumu`). Dwie drogi:
//  • tłum (jedna siatka na trybunę): GLSL_TKANINA_TLUMU — z ruchu, który shader i tak liczy (skok, kołysanie), bez nowych funkcji okresowych i bez pracy procesora, więc działa też na „Słabym”;
//  • osoba z własnym materiałem (widz z bliska, suknia, maskotka): sprężyna na osobę `krokTkaniny` + `ruchTlumu(material, kroj, stan)` — dół materiału zostaje w tyle i dolatuje.
// Przesunięcie nigdy nie idzie w ciało (odjęta część skierowana w głąb), przy barkach i pasie jest zerem, wzór i herb liczą się z miejsca spoczynkowego.
// MODEL (brak pomiaru, luka opisana w RUCH_UBRAN.md): częstość ok. 2,6 Hz, tłumienie, granica 4,5 cm; kurtka cięższa, szalik luźniejszy.
import * as THREE from "three";

/** Wejście dla wiatru meczu (UBR1c — podaje Silnik): kierunek w świecie x, z i siła 0…1; w — czas [s]. W hali i do podłączenia: zero. */
export const WIATR_TLUMU = { value: new THREE.Vector4(0, 0, 0, 0) };
export function ustawWiatrTlumu(kx: number, kz: number, sila: number, czas: number): void { const l = Math.hypot(kx, kz) || 1; WIATR_TLUMU.value.set((kx / l), (kz / l), Math.max(0, Math.min(1, sila)), czas); }

export type KrojTlumu = "koszulka" | "kurtka" | "szalik" | "suknia" | "maskotka";
/** siła, góra strefy bez ruchu i dół z pełnym ruchem [m, postać w spoczynku], udział rękawa */
const KROJE: Record<KrojTlumu, [number, number, number, number]> = { koszulka: [1, 1.3, 1.0, 0.45], kurtka: [0.55, 1.28, 0.98, 0.3], szalik: [1.5, 0.05, 0.38, 0], suknia: [1.2, 0.86, 0.42, 0], maskotka: [0.9, 1.2, 0.85, 0.3] };
/** x pion, y bok, z przód [m], w — czas do drobnego łopotu */
export interface StanTkaniny { u: { value: THREE.Vector4 }; /** wiatr w układzie osoby: x, z, siła */ wiatr: { value: THREE.Vector4 }; o: [number, number, number]; v: [number, number, number]; p: [number, number, number] | null; pv: [number, number, number]; kto: number }
export const nowyStanTkaniny = (): StanTkaniny => ({ u: { value: new THREE.Vector4() }, wiatr: { value: new THREE.Vector4() }, o: [0, 0, 0], v: [0, 0, 0], p: null, pv: [0, 0, 0], kto: -1 });
const W2 = (2 * Math.PI * 2.6) ** 2, TLUM = 2 * 0.28 * (2 * Math.PI * 2.6), MAKS = 0.045, _h = new THREE.Vector3();
/** Jeden krok sprężyny. `M` — macierz osoby w świecie, `wys` — gdzie wisi dół materiału [m, układ osoby], `rece` — 0…1 ręce w górze (koszulka podjeżdża), `klask` — 0…1 klaskanie. */
export function krokTkaniny(s: StanTkaniny, M: THREE.Matrix4, dt: number, z: { kto?: number; wys?: number; rece?: number; klask?: number; czas: number }): void {
  const e = M.elements, sk = Math.hypot(e[4], e[5], e[6]) || 1; _h.set(0, z.wys ?? 0.35, 0.1).applyMatrix4(M); const p: [number, number, number] = [_h.x, _h.y, _h.z], kto = z.kto ?? 0, d = Math.min(0.05, Math.max(1e-3, dt));
  if (!s.p || s.kto !== kto || Math.hypot(p[0] - s.p[0], p[1] - s.p[1], p[2] - s.p[2]) > 0.6) { s.p = p; s.kto = kto; s.o = [0, 0, 0]; s.v = [0, 0, 0]; s.pv = [0, 0, 0]; } // inna osoba, cięcie kamery albo przesadzenie: materiał wisi spokojnie
  const pv: [number, number, number] = [(p[0] - s.p[0]) / Math.max(1e-3, dt), (p[1] - s.p[1]) / Math.max(1e-3, dt), (p[2] - s.p[2]) / Math.max(1e-3, dt)], a = [0, 1, 2].map((k) => Math.max(-30, Math.min(30, (pv[k] - s.pv[k]) / Math.max(1e-3, dt)))); s.p = p; s.pv = pv;
  /* bezwładność w układzie osoby: materiał zostaje tam, skąd ciało uciekło */ const wl = [(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]) / sk, (a[0] * e[4] + a[1] * e[5] + a[2] * e[6]) / sk, (a[0] * e[8] + a[1] * e[9] + a[2] * e[10]) / sk];
  for (let k = 0; k < 3; k++) { for (let q = 0; q < 2; q++) { s.v[k] += (-W2 * s.o[k] - TLUM * s.v[k] - wl[k] * 0.55) * (d / 2); s.o[k] += s.v[k] * (d / 2); } if (Math.abs(s.o[k]) > MAKS) { s.o[k] = Math.sign(s.o[k]) * MAKS; s.v[k] *= 0.3; } }
  s.u.value.set(s.o[1] + 0.03 * (z.rece ?? 0), s.o[0], s.o[2] + 0.004 * (z.klask ?? 0), z.czas);
  const w = WIATR_TLUMU.value; s.wiatr.value.set((w.x * e[0] + w.y * e[2]) / sk, (w.x * e[8] + w.y * e[10]) / sk, w.z, 0);
}
const DEKL = "uniform vec4 uTkR; uniform vec4 uTkW; uniform vec4 uTkKr;\n";
/** `luz` — wyrażenie GLSL na udział ruchu w punkcie */
const LUZ: Record<"cialo" | "szalik" | "dol", string> = {
  cialo: "(1.0 - smoothstep(uTkKr.z, uTkKr.y, position.y)) * (1.0 - smoothstep(0.19, 0.24, abs(position.x))) + uTkKr.w * smoothstep(0.24, 0.36, abs(position.x))",
  /* suknia i szeroka maskotka: cały obwód, bez podziału na tułów i rękaw */ dol: "1.0 - smoothstep(uTkKr.z, uTkKr.y, position.y)",
  szalik: "smoothstep(uTkKr.y, uTkKr.z, uRam[22].y - transformed.y)" };
const rodzaj = (k: KrojTlumu) => (k === "szalik" ? "szalik" : k === "suknia" || k === "maskotka" ? "dol" : "cialo");
const poz = (luz: string) => `{ float lT = (${luz}) * uTkKr.x; if (lT > 0.001) { vec3 oT = vec3(uTkR.y, uTkR.x, uTkR.z) * lT; float fT = sin(uTkR.w * 7.3 + position.y * 9.0 + position.x * 5.0) * 0.6 + sin(uTkR.w * 11.9 + position.x * 13.0) * 0.4; oT.xz += uTkW.xy * uTkW.z * lT * 0.028 * (1.0 + 0.5 * fT); float gT = dot(oT, objectNormal); if (gT < 0.0) oT -= objectNormal * gT; /* nigdy w ciało */ transformed += oT + objectNormal * max(0.0, uTkR.x) * lT * 0.35; } }`;
/** Dopina ruch do materiału jednej osoby. Dla szalika wymaga atrybutów żywych rąk (uRam: miejsce szyi). `po` — po którym kawałku shadera (widz z bliska: po morfach; postać ze szkieletem: przed skórowaniem). */
export function ruchTlumu(m: THREE.Material, kroj: KrojTlumu, s: StanTkaniny, po: "#include <morphtarget_vertex>" | "#include <begin_vertex>" = "#include <begin_vertex>"): void {
  const pop = m.onBeforeCompile, kl = m.customProgramCacheKey.bind(m)(), [a, b, c, d] = KROJE[kroj], K = new THREE.Vector4(a, b, c, d); m.onBeforeCompile = function (h, r) { pop.call(this, h, r); wstawTkanine(h, kroj, s, po, K); }; m.customProgramCacheKey = () => `${kl}|tk${rodzaj(kroj)}`;
}
/** To samo na gotowym shaderze (materiał, który sam składa onBeforeCompile). */
export function wstawTkanine(h: { uniforms: Record<string, THREE.IUniform>; vertexShader: string }, kroj: KrojTlumu, s: StanTkaniny, po: string, K = new THREE.Vector4(...KROJE[kroj])): void {
  if (h.vertexShader.includes("uTkKr")) return; h.uniforms.uTkR = s.u; h.uniforms.uTkW = s.wiatr; h.uniforms.uTkKr = { value: K };
  const w = `${poz(LUZ[rodzaj(kroj)])}\n`; h.vertexShader = h.vertexShader.replace("#include <common>", `#include <common>\n${DEKL}`);
  h.vertexShader = po === "#include <morphtarget_vertex>" ? h.vertexShader.replace("#include <skinning_vertex>", `${w}#include <skinning_vertex>`) /* po morfach i ruchu rąk */ : h.vertexShader.replace("#include <morphtarget_vertex>", `${w}#include <morphtarget_vertex>`);
  // światło z tego samego przesunięcia: dół materiału odchyla się w stronę, w którą leci
  h.vertexShader = h.vertexShader.replace("#include <defaultnormal_vertex>", kroj === "szalik" ? "#include <defaultnormal_vertex>" : `{ float lN = (${LUZ[rodzaj(kroj)]}) * uTkKr.x; objectNormal = normalize(objectNormal + vec3(-uTkR.y, 0.0, -uTkR.z) * lN * 5.0); }\n#include <defaultnormal_vertex>`);
}
/** Tłum: wkleić po ruchu osoby (skok, kol, aCzL, aP1 i objectNormal są już policzone). Dół koszulki i kurtki podlatuje i rozchyla się w skoku, w kołysaniu zostaje w tyle, na wietrze lekko pracuje. */
export const GLSL_TKANINA_TLUMU_DEKL = "uniform vec4 uWiatrTl;";
export const GLSL_TKANINA_TLUMU = `if (aCzL.x > 0.9 && aCzL.x < 1.5) { float luT = (1.0 - smoothstep(0.24, 0.46, aP1.y)) * (1.0 - smoothstep(0.2, 0.26, abs(aP1.x))); if (luT > 0.0) { float skT = min(0.1, max(0.0, skok)); transformed.y += luT * 0.22 * skT; transformed.x -= luT * clamp(0.3 * kol, -0.025, 0.025); transformed += objectNormal * luT * (0.2 * skT + 0.012 * uWiatrTl.z * (0.6 + 0.4 * sin(uWiatrTl.w * 5.0 + ind * 40.0 + aP1.y * 9.0))); } }`;
