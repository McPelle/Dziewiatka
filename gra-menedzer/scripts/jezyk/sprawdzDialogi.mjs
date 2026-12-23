// Pkt 47 (sesja 2): poprawność polszczyzny tekstów gry — LanguageTool (LGPL, https://github.com/languagetool-org/languagetool),
// uruchomiony LOKALNIE (java -cp languagetool-server.jar org.languagetool.server.HTTPServer --port 8081); żadnych zapytań
// do usług zewnętrznych. Literówki słownikowe (MORFOLOGIK) liczone osobno — nazwiska i nazwy klubów spoza słownika to szum.
// node scripts/jezyk/sprawdzDialogi.mjs <zrzut.json> [raport.json] [port=8081]
import fs from "fs";
const [, , wej, wyj, port = "8081"] = process.argv;
const teksty = JSON.parse(fs.readFileSync(wej, "utf8"));
const wyniki = [], reguly = {};
for (const t of teksty) {
  const r = await fetch(`http://localhost:${port}/v2/check`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ text: t, language: "pl-PL" }) });
  const j = await r.json();
  for (const m of j.matches) {
    const id = m.rule.id; const lit = /MORFOLOGIK/.test(id);
    (reguly[id] ??= { n: 0, opis: m.rule.description, literowka: lit, przyklady: [] }).n++;
    const fr = t.slice(Math.max(0, m.offset - 25), m.offset + m.length + 25);
    if (reguly[id].przyklady.length < 6) reguly[id].przyklady.push(`…${fr}… → ${m.replacements.slice(0, 2).map((x) => x.value).join(" / ")}`);
    wyniki.push({ id, tekst: t, fr });
  }
}
const gram = Object.entries(reguly).filter(([, v]) => !v.literowka).sort((a, b) => b[1].n - a[1].n);
const lit = Object.entries(reguly).filter(([, v]) => v.literowka).reduce((a, [, v]) => a + v.n, 0);
console.log(`tekstów ${teksty.length}; uwag gramatyczno-stylistycznych ${gram.reduce((a, [, v]) => a + v.n, 0)} (${gram.length} reguł), słów spoza słownika ${lit}`);
for (const [id, v] of gram.slice(0, 25)) console.log(`${v.n}× ${id} — ${v.opis}\n   ${v.przyklady.slice(0, 3).join("\n   ")}`);
if (wyj) fs.writeFileSync(wyj, JSON.stringify({ reguly, wyniki }, null, 1));
