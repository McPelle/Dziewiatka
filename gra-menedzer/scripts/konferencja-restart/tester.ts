// Tester „restart w trakcie konferencji” (bez przeglądarki): kariery Ekstraklasy, III ligi i klasy B na prawdziwym silniku,
// kilka sezonów. Przy KAŻDEJ konferencji (przed- i pomeczowej) symuluje ubicie karty / „Uruchom ponownie” po każdym pytaniu:
// zapis (JSON jak autozapis) → wczytanie (`zapisZTekstu`: migracje jak po starcie) → wznowienie tej samej konferencji
// → dokończenie odpowiedzi. Stan po wznowieniu ma być IDENTYCZNY ze stanem bez restartu (morale, zarząd, kibice, motywacja,
// wiadomości 🎙, prasa, pamięć dziennikarzy, kary za krytykę sędziów) — żadnych podwójnych skutków ani zgubionych pytań.
// Do tego: logika czarnej skrzynki (src/ui/stabilnosc/czarnaSkrzynka.ts — klasyfikacja przyczyny restartu) i wznowienia.
//   npx tsx scripts/konferencja-restart/tester.ts [--sezony 2] [--ziarno 11]
// Kod wyjścia 0 = OK.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon, odpowiedzKonferencja } from "../../src/engine/sezon";
import { zapamietajOdpowiedzKonf } from "../../src/engine/generatorRozmow/konferencja";
import { zapisZTekstu } from "../../src/ui/zapis";
import { ocenPoprzednia, type Probka } from "../../src/ui/stabilnosc/czarnaSkrzynka";
import type { StanGry } from "../../src/engine/types";
import { startKariery } from "../testy-gry/kariera";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Number(arg("sezony", "2")), ZIARNO = Number(arg("ziarno", "11"));
const problemy: string[] = [];
const blad = (t: string) => { if (problemy.length < 40) console.log("  ✗ " + t); problemy.push(t); };

/** Skutki konferencji widoczne w stanie gry. */
function odcisk(s: StanGry) {
  const k = s.kluby[s.mojKlub];
  const mor = k.zawodnicy.reduce((a, id) => a + (s.zawodnicy[id]?.morale ?? 0), 0);
  const pr = (s as unknown as { pamiecRozmow?: unknown }).pamiecRozmow;
  return JSON.stringify({
    mor, zarzad: s.zarzad, kibice: s.zaufanieKibicow ?? null, mot: s.motywacjaMeczu ?? 0, kasa: Math.round(k.kasa),
    mikrofon: s.wiadomosci.filter((w) => w.tekst.startsWith("🎙")).map((w) => w.tekst),
    prasa: (s.prasa ?? []).slice(0, 3).map((p) => p.tytul), konf: s.konferencja ? `${s.konferencja.nr}/${s.konferencja.ile}:${s.konferencja.pytanie}` : null,
    pamiec: pr ?? null,
  });
}
/** Odpowiedź jak w KonferencjaEkran.odpowiedz (pamięć dziennikarzy + skutki), deterministycznie. */
function odpowiedz(s: StanGry, krok: number) {
  const k = s.konferencja!; const i = (krok * 7 + k.pytanie.length) % k.opcje.length;
  ustawZiarno(ZIARNO * 1000 + krok);
  try { zapamietajOdpowiedzKonf(s, k, i); } catch { /* jak w UI */ }
  odpowiedzKonferencja(s, i);
}
const restart = (s: StanGry) => zapisZTekstu(JSON.stringify(s));

let konferencji = 0, restartow = 0;
function sprawdzKonferencje(s0: StanGry, opis: string) {
  konferencji++;
  const json = JSON.stringify(s0);
  // przebieg wzorcowy (bez restartu)
  const wz = zapisZTekstu(json); const sek: string[] = [];
  let n = 0; while (wz.konferencja && n < 20) { sek.push(odcisk(wz)); odpowiedz(wz, n++); }
  const wzor = odcisk(wz);
  if (wz.konferencja) { blad(`${opis}: konferencja nie kończy się po 20 odpowiedziach`); return; }
  // restart po j odpowiedziach
  for (let j = 0; j <= n; j++) {
    let s = zapisZTekstu(json); for (let x = 0; x < j; x++) odpowiedz(s, x);
    const przed = odcisk(s); s = restart(s); restartow++;
    const po = odcisk(s);
    if (po !== przed) { blad(`${opis}: restart po ${j}. odpowiedzi zmienił stan (zapis niewierny)`); continue; }
    if (j < n && (!s.konferencja || s.konferencja.pytanie !== JSON.parse(sek[j]).konf?.split(":").slice(1).join(":"))) { blad(`${opis}: po restarcie (${j}) inna konferencja/pytanie niż przed`); continue; }
    for (let x = j; x < n && s.konferencja; x++) odpowiedz(s, x);
    if (s.konferencja) { blad(`${opis}: po restarcie (${j}) konferencja trwa dłużej niż bez restartu`); continue; }
    const kon = odcisk(s);
    if (kon !== wzor) {
      const a = JSON.parse(kon), b = JSON.parse(wzor); const rozne = Object.keys(b).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
      blad(`${opis}: restart po ${j}. odpowiedzi → inne skutki niż bez restartu (${rozne.join(", ")})`);
    }
  }
  // podwójny restart (dwie łatki z rzędu) w środku konferencji
  if (n >= 2) { let s = zapisZTekstu(json); odpowiedz(s, 0); s = restart(restart(s)); for (let x = 1; x < n && s.konferencja; x++) odpowiedz(s, x); if (odcisk(s) !== wzor) blad(`${opis}: podwójny restart → inne skutki`); }
}

for (const [poz, re] of [["Ekstraklasa", /Ekstraklasa/], ["III liga", /3\. Liga|III liga/i], ["klasa B", /Klasa B/i]] as const) {
  const sc0 = SCIEZKI[(ZIARNO * 7 + poz.length) % SCIEZKI.length];
  const sonda = nowaGra("Sonda", sc0);
  const idx = sonda.ligi.findIndex((l) => re.test(l.nazwa));
  const s = startKariery({ nr: 0, ziarno: ZIARNO, woj: "", sciezkaId: sc0.id, poziom: idx >= 0 ? idx + 1 : sonda.ligi.length, typ: "istniejacy", tryb: "kariera", klubIdx: ZIARNO % 5 });
  const k = s.kluby[s.mojKlub];
  const k0 = konferencji;
  console.log(`▶ ${poz}: ${k.nazwa} (${s.ligi[k.poziom - 1]?.nazwa}), ${SEZONY} sez.`);
  for (let sez = 0; sez < SEZONY; sez++) {
    let i = 0, krok = 0;
    while (!s.koniecSezonu && i < 420) {
      ustawZiarno(ZIARNO + poz.length * 31 + sez * 977 + i);
      dalejDzien(s); i++;
      if (s.konferencja) { sprawdzKonferencje(s, `${poz} s${s.sezon} k${s.kolejka} ${s.konferencja.typ ?? "?"}`); while (s.konferencja) odpowiedz(s, 100 + krok++); }
    }
    if (sez + 1 < SEZONY) { try { nowySezon(s); } catch (e) { blad(`${poz}: nowySezon rzucił ${(e as Error).message}`); break; } }
  }
  console.log(`  konferencji sprawdzonych: ${konferencji - k0}`);
  if (konferencji === k0) blad(`${poz}: ani jednej konferencji w ${SEZONY} sez. — test nic nie sprawdził`);
}

// ——— czarna skrzynka: klasyfikacja przyczyny restartu ———
const pr = (x: Partial<Probka>): Probka => ({ t: 1000, start: 0, ekran: "konferencja", zakladka: "pulpit", okno: 1, webgl: { zywe: 2, utworzone: 9, zwolnione: 3, limit: 6 }, ...x });
const oc = (x: Partial<Probka> | null) => ocenPoprzednia(x ? pr(x) : null, 5000);
if (oc(null) !== null) blad("skrzynka: brak próbki ≠ brak restartu");
if (oc({})?.przyczyna !== "awaria" || !oc({})?.nieoczekiwany) blad("skrzynka: próbka bez końca ≠ awaria na ekranie");
if (!/konferencja/.test(oc({})?.opis ?? "")) blad("skrzynka: opis awarii bez ekranu");
if (oc({ koniec: "aktualizacja" })?.przyczyna !== "aktualizacja" || oc({ koniec: "aktualizacja" })?.nieoczekiwany) blad("skrzynka: „Uruchom ponownie” ≠ aktualizacja");
if (oc({ koniec: "tlo" })?.przyczyna !== "tlo") blad("skrzynka: zejście w tło");
if (oc({ koniec: "zamkniecie" })?.przyczyna !== "zamkniecie") blad("skrzynka: zamknięcie");
console.log(`\nKonferencji: ${konferencji}, symulowanych restartów: ${restartow}. ${problemy.length ? `✗ ${problemy.length} problemów` : "✓ wznowienie bez podwójnych skutków"}`);
process.exit(problemy.length ? 1 : 0);
