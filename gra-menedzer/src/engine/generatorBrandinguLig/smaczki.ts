// „Smaczki” stroju zgodne z realiami: naszywka mistrza Polski na sezon po tytule, gwiazdki za tytuły, oznaczenie zdobywcy PP,
// jubileusz klubu (rok założenia z danych), naszywki okolicznościowe (11 listopada), numery i nazwiska wg regulaminu,
// opaska kapitana, opaska żałobna. Deterministyczne z żywego stanu (trofea, data gry, rok założenia).
import type { Klub, StanGry } from "../types";
import type { Naszywka, Rozgrywki } from "../generatorNaszywek/typy";
import { zrodlo } from "../generatorNaszywek/zrodla";

type S = Pick<StanGry, "sezon" | "kluby"> & { trofeaKlubow?: StanGry["trofeaKlubow"] };

/** Klub jest aktualnym mistrzem Polski (tytuł w poprzednim sezonie) — trofea z engine/nagrody. */
export function aktualnyMistrzPolski(s: S, klubId: string): boolean {
  return (s.trofeaKlubow?.[klubId] ?? []).some((t) => t.kod === "ekstraklasa-1" && t.sezon === s.sezon - 1);
}
/** Aktualny zdobywca STS Pucharu Polski (poprzedni sezon). */
export function aktualnyZdobywcaPP(s: S, klubId: string): boolean {
  return (s.trofeaKlubow?.[klubId] ?? []).some((t) => t.kod === "pp-zdobywca" && t.sezon === s.sezon - 1);
}
/** Liczba tytułów mistrza Polski w świecie gry (trofea) — do gwiazdek. */
export function tytulyMistrza(s: S, klubId: string): number {
  return (s.trofeaKlubow?.[klubId] ?? []).filter((t) => t.kod === "ekstraklasa-1").length;
}

/** Jubileusz założenia klubu w danym sezonie (25, 50, 75, 100, 125… lat) — rok sezonu = rok jesieni. */
export function jubileusz(k: Pick<Klub, "zalozony"> | undefined, sezon: number): number | null {
  const z = k?.zalozony; if (!z || z > sezon) return null;
  const lat = sezon - z;
  return lat > 0 && lat % 25 === 0 ? lat : null;
}

/** Naszywki okolicznościowe na dzień meczu (lista może być pusta). Miejsce: nad herbem (piersNadHerbem) — poza polami
 *  ochronnymi śliniaczka i herbu ligi. Koszulki/elementy okolicznościowe wymagają zgody PZPN/PLP (Podręcznik art. 6 ust. 3);
 *  w pucharach UEFA — wyłącznie odznaki UEFA (art. 8.04c, 36–37), więc tam nic nie dodajemy. */
export function naszywkiOkolicznosciowe(s: S, r: Rozgrywki, klubId: string, data?: Date): Naszywka[] {
  if (r.rodzaj === "uefa" || r.rodzaj === "reprezentacja") return [];
  const out: Naszywka[] = [];
  const k = s.kluby[klubId];
  // mistrz Polski: złota naszywka Ekstraklasy — w meczach ligowych sezonu po tytule (praktyka Ekstraklasy S.A.)
  if ((r.rodzaj === "liga" || r.rodzaj === "superpuchar") && r.poziom === 1 && aktualnyMistrzPolski(s, klubId))
    out.push({ id: "mistrz", nazwa: `Mistrz Polski ${s.sezon - 1}/${String(s.sezon).slice(2)}`, emblemat: { typ: "zasob", klucz: "ekstraklasaZnak" }, miejsce: "rekawPrawy", maxCm2: 81, styl: { tlo: "#b8892b", obwodka: "#f3d27a", promien: 1.6, zlota: true }, pewnosc: "V2", zrodla: [zrodlo("wikiEkstra")], uwaga: "złota wersja naszywki ligi zamiast zwykłej — tylko w sezonie po tytule" });
  const jub = jubileusz(k, s.sezon);
  if (jub) out.push({ id: `jubileusz:${jub}`, nazwa: `${jub} lat klubu (${k!.zalozony}–${s.sezon})`, emblemat: { typ: "tekst", tekst: `${jub} LAT`, tlo: "#c9a227", kolor: "#1a1a1a" }, miejsce: "piersNadHerbem", maxCm2: 12, styl: { obwodka: "#7a5c10", promien: 4 }, pewnosc: "V", zrodla: [zrodlo("pmBetclic2526")], uwaga: "koszulka/naszywka okolicznościowa (rocznica powstania klubu) za zgodą PZPN/PLP — art. 6 ust. 3" });
  const d = data;
  if (d && d.getMonth() === 10 && d.getDate() >= 7 && d.getDate() <= 15) // kolejka „niepodległościowa” (tydzień 11 listopada)
    out.push({ id: "11listopada", nazwa: "Narodowe Święto Niepodległości", emblemat: { typ: "tekst", tekst: "11.11", tlo: "#ffffff", kolor: "#d4213d" }, miejsce: "piersNadHerbem", maxCm2: 12, styl: { obwodka: "#d4213d", promien: 2 }, pewnosc: "NV", zrodla: [zrodlo("pmBetclic2526")], uwaga: "biało-czerwona naszywka w kolejce wokół 11 listopada — jako element okolicznościowy za zgodą ligi (zwyczaj, brak przepisu)" });
  return out;
}

/** Oznaczenia, których w Polsce się NIE nosi (udokumentowany brak) — do UI i testera. */
export function brakiOznaczen(s: S, klubId: string): string[] {
  const out: string[] = [];
  const t = tytulyMistrza(s, klubId);
  if (t > 0) out.push(`Gwiazdki za ${t} tytuł(y): regulaminy PZPN/Ekstraklasy ich nie przewidują; kluby Ekstraklasy zwyczajowo nie noszą gwiazdek (analogia: regulamin strojów Futsal Ekstraklasy dopuszcza — ${zrodlo("futsalStroje2014")}).`);
  if (aktualnyZdobywcaPP(s, klubId)) out.push("Zdobywca Pucharu Polski: w Polsce brak naszywki obrońcy trofeum (w przeciwieństwie np. do Copa del Rey) — nic nie naszywamy.");
  return out;
}

/** Numery i nazwiska wg regulaminu rozgrywek (do UI i nadruku). */
export function zasadyNapisow(r: Rozgrywki): { numery: string; nazwisko: string; czcionka: string; zrodlo: string } {
  if (r.rodzaj === "uefa") return { numery: "1–99 (nr 1 tylko bramkarz), cyfry 25–35 cm, grubość 2–5 cm; na spodenkach 10–15 cm", nazwisko: "nad numerem", czcionka: "dowolna, jednolity kolor kontrastujący (art. 10.01–10.09)", zrodlo: zrodlo("uefaEq2026") };
  if (r.poziom <= 4) return { numery: r.poziom === 1 ? "stałe 1–99 na cały sezon (art. 33.1)" : "1–99, stałe na sezon; koszulka 25–35 cm, prawa nogawka spodenek 10–12 cm", nazwisko: "WIELKIE litery 5,5–7,5 cm nad numerem, odstęp 3–5 cm, kolor jak numer", czcionka: "numer i nazwisko tym samym fontem; po wprowadzeniu fontu ligowego — obowiązkowo ligowy (art. 6 ust. 17–18)", zrodlo: r.poziom === 1 ? zrodlo("regEkstra2627") : zrodlo("pmBetclic2526") };
  return { numery: "koszulki ponumerowane zgodnie z protokołem (Uchwała IX/140)", nazwisko: "niewymagane (często brak nazwisk w ligach ZPN)", czcionka: "dowolna", zrodlo: zrodlo("ix140") };
}

/** Opaska kapitana (i żałobna) wg rozgrywek. */
export function opaski(r: Rozgrywki, o: { zaloba?: boolean } = {}): { kapitan: { kolor: string; napis: string; opis: string; pewnosc: string }; zaloba?: { kolor: string; opis: string } } {
  const kapitan = r.rodzaj === "uefa"
    ? { kolor: "#ffffff", napis: "C", opis: "opaska drużyny (herb ≤50 cm², bez producenta i ozdób; UEFA może dostarczyć opaski kampanii) — art. 42.01h", pewnosc: "V" }
    : r.poziom === 1 && r.rodzaj === "liga"
      ? { kolor: "#0e1d45", napis: "C", opis: "opaska w barwach ligi (granat, znak Ekstraklasy) — praktyka ligi, regulamin strojów niepubliczny", pewnosc: "NV" }
      : { kolor: "#ffd200", napis: "C", opis: "opaska klubowa (brak przepisu ligowego — Podręcznik PZPN i IX/140 nie regulują)", pewnosc: "V" };
  return { kapitan, zaloba: o.zaloba ? { kolor: "#111111", opis: "czarna opaska na lewym ramieniu (minuta ciszy) — za zgodą organizatora rozgrywek" } : undefined };
}

/** Wersja okolicznościowa stroju (derby, jubileusz, 11 listopada) — opis i warunek zgody. `derby` = nazwa derbów
 *  (engine/derby.ts → jestDerby — przekazuje wołający, bez importu: derby.ts ciągnie swiat.ts, ryzyko cyklu z sezon.ts).
 *  Podręcznik 2025/26 art. 6 ust. 3: koszulka okolicznościowa tylko za zgodą PZPN/PLP (ligi PZPN); UEFA — wyłącznie
 *  zgłoszone stroje (art. 6); ligi ZPN — brak przepisu, swoboda klubu. */
export function strojOkolicznosciowy(s: S, r: Rozgrywki, klubId: string, o: { derby?: string | null; data?: Date } = {}): { powod: string; opis: string; zgoda: string; zrodlo: string } | null {
  if (r.rodzaj === "uefa" || r.rodzaj === "reprezentacja") return null;
  const zgoda = r.poziom <= 4 ? "wymaga zgody organizatora (PZPN / Ekstraklasa S.A.) przed meczem" : "liga ZPN — brak przepisu, decyzja klubu";
  const z = r.poziom <= 4 ? zrodlo("pmBetclic2526") : zrodlo("ix140");
  const k = s.kluby[klubId]; const jub = jubileusz(k, s.sezon);
  if (jub) return { powod: "jubileusz", opis: `koszulka jubileuszowa na ${jub}-lecie (${k!.zalozony}–${s.sezon}): barwy z roku założenia, naszywka „${jub} LAT” nad herbem`, zgoda, zrodlo: z };
  if (o.derby) return { powod: "derby", opis: `koszulka derbowa (${o.derby}): wzór nawiązujący do historii klubu, naszywki rozgrywek bez zmian`, zgoda, zrodlo: z };
  const d = o.data; if (d && d.getMonth() === 10 && d.getDate() >= 7 && d.getDate() <= 15) return { powod: "11listopada", opis: "kolejka niepodległościowa: biało-czerwona naszywka „11.11” nad herbem", zgoda, zrodlo: z };
  return null;
}
