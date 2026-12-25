// Katalog źródeł opaski kapitana (sesja 7, G41) — rekordy dla programistów (bez-zrodel: pliki zrodla.ts nie trafiają do gry).
// Tekst przepisów do tabeli PRZEPISY_OPASKI (opaskaPrzepisy.ts) i dokumentu docs/OPASKA_KAPITANA_PRZEPISY.md.
import type { KategoriaOpaski, ZakazOpaski } from "./opaskaPrzepisy";

const IFAB = "IFAB Przepisy gry 2026/27, Przepis 4.2 (opaska organizatora albo jednokolorowa z „C”), 4.5 (bez haseł)";
const MODEL_OPIS = "opaska wydana lub zatwierdzona przez organizatora (IFAB 4.2) — gra zakłada zatwierdzenie wzoru klubu";

/** Przepis (dokument, artykuł, sezon 2026/27) i co wolno — dla każdej kategorii PRZEPISY_OPASKI. */
export const ZRODLA_OPASKI: Record<KategoriaOpaski, { organizator: string; przepis: string; wolno: string }> = {
  ekstraklasa: { organizator: "Ekstraklasa S.A.", przepis: `${IFAB}; Regulamin Ekstraklasy 2026/27 art. 33.2, 35.2 — Regulamin Strojów Meczowych (zał. 2) NIEPUBLIKOWANY`,
    wolno: MODEL_OPIS },
  ligaCentralna: { organizator: "PZPN", przepis: `${IFAB}; Podręcznik marketingowy PZPN 1.–3. Ligi 2025/26 (art. 3, 6 — opaski nie wymienia; wydanie 2026/27 — luka)`,
    wolno: MODEL_OPIS },
  ligaZpn: { organizator: "wojewódzki ZPN", przepis: `${IFAB}; Uchwała PZPN IX/140 (wymogi strojów ZPN — opaski nie reguluje)`,
    wolno: MODEL_OPIS },
  pucharPolski: { organizator: "PZPN", przepis: `${IFAB}; Regulamin STS Pucharu Polski 2026/27 — przepisu o opasce nie znaleziono (luka)`,
    wolno: MODEL_OPIS },
  pucharZpn: { organizator: "wojewódzki ZPN / podokręg", przepis: `${IFAB}; regulaminy PP ZPN — przepisu o opasce nie znaleziono (luka)`,
    wolno: MODEL_OPIS },
  sparing: { organizator: "klub (gospodarz)", przepis: IFAB,
    wolno: "organizatorem jest klub — wzór klubu = opaska zatwierdzona przez organizatora" },
  uefaEliminacje: { organizator: "UEFA", przepis: "UEFA Equipment Regulations 2026, art. 42.01h; IFAB 4.2",
    wolno: "jedno oznaczenie drużyny ≤ 50 cm², bez ozdób i producenta, słowo „kapitan”/„C”" },
  uefaFaza: { organizator: "UEFA", przepis: "UEFA Equipment Regulations 2026, art. 42.01h (UEFA może dostarczyć opaski kampanii)",
    wolno: "opaska dostarczona przez UEFA" },
  kadraUefa: { organizator: "UEFA", przepis: "UEFA Equipment Regulations 2026, art. 42.01h (mecze reprezentacji UEFA: LN, el. i turnieje ME, U-21/19/17)",
    wolno: "barwy narodowe, „C”, jedno oznaczenie drużyny (godło/herb związku jak na koszulce) ≤ 50 cm²" },
  kadraFifa: { organizator: "FIFA / federacja (towarzyskie)", przepis: "FIFA Equipment Regulations (wyd. 2021), art. 13.8.2, 10.1; wydanie obowiązujące 2026/27 — niezweryfikowane (luka)",
    wolno: "kontrast z rękawem, osobna od koszulki, bez producenta, reklam i ozdób; „captain” ≤ 5 cm; oznaczenie drużyny nie jest ozdobą (art. 10.1) — herb ostry: interpretacja" },
  kadraFifaFinal: { organizator: "FIFA", przepis: "FIFA Equipment Regulations (wyd. 2021), art. 13.8.1 — opaska wydana/zatwierdzona przez FIFA",
    wolno: "opaska FIFA (wzór nieznany — gra: jednokolorowa z „C”, wariant zastępczy IFAB 4.2)" },
  futsalKrajowy: { organizator: "PZPN / ZPN (Futsal Ekstraklasa, I liga, ligi regionalne)", przepis: "Przepisy gry w futsal FIFA 2025/26, Przepis 4 (jak IFAB 4.2); Regulamin Futsal Ekstraklasy (t.j. 28.08.2024) art. 32 — opaski nie reguluje",
    wolno: MODEL_OPIS },
  plazaKrajowa: { organizator: "PZPN (Ekstraklasa i ligi plażowe)", przepis: "Przepisy gry w piłkę plażową FIFA 2024/25, Przepis 4 (jak IFAB 4.2); regulamin PZPN plaży 2026 — opaski nie reguluje",
    wolno: MODEL_OPIS },
  futsalUefa: { organizator: "UEFA (futsal)", przepis: "regulamin UEFA Futsal (LM, EURO) — przepisu o opasce nie zweryfikowano (luka); gra stosuje art. 42.01h jak w piłce 11-osobowej",
    wolno: "jak UEFA 42.01h (przyjęte ostrożnie)" },
  fifaFutsalPlazaFinal: { organizator: "FIFA", przepis: "FIFA Equipment Regulations (wyd. 2021), art. 28, 29 → 13.8.1",
    wolno: "opaska FIFA (wzór nieznany — gra: jednokolorowa z „C”)" },
  plazaBsww: { organizator: "BSWW (Euro Beach Soccer League, Euro Winners Cup)", przepis: "regulamin BSWW — przepisu o opasce nie znaleziono (luka); Przepisy gry w piłkę plażową FIFA 2024/25, Przepis 4",
    wolno: "wariant pewny bez zgody organizatora: jednokolorowa z „C” (IFAB 4.2)" },
};

/** Opis wyłączeń (ZAKAZ) — dla twórców. */
export const OPIS_ZAKAZU: Record<ZakazOpaski, string> = {
  znakWodnyUefa: "znak wodny herbu — ozdoba (UEFA 42.01h: bez ozdób poza słowem „kapitan”)",
  znakRozgrywekUefa: "znak rozgrywek — nie jest oznaczeniem drużyny (UEFA 42.01h: jedno oznaczenie drużyny ≤ 50 cm²)",
  znakWodnyFifa: "znak wodny herbu — „Decorative Element” (FIFA ER art. 10.1, 13.8.2.3)",
  znakRozgrywekFifa: "znak rozgrywek — odznaki FIFA tylko dostarczane przez FIFA (art. 13.8.1, 34–35)",
  herbNieznany: "herb — wzór opaski organizatora nieznany, gra nie zgaduje",
  bezZgodyBsww: "znak wodny i znak rozgrywek — brak potwierdzonej zgody BSWW",
};
