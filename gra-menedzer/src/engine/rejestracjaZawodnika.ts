// Rejestracja nowego zawodnika w systemie PZPN (łatka 1.12) — JEDEN moduł dla kariery zawodnika (kreator kariery) i kariery
// menedżera („Stwórz zawodnika” w składzie, zawodnicy tworzeni w kreatorze klubu). Wynik zapisuje się przy zawodniku
// (Zawodnik.rejestracja) i zasila Extranet (engine/extranet.ts: karta — potwierdzenie i badania).
//
// Realia (stan 2026/27):
//  • Zgłoszenie w Extranecie PZPN: klub zakłada profil zawodnika i składa wniosek o potwierdzenie przynależności; potwierdza
//    właściwy związek (ZPN — rozgrywki wojewódzkie, PZPN — centralne). Bez potwierdzenia zawodnik nie jest uprawniony do gry.
//  • Badania lekarskie: orzeczenie lekarza (medycyna sportowa) — bez ważnego orzeczenia nie można wpisać do protokołu
//    (rozporządzenie MZ, Dz.U. 2019 poz. 395; ważność jak w engine/extranet.ts: 12 mies., do 16. r.ż. 6 mies.). U-23 — bez opłat (NFZ).
//  • Niepełnoletni: deklaracja/umowa podpisana także przez rodzica lub opiekuna prawnego (uchwała PZPN o statusie zawodników).
//  • Kategorie wiekowe 2026/27 (regulaminy ZPN, np. K-PZPN zał. 1B 2026/27): U-19 rocznik 2008 (A1), U-18 2009 (A2), U-17 2010 (B1),
//    U-16 2011 (B2), U-15 2012 (C1), U-14 2013 (C2), U-13 2014 (D1), U-12 2015 (D2) — kategoria U-N = rocznik (rok końca sezonu − N).
//  • Klub macierzysty: pierwszy polski klub, w którym zawodnik był zarejestrowany (ważny przy ekwiwalencie za wyszkolenie).
// UPROSZCZENIA GRY: potwierdzenie przez związek następnego dnia (ZPN) albo po 2 dniach (PZPN); nr profilu w Extranecie generowany
// (fikcyjny, z DNA osoby). Idol zawodnika — zawsze fikcyjna postać świata gry (bez prawdziwych osób).
import type { StanGry, Zawodnik } from "./types";
import { haszDna, losDna } from "./dna";
import { ocenNapis, type NapisKoszulki } from "./napisKoszulki";

export interface SmaczkiZawodnika {
  /** miejscowość pochodzenia */ pochodzenie?: string;
  /** pierwszy klub / gdzie zaczynał (podwórko, orlik, UKS…) */ pierwszyKlub?: string;
  /** ulubiony numer (1–99) */ ulubionyNumer?: number;
  /** idol — fikcyjna legenda świata gry */ idol?: string;
}
export interface DaneRejestracji extends SmaczkiZawodnika {
  /** badania lekarskie przed zgłoszeniem (inaczej: zgłoszenie od razu, badania do zrobienia przed pierwszym meczem) */ badania?: boolean;
  /** zgoda rodzica / opiekuna prawnego (wymagana < 18 lat) */ zgodaRodzica?: boolean;
}
export interface RejestracjaZawodnika extends SmaczkiZawodnika {
  nrExtranet: string; sezon: number; rocznik: number;
  kategoria: string; /** oznaczenie UEFA (A1, B1…) albo „senior” */ oznaczenie: string;
  klubMacierzysty: string; organ: "ZPN" | "PZPN";
  zgodaRodzica: boolean | null; badania: boolean;
  /** dni do potwierdzenia przez związek (od zgłoszenia) */ dniPotwierdzenia: number;
}
export interface KrokRejestracji { id: string; tytul: string; opis: string; ok: boolean; wymagany: boolean }

/** Kategoria wiekowa w sezonie `sezon` (np. 2026 = sezon 2026/27) dla rocznika. */
export function kategoriaWiekowa(rocznik: number, sezon: number): { kategoria: string; oznaczenie: string; u: number | null } {
  const u = sezon + 1 - rocznik;
  if (u > 19) return { kategoria: "senior", oznaczenie: "senior", u: null };
  const NAZWY: Record<number, [string, string]> = {
    19: ["junior starszy (U-19)", "A1"], 18: ["junior starszy (U-18)", "A2"], 17: ["junior młodszy (U-17)", "B1"], 16: ["junior młodszy (U-16)", "B2"],
    15: ["trampkarz starszy (U-15)", "C1"], 14: ["trampkarz młodszy (U-14)", "C2"], 13: ["młodzik starszy (U-13)", "D1"], 12: ["młodzik młodszy (U-12)", "D2"],
    11: ["orlik (U-11)", "E1"], 10: ["orlik (U-10)", "E2"], 9: ["żak (U-9)", "F1"], 8: ["żak (U-8)", "F2"],
  };
  const [kategoria, oznaczenie] = NAZWY[Math.max(8, u)] ?? ["skrzat (U-7)", "G"];
  return { kategoria, oznaczenie, u };
}

const rocznikZ = (z: Pick<Zawodnik, "dataUr" | "wiek">, sezon: number) => { const m = /(\d{4})$/.exec(z.dataUr ?? ""); return m ? +m[1] : sezon - z.wiek; };

/** Fikcyjne legendy świata gry (idole) — wymyślone postacie, nie przypominają prawdziwych piłkarzy. */
const IDOL_IMIONA = ["Bronisław", "Teodor", "Zenon", "Ludwik", "Wawrzyniec", "Hieronim", "Florian", "Kazimierz", "Ignacy", "Bonifacy", "Seweryn", "Medard"];
const IDOL_NAZWISKA = ["Grzywaczewski", "Ostrowiecki", "Malinowiak", "Dziewulski", "Korbaczyński", "Wierzbołowicz", "Strzemieński", "Pawłowiec", "Zagajewski", "Brzezowski", "Kalinowiak", "Rosochacki"];
const IDOL_PRZYDOMKI = ["„Armata”", "„Profesor”", "„Zając”", "„Dyrygent”", "„Mur”", "„Czarodziej”"];
export function propozycjeIdoli(ziarno: string, ile = 4): string[] {
  const r = losDna(haszDna(`idol:${ziarno}`)); const out: string[] = [];
  for (let i = 0; out.length < ile && i < 40; i++) {
    const t = `${IDOL_IMIONA[Math.floor(r() * IDOL_IMIONA.length)]} ${r() < 0.35 ? IDOL_PRZYDOMKI[Math.floor(r() * IDOL_PRZYDOMKI.length)] + " " : ""}${IDOL_NAZWISKA[Math.floor(r() * IDOL_NAZWISKA.length)]}`;
    if (!out.includes(t)) out.push(t);
  }
  return out;
}
export const PIERWSZE_KLUBY = ["podwórko pod blokiem", "boisko Orlik", "UKS przy szkole", "szkółka piłkarska", "LZS we wsi", "turnieje dzikich drużyn"];

/** Kroki rejestracji (do pokazania w kreatorze) i ich spełnienie. */
export function krokiRejestracji(z: Pick<Zawodnik, "wiek" | "dataUr" | "imie" | "nazwisko">, d: DaneRejestracji, ctx: { sezon: number; poziom: number; klub: string }): KrokRejestracji[] {
  const kat = kategoriaWiekowa(rocznikZ(z, ctx.sezon), ctx.sezon);
  const maloletni = z.wiek < 18, centralny = ctx.poziom <= 4;
  return [
    { id: "profil", tytul: "Profil w Extranecie PZPN", opis: `Klub ${ctx.klub} zakłada profil zawodnika (imię, nazwisko, data urodzenia, obywatelstwo, zdjęcie do legitymacji).`, ok: !!z.imie.trim() && !!z.nazwisko.trim(), wymagany: true },
    { id: "kategoria", tytul: `Kategoria: ${kat.kategoria}`, opis: kat.u == null ? "Rocznik seniorski — gra w drużynie seniorów." : `Rocznik ${rocznikZ(z, ctx.sezon)} — oznaczenie UEFA ${kat.oznaczenie}; w seniorach może grać od ukończenia 15 lat (za zgodą lekarza i rodzica).`, ok: true, wymagany: true },
    { id: "zgoda", tytul: "Zgoda rodzica / opiekuna", opis: maloletni ? "Zawodnik niepełnoletni — deklarację gry podpisuje też rodzic albo opiekun prawny." : "Zawodnik pełnoletni — podpisuje sam.", ok: !maloletni || !!d.zgodaRodzica, wymagany: maloletni },
    { id: "badania", tytul: "Badania lekarskie", opis: d.badania ? `Orzeczenie lekarza medycyny sportowej przed zgłoszeniem — od razu uprawniony${z.wiek < 23 ? " (do 23 lat bez opłat — NFZ)" : ""}.` : "Zgłoszenie od razu, badania do zrobienia w Extranecie — bez nich nie wpiszesz go do protokołu.", ok: true, wymagany: false },
    { id: "potwierdzenie", tytul: `Potwierdzenie: ${centralny ? "PZPN" : "wojewódzki ZPN"}`, opis: centralny ? "Szczebel centralny — potwierdza PZPN (zwykle w 2 dni)." : "Wniosek trafia do Wydziału Gier ZPN — potwierdzenie następnego dnia.", ok: true, wymagany: true },
    { id: "macierzysty", tytul: "Klub macierzysty", opis: `${ctx.klub} — pierwszy klub zawodnika w Polsce (liczy się przy ekwiwalencie za wyszkolenie).`, ok: true, wymagany: true },
  ];
}

/** Błędy rejestracji (pusta lista = można zarejestrować). */
export function walidujRejestracje(z: Pick<Zawodnik, "wiek">, d: DaneRejestracji): string[] {
  const b: string[] = [];
  if (z.wiek < 18 && !d.zgodaRodzica) b.push("Zawodnik niepełnoletni — potrzebna zgoda rodzica lub opiekuna prawnego (zaznacz w kroku rejestracji).");
  if (d.ulubionyNumer != null && !(Number.isInteger(d.ulubionyNumer) && d.ulubionyNumer >= 1 && d.ulubionyNumer <= 99)) b.push("Ulubiony numer od 1 do 99.");
  for (const [k, t] of [["pochodzenie", d.pochodzenie], ["pierwszyKlub", d.pierwszyKlub], ["idol", d.idol]] as const)
    if (t != null && (t.length > 40 || /[<>{}]/.test(t))) b.push(`Pole „${k}”: najwyżej 40 znaków, bez znaków specjalnych.`);
  return b;
}

/** Rejestruje zawodnika (mutuje z.rejestracja; karta w Extranecie powstaje w engine/extranet.nowaKarta z tych danych).
 *  Deterministyczne: nr profilu i daty z DNA osoby i sezonu. */
export function zarejestrujZawodnika(s: StanGry, z: Zawodnik, d: DaneRejestracji): RejestracjaZawodnika {
  const k = z.klubId ? s.kluby[z.klubId] : s.kluby[s.mojKlub];
  const rocznik = rocznikZ(z, s.sezon), kat = kategoriaWiekowa(rocznik, s.sezon);
  const centralny = (k?.poziom ?? 9) <= 4;
  const nr = String(1_000_000 + (haszDna(`extranet:${z.dna ?? z.id}:${z.imie}:${z.nazwisko}`) % 8_999_999));
  const czysty = (t?: string) => (t ?? "").trim().replace(/\s+/g, " ").slice(0, 40) || undefined;
  const rej: RejestracjaZawodnika = {
    nrExtranet: nr, sezon: s.sezon, rocznik, kategoria: kat.kategoria, oznaczenie: kat.oznaczenie,
    klubMacierzysty: z.rejestracja?.klubMacierzysty ?? z.wychowanek ?? k?.nazwa ?? "—", organ: centralny ? "PZPN" : "ZPN",
    zgodaRodzica: z.wiek < 18 ? !!d.zgodaRodzica : null, badania: !!d.badania, dniPotwierdzenia: centralny ? 2 : 1,
    pochodzenie: czysty(d.pochodzenie), pierwszyKlub: czysty(d.pierwszyKlub), idol: czysty(d.idol),
    ulubionyNumer: d.ulubionyNumer != null && d.ulubionyNumer >= 1 && d.ulubionyNumer <= 99 ? Math.round(d.ulubionyNumer) : undefined,
  };
  for (const kk of Object.keys(rej) as (keyof RejestracjaZawodnika)[]) if (rej[kk] === undefined) delete rej[kk];
  z.rejestracja = rej;
  return rej;
}

/** Wpis do skrzynki/dziennika po rejestracji (ten sam tekst w obu trybach). */
export function opisRejestracji(z: Zawodnik): string {
  const r = z.rejestracja; if (!r) return "";
  return `📋 Extranet: ${z.imie} ${z.nazwisko} zgłoszony (profil nr ${r.nrExtranet}, ${r.kategoria}${r.oznaczenie !== "senior" ? ` ${r.oznaczenie}` : ""}). ${r.organ === "PZPN" ? "PZPN" : "Wydział Gier ZPN"} potwierdzi zgłoszenie ${r.dniPotwierdzenia === 1 ? "jutro" : `w ${r.dniPotwierdzenia} dni`}.${r.zgodaRodzica ? " Zgoda rodzica w aktach klubu." : ""}${r.badania ? " Orzeczenie lekarskie dołączone." : " Brak badań — umów je, zanim wpiszesz go do protokołu."}`;
}

// ——— wspólne zakończenie tworzenia zawodnika (JEDEN SILNIK: kreator kariery zawodnika i menedżer tworzący piłkarza) ———
/** Błędy rejestracji i napisu na koszulce dla nowego zawodnika (poziom = liga klubu: przepisy szczebla o napisach). */
export function walidujNowegoZawodnika(z: Pick<Zawodnik, "wiek" | "imie" | "nazwisko">, d: DaneRejestracji | undefined, napis: NapisKoszulki | undefined, poziom: number): string[] {
  const b = d ? walidujRejestracje(z, d) : [];
  if (napis) { const o = ocenNapis(z, napis, poziom); if (!o.dozwolony) b.push(...o.bledy.map((x) => `Napis na koszulce: ${x}`)); }
  return b;
}
/** Rejestracja w Extranecie + napis na koszulce dla świeżo utworzonego zawodnika. Zwraca wpis do dziennika/skrzynki ("" bez rejestracji). */
export function przyjmijNowegoZawodnika(s: StanGry, z: Zawodnik, o: { rejestracja?: DaneRejestracji; napis?: NapisKoszulki }): string {
  if (o.napis && o.napis.typ !== "nazwisko") z.napisKoszulki = { typ: o.napis.typ, ...(o.napis.tekst?.trim() ? { tekst: o.napis.tekst.trim() } : {}) };
  if (!o.rejestracja) return "";
  zarejestrujZawodnika(s, z, o.rejestracja);
  return opisRejestracji(z);
}
