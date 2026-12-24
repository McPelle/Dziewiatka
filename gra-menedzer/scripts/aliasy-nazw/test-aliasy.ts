// TEST warstwy aliasów nazw klubów (src/data/aliasyNazwKlubow.ts).
//   npx tsx scripts/aliasy-nazw/test-aliasy.ts
// Sprawdza: (i) alias klucza „Tłuchovia Tłuchowo” → „Tłuchowia Tłuchowo” (też dla drużyn „… II”, „… U-19”),
// (ii) klucz bez aliasu wraca bez zmian, (iii) w nowym świecie klub ma nadal klucz „Tłuchovia…” (nazwa/id stałe),
// a herb, barwy, stadion i adres znajdują się po kluczu jak dotąd, (iv) zapis JSON → wczytanie nie zmienia klucza,
// (v) puchary i wiadomości: tekst z kluczem (także w odmianie: Tłuchovii, Tłuchovią…) pokazuje alias na ekranie,
// a stan gry i zapis (s.wiadomosci, s.superpuchar) zostają z kluczem,
// (vi) mecz z udziałem klubu z aliasem: oprawa TV (plansze składu, grafika TV, bandy, realizator), komentarz tekstowy
// (m.komentarz — w stanie z kluczem, na ekranie alias), komentarz 3D duetu (Komentator — na bieżąco, od razu alias)
// i spiker (kwestie engine/spiker → kwestiaNaEkran/powiedzSpiker: napis i głos) pokazują „Tłuchowia…”; zapis meczu z kluczem.
// Kod wyjścia 0 = wszystko zielone.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { ALIASY_NAZW_KLUBOW, nazwaWyswietlana, tekstZAliasami } from "../../src/data/aliasyNazwKlubow";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import { barwyKlubu } from "../../src/data/barwy";
import { OBIEKTY_OSM } from "../../src/data/stadionyOsm";
import type { StanGry } from "../../src/engine/types";
import { rozpocznijMeczNaZywo, krokMinuty } from "../../src/engine/meczNaZywo";
import { planszaSkladu } from "../../src/engine/realizmMeczu/grafikaTV";
import { planszaSkladuTV, planszaSedziowTV } from "../../src/engine/realizmMeczu/oprawaTV";
import { oprawaRozgrywek } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import { planBandTV } from "../../src/engine/reklamyStadionu/bandyTV";
import { kwestiePowitania, kwestiePozegnania, kwestieSkladow } from "../../src/engine/spiker";
import { kwestiaNaEkran, powiedzSpiker, sluchajSpikera, type LiniaSpikera } from "../../src/ui/spiker/glosSpikera";
import { spikerMeczu } from "../../src/engine/spiker";
import { Komentator, type Wypowiedz } from "../../src/ui/komentarz3d/komentator";
import { mow } from "../../src/ui/three/glos";
import { naMowe } from "../../src/ui/three/zywePostacie/sygnalMowy";

const KLUCZ = "Tłuchovia Tłuchowo", ALIAS = "Tłuchowia Tłuchowo";
let ok = 0, zle = 0;
const sprawdz = (w: boolean, opis: string) => { if (w) { ok++; console.log(`✓ ${opis}`); } else { zle++; console.log(`✗ ${opis}`); } };

// (i) alias
sprawdz(nazwaWyswietlana(KLUCZ) === ALIAS, `(i) nazwaWyswietlana("${KLUCZ}") = "${nazwaWyswietlana(KLUCZ)}"`);
sprawdz(nazwaWyswietlana(`${KLUCZ} II`) === `${ALIAS} II` && nazwaWyswietlana(`${KLUCZ} U-19`) === `${ALIAS} U-19`, "(i) alias obejmuje drużyny „II” i „U-19” tego klubu");
sprawdz(nazwaWyswietlana(`${KLUCZ}xyz`) === `${KLUCZ}xyz`, "(i) inny dopisek niż drużyna — bez aliasu");
sprawdz(Object.values(ALIASY_NAZW_KLUBOW).every((a) => a.wyswietlana && a.zrodlo.organ && a.zrodlo.opis), "(i) każdy alias ma źródło (organ + opis)");
sprawdz(/KPZPN/.test(ALIASY_NAZW_KLUBOW[KLUCZ]?.zrodlo.organ ?? ""), "(i) źródło aliasu Tłuchowii: KPZPN");

// (ii) bez aliasu
sprawdz(nazwaWyswietlana("Legia Chełmża") === "Legia Chełmża", "(ii) klucz bez aliasu zwraca siebie");
sprawdz(nazwaWyswietlana(undefined) === undefined && nazwaWyswietlana(null) === undefined && nazwaWyswietlana("") === "", "(ii) undefined/null/pusty bez zmian");

// (iii) nowy świat — ścieżka kujawsko-pomorska (IV liga z Tłuchovią)
const sc = SCIEZKI.find((x) => x.id === "kujawsko-pomorskie-b1")!;
ustawZiarno(2120);
const log = console.log; console.log = () => {};
let s: StanGry; try { s = nowaGra("Trener Aliasów", sc); } finally { console.log = log; }
const klub = Object.values(s.kluby).find((k) => k.nazwa === KLUCZ);
sprawdz(!!klub, `(iii) w świecie jest klub z kluczem „${KLUCZ}”${klub ? ` (id ${klub.id})` : ""}`);
sprawdz(!Object.values(s.kluby).some((k) => k.nazwa.startsWith("Tłuchowia")), "(iii) żaden klub w stanie gry nie ma nazwy aliasu (alias tylko na ekranie)");
if (klub) {
  sprawdz(!!HERB_PO_NAZWIE[klub.nazwa] && HERB_PO_NAZWIE[klub.nazwa] === HERB_PO_NAZWIE[KLUCZ], `(iii) herb po kluczu (HERB_PO_NAZWIE): ${HERB_PO_NAZWIE[klub.nazwa]}`);
  const b = barwyKlubu(klub.nazwa);
  sprawdz(b[0] === "#f5d81e" && b[1] === "#1e4fa0", `(iii) barwy po kluczu: ${b.join(", ")}`);
  sprawdz(!!OBIEKTY_OSM[klub.nazwa], "(iii) obiekt (OSM) po kluczu");
  sprawdz(/Tłuchow/.test(klub.stadion ?? "") || !!(klub as { adres?: string }).adres, `(iii) stadion/adres nałożony jak dotąd: ${klub.stadion ?? "?"}`);
}

// (iv) zapis JSON → wczytanie
const id = klub?.id;
let w: StanGry; console.log = () => {};
try { w = przygotujZTekstu(JSON.stringify(s)); } finally { console.log = log; }
sprawdz(!!id && w.kluby[id]?.nazwa === KLUCZ, "(iv) po zapisie i wczytaniu klub ma ten sam id i klucz nazwy");
sprawdz(!!id && w.kluby[id]?.stadion === klub?.stadion && w.kluby[id]?.herb === klub?.herb && !!HERB_PO_NAZWIE[w.kluby[id]!.nazwa], "(iv) stadion i herb po wczytaniu bez zmian");
sprawdz(!!id && nazwaWyswietlana(w.kluby[id]?.nazwa) === ALIAS, "(iv) po wczytaniu ekran nadal pokazuje alias");

// (v) puchary i wiadomości — funkcje używane przez PucharyKraju/PucharEkran/ListaWiadomosci
sprawdz(tekstZAliasami(`${KLUCZ} – Legia Chełmża 2:1 (k. 4:3)`) === `${ALIAS} – Legia Chełmża 2:1 (k. 4:3)`, "(v) wynik pary pucharu (wynikTekst) z kluczem → alias");
sprawdz(tekstZAliasami(`🏆 Puchar KPZPN: ${KLUCZ} II odpada po meczu z Unią Janikowo`) === `🏆 Puchar KPZPN: ${ALIAS} II odpada po meczu z Unią Janikowo`, "(v) drużyna „II” w tekście → alias z dopiskiem");
const odm: [string, string][] = [["Kibice Tłuchovii świętują", "Kibice Tłuchowii świętują"], ["Mecz z Tłuchovią Tłuchowo", "Mecz z Tłuchowią Tłuchowo"], ["Pokonaliśmy Tłuchovię 3:0", "Pokonaliśmy Tłuchowię 3:0"], ["Do boju, Tłuchovio!", "Do boju, Tłuchowio!"]];
sprawdz(odm.every(([a, b]) => tekstZAliasami(a) === b), "(v) odmiana (Tłuchovii/-ią/-ię/-io) → Tłuchowii/-ią/-ię/-io (pole rdzen)");
sprawdz(tekstZAliasami("Tłuchowo: Stadion GZS Tłuchowia, XTłuchovia") === "Tłuchowo: Stadion GZS Tłuchowia, XTłuchovia" && tekstZAliasami("Legia Chełmża – Unia Janikowo 1:0") === "Legia Chełmża – Unia Janikowo 1:0", "(v) tekst bez klucza (i klucz wewnątrz słowa) bez zmian");
sprawdz(tekstZAliasami(undefined) === undefined, "(v) tekstZAliasami(undefined) = undefined");
// stan: wiadomość i Superpuchar z kluczem → zapis/wczytanie → klucz w stanie, alias tylko przy wyświetlaniu
const MSG = `⚽ Puchar Polski KPZPN: ${KLUCZ} – Legia Chełmża 2:1. Kibice Tłuchovii świętują awans.`;
s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: MSG });
s.superpuchar = { sezon: s.sezon, zwyciezca: KLUCZ, przegrany: "Legia Chełmża", wynik: "1:0" };
let w2: StanGry; console.log = () => {};
try { w2 = przygotujZTekstu(JSON.stringify(s)); } finally { console.log = log; }
sprawdz(w2.wiadomosci.some((x) => x.tekst === MSG) && w2.superpuchar?.zwyciezca === KLUCZ, "(v) po zapisie i wczytaniu wiadomość i Superpuchar mają klucz (tekst w stanie bez zmian)");
sprawdz(s.wiadomosci[0].tekst === MSG, "(v) wyświetlanie nie zmienia tekstu w stanie");
const pokaz = tekstZAliasami(w2.wiadomosci.find((x) => x.tekst === MSG)!.tekst);
sprawdz(pokaz === `⚽ Puchar Polski KPZPN: ${ALIAS} – Legia Chełmża 2:1. Kibice Tłuchowii świętują awans.` && nazwaWyswietlana(w2.superpuchar!.zwyciezca) === ALIAS, `(v) ekran: „${pokaz}”`);
sprawdz(!JSON.stringify(w2).includes(ALIAS), "(v) w zapisie nie ma nazwy aliasu (tylko klucz)");

// (vi) mecz z klubem z aliasem — prawdziwe funkcje generujące teksty oprawy, komentarza i spikera
const sekcjaVi = (async () => {
  if (!klub) return;
  const liga = s.ligi.find((l) => l.kluby.includes(klub.id))!;
  const rywalId = liga.kluby.find((id) => id !== klub.id)!, rywal = s.kluby[rywalId].nazwa;
  let m!: ReturnType<typeof rozpocznijMeczNaZywo>; console.log = () => {};
  try { m = rozpocznijMeczNaZywo(s, klub.id, rywalId, { ziarno: 2120 }); for (let i = 0; i < 90 && !m.koniec; i++) krokMinuty(s, m); } finally { console.log = log; }
  const BEZ = /Tłuchovi/; const DUZE = ALIAS.toUpperCase(), DUZE_KLUCZ = KLUCZ.toUpperCase();
  // oprawa TV
  const gr = planszaSkladu(s, m, "dom");
  sprawdz(gr.klub === ALIAS, `(vi) grafika TV — plansza składu (grafikaTV.planszaSkladu): „${gr.klub}”`);
  const o = oprawaRozgrywek(s, m);
  const pl = planszaSkladuTV(s, m, "dom", o);
  sprawdz(pl.nazwa === ALIAS && pl.klubId === klub.id && pl.barwy[0] === "#f5d81e", `(vi) oprawa TV — plansza składu (planszaSkladuTV): „${pl.nazwa}”, klubId i barwy po kluczu`);
  const sedz = planszaSedziowTV(s, m, o);
  sprawdz(!BEZ.test(JSON.stringify(sedz ?? {})), `(vi) plansza sędziów (asystenci klubowi) bez klucza${sedz?.osoby?.some((x) => x.nazwisko === ALIAS) ? ` — „${ALIAS}”` : ""}`);
  const bandy = JSON.stringify(planBandTV(s, klub));
  sprawdz(!bandy.includes(DUZE_KLUCZ), `(vi) bandy LED (planBandTV) bez klucza${bandy.includes(DUZE) ? ` — „${DUZE}” na bandzie` : ""}`);
  // komentarz tekstowy (m.komentarz w stanie meczu i w zapisie — z kluczem; ekran MeczNaZywo i głos przez tekstZAliasami)
  const zKluczem = m.komentarz.filter((c) => BEZ.test(c.tekst));
  sprawdz(zKluczem.length > 0, `(vi) komentarz tekstowy w stanie meczu z kluczem (${zKluczem.length} linii, np. „${zKluczem.at(-1)?.tekst.slice(0, 70)}…”)`);
  const ekran = zKluczem.map((c) => tekstZAliasami(c.tekst));
  sprawdz(ekran.every((x) => !BEZ.test(x) && /Tłuchowi/.test(x)), `(vi) komentarz tekstowy na ekranie: „${ekran.at(-1)?.slice(0, 70)}…”`);
  const mz = JSON.parse(JSON.stringify(m)) as typeof m;
  sprawdz(mz.komentarz.some((c) => c.tekst.includes(KLUCZ)) && !JSON.stringify(mz).includes(ALIAS), "(vi) zapis meczu (JSON) — komentarz z kluczem, bez aliasu");
  // komentarz 3D duetu (na bieżąco, bez zapisu): Komentator dostaje klucze, mówi aliasem
  const wyp: Wypowiedz[] = [];
  const kom = new Komentator({ osoba: () => undefined, bramkarz: () => undefined, druzyny: { dom: KLUCZ, gosc: rywal }, poziom: m.poziom ?? 5, widzow: 300, pojemnosc: 1000, ziarno: 2120 }, (w) => wyp.push(w));
  let tt = 0, gd = 0; kom.przyjmij({ typ: "gwizdek", rodzaj: "start" }, tt);
  for (let min = 1; min <= 90; min++) {
    tt += 9000; if (min % 20 === 0) gd++;
    kom.przyjmij({ typ: "minuta", min, polowa: min > 45 ? 2 : 1, gd, gg: 0, dom: KLUCZ, gosc: rywal }, tt);
    if (min === 45) { tt += 1000; kom.przyjmij({ typ: "minuta", min, polowa: 1, gd, gg: 0, dom: KLUCZ, gosc: rywal, wazne: "przerwa" }, tt); }
    for (let k = 0; k < 36; k++) { tt += 250; kom.tik(tt); }
  }
  tt += 1000; kom.przyjmij({ typ: "minuta", min: 90, polowa: 2, gd, gg: 0, dom: KLUCZ, gosc: rywal, wazne: "koniec" }, tt);
  for (let k = 0; k < 80; k++) { tt += 250; kom.tik(tt); }
  const oKlubie = wyp.filter((w) => /Tłuchow/.test(w.tekst));
  sprawdz(oKlubie.length > 0 && wyp.every((w) => !BEZ.test(w.tekst) && !BEZ.test(w.wymowa ?? "")), `(vi) komentarz 3D (Komentator): ${oKlubie.length}/${wyp.length} zdań o klubie, wszystkie z aliasem — „${oKlubie[0]?.tekst ?? "?"}”`);
  // spiker: kwestie silnika (z kluczem) → napis i głos z aliasem (kwestiaNaEkran w powiedzSpiker)
  const kw = [...kwestiePowitania(s, m), ...kwestieSkladow(s, m), ...kwestiePozegnania(s, m, { sektorGosci: false })];
  const kwK = kw.filter((k) => BEZ.test(k.tekst));
  sprawdz(kwK.length > 0, `(vi) kwestie spikera z silnika zawierają klucz (${kwK.length}), np. „${kwK[0]?.tekst.slice(0, 80)}…”`);
  const naEkran = kw.map(kwestiaNaEkran);
  sprawdz(naEkran.every((k) => !BEZ.test(k.tekst) && !BEZ.test(k.pl ?? "")) && naEkran.some((k) => k.tekst.includes(ALIAS)), `(vi) spiker na ekranie/w głosie: „${naEkran.find((k) => k.tekst.includes(ALIAS))?.tekst.slice(0, 90)}…”`);
  const linie: LiniaSpikera[] = []; const odp = sluchajSpikera((l) => linie.push(l));
  const mowa: string[] = []; const odpM = naMowe((z) => { if (z.typ === "start" && z.tekst) mowa.push(z.tekst); });
  const pierwsze = kwK.slice(0, 2).map((k) => ({ ...k, po: 0 }));
  powiedzSpiker(spikerMeczu(s, m), pierwsze);
  await new Promise((r) => setTimeout(r, pierwsze.reduce((a, k) => a + Math.max(900, k.tekst.length * 85), 0) + 300));
  odp();
  sprawdz(mowa.length >= pierwsze.length && mowa.every((x) => !BEZ.test(x) && /Tłuchowi/.test(x)), `(vi) głos spikera (mow → tekst do syntezy): „${mowa[0]?.slice(0, 70)}…”`);
  mowa.length = 0;
  mow(`Gol! ${KLUCZ} prowadzi, kibice Tłuchovii szaleją.`, "komentator");
  odpM();
  sprawdz(mowa[0] === `Gol! ${ALIAS} prowadzi, kibice Tłuchowii szaleją.`, `(vi) głos komentatora/lektora (mow, wspólne wejście TTS): „${mowa[0] ?? "?"}”`);
  sprawdz(linie.length === pierwsze.length && linie.every((l) => !BEZ.test(l.tekst) && /Tłuchowi/.test(l.tekst)), `(vi) powiedzSpiker → napisy spikera (szyna NapisySpikera): „${linie[0]?.tekst.slice(0, 80)}…”`);
  sprawdz(kwK.every((k) => BEZ.test(k.tekst)), "(vi) kwestie silnika po wyświetleniu bez zmian (klucz)");
  sprawdz(s.kluby[klub.id].nazwa === KLUCZ && !Object.values(s.kluby).some((k) => k.nazwa.startsWith("Tłuchowia")), "(vi) po meczu stan gry nadal z kluczem nazwy");
})();

void sekcjaVi.catch((e) => { zle++; console.log(`✗ (vi) wyjątek: ${e instanceof Error ? e.stack : e}`); }).finally(() => {
  console.log(`\n${ok} ✓ / ${zle} ✗`);
  process.exit(zle ? 1 : 0);
});
