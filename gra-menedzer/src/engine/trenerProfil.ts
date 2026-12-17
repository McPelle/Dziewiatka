// Profil trenera gracza: edycja danych osobowych + uprawnienia licencyjne wg uchwał PZPN o licencjach trenerskich.
// Realia: licencje trenerskie (UEFA C/B/A/Pro) wydaje PZPN; licencja jest ważna 3 lata i jest przedłużana po udziale
// w doszkalaniu (konferencje szkoleniowe organizowane przez ZPN/PZPN); trener z zagranicy pracuje na podstawie
// licencji uznawanej w ramach Konwencji Trenerskiej UEFA; dane trenera (także zmiana nazwiska) aktualizuje związek w ewidencji.
import { licencjaWygasla, wymaganaLicencja, type Licencja } from "./licencje";
import { dataGry } from "./extranet";
import type { StanGry } from "./types";

const RANGA: Record<Licencja, number> = { C: 0, B: 1, A: 2, PRO: 3 };
const SZCZEBLE: [string, Licencja][] = [["Ekstraklasa i Betclic 1. Liga", "PRO"], ["Betclic 2. i 3. Liga", "A"], ["IV i V liga, klasa okręgowa", "B"], ["Klasy A, B i C", "C"]];

export function imieNazwisko(s: StanGry): [string, string] {
  const t = (s.trener || "").trim().split(/\s+/);
  return [t[0] ?? "", t.slice(1).join(" ")];
}

const POPRAWNE = /^[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźżA-ZĄĆĘŁŃÓŚŹŻ' -]{1,29}$/;
function ladne(t: string): string { return t.trim().replace(/\s+/g, " ").split(/([ -])/).map((x) => (x.length > 1 ? x[0].toUpperCase() + x.slice(1).toLowerCase() : x)).join(""); }

/** Zmiana danych trenera. Zwraca błąd albo null. */
export function zmienDaneTrenera(s: StanGry, d: { imie: string; nazwisko: string; dataUr?: string; miasto?: string; narodowosc?: string; pilkarz?: string }): string | null {
  const imie = ladne(d.imie), nazwisko = ladne(d.nazwisko);
  if (!POPRAWNE.test(imie)) return "Imię: same litery, 2–30 znaków, wielką literą.";
  if (!POPRAWNE.test(nazwisko)) return "Nazwisko: same litery (może być dwuczłonowe z łącznikiem), 2–30 znaków.";
  if (d.dataUr) {
    const m = d.dataUr.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (!m) return "Data urodzenia w formacie DD.MM.RRRR.";
    const [dd, mm, rr] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return "Niepoprawna data urodzenia.";
    const wiek = s.sezon - rr;
    if (wiek < 18) return "Trener musi być pełnoletni — kursy licencyjne PZPN są dla osób, które ukończyły 18 lat.";
    if (wiek > 85) return "Sprawdź rok urodzenia.";
    s.trenerDataUr = `${String(dd).padStart(2, "0")}.${String(mm).padStart(2, "0")}.${rr}`;
  }
  const stare = s.trener;
  s.trenerSeed ??= stare || `${imie} ${nazwisko}`; // wygląd zostaje ten sam
  s.trener = `${imie} ${nazwisko}`;
  if (d.miasto !== undefined) s.trenerMiasto = d.miasto.trim() ? ladne(d.miasto) : undefined;
  if (d.narodowosc !== undefined) s.trenerNarodowosc = d.narodowosc.trim() && d.narodowosc.trim() !== "Polska" ? d.narodowosc.trim() : undefined;
  if (d.pilkarz !== undefined) s.trenerBylyPilkarz = d.pilkarz.trim() || undefined;
  // aktualizacja w historii kariery i kronice
  if (stare && stare !== s.trener) {
    s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🪪 Dane trenera zaktualizowane: ${s.trener}${s.trenerDataUr ? ` (ur. ${s.trenerDataUr})` : ""}. Klub złożył wniosek o aktualizację danych w ewidencji trenerów i w Extranecie — protokoły meczowe będą już z nowym nazwiskiem.` });
  }
  return null;
}

/** Uprawnienia z licencji: które szczeble może prowadzić trener (wg wymogów licencyjnych PZPN/ZPN). */
export function uprawnieniaLicencji(s: StanGry): { szczebel: string; ok: boolean; wymagana: Licencja }[] {
  const ma = (s.trenerLicencja ?? "C") as Licencja;
  return SZCZEBLE.map(([szczebel, wym]) => ({ szczebel, wymagana: wym, ok: RANGA[ma] >= RANGA[wym] }));
}
/** Ważność licencji (3 lata, przedłużenie po doszkalaniu) i wymóg na obecnym szczeblu. */
export function stanLicencji(s: StanGry): { waznaDo: number; wymaganaTeraz: Licencja; spelnia: boolean; obcokrajowiec: boolean } {
  const od = (s.trenerLicencjaOd ??= s.sezon);
  const klub = s.kluby[s.mojKlub];
  const wym = wymaganaLicencja(klub?.poziom ?? 9, s.ligi[(klub?.poziom ?? 1) - 1]?.nazwa, s.sciezka);
  const ma = (s.trenerLicencja ?? "C") as Licencja;
  return { waznaDo: od + 3, wymaganaTeraz: wym, spelnia: RANGA[ma] >= RANGA[wym], obcokrajowiec: !!s.trenerNarodowosc };
}
/** Doszkalanie trenerów (szkolenie uzupełniające) — KONWENCJA TRENERSKA PZPN (uchwała Zarządu PZPN nr V/64 z 19.05.2025,
 *  w mocy od 1.07.2025; uchyliła uchwałę I/9 z 30.01.2024 — art. 56 pkt 4; tekst przeczytany):
 *  • art. 42 ust. 1: do przedłużenia licencji „co najmniej 15 punktów ze szkoleń uzupełniających w cyklu trzyletnim”;
 *  • załącznik nr 4 (punktacja): kursokonferencja PZPN (6 h) — 5 pkt, konferencja stacjonarna/hybrydowa (5 h) — 3 pkt,
 *    warsztaty (2 h) — 2 pkt, konferencja online (4 h) — 2 pkt, webinar online (60 min) — 1 pkt;
 *  • art. 31 ust. 2: licencja ważna trzy lata kalendarzowe, „nie dłużej niż do 31 grudnia trzy lata po jej pierwszym wydaniu”;
 *  • art. 31 ust. 7 + załącznik nr 18: wniosek o przedłużenie do 20 grudnia roku, w którym kończy się ważność; po terminie —
 *    tryb nadzwyczajny z wyższą opłatą (kwoty niżej).
 *  Model gry: cykl = okres ważności licencji (sezony od przyznania/przedłużenia); jedno szkolenie w kolejce, kursokonferencja
 *  raz w sezonie; opłaty za udział w szkoleniach — model gry (webinary PZPN bezpłatne — zał. 4: „darmowe wydarzenia
 *  organizowane przez PZPN”). Zapisy sprzed zmiany (bez pola `forma`) liczą się po swojej dawnej wartości (5) — nic nie przepada. */
export const GODZINY_DOSZKALANIA = 15; // punkty szkoleń uzupełniających w cyklu (nazwa zostaje dla zgodności zapisów i testów)
export const PUNKTY_DOSZKALANIA = GODZINY_DOSZKALANIA;
export type FormaDoszkalania = "kursokonferencja" | "konferencja" | "warsztaty" | "konferencjaOnline" | "webinar";
export const FORMY_DOSZKALANIA: Record<FormaDoszkalania, { nazwa: string; krotko: string; czas: string; pkt: number; online: boolean; mnoznikOplaty: number }> = {
  kursokonferencja: { nazwa: "Kursokonferencja PZPN", krotko: "Kursokonferencja", czas: "6 h", pkt: 5, online: false, mnoznikOplaty: 1.5 },
  konferencja: { nazwa: "Konferencja szkoleniowa trenerów", krotko: "Konferencja", czas: "5 h", pkt: 3, online: false, mnoznikOplaty: 1 },
  warsztaty: { nazwa: "Warsztaty trenerskie", krotko: "Warsztaty", czas: "2 h", pkt: 2, online: false, mnoznikOplaty: 0.6 },
  konferencjaOnline: { nazwa: "Konferencja online", krotko: "Konferencja online", czas: "4 h", pkt: 2, online: true, mnoznikOplaty: 0.4 },
  webinar: { nazwa: "Webinar PZPN", krotko: "Webinar", czas: "60 min", pkt: 1, online: true, mnoznikOplaty: 0 },
};
/** Dawny eksport: punkty za konferencję stacjonarną (zał. 4). */
export const GODZINY_KONFERENCJI = FORMY_DOSZKALANIA.konferencja.pkt;
/** Opłaty za przedłużenie licencji (zł) — Konwencja Trenerska PZPN, załącznik nr 18: tryb zwyczajny (wniosek do 20 grudnia):
 *  UEFA Pro i A bezpłatnie, UEFA B 300 zł, UEFA C 150 zł; tryb nadzwyczajny (po 20 grudnia): UEFA Pro 5000 zł, UEFA A 2000 zł,
 *  UEFA B 900 zł, UEFA C 450 zł. */
export const OPLATA_PRZEDLUZENIA: Record<"zwyczajny" | "nadzwyczajny", Record<Licencja, number>> = {
  zwyczajny: { PRO: 0, A: 0, B: 300, C: 150 },
  nadzwyczajny: { PRO: 5000, A: 2000, B: 900, C: 450 },
};
type WpisDoszkalania = { sezon: number; kolejka: number; h: number; forma?: FormaDoszkalania };
const wpisy = (s: StanGry) => { const od = s.trenerLicencjaOd ?? s.sezon; return ((s.trenerDoszkalanie ?? []) as WpisDoszkalania[]).filter((x) => x.sezon >= od); };
/** Punkty szkoleń uzupełniających zaliczone w obecnym cyklu (okresie ważności licencji). */
export function godzinyDoszkalania(s: StanGry): number { return wpisy(s).reduce((a, x) => a + x.h, 0); }
export const punktyDoszkalania = godzinyDoszkalania;
/** Tryb przedłużenia: wniosek po 20 grudnia roku końca ważności (albo po wygaśnięciu) — nadzwyczajny (art. 31 ust. 7). */
export function trybPrzedluzenia(s: StanGry): "zwyczajny" | "nadzwyczajny" {
  if (licencjaWygasla(s)) return "nadzwyczajny";
  const wd = stanLicencji(s).waznaDo;
  try { const d = dataGry(s); return d.getFullYear() === wd && d.getMonth() === 11 && d.getDate() > 20 ? "nadzwyczajny" : "zwyczajny"; } catch { return "zwyczajny"; }
}
/** Opłata za udział w szkoleniu (model gry): wg poziomu licencji i formy (webinar PZPN bezpłatny). */
export function oplataKonferencji(lic: Licencja, forma: FormaDoszkalania = "konferencja"): number {
  const baza = ({ C: 300, B: 500, A: 900, PRO: 1800 } as Record<Licencja, number>)[lic] / 3;
  return Math.round((baza * FORMY_DOSZKALANIA[forma].mnoznikOplaty) / 10) * 10;
}
/** Portfel, z którego idą opłaty: kasa klubu (trener w klubie) albo oszczędności trenera bez pracy. */
export interface PlatnikDoszkalania { ile: () => number; zaplac: (zl: number) => void }
/** Wspólny rdzeń doszkalania (menedżer w klubie i trener bez pracy — jeden silnik). Zwraca błąd albo null;
 *  komunikat sukcesu trafia do wiadomości (i do `wynik.tekst`). */
export function zaliczDoszkalanie(s: StanGry, forma: FormaDoszkalania, platnik: PlatnikDoszkalania, wynik: { tekst?: string; przedluzono?: boolean } = {}): string | null {
  const st = stanLicencji(s), ostatniRok = st.waznaDo - s.sezon <= 1, lic = (s.trenerLicencja ?? "C") as Licencja;
  const f = FORMY_DOSZKALANIA[forma] ?? FORMY_DOSZKALANIA.konferencja;
  const wiad = (tekst: string) => { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst }); wynik.tekst = tekst; };
  const przedluz = (p: number): string | null => {
    const tp = trybPrzedluzenia(s), op = OPLATA_PRZEDLUZENIA[tp][lic];
    if (op > 0 && platnik.ile() < op) return `Masz ${p} pkt doszkalania, ale brakuje środków na opłatę za przedłużenie licencji (${op} zł${tp === "nadzwyczajny" ? ", tryb nadzwyczajny" : ""}).`;
    if (op > 0) platnik.zaplac(op);
    s.trenerLicencjaOd = s.sezon; s.trenerDoszkalanie = []; wynik.przedluzono = true;
    wiad(`🎓 Doszkalanie zaliczone (${p} pkt w cyklu) — licencja UEFA ${lic} przedłużona do 31.12.${s.sezon + 3} r.${tp === "nadzwyczajny" ? ` Wniosek po 20 grudnia — tryb nadzwyczajny, opłata ${op} zł.` : op > 0 ? ` Opłata ${op} zł.` : " Bez opłaty."}`);
    return null;
  };
  const p = godzinyDoszkalania(s);
  if (p >= PUNKTY_DOSZKALANIA) {
    if (!ostatniRok) return `Masz komplet ${p} pkt doszkalania — licencję przedłużysz w ostatnim roku ważności (${st.waznaDo - 1}–${st.waznaDo}).`;
    return przedluz(p);
  }
  if ((s.trenerDoszkalanie ?? []).some((x) => x.sezon === s.sezon && x.kolejka === s.kolejka)) return "W tej kolejce konferencja szkoleniowa już zaliczona — następne szkolenie w kolejnej kolejce.";
  if (forma === "kursokonferencja" && ((s.trenerDoszkalanie ?? []) as WpisDoszkalania[]).some((x) => x.sezon === s.sezon && x.forma === "kursokonferencja")) return "Kursokonferencja PZPN odbywa się raz w sezonie — w tym sezonie już w niej uczestniczyłeś.";
  const koszt = oplataKonferencji(lic, forma);
  if (platnik.ile() < koszt) return `Brak środków na opłatę: ${f.nazwa.toLowerCase()} (${koszt} zł).`;
  if (koszt > 0) platnik.zaplac(koszt);
  (s.trenerDoszkalanie ??= []).push({ sezon: s.sezon, kolejka: s.kolejka, h: f.pkt, forma } as WpisDoszkalania);
  const np = godzinyDoszkalania(s);
  if (np >= PUNKTY_DOSZKALANIA && ostatniRok) {
    const b = przedluz(np);
    if (b) wiad(`🎓 ${f.nazwa} zaliczona — komplet ${np} pkt. ${b}`);
    return null;
  }
  wiad(`🎓 ${f.nazwa} (${f.czas}${f.online ? ", online" : ""}) zaliczona — ${f.pkt} pkt${koszt > 0 ? `, opłata ${koszt} zł` : ", bezpłatnie"}; doszkalanie ${Math.min(np, PUNKTY_DOSZKALANIA)}/${PUNKTY_DOSZKALANIA} pkt w cyklu licencji.${np >= PUNKTY_DOSZKALANIA ? ` Przedłużenie w ostatnim roku ważności (${st.waznaDo - 1}–${st.waznaDo}).` : ""}`);
  return null;
}
/** Udział menedżera w szkoleniu (opłata z kasy klubu); przy komplecie 15 pkt w ostatnim roku ważności — przedłużenie licencji. Zwraca błąd albo null. */
export function doszkalanie(s: StanGry, forma: FormaDoszkalania = "konferencja"): string | null {
  const klub = s.kluby[s.mojKlub]; if (!klub) return "Brak klubu.";
  return zaliczDoszkalanie(s, forma, { ile: () => klub.kasa, zaplac: (zl) => { klub.kasa -= zl; } });
}
