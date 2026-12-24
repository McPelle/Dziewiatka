// Paczka P8 (pkt 42) — wspólne dla narzędzia i testera: katalog zdjęć-wzorów (pliki lokalne zbieracza, poza repozytorium),
// realne osoby z danych gry (indeks imię+nazwisko → daty urodzenia) i dopasowanie osoby z katalogu do osoby w grze.
// Nic tu nie łączy się z siecią. Zdjęcia nie trafiają do repozytorium ani do gry — tylko parametry twarzy (src/data/twarzeRealne.ts).
import fs from "node:fs";
import path from "node:path";
import ROSTERY from "../../assets/rostery-pelne.json";
import { TRENERZY } from "../../src/data/trenerzy";
import { KADROWICZE_REALNI } from "../../src/engine/generatorReprezentacji/kadrowiczeRealne";
import { SZTABY } from "../../src/engine/generatorReprezentacji/dane";
import { KADRY_Z } from "../../src/data/reprezentacje-zagraniczne/kadry";
import { REPREZENTACJE } from "../../src/data/reprezentacje-zagraniczne/kraje";
import { KADRY } from "../../src/data/kluby-europejskie/kadry";
import { SZCZEGOLY } from "../../src/data/kluby-europejskie/szczegoly";
import { KS_PZPN } from "../../src/data/sedziowieKs";
import { normNazwy } from "../../src/data/twarzeRealne";

export const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
export const KATALOG_DOMYSLNY = process.env.P8_KATALOG || path.join(SCR, "twarze42");
/** Dzień graniczny wieku (junior < 18 lat — zawsze generowany). */
export const DZIEN_WIEKU = "2026-07-01";

export interface WpisKatalogu {
  id: string; imie: string; nazwisko: string; rola: string; klub: string; etap: number; dob?: string | null; qid?: string | null;
  plik_commons: string; metoda?: string | null; ocena_jakosci?: { metoda_dopasowania?: string }; autor: string; licencja: string; licencja_url?: string; url_strony?: string; data_zdjecia?: string; plik_lokalny: string;
}

const czytajJson = <T>(p: string, dom: T): T => { try { return JSON.parse(fs.readFileSync(p, "utf8")) as T; } catch { return dom; } };

/** Katalog = katalog.json + osoby już pobrane (stan/pobrane.json), których zbieracz nie dopisał jeszcze do katalogu
 *  (ta sama reguła co zbieracz.krok_katalog: lista + dopasowania + info o pliku). Tylko wpisy z plikiem na dysku. */
export function wczytajKatalog(dir = KATALOG_DOMYSLNY): WpisKatalogu[] {
  const kat = czytajJson<WpisKatalogu[]>(path.join(dir, "katalog.json"), []);
  const byly = new Set(kat.map((k) => k.id));
  const lista = czytajJson<{ id: string; imie: string; nazwisko: string; rola: string; klub: string; etap: number; dob?: string | null }[]>(path.join(dir, "stan/lista.json"), []);
  const dop = czytajJson<Record<string, { stan: string; qid?: string; metoda?: string }>>(path.join(dir, "stan/dopasowania.json"), {});
  const info = czytajJson<Record<string, { autor: string; licencja: string; licencja_url: string; strona: string; data: string }>>(path.join(dir, "stan/info.json"), {});
  const pob = czytajJson<Record<string, { plik?: string }>>(path.join(dir, "stan/pobrane.json"), {});
  for (const o of lista) {
    const p = pob[o.id]; if (byly.has(o.id) || !p?.plik || !info[p.plik]) continue;
    const i = info[p.plik];
    kat.push({ id: o.id, imie: o.imie, nazwisko: o.nazwisko, rola: o.rola, klub: o.klub, etap: o.etap, dob: o.dob, qid: dop[o.id]?.qid ?? null,
      plik_commons: "File:" + p.plik, metoda: dop[o.id]?.metoda ?? null, autor: i.autor, licencja: i.licencja, licencja_url: i.licencja_url, url_strony: i.strona, data_zdjecia: i.data, plik_lokalny: `zdjecia/${o.id}.jpg` });
  }
  for (const k of kat) k.metoda ??= k.ocena_jakosci?.metoda_dopasowania ?? dop[k.id]?.metoda ?? null;
  return kat.filter((k) => fs.existsSync(path.join(dir, k.plik_lokalny))).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

export const iso = (d?: string | null): string | undefined => {
  if (!d) return undefined;
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(d.trim()); if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return /^\d{4}-\d{2}-\d{2}$/.test(d.trim()) ? d.trim() : undefined;
};
export function wiekNa(dob: string, dzien = DZIEN_WIEKU): number {
  const [y, m, d] = dob.split("-").map(Number), [Y, M, D] = dzien.split("-").map(Number);
  return Y - y - (M < m || (M === m && D < d) ? 1 : 0);
}

export type Grupa = "ekstraklasa" | "1-liga" | "2-liga" | "sedziowie-pzpn" | "kluby-lm" | "kluby-le" | "kluby-lk" | "kadra-pl" | "kadry-uefa" | "kadry-swiat" | "trenerzy" | "inne";
export function grupaEtapu(etap: number, rola: string): Grupa {
  if (etap === 4) return "sedziowie-pzpn";
  if (etap <= 3 && /trener/.test(rola)) return "trenerzy";
  return etap === 1 ? "ekstraklasa" : etap === 2 ? "1-liga" : etap === 3 ? "2-liga" : etap === 5 ? "kluby-lm" : etap === 5.3 ? "kluby-le" : etap === 5.6 ? "kluby-lk" : etap === 7 ? "kadra-pl" : etap === 7.3 ? "kadry-uefa" : etap === 7.6 ? "kadry-swiat" : "inne";
}

/** Realne osoby z danych gry: klucz normNazwy(imię nazwisko) → lista dat urodzenia ("" = brak daty) i rodzaj (zawodnik/sztab). */
export function indeksOsobGry(): Map<string, { ur: string; zrodlo: string }[]> {
  const ix = new Map<string, { ur: string; zrodlo: string }[]>();
  const dodaj = (nazwa: string, ur: string | undefined, zrodlo: string) => {
    const k = normNazwy(nazwa.trim()); if (!k) return;
    const l = ix.get(k) ?? []; l.push({ ur: ur ?? "", zrodlo }); ix.set(k, l);
  };
  for (const [klub, kadra] of Object.entries(ROSTERY as unknown as Record<string, unknown[][]>)) for (const w of kadra) dodaj(`${w[0]} ${w[1]}`, iso(w[3] as string), `rostery:${klub}`);
  for (const [nazwa, data] of KADROWICZE_REALNI) dodaj(nazwa, iso(data), "kadra-pl");
  for (const [klub, t] of Object.entries(TRENERZY)) dodaj(`${t.imie} ${t.nazwisko}`, undefined, `trener:${klub}`);
  for (const sz of Object.values(SZTABY)) for (const nazwa of [sz.selekcjoner, ...sz.sztab.map((x) => x[1])]) dodaj(nazwa, undefined, "sztab-pl");
  for (const [kraj, kat] of Object.entries(KADRY_Z)) for (const w of Object.values(kat ?? {}).flat()) if (w?.[3]) dodaj(`${w[2]} ${w[3]}`, iso(w[4]), `kadra:${kraj}`);
  for (const [kraj, r] of Object.entries(REPREZENTACJE as Record<string, { kategorie?: Record<string, { trener?: { imie?: string; nazwisko?: string; dataUr?: string }; sztab?: { imie?: string; nazwisko?: string; dataUr?: string }[] }> }>)) {
    for (const k of Object.values(r.kategorie ?? {})) for (const t of [k.trener, ...(k.sztab ?? [])]) if (t?.nazwisko) dodaj(`${t.imie ?? ""} ${t.nazwisko}`, iso(t.dataUr), `sztab:${kraj}`);
  }
  for (const [klub, rows] of Object.entries(KADRY)) for (const w of rows) dodaj(`${w[0]} ${w[1]}`, iso(w[2]), `euro:${klub}`);
  for (const [klub, sz] of Object.entries(SZCZEGOLY)) for (const t of sz.sztab ?? []) dodaj(`${t.imie} ${t.nazwisko}`, iso(t.dataUr), `euro-sztab:${klub}`);
  return ix;
}

/** Narodowość osoby w danych gry (klucz normNazwy) — do rozkładu karnacji a priori (engine/karnacja), jak w grze. */
export function krajeOsobGry(): Map<string, string> {
  const m = new Map<string, string>(); const ust = (n: string, k?: string) => { const q = normNazwy(n.trim()); if (k && !m.has(q)) m.set(q, k); };
  for (const kadra of Object.values(ROSTERY as unknown as Record<string, unknown[][]>)) for (const w of kadra) ust(`${w[0]} ${w[1]}`, (w[5] as string) || "Polska");
  for (const [klub, rows] of Object.entries(KADRY)) { void klub; for (const w of rows) ust(`${w[0]} ${w[1]}`, w[3]); }
  for (const [kraj, kat] of Object.entries(KADRY_Z)) for (const w of Object.values(kat ?? {}).flat()) if (w?.[3]) ust(`${w[2]} ${w[3]}`, kraj);
  for (const [nazwa] of KADROWICZE_REALNI) ust(nazwa, "Polska");
  for (const t of Object.values(TRENERZY)) ust(`${t.imie} ${t.nazwisko}`, t.kraj ?? "Polska");
  for (const sz of Object.values(SZCZEGOLY)) for (const t of sz.sztab ?? []) ust(`${t.imie} ${t.nazwisko}`, t.kraj);
  return m;
}

/** Sędziowie PZPN (szczebel centralny) z danych gry: klucz normNazwy → imię i nazwisko jak w grze. */
export function sedziowiePzpn(): Map<string, { imie: string; nazwisko: string }> {
  const m = new Map<string, { imie: string; nazwisko: string }>();
  for (const lig of Object.values(KS_PZPN)) for (const l of Object.values(lig)) for (const o of l) m.set(normNazwy(`${o.imie} ${o.nazwisko}`), { imie: o.imie, nazwisko: o.nazwisko });
  return m;
}

export type Dopasowanie = { rodzaj: "osoba"; klucz: string } | { rodzaj: "sedzia"; klucz: string; imie: string; nazwisko: string } | { rodzaj: "pomin"; powod: string };

/** Dopasowanie wpisu katalogu do osoby w grze: imię+nazwisko (+data urodzenia); imiennicy, juniorzy, brak w danych → pomiń. */
export function dopasuj(k: WpisKatalogu, ix: Map<string, { ur: string; zrodlo: string }[]>, sedz: Map<string, { imie: string; nazwisko: string }>): Dopasowanie {
  const klucz = normNazwy(`${k.imie} ${k.nazwisko}`);
  const dob = iso(k.dob);
  if (dob && wiekNa(dob) < 18) return { rodzaj: "pomin", powod: `junior (< 18 lat na ${DZIEN_WIEKU}) — twarz zawsze generowana` };
  if (k.id.startsWith("s-")) {
    const s = sedz.get(klucz); if (!s) return { rodzaj: "pomin", powod: "sędzia nieobecny w danych gry (KS PZPN)" };
    if (ix.has(klucz)) return { rodzaj: "pomin", powod: "sędzia ma imiennika wśród zawodników/sztabów w danych gry" };
    return { rodzaj: "sedzia", klucz, ...s };
  }
  if (k.id.startsWith("su-")) return { rodzaj: "pomin", powod: "sędzia międzynarodowy — brak stałego klucza twarzy w grze" };
  // zdjęcie przypisane w katalogu bez daty urodzenia (sama etykieta + zawód): pewne tylko dla trenerów pierwszych drużyn
  // (lig polskich i klubów europejskich) — asystenci i sztab o popularnych nazwiskach bywają innymi osobami → pomiń
  if (!/data ur\./.test(k.metoda ?? "") && !(k.id.startsWith("st-") && /trener \(pierwszy\)|^head coach$|^manager$|selekcjoner/i.test(k.rola.split(";")[0].trim())))
    return { rodzaj: "pomin", powod: `dopasowanie zdjęcia tylko po imieniu i nazwisku (${k.metoda ?? "?"}) — niepewne dla tej roli` };
  const w = ix.get(klucz);
  if (!w?.length) return { rodzaj: "pomin", powod: "osoba nieobecna w danych gry (inna pisownia imienia/nazwiska)" };
  if (!dob && k.id.startsWith("z-")) return { rodzaj: "pomin", powod: "zawodnik bez daty urodzenia — nie da się wykluczyć juniora" };
  const daty = new Set(w.map((x) => x.ur).filter(Boolean));
  if (daty.size > 1) return { rodzaj: "pomin", powod: `imiennicy w danych gry (różne daty urodzenia: ${[...daty].join(", ")})` };
  if ([...daty].some((d) => wiekNa(d) < 18)) return { rodzaj: "pomin", powod: "imiennik-junior w danych gry" };
  if (dob && daty.size === 1 && !daty.has(dob)) return { rodzaj: "pomin", powod: `inna data urodzenia w danych gry (${[...daty][0]} ≠ ${dob})` };
  if (sedz.has(klucz)) return { rodzaj: "pomin", powod: "imiennik sędziego PZPN" };
  return { rodzaj: "osoba", klucz };
}

/** Wiek osoby na zdjęciu (data zdjęcia − data urodzenia); bez daty — typowy dla roli. */
export function wiekNaZdjeciu(k: WpisKatalogu): number {
  const rok = Number(/(19|20)\d\d/.exec(k.data_zdjecia ?? "")?.[0] ?? NaN);
  const dob = iso(k.dob);
  if (dob && Number.isFinite(rok)) return Math.max(16, Math.min(80, rok - Number(dob.slice(0, 4))));
  if (dob) return Math.max(18, wiekNa(dob) - 3);
  return k.id.startsWith("s-") ? 38 : k.id.startsWith("st-") ? 45 : 26;
}
