// Aliasy nazw klubów: nazwa WYŚWIETLANA różna od klucza.
// W grze `klub.nazwa` jest jednocześnie kluczem w kilkunastu plikach danych (herbyNazwy, barwy, stadiony, archiwum,
// adresy, przynależność…) i w zapisach gry — dlatego klucz zostaje bez zmian, a tylko ekran (tabela, terminarz,
// karta meczu, widok klubu) pokazuje nazwę z tego słownika. Silnik i zapisy nadal posługują się kluczem.
// Każdy wpis ma źródło pisowni (organ prowadzący rozgrywki). Nie używamy tu NAZWY_KLUBOW_OFICJALNE
// (nazwyKlubowOficjalne.ts) — tamten plik jest generowany skryptem z pl.wikipedia i nie wolno go edytować ręcznie.

export interface ZrodloAliasu { organ: string; opis: string }
export interface AliasNazwyKlubu {
  wyswietlana: string;
  zrodlo: ZrodloAliasu;
  /** Odmiana w tekstach (Tłuchovii, Tłuchovią…): rdzeń klucza → rdzeń nazwy wyświetlanej. Tylko dla wpisów z tym polem. */
  rdzen?: { klucz: string; wyswietlany: string };
}

export const ALIASY_NAZW_KLUBOW: Record<string, AliasNazwyKlubu> = {
  // Klucz w grze „Tłuchovia” (pisownia z tabel regiowyniki/OSM); KPZPN w obsadzie IV ligi pisze „Tłuchowia”.
  "Tłuchovia Tłuchowo": {
    wyswietlana: "Tłuchowia Tłuchowo",
    zrodlo: { organ: "Kujawsko-Pomorski Związek Piłki Nożnej (KPZPN)", opis: "obsady IV ligi 2026/27" },
    rdzen: { klucz: "Tłuchovi", wyswietlany: "Tłuchowi" }, // Tłuchovia/-ii/-ię/-ią/-io → Tłuchowia/-ii/-ię/-ią/-io
  },
};

// Dopiski drużyn tego samego klubu (rezerwy, juniorzy) — alias obejmuje też „<klucz> II”, „<klucz> U-19” itd.
const DOPISEK = /^(\s+(?:II|III|U-\d+))+$/;

/** Nazwa klubu do wyświetlenia na ekranie. Klucz bez aliasu (i undefined/null) wraca bez zmian. */
export function nazwaWyswietlana(nazwaKlucz: string): string;
export function nazwaWyswietlana(nazwaKlucz: string | undefined | null): string | undefined;
export function nazwaWyswietlana(nazwaKlucz: string | undefined | null): string | undefined {
  if (nazwaKlucz == null) return undefined;
  const a = ALIASY_NAZW_KLUBOW[nazwaKlucz];
  if (a) return a.wyswietlana;
  for (const klucz in ALIASY_NAZW_KLUBOW) {
    if (nazwaKlucz.startsWith(klucz) && DOPISEK.test(nazwaKlucz.slice(klucz.length))) return ALIASY_NAZW_KLUBOW[klucz].wyswietlana + nazwaKlucz.slice(klucz.length);
  }
  return nazwaKlucz;
}

const LITERA = "\\p{L}\\p{N}";
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
let _wzorce: [RegExp, string][] | null = null;
function wzorce(): [RegExp, string][] {
  if (_wzorce) return _wzorce;
  const w: [RegExp, string][] = [];
  for (const [klucz, a] of Object.entries(ALIASY_NAZW_KLUBOW)) {
    // pełny klucz (też z dopiskiem II/U-19 — dopisek zostaje w tekście za nazwą)
    w.push([new RegExp(`(?<![${LITERA}])${esc(klucz)}(?![${LITERA}])`, "gu"), a.wyswietlana]);
    // odmiana: słowo zaczynające się od rdzenia klucza (Tłuchovii, Tłuchovią…) — tylko wpisy z polem `rdzen`
    if (a.rdzen) w.push([new RegExp(`(?<![${LITERA}])${esc(a.rdzen.klucz)}`, "gu"), a.rdzen.wyswietlany]);
  }
  return (_wzorce = w);
}

/** Tekst do wyświetlenia (wiadomości, opisy wyników): każde wystąpienie klucza ze słownika — także w odmianie
 *  (pole `rdzen`) i z dopiskiem drużyny — zamienione na nazwę wyświetlaną. Tekst w stanie gry/zapisie się nie zmienia. */
export function tekstZAliasami(t: string): string;
export function tekstZAliasami(t: string | undefined | null): string | undefined;
export function tekstZAliasami(t: string | undefined | null): string | undefined {
  if (t == null) return undefined;
  let w = t;
  for (const [re, na] of wzorce()) w = w.replace(re, na);
  return w;
}
