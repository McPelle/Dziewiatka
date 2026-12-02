// Generator świata i historii — publiczne API.
//  • historiaKlubu(s, id)          — fakty + kronika gry: legendy, rekordy, sezony, rywalizacje, ludzie klubu, tradycje, media
//  • aktualizujKronikeSwiata(s)    — detektory zdarzeń z żywego stanu gry (hook: dziennik.ts → aktualizujKronike)
//  • wpisyKlubu / wpisySwiata      — wpisy kroniki; tekstWpisu(s, w) — nagłówek, lead i medium (deterministycznie)
//  • zapewnijKronikeSwiata(s)      — migracja starych zapisów (ui/zapis.ts)
export { historiaKlubu, type HistoriaKlubu, type Legenda, type Postac, type Rywalizacja, type Tradycja } from "./historia";
export { aktualizujKronikeSwiata, wpisyKlubu, wpisySwiata, type MomentSwiata } from "./kronika";
export { tekstWpisu, type TekstWpisu } from "./teksty";
export { zapewnijKronikeSwiata, stanSwiata, type WpisKroniki } from "./stan";
