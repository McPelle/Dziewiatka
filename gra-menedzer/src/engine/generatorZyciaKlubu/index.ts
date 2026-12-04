// Studio życia klubu — publiczne API (szczegóły: README.md w tym katalogu).
//  • zycieKlubuDnia(s)          — dzienny hak (engine/dzien.ts → dalejDzien): sprawy dnia, kalendarz, decyzje, wiadomości (limit/tydzień)
//  • decyzjeZycia / odpowiedzZycia — decyzje gracza (UI: ui/ZycieKlubu.tsx; przewijanie zatrzymuje się na nowej decyzji)
//  • migawkaZycia(s, klubId)    — życie DOWOLNEGO klubu: ludzie z DNA i charakterem, relacje, sprawy dnia, kalendarz, atmosfera
//  • migrujZycieKlubu(s)        — migracja zapisu (ui/zapis.ts)
export * from "./typy";
export { zycieKlubuDnia, decyzjeZycia, odpowiedzZycia, migawkaZycia, migrujZycieKlubu, stanZycia, ustawZycieKlubu, zycieKlubuAktywne, sluchaczeZycia, LIMIT_TYG, type MigawkaZycia } from "./studio";
export { osobyKlubu, szczebelZycia, NAZWA_SZCZEBLA, pelneImie } from "./ludzie";
export { relacjeKlubu, sympatiaDoTrenera, atmosfera, NAZWA_RELACJI } from "./relacje";
export { sprawyDnia, KODY_SPRAW } from "./sprawy";
export { kalendarzKlubu, nadchodzace, dataSlownie } from "./kalendarz";
export { kontekstZycia } from "./kontekst";
export { ustrojKlubu, stowarzyszenieKlubu, type Ustroj, type FormaKlubu } from "./ustroj";
export { zdarzeniaDnia, katalogZdarzen, defZdarzenia, terminyZdarzen, NAZWA_KAT, urodzinyZawodnika, type DefZd, type KatZd, type WpisKalendarzaZycia } from "./zdarzenia";
