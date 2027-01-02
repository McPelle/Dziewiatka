// UBR1g: ruch ubrań tłumu (src/ui/three/ruchTlumu.ts) — skok podnosi dół, materiał wraca do zera, nie przekracza granicy, w hali bez wiatru.
import * as THREE from "three";
import { GLSL_TKANINA_TLUMU, krokTkaniny, nowyStanTkaniny, ruchTlumu, ustawWiatrTlumu, WIATR_TLUMU, type KrojTlumu } from "../../src/ui/three/ruchTlumu";
let bledy = 0; const ok = (w: boolean, o: string) => { console.log(`${w ? "✓" : "✗"} ${o}`); if (!w) bledy++; };
const dl = (s: ReturnType<typeof nowyStanTkaniny>) => Math.max(...s.u.value.toArray().slice(0, 3).map(Math.abs)), M = new THREE.Matrix4();
for (const fps of [30, 60]) { const s = nowyStanTkaniny(); let mx = 0, gora = 0, t = 0; const krok = (x: number, y: number, ry = 0) => { t += 1 / fps; M.makeRotationY(ry).setPosition(x, y, 0); krokTkaniny(s, M, 1 / fps, { czas: t }); mx = Math.max(mx, dl(s)); gora = Math.max(gora, s.u.value.x); };
  for (let i = 0; i < fps; i++) krok(0, 0); ok(dl(s) < 1e-6, `${fps} kl./s: stoi bez ruchu — materiał wisi spokojnie`);
  for (let i = 0; i < fps * 3; i++) krok(0, 0.25 * Math.max(0, Math.sin((i / fps) * 7))); ok(gora > 0.008 && mx <= 0.0451, `${fps} kl./s: skok podnosi dół (${(gora * 100).toFixed(1)} cm), granica 4,5 cm trzyma`);
  for (let i = 0; i < fps * 2; i++) krok(0, 0); ok(dl(s) < 1e-3, `${fps} kl./s: po skoku wraca do zera`);
  mx = 0; for (let i = 0; i < fps; i++) krok(0, 0, Math.sin((i / fps) * 4) * 0.8); ok(mx > 0.002, `${fps} kl./s: obrót porusza ubraniem`);
  mx = 0; for (let i = 0; i < fps; i++) krok(0.02 * Math.sin((i / fps) * 9), 0); ok(mx > 0.002, `${fps} kl./s: kołysanie porusza ubraniem`);
  krok(5, 0); ok(dl(s) < 1e-6, `${fps} kl./s: przesadzenie osoby nie szarpie materiału`); }
ok(WIATR_TLUMU.value.z === 0, "bez podłączenia Silnika i w hali wiatr = 0"); ustawWiatrTlumu(3, 4, 5, 1); ok(Math.abs(WIATR_TLUMU.value.x - 0.6) < 1e-6 && WIATR_TLUMU.value.z === 1, "wejście wiatru: kierunek jednostkowy, siła 0…1"); ustawWiatrTlumu(0, 0, 0, 0);
ok(!/attribute|texture/.test(GLSL_TKANINA_TLUMU), "tłum: bez nowych atrybutów i obrazów");
const klucze = new Set<string>(); for (const k of ["koszulka", "kurtka", "szalik", "suknia", "maskotka"] as KrojTlumu[]) { const m = new THREE.MeshStandardMaterial(); ruchTlumu(m, k, nowyStanTkaniny()); const h = { uniforms: {} as Record<string, THREE.IUniform>, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: "" }; m.onBeforeCompile(h as never, null as never); ok(h.vertexShader.includes("transformed += oT") && h.vertexShader.includes("nigdy w ciało") && !!h.uniforms.uTkR, `krój „${k}” wpięty`); klucze.add(m.customProgramCacheKey()); }
ok(klucze.size === 3, "trzy odmiany shadera, kroje różnią się tylko liczbami");
if (bledy) { console.log(`BŁĘDY: ${bledy}`); process.exit(1); } console.log("OK");
