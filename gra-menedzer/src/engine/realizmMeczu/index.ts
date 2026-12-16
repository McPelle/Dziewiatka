// Realizm meczu i transmisji — punkt wejścia dla UI i innych modułów (silnik importuje tylko ./silnik).
export * from "./typy";
export { oprawaSzczebla, opisOprawy, type OpcjeOprawy } from "./szczebel";
export { mnoznikRealizmu, realizmMinuty, ruchZawodnikow, stanRealizmu, oprawaMeczuLive, trenerPozaLawka, ustawRealizmMeczu, realizmWlaczony, wiatrNaBoisku, kartkiSztabuTeraz, pilkaZimowaMeczu } from "./silnik";
export { analizaMeczu, zapiszAnalize, analizaDlaWyniku, kartkiSztabuZMeczu, przebiegXg, skrotyMeczu, SIATKA_ZAW } from "./analiza";
export { profilGrafikiTV, planszaSkladu, planszaStatystyk, zegarBelki, type ProfilGrafikiTV, type PlanszaSkladu, type PozycjaSkladu } from "./grafikaTV";
export { zakazLawkiTeraz } from "./lawkaLive";
export { oprawaRozgrywek, tozsamoscMeczu, stanBelki, planszaOtwarcia, tabelaNaZywo, pasekKolejki, strzelcyPlanszy, type OprawaRozgrywek, type TozsamoscRozgrywek, type Realizacja } from "./oprawaRozgrywek"; // oprawa transmisji wg rozgrywek (liga/runda/faza)
