// Regiony klubów: województwo i podokręg — żeby awanse i spadki były realne (PZPN/ZPN):
// spadkowicz trafia wyłącznie do ligi SWOJEGO województwa i podokręgu, nigdy do obcego (np. Malbork ↛ Słupsk).
import { SCIEZKI } from "../data/sciezki";
import { MIASTA } from "../data/miasta";
import type { Klub, StanGry } from "./types";
import { liniaKlubu, poziomLigi, trafiaDoLigi } from "./generatorPrzynaleznosci";
import { klubyLigiReformy, rodzenstwoReformy, trafiaDoReformy, wojLigiReformy } from "./przepisyPzpn/reformaPkr"; // reorganizacja Podkarpackiego ZPN od 2027/28 (V liga)

import { WOJ_GEN } from "../data/wojewodztwaGen";
import { przyNowejGrze } from "./resetModulow";
export type Woj =
  | "małopolskie" | "pomorskie" | "zachodniopomorskie" | "kujawsko-pomorskie" | "wielkopolskie" | "świętokrzyskie"
  | "podkarpackie" | "lubelskie" | "mazowieckie" | "łódzkie" | "podlaskie" | "warmińsko-mazurskie" | "dolnośląskie"
  | "lubuskie" | "opolskie" | "śląskie";

// Miasta klubów lig centralnych i III ligi (poziomy 1–4) → województwo.
const WOJ_MIASTA: Record<string, Woj> = {
  "Biała Podlaska": "lubelskie", "Białystok": "podlaskie", "Bielsko-Biała": "śląskie", "Busko Zdrój": "świętokrzyskie",
  "Bydgoszcz": "kujawsko-pomorskie", "Bytom": "śląskie", "Chełm": "lubelskie", "Chojnice": "pomorskie", "Chorzów": "śląskie",
  "Czarnków": "wielkopolskie", "Częstochowa": "śląskie", "Dębica": "podkarpackie", "Gdańsk": "pomorskie", "Gdynia": "pomorskie",
  "Gliwice": "śląskie", "Grodzisk Mazowiecki": "mazowieckie", "Grudziądz": "kujawsko-pomorskie", "Głogów": "dolnośląskie",
  "Jarosław": "podkarpackie", "Jędrzejów": "świętokrzyskie", "Kalisz": "wielkopolskie", "Katowice": "śląskie", "Kielce": "świętokrzyskie",
  "Kleczew": "wielkopolskie", "Kolbuszowa Dolna": "podkarpackie", "Koszalin": "zachodniopomorskie", "Kraków": "małopolskie",
  "Kórnik": "wielkopolskie", "Legnica": "dolnośląskie", "Lubaczów": "podkarpackie", "Lubin": "dolnośląskie", "Lublin": "lubelskie",
  "Luzino": "pomorskie", "Mielec": "podkarpackie", "Morawica": "świętokrzyskie", "Nieciecza": "małopolskie", "Niepołomice": "małopolskie",
  "Nowy Staw": "pomorskie", "Nowy Sącz": "małopolskie", "Nowy Targ": "małopolskie", "Opole": "opolskie",
  "Ostrowiec Świętokrzyski": "świętokrzyskie", "Poznań": "wielkopolskie", "Połaniec": "świętokrzyskie", "Pruszków": "mazowieckie",
  "Płock": "mazowieckie", "Radom": "mazowieckie", "Rzeszów": "podkarpackie", "Siedlce": "mazowieckie", "Skawina": "małopolskie",
  "Skierniewice": "łódzkie", "Stalowa Wola": "podkarpackie", "Starachowice": "świętokrzyskie", "Stargard": "zachodniopomorskie",
  "Stęszew": "wielkopolskie", "Swarzędz": "wielkopolskie", "Szczecin": "zachodniopomorskie", "Tarnobrzeg": "podkarpackie",
  "Toruń": "kujawsko-pomorskie", "Tychy": "śląskie", "Warszawa": "mazowieckie", "Wrocław": "dolnośląskie", "Września": "wielkopolskie",
  "Zabrze": "śląskie", "Zamość": "lubelskie", "Zielona Góra": "lubuskie", "Łódź": "łódzkie", "Łęczna": "lubelskie",
  // III liga gr. I (2026/27)
  "Suwałki": "podlaskie", "Zambrów": "podlaskie", "Łomża": "podlaskie", "Elbląg": "warmińsko-mazurskie", "Lidzbark Warmiński": "warmińsko-mazurskie",
  "Olsztyn": "warmińsko-mazurskie", "Nowy Dwór Mazowiecki": "mazowieckie", "Mińsk Mazowiecki": "mazowieckie", "Ząbki": "mazowieckie", "Troszyn": "mazowieckie",
  "Mława": "mazowieckie", "Sieradz": "łódzkie", "Łowicz": "łódzkie", "Tomaszów Mazowiecki": "łódzkie",
  // III liga gr. III (2026/27)
  "Sosnowiec": "śląskie", "Bytom Odrzański": "lubuskie", "Polkowice": "dolnośląskie", "Rybnik": "śląskie", "Sułów": "dolnośląskie",
  "Goczałkowice-Zdrój": "śląskie", "Jelenia Góra": "dolnośląskie", "Kluczbork": "opolskie", "Brzeg": "opolskie", "Gorzów Wielkopolski": "lubuskie",
  "Gubin": "lubuskie", "Nysa": "opolskie",
  "Środa Wielkopolska": "wielkopolskie", "Świdnik": "lubelskie", "Świecie": "kujawsko-pomorskie", "Świnoujście": "zachodniopomorskie",
};
// Grupy III ligi (PZPN): województwa przypisane do grup.
const GRUPY_III: { re: RegExp; woj: Woj[] }[] = [
  { re: /gr(upa)?\.?\s*I\b(?!I|V)/i, woj: ["mazowieckie", "łódzkie", "podlaskie", "warmińsko-mazurskie"] },
  { re: /gr(upa)?\.?\s*II\b(?!I)/i, woj: ["kujawsko-pomorskie", "pomorskie", "zachodniopomorskie", "wielkopolskie"] },
  { re: /gr(upa)?\.?\s*III\b/i, woj: ["dolnośląskie", "lubuskie", "opolskie", "śląskie"] },
  { re: /gr(upa)?\.?\s*IV\b/i, woj: ["małopolskie", "świętokrzyskie", "podkarpackie", "lubelskie"] },
];
const PREFIKS_WOJ: [string, Woj][] = [["Zachodniopomorskie", "zachodniopomorskie"], ["Kujawsko-Pomorskie", "kujawsko-pomorskie"], ["Pomorskie", "pomorskie"], ["Warmińsko-Mazurskie", "warmińsko-mazurskie"], ["Podlaskie", "podlaskie"], ["Lubuskie", "lubuskie"], ["Opolskie", "opolskie"], ["Dolnośląskie", "dolnośląskie"], ["Śląskie", "śląskie"], ["Małopolska", "małopolskie"], ...WOJ_GEN.map((w): [string, Woj] => [w.prefiks, w.woj as Woj])]; // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
export const wojSciezki = (nazwa: string): Woj | undefined => PREFIKS_WOJ.find(([p]) => nazwa.startsWith(p))?.[1];

// ——— Drzewo lig z danych (wszystkie ścieżki 4 województw) ———
type Wezel = { nazwa: string; poziom: number; woj?: Woj; dzieci: Set<string>; miasta: Set<string>; kluby: Set<string> };
let _drzewo: Map<string, Wezel> | null = null;
let _klubWoj: Map<string, Woj> | null = null;
let _miastoWoj: Map<string, Woj> | null = null;
function drzewo(): Map<string, Wezel> {
  if (_drzewo) return _drzewo;
  const m = new Map<string, Wezel>();
  const kw = new Map<string, Woj>();
  const mw = new Map<string, Woj>();
  for (const sc of SCIEZKI) {
    const woj = wojSciezki(sc.nazwa);
    sc.ligi.forEach((l, i) => {
      const w = m.get(l.nazwa) ?? { nazwa: l.nazwa, poziom: i + 1, dzieci: new Set<string>(), miasta: new Set<string>(), kluby: new Set<string>() };
      if (i >= 4 && woj) w.woj = woj; // IV liga i niżej — liga jednego województwa
      const dz = sc.ligi[i + 1];
      if (dz) w.dzieci.add(dz.nazwa);
      for (const k of l.kluby ?? []) { w.kluby.add(k.nazwa); if (i >= 4) w.miasta.add(k.miasto); if (i >= 4 && woj) { kw.set(k.nazwa, woj); if (!mw.has(k.miasto)) mw.set(k.miasto, woj); } }
      m.set(l.nazwa, w);
    });
  }
  // miasta poddrzewa: liga „zna" miasta wszystkich lig poniżej siebie (podokręg = suma swoich grup)
  const zbierz = (n: string, seen = new Set<string>()): Set<string> => {
    const w = m.get(n); if (!w || seen.has(n)) return new Set(); seen.add(n);
    const out = new Set(w.miasta);
    for (const d of w.dzieci) for (const x of zbierz(d, seen)) out.add(x);
    return out;
  };
  for (const w of m.values()) if (w.poziom >= 5) w.miasta = zbierz(w.nazwa);
  _drzewo = m; _klubWoj = kw; _miastoWoj = mw;
  return m;
}

/** Województwo klubu (miasto lig centralnych/III ligi albo liga regionalna, w której występuje w danych). */
export function wojKlubu(k: Pick<Klub, "nazwa" | "miasto"> & { woj?: string }): Woj | undefined {
  drzewo();
  if (k.woj) return k.woj as Woj; // zapisane przy tworzeniu klubu (pewne)
  return _klubWoj!.get(k.nazwa) ?? WOJ_MIASTA[k.miasto] ?? _klubWoj!.get(k.nazwa.replace(/\s+(II|III|IV)(?=\s|$)/, "")) ?? _miastoWoj!.get(k.miasto);
}
/** Województwa obsługiwane przez ligę (III liga: grupa; IV liga i niżej: jedno). */
export function wojLigi(nazwaLigi: string): Woj[] | null {
  { const r = wojLigiReformy(nazwaLigi); if (r) return r as Woj[]; }
  const w = drzewo().get(nazwaLigi);
  if (w?.woj) return [w.woj];
  const g = GRUPY_III.find((x) => x.re.test(nazwaLigi));
  if (g && /3\.?\s*Liga|III liga/i.test(nazwaLigi)) return g.woj;
  return null; // ligi centralne — cała Polska
}
const odl = (a: string, b: string) => { const p = MIASTA[a], q = MIASTA[b]; if (!p || !q) return Infinity; return Math.hypot(p[0] - q[0], (p[1] - q[1]) * 0.62); };

/** Dokładnie JEDNA grupa (podokręg), do której klub trafia, spadając z ligi `gorna` — deterministycznie, dla każdego klubu
 *  6 województw (od Ekstraklasy po klasę B): 1) grupa, w której klub już występuje w danych (lub jej poddrzewo);
 *  2) grupa, w której poddrzewie gra najwięcej klubów z jego miejscowości (np. Kraków → podokręg Kraków);
 *  3) najbliższa geograficznie grupa jego województwa. Inne województwo — nigdy. */
const _grupa = new Map<string, string | null>();
przyNowejGrze(() => _grupa.clear()); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (kluby o tej samej nazwie w innej grze)
/** Podokręg z nazwy grupy: „Klasa A pomorska (Gdańsk III)” → „Gdańsk”, „Klasa B — Toruń I” → „Toruń”; brak (np. „gr. 3”) → null. */
export function podokregLigi(nazwa: string): string | null {
  const m = nazwa.match(/\(([A-ZŁŚŻŹĆ][^\s)\d-]*)/) ?? nazwa.match(/—\s+([A-ZŁŚŻŹĆ][^\s)\d-]*)/);
  return m ? m[1] : null;
}
/** Granica w obrębie podokręgu (A→B, B→C): grupy muszą być z tego samego podokręgu (mieszanie dopiero od okręgówki wzwyż). */
export function zgodnyPodokreg(gorna: string, dolna: string): boolean {
  if (!/^Klasa [AB]\b/.test(gorna)) return true;
  const a = podokregLigi(gorna), b = podokregLigi(dolna);
  return !a || !b || a === b;
}
export function grupaSpadku(k: Pick<Klub, "nazwa" | "miasto"> & { woj?: string; przynaleznosc?: Klub["przynaleznosc"] }, gorna: string): string | null {
  // generatorPrzynaleznosci: stała przynależność klubu (ZPN / podokręg / gmina) wyznacza jego grupę na każdym szczeblu
  const poz = poziomLigi(gorna); const linia = poz ? liniaKlubu(k) : null;
  if (poz && linia) return linia[poz]?.nazwa ?? null;
  const klucz = `${k.nazwa}|${k.miasto}|${gorna}`;
  if (_grupa.has(klucz)) return _grupa.get(klucz)!;
  const woj = wojKlubu(k);
  const dz0 = [...(drzewo().get(gorna)?.dzieci ?? [])].filter((n) => { const x = wojLigi(n); return (!x || (!!woj && x.includes(woj))) && zgodnyPodokreg(gorna, n); });
  // grupy przypisane do województwa klubu mają pierwszeństwo przed ligami bez przypisania (np. losowy region)
  const wlasne = dz0.filter((n) => !!wojLigi(n));
  const dz = wlasne.length ? wlasne : dz0;
  let wynik: string | null = null;
  if (dz.length === 1) wynik = dz[0];
  else if (dz.length > 1) {
    const zKlubem = dz.filter((n) => drzewo().get(n)?.kluby.has(k.nazwa));
    if (zKlubem.length) wynik = zKlubem.sort()[0];
    else {
      // ile klubów z tej miejscowości gra w poddrzewie grupy
      const ileZMiasta = (n: string, seen = new Set<string>()): number => {
        const w = drzewo().get(n); if (!w || seen.has(n)) return 0; seen.add(n);
        let c = 0; for (const sc of SCIEZKI) for (const l of sc.ligi) if (l.nazwa === n) { c += l.kluby.filter((x) => x.miasto === k.miasto).length; break; }
        for (const d of w.dzieci) c += ileZMiasta(d, seen);
        return c;
      };
      const oceny = dz.map((n) => ({ n, c: drzewo().get(n)?.miasta.has(k.miasto) ? ileZMiasta(n) : 0 })).filter((x) => x.c > 0);
      if (oceny.length) wynik = oceny.sort((a, b) => b.c - a.c || a.n.localeCompare(b.n))[0].n;
      else {
        let bd = Infinity;
        for (const n of dz) for (const c of drzewo().get(n)?.miasta ?? []) { const d = odl(k.miasto, c); if (d < bd) { bd = d; wynik = n; } }
      }
    }
  }
  _grupa.set(klucz, wynik);
  return wynik;
}
/** Czy klub, spadając z ligi `gorna`, trafia (regionalnie) do ligi `dolna` (dokładnie jednej z jej podgrup). */
export function trafiaDo(k: Pick<Klub, "nazwa" | "miasto"> & { woj?: string; przynaleznosc?: Klub["przynaleznosc"] }, gorna: string, dolna: string): boolean {
  { const r = trafiaDoReformy(k, gorna, dolna); if (r !== null) return r; }
  const wd = wojLigi(dolna);
  const woj = wojKlubu(k);
  if (wd) {
    if (!woj || !wd.includes(woj)) return false;      // inne województwo — nigdy
    const t = trafiaDoLigi(k, dolna);                 // generatorPrzynaleznosci: grupa jego podokręgu i gminy na tym szczeblu
    if (t !== null) return t;
    return grupaSpadku(k, gorna) === dolna;
  }
  return true; // liga centralna niżej — każdy klub
}
/** Ścieżka (województwo + podokręg) zgodna z regionem klubu wybranego na poziomie `idx` (0 = Ekstraklasa): każdy spadek
 *  niżej musi trafiać do grupy JEGO województwa i podokręgu. null — klub z województwa, którego rozgrywek regionalnych nie ma w grze. */
export function sciezkaDlaKlubu(k: Pick<Klub, "nazwa" | "miasto">, idx: number): (typeof SCIEZKI)[number] | null {
  const woj = wojKlubu(k);
  if (!woj) return null;
  for (const sc of SCIEZKI) {
    if (wojSciezki(sc.nazwa) !== woj) continue; // tylko ścieżka JEGO województwa
    if (!sc.ligi[idx]?.kluby?.some((x) => x.nazwa === k.nazwa)) continue;
    let ok = true;
    for (let j = idx; j < sc.ligi.length - 1 && ok; j++) {
      const wd = wojLigi(sc.ligi[j + 1].nazwa);
      if (!wd) continue;
      if (!wd.includes(woj) || grupaSpadku(k, sc.ligi[j].nazwa) !== sc.ligi[j + 1].nazwa) ok = false;
    }
    if (ok) return sc;
  }
  return null;
}
/** Grupy-rodzeństwo ligi `dolna` (inne podgrupy tej samej ligi nadrzędnej) — źródło awansów spoza symulowanej piramidy. */
export function rodzenstwo(gorna: string, dolna: string): string[] {
  { const r = rodzenstwoReformy(gorna, dolna); if (r) return r; }
  const g = drzewo().get(gorna);
  if (!g) return [];
  const wd = wojLigi(gorna);
  const lista = [...g.dzieci].filter((n) => n !== dolna && (!wd || (wojLigi(n) ?? wd).some((x) => wd.includes(x))) && zgodnyPodokreg(gorna, n));
  // liga niżej spoza danych (np. ogólna „3. Liga” w losowym regionie) sama zastępuje jedną z grup — o jedną siostrę mniej
  const ogolna = !/gr\.|grupa/i.test(dolna) && lista.length > 1 && lista.every((x) => /gr\./.test(x)); // ogólna liga zamiast jednej z grup
  return (g.dzieci.has(dolna) && !ogolna) || lista.length <= 1 ? lista : lista.slice(1);
}
/** Kluby z danych danej ligi (do „wirtualnych" awansów z grup spoza symulacji). */
export function klubyLigiZDanych(nazwaLigi: string) {
  { const r = klubyLigiReformy(nazwaLigi); if (r) return r; }
  for (const sc of SCIEZKI) for (const l of sc.ligi) if (l.nazwa === nazwaLigi) return l.kluby ?? [];
  return [];
}
/** Etykieta regionu do UI. */
export function opisRegionu(s: StanGry, k: Klub): string {
  const w = wojKlubu(k);
  return w ? `woj. ${w}` : "";
}

/** Podokręg (okręg) klubu — do etapu terytorialnego Pucharu Polski na szczeblu ZPN. Idziemy w dół drzewa lig
 *  (ta sama zasada co przy spadkach: grupa jego województwa i miejscowości), aż trafimy na grupę z podokręgiem w nazwie. */
const _podokr = new Map<string, string | null>();
export function podokregKlubu(k: Pick<Klub, "nazwa" | "miasto">, nazwaLigi: string): string | null {
  const klucz = `${k.nazwa}|${k.miasto}|${nazwaLigi}`;
  if (_podokr.has(klucz)) return _podokr.get(klucz)!;
  let cur: string | null = nazwaLigi; let wynik: string | null = null;
  for (let i = 0; i < 8 && cur; i++) { const p = podokregLigi(cur); if (p) { wynik = p; break; } cur = grupaSpadku(k, cur); }
  _podokr.set(klucz, wynik);
  return wynik;
}
