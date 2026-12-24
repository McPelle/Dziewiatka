// Łatka 1.10 — mecze zgodowe i z kosą: wsparcie zgody w meczu wyjazdowym (przyjaciele gości przyjeżdżają do sektora gości,
// najchętniej gdy gospodarz to ich kosa — „wróg przyjaciela”), wspólny doping zgód na wyjazdach, układy trójstronne i dalsze
// (sojusz — klika ≥3 klubów: trzecia ekipa na trybunach). Tylko pierwsze drużyny (kibiceRelacje). Deterministycznie, tanio
// (indeks partnerów z danych + relacje zmienione w grze) — wołane dla każdego meczu świata w obu trybach (engine/sezon.ts).
import { paryDanych, relacjaKlubow, toRezerwy } from "../kibiceRelacje/siec";
import { druzynaKibicow } from "../kibiceRelacje/druzyna";
import type { ProfilKibicowMeczu } from "../kibiceRelacje/typy";
import { dopKlubu } from "../odmiana";
import type { Klub, StanGry } from "../types";
import { podpisKlubow } from "../podpisKlubow";

export interface MeczRelacji {
  /** kluby (nazwy), których kibice wspierają gości w sektorze gości */
  wsparcie: string[];
  /** sojusz (układ trójstronny i dalszy) obejmujący oba kluby — pozostali członkowie */
  sojusz?: string[];
  /** mnożnik liczby kibiców gości (wsparcie zgody) */
  mnoznikGosci: number;
  /** wspólny doping zgód w sektorze gości */
  wspolnyDopingWyjazd: boolean;
}

let _ix: { n: number; m: Map<string, { zgoda: string[]; uklad: string[] }> } | null = null;
function indeks(): Map<string, { zgoda: string[]; uklad: string[] }> {
  const pary = paryDanych(); if (_ix && _ix.n === pary.length) return _ix.m;
  const m = new Map<string, { zgoda: string[]; uklad: string[] }>();
  for (const [a, b, t] of pary) if (t !== "kosa") for (const [x, y] of [[a, b], [b, a]]) { const e = m.get(x) ?? m.set(x, { zgoda: [], uklad: [] }).get(x)!; e[t].push(y); }
  for (const e of m.values()) { e.zgoda.sort(); e.uklad.sort(); }
  return (_ix = { n: pary.length, m }).m;
}
const _nazwy = new WeakMap<object, { n: string; m: Map<string, Klub> }>(); // n: podpis klubów (sesja 2: zmiana nazwy = nowa mapa)
function klubPoNazwie(s: StanGry, n: string): Klub | undefined {
  const ile = podpisKlubow(s.kluby); let c = _nazwy.get(s.kluby);
  if (!c || c.n !== ile) { const m = new Map<string, Klub>(); for (const k of Object.values(s.kluby)) if (k && !k.rezerwaDla && !m.has(k.nazwa)) m.set(k.nazwa, k); c = { n: ile, m }; _nazwy.set(s.kluby, c); }
  return c.m.get(n);
}

/** Relacje na meczu gospodarz–gość: wsparcie zgód gości, sojusz, wspólny doping na wyjeździe. */
export function meczRelacji(s: StanGry, kd0: Klub, kg0: Klub, profil: ProfilKibicowMeczu): MeczRelacji {
  const out: MeczRelacji = { wsparcie: [], mnoznikGosci: 1, wspolnyDopingWyjazd: false };
  // rezerwy = kibice pierwszej drużyny (kibiceRelacje/druzyna.ts); rezerwy z własną pierwszą drużyną — bez relacji
  const kd = druzynaKibicow(s, kd0), kg = druzynaKibicow(s, kg0);
  if (kd.id === kg.id || toRezerwy(kg.nazwa) || toRezerwy(kd.nazwa)) return out;
  if (profil.relacja?.sojusz && profil.relacja.sojusz.length >= 3) out.sojusz = profil.relacja.sojusz.filter((n) => n !== kd.nazwa && n !== kg.nazwa);
  const p = indeks().get(kg.nazwa); if (!p) return out;
  const kand: { n: string; waga: number; zgoda: boolean }[] = [];
  for (const [lista, zgoda] of [[p.zgoda, true], [p.uklad, false]] as const) for (const n of lista) {
    if (n === kd.nazwa || out.sojusz?.includes(n)) continue;
    const k = klubPoNazwie(s, n); if (!k) continue;
    const r = relacjaKlubow(s, kg.id, k.id); if (!r || r.typ === "kosa") continue; // relacja zmieniona w grze (zerwana zgoda) — nie przyjadą
    const rd = relacjaKlubow(s, kd.id, k.id);
    if (rd && rd.typ !== "kosa") continue; // przyjaciel obu klubów — siedzi z gospodarzami albo neutralnie, nie w sektorze gości
    const wrog = rd?.typ === "kosa"; // „wróg przyjaciela” — zgoda przyjeżdża wesprzeć gości choćby z daleka
    const blisko = k.woj && k.woj === kd.woj;
    if (!wrog && !blisko) continue;
    kand.push({ n, waga: (wrog ? 2 : 0) + (zgoda ? 1 : 0) + (blisko ? 0.5 : 0), zgoda });
  }
  kand.sort((a, b) => b.waga - a.waga || a.n.localeCompare(b.n));
  const wyb = kand.slice(0, 3);
  out.wsparcie = wyb.map((x) => x.n);
  out.mnoznikGosci = 1 + wyb.reduce((a, x) => a + (x.zgoda ? 0.12 : 0.06), 0);
  out.wspolnyDopingWyjazd = wyb.some((x) => x.zgoda);
  return out;
}

/** Wpis dla klubu gracza (oba tryby): wsparcie zgody na wyjeździe, wspólny doping, sojusz na trybunach. */
export function opisMeczuRelacji(kd: Klub, kg: Klub, m: MeczRelacji, gosci: number): string | null {
  const cz: string[] = [];
  if (m.wsparcie.length && gosci > 0) cz.push(`w sektorze gości obok kibiców ${dopKlubu(kg.nazwa)} stanęli kibice ${m.wsparcie.length === 1 ? "zaprzyjaźnionego klubu" : "zaprzyjaźnionych klubów"} (${m.wsparcie.join(", ")})${m.wspolnyDopingWyjazd ? " — wspólny doping przez cały mecz" : ""}`);
  if (m.sojusz?.length) cz.push(`mecz sojuszu — na trybunach także kibice ${m.sojusz.map(dopKlubu).join(" i ")}, wspólne pozdrowienia trzech ekip`);
  return cz.length ? `🤝 ${kd.nazwa} — ${kg.nazwa}: ${cz.join("; ")}.` : null;
}
