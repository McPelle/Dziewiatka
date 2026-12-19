// Agent zawodnika (2.0.2): wybór agenta z licencją FIFA albo „znajomego menedżera” bez licencji, prowizja i jakość, umowa
// o reprezentację (mandat, najwyżej 2 lata). Agenci są wymyśleni — ta sama pula i ten sam profil co w karierze menedżera
// (generatorRynku/agenci.ts: nowyAgent, profilAgenta). Działa dla każdego zawodnika (Zawodnik.mandat, Zawodnik.agent).
import type { StanGry, Zawodnik } from "../types";
import { nowyAgent, profilAgenta } from "../generatorRynku/agenci";
import { rng } from "../generatorWydarzen/los";
import type { Mandat } from "./typy";
import { MAKS_LAT_MANDATU, WIEK_KONTRAKTU } from "./przepisy";
import { wiescK } from "./stan";
import { rozmowaKontraktowa } from "../generatorRozmow/kontrakty";
import { typAgenta, WPLYW_AGENTA } from "../tozsamosc/rdzen"; // 2.1.10: typ agenta (chciwy / lojalny / z kontaktami za granicą)

/** Jakość agenta 1–5 (zasięg, kontakty, skuteczność) — stała dla nazwiska, z profilu agenta. */
export function jakoscAgenta(nazwa: string, licencja = true): number {
  const p = profilAgenta(nazwa);
  const centralny = /Management|Consulting|Partners|Group|Wspólnicy|licencja FIFA/.test(p.agencja);
  const baza = { rodzinny: 1, lokalny: 2, rzetelny: 3, szybki: 3, przeciaga: 2, medialny: 4, twardy: 4, handlarz: 3 }[p.os] ?? 2;
  const j = Math.max(1, Math.min(5, baza + (centralny ? 1 : 0)));
  return licencja ? j : Math.min(2, j);
}

/** Mandat zawodnika (także zawodników AI z dawnym polem `agent` — odczyt bez zapisu). */
export function mandatAgenta(s: StanGry, z: Zawodnik): Mandat | null {
  if (z.mandat && z.agent === z.mandat.agent) return z.mandat;
  if (!z.agent) return null;
  return { agent: z.agent, licencja: true, proc: Math.min(5, profilAgenta(z.agent).prowizja), jakosc: jakoscAgenta(z.agent), od: s.sezon, do: s.sezon + 1 };
}

export interface KandydatAgent { agent: string; agencja: string; opis: string; licencja: boolean; proc: number; jakosc: number }
/** Agenci, którzy chcą reprezentować zawodnika (stali w danym sezonie). Lepszy zawodnik — lepsi agenci. */
export function kandydaciNaAgenta(s: StanGry, z: Zawodnik, ile = 4): KandydatAgent[] {
  const r = rng(`agenci-kand|${z.id}|${s.sezon}|${z.klubId ?? "-"}`);
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const poziom = Math.max(1, (k?.poziom ?? 8) - (z.umiej >= 55 ? 2 : z.umiej >= 40 ? 1 : 0));
  const out: KandydatAgent[] = []; const byli = new Set<string>();
  for (let i = 0; out.length < ile && i < ile * 4; i++) {
    const licencja = i !== 0; // pierwszy — „znajomy menedżer” bez licencji
    const agent = nowyAgent(licencja ? poziom : 9, k?.woj, r.f);
    if (byli.has(agent) || agent === z.agent) continue; byli.add(agent);
    const p = profilAgenta(agent);
    const dp = WPLYW_AGENTA[typAgenta(z)].proc; // chciwy +1 pkt proc., lojalny −1
    const proc = licencja ? Math.max(1, Math.min(6, Math.max(2, Math.min(5, p.prowizja)) + dp)) : Math.max(1, Math.min(4, Math.max(1, Math.min(3, p.prowizja - 3)) + dp));
    out.push({ agent, agencja: licencja ? p.agencja : "bez licencji — znajomy menedżer z okolicy", opis: p.opis, licencja, proc, jakosc: jakoscAgenta(agent, licencja) });
  }
  return out;
}

/** Czy zawodnik może dziś podpisać umowę z agentem (małoletni: pół roku przed wiekiem pierwszego kontraktu, z rodzicami). */
export function blokadaMandatu(z: Zawodnik): string | null {
  if (z.wiek < WIEK_KONTRAKTU - 1) return `Agent może podpisać umowę najwcześniej pół roku przed ${WIEK_KONTRAKTU}. urodzinami (za zgodą rodziców).`;
  return null;
}

/** Podpisanie umowy o reprezentację (najwyżej 2 lata). Zastępuje dotychczasowego agenta. */
export function podpiszMandat(s: StanGry, z: Zawodnik, k: Pick<KandydatAgent, "agent" | "licencja" | "proc" | "jakosc">, lata = 2): string | null {
  const b = blokadaMandatu(z); if (b) return b;
  if (lata > MAKS_LAT_MANDATU) return `Umowa z agentem najwyżej na ${MAKS_LAT_MANDATU} lata — potem trzeba podpisać nową.`;
  if (z.mandat && z.mandat.do >= s.sezon && z.mandat.agent !== k.agent && z.mandat.od === s.sezon) return "W tym sezonie podpisałeś już umowę z agentem — zmiana najwcześniej w kolejnym sezonie.";
  const L = Math.max(1, Math.min(MAKS_LAT_MANDATU, Math.round(lata)));
  z.agent = k.agent;
  z.mandat = { agent: k.agent, licencja: k.licencja, proc: k.proc, jakosc: k.jakosc, od: s.sezon, do: s.sezon + L - 1 };
  wiescK(s, z.id, "🕴", rozmowaKontraktowa(s, "agentPodpis", { z, agent: k.agent, licencja: k.licencja, proc: k.proc, doRoku: s.sezon + L, lata: L }) + (z.wiek < 18 ? " (Umowę podpisali też rodzice.)" : ""));
  return null;
}

/** Wypowiedzenie umowy agentowi (porozumienie; zawodnik zostaje bez agenta). */
export function wypowiedzMandat(s: StanGry, z: Zawodnik): string | null {
  if (!z.agent) return "Nie masz agenta.";
  const a = z.agent; delete z.agent; delete z.mandat;
  wiescK(s, z.id, "✂️", rozmowaKontraktowa(s, "agentRozstanie", { z, agent: a }));
  return null;
}

/** Po sezonie: umowy o reprezentację wygasają bez automatycznego przedłużenia. */
export function wygasanieMandatow(s: StanGry, zids: string[], sezonNowy = s.sezon): void {
  for (const id of zids) {
    const z = s.zawodnicy[id]; if (!z?.mandat) continue;
    if (z.mandat.do < sezonNowy) { const a = z.mandat.agent, lic = z.mandat.licencja; delete z.mandat; delete z.agent; if (id === s.karieraZawodnika?.zawodnikId) wiescK(s, id, "📄", rozmowaKontraktowa(s, "agentWygasl", { z, agent: a, licencja: lic })); }
  }
}

/** Wpływ agenta na rynek: mnożnik szansy na ofertę, mnożnik żądań płacowych, zasięg (szczeble wyżej), prowizja. */
export function wplywAgenta(s: StanGry, z: Zawodnik): { oferty: number; pensja: number; zasieg: number; proc: number; licencja: boolean } {
  const m = mandatAgenta(s, z);
  if (!m) return { oferty: 1, pensja: 1, zasieg: 1, proc: 0, licencja: false };
  const t = WPLYW_AGENTA[typAgenta(z)]; // 2.1.10: twardość żądań i częstość ofert wg typu agenta
  return { oferty: (1 + m.jakosc * 0.15) * t.oferty, pensja: (m.licencja ? profilAgenta(m.agent).chciwosc : 1) * t.pensja, zasieg: m.licencja ? (m.jakosc >= 4 ? 3 : 2) : 1, proc: m.proc, licencja: m.licencja };
}
