// Łatka 1.9 — sieć relacji kibiców PIERWSZYCH drużyn: zgody, układy (pary z danych oraz sojusze trójstronne i dalsze —
// kliki ≥3 klubów wzajemnie w zgodzie/układzie) i kosy. Tylko dane: RELACJE_KIBICOW (scripts/kibice — karty ekip i sekcje
// „Kibice” pl.wikipedii, stan 2026; źródła w scripts/kibice/zrodla.json, w grze NIE pokazywane). Relacja nieznana = brak
// relacji (nic nie dopowiadamy). Rezerwy (II, III) mają relacje pierwszej drużyny 1:1 (./druzyna.ts — przywrócone sprzed łatki 1.9).
// Bez importów silnika (kibice, mecz, transfery, życie klubu czytają).
import { RELACJE_KIBICOW } from "../../data/relacjeKibicow";
import { REZERWY_SIECI } from "../../data/relacjeKibicowSiec";
import { GRUPY_KIBICOW } from "../../data/grupyKibicow";
import { trescDozwolona, maWulgaryzm, powodOdrzucenia } from "../generatorKibicow/tekst";
import type { Klub, StanGry } from "../types";
import type { RelacjaPary, TypRelacji } from "./typy";
import { druzynaKibicow, nazwaPierwszejDruzyny } from "./druzyna";

export const paraKibicow = (a: string, b: string) => (a < b ? a + "\n" + b : b + "\n" + a);
/** Nazwa drużyny rezerw (z list gry albo „II”/„III” w nazwie) — w danych sieci pary mają tylko pierwsze drużyny; rezerwy
 *  dziedziczą je przez druzynaKibicow / nazwaPierwszejDruzyny. */
export const toRezerwy = (n: string) => n in REZERWY_SIECI || /(^|\s)(II|III)(\s|$)/.test(n) || /\brezerw/i.test(n);

interface Indeks { n: number; typ: Map<string, TypRelacji>; sasiedzi: Map<string, Set<string>>; sojusze: string[][]; wSojuszu: Map<string, string[][]>; sprzeczne: string[] }
let _ix: Indeks | null = null;

/** Kliki ≥3 (Bron–Kerbosch z osią) w grafie zgód/układów — sojusze trójstronne i dalsze. Kolejność deterministyczna. */
function sojusze(g: Map<string, Set<string>>): string[][] {
  const out: string[][] = [];
  const bk = (r: string[], p: Set<string>, x: Set<string>) => {
    if (!p.size && !x.size) { if (r.length >= 3) out.push([...r].sort()); return; }
    let os = "", naj = -1;
    for (const u of [...p, ...x]) { const n = [...(g.get(u) ?? [])].filter((v) => p.has(v)).length; if (n > naj || (n === naj && u < os)) { naj = n; os = u; } }
    for (const v of [...p].filter((v) => !(g.get(os)?.has(v))).sort()) {
      const nv = g.get(v) ?? new Set<string>();
      bk([...r, v], new Set([...p].filter((w) => nv.has(w))), new Set([...x].filter((w) => nv.has(w))));
      p.delete(v); x.add(v);
    }
  };
  bk([], new Set([...g.keys()].sort()), new Set());
  return out.sort((a, b) => b.length - a.length || a.join("|").localeCompare(b.join("|")));
}

function indeks(): Indeks {
  if (_ix && _ix.n === RELACJE_KIBICOW.length) return _ix;
  const typ = new Map<string, TypRelacji>(), sasiedzi = new Map<string, Set<string>>(), sprzeczne: string[] = [];
  for (const r of RELACJE_KIBICOW) {
    if (!r.a || !r.b || r.a === r.b || toRezerwy(r.a) || toRezerwy(r.b)) continue;
    const k = paraKibicow(r.a, r.b), byl = typ.get(k);
    if (byl && byl !== r.typ && (byl === "kosa" || r.typ === "kosa")) sprzeczne.push(k.replace("\n", " – "));
    // pierwszeństwo jak w engine/derby.ts: potwierdzona zgoda/układ przed kosą; zgoda przed układem
    if (!byl || (byl === "kosa" && r.typ !== "kosa") || (byl === "uklad" && r.typ === "zgoda")) typ.set(k, r.typ);
  }
  for (const [k, t] of typ) if (t !== "kosa") { const [a, b] = k.split("\n"); (sasiedzi.get(a) ?? sasiedzi.set(a, new Set()).get(a)!).add(b); (sasiedzi.get(b) ?? sasiedzi.set(b, new Set()).get(b)!).add(a); }
  const sj = sojusze(sasiedzi), wSojuszu = new Map<string, string[][]>();
  for (const s of sj) for (const n of s) (wSojuszu.get(n) ?? wSojuszu.set(n, []).get(n)!).push(s);
  return (_ix = { n: RELACJE_KIBICOW.length, typ, sasiedzi, sojusze: sj, wSojuszu, sprzeczne });
}

/** Relacja z danych (bez relacji zmienionych w grze); nazwy rezerw → pierwsza drużyna. */
export function relacjaDanych(a0: string, b0: string): TypRelacji | null {
  const a = nazwaPierwszejDruzyny(a0), b = nazwaPierwszejDruzyny(b0);
  if (a === b || toRezerwy(a) || toRezerwy(b)) return null;
  return indeks().typ.get(paraKibicow(a, b)) ?? null;
}
/** Sojusz (klika ≥3) zawierający obie nazwy — największy. */
export function sojuszPary(a: string, b: string): string[] | undefined {
  return (indeks().wSojuszu.get(a) ?? []).find((s) => s.includes(b));
}

/** Relacja kibiców dwóch klubów gry: relacja zmieniona w grze (s.relacjeDyn) > dane. Rezerwy = pierwsza drużyna; ten sam klub
 *  (rezerwy z własną pierwszą drużyną) albo brak = null. */
export function relacjaKlubow(s: StanGry, aId: string, bId: string): RelacjaPary | null {
  const a0 = s.kluby[aId], b0 = s.kluby[bId]; if (!a0 || !b0) return null;
  const ka = druzynaKibicow(s, a0), kb = druzynaKibicow(s, b0);
  if (ka.id === kb.id || toRezerwy(ka.nazwa) || toRezerwy(kb.nazwa)) return null;
  let typ: TypRelacji | null = null, dyn = false;
  const t = s.relacjeDyn;
  if (t) for (let i = t.length - 1; i >= 0; i--) { const r = t[i]; if ((r.a === ka.nazwa && r.b === kb.nazwa) || (r.a === kb.nazwa && r.b === ka.nazwa)) { typ = r.typ; dyn = true; break; } }
  if (!typ) typ = relacjaDanych(ka.nazwa, kb.nazwa);
  if (!typ) return null;
  const sojusz = typ !== "kosa" && !dyn ? sojuszPary(ka.nazwa, kb.nazwa) : undefined;
  return { typ, sojusz, dynamiczna: dyn };
}

/** Klub zmienił nazwę: relacje zmienione w grze idą za nim. */
export function zmianaNazwyRelacji(s: StanGry, stara: string, nowa: string): void { if (stara !== nowa) for (const r of s.relacjeDyn ?? []) { if (r.a === stara) r.a = nowa; if (r.b === stara) r.b = nowa; } }

/** Relacje klubu z innymi klubami świata gry (pierwsze drużyny; rezerwy — te same co ich pierwsza drużyna) — do opisów i wydarzeń. */
export function relacjeKlubuWSwiecie(s: StanGry, k0: Klub): { zgody: Klub[]; kosy: Klub[] } {
  const zgody: Klub[] = [], kosy: Klub[] = [];
  const k = druzynaKibicow(s, k0);
  if (toRezerwy(k.nazwa)) return { zgody, kosy };
  for (const o of Object.values(s.kluby)) { if (!o || o.id === k.id || druzynaKibicow(s, o) !== o) continue; const r = relacjaKlubow(s, k.id, o.id); if (r) (r.typ === "kosa" ? kosy : zgody).push(o); }
  return { zgody, kosy };
}

/** Statystyka danych (tester, raport): kluby z relacjami, zgody, układy (pary), sojusze ≥3, kosy, sprzeczności. */
export function statystykaSieci() {
  const ix = indeks(); const kluby = new Set<string>(); let zgody = 0, uklady = 0, kosy = 0;
  for (const [k, t] of ix.typ) { for (const n of k.split("\n")) kluby.add(n); if (t === "zgoda") zgody++; else if (t === "uklad") uklady++; else kosy++; }
  return { kluby: kluby.size, zgody, uklady, sojusze: ix.sojusze.length, kosy, sprzeczne: [...ix.sprzeczne], listaSojuszy: ix.sojusze };
}
/** Pary w danych (tester: symetria — relacjaDanych(a,b) === relacjaDanych(b,a)). */
export const paryDanych = (): [string, string, TypRelacji][] => [...indeks().typ].map(([k, t]) => { const [a, b] = k.split("\n"); return [a, b, t]; });

// ——— nazwy grup na flagach i transparentach: tylko prawdziwe i neutralne ———
const ZAKAZANE = /hool|terror|banit|chulig|firma|bojów|bojow|fight|army|armia|wojown|nienawi|krew|śmier|smier|zabij|wróg|wrog|kurw|jeb|chuj|pierd|88|14|white|power|pride|honor|ojczyzn|narod|nacjo|kibole|szalikowc|sprawc|psy|zyd|żyd|cyga|ruski|sz\*|\*/i;
/** Prawdziwa, neutralna nazwa grupy kibiców klubu (ultras/fanklub/flaga z danych; nigdy grupy chuligańskie) albo undefined. */
export function nazwaGrupyNaFlage(nazwaKlubu: string): string | undefined {
  const n = nazwaPierwszejDruzyny(nazwaKlubu); // rezerwy: grupy pierwszej drużyny
  const g = GRUPY_KIBICOW[n]; if (!g || toRezerwy(n)) return undefined;
  const kand = [...(g.ultras ?? []), ...(g.flagi ?? []), ...(g.fanklub ?? [])];
  const chul = new Set(g.chuligani ?? []); // nazwa, która w danych figuruje też jako grupa chuligańska — nigdy na flagę
  return kand.find((n) => n.length >= 3 && n.length <= 32 && !chul.has(n) && !ZAKAZANE.test(n) && napisFlagiDozwolony(n));
}
export const nazwaNeutralna = (n: string) => n.length >= 3 && n.length <= 32 && !ZAKAZANE.test(n) && trescDozwolona(n);
// paczka P2 (zasada 40): napis na fladze / transparencie w grze — prawdziwa nazwa grupy, dzielnicy, fanklubu albo hasło, ale nigdy
// nazwa kojarzona z przemocą, chuligaństwem, nacjonalizmem i szyframi skrajnych ugrupowań (liczby jako osobne tokeny, nie lata)
const ZAKAZANE_FLAGI = /hool|terror|banit|chulig|firma|bojów|bojow|fight|army|armia|wojown|nienawi|krew|śmier|smier|zabij|wróg|wrog|kibole|szalikowc|sprawc|white|power|pride|honor|ojczyzn|narod|nacjo|combat|(?<![\d])(?:14|88|1488|c18)(?![\d])|ruski|zyd|żyd|cyga|mafi|gang|kartel|cartel/i;
/** Czy napis może zawisnąć na płocie w grze (filtr treści zasady 40 + nazwy chuligańskie i szyfry). */
export const napisFlagiDozwolony = (t: string): boolean => !!t && !ZAKAZANE_FLAGI.test(t) && trescDozwolona(t);

// 2.1.17 (zgłoszenie gracza „zniknęły flagi kibiców”): filtr P2 (70fbdc2, 17.12) zdejmował z płotów PRAWDZIWE flagi ze źródeł
// (data/flagiKibicow.ts, data/grupyKibicow.ts) — 158 napisów w 77 klubach (np. Arka „HFA (Hooligans From Arka)”), w tym pomyłki
// filtra treści przyśpiewek na nazwach miejscowości („FANKLUB Bolszewo” ← „bolszew”, „Józefów” ← „józef”, „Pułtusk” ← „tusk”,
// „Kościelec” ← „kościół”, „Płonki” ← „płon”, „Broń Radom” ← „broń”). Napis Z DANYCH (oryginalna pisownia ze źródła) przechodzi
// węższy filtr: bez wulgaryzmów, obelg etnicznych/rasistowskich, szyfrów i symboli skrajnych ugrupowań, narkotyków; hasła (typ
// „haslo”) dodatkowo bez polityki, religii i alkoholu (jak przyśpiewki). Nazwy grup („Hooligans…”, „Fighters”, „Army”) — oryginalne.
// Napisy WYMYŚLANE przez grę (generator) dalej przechodzą pełny filtr napisFlagiDozwolony.
const SKRAJNE_REALNE = /(?<![\d])(?:1488|14\s*\/\s*88|88|c18)(?![\d])|white\s*power|(?<!\p{L})(?:sieg\s*heil|heil)(?!\p{L})|nazi|hitler|faszy|gestapo|(?<!\p{L})ss(?!\p{L})|(?<!\p{L})(?:jude|żyd|zyd|cygan|murzyn|czarnuch|ciapat|pedał|pedal|ciot|cwel)/iu;
/** Czy PRAWDZIWY napis flagi (ze źródeł) może zawisnąć w grze — węższy filtr niż dla napisów generowanych (patrz wyżej). */
export function napisRealnyDozwolony(t: string, typ?: string): boolean {
  if (!t || SKRAJNE_REALNE.test(t) || maWulgaryzm(t)) return false;
  const p = powodOdrzucenia(t);
  if (p === "narkotyki" || p === "wulgaryzm") return false;
  // hasło jak przyśpiewka: bez polityki, religii, alkoholu i przemocy — nazwa grupy w haśle („Hooligans From Arka”) zostaje
  if (typ === "haslo" && powodOdrzucenia(t.replace(/hool\p{L}*|chulig\p{L}*/giu, " "))) return false;
  return true;
}

/** Relacja z najbliższym rywalem ligowym klubu (terminarz bieżącej kolejki) — dla życia klubu i zapowiedzi. */
export function relacjaZNajblizszym(s: StanGry, klubId: string): (RelacjaPary & { rywalId: string; uSiebie: boolean }) | null {
  if (s.okres) return null;
  const liga = s.ligi?.find((l) => l.kluby.includes(klubId));
  const para = liga?.terminarz?.[s.kolejka]?.find(([a, b]) => a === klubId || b === klubId); if (!para) return null;
  const rywalId = para[0] === klubId ? para[1] : para[0];
  const r = relacjaKlubow(s, klubId, rywalId);
  return r ? { ...r, rywalId, uSiebie: para[0] === klubId } : null;
}
