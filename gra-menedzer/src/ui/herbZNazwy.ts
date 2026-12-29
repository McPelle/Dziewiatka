// JEDYNA droga od NAZWY klubu (transfer, historia kariery, wiadomość, rynek, wypożyczenie, kadra rywala) do jego herbu.
// Bez react-native (działa w Node: scripts/herby-transferow/tester.ts). Komponent: ui/HerbKlubuNazwa.tsx.
// Kolejność (nigdy pusta dziura):
//   1) klub w świecie gry (ta sama nazwa; rezerwy „X II”, „X II Miasto”, „X Miasto II” → herb pierwszej drużyny — Herb.tsx),
//   2) plik herbu po nazwie (data/herbyNazwy.ts — wszystkie województwa, także kluby spoza wybranego regionu),
//   3) nazwa po normalizacji (diakrytyki, wielkość liter, interpunkcja, „II/III/B/U-21/Castilla/Jong”, rok w nazwie,
//      prefiksy FC/FK/KS/MKS…, nazwy sponsorskie i inne pisownie z ALIASY_KLUBOW),
//   3c) ORYGINALNY herb obcego klubu (data/herbyObce.ts — Wikipedia/Commons, scripts/herby-obce): kadry reprezentacji, kariery,
//      transfery, kluby europejskie, sparingi — nazwa dokładna, bez znacznika rezerw (U23/B/II → pierwsza drużyna) albo luźna jednoznaczna,
//   4) kluby spoza świata (zagraniczne, historyczne — data/herbyZagraniczne.ts): emblemat gry w PRAWDZIWYCH barwach klubu,
//   5) barwy z danych gry (data/barwy.ts) — emblemat gry w barwach klubu,
//   6) ostateczność: emblemat gry w barwach z nazwy (typ „nieznany” — tester go zgłasza, trzeba uzupełnić dane).
// Brak klubu (wolny agent, koniec kontraktu, akademia, nabór z niższych lig, wyjazd do pracy, opis „klub z ligi X”) →
// spójna ikona ze studia graficznego (ui/Ikona.tsx), nie pusty kwadrat.
import { klubZagrFikcyjny } from "../engine/przepisyKadrowe/klubyZagrFikcyjne";
import { HERBY } from "../data/herby";
import { HERB_PO_NAZWIE } from "../data/herbyNazwy";
import { BARWY_KLUBOW, BARWY_WLASNE, barwyKlubu } from "../data/barwy";
import { ALIASY_KLUBOW, HERBY_DODATKOWE, KLUBY_SPOZA_SWIATA } from "../data/herbyZagraniczne";
import { HERBY_OBCE, HERB_OBCE_NAZWY, HERB_OBCE_NAZWY_KRAJ } from "../data/herbyObce";
import { MIEJSCOWOSCI } from "../data/nazwy";
import { narodowoscKraju } from "../data/narodowosci";
import { KRAJE_UEFA_DANE } from "../data/kluby-europejskie/kraje";
import { HERBY_EURO_NAZWY } from "../data/kluby-europejskie/herby";
import type { Klub, StanGry } from "../engine/types";

export type RodzajBezKlubu = "akademia" | "bezKlubu" | "nizsze" | "zagranica" | "praca" | "koniecKariery" | "reprezentacja";
export type ZrodloHerbu =
  | { typ: "klub"; klub: Klub }                                             // klub ze świata gry → <Herb klub>
  | { typ: "plik"; klucz: string; nazwa: string }                           // plik herbu po nazwie (klub spoza regionu gry)
  | { typ: "barwy"; nazwa: string; barwy: [string, string]; rok?: number; zagraniczny: boolean; fikcyjny?: boolean } // emblemat gry w barwach klubu
  | { typ: "bez"; rodzaj: RodzajBezKlubu; kraj?: string }                    // brak klubu → ikona
  | { typ: "nieznany"; nazwa: string };                                      // emblemat z nazwy (dane do uzupełnienia)

const ZNAKI: Record<string, string> = { ł: "l", ø: "o", æ: "ae", ß: "ss", đ: "d", ı: "i", þ: "th", ð: "d", œ: "oe", ŀ: "l", ħ: "h" };
/** „FK Bodø/Glimt” → „fk bodo glimt”: małe litery, bez diakrytyków i interpunkcji. */
export function zlozNazwe(n: string): string {
  return n.toLowerCase().replace(/\[\[|\]\]/g, "").replace(/(?<![\p{L}\d])(\p{L})\.(?=\p{L}\.)/gu, "$1").replace(/(?<![\p{L}\d])(\p{L}{1,2})\.(?=\p{L}\.)/gu, "$1") // „U.S.”, „F.C.” → „us”, „fc”
    .replace(/\b(?:u|under)[- ]?(\d\d)\b/g, "u$1").replace(/[łøæßđıþðœŀħ]/g, (c) => ZNAKI[c] ?? c).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim();
}
const REZ = new Set(["ii", "iii", "iv", "b", "c", "2", "3", "u17", "u18", "u19", "u20", "u21", "u23", "castilla", "atletic", "jong", "reserves", "res", "am", "primavera", "juniorzy", "mlodziez", "academy", "akademia", "juvenil", "youth", "talang", "a"]);
const OGOLNE = new Set(["pfk", "krc", "kaa", "rsca", "ksc", "kas", "cks", "mzks", "kulubu", "koninklijke", "ao", "ae", "aps", "gs", "ags", "pae", "mgs", "asd", "polisportiva", "vbv", "dvv", "kvv", "cs", "csm", "acs", "kfc", "rsc", "tsg", "fc", "fk", "sk", "sc", "cf", "cd", "ud", "sd", "ac", "as", "us", "if", "bk", "nk", "hnk", "afc", "ss", "kv", "kvc", "rc", "sv", "vfl", "vfb", "tsv", "ks", "mks", "klub", "club", "calcio", "futbol", "football", "fotball", "fodbold", "fotboll", "de", "cp", "sfp", "gfs", "pfc", "ofk", "fsv", "sp", "spvgg", "1", "f", "c", "ik", "ff", "aik", "kf", "sv", "sa", "ssd", "srl", "spa", "the", "royal", "real",
  "lks", "gks", "mlks", "ulks", "glks", "lzs", "kks", "uks", "rks", "wks", "oks", "ts", "kp", "aks", "gwks", "mgks", "mzks", "gts", "kts", "sks", "wts"]);
/** Klucz z nazwy bez znaczników rezerw (II, B, U-21, Castilla, Jong…). */
export function bezRezerwKlucz(k: string): string { return k.split(" ").filter((t, i) => !REZ.has(t) || (i === 0 && t !== "jong")).join(" "); } // „B 1903”, „C…” na początku to nie rezerwy
/** Klucz luźny: bez rezerw, bez ogólnych skrótów (FC, FK, KS…) i bez roku w nazwie — do klubów zagranicznych i aliasów. */
export function luznyKlucz(k: string): string {
  const t = bezRezerwKlucz(k).split(" ").filter((x) => x && !OGOLNE.has(x) && !/^(18|19|20)\d\d$/.test(x));
  return t.length ? t.join(" ") : bezRezerwKlucz(k);
}
const KRAJ_NAWIAS = /\s*\(([^()]+)\)\s*$/;
const OPIS = /^(klub\b|beniaminek\b|wyjazd do pracy\b|zespół\b|drużyna\b|niższe ligi|bez klubu|własna akademia|akademia\b|amatorski klub\b|w [A-ZŁŚŻ]\p{L}+,)/u; // opisy z generatorów (małą literą) — „Klub Sportowy X” to prawdziwa nazwa

interface Indeks { dokl: Map<string, string>; rez: Map<string, string>; luz: Map<string, string> }
/** Indeks danych statycznych (pliki herbów, barwy, kluby spoza świata) — budowany raz. */
let _stat: { herb: Indeks; obce: Indeks; obceKraj: Map<string, Record<string, string>>; klucz: Record<string, string>; spoza: Map<string, [string, string, string, number]>; spozaLuz: Map<string, [string, string, string, number]>; aliasy: Map<string, string> } | null = null;
function dodaj(ix: Indeks, nazwa: string, cel: string) {
  const k = zlozNazwe(nazwa); if (!k) return;
  if (!ix.dokl.has(k)) ix.dokl.set(k, cel);
  const r = bezRezerwKlucz(k); if (r && !ix.rez.has(r)) ix.rez.set(r, cel);
  const l = luznyKlucz(k);
  if (l) { const b = ix.luz.get(l); ix.luz.set(l, b === undefined || b === cel ? cel : ""); } // "" = niejednoznaczny
}
function statyczne() {
  if (_stat) return _stat;
  const herb: Indeks = { dokl: new Map(), rez: new Map(), luz: new Map() };
  const klucz: Record<string, string> = { ...HERBY_DODATKOWE, ...HERB_PO_NAZWIE }; // + kluby regionów ładowanych leniwie (klasy A/B)
  for (const [n, kl] of Object.entries(HERB_PO_NAZWIE)) if (HERBY[kl]) dodaj(herb, n, n);
  for (const [n, kl] of Object.entries(HERBY_DODATKOWE)) if (HERBY[kl]) dodaj(herb, n, n);
  const spoza = new Map<string, [string, string, string, number]>(), spozaLuz = new Map<string, [string, string, string, number]>();
  const niejedn = new Set<string>(), kanon = new Set<string>();
  for (const w of KLUBY_SPOZA_SWIATA) {
    const k = zlozNazwe(w[0]); if (!spoza.has(k)) spoza.set(k, w);
    if (bezRezerwKlucz(k) !== k) continue; // rezerwy („Juventus U-23”) nie wchodzą do klucza luźnego — dziedziczą po pierwszej drużynie
    const l = luznyKlucz(k); const b = spozaLuz.get(l);
    if (zlozNazwe(w[0]) === l) { spozaLuz.set(l, w); kanon.add(l); continue; } // „Galatasaray” — nazwa równa kluczowi rozstrzyga
    if (kanon.has(l)) continue;
    if (b && b[0] !== w[0] && (b[1] !== w[1] || b[2] !== w[2])) niejedn.add(l); else if (!b) spozaLuz.set(l, w);
  }
  for (const l of niejedn) if (!kanon.has(l)) spozaLuz.delete(l);
  const aliasy = new Map(Object.entries(ALIASY_KLUBOW).map(([a, b]) => [zlozNazwe(a), b]));
  // oryginalne herby obcych klubów: klucz herbu → plik (Herb.tsx czyta HERBY), nazwa → klucz (bez nadpisywania herbów polskich)
  for (const k in HERBY_OBCE) if (!(k in HERBY)) HERBY[k] = HERBY_OBCE[k];
  const obce: Indeks = { dokl: new Map(), rez: new Map(), luz: new Map() };
  for (const [n, kl] of Object.entries(HERBY_EURO_NAZWY)) if (HERBY[kl]) dodaj(obce, n, kl); // najpierw pewne dopasowania klubów pucharowych (id UEFA)
  for (const [n, kl] of Object.entries(HERB_OBCE_NAZWY)) if (HERBY[kl]) dodaj(obce, n, kl);
  // ta sama nazwa u klubów z różnych krajów („Barcelona” ESP/ECU) — herb tylko, gdy znany jest kraj klubu
  const obceKraj = new Map<string, Record<string, string>>();
  for (const [n, d] of Object.entries(HERB_OBCE_NAZWY_KRAJ)) { const k = zlozNazwe(n); if (k && !obceKraj.has(k)) obceKraj.set(k, d); }
  return (_stat = { herb, obce, obceKraj, klucz, spoza, spozaLuz, aliasy });
}
/** Indeks klubów świata gry (po nazwie) — przeliczany, gdy zmieni się liczba klubów. */
const _swiat = new WeakMap<object, { n: number; ix: Indeks; poId: Map<string, Klub> }>();
function swiat(kluby: Record<string, Klub>) {
  const n = Object.keys(kluby).length; const c = _swiat.get(kluby);
  if (c && c.n === n) return c;
  const ix: Indeks = { dokl: new Map(), rez: new Map(), luz: new Map() }; const poId = new Map<string, Klub>();
  // najpierw kluby z rozgrywek (pozaPiramida / pozaLiga — tylko gdy brak innego o tej nazwie)
  const l = Object.values(kluby).sort((a, b) => Number(!!(a.pozaPiramida || a.pozaLiga)) - Number(!!(b.pozaPiramida || b.pozaLiga)));
  for (const k of l) { poId.set(k.id, k); if (!k.rezerwaDla) dodaj(ix, k.nazwa, k.id); }
  for (const k of l) if (k.rezerwaDla) { const kk = zlozNazwe(k.nazwa); if (!ix.dokl.has(kk)) ix.dokl.set(kk, k.id); }
  const w = { n, ix, poId }; _swiat.set(kluby, w); return w;
}
const _prefiksy = new WeakMap<Indeks, Map<string, string>>();
/** Nazwa bez miejscowości („Chojniczanka”, „Jagiellonia II”) → jedyny klub, którego nazwa tak się zaczyna. */
function poPrefiksie(ix: Indeks, k: string): string | undefined {
  let c = _prefiksy.get(ix); if (!c) { c = new Map(); _prefiksy.set(ix, c); }
  const r = bezRezerwKlucz(k); if (r.length < 6) return undefined; // „psv”, „sad” — za krótkie, by zgadywać
  if (c.has(r)) return c.get(r) || undefined;
  let traf = ""; const p = r + " ";
  for (const [kk, cel] of ix.rez) if (kk.startsWith(p)) { if (traf && traf !== cel) { traf = ""; break; } traf = cel; }
  c.set(r, traf); return traf || undefined;
}
function szukaj(ix: Indeks, k: string, luzno: boolean): string | undefined {
  const d = ix.dokl.get(k); if (d) return d;
  const r = ix.rez.get(bezRezerwKlucz(k)); if (r) return r;
  if (!luzno) return undefined;
  const l = ix.luz.get(luznyKlucz(k)); if (l) return l;
  return bezRezerwKlucz(k).split(" ").length <= 2 ? poPrefiksie(ix, k) : undefined;
}
/** Znaczniki drużyn rezerw / młodzieżowych, po których obcy klub dziedziczy herb pierwszej drużyny. Bez „Castilla/Atlètic/Jong/A”
 *  — u obcych klubów to bywa część nazwy innego klubu („Celtic Castilla”). */
const REZ_OBCY = new Set(["ii", "iii", "iv", "b", "c", "2", "3", "u17", "u18", "u19", "u20", "u21", "u23", "reserves", "res", "primavera", "juvenil", "youth", "academy", "akademia", "juniorzy", "mlodziez"]);
/** Polska nazwa kraju UEFA (wielkimi literami) → kod („HISZPANIA” → „ESP”) — kraj rywala w pucharach to polska nazwa. */
const KOD_UEFA = new Map(KRAJE_UEFA_DANE.map((k) => [k.nazwa.toUpperCase(), k.kod]));
const bezRezObcy = (k: string) => k.split(" ").filter((x, i) => i === 0 || !REZ_OBCY.has(x)).join(" ");
function szukajObcy(ix: Indeks, k: string): string | undefined {
  const d = ix.dokl.get(k); if (d) return d;
  const r = bezRezObcy(k);
  return r !== k ? ix.dokl.get(r) ?? ix.rez.get(r) : undefined;
}
const RDZEN = new Set(["Orzeł", "Sokół", "Victoria", "Pogoń", "Start", "Unia", "Naprzód", "Polonia", "Piast", "Wisła"]);
/** Rdzenie nazw klubów wymyślanych przez generatory (pierwsza szkółka talentu — generatorTalentow/pochodzenie.ts,
 *  nowy klub po wycofaniu — sezon.ts): „LKS Zieloni Mucharz”, „GUKS Orlik Wadowice”, „GKS Victoria Zembrzyce”. */
const RDZEN_GEN = new Set(["Zryw", "Orzeł", "Sokół", "Iskra", "Płomień", "Grom", "Burza", "Błękitni", "Zieloni", "Promień", "Victoria", "Strażak", "Plon", "Kłos",
  "Zorza", "Dąb", "Jastrząb", "Granit", "Orlik", "Tęcza", "Sokolik", "Talent", "Junior", "Huragan", "Błyskawica", "Gol", "Olimpijczyk", "Start", "Żaczek", "Delfin",
  "Szkółka", "Lider", "Naprzód", "Czarni", "Orlęta", "Mistrz", "Wicher", "Lwiątka", "Dryblerzy"]);
const PREFIKS_GEN = /^(GUKS|LKS|LZS|MKS|GKS|UKS|KS|SKS|AP|ULKS|MULKS|GLKS|LUKS|TS|KP|OKS|RKS|WKS|GTS|ZKS|KKS|MLKS|GKP)\s+(\S+)\s+\p{Lu}/u;
let _miejsc: Set<string> | null = null;
/** Nazwa ze starego generatora karier („Piast Pcim”: rdzeń + miejscowość) — klub fikcyjny, bez prawdziwego herbu
 *  (jak generatorKarier/klubyKariery.ts: fikcyjnyKlub). */
export function nazwaFikcyjna(n: string): boolean {
  const i = n.indexOf(" "); if (i < 0) return false;
  _miejsc ??= new Set(MIEJSCOWOSCI as readonly string[]);
  if (RDZEN.has(n.slice(0, i)) && _miejsc.has(n.slice(i + 1))) return true;
  // „GLKS Piast Kocmyrzów”: polski skrót + nazwa + miejscowość, nieznany w żadnych danych (tu trafia dopiero po wszystkich
  // próbach) — lokalny klub amatorski z generatora; rdzenie znanych generatorów (RDZEN_GEN) albo dowolny rdzeń z wielkiej litery
  const m = n.match(PREFIKS_GEN); return !!m && (RDZEN_GEN.has(m[2]) || /^\p{Lu}\p{Ll}+$/u.test(m[2]));
}

/** Przedrostki szkół i akademii prowadzonych przez kluby (lub z nimi stowarzyszonych): „SI Arka Gdynia” (Szkółka/Sportowa
 *  Inicjatywa), „SSM Wisła Płock”, „APN GKS Tychy”, „MOSP Jagiellonia Białystok”, „MSPN Górnik Zabrze”, „UKS SMS Stal Mielec”,
 *  „AP ŁKS Łódź”, „FA Sandecja Nowy Sącz”, „SPSCh Widzew Łódź” — po zdjęciu zostaje nazwa klubu macierzystego. */
const AKAD_PRZED = /^(?:(?:SI|SSM|SMS|SMP|APN|AP|AMSPN|MSPN|MOSP|PN|OAPN|WAPN|ŻAPN|SPSCh|FA|UKS|MUKS|UMKS|KS|Akademia(?:\s+Piłkarska)?|Szkółka(?:\s+Piłkarska)?|Szkoła\s+Mistrzostwa\s+Sportowego)\s+)+/u;
/** Znaczniki drużyn młodzieżowych w środku/na końcu nazwy: „KSZO Junior Ostrowiec Świętokrzyski”, „Zagłębie Lubin Future”. */
const AKAD_SROD = /\s+(?:Junior|Juniors|Future|Academy|Akademia|Młodzież)(?=\s|$)/gu;
/** Dawne nazwy miast, pisownia bez łącznika i polskie egzonimy (nazwa w danych → nazwa w herbach / Wikidanych). */
const MIASTA: [RegExp, string][] = [
  [/\bStargard Szczeciński\b/u, "Stargard"], [/\bJastrzębie Zdrój\b/u, "Jastrzębie-Zdrój"], [/\bKrynica Zdrój\b/u, "Krynica-Zdrój"],
  [/\bKudowa Zdrój\b/u, "Kudowa-Zdrój"], [/\bPolanica Zdrój\b/u, "Polanica-Zdrój"], [/\bSzczawno Zdrój\b/u, "Szczawno-Zdrój"],
  [/\bKędzierzyn Koźle\b/u, "Kędzierzyn-Koźle"], [/\bBielsko Biała\b/u, "Bielsko-Biała"], [/\bGorzów Wlkp\.?/u, "Gorzów Wielkopolski"],
  [/\bGrodzisk Wlkp\.?/u, "Grodzisk Wielkopolski"], [/\bOstrów Wlkp\.?/u, "Ostrów Wielkopolski"], [/\bDąbrowa Górn\.?(?=\s|$)/u, "Dąbrowa Górnicza"],
  [/\bZurych\b/u, "Zürich"], [/\bBukareszt\b/u, "Bucureşti"], [/\bZagrzeb\b/u, "Zagreb"], [/\bBelgrad\b/u, "Beograd"],
  [/\bDniepropietrowsk\b/u, "Dnipro"], [/\bKijów\b/u, "Kyiv"], [/\bCharków\b/u, "Kharkiv"], [/\bLwów\b/u, "Lviv"], [/\bMoskwa\b/u, "Moscow"],
  [/\bSaloniki\b/u, "Thessaloniki"], [/\bAteny\b/u, "Athens"], [/\bPraga\b/u, "Praha"], [/\bWiedeń\b/u, "Wien"], [/\bMonachium\b/u, "München"],
  [/\bMediolan\b/u, "Milan"], [/\bTuryn\b/u, "Torino"], [/\bRzym\b/u, "Roma"], [/\bNeapol\b/u, "Napoli"], [/\bGenua\b/u, "Genoa"],
  [/\bMińsk\b(?! Mazowiecki)/u, "Minsk"], [/\bMariupol\b/u, "Mariupol"], [/\bOdessa\b/u, "Odesa"], [/\bDonieck\b/u, "Donetsk"],
  [/\bLizbona\b/u, "Lisboa"], [/\bSewilla\b/u, "Sevilla"], [/\bWalencja\b/u, "Valencia"], [/\bKolonia\b/u, "Köln"], [/\bBruksela\b/u, "Bruxelles"],
  [/\bAntwerpia\b/u, "Antwerp"], [/\bKopenhaga\b/u, "København"], [/\bSztokholm\b/u, "Stockholm"], [/\bBazylea\b/u, "Basel"], [/\bGenewa\b/u, "Genève"],
  [/\bBratysława\b/u, "Bratislava"], [/\bGałacz\b/u, "Galați"], [/\bBraszów\b/u, "Brașov"], [/\bPoniewież\b/u, "Panevėžys"], [/\bKowno\b/u, "Kaunas"],
  [/\bRyga\b/u, "Riga"], [/\bErywań\b/u, "Yerevan"], [/\bTel Awiw\b/u, "Tel Aviv"], [/\bHajfa\b/u, "Haifa"], [/\bNiżny Nowogród\b/u, "Nizhny Novgorod"],
  [/\bKluż(?:-Napoka)?\b/u, "Cluj"], [/\bJassy\b/u, "Iași"], [/\bKonstanca\b/u, "Constanța"], [/\bTyraspol\b/u, "Tiraspol"], [/\bKiszyniów\b/u, "Chișinău"],
  [/\bLucerna\b/u, "Luzern"], [/\bJanina\b/u, "Ioannina"], [/\bStambuł\b/u, "İstanbul"], [/\bTbilisi\b/u, "Tbilisi"], [/\bWilno\b/u, "Vilnius"],
];
/** Warianty nazwy do ponownej próby: [nazwa, czy wolno szukać luźno]. Kolejność: akademia → klub macierzysty, miasto,
 *  człony łączone („Pogoń-Ekolog”, „Wulkan/MKS”), nazwa sponsorska na początku („Finishparkiet Drwęca …”, „Mieszko Piast …”). */
/** Angielskie dopiski drużyn młodzieżowych/rezerw z Wikipedii („Tottenham Hotspur F.C. Reserves and Academy”,
 *  „Celtic F.C. B Team and Academy”, „… Junior Team”, „… Under-23s”) — herb pierwszej drużyny. */
const DOPISEK_EN = /\s+(?:Reserves and (?:Youth )?Academy|Development Squad and Academy|B Team and Academy|Youth Academy|Junior Team|Development Squad|Reserves|Academy|Under-?\d\ds?|U-?\d\ds?)$/u;
/** Angielskie / rodzime nazwy miast → polskie egzonimy używane w danych gry („PFC CSKA Moscow” → „CSKA Moskwa”). */
const MIASTA_PL: [RegExp, string][] = [
  [/\bMoscow\b/u, "Moskwa"], [/\bKyiv\b|\bKiev\b/u, "Kijów"], [/\bKharkiv\b/u, "Charków"], [/\bLviv\b/u, "Lwów"], [/\bBucharest\b|\bBucureşti\b|\bBucurești\b/u, "Bukareszt"],
  [/\bPrague\b|\bPraha\b/u, "Praga"], [/\bBelgrade\b|\bBeograd\b/u, "Belgrad"], [/\bZagreb\b/u, "Zagrzeb"], [/\bAthens\b/u, "Ateny"], [/\bVienna\b|\bWien\b/u, "Wiedeń"],
  [/\bMunich\b|\bMünchen\b/u, "Monachium"], [/\bSaint Petersburg\b|\bSt\.? Petersburg\b/u, "Petersburg"], [/\bDonetsk\b/u, "Donieck"], [/\bTel Aviv\b/u, "Tel Awiw"],
  [/\bBratislava\b/u, "Bratysława"], [/\bLisbon\b/u, "Lizbona"], [/\bTurin\b/u, "Turyn"], [/\bMilan\b/u, "Mediolan"], [/\bRome\b/u, "Rzym"], [/\bNaples\b/u, "Neapol"],
  [/\bSeville\b/u, "Sewilla"], [/\bThessaloniki\b/u, "Saloniki"], [/\bZurich\b|\bZürich\b/u, "Zurych"], [/\bGeneva\b/u, "Genewa"], [/\bBasel\b/u, "Bazylea"],
  [/\bCopenhagen\b/u, "Kopenhaga"], [/\bSofia\b/u, "Sofia"], [/\bMinsk\b/u, "Mińsk"], [/\bOdesa\b|\bOdessa\b/u, "Odessa"], [/\bRazgrad\b/u, "Razgrad"],
  [/\bTbilisi\b/u, "Tbilisi"], [/\bVilnius\b/u, "Wilno"], [/\bRiga\b/u, "Ryga"], [/\bTallinn\b/u, "Tallinn"], [/\bYerevan\b/u, "Erywań"], [/\bBaku\b/u, "Baku"],
];
/** Polski egzonim / prasowa nazwa miasta na końcu nazwy klubu obcego („Juventus Turyn”, „Lazio Rzym”, „Ajax Amsterdam”). */
const MIASTO_PL_KONIEC = /\s+(?:Turyn|Mediolan|Rzym|Neapol|Genua|Florencja|Bolonia|Werona|Madryt|Sewilla|Walencja|Lizbona|Monachium|Kolonia|Londyn|Glasgow|Edynburg|Amsterdam|Rotterdam|Eindhoven|Bruksela|Brugia|Antwerpia|Gandawa|Paryż|Marsylia|Ateny|Saloniki|Pireus|Stambuł|Praga|Wiedeń|Zurych|Bazylea|Berno|Genewa|Belgrad|Zagrzeb|Bukareszt|Kluż|Kijów|Charków|Moskwa|Petersburg|Kopenhaga|Sztokholm|Budapeszt|Bratysława|Lublana|Nikozja)$/u;
/** Człony zbyt ogólne, by sam (bez miasta) wskazywał jeden klub („Sparta Rotterdam” ≠ Sparta Praga, „Rapid Wiedeń” ≠ Rapid Bukareszt). */
const OGOLNY_CZLON = /^(?:sparta|union|dinamo|dynamo|lokomotiv|lokomotiw|spartak|slavia|olimpija|olympia|partizan|sporting|athletic|atletico|real|racing|rapid|austria|admira|hapoel|maccabi|beitar|torpedo|cska|levski|lewski|inter|steaua|universitatea|petrolul|vasco|nacional|olympique|stade|red star|crvena zvezda|zenit|zenith|ararat|shakhtar|szachtar|metalist|chornomorets|fc|ac|as|sc|sk|fk)$/;
/** Skróty prasowe klubów obcych bez herbu pod tą nazwą → nazwa w herbach obcych (tylko pewne, ten sam klub). */
const ALIASY_OBCE: Record<string, string> = {
  "RB Salzburg": "Red Bull Salzburg", "RB Lipsk": "RB Leipzig", "Juventus Turyn": "Juventus", "Inter Mediolan": "Inter", "AC Mediolan": "AC Milan",
  "Internazionale Mediolan": "Inter", "Bayer 04 Leverkusen": "Bayer Leverkusen", "PSG": "Paris Saint-Germain", "Paris SG": "Paris Saint-Germain",
  // ten sam klub inaczej zapisany w karierach / kadrach / rejestrze (sprawdzone ręcznie: nazwa, kraj, ciągłość klubu; kluby-następcy NIE)
  "FK Transinvest": "transinvest", "FC Lorient": "lorient", "FC Lorient B": "lorient", "Lierse S.K. (2018)": "lierse",
  "FC Energie Cottbus": "energie cottbus", "Cádiz CF": "cadiz", "Cádiz CF B": "cadiz", "F.C. Famalicão": "famalicao", "FC Famalicão": "famalicao",
  "FC Metz": "metz", "FC Metz II": "metz", "FK Železiarne Podbrezová": "zeleziarne podbrezova", "AC Ajaccio": "ajaccio", "SK Dnipro-1": "dnipro 1",
  "Gaziantep F.K.": "gaziantep", "Gaziantep FK": "gaziantep", "FC Hansa Rostock": "hansa rostock", "NK Zadar": "zadar", "Şamaxı FK": "samaxi",
  "Exeter City F.C.": "exeter city", "FC Voluntari": "voluntari", "Örgryte IS Fotboll": "orgryte is", "AC Oulu": "oulu",
  "SC Austria Lustenau": "austria lustenau", "PFC Cherno More Varna": "cherno more varna", "Oxford United F.C.": "oxford united",
  "Oxford United FC": "oxford united", "FC Wacker Innsbruck": "wacker innsbruck", "FC Kyzylzhar": "kyzylzhar", "Ilkeston Town F.C.": "ilkeston town",
  "FC Džiugas Telšiai": "dziugas telsiai", "FC Džiugas": "dziugas telsiai", "FK Sileks": "sileks", "Europa Point F.C.": "europa point",
  "Hapoel Ra'anana A.F.C.": "hapoel ra anana", "FK Iskra Danilovgrad": "iskra danilovgrad", "FC Spaeri": "spaeri", "Sabail FK": "sabail",
  "NK Bravo (Lublana)": "bravo lublana", "Real Madrid Castilla CF": "real madrid castilla", "Keçiörengücü SK": "keciorengucu",
  "R.F.C. Seraing (1922)": "seraing", "Omonoia": "omonia", "Aris T.": "aris thessaloniki", "Breiðablik UBK": "breidablik",
  "FC AP Brera Strumica": "brera strumica", "CS Concordia Chiajna": "concordia chiajna", "AaB Aalborg": "aalborg bk",
  "Sunderland A.F.C": "sunderland", "Oldham Athletic A.F.C": "Oldham Athletic A.F.C.", "MFK Dukla Banská Bystrica": "Dukla Banská Bystrica",
  "KF Shkupi": "FK Shkupi", "Recreativo Huelva": "Recreativo de Huelva", "Borneo FC": "borneo", "FC Seoul": "seoul", "Club Necaxa": "necaxa",
  "Western United FC": "western united", "Daegu FC": "daegu", "Al-Ula FC": "al ula", "Club Always Ready": "always ready",
  "Club Sol de América": "sol de america", "CD 1º de Agosto": "1 de agosto",
};
export function wariantyNazwy(n: string): [string, boolean, boolean, boolean][] {
  const w: [string, boolean, boolean, boolean][] = []; const byl = new Set([n]);
  /** luz — wolno szukać luźno (bez FC/KS, po początku nazwy); pl — przyjmujemy tylko klub ze świata / plik herbu (polskie kluby) */
  /** obciety — wariant bez członu nazwy (pierwszego słowa / miasta) — nie do luźnego dopasowania barw */
  const dodajW = (v: string, luz: boolean, pl = false, obciety = false) => { v = v.replace(/\s+/g, " ").trim(); if (v.split(" ").length >= 2 && !byl.has(v)) { byl.add(v); w.push([v, luz, pl, obciety]); } };
  let m = n; for (const [re, z] of MIASTA) m = m.replace(re, z);
  dodajW(m, true);
  let mp = n; for (const [re, z] of MIASTA_PL) mp = mp.replace(re, z);
  dodajW(mp, true);
  const bezDop = n.replace(DOPISEK_EN, "").replace(DOPISEK_EN, "");
  if (bezDop !== n) { dodajW(bezDop, true); let b2 = bezDop; for (const [re, z] of MIASTA_PL) b2 = b2.replace(re, z); dodajW(b2, true); }
  if (/\bSt\.? (?=\p{Lu})/u.test(n)) dodajW(n.replace(/\bSt\.? (?=\p{Lu})/u, "Sankt "), true);       // „FC St. Gallen” → „FC Sankt Gallen”
  else if (/\bSankt (?=\p{Lu})/u.test(n)) dodajW(n.replace(/\bSankt (?=\p{Lu})/u, "St. "), true);
  for (const baza of [n, m]) {
    const a = baza.replace(AKAD_PRZED, "").replace(AKAD_SROD, "");
    if (a !== baza) dodajW(a, true);
  }
  for (const baza of [...new Set([n, m])]) {
    const t = baza.split(" ");
    if (baza.includes("/")) {                                              // „Wulkan/MKS Oława”, „Chojniczanka II/Jantar Pawłowo”
      const cz = baza.split("/"); const ost = cz[cz.length - 1].trim().split(" ");
      for (const c of cz) dodajW(c, false, true);
      for (const c of cz.slice(0, -1)) dodajW(`${c.trim()} ${ost.slice(1).join(" ")}`, false, true);
    }
    if (/^\p{Lu}[\p{L}]+-\p{Lu}[\p{L}]+$/u.test(t[0]) && t.length >= 2) {      // „Pogoń-Ekolog Zduńska Wola”, „Czarni-Góral Żywiec”
      for (const c of t[0].split("-")) dodajW(`${c} ${t.slice(1).join(" ")}`, false, true);
    }
    if (t.length >= 3) dodajW(t.slice(1).join(" "), false, true, true);                // „Finishparkiet Drwęca Nowe Miasto Lubawskie”
    const bezRoku = baza.replace(/\s+(?:18|19|20)\d\d(?=\s|$)/u, "");
    if (bezRoku !== baza) dodajW(bezRoku, false, true);                         // „Narew 1962 Ostrołęka”
  }
  for (const baza of [...new Set([n, m])]) {                              // „1.FC Slovácko Uherské Hradiště” → „1.FC Slovácko” (miasto dopisane)
    const t = baza.split(" ");
    for (let k = 1; k <= 2 && t.length - k >= 2; k++) {
      if (!/^\p{Lu}/u.test(t[t.length - k])) break;
      const r = t.slice(0, -k).join(" ");
      if (luznyKlucz(zlozNazwe(r)).split(" ").some((x) => x.length >= 4)) dodajW(r, false, false, true); // tylko dokładnie (bez „Santos de …” → „Santos”)
    }
  }
  return w;
}

let _barwyLuz: Map<string, string> | null = null, _miasta: Set<string> | null = null;
/** Klucz to sama nazwa miejscowości („zielona gora”) — nie identyfikuje klubu. */
function miasto(k: string): boolean {
  _miasta ??= new Set((MIEJSCOWOSCI as readonly string[]).map((m) => zlozNazwe(m)));
  return _miasta.has(k) || /^(?:[a-z]+ )?(?:gora|slaski|slaska|mazowiecki|mazowiecka|wielkopolski|wielkopolska|gornicza|zdroj|odra|odrze|lubawskie|podlaski|podlaska|kujawski|kujawska|swietokrzyski)$/.test(k);
}
/** Klub z data/barwy.ts (świat gry + województwa z generatora) po kluczu luźnym — także bez pierwszego członu nazwy
 *  („Olimpia Pogoń Staszów” → „pogon staszow”). Klucze niejednoznaczne są pomijane. */
function barwyLuzno(n: string): string | undefined {
  if (!_barwyLuz) {
    const m = new Map<string, string>();
    const wstaw = (k: string, cel: string) => { if (!k || !k.includes(" ")) return; const b = m.get(k); m.set(k, b === undefined || b === cel ? cel : ""); };
    for (const nazwa of Object.keys(BARWY_KLUBOW)) {
      const k = luznyKlucz(zlozNazwe(nazwa)); wstaw(k, nazwa);
      const t = k.split(" "); if (t.length >= 3 && !miasto(t.slice(1).join(" "))) wstaw(t.slice(1).join(" "), nazwa);
    }
    _barwyLuz = m;
  }
  const k = luznyKlucz(zlozNazwe(n)); if (miasto(k)) return undefined;
  const r = _barwyLuz.get(k); return r || undefined;
}

/** Herb dla nazwy klubu. `rodzajBrak` — co pokazać, gdy klubu nie ma (z typu transferu). `krajKlubu` — kod/nazwa kraju klubu, gdy znany
 *  (kadry reprezentacji: klubKraj) — rozstrzyga nazwy używane przez kluby z różnych krajów („Barcelona” ESP/ECU). */
export function herbDlaNazwy(s: Pick<StanGry, "kluby"> | undefined, nazwa: string | undefined | null, rodzajBrak: RodzajBezKlubu = "bezKlubu", krajKlubu?: string): ZrodloHerbu {
  let n = (nazwa ?? "").trim();
  if (!n) return { typ: "bez", rodzaj: rodzajBrak };
  let kraj: string | undefined, zapas: string | undefined, opisWNawiasie = false;
  const m = n.match(KRAJ_NAWIAS);
  if (m) {
    const w = m[1].trim(), przed = n.slice(0, m.index).trim();
    if (/^k\.\s/.test(w)) { /* „LKS Rudnik (k. Myślenic)” — „k.” (koło) to część nazwy klubu, nie opis: pełna nazwa */ }
    else if (narodowoscKraju(w)) { n = przed; kraj = w; }                                     // „Real Madryt (Hiszpania)”
    else if (/^\p{Ll}/u.test(w) || /ekstraklasa|\bME\b|^u-?\d/i.test(w) || !przed) { n = przed || w; opisWNawiasie = true; } // opis małą literą (asystent, tymczasowo…) / drużyna
    else { n = `${przed} ${w}`; zapas = przed; }                                                             // „HNK Hajduk (Split)” → „HNK Hajduk Split”
  }
  if (!zlozNazwe(n)) return { typ: "bez", rodzaj: rodzajBrak };                           // „-”, „?” w danych = brak klubu
  if (/^(?:unattached|free agent|free|unknown|without (?:a )?club|no club|clubless|retired|bez klubu|wolny zawodnik)$/i.test(n)) return { typ: "bez", rodzaj: "bezKlubu" }; // angielskie „bez klubu” z kadr Wikipedii („Unknown”/„Free” — klub nieznany/wolny)
  if (/^youth academy$/i.test(n)) return { typ: "bez", rodzaj: "akademia" };          // „Youth academy” w kadrach młodzieżowych = akademia (bez nazwy klubu)
  if (/^reprezentacja\b|\bnational\b.*\bteam\b|^kadra\b|^państwo\s/i.test(n) || narodowoscKraju(n)) return { typ: "bez", rodzaj: "reprezentacja", kraj: kraj ?? n };
  if (OPIS.test(n)) {
    if (/^wyjazd do pracy/i.test(n)) return { typ: "bez", rodzaj: "praca", kraj };
    if (/akademia/i.test(n)) return { typ: "bez", rodzaj: "akademia" };
    if (/niższe ligi/i.test(n)) return { typ: "bez", rodzaj: "nizsze" };
    if (/bez klubu/i.test(n)) return { typ: "bez", rodzaj: "bezKlubu" };
    return { typ: "bez", rodzaj: "zagranica", kraj };
  }
  if (BARWY_WLASNE[n] && s) { const k = Object.values(s.kluby).find((x) => x.nazwa === n); if (k) return { typ: "klub", klub: k }; }
  const st = statyczne();
  // skróty prasowe i inne zapisy klubów obcych (ALIASY_OBCE) — przed danymi barw, które znają te nazwy tylko z emblematem
  const ao = ALIASY_OBCE[n] ?? ALIASY_OBCE[(nazwa ?? "").trim()];
  if (ao) { const o = szukajObcy(st.obce, zlozNazwe(ao)); if (o && HERBY[o]) return { typ: "plik", klucz: o, nazwa: n }; }
  const proba = (nn: string): ZrodloHerbu | undefined => {
    const k = zlozNazwe(nn); if (!k) return undefined;
    if (s) { const w = swiat(s.kluby); const id = szukaj(w.ix, k, false); const kl = id ? w.poId.get(id) : undefined; if (kl) { const o = obcyBezHerbu(kl) ? kluczHerbuKlubuObcego(kl) : undefined; return o ? { typ: "plik", klucz: o, nazwa: kl.nazwa } : { typ: "klub", klub: kl }; } } // klub-gość bez pliku → oryginał po nazwie i kraju
    const h = szukaj(st.herb, k, false); if (h) return { typ: "plik", klucz: st.klucz[h], nazwa: h };
    const o = szukajObcy(st.obce, k); if (o) return { typ: "plik", klucz: o, nazwa: nn };
    const kk = (krajKlubu ?? kraj)?.trim().toUpperCase();
    if (kk) { const d = st.obceKraj.get(k) ?? st.obceKraj.get(bezRezObcy(k)); const ok = d?.[kk] ?? d?.[KOD_UEFA.get(kk) ?? ""]; if (ok && HERBY[ok]) return { typ: "plik", klucz: ok, nazwa: nn }; }
    const z = st.spoza.get(k) ?? st.spoza.get(bezRezerwKlucz(k));
    // ten sam klub ma plik herbu pod pełną nazwą („Odra Wodzisław Śląski” ↔ „WTS Odra Wodzisław Śląski”) — herb przed emblematem
    if (z) { const hl = st.herb.luz.get(luznyKlucz(k)); if (hl) return { typ: "plik", klucz: st.klucz[hl], nazwa: hl }; }
    if (z && (st.spoza.has(k) || bezRezObcy(k) === bezRezerwKlucz(k))) { const oz = szukajObcy(st.obce, zlozNazwe(z[0])); if (oz) return { typ: "plik", klucz: oz, nazwa: z[0] }; } // ten sam klub pod nazwą z danych barw
    if (z) return { typ: "barwy", nazwa: z[0], barwy: [z[1], z[2]], ...(z[3] ? { rok: z[3] } : {}), zagraniczny: true };
    return undefined;
  };
  // luźno: bez prefiksów FC/KS…, bez roku; najpierw świat i pliki herbów, potem kluby spoza świata
  const luzno = (nn: string): ZrodloHerbu | undefined => {
    const k = zlozNazwe(nn); if (!k) return undefined;
    if (s) { const w = swiat(s.kluby); const id = szukaj(w.ix, k, true); const kl = id ? w.poId.get(id) : undefined; if (kl) { const o = obcyBezHerbu(kl) ? kluczHerbuKlubuObcego(kl) : undefined; return o ? { typ: "plik", klucz: o, nazwa: kl.nazwa } : { typ: "klub", klub: kl }; } }
    const h = szukaj(st.herb, k, true); if (h) return { typ: "plik", klucz: st.klucz[h], nazwa: h };
    // obcy klub luźno (bez FC/FK, roku) — tylko klucz co najmniej dwuczłonowy i jednoznaczny („Dinamo” samo nie wystarczy)
    const lk = luznyKlucz(k); const ol = lk.includes(" ") ? st.obce.luz.get(lk) : undefined; if (ol) return { typ: "plik", klucz: ol, nazwa: nn };
    const z = st.spozaLuz.get(luznyKlucz(k));
    if (z) return { typ: "barwy", nazwa: z[0], barwy: [z[1], z[2]], ...(z[3] ? { rok: z[3] } : {}), zagraniczny: true };
    return undefined;
  };
  const aliasDla = (nn: string) => st.aliasy.get(zlozNazwe(nn)) ?? st.aliasy.get(bezRezerwKlucz(zlozNazwe(nn)));
  const alias = aliasDla(n);
  const pelna = (nazwa ?? "").trim();
  const wynik = (pelna !== n && !opisWNawiasie ? proba(pelna) : undefined) ?? proba(n) ?? (alias ? proba(alias) ?? luzno(alias) : undefined) ?? luzno(n);
  if (wynik) return wynik;
  if (zapas) {
    const h = herbDlaNazwy(s, zapas, rodzajBrak);
    // „Athletic Club (MG)” — skrót w nawiasie (stan Brazylii, region) wskazuje INNY klub niż obcy herb o tej nazwie
    const skrot = /^\p{Lu}{2,3}$/u.test((m?.[1] ?? "").trim());
    if (h.typ !== "nieznany" && !(skrot && h.typ === "plik" && h.klucz.startsWith("obcy-"))) return h;
  } // „Astana (Kazachstan)” → „Astana”
  // polska nazwa prasowa klubu obcego: klub + polski egzonim miasta („Juventus Turyn”, „Benfica Lizbona”, „Celtic Glasgow”) → sam klub,
  // tylko DOKŁADNIE w herbach obcych (z krajem, gdy nazwa bywa w kilku krajach); skróty prasowe („RB Salzburg”) — ALIASY_OBCE
  const mc = n.match(MIASTO_PL_KONIEC);
  if (mc && mc.index && !OGOLNY_CZLON.test(zlozNazwe(n.slice(0, mc.index)))) {
    const r = zlozNazwe(n.slice(0, mc.index)); const kk = (krajKlubu ?? kraj)?.trim().toUpperCase();
    const d = kk ? st.obceKraj.get(r) : undefined; const o = szukajObcy(st.obce, r) ?? d?.[kk!] ?? d?.[KOD_UEFA.get(kk!) ?? ""];
    if (o && HERBY[o]) return { typ: "plik", klucz: o, nazwa: n };
  }
  // szkoła / akademia klubu, nazwa sponsorska lub łączona, dawna nazwa miasta, polski egzonim → klub macierzysty / właściwy
  for (const [v, luz, pl, obciety] of wariantyNazwy(n)) {
    const a = aliasDla(v);
    const h = proba(v) ?? (a ? proba(a) ?? luzno(a) : undefined) ?? (luz ? luzno(v) : undefined);
    if (h && h.typ === "plik" && h.klucz.startsWith("obcy-") && (pl || obciety)) continue; // obcy herb tylko z pełnej nazwy („Aarhus Fremad” ≠ AGF Aarhus)
    if (h && (!pl || h.typ === "klub" || h.typ === "plik")) return h;
  }
  const baza = n.replace(/\s+(II|III|IV|B|2)(?=\s|$)/, "").trim();
  if (klubZagrFikcyjny(n)) { const [t, a] = barwyKlubu(n); return { typ: "barwy", nazwa: n, barwy: [t, a], zagraniczny: true, fikcyjny: true }; } // klub gry z ofert wypożyczeń z zagranicy
  if (nazwaFikcyjna(baza)) { const [t, a] = barwyKlubu(baza); return { typ: "barwy", nazwa: baza, barwy: [t, a], zagraniczny: false, fikcyjny: true }; }
  const b = BARWY_KLUBOW[n] ?? BARWY_KLUBOW[baza] ?? (alias ? BARWY_KLUBOW[alias] : undefined);
  if (b) return { typ: "barwy", nazwa: BARWY_KLUBOW[n] ? n : baza, barwy: b, zagraniczny: false };
  // prawdziwe barwy klubu z danych gry pod pełniejszą nazwą („Pogoń 1945 Staszów” → „Olimpia Pogoń Staszów”, „MKS Oława”)
  for (const v of [n, ...wariantyNazwy(n).filter((x) => !x[3]).map((x) => x[0])]) {
    const bn = barwyLuzno(v);
    if (bn) return { typ: "barwy", nazwa: bn, barwy: BARWY_KLUBOW[bn], zagraniczny: false };
  }
  return { typ: "nieznany", nazwa: baza || n };
}

/** Rodzaj braku klubu z typu transferu (rejestrTransferow.TypTransferu) — do ikony zamiast herbu. */
export function rodzajBrakuZTypu(t?: string, kierunek: "in" | "out" = "in"): RodzajBezKlubu {
  if (kierunek === "in") return t === "akademia" ? "akademia" : t === "nowy" ? "nizsze" : "bezKlubu";
  return t === "rozwiazanie" || t === "koniec" || t === "bosman" ? "bezKlubu" : "bezKlubu";
}

/** Klucz ORYGINALNEGO herbu klubu obcego obecnego w świecie gry (klub-gość z pucharów: uefaKlucz/krajUefa), gdy klub nie ma
 *  własnego pliku herbu (stare zapisy, kluby bez pola `herb`) — po nazwie i kraju. Czytane przez ui/Herb.tsx (kluczHerbu). */
export function kluczHerbuKlubuObcego(klub: Pick<Klub, "nazwa">): string | undefined {
  const k = klub as Pick<Klub, "nazwa"> & { uefaKlucz?: string; krajUefa?: string; goscUefa?: number };
  if (!k.uefaKlucz && !k.krajUefa && k.goscUefa == null) return undefined; // tylko kluby obce (polskich nie zgadujemy po nazwie)
  const h = herbDlaNazwy(undefined, k.nazwa, "bezKlubu", k.krajUefa ?? k.uefaKlucz?.slice(0, 3));
  return h.typ === "plik" && h.klucz.startsWith("obcy-") ? h.klucz : undefined;
}
/** Klub obcy ze świata gry (klub-gość pucharów) bez własnego pliku herbu — wtedy herb szukamy po nazwie w herbach obcych. */
function obcyBezHerbu(kl: Klub): boolean {
  const k = kl as Klub & { uefaKlucz?: string; krajUefa?: string; goscUefa?: number };
  if (!k.uefaKlucz && !k.krajUefa && k.goscUefa == null) return false;
  if (k.herbWlasny || (k.herb && (HERBY[k.herb] || HERBY_OBCE[k.herb]))) return false;
  const p = HERB_PO_NAZWIE[k.nazwa]; return !(p && HERBY[p]);
}
