// Fikcyjne kluby zagraniczne z ofert wypożyczeń (wypozyczenia.kandydatOferty) — jedno miejsce nazw, z którego korzysta też
// emblemat (ui/herbZNazwy): klub gry dostaje własne stałe barwy i jest oznaczony jako fikcyjny, nigdy jako brak danych klubu.
export const MIASTA_ZAGR = ["Akademia", "Sporting", "Union", "Dynamo", "Spartak", "Viktoria", "Slavia", "Lokomotiv", "Rapid", "Olimpia", "Atletic", "Real", "Zenit", "Torpedo"];
export const DOPISKI_ZAGR = ["II", "B", "Juniors", "City", "United", "FK", "SK", "NK", "AFC", "FC"];
/** Czy nazwa (bez kraju w nawiasie) pochodzi z generatora ofert — dokładnie „człon dopisek”. */
export function klubZagrFikcyjny(nazwa: string): boolean {
  const i = nazwa.lastIndexOf(" ");
  return i > 0 && MIASTA_ZAGR.includes(nazwa.slice(0, i)) && DOPISKI_ZAGR.includes(nazwa.slice(i + 1));
}
