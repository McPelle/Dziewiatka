// 2.2.0 UBIÓR: numer i nazwisko nadrukowane W materiale koszulki (rzut na plecy w pozie spoczynkowej), nie na płytce wiszącej kilka centymetrów za plecami —
// nadruk leży na tkaninie każdej osoby, marszczy się z fałdami i znika razem z materiałem pod kurtką. Projekt kompletu z numerem w swojej teksturze: `rysuj` = false.
import * as THREE from "three";
export const NADRUK_PLECOW = { y: 1.358, bok: 0.4 } as const;
/** Dane nadruku dla portu WebGPU (portyPostaci): `tekstura()` — narysowany numer albo pusta; `wezly` — węzły tekstury do odświeżania (podmiana numeru, zapasowa koszulka). */
export const NADRUKI = new WeakMap<THREE.Material, { tekstura: () => THREE.Texture; wezly: { value: THREE.Texture }[] }>();
const wezlyNapisu = new WeakMap<THREE.Material, (() => void)[]>();
/** WebGPU: odświeża tekstury węzłów (raz na rysowanie płytki); true — nadruk jest w materiale koszulki. */
export function odswiezNadruk(napis: THREE.Material): boolean { const L = wezlyNapisu.get(napis); if (!L?.length) return false; for (const f of L) f(); return true; }
/** `napis` — materiał z teksturą numeru (podmieniany przy zmianie stroju i zapasowej koszulce); czytany przy każdym rysowaniu. */
export function nadrukNaKoszulce(m: THREE.Material, napis: THREE.MeshBasicMaterial, rysuj: () => boolean = () => true): void {
  napis.userData.wMateriale = true; // płytka z numerem (zapas, lekki profil) nie jest rysowana
  const pop = m.onBeforeCompile.bind(m), klucz = m.customProgramCacheKey.bind(m), pusta = new THREE.DataTexture(new Uint8Array(4), 1, 1); pusta.needsUpdate = true;
  const gotowa = () => { const t = napis.map, im = t?.image as { width?: number } | undefined; return t && rysuj() && t.userData.narysowany && im?.width ? t : null; }, { y, bok } = NADRUK_PLECOW;
  const wezly: { value: THREE.Texture }[] = [], tekstura = () => gotowa() ?? pusta; NADRUKI.set(m, { tekstura, wezly }); wezlyNapisu.set(napis, [...(wezlyNapisu.get(napis) ?? []), () => { const t = tekstura(); for (const w of wezly) if (w.value !== t) w.value = t; }]);
  m.onBeforeCompile = (sh, r) => { pop(sh, r); sh.uniforms.uNpT = { get value() { return gotowa() ?? pusta; } } as THREE.IUniform;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec4 vNp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvNp = vec4(position, normal.z);");
    sh.fragmentShader = "varying vec4 vNp; uniform sampler2D uNpT;\n" + sh.fragmentShader.replace(/#include <lights_(physical|lambert)_fragment>/, (t) => `if (vNp.w < -0.15 && gl_FrontFacing) { vec2 un = vec2(${(bok / 2).toFixed(3)} - vNp.x, vNp.y - ${(y - bok / 2).toFixed(3)}) / ${bok.toFixed(3)}; if (un.x > 0.0 && un.x < 1.0 && un.y > 0.0 && un.y < 1.0) { vec4 tn = texture2D(uNpT, un); diffuseColor.rgb = mix(diffuseColor.rgb, tn.rgb, tn.a); } }\n${t}`); };
  m.customProgramCacheKey = () => klucz() + "|np1"; m.needsUpdate = true;
}
