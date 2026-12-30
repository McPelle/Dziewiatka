// Smaczki (2.0.6) — hak dnia: engine/dzien.ts → dalejDzien (oba tryby, po rozgłosie). Kontekst dnia liczony raz;
// najpierw klub gracza (cała kadra — wynik niezależny od trybu), potem każda śledzona osoba przez wszystkie moduły rejestru.
// Kariera menedżera: najważniejsze wpisy (waga 3) zawodników kadry trafiają do skrzynki (limit dzienny).
import type { StanGry, Zawodnik } from "../types";
import { amatorOsoby, czyKZ, decydujeGracz, dzienS, dzisData, isoS, klubS, nadpiszDzienS, osobySmaczkow, poziomOsoby, stanSmaczkow } from "./stan";
import { modulySmaczkow, type KontekstDnia } from "./rejestr";
import { meczOsobyDzis } from "./mecz";
import { przeterminowane } from "./decyzje";
import { seedGalerii } from "./galeria";
import { dodajWiadomosc } from "../skrzynka";
import type { OsobaS } from "./typy";
import "./moduly";
import { dopiszZmeczenieTreningu } from "../rownowaga";

/** Nowa osoba: wartości domyślne + inicjalizacja każdego modułu (kolejność punktów). */
export function nowaOsobaS(s: StanGry, z: Zawodnik): OsobaS {
  const o: OsobaS = {
    zid: z.id, klub: z.klubId ?? "", sezon: s.sezon, log: [], nowe: 0, decyzje: [], historiaDecyzji: [],
    dieta: { plan: "zbilansowana", sen: 8, senOst: 7.5, jakosc: 50, suple: "brak", dlugSnu: 2 },
    zdrowie: { prywatnyFizjo: false, sesje: 0, prewencja: 40, historia: [] },
    bliscy: { rodzice: 60, presja: 30, partner: -1, agent: -1, meczeRodzicow: 0 },
    badania: { kontrole: [], ostrzezenia: 0 },
    prywatne: { mieszkanie: "rodzice", auto: "brak", hobby: "", noc: 30, przyjaciele: 50 },
    dojazd: { km: 5, srodek: "auto", minuty: 10, spoznienia: 0, kosztMies: 0, zwrot: 0 },
    portfel: { saldo: 0, forma: "amatorska", stypendium: 0, premiaWygrana: 0, mies: [] },
    media: { artykuly: [], jedenastki: 0, glosyKibicow: 0, zawodnikMeczu: 0 },
    lokalnie: { udzial: [], kampy: 0, turnieje: 0 },
    rekordy: { goleMecz: 0, serieGol: 0, seriaGolAkt: 0, notaMax: 0, meczeBezPorazki: 0, seriaBezPorAkt: 0, hatTricki: 0, jubileusze: [], meczeKlub: {} },
    wyroznienia: [], mig: { mk: z.meczeKariera ?? 0, gk: z.goleKariera ?? 0 }, stres: 15, ost: {},
  };
  for (const m of modulySmaczkow()) m.init?.(s, z, o);
  return o;
}
export function osobaS(s: StanGry, z: Zawodnik): OsobaS {
  const st = stanSmaczkow(s);
  return (st.osoby[z.id] ??= nowaOsobaS(s, z));
}

export function kontekstDnia(s: StanGry): KontekstDnia {
  const st = stanSmaczkow(s); const d = dzisData(s); const iso = isoS(d);
  const mies = d.getMonth() + 1; const rok = d.getFullYear(); const dow = d.getDay();
  const ost = st.ostDzien != null ? (st as { ostIso?: string }).ostIso : undefined;
  const nowyMiesiac = !ost || ost.slice(0, 7) !== iso.slice(0, 7);
  const nowyRok = !ost || ost.slice(0, 4) !== iso.slice(0, 4);
  const nowySezon = st.sezon != null && st.sezon !== s.sezon;
  const poziom = s.kluby[s.mojKlub]?.poziom ?? 9;
  const trening = poziom <= 3 ? dow >= 1 && dow <= 5 : dow === 2 || dow === 4 || dow === 5;
  return { d: dzienS(s), iso, mmdd: iso.slice(5), dow, dzienMies: d.getDate(), mies, rok, nowyMiesiac, nowySezon, nowyRok, tydzien: dow === 1, okres: !!s.okres, trening };
}

/** Hak dnia (oba tryby). Kalendarz gry bywa skokowy (niedziela po meczu, kilka dni przerwy) — pominięte daty (do 70 —
 *  przełom sezonu przeskakuje z ostatniej kolejki do połowy lipca, a 3 lipca są wyniki matur) przechodzą po kolei, żeby terminy (matura, gala, sesja, wydarzenia w mieście) i codzienne sprawy nie przepadały. */
export function smaczkiDnia(s: StanGry) {
  if (s.koniecSezonu) return;
  const st = stanSmaczkow(s);
  const dzis = dzienS(s);
  if (st.ostDzien === dzis) return; // ten sam dzień dwa razy — bez podwójnych skutków
  const luka = st.ostDzien != null ? dzis - st.ostDzien : 1;
  if (luka > 1 && luka <= 70) {
    const d0 = dzisData(s);
    for (let i = luka - 1; i >= 1; i--) {
      const d = new Date(d0.getTime()); d.setDate(d.getDate() - i);
      nadpiszDzienS(d);
      try { jedenDzien(s); } finally { nadpiszDzienS(null); }
    }
  }
  jedenDzien(s);
}

function jedenDzien(s: StanGry) {
  const st = stanSmaczkow(s);
  const c = kontekstDnia(s);
  // klub gracza: Galeria Sław, rekordy, plebiscyty, media, kalendarz lokalny (cała kadra — niezależnie od trybu)
  const mk = s.kluby[s.mojKlub];
  if (mk) { const ks = klubS(s, mk.id); seedGalerii(s, mk, ks); for (const m of modulySmaczkow()) try { m.klub?.(s, mk.id, ks, c); } catch (e) { console.warn(`smaczki/${m.kod} (klub):`, e); } }
  const ids = osobySmaczkow(s); const zbior = new Set(ids);
  for (const id of Object.keys(st.osoby)) if (!zbior.has(id)) delete st.osoby[id]; // odszedł z klubu (menedżer) — porządek w zapisie
  const kz = czyKZ(s); let doSkrzynki = 0;
  for (const id of ids) {
    const z = s.zawodnicy[id]; if (!z) continue;
    const o = osobaS(s, z);
    if (z.klubId && o.klub !== z.klubId) o.klub = z.klubId;
    const k = { mecz: meczOsobyDzis(s, z, o), poziom: poziomOsoby(s, z), amator: amatorOsoby(s, z), gracz: decydujeGracz(s, id) };
    przeterminowane(s, z, o);
    // codzienne zmęczenie z życia (praca, dojazdy, trener prywatny, wyjazdy…) zawodników klubu gracza trafia do rejestru mikrocyklu
    // (engine/rownowaga) — sztab odrabia je przed meczem tak jak zajęcia (zasada 2.0.3; bez tego zawodnik kariery wychodził na mecz
    // z ~35–45% kondycji, koledzy ~80%). Choroby (P63) zostają — infekcji odnowa nie leczy.
    for (const m of modulySmaczkow()) { if (!m.dzien) continue; const k0 = z.kondycja; try { m.dzien(s, z, o, c, k); } catch (e) { console.warn(`smaczki/${m.kod}:`, e); }
      if (z.klubId === s.mojKlub && m.kod !== "choroby" && z.kondycja < k0) dopiszZmeczenieTreningu(s, z.id, k0 - z.kondycja); }
    if (!kz) for (const w of o.log.slice(0, o.nowe)) if (w.waga >= 3 && doSkrzynki < 3) { dodajWiadomosc(s, `${w.ikona} ${z.imie} ${z.nazwisko}: ${w.tekst}`); doSkrzynki++; }
    if (!kz) o.nowe = 0;
  }
  st.ostDzien = dzienS(s); (st as { ostIso?: string }).ostIso = c.iso; st.sezon = s.sezon;
}
