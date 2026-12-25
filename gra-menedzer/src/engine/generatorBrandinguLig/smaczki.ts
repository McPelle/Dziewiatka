// „Smaczki” stroju zgodne z realiami: naszywka mistrza Polski na sezon po tytule, gwiazdki za tytuły, oznaczenie zdobywcy PP,
// jubileusz klubu (rok założenia z danych), naszywki okolicznościowe (11 listopada), numery i nazwiska wg regulaminu,
// opaska kapitana, opaska żałobna. Deterministyczne z żywego stanu (trofea, data gry, rok założenia).
import type { Klub, StanGry } from "../types";
import type { Naszywka, Rozgrywki } from "../generatorNaszywek/typy";
import { zrodlo } from "../generatorNaszywek/zrodla";
import { rokZalozenia } from "../../data/zalozenie";
import { tabelePoprzednie } from "../generatorPucharow/centralny";
import { tabeleArchiwum } from "../../data/archiwum/index";
import { rokJesieni } from "../kalendarz";

type S = Pick<StanGry, "sezon" | "kluby"> & { trofeaKlubow?: StanGry["trofeaKlubow"] };

/** Klub jest aktualnym mistrzem Polski (tytuł w poprzednim sezonie) — trofea z engine/nagrody. */
export function aktualnyMistrzPolski(s: S, klubId: string): boolean {
  if ((s.trofeaKlubow?.[klubId] ?? []).some((t) => t.kod === "ekstraklasa-1" && t.sezon === s.sezon - 1)) return true;
  return mistrzZArchiwum(s) === klubId;
}
/** Pierwszy sezon kariery: tytuł z poprzedniego sezonu nie jest jeszcze trofeum gry — prawdziwy mistrz z archiwum tabel
 *  (ta sama tabela, z której generator pucharów europejskich bierze mistrza do eliminacji LM). Gdy jakikolwiek klub ma już
 *  trofeum mistrza za poprzedni sezon — liczą się wyłącznie trofea gry. */
const pamiecMistrza = new WeakMap<object, { sezon: number; id: string | undefined }>();
function mistrzZArchiwum(s: S): string | undefined {
  if (Object.values(s.trofeaKlubow ?? {}).some((l) => l.some((t) => t.kod === "ekstraklasa-1" && t.sezon === s.sezon - 1))) return undefined;
  const z = pamiecMistrza.get(s); if (z && z.sezon === s.sezon) return z.id;
  let id: string | undefined;
  // tylko prawdziwa tabela z archiwum (sezon przed startem kariery) — bez archiwum tabelePoprzednie zgaduje kolejność z renomy
  try { const st = s as unknown as StanGry; if (st.ligi?.length && tabeleArchiwum("centralne", rokJesieni(s.sezon) - 1).some((x) => x.poziom === 1)) id = tabelePoprzednie(st, s.sezon).e[0]?.id; } catch { id = undefined; }
  pamiecMistrza.set(s, { sezon: s.sezon, id }); return id;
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

/** Sesja 7: złota naszywka mistrza Polski zamiast naszywki ligi na prawym rękawie (praktyka wg wikiEkstra, bez przepisu).
 *  false — mistrz nosi tę samą naszywkę Ekstraklasy co pozostałe kluby (jedne rozgrywki = jeden znak; opaska = naszywka 1:1). */
export const NASZYWKA_MISTRZA_NA_REKAWIE = false;

/** Naszywki okolicznościowe na dzień meczu (lista może być pusta). Miejsce: nad herbem (piersNadHerbem) — poza polami
 *  ochronnymi śliniaczka i herbu ligi. Koszulki/elementy okolicznościowe wymagają zgody PZPN/PLP (Podręcznik art. 6 ust. 3);
 *  w pucharach UEFA — wyłącznie odznaki UEFA (art. 8.04c, 36–37), więc tam nic nie dodajemy. */
export function naszywkiOkolicznosciowe(s: S, r: Rozgrywki, klubId: string, data?: Date): Naszywka[] {
  if (r.rodzaj === "uefa" || r.rodzaj === "reprezentacja") return [];
  const out: Naszywka[] = [];
  const k = s.kluby[klubId];
  // mistrz Polski: złota naszywka Ekstraklasy — w meczach ligowych sezonu po tytule (praktyka Ekstraklasy S.A.; źródło: wikiEkstra —
  // „złota wersja naszywki dla aktualnego mistrza”, zdjęcia meczowe; przepisu brak — Regulamin Strojów Meczowych Ekstraklasy S.A. niepubliczny).
  // Sesja 7 (gracz 25.12): jedne rozgrywki = jedna naszywka rękawa i jeden znak na opasce u WSZYSTKICH drużyn — wyłączone
  // (NASZYWKA_MISTRZA_NA_REKAWIE); decyzja do potwierdzenia przez koordynatora (praktyka bez przepisu, kod zostaje).
  if (NASZYWKA_MISTRZA_NA_REKAWIE && (r.rodzaj === "liga" || r.rodzaj === "superpuchar") && r.poziom === 1 && aktualnyMistrzPolski(s, klubId))
    out.push({ id: "mistrz", nazwa: `Mistrz Polski ${s.sezon - 1}/${String(s.sezon).slice(2)}`, emblemat: { typ: "zasob", klucz: "ekstraklasaZnak" }, miejsce: "rekawPrawy", maxCm2: 81, styl: { tlo: "#b8892b", obwodka: "#f3d27a", promien: 1.6, zlota: true }, pewnosc: "V2", zrodla: [zrodlo("wikiEkstra")], uwaga: "złota wersja naszywki ligi zamiast zwykłej — tylko w sezonie po tytule" });
  const zal = k ? k.zalozony ?? rokZalozenia(k.nazwa) : undefined; const jub = jubileusz({ zalozony: zal }, s.sezon);
  if (jub) out.push({ id: `jubileusz:${jub}`, nazwa: `${jub} lat klubu (${zal}–${s.sezon})`, emblemat: { typ: "tekst", tekst: `${jub} LAT`, tlo: "#c9a227", kolor: "#1a1a1a" }, miejsce: "piersNadHerbem", maxCm2: 12, styl: { obwodka: "#7a5c10", promien: 4 }, pewnosc: "V", zrodla: [zrodlo("pmBetclic2526")], uwaga: "koszulka/naszywka okolicznościowa (rocznica powstania klubu) za zgodą PZPN/PLP" });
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
  if (r.rodzaj === "uefa") return { numery: "1–99 (nr 1 tylko bramkarz), cyfry 25–35 cm, grubość 2–5 cm; na spodenkach 10–15 cm", nazwisko: "nad numerem", czcionka: "dowolna, jednolity kolor kontrastujący", zrodlo: zrodlo("uefaEq2026") };
  if (r.poziom <= 4) return { numery: r.poziom === 1 ? "stałe 1–99 na cały sezon" : "1–99, stałe na sezon; koszulka 25–35 cm, prawa nogawka spodenek 10–12 cm", nazwisko: "WIELKIE litery 5,5–7,5 cm nad numerem, odstęp 3–5 cm, kolor jak numer", czcionka: "numer i nazwisko tym samym fontem; po wprowadzeniu fontu ligowego — obowiązkowo ligowy", zrodlo: r.poziom === 1 ? zrodlo("regEkstra2627") : zrodlo("pmBetclic2526") };
  return { numery: "koszulki ponumerowane zgodnie z protokołem", nazwisko: "niewymagane (często brak nazwisk w ligach ZPN)", czcionka: "dowolna", zrodlo: zrodlo("ix140") };
}

/** Opaska kapitana (i żałobna) wg rozgrywek. */
export function opaski(r: Rozgrywki, o: { zaloba?: boolean } = {}): { kapitan: { kolor: string; napis: string; opis: string; pewnosc: string }; zaloba?: { kolor: string; opis: string } } {
  const kapitan = r.rodzaj === "uefa"
    ? { kolor: "#ffffff", napis: "C", opis: "opaska drużyny (herb ≤50 cm², bez producenta i ozdób; UEFA może dostarczyć opaski kampanii)", pewnosc: "V" }
    : r.poziom === 1 && r.rodzaj === "liga"
      ? { kolor: "#0e1d45", napis: "C", opis: "opaska w barwach ligi (granat, znak Ekstraklasy) — praktyka ligi, regulamin strojów niepubliczny", pewnosc: "NV" }
      : { kolor: "#ffd200", napis: "C", opis: "opaska klubowa", pewnosc: "V" };
  return { kapitan, zaloba: o.zaloba ? { kolor: "#111111", opis: "czarna opaska na lewym ramieniu (minuta ciszy) — za zgodą organizatora rozgrywek" } : undefined };
}


/** Naszywka Fair Play: w ligach PZPN/Ekstraklasy NIE istnieje — klasyfikacja Fair Play daje nagrodę (Regulamin Ekstraklasy
 *  art. 36), nie oznaczenie na stroju; w UEFA rolę „fair play” pełni odznaka kampanii UEFA (art. 36.01b; LM od play-offów, LE/LK od fazy ligowej). */
export function fairPlay(r: Rozgrywki): { naszywka: boolean; opis: string; zrodlo: string } {
  // Regulaminy 2026/27 art. 43: kampania UEFA (od 2021/22 UEFA Foundation for Children zamiast RESPECT) — w LM od play-offów (43.04),
  // w LE i LK od pierwszego meczu fazy ligowej; w eliminacjach brak
  if (r.rodzaj === "uefa") {
    const lm = (r.uefa ?? "LM") === "LM", f = r.fazaUefa;
    const jest = f === "ligowa" || f === "pucharowa" || f === "final" || (lm && f === "playoff");
    return { naszywka: jest, opis: `odznaka kampanii UEFA pod odznaką rozgrywek — ${lm ? "od rundy play-off" : "od fazy ligowej"}; w eliminacjach brak`, zrodlo: zrodlo(lm ? "ucl2627art43" : (r.uefa === "LE" ? "uel2627art43" : "uecl2627art43")) };
  }
  return { naszywka: false, opis: "brak naszywki Fair Play — klasyfikacja Fair Play (punkty od delegatów) kończy się nagrodą dla klubu, nie oznaczeniem na koszulce", zrodlo: zrodlo("regEkstra2021") };
}
