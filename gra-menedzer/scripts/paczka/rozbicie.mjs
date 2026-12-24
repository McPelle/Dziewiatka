// Rozbicie paczki JS po plikach źródłowych (sesja 2): ile bajtów wygenerowanego kodu pochodzi z każdego pliku — z mapy źródeł
// (format Source Map v3, dekodowanie VLQ bez zależności). Build: CI=1 npx expo export --platform web --source-maps --output-dir <dist>
//   node scripts/paczka/rozbicie.mjs <plik.js> [ile=40] [raport.json]
import fs from "node:fs";
const [, , plik, ileT = "40", wyj] = process.argv;
const kod = fs.readFileSync(plik, "utf8"), mapa = JSON.parse(fs.readFileSync(plik + ".map", "utf8"));
const B64 = Object.fromEntries([..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"].map((c, i) => [c, i]));
function vlq(s) { const out = []; let v = 0, sh = 0; for (const c of s) { const d = B64[c]; v += (d & 31) << sh; if (d & 32) sh += 5; else { out.push(v & 1 ? -(v >> 1) : v >> 1); v = 0; sh = 0; } } return out; }
const linie = kod.split("\n"), bajty = new Map();
// mapa zwykła albo indeksowana (sections: { offset: { line, column }, map }) — każda sekcja ma własne „sources”
const sekcje = mapa.sections ? mapa.sections : [{ offset: { line: 0, column: 0 }, map: mapa }];
for (const sek of sekcje) {
  const m = sek.map; let src = 0;
  m.mappings.split(";").forEach((ln, nr) => {
    const L = sek.offset.line + nr, dl = (linie[L] ?? "").length; let kol = nr === 0 ? sek.offset.column : 0; const seg = ln ? ln.split(",").map(vlq) : [];
    for (let i = 0; i < seg.length; i++) {
      const s = seg[i]; kol += s[0]; if (s.length > 1) src += s[1];
      const nast = i + 1 < seg.length ? kol + seg[i + 1][0] : dl;
      if (s.length > 1) { const nazwa = m.sources[src]; bajty.set(nazwa, (bajty.get(nazwa) ?? 0) + Math.max(0, nast - kol)); }
    }
  });
}
const wynik = [...bajty].map(([n, b]) => [String(n).replace(/^.*?gra-menedzer\//, ""), b]).sort((a, b) => b[1] - a[1]);
const razem = kod.length, mb = (n) => (n / 1048576).toFixed(2);
const grupa = (p) => /node_modules/.test(p) ? "biblioteki" : /^src\/data\//.test(p) ? "dane (src/data)" : /zasoby|three|portret|modelPilkarza/.test(p) ? "grafika i 3D" : /^src\/engine\//.test(p) ? "silnik (src/engine)" : "UI i reszta";
const grupy = {}; for (const [p, b] of wynik) grupy[grupa(p)] = (grupy[grupa(p)] ?? 0) + b;
console.log(`${plik.split("/").pop()}: ${mb(razem)} MB kodu, przypisane do plików: ${mb([...bajty.values()].reduce((a, b) => a + b, 0))} MB`);
console.log("| Grupa | MB |\n|---|---|\n" + Object.entries(grupy).sort((a, b) => b[1] - a[1]).map(([g, b]) => `| ${g} | ${mb(b)} |`).join("\n"));
console.log(`\n| Plik | MB |\n|---|---|\n` + wynik.slice(0, Number(ileT)).map(([p, b]) => `| ${p} | ${mb(b)} |`).join("\n"));
if (wyj) fs.writeFileSync(wyj, JSON.stringify({ razem, grupy, pliki: wynik }, null, 1));
