// Łatka 2.1.18 — LUDZIE MECZU (L2): każda osoba przy meczu ma unikalne, stałe DNA zapisane w grze — wygląd, charakter i zachowanie.
// Tożsamość pochodzi z REJESTRU ŚWIATA (stadion klubu gospodarza albo jego miasto), nigdy z pary klubów: ten sam steward
// na tym samym stadionie to ta sama osoba bez względu na rywala, dzień i tryb kariery.
//   • stadion (zakres „k:<klubId>”): stewardzi (kierownik ochrony i 4 etatowych z ludzieSwiata + reszta służby), ratownicy,
//     podający piłki (juniorzy akademii 11–17 lat), osoba w stroju maskotki, goście VIP loży, ultrasi (4 z ludzieSwiata + reszta);
//   • miasto (zakres „m:<miasto>”): policjanci (4 z ludzieSwiata + oddział), policja konna, strażacy PSP, fotoreporterzy;
//   • kibice na trybunach: DNA z miejsca (kibice.ts — bijekcja, blok stadionu unikalny w rejestrze).
// Zapis: s.ludzieMeczu (klucz, DNA, rok urodzenia, płeć, pokolenie); imię i nazwisko z klucza (osobaZKlucza), charakter z klucza,
// zachowanie z DNA — po wczytaniu zapisu identyczne. Unikalność: DNA omija zajęte w świecie (zajeteDna), osoby rejestru,
// bloki kibiców i sygnatury wyglądu (profilWygladu) — przy kolizji kolejne DNA z klucza, zapisane na stałe.
// JEDEN SILNIK: moduł nie zna trybu gry; obsadzanie woła ludzieSwiata (zapewnijLudziSwiata / zapewnijLudziKlubu) w obu karierach.
// Deterministycznie: wyłącznie z trwałych kluczy, bez Math.random.
import { dnaOsoby, haszDna, losDna, profilWygladu, zajeteDna, type RolaOsoby } from "../dna";
import { osobaZKlucza } from "../generatorRozmow/osobowosc";
import { osobaSwiata, zakresKlubu, zakresMiasta } from "../ludzieSwiata/odczyt";
import type { FunkcjaSwiata, OsobaSwiata, StanLudziSwiata } from "../ludzieSwiata/typy";
import type { StanGry } from "../types";
import { BLOKOW, blokDna, blokStadionu, blokZId, dnaKibicaMiejsca, mieszaj, zapamietajBlok } from "./kibice";
import type { CharakterOsoby, GrupaMeczu, OsobaMeczu, StanLudziMeczu, ZachowanieOsoby, ZapisOsobyMeczu } from "./typy";
export type { GrupaMeczu, OsobaMeczu, StanLudziMeczu, CharakterOsoby, ZachowanieOsoby } from "./typy";
export { dnaKibicaMiejsca, blokStadionu, strefaMiejsca, mieszaj, odmieszaj, blokDna } from "./kibice";
export { zarejestrujDostawceModeluOsoby, jestDostawcaModeluOsoby, modelOsoby, specOsobyMeczu, specKibica, MIEJSCA_DO_PODMIANY, type SpecOsoby, type LodOsoby, type RolaModelu, type DostawcaModeluOsoby } from "./modelOsoby"; // 2.1.20: hak rejestr → model (sesja 5)

interface OpisGrupy {
  zakres: "klub" | "miasto"; /** pula osób (najwięcej widocznych przy boisku — plan otoczenia) */ ile: number; rola: RolaOsoby;
  wiek: [number, number]; kobiety: number; cechy: [string, string, string];
  /** pierwsze miejsca obsadza rejestr ludzi świata (ta sama osoba co w rozmowach i skrzynce) */ zeSwiata?: [FunkcjaSwiata, number][];
}
/** Grupy (KROK 0 — źródła ról w README.md tego katalogu). */
export const GRUPY_MECZU: Record<GrupaMeczu, OpisGrupy> = {
  steward: { zakres: "klub", ile: 30, rola: "steward", wiek: [19, 58], kobiety: 0.12, cechy: ["surowosc", "spokoj", "czujnosc"], zeSwiata: [["kierownikOchrony", 1], ["steward", 4]] },
  ratownik: { zakres: "klub", ile: 4, rola: "inna", wiek: [22, 60], kobiety: 0.35, cechy: ["refleks", "spokoj", "empatia"] },
  podajacy: { zakres: "klub", ile: 8, rola: "junior", wiek: [11, 17], kobiety: 0.2, cechy: ["tempo", "zapal", "uwaga"] },
  maskotka: { zakres: "klub", ile: 1, rola: "inna", wiek: [18, 34], kobiety: 0.3, cechy: ["energia", "humor", "cierpliwosc"] },
  vip: { zakres: "klub", ile: 6, rola: "prezes", wiek: [35, 76], kobiety: 0.25, cechy: ["emocje", "elegancja", "gadatliwosc"] },
  ultras: { zakres: "klub", ile: 8, rola: "kibic", wiek: [17, 40], kobiety: 0.05, cechy: ["zapal", "odwaga", "lojalnosc"], zeSwiata: [["ultras", 4]] },
  policjant: { zakres: "miasto", ile: 18, rola: "policjant", wiek: [22, 52], kobiety: 0.15, cechy: ["stanowczosc", "spokoj", "czujnosc"], zeSwiata: [["policjant", 4]] },
  konny: { zakres: "miasto", ile: 4, rola: "policjant", wiek: [24, 52], kobiety: 0.2, cechy: ["stanowczosc", "spokoj", "jezdziectwo"] },
  strazak: { zakres: "miasto", ile: 6, rola: "inna", wiek: [21, 55], kobiety: 0.06, cechy: ["czujnosc", "spokoj", "refleks"] },
  fotoreporter: { zakres: "miasto", ile: 8, rola: "dziennikarz", wiek: [22, 64], kobiety: 0.25, cechy: ["zapal", "cierpliwosc", "refleks"], zeSwiata: [["fotoreporter", 1]] },
  // 2.1.19: dzieci wyprowadzające piłkarzy (akademia klubu / szkółki partnerskie) — juniorzy: bez prawdziwych twarzy
  eskorta: { zakres: "klub", ile: 22, rola: "junior", wiek: [6, 12], kobiety: 0.35, cechy: ["zapal", "smialosc", "uwaga"] },
};
/**
 * 2.1.19 (L4) — rotacja rejestru: co sezon każdy starzeje się o rok; kto przekroczy górną granicę wieku grupy (junior dorasta,
 * pracownik przechodzi na emeryturę), odchodzi; poza tym odchodzi umowny odsetek osób (zmiana pracy, przeprowadzka — mechanika gry,
 * NIE dane statystyczne). Na miejsce odchodzącego przychodzi nowa osoba (następne pokolenie slotu: nowe DNA, imię, charakter).
 * Losowanie deterministyczne z klucza osoby i sezonu — w każdej z 4 karier ten sam przebieg. Osoby z ludzi świata — ich własna rotacja.
 */
export const ODEJSCIA_ROCZNE: Record<GrupaMeczu, number> = { steward: 0.15, ratownik: 0.08, podajacy: 0, maskotka: 0.1, vip: 0.06, ultras: 0.1, policjant: 0.07, konny: 0.07, strazak: 0.05, fotoreporter: 0.06, eskorta: 0 };
export const LISTA_GRUP = Object.keys(GRUPY_MECZU) as GrupaMeczu[];

const los = (k: string) => losDna(haszDna(k));
const slot = (zakres: string, g: GrupaMeczu, nr: number) => `${zakres}|${g}|${nr}`;
/** Klucz tożsamości osoby rejestru (slot + pokolenie) — trwały, nie zależy od meczu, rywala ani dnia. */
export const kluczOsobyMeczu = (zakres: string, g: GrupaMeczu, nr: number, pok = 0) => `mecz:${g}:${zakres}:${nr}${pok ? `#${pok}` : ""}`;
const zakresGrupy = (s: StanGry, klubId: string, g: GrupaMeczu) => GRUPY_MECZU[g].zakres === "klub" ? zakresKlubu(klubId) : zakresMiasta(s.kluby?.[klubId]?.miasto ?? "");

/** Charakter z klucza tożsamości (cechy 1–20, rozkład zbliżony do normalnego) — stały dla osoby, niezależny od DNA wyglądu. */
export function charakterZKlucza(g: GrupaMeczu, klucz: string): CharakterOsoby {
  const r = los(`${klucz}|charakter`), c: CharakterOsoby = {};
  for (const n of GRUPY_MECZU[g].cechy) c[n] = 1 + Math.min(19, Math.floor(((r() + r() + r()) / 3) * 20));
  return c;
}
const CHODY: ZachowanieOsoby["chod"][] = ["spokojny", "sprezysty", "ciezki", "kolyszacy", "drobny", "zamaszysty"];
/** Zachowanie z DNA (ten sam profil ruchu co w 3D: profilWygladu) — chód, gest, reakcja na gola. */
export function zachowanieZDna(dna: number, rola: RolaOsoby): ZachowanieOsoby {
  const p = profilWygladu(dna, rola);
  const ch = p.ruch.krok > 1.04 && p.ruch.rece > 1.1 ? 5 : p.postura.budowa > 1.15 ? 2 : p.ruch.biodra > 1.2 ? 3 : p.ruch.kadencja > 1.04 ? 1 : p.ruch.krok < 0.95 ? 4 : 0;
  return { chod: CHODY[ch], tempo: Math.round(p.ruch.tempo * 1000) / 1000, gest: p.zwyczaje.rytual % 6, reakcjaGol: (p.zwyczaje.cieszynka + p.zwyczaje.reakcja) % 6 };
}
/** Sygnatura wyglądu (twarz, postura, ruch — zaokrąglone): dwie osoby o tej samej sygnaturze wyglądałyby tak samo. */
export function sygnaturaWygladu(dna: number, rola: RolaOsoby): string {
  const p = profilWygladu(dna, rola);
  const q = (x: number) => Math.round(x * 1000);
  return [...p.twarz.slice(0, 12).map(q), q(p.postura.wzrost), q(p.postura.budowa), q(p.ruch.krok), q(p.ruch.tempo)].join(",");
}
/** Sygnatura profilu osoby (wygląd + charakter + zachowanie) — test unikalności N/N. */
export const sygnaturaProfilu = (o: Pick<OsobaMeczu, "dna" | "grupa" | "charakter" | "zachowanie">) =>
  `${sygnaturaWygladu(o.dna, GRUPY_MECZU[o.grupa].rola)}|${Object.values(o.charakter).join(",")}|${o.zachowanie.chod},${o.zachowanie.gest},${o.zachowanie.reakcjaGol}`;

/** Stan rejestru (leniwie; zły kształt ze starego zapisu → czysty stan). */
export function stanLudziMeczu(s: StanGry): StanLudziMeczu {
  const st = s as StanGry & { ludzieMeczu?: StanLudziMeczu };
  const l = st.ludzieMeczu;
  if (!l || l.wersja !== 1 || typeof l.osoby !== "object" || !l.osoby || typeof l.bloki !== "object" || !l.bloki) st.ludzieMeczu = { wersja: 1, osoby: {}, bloki: {}, zakresy: {} };
  else l.zakresy ??= {};
  return st.ludzieMeczu!;
}
const czytajStan = (s: StanGry) => (s as StanGry & { ludzieMeczu?: StanLudziMeczu }).ludzieMeczu;

/** Pamięć bloków kibiców w module (sceny 3D bez stanu) — po wczytaniu zapisu i obsadzeniu. */
function odswiezBloki(L: StanLudziMeczu) { for (const [k, b] of Object.entries(L.bloki)) zapamietajBlok(k, b); }

// ——— obsadzanie ———
type Kontekst = { zajete: Set<number>; sygn: Set<string>; bloki: Set<number>; /** bloki, w które wpada DNA osób rejestru i ludzi świata */ blokiOsob: Set<number> };
function kontekst(s: StanGry, L: StanLudziMeczu): Kontekst {
  const zajete = zajeteDna(s), sygn = new Set<string>(), bloki = new Set(Object.values(L.bloki));
  for (const [sl, o] of Object.entries(L.osoby)) { zajete.add(o.d); sygn.add(sygnaturaWygladu(o.d, GRUPY_MECZU[sl.split("|")[2] as GrupaMeczu]?.rola ?? "inna")); }
  const LS = (s as StanGry & { ludzieSwiata?: StanLudziSwiata }).ludzieSwiata;
  const blokiOsob = new Set<number>();
  for (const o of Object.values(LS?.osoby ?? {})) { zajete.add(o.dna); blokiOsob.add(blokDna(o.dna)); }
  for (const o of Object.values(L.osoby)) blokiOsob.add(blokDna(o.d));
  return { zajete, sygn, bloki, blokiOsob };
}
function nowyZapis(s: StanGry, K: Kontekst, zakres: string, g: GrupaMeczu, nr: number, pok: number, sezon = s.sezon): ZapisOsobyMeczu {
  const op = GRUPY_MECZU[g];
  const k = kluczOsobyMeczu(zakres, g, nr, pok);
  const os = osobaZKlucza(k, op.kobiety);
  const wiek = op.wiek[0] + Math.floor(los(`${k}|wiek`)() * (op.wiek[1] - op.wiek[0] + 1));
  let d = os.dna >>> 0, i = 0, sg = sygnaturaWygladu(d, op.rola);
  while (K.zajete.has(d) || K.bloki.has(blokDna(d)) || K.sygn.has(sg)) { d = haszDna(`${k}#u${++i}`); sg = sygnaturaWygladu(d, op.rola); }
  K.zajete.add(d); K.sygn.add(sg); K.blokiOsob.add(blokDna(d));
  return { d, r: sezon - wiek, p: os.plec, g: pok };
}
const ileZeSwiata = (g: GrupaMeczu) => (GRUPY_MECZU[g].zeSwiata ?? []).reduce((a, [, n]) => a + n, 0);

/** Blok miejsc kibiców stadionu: unikalny w rejestrze i wolny od DNA osób rejestru i ludzi świata (sonda od bloku z id klubu). */
function przydzielBlok(L: StanLudziMeczu, K: Kontekst, klubId: string): number {
  if (L.bloki[klubId] != null) return L.bloki[klubId];
  let b = blokZId(klubId), i = 0;
  while ((K.bloki.has(b) || K.blokiOsob.has(b)) && i++ < BLOKOW) b = (b + 1) % BLOKOW;
  L.bloki[klubId] = b; K.bloki.add(b); zapamietajBlok(klubId, b);
  return b;
}

/** Czy osoba ze slotu odchodzi w sezonie `y` (wiek ponad granicę grupy albo roczne odejście z klucza i sezonu). */
export function odchodziWSezonie(zakres: string, g: GrupaMeczu, nr: number, o: ZapisOsobyMeczu, y: number): boolean {
  const op = GRUPY_MECZU[g];
  if (y - o.r > op.wiek[1]) return true;
  return ODEJSCIA_ROCZNE[g] > 0 && los(`${kluczOsobyMeczu(zakres, g, nr, o.g)}|odejscie|${y}`)() < ODEJSCIA_ROCZNE[g];
}
/** Rotacja zakresu (klub albo miasto) rok po roku od ostatniej rotacji do bieżącego sezonu. Zwraca liczbę zmian. */
function rotujZakres(s: StanGry, L: StanLudziMeczu, K: Kontekst, zakres: string, rodzaj: "klub" | "miasto"): number {
  const rot = (L.rotacja ??= {}), od = rot[zakres] ?? L.zakresy[zakres] ?? s.sezon; let n = 0;
  for (let y = od + 1; y <= s.sezon; y++) {
    let odeszli = 0;
    for (const g of LISTA_GRUP) { const op = GRUPY_MECZU[g]; if (op.zakres !== rodzaj) continue;
      for (let nr = ileZeSwiata(g); nr < op.ile; nr++) { const sl = slot(zakres, g, nr), o = L.osoby[sl];
        if (o && odchodziWSezonie(zakres, g, nr, o, y)) { L.osoby[sl] = nowyZapis(s, K, zakres, g, nr, o.g + 1, y); odeszli++; } } }
    const kr = (L.kronika ??= {}), k = `${zakres}@${y}`; kr[k] = [odeszli, odeszli]; n += odeszli;
  }
  rot[zakres] = Math.max(od, s.sezon);
  return n;
}

/**
 * Obsadza rejestr stadionu klubu i jego miasta (raz; potem trwały). 2.1.19 (L4): co sezon rotacja wszystkich grup — starzenie,
 * odejścia (wiek, umowny odsetek), nowe osoby na zwolnionych miejscach; brakujące sloty nowych grup — dopełniane. Zwraca liczbę nowych osób.
 */
export function obsadzStadion(s: StanGry, klubId: string): number {
  const kl = s.kluby?.[klubId]; if (!kl) return 0;
  const L = stanLudziMeczu(s);
  const zk = zakresKlubu(klubId), zm = zakresMiasta(kl.miasto ?? "");
  const brak = L.zakresy[zk] == null || L.zakresy[zm] == null || L.bloki[klubId] == null;
  const doRotacji = !brak && ((L.rotacja?.[zk] ?? L.zakresy[zk]) < s.sezon || (L.rotacja?.[zm] ?? L.zakresy[zm]) < s.sezon);
  const brakSlotow = !brak && LISTA_GRUP.some((g) => !L.osoby[slot(GRUPY_MECZU[g].zakres === "klub" ? zk : zm, g, GRUPY_MECZU[g].ile - 1)]);
  if (!brak && !doRotacji && !brakSlotow) { zapamietajBlok(klubId, L.bloki[klubId]); return 0; }
  const K = kontekst(s, L);
  let n = 0;
  przydzielBlok(L, K, klubId);
  if (L.zakresy[zk] != null) n += rotujZakres(s, L, K, zk, "klub");
  if (L.zakresy[zm] != null) n += rotujZakres(s, L, K, zm, "miasto");
  for (const g of LISTA_GRUP) {
    const op = GRUPY_MECZU[g], zakres = op.zakres === "klub" ? zk : zm;
    for (let nr = ileZeSwiata(g); nr < op.ile; nr++) {
      const sl = slot(zakres, g, nr); if (L.osoby[sl]) continue;
      L.osoby[sl] = nowyZapis(s, K, zakres, g, nr, 0); n++;
    }
  }
  L.zakresy[zk] ??= s.sezon; L.zakresy[zm] ??= s.sezon; (L.rotacja ??= {})[zk] ??= s.sezon; L.rotacja[zm] ??= s.sezon;
  return n;
}
/** 2.1.19 (L4): nowy sezon — rotacja rejestrów wszystkich obsadzonych stadionów (te same wyniki niezależnie od chwili wywołania). */
export function ludzieMeczuNowySezon(s: StanGry): number {
  const L = czytajStan(s); if (!L) return 0; let n = 0;
  for (const klubId of Object.keys(L.bloki)) { try { n += obsadzStadion(s, klubId); } catch { /* klub spoza świata */ } }
  return n;
}
/** Po wczytaniu zapisu: bloki kibiców do pamięci modułu (sceny 3D). */
export function wczytajLudziMeczu(s: StanGry): void { const L = czytajStan(s); if (L?.bloki) odswiezBloki(L); }

// ——— odczyt ———
function zLudziSwiata(s: StanGry, klubId: string, g: GrupaMeczu, nr: number): OsobaSwiata | undefined {
  let i = nr;
  for (const [f, n] of GRUPY_MECZU[g].zeSwiata ?? []) { if (i < n) return osobaSwiata(s, klubId, f, i); i -= n; }
  return undefined;
}
const KOBIETY_SWIATA: Record<string, number> = { kierownikOchrony: 0.08, steward: 0.1, ultras: 0.05, policjant: 0.15, fotoreporter: 0.2 }; // jak FUNKCJE_SWIATA (ludzieSwiata)
/** Klucz osoby ludzi świata, gdy rejestr jeszcze jej nie ma (klub spoza ligi gracza): pokolenie 0 — ten sam, który nada rejestr. */
function kluczSwiataGen0(s: StanGry, klubId: string, g: GrupaMeczu, nr: number): string | undefined {
  let i = nr;
  for (const [f, n] of GRUPY_MECZU[g].zeSwiata ?? []) {
    if (i < n) { const z = f === "policjant" || f === "fotoreporter" || f === "rzecznikPolicji" ? zakresMiasta(s.kluby?.[klubId]?.miasto ?? "") : zakresKlubu(klubId); return `swiat:${f}:${z}:${i}`; }
    i -= n;
  }
  return undefined;
}

/** Osoba nr `nr` grupy przy meczu na stadionie klubu (z rejestru; brak rejestru — ta sama osoba z klucza pokolenia 0, bez zapisu). */
export function osobaMeczu(s: StanGry, klubId: string, g: GrupaMeczu, nr: number): OsobaMeczu {
  const op = GRUPY_MECZU[g], zakres = zakresGrupy(s, klubId, g), n = ((nr % op.ile) + op.ile) % op.ile;
  const sw = zLudziSwiata(s, klubId, g, n);
  if (sw) return { id: sw.id, klucz: sw.klucz, grupa: g, zakres, nr: n, imie: sw.imie, nazwisko: sw.nazwisko, plec: sw.plec, wiek: sw.wiek, dna: sw.dna, charakter: charakterZKlucza(g, sw.klucz), zachowanie: zachowanieZDna(sw.dna, op.rola), junior: sw.wiek < 18, zeSwiata: true };
  let z = czytajStan(s)?.osoby[slot(zakres, g, n)];
  let kz = z ? kluczOsobyMeczu(zakres, g, n, z.g) : "";
  if (!z) {
    const k0 = kluczSwiataGen0(s, klubId, g, n);
    if (k0) { const o = osobaZKlucza(k0, KOBIETY_SWIATA[k0.split(":")[1]] ?? 0.15); return { id: `ls?:${haszDna(`${k0}|${zakres}`).toString(36)}`, klucz: k0, grupa: g, zakres, nr: n, imie: o.imie, nazwisko: o.nazwisko, plec: o.plec, wiek: Math.max(op.wiek[0], Math.min(op.wiek[1], o.wiek)), dna: o.dna, charakter: charakterZKlucza(g, k0), zachowanie: zachowanieZDna(o.dna, op.rola), junior: false, zeSwiata: true }; }
    const k = kluczOsobyMeczu(zakres, g, n), o = osobaZKlucza(k, op.kobiety);
    z = { d: o.dna, r: s.sezon - (op.wiek[0] + Math.floor(los(`${k}|wiek`)() * (op.wiek[1] - op.wiek[0] + 1))), p: o.plec, g: 0 }; kz = k;
  }
  const o = osobaZKlucza(kz, op.kobiety), wiek = s.sezon - z.r;
  return { id: `lm:${haszDna(kz).toString(36)}`, klucz: kz, grupa: g, zakres, nr: n, imie: o.imie, nazwisko: o.nazwisko, plec: z.p, wiek, dna: z.d, charakter: charakterZKlucza(g, kz), zachowanie: zachowanieZDna(z.d, op.rola), junior: wiek < 18, zeSwiata: false };
}
/** `ile` pierwszych osób grupy (kolejność stała: najpierw etatowi z ludzi świata). */
export const osobyGrupy = (s: StanGry, klubId: string, g: GrupaMeczu, ile = GRUPY_MECZU[g].ile) => Array.from({ length: Math.max(0, Math.min(ile, GRUPY_MECZU[g].ile)) }, (_, i) => osobaMeczu(s, klubId, g, i));

/** Wszyscy ludzie rejestru przy meczu na stadionie klubu (pełne pule wszystkich grup). */
export function ludzieStadionu(s: StanGry, klubId: string): OsobaMeczu[] { return LISTA_GRUP.flatMap((g) => osobyGrupy(s, klubId, g)); }

/**
 * Kibice meczu (wirtualne miejsca: `ile` kibiców rozłożonych po strefach jak w 3D) z wykluczeniem DNA osób meczu (`zajete`):
 * miejsce, którego DNA wypadłoby na DNA zawodnika, sędziego czy stewarda, dostaje DNA z zarezerwowanej strefy bloku stadionu.
 */
export function dnaKibicowMeczu(klubId: string, ile: number, zajete?: Set<number>): number[] {
  const STR: [string, 0 | 1][] = [["S", 0], ["N", 0], ["W", 0], ["E", 0], ["S", 1], ["N", 1], ["W", 1], ["E", 1], ["X", 0], ["X", 1]];
  const out: number[] = [], zam = { n: 0 };
  for (let i = 0; i < ile; i++) { const [t, g] = STR[i % STR.length]; out.push(dnaKibicaBez(klubId, t, g, Math.floor(i / STR.length), zajete, zam)); }
  return out;
}
/** DNA kibica z miejsca z wykluczeniem zajętych (osoby meczu) — zamiennik z zarezerwowanej strefy 15 bloku (licznik w `zam`). */
export function dnaKibicaBez(klubId: string, trybuna: string, gora: 0 | 1 | number, nr: number, zajete?: Set<number>, zam: { n: number } = { n: 0 }): number {
  let d = dnaKibicaMiejsca(klubId, trybuna, gora, nr);
  if (zajete) while (zajete.has(d)) d = mieszaj(((blokStadionu(klubId) & 0xfff) << 20) | (15 << 16) | (zam.n++ & 0xffff));
  return d;
}

/** 2.1.19: WYJAZDOWICZ klubu (kibice gości w sektorze gości): ci sami ludzie, co w młynie na własnym stadionie klubu (dolna trybuna
 *  za bramką — strefa W, kolejne miejsca od 0). Na każdym wyjeździe ten sam rdzeń (nr 0, 1, 2…), unikalny w meczu: blok stadionu gości
 *  jest inny niż blok gospodarzy (rejestr), a zajęte DNA (piłkarze, sztab, służby) są pomijane — wtedy następny wyjazdowicz z listy. */
export function dnaWyjazdowiczaBez(klubId: string, odNr: number, zajete?: Set<number>): { dna: number; nr: number } {
  let nr = odNr, d = dnaKibicaMiejsca(klubId, "W", 0, nr);
  if (zajete) while (zajete.has(d) && nr < odNr + 64) d = dnaKibicaMiejsca(klubId, "W", 0, ++nr);
  return { dna: d, nr };
}

// ——— wpływ charakteru na grę (tylko tam, gdzie pozwalają przepisy — README, KROK 0) ———
/**
 * Styl służby porządkowej stadionu: surowość kierownika ds. bezpieczeństwa (ustawa o bezpieczeństwie imprez masowych:
 * art. 6 ust. 1 pkt 2 — kierownik i służby; art. 20 — uprawnienia: sprawdzanie uprawnień do udziału, przeglądanie bagaży
 * i odzieży, polecenia porządkowe, ujęcie). Surowy kierownik egzekwuje kontrolę przy wejściu i reaguje szybciej (race,
 * wtargnięcia), pobłażliwy — odwrotnie. Działa przez ISTNIEJĄCY mechanizm: jakość ochrony w planie zabezpieczenia
 * (ryzyko incydentu i szansa szybkiego opanowania). Bez nowych kar. Tylko impreza masowa (jest kierownik i licencjonowana służba).
 */
export function stylSluzbPorzadkowych(s: StanGry, klubId: string): { surowosc: number; korektaJakosci: number; kierownik: string } {
  const sw = osobaSwiata(s, klubId, "kierownikOchrony", 0);
  const klucz = sw?.klucz ?? `swiat:kierownikOchrony:${zakresKlubu(klubId)}:0`;
  const surowosc = charakterZKlucza("steward", klucz).surowosc;
  return { surowosc, korektaJakosci: Math.round(((surowosc - 10.5) / 9.5) * 0.05 * 1000) / 1000, kierownik: klucz };
}
/** Postawa policjanta w scenie (spokojny / stanowczy) — tylko zachowanie 3D (ustawienie kordonu, tempo reakcji), bez wpływu na wynik. */
export const postawaPolicji = (o: Pick<OsobaMeczu, "charakter">): "spokojna" | "stanowcza" => ((o.charakter.stanowczosc ?? 10) >= 11 ? "stanowcza" : "spokojna");
/**
 * Taktyka dowódcy zabezpieczenia policji przy zadymie (deeskalacja / siła) — z charakteru (stanowczość) dowódcy z komendy miasta
 * gospodarza (pierwszy policjant rejestru). Zastępuje dotychczasowy rzut monetą w ISTNIEJĄCYM mechanizmie zadymy (zadyma.ts);
 * dobór środków należy do dowódcy (ustawa o środkach przymusu bezpośredniego — zasada proporcjonalności). Bez nowych kar.
 */
export function taktykaPolicji(s: StanGry, klubId: string): "deeskalacja" | "sila" {
  return postawaPolicji(osobaMeczu(s, klubId, "policjant", 0)) === "stanowcza" ? "sila" : "deeskalacja";
}

/** 2.1.19: zapasowa obsada sędziowska (gdy mecz nie ma obsady z kolegium — np. sparing, mecz poza terminarzem): stałe osoby
 *  okręgu miasta gospodarza (te same na każdym takim meczu w tym mieście), NIGDY z pary klubów. Rola: główny, asystenci, techniczny. */
export function dnaSedziegoZapasowego(s: StanGry, klubIdGosp: string, rola: "glowny" | "as1" | "as2" | "tech"): number {
  const z = zakresMiasta(s.kluby?.[klubIdGosp]?.miasto ?? "") || zakresKlubu(klubIdGosp);
  return dnaOsoby("sedzia", `okreg:${z}:${rola}`);
}
