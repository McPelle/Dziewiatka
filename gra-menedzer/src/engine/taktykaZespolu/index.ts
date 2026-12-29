// Taktyka zespołu (sesja 6) — API modułu (README.md obok). Silniki meczu wołają wyłącznie hakiMeczu.ts.
export { FORMACJE_ZESPOLU, NAZWY_FORMACJI_ZESPOLU, formacjeGry, czyFormacjaZespolu } from "./formacje";
export { INSTRUKCJE_ZESPOLU, KODY_ZESPOLU, WYKLUCZA, dobierzInstrukcje, dodajInstrukcje, efektInstrukcji } from "./instrukcje";
export { planSfgAuto, planSfgGracza, ustawPlanSfg, kontrolaPlanuSfg, kolejkaKarnychNaBoisku, sfgDlaSilnika, efektSfg } from "./sfg";
export { planZespolu, efektPlanu, narzedziaKlubu, jakoscKlubu } from "./plan";
export { zgranieInstrukcji, zgranieInstrukcjiPoMeczu, paskiZgrania, kluczTaktyki, kluczAI, kluczKlubu } from "./znajomosc";
export { odpornosc } from "./kapitan";
export { opoznienieReakcji, kontraNaUstawienie, przewagaKsztaltu, bystroscReakcji } from "./kontrTaktyka";
export { odprawaPrzedmeczowa, ostatnieMecze, type Odprawa } from "./odprawa";
export { zastosujAutoZespolu, kontrolaAutoZespolu } from "./auto";
export type { PlanSfg, PlanZespolu, EfektZespolu, TaktykaZespoluStan } from "./typy";
export { intencjaTaktyczna3D, intencjaZMeczuNaZywo, miejsceZaslony, taktykaKlubu, BOISKO_DOMYSLNE, type IntencjaZespolu3D, type ZapytanieTaktyki3D, type FazaGry, type StalyFragment, type Wyzwalacz } from "./mecz3d";
