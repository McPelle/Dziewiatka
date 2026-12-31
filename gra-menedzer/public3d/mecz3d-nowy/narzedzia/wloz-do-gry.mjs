#!/usr/bin/env node
// NOWY MECZ W BUDOWIE GRY (leniwy import). node narzedzia/wloz-do-gry.mjs [--do=/ścieżka/gra-menedzer] [--sprawdz]
// Bez --sprawdz: zapisuje do <gra>/src/ui/mecz2 silnik, łatane kopie ekranów i przełącznik oraz nakłada łatki wspólne na pliki src (te same co przy budowie strony).
// Stary mecz zostaje: ekrany i scena starego meczu (11 na 11, hala, plaża) nie są ruszane, nowe są osobnymi plikami w osobnym kawałku kodu, który przeglądarka pobiera dopiero po włączeniu.
// --sprawdz: robi to na kopii źródeł w katalogu tymczasowym, sprawdza typy (--bez-typow pomija) i wielkość kawałków, niczego w repo nie zmienia. --zostaw: nie kasuje kopii; --strona=KATALOG: buduje z niej całą grę do prób w przeglądarce.
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { createRequire } from "node:module";
import { GRA, MOJE, wtyczka } from "./wtyczka.mjs"; import { LATY, naloz } from "../podlaczenie/laty.mjs";
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3), PROBA = process.argv.includes("--sprawdz"), esbuild = createRequire(GRA + "/package.json")("esbuild");
/** Pliki, których łatki zmieniają sam przebieg meczu: dostają kopię dla nowego meczu. Reszta łatek to poprawki wspólne (bez nowego silnika nic nie zmieniają albo naprawiają obraz). */
const KOPIE = ["src/ui/MeczNaZywo.tsx", "src/ui/mecz3d/MeczGrany3D.tsx", "src/ui/realizm/oprawaTV/SekwencjaPrzedmeczowaTV.tsx", "src/ui/mecz3d/hud/Sterowanie.tsx", "src/ui/three/otoczenieNowejSceny/ludzie.ts", "src/ui/mecz3d/ubiorPostaci.ts", "src/ui/futsalPlaza/Mecz3DFP.tsx"], WEJSCIA = [["src/ui/MeczNaZywo.tsx", "MeczNaZywo"], ["src/ui/futsalPlaza/Mecz3DFP.tsx", "Mecz3DFP"]]; // 11 na 11 oraz hala i plaża
const opcje = { bundle: true, splitting: true, format: "esm", outdir: "/tmp/nic", write: false, metafile: true, logLevel: "error", nodePaths: [GRA + "/node_modules"], loader: Object.fromEntries([".png", ".webp", ".jpg", ".ttf", ".glb", ".mp3", ".ogg"].map((q) => [q, "file"])), define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, minify: true, jsx: "automatic", resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] };
// źródła są już podłączone → drugie nałożenie łatek zepsułoby pliki; najpierw cofnięcie tamtego commita (git sam pokaże, gdyby ktoś zmienił te same linie)
if (fs.readFileSync(path.join(GRA, "src/ui/MeczNaZywo.tsx"), "utf8").includes("mecz2/przelacznik")) { console.log("✗ nowy mecz jest już podłączony w src/. Aktualizacja: git revert --no-edit <commit podłączenia>, scal nową wersję, uruchom to polecenie jeszcze raz i zapisz jako nowy commit."); process.exit(1); }
let CEL = arg("do") ? path.resolve(arg("do")) : GRA;
if (PROBA) { CEL = fs.mkdtempSync(path.join(os.tmpdir(), "gra-z-meczem-")); for (const q of fs.readdirSync(GRA)) if (q === "src") fs.cpSync(path.join(GRA, q), path.join(CEL, q), { recursive: true }); else if (fs.statSync(path.join(GRA, q)).isFile()) fs.copyFileSync(path.join(GRA, q), path.join(CEL, q)); else if (!["public3d", "docs", "scripts"].includes(q)) fs.symlinkSync(path.join(GRA, q), path.join(CEL, q)); }
const NOWY = path.join(CEL, "src/ui/mecz2"), ZR = path.join(GRA, "src"); fs.rmSync(NOWY, { recursive: true, force: true });
// graf importów ekranu meczu → kopię dostaje też każdy plik, przez który wiedzie droga do kopii
const r = await esbuild.build({ ...opcje, entryPoints: [path.join(MOJE, "strona/gra.tsx"), path.join(GRA, WEJSCIA[1][0])], publicPath: "@@", plugins: [wtyczka] }), G = {}; for (const [k, v] of Object.entries(r.metafile.inputs)) G[path.resolve(k)] = v.imports.map((q) => path.resolve(q.path));
const osiagalne = new Set(), idz = (k) => { if (osiagalne.has(k) || !G[k]) return; osiagalne.add(k); for (const q of G[k]) idz(q); }; for (const [q] of WEJSCIA) idz(path.join(GRA, q));
const kopie = new Set(KOPIE.map((q) => path.join(GRA, q))); for (let z = true; z; ) { z = false; for (const k of osiagalne) if (!kopie.has(k) && k.startsWith(ZR) && G[k].some((q) => kopie.has(q))) { kopie.add(k); z = true; } }
/** Nowe miejsce pliku. */
const cel = (p) => p.startsWith(MOJE + "/silnik/") ? path.join(NOWY, "silnik", path.relative(MOJE + "/silnik", p)) : p.startsWith(MOJE + "/podlaczenie/") ? path.join(NOWY, path.basename(p)) : kopie.has(p) ? path.join(NOWY, "ekrany", path.relative(ZR, p)) : p.startsWith(GRA) ? path.join(CEL, path.relative(GRA, p)) : p;
const KON = ["", ".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json", "/index.web.ts", "/index.tsx", "/index.ts"], znajdz = (b) => { for (const k of KON) if (fs.existsSync(b + k) && fs.statSync(b + k).isFile()) return [b + k, k]; return null; };
const stareEkrany = []; let brak = 0;
/** Ścieżki importów pliku `skad` (oryginał) przeliczone na nowe miejsce `dokad`. */
function przelicz(t, skad, dokad) {
  return t.replace(/((?:from|import|require\()\s*\(?\s*)(["'])((?:\.{1,2}\/|\/)[^"'\n]+)\2/g, (calosc, pocz, cu, sp) => { let b = path.resolve(path.dirname(skad), sp); if (skad.endsWith("/mecz3d/MeczGrany3D.tsx") && kopie.has(skad) && sp === "./most") b = path.join(MOJE, "podlaczenie/most2");
    const z = znajdz(b); if (!z) { if (!/\/\*|\$\{/.test(sp)) { brak++; console.warn("  nie znaleziono importu:", path.relative(GRA, skad), sp); } return calosc; } const [plik, konc] = z, n = cel(plik); let w = path.relative(path.dirname(dokad), konc ? n.slice(0, n.length - konc.length) : n); if (!w.startsWith(".")) w = "./" + w; return `${pocz}${cu}${w}${cu}`; });
}
const zapisz = (p, t) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); }, tekst = (p) => { const q = path.relative(GRA, p), t = fs.readFileSync(p, "utf8"); return LATY[q] ? naloz(q, t) : t; };
const wszystkie = (k) => fs.readdirSync(k, { withFileTypes: true }).flatMap((q) => (q.isDirectory() ? wszystkie(path.join(k, q.name)) : [path.join(k, q.name)]));
const wlasne = [...wszystkie(MOJE + "/silnik"), ...wszystkie(MOJE + "/podlaczenie")].filter((q) => /\.tsx?$/.test(q)); for (const p of wlasne) zapisz(cel(p), przelicz(fs.readFileSync(p, "utf8"), p, cel(p)));
for (const p of kopie) zapisz(cel(p), `// KOPIA dla nowego meczu — powstaje z ${path.relative(GRA, p)} (public3d/mecz3d-nowy/narzedzia/wloz-do-gry.mjs). Zmieniaj źródło, nie ten plik.\n${przelicz(tekst(p), p, cel(p))}`);
const wspolne = Object.keys(LATY).filter((q) => !kopie.has(path.join(GRA, q))); for (const q of wspolne) { const p = path.join(GRA, q); zapisz(cel(p), przelicz(tekst(p), p, cel(p))); }
zapisz(path.join(NOWY, "wejscie.tsx"), `// Wejście nowego meczu (osobny kawałek kodu). Importować WYŁĄCZNIE przez import() — patrz przelacznik.tsx.\nimport "./ekrany/ui/mecz3d/ubiorPostaci";\nimport "../mecz3d/emocjePostaci";\nexport { MeczNaZywo } from "./ekrany/ui/MeczNaZywo";\nexport { Mecz3DFP } from "./ekrany/ui/futsalPlaza/Mecz3DFP";\nexport { ustawieniaGry } from "./most2";\nexport { TreningSfg3D } from "./silnik/obraz/TreningSfg3D";\n`);
zapisz(path.join(NOWY, "przelacznik.tsx"), `// Przełącznik „Nowy mecz 3D”: do czasu włączenia nic z nowego meczu nie jest pobierane. Bez three.js i bez silnika w tym pliku.
import type { ComponentProps, ComponentType } from "react";
import type { MeczNaZywo } from "../MeczNaZywo";
import type { Mecz3DFP } from "../futsalPlaza/Mecz3DFP";
import type { TreningSfg3D } from "./silnik/obraz/TreningSfg3D";
import type { StanGry } from "../../engine/types";
import type { ScenaTreningu } from "./EkranTreningu";
import { leniwy } from "../leniwe/leniwy";

const KLUCZ = "dziewiatka:nowyMecz3D";
/** Co ma gracz, który jeszcze nic nie wybrał w ustawieniach: false — dotychczasowy mecz, true — nowy. To jedyne miejsce tej decyzji. */ const DOMYSLNIE = false;
export function nowyMeczWlaczony(): boolean { try { const v = typeof window !== "undefined" ? window.localStorage?.getItem(KLUCZ) : null; return typeof document !== "undefined" && (v == null ? DOMYSLNIE : v === "1"); } catch { return false; } }
export function wlaczNowyMecz(tak: boolean): void { try { window.localStorage?.setItem(KLUCZ, tak ? "1" : "0"); } catch { /* prywatna karta */ } }
/** Ten sam ekran i te same właściwości co MeczNaZywo; kawałek kodu pobiera się przy pierwszym meczu. */
export const MeczNaZywoNowy = leniwy<ComponentProps<typeof MeczNaZywo>>(() => import("./wejscie").then((m) => m.MeczNaZywo));
/** Mecz hali i plaży na nowym silniku. */
export const Mecz3DFPNowy = leniwy<ComponentProps<typeof Mecz3DFP>>(() => import("./wejscie").then((m) => m.Mecz3DFP));
/** Trening rzutów wolnych, rożnych i karnych (właściwości: s, klub, rywal, co, onKoniec). */
export const TreningSfgNowy = leniwy<ComponentProps<typeof TreningSfg3D>>(() => import("./wejscie").then((m) => m.TreningSfg3D));
/** Pobranie w tle zaraz po włączeniu przełącznika — pierwszy mecz startuje bez czekania. */
export const pobierzNowyMecz = (): Promise<unknown> => import("./wejscie");
const EkranTreningu = leniwy<{ Scena: ComponentType<ScenaTreningu>; pobierz: () => Promise<unknown>; kariera?: StanGry | null; onWstecz: () => void }>(() => import("./EkranTreningu").then((m) => m.EkranTreningu), { zastepczy: () => null });
/** Ekran „Trening” z menu głównego (App.tsx, tylko przy włączonym nowym meczu). Ćwiczy kopia kariery w pamięci, sama kariera i zapis zostają bez zmian. */
export function TreningNowy(p: { kariera?: StanGry | null; onWstecz: () => void }) { return <EkranTreningu {...p} Scena={TreningSfgNowy} pobierz={pobierzNowyMecz} />; }
`);
zapisz(path.join(NOWY, "UstawieniaNowegoMeczu.tsx"), `// Ustawienia → Grafika: „Nowy mecz 3D” i jego ustawienia (długość połowy, rywal, pomoc, kamery). Dotychczasowy mecz zostaje, wybór działa od następnego meczu. Bez three.js i bez silnika.
import { Platform } from "react-native";
import { PanelUstawienMeczu } from "./PanelUstawienMeczu";
import { nowyMeczWlaczony, pobierzNowyMecz, wlaczNowyMecz } from "./przelacznik";

export function UstawieniaNowegoMeczu() { return Platform.OS === "web" ? <PanelUstawienMeczu wlaczony={nowyMeczWlaczony} wlacz={wlaczNowyMecz} pobierz={pobierzNowyMecz} /> : null; }
`);
{ const pU = path.join(CEL, "src/ui/Wiecej.tsx"); let u = fs.readFileSync(pU, "utf8"); if (!u.includes("mecz2/UstawieniaNowegoMeczu")) { const gdzie = "      <UstawieniaProfilu poZmianie="; if (u.split(gdzie).length !== 2) throw new Error("ustawienia: nie znaleziono miejsca na przełącznik w src/ui/Wiecej.tsx"); u = u.replace(gdzie, `      <UstawieniaNowegoMeczu />\n${gdzie}`); const i = u.indexOf("import "); zapisz(pU, `${u.slice(0, i)}import { UstawieniaNowegoMeczu } from "./mecz2/UstawieniaNowegoMeczu"; // 2.3.0: nowy mecz 3D do włączenia\n${u.slice(i)}`); } }
// menu główne: „Trening” pod „Szybkim meczem”, widoczny tylko przy włączonym nowym meczu; osobny ekran gry, więc scena menu w tle jest wtedy zwolniona
const wstaw = (plik, pary) => { const p = path.join(CEL, plik); let q = fs.readFileSync(p, "utf8"); if (q.includes("naTrening")) return; for (const [szukaj, zamien] of pary) { if (q.split(szukaj).length !== 2) throw new Error(`trening: nie znaleziono miejsca w ${plik}: ${szukaj.slice(0, 60)}`); q = q.replace(szukaj, () => zamien); } zapisz(p, q); };
wstaw("App.tsx", [['import { leniwy } from "./src/ui/leniwe/leniwy";\n', 'import { leniwy } from "./src/ui/leniwe/leniwy";\nimport { nowyMeczWlaczony, TreningNowy } from "./src/ui/mecz2/przelacznik"; // 2.3.0: trening na nowym silniku\n'], ['type Ekran = "szybki" | ', 'type Ekran = "trening" | "szybki" | '],
  ['naWyzwania={() => doEkranu("wyzwania", "Wyzwania")}', 'naWyzwania={() => doEkranu("wyzwania", "Wyzwania")} naTrening={nowyMeczWlaczony() ? () => doEkranu("trening", "Trening") : undefined}'],
  ['      {ekran === "wyzwania" && ', '      {ekran === "trening" && <ObszarTresci maks={1100}><TreningNowy kariera={stan ?? stanKZ} onWstecz={() => doEkranu("menu", "Menu", -1)} /></ObszarTresci>}\n      {ekran === "wyzwania" && ']]);
wstaw("src/ui/MenuGlowne.tsx", [["naSzybki, naWyzwania, metaKZ", "naSzybki, naTrening, naWyzwania, metaKZ"], ["naSzybki?: () => void; naWyzwania?: () => void;", "naSzybki?: () => void; /** tylko przy włączonym nowym meczu 3D */ naTrening?: () => void; naWyzwania?: () => void;"],
  ["        {naWyzwania && <PrzyciskMenu ", `        {naTrening && <PrzyciskMenu onPress={naTrening} ikona="bramka" tytul="Trening" podpis="Rzuty wolne, karne i rożne" indeks={4} />}\n        {naWyzwania && <PrzyciskMenu `]]);
// jedno miejsce wpięcia: dotychczasowy ekran meczu oddaje pałeczkę nowemu, gdy przełącznik jest włączony (kariera, puchary, kadra, kariera zawodnika — wszystkie wołają MeczNaZywo)
for (const [plik, N] of WEJSCIA) { const pE = path.join(CEL, plik); let ek = fs.readFileSync(pE, "utf8"); if (ek.includes("mecz2/przelacznik")) continue; const m = ek.match(new RegExp(`export function ${N}\\(.*?\\)(?:: [A-Za-z.| ]+)? \\{\\n`, "s")); if (!m) throw new Error(`nie znaleziono ekranu ${N}`);
  ek = ek.replace(m[0], () => `/** Nowy albo dotychczasowy mecz — wg przełącznika w ustawieniach (decyzja zapada przy otwarciu meczu i nie zmienia się w trakcie). */\nexport function ${N}(p: Parameters<typeof ${N}Dotad>[0]) { const [nowy] = useState(nowyMeczWlaczony); return nowy ? <${N}Nowy {...p} /> : <${N}Dotad {...p} />; }\n${m[0].replace(`export function ${N}(`, `function ${N}Dotad(`)}`); const i = ek.indexOf("import "); let w = path.relative(path.dirname(pE), path.join(NOWY, "przelacznik")); if (!w.startsWith(".")) w = `./${w}`; ek = `${ek.slice(0, i)}import { ${N}Nowy, nowyMeczWlaczony } from "${w}";\n${ek.slice(i)}`; zapisz(pE, ek); }
console.log(`${CEL === GRA ? "src/ui/mecz2" : NOWY}: silnik ${wlasne.length} plików, kopie ekranów ${kopie.size} (${[...kopie].map((q) => path.basename(q)).join(", ")}), łatki wspólne ${wspolne.length}${brak ? `, NIEZNALEZIONE importy ${brak}` : ""}`);
if (PROBA) {
  const RN = { name: "rn", setup(b) { b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" })); b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" })); b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" })); } };
  const w = await esbuild.build({ ...opcje, entryPoints: [path.join(CEL, "App.tsx")], plugins: [RN] }).catch((e) => { console.log("✗ budowa:", String(e.message).slice(0, 900)); process.exitCode = 1; return null; });
  if (w) { const O = w.metafile.outputs, I = w.metafile.inputs, start = new Set(), dolicz = (k) => { if (start.has(k)) return; start.add(k); for (const q of I[k]?.imports ?? []) if (q.kind !== "dynamic-import") dolicz(q.path); }; dolicz(Object.keys(I).find((k) => path.resolve(k) === path.join(CEL, "App.tsx"))); const wS = [...start].filter((k) => /ui\/mecz2\//.test(k) && !/przelacznik/.test(k) || /node_modules\/three\//.test(k)); const roz = (f) => (Object.values(O).reduce((a, o) => a + Object.entries(o.inputs).filter(([k]) => f(k)).reduce((x, [, v]) => x + v.bytesInOutput, 0), 0) / 1048576).toFixed(2);
    console.log(`${wS.length ? "✗" : "✓"} w kodzie startowym gry plików nowego meczu: ${wS.length}${wS.length ? ` (${wS.slice(0, 3).join(", ")})` : ""}; nowy mecz po włączeniu: ${roz((k) => /ui\/mecz2\//.test(k))} MB (silnik ${roz((k) => /ui\/mecz2\/(silnik|most2|hak|wielo)/.test(k))}, kopie ekranów ${roz((k) => /ui\/mecz2\/ekrany/.test(k))})`); if (wS.length) process.exitCode = 1; }
  if (!process.argv.includes("--bez-typow")) try { execFileSync("node", ["--max-old-space-size=6000", GRA + "/node_modules/typescript/bin/tsc", "--noEmit", "-p", CEL], { cwd: CEL, encoding: "utf8", maxBuffer: 1 << 28 }); console.log("✓ typy"); } catch (e) { const B = String(e.stdout).split("\n").filter((q) => /error TS/.test(q)), moje = B.filter((q) => /ui\/mecz2\/|MeczNaZywo\.tsx/.test(q) || wspolne.some((x) => q.includes(x))); console.log(`${moje.length ? "✗" : "✓"} typy: ${moje.length} błędów w nowych i łatanych plikach (w całej grze ${B.length})`); for (const q of moje.slice(0, 40)) console.log("  ", q.slice(0, 260)); if (moje.length) process.exitCode = 1; }
  if (arg("strona")) { // cała gra z podłączonym nowym meczem do prób w przeglądarce (narzedzia/trening-z-menu.mjs): stan gry widać jako window.__stan, zapis i start kariery jako window.__proba
    fs.writeFileSync(path.join(CEL, "proba.tsx"), `import "./src/ponowPobieranie";\nimport { createRoot } from "react-dom/client";\nimport App from "./App";\nimport * as zapis from "./src/ui/zapis";\nimport { nowaGra } from "./src/engine/swiat";\nimport { rozpocznijKariere } from "./src/engine/sezon";\n(window as unknown as Record<string, unknown>).__proba = { zapis, nowaGra, rozpocznijKariere };\ncreateRoot(document.getElementById("root")!).render(<App />);\n`);
    const DO = path.resolve(arg("strona")), stan = "const [stan, setStan] = useState<StanGry | null>(null);"; fs.mkdirSync(DO, { recursive: true });
    await esbuild.build({ ...opcje, entryPoints: [path.join(CEL, "proba.tsx")], outdir: DO, write: true, publicPath: "/", plugins: [RN, { name: "stan", setup(b) { b.onLoad({ filter: /\/App\.tsx$/ }, (q) => { const z = fs.readFileSync(q.path, "utf8"); if (!z.includes(stan)) throw new Error("App.tsx: nie znaleziono stanu gry"); return { contents: z.replace(stan, `${stan} (window as unknown as { __stan: unknown }).__stan = stan;`), loader: "tsx", resolveDir: path.dirname(q.path) }; }); } }] });
    fs.writeFileSync(path.join(DO, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html,body,#root{height:100%;margin:0}#root{display:flex;flex-direction:column}</style></head><body><div id="root"></div><script type="module" src="/proba.js"></script></body></html>`); console.log("strona:", DO);
  }
  if (!process.argv.includes("--zostaw")) fs.rmSync(CEL, { recursive: true, force: true }); else console.log("zostawione:", CEL);
}
