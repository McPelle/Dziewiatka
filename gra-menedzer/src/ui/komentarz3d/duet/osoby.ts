// Osoba komentatora (K1, K3): wymyślony Polak (imię wg pokolenia, nazwisko z ogólnopolskiej albo regionalnej puli gry),
// stałe DNA, cechy charakteru 1–20, rodowód eksperta, profil mowy i własny słownik (2 powiedzonka + ulubione porównanie).
// Deterministycznie (Los z klucza, bez losowania z zegara): menedżer i zawodnik, mecz symulowany i grany dostają te same osoby.
// Filtr: imię i nazwisko nie mogą należeć do prawdziwego komentatora ani dziennikarza (prawdziwi.ts) ani do prawdziwej
// osoby z danych gry (wspólna bariera osobyGenerowane).
// Zapis (K3/K4, pula.ts): w stanie gry trzymamy tylko ZapisKomentatora (tożsamość, DNA, indeksy słownika, kariera);
// cechy, głos i słowa liczone są z DNA przy odczycie (osobaZZapisu), więc zapis jest mały, a osoba stała z dnia na dzień.
import { haszDna } from "../../../engine/dna";
import { Los } from "../../../engine/generatorSwiata/los";
import { nazwiskoRegionu, nazwiskoZenskie } from "../../../engine/generatorSwiata/osoby";
import { IMIONA_K_MLODE, IMIONA_K_STARE, IMIONA_M_MLODE, IMIONA_M_SREDNIE, IMIONA_M_STARE } from "../../../engine/generatorSwiata/slowniki";
import { czyPrawdziwaOsobaMediow } from "./prawdziwi";
import type { BylyZawodnik, CechyKomentatora, GrupaKomentatorow, OsobaKomentatora, ProfilMowy, Rodowod, RolaKomentatora } from "./typy";

/** Sezon odniesienia wieku (2026/27), gdy osoba nie ma roku urodzenia z zapisu. */
const ROK = 2026;

/** Powiedzonka (oryginalne, napisane dla gry): sprawozdawca przy golu, ekspert w ocenie lub w ciszy. */
export const POWIEDZONKA: Record<RolaKomentatora, readonly string[]> = {
  sprawozdawca: [
    "Tego nie wymyśliłby żaden scenarzysta!", "No i proszę bardzo!", "Takie rzeczy tylko na boisku!", "Ręce same składają się do oklasków!",
    "Aż mi notatki spadły ze stolika!", "Piękne, po prostu piękne!", "To się będzie oglądać w powtórkach!", "Jak z podręcznika!",
    "Proszę państwa, to jest futbol!", "Trzymajcie mnie, bo nie usiedzę!", "Na to się czeka cały tydzień!", "Mikrofon ledwo to wytrzymał!",
    "Oto chwila, dla której kocha się piłkę!", "Tego się nie zapomina!", "Ależ to smakuje!", "Brawo, brawo i jeszcze raz brawo!",
  ],
  ekspert: [
    "Ja zawsze mówię: najpierw porządek z tyłu, potem fantazja z przodu.", "Bez biegania nie ma grania.", "W piłce najpierw pracuje głowa, potem nogi.",
    "Mówię to od lat: środek pola wygrywa mecze.", "Dobra drużyna wygrywa nawet wtedy, gdy gra słabiej.", "Spokojnie, jeszcze dużo grania.",
    "Tu trzeba głowy, nie tylko nóg.", "Niewykorzystane sytuacje lubią wracać.", "Z góry wszystko wygląda prościej niż na murawie.",
    "Kto pierwszy dopadnie drugiej piłki, ten rządzi.", "Ja bym tu nie panikował.", "Piłka szuka tych, którzy jej chcą.",
    "Porządek w obronie to połowa sukcesu.", "Gol zmienia wszystko, nawet plan trenera.", "Cierpliwość też jest umiejętnością.", "Najtrudniej jest grać prosto.",
  ],
};
/** Ulubione porównania (oryginalne): rzeczownik akcji × obraz. 10 × 16 = 160 kombinacji. */
const POR_A = ["Strzał", "Podanie", "Akcja", "Zagranie", "Uderzenie", "Dośrodkowanie", "Rajd", "Wejście", "Kontra", "Przyjęcie"] as const;
const POR_B = ["jak z armaty", "jak po sznurku", "jak w zegarku", "jak z procy", "jak z podręcznika", "jak spod igły", "jak marzenie", "jak błyskawica",
  "jak z obrazka", "jak na treningu", "jak z katapulty", "jak po maśle", "jak w szachach", "jak w filmie", "jak z bicza", "jak strzała"] as const;
export const LICZBA_POROWNAN = POR_A.length * POR_B.length;
export const porownanieNr = (k: number) => `${POR_A[Math.floor(k / POR_B.length) % POR_A.length]} ${POR_B[k % POR_B.length]}!`;

/** Zapis osoby w stanie gry (K3/K4). Krótkie klucze — ~400 osób w zapisie. */
export interface ZapisKomentatora {
  id: string; imie: string; nazwisko: string; plec: "M" | "K"; rokUr: number; dna: number;
  rola: RolaKomentatora; grupa: GrupaKomentatorow; rodowod: Rodowod; woj?: string;
  /** słownik: [powiedzonko, powiedzonko, porównanie] — indeksy (niepowtarzalna trójka w puli) */
  sl: [number, number, number];
  /** próba profilu mowy (niepowtarzalne brzmienie w puli) */
  mp: number;
  /** sezon wejścia do obecnej grupy i sezon pierwszego pojawienia się */
  od: number; z: number;
  byly?: BylyZawodnik;
}

const c20 = (x: number) => Math.max(1, Math.min(20, Math.round(x)));
const cecha = (L: Los, srodek: number) => c20(srodek + (L.f() + L.f() + L.f() - 1.5) * 9);

export function losujRodowod(L: Los, rola: RolaKomentatora, grupa: GrupaKomentatorow): Rodowod {
  if (rola === "sprawozdawca") return "dziennikarz";
  const r = L.f();
  if (grupa === "zawodowi") return r < 0.5 ? "bylyPilkarz" : r < 0.72 ? "bylyTrener" : r < 0.86 ? "bylyBramkarz" : "dziennikarz";
  if (grupa === "lokalni") return r < 0.45 ? "bylyPilkarz" : r < 0.65 ? "bylyTrener" : r < 0.75 ? "bylyBramkarz" : "dziennikarz";
  return r < 0.42 ? "bylyPilkarz" : r < 0.66 ? "bylyTrener" : r < 0.78 ? "bylyBramkarz" : "dziennikarz";
}

/** Cechy z DNA + rozwój: lata pracy podnoszą wiedzę i dokładność (K4 — „doświadczenie”), wyższa grupa = lepszy warsztat. */
function cechy(dna: number, rola: RolaKomentatora, grupa: GrupaKomentatorow, rod: Rodowod, staz: number): CechyKomentatora {
  const L = new Los("komentator-cechy", dna);
  const zaw = grupa === "zawodowi", lok = grupa === "lokalni", exp = rola === "ekspert";
  const d = Math.min(3, staz * 0.25);
  return {
    temperament: cecha(L, exp ? 9 : 13),
    humor: cecha(L, lok ? 12 : 10),
    wiedzaTaktyczna: c20(cecha(L, (exp ? 13 : 9) + (zaw ? 2 : lok ? -2 : 0) + (rod === "bylyTrener" ? 2 : 0)) + d),
    wiedzaHistoryczna: c20(cecha(L, (exp ? 11 : 12) + (zaw ? 1 : 0)) + d),
    obiektywizm: cecha(L, zaw ? 15 : lok ? 9 : 12),
    dokladnosc: c20(cecha(L, zaw ? 14 : 11) + d),
    gadatliwosc: cecha(L, exp ? 11 : 13),
    odwaga: cecha(L, exp ? 12 : 9),
  };
}
/** Profil mowy z DNA (próba `mp` — rozsunięcie, gdy brzmienie zajęte). Sprawozdawca żwawiej i wyżej, ekspert wolniej i niżej. */
export function mowaZDna(dna: number, rola: RolaKomentatora, mp = 0): ProfilMowy {
  const L = new Los("komentator-mowa", dna, mp);
  return rola === "sprawozdawca" ? { tempo: 1.02 + L.f() * 0.1, ton: 0.99 + L.f() * 0.08, glos: 0 } : { tempo: 0.88 + L.f() * 0.1, ton: 0.84 + L.f() * 0.1, glos: 1 };
}
export const kluczMowy = (m: ProfilMowy) => `${m.glos}:${m.tempo.toFixed(3)}:${m.ton.toFixed(3)}`;
export const kluczSlownika = (z: Pick<ZapisKomentatora, "rola" | "sl">) => `${z.rola}:${Math.min(z.sl[0], z.sl[1])}:${Math.max(z.sl[0], z.sl[1])}:${z.sl[2]}`;

/** Wymyślone imię i nazwisko (polskie), które przechodzi filtr prawdziwych osób; `zajete` — imiona, nazwiska lub pełne „imię nazwisko” zajęte. */
function tozsamosc(klucz: string, plec: "M" | "K", rokUr: number, woj: string | undefined, zajete: Set<string>): { imie: string; nazwisko: string } {
  for (let p = 0; p < 96; p++) {
    const L = new Los("komentator-nazwa", klucz, p);
    const pula = plec === "K" ? (rokUr < 1968 ? IMIONA_K_STARE : IMIONA_K_MLODE) : rokUr < 1952 ? IMIONA_M_STARE : rokUr < 1976 ? IMIONA_M_SREDNIE : IMIONA_M_MLODE;
    const imie = L.z(pula);
    const n = nazwiskoRegionu(L, woj);
    const nazwisko = plec === "K" ? nazwiskoZenskie(n) : n;
    if (czyPrawdziwaOsobaMediow(imie, nazwisko)) continue;
    if (zajete.has(nazwisko) || zajete.has(imie) || zajete.has(`${imie} ${nazwisko}`)) continue;
    return { imie, nazwisko };
  }
  return { imie: plec === "K" ? "Anna" : "Jan", nazwisko: plec === "K" ? "Zawiślańska" : "Zawiślański" };
}

/** Zajęte w puli (unikalność 100%): imię z nazwiskiem, DNA, słownik i brzmienie komentatorów; `swiat` — pełne imiona innych osób
 *  świata gry (zawodnicy, trener, spikerzy…) z liczbą wystąpień, `dnaSwiata` — ich DNA. Wymyślony komentator nie może nosić imienia
 *  i nazwiska żadnej z nich ani mieć ich DNA. */
export interface ZajeteWPuli { osoby: Set<string>; dna: Set<number>; slownik: Set<string>; mowa: Set<string>; swiat: Map<string, number>; dnaSwiata: Set<number> }
export const pusteZajete = (): ZajeteWPuli => ({ osoby: new Set(), dna: new Set(), slownik: new Set(), mowa: new Set(), swiat: new Map(), dnaSwiata: new Set() });

/** Nowy zapis osoby z trwałego klucza. `zaj` — zajęte w puli (unikalność DNA, słownika, głosu i imienia z nazwiskiem). */
export function nowyZapis(klucz: string, rola: RolaKomentatora, grupa: GrupaKomentatorow, sezon: number, o: { woj?: string; zajete?: Set<string>; zaj?: ZajeteWPuli; byly?: { imie: string; nazwisko: string; dna?: number; wiek: number; bramkarz: boolean; dane: BylyZawodnik } } = {}): ZapisKomentatora {
  const id = o.byly ? `kom:byly:${o.byly.dane.zid}` : `kom:${rola === "sprawozdawca" ? "spr" : "eks"}:${klucz}`;
  let dna = o.byly?.dna != null ? o.byly.dna >>> 0 : haszDna(id);
  for (let p = 1; o.zaj?.dna.has(dna) || (!o.byly && o.zaj?.dnaSwiata.has(dna)); p++) dna = haszDna(`${id}#${p}`);
  const L = new Los("komentator", dna);
  const rod: Rodowod = o.byly ? (o.byly.bramkarz ? "bylyBramkarz" : "bylyPilkarz") : losujRodowod(L, rola, grupa);
  const plec: "M" | "K" = o.byly ? "M" : L.szansa(rola === "sprawozdawca" ? 0.12 : rod === "dziennikarz" ? 0.15 : 0.04) ? "K" : "M";
  const wiek = o.byly ? o.byly.wiek : rola === "sprawozdawca" ? L.int(26, 62) : rod === "dziennikarz" ? L.int(30, 66) : L.int(38, 71);
  const rokUr = sezon - wiek;
  const zajeteImion = new Set([...(o.zajete ?? []), ...(o.zaj?.osoby ?? []), ...(o.byly ? [] : o.zaj?.swiat.keys() ?? [])]);
  const { imie, nazwisko } = o.byly ? { imie: o.byly.imie, nazwisko: o.byly.nazwisko } : tozsamosc(id, plec, rokUr, grupa !== "zawodowi" ? o.woj : undefined, zajeteImion);
  // słownik: niepowtarzalna trójka w puli
  const n = POWIEDZONKA[rola].length;
  let sl: [number, number, number] = [0, 1, 0];
  for (let p = 0; p < 400; p++) {
    const Ls = new Los("komentator-slownik", dna, p);
    const a = Ls.int(0, n - 1); let b = Ls.int(0, n - 2); if (b >= a) b++;
    sl = [a, b, Ls.int(0, LICZBA_POROWNAN - 1)];
    if (!o.zaj?.slownik.has(kluczSlownika({ rola, sl }))) break;
  }
  let mp = 0; while (o.zaj?.mowa.has(kluczMowy(mowaZDna(dna, rola, mp))) && mp < 200) mp++;
  const z: ZapisKomentatora = { id, imie, nazwisko, plec, rokUr, dna, rola, grupa, rodowod: rod, ...(o.woj ? { woj: o.woj } : {}), sl, mp, od: sezon, z: sezon, ...(o.byly ? { byly: o.byly.dane } : {}) };
  if (o.zaj) zajmij(o.zaj, z);
  return z;
}
export function zajmij(zaj: ZajeteWPuli, z: ZapisKomentatora) {
  zaj.osoby.add(`${z.imie} ${z.nazwisko}`); zaj.dna.add(z.dna); zaj.slownik.add(kluczSlownika(z)); zaj.mowa.add(kluczMowy(mowaZDna(z.dna, z.rola, z.mp)));
}

/** Osoba z zapisu (cechy, głos i słowa z DNA; wiek i rozwój z sezonu). */
export function osobaZZapisu(z: ZapisKomentatora, sezon = ROK): OsobaKomentatora {
  return {
    id: z.id, imie: z.imie, nazwisko: z.nazwisko, plec: z.plec, wiek: sezon - z.rokUr, dna: z.dna, rola: z.rola, grupa: z.grupa, rodowod: z.rodowod,
    cechy: cechy(z.dna, z.rola, z.grupa, z.rodowod, Math.max(0, sezon - z.z)), mowa: mowaZDna(z.dna, z.rola, z.mp),
    powiedzonka: [POWIEDZONKA[z.rola][z.sl[0]], POWIEDZONKA[z.rola][z.sl[1]]], porownanie: porownanieNr(z.sl[2]),
    ...(z.byly ? { byly: z.byly } : {}), od: z.od,
  };
}

/** Osoba komentatora z trwałego klucza (bez stanu gry: testy, mecz bez zapisu). Ten sam klucz i rola zawsze dają tę samą osobę. */
export function osobaKomentatora(kluczDuetu: string, rola: RolaKomentatora, grupa: GrupaKomentatorow, o: { woj?: string; zajete?: Set<string>; bezPowiedzonek?: Set<string> } = {}): OsobaKomentatora {
  const zaj = pusteZajete();
  // w duecie bez puli: powiedzonka partnera są zajęte (różne słowa)
  if (o.bezPowiedzonek) for (const x of o.bezPowiedzonek) { const i = POWIEDZONKA[rola].indexOf(x); if (i >= 0) for (let j = 0; j < POWIEDZONKA[rola].length; j++) for (let k = 0; k < LICZBA_POROWNAN; k++) zaj.slownik.add(kluczSlownika({ rola, sl: [i, j, k] })); }
  return osobaZZapisu(nowyZapis(kluczDuetu, rola, grupa, ROK, { woj: o.woj, zajete: o.zajete, zaj }), ROK);
}

/** Opis osoby do napisów, ustawień i testów: „Jan Kowalski (ekspert, były bramkarz)”. */
export function opisKomentatora(o: OsobaKomentatora): string {
  const r = o.rola === "sprawozdawca" ? (o.plec === "K" ? "sprawozdawczyni" : "sprawozdawca") : o.plec === "K" ? "ekspertka" : "ekspert";
  const rod = o.rodowod === "bylyPilkarz" ? (o.plec === "K" ? "była piłkarka" : "były piłkarz") : o.rodowod === "bylyBramkarz" ? (o.plec === "K" ? "była bramkarka" : "były bramkarz")
    : o.rodowod === "bylyTrener" ? (o.plec === "K" ? "była trenerka" : "były trener") : o.plec === "K" ? "dziennikarka" : "dziennikarz";
  return `${o.imie} ${o.nazwisko} (${r}, ${rod})`;
}
