// ZG1 — kto przyjeżdża wesprzeć drużynę na meczu. Jedno miejsce dla całej gry: komunikaty, liczby (engine/sezon.ts, trybunyKibicow/zgody.ts), opis wyjazdu (generatorKibicow/wyjazd.ts) i trybuny 3D (ui/MeczNaZywo.tsx → engine/kibice.wsparcieKibicow).
// ZASADA (decyzja gracza 31.12.2026): kto ma zgodę albo układ z OBIEMA drużynami meczu, nie przyjeżdża wcale — ani do młyna gospodarzy, ani do sektora gości. Bez wyjątku dla sojuszu trzech klubów.
// ZASADA 2: kto ma kosę z drużyną, nigdy jej nie wspiera; przyjaciel jednej drużyny, który ma kosę z drugą, przyjeżdża do swojego przyjaciela.
// ZG3: to JEDYNE źródło — każdy mecz (liga, puchary, baraże, sparingi, Europa, kadra, obie kariery), każdy tekst, liczba, flaga i trybuna 3D pyta tutaj. Pilnuje tego scripts/kibice/wsparcieZgod.ts (także przegląd kodu).
// Relacje: dane oraz zmienione w grze (s.relacjeDyn). Rezerwy mają relacje pierwszej drużyny. Odległości — MODEL.
import { AFILIACJE, PRZYJAZNIE } from "../../data/derby";
import { GRUPY_KIBICOW } from "../../data/grupyKibicow";
import { RELACJE_ZAGRANICZNE, bylaRelacja } from "../../data/kibiceSiec";
import { EKIPY_ZAGRANICZNE } from "../../data/ekipyZagraniczne";
import { RELACJE_KIBICOW } from "../../data/relacjeKibicow";
import { odlegloscDrogowa, wspolrzedneMiasta } from "../../data/miasta";
import { AFILIACJE_DODATKOWE, ZGODNE_OBOZY } from "../../data/obozy";
import { jestDerby, jestPrzyjazn } from "../derby";
import { najblizejStadionu, patronKlubu } from "../mapaKibicow";
import { hasz } from "../generatorKibicow/los";
import { dopKlubu } from "../odmiana";
import type { Klub, StanGry } from "../types";
import { druzynaKibicow, klubyPoNazwie } from "./druzyna";
import { paryDanych, relacjaDanych, relacjaKlubow, toRezerwy } from "./siec";
import type { TypRelacji } from "./typy";

/** Pary przyjaciół spoza sieci relacji: zgodne obozy, lista meczów przyjaźni i zgody z kart ekip (dokładna nazwa klubu). Relacja zakończona (dane „była”) i para z kosą się nie liczą. Liczą się jak układ. */
let _dod: Set<string> | null = null;
function paryDodatkowe(): Set<string> {
  if (_dod) return _dod; const o = new Set<string>(), znane = new Set<string>(Object.keys(GRUPY_KIBICOW)); for (const r of RELACJE_KIBICOW) { znane.add(r.a); znane.add(r.b); }
  const dod = (a: string, b: string) => { if (a !== b && !toRezerwy(a) && !toRezerwy(b) && !relacjaDanych(a, b) && !bylaRelacja(a, b)) { o.add(`${a}\n${b}`); o.add(`${b}\n${a}`); } };
  for (const [a, b] of ZGODNE_OBOZY) dod(a, b); for (const p of PRZYJAZNIE) dod(p.a, p.b);
  for (const [a, g] of Object.entries(GRUPY_KIBICOW)) for (const z of g.zgody ?? []) { const b = z.replace(/\s*\((układ|zgoda)\)$/, ""); if (znane.has(b)) dod(a, b); }
  return (_dod = o); }
let _ix: { n: number; m: Map<string, string[]> } | null = null;
/** nazwa klubu → kluby, z którymi ma w danych zgodę, układ albo wspólny obóz */
function partnerzyDanych(): Map<string, string[]> {
  if (_ix && _ix.n === RELACJE_KIBICOW.length) return _ix.m; const pary = paryDanych();
  const m = new Map<string, Set<string>>(), dod = (a: string, b: string) => (m.get(a) ?? m.set(a, new Set()).get(a)!).add(b);
  for (const [a, b, t] of pary) if (t !== "kosa") { dod(a, b); dod(b, a); } for (const x of paryDodatkowe()) { const [a, b] = x.split("\n"); dod(a, b); }
  return (_ix = { n: RELACJE_KIBICOW.length, m: new Map([...m].map(([k, v]) => [k, [...v].sort()])) }).m;
}
const poNazwie = klubyPoNazwie;

/** Relacja kibiców dwóch klubów (dane i zmiany w grze); para z listy dodatkowej (obóz, mecze przyjaźni) bez innej relacji liczy się jak układ. */
export function relacjaKibicow(s: StanGry, a: Klub, b: Klub): TypRelacji | null { return relacjaKlubow(s, a.id, b.id)?.typ ?? (paryDodatkowe().has(`${druzynaKibicow(s, a).nazwa}\n${druzynaKibicow(s, b).nazwa}`) ? "uklad" : null); }
/** Czy kibice klubu są przyjaciółmi drużyny: zgoda, układ, sympatia do klubu z większego miasta albo ta sama sympatia. Kosa wyklucza zawsze. */
export function przyjazny(s: StanGry, k: Klub, x: Klub): boolean {
  const r = relacjaKibicow(s, k, x); if (r) return r !== "kosa"; const a = druzynaKibicow(s, k), b = druzynaKibicow(s, x); if (a.id === b.id) return false;
  return patronKlubu(a.nazwa) === b.nazwa || patronKlubu(b.nazwa) === a.nazwa || !!jestPrzyjazn(s, a.id, b.id); }
/** Aktualne relacje klubu (nazwy): dane, a na nich zmiany z gry — ostatnia zmiana wygrywa. */
export function relacjeNazw(s: StanGry, k0: Klub): { zgody: string[]; uklady: string[]; kosy: string[] } {
  const n = druzynaKibicow(s, k0).nazwa, m = new Map<string, TypRelacji>(); for (const r of RELACJE_KIBICOW) if (r.a === n || r.b === n) { const i = r.a === n ? r.b : r.a, j = m.get(i); if (!j || (j === "kosa" && r.typ !== "kosa") || (j === "uklad" && r.typ === "zgoda")) m.set(i, r.typ); }
  for (const r of s.relacjeDyn ?? []) if (r.a === n || r.b === n) { const i = r.a === n ? r.b : r.a; m.delete(i); m.set(i, r.typ); }
  const w = (t: TypRelacji) => [...m].filter(([, y]) => y === t).map(([x]) => x); return { zgody: w("zgoda"), uklady: w("uklad"), kosy: w("kosa") }; }
/** Czy kibice klubu mają zgodę albo układ z obiema drużynami meczu — wtedy na ten mecz nie jadą. */
export function przyjacielObu(s: StanGry, k: Klub, a: Klub, b: Klub): boolean { return przyjazny(s, k, a) && przyjazny(s, k, b); }

/** Zagraniczni przyjaciele i wrogowie klubu (nazwa na trybunie → relacja); ekipa zagraniczna jako klub spoza świata gry. */
const _zagr = new Map<string, { klub: Klub; gps: [number, number]; typ: TypRelacji }[]>();
function zagraniczni(n: string): { klub: Klub; gps: [number, number]; typ: TypRelacji }[] {
  let l = _zagr.get(n); if (!l) _zagr.set(n, (l = (RELACJE_ZAGRANICZNE[n] ?? []).flatMap((z) => { const e = EKIPY_ZAGRANICZNE[z.klub]; return e ? [{ klub: { id: `zagr:${e.nazwa}`, nazwa: e.nazwa, miasto: e.miasto, poziom: 1, renoma: 0.5 } as Klub, gps: e.gps, typ: z.typ }] : []; }))); return l; }
const kmDo = (g: [number, number], miasto: string, woj?: string): number => { const w = wspolrzedneMiasta(miasto, woj); if (!w) return 999; const r = Math.PI / 180, h = Math.sin(((w[0] - g[0]) * r) / 2) ** 2 + Math.cos(g[0] * r) * Math.cos(w[0] * r) * Math.sin(((w[1] - g[1]) * r) / 2) ** 2; return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 1.27); };

export interface EkipaWsparcia { /** ZG3: przyjaciele z zagranicy */ zagranica?: boolean; klub: Klub; typ: "zgoda" | "uklad" | "oboz"; /** ma kosę z rywalem */ wrog: boolean; km: number; /** ilu przyjechało na ten mecz */ osob: number }
/** ZG2: ilu przyjechało (0 — tym razem nikt). WZÓR: 1320 meczów Ekstraklasy z podsumowań kolejek widzewtomy.net — goście mieli wsparcie w ok. 1/3 meczów, delegacja zwykle 4–37 osób (połowa), mediana 12, co dziesiąta ponad 95, wyjątkowo 500–1000.
 *  Dalej i na zwykły mecz mniej, na wspólnego wroga i na derby więcej. MODEL: przeliczniki i to samo dla wsparcia gospodarzy oraz niższych lig (tam mniejsze grupy). Stałe dla meczu, bez losowania silnika. */
export function delegacja(s: StanGry, e: Omit<EkipaWsparcia, "osob">, klub: Klub, rywal: Klub | undefined, miasto: string, derby: boolean): number {
  const z = `delegacja|${s.sezon}|${s.kolejka}|${miasto}|${klub.nazwa}|${rywal?.nazwa ?? ""}|${e.klub.nazwa}`, u = (i: number) => (hasz(`${z}|${i}`) % 99991 + 0.5) / 99991, pewna = !e.zagranica && e.typ === "zgoda" && (e.wrog || (derby && e.km <= 100)); // zgoda na wspólnego wroga jedzie zawsze
  // zagranica: 12 meczów w 2026 r. u najlepiej opisanej pary (80 km od stadionu), zwykle 1–25 osób, raz 50; dalsze MODEL
  if (e.zagranica) { if (u(1) >= (e.km <= 150 ? 0.33 : e.km <= 450 ? 0.1 : e.km <= 900 ? 0.04 : 0.015) + (e.wrog || derby ? 0.15 : 0) - (e.typ === "zgoda" ? 0 : 0.02)) return 0; return Math.max(1, Math.min(60, Math.round(Math.exp(1.95 + 0.85 * Math.sqrt(-2 * Math.log(u(2))) * Math.cos(6.28318 * u(3)))))); }
  const p = (e.typ === "zgoda" ? 0.1 : e.typ === "uklad" ? 0.03 : 0.3) + (e.km <= 60 ? 0.14 : e.km <= 150 ? 0.04 : e.km > 300 ? -0.06 : 0) + (e.wrog ? 0.12 : 0) + (derby ? 0.25 : 0); if (!pewna && u(1) >= p) return 0;
  const mu = 1.74 + (e.wrog ? 0.7 : 0) + (derby ? 0.6 : 0) - Math.max(0, e.km - 120) / 400 + (e.typ === "zgoda" ? 0.1 : -0.2) + (e.klub.poziom <= 2 ? 0.35 : e.klub.poziom <= 4 ? 0 : -0.3) - (klub.poziom >= 5 ? 0.7 : 0), n = Math.sqrt(-2 * Math.log(u(2))) * Math.cos(6.28318 * u(3));
  return Math.max(2, Math.min(klub.poziom <= 4 ? 1000 : 60, Math.round(Math.exp(mu + 1.45 * n)))); }
let _obozy: Map<string, string[]> | null = null;
/** miejscowe kluby, których kibice sympatyzują z tą drużyną */
function obozKlubu(n: string): string[] { if (!_obozy) { _obozy = new Map(); for (const k of new Set([...Object.keys(AFILIACJE), ...Object.keys(AFILIACJE_DODATKOWE)])) { const p = patronKlubu(k)!; (_obozy.get(p) ?? _obozy.set(p, []).get(p)!).push(k); } } return _obozy.get(n) ?? []; }
/** Ekipy wspierające drużynę `klub0` w meczu z `rywal0` rozgrywanym w mieście `miasto`; najważniejsze na początku. */
export function ekipyWsparcia(s: StanGry, klub0: Klub, rywal0: Klub | undefined, miasto: string, derby: boolean, woj0?: string, /** także ci, którzy tym razem nie przyjechali */ wszystkie = false): EkipaWsparcia[] {
  const klub = druzynaKibicow(s, klub0), rywal = rywal0 ? druzynaKibicow(s, rywal0) : undefined; if (toRezerwy(klub.nazwa) || (rywal && rywal.id === klub.id)) return [];
  const woj = woj0 ?? [klub0, rywal0].find((k) => k?.miasto === miasto)?.woj; // to samo miasto = te same odległości w każdym miejscu gry
  const out = new Map<string, Omit<EkipaWsparcia, "osob">>(), kand = new Set(partnerzyDanych().get(klub.nazwa) ?? []);
  for (const r of s.relacjeDyn ?? []) if (r.typ !== "kosa") { if (r.a === klub.nazwa) kand.add(r.b); else if (r.b === klub.nazwa) kand.add(r.a); }
  const sympatycy = derby ? obozKlubu(klub.nazwa) : []; const zza = zagraniczni(klub.nazwa); if (!kand.size && !sympatycy.length && !zza.length) return []; const N = poNazwie(s);
  const wolny = (k: Klub | undefined): k is Klub => !!k && k.id !== klub.id && k.id !== klub0.id && k.id !== rywal?.id && !k.rezerwaDla && !(rywal && przyjazny(s, k, rywal));
  for (const n of kand) { const k = N.get(n); if (!wolny(k)) continue; const typ = relacjaKibicow(s, klub, k); if (typ !== "zgoda" && typ !== "uklad") continue; // zerwana w grze
    const km = odlegloscDrogowa(k.miasto, miasto, k.woj, woj), wrog = !!rywal && relacjaKibicow(s, k, rywal) === "kosa", daleko = derby || wrog; // „wróg przyjaciela”: zgoda jedzie choćby z daleka
    if (typ === "zgoda" ? daleko || km <= 320 : km <= (daleko ? 500 : 160)) out.set(k.nazwa, { klub: k, typ, wrog, km });
    else { const bl = najblizejStadionu(k.nazwa, miasto, woj); if (bl && bl.km <= 60) out.set(k.nazwa, { klub: k, typ, wrog, km: bl.km }); } } // KM1: klub jest daleko, ale jego kibice mieszkają pod stadionem
  // obóz: miejscowe kluby, których kibice sympatyzują z tą drużyną — tylko na derby
  for (const n of sympatycy) if (!out.has(n)) { const k = N.get(n); if (wolny(k) && relacjaKibicow(s, k, klub) !== "kosa") out.set(n, { klub: k, typ: "oboz", wrog: !!rywal && relacjaKibicow(s, k, rywal) === "kosa", km: odlegloscDrogowa(k.miasto, miasto, k.woj, woj) }); }
  // zagraniczni przyjaciele: ta sama zasada (przyjaciel obu nie przyjeżdża, kosa nie wspiera)
  for (const z of zza) { if (z.typ === "kosa") continue; const on = rywal ? zagraniczni(rywal.nazwa).find((x) => x.klub.id === z.klub.id)?.typ : undefined; if (on === "zgoda" || on === "uklad" || rywal?.nazwa === z.klub.nazwa) continue; out.set(z.klub.nazwa, { klub: z.klub, typ: z.typ, wrog: on === "kosa", km: kmDo(z.gps, miasto, woj), zagranica: true }); }
  const w = (e: Omit<EkipaWsparcia, "osob">) => (e.wrog ? 2 : 0) + (e.typ === "zgoda" ? 1 : e.typ === "uklad" ? 0.5 : 0); return [...out.values()].sort((a, b) => w(b) - w(a) || a.km - b.km || a.klub.nazwa.localeCompare(b.klub.nazwa)).slice(0, 12).map((e) => ({ ...e, osob: wszystkie ? 0 : delegacja(s, e, klub, rywal, miasto, derby) })).filter((e) => wszystkie || e.osob > 0);
}
/** Kto wspiera obie drużyny meczu — jedno wywołanie dla relacji, liczb, flag i 3D. `miejsce`: obiekt neutralny albo zastępczy (nieznane miasto = miasto gospodarza). `goscie`: ilu jest gości (ekipa zgody to najwyżej 60% sektora; 0 = sektor pusty). */
export function wsparcieMeczu(s: StanGry, kd: Klub, kg: Klub, o: { derby?: boolean; miejsce?: { miasto: string; woj?: string }; goscie?: number } = {}): { dom: EkipaWsparcia[]; gosc: EkipaWsparcia[] } {
  const d = o.derby ?? !!jestDerby(s, kd.id, kg.id), m = o.miejsce && wspolrzedneMiasta(o.miejsce.miasto, o.miejsce.woj) ? o.miejsce : { miasto: kd.miasto, woj: kd.woj }, g = o.goscie;
  return { dom: ekipyWsparcia(s, kd, kg, m.miasto, d, m.woj), gosc: g != null && g <= 0 ? [] : ekipyWsparcia(s, kg, kd, m.miasto, d, m.woj).map((x) => (g == null ? x : { ...x, osob: Math.max(1, Math.min(x.osob, Math.round(g * 0.6))) })) }; }
/** Jedno zdanie o wsparciu do skrzynki (null — nikt nie przyjechał). */
export function opisWsparcia(kd: Klub, kg: Klub, w: { dom: EkipaWsparcia[]; gosc: EkipaWsparcia[] }): string | null {
  const l = (x: EkipaWsparcia[]) => x.slice(0, 6).map((e) => `${e.klub.nazwa} (${e.osob} os.)`).join(", ") + (x.length > 6 ? ` i inni (${x.length})` : "");
  return w.dom.length || w.gosc.length ? `🤝 Wsparcie na trybunach: ${[w.dom.length ? `z kibicami ${dopKlubu(kd.nazwa)} — ${l(w.dom)}` : "", w.gosc.length ? `w sektorze gości z kibicami ${dopKlubu(kg.nazwa)} — ${l(w.gosc)}` : ""].filter(Boolean).join("; ")}.` : null; }
/** Flagi zgód na ten mecz: bez płótna klubu, który jest przyjacielem także rywala (jego kibiców na tym meczu nie ma). */
export function flagiZgodNaMecz<T extends { typ: string; zKlubem?: string }>(s: StanGry, flagi: T[], rywal: Klub): T[] {
  const N = poNazwie(s), r = druzynaKibicow(s, rywal); return flagi.filter((f) => { if (f.typ !== "zgoda" || !f.zKlubem || f.zKlubem === r.nazwa) return true; const k = N.get(f.zKlubem); return !k || !przyjazny(s, k, r); }); }
