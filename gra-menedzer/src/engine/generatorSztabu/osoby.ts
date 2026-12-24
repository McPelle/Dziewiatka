// Generator osób sztabu i personelu: deterministycznie z trwałego klucza (klub + rola + numer / rynek + tydzień).
// Imiona i nazwiska z regionalnych pul (generatorSwiata/nowaOsoba), DNA z klucza (engine/dna), charakter z DNA
// (generatorZyciaKlubu/charakterZycia — te same osie co w rozmowach), atrybuty 1–20 wg kwalifikacji i szczebla,
// smaczki (wierny kierownik, rytuały kitmana, magiczna gąbka, dron analityka, trener bramkarzy — były bramkarz klubu).
import { NARODOWOSCI } from "../../data/narodowosci";
import { haszDna } from "../dna";
import { faktyKlubu } from "../generatorSwiata/fakty";
import { legendyKlubu } from "../generatorSwiata/historia";
import { Los } from "../generatorSwiata/los";
import { nowaOsoba } from "../generatorSwiata/osoby";
import { charakterZycia } from "../generatorZyciaKlubu/ludzie";
import type { CharakterZycia, OsobaKlubu, RolaZycia } from "../generatorZyciaKlubu/typy";
import { pensjaSztabu } from "../sztab";
import type { Klub, Pracownik, StanGry } from "../types";
import { odm } from "../losuj";
import { DEF } from "./role";
import type { CzlonekSztabu, FormaUmowy, RolaPersonelu, Smaczek } from "./typy";
import { bezImiennika } from "../osobyGenerowane/bariera";
import { zajetaWSwiecie } from "../osobyGenerowane/indeks";
import { smaczkiRozbudowy } from "./smaczki";

const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Gwiazdki 1–5 ze średniej atrybutów (do lustra `Klub.sztab` i porównań). */
export function poziomZAtr(atr: Record<string, number>): number {
  const w = Object.values(atr); if (!w.length) return 1;
  const sr = w.reduce((a, b) => a + b, 0) / w.length;
  return cl(Math.ceil((sr - 3) / 3.4), 1, 5);
}
export const sredniaAtr = (c: Pick<CzlonekSztabu, "atr">) => { const w = Object.values(c.atr); return w.length ? w.reduce((a, b) => a + b, 0) / w.length : 1; };

/** Atrybuty z „jakości” (1–5) — rozrzut z osobowości: każdy ma mocne i słabe strony. */
export function atrybutyRoli(rola: RolaPersonelu, jakosc: number, los: Los): Record<string, number> {
  const out: Record<string, number> = {};
  const baza = 3 + jakosc * 3.1;
  const mocna = los.z(DEF[rola].atr), slaba = los.z(DEF[rola].atr);
  for (const k of DEF[rola].atr) out[k] = cl(Math.round(baza + (los.f() + los.f() - 1) * 3.2 + (k === mocna ? 2.5 : 0) - (k === slaba && k !== mocna ? 2.5 : 0)), 1, 20);
  return out;
}

/** Szczebel kwalifikacji z „jakości” 1–5 (drabina 4–6 stopni). */
export function kwZJakosci(rola: RolaPersonelu, jakosc: number): number {
  const n = DEF[rola].kw.length;
  return cl(n === 6 ? jakosc : Math.round(((jakosc - 1) / 4) * (n - 1)), 0, n - 1);
}

const ROLA_ZYCIA: Record<RolaPersonelu, RolaZycia> = {
  asystent: "asystent", asystent2: "asystent", bramkarzy: "bramkarzy", kondycja: "kondycja", analityk: "analityk", psycholog: "fizjo",
  lekarz: "lekarz", fizjo: "fizjo", fizjo2: "fizjo", masazysta: "masazysta", dietetyk: "fizjo", kierownik: "kierownik", kitman: "kitman",
  szefSkautingu: "skaut", skaut: "skaut", dyrektorSportowy: "dyrektorSportowy", koordynatorAkademii: "dyrektorAkademii", greenkeeper: "gospodarz",
  slo: "dzialacz", bezpieczenstwo: "bezpieczenstwo", rzecznik: "rzecznik", dao: "wolontariusz",
  // rozbudowa #1153
  asystentBramkarzy: "bramkarzy", kondycja2: "kondycja", analitykDanych: "analityk", trenerIndywidualny: "asystent", trenerSfg: "asystent", trenerRozwoju: "trenerMlodziezy",
  ortopeda: "lekarz", kucharz: "bufet", teamManager: "kierownik", kierowca: "dzialacz", analitykRynku: "skaut",
  bramkarzyAkademii: "trenerMlodziezy", spiker: "spiker", organizatorMeczu: "dzialacz", ochronaDzieci: "wolontariusz",
};
/** Rola w „Życiu klubu” → rola personelu (osoby przejmowane z generatora życia klubu i rozmów). */
export const Z_ZYCIA: Partial<Record<RolaZycia, RolaPersonelu>> = {
  kierownik: "kierownik", lekarz: "lekarz", masazysta: "masazysta", kitman: "kitman", gospodarz: "greenkeeper", rzecznik: "rzecznik",
  dyrektorAkademii: "koordynatorAkademii", bezpieczenstwo: "bezpieczenstwo", dyrektorSportowy: "dyrektorSportowy",
  spiker: "spiker", bufet: "kucharz",
};
export const rolaZycia = (r: RolaPersonelu) => ROLA_ZYCIA[r];

/** Charakter członka sztabu (z DNA — ten sam co w Życiu klubu i rozmowach). */
export function charakterCzlonka(s: StanGry, c: Pick<CzlonekSztabu, "rola" | "dna" | "wiek" | "plec">, poziomKlubu: number): CharakterZycia {
  const ch = charakterZycia(s, ROLA_ZYCIA[c.rola], c.dna, c.wiek, poziomKlubu);
  return c.plec === "K" ? { ...ch, cechy: ch.cechy.map((t) => t.replace(/porywczy/g, "porywcza").replace(/spokojny/g, "spokojna").replace(/skrupulatny/g, "skrupulatna").replace(/oddany/g, "oddana").replace(/małomówny/g, "małomówna").replace(/ugodowy/g, "ugodowa").replace(/uparty/g, "uparta").replace(/solidny/g, "solidna").replace(/rzetelny/g, "rzetelna").replace(/mu przechodzi/g, "jej przechodzi").replace(/nic go nie/g, "nic jej nie")) } : ch;
}

export interface KontekstKlubu { klubId: string; poziom: number; nazwa: string; miasto: string; woj?: string }
export const kontekstKlubu = (k: Klub): KontekstKlubu => ({ klubId: k.id, poziom: k.poziom, nazwa: k.nazwa, miasto: k.miasto, woj: k.woj });

/** Pensja (zł/kolejkę) wg roli, kwalifikacji i szczebla — skala ta sama co etaty `Klub.sztab` (sztab.ts → pensjaSztabu). */
/** Pensja miesięczna brutto (zł) w Ekstraklasie przy średniej jakości — role spoza etatów Klub.sztab. */
const MIESIECZNIE: Partial<Record<RolaPersonelu, number>> = {
  asystent2: 18000, psycholog: 12000, lekarz: 15000, fizjo2: 11000, masazysta: 8000, dietetyk: 9000, kierownik: 10000, kitman: 7000,
  skaut: 8000, dyrektorSportowy: 35000, koordynatorAkademii: 14000, greenkeeper: 9000, slo: 6500, bezpieczenstwo: 10000, rzecznik: 10000, dao: 3000,
  // rozbudowa #1153 (Ekstraklasa, średnia jakość, brutto/mies.)
  asystentBramkarzy: 9000, kondycja2: 11000, analitykDanych: 11000, trenerIndywidualny: 10000, trenerSfg: 13000, trenerRozwoju: 11000,
  ortopeda: 6000, kucharz: 6500, teamManager: 12000, kierowca: 6500, analitykRynku: 9000, bramkarzyAkademii: 7000, spiker: 2000, organizatorMeczu: 8000, ochronaDzieci: 3500,
};
/** Mnożnik płac wg szczebla (Ekstraklasa = 1 … klasa C). */
const POZIOM_PLAC = [1, 0.5, 0.28, 0.14, 0.07, 0.045, 0.03, 0.02, 0.02];
export function pensjaRoli(rola: RolaPersonelu, jakosc: number, poziomKlubu: number, forma: FormaUmowy): number {
  if (forma === "spolecznie") return 0;
  // etaty Klub.sztab — skala sztab.ts (spójność z resztą gry); pozostali — realne stawki miesięczne (Ekstraklasa, średnia jakość)
  const mies = MIESIECZNIE[rola];
  const p = DEF[rola].rdzen || !mies ? pensjaSztabu(cl(Math.round(jakosc), 1, 5), poziomKlubu) * DEF[rola].pensja
    : (mies * POZIOM_PLAC[cl(poziomKlubu - 1, 0, 8)] * (0.55 + 0.15 * cl(jakosc, 1, 5))) / 4.3;
  const f = forma === "zaMecz" ? 0.35 : forma === "dyzur" ? 0.25 : forma === "zlecenie" ? 0.75 : forma === "b2b" ? 1.1 : 1;
  return Math.max(forma === "zaMecz" || forma === "dyzur" ? 50 : 100, Math.round((p * f) / 10) * 10);
}


/** Smaczki osoby (deterministyczne z klucza). */
function smaczkiOsoby(rola: RolaPersonelu, c: CzlonekSztabu, los: Los, ctx: KontekstKlubu, sezon: number): Smaczek[] {
  const out: Smaczek[] = [];
  const lat = sezon - c.od;
  const K = c.plec === "K";
  const niskie = ctx.poziom >= 5;
  if (rola === "kierownik") {
    if (lat >= 25) out.push({ kod: "wierny", opis: `W klubie od ${c.od} r. — ${odm(lat, "rok", "lata", "lat")}, przeżył${K ? "a" : ""} ${Math.max(6, Math.round(lat / 1.6))} trenerów i trzy remonty szatni. Bez ${K ? "niej" : "niego"} nikt nie znajdzie kluczy do magazynu.` });
    out.push(los.z([
      { kod: "teczka", opis: "Teczka z kartami zawodników ma swój zapach i swoje miejsce — na tylnym siedzeniu autokaru, za kierowcą." },
      { kod: "buty", opis: "Zna rozmiar buta każdego zawodnika i numer telefonu do każdej matki juniora." },
      { kod: "kurtka", opis: "Na każdy mecz zakłada tę samą klubową kurtkę z sezonu awansu. Spłowiała, ale „szczęśliwa”." },
      { kod: "protokol", opis: "Protokół meczowy wypełnia długopisem z herbem — innym „nie da się”." },
    ]));
    if (niskie && los.szansa(0.4)) out.push({ kod: "pralka", opis: "Stroje pierze w domu — rodzina ma dość, ale pralka „jest już klubowa”." });
  }
  if (rola === "kitman") {
    const r = los.kilka([
      { kod: "rytual-kolejnosc", opis: "Koszulki rozwiesza w szatni zawsze od jedynki do jedenastki, rezerwowi osobno — nikt nie śmie zmienić kolejności." },
      { kod: "rytual-pilka", opis: "Do torby wkłada zawsze jedną piłkę z ostatniego wygranego meczu. Ta piłka nie wychodzi z torby." },
      { kod: "rytual-getry", opis: "W czasie serii bez porażki nie zmienia swojej czapki. Pranie czapki = koniec serii." },
      { kod: "rytual-kawa", opis: "Przed każdym meczem pije kawę z obtłuczonego kubka z herbem klubu. Kubek ma więcej lat niż połowa drużyny." },
      { kod: "rytual-korki", opis: "Wkręty do korków liczy dwa razy i układa na ręczniku jak chirurg narzędzia." },
    ], 2);
    out.push(...r);
  }
  if ((rola === "masazysta" || rola === "fizjo") && (niskie || los.szansa(0.25))) out.push({ kod: "gabka", opis: niskie ? "„Magiczna gąbka”: wiadro zimnej wody i gąbka — zawodnicy wstają po niej jak nowo narodzeni. Sędziowie już się nie dziwią." : "Ma swoją „magiczną gąbkę” w torbie medycznej — rzekomo jeszcze z czasów, gdy klub grał niżej." });
  if (rola === "analityk" && (c.atr.tech ?? 0) >= 11) out.push({ kod: "dron", opis: "Nagrywa treningi dronem (uprawnienia operatora i zgoda zarządcy obiektu) — z góry widać każdą dziurę w linii obrony." });
  if (rola === "analityk" && los.szansa(0.35)) out.push({ kod: "noce", opis: "Klipy rywala montuje nocami — odprawa ma być „na wczoraj”." });
  if (rola === "lekarz") {
    if ((c.atr.ostr ?? 10) >= 14) out.push({ kod: "saper", opis: "Ostrożny jak saper — nikogo nie wypuści na boisko za wcześnie, choćby trener prosił." });
    if (ctx.poziom >= 3 && los.szansa(0.5)) out.push({ kod: "sor", opis: "Na co dzień dyżuruje na SOR-ze w szpitalu powiatowym — na mecze przychodzi prosto po nocce." });
  }
  if (rola === "greenkeeper") out.push(los.z([
    { kod: "linijka", opis: "Wysokość trawy mierzy linijką: 26 mm na mecz, ani milimetra więcej." },
    { kod: "kratka", opis: "Kosi „w kratkę”, bo tak było za mistrzowskiego sezonu sprzed lat." },
    { kod: "kosiarka", opis: "Stara kosiarka odpala tylko u niego — reszta klubu nawet nie próbuje." },
  ]));
  if (rola === "slo") out.push({ kod: "mlyn", opis: "Zna po imieniu połowę młyna i telefon do każdego przewodnika grupy wyjazdowej." });
  if (rola === "dietetyk" && los.szansa(0.6)) out.push({ kod: "paczki", opis: "W Tłusty Czwartek próbował(a) zakazać pączków w szatni — prawie skończyło się buntem." });
  if (rola === "rzecznik") out.push({ kod: "telefon", opis: "Ma w telefonie numer do każdego lokalnego dziennikarza — i wie, któremu nie odbierać w niedzielę." });
  if (rola === "psycholog" && los.szansa(0.5)) out.push({ kod: "zeszyt", opis: "Prowadzi z bramkarzami „zeszyt dobrych interwencji” — po złym meczu czytają go razem." });
  if (rola === "skaut" || rola === "szefSkautingu") out.push({ kod: "kombi", opis: `Rocznie przejeżdża ${los.int(25, 60)} tys. km ${los.z(["starym kombi", "służbowym autem", "pociągami regionalnymi", "autem z zepsutym radiem"])} — termos z kawą zawsze na siedzeniu pasażera.` });
  if (rola === "asystent" && los.szansa(0.3)) out.push({ kod: "kapitan", opis: `Były kapitan klubu — kibice wciąż śpiewają ${K ? "jej" : "jego"} nazwisko przy rzutach rożnych.` });
  if (rola === "koordynatorAkademii" && los.szansa(0.5)) out.push({ kod: "orlik", opis: "Sam wozi pachołki na orlik, bo „trener dzieci nie może czekać na klucze”." });
  out.push(...smaczkiRozbudowy(rola, c, los, ctx.poziom, sezon, out.map((x) => x.kod), ctx.nazwa));
  return out;
}

/** Były bramkarz klubu dla trenera bramkarzy — z kroniki (legenda klubu) albo wygenerowany. */
function byliBramkarz(s: StanGry, c: CzlonekSztabu, ctx: KontekstKlubu, los: Los): Pick<CzlonekSztabu, "byly" | "imie" | "nazwisko" | "wiek" | "dna"> | null {
  const k = s.kluby[ctx.klubId];
  if (k) {
    try {
      const leg = legendyKlubu(s, k, faktyKlubu(s, k)).find((l) => l.poz === "BR");
      if (leg) {
        const wiek = s.sezon - leg.osoba.rokUr;
        if (wiek >= 38 && wiek <= 66 && los.szansa(0.75)) return { imie: leg.osoba.imie, nazwisko: leg.osoba.nazwisko, wiek, dna: leg.osoba.dna, byly: { klub: ctx.nazwa, pozycja: "BR", od: leg.od, do: leg.do, mecze: leg.mecze, legenda: true } };
      }
    } catch { /* kronika niedostępna */ }
  }
  if (!los.szansa(ctx.poziom >= 4 ? 0.6 : 0.35)) return null;
  const doR = s.sezon - los.int(3, Math.max(4, c.wiek - 34));
  const od = doR - los.int(4, 12);
  return { byly: { klub: ctx.nazwa, pozycja: "BR", od, do: doR, mecze: (doR - od) * los.int(14, 26) }, imie: c.imie, nazwisko: c.nazwisko, wiek: c.wiek, dna: c.dna };
}

/** Nowy członek sztabu z trwałego klucza. `jakosc` 1–5 (w puli szczebla). */
export function nowyCzlonek(s: StanGry, ctx: KontekstKlubu, rola: RolaPersonelu, klucz: string, o: { jakosc?: number; forma?: FormaUmowy; tylkoMecze?: boolean; kwMin?: number; kwMax?: number; zrodlo?: CzlonekSztabu["zrodlo"]; od?: number } = {}): CzlonekSztabu {
  const los = new Los("sztab", klucz);
  const d = DEF[rola];
  const sufit = ctx.poziom <= 2 ? 5 : ctx.poziom <= 4 ? 4 : ctx.poziom <= 6 ? 3 : 2;
  let jakosc = o.jakosc ?? cl(Math.round(1 + los.f() * sufit + 0.2), 1, sufit);
  let kw = kwZJakosci(rola, jakosc);
  if (o.kwMax != null && kw > o.kwMax) kw = o.kwMax;
  if (o.kwMin != null && kw < o.kwMin) { kw = o.kwMin; jakosc = Math.max(jakosc, 2 + Math.round(o.kwMin / 2)); }
  const wiek = los.int(d.wiek[0], d.wiek[1]);
  const plec: "M" | "K" = los.szansa(d.kobiety) ? "K" : "M";
  let os = nowaOsoba(los, `sztab:${klucz}`, { rokUr: s.sezon - wiek, plec, woj: ctx.woj, miasto: ctx.miasto });
  // sesja 7 (decyzja 23.12 wieczór): przy zatrudnieniu (narodziny osoby w grze) imię i nazwisko jedyne w świecie gry
  for (let p = 0; p < 16 && zajetaWSwiecie(s, os.imie, os.nazwisko); p++) os = nowaOsoba(new Los("sztab-wolne", klucz, p), `sztab:${klucz}#w${p}`, { rokUr: s.sezon - wiek, plec, woj: ctx.woj, miasto: ctx.miasto });
  let kraj: string | undefined, polski: number | undefined;
  const obcy = [0.16, 0.12, 0.07, 0.04, 0.02, 0.01, 0.01, 0, 0][cl(ctx.poziom - 1, 0, 8)] * (["kondycja", "analityk", "asystent", "asystent2", "bramkarzy", "skaut", "szefSkautingu"].includes(rola) ? 1.6 : 0.3);
  if (los.szansa(obcy)) {
    const pula = NARODOWOSCI.filter((x) => x.kraj !== "Polska" && (ctx.poziom <= 3 || ["Ukraina", "Słowacja", "Czechy", "Litwa"].includes(x.kraj)));
    const n = los.wazone(pula, (x) => x.waga);
    if (n && plec === "M") { os = { ...os, ...bezImiennika(los.z(n.imiona), los.z(n.nazwiska), () => los.z(n.imiona), () => los.z(n.nazwiska)) }; /* nie imiennik prawdziwej osoby */ kraj = n.kraj; polski = ["Ukraina", "Słowacja", "Czechy", "Białoruś"].includes(n.kraj) ? los.int(40, 90) : los.int(10, 70); }
  }
  const forma = o.forma ?? (ctx.poziom <= 2 ? "kontrakt" : ctx.poziom <= 4 ? "zlecenie" : "spolecznie");
  const od = o.od ?? s.sezon - los.int(0, Math.min(rola === "kierownik" ? 34 : 12, Math.max(0, wiek - 22)));
  const c: CzlonekSztabu = {
    id: `ps:${klucz}`, imie: os.imie, nazwisko: os.nazwisko, plec, wiek, dna: haszDna(`sztab:${klucz}`), ...(kraj ? { kraj, polski } : {}),
    rola, atr: atrybutyRoli(rola, jakosc, los), kw, pensja: pensjaRoli(rola, jakosc, ctx.poziom, forma), forma,
    umowaDo: forma === "kontrakt" || forma === "etat" || forma === "b2b" ? s.sezon + los.int(0, 2) : undefined,
    zadowolenie: los.int(55, 85), relacjaTrener: los.int(40, 70), od,
    urodziny: `${String(los.int(1, 28)).padStart(2, "0")}.${String(los.int(1, 12)).padStart(2, "0")}`,
    smaczki: [], zrodlo: o.zrodlo ?? "sztab", ...(o.tylkoMecze ? { tylkoMecze: true } : {}),
  };
  if (d.trener) { c.licencjaOd = s.sezon - los.int(0, 2); c.doszkalanie = los.int(0, 10); }
  if (rola === "bramkarzy") { const b = byliBramkarz(s, c, ctx, los); if (b) Object.assign(c, b); }
  c.smaczki = smaczkiOsoby(rola, c, los, ctx, s.sezon);
  return c;
}

/** Członek sztabu z istniejącego etatu `Klub.sztab` (ta sama osoba: id, imię, DNA, wiek, poziom). */
export function zPracownika(s: StanGry, ctx: KontekstKlubu, rola: RolaPersonelu, p: Pracownik): CzlonekSztabu {
  const klucz = p.id ?? `${p.imie}|${p.nazwisko}`;
  const los = new Los("sztab-p", klucz);
  const c = nowyCzlonek(s, ctx, rola, `p:${klucz}`, { jakosc: p.poziom, forma: p.kontraktTyp === "amator" ? "spolecznie" : p.kontraktTyp === "polprofesjonalny" ? "zlecenie" : "kontrakt" });
  const plec = /a$/.test(p.imie) && !/^(Kuba|Barnaba|Kosma)$/.test(p.imie) ? "K" : "M";
  Object.assign(c, { id: klucz, imie: p.imie, nazwisko: p.nazwisko, plec, wiek: p.wiek ?? c.wiek, dna: p.dna ?? c.dna, kraj: p.kraj, polski: p.polski, pensja: p.pensja, umowaDo: p.kontraktDo, kw: kwZJakosci(rola, p.poziom), od: s.sezon - Math.min(p.lata ?? 1, los.int(0, 6)) });
  if (c.byly && !c.byly.legenda) delete c.byly; // trener bramkarzy z rynku — nie wymyślamy przeszłości w klubie
  c.smaczki = c.smaczki.filter((x) => x.kod !== "bylyZawodnik");
  if (c.byly?.legenda) { c.byly = undefined; c.smaczki = c.smaczki.filter((x) => x.kod !== "wierny"); }
  // atrybuty dopasowane do gwiazdek etatu (spójność z dotychczasowymi efektami)
  for (let i = 0; i < 6 && poziomZAtr(c.atr) !== p.poziom; i++) { const d = p.poziom > poziomZAtr(c.atr) ? 1 : -1; for (const k of Object.keys(c.atr)) c.atr[k] = cl(c.atr[k] + d, 1, 20); }
  return c;
}

/** Członek sztabu z osoby „Życia klubu” (kierownik, lekarz, masażysta, kitman, gospodarz, rzecznik…) — ta sama twarz i nazwisko. */
export function zOsobyKlubu(s: StanGry, ctx: KontekstKlubu, rola: RolaPersonelu, o: OsobaKlubu, opcje: { forma: FormaUmowy; tylkoMecze?: boolean; kwMax: number; kwMin?: number }): CzlonekSztabu {
  const c = nowyCzlonek(s, ctx, rola, `z:${o.id}`, { ...opcje, od: o.od ?? s.sezon - 3, zrodlo: o.zrodlo === "rozmowy" ? "rozmowy" : "zycie" });
  Object.assign(c, { id: o.id, imie: o.imie, nazwisko: o.nazwisko, plec: o.plec, wiek: o.wiek, dna: o.dna, kraj: undefined, polski: undefined });
  // kierownik w niższych ligach to często człowiek-instytucja (30+ lat w klubie)
  if (rola === "kierownik" && ctx.poziom >= 4 && new Los("sztab-wierny", ctx.klubId).szansa(0.45)) c.od = Math.min(c.od, s.sezon - new Los("sztab-wierny-l", ctx.klubId).int(26, Math.max(27, Math.min(40, o.wiek - 20))));
  c.smaczki = smaczkiOsoby(rola, c, new Los("sztab-sm", o.id), ctx, s.sezon);
  return c;
}
