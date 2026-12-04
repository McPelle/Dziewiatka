// Murawa a przepisy: wymogi licencyjne PZPN wg szczebla (pole gry, wymiary, podgrzewanie z okresem obowiązkowym i protokołem),
// kontrola boiska przed meczem (sędzia z kierownikami drużyn, delegat), ocena przygotowania boiska (1–6), kary za źle
// przygotowane boisko, wymogi UEFA w pucharach (inspekcja w przeddzień, odcień, równość, wysokość koszenia).
// Szczegóły i źródła: dane.ts (komentarz nagłówkowy). Teksty dla gracza bez źródeł.
import { MIES_D, wymogiSzczebla, wysokoscSzczebla } from "./dane";
import { bramkoweMapy, jakoscMurawy, ocenaZJakosci, sredniaMapy, u } from "./model";
import type { StanMurawy } from "./typy";

export interface PunktLicencji { nazwa: string; ok: boolean; kat: "A" | "B" | "C" | "—"; opis: string }

const dataNrPL = (nr: number) => { const d = new Date(nr * 86400000); return { m: d.getUTCMonth(), d: d.getUTCDate() }; };
/** Czy dzień `nr` wypada w okresie obowiązkowego podgrzewania szczebla. */
export function wOkresiePodgrzewania(poziom: number, nr: number): boolean {
  const { m, d } = dataNrPL(nr);
  if (poziom <= 1) return m === 10 || m === 11 || m === 0 || m === 1 || (m === 2 && d <= 30);
  if (poziom === 2) return (m === 10 && d >= 15) || m === 11 || m === 0 || m === 1 || m === 2;
  return false;
}

/** Lista kryteriów licencyjnych murawy dla szczebla (z oceną stanu klubu). */
export function kryteriaMurawy(st: StanMurawy, poziom: number, nr: number): PunktLicencji[] {
  const w = wymogiSzczebla(poziom);
  const out: PunktLicencji[] = [];
  const { dl, sz } = st.wymiary;
  const wymOk = poziom <= 1 ? dl === 105 && sz === 68 : dl >= w.dl[0] && dl <= w.dl[1] && sz >= w.sz[0] && sz <= w.sz[1];
  out.push({ nazwa: "Wymiary pola gry", ok: wymOk || (poziom <= 1 && dl >= 100 && sz >= 64), kat: poziom <= 4 ? "A" : "—", opis: `${dl} × ${sz} m — wymóg: ${w.wymiary}${poziom <= 1 && !wymOk && dl >= 100 && sz >= 64 ? " (gra za zgodą Komisji — mniejsze wymiary z przyczyn konstrukcyjnych)" : ""}` });
  const j = jakoscMurawy(st, poziom);
  const sztOk = st.nawierzchnia !== "sztuczna" || (st.certyfikat != null && st.certyfikat.doNr >= nr);
  out.push({ nazwa: "Nawierzchnia", ok: sztOk && j >= (poziom <= 2 ? 55 : 40), kat: poziom <= 4 ? "A" : "—",
    opis: `${st.nawierzchnia === "sztuczna" ? `sztuczna trawa${st.certyfikat ? ` z certyfikatem FIFA ${st.certyfikat.klasa === "QualityPro" ? "Quality Pro" : "Quality"}${st.certyfikat.doNr < nr ? " — certyfikat wygasł, potrzebny nowy test laboratoryjny" : ""}` : " bez certyfikatu FIFA"}` : st.nawierzchnia === "hybrydowa" ? "murawa hybrydowa" : "trawa naturalna"}; wymóg: ${w.nawierzchnia}` });
  if (w.podgrzewanie !== "brak") {
    const ok = st.podgrzewanie.jest;
    out.push({ nazwa: "Podgrzewana murawa", ok: ok || w.podgrzewanie === "C", kat: w.podgrzewanie,
      opis: w.podgrzewanie === "A" ? `${ok ? "instalacja jest" : "BRAK instalacji"} — wymóg obowiązkowy; stałe podgrzewanie od ${w.okresPodgrzewania![0]} do ${w.okresPodgrzewania![1]}; ${w.protokol}` : `${ok ? "instalacja jest" : "brak instalacji"} — na tym szczeblu tylko zalecenie` });
    if (w.podgrzewanie === "A" && ok) {
      const { m, d } = dataNrPL(nr);
      const termin = poziom <= 1 ? { m: 9, d: 31 } : { m: 10, d: 10 };
      const poTerminie = m > termin.m || (m === termin.m && d > termin.d) || m <= 2;
      const prot = st.podgrzewanie.protokol != null && nr - st.podgrzewanie.protokol < 200;
      out.push({ nazwa: "Protokół sprawności podgrzewania", ok: prot || !poTerminie, kat: "A", opis: prot ? `pomiary wykonane ${dzienTekst(st.podgrzewanie.protokol!)}` : `termin dostarczenia: ${termin.d} ${MIES_D[termin.m]}${poTerminie ? " — NIE DOSTARCZONO" : ""}` });
      out.push({ nazwa: "Stałe podgrzewanie w okresie zimowym", ok: st.podgrzewanie.dniWylWOkresie === 0, kat: "A", opis: st.podgrzewanie.dniWylWOkresie ? `instalacja wyłączona w okresie obowiązkowym przez ${st.podgrzewanie.dniWylWOkresie} dni` : st.podgrzewanie.tryb === "wyl" ? "instalacja wyłączona" : "bez uwag" });
    }
  }
  out.push({ nazwa: "Miejsce do rozgrzewki", ok: true, kat: poziom <= 2 ? "C" : "—", opis: poziom <= 1 ? (st.podgrzewanie.rozgrzewka ? "z podgrzewaniem" : "bez podgrzewania (zalecane objęcie instalacją)") : "pas min. 5 × 16 m wzdłuż linii bocznej" });
  const [mn, typ, mx] = wysokoscSzczebla(poziom);
  out.push({ nazwa: "Wysokość koszenia", ok: st.nawierzchnia === "sztuczna" || (st.koszenie.wysokoscMm >= mn - 2 && st.koszenie.wysokoscMm <= mx + 5), kat: "C", opis: st.nawierzchnia === "sztuczna" ? "nie dotyczy" : `${st.koszenie.wysokoscMm} mm (typowo ${mn}–${mx} mm, najczęściej ok. ${typ})` });
  return out;
}
const dzienTekst = (nr: number) => { const { m, d } = dataNrPL(nr); return `${d} ${MIES_D[m]}`; };

/** Braki licencyjne murawy (do brakiLicencyjne w licencjaCykl.ts). */
export function brakiMurawy(st: StanMurawy, poziom: number, nr: number): string[] {
  return kryteriaMurawy(st, poziom, nr).filter((k) => !k.ok && k.kat === "A").map((k) => `${k.nazwa.toLowerCase()}: ${k.opis}`);
}

export interface KontrolaPrzedMeczem { ocena: number; uwagi: string[]; kara: number; tekst: string; kto: "sedzia" | "delegat" | "uefa" | "zpn" }

/** Ocena boiska po meczu (sędzia / delegat / UEFA) w skali 1–6 i ewentualna kara organizatora za złe przygotowanie. */
export function ocenaPoMeczu(st: StanMurawy, poziom: number, nr: number, ziarno: number, uefa = false): KontrolaPrzedMeczem {
  const j = jakoscMurawy(st, poziom);
  const los = u(ziarno, nr, 401);
  const ocena = ocenaZJakosci(j, los);
  const uwagi: string[] = [];
  const szt = st.nawierzchnia === "sztuczna";
  if (!szt && bramkoweMapy(st.mapa) < 0.55) uwagi.push("łyse pola bramkowe");
  if (!szt && sredniaMapy(st.mapa) < 0.7) uwagi.push("liczne ubytki darni");
  if (szt && st.pamiec.ostatniNr - st.polozona > 365 * 8) uwagi.push("wytarte, zbite włókna sztucznej trawy");
  if (szt && st.certyfikat && st.certyfikat.doNr < nr) uwagi.push("brak aktualnego certyfikatu nawierzchni");
  if (st.rownosc < 0.72) uwagi.push("nierówna płyta — piłka podskakuje");
  if (!szt && st.kretowiska > 3) uwagi.push(`${st.kretowiska} kretowisk przy linii`);
  if (st.choroba && st.choroba.nasilenie > 0.2) uwagi.push("plamy po chorobie grzybowej");
  if (!szt && st.wysokosc > wysokoscSzczebla(poziom)[2] + 8) uwagi.push(`za wysoka trawa (${Math.round(st.wysokosc)} mm)`);
  if (st.zamarznieta) uwagi.push("zmarznięta, twarda płyta");
  if (st.snieg > 1) uwagi.push("resztki śniegu na płycie");
  if (!szt && st.chwasty > 0.3) uwagi.push("koniczyna i chwasty");
  const [k0, k1] = wymogiSzczebla(poziom).kara;
  const kara = (poziom <= 3 && ocena <= 2.5) || (uefa && ocena <= 3) ? Math.round((k0 + (k1 - k0) * (3 - Math.min(3, ocena)) / 2) / 500) * 500 : 0;
  const kto: KontrolaPrzedMeczem["kto"] = uefa ? "uefa" : poziom <= 3 ? "delegat" : poziom <= 6 ? "zpn" : "sedzia";
  const tekst = `${uefa ? "Delegat UEFA ocenił" : poziom <= 3 ? "Sędzia i delegat ocenili" : "Sędzia ocenił"} przygotowanie boiska na ${String(ocena).replace(".", ",")} w skali 1–6${uwagi.length ? ` (uwagi: ${uwagi.join(", ")})` : " — bez uwag"}.`;
  return { ocena, uwagi, kara, tekst, kto };
}

/** Inspekcja UEFA w przeddzień meczu europejskiego (oficjalny trening): ocena i ewentualne żądania. */
export function inspekcjaUefa(st: StanMurawy, poziom: number): { ok: boolean; zadania: string[] } {
  const zadania: string[] = [];
  if (st.nawierzchnia === "sztuczna" && (!st.certyfikat || st.certyfikat.klasa !== "QualityPro")) zadania.push("sztuczna nawierzchnia wymaga ważnego certyfikatu FIFA Quality Pro");
  if (st.wymiary.dl !== 105 || st.wymiary.sz !== 68) zadania.push("pole gry 105 × 68 m");
  if (st.nawierzchnia !== "sztuczna" && st.koszenie.wysokoscMm > 30) zadania.push("skoszenie do najwyżej 30 mm");
  if (bramkoweMapy(st.mapa) < 0.7) zadania.push("wymiana darni w polach bramkowych przed meczem");
  if (st.rownosc < 0.8) zadania.push("wyrównanie płyty");
  if (jakoscMurawy(st, poziom) < 62) zadania.push("pełna wymiana murawy albo zmiana stadionu");
  return { ok: zadania.length === 0, zadania };
}

/** Szacowana średnia ocen boiska klubu AI w sezonie (ranking do nagrody „najlepsza murawa sezonu”). */
export function ocenaSezonuAI(klubId: string, poziom: number, podgrzewana: boolean, ziarno: number): number {
  let h = 0; for (const c of klubId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const baza = poziom <= 1 ? 4.85 : poziom <= 2 ? 4.7 : poziom <= 3 ? 4.5 : poziom <= 4 ? 4.2 : 3.8;
  return Math.round(Math.max(3, Math.min(5.85, baza + (u(ziarno, h, 501) - 0.5) * 1.1 + (podgrzewana ? 0.08 : 0))) * 100) / 100;
}
