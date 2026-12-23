// PULA KOMENTATORÓW ŚWIATA GRY (K3 + K4): ~400 wymyślonych Polaków w stałych miejscach pracy („slotach”) według sekcji 4 planu:
//  • zawodowi 12 duetów (II liga i wyżej, STS PP, Superpuchar, UEFA, kadra seniorów),
//  • regionalni 2 duety na każde z 16 województw (III–V liga, okręgówka, wojewódzkie PP),
//  • lokalni 9 duetów na województwo (klasy A–C) — duet klubu dobierany z jego województwa, nigdy „obcy”,
//  • młodzież 5, futsal 3, plaża 2 duety.
// Zapis w stanie gry (s.komentatorzy): tożsamość, DNA, słownik, kariera, pamięć meczów duetu i typy ekspertów.
// Kariery (przełom sezonu): wiek +1, emerytura, odejścia; wolne miejsce zawodowe zajmuje najlepszy regionalny, regionalne —
// najlepszy lokalny z tego województwa, lokalne — nowa osoba; wolne miejsce eksperta najpierw dostaje EMERYTOWANY ZAWODNIK
// z naszego świata (s.emerytury), którego poziom kariery pasuje do grupy (Ekstraklasa–II liga → zawodowi, III liga–okręgówka →
// regionalni, niżej → lokalni). Prawdziwe osoby z danych gry odpadają (filtr), więc byli piłkarze to tylko osoby generowane.
//
// JEDEN SILNIK, BEZ HOOKÓW W SILNIKU: stan powstaje leniwie przy pierwszym użyciu, a zaległe przełomy sezonu nadrabia się przy
// odczycie (sezon w stanie < s.sezon). Wszystko deterministyczne (klucze slotów + sezon, bez zegara), więc kariera menedżera
// i zawodnika, mecz symulowany i grany mają te same osoby. Emerytury brane tylko z sezonów zakończonych (sezon < bieżący) —
// wynik nie zależy od dnia, w którym ktoś otworzył mecz. Stare zapisy bez s.komentatorzy działają (stan tworzy się sam).
import { zarejestrujZrodloOsob } from "../../../engine/osobyGenerowane/indeks";
import { haszDna } from "../../../engine/dna";
import { wojKlubu } from "../../../engine/regiony";
import { Los } from "../../../engine/generatorSwiata/los";
import { IMIONA_M_MLODE, IMIONA_M_SREDNIE, IMIONA_M_STARE } from "../../../engine/generatorSwiata/slowniki";
import { czyPrawdziwaOsobaMediow } from "./prawdziwi";
import { nowyZapis, osobaZZapisu, pusteZajete, zajmij, type ZajeteWPuli, type ZapisKomentatora } from "./osoby";
import { grupaSzczebla, profilMeczu } from "./profile";
import { kluczDuetu, skladKomentarza } from "./przydzial";
import { szczebelLigi } from "./szczebel";
import type { DuetKomentatorow, GrupaKomentatorow, MeczDoPrzydzialu, RolaKomentatora, WagaMeczu } from "./typy";

export const WOJEWODZTWA = ["dolnośląskie", "kujawsko-pomorskie", "lubelskie", "lubuskie", "łódzkie", "małopolskie", "mazowieckie", "opolskie",
  "podkarpackie", "podlaskie", "pomorskie", "śląskie", "świętokrzyskie", "warmińsko-mazurskie", "wielkopolskie", "zachodniopomorskie"] as const;
/** Liczba duetów w grupie (na województwo dla regionalnych i lokalnych). */
export const DUETY: Record<GrupaKomentatorow, number> = { zawodowi: 12, regionalni: 2, lokalni: 9, mlodziez: 5, futsal: 3, plaza: 2 };
const PER_WOJ = new Set<GrupaKomentatorow>(["regionalni", "lokalni"]);

/** Pamięć meczu duetu (tylko liczby z silnika: wynik końcowy; typ eksperta z przerwy i czy się sprawdził). */
export interface PamiecMeczu { s: number; d: string; g: string; w: string; typ?: "1" | "X" | "2"; ok?: boolean }
export interface OdejscieKomentatora { id: string; imie: string; nazwisko: string; sezon: number; powod: "emerytura" | "zmiana pracy" | "awans"; grupa: GrupaKomentatorow }
export interface StanKomentatorow {
  wersja: 1;
  /** sezon, do którego nadrobiono przełomy */
  sezon: number;
  osoby: Record<string, ZapisKomentatora>;
  /** slot „grupa|woj|nr|rola” → id osoby */
  sloty: Record<string, string>;
  /** pamięć duetu: „idSpr|idEks” → ostatnie mecze (najnowsze na końcu) */
  pamiec: Record<string, PamiecMeczu[]>;
  /** typy ekspertów w sezonie: id → [trafione, wszystkie, sezon] */
  typy: Record<string, [number, number, number]>;
  /** id emerytowanych zawodników, którzy już zostali komentatorami */
  byli: string[];
  odeszli: OdejscieKomentatora[];
}

const slot = (g: GrupaKomentatorow, woj: string, nr: number, r: RolaKomentatora) => `${g}|${woj}|${nr}|${r === "sprawozdawca" ? "s" : "e"}`;
const ROLE: RolaKomentatora[] = ["sprawozdawca", "ekspert"];
/** Wszystkie sloty puli w stałej kolejności (zawodowi najpierw — awanse idą z góry na dół). */
export function wszystkieSloty(): { klucz: string; g: GrupaKomentatorow; woj: string; nr: number; r: RolaKomentatora }[] {
  const out: { klucz: string; g: GrupaKomentatorow; woj: string; nr: number; r: RolaKomentatora }[] = [];
  for (const g of ["zawodowi", "regionalni", "lokalni", "mlodziez", "futsal", "plaza"] as GrupaKomentatorow[])
    for (const woj of PER_WOJ.has(g) ? WOJEWODZTWA : ["pl"]) for (let nr = 0; nr < DUETY[g]; nr++) for (const r of ROLE) out.push({ klucz: slot(g, woj, nr, r), g, woj, nr, r });
  return out;
}
export const ROZMIAR_PULI = wszystkieSloty().length;

interface SwiatPuli { sezon: number; emerytury?: { id: string; imie: string; nazwisko: string; dna?: number; wiek: number; poz: string; klub: string; klubId: string; poziom: number; sezon: number; mecze: number; doSztabu?: string }[]; ligi?: { poziom: number; nazwa: string }[]; kluby?: Record<string, unknown>; ludzieSwiata?: { osoby?: Record<string, { imie?: string; nazwisko?: string; dna?: number }> }; zawodnicy?: Record<string, { imie?: string; nazwisko?: string; dna?: number }>; trener?: string }

/** Polskie imię męskie z puli gry (ekspert-były zawodnik musi być Polakiem: komentarz po polsku, wymyśleni Polacy). */
const IMIONA_PL = new Set<string>([...IMIONA_M_STARE, ...IMIONA_M_SREDNIE, ...IMIONA_M_MLODE]);
export const polskiBylyZawodnik = (imie: string, nazwisko: string) => IMIONA_PL.has(imie) && /^[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+(?:-[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+)?$/.test(nazwisko) && !/(?:v|x|q|ow|th|sson|sen|ic|ić|ez)$/.test(nazwisko);
/** Inne źródła osób świata (np. spikerzy stadionowi z innego modułu): rejestrują się tu, by komentator nie powtórzył ich imienia
 *  z nazwiskiem ani DNA. Zwracają pełne imiona i DNA osób danego stanu gry. */
type ZrodloOsob = (s: object) => Iterable<{ imie?: string; nazwisko?: string; dna?: number }>;
const ZRODLA: ZrodloOsob[] = [];
/** Źródło osób spoza tej puli (np. spikerzy) — liczy się w unikalności komentatorów i w barierze świata (osobyGenerowane/indeks). */
export function zarejestrujOsobySwiata(f: ZrodloOsob) { if (!ZRODLA.includes(f)) { ZRODLA.push(f); zarejestrujZrodloOsob((s) => f(s as SwiatPuli)); } }
/** Osoby świata (zawodnicy, trenerzy klubów i gracza, ludzie świata, zarejestrowane źródła) do sprawdzenia unikalności. */
export function osobySwiata(s: SwiatPuli): { imie?: string; nazwisko?: string; dna?: number }[] {
  const out: { imie?: string; nazwisko?: string; dna?: number }[] = [...Object.values(s.zawodnicy ?? {}), ...Object.values(s.ludzieSwiata?.osoby ?? {})];
  for (const k of Object.values(s.kluby ?? {}) as { trenerImie?: string; trenerNazwisko?: string; trenerDna?: number }[]) if (k?.trenerNazwisko) out.push({ imie: k.trenerImie, nazwisko: k.trenerNazwisko, dna: k.trenerDna });
  if (s.trener) { const [imie, ...n] = s.trener.trim().split(/\s+/); out.push({ imie, nazwisko: n.join(" ") }); }
  for (const f of ZRODLA) { try { out.push(...f(s)); } catch { /* źródło nie może zatrzymać puli */ } }
  return out;
}
function zajeteSwiata(s: SwiatPuli, z: ZajeteWPuli) {
  for (const o of osobySwiata(s)) {
    if (o.imie && o.nazwisko) { const k = `${o.imie} ${o.nazwisko}`; z.swiat.set(k, (z.swiat.get(k) ?? 0) + 1); }
    if (o.dna != null) z.dnaSwiata.add(o.dna >>> 0);
  }
  return z;
}
const zajeteStanu = (s: SwiatPuli, st: StanKomentatorow): ZajeteWPuli => { const z = zajeteSwiata(s, pusteZajete()); for (const id of Object.values(st.sloty)) { const o = st.osoby[id]; if (o) zajmij(z, o); } return z; };

/** Emerytowany zawodnik naszego świata pasujący do grupy (zakończył karierę przed `sezon`, nie prawdziwy, nie w sztabie). */
function bylyDoGrupy(s: SwiatPuli, st: StanKomentatorow, g: GrupaKomentatorow, sezon: number, zaj: ZajeteWPuli, klucz: string, woj?: string) {
  if (g === "mlodziez" || g === "futsal" || g === "plaza") return undefined;
  const lista = (s.emerytury ?? []).filter((e) => e.sezon < sezon && !e.doSztabu && e.mecze >= 30 && !st.byli.includes(e.id) && !zaj.osoby.has(`${e.imie} ${e.nazwisko}`) && (zaj.swiat.get(`${e.imie} ${e.nazwisko}`) ?? 0) <= 1
    && polskiBylyZawodnik(e.imie, e.nazwisko) && !czyPrawdziwaOsobaMediow(e.imie, e.nazwisko) && (!woj || wojBylego(s, e.klubId) === woj) && grupaSzczebla(szczebelLigi(s.ligi?.find((l) => l.poziom === e.poziom)?.nazwa, e.poziom)) === g && (e.dna == null || !zaj.dna.has(e.dna >>> 0)) && !!e.klubId);
  if (!lista.length) return undefined;
  // deterministycznie: najbardziej zasłużony (mecze), remis — hasz klucza
  lista.sort((a, b) => b.mecze - a.mecze || (haszDna(`${klucz}|${a.id}`) - haszDna(`${klucz}|${b.id}`)));
  return lista[0];
}

/** Województwo klubu, w którym zawodnik skończył karierę (regionalny i lokalny ekspert — „swój” z regionu). */
function wojBylego(s: SwiatPuli, klubId: string): string | undefined {
  const k = s.kluby?.[klubId]; if (!k) return undefined;
  try { return wojKlubu(k as Parameters<typeof wojKlubu>[0]); } catch { return undefined; }
}

/** Nowa osoba na slot: ekspert — najpierw emerytowany zawodnik świata, inaczej wymyślona osoba z klucza slotu i sezonu. */
function obsadz(s: SwiatPuli, st: StanKomentatorow, sl: { klucz: string; g: GrupaKomentatorow; woj: string; r: RolaKomentatora }, sezon: number, zaj: ZajeteWPuli, pok: number): ZapisKomentatora {
  const woj = sl.woj === "pl" ? undefined : sl.woj;
  if (sl.r === "ekspert") {
    const e = bylyDoGrupy(s, st, sl.g, sezon, zaj, sl.klucz, woj);
    if (e) {
      st.byli.push(e.id);
      return nowyZapis(sl.klucz, "ekspert", sl.g, sezon, { woj, zaj, byly: { imie: e.imie, nazwisko: e.nazwisko, dna: e.dna, wiek: e.wiek + Math.max(0, sezon - e.sezon), bramkarz: e.poz === "BR", dane: { zid: e.id, klubId: e.klubId, klub: e.klub, poziom: e.poziom, mecze: e.mecze, sezon: e.sezon } } });
    }
  }
  // partner z duetu: inne imię i nazwisko (napisy, rozmowa)
  const partner = st.osoby[st.sloty[sl.klucz.replace(/\|[se]$/, sl.r === "sprawozdawca" ? "|e" : "|s")]];
  return nowyZapis(`${sl.klucz}@${pok}`, sl.r, sl.g, sezon, { woj, zaj, zajete: partner ? new Set([partner.imie, partner.nazwisko]) : undefined });
}

/** Stan puli (tworzony leniwie; zaległe przełomy sezonu nadrabiane). Stary zapis bez pola → nowa pula od bieżącego sezonu. */
export function stanKomentatorow(s: SwiatPuli & object): StanKomentatorow {
  const x = s as { komentatorzy?: StanKomentatorow };
  let st = x.komentatorzy;
  if (!st || st.wersja !== 1 || typeof st.osoby !== "object" || typeof st.sloty !== "object") {
    st = { wersja: 1, sezon: s.sezon, osoby: {}, sloty: {}, pamiec: {}, typy: {}, byli: [], odeszli: [] };
    const zaj = zajeteSwiata(s, pusteZajete());
    for (const sl of wszystkieSloty()) { const o = obsadz(s, st, sl, s.sezon, zaj, 0); st.osoby[o.id] = o; st.sloty[sl.klucz] = o.id; }
    x.komentatorzy = st;
  }
  st.pamiec ??= {}; st.typy ??= {}; st.byli ??= []; st.odeszli ??= [];
  while (st.sezon < s.sezon) przelomSezonuKomentatorow(s, st, st.sezon + 1);
  return st;
}

/** Ocena osoby do awansu: warsztat (wiedza, dokładność) + staż; młodsi mają pierwszeństwo przy remisie. */
const ocena = (o: ZapisKomentatora, sezon: number) => { const p = osobaZZapisu(o, sezon); return p.cechy.wiedzaTaktyczna + p.cechy.dokladnosc + p.cechy.wiedzaHistoryczna + Math.min(8, sezon - o.od) - Math.max(0, p.wiek - 55) * 0.5; };

/** Przełom sezonu (K4): emerytury i odejścia, awanse lokalny → regionalny → zawodowy, nowi komentatorzy. */
export function przelomSezonuKomentatorow(s: SwiatPuli, st: StanKomentatorow, sezon: number) {
  const sloty = wszystkieSloty();
  // 1) odejścia
  for (const sl of sloty) {
    const id = st.sloty[sl.klucz], o = id ? st.osoby[id] : undefined; if (!o) continue;
    const wiek = sezon - o.rokUr, L = new Los("komentator-odejscie", o.id, sezon);
    const granica = o.rola === "sprawozdawca" ? 66 : 71;
    const emerytura = wiek >= granica + 4 || (wiek >= granica && L.szansa(0.35));
    const zmiana = !emerytura && L.szansa(0.035);
    if (emerytura || zmiana) { st.odeszli.push({ id: o.id, imie: o.imie, nazwisko: o.nazwisko, sezon, powod: emerytura ? "emerytura" : "zmiana pracy", grupa: o.grupa }); delete st.sloty[sl.klucz]; }
  }
  if (st.odeszli.length > 120) st.odeszli.splice(0, st.odeszli.length - 120);
  // 2) awanse z góry na dół: wolny slot zawodowy ← najlepszy regionalny tej roli; regionalny ← najlepszy lokalny z tego województwa
  const zaj = zajeteStanu(s, st);
  const wolneDoAwansu = (g: GrupaKomentatorow, woj: string | undefined, r: RolaKomentatora) => sloty.filter((x) => x.g === g && x.r === r && (!woj || x.woj === woj) && st.sloty[x.klucz])
    .map((x) => ({ x, o: st.osoby[st.sloty[x.klucz]] })).filter(({ o }) => !!o && sezon - o.rokUr < 63 && sezon - o.od >= 2);
  for (const sl of sloty) {
    if (st.sloty[sl.klucz] || (sl.g !== "zawodowi" && sl.g !== "regionalni")) continue;
    // ekspert: emerytowany zawodnik z poziomu tej grupy ma pierwszeństwo przed awansem
    if (sl.r === "ekspert") { const e = bylyDoGrupy(s, st, sl.g, sezon, zaj, sl.klucz, sl.woj === "pl" ? undefined : sl.woj); if (e) { const o = obsadz(s, st, sl, sezon, zaj, sezon); st.osoby[o.id] = o; st.sloty[sl.klucz] = o.id; continue; } }
    const kand = wolneDoAwansu(sl.g === "zawodowi" ? "regionalni" : "lokalni", sl.g === "regionalni" ? sl.woj : undefined, sl.r).sort((a, b) => ocena(b.o, sezon) - ocena(a.o, sezon) || a.x.klucz.localeCompare(b.x.klucz));
    const k = kand[0];
    if (!k) continue;
    delete st.sloty[k.x.klucz];
    st.odeszli.push({ id: k.o.id, imie: k.o.imie, nazwisko: k.o.nazwisko, sezon, powod: "awans", grupa: k.o.grupa });
    k.o.grupa = sl.g; k.o.od = sezon; if (sl.woj !== "pl") k.o.woj = sl.woj;
    st.sloty[sl.klucz] = k.o.id;
  }
  // 3) nowi na wolne miejsca (w tym zwolnione awansami)
  for (const sl of sloty) {
    if (st.sloty[sl.klucz]) continue;
    const o = obsadz(s, st, sl, sezon, zaj, sezon);
    st.osoby[o.id] = o; st.sloty[sl.klucz] = o.id;
  }
  // 4) porządek: w zapisie tylko osoby obecne w slotach (odeszłe zostają w archiwum odejść)
  const aktywni = new Set(Object.values(st.sloty));
  for (const id of Object.keys(st.osoby)) if (!aktywni.has(id)) delete st.osoby[id];
  for (const k of Object.keys(st.pamiec)) { const [a, b] = k.split("|"); if (!aktywni.has(a) || !aktywni.has(b)) delete st.pamiec[k]; }
  st.sezon = sezon;
}

/** Województwo slotów grupy dla meczu (regionalni i lokalni — z gospodarza; brak danych → stały hasz klucza). */
const wojSlotu = (g: GrupaKomentatorow, klucz: string, woj: string | undefined) =>
  PER_WOJ.has(g) ? (woj && (WOJEWODZTWA as readonly string[]).includes(woj) ? woj : WOJEWODZTWA[haszDna(`woj|${klucz}`) % WOJEWODZTWA.length]) : "pl";

/** K5: waga meczu — kadra seniorów, UEFA, derby, hit kolejki. Lokalnie zostaje stały duet klubu (plan: „stały duet lokalny”). */
export function wagaMeczu(m: MeczDoPrzydzialu, grupa: GrupaKomentatorow): WagaMeczu | undefined {
  if (grupa !== "zawodowi" && grupa !== "regionalni") return undefined;
  if (m.rozgrywki === "kadra" && grupa === "zawodowi") return "kadra";
  if (m.rozgrywki === "uefa" && grupa === "zawodowi") return "uefa";
  if (m.derby) return "derby";
  if (m.hit) return "hit";
  return undefined;
}

/** K5: duety grupy od najlepszego (warsztat i staż obu osób w sezonie; remis — numer duetu). Stałe w całym sezonie. */
export function rankingDuetow(st: StanKomentatorow, g: GrupaKomentatorow, woj: string, sezon: number): number[] {
  const nr = [...Array(DUETY[g]).keys()];
  const q = (n: number) => { const a = st.osoby[st.sloty[slot(g, woj, n, "sprawozdawca")]], b = st.osoby[st.sloty[slot(g, woj, n, "ekspert")]]; return (a ? ocena(a, sezon) : 0) + (b ? ocena(b, sezon) : 0); };
  const oc = nr.map(q);
  return nr.sort((x, y) => oc[y] - oc[x] || x - y);
}

/** Numer duetu w grupie: zwykle czysty hasz klucza (stały duet gospodarza, niezależny od kolejności oglądania meczów);
 *  K5 — mecz wyróżniony dostaje duet z czołówki rankingu: kadra najlepszy, UEFA jeden z 2 najlepszych, derby i hit jeden z 3
 *  najlepszych (regionalnie — lepszy z 2 duetów województwa). */
function slotyDuetu(st: StanKomentatorow, g: GrupaKomentatorow, klucz: string, woj: string | undefined, waga: WagaMeczu | undefined, sezon: number): [string, string] {
  const w = wojSlotu(g, klucz, woj);
  let nr = haszDna(`duet|${klucz}`) % DUETY[g];
  if (waga) {
    const r = rankingDuetow(st, g, w, sezon), h = haszDna(`waga|${waga}|${klucz}`);
    nr = g === "regionalni" || waga === "kadra" ? r[0] : waga === "uefa" ? r[h % 2] : r[h % 3];
  }
  return [slot(g, w, nr, "sprawozdawca"), slot(g, w, nr, "ekspert")];
}

/** Chemia duetu (K4): stała baza pary + wspólne sezony i wspólne mecze. Nowy duet rozkręca się z czasem. */
export function chemiaDuetu(st: StanKomentatorow, spr: ZapisKomentatora, eks: ZapisKomentatora, sezon: number): number {
  const baza = (haszDna(`chemia|${spr.id}|${eks.id}`) % 1000) / 1000;
  const razem = Math.max(0, sezon - Math.max(spr.od, eks.od)), mecze = st.pamiec[`${spr.id}|${eks.id}`]?.length ?? 0;
  return Math.min(1, baza * 0.6 + Math.min(0.25, razem * 0.06) + Math.min(0.15, mecze * 0.015));
}

/** Duet meczu z puli świata (K3/K4). Zawsze 2 osoby; stałe dla gospodarza i rozgrywek. */
export function duetMeczuSwiata(s: SwiatPuli & object, m: MeczDoPrzydzialu): DuetKomentatorow {
  const st = stanKomentatorow(s);
  const { klucz, grupa, rozgrywki } = kluczDuetu(m);
  const waga = wagaMeczu(m, grupa);
  const [a, b] = slotyDuetu(st, grupa, klucz, m.woj, waga, s.sezon);
  const spr = st.osoby[st.sloty[a]], eks = st.osoby[st.sloty[b]];
  return { klucz, grupa, rozgrywki, profil: profilMeczu(m), sprawozdawca: osobaZZapisu(spr, s.sezon), ekspert: osobaZZapisu(eks, s.sezon), chemia: chemiaDuetu(st, spr, eks, s.sezon), sklad: skladKomentarza(m.poziom, rozgrywki), ...(waga ? { waga } : {}) }; // skład wg realizacji szczebla (sesja 7)
}

/** Pamięć duetu do komentarza: poprzedni mecz tych samych drużyn, licznik meczów gospodarza, typy eksperta w sezonie. */
export function pamiecDuetu(s: SwiatPuli & object, d: DuetKomentatorow, dom: string, gosc: string): { poprzedni?: PamiecMeczu; meczeGospodarza: number; typy?: [number, number] } {
  const st = stanKomentatorow(s), p = st.pamiec[`${d.sprawozdawca.id}|${d.ekspert.id}`] ?? [];
  const poprzedni = [...p].reverse().find((x) => (x.d === dom && x.g === gosc) || (x.d === gosc && x.g === dom));
  const t = st.typy[d.ekspert.id];
  return { poprzedni, meczeGospodarza: p.filter((x) => x.d === dom || x.g === dom).length, typy: t && t[2] === s.sezon ? [t[0], t[1]] : undefined };
}

/** Zapis skomentowanego meczu w pamięci duetu (po końcowym gwizdku) i rozliczenie typu eksperta. Kopia przy zapisie
 *  (copy-on-write): s.komentatorzy dostaje NOWY obiekt z nową pamięcią i typami, stary obiekt (np. w kopii stanu ekranu) się nie zmienia.
 *  Gra zapisuje stan po meczu tak jak inne wyniki dnia (ten sam obiekt stanu, odświeżenie ekranu wywołuje rodzic). */
export function zapamietajMecz(s: SwiatPuli & object, d: DuetKomentatorow, wpis: PamiecMeczu) {
  const st = stanKomentatorow(s), k = `${d.sprawozdawca.id}|${d.ekspert.id}`;
  if (!st.osoby[d.sprawozdawca.id] || !st.osoby[d.ekspert.id]) return; // duet spoza puli (np. tester)
  const pamiec = { ...st.pamiec, [k]: [...(st.pamiec[k] ?? []), wpis].slice(-12) };
  let typy = st.typy;
  if (wpis.typ) { const t = st.typy[d.ekspert.id]; const z: [number, number, number] = t && t[2] === s.sezon ? [t[0], t[1], t[2]] : [0, 0, s.sezon]; z[1]++; if (wpis.ok) z[0]++; typy = { ...st.typy, [d.ekspert.id]: z }; }
  (s as { komentatorzy?: StanKomentatorow }).komentatorzy = { ...st, pamiec, typy };
}
