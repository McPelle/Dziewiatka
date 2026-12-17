// Paczka P13 (punkty 30, 31, 51, 54) — przepisy z przeczytanych dokumentów.
// Pkt 31: doszkalanie i ważność licencji trenera wg Konwencji Trenerskiej PZPN (uchwała Zarządu PZPN V/64 z 19.05.2025,
// w mocy od 1.07.2025; uchyliła uchwałę I/9 z 30.01.2024): art. 31 ust. 2 i 7, art. 42, załączniki 4 i 18.
// Sprawdza: punktację form szkoleń, próg 15 pkt, ważność do 31.12, tryb nadzwyczajny i opłaty, migrację starych zapisów,
// trenera bez pracy i sztab na tym samym rdzeniu, teksty dla gracza bez nazw dokumentów.
//   npx tsx scripts/paczka-p13/tester.ts
import { swiat } from "../latka19/scenariusz"; // (ładuje środowisko testów jako pierwsze)
import fs from "node:fs"; import path from "node:path";
import * as D from "../../src/engine/trenerProfil";
import { licencjaWygasla, tydzienLicencji } from "../../src/engine/licencje";
import type { StanGry } from "../../src/engine/types";

const GRA = path.resolve(__dirname, "../..");
const czytaj = (p: string) => fs.readFileSync(path.join(GRA, p), "utf8");
let n = 0; const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { n++; console.log(`${w ? "✓" : "✗"} ${opis}`); if (!w) bledy.push(opis); };
const baza = swiat(1313);
const kopia = (): StanGry => { const s = JSON.parse(JSON.stringify(baza)) as StanGry; s.wiadomosci = []; s.okres = undefined; s.kluby[s.mojKlub].kasa = 1e6; return s; };
const naDzien = (s: StanGry, iso: string) => { s.okres = { rodzaj: "zima", faza: "urlop", dzien: 0, dniUrlopu: 10, dniPrzygotowan: 30, start: iso, sparingi: [] } as unknown as StanGry["okres"]; };

// 1. załącznik 4 — punktacja form szkoleń
const F = D.FORMY_DOSZKALANIA;
ok(F.kursokonferencja.pkt === 5 && F.konferencja.pkt === 3 && F.warsztaty.pkt === 2 && F.konferencjaOnline.pkt === 2 && F.webinar.pkt === 1,
  "zał. 4: kursokonferencja 5 pkt, konferencja 3, warsztaty 2, konferencja online 2, webinar 1");
ok(F.kursokonferencja.czas === "6 h" && F.konferencja.czas === "5 h" && F.warsztaty.czas === "2 h" && F.konferencjaOnline.czas === "4 h" && F.webinar.czas === "60 min", "zał. 4: minimalny czas trwania form");
ok(D.PUNKTY_DOSZKALANIA === 15, "art. 42 ust. 1: 15 pkt w cyklu trzyletnim");
ok(D.oplataKonferencji("PRO", "webinar") === 0 && D.oplataKonferencji("B", "konferencja") > D.oplataKonferencji("B", "konferencjaOnline"), "webinar PZPN bezpłatny, online taniej niż stacjonarnie (model gry)");

// 2. załącznik 18 — opłaty za przedłużenie
const O = D.OPLATA_PRZEDLUZENIA;
ok(O.zwyczajny.PRO === 0 && O.zwyczajny.A === 0 && O.zwyczajny.B === 300 && O.zwyczajny.C === 150, "zał. 18 tryb zwyczajny: Pro i A bezpłatnie, B 300 zł, C 150 zł");
ok(O.nadzwyczajny.PRO === 5000 && O.nadzwyczajny.A === 2000 && O.nadzwyczajny.B === 900 && O.nadzwyczajny.C === 450, "zał. 18 tryb nadzwyczajny: Pro 5000, A 2000, B 900, C 450 zł");

// 3. art. 31 ust. 2 — ważność do 31.12 (sezon od+3: jesień ważna, wiosna już nie)
{
  const s = kopia(); s.trenerLicencjaOd = s.sezon - 3;
  naDzien(s, `${s.sezon}-11-15`); const jesien = licencjaWygasla(s);
  naDzien(s, `${s.sezon + 1}-01-20`); const wiosna = licencjaWygasla(s);
  ok(!jesien && wiosna, `licencja z sezonu ${s.sezon - 3}: ważna jesienią ${s.sezon}, wygasła po 31.12.${s.sezon}`);
  naDzien(s, `${s.sezon}-12-22`); const tp = D.trybPrzedluzenia(s);
  naDzien(s, `${s.sezon}-12-10`); const tp2 = D.trybPrzedluzenia(s);
  ok(tp === "nadzwyczajny" && tp2 === "zwyczajny", "art. 31 ust. 7: wniosek do 20 grudnia — zwyczajny, po 20 grudnia — nadzwyczajny");
}
// 4. przedłużenie: 15 pkt w ostatnim roku, opłata zwyczajna; po wygaśnięciu — nadzwyczajna
{
  const s = kopia(); s.trenerLicencja = "B"; s.trenerLicencjaOd = s.sezon - 2; s.trenerDoszkalanie = []; naDzien(s, `${s.sezon}-08-01`);
  const k0 = s.kluby[s.mojKlub].kasa;
  for (const f of ["kursokonferencja", "konferencja", "konferencja", "warsztaty", "konferencjaOnline"] as const) { D.doszkalanie(s, f); s.kolejka++; }
  const wydane = k0 - s.kluby[s.mojKlub].kasa, zaSzkolenia = ["kursokonferencja", "konferencja", "konferencja", "warsztaty", "konferencjaOnline"].reduce((a, f) => a + D.oplataKonferencji("B", f as D.FormaDoszkalania), 0);
  ok(s.trenerLicencjaOd === s.sezon && wydane === zaSzkolenia + 300 && /31\.12\./.test(s.wiadomosci[0]?.tekst ?? ""), `5 szkoleń = 15 pkt → licencja B przedłużona do 31.12.${s.sezon + 3}, opłata zwyczajna 300 zł`);
  const e = kopia(); e.trenerLicencja = "A"; e.trenerLicencjaOd = e.sezon - 4; e.trenerDoszkalanie = [];
  for (let i = 0; i < 5; i++) { D.doszkalanie(e, "konferencja"); e.kolejka++; }
  ok(e.trenerLicencjaOd === e.sezon && /tryb nadzwyczajny, opłata 2000 zł/.test(e.wiadomosci[0]?.tekst ?? ""), "po wygaśnięciu: przedłużenie UEFA A w trybie nadzwyczajnym (2000 zł)");
  const b = kopia(); b.trenerLicencja = "PRO"; b.trenerLicencjaOd = b.sezon - 4; b.trenerDoszkalanie = [];
  for (let i = 0; i < 4; i++) { D.doszkalanie(b, "konferencja"); b.kolejka++; }
  b.kluby[b.mojKlub].kasa = 1000; D.doszkalanie(b, "konferencja"); b.kolejka++; const blad = D.doszkalanie(b, "konferencja");
  ok(D.godzinyDoszkalania(b) === 15 && /brakuje środków na opłatę za przedłużenie/.test(blad ?? "") && b.trenerLicencjaOd === b.sezon - 4, "bez pieniędzy na opłatę nadzwyczajną (5000 zł) — punkty zostają, licencja nieprzedłużona");
  const c = kopia(); c.trenerLicencjaOd = c.sezon; c.trenerDoszkalanie = [];
  ok(D.doszkalanie(c, "kursokonferencja") === null && /raz w sezonie/.test(D.doszkalanie((c.kolejka++, c), "kursokonferencja") ?? ""), "kursokonferencja PZPN raz w sezonie");
}
// 5. migracja zapisów — dawne konferencje „5 h” liczą się w pełni (poprzednia próba psuła zapisy)
{
  const s = kopia(); s.trenerLicencjaOd = s.sezon - 1; s.trenerDoszkalanie = [{ sezon: s.sezon - 1, kolejka: 4, h: 5 }, { sezon: s.sezon, kolejka: 2, h: 5 }];
  ok(D.godzinyDoszkalania(s) === 10, "stare zapisy: 2 × 5 = 10 pkt — nic nie przepada");
  D.doszkalanie(s, "konferencja");
  ok(D.godzinyDoszkalania(s) === 13 && s.trenerDoszkalanie!.length === 3, "po migracji kolejne szkolenia dopisują się (10 + 3 = 13 pkt)");
}
// 6. komunikaty tygodniowe licencji
{
  const s = kopia(); s.trenerLicencjaOd = s.sezon - 4; s.kolejka = 1; s.kursLicencji = undefined;
  ok(/wygasła \(ważna do 31\.12\./.test(tydzienLicencji(s) ?? ""), "komunikat o wygaśnięciu z datą 31.12");
  const t = kopia(); t.trenerLicencjaOd = t.sezon - 3; t.kolejka = 1; t.kursLicencji = undefined;
  ok(/31\.12\.\d{4} r\. kończy się ważność/.test(tydzienLicencji(t) ?? "") && /20 grudnia/.test(tydzienLicencji(t) ?? ""), "komunikat w roku końca ważności: 31.12, 15 pkt, termin 20 grudnia");
}
// 7. jeden silnik i teksty dla gracza
{
  const bp = czytaj("src/engine/karuzelaTrenerska/bezPracy.ts"), sz = czytaj("src/engine/generatorSztabu/zycie.ts"), ui = czytaj("src/ui/ProfilTrenera.tsx");
  ok(/zaliczDoszkalanie\(s, "konferencja"/.test(bp) && !/KOSZT_DOSZKALANIA/.test(bp), "trener bez pracy: ten sam rdzeń doszkalania (bez własnego cennika i bez przedłużenia po jednej konferencji)");
  ok(/FORMY_DOSZKALANIA\[/.test(sz), "sztab: punkty z tabeli zał. 4");
  ok(/31\.12\.\{lic\.waznaDo\}/.test(ui) && !/30\.06\.\{lic\.waznaDo\}/.test(ui) && /FORMY_DOSZKALANIA/.test(ui), "profil trenera: ważna do 31.12, przyciski wszystkich form szkoleń");
  const teksty = [ui, czytaj("src/ui/sztab/PersonelKlubu.tsx")].join("\n");
  ok(!/Konwencj[aęi] Trenersk\w* PZPN|uchwał[aęy]? (nr )?V\/64|I\/9|pomorski-zpn|wmzpn/.test(teksty), "UI bez nazw dokumentów i źródeł");
  const co = czytaj("docs/CO_NOWEGO_P13.txt");
  ok(co.length > 50 && !/https?:|\.pl\b|uchwał|Konwencj/.test(co), "docs/CO_NOWEGO_P13.txt — dla gracza, bez źródeł");
}

console.log(`\n${n - bledy.length}/${n} OK`);
if (bledy.length) { console.log(`BŁĘDY:\n  ${bledy.join("\n  ")}`); process.exit(1); }
process.exit(0);
