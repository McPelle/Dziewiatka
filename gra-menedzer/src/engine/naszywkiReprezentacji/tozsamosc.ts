// TOŻSAMOŚĆ EDYCJI turnieju (#1162 E) — dla edycji bez ogłoszonego logo (po ostatniej prawdziwej) gra projektuje komplet
// identyfikacji jak organizator: motyw kolorystyczny gospodarza (barwy flag), wariant układu w rodzinie marki turnieju, wzór
// wypełnienia, symbol kraju, maskotka (gatunek kojarzony z krajem-gospodarzem, imię złożone z sylab „w języku” gospodarza,
// przy dwóch gospodarzach — para jak bliźniaki EURO 2008 czy Sławek i Sławko z EURO 2012), hasło edycji (po angielsku, jak
// w prawdziwych kampaniach, z polskim tłumaczeniem) i obrońca tytułu (z archiwum świata reprezentacji).
// Wszystko deterministyczne: (klucz rozgrywek, rok, gospodarze) → zawsze ta sama tożsamość; gospodarze pochodzą z generatora
// gospodarzy (ziarno kariery), więc każda kariera ma własne, ale stałe edycje. Projekty są ORYGINALNE — żadnych prawdziwych
// logotypów, maskotek ani haseł (lista ZAKAZANE poniżej), tylko styl rodziny marki organizatora.
import { PO_KODZIE } from "../generatorSwiataReprezentacji/kraje";
import type { StanGry } from "../types";
import type { RozgrywkaR } from "./katalog";
import { barwyGospodarzy, jasnosc, kontrast, motywKraju, type Motyw } from "./motywy";

export type Wzor = "pasy" | "pionowe" | "fala" | "mozaika";
export const WZORY: Wzor[] = ["pasy", "pionowe", "fala", "mozaika"];

/** Część wizualna (wchodzi do rysunku logo i naszywki). */
export interface TozWizualna {
  /** wariant układu w rodzinie marki (0–3) */ wariant: number;
  wzor: Wzor;
  /** paleta gospodarza (barwy flag, bez prawie identycznych; 2–5) */ paleta: string[];
  motyw: Motyw;
  ziarno: number;
}

export type TypGlowy = "kot" | "psowate" | "mis" | "ptak" | "rogaty" | "slon" | "gad" | "dlugouchy";
export interface Maskotka { imie: string; gatunek: string; typ: TypGlowy; futro: string; opis: string; kraj: string; /** los wyglądu: strój, nakrycie głowy, dodatki (inny w każdej edycji) */ ziarno?: number; /** ogłoszona maskotka turnieju (prawdziwe imię i gatunek; rysunek gry) */ prawdziwa?: boolean }

export interface TozsamoscEdycji extends TozWizualna {
  klucz: string; rok: number; gosp: string[];
  /** true — projekt gry (edycja bez prawdziwego logo) */ generowana: boolean;
  maskotki: Maskotka[];
  haslo: { en: string; pl: string };
  /** obrońca tytułu (kod FIFA) — gdy znany */ obronca?: string;
  /** barwy na ekrany: tło i akcent z palety gospodarza (kontrastowe) */ tlo: string; akcent: string;
}

export function hasz(t: string): number { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/** Mały generator liczb z ziarna (mulberry32) — niezależny od reszty gry. */
function los(z: number) { let a = z >>> 0; const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { f, z: <T,>(t: readonly T[]) => t[Math.floor(f() * t.length)] }; }

/** Część wizualna tożsamości (bez stanu gry). */
export function tozWizualna(r: Pick<RozgrywkaR, "klucz" | "barwy" | "org">, rok: number | undefined, gosp: string[]): TozWizualna {
  const ziarno = hasz(`toz|${r.klucz}|${rok ?? 0}|${gosp.join(",")}`);
  const paleta = barwyGospodarzy(gosp, [r.barwy[0], r.barwy[2]], 5);
  return { wariant: ziarno % 4, wzor: WZORY[(ziarno >>> 3) % WZORY.length], paleta, motyw: motywKraju(gosp[0] ?? "", PO_KODZIE[gosp[0] ?? ""]?.konf ?? r.org), ziarno };
}

// ——— MASKOTKI ———
const L = (s: string) => s.split(" ");
// gatunek kojarzony z krajem (zwierzęta narodowe i symbole przyrody — bez symboli politycznych); [gatunek, typ głowy, futro]
const ZWIERZETA: Record<string, [string, TypGlowy, string]> = {
  POL: ["żubr", "rogaty", "#6b4a2b"], GER: ["orzeł", "ptak", "#3a3a3a"], ENG: ["lew", "kot", "#d9a441"], SCO: ["jednorożec", "rogaty", "#f2f2f2"], WAL: ["smok", "gad", "#c8102e"],
  NIR: ["zając", "dlugouchy", "#a87c50"], IRL: ["jeleń", "rogaty", "#8a5a33"], FRA: ["kogut", "ptak", "#1d4fa0"], ESP: ["ryś iberyjski", "kot", "#c99a5b"], POR: ["kogut", "ptak", "#c8102e"],
  ITA: ["wilk", "psowate", "#7d7d7d"], NED: ["lew", "kot", "#f28c28"], BEL: ["lew", "kot", "#e3b23c"], LUX: ["lew", "kot", "#d9a441"], SUI: ["świstak", "mis", "#9a7448"], AUT: ["kozica", "rogaty", "#7a5534"],
  DEN: ["łabędź", "ptak", "#f4f4f4"], NOR: ["łoś", "rogaty", "#6b4a2b"], SWE: ["łoś", "rogaty", "#7a5534"], FIN: ["niedźwiedź", "mis", "#6b4a2b"], ISL: ["sokół", "ptak", "#8a8a8a"], FRO: ["ostrygojad", "ptak", "#222222"],
  CZE: ["lew", "kot", "#e8e8e8"], SVK: ["ryś", "kot", "#c99a5b"], HUN: ["turul", "ptak", "#9a7448"], CRO: ["kuna", "psowate", "#8a5a33"], SRB: ["ryś", "kot", "#b58a55"], SVN: ["kozica", "rogaty", "#8a6a44"],
  BIH: ["ryś", "kot", "#c4975a"], MNE: ["orzeł", "ptak", "#7a5534"], MKD: ["ryś", "kot", "#c99a5b"], ALB: ["orzeł", "ptak", "#3a3a3a"], KOS: ["ryś", "kot", "#b58a55"],
  ROU: ["ryś", "kot", "#c4975a"], BUL: ["lew", "kot", "#d9a441"], GRE: ["sowa", "ptak", "#9a8a70"], CYP: ["muflon", "rogaty", "#a0703f"], TUR: ["kot", "kot", "#f2f2f2"], MLT: ["pszczoła", "dlugouchy", "#f2c500"],
  GEO: ["lew", "kot", "#d9a441"], ARM: ["muflon", "rogaty", "#8a6a44"], AZE: ["koń", "dlugouchy", "#8a5a33"], KAZ: ["irbis", "kot", "#dfe4e8"], UZB: ["tygrys", "kot", "#f28c28"],
  EST: ["jaskółka", "ptak", "#1d4fa0"], LVA: ["pliszka", "ptak", "#e8e8e8"], LTU: ["bocian", "ptak", "#f4f4f4"], SMR: ["sokół", "ptak", "#8a8a8a"], AND: ["kozica", "rogaty", "#7a5534"], MON: ["delfin", "gad", "#5b8fc9"],
  MAR: ["lew atlasu", "kot", "#c99a5b"], ALG: ["fenek", "psowate", "#e0b77a"], TUN: ["orzeł", "ptak", "#7a5534"], EGY: ["sokół", "ptak", "#c99a5b"], LBY: ["fenek", "psowate", "#e0b77a"],
  RSA: ["skocznik", "rogaty", "#b5763f"], NGA: ["orzeł", "ptak", "#3a3a3a"], GHA: ["orzeł", "ptak", "#5a4a3a"], CMR: ["lew", "kot", "#d9a441"], SEN: ["lew", "kot", "#d9a441"], CIV: ["słoń", "slon", "#9aa3ad"],
  KEN: ["lew", "kot", "#d9a441"], TAN: ["słoń", "slon", "#8f9aa5"], UGA: ["żuraw koroniasty", "ptak", "#6e7a86"], RWA: ["goryl", "mis", "#3a3a3a"], ETH: ["lew", "kot", "#c99a5b"], ZAM: ["orzeł", "ptak", "#5a4a3a"],
  ZIM: ["orzeł", "ptak", "#7a5534"], COD: ["lampart", "kot", "#e0a84a"], ANG: ["antylopa", "rogaty", "#7a4a2a"], NAM: ["oryks", "rogaty", "#d8c7a8"], BOT: ["zebra", "dlugouchy", "#f2f2f2"], MLI: ["słoń", "slon", "#9aa3ad"],
  GAB: ["pantera", "kot", "#2a2a2a"], EQG: ["żółw", "gad", "#4f8a3f"], MOZ: ["słoń", "slon", "#8f9aa5"], BEN: ["lampart", "kot", "#e0a84a"], TOG: ["lew", "kot", "#d9a441"], BFA: ["koń", "dlugouchy", "#7a4a2a"], GUI: ["słoń", "slon", "#9aa3ad"],
  JPN: ["żuraw", "ptak", "#f4f4f4"], KOR: ["tygrys", "kot", "#f28c28"], CHN: ["panda", "mis", "#f4f4f4"], KSA: ["sokół", "ptak", "#c99a5b"], QAT: ["oryks", "rogaty", "#f2efe6"], UAE: ["sokół", "ptak", "#a07a4a"],
  KUW: ["sokół", "ptak", "#9a7448"], BHR: ["oryks", "rogaty", "#f2efe6"], OMA: ["oryks", "rogaty", "#efe8d8"], IRN: ["gepard", "kot", "#e0b060"], IRQ: ["lew", "kot", "#d9a441"], JOR: ["oryks", "rogaty", "#f2efe6"],
  AUS: ["kangur", "dlugouchy", "#b5763f"], NZL: ["kiwi", "ptak", "#7a5a3a"], IND: ["tygrys", "kot", "#f28c28"], THA: ["słoń", "slon", "#9aa3ad"], VIE: ["bawół", "rogaty", "#5a5a5a"], IDN: ["waran", "gad", "#6e7a50"],
  MAS: ["tygrys malajski", "kot", "#f28c28"], SGP: ["lew", "kot", "#e3b23c"], PHI: ["orzeł", "ptak", "#7a5534"], LBN: ["cedrowik", "ptak", "#2f7d32"],
  ARG: ["piecownik", "ptak", "#b5763f"], BRA: ["ara", "ptak", "#1d7a3a"], CHI: ["huemul", "rogaty", "#7a5534"], BOL: ["lama", "dlugouchy", "#f2efe6"], PER: ["wikunia", "dlugouchy", "#c99a5b"],
  COL: ["kondor", "ptak", "#2a2a2a"], ECU: ["żółw słoniowy", "gad", "#6e7a50"], URU: ["nandu", "ptak", "#9a8a70"], PAR: ["jaguar", "kot", "#e0a84a"], VEN: ["trupiał", "ptak", "#f28c28"],
  USA: ["bizon", "rogaty", "#5a3a22"], CAN: ["bóbr", "mis", "#8a5a33"], MEX: ["aksolotl", "gad", "#f2a3b5"], CRC: ["leniwiec", "mis", "#a88a6a"], JAM: ["koliber", "ptak", "#1d7a3a"], PAN: ["harpia", "ptak", "#8a8a8a"],
  HON: ["jeleń", "rogaty", "#8a5a33"], GUA: ["kwezal", "ptak", "#1d7a3a"], SLV: ["motmot", "ptak", "#2a8ab0"], CUB: ["trogon", "ptak", "#1d4fa0"], TRI: ["ibis", "ptak", "#c8102e"], HAI: ["kogut", "ptak", "#c8102e"],
  FIJ: ["legwan", "gad", "#4f8a3f"], SAM: ["żółw morski", "gad", "#4f8a3f"], TGA: ["żółw morski", "gad", "#5a8a4f"], VAN: ["żółw morski", "gad", "#4f8a3f"], SOL: ["krokodyl", "gad", "#4f6a3f"], PNG: ["rajski ptak", "ptak", "#f2a33a"],
  NCL: ["kagu", "ptak", "#cfd4da"], TAH: ["delfin", "gad", "#5b8fc9"],
};
const ZAPAS_ZW: Record<string, [string, TypGlowy, string][]> = {
  UEFA: [["lis", "psowate", "#d9772b"], ["sowa", "ptak", "#9a8a70"], ["ryś", "kot", "#c99a5b"], ["niedźwiedź", "mis", "#6b4a2b"], ["jeleń", "rogaty", "#8a5a33"]],
  CAF: [["lew", "kot", "#d9a441"], ["słoń", "slon", "#9aa3ad"], ["gepard", "kot", "#e0b060"], ["antylopa", "rogaty", "#a0703f"], ["sęp", "ptak", "#5a4a3a"]],
  AFC: [["tygrys", "kot", "#f28c28"], ["żuraw", "ptak", "#f4f4f4"], ["pantera śnieżna", "kot", "#dfe4e8"], ["jak", "rogaty", "#3a2a1a"]],
  CONMEBOL: [["jaguar", "kot", "#e0a84a"], ["kondor", "ptak", "#2a2a2a"], ["lama", "dlugouchy", "#f2efe6"], ["tukan", "ptak", "#222222"]],
  CONCACAF: [["jaguar", "kot", "#e0a84a"], ["pelikan", "ptak", "#e8e8e8"], ["legwan", "gad", "#4f8a3f"]],
  OFC: [["żółw morski", "gad", "#4f8a3f"], ["fregata", "ptak", "#2a2a2a"]],
};
// sylaby imion „w języku” gospodarza (brzmienie, nie słownik) — rdzeń + końcówka; pary współgospodarzy: wspólny rdzeń
type Jezyk = "slow" | "germ" | "nord" | "rom" | "arab" | "afr" | "wsch" | "lat" | "ang" | "pac" | "turk";
const JEZYK_KRAJU: [Jezyk, string[]][] = [
  ["slow", L("POL CZE SVK SRB CRO SVN BIH MNE MKD BUL SLO")], ["germ", L("GER AUT SUI NED BEL LUX LIE")], ["nord", L("DEN NOR SWE FIN ISL FRO EST LVA LTU")],
  ["rom", L("FRA ITA ESP POR ROU AND SMR MON MLT GRE CYP ALB KOS")], ["ang", L("ENG SCO WAL NIR IRL USA CAN AUS NZL JAM TRI")],
  ["turk", L("TUR AZE KAZ UZB KGZ TKM GEO ARM")], ["arab", L("KSA QAT UAE KUW BHR OMA YEM IRQ JOR SYR LBN PLE EGY LBY TUN ALG MAR MTN SDN IRN")],
  ["wsch", L("JPN KOR CHN PRK HKG TPE THA VIE MAS IDN SGP PHI CAM LAO MYA IND BAN NEP SRI")], ["lat", L("ARG BRA CHI BOL PER COL ECU URU PAR VEN MEX CRC PAN HON GUA SLV NCA CUB DOM")],
  ["pac", L("FIJ SAM TGA VAN SOL PNG NCL TAH COK")],
];
const SYL: Record<Jezyk, { r: string[]; k: string[] }> = {
  slow: { r: ["bo", "ra", "wo", "mi", "zu", "bro", "ko", "da", "gro", "ja", "wi", "sta", "le", "bu", "dro"], k: ["ek", "uś", "ko", "sz", "ian", "ik", "ula", "eń"] },
  germ: { r: ["kik", "ber", "fri", "tor", "bal", "hel", "mo", "rik", "wil", "jo", "lu", "fen"], k: ["i", "o", "ex", "le", "bert", "ny"] },
  nord: { r: ["vi", "kin", "bjo", "sol", "fro", "lu", "ar", "sti", "hel", "ny"], k: ["ki", "a", "e", "ra", "lo", "nik"] },
  rom: { r: ["go", "li", "to", "bal", "chi", "ra", "pe", "mi", "lo", "ca", "si", "vi"], k: ["ito", "ino", "etto", "el", "ou", "ix"] },
  ang: { r: ["jo", "bo", "ted", "bu", "ro", "ri", "mil", "dex", "ly", "kip", "sam", "wen"], k: ["y", "o", "er", "ie", "son"] },
  turk: { r: ["ay", "te", "ka", "bo", "zu", "er", "ku", "sa", "yil", "do"], k: ["han", "ik", "do", "lan", "ur"] },
  arab: { r: ["la", "sal", "ri", "ha", "nur", "ja", "fa", "zah", "kar", "ma", "ra"], k: ["mi", "dir", "san", "ri", "bil", "hil"] },
  afr: { r: ["ka", "zu", "mi", "ba", "lo", "ki", "ta", "ndi", "bo", "sa", "ku", "ji"], k: ["mi", "ba", "ni", "zi", "ko", "lu"] },
  wsch: { r: ["ki", "ta", "mo", "ri", "hi", "yo", "bo", "ha", "nu", "ko", "su", "pi"], k: ["ri", "to", "mo", "bi", "n", "chi"] },
  lat: { r: ["chu", "pa", "qui", "ti", "co", "go", "li", "ra", "mi", "so", "ju"], k: ["ito", "in", "co", "ta", "lo", "on"] },
  pac: { r: ["ma", "lo", "ta", "ku", "nu", "pa", "fi", "ve", "mo", "ka"], k: ["i", "a", "o", "u", "lani"] },
};
/** Imiona prawdziwych maskotek turniejów (nie powtarzamy) i niepożądane cząstki (wulgaryzmy, obraźliwe brzmienia). */
const ZAKAZANE = new Set(L("willie juanito tip tap gauchito naranjito pique ciao striker footix ato kaz nik goleo zakumi fuleco zabivaka laeeb kinas trix flix slavek slavko superwictor victor albart herbert skillzy zayu maple clutch bergkamp"));
const ZLE = /(kur|chuj|huj|pizd|jeb|dup|cip|kut|fuk|fuc|ass|fag|nig|neg|sex|kill|nazi|hitl|pis$|kak|sik|cum|dic|pen|gej|ped|szma|lol)/i;
function jezyk(kod: string): Jezyk {
  for (const [j, l] of JEZYK_KRAJU) if (l.includes(kod)) return j;
  const k = PO_KODZIE[kod]?.konf; return k === "CAF" ? "afr" : k === "AFC" ? "wsch" : k === "CONMEBOL" || k === "CONCACAF" ? "lat" : k === "OFC" ? "pac" : "rom";
}
const duza = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const WSTAWKI = ["ri", "ne", "sa", "tu", "vo", "mi", "la", "ke"];
/** Sylaby kolejnych epok (spoza rdzeni wszystkich języków) — imię z innej epoki nie zlewa się z imieniem bez sylaby epoki. */
const EPOKI = ["vel", "dor", "mar", "sil", "ran", "tob", "nel", "gus", "pil", "fer"];
function imiona(kod: string, n: number, z: ReturnType<typeof los>, rok: number, off: number): string[] {
  const s = SYL[jezyk(kod)];
  for (let p = 0; p < 40; p++) {
    // para sylab (a, b) jest różna dla każdej edycji w oknie n·(n−1) lat (ok. 100 lat) — imiona się nie powtarzają
    const n0 = s.r.length, q = Math.max(0, rok - 2026) + off, ia = q % n0, ib = (ia + 1 + (Math.floor(q / n0) % (n0 - 1))) % n0;
    // ponowna próba (niepożądane brzmienie): ta sama para + sylaba-wstawka przed drugą sylabą — nie wchodzi w imiona innych edycji
    // kolejna „epoka” (po n·(n−1) latach) — wtrącona sylaba epoki: imiona nie wracają nawet po stuleciach (kariera bez końca)
    const P = n0 * (n0 - 1), epoka = Math.floor(Math.max(0, rok - 2026) / P);
    // kolejne próby: sylaba epoki raz w środku, raz na końcu rdzenia, a od trzeciej próby dodatkowa wstawka
    const ep = epoka ? EPOKI[(epoka - 1) % EPOKI.length] + (epoka > EPOKI.length ? EPOKI[Math.floor((epoka - 1) / EPOKI.length) % EPOKI.length].slice(0, 1) : "") : "", pw = p >> 1;
    const wst = pw ? WSTAWKI[(pw - 1) % WSTAWKI.length] + (pw > WSTAWKI.length ? WSTAWKI[Math.floor((pw - 1) / WSTAWKI.length) % WSTAWKI.length].slice(0, 1) : "") : "";
    const rdzen = p % 2 ? s.r[ia] + s.r[ib] + wst + ep : s.r[ia] + wst + ep + s.r[ib];
    const konc = [...s.k].sort(() => z.f() - 0.5).slice(0, n);
    const out = konc.map((k) => duza((rdzen + k).replace(/([aeiouy])\1+/g, "$1").replace(/yie$/, "ie").replace(/(.)\1\1+/g, "$1$1")));
    if (out.every((x) => x.length >= 4 && x.length <= 14 && !ZLE.test(x) && !ZAKAZANE.has(x.toLowerCase())) && new Set(out).size === out.length) return out;
  }
  return Array.from({ length: n }, (_, i) => `Gol${"io"[i] ?? "o"}`);
}
const CECHY = [
  "zna na pamięć hymny wszystkich uczestników", "trenuje przewrotki od świtu", "nigdy nie rozstaje się z piłką", "biega szybciej niż najlepsi skrzydłowi",
  "kolekcjonuje szaliki kibiców z całego świata", "przybija piątki dzieciom wyprowadzającym piłkarzy", "tańczy po każdym golu", "uczy się powitań w językach wszystkich gości",
  "żongluje piłką dłużej niż ktokolwiek na trybunach", "pilnuje, by na stadionach nie zabrakło uśmiechów", "marzy o golu z połowy boiska", "ma szczęśliwe korki z pierwszego meczu otwarcia",
  "zbiera podpisy kapitanów do pamiątkowego albumu", "każdego ranka odwiedza inne miasto turnieju", "nosi opaskę kapitana kibiców", "rysuje taktykę na serwetkach w strefie kibica",
];

// ——— HASŁA ———
interface Region { en: string; gen: string }
const REGIONY_HASEL: [string[], Region][] = [
  [L("NOR SWE DEN FIN ISL FRO"), { en: "the North", gen: "Północy" }], [L("EST LVA LTU"), { en: "the Baltic", gen: "Bałtyku" }],
  [L("ESP POR AND"), { en: "Iberia", gen: "Półwyspu Iberyjskiego" }], [L("SUI AUT LIE"), { en: "the Alps", gen: "Alp" }],
  [L("CRO SVN BIH SRB MNE MKD ALB KOS"), { en: "the Balkans", gen: "Bałkanów" }], [L("NED BEL LUX"), { en: "the Low Countries", gen: "Beneluksu" }],
  [L("ENG SCO WAL NIR IRL"), { en: "the Isles", gen: "Wysp" }], [L("POL CZE SVK HUN GER"), { en: "the heart of Europe", gen: "serca Europy" }],
  [L("ROU BUL MDA"), { en: "the Danube", gen: "Dunaju" }], [L("GEO ARM AZE"), { en: "the Caucasus", gen: "Kaukazu" }],
  [L("ITA SMR MLT GRE CYP TUR FRA MON"), { en: "the Mediterranean", gen: "Morza Śródziemnego" }], [L("KAZ UZB KGZ TJK TKM"), { en: "the Silk Road", gen: "Jedwabnego Szlaku" }],
  [L("MAR ALG TUN LBY EGY MTN"), { en: "North Africa", gen: "Afryki Północnej" }], [L("KEN TAN UGA RWA BDI ETH"), { en: "East Africa", gen: "Afryki Wschodniej" }],
  [L("RSA BOT NAM ZIM MOZ LES ESW ZAM ANG MWI"), { en: "Southern Africa", gen: "Afryki Południowej" }],
  [L("SEN GAM GNB MLI GUI CIV GHA BFA TOG BEN NGA NIG SLE LBR CPV"), { en: "West Africa", gen: "Afryki Zachodniej" }], [L("CMR GAB EQG CGO COD CTA CHA"), { en: "Central Africa", gen: "Afryki Środkowej" }],
  [L("KSA UAE QAT KUW BHR OMA YEM"), { en: "Arabia", gen: "Półwyspu Arabskiego" }], [L("IRQ JOR SYR LBN PLE IRN"), { en: "the Middle East", gen: "Bliskiego Wschodu" }],
  [L("KOR JPN CHN PRK HKG TPE MNG"), { en: "the Far East", gen: "Dalekiego Wschodu" }], [L("THA VIE MAS IDN SGP CAM LAO PHI MYA BRU TLS"), { en: "Southeast Asia", gen: "Azji Południowo-Wschodniej" }],
  [L("IND BAN NEP SRI PAK BHU MDV"), { en: "South Asia", gen: "Azji Południowej" }], [L("AUS NZL"), { en: "the Southern Cross", gen: "Krzyża Południa" }],
  [L("ARG URU PAR"), { en: "the River Plate", gen: "La Platy" }], [L("CHI BOL PER ECU COL VEN"), { en: "the Andes", gen: "Andów" }], [L("BRA"), { en: "the tropics", gen: "tropików" }],
  [L("USA CAN"), { en: "North America", gen: "Ameryki Północnej" }], [L("MEX CRC PAN HON SLV GUA NCA BLZ"), { en: "Central America", gen: "Ameryki Środkowej" }],
  [L("JAM TRI HAI DOM CUB BRB BAH CUW ARU"), { en: "the Caribbean", gen: "Karaibów" }], [L("FIJ SAM TGA VAN SOL PNG NCL TAH COK"), { en: "the Pacific", gen: "Pacyfiku" }],
];
const REGION_KONF: Record<string, Region> = { UEFA: { en: "Europe", gen: "Europy" }, CAF: { en: "Africa", gen: "Afryki" }, AFC: { en: "Asia", gen: "Azji" }, CONMEBOL: { en: "South America", gen: "Ameryki Południowej" }, CONCACAF: { en: "the Americas", gen: "Ameryk" }, OFC: { en: "Oceania", gen: "Oceanii" } };
const regionKraju = (kod: string): Region => REGIONY_HASEL.find(([l]) => l.includes(kod))?.[1] ?? REGION_KONF[PO_KODZIE[kod]?.konf ?? "UEFA"] ?? REGION_KONF.UEFA;
type Szablon = (x: { R: Region; n: number; rok: number }) => [string, string] | null;
const LICZBY_EN = ["", "", "Two", "Three", "Four", "Five", "Six"];
const SZABLONY: Szablon[] = [
  ({ R }) => [`Feel the rhythm of ${R.en}`, `Poczuj rytm ${R.gen}`], ({ R }) => [`The pulse of ${R.en}`, `Puls ${R.gen}`],
  ({ R }) => [`Colours of ${R.en}`, `Barwy ${R.gen}`], ({ R }) => [`From ${R.en} to the world`, `Z ${R.gen} dla całego świata`],
  ({ R }) => [`All eyes on ${R.en}`, `Cały świat patrzy w stronę ${R.gen}`], ({ R }) => [`Light up ${R.en}`, `Rozświetl niebo ${R.gen}`],
  ({ R }) => [`The spirit of ${R.en}`, `W duchu ${R.gen}`], ({ R }) => [`Hearts of ${R.en} beat as one`, `Serca ${R.gen} biją jednym rytmem`],
  () => ["One ball, one world", "Jedna piłka, jeden świat"], () => ["Dream it. Play it.", "Marz. Graj."], () => ["Every game a story", "Każdy mecz to historia"],
  () => ["Stronger together", "Razem silniejsi"], () => ["Play bold", "Graj odważnie"], () => ["Beyond borders", "Ponad granicami"], () => ["Here we play", "Tu się gra"],
  ({ rok }) => [`The stage is set for ${rok}`, `Scena gotowa na rok ${rok}`], () => ["Make every moment count", "Niech każda chwila się liczy"], () => ["Where legends begin", "Tu rodzą się legendy"],
  ({ n }) => (n >= 2 && n <= 6 ? [`${LICZBY_EN[n]} nations, one dream`, `${n} ${n <= 4 ? "kraje" : "krajów"}, jedno marzenie`] : ["Open arms, open hearts", "Otwarte ramiona, otwarte serca"]),
  ({ n }) => (n >= 2 ? ["Hosts together, hearts together", "Wspólni gospodarze, wspólne serca"] : ["Welcome to the game", "Witajcie w grze"]),
];
const SZABLONY_MLODZ: Szablon[] = [() => ["Tomorrow starts here", "Jutro zaczyna się tutaj"], () => ["Stars of tomorrow", "Gwiazdy jutra"], ({ R }) => [`The future of ${R.en}`, `Przyszłość ${R.gen}`]];
const SZABLONY_K: Szablon[] = [() => ["Her game, our world", "Jej gra, nasz świat"], () => ["Unstoppable", "Nie do zatrzymania"], ({ R }) => [`Rise, ${R.en}!`, `Wznieś się, ${R.gen.charAt(0).toUpperCase() + R.gen.slice(1)}!`]];
// prawdziwe hasła turniejów — nie powtarzamy (sprawdzane w testerze)
export const HASLA_PRAWDZIWE = ["United by Football", "Play with heart", "Now is All", "Expect Amazing", "Celebrate Africa, Celebrate Humanity", "Ke Nako", "Together for one dream", "Beyond Greatness", "We Are 26"];

// druga część hasła (jak dwuczłonowe hasła turniejów): para (szablon, dopisek) jest inna dla każdej edycji cyklu przez L·M lat
const DOPISKI: [string, string][] = [["See you there.", "Do zobaczenia."], ["The world is invited.", "Świat jest zaproszony."], ["Game on.", "Gramy!"], ["Be part of it.", "Bądź częścią tego."],
  ["Feel it live.", "Przeżyj to na żywo."], ["Football first.", "Futbol przede wszystkim."], ["Every fan counts.", "Każdy kibic się liczy."], ["Bring the noise.", "Zrób hałas."],
  ["Let's go!", "Jedziemy!"], ["Once in a lifetime.", "Raz w życiu."], ["For the fans.", "Dla kibiców."], ["Write history.", "Napisz historię."],
  ["Kick off the dream.", "Rozpocznij marzenie."], ["Join the celebration.", "Dołącz do święta."], ["Made for moments.", "Stworzone dla wielkich chwil."], ["The countdown is on.", "Odliczanie trwa."]];
function hasloEdycji(r: Pick<RozgrywkaR, "klucz" | "kat">, rok: number, gosp: string[]): { en: string; pl: string } {
  const R = regionKraju(gosp[0] ?? "");
  const kat = r.kat[0] ?? "A";
  const pule = kat === "K" ? [...SZABLONY_K, ...SZABLONY] : /U\d/.test(kat) ? [...SZABLONY_MLODZ, ...SZABLONY] : SZABLONY;
  // kolejne edycje cyklu (co 1, 2 lub 4 lata) nigdy nie dostają tego samego szablonu: krok 7 względnie pierwszy z długością puli
  const L = pule.length, h = hasz(`haslo|${r.klucz}`);
  const start = (h + rok * 7) % L, dop = DOPISKI[(h % DOPISKI.length + Math.floor(rok / L)) % DOPISKI.length];
  for (let i = 0; i < L; i++) { const w = pule[(start + i) % L]({ R, n: gosp.length, rok }); if (w) return { en: `${w[0].replace(/[.!]$/, "")}. ${dop[0]}`, pl: `${w[1].replace(/[.!]$/, "")}. ${dop[1]}` }; }
  return { en: "One ball, one world", pl: "Jedna piłka, jeden świat" };
}

/** Numer na koszulce maskotki: dwie cyfry roku, a po stu latach cały rok (maskotka nigdy się nie powtarza). */
export const numerMaskotki = (rok: number) => (rok > 2125 ? String(rok) : String(rok % 100).padStart(2, "0"));
/** Które rozgrywki mają maskotkę — wg praktyki organizatorów (sprawdzone 30.12.2026): każdy turniej finałowy FIFA (seniorzy, młodzież,
 *  kobiety, futsal — XON 2024, Ivartito 2021; plaża — TiKay 2025, Zharishka 2021; Puchar Arabski — Juha 2025), igrzyska (olimpijskie,
 *  azjatyckie, SEA), EURO i EURO kobiet, Copa América (mężczyźni, kobiety — Alma), PNA (mężczyźni, kobiety — Titrit), CHAN, Puchar Azji
 *  (mężczyźni od 2000, kobiety od 2026), Puchar Zatoki (Haydo). CONCACAF: jedna stała maskotka federacji we wszystkich rozgrywkach — Volar.
 *  Bez maskotki: eliminacje, Ligi Narodów UEFA, młodzieżowe turnieje kontynentalne i regionalne, kontynentalny futsal i plaża (brak w źródłach). */
const Z_MASKOTKA = new Set(["mkol:io", "uefa:euro", "uefa:euk", "conmebol:copa", "conmebol:copaK", "caf:pna", "caf:pnaK", "caf:chan", "afc:pa", "afc:paK", "afc:gulf", "afc:igrzyska", "afc:igrzyskaK", "afc:seaU23"]);
/** Edycje z ogłoszoną maskotką o postaci, której gra nie rysuje (rusałka Islana, Honohon) — bez zmyślonej w jej miejsce. */
const BEZ_RYSUNKU = new Set(["fifa:msU20K|2026", "afc:igrzyska|2026", "afc:igrzyskaK|2026"]);
export const maMaskotke = (r: Pick<RozgrywkaR, "klucz" | "org" | "typ">, rok: number) => !BEZ_RYSUNKU.has(`${r.klucz}|${rok}`) && (Z_MASKOTKA.has(r.klucz) || (r.org === "FIFA" && r.typ === "turniej") || (r.org === "CONCACAF" && (r.typ === "turniej" || r.typ === "liga")));
/** Volar — stała maskotka CONCACAF od 2025 (ptak morski); strój w barwach edycji. */
const volar = (klucz: string, rok: number): Maskotka[] => [{ imie: "Volar", gatunek: "ptak morski", typ: "ptak", futro: "#dfe7ee", kraj: "", prawdziwa: true, ziarno: hasz(`volar|${klucz}|${rok}`), opis: "Ptak morski Volar — oficjalna maskotka federacji CONCACAF we wszystkich jej rozgrywkach." }];
const maskotkiPrawdziwe = (klucz: string, rok: number): Maskotka[] | null => PRAWDZIWE_M[`${klucz}|${rok}`]?.map(([imie, gatunek, typ, futro, kraj], i) => ({ imie, gatunek, typ, futro, kraj, prawdziwa: true, ziarno: hasz(`${imie}|${i}`), opis: `${duza(gatunek)} ${imie} — oficjalna maskotka turnieju.` })) ?? null;
/** Maskotki edycji: jedna (gospodarz główny), para dla dwóch gospodarzy; trzech i więcej — jedna wspólna (gatunek gospodarza
 *  głównego, imię z sylab wszystkich). */
const KRAJ_WZOR: Record<string, string> = { UEFA: "FRA", CAF: "GHA", AFC: "JPN", CONMEBOL: "ARG", CONCACAF: "MEX", OFC: "FIJ" };
/** Ogłoszone maskotki turniejów (imię i gatunek prawdziwe; rysunek — projekt gry, nie kopia). Źródła: inside.fifa.com, the-afc.com. */
const PRAWDZIWE_M: Record<string, [string, string, TypGlowy, string, string][]> = {
  "fifa:ms|2026": [["Maple", "łoś", "rogaty", "#7a5534", "CAN"], ["Zayu", "jaguar", "kot", "#e0a84a", "MEX"], ["Clutch", "bielik", "ptak", "#f4f4f4", "USA"]],
  "fifa:msK|2027": [["Zanara", "ara", "ptak", "#1d4fa0", "BRA"]],
  "afc:paK|2026": [["Naara", "koń", "dlugouchy", "#d9572b", "AUS"]],
};
function maskotkiEdycji(r: Pick<RozgrywkaR, "klucz" | "org">, rok: number, gosp: string[], paleta: string[]): Maskotka[] {
  const z = los(hasz(`maskotka|${r.klucz}|${rok}|${gosp.join(",")}`));
  // bez gospodarza (liga, eliminacje, dwumecze): maskotka rozgrywek z regionu federacji
  const kraje = gosp.length === 2 ? gosp : gosp.length ? gosp.slice(0, 1) : [""];
  const n = kraje.length;
  const imie = imiona(gosp[0] ?? KRAJ_WZOR[r.org] ?? "POL", n, z, rok, hasz(r.klucz) % 97);
  return kraje.map((kod, i) => {
    const zw = ZWIERZETA[kod] ?? z.z(ZAPAS_ZW[PO_KODZIE[kod]?.konf ?? r.org] ?? ZAPAS_ZW.UEFA);
    const cecha = z.z(CECHY);
    const nr = numerMaskotki(rok);
    return { imie: imie[i], gatunek: zw[0], typ: zw[1], futro: zw[2], kraj: kod, ziarno: hasz(`strój|${r.klucz}|${rok}|${kod}|${i}`), opis: `${duza(zw[0])} ${imie[i]} w koszulce z numerem ${nr} — ${cecha}.` + (paleta.length && i === 0 && n === 2 ? " Ma brata-bliźniaka z drugiego kraju gospodarza." : "") };
  });
}

/** Obrońca tytułu (kod) z archiwum świata reprezentacji — ostatni mistrz tej rozgrywki przed edycją `rok`. */
const ARCH: Record<string, RegExp> = {
  "fifa:ms": /^Mistrzostwa Świata$/, "uefa:euro": /^(Mistrzostwa Europy|EURO)$/, "conmebol:copa": /^Copa Am[eé]rica/, "caf:pna": /^Puchar Narodów Afryki$/, "afc:pa": /^Puchar Azji$/,
  "concacaf:gc": /^Złoty Puchar/, "ofc:nc": /Puchar Narodów OFC|Puchar Narodów Oceanii/, "uefa:lnF": /^Liga Narodów UEFA/, "fifa:arab": /^Puchar Arabski/, "fifa:msK": /^Mistrzostwa Świata kobiet/,
  "uefa:u21": /^(ME|Mistrzostwa Europy) U-21/, "fifa:msU20": /^(MŚ|Mistrzostwa Świata) U-20$/, "fifa:msU17": /^(MŚ|Mistrzostwa Świata) U-17$/, "mkol:io": /^(Turniej olimpijski|Igrzyska)/,
};
export function obroncaTytulu(s: Partial<StanGry> | undefined, klucz: string, rok: number): string | undefined {
  const re = ARCH[klucz]; if (!re || !s) return undefined;
  const arch = (s as { swiatReprezentacji?: { archiwum?: { rok: number; nazwa: string; mistrz: string }[] } }).swiatReprezentacji?.archiwum ?? [];
  let best: { rok: number; mistrz: string } | undefined;
  for (const a of arch) if (a.rok < rok && re.test(a.nazwa) && (!best || a.rok > best.rok)) best = a;
  return best?.mistrz;
}

/** Pełna tożsamość edycji (logo/naszywka: część wizualna; ekrany: maskotki, hasło, obrońca, barwy). */
export function tozsamoscEdycji(r: RozgrywkaR, rok: number, gosp: string[], generowana: boolean, s?: Partial<StanGry>): TozsamoscEdycji {
  const w = tozWizualna(r, rok, gosp);
  const ciemne = w.paleta.filter((c) => jasnosc(c) < 0.25);
  const tlo = ciemne[0] ?? r.barwy[0];
  const akcent = [...w.paleta, r.barwy[1], "#ffffff"].filter((c) => c !== tlo).sort((a, b) => kontrast(b, tlo) - kontrast(a, tlo))[0] ?? "#ffffff";
  return { ...w, klucz: r.klucz, rok, gosp, generowana, maskotki: !maMaskotke(r, rok) ? [] : r.org === "CONCACAF" ? volar(r.klucz, rok) : maskotkiPrawdziwe(r.klucz, rok) ?? (generowana ? maskotkiEdycji(r, rok, gosp, w.paleta) : []), haslo: hasloEdycji(r, rok, gosp), obronca: obroncaTytulu(s, r.klucz, rok), tlo, akcent };
}
