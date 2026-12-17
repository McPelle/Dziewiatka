// Karuzela trenerska — publiczne API (UI, testery). Hak w silniku: sezon.ts importuje bezpośrednio tozsamosc/tymczasowi/zmianaKlubu.
export * from "./typy";
export { stanKaruzeli } from "./stan";
export { tozsamoscTrenera, formacjaTrenera, korektaNastawienia, raportSkautaTrenera, wKryzysie, ostatniaZmiana } from "./tozsamosc";
export { zwolnienieAI, tydzienTymczasowych, przydzielTymczasowego, bilansKlubu, opisRoli } from "./tymczasowi";
export { renomaTrenera, opisRenomy } from "./reputacja";
export { AKTYWNOSCI, zapewnijBezPracy, czekajTydzien, czekajDoOferty, ustawPlan, kursBezKlubu, przyjmijOferteBezPracy, odrzucOferteBezPracy, tydzienSwiata } from "./bezPracy";
export { opcjeRozstania, rozstanieZKlubem, type TypRozstania, type OpcjeRozstania } from "./rozstanie";
