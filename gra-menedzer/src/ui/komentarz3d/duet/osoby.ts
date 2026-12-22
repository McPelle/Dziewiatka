// Osoba komentatora (K1): wymyślony Polak (imię wg pokolenia, nazwisko z ogólnopolskiej albo regionalnej puli gry),
// stałe DNA z trwałego klucza (klucz duetu + rola, bez daty i kolejki, więc nic nie zmienia się z dnia na dzień), cechy
// charakteru 1–20, rodowód eksperta, profil mowy i dwa własne powiedzonka.
// Deterministycznie (Los z klucza, bez losowania z zegara): menedżer i zawodnik, mecz symulowany i grany dostają te same osoby.
// Filtr: imię i nazwisko nie mogą należeć do prawdziwego komentatora ani dziennikarza (prawdziwi.ts) ani do prawdziwej
// osoby z danych gry (wspólna bariera osobyGenerowane).
// K3/K4 zastąpią generator z klucza pulą ~400 osób zapisaną w stanie gry. Ta funkcja zostanie wtedy generatorem nowych osób puli.
import { haszDna } from "../../../engine/dna";
import { Los } from "../../../engine/generatorSwiata/los";
import { nazwiskoRegionu, nazwiskoZenskie } from "../../../engine/generatorSwiata/osoby";
import { IMIONA_K_MLODE, IMIONA_K_STARE, IMIONA_M_MLODE, IMIONA_M_SREDNIE, IMIONA_M_STARE } from "../../../engine/generatorSwiata/slowniki";
import { czyPrawdziwaOsobaMediow } from "./prawdziwi";
import type { CechyKomentatora, GrupaKomentatorow, OsobaKomentatora, Rodowod, RolaKomentatora } from "./typy";

/** Sezon odniesienia wieku (2026/27). K4: wiek +1 co sezon w stanie gry. */
const ROK = 2026;

/** Powiedzonka (oryginalne, napisane dla gry): sprawozdawca przy golu, ekspert w ocenie lub w ciszy. */
export const POWIEDZONKA: Record<RolaKomentatora, readonly string[]> = {
  sprawozdawca: [
    "Tego nie wymyśliłby żaden scenarzysta!", "No i proszę bardzo!", "Takie rzeczy tylko na boisku!", "Ręce same składają się do oklasków!",
    "Aż mi notatki spadły ze stolika!", "Piękne, po prostu piękne!", "To się będzie oglądać w powtórkach!", "Jak z podręcznika!",
    "Proszę państwa, to jest futbol!", "Trzymajcie mnie, bo nie usiedzę!", "Na to się czeka cały tydzień!", "Mikrofon ledwo to wytrzymał!",
  ],
  ekspert: [
    "Ja zawsze mówię: najpierw porządek z tyłu, potem fantazja z przodu.", "Bez biegania nie ma grania.", "W piłce najpierw pracuje głowa, potem nogi.",
    "Mówię to od lat: środek pola wygrywa mecze.", "Dobra drużyna wygrywa nawet wtedy, gdy gra słabiej.", "Spokojnie, jeszcze dużo grania.",
    "Tu trzeba głowy, nie tylko nóg.", "Niewykorzystane sytuacje lubią wracać.", "Z góry wszystko wygląda prościej niż na murawie.",
    "Kto pierwszy dopadnie drugiej piłki, ten rządzi.", "Ja bym tu nie panikował.", "Piłka szuka tych, którzy jej chcą.",
  ],
};

const c20 = (x: number) => Math.max(1, Math.min(20, Math.round(x)));
/** Cecha 1–20: środek grupy + przesunięcie roli + rozrzut osoby (suma trzech losów — rozkład dzwonowy). */
const cecha = (L: Los, srodek: number) => c20(srodek + (L.f() + L.f() + L.f() - 1.5) * 9);

function rodowod(L: Los, rola: RolaKomentatora, grupa: GrupaKomentatorow): Rodowod {
  if (rola === "sprawozdawca") return "dziennikarz";
  const r = L.f();
  // wielu ekspertów to byli piłkarze i trenerzy (plan, sekcja 4); w hali i na plaży też byli zawodnicy tych dyscyplin
  if (grupa === "zawodowi") return r < 0.5 ? "bylyPilkarz" : r < 0.72 ? "bylyTrener" : r < 0.86 ? "bylyBramkarz" : "dziennikarz";
  if (grupa === "lokalni") return r < 0.45 ? "bylyPilkarz" : r < 0.65 ? "bylyTrener" : r < 0.75 ? "bylyBramkarz" : "dziennikarz";
  return r < 0.42 ? "bylyPilkarz" : r < 0.66 ? "bylyTrener" : r < 0.78 ? "bylyBramkarz" : "dziennikarz";
}

function cechy(L: Los, rola: RolaKomentatora, grupa: GrupaKomentatorow, rod: Rodowod): CechyKomentatora {
  const zaw = grupa === "zawodowi", lok = grupa === "lokalni";
  const exp = rola === "ekspert";
  return {
    temperament: cecha(L, exp ? 9 : 13),
    humor: cecha(L, lok ? 12 : 10),
    wiedzaTaktyczna: cecha(L, (exp ? 13 : 9) + (zaw ? 2 : lok ? -2 : 0) + (rod === "bylyTrener" ? 2 : 0)),
    wiedzaHistoryczna: cecha(L, (exp ? 11 : 12) + (zaw ? 1 : 0)),
    obiektywizm: cecha(L, zaw ? 15 : lok ? 9 : 12), // lokalny komentator częściej „trzyma” z gospodarzami
    dokladnosc: cecha(L, zaw ? 14 : 11),
    gadatliwosc: cecha(L, exp ? 11 : 13),
    odwaga: cecha(L, exp ? 12 : 9),
  };
}

/** Wymyślone imię i nazwisko (polskie), które przechodzi filtr prawdziwych osób; `zajete` — imiona i nazwiska już użyte w duecie. */
function tozsamosc(klucz: string, plec: "M" | "K", rokUr: number, woj: string | undefined, zajete: Set<string>): { imie: string; nazwisko: string } {
  for (let p = 0; p < 64; p++) {
    const L = new Los("komentator-nazwa", klucz, p);
    const pula = plec === "K" ? (rokUr < 1968 ? IMIONA_K_STARE : IMIONA_K_MLODE) : rokUr < 1952 ? IMIONA_M_STARE : rokUr < 1976 ? IMIONA_M_SREDNIE : IMIONA_M_MLODE;
    const imie = L.z(pula);
    const n = nazwiskoRegionu(L, woj);
    const nazwisko = plec === "K" ? nazwiskoZenskie(n) : n;
    if (czyPrawdziwaOsobaMediow(imie, nazwisko)) continue;
    if (zajete.has(nazwisko) || zajete.has(imie)) continue; // w duecie dwa różne nazwiska i imiona (napisy, rozmowa)
    return { imie, nazwisko };
  }
  return { imie: plec === "K" ? "Anna" : "Jan", nazwisko: plec === "K" ? "Zawiślańska" : "Zawiślański" }; // nieosiągalne w praktyce (64 próby)
}

/** Osoba komentatora z trwałego klucza. Ten sam klucz i rola zawsze dają tę samą osobę. */
export function osobaKomentatora(kluczDuetu: string, rola: RolaKomentatora, grupa: GrupaKomentatorow, o: { woj?: string; zajete?: Set<string>; bezPowiedzonek?: Set<string> } = {}): OsobaKomentatora {
  const id = `kom:${rola === "sprawozdawca" ? "spr" : "eks"}:${kluczDuetu}`;
  const dna = haszDna(id);
  const L = new Los("komentator", dna);
  const rod = rodowod(L, rola, grupa);
  const plec: "M" | "K" = L.szansa(rola === "sprawozdawca" ? 0.12 : rod === "dziennikarz" ? 0.15 : 0.04) ? "K" : "M";
  const wiek = rola === "sprawozdawca" ? L.int(26, 62) : rod === "dziennikarz" ? L.int(30, 66) : L.int(38, 71);
  const regionalnie = grupa !== "zawodowi";
  const { imie, nazwisko } = tozsamosc(id, plec, ROK - wiek, regionalnie ? o.woj : undefined, o.zajete ?? new Set());
  const ce = cechy(L, rola, grupa, rod);
  // profil mowy (etap A): sprawozdawca żwawiej i wyżej, ekspert wolniej i niżej; rozrzut osoby z DNA
  const mowa = rola === "sprawozdawca"
    ? { tempo: 1.02 + L.f() * 0.08 + (ce.temperament - 10) * 0.003, ton: 0.99 + L.f() * 0.07, glos: 0 as const }
    : { tempo: 0.9 + L.f() * 0.07 + (ce.gadatliwosc - 10) * 0.002, ton: 0.85 + L.f() * 0.08, glos: 1 as const };
  const pula = POWIEDZONKA[rola].filter((x) => !o.bezPowiedzonek?.has(x));
  const powiedzonka = L.kilka(pula, 2);
  return { id, imie, nazwisko, plec, wiek, dna, rola, grupa, rodowod: rod, cechy: ce, mowa, powiedzonka };
}

/** Opis osoby do napisów, ustawień i testów: „Jan Kowalski (ekspert, były bramkarz)”. */
export function opisKomentatora(o: OsobaKomentatora): string {
  const r = o.rola === "sprawozdawca" ? (o.plec === "K" ? "sprawozdawczyni" : "sprawozdawca") : o.plec === "K" ? "ekspertka" : "ekspert";
  const rod = o.rodowod === "bylyPilkarz" ? (o.plec === "K" ? "była piłkarka" : "były piłkarz") : o.rodowod === "bylyBramkarz" ? (o.plec === "K" ? "była bramkarka" : "były bramkarz")
    : o.rodowod === "bylyTrener" ? (o.plec === "K" ? "była trenerka" : "były trener") : o.plec === "K" ? "dziennikarka" : "dziennikarz";
  return `${o.imie} ${o.nazwisko} (${r}, ${rod})`;
}
