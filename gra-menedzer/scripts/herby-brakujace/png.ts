// Pliki graficzne w Node (npx tsx): require("…png") → nazwa pliku (jak w bundlerze — tylko do sprawdzenia, czy klucz ma plik).
// Musi być zaimportowany PRZED danymi herbów (src/data/herby.ts używa require() na plikach PNG).
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ext = (require as unknown as { extensions: Record<string, (m: { exports: unknown }, f: string) => void> }).extensions;
for (const e of [".png", ".jpg", ".jpeg", ".webp"]) ext[e] = (m, f) => { m.exports = { uri: f }; };
export {};
