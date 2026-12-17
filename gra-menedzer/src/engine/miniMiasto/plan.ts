// GENERATOR „MINI-MIASTA” WOKÓŁ STADIONU (czysta logika, bez three.js) — prośby gracza #17, #416, #563, #1026:
// parkingi, kasy, bramy i kołowroty, gastronomia, sklep kibica, sanitariaty, strefa kibica, muzeum, hotel, służby dnia meczowego
// i — w niższych ligach (IV liga → klasa C) — prawdziwe otoczenie boiska: stolik „kasy” z działaczem, banery lokalnych firm na
// płocie i maty za bramkami, toi-toi, rowery i auta na trawie, gablota z ogłoszeniami, malowarka do linii, kosiarka, juniorskie
// bramki przy płocie, wiata dla kibiców.
// Wejście: klub (szczebel, pojemność, poziomy obiektów z ekranu Stadion → „Rozbudowa”), województwo, frekwencja dnia meczowego.
// Poziom obiektu = max(poziom zbudowany przez gracza, minimum wynikające ze szczebla i wielkości obiektu) — klub Ekstraklasy
// zawsze ma kasy i parking, nawet jeśli w grze nikt ich nie „rozbudował”; rozbudowa gracza dokłada kolejne elementy.
// Deterministyczne z DNA obiektu (nazwa klubu) — każdy stadion ma inny układ, nazwy budek, kolory i rozmieszczenie.
// Realia (polskie przepisy i zwyczaje, źródła tylko tutaj, nigdy w UI):
//   • ustawa z 20.03.2009 o bezpieczeństwie imprez masowych: impreza masowa = stadion udostępniający ≥ 1000 miejsc →
//     identyfikacja osób przy wejściu (kołowroty z czytnikiem), służby porządkowe, zabezpieczenie medyczne (karetka),
//     sprzedaż piwa tylko do 3,5% alkoholu i tylko za zgodą wójta/burmistrza (art. 8a); poniżej 1000 miejsc — porządkowi klubu;
//     stąd zwyczaj klubów niższych lig: „udostępniamy 999 miejsc”;
//   • Podręcznik licencyjny PZPN (Ekstraklasa / I liga) i UEFA Stadium Infrastructure Regulations: osobne wejście, kasa
//     i parking dla kibiców gości (sektor gości), miejsce dla wozów transmisyjnych (OB vans), parking dla autokarów drużyn,
//     punkt pierwszej pomocy, depozyt przedmiotów niedozwolonych;
//   • wytyczne bezpieczeństwa stadionów (Green Guide): kołowrót przepuszcza ok. 660 osób na godzinę.
import type { Klub } from "../types";
import { haszDna, losDna } from "../dna";

export type SkalaObiektu = "boisko" | "male" | "srednie" | "duze" | "arena";
export type RodzajGastro = "grill" | "budka" | "foodtruck" | "kiosk" | "piwo" | "kawa" | "lody" | "regionalne";
export interface PunktGastro { rodzaj: RodzajGastro; nazwa: string; menu: string; kolor: string }
export interface ParkingPlan { nazwa: string; dla: "kibice" | "vip" | "goscie" | "autokary" | "media"; miejsc: number; nawierzchnia: "trawa" | "szuter" | "plyty" | "asfalt" | "wielopoziomowy" }
export interface BramaPlan { nr: string; dla: "gospodarze" | "goscie" | "vip" | "media" | "rodzinna" | "furtka"; kolowroty: number }
export interface SluzbyPlan { karetki: number; radiowozy: number; furgonetkiPolicji: number; strazPozarna: boolean; wozyTV: number; autokarGosci: boolean; autokaryKibicowGosci: number }
/** Otoczenie boiska w niższych ligach (IV liga → klasa C). */
export interface NizszePlan {
  kasaStolik: boolean; bilet: string; banery: string[]; maty: string[]; toiToi: number; rowery: number; autaNaTrawie: number;
  gablota: boolean; malowarka: boolean; kosiarka: "traktorek" | "spalinowa" | null; bramkiJuniorskie: number; wiataKibicow: boolean;
  lawkiKibicow: number; beczkaWody: boolean; tablicaRecznaPrzyKasie: boolean;
}
export interface PlanMiniMiasta {
  skala: SkalaObiektu; masowa: boolean; meczowy: boolean;
  /** efektywne poziomy obiektów 0–5 */ poziomy: { parking: number; kasy: number; gastronomia: number; sklep: number; toalety: number; strefaKibica: number; muzeum: number; hotel: number };
  bramy: BramaPlan[]; kasy: number; kasaGosci: boolean; kolowroty: number;
  parkingi: ParkingPlan[]; zajetoscParkingu: number;
  gastronomia: PunktGastro[];
  sklep: null | { rodzaj: "stolik" | "kontener" | "pawilon" | "sklep" | "megastore"; nazwa: string };
  toalety: { toiToi: number; pawilon: boolean };
  strefaKibica: null | { namiot: boolean; scena: boolean; dmuchaniec: boolean; radarStrzalu: boolean; stoiskoAkademii: boolean; telebim: boolean };
  muzeum: boolean; hotel: boolean; punktMedyczny: boolean; punktInfo: boolean; depozyt: boolean; stojakiRowerowe: number;
  sluzby: SluzbyPlan;
  nizsze: NizszePlan | null;
  /** do legendy na ekranie stadionu: co jest, co przybędzie z rozbudową */ legenda: { nazwa: string; jest: boolean; wymog?: string }[];
  ciekawostki: string[];
}

export interface WejscieMiniMiasta {
  klub: Pick<Klub, "nazwa" | "poziom" | "pojemnosc" | "obiekty"> & { miasto?: string; woj?: string };
  /** frekwencja dnia meczowego (0 = zwykły dzień, podgląd stadionu) */ widzowie?: number;
  /** mecz podwyższonego ryzyka (derby, kibice gości) — więcej policji */ ryzyko?: boolean;
  /** kibice gości na meczu */ goscie?: number;
}

export const skalaObiektu = (poj: number): SkalaObiektu => (poj < 300 ? "boisko" : poj < 1500 ? "male" : poj < 8000 ? "srednie" : poj < 25000 ? "duze" : "arena");

/** Minimalne poziomy obiektów wynikające ze szczebla i wielkości (bez tego Lech Poznań nie miałby kas). */
function minimum(poziom: number, poj: number): PlanMiniMiasta["poziomy"] {
  const t: [number, number, number, number, number, number][] = [ // parking, kasy, gastronomia, sklep, toalety, strefaKibica
    [3, 3, 3, 3, 3, 2], [2, 2, 2, 2, 2, 1], [1, 2, 2, 1, 2, 0], [1, 1, 1, 1, 1, 0], [1, 1, 1, 0, 1, 0], [0, 0, 1, 0, 1, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0],
  ];
  const [pa, ka, ga, sk, to, st] = t[Math.max(0, Math.min(8, poziom - 1))];
  const duzy = poj >= 20000 ? 1 : 0;
  const c = (x: number) => Math.max(0, Math.min(5, x));
  return { parking: c(pa + duzy), kasy: c(ka + duzy), gastronomia: c(ga + duzy), sklep: c(sk), toalety: c(to + duzy), strefaKibica: c(st + (poj >= 30000 ? 1 : 0)), muzeum: poziom <= 1 && poj >= 15000 ? 1 : 0, hotel: 0 };
}

const BRANZE_NIZSZE = ["Piekarnia", "Auto-Serwis", "Hurtownia Budowlana", "Masarnia", "Usługi Transportowe", "Stacja Kontroli Pojazdów", "Zakład Stolarski", "Kwiaciarnia", "Sklep Spożywczy",
  "Agroturystyka", "Tartak", "Wulkanizacja", "Usługi Koparką", "Biuro Rachunkowe", "Ubezpieczenia", "Okna i Drzwi", "Pizzeria", "Gospodarstwo Sadownicze", "Ferma Drobiu", "Kamieniarstwo",
  "Mechanika Pojazdowa", "Myjnia", "Hydraulika", "Elektroinstalacje", "Dachy", "Skup Zbóż", "Pasieka", "Kebab", "Sklep Rolniczy", "Drogeria", "Weterynarz", "Szkoła Jazdy"];
const NAZWISKA = ["Nowak", "Wójcik", "Mazur", "Krawczyk", "Kaczmarek", "Zając", "Król", "Wieczorek", "Wróbel", "Stępień", "Dudek", "Pawlak", "Sikora", "Baran", "Duda", "Szewczyk",
  "Tomaszewski", "Pietrzak", "Marciniak", "Wróblewski", "Zalewski", "Jakubowski", "Jasiński", "Sadowski", "Bąk", "Czarnecki", "Kubiak", "Wilk", "Lis", "Kołodziej", "Kamiński", "Leśniak"];
const SKROTY = ["PHU", "PPHU", "FHU", "Sp. z o.o.", "s.c.", "", "", ""];
/** Wymyślone lokalne firmy z banerów (nie powtarzają się w obrębie stadionu). */
export function firmyLokalne(nazwaKlubu: string, miasto: string, ile: number): string[] {
  const r = losDna(haszDna("banery-nizsze:" + nazwaKlubu)), wyn = new Set<string>(), branze = new Set<string>();
  for (let i = 0; wyn.size < ile && i < ile * 8; i++) {
    const b = BRANZE_NIZSZE[Math.floor(r() * BRANZE_NIZSZE.length)], n = NAZWISKA[Math.floor(r() * NAZWISKA.length)], s = SKROTY[Math.floor(r() * SKROTY.length)], f = r();
    if (branze.has(b) && i < ile * 4) continue; // najpierw różne branże — jak na prawdziwym płocie
    let t = (f < 0.35 ? `${s} ${b} ${n}` : f < 0.6 && miasto ? `${b} ${miasto}` : f < 0.8 ? `${b} „${n.toUpperCase()}”` : `${n} i Syn — ${b}`).trim();
    if (t.length > 30) t = `${b} ${n}`; // długa nazwa nie mieści się na banerze 3 × 1 m
    branze.add(b); wyn.add(t);
  }
  return [...wyn];
}

const GASTRO_NAZWY: Record<RodzajGastro, string[]> = {
  grill: ["Grill pod Trybuną", "Kiełbaska u Prezesa", "Grill Kibica", "Ruszt", "Swojski Grill"],
  budka: ["Bufet", "Zapiekanki", "Hot-dog", "Frytki Belgijskie", "Bar Przerwa", "Pajda ze Smalcem"],
  foodtruck: ["Burger Bus", "Food Truck „Kanonier”", "Kebab na Kółkach", "Frytkobus", "Pierogarnia Mobilna", "Truck z Zapiekankami"],
  kiosk: ["Kiosk Kibica", "Bar Sektor", "Przekąski", "Napoje i Przekąski", "Bistro Trybuna"],
  piwo: ["Piwo (do 3,5%)", "Beczka Kibica", "Bar Piwny"],
  kawa: ["Kawa i Herbata", "Gorąca Czekolada", "Kawiarenka Przy Bramie"],
  lody: ["Lody i Gofry", "Gofry", "Lodziarnia"],
  regionalne: ["Regionalne Specjały"],
};
const MENU: Record<RodzajGastro, string[]> = {
  grill: ["kiełbasa z grilla, kaszanka, chleb, musztarda", "karkówka, kiełbasa, ogórek kiszony", "kiełbaska z grilla i napoje"],
  budka: ["zapiekanki, hot-dogi, napoje", "frytki, nuggetsy, napoje", "pajda ze smalcem i ogórkiem, herbata"],
  foodtruck: ["burgery, frytki", "kebab, frytki, napoje", "pierogi ruskie i z mięsem", "zapiekanki z pieczarkami"],
  kiosk: ["napoje, chipsy, paluszki, pestki", "woda, napoje, batony, pestki słonecznika"],
  piwo: ["piwo do 3,5% — tylko dla dorosłych, za zgodą gminy"],
  kawa: ["kawa, herbata, gorąca czekolada", "herbata z cytryną, kawa z ekspresu"],
  lody: ["lody, gofry z bitą śmietaną", "gofry, lody włoskie"],
  regionalne: ["specjały regionu"],
};
/** Lokalny przysmak przy stadionie wg województwa (zwyczaje, nie przepis). */
const REGIONALNE: Record<string, [string, string]> = {
  malopolskie: ["Oscypki z Grilla", "oscypek z żurawiną, kwaśnica"], slaskie: ["Krupnioki", "krupniok z grilla, chleb, musztarda"], wielkopolskie: ["Pyry z Gzikiem", "pyry z gzikiem, kiełbasa"],
  podlaskie: ["Babka Ziemniaczana", "babka i kiszka ziemniaczana"], pomorskie: ["Rybka z Frytkami", "dorsz z frytkami"], zachodniopomorskie: ["Smażalnia", "ryba z frytkami"],
  podkarpackie: ["Proziaki", "proziaki z masłem czosnkowym"], lubelskie: ["Cebularze", "cebularze lubelskie, herbata"], lodzkie: ["Zalewajka", "zalewajka, kiełbasa"], swietokrzyskie: ["Prazoki", "prażoki, kiełbasa"],
};
const normWoj = (w?: string) => (w ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/[^a-z]/g, "");

/** Plan mini-miasta stadionu. Czysta funkcja: ten sam klub, poziomy obiektów i dzień → ten sam plan. */
export function planMiniMiasta(w: WejscieMiniMiasta): PlanMiniMiasta {
  const { klub } = w; const poj = Math.max(0, klub.pojemnosc ?? 0), p = klub.poziom;
  const r = losDna(haszDna("mini-miasto:" + klub.nazwa));
  const skala = skalaObiektu(poj), widzowie = Math.max(0, Math.round(w.widzowie ?? 0)), meczowy = widzowie > 0;
  const masowa = poj >= 1000 && p <= 5; // niższe ligi z dużym obiektem i tak „udostępniają 999 miejsc”
  const ob = klub.obiekty ?? ({} as Klub["obiekty"]), min = minimum(p, poj);
  const pz = (k: keyof PlanMiniMiasta["poziomy"]) => Math.max(min[k], Math.max(0, Math.min(5, (ob as unknown as Record<string, number | undefined>)[k] ?? 0)));
  const poziomy: PlanMiniMiasta["poziomy"] = { parking: pz("parking"), kasy: pz("kasy"), gastronomia: pz("gastronomia"), sklep: pz("sklep"), toalety: pz("toalety"), strefaKibica: pz("strefaKibica"), muzeum: pz("muzeum"), hotel: pz("hotel") };
  const ciek: string[] = [], legenda: PlanMiniMiasta["legenda"] = [];
  const SK = { boisko: 0, male: 1, srednie: 2, duze: 3, arena: 4 }[skala];

  // ——— bramy, kasy, kołowroty ———
  const kolowroty = masowa && p <= 3 ? Math.max(4, Math.ceil(poj / 660 / 1.5)) : masowa ? Math.max(2, Math.ceil(poj / 1500)) : 0; // wejście w ~1,5 h przed meczem
  const ileBram = SK === 0 ? 1 : SK === 1 ? 1 + (r() < 0.5 ? 1 : 0) : SK === 2 ? 2 + Math.floor(r() * 2) : SK === 3 ? 4 + Math.floor(r() * 3) : 8 + Math.floor(r() * 5);
  const bramy: BramaPlan[] = [];
  const naBrame = (n: number) => Math.max(0, Math.round(kolowroty / Math.max(1, n)));
  if (SK === 0) bramy.push({ nr: "", dla: "furtka", kolowroty: 0 });
  else for (let i = 0; i < ileBram; i++) bramy.push({ nr: String(i + 1), dla: i === 0 && SK >= 3 ? "vip" : i === 1 && SK >= 3 && r() < 0.6 ? "rodzinna" : "gospodarze", kolowroty: naBrame(ileBram + (masowa ? 1 : 0)) });
  const kasaGosci = masowa;
  if (masowa) bramy.push({ nr: SK >= 3 ? String(ileBram + 1) : "G", dla: "goscie", kolowroty: Math.max(2, Math.round(kolowroty * 0.1)) });
  if (SK >= 3) bramy.push({ nr: "M", dla: "media", kolowroty: 0 });
  const kasy = SK === 0 ? 0 : Math.max(1, Math.round((SK === 1 ? 1 : SK === 2 ? 2 : SK === 3 ? 4 : 8) * (0.6 + poziomy.kasy * 0.2)));
  if (masowa) ciek.push("Mecz na stadionie z co najmniej tysiącem udostępnionych miejsc to impreza masowa: bilet imienny, kołowroty z czytnikiem i stewardzi przy każdej bramie.");
  if (kolowroty) ciek.push(`Kołowroty: ${kolowroty}. Jeden przepuszcza ok. 660 osób na godzinę — dlatego bramy otwiera się półtorej godziny przed meczem.`);
  if (!masowa && poj >= 1000) ciek.push("Klub udostępnia najwyżej 999 miejsc — przy tysiącu mecz byłby imprezą masową i wymagałby licencjonowanej ochrony.");
  if (kasaGosci) ciek.push("Kibice gości mają osobną kasę, bramę i parking — prosto do swojego sektora, bez przechodzenia obok młyna gospodarzy.");

  // ——— parkingi ———
  const bazaMiejsc = [16, 45, 220, 800, 2200][SK], mnoz = 0.55 + poziomy.parking * 0.22;
  const parkingi: ParkingPlan[] = [];
  const naw: ParkingPlan["nawierzchnia"] = poziomy.parking >= 5 ? "wielopoziomowy" : poziomy.parking >= 3 ? "asfalt" : poziomy.parking >= 2 ? "plyty" : poziomy.parking >= 1 ? "szuter" : "trawa";
  const glowny = Math.round(bazaMiejsc * mnoz);
  parkingi.push({ nazwa: SK === 0 ? "Plac przy boisku" : "P1", dla: "kibice", miejsc: glowny, nawierzchnia: naw === "wielopoziomowy" && SK < 3 ? "asfalt" : naw });
  if (SK >= 2 && poziomy.parking >= 2) parkingi.push({ nazwa: "P2", dla: "kibice", miejsc: Math.round(glowny * 0.6), nawierzchnia: naw === "wielopoziomowy" ? "asfalt" : naw });
  if (SK >= 3 || (SK === 2 && p <= 3)) parkingi.push({ nazwa: "VIP", dla: "vip", miejsc: Math.round(20 + SK * 25 + poziomy.parking * 10), nawierzchnia: "asfalt" });
  if (masowa) parkingi.push({ nazwa: "Goście", dla: "goscie", miejsc: Math.round(10 + SK * 20), nawierzchnia: SK >= 3 ? "asfalt" : "szuter" });
  if (p <= 5 && SK >= 1) parkingi.push({ nazwa: "Autokary", dla: "autokary", miejsc: SK >= 3 ? 6 : 2, nawierzchnia: SK >= 2 ? "asfalt" : "szuter" });
  if (p <= 2 || (p === 3 && SK >= 2)) parkingi.push({ nazwa: "Wozy TV", dla: "media", miejsc: p <= 1 ? 6 : 3, nawierzchnia: "asfalt" });
  const zajetoscParkingu = meczowy ? Math.min(1, 0.35 + (widzowie / Math.max(1, poj)) * 0.75) : 0.08 + r() * 0.12;
  if (parkingi.some((x) => x.dla === "media")) ciek.push("Za trybuną główną stoi plac dla wozów transmisyjnych — bez niego nie ma licencji na transmisje.");

  // ——— gastronomia ———
  const ileGastro = SK === 0 ? (p <= 8 && r() < 0.7 ? 1 : 0) : Math.round([1, 1.5, 3, 7, 14][SK] * (0.5 + poziomy.gastronomia * 0.3));
  const gastronomia: PunktGastro[] = [];
  const reg = REGIONALNE[normWoj(klub.woj)];
  const kolory = ["#c8102e", "#1d3f94", "#2f8a3a", "#f2c230", "#e8732a", "#6a2f8a", "#13808a", "#5a3a2a"];
  const uzyte = new Set<string>();
  for (let i = 0; i < ileGastro; i++) {
    let rodz: RodzajGastro;
    if (SK <= 1) rodz = i === 0 ? "grill" : r() < 0.5 ? "budka" : "kawa";
    else { const x = r(); rodz = i === 0 ? "grill" : reg && i === 2 ? "regionalne" : masowa && p <= 3 && i === 3 ? "piwo" : x < 0.3 ? "foodtruck" : x < 0.55 ? "budka" : x < 0.75 ? "kiosk" : x < 0.9 ? "kawa" : "lody"; }
    if (rodz === "regionalne" && reg) { if (uzyte.has(reg[0])) rodz = "budka"; else { uzyte.add(reg[0]); gastronomia.push({ rodzaj: rodz, nazwa: reg[0], menu: reg[1], kolor: kolory[Math.floor(r() * kolory.length)] }); continue; } }
    const pula = GASTRO_NAZWY[rodz]; let nazwa = pula[Math.floor(r() * pula.length)];
    for (let k = 0; uzyte.has(nazwa) && k < pula.length; k++) nazwa = pula[(pula.indexOf(nazwa) + 1) % pula.length];
    if (uzyte.has(nazwa)) { const baza = nazwa; for (const n of ["II", "III", "IV", "V", "VI", "VII", "VIII"]) if (!uzyte.has(nazwa = `${baza} ${n}`)) break; } // druga budka tej samej sieci
    uzyte.add(nazwa);
    gastronomia.push({ rodzaj: rodz, nazwa, menu: MENU[rodz][Math.floor(r() * MENU[rodz].length)], kolor: kolory[Math.floor(r() * kolory.length)] });
  }
  if (gastronomia.some((g) => g.rodzaj === "piwo")) ciek.push("Piwo na stadionie tylko do 3,5% alkoholu i tylko za zgodą wójta lub burmistrza — przy meczu podwyższonego ryzyka zgody nie ma.");
  if (gastronomia.some((g) => g.rodzaj === "regionalne")) ciek.push(`Przy bramie budka z regionalnym przysmakiem: ${gastronomia.find((g) => g.rodzaj === "regionalne")!.menu}.`);

  // ——— sklep, sanitariaty, strefa kibica, muzeum, hotel ———
  const sk = poziomy.sklep;
  const sklep: PlanMiniMiasta["sklep"] = sk >= 4 ? { rodzaj: "megastore", nazwa: "Megastore klubowy" } : sk === 3 ? { rodzaj: "sklep", nazwa: "Sklep kibica" } : sk === 2 ? { rodzaj: "pawilon", nazwa: "Sklep kibica" }
    : sk === 1 ? { rodzaj: "kontener", nazwa: "Sklep kibica" } : p <= 6 && SK >= 1 && r() < 0.55 ? { rodzaj: "stolik", nazwa: "Szaliki i czapki" } : null;
  const toiToi = SK === 0 ? (r() < 0.6 ? 1 : 0) : Math.min(16, Math.max(1, Math.round(([1, 3, 6, 10, 14][SK]) * (1.2 - poziomy.toalety * 0.15))));
  const toalety = { toiToi, pawilon: poziomy.toalety >= 2 || SK >= 3 };
  const st = poziomy.strefaKibica;
  const strefaKibica = st > 0 ? { namiot: true, scena: st >= 2, dmuchaniec: st >= 1, radarStrzalu: st >= 2, stoiskoAkademii: st >= 1, telebim: st >= 3 } : null;
  if (strefaKibica) ciek.push("W strefie kibica: dmuchany zamek dla dzieci, malowanie twarzy" + (strefaKibica.radarStrzalu ? ", radar mierzący siłę strzału" : "") + " i stoisko akademii z zapisami.");
  const muzeum = poziomy.muzeum >= 1, hotel = poziomy.hotel >= 1;

  // ——— służby dnia meczowego ———
  const ryzyko = !!w.ryzyko;
  const sluzby: SluzbyPlan = {
    karetki: meczowy && masowa ? Math.max(1, Math.ceil(widzowie / 5000)) : 0,
    radiowozy: meczowy ? (masowa ? Math.min(10, Math.round((ryzyko ? 4 : 1) + widzowie / (ryzyko ? 3000 : 9000))) : ryzyko ? 1 : 0) : 0,
    furgonetkiPolicji: meczowy && masowa && (ryzyko || p <= 2) ? Math.min(8, 1 + Math.round(widzowie / 8000) + (ryzyko ? 3 : 0)) : 0,
    strazPozarna: meczowy && SK >= 4, wozyTV: meczowy ? (p <= 1 ? 3 : p <= 2 ? 2 : p === 3 ? 1 : 0) : (p <= 2 ? 1 : 0),
    autokarGosci: meczowy && p <= 6, autokaryKibicowGosci: meczowy && masowa ? Math.min(8, Math.round((w.goscie ?? 0) / 55)) : 0,
  };
  if (sluzby.karetki) ciek.push(`Na każdym meczu-imprezie masowej przy bramie stoi karetka z ratownikami (dziś: ${sluzby.karetki}).`);

  // ——— niższe ligi: otoczenie boiska ———
  let nizsze: NizszePlan | null = null;
  if (p >= 5) {
    const banery = firmyLokalne(klub.nazwa, klub.miasto ?? "", p >= 8 ? 3 + Math.floor(r() * 4) : 6 + Math.floor(r() * 6));
    const gmina = klub.miasto ? `Gmina ${klub.miasto}` : "Urząd Gminy";
    if (r() < 0.8) banery.unshift(gmina); // gmina — najczęstszy „sponsor” w niższych ligach (dotacja na sport)
    const bilet = p >= 8 ? (r() < 0.45 ? "wstęp wolny" : `cegiełka ${[5, 5, 10][Math.floor(r() * 3)]} zł`) : `bilet ${[10, 10, 15, 15, 20][Math.floor(r() * 5)]} zł`;
    nizsze = {
      kasaStolik: p >= 6 || SK <= 1, bilet, banery, maty: p <= 6 && r() < 0.6 ? banery.slice(0, 2) : [],
      toiToi: Math.max(1, Math.min(4, Math.round(poj / 250))), rowery: 3 + Math.floor(r() * (p >= 8 ? 10 : 6)), autaNaTrawie: meczowy ? Math.min(60, 6 + Math.floor(widzowie / 9)) : 2 + Math.floor(r() * 4),
      gablota: r() < 0.75, malowarka: true, kosiarka: p <= 6 && r() < 0.6 ? "traktorek" : r() < 0.7 ? "spalinowa" : null, bramkiJuniorskie: r() < 0.7 ? 2 : 0, wiataKibicow: p >= 7 && r() < 0.5,
      lawkiKibicow: p >= 8 ? 2 + Math.floor(r() * 4) : Math.floor(r() * 3), beczkaWody: p >= 8 && r() < 0.35, tablicaRecznaPrzyKasie: r() < 0.5,
    };
    ciek.push(nizsze.bilet === "wstęp wolny" ? "Wstęp wolny — po przerwie działacz przechodzi z puszką na „cegiełkę” dla klubu." : `Przy wejściu stolik z działaczem: ${nizsze.bilet}, rolka biletów i puszka na resztę.`);
    ciek.push(`Na płocie banery: ${banery.slice(0, 3).join(", ")}${banery.length > 3 ? " i inni" : ""} — w ${p >= 8 ? "klasie B i C" : "niższych ligach"} sponsor to często sąsiad prezesa.`);
    if (nizsze.malowarka) ciek.push("Linie maluje działacz malowarką z wapnem w sobotę rano — po deszczu jeszcze raz przed meczem.");
    if (nizsze.bramkiJuniorskie) ciek.push("Przy płocie stoją bramki juniorskie 5 × 2 m — na nich trenują trampkarze i orliki klubu.");
  }

  // ——— legenda: co jest, co da rozbudowa ———
  const L = (nazwa: string, jest: boolean, wymog?: string) => legenda.push({ nazwa, jest, wymog });
  L(`Parking: ${parkingi.reduce((a, x) => a + x.miejsc, 0)} miejsc (${parkingi.map((x) => x.nazwa).join(", ")})`, true);
  L("Parking wielopoziomowy", poziomy.parking >= 5, "parking poz. 5");
  L(kasy ? `Kasy biletowe: ${kasy}` : "Stolik z biletami przy furtce", true);
  L(`Kołowroty z czytnikiem: ${kolowroty}`, kolowroty > 0, "impreza masowa (≥ 1000 miejsc)");
  L(`Gastronomia: ${gastronomia.length} punktów`, gastronomia.length > 0, "gastronomia poz. 1");
  L(sklep ? (sklep.rodzaj === "stolik" ? "Stolik z szalikami" : `${sklep.nazwa} (${sklep.rodzaj === "kontener" ? "kontener" : sklep.rodzaj === "pawilon" ? "pawilon" : sklep.rodzaj === "sklep" ? "pod trybuną" : "osobny budynek"})`) : "Sklep kibica", !!sklep && sklep.rodzaj !== "stolik", "sklep poz. 1");
  L(toalety.pawilon ? "Pawilon sanitarny" : `Toalety przenośne: ${toiToi}`, true);
  L("Strefa kibica", !!strefaKibica, "strefa kibica poz. 1");
  L("Muzeum klubu", muzeum, "muzeum poz. 1");
  L("Hotel klubowy", hotel, "hotel poz. 1");
  return {
    skala, masowa, meczowy, poziomy, bramy, kasy, kasaGosci, kolowroty, parkingi, zajetoscParkingu, gastronomia, sklep, toalety, strefaKibica, muzeum, hotel,
    punktMedyczny: masowa, punktInfo: SK >= 3, depozyt: masowa && p <= 3, stojakiRowerowe: SK >= 1 ? 1 + Math.floor(SK / 2) : 0, sluzby, nizsze, legenda, ciekawostki: ciek,
  };
}
