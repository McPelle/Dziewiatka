// Sesja 3 (2.1.19) — rejestr rozgrywek hali i plaży w tle (wersja STRESZCZONA): każda rozgrywka = wpis katalogu (organ, nazwa, dyscyplina,
// tag losu, etapy, drużyny). Dzień gry (`swiatDnia`, wołane z futsalPlazaDnia) tworzy edycje, rozgrywa etapy (turniej.ts), ujawnia wyniki
// w raporcie dnia osób, których drużyna (klub, sekcja, reprezentacja) gra, i wpisuje miejsca do gabloty. Ten sam kod w 4 karierach.
// Źródła i model każdej rozgrywki — README („Rozgrywki w tle — sesja 3”), nie w UI.
import type { StanGry, Zawodnik } from "../types";
import { dataB, dzienB, isoB, logB, osobaB, pelne } from "../smaczkiB/stan";
import { odm } from "../losuj";
import { losFP } from "./stan";
import { tekstFP } from "./rozmowy";
import { aktualizujRanking } from "./ranking";
import { artykulFP } from "./prasa";
import { dodajDni, odczytSwiata, postepT, rozgrywkiSwiata, wygranyT, wynikT, type DefEtapu, type DruzynaT, type EdycjaT, type EtapT } from "./turniej";
import type { Dyscyplina, OsobaFP } from "./typy";

export type RodzajT = "zimowe" | "kobiety" | "mlodziez" | "klubowe" | "reprezentacje";
export interface KatalogT {
  kod: string; dysc: Dyscyplina; rodzaj: RodzajT; tag: string; ikona: string; organ: string;
  nazwa: (sezon: number) => string;
  /** Edycje istniejące w dniu `dzis` (sezon → data utworzenia). */
  edycje: (dzis: string) => { sezon: number; od: string }[];
  druzyny: (s: StanGry, sezon: number, osoby: OsobyT) => DruzynaT[];
  etapy: (sezon: number, E: EdycjaT) => DefEtapu[];
  /** Drużyna osoby w edycji (indeks) — klub, sekcja albo reprezentacja (powołanie). */
  osoba?: (s: StanGry, z: Zawodnik, o: OsobaFP, E: EdycjaT) => number | undefined;
  /** Gra osoby w reprezentacji (wpis do kadr — H39) zamiast meczu w klubie. */
  kadra?: string;
  /** H24: mecze liczone do rankingu reprezentacji (seniorzy) — „tow” = towarzyski. */
  ranking?: "tak" | "tow";
}
export type OsobyT = { z: Zawodnik; o: OsobaFP }[];
const KATALOG: KatalogT[] = [];
export const katalogSwiata = (): readonly KatalogT[] => KATALOG;
export function zarejestruj(k: KatalogT) { if (!KATALOG.some((x) => x.kod === k.kod)) KATALOG.push(k); }

const sezTxt = (d: Dyscyplina, R: number, futsalSezon = true) => (d === "futsal" && futsalSezon ? `${R}/${String(R + 1).slice(2)}` : String(R));
export { sezTxt as sezonTxtT };

function wpisy(s: StanGry, K: KatalogT, E: EdycjaT, nowe: EtapT[], osoby: OsobyT, defs: DefEtapu[]) {
  for (const { z, o } of osoby) {
    const my = E.osoby[z.id]; if (my === undefined) continue; const druzyna = E.druzyny[my].nazwa;
    for (const et of nowe) {
      const d = defs.find((x) => x.kod === et.kod)!; const ms = et.mecze.filter((m) => m.a === my || m.b === my); if (!ms.length) continue;
      for (const m of ms) {
        const rywal = E.druzyny[m.a === my ? m.b : m.a].nazwa;
        if (K.kadra) {
          const r = losFP(s, E.tag, E.key, "kadraOsoby", z.id, m.data, m.a, m.b); const zagral = r.szansa(0.8); const nasze = m.a === my ? m.ga : m.gb;
          let gole = 0; if (zagral) for (let i = 0; i < nasze; i++) if (r.szansa(K.dysc === "plaza" ? 0.22 : 0.16)) gole++;
          o.kadry.unshift({ d: dzienB(s), data: m.data, kadra: K.kadra, dysc: K.dysc, rywal, wynik: wynikT(m, my), gole, zagral, turniej: E.nazwa } as OsobaFP["kadry"][number]);
          if (o.kadry.length > 30) o.kadry.length = 30;
          if (gole >= 2) artykulFP(s, z, o, `swk|${E.key}|${m.data}`, `${pelne(z)} z dubletem dla Polski`, `${E.nazwa}, ${m.etap}: Polska — ${rywal} ${wynikT(m, my)}.`); // H45
          logB(s, osobaB(s, z.id), 31, "🇵🇱", tekstFP(s, "kadra_turniej", `swk|${z.id}|${E.key}|${m.data}|${m.a}|${m.b}`, { imie: pelne(z), rozgrywki: E.nazwa, etap: m.etap, rywal, wynik: wynikT(m, my), gole_t: !zagral ? "na ławce" : gole ? odm(gole, "gol", "gole", "goli") : "bez gola" }), 2);
        } else logB(s, osobaB(s, z.id), 31, K.ikona, tekstFP(s, "swiat_mecz", `swm|${z.id}|${E.key}|${m.data}|${m.a}|${m.b}`, { imie: pelne(z), rozgrywki: E.nazwa, etap: m.etap, druzyna, rywal, wynik: wynikT(m, my) }), 1);
      }
      const dalej = et.awans.includes(my) && defs.indexOf(d) < defs.length - 1;
      if (defs.indexOf(d) < defs.length - 1) logB(s, osobaB(s, z.id), 31, dalej ? "➡️" : "📕", tekstFP(s, dalej ? "swiat_awans" : "swiat_odpada", `swa|${z.id}|${E.key}|${et.kod}`, { imie: pelne(z), rozgrywki: E.nazwa, etap: d.nazwa, druzyna }), 2);
    }
    if (E.koniec && E.klasyfikacja && nowe.length) {
      const grala = E.etapy.some((et) => et.mecze.some((m) => m.a === my || m.b === my)); if (!grala) continue;
      const miejsce = E.klasyfikacja.indexOf(my) + 1;
      o.turnieje.unshift({ d: dzienB(s), nazwa: E.nazwa, miejsce, dysc: K.dysc }); if (o.turnieje.length > 20) o.turnieje.length = 20;
      logB(s, osobaB(s, z.id), 31, miejsce === 1 ? "🏆" : miejsce <= 3 ? "🏅" : "📊", tekstFP(s, miejsce === 1 ? "swiat_tytul" : "swiat_koniec", `swt|${z.id}|${E.key}`, { imie: pelne(z), rozgrywki: E.nazwa, druzyna, miejsce }), miejsce <= 3 ? 3 : 2);
      if (miejsce <= 3) artykulFP(s, z, o, `swt|${E.key}`, miejsce === 1 ? `${druzyna} najlepsza: ${E.nazwa}` : `Medal dla drużyny ${druzyna}`, `${E.nazwa} — ${miejsce}. miejsce.`); // H45
    }
  }
}

/** Dzień gry: nowe edycje, etapy z datą ≤ dziś, wpisy osób; edycje starsze niż 2 lata — usuwane (zapis gry). */
export function swiatDnia(s: StanGry, osoby: OsobyT): void {
  const dzis = isoB(dataB(s)); const W = rozgrywkiSwiata(s);
  for (const K of KATALOG) {
    for (const { sezon, od } of K.edycje(dzis)) {
      if (dzis < od) continue;
      const key = `${K.kod}|${sezon}`;
      let E = W[key];
      if (!E) { E = { key, kod: K.kod, nazwa: K.nazwa(sezon), dysc: K.dysc, sezon, tag: K.tag, druzyny: K.druzyny(s, sezon, osoby), etapy: [], osoby: {} }; W[key] = E; }
      if (E.koniec) continue;
      if (K.osoba) for (const { z, o } of osoby) {
        if (K.kadra) { const i = K.osoba(s, z, o, E); if (i !== undefined && i >= 0) E.osoby[z.id] = i; else delete E.osoby[z.id]; continue; } // reprezentacja: powołanie na bieżąco
        if (E.osoby[z.id] !== undefined || E.etapy.length) continue; const i = K.osoba(s, z, o, E); if (i !== undefined && i >= 0) E.osoby[z.id] = i; }
      const defs = K.etapy(sezon, E); const nowe = postepT(s, E, defs, dzis);
      if (nowe.length) { wpisy(s, K, E, nowe, osoby, defs); if (K.ranking) aktualizujRanking(s, E, nowe, K.ranking === "tow"); }
    }
  }
  const rok = dataB(s).getFullYear();
  for (const [k, E] of Object.entries(W)) if (E.sezon < rok - 3) delete W[k];
}

/** Edycja rozgrywki (test, widok): tworzy i rozgrywa do dnia `dzis` niezależnie od dnia gry. */
export function edycjaSwiata(s: StanGry, kod: string, sezon: number, dzis: string, osoby: OsobyT = []): EdycjaT | undefined {
  const K = KATALOG.find((x) => x.kod === kod); if (!K) return undefined;
  const W = rozgrywkiSwiata(s); const key = `${kod}|${sezon}`;
  const E = (W[key] ??= { key, kod, nazwa: K.nazwa(sezon), dysc: K.dysc, sezon, tag: K.tag, druzyny: K.druzyny(s, sezon, osoby), etapy: [], osoby: {} });
  if (K.osoba) for (const { z, o } of osoby) { if (K.kadra || (E.osoby[z.id] === undefined && !E.etapy.length)) { const i = K.osoba(s, z, o, E); if (i !== undefined && i >= 0) E.osoby[z.id] = i; else if (K.kadra) delete E.osoby[z.id]; } }
  const defs = K.etapy(sezon, E); const nowe = postepT(s, E, defs, dzis); if (nowe.length) { wpisy(s, K, E, nowe, osoby, defs); if (K.ranking) aktualizujRanking(s, E, nowe, K.ranking === "tow"); }
  return E;
}

/** Widok (zakładka „Hala i plaża” → „Świat”): najnowsza edycja każdej rozgrywki — etap, drużyna osoby, Polska, podium, ścieżka. */
export function widokSwiata(s: StanGry, zid: string) {
  const W = odczytSwiata(s) ?? {};
  return KATALOG.map((K) => {
    const E = Object.values(W).filter((x) => x.kod === K.kod).sort((a, b) => b.sezon - a.sezon)[0]; if (!E) return undefined;
    const defs = K.etapy(E.sezon, E); const nast = defs.find((d) => !E.etapy.some((x) => x.kod === d.kod));
    const my = E.osoby[zid] ?? (K.rodzaj === "reprezentacje" ? E.druzyny.findIndex((d) => d.polska) : -1);
    const sciezka = my >= 0 ? E.etapy.flatMap((et) => et.mecze.filter((m) => m.a === my || m.b === my).map((m) => ({ etap: m.etap, rywal: E.druzyny[m.a === my ? m.b : m.a].nazwa, wynik: wynikT(m, my), data: m.data }))) : [];
    const ost = E.etapy[E.etapy.length - 1];
    const tabele = ost?.tabele && !E.koniec ? ost.tabele.map((t, gi) => ({ nazwa: `Grupa ${String.fromCharCode(65 + gi)}`, wiersze: t.map((w, i) => ({ poz: i + 1, nazwa: E.druzyny[w.i].nazwa, pkt: w.pkt, moja: w.i === my })) })) : [];
    const tabelaLigi = E.etapy.length === 1 && defs.length === 1 && ost?.tabele?.length === 1 ? ost.tabele[0].map((w, i) => ({ poz: i + 1, nazwa: E.druzyny[w.i].nazwa, pkt: w.pkt, m: w.m, bz: w.bz, bs: w.bs, moja: w.i === my })) : undefined;
    return {
      sezon: E.sezon, kod: K.kod, rodzaj: K.rodzaj, dysc: K.dysc, ikona: K.ikona, nazwa: E.nazwa, organ: K.organ, druzyn: E.druzyny.length,
      etap: E.koniec ? "zakończone" : nast ? `${nast.nazwa} · ${nast.data}` : "",
      druzyna: my >= 0 ? E.druzyny[my].nazwa : undefined,
      miejsce: my >= 0 && E.klasyfikacja ? E.klasyfikacja.indexOf(my) + 1 : undefined,
      podium: E.klasyfikacja ? E.klasyfikacja.slice(0, 3).map((i) => E.druzyny[i].nazwa) : [],
      sciezka, tabele, tabelaLigi,
    };
  }).filter((x): x is NonNullable<typeof x> => !!x);
}
export type WidokSwiataFP = ReturnType<typeof widokSwiata>;

// ——— wspólne narzędzia katalogów ———
export const sobotaOdT = (r: number, m: number, d: number) => { const x = new Date(r, m - 1, d); while (x.getDay() !== 6) x.setDate(x.getDate() + 1); return isoB(x); };
export const dniOdT = dodajDni;
/** Edycje sezonowe: futsal R/R+1 od `odMD` roku R (jesień) albo w roku kalendarzowym. */
export const edycjeRoczne = (odMD: string, ileWstecz = 1) => (dzis: string) => { const y = Number(dzis.slice(0, 4)); return Array.from({ length: ileWstecz + 1 }, (_, i) => y - i).map((R) => ({ sezon: R, od: `${R}-${odMD}` })); };
export { wygranyT };
