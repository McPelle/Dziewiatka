// Agenci zawodników — WYŁĄCZNIE wymyśleni (osoby i agencje). Profil agenta wynika deterministycznie z jego nazwiska:
// agencja, osobowość, interes (czego pilnuje w karierach klientów), prowizja i skłonność do „kontrolowanych przecieków”.
// Pula agentów jest kompozycyjna (imię × nazwisko × region × numer) — nielimitowana, ale jeden agent prowadzi wielu
// klientów (jak w realu: lokalny menedżer „ma” pół okręgówki, ogólnopolska agencja — kilkunastu ligowców).
//
// Prowizje (realia): w Polsce pośrednik dostaje zwykle 3–10% wartości kontraktu zawodnika (strona zawodnika) i bywa,
// że kilka % kwoty odstępnego od klubu sprzedającego. Limity z Regulaminu agentów FIFA (FFAR 2023: 3%/6%/10%) są
// zawieszone (spory sądowe 2023–2024), więc gra przyjmuje „zwyczajowe” widełki zamiast sztywnego limitu.
import { IMIONA, NAZWISKA } from "../../data/nazwy";
import { imiennikRealnej } from "../osobyGenerowane/bariera";
import { AGENCI_REAL, AGENCJE_REAL } from "../../data/agenci";
import { losStaly } from "./los";
import type { Osobowosc, ProfilAgenta } from "./typy";
import type { Zawodnik } from "../types";
import { rozliczenieAgenta } from "./agenciFifa";
import { przyNowejGrze } from "../resetModulow";

const REALNI = new Set([...AGENCI_REAL, ...AGENCJE_REAL]);
/** Czy nazwa agenta to prawdziwa osoba/agencja (stare zapisy) — do migracji na wymyślonego. */
export const agentRealny = (n?: string) => !!n && REALNI.has(n);

const IMIONA_STARSZE = ["Andrzej", "Zbigniew", "Jarosław", "Ryszard", "Mirosław", "Leszek", "Waldemar", "Dariusz", "Tadeusz", "Janusz",
  "Sławomir", "Henryk", "Bogdan", "Artur", "Jacek", "Marek", "Wiesław", "Cezary", "Radosław", "Witold", "Zdzisław", "Lech"];
const IMIONA_K = ["Agnieszka", "Katarzyna", "Joanna", "Monika", "Ewa", "Magdalena", "Aleksandra", "Marta", "Beata", "Justyna"];
const zenskie = (n: string) => n.replace(/ski$/, "ska").replace(/cki$/, "cka").replace(/dzki$/, "dzka");

const WOJ_PRZYM: Record<string, string> = {
  "małopolskie": "Małopolska", "pomorskie": "Pomorska", "zachodniopomorskie": "Zachodniopomorska", "kujawsko-pomorskie": "Kujawsko-Pomorska",
  "wielkopolskie": "Wielkopolska", "świętokrzyskie": "Świętokrzyska", "podkarpackie": "Podkarpacka", "lubelskie": "Lubelska", "mazowieckie": "Mazowiecka",
  "łódzkie": "Łódzka", "podlaskie": "Podlaska", "warmińsko-mazurskie": "Warmińsko-Mazurska", "dolnośląskie": "Dolnośląska", "lubuskie": "Lubuska",
  "opolskie": "Opolska", "śląskie": "Śląska",
};
const AG_TYP = ["Agencja Menedżerska", "Agencja Piłkarska", "Kancelaria Sportowa", "Grupa Menedżerska", "Agencja Sportowa", "Biuro Menedżerskie", "Agencja Talentów"];
const AG_NAZWA = ["Długi Słupek", "Linia Boczna", "Pole Karne", "Szesnastka", "Krótki Róg", "Druga Linia", "Biała Kreda", "Złota Murawa", "Środek Pola",
  "Wolny Pas", "Trzecia Tercja", "Stały Fragment", "Prostopadła", "Na Dobieg", "Pełna Szesnastka", "Dalekie Podanie", "Zza Pola Karnego", "Okienko",
  "Górny Róg", "Jedenastka", "Przewrotka", "Spalony", "Kontra", "Wysoki Pressing", "Podanie Otwierające", "Linia Końcowa", "Główka", "Wolej"];
const AG_ANG = ["Management", "Football Consulting", "Sports Management", "Football Partners", "Talent Group"];

/** Wymyślona agencja (kompozycyjna, regionalna) — nigdy prawdziwa. Ten sam agent = zawsze ta sama agencja. */
export function agencjaAgenta(nazwa: string, woj?: string): string {
  const r = losStaly(`agencja|${nazwa}`);
  const [imie, ...reszta] = nazwa.split(" "); const nazwisko = reszta.join(" ") || imie;
  const x = r.f();
  if (x < 0.5) {
    const reg = woj && WOJ_PRZYM[woj] && r.f() < 0.55 ? `${WOJ_PRZYM[woj]} ` : "";
    return `${reg}${r.wybierz(AG_TYP)} „${r.wybierz(AG_NAZWA)}”`;
  }
  if (x < 0.72) return `Kancelaria Sportowa ${nazwisko} i Wspólnicy`;
  if (x < 0.88) return `${imie[0]}${nazwisko[0]} ${r.wybierz(AG_ANG)}`;
  return `${nazwisko} — agent jednoosobowy (licencja FIFA)`;
}

const OS_WAGI: [Osobowosc, number, number][] = [ // [osobowość, waga centralnie, waga regionalnie]
  ["rzetelny", 20, 18], ["szybki", 12, 10], ["twardy", 18, 10], ["przeciaga", 9, 10], ["medialny", 15, 6], ["rodzinny", 0, 14], ["handlarz", 14, 8], ["lokalny", 0, 18],
];
const OPIS_OS: Record<Osobowosc, string[]> = {
  rzetelny: ["rzetelny, dotrzymuje słowa", "konkretny — co ustali, to podpisze", "spokojny, gra w otwarte karty"],
  szybki: ["działa szybko, nie lubi czekać", "dzwoni pierwszy — wszystko chce mieć na wczoraj"],
  twardy: ["twardy negocjator — wyśrubowane żądania", "nie schodzi z ceny, liczy każdy grosz dla klienta"],
  przeciaga: ["przeciąga rozmowy", "nie odbiera telefonów, odpowiada po kilku dniach", "lubi „przemyśleć temat” — bez pośpiechu"],
  medialny: ["lubi media — „przecieki” to jego broń", "zawsze ma „dwa inne kluby na linii”", "chętnie opowiada dziennikarzom o zainteresowaniu klientem"],
  rodzinny: ["prowadzi kilku chłopaków z okolicy, bardziej opiekun niż biznesmen", "traktuje klientów po ojcowsku, prowizja symboliczna"],
  handlarz: ["żyje z ruchu na rynku — każdy transfer to dla niego prowizja", "namawia klientów do zmian klubu częściej, niż trzeba"],
  lokalny: ["zna wszystkich prezesów w okolicy", "„załatwia” kluby w promieniu stu kilometrów — telefon do prezesa i po sprawie"],
};
const KRAJE_KONTAKTY = ["Niemcy", "Holandia", "Belgia", "Czechy", "Słowacja", "Austria", "Turcja", "Cypr", "Grecja", "Szwecja", "Norwegia", "Dania", "Włochy", "Portugalia"];

const PAMIEC = new Map<string, ProfilAgenta>();
przyNowejGrze(() => PAMIEC.clear()); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (profile agentów)
/** Profil agenta (deterministyczny z samej nazwy — ten sam agent wygląda tak samo w każdym miejscu gry). */
export function profilAgenta(nazwa: string): ProfilAgenta {
  const kl = nazwa; const woj: string | undefined = undefined;
  const c = PAMIEC.get(kl); if (c) return c;
  const r = losStaly(`agent|${nazwa}`);
  const centralny = /Management|Consulting|Partners|Group|Wspólnicy/.test(agencjaAgenta(nazwa, woj)) || r.f() < 0.35;
  const os = r.wazone(OS_WAGI, (x) => (centralny ? x[1] : x[2]))?.[0] ?? "rzetelny";
  const interes: ProfilAgenta["interes"] = os === "handlarz" ? "pieniadze" : os === "lokalny" ? "region" : os === "rodzinny" ? "spokoj"
    : r.wazone(["zagranica", "wyzej", "pieniadze", "region", "spokoj"] as const, (x) => ({ zagranica: centralny ? 3 : 1, wyzej: 3, pieniadze: 2, region: centralny ? 1 : 3, spokoj: 1 })[x]) ?? "wyzej";
  const baza: Record<Osobowosc, number> = { rodzinny: 2, lokalny: 5, rzetelny: 6, szybki: 7, przeciaga: 7, medialny: 8, twardy: 9, handlarz: 10 };
  const prowizja = Math.max(1, Math.min(10, baza[os] + r.int(-1, 1)));
  const prowizjaKlub = os === "handlarz" ? r.int(6, 10) : os === "twardy" ? r.int(3, 8) : os === "medialny" ? r.int(2, 6) : os === "szybki" ? r.int(0, 5) : r.szansa(0.3) ? r.int(1, 3) : 0;
  const chciwosc = Math.round((1 + ({ rodzinny: 0, lokalny: 0.02, rzetelny: 0.03, szybki: 0.04, przeciaga: 0.05, medialny: 0.08, twardy: 0.1, handlarz: 0.06 }[os]) + r.f() * 0.04) * 100) / 100;
  const plotkarz = os === "medialny" ? 0.8 : os === "handlarz" ? 0.5 : os === "twardy" ? 0.3 : os === "rodzinny" || os === "rzetelny" ? 0.05 : 0.15;
  const p: ProfilAgenta = {
    nazwa, agencja: agencjaAgenta(nazwa, woj), ...(woj ? { woj } : {}), os, opis: r.wybierz(OPIS_OS[os]), interes,
    ...(interes === "zagranica" ? { kraj: r.wybierz(KRAJE_KONTAKTY) } : {}), prowizja, prowizjaKlub, chciwosc, plotkarz,
  };
  PAMIEC.set(kl, p);
  return p;
}

/** Zgodność ze starszym API (transfery.ts: typAgenta) — 4 podstawowe style negocjacji. */
export function stylNegocjacji(nazwa?: string): "rzetelny" | "szybki" | "twardy" | "przeciaga" | null {
  if (!nazwa) return null;
  const os = profilAgenta(nazwa).os;
  return os === "medialny" ? "twardy" : os === "handlarz" ? "szybki" : os === "rodzinny" || os === "lokalny" ? "rzetelny" : os;
}

/** Imię i nazwisko agenta nr `i` w puli `pula` (deterministyczne, nielimitowane). */
export function agentZPuli(pula: string, i: number): string {
  for (let proba = 0; proba < 6; proba++) {
    const r = losStaly(`pula|${pula}|${i}|${proba}`);
    const kobieta = r.szansa(0.12);
    const imie = kobieta ? r.wybierz(IMIONA_K) : r.szansa(0.6) ? r.wybierz(IMIONA_STARSZE) : r.wybierz(IMIONA);
    const nazw = r.wybierz(NAZWISKA);
    const n = `${imie} ${kobieta ? zenskie(nazw) : nazw}`;
    if (!REALNI.has(n) && !imiennikRealnej(imie, nazw)) return n; // ani prawdziwy agent, ani imiennik prawdziwego piłkarza/trenera
  }
  return `Jan Agentowski ${i}`;
}

/** Nowy (wymyślony) agent dla zawodnika: szczebel centralny — ogólnopolskie agencje (mała pula, wielu klientów),
 *  niżej — agenci regionalni (pula na województwo; bez województwa — pula krajowa). */
export function nowyAgent(poziom?: number, woj?: string, los: () => number = Math.random): string {
  if (poziom != null && poziom <= 3) return agentZPuli("centrala", Math.floor(los() * 60));
  if (woj) return agentZPuli(`woj|${woj}`, Math.floor(los() * 30));
  return agentZPuli("kraj", Math.floor(los() * 120));
}

/** Prowizja agenta (zł) przy podpisaniu/przedłużeniu: % pensji (× ~30 kolejek × lata), w limitach 5%/3% i bez prowizji za małoletniego bez umowy zawodowej. */
export function prowizjaAgentaDla(agent: string | undefined, pensjaKol: number, lata: number, z?: Pick<Zawodnik, "wiek" | "kontraktTyp">): number {
  if (!agent) return 0;
  return rozliczenieAgenta(profilAgenta(agent).prowizja, pensjaKol, lata, z).kwota; // audyt r9 #7: limity regulaminu agentów (agenciFifa.ts)
}
