// Smaczki (2.0.6) — fikcyjne nazwy: lokalne media (gazeta powiatowa, fanpage, radio, portal), plebiscyty, pracodawcy, szkoły.
// Nazwy złożone z ogólnych słów, celowo niepodobne do prawdziwych tytułów prasowych, stacji i marek. Deterministyczne
// z klubu (ten sam zapis — te same nazwy w obu trybach).
import type { Klub } from "../types";
import { rng } from "../generatorWydarzen/los";
import { wMiejscowosci } from "../generatorKarier/miejsca";
import type { MediaKlubu } from "./typy";

const GAZ_A = ["„Wieści Okolicy”", "„Sąsiedzki Tygodnik”", "„Powiatowa Kronika Tygodnia”", "„Lokalny Zwiastun”", "„Tygodnik Rubież”", "„Nasza Okolica Co Tydzień”", "„Kronika Gminna”", "„Pod Ratuszem”", "„Rynek i Okolice”", "„Tygodnik Pogranicze Gmin”"];
const FAN = ["oficjalny profil klubu w serwisie Kibicownik", "klubowy profil „Na Trybunie” w serwisie Kibicownik", "profil klubu „Z Szatni” w serwisie Kibicownik"];
const RADIO = ["Radio „Pod Masztem”", "Radio „Okolica Gra”", "Radio „Przystanek Powiat”", "Radio „Fala Gminna”", "Radio „Dolny Pas”"];
const PORTAL = ["serwis „Lokalnie Teraz”", "serwis „Okolica w Sieci”", "serwis „Powiat na Bieżąco”", "serwis „Wiadomości Spod Ratusza”"];

export function mediaKlubu(k: Pick<Klub, "id" | "miasto" | "poziom">): MediaKlubu {
  const r = rng(`smaczki-media|${k.id}|${k.miasto}`);
  const w = wMiejscowosci(k.miasto);
  return { gazeta: `${r.wybierz(GAZ_A)} (wydanie ${w})`, fanpage: r.wybierz(FAN), radio: r.wybierz(RADIO), portal: r.wybierz(PORTAL) };
}

/** Plebiscyt powiatowy/gminny — organizator to lokalna gazeta (fikcyjna). */
export function nazwaPlebiscytu(k: Pick<Klub, "id" | "miasto">, rok: number): { nazwa: string; gala: string } {
  const r = rng(`smaczki-pleb|${k.id}|${k.miasto}`);
  const nazwa = r.wybierz(["Złote Korki Okolicy", "Srebrny Gwizdek Powiatu", "Piłkarska Dziewiątka Powiatu", "Korona Boisk Gminnych", "Bursztynowa Piłka Okolicy", "Laur Lokalnej Piłki"]);
  const gala = r.wybierz(["w sali widowiskowej domu kultury", "w hali sportowej szkoły podstawowej", "w auli liceum", "w remizie OSP", "w sali konferencyjnej starostwa"]);
  return { nazwa: `${nazwa} ${rok}`, gala };
}

/** Pracodawcy amatorów (fikcyjne, rodzajowe). */
export const PRACODAWCY: Record<string, string[]> = {
  magazynier: ["centrum logistycznym „Paleta-Trans”", "hurtowni „Skład u Mietka”", "magazynie sieci „Koszyk Dnia”"],
  elektryk: ["firmie „Iskra-Serwis”", "zakładzie „Prąd i Spółka”"],
  mechanik: ["warsztacie „Tłok i Wał”", "serwisie „Auto-Remo”"],
  nauczycielWF: ["szkole podstawowej", "zespole szkół"],
  informatyk: ["firmie „Bajt Okolica”", "biurze „Kod i Kawa”"],
  budowlaniec: ["firmie „Mur-Bud Okolica”", "ekipie „Dach i Ściana”"],
  handlowiec: ["salonie „Meble Dębowe”", "hurtowni „Rolnik-Zaopatrzenie”"],
  kierowca: ["firmie przewozowej „Szlak-Trans”", "piekarni „Bułka z Pieca” (rozwózka)"],
  ratownik: ["pogotowiu ratunkowym", "basenie miejskim"],
  rolnik: ["rodzinnym gospodarstwie", "gospodarstwie sadowniczym"],
  urzednik: ["urzędzie gminy", "banku spółdzielczym"],
  kucharz: ["restauracji „Pod Kogutem”", "stołówce zakładowej"],
  fizjoterapeuta: ["gabinecie „Ruch i Zdrowie”"],
  sprzedawca: ["markecie budowlanym „Śrubka”", "sklepie sportowym „Na Bramkę”"],
};
export const ZAWODY: { kod: string; nazwa: string; fizyczna: boolean; pensja: number; zmiany: number }[] = [
  { kod: "magazynier", nazwa: "magazynier", fizyczna: true, pensja: 5400, zmiany: 0.6 },
  { kod: "elektryk", nazwa: "elektryk", fizyczna: true, pensja: 6900, zmiany: 0.1 },
  { kod: "mechanik", nazwa: "mechanik samochodowy", fizyczna: true, pensja: 6100, zmiany: 0.05 },
  { kod: "nauczycielWF", nazwa: "nauczyciel wychowania fizycznego", fizyczna: false, pensja: 6200, zmiany: 0 },
  { kod: "informatyk", nazwa: "informatyk", fizyczna: false, pensja: 9800, zmiany: 0 },
  { kod: "budowlaniec", nazwa: "pracownik budowlany", fizyczna: true, pensja: 6300, zmiany: 0.2 },
  { kod: "handlowiec", nazwa: "przedstawiciel handlowy", fizyczna: false, pensja: 7000, zmiany: 0 },
  { kod: "kierowca", nazwa: "kierowca", fizyczna: false, pensja: 6000, zmiany: 0.4 },
  { kod: "ratownik", nazwa: "ratownik", fizyczna: true, pensja: 6600, zmiany: 0.7 },
  { kod: "rolnik", nazwa: "rolnik", fizyczna: true, pensja: 5000, zmiany: 0 },
  { kod: "urzednik", nazwa: "urzędnik", fizyczna: false, pensja: 5600, zmiany: 0 },
  { kod: "kucharz", nazwa: "kucharz", fizyczna: true, pensja: 5300, zmiany: 0.5 },
  { kod: "fizjoterapeuta", nazwa: "fizjoterapeuta", fizyczna: false, pensja: 6500, zmiany: 0.1 },
  { kod: "sprzedawca", nazwa: "sprzedawca", fizyczna: false, pensja: 5000, zmiany: 0.5 },
];
export const KIERUNKI = ["wychowanie fizyczne", "fizjoterapia", "informatyka", "zarządzanie", "budownictwo", "trenerski (sport)", "ekonomia", "logistyka", "pedagogika", "mechanika i budowa maszyn"];
export const HOBBY = ["wędkarstwo", "gry komputerowe", "gitara", "szachy", "motoryzacja", "gotowanie", "książki kryminalne", "majsterkowanie", "rower szosowy", "fotografia", "planszówki", "ogród działkowy dziadka"];

/** Miasta powyżej ok. 100 tys. mieszkańców — bez dożynek gminnych; festyn ma charakter dzielnicowy. */
const DUZE_MIASTA = new Set(["Warszawa", "Kraków", "Łódź", "Wrocław", "Poznań", "Gdańsk", "Szczecin", "Bydgoszcz", "Lublin", "Białystok", "Katowice", "Gdynia", "Częstochowa", "Radom", "Rzeszów", "Toruń", "Sosnowiec", "Kielce", "Gliwice", "Olsztyn", "Zabrze", "Bielsko-Biała", "Bytom", "Zielona Góra", "Rybnik", "Ruda Śląska", "Opole", "Tychy", "Gorzów Wielkopolski", "Elbląg", "Płock", "Dąbrowa Górnicza", "Wałbrzych", "Włocławek", "Tarnów", "Chorzów", "Koszalin", "Kalisz", "Legnica"]);
export const duzeMiasto = (m: string) => DUZE_MIASTA.has(m);
