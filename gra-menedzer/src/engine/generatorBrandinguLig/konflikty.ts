// Wyłączność branżowa: klub ma sponsora z tej samej branży co sponsor tytularny rozgrywek (np. inny bukmacher w Betclic
// 1. Lidze, inny bank w PKO BP Ekstraklasie, bukmacher w STS PP). Co mówią dokumenty:
//  • Podręcznik marketingowy PZPN 2025/26 NIE zakazuje klubom konkurencyjnych sponsorów na strojach — reklamy z umów
//    indywidualnych są dozwolone (art. 6 ust. 24–26), ale miejsca ligowe (śliniak, prawy rękaw, w 1. Lidze także pole nad
//    nazwiskiem), tablica centralna 6×1 m i ścianki konferencyjna/wywiadów należą do ligi (art. 3) → konkurent tam nie wejdzie;
//  • art. 9: partner „betting rights” ma wyłączność zbierania danych bukmacherskich na stadionie — klubowy bukmacher nie dostaje
//    akredytacji do zbierania danych;
//  • UEFA: sponsor na piersi i rękawie musi być sponsorem z rozgrywek krajowych; ograniczenia prawa kraju meczu (art. 27.02, 31.06–31.07).
// W grze: konflikt NIE jest karą ani zakazem — obniża ekspozycję (mniej nośników) → generatorReklamStroju wycenia umowę niżej.
import type { Sponsor } from "../types";
import type { Rozgrywki } from "../generatorNaszywek/typy";
import { zrodlo } from "../generatorNaszywek/zrodla";
import { branzaMarki, sponsorTytularnyRozgrywek, type Branza } from "./sponsorLigi";

export interface KonfliktBranzowy { sponsor: string; typ: Sponsor["typ"]; branza: Branza; sponsorLigi: string; skutek: string; zakazNaStroju: boolean; mnoznikEkspozycji: number; zrodlo: string }

const BRANZA_TYPU: Partial<Record<Sponsor["typ"], Branza>> = { bukmacher: "bukmacher", finansowy: "bank", producent: "sport", techniczny: "sport" };

/** Branża umowy klubu (typ umowy, a gdy nieokreślony — po nazwie marki). */
export function branzaUmowy(sp: Pick<Sponsor, "nazwa" | "typ">): Branza { return BRANZA_TYPU[sp.typ] ?? branzaMarki(sp.nazwa); }

export function konfliktySponsorow(r: Rozgrywki, lista: Pick<Sponsor, "nazwa" | "typ">[]): KonfliktBranzowy[] {
  const st = sponsorTytularnyRozgrywek(r);
  if (!st?.sponsor || st.branza === "inna") return [];
  const out: KonfliktBranzowy[] = [];
  for (const sp of lista) {
    const b = branzaUmowy(sp);
    if (b !== st.branza) continue;
    if (st.branza === "sport" && sp.typ === "producent") continue; // producent strojów ≠ sponsor tytularny-sklep: różne kategorie praw
    const pzpn = r.poziom <= 4 && r.poziom >= 2;
    out.push({
      sponsor: sp.nazwa, typ: sp.typ, branza: b, sponsorLigi: st.sponsor,
      skutek: pzpn || r.rodzaj === "pucharPolski"
        ? `Konkurent ${st.sponsor}: na stroju dozwolony (umowa indywidualna klubu), ale bez ścianek ligowych i tablicy centralnej${b === "bukmacher" ? "; bez akredytacji do zbierania danych bukmacherskich (art. 9)" : ""}.`
        : `Konkurent ${st.sponsor}: regulamin marketingowy Ekstraklasy S.A. (zał. 1) niepubliczny — w grze jak w ligach PZPN (bez zakazu na stroju, bez nośników ligi).`,
      zakazNaStroju: false,
      mnoznikEkspozycji: b === "bukmacher" ? 0.9 : 0.95,
      zrodlo: r.poziom === 1 ? zrodlo("regEkstra2627") : zrodlo("pmBetclic2526"),
    });
  }
  return out;
}
