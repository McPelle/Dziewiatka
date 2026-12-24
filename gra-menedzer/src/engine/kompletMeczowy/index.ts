// KOMPLET MECZOWY — jeden skrypt dla całej gry: co KAŻDY zawodnik (i bramkarz) ma na sobie w KAŻDYM meczu, wg przepisów
// IFAB/PZPN/ZPN/UEFA i realiów polskiej piłki. Składa istniejące generatory zamiast je dublować:
//   • generatorNaszywek (naszywki rozgrywek TEGO meczu: liga / STS PP / PP ZPN / UEFA / kadra / sparing) + generatorBrandinguLig
//     (śliniak sponsora tytularnego Betclic 1./2./3. Liga — TYLKO mecze ligowe i baraże, na wszystkich 6 kompletach; STS PP i
//     STS Superpuchar → logo rozgrywek na śliniaku zamiast Betclic; PP ZPN, UEFA, sparing → brak;
//     awans/spadek → automatycznie od nowego sezonu, bo szczebel z żywego stanu),
//   • generatorUbioru (rękaw długi/krótki i termo wg pogody, lajkry, rękawiczki, spodnie bramkarza, wierzch ławki, kontrola sędziego),
//   • getry.ts (getry zrolowane / do kolana / nad kolano, taśma, nagolenniki, buty i korki),
//   • nadruki.ts (numery i nazwiska wg szczebla: Ekstraklasa–3. Liga obowiązkowo, ligi ZPN — coraz rzadziej nazwiska),
//   • opaska kapitana (edycje.ts: UEFA / Ekstraklasa / 11.11 / klubowa) i żałobna.
// Bramkarz w odróżniającym stroju i kolory względem rywala i sędziego — dobór kompletów w UI (ui/strojeDane.dobierzStroje,
// sędzia: generatorSedziow/stroje.wybierzKomplet); tester sprawdza obie zasady (scripts/komplet-meczowy/tester.ts).
import type { StanGry } from "../types";
import { naszywkaMeczu, type MeczOpis, type NaszywkiMeczu } from "../generatorNaszywek";
import { opaskaKapitana, type Opaska } from "../generatorBrandinguLig/edycje";
import { ubiorZawodnika, opisUbioru, type Ubior, type WarunkiUbioru, type StrojUbioru } from "../generatorUbioru";
import { nadrukiDruzyny, rejestrujNadruki, type NadrukiDruzyny } from "./nadruki";
import { nogiZawodnika, NAZWA_WARIANTU_GETROW, type NogiZawodnika } from "./getry";
import { rejestrujKlubSprzetu } from "../generatorKorkow";
export * from "./getry";
export * from "./nadruki";

export type StanKompletu = Pick<StanGry, "ligi" | "kluby" | "sezon"> & Partial<Pick<StanGry, "zawodnicy" | "trofeaKlubow" | "historia" | "mojKlub">>;

/** Śliniak sponsora tytularnego w tym meczu (Betclic 1./2./3. Liga): czy jest, marka i dlaczego (nie). */
export interface SliniakMeczu { jest: boolean; marka: string | null; powod: string }
export function sliniakMeczu(nm: NaszywkiMeczu): SliniakMeczu {
  const n = nm.naszywki.find((x) => x.miejsce === "sliniak"), r = nm.rozgrywki;
  if (n) {
    const pp = r.rodzaj === "pucharPolski" || r.rodzaj === "superpuchar", nazwaPP = r.rodzaj === "superpuchar" ? "STS Superpuchar Polski" : "STS Puchar Polski";
    const marka = n.emblemat.typ === "sponsor" ? n.emblemat.nazwa : pp ? nazwaPP : null;
    return { jest: true, marka, powod: pp
      ? `${nazwaPP} — logo rozgrywek na przodzie pod kołnierzykiem (zamiast ligowego śliniaka)`
      : "mecz ligowy szczebla centralnego — śliniak sponsora tytularnego na wszystkich kompletach (z pola i bramkarskich)" };
  }
  const powod = r.rodzaj === "liga" || r.rodzaj === "baraz" ? (r.poziom === 1 ? "Ekstraklasa — marka sponsora w naszywce ligi na rękawie, bez śliniaka" : r.poziom >= 5 ? "liga ZPN — bez obowiązku śliniaka" : "liga bez sponsora tytularnego")
    : r.rodzaj === "pucharPolski" || r.rodzaj === "superpuchar" ? "zawodnik niepełnoletni — bez logo rozgrywek ze znakiem sponsora-bukmachera"
      : r.rodzaj === "pucharZPN" || r.rodzaj === "superpucharZPN" ? "puchar na szczeblu ZPN — bez śliniaka (ligowy sponsor znika)"
        : r.rodzaj === "uefa" ? "puchary europejskie — bez oznaczeń ligi krajowej" : r.rodzaj === "sparing" ? "sparing — bez oznaczeń rozgrywek" : "mecz reprezentacji";
  return { jest: false, marka: null, powod };
}

export interface ZawodnikKompletu { id: string; dna?: number; wiek?: number; nazwisko?: string; numer?: number; bramkarz?: boolean; kapitan?: boolean; rezerwowy?: boolean }
export interface UbiorKompletu { id: string; ubior: Ubior; nogi: NogiZawodnika; nazwiskoNaPlecach: string | null; numer: number | null; opaska: Opaska | null; opis: string }
export interface KompletMeczu {
  naszywki: NaszywkiMeczu; sliniak: SliniakMeczu; nadruki: NadrukiDruzyny; kapitan: Opaska;
  /** ubiór każdego zawodnika z listy (gdy podano `zawodnicy` i `warunki`) */ zawodnicy: UbiorKompletu[];
  uwagi: string[];
}

/** Pełny komplet meczowy klubu `klubId` w meczu `mecz`. `zawodnicy` — skład (z ławką), `warunki` — pogoda/organizator,
 *  `stroj`/`strojBr` — kolory kompletu z pola i bramkarskiego (do ubioru: termo w kolorze rękawa, taśma w kolorze getra). */
export function kompletMeczowy(s: StanKompletu, mecz: MeczOpis, klubId: string, o: { data?: Date; zawodnicy?: ZawodnikKompletu[]; warunki?: WarunkiUbioru; stroj?: StrojUbioru; strojBr?: StrojUbioru; nawierzchnia?: "naturalna" | "sztuczna"; barwy?: [string, string] } = {}): KompletMeczu {
  const nm = naszywkaMeczu(s as never, mecz, klubId, { data: o.data });
  const r = nm.rozgrywki, k = s.kluby[klubId];
  const lg = s.ligi.find((l) => l.kluby.includes(klubId));
  const nadruki = nadrukiDruzyny(klubId, s.sezon, k?.poziom ?? r.poziom, lg?.nazwa ?? r.nazwaLigi);
  rejestrujNadruki(k?.zawodnicy, nadruki);
  try { rejestrujKlubSprzetu(s as never, klubId, o.data); } catch { /* generatorKorkow: rejestr unikalności butów w drużynie */ }
  const kapitan = opaskaKapitana(r, { data: o.data, barwy: o.barwy, druzyna: k ? { id: klubId, nazwa: k.nazwa } : undefined }); // 2.1.18: opaska klubowa
  const uwagi: string[] = [nadruki.opis];
  const zaw: UbiorKompletu[] = [];
  if (o.zawodnicy && o.warunki && o.stroj) {
    const w: WarunkiUbioru = { ...o.warunki, poziom: o.warunki.poziom ?? r.poziom, nawierzchnia: o.warunki.nawierzchnia ?? o.nawierzchnia };
    for (const [i, z] of o.zawodnicy.entries()) {
      const st = z.bramkarz ? o.strojBr ?? o.stroj : o.stroj;
      const rola = z.bramkarz ? (z.rezerwowy ? "rezerwowyBramkarz" : "bramkarz") : z.rezerwowy ? "rezerwowy" : "pole";
      const ub = ubiorZawodnika({ id: z.id, wiek: z.wiek, dna: z.dna, nazwisko: z.nazwisko, numer: z.numer }, w, st, rola);
      const nogi = ub.nogi ?? nogiZawodnika(z, { temp: w.temp, opad: w.opad, nawierzchnia: w.nawierzchnia, poziom: w.poziom, organizator: w.organizator }, st.getry, !!z.bramkarz, st.getryDol);
      const numer = nadruki.numery === "stale" ? z.numer ?? null : i + 1; // ligi ZPN bez stałych numerów: numer z protokołu (kolejność)
      const naPlecach = nadruki.nazwiska && z.nazwisko ? z.nazwisko : null;
      const opaska = z.kapitan ? kapitan : null;
      const opis = [opisUbioru(ub), NAZWA_WARIANTU_GETROW[nogi.getry.wariant], nogi.tasma ? `taśma ${nogi.tasma.miejsce === "kostka" ? "przy kostce" : "pod kolanem"} w kolorze getra` : "", `ochraniacze: ${nogi.nagolenniki.opis}${nogi.nagolenniki.wystajeCm ? ` (wystają ${nogi.nagolenniki.wystajeCm.toString().replace(".", ",")} cm nad getrą)` : ""}`, nogi.buty.opis, opaska ? "opaska kapitana" : ""].filter(Boolean).join(", ");
      zaw.push({ id: z.id, ubior: ub, nogi, nazwiskoNaPlecach: naPlecach, numer, opaska, opis });
    }
  }
  return { naszywki: nm, sliniak: sliniakMeczu(nm), nadruki, kapitan, zawodnicy: zaw, uwagi };
}
