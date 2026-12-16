// Lista 2, #196–#197: asystent przepisów — wyjaśnia, dlaczego zawodnik nie może zagrać (z podstawą prawną),
// i podsumowuje wymogi przed meczem (młodzieżowiec, cudzoziemcy, zmiany wg regulaminu ZPN).
import { regulaZmian } from "./zmiany";
import { odm } from "./losuj";
import type { StanGry, Zawodnik } from "./types";

export function dlaczegoNieGra(s: StanGry, z: Zawodnik): { tytul: string; wyjasnienie: string; podstawa: string } | null {
  if (z.kontuzja > 0) return { tytul: `Kontuzja — jeszcze ${z.kontuzja} ${z.kontuzja === 1 ? "kolejka" : "kolejki"}`, wyjasnienie: "Lekarz klubowy nie dopuszcza zawodnika do gry. Po powrocie potrzebuje kilku meczów, żeby odzyskać rytm (niższa forma i kondycja).", podstawa: "Decyzja lekarza klubowego (orzeczenie o zdolności do gry)." };
  if (z.zawieszenie > 0) return { tytul: `Pauza — ${odm(z.zawieszenie, "mecz", "mecze", "meczów")}`, wyjasnienie: "Zawodnik odbywa karę za czerwoną kartkę albo kumulację żółtych kartek. Kara obowiązuje w rozgrywkach, w których została nałożona (kartki pucharowe liczone są osobno).", podstawa: "Regulamin Dyscyplinarny PZPN + regulamin rozgrywek (liczba żółtych kartek do pauzy ustalana przez organizatora)." };
  const p = s.niedostepni[z.id]; if (!p) return null;
  const t = p.toLowerCase();
  if (t.includes("extranet") || t.includes("potwierdzenie")) return { tytul: "Brak potwierdzenia w Extranecie", wyjasnienie: "Zawodnik nie ma jeszcze aktywnego uprawnienia do gry w klubie. Związek musi zatwierdzić transfer/rejestrację w systemie Extranet.", podstawa: "Uchwała PZPN w sprawie statusu zawodników oraz zasad zmiany przynależności klubowej." };
  if (t.includes("badań")) return { tytul: "Nieważne badania lekarskie", wyjasnienie: "Bez aktualnych badań (lekarz sportowy, a dla młodzieży — orzeczenie) zawodnik nie może być wpisany do protokołu. Umów badania w zakładce Extranet.", podstawa: "Rozporządzenie MZ w sprawie orzekania o zdolności do uprawiania sportu + regulaminy rozgrywek ZPN." };
  if (t.includes("itc")) return { tytul: "Czeka na certyfikat ITC", wyjasnienie: "Zawodnik przychodzi z zagranicy — do czasu wydania Międzynarodowego Certyfikatu Transferowego nie może grać.", podstawa: "RSTP FIFA, Załącznik 3 (system TMS i certyfikat ITC)." };
  if (t.includes("wypożyczony")) return { tytul: "Mecz z klubem macierzystym", wyjasnienie: "Umowa wypożyczenia zawiera standardową klauzulę zakazującą gry przeciwko klubowi, który go wypożyczył.", podstawa: "Umowa wypożyczenia (klauzula dopuszczona przez PZPN w rozgrywkach krajowych)." };
  if (t.includes("zawieszony przez klub")) return { tytul: "Zawieszony przez klub", wyjasnienie: "Kara wewnętrzna klubu za naruszenie regulaminu drużyny.", podstawa: "Regulamin wewnętrzny klubu i umowa z zawodnikiem." };
  if (t.includes("powołany")) return { tytul: "Powołanie do kadry / innego zespołu klubu", wyjasnienie: "Zawodnik jest w tej kolejce w innym zespole (kadra, drużyna rezerw lub pierwsza drużyna).", podstawa: "Regulamin rozgrywek: zasady gry zawodników w zespołach tego samego klubu." };
  if (t.includes("grypa") || t.includes("izolacja") || t.includes("chor")) return { tytul: "Choroba", wyjasnienie: p, podstawa: "Decyzja lekarza / sanepidu." };
  if (t.includes("odpoczynek")) return { tytul: "Odpoczynek", wyjasnienie: "Ustawiony na odpoczynek przy rotacji składu.", podstawa: "Decyzja trenera." };
  return { tytul: "Niedostępny", wyjasnienie: `${p[0].toUpperCase()}${p.slice(1)}. W niższych ligach zawodnicy-amatorzy mają pracę, szkołę i obowiązki rodzinne — nie zawsze stawią się na mecz.`, podstawa: "Status amatora (uchwała PZPN o statusie zawodników) — brak umowy obowiązującej do gry." };
}

/** #196 Podgląd wymogów przed meczem (dla ekranu składu). */
export function wymogiPrzedMeczem(s: StanGry): string[] {
  const k = s.kluby[s.mojKlub]; if (!k) return [];
  const rz = regulaZmian(s, k.poziom);
  return [
    `Zmiany: ${rz.opis}; rezerwowych w protokole: ${rz.rezerwowi}.`,
    k.poziom <= 4 ? "Cudzoziemcy spoza UE: limit wg regulaminu rozgrywek PZPN — sprawdzany przy ustawianiu składu." : "Cudzoziemcy: zgłoszenie wymaga certyfikatu ITC; limitów spoza UE w ligach ZPN pilnuje regulamin wojewódzki.",
  ];
}
