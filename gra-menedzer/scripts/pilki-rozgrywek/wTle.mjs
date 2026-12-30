// PL8: piłka 4K liczona w tle — start nie czeka, po chwili pełne 4096×2048, obraz ten sam co z wątku głównego.
//   node scripts/pilki-rozgrywek/wTle.mjs [--zwolnij=6] [--zdjecie=plik.png]
import { build } from "esbuild"; import { createRequire } from "node:module"; import path from "node:path"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url), { chromium } = require("playwright"), GRA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const arg = (n, d) => process.argv.find((x) => x.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, KROTNIE = Number(arg("zwolnij", "6")), ZDJ = arg("zdjecie", "");
const wejscie = `
import { teksturaPilki, rysujPilke } from "./src/ui/three/pilkaTekstura"; import { pilkaFP } from "./src/engine/pilki"; import { ustawCechy } from "./src/ui/jakosc4k/profil";
ustawCechy({ ios: false, android: false, iosWersja: 0, rdzenie: 16, pamiecGB: 16, dpr: 2, ekranW: 2560, ekranH: 1440, gpu: "NVIDIA GeForce RTX 4080", webgpu: true, maxTekstura: 16384 } as never);
window.sprawdz = async (i) => { const p = pilkaFP([{ dysc: "futsal", poziom: 1, nazwa: "", klucz: "" }, { dysc: "futsal", poziom: 2, nazwa: "", klucz: "" }, { dysc: "plaza", poziom: 1, nazwa: "", klucz: "" }, { dysc: "futsal", poziom: 4, nazwa: "", klucz: "f:śląskie" }][i], 2030), o = { zima: false, jakosc: 3, lekka: false };
  let klatka = 0, ost = performance.now(), licz = true; const petla = () => { const n = performance.now(); klatka = Math.max(klatka, n - ost); ost = n; if (licz) requestAnimationFrame(petla); };
  const t0 = performance.now(), t = teksturaPilki(p, o), start = performance.now() - t0, w0 = t.image.width; requestAnimationFrame(petla); ost = performance.now(); let zwol = 0; t.addEventListener("dispose", () => zwol++);
  await t.userData.pelna; const pelna = performance.now() - t0; licz = false; const najdluzsza = klatka; const W = t.image.width, H = t.image.height, a = t.image.getContext("2d").getImageData(0, 0, W, H).data, sz = t.userData.szwy.image;
  const c = document.createElement("canvas"), s = document.createElement("canvas"), t1 = performance.now(); await new Promise((ok) => rysujPilke(c, p, false, W, ok, { c: s, szer: 2048 })); const dawniej = performance.now() - t1;
  const b = c.getContext("2d").getImageData(0, 0, W, H).data; let rozne = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) rozne++;
  const m = sz.getContext("2d").getImageData(0, 0, sz.width, sz.height).data, n = s.getContext("2d").getImageData(0, 0, s.width, s.height).data; let rs = m.length === n.length ? 0 : -1; for (let i = 0; i < m.length; i++) if (m[i] !== n[i]) rs++;
  return { wzor: p.wzor, start, pelna, klatka: najdluzsza, dawniej, w0, W, H, rozne, rs, zwol, sw: sz.width }; };
window.obraz = () => { const c = document.querySelector("canvas"); return c?.toDataURL(); };`;
const r = await build({ stdin: { contents: wejscie, resolveDir: GRA, loader: "ts" }, bundle: true, format: "iife", write: false, platform: "browser", target: "es2020", logLevel: "error", define: { "process.env.NODE_ENV": '"production"', "process.env.EXPO_OS": '"web"', global: "window", __DEV__: "false" }, loader: { ".png": "dataurl", ".jpg": "dataurl", ".svg": "text", ".glb": "dataurl", ".webp": "dataurl" }, external: ["react-native", "expo-*"] });
const p = await (async () => { const b = await chromium.launch(); const s = await b.newPage(); s.on("pageerror", (e) => console.log("✗", e.message)); return { b, s }; })();
await p.s.setContent("<html><body></body></html>"); await p.s.addScriptTag({ content: r.outputFiles[0].text });
if (KROTNIE > 1) { const c = await p.s.context().newCDPSession(p.s); await c.send("Emulation.setCPUThrottlingRate", { rate: KROTNIE }); }
let zle = 0; const ok = (w, t) => { if (!w) { zle++; console.log("  ✗", t); } };
for (let i = 0; i < 4; i++) { const w = await p.s.evaluate((i) => window.sprawdz(i), i);
  console.log(`${w.wzor}: start ${w.start.toFixed(0)} ms (dawniej ${w.dawniej.toFixed(0)}), pełne ${w.W}×${w.H} po ${w.pelna.toFixed(0)} ms, najdłuższa klatka ${w.klatka.toFixed(0)} ms`);
  ok(w.w0 === 512 && w.W === 4096 && w.H === 2048 && w.sw === 2048, "512 od razu, potem 4096×2048"); ok(w.rozne === 0 && w.rs === 0, `obraz i szwy identyczne (różnic ${w.rozne}, ${w.rs})`); ok(w.zwol === 1, "stara tekstura zwolniona z karty"); ok(w.start < w.dawniej / 3, "start co najmniej 3× krótszy"); }
await p.b.close(); console.log(zle ? `WYNIK: ${zle} BŁĘDÓW` : "WYNIK: OK"); process.exit(zle ? 1 : 0);
