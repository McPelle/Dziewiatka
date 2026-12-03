// Pliki graficzne w Node (npx tsx): require("…png") → { uri: ścieżka } (jak w bundlerze — tylko do sprawdzenia, czy klucz ma plik).
// Musi być zaimportowany PRZED danymi herbów (src/data/herby.ts używa require() na plikach PNG).
// Brakujący plik nie przerywa listy (rozwiązywany na ścieżkę bezwzględną) — lista.ts liczy go jako brak.
import { dirname, resolve } from "path";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const Module = require("module") as { _resolveFilename: (r: string, p: { filename?: string } | undefined, ...a: unknown[]) => string };
const OBRAZ = /\.(png|jpe?g|webp)$/i;
const oryg = Module._resolveFilename;
Module._resolveFilename = function (r, p, ...a) {
  if (OBRAZ.test(r) && p?.filename && (r.startsWith("./") || r.startsWith("../"))) return resolve(dirname(p.filename), r);
  return oryg.call(this, r, p, ...a);
};
const ext = (require as unknown as { extensions: Record<string, (m: { exports: unknown }, f: string) => void> }).extensions;
for (const e of [".png", ".jpg", ".jpeg", ".webp"]) ext[e] = (m, f) => { m.exports = { uri: f }; };
export {};
