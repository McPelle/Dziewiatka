// OPASKA KAPITANA — PRZEPISY (sesja 7, G41, prośba gracza 25.12): co wolno na opasce w KAŻDYCH rozgrywkach gry.
// Tabela dla twórców (ze źródłami): docs/OPASKA_KAPITANA_PRZEPISY.md. Tu ta sama tabela jako dane — z niej edycje.opaskaKapitana
// składa opaskę, a scripts/opaska-kapitana/tester.ts sprawdza, że żadne rozgrywki nie mają opaski sprzecznej z tabelą.
// Źródeł nie pokazujemy w grze (zasada bez-zrodel) — tylko tutaj i w dokumencie.
//
// Projekt gracza (G41): TŁO — barwy klubu + herb klubu jako znak wodny ton w ton; PIERWSZY PLAN — „C” i obok znak rozgrywek
// (ten sam obraz co naszywka na prawym rękawie: generatorNaszywek.naszywkaMeczu → naszywkiObraz.naszywkaProjektu).
// Przepis ważniejszy niż projekt:
//   • IFAB 2026/27, Przepis 4.2: kapitan nosi opaskę „wydaną lub zatwierdzoną przez organizatora rozgrywek” ALBO jednokolorową
//     (może mieć słowo „kapitan” albo literę „C”). Opaska z herbem i znakiem rozgrywek jest więc zgodna TYLKO jako zatwierdzona
//     przez organizatora → w rozgrywkach PZPN / ZPN / Ekstraklasy S.A. status MODEL (gra zakłada zgodę organizatora).
//   • UEFA Equipment Regulations 2026, art. 42.01h: jedno oznaczenie drużyny ≤ 50 cm², bez ozdób poza słowem „kapitan”, UEFA
//     może dostarczyć opaski kampanii → w UEFA: barwy + „C” + herb OSTRY (oznaczenie drużyny); znak wodny (ozdoba) i znak
//     rozgrywek — ZAKAZ (gra pokazuje wersję zgodną, nie usuwa po cichu: pole `wylaczone` mówi, co i dlaczego wyłączono).
//   • FIFA Equipment Regulations (wyd. 2021), art. 13.8: w turniejach finałowych FIFA — opaska wydana/zatwierdzona przez FIFA;
//     w innych meczach i towarzyskich — kontrast z rękawem, osobna od koszulki, BEZ znaków producenta, reklam i „Decorative
//     Elements” (art. 10.1: m.in. znak wodny, obraz tonalny; oznaczenia drużyny NIE są ozdobą), „captain” ≤ 5 cm.
//     Futsal i plaża FIFA (art. 28, 29) — przez art. 13 te same zasady.
import type { Rozgrywki } from "../generatorNaszywek/typy";

/** V — wprost w przepisie; MODEL — gra zakłada zgodę organizatora (IFAB 4.2: opaska zatwierdzona przez organizatora);
 *  V2 — praktyka organizatora (opaska dostarczana przez UEFA), wzór własny gry. */
export type StatusOpaski = "V" | "MODEL" | "V2";
/** Co gra kładzie na opasce: herb (wodny — ton w ton w tle; ostry — oznaczenie drużyny obok „C”; brak), znak rozgrywek obok „C”. */
export interface RegulaOpaski {
  kategoria: KategoriaOpaski;
  herb: "wodny" | "ostry" | "brak"; znakRozgrywek: boolean;
  /** opaska dostarczana przez organizatora (gra rysuje własny wzór kampanii, bez cudzych znaków) */ odOrganizatora?: boolean;
  /** elementy projektu gracza wyłączone przez przepis (ZAKAZ) — kody; opis: zrodla.OPIS_ZAKAZU (nie do gry) */ wylaczone: ZakazOpaski[];
  status: StatusOpaski;
}

export type KategoriaOpaski =
  | "ekstraklasa" | "ligaCentralna" | "ligaZpn" | "pucharPolski" | "pucharZpn" | "sparing"
  | "uefaEliminacje" | "uefaFaza"
  | "kadraUefa" | "kadraFifa" | "kadraFifaFinal"
  | "futsalKrajowy" | "plazaKrajowa" | "futsalUefa" | "fifaFutsalPlazaFinal" | "plazaBsww";

// Tekst przepisów (dokument, artykuł, co wolno) i opis wyłączeń: ./zrodla.ts (ZRODLA_OPASKI, OPIS_ZAKAZU) — katalog dla twórców.
export type ZakazOpaski = "znakWodnyUefa" | "znakRozgrywekUefa" | "znakWodnyFifa" | "znakRozgrywekFifa" | "herbNieznany" | "bezZgodyBsww";
const ZAKAZ_UEFA: ZakazOpaski[] = ["znakWodnyUefa", "znakRozgrywekUefa"];
const ZAKAZ_FIFA: ZakazOpaski[] = ["znakWodnyFifa", "znakRozgrywekFifa"];

/** TABELA (jedyne źródło prawdy dla opaski w grze; zgodna z docs/OPASKA_KAPITANA_PRZEPISY.md). */
export const PRZEPISY_OPASKI: Record<KategoriaOpaski, RegulaOpaski> = {
  ekstraklasa: { kategoria: "ekstraklasa", herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  ligaCentralna: { kategoria: "ligaCentralna", herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  ligaZpn: { kategoria: "ligaZpn", herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  pucharPolski: { kategoria: "pucharPolski", herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  pucharZpn: { kategoria: "pucharZpn", herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  sparing: { kategoria: "sparing", herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  uefaEliminacje: { kategoria: "uefaEliminacje", herb: "ostry", znakRozgrywek: false, wylaczone: ZAKAZ_UEFA, status: "V" },
  uefaFaza: { kategoria: "uefaFaza", herb: "brak", znakRozgrywek: false, odOrganizatora: true, wylaczone: ZAKAZ_UEFA, status: "V2" },
  kadraUefa: { kategoria: "kadraUefa", herb: "ostry", znakRozgrywek: false, wylaczone: ZAKAZ_UEFA, status: "V" },
  kadraFifa: { kategoria: "kadraFifa", herb: "ostry", znakRozgrywek: false, wylaczone: ZAKAZ_FIFA, status: "MODEL" },
  kadraFifaFinal: { kategoria: "kadraFifaFinal", herb: "brak", znakRozgrywek: false, odOrganizatora: true, wylaczone: [...ZAKAZ_FIFA, "herbNieznany"], status: "V" },
  futsalKrajowy: { kategoria: "futsalKrajowy", herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  plazaKrajowa: { kategoria: "plazaKrajowa", herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  futsalUefa: { kategoria: "futsalUefa", herb: "ostry", znakRozgrywek: false, wylaczone: ZAKAZ_UEFA, status: "MODEL" },
  fifaFutsalPlazaFinal: { kategoria: "fifaFutsalPlazaFinal", herb: "brak", znakRozgrywek: false, odOrganizatora: true, wylaczone: [...ZAKAZ_FIFA, "herbNieznany"], status: "V" },
  plazaBsww: { kategoria: "plazaBsww", herb: "brak", znakRozgrywek: false, wylaczone: ["bezZgodyBsww"], status: "V" },
};

export type DyscyplinaOpaski = "pilka" | "futsal" | "plaza";
/** Dyscyplina z rozgrywek: ligi hali i plaży mają `nazwaLigi` „futsal:…” / „plaza:…” (futsalPlaza/umowy.naszywkiFP). */
export function dyscyplinaRozgrywek(r: Pick<Rozgrywki, "nazwaLigi">, jawna?: DyscyplinaOpaski): DyscyplinaOpaski {
  if (jawna) return jawna;
  const m = /^(futsal|plaza|plaża|beach)\b/i.exec(r.nazwaLigi ?? ""); return !m ? "pilka" : /futsal/i.test(m[1]) ? "futsal" : "plaza";
}
const FIFA_FINAL = /^(turniejMS|msU20|msU17|olimpijski)$/;
/** Kategoria przepisów opaski dla rozgrywek meczu. */
export function kategoriaOpaski(r: Rozgrywki, dysc?: DyscyplinaOpaski): KategoriaOpaski {
  const d = dyscyplinaRozgrywek(r, dysc);
  if (d !== "pilka") {
    if (r.organizator === "FIFA") return "fifaFutsalPlazaFinal";
    if (r.organizator === "UEFA") return d === "futsal" ? "futsalUefa" : "plazaBsww";
    if (/BSWW|Euro Beach|Euro Winners/i.test(`${r.nazwa} ${r.skrot ?? ""}`)) return "plazaBsww";
    return d === "futsal" ? "futsalKrajowy" : "plazaKrajowa";
  }
  if (r.rodzaj === "uefa") return r.fazaUefa === "eliminacje" || r.fazaUefa === "playoff" ? "uefaEliminacje" : "uefaFaza";
  if (r.rodzaj === "reprezentacja") return r.organizator === "FIFA" || r.repr && FIFA_FINAL.test(r.repr) ? (r.repr && FIFA_FINAL.test(r.repr) ? "kadraFifaFinal" : "kadraFifa")
    : r.repr === "towarzyski" || r.repr === "eliminacjeMS" || r.repr === "kontynentalny" || r.repr === "eliminacjeKontynentalne" ? "kadraFifa" : "kadraUefa";
  if (r.rodzaj === "pucharPolski" || r.rodzaj === "superpuchar") return "pucharPolski";
  if (r.rodzaj === "pucharZPN" || r.rodzaj === "superpucharZPN") return "pucharZpn";
  if (r.rodzaj === "sparing") return "sparing";
  if (r.krajKlubu) return "sparing"; // klub zagraniczny w lidze własnego kraju: poza zakresem polskich przepisów — wzór klubu (organizator krajowy)
  return r.poziom === 1 ? "ekstraklasa" : r.poziom <= 4 ? "ligaCentralna" : "ligaZpn";
}
export function regulaOpaski(r: Rozgrywki, dysc?: DyscyplinaOpaski): RegulaOpaski { return PRZEPISY_OPASKI[kategoriaOpaski(r, dysc)]; }
