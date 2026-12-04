// Generator treningów „Dziewiątki” — codzienne zajęcia Twojej drużyny: rytm tygodnia wg szczebla, mikrocykl, pogoda
// i stan boiska, sztab, frekwencja, ćwiczenia z nazwami i celami, rozwój umiejętności, urazy, konflikty i wyróżnienia.
// Deterministyczny z ziarna (klub × data). Opis: scripts/trening/README.md.
export * from "./typy";
export { RODZINY, RODZINA, zbudujBlok, type Rodzina, type KtxCw } from "./cwiczenia";
export { pogodaDnia, stanBoiska, miejsca, ciemnoO } from "./pogodaDnia";
export { obecnosc, profilPoza } from "./frekwencja";
export { generujDzien, rytmTygodnia, opisDniaBezTreningu, szczebelPoziomu, type SlotTyg } from "./plan";
export { dzienTreningowy, ustawGeneratorTreningu, generatorTreninguAktywny, UDZIAL_CWICZEN } from "./rozliczenie";
export { sesjaNaZywo } from "./naZywo";
// Rozbudowa treningu klubowego: metodyka (jednostki, szablony, mezocykl), monitoring obciążeń (sRPE, ACWR, wellness),
// indywidualizacja (plany na umiejętność, mentorzy, psycholog), realia szczebla, przygotowanie do meczu, raport tygodnia.
export * from "./stan";
export { JEDNOSTKI, KODY_JEDNOSTEK, SZABLONY, SZABLON, FAZY_MEZO, jednostkaDnia, jednostkaSzablonu, autoSzablon, fazaMezo, etykietaMd, uwagiMetodyczne, type Jednostka, type Szablon, type WyborDnia } from "./metodyka";
export { poziomMonitoringu, NAZWA_MONITORINGU, podsumowanieObciazen, strefaAcwr, ryzykoObciazen, jakoscTreningu, typoweObciazenie, KAL_OBC } from "./obciazenia";
export { UM_INDYWIDUALNE, opisPlanu, ustawPlanIndywidualny, ustawMentora, kandydaciMentora, limitPlanow, ilePlanow, kosztPsychologa } from "./indywidualne";
export { przygotowanieMeczu, skutecznoscSfg, bazaPrzygotowania } from "./przygotowanie";
export { zaplanujOtwartyTrening, otwartyZaplanowany, karaZaSpoznienie } from "./realia";
export { dzienTreningu, obciazenieDruzynyDni, ustawRozbudoweTreningu, rozbudowaTreninguAktywna } from "./tydzien";
// Trening „bliźniaczy” z kartą zawodnika: każda umiejętność z karty ma ćwiczenia, plan indywidualny i fokus drużyny.
export { KATALOG, GRUPY_KARTY, WSZYSTKIE_CELE, PODAT, nazwaCelu, opisCelu, celNiedostepny, grupaCelu, wartoscCelu, rozwinCel, fokusDotyczy, type CelTreningu } from "./katalogUm";
export { fokusUmiejetnosci, ustawFokusUmiejetnosci, rodzinyFokusu, zmianyKarty, trenowaneTeraz, opisTrenowania } from "./blizniak";
