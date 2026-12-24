// 2.1.20 [sztab][akademia] (sesja 5): automaty dyrektorów — dyrektor sportowy (sztab: przedłużenia, następcy, wakaty;
// StanGry.kadrySam) i dyrektor akademii (nabór U-17/U-19 do minimum; PolitykaAkademii.naborDyrektor).
// Zgodność ze starymi karierami: zapis sprzed 2.1.20 nie ma tych pól, a gracz prowadził sztab i nabór sam — automat nie
// może ruszyć bez jego decyzji (przedłużenia, rotacje, nowe pensje, dodatkowi adepci). Migracja ustawia tryb „sam”
// (kadrySam = true, naborDyrektor = false) i zostawia w skrzynce informację, gdzie włączyć dyrektorów. Nowa gra — automaty
// włączone jawnie (rozpocznijKariere: kadrySam = false; akademia/stan.ts: naborDyrektor = !kadrySam — także nowa akademia po zmianie klubu).
import type { StanGry } from "./types";
import { stanAkademii } from "./akademia/stan";

/** Migracja zapisu (ui/zapis.ts: przygotuj). Idempotentna: pola już ustawione zostają. Zwraca true, gdy coś zmieniła. */
export function migrujDyrektorow(s: StanGry): boolean {
  if (s.karieraZawodnika || !s.mojKlub || !s.kluby?.[s.mojKlub]) return false; // kariera zawodnika: o sztabie i naborze decyduje klub
  let zmiana = false;
  if (s.kadrySam === undefined) { s.kadrySam = true; zmiana = true; }
  const st = stanAkademii(s);
  if (st && st.polityka.naborDyrektor === undefined) { st.polityka.naborDyrektor = false; zmiana = true; }
  if (zmiana) s.wiadomosci?.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: "🗂 Nowość: dyrektor sportowy może za Ciebie przedłużać umowy sztabu i obsadzać wakaty, a dyrektor akademii — uzupełniać grupy U-17 i U-19. W tej karierze dalej prowadzisz wszystko sam; dyrektorów włączysz w Sztab („Prowadzę sztab sam” — wyłącz) i w Akademia → Nabór („Nabór prowadzę sam” — wyłącz)." });
  return zmiana;
}
