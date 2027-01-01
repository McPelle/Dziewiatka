// Jedno wejście dla wszystkich zdarzeń dźwiękowych meczu: (typ, parametry, profil stadionu, licznik) → bufor stereo
// + ile wysłać do pogłosu. Używa tego silnik na żywo (Web Audio) i mikser testera (OfflineAudio/WAV) — identyczny
// dźwięk w obu. Ziarno = klucz stadionu + typ + licznik zdarzenia, więc każde kopnięcie i każdy gwizdek są inne,
// a powtórzenie meczu z tym samym kluczem brzmi tak samo.
import { Los, Praca, Stereo, dodajMono, nowyStereo, oddal, wykonaj, zakres } from "./dsp";
import { beben, gwizdek, huk, syk, kopniecie, odbicie, type Powierzchnia, type RodzajGwizdka, type RodzajKopniecia } from "./efekty";
import { powiedz } from "./mowa";
import { glosOsoby, type ProfilStadionu } from "./profil";
import { dopingP, reakcjaP } from "./tlum";

export type TypZdarzenia =
  | "gwizdek" | "kopniecie" | "odbicie" | "gol" | "golGosci" | "pudlo" | "uuu" | "obrona" | "gwizdy" | "buczenie" | "oklaski"
  | "doping" | "beben" | "okrzykZawodnika" | "okrzykTrenera" | "okrzykBramkarza" | "okrzykKibica" | "huk" | "syk";
export interface ParametryZdarzenia {
  sila?: number;
  /** Rodzaj gwizdka / kopnięcia. */
  rodzaj?: RodzajGwizdka | RodzajKopniecia;
  powierzchnia?: Powierzchnia;
  /** Pozycja w poziomie −1 (lewo) … 1 (prawo) względem kamery/słuchacza. */
  x?: number;
  /** Odległość od słuchacza [m]. */
  odleglosc?: number;
  /** Część trybun reagująca 0–1. */
  udzial?: number;
  /** Tekst okrzyku (dowolne polskie słowo — np. nazwisko kolegi) lub nazwa klubu dla dopingu. */
  tekst?: string;
  /** Klucz osoby (DNA głosu: id zawodnika/trenera/sędziego). */
  klucz?: string;
  sek?: number;
  miasto?: string;
  szablon?: number;
  /** Fragment prawdziwej przyśpiewki klubu do zaśpiewania (doping). */
  przyspiewka?: string;
  powtorzen?: number;
  /** Styl gwizdka sędziego (przestrzen/sedzia.ts — z DNA i stylu sędziowania). */
  styl?: { f: number; dl: number; sila: number; atak: number; drobne: number };
  /** Ucięcie odtwarzania po tylu sekundach (np. radość z gola przerwana chorągiewką) — stosuje silnik na żywo. */
  ucin?: number;
  /** Skąd słychać (scenariusz reakcji): sektory gospodarzy, klatka gości, cały stadion, boisko, sędzia. */
  skad?: "dom" | "gosci" | "wszyscy" | "boisko" | "sedzia";
}
export interface Wygenerowany { s: Stereo; poglos: number; trybuny: boolean }

const ZAWODNIK = ["graj", "tutaj", "dawaj", "plecy", "sam", "moja", "zostaw", "wychodzimy", "uwaga", "kryj", "hop", "do mnie", "obróć się", "jeszcze", "szybko", "na raz", "wolny", "środek", "graj go", "ej"];
const TRENER = ["wyżej", "przesuń się", "dawaj", "pressing", "wracamy", "spokojnie", "szeroko", "graj piłką", "kryj go", "uwaga", "naprzód", "ustaw się", "zamknij środek", "dobrze", "brawo", "biegamy"];
const BRAMKARZ = ["moja", "wychodzę", "mur", "zostaw", "puść", "uwaga", "dalej", "ustaw mur", "kryj", "jest"];

export const wygeneruj = (typ: TypZdarzenia, par: ParametryZdarzenia, p: ProfilStadionu, widzow: number, licznik: number, sr: number) => wykonaj(wygenerujP(typ, par, p, widzow, licznik, sr));
/** Zdarzenia tłumu są ciężkie (setki ms) — jako generator dają się liczyć w tle po kawałku. */
export function* wygenerujP(typ: TypZdarzenia, par: ParametryZdarzenia, p: ProfilStadionu, widzow: number, licznik: number, sr: number): Praca<Wygenerowany> {
  const los = new Los(`${p.klucz}|${typ}|${licznik}`);
  const x = zakres(par.x ?? los.z() * 0.4, -1, 1), S = par.sila ?? 1;
  const mono = (m: Float32Array, odl: number, pogl: number, tryb = false): Wygenerowany => { const s = nowyStereo(m.length / sr, sr); dodajMono(s, oddal(m, sr, odl), 0, x); return { s, poglos: pogl, trybuny: tryb }; };
  const glosOkrzyku = (lista: string[], rola: "zawodnik" | "trener" | "bramkarz", odl: number) => {
    const g = glosOsoby(par.klucz ?? `${p.klucz}:${rola}${los.int(0, 21)}`, rola);
    const t = par.tekst ?? los.wybierz(lista);
    return mono(powiedz(t, { glos: g, sr, los, wysilek: zakres(0.7 + 0.3 * S * los.f(), 0, 1), tempo: los.od(0.95, 1.25), przeciagnij: los.szansa(0.3) ? los.od(0.05, 0.25) : 0 }), par.odleglosc ?? odl, 0.45);
  };
  switch (typ) {
    case "gwizdek": {
      const f = par.styl?.f ?? new Los(`sedzia:${par.klucz ?? p.klucz}`).od(2650, 3300);
      return mono(gwizdek((par.rodzaj as RodzajGwizdka) ?? "krotki", los, sr, f, par.styl), par.odleglosc ?? 22, 0.55);
    }
    case "kopniecie": return mono(kopniecie(S, (par.rodzaj as RodzajKopniecia) ?? "podanie", los, sr), par.odleglosc ?? 18, 0.3);
    case "odbicie": {
      const pow = par.powierzchnia ?? (p.murawa === "sztuczna" ? "sztuczna" : "murawa");
      return mono(odbicie(pow === "murawa" && p.murawa === "sztuczna" ? "sztuczna" : pow, S, los, sr, p.slupekStal), par.odleglosc ?? 20, pow === "slupek" || pow === "poprzeczka" ? 0.6 : 0.3);
    }
    case "huk": return mono(huk(S, los, sr), par.odleglosc ?? 60, 0.85);
    case "syk": return mono(syk(par.sek ?? 2.2, S, los, sr), par.odleglosc ?? 40, 0.3);
    case "beben": return mono(beben(p.bebenF, S, los, sr), par.odleglosc ?? 30, 0.5, true);
    case "okrzykZawodnika": return glosOkrzyku(ZAWODNIK, "zawodnik", 20);
    case "okrzykTrenera": return glosOkrzyku(TRENER, "trener", 9);
    case "okrzykBramkarza": return glosOkrzyku(BRAMKARZ, "bramkarz", 28);
    case "gol": return { s: yield* reakcjaP("gol", p, widzow, { sila: S, udzial: par.udzial ?? 0.9, sek: par.sek }, los, sr), poglos: 0.5, trybuny: true };
    case "golGosci": return { s: yield* reakcjaP("gol", p, widzow, { sila: S * 0.8, udzial: par.udzial ?? 0.08, sek: par.sek ?? 6, pan: x }, los, sr), poglos: 0.6, trybuny: true };
    case "pudlo": return { s: yield* reakcjaP("jek", p, widzow, { sila: S, udzial: par.udzial ?? 0.85 }, los, sr), poglos: 0.5, trybuny: true };
    case "uuu": return { s: yield* reakcjaP("uuu", p, widzow, { sila: S, udzial: par.udzial ?? 0.8 }, los, sr), poglos: 0.5, trybuny: true };
    case "obrona": return { s: yield* reakcjaP("ooo", p, widzow, { sila: S, udzial: par.udzial ?? 0.8 }, los, sr), poglos: 0.5, trybuny: true };
    case "gwizdy": return { s: yield* reakcjaP("gwizdy", p, widzow, { sila: S, udzial: par.udzial ?? 0.7, sek: par.sek }, los, sr), poglos: 0.5, trybuny: true };
    case "buczenie": return { s: yield* reakcjaP("buczenie", p, widzow, { sila: S, udzial: par.udzial ?? 0.7, sek: par.sek }, los, sr), poglos: 0.5, trybuny: true };
    case "oklaski": return { s: yield* reakcjaP("oklaski", p, widzow, { sila: S, udzial: par.udzial ?? 0.6, sek: par.sek }, los, sr), poglos: 0.45, trybuny: true };
    case "okrzykKibica": return { s: yield* reakcjaP("okrzyk", p, widzow, { sila: S, pan: par.x }, los, sr), poglos: 0.5, trybuny: true };
    case "doping": return { s: yield* dopingP(p, widzow, { nazwa: par.tekst, miasto: par.miasto, sila: S, szablon: par.szablon, powtorzen: par.powtorzen, przyspiewka: par.przyspiewka }, los, sr), poglos: 0.55, trybuny: true };
  }
}
