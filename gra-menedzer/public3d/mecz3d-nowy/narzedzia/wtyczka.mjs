// Wtyczka esbuild wspólna dla strony i testów w Node: łatki z podlaczenie/laty.mjs, most sceny → nowy silnik, React Native → web.
import fs from "node:fs"; import path from "node:path"; import { LATY, naloz } from "../podlaczenie/laty.mjs";
export const MOJE = path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."), GRA = path.resolve(MOJE, "../..");
export const wtyczka = { name: "dziewiatka", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
  b.onResolve({ filter: /^\.\/most$/ }, (a) => (a.importer.endsWith("/src/ui/mecz3d/MeczGrany3D.tsx") ? { path: path.join(MOJE, "podlaczenie/most2.ts") } : undefined));
  const re = new RegExp("(" + Object.keys(LATY).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")$");
  b.onLoad({ filter: re }, (a) => { const p = path.relative(GRA, a.path); return LATY[p] ? { contents: naloz(p, fs.readFileSync(a.path, "utf8")), loader: p.endsWith("x") ? "tsx" : "ts", resolveDir: path.dirname(a.path) } : undefined; });
} };
