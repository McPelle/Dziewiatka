// ZG1 — kto przyjeżdża wesprzeć drużynę na meczu. Jedno miejsce dla całej gry: komunikaty, liczby (engine/sezon.ts, trybunyKibicow/zgody.ts), opis wyjazdu (generatorKibicow/wyjazd.ts) i trybuny 3D (ui/MeczNaZywo.tsx → engine/kibice.wsparcieKibicow).
// ZASADA (decyzja gracza 31.12.2026): kto ma zgodę albo układ z OBIEMA drużynami meczu, nie przyjeżdża wcale — ani do młyna gospodarzy, ani do sektora gości. Bez wyjątku dla sojuszu trzech klubów.
// Relacje: dane oraz zmienione w grze (s.relacjeDyn). Rezerwy mają relacje pierwszej drużyny. Odległości — MODEL.
import { AFILIACJE } from "../../data/derby";
import { odlegloscDrogowa } from "../../data/miasta";
import { AFILIACJE_DODATKOWE, ZGODNE_OBOZY } from "../../data/obozy";
import { najblizejStadionu } from "../mapaKibicow";
import { hasz } from "../generatorKibicow/los";
import { podpisKlubow } from "../podpisKlubow";
import type { Klub, StanGry } from "../types";
import { druzynaKibicow } from "./druzyna";
import { paryDanych, relacjaKlubow, toRezerwy } from "./siec";
import type { TypRelacji } from "./typy";

let _ix: { n: number; m: Map<string, string[]> } | null = null;
/** nazwa klubu → kluby, z którymi ma w danych zgodę, układ albo wspólny obóz */
function partnerzyDanych(): Map<string, string[]> {
  const pary = paryDanych(); if (_ix && _ix.n === pary.length) return _ix.m;
  const m = new Map<string, Set<string>>(), dod = (a: string, b: string) => (m.get(a) ?? m.set(a, new Set()).get(a)!).add(b);
  for (const [a, b, t] of pary) if (t !== "kosa") { dod(a, b); dod(b, a); } for (const [a, b] of ZGODNE_OBOZY) { dod(a, b); dod(b, a); }
  return (_ix = { n: pary.length, m: new Map([...m].map(([k, v]) => [k, [...v].sort()])) }).m;
}
const _nazwy = new WeakMap<object, { n: string; m: Map<string, Klub> }>();
function poNazwie(s: StanGry): Map<string, Klub> { const n = podpisKlubow(s.kluby); let c = _nazwy.get(s.kluby); if (!c || c.n !== n) { const m = new Map<string, Klub>(); for (const k of Object.values(s.kluby)) if (k && !k.rezerwaDla && !m.has(k.nazwa)) m.set(k.nazwa, k); c = { n, m }; _nazwy.set(s.kluby, c); } return c.m; }
let _obozy: Set<string> | null = null; const wObozie = (a: string, b: string) => (_obozy ??= new Set(ZGODNE_OBOZY.flatMap(([x, y]) => [`${x}\n${y}`, `${y}\n${x}`]))).has(`${a}\n${b}`);

/** Relacja kibiców dwóch klubów (dane i zmiany w grze); wspólny obóz bez innej relacji liczy się jak układ. */
export function relacjaKibicow(s: StanGry, a: Klub, b: Klub): TypRelacji | null { return relacjaKlubow(s, a.id, b.id)?.typ ?? (wObozie(druzynaKibicow(s, a).nazwa, druzynaKibicow(s, b).nazwa) ? "uklad" : null); }
/** Czy kibice klubu mają zgodę albo układ z obiema drużynami meczu — wtedy na ten mecz nie jadą. */
export function przyjacielObu(s: StanGry, k: Klub, a: Klub, b: Klub): boolean { const p = (x: Klub) => { const r = relacjaKibicow(s, k, x); return r === "zgoda" || r === "uklad"; }; return p(a) && p(b); }

export interface EkipaWsparcia { klub: Klub; typ: "zgoda" | "uklad" | "oboz"; /** ma kosę z rywalem */ wrog: boolean; km: number; /** ilu przyjechało na ten mecz */ osob: number }
/** ZG2: ilu przyjechało (0 — tym razem nikt). WZÓR: 1320 meczów Ekstraklasy z podsumowań kolejek widzewtomy.net — goście mieli wsparcie w ok. 1/3 meczów, delegacja zwykle 4–37 osób (połowa), mediana 12, co dziesiąta ponad 95, wyjątkowo 500–1000.
 *  Dalej i na zwykły mecz mniej, na wspólnego wroga i na derby więcej. MODEL: przeliczniki i to samo dla wsparcia gospodarzy oraz niższych lig (tam mniejsze grupy). Stałe dla meczu, bez losowania silnika. */
export function delegacja(s: StanGry, e: Omit<EkipaWsparcia, "osob">, klub: Klub, rywal: Klub | undefined, miasto: string, derby: boolean): number {
  const z = `delegacja|${s.sezon}|${s.kolejka}|${miasto}|${klub.nazwa}|${rywal?.nazwa ?? ""}|${e.klub.nazwa}`, u = (i: number) => (hasz(`${z}|${i}`) % 99991 + 0.5) / 99991, pewna = e.typ === "zgoda" && (e.wrog || derby) && e.km <= 100;
  const p = (e.typ === "zgoda" ? 0.17 : e.typ === "uklad" ? 0.1 : 0.3) + (e.km <= 60 ? 0.2 : e.km <= 150 ? 0.08 : e.km > 300 ? -0.06 : 0) + (e.wrog ? 0.28 : 0) + (derby ? 0.3 : 0); if (!pewna && u(1) >= p) return 0;
  const mu = 1.74 + (e.wrog ? 0.7 : 0) + (derby ? 0.6 : 0) - Math.max(0, e.km - 120) / 400 + (e.typ === "zgoda" ? 0.1 : -0.2) + (e.klub.poziom <= 2 ? 0.35 : e.klub.poziom <= 4 ? 0 : -0.3) - (klub.poziom >= 5 ? 0.7 : 0), n = Math.sqrt(-2 * Math.log(u(2))) * Math.cos(6.28318 * u(3));
  return Math.max(2, Math.min(klub.poziom <= 4 ? 1000 : 60, Math.round(Math.exp(mu + 1.45 * n)))); }
/** Ekipy wspierające drużynę `klub0` w meczu z `rywal0` rozgrywanym w mieście `miasto`; najważniejsze na początku. */
export function ekipyWsparcia(s: StanGry, klub0: Klub, rywal0: Klub | undefined, miasto: string, derby: boolean, woj?: string, /** także ci, którzy tym razem nie przyjechali */ wszystkie = false): EkipaWsparcia[] {
  const klub = druzynaKibicow(s, klub0), rywal = rywal0 ? druzynaKibicow(s, rywal0) : undefined; if (toRezerwy(klub.nazwa) || (rywal && rywal.id === klub.id)) return [];
  const N = poNazwie(s), out = new Map<string, Omit<EkipaWsparcia, "osob">>(), kand = new Set(partnerzyDanych().get(klub.nazwa) ?? []);
  for (const r of s.relacjeDyn ?? []) if (r.typ !== "kosa") { if (r.a === klub.nazwa) kand.add(r.b); else if (r.b === klub.nazwa) kand.add(r.a); }
  const wolny = (k: Klub | undefined): k is Klub => !!k && k.id !== klub.id && k.id !== klub0.id && k.id !== rywal?.id && !k.rezerwaDla && !(rywal && ["zgoda", "uklad"].includes(relacjaKibicow(s, k, rywal) ?? ""));
  for (const n of kand) { const k = N.get(n); if (!wolny(k)) continue; const typ = relacjaKibicow(s, klub, k); if (typ !== "zgoda" && typ !== "uklad") continue; // zerwana w grze
    const km = odlegloscDrogowa(k.miasto, miasto, k.woj, woj), wrog = !!rywal && relacjaKibicow(s, k, rywal) === "kosa", daleko = derby || wrog; // „wróg przyjaciela”: zgoda jedzie choćby z daleka
    if (typ === "zgoda" ? daleko || km <= 320 : km <= (daleko ? 500 : 160)) out.set(k.nazwa, { klub: k, typ, wrog, km });
    else { const bl = najblizejStadionu(k.nazwa, miasto, woj); if (bl && bl.km <= 60) out.set(k.nazwa, { klub: k, typ, wrog, km: bl.km }); } } // KM1: klub jest daleko, ale jego kibice mieszkają pod stadionem
  // obóz: miejscowe kluby, których kibice sympatyzują z tą drużyną — tylko na derby
  if (derby) for (const z of [AFILIACJE, AFILIACJE_DODATKOWE]) for (const n of Object.keys(z)) if (z[n] === klub.nazwa && !out.has(n)) { const k = N.get(n); if (wolny(k)) out.set(n, { klub: k, typ: "oboz", wrog: false, km: odlegloscDrogowa(k.miasto, miasto, k.woj, woj) }); }
  const w = (e: Omit<EkipaWsparcia, "osob">) => (e.wrog ? 2 : 0) + (e.typ === "zgoda" ? 1 : e.typ === "uklad" ? 0.5 : 0); return [...out.values()].sort((a, b) => w(b) - w(a) || a.km - b.km || a.klub.nazwa.localeCompare(b.klub.nazwa)).slice(0, 12).map((e) => ({ ...e, osob: wszystkie ? 0 : delegacja(s, e, klub, rywal, miasto, derby) })).filter((e) => wszystkie || e.osob > 0);
}
