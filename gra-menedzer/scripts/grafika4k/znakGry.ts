// Znak gry (wybór gracza 1.01.2027: biała „9” w złocie na tle trzech światów): komplet plików ikony i sprawdzian, że żaden ekran nie używa już dawnej tarczy.
//   npx tsx scripts/grafika4k/znakGry.ts          WYNIK OK / BŁĄD
// Pliki ikon (rozmiar, przezroczystość), app.json, strona (manifest, index.html), powłoka Androida i wszystkie moduły, które gra naprawdę wczytuje (od App.tsx po importach statycznych i leniwych).
// Nie sprawdza herbów klubów, lig ani znaków na strojach i piłkach — te zostają.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import * as L from "../../src/ui/zasoby/logo";
import * as D from "../../src/ui/zasoby/logoDawne";
const GRA = path.resolve(path.dirname(path.resolve(process.argv[1])), "../.."), czytaj = (p: string) => fs.readFileSync(path.join(GRA, p), "utf8"), jest = (p: string) => fs.existsSync(path.join(GRA, p));
let zle = 0; const ok = (w: unknown, t: string) => { if (!w) zle++; console.log(`${w ? "✓" : "✗"} ${t}`); };
/** Nagłówek PNG: szerokość, wysokość, czy ma kanał alfa. */
const png = (p: string) => { const b = fs.readFileSync(path.join(GRA, p)); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alfa: b[25] === 4 || b[25] === 6 }; };
const plik = (p: string, n: number, alfa: boolean) => { const i = jest(p) ? png(p) : null; ok(i && i.w === n && i.h === n && i.alfa === alfa, `${p}: ${n}×${n}, ${alfa ? "z przezroczystością" : "pełny kwadrat"}`); };

void (async () => {
// 1. pliki
for (const n of [1024, 512, 192, 180]) plik(`assets/ikona/swiaty-${n}.png`, n, false); // iPhone nie przyjmuje przezroczystości
for (const n of [512, 192]) plik(`assets/ikona/swiaty-maska-${n}.png`, n, false);
plik("assets/ikona/swiaty-android-przod.png", 1024, true); plik("assets/ikona/swiaty-android-tlo.png", 1024, false); plik("assets/ikona/swiaty-android-mono.png", 1024, true); plik("assets/ikona/swiaty-favicon.png", 48, true); plik("assets/ikona/swiaty-start.png", 512, true);
for (const [g, k] of [["mdpi", 1], ["hdpi", 1.5], ["xhdpi", 2], ["xxhdpi", 3], ["xxxhdpi", 4]] as const) { const K = `assets/ikona/android-res/mipmap-${g}/ic_launcher`; for (const [n, b, a] of [["", 48, true], ["_round", 48, true], ["_foreground", 108, true], ["_background", 108, false], ["_monochrome", 108, true]] as const) plik(`${K}${n}.png`, Math.round(b * k), a); }
ok(["ic_launcher", "ic_launcher_round"].every((n) => /<background[\s\S]*<foreground[\s\S]*<monochrome/.test(czytaj(`assets/ikona/android-res/mipmap-anydpi-v26/${n}.xml`))), "Android: ikona z warstw (tło, przód, jednobarwna)");

// 2. podpięcie
const app = JSON.parse(czytaj("app.json")).expo, wsk = [app.icon, app.web.favicon, ...["foregroundImage", "backgroundImage", "monochromeImage"].map((k) => app.android.adaptiveIcon[k])] as string[];
ok(wsk.every((p) => /\/ikona\/swiaty-/.test(p) && jest(p)), `app.json: ${wsk.map((p) => path.basename(p)).join(", ")}`);
const bs = czytaj("scripts/build-strona.mjs"), kopie = [...bs.matchAll(/\["(swiaty-[\w-]+\.png)", "(ikona-[\w-]+\.png)"\]/g)].map((m) => [m[1], m[2]]);
ok(kopie.length === 6 && kopie.every(([z]) => jest(`assets/ikona/${z}`)), `strona: ${kopie.map((k) => k.join(" → ")).join(", ")}`);
ok(/purpose: "maskable"/.test(bs) && /\[192, 512\]/.test(bs) && /\["192", 192\], \["512", 512\]/.test(bs), "manifest: 192 i 512 px, zwykłe i maskowalne");
const { kodIndexHtml } = await import("../paczka/indexHtml.mjs" as string) as { kodIndexHtml: (o: Record<string, unknown>) => string }, html = kodIndexHtml({ wIk: "w1", ikonaStartu: "data:x", skrypty: [], hash: "h", numer: "0", wersjaSw: "s" });
const wHtml = [...html.matchAll(/\.\/(ikona-[\w-]+\.png)/g)].map((m) => m[1]); ok(wHtml.length >= 4 && wHtml.every((n) => kopie.some((k) => k[1] === n)), `index.html i ekran wczytywania: ${[...new Set(wHtml)].join(", ")} — wszystkie są na stronie`);
ok(/android-res\/\." android\/app\/src\/main\/res/.test(czytaj("scripts/apk/buduj-apk.sh")), "powłoka Androida dostaje ikonę gry");

// 3. wnętrze gry: wszystkie moduły, do których dochodzi się z App.tsx
const KON = [".web.tsx", ".web.ts", ".tsx", ".ts", ".js", ".mjs", ".json"], byl = new Set<string>(), zasoby = new Map<string, string>(); const stos = ["App.tsx"];
while (stos.length) { const p = stos.pop()!; if (byl.has(p)) continue; byl.add(p); if (p.endsWith(".json")) continue; const t = czytaj(p);
  for (const m of t.matchAll(/(?:from|import|require)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g)) { const c = path.normalize(path.join(path.dirname(p), m[1])); if (/\.(webp|png|jpg|svg|ttf|otf|mp3)$/.test(c)) { zasoby.set(c, p); continue; } const f = [c, ...KON.map((k) => c + k), ...KON.map((k) => `${c}/index${k}`)].find((x) => jest(x) && fs.statSync(path.join(GRA, x)).isFile()); if (f && !/\.(wasm|glb)$/.test(f)) stos.push(f); } }
ok(byl.size > 300, `przejrzane moduły gry: ${byl.size}, obrazy: ${zasoby.size}`);
const DAWNE = /ikona9-|android-icon-|assets\/icon\.png|assets\/favicon\.png|splash-icon|wejscie\/tarcza\.webp|logoDawne|LOGO_TARCZA_DAWNA/;
const winni = [...byl].filter((p) => !p.endsWith(".json") && DAWNE.test(czytaj(p).replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, ""))), winneObrazy = [...zasoby].filter(([c]) => DAWNE.test(c)).map(([c, p]) => `${c} (${p})`);
ok(!winni.length && !winneObrazy.length, winni.length || winneObrazy.length ? `dawny znak jeszcze tu: ${[...winni, ...winneObrazy].join(", ")}` : "żaden moduł gry nie sięga po dawny znak");
const skrot = (t: string) => createHash("sha1").update(t).digest("hex").slice(0, 12);
ok(skrot(L.LOGO_TARCZA) !== skrot(D.LOGO_TARCZA_DAWNA) && L.LOGO_TARCZA.length > 15_000 && ![...byl].some((p) => !p.endsWith(".json") && czytaj(p).includes(D.LOGO_TARCZA_DAWNA.slice(200, 400))), "zasoby/logo.ts: nowy kafel, dawnego obrazu nie ma w żadnym wczytywanym pliku");
const uzycia = [...byl].filter((p) => /\bLOGO_TARCZA\b|OBRAZY\.znak|<TarczaZywa|<HerbZywy|<HerbGry/.test(czytaj(p))); ok(uzycia.length >= 8, `miejsca ze znakiem: ${uzycia.join(", ")}`);
console.log(zle ? `WYNIK: BŁĄD (${zle})` : "WYNIK: OK"); process.exit(zle ? 1 : 0);
})();
