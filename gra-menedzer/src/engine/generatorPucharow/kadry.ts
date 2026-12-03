// Kadry drużyn w pucharach (także klubów spoza świata gry — inne województwa, niższe klasy) i strzelcy meczów symulowanych
// przez generator. Kolejność źródeł jak w lidze (swiat.ts → nowaGra): 1) klub w świecie gry — jego prawdziwi zawodnicy,
// 2) prawdziwa pełna kadra z rosterów (assets/rostery-pelne.json, szczebel centralny), 3) kadra wygenerowana jak dla amatorów
// III ligi–klasy B: imiona i nazwiska z data/nazwy.ts z regionalnym akcentem (Kaszuby, Podhale, Śląsk, Podlasie, Mazury).
// Każda osoba ma DNA (dnaTla — „zawodnik:kadraPP:<klub>”, nr) — te same nazwiska co sezon (rotacja ~1/4 kadry na sezon).
// Lekko: kadry liczone dopiero, gdy ktoś ogląda mecz (UI, wiadomości o finałach), z pamięcią podręczną.
import { dnaTla, haszDna, losDna } from "../dna";
import { ROSTERY_PELNE } from "../swiat";
import { IMIONA, NAZWISKA, NAZWISKA_GORALSKIE, NAZWISKA_KASZUBSKIE, NAZWISKA_MAZURSKIE, NAZWISKA_PODLASKIE, NAZWISKA_SLASKIE } from "../../data/nazwy";
import type { StanGry, Pozycja } from "../types";
import type { Druzyna, MeczPuch } from "./typy";

export interface ZawodnikPP { imie: string; nazwisko: string; poz: Pozycja; nr: number; dna: number; id?: string; realny?: boolean }
export interface GolPP { min: number; strona: "dom" | "gosc"; kto: string; karny?: boolean; samoboj?: boolean }

const SZABLON: Pozycja[] = ["BR", "OBR", "OBR", "OBR", "OBR", "POM", "POM", "POM", "POM", "NAP", "NAP", "BR", "OBR", "OBR", "POM", "POM", "NAP", "POM"];
const REGIONALNE: Record<string, string[]> = { POM: NAZWISKA_KASZUBSKIE, MZPN: NAZWISKA_GORALSKIE, SLA: NAZWISKA_SLASKIE, OPO: NAZWISKA_SLASKIE, POD: NAZWISKA_PODLASKIE, WM: NAZWISKA_MAZURSKIE };
const KAT: Record<string, Pozycja> = { BR: "BR", LO: "OBR", SO: "OBR", PO: "OBR", LWA: "OBR", PWA: "OBR", DP: "POM", SP: "POM", LP: "POM", PP: "POM", OP: "POM", LS: "NAP", PS: "NAP", NAP: "NAP", DN: "NAP" };

const pamiec = new Map<string, ZawodnikPP[]>();
/** Kadra drużyny w sezonie (deterministyczna). */
export function kadraDruzyny(s: StanGry, d: Druzyna, sezon = s.sezon): ZawodnikPP[] {
  const klucz = `${d.klucz}|${sezon}`; const c = pamiec.get(klucz); if (c) return c;
  let out: ZawodnikPP[] = [];
  const k = d.id ? s.kluby[d.id] : undefined;
  if (k && k.zawodnicy.length >= 11) {
    out = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).map((z) => ({ imie: z.imie, nazwisko: z.nazwisko, poz: z.poz, nr: z.numer ?? 0, dna: z.dna ?? haszDna(`zawodnik:${z.id}`), id: z.id, realny: !!z.realny }));
  } else if (ROSTERY_PELNE[d.nazwa]?.length >= 11) {
    out = ROSTERY_PELNE[d.nazwa].map(([imie, nazwisko, pozS, , numer]) => ({ imie, nazwisko, poz: KAT[pozS] ?? "POM", nr: numer || 0, dna: haszDna(`zawodnik:real:${imie}|${nazwisko}`), realny: true }));
  } else {
    const reg = d.kod ? REGIONALNE[d.kod] : undefined;
    out = SZABLON.map((poz, i) => {
      // rotacja: co sezon wymienia się ok. 1/4 kadry (miejsca i ≡ sezon mod 4)
      const gen = sezon - ((sezon + i) % 4);
      const r = losDna(dnaTla("zawodnik", `kadraPP:${d.nazwa}:${gen}`, i));
      const pula = reg && r() < 0.35 ? reg : NAZWISKA;
      return { imie: IMIONA[Math.floor(r() * IMIONA.length)], nazwisko: pula[Math.floor(r() * pula.length)], poz, nr: i < 11 ? i + 1 : 12 + i - 11, dna: dnaTla("zawodnik", `kadraPP:${d.nazwa}:${gen}`, i) };
    });
  }
  pamiec.set(klucz, out); if (pamiec.size > 600) pamiec.delete(pamiec.keys().next().value!);
  return out;
}

const WAGA: Record<Pozycja, number> = { BR: 0.01, OBR: 0.5, POM: 1.3, NAP: 3 };
const nazwa = (z: ZawodnikPP) => `${z.imie[0]}. ${z.nazwisko}`;
/** Strzelcy meczu symulowanego (minuty, karne, samobóje) — deterministycznie z id meczu. Mecze z kariery: brak (gra ma własny zapis). */
export function strzelcyMeczu(s: StanGry, m: MeczPuch, sezon = s.sezon): GolPP[] {
  if (m.zKariery || m.walkower) return [];
  const r = losDna(haszDna(`gole:${m.id}`));
  const out: GolPP[] = [];
  const maxMin = m.dogrywka ? 120 : 90;
  for (const [strona, ile, d, rywal] of [["dom", m.gd, m.dom, m.gosc], ["gosc", m.gg, m.gosc, m.dom]] as const) {
    const kadra = kadraDruzyny(s, d, sezon).slice(0, 16); if (!kadra.length) continue;
    const suma = kadra.reduce((a, z) => a + WAGA[z.poz], 0);
    for (let i = 0; i < ile; i++) {
      const sam = r() < 0.04; const karny = !sam && r() < 0.11;
      let x = r() * suma, z = kadra[0]; for (const k of kadra) { x -= WAGA[k.poz]; if (x <= 0) { z = k; break; } }
      if (karny) z = kadra.filter((k) => k.poz === "NAP")[0] ?? z; // stały wykonawca
      const kto = sam ? `${nazwa(kadraDruzyny(s, rywal, sezon).filter((k) => k.poz === "OBR")[Math.floor(r() * 4)] ?? kadra[0])} (sam.)` : nazwa(z);
      out.push({ min: 1 + Math.floor(r() * maxMin), strona, kto, karny: karny || undefined, samoboj: sam || undefined });
    }
  }
  return out.sort((a, b) => a.min - b.min);
}
/** Król strzelców rozgrywek (bez meczów rozegranych przez silnik gry). */
export function krolowieStrzelcow(s: StanGry, mecze: MeczPuch[], ile = 10, sezon = s.sezon): { kto: string; klub: string; gole: number }[] {
  const m = new Map<string, { kto: string; klub: string; gole: number }>();
  for (const x of mecze) for (const g of strzelcyMeczu(s, x, sezon)) {
    if (g.samoboj) continue; const klub = (g.strona === "dom" ? x.dom : x.gosc).nazwa; const k = `${g.kto}|${klub}`;
    const w = m.get(k) ?? { kto: g.kto, klub, gole: 0 }; w.gole++; m.set(k, w);
  }
  return [...m.values()].sort((a, b) => b.gole - a.gole || a.kto.localeCompare(b.kto, "pl")).slice(0, ile);
}
export const tekstGola = (g: GolPP) => `${g.min > 90 ? `${g.min}' (dogr.)` : `${g.min}'`} ${g.kto}${g.karny ? " (k.)" : ""}`;
