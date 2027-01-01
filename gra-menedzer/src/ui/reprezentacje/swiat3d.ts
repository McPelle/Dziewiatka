// Adapter „Obejrzyj” (bez React Native — testowalny w Node): świeży świat gry, w którym dwa kluby Ekstraklasy zostają zastąpione
// reprezentacjami (nazwa kraju, flaga jako herb, stadion meczu, prawdziwe kadry z trwałymi id i DNA, siła wg rankingu FIFA świata gry
// i kategorii wiekowej, prawdziwe komplety strojów zarejestrowane w słowniku strojów klubów). Używa: MeczSwiata3D.tsx.
import { nowaGra } from "../../engine/swiat";
import { rozpocznijKariere } from "../../engine/sezon";
import { generujAtrybuty, overall } from "../../engine/atrybuty";
import type { Klub, Pozycja, StanGry, Zawodnik } from "../../engine/types";
import { nazwaKraju, nazwaRz, stanSwiata, type Edycja, type MeczS } from "../../engine/generatorSwiataReprezentacji";
import { flagaSvg, kompletyZ, wczytajReprezentacjeZ, type KatZ, type ReprezentacjaPelnaZ, type ReprezentacjaZ, type StadionZ } from "../../engine/reprezentacjeZagraniczne";
import { STROJE_KLUBOW, type StrojPole } from "../../data/stroje";
import { STROJE_BRAMKARZY } from "../../data/strojeBramkarzy";
import { bramkarzeZ } from "./strojeReprezentacji";
import { numerMeczuKadry } from "../../engine/trybunyKibicow/wzoryKadry";
import { reprZEdycji, ustawKontekstReprezentacji } from "../../engine/generatorNaszywek";
import { logoEdycjiSwiata } from "../../engine/naszywkiReprezentacji";
import { numeryKadry } from "../../engine/kompletMeczowy/nadruki";

/** Obniżenie poziomu umiejętności kadr młodzieżowych względem kadry A. */
const MLODZIEZ: Record<string, number> = { A: 0, U21: 7, U20: 9, U19: 12, U18: 14, U17: 16, U16: 18, U15: 20 };
const WZORY = new Set(["jednolity", "pasy", "rekaw"]);

/** Poziom umiejętności (skala gry: Ekstraklasa 60–80) z punktów rankingu FIFA: ~1880 pkt → 87, 1500 → 70, 1100 → 52, ≤ 850 → 40. */
export const poziomKadry = (pkt: number, kat: string) => Math.max(30, Math.min(90, 52 + ((pkt - 1100) / 800) * 36) - (MLODZIEZ[kat] ?? 0));

function zamienKlub(w: StanGry, id: string, kod: string, r: ReprezentacjaPelnaZ, kat: KatZ, pkt: number, stadion: StadionZ | undefined, flaga: string | null): boolean {
  const kadra = r.kategorie[kat]; const lista = kadra?.zawodnicy ?? [];
  if (lista.length < 11 || !lista.some((z) => z.poz === "BR")) return false;
  const k = w.kluby[id]; const nazwa = nazwaKraju(kod);
  for (const zid of k.zawodnicy) delete w.zawodnicy[zid];
  const L = poziomKadry(pkt, kat); const nowi: string[] = [];
  const numery = numeryKadry(lista.slice(0, 26)); // bez dubli (dawniej nr ?? kolejność)
  lista.slice(0, 26).forEach((z, i) => {
    const poz: Pozycja = z.poz || "POM"; const wiek = z.wiek ?? 26;
    // siła: najlepsi (pierwsi w kadrze, kapitan) nieco wyżej — rozrzut ±4 wokół poziomu kraju
    const Lz = L + (z.kapitan ? 2 : 0) + 3 - ((i * 7) % 8);
    const at = generujAtrybuty(poz, Lz, wiek); const um = overall(poz, at);
    const zz = {
      id: `swiat3d:${z.id}`, imie: z.imie, nazwisko: z.nazwisko, poz, atrybuty: at, kraj: nazwa === "Polska" ? undefined : nazwa, wiek, umiej: um, potencjal: um,
      kondycja: 100, forma: 0, pensja: 0, klubId: id, kontuzja: 0, podatnosc: 1, urazy: 0, gole: 0, asysty: 0, czysteKonta: 0, mecze: 0,
      kontraktTyp: "zawodowy", kontraktDo: w.sezon + 2, kartki: 0, zawieszenie: 0, morale: 75, prosiOTransfer: false, noga: "prawa",
      numer: numery[i], kariera: [], dna: z.dna, wzrost: z.wzrost, waga: z.waga,
    } as unknown as Zawodnik;
    w.zawodnicy[zz.id] = zz; nowi.push(zz.id);
  });
  const kity = kompletyZ(r as unknown as ReprezentacjaZ, kat);
  if (kity.length) STROJE_KLUBOW[nazwa] = kity.slice(0, 3).map((x): StrojPole => ({ nazwa: x.nazwa, baza: x.baza, dodatek: x.dodatek, wzor: (WZORY.has(x.wzor) ? x.wzor : "jednolity") as StrojPole["wzor"], ...(WZORY.has(x.wzor) ? {} : { wzorSvg: x.wzor }) /* szachownica, szarfa, obręcze — pełny wzór na boisku */, ...((x as { wyglad?: unknown }).wyglad ? { wyglad: (x as { wyglad?: unknown }).wyglad } : {}), spodenki: x.spodenki, getry: x.getry, ...(x.kolnierz ? { kolnierz: x.kolnierz } : {}) }) as StrojPole); // kołnierz kadry (#1155) — ten sam co w podglądzie
  const br = bramkarzeZ(nazwa, kity, kat); if (br.length) STROJE_BRAMKARZY[nazwa] = br.map((x) => ({ nazwa: x.nazwa, baza: x.baza, dodatek: x.dodatek, wzor: "jednolity", spodenki: x.spodenki, getry: x.getry, ...(x.kolnierz ? { kolnierz: x.kolnierz } : {}) }) as unknown as (typeof STROJE_BRAMKARZY)[string][number]);
  w.kluby[id] = { ...k, nazwa, skrot: kod, miasto: stadion?.miasto ?? nazwa, stadion: stadion?.nazwa ?? `Stadion narodowy (${nazwa})`, pojemnosc: stadion?.pojemnosc ?? 30000,
    renoma: Math.min(1, 0.6 + L / 200), zawodnicy: nowi, juniorzy: [],
    trenerImie: kadra?.trener?.imie, trenerNazwisko: kadra?.trener?.nazwisko, // selekcjoner na planszy składu TV (realizmMeczu/oprawaTV)
    herbWlasny: flaga ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(flaga)}` : undefined, prawdziwy: false } as Klub;
  return true;
}

/** Przygotowanie świata meczu: [świat, id gospodarza, id gościa] albo opis braku. */
export async function przygotujMeczSwiata3D(s: StanGry, e: Edycja, m: MeczS, kat: KatZ, dzis: string, stadion?: StadionZ): Promise<[StanGry, string, string] | string> {
  const [ra, rb, fa, fb] = await Promise.all([wczytajReprezentacjeZ(nazwaRz(m.a), dzis), wczytajReprezentacjeZ(nazwaRz(m.b), dzis), flagaSvg(nazwaRz(m.a), m.a), flagaSvg(nazwaRz(m.b), m.b)]);
  if (!ra || !rb) return "Brak danych kadry jednej z drużyn.";
  const w = nowaGra("Trener"); const ek = w.ligi[0]?.kluby ?? []; if (ek.length < 2) return "Nie udało się przygotować meczu.";
  const P = stanSwiata(s).pkt;
  if (!stadion && !m.n) stadion = ra?.kategorie[kat]?.stadiony?.[0]; // 2.2.0: szybki mecz kadr — prawdziwy stadion gospodarza (Polska: Narodowy), nie obiekt ogólny
  if (!zamienKlub(w, ek[0], m.a, ra, kat, P[m.a] ?? 1000, stadion, fa)) return `Brak pełnej kadry: ${nazwaKraju(m.a)} (${kat}).`;
  if (!zamienKlub(w, ek[1], m.b, rb, kat, P[m.b] ?? 1000, stadion, fb)) return `Brak pełnej kadry: ${nazwaKraju(m.b)} (${kat}).`;
  rozpocznijKariere(w, ek[0]); w.okres = undefined;
  // naszywki w meczu 3D: kluby świata meczu to reprezentacje — rozgrywki z edycji (odznaka, kampania UEFA, gwiazdki, mistrz świata),
  // a nie liga podmienionych klubów; reklamy na strojach znikają (regulamin reprezentacji). Mecz3D bez zmian (strojMeczu → rozgrywkiMeczu).
  const r = reprZEdycji(e, m.f);
  // logo edycji na belce transmisji (engine/realizmMeczu/oprawaRozgrywek/reprezentacje.ts) — liczone ze stanu GŁÓWNEJ gry (gospodarze)
  const edycja = { id: e.id, def: e.def, skrot: e.skrot, konf: e.konf, kat: e.kat, rok: e.rok, nazwa: e.nazwa, gosp: e.gosp };
  let logo: { uri: string; prop: number } | undefined;
  try { const o = logoEdycjiSwiata(s, edycja, r.repr, r.skrot, r.konf); if (o) logo = { uri: o.uri, prop: o.prop }; } catch { logo = undefined; }
  ustawKontekstReprezentacji(w, { repr: r.repr, skrot: r.skrot, konf: r.konf, kat: kat === "U21" ? "U21" : kat, rok: e.rok, nazwa: `${e.nazwa} — ${m.f}`, kraje: { [ek[0]]: m.a, [ek[1]]: m.b }, edycja, logo, ...(m.a === "POL" || m.b === "POL" ? { nrOpraw: numerMeczuKadry(s, `${e.id}/${m.f}/${m.a}/${m.b}/${dzis}`) } : {}) });
  return [w, ek[0], ek[1]];
}

