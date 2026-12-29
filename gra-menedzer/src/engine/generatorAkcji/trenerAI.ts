// Trenerzy AI z charakterem. Każdy szkoleniowiec rywala to unikalna osoba z trwałym id i DNA (engine/dna.ts, rola „trener”):
// z DNA wynika wygląd (3D), a tutaj — charakter i styl taktyczny. Kontekst klubu (szczebel, renoma, licencja, wiek,
// narodowość) przesuwa skłonności, ale ten sam człowiek w innym klubie pozostaje sobą (DNA idzie za osobą, nie za klubem).
import { przyNowejGrze } from "../resetModulow";
import { dnaOsoby, losDna } from "../dna";
import type { Klub, Nastawienie, StanGry } from "../types";
import { Los } from "./los";
import { formyNazwiska, type Formy } from "./osoby";
import { profilSzczebla } from "./profil";
import { dopKlubu } from "../odmiana";

export type StylTrenera = "posiadanie" | "kontra" | "dlugie" | "skrzydla" | "pressing" | "bezposredni";
export type Temperament = "spokojny" | "nerwowy" | "pragmatyk" | "hazardzista" | "uparty" | "analityk";
/** Styl rozegrania akcji w silniku meczu na żywo (te same wartości co Taktyka.stylAtaku). */
export type StylAkcji = "posiadanie" | "skrzydla" | "dlugie" | "kontra" | "normalny";

export interface CharakterTrenera {
  klubId: string; id: string; dna: number;
  nazwisko: Formy;
  styl: StylTrenera; styl2: StylTrenera;
  /** 0 = asekurant, 1 = hazardzista */
  ryzyko: number;
  temperament: Temperament;
  /** 0 = trzyma się planu, 1 = reaguje na każdy ruch rywala */
  elastycznosc: number;
  /** minuta, od której przegrywając rzuca drużynę do ataku */
  ofensywaOd: number;
  /** minuta, od której prowadząc cofa zespół */
  obronaOd: number;
  /** przesunięcie minut zmian (− = wcześnie, + = późno) */
  zmianyPrzesun: number;
  /** skłonność do zmiany w przerwie (mnożnik) */
  przerwaMn: number;
  /** opis do relacji: „zwolennik gry z kontry, opanowany” */
  opis: string;
  /** krótka cecha temperamentu („opanowany”, „hazardzista”) — do wtrąceń w nawiasie */
  cecha: string;
}

/** Trwałe id trenera klubu (imię + nazwisko [+ kraj]) — DNA idzie za osobą. */
export function idTrenera(k: Pick<Klub, "trenerImie" | "trenerNazwisko" | "trenerKraj">): string | undefined {
  if (!k.trenerNazwisko) return undefined;
  return `${(k.trenerImie ?? "").trim()} ${k.trenerNazwisko.trim()}`.trim() + (k.trenerKraj && k.trenerKraj !== "Polska" ? `|${k.trenerKraj}` : "");
}
/** DNA trenera klubu (gracz: s.trenerDna). Gdy klub zmienił trenera, a zapis nie zdążył go zaktualizować — liczone z id. */
export function dnaTreneraKlubu(s: StanGry, klubId: string): number {
  // Z7 (2.1.26): w karierze zawodnika klub prowadzi trener AI (s.trener = jego imię i nazwisko) — ta sama osoba co w każdym innym
  // klubie, więc DNA z danych klubu. Dotąd s.trenerDna (osoba „trener gracza”, nie zmieniana przy zmianie trenera ani transferze):
  // nowy szkoleniowiec miał twarz i charakter poprzedniego, a ten sam człowiek w innym klubie — inną twarz.
  if (klubId === s.mojKlub && s.trenerDna != null && !s.karieraZawodnika) return s.trenerDna >>> 0;
  return dnaTreneraOsoby(s, klubId);
}
/** DNA osoby trenera klubu (trener AI z danych klubu) — bez skrótu „trener gracza”. */
export function dnaTreneraOsoby(s: StanGry, klubId: string): number {
  const k = s.kluby[klubId]; if (!k) return dnaOsoby("trener", `klub:${klubId}`);
  const id = idTrenera(k);
  if (k.trenerDna != null && k.trenerId === id) return k.trenerDna >>> 0;
  return dnaOsoby("trener", id ?? `klub:${klubId}`);
}
// Trwałe id i DNA trenerów klubów nadaje engine/dna.ts → zapewnijDna (stare zapisy, zmiana trenera).

const OPIS_STYLU: Record<StylTrenera, string[]> = {
  posiadanie: ["zwolennik gry kombinacyjnej", "trener, który każe grać piłką od bramkarza", "wyznawca posiadania piłki"],
  kontra: ["specjalista od gry z kontry", "trener, który lubi oddać rywalowi piłkę i czekać", "mistrz szybkiego przejścia z obrony do ataku"],
  dlugie: ["zwolennik prostej, długiej piłki", "trener od „lagi na napastnika”", "pragmatyk, który gra do wysokiego napastnika"],
  skrzydla: ["trener grający skrzydłami", "zwolennik dośrodkowań i gry bokami", "miłośnik szerokiej gry"],
  pressing: ["trener wysokiego pressingu", "zwolennik agresywnego doskoku", "szkoleniowiec, który każe gryźć trawę od pierwszej minuty"],
  bezposredni: ["zwolennik gry bezpośredniej", "trener szybkiego, pionowego futbolu", "szkoleniowiec od gry do przodu bez zbędnych podań"],
};
const OPIS_TEMP: Record<Temperament, string[]> = {
  spokojny: ["spokojny jak zawsze", "opanowany", "nie traci zimnej krwi"],
  nerwowy: ["gorący temperament", "nerwowy przy linii", "żywo gestykulujący"],
  pragmatyk: ["pragmatyk", "liczy punkty, nie piękno", "chłodny kalkulator"],
  hazardzista: ["lubi zaryzykować", "hazardzista", "gra va banque"],
  uparty: ["uparty w swoich przekonaniach", "nie zmienia planu dla nikogo", "wierny swojej koncepcji"],
  analityk: ["analityk z laptopem na ławce", "czyta mecz jak szachista", "trener-analityk"],
};

const CACHE = new Map<string, CharakterTrenera>();
przyNowejGrze(() => CACHE.clear()); // łatka 1.14: bez pamięci poprzedniej gry

export function charakterTrenera(s: StanGry, klubId: string): CharakterTrenera {
  const k = s.kluby[klubId];
  const dna = dnaTreneraKlubu(s, klubId);
  // łatka 1.14: klucz obejmuje wszystko, z czego liczony jest charakter (renoma, licencja, kraj, wiek, nazwisko) — inaczej wynik
  // zależał od tego, kiedy (i w której grze) policzono go pierwszy raz
  const klucz = `${klubId}|${dna}|${k?.poziom ?? 9}|${Math.round((k?.renoma ?? 0.5) * 1000)}|${k?.trenerLicencja ?? ""}|${k?.trenerKraj ?? ""}|${k?.trenerWiek ?? ""}|${k?.trenerNazwisko ?? ""}`;
  const c = CACHE.get(klucz); if (c) return c;
  const r = losDna(dna);
  const poziom = k?.poziom ?? 6, P = profilSzczebla(poziom);
  const renoma = k?.renoma ?? 0.5;
  const lic = k?.trenerLicencja ?? (poziom <= 2 ? "PRO" : poziom <= 4 ? "A" : poziom <= 6 ? "B" : "C");
  const obcy = !!k?.trenerKraj && k.trenerKraj !== "Polska";
  const wiek = k?.trenerWiek ?? 30 + Math.floor(r() * 35);
  // Osoba (DNA) + realia szczebla: wyżej więcej posiadania i pressingu, niżej długa piłka i prostota.
  const wStylu: Record<StylTrenera, number> = {
    posiadanie: (0.12 + P.technika * 0.7 + (lic === "PRO" ? 0.25 : 0) + (obcy ? 0.2 : 0) + Math.max(0, renoma - 0.5)) * (0.4 + r() * 1.2),
    kontra: (0.55 + (1 - renoma) * 0.4) * (0.4 + r() * 1.2),
    dlugie: (0.1 + P.dlugie * 1.3 + (wiek > 55 ? 0.2 : 0)) * (0.4 + r() * 1.2),
    skrzydla: 0.75 * (0.4 + r() * 1.2),
    pressing: (0.22 + P.pressing * 1.0 + (wiek < 42 ? 0.25 : 0)) * (0.4 + r() * 1.2),
    bezposredni: (0.45 + P.dlugie * 0.4) * (0.4 + r() * 1.2),
  };
  const style = (Object.keys(wStylu) as StylTrenera[]).sort((a, b) => wStylu[b] - wStylu[a]);
  const ryzyko = Math.max(0.05, Math.min(0.95, (r() + r() + r()) / 3 + (wiek < 40 ? 0.06 : wiek > 58 ? -0.06 : 0)));
  const tempW: [Temperament, number][] = [
    ["spokojny", 1 + (wiek > 50 ? 0.4 : 0)], ["nerwowy", 1 + (poziom >= 6 ? 0.3 : 0)], ["pragmatyk", 1.1],
    ["hazardzista", 0.5 + ryzyko], ["uparty", 0.6 + (wiek > 55 ? 0.5 : 0)], ["analityk", 0.4 + (lic === "PRO" ? 0.8 : lic === "A" ? 0.3 : 0) + (wiek < 42 ? 0.3 : 0)],
  ];
  let x = r() * tempW.reduce((a, [, w]) => a + w, 0), temperament: Temperament = "pragmatyk";
  for (const [t, w] of tempW) { x -= w; if (x <= 0) { temperament = t; break; } }
  const elastycznosc = Math.max(0.05, Math.min(0.98, 0.35 + r() * 0.4 + (lic === "PRO" ? 0.12 : lic === "C" ? -0.1 : 0) + (temperament === "analityk" ? 0.2 : temperament === "uparty" ? -0.3 : 0)));
  // minuty reakcji — średnio jak dotychczasowy silnik (65' gonienie, 78' cofnięcie), rozrzut wg charakteru
  const ofensywaOd = Math.round(Math.max(52, Math.min(76, 65 + (0.5 - ryzyko) * 12 + (temperament === "hazardzista" ? -3 : temperament === "uparty" ? 3 : 0))));
  const obronaOd = Math.round(Math.max(70, Math.min(86, 78 + (ryzyko - 0.5) * 10 + (temperament === "pragmatyk" ? -2 : temperament === "hazardzista" ? 2 : 0))));
  const zmianyPrzesun = Math.round((r() - 0.5) * 10 + (temperament === "nerwowy" ? -2 : temperament === "uparty" ? 3 : 0));
  const przerwaMn = Math.max(0.4, Math.min(1.8, 0.7 + r() * 0.6 + (temperament === "nerwowy" ? 0.35 : temperament === "spokojny" ? -0.2 : 0)));
  const nazwisko = formyNazwiska(k?.trenerNazwisko, k?.trenerKraj);
  const cecha = OPIS_TEMP[temperament][Math.floor(r() * 3)];
  const opis = `${OPIS_STYLU[style[0]][Math.floor(r() * 3)]}, ${cecha}`;
  const ch: CharakterTrenera = { klubId, id: idTrenera(k ?? {}) ?? `klub:${klubId}`, dna, nazwisko, styl: style[0], styl2: style[1], ryzyko, temperament, elastycznosc, ofensywaOd, obronaOd, zmianyPrzesun, przerwaMn, opis, cecha };
  if (CACHE.size > 4000) CACHE.clear();
  CACHE.set(klucz, ch);
  return ch;
}

/** Styl rozegrania tej akcji: osobowość trenera × nastawienie × wynik. Zastępuje dawne losowanie z samego nastawienia. */
export function stylAkcjiTrenera(ch: CharakterTrenera, nastawienie: Nastawienie, roznica: number, min: number, L: Los): StylAkcji {
  const mapa = (st: StylTrenera): StylAkcji => st === "pressing" ? (L.szansa(0.5) ? "kontra" : "normalny") : st === "bezposredni" ? (L.szansa(0.5) ? "dlugie" : "kontra") : st;
  const cof = nastawienie === "obronne" || nastawienie === "autobus";
  if (cof) { // cofnięta drużyna gra z kontry albo długą piłką — trener decyduje, którą drogą
    const st = ch.styl === "posiadanie" ? (L.szansa(0.5) ? "kontra" : "posiadanie") : ch.styl === "skrzydla" ? (L.szansa(0.5) ? "kontra" : "skrzydla") : mapa(ch.styl);
    return st === "normalny" ? (L.szansa(0.5) ? "kontra" : "dlugie") : st;
  }
  // goni wynik w końcówce: więcej dośrodkowań i długich piłek
  if (roznica < 0 && min >= ch.ofensywaOd) return L.szansa(0.45) ? "skrzydla" : L.szansa(0.5) ? "dlugie" : mapa(ch.styl);
  const r = L.los();
  if (r < 0.55) return mapa(ch.styl);
  if (r < 0.8) return mapa(ch.styl2);
  return nastawienie === "ofensywne" ? (L.szansa(0.5) ? "posiadanie" : "skrzydla") : "normalny";
}

/** Czy trener w tej minucie każe gonić wynik / bronić wyniku (wg charakteru). */
export const czasGonic = (ch: CharakterTrenera, min: number) => min >= ch.ofensywaOd;
export const czasBronic = (ch: CharakterTrenera, min: number) => min >= ch.obronaOd;
/** Minuty, w których trener patrzy na zmiany (przesunięte wg charakteru). */
export function minutyZmian(ch: CharakterTrenera): number[] {
  return [58, 66, 73, 80, 86].map((m) => Math.max(52, Math.min(88, m + ch.zmianyPrzesun)));
}

// ——— teksty trenera (kompozycyjne) ———
function kto(ch: CharakterTrenera, s: StanGry, L: Los, bezLinii = false): string {
  const k = s.kluby[ch.klubId];
  const n = k?.trenerNazwisko ? ch.nazwisko.M : null;
  return L.wez(n ? [`Trener ${n}`, `${n}`, `Szkoleniowiec ${dopKlubu(k.nazwa)}`, ...(bezLinii ? [] : [`${n} przy linii bocznej`]), `Trener ${n}`] : [`Trener ${dopKlubu(k?.nazwa ?? "rywali")}`, `Ławka ${dopKlubu(k?.nazwa ?? "rywali")}`]);
}
const dopisek = (ch: CharakterTrenera, L: Los, p = 0.35) => (L.szansa(p) && ch.cecha.split(" ").length <= 3 ? ` (${ch.cecha})` : "");

export type RodzajReakcji = "goni" | "broni" | "przerwa" | "zmiana" | "gol_stracony" | "gol_strzelony" | "decyzja" | "upor";
const CZYNNOSC: Record<RodzajReakcji, Record<Temperament | "ogol", string[]>> = {
  goni: {
    ogol: ["każe atakować — rywal otwiera się z tyłu", "macha rękami: wszyscy do przodu", "przesuwa obrońców pod linię środkową"],
    hazardzista: ["rzuca wszystko na jedną kartę — trzech napastników i stoper w ataku", "va banque: boczni obrońcy grają jak skrzydłowi"],
    nerwowy: ["krzyczy do swoich, żeby wreszcie ruszyli", "kopie butelkę z wodą i każe atakować"],
    spokojny: ["spokojnie pokazuje: wyżej, szybciej", "bez nerwów przestawia zespół na grę do przodu"],
    pragmatyk: ["otwiera grę — remis nic mu nie daje", "dokłada ludzi w polu karnym rywala"],
    uparty: ["trzyma się planu, ale każe grać szybciej", "nie zmienia ustawienia, tylko podnosi tempo"],
    analityk: ["przestawia zespół — szuka przewagi na skrzydłach", "zmienia schemat: więcej ludzi w półprzestrzeniach"],
  },
  broni: {
    ogol: ["cofa zespół i gra na czas", "każe zamknąć dostęp do własnego pola karnego", "dokłada defensywnego pomocnika"],
    pragmatyk: ["zamyka mecz — wszyscy za linią piłki", "liczy minuty: piłka jak najdalej od bramki"],
    hazardzista: ["nawet przy prowadzeniu nie chce się bronić — ale linia schodzi niżej", "szuka trzeciego gola, choć zespół sam się cofa"],
    nerwowy: ["co chwilę spogląda na zegarek i pokazuje: niżej!", "przy linii bocznej pokazuje, żeby nie ryzykować"],
    spokojny: ["spokojnie każe kontrolować wynik", "ustawia blok i czeka"],
    uparty: ["nie zmienia stylu, ale tempo wyraźnie spada", "trzyma ustawienie, wymienia tylko zmęczonych"],
    analityk: ["przechodzi na piątkę z tyłu — zamyka strefy", "przesuwa blok niżej i zagęszcza środek"],
  },
  przerwa: {
    ogol: ["nie czeka — zmiana już w przerwie", "po przerwie od razu korekta personalna", "w szatni zapadła decyzja o zmianie"],
    nerwowy: ["po pierwszej połowie nie wytrzymał — zmiana w przerwie", "w szatni było głośno, efekt: zmiana od razu"],
    spokojny: ["spokojna korekta w przerwie", "zmiana w przerwie, bez nerwów"],
    pragmatyk: ["zmiana w przerwie — chce więcej z drugiej linii", "korekta w przerwie, żeby uniknąć drugiej kartki"],
    hazardzista: ["ofensywna zmiana już w przerwie", "w przerwie dokłada napastnika"],
    uparty: ["wbrew zwyczajowi zmiana w przerwie", "jedna wymuszona zmiana w przerwie"],
    analityk: ["po analizie pierwszej połowy — zmiana", "korekta po obejrzeniu wideo w szatni"],
  },
  zmiana: { ogol: ["sięga po ławkę", "dokonuje zmiany", "odświeża skład"], nerwowy: ["szybko sięga po ławkę"], spokojny: ["spokojnie przeprowadza zmianę"], pragmatyk: ["wymienia zmęczonego zawodnika"], hazardzista: ["zmienia na bardziej ofensywnie"], uparty: ["dopiero teraz decyduje się na zmianę"], analityk: ["zmienia zgodnie z planem"] },
  gol_stracony: {
    ogol: ["łapie się za głowę", "rozkłada ręce", "odwraca się plecami do boiska"],
    nerwowy: ["wściekły rzuca notesem o ziemię — sędzia techniczny prosi o spokój", "wyskakuje z ławki i krzyczy na obrońców"],
    spokojny: ["tylko kręci głową i notuje coś w notesie", "bez emocji pokazuje obrońcom, gdzie zawinili"],
    pragmatyk: ["natychmiast woła kapitana i coś mu tłumaczy", "przywołuje asystenta — będą zmiany"],
    hazardzista: ["od razu pokazuje: atakujemy dalej", "bije brawo swoim — mimo wszystko"],
    uparty: ["stoi nieruchomo z rękami w kieszeniach", "nie zmienia wyrazu twarzy"],
    analityk: ["zagląda do tabletu asystenta", "rozmawia z analitykiem na trybunie przez krótkofalówkę"],
  },
  gol_strzelony: {
    ogol: ["zaciska pięść", "przybija piątki z ławką", "cieszy się z asystentami"],
    nerwowy: ["wbiega na boisko, porządkowy ledwie go zatrzymuje", "skacze przy linii jak kibic"],
    spokojny: ["tylko klaszcze dwa razy i wraca na ławkę", "od razu każe się skupić"],
    pragmatyk: ["od razu pokazuje: wracamy, koncentracja", "przypomina obrońcom o ustawieniu"],
    hazardzista: ["krzyczy: jeszcze jeden!", "każe iść za ciosem"],
    uparty: ["kiwa głową, jakby to było zaplanowane", "nawet się nie uśmiecha"],
    analityk: ["notuje coś w tablecie", "przybija piątkę z analitykiem — schemat zadziałał"],
  },
  decyzja: {
    ogol: ["protestuje przy linii", "nie zgadza się z decyzją sędziego", "rozkłada ręce w stronę sędziego technicznego"],
    nerwowy: ["dostaje upomnienie za dyskusje z sędzią", "wybiega z pola technicznego i gestykuluje"],
    spokojny: ["tylko kręci głową", "uspokaja swoich zawodników"],
    pragmatyk: ["każe grać dalej", "pokazuje swoim: zapominamy, gramy"],
    hazardzista: ["krzyczy coś w stronę sędziego", "teatralnie łapie się za głowę"],
    uparty: ["długo coś tłumaczy czwartemu arbitrowi", "nie wraca do strefy przez minutę"],
    analityk: ["pokazuje coś asystentowi na tablecie", "spokojnie notuje minutę zdarzenia"],
  },
  upor: {
    ogol: ["nie reaguje na Waszą zmianę — zostaje przy swoim", "nie widzi powodu, żeby cokolwiek zmieniać"],
    uparty: ["ani myśli zmieniać ustawienia — gra swoje", "macha ręką: plan zostaje bez zmian"],
    spokojny: ["obserwuje, ale na razie nic nie zmienia", "czeka na rozwój wydarzeń"],
    pragmatyk: ["uznaje, że jego ustawienie wystarczy", "nie widzi zagrożenia — bez korekt"],
    hazardzista: ["odpowiada śmiechem i każe grać dalej swoje", "nie zamierza się cofać"],
    nerwowy: ["długo rozmawia z asystentem, ale nic nie zmienia", "krzyczy do swoich, ustawienie zostaje"],
    analityk: ["notuje Waszą zmianę — reakcja pewnie przyjdzie później", "obserwuje i czeka na właściwy moment"],
  },
};
/** Zdanie o zachowaniu trenera AI (📋). */
export function tekstTrenera(s: StanGry, ch: CharakterTrenera, rodzaj: RodzajReakcji, L: Los): string {
  const poziom = s.kluby[ch.klubId]?.poziom ?? 6;
  // realia szczebla: sędzia techniczny tylko w ligach centralnych, tablety i analitycy nie w klasie A
  const ok = (t: string) => !(poziom > 3 && /techniczn|czwart/.test(t)) && !(poziom >= 6 && /tablet|analityk|krótkofalówk|laptop/.test(t));
  const pula = [...(CZYNNOSC[rodzaj][ch.temperament] ?? []), ...(CZYNNOSC[rodzaj][ch.temperament] ?? []), ...CZYNNOSC[rodzaj].ogol].filter(ok);
  const cz = L.wez(pula.length ? pula : CZYNNOSC[rodzaj].ogol);
  return `📋 ${kto(ch, s, L, /lini/.test(cz))}${dopisek(ch, L, rodzaj === "goni" || rodzaj === "broni" ? 0.3 : 0.12)} ${cz}.`;
}
/** Przedstawienie trenera rywala przed meczem. */
export function przedstawTrenera(s: StanGry, ch: CharakterTrenera, L: Los): string {
  const k = s.kluby[ch.klubId];
  if (!k?.trenerNazwisko) return `📋 Ławka ${dopKlubu(k?.nazwa ?? "rywali")}: ${ch.opis}.`;
  return L.wez([
    `📋 Na ławce ${dopKlubu(k.nazwa)} ${k.trenerImie ?? ""} ${k.trenerNazwisko} — ${ch.opis}.`,
    `📋 ${k.trenerImie ?? "Trener"} ${k.trenerNazwisko} (${krotkaKlubu(k.nazwa)}) — ${ch.opis}. Spodziewajcie się stylu: ${NAZWA_STYLU[ch.styl]}.`,
    `📋 ${k.trenerImie ?? ""} ${k.trenerNazwisko}, trener ${dopKlubu(k.nazwa)} — ${ch.opis}. Na tablicy taktycznej: ${NAZWA_STYLU[ch.styl]}.`,
  ]).replace(/\s+/g, " ");
}
/** Nazwa klubu bez skrótów na początku („LZS Grom Radomyśl” → „Grom Radomyśl”). */
export const krotkaKlubu = (n: string) => { const t = n.split(" "); let i = 0; while (i < t.length - 1 && /^[A-ZŁŚŻ0-9.\-]{2,}$/.test(t[i])) i++; return t.slice(i).join(" "); };
export const NAZWA_STYLU: Record<StylTrenera, string> = { posiadanie: "posiadanie piłki", kontra: "kontrataki", dlugie: "długie piłki", skrzydla: "gra skrzydłami", pressing: "wysoki pressing", bezposredni: "gra bezpośrednia" };

/** Odpowiedź trenera AI na zmianę taktyki gracza. Zwraca zmiany (formacja/nastawienie) i tekst — albo upór. */
export function odpowiedzNaTaktyke(s: StanGry, ch: CharakterTrenera, ja: { formacja: string; nastawienie: Nastawienie; f?: { OBR: number; POM: number; NAP: number } }, ai: { formacja: string; nastawienie: Nastawienie; f?: { OBR: number; POM: number; NAP: number } }, roznicaAI: number, L: Los): { formacja?: string; nastawienie?: Nastawienie; tekst: string } | null {
  if (!L.szansa(0.35 + ch.elastycznosc * 0.65)) return L.szansa(0.6) ? { tekst: tekstTrenera(s, ch, "upor", L) } : null;
  const fj = ja.f, fa = ai.f;
  const t = (x: string) => `📋 ${kto(ch, s, L, /lini/.test(x))}${dopisek(ch, L, 0.2)} ${x}`;
  if (fj && fa && fj.NAP >= 3 && fa.OBR < 5) {
    if (ch.temperament === "hazardzista" && roznicaAI <= 0) return { nastawienie: "ofensywne", tekst: t("odpowiada na Waszych trzech napastników… atakiem. Będzie wymiana ciosów!") };
    const f = fa.NAP >= 2 ? "5-3-2" : "5-4-1";
    return { formacja: f, tekst: t(`reaguje na Waszych trzech napastników — dokłada obrońcę, przechodzi na ${f}.`) };
  }
  if (ja.nastawienie === "ofensywne" && ai.nastawienie !== "obronne" && roznicaAI >= 0) {
    if (ch.styl === "kontra" || ch.styl === "bezposredni" || ch.temperament === "pragmatyk") return { nastawienie: "obronne", tekst: t(L.wez(["widzi, że ruszyliście do przodu — cofa linię i czeka na kontry.", "tylko na to czekał: niski blok i szybkie wyjścia za Waszą linię obrony.", "oddaje Wam piłkę — jego zespół ma grać z kontry."])) };
    if (ch.styl === "pressing" || ch.temperament === "hazardzista") return { nastawienie: "ofensywne", tekst: t("nie zamierza się bronić — odpowiada pressingiem na Waszej połowie.") };
    return { nastawienie: "obronne", tekst: t("cofa linię obrony o kilka metrów.") };
  }
  if ((ja.nastawienie === "obronne" || ja.nastawienie === "autobus") && ai.nastawienie !== "ofensywne" && roznicaAI <= 0)
    return { nastawienie: "ofensywne", tekst: t(L.wez(["korzysta z Waszego cofnięcia — rywal przejmuje inicjatywę i atakuje wyżej.", "widzi autobus przed Waszą bramką — każe obrońcom wejść wyżej.", "przesuwa zespół na Waszą połowę — teraz to oni grają piłką."])) };
  if (fj && fa && fj.NAP <= 1 && fa.NAP < 2) return { formacja: "4-4-2", tekst: t("odpowiada na jednego napastnika — dokłada drugiego, gra 4-4-2.") };
  if (fj && fa && fj.POM >= 5 && fa.POM < 5) return { formacja: ch.styl === "posiadanie" ? "4-3-3" : "4-5-1", tekst: t(ch.styl === "posiadanie" ? "chce wygrać środek pola piłką — przechodzi na 4-3-3." : "zagęszcza środek pola (4-5-1), żeby nie przegrać walki w drugiej linii.") };
  return null;
}
