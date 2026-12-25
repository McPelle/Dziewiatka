// P150 (sesja 3) — asystent przepisów „Dlaczego nie gra?” w hali i na plaży (ten sam kod w 4 karierach). Zbiera warunki, które silnik dnia
// faktycznie sprawdza przed meczem drugiej dyscypliny (dzien.ts → rozegrajLigi), z ich podstawą w przepisach (README, punkty H33, P124–P126,
// P132, P144 i zasady łączenia dyscyplin z 2.0.6): uprawnienie i zgoda klubu macierzystego (uchwała PZPN VII/104), okno rejestracyjne
// (Extranet), uraz, kondycja, pauza za kartki, kolizja z meczem 11-osobowym, okres przygotowawczy, wiek seniora. Czysta funkcja (odczyt).
import type { StanGry } from "../types";
import { dataB, isoB } from "../smaczkiB/stan";
import { odczytFP, osobaFPOdczyt } from "./stan";
import { uprawnienie } from "./zgoda";
import { graWOkresiePrzygotowawczym } from "./oboz";
import { dopuszczenieNaPlaze, juniorMozeGracSeniorow } from "./przepisyMeczu";
import type { Dyscyplina, OsobaFP } from "./typy";

export interface PowodFP { kod: string; ok: boolean; tekst: string }
export function dlaczegoNieGra(s: StanGry, zid: string, d: Dyscyplina): { gra: boolean; powody: PowodFP[] } {
  const z = s.zawodnicy[zid]; if (!z) return { gra: false, powody: [{ kod: "brak", ok: false, tekst: "brak zawodnika" }] };
  const o = osobaFPOdczyt(s, zid); const u = o?.udzial[d]; const dzis = isoB(dataB(s)); const P: PowodFP[] = [];
  const L = u ? odczytFP(s)?.ligi[u.ligaKey] : undefined; const nast = L ? L.terminy.find((t, k) => !L.wyniki[k] && t >= dzis) : undefined;
  P.push(u ? { kod: "druzyna", ok: true, tekst: `gra w drużynie ${u.druzyna} (${u.ligaNazwa})` } : { kod: "druzyna", ok: false, tekst: "nie ma drużyny w tej dyscyplinie — potrzebna oferta i dołączenie" });
  const up = uprawnienie(s, z, d, u?.druzyna); P.push({ kod: "uprawnienie", ok: up.moze, tekst: `prawo gry: ${up.powod}` });
  const wiek = juniorMozeGracSeniorow(z.wiek, o?.junior?.rodzice === true, o?.junior?.lekarz === true); P.push({ kod: "wiek", ok: wiek.moze, tekst: `wiek: ${wiek.powod}` });
  if (u?.uprawnionyOd) P.push({ kod: "okno", ok: (nast ?? dzis) >= u.uprawnionyOd, tekst: `uprawnienie w Extranecie od ${u.uprawnionyOd} (okno rejestracyjne)` });
  P.push(z.uraz ? { kod: "uraz", ok: false, tekst: `uraz: ${z.uraz.typ}` } : { kod: "uraz", ok: true, tekst: "zdrowy" });
  P.push({ kod: "kondycja", ok: (z.kondycja ?? 100) >= 35, tekst: `kondycja ${Math.round(z.kondycja ?? 100)} (poniżej 35 — odpoczywa)` });
  if (u?.pauza) P.push({ kod: "pauza", ok: false, tekst: `pauza za kartki: ${u.pauza} ${u.pauza === 1 ? "mecz" : "mecze"}` });
  if (nast && o) { const ob = graWOkresiePrzygotowawczym(s, z, o as OsobaFP, nast); P.push({ kod: "oboz", ok: ob.moze, tekst: ob.moze ? `następny mecz ${nast}` : ob.powod! }); }
  if (d === "plaza") { const nw = dopuszczenieNaPlaze(true, u?.nnw !== false); // P132: ten sam warunek co dzien.ts → rozegrajLigi
    P.push(u ? { kod: "nnw", ok: nw.ok, tekst: `dopuszczenie do turnieju: ${nw.powod}` } : { kod: "nnw", ok: true, tekst: "ubezpieczenie NNW i dokument — przy zgłoszeniu do drużyny" }); }
  P.push({ kod: "kolizja", ok: true, tekst: z.klubId === s.mojKlub ? "w dniu meczu 11-osobowego mecz hali i plaży przepada (kolizja terminów)" : "kolizje terminów — sprawdzane w dniu meczu" });
  return { gra: P.every((p) => p.ok), powody: P };
}
