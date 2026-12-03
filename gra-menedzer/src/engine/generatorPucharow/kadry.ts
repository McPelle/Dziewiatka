// Kadry drużyn w pucharach (także klubów spoza świata gry — inne województwa, niższe klasy) i strzelcy meczów symulowanych
// ze składami (model.ts zagraj). Źródła: 1) klub w świecie gry — jego zawodnicy (III liga i niżej: tylko osoby generowane);
// 2) prawdziwa pełna kadra z rosterów (assets/rostery-pelne.json) — WYŁĄCZNIE Ekstraklasa, 1. i 2. Liga; 3) kadra generowana:
// imiona i nazwiska z data/nazwy.ts z regionalnym akcentem (Kaszuby, Podhale, Śląsk, Podlasie, Mazury).
// Każda osoba ma DNA (dnaTla — „zawodnik:kadraPP:<klub>”, nr) — te same osoby co sezon (rotacja ~1/4 kadry na sezon);
// utrwalenie w świecie gry (podgląd, skauting, transfer): silnik.ts klubDlaDruzyny / utrwalDruzyne.
import { dnaTla, haszDna, losDna } from "../dna";
import { ROSTERY_PELNE } from "../swiat";
import { czyRealnaOsoba } from "../osobyGenerowane/realne";
import { IMIONA, NAZWISKA, NAZWISKA_GORALSKIE, NAZWISKA_KASZUBSKIE, NAZWISKA_MAZURSKIE, NAZWISKA_PODLASKIE, NAZWISKA_SLASKIE } from "../../data/nazwy";
import type { StanGry, Pozycja } from "../types";
import type { Druzyna, GolPP, MeczPuch, ZawodnikPP } from "./typy";
export type { GolPP, ZawodnikPP } from "./typy";

const SZABLON: Pozycja[] = ["BR", "OBR", "OBR", "OBR", "OBR", "POM", "POM", "POM", "POM", "NAP", "NAP", "BR", "OBR", "OBR", "POM", "POM", "NAP", "POM"];
const REGIONALNE: Record<string, string[]> = { POM: NAZWISKA_KASZUBSKIE, MZPN: NAZWISKA_GORALSKIE, SLA: NAZWISKA_SLASKIE, OPO: NAZWISKA_SLASKIE, POD: NAZWISKA_PODLASKIE, WM: NAZWISKA_MAZURSKIE };
const KAT: Record<string, Pozycja> = { BR: "BR", LO: "OBR", SO: "OBR", PO: "OBR", LWA: "OBR", PWA: "OBR", DP: "POM", SP: "POM", LP: "POM", PP: "POM", OP: "POM", LS: "NAP", PS: "NAP", NAP: "NAP", DN: "NAP" };

/** Wyjściowa jedenastka (1-4-4-2 wg najlepszych na pozycjach) na początku listy, potem ławka. */
function ulozXI(l: ZawodnikPP[]): ZawodnikPP[] {
  const wg = (p: Pozycja) => l.filter((z) => z.poz === p).sort((a, b) => b.q - a.q);
  const xi = [...wg("BR").slice(0, 1), ...wg("OBR").slice(0, 4), ...wg("POM").slice(0, 4), ...wg("NAP").slice(0, 2)];
  const w = new Set(xi); const reszta = l.filter((z) => !w.has(z)).sort((a, b) => b.q - a.q);
  while (xi.length < 11 && reszta.length) xi.push(reszta.shift()!);
  return [...xi, ...reszta];
}
const pamiec = new Map<string, ZawodnikPP[]>();
/** Kadra drużyny w sezonie (deterministyczna). */
export function kadraDruzyny(s: StanGry, d: Druzyna, sezon = s.sezon): ZawodnikPP[] {
  const klucz = `${d.klucz}|${sezon}`; const c = pamiec.get(klucz); if (c) return c;
  let out: ZawodnikPP[] = [];
  const k = d.id ? s.kluby[d.id] : undefined;
  const centralny = (k?.poziom ?? d.poziom) <= 3; // prawdziwe osoby tylko w Ekstraklasie, 1. i 2. Lidze; III liga i niżej — generowani (z DNA)
  const wlasni = k ? k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && (centralny || !z.realny)) : [];
  if (k && wlasni.length >= 11) {
    const zz = wlasni; const sr = zz.reduce((a, z) => a + (z.umiej || 50), 0) / Math.max(1, zz.length);
    out = ulozXI(zz.map((z) => ({ imie: z.imie, nazwisko: z.nazwisko, poz: z.poz, nr: z.numer ?? 0, dna: z.dna ?? haszDna(`zawodnik:${z.id}`), q: Math.max(0.6, Math.min(1.5, (z.umiej || sr) / sr)), id: z.id, realny: !!z.realny })));
  } else if (centralny && ROSTERY_PELNE[d.nazwa]?.length >= 11) {
    out = ulozXI(ROSTERY_PELNE[d.nazwa].map(([imie, nazwisko, pozS, , numer, , , , wart]) => { const dna = haszDna(`zawodnik:real:${imie}|${nazwisko}`); return { imie, nazwisko, poz: KAT[pozS] ?? "POM", nr: numer || 0, dna, q: 0.75 + Math.min(0.6, Math.log10(1 + (Number(wart) || 0) / 50_000) * 0.2), realny: true }; }));
  } else {
    const reg = d.kod ? REGIONALNE[d.kod] : undefined;
    out = SZABLON.map((poz, i) => {
      // rotacja: co sezon wymienia się ok. 1/4 kadry (miejsca i ≡ sezon mod 4)
      const gen = sezon - ((sezon + i) % 4);
      const r = losDna(dnaTla("zawodnik", `kadraPP:${d.nazwa}:${gen}`, i));
      const pula = reg && r() < 0.35 ? reg : NAZWISKA;
      const dna = dnaTla("zawodnik", `kadraPP:${d.nazwa}:${gen}`, i);
      let imie = IMIONA[Math.floor(r() * IMIONA.length)];
      const nazwisko = pula[Math.floor(r() * pula.length)];
      for (let p = 0; p < 20 && czyRealnaOsoba(imie, nazwisko); p++) imie = IMIONA[Math.floor(r() * IMIONA.length)]; // nigdy imię i nazwisko prawdziwej osoby
      return { imie, nazwisko, poz, nr: i < 11 ? i + 1 : 12 + i - 11, dna, q: 0.8 + losDna(dna ^ 0x5bd1e995)() * 0.4 };
    });
  }
  pamiec.set(klucz, out); if (pamiec.size > 600) pamiec.delete(pamiec.keys().next().value!);
  return out;
}

/** Strzelcy meczu — wynik symulacji ze składami (model.ts zagraj → m.gole). Mecze z kariery: zapis silnika gry (brak tu). */
export function strzelcyMeczu(_s: StanGry, m: MeczPuch, _sezon?: number): GolPP[] {
  return m.zKariery || m.walkower ? [] : m.gole ?? [];
}
/** Dostawca kadr do symulacji (zagraj → o.kadra). */
export const dostawcaKadr = (s: StanGry, sezon: number) => (d: Druzyna) => kadraDruzyny(s, d, sezon);
/** Król strzelców rozgrywek (bez meczów rozegranych przez silnik gry). */
export function krolowieStrzelcow(s: StanGry, mecze: MeczPuch[], ile = 10, sezon = s.sezon): { kto: string; klub: string; gole: number; druzyna: Druzyna; dna?: number; id?: string }[] {
  const m = new Map<string, { kto: string; klub: string; gole: number; druzyna: Druzyna; dna?: number; id?: string }>();
  for (const x of mecze) for (const g of strzelcyMeczu(s, x, sezon)) {
    if (g.samoboj) continue; const d = g.strona === "dom" ? x.dom : x.gosc; const k = `${g.dna ?? g.kto}|${d.nazwa}`;
    const w = m.get(k) ?? { kto: g.kto, klub: d.nazwa, gole: 0, druzyna: d, dna: g.dna, id: g.id }; w.gole++; m.set(k, w);
  }
  return [...m.values()].sort((a, b) => b.gole - a.gole || a.kto.localeCompare(b.kto, "pl")).slice(0, ile);
}
export const tekstGola = (g: GolPP) => `${g.min > 90 ? `${g.min}' (dogr.)` : `${g.min}'`} ${g.kto}${g.karny ? " (k.)" : ""}`;
