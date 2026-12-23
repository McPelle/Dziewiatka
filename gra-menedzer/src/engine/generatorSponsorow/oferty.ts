// Generator ofert sponsorskich — kompozycyjny i deterministyczny (klub, sezon, slot, licznik): firma (wymyślona, filtr marek),
// branża, źródło (agencja, firma wprost, lokalny przedsiębiorca, były zawodnik klubu, gmina, barter), kwota w realnych
// widełkach szczebla (atrakcyjność klubu: renoma, miejsce, frekwencja, zaufanie trybun, TV, regulamin miejsca na stroju),
// premie (awans, utrzymanie, puchar, Europa, frekwencja, mistrzostwo), klauzule (spadek, awans, etyczna, wyłączność, opcja),
// barter (paliwo, bus, catering, woda, samochód, usługi medyczne, druk programu, herbata), umowa sprzętowa, wymogi świadczeń.
import { firmaDuza, firmaLokalna } from "../generatorFinansow/firmy";
import { Los } from "../generatorSwiata/los";
import { mnoznikOferty } from "../generatorReklamStroju/wycena";
import { markaStrojowZPuli, nazwaPodejrzana, nazwaSponsoraGen } from "../poprawkiGracza/nazwySponsorow";
import type { Sponsor, SponsorTyp, StanGry } from "../types";
import { BRANZE, branzeDlaTypu, ocenaPrawna } from "./branze";
import { DLUGOSC, WIDELKI_GLOWNY, centralny, wagiZrodel, widelki } from "./szczebel";
import { dzienGry, mojKlub, osobaSponsora, stanSponsoringu, szczebelKlubu, zaokr } from "./stan";
import type { Barter, KodBranzy, OfertaSponsora, RodzajBarteru, SzczebelSponsorski, WarunkiUmowy, WymogiUmowy, ZrodloOferty } from "./typy";
import { imieINazwisko } from "../odmiana";
import { wlascicielKlubu } from "../generatorFinansow/budzet";
import { mnoznikGranicyUlgi, opisUlgi, podatekSponsora, podstawaUlgi, ulgaSponsora } from "../finanseRealia/ulga";
import { niedzialaDlaZysku } from "../dotacjeIUlgi"; // P91

const MAPA_LOKALNYCH: Record<string, KodBranzy> = {
  piekarnia: "piekarnia", transport: "logistyka", stolarstwo: "meble", budowlanka: "budownictwo", motoryzacja: "motoryzacja", rolnictwo: "rolnictwo",
  handel: "handel", gastronomia: "gastronomia", "usługi": "uslugi", instalacje: "uslugi", kamieniarstwo: "budownictwo", zdrowie: "farmacja",
};
const MAPA_DUZYCH: Record<string, KodBranzy> = {
  deweloper: "deweloper", "producent okien i drzwi": "okna", "firma logistyczna": "logistyka", "producent żywności": "spozywcza", "firma energetyczna": "energetyka",
  "producent maszyn rolniczych": "przemysl", "operator telekomunikacyjny": "telekom", "producent wody i napojów": "napoje", "firma informatyczna": "it", "producent mebli": "meble",
  "huta i przetwórstwo stali": "przemysl", "producent opakowań": "przemysl", "sieć hurtowni budowlanych": "budownictwo", "producent kosmetyków": "kosmetyki",
};
const SLOWA_BRANZ: [RegExp, KodBranzy][] = [
  [/logist|transport|sped|trans\b/i, "logistyka"], [/budow|dach|posadz|kruszyw|cegł|bud\b/i, "budownictwo"], [/energ|elektro|prąd|fotowolt/i, "energetyka"], [/okna|drzwi|stolark/i, "okna"],
  [/mebl/i, "meble"], [/agro|rol|sad|ogrod/i, "rolnictwo"], [/develop|invest|osiedl/i, "deweloper"], [/recykl/i, "recykling"], [/druk|opakow/i, "przemysl"],
  [/woda|napoj|soki|tłoczn/i, "napoje"], [/browar|piw/i, "piwo"], [/medycz|rehab|przychod|klinik|gabinet|fizjo/i, "medycyna"], [/apteka/i, "farmacja"],
  [/auto|opony|salon|moto/i, "motoryzacja"], [/paliw|stacja/i, "paliwa"], [/leasing|finans|kasa|faktoring|bank/i, "finanse"], [/ubezpiecz/i, "ubezpieczenia"],
  [/typy|zakłady|kupon|bet/i, "bukmacher"], [/radio|portal|tygodnik|telewiz|gazeta/i, "media"], [/fundacja|edukac|szkoła|przedszk/i, "edukacja"],
  [/piekarn/i, "piekarnia"], [/pizzer|restaur|karczma|bar\b|catering|gastro/i, "gastronomia"], [/market|hurtown|sklep|delikates/i, "handel"],
  [/gmina|urząd|dotacja|budżet|osir/i, "samorzad"], [/przew[oó]z|autokar|bus/i, "przewozy"], [/hotel|tour|turyst/i, "turystyka"],
];
/** Branża z nazwy (dla umów bez warunków — stare zapisy, umowy z innych modułów). */
export function branzaZNazwy(nazwa: string, typ: SponsorTyp): KodBranzy {
  if ((typ === "producent" || typ === "techniczny") && !/\s/.test(nazwa)) return "odziezSportowa";
  for (const [re, b] of SLOWA_BRANZ) if (re.test(nazwa)) return b;
  if (typ === "producent" || typ === "techniczny") return "odziezSportowa";
  if (typ === "bukmacher") return "bukmacher";
  const d = branzeDlaTypu(typ, false);
  return d[Math.floor(new Los("branza", nazwa).f() * d.length)];
}

/** Atrakcyjność klubu dla sponsora 0–1 (żywy stan gry). */
export function atrakcyjnosc(s: StanGry): { f: number; powody: string[] } {
  const k = mojKlub(s); if (!k) return { f: 0.3, powody: [] };
  const powody: string[] = [];
  let f = 0.15 + k.renoma * 0.45;
  const liga = s.ligi?.[k.poziom - 1];
  const n = liga?.kluby.length ?? 16;
  const st = stanSponsoringu(s);
  const msc = st.flagi.miejsce;
  if (msc) { const x = (n - msc) / Math.max(1, n - 1); f += (x - 0.5) * 0.2; if (x > 0.8) powody.push("klub w czołówce tabeli"); if (x < 0.2) powody.push("klub w strefie spadkowej"); }
  const frek = st.frekwencja.mecze ? st.frekwencja.suma / st.frekwencja.mecze : 0;
  if (frek && k.pojemnosc) { const z = frek / k.pojemnosc; f += (z - 0.5) * 0.12; if (z > 0.75) powody.push("pełne trybuny"); }
  const zauf = s.zaufanieKibicow ?? 60; f += (zauf - 60) / 400; if (zauf < 35) powody.push("napięcia z kibicami");
  if (s.europa && s.europa.faza === "w_toku") { f += 0.12; powody.push("gra w pucharach europejskich"); }
  if (s.tvRegion && s.tvRegion.sezon === s.sezon) f += 0.03;
  return { f: Math.max(0.02, Math.min(0.98, f)), powody };
}

function wybierzZrodlo(los: Los, sz: SzczebelSponsorski, typ: SponsorTyp): ZrodloOferty {
  if (typ === "producent" || typ === "techniczny") return centralny(sz) && los.szansa(0.4) ? "agencja" : "bezposrednio";
  if (typ === "bukmacher" || typ === "medialny") return "bezposrednio";
  const w = wagiZrodel(sz);
  if (typ !== "glowny") delete w.gmina;
  const lista = Object.entries(w) as [ZrodloOferty, number][];
  return los.wazone(lista, (x) => x[1])[0];
}

const OPIS_BARTERU: Record<RodzajBarteru, string> = {
  paliwo: "paliwo na wyjazdy (karta flotowa)", catering: "posiłki dla drużyny po meczach i treningach", bus: "autokar na mecze wyjazdowe", sprzet: "sprzęt treningowy i piłki",
  woda: "woda i napoje izotoniczne na mecze i treningi", materialy: "materiały budowlane na remont szatni", uslugiMedyczne: "badania i rehabilitacja zawodników", samochod: "samochód służbowy dla klubu",
  reklamaMedia: "kampania reklamowa klubu w mediach partnera", drukProgramu: "druk programu meczowego i plakatów", herbata: "herbata, kawa i kiełbaski dla drużyny po meczu",
};
function barterDla(los: Los, typ: SponsorTyp, branza: KodBranzy, sz: SzczebelSponsorski, kwota: number, czysty: boolean): Barter | undefined {
  let r: RodzajBarteru | undefined;
  if (typ === "przewoznik" || branza === "przewozy") r = "bus";
  else if (typ === "motoryzacyjny") r = branza === "paliwa" ? "paliwo" : "samochod";
  else if (typ === "napoje" || branza === "napoje") r = "woda";
  else if (typ === "medyczny" || branza === "medycyna") r = "uslugiMedyczne";
  else if (typ === "medialny" || branza === "media") r = "reklamaMedia";
  else if (branza === "paliwa") r = "paliwo";
  else if (branza === "gastronomia" || branza === "piekarnia") r = sz === "klasaB" || sz === "klasaA" ? "herbata" : "catering";
  else if (branza === "budownictwo") r = "materialy";
  else if (czysty || los.szansa(sz === "ekstraklasa" || sz === "liga1" ? 0.08 : sz === "liga2" || sz === "liga3" ? 0.25 : 0.45))
    r = los.z((["finanse", "ubezpieczenia", "it", "telekom", "edukacja", "media"].includes(branza) ? ["drukProgramu", "sprzet"] : branza === "logistyka" ? ["bus", "paliwo"] : branza === "handel" || branza === "spozywcza" ? ["catering", "woda", "sprzet"] : ["paliwo", "drukProgramu", "sprzet", "materialy"]) as RodzajBarteru[]);
  if (!r) return undefined;
  const [, gmax] = WIDELKI_GLOWNY[sz];
  const baza = czysty ? Math.max(300, gmax * (0.05 + los.f() * 0.15)) : Math.max(200, kwota * (0.1 + los.f() * 0.35));
  const wartosc = zaokr(Math.min(baza, gmax * 0.4));
  return { rodzaj: r, wartoscRoczna: wartosc, opis: OPIS_BARTERU[r] };
}

function wymogiDla(los: Los, s: StanGry, typ: SponsorTyp, sz: SzczebelSponsorski): WymogiUmowy {
  const k = mojKlub(s);
  const wysoko = sz === "ekstraklasa" || sz === "liga1";
  const kluczowy = typ === "glowny" || typ === "tytularny" || typ === "techniczny" || typ === "stadionowy";
  const idx = ["ekstraklasa", "liga1", "liga2", "liga3", "liga4", "liga5", "okregowa", "klasaA", "klasaB"].indexOf(sz);
  return {
    bandy: typ !== "producent" && (idx <= 5 || kluczowy || typ === "bandy"),
    program: idx <= 5 || los.szansa(0.3),
    socialMies: Math.max(0, Math.round((kluczowy ? 6 : 2) * (1 - idx * 0.09) + los.int(0, 2))),
    eventySezon: kluczowy ? Math.max(0, (wysoko ? 3 : 2) - Math.floor(idx / 3)) : (los.szansa(0.3) ? 1 : 0),
    wizytySezon: kluczowy ? (idx <= 3 ? 2 : 1) : los.szansa(0.25) ? 1 : 0,
    lozaVip: (k?.obiekty?.loze ?? 0) > 0 && kluczowy ? (wysoko ? 8 : 4) : 0,
    trening: typ === "treningowy" || (typ === "producent"),
  };
}

const AGENCJE_R = ["Arena", "Kontra", "Goal", "Prime", "Linia", "Pole", "Taktyka", "Centrum", "Forma", "Skrzydło"];

/** Wygeneruj jedną ofertę dla slotu `typ`. `klucz` czyni ofertę unikalną (licznik, dzień). */
export function generujOferte(s: StanGry, typ: SponsorTyp, klucz: string, o: { zrodlo?: ZrodloOferty; branza?: KodBranzy; konkurencja?: boolean; mnoznik?: number } = {}): OfertaSponsora {
  const k = mojKlub(s)!;
  const sz = szczebelKlubu(s);
  const los = new Los("oferta-sponsora", s.mojKlub, s.sezon, typ, klucz);
  const zrodlo = o.zrodlo ?? wybierzZrodlo(los, sz, typ);
  const lokalny = zrodlo === "lokalny" || zrodlo === "bylyZawodnik" || zrodlo === "barter" || zrodlo === "gmina";
  const uzyte = new Set((s.sponsorzy ?? []).map((x) => x.nazwa).concat(stanSponsoringu(s).oferty.map((x) => x.sponsor.nazwa)));
  // — firma i branża —
  let nazwa: string, firma: string | undefined, branza: KodBranzy = o.branza ?? los.z(branzeDlaTypu(typ, lokalny));
  let prezes: ReturnType<typeof osobaSponsora> | undefined;
  let opis = "";
  if (zrodlo === "gmina") {
    nazwa = `Gmina ${k.miasto}`; firma = `Urząd Gminy ${k.miasto}`; branza = "samorzad";
    opis = niedzialaDlaZysku(k) ? "dotacja celowa z otwartego konkursu ofert na rozwój sportu (logo gminy na koszulce, rozliczenie dotacji po sezonie)"
      : "umowa promocyjna miasta (zakup usług reklamowych) — dotację celową gmina daje tylko klubowi niedziałającemu dla zysku (art. 28 ust. 1 ustawy o sporcie)"; // P91
  } else if (lokalny && typ !== "producent" && typ !== "techniczny" && !["bukmacher", "medialny", "napoje", "medyczny", "finansowy", "akademia"].includes(typ)) {
    const f = firmaLokalna(s.mojKlub, typ, klucz);
    if (zrodlo === "bylyZawodnik") {
      prezes = osobaSponsora(s, `byly:${typ}:${klucz}`, "", "właściciel firmy, były zawodnik klubu", { bylyZawodnik: true });
      const wz = los.z(["Auto-Serwis", "Firma Budowlana", "Usługi Transportowe", "Hurtownia", "Stacja Kontroli Pojazdów", "Instalacje", "Zakład Stolarski"]);
      nazwa = `${wz} ${prezes.nazwisko}`; firma = nazwa; prezes.firma = nazwa;
      branza = branzaZNazwy(nazwa, typ);
      opis = `${imieINazwisko(prezes)} grał w klubie w młodości („tu się wychowałem, chcę oddać coś od siebie”)`;
    } else {
      nazwa = f.nazwa.replace(/\s+(sp\. z o\.o\.|s\.c\.|sp\.j\.)$/, ""); firma = f.nazwa; branza = MAPA_LOKALNYCH[f.branza] ?? branza;
      opis = zrodlo === "barter" ? "lokalna firma — pomoc rzeczowa zamiast pieniędzy" : "lokalna firma z miasta, właściciel chodzi na mecze";
    }
  } else if (typ === "producent" || typ === "techniczny" || typ === "napoje" || typ === "medyczny" || typ === "finansowy" || typ === "bukmacher" || typ === "medialny" || typ === "akademia" || los.szansa(0.5)) {
    nazwa = ((typ === "producent" || typ === "techniczny") && los.szansa(0.5) ? markaStrojowZPuli(uzyte, `oferta|${s.mojKlub}|${s.sezon}|${klucz}`) : null) // P2: katalog 100 marek strojów
      ?? nazwaSponsoraGen(typ === "techniczny" ? "producent" : typ, uzyte, `oferta|${s.mojKlub}|${s.sezon}|${klucz}`);
    branza = typ === "producent" || typ === "techniczny" ? "odziezSportowa" : typ === "bukmacher" ? "bukmacher" : (o.branza ?? branzaZNazwy(nazwa, typ));
    if (!branzeDlaTypu(typ, false).includes(branza) && BRANZE[branza].dlaTypow) branza = branzeDlaTypu(typ, false)[0];
    firma = `${nazwa} ${los.z(["sp. z o.o.", "S.A.", "sp. z o.o. sp.k."])}`;
    opis = zrodlo === "agencja" ? "" : "dział marketingu firmy zgłosił się sam";
  } else {
    let f = firmaDuza(s.mojKlub, typ, klucz);
    for (let i = 0; i < 6 && (nazwaPodejrzana(f.nazwa) || uzyte.has(f.nazwa)); i++) f = firmaDuza(s.mojKlub, typ, klucz, i);
    firma = f.nazwa; nazwa = f.nazwa.replace(/\s+(S\.A\.|sp\. z o\.o\.)$/, ""); branza = MAPA_DUZYCH[f.branza] ?? branza;
    opis = zrodlo === "agencja" ? "" : `${f.branza} z regionu`;
  }
  if (o.branza && (o.branza === "tyton" || o.branza === "alkoholMocny" || o.branza === "polityka" || o.branza === "bukmacherNielegalny")) {
    const R = nazwaSponsoraGen("producent", uzyte, `zakazana|${klucz}`);
    branza = o.branza;
    nazwa = o.branza === "tyton" ? `${R} Vapor` : o.branza === "alkoholMocny" ? `Gorzelnia ${R}` : o.branza === "polityka" ? `Komitet Wyborczy „Razem dla ${k.miasto}”` : `${R}Typ`;
    firma = nazwa;
  }
  if (!prezes && branza !== "samorzad") prezes = osobaSponsora(s, `prezes:${nazwa}`, firma ?? nazwa, lokalny ? "właściciel firmy" : "prezes zarządu");
  // — kwota —
  const [min, max] = widelki(sz, typ);
  const atr = atrakcyjnosc(s);
  let f = Math.pow(Math.max(0.02, Math.min(1, atr.f * (0.75 + los.f() * 0.5))), 1.6);
  if (lokalny && centralny(sz)) f *= 0.4;
  let kwota = min + (max - min) * f;
  kwota *= mnoznikOferty(s, typ).mnoznik * (o.mnoznik ?? 1);
  let czystyBarter = zrodlo === "barter" && (sz === "klasaB" || sz === "klasaA" || los.szansa(0.5));
  if (zrodlo === "barter" && !czystyBarter) kwota *= 0.35;
  if (zrodlo === "gmina") kwota = Math.max(kwota, min * 1.2);
  if (typ === "producent" || typ === "techniczny") kwota = max * f * 0.6; // umowa sprzętowa: głównie sprzęt, gotówka mała albo zero
  kwota = czystyBarter ? 0 : zaokr(Math.max(min, Math.min(max, kwota)));
  if (kwota === 0 && !czystyBarter && sz === "klasaB") czystyBarter = true;
  // — długość —
  const [d1, d2] = DLUGOSC[sz];
  const dl = zrodlo === "gmina" ? 1 : los.int(d1, d2);
  // — premie i klauzule —
  const premie: WarunkiUmowy["premie"] = {};
  const kp = (a: number, b: number) => zaokr(Math.max(kwota, min) * (a + los.f() * (b - a)));
  if (kwota > 0 || zrodlo === "bylyZawodnik") {
    if (k.poziom > 1 && los.szansa(0.6)) premie.awans = kp(0.2, 0.5);
    if (los.szansa(sz === "ekstraklasa" ? 0.35 : 0.2)) premie.utrzymanie = kp(0.08, 0.2);
    if (los.szansa(0.3)) premie.puchar = kp(0.08, 0.25);
    if (sz === "ekstraklasa" && los.szansa(0.5)) premie.europa = kp(0.1, 0.3);
    if (sz === "ekstraklasa" && los.szansa(0.25)) premie.mistrzostwo = kp(0.2, 0.5);
    if (k.pojemnosc >= 500 && los.szansa(0.3)) premie.frekwencja = { prog: Math.round(k.pojemnosc * (0.55 + los.f() * 0.25) / 50) * 50, kwota: kp(0.04, 0.12) };
  }
  const duza = !lokalny; // lokalny obejmuje też gminę
  const klauzule: WarunkiUmowy["klauzule"] = {
    spadekObnizka: los.szansa(centralny(sz) ? 0.7 : 0.3) ? Math.round((0.2 + los.f() * 0.3) * 20) / 20 : undefined,
    awansPodwyzka: k.poziom > 1 && los.szansa(0.35) ? Math.round((0.2 + los.f() * 0.4) * 20) / 20 : undefined,
    skandal: los.szansa(duza ? 0.9 : 0.3),
    wylacznosc: ["glowny", "bukmacher", "finansowy", "napoje", "motoryzacyjny", "techniczny"].includes(typ) && los.szansa(duza ? 0.6 : 0.2),
    opcjaPrzedluzenia: los.szansa(0.3),
  };
  const barter = zrodlo === "gmina" ? undefined : barterDla(los, typ, branza, sz, kwota, czystyBarter);
  const komplety = { ekstraklasa: 1500, liga1: 800, liga2: 500, liga3: 300, liga4: 150, liga5: 100, okregowa: 80, klasaA: 50, klasaB: 30 }[sz];
  const sprzet = typ === "producent" || typ === "techniczny" ? { wartoscRoczna: zaokr(WIDELKI_GLOWNY[sz][1] * (0.05 + atr.f * 0.25) * (0.8 + los.f() * 0.4)), komplety } : undefined;
  const agencja = zrodlo === "agencja" ? { nazwa: `${los.z(AGENCJE_R)} Sport Marketing`, prowizja: Math.round((0.1 + los.f() * 0.1) * 100) / 100 } : undefined;
  const licencjaMF = branza === "bukmacher" ? `zezwolenie MF nr ${los.int(10, 99)}/${s.sezon - los.int(1, 6)}` : undefined;
  const st = stanSponsoringu(s);
  const id = `of${s.sezon}-${++st.licznik}`;
  const umowa: WarunkiUmowy = {
    id: `u${s.sezon}-${st.licznik}`, branza, firma, wielkosc: branza === "samorzad" ? "srednia" : lokalny ? (los.szansa(0.6) ? "mikro" : "mala") : sz === "ekstraklasa" || sz === "liga1" ? "duza" : "srednia",
    kwotaStala: kwota, premie, klauzule, barter, sprzet, wymogi: wymogiDla(los, s, typ, sz), agencja, licencjaMF, zrodlo,
    podpisano: { sezon: s.sezon, dzien: dzienGry(s) }, satysfakcja: zrodlo === "bylyZawodnik" ? 75 : lokalny ? 68 : 62, prezesId: prezes?.id, odSezonu: s.sezon,
  };
  const sponsor: Sponsor & { umowa: WarunkiUmowy } = { nazwa, wartosc: kwota, typ, sezonDo: s.sezon + dl - 1 + (s.koniecSezonu ? 1 : 0), umowa };
  if (zrodlo === "bylyZawodnik" || (lokalny && typ === "glowny" && sz !== "ekstraklasa")) sponsor.patron = zrodlo === "bylyZawodnik";
  // stare premie (cel sezonu) — dla zgodności z rozliczeniem w sezon.ts: najważniejsza premia jako sp.premia
  if (premie.awans) sponsor.premia = { cel: "awans", kwota: premie.awans };
  else if (premie.utrzymanie) sponsor.premia = { cel: "utrzymanie", kwota: premie.utrzymanie };
  else if (premie.puchar) sponsor.premia = { cel: "puchar", kwota: premie.puchar };
  // 2.1.19 P81: ulga sponsoringowa (CIT art. 18ee / PIT art. 26ha) — realny koszt sponsora niższy, więc może dołożyć więcej
  const ulga = ulgaSponsora(kwota, podatekSponsora(umowa.wielkosc, branza === "samorzad"), podstawaUlgi(k, wlascicielKlubu(k)));
  umowa.ulga = { pkt: ulga.pkt, podatek: ulga.podatek, oszczednosc: ulga.oszczednosc };
  const prawo = ocenaPrawna(branza, { typ, licencjaMF });
  const agencjaTxt = agencja ? `oferta przez agencję ${agencja.nazwa} (prowizja ${Math.round(agencja.prowizja * 100)}%)` : "";
  return {
    id, sponsor, opis: [agencjaTxt, opis, kwota > 0 ? opisUlgi(ulga, kwota) : ""].filter(Boolean).join(" · "), wazna: dzienGry(s) + (o.konkurencja ? 10 : los.int(10, 21)), runda: 0,
    cierpliwosc: zrodlo === "agencja" ? 3 : lokalny ? 1 + (los.szansa(0.5) ? 1 : 0) : 2, granica: (1 + (0.05 + atr.f * 0.3) * (0.6 + los.f() * 0.8)) * mnoznikGranicyUlgi(ulga),
    kwotaWyjsciowa: kwota, status: "otwarta", blokada: prawo.zakaz ?? undefined, konkurencja: o.konkurencja,
  };
}

/** Warunki dla umowy bez nich (stare zapisy, sponsorzy startowi, odnowienia w sezon.ts, umowy z innych modułów). */
export function warunkiDomyslne(s: StanGry, sp: Sponsor): WarunkiUmowy {
  const sz = szczebelKlubu(s);
  const los = new Los("warunki", s.mojKlub, sp.nazwa, sp.typ);
  let branza: KodBranzy = /^(Dotacja —|Budżet Gminy|Urząd|Gmina|OSiR|Gminny)/.test(sp.nazwa) ? "samorzad" : branzaZNazwy(sp.nazwa, sp.typ);
  // stare umowy z zapisu: bukmacher/piwo na stroju młodzieży byłby nielegalny — traktujemy jako usługi
  if ((sp.typ === "akademia" || sp.typ === "treningowy") && (branza === "bukmacher" || branza === "piwo")) branza = "uslugi";
  const lokalny = sp.patron || !centralny(sz);
  const premie: WarunkiUmowy["premie"] = {};
  if (sp.premia) premie[sp.premia.cel === "podium" ? "puchar" : sp.premia.cel] = sp.premia.kwota;
  const st = stanSponsoringu(s);
  return {
    id: `u${s.sezon}-${++st.licznik}`, branza, wielkosc: branza === "samorzad" ? "srednia" : lokalny ? "mala" : "srednia", kwotaStala: sp.wartosc, premie,
    klauzule: { spadekObnizka: centralny(sz) && los.szansa(0.5) ? 0.3 : undefined, skandal: !lokalny },
    barter: sp.typ === "przewoznik" ? { rodzaj: "bus", wartoscRoczna: zaokr(Math.max(500, sp.wartosc * 0.5)), opis: OPIS_BARTERU.bus } : undefined,
    sprzet: sp.typ === "producent" || sp.typ === "techniczny" ? { wartoscRoczna: zaokr(WIDELKI_GLOWNY[sz][1] * 0.08), komplety: 100 } : undefined,
    wymogi: wymogiDla(los, s, sp.typ, sz), licencjaMF: branza === "bukmacher" ? `zezwolenie MF nr ${los.int(10, 99)}/${s.sezon - los.int(1, 6)}` : undefined, zrodlo: "start", podpisano: { sezon: s.sezon, dzien: dzienGry(s) }, satysfakcja: 62,
    odSezonu: s.sezon - (sp.patron ? los.int(2, 12) : los.int(0, 2)),
  };
}
