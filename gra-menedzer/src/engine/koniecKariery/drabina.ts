// P111 (2.1.18): droga trenerska UEFA C → B → A → Pro (PZPN, Szkoła Trenerów) — jeden widok dla byłego zawodnika (po karierze)
// i trenera w karierze menedżera. Kolejność stopni: UEFA Coaching Convention (C, B, A, Pro); zasady zapisu: uchwała PZPN V/75
// (README koniecKariery). Liczy wyłącznie z istniejących funkcji: nastepnyKurs (po karierze), warunekKursu i s.kursLicencji
// (menedżer), wymaganaLicencja (gdzie licencja jest wymagana).
import type { StanGry } from "../types";
import { warunekKursu, wymaganaLicencja } from "../licencje";
import { licencjaTrenera, nastepnyKurs, stazZawodniczy } from "./sciezki";
import { KURSY_TRENERA, NAZWA_LIC, RANGA_LIC, type KodLicencji } from "./zasady";

export type StanStopnia = "posiadana" | "wToku" | "dostepna" | "pozniej" | "dalej";
export interface StopienDrabiny { kod: KodLicencji; nazwa: string; stan: StanStopnia; opis: string; wymaganaW: string }
const KOLEJNOSC: KodLicencji[] = ["C", "B", "A", "PRO"];

/** Szczeble, na których licencja jest wymagana (wspólna reguła licencje.ts: wymaganaLicencja; nazwy lig świata gry). */
function gdzieWymagana(s: StanGry, kod: KodLicencji): string {
  const ligi = s.ligi.map((l, i) => ({ n: l.nazwa, w: wymaganaLicencja(i + 1, l.nazwa, s.sciezka) as KodLicencji })).filter((x) => x.w === kod).map((x) => x.n);
  return ligi.length ? ligi.slice(0, 3).join(", ") + (ligi.length > 3 ? "…" : "") : "—";
}

export function drabinaLicencji(s: StanGry): StopienDrabiny[] {
  const pk = s.poKarierze && !pk_przejscie(s) ? s.poKarierze : null;
  let ma: KodLicencji | null; let wToku: KodLicencji | null = null; let nast: { kod: KodLicencji; czekajDo?: number; powod: string } | null = null;
  if (pk) {
    ma = licencjaTrenera(pk.uprawnienia)?.kod ?? null;
    if (pk.kurs?.kod.startsWith("lic-")) wToku = KURSY_TRENERA[pk.kurs.kod.slice(4) as keyof typeof KURSY_TRENERA]?.daje ?? null;
    const n = nastepnyKurs(pk.uprawnienia, stazZawodniczy(s, pk.zawodnik, pk.poziomy), s.sezon);
    if (n) nast = { kod: KURSY_TRENERA[n.kod].daje, czekajDo: n.czekajDo, powod: n.kod === "BA" ? "kurs B+A dla byłych zawodników" : n.powod };
  } else {
    ma = (s.trenerLicencja ?? "C") as KodLicencji;
    wToku = s.kursLicencji?.cel ?? null;
    const w = warunekKursu(s);
    if (w) nast = { kod: w.cel, czekajDo: w.czekajDo, powod: w.dorobekWymagany ? "dorobek trenerski (sezony, awanse)" : "staż zawodniczy na III lidze lub wyżej" };
  }
  return KOLEJNOSC.map((kod) => {
    const r = RANGA_LIC[kod];
    const stan: StanStopnia = ma && r <= RANGA_LIC[ma] ? "posiadana" : wToku && (kod === wToku || r < RANGA_LIC[wToku]) ? "wToku" : nast && kod === nast.kod ? (nast.czekajDo ? "pozniej" : "dostepna") : "dalej";
    const opis = stan === "posiadana" ? "masz tę licencję" : stan === "wToku" ? "kurs w toku" : stan === "dostepna" ? `możesz się zapisać — ${nast!.powod}` : stan === "pozniej" ? `zapis od sezonu ${nast!.czekajDo}/${String((nast!.czekajDo! + 1) % 100).padStart(2, "0")} (rok po dyplomie)` : "po zdobyciu niższej licencji";
    return { kod, nazwa: NAZWA_LIC[kod], stan, opis, wymaganaW: gdzieWymagana(s, kod) };
  });
}
const pk_przejscie = (s: StanGry) => !!s.poKarierze?.przejscie;
