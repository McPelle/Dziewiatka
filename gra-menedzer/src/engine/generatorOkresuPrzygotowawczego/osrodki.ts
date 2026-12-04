// Miejsca obozów i zgrupowań: krajowe (ośrodki COS OPO, kurorty górskie i nadmorskie, ośrodki z bazą treningową)
// i zagraniczne (zimą Turcja, Hiszpania, Cypr, Portugalia; latem Austria, Słowenia, Czechy/Słowacja). Hotele — bez nazw
// handlowych (zasada gry: bez prawdziwych marek). Ceny: przybliżony koszt osobodnia z boiskami (zł, 2026).
// Klimat zagraniczny: średnia temperatura dzienna (°C) wg miesięcy [sty, lut, lip, sie] i szansa opadu (normy klimatyczne).
import type { Rodzaj } from "./szczeble";

export interface Miejsce {
  id: string; miasto: string; kraj: string; region: "gory" | "morze" | "nizina" | "jeziora" | "kurort";
  obiekt: string; // opis bazy (bez nazw handlowych)
  osobodzien: number; // zł, z boiskami i wyżywieniem
  przelot?: number; // zł / osoba (czarter / rejsowy w obie strony), zagranica
  dojazd?: number; // godziny autokarem (krajowe)
  pory: Rodzaj[];
  klimat?: [number, number, number, number]; opad?: [number, number, number, number];
  wysokosc?: number; // m n.p.m. (trening wysokościowy — zimą góry, latem Alpy)
  rywaleKraje: string[]; // kraje klubów, które zwykle trenują w tym samym rejonie
  hala?: boolean; // hala / balon / sztuczna murawa pod dachem (zima w kraju)
  minPoziom: number; maxPoziom: number; // które szczeble realnie tu jeżdżą
}

export const MIEJSCA: Miejsce[] = [
  // ——— KRAJ ———
  { id: "walcz", miasto: "Wałcz", kraj: "Polska", region: "jeziora", obiekt: "Centralny Ośrodek Sportu — OPO Wałcz (boiska, hala, odnowa, bieżnia)", osobodzien: 290, dojazd: 4, pory: ["lato", "zima"], rywaleKraje: ["Polska"], hala: true, minPoziom: 1, maxPoziom: 5 },
  { id: "spala", miasto: "Spała", kraj: "Polska", region: "nizina", obiekt: "Centralny Ośrodek Sportu — OPO Spała (hala, boiska, laboratorium wydolnościowe)", osobodzien: 280, dojazd: 3, pory: ["lato", "zima"], rywaleKraje: ["Polska"], hala: true, minPoziom: 1, maxPoziom: 5 },
  { id: "zakopane", miasto: "Zakopane", kraj: "Polska", region: "gory", obiekt: "Centralny Ośrodek Sportu — OPO Zakopane (trening wysokościowy, hala, boisko ze sztuczną murawą)", osobodzien: 310, dojazd: 5, pory: ["lato", "zima"], wysokosc: 900, rywaleKraje: ["Polska", "Słowacja"], hala: true, minPoziom: 1, maxPoziom: 4 },
  { id: "szklarska", miasto: "Szklarska Poręba", kraj: "Polska", region: "gory", obiekt: "Centralny Ośrodek Sportu — OPO Szklarska Poręba (trasy biegowe, siłownia, boisko)", osobodzien: 270, dojazd: 5, pory: ["lato", "zima"], wysokosc: 700, rywaleKraje: ["Polska", "Czechy"], hala: true, minPoziom: 1, maxPoziom: 5 },
  { id: "cetniewo", miasto: "Władysławowo", kraj: "Polska", region: "morze", obiekt: "Centralny Ośrodek Sportu — OPO Cetniewo (boiska nad morzem, biegi po plaży)", osobodzien: 300, dojazd: 5, pory: ["lato", "zima"], rywaleKraje: ["Polska"], hala: true, minPoziom: 1, maxPoziom: 5 },
  { id: "opalenica", miasto: "Opalenica", kraj: "Polska", region: "nizina", obiekt: "ośrodek z bazą treningową z Euro 2012 (podgrzewane boiska, hotel przy boiskach)", osobodzien: 340, dojazd: 3, pory: ["lato", "zima"], rywaleKraje: ["Polska"], minPoziom: 1, maxPoziom: 3 },
  { id: "gniewino", miasto: "Gniewino", kraj: "Polska", region: "jeziora", obiekt: "baza treningowa z Euro 2012 (stadion treningowy, hotel nad jeziorem)", osobodzien: 320, dojazd: 4, pory: ["lato", "zima"], rywaleKraje: ["Polska"], minPoziom: 1, maxPoziom: 4 },
  { id: "arlamow", miasto: "Arłamów", kraj: "Polska", region: "gory", obiekt: "kompleks hotelowy w Bieszczadach z boiskiem i halą", osobodzien: 420, dojazd: 6, pory: ["lato", "zima"], wysokosc: 650, rywaleKraje: ["Polska", "Ukraina"], hala: true, minPoziom: 1, maxPoziom: 3 },
  { id: "ustron", miasto: "Ustroń", kraj: "Polska", region: "gory", obiekt: "hotel w Beskidzie Śląskim z boiskiem ze sztuczną murawą", osobodzien: 230, dojazd: 3, pory: ["lato", "zima"], wysokosc: 400, rywaleKraje: ["Polska", "Czechy"], hala: true, minPoziom: 2, maxPoziom: 6 },
  { id: "wisla", miasto: "Wisła", kraj: "Polska", region: "gory", obiekt: "pensjonat z dostępem do boisk miejskich", osobodzien: 190, dojazd: 3, pory: ["lato", "zima"], wysokosc: 450, rywaleKraje: ["Polska", "Czechy"], minPoziom: 3, maxPoziom: 7 },
  { id: "karpacz", miasto: "Karpacz", kraj: "Polska", region: "gory", obiekt: "hotel w Karkonoszach (biegi górskie, basen, boisko w Kowarach)", osobodzien: 220, dojazd: 4, pory: ["lato", "zima"], wysokosc: 700, rywaleKraje: ["Polska", "Czechy"], minPoziom: 2, maxPoziom: 6 },
  { id: "krynica", miasto: "Krynica-Zdrój", kraj: "Polska", region: "gory", obiekt: "ośrodek wypoczynkowy z boiskiem i siłownią", osobodzien: 210, dojazd: 4, pory: ["lato", "zima"], wysokosc: 580, rywaleKraje: ["Polska", "Słowacja"], minPoziom: 2, maxPoziom: 6 },
  { id: "kolobrzeg", miasto: "Kołobrzeg", kraj: "Polska", region: "morze", obiekt: "hotel uzdrowiskowy z odnową biologiczną i boiskiem miejskim", osobodzien: 250, dojazd: 5, pory: ["lato", "zima"], rywaleKraje: ["Polska", "Niemcy"], hala: true, minPoziom: 2, maxPoziom: 6 },
  { id: "ustka", miasto: "Ustka", kraj: "Polska", region: "morze", obiekt: "ośrodek wczasowy z boiskiem (biegi po plaży, basen)", osobodzien: 200, dojazd: 5, pory: ["lato"], rywaleKraje: ["Polska"], minPoziom: 3, maxPoziom: 7 },
  { id: "mragowo", miasto: "Mrągowo", kraj: "Polska", region: "jeziora", obiekt: "hotel nad jeziorem z boiskiem i halą", osobodzien: 230, dojazd: 4, pory: ["lato", "zima"], rywaleKraje: ["Polska", "Litwa"], hala: true, minPoziom: 2, maxPoziom: 6 },
  { id: "uniejow", miasto: "Uniejów", kraj: "Polska", region: "kurort", obiekt: "uzdrowisko termalne z boiskami (odnowa w basenach termalnych)", osobodzien: 240, dojazd: 3, pory: ["lato", "zima"], rywaleKraje: ["Polska"], minPoziom: 2, maxPoziom: 6 },
  { id: "lokalny", miasto: "", kraj: "Polska", region: "nizina", obiekt: "weekendowe zgrupowanie w pobliskim ośrodku (nocleg, dwa treningi, integracja)", osobodzien: 150, dojazd: 1, pory: ["lato", "zima"], rywaleKraje: ["Polska"], minPoziom: 4, maxPoziom: 9 },
  // ——— ZAGRANICA: ZIMA ———
  { id: "belek", miasto: "Belek", kraj: "Turcja", region: "kurort", obiekt: "hotel all inclusive z kilkoma boiskami z naturalną murawą", osobodzien: 520, przelot: 2100, pory: ["zima"], klimat: [11, 12, 28, 28], opad: [0.35, 0.3, 0.01, 0.01], rywaleKraje: ["Ukraina", "Kazachstan", "Bułgaria", "Rumunia", "Węgry", "Czechy", "Słowacja", "Serbia", "Chorwacja", "Słowenia", "Gruzja", "Azerbejdżan", "Norwegia", "Szwecja", "Dania", "Szwajcaria", "Austria", "Niemcy"], minPoziom: 1, maxPoziom: 4 },
  { id: "antalya", miasto: "Antalya", kraj: "Turcja", region: "kurort", obiekt: "hotel przy plaży z dwoma boiskami", osobodzien: 430, przelot: 2000, pory: ["zima"], klimat: [11, 12, 29, 29], opad: [0.38, 0.32, 0.01, 0.01], rywaleKraje: ["Ukraina", "Kazachstan", "Bułgaria", "Rumunia", "Węgry", "Czechy", "Słowacja", "Serbia", "Gruzja", "Azerbejdżan", "Turcja"], minPoziom: 1, maxPoziom: 4 },
  { id: "side", miasto: "Side", kraj: "Turcja", region: "kurort", obiekt: "kompleks hotelowy z centrum piłkarskim", osobodzien: 380, przelot: 2000, pory: ["zima"], klimat: [10, 11, 28, 28], opad: [0.36, 0.3, 0.01, 0.01], rywaleKraje: ["Ukraina", "Kazachstan", "Bułgaria", "Rumunia", "Czechy", "Słowacja", "Serbia", "Gruzja", "Turcja"], minPoziom: 1, maxPoziom: 4 },
  { id: "alanya", miasto: "Alanya", kraj: "Turcja", region: "kurort", obiekt: "tańszy hotel z wynajmowanym boiskiem", osobodzien: 330, przelot: 2000, pory: ["zima"], klimat: [12, 12, 28, 28], opad: [0.37, 0.3, 0.01, 0.01], rywaleKraje: ["Ukraina", "Kazachstan", "Bułgaria", "Rumunia", "Czechy", "Słowacja", "Gruzja", "Turcja"], minPoziom: 2, maxPoziom: 4 },
  { id: "marbella", miasto: "Marbella", kraj: "Hiszpania", region: "kurort", obiekt: "ośrodek treningowy na Costa del Sol (boiska hybrydowe)", osobodzien: 600, przelot: 2200, pory: ["zima"], klimat: [13, 14, 26, 27], opad: [0.25, 0.22, 0.01, 0.02], rywaleKraje: ["Norwegia", "Szwecja", "Dania", "Niemcy", "Holandia", "Hiszpania", "Szwajcaria", "Belgia"], minPoziom: 1, maxPoziom: 2 },
  { id: "murcja", miasto: "La Manga", kraj: "Hiszpania", region: "kurort", obiekt: "kompleks sportowy w Murcji (kilkanaście boisk)", osobodzien: 540, przelot: 2200, pory: ["zima"], klimat: [12, 13, 26, 27], opad: [0.18, 0.18, 0.01, 0.02], rywaleKraje: ["Norwegia", "Szwecja", "Dania", "Niemcy", "Holandia", "Hiszpania", "Islandia"], minPoziom: 1, maxPoziom: 2 },
  { id: "benidorm", miasto: "Benidorm", kraj: "Hiszpania", region: "kurort", obiekt: "hotel na Costa Blanca z miejskim stadionem treningowym", osobodzien: 470, przelot: 2100, pory: ["zima"], klimat: [12, 13, 26, 27], opad: [0.2, 0.2, 0.01, 0.02], rywaleKraje: ["Norwegia", "Szwecja", "Niemcy", "Hiszpania", "Holandia"], minPoziom: 1, maxPoziom: 3 },
  { id: "limassol", miasto: "Limassol", kraj: "Cypr", region: "kurort", obiekt: "hotel przy plaży z boiskami treningowymi", osobodzien: 500, przelot: 2400, pory: ["zima"], klimat: [13, 13, 28, 28], opad: [0.3, 0.27, 0.0, 0.0], rywaleKraje: ["Cypr", "Ukraina", "Izrael", "Grecja", "Rumunia", "Bułgaria", "Szwecja"], minPoziom: 1, maxPoziom: 3 },
  { id: "ayianapa", miasto: "Ajia Napa", kraj: "Cypr", region: "kurort", obiekt: "hotel z boiskiem i siłownią", osobodzien: 420, przelot: 2400, pory: ["zima"], klimat: [13, 13, 28, 28], opad: [0.28, 0.25, 0.0, 0.0], rywaleKraje: ["Cypr", "Ukraina", "Rumunia", "Bułgaria", "Litwa"], minPoziom: 1, maxPoziom: 3 },
  { id: "algarve", miasto: "Albufeira", kraj: "Portugalia", region: "kurort", obiekt: "ośrodek w Algarve (boiska z naturalną murawą)", osobodzien: 560, przelot: 2500, pory: ["zima"], klimat: [12, 13, 25, 25], opad: [0.25, 0.23, 0.0, 0.01], rywaleKraje: ["Portugalia", "Norwegia", "Szwecja", "Dania", "Niemcy", "Holandia"], minPoziom: 1, maxPoziom: 2 },
  // ——— ZAGRANICA: LATO ———
  { id: "tyrol", miasto: "Kitzbühel", kraj: "Austria", region: "gory", obiekt: "hotel w Tyrolu z boiskiem (trening na wysokości)", osobodzien: 560, przelot: 0, pory: ["lato"], klimat: [-2, 0, 17, 17], opad: [0.4, 0.38, 0.5, 0.48], wysokosc: 760, rywaleKraje: ["Austria", "Niemcy", "Turcja", "Szwajcaria", "Holandia", "Arabia Saudyjska", "Czechy"], minPoziom: 1, maxPoziom: 2 },
  { id: "styria", miasto: "Bad Waltersdorf", kraj: "Austria", region: "kurort", obiekt: "uzdrowisko termalne w Styrii z boiskami", osobodzien: 480, przelot: 0, pory: ["lato"], klimat: [0, 2, 21, 20], opad: [0.25, 0.25, 0.45, 0.42], rywaleKraje: ["Austria", "Węgry", "Słowenia", "Chorwacja", "Serbia", "Niemcy"], minPoziom: 1, maxPoziom: 3 },
  { id: "karyntia", miasto: "Velden", kraj: "Austria", region: "jeziora", obiekt: "hotel nad Wörthersee z boiskiem", osobodzien: 520, przelot: 0, pory: ["lato"], klimat: [-2, 0, 20, 19], opad: [0.25, 0.25, 0.45, 0.42], rywaleKraje: ["Austria", "Słowenia", "Chorwacja", "Niemcy", "Węgry"], minPoziom: 1, maxPoziom: 2 },
  { id: "bled", miasto: "Bled", kraj: "Słowenia", region: "jeziora", obiekt: "hotel nad jeziorem Bled z boiskiem miejskim", osobodzien: 450, przelot: 0, pory: ["lato"], klimat: [-1, 1, 19, 18], opad: [0.3, 0.3, 0.45, 0.43], wysokosc: 500, rywaleKraje: ["Słowenia", "Chorwacja", "Austria", "Serbia", "Bośnia i Hercegowina"], minPoziom: 1, maxPoziom: 3 },
  { id: "kranjska", miasto: "Kranjska Gora", kraj: "Słowenia", region: "gory", obiekt: "ośrodek w Alpach Julijskich", osobodzien: 400, przelot: 0, pory: ["lato"], klimat: [-3, -1, 17, 16], opad: [0.3, 0.3, 0.45, 0.43], wysokosc: 810, rywaleKraje: ["Słowenia", "Chorwacja", "Austria", "Serbia"], minPoziom: 1, maxPoziom: 3 },
  { id: "tatry_sk", miasto: "Wysokie Tatry", kraj: "Słowacja", region: "gory", obiekt: "hotel po słowackiej stronie Tatr z boiskiem w Popradzie", osobodzien: 300, przelot: 0, pory: ["lato", "zima"], klimat: [-5, -4, 15, 15], opad: [0.3, 0.3, 0.45, 0.42], wysokosc: 1000, rywaleKraje: ["Słowacja", "Czechy", "Węgry"], minPoziom: 2, maxPoziom: 4 },
  { id: "morawy", miasto: "Ołomuniec", kraj: "Czechy", region: "nizina", obiekt: "hotel z ośrodkiem treningowym klubu czeskiego", osobodzien: 320, przelot: 0, pory: ["lato"], klimat: [-1, 0, 19, 19], opad: [0.3, 0.3, 0.42, 0.4], rywaleKraje: ["Czechy", "Słowacja", "Austria"], minPoziom: 1, maxPoziom: 4 },
];

export const zagraniczne = (m: Miejsce) => m.kraj !== "Polska";
export function klimatZagr(m: Miejsce, miesiac: number): { t: number; opad: number } {
  const i = miesiac <= 0 ? 0 : miesiac === 1 ? 1 : miesiac === 6 ? 2 : miesiac >= 7 ? 3 : miesiac <= 2 ? 1 : 2;
  return { t: m.klimat?.[i] ?? 10, opad: m.opad?.[i] ?? 0.3 };
}
