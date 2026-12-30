// Audyt LICENCJI SZTABU (2.1.20, zadanie d): wymogi licencyjne etatów sztabu wg szczebla i konsekwencje braku.
// Opis wymogów, źródeł i luk: src/engine/licencjeSztabu.README.md. Silnik: sztab.ts (wymogiLicencyjne, brakiLicencyjne,
// karaLicencyjnaSztabu — wołane z realia.ts w 3. kolejce), licencje.ts (pierwszy trener), generatorSztabu/obsada.ts (personel).
//   npx tsx scripts/audyt-szkolenia/licencjeSztabu.ts
// Kontrole (✓/✗):
//  W1 wymogi monotoniczne wg szczebla: wyższa liga wymaga od każdej roli co najmniej tyle, co niższa (etaty sztabu
//     i licencja pierwszego trenera); każda wymagana rola jest etatem obsadzanym na danym szczeblu (roleDlaPoziomu).
//  W2 opis wymogu zgodny z kwalifikacją na minimalnym poziomie (UEFA A, UEFA GK A, PWZFz).
//  W3 UI i wiadomości pokazują wymóg: ekran Sztab (karta „Kryteria personalne licencji”, wiersz roli, ostrzeżenie przy
//     zwolnieniu), wiadomość Komisji wymienia brakującą funkcję.
//  W4 brak wymaganego specjalisty (usunięty etat / poziom poniżej minimum) → kara w 3. kolejce (symulacja dalejDzien).
//  W5 spełniony wymóg → brak kary (ta sama symulacja bez zmian w sztabie).
//  W6 termin: wakat powstały PO kontroli (4. kolejka) — wiadomość od razu, kara po 60 dniach (UEFA CL&FS 2025 art. 58.01), potem co
//     4 tygodnie; zatrudnienie kasuje licznik; dyrektor sportowy obsadza przed terminem (bez kary).
//  W7 dyrektor sportowy (kadrySam = false): przełom sezonu naprawia za niskie kwalifikacje (komentarz sztab.ts:269–270).
//  W8 kluby AI: spełniają wymogi swojego szczebla na starcie świata.
//  W9 kluby AI po rotacji (wygasła umowa, sztabNowySezon) i po przełomie sezonu (awanse) nadal spełniają wymogi.
// ✗ oznacza lukę w silniku (opis w README).
import { readFileSync } from "fs";
import { join } from "path";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { wymaganaLicencja } from "../../src/engine/licencje";
import {
  brakiLicencyjne, kwalifikacjaSztabu, NAZWA_ROLI, nowyPracownik, obsadzSztabKlubu, roleDlaPoziomu, sztabNowySezon, wymogiLicencyjne,
} from "../../src/engine/sztab";
import type { Klub, RolaSztabu, StanGry } from "../../src/engine/types";

console.warn = () => {}; const log = console.log; console.log = () => {};
const wyn: boolean[] = [];
const ok = (k: string, w: boolean, opis: string) => { wyn.push(w); log(`${w ? "✓" : "✗"} ${k}: ${opis}`); };
const R: Record<string, number> = { C: 0, B: 1, A: 2, PRO: 3 };
const ROLE: RolaSztabu[] = ["asystent", "bramkarzy", "fizjo", "kondycja", "analityk", "skaut"];
const minDla = (poziom: number, rola: RolaSztabu) => wymogiLicencyjne(poziom).find((w) => w.rola === rola)?.minPoziom ?? 0;
const zl = (x: number) => `${x.toLocaleString("pl")} zł`;
const SCIEZKA = SCIEZKI.find((x) => x.id === "krakow-i")!;

// ——— W1: monotoniczność wymogów ———
ustawZiarno(2026);
const s0: StanGry = nowaGra("Audyt licencji sztabu", SCIEZKA);
{
  log("  wymogi etatów (min. poziom ★): " + s0.ligi.map((l, i) => `${i + 1}. ${l.nazwa}: ${wymogiLicencyjne(i + 1).map((w) => `${w.rola} ${w.minPoziom}`).join(", ") || "—"}`).join(" | "));
  const zle: string[] = [];
  for (let p = 1; p < 9; p++) for (const r of ROLE) if (minDla(p, r) < minDla(p + 1, r)) zle.push(`${r}: szczebel ${p} (${minDla(p, r)}) < ${p + 1} (${minDla(p + 1, r)})`);
  const trener = s0.ligi.map((l, i) => wymaganaLicencja(i + 1, l.nazwa, s0.sciezka));
  trener.forEach((w, i) => { if (i && R[w] > R[trener[i - 1]]) zle.push(`trener: ${s0.ligi[i].nazwa} ${w} > ${s0.ligi[i - 1].nazwa} ${trener[i - 1]}`); });
  const pozaEtatem: string[] = [];
  for (let p = 1; p <= 9; p++) for (const w of wymogiLicencyjne(p)) if (!roleDlaPoziomu(p).includes(w.rola)) pozaEtatem.push(`${p}:${w.rola}`);
  log("  licencja pierwszego trenera: " + s0.ligi.map((l, i) => `${l.nazwa} ${trener[i]}`).join(" | "));
  ok("W1 wymogi monotoniczne wg szczebla", !zle.length && !pozaEtatem.length,
    `${zle.join("; ") || "etaty i trener: wyższa liga ≥ niższa"}; wymagane role poza etatami szczebla: ${pozaEtatem.join(", ") || "brak"}`);
}

// ——— W2: opis wymogu ↔ kwalifikacja na minimalnym poziomie ———
{
  const zle: string[] = [];
  const wzor: Partial<Record<RolaSztabu, RegExp>> = { asystent: /^UEFA A$/, bramkarzy: /^UEFA GK A$/, fizjo: /fizjoterapii|masażysta|technik/ };
  for (let p = 1; p <= 4; p++) for (const w of wymogiLicencyjne(p)) {
    const kw = kwalifikacjaSztabu({ rola: w.rola, poziom: w.minPoziom } as never);
    if (wzor[w.rola] && !wzor[w.rola]!.test(kw)) zle.push(`${p}:${w.rola} „${kw}”`);
    if (w.rola === "asystent" && !/UEFA A/.test(w.opis)) zle.push(`${p}: opis asystenta „${w.opis}”`);
    if (w.rola === "bramkarzy" && !/GK A/.test(w.opis)) zle.push(`${p}: opis tr. bramkarzy „${w.opis}”`);
  }
  ok("W2 opis wymogu = kwalifikacja minimalna", !zle.length, zle.join("; ") || "asystent ★4 = UEFA A, tr. bramkarzy ★4 = UEFA GK A, fizjo ★3 = mgr fizjoterapii (PWZFz), ★2 = technik, ★1 = masażysta");
}

// ——— W3: UI i wiadomości pokazują wymóg ———
{
  const ui = readFileSync(join(__dirname, "../../src/ui/Sztab.tsx"), "utf8");
  const karta = /Kryteria personalne licencji/.test(ui) && /wymogiLicencyjne\(klub\.poziom\)/.test(ui) && /brakiLicencyjne\(s\)/.test(ui);
  const wiersz = /Wymóg licencyjny: \{w\.opis\}/.test(ui);
  const zwolnij = /wymagana w licencji PZPN/.test(ui);
  const silnik = readFileSync(join(__dirname, "../../src/engine/sztab.ts"), "utf8");
  const wiad = /braki w kryteriach personalnych \(\$\{braki\.map\(\(b\) => b\.opis\)/.test(silnik);
  const ostrzezenie = /Braki na starcie sezonu/.test(ui);
  ok("W3 UI/wiadomości pokazują wymóg", karta && wiersz && zwolnij && wiad,
    `karta szczebla ${karta ? "tak" : "NIE"}, wiersz roli ${wiersz ? "tak" : "NIE"}, ostrzeżenie przy zwolnieniu ${zwolnij ? "tak" : "NIE"}, wiadomość Komisji z opisem braku ${wiad ? "tak" : "NIE"}` +
    `${ostrzezenie ? "; UWAGA: karta mówi „braki na starcie sezonu”, a kontrola jest w 3. kolejce" : ""}`);
}

// ——— symulacja: klub gracza, przewijanie dalejDzien ———
type Zdarzenie = { dzien: number; sezon: number; kolejka: number; tekst: string };
/** Świeża gra z klubem gracza na szczeblu `p` (pierwszy klub alfabetycznie). */
function gra(p: number, kadrySam = true): StanGry {
  ustawZiarno(2026);
  const s = nowaGra("Audyt licencji sztabu", SCIEZKA);
  rozpocznijKariere(s, [...s.ligi[p - 1].kluby].sort()[0]);
  s.kadrySam = kadrySam;
  return s;
}
/** Przewija dni aż `stop` (max `limit` dni); zbiera wiadomości o licencji sztabu i spadki kasy w dniu ich pojawienia się. */
function przewin(s: StanGry, stop: (s: StanGry) => boolean, limit = 500): { dni: number; zd: Zdarzenie[] } {
  const widziane = new Set(s.wiadomosci.map((w) => `${w.sezon}|${w.kolejka}|${w.tekst}`));
  const zd: Zdarzenie[] = []; let dni = 0;
  while (!stop(s) && dni < limit) {
    dalejDzien(s); dni++;
    for (const w of s.wiadomosci) {
      const kl = `${w.sezon}|${w.kolejka}|${w.tekst}`; if (widziane.has(kl)) continue; widziane.add(kl);
      if (/kryteriach personalnych|Komisja ds\. Licencji|Wymóg licencyjny|Dyrektor sportowy obsadził|wakaty sztabu/.test(w.tekst)) zd.push({ dzien: dni, sezon: w.sezon, kolejka: w.kolejka, tekst: w.tekst });
    }
  }
  return { dni, zd };
}
const karaZ = (t: string) => Number((/kara ([\d\s  ]+) zł/.exec(t)?.[1] ?? "0").replace(/\D/g, ""));
const kontrolaSztabu = (z: Zdarzenie[]) => z.filter((x) => /braki w kryteriach personalnych/.test(x.tekst));
const pokaz = (z?: Zdarzenie) => z ? `dzień ${z.dzien}, kolejka ${z.kolejka}: „${z.tekst.slice(0, 150)}”` : "(brak)";

// W4 + W5: trzy szczeble, usunięty etat albo poziom poniżej minimum
{
  const przypadki: { p: number; rola: RolaSztabu; tryb: "usun" | "obniz" }[] = [
    { p: 1, rola: "bramkarzy", tryb: "usun" }, { p: 2, rola: "asystent", tryb: "usun" }, { p: 2, rola: "asystent", tryb: "obniz" },
    { p: 3, rola: "fizjo", tryb: "obniz" }, { p: 4, rola: "fizjo", tryb: "usun" },
  ];
  const wyniki: string[] = []; let dobrze = true;
  for (const c of przypadki) {
    const s = gra(c.p); const k = s.kluby[s.mojKlub];
    const przed = brakiLicencyjne(s).length;
    if (c.tryb === "usun") delete k.sztab![c.rola];
    else { const p = nowyPracownik(s, c.rola, k.poziom, { poziom: minDla(c.p, c.rola) - 1 }); p.kraj = "Polska"; k.sztab![c.rola] = p; }
    const brak = brakiLicencyjne(s).map((b) => b.opis);
    const { dni, zd } = przewin(s, (x) => !x.okres && x.kolejka >= 4);
    const kon = kontrolaSztabu(zd)[0];
    const obecny = k.sztab?.[c.rola]?.poziom ?? 0;
    const w = !przed && brak.length === 1 && !!kon && karaZ(kon.tekst) > 0 && kon.kolejka === 3;
    dobrze &&= w;
    wyniki.push(`${s.ligi[c.p - 1].nazwa}, ${NAZWA_ROLI[c.rola]} ${c.tryb === "usun" ? "usunięty" : `obniżony do ★${minDla(c.p, c.rola) - 1}`} (w 3. kolejce ★${obecny}) → ${dni} dni, ${kon ? `kara ${zl(karaZ(kon.tekst))} — ${pokaz(kon)}` : "BEZ KONSEKWENCJI"}`);
  }
  for (const x of wyniki) log("  " + x);
  ok("W4 brak specjalisty → kara w 3. kolejce", dobrze, `${przypadki.length} przypadków (Ekstraklasa, I liga ×2, II liga, III liga)`);
}
{
  const wyniki: string[] = []; let dobrze = true;
  for (const p of [1, 2, 3, 4, 5]) {
    const s = gra(p);
    const b0 = brakiLicencyjne(s);
    const { zd } = przewin(s, (x) => !x.okres && x.kolejka >= 4);
    const kon = kontrolaSztabu(zd);
    dobrze &&= !b0.length && !kon.length;
    wyniki.push(`${s.ligi[p - 1].nazwa}: braki ${b0.length}, kary ${kon.length}`);
  }
  ok("W5 wymóg spełniony → brak kary", dobrze, wyniki.join("; "));
}

// W6: wakat po kontroli — termin 60 dni (UEFA CL&FS 2025 art. 58.01; sztab.ts dzienWakatowSztabu), I liga
//  (a) gracz sam prowadzi kadry: wiadomość od razu, kara dopiero po terminie, powtórna po 4 tygodniach, zatrudnienie kasuje licznik;
//  (b) dyrektor sportowy (kadrySam = false): następca przed terminem, bez kary.
let poSezonie: StanGry | undefined;
{
  const wakatowa = (z: Zdarzenie[]) => z.filter((x) => /Komisja ds\. Licencji: .* brak od \d+ dni/.test(x.tekst));
  const termin = (z: Zdarzenie[]) => z.filter((x) => /Wymóg licencyjny: .* dni na uzupełnienie \(pełniący obowiązki: /.test(x.tekst));
  const s = gra(2, true); const k = s.kluby[s.mojKlub];
  przewin(s, (x) => !x.okres && x.kolejka >= 4);
  const sezon0 = s.sezon; delete k.sztab!.asystent;
  const dzien0 = s.licznikDni ?? 0;
  const a1 = przewin(s, (x) => (x.licznikDni ?? 0) >= dzien0 + 95, 120);
  const wiad0 = termin(a1.zd)[0]; const kary = wakatowa(a1.zd);
  const przedTerminem = kary.filter((x) => x.dzien <= 60).length;
  const k1 = kary[0], k2 = kary[1];
  log(`  (a) wakat I asystenta od 4. kolejki ${sezon0}/${(sezon0 + 1) % 100}: wiadomość ${pokaz(wiad0)}`);
  log(`      kary: ${kary.map((x) => `dzień ${x.dzien} (${zl(karaZ(x.tekst))})`).join(", ") || "brak"}; przed terminem ${przedTerminem}`);
  // zatrudnienie następcy z rynku → licznik skasowany, brak dalszych kar
  const p = nowyPracownik(s, "asystent", k.poziom, { poziom: 4 }); p.kraj = "Polska"; k.sztab!.asystent = p;
  const a2 = przewin(s, (x) => (x.licznikDni ?? 0) >= dzien0 + 95 + 70, 80);
  const poZatrudnieniu = wakatowa(a2.zd).length; const licznik = s.wakatySztabu?.role.asystent;
  log(`      po zatrudnieniu ★4 (dzień 95): kar w 70 dni ${poZatrudnieniu}, licznik ${licznik ? "AKTYWNY" : "skasowany"}`);
  const wA = !!wiad0 && wiad0.dzien <= 1 && !przedTerminem && !!k1 && k1.dzien > 60 && k1.dzien <= 62 && karaZ(k1.tekst) === 15000
    && !!k2 && k2.dzien - k1.dzien === 28 && !poZatrudnieniu && !licznik;
  // (b) dyrektor sportowy
  const d = gra(2, false); const kd = d.kluby[d.mojKlub];
  przewin(d, (x) => !x.okres && x.kolejka >= 4);
  delete kd.sztab!.asystent; const dd0 = d.licznikDni ?? 0;
  const b = przewin(d, (x) => (x.licznikDni ?? 0) >= dd0 + 90, 100);
  const dyr = b.zd.find((x) => /Dyrektor sportowy obsadził/.test(x.tekst)); const karyB = wakatowa(b.zd).length + kontrolaSztabu(b.zd).length;
  const po = kd.sztab?.asystent;
  log(`  (b) dyrektor sportowy: wiadomość o terminie ${termin(b.zd).length ? "tak" : "NIE"}; ${pokaz(dyr)}; asystent ★${po?.poziom ?? 0}; kar w 90 dni ${karyB}`);
  const wB = !!termin(b.zd).length && !!dyr && dyr.dzien < 60 && (po?.poziom ?? 0) >= minDla(kd.poziom, "asystent") && !karyB;
  ok("W6 termin 60 dni (UEFA art. 58) na wakat etatu w trakcie sezonu", wA && wB,
    `(a) wiadomość dzień ${wiad0?.dzien ?? "—"}, kary przed terminem ${przedTerminem}, pierwsza kara dzień ${k1?.dzien ?? "—"} (${k1 ? zl(karaZ(k1.tekst)) : "—"}), powtórna +${k1 && k2 ? k2.dzien - k1.dzien : "—"} dni, po zatrudnieniu ${poZatrudnieniu}; ` +
    `(b) dyrektor obsadził w dniu ${dyr?.dzien ?? "—"}, kar ${karyB}`);
  // dalej do 4. kolejki następnego sezonu (stan dla W9)
  przewin(s, (x) => x.sezon > sezon0 && !x.okres && x.kolejka >= 4, 600);
  poSezonie = s;
}

// W7: dyrektor sportowy na przełomie sezonu — za niskie kwalifikacje
{
  const s = gra(2, false); const k = s.kluby[s.mojKlub];
  przewin(s, (x) => !x.okres && x.kolejka >= 4);
  const sezon0 = s.sezon;
  const p = nowyPracownik(s, "asystent", k.poziom, { poziom: 2 }); p.kraj = "Polska"; p.kontraktDo = sezon0 + 3; k.sztab!.asystent = p;
  const r = przewin(s, (x) => x.sezon > sezon0 && !x.okres && x.kolejka >= 4, 600);
  const kon = kontrolaSztabu(r.zd).filter((x) => x.sezon > sezon0)[0];
  const po = k.sztab?.asystent; const dyr = r.zd.filter((x) => /Dyrektor sportowy/.test(x.tekst));
  log(`  dyrektor włączony, I asystent ★2 (UEFA C) z umową do ${sezon0 + 3}: po przełomie ★${po?.poziom ?? 0} (${po?.id === p.id ? "ta sama osoba" : "nowa osoba"}); wiadomości dyrektora ${dyr.length}; kontrola: ${pokaz(kon)}`);
  ok("W7 dyrektor naprawia za niskie kwalifikacje", (po?.poziom ?? 0) >= minDla(k.poziom, "asystent") && !kon,
    kon ? `NIE — kara ${zl(karaZ(kon.tekst))} za wybór dyrektora (sztab.ts:275 obsadza tylko puste etaty)` : "tak");
}

// ——— W8: kluby AI na starcie świata ———
{
  const braki: string[] = []; let n = 0;
  for (const k of Object.values(s0.kluby)) {
    const wym = wymogiLicencyjne(k.poziom); if (!wym.length) continue; n++;
    for (const w of wym) { const ob = k.sztab?.[w.rola]?.poziom ?? 0; if (ob < w.minPoziom) braki.push(`${k.nazwa} (${k.poziom}): ${w.rola} ★${ob}<${w.minPoziom}`); }
  }
  ok("W8 kluby AI spełniają wymogi na starcie", !braki.length, `${n} klubów z wymogami (szczeble 1–4); braki: ${braki.slice(0, 5).join("; ") || "brak"}`);
}

// ——— W9: kluby AI po rotacji i po przełomie sezonu ———
{
  // (a) rotacja po wygasłej umowie — mini-stan z jednym klubem AI Ekstraklasy, 400 prób
  const proby = 400; let ponizej = 0, rotacji = 0;
  const klubAI = { id: "ai", nazwa: "AI", poziom: 1, kasa: 0, zawodnicy: [], sztab: {} } as unknown as Klub;
  const mini = { kluby: { ai: klubAI, gracz: { id: "gracz", poziom: 1, sztab: {} } }, ligi: [{ kluby: ["ai", "gracz"], terminarz: Array.from({ length: 34 }, () => []) }] /* Ekstraklasa: 34 kolejki — limit budżetu sztabu AI liczy pensje na kolejkę */, mojKlub: "gracz", sezon: 2030, kolejka: 0, licznikId: 1, wiadomosci: [], sztabWolni: [], kadrySam: true } as unknown as StanGry;
  for (let i = 0; i < proby; i++) {
    obsadzSztabKlubu(mini, klubAI);
    const a = klubAI.sztab!.asystent!; a.kontraktTyp = "zawodowy"; a.kontraktDo = mini.sezon - 1; a.wiek = 40;
    sztabNowySezon(mini);
    const po = klubAI.sztab!.asystent!; if (po.id !== a.id) { rotacji++; if (po.poziom < 4) ponizej++; }
    mini.sztabWolni = [];
  }
  // (b) prawdziwy przełom sezonu (stan z W6): kluby AI wg NOWEGO szczebla
  const s = poSezonie!; const braki: string[] = []; let n = 0;
  for (const k of Object.values(s.kluby)) {
    if (k.id === s.mojKlub || k.pozaPiramida || k.pozaLiga || k.wycofany) continue; // poza symulowaną piramidą: bez kadr i sztabu (SIL-001)
    const wym = wymogiLicencyjne(k.poziom); if (!wym.length) continue; n++;
    for (const w of wym) { const ob = k.sztab?.[w.rola]?.poziom ?? 0; if (ob < w.minPoziom) braki.push(`${k.nazwa} (${k.poziom}): ${w.rola} ★${ob}<${w.minPoziom}`); }
  }
  log(`  (a) Ekstraklasa AI, wygasła umowa I asystenta ★4: rotacja ${rotacji}/${proby}, następca poniżej UEFA A: ${ponizej} (${rotacji ? Math.round((ponizej / rotacji) * 100) : 0}% rotacji)`);
  log(`  (b) po przełomie sezonu ${s.sezon}/${(s.sezon + 1) % 100}: ${n} klubów AI z wymogami, braków ${braki.length}: ${braki.slice(0, 6).join("; ")}`);
  ok("W9 kluby AI po rotacji i przełomie spełniają wymogi", !ponizej && !braki.length,
    `${ponizej ? `rotacja: ${ponizej} następców poniżej minimum` : "rotacja OK"}; po przełomie braków ${braki.length} (klubów AI nie dotyczy żadna kara)`);
}

log(`\n${wyn.filter(Boolean).length}/${wyn.length} ✓`);
process.exit(wyn.every(Boolean) ? 0 : 1);
