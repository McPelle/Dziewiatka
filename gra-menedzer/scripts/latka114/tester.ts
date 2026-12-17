// Tester łatki 1.14 „Poprawki łowcy + weryfikacja 45 punktów” (JEDEN SILNIK A–Z: kariera menedżera, kariera zawodnika
// i kadry korzystają z tych samych modułów).
//  A. NOWY SEZON BEZ PRZYCISKU: kariera menedżera gra sezon 2026/27 dzień po dniu; po ostatniej kolejce kalendarz SAM przechodzi
//     przez przełom („Dalej”, „Do meczu”, przewijanie — trzy drogi, ten sam wynik), raport dnia i wiadomości: podsumowanie
//     sezonu, cel zarządu, umowy; kariera zawodnika — ta sama funkcja (engine/przelomSezonu).
//  B. DRYF ŚWIATA: w jednym procesie gra → nowy sezon → NOWA GRA z tym samym ziarnem = świat identyczny z czystym przebiegiem
//     (60+ dni, odcisk całego stanu co dzień). Pamięć modułów czyszczona przy nowej grze i wczytaniu (engine/resetModulow).
//  C. REGRESJE błędów łowcy i audytu 45 naprawionych w 1.14 (odmiana, jednostki pensji, gra wieloosobowa).
//   npx tsx scripts/latka114/tester.ts [--szybko]   (--szybko: przełom po 40 dniach zamiast pełnego sezonu)
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import type { StanGry } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien, doMeczu, przewin, DOMYSLNE_PRZEWIJANIE } from "../../src/engine/dzien";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika } from "../../src/engine/karieraZawodnika";
import { stanGryMurawy, zarejestrujStanMurawy } from "../../src/engine/murawa/hak";
import { zegarPoWczytaniu } from "../../src/engine/urodziny";
import { ileModulowZPamiecia, wyczyscPamiecModulow } from "../../src/engine/resetModulow";
import { PROFIL_KLUCZE } from "../../src/engine/hotseat/stan";
import { bierOsoby } from "../../src/engine/odmiana";
import { przygotujZTekstu } from "../../src/ui/zapis";

const SZYBKO = process.argv.includes("--szybko");
const GRA = path.resolve(__dirname, "../..");
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } return w; };
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const hasz = (x: unknown) => createHash("sha1").update(JSON.stringify(x)).digest("hex").slice(0, 12);
const kopia = (s: StanGry) => JSON.parse(JSON.stringify(s)) as StanGry;
const czytaj = (f: string) => fs.readFileSync(path.join(GRA, f), "utf8");
const t0 = performance.now(); const czas = () => `${Math.round((performance.now() - t0) / 1000)} s`;
const sc = (id: string) => SCIEZKI.find((x) => x.id === id)!;

function swiat(ziarno: number): StanGry {
  ustawZiarno(ziarno);
  const s = cisza(() => nowaGra("Tester 1.14", sc("krakow-i")));
  const l = s.ligi.find((x) => x.poziom === 3) ?? s.ligi[0];
  cisza(() => rozpocznijKariere(s, l.kluby[2] ?? l.kluby[0]));
  s.taktyka.auto = true;
  return s;
}
const DNI = 60;
/** Odcisk stanu po każdym z DNI dni czystego świata z ziarnem 1140. */
function przebieg(): string[] { const s = swiat(1140); const h = [hasz(s)]; for (let d = 0; d < DNI; d++) { cisza(() => dalejDzien(s)); h.push(hasz(s)); } return h; }

// ═══ B (część 1): czysty przebieg — pierwszy w procesie ═══
console.log(`B. Dryf świata — czysty przebieg ${DNI} dni (${czas()})`);
const wzor = przebieg();

// ═══ A. przełom sezonu w karierze menedżera ═══
console.log(`A. Nowy sezon bez przycisku — kariera menedżera (${SZYBKO ? "przełom po 40 dniach" : "pełny sezon 2026/27"}) (${czas()})`);
const sA = swiat(2027);
{
  let dni = 0;
  for (; dni < 420 && !sA.koniecSezonu; dni++) { cisza(() => dalejDzien(sA)); if (SZYBKO && dni >= 40) sA.koniecSezonu = true; }
  ok(sA.koniecSezonu === true, `sezon ${sA.sezon}/${(sA.sezon + 1) % 100} rozegrany do ostatniej kolejki (${dni} dni, ${czas()})`);
  const sez0 = sA.sezon;
  const przed = kopia(sA);
  // droga 1: „Dalej” (to samo robi skrót na pulpicie)
  ustawZiarno(55); const mecz = cisza(() => dalejDzien(sA));
  ok(!mecz && sA.sezon === sez0 + 1 && !sA.koniecSezonu && sA.ostatniPrzelom?.tryb === "menedzer" && sA.ostatniPrzelom.sezon === sez0, `„Dalej” po ostatniej kolejce → sezon ${sA.sezon}/${(sA.sezon + 1) % 100} bez klikania „Zakończ sezon”`);
  const r = sA.raportyDni?.[0];
  ok(/^Nowy sezon/.test(r?.tytul ?? "") && (r?.wpisy ?? []).some((w) => w.startsWith("📊 Sezon")) && (r?.wpisy ?? []).some((w) => w.startsWith("🎯 Zarząd")), `raport dnia przełomu: „${r?.tytul}” — podsumowanie sezonu i cel zarządu (${r?.wpisy.length ?? 0} wpisów)`);
  ok(sA.wiadomosci.slice(0, 60).some((w) => w.tekst.startsWith("📊 Sezon")) && sA.wiadomosci.slice(0, 60).some((w) => w.tekst.startsWith("🎯 Zarząd")), "podsumowanie i cel zarządu także w skrzynce (bez blokowania kalendarza)");
  ok(sA.fetaPoPrzelomie === sez0, "pulpit dostaje znak do fety sezonu (awans / mistrzostwo / puchar) także po przełomie z kalendarza");
  ok(sA.historia.some((h) => h.sezon === sez0), `historia sezonu ${sez0}/${(sez0 + 1) % 100} zapisana (${sA.historia.find((h) => h.sezon === sez0)?.miejsce ?? "?"}. miejsce)`);
  const k1 = cisza(() => { let n = 0; for (; n < 5; n++) dalejDzien(sA); return n; });
  ok(k1 === 5 && sA.sezon === sez0 + 1, "kalendarz toczy się dalej w nowym sezonie (5 dni po przełomie)");
  // droga 2: przewijanie; droga 3: „Do meczu” — ten sam przełom (ten sam stan wyjściowy, ziarno i pamięć modułów jak po
  // wczytaniu zapisu → te same ligi)
  const p2 = kopia(przed); wyczyscPamiecModulow(); zegarPoWczytaniu(p2); ustawZiarno(55); const w2 = cisza(() => przewin(p2, { ...DOMYSLNE_PRZEWIJANIE, dni: 14 }));
  ok(p2.sezon === sez0 + 1 && /Nowy sezon/.test(w2.powod ?? ""), `przewijanie przechodzi przez przełom i staje z komunikatem („${(w2.powod ?? "").slice(0, 70)}…”)`);
  const p3 = kopia(przed); wyczyscPamiecModulow(); zegarPoWczytaniu(p3); ustawZiarno(55); cisza(() => doMeczu(p3));
  ok(p3.sezon === sez0 + 1, `„Do meczu” po ostatniej kolejce zaczyna od przełomu (sezon ${p3.sezon}/${(p3.sezon + 1) % 100})`);
  const ligi = (s: StanGry) => hasz(s.ligi.map((l) => [l.nazwa, [...l.kluby].sort()]));
  const p1 = kopia(przed); wyczyscPamiecModulow(); zegarPoWczytaniu(p1); ustawZiarno(55); cisza(() => dalejDzien(p1));
  ok(ligi(p1) === ligi(p2) && ligi(p1) === ligi(p3), `trzy drogi kalendarza → ten sam przełom (te same ligi 2027/28)${ligi(p1) === ligi(p2) ? "" : " — przewijanie inne"}${ligi(p1) === ligi(p3) ? "" : " — „Do meczu” inne"}`);
}

// ═══ A (kariera zawodnika): ta sama funkcja przełomu ═══
{
  ustawZiarno(1141); let zs = swiatDlaKreatora("krakow-i"); const kl = klubyStartowe(zs, "amator")[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Szymon", nazwisko: "Sezonowy", dataUr: `03.03.${zs.sezon - 21}`, pozS: "SP", noga: "prawa", wzrost: 179, start: "amator", klubId: kl.klubId }));
  zs.koniecSezonu = true; const sez0 = zs.sezon;
  const r = cisza(() => dalejDzienZawodnika(zs));
  ok(r.typ === "nowySezon" && zs.sezon === sez0 + 1 && zs.ostatniPrzelom?.tryb === "zawodnik", "kariera zawodnika: przełom tą samą funkcją (przelomSezonuWspolny, tryb zawodnik)");
  ok(!/\bnowySezon\(/.test(czytaj("src/engine/karieraZawodnika/dzien.ts") + czytaj("src/engine/karieraZawodnika/koniec.ts") + czytaj("src/ui/Pulpit.tsx")), "ani kariera zawodnika, ani pulpit menedżera nie wołają nowySezon bezpośrednio");
}

// ═══ B (część 2): nowa gra po nowym sezonie w tym samym procesie ═══
console.log(`B. Dryf świata — nowa gra po nowym sezonie w tym samym procesie (${czas()})`);
{
  for (let d = 0; d < 3; d++) cisza(() => dalejDzien(sA)); // gra trwa w nowym sezonie (sA z części A)
  zarejestrujStanMurawy(sA);
  const drugi = przebieg();
  const i = wzor.findIndex((h, k) => h !== drugi[k]);
  ok(i < 0, i < 0 ? `nowa gra z tym samym ziarnem = ten sam świat co czysty przebieg (${DNI} dni, odcisk całego stanu co dzień)` : `dryf świata od dnia ${i} po nowym sezonie w tym samym procesie`);
  cisza(() => nowaGra("Tester 1.14", sc("krakow-i")));
  ok(stanGryMurawy() === null, "nowa gra nie widzi murawy poprzedniej gry (generator boisk)");
  zarejestrujStanMurawy(sA); cisza(() => przygotujZTekstu(JSON.stringify(swiat(1142))));
  ok(stanGryMurawy() !== sA, "wczytanie zapisu czyści pamięć modułów tak samo jak nowa gra");
  ok(ileModulowZPamiecia() >= 10, `moduły z pamięcią zarejestrowane do czyszczenia: ${ileModulowZPamiecia()}`);
}

// ═══ C. regresje ═══
console.log(`C. Regresje błędów łowcy i audytu 45 (${czas()})`);
{
  ok(/odm\(-c\.seria, "mecz", "mecze", "meczów"\)/.test(czytaj("src/engine/trudnosc/smaczki.ts")) && !/\$\{-c\.seria\} mecze bez punktu/.test(czytaj("src/engine/trudnosc/smaczki.ts")), "łowca (IV liga): „5 meczów bez punktu”, nie „5 mecze”");
  ok(bierOsoby({ imie: "Krzysztof", nazwisko: "Kalinowski" }) === "Krzysztofa Kalinowskiego" && [czytaj("src/engine/sezon.ts"), czytaj("src/engine/rynekGracza.ts")].every((t) => /za \$\{bierOsoby\(z\)\} wygasła/.test(t)), "audyt 45 pkt 10: „Oferta … za Krzysztofa Kalinowskiego wygasła” (biernik)");
  ok(/zlMies\(s, p\.pensja\)/.test(czytaj("src/ui/klubyUefa/PropozycjeZagr.tsx")), "audyt 45 pkt 19: pensja w propozycjach z zagranicy z jednostką (zł/mies. od punktu 43, jak w negocjacjach)");
  const pk = PROFIL_KLUCZE as readonly string[];
  ok(["ksiega", "uefaKoszty", "fetaPoPrzelomie"].every((k) => pk.includes(k)), "audyt 45 pkt 40: gra wieloosobowa — księga finansów, koszty kadry UEFA i feta sezonu osobno dla każdego menedżera");
  ok(!pk.includes("ostatniPrzelom"), "przełom sezonu jest wspólny dla świata (nie w profilu menedżera)");
  { const w = czytaj("src/ui/zawodnik/KarieraZawodnika.tsx").split("\n").find((l) => l.includes("ur.\u00A0${p.dataUr}")) ?? "";
    ok(/numberOfLines=\{2\}/.test(w), "profil kariery zawodnika: data urodzenia zawija się do drugiego wiersza (nie „ur. 1…” na 390 px)"); }
  ok(/\$\{OKNO_PRZYM\[mies\]\} okno FIFA kobiet/.test(czytaj("src/engine/pilkaKobieca/dzien.ts")), "piłka kobieca: każde okno FIFA ma własną wiadomość (miesiąc i sezon), bez pięciu identycznych w sezonie");
}

console.log(`\n${bledy.length ? `✗ BŁĘDÓW: ${bledy.length}` : "✓ Łatka 1.14: wszystko w porządku"} (${czas()})`);
process.exit(bledy.length ? 1 : 0);
