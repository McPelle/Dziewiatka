// Kadra sędziowska kolegium wojewódzkiego ZPN — GENEROWANA (III liga → klasa B), per kolegium/podokręg.
// Tworzona leniwie przy pierwszym użyciu (stare zapisy: bez migracji danych — kadra powstaje z ziarna kariery).
// Działa dla każdego województwa z rejestru engine/zpn.ts (także przyszłych): kolegia = DaneZpn.okregi.
//
// Liczebności (główni na kolegium) są modelem gry — realnie ZPN ma kilkaset sędziów; w grze trzymamy tylu,
// ilu potrzeba do sensownej rotacji obsad i rankingu awansów/spadków (kilkaset osób na województwo, mało danych w zapisie).
import { odswiezIndeks, zajetaWSwiecie, zajmijWSwiecie } from "../osobyGenerowane/indeks";
import { wolneImieWSwiecie } from "../osobyGenerowane/unikalnosc";
import { haszDna, zajeteDna } from "../dna";
import { Los } from "../generatorSwiata/los";
import { nowaOsoba } from "../generatorSwiata/osoby";
import { KS_PZPN } from "../../data/sedziowieKs";
import { zpnGracza, ZPN, type DaneZpn } from "../zpn";
import type { StanGry } from "../types";
import { KLASY, type KadraSedziow, type KlasaSedziego, type SedziaGen } from "./typy";
import { wstrzyknijRealnych, WERSJA_REALNYCH, realniZpnWczytani } from "./realniZpn";
import { limitWieku } from "./wiek";

/** Kolegium (podokręg) gracza z nazwy ścieżki: „Małopolska — Żabno / Tarnów” → „Tarnów” (pierwsza część pasująca do listy kolegiów). */
export function podokregGracza(s: StanGry, okregi: string[]): string | undefined {
  const r = (s as unknown as { sciezka?: string }).sciezka ?? ""; const i = r.indexOf(" — "); if (i < 0) return undefined;
  const czesci = r.slice(i + 3).replace(/\s+[IVX]+$/, "").split(/\s*[/,]\s*/).map((x) => x.replace(/\s+[IVX]+$/, "").trim());
  const norm = (x: string) => x.toLowerCase().replace(/\./g, "");
  for (const c of czesci) { const o = okregi.find((x) => norm(x) === norm(c) || norm(x).startsWith(norm(c)) || norm(c).startsWith(norm(x))); if (o) return o; }
  return undefined;
}

/** Klasy liczone per kolegium (podokręg): ranking, awanse/spadki i limity miejsc w obrębie kolegium. */
export const perOkreg = (k: KlasaSedziego) => k === "okregowa" || k === "A" || k === "B";
/** Docelowa liczba miejsc: III i IV liga — na całe województwo (rośnie z liczbą kolegiów); okręgówka/A/B — na kolegium
 *  (w dużych ZPN z wieloma kolegiami trochę mniej na kolegium, żeby zapis nie puchł). [główni, asystenci] */
function miejsca(zpn: DaneZpn, k: KlasaSedziego, okreg?: string): [number, number] {
  const n = Math.max(1, zpn.okregi.length);
  if (k === "3liga") return [6, 8];
  if (k === "4liga") return [10 + n, 10 + n];
  const skala = (x: number) => Math.max(3, Math.round(x * Math.min(1, 4 / n)));
  const pierwszy = okreg === undefined || okreg === zpn.okregi[0];
  if (k === "okregowa") return [skala(4) + (pierwszy ? 2 : 0), skala(3)];
  if (k === "A") return [skala(7), 0];
  return [skala(8), 0];
}
export const docelowo = (zpn: DaneZpn, k: KlasaSedziego, rola: "glowny" | "asystent", okreg?: string) => {
  const i = rola === "glowny" ? 0 : 1;
  if (!perOkreg(k) || okreg) return miejsca(zpn, k, okreg)[i];
  return (zpn.okregi.length ? zpn.okregi : [""]).reduce((a, o) => a + miejsca(zpn, k, o)[i], 0);
};
/** Wiek przy wejściu do klasy [min, max]. */
const WIEK: Record<KlasaSedziego, [number, number]> = { "3liga": [26, 39], "4liga": [24, 44], okregowa: [21, 46], A: [19, 48], B: [17, 45] };

const KLUCZ = "kadraSedziow";
type Z = { kadraSedziow?: KadraSedziow; trenerDna?: number; sciezka?: string };

/** Ziarno kariery (stałe dla zapisu). */
// Ziarno kadry: ścieżka świata — BEZ nazwiska trenera i BEZ klubu gracza (sesja 6, 23.12): ta sama kariera menedżera i zawodnika
// w tym samym świecie musi mieć tę samą kadrę sędziów (jeden organizm, 4 kariery 1:1). Zapisane kadry zachowują swoje ziarno.
function ziarnoKariery(s: StanGry): number {
  const z = s as unknown as Z & { trener?: string; trenerSeed?: string };
  return haszDna(`sedziowie:${z.sciezka ?? ""}`); // kadra sędziów świata — bez nazwiska trenera i bez klubu gracza (G6-74: w karierze zawodnika mojKlub to klub zawodnika — inna kadra w tym samym świecie); ziarno zapisywane raz — zapisy bez zmian
}

/** Kadra sędziowska świata gry (tworzona przy pierwszym użyciu; po zmianie województwa — nowa). */
export function kadraSedziow(s: StanGry): KadraSedziow {
  const z = s as unknown as Z;
  const zpn = zpnGracza(s);
  let k = z[KLUCZ];
  if (!k || k.wersja !== 1 || k.zpn !== zpn.kod) {
    k = { wersja: 1, zpn: zpn.kod, ziarno: ziarnoKariery(s), licznik: 0, osoby: {}, moje: [] };
    z[KLUCZ] = k;
    // prawdziwe listy kolegium najpierw (jeśli wczytane) — generator uzupełnia tylko braki do liczebności klas
    wstrzyknijRealnych(k, zpn.okregi, podokregGracza(s, zpn.okregi), s.sezon, zajeteDna(s));
    uzupelnijKadre(s, k, s.sezon, true);
  } else if (k.realni !== WERSJA_REALNYCH && realniZpnWczytani()) {
    // stary zapis albo dane wczytane po utworzeniu kadry — dopisz prawdziwych (generowani zostają, imiennicy ustępują)
    wstrzyknijRealnych(k, zpn.okregi, podokregGracza(s, zpn.okregi), s.sezon, zajeteDna(s));
  }
  return k;
}

export const aktywni = (k: KadraSedziow) => Object.values(k.osoby).filter((o) => o.koniec == null);
export const daneZpnKadry = (k: KadraSedziow): DaneZpn => ZPN[k.zpn] ?? Object.values(ZPN)[0];

/** Pełne nazwy zajęte (realni z list KS PZPN + kadra) — imię i nazwisko w obsadzie musi jednoznacznie wskazywać osobę. */
function zajete(k: KadraSedziow): Set<string> {
  const w = new Set<string>();
  for (const l of Object.values(KS_PZPN)) for (const r of Object.values(l)) for (const o of r) w.add(`${o.imie} ${o.nazwisko}`);
  for (const o of Object.values(k.osoby)) w.add(`${o.imie} ${o.nazwisko}`);
  return w;
}

/** Nowy sędzia (absolwent kursu albo — przy tworzeniu kadry — sędzia z dorobkiem). */
function nowySedzia(s: StanGry, k: KadraSedziow, klasa: KlasaSedziego, rola: "glowny" | "asystent", okreg: string, sezon: number, start: boolean, zaj: Set<string>, dnaZaj: Set<number>): SedziaGen {
  const zpn = daneZpnKadry(k);
  const nr = k.licznik++;
  const los = new Los(k.ziarno, "sedzia", nr);
  const lim = limitWieku({ klasa, rola }, k.zpn); // granica wieku kolegium (wiek.ts) — nowy sędzia zawsze poniżej
  const wMax = lim == null ? WIEK[klasa][1] : Math.min(WIEK[klasa][1], lim - 1), wMin = Math.min(WIEK[klasa][0], wMax);
  const wiek = start ? los.int(wMin, wMax) : klasa === "B" ? los.int(17, 26) + (los.szansa(0.15) ? los.int(5, 15) : 0) : los.int(wMin, wMax);
  const rokUr = sezon - wiek;
  const plec: "M" | "K" = los.szansa(klasa === "B" || klasa === "A" ? 0.07 : 0.04) ? "K" : "M";
  const miasto = okreg;
  let o = nowaOsoba(los, `sedzia:${k.zpn}:${nr}`, { rokUr, plec, woj: zpn.woj, miasto });
  // unikalne w kolegium i w całym świecie gry (osobyGenerowane/indeks — trenerzy, zawodnicy, ludzie świata…)
  for (let i = 0; i < 40 && (zaj.has(`${o.imie} ${o.nazwisko}`) || zajetaWSwiecie(s, o.imie, o.nazwisko)); i++) o = nowaOsoba(los, `sedzia:${k.zpn}:${nr}:${i}`, { rokUr, plec, woj: zpn.woj, miasto });
  if (zaj.has(`${o.imie} ${o.nazwisko}`) || zajetaWSwiecie(s, o.imie, o.nazwisko)) { const w = wolneImieWSwiecie(s, `sedzia:${k.zpn}:${nr}`, { imie: o.imie, nazwisko: o.nazwisko, plec }); if (w) o = { ...o, ...w }; } // pule wyczerpane
  zaj.add(`${o.imie} ${o.nazwisko}`); zajmijWSwiecie(s, o.imie, o.nazwisko);
  let dna = haszDna(`sedzia:${k.ziarno}:${k.zpn}:${nr}`);
  while (dnaZaj.has(dna)) dna = (dna + 0x9e3779b9) >>> 0;
  dnaZaj.add(dna);
  // staż: kurs sędziowski zwykle w wieku 16–25; w klasie od kilku sezonów (przy starcie kadry)
  const debiut = Math.min(sezon, rokUr + los.int(16, Math.max(17, Math.min(30, wiek))));
  const sg: SedziaGen = {
    id: `sg${k.zpn}${nr}`, imie: o.imie, nazwisko: o.nazwisko, dna, plec, rokUr, okreg, klasa, rola,
    odSezonu: start ? Math.max(debiut, sezon - los.int(0, 6)) : sezon, debiut,
  };
  k.osoby[sg.id] = sg;
  return sg;
}

/** Uzupełnia braki w każdej klasie (start kariery: pełna kadra z dorobkiem; po sezonie: absolwenci kursu do klasy B
 *  i awanse wewnętrzne — braki w wyższych klasach łata kolegium, przesuwając najlepszych z klasy niżej). */
export function uzupelnijKadre(s: StanGry, k: KadraSedziow, sezon: number, start: boolean): number {
  odswiezIndeks(s); // unikalność w świecie: indeks z bieżącego stanu (determinizm — ta sama kariera, ta sama kadra)
  const zpn = daneZpnKadry(k);
  const okregi = zpn.okregi.length ? zpn.okregi : [zpn.mian];
  const zaj = zajete(k); const dnaZaj = zajeteDna(s); for (const o of Object.values(k.osoby)) dnaZaj.add(o.dna); // unikalne w całym świecie gry
  let nowi = 0;
  for (const klasa of KLASY) for (const rola of ["glowny", "asystent"] as const) {
    const per = perOkreg(klasa);
    for (const okreg of per ? okregi : [undefined]) {
      const ileCel = docelowo(zpn, klasa, rola, okreg); if (!ileCel) continue;
      // prawdziwi z list bez podanego kolegium (okreg "") obsługują cały ZPN — liczą się proporcjonalnie do każdego kolegium
      const bezOkr = okreg ? aktywni(k).filter((o) => o.klasa === klasa && o.rola === rola && o.okreg === "").length : 0;
      const obecni = aktywni(k).filter((o) => o.klasa === klasa && o.rola === rola && (!okreg || o.okreg === okreg)).length + Math.floor(bezOkr / okregi.length);
      for (let j = obecni; j < ileCel; j++) {
        // poza startem: klasa B — absolwenci kursu; wyżej — najlepszy kandydat z klasy niżej (z tego samego kolegium)
        if (!start && klasa !== "B") {
          const nizej = KLASY[KLASY.indexOf(klasa) + 1];
          const kand = aktywni(k).filter((o) => o.real == null && o.klasa === nizej && (o.rola === rola || rola === "asystent") && (!okreg || o.okreg === okreg) && o.odSezonu <= sezon - 1)
            .sort((a, b) => sredniaHist(b) - sredniaHist(a))[0];
          if (kand) { kand.klasa = klasa; kand.rola = rola; kand.odSezonu = sezon; continue; }
        }
        // kolegium nowej osoby: wskazane albo to, w którym klasa ma najmniej ludzi
        const okr = okreg ?? [...okregi].sort((a, b) => aktywni(k).filter((o) => o.klasa === klasa && o.okreg === a).length - aktywni(k).filter((o) => o.klasa === klasa && o.okreg === b).length)[0];
        nowySedzia(s, k, klasa, rola, okr, sezon, start, zaj, dnaZaj); nowi++;
      }
    }
  }
  return nowi;
}

export const sredniaHist = (o: SedziaGen) => { const h = o.hist?.[o.hist.length - 1]; return h ? h.sr : 8.2; };
/** Trend formy z ostatniego sezonu (dobrze oceniany łapie pewność siebie). */
export const trendSedziego = (o?: SedziaGen) => o ? Math.max(-0.3, Math.min(0.3, (sredniaHist(o) - 8.2) * 0.6)) : 0;
export const wiekSedziego = (o: SedziaGen, sezon: number) => sezon - o.rokUr;

/** Szukaj sędziego kadry po „Imię Nazwisko” (nazwy w kadrze są unikalne). */
export function sedziaPoNazwie(s: StanGry, pelne: string): SedziaGen | undefined {
  const k = kadraSedziow(s);
  for (const o of Object.values(k.osoby)) if (`${o.imie} ${o.nazwisko}` === pelne) return o;
  return undefined;
}

/** Etykieta kolegium: „KS WMZPN — Elbląg”. */
export const kolegium = (k: KadraSedziow, o: SedziaGen) => o.okreg ? `KS ${daneZpnKadry(k).skrot} — ${o.okreg}` : `KS ${daneZpnKadry(k).skrot}`;
