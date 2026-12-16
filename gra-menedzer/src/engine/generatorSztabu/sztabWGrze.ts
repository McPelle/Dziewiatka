// Sztab w grze (łatka 1.15) — JEDEN moduł dla kariery menedżera, kariery zawodnika i widoku innych klubów:
//  • kartaSztabu: każdy pracownik osobno — rola (tytuł w hierarchii), licencja / kwalifikacja PZPN–UEFA (ważność), jakość
//    i JEGO wpływ liczony wprost z modelu wpływu (wplyw.ts): efekty całego personelu minus efekty bez tej osoby
//    (malejące zwroty — drugi fizjoterapeuta daje mniej niż pierwszy);
//  • terminySztabu: wpisy kalendarza (egzaminy kursów trenerskich, powroty ze staży, wygasające umowy, decyzje sztabu,
//    urodziny ludzi sztabu sportowego, pauza trenera i trenerzy grup młodzieżowych na kursach);
//  • osobaSztabuMeczu: prawdziwe osoby sztabu na ławce w meczu 3D (asystent, kierownik, fizjoterapeuta, lekarz) — te same
//    twarze (DNA) co na karcie sztabu, dla klubu gracza i klubów AI;
//  • prowadzacyLawke: kto prowadzi drużynę z ławki (pauza trenera za czerwoną kartkę → I asystent; Regulamin
//    Dyscyplinarny PZPN — tylko komentarz);
//  • trenerGrupyZawodnika: trener grupy młodzieżowej juniora (kariera zawodnika w akademii i menedżer) z wpływem na rozwój.
// Moduł nie zna trybu gry i nie zmienia stanu (tylko odczyt) — parytet: scripts/parytet-trybow (sekcja 24) i scripts/latka115.
import type { StanGry, Zawodnik } from "../types";
import { personelKlubu } from "./efekty";
import { grupaWieku, GRUPY, mnoznikGrupy, type TrenerGrupy } from "./akademiaKadra";
import { DEF, nazwaKw, nazwaRoli, tytulOsoby } from "./role";
import { jakosc, licencjaWazna } from "./stan";
import { efektyPersonelu, premieEtatow } from "./wplyw";
import type { CzlonekSztabu, EfektyPersonelu, GrupaPersonelu, StanPersonelu } from "./typy";

export interface WierszSztabu {
  id: string; imie: string; nazwisko: string; plec: "M" | "K"; wiek: number; dna: number;
  rola: CzlonekSztabu["rola"]; grupa: GrupaPersonelu; ikona: string;
  /** tytuł w hierarchii („I asystent trenera”, „Trener przygotowania motorycznego”) */ tytul: string;
  /** licencja / kwalifikacja (drabina roli), „—” gdy rola jej nie ma */ licencja: string;
  /** licencja trenerska nieważna (brak doszkalania w cyklu 3 lat) */ licencjaNiewazna: boolean;
  /** na kursie / na stażu (nieobecność) */ kurs?: string; staz?: string;
  /** gwiazdki 1–5 */ jakosc: number;
  /** wpływ tej osoby (czytelny opis) i największy kanał */ wplyw: string; kanal: KanalWplywu | null;
  /** tylko na mecze / wolontariusz / funkcje łączone */ uwagi: string[];
}
export type KanalWplywu = "trening" | "urazy" | "regeneracja" | "analiza" | "sfg" | "raporty" | "mlodziez" | "morale";

const OPIS_KANALU: Record<KanalWplywu, (d: number) => string> = {
  trening: (d) => `rozwój na treningu +${pr(d)}`,
  urazy: (d) => `ryzyko urazów −${pr(d)}`,
  regeneracja: (d) => `regeneracja +${d.toLocaleString("pl", { maximumFractionDigits: 1 })} pkt/tydz.`,
  analiza: (d) => `przygotowanie pod rywala +${pr(d)}`,
  sfg: (d) => `stałe fragmenty +${pr(d)}`,
  raporty: (d) => `raporty skautów +${d.toLocaleString("pl", { maximumFractionDigits: 1 })}/tydz.`,
  mlodziez: (d) => `rozwój juniorów +${pr(d)}`,
  morale: (d) => `morale szatni +${d.toLocaleString("pl", { maximumFractionDigits: 2 })}/tydz.`,
};
// skala porównawcza kanałów (żeby wybrać „największy” wpływ osoby): 1 jednostka ≈ podobna waga w grze
const SKALA: Record<KanalWplywu, number> = { trening: 0.01, urazy: 0.01, regeneracja: 0.5, analiza: 0.005, sfg: 0.005, raporty: 0.3, mlodziez: 0.005, morale: 0.05 };
const pr = (x: number) => `${(Math.round(x * 1000) / 10).toLocaleString("pl")}%`;

function stanZOsob(s: StanGry, klubId: string, osoby: CzlonekSztabu[]): StanPersonelu {
  const st = { v: 1, klubId, osoby, decyzje: [], typer: {}, pamiec: {}, bonus: {}, kosztKolejki: 0, brakiLicencji: [] } as unknown as StanPersonelu;
  st.bonus = premieEtatow(st);
  return st;
}
function efekty(s: StanGry, klubId: string, osoby: CzlonekSztabu[]): EfektyPersonelu {
  return efektyPersonelu(s, stanZOsob(s, klubId, osoby));
}

/** Karta sztabu dowolnego klubu (klub gracza — stan personelu; AI — wirtualny, deterministyczny). Tylko odczyt. */
export function kartaSztabu(s: StanGry, klubId: string): WierszSztabu[] {
  const osoby = personelKlubu(s, klubId);
  if (!osoby.length) return [];
  const pelne = efekty(s, klubId, osoby);
  const ileWRoli = new Map<string, number>(); for (const o of osoby) ileWRoli.set(o.rola, (ileWRoli.get(o.rola) ?? 0) + 1);
  const nrWRoli = new Map<string, number>();
  const wynik = osoby.map((o) => {
    const bez = efekty(s, klubId, osoby.filter((x) => x !== o));
    let kanal: KanalWplywu | null = null, naj = 0, delta = 0;
    for (const k of Object.keys(SKALA) as KanalWplywu[]) {
      const d = (pelne[k] as number) - (bez[k] as number);
      const w = d / SKALA[k];
      if (w > naj + 1e-9) { naj = w; kanal = k; delta = d; }
    }
    const def = DEF[o.rola];
    const nr = nrWRoli.get(o.rola) ?? 0; nrWRoli.set(o.rola, nr + 1);
    const uwagi: string[] = [];
    if (o.tylkoMecze) uwagi.push("tylko na mecze");
    if (o.wolontariusz) uwagi.push("społecznie");
    if (o.funkcje?.length) uwagi.push(`także: ${o.funkcje.map((f) => nazwaRoli(f, o.plec).toLowerCase()).join(", ")}`);
    if (o.zTrenerem) uwagi.push("przyszedł z trenerem");
    const wplyw = kanal && naj >= 0.05 ? OPIS_KANALU[kanal](delta) : obowiazek(def.grupa);
    return {
      id: o.id, imie: o.imie, nazwisko: o.nazwisko, plec: o.plec, wiek: o.wiek, dna: o.dna, rola: o.rola, grupa: def.grupa, ikona: def.ikona,
      tytul: tytulOsoby(o, nr, ileWRoli.get(o.rola) ?? 1), licencja: def.kw.length ? nazwaKw(o.rola, o.kw) : "—",
      licencjaNiewazna: !licencjaWazna(o, s.sezon), kurs: o.kurs?.nazwa, staz: o.staz?.gdzie, jakosc: jakosc(o),
      wplyw, kanal: kanal && naj >= 0.05 ? kanal : null, uwagi,
    } satisfies WierszSztabu;
  });
  const KOL: GrupaPersonelu[] = ["trenerzy", "medyczni", "organizacja", "skauting", "klub"];
  return wynik.sort((a, b) => KOL.indexOf(a.grupa) - KOL.indexOf(b.grupa));
}
const obowiazek = (g: GrupaPersonelu) => ({ trenerzy: "praca z drużyną na treningach", medyczni: "opieka medyczna drużyny", organizacja: "organizacja drużyny (mecze, wyjazdy, sprzęt)", skauting: "obserwacje zawodników", klub: "obowiązki klubowe i licencyjne" })[g];

export interface TerminSztabu { data: Date; ikona: string; tekst: string; waga: 1 | 2 | 3 }
const dzienPo = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + Math.max(0, Math.round(n))); return x; };

/** Wpisy kalendarza ze sztabu klubu gracza (s.mojKlub — w karierze zawodnika klub zawodnika). Tylko odczyt stanu. */
export function terminySztabu(s: StanGry, dzis: Date): TerminSztabu[] {
  const st = s.personel?.klubId === s.mojKlub ? s.personel : undefined;
  if (!st) return [];
  const out: TerminSztabu[] = [];
  const kto = (o: { imie: string; nazwisko: string }) => `${o.imie} ${o.nazwisko}`;
  for (const o of st.osoby) {
    const rola = nazwaRoli(o.rola, o.plec);
    if (o.kurs) out.push({ data: dzienPo(dzis, o.kurs.dniZostalo), ikona: "🎓", tekst: `${rola}: ${kto(o)} — egzamin, ${o.kurs.nazwa}`, waga: 2 });
    if (o.staz) out.push({ data: dzienPo(dzis, o.staz.dniZostalo), ikona: "✈", tekst: `${rola}: ${kto(o)} wraca ze stażu (${o.staz.gdzie})`, waga: 2 });
    if (o.umowaDo != null && o.umowaDo <= s.sezon) out.push({ data: new Date(s.sezon + 1, 5, 30), ikona: "📄", tekst: `${rola}: ${kto(o)} — koniec umowy`, waga: 3 });
    if (DEF[o.rola].grupa === "trenerzy" && /^\d{1,2}\.\d{1,2}$/.test(o.urodziny ?? "")) {
      const [d, m] = o.urodziny.split(".").map(Number);
      for (const r of [dzis.getFullYear(), dzis.getFullYear() + 1]) { const dt = new Date(r, m - 1, d); if (dt >= dzis && dt <= dzienPo(dzis, 366)) { out.push({ data: dt, ikona: "🎂", tekst: `Urodziny: ${kto(o)} (${rola.toLowerCase()})`, waga: 1 }); break; } }
    }
  }
  const licznik = s.licznikDni ?? 0;
  for (const d of st.decyzje ?? []) out.push({ data: dzienPo(dzis, d.doDnia - licznik), ikona: "🗂", tekst: `Sztab: ${d.tytul} — ostatni dzień na decyzję`, waga: 3 });
  for (const t of st.kadraAkademii ?? []) if (t.kurs) out.push({ data: dzienPo(dzis, t.kurs.dni), ikona: "🎓", tekst: `Akademia (${nazwaGrupy(t.grupa)}): ${kto(t)} — egzamin ${t.kurs.licencja}`, waga: 1 });
  if ((st.pamiec?.pauzaTrenera ?? 0) > 0) out.push({ data: dzis, ikona: "🟥", tekst: "Pauza trenera za czerwoną kartkę — z ławki prowadzi asystent", waga: 3 });
  return out.sort((a, b) => +a.data - +b.data);
}
const nazwaGrupy = (g: TrenerGrupy["grupa"]) => GRUPY.find((x) => x.kod === g)?.nazwa ?? g;

export type RolaSztabuMeczu = "asystent" | "kierownik" | "fizjo" | "lekarz" | "bramkarzy";
const ROLE_MECZU: Record<RolaSztabuMeczu, CzlonekSztabu["rola"][]> = {
  asystent: ["asystent", "asystent2"], kierownik: ["kierownik", "teamManager"], fizjo: ["fizjo", "fizjo2", "masazysta"], lekarz: ["lekarz", "ortopeda"], bramkarzy: ["bramkarzy", "asystentBramkarzy"],
};
/** Osoba sztabu na ławce meczu (klub gracza albo AI): pierwsza obecna (nie na stażu) w kolejności hierarchii; także funkcja łączona. */
export function osobaSztabuMeczu(s: StanGry, klubId: string, rola: RolaSztabuMeczu): Pick<CzlonekSztabu, "id" | "imie" | "nazwisko" | "dna" | "wiek" | "plec" | "rola"> | undefined {
  let osoby: CzlonekSztabu[] = [];
  try { osoby = personelKlubu(s, klubId); } catch { return undefined; }
  for (const r of ROLE_MECZU[rola]) { const o = osoby.find((x) => x.rola === r && !x.staz); if (o) return o; }
  return osoby.find((x) => !x.staz && x.funkcje?.some((f) => ROLE_MECZU[rola].includes(f)));
}

/** Kto prowadzi drużynę z ławki w najbliższym meczu: trener albo (pauza za czerwoną kartkę) I asystent / kierownik. */
export function prowadzacyLawke(s: StanGry, klubId: string): { kto: "trener" | "asystent" | "kierownik"; osoba?: ReturnType<typeof osobaSztabuMeczu>; opis: string } {
  const st = s.personel?.klubId === klubId ? s.personel : undefined;
  if (!st || (st.pamiec?.pauzaTrenera ?? 0) <= 0) return { kto: "trener", opis: "trener na ławce" };
  const as = osobaSztabuMeczu(s, klubId, "asystent");
  if (as) return { kto: "asystent", osoba: as, opis: `trener pauzuje za czerwoną kartkę — drużynę prowadzi ${as.imie} ${as.nazwisko}` };
  const kier = osobaSztabuMeczu(s, klubId, "kierownik");
  return { kto: "kierownik", osoba: kier, opis: "trener pauzuje za czerwoną kartkę — na ławce kierownik drużyny" };
}

/** Trener grupy młodzieżowej juniora (I trener jego grupy wiekowej) i mnożnik rozwoju z kadry grupy. */
export function trenerGrupyZawodnika(s: StanGry, z: Pick<Zawodnik, "wiek" | "klubId">): { grupa: string; trener?: TrenerGrupy; asystenci: number; mnoznik: number } | undefined {
  const st = s.personel?.klubId === z.klubId ? s.personel : undefined;
  const g = grupaWieku(z.wiek); if (!st?.kadraAkademii?.length || !g) return undefined;
  const kadra = st.kadraAkademii.filter((t) => t.grupa === g);
  if (!kadra.length) return undefined;
  return { grupa: nazwaGrupy(g), trener: kadra.find((t) => t.funkcja === "trener"), asystenci: kadra.filter((t) => t.funkcja === "asystent").length, mnoznik: mnoznikGrupy(s, kadra) };
}

/** licencja warta osobnej linii: nie „—” i nie powtórzenie nazwy roli */
export function licencjaOsobno(licencja: string, tytul: string): boolean {
  const n = (x: string) => x.toLowerCase().replace(/[^a-ząćęłńóśźż ]/g, "").replace(/\btrenerka\b/g, "trener").replace(/ +/g, " ").trim();
  if (!licencja || licencja === "—") return false;
  const l = n(licencja), r = n(tytul);
  return !(r.startsWith(l.slice(0, 18)) || l.startsWith(r.slice(0, 18)));
}
