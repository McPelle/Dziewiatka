// Parametry twarzy osoby (deterministyczne z nazwiska): kształt twarzy (wagi morfów), karnacja, włosy, zarost, brwi,
// smaczki (piegi, pieprzyki, blizny, okulary, kolczyk, opaska) i styl mimiki. Wspólne dla portretów 3D (twarz3d.ts)
// i modeli w scenach 3D (twarzModelu.ts) — ta sama osoba wygląda tak samo na portrecie i na boisku.
// Czysty TypeScript (bez three.js). Wszystkie przesunięcia bitowe — `>>>` (liczby bez znaku).
import { CECHY_REALNYCH, cechyRealneWlaczone, type CechyRealne } from "../../data/cechyRealnych"; // twarze na podobieństwo (bez zdjęć): scripts/twarze-podobienstwo
import { normNazwy, twarzWzoruOsoby, twarzWzoruSedziego } from "../../data/twarzeRealne"; // P8 (pkt 42): parametry wyliczone skanerem ze zdjęć-wzorów (zdjęć w grze brak)
import { AZJA, POLUDNIE, probkaKarnacji } from "../../engine/karnacja";
import { haszDna, plecZImienia, profilWygladu, type ProfilWygladu, type RolaOsoby } from "../../engine/dna";
import { historiaOsoby, kluczHistorii, wyblakniecieTatuazu } from "../../engine/generatorStarzenia"; // 2.0.0: stres i ślady kariery (wspólny moduł)
import { kluczWygladu, wygladOsoby } from "../../engine/wygladOsoby";
import { opaskaWlosowOsoby } from "../../engine/generatorKorkow/akcesoria"; // 2.1.13: opaska na włosy — jedno źródło // 2.0.0: wygląd z edytora (kreator zawodnika) — nadpisania na DNA
import { plecTla, postarzanieZdjec, punktZero, starzenieOdWygladu, starzenieTwarzy, stylWCzasie, wiekDomyslny, wiekZRejestru, zapamietajWiek, type StarzenieTwarzy } from "../../engine/generatorStarzenia"; // generator starzenia: siwienie, Norwood, zmarszczki, dojrzewanie
export type { RolaOsoby } from "../../engine/dna";

export interface OsobaTwarzy {
  /** DNA wyglądu (engine/dna.ts) — główne źródło unikalności. Brak → DNA z napisu seed. */
  dna?: number;
  /** imię i nazwisko — tylko do mapy cech realnych osób (i zastępczo jako klucz, gdy brak DNA) */
  seed: string;
  /** prawdziwa osoba z danych gry (zawodnik z.realny, trener AI trenerReal, kadrowicz realny). TYLKO wtedy twarz bierze cechy
   *  z data/cechyRealnych — sama zgodność imienia i nazwiska nie wystarcza (generowany imiennik nie dziedziczy wyglądu) */
  realna?: boolean;
  wiek?: number;
  /** wiek dziecka w latach (6–16; eskorta, podający piłki): dziecięce proporcje twarzy; `wiek` w danych kończy się na 14 */ dziecko?: number;
  kraj?: string;
  rola?: RolaOsoby;
  /** portret bez tła (przezroczysty, z obciętą szyją) — np. do zdjęcia drużyny */
  przezroczyste?: boolean;
  /** z `przezroczyste`: popiersie W STROJU (ramiona, koszulka, kadr portretu) na przezroczystym tle — karta strzelca na grafice TV */
  popiersie?: boolean;
  /** płeć; brak → zawodnicy „M”, pozostali z imienia (plecZImienia) */
  plec?: "M" | "K";
  /** nastrój −1 (zły/smutny) … 0 … +1 (zadowolony) — mina na portrecie */
  nastroj?: number;
  /** dotychczasowe cechy awatara (edytor / zapis gry): skóra 0–7, kolor włosów 0–9, styl 0–7, zarost 0–3 */
  cechy?: { skora?: number; wlosy?: number; stylWlosow?: number; zarost?: number };
  /** strój na portrecie (koszulka 3D z kołnierzem): barwy i wzór kompletu, sponsor na piersi, herb (uri) */
  stroj?: { baza: string; dodatek: string; wzor?: string; sponsor?: string; herb?: string;
    /** kołnierz kompletu (Kit.kolnierz: kod generatora „K1.…” #1155 albo dawny krój); brak — gra dobiera krój z barw */ kolnierz?: string;
    /** rękawy jak w meczu (wzorStroju.malujRekawy): naszywki rozgrywek, opaska kapitana, wygląd rękawów kompletu */
    naszywki?: import("./wzorStroju").NaszywkiProjektu; opaska?: { kolor: string; napis: string; obwodka?: string }; wyglad?: import("./wzorStroju").WygladKompletu };
}

export const KOLORY_SKORY = ["#f6d6b8", "#efc7a4", "#e3b08b", "#d29b73", "#b9865f", "#9a6c4d", "#785341", "#553b2f"];
export const KOLORY_WLOSOW = ["#16110d", "#2a1d14", "#3d2b1c", "#5b3f26", "#7c5a35", "#9b7a50", "#c3ab80", "#6f6a66", "#a9a6a2", "#d2c19c"]; // blondy mniej żółte
/** Barwa włosów na postaci i portrecie: paleta jest nasycona jak farba, a włos nie (jasny brąz w pomiarach: L* 32,6, a* 6,9, b* 14,4; nasz #7c5a35 miał b* 27) —
 *  w słońcu szatyni wyglądali na rudych. Rude i kasztanowe zostają wyraźnie cieplejsze. Źródło: docs/GRAFIKA_4K_WZORY.md (włosy). */
export function barwaWlosow3D(w: [number, number, number]): [number, number, number] {
  const mx = Math.max(...w), mn = Math.min(...w), l = 0.3 * w[0] + 0.55 * w[1] + 0.15 * w[2]; if (l < 0.15) { const c = Math.max(0, Math.min(1, (0.15 - l) / 0.09)); w = [w[0] + (0.150 - w[0]) * c, w[1] + (0.122 - w[1]) * c, w[2] + (0.102 - w[2]) * c]; return w; } /* czarne włosy to bardzo ciemny brąz (L ok. 13): przy czystej czerni nie było widać ani pasm, ani połysku */ if (mx - mn < 1e-4) return w;
  const h = mx === w[0] ? ((w[1] - w[2]) / (mx - mn)) * 60 : 60, rude = (mx - mn) / mx > 0.6 ? Math.max(0, Math.min(1, (27 - h) / 5)) : 0, k = (0.6 + 0.24 * Math.max(0, Math.min(1, (l - 0.32) / 0.34))) * (1 - rude) + 0.76 * rude;
  return [l + (w[0] - l) * k, l + (w[1] - l) * k, l + (w[2] - l) * k];
}
/** Kolory tęczówek i jak często się zdarzają [udział]. Polska i północ Europy: badanie 1020 dorosłych Polaków (Pośpiech i in. 2016, PMC4912978): niebieskie i szare 52,5%, piwne 21,4%, brązowe 13,7%, zielone 12,5%. Południe: przewaga brązu (szacunek). Zwykłe, przygaszone barwy — czyste błękity i zielenie są rzadkie. */
const OCZY_POLNOC: [string, number][] = [["#56687a", 0.17], ["#647078", 0.16], ["#4a6075", 0.12], ["#6f7f8c", 0.07], ["#6b5533", 0.12], ["#5f4a2c", 0.1], ["#4b3424", 0.09], ["#38271b", 0.05], ["#5f6b4c", 0.07], ["#707558", 0.05]];
const OCZY_POLUDNIE: [string, number][] = [["#4b3424", 0.32], ["#38271b", 0.26], ["#5f4a2c", 0.16], ["#6b5533", 0.1], ["#5f6b4c", 0.06], ["#647078", 0.05], ["#56687a", 0.05]], OCZY_CIEMNE: [string, number][] = [["#2c1e15", 0.55], ["#38271b", 0.35], ["#4b3424", 0.1]];
const kolorOczu = (L: [string, number][], h: number): string => { let x = (((h >>> 5) * 2654435761) >>> 0) / 4294967296; for (const [k, f] of L) { x -= f; if (x <= 0) return k; } return L[0][0]; };
/** 2.0.0 — edytor wyglądu: kolory tęczówki do wyboru (nazwy w ui/zawodnik/wygladSchemat.ts). */
export const KOLORY_OCZU_EDYTOR = ["#4b3424", "#2f2a26", "#5e4630", "#6b5a2e", "#5a7a5a", "#7a8a6a", "#7b8790", "#3c5f7d", "#6d8aa8", "#8a6a2a"];
/** 2.0.0 — edytor: kolory włosów (paleta gry + rude). */
/** 2.1.12: „kasztanowe” (indeks 4) w edytorze to prawdziwy kasztan — średni brąz z rudym odcieniem (#883a1e — ciemniejszy od ciemnego blondu i wciąż rozpoznawalny w skanerze; ciemniejszy #5e301c zlewał się w skanerze twarzy z czarnymi/brązowymi i rudymi); jasny brąz palety generatora
 *  (#7c5a35) w podglądzie 3D wyglądał jak blond. Paleta generatora (KOLORY_WLOSOW) bez zmian — losowani zawodnicy wyglądają jak dotąd. */
export const KOLOR_KASZTANOWY = "#883a1e";
export const KOLORY_WLOSOW_EDYTOR = [...KOLORY_WLOSOW.slice(0, 4), KOLOR_KASZTANOWY, ...KOLORY_WLOSOW.slice(5), "#8c4020"];
/** 2.0.0 — edytor: fryzury (kod malowany + karty włosów 3D). */
export const FRYZURY_EDYTORA: { et: string; f: number; k: string | null; dl: number }[] = [
  { et: "Krótkie", f: 0, k: "krotkie", dl: 1 }, { et: "Maszynka", f: 1, k: null, dl: 0.5 }, { et: "Ogolona", f: 3, k: null, dl: 0 },
  { et: "Undercut", f: 2, k: "undercut", dl: 1.6 }, { et: "Krótkie boki", f: 2, k: "boki", dl: 1.6 }, { et: "Kręcone", f: 2, k: "kreconeM", dl: 1.8 },
  { et: "Zaczesane", f: 7, k: "zaczes", dl: 2.2 }, { et: "Przedziałek", f: 7, k: "przedzialek", dl: 2.2 }, { et: "Grzywka", f: 7, k: "grzywka", dl: 2.2 },
  { et: "Afro", f: 4, k: "afro", dl: 2.2 }, { et: "Dredy", f: 5, k: "dredy", dl: 2.6 }, { et: "Kok", f: 6, k: "kokM", dl: 2.6 },
];
/** 2.0.0 — edytor: kształt głowy (przyrosty morfów). */
export const KSZTALTY_GLOWY: { et: string; d: Record<string, number> }[] = [
  { et: "Owalna", d: {} }, { et: "Okrągła", d: { glowa_okr: 0.6, glowa_dl: -0.2 } }, { et: "Kwadratowa", d: { glowa_kwadr: 0.7, szczeka: 0.3 } },
  { et: "Pociągła", d: { glowa_dl: 0.45, glowa_szer: -0.3 } }, { et: "Szeroka", d: { glowa_szer: 0.45 } }, { et: "Serce", d: { broda_szer: -0.4, skronie: 0.3, kosci_pol: 0.2 } },
  { et: "Trójkątna", d: { szczeka: 0.35, skronie: -0.3 } },
];
/** Zakresy morfów tożsamości (edytor wyglądu: suwaki). */
export function zakresMorfu(n: string): [number, number] | undefined { const m = MORFY_TOZSAMOSCI.find((x) => x[0] === n); return m ? [m[1], m[2]] : undefined; }

// regiony i rozkład karnacji wg narodowości/pochodzenia: engine/karnacja.ts (Polacy jasni, ciemniejsze tylko z narodowości/pochodzenia)

export { normNazwy } from "../../data/twarzeRealne"; // P8: jedna definicja klucza realnych osób

/** FNV-1a (32 bit, bez znaku). */
export function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
/** Generator mulberry32 — liczby z [0,1). */
export function losowe(ziarno: number) {
  let a = ziarno >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hex = (h: string): [number, number, number] => { const n = parseInt(h.replace("#", ""), 16); return [((n >>> 16) & 255) / 255, ((n >>> 8) & 255) / 255, (n & 255) / 255]; };
const lerp3 = (a: number[], b: number[], t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Wagi morfów tożsamości (stałe przez całe życie osoby). Zakresy dobrane tak, by twarze były różne, ale nie karykaturalne. */
const MORFY_TOZSAMOSCI: [string, number, number][] = [
  ["nos_dl", -0.7, 0.8], ["nos_szer", -0.6, 0.8], ["nos_garb", -0.4, 0.9], ["nos_czubek", -0.6, 0.6], ["nos_wysun", -0.5, 0.7], ["nos_skrzydla", -0.5, 0.7],
  ["nos_luk", -0.5, 0.6], ["nos_dol", -0.5, 0.5], ["szczeka", -0.5, 0.9], ["broda_wysun", -0.6, 0.8], ["broda_dl", -0.5, 0.6], ["broda_szer", -0.6, 0.8],
  ["broda_dolek", 0, 0.9], ["kosci_pol", -0.5, 0.9], ["policzki", -0.6, 0.6], ["pol_zapad", -0.3, 0.8], ["oczy_rozstaw", -0.6, 0.6], ["oczy_wiel", -0.6, 0.5],
  ["oczy_kat", -0.6, 0.6], ["oczy_powieka", -0.3, 0.8], ["oczy_wory", -0.3, 0.5], ["oczy_glab", -0.5, 0.7], ["brwi_kat", -0.5, 0.5], ["brwi_wys", -0.5, 0.5],
  ["brwi_luk", -0.4, 0.8], ["czolo_wys", -0.35, 0.4], ["czolo_poch", -0.5, 0.6], ["skronie", -0.4, 0.6], ["uszy_wiel", -0.6, 0.45], ["uszy_odst", -0.5, 0.5],
  ["usta_szer", -0.5, 0.6], ["usta_gorna", -0.6, 0.7], ["usta_dolna", -0.6, 0.8], ["usta_kaciki", -0.4, 0.6], ["glowa_szer", -0.5, 0.6], ["glowa_dl", -0.45, 0.5],
  ["glowa_kwadr", 0, 0.9], ["glowa_okr", 0, 0.8], ["tusza", -0.5, 0.8], ["szyja", -0.3, 1.0],
];

/** Wyrazistość cech w modelu 3D: [mnożnik odchylenia od środka zakresu, przesunięcie środka]. Losowanie z DNA skupia osoby przy średniej, więc nosy, szczęki
 *  i brwi wychodziły podobne, a brwi opadające ku nosowi dawały wszystkim gniewną minę; szyja była prawie tak szeroka jak głowa. Dane osoby (DNA, edytor, portret) bez zmian — to samo lico, mocniejsze rysy. */
const WYRAZ: Record<string, [number, number?]> = {
  nos_dl: [1.45], nos_szer: [1.2, -0.12], nos_garb: [1.6, -0.1], nos_czubek: [1.3], nos_wysun: [1.5], nos_skrzydla: [1.6, -0.2], nos_luk: [1.6], nos_dol: [1.3],
  szczeka: [0.8, -0.28], broda_wysun: [0.95, 0.12] /* broda od −2 do −9 mm za nosem jak u ludzi; przy 1,5 co trzeci miał cofniętą brodę i przez to wystające usta */, broda_dl: [1.15], broda_szer: [1.4, -0.1], broda_dolek: [1.3], glowa_kwadr: [0.25], glowa_okr: [0.2], /* obrys twarzy daje typ (cechyBryly) */ kosci_pol: [1.25, -0.05], policzki: [1.35, 0.06], pol_zapad: [1.05, -0.14],
  brwi_kat: [1.35, 0.14], brwi_wys: [1.2, -0.2], brwi_luk: [1.6], glowa_szer: [0.7, -0.05], glowa_dl: [0.95], czolo_wys: [1.4], czolo_poch: [0.95], skronie: [1.2], oczy_rozstaw: [1.35], oczy_kat: [1.5], oczy_powieka: [1.3, -0.14],
  oczy_glab: [1.4], oczy_wiel: [1.15], uszy_wiel: [1.15, -0.2], uszy_odst: [2.0], usta_szer: [1.25, -0.04], usta_gorna: [2.4, -0.14], usta_dolna: [2.5, -0.3], usta_kaciki: [2.7, 0.1] /* POMIAR (28 portretów, spokojna twarz): kąciki 3,7 ± 4,2% szerokości ust niżej niż środek linii, ale aparat stoi ok. 15° pod twarzą i samo to daje ok. 7% (środek ust jest bliżej obiektywu). U nas na wprost jest ok. 1% wyżej, z wysokości portretu 5,9% niżej; dawniej na meczu prawie każdy miał ten sam półuśmiech (stały uśmiech 0,1 w minie spoczynkowej, twarzZywa) */, szyja: [0.8, -0.45],
};
/** [morf, strona, próg, ile zostaje za progiem] */
const SPOKOJ: [string, 1 | -1, number, number][] = [["usta_kaciki", -1, 0.19, 0.28], ["usta_kaciki", 1, 0.36, 0.42] /* JL1 (uwaga gracza: „usta wykrzywione w spoczynku”): co czwarty mężczyzna miał kąciki o 1,5–3 mm niżej niż linia ust tuż obok, czyli podkówkę bez żadnej emocji. Teraz kącik leży najwyżej o ok. 1 mm niżej (pomiar: scripts/grafika4k/usta.ts) */, ["brwi_kat", -1, 0, 0.38], ["policzki", -1, -0.1, 0.5], ["pol_zapad", 1, 0.25, 0.6], ["usta_dolna", 1, 0.5, 0.6], ["usta_gorna", 1, 0.7, 0.6], ["oczy_powieka", 1, 0.22, 0.6]];
/** Kobieta: z morfu „kobieta” na głowie zostają dwie trzecie (ksztaltTwarzy4k.PLEC_GLOWA), resztę różnic wobec twarzy męskiej dają te przesunięcia — dobrane z pomiaru (miaryTwarzy.ts: PMC6714104, ANSUR II kobiety do 34 lat). */
const KOBIECE: [string, number][] = [["nos_szer", -0.10], ["nos_dl", -0.10], ["nos_wysun", -0.16], ["nos_skrzydla", -0.34], ["nos_garb", 0.08], ["nos_luk", 0.12], ["usta_gorna", 0.05], ["usta_dolna", -0.14], ["usta_szer", -0.04], ["oczy_glab", -0.22], ["policzki", 0.14], ["oczy_wiel", 0.27], ["oczy_rozstaw", 0.34], ["brwi_wys", -0.08], ["broda_dolek", -0.3], ["brwi_luk", 0.14], ["czolo_wys", -0.24], ["broda_szer", -0.14], ["szczeka", 0.0], ["broda_dl", -0.10], ["pol_zapad", -0.24], ["uszy_wiel", -0.08], ["usta_kaciki", 0.10]];
/** Wpływ cech na wymiary twarzy mężczyzny [mm na jednostkę wagi]: policzki, żuchwa, nos, nos–broda — policzone z siatki (scripts/grafika4k/miaryTwarzy.ts); model liniowy myli się najwyżej o 4,5 mm. */
const WPLYW: Record<string, [number, number, number, number]> = { nos_dl: [0, 0, 4.6, 0.1], nos_dol: [0, 0, 3.6, 0], szczeka: [0, 10.6, 0, 0], broda_dl: [0, 0, 0, 15.8], skronie: [1.9, 0, 0, 0], glowa_szer: [27, 23.5, 0, 0], glowa_dl: [0, 0, 10.3, 22.9], glowa_okr: [23, 15.2, 0, 0], tusza: [0.6, 12.1, 0, 0], policzki: [0, 1.4, 0, 0], szyja: [0, 1.8, 0, -0.2], stary: [3.7, 0, 0.5, -6.6], afryka: [-1.2, 1.8, 0.4, 2], azja: [0.9, 1.9, -3.4, -1.9], typ_serce: [3.4, -10, 0, 0], typ_grusz: [-1.3, 10.1, 0, 0], typ_dl: [-6.7, -4.5, 0, 5.6], typ_kwadr: [0.8, 10.3, 0, 0], typ_okr: [3, 9.6, 0, -4.3], typ_diam: [5.2, -5.8, 0, 0] };
/** Proporcje ok. 95% ludzi: żuchwa / policzki 0,80 ± 0,035, nos / nos–broda 0,45 ± 0,022, policzki / nos–broda 1,14 ± 0,065 (średnie z PMC6714104 i ANSUR II, rozrzut stosunków „?”). Skrajne połączenia (szerokie skronie, wąska żuchwa i mały środek twarzy naraz)
 *  zbliżają się do przeciętnej, aż mieszczą się w granicach; osoby w normie bez zmian. */
function proporcjeWNormie(morfy: Record<string, number>): void {
  for (let k = 0; k < 8; k++) { const s = [140.4, 112.6, 54.6, 122.8]; for (const [n, d] of Object.entries(WPLYW)) for (let j = 0; j < 4; j++) s[j] += (morfy[n] ?? 0) * d[j];
    const zp = s[1] / s[0], nt = s[2] / s[3], pt = s[0] / s[3]; if (zp > 0.735 && zp < 0.87 && nt > 0.41 && nt < 0.492 && pt > 1.01 && pt < 1.265 && s[0] > 128 && s[0] < 153 && s[1] > 100 && s[1] < 126 && s[3] > 108 && s[3] < 135.5) return;
    for (const n of Object.keys(WPLYW)) if (morfy[n] && !/^(afryka|azja|stary|tusza|szyja)$/.test(n)) morfy[n] *= 0.86; }
}
/** Kobieta: żuchwa / policzki 0,78 ± 0,03 (104 i 133,6 mm: PMC6714104, rozrzut stosunku „?”). Wąska szczęka, szczupłość i spiczasty typ twarzy naraz dawały 0,70 — trójkąt zamiast owalu; szeroka z okrągłym typem ponad 0,85 — twarz męską. */
function proporcjeKobiety(morfy: Record<string, number>): void {
  for (let k = 0; k < 8; k++) { let p = 139, z = 113.7; for (const [n, d] of Object.entries(WPLYW)) { p += (morfy[n] ?? 0) * d[0]; z += (morfy[n] ?? 0) * d[1]; } const zp = z / p; if (zp > 0.742 && zp < 0.835) return;
    for (const [n, d] of Object.entries(WPLYW)) if (morfy[n] && !/^(afryka|azja|stary|szyja|glowa_szer)$/.test(n) && (zp < 0.79 ? d[1] * morfy[n] < 0 : d[1] * morfy[n] > 0)) morfy[n] *= n === "tusza" ? 0.93 : 0.82; }
}
/** Dziecko wobec dorosłego: rysy z DNA słabsze (różnice między dziećmi są mniejsze), większe i szerzej osadzone oczy, płytkie oczodoły, wyższe brwi, węższe usta, pełne policzki, cienka szyja. Długość twarzy, nos, żuchwę i czaszkę daje morf „dziecko4k” (ksztaltTwarzy4k). */
const DZIECIECE: [string, number][] = [["nos_dl", -0.08], ["nos_wysun", -0.1], ["nos_garb", -0.25], ["nos_czubek", 0.1], ["nos_szer", -0.05], ["nos_skrzydla", -0.05], ["szczeka", -0.16], ["oczy_wiel", 0.62], ["oczy_rozstaw", 0.18], ["oczy_glab", -0.45], ["policzki", 0.2], ["pol_zapad", -0.35], ["kosci_pol", -0.2], ["usta_szer", -0.36], ["usta_kaciki", 0.14], ["brwi_wys", 0.4], ["brwi_kat", -0.12], ["szyja", -0.6]];
/** Siła dziecięcych proporcji: 1 do ok. 7,5 roku, 0 po szesnastych urodzinach. */
export const silaDziecka = (lat: number) => clamp((16.5 - lat) / 9, 0, 1);
/** Twarz ustawiona ręcznie (suwaki edytora) albo wzorzec realnej osoby — bez wzmacniania rysów. */
export function twarzZmierzona(osoba: OsobaTwarzy): boolean {
  const o = uzupelnijOsobe(osoba), dna = dnaTwarzy(o); if (twarzWzoru({ seed: o.seed, realna: o.realna, dna })) return true;
  return Object.keys(wygladOsoby(dna)?.v ?? {}).some((k) => k.startsWith("m_"));
}
/** Typ twarzy: obrys i broda (morfy typ_* z ksztaltTwarzy4k) i jak często się zdarza; "" — owalna, bryła modelu. Losowane po trochu cechy zawsze dawały coś pośrodku i osoby wyglądały jak rodzeństwo. */
const TYPY_TWARZY: [string, number][] = [["", 0.19], ["typ_kwadr", 0.2], ["typ_okr", 0.16], ["typ_dl", 0.18], ["typ_serce", 0.1], ["typ_diam", 0.09], ["typ_grusz", 0.08]];
const PRZECIWNE: Record<string, string> = { typ_okr: "typ_dl", typ_dl: "typ_okr", typ_serce: "typ_grusz typ_kwadr", typ_grusz: "typ_serce typ_diam", typ_kwadr: "typ_serce", typ_diam: "typ_grusz" };
/** Cechy bryły spoza suwaków, stałe przez całe życie (z DNA): typ twarzy z domieszką drugiego, grzbiet i krzywizna nosa, łuk nadoczodołowy, otwarcie oczu, fałd powieki, łuk i wysunięcie warg, nierówność twarzy. */
function cechyBryly(p: ParametryTwarzy): Record<string, number> {
  const K = p.plec === "K" && !p.dziecko, R = losowe(hash32("bryla" + p.ziarno)), N = () => (R() + R() + R() + R() - 2) / 0.577, w: Record<string, number> = {}, tusza = (p.morfy.waga ?? 0) + Math.max(0, p.morfy.tusza ?? 0) * 0.5 - (p.morfy.chudy ?? 0) * 0.6;
    const szansa = ([n, f]: [string, number]) => f * (n === "typ_okr" || n === "typ_grusz" ? clamp(1 + tusza * 1.6, 0.35, 2.6) * (p.sport ? 0.5 : 1) : n === "typ_dl" || n === "typ_diam" || n === "typ_serce" ? clamp(1 - tusza * 1.1, 0.35, 1.9) : 1) * (K && (n === "typ_kwadr" || n === "typ_grusz") ? 0.35 : 1);
  const wybierz = (L: [string, number][], r: number) => { const S = L.map(szansa); let x = r * S.reduce((a, b) => a + b, 0); for (let i = 0; i < L.length; i++) { x -= S[i]; if (x <= 0) return L[i][0]; } return ""; };
  const mlody = 0.55 + 0.45 * ss(12, 19, p.wiek), sila = (K ? 0.6 : 1) * mlody, t1 = wybierz(TYPY_TWARZY, R()), s1 = clamp(0.86 + 0.2 * N(), 0.5, 1.2) * sila * (p.sport && (t1 === "typ_okr" || t1 === "typ_grusz") ? 0.7 : 1), t2 = wybierz(TYPY_TWARZY.filter(([n]) => n !== t1 && !(PRZECIWNE[t1] ?? "").includes(n || "-")), R()), s2 = R() * (t1 ? 0.35 : 0.3) * sila;
  if (t1) w[t1] = s1; if (t2) w[t2] = s2;
  w.nos_grzb = clamp(N() * (K ? 0.3 : 0.5) - (K ? 0.05 : 0), K ? -0.55 : -1, 1.1); /* kobieta: wąski grzbiet daje już morf płci — razem z nim nos robił się „strzałką” */ const krzywy = N(); w.nos_krzywy = p.blizna === 3 ? (krzywy < 0 ? -1 : 1) * clamp(0.6 + Math.abs(krzywy) * 0.3, 0, 1.1) : clamp(krzywy * (R() < 0.25 ? 0.55 : 0.2), -0.9, 0.9);
  w.luk_brwi = clamp(N() * 0.42 - (K ? 0.6 : 0.12), -1, 0.9); w.powieka_fald = clamp(N() * 0.5 + ss(42, 75, p.wiek) * 0.6 + (p.morfy.azja ?? 0) * 0.4, -0.9, 1.2); w.powieki4k = clamp(1 + N() * 0.3 + (K ? 0.05 : 0) - ss(50, 85, p.wiek) * 0.45, K ? 0.25 : 0.35, 1.5);
  w.usta_luk = clamp(N() * 0.5 + 0.2, -0.8, 1.2) * (K ? 0.55 : 1); { const u = clamp(N() * (K ? 0.28 : 0.45) + (p.morfy.afryka ?? 0) * (K ? 0.1 : 0.25) - (K ? 0.15 : 0), -1, 1.1); w.usta_wysun = (u > 0.05 ? 0.05 + (u - 0.05) * 0.35 : u) - 0.22; } /* bardzo wysunięte wargi: u ludzi rzadko ponad 2,5 mm */ w.asym_twarz = clamp(N() * 0.42, -1, 1);
  w.ucho_platek = clamp(N() * 0.6, -1.1, 1.3); w.ucho_gora = clamp(N() * 0.55, -1, 1.2); w.ucho_kat = clamp(N() * 0.5, -1, 1); w.ucho_szer = clamp(N() * 0.55, -1, 1.1); return w;
}
/** Parametry do modelu 3D: rysy wzmocnione; `wzorzec` — twarz zmierzona (realna osoba, edytor): tylko szyja. Kobiety: szczęka bez zmian, reszta o połowę słabiej. */
export function wyrazistaTwarz(p: ParametryTwarzy, wzorzec: boolean): ParametryTwarzy {
  const K = p.plec === "K" && !p.dziecko, morfy = { ...p.morfy }; // dzieci: chłopcy i dziewczynki mają przed dojrzewaniem te same proporcje twarzy
  for (const [n, [k0, ds = 0]] of Object.entries(WYRAZ)) { const z = zakresMorfu(n), w = morfy[n]; if (!z || w == null || (K && /^(szczeka|broda|glowa_kwadr|szyja)/.test(n))) continue; if (wzorzec && n !== "szyja") { morfy[n] = n === "usta_kaciki" ? 0.32 + 0.68 * w /* JL1: skaner mierzył usta na zdjęciach robionych z dołu, więc połowa prawdziwych osób (mediana −0,1, co czwarta poniżej −0,28) miała na boisku podkówkę; kolejność osób bez zmian, zakres od poziomu do lekkiego uniesienia */ : w + ds; continue; } /* twarz zmierzona: rysy jak podano, tylko średnia modelu sprowadzona do ludzkiej (brwi, wargi, żuchwa, uszy) */
    const [a, b] = z, m = a < 0 ? (a + b) / 2 : b * 0.09, h = (b - a) / 2, k = K ? 1 + (k0 - 1) / 2 : k0; morfy[n] = m + ds + h * 1.3 * Math.tanh(((w - m) * k) / (h * 1.3)); }
  // mina spoczynkowa (arkusz 22 zawodników): opadnięte kąciki, brwi ku nosowi, ciężkie powieki, wydęte wargi i zapadnięte policzki razem dawały grymas — krańce tych cech łagodniejsze, różnice zostają
  if (!wzorzec) for (const [n, str, prog, k] of SPOKOJ) { const w = morfy[n]; if (w != null && (w - prog) * str > 0) morfy[n] = prog + (w - prog) * k; }
  if (!wzorzec && morfy.oczy_wory > 0) { const t = Math.min(1, Math.max(0, ((p.wiek ?? 26) - 26) / 16)); morfy.oczy_wory *= 0.1 + 0.9 * t * t * (3 - 2 * t); } // worki pod oczami dopiero po trzydziestce
  if (!wzorzec) { const s = morfy.usta_szer ?? 0, g = 0.5 + Math.min(0, s), af = K ? 0 : Math.max(0, morfy.afryka ?? 0); for (const [n, k] of [["usta_gorna", 0.3], ["usta_dolna", 0.6]] as const) { const m = g - k * af; /* kształt z pochodzenia ma już pełne wargi (portrety: wysokość czerwieni 0,33 ± 0,06 szerokości ust, najwyżej 0,44) */ if (morfy[n] > m) morfy[n] = m + (morfy[n] - m) * 0.3; } if (s < 0 && (morfy.usta_wysun ?? 0) > 0) morfy.usta_wysun *= 1 + s; if (s < -0.3) morfy.usta_szer = -0.3 + (s + 0.3) * 0.6; } // wąskie usta z grubymi, wysuniętymi wargami naraz wyglądały na wydęte
  for (const n of ["usta_gorna", "usta_dolna"]) if (morfy[n] < -0.8) morfy[n] = -0.8 + (morfy[n] + 0.8) * 0.3; // węższych warg nie ma
  if (!wzorzec && morfy.nos_szer > 0.3 && morfy.nos_skrzydla > 0) morfy.nos_skrzydla *= Math.max(0.25, 1 - (morfy.nos_szer - 0.3) * 1.5); // szeroki grzbiet i szerokie skrzydełka naraz: nos bez kształtu
  if (!wzorzec) { morfy.nos_garb = Math.min(morfy.nos_garb, 0.5); morfy.nos_skrzydla = Math.max(morfy.nos_skrzydla, -0.5); morfy.nos_dol = Math.max(morfy.nos_dol, -0.36); } // garbek przy bardzo wąskich skrzydełkach albo opadającym czubku: nos z załamaniem w połowie i ostrą bruzdą
  morfy.nos_skrzydla = Math.max(morfy.nos_skrzydla ?? 0, -0.5, -0.72 - Math.min(0, morfy.nos_szer ?? 0)); morfy.nos_garb = Math.min(morfy.nos_garb ?? 0, 0.62); // wąski nos i wąskie skrzydełka naraz: od przodu robiła się z niego strzałka
  // kobiety: mniejszy i węższy nos, pełniejsze usta, większe oczy, niższe czoło, węższa żuchwa — rysy z DNA zostają, środek przesunięty
  if (K) { for (const [n, d] of KOBIECE) if (morfy[n] != null) morfy[n] = clamp(morfy[n] + d, n === "nos_szer" ? -0.55 : -0.95, 0.95); for (const [n, a, b] of [["nos_czubek", -0.7, 0.22], ["nos_wysun", -0.6, 0.3], ["usta_dolna", -0.7, 0.35], ["usta_gorna", -0.6, 0.40], ["broda_dl", -0.42, 0.4], ["szczeka", -0.8, 0.28]] as const) if (morfy[n] != null) morfy[n] = clamp(morfy[n], a, b); /* wydęte wargi i bardzo krótka broda (skóra pod ustami składała się w poziomą fałdę) — najwyżej tyle */ if (morfy.szyja != null) morfy.szyja = clamp(-0.22 + (morfy.szyja - 0.35) * 0.6, -0.62, 0.3) /* obwód szyi kobiet 32,4 ± 1,0 cm wobec 35,9 ± 1,6 u mężczyzn (PMC5349392), przy tym samym wzroście 9–16% mniej */; if (morfy.rzezba != null) morfy.rzezba *= 0.35; const af = morfy.afryka ?? 0; if (af > 0) { for (const n of ["usta_dolna", "usta_gorna"]) morfy[n] = Math.max(-0.95, (morfy[n] ?? 0) - 0.45 * af); if (af > 0.3) { morfy.broda_dl = Math.max(morfy.broda_dl ?? 0, -0.12); morfy.usta_szer = (morfy.usta_szer ?? 0) - 0.12 * af; } } /* pełne wargi z kształtu płci i z pochodzenia dodawały się i usta zajmowały pół dolnej twarzy */ }
  if (!wzorzec) { Object.assign(morfy, cechyBryly(p)); /* szeroki grzbiet przy wąskich skrzydełkach i czubku: nos robił się prostym klockiem — grzbiet najwyżej tak szeroki, jak pozwala dół nosa; i odwrotnie: bardzo wąski grzbiet przy szerokich skrzydełkach wyglądał jak strzałka */ morfy.nos_grzb = Math.max(morfy.nos_grzb ?? 0, -0.6 + 0.6 * Math.max(0, (morfy.nos_skrzydla ?? 0) + (morfy.nos_szer ?? 0) + 0.1)); if (morfy.nos_grzb > 0) morfy.nos_grzb = Math.min(morfy.nos_grzb, clamp(0.42 + 0.7 * ((morfy.nos_skrzydla ?? 0) + (morfy.nos_szer ?? 0)) , 0.05, 0.9)); } else { morfy.powieki4k = 1; const B = cechyBryly(p); for (const n of ["asym_twarz", "usta_luk", "usta_wysun", "powieka_fald", "ucho_platek", "ucho_gora", "ucho_szer"]) morfy[n] ??= B[n] * 0.8; } /* wzorzec prawdziwej osoby nie mówi nic o nierówności twarzy, łuku Kupidyna ani uszach — bez tego co trzeci zawodnik miał idealnie równe, takie same usta */
  if (!wzorzec && !K && !p.dziecko) proporcjeWNormie(morfy); if (!wzorzec && K) proporcjeKobiety(morfy);
  if (p.dziecko) { const s = silaDziecka(p.dziecko); for (const n of Object.keys(WYRAZ)) if (morfy[n] != null) morfy[n] *= 1 - 0.45 * s; for (const [n, d] of DZIECIECE) morfy[n] = clamp((morfy[n] ?? 0) + d * s, -0.95, 0.95); for (const n of Object.keys(morfy)) if (n.startsWith("typ_")) morfy[n] *= 1 - 0.6 * s; if (morfy.typ_dl) morfy.typ_dl *= 1 - s;
    Object.assign(morfy, { dziecko4k: s, luk_brwi: Math.min(morfy.luk_brwi ?? 0, 0) * (1 - s) - 0.6 * s, nos_krzywy: (morfy.nos_krzywy ?? 0) * (1 - s), oczy_wory: 0, usta_wysun: Math.min(morfy.usta_wysun ?? 0, 0.1), powieki4k: clamp((morfy.powieki4k ?? 1) + 0.25 * s, 0.8, 1.5), powieka_fald: Math.min(morfy.powieka_fald ?? 0, 0.3) }); if (morfy.rzezba != null) morfy.rzezba *= 1 - s; return { ...p, morfy, brwiGrub: clamp(p.brwiGrub, 0.3, 0.9) * (1 - 0.4 * s), brwiLuk: p.brwiLuk, brwiKat: p.brwiKat * (1 - s) }; }
  return wzorzec ? { ...p, morfy } : { ...p, morfy, brwiGrub: K ? clamp(0.27 + p.brwiGrub * 0.52, 0.3, 0.85) /* ok. 8 mm, różne u osób — cieńsze i tak samo cienkie u wszystkich wyglądały jak kreska ołówkiem */ : clamp(0.72 + (p.brwiGrub - 0.72) * 2.0, 0.45 /* cieńsze wyglądały u mężczyzn jak wyregulowane */, 1.65), brwiLuk: K ? 0.50 + (p.brwiLuk - 0.43) * 1.5 /* łuk ok. 3,5 mm — dwa razy wyższy dawał wieczne zdziwienie */ : p.brwiLuk * 1.9, brwiKat: p.brwiKat * 1.25 };
}

export interface StylMimiki {
  intensywnosc: number; // 0.5–1.3 — jak mocno pokazuje emocje
  asymetria: number; // −1..1 — który kącik ust unosi się wyżej przy uśmiechu
  neutralBrwi: number; // −0.3..0.4 — w spoczynku: >0 lekko zmarszczone, <0 uniesione
  neutralUsta: number; // −0.3..0.3 — w spoczynku: >0 lekko uniesiony kącik, <0 opadające kąciki
  mruganie: number; // mrugnięcia na minutę (8–26)
  zebyUsmiech: number; // 0..1 — czy uśmiecha się szeroko (z zębami)
  /** charakter mimiki z DNA, każda cecha −1…1: czym osoba pokazuje emocje (brwi, oczy, nos i górna warga, usta, zaciśnięte wargi, otwarta szczęka, policzki), która brew chodzi wyżej i nawykowe mrużenie 0…1.
   *  Ta sama radość, złość czy skupienie wygląda u każdego inaczej. */ cechy?: CechyMimiki;
}
export interface CechyMimiki { brwi: number; oczy: number; nos: number; usta: number; zacisk: number; szczeka: number; policzki: number; brwiAs: number; mruz: number }
const BEZ_CECH: CechyMimiki = { brwi: 0, oczy: 0, nos: 0, usta: 0, zacisk: 0, szczeka: 0, policzki: 0, brwiAs: 0, mruz: 0 };

export interface ParametryTwarzy {
  wersja: number;
  /** wiek dziecka w latach (6–16) */ dziecko?: number;
  plec: "M" | "K";
  /** fryzura z kart włosów 3D (wlosy/karty.ts, StylKart) albo null — tylko malowana na skórze */
  fryzura3d: string | null; /** 2.2.0: zawodnik albo sędzia — szczupła twarz sportowca */ sport?: boolean; /** osoba ma na szyi szalik (długie włosy wchodzą pod niego) */ szalik?: boolean; /** widz z trybuny: przedziałek na środku (trybuna ma własne uczesania — kibiceZBliska) */ kibic?: boolean;
  wiek: number;
  morfy: Record<string, number>; // wszystkie wagi (tożsamość + wiek + pochodzenie + mimika)
  skora: [number, number, number]; // sRGB 0..1
  rumieniec: number; // 0..1
  opalenizna: number; // −0.3..0.5
  piegi: number; // 0..1
  pieprzyki: number; // liczba 0..8
  blizna: number; // 0 brak, 1 łuk brwiowy, 2 policzek, 3 nos łamany (morf), 4 broda
  plamy: number; // przebarwienia/plamy starcze 0..1
  zmarszczki: number; // 0..1.4 (wiek, karnacja, styl życia)
  wory: number; // cienie pod oczami 0..1
  oczy: [number, number, number];
  wlosy: [number, number, number]; // kolor bazowy (sRGB)
  siwizna: number; // 0..1 (skronie najpierw)
  fryzura: number; // 0 krótko, 1 maszynka, 2 krótkie boki/dłuższa góra, 3 ogolona, 4 loki/afro, 5 dredy, 6 dłuższe związane (kok), 7 średnie zaczesane
  dlugosc: number; // 0..3
  linia: number; // podniesienie linii włosów nad czołem (rad) — wiek i geny
  zakola: number; // 0..1
  lysina: number; // promień łysiny na czubku (rad) 0..0.9
  boki: number; // gęstość włosów po bokach (fade) 0.15..1
  gestosc: number; // gęstość na górze 0.4..1
  zarost: number; // 0 gładko, 1 kilkudniowy, 2 krótka broda, 3 pełna broda, 4 kozia bródka, 5 wąsy + kilkudniowy, 6 wąsy
  zarostDl: number; // 0..1 długość/gęstość brody
  zarostCien: number; // 0..1 sinienie po goleniu
  /** wybór „Bez zarostu” w kreatorze — gładko ogolony (bez sinienia po goleniu) */ gladko?: boolean;
  brwiGrub: number; brwiLuk: number; brwiKat: number; brwiGest: number; brwiPrzerwa: number;
  okulary: number; // 0 brak, 1 cienkie metalowe, 2 grube oprawki, 3 prostokątne
  kolorOkularow: [number, number, number];
  kolczyk: number; // 0 brak, 1 lewe ucho, 2 oba
  opaska: number; // 0 brak, 1 opaska/frotka
  /** tatuaże na rękach z publicznych danych (0 brak, 1 jedna ręka, 2 obie; 2.0.0: 3 tylko lewa, 4 tylko prawa) — do modeli ciała; brak danych = 0 */
  tatuaze?: number;
  /** 2.0.0: ziarno wzoru tatuażu (edytor) i wyblaknięcie tuszu z wiekiem 0..0.55 (generator starzenia) */ tatuazZiarno?: number; tatuazBlakniecie?: number;
  /** 2.0.0: wzór siwienia (geny): 0 skronie, 1 pasmo, 2 sól i pieprz */ wzorSiwienia?: number;
  kolorOpaski: [number, number, number];
  /** 2.1.14: marka butów z osobistej umowy — logo na opasce (null — osoba nieznana rejestrom albo bez opaski) */ markaOpaski: string | null;
  /** 2.1.13: frotka (szersza, grubsza) albo opaska (węższa) — siatka wlosy/karty.siatkaOpaskiGlowy */ rodzajOpaski?: "frotka" | "opaska";
  odchylenie: number; // obrót głowy na portrecie (rad)
  mimika: StylMimiki;
  ziarno: number; // dla szumów w shaderze (pieprzyki, piegi)
  /** generator starzenia (engine/generatorStarzenia): siwizna brody i brwi osobno, zmarszczki wg regionów, opadanie, koloryt */
  starzenie?: { siwZarostu: number; siwBrwi: number; czolo: number; kurze: number; bruzdy: number; lwia: number; usta: number; szyja: number; norwood: number };
}

export interface EmocjaTwarzy { radosc?: number; zlosc?: number; smutek?: number; zdziwienie?: number; zmeczenie?: number; krzyk?: number; skupienie?: number }

/** Wagi morfów mimiki dla emocji i stylu osoby (0..1 każda emocja). */
export function morfyMimiki(st: StylMimiki, e: EmocjaTwarzy, mrug = 0): Record<string, number> {
  const k = st.intensywnosc, r = clamp((e.radosc ?? 0) * k, 0, 1.2), z = clamp((e.zlosc ?? 0) * k, 0, 1.2), s = clamp((e.smutek ?? 0) * k, 0, 1.2);
  const d = clamp((e.zdziwienie ?? 0) * k, 0, 1.2), m = clamp(e.zmeczenie ?? 0, 0, 1), kr = clamp(e.krzyk ?? 0, 0, 1), sk = clamp(e.skupienie ?? 0, 0, 1);
  const a = st.asymetria * 0.35, nb = st.neutralBrwi, nu = st.neutralUsta, c = st.cechy ?? BEZ_CECH, f = (x: number, sila: number) => 1 + sila * x, bL = f(c.brwiAs, 0.45), bP = f(-c.brwiAs, 0.45);
  const usm = r * (0.55 + 0.45 * st.zebyUsmiech) * f(c.usta, 0.25), brD = z * 0.9 * f(c.brwi, 0.35) + kr * 0.6 * f(c.brwi, 0.3) + sk * 0.35 * f(c.brwi, 0.9), mr = r * 0.5 * f(c.oczy, 0.7) + z * 0.5 * f(c.oczy, 0.7) + sk * 0.3 * f(c.oczy, 0.95) + c.mruz * 0.16;
  const w: Record<string, number> = {
    e_usmL: clamp(usm * (1 + a) + Math.max(0, nu) * (1 + a) * 0.6, 0, 1.1), e_usmP: clamp(usm * (1 - a) + Math.max(0, nu) * (1 - a) * 0.6, 0, 1.1),
    e_policzkiUn: clamp(r * 0.8 * f(c.policzki, 0.4) + z * 0.3 * f(c.nos, 0.6), 0, 1), e_dolki: clamp(r * 0.4 * f(c.policzki, 0.9), 0, 1),
    e_szczeka: clamp(r * st.zebyUsmiech * 0.18 * f(c.szczeka, 0.8) + kr * 0.85 * f(c.szczeka, 0.12) + d * 0.35 * f(c.szczeka, 0.5) + m * 0.22 * f(c.szczeka, 0.8) + sk * 0.09 * Math.max(0, -c.zacisk), 0, 1),
    e_wargaGora: clamp(r * st.zebyUsmiech * 0.45 * f(c.nos, 0.4) + z * 0.35 * f(c.nos, 0.9) + kr * 0.3, 0, 1), e_warDolDol: clamp(r * st.zebyUsmiech * 0.35 + kr * 0.4 * f(c.usta, 0.3), 0, 1),
    e_rozciag: clamp(kr * 0.5 + z * 0.25 * f(c.usta, 0.8), 0, 1), e_zacisk: clamp(z * 0.5 * (1 - kr) * f(c.zacisk, 0.8) + sk * 0.3 * f(c.zacisk, 0.95), 0, 1),
    e_smutek: clamp(s * 0.8 * f(c.usta, 0.25) + Math.max(0, -nu) * 0.7 + m * 0.2 * f(c.usta, 0.6), 0, 1),
    e_brwiDL: clamp(brD * bL + Math.max(0, nb), 0, 1), e_brwiDP: clamp(brD * bP + Math.max(0, nb) * (1 - a * 0.5), 0, 1),
    e_brwiWew: clamp(s * 0.8 * f(c.brwi, 0.45) + d * 0.6 * f(c.brwi, 0.4) + Math.max(0, -nb) * 0.8 + m * 0.2, 0, 1),
    e_brwiZewL: clamp(d * 0.8 * bL + r * 0.16 * Math.max(0, c.brwi) + Math.max(0, -nb) * 0.3 + Math.max(0, c.brwiAs) * 0.12, 0, 1), e_brwiZewP: clamp(d * 0.8 * bP + r * 0.16 * Math.max(0, c.brwi) + Math.max(0, -nb) * 0.3 + Math.max(0, -c.brwiAs) * 0.12, 0, 1),
    e_szerOczy: clamp(d * 0.8 * f(c.oczy, -0.3) + kr * 0.2, 0, 1),
    e_mruzL: clamp(mr * (1 + a * 0.4), 0, 1), e_mruzP: clamp(mr * (1 - a * 0.4), 0, 1),
    e_nosZmarszcz: clamp(z * 0.5 * f(c.nos, 0.95) + kr * 0.3 * f(c.nos, 0.6), 0, 1),
    e_mrugL: clamp(Math.max(mrug, m * 0.35 * f(c.oczy, 0.6)), 0, 1), e_mrugP: clamp(Math.max(mrug, m * 0.35 * f(c.oczy, 0.6)), 0, 1),
    e_brodaUn: clamp(s * 0.4 + z * 0.3 * f(c.zacisk, 0.8), 0, 1), e_dziobek: 0, e_kacikL: clamp(st.asymetria * 0.05 * (r + Math.abs(nu)), -0.15, 0.15),
  };
  return w;
}

const WERSJA = 28; // 28 (2.4.0): kobiety — upięcia i długie włosy na nowej drodze pasm, linia włosów łukiem, smuklejsza szyja, węższa żuchwa, nos i oczy; nos bez brązowej łatki u wszystkich; 27 (2.3.0): usta w spoczynku bez wspólnego półuśmiechu, wargi domknięte, nos bez „talii” nad czubkiem; 26 (2.3.0): szyja szeroka jak żuchwa, brwi rozdzielone i różne, usta bardziej różne, włosy spięte z pasmami; 25 (2.2.0): głowa prawie na wprost, kąciki ust poziomo, co trzeci z lekkim uśmiechem; 24 (2.2.0): portret dłuższym obiektywem z wysokości piersi, oczy szerzej, usta luźne i różne; 23 (2.2.0): kolor tęczówek, proporcje w normach, luźne usta; 22 (2.2.0): obła dolna warga, ciepły cień skóry, młodzi bez bruzd; 21 (2.2.0): szczupła twarz sportowców; 20 (2.2.0): naturalne nasycenie włosów, oczy osłonięte powieką; 19 (2.2.0): awatar z tej samej postaci 3D co na boisku (obraz3d/portret.ts); 18 (2.2.0): portret z tymi samymi rysami, brwiami i barwami co postać 3D (AW1); 17 (2.1.13): opaska na włosy jako pas materiału (włosy spod opaski), kolor z kreatora; 16 (2.0.0): edytor wyglądu (nadpisania na DNA), stres i ślady kariery, okulary z genu wzroku, wzór siwienia; 15: 15: karnacja wg narodowości/pochodzenia (engine/karnacja.ts — Polacy bez ciemnej karnacji); 14: fryzury z kart włosów generowanych na skórze głowy (wlosy/karty.ts) — undercut, warkocz, kok, loki…; 13: 13: styl w czasie (fryzura i zarost etapami życia), tusza z wiekiem, siwa broda bez „kropek”, oczy; 12: 12: rękawy koszulki portretu jak w meczu (malujRekawy + wlaczRekawy); 11: generator starzenia (engine/generatorStarzenia); 10: 10: wyraźniejszy zarost kilkudniowy i wąsy; 9: koszulka 3D z kołnierzem (szyja w kołnierzu), wybory z kreatora (kolor włosów, zarost); 8: studio graficzne

/** Cechy realnej osoby (Ekstraklasa – 2. Liga, trenerzy, kadry) z publicznych danych tekstowych — bez zdjęć; brak = undefined. */
export function cechyRealne(o: Pick<OsobaTwarzy, "seed" | "realna">): CechyRealne | undefined {
  if (!o.seed || o.realna !== true || !cechyRealneWlaczone()) return undefined; // tylko osoby oznaczone jako realne (nie po samym imieniu i nazwisku)
  return CECHY_REALNYCH[normNazwy(o.seed)];
}

/** P8 (pkt 42): parametry twarzy z wzoru (wyliczone skanerem gry ze zdjęcia na wolnej licencji — w grze tylko liczby) dla
 *  realnej osoby (z.realny / trenerReal: klucz imię+nazwisko) albo sędziego PZPN (klucz DNA). Brak → twarz z DNA jak dotąd.
 *  Jedno źródło prawdy dla portretu 2D/3D, karty, konferencji, scen 3D i meczu — wszystko liczy parametryTwarzy. */
export function twarzWzoru(o: Pick<OsobaTwarzy, "seed" | "realna" | "dna">): Readonly<Record<string, number>> | undefined {
  if (o.realna === true && o.seed) { const t = twarzWzoruOsoby(normNazwy(o.seed)); if (t) return t; }
  return o.dna != null ? twarzWzoruSedziego(o.dna) : undefined;
}

/** P8: pola wzoru (edytora wyglądu) pokrywane przez dane tekstowe realnej osoby — te mają pierwszeństwo. */
const POLA_TEKSTU: [keyof CechyRealne, string[]][] = [["skora", ["karnacja"]], ["wlosy", ["kolorWlosow"]], ["dlugosc", ["dlugosc", "fryzura"]], ["fryzura", ["fryzura"]], ["lysy", ["linia"]], ["zarost", ["zarost", "zarostGest"]], ["oczy", ["kolorOczu"]], ["bmi", ["m_waga", "m_chudy"]]]; // BMI z danych → waga/chudość ciała; pełność twarzy (tusza) ze zdjęcia
function bezPolTekstu(wz: Record<string, number>, znane: CechyRealne): Record<string, number> {
  const w = { ...wz };
  for (const [pole, klucze] of POLA_TEKSTU) if (znane[pole] != null) for (const k of klucze) delete w[k];
  return w;
}

/** P11: wzór sprawdzony ręcznie (pewny) — pola danych tekstowych, które wzór podaje, odpadają (odwrotność bezPolTekstu). */
function bezPolWzoru(znane: CechyRealne, wz: Readonly<Record<string, number>>): CechyRealne {
  const z: CechyRealne = { ...znane };
  for (const [pole, klucze] of POLA_TEKSTU) if (pole !== "bmi" && klucze.some((k) => wz[k] != null)) delete z[pole];
  if (wz.lysy != null) delete z.lysy;
  if (wz.okulary != null) delete z.okulary;
  return z;
}

/** Pełne parametry twarzy osoby. Ta sama osoba (seed) → ta sama twarz; wiek zmienia tylko to, co zmienia się z wiekiem. */
export function parametryTwarzy(o: OsobaTwarzy): ParametryTwarzy {
  const dna = dnaTwarzy(o);
  // P8: wzór to baza wyglądu (jak wartości z edytora) — starzenie, stres i ślady kariery dalej z DNA i historii osoby
  const wz0 = twarzWzoru({ seed: o.seed, realna: o.realna, dna });
  if (wz0 && o.cechy) o = { ...o, cechy: undefined };
  const seed = "dna:" + dna;
  const h = hash32(seed), R = losowe(h), R2 = losowe(hash32(seed + "#2")), R3 = losowe(hash32(seed + "#3"));
  const g = (r: () => number) => (r() + r() + r()) / 3; // ~normalny, 0..1
  // realna osoba: cechy z publicznych danych tekstowych mają pierwszeństwo przed DNA (reszta z DNA). P11: wzór sprawdzony ręcznie
  // na arkuszu porównawczym (pewny = 1) ma pierwszeństwo przed danymi tekstowymi dla pól, które podaje
  const znane0 = cechyRealne(o);
  const znane = wz0 && znane0 && wz0.pewny === 1 ? bezPolWzoru(znane0, wz0) : znane0;
  // z wzorem: kolejność dane tekstowe (ręcznie sprawdzone) > wzór ze zdjęcia > DNA — pola wzoru, które dane tekstowe podają, odpadają
  const wz = wz0 && znane ? bezPolTekstu(wz0, znane) : wz0;
  const kraj = o.kraj || "Polska";
  const rola: RolaOsoby = o.rola ?? ((o.wiek ?? 25) < 19 ? "junior" : "zawodnik");
  // wiek: z danych osoby, z rejestru (inna scena znała wiek tego DNA) albo typowy dla roli z DNA (generator starzenia)
  const wiek = clamp(o.wiek ?? wiekZRejestru(dna) ?? wiekDomyslny(dna, rola), 14, 85);
  if (o.wiek != null) zapamietajWiek(dna, wiek);
  const gracz = rola === "zawodnik" || rola === "junior" || rola === "bramkarz";
  const tlo = (rola === "kibic" || rola === "steward" || rola === "policjant") && !/\s/.test((o.seed || "").trim()); // osoba tła bez imienia — płeć jak ciało (budowaGra.osobaTla)
  const plec: "M" | "K" = o.plec ?? (gracz ? "M" : tlo ? plecTla(dna, rola as "kibic" | "steward" | "policjant") : plecZImienia(o.seed || ""));
  const K = plec === "K";
  const prof: ProfilWygladu = profilWygladu(dna, rola, plec);
  const D = prof.detale;
  // 2.0.0: wygląd z edytora (kreator zawodnika) i historia życia (stres, ślady urazów) — wspólne moduły, nadpisania na DNA
  const W = wz ? { ...wz, ...(wygladOsoby(dna)?.v ?? {}) } : !znane ? wygladOsoby(dna)?.v : undefined, H = historiaOsoby(dna);
  const wj = (k: string) => W != null && typeof W[k] === "number" && Number.isFinite(W[k]);
  // ——— karnacja ———
  let sk: number;
  if (znane?.skora != null) sk = clamp(znane.skora, 0, 7);
  else if (wj("karnacja")) { sk = clamp(W!.karnacja, 0, 7.4); R(); }
  else if (o.cechy?.skora != null && Number.isFinite(o.cechy.skora)) sk = clamp(Math.floor(o.cechy.skora), 0, 7) + R() * 0.8 - 0.4;
  else sk = probkaKarnacji(kraj, R);
  // pochodzenie z danych (drugie obywatelstwo, kraj w sporcie z innego regionu): rozkład mieszany — średnia z losowań dla każdego
  // kraju (osobny strumień, reszta twarzy bez zmian). To nadal losowanie z rozkładu, nie przypisanie wyglądu do kraju.
  const poch = znane?.skora == null && o.cechy?.skora == null && !wj("karnacja") ? (znane?.pochodzenie ?? []).slice(0, 3) : [];
  if (poch.length) { const Rp = losowe(hash32(seed + "#poch")); sk = (sk + poch.reduce((a, k) => a + probkaKarnacji(k, Rp), 0)) / (1 + poch.length); }
  sk = clamp(sk, 0, 7.4);
  const i0 = Math.floor(sk), f = sk - i0;
  let skora = lerp3(hex(KOLORY_SKORY[clamp(i0, 0, 7)]), hex(KOLORY_SKORY[clamp(i0 + 1, 0, 7)]), f);
  const ciemna = ss(3.8, 5.6, sk);
  const azjata = AZJA.test(kraj) && znane?.skora == null ? 0.65 + R2() * 0.35 : poch.some((k) => AZJA.test(k)) ? (0.65 + losowe(hash32(seed + "#pa"))() * 0.35) * 0.5 : 0;
  // pochodzenie (kształt): afrykańskie rysy dla ciemnej karnacji, azjatyckie dla krajów Azji Wschodniej
  const afr = ciemna * (0.55 + R2() * 0.45);
  const opalenizna = (R2() - 0.4) * (gracz ? 0.55 : 0.4); // gracze więcej na słońcu
  const kS = { plec, rola, ciemna, mimika: prof.mimika.intensywnosc, stres: H?.stres, pochodzenie: afr > 0.5 ? "afryka" as const : azjata ? "azja" as const : POLUDNIE.test(kraj) ? "poludnie" as const : "europa" as const };
  let S: StarzenieTwarzy = starzenieTwarzy(dna, wiek, kS);
  // wygląd wybrany przez gracza (zdjęcie z modułu wizerunku albo edytor): włosy, fryzura i zarost ze zdjęcia — bez siwienia i łysienia z DNA;
  // z ustawieniem „Postarzaj model 3D ze zdjęcia” — starzenie od wyglądu ze zdjęcia (punkt zerowy = wiek przy wgraniu)
  if (o.cechy?.wlosy != null && Number.isFinite(o.cechy.wlosy)) {
    const w0 = punktZero(dna, o.wiek != null ? wiek : undefined);
    S = starzenieOdWygladu(S, postarzanieZdjec() && w0 != null && w0 < wiek ? starzenieTwarzy(dna, w0, kS) : null);
  }
  // odcień: część osób ma cieplejszą / bardziej różową / oliwkową skórę
  let odc = R2(); if (wj("odcien")) odc = [0.5, 0.1, 0.9][Math.round(W!.odcien)] ?? odc;
  skora = odc < 0.3 ? [skora[0] * 1.02, skora[1] * 0.985, skora[2] * 0.97] : odc > 0.75 ? [skora[0] * 0.985, skora[1] * 1.0, skora[2] * 0.95] : skora;
  { // koloryt starzejącej się skóry: lekka utrata nasycenia (starość), ziemisty/żółtawy odcień u palaczy
    const l = skora[0] * 0.3 + skora[1] * 0.55 + skora[2] * 0.15, d = S.skora.desaturacja, zl = S.skora.zolkniecie * 0.05;
    const w = zl * 0.26; // 2.2.0: wiek zmienia ton, nie jasność — osoba z granicy dwóch odcieni w dniu urodzin przeskakiwała na ciemniejszy portret
    skora = [clamp(skora[0] + (l - skora[0]) * d + w, 0, 1), clamp(skora[1] + (l - skora[1]) * d - zl * 0.2 + w, 0, 1), clamp(skora[2] + (l - skora[2]) * d - zl + w, 0, 1)];
  }
  // ——— morfy tożsamości ———
  const morfy: Record<string, number> = {};
  // 32 parametry kształtu z profilu DNA (0..1, ~normalne) → pierwsze 32 morfy; pozostałe z generatora DNA
  MORFY_TOZSAMOSCI.forEach(([n, a, b], i) => {
    const t = i < prof.twarz.length ? prof.twarz[i] : g(R);
    const tt = clamp(0.5 + (t - 0.5) * 1.9, 0, 1); // profil ma wąski rozkład (średnia z 3) — rozciągnięcie
    morfy[n] = a < 0 ? a + (b - a) * tt : b * Math.max(0, tt - 0.45) / 0.55;
  });
  // budowa ciała / tusza zależy od wieku i roli
  const tusza0 = (R() - 0.5) * 0.8 + (rola === "prezes" || rola === "kibic" ? 0.5 : rola === "trener" || rola === "sztab" || rola === "sedzia" || rola === "policjant" || rola === "steward" ? 0.2 : 0) * (0.35 + 0.65 * ss(22, 45, wiek)) + (prof.postura.budowa - 1) * 1.5; // „etat zza biurka” widać dopiero z latami
  R(); const tuszaWiek = 0; // przybieranie na wadze z wiekiem: generator starzenia (S.tusza → morfy tusza/waga/policzki/szyja)
  // prawdziwy wzrost i waga (BMI) mają pierwszeństwo przed tuszą z DNA: sportowcy 20–26 (mięśnie), ok. 23 = neutralnie
  const tuszaB = znane?.bmi != null && Number.isFinite(znane.bmi) ? clamp((znane.bmi - 23) / 3.5, -1, 1.6) * (gracz ? 0.5 : 0.65) : null;
  const tusza = tuszaB ?? tusza0;
  morfy.waga = clamp(tusza + tuszaWiek, 0, 1.2); morfy.chudy = clamp(-tusza * 1.5, 0, 1) * (gracz ? 1 : 0.6);
  morfy.tusza = clamp(morfy.tusza + morfy.waga * 0.4, -0.5, 1.1);
  morfy.mlody = 0; morfy.stary = 0; // wiek: przyrosty z generatora starzenia (po morfach płci, niżej)
  morfy.afryka = afr; morfy.azja = azjata;
  morfy.oczy_wiel = clamp(morfy.oczy_wiel - 0.15, -0.8, 0.5); // mniejsze oczy (mniej „lalkowato”)
  if (K && !o.dziecko) { // kobieta: baza żeńska MakeHuman + delikatniejsza żuchwa, mniejszy nos, pełniejsze usta
    morfy.kobieta = 1;
    morfy.brwi_luk = clamp(morfy.brwi_luk - 0.45, -0.6, 0.3); morfy.nos_dl = clamp(morfy.nos_dl - 0.2, -0.8, 0.5); morfy.glowa_szer = clamp(morfy.glowa_szer - 0.25, -0.6, 0.4);
    morfy.kosci_pol = clamp(morfy.kosci_pol + 0.2, -0.4, 1); morfy.oczy_wiel = clamp(morfy.oczy_wiel + 0.08, -0.4, 0.5); morfy.broda_wysun = clamp(morfy.broda_wysun - 0.2, -0.6, 0.5);
    morfy.szczeka = clamp(morfy.szczeka - 0.35, -0.8, 0.6); morfy.broda_szer = clamp(morfy.broda_szer - 0.25, -0.8, 0.6); morfy.nos_szer = clamp(morfy.nos_szer - 0.2, -0.8, 0.6);
    morfy.nos_garb = clamp(morfy.nos_garb - 0.3, -0.6, 0.6); morfy.usta_gorna = clamp(morfy.usta_gorna + 0.2, -0.5, 1); morfy.usta_dolna = clamp(morfy.usta_dolna + 0.2, -0.5, 1);
    morfy.waga = Math.min(morfy.waga * 0.5, 0.35); morfy.chudy = Math.max(morfy.chudy, 0.2); morfy.tusza = clamp(morfy.tusza - 0.35, -0.6, 0.15); morfy.szyja = clamp(morfy.szyja - 0.6, -0.8, 0);
    morfy.szczeka = Math.min(morfy.szczeka, 0.05); morfy.broda_szer = Math.min(morfy.broda_szer, 0.05); morfy.glowa_szer = Math.min(morfy.glowa_szer, 0.1); morfy.policzki = Math.min(morfy.policzki, 0.15);
    morfy.glowa_kwadr = 0; morfy.broda_dl = clamp(morfy.broda_dl - 0.2, -0.6, 0.3); morfy.nos_szer = Math.min(morfy.nos_szer, 0.1); morfy.uszy_wiel = Math.min(morfy.uszy_wiel, 0);
  }
  // 2.2.0: sportowiec ma szczupłą twarz (8–13% tkanki tłuszczowej) — pełne policzki tylko przy prawdziwej dużej wadze; bez tego szczupły piłkarz miewał okrągłą twarz dziecka
  if ((gracz || rola === "sedzia") && !K) { const d = clamp(tuszaB ?? 0, 0, 0.6); morfy.tusza = Math.min(morfy.tusza, 0.12 + d * 0.6); morfy.waga = Math.min(morfy.waga, 0.18 + d * 0.6); morfy.policzki = Math.min(morfy.policzki, 0.2 + d * 0.3); morfy.glowa_okr = Math.min(morfy.glowa_okr ?? 0, 0.3); }
  // 2.0.0: suwaki z edytora (wartość bezwzględna morfu) + kształt głowy (przyrosty)
  if (W) {
    for (const [k, v] of Object.entries(W)) if (k.startsWith("m_") && Number.isFinite(v)) morfy[k.slice(2)] = clamp(v, -1, 1.2);
    if (wj("ksztaltGlowy")) for (const [k, d] of Object.entries(KSZTALTY_GLOWY[Math.round(W.ksztaltGlowy)]?.d ?? {})) morfy[k] = clamp((morfy[k] ?? 0) + d, -1, 1.2);
  }
  // starzenie i dojrzewanie (generator starzenia): stary/młody, opadanie policzków i powiek, cieńsze usta, dłuższe uszy i nos
  for (const [k, d] of Object.entries(S.morfy)) morfy[k] = clamp((morfy[k] ?? 0) + d * (K && (k === "uszy_wiel" || k === "nos_dl") ? 0.7 : 1), -1.2, 1.3);
  // ——— blizny, smaczki ———
  const SL = H?.slady; // ślady kariery (złamany nos, blizny po urazach) — na stałe od sezonu urazu
  const blizna = D.nosLamany || SL?.nos != null ? 3 : SL?.blizna ? SL.blizna : D.blizna > 0 ? [1, 2, 4][Math.floor(D.blizna * 3) % 3] : 0;
  if (blizna === 3) { morfy.nos_garb = clamp(morfy.nos_garb + 0.5, -1, 1.2); morfy.nos_luk = clamp(morfy.nos_luk + 0.4, -1, 1); }
  const jasna = 1 - ss(1.5, 3.5, sk);
  const piegi = jasna * (D.piegi > 0 ? 0.3 + D.piegi * 0.7 : 0) * (1 - ss(40, 65, wiek) * 0.5);
  let pieprzyki = D.pieprzyki + (R3() < 0.3 ? Math.floor(R3() * 3) : 0);
  if (wj("pieprzyki")) pieprzyki = Math.round(W!.pieprzyki); if (wj("znamie") && W!.znamie > 0) pieprzyki += 1;
  const tradzik = wj("tradzik") ? W!.tradzik * (1 - ss(19, 27, wiek)) : 0; // trądzik młodzieńczy znika z wiekiem
  const plamy = S.plamy * (0.8 + R3() * 0.4) + tradzik * 0.25; // plamy soczewicowate: wiek skóry, słońce, karnacja (generator starzenia)
  const genyZmarszczek = 0.6 + R3() * 0.8 - ciemna * 0.25;
  const zmarszczki = S.zmarszczkiOgolne; void genyZmarszczek; // palenie, słońce, melanina i geny — generator starzenia
  const wory = clamp(R3() * 0.35 + S.wory * 0.65, 0, 1);
  // (worki pod oczami z wiekiem: morf oczy_wory z generatora starzenia — wyżej)
  // ——— oczy ———
  const oczy = wj("kolorOczu") ? hex(KOLORY_OCZU_EDYTOR[clamp(Math.round(W!.kolorOczu), 0, KOLORY_OCZU_EDYTOR.length - 1)]) : znane?.oczy && /^#[0-9a-fA-F]{6}$/.test(znane.oczy) ? hex(znane.oczy) : hex(kolorOczu(ciemna > 0.5 || azjata ? OCZY_CIEMNE : POLUDNIE.test(kraj) ? OCZY_POLUDNIE : OCZY_POLNOC, h));
  // ——— włosy ———
  let wl: [number, number, number];
  if (znane?.wlosy && /^#[0-9a-fA-F]{6}$/.test(znane.wlosy)) wl = hex(znane.wlosy);
  else if (wj("kolorWlosow")) { wl = hex(KOLORY_WLOSOW_EDYTOR[clamp(Math.round(W!.kolorWlosow), 0, KOLORY_WLOSOW_EDYTOR.length - 1)]); }
  else if (o.cechy?.wlosy != null && Number.isFinite(o.cechy.wlosy)) wl = hex(KOLORY_WLOSOW[Math.abs(Math.floor(o.cechy.wlosy)) % KOLORY_WLOSOW.length]); // wybór z kreatora — cała paleta (także siwe i platyna)
  else if (ciemna > 0.5 || azjata) wl = hex(KOLORY_WLOSOW[(h >>> 3) % 2]);
  else if (POLUDNIE.test(kraj)) wl = hex(KOLORY_WLOSOW[(h >>> 3) % 3]);
  else { const t = R2(); wl = hex(KOLORY_WLOSOW[t < 0.08 ? 0 : t < 0.3 ? 1 : t < 0.55 ? 2 : t < 0.75 ? 3 : t < 0.88 ? 4 : t < 0.96 ? 5 : 6]); if (R2() < 0.04) wl = [0.53, 0.29, 0.165]; }
  if (wj("pasemka") && W!.pasemka > 0 && !znane?.wlosy) wl = lerp3(wl, hex("#cdb07a"), clamp(W!.pasemka, 0, 1) * 0.55); // 2.2.0 (KP3): rozjaśnienie także na naturalnym kolorze włosów
  // kolor włosów wyraźnie odróżnialny od skóry (blond / siwe na jasnej karnacji nie może zlać się z czołem):
  // gdy jasności są zbyt bliskie — włosy ciemniejsze i bardziej nasycone (złocisty blond, popielaty siwy)
  {
    const lum = (c: number[]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
    const lh = lum(wl), ls = lum(skora);
    if (Math.abs(lh - ls) < 0.2) {
      const cel = clamp(ls - 0.22, 0.03, 1), k = clamp(cel / Math.max(0.02, lh), 0.45, 1);
      const sr = (wl[0] + wl[1] + wl[2]) / 3;
      wl = [0, 1, 2].map((i) => clamp((sr + (wl[i] - sr) * 1.3) * k, 0, 1)) as [number, number, number];
    }
  }
  const startSiwizny = 38 + R2() * 22 - (R2() < 0.1 ? 8 : 0);
  R2(); void startSiwizny; let siwizna = S.siwizna; // siwienie z genów (początek, tempo; kobiety zwykle farbują do ~60–75 lat)
  // P11: kolor włosów sprawdzony ręcznie na zdjęciu (pewny) — siwe (7, 8) to siwe, inny kolor: siwienie z genów słabsze (zdjęcie
  // pokazało, ile siwizny jest teraz; z wiekiem dalej rośnie)
  const siwP = wz?.pewny === 1 && wj("kolorWlosow") && !znane?.wlosy ? ([7, 8].includes(Math.round(W!.kolorWlosow)) ? (x: number) => Math.max(x, 0.6) : (x: number) => x * 0.3) : (x: number) => x; // włosy, broda, brwi
  siwizna = siwP(siwizna);
  // genetyka łysienia (ok. połowa mężczyzn łysieje w jakimś stopniu do 50 r.ż.)
  const geny = D.lysienieGen;
  const startLys = 20 + geny * 45;
  const postep = clamp((wiek - startLys) / 22, 0, 1);
  let zakola = clamp(postep * (0.5 + R2() * 0.6) + (R2() < 0.3 ? 0.15 : 0) * ss(18, 30, wiek), 0, 1);
  let lysina = geny < 0.35 ? clamp((wiek - startLys - 6) / 20, 0, 1) * (0.5 + R2() * 0.5) : 0;
  let linia = 0.04 * (R2() - 0.4) + postep * 0.12 * (0.5 + R2());
  void zakola; void lysina; // (losowania zostają — stały strumień dla dalszych cech)
  { const wl = ((h >>> 13) % 1000) / 1000; zakola = S.zakola; lysina = S.lysina; linia = 0.035 * (wl - 0.4) + S.linia; } // Norwood z genów (część nigdy nie łysieje)
  if (wj("linia")) linia += W!.linia;
  if (K) { zakola = 0; lysina = 0; linia = 0.02 * (R2() - 0.5); }
  const lysyW = znane?.lysy ?? (wz && wj("lysy") && W!.lysy >= 0.1 ? clamp(W!.lysy, 0, 1) : null); // P11: łysienie ze zdjęcia-wzoru (jak dane tekstowe); < 0,1 — łysienie z wiekiem z DNA
  if (lysyW != null) { zakola = clamp(lysyW * 1.1, 0, 1); lysina = lysyW > 0.5 ? (lysyW - 0.4) * 1.4 : 0; linia = lysyW * 0.18; }
  else if (znane?.dlugosc != null && znane.dlugosc >= 1.4) { zakola = Math.min(zakola, 0.35); lysina = 0; } // długie włosy z danych (#52): bez łysienia z DNA, które zdjęłoby fryzurę z kart
  // fryzura i zarost: etapy życia z DNA (generator starzenia, styl.ts) — zmiana stylu z wiekiem, łysiejący skracają/golą,
  // starsi panowie częściej z wąsami; „ulubiony” styl z profilu DNA wraca w kolejnych etapach
  const sty = stylWCzasie(dna, wiek, { plec, pochodzenie: kS.pochodzenie, ciemna, azja: !!azjata, ulubionaFryzura: D.fryzura, ulubionyZarost: D.zarost });
  R2(); const Rf = losowe(hash32(seed + "#f" + sty.etap));
  let fryzura: number;
  const stylZapisany = o.cechy?.stylWlosow;
  R2(); Rf(); fryzura = K ? 0 : sty.fryzura;
  if (stylZapisany != null && Number.isFinite(stylZapisany) && !znane) fryzura = [0, 1, 2, 3, 4, 7, 2, 1][Math.abs(Math.floor(stylZapisany)) % 8];
  const fryzDanych = !K && znane?.fryzura != null && [4, 5, 6].includes(znane.fryzura) ? znane.fryzura : null;
  if (fryzDanych != null) fryzura = fryzDanych;
  else {
  if (!gracz && (fryzura === 5 || fryzura === 6) && wiek > 40) fryzura = 0;
  if (wiek > 55 && fryzura === 4) fryzura = 0;
  }
  let dlugosc = fryzura === 3 ? 0 : fryzura === 1 ? 0.5 : fryzura === 0 ? 1 : fryzura === 2 ? 1.6 : fryzura === 7 ? 2.2 : fryzura === 4 ? 2.2 : 2.6;
  if (znane?.dlugosc != null) { dlugosc = clamp(znane.dlugosc, 0, 3); if (fryzura === 5 || fryzura === 4) { /* zostaw */ } else fryzura = dlugosc < 0.3 ? 3 : dlugosc < 0.8 ? 1 : dlugosc < 1.4 ? 0 : dlugosc < 2.2 ? 2 : 7; }
  if (K) { // fryzury kobiece: 10 długie, 11 kucyk, 12 bob, 13 krótkie, 14 loki/afro, 15 kok (kucyk związany wysoko)
    const fk = Rf(); fryzura = sty.fryzura >= 10 ? sty.fryzura : 13;
    if ((rola === "sedzia" || rola === "policjant" || rola === "steward" || o.dziecko) && fryzura !== 11 && fryzura !== 15) fryzura = fk < (o.dziecko ? 0.85 : 0.65) ? 11 : 15; // związane włosy na służbie i u dziewczynek na boisku
    dlugosc = fryzura === 13 ? 1.4 : fryzura === 12 || fryzura === 16 ? 2.2 : 3;
  }
  // 2.0.0: fryzura z edytora — trzymana do ok. 33 lat; potem łysiejący przechodzą na styl z etapu życia (krótko/ogolona)
  const fe = !K && wj("fryzura") ? FRYZURY_EDYTORA[clamp(Math.round(W!.fryzura), 0, FRYZURY_EDYTORA.length - 1)] : undefined;
  const feAktywna = !!fe && fryzDanych == null && (wiek < 33 || !(lysina > 0.15 && [0, 1, 3].includes(sty.fryzura)));
  if (fe && feAktywna) { fryzura = fe.f; dlugosc = wj("dlugosc") ? clamp(W!.dlugosc, 0, 3) : fe.dl; }
  else if (wj("dlugosc") && fryzDanych == null) dlugosc = clamp(W!.dlugosc, 0, 3); // 2.2.0 (KP3): suwak „Długość” działa także bez wybrania fryzury
  if (lysina > 0.55 && (fryzura === 2 || fryzura === 7) && R2() < 0.7 && znane?.dlugosc == null) { fryzura = R2() < 0.5 ? 3 : 1; dlugosc = fryzura === 3 ? 0 : 0.5; }
  if (!K && wiek > 62) dlugosc *= 1 - ss(62, 85, wiek) * 0.3; // starsi panowie — krócej (rzadsze, cieńsze włosy)
  const boki = fryzura === 2 ? 0.2 + Rf() * 0.4 : fryzura === 1 || fryzura === 3 ? 0.6 : fryzura === 0 ? 0.55 + Rf() * 0.35 : 1;
  const gestosc = S.gestosc; void geny; // przerzedzenie z generatora starzenia
  // ——— zarost ———
  let zarost: number;
  const zr = R3();
  const zapis = o.cechy?.zarost;
  if (S.zarost < 0.12) zarost = 0; // zarost pojawia się z dojrzewaniem (wiek z genów 14,5–21)
  else if (K) zarost = 0;
  else if (znane?.zarost != null) zarost = clamp(Math.round(znane.zarost), 0, 6);
  else if (zapis != null && Number.isFinite(zapis)) zarost = [0, 1, 2, 5][Math.abs(Math.floor(zapis)) % 4];
  else if (wj("zarost")) { zarost = clamp(Math.round(W!.zarost), 0, 6); R3(); }
  else { R3(); zarost = sty.zarost; void zr; } // etap życia (styl.ts): broda zapuszczona po 30., wąsy u starszych, gładko na nowej pracy…
  const wybrany = (zapis != null && Number.isFinite(zapis) || wj("zarost")) && znane?.zarost == null; // wybór gracza w kreatorze — bez korekt losowych
  const zarostDanych = znane?.zarost != null && S.zarost >= 0.12 && !K; // broda/wąsy z publicznych danych — bez korekt losowych
  if (!wybrany && !zarostDanych && azjata && zarost >= 2 && R3() < 0.6) zarost = 1;
  if (!wybrany && !zarostDanych && S.zarost < 0.6 && zarost >= 2) zarost = 1;
  if (S.zarost < 0.35 && zarost >= 2 && !zarostDanych) zarost = 1; // 2.1.12: nastolatek (dojrzewanie) nie zapuści brody, także z wyboru w kreatorze
  if (!wybrany && !zarostDanych && wiek < 21 && zarost >= 2 && (wiek < 19 || (h >>> 7) % 100 < 65)) zarost = 1; // osiemnastolatek bez brody trzydziestolatka; pełniejsza dopiero po dwudziestce
  if ((rola === "sedzia" || rola === "policjant") && !wz) zarost = zarost >= 3 ? 1 : zarost; // sędzia z wzoru — zarost jak na wzorze
  // wybór z kreatora („Broda”, „Wąsy”) ma być wyraźnie widoczny także u 18–19-latka
  R3(); const zarostDl = wj("zarostGest") && zarost > 0 ? clamp(W!.zarostGest, 0, 1) * (0.4 + 0.6 * S.zarost) : Math.max(clamp(sty.dlugoscZarostu, 0, 1) * S.zarost, wybrany && zarost >= 2 ? 0.75 : 0, zarostDanych && zarost >= 2 ? (zarost === 3 ? 0.7 : 0.5) : 0);
  const gladko = wybrany && zarost === 0;
  // 2.1.12: sinienie po goleniu rośnie z dojrzewaniem (S.zarost) — 15-latek nie ma ciemnego cienia zarostu
  const zarostCien = (gladko ? 0 : jasna > 0.5 ? 0.25 + R3() * 0.5 : 0.15) * (S.zarost < 0.12 ? 0 : Math.min(1, S.zarost / 0.6));
  // ——— brwi ———
  const brwiGrub = clamp(0.35 + g(R3) * 0.8 + ciemna * 0.1 + (K ? 0 : ss(50, 78, wiek) * 0.22), 0.25, 1.35) * (K ? 0.55 : 1) /* u starszych panów brwi gęstnieją */, brwiLuk = (R3() - 0.4) * 0.8 + (K ? 0.35 : 0), brwiKat = (R3() - 0.5) * 0.6;
  let brwiGest = clamp(0.55 + R3() * 0.45 - ss(55, 80, wiek) * (K ? 0.2 : 0.05), 0.4, 1); const brwiPrzerwa = 0.006 + R3() * 0.01;
  let bG = brwiGrub, bL = brwiLuk, bK = brwiKat;
  if (wj("brwiGrub")) bG = clamp(W!.brwiGrub, 0.25, 1.35) + ss(50, 78, wiek) * 0.15; if (wj("brwiLuk")) bL = W!.brwiLuk; if (wj("brwiKat")) bK = W!.brwiKat; if (wj("brwiGest")) brwiGest = clamp(W!.brwiGest - ss(55, 80, wiek) * 0.05, 0.4, 1);
  // ——— dodatki ———
  const Ro = losowe(hash32(seed + "#o"));
  // okulary poza boiskiem: profil DNA, a od 2.0.0 także gen wzroku (generator starzenia: prezbiopia ok. 45 l., krótkowzroczni wcześniej)
  let okularyDna = !gracz && (D.okulary || (wiek > 55 && Ro() < 0.25) || S.okulary > 0) && wiek >= 26 ? 1 + Math.floor(Ro() * 3) : 0;
  if (!gracz && wj("okulary") && W!.okulary >= 2) okularyDna = clamp(Math.round(W!.okulary) - 1, 1, 3); // oprawki wybrane w kreatorze (poza boiskiem)
  if (wj("okulary") && W!.okulary === 1) okularyDna = 0; // soczewki
  // okulary z danych tylko poza boiskiem (trener, sztab); zawodnik gra bez okularów (soczewki)
  const okulary = !gracz && znane?.okulary != null ? clamp(Math.round(znane.okulary), 0, 3) : okularyDna;
  const kolOk: [number, number, number] = okulary === 1 ? [0.55, 0.52, 0.48] : Ro() < 0.5 ? [0.06, 0.05, 0.05] : [0.25, 0.14, 0.08];
  let kolczyk = K ? (Ro() < 0.65 ? 2 : 0) : gracz && wiek < 34 && D.kolczyk ? (Ro() < 0.6 ? 1 : 2) : 0;
  if (wj("bizuteria")) kolczyk = W!.bizuteria === 1 ? 1 : W!.bizuteria === 2 ? 2 : 0;
  // 2.1.13: opaska na włosy z jednego źródła (kreator → nawyk z DNA) — ta sama co na modelu w meczu i na karcie sprzętu
  const opW = gracz ? opaskaWlosowOsoby(dna) : null;
  const opaska = opW ? 1 : 0, rodzajOpaski = opW?.rodzaj ?? "opaska";
  const kolorOpaski = ((h: string): [number, number, number] => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; })(opW?.kolor ?? "#111111");
  // ——— mimika ———
  const Rm = losowe(hash32(seed + "#m")); const Pm = prof.mimika;
  const usmS = ((h >>> 5) % 1000) / 1000;
  const mimika: StylMimiki = {
    intensywnosc: Pm.intensywnosc, asymetria: clamp(Pm.asymetria * 2.8, -1, 1), neutralBrwi: clamp(-Pm.brwi * 0.42 - Pm.neutralna * 0.18, -0.26, 0.2), /* spokojna twarz: brwi raz lekko ściągnięte, raz uniesione — nikt nie patrzy spode łba */
    neutralUsta: clamp(Pm.neutralna * 0.42 + 0.07 + (usmS < 0.36 ? 0.1 + 0.35 * usmS : 0), -0.1, 0.32) /* spokojna twarz: kąciki poziomo, co trzecia osoba z lekkim uśmiechem jak na oficjalnych portretach */, mruganie: Pm.mruganie * 60, zebyUsmiech: Rm(),
    cechy: { brwi: Rm() * 2 - 1, oczy: Rm() * 2 - 1, nos: Rm() * 2 - 1, usta: Rm() * 2 - 1, zacisk: Rm() * 2 - 1, szczeka: Rm() * 2 - 1, policzki: Rm() * 2 - 1, brwiAs: (Rm() * 2 - 1) * (Rm() < 0.35 ? 1 : 0.4), mruz: Rm() ** 2 },
  };
  if (wj("usmiech")) mimika.zebyUsmiech = [0.08, 0.5, 0.95][Math.round(W!.usmiech)] ?? mimika.zebyUsmiech;
  const tatW = wj("tatuaze") ? [0, 3, 4, 2][Math.round(W!.tatuaze)] ?? 0 : 0;
  const nastroj = clamp(o.nastroj ?? 0, -1, 1);
  const em: EmocjaTwarzy = nastroj >= 0 ? { radosc: nastroj * 0.45 } : { smutek: -nastroj * 0.35, zlosc: -nastroj * 0.15 * (mimika.neutralBrwi > 0 ? 1 : 0.3) };
  const mimPortret = { ...mimika, intensywnosc: mimika.intensywnosc * 0.7, neutralUsta: mimika.neutralUsta * 0.6, neutralBrwi: mimika.neutralBrwi * 0.6 };
  Object.assign(morfy, morfyMimiki(mimPortret, em));
  const wynik: ParametryTwarzy = {
    wersja: WERSJA, ...(o.dziecko ? { dziecko: o.dziecko } : {}), plec, sport: gracz || rola === "sedzia", ...(rola === "kibic" ? { kibic: true } : {}), fryzura3d: fe && feAktywna ? (lysina > 0.3 || zakola > 0.45 ? null : fe.k) : fryzura3d(fryzura, lysina, zakola, Rf, { krecone: ciemna > 0.5 || ((h >>> 19) % 100) < 11, ciemna: ciemna > 0.5, wiek }), wiek, morfy, skora,
    rumieniec: wj("rumieniec") ? clamp(W!.rumieniec, 0, 1) + S.skora.rumien + tradzik * 0.3 : 0.2 + R3() * 0.6 * jasna + S.skora.rumien + tradzik * 0.3, opalenizna: wj("opalenizna") ? W!.opalenizna : opalenizna, piegi: wj("piegi") ? clamp(W!.piegi, 0, 1) * (1 - ss(40, 65, wiek) * 0.5) : piegi, pieprzyki, blizna, plamy, zmarszczki, wory, oczy,
    tatuaze: znane?.tatuaze ? clamp(Math.round(znane.tatuaze), 0, 2) : tatW, ...(tatW ? { tatuazZiarno: wj("tatuazWzor") ? (dna ^ Math.imul(Math.round(W!.tatuazWzor) + 1, 0x2f6b9a1d)) >>> 0 : dna, tatuazBlakniecie: wyblakniecieTatuazu(wiek, wj("tatuazWiek") ? W!.tatuazWiek : 19) } : {}),
    wzorSiwienia: S.wzorSiwienia,
    wlosy: wl, siwizna, fryzura, dlugosc, linia, zakola, lysina, boki, gestosc, zarost, zarostDl, zarostCien, gladko,
    brwiGrub: bG, brwiLuk: bL, brwiKat: bK, brwiGest, brwiPrzerwa, okulary, kolorOkularow: kolOk, kolczyk, opaska, rodzajOpaski, kolorOpaski, markaOpaski: opW?.marka ?? null,
    odchylenie: fryzura === 11 || fryzura === 15 || fryzura === 6 ? ((h & 1) ? 0.26 : -0.26) : ((h >>> 9) % 1000 / 1000 - 0.35) * 0.28 /* kucyk/kok widoczny z boku */, mimika, ziarno: (h % 9973) / 9973,
    starzenie: { siwZarostu: siwP(S.siwiznaZarostu), siwBrwi: siwP(S.siwiznaBrwi), czolo: S.zmarszczki.czolo, kurze: S.zmarszczki.kurze, bruzdy: S.zmarszczki.bruzdy, lwia: S.zmarszczki.lwia, usta: S.zmarszczki.usta, szyja: S.zmarszczki.szyja, norwood: S.norwood },
  };
  if (!o.dziecko) return wynik;
  // dziecko: gładka cera bez śladów wieku i golenia, żywszy rumieniec, delikatne brwi, spokojna, pogodna mina
  return { ...wynik, zmarszczki: 0, wory: 0, plamy: 0, zarost: 0, zarostCien: 0, zarostDl: 0, siwizna: 0, blizna: 0, lysina: 0, zakola: 0, linia: Math.min(0, wynik.linia), pieprzyki: Math.min(2, wynik.pieprzyki), rumieniec: Math.max(0.45, wynik.rumieniec), gestosc: Math.max(0.9, wynik.gestosc), mimika: { ...mimika, neutralBrwi: Math.min(-0.06, mimika.neutralBrwi), neutralUsta: Math.max(0.1, mimika.neutralUsta) } };
}

/** Fryzura z kartami włosów (wlosy/karty.ts, styl kart) dla kodu fryzury; null = tylko malowana (maszynka, ogolona, łysienie).
 *  Warianty w obrębie kodu (undercut, przedziałek, grzywka, warkocz…) z Rf — stałe w danym etapie życia (styl.ts). */
function fryzura3d(f: number, lysina: number, zakola: number, R: () => number, o: { krecone: boolean; ciemna: boolean; wiek: number }): string | null {
  if (lysina > 0.3 || (zakola > 0.45 && f < 10)) return null;
  const r = R();
  switch (f) {
    case 0: return lysina < 0.15 && zakola < 0.4 ? "krotkie" : null;
    case 2: return o.krecone && r < 0.35 ? "kreconeM" : o.wiek < 36 && r < 0.45 ? "undercut" : "boki";
    case 7: return o.krecone && r < 0.5 ? "kreconeM" : r < 0.4 ? "zaczes" : r < 0.75 ? "przedzialek" : "grzywka";
    case 4: return o.ciemna ? "afro" : "kreconeM";
    case 5: return o.ciemna && r < 0.4 ? "warkoczyki" : "dredy";
    case 6: return "kokM";
    case 10: return o.krecone && r < 0.7 ? "krecone" : r < 0.35 ? "fale" : "dlugie";
    case 11: return r < 0.3 ? "warkocz" : "kucyk";
    case 12: return "bob"; case 16: return "bobPodw"; case 13: return "pixie"; case 14: return "afroK"; case 15: return "kok";
    default: return null;
  }
}

// ——— rejestr osób (jedno źródło prawdy wyglądu) ———
// Portret (Twarz.tsx) zna imię i nazwisko, wiek i kraj osoby; sceny 3D bez stanu gry (konferencja, rozmowa: trener) znają tylko DNA.
// Portret zapisuje osobę pod jej DNA, a model 3D uzupełnia brakujące dane z rejestru — ta sama płeć, wiek, fryzura i zarost.
const rejestr = new Map<number, OsobaTwarzy>();
export function zapamietajOsobe(o: OsobaTwarzy) {
  if (o.dna == null || !o.seed) return;
  const k = o.dna >>> 0; if (rejestr.has(k)) rejestr.delete(k);
  rejestr.set(k, { dna: k, seed: o.seed, wiek: o.wiek, kraj: o.kraj, rola: o.rola, plec: o.plec, cechy: o.cechy, realna: o.realna });
  if (rejestr.size > 4000) rejestr.delete(rejestr.keys().next().value as number);
}
/** Osoba uzupełniona danymi z rejestru portretów (gdy scena 3D podała tylko DNA i techniczny klucz). */
export function uzupelnijOsobe(o: OsobaTwarzy): OsobaTwarzy {
  if (o.dna == null) return o;
  const r = rejestr.get(o.dna >>> 0); if (!r) return o;
  const techniczny = !o.seed || /^(seed:|trener-|osoba:)/.test(o.seed);
  return { ...o, seed: techniczny ? r.seed : o.seed, wiek: o.wiek ?? r.wiek, kraj: o.kraj ?? r.kraj, plec: o.plec ?? r.plec, cechy: o.cechy ?? r.cechy, realna: o.realna ?? (techniczny || r.seed === o.seed ? r.realna : undefined) };
}

/** DNA osoby do twarzy: zapisane DNA, a gdy brak — hasz napisu (np. imię i nazwisko). */
export function dnaTwarzy(o: OsobaTwarzy): number { return o.dna != null ? o.dna >>> 0 : haszDna("nazwa:" + (o.seed || "?")); }

/** Klucz pamięci podręcznej portretu (zmienia się, gdy zmieni się wiek lub nastrój w 3 przedziałach). */
export function kluczPortretu(o: OsobaTwarzy): string {
  const n = o.nastroj ?? 0, nb = n > 0.35 ? 1 : n < -0.35 ? -1 : 0;
  const c = o.cechy ? `${o.cechy.skora ?? ""},${o.cechy.wlosy ?? ""},${o.cechy.stylWlosow ?? ""},${o.cechy.zarost ?? ""}` : "";
  const st = o.stroj && (!o.przezroczyste || o.popiersie) ? `${o.stroj.baza}${o.stroj.dodatek}${o.stroj.wzor ?? ""}${o.stroj.sponsor ?? ""}${o.stroj.herb ? o.stroj.herb.length + o.stroj.herb.slice(-24) : ""}${o.stroj.kolnierz ?? ""}` : "";
  const pz = o.cechy?.wlosy != null && postarzanieZdjec() ? "|pz" : ""; // wygląd ze zdjęcia postarzany (ustawienie gracza)
  const zn = cechyRealne(o), wz = twarzWzoru({ seed: o.seed, realna: o.realna, dna: dnaTwarzy(o) });
  const rz = (zn ? `|r${hash32(JSON.stringify(zn)).toString(36)}` : "") + (wz ? `|p${hash32(JSON.stringify(wz)).toString(36)}` : ""); // cechy realnej osoby i (P8) twarz z wzoru — zmiana danych = nowy portret tylko tej osoby
  const wh = `${kluczWygladu(o.dna != null ? o.dna : undefined)}${kluczHistorii(o.dna)}`; // 2.0.0: edytor wyglądu, stres i ślady kariery
  const mo = (() => { const r = o.rola ?? "zawodnik"; if (r !== "zawodnik" && r !== "junior" && r !== "bramkarz") return ""; try { const w = opaskaWlosowOsoby(dnaTwarzy(o)); return w?.marka ? `|mo${w.marka}` : ""; } catch { return ""; } })(); // 2.1.14: logo marki butów na opasce
  return `v${WERSJA}${pz}${rz}${wh}${mo}|${st}|${o.przezroczyste ? (o.popiersie ? "tp" : "t") : ""}|${dnaTwarzy(o)}|${o.plec ?? ""}|${o.seed}|${Math.round(o.wiek ?? -1)}|${o.kraj ?? ""}|${o.rola ?? ""}|${nb}|${c}`;
}
