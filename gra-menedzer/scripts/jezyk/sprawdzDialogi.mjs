// Pkt 47 (sesja 2): poprawność polszczyzny tekstów gry — LanguageTool (LGPL, https://github.com/languagetool-org/languagetool),
// uruchomiony LOKALNIE (java -cp languagetool-server.jar org.languagetool.server.HTTPServer --port 8081); żadnych zapytań
// do usług zewnętrznych. Literówki słownikowe (MORFOLOGIK) liczone osobno — nazwiska i nazwy klubów spoza słownika to szum.
// node scripts/jezyk/sprawdzDialogi.mjs <zrzut.json> [raport.json] [port=8081]   (bramka: progi w scripts/jezyk/progi.json —
// przekroczenie = kod wyjścia 1; uruchamia scripts/jezyk/bramka.sh)
import fs from "fs";
const [, , wej, wyj, port = "8081"] = process.argv;
const PROGI = JSON.parse(fs.readFileSync(new URL("./progi.json", import.meta.url), "utf8"));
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
    const slowo = t.slice(m.offset, m.offset + m.length);
    wyniki.push({ id, tekst: t, fr, slowo });
  }
}
const gram = Object.entries(reguly).filter(([, v]) => !v.literowka).sort((a, b) => b[1].n - a[1].n);
const lit = Object.entries(reguly).filter(([, v]) => v.literowka).reduce((a, [, v]) => a + v.n, 0);
console.log(`tekstów ${teksty.length}; uwag gramatyczno-stylistycznych ${gram.reduce((a, [, v]) => a + v.n, 0)} (${gram.length} reguł), słów spoza słownika ${lit}`);
for (const [id, v] of gram.slice(0, 25)) console.log(`${v.n}× ${id} — ${v.opis}\n   ${v.przyklady.slice(0, 3).join("\n   ")}`);
if (wyj && wyj !== "") fs.writeFileSync(wyj, JSON.stringify({ reguly, wyniki }, null, 1));

// bramka: liczba uwag danej reguły nie może przekroczyć progu (Z_ZE, PREP_CASUS — „z Górnik Łęczna”), suma uwag też
const zle = Object.entries(PROGI.reguly).filter(([id, max]) => (reguly[id]?.n ?? 0) > max).map(([id, max]) => `${id} ${reguly[id].n} > ${max}`);
// reguły ostre: każde trafienie musi być znanym, sprawdzonym fałszywym alarmem (dokładne słowo z dopasowania) — nowa wpadka szablonu = NIE
for (const w of wyniki) if (PROGI.ostre[w.id] && !PROGI.ostre[w.id].includes(w.slowo)) zle.push(`${w.id}: „${w.slowo}” w …${w.fr}…`);
const suma = gram.reduce((a, [, v]) => a + v.n, 0);
if (suma > PROGI.suma) zle.push(`suma ${suma} > ${PROGI.suma}`);
console.log(zle.length ? `BRAMKA: NIE — ${zle.join("; ")}` : `BRAMKA: OK (suma ${suma} ≤ ${PROGI.suma}; ${Object.entries(PROGI.reguly).map(([id, max]) => `${id} ${reguly[id]?.n ?? 0}/${max}`).join(", ")})`);
if (zle.length) process.exitCode = 1;
