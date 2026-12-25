// P47 (2.1.26, sesja 2): kategoria kartki w protokole meczu — wyłącznie oficjalne kategorie Przepisów Gry IFAB.
// Źródła (organ: IFAB; polskie brzmienie — przekład PZPN „Przepisy Gry” 2025/26):
// • Przepis 12.3 „Przewinienia karane napomnieniem” — 7 kategorii (zawodnik, rezerwowy, zawodnik zmieniony).
// • Przepis 12.3 „Przewinienia karane wykluczeniem” — 7 kategorii.
// • Przepis 12.3 „Niesportowe zachowanie” — m.in. nierozważne przewinienie karane rzutem wolnym bezpośrednim, przerwanie
//   obiecującej akcji (także ręką), próba wprowadzenia sędziego w błąd (symulowanie), DOGSO z próbą gry piłką w polu karnym,
//   słowne rozpraszanie przeciwnika; „Celebracja gola” — zdjęcie koszulki → napomnienie.
// • Przepis 14 — napomnienie strzelca za niedozwolony zwód i bramkarza za ponowne opuszczenie linii (kategoria w Przepisie 14,
//   nie w liście 12.3 — tak ją podajemy).
// • Przepis 5.3 / 12 — sankcje wobec osób funkcyjnych drużyny (napomnienie / wykluczenie) — kartki sztabu.
// Gra zapisuje w zdarzeniu opis powodu (engine/przepisyIfab/sytuacje: POWODY_ZOLTEJ, POWODY_CZERWONEJ, kartkaPrzyKarnym; realia5:
// kartkaRezerwowego; meczNaZywo: dajKartke). Tu tylko przypisanie opisu do kategorii przepisu — bez nowych powodów.
// Gdy opis nie wskazuje kategorii (stary zapis bez powodu) — „powód nie zapisany”, bez zgadywania.

export type KategoriaKartki =
  | "N1" | "N2" | "N3" | "N4" | "N5" | "N6" | "N7" | "P14"
  | "W1" | "W2" | "W3" | "W4" | "W5" | "W6" | "W7"
  | "OF" | "brak";

/** Nazwy kategorii (Przepis 12.3; P14 — Przepis 14; OF — osoba funkcyjna, Przepis 5.3/12). */
export const KATEGORIE_KARTEK: Record<KategoriaKartki, { nazwa: string; przepis: string }> = {
  N1: { nazwa: "opóźnianie wznowienia gry", przepis: "Przepis 12.3" },
  N2: { nazwa: "okazywanie dezaprobaty słowem lub gestem", przepis: "Przepis 12.3" },
  N3: { nazwa: "wejście, powrót lub celowe opuszczenie pola gry bez zgody sędziego", przepis: "Przepis 12.3" },
  N4: { nazwa: "niezachowanie wymaganej odległości przy wznowieniu gry", przepis: "Przepis 12.3" },
  N5: { nazwa: "uporczywe naruszanie Przepisów Gry", przepis: "Przepis 12.3" },
  N6: { nazwa: "niesportowe zachowanie", przepis: "Przepis 12.3" },
  N7: { nazwa: "wejście do strefy analizy wideo lub nadmierne pokazywanie gestu ekranu", przepis: "Przepis 12.3" },
  P14: { nazwa: "naruszenie procedury rzutu karnego", przepis: "Przepis 14" },
  W1: { nazwa: "pozbawienie bramki lub realnej szansy na bramkę zagraniem ręką", przepis: "Przepis 12.3" },
  W2: { nazwa: "pozbawienie realnej szansy na bramkę przewinieniem karanym rzutem wolnym", przepis: "Przepis 12.3" },
  W3: { nazwa: "poważny rażący faul", przepis: "Przepis 12.3" },
  W4: { nazwa: "gryzienie lub plucie", przepis: "Przepis 12.3" },
  W5: { nazwa: "gwałtowne, agresywne zachowanie", przepis: "Przepis 12.3" },
  W6: { nazwa: "obraźliwe, znieważające lub wulgarne słowa i/lub gesty", przepis: "Przepis 12.3" },
  W7: { nazwa: "drugie napomnienie w tym samym meczu", przepis: "Przepis 12.3" },
  OF: { nazwa: "sankcja wobec osoby funkcyjnej", przepis: "Przepis 5.3 i 12" },
  brak: { nazwa: "powód nie zapisany", przepis: "" },
};

/** Powód z opisu zdarzenia kartki: „3. żółta — X”, „pauza 2 — X”, „druga żółta — pauza 1 kol.”, w meczu na żywo sam „X”. */
export function powodZOpisu(opis: string): string {
  const o = (opis || "").trim();
  if (/^druga żółta/.test(o)) return "druga żółta";
  const m = o.match(/^(?:\d+\. żółta|pauza \d+)(?: — (.+))?$/);
  if (m) return (m[1] ?? "").trim();
  return o;
}

// kolejność ma znaczenie: najpierw wykluczenia, potem szczególne napomnienia, na końcu ogólne niesportowe zachowanie
const REGULY_CZERWONEJ: [RegExp, KategoriaKartki][] = [
  [/druga żółta|drugie napomnienie/, "W7"],
  [/ręk/, "W1"],
  [/pozbawienie (rywala |bramki |realnej )|szans\w* na bramkę/, "W2"],
  [/plu|gryz/, "W4"],
  [/uderzenie|gwałtown|agresywn/, "W5"],
  [/obraźliw|znieważ|wulgarn/, "W6"],
  [/ostre wejście|brutaln|rażąc|zagrażając/, "W3"],
];
const REGULY_ZOLTEJ: [RegExp, KategoriaKartki][] = [
  [/zwód przy rzucie karnym|opuszczenie linii przy rzucie karnym/, "P14"],
  [/gra na czas|opóźnia/, "N1"],
  [/dezaprobat|dyskusj|krytyk|protest/, "N2"],
  [/bez zgody sędziego|wbiegł na pole gry/, "N3"],
  [/odległoś/, "N4"],
  [/uporczyw/, "N5"],
  [/strefy analizy|ekranu/, "N7"],
  [/niesportowe|nierozważn|faul|przytrzymywanie|spóźnione wejście|obiecując|symul|rozpraszanie|koszulk|szansy na bramkę przy próbie|rozgrzewa|rozgrzewk/, "N6"], // rezerwowi: rozgrzewka wbrew poleceniu sędziego (Postanowienia PZPN pkt 19–23) — przypisanie do niesportowego zachowania: MODEL
];

/** Kategoria kartki zawodnika wg Przepisu 12.3 (żółta — napomnienie, czerwona — wykluczenie). */
export function kategoriaKartki(typ: "zolta" | "czerwona", opis: string): KategoriaKartki {
  const p = powodZOpisu(opis).toLowerCase();
  if (!p) return "brak";
  for (const [re, k] of typ === "czerwona" ? REGULY_CZERWONEJ : REGULY_ZOLTEJ) if (re.test(p)) return k;
  return "brak";
}

/** Kartka osoby funkcyjnej z zapisu (engine/przepisyIfab/sztab: krotkiKartkiSztabu → zdarzenie „przepis”). */
export interface KartkaOsobyFunkcyjnej { min: number; klubId: string; typ: "zolta" | "czerwona"; kto: "trener" | "asystent"; powod: string }
export function kartkaSztabuZOpisu(e: { min: number; klubId: string; typ: string; opis: string }): KartkaOsobyFunkcyjnej | null {
  if (e.typ !== "przepis") return null;
  const m = e.opis.match(/^(żółta|czerwona) kartka dla (trenera|asystenta trenera) .*? — (.+?)(?: \(odesłany na trybuny.*\))?$/);
  if (!m) return null;
  return { min: e.min, klubId: e.klubId, typ: m[1] === "żółta" ? "zolta" : "czerwona", kto: m[2] === "trenera" ? "trener" : "asystent", powod: m[3] };
}
