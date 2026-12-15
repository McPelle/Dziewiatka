// Model kraju dla pucharów: drużyny 16 województw (z danych ścieżek + żywego świata gry) i deterministyczna symulacja meczu.
import { haszDna, losDna } from "../dna";
import { SCIEZKI } from "../../data/sciezki";
import { ZPN, zpnSciezki, type KodZpn } from "../zpn";
import { typLigi } from "../regulyZpn";
import { wojKlubu, podokregKlubu } from "../regiony";
import { odlegloscMiast } from "../../data/miasta";
import { PP_ZPN, type RegPP } from "../ppZpn";
import type { StanGry } from "../types";
import type { Druzyna, GolPP, KlasaPuch, MeczPuch, ZawodnikPP } from "./typy";
import { inicjalINazwisko } from "../odmiana";

export const KODY_ZPN = Object.keys(ZPN) as KodZpn[];
export const regZpn = (kod: string): RegPP => PP_ZPN[kod] ?? PP_ZPN.POM;
export const kodWoj = (woj: string | undefined): KodZpn | undefined => KODY_ZPN.find((k) => ZPN[k].woj === woj);

/** Ziarno pucharów kariery (stałe; jak ziarno pogody). */
export function ziarnoPucharow(s: StanGry): number {
  const x = s as unknown as { ziarnoPucharow?: string };
  return haszDna(`puchary|${x.ziarnoPucharow ?? s.trenerSeed ?? s.slotId ?? s.mojKlub}`);
}
export const rng = (...cz: (string | number)[]) => losDna(haszDna(cz.join("|")));

const BAZA = [0, 92, 82, 74, 66, 59, 53, 48, 44, 41, 37]; // siła wg poziomu 1–10 (10 = niezrzeszeni)
const REZ = /\s(II|III|IV)(\s|\/|$)/;
export const jestRezerwaNazwa = (n: string) => REZ.test(n);
export function silaDruzyny(nazwa: string, poziom: number): number {
  const h = haszDna(`sila|${nazwa}`);
  return BAZA[Math.min(10, Math.max(1, poziom))] + ((h % 1000) / 1000) * 8 - 4 - (jestRezerwaNazwa(nazwa) ? 1.5 : 0);
}
export function klasaZLigi(nazwa: string, poziom: number): KlasaPuch {
  if (poziom === 1) return "E"; if (poziom === 2) return "1L"; if (poziom === 3) return "2L"; if (poziom === 4) return "III";
  return (typLigi(nazwa) ?? (["IV", "V", "OKR", "A", "B", "C"] as KlasaPuch[])[Math.min(5, poziom - 5)]) as KlasaPuch;
}

/** Okręg (podokręg/strefa) drużyny w ZPN — jak engine/puchar.ts okregPP: z nazwy grupy, a bez niej najbliższe miasto okręgu. */
function okregDruzyny(kod: string, nazwa: string, miasto: string, liga: string): string {
  const r = regZpn(kod); const z = ZPN[kod as KodZpn]; const kw = Object.keys(r.kwoty ?? {}); const okregi = kw.length ? kw : z?.okregi ?? [];
  const tok = podokregKlubu({ nazwa, miasto }, liga);
  if (tok) { const m = okregi.find((o) => o === tok || o.startsWith(tok) || tok.startsWith(o)); if (m) return m; if (!kw.length) return tok; }
  if (!okregi.length) return "";
  const woj = z?.woj;
  return [...okregi].sort((a, b) => odlegloscMiast(miasto, a.replace(/ Wlkp\.$/, " Wielkopolski"), woj, woj) - odlegloscMiast(miasto, b.replace(/ Wlkp\.$/, " Wielkopolski"), woj, woj))[0];
}

let _statyczne: Map<string, Druzyna[]> | null = null;
/** Drużyny regionów z danych ścieżek (III liga → najniższa klasa), pogrupowane po kodzie ZPN. Liczone raz. */
function statyczne(): Map<string, Druzyna[]> {
  if (_statyczne) return _statyczne;
  const m = new Map<string, Map<string, Druzyna>>();
  const dodaj = (kod: string, d: Druzyna) => { const x = m.get(kod) ?? new Map(); const by = x.get(d.nazwa); if (!by || by.poziom > d.poziom) x.set(d.nazwa, d); m.set(kod, x); };
  for (const sc of SCIEZKI) {
    if (!/ — /.test(sc.nazwa)) continue; // „Losowy region” i ścieżka domyślna — bez województwa
    const kodSc = zpnSciezki(sc.nazwa).kod;
    sc.ligi.forEach((l, i) => {
      if (i < 3) return;
      const poziom = i + 1;
      for (const k of l.kluby) {
        const kod = i === 3 ? kodWoj(wojKlubu({ nazwa: k.nazwa, miasto: k.miasto })) : kodSc;
        if (!kod) continue;
        dodaj(kod, { klucz: `n:${k.nazwa}`, nazwa: k.nazwa, miasto: k.miasto, woj: ZPN[kod].woj, kod, poziom, klasa: klasaZLigi(l.nazwa, poziom),
          okreg: okregDruzyny(kod, k.nazwa, k.miasto, l.nazwa), rezerwa: jestRezerwaNazwa(k.nazwa), sila: silaDruzyny(k.nazwa, poziom) });
      }
    });
  }
  _statyczne = new Map([...m].map(([k, v]) => [k, [...v.values()]]));
  return _statyczne;
}

/** Drużyny województwa (kod ZPN) na sezon: dane regionu, a dla regionu gracza — żywy świat gry (awanse, spadki, id klubów). */
export function druzynyWojewodztwa(s: StanGry, kod: string): Druzyna[] {
  const st = statyczne().get(kod) ?? [];
  const mojKod = zpnSciezki(s.sciezka).kod;
  const zyweIII = s.ligi[3]?.kluby ?? [];
  const zywe = (id: string, poziom: number, liga: string): Druzyna => {
    const k = s.kluby[id];
    return { klucz: id, id, nazwa: k.nazwa, miasto: k.miasto, woj: ZPN[kod as KodZpn]?.woj, kod, poziom, klasa: klasaZLigi(liga, poziom),
      okreg: okregDruzyny(kod, k.nazwa, k.miasto, liga), rezerwa: !!k.rezerwaDla || jestRezerwaNazwa(k.nazwa), sila: silaDruzyny(k.nazwa, poziom) };
  };
  const nazwyZywe = new Set(Object.values(s.kluby).filter((k) => k.poziom >= 4 && !k.pozaLiga).map((k) => k.nazwa));
  // łatka 1.6.5: klub, który w świecie gry awansował do lig centralnych (Ekstraklasa, 1. i 2. liga), nie gra już w PP ZPN (dane
  // statyczne województwa znają go jeszcze z III/IV ligi) — inaczej mógł zdobyć PP ZPN i trafić do STS PP drugi raz
  for (const l of s.ligi) if (l.poziom <= 3) for (const id of l.kluby) { const k = s.kluby[id]; if (k) nazwyZywe.add(k.nazwa); }
  const out: Druzyna[] = [];
  // III liga: grupa gracza z żywego świata, pozostałe grupy z danych
  for (const id of zyweIII) { const k = s.kluby[id]; if (k && kodWoj(wojKlubu(k)) === kod) out.push(zywe(id, 4, s.ligi[3].nazwa)); }
  if (kod === mojKod) {
    for (const l of s.ligi) if (l.poziom >= 5) for (const id of l.kluby) if (s.kluby[id] && !s.kluby[id].pozaPiramida) out.push(zywe(id, l.poziom, l.nazwa));
  }
  for (const d of st) if (!nazwyZywe.has(d.nazwa)) out.push(d); // reszta województwa z danych (świat gry ma tylko ścieżkę gracza)
  return out;
}

const NZ_TYPY: [string, string][] = [
  ["Orlik", "ekipa z orlika — na co dzień liga szóstek"], ["Oldboje", "oldboje — byli piłkarze okolicznych klubów po 35. roku życia"],
  ["Drużyna Zakładowa", "drużyna firmowa — pracownicy po zmianie"], ["OSP", "drużyna Ochotniczej Straży Pożarnej"],
  ["AZS", "drużyna akademicka — kadra zmienia się co semestr"], ["Absolwenci", "absolwenci miejscowego liceum"],
  ["Nowy Start", "świeżo założony klub — puchar to pierwszy oficjalny mecz"], ["Mundurowi", "drużyna mundurowa"],
];
/** Drużyny niezrzeszone zgłoszone do PP ZPN (tylko gdzie regulamin dopuszcza) — deterministycznie z ziarna i sezonu. */
export function niezrzeszeni(kod: string, sezon: number, ziarno: number, druzyny: Druzyna[]): Druzyna[] {
  if (!regZpn(kod).nz || !druzyny.length) return [];
  const r = rng(ziarno, "nz", kod, sezon); const ile = 2 + Math.floor(r() * 5); const out: Druzyna[] = [];
  const miasta = [...new Set(druzyny.filter((d) => d.poziom >= 8).map((d) => d.miasto))];
  for (let i = 0; i < ile && miasta.length; i++) {
    const [typ, opis] = NZ_TYPY[Math.floor(r() * NZ_TYPY.length)]; const miasto = miasta[Math.floor(r() * miasta.length)];
    const nazwa = `${typ} ${miasto}`; if (out.some((d) => d.nazwa === nazwa)) continue;
    const wzor = druzyny.find((d) => d.miasto === miasto);
    out.push({ klucz: `nz:${kod}:${nazwa}`, nazwa, miasto, woj: ZPN[kod as KodZpn]?.woj, kod, poziom: 10, klasa: "NZ", okreg: wzor?.okreg, sila: silaDruzyny(nazwa, 10), opis });
  }
  return out;
}

/** Zgłoszenie drużyny (obowiązek z regulaminu albo dobrowolne zgłoszenie — odsetki jak engine/ppZpn.ts). */
const ZGL: Partial<Record<KlasaPuch, number>> = { OKR: 0.85, A: 0.7, B: 0.55, C: 0.45 };
function hashT(t: string): number { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; }
export function zgloszona(s: StanGry, kod: string, d: Druzyna, sezon: number): boolean {
  const r = regZpn(kod); const kl = d.klasa;
  if (kl === "NZ") return r.nz;
  if (["E", "1L", "2L"].includes(kl)) return false;
  if (r.obow.includes(kl as never) || (kl === "V" && r.obow.includes("OKR"))) return true;
  if (!r.dobr.includes(kl as never)) return false;
  if (d.id && d.id === s.mojKlub) return (s as unknown as { ppWycofany?: number }).ppWycofany !== sezon;
  return (hashT(`${d.id ?? d.nazwa}|${sezon}`) % 100) / 100 < (ZGL[kl] ?? 0.5);
}

/** Gospodarz wg regulaminów PP (PZPN i ZPN): drużyna z niższej klasy; równe — wylosowana jako pierwsza. */
export function gospodarz(a: Druzyna, b: Druzyna): [Druzyna, Druzyna] { return b.poziom > a.poziom ? [b, a] : [a, b]; }

function poisson(l: number, r: () => number): number { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }
const WIDZ = [0, 9000, 3200, 1500, 700, 320, 190, 110, 70, 45, 30];
/** Deterministyczny mecz pucharowy: 90 min z siły (+ atut boiska), przy remisie dogrywka (gdy przewiduje regulamin) i karne. */
const WAGA_POZ: Record<ZawodnikPP["poz"], number> = { BR: 0.01, OBR: 0.5, POM: 1.3, NAP: 3 };
const skrotOsoby = (z: ZawodnikPP) => inicjalINazwisko(z);
/** Gole drużyny ze składu (proces Poissona drużyny rozszczepiony na zawodników — twierdzenie o rozszczepieniu: to ten sam
 *  rozkład co niezależne procesy Poissona każdego zawodnika λ·waga(pozycja)·forma/Σ). Każdy gol w symulacji dostaje
 *  autora ze składu: wyjściowa jedenastka, zmiennicy od ok. 60. minuty, stały wykonawca karnych (11%), samobój obrońcy
 *  rywala (4%). Liczba goli drużyny losowana jak dotąd (stałe wyniki przy zmianach kadr — transfer nie przepisuje historii). */
function goleZeSkladu(n: number, strona: "dom" | "gosc", kadra: ZawodnikPP[], rywal: ZawodnikPP[], od: number, doMin: number, r: () => number): GolPP[] {
  const out: GolPP[] = []; if (n <= 0) return out;
  const xi = kadra.slice(0, 11), zm = doMin > 60 ? kadra.slice(11, 14) : [];
  const odZm = Math.max(60, od);
  const wagi = [...xi.map((z) => ({ z, w: WAGA_POZ[z.poz] * z.q, od })), ...zm.map((z) => ({ z, w: WAGA_POZ[z.poz] * z.q * 0.5 * Math.max(0, doMin - odZm) / (doMin - od), od: odZm }))];
  const suma = wagi.reduce((a, x) => a + x.w, 0);
  const kar = xi.find((z) => z.poz === "NAP") ?? xi[xi.length - 1];
  const obr = rywal.slice(0, 11).filter((z) => z.poz === "OBR");
  const minuta = (a: number) => a + 1 + Math.floor(r() * (doMin - a));
  for (let i = 0; i < n; i++) {
    const x = r();
    if (x < 0.04 && (obr.length || rywal.length)) { const z = obr[Math.floor(r() * obr.length)] ?? rywal[0]; out.push({ min: minuta(od), strona, kto: `${skrotOsoby(z)} (sam.)`, nr: z.nr, samoboj: true }); continue; }
    if (x < 0.15 && kar) { out.push({ min: minuta(od), strona, kto: skrotOsoby(kar), nr: kar.nr, id: kar.id, dna: kar.dna, karny: true }); continue; }
    if (!suma) { out.push({ min: minuta(od), strona, kto: "?" }); continue; }
    let y = r() * suma, w = wagi[0]; for (const q of wagi) { y -= q.w; if (y <= 0) { w = q; break; } }
    out.push({ min: minuta(w.od), strona, kto: skrotOsoby(w.z), nr: w.z.nr, id: w.z.id, dna: w.z.dna });
  }
  return out;
}

export function zagraj(id: string, dom: Druzyna, gosc: Druzyna, data: string, o: { dogrywka: boolean; neutralny?: boolean; obiekt?: string; ziarno: number; walkowery?: boolean; kadra?: ((d: Druzyna) => ZawodnikPP[]) & { po?: (m: MeczPuch, kd: ZawodnikPP[], kg: ZawodnikPP[]) => void } }): MeczPuch {
  const r = rng(o.ziarno, "mecz", id);
  const roz = dom.sila - gosc.sila + (o.neutralny ? 0 : 2.5);
  const ld = Math.min(5, 1.3 * Math.exp(roz / 19)), lg = Math.min(5, 1.15 * Math.exp(-roz / 19));
  const m: MeczPuch = { id, data, dom, gosc, gd: 0, gg: 0, zwyciezca: dom.klucz, widzowie: 0, neutralny: o.neutralny, obiekt: o.obiekt };
  // walkower: w niższych klasach zdarza się, że drużyna nie przyjeżdża (regulaminy ZPN: 3:0 vo, kara finansowa)
  if (o.walkowery && Math.max(dom.poziom, gosc.poziom) >= 7 && r() < 0.015) {
    const nie = r() < 0.6 ? gosc : dom; m.walkower = nie === dom ? "dom" : "gosc"; [m.gd, m.gg] = nie === dom ? [0, 3] : [3, 0];
    m.zwyciezca = nie === dom ? gosc.klucz : dom.klucz; return m;
  }
  const g90d = poisson(ld, r), g90g = poisson(lg, r); m.gd = g90d; m.gg = g90g;
  let etd = 0, etg = 0; if (m.gd === m.gg && o.dogrywka) { m.dogrywka = true; etd = poisson(ld * 0.3, r); etg = poisson(lg * 0.3, r); m.gd += etd; m.gg += etg; }
  let skl: [ZawodnikPP[], ZawodnikPP[]] | undefined;
  if (o.kadra) { // strzelcy ze składów (osobny strumień losowy — wynik meczu niezależny od zmian kadr)
    const kd = o.kadra(dom), kg = o.kadra(gosc); skl = [kd, kg]; const rs = rng(o.ziarno, "sklad", id);
    m.gole = [...goleZeSkladu(g90d, "dom", kd, kg, 0, 90, rs), ...goleZeSkladu(g90g, "gosc", kg, kd, 0, 90, rs), ...goleZeSkladu(etd, "dom", kd, kg, 90, 120, rs), ...goleZeSkladu(etg, "gosc", kg, kd, 90, 120, rs)].sort((a, b) => a.min - b.min);
  }
  if (m.gd === m.gg) {
    let a = 0, b = 0; const pa = 0.76 + Math.max(-0.05, Math.min(0.05, roz / 200)), pb = 0.76;
    for (let i = 0; i < 5; i++) { if (r() < pa) a++; if (r() < pb) b++; if (a > b + (5 - i - 1) || b > a + (5 - i - 1)) break; }
    while (a === b) { const x = r() < pa, y = r() < pb; a += +x; b += +y; }
    m.karne = [a, b]; m.zwyciezca = a > b ? dom.klucz : gosc.klucz;
  } else m.zwyciezca = m.gd > m.gg ? dom.klucz : gosc.klucz;
  if (skl) o.kadra?.po?.(m, skl[0], skl[1]); // rejestr występów (regulamin PP pkt 3: drużyny tego samego klubu)
  // frekwencja: poziom gospodarza, „wielki gość” z wyższej klasy przyciąga tłumy
  const baza = WIDZ[Math.min(10, dom.poziom)] * (0.7 + r() * 0.6);
  const efekt = gosc.poziom < dom.poziom ? 1 + Math.min(4, (dom.poziom - gosc.poziom) * 0.6) : 1;
  m.widzowie = Math.round(baza * efekt / 10) * 10;
  return m;
}
export const tekstWyniku = (m: MeczPuch, od: "dom" | "gosc" = "dom") => {
  const [a, b] = od === "dom" ? [m.gd, m.gg] : [m.gg, m.gd];
  if (m.walkower) return `${a}:${b} vo`;
  const k = m.karne ? (od === "dom" ? m.karne : [m.karne[1], m.karne[0]]) : null;
  return `${a}:${b}${m.dogrywka ? " pd." : ""}${k ? ` (k. ${k[0]}:${k[1]})` : ""}`;
};
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const zIso = (t: string) => { const [a, b, c] = t.split("-").map(Number); return new Date(a, b - 1, c); };
