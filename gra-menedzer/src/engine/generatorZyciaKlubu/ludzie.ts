// Ludzie klubu: zarząd, sztab, obsługa (kierownik drużyny, gospodarz obiektu, pani od strojów…), działacze i wolontariusze.
// Każda osoba ma trwały klucz → DNA (twarz, mimika, postura, chód) i charakter z DNA. Spójność z resztą gry:
//  • prezes, kierownik drużyny i lekarz — te same osoby, z którymi trener rozmawia (generatorRozmow: osobaZKlucza),
//  • gospodarz, pan od linii, bufet, stroje, spiker, kronikarz, masażysta, kitman — „ludzie klubu” z kroniki (generatorSwiata),
//  • sztab — prawdziwi pracownicy klubu gracza (k.sztab), w klubach AI — wirtualni wg szczebla (sztab.ts: roleDlaPoziomu),
//  • właściciel-inwestor — z generatora finansów (osobaWlasciciela).
// Reszta (wiceprezes, skarbnik, sekretarz, działacze, wolontariusze, trenerzy dzieci…) — z regionalnych pul imion i nazwisk.
import { indeksImion } from "../osobyGenerowane/indeks";
import { wolneImieWSwiecie } from "../osobyGenerowane/unikalnosc";
import { dnaOsoby, haszDna, losDna } from "../dna";
import { osobaWlasciciela, wlascicielKlubu } from "../generatorFinansow";
import { osobaZKlucza, osobowoscOsoby, prezesZKlucza } from "../generatorRozmow/osobowosc";
import type { RolaRozmowcy } from "../generatorRozmow/typy";
import { faktyKlubu } from "../generatorSwiata/fakty";
import { postacieKlubu } from "../generatorSwiata/historia";
import { Los } from "../generatorSwiata/los";
import { nowaOsoba, potocznie as potocznieSwiata } from "../generatorSwiata/osoby";
import { ZAWODY, ZAWODY_REGION, ZDROBNIENIA } from "../generatorSwiata/slowniki";
import { roleDlaPoziomu } from "../sztab";
import type { Klub, Pracownik, RolaSztabu, StanGry } from "../types";
import { ustawHakOsobKlubu } from "../ludzieSwiata"; // łatka 1.6.7: ludzie świata przejmują prezesa, działaczy i spikera
import { osobaSwiata } from "../ludzieSwiata/odczyt";
import type { FunkcjaSwiata } from "../ludzieSwiata/typy";
import type { CharakterZycia, GrupaOsob, OsobaKlubu, RolaZycia, StanZyciaKlubu, SzczebelZycia } from "./typy";

export const szczebelZycia = (poziom: number): SzczebelZycia =>
  poziom <= 2 ? "elita" : poziom === 3 ? "centralny" : poziom === 4 ? "trzecia" : poziom <= 6 ? "regionalny" : "gminny";
export const NAZWA_SZCZEBLA: Record<SzczebelZycia, string> = {
  elita: "klub zawodowy", centralny: "klub szczebla centralnego", trzecia: "klub III ligi", regionalny: "klub ligi wojewódzkiej", gminny: "klub gminny",
};

const cl = (v: number) => Math.max(0, Math.min(1, v));

// ——— Funkcje (nazwy) wg szczebla ———
function funkcjaRoli(rola: RolaZycia, sz: SzczebelZycia, wl: string, plec: "M" | "K"): string {
  const K = plec === "K";
  const spolka = sz === "elita" || (sz !== "gminny" && (wl === "spolka" || wl === "inwestor"));
  switch (rola) {
    case "prezes": return spolka ? "prezes zarządu" : sz === "gminny" || sz === "regionalny" ? (K ? "prezes stowarzyszenia" : "prezes stowarzyszenia") : "prezes klubu";
    case "wiceprezes": return spolka ? (K ? "wiceprezes zarządu ds. finansowych" : "wiceprezes zarządu ds. finansowych") : (K ? "wiceprezes" : "wiceprezes");
    case "skarbnik": return spolka ? (K ? "główna księgowa" : "główny księgowy") : K ? "skarbniczka" : "skarbnik";
    case "sekretarz": return spolka ? (K ? "kierowniczka biura klubu" : "kierownik biura klubu") : K ? "sekretarz zarządu (prowadzi biuro)" : "sekretarz zarządu";
    case "czlonekZarzadu": return K ? "członkini zarządu" : "członek zarządu";
    case "wlasciciel": return "właściciel klubu (inwestor)";
    case "radaNadzorcza": return K ? "przewodnicząca rady nadzorczej" : "przewodniczący rady nadzorczej";
    case "dyrektorSportowy": return K ? "dyrektorka sportowa" : "dyrektor sportowy";
    case "rzecznik": return sz === "elita" ? (K ? "rzeczniczka prasowa" : "rzecznik prasowy") : K ? "prowadzi media klubu" : "prowadzi media klubu (po godzinach)";
    case "dyrektorAkademii": return sz === "elita" ? (K ? "dyrektorka akademii" : "dyrektor akademii") : K ? "koordynatorka grup młodzieżowych" : "koordynator grup młodzieżowych";
    case "bezpieczenstwo": return "kierownik ds. bezpieczeństwa";
    case "ksiegowa": return K ? "księgowa (biuro rachunkowe)" : "księgowy (biuro rachunkowe)";
    case "trener": return "pierwszy trener";
    case "asystent": return K ? "asystentka trenera" : "asystent trenera"; case "bramkarzy": return K ? "trenerka bramkarzy" : "trener bramkarzy"; case "fizjo": return K ? "fizjoterapeutka" : "fizjoterapeuta";
    case "kondycja": return K ? "trenerka przygotowania fizycznego" : "trener przygotowania fizycznego"; case "analityk": return K ? "analityczka" : "analityk"; case "skaut": return "skaut";
    case "lekarz": return sz === "elita" || sz === "centralny" ? (K ? "lekarka klubowa" : "lekarz klubowy") : K ? "pani doktor z przychodni (pomaga klubowi)" : "lekarz z przychodni (pomaga klubowi)";
    case "masazysta": return "masażysta"; case "kitman": return "kierownik magazynu sprzętu";
    case "kierownik": return sz === "elita" ? "team manager (kierownik drużyny)" : K ? "kierowniczka drużyny" : "kierownik drużyny";
    case "gospodarz": return sz === "elita" ? "kierownik obiektu (greenkeeper)" : sz === "centralny" ? "kierownik obiektu" : "gospodarz obiektu";
    case "linie": return "kreśli linie na boisku"; case "stroje": return "pierze stroje i dba o sprzęt"; case "bufet": return "prowadzi klubowy bufet";
    case "spiker": return "spiker meczowy"; case "kronikarz": return K ? "kronikarka klubu" : "kronikarz klubu";
    case "dzialacz": return K ? "działaczka" : "działacz";
    case "wolontariusz": return K ? "wolontariuszka" : "wolontariusz";
    case "trenerMlodziezy": return sz === "gminny" || sz === "regionalny" ? (K ? "trenerka orlików" : "trener orlików i żaków") : "trener grupy młodzieżowej";
  }
}

const GRUPA: Record<RolaZycia, GrupaOsob> = {
  prezes: "zarzad", wiceprezes: "zarzad", skarbnik: "zarzad", sekretarz: "zarzad", czlonekZarzadu: "zarzad", wlasciciel: "zarzad", radaNadzorcza: "zarzad",
  dyrektorSportowy: "zarzad", rzecznik: "obsluga", dyrektorAkademii: "sztab", bezpieczenstwo: "obsluga", ksiegowa: "obsluga",
  trener: "sztab", asystent: "sztab", bramkarzy: "sztab", fizjo: "sztab", kondycja: "sztab", analityk: "sztab", skaut: "sztab", lekarz: "sztab", masazysta: "sztab",
  kierownik: "obsluga", gospodarz: "obsluga", linie: "obsluga", stroje: "obsluga", bufet: "obsluga", spiker: "obsluga", kronikarz: "dzialacze", kitman: "obsluga",
  dzialacz: "dzialacze", wolontariusz: "wolontariusze", trenerMlodziezy: "sztab",
};

/** Skład klubu wg szczebla: ile osób w danej roli wygenerować (poza osobami z innych modułów). */
function skladSzczebla(sz: SzczebelZycia, wl: string, los: Los): Partial<Record<RolaZycia, number>> {
  switch (sz) {
    case "elita": return { wiceprezes: 1, czlonekZarzadu: 1, dyrektorSportowy: 1, rzecznik: 1, dyrektorAkademii: 1, bezpieczenstwo: 1, sekretarz: 1, skarbnik: 1, radaNadzorcza: wl === "spolka" || wl === "inwestor" || wl === "samorzad" ? 1 : 0, wolontariusz: los.int(4, 6), trenerMlodziezy: 2 };
    case "centralny": return { wiceprezes: 1, skarbnik: 1, sekretarz: 1, dyrektorSportowy: los.szansa(0.6) ? 1 : 0, rzecznik: 1, dyrektorAkademii: 1, bezpieczenstwo: 1, dzialacz: los.int(1, 2), wolontariusz: los.int(3, 5), trenerMlodziezy: 2 };
    case "trzecia": return { wiceprezes: 1, skarbnik: 1, sekretarz: 1, czlonekZarzadu: 1, rzecznik: 1, dyrektorAkademii: 1, dzialacz: los.int(2, 3), wolontariusz: los.int(3, 5), trenerMlodziezy: 2 };
    case "regionalny": return { wiceprezes: 1, skarbnik: 1, sekretarz: 1, czlonekZarzadu: los.int(1, 2), rzecznik: los.szansa(0.5) ? 1 : 0, dzialacz: los.int(2, 4), wolontariusz: los.int(3, 6), trenerMlodziezy: los.int(1, 2) };
    case "gminny": return { wiceprezes: 1, skarbnik: 1, sekretarz: los.szansa(0.7) ? 1 : 0, czlonekZarzadu: los.int(1, 2), dzialacz: los.int(2, 3), wolontariusz: los.int(2, 4), trenerMlodziezy: los.int(0, 1) };
  }
}
const KOBIETY: Partial<Record<RolaZycia, number>> = { fizjo: 0.35, lekarz: 0.4, analityk: 0.15,  skarbnik: 0.45, sekretarz: 0.5, czlonekZarzadu: 0.25, rzecznik: 0.45, dzialacz: 0.2, wolontariusz: 0.35, trenerMlodziezy: 0.15, dyrektorAkademii: 0.15, wiceprezes: 0.15, radaNadzorcza: 0.2, ksiegowa: 1 };
const WIEK: Partial<Record<RolaZycia, [number, number]>> = { asystent: [29, 58], bramkarzy: [32, 60], fizjo: [25, 50], kondycja: [27, 50], analityk: [24, 42], skaut: [30, 66],  wiceprezes: [38, 66], skarbnik: [34, 68], sekretarz: [28, 64], czlonekZarzadu: [30, 70], radaNadzorcza: [45, 70], dyrektorSportowy: [36, 58], rzecznik: [24, 42], dyrektorAkademii: [32, 60], bezpieczenstwo: [38, 62], dzialacz: [40, 78], wolontariusz: [16, 70], trenerMlodziezy: [22, 55] };

/** Zawody „społeczników” (niższe ligi): kim są na co dzień. */
const ZAWODY_SPOLECZNIKOW = ["sołtys", "radny gminy", "emerytowany nauczyciel", "właściciel sklepu spożywczego", "pracownik urzędu gminy", "kierowca w PKS-ie", "strażak OSP", "pracownik gminnego ośrodka kultury", "księgowa w spółdzielni", "rolnik", "przedsiębiorca budowlany", "emeryt kolejarz", "nauczycielka w podstawówce", "listonosz", "mechanik", "elektryk", "pracownik zakładu komunalnego", "sprzedawca w hurtowni", "uczeń technikum", "studentka zaocznie"];

/** Zawody kobiet (społeczniczki w małych klubach). */
const ZAWODY_K = ["emerytka", "nauczycielka w podstawówce", "księgowa w spółdzielni", "sprzedawczyni", "pielęgniarka", "fryzjerka", "rolniczka", "listonoszka", "kucharka w szkolnej stołówce", "pracownica urzędu gminy", "krawcowa", "kasjerka w markecie", "piekarka", "sołtyska", "bibliotekarka"];
/** Kluczowe słowa „konika” i „słabostki” wg roli (z DNA wybierany jeden). */
const KONIK: Partial<Record<RolaZycia | "inna", string[]>> = {
  prezes: ["nowa trybuna, o której mówi od lat", "dobre relacje z gminą", "awans „za jego kadencji”", "porządek w papierach licencyjnych", "pozyskanie sponsora z prawdziwego zdarzenia"],
  skarbnik: ["faktury — każdą sprawdza dwa razy", "rozliczenie dotacji co do grosza", "rachunki za prąd z oświetlenia", "zaległe składki członkowskie"],
  gospodarz: ["murawa — „trawa to żywy organizm”", "stara kosiarka, której nikt poza nim nie umie odpalić", "klucze do szatni", "odwodnienie przy narożniku boiska"],
  kierownik: ["teczka z kartami zawodników", "protokół meczowy wypełniony bez skreśleń", "terminy badań lekarskich", "lista do autokaru"],
  stroje: ["białe skarpety, które mają zostać białe", "komplet getrów do pary", "pranie w 40 stopniach — nigdy w 60"],
  rzecznik: ["zdjęcia z meczu wrzucone przed końcem doliczonego czasu", "kibice w sieci", "wywiady pomeczowe"],
  dzialacz: ["historia klubu sprzed lat", "wyjazdy na mecze w regionie", "turniej o puchar wójta", "zbiórki na sprzęt"],
  wolontariusz: ["fanpage klubu", "obsługa kasy biletowej", "nagrywanie meczów z rusztowania", "pomoc przy dzieciach"],
  lekarz: ["badania okresowe na czas", "rozgrzewka przed meczem", "„zimny okład i do domu”"],
  inna: ["klub jako drugi dom", "porządek na obiekcie", "dobre imię klubu w okolicy", "młodzież z okolicy"],
};
const SLABOSTKI = ["spóźnia się na zebrania", "obraża się na krytykę", "zawsze „wie lepiej”", "nie odbiera telefonu w weekend", "wszystko obiecuje, mało dowozi", "plotkuje", "przesadnie ostrożny z wydatkami", "rzuca słowa na wiatr przy grillu", "unika trudnych rozmów", "zapomina o terminach", "wtrąca się w skład", "narzeka na wszystko i wszystkich"];

/** Rola osoby w kategoriach osobowości z rozmów (spójne osie). */
const ROLA_ROZMOWCY: Partial<Record<RolaZycia, RolaRozmowcy>> = {
  prezes: "prezes", wiceprezes: "prezes", wlasciciel: "prezes", radaNadzorcza: "prezes", czlonekZarzadu: "prezes",
  skarbnik: "analityk", sekretarz: "analityk", ksiegowa: "analityk", rzecznik: "dziennikarz", lekarz: "lekarz", analityk: "analityk",
  asystent: "asystent", bramkarzy: "bramkarzy", fizjo: "fizjo", kondycja: "kondycja", skaut: "skaut",
};

/** Charakter z DNA (osie spójne z osobowością w rozmowach + własne osie życia klubu). */
export function charakterZycia(s: StanGry, rola: RolaZycia, dna: number, wiek: number, poziom: number): CharakterZycia {
  const os = osobowoscOsoby(s, ROLA_ROZMOWCY[rola] ?? "kierownik", dna, { wiek, poziom });
  const r = losDna((dna ^ 0x5bd1e995) >>> 0);
  const g = () => (r() + r() + r()) / 3;
  const ch: CharakterZycia = {
    temperament: os.temperament, ambicja: os.ambicja, lojalnosc: os.lojalnosc, humor: os.humor, gadatliwosc: os.gadatliwosc,
    skrupulatnosc: os.profesjonalizm, ugodowosc: cl(1 - os.ego * 0.55 - os.temperament * 0.35 + g() * 0.45 - 0.1),
    oszczednosc: cl(g() + (rola === "skarbnik" || rola === "ksiegowa" ? 0.25 : rola === "prezes" ? -0.05 : 0)),
    cechy: [], konik: "", slabostka: "",
  };
  const c: [number, string][] = [];
  if (ch.temperament > 0.66) c.push([ch.temperament, rola === "prezes" ? "porywczy — potrafi uderzyć pięścią w stół" : "porywczy, ale szybko mu przechodzi"]);
  if (ch.temperament < 0.3) c.push([1 - ch.temperament, "spokojny, nic go nie wyprowadza z równowagi"]);
  if (ch.skrupulatnosc > 0.66) c.push([ch.skrupulatnosc, "skrupulatny — wszystko na piśmie"]);
  if (ch.skrupulatnosc < 0.3) c.push([1 - ch.skrupulatnosc, "wszystko załatwia „na gębę”"]);
  if (ch.lojalnosc > 0.7) c.push([ch.lojalnosc, "oddany klubowi bez reszty"]);
  if (ch.humor > 0.68) c.push([ch.humor, "dusza towarzystwa"]);
  if (ch.gadatliwosc > 0.7) c.push([ch.gadatliwosc, "gaduła — wszystko wie pierwszy"]);
  if (ch.gadatliwosc < 0.28) c.push([1 - ch.gadatliwosc, "małomówny"]);
  if (ch.ambicja > 0.7) c.push([ch.ambicja, "ma wielkie plany"]);
  if (ch.ugodowosc > 0.7) c.push([ch.ugodowosc, "ugodowy, gasi spory"]);
  if (ch.ugodowosc < 0.3) c.push([1 - ch.ugodowosc, "uparty jak osioł"]);
  if (ch.oszczednosc > 0.72) c.push([ch.oszczednosc, "liczy każdą złotówkę"]);
  if (ch.oszczednosc < 0.25) c.push([1 - ch.oszczednosc, "lekką ręką wydaje klubowe pieniądze"]);
  c.sort((a, b) => b[0] - a[0]);
  ch.cechy = c.slice(0, 3).map((x) => x[1]);
  if (!ch.cechy.length) ch.cechy = [r() < 0.5 ? "solidny, bez fajerwerków" : "rzetelny, robi swoje"];
  const pula = KONIK[rola] ?? KONIK[GRUPA[rola] === "dzialacze" ? "dzialacz" : "inna"]!;
  ch.konik = pula[Math.floor(r() * pula.length)];
  ch.slabostka = SLABOSTKI[Math.floor(r() * SLABOSTKI.length)];
  return ch;
}
const zenskie = (t: string) => t.replace(/porywczy/g, "porywcza").replace(/spokojny/g, "spokojna").replace(/skrupulatny/g, "skrupulatna").replace(/oddany/g, "oddana")
  .replace(/małomówny/g, "małomówna").replace(/ugodowy/g, "ugodowa").replace(/uparty jak osioł/g, "uparta jak osioł").replace(/solidny/g, "solidna").replace(/rzetelny/g, "rzetelna")
  .replace(/mu przechodzi/g, "jej przechodzi").replace(/nic go nie/g, "nic jej nie");

/** Zdrobnienie „boiskowe” (pan Heniu, pani Basia). */
function potocznieOsoby(o: { imie: string; nazwisko: string; plec: "M" | "K" }, rola: RolaZycia, los: Los, sz: SzczebelZycia): string {
  const zdr = ZDROBNIENIA[o.imie];
  const forma = sz === "elita" || sz === "centralny" ? `${o.plec === "K" ? "pani" : "pan"} ${o.nazwisko}` : `${o.plec === "K" ? "pani" : "pan"} ${zdr ? los.z(zdr) : o.imie}`;
  if (rola === "prezes" || rola === "wiceprezes") return `${rola === "prezes" ? "prezes" : "wiceprezes"} ${o.nazwisko}`;
  if (rola === "skarbnik" && sz !== "elita") return `${forma} ${o.plec === "K" ? "skarbniczka" : "skarbnik"}`;
  return forma;
}

function osobaZRozmow(s: StanGry, k: Klub, rola: "prezes" | "kierownik" | "lekarz", sz: SzczebelZycia, wl: string): OsobaKlubu {
  const szansaK = rola === "prezes" ? 0.12 : rola === "kierownik" ? 0.1 : 0.45;
  const o = rola === "prezes" ? prezesZKlucza(s, k.id) : osobaZKlucza(`${rola}:${k.id}`, szansaK); // identycznie jak rozmowcaPrezes / rozmowcaKierownik / rozmowcaLekarz (prezes: prawdziwy w nowych grach)
  const wiek = rola === "prezes" ? Math.max(o.wiek, 42) : o.wiek;
  const los = new Los("zycie-pot", k.id, rola);
  return {
    id: `${rola}:${k.id}`, imie: o.imie, nazwisko: o.nazwisko, plec: o.plec, wiek, rola, grupa: GRUPA[rola], funkcja: funkcjaRoli(rola, sz, wl, o.plec),
    dna: o.dna, od: s.sezon - new Los("zycie-od", k.id, rola).int(1, rola === "kierownik" ? 22 : 12),
    zawod: sz === "gminny" || sz === "regionalny" ? (rola === "prezes" ? new Los("zycie-zaw", k.id, rola).z(o.plec === "K" ? ["przedsiębiorczyni", "właścicielka sklepu", "dyrektorka szkoły", "radna powiatu", "właścicielka biura rachunkowego"] : ["przedsiębiorca", "właściciel firmy transportowej", "właściciel hurtowni", "rolnik z dużym gospodarstwem", "emerytowany dyrektor szkoły", "radny powiatu", "właściciel tartaku", "przedsiębiorca budowlany", "właściciel stacji paliw"]) : rola === "kierownik" ? new Los("zycie-zaw", k.id, rola).z(["kierowca", "emeryt", "magazynier", "pracownik urzędu gminy", "konserwator w szkole"]) : undefined) : undefined,
    potocznie: potocznieOsoby(o, rola, los, sz), charakter: dopasujPlec(charakterZycia(s, rola, o.dna, wiek, k.poziom), o.plec), zrodlo: "rozmowy",
  };
}
const dopasujPlec = (c: CharakterZycia, plec: "M" | "K"): CharakterZycia => (plec === "K" ? { ...c, cechy: c.cechy.map(zenskie) } : c);

const KOD_POSTACI: Record<string, RolaZycia | undefined> = { gospodarz: "gospodarz", linie: "linie", bufet: "bufet", stroje: "stroje", spiker: "spiker", kronikarz: "kronikarz", masazysta: "masazysta", kitman: "kitman" };

// ——— pamięć podręczna (per stan gry) ———
const _cache = new WeakMap<object, Map<string, OsobaKlubu[]>>();

/** Wszyscy ludzie klubu (deterministycznie; dla klubu gracza uwzględnia zmiany po wyborach zarządu). */
export function osobyKlubu(s: StanGry, klubId: string, st?: StanZyciaKlubu | null): OsobaKlubu[] {
  const k = s.kluby[klubId]; if (!k) return [];
  const moj = klubId === s.mojKlub;
  const zm = moj && st?.klubId === klubId ? st.zarzad ?? {} : {};
  const sztabKlucz = moj ? Object.values(k.sztab ?? {}).map((p) => p?.id ?? p?.nazwisko).join(",") : "";
  const klucz = `${klubId}|${k.poziom}|${s.sezon}|${k.wlasciciel ?? ""}|${JSON.stringify(zm)}|${sztabKlucz}|${moj ? s.trener : `${k.trenerImie}${k.trenerNazwisko}`}`;
  let mapa = _cache.get(s); if (!mapa) { mapa = new Map(); _cache.set(s, mapa); }
  let wynik = mapa.get(klucz);
  if (!wynik) { wynik = zbuduj(s, k, zm); if (mapa.size > 64) mapa.clear(); mapa.set(klucz, wynik); }
  if (moj && s.personel?.klubId === klubId) wynik = zPersonelem(s, k, wynik); // generatorSztabu: zatrudnieni/zwolnieni przez gracza (kierownik, lekarz, kitman…)
  // DNA poprawione przez strażnika unikalności (zapewnijDna — kolizja z inną osobą) ma pierwszeństwo
  if (moj && st?.osoby?.length) {
    const dnaZ = new Map(st.osoby.map((o) => [o.id, o.dna]));
    if (wynik.some((o) => dnaZ.has(o.id) && dnaZ.get(o.id) !== o.dna)) wynik = wynik.map((o) => (dnaZ.has(o.id) && dnaZ.get(o.id) !== o.dna ? { ...o, dna: dnaZ.get(o.id)! } : o));
  }
  return zLudzmiSwiata(s, k, wynik);
}

/** Łatka 1.6.7 — prezes, działacze i spiker to trwali ludzie świata (engine/ludzieSwiata): ta sama osoba co sezon, wiek +1 co sezon,
 *  po odejściu — następca. Bez wpisu w rejestrze (klub spoza ligi gracza) — osoby z generatora jak dotąd. */
function zLudzmiSwiata(s: StanGry, k: Klub, wynik: OsobaKlubu[]): OsobaKlubu[] {
  if ((s as { ludzieSwiata?: { zakresy?: Record<string, number> } }).ludzieSwiata?.zakresy?.[`k:${k.id}`] == null) return wynik;
  const sz = szczebelZycia(k.poziom), wl = wlascicielKlubu(k);
  let dz = 0, zmiana = false;
  const out = wynik.map((o) => {
    const f: FunkcjaSwiata | null = o.rola === "prezes" ? "prezes" : o.rola === "spiker" ? "spiker" : o.rola === "dzialacz" ? "dzialacz" : null;
    if (!f) return o;
    const p = osobaSwiata(s, k.id, f, f === "dzialacz" ? dz++ : 0);
    if (!p || (p.dna === o.dna && p.wiek === o.wiek && p.imie === o.imie && p.nazwisko === o.nazwisko)) return o;
    zmiana = true;
    const id = p.klucz === o.id ? o.id : p.id;
    return { ...o, id, imie: p.imie, nazwisko: p.nazwisko, plec: p.plec, wiek: p.wiek, dna: p.dna, od: p.od, funkcja: funkcjaRoli(o.rola, sz, wl, p.plec),
      potocznie: o.rola === "prezes" ? `prezes ${p.nazwisko}` : `${p.plec === "K" ? "pani" : "pan"} ${p.nazwisko}`, charakter: dopasujPlec(charakterZycia(s, o.rola, p.dna, p.wiek, k.poziom), p.plec) };
  });
  return zmiana ? out : wynik;
}
// rejestr ludzi świata przejmuje tożsamości z życia klubu (ciągłość starych zapisów): działacze i spiker
ustawHakOsobKlubu((s, klubId) => osobyKlubu(s, klubId));

function zbuduj(s: StanGry, k: Klub, zm: Record<string, string>): OsobaKlubu[] {
  uzyteNazwiska = new Set();
  try { return zbudujWlasciwie(s, k, zm); } finally { uzyteNazwiska = null; budowane = null; }
}
function zbudujWlasciwie(s: StanGry, k: Klub, zm: Record<string, string>): OsobaKlubu[] {
  const sz = szczebelZycia(k.poziom);
  const wl = wlascicielKlubu(k);
  const out: OsobaKlubu[] = []; budowane = out;
  const f = faktyKlubu(s, k);
  // 1) prezes, kierownik, lekarz — z rozmów (ta sama twarz i charakter co w Rozmowach)
  out.push(osobaZRozmow(s, k, "prezes", sz, wl));
  // 2) właściciel-inwestor (generator finansów)
  if (wl === "inwestor") {
    const w = osobaWlasciciela(k, s); const los = new Los("zycie-wl", k.id);
    const wiek = los.int(44, 68);
    out.push({ id: w.id, imie: w.imie, nazwisko: w.nazwisko, plec: "M", wiek, rola: "wlasciciel", grupa: "zarzad", funkcja: funkcjaRoli("wlasciciel", sz, wl, "M"), dna: w.dna, potocznie: `właściciel ${w.nazwisko}`, charakter: charakterZycia(s, "wlasciciel", w.dna, wiek, k.poziom), zrodlo: "finanse", od: s.sezon - los.int(1, 9) });
  }
  // 3) trener pierwszej drużyny
  if (k.id === s.mojKlub) {
    const [imie, ...n] = (s.trener || "Trener").split(" ");
    out.push({ id: "gracz", imie, nazwisko: n.join(" ") || imie, plec: "M", wiek: 40, rola: "trener", grupa: "sztab", funkcja: "pierwszy trener (Ty)", dna: s.trenerDna ?? haszDna("gracz"), potocznie: "trener", charakter: charakterZycia(s, "trener", s.trenerDna ?? 1, 40, k.poziom), zrodlo: "gracz" });
  } else if (k.trenerNazwisko) {
    const id = k.trenerId ?? `${k.trenerImie ?? ""} ${k.trenerNazwisko}`.trim();
    const dna = k.trenerDna ?? haszDna(`trener:${id}`);
    out.push({ id: `trener:${id}`, imie: k.trenerImie ?? "", nazwisko: k.trenerNazwisko, plec: "M", wiek: k.trenerWiek ?? 45, rola: "trener", grupa: "sztab", funkcja: "pierwszy trener", dna, od: k.trenerOd, potocznie: `trener ${k.trenerNazwisko}`, charakter: charakterZycia(s, "trener", dna, k.trenerWiek ?? 45, k.poziom), zrodlo: "trener" });
  }
  // 4) sztab
  if (k.id === s.mojKlub && k.sztab) {
    for (const [rola, p] of Object.entries(k.sztab) as [RolaSztabu, Pracownik | undefined][]) {
      if (!p) continue;
      const dna = p.dna ?? dnaOsoby("sztab", p.id ?? `${p.imie} ${p.nazwisko}`);
      const plec = /a$/.test(p.imie) && !/^(Kuba|Barnaba|Kosma)$/.test(p.imie) ? "K" : "M";
      out.push({ id: `p:${p.id ?? `${p.imie}|${p.nazwisko}`}`, imie: p.imie, nazwisko: p.nazwisko, plec, wiek: p.wiek ?? 45, rola, grupa: "sztab", funkcja: funkcjaRoli(rola, sz, wl, plec), dna, potocznie: `${plec === "K" ? "pani" : "pan"} ${p.nazwisko}`, charakter: dopasujPlec(charakterZycia(s, rola, dna, p.wiek ?? 45, k.poziom), plec), zrodlo: "sztab" });
    }
  } else if (k.id !== s.mojKlub) {
    for (const rola of roleDlaPoziomu(k.poziom)) out.push(nowa(s, k, rola, 0, sz, wl, f.woj, zm));
  }
  out.push(osobaZRozmow(s, k, "kierownik", sz, wl));
  if (sz !== "gminny" || new Los("zycie-lek", k.id).szansa(0.5)) out.push(osobaZRozmow(s, k, "lekarz", sz, wl));
  // 5) ludzie klubu z kroniki (gospodarz, pan od linii, bufet, stroje, spiker…)
  try {
    for (const p of postacieKlubu(s, k, f)) {
      const rola = KOD_POSTACI[p.rola.kod]; if (!rola) continue;
      const wiek = Math.max(18, s.sezon - p.osoba.rokUr);
      out.push({
        id: p.osoba.id, imie: p.osoba.imie, nazwisko: p.osoba.nazwisko, plec: p.osoba.plec, wiek, rola, grupa: GRUPA[rola], funkcja: funkcjaRoli(rola, sz, wl, p.osoba.plec),
        dna: p.osoba.dna, od: p.od, potocznie: sz === "elita" || sz === "centralny" ? `${p.osoba.plec === "K" ? "pani" : "pan"} ${p.osoba.nazwisko}` : potocznieSwiata(p.osoba), charakter: dopasujPlec(charakterZycia(s, rola, p.osoba.dna, wiek, k.poziom), p.osoba.plec), zrodlo: "kronika",
        zawod: sz === "gminny" || sz === "regionalny" ? new Los("zycie-zaw", p.osoba.id).z(p.osoba.plec === "K" ? ZAWODY_K : [...(ZAWODY_REGION[f.woj ?? ""] ?? []), ...ZAWODY, "emeryt"]) : undefined,
      });
    }
  } catch { /* kronika niedostępna (np. bardzo stary zapis) — gospodarz z generatora poniżej */ }
  if (!out.some((o) => o.rola === "gospodarz")) out.push(nowa(s, k, "gospodarz", 0, sz, wl, f.woj, zm));
  // 6) zarząd, media, akademia, działacze, wolontariusze — z regionalnych pul
  const ls = new Los("zycie-sklad", k.id, sz);
  for (const [rola, ile] of Object.entries(skladSzczebla(sz, wl, ls)) as [RolaZycia, number][])
    for (let i = 0; i < (ile ?? 0); i++) out.push(nowa(s, k, rola, i, sz, wl, f.woj, zm));
  return out;
}

let uzyteNazwiska: Set<string> | null = null;
/** Osoby już zbudowane w tym samym zbuduj() (prezes, kierownik, lekarz z rozmów, ludzie z kroniki…) — nowa() omija ich imiona. */
let budowane: OsobaKlubu[] | null = null;
const rdzenNazw = (n: string) => n.replace(/ska$/, "ski").replace(/cka$/, "cki").replace(/dzka$/, "dzki").replace(/na$/, "ny");
/** Wiek osoby życia klubu z generatora (pierwsze losowanie nowa() z trwałego klucza) — sesja 7: powrót gracza do dawnego klubu. */
export function wiekZyciaZGeneratora(id: string, rola: string): number { const [a, b] = WIEK[rola as RolaZycia] ?? [35, 68]; return new Los("zycie", id).int(a, b); }
function nowa(s: StanGry, k: Klub, rola: RolaZycia, i: number, sz: SzczebelZycia, wl: string, woj: string | undefined, zm: Record<string, string>): OsobaKlubu {
  const id = zm[`${rola}:${i}`] ?? `${k.id}:zycie:${rola}:${i}`;
  const los = new Los("zycie", id);
  const [a, b] = WIEK[rola] ?? [35, 68];
  const zycSt = (s as { zycieKlubu?: StanZyciaKlubu }).zycieKlubu; // sesja 7: osoba wróciła z archiwum dawnego klubu — o lata nieobecności starsza
  const starszy = k.id === s.mojKlub && zycSt?.klubId === k.id ? zycSt.osoby?.find((x) => x.id === id)?.starszy ?? 0 : 0;
  const wiek = los.int(a, b) + starszy;
  const plec = los.szansa(KOBIETY[rola] ?? 0.08) ? "K" : "M";
  let o = nowaOsoba(los, id, { rokUr: s.sezon - wiek, plec, woj, miasto: k.miasto });
  for (let p = 0; p < 4 && uzyteNazwiska?.has(rdzenNazw(o.nazwisko)); p++) o = nowaOsoba(los, `${id}#${p}`, { rokUr: s.sezon - wiek, plec, woj, miasto: k.miasto });
  // sesja 7 (decyzja 23.12 wieczór): imię i nazwisko jedyne w świecie gry — omija osoby już obecne w indeksie świata (sama siebie
  // poznaje po DNA z trwałego klucza; generowana co sezon na nowo daje to samo, bo zajęte przez nią imię jest jej)
  if (k.id === s.mojKlub) { const ja = `d:${haszDna(`swiat:${id}`) >>> 0}`, ind = indeksImion(s); // tylko klub gracza: tam życie klubu jest zapisane i widoczne; inne kluby — czysta funkcja klucza (ludzie świata przejmują je przez rejestr)
    // sesja 7 (24.12, ciągłość): osoba już zapisana w życiu klubu (s.zycieKlubu.osoby, ten sam id) zachowuje imię, o ile indeks
    // świata nie przypisuje go nikomu innemu — bez tego łańcuch omijania zależał od bieżącego indeksu i po zmianie świata ta sama
    // osoba (to samo DNA) dostawała inne imię (zapis 2.1.19, kariera zawodnika: wolontariusz w 48. dniu sezonu)
    // sesja 7 (24.12, audyt): nowa osoba omija też imiona osób zbudowanych wcześniej w tym samym zbuduj() (rozmowy, kronika) —
    // indeks świata zna je dopiero, gdy życie klubu jest zapisane w stanie (pierwsze zbudowanie po przejęciu klubu / starcie)
    const zyc = (s as { zycieKlubu?: StanZyciaKlubu }).zycieKlubu, byl = zyc?.klubId === k.id ? zyc.osoby?.find((x) => x.id === id) : undefined;
    const kBył = byl ? ind.get(`${byl.imie} ${byl.nazwisko}`) : undefined;
    if (byl && byl.imie && byl.nazwisko && (kBył === undefined || kBył === ja || kBył === `d:${byl.dna >>> 0}`)) o = { ...o, imie: byl.imie, nazwisko: byl.nazwisko };
    else { for (let p = 0; p < 16; p++) { const kto = ind.get(`${o.imie} ${o.nazwisko}`), wKlubie = budowane?.some((x) => x.id !== id && x.imie === o.imie && x.nazwisko === o.nazwisko); if ((kto === undefined || kto === ja) && !wKlubie) break; o = nowaOsoba(new Los("zycie-wolne", id, p), `${id}#w${p}`, { rokUr: s.sezon - wiek, plec, woj, miasto: k.miasto }); }
      // sesja 7 (audyt 10 sezonów): ostatni wariant pętli nie był sprawdzany — przy wąskiej puli regionu (imiona pokolenia ×
      // nazwiska regionalne) i tysiącach osób świata zostawał zajęty (członek zarządu „Rafał Borkowski” = trener AI); wtedy wolne
      // imię z pul świata (ta sama funkcja co ludzie świata i sędziowie)
      { const kto = ind.get(`${o.imie} ${o.nazwisko}`); if (kto !== undefined && kto !== ja) { const w = wolneImieWSwiecie(s, id, { imie: o.imie, nazwisko: o.nazwisko, plec }); if (w) o = { ...o, ...w }; } } } }
  uzyteNazwiska?.add(rdzenNazw(o.nazwisko));
  o = { ...o, dna: haszDna(`swiat:${id}`) }; // DNA zawsze z trwałego klucza osoby
  const gm = sz === "gminny" || sz === "regionalny" || sz === "trzecia";
  let zawod: string | undefined;
  if (gm && rola !== "ksiegowa") {
    const pula = plec === "K" ? [...ZAWODY_K, "radna gminy", "studentka zaocznie"] : [...ZAWODY_SPOLECZNIKOW, ...(ZAWODY_REGION[woj ?? ""] ?? []), ...ZAWODY].filter((z) => !/nauczycielka|studentka|księgowa/.test(z));
    zawod = wiek < 20 ? (plec === "K" ? "uczennica liceum" : "uczeń technikum") : wiek >= 67 ? (plec === "K" ? "emerytka" : "emeryt") : los.z(pula);
  }
  return {
    id, imie: o.imie, nazwisko: o.nazwisko, plec, wiek, rola, grupa: GRUPA[rola], funkcja: funkcjaRoli(rola, sz, wl, plec), dna: o.dna,
    od: Math.max(s.sezon - los.int(0, Math.max(1, Math.min(30, wiek - 16))), s.sezon - 40), zawod, potocznie: potocznieOsoby(o, rola, los, sz),
    charakter: dopasujPlec(charakterZycia(s, rola, o.dna, wiek, k.poziom), plec), zrodlo: "zycie",
  };
}

/** Pomocnicze: osoba po roli (pierwsza). */
export const wRoli = (osoby: OsobaKlubu[], rola: RolaZycia) => osoby.find((o) => o.rola === rola);
export const pelneImie = (o: Pick<OsobaKlubu, "imie" | "nazwisko">) => `${o.imie} ${o.nazwisko}`.trim();

// ——— hak generatorSztabu: personel klubu gracza (s.personel) jest źródłem prawdy dla ról organizacyjnych i medycznych ———
export const Z_PERSONELU: Record<string, RolaZycia> = { kierownik: "kierownik", lekarz: "lekarz", masazysta: "masazysta", kitman: "kitman", greenkeeper: "gospodarz", rzecznik: "rzecznik", koordynatorAkademii: "dyrektorAkademii", bezpieczenstwo: "bezpieczenstwo", dyrektorSportowy: "dyrektorSportowy" };
function zPersonelem(s: StanGry, k: Klub, wynik: OsobaKlubu[]): OsobaKlubu[] {
  const os = s.personel?.osoby ?? [];
  const role = new Set(Object.values(Z_PERSONELU));
  const sz = szczebelZycia(k.poziom), wl = wlascicielKlubu(k);
  const pam = s.personel?.pamiec ?? {};
  const z = (o: OsobaKlubu) => !role.has(o.rola) || os.some((p) => p.id === o.id) || (!os.some((p) => Z_PERSONELU[p.rola] === o.rola) && !pam[`out:${o.id}`]);
  const out = wynik.filter(z);
  for (const p of os) {
    const rola = Z_PERSONELU[p.rola]; if (!rola || out.some((o) => o.id === p.id)) continue;
    out.push({ id: p.id, imie: p.imie, nazwisko: p.nazwisko, plec: p.plec, wiek: p.wiek, rola, grupa: GRUPA[rola], funkcja: funkcjaRoli(rola, sz, wl, p.plec), dna: p.dna, od: p.od, potocznie: `${p.plec === "K" ? "pani" : "pan"} ${p.nazwisko}`, charakter: dopasujPlec(charakterZycia(s, rola, p.dna, p.wiek, k.poziom), p.plec), zrodlo: "sztab" });
  }
  return out.length === wynik.length && out.every((o, i) => o === wynik[i]) ? wynik : out;
}
