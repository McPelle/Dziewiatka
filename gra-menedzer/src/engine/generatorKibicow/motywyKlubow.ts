// Własne motywy opraw klubu i miasta (2.2.0): przydomek i jego pochodzenie, herb klubu albo miasta, znak rozpoznawczy miasta. Dzięki nim płachta Arki to śledzie i żaglowiec,
// a Korony — scyzoryk, nie wspólny „kibic z szalikiem”. Tylko rzeczy znalezione w źródłach (odczyt 30.12.2026); czego nie potwierdzono, tego tu nie ma (motyw z nazwy, regionu, roku).
// ŹRÓDŁA: przydomki i ich pochodzenie — meczyki.pl „Przydomki polskich klubów piłkarskich” (Kolejorz/kolej, Pszczółki, Słonie z herbu, Rycerze Wiosny 1957, Scyzoryki, Śledzie, Portowcy, Wojskowi);
// koziołki — en.wikipedia.org/wiki/Poznań_Goats; kozioł z winoroślą — biblioteka.teatrnn.pl „O lubelskich herbach”; gryf — en.wikipedia.org/wiki/Coat_of_arms_of_Szczecin; smok i Lajkonik — krakow.pl;
// Neptun, Żuraw — trasadlabobasa.pl, nmm; syrenka — meil.pw.edu.pl „Famous Warsaw Legends”; Spodek — slaskie.travel; radiostacja — metropoliagzm.pl; krasnale, Iglica — en.wikipedia.org, halastulecia.pl;
// łódź z herbu, włókiennictwo — heraldry-wiki.com/wiki/Lodz, national-geographic.pl; żubry — en.wikipedia.org (European Bison Breeding Centre, Niepołomice); Dar Pomorza, ORP Błyskawica — gdynia.pl;
// lew z kluczami — repozytorium UZ (herb Legnicy 1453); pół orła i krzyż — heraldry-wiki.com/wiki/Opole; jeździec — herb Siedlec (jbc.bj.uj.edu.pl); PZL — stalmielec.com, pzlswidnik.pl; miedź — kghm.com;
// wilk Górnika — MODEL (dozwolonego źródła nie znaleziono); Nafciarze — en.wikipedia.org/wiki/Wisła_Płock; Bachus i winorośl — dzieje.pl (Zielona Góra). Hasła są własne (MODEL), bez cytatów z prawdziwych opraw.
import type { KsztaltMotywu, Motyw } from "./tozsamosc";
type Wpis = [KsztaltMotywu, string, ...string[]]; // rysunek, opis, hasła do tego obrazu

const KLUBY: Record<string, Wpis[]> = {
  "Lech Poznań": [["lokomotywa", "parowóz Kolejorza", "Pełna para, Kolejorz!", "Ten pociąg nie ma hamulców"]],
  "Warta Poznań": [["koziolki", "koziołki z ratuszowej wieży", "W samo południe bierzemy na rogi", "Poznań ma dwa serca i dwa koziołki"]],
  "Legia Warszawa": [["syrena", "warszawska syrenka", "Miecz w górę, stolico", "Stolica śpiewa najgłośniej"]],
  "Polonia Warszawa": [["syrena", "warszawska syrenka w czerni", "Syrena śpiewa po naszemu"]],
  "Pogoń Szczecin": [["gryf", "gryf w koronie", "Gryf nie składa skrzydeł"], ["zaglowiec", "żaglowiec Portowców", "Port, w którym cumuje wiara", "Cała naprzód, Portowcy"]],
  "Świt Szczecin": [["gryf", "gryf w koronie", "O świcie budzi się gryf"]],
  "Cracovia": [["lajkonik", "krakowski Lajkonik", "Harcujemy od wieków", "Lajkonik też nosi pasy"]],
  "Wisła Kraków": [["smok", "smok wawelski", "Kto obudził smoka?"], ["gwiazda", "biała gwiazda", "Jedna gwiazda oświetla całe miasto"]],
  "Hutnik Kraków": [["hutnik", "hutnik przy piecu", "Wykuci w Nowej Hucie"]],
  "Lechia Gdańsk": [["neptun", "Neptun z trójzębem", "Neptun trzyma z nami", "Morze stoi po naszej stronie"], ["zuraw", "gdański Żuraw", "Dźwigamy ten klub od pokoleń"]],
  "Arka Gdynia": [["sledz", "gdyńskie śledzie", "Ławica płynie razem", "Śledzie nie boją się rekinów"], ["zaglowiec", "Biała Fregata", "Wiatr zawsze w nasze żagle"], ["okret", "okręt przy Skwerze", "Załoga gotowa, kurs na bramkę"]],
  "Motor Lublin": [["koziol", "koziołek z lubelskiego herbu", "Pod górę jak koziołek z herbu", "Koziołek wspina się dalej"]],
  "Korona Kielce": [["scyzoryk", "kielecki scyzoryk", "Ostrzy od pierwszej minuty", "Scyzoryk zawsze w kieszeni"]],
  "Jagiellonia Białystok": [["pszczola", "pszczółka z Podlasia", "Kto rusza ul, ten ucieka", "Rój leci po swoje"]],
  "Bruk-Bet Termalica Nieciecza": [["slon", "słoń z klubowego herbu", "Słoń pamięta wszystko", "Mała wieś, wielki słoń"]],
  "GKS Katowice": [["spodek", "Spodek nad miastem", "Lądujemy tam, gdzie chcemy", "Nie z tej ziemi"]],
  "Piast Gliwice": [["radiostacja", "gliwicka radiostacja", "Nadajemy na jednej fali", "Halo, tu trybuna"]],
  "Śląsk Wrocław": [["krasnal", "wrocławski krasnal", "Krasnale też mają charakter", "Nie patrz na wzrost, patrz na serce"], ["iglica", "Iglica i Hala Stulecia", "Wbici w to miasto na zawsze"]],
  "ŁKS Łódź": [["rycerzKonny", "Rycerze Wiosny", "Kapelusze z głów", "Wiosna przychodzi konno"], ["nici", "szpule z łódzkich fabryk", "Zszyci jedną nicią"]],
  "Widzew Łódź": [["lodzHerb", "łódź z miejskiego herbu", "Wiosłujemy pod prąd", "W tej łodzi nikt nie śpi"], ["nici", "szpule z łódzkich fabryk", "Tego szwu nikt nie spruje"]],
  "Miedź Legnica": [["lewKlucze", "lew z kluczami z legnickiego herbu", "Klucze do miasta trzyma lew", "Lew otwiera każdą bramę"]],
  "Odra Opole": [["orzelPol", "pół orła z opolskiego herbu", "Pół orła, całe serce"]],
  "Pogoń Siedlce": [["rycerzKonny", "jeździec z siedleckiego herbu", "Siodłaj, ruszamy w pogoń"]],
  "Puszcza Niepołomice": [["zubr", "żubr z puszczy", "Puszcza ma swojego króla", "Żubr nie schodzi ze ścieżki"]],
  "Stal Mielec": [["samolot", "samolot z mieleckich zakładów", "Pas startowy wolny", "Nasza wysokość przelotowa"]],
  "Avia Świdnik": [["smiglowiec", "świdnicki śmigłowiec", "Startujemy bez rozbiegu", "Wirnik w ruch"]],
  "Zagłębie Lubin": [["kopalnia", "szyb miedziowej kopalni", "Głębiej niż inni", "Kilometr pod ziemią, a słychać nas w chmurach"]],
  "Górnik Zabrze": [["gornik", "górnik w czaku z lampką", "Lampki w górę, zjeżdżamy po punkty", "Na szychcie do ostatniej minuty"], ["wilk", "wilk z młyna", "Wataha wychodzi na łowy"]],
  "Górnik Łęczna": [["gornik", "górnik z lampką", "Zielona lampka świeci do końca"], ["kopalnia", "szyb nad polami", "Fedrujemy na wschodzie"]],
  "Wisła Płock": [["rafineria", "płocka rafineria", "Paliwa nam nie zabraknie", "Nafciarze dolewają do ognia"]],
  "Stal Rzeszów": [["zebata", "koła zębate", "Tryb pierwszy: atak"]],
  "Stal Stalowa Wola": [["hutnik", "hutnik przy piecu", "Wola ze stali"]],
  "Lechia Zielona Góra": [["winogrona", "winogrona z miasta Bachusa", "Dojrzewamy na słońcu", "Najlepszy rocznik to ten"]],
  "Pogoń Grodzisk Mazowiecki": [["rycerzKonny", "jeździec w pogoni", "Gonimy, aż dogonimy"]],
  "Znicz Pruszków": [["plomien", "płomień znicza", "Tego ognia nie zdmuchniesz"]],
};
/** Motywy własne klubu z listy (puste — klub ma motywy z nazwy, regionu, roku i herbu). */
export const motywyWlasne = (klub: string): Motyw[] => (KLUBY[klub] ?? []).map(([ksztalt, opis]) => ({ emoji: "", opis, zrodlo: "klub", ksztalt }));
/** Hasła pasujące do obrazu tego klubu. */
export const haslaMotywu = (klub: string, opis: string): string[] => ((w) => (w ? (w.slice(2) as string[]) : []))(KLUBY[klub]?.find((x) => x[1] === opis));
export const KLUBY_Z_MOTYWEM = Object.keys(KLUBY);
