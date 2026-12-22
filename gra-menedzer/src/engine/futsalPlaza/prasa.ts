// H45 (sesja 3) — prasa i wywiady w hali i na plaży (wersja streszczona; ten sam kod w 4 karierach). Los: losFP "prasaFP".
// MODEL GRY (README): brak regulacji. Redakcje — własne, fikcyjne marki gry (bez prawdziwych tytułów i logo). Artykuł po ważnym wydarzeniu
// (medal w rozgrywkach, tytuł, nagroda, mecz reprezentacji z golem, przejście do futsalu); wywiad — pytanie z trzema odpowiedziami, gracz wybiera
// (AI — odpowiedź zależna od charakteru: losowo), skutek: morale ±, rozpoznawalność (licznik prasowy osoby).
import type { StanGry, Zawodnik } from "../types";
import { dzienB, decydujeGracz, logB, osobaB, pelne } from "../smaczkiB/stan";
import { losFP, osobaFP } from "./stan";
import { tekstFP } from "./rozmowy";
import type { OsobaFP } from "./typy";

export const MEDIA_FP = ["Tygodnik Hala i Plaża", "Serwis Parkiet", "Radio Bryza", "Portal Piąty Zawodnik", "Magazyn Piasek"];
export const ODPOWIEDZI = [
  { kod: "skromnie", tekst: "Zasługa całej drużyny — ja tylko dołożyłem swoje.", morale: 2, rozglos: 1 },
  { kod: "pewnie", tekst: "Pracowałem na to cały sezon i chcę więcej.", morale: 4, rozglos: 3 },
  { kod: "klub", tekst: "Najważniejsza jest piłka 11-osobowa, hala to dodatek.", morale: 1, rozglos: 0 },
];
export interface WywiadFP { id: string; d: number; media: string; pytanie: string }
type Os = OsobaFP & { prasa?: { artykuly: number; rozglos: number; wywiad?: WywiadFP; odpowiedzi: number } };
const pr = (o: OsobaFP) => ((o as Os).prasa ??= { artykuly: 0, rozglos: 0, odpowiedzi: 0 });

/** Artykuł po wydarzeniu (raport dnia) i — co drugi raz — prośba o wywiad. */
export function artykulFP(s: StanGry, z: Zawodnik, o: OsobaFP, klucz: string, tytul: string, tresc: string): void {
  const P = pr(o); const r = losFP(s, "prasaFP", z.id, klucz); const media = r.wybierz(MEDIA_FP);
  P.artykuly++; P.rozglos += 1;
  logB(s, osobaB(s, z.id), 31, "📰", tekstFP(s, "prasa", `pr|${z.id}|${klucz}`, { media, tytul, tresc, imie: pelne(z) }), 2);
  if (P.wywiad || !r.szansa(0.5)) return;
  const pytanie = r.wybierz(["Jak godzisz halę z ligą?", "Co dał Ci ten sezon?", "Myślisz o kadrze?", "Czy futsal to Twoja przyszłość?"]);
  P.wywiad = { id: `w${dzienB(s)}${r.int(10, 99)}`, d: dzienB(s), media, pytanie };
  logB(s, osobaB(s, z.id), 31, "🎙", tekstFP(s, "wywiad_pytanie", `wy|${z.id}|${klucz}`, { media, pytanie, imie: pelne(z) }), 1);
  if (!decydujeGracz(s, z.id)) odpowiedzFP(s, z.id, r.wybierz(ODPOWIEDZI).kod);
}
export function odpowiedzFP(s: StanGry, zid: string, kod: string): string {
  const z = s.zawodnicy[zid]; const o = osobaFP(s, zid); const P = pr(o); const W = P.wywiad; const A = ODPOWIEDZI.find((x) => x.kod === kod);
  if (!z || !W || !A) return "Brak wywiadu.";
  z.morale = Math.max(0, Math.min(100, z.morale + A.morale)); P.rozglos += A.rozglos; P.odpowiedzi++; delete P.wywiad;
  logB(s, osobaB(s, zid), 31, "🎙", `${W.media}: „${A.tekst}” — mówi ${pelne(z)}.`, 1);
  return `Wywiad dla: ${W.media}.`;
}
export const prasaDoUI = (o: OsobaFP | undefined) => { const P = (o as Os | undefined)?.prasa; return { artykuly: P?.artykuly ?? 0, rozglos: P?.rozglos ?? 0, wywiad: P?.wywiad, odpowiedzi: ODPOWIEDZI }; };
