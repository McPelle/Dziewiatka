// Wirtualne roczniki akademii: każdy klub ma w każdej kategorii (od skrzatów do trampkarzy) grupę chłopców, którzy
// NIE istnieją jeszcze w zapisie jako zawodnicy — są w pełni wyznaczeni ziarnem (klub + rocznik + numer). Gdy rocznik
// dorasta do wieku naboru (14–18 lat), kolejni chłopcy „materializują się” jako zawodnicy akademii z tym samym imieniem,
// nazwiskiem, miejscowością, szkółką i profilem — kariera od orlika do seniora jest więc ciągła, a zapis prawie nic nie waży
// (tylko licznik materializacji klubu gracza).
import { haszDna, losDna } from "../dna";
import { KADRA } from "../swiat";
import type { Klub, Pozycja, StanGry } from "../types";
import { gauss01, imieRocznika, miejscowoscBlisko, indeksTalentow, losT, losujKanal, nazwiskoRegionu, pierwszaSzkolka, rozmiarMiejscowosci, wojewodztwoKlubu, type R } from "./pochodzenie";
import type { DzieckoRocznika, ProfilRozwoju, StanTalentow } from "./typy";
import { uRocznika } from "./kategorie";
import { czyRealnaOsoba } from "../osobyGenerowane/realne";
import { podpisKlubow } from "../podpisKlubow";

/** Poziom akademii 1–5 (lokalnie — bez importu z sezon.ts). */
export function poziomAkad(k: Klub): number { return k.akademia ?? Math.max(1, Math.min(5, Math.round(k.renoma * 5) || 1)); }

/** Liczba chłopców w roczniku (w najmłodszych kategoriach; potem część odpada). */
export function licznoscRocznika(k: Klub): number {
  const aN = poziomAkad(k) / 5;
  const szczebel = Math.max(0, 8 - k.poziom) * 1.3; // większy klub = więcej chętnych
  return Math.max(7, Math.min(30, Math.round(7 + aN * 11 + szczebel)));
}
/** Ilu z rocznika jeszcze trenuje w danej kategorii (odpływ dzieci z wiekiem — szkoła, inne sporty, inne kluby). */
export function zostaloWRoczniku(k: Klub, u: number): number {
  const n = licznoscRocznika(k);
  const ret = u <= 10 ? 1 : u <= 12 ? 0.92 : u <= 13 ? 0.85 : u <= 15 ? 0.72 : u <= 17 ? 0.58 : 0.45;
  return Math.max(3, Math.round(n * ret));
}

export function profilZLosu(r: R): ProfilRozwoju { const x = r(); return x < 0.22 ? "w" : x < 0.44 ? "p" : "n"; }
export function pozycjaZLosu(r: R): Pozycja { return KADRA[Math.floor(r() * KADRA.length) % KADRA.length]; }

/** Szansa na „perełkę” w pojedynczym losowaniu (rzadko; lepsza akademia — trochę częściej). */
export function szansaPerelki(k: Klub | undefined): number { const aN = k ? poziomAkad(k) / 5 : 0.4; return 0.005 + aN * 0.008; }

const _cache = new WeakMap<object, Map<string, DzieckoRocznika[]>>();
/** Cały wirtualny rocznik klubu (deterministycznie; z pamięcią podręczną na stan gry). */
export function rocznikKlubu(s: StanGry, k: Klub, rocznik: number): DzieckoRocznika[] {
  let mapa = _cache.get(s); if (!mapa) { mapa = new Map(); _cache.set(s, mapa); }
  // sesja 2: klucz ze wszystkich wejść — nazwa i miasto (ziarno), szczebel i akademia (perełki) i podpis klubów (indeks miejscowości);
  // dawniej rocznik policzony wcześniej w sezonie zostawał w pamięci po zmianach w świecie, a po wczytaniu liczył się od nowa
  const klucz = `${k.id}|${k.nazwa}|${k.miasto}|${k.poziom}|${poziomAkad(k)}|${rocznik}|${licznoscRocznika(k)}|${s.sezon}|${podpisKlubow(s.kluby)}`;
  const juz = mapa.get(klucz); if (juz) return juz;
  const ziarno = haszDna(`rocznik|${k.nazwa}|${k.miasto}|${rocznik}`); // z nazwy i miasta — ten sam klub w każdej grze, różne kluby różnie
  const n = licznoscRocznika(k);
  const ix = indeksTalentow(s);
  const woj = wojewodztwoKlubu(k);
  const out: DzieckoRocznika[] = [];
  for (let i = 0; i < n; i++) {
    // każda cecha z osobnego strumienia losowego — zmiana jednej (np. liczności rocznika) nie przestawia pozostałych
    const x = haszDna(`${ziarno}|${i}`);
    const r = (c: string) => losT(x, c);
    const imie = imieRocznika(rocznik, r("imie"));
    const m = miejscowoscBlisko(ix, k, 8, r("dom"), 30); // dzieci z gminy i okolicy (~20 km)
    const nazwisko = nazwiskoRegionu(s.sciezka, m?.woj ?? woj, r("nazw"));
    const poz = pozycjaZLosu(r("poz"));
    const rw = profilZLosu(r("rozw"));
    const kanal = losujKanal(rozmiarMiejscowosci(ix, m), r("kanal"), "dziecko");
    const sz = pierwszaSzkolka(s, m, kanal, r("szkolka"));
    const iskra = gauss01(r("iskra"));
    const pr = r("perla")() < szansaPerelki(k);
    out.push({ i, x, imie, nazwisko, poz, rw, k: kanal, m: m?.nazwa ?? k.miasto, sz, iskra: pr ? Math.max(iskra, 0.9) : iskra, pr });
  }
  // dwóch identycznych imion i nazwisk w jednym roczniku — zmień imię (jak w kadrach seniorów)
  const zaj = new Set<string>();
  // i nikt z rocznika nie jest imiennikiem prawdziwej osoby z danych gry (junior z akademii dziedziczyłby jej cechy twarzy)
  for (const d of out) { let p = 0; while ((zaj.has(`${d.imie} ${d.nazwisko}`) || czyRealnaOsoba(d.imie, d.nazwisko)) && p++ < 16) d.imie = imieRocznika(rocznik, losT(d.x, `imie${p}`)); zaj.add(`${d.imie} ${d.nazwisko}`); }
  mapa.set(klucz, out);
  return out;
}

/** Kolejność, w jakiej chłopcy z rocznika trafiają do świata gry (deterministyczna permutacja — nie „od najlepszego”). */
function kolejnosc(k: Klub, rocznik: number, n: number): number[] {
  // permutacja stałej długości (30) przefiltrowana do liczności — rozbudowa akademii dokłada chłopców, nie przestawia kolejki
  const r = losDna(haszDna(`kolejnosc|${k.nazwa}|${k.miasto}|${rocznik}`));
  const t = Array.from({ length: 30 }, (_, i) => i);
  for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
  return t.filter((i) => i < n);
}

const stanT = (s: StanGry): StanTalentow => (s.talenty ??= { w: {} });

/** Kolejka materializacji z zapisanymi zamianami (wybór pod pozycję) — ta sama w każdym wywołaniu. */
function kolejka(s: StanGry, k: Klub, rocznik: number, n: number): { ord: number[]; ile: number; klucz: string } {
  const t = s.talenty?.w ?? {};
  const klucz = `${k.id}|${rocznik}`;
  const ile = t[klucz] ?? 0;
  const ord = kolejnosc(k, rocznik, n);
  for (let j = 0; j < ile; j++) { const z = t[`${klucz}|z${j}`]; if (z != null && z < ord.length) [ord[j], ord[z]] = [ord[z], ord[j]]; }
  return { ord, ile, klucz };
}

/**
 * Pobiera kolejnego chłopca z wirtualnego rocznika do materializacji (preferuje zadaną pozycję). Zwraca undefined, gdy
 * rocznik jest wyczerpany. Licznik i ewentualna zamiana kolejności są zapisywane w `s.talenty.w` (stare wpisy sprzątane).
 */
export function pobierzZRocznika(s: StanGry, k: Klub, rocznik: number, poz?: Pozycja): DzieckoRocznika | undefined {
  const t = stanT(s);
  const rok = rocznikKlubu(s, k, rocznik);
  const { ord, ile, klucz } = kolejka(s, k, rocznik, rok.length);
  if (ile >= ord.length) return undefined;
  let idx = ile;
  if (poz) for (let j = ile; j < Math.min(ord.length, ile + 6); j++) if (rok[ord[j]].poz === poz) { idx = j; break; }
  const d = rok[ord[idx]];
  t.w[klucz] = ile + 1;
  if (idx !== ile) t.w[`${klucz}|z${ile}`] = idx;
  for (const kk of Object.keys(t.w)) { const rr = Number(kk.split("|")[1]); if (Number.isFinite(rr) && uRocznika(s.sezon, rr) > 21) delete t.w[kk]; }
  return d;
}

/** Indeksy chłopców z rocznika, którzy już trafili do świata gry (dla UI). */
export function zuzyciZRocznika(s: StanGry, k: Klub, rocznik: number): Set<number> {
  const rok = rocznikKlubu(s, k, rocznik);
  const { ord, ile } = kolejka(s, k, rocznik, rok.length);
  return new Set(ord.slice(0, ile));
}

/** „Widoczność” chłopca w danym wieku: wcześnie dojrzali błyszczą w orlikach, późni — dopiero u juniorów. */
export function widocznosc(d: DzieckoRocznika, u: number): number {
  const fiz = d.rw === "w" ? (u <= 13 ? 0.18 : u <= 15 ? 0.08 : -0.05) : d.rw === "p" ? (u <= 13 ? -0.15 : u <= 15 ? -0.06 : 0.06) : 0;
  return d.iskra + fiz + (d.pr ? 0.1 : 0);
}
