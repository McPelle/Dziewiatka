// ŁOWCA BŁĘDÓW — kariery „jak gracz” na prawdziwym silniku (bot z testy-gry) na wybranych szczeblach:
// klasa C, IV liga, II liga, Ekstraklasa, klub w pucharach UEFA, selekcjoner reprezentacji (praca łączona z klubem).
// Poza inwariantami testy-gry sprawdza: odmianę liczebników po polsku, puste wstawki w tekstach (całe drzewo stanu),
// powtarzające się teksty (zero dubli), realia PZPN/FIFA/UEFA (długość umów, wiek, liczba kolejek, frekwencja vs pojemność,
// bilans tabeli, lista A UEFA) i czas dnia. Zapisuje stan po sezonach do wstrzyknięcia w przeglądarkę (klikacz.mjs).
//   npx tsx scripts/lowca-bledow/kariery.ts --preset ekstraklasa [--sezony 2] [--ziarno 7] [--wyjscie K]
//   npx tsx scripts/lowca-bledow/kariery.ts --preset wszystkie
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native/AsyncStorage)
import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { spawnSync } from "node:child_process";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { zapisZTekstu } from "../../src/ui/zapis";
import type { StanGry } from "../../src/engine/types";
import { INWARIANTY, migawka, type Kontekst, type Moment } from "../testy-gry/inwarianty";
import { Bot } from "../testy-gry/bot";
import { startKariery } from "../testy-gry/kariera";
import type { Scenariusz } from "../testy-gry/scenariusze";
import { stanReprezentacji } from "../../src/engine/generatorReprezentacji/studio";
import { przyjmijOfertePZPN } from "../../src/engine/generatorReprezentacji/selekcjoner";
import { sprawdzTekst } from "./korektor";
import { uefaZaladowany } from "../../src/engine/generatorPucharowEuropejskich/most";
import { zaladujLeniwe } from "../testy-gry/leniwe"; // wspólne z testy-gry (N16)
import { naprawyLowcy } from "./regresje"; // testy regresji poprawek łowcy (9.12)

const argv = process.argv.slice(2);
const arg = (n: string, d?: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const WYJ = path.resolve(arg("wyjscie", fs.existsSync(SCR) ? `${SCR}/lowca` : "/tmp/lowca")!);
const SEZONY = Number(arg("sezony", "2"));
const ZIARNO = Number(arg("ziarno", "20261209"));
const LIMIT_DNI = Number(arg("dni", "0")); // próbka: tylko N dni pierwszego sezonu (bez kolejki ciężkich poleceń)

interface Preset { id: string; opis: string; sciezka: string; poziom: number; klub?: string | RegExp; uefa?: boolean; kadra?: boolean; typ?: "istniejacy" | "wlasny" }
const PRESETY: Preset[] = [
  { id: "klasaC", opis: "klasa C (śląskie, Zabrze)", sciezka: "slaskie-c-zabrze", poziom: 10 },
  { id: "ivliga", opis: "IV liga (małopolska)", sciezka: "krakow-i", poziom: 5 },
  { id: "iiliga", opis: "II liga", sciezka: "pomorskie-gdansk", poziom: 3 },
  { id: "ekstraklasa", opis: "Ekstraklasa (klub środka tabeli)", sciezka: "pomorskie-gdansk", poziom: 1, klub: /Cracovia|Piast|Korona/ },
  { id: "uefa", opis: "Ekstraklasa — klub w pucharach UEFA", sciezka: "pomorskie-gdansk", poziom: 1, uefa: true },
  { id: "kadra", opis: "Ekstraklasa + selekcjoner kadry A", sciezka: "pomorskie-gdansk", poziom: 1, klub: /Jagiellonia/, kadra: true },
  { id: "wlasnyB", opis: "własny klub w klasie B (pomorskie)", sciezka: "pomorskie-gdansk2", poziom: 8, typ: "wlasny" },
];

interface Znal { rodzaj: string; waga: "blad" | "ostrzezenie"; opis: string; gdzie: string; ile: number }

/** Indeks klubu po sortowaniu nazw (jak scenariusze testy-gry) — dla klubu o danej nazwie. */
function indeksKlubu(sciezka: string, poziom: number, wzor: string | RegExp): number {
  const sc = SCIEZKI.find((x) => x.id === sciezka)!;
  const s = nowaGra("Łowca", sc); const lg = s.ligi[poziom - 1];
  const kl = [...lg.kluby].sort((a, b) => s.kluby[a].nazwa.localeCompare(s.kluby[b].nazwa, "pl"));
  const i = kl.findIndex((id) => (typeof wzor === "string" ? s.kluby[id].nazwa === wzor : wzor.test(s.kluby[id].nazwa)));
  return Math.max(0, i);
}

/** Klub, który w 2026/27 gra w Europie (lista dostępu UEFA z generatora). */
function klubUefa(ziarno: number): string {
  const sc: Scenariusz = { nr: 0, ziarno, woj: "Pomorskie", sciezkaId: "pomorskie-gdansk", poziom: 1, typ: "istniejacy", tryb: "kariera", klubIdx: 0 };
  const s = startKariery(sc);
  for (let i = 0; i < 3 && !s.uefa; i++) dalejDzien(s);
  const p = s.uefa?.przydzialPL ?? [];
  const n = p.map((x) => x.nazwa).find((x) => x && x !== s.kluby[s.mojKlub].nazwa) ?? p[0]?.nazwa;
  return n ?? "Lech Poznań";
}

// ——— realia PZPN / FIFA / UEFA ———
function realia(s: StanGry, dodaj: (r: string, w: Znal["waga"], o: string) => void, koniec: boolean) {
  const moj = s.kluby[s.mojKlub];
  // FIFA RSTP art. 18 ust. 2: umowa maks. 5 lat; zawodnik < 18 lat — maks. 3 lata
  for (const id of moj.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z) continue;
    const lat = z.kontraktDo - s.sezon;
    if (z.kontraktTyp === "zawodowy" && lat > 5) dodaj("realia:umowa>5lat", "blad", `${z.imie} ${z.nazwisko} (${z.wiek} l.) umowa do ${z.kontraktDo} (sezon ${s.sezon}) — ponad 5 lat (RSTP FIFA art. 18 ust. 2)`);
    if (z.kontraktTyp === "zawodowy" && z.wiek < 18 && lat > 3) dodaj("realia:umowa-maloletni", "blad", `${z.imie} ${z.nazwisko} (${z.wiek} l.) umowa zawodowa do ${z.kontraktDo} — małoletni maks. 3 lata`);
    if (z.wiek < 15) dodaj("realia:wiek", "blad", `${z.imie} ${z.nazwisko} ma ${z.wiek} lat i jest w kadrze seniorów ${moj.nazwa}`);
    if (z.wiek > 44) dodaj("realia:wiek", "ostrzezenie", `${z.imie} ${z.nazwisko} ma ${z.wiek} lat w kadrze seniorów`);
    if (!(z.pensja >= 0)) dodaj("realia:pensja", "blad", `${z.imie} ${z.nazwisko} pensja = ${z.pensja}`);
    if (moj.poziom >= 6 && z.kontraktTyp === "zawodowy") dodaj("realia:zawodowiec-nisko", "ostrzezenie", `${z.imie} ${z.nazwisko} ma kontrakt zawodowy w ${s.ligi[moj.poziom - 1]?.nazwa}`);
  }
  const n = moj.zawodnicy.length;
  if (n < 14) dodaj("realia:kadra", "blad", `${moj.nazwa}: tylko ${n} zawodników w kadrze`);
  if (n > 40) dodaj("realia:kadra", "ostrzezenie", `${moj.nazwa}: ${n} zawodników w kadrze`);
  // imiona i nazwiska — dwie identyczne osoby w jednym klubie
  const naz = new Map<string, number>();
  for (const id of moj.zawodnicy) { const z = s.zawodnicy[id]; if (z) naz.set(`${z.imie} ${z.nazwisko}`, (naz.get(`${z.imie} ${z.nazwisko}`) ?? 0) + 1); }
  for (const [k, v] of naz) if (v > 1) dodaj("realia:dubel-osoby", "ostrzezenie", `${moj.nazwa}: ${v}× „${k}” w kadrze`);
  // UEFA: lista A maks. 25
  const lista = (s.uefa?.kadraGracza as unknown as { listaA?: string[] } | undefined)?.listaA;
  if (lista && lista.length > 25) dodaj("realia:uefa-listaA", "blad", `lista A UEFA ma ${lista.length} zawodników (maks. 25)`);
  if (!koniec) return;
  // bilans lig na koniec sezonu: każdy rozegrał tyle samo meczów, tyle kolejek co w terminarzu, średnia bramek
  for (const lg of s.ligi) {
    const mecze = new Map<string, number>(); let gole = 0, m = 0, maxG = 0;
    for (const kol of lg.wyniki) for (const w of kol) {
      if (w.anulowany) continue;
      mecze.set(w.dom, (mecze.get(w.dom) ?? 0) + 1); mecze.set(w.gosc, (mecze.get(w.gosc) ?? 0) + 1);
      gole += w.gd + w.gg; m++; maxG = Math.max(maxG, w.gd, w.gg);
      if (!Number.isFinite(w.gd) || !Number.isFinite(w.gg) || w.gd < 0 || w.gg < 0) dodaj("realia:wynik", "blad", `${lg.nazwa}: wynik ${w.gd}:${w.gg}`);
    }
    const ile = [...new Set(mecze.values())];
    if (ile.length > 1 && lg.kluby.length > 0) dodaj("realia:tabela-nierowna", "ostrzezenie", `${lg.nazwa}: drużyny rozegrały różną liczbę meczów (${ile.join("/")}) na koniec sezonu`);
    const sr = m ? gole / m : 0;
    if (m > 20 && (sr < 1.6 || sr > 5)) dodaj("realia:srednia-bramek", "ostrzezenie", `${lg.nazwa}: średnio ${sr.toFixed(2)} bramki na mecz`);
    if (lg.poziom <= 4 && maxG > 9) dodaj("realia:pogrom", "ostrzezenie", `${lg.nazwa}: drużyna strzeliła ${maxG} bramek w meczu (szczebel centralny)`);
    if (lg.poziom <= 3 && lg.kluby.length !== 18) dodaj("realia:liczba-druzyn", "blad", `${lg.nazwa}: ${lg.kluby.length} drużyn (szczebel centralny PZPN 2026/27: 18)`);
  }
}

/** Wszystkie napisy w drzewie stanu (bez ogromnych tablic danych) — do korektora. */
function napisy(o: unknown, sciezka: string, out: { s: string; t: string }[], gl = 0) {
  if (gl > 9 || out.length > 400000) return;
  if (typeof o === "string") { if (o.length > 12 && /\s/.test(o)) out.push({ s: sciezka, t: o }); return; }
  if (!o || typeof o !== "object") return;
  if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) napisy(o[i], sciezka + "[]", out, gl + 1); return; }
  for (const [k, v] of Object.entries(o)) napisy(v, sciezka + "." + k, out, gl + 1);
}

function grajPreset(p: Preset): { znaleziska: Znal[]; opis: string; historia: string[]; czasy: Record<string, number> } {
  const ziarno = (ZIARNO ^ [...p.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)) >>> 0;
  ustawZiarno(ziarno);
  const zn = new Map<string, Znal>();
  let s: StanGry = null as unknown as StanGry;
  let gdzie = "start";
  const dodaj = (rodzaj: string, waga: Znal["waga"], opis: string) => {
    const k = `${rodzaj}|${opis}`; const z = zn.get(k); if (z) { z.ile++; return; }
    if ([...zn.values()].filter((x) => x.rodzaj === rodzaj).length >= 25) return;
    zn.set(k, { rodzaj, waga, opis, gdzie: s ? `${gdzie}; sezon ${s.sezon}, kolejka ${s.kolejka + 1}, dzień ${s.dzien}` : gdzie, ile: 1 });
  };
  const konsola: string[] = [];
  const ko = { warn: console.warn, error: console.error, log: console.log };
  console.error = (...a: unknown[]) => { const t = a.map(String).join(" ").slice(0, 300); if (!konsola.includes(t)) konsola.push(t); };
  console.warn = (...a: unknown[]) => { const t = "warn: " + a.map(String).join(" ").slice(0, 300); if (!konsola.includes(t)) konsola.push(t); };
  console.log = () => {};
  const czasy: Record<string, number> = { maxDzien: 0, srDzien: 0, dni: 0 };
  const historia: string[] = [];
  let opis = p.opis;
  try {
    let klubIdx = 0;
    if (p.uefa) { const n = klubUefa(ziarno); klubIdx = indeksKlubu(p.sciezka, p.poziom, n); opis += ` → ${n}`; }
    else if (p.klub) klubIdx = indeksKlubu(p.sciezka, p.poziom, p.klub);
    else klubIdx = ziarno % 97;
    ustawZiarno(ziarno);
    const sc: Scenariusz = { nr: 0, ziarno, woj: "", sciezkaId: p.sciezka, poziom: p.poziom, typ: p.typ ?? "istniejacy", tryb: "kariera", klubIdx };
    s = startKariery(sc);
    opis += ` · ${s.kluby[s.mojKlub].nazwa} (${s.ligi[s.kluby[s.mojKlub].poziom - 1]?.nazwa})`;
    if (p.kadra) {
      s.trenerLicencja = "PRO";
      const st = stanReprezentacji(s);
      st.oferta = { kat: "A", data: "2026-07-01", wazna: "2026-07-15", pensja: 0, cele: ["Liga Narodów: utrzymanie"], powod: "test łowcy" } as typeof st.oferta;
      const w = przyjmijOfertePZPN(s, st); if (!w) dodaj("kadra", "blad", "przyjmijOfertePZPN nie zadziałało");
    }
    const bot = new Bot(ziarno);
    const pamiec: Record<string, Record<string, unknown>> = {};
    const start = { rozmiary: s.ligi.map((l) => l.kluby.length) };
    const inw = (m: Moment, przed?: ReturnType<typeof migawka>) => {
      for (const i of INWARIANTY) if (i.kiedy.includes(m)) {
        try { for (const o of i.sprawdz({ s, przed, start, pamiec: (pamiec[i.id] ??= {}), tryb: "kariera" } as Kontekst)) dodaj(`inw:${i.id}`, o.startsWith("[ostrzeżenie]") ? "ostrzezenie" : i.waga, o); }
        catch (e) { dodaj(`inw:${i.id}`, "blad", `wyjątek kontroli: ${(e as Error).message}`); }
      }
    };
    const widziane = new Map<string, number>(); // tekst wiadomości → ile razy (zero dubli)
    let ostatnia: unknown = null; let sumaDni = 0;
    for (let sez = 0; sez < SEZONY; sez++) {
      let dni = 0;
      while (!s.koniecSezonu && !(LIMIT_DNI && dni >= LIMIT_DNI)) {
        if (++dni > 520) { dodaj("zawieszenie", "blad", `sezon ${s.sezon} nie kończy się po 520 dniach`); break; }
        gdzie = "bot";
        bot.dzien(s);
        for (const b of bot.bledy.splice(0)) dodaj(`wyjatek:${b.akcja}`, "blad", `${b.komunikat} ${(b.stos ?? "").split("\n").slice(1, 3).join(" | ")}`);
        gdzie = "dalejDzien";
        const t = performance.now();
        try { dalejDzien(s); } catch (e) { dodaj("wyjatek:dalejDzien", "blad", `${(e as Error).message} ${((e as Error).stack ?? "").split("\n").slice(1, 4).join(" | ")}`); s.dzien = Math.min(6, (s.dzien ?? 0) + 1); }
        const dt = performance.now() - t; sumaDni += dt; czasy.dni++;
        if (dt > czasy.maxDzien) czasy.maxDzien = Math.round(dt);
        if (dt > 6000) dodaj("czas-dnia", "ostrzezenie", `dzień trwał ${Math.round(dt)} ms`);
        // nowe wiadomości → korektor + dublowanie
        const nowe: string[] = [];
        for (const w of s.wiadomosci) {
          if (w === ostatnia) break;
          nowe.push(w.tekst);
          for (const u of sprawdzTekst(w.tekst)) dodaj(`tekst:${u.kod}`, u.waga, `${u.opis}: „${u.fragment}” ← ${w.tekst.slice(0, 220)}`);
          const k = w.tekst.replace(/\d+/g, "#");
          widziane.set(k, (widziane.get(k) ?? 0) + 1);
        }
        ostatnia = s.wiadomosci[0];
        const r = s.raportyDni?.[0];
        if (r && r !== pamiec.__raport) { pamiec.__raport = r as unknown as Record<string, unknown>; for (const t2 of [r.tytul, ...r.wpisy]) for (const u of sprawdzTekst(t2)) dodaj(`tekst:${u.kod}`, u.waga, `${u.opis}: „${u.fragment}” ← raport dnia: ${t2.slice(0, 200)}`); }
        const kf = s.konferencja;
        if (kf && kf !== pamiec.__konf) { pamiec.__konf = kf as unknown as Record<string, unknown>; for (const t2 of [kf.pytanie, ...kf.opcje.map((o) => o.tekst)]) for (const u of sprawdzTekst(t2)) dodaj(`tekst:${u.kod}`, u.waga, `${u.opis}: „${u.fragment}” ← konferencja: ${t2.slice(0, 200)}`); }
        naprawyLowcy(s, "dzien", dodaj, nowe);
        inw("dzien");
        if (dni % 14 === 0) { inw("tydzien"); realia(s, dodaj, false); }
      }
      if (LIMIT_DNI && !s.koniecSezonu) { realia(s, dodaj, false); break; }
      gdzie = "koniec sezonu";
      inw("koniec"); realia(s, dodaj, true); naprawyLowcy(s, "koniec", dodaj, []);
      // pełny przegląd tekstów w stanie (historia, kronika, biografie, media…)
      const wszystkie: { s: string; t: string }[] = []; napisy(s, "s", wszystkie);
      const juz = new Set<string>();
      for (const { s: sc2, t } of wszystkie) { if (juz.has(t)) continue; juz.add(t); for (const u of sprawdzTekst(t)) if (u.waga === "blad" || /dziura|wstawka/.test(u.kod)) dodaj(`stan:${u.kod}`, u.waga, `${sc2}: ${u.opis}: „${u.fragment}” ← ${t.slice(0, 180)}`); }
      bot.koniecSezonu(s);
      const przed = migawka(s);
      gdzie = "nowySezon";
      const t1 = performance.now();
      try { nowySezon(s); } catch (e) { dodaj("wyjatek:nowySezon", "blad", `${(e as Error).message} ${((e as Error).stack ?? "").split("\n").slice(1, 4).join(" | ")}`); break; }
      czasy[`nowySezon${sez + 1}`] = Math.round(performance.now() - t1);
      const h = s.historia?.[s.historia.length - 1];
      if (h) historia.push(`${h.sezon}: ${h.liga} — ${h.miejsce}. miejsce (${h.wynik})`);
      inw("przejscie", przed); naprawyLowcy(s, "przejscie", dodaj, []);
      gdzie = "zapis/wczytanie";
      const tekst = JSON.stringify(s); czasy[`zapisKB${sez + 1}`] = Math.round(tekst.length / 1024);
      const pz = migawka(s);
      try { s = zapisZTekstu(tekst); } catch (e) { dodaj("wyjatek:wczytanie", "blad", (e as Error).message); break; }
      inw("wczytanie", pz);
      fs.mkdirSync(`${WYJ}/zapisy`, { recursive: true });
      fs.writeFileSync(`${WYJ}/zapisy/${p.id}-po-sezonie-${sez + 1}.json`, JSON.stringify(s));
    }
    // dodatkowe 40 dni w kolejnym sezonie (ekran przeglądarki pokaże środek rundy)
    for (let i = 0; i < 40 && !s.koniecSezonu; i++) { bot.dzien(s); try { dalejDzien(s); } catch (e) { dodaj("wyjatek:dalejDzien", "blad", (e as Error).message); } }
    fs.mkdirSync(`${WYJ}/zapisy`, { recursive: true });
    fs.writeFileSync(`${WYJ}/zapisy/${p.id}-sezon-${SEZONY + 1}-jesien.json`, JSON.stringify(s));
    for (const [k, v] of widziane) if (v >= 6 && k.length > 60) dodaj("dubel-tekstu", "ostrzezenie", `${v}× ta sama wiadomość (liczby pominięte): ${k.slice(0, 200)}`);
    czasy.srDzien = Math.round(sumaDni / Math.max(1, czasy.dni));
  } catch (e) {
    dodaj("wyjatek:testera", "blad", `${(e as Error).message} ${((e as Error).stack ?? "").split("\n").slice(1, 5).join(" | ")}`);
  } finally { Object.assign(console, ko); }
  for (const k of konsola) dodaj("konsola", /^warn/.test(k) ? "ostrzezenie" : "blad", k);
  return { znaleziska: [...zn.values()], opis, historia, czasy };
}

// ——— CLI ———
const ktory = arg("preset", "wszystkie")!;
(async () => {
if (ktory === "wszystkie") {
  // każdy preset w osobnym procesie (pamięć), po kolei
  let kod = 0;
  for (const p of PRESETY) {
    const r = spawnSync(process.execPath, [...process.execArgv, __filename, "--preset", p.id, "--sezony", String(SEZONY), "--ziarno", String(ZIARNO), "--wyjscie", WYJ, ...(LIMIT_DNI ? ["--dni", String(LIMIT_DNI)] : [])], { stdio: "inherit" });
    if (r.status) kod = 1;
  }
  process.exit(kod);
} else {
  const p = PRESETY.find((x) => x.id === ktory); if (!p) { console.error(`nieznany preset ${ktory}: ${PRESETY.map((x) => x.id).join(", ")}`); process.exit(2); }
  await zaladujLeniwe();
  if (!uefaZaladowany()) console.error("⚠ silnik UEFA nie załadował się");
  const t0 = performance.now();
  const w = grajPreset(p);
  fs.mkdirSync(`${WYJ}/kariery`, { recursive: true });
  fs.writeFileSync(`${WYJ}/kariery/${p.id}.json`, JSON.stringify({ preset: p.id, ...w, sekundy: Math.round((performance.now() - t0) / 1000) }, null, 1));
  const bl = w.znaleziska.filter((z) => z.waga === "blad");
  console.log(`■ ${p.id}: ${w.opis}\n  ${w.historia.join(" | ")}\n  błędy ${bl.length}, ostrzeżenia ${w.znaleziska.length - bl.length}, czasy ${JSON.stringify(w.czasy)}, ${Math.round((performance.now() - t0) / 1000)} s`);
  for (const z of w.znaleziska.slice(0, 60)) console.log(`  [${z.waga === "blad" ? "BŁĄD" : "uwaga"}] ${z.rodzaj} ×${z.ile}: ${z.opis.slice(0, 300)}  (${z.gdzie})`);
  process.exit(bl.length ? 1 : 0);
}
})();
