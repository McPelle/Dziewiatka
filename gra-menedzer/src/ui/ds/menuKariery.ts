// Menu kariery — JEDNO miejsce dla obu trybów (czysta logika, bez react-native: testy w scripts/parytet-trybow).
// Kariera menedżera (App.tsx) i kariera zawodnika (ui/zawodnik/KarieraZawodnika.tsx) rysują je tymi samymi komponentami:
// dolny pasek na telefonie (ds/pasekDolny), boczny pasek na komputerze (ds/uklad: BocznyPasek), hub „Więcej” (ds/siatkaDzialow).
// Podpisy muszą mieścić się w całości na telefonie 390 px (ds/pasekDolnyUklad — sprawdza tester parytetu).
import type { Dzial } from "./siatkaDzialow";

export type ZakMenedzera = "pulpit" | "sklad" | "tabela" | "mecze" | "transfery" | "wiecej";
/** Kariera menedżera: [id, emoji, nazwa] — ikony 3D wg KLUCZ_IKONY_MENEDZERA (zasoby/ikonyMenu). */
export const MENU_MENEDZERA: [ZakMenedzera, string, string][] = [
  ["pulpit", "🏟", "Klub"],
  ["sklad", "👕", "Skład"],
  ["tabela", "📊", "Tabela"],
  ["mecze", "📅", "Mecze"],
  ["transfery", "🔁", "Transfery"],
  ["wiecej", "⋯", "Więcej"],
];
export const KLUCZ_IKONY_MENEDZERA: Record<ZakMenedzera, string> = { pulpit: "klub", sklad: "sklad", tabela: "tabela", mecze: "mecze", transfery: "transfery", wiecej: "wiecej" };

export type ZakZawodnika = "zawodnik" | "szatnia" | "zycie" | "halaPlaza" | "kontrakt" | "kadra" | "media" | "sponsor" | "kalendarz" | "mecze" | "tabela" | "dziennik" | "swiat" | "poKarierze" | "cel" | "sklad" | "wiecej";
/** Nawigacja kariery zawodnika = nawigacja kariery menedżera (App.tsx: Klub, Skład, Tabela, Mecze, Transfery, Więcej):
 *  te same komponenty — dolny pasek na telefonie (ds/pasekDolny, chowany przy przewijaniu), boczny pasek na komputerze
 *  (ds/uklad: BocznyPasek), pozostałe działy w hubie „Więcej” (ds/siatkaDzialow). Pozycja: [id, emoji, nazwa, ikona 3D]. */
export const MENU_ZAWODNIKA: [ZakZawodnika, string, string, string][] = [
  ["kalendarz", "🗓", "Kalendarz", "klub"], ["zawodnik", "👤", "Profil", "sklad"], ["tabela", "📊", "Tabela", "tabela"],
  ["mecze", "⚽", "Mecze", "mecze"], ["kontrakt", "📝", "Kontrakt", "transfery"], ["wiecej", "⋯", "Więcej", "wiecej"],
];
/** 2.0.5: po zakończeniu kariery — podsumowanie i życie po karierze na pierwszym planie */
export const MENU_PO_KARIERZE: [ZakZawodnika, string, string, string][] = [["poKarierze", "👟", "Po karierze", ""], ["dziennik", "📓", "Dziennik", ""], ["tabela", "📊", "Tabela", "tabela"], ["swiat", "🌍", "Świat", "wiecej"]];
/** Hub „Więcej” kariery zawodnika — ta sama siatka działów co „Więcej” menedżera. */
export const DZIALY_ZAWODNIKA: Dzial<ZakZawodnika>[] = [
  { key: "szatnia", ikona: "🚪", nazwa: "Szatnia", opis: "Trener, koledzy i nastroje", grupa: "Drużyna" },
  { key: "sklad", ikona: "👕", nazwa: "Skład", opis: "XI i ustawienie — podgląd (decyduje trener)", grupa: "Drużyna" },
  { key: "kadra", ikona: "🇵🇱", nazwa: "Kadra", opis: "Powołania i zgrupowania", grupa: "Drużyna" },
  { key: "zycie", ikona: "🌱", nazwa: "Życie", opis: "Szkoła, praca, dieta, rodzina i portfel", grupa: "Poza boiskiem" },
  { key: "halaPlaza", ikona: "🏖", nazwa: "Hala i plaża", opis: "Futsal i piłka plażowa", grupa: "Poza boiskiem" },
  { key: "media", ikona: "🎤", nazwa: "Media", opis: "Kibicownik, wywiady i plotki", grupa: "Rozgłos" },
  { key: "sponsor", ikona: "🤝", nazwa: "Sponsor", opis: "Umowa sponsorska i sprzęt", grupa: "Rozgłos" },
  { key: "cel", ikona: "🎯", nazwa: "Cel kariery", opis: "Osobowość, etapy i nagrody", grupa: "Kariera" },
  { key: "dziennik", ikona: "📓", nazwa: "Dziennik", opis: "Kronika kariery i decyzje", grupa: "Kariera" },
  { key: "swiat", ikona: "🌍", nazwa: "Świat", opis: "Ligi, puchary i kluby — podgląd", grupa: "Kariera" },
];
export const GRUPY_DZIALOW = ["Drużyna", "Poza boiskiem", "Rozgłos", "Kariera"];
export const KOLOR_DZIALOW: Record<string, string> = { "Drużyna": "#1ee68f", "Poza boiskiem": "#ffce47", "Rozgłos": "#5aa9ff", "Kariera": "#c58bff" };
