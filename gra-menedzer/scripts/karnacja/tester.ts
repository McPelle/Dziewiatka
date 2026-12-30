// Tester karnacji: przechodzi przez WSZYSTKICH ludzi świata gry (zawodnicy, juniorzy, trenerzy klubów, sztaby, sędziowie, personel,
// ludzie klubu, skauci, agenci, sponsorzy…) i raportuje rozkład karnacji wg narodowości — przed poprawką (dawny rozkład) i po.
// Błąd: Polak / Europejczyk z Europy Środkowo-Wschodniej z ciemną karnacją (indeks ≥ 4) bez pochodzenia z danych.
// Stabilność (#71): DNA się nie zmienia, wygląd tej samej osoby jest identyczny w kolejnych dniach; poza karnacją (i cechami
// od niej zależnymi) twarz po poprawce = twarz przed.
//   npx tsx scripts/karnacja/tester.ts [--dni 120] [--poziomy 1,4,8] [--szczegoly]
import "../testy-gry/srodowisko";
import { writeFileSync } from "node:fs";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { haszDna, kluczDna, type RolaOsoby } from "../../src/engine/dna";
import { indeksKarnacji, ustawKarnacjeDawna, udzialCiemnejKarnacji } from "../../src/engine/karnacja";
import { cechyRealne, parametryTwarzy, type OsobaTwarzy, type ParametryTwarzy } from "../../src/ui/three/twarzParametry";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const opc = (n: string, d: string) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const DNI = Number(opc("--dni", "60"));
const POZIOMY = opc("--poziomy", "1,4,8").split(",").map(Number);
const SZCZEGOLY = argv.includes("--szczegoly");
const JASNE = /^(Polska|Ukraina|Białoruś|Litwa|Łotwa|Estonia|Czechy|Słowacja|Węgry|Rosja|Słowenia|Mołdawia|Islandia)$/;
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };

let bledy = 0;
const blad = (t: string) => { bledy++; if (bledy <= 25) console.log("  ✗ " + t); };

interface Czlowiek { klucz: string; osoba: OsobaTwarzy; kraj: string; grupa: string; realny: boolean }

/** Wszyscy ludzie stanu gry: każdy obiekt z imieniem i nazwiskiem (przejście całego stanu) + trenerzy klubów i trener gracza. */
function ludzie(s: StanGry): Czlowiek[] {
  const out = new Map<string, Czlowiek>();
  const widziane = new Set<object>();
  const rolaZ = (sciezka: string, o: Record<string, unknown>): RolaOsoby => {
    if (sciezka.startsWith("zawodnicy")) return (o.pozycja === "BR" ? "bramkarz" : (o.wiek as number) < 19 ? "junior" : "zawodnik");
    if (/junior|akademi|talent/i.test(sciezka)) return "junior";
    if (/sedzi|dyscyplin/i.test(sciezka)) return "sedzia";
    if (/sztab|personel|murawa|zycieKlubu|skaut/i.test(sciezka)) return "sztab";
    if (/sponsor|prezes/i.test(sciezka)) return "prezes";
    if (/dziennik|media/i.test(sciezka)) return "dziennikarz";
    return "inna";
  };
  const dodaj = (o: Record<string, unknown>, sciezka: string) => {
    const imie = String(o.imie).trim(), nazwisko = String(o.nazwisko).trim();
    const rola = rolaZ(sciezka, o);
    const dna = typeof o.dna === "number" ? o.dna >>> 0 : haszDna(kluczDna(rola, String(o.id ?? `${imie} ${nazwisko}`)));
    const kraj = String(o.kraj ?? o.narodowosc ?? o.obywatelstwo ?? "Polska") || "Polska";
    const k = `${dna}|${imie} ${nazwisko}`;
    if (out.has(k)) return;
    out.set(k, { klucz: k, kraj, grupa: sciezka.split(".")[0], realny: !!o.realny, osoba: { dna, seed: `${imie} ${nazwisko}`, realna: !!o.realny, wiek: typeof o.wiek === "number" ? o.wiek : undefined, kraj, rola } });
  };
  const idz = (x: unknown, sciezka: string, gl: number) => {
    if (!x || typeof x !== "object" || gl > 7 || widziane.has(x as object)) return;
    widziane.add(x as object);
    if (Array.isArray(x)) { for (const e of x) idz(e, sciezka, gl + 1); return; }
    const o = x as Record<string, unknown>;
    if (typeof o.imie === "string" && typeof o.nazwisko === "string" && o.imie.trim() && o.nazwisko.trim()) dodaj(o, sciezka);
    for (const [kl, v] of Object.entries(o)) if (v && typeof v === "object") idz(v, gl === 0 ? kl : sciezka, gl + 1);
  };
  idz(s, "", 0);
  for (const kl of Object.values(s.kluby) as unknown as { trenerImie?: string; trenerNazwisko?: string; trenerKraj?: string; trenerDna?: number; poziom: number }[]) {
    if (!kl.trenerNazwisko) continue;
    const seed = `${kl.trenerImie ?? ""} ${kl.trenerNazwisko}`.trim(), kraj = kl.trenerKraj || "Polska";
    const dna = kl.trenerDna ?? haszDna(kluczDna("trener", seed));
    out.set(`${dna}|${seed}`, { klucz: `${dna}|${seed}`, kraj, grupa: "trenerzy", realny: kl.poziom <= 3, osoba: { dna, seed, realna: !!(kl as { trenerReal?: boolean }).trenerReal, kraj, rola: "trener", wiek: 48 } });
  }
  return [...out.values()];
}

const skora = (o: OsobaTwarzy) => indeksKarnacji(parametryTwarzy(o).skora);
const bezKarnacji = (p: ParametryTwarzy) => { const { skora: _s, wlosy: _w, oczy: _o, rumieniec: _r, piegi: _p, fryzura3d: _f, morfy, starzenie: _st, zmarszczki: _z, plamy: _pl, ...reszta } = p as ParametryTwarzy & Record<string, unknown>;
  const m = { ...morfy }; delete m.afryka; return JSON.stringify({ ...reszta, m }); };

function rozklad(lista: Czlowiek[], dawna: boolean): Map<string, number[]> {
  ustawKarnacjeDawna(dawna);
  const r = new Map<string, number[]>();
  for (const c of lista) { const t = r.get(c.kraj) ?? Array(8).fill(0); t[skora(c.osoba)]++; r.set(c.kraj, t); }
  ustawKarnacjeDawna(false);
  return r;
}
const fmt = (t: number[]) => { const n = t.reduce((a, b) => a + b, 0); return `n=${String(n).padStart(6)}  ` + t.map((x) => `${String(Math.round(x / n * 1000) / 10).padStart(5)}%`).join(" ") + `   ciemne(≥4): ${(t.slice(4).reduce((a, b) => a + b, 0) / n * 100).toFixed(2)}%`; };

const wszyscy = new Map<string, Czlowiek>();
for (const poz of POZIOMY) {
  ustawZiarno(500 + poz);
  const s = cisza(() => nowaGra("Tester karnacji"));
  const lg = s.ligi.find((l) => l.poziom === poz) ?? s.ligi[Math.min(s.ligi.length - 1, poz - 1)];
  cisza(() => rozpocznijKariere(s, lg.kluby[2]));
  const start = ludzie(s);
  const skoraStart = new Map(start.map((c) => [c.klucz, skora(c.osoba)]));
  // symulacja dni: ta sama osoba (DNA + imię i nazwisko) ma tę samą karnację każdego dnia; DNA się nie zmienia (#71)
  const dnaStart = new Map(Object.values(s.zawodnicy).map((z) => [z.id, z.dna]));
  const t0 = performance.now();
  for (let d = 0; d < DNI; d++) cisza(() => dalejDzien(s));
  const koniec = ludzie(s);
  let zmianDna = 0, zmianSkory = 0, wspolnych = 0;
  for (const z of Object.values(s.zawodnicy)) if (dnaStart.has(z.id) && dnaStart.get(z.id) != null && dnaStart.get(z.id) !== z.dna) zmianDna++;
  for (const c of koniec) { const a = skoraStart.get(c.klucz); if (a == null) continue; wspolnych++; if (a !== skora(c.osoba)) { zmianSkory++; console.log(`  · ${c.klucz}: ${a} → ${skora(c.osoba)}  ${JSON.stringify(c.osoba).slice(0, 260)}`); } }
  console.log(`\n── ${lg.nazwa} (poziom ${poz}): ludzi na starcie ${start.length}, po ${DNI} dniach ${koniec.length} (${((performance.now() - t0) / 1000).toFixed(0)} s); wspólnych ${wspolnych}, zmian karnacji ${zmianSkory}, zmian DNA zawodników ${zmianDna}`);
  if (zmianSkory) blad(`${lg.nazwa}: ${zmianSkory} osób zmieniło karnację między dniami`);
  if (zmianDna) blad(`${lg.nazwa}: ${zmianDna} zawodników zmieniło DNA między dniami`);
  for (const c of [...start, ...koniec]) wszyscy.set(c.klucz, c);
}

const lista = [...wszyscy.values()];
console.log(`\n═══ Wszyscy ludzie świata (${POZIOMY.length} światy): ${lista.length} osób, ${new Set(lista.map((c) => c.kraj)).size} narodowości ═══`);
const grupy = new Map<string, number>(); for (const c of lista) grupy.set(c.grupa, (grupy.get(c.grupa) ?? 0) + 1);
console.log("grupy: " + [...grupy].sort((a, b) => b[1] - a[1]).map(([g, n]) => `${g} ${n}`).join(", "));
const przed = rozklad(lista, true), po = rozklad(lista, false);
console.log("\nkarnacja 0 (bardzo jasna) … 7 (bardzo ciemna); PRZED → PO");
const kraje = [...po.entries()].sort((a, b) => b[1].reduce((x, y) => x + y, 0) - a[1].reduce((x, y) => x + y, 0));
for (const [kraj, t] of kraje.slice(0, SZCZEGOLY ? 999 : 30)) {
  console.log(`${kraj.padEnd(22)} PRZED ${fmt(przed.get(kraj)!)}`);
  console.log(`${"".padEnd(22)} PO    ${fmt(t)}   (udział ciemniejszych wg kraju: ${(udzialCiemnejKarnacji(kraj) * 100).toFixed(0)}%)`);
}

// błędy: jasne narodowości z ciemną karnacją bez pochodzenia z danych
let pl = 0, plCiemni = 0, plSniadzi = 0, plPoch = 0, plPrzedCiemni = 0;
ustawKarnacjeDawna(true); const dawne = new Map(lista.map((c) => [c.klucz, skora(c.osoba)])); ustawKarnacjeDawna(false);
for (const c of lista) {
  const sk = skora(c.osoba), poch = cechyRealne(c.osoba)?.pochodzenie?.length ?? 0;
  if (c.kraj === "Polska") { pl++; if (sk >= 4 && !poch) plCiemni++; if (sk === 3) plSniadzi++; if (poch) plPoch++; if ((dawne.get(c.klucz) ?? 0) >= 4) plPrzedCiemni++; }
  if (JASNE.test(c.kraj) && sk >= 4 && !poch) blad(`${c.osoba.seed} (${c.kraj}, ${c.grupa}): ciemna karnacja ${sk} bez pochodzenia w danych`);
}
console.log(`\nPolacy: ${pl}; ciemna karnacja (≥4) PRZED ${plPrzedCiemni} → PO ${plCiemni}; śniadzi (3): ${plSniadzi} (${(plSniadzi / Math.max(1, pl) * 100).toFixed(1)}%); z pochodzeniem z danych: ${plPoch}`);

// stabilność: poza karnacją (i tym, co od niej zależy: kolor włosów/oczu, rumieniec, piegi, rysy „afryka”) twarz bez zmian
// U osób z niezmienioną karnacją twarz musi być IDENTYCZNA; u skorygowanych — ten sam kształt twarzy (morfy tożsamości), a zmieniają
// się tylko cechy zależne od karnacji (kolor włosów i oczu, brwi, rumieniec, piegi, starzenie skóry, fryzura kręcona/prosta).
const KSZTALT = ["nos_dl", "nos_szer", "nos_garb", "szczeka", "broda_wysun", "broda_szer", "kosci_pol", "oczy_rozstaw", "usta_szer", "glowa_szer", "uszy_wiel", "brwi_luk"];
let rozne = 0, zmienione = 0, ksztalt = 0, maxD = 0;
for (const c of lista) {
  ustawKarnacjeDawna(true); const a = parametryTwarzy(c.osoba); ustawKarnacjeDawna(false); const b = parametryTwarzy(c.osoba);
  if (JSON.stringify(a.skora) !== JSON.stringify(b.skora)) {
    zmienione++;
    // starzenie skóry zależy od melaniny (generatorStarzenia) — drobne przesunięcia z wiekiem są dozwolone, zmiana rysów nie
    const d = Math.max(...KSZTALT.map((m) => Math.abs((a.morfy[m] ?? 0) - (b.morfy[m] ?? 0)))); maxD = Math.max(maxD, d);
    if (d > 0.1) { ksztalt++; if (ksztalt <= 3) console.log("  kształt:", c.osoba.seed, c.kraj, c.osoba.wiek, KSZTALT.filter((m) => Math.abs((a.morfy[m] ?? 0) - (b.morfy[m] ?? 0)) > 0.1).map((m) => `${m} ${(a.morfy[m] ?? 0).toFixed(2)}→${(b.morfy[m] ?? 0).toFixed(2)}`).join(", ")); }
  } else if (JSON.stringify(a) !== JSON.stringify(b)) { rozne++; if (rozne <= 3) console.log(`  zmiana twarzy bez zmiany karnacji: ${c.osoba.seed}`); }
}
void bezKarnacji;
console.log(`Karnację skorygowano u ${zmienione} z ${lista.length} osób (${(zmienione / lista.length * 100).toFixed(1)}%); zmieniony kształt twarzy u skorygowanych: ${ksztalt} (największe przesunięcie morfu z wiekiem skóry ${maxD.toFixed(3)}); zmiany u pozostałych: ${rozne}`);
if (rozne) blad(`${rozne} osób z niezmienioną karnacją ma inną twarz`);
if (ksztalt) blad(`${ksztalt} skorygowanych osób ma zmieniony kształt twarzy`);
// galeria studia grafiki: próbka skorygowanych osób (Polacy i inne kraje) → node scripts/studio-grafiki/portrety.mjs karnacja --osoby <plik> --przedpo
const GALERIA = opc("--galeria", "");
if (GALERIA) {
  ustawKarnacjeDawna(true); const dawneSk = new Map(lista.map((c) => [c.klucz, skora(c.osoba)])); ustawKarnacjeDawna(false);
  const zmien = lista.filter((c) => dawneSk.get(c.klucz) !== skora(c.osoba));
  const polacy = zmien.filter((c) => c.kraj === "Polska" && (dawneSk.get(c.klucz) ?? 0) >= 4).slice(0, 16);
  const inni = [...new Map(zmien.filter((c) => c.kraj !== "Polska").map((c) => [c.kraj, c])).values()].slice(0, 8);
  const ciemniOk = lista.filter((c) => /Nigeria|Senegal|Brazylia|Ghana/.test(c.kraj) && skora(c.osoba) >= 5).slice(0, 4); // kontrola: Afryka/Brazylia bez zmian
  const out = [...polacy, ...inni, ...ciemniOk].map((c) => ({ ...c.osoba, opis: `${c.kraj.slice(0, 10)} ${dawneSk.get(c.klucz)}→${skora(c.osoba)}` }));
  writeFileSync(GALERIA, JSON.stringify(out));
  console.log(`galeria: ${out.length} osób → ${GALERIA}`);
}
if (plCiemni) blad(`${plCiemni} Polaków z ciemną karnacją`);
console.log(bledy ? `\n✘ BŁĘDY: ${bledy}` : "\n✔ OK — 0 błędów");
process.exit(bledy ? 1 : 0);
