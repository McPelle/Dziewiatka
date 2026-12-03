// Sztaby reprezentacji — biogramy (data i miejsce urodzenia, kariera zawodnicza i trenerska) ze stron osób w Wikipedii
// (infoboksy „Piłkarz infobox”: kariera seniorska / trenerska), pobrane 3.12.2026. Osoby bez biogramu w Wikipedii (fizjoterapeuci,
// analitycy, kierownicy…) — tylko funkcja i nazwisko ze strony PZPN „Sztab szkoleniowy” (dane.ts, SZTABY) z dopiskiem „brak publicznego biogramu”.
// Zasada: nie zgadujemy dat ani karier. Imienników odrzucono (np. siatkarz, łyżwiarz figurowy o tym samym nazwisku co członek sztabu).
import { SZTABY } from "./dane";
import type { Kat } from "./typy";

export interface Biogram { ur: string; miejsce: string; wiki: string; zawodnik: [string, string][]; trener: [string, string][]; reprezentacja?: [string, string][] }

export const BIOGRAMY: Record<string, Biogram> = {
  "Piotr Klepczarek": { ur: "1984-07-12", miejsce: "Olsztyn", wiki: "https://en.wikipedia.org/wiki/Piotr_Klepczarek_(footballer,_born_1984)",
    zawodnik: [["2002–2003", "Stomil Olsztyn"], ["2003–2004", "MKS Mława"], ["2004–2005", "Kujawiak Włocławek"], ["2005–2006", "Zawisza Bydgoszcz"], ["2007–2008", "Polonia Warszawa"], ["2009–2010", "Znicz Pruszków"], ["2010–2012", "ŁKS Łódź"], ["2012–2016", "Dolcan Ząbki"], ["2016–2017", "Stomil Olsztyn"], ["2017–2018", "Znicz Pruszków"]],
    trener: [["2021", "Stomil Olsztyn"], ["2021–2022", "Unia Janikowo"], ["2022–2024", "Świt Szczecin"], ["2024–2025", "Warta Poznań"], ["2026", "Polska U-15 (rocznik 2011; komunikat PZPN 1.04.2026)"], ["2026–", "Polska U-16"]] },
  "Jan Urban": { ur: "1962-05-14", miejsce: "Jaworzno", wiki: "https://pl.wikipedia.org/wiki/Jan_Urban_%28pi%C5%82karz%29",
    zawodnik: [["1981–1985", "Zagłębie Sosnowiec"], ["1985–1989", "Górnik Zabrze"], ["1989–1995", "CA Osasuna"], ["1995", "Real Valladolid"], ["1995–1996", "CD Toledo"], ["1996–1997", "VfB Oldenburg"], ["1998", "Górnik Zabrze"]],
    trener: [["2008", "Polska (asystent)"], ["2010", "Polonia Bytom"], ["2011", "Zagłębie Lubin"], ["2012–2013", "Legia Warszawa"], ["2014–2015", "CA Osasuna"], ["2015–2016", "Lech Poznań"], ["2017–2018", "Śląsk Wrocław"], ["2021–2022", "Górnik Zabrze"], ["2023–2025", "Górnik Zabrze"], ["2025–", "Polska (selekcjoner)"]], reprezentacja: [["1985–1991", "Polska"]] },
  "Kibu Vicuña": { ur: "1971-11-20", miejsce: "San Sebastian", wiki: "https://pl.wikipedia.org/wiki/Kibu_Vicu%C3%B1a",
    zawodnik: [],
    trener: [["2017–2018", "Śląsk Wrocław (asystent)"], ["2018", "FK Trakai"], ["2018–2019", "Wisła Płock"], ["2019–2020", "Mohun Bagan"], ["2020–2021", "Kerala Blasters"], ["2021–2022", "ŁKS Łódź"], ["2022", "Diamond Harbour FC"], ["2022–2023", "Mohammedan Kolkata"], ["2023–2026", "Diamond Harbour FC"], ["2026–", "Polska (asystent)"]] },
  "Andrzej Dawidziuk": { ur: "1969-05-30", miejsce: "Mrągowo", wiki: "https://pl.wikipedia.org/wiki/Andrzej_Dawidziuk",
    zawodnik: [],
    trener: [["1996–", "MSP Szamotuły"], ["2000–2009", "Polska U-16"], ["2009–", "Polska U-23"], ["2012", "Lech Poznań (bramkarze)"], ["2012–2013", "Polska (bramkarze)"], ["2015–2018", "Lech Poznań (bramkarze)"], ["2022–", "Polska (bramkarze)"]] },
  "Józef Młynarczyk": { ur: "1953-09-20", miejsce: "Nowa Sól", wiki: "https://pl.wikipedia.org/wiki/J%C3%B3zef_M%C5%82ynarczyk",
    zawodnik: [["1970–1974", "Dozamet Nowa Sól"], ["1974–1977", "BKS Stal Bielsko-Biała"], ["1977–1980", "Odra Opole"], ["1980–1984", "Widzew Łódź"], ["1984–1985", "SC Bastia"], ["1986–1989", "FC Porto"]],
    trener: [["2006–2008", "Widzew Łódź (bramkarze)"], ["2008–2009", "Lech Poznań (bramkarze)"], ["2009", "Polska U-23 (bramkarze)"], ["2009", "Polska (bramkarze)"], ["2010–2012", "Polska U-20 (bramkarze)"], ["2013–2017", "Polska U-21 (bramkarze)"], ["2017–2018", "Polska U-20 (bramkarze)"], ["2019–2020", "Polska U-16 (bramkarze)"], ["2020–2025", "Polska U-21 (bramkarze)"], ["2025–", "Polska (bramkarze)"]], reprezentacja: [["1979–1986", "Polska"]] },
  "Adrian Mierzejewski": { ur: "1986-11-06", miejsce: "Olsztyn", wiki: "https://pl.wikipedia.org/wiki/Adrian_Mierzejewski",
    zawodnik: [["2003", "Stomil Olsztyn"], ["2004–2008", "Wisła Płock"], ["2007", "→ Zagłębie Sosnowiec (wyp.)"], ["2009–2011", "Polonia Warszawa"], ["2011–2014", "Trabzonspor"], ["2014–2016", "Al-Nassr"], ["2016–2017", "Szardża FC"], ["2017–2018", "Sydney FC"], ["2018–2019", "Changchun Yatai"], ["2019–2022", "Chongqing SWM"], ["2020", "→ Guangzhou R&F (wyp.)"], ["2021", "→ Shanghai Shenhua (wyp.)"]],
    trener: [], reprezentacja: [["2006", "Polska"], ["2005–2007", "Polska"], ["2010–2013", "Polska"], ["2024–", "Polska (6 os.)"]] },
  "Jerzy Brzęczek": { ur: "1971-03-18", miejsce: "Truskolasy", wiki: "https://pl.wikipedia.org/wiki/Jerzy_Brz%C4%99czek",
    zawodnik: [["1988–1992", "Olimpia Poznań"], ["1992–1993", "Lech Poznań"], ["1993–1995", "Górnik Zabrze"], ["1995", "GKS Katowice"], ["1995–1997", "FC Tirol Innsbruck"], ["1998", "LASK Linz"], ["1999–2000", "Maccabi Hajfa"], ["2000–2002", "FC Tirol Innsbruck"], ["2002–2003", "SK Sturm Graz"], ["2004", "FC Kärnten"], ["2004–2007", "Wacker Innsbruck"], ["2007–2009", "Górnik Zabrze"]],
    trener: [["2009", "Polonia Bytom (grający asystent trenera)"], ["2010–2014", "Raków Częstochowa"], ["2014–2015", "Lechia Gdańsk"], ["2015–2017", "GKS Katowice"], ["2017–2018", "Wisła Płock"], ["2018–2021", "Polska (selekcjoner)"], ["2022", "Wisła Kraków"], ["2025–", "Polska U-21 (selekcjoner)"]], reprezentacja: [["1992", "Polska"], ["1992–1999", "Polska"]] },
  "Dariusz Dudka": { ur: "1983-12-09", miejsce: "Kostrzyn nad Odrą", wiki: "https://pl.wikipedia.org/wiki/Dariusz_Dudka",
    zawodnik: [["1998–1999", "Celuloza Kostrzyn nad Odrą"], ["1999–2005", "Amica Wronki"], ["2005–2008", "Wisła Kraków"], ["2008–2012", "AJ Auxerre"], ["2012–2013", "Levante UD"], ["2013", "Birmingham City"], ["2014–2015", "Wisła Kraków"], ["2015–2019", "Lech Poznań"], ["2016–2019", "→ Lech II Poznań"]],
    trener: [["2020–2021", "Lech Poznań (asystent)"], ["2021–2025", "Lech Poznań (trener indywidualny)"], ["2025–", "Polska U-21 (asystent)"]], reprezentacja: [["2000", "Polska"], ["2000–2001", "Polska"], ["2001–2002", "Polska"], ["2001", "Polska"]] },
  "Arkadiusz Onyszko": { ur: "1974-01-12", miejsce: "Lublin", wiki: "https://pl.wikipedia.org/wiki/Arkadiusz_Onyszko",
    zawodnik: [["1990–1993", "Zawisza Bydgoszcz"], ["1993–1994", "Legia Warszawa"], ["1994", "→ Polonia Warszawa (wyp.)"], ["1995–1996", "Warta Poznań"], ["1996–1997", "Lech Poznań"], ["1997–1998", "Widzew Łódź"], ["1998–2003", "Viborg FF"], ["2004–2009", "Odense BK"], ["2009", "FC Midtjylland"], ["2009", "Silkeborg IF"], ["2010", "Odra Wodzisław Śląski"], ["2010–2011", "Polonia Warszawa"]],
    trener: [["2012", "ŁKS Łódź (bramkarze)"], ["2012–2013", "Motor Lublin (bramkarze)"], ["2013", "Polska U-18 (bramkarze)"], ["2013", "Polska U-17 (bramkarze)"], ["2013–2017", "Bogdanka/Górnik Łęczna (bramkarze)"], ["2017–2022", "Motor Lublin (bramkarze)"], ["2022–2023", "Polska U-16 (bramkarze)"], ["2023–2024", "Polska U-17 (bramkarze)"], ["2025–", "Polska U-21 (bramkarze)"]], reprezentacja: [["1997", "Polska"]] },
  "Miłosz Stępiński": { ur: "1974-08-01", miejsce: "Szczecin", wiki: "https://pl.wikipedia.org/wiki/Mi%C5%82osz_St%C4%99pi%C5%84ski",
    zawodnik: [],
    trener: [["2014–2015", "Zagłębie Lubin (trener analityk)"], ["2014", "Polska U-20 (tymczasowo)"], ["2015–2016", "Polska U-20"], ["2016–2021", "Polska (kobiety)"], ["2021–", "Polska U-20"]] },
  "Arkadiusz Miklosik": { ur: "1975-09-07", miejsce: "Poznań", wiki: "https://pl.wikipedia.org/wiki/Arkadiusz_Miklosik",
    zawodnik: [["1994–2000", "Warta Poznań"], ["2000–2002", "Lech Poznań"], ["2003", "Ceramika Opoczno"], ["2003–2004", "Stasiak Opoczno"], ["2004–2005", "KSZO Ostrowiec Św."], ["2005–2006", "Zawisza Bydgoszcz (2)"], ["2007–2008", "Lechia Gdańsk"], ["2009–2011", "Warta Poznań"], ["2013", "Luboński KS Fogo"]],
    trener: [["2019–2023", "LKS Wielkopolska Komorniki"], ["2020–", "Polska U-20 (II trener)"]] },
  "Radosław Sobolewski": { ur: "1976-12-13", miejsce: "Białystok", wiki: "https://pl.wikipedia.org/wiki/Rados%C5%82aw_Sobolewski",
    zawodnik: [["1994–1997", "Jagiellonia Białystok"], ["1998–2002", "Petrochemia/Petro/Orlen Płock"], ["2003–2004", "Dyskobolia Grodzisk Wielkopolski"], ["2005–2013", "Wisła Kraków"], ["2013–2016", "Górnik Zabrze"]],
    trener: [["2016–2017", "Wisła Kraków (tymczasowo)"], ["2017", "Wisła Kraków (tymczasowo)"], ["2019–2021", "Wisła Płock"], ["2022–2023", "Wisła Kraków"], ["2024", "Odra Opole"], ["2025–2026", "Polska U-18"], ["2026–", "Polska U-19"]], reprezentacja: [["1994", "Polska"], ["1996", "Polska"], ["2004", "Polska B"], ["2003–2007", "Polska"]] },
  "Grzegorz Sandomierski": { ur: "1989-09-05", miejsce: "Białystok", wiki: "https://pl.wikipedia.org/wiki/Grzegorz_Sandomierski",
    zawodnik: [["2006–2011", "Jagiellonia Białystok"], ["2007", "→ Lech II Poznań (wyp.)"], ["2009", "→ Ruch Wysokie Mazowieckie (wyp.)"], ["2011–2014", "KRC Genk"], ["2012", "→ Jagiellonia Białystok (wyp.)"], ["2012–2013", "→ Blackburn Rovers (wyp.)"], ["2013–2014", "→ Dinamo Zagrzeb (wyp.)"], ["2014–2015", "Zawisza Bydgoszcz"], ["2015–2018", "Cracovia"], ["2018–2020", "Jagiellonia Białystok"], ["2020–2021", "CFR Cluj"], ["2021–2022", "Górnik Zabrze"]],
    trener: [["2025–2026", "Polska U-18 (bramkarze)"], ["2026–", "Polska U-19 (bramkarze)"]], reprezentacja: [["2010–2011", "Polska"]] },
  "Łukasz Surma": { ur: "1977-06-28", miejsce: "Kraków", wiki: "https://pl.wikipedia.org/wiki/%C5%81ukasz_Surma",
    zawodnik: [["1995–1998", "Wisła Kraków"], ["1998–2002", "Ruch Chorzów"], ["2002–2007", "Legia Warszawa"], ["2007–2008", "Maccabi Hajfa"], ["2007–2008", "→ Bene Sachnin (wyp.)"], ["2008–2009", "Admira Wacker Mödling"], ["2009–2013", "Lechia Gdańsk"], ["2013–2017", "Ruch Chorzów"], ["2018", "Watra Białka Tatrzańska"]],
    trener: [["2018", "Watra Białka Tatrzańska"], ["2018", "Wisła Kraków U19"], ["2018–2019", "Soła Oświęcim"], ["2019–2021", "Garbarnia Kraków"], ["2021–2022", "Piast Żmigród"], ["2022–2023", "Stal Stalowa Wola"], ["2023–2024", "Sandecja Nowy Sącz"], ["2024–2025", "Pogoń-Sokół Lubaczów"], ["2026–", "Polska U-18"]], reprezentacja: [["2002–2003", "Polska"]] },
  "Rafał Lasocki": { ur: "1975-07-02", miejsce: "Ostrowiec Świętokrzyski", wiki: "https://pl.wikipedia.org/wiki/Rafa%C5%82_Lasocki",
    zawodnik: [["1994–2002", "KSZO Ostrowiec Świętokrzyski"], ["1998", "→ Świt Ćmielów (wyp.)"], ["2003–2005", "Lech Poznań"], ["2005–2006", "Dyskobolia Grodzisk Wielkopolski"], ["2005", "→ Obra Kościan (wyp.)"], ["2006", "Zawisza Bydgoszcz SA"], ["2007", "Śląsk Wrocław"], ["2007–2010", "Wisła Płock"], ["2008", "→ Mazowsze Płock (wyp.)"], ["2010–2011", "KSZO Ostrowiec Świętokrzyski"], ["2011–2015", "KSZO 1929 Ostrowiec Świętokrzyski"], ["2017", "Zawisza Sienno"]],
    trener: [["2011", "Jandar Bodzechów"], ["2011–2015", "KSZO 1929 Ostrowiec Świętokrzyski"], ["2019–2022", "Polska U-15"], ["2022–2023", "Polska U-16"], ["2023–2024", "Polska U-17"], ["2024–2025", "Polska U-15"], ["2025–2026", "Polska U-16"], ["2026–", "Polska U-17"]], reprezentacja: [["2003–2004", "Polska"]] },
  "Mateusz Sławik": { ur: "1980-11-03", miejsce: "Katowice", wiki: "https://pl.wikipedia.org/wiki/Mateusz_S%C5%82awik",
    zawodnik: [["1999–2000", "GKS Katowice"], ["2000–2004", "MK Górnik Katowice"], ["2004–2005", "GKS Katowice"], ["2005", "Polonia Warszawa"], ["2006–2008", "Górnik Zabrze"], ["2009", "Odra Opole"], ["2009–2010", "GKS Jastrzębie"], ["2010–2011", "Górnik Wesoła"], ["2011–2013", "Górnik Zabrze"], ["2013", "Rozwój Katowice"]],
    trener: [["2009–2010", "GKS Jastrzębie (bramkarze)"], ["2010–2011", "Górnik Wesoła (bramkarze)"], ["2013–2016", "Górnik Zabrze (bramkarze)"], ["2017–2019", "Polska U-18 (bramkarze)"], ["2018–2019", "Górnik II Zabrze (bramkarze)"], ["2019–2023", "Górnik Zabrze (bramkarze)"]] },};

/** Strony PZPN „Sztab szkoleniowy” (źródło funkcji i składu sztabu). */
export const ZRODLO_SZTABU: Record<Kat, string> = {
  A: "https://pl.wikipedia.org/wiki/Reprezentacja_Polski_w_pi%C5%82ce_no%C5%BCnej_m%C4%99%C5%BCczyzn#Sztab_szkoleniowy",
  U21: "https://www.pzpn.pl/reprezentacje/reprezentacje-mlodziezowe/reprezentacja-u-21/sztab-szkoleniowy",
  U20: "https://www.pzpn.pl/reprezentacje/reprezentacje-mlodziezowe/reprezentacja-u-20/sztab-szkoleniowy",
  U19: "https://www.pzpn.pl/reprezentacje/reprezentacje-mlodziezowe/reprezentacja-u-19/sztab-szkoleniowy",
  U18: "https://www.pzpn.pl/reprezentacje/reprezentacje-mlodziezowe/reprezentacja-u-18/sztab-szkoleniowy",
  U17: "https://www.pzpn.pl/reprezentacje/reprezentacje-mlodziezowe/reprezentacja-u-17/sztab-szkoleniowy",
  U16: "https://www.pzpn.pl/reprezentacje/reprezentacje-mlodziezowe/reprezentacja-u-16/sztab-szkoleniowy",
  U15: "https://www.pzpn.pl/reprezentacje/reprezentacje-mlodziezowe/reprezentacja-u-15/sztab-szkoleniowy",
};

export interface CzlonekSztabu { funkcja: string; nazwa: string; bio?: Biogram; zrodlo: string }
/** Pełny sztab kadry (selekcjoner + członkowie) z biogramami, gdzie są publiczne. */
export function sztabKadry(kat: Kat): CzlonekSztabu[] {
  const sz = SZTABY[kat]; const z = ZRODLO_SZTABU[kat];
  return [["selekcjoner", sz.selekcjoner] as [string, string], ...sz.sztab].map(([funkcja, nazwa]) => ({ funkcja, nazwa, bio: BIOGRAMY[nazwa], zrodlo: z }));
}
/** Wiek w dniu `dzis` (RRRR-MM-DD). */
export function wiekOsoby(ur: string, dzis: string): number { const [a, b] = [ur.split("-").map(Number), dzis.split("-").map(Number)]; return b[0] - a[0] - (b[1] < a[1] || (b[1] === a[1] && b[2] < a[2]) ? 1 : 0); }
