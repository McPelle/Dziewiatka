// Krok 2 kontroli zgodności zapisów: wczytuje zapis starej wersji w BIEŻĄCYM kodzie roboczym (src/ui/zapis.ts → migracje
// `przygotuj`) i gra nim 30 dni (bot decyzji z scripts/testy-gry + dalejDzien), sprawdzając inwarianty testów gry.
//   npx tsx scripts/zgodnosc-zapisow/nowy.ts <zapis.json> [--dni 30] [--ziarno 2026]
// Obok zapisu musi leżeć <zapis>.meta.json ze stary.ts. Wynik: linia „@@{json}” na stdout (czyta uruchom.ts).
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native/AsyncStorage)
import fs from "node:fs";
import { performance } from "node:perf_hooks";
import { zapisZTekstu } from "../../src/ui/zapis";
import { dalejDzien, dataBiezaca } from "../../src/engine/dzien";
import { nowySezon } from "../../src/engine/sezon";
import type { StanGry } from "../../src/engine/types";
import { INWARIANTY, migawka, type Migawka, type Moment } from "../testy-gry/inwarianty";
import { Bot } from "../testy-gry/bot";

const argv = process.argv.slice(2);
const plik = argv[0];
const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const DNI = Number(opt("dni", "30"));
const ZIARNO = Number(opt("ziarno", "2026")) >>> 0;

type Waga = "blad" | "ostrzezenie";
interface Uwaga { waga: Waga; rodzaj: string; opis: string; ile: number }
const uwagi = new Map<string, Uwaga>();
const dodaj = (waga: Waga, rodzaj: string, opis: string) => {
  const k = `${rodzaj}|${opis}`; const u = uwagi.get(k); if (u) { u.ile++; return; }
  if ([...uwagi.values()].filter((x) => x.rodzaj === rodzaj).length >= 15) return;
  uwagi.set(k, { waga, rodzaj, opis: opis.slice(0, 400), ile: 1 });
};
const ZLY_TEKST = /\bundefined\b|\bNaN\b|\[object Object\]|\bnull zł|Infinity/;
const data = (s: StanGry) => { try { return dataBiezaca(s).toISOString().slice(0, 10); } catch { return "?"; } };
const mojeMecze = (s: StanGry) => { const k = s.kluby[s.mojKlub]; const l = k ? s.ligi[k.poziom - 1] : undefined; return (l?.wyniki ?? []).flat().filter((w) => w && (w.dom === s.mojKlub || w.gosc === s.mojKlub)).length; };

function main() {
  const meta = JSON.parse(fs.readFileSync(plik.replace(/\.json$/, ".meta.json"), "utf8"));
  const tekst = fs.readFileSync(plik, "utf8");
  const konsola: string[] = [];
  const stare = { warn: console.warn, error: console.error, log: console.log };
  console.warn = (...a: unknown[]) => { konsola.push("warn: " + a.map((x) => (x instanceof Error ? x.message : String(x))).join(" ").slice(0, 400)); };
  console.error = (...a: unknown[]) => { konsola.push("error: " + a.map((x) => (x instanceof Error ? x.message : String(x))).join(" ").slice(0, 400)); };
  console.log = (...a: unknown[]) => process.stderr.write(a.join(" ") + "\n");
  const wynik: Record<string, unknown> = { id: meta.id, szczebel: meta.szczebel, klub: meta.klub, liga: meta.liga, stary: { sezon: meta.sezon, kolejka: meta.kolejka, dzien: meta.dzien, koniecSezonu: meta.koniecSezonu, rozmiarKB: meta.rozmiarKB } };
  const pamiec: Record<string, Record<string, unknown>> = {};
  let s: StanGry = null as unknown as StanGry;
  let start = { rozmiary: [] as number[] };
  const sprawdz = (moment: Moment, przed?: Migawka) => {
    for (const inw of INWARIANTY) {
      if (!inw.kiedy.includes(moment)) continue;
      let w: string[];
      try { w = inw.sprawdz({ s, przed, start, pamiec: (pamiec[inw.id] ??= {}), tryb: "kariera" }); }
      catch (e) { dodaj("blad", `inwariant:${inw.id}`, `kontrola rzuciła wyjątek (${moment}): ${(e as Error).message}`); continue; }
      for (const o of w) { const ostr = o.startsWith("[ostrzeżenie] "); dodaj(ostr ? "ostrzezenie" : inw.waga, `${inw.id}@${moment}`, ostr ? o.slice(14) : o); }
    }
  };
  const migracje = () => { for (const k of konsola.splice(0)) dodaj(/Migracja zapisu/.test(k) ? "blad" : "ostrzezenie", /Migracja zapisu/.test(k) ? "migracja" : "konsola", k); };

  // ——— 1. wczytanie (migracje src/ui/zapis.ts) ———
  const przedM = meta.migawka as Migawka & { kluby: string[] };
  const przed: Migawka = { ...przedM, kluby: new Set(przedM.kluby) } as Migawka;
  const t0 = performance.now();
  try { s = zapisZTekstu(tekst); }
  catch (e) { dodaj("blad", "wczytanie", `zapis starej wersji się nie wczytuje: ${(e as Error).message}`); migracje(); return koniec(wynik, stare); }
  wynik.wczytanieMs = Math.round(performance.now() - t0);
  { // które pola stanu dołożyły / usunęły migracje (podgląd dla autora łatki)
    const surowy = Object.keys(JSON.parse(tekst) as object), poKl = Object.keys(s);
    wynik.poleDodaneMigracja = poKl.filter((k) => !surowy.includes(k));
    const usuniete = surowy.filter((k) => !poKl.includes(k));
    if (usuniete.length) dodaj("ostrzezenie", "pola", `migracje usunęły pola stanu: ${usuniete.join(", ")}`);
  }
  migracje();
  start = { rozmiary: [...(s.rozmiaryStart ?? s.ligi.map((l) => l.kluby.length))] };
  sprawdz("wczytanie", przed);
  // tożsamość kariery (to, co gracz widzi w menu „Wczytaj grę”)
  const k0 = s.kluby[s.mojKlub];
  if (!k0) dodaj("blad", "tozsamosc", `po wczytaniu brak klubu gracza ${meta.klubId}`);
  else {
    if (k0.nazwa !== meta.klub) dodaj("ostrzezenie", "tozsamosc", `nazwa klubu: „${meta.klub}” → „${k0.nazwa}” (migracja nazw klubów — sprawdź, czy zamierzona)`);
    if (s.ligi[k0.poziom - 1]?.nazwa !== meta.liga) dodaj("ostrzezenie", "tozsamosc", `liga: „${meta.liga}” → „${s.ligi[k0.poziom - 1]?.nazwa}”`);
    if (k0.zawodnicy.length !== meta.kadra) dodaj("blad", "tozsamosc", `kadra: ${meta.kadra} → ${k0.zawodnicy.length} zawodników`);
  }
  if (s.trener !== meta.trener) dodaj("blad", "tozsamosc", `trener: ${meta.trener} → ${s.trener}`);
  if ((s.historia?.length ?? 0) < meta.historia) dodaj("blad", "tozsamosc", `historia sezonów: ${meta.historia} → ${s.historia?.length ?? 0}`);
  if ((s.wiadomosci?.length ?? 0) < Math.min(meta.wiadomosci, 50)) dodaj("ostrzezenie", "tozsamosc", `skrzynka: ${meta.wiadomosci} → ${s.wiadomosci?.length ?? 0} wiadomości`);
  if (mojeMecze(s) !== meta.mojeMecze) dodaj("blad", "tozsamosc", `rozegrane mecze ligowe klubu: ${meta.mojeMecze} → ${mojeMecze(s)}`);
  wynik.poWczytaniu = { data: data(s), sezon: s.sezon, kolejka: s.kolejka, kasa: Math.round(s.kluby[s.mojKlub]?.kasa ?? NaN), rozmiarKB: Math.round(JSON.stringify(s).length / 1024) };

  // ——— 2. przejście sezonu na nowym kodzie (zapis zrobiony na końcu sezonu) ———
  ustawZiarno(ZIARNO ^ 0x9e3779b9);
  const bot = new Bot(ZIARNO ^ 0x9e3779b9);
  const bledyBota = () => { for (const b of bot.bledy.splice(0)) dodaj("blad", `wyjatek:${b.akcja}`, b.komunikat); };
  if (s.koniecSezonu) {
    try { bot.koniecSezonu(s); bledyBota(); const pm = migawka(s); nowySezon(s); sprawdz("przejscie", pm); wynik.przejscieSezonu = `sezon ${pm.sezon} → ${s.sezon}`; }
    catch (e) { dodaj("blad", "wyjatek:nowySezon", `${(e as Error).message} @ ${(e as Error).stack?.split("\n")[1]?.trim()}`); }
    migracje();
  }
  // ——— 3. 30 dni gry ———
  const ld0 = s.licznikDni ?? 0, mecze0 = mojeMecze(s), d0 = data(s), wiad0 = s.wiadomosci?.[0];
  const czasy: number[] = [];
  let dni = 0, wyjatki = 0, przejscia = 0, rozegrane = 0, baza = mecze0; // [rozgrywki] mecze sumowane przez przejścia sezonu w pętli
  for (; dni < DNI; dni++) {
    if (s.koniecSezonu) {
      try { rozegrane += mojeMecze(s) - baza; bot.koniecSezonu(s); const pm = migawka(s); nowySezon(s); sprawdz("przejscie", pm); przejscia++; baza = mojeMecze(s); } catch (e) { dodaj("blad", "wyjatek:nowySezon", (e as Error).message); break; }
    }
    bot.dzien(s); bledyBota();
    const t = performance.now();
    try { dalejDzien(s); }
    catch (e) { wyjatki++; dodaj("blad", "wyjatek:dalejDzien", `${(e as Error).message} @ ${(e as Error).stack?.split("\n").slice(1, 3).map((x) => x.trim()).join(" ← ")}`); if (wyjatki > 10) break; s.dzien = Math.min(6, (s.dzien ?? 0) + 1); }
    czasy.push(performance.now() - t);
    sprawdz("dzien");
    if (dni % 7 === 6) sprawdz("tydzien");
    migracje();
  }
  sprawdz("tydzien");
  // nowe wiadomości bez „undefined/NaN”
  for (const w of s.wiadomosci ?? []) { if (w === wiad0) break; if (ZLY_TEKST.test(w.tekst)) dodaj("blad", "tekst", w.tekst.slice(0, 200)); }
  const ld1 = s.licznikDni ?? 0;
  if (!s.zwolniony && ld1 - ld0 < Math.min(DNI, dni) - 1) dodaj("blad", "kalendarz", `licznik dni przesunął się o ${ld1 - ld0} przy ${dni} krokach „Dalej”`);
  if (!s.zwolniony && d0 === data(s)) dodaj("blad", "kalendarz", `data gry stoi w miejscu (${d0})`);
  czasy.sort((a, b) => a - b);
  wynik.gra = { dni, odDaty: d0, doDaty: data(s), sezon: s.sezon, kolejka: s.kolejka, nowychMeczowLigowych: rozegrane + mojeMecze(s) - baza, przejsciaSezonu: przejscia + (wynik.przejscieSezonu ? 1 : 0), zwolniony: !!s.zwolniony, kasa: Math.round(s.kluby[s.mojKlub]?.kasa ?? NaN), srDniaMs: Math.round(czasy.reduce((a, b) => a + b, 0) / Math.max(1, czasy.length)), maxDniaMs: Math.round(czasy[czasy.length - 1] ?? 0) };
  if (!s.zwolniony && !s.okres && !przejscia && mojeMecze(s) === mecze0) dodaj("ostrzezenie", "kalendarz", `w ${dni} dniach klub nie rozegrał meczu ligowego (${d0} → ${data(s)}) — sprawdź, czy to przerwa w rozgrywkach`);
  przywrocLosowosc();
  // ——— 4. zapis w nowym kodzie i ponowne wczytanie ———
  try {
    const pm = migawka(s); const t = JSON.stringify(s);
    s = zapisZTekstu(t); migracje(); sprawdz("wczytanie", pm);
    (wynik as { rozmiarPoKB?: number }).rozmiarPoKB = Math.round(t.length / 1024);
  } catch (e) { dodaj("blad", "wczytanie-2", `zapis nowej wersji (po 30 dniach) nie wczytuje się: ${(e as Error).message}`); }
  return koniec(wynik, stare);
}

function koniec(wynik: Record<string, unknown>, stare: Pick<Console, "warn" | "error" | "log">) {
  Object.assign(console, stare);
  const lista = [...uwagi.values()];
  wynik.uwagi = lista;
  wynik.bledow = lista.filter((u) => u.waga === "blad").length;
  wynik.ostrzezen = lista.filter((u) => u.waga === "ostrzezenie").length;
  process.stdout.write("@@" + JSON.stringify(wynik) + "\n");
  process.exitCode = (wynik.bledow as number) > 0 ? 1 : 0;
}

if (!plik) { console.error("Użycie: npx tsx scripts/zgodnosc-zapisow/nowy.ts <zapis.json> [--dni 30] [--ziarno N]"); process.exit(2); }
try { main(); } catch (e) { process.stdout.write("@@" + JSON.stringify({ blad: String((e as Error)?.stack ?? e).slice(0, 1500), bledow: 1 }) + "\n"); process.exit(1); }
