// Profil trenera gracza: edycja danych osobowych + uprawnienia licencyjne wg uchwał PZPN o licencjach trenerskich.
// Realia: licencje trenerskie (UEFA C/B/A/Pro) wydaje PZPN; licencja jest ważna 3 lata i jest przedłużana po udziale
// w doszkalaniu (konferencje szkoleniowe organizowane przez ZPN/PZPN); trener z zagranicy pracuje na podstawie
// licencji uznawanej w ramach Konwencji Trenerskiej UEFA; dane trenera (także zmiana nazwiska) aktualizuje związek w ewidencji.
import { wymaganaLicencja, type Licencja } from "./licencje";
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
/** Przedłużenie licencji po udziale w konferencji szkoleniowej (doszkalanie) — koszt wg licencji. */
export function doszkalanie(s: StanGry): string | null {
  const klub = s.kluby[s.mojKlub]; if (!klub) return "Brak klubu.";
  const st = stanLicencji(s);
  if (st.waznaDo - s.sezon > 1) return `Licencja ważna do ${st.waznaDo} r. — przedłużenie możliwe w ostatnim roku ważności.`;
  const koszt = ({ C: 300, B: 500, A: 900, PRO: 1800 } as Record<Licencja, number>)[(s.trenerLicencja ?? "C") as Licencja];
  if (klub.kasa < koszt) return "Klub nie ma środków na opłatę konferencji szkoleniowej.";
  klub.kasa -= koszt; s.trenerLicencjaOd = s.sezon;
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🎓 Udział w konferencji szkoleniowej trenerów (doszkalanie) zaliczony — licencja UEFA ${s.trenerLicencja ?? "C"} przedłużona do ${s.sezon + 3} r. Opłata ${koszt} zł.` });
  return null;
}
