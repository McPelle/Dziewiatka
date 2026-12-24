// Sklep kibica — rdzeń: stan, baza kibiców, popyt dzienny, magazyn, zamówienia, kanały sprzedaży, koszty stałe.
// Dzień po dniu (hak w dzien.ts → dzienSklepuKibica), stoisko w dniu meczu u siebie (hak w sezon.ts → meczSklepuKibica).
// Deterministycznie: los z ziarna kariery + dnia + produktu (bez Math.random) — wczytany zapis daje te same wyniki.
import { widzowiePoziomu } from "../swiat";
import { Los } from "../generatorSwiata/los";
import { popularnoscZawodnika } from "../sklep";
import { tozsamosc } from "../generatorKibicow/tozsamosc";
import { KATALOG, cenaRef, kosztJedn, nakladMin, szablon } from "./katalog";
import type {
  KanalSprzedazy, KategoriaProduktu, OkazjaHandlu, PozycjaMagazynu, ProduktDynamiczny, SezonSklepuKibica, StanSklepuKibica, SzablonProduktu,
} from "./typy";
import type { Klub, StanGry, Zawodnik } from "../types";
import { przytnijSkrzynke } from "../skrzynka";

type SX = StanGry & { sklepKibica?: StanSklepuKibica };
const ip = (p: number) => Math.max(0, Math.min(11, p - 1));
export const nrDniaD = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
export const dataZNrD = (n: number) => { const d = new Date(n * 86400000); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
export const kluczMiesiaca = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
export const mojKlub = (s: StanGry): Klub => s.kluby[s.mojKlub];
const zlT = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;

// ——— stan ———

export function pustySezon(): SezonSklepuKibica {
  return { przychod: 0, koszt: 0, szt: 0, stale: 0, podatek: 0, kategorie: {}, nazwiska: {}, kanaly: {}, charytatywnie: 0, podrobki: 0, wyprzedane: 0 };
}

/** Stan sklepu kibica (tworzony leniwie; stary „sklep klubowy” — szalik i koszulka autorska — przenoszony). */
export function stanSklepuKibica(s: StanGry): StanSklepuKibica {
  const x = s as SX;
  if (!x.sklepKibica) {
    x.sklepKibica = {
      v: 1, dzien: 0, auto: true, magazyn: {}, dynamiczne: {}, online: false, punkty: false, rabatKarnet: 0, kartaKibica: false,
      kampanie: [], podrobki: { nasilenie: 0 }, gwiazdy: {}, kadra: [...(mojKlub(s)?.zawodnicy ?? [])], miesiace: {}, sezony: {}, zdarzenia: [],
      tydzien: { przychod: 0, koszt: 0, szt: 0, od: 0 }, flagi: {}, nastroj: 60,
    };
    przeniesStarySklep(s, x.sklepKibica);
    if ((mojKlub(s)?.poziom ?? 9) <= 3) { x.sklepKibica.online = true; x.sklepKibica.onlineOd = 0; } // kluby lig centralnych mają już sklep internetowy
  }
  const st = x.sklepKibica;
  st.magazyn ??= {}; st.dynamiczne ??= {}; st.kampanie ??= []; st.gwiazdy ??= {}; st.kadra ??= []; st.miesiace ??= {}; st.sezony ??= {};
  st.zdarzenia ??= []; st.flagi ??= {}; st.podrobki ??= { nasilenie: 0 }; st.tydzien ??= { przychod: 0, koszt: 0, szt: 0, od: 0 }; st.nastroj ??= 60;
  return st;
}

/** Migracja: stary sklep (szalik autorski + koszulka, statystyki sezonów) → nowy sklep kibica. */
function przeniesStarySklep(s: StanGry, st: StanSklepuKibica) {
  const stary = s.sklepKlubowy;
  if (!stary) return;
  for (const [sez, d] of Object.entries(stary.sezony ?? {})) {
    const n = (st.sezony[sez] ??= pustySezon());
    n.przychod += d.przychod; n.koszt += d.koszty; n.szt += d.szaliki + d.koszulki;
    n.kategorie.szaliki = { szt: d.szaliki, przychod: d.szaliki * (stary.szalik?.cena ?? 0) };
    n.kategorie.koszulki = { szt: d.koszulki, przychod: d.koszulki * (stary.koszulka?.cena ?? 0) };
    for (const [id, v] of Object.entries(d.zawodnicy ?? {})) n.nazwiska[id] = { ...v };
  }
  if (stary.otwarty && stary.szalik) {
    const sz = stary.szalik;
    const p: ProduktDynamiczny = {
      id: "szal-autorski", kat: "szaliki", nazwa: `Szalik autorski „${sz.napis || mojKlub(s).nazwa}”`, opis: "Twój własny projekt szalika — przeniesiony ze starego sklepu klubowego.",
      koszt: 17, cena: 69, popyt: 20, od: 1, do: 12, naklad: 50, dostawa: 30, meczowy: 0.6, okazje: ["zima"], powod: "projekt trenera",
      szalik: { kolor1: sz.kolor1, kolor2: sz.kolor2, wzor: sz.wzor, napis: sz.napis },
    };
    st.dynamiczne[p.id] = p;
  }
  st.zdarzenia.unshift({ dzien: 0, tekst: "Sklep klubowy rozbudowany w pełny sklep kibica — asortyment, magazyn, kanały sprzedaży i akcje." });
}

export const sezonSklepu = (st: StanSklepuKibica, sezon: number) => (st.sezony[String(sezon)] ??= pustySezon());

// ——— baza kibiców i kalendarz ———

const MN_BAZY = [4.2, 3.6, 3.8, 3.6, 3.4, 3.1, 3, 3, 3, 3, 3, 3];
/** Średnia frekwencja szacowana (jak bilans kolejki) — ograniczona pojemnością. */
export function sredniaFrekwencja(s: StanGry, k = mojKlub(s)): number {
  const w = widzowiePoziomu(s, ip(k.poziom) + 1) * (0.6 + k.renoma * 0.8);
  const szac = Math.max(10, Math.min(w, (k.pojemnosc || w) * 0.95));
  // Audyt 9.12 (pkt 8, hak agenta finansów): po kilku meczach u siebie liczy się PRAWDZIWA frekwencja sezonu (wyniki, passa,
  // zaufanie kibiców) — popyt idzie za kibicami, nie za samym szczeblem. Średnia ważona: im więcej meczów, tym więcej faktów.
  const f = s.frekwencjaSezonu;
  if (f && f.klubId === k.id && f.mecze > 0) { const wf = Math.min(0.85, f.mecze / 8); return Math.max(10, szac * (1 - wf) + (f.suma / f.mecze) * wf); }
  return szac;
}
/** Baza kibiców kupujących pamiątki (frekwencja × zasięg × zaufanie; online poszerza zasięg). */
export function bazaKibicow(s: StanGry, st = stanSklepuKibica(s)): number {
  const k = mojKlub(s);
  const zauf = 0.55 + ((s.zaufanieKibicow ?? 60) / 100) * 0.9;
  const online = st.online ? (k.poziom <= 2 ? 1.2 : k.poziom <= 4 ? 1.15 : 1.08) : 1;
  return sredniaFrekwencja(s, k) * MN_BAZY[ip(k.poziom)] * zauf * online;
}

/** Okazje handlowe dnia (z kalendarza gry). */
export function okazjeDnia(d: Date): Set<OkazjaHandlu> {
  const m = d.getMonth() + 1, dz = d.getDate(), o = new Set<OkazjaHandlu>();
  if ((m === 7) || (m === 8 && dz <= 31)) o.add("start");
  if (m === 8 && dz >= 15 || m === 9 && dz <= 10) o.add("szkola");
  if (m === 11 && dz >= 22 || m === 12 && dz <= 6) o.add("mikolajki");
  if (m === 12 && dz >= 7 && dz <= 23) o.add("swieta");
  if (m === 11 && dz >= 24 && dz <= 30) o.add("czarnyPiatek");
  if (m === 5 && dz >= 20 || m === 6 && dz <= 1) o.add("dzienDziecka");
  if (m >= 6 && m <= 8) o.add("lato");
  if (m >= 11 || m <= 2) o.add("zima");
  if (m === 1 && dz <= 20 || m === 6 && dz >= 10) o.add("wyprzedaz");
  return o;
}
const MN_OKAZJI: Record<OkazjaHandlu, number> = { start: 1.7, szkola: 1.4, mikolajki: 1.9, swieta: 2.7, czarnyPiatek: 1.5, dzienDziecka: 1.8, lato: 1.25, zima: 1.25, wyprzedaz: 1 };
/** Ogólna sezonowość handlu detalicznego (miesiąc 1–12). */
const MN_MIESIACA = [0.55, 0.7, 0.85, 0.9, 0.9, 0.8, 1.05, 1.15, 0.95, 0.95, 1.05, 1.6];
/** Produkty sprzedawane tylko w swoim oknie. */
function wOknie(id: string, d: Date): boolean {
  const m = d.getMonth() + 1, dz = d.getDate();
  switch (id.split("@")[0]) {
    case "kalendarz": return m >= 11 || m <= 2;
    case "kalendarz-adw": return m === 11 && dz >= 10 || m === 12 && dz <= 3;
    case "bombka": case "czapka-mikolaj": return m === 11 && dz >= 15 || m === 12;
    case "los": return m === 6 || m === 7;
    case "recznik": return m >= 5 && m <= 8;
    default: return true;
  }
}
export function mnoznikDaty(sz: SzablonProduktu, d: Date, ok = okazjeDnia(d)): number {
  if (!wOknie(sz.id, d)) return 0;
  let m = MN_MIESIACA[d.getMonth()];
  for (const o of sz.okazje ?? []) if (ok.has(o)) m = Math.max(m, MN_OKAZJI[o] * (o === "swieta" || o === "mikolajki" ? 1 : MN_MIESIACA[d.getMonth()]));
  if (sz.dzieci && (ok.has("mikolajki") || ok.has("dzienDziecka"))) m *= 1.2;
  return m;
}

// ——— dostępność produktów ———

export function wszystkieSzablony(st: StanSklepuKibica): SzablonProduktu[] { return [...KATALOG, ...Object.values(st.dynamiczne)]; }

export function dostepnosc(s: StanGry, sz: SzablonProduktu, st = stanSklepuKibica(s)): { ok: boolean; powod?: string } {
  const k = mojKlub(s);
  if (k.poziom < sz.od) return { ok: false, powod: "Na tym szczeblu to produkt zbyt „domowy” — w lidze centralnej kibice oczekują profesjonalnej linii." };
  if (k.poziom > sz.do) return { ok: false, powod: "Na tym szczeblu nie ma na to rynku (zbyt mały nakład i popyt)." };
  if (sz.wymaga === "online" && !st.online) return { ok: false, powod: "Wymaga sklepu internetowego." };
  if (sz.wymaga === "muzeum" && !(k.obiekty.muzeum ?? 0) && k.poziom > 2) return { ok: false, powod: "Wymaga muzeum klubu (sala trofeów) albo stadionu Ekstraklasy/I ligi." };
  if (sz.wymaga === "maskotka" && !maskotkaKlubu(s, st)) return { ok: false, powod: "Klub nie ma jeszcze maskotki." };
  if (sz.wymaga === "trofea" && !(s.trofeaKlubow?.[k.id]?.length || s.historia.some((h) => h.puchar || h.wynik === "mistrz"))) return { ok: false, powod: "Klub nie ma jeszcze trofeum, którego miniaturę można sprzedawać." };
  if (sz.id === "szal-przydomek" && !przydomekKlubu(s)) return { ok: false, powod: "Drużyna nie ma utrwalonego przydomka." };
  if (sz.koszulka === "trzeci" && k.poziom > 2) return { ok: false, powod: "Trzeci komplet tylko w Ekstraklasie i I lidze." };
  const dyn = sz as ProduktDynamiczny;
  if (dyn.limit != null && dyn.limit <= 0) return { ok: false, powod: "Nakład wyczerpany." };
  return { ok: true };
}
/** Przydomek drużyny (tożsamość klubu) — bez przydomka nie ma szalika „z przydomkiem”. */
export function przydomekKlubu(s: StanGry): string | null {
  const k = mojKlub(s);
  if (k.tozsamosc?.przydomek) return k.tozsamosc.przydomek;
  try { return tozsamosc(s, k).przydomek ?? null; } catch { return null; }
}
export function maskotkaKlubu(s: StanGry, st = stanSklepuKibica(s)): string | null {
  return st.maskotka ? `${st.maskotka.zwierze} ${st.maskotka.imie}` : mojKlub(s).tozsamosc?.maskotka ?? null;
}

// ——— ceny ———

export function pozycja(s: StanGry, id: string, st = stanSklepuKibica(s)): PozycjaMagazynu {
  const sz = szablon(id.split("#")[0].split("@")[0], st.dynamiczne) ?? szablon(id, st.dynamiczne);
  return (st.magazyn[id] ??= { id, stan: 0, wkladka: 0, dostawy: [], cena: sz ? cenaRef(sz, mojKlub(s).poziom) : 0, przecena: 0, aktywny: false, brakDni: 0, szt: 0, przychod: 0 });
}
export function szablonPozycji(st: StanSklepuKibica, id: string): SzablonProduktu | undefined {
  return st.dynamiczne[id] ?? szablon(id.split("#")[0].split("@")[0], st.dynamiczne);
}
export const cenaEfektywna = (p: PozycjaMagazynu) => Math.max(1, Math.round(p.cena * (1 - p.przecena)));
/** Hurt producenta (koszulki) — z umowy, inaczej domyślny dla szczebla. */
export const hurtKoszulek = (s: StanGry, st = stanSklepuKibica(s)) => st.producent?.hurt ?? (mojKlub(s).poziom <= 3 ? 0.45 : 0.55);
export const kosztProduktu = (s: StanGry, sz: SzablonProduktu, st = stanSklepuKibica(s)) => kosztJedn(sz, mojKlub(s).poziom, hurtKoszulek(s, st));

/** Cena nadruku nazwiska i numeru (usługa) oraz udział koszulek z nadrukiem. */
export function nadruk(poziom: number): { cena: number; koszt: number; udzial: number } {
  const cena = poziom <= 1 ? 79 : poziom <= 2 ? 59 : poziom <= 3 ? 45 : poziom <= 4 ? 35 : 25;
  return { cena, koszt: poziom <= 3 ? 12 : 10, udzial: poziom <= 2 ? 0.45 : poziom <= 4 ? 0.32 : 0.18 };
}

// ——— wyniki i nastroje ———

export function formaKlubu(s: StanGry): number {
  const ost = (s.archiwumMeczow ?? []).filter((m) => m.sezon === s.sezon).slice(-5);
  if (!ost.length) return 1;
  const ppg = ost.reduce((a, m) => a + (m.my > m.oni ? 3 : m.my === m.oni ? 1 : 0), 0) / ost.length;
  return 0.75 + ppg * 0.17;
}
export function efektSukcesu(s: StanGry): { mn: number; powod?: string } {
  const pop = s.historia.find((h) => h.sezon === s.sezon - 1);
  if (pop?.wynik === "mistrz") return { mn: 1.45, powod: "efekt mistrzostwa" };
  if (pop?.wynik === "awans") return { mn: 1.3, powod: "efekt awansu" };
  if (pop?.wynik === "spadek") return { mn: 0.82, powod: "kac po spadku" };
  if (pop?.puchar) return { mn: 1.12, powod: "puchar w gablocie" };
  return { mn: 1 };
}

/** Siła „efektu gwiazdy” dla koszulek (transfery do klubu w ostatnich miesiącach). */
export function efektGwiazd(s: StanGry, st: StanSklepuKibica, dzien: number): number {
  let e = 0;
  for (const [id, [od, sila]] of Object.entries(st.gwiazdy)) {
    if (s.zawodnicy[id]?.klubId !== s.mojKlub) continue;
    const dni = dzien - od;
    if (dni >= 0 && dni < 120) e += sila * (1 - dni / 120);
  }
  return Math.min(1.2, e);
}

/** Mnożnik kanałów codziennej sprzedaży (bez dnia meczu). */
export function kanalyCodzienne(s: StanGry, st: StanSklepuKibica): Partial<Record<KanalSprzedazy, number>> {
  const k = mojKlub(s), lv = k.obiekty.sklep ?? 0;
  const out: Partial<Record<KanalSprzedazy, number>> = {};
  if (lv > 0) out.sklep = 0.45 + 0.18 * lv;
  else if (k.poziom <= 2) out.sklep = 0.4; // punkt sprzedaży w budynku klubu / przy kasach biletowych
  else out.biuro = st.online ? 0.08 : k.poziom <= 4 ? 0.16 : 0.22; // „u kierownika”, w klubowym biurze, przez profil klubu
  if (st.online) out.online = k.poziom <= 2 ? 0.55 : 0.42;
  if (st.punkty) out.punkty = 0.18;
  if ((k.obiekty.muzeum ?? 0) > 0) out.muzeum = 0.06 * (k.obiekty.muzeum ?? 0);
  return out;
}

/** Kampanie aktywne danego dnia. */
export const aktywneKampanie = (st: StanSklepuKibica, dzien: number) => st.kampanie.filter((c) => c.od <= dzien && c.do >= dzien);

/** Wspólny mnożnik dnia (wyniki, boom, nastrój, rabaty, kampanie). */
export function mnoznikDnia(s: StanGry, st: StanSklepuKibica, dzien: number): number {
  let m = formaKlubu(s) * efektSukcesu(s).mn * (0.85 + st.nastroj / 400);
  if (st.boom && st.boom[0] >= dzien) m *= st.boom[1];
  const karnet = Math.min(0.5, s.karnety ?? 0);
  if (st.rabatKarnet > 0) m *= 1 + karnet * st.rabatKarnet * 1.6;
  if (st.kartaKibica) m *= 1.04;
  for (const c of aktywneKampanie(st, dzien)) {
    if (c.rodzaj === "dzienOtwarty") m *= 1.8;
    else if (c.rodzaj === "autografy") m *= 1.35;
    else if (c.rodzaj === "rodzinna") m *= 1.1;
  }
  return m;
}

/** Elastyczność cenowa: wyżej (zawodowe ligi, wybór) bardziej wrażliwi. */
export function mnoznikCeny(s: StanGry, sz: SzablonProduktu, p: PozycjaMagazynu): number {
  if (sz.wsparcie) return 1;
  const ref = cenaRef(sz, mojKlub(s).poziom), c = cenaEfektywna(p);
  const e = mojKlub(s).poziom <= 3 ? 1.6 : 1.25;
  return Math.min(3, Math.pow(ref / Math.max(1, c), e));
}

/** Mnożnik produktu (rocznik kolekcji, gwiazdy, kampanie kategorii, podróbki). */
export function mnoznikProduktu(s: StanGry, st: StanSklepuKibica, sz: SzablonProduktu, p: PozycjaMagazynu, d: Date, dzien: number): number {
  let m = mnoznikCeny(s, sz, p) * mnoznikDaty(sz, d);
  if (m === 0) return 0;
  const k = mojKlub(s);
  if (sz.sezonowy && p.rocznik != null && p.rocznik < s.sezon) m *= 0.3; // stara kolekcja
  if (sz.koszulka && sz.koszulka !== "retro" && sz.koszulka !== "kibica" && p.rocznik === s.sezon && okazjeDnia(d).has("start")) m *= 1.15; // premiera kompletu
  if (sz.kat === "koszulki" || sz.id === "minikit") m *= 1 + efektGwiazd(s, st, dzien);
  if (sz.kat === "koszulki" || sz.kat === "szaliki") m *= 1 - 0.28 * st.podrobki.nasilenie;
  if (st.licencjaLigi === s.sezon && (sz.kat === "koszulki" || sz.kat === "gadzety" || sz.kat === "kolekcje")) m *= 1.06; // oficjalna naszywka i logo ligi
  for (const c of aktywneKampanie(st, dzien)) {
    if (c.rodzaj === "mikolajki" && sz.dzieci) m *= 1.5;
    if (c.rodzaj === "dzienDziecka" && sz.dzieci) m *= 1.6;
    if (c.rodzaj === "premieraKompletu" && sz.koszulka) m *= 1.4;
    if (c.rodzaj === "autografy" && (sz.id === "pocztowka" || sz.id === "pilka-mini")) m *= 3;
  }
  if (sz.id === "replika-pucharu" || sz.id === "monografia") m *= 1 + Math.min(1, (s.trofeaKlubow?.[k.id]?.length ?? 0) * 0.15);
  return m;
}

/** Roczny popyt bazowy produktu (sztuk przy cenie referencyjnej, bez mnożników dnia). */
export function popytRoczny(s: StanGry, sz: SzablonProduktu, st = stanSklepuKibica(s)): number {
  return (bazaKibicow(s, st) / 1000) * sz.popyt;
}

// ——— losowanie sztuk ———

function sztuki(los: Los, lambda: number): number {
  if (lambda <= 0) return 0;
  if (lambda < 25) { // Poisson (Knuth)
    const L = Math.exp(-lambda); let k = 0, p = 1;
    do { k++; p *= los.f(); } while (p > L && k < 200);
    return k - 1;
  }
  const u = Math.max(1e-9, los.f()), v = los.f();
  return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)));
}
const losSklepu = (s: StanGry, ...k: (string | number)[]) => new Los("sklep-kibica", s.trenerDna ?? 0, s.mojKlub, ...k);

// ——— sprzedaż ———

export interface WynikSprzedazy { szt: number; przychod: number; koszt: number; /** część kosztu płacona na bieżąco (prowizje, nadruki) */ biezace: number; kanaly: Partial<Record<KanalSprzedazy, number>>; braki: string[] }

/** Sprzedaż jednej pozycji: zdejmuje towar, księguje statystyki. Zwraca sztuki. */
function sprzedaj(s: StanGry, st: StanSklepuKibica, sz: SzablonProduktu, p: PozycjaMagazynu, chcieli: number, kanal: Partial<Record<KanalSprzedazy, number>>, d: Date, w: WynikSprzedazy, los: Los) {
  if (chcieli <= 0) return;
  const szt = Math.min(p.stan, chcieli);
  if (szt < chcieli) { p.brakDni++; if (p.brakDni === 3 && (sz.popyt >= 15 || sz.kat === "limitowane")) w.braki.push(nazwaProduktu(s, sz, p)); sezonSklepu(st, s.sezon).wyprzedane += chcieli - szt; }
  else p.brakDni = 0;
  if (szt <= 0) return;
  const k = mojKlub(s);
  const cena = cenaEfektywna(p);
  const karnetRabat = st.rabatKarnet * Math.min(0.5, s.karnety ?? 0) * 0.8 + (st.kartaKibica ? 0.02 : 0);
  let przychod = szt * cena * (1 - karnetRabat);
  let koszt = szt * p.wkladka, biezace = 0;
  // punkty partnerskie biorą prowizję od swojej części
  const sumaK = Object.values(kanal).reduce((a, x) => a + (x ?? 0), 0) || 1;
  const udzPunkty = (kanal.punkty ?? 0) / sumaK;
  biezace += przychod * udzPunkty * 0.2;
  // nadruki nazwisk (usługa) — koszulki meczowe
  if (p.zawodnikId) { // gotowy nadruk gwiazdy
    const ss0 = sezonSklepu(st, s.sezon);
    const e = (ss0.nazwiska[p.zawodnikId] ??= { n: p.nazwisko ?? "", szt: 0 }); e.szt += szt;
  } else if (sz.personalizacja) {
    const n = nadruk(k.poziom);
    const ileN = Math.round(szt * n.udzial);
    if (ileN > 0) {
      przychod += ileN * n.cena; biezace += ileN * n.koszt;
      rozdzielNazwiska(s, st, ileN, los);
    }
  }
  // Audyt 9.12 (pkt 8, hak agenta finansów): ceny w sklepie są brutto — do kasy klubu trafia przychód NETTO (VAT należny
  // odprowadza się do urzędu skarbowego): 23% na odzież i gadżety, 5% na drukowane programy i gazetki meczowe.
  przychod /= sz.id === "program" || sz.id === "gazetka" ? 1.05 : 1.23;
  p.stan -= szt; p.szt += szt; p.przychod += przychod;
  w.szt += szt; w.przychod += przychod; w.koszt += koszt + biezace; w.biezace += biezace;
  for (const [kn, v] of Object.entries(kanal) as [KanalSprzedazy, number][]) w.kanaly[kn] = (w.kanaly[kn] ?? 0) + przychod * (v / sumaK);
  const ss = sezonSklepu(st, s.sezon);
  const kat = (ss.kategorie[sz.kat] ??= { szt: 0, przychod: 0 });
  kat.szt += szt; kat.przychod += przychod;
  void d;
}

/** Imiona na plecach: rozdział nadruków wg popularności zawodników (tylko obecni zawodnicy klubu). */
function rozdzielNazwiska(s: StanGry, st: StanSklepuKibica, ile: number, los: Los) {
  const k = mojKlub(s);
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z);
  if (!kadra.length) return;
  const sr = kadra.reduce((a, z) => a + z.umiej, 0) / kadra.length;
  const dzien = st.dzien;
  const wagi = kadra.map((z) => {
    let w = popularnoscZawodnika(s, z, sr);
    const g = st.gwiazdy[z.id]; if (g && dzien - g[0] < 150) w *= 1 + g[1] * 2;
    return { z, w };
  });
  const suma = wagi.reduce((a, x) => a + x.w, 0);
  const ss = sezonSklepu(st, s.sezon);
  for (let n = 0; n < ile; n++) {
    let r = los.f() * suma;
    const wyb = wagi.find((x) => (r -= x.w) <= 0) ?? wagi[0];
    const e = (ss.nazwiska[wyb.z.id] ??= { n: `${wyb.z.imie ?? ""} ${wyb.z.nazwisko}`.trim(), szt: 0 });
    e.szt++;
  }
}

/** Sprzedaż codzienna (sklep, online, punkty, muzeum, biuro klubu). */
export function sprzedazDnia(s: StanGry, st: StanSklepuKibica, d: Date, dzien: number): WynikSprzedazy {
  const w: WynikSprzedazy = { szt: 0, przychod: 0, koszt: 0, biezace: 0, kanaly: {}, braki: [] };
  const kan = kanalyCodzienne(s, st);
  const sumaKan = Math.min(1.35, Object.values(kan).reduce((a, x) => a + (x ?? 0), 0));
  const mDnia = mnoznikDnia(s, st, dzien);
  const baza = bazaKibicow(s, st);
  const cz = okazjeDnia(d).has("czarnyPiatek") && st.online ? 1.5 : 1;
  for (const p of Object.values(st.magazyn)) {
    if (!p.aktywny && p.stan <= 0) continue;
    const sz = szablonPozycji(st, p.id); if (!sz) continue;
    if (sz.meczowy >= 1) continue;
    let kanal = kan;
    let mGw = 1;
    if (p.zawodnikId) mGw = s.zawodnicy[p.zawodnikId]?.klubId === s.mojKlub ? 0.12 + (st.gwiazdy[p.zawodnikId]?.[1] ?? 0) * 0.5 : 0.06;
    if (sz.kat === "vouchery" || sz.kat === "kolekcje") kanal = { ...kan, muzeum: (kan.muzeum ?? 0) * 3 };
    const lambda = (baza / 1000) * sz.popyt * (1 - sz.meczowy) / 365 * sumaKan * mDnia * mnoznikProduktu(s, st, sz, p, d, dzien) * (cz > 1 && kan.online ? cz : 1) * mGw;
    sprzedaj(s, st, sz, p, sztuki(losSklepu(s, dzien, p.id), lambda), kanal, d, w, losSklepu(s, dzien, p.id, "n"));
  }
  return w;
}

/** Stoisko/stolik w dniu meczu u siebie: sprzedaż proporcjonalna do frekwencji. */
export function sprzedazMeczu(s: StanGry, st: StanSklepuKibica, widzowie: number, derby: boolean, d: Date, dzien: number): WynikSprzedazy {
  const w: WynikSprzedazy = { szt: 0, przychod: 0, koszt: 0, biezace: 0, kanaly: {}, braki: [] };
  const k = mojKlub(s);
  const lv = k.obiekty.sklep ?? 0;
  const domowych = Math.max(5, Math.round((s.ligi[k.poziom - 1]?.terminarz.length ?? 30) / 2));
  const sr = sredniaFrekwencja(s, k);
  const mFrek = Math.min(2.5, widzowie / Math.max(1, sr));
  const stoisko = (lv > 0 ? 1 + 0.25 * lv : 0.85) * (derby ? 1.25 : 1);
  const mDnia = mnoznikDnia(s, st, dzien);
  const baza = bazaKibicow(s, st);
  for (const p of Object.values(st.magazyn)) {
    if (!p.aktywny && p.stan <= 0) continue;
    const sz = szablonPozycji(st, p.id); if (!sz || sz.meczowy <= 0) continue;
    const mGw = p.zawodnikId ? (s.zawodnicy[p.zawodnikId]?.klubId === s.mojKlub ? 0.12 + (st.gwiazdy[p.zawodnikId]?.[1] ?? 0) * 0.5 : 0.04) : 1;
    // programy meczowe i gazetki: wprost od frekwencji (co 4.–6. widz w Ekstraklasie, co 3. na wsi)
    const lambda = sz.id === "program" || sz.id === "gazetka"
      ? widzowie * (k.poziom <= 3 ? 0.07 : 0.2) * mnoznikCeny(s, sz, p)
      : (baza / 1000) * sz.popyt * sz.meczowy / domowych * mFrek * stoisko * mDnia * mnoznikProduktu(s, st, sz, p, d, dzien) * (derby && (sz.kat === "szaliki" || sz.kat === "flagi") ? 1.4 : 1) * mGw;
    sprzedaj(s, st, sz, p, sztuki(losSklepu(s, dzien, p.id, "mecz"), lambda), { stoisko: 1 }, d, w, losSklepu(s, dzien, p.id, "mn"));
  }
  return w;
}

/** Księgowanie wyniku sprzedaży: kasa klubu, miesiąc, sezon, tydzień. */
export function zaksieguj(s: StanGry, st: StanSklepuKibica, w: WynikSprzedazy, d: Date) {
  if (w.szt <= 0 && w.przychod <= 0) return;
  const k = mojKlub(s);
  // koszt towaru zapłacono przy zamówieniu — do kasy trafia przychód minus koszty bieżące (prowizje punktów, nadruki)
  k.kasa += w.przychod - w.biezace;
  const m = (st.miesiace[kluczMiesiaca(d)] ??= { przychod: 0, koszt: 0, szt: 0, kanaly: {} });
  m.przychod += w.przychod; m.koszt += w.koszt; m.szt += w.szt;
  for (const [kn, v] of Object.entries(w.kanaly) as [KanalSprzedazy, number][]) m.kanaly[kn] = (m.kanaly[kn] ?? 0) + v;
  const ss = sezonSklepu(st, s.sezon);
  ss.przychod += w.przychod; ss.koszt += w.koszt; ss.szt += w.szt;
  for (const [kn, v] of Object.entries(w.kanaly) as [KanalSprzedazy, number][]) ss.kanaly[kn] = (ss.kanaly[kn] ?? 0) + v;
  st.tydzien.przychod += w.przychod; st.tydzien.koszt += w.koszt; st.tydzien.szt += w.szt;
}

// ——— zamówienia ———

/** Zamówienie towaru: płatność z góry, dostawa po czasie produkcji. Zwraca komunikat błędu albo null. */
export function zamow(s: StanGry, id: string, ile: number, o: { auto?: boolean; dzien?: number } = {}): string | null {
  const st = stanSklepuKibica(s), k = mojKlub(s);
  const sz = szablonPozycji(st, id); if (!sz) return "Nie ma takiego produktu.";
  const dost = dostepnosc(s, sz, st); if (!dost.ok) return dost.powod ?? "Produkt niedostępny.";
  const min = nakladMin(sz, k.poziom);
  const dyn = sz as ProduktDynamiczny;
  let szt = Math.max(min, Math.round(ile));
  if (dyn.limit != null) szt = Math.min(szt, dyn.limit);
  if (szt <= 0) return "Nakład wyczerpany.";
  const jedn = kosztProduktu(s, sz, st);
  const koszt = Math.round(szt * jedn);
  if (k.kasa - koszt < (o.auto ? Math.max(0, k.kasa * 0.15) : -Infinity) || (!o.auto && k.kasa < koszt)) return `Brakuje środków (${zlT(koszt)}).`;
  k.kasa -= koszt;
  if (dyn.limit != null) dyn.limit -= szt;
  const p = pozycja(s, id, st);
  p.aktywny = true;
  const dzien = o.dzien ?? st.dzien;
  p.dostawy.push({ szt, dzien: dzien + Math.max(1, sz.dostawa), koszt: jedn });
  if (st.producent && sz.koszulka && sz.koszulka !== "kibica" && sz.koszulka !== "retro") st.flagi[`zam-kosz-${s.sezon}`] = (st.flagi[`zam-kosz-${s.sezon}`] ?? 0) + szt;
  return null;
}

/** Przyjęcie dostaw, które dotarły. */
export function przyjmijDostawy(s: StanGry, st: StanSklepuKibica, dzien: number): string[] {
  const out: string[] = [];
  for (const p of Object.values(st.magazyn)) {
    if (!p.dostawy.length) continue;
    const gotowe = p.dostawy.filter((x) => x.dzien <= dzien);
    if (!gotowe.length) continue;
    p.dostawy = p.dostawy.filter((x) => x.dzien > dzien);
    for (const g of gotowe) {
      p.wkladka = (p.wkladka * p.stan + g.koszt * g.szt) / Math.max(1, p.stan + g.szt);
      p.stan += g.szt;
      const sz = szablonPozycji(st, p.id);
      if (sz?.sezonowy) p.rocznik = s.sezon;
      if (sz && (sz.kat === "limitowane" || g.szt >= 500)) out.push(`📦 Dotarła dostawa: ${nazwaProduktu(s, sz)} — ${g.szt} szt.`);
    }
  }
  return out;
}

// ——— nazwy ———

export function nazwaProduktu(s: StanGry, sz: SzablonProduktu, p?: PozycjaMagazynu): string {
  const k = mojKlub(s);
  const sez = p?.rocznik ?? s.sezon;
  const st = stanSklepuKibica(s);
  const przyd = przydomekKlubu(s) ?? k.nazwa;
  return sz.nazwa
    .replace("{K}", k.nazwa).replace("{M}", k.miasto).replace("{P}", przyd)
    .replace("{S}", `${sez}/${String(sez + 1).slice(2)}`).replace("{R}", String(sez + 1))
    .replace("{Ma}", maskotkaKlubu(s, st) ?? "maskotka");
}

export const wiad = (s: StanGry, tekst: string) => {
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
  przytnijSkrzynke(s);
};
export function zdarzenie(st: StanSklepuKibica, dzien: number, tekst: string) {
  st.zdarzenia.unshift({ dzien, tekst });
  if (st.zdarzenia.length > 80) st.zdarzenia.length = 80;
}
export { zlT };
export type { KategoriaProduktu };
