// Łatka 2.1.22 — relacja meczu (lista 150: P47, P48, P50, P51). Opis i źródła: README.md.
export { MAKS_PROTOKOLOW, protokolDlaWyniku, protokolZMeczu, protokoly, zapiszProtokol, type DruzynaProtokolu, type Protokol } from "./protokol";
export { analizaPrzerwy, stratyZToru, type AnalizaPrzerwy } from "./przerwa";
export { MAKS_POWTOREK, idPowtorki, listaPowtorek, powtorkaDlaWyniku, powtorkaMeczu, powtorki, punktyAkcji, skladWMinucie, sytuacja, wazneMinuty, zapiszPowtorke, type Powtorka, type PowtorkaMeczuApi, type SkladPowtorki, type SytuacjaPowtorki, type ToryMinuty, type ZdarzeniePowtorki } from "./powtorka";
export { atutyInnychBoisk, bezRelacjiInnychBoisk, inneBoiska, kolejkaJednoczesna, pominieteInnychBoisk, koncoweInnychBoisk, przygotujPrzedMeczem, tabelaNaZywoKolejki, wymusJednoczesne, JEDNOCZESNE, type InneBoisko, type WierszTabeliKolejki } from "./inneBoiska";
