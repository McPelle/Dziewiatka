// Kadry drużyn w pucharach (także klubów spoza świata gry — inne województwa, niższe klasy) i strzelcy meczów symulowanych
// ze składami (model.ts zagraj). Źródła: 1) klub w świecie gry — jego zawodnicy (III liga i niżej: tylko osoby generowane);
// 2) prawdziwa pełna kadra z rosterów (assets/rostery-pelne.json) — WYŁĄCZNIE Ekstraklasa, 1. i 2. Liga; 3) kadra generowana:
// imiona i nazwiska z data/nazwy.ts z regionalnym akcentem (Kaszuby, Podhale, Śląsk, Podlasie, Mazury).
// Każda osoba ma DNA (dnaTla — „zawodnik:kadraPP:<klub>”, nr) — te same osoby co sezon (rotacja ~1/4 kadry na sezon);
// utrwalenie w świecie gry (podgląd, skauting, transfer): silnik.ts klubDlaDruzyny / utrwalDruzyne.
import { przyNowejGrze } from "../resetModulow";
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
przyNowejGrze(() => pamiec.clear()); // łatka 1.14: bez pamięci poprzedniej gry
/** Kadra drużyny w sezonie (deterministyczna). */
export function kadraDruzyny(s: StanGry, d: Druzyna, sezon = s.sezon): ZawodnikPP[] {
  const klucz = `${d.klucz}|${sezon}`; const kp = `${klucz}|${sezon === s.sezon ? "biez" : "inny"}`; const c = pamiec.get(kp); if (c) return c; // 2.1.23: kadra bieżącego sezonu (ze składów) ≠ liczona zawczasu (z danych)
  let out: ZawodnikPP[] = [];
  const k = d.id ? s.kluby[d.id] : undefined;
  const centralny = (k?.poziom ?? d.poziom) <= 3; // prawdziwe osoby tylko w Ekstraklasie, 1. i 2. Lidze; III liga i niżej — generowani (z DNA)
  // sesja 2 (zapis = gra bez przerwy): kadra klubu ze świata gry to jego zawodnicy z chwili pierwszego użycia w sezonie (składy
  // i umiejętności zmieniają się w trakcie sezonu) — zapisana w stanie (s.kadryPPWe), więc po wczytaniu ta sama kadra (strzelcy
  // meczów pucharowych symulowanych ze składami); 0 = klub bez własnej kadry (≥ 11) w tej chwili — kadra z danych/DNA
  // (bieżący sezon; imię, nazwisko i DNA z osoby — stałe; zawodnik, którego już nie ma w świecie, wypada z kadry)
  const we = k && sezon === s.sezon ? kadryWe(s) : undefined, zap = we?.[klucz];
  if (zap === 0) { /* kadra z danych/DNA (niżej) */ }
  // 2.1.23 (sesja 2): wpis z tożsamością (imię, nazwisko, DNA, realny) — kadra ta sama także wtedy, gdy zawodnik później odszedł ze
  // świata (koniec kariery): baza sezonu policzona po wczytaniu = policzona w grze bez przerwy na początku sezonu. Stary wpis (4 pola)
  // — jak dawniej (osoba ze świata; nieobecna wypada z kadry).
  else if (zap) out = zap.flatMap((w) => { const [id, poz, nr, q] = w; if (w.length >= 8) return [{ imie: w[4]!, nazwisko: w[5]!, poz, nr, dna: w[6]!, q, id, realny: !!w[7] }];
    const z = s.zawodnicy[id]; return z ? [{ imie: z.imie, nazwisko: z.nazwisko, poz, nr, dna: z.dna ?? haszDna(`zawodnik:${z.id}`), q, id: z.id, realny: !!z.realny }] : []; });
  const wlasni = k && zap == null ? k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && (centralny || !z.realny)) : [];
  if (out.length) { /* kadra z zapisu */ }
  else if (k && wlasni.length >= 11) {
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
  if (we && zap == null) we[klucz] = wlasni.length >= 11 ? out.map((z) => [z.id ?? "", z.poz, z.nr, z.q, z.imie, z.nazwisko, z.dna, z.realny ? 1 : 0] as const).map((x) => [...x]) as NonNullable<StanGry["kadryPPWe"]>["k"][string] : 0;
  pamiec.set(kp, out); if (pamiec.size > 600) pamiec.delete(pamiec.keys().next().value!);
  return out;
}
/** Kadry klubów świata w pucharach bieżącego sezonu z chwili pierwszego użycia (s.kadryPPWe — nowy sezon zaczyna od zera). */
function kadryWe(s: StanGry): NonNullable<StanGry["kadryPPWe"]>["k"] {
  if (!s.kadryPPWe || s.kadryPPWe.sezon !== s.sezon) s.kadryPPWe = { sezon: s.sezon, k: {} };
  return s.kadryPPWe.k;
}

/** Strzelcy meczu — wynik symulacji ze składami (model.ts zagraj → m.gole). Mecze z kariery: zapis silnika gry (brak tu). */
export function strzelcyMeczu(_s: StanGry, m: MeczPuch, _sezon?: number): GolPP[] {
  return m.zKariery || m.walkower ? [] : m.gole ?? [];
}
/** Klub macierzysty drużyny (rezerwy „Widzew II Łódź”, „Sokół III” → „Widzew Łódź”, „Sokół”). */
export const klubMacierzysty = (nazwa: string) => nazwa.replace(/\s+(II|III|IV)(?=\s|$)/g, "").replace(/\s+/g, " ").trim();

/** Dostawca kadr do symulacji JEDNYCH rozgrywek (zagraj → o.kadra) z zasadami regulaminu PP (pkt 3) dla kilku drużyn klubu:
 *  a) zawodnik, który wystąpił w meczu jednej drużyny klubu, nie gra w meczach innej drużyny tego klubu w tych rozgrywkach;
 *  b) po odpadnięciu jednej drużyny najwyżej 3 zawodników, którzy w niej wystąpili, może grać w drużynie, która przeszła dalej.
 *  Wystąpienie = jedenastka + 3 zmiennicy z meczu (model.ts goleZeSkladu). Deterministyczny (kolejność meczów symulacji). */
export function dostawcaKadr(s: StanGry, sezon: number): ((d: Druzyna) => ZawodnikPP[]) & { po: (m: MeczPuch, kd: ZawodnikPP[], kg: ZawodnikPP[]) => void; przesuniecia: () => { z: string; do: string; ile: number }[] } {
  const wyst = new Map<string, Map<number, string>>(); // klub macierzysty → dna → klucz drużyny, w której wystąpił
  const zwolnieni = new Map<string, ZawodnikPP[]>(); // klucz drużyny → zawodnicy przesunięci z wyeliminowanej drużyny klubu (≤ 3)
  const log: { z: string; do: string; ile: number }[] = [];
  const druzynyKlubu = new Map<string, Map<string, Druzyna>>();
  const f = (d: Druzyna): ZawodnikPP[] => {
    const baza = kadraDruzyny(s, d, sezon); const kl = klubMacierzysty(d.nazwa);
    (druzynyKlubu.get(kl) ?? druzynyKlubu.set(kl, new Map()).get(kl)!).set(d.klucz, d);
    const w = wyst.get(kl); const extra = zwolnieni.get(d.klucz) ?? [];
    if (!w?.size && !extra.length) return baza;
    const moze = (z: ZawodnikPP) => { const gdzie = w?.get(z.dna); return !gdzie || gdzie === d.klucz; };
    const wlasni = baza.filter(moze);
    if (!extra.length) return wlasni;
    return [...wlasni.slice(0, 11), ...extra, ...wlasni.slice(11)]; // przesunięci — na ławce (wchodzą od 60. minuty)
  };
  return Object.assign(f, {
    po: (m: MeczPuch, kd: ZawodnikPP[], kg: ZawodnikPP[]) => {
      for (const [d, k] of [[m.dom, kd], [m.gosc, kg]] as const) {
        const kl = klubMacierzysty(d.nazwa); const mapa = wyst.get(kl) ?? wyst.set(kl, new Map()).get(kl)!;
        for (const z of k.slice(0, 14)) if (!mapa.has(z.dna)) mapa.set(z.dna, d.klucz);
      }
      const przeg = m.zwyciezca === m.dom.klucz ? m.gosc : m.dom; const kl = klubMacierzysty(przeg.nazwa);
      const inne = [...(druzynyKlubu.get(kl)?.values() ?? [])].filter((x) => x.klucz !== przeg.klucz);
      if (!inne.length) return;
      const mapa = wyst.get(kl)!; const kadraP = (przeg === m.dom ? kd : kg).slice(0, 14);
      const najlepsi = kadraP.filter((z) => mapa.get(z.dna) === przeg.klucz).sort((a, b) => b.q - a.q).slice(0, 3);
      for (const x of inne) { // pkt 3b: najwyżej 3 zawodników wyeliminowanej drużyny — zostaje im prawo gry w drużynie, która przeszła dalej
        if (zwolnieni.has(x.klucz)) continue;
        zwolnieni.set(x.klucz, najlepsi); for (const z of najlepsi) mapa.set(z.dna, x.klucz);
        log.push({ z: przeg.nazwa, do: x.nazwa, ile: najlepsi.length });
        break;
      }
    },
    przesuniecia: () => log,
  });
}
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
