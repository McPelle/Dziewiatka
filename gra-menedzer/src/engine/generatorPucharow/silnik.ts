// Most generatora pucharów z silnikiem gry (engine/puchar.ts): skład STS PP wg regulaminu, kluby-goście (zdobywcy PP ZPN
// i drużyny spoza świata gry), schemat rundy wstępnej, koszyki I rundy, zwycięzcy innych podokręgów i terminy rund (kolejki).
import { przyNowejGrze } from "../resetModulow";
import { dateKolejki, kalendarzSzczebla, polowaLigi, rokJesieni } from "../kalendarz";
import { chronieniZawodnicy, generujStadion, nadajNumery, noweId, nowyZawodnik } from "../swiat";
import { kadraDruzyny } from "./kadry";
import { zpnSciezki } from "../zpn";
import type { Klub, StanGry } from "../types";
import { polskieDruzynyUefa, skladSts, type SkladSts } from "./centralny";
import { zapisKraju, zdobywcyZpnDoSts } from "./kraj";
import { pucharWojewodzki } from "./wojewodzki";
import { ziarnoPucharow } from "./model";
import { datyRundZpn, kolejkiDlaDat, oknaSts, srodaTygodnia } from "./terminy";
import type { Druzyna } from "./typy";

const cache = new Map<string, SkladSts | null>();
przyNowejGrze(() => cache.clear()); // łatka 1.14: bez pamięci poprzedniej gry
/** Laboratorium „przed” (porównanie dryfu): PUCHARY_WYLACZ=1 — silnik gry wraca do dawnego pucharu. */
export const generatorWylaczony = () => typeof process !== "undefined" && !!process.env?.PUCHARY_WYLACZ;
/** Skład STS PP bieżącego sezonu (null, gdy brak tabel poprzedniego sezonu — wtedy silnik zostaje przy dawnym podziale). */
export function skladBiezacy(s: StanGry): SkladSts | null {
  if (generatorWylaczony()) return null;
  const uefa = polskieDruzynyUefa(s, s.sezon); // łatka 1.6.5: drużyny UEFA z generatora pucharów europejskich (gdy sezon UEFA już utworzony)
  const k = `${ziarnoPucharow(s)}|${s.sezon}|${s.mojKlub}|${uefa?.join(",") ?? ""}`; if (cache.has(k)) return cache.get(k)!;
  let out: SkladSts | null = null;
  try {
    const zpPoprz = zapisKraju(s)[rokJesieni(s.sezon) - 1]?.sts?.zw ?? (rokJesieni(s.sezon) === 2026 ? "Górnik Zabrze" : undefined);
    const sk = skladSts(s, s.sezon, zdobywcyZpnDoSts(s, s.sezon), zpPoprz, uefa);
    out = sk.wstepna.length === sk.uefa.length + 6 && sk.zpn.length >= 1 ? sk : null; // u+6 par wstępnej (2026/27: 5 drużyn UEFA → 11 par)
  } catch { out = null; }
  cache.set(k, out); if (cache.size > 6) cache.delete(cache.keys().next().value!);
  return out;
}
const nazwa = (s: StanGry, id: string) => s.kluby[id]?.nazwa;
/** Runda wejścia do STS PP wg składu (0 wstępna, 1 I runda, 2 1/16; 99 — klub nie jest uprawniony w tym sezonie). null = brak składu. */
export function rundaWejscia(s: StanGry, id: string): number | null {
  const sk = skladBiezacy(s); if (!sk) return null; const n = nazwa(s, id);
  if (sk.uefa.some((d) => d.nazwa === n)) return 2;
  if (sk.wstepna.some(([a, b]) => a.nazwa === n || b.nazwa === n)) return 0;
  if (sk.pierwsza.some((d) => d.nazwa === n) || sk.zpn.some((d) => d.nazwa === n)) return 1;
  return 99;
}

/** Klub w świecie gry dla drużyny generatora: istniejący (po nazwie) albo gość z kadrą na swoim szczeblu (z DNA). */
export function klubDlaDruzyny(s: StanGry, d: Druzyna): string {
  if (d.id && s.kluby[d.id]) return d.id;
  const by = Object.values(s.kluby).find((k) => k.nazwa === d.nazwa && !k.pozaLiga); if (by) return by.id;
  const id = noweId(s, "k"); const poziom = Math.min(9, Math.max(1, d.poziom));
  const st = generujStadion(d.miasto || d.nazwa, poziom, 0.15);
  const k: Klub = { id, poziom, adres: "", nazwa: d.nazwa, skrot: d.nazwa.replace(/^(KS|LKS|GKS|MKS|KKS)\s+/, "").slice(0, 3).toUpperCase(), miasto: d.miasto, woj: d.woj,
    zawodnicy: [], prawdziwy: false, pozaPiramida: true, renoma: Math.max(0.05, 0.5 - poziom * 0.05), kasa: 20000, stadion: st.stadion, pojemnosc: st.pojemnosc,
    obiekty: { gastronomia: 0, parking: 0, sklep: 0 } } as Klub;
  (k as Klub & { goscPP?: number }).goscPP = s.sezon;
  s.kluby[id] = k;
  // kadra = te same osoby co w drabinkach generatora (kadry.ts: DNA, nazwiska, numery) — III liga i niżej wyłącznie generowani
  for (const zp of kadraDruzyny(s, { ...d, id: undefined })) {
    const z = nowyZawodnik(s, poziom, zp.poz); z.klubId = id; z.imie = zp.imie; z.nazwisko = zp.nazwisko; z.dna = zp.dna; if (zp.nr) z.numer = zp.nr;
    if (zp.realny && poziom <= 3) z.realny = true;
    k.zawodnicy.push(z.id);
  }
  nadajNumery(s, k);
  return id;
}
/** Utrwala drużynę generatora w świecie gry (podgląd, skauting, transfer) i zwraca id zawodnika z kadry pucharowej. */
export function zawodnikZKadry(s: StanGry, d: Druzyna, z: { dna: number; nazwisko: string; id?: string }): string | undefined {
  if (z.id && s.zawodnicy[z.id]) return z.id;
  const k = s.kluby[klubDlaDruzyny(s, d)];
  return k?.zawodnicy.find((id) => s.zawodnicy[id]?.dna === z.dna) ?? k?.zawodnicy.find((id) => s.zawodnicy[id]?.nazwisko === z.nazwisko);
}
/** Usuwa kluby-gości z poprzednich sezonów (z ich zawodnikami), których nie ma w bieżących pucharach. Zostają goście,
 *  których zawodników gracz obserwuje / negocjuje / ma w raportach skautów (swiat.ts chronieniZawodnicy). */
/** [rozgrywki] 2.1.22 (B2): klub, który zagrał w lidze piramidy, przestaje być gościem PP na stałe (po spadku poza piramidę nie
 *  jest już kasowany z kadrą przez sprzatnijGosci). Wołane przy sprzątaniu i na koniec przełomu sezonu. */
export function zdejmijGosciWLigach(s: StanGry) {
  for (const l of s.ligi) for (const id of l.kluby) { const k = s.kluby[id] as (Klub & { goscPP?: number }) | undefined; if (k && k.goscPP != null) delete k.goscPP; }
}
export function sprzatnijGosci(s: StanGry, zostaw: Set<string>) {
  zdejmijGosciWLigach(s);
  const chron = chronieniZawodnicy(s);
  for (const [id, k] of Object.entries(s.kluby)) {
    if (!k.pozaPiramida && (k as Klub & { goscPP?: number }).goscPP != null) { delete (k as Klub & { goscPP?: number }).goscPP; continue; } // gość w piramidzie (sezon.ts) — zostaje
    const g = (k as Klub & { goscPP?: number }).goscPP; if (g == null || g === s.sezon || zostaw.has(id) || id === s.mojKlub) continue;
    if (k.zawodnicy.some((z) => chron.has(z))) continue; // gracz interesuje się zawodnikiem — klub zostaje w świecie
    if (s.zawodnicy && Object.values(s.trofeaKlubow ?? {}).length && (s.trofeaKlubow?.[id]?.length ?? 0) > 0) continue; // ma trofea w historii — zostaje (archiwum)
    for (const z of k.zawodnicy) if (s.zawodnicy[z]?.klubId === id && !s.wolni.includes(z)) delete s.zawodnicy[z];
    delete s.kluby[id];
  }
}
/** Id wszystkich uczestników STS PP (z gośćmi) z rundą wejścia. */
export function uczestnicyCentralni(s: StanGry): { id: string; runda: number }[] {
  const sk = skladBiezacy(s); if (!sk) return [];
  const out: { id: string; runda: number }[] = [];
  for (const [a, b] of sk.wstepna) out.push({ id: klubDlaDruzyny(s, a), runda: 0 }, { id: klubDlaDruzyny(s, b), runda: 0 });
  for (const d of [...sk.pierwsza, ...sk.zpn]) out.push({ id: klubDlaDruzyny(s, d), runda: 1 });
  for (const d of sk.uefa) out.push({ id: klubDlaDruzyny(s, d), runda: 2 });
  return out;
}
/** Rywal i gospodarz w rundzie wstępnej (stały schemat pkt 4.2): [gospodarz, gość] pary zawierającej klub. */
export function paraWstepna(s: StanGry, id: string): [string, string] | null {
  const sk = skladBiezacy(s); if (!sk) return null; const n = nazwa(s, id);
  const p = sk.wstepna.find(([a, b]) => a.nazwa === n || b.nazwa === n); if (!p) return null;
  return [klubDlaDruzyny(s, p[0]), klubDlaDruzyny(s, p[1])];
}
/** Schemat rundy wstępnej STS PP jako pary klubów gry (pkt 4.2): [gospodarz, gość]. */
export function schematWstepnej(s: StanGry): [string, string][] {
  const sk = skladBiezacy(s); if (!sk) return [];
  return sk.wstepna.map(([a, b]) => [klubDlaDruzyny(s, a), klubDlaDruzyny(s, b)] as [string, string]);
}
/** Kolejność losowania par rundy STS PP: wstępna — schemat; I runda — zdobywcy PP ZPN (koszyk I) z rywalami z koszyka II. */
export function ulozPary(s: StanGry, runda: number, lista: string[]): string[] {
  const sk = skladBiezacy(s); if (!sk) return lista;
  if (runda === 0) {
    const out: string[] = []; const zost = new Set(lista);
    for (const [a, b] of sk.wstepna) { const ia = lista.find((x) => nazwa(s, x) === a.nazwa), ib = lista.find((x) => nazwa(s, x) === b.nazwa); if (ia && ib) { out.push(ia, ib); zost.delete(ia); zost.delete(ib); } }
    return [...out, ...zost];
  }
  if (runda === 1) {
    const zpn = new Set(sk.zpn.map((d) => d.nazwa));
    const k1 = lista.filter((x) => zpn.has(nazwa(s, x) ?? "")), k2 = lista.filter((x) => !zpn.has(nazwa(s, x) ?? ""));
    const out: string[] = []; for (const z of k1) { const g = k2.shift(); if (g) out.push(z, g); else out.push(z); }
    return [...out, ...k2];
  }
  return lista;
}
export const zdobywcaZpnWStsPP = (s: StanGry, id: string) => !!skladBiezacy(s)?.zpn.some((d) => d.nazwa === nazwa(s, id));

/** Zwycięzcy pozostałych podokręgów/stref (etap I) regionu gracza wg generatora → kluby gry (goście, gdy spoza świata gry). */
export function awansZInnychOkregow(s: StanGry, mojOkreg: string | undefined): string[] {
  if (generatorWylaczony()) return [];
  const kod = zpnSciezki(s.sciezka).kod;
  const w = pucharWojewodzki(s, kod, s.sezon, ziarnoPucharow(s), { obronca: (s as unknown as { _ppObronca?: string })._ppObronca ? s.kluby[(s as unknown as { _ppObronca: string })._ppObronca]?.nazwa : undefined });
  const pierwsza = w.rundy.find((r) => r.etap === "woj" && w.rundy.some((x) => x.etap === "podokreg"));
  if (!pierwsza) return [];
  const klucze = new Set([...pierwsza.mecze.flatMap((m) => [m.dom.klucz, m.gosc.klucz]), ...pierwsza.wolnyLos]);
  const wejscie = new Set(pierwsza.wchodza);
  const out: string[] = [];
  for (const r of w.rundy) if (r.etap === "podokreg" && r.okreg !== mojOkreg) for (const m of r.mecze) for (const d of [m.dom, m.gosc]) if (klucze.has(d.klucz) && !wejscie.has(d.klucz) && d.klasa !== "NZ") { const id = klubDlaDruzyny(s, d); if (!out.includes(id)) out.push(id); }
  return out;
}

/** Kolejki ligowe gracza dla rund pucharu wg realnych terminów (STS PP — terminarz PZPN; PP ZPN — kalendarz związku).
 *  [rozgrywki] MODEL: mecz gracza gra się w dniu pucharowym tygodnia kolejki (pn–śr, przed weekendowym meczem ligowym), więc
 *  finał STS PP klubu gracza wypada w środę tygodnia najbliższego 2 maja (2027: 5.05), nie w sam 2 maja — symulacja kraju
 *  (centralny.ts) gra finał 2 maja na PGE Narodowym. Tester: scripts/rozgrywki/pucharPolski.ts (ostrzeżenie „MODEL”). */
export function harmonogramWgDat(s: StanGry, centralny: boolean, start: number, ile: number, ileI: number, zima?: Record<number, string>): number[] | null {
  if (generatorWylaczony()) return null;
  const poziom = s.kluby[s.mojKlub]?.poziom ?? 1; const liga = s.ligi[poziom - 1]; if (!liga) return null;
  const kolejek = liga.terminarz.length; if (kolejek < ile + 1) return null;
  const kal = kalendarzSzczebla(liga.nazwa, poziom);
  const daty = centralny ? oknaSts(s.sezon).slice(start, start + ile).map(([a]) => new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1))
    : datyRundZpn(zpnSciezki(s.sciezka).kod, s.sezon, ileI, ile - ileI);
  const h = kolejkiDlaDat(daty, kolejek, (i) => dateKolejki(s.sezon, kolejek, i, kal));
  // [rozgrywki] STS PP: runda w przerwie zimowej ligi gracza (2. liga kończy jesień w połowie listopada, a 1/8 PZPN gra 1–3.12;
  // 2026/27 m.in. GKS Tychy, Górnik Łęczna, Sokół Kleczew grali 1/8 25.11–9.12 — pl.wikipedia, terminarz 90minut.pl).
  // Wcześniej runda szła w tygodniu ostatniej jesiennej kolejki (3 tygodnie przed terminem PZPN). Teraz — w swoją środę w okresie
  // zimowym (dzien.ts dzienPucharuWOkresie): kolejka = pierwsza wiosenna (w okresie zimowym s.kolejka = polowa), data w `zima`.
  if (centralny && zima) {
    const pol = polowaLigi(s, poziom, kolejek);
    const koniecJesieni = srodaTygodnia(dateKolejki(s.sezon, kolejek, pol - 1, kal)), startWiosny = srodaTygodnia(dateKolejki(s.sezon, kolejek, pol, kal));
    daty.forEach((d, j) => {
      if (pol <= 0 || d.getTime() <= koniecJesieni.getTime() + 3 * 864e5 || d.getTime() >= startWiosny.getTime() - 2 * 864e5 || (j > 0 && h[j - 1] >= pol)) return;
      zima[start + j] = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; h[j] = pol;
      for (let k = j + 1; k < h.length; k++) if (h[k] <= h[k - 1]) h[k] = Math.min(kolejek - 1, h[k - 1] + 1);
    });
  }
  // tydzień z meczem europejskim klubu gracza (LM/LE/LK wt–czw) — runda pucharu o tydzień obok, jeśli wolny
  const eu = new Set(s.europa?.faza === "w_toku" ? s.europa.harmonogram : []);
  for (let i = 0; i < h.length; i++) if (eu.has(h[i])) for (const k of [h[i] + 1, h[i] - 1]) if (k >= 0 && k < kolejek && !eu.has(k) && k > (h[i - 1] ?? -1) && k < (h[i + 1] ?? kolejek)) { h[i] = k; break; }
  return h;
}
export { srodaTygodnia };
