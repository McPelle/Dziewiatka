// P68: „Ile mamy na sprzedanych” — przegląd praw klubu gracza do zawodników, którzy od niego odeszli, i tego, co z nich
// już wpłynęło. Tylko odczyt danych, które liczy i wypłaca istniejący kod:
//  • procent od następnej sprzedaży (Zawodnik.odsprzedaz; za granicą RuchZagr.ods) — wypłata: sezon.wyplacOdsprzedaz /
//    wyplacUdzialOdsprzedazy;
//  • prawo odkupu i pierwokupu (StanRynkuTr.prawa — operacje.prawoGracza, wykonajOdkup, skorzystajZPierwokupu);
//  • wkład solidarnościowy FIFA za wychowanków i szkolonych (RSTP zał. 5): wyjazd wychowanka z klubu gry za granicę
//    (generatorRynku/zagranica, udział SOLIDARNOSC_WYJAZD) i dalsze transfery za granicą (RuchZagr.sol);
//  • co wpłynęło: StanRynkuTr.wpl (zapisywane przy wypłacie, kwoty zaksięgowane w księdze w kategorii „transfery”).
// Szacunek = wycena transferowa (rynekTransferowy/wycena) × udział; za granicą — kwota ostatniego transferu × udział
// (dalszy transfer w modelu to 0,5–1,5 tej kwoty, średnio tyle samo — MODEL).
import type { StanGry } from "../types";
import type { WplywZPrawa } from "./typy";
import { wycenaTransferowa } from "./wycena";
import { stanRynku } from "../generatorRynku/stan";
import { SOLIDARNOSC_WYJAZD, WIEK_KONCA_ZAGR } from "../generatorRynku/zagranica";
import { sumySezonu } from "../ksiegaFinansow/ksiega";
import { imieINazwisko } from "../odmiana";

export type TypPrawa = "odsprzedaz" | "odkup" | "pierwokup" | "solidarnosc";
export interface PozycjaPrawa {
  typ: TypPrawa; zId?: string; kto: string; gdzie: string;
  /** % kwoty następnego transferu (sell-on, solidarność). */ proc?: number;
  /** Kwota odkupu ustalona w umowie (zł). */ kwota?: number;
  /** Wycena transferowa zawodnika (zł; za granicą — kwota ostatniego transferu). */ wycena: number;
  /** Szacowany wpływ (zł): wycena × %; przy odkupie — o ile wycena przewyższa kwotę odkupu (0 przy pierwokupie). */ szac: number;
  /** Ostatni sezon, w którym prawo działa. */ doS?: number;
  /** Tylko przy transferze za granicę (solidarność FIFA). */ zagranica?: boolean;
}
export interface PrawaZeSprzedazy { pozycje: PozycjaPrawa[]; szacRazem: number; wplywy: WplywZPrawa[]; wplynelo: number; wplyneloSezon: number; ksiegaTransferySezon: number | null }

const r100 = (x: number) => Math.round(x / 100) * 100;

export function prawaZeSprzedazy(s: StanGry): PrawaZeSprzedazy {
  const moj = s.kluby[s.mojKlub]; const poz: PozycjaPrawa[] = [];
  if (moj) {
    for (const z of Object.values(s.zawodnicy)) {
      if (!z || z.klubId === moj.id) continue;
      const gdzie = z.klubId ? s.kluby[z.klubId]?.nazwa ?? "?" : "bez klubu";
      if (z.odsprzedaz?.klubId === moj.id) { const w = wycenaTransferowa(s, z); poz.push({ typ: "odsprzedaz", zId: z.id, kto: imieINazwisko(z), gdzie, proc: z.odsprzedaz.proc, wycena: w, szac: r100(w * z.odsprzedaz.proc / 100) }); }
      // wychowanek w innym klubie gry: udział przy wyjeździe za granicę (ten sam współczynnik co wypłata w generatorRynku/zagranica)
      if (z.wychowanek === moj.nazwa && z.klubId && z.klubId !== moj.id) { const w = wycenaTransferowa(s, z); poz.push({ typ: "solidarnosc", zId: z.id, kto: imieINazwisko(z), gdzie, proc: SOLIDARNOSC_WYJAZD * 100, wycena: w, szac: r100(w * SOLIDARNOSC_WYJAZD), zagranica: true }); }
    }
    for (const p of s.rynekTr?.prawa ?? []) {
      const z = s.zawodnicy[p.z];
      if (p.dla !== moj.id || p.doS < s.sezon || !z || z.klubId !== p.u) continue; // jak operacje.prawoGracza
      const w = wycenaTransferowa(s, z);
      poz.push({ typ: p.typ, zId: z.id, kto: imieINazwisko(z), gdzie: s.kluby[p.u]?.nazwa ?? "?", kwota: p.kw, wycena: w, szac: p.typ === "odkup" ? Math.max(0, w - (p.kw ?? 0)) : 0, doS: p.doS });
    }
    for (const x of s.rynekGen ? stanRynku(s).zagr : []) {
      if (x.t !== "wyjazd") continue;
      const baza = x.dal?.kw ?? x.kw;
      if (x.ods?.[0] === moj.id) poz.push({ typ: "odsprzedaz", kto: x.n, gdzie: `${x.do}`, proc: x.ods[1], wycena: baza, szac: r100(baza * x.ods[1] / 100), zagranica: true });
      const sol = x.sol?.find(([n]) => n === moj.nazwa);
      if (sol && x.w != null && x.w + (s.sezon - x.s) <= WIEK_KONCA_ZAGR) poz.push({ typ: "solidarnosc", kto: x.n, gdzie: `${x.do}`, proc: sol[1], wycena: baza, szac: r100(baza * sol[1] / 100), zagranica: true });
    }
  }
  const wplywy = [...(s.rynekTr?.wpl ?? [])].reverse();
  const ks = moj ? sumySezonu(s, moj.id)?.sumy.transfery : undefined;
  return {
    pozycje: poz.sort((a, b) => b.szac - a.szac),
    szacRazem: poz.filter((p) => p.typ === "odsprzedaz" || p.typ === "solidarnosc").reduce((a, p) => a + p.szac, 0),
    wplywy, wplynelo: wplywy.reduce((a, w) => a + w.kw, 0), wplyneloSezon: wplywy.filter((w) => w.s === s.sezon).reduce((a, w) => a + w.kw, 0),
    ksiegaTransferySezon: ks ? ks[0] : null,
  };
}
