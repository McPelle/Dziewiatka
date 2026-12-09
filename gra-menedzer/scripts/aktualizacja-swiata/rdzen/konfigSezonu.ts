// Konfiguracja SEZONU — jeden plik na sezon: konfig/sezony/2027-28.json. Sezon nigdy nie jest wpisany w kodzie:
// każde polecenie dostaje go z --sezon (albo z daty: sezon zaczyna się 1 lipca). Brak pliku → program SAM tworzy
// szablon z najbliższego wcześniejszego sezonu (daty +1 rok, id sezonu w źródłach +1, rocznik młodzieżowca +1, nazwy
// lig i liczebności bez zmian) i wypisuje listę pól do potwierdzenia. Potwierdzenie = przeniesienie nazwy pola
// z „doPotwierdzenia” do „potwierdzone” (albo `npx tsx scripts/nowy-sezon/index.ts konfig --sezon X --potwierdz pole1,pole2`; to samo w transfery-roszady).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { KATALOG_PROGRAMU } from "./sciezki";

export interface Okna { lato: [string, string]; zima: [string, string] }
export interface KonfigSezonu {
  sezon: string;                       // „2027/28”
  _opis?: string;
  status: { potwierdzone: string[]; doPotwierdzenia: string[]; utworzony: string; zSzablonu?: string };
  zrodla: { id90: number; rokTM: number; regio: string; pelny: string; en: string; ligiTM: { poziom: 1 | 2 | 3; kod: string; slug: string }[] };
  okna: { zawodowe: Okna; amatorskie: Okna; zrodlo: string };
  ligi: { nazwy: Record<string, string>; liczebnosc: Record<string, number>; grupyIIIligi: number; zrodlo: string };
  przepisy: {
    mlodziezowiec: { rocznikOd: number; liczba: Record<string, number>; zrodlo: string };
    limityKadr: Record<string, number>; listaA: { max: number; dowolne: number; federacja: number; klub: number }; listaB: { wiekMax: number; obcyMax: number; maxGra: number };
    zrodlo: string;
  };
  kalendarz: { startSezonu: string; koniecRundyJesiennej: string; startRundyWiosennej: string; koniecSezonu: string; zrodlo: string };
  wykryte?: Record<string, unknown>;   // co program wyczytał ze źródeł w trybie `sezon` (podpowiedź do potwierdzenia)
}

export const KAT_KONF = () => process.env.DZ_KONFIG_SEZONOW || join(KATALOG_PROGRAMU, "konfig", "sezony"); // DZ_KONFIG_SEZONOW: próby na kopii
/** „2027/28”, „2027/2028”, „2027-28”, „2027” → „2027/28”. */
export function normSezon(s: string): string {
  const m = s.trim().match(/^(\d{4})(?:\s*[/-]\s*(\d{2,4}))?$/);
  if (!m) throw new Error(`Nieznany format sezonu „${s}” — użyj np. 2027/28`);
  const r = +m[1];
  return `${r}/${String((r + 1) % 100).padStart(2, "0")}`;
}
export const plikSezonu = (s: string) => normSezon(s).replace("/", "-");
export const rokSezonu = (s: string) => +normSezon(s).slice(0, 4);
/** Sezon dla daty (sezon zaczyna się 1 lipca). */
export const sezonDaty = (d: string) => { const r = +d.slice(0, 4), m = +d.slice(5, 7); return normSezon(String(m >= 7 ? r : r - 1)); };
export const sezonPoprzedni = (s: string) => normSezon(String(rokSezonu(s) - 1));
export const sezonNastepny = (s: string) => normSezon(String(rokSezonu(s) + 1));

const cache = new Map<string, KonfigSezonu>();
const komunikaty: string[] = [];
/** Komunikaty o utworzonych szablonach (wypisywane w raportach). */
export const komunikatyKonfigu = () => [...komunikaty];

function przesunDaty(o: unknown, lat: number): unknown {
  if (typeof o === "string") return o.replace(/\b(20\d\d)-(\d\d)-(\d\d)\b/g, (_, r, m, d) => `${+r + lat}-${m}-${m === "02" && d === "29" ? "28" : d}`);
  if (Array.isArray(o)) return o.map((x) => przesunDaty(x, lat));
  if (o && typeof o === "object") return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, przesunDaty(v, lat)]));
  return o;
}

/** Szablon nowego sezonu z najbliższego wcześniejszego pliku (bez zapisu). */
export function szablonSezonu(sezon: string): KonfigSezonu {
  const s = normSezon(sezon);
  const dostepne = existsSync(KAT_KONF()) ? readdirSync(KAT_KONF()).filter((f) => /^\d{4}-\d\d\.json$/.test(f)).map((f) => normSezon(f.slice(0, 4))) : [];
  const wczesniejsze = dostepne.filter((x) => rokSezonu(x) < rokSezonu(s)).sort();
  const baza = wczesniejsze.pop() ?? dostepne.sort()[0];
  if (!baza) throw new Error(`Brak jakiegokolwiek pliku konfig/sezony/*.json — nie ma z czego utworzyć szablonu ${s}`);
  const b: KonfigSezonu = JSON.parse(readFileSync(join(KAT_KONF(), `${plikSezonu(baza)}.json`), "utf8"));
  const lat = rokSezonu(s) - rokSezonu(baza);
  const n = przesunDaty(JSON.parse(JSON.stringify(b)), lat) as KonfigSezonu;
  const r = rokSezonu(s);
  n.sezon = s;
  n.zrodla = { ...n.zrodla, id90: b.zrodla.id90 + lat, rokTM: b.zrodla.rokTM + lat, regio: `${r}/${r + 1}`, pelny: `${r}/${r + 1}`, en: `${r}–${String((r + 1) % 100).padStart(2, "0")}` };
  n.przepisy.mlodziezowiec.rocznikOd = b.przepisy.mlodziezowiec.rocznikOd + lat;
  n.okna.zrodlo = `SZABLON z ${baza} (daty +${lat} r.) — podmień na komunikat PZPN o oknach ${s}`;
  n.kalendarz.zrodlo = `SZABLON z ${baza} (daty +${lat} r.) — potwierdź terminarze PZPN/ZPN`;
  n.przepisy.zrodlo = `SZABLON z ${baza} — sprawdź uchwały PZPN i regulaminy rozgrywek ${s}`;
  n.ligi.zrodlo = `SZABLON z ${baza} — nazwy sponsorów i liczebności do potwierdzenia (tryb sezon wpisuje wykryte w „wykryte”)`;
  delete n.wykryte;
  n.status = {
    potwierdzone: [], utworzony: new Date().toISOString(), zSzablonu: baza,
    doPotwierdzenia: [
      "zrodla.id90 (90minut: id_sezon rośnie o 1 — sprawdź w adresie dowolnej ligi sezonu)",
      "zrodla.ligiTM (slug ligi na Transfermarkcie zmienia się ze sponsorem)",
      "okna (komunikat PZPN o terminach okien transferowych)",
      "ligi.nazwy (sponsor tytularny Ekstraklasy, I, II, III ligi)",
      "ligi.liczebnosc / ligi.grupyIIIligi (reforma rozgrywek?)",
      "przepisy.mlodziezowiec (rocznik i liczba na boisku wg szczebla)",
      "przepisy.limityKadr / listaA / listaB (regulamin Ekstraklasy, regulaminy lig)",
      "kalendarz (terminarze PZPN i ZPN)",
    ],
  };
  return n;
}

/** Konfiguracja sezonu; gdy pliku nie ma — tworzy szablon (zapis), dopisuje komunikat. */
export function konfigSezonu(sezon: string, utworz = true): KonfigSezonu {
  const s = normSezon(sezon);
  if (cache.has(s)) return cache.get(s)!;
  const p = join(KAT_KONF(), `${plikSezonu(s)}.json`);
  if (!existsSync(p)) {
    // łańcuch sezonów: najpierw poprzedni (jeśli są wcześniejsze pliki), żeby każdy szablon powstał z bezpośredniego poprzednika
    const dostepne = existsSync(KAT_KONF()) ? readdirSync(KAT_KONF()).filter((f) => /^\d{4}-\d\d\.json$/.test(f)).map((f) => +f.slice(0, 4)) : [];
    if (utworz && dostepne.some((r) => r < rokSezonu(s) - 1)) konfigSezonu(sezonPoprzedni(s), true);
    const n = szablonSezonu(s);
    if (!utworz) return n;
    mkdirSync(KAT_KONF(), { recursive: true });
    writeFileSync(p, JSON.stringify(n, null, 1));
    komunikaty.push(`Utworzono szablon konfiguracji ${s}: ${p} (z sezonu ${n.status.zSzablonu}). DO POTWIERDZENIA: ${n.status.doPotwierdzenia.join("; ")}`);
    process.stderr.write(`[konfig] ${komunikaty[komunikaty.length - 1]}\n`);
  }
  const k: KonfigSezonu = JSON.parse(readFileSync(p, "utf8"));
  cache.set(s, k);
  return k;
}

/** Czy pole (prefiks z listy statusu, np. „okna”) jest potwierdzone. */
export const potwierdzone = (k: KonfigSezonu, pole: string) => k.status.potwierdzone.some((x) => x === pole || x.startsWith(pole + " ") || x.startsWith(pole + "."));

export function zapiszKonfig(k: KonfigSezonu): string {
  const p = join(KAT_KONF(), `${plikSezonu(k.sezon)}.json`);
  writeFileSync(p, JSON.stringify(k, null, 1));
  cache.set(k.sezon, k);
  return p;
}

/** Potwierdzenie pól (przeniesienie ze statusu „doPotwierdzenia” do „potwierdzone”). */
export function potwierdz(sezon: string, pola: string[]): KonfigSezonu {
  const k = konfigSezonu(sezon);
  for (const p of pola) {
    const i = k.status.doPotwierdzenia.findIndex((x) => x === p || x.startsWith(p + " ") || x.startsWith(p));
    const nazwa = i >= 0 ? k.status.doPotwierdzenia.splice(i, 1)[0].split(" (")[0] : p;
    if (!k.status.potwierdzone.includes(nazwa)) k.status.potwierdzone.push(nazwa);
  }
  zapiszKonfig(k);
  return k;
}

/** Zasady FIFA (stałe między sezonami, zmieniane rzadko): konfig/fifa.json. */
export interface KonfigFifa { wypozyczenia: { maxWypozyczonychDo: number; maxWypozyczonychZ: number; maxMiedzyDwomaKlubami: number; wiekBezLimitu: number; zrodlo: string }; wolniPozaOknem: { opis: string; zrodlo: string } }
export const KONFIG_FIFA = (): KonfigFifa => JSON.parse(readFileSync(join(KATALOG_PROGRAMU, "konfig", "fifa.json"), "utf8"));
