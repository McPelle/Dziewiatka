// Kultura trybun: młyn (sektor najzagorzalszych kibiców z gniazdowym, bębnem i megafonem), oflagowanie płotu
// (flagi dzielnic, osiedli, fanklubów z okolicznych miejscowości, grup kibicowskich, zgód), oprawy i pirotechnika.
// Dzielnice i miejscowości są prawdziwe; tam, gdzie dane mają PRAWDZIWE nazwy grup (grupyKibicow, flagiKibicow) — wiszą
// prawdziwe, inaczej samo płótno klubu (nazwa, barwy, herb). Paczka P2 (zasada 40): każdy napis przechodzi
// przez napisFlagiDozwolony — bez nazw chuligańskich, przemocy, wulgaryzmów, polityki, religii i szyfrów. Wszystko stałe dla
// klubu (z ziarna nazwy), więc te same flagi wiszą co mecz.
import { MIASTA, odlegloscMiast } from "../data/miasta";
import type { Klub, StanGry } from "./types";
import { barwyKlubu } from "../data/barwy";
import { GRUPY_KIBICOW } from "../data/grupyKibicow";
import { zgodyKlubu } from "./generatorKibicow/relacje";
import { flagiRealneKlubu, pierwszaDruzyna, wczytajFlagiKibicow } from "./flagiRealne";
import { napisFlagiDozwolony, napisRealnyDozwolony } from "./kibiceRelacje/siec";
import { druzynaKibicow } from "./kibiceRelacje/druzyna";
import { kontekstReprezentacji } from "./generatorNaszywek/reprezentacje";
import { flagiKadry } from "./flagiKadry";
import type { FlagaRealna, FontFlagi, KsztaltFlagi, UkladFlagi } from "../data/flagiKibicowTypy";
import { rnd } from "./losuj"; // P43: losowość meczu z ziarnem (poza meczem — Math.random)
void wczytajFlagiKibicow(); // prawdziwe flagi (scripts/kibice/flagi) — osobna część paczki, ładowana w tle

export const DZIELNICE: Record<string, string[]> = {
  Gdańsk: ["Wrzeszcz", "Oliwa", "Przymorze", "Zaspa", "Chełm", "Orunia", "Stogi", "Morena", "Siedlce", "Brzeźno", "Nowy Port", "Osowa"],
  Gdynia: ["Oksywie", "Obłuże", "Chylonia", "Karwiny", "Witomino", "Wzgórze", "Grabówek", "Cisowa", "Pogórze", "Działki Leśne"],
  Kraków: ["Nowa Huta", "Podgórze", "Kazimierz", "Krowodrza", "Bieżanów", "Prokocim", "Kurdwanów", "Azory", "Bronowice", "Czyżyny"],
  Szczecin: ["Pogodno", "Niebuszewo", "Pomorzany", "Gumieńce", "Prawobrzeże", "Dąbie", "Warszewo", "Żelechowa"],
  Bydgoszcz: ["Fordon", "Błonie", "Wyżyny", "Kapuściska", "Szwederowo", "Bartodzieje", "Osowa Góra"],
  Toruń: ["Rubinkowo", "Bielany", "Mokre", "Chełmińskie Przedmieście", "Bydgoskie Przedmieście", "Podgórz"],
  Warszawa: ["Mokotów", "Wola", "Praga", "Ursynów", "Bemowo", "Bielany", "Żoliborz", "Ochota", "Targówek", "Grochów"],
  Poznań: ["Rataje", "Winogrady", "Wilda", "Jeżyce", "Łazarz", "Piątkowo"], Łódź: ["Bałuty", "Widzew", "Retkinia", "Teofilów", "Chojny"],
  Wrocław: ["Krzyki", "Psie Pole", "Fabryczna", "Nadodrze", "Gaj"], Białystok: ["Bojary", "Dziesięciny", "Antoniuk", "Słoneczny Stok", "Piaski", "Bacieczki", "Dziesięciny I", "Dziesięciny II", "Wysoki Stoczek", "Białostoczek", "Nowe Miasto", "Zielone Wzgórza", "Wygoda", "Mickiewicza"],
  Lublin: ["Czechów", "Kalinowszczyzna", "Bronowice", "Czuby"], Katowice: ["Ligota", "Giszowiec", "Nikiszowiec", "Załęże"],
  Koszalin: ["Rokosowo", "Lubiatowo", "Wilkowo"], Słupsk: ["Zatorze", "Ryczewo", "Westerplatte"], Tarnów: ["Mościce", "Grabówka", "Krzyż"],
  "Nowy Sącz": ["Gołąbkowice", "Wólki", "Zawada"], Włocławek: ["Zazamcze", "Południe", "Michelin"], Grudziądz: ["Strzemięcin", "Lotnisko", "Tarpno"],
  // Warmińsko-mazurskie i podlaskie — dzielnice/osiedla wg pl.wikipedia (artykuły miast, „Podział administracyjny”)
  // Lubuskie i opolskie — dzielnice / osiedla wg pl.wikipedia
  "Gorzów Wielkopolski": ["Zawarcie", "Górczyn", "Piaski", "Staszica", "Dolinki", "Karnin", "Manhattan", "Śródmieście", "Zakanale", "Os. Słoneczne"],
  "Zielona Góra": ["Jędrzychów", "Chynów", "Przylep", "Ochla", "Łężyca", "Racula", "Zatonie", "Os. Pomorskie", "Os. Zastalowskie", "Os. Śląskie"],
  "Opole": ["Zaodrze", "Śródmieście", "Nadodrze", "Gosławice", "Malinka", "Grotowice", "Groszowice", "Półwieś", "Szczepanowice", "Bierkowice", "Kolonia Gosławicka"],
  "Kędzierzyn-Koźle": ["Kędzierzyn", "Koźle", "Kłodnica", "Blachownia", "Sławięcice", "Azoty", "Pogorzelec"],
  "Nysa": ["Śródmieście", "Górna Wieś", "Podzamcze", "Radoszyn", "Konradowa", "Wyspa"],
  // Dolnośląskie i śląskie — dzielnice / osiedla wg pl.wikipedia
  "Wałbrzych": ["Biały Kamień", "Podzamcze", "Piaskowa Góra", "Sobięcin", "Stary Zdrój", "Nowe Miasto", "Szczawienko", "Rusinowa", "Śródmieście"],
  "Legnica": ["Tarninów", "Piekary", "Zakaczawie", "Kopernik", "Bielany", "Sienkiewicza", "Fabryczna"],
  "Jelenia Góra": ["Cieplice", "Sobieszów", "Zabobrze", "Śródmieście", "Jagniątków", "Maciejowa"],
  "Świdnica": ["Zawiszów", "Osiedle Młodych", "Kraszowice", "Śródmieście", "Zarzecze"],
  "Bytom": ["Szombierki", "Rozbark", "Miechowice", "Bobrek", "Karb", "Stroszek", "Łagiewniki", "Śródmieście", "Sucha Góra"],
  "Chorzów": ["Chorzów Batory", "Klimzowiec", "Maciejkowice", "Centrum", "Chorzów Stary"],
  "Zabrze": ["Biskupice", "Mikulczyce", "Rokitnica", "Zaborze", "Pawłów", "Helenka", "Makoszowy", "Centrum"],
  "Gliwice": ["Sośnica", "Łabędy", "Sikornik", "Trynek", "Szobiszowice", "Zatorze", "Bojków", "Ostropa"],
  "Sosnowiec": ["Pogoń", "Zagórze", "Niwka", "Milowice", "Klimontów", "Środula", "Kazimierz Górniczy", "Dańdówka"],
  "Rybnik": ["Boguszowice", "Niewiadom", "Chwałowice", "Niedobczyce", "Kamień", "Smolna", "Rybnicka Kuźnia", "Maroko-Nowiny"],
  "Częstochowa": ["Raków", "Tysiąclecie", "Północ", "Błeszno", "Wrzosowiak", "Ostatni Grosz", "Zawodzie", "Dźbów"],
  "Bielsko-Biała": ["Złote Łany", "Karpackie", "Wapienica", "Mikuszowice", "Aleksandrowice", "Kamienica", "Lipnik", "Leszczyny"],
  "Tychy": ["Paprocany", "Czułów", "Wartogłowiec", "Żwaków", "Os. A", "Os. Z", "Stare Tychy"],
  "Ruda Śląska": ["Nowy Bytom", "Wirek", "Godula", "Orzegów", "Bielszowice", "Halemba", "Kochłowice"],
  "Wodzisław Śląski": ["Wilchwy", "Radlin II", "Zawada", "Jedłownik", "Kokoszyce", "Nowe Miasto"],
  "Olsztyn": ["Śródmieście", "Zatorze", "Kortowo", "Jaroty", "Pieczewo", "Nagórki", "Zielona Górka", "Dajtki", "Gutkowo", "Redykajny", "Likusy", "Generałów"],
  "Elbląg": ["Śródmieście", "Stare Miasto", "Zatorze", "Zawada", "Nad Jarem", "Zakrzewo", "Rakowo", "Próchnik", "Dąbrowa", "Modrzewina", "Krasny Las", "Bielany"],
  "Ełk": ["Centrum", "Grunwaldzkie", "Jeziorna", "Szyba", "Konieczki", "Północ I", "Północ II", "Zatorze", "Baranki", "Bogdanowicza", "Kochanowskiego", "Pod Lasem"],
  "Iława": ["Stare Miasto", "Centrum", "Ostródzkie", "Piastowskie", "Kormoran", "Lipowy Dwór", "Gajerek", "Podleśne", "XXX-lecia", "Lubawskie", "Nowy Świat", "Marina Iława"],
  "Giżycko": ["Moniuszki", "Kajki", "Wilanów", "Polamowiec"],
  "Mrągowo": ["Centrum", "Osiedle Brzozowe", "Osiedle Grunwaldzkie", "Osiedle Mazurskie", "Osiedle Medyk", "Osiedle Metalowców", "Osiedle Nikutowo", "Osiedle Parkowe"],
  "Szczytno": ["Bartna Strona", "Fiugajty", "Wolność"],
  "Braniewo": ["Nowe Miasto", "Koźlin"],
  "Olecko": ["Śródmieście", "XXX-lecia", "Osiedle Siejnik", "Lesk", "Osiedle Zielone", "Osiedle Nad Legą"],
  "Suwałki": ["Śródmieście", "Osiedle Centrum", "Osiedle Północ I", "Osiedle Północ II", "Osiedle Hańcza", "Osiedle Polna", "Osiedle Jaćwingów", "Osiedle Klasztorna", "Osiedle Kolejowe", "Osiedle Piastowskie", "Osiedle Emilii Plater", "Szwajcaria"],
  "Łomża": ["Stare Miasto", "Południe", "Łomżyca", "Kraska"],
  "Augustów": ["Osiedle Wschód", "Osiedle Zachód", "Osiedle Uzdrowisko", "Śródmieście", "Klonownica", "Lipowiec", "Przewięź", "Zarzecze", "Borki", "Glinki", "Południe", "Limanowskiego"],
  "Hajnówka": ["Centrum", "Placówka", "Majdan", "Mazury", "Osiedle Lipowa", "Osiedle Millenium", "Osiedle Stefana Batorego", "Osiedle Mikołaja Reja", "Osiedle Chemiczna", "Podlasie", "Czworaki", "Kolejki Leśne"],
};

function rng(seed: string) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; }
const krot = (k: Klub) => k.nazwa.split(" ").filter((w) => w.length > 2 && !/^(KS|MKS|GKS|LKS|LZS|TS|SKS|KP|MZKS|ZKS|FC|II|III|Sp)$/.test(w))[0] ?? k.nazwa;

export type TypFlagi = "klub" | "ekipa" | "dzielnica" | "fanklub" | "grupa" | "zgoda" | "haslo";
/** Wygląd prawdziwej flagi odczytany ze źródła (układ pól, kolory, kolor napisu, kształt, symbol) — rysuje ui/flagaRysunek.ts. */
export interface WygladFlagi { u: UkladFlagi; k: string[]; n?: string; ks?: KsztaltFlagi; sym?: string; font?: FontFlagi; /** ze zdjęcia: proporcja, miejsce herbu, małe napisy, obwódka (data/flagiKibicowTypy) */ st?: "z"; pr?: number; hp?: string; g?: string; d?: string; o?: string; /** kadra: kolor drugiego wiersza (napis dzielony na dwa pasy) */ n2?: string; /** kadra: orzeł zamiast herbu klubu */ godlo?: boolean }
export interface Flaga { tekst: string; typ: TypFlagi; kolory: [string, string]; kolory2?: [string, string] /* flaga zgody: druga połowa w barwach zgody */; /** ZG3: z kim jest ta zgoda */ zKlubem?: string; wyglad?: WygladFlagi; realna?: boolean; /** PK37: wisi od niedawna (pierwsze tygodnie po odsłonięciu) */ nowa?: boolean; /** KM1: flaga tej miejscowości (data/mapaKibicow) */ miejsce?: string }
const klucz = (t: string) => t.toUpperCase().replace(/^(FANKLUB|FAN CLUB|FC)\s+/, "").replace(/[^0-9A-ZĄĆĘŁŃÓŚŹŻ]/g, ""); // „FANKLUB WIZNA” = flaga „WIZNA”
/** Prawdziwa flaga z danych → Flaga gry (kolory brzegowe dla starych rysowników: tło + pasy). */
export function flagaZDanych(f: FlagaRealna, kolory: [string, string]): Flaga {
  const k = f.k?.length ? f.k : f.typ === "ekipa" ? ["#0b0b0b", kolory[0]] : f.typ === "fanklub" ? [kolory[1], kolory[0]] : [kolory[0], kolory[1]];
  const u: UkladFlagi = f.u ?? (k.length >= 3 ? "pasy_poziom" : "obszycie");
  return { tekst: f.t, typ: f.typ as TypFlagi, kolory: [k[0], k[1] ?? k[0]], wyglad: { u, k, n: f.n, ks: f.ks, sym: f.sym, font: f.font, ...(f.st ? { st: f.st, pr: f.pr ?? { plot: 4, transparent: 6, sektorowka: 1.8, kij: 1.5 }[f.ks ?? "plot"], hp: f.hp ?? (f.sym === "herb" ? "L" : undefined), g: f.g, d: f.d, o: f.o } : {}) }, realna: true };
}
export interface KulturaTrybun { mlyn: string; gniazdowy: boolean; grupy: string[]; flagi: Flaga[]; pirotechnika: number /* 0–1 skłonność */; zgody?: string[]; realne?: boolean }

// Miejscowości 3–45 km od miasta klubu (stałe — MIASTA uzupełniane tylko przy starcie modułów). Liczone raz na miasto:
// kulturaTrybun jest wołana dla obu klubów każdego meczu kolejki, a przegląd całej listy miast był jej głównym kosztem.
const _okolica = new Map<string, string[]>();
function okolicaMiasta(miasto: string): string[] {
  let o = _okolica.get(miasto);
  if (!o) { o = Object.keys(MIASTA).filter((m) => m !== miasto && odlegloscMiast(m, miasto) > 3 && odlegloscMiast(m, miasto) < 45); _okolica.set(miasto, o); }
  return o;
}

/** PK37: kiedy na płocie pojawia się prawdziwa flaga dzielnicy albo miejscowości. Na początku kariery wisi ok. 40% z nich (najmniej 2), reszta
 *  dochodzi po kolei co 3–6 kolejek, a przy bardzo wielu flagach gęściej — wszystkie w ok. 2 sezony (MODEL: liczby). Kolejność stała dla klubu, bez losowania silnika. Główne płótna, grupy i hasła wiszą zawsze. */
export const TYG_SEZONU = 40, NOWA_PRZEZ = 4;
export const tydzienFlag = (s: StanGry): number => (s.flagiOd ? (s.sezon - s.flagiOd.sezon) * TYG_SEZONU + s.kolejka - s.flagiOd.kolejka : Infinity);
export function odslonyFlag(nazwa: string, fl: FlagaRealna[]): Map<FlagaRealna, number> {
  const n = pierwszaDruzyna(nazwa) ?? nazwa, m = fl.filter((f) => f.typ === "dzielnica" || f.typ === "fanklub").map((f) => ({ f, w: rng(`odslona|${n}|${f.t}`)() })).sort((a, b) => a.w - b.w || (a.f.t < b.f.t ? -1 : 1));
  const start = Math.max(2, Math.ceil(m.length * 0.4)), r = rng(`odslony|${n}`), gest = Math.min(1, 18 / Math.max(1, m.length - start)); let t = 0;
  return new Map(m.map((x, i) => [x.f, i < start ? 0 : Math.max(1, Math.round(t += (3 + Math.floor(r() * 4)) * gest))]));
}

/** Na płot mieści się 46 płócien. Klub, który ma ich więcej (Wisła Kraków, Ruch, Lechia, Stomil, Arka), wiesza zawsze główne i te świeżo odsłonięte,
 *  a reszta zmienia się z kolejki na kolejkę — dawniej nadmiar nie wisiał nigdy. */
const PLOT = 46, GLOWNE = 16;
function naMecz(l: Flaga[], klucz: string): Flaga[] {
  if (l.length <= PLOT) return l; const wolne = l.map((f, i) => ({ f, i })).filter((x) => x.i >= GLOWNE && !x.f.nowa).map((x) => ({ ...x, w: rng(`naMecz|${klucz}|${x.f.tekst}|${x.i}`)() })).sort((a, b) => a.w - b.w), zdejmij = new Set(wolne.slice(0, l.length - PLOT).map((x) => x.i));
  return l.filter((_, i) => !zdejmij.has(i)).slice(0, PLOT);
}

/** Ile flag / jak „mocna" scena kibicowska wg szczebla i renomy. */
function sila(k: Klub) { return Math.max(0.05, (k.poziom <= 1 ? 1 : k.poziom <= 2 ? 0.75 : k.poziom <= 3 ? 0.55 : k.poziom <= 4 ? 0.4 : k.poziom <= 5 ? 0.25 : k.poziom <= 6 ? 0.15 : 0.07) * (0.6 + (k.renoma ?? 0.5) * 0.8)); }

/** Kultura trybun klubu — tylko napisy dozwolone (zasada 40) na flagach i w nazwach grup. Rezerwy (II, III): młyn, grupy,
 *  flagi i zgody pierwszej drużyny 1:1 (kibiceRelacje/druzyna.ts); natężenie (pirotechnika, gniazdowy) — z samego klubu rezerw,
 *  bo mecz rezerw ma swoją frekwencję i oprawy (silnik). */
/** Płótna głównych grup wskazane przez gracza (30.12.2026): nazwa potwierdzona, zdjęcia płótna jeszcze nie ma — wiszą w prostym wyglądzie w barwach klubu, do podmiany po znalezieniu zdjęcia. */
export const NAZWA_PEWNA: ReadonlySet<string> = new Set(["HFA", "Hooligans From Arka", "Młoda Ferajna"]);
export function kulturaTrybun(s: StanGry, k: Klub, kolory?: [string, string]): KulturaTrybun {
  const kr = kontekstReprezentacji(s), kod = kr?.kraje[k.id];
  if (kr && kod) { // mecz reprezentacji: płótna kibiców z całego kraju (flagiKadry), bez flag zgód
    const id = Object.keys(kr.kraje), mecz = `${kr.nrOpraw ?? "-"}/${kr.edycja?.id ?? ""}/${kr.nazwa ?? ""}/${Object.values(kr.kraje).join("-")}/${kr.rok ?? ""}`;
    return { ...kulturaTrybunWlasna(s, k, kolory ?? barwyKlubu(k.nazwa)), flagi: flagiKadry({ kod, mecz, gosc: id[1] === k.id, rodzaj: kr.kat && kr.kat !== "A" ? "mlodziez" : "stadion", kluby: kod === "POL" ? Object.values(s.kluby) : [] }) };
  }
  const m = druzynaKibicow(s, k);
  if (m !== k) { const w = kulturaTrybunWlasna(s, k, kolory ?? barwyKlubu(k.nazwa)), p = kulturaTrybunWlasna(s, m, kolory ?? barwyKlubu(m.nazwa)); return { ...p, pirotechnika: w.pirotechnika, gniazdowy: w.gniazdowy }; }
  return kulturaTrybunWlasna(s, k, kolory ?? barwyKlubu(k.nazwa));
}
function kulturaTrybunWlasna(s: StanGry, k: Klub, kolory: [string, string]): KulturaTrybun {
  const kt = kulturaTrybunSurowa(s, k, kolory);
  // 2.1.17: napisy prawdziwe (dane ze źródeł) i nazwy miejsc/klubów — węższy filtr (oryginalna pisownia nazw grup, np. „HFA”);
  // napisy wymyślone przez grę (grupy, hasła z generatora) — pełny filtr P2
  const grupy = kt.grupy.filter((g) => (kt.realne ? napisRealnyDozwolony(g, "grupa") : napisFlagiDozwolony(g)));
  const ok = (f: Flaga) => (f.realna || f.typ === "klub" || f.typ === "dzielnica" || f.typ === "fanklub" || f.typ === "zgoda" ? napisRealnyDozwolony(f.tekst, f.typ) : napisFlagiDozwolony(f.tekst));
  return { ...kt, flagi: kt.flagi.filter(ok), grupy: grupy.length ? grupy : kt.realne ? [] : grupy };
}
function kulturaTrybunSurowa(s: StanGry, k: Klub, kolory: [string, string]): KulturaTrybun {
  const r = rng(k.nazwa + "trybuny"), sl = sila(k), K = krot(k);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const mlyn = sl > 0.3 ? pick([`Młyn — Trybuna ${pick(["Północna", "Południowa", "Wschodnia", "Zachodnia"])}`, "Kocioł za bramką", `Sektor „${pick(["Gniazdo", "Kocioł", "Twierdza", "Ściana"])}”`]) : sl > 0.12 ? "Gniazdo przy bramie" : "Kibice przy barierce";
  // 2.2.0 (FL1, decyzja gracza): nic zmyślonego — klub bez flag w źródłach ma tylko własne płótna z nazwą, barwami i herbem (bez grup, osiedli, fanklubów i haseł).
  // MODEL liczby: klasa B i C 0–2, okręgowa i A 1–3, wyżej 3.
  const grupy: string[] = [], ileW = k.poziom >= 9 ? Math.floor(r() * 3) : k.poziom >= 7 ? 1 + Math.floor(r() * 3) : 3, nazwy = [...new Set([k.nazwa.toUpperCase(), K.toUpperCase(), (k.miasto || k.nazwa).toUpperCase()])];
  const flagi: Flaga[] = nazwy.slice(0, ileW).map((tekst, i) => ({ tekst, typ: "klub", kolory: i % 2 ? [kolory[1], kolory[0]] : kolory }));
  // flagi zgód i układów: same nazwy obu klubów (pół na pół w barwach obu klubów) — wiszą obok flag klubu
  const flagiZgod: Flaga[] = zgodyKlubu(s, k).slice(0, 4).map((inny) => { // aktualne relacje: zerwana zgoda znika z płotu, nowa się pojawia
    return { tekst: `${krot(k).toUpperCase()} – ${inny.split(" ").filter((w) => w.length > 2)[0]?.toUpperCase() ?? inny.toUpperCase()}`, typ: "zgoda" as TypFlagi, kolory, kolory2: barwyKlubu(inny), zKlubem: inny };
  }).filter((f, i, a) => a.findIndex((x) => x.tekst === f.tekst) === i); // jedna flaga na ten sam napis
  const p1 = pierwszaDruzyna(k.nazwa), rezerwa = !!p1 && !GRUPY_KIBICOW[k.nazwa]; // rezerwy dziedziczą flagi pierwszej drużyny
  const real = GRUPY_KIBICOW[k.nazwa] ?? (p1 ? GRUPY_KIBICOW[p1] : undefined);
  /* wiszą tylko płótna, których wygląd odczytano ze zdjęcia (st „z”); sama nazwa grupy z karty albo spisu nie jest napisem na fladze (decyzja gracza 30.12.2026) */ const wszystkie = flagiRealneKlubu(k.nazwa), tydz = tydzienFlag(s), ods = wszystkie && tydz < Infinity ? odslonyFlag(k.nazwa, wszystkie.filter((f) => f.st)) : undefined, fr = wszystkie?.filter((f) => f.st || NAZWA_PEWNA.has(f.t)).map((f) => (f.st ? f : { ...f, typ: "ekipa" as const, u: f.u ?? ("obszycie" as const) })), odKiedy = new Map<Flaga, number>();
  if (fr?.length) {
    // prawdziwe flagi (napis, barwy, układ ze źródeł) — bez flag wymyślonych: ekipy, klub, grupy, hasła, fankluby, potem zgody
    const juz = new Set<string>(), fl: Flaga[] = [];
    const z = fr.map((f) => { const o = ods?.get(f) ?? 0, x: Flaga = o > 0 && o <= tydz && tydz - o < NOWA_PRZEZ ? { ...flagaZDanych(f, kolory), nowa: true } : flagaZDanych(f, kolory); if (o) odKiedy.set(x, o); return x; }), wg = (t: string) => z.filter((f) => f.typ === t);
    const zKlucz = new Map(z.map((f) => [klucz(f.tekst), f])); // ten sam napis z grupyKibicow.ts → wersja z wyglądem ze źródła
    const dodaj = (f0: Flaga) => { if (f0.wyglad?.st) { if (!fl.includes(f0)) { fl.push(f0); juz.add(klucz(f0.tekst)); } return; } /* ta sama miejscowość może mieć kilka różnych płócien ze zdjęć */ const x = klucz(f0.tekst), f = zKlucz.get(x) ?? f0; if (x && !juz.has(x)) { juz.add(x); fl.push(f); } };
    for (const f of [...wg("ekipa").filter((x) => !x.wyglad?.st), ...wg("ekipa").filter((x) => x.wyglad?.st)]) dodaj(f);
    if (!fl.some((x) => x.wyglad?.st)) for (const f of wg("grupa").slice(0, 2)) dodaj(f); /* główna flaga grupy zawsze na początku */
    for (const f of wg("klub")) dodaj(f);
    // bez dopisanej flagi z nazwą klubu — na płocie tylko flagi ze źródeł
    for (const f of [...wg("grupa"), ...wg("haslo"), ...wg("dzielnica")]) dodaj(f);
    for (const f of wg("fanklub")) dodaj(f);
    const plot = naMecz([...fl.slice(0, 2), ...flagiZgod, ...fl.slice(2)].filter((x) => (odKiedy.get(x) ?? 0) <= tydz), `${k.nazwa}|${s.sezon}|${s.kolejka}`), nowe = plot.slice(2).filter((x) => x.nowa); // świeżo odsłonięta wisi na widoku, zaraz za głównymi płótnami
    const gr = [...(real?.ultras ?? []), ...(real?.chuligani ?? []), ...wszystkie!.filter((f) => f.typ === "ekipa" || f.typ === "grupa").map((f) => f.t)];
    return { mlyn: real?.trybuna?.[0] ? `Młyn — ${real.trybuna[0]}` : mlyn, gniazdowy: rezerwa ? sl > 0.18 : true, grupy: gr.length ? [...new Set(gr)] : grupy, flagi: nowe.length ? [...plot.slice(0, 2), ...nowe, ...plot.slice(2).filter((x) => !x.nowa)] : plot, pirotechnika: rezerwa ? Math.min(0.9, sl * 1.1) : Math.min(0.9, Math.max(0.35, sl * 1.1)), zgody: real?.zgody, realne: true };
  }
  if (real || wszystkie?.length) {
    // nazwy grup są znane, ale żadnego płótna nie potwierdzono zdjęciem — wiszą płótna klubu
    const gr = [...(real?.ultras ?? []), ...(real?.chuligani ?? []), ...(wszystkie ?? []).filter((f) => f.typ === "ekipa" || f.typ === "grupa").map((f) => f.t)], fl = flagi;
    return { mlyn: real?.trybuna?.[0] ? `Młyn — ${real?.trybuna[0]}` : mlyn, gniazdowy: rezerwa ? sl > 0.18 : true, grupy: gr.length ? [...new Set(gr)] : grupy, flagi: [...fl.slice(0, 2), ...flagiZgod, ...fl.slice(2)].slice(0, 46), pirotechnika: rezerwa ? Math.min(0.9, sl * 1.1) : Math.min(0.9, Math.max(0.35, sl * 1.1)), zgody: real?.zgody, realne: true };
  }
  const lista = flagi;
  return { mlyn, gniazdowy: sl > 0.18, grupy, flagi: [...lista.slice(0, 1), ...flagiZgod, ...lista.slice(1)].slice(0, 46), pirotechnika: Math.min(0.9, sl * 1.1) };
}

/** Okrzyki młyna w trakcie meczu (do relacji na żywo). */
export function okrzykMlyna(k: Klub, kt: KulturaTrybun, wynik: number): string {
  const K = krot(k);
  const l = wynik > 0 ? [`„${K}, ${K}, ${K}!” — młyn skacze, cały sektor faluje.`, "Młyn: „Kto nie skacze, ten…” — trybuna podskakuje w rytm bębna.", "Szaliki w górę! „You'll never walk alone” po polsku niesie się po stadionie."]
    : wynik < 0 ? [`Gniazdowy przez megafon: „Głośniej! Nie zostawiamy ich samych!” — „${K} walczy, ${K} gra!”`, "Młyn nie przestaje: „Walczcie, walczcie!” mimo wyniku.", "Kibice odwracają się plecami do boiska i śpiewają — wsparcie do końca."]
    : [`„${k.miasto.toUpperCase()}!” — doping z ${kt.mlyn.toLowerCase()}.`, "Bęben wybija rytm, młyn śpiewa na dwie trybuny.", "Klaskanie nad głowami — cały sektor ręce w górę."];
  return `🥁 ${l[Math.floor(rnd() * l.length)]}`;
}

const NOWE_OSIEDLA = ["Słoneczne", "Leśne", "Młodych", "Kopernika", "Tysiąclecia", "Piastowskie", "Zachód", "Północ", "Przylesie", "Kwiatowe", "Parkowe", "Batorego", "Sportowe", "Zielone Wzgórza", "Nad Rzeką", "Stare Miasto", "Kolejowe", "Działki"];
/** PK37: prawdziwe flagi odsłonięte w ostatnich kolejkach — wpis do listy nowych flag klubu gracza i komunikat. */
export function odslonieteFlagi(s: StanGry, k: Klub): string | null {
  const tydz = tydzienFlag(s), dane = flagiRealneKlubu(k.nazwa); if (tydz === Infinity || !dane) return null;
  const wisi = new Set(kulturaTrybun(s, k).flagi.map((f) => f.tekst)), lista = ((s.noweFlagi ??= {})[k.nazwa] ??= []), nowe = [...odslonyFlag(k.nazwa, dane.filter((f) => f.st))].filter(([f, o]) => o > 0 && o <= tydz && tydz - o <= 10 && wisi.has(f.t) && !lista.some((x) => x.tekst === f.t)).map(([f]) => f);
  if (!nowe.length) return null;
  for (const f of nowe) lista.push({ tekst: f.t, typ: f.typ, sezon: s.sezon });
  return `🚩 W młynie zawisła nowa flaga: ${nowe.map((f) => `„${f.t}”`).join(", ")}. Kibice pokazują, skąd są.`;
}
/** Tydzień trybun: kibice czasem dorabiają nową flagę (nowe osiedle, fanklub z miasteczka, młoda grupa). Zwraca komunikat dla klubu gracza. */
export function noweFlagiTydzien(s: StanGry, k: Klub): string | null {
  const sl = sila(k); if (sl < 0.12 || rnd() > sl * 0.07) return null;
  const ist = new Set(kulturaTrybun(s, k).flagi.map((f) => f.tekst));
  const K = krot(k), rok = String(s.sezon % 100).padStart(2, "0");
  const okol = Object.keys(MIASTA).filter((m) => m !== k.miasto && odlegloscMiast(m, k.miasto) < 60);
  const kandydaci: { tekst: string; typ: string; opis: string }[] = [
    ...okol.map((m) => ({ tekst: `FANKLUB ${m.toUpperCase()}`, typ: "fanklub", opis: `kibice z miejscowości ${m} założyli fanklub i zaczęli jeździć na mecze` })),
    ...NOWE_OSIEDLA.map((o) => ({ tekst: `OS. ${o.toUpperCase()}`, typ: "dzielnica", opis: `chłopaki z osiedla ${o} dorobili własną flagę` })),
    ...(DZIELNICE[k.miasto] ?? []).map((d) => ({ tekst: d.toUpperCase(), typ: "dzielnica", opis: `${d} ma wreszcie swoją flagę` })),
    { tekst: `MŁODZI ${K.toUpperCase()} '${rok}`, typ: "grupa", opis: "powstała nowa grupa młodych kibiców" },
    { tekst: `${K.toUpperCase()} ZA GRANICĄ`, typ: "fanklub", opis: "emigranci z Wysp i Niemiec przyjeżdżają na mecze z własną flagą" },
    { tekst: `KOBIETY ${K.toUpperCase()}`, typ: "fanklub", opis: "sekcja kobiet kibicujących klubowi zawiesiła flagę" },
  ].filter((x) => !ist.has(x.tekst));
  if (!kandydaci.length) return null;
  const n = kandydaci[Math.floor(rnd() * kandydaci.length)];
  void n; return null; // 2.2.0 (FL1): gra nie dopisuje zmyślonych flag; losowania zostają, żeby przebieg kariery z tym samym ziarnem się nie zmienił
}
