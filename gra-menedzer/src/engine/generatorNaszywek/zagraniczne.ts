// Naszywki i napisy LIG ZAGRANICZNYCH klubów UEFA (#84 / #1162 D, łatka 1.7): klub zagraniczny (id „euro:ENG-arsenal” albo
// „ENG-arsenal”) w meczu swojej ligi krajowej nosi naszywkę TEJ ligi — nigdy polskiej (Ekstraklasa, Betclic, ZPN, śliniak STS).
// Czysty TypeScript: silnik mówi, CO i GDZIE; obraz (prawdziwy plik z oficjalnej strony ligi) dobiera UI:
// src/ui/naszywkiZagraniczne.ts (assets/naszywki/liga_*.png). Źródła plików i zasad: scripts/naszywki/ZRODLA_ZAGRANICZNE.md (NIE w UI).
//
// Zasada „oryginał albo nic”: liga bez pewnego oryginalnego znaku (plik: false) NIE dostaje naszywki ani zastępczej odznaki —
// silnik zwraca udokumentowany brak (strój bez naszywki ligi, jak dotąd). Puchary krajowe za granicą (FA Cup, DFB-Pokal, Copa del
// Rey…) — znaki z partnerem tytularnym albo niedostępne w oficjalnych plikach → brak naszywki.
//
// Napisy wg regulaminów lig (praktyka meczowa, opis w ZRODLA_ZAGRANICZNE.md): we wszystkich ligach z katalogu nazwisko nad numerem
// na plecach; numer z przodu koszulki obowiązkowy w LaLiga (Hiszpania) i Ligue 1 (Francja) — `numerPrzod`.
import type { Naszywka, Rozgrywki } from "./typy";

export interface LigaZagraniczna {
  /** kod UEFA federacji (ENG, GER…) */ kraj: string;
  /** nazwa ligi do wyświetlenia (bez sponsora tytularnego — zasada gry: bez prawdziwych marek komercyjnych) */ nazwa: string;
  /** organizator */ org: string;
  /** krajowy puchar (nazwa) — tylko do opisu braku naszywki */ puchar?: string;
  /** jest prawdziwy plik znaku ligi w zasobach gry (assets/naszywki/liga_<kraj>.png) */ plik: boolean;
  /** miejsce naszywki ligi (praktyka meczowa ligi) */ miejsce?: "rekawPrawy";
  /** numer z przodu koszulki obowiązkowy w lidze */ numerPrzod?: boolean;
  /** nazwisko nad numerem na plecach obowiązkowe */ nazwisko: boolean;
}

/** Ligi krajowe federacji UEFA, których kluby są w grze (kluby-europejskie). Kolejność: ranking UEFA. */
export const LIGI_ZAGRANICZNE: Record<string, LigaZagraniczna> = {
  ENG: { kraj: "ENG", nazwa: "Premier League", org: "The Football Association Premier League", puchar: "Puchar Anglii (FA Cup)", plik: true, miejsce: "rekawPrawy", nazwisko: true },
  ITA: { kraj: "ITA", nazwa: "Serie A", org: "Lega Nazionale Professionisti Serie A", puchar: "Puchar Włoch", plik: false, nazwisko: true },
  ESP: { kraj: "ESP", nazwa: "LaLiga", org: "LaLiga", puchar: "Puchar Króla", plik: false, nazwisko: true, numerPrzod: true },
  GER: { kraj: "GER", nazwa: "Bundesliga", org: "DFL Deutsche Fußball Liga", puchar: "Puchar Niemiec (DFB-Pokal)", plik: true, miejsce: "rekawPrawy", nazwisko: true },
  FRA: { kraj: "FRA", nazwa: "Ligue 1", org: "Ligue de Football Professionnel", puchar: "Puchar Francji", plik: false, nazwisko: true, numerPrzod: true },
  POR: { kraj: "POR", nazwa: "Liga Portugal", org: "Liga Portugal", puchar: "Puchar Portugalii", plik: false, nazwisko: true },
  NED: { kraj: "NED", nazwa: "Eredivisie", org: "Eredivisie CV", puchar: "Puchar Holandii (KNVB Beker)", plik: true, miejsce: "rekawPrawy", nazwisko: true },
  BEL: { kraj: "BEL", nazwa: "Jupiler Pro League", org: "Pro League", puchar: "Puchar Belgii", plik: false, nazwisko: true },
};

const KOD = /^(?:euro:)?([A-Z]{3})-/;
/** Kod federacji klubu zagranicznego z id („euro:ENG-arsenal” / „ENG-arsenal”) albo null (klub polski). */
export function krajKlubuZagranicznego(klubId: string, znanyPolski?: boolean): string | null {
  if (znanyPolski) return null;
  const m = KOD.exec(klubId); return m && m[1] !== "POL" ? m[1] : null;
}

export interface NaszywkiLigiZagranicznej { naszywki: Naszywka[]; brak?: string; liga?: LigaZagraniczna }

/** Naszywki klubu zagranicznego w meczu jego ligi krajowej (r.rodzaj liga/baraż) albo krajowego pucharu (pucharPolski/pucharZPN
 *  przekazane dla klubu zagranicznego = jego krajowy puchar). */
export function naszywkiLigiZagranicznej(r: Rozgrywki, kraj: string): NaszywkiLigiZagranicznej {
  const l = LIGI_ZAGRANICZNE[kraj];
  if (r.rodzaj === "pucharPolski" || r.rodzaj === "pucharZPN" || r.rodzaj === "superpuchar" || r.rodzaj === "superpucharZPN") {
    return { naszywki: [], liga: l, brak: `${l?.puchar ?? "Krajowy puchar"} — strój bez naszywki rozgrywek (brak oryginalnego znaku w grze).` };
  }
  if (!l) return { naszywki: [], brak: "Liga krajowa klubu zagranicznego — strój bez naszywki ligi (brak oryginalnego znaku w grze)." };
  if (!l.plik || !l.miejsce) return { naszywki: [], liga: l, brak: `${l.nazwa} — strój bez naszywki ligi (brak oryginalnego znaku w grze).` };
  return {
    liga: l,
    naszywki: [{ id: `zagr:${kraj}`, nazwa: `Naszywka ${l.nazwa}`, emblemat: { typ: "odznaka", wzor: "ligaZagraniczna", podpis: kraj }, miejsce: l.miejsce, maxCm2: 81, styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V2", zrodla: [`scripts/naszywki/ZRODLA_ZAGRANICZNE.md — ${kraj}`], uwaga: `znak ${l.org} na prawym rękawie (praktyka meczowa ligi)` }],
  };
}
