// Prawdziwe kluby europejskie (uczestnicy LM/LE/LK 2026/27 + kluby z eliminacji) — dostęp do danych zebranych przez
// scripts/kluby-europejskie (README tamże): kadry (zgłoszenia UEFA + en.wikipedia + Wikidane), kariery zawodników, trenerzy
// i sztaby, stadiony (Wikidane + otoczenie OSM), dane klubów, stroje 2026/27 (3 komplety z infoboksów en.wikipedii).
// Wszystko ŁADOWANE LENIWIE (import()) — paczka startowa gry tego nie zawiera. Brak danych w źródłach = pole puste.
// Każda osoba dostaje trwałe id → DNA (engine/dna.ts: dnaOsoby) — twarz, mimika, postura stałe między uruchomieniami.
import { kadraBezPowtorzen, klubTwarzyUefa, wypozyczonyZUefa } from "../klubyUefa/przynaleznosc";
import { dnaOsoby } from "../dna";
import type { KlubEuropejski, KompletEuro, StrojeEuro, ZawodnikKlubuEuro, OsobaKlubuEuro } from "../../data/kluby-europejskie/typy";
import type { HistoriaZawodnikaEuro, OsobaSztabuEuro, SzczegolyKlubuEuro, WierszKadryEuro } from "../../data/kluby-europejskie/typyRealne";

export type { HistoriaZawodnikaEuro, OsobaSztabuEuro, SzczegolyKlubuEuro };

/** Zawodnik w podglądzie: dane realne + trwałe id i DNA wyglądu. */
export interface ZawodnikEuro extends ZawodnikKlubuEuro { id: string; dna: number; wiek?: number; kapitan?: boolean; wypozyczonyZ?: string }
export interface OsobaEuro extends OsobaKlubuEuro { id: string; dna: number; rola: string }
export interface KlubEuroPelny extends KlubEuropejski {
  szczegoly?: SzczegolyKlubuEuro;
  zawodnicy: ZawodnikEuro[];
  ludzie: OsobaEuro[]; // trener, prezes, sztab — z DNA
}

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\b(fc|fk|sk|sc|cf|ac|afc|nk|kf|ks|cd|f\.c\.|club)\b/g, "").replace(/[^a-z0-9]/g, "");

/** Wiek w dniu `dzis` (RRRR-MM-DD) z daty urodzenia. */
export function wiekNaDzien(dataUr: string | undefined, dzis: string): number | undefined {
  if (!dataUr || !/^\d{4}-\d{2}-\d{2}$/.test(dataUr)) return undefined;
  const [r, m, d] = dataUr.split("-").map(Number), [R, M, D] = dzis.split("-").map(Number);
  return R - r - (M < m || (M === m && D < d) ? 1 : 0);
}

let bazaP: Promise<{ lista: KlubEuropejski[]; poNazwie: Map<string, string> }> | null = null;
/** Baza klubów (ranking UEFA, moduł generatora pucharów) + uzupełnienia (także kluby spoza bazy). */
function baza() {
  return (bazaP ??= Promise.all([import("../../data/kluby-europejskie"), import("../../data/kluby-europejskie/uzupelnienia")]).then(([m, u]) => {
    const lista = [...m.klubyEuropejskie()];
    const znane = new Set(lista.map((k) => k.id));
    for (const x of u.UZUPELNIENIA) if (!znane.has(x.id) && x.nazwa && x.kraj) lista.push({ punkty: [-1, -1, -1, -1, -1], sila: 50, nazwaUefa: x.nazwa, ...x } as KlubEuropejski);
    const poNazwie = new Map<string, string>();
    for (const k of lista) for (const n of [k.nazwa, k.nazwaUefa, k.id.slice(4)]) if (n && !poNazwie.has(norm(n))) poNazwie.set(norm(n), k.id);
    return { lista, poNazwie };
  }));
}

/** Id klubu po nazwie (polskiej z gry, UEFA albo id) — także rywale z dawnego data/europa-kluby.ts. */
export async function idKlubuEuro(nazwa: string): Promise<string | null> {
  const b = await baza();
  if (b.lista.some((k) => k.id === nazwa)) return nazwa;
  const n = norm(nazwa);
  return b.poNazwie.get(n) ?? [...b.poNazwie].find(([k]) => k.length > 4 && (k.includes(n) || n.includes(k)))?.[1] ?? null;
}

let kadryP: Promise<Record<string, WierszKadryEuro[]>> | null = null;
let szczP: Promise<Record<string, SzczegolyKlubuEuro>> | null = null;
let histP: Promise<Record<string, HistoriaZawodnikaEuro>> | null = null;
const kadry = () => (kadryP ??= import("../../data/kluby-europejskie/kadry").then((m) => m.KADRY));
const szczegoly = () => (szczP ??= import("../../data/kluby-europejskie/szczegoly").then((m) => m.SZCZEGOLY));
const historie = () => (histP ??= import("../../data/kluby-europejskie/historia").then((m) => m.HISTORIA));

/** Kadra klubu w formacie wspólnym (typy.ts) — dla generatora pucharów europejskich (protokół 23, siła z realnych zawodników). */
export async function kadraKlubuEuro(id: string): Promise<ZawodnikKlubuEuro[]> {
  const w = (await kadry())[id] ?? [];
  return kadraBezPowtorzen(id, w).map(([imie, nazwisko, dataUr, kraj, pozycja, pozS, numer, wzrost, waga]) => ({
    imie, nazwisko, pozycja, ...(dataUr ? { dataUr } : {}), ...(kraj ? { kraj } : {}), ...(pozS ? { pozycjaSzczegolowa: pozS } : {}),
    ...(numer ? { numer } : {}), ...(wzrost ? { wzrost } : {}), ...(waga ? { waga } : {}),
  }));
}

/** Kadra klubu-gościa (mecz z klubem gracza): kadra + kariery (historia.ts, leniwie) + kapitanowie — dla generatorPucharowEuropejskich/gra.ts. */
export async function kadraGosciaEuro(id: string): Promise<{ kadra: ZawodnikKlubuEuro[]; kapitanowie: string[] }> {
  const [kd, h, sz] = await Promise.all([kadraKlubuEuro(id), historie().catch(() => ({} as Record<string, HistoriaZawodnikaEuro>)), szczegoly().catch(() => ({} as Record<string, SzczegolyKlubuEuro>))]);
  const { historiaZWierszy } = await import("./gosc");
  const kadra = kd.map((z) => { const x = h[`${id}|${z.nazwisko}|${z.dataUr ?? ""}`]; return x?.h.length ? { ...z, historia: historiaZWierszy(x.h) } : z; });
  const kapitanowie = Object.entries(sz[id]?.uwagiKadry ?? {}).filter(([, u]) => u.kapitan).map(([k]) => k);
  return { kadra, kapitanowie };
}

/** Trwałe id osoby klubu zagranicznego (podstawa DNA). */
export const idOsobyEuro = (klubId: string, o: { nazwisko: string; imie?: string; dataUr?: string }) => `euro:${klubId}:${o.nazwisko}:${o.dataUr || o.imie || ""}`;

/** Pełny klub: baza + uzupełnienia + kadra + szczegóły, z DNA każdej osoby. `dzis` — data gry (wiek zawodników). */
export async function wczytajKlubEuro(idLubNazwa: string, dzis = "2026-07-01"): Promise<KlubEuroPelny | null> {
  const id = await idKlubuEuro(idLubNazwa);
  if (!id) return null;
  const [b, sz, kd] = await Promise.all([baza(), szczegoly(), kadraKlubuEuro(id)]);
  const k = b.lista.find((x) => x.id === id);
  if (!k) return null;
  const s = sz[id];
  const zawodnicy: ZawodnikEuro[] = kd.map((z) => {
    const zid = idOsobyEuro(id, z);
    const uw = s?.uwagiKadry?.[`${z.nazwisko}|${z.dataUr ?? ""}`];
    const wz = wypozyczonyZUefa(id, z);
    return { ...z, id: zid, dna: dnaOsoby(z.pozycja === "BR" ? "bramkarz" : "zawodnik", idOsobyEuro(klubTwarzyUefa(id, z), z)), ...(wz ? { wypozyczonyZ: wz } : {}), wiek: wiekNaDzien(z.dataUr, dzis), ...(uw ?? {}) };
  });
  const ludzie: OsobaEuro[] = [];
  const dodaj = (o: OsobaKlubuEuro | OsobaSztabuEuro | undefined, rola: string, r: "trener" | "prezes" | "sztab") => {
    if (!o?.nazwisko) return;
    const oid = idOsobyEuro(id, o);
    if (ludzie.some((x) => x.id === oid)) return;
    ludzie.push({ ...o, id: oid, rola, dna: dnaOsoby(r, oid) });
  };
  dodaj(k.trener, "Trener", "trener");
  dodaj(k.prezes, "Prezes", "prezes");
  for (const o of s?.sztab ?? []) dodaj(o, ROLE[o.rola.toLowerCase()] ?? o.rola, "sztab");
  return { ...k, szczegoly: s, zawodnicy, ludzie };
}

/** Kariera zawodnika (lista klubów z latami, meczami, golami) — Wikidane. */
export async function historiaZawodnikaEuro(klubId: string, z: { nazwisko: string; dataUr?: string }): Promise<HistoriaZawodnikaEuro | null> {
  return (await historie())[`${klubId}|${z.nazwisko}|${z.dataUr ?? ""}`] ?? null;
}

/** Otoczenie stadionu z OSM (format binarny jak src/data/otoczenieOsm.ts) — do sceny 3D. */
export async function otoczenieStadionuEuro(id: string): Promise<string | null> {
  return (await import("../../data/kluby-europejskie/otoczenie")).OTOCZENIE_EURO[id] ?? null;
}

// ——— stroje → generator strojów 3D (src/ui/three/stroj3d.ts, wzorStroju.ts) ———
export type WzorGry = "jednolity" | "pasy" | "rekaw" | "poziome" | "szarfa" | "polowki" | "szachownica" | "prazki" | "pasPiers" | "pasSrodek" | "pasSzeroki" | "gradient";
const WZOR: Record<NonNullable<KompletEuro["wzor"]>, WzorGry> = { gladki: "jednolity", pasy: "pasy", pasyPoziome: "poziome", polowki: "polowki", szarfa: "szarfa", kratka: "szachownica", rekawy: "rekaw", prazki: "prazki", pasPiers: "pasPiers", pasSrodek: "pasSrodek", pasSzeroki: "pasSzeroki", gradient: "gradient" };
/** Komplet w formacie generatora strojów gry (OpcjeStroju3D bez numeru/nazwiska/herbu/sponsorów). */
export interface KompletGry { nazwa: string; baza: string; dodatek: string; wzor: WzorGry; spodenki: string; getry: string; /** krój z danych ("okragly" | "v" | …) albo kod generatora kołnierzy („K1.…”) */ kolnierz?: string; /** krój z danych (podpowiedź generatora kołnierzy) */ kolnierzDane?: string; /** rola kompletu (kołnierze) */ rolaK?: "dom" | "wyj" | "trzeci"; zrodlo: "realny" | "generowany" }
const ciemny = (h: string) => { const x = parseInt(h.slice(1), 16); return ((x >> 16) & 255) * 0.299 + ((x >> 8) & 255) * 0.587 + (x & 255) * 0.114 < 128; };
export function kompletDoGry(c: KompletEuro, nazwa: string): KompletGry {
  const dodatek = c.kolor2 ?? (c.spodenki !== c.koszulka ? c.spodenki : ciemny(c.koszulka) ? "#ffffff" : "#111111");
  return { nazwa, baza: c.koszulka, dodatek, wzor: c.wzor ? WZOR[c.wzor] : "jednolity", spodenki: c.spodenki, getry: c.getry, ...(c.kolnierz ? { kolnierz: c.kolnierz } : {}), zrodlo: "realny" };
}
/** Komplety z pola (domowy, wyjazdowy, trzeci) — tylko realne; brak w źródle = brak kompletu. */
export function kompletyPola(st: StrojeEuro | undefined): KompletGry[] {
  if (!st) return [];
  const s = st.sezon ? ` ${st.sezon}` : "";
  return ([["domowy", "Domowy"], ["wyjazdowy", "Wyjazdowy"], ["trzeci", "Trzeci"]] as const)
    .filter(([k]) => st[k]).map(([k, n]) => kompletDoGry(st[k]!, (st[k]!.opis ?? n + s)));
}
/** Stroje bramkarskie — realne (artykuł sezonowy en.wikipedii), gdy źródło je podaje; inaczej pusto (podgląd bierze wtedy generator gry). */
export function kompletyBramkarzy(st: StrojeEuro | undefined): KompletGry[] {
  return (st?.bramkarz ?? []).map((c, i) => kompletDoGry(c, c.opis ?? `Bramkarski${i ? ` (${i + 1})` : ""}`));
}

const ROLE: Record<string, string> = {
  "head coach": "Trener", manager: "Trener", "assistant coach": "Asystent trenera", "assistant manager": "Asystent trenera", "assistant head coach": "Asystent trenera",
  "assistant coaches": "Asystent trenera", "first-team coach": "Trener drużyny", "goalkeeper coach": "Trener bramkarzy", "goalkeeping coach": "Trener bramkarzy",
  "fitness coach": "Trener przygotowania fizycznego", "fitness coaches": "Trener przygotowania fizycznego", "physiotherapist": "Fizjoterapeuta", "physiotherapists": "Fizjoterapeuta",
  "team doctor": "Lekarz", "club doctor": "Lekarz", "team doctors": "Lekarz", doctor: "Lekarz", "match analyst": "Analityk", analyst: "Analityk", "video analyst": "Analityk wideo",
  "head analyst": "Główny analityk", "sporting director": "Dyrektor sportowy", "technical director": "Dyrektor techniczny", "team manager": "Kierownik drużyny",
  "kit manager": "Kierownik sprzętu", "chief scout": "Szef skautingu", "head of scouting": "Szef skautingu", "rehabilitation coach": "Trener rehabilitacji",
  "conditioning coach": "Trener przygotowania motorycznego", "nutritionist": "Dietetyk", "psychologist": "Psycholog",
};
/** Rola sztabu po polsku: słownik, a dla pozostałych (kilkaset wariantów w źródłach) — złożenie z rdzenia funkcji i przedrostka. */
const RDZEN: [RegExp, string][] = [
  [/goal ?keep(?:er|ing|ers)?|\bgk\b/, "Trener bramkarzy"],
  [/set.?piece/, "Trener stałych fragmentów gry"], [/throw.?in/, "Trener wyrzutów z autu"],
  [/s&c|strength|conditioning|power/, "Trener przygotowania motorycznego"],
  [/fitness|physical|athletic/, "Trener przygotowania fizycznego"],
  [/rehab|reconditioning/, "Trener rehabilitacji"],
  [/physio|osteopath/, "Fizjoterapeuta"], [/masseur|massage/, "Masażysta"],
  [/doctor|medical|medic/, "Lekarz"], [/nutrition|dietit|food/, "Dietetyk"],
  [/psycholog/, "Psycholog"], [/mental/, "Trener mentalny"],
  [/video/, "Analityk wideo"], [/data/, "Analityk danych"], [/analys|analyst|analysis|opposition/, "Analityk"],
  [/scout|recruit|talent/, "Skaut"], [/kit ?m[ae]n|kit manager|equipment/, "Kierownik sprzętu"],
  [/liaison|team manager|operations manager/, "Kierownik drużyny"],
  [/director of football|sporting director|sports? director|director of sport|football operations/, "Dyrektor sportowy"],
  [/technical director|technical manager/, "Dyrektor techniczny"],
  [/finance/, "Dyrektor finansowy"], [/marketing|commercial/, "Dyrektor marketingu"],
  [/general director|managing director|general manager|ceo|chief executive/, "Dyrektor generalny"],
  [/performance|sports science/, "Specjalista przygotowania"],
  [/individual|development/, "Trener indywidualny"],
  [/assistant (?:head )?(?:coach|manager)|assistent|technical assistant/, "Asystent trenera"],
  [/head coach|^manager$/, "Trener"], [/coach|trainer/, "Trener drużyny"], [/manager/, "Kierownik"],
];
const POLSKIE = new Set<string>();
export function rolaPl(r: string): string {
  if (!POLSKIE.size) { for (const v of Object.values(ROLE)) POLSKIE.add(v); for (const [, v] of RDZEN) POLSKIE.add(v); for (const v of ["Prezes", "Członek sztabu", "Kierownik"]) POLSKIE.add(v); }
  if (POLSKIE.has(r) || /—\s*szef działu$|\(asystent\)$/.test(r)) return r; // już po polsku (ludzie[] z wczytajKlubEuro)
  const n = r.toLowerCase().replace(/\((?:e?s|assistance)\)|:/g, "").trim();
  if (ROLE[n]) return ROLE[n];
  const pierwsza = n.split(/\s*(?:\/|&| and |;)\s*/)[0] || n;
  for (const kand of [pierwsza, n]) {
    const t = RDZEN.find(([w]) => w.test(kand))?.[1];
    if (t) {
      if (/^(?:head of|head|chief|lead|senior)\b/.test(kand) && !/^Trener$|^Asystent/.test(t)) return `${t} — szef działu`;
      if (/^assistant\b/.test(kand) && !/^Asystent/.test(t)) return `${t} (asystent)`;
      return t;
    }
  }
  return "Członek sztabu";
}

/** Statystyka pokrycia (tester, raport). */
export async function pokrycieEuro() {
  const [b, kd, sz, h] = await Promise.all([baza(), kadry(), szczegoly(), historie()]);
  const uz = (await import("../../data/kluby-europejskie/uzupelnienia")).UZUPELNIENIA;
  const ot = (await import("../../data/kluby-europejskie/otoczenie")).OTOCZENIE_EURO;
  return { baza: b.lista, uzupelnienia: uz, kadry: kd, szczegoly: sz, historia: h, otoczenie: ot };
}
