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
  kategoria: KategoriaOpaski; organizator: string;
  /** dokument i artykuł (sezon 2026/27; gdzie dokumentu brak — zaznaczone) */ przepis: string;
  /** co przepis pozwala */ wolno: string;
  herb: "wodny" | "ostry" | "brak"; znakRozgrywek: boolean;
  /** opaska dostarczana przez organizatora (gra rysuje własny wzór kampanii, bez cudzych znaków) */ odOrganizatora?: boolean;
  /** elementy projektu gracza wyłączone przez przepis (ZAKAZ) — opis do kodu/raportu, nie do gry */ wylaczone: string[];
  status: StatusOpaski;
}

export type KategoriaOpaski =
  | "ekstraklasa" | "ligaCentralna" | "ligaZpn" | "pucharPolski" | "pucharZpn" | "sparing"
  | "uefaEliminacje" | "uefaFaza"
  | "kadraUefa" | "kadraFifa" | "kadraFifaFinal"
  | "futsalKrajowy" | "plazaKrajowa" | "futsalUefa" | "fifaFutsalPlazaFinal" | "plazaBsww";

const IFAB = "IFAB Przepisy gry 2026/27, Przepis 4.2 (opaska organizatora albo jednokolorowa z „C”), 4.5 (bez haseł)";
const MODEL_OPIS = "opaska wydana lub zatwierdzona przez organizatora (IFAB 4.2) — gra zakłada zatwierdzenie wzoru klubu";
const ZAKAZ_UEFA = ["znak wodny herbu — ozdoba (UEFA 42.01h: bez ozdób poza słowem „kapitan”)", "znak rozgrywek — nie jest oznaczeniem drużyny (UEFA 42.01h: jedno oznaczenie drużyny ≤ 50 cm²)"];
const ZAKAZ_FIFA = ["znak wodny herbu — „Decorative Element” (FIFA ER art. 10.1, 13.8.2.3)", "znak rozgrywek — odznaki FIFA tylko dostarczane przez FIFA (art. 13.8.1, 34–35)"];

/** TABELA (jedyne źródło prawdy dla opaski w grze; zgodna z docs/OPASKA_KAPITANA_PRZEPISY.md). */
export const PRZEPISY_OPASKI: Record<KategoriaOpaski, RegulaOpaski> = {
  ekstraklasa: { kategoria: "ekstraklasa", organizator: "Ekstraklasa S.A.", przepis: `${IFAB}; Regulamin Ekstraklasy 2026/27 art. 33.2, 35.2 — Regulamin Strojów Meczowych (zał. 2) NIEPUBLIKOWANY`,
    wolno: MODEL_OPIS, herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  ligaCentralna: { kategoria: "ligaCentralna", organizator: "PZPN", przepis: `${IFAB}; Podręcznik marketingowy PZPN 1.–3. Ligi 2025/26 (art. 3, 6 — opaski nie wymienia; wydanie 2026/27 — luka)`,
    wolno: MODEL_OPIS, herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  ligaZpn: { kategoria: "ligaZpn", organizator: "wojewódzki ZPN", przepis: `${IFAB}; Uchwała PZPN IX/140 (wymogi strojów ZPN — opaski nie reguluje)`,
    wolno: MODEL_OPIS, herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  pucharPolski: { kategoria: "pucharPolski", organizator: "PZPN", przepis: `${IFAB}; Regulamin STS Pucharu Polski 2026/27 — przepisu o opasce nie znaleziono (luka)`,
    wolno: MODEL_OPIS, herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  pucharZpn: { kategoria: "pucharZpn", organizator: "wojewódzki ZPN / podokręg", przepis: `${IFAB}; regulaminy PP ZPN — przepisu o opasce nie znaleziono (luka)`,
    wolno: MODEL_OPIS, herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  sparing: { kategoria: "sparing", organizator: "klub (gospodarz)", przepis: IFAB,
    wolno: "organizatorem jest klub — wzór klubu = opaska zatwierdzona przez organizatora", herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  uefaEliminacje: { kategoria: "uefaEliminacje", organizator: "UEFA", przepis: "UEFA Equipment Regulations 2026, art. 42.01h; IFAB 4.2",
    wolno: "jedno oznaczenie drużyny ≤ 50 cm², bez ozdób i producenta, słowo „kapitan”/„C”", herb: "ostry", znakRozgrywek: false, wylaczone: ZAKAZ_UEFA, status: "V" },
  uefaFaza: { kategoria: "uefaFaza", organizator: "UEFA", przepis: "UEFA Equipment Regulations 2026, art. 42.01h (UEFA może dostarczyć opaski kampanii)",
    wolno: "opaska dostarczona przez UEFA", herb: "brak", znakRozgrywek: false, odOrganizatora: true, wylaczone: ZAKAZ_UEFA, status: "V2" },
  kadraUefa: { kategoria: "kadraUefa", organizator: "UEFA", przepis: "UEFA Equipment Regulations 2026, art. 42.01h (mecze reprezentacji UEFA: LN, el. i turnieje ME, U-21/19/17)",
    wolno: "barwy narodowe, „C”, jedno oznaczenie drużyny (godło/herb związku jak na koszulce) ≤ 50 cm²", herb: "ostry", znakRozgrywek: false, wylaczone: ZAKAZ_UEFA, status: "V" },
  kadraFifa: { kategoria: "kadraFifa", organizator: "FIFA / federacja (towarzyskie)", przepis: "FIFA Equipment Regulations (wyd. 2021), art. 13.8.2, 10.1; wydanie obowiązujące 2026/27 — niezweryfikowane (luka)",
    wolno: "kontrast z rękawem, osobna od koszulki, bez producenta, reklam i ozdób; „captain” ≤ 5 cm; oznaczenie drużyny nie jest ozdobą (art. 10.1) — herb ostry: interpretacja", herb: "ostry", znakRozgrywek: false, wylaczone: ZAKAZ_FIFA, status: "MODEL" },
  kadraFifaFinal: { kategoria: "kadraFifaFinal", organizator: "FIFA", przepis: "FIFA Equipment Regulations (wyd. 2021), art. 13.8.1 — opaska wydana/zatwierdzona przez FIFA",
    wolno: "opaska FIFA (wzór nieznany — gra: jednokolorowa z „C”, wariant zastępczy IFAB 4.2)", herb: "brak", znakRozgrywek: false, odOrganizatora: true, wylaczone: [...ZAKAZ_FIFA, "herb — wzór opaski FIFA nieznany, gra nie zgaduje"], status: "V" },
  futsalKrajowy: { kategoria: "futsalKrajowy", organizator: "PZPN / ZPN (Futsal Ekstraklasa, I liga, ligi regionalne)", przepis: "Przepisy gry w futsal FIFA 2025/26, Przepis 4 (jak IFAB 4.2); Regulamin Futsal Ekstraklasy (t.j. 28.08.2024) art. 32 — opaski nie reguluje",
    wolno: MODEL_OPIS, herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  plazaKrajowa: { kategoria: "plazaKrajowa", organizator: "PZPN (Ekstraklasa i ligi plażowe)", przepis: "Przepisy gry w piłkę plażową FIFA 2024/25, Przepis 4 (jak IFAB 4.2); regulamin PZPN plaży 2026 — opaski nie reguluje",
    wolno: MODEL_OPIS, herb: "wodny", znakRozgrywek: true, wylaczone: [], status: "MODEL" },
  futsalUefa: { kategoria: "futsalUefa", organizator: "UEFA (futsal)", przepis: "regulamin UEFA Futsal (LM, EURO) — przepisu o opasce nie zweryfikowano (luka); gra stosuje art. 42.01h jak w piłce 11-osobowej",
    wolno: "jak UEFA 42.01h (przyjęte ostrożnie)", herb: "ostry", znakRozgrywek: false, wylaczone: ZAKAZ_UEFA, status: "MODEL" },
  fifaFutsalPlazaFinal: { kategoria: "fifaFutsalPlazaFinal", organizator: "FIFA", przepis: "FIFA Equipment Regulations (wyd. 2021), art. 28, 29 → 13.8.1",
    wolno: "opaska FIFA (wzór nieznany — gra: jednokolorowa z „C”)", herb: "brak", znakRozgrywek: false, odOrganizatora: true, wylaczone: [...ZAKAZ_FIFA, "herb — wzór opaski FIFA nieznany"], status: "V" },
  plazaBsww: { kategoria: "plazaBsww", organizator: "BSWW (Euro Beach Soccer League, Euro Winners Cup)", przepis: "regulamin BSWW — przepisu o opasce nie znaleziono (luka); Przepisy gry w piłkę plażową FIFA 2024/25, Przepis 4",
    wolno: "wariant pewny bez zgody organizatora: jednokolorowa z „C” (IFAB 4.2)", herb: "brak", znakRozgrywek: false, wylaczone: ["znak wodny i znak rozgrywek — brak potwierdzonej zgody BSWW"], status: "V" },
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
