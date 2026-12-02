// Konferencje prasowe: dziennikarze z osobowością i redakcją (wyłącznie fikcyjne tytuły), pytania formułowane
// za każdym razem inaczej, dopytywanie przy wymijających odpowiedziach, nagłówki z cytatów, prasa lokalna/regionalna/
// ogólnopolska wg szczebla. Pracuje na strukturach PytanieKonf z engine/konferencje.ts (zgodność ze starymi zapisami).
import { haszDna, losDna, plecZImienia } from "../dna";
import type { StanGry } from "../types";
import { Generator, pamiecGlobalna, popraw, type Gramatyka } from "./gramatyka";
import { slotyKontekstu, zbudujKontekst, type Kontekst } from "./kontekst";
import { czy, losZ, wez, type Los } from "./los";
import { imieP, klubP, nazwiskoP, rozbierzKlub } from "./odmiana";
import { osobaZKlucza } from "./osobowosc";
import { kolNr, swiezeEcha, zapewnijPamiecRozmow } from "./pamiec";
import { WSPOLNE } from "./wspolne";

export type StylDziennikarza = "dociekliwy" | "zyczliwy" | "prowokator" | "analityk" | "weteran" | "mlody";
export interface Dziennikarz { imie: string; nazwisko: string; plec: "M" | "K"; redakcja: string; styl: StylDziennikarza }
export interface OpcjaKonfG { tekst: string; morale: number; zarzad: number; kibice?: number; motywacja?: number; zawodnik?: { id: string; morale: number }; odzew: string; naglowek?: string; unik?: boolean; dopytanie?: PytanieKonfG }
export interface PytanieKonfG { kontekst: string; pytanie: string; opcje: OpcjaKonfG[]; dziennikarz?: Dziennikarz; dopytanieNr?: number }

const REDAKCJE = {
  krajowe: ["Kurier Futbolowy", "Gazeta Kibica", "Tygodnik Murawa", "Radio Kanonier", "Telewizja Arena", "portal NaBramke.pl", "Ofsajd24", "Magazyn Szatnia", "kanał Taktyczna Tablica", "Dziennik Boiskowy"],
  regionalne: ["Dziennik Regionu", "Gazeta Wojewódzka", "Radio Region", "Regionalna Telewizja Sportowa", "portal Futbol w Regionie", "Wieści Sportowe"],
  lokalne: ["Kurier Powiatowy", "Tygodnik Gminny", "Głos Okolicy", "Radio Powiat FM", "fanpage Lokalna Piłka", "Kablówka Gminna", "blog Piłka z Okręgówki", "Gazetka Parafialna — dział sportowy"],
};
const STYLE: StylDziennikarza[] = ["dociekliwy", "zyczliwy", "prowokator", "analityk", "weteran", "mlody"];

/** Stała pula dziennikarzy obsługujących klub (zależna od szczebla — po awansie przychodzą inne media). */
export function dziennikarzeKlubu(s: StanGry): Dziennikarz[] {
  const k = s.kluby[s.mojKlub]; const p = k?.poziom ?? 6;
  const pula = p <= 3 ? REDAKCJE.krajowe : p <= 5 ? REDAKCJE.regionalne : REDAKCJE.lokalne;
  const ile = p <= 3 ? 6 : p <= 5 ? 4 : 2;
  const out: Dziennikarz[] = [];
  for (let i = 0; i < ile; i++) {
    const o = osobaZKlucza(`dziennikarz:${s.mojKlub}:${p}:${i}`, 0.4);
    const r = losDna(haszDna(`dz:${s.mojKlub}:${p}:${i}`));
    out.push({ imie: o.imie, nazwisko: o.nazwisko, plec: plecZImienia(o.imie), redakcja: pula[Math.floor(r() * pula.length)], styl: STYLE[Math.floor(r() * STYLE.length)] });
  }
  // na samym dole piramidy zwykle przychodzi tylko „pan z gazety” i ktoś od fanpage'a
  return out;
}

// ——— pytania ———
const PYT: Gramatyka = {
  ...WSPOLNE,
  wstepDz: [
    "", "", "{dzImie} {dzNazwisko}, {redakcja}. ",
    "[Dzień dobry.|Dobry wieczór.|Witam.] {redakcja}. ",
    "{redakcja}, krótko: ",
  ],
  wstepStyl_dociekliwy: ["[Konkretnie:|Bez owijania w bawełnę:|Zapytam wprost:] ", ""],
  wstepStyl_zyczliwy: ["[Gratuluję atmosfery wokół drużyny. |Kibice w regionie trzymają kciuki. |]", ""],
  wstepStyl_prowokator: ["[Wiele osób pyta:|Nie będę <m:ukrywał|ukrywała>, że w mieście się mówi:|Kibice w internecie piszą wprost:] ", ""],
  wstepStyl_analityk: ["[Patrząc na liczby —|Statystyki pokazują jedno:|Z danych wynika ciekawa rzecz:] ", ""],
  wstepStyl_weteran: ["[Widziałem w tej lidze niejedno, ale…|Pamiętam ten klub z lepszych czasów. |]", ""],
  wstepStyl_mlody: ["[Dla naszych widzów w sieci:|Krótkie pytanie dla naszych obserwujących:|]", ""],
};
/** Pytania wg kontekstu (sloty: {rywal}, {rywalD}, {rywalN}, {derbyNazwa}, {seria}, {pozycjaMs}, {wynik}, {zawodnik}…). */
const PYTANIA: Record<string, string[]> = {
  "Przed derbami": [
    "{derbyNazwa}. [Całe miasto tym żyje|Bilety rozeszły się w godzinę|Kibice mówią o tym od tygodni]. [Co pan powie kibicom?|Jaki komunikat do trybun?|Czym ten mecz różni się od innych?]",
    "[Derby z {rywalN}|Mecz z {rywalN}] — [jak drużyna znosi tę presję?|czuje pan to w szatni?|to jest dla pana zwykły mecz?]",
  ],
  "Przed meczem z faworytem": [
    "{rywal} jest wyżej w tabeli — {rywalPozMs} miejsce. [Macie szanse?|Na co was stać?|Jak chcecie ich ugryźć?]",
    "[Wszyscy typują {rywalB}.|Bukmacherzy nie dają wam szans.|Na papierze {rywal} to inna półka.] [Jak się na to patrzy z waszej perspektywy?|Gracie o punkt czy o trzy?]",
  ],
  "Przed meczem z outsiderem": [
    "[Jesteście faworytem meczu {zRywalN}.|Na papierze {rywal} to łatwy rywal.] [Trzy punkty to obowiązek?|Czy nie boi się pan lekceważenia?|Wygrana to formalność?]",
  ],
  "Seria zwycięstw": [
    "{seria} wygranych z rzędu. [Co jest receptą?|Skąd ta forma?|Gdzie jest sufit tej drużyny?]",
    "[Seria trwa — {seria} zwycięstw.|Wygrywacie mecz za meczem.] [Nie boi się pan, że głowy odlecą?|Kiedy ostatnio coś pana zaniepokoiło?]",
  ],
  "Kryzys": [
    "{serieP} porażek z rzędu. [Czuje pan, że traci szatnię?|Czy pana posada jest zagrożona?|Co się stało z tą drużyną?]",
    "[Kolejna porażka, kolejne pytania.|Seria bez zwycięstwa się wydłuża.] [Ma pan jeszcze pomysł na tę drużynę?|Kibice tracą cierpliwość — pan też?]",
  ],
  "Walka o utrzymanie": [
    "[Strefa spadkowa.|Jesteście pod kreską.|{pozycjaMs} miejsce i nerwówka.] [Ten mecz to finał?|Ile meczów zostało do ratowania sezonu?|Czy drużyna wytrzyma presję?]",
  ],
  "Przed meczem pucharowym": [
    "[Puchar — dacie szansę rezerwowym czy gracie najmocniejszym składem?|W pucharze nie ma jutra. Jak podchodzicie do tego meczu?|Czy puchar to dla was odskocznia, czy cel?]",
  ],
  "Kontuzje": [
    "[Brakuje {zawodnikD}.|Bez {zawodnikD} to inna drużyna.|Kontuzja {zawodnikD} — jak duży to problem?] [Jak sobie poradzicie?|Kto go zastąpi?]",
  ],
  "Cel sezonu": [
    "[Cel zarządu to „{cel}”. Realne?|Prezes mówi jasno: „{cel}”. Podpisuje się pan pod tym?|„{cel}” — to dla pana minimum czy marzenie?]",
  ],
  "przed:Kibice": [
    "[Kibice apelują o więcej ofensywnej gry. Słyszy ich pan?|Trybuny chcą widowiska. Dostaną je?|Na forach kibice piszą, że gra jest zbyt zachowawcza. Co pan na to?]",
  ],
  "Rywal": [
    "[Trener drużyny {rywalD} mówi, że jesteście w ich zasięgu.|Z obozu {rywalD} słychać pewne siebie głosy.] [Komentarz?|Co pan na to?]",
  ],
  "Sędzia": [
    "[Czerwona kartka zmieniła mecz.|Decyzja sędziego wywołała burzę.] [Sędzia przesadził?|Jak pan ocenia pracę arbitra?]",
  ],
  "Zawodnik meczu": [
    "{zawodnik} [był dziś najlepszy na boisku|zagrał koncert|zrobił różnicę] — ocena {ocena}. [Pochwali go pan?|To zawodnik na wyższą ligę?|Gdzie jest jego sufit?]",
  ],
  "Słaby występ": [
    "{zawodnik} [miał bardzo słaby dzień|wyglądał na zagubionego|zagrał poniżej oczekiwań]. [Straci miejsce w składzie?|Co się z nim dzieje?|Rozmawiał pan już z nim?]",
  ],
  "Po wygranej": [
    "[Trzy punkty {zRywalN}.|Wygrana {wynik}.|Zwycięstwo {zRywalN} {wynik}.] [Zadowolony?|Co zdecydowało?|Gdzie wygraliście ten mecz?]",
    "[Dobry dzień dla {klubD}.|Kibice wychodzą zadowoleni.] [Co pan powie po tym meczu?|Najważniejsza rzecz z dzisiejszego spotkania?]",
  ],
  "Po remisie": [
    "[Remis {wynik} {zRywalN}.|Podział punktów.] [Niedosyt czy punkt zgodnie z planem?|Zabrakło czegoś w końcówce?|Bierzecie ten punkt?]",
  ],
  "Po porażce": [
    "[Porażka {wynik} {zRywalN}.|Przegrany mecz.] [Co poszło nie tak?|Kto zawinił?|Jak to wytłumaczyć kibicom?]",
    "[Trudny wieczór.|Drużyna zeszła z boiska ze spuszczonymi głowami.] [Gdzie przegraliście ten mecz?|Co pan powiedział w szatni?]",
  ],
  "Po wysokiej porażce": [
    "[{wynik}. Dostaliście lanie.|Wysoka porażka {zRywalN}.] [Co się stało?|Czy to wstyd?|Jest pan w stanie to wytłumaczyć?]",
  ],
  "Po wygranych derbach": ["[Wygrane derby!|Derby wasze!] [Co czują kibice?|Jak smakuje to zwycięstwo?|Komu je pan dedykuje?]"],
  "Po przegranych derbach": ["[Porażka w derbach boli podwójnie.|Derby przegrane.] [Przeprosi pan kibiców?|Jak spojrzy pan ludziom w oczy w mieście?]"],
  "Szatnia": [
    "[Podobno w szatni iskrzy.|Słyszeliśmy o ostrej wymianie zdań {zZawodnikN}.|Mówi się, że {zawodnik} jest niezadowolony.] [Potwierdza pan?|Co się dzieje w szatni?|Ma pan nad tym kontrolę?]",
  ],
};
/** Konteksty, których pytania w engine/konferencje.ts mają jedną wersję — można je bezpiecznie formułować na nowo. */
const WSPOLNE_KONTEKSTY = new Set(["Przed derbami", "Przed meczem z faworytem", "Przed meczem z outsiderem", "Seria zwycięstw", "Kryzys", "Walka o utrzymanie", "Przed meczem pucharowym", "Kontuzje", "Cel sezonu", "Rywal", "Sędzia", "Zawodnik meczu", "Słaby występ", "Szatnia"]);
const DOPYTANIA: string[] = [
  "[Ale konkretnie?|To znaczy?|Rozumiem, ale…] [Czy pan nie odpowiada na pytanie?|Kibice chcieliby usłyszeć coś więcej.|Tak albo nie?]",
  "[Przepraszam, że drążę, ale|Jeszcze raz, bo nie usłyszałem odpowiedzi:|Wróćmy do pytania:] [jak to wygląda naprawdę?|co pan zrobi, jeśli to się powtórzy?|czy to oznacza zmianę?]",
  "[Unika pan odpowiedzi.|To dyplomatyczne, ale…] [Czytelnicy zapytają: co dalej?|Czy to nie jest ucieczka od tematu?]",
];
const ODP_DOPYTANIE = {
  konkret: ["[Dobrze, powiem wprost:|Skoro pan naciska:|Konkretnie:] [biorę za to odpowiedzialność.|w sobotę zobaczycie zmiany.|ten temat jest zamknięty, a decyzja podjęta.]"],
  unik: ["[Powiedziałem, co miałem do powiedzenia.|Następne pytanie, proszę.|Nie będę tego rozwijał.]"],
  zart: ["[Chce pan, żebym napisał panu ten artykuł? 😄|Jak pan przyjdzie na trening, to opowiem więcej 😄|Dobra próba, ale nie 😄]"],
};
const NAGLOWKI: Record<string, string[]> = {
  ogien: ["„{cytat}” — [trener {klubD} odpala bombę|ostre słowa trenera {klubD}|trener {klubD} nie przebiera w słowach]", "[Wojna na słowa przed meczem {zRywalN}|Gorąco przed meczem {zRywalN}]: „{cytat}”"],
  spokoj: ["Trener {klubD}: „{cytat}”", "[Spokojnie w {klubMs}|Bez nerwów w {klubMs}]. „{cytat}”"],
  krytyka: ["[Trener {klubD} krytykuje zespół|Mocne słowa pod adresem drużyny]: „{cytat}”", "„{cytat}” — [czy w {klubMs} iskrzy?|szatnia {klubD} pod presją]"],
  unik: ["[Trener {klubD} unika odpowiedzi|Cisza w {klubMs}]: „{cytat}”", "„{cytat}”. [Trener {klubD} nie chce rozmawiać o problemach|Dyplomatycznie, ale bez konkretów]"],
  kibice: ["[Ukłon w stronę trybun|Trener {klubD} do kibiców]: „{cytat}”", "„{cytat}” — kibice {klubD} [zachwyceni|to kupią]"],
  pochwala: ["„{cytat}” — [trener {klubD} chwali {zawodnikB}|wielkie słowa o {zawodnikMs}]", "[Laurka dla {zawodnikD}|Trener stawia na {zawodnikB}]: „{cytat}”"],
};

function kategoriaOdpowiedzi(o: OpcjaKonfG): keyof typeof NAGLOWKI {
  if (o.unik) return "unik";
  if (o.zawodnik && o.zawodnik.morale > 3) return "pochwala";
  if ((o.kibice ?? 0) >= 3) return (o.zarzad ?? 0) < 0 ? "ogien" : "kibice";
  if ((o.motywacja ?? 0) >= 0.02 || /pokażemy|rządzi|zobaczymy, czy|skandal/i.test(o.tekst)) return "ogien";
  if (o.morale < 0) return "krytyka";
  return "spokoj";
}
const UNIK_RE = /nie komentuj|nie składam obietnic|krok po kroku|to sprawa klubu|jak każdy inny|nie wyróżniam|w cztery oczy|każdy ma prawo do opinii|nie liczę zwycięstw|bez paniki/i;

function cytat(t: string): string {
  const zd = t.replace(/[„”"]/g, "").replace(/\s*😄/g, "").split(/(?<=[.!?])\s+/);
  let c = zd[0];
  if (c.length < 18 && zd[1]) c += " " + zd[1];
  c = c.replace(/[.!]$/, "");
  return c.length > 75 ? c.slice(0, 72).replace(/\s+\S*$/, "").replace(/[,—–-]$/, "") + "…" : c;
}

interface DaneKonf { rywalId?: string; zawodnikId?: string; seria?: number; wynik?: string }

/** Ubierz pakiet pytań konferencji: dziennikarze, nowe sformułowania, nagłówki, dopytania przy unikach. */
export function ubierzKonferencje(s: StanGry, typ: "przed" | "po", pytania: PytanieKonfG[], d: DaneKonf = {}, los?: Los): PytanieKonfG[] {
  zapewnijPamiecRozmow(s);
  const r = los ?? losZ(`konf:${s.mojKlub}:${kolNr(s)}:${typ}:${Math.floor(Math.random() * 1e9)}`);
  const dz = dziennikarzeKlubu(s);
  const kx = zbudujKontekst(s);
  const out: PytanieKonfG[] = [];
  let ostatni = -1;
  pytania.forEach((p, i) => {
    let idx = Math.floor(r() * dz.length); if (idx === ostatni && dz.length > 1) idx = (idx + 1) % dz.length; ostatni = idx;
    const dzi = dz[idx];
    const zawId = d.zawodnikId ?? p.opcje.find((o) => o.zawodnik)?.zawodnik?.id;
    const g = generatorKonf(s, kx, dzi, r, { ...d, zawodnikId: zawId }, p);
    const bank = PYTANIA[`${typ}:${p.kontekst}`] ?? (WSPOLNE_KONTEKSTY.has(p.kontekst) ? PYTANIA[p.kontekst] : undefined);
    const nowe = bank ? g.jedno(bank, "pyt:" + p.kontekst) : null;
    const w1 = g.jedno(["#wstepDz#"]) ?? "";
    const wstep = /:$/.test(w1.trim()) ? w1 : w1 + " " + (g.jedno(["#wstepStyl_" + dzi.styl + "#"]) ?? "");
    const tr = nowe ?? p.pytanie;
    const tresc = popraw(`${wstep.trim()} ${/:$/.test(wstep.trim()) ? tr.charAt(0).toLowerCase() + tr.slice(1) : tr}`);
    const opcje = p.opcje.map((o) => {
      const oo: OpcjaKonfG = { ...o, tekst: parafraza(g, o.tekst, r) };
      oo.unik = UNIK_RE.test(o.tekst) || (o.morale === 0 && o.zarzad <= 0 && !o.kibice);
      const kat = kategoriaOdpowiedzi(oo);
      const gN = o.zawodnik ? generatorKonf(s, kx, dzi, r, { ...d, zawodnikId: o.zawodnik.id }, p) : g;
      const szab = (k: keyof typeof NAGLOWKI) => NAGLOWKI[k].map((n) => n.replace("{cytat}", cytat(o.tekst).replace(/[[\]{}#<>|]/g, "")));
      oo.naglowek = gN.jedno(szab(kat), "nag") ?? g.jedno(szab("spokoj"), "nag") ?? undefined;
      if (oo.unik && (dzi.styl === "dociekliwy" || dzi.styl === "prowokator" || dzi.styl === "analityk" || czy(r, 0.35))) oo.dopytanie = dopytanie(g, p, dzi);
      return oo;
    });
    out.push({ kontekst: p.kontekst, pytanie: tresc, opcje, dziennikarz: dzi });
    void i;
  });
  // pytanie o szatnię, jeśli coś wyciekło
  const echo = swiezeEcha(s).find((e) => e.pr === 2 || e.pr === 1);
  if (echo && typ === "przed" && czy(r, 0.6) && out.length < 5) {
    const zid = echo.z.startsWith("z:") ? echo.z.slice(2) : "";
    const ez = s.zawodnicy[zid];
    if (ez) {
      const dzi = wez(r, dz);
      const g = generatorKonf(s, kx, dzi, r, { ...d, zawodnikId: ez.id }, undefined);
      const t = g.jedno(PYTANIA.Szatnia);
      if (t) out.splice(Math.min(out.length, 1 + Math.floor(r() * out.length)), 0, {
        kontekst: "Szatnia", pytanie: popraw((g.jedno(["#wstepDz#"]) ?? "") + " " + t), dziennikarz: dzi, opcje: [
          { tekst: g.jedno(["[Szatnia jest ze mną. Spory zostają w środku.|To normalne, że są emocje. Wyjaśniliśmy sobie wszystko.]"])!, morale: 2, zarzad: 1, odzew: "Spokojna odpowiedź ucięła spekulacje.", naglowek: g.jedno(["Trener {klubD}: „Spory zostają w szatni”"]) ?? undefined },
          { tekst: g.jedno(["[Nie komentuję plotek.|Nie będę rozmawiał o szatni przez media.]"])!, morale: 0, zarzad: 0, odzew: "Unik — temat wróci.", unik: true, naglowek: g.jedno(["Cisza w {klubMs}. Trener nie zaprzecza"]) ?? undefined, dopytanie: dopytanie(g, { kontekst: "Szatnia", pytanie: "", opcje: [] }, dzi) },
          { tekst: g.jedno(["[Kto nie ciągnie wózka, ten nie gra. Proste.|Jeśli ktoś ma problem, drzwi są otwarte.]"])!, morale: -3, zarzad: 1, zawodnik: { id: ez.id, morale: -6 }, odzew: "Twarde słowa — szatnia to usłyszała.", naglowek: g.jedno(["„Drzwi są otwarte” — trener {klubD} ostro o {zawodnikMs}"]) ?? undefined },
        ],
      });
      echo.pr = 2;
    }
  }
  return out;
}

function generatorKonf(s: StanGry, kx: Kontekst, dz: Dziennikarz, r: Los, d: DaneKonf, p?: PytanieKonfG): Generator {
  const k = slotyKontekstu(kx);
  const ryw = d.rywalId ? s.kluby[d.rywalId] : kx.nastepny ? s.kluby[kx.nastepny.rywalId] : undefined;
  const zw = d.zawodnikId ? s.zawodnicy[d.zawodnikId] : undefined;
  const klub = s.kluby[s.mojKlub];
  const os = (pp: "D" | "N" | "Ms" | "B") => { if (!zw) return null; const a = imieP(zw.imie, pp), b = nazwiskoP(zw.nazwisko, pp); return a && b ? `${a} ${b}` : null; };
  const zZ = (x: string | null) => (x ? ((/^(s|z|ś|ż|ź)[^aeiouyąęó]/i.test(x) ? "ze " : "z ") + x) : null);
  const sloty = {
    ...k, dzImie: dz.imie, dzNazwisko: dz.nazwisko, redakcja: dz.redakcja, redakcjaD: dz.redakcja,
    rywal: ryw ? rozbierzKlub(ryw.nazwa, ryw.miasto).rdzen : null, rywalD: ryw ? klubP(ryw.nazwa, ryw.miasto, "D") : null, rywalN: ryw ? klubP(ryw.nazwa, ryw.miasto, "N") : null, rywalB: ryw ? klubP(ryw.nazwa, ryw.miasto, "B") : null,
    zRywalN: ryw ? zZ(klubP(ryw.nazwa, ryw.miasto, "N")) : null, rywalPozMs: kx.nastepny?.pozycjaRywala ? PORZ[kx.nastepny.pozycjaRywala - 1] : null,
    seria: d.seria ?? (kx.seria > 0 ? kx.seria : null), serieP: kx.seria < 0 ? -kx.seria : null, pozycjaMs: PORZ[kx.pozycja - 1] ?? null,
    wynik: d.wynik ?? (kx.ostatni ? `${kx.ostatni.moje}:${kx.ostatni.ich}` : null), cel: s.cel,
    zawodnik: zw ? `${zw.imie} ${zw.nazwisko}` : null, zawodnikD: () => os("D"), zawodnikN: () => os("N"), zawodnikMs: () => os("Ms"), zawodnikB: () => os("B"), zZawodnikN: () => zZ(os("N")),
    ocena: d.zawodnikId ? (s.ostatnieOceny ?? []).find((o) => o.id === d.zawodnikId)?.ocena.toFixed(1).replace(".", ",") ?? null : null,
    klubD: klub ? klubP(klub.nazwa, klub.miasto, "D") : null, klubMs: klub ? klubP(klub.nazwa, klub.miasto, "Ms") : null,
    derbyNazwa: (kx.nastepny?.derby ?? (p?.kontekst === "Przed derbami" ? "Derby" : null))?.replace(/\s*\(.*\)\s*$/, "") ?? null,
  };
  return new Generator({ r, gram: PYT, sloty, plecMowiacego: dz.plec, plecAdresata: "M", pamiec: pamiecGlobalna });
}
const PORZ = ["pierwsze", "drugie", "trzecie", "czwarte", "piąte", "szóste", "siódme", "ósme", "dziewiąte", "dziesiąte", "jedenaste", "dwunaste", "trzynaste", "czternaste", "piętnaste", "szesnaste", "siedemnaste", "osiemnaste"];

/** Lekka parafraza odpowiedzi trenera (różne otwarcia i domknięcia, sens bez zmian). */
function parafraza(g: Generator, t: string, r: Los): string {
  if (!czy(r, 0.55)) return t;
  const pre = g.jedno(["[Powiem tak: |Krótko: |Uczciwie? |Słuchajcie, |Odpowiem jednym zdaniem: |Wiecie co? ]"]) ?? "";
  const suf = czy(r, 0.3) ? (g.jedno(["[ I tyle.| Tyle ode mnie.| Na tym się skupiamy.| To wszystko.]"]) ?? "") : "";
  return popraw(pre + t.charAt(0).toLowerCase() + t.slice(1) + suf);
}
function dopytanie(g: Generator, p: PytanieKonfG, dz: Dziennikarz): PytanieKonfG {
  return {
    kontekst: `${p.kontekst} — dopytanie`, pytanie: g.jedno(DOPYTANIA, "dop") ?? "Ale konkretnie?", dziennikarz: dz, dopytanieNr: 1,
    opcje: [
      { tekst: g.jedno(ODP_DOPYTANIE.konkret) ?? "Konkretnie: biorę to na siebie.", morale: 1, zarzad: 1, odzew: "Konkretna odpowiedź — dziennikarze zadowoleni.", naglowek: g.jedno(["Trener {klubD} przyciśnięty do muru: „[biorę to na siebie|decyzja zapadła]”"]) ?? undefined },
      { tekst: g.jedno(ODP_DOPYTANIE.unik) ?? "Następne pytanie.", morale: 0, zarzad: -1, odzew: "Drugi unik z rzędu — prasa to zapamięta.", unik: true, naglowek: g.jedno(["[Trener {klubD} ucieka od tematu|„Następne pytanie”. Napięcie na konferencji w {klubMs}]"]) ?? undefined },
      { tekst: g.jedno(ODP_DOPYTANIE.zart) ?? "Dobra próba 😄", morale: 1, zarzad: 0, kibice: 1, odzew: "Żart rozładował atmosferę na sali.", naglowek: g.jedno(["Śmiech na konferencji w {klubMs}"]) ?? undefined },
    ],
  };
}

/** Pytanie o wynik meczu (generowane; opcje ogólne pasujące do każdego sformułowania). */
export function pytanieWyniku(s: StanGry, moje: number, ich: number, derby: boolean, rywalId?: string, los?: Los): PytanieKonfG | null {
  const r = los ?? losZ(`wyn:${s.mojKlub}:${kolNr(s)}:${Math.floor(Math.random() * 1e9)}`);
  const kx = zbudujKontekst(s);
  const roz = moje - ich;
  const kont = roz > 0 ? (derby ? "Po wygranych derbach" : "Po wygranej") : roz < 0 ? (derby ? "Po przegranych derbach" : roz <= -3 ? "Po wysokiej porażce" : "Po porażce") : "Po remisie";
  const dz = wez(r, dziennikarzeKlubu(s));
  const g = generatorKonf(s, kx, dz, r, { rywalId, wynik: `${moje}:${ich}` });
  const t = g.jedno(PYTANIA[kont]);
  if (!t) return null;
  const O: Record<string, OpcjaKonfG[]> = {
    W: [
      { tekst: g.jedno(["[Liczą się trzy punkty, styl przyjdzie.|Punkty są najważniejsze. Reszta to dodatek.]"])!, morale: 2, zarzad: 2, odzew: "Pragmatyzm doceniony." },
      { tekst: g.jedno(["[Charakter zespołu zrobił różnicę.|Ta drużyna ma serce — dziś to było widać.]"])!, morale: 3, zarzad: 1, odzew: "Pochwała charakteru zmotywowała szatnię." },
      { tekst: g.jedno(["[Wygraliśmy, ale musimy grać lepiej.|Cieszę się z wyniku, ale z gry już mniej.]"])!, morale: -1, zarzad: 2, odzew: "Wymagający ton — zawodnicy pod presją." },
      { tekst: g.jedno(["[To zwycięstwo jest dla kibiców.|Dziękujemy trybunom — nieśli nas.]"])!, morale: 1, zarzad: 1, kibice: 4, odzew: "Ukłon w stronę trybun." },
    ],
    R: [
      { tekst: g.jedno(["[Straciliśmy dwa punkty, stać nas na więcej.|Niedosyt. Ten mecz trzeba było wygrać.]"])!, morale: 0, zarzad: 2, odzew: "Ambitny ton — zarząd zadowolony." },
      { tekst: g.jedno(["[Cenny punkt, budujemy formę.|Szanujemy ten punkt.]"])!, morale: 2, zarzad: 1, odzew: "Spokój udzielił się szatni." },
      { tekst: g.jedno(["[Nie komentuję — muszę obejrzeć mecz jeszcze raz.|Za wcześnie na oceny.]"])!, morale: 0, zarzad: 0, odzew: "Unik — dziennikarze niezadowoleni." },
    ],
    P: [
      { tekst: g.jedno(["[Biorę winę na siebie.|To moja odpowiedzialność, nie zawodników.]"])!, morale: 4, zarzad: -2, odzew: "Ochroniłeś zespół — zawodnicy docenili, zarząd mniej." },
      { tekst: g.jedno(["[Zawodnicy muszą dać więcej.|Niektórzy dziś nie dojechali na mecz.]"])!, morale: -3, zarzad: 2, odzew: "Ostre słowa — szatnia spięta." },
      { tekst: g.jedno(["[Spokojnie, wrócimy silniejsi.|Jedna porażka nie przekreśla pracy.]"])!, morale: 1, zarzad: 0, odzew: "Wyważony przekaz." },
      { tekst: g.jedno(["[Przepraszamy kibiców.|Kibice zasłużyli na więcej. Przepraszam.]"])!, morale: 1, zarzad: 1, kibice: 2, odzew: "Pokora uspokoiła atmosferę." },
    ],
  };
  return { kontekst: kont, pytanie: popraw(t), opcje: O[roz > 0 ? "W" : roz < 0 ? "P" : "R"].filter((o) => o.tekst), dziennikarz: dz };
}
