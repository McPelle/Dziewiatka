// Archiwum sezonów: PRAWDZIWE tabele końcowe ostatnich sezonów (IV liga → najniższa klasa w 16 województwach oraz
// Ekstraklasa, I, II i III liga) i zdobywcy Pucharu Polski na szczeblu ZPN — źródło: 90minut.pl (publiczne tabele),
// pobierane i dopasowywane do klubów gry przez scripts/archiwum/pobierz.py (raport pokrycia: scripts/archiwum/dane/raport.txt).
// Bez importów modułów silnika (bezpieczne dla cykli). Dane spakowane w pliki per województwo i dekodowane leniwie —
// dopiero przy pierwszym pytaniu o historię klubu.
//
// Zasada prawdy: niczego tu nie dopowiadamy. Brak klubu w archiwum = brak danych (nie „brak gry w lidze”).
import { LATA_ARCHIWUM, PLIKI_ARCHIWUM } from "./pliki";

export { LATA_ARCHIWUM };
export const ZRODLO_ARCHIWUM = "90minut.pl";

/** Wynik sezonu: A — awans, S — spadek, U — utrzymanie (z szczebla w sezonie następnym), "" — nieznany,
 *  "?" — ostatni sezon archiwum (rozstrzyga szczebel klubu na starcie gry). */
export type WynikArchiwum = "A" | "S" | "U" | "" | "?";

export interface WierszArchiwum {
  miejsce: number; nazwa: string; id90: number; m?: number; pkt?: number; bz?: number; bs?: number;
  strefa?: "awans" | "baraż"; wynik: WynikArchiwum; klubGry?: string;
}
export interface GrupaArchiwum {
  woj: string; rok: number; poziom: number; kod: string; liga: string; grupa: string; id90: number; wiersze: WierszArchiwum[];
}
export interface SezonArchiwum {
  rok: number; poziom: number; liga: string; nazwaPelna: string; miejsce: number; druzyn: number; m?: number; pkt?: number;
  bz?: number; bs?: number; strefa?: "awans" | "baraż"; wynik: WynikArchiwum; nazwaWTabeli: string; grupa: GrupaArchiwum;
}
export interface PucharArchiwum { woj: string; rok: number; zwyciezca: string; finalista: string; wynik: string; id90: number }

interface PlikSurowy { woj: string; k: string; g: (string | number)[][]; m: Record<string, number[]>; p: (string | number)[][] }
interface Zdekodowany { grupy: GrupaArchiwum[]; puchary: PucharArchiwum[]; klucze: string[]; mapa: Map<string, string[]> }

let _dane: Zdekodowany | null = null;
const _poKluczu = new Map<string, SezonArchiwum[]>();

/** Klucz drużyny między sezonami i plikami: id klubu 90minut, a bez id — nazwa w województwie. */
const kluczDruzyny = (woj: string, id90: number, nazwa: string) => (id90 ? `id${id90}` : `n:${woj}:${nazwa}`);

function dekoduj(): Zdekodowany {
  if (_dane) return _dane;
  const grupy: GrupaArchiwum[] = [], puchary: PucharArchiwum[] = [];
  const mapa = new Map<string, string[]>(); // "woj|nazwa gry" → klucze drużyn
  const nazwaGry = new Map<string, string>(); // klucz drużyny → nazwa klubu gry
  for (const p of PLIKI_ARCHIWUM as PlikSurowy[]) {
    const sl = p.k.split("|").map((x) => { const i = x.indexOf(":"); return { id: +x.slice(0, i), nazwa: x.slice(i + 1) }; });
    for (const [n, ixy] of Object.entries(p.m)) {
      const kl = p.woj === "centralne" ? n : `${p.woj}|${n}`;
      const kd = ixy.map((i) => kluczDruzyny(p.woj, sl[i].id, sl[i].nazwa));
      mapa.set(kl, [...(mapa.get(kl) ?? []), ...kd]);
      for (const k of kd) nazwaGry.set(k, kl.slice(kl.indexOf("|") + 1));
    }
    for (const g of p.g) {
      const [rok, poziom, kod, liga, grupa, id90, w] = g as [number, number, string, string, string, number, string];
      const wiersze: WierszArchiwum[] = (w ? w.split(";") : []).map((r, i) => {
        const [ix, m, pkt, bz, bs, f] = r.split(".");
        const kl = sl[parseInt(ix, 16)];
        const num = (x: string) => (x === "" || x == null ? undefined : +x);
        const wyn = (f ?? "").replace(/[ab]/g, "") as WynikArchiwum;
        return { miejsce: i + 1, nazwa: kl.nazwa, id90: kl.id, m: num(m), pkt: num(pkt), bz: num(bz), bs: num(bs),
          strefa: f?.includes("a") ? "awans" : f?.includes("b") ? "baraż" : undefined, wynik: wyn,
          klubGry: nazwaGry.get(kluczDruzyny(p.woj, kl.id, kl.nazwa)) };
      });
      grupy.push({ woj: p.woj, rok, poziom, kod, liga, grupa, id90, wiersze });
    }
    for (const [rok, zw, fi, wy, id90] of p.p as [number, string, string, string, number][]) puchary.push({ woj: p.woj, rok, zwyciezca: zw, finalista: fi, wynik: wy, id90 });
  }
  _dane = { grupy, puchary, klucze: [], mapa };
  return _dane;
}

// ——— Klucz nazw (te same reguły co weryfikator scripts/spojnosc: kluczDuplikatu) — dopasowanie zapasowe ———
const SKROTY = new Set("ks lks gks mks luks gts lzs tks ts kp sks zks mlks glks gzs rks wks mgks mgts kkp ksp ss ogs gss fc sp ztw lts ms mzks pks tmp ksz aks bks cks oks skp klub sportowy pilkarski stowarzyszenie sa s-a".split(" "));
const REZ: Record<string, string> = { "2": "ii", "3": "iii" };
const bezOgonkow = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L");
/** Klucz nazwy: bez ogonków, form prawnych, lat i nawiasów; słowa posortowane (rezerwy „II” w dowolnym miejscu). */
export function kluczNazwy(n: string): string {
  return bezOgonkow(n.replace(/\(.*?\)/g, " ")).toLowerCase().split(/[^a-z0-9]+/)
    .filter((w) => w && !SKROTY.has(w) && !/^(18|19|20)\d\d$/.test(w)).map((w) => REZ[w] ?? w).sort().join(" ");
}

/** Klucze drużyn archiwum dla klubu gry: dopasowanie ze skryptu, a gdy go brak — jednoznaczna zgodność klucza nazwy
 *  w tym samym województwie (działa też dla województw dodanych do gry później). */
function kluczeKlubu(nazwa: string, woj?: string): string[] {
  const d = dekoduj();
  const z = (woj && d.mapa.get(`${woj}|${nazwa}`)) || [...d.mapa.entries()].find(([k]) => k.endsWith(`|${nazwa}`) && !woj)?.[1];
  if (z?.length) return z;
  if (!woj) return [];
  const kn = kluczNazwy(nazwa);
  if (!kn) return [];
  const traf = new Set<string>();
  for (const g of d.grupy) if (g.woj === woj) for (const w of g.wiersze) if (kluczNazwy(w.nazwa) === kn) traf.add(kluczDruzyny(g.woj, w.id90, w.nazwa));
  return traf.size === 1 ? [...traf] : [];
}

const sezStr = (r: number) => `${r}/${String((r + 1) % 100).padStart(2, "0")}`;
/** Nazwa ligi do wyświetlenia (bez sponsorów): „Klasa okręgowa 2023/24 (Łódź)”. */
export const nazwaGrupyArchiwum = (g: Pick<GrupaArchiwum, "liga" | "grupa" | "rok">) => `${g.liga} ${sezStr(g.rok)}${g.grupa ? ` (${g.grupa.replace(/\s*\((.+)\)$/, " – $1")})` : ""}`;

/** Prawdziwe sezony klubu z archiwum (najnowsze pierwsze; jeden wpis na sezon — tabela z największą liczbą meczów). */
export function archiwumKlubu(nazwa: string, woj?: string): SezonArchiwum[] {
  const kl = `${woj ?? ""}|${nazwa}`;
  const z = _poKluczu.get(kl);
  if (z) return z;
  const d = dekoduj();
  const klucze = new Set(kluczeKlubu(nazwa, woj));
  const poRoku = new Map<number, SezonArchiwum>();
  if (klucze.size) for (const g of d.grupy) for (const w of g.wiersze) {
    if (!klucze.has(kluczDruzyny(g.woj, w.id90, w.nazwa))) continue;
    const st = poRoku.get(g.rok);
    if (st && (st.m ?? 0) >= (w.m ?? 0)) continue;
    poRoku.set(g.rok, { rok: g.rok, poziom: g.poziom, liga: g.liga, nazwaPelna: nazwaGrupyArchiwum(g), miejsce: w.miejsce, druzyn: g.wiersze.length,
      m: w.m, pkt: w.pkt, bz: w.bz, bs: w.bs, strefa: w.strefa, wynik: w.wynik, nazwaWTabeli: w.nazwa, grupa: g });
  }
  const out = [...poRoku.values()].sort((a, b) => b.rok - a.rok);
  _poKluczu.set(kl, out);
  return out;
}

/** Puchary Polski na szczeblu ZPN zdobyte przez klub (archiwum). */
export function pucharyKlubu(nazwa: string, woj?: string): PucharArchiwum[] {
  const d = dekoduj();
  const kn = kluczNazwy(nazwa);
  const tabelowe = new Set(archiwumKlubu(nazwa, woj).map((x) => kluczNazwy(x.nazwaWTabeli)));
  return d.puchary.filter((p) => (!woj || p.woj === woj) && (kluczNazwy(p.zwyciezca) === kn || tabelowe.has(kluczNazwy(p.zwyciezca))));
}

/** Wszystkie zdobywcy Pucharu Polski ZPN w województwie (archiwum). */
export function pucharyWojewodztwa(woj: string): PucharArchiwum[] { return dekoduj().puchary.filter((p) => p.woj === woj).sort((a, b) => b.rok - a.rok); }

/** Grupy (tabele końcowe) województwa w sezonie; woj „centralne” = Ekstraklasa–III liga. */
export function tabeleArchiwum(woj: string, rok?: number): GrupaArchiwum[] { return dekoduj().grupy.filter((g) => g.woj === woj && (rok == null || g.rok === rok)); }

/** Pokrycie: województwo → sezon → liczba grup i drużyn. */
export function pokrycieArchiwum(): Record<string, Record<number, { grupy: number; druzyny: number }>> {
  const o: Record<string, Record<number, { grupy: number; druzyny: number }>> = {};
  for (const g of dekoduj().grupy) {
    const x = ((o[g.woj] ??= {})[g.rok] ??= { grupy: 0, druzyny: 0 });
    x.grupy++; x.druzyny += g.wiersze.length;
  }
  return o;
}

/** Czy archiwum ma tabele z danego województwa i sezonu (do decyzji „fikcja tylko tam, gdzie brak danych”). */
export function archiwumObejmuje(woj: string | undefined, rok: number): boolean {
  return !!woj && dekoduj().grupy.some((g) => g.woj === woj && g.rok === rok);
}
