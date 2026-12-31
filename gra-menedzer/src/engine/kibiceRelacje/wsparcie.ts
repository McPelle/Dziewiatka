// ZG1 — kto przyjeżdża wesprzeć drużynę na meczu. Jedno miejsce dla całej gry: komunikaty, liczby (engine/sezon.ts, trybunyKibicow/zgody.ts), opis wyjazdu (generatorKibicow/wyjazd.ts) i trybuny 3D (ui/MeczNaZywo.tsx → engine/kibice.wsparcieKibicow).
// ZASADA (decyzja gracza 31.12.2026): kto ma zgodę albo układ z OBIEMA drużynami meczu, nie przyjeżdża wcale — ani do młyna gospodarzy, ani do sektora gości. Bez wyjątku dla sojuszu trzech klubów.
// Relacje: dane oraz zmienione w grze (s.relacjeDyn). Rezerwy mają relacje pierwszej drużyny. Odległości — MODEL.
import { AFILIACJE } from "../../data/derby";
import { odlegloscDrogowa } from "../../data/miasta";
import { AFILIACJE_DODATKOWE, ZGODNE_OBOZY } from "../../data/obozy";
import { najblizejStadionu } from "../mapaKibicow";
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

export interface EkipaWsparcia { klub: Klub; typ: "zgoda" | "uklad" | "oboz"; /** ma kosę z rywalem */ wrog: boolean; km: number }
/** Ekipy wspierające drużynę `klub0` w meczu z `rywal0` rozgrywanym w mieście `miasto`; najważniejsze na początku. */
export function ekipyWsparcia(s: StanGry, klub0: Klub, rywal0: Klub | undefined, miasto: string, derby: boolean, woj?: string): EkipaWsparcia[] {
  const klub = druzynaKibicow(s, klub0), rywal = rywal0 ? druzynaKibicow(s, rywal0) : undefined; if (toRezerwy(klub.nazwa) || (rywal && rywal.id === klub.id)) return [];
  const N = poNazwie(s), out = new Map<string, EkipaWsparcia>(), kand = new Set(partnerzyDanych().get(klub.nazwa) ?? []);
  for (const r of s.relacjeDyn ?? []) if (r.typ !== "kosa") { if (r.a === klub.nazwa) kand.add(r.b); else if (r.b === klub.nazwa) kand.add(r.a); }
  const wolny = (k: Klub | undefined): k is Klub => !!k && k.id !== klub.id && k.id !== klub0.id && k.id !== rywal?.id && !k.rezerwaDla && !(rywal && ["zgoda", "uklad"].includes(relacjaKibicow(s, k, rywal) ?? ""));
  for (const n of kand) { const k = N.get(n); if (!wolny(k)) continue; const typ = relacjaKibicow(s, klub, k); if (typ !== "zgoda" && typ !== "uklad") continue; // zerwana w grze
    const km = odlegloscDrogowa(k.miasto, miasto, k.woj, woj), wrog = !!rywal && relacjaKibicow(s, k, rywal) === "kosa", daleko = derby || wrog; // „wróg przyjaciela”: zgoda jedzie choćby z daleka
    if (typ === "zgoda" ? daleko || km <= 320 : km <= (daleko ? 500 : 160)) out.set(k.nazwa, { klub: k, typ, wrog, km });
    else { const bl = najblizejStadionu(k.nazwa, miasto, woj); if (bl && bl.km <= 60) out.set(k.nazwa, { klub: k, typ, wrog, km: bl.km }); } } // KM1: klub jest daleko, ale jego kibice mieszkają pod stadionem
  // obóz: miejscowe kluby, których kibice sympatyzują z tą drużyną — tylko na derby
  if (derby) for (const z of [AFILIACJE, AFILIACJE_DODATKOWE]) for (const n of Object.keys(z)) if (z[n] === klub.nazwa && !out.has(n)) { const k = N.get(n); if (wolny(k)) out.set(n, { klub: k, typ: "oboz", wrog: false, km: odlegloscDrogowa(k.miasto, miasto, k.woj, woj) }); }
  const w = (e: EkipaWsparcia) => (e.wrog ? 2 : 0) + (e.typ === "zgoda" ? 1 : e.typ === "uklad" ? 0.5 : 0); return [...out.values()].sort((a, b) => w(b) - w(a) || a.km - b.km || a.klub.nazwa.localeCompare(b.klub.nazwa)).slice(0, 12);
}
