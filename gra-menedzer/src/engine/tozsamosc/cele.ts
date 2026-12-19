// Tożsamość zawodnika — cel kariery: etapy (zadania) z postępem i nagrodami (morale, popularność, premia do ofert sponsorskich).
// Rozliczane w rytmie rozgłosu (rozglos/dzien.ts: osoby śledzone — postać gracza albo kadra klubu menedżera), oba tryby.
// Zawodnik bez zapisanych etapów (stary zapis, generowany piłkarz) dostaje przy pierwszym rozliczeniu etapy już osiągnięte
// BEZ nagród — nagradzany jest tylko postęp od tej chwili.
import type { StanGry, Zawodnik } from "../types";
import { rolaKapitana, stazWKlubie } from "../kapitanowie";
import { CELE, NAGRODY_ETAPU } from "./katalog";
import { celKariery } from "./rdzen";

const poziom = (s: StanGry, z: Zawodnik) => (z.klubId ? s.kluby[z.klubId]?.poziom : undefined) ?? 99;
const gra = (z: Zawodnik) => (z.mecze ?? 0) > 0;
/** Klub zawodnika rozegrał w tym sezonie mecz w pucharach UEFA (generatorPucharowEuropejskich), a zawodnik gra w sezonie. */
function meczUefa(s: StanGry, z: Zawodnik): boolean {
  const u = s.uefa; if (!u || !z.klubId || !gra(z)) return false;
  const klucze = new Set(Object.values(u.uczestnicy ?? {}).filter((x) => x.idGry === z.klubId).map((x) => x.k));
  return klucze.size > 0 && Object.values(u.mecze ?? {}).some((m) => (klucze.has(m.d) || klucze.has(m.g)) && m.gd != null);
}

/** Czy etap celu jest osiągnięty (czysta funkcja stanu gry). */
export function etapOsiagniety(s: StanGry, z: Zawodnik, etap: string): boolean {
  const cel = celKariery(z); const p = poziom(s, z);
  switch (`${cel}:${etap}`) {
    case "ekstraklasa:senior": return (z.meczeKariera ?? 0) > 0;
    case "ekstraklasa:iii": return p <= 4 && gra(z);
    case "ekstraklasa:centr": case "zagranica:centr": return p <= 3 && gra(z);
    case "ekstraklasa:ekstra": return p === 1 && gra(z);
    case "kadra:ovr50": return z.umiej >= 50;
    case "kadra:liga3": return p <= 3 && gra(z);
    case "kadra:powolanie": return !!z.reprezentant || !!z.kadry?.length;
    case "kadra:kadraA": return z.reprezentant === "Polska" || !!z.kadry?.some((k) => k.druzyna === "Polska");
    case "gole100:g10": return (z.goleKariera ?? 0) >= 10;
    case "gole100:g25": return (z.goleKariera ?? 0) >= 25;
    case "gole100:g50": return (z.goleKariera ?? 0) >= 50;
    case "gole100:g100": return (z.goleKariera ?? 0) >= 100;
    case "zagranica:agent": return !!(z.mandat || z.agent);
    case "zagranica:zainteresowanie": return !!z.tozsamosc?.zainteresowanieZagr;
    case "zagranica:europa": return meczUefa(s, z);
    case "wierny:s3": return stazWKlubie(s, z) >= 3;
    case "wierny:s5": return stazWKlubie(s, z) >= 5;
    case "wierny:s8": return stazWKlubie(s, z) >= 8;
    case "wierny:s10": return stazWKlubie(s, z) >= 10 && !!z.klubId && rolaKapitana(s, z.klubId, z.id) === 0;
  }
  return false;
}

export interface PostepCelu { id: string; nazwa: string; ikona: string; opis: string; etapy: { id: string; tekst: string; ok: boolean; nagroda: string }[]; ukonczone: number; bonusSponsor: number }
const opisNagrody = (i: number) => { const n = NAGRODY_ETAPU[i]; return `morale +${n.morale}, popularność +${n.pop}, sponsorzy +${n.sponsor}%`; };
/** Postęp celu kariery (selektor dla karty w profilu / „Więcej”). */
export function postepCeluKariery(s: StanGry, z: Zawodnik): PostepCelu {
  const c = CELE.find((x) => x.id === celKariery(z))!;
  const zal = new Set(z.tozsamosc?.celEtapy ?? []);
  const etapy = c.etapy.map((e, i) => ({ id: e.id, tekst: e.tekst, ok: zal.has(e.id) || etapOsiagniety(s, z, e.id), nagroda: opisNagrody(i) }));
  return { id: c.id, nazwa: c.nazwa, ikona: c.ikona, opis: c.opis, etapy, ukonczone: etapy.filter((e) => e.ok).length, bonusSponsor: z.tozsamosc?.bonusSponsor ?? 0 };
}

/** Rozliczenie celu (raz dziennie dla osób rozgłosu): nowe etapy → nagrody. Zwraca teksty nagród (do dziennika/rozgłosu). */
export function rozliczCelKariery(s: StanGry, z: Zawodnik, dodajPop: (d: number) => void): string[] {
  const c = CELE.find((x) => x.id === celKariery(z)); if (!c) return [];
  const t = (z.tozsamosc ??= {});
  if (!t.celEtapy) { t.celEtapy = c.etapy.filter((e) => etapOsiagniety(s, z, e.id)).map((e) => e.id); return []; }
  const out: string[] = [];
  c.etapy.forEach((e, i) => {
    if (t.celEtapy!.includes(e.id) || !etapOsiagniety(s, z, e.id)) return;
    t.celEtapy!.push(e.id);
    const n = NAGRODY_ETAPU[i];
    z.morale = Math.max(0, Math.min(100, (z.morale ?? 65) + n.morale));
    dodajPop(n.pop);
    t.bonusSponsor = Math.min(15, (t.bonusSponsor ?? 0) + n.sponsor);
    out.push(`Cel kariery „${c.nazwa}” — etap ${i + 1}/${c.etapy.length}: ${e.tekst}. Nagroda: ${opisNagrody(i)}${i === c.etapy.length - 1 ? ". Cel osiągnięty!" : "."}`);
  });
  return out;
}
