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
import { akademiaL2R } from "../lista2Reszta";
import type { LicencjaTrenera, TrenerAkademii } from "../lista2Reszta/typy";
import type { StanGry, Zawodnik } from "../types";
import { odm } from "../losuj";
import { kontekstKlubu, nowyCzlonek } from "./osoby";
import { limitRoli } from "./etaty";
import type { CzlonekSztabu, DecyzjaSztabu, RolaPersonelu, StanPersonelu } from "./typy";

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
  /** sezon uzyskania obecnej licencji (UEFA: między stopniami co najmniej rok praktyki) */ licOd?: number;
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
  // moduł licencji akademii (lista2Reszta) tworzony od razu, a nie „przy pierwszym użyciu” — ci sami ludzie od startu kariery
  let l2r: TrenerAkademii[] = [];
  try { l2r = (k.id === s.mojKlub ? akademiaL2R(s)?.trenerzy : undefined) ?? []; } catch { l2r = s.lista2Reszta?.akademia?.klubId === k.id ? s.lista2Reszta.akademia.trenerzy : []; }
  const ko = l2r.find((t) => t.rola === "koordynator");
  if (ko) zgrajKoordynatora(s, st, ko, ctx);
  // klucz osoby jeszcze nieużyty (po awansie do sztabu albo odejściu ta sama pozycja dostaje NOWĄ osobę — inne id i DNA)
  const zajete = (id: string) => kadra.some((x) => x.id === id) || st.osoby.some((x) => x.id === id) || st.pamiec[`out:${id}`] != null || st.pamiec[`akadByl:${id}`] != null;
  const wolnyKlucz = (kl: string) => { let n = 0; while (zajete(`akad:${kl}${n ? `:${n}` : ""}`)) n++; return `${kl}${n ? `:${n}` : ""}`; };
  const mapL2R: Partial<Record<GrupaMlodziezowa, string>> = { U19: "U19", U17: "U17", U15: "U15", U13: "U13", U11: "U10" };
  for (const g of grupy) {
    const t2 = l2r.find((t) => t.rola === mapL2R[g]);
    const jest = kadra.filter((t) => t.grupa === g);
    if (t2) {
      let t = jest.find((x) => x.l2r);
      if (t && t.id !== t2.id) { kadra.splice(kadra.indexOf(t), 1); t = undefined; } // moduł licencji wymienił trenera
      if (!t) {
        kadra.filter((x) => x.grupa === g && x.funkcja === "trener").forEach((x) => { x.funkcja = "asystent"; });
        const lq = new Los("akad-l2r", t2.id);
        const q = Math.max(1, Math.min(5, 2 + Math.floor((RANGA[t2.licencja] + 1) / 2) + (lq.szansa(0.25) ? -1 : lq.szansa(0.2) ? 1 : 0)));
        t = { id: t2.id, imie: t2.imie, nazwisko: t2.nazwisko, plec: /a$/.test(t2.imie) && !/^(Kuba|Barnaba|Kosma)$/.test(t2.imie) ? "K" : "M", dna: t2.dna ?? 0, wiek: t2.wiek ?? 40, grupa: g, funkcja: "trener", licencja: t2.licencja, q, od: s.sezon - lq.int(1, 6), pensja: Math.round((t2.pensja ?? 3000) / 4.3 / 10) * 10, forma: "etat", smaczki: lq.szansa(0.6) ? [lq.z(SMACZKI)] : [], l2r: true, licOd: s.sezon - 1 };
        kadra.push(t);
      }
      if (RANGA[t2.licencja] > RANGA[t.licencja]) { t.q = Math.min(5, t.q + 1); t.licOd = s.sezon; }
      t.licencja = t2.licencja; // źródło prawdy o licencji: lista2Reszta (kursy, kary CLJ)
    } else if (!jest.some((x) => x.funkcja === "trener")) kadra.push(nowyTrenerGrupy(s, ctx, g, "trener", wolnyKlucz(`${k.id}:${g}:t`)));
    const ileAs = (k.poziom <= 1 ? 2 : k.poziom <= 3 ? 1 : k.poziom <= 5 ? (g === "U19" || g === "U17" ? 1 : 0) : 0) + (g === "U7" || g === "U9" ? 0 : 0);
    for (let i = kadra.filter((x) => x.grupa === g && x.funkcja === "asystent").length; i < ileAs; i++) kadra.push(nowyTrenerGrupy(s, ctx, g, "asystent", wolnyKlucz(`${k.id}:${g}:a${i}`)));
  }
  // grupy, których klub już nie ma — trenerzy odchodzą
  for (const t of kadra) if (!grupy.includes(t.grupa)) st.pamiec[`akadByl:${t.id}`] = s.sezon;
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
  return mnoznikGrupy(s, st.kadraAkademii.filter((t) => t.grupa === g));
}
/** Jakość efektywna: trener na kursie (zjazdy w weekendy, mniej czasu dla grupy) liczy się o stopień niżej. */
const qEf = (t: TrenerGrupy) => Math.max(1, t.q - (t.kurs ? 1 : 0));
/** Krzywa wkładu I trenera — malejące zwroty (q 1→5: 0 / +4,8 / +7,4 / +8,7 / +9,4%). */
export const wkladTrenera = (q: number) => 0.1 * (1 - Math.exp(-(q - 1) / 1.5));
/** Mnożnik rozwoju dla kadry jednej grupy (do testerów i UI). */
export function mnoznikGrupy(s: StanGry, kadra: TrenerGrupy[]): number {
  const tr = kadra.find((t) => t.funkcja === "trener"); if (!tr) return 0.95; // grupa bez trenera — prowadzi ją ktoś „z doskoku”
  // asystenci: każdy kolejny daje połowę poprzedniego (drugi asystent w grupie U-11 to głównie pomoc przy pachołkach)
  const as = kadra.filter((t) => t.funkcja === "asystent").map(qEf).sort((a, b) => b - a);
  const m = 0.95 + wkladTrenera(qEf(tr)) + as.reduce((a, q, i) => a + q * 0.004 * Math.pow(0.5, i), 0) + (spelnia(s, tr) ? 0.01 : -0.02);
  return Math.max(0.9, Math.min(1.12, m));
}

/** Kurs licencyjny trenera grupy (następny stopień drabiny); koszt wg licencji. */
export function kursTreneraGrupy(s: StanGry, id: string): string | null {
  const st = s.personel; const k = s.kluby[s.mojKlub];
  const t = st?.kadraAkademii?.find((x) => x.id === id); if (!t || !k) return "Nie ma takiej osoby.";
  if (t.l2r) return "Kursem tego trenera zarządzasz w sprawach akademii (licencje trenerów młodzieży).";
  if (t.kurs) return "Już jest na kursie.";
  const i = DRABINA.indexOf(t.licencja); const cel = DRABINA[i + 1]; if (!cel) return "Najwyższa licencja młodzieżowa.";
  // UEFA: między stopniami co najmniej rok pracy z obecną licencją (C → B → A); Grassroots C → UEFA C bez karencji
  const od = t.licOd ?? t.od;
  if (RANGA[cel] >= 2 && s.sezon - od < 1) return `${t.imie} ${t.nazwisko} ma licencję ${t.licencja} od tego sezonu — na kurs ${cel} trzeba roku praktyki (od sezonu ${od + 1}/${String((od + 2) % 100).padStart(2, "0")}).`;
  if ((st?.kadraAkademii ?? []).filter((x) => x.kurs).length >= 3) return "Na kursach jest już trzech trenerów akademii — grupy nie mogą zostać bez opieki.";
  const koszt = { "Grassroots C": 600, "UEFA C": 2500, "UEFA B": 7000, "UEFA Youth B": 7000, "UEFA A": 16000, "UEFA Elite Youth A": 16000, "UEFA PRO": 45000 }[cel];
  if (k.kasa < koszt) return `Klub nie ma ${koszt.toLocaleString("pl")} zł na kurs.`;
  k.kasa -= koszt;
  t.kurs = { licencja: cel, dni: cel === "UEFA C" ? 42 : cel === "UEFA B" || cel === "UEFA Youth B" ? 84 : 112, koszt };
  return null;
}

/** Dzień: kursy trenerów grup. Przełom sezonu: awanse trenerów między grupami i do pierwszej drużyny. */
export function dzienKadryAkademii(s: StanGry, st: StanPersonelu, wpis: (t: string) => void): void {
  for (const t of st.kadraAkademii ?? []) if (t.kurs && --t.kurs.dni <= 0) { t.licencja = t.kurs.licencja; t.q = Math.min(5, t.q + 1); t.kurs = undefined; t.licOd = s.sezon; if (t.forma !== "spolecznie") t.pensja = Math.round((t.pensja * 1.15) / 10) * 10; wpis(`${t.imie} ${t.nazwisko} (${GRUPY.find((g) => g.kod === t.grupa)?.nazwa.toLowerCase()}) ${t.plec === "K" ? "zdała" : "zdał"} egzamin — licencja ${t.licencja}.`); }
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
  // najlepszy trener juniorów do pierwszej drużyny (trener rozwoju) — gdy jest miejsce, na przełomie sezonu
  const naj = kandydatAwansu(s, st, 4);
  if (naj && naj.q >= 4 && limitRoli(s.kluby[st.klubId]?.poziom ?? 9, "trenerRozwoju") >= 1 && !st.osoby.some((o) => o.rola === "trenerRozwoju") && los.szansa(0.4)) {
    awansujDoSztabu(s, st, naj, "trenerRozwoju");
    out.push(`${naj.imie} ${naj.nazwisko} z akademii (${grupaTxt(naj.grupa)}) dołącza do sztabu pierwszej drużyny jako trener rozwoju.`);
  }
  for (const t of st.kadraAkademii ?? []) t.wiek++;
  return out;
}

zarejestrujWplywSztabuAkademii(wplywGrupy);

// ————————————————————————— etap 2 (łatka 1.7): spójność z modułem licencji i awanse do pierwszej drużyny —————————————————————————

/** Koordynator szkolenia z modułu licencji akademii (lista2Reszta) = koordynator akademii w sztabie (ta sama osoba, id, DNA). */
function zgrajKoordynatora(s: StanGry, st: StanPersonelu, ko: TrenerAkademii, ctx: ReturnType<typeof kontekstKlubu>): void {
  const kw = RANGA[ko.licencja] >= 5 ? 3 : RANGA[ko.licencja] >= 4 ? 2 : RANGA[ko.licencja] >= 2 ? 1 : 0;
  let c = st.osoby.find((o) => o.rola === "koordynatorAkademii");
  if (c?.id === ko.id) { c.kw = kw; return; }
  if (!c) { c = nowyCzlonek(s, ctx, "koordynatorAkademii", `l2r:${ko.id}`, { forma: "etat" }); st.osoby.push(c); }
  Object.assign(c, { id: ko.id, imie: ko.imie, nazwisko: ko.nazwisko, dna: ko.dna, wiek: ko.wiek, plec: /a$/.test(ko.imie) && !/^(Kuba|Barnaba|Kosma)$/.test(ko.imie) ? "K" : "M", kw, licencjaOd: c.licencjaOd ?? s.sezon });
  if (st.wakaty?.koordynatorAkademii != null) delete st.wakaty.koordynatorAkademii;
}

const ROLE_AWANSU: { rola: RolaPersonelu; minLic: number; nazwa: string }[] = [
  { rola: "asystent2", minLic: 2, nazwa: "drugiego asystenta" },
  { rola: "trenerRozwoju", minLic: 2, nazwa: "trenera rozwoju (łącznika z akademią)" },
];
const grupaTxt = (g: GrupaMlodziezowa) => g.replace("U", "U-");

/** Kandydat z akademii na wakat w sztabie pierwszej drużyny (najlepszy trener starszych grup spoza modułu licencji). */
function kandydatAwansu(s: StanGry, st: StanPersonelu, minLic: number, bezOdmow = false): TrenerGrupy | undefined {
  return (st.kadraAkademii ?? []).filter((x) => (x.grupa === "U19" || x.grupa === "U17" || x.grupa === "U15") && !x.l2r && !x.kurs && x.q >= 3 && RANGA[x.licencja] >= minLic
    && !(bezOdmow && st.pamiec[`awansNie:${x.id}`] === s.sezon))
    .sort((a, b) => b.q - a.q || RANGA[b.licencja] - RANGA[a.licencja])[0];
}

/** Tydzień: wakat (np. po odejściu asystenta) → koordynator poleca trenera z akademii; decyzja gracza. */
export function propozycjaAwansu(s: StanGry, st: StanPersonelu, wpis: (t: string) => void): void {
  const k = s.kluby[st.klubId]; if (!k || k.poziom > 6 || st.decyzje.some((d) => d.kod === "awansAkad")) return;
  const dz = s.licznikDni ?? 0;
  if (dz - (st.pamiec.awansAkadT ?? -999) < 112 || (st.pamiec[`awansAkadN:${s.sezon}`] ?? 0) >= 2) return; // najwyżej co 16 tygodni, 2 razy w sezonie
  const los = new Los("akad-prop", st.klubId, dz);
  for (const r of ROLE_AWANSU) {
    if (st.osoby.some((o) => o.rola === r.rola) || limitRoli(k.poziom, r.rola) < 1) continue;
    // wakat „świeży” (ktoś odszedł) albo rola typowa dla szczebla — w niższych ligach rzadziej
    const odszedl = Object.keys(st.pamiec).some((x) => x.startsWith("out:") && st.pamiec[x] === s.sezon);
    if (!los.szansa(odszedl ? 0.3 : k.poziom <= 3 ? 0.08 : 0.03)) continue;
    const t = kandydatAwansu(s, st, r.minLic, true); if (!t) continue;
    st.pamiec.awansAkadT = dz; st.pamiec[`awansAkadN:${s.sezon}`] = (st.pamiec[`awansAkadN:${s.sezon}`] ?? 0) + 1;
    const kord = st.osoby.find((o) => o.rola === "koordynatorAkademii");
    const pensja = Math.round(Math.max(t.pensja * 1.4, t.pensja + 150) / 10) * 10;
    const d: DecyzjaSztabu = {
      id: `awansAkad:${t.id}:${dz}`, kod: "awansAkad", tytul: `Awans z akademii: ${t.imie} ${t.nazwisko}?`,
      tekst: `W sztabie pierwszej drużyny brakuje ${r.nazwa}. ${kord ? `${kord.imie} ${kord.nazwisko} (koordynator akademii) poleca` : "W akademii wyróżnia się"} ${t.imie} ${t.nazwisko} — I trener grupy ${grupaTxt(t.grupa)}, licencja ${t.licencja}, w klubie od ${t.od} r. ${los.z([
        "Zna wszystkich juniorów, którzy pukają do pierwszej drużyny.",
        "Jego zespół gra tym samym systemem co seniorzy — przejście byłoby płynne.",
        "Juniorzy mówią o nim „trener od detali”.",
      ]).replace("Jego", t.plec === "K" ? "Jej" : "Jego").replace("o nim", t.plec === "K" ? "o niej" : "o nim")} Oczekiwana pensja: ok. ${pensja.toLocaleString("pl")} zł/tydz.`,
      opcje: [
        { kod: "tak", tekst: "Awansuję", skutek: `dołącza do sztabu, grupę ${grupaTxt(t.grupa)} przejmuje asystent albo nowa osoba` },
        { kod: "nie", tekst: "Zostaje w akademii", skutek: "szukasz na rynku; trener może poczuć się pominięty" },
      ],
      domyslna: "nie", doDnia: dz + 7, dane: { osoba: t.id, rola: r.rola, pensja },
    };
    st.decyzje.push(d);
    wpis(`Koordynator akademii proponuje awans trenera ${grupaTxt(t.grupa)} do sztabu pierwszej drużyny — decyzja w Sztab → Sprawy.`);
    return;
  }
}

/** Przeniesienie trenera grupy do sztabu pierwszej drużyny (ta sama osoba: id, DNA). */
function awansujDoSztabu(s: StanGry, st: StanPersonelu, t: TrenerGrupy, rola: RolaPersonelu, pensja?: number): CzlonekSztabu {
  const k = s.kluby[st.klubId];
  const c = nowyCzlonek(s, kontekstKlubu(k), rola, `awans:${t.id}`, { forma: "kontrakt", jakosc: t.q, kwMin: rola === "trenerRozwoju" ? Math.min(4, Math.max(0, RANGA[t.licencja] - 1)) : Math.min(4, RANGA[t.licencja] + 1) });
  Object.assign(c, { id: t.id, imie: t.imie, nazwisko: t.nazwisko, plec: t.plec, dna: t.dna, wiek: t.wiek, od: s.sezon, licencjaOd: t.licOd ?? s.sezon });
  if (pensja) c.pensja = pensja;
  c.relacjaTrener = Math.max(c.relacjaTrener, 65); c.zadowolenie = Math.max(c.zadowolenie, 80);
  c.smaczki = [{ kod: "zAkademii", opis: `${t.plec === "K" ? "Awansowała" : "Awansował"} z akademii — ${odm(Math.max(1, s.sezon - t.od), "sezon", "sezony", "sezonów")} ${t.plec === "K" ? "prowadziła" : "prowadził"} grupę ${grupaTxt(t.grupa)}.` }, ...c.smaczki].slice(0, 2);
  st.osoby.push(c);
  // grupa nie zostaje bez trenera: najlepszy asystent tej grupy przejmuje prowadzenie (inaczej kadraAkademii dobierze nową osobę)
  const nast = (st.kadraAkademii ?? []).filter((x) => x.grupa === t.grupa && x.funkcja === "asystent").sort((a, b) => b.q - a.q)[0];
  if (nast) nast.funkcja = "trener";
  st.kadraAkademii = (st.kadraAkademii ?? []).filter((x) => x !== t);
  return c;
}

/** Odpowiedź na decyzję „awansAkad” (zycieRozbudowa.odpowiedzRozbudowy). */
export function awansZAkademii(s: StanGry, st: StanPersonelu, d: DecyzjaSztabu, opcja: string, wpis: (t: string) => void): void {
  const t = (st.kadraAkademii ?? []).find((x) => x.id === String(d.dane.osoba)); if (!t) return;
  const rola = String(d.dane.rola) as RolaPersonelu;
  if (opcja === "tak" && !st.osoby.some((o) => o.rola === rola)) {
    const c = awansujDoSztabu(s, st, t, rola, Number(d.dane.pensja) || undefined);
    kadraAkademii(s, st);
    wpis(`${t.imie} ${t.nazwisko} z akademii (${grupaTxt(t.grupa)}) ${t.plec === "K" ? "dołączyła" : "dołączył"} do sztabu pierwszej drużyny — ${c.rola === "asystent2" ? (t.plec === "K" ? "druga asystentka" : "drugi asystent") : "trener rozwoju"}. Juniorzy żegnali ${t.plec === "K" ? "ją" : "go"} szpalerem po ostatnim treningu.`);
  } else if (opcja !== "tak") {
    st.pamiec[`awansNie:${t.id}`] = s.sezon; // w tym sezonie już go nie proponujemy
    t.q = Math.max(1, t.q - (new Los("akad-odm", t.id, s.sezon).szansa(0.3) ? 1 : 0));
    wpis(`${t.imie} ${t.nazwisko} zostaje w akademii. Przyjął${t.plec === "K" ? "a" : ""} to spokojnie, ale koordynator mówi, że „następnym razem może już nie czekać”.`);
  }
}
