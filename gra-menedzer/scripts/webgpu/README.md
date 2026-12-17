# WebGPU / WebGL: pomiar scen 3D

Fabryka renderera gry: `src/ui/three/renderer/` (`utworzRenderer.ts`). WebGPU tam, gdzie działa, w pozostałych przypadkach WebGL.
Przejście na WebGL następuje automatycznie przy własnym GLSL bez portu TSL i przy każdej awarii WebGPU.
API dla agentów: `$S/webgpu/api.md`.

```
node scripts/webgpu/pomiar.mjs [wyjście] [--sceny kontrolna,naglowek,biuro,menu-stadion,mapa]
     [--profile desktop-webgpu,desktop-webgl,iphone-webgl,iphone-webgpu,android-slaby] [--cykle 3] [--ms 5000] [--klub "Lech Poznań"]
```

- `harness.tsx` (esbuild, react-native-web) montuje prawdziwe komponenty scen. Scena `kontrolna` jest w pełni zgodna z WebGPU: niebo studia pogody przez port TSL, 400 brył, cienie, mgła.
- Profile pochodzą z `scripts/studio-meczu/urzadzenia.mjs`:
  - desktop 1366×768;
  - iPhone 390×844 z dotykiem i UA iOS, CPU 4×;
  - słaby Android 412×915, CPU 4×, tylko WebGL.

  Tryb wymuszany jest przez `localStorage.dz_renderer`.
- Dla każdej sceny skrypt zbiera:
  - tryb faktyczny (z `window.__dzRenderer`), przejścia na WebGL i ocenę zgodności;
  - start renderera i pierwszą klatkę [ms];
  - kl./s oraz p50/p95/p99 z requestAnimationFrame;
  - stertę JS po GC, wejście i wyjście sceny N razy (wzrost sterty, żywe renderery);
  - średni kolor płótna (czarna lub różowa scena = błąd);
  - zrzut `zrzuty/<profil>_<scena>_<tryb>.png`.
- Wynik zapisuje się w `pomiar.json`. Uruchamiaj przez kolejkę ciężkich poleceń: `flock $S/ciezkie.lock -c 'node scripts/webgpu/pomiar.mjs …'`.
- Chromium bez sprzętowego GPU: WebGL działa na SwiftShaderze, WebGPU na Vulkanie przez SwiftShader (jeśli flagi zadziałają). Liczby nadają się do porównań między trybami na tej samej maszynie, nie jako wartości bezwzględne.
- Prawdziwy iPhone: Więcej → Ustawienia → Grafika → „Silnik grafiki 3D” (Automatycznie / WebGPU / WebGL) i „Licznik klatek”.
