// Migracja automatów dyrektorów (sesja 5, 2.1.20): zapis sprzed 2.1.20 (bez kadrySam / naborDyrektor) wczytany na tej
// wersji — gracz dalej prowadzi sztab i nabór sam; automat nie rusza bez jego decyzji. Kariera zawodnika — bez naboru dla klubu AI.
//   npx tsx scripts/audyt-szkolenia/migracjaDyrektorow.ts [zapis_menedzer.json.gz] [zapis_zawodnik.json.gz]
// Domyślnie zapisy wzorcowe 2.1.19 (scripts/parytet-trybow/dane, sesja 7). Kontrole:
//  D1 menedżer: po wczytaniu kadrySam = true, naborDyrektor = false, jedna wiadomość w skrzynce (ponowne wczytanie — bez drugiej).
//  D2 menedżer: przełom sezonu — sztab klubu gracza bez przedłużeń / następców / obsady wakatów przez dyrektora, nabór bez adeptów dyrektora.
//  D3 zawodnik: migracja nic nie ustawia; przełom sezonu — klub AI bez juniorów od dyrektora akademii.
//  D4 nowa gra: kadrySam = false, naborDyrektor = true (automaty włączone jawnie).
import { ustawZiarno } from "../testy-gry/srodowisko";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { StanGry } from "../../src/engine/types";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { stanAkademii } from "../../src/engine/akademia/stan";
import { naborDyrektoraAkademii } from "../../src/engine/juniorzy";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";

const log = console.log; console.log = () => {}; console.warn = () => {};
const wyn: boolean[] = []; const ok = (k: string, w: boolean, o: string) => { wyn.push(w); log(`${w ? "✓" : "✗"} ${k}: ${o}`); };
const [fm = "scripts/parytet-trybow/dane/zapis2119_menedzer.json.gz", fz = "scripts/parytet-trybow/dane/zapis2119_zawodnik.json.gz"] = process.argv.slice(2);
const czytaj = (f: string) => (f.endsWith(".gz") ? gunzipSync(readFileSync(f)).toString("utf8") : readFileSync(f, "utf8"));
const wczytaj = (t: string) => { const r = przygotujZTekstu(t) as unknown as { s?: StanGry }; return (r.s ?? r) as StanGry; };
const MSG = /Nowość: dyrektor sportowy/;
ustawZiarno(2119);

// ——— menedżer ———
{
  const t = czytaj(fm); const przed = JSON.parse(t) as StanGry;
  const bylo = { kadrySam: przed.kadrySam, nabor: (przed as { akademiaKlubu?: { polityka?: { naborDyrektor?: boolean } } }).akademiaKlubu?.polityka?.naborDyrektor };
  const s = wczytaj(t); const st = stanAkademii(s);
  const msg = s.wiadomosci.filter((w) => MSG.test(w.tekst)).length;
  const s2 = wczytaj(JSON.stringify(s)); const msg2 = s2.wiadomosci.filter((w) => MSG.test(w.tekst)).length;
  ok("D1 menedżer: stary zapis → gracz prowadzi sam", bylo.kadrySam === undefined && bylo.nabor === undefined && s.kadrySam === true && st?.polityka.naborDyrektor === false && msg === 1 && msg2 === 1,
    `przed: kadrySam=${bylo.kadrySam}, naborDyrektor=${bylo.nabor}; po: ${s.kadrySam}/${st?.polityka.naborDyrektor}; wiadomość ${msg}×, po ponownym wczytaniu ${msg2}×`);
  const k = s.kluby[s.mojKlub];
  const sz0 = JSON.stringify(Object.fromEntries(Object.entries(k.sztab ?? {}).map(([r, p]) => [r, p ? `${p.id}|${p.kontraktDo}` : null])));
  const jun0 = (k.juniorzy ?? []).length;
  const n = naborDyrektoraAkademii(s);
  // przełom: dyrektor sportowy nie przedłuża (kontraktDo bez zmian albo odejście), nie obsadza wakatów nowymi ludźmi
  const id0 = new Set(Object.values(k.sztab ?? {}).map((p) => p?.id));
  nowySezon(s);
  const k1 = s.kluby[s.mojKlub];
  const noweOsoby = Object.values(k1.sztab ?? {}).filter((p) => p && !id0.has(p.id)).length;
  const przedl = Object.values(k1.sztab ?? {}).filter((p) => p && id0.has(p.id) && JSON.parse(sz0)[p.rola]?.split("|")[1] !== String(p.kontraktDo)).length;
  const dyr = s.wiadomosci.filter((w) => /Dyrektor sportowy|Dyrektor akademii uzupełnił/.test(w.tekst)).length;
  ok("D2 menedżer: przełom bez automatu dyrektorów", n === 0 && noweOsoby === 0 && przedl === 0 && dyr === 0,
    `nabór dyrektora ${n} (juniorów było ${jun0}); nowi w sztabie ${noweOsoby}, przedłużeni ${przedl}, wiadomości dyrektorów ${dyr} (sezon ${s.sezon})`);
}
// ——— zawodnik ———
{
  const s = wczytaj(czytaj(fz));
  const k = s.kluby[s.mojKlub]; const jun0 = (k?.juniorzy ?? []).length;
  const n = naborDyrektoraAkademii(s);
  const msg = s.wiadomosci.filter((w) => MSG.test(w.tekst)).length;
  ok("D3 zawodnik: bez migracji i bez naboru dla klubu AI", !!s.karieraZawodnika && s.kadrySam === undefined && n === 0 && msg === 0 && (s.kluby[s.mojKlub]?.juniorzy ?? []).length === jun0,
    `kadrySam=${s.kadrySam}, nabór dyrektora ${n}, wiadomość ${msg}× (klub ${k?.nazwa})`);
}
// ——— stara kariera wczytana POZA przygotuj (surowy JSON): automat nie rusza (polaryzacja flag 2.1.23) ———
{
  const s = JSON.parse(czytaj(fm)) as StanGry; const k = s.kluby[s.mojKlub];
  const id0 = new Set(Object.values(k.sztab ?? {}).map((p) => p?.id)); const kd0 = JSON.stringify(Object.values(k.sztab ?? {}).map((p) => p && `${p.id}|${p.kontraktDo}`));
  const n = naborDyrektoraAkademii(s); nowySezon(s);
  const k1 = s.kluby[s.mojKlub]; const nowi = Object.values(k1.sztab ?? {}).filter((p) => p && !id0.has(p.id)).length;
  const dyr = s.wiadomosci.filter((w) => /Dyrektor sportowy|Dyrektor akademii uzupełnił/.test(w.tekst)).length;
  ok("D5 surowy zapis (bez migracji): bez automatu dyrektorów", s.kadrySam === undefined && n === 0 && nowi === 0 && dyr === 0, `nabór ${n}, nowi w sztabie ${nowi}, wiadomości dyrektorów ${dyr} (przed: ${kd0.length > 2 ? "sztab" : "pusty"})`);
}
// ——— nowa gra ———
{
  ustawZiarno(2026); const s = nowaGra("Nowa", SCIEZKI.find((x) => x.id === "krakow-i")!); rozpocznijKariere(s, [...s.ligi[2].kluby].sort()[0]);
  const st = stanAkademii(s);
  ok("D4 nowa gra: automaty włączone jawnie", s.kadrySam === false && st?.polityka.naborDyrektor === true, `kadrySam=${s.kadrySam}, naborDyrektor=${st?.polityka.naborDyrektor}`);
}
log(`\n${wyn.filter(Boolean).length}/${wyn.length} ✓`);
process.exit(wyn.every(Boolean) ? 0 : 1);
