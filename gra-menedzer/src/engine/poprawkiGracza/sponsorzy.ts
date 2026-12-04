// Sponsorzy = realne pieniądze w budżecie klubu gracza:
// • raty umów po każdej kolejce (wartość roczna / liczba kolejek ligi) trafiają do kasy i do księgi wpływów (Finanse,
//   Sponsorzy) — z licznikiem „wpłynęło w sezonie X z Y”;
// • zaliczka przy podpisie umowy (20% wartości rocznej, odliczana od ostatnich rat — razem nigdy więcej niż umowa);
// • premie za zwycięstwa ligowe (część umów) wypłacane z ratą, premie za cel sezonu (awans/podium/utrzymanie/puchar) — księgowane;
// • nazwy nowych partnerów z generatora (nazwySponsorow.ts), stare zapisy: nazwy z dawnych pul → nowe, wymyślone.
import type { Sponsor, StanGry } from "../types";
import { nazwaSponsoraGen } from "./nazwySponsorow";
import { rngP, stanPoprawek, wiadomoscP } from "./stan";
import type { RodzajWplywu, WplywSponsora } from "./typy";

const zl = (x: number) => `${Math.round(x).toLocaleString("pl-PL")} zł`;
const aktywni = (s: StanGry) => (s.sponsorzy ?? []).filter((sp) => sp.sezonDo >= s.sezon);

/** Zapis w księdze wpływów od sponsorów (najnowsze na początku, maks. 120). */
export function zapiszWplyw(s: StanGry, nazwa: string, kwota: number, rodzaj: RodzajWplywu): void {
  if (!(kwota > 0)) return;
  const st = stanPoprawek(s);
  st.ksiegaSponsorow.unshift({ sezon: s.sezon, kolejka: s.kolejka, nazwa, kwota: Math.round(kwota), rodzaj });
  st.ksiegaSponsorow = st.ksiegaSponsorow.slice(0, 120);
}
function wplaconoW(s: StanGry, sp: Sponsor): number { return sp.wplaconoNr === s.sezon ? sp.wplaconoSezon ?? 0 : 0; }
function dolicz(s: StanGry, sp: Sponsor, kwota: number) { if (sp.wplaconoNr !== s.sezon) { sp.wplaconoNr = s.sezon; sp.wplaconoSezon = 0; } sp.wplaconoSezon = (sp.wplaconoSezon ?? 0) + kwota; }

/** Liczba zwycięstw klubu gracza w lidze w tym sezonie. */
export function wygraneLigowe(s: StanGry): number {
  const k = s.kluby[s.mojKlub]; const liga = k ? s.ligi[k.poziom - 1] : undefined; if (!liga) return 0;
  let n = 0;
  for (const kol of liga.wyniki ?? []) for (const w of kol ?? []) if (w && ((w.dom === k.id && w.gd > w.gg) || (w.gosc === k.id && w.gg > w.gd))) n++;
  return n;
}

/** Raty sponsorów za jedną kolejkę (wołane z sezon.ts → tydzien). Zwraca kwotę do dopisania do kasy. */
export function rozliczRatySponsorow(s: StanGry, kolejek: number): number {
  let suma = 0, raty = 0; const premie: string[] = [];
  const wygrane = wygraneLigowe(s);
  for (const sp of aktywni(s)) {
    const rata = Math.min(sp.wartosc / Math.max(1, kolejek), Math.max(0, sp.wartosc - wplaconoW(s, sp)));
    if (rata > 0) { dolicz(s, sp, rata); suma += rata; raty += rata; }
    if (sp.premiaWygrana) {
      const poprz = sp.wygraneLicz != null && Math.floor(sp.wygraneLicz / 1000) === s.sezon ? sp.wygraneLicz % 1000 : 0; // licznik: sezon·1000 + zwycięstwa
      const nowe = Math.max(0, wygrane - poprz); sp.wygraneLicz = s.sezon * 1000 + wygrane;
      if (nowe > 0 && s.kolejka > 0) { const p = nowe * sp.premiaWygrana; suma += p; zapiszWplyw(s, sp.nazwa, p, "wygrana"); premie.push(`${sp.nazwa} ${zl(p)}`); }
    }
  }
  if (raty > 0) zapiszWplyw(s, `Raty umów sponsorskich (${aktywni(s).length})`, raty, "rata");
  if (premie.length) wiadomoscP(s, `💰 Premie sponsorów za zwycięstwo: ${premie.join(", ")}.`);
  return suma;
}

/** Zaliczka przy podpisie umowy (20% wartości rocznej) — od razu w kasie; potem raty do pełnej kwoty sezonu. */
export function zaliczkaPrzyPodpisie(s: StanGry, sp: Sponsor): number {
  const k = s.kluby[s.mojKlub]; if (!k || sp.wartosc <= 0 || s.koniecSezonu) return 0;
  sp.wygraneLicz = s.sezon * 1000 + wygraneLigowe(s); // premie za zwycięstwa liczone od podpisu
  const z = Math.round(sp.wartosc * 0.2 / 100) * 100; if (z <= 0) return 0;
  k.kasa += z; dolicz(s, sp, z); zapiszWplyw(s, sp.nazwa, z, "zaliczka");
  wiadomoscP(s, `💵 ${sp.nazwa} przelewa zaliczkę ${zl(z)} (20% rocznej umowy) — reszta w ratach po każdej kolejce.`);
  return z;
}

/** Premia sponsora za cel sezonu — do księgi (kasę dopisuje sezon.ts). */
export function zapiszPremieCelu(s: StanGry, sp: Sponsor): void { zapiszWplyw(s, sp.nazwa, sp.premia?.kwota ?? 0, "premia"); }

/** Część ofert ma premię za każde zwycięstwo ligowe (deterministycznie z ziarna). */
export function wzbogacOferty(s: StanGry, oferty: Sponsor[]): Sponsor[] {
  for (const o of oferty) {
    const r = rngP(s, "oferta", o.nazwa, o.typ, s.sezon);
    if (r() < 0.35 && o.wartosc >= 2000) o.premiaWygrana = Math.max(50, Math.round(o.wartosc * (0.008 + r() * 0.012) / 50) * 50);
  }
  return oferty;
}

/** Podsumowanie dla UI (Sponsorzy, Finanse): wpływy w bieżącym sezonie wg rodzaju + ostatnie wpisy. */
export function wplywySezonu(s: StanGry): { razem: number; raty: number; zaliczki: number; premie: number; ostatnie: WplywSponsora[] } {
  const l = stanPoprawek(s).ksiegaSponsorow.filter((w) => w.sezon === s.sezon);
  const suma = (r: RodzajWplywu[]) => l.filter((w) => r.includes(w.rodzaj)).reduce((a, w) => a + w.kwota, 0);
  return { razem: suma(["rata", "zaliczka", "premia", "wygrana"]), raty: suma(["rata"]), zaliczki: suma(["zaliczka"]), premie: suma(["premia", "wygrana"]), ostatnie: l.slice(0, 8) };
}
export function wplaconoUmowa(s: StanGry, sp: Sponsor): number { return Math.round(wplaconoW(s, sp)); }

/** Nazwa dla nowej umowy (generator) — zastępuje dawne skończone pule marek. */
export function nowaNazwaSponsora(s: StanGry, typ: Sponsor["typ"], uzyte: Set<string>): string {
  const st = stanPoprawek(s); st.licznik++;
  return nazwaSponsoraGen(typ, uzyte, `${s.mojKlub}|${s.sezon}|${s.kolejka}|${st.licznik}`);
}

/** Migracja starych zapisów: nazwy klubu gracza z dawnych pul (podobne do prawdziwych firm) → wymyślone przez generator. */
export function odswiezNazwySponsorow(s: StanGry, dawne: Set<string>): number {
  const uzyte = new Set((s.sponsorzy ?? []).map((x) => x.nazwa)); let n = 0;
  for (const sp of s.sponsorzy ?? []) {
    if (!sp || !dawne.has(sp.nazwa)) continue;
    const stara = sp.nazwa; sp.nazwa = nazwaSponsoraGen(sp.typ, uzyte, `migracja|${s.mojKlub}|${stara}`); n++;
  }
  return n;
}
