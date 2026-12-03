// Generator brandingu lig — API (README.md w katalogu).
//  • sponsorTytularnyLigi(nazwaWewn) / naszywkiSponsoraLigi(r, {niepelnoletni}) — sponsor tytularny i jego miejsca na stroju
//  • konfliktySponsorow(r, umowy) — wyłączność branżowa (skutek wg regulaminu: bez zakazu, mniej nośników)
//  • smaczki: naszywkiOkolicznosciowe, aktualnyMistrzPolski, jubileusz, brakiOznaczen, fairPlay, zasadyNapisow, opaski
//  • komunikatNaszywek(s) — wiadomość „Nowe naszywki ligowe na koszulkach” przed sezonem
export { sponsorTytularnyLigi, sponsorTytularnyRozgrywek, naszywkiSponsoraLigi, branzaMarki, type SponsorTytularny, type Branza } from "./sponsorLigi";
export { konfliktySponsorow, branzaUmowy, type KonfliktBranzowy } from "./konflikty";
export { naszywkiOkolicznosciowe, aktualnyMistrzPolski, aktualnyZdobywcaPP, tytulyMistrza, jubileusz, brakiOznaczen, fairPlay, zasadyNapisow, opaski } from "./smaczki";
export { komunikatNaszywek } from "./komunikat";
export { edycjeMeczu, edycjaMeczu, katalogEdycji, zgodaNaEdycje, opaskaKapitana, opaskaZalobna, nazwiskoNaKoszulce, numerNaSpodenkach, rokZalozeniaKlubu, type EdycjaStroju, type ProjektEdycji, type RodzajEdycji, type Opaska } from "./edycje";
