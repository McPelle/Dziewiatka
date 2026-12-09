// Trenerzy grup młodzieżowych (#1157 A, część sztabu #1153): I trener i asystenci KAŻDEJ grupy, którą klub ma w grze
// (U-19, U-17, U-15 oraz grupy dziecięce z akademii: młodziki, orliki, żaki, skrzaty — akademia/certyfikacja.druzynyDzieciece).
// Bez duplikatu: tam, gdzie moduł lista2Reszta prowadzi trenerów objętych wymogami licencyjnymi (Ekstraklasa / CLJ), I trener
// grupy jest TĄ SAMĄ osobą (id, DNA, licencja); tu dochodzą asystenci i grupy spoza tamtego modułu. Stan: s.personel.kadraAkademii.
// Realia (tylko komentarz):
// • Podręcznik Licencyjny Ekstraklasy 2026/27 P.11: U-17–U-19 i rezerwy UEFA Elite Youth A lub UEFA A, U-15 UEFA Youth B lub A,
//   U-10–U-13 co najmniej UEFA C; P.13: trener bramkarzy drużyn młodzieżowych UEFA Goalkeeper B (lista2Reszta/index.ts #161);
// • Program Certyfikacji Szkółek PZPN (akademia/realia.ts): I trener skrzatów i żaków min. UEFA C, orlików i młodzików
//   min. UEFA B (poziom srebrny i złoty); zaświadczenie o niekaralności, umowa z każdym trenerem;
// • niższe ligi: trenerzy grup często na pół etatu (nauczyciele WF, studenci AWF, rodzice-wolontariusze z Grassroots C).
import { druzynyDzieciece } from "../akademia/certyfikacja";
import { zarejestrujWplywSztabuAkademii } from "../akademia/rozwoj";
import { Los } from "../generatorSwiata/los";
import type { LicencjaTrenera } from "../lista2Reszta/typy";
import type { StanGry, Zawodnik } from "../types";
import { odm } from "../losuj";
import { kontekstKlubu, nowyCzlonek } from "./osoby";
import type { StanPersonelu } from "./typy";

export type GrupaMlodziezowa = "U19" | "U17" | "U15" | "U13" | "U11" | "U9" | "U7";
export const GRUPY: { kod: GrupaMlodziezowa; nazwa: string; wiek: [number, number]; kat: string }[] = [
  { kod: "U19", nazwa: "Juniorzy starsi (U-19)", wiek: [17, 19], kat: "A" },
  { kod: "U17", nazwa: "Juniorzy młodsi (U-17)", wiek: [15, 16], kat: "B" },
  { kod: "U15", nazwa: "Trampkarze (U-15)", wiek: [13, 14], kat: "C" },
  { kod: "U13", nazwa: "Młodziki (U-13)", wiek: [11, 12], kat: "D" },
  { kod: "U11", nazwa: "Orliki (U-11)", wiek: [9, 10], kat: "E" },
  { kod: "U9", nazwa: "Żaki (U-9)", wiek: [7, 8], kat: "F" },
  { kod: "U7", nazwa: "Skrzaty (U-7)", wiek: [5, 6], kat: "G" },
];
const RANGA: Record<LicencjaTrenera, number> = { "Grassroots C": 0, "UEFA C": 1, "UEFA B": 2, "UEFA Youth B": 3, "UEFA A": 4, "UEFA Elite Youth A": 5, "UEFA PRO": 6 };
const DRABINA: LicencjaTrenera[] = ["Grassroots C", "UEFA C", "UEFA B", "UEFA Youth B", "UEFA A", "UEFA Elite Youth A"];

export interface TrenerGrupy {
  id: string; imie: string; nazwisko: string; plec: "M" | "K"; dna: number; wiek: number;
  grupa: GrupaMlodziezowa; funkcja: "trener" | "asystent" | "bramkarzy";
  licencja: LicencjaTrenera; q: number; od: number; pensja: number; forma: "etat" | "zlecenie" | "spolecznie";
  smaczki: string[];
  /** ta sama osoba co w lista2Reszta (I trener grupy objętej wymogami) */ l2r?: boolean;
  kurs?: { licencja: LicencjaTrenera; dni: number; koszt: number };
}

/** Grupy, które klub ma w grze (deterministycznie ze szczebla, liczności roczników i klucza klubu). */
export function grupyKlubu(s: StanGry, klubId: string): GrupaMlodziezowa[] {
  const k = s.kluby[klubId]; if (!k) return [];
  const los = new Los("grupy-mlodz", klubId);
  const out: GrupaMlodziezowa[] = [];
  const p = k.poziom;
  if (p <= 4 || los.szansa(p <= 6 ? 0.65 : 0.3)) out.push("U19");
  if (p <= 4 || los.szansa(p <= 6 ? 0.75 : 0.35)) out.push("U17");
  if (p <= 5 || los.szansa(p <= 6 ? 0.8 : 0.45)) out.push("U15");
  let dz: ReturnType<typeof druzynyDzieciece> = [];
  try { dz = druzynyDzieciece(k); } catch { /* stary zapis */ }
  const ma = (kod: string) => dz.some((d) => d.kod.startsWith(kod) && d.druzyny > 0);
  if (ma("D") || p <= 3) out.push("U13");
  if (ma("E") || p <= 3) out.push("U11");
  if (ma("F") || p <= 2) out.push("U9");
  if (ma("G") || p <= 1) out.push("U7");
  return out;
}

/** Licencja wymagana od I trenera grupy (szczebel centralny — podręcznik licencyjny; reszta — certyfikacja PZPN / ZPN). */
export function wymaganaGrupy(s: StanGry, g: GrupaMlodziezowa): LicencjaTrenera {
  const k = s.kluby[s.mojKlub];
  const centralny = !!k && (k.poziom === 1 || (k.juniorPoziom ?? k.poziom) <= 2);
  const cert = s.akademiaKlubu?.klubId === s.mojKlub ? s.akademiaKlubu.cert.poziom : undefined;
  if (g === "U19" || g === "U17") return centralny ? "UEFA A" : (k?.poziom ?? 9) <= 4 ? "UEFA B" : "UEFA C";
  if (g === "U15") return centralny ? "UEFA Youth B" : (k?.poziom ?? 9) <= 4 ? "UEFA B" : "UEFA C";
  if (g === "U13" || g === "U11") return cert === "srebrny" || cert === "zloty" ? "UEFA B" : "UEFA C";
  return cert && cert !== "brak" ? "UEFA C" : "Grassroots C";
}
export const spelnia = (s: StanGry, t: Pick<TrenerGrupy, "grupa" | "licencja">) => RANGA[t.licencja] >= RANGA[wymaganaGrupy(s, t.grupa)] || (wymaganaGrupy(s, t.grupa) === "UEFA Youth B" && RANGA[t.licencja] >= 4);

const PENSJA: Record<LicencjaTrenera, number> = { "Grassroots C": 150, "UEFA C": 350, "UEFA B": 600, "UEFA Youth B": 750, "UEFA A": 1100, "UEFA Elite Youth A": 1400, "UEFA PRO": 2200 }; // zł/tydz., Ekstraklasa
const SMACZKI = [
  "Prowadzi ten rocznik od żaków — zna rodziców wszystkich chłopaków po imieniu.",
  "Na co dzień nauczyciel WF; po lekcjach prosto na orlik, w bagażniku siatka piłek.",
  "Student AWF — konspekty pisze na tablecie, rodzice mówią, że „trener jak z telewizji”.",
  "Były zawodnik klubu, w kronice ma zdjęcie z awansu sprzed lat.",
  "Po każdym turnieju wysyła rodzicom zdjęcie drużyny z medalami — nawet za czwarte miejsce.",
  "Wierzy, że najważniejsze w tym wieku są „dotknięcia piłki” — liczy je na każdym treningu.",
  "Zimą prowadzi zajęcia w szkolnej sali gimnastycznej, gdzie bramki to dwie ławeczki.",
  "Przywiózł z kursu Grassroots zestaw gier 3×3 i zakazał „stania w kolejce do strzału”.",
];

/** Kadra akademii klubu gracza (tworzona leniwie, dopełniana przy zmianie grup; I trenerzy z lista2Reszta — te same osoby). */
export function kadraAkademii(s: StanGry, st: StanPersonelu): TrenerGrupy[] {
  const k = s.kluby[st.klubId]; if (!k) return [];
  const kadra = (st.kadraAkademii ??= []);
  const grupy = grupyKlubu(s, k.id);
  const ctx = kontekstKlubu(k);
  const l2r = s.lista2Reszta?.akademia?.klubId === k.id ? s.lista2Reszta.akademia.trenerzy : [];
  const mapL2R: Partial<Record<GrupaMlodziezowa, string>> = { U19: "U19", U17: "U17", U15: "U15", U13: "U13", U11: "U10" };
  for (const g of grupy) {
    const t2 = l2r.find((t) => t.rola === mapL2R[g]);
    const jest = kadra.filter((t) => t.grupa === g);
    if (t2) {
      let t = jest.find((x) => x.l2r);
      if (!t) { kadra.filter((x) => x.grupa === g && x.funkcja === "trener").forEach((x) => { x.funkcja = "asystent"; }); t = { id: t2.id, imie: t2.imie, nazwisko: t2.nazwisko, plec: /a$/.test(t2.imie) ? "K" : "M", dna: t2.dna ?? 0, wiek: t2.wiek ?? 40, grupa: g, funkcja: "trener", licencja: t2.licencja, q: 3, od: s.sezon - 2, pensja: Math.round((t2.pensja ?? 3000) / 4.3), forma: "etat", smaczki: [], l2r: true }; kadra.push(t); }
      t.licencja = t2.licencja; // źródło prawdy o licencji: lista2Reszta (kursy, kary CLJ)
    } else if (!jest.some((x) => x.funkcja === "trener")) kadra.push(nowyTrenerGrupy(s, ctx, g, "trener", `${k.id}:${g}:t`));
    const ileAs = (k.poziom <= 1 ? 2 : k.poziom <= 3 ? 1 : k.poziom <= 5 ? (g === "U19" || g === "U17" ? 1 : 0) : 0) + (g === "U7" || g === "U9" ? 0 : 0);
    for (let i = kadra.filter((x) => x.grupa === g && x.funkcja === "asystent").length; i < ileAs; i++) kadra.push(nowyTrenerGrupy(s, ctx, g, "asystent", `${k.id}:${g}:a${i}`));
  }
  // grupy, których klub już nie ma — trenerzy odchodzą
  st.kadraAkademii = kadra.filter((t) => grupy.includes(t.grupa));
  return st.kadraAkademii;
}

function nowyTrenerGrupy(s: StanGry, ctx: ReturnType<typeof kontekstKlubu>, g: GrupaMlodziezowa, funkcja: TrenerGrupy["funkcja"], klucz: string): TrenerGrupy {
  const c = nowyCzlonek(s, ctx, "trenerRozwoju", `akad:${klucz}`, { forma: ctx.poziom <= 3 ? "etat" : ctx.poziom <= 5 ? "zlecenie" : "spolecznie" });
  const los = new Los("akad-tr", klucz);
  const wym = wymaganaGrupy(s, g);
  const iw = Math.max(0, DRABINA.indexOf(wym === "UEFA PRO" ? "UEFA Elite Youth A" : wym));
  // I trener na szczeblu centralnym zawsze spełnia wymóg (kryterium licencyjne A); niżej — zdarzają się braki
  const brak = funkcja === "trener" && ctx.poziom <= 3 ? 0 : los.szansa(ctx.poziom >= 6 ? 0.7 : 0.85) ? 0 : -1;
  const lic = DRABINA[Math.max(0, Math.min(DRABINA.length - 1, iw + brak + (funkcja === "asystent" ? -1 : 0) + (los.szansa(0.12) ? 1 : 0)))];
  const q = Math.max(1, Math.min(5, Math.round(1.5 + RANGA[lic] * 0.6 + los.f() * 1.5 - (ctx.poziom >= 6 ? 0.5 : 0))));
  const pz = [1, 0.55, 0.35, 0.2, 0.12, 0.08, 0.05, 0.04, 0.04][Math.max(0, Math.min(8, ctx.poziom - 1))];
  const forma: TrenerGrupy["forma"] = ctx.poziom <= 3 ? "etat" : ctx.poziom <= 5 ? "zlecenie" : los.szansa(0.5) ? "zlecenie" : "spolecznie";
  return {
    id: `akad:${klucz}`, imie: c.imie, nazwisko: c.nazwisko, plec: c.plec, dna: c.dna, wiek: Math.max(20, c.wiek - (funkcja === "asystent" ? 5 : 0)),
    grupa: g, funkcja, licencja: lic, q, od: c.od, forma, pensja: forma === "spolecznie" ? 0 : Math.max(40, Math.round((PENSJA[lic] * pz * (funkcja === "asystent" ? 0.6 : 1)) / 10) * 10),
    smaczki: los.szansa(0.7) ? [los.z(SMACZKI)] : [],
  };
}

/** Grupa juniora (wg wieku). */
export const grupaWieku = (wiek: number): GrupaMlodziezowa | undefined => GRUPY.find((g) => wiek >= g.wiek[0] && wiek <= g.wiek[1])?.kod ?? (wiek >= 17 && wiek <= 19 ? "U19" : undefined);

/** Mnożnik rozwoju juniora z kadry jego grupy (hak akademii): jakość I trenera, asystenci (malejąco), licencja wg wymogu. */
export function wplywGrupy(s: StanGry, z: Zawodnik): number {
  const st = s.personel?.klubId === s.mojKlub ? s.personel : undefined;
  const g = grupaWieku(z.wiek); if (!st?.kadraAkademii?.length || !g) return 1;
  const kadra = st.kadraAkademii.filter((t) => t.grupa === g && !t.kurs);
  const tr = kadra.find((t) => t.funkcja === "trener"); if (!tr) return 0.95; // grupa bez trenera — prowadzi ją ktoś „z doskoku”
  const as = kadra.filter((t) => t.funkcja === "asystent").map((t) => t.q).sort((a, b) => b - a);
  const m = 1 + (tr.q - 3) * 0.025 + as.reduce((a, q, i) => a + q * 0.004 * Math.pow(0.5, i), 0) + (spelnia(s, tr) ? 0.01 : -0.02);
  return Math.max(0.9, Math.min(1.12, m));
}

/** Kurs licencyjny trenera grupy (następny stopień drabiny); koszt wg licencji. */
export function kursTreneraGrupy(s: StanGry, id: string): string | null {
  const st = s.personel; const k = s.kluby[s.mojKlub];
  const t = st?.kadraAkademii?.find((x) => x.id === id); if (!t || !k) return "Nie ma takiej osoby.";
  if (t.l2r) return "Kursem tego trenera zarządzasz w sprawach akademii (licencje trenerów młodzieży).";
  if (t.kurs) return "Już jest na kursie.";
  const i = DRABINA.indexOf(t.licencja); const cel = DRABINA[i + 1]; if (!cel) return "Najwyższa licencja młodzieżowa.";
  const koszt = { "Grassroots C": 600, "UEFA C": 2500, "UEFA B": 7000, "UEFA Youth B": 7000, "UEFA A": 16000, "UEFA Elite Youth A": 16000, "UEFA PRO": 45000 }[cel];
  if (k.kasa < koszt) return `Klub nie ma ${koszt.toLocaleString("pl")} zł na kurs.`;
  k.kasa -= koszt;
  t.kurs = { licencja: cel, dni: cel === "UEFA C" ? 42 : cel === "UEFA B" || cel === "UEFA Youth B" ? 84 : 112, koszt };
  return null;
}

/** Dzień: kursy trenerów grup. Przełom sezonu: awanse trenerów między grupami i do pierwszej drużyny. */
export function dzienKadryAkademii(s: StanGry, st: StanPersonelu, wpis: (t: string) => void): void {
  for (const t of st.kadraAkademii ?? []) if (t.kurs && --t.kurs.dni <= 0) { t.licencja = t.kurs.licencja; t.q = Math.min(5, t.q + 1); t.kurs = undefined; wpis(`${t.imie} ${t.nazwisko} (${GRUPY.find((g) => g.kod === t.grupa)?.nazwa.toLowerCase()}) ${t.plec === "K" ? "zdała" : "zdał"} egzamin — licencja ${t.licencja}.`); }
}
export function awanseKadryAkademii(s: StanGry, st: StanPersonelu): string[] {
  const kadra = st.kadraAkademii ?? []; const out: string[] = [];
  const los = new Los("akad-awans", st.klubId, s.sezon);
  // asystent z wysoką jakością zostaje I trenerem młodszej grupy, I trener młodszej grupy — przechodzi z rocznikiem wyżej
  for (const g of ["U13", "U15", "U17"] as GrupaMlodziezowa[]) {
    const t = kadra.find((x) => x.grupa === g && x.funkcja === "trener" && !x.l2r);
    const wyzej = GRUPY[GRUPY.findIndex((x) => x.kod === g) - 1]?.kod;
    const tw = kadra.find((x) => x.grupa === wyzej && x.funkcja === "trener");
    if (t && wyzej && tw && !tw.l2r && t.q > tw.q && spelnia(s, { grupa: wyzej, licencja: t.licencja }) && los.szansa(0.5)) {
      t.grupa = wyzej; tw.grupa = g; out.push(`${t.imie} ${t.nazwisko} przechodzi z rocznikiem do grupy ${wyzej.replace("U", "U-")}, a ${tw.imie} ${tw.nazwisko} przejmuje ${g.replace("U", "U-")}.`);
    }
  }
  // najlepszy trener juniorów do pierwszej drużyny (II asystent / trener rozwoju) — gdy jest miejsce
  const naj = kadra.filter((x) => (x.grupa === "U19" || x.grupa === "U17") && x.q >= 4 && RANGA[x.licencja] >= 4 && !x.l2r).sort((a, b) => b.q - a.q)[0];
  if (naj && !st.osoby.some((o) => o.rola === "trenerRozwoju") && los.szansa(0.4)) {
    const k = s.kluby[st.klubId];
    const c = nowyCzlonek(s, kontekstKlubu(k), "trenerRozwoju", `awans:${naj.id}`, { forma: "kontrakt", jakosc: naj.q, kwMin: 3 });
    Object.assign(c, { id: naj.id, imie: naj.imie, nazwisko: naj.nazwisko, plec: naj.plec, dna: naj.dna, wiek: naj.wiek, od: s.sezon });
    c.smaczki.push({ kod: "zAkademii", opis: `Awansował${naj.plec === "K" ? "a" : ""} z akademii — ${odm(s.sezon - naj.od, "sezon", "sezony", "sezonów")} prowadził${naj.plec === "K" ? "a" : ""} grupę ${naj.grupa.replace("U", "U-")}.` });
    st.osoby.push(c);
    st.kadraAkademii = kadra.filter((x) => x !== naj);
    out.push(`${naj.imie} ${naj.nazwisko} z akademii (${naj.grupa.replace("U", "U-")}) dołącza do sztabu pierwszej drużyny jako trener rozwoju.`);
  }
  for (const t of st.kadraAkademii ?? []) t.wiek++;
  return out;
}

zarejestrujWplywSztabuAkademii(wplywGrupy);
