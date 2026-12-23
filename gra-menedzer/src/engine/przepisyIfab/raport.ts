// P108 — wydarzenia z przepisów (P1–P17: rzut sędziowski, procedura karnego, wolne pośrednie, gol z wrzutu, Law 5.3, 5 s / 8 s,
// powody kartek, protokół VAR) w podsumowaniu meczu po „Dalej” — ten sam tekst dla menedżera (MS/MG) i zawodnika (ZS/ZG):
// wpisy liczone z protokołu meczu (Wynik.zdarzenia), który obie kariery dostają z tego samego silnika.
import type { StanGry, Wynik, Zdarzenie } from "../types";

const minuta = (m: number) => (m > 90 ? `90+${Math.round(m - 90)}'` : `${Math.round(m)}'`);
const lista = (t: string[], ile: number) => t.slice(0, ile).join("; ") + (t.length > ile ? `; … (+${t.length - ile})` : "");

/** Powód kartki z opisu zdarzenia („3. żółta — faul od tyłu”, „pauza 2 — pozbawienie…”, „druga żółta — pauza 1 kol.”). */
export function powodKartkiZOpisu(e: Pick<Zdarzenie, "typ" | "opis">): string | null {
  if (e.typ === "czerwona" && /^druga żółta/.test(e.opis)) return "druga żółta";
  if (e.typ !== "zolta" && e.typ !== "czerwona") return null;
  const i = e.opis.indexOf(" — "); return i >= 0 ? e.opis.slice(i + 3) : null;
}

/** Wpisy do raportu dnia (pusta lista, gdy w meczu nie było zdarzeń z przepisów). */
export function wpisyPrzepisowMeczu(w: Pick<Wynik, "zdarzenia">): string[] {
  const zd = [...(w.zdarzenia ?? [])].sort((a, b) => a.min - b.min), out: string[] = [];
  const prz = zd.filter((e) => e.typ === "przepis").map((e) => `${minuta(e.min)} ${e.opis}`);
  if (prz.length) out.push(`📐 Przepisy gry (${prz.length}): ${lista(prz, 3)}`);
  const kar = zd.map((e) => { const p = powodKartkiZOpisu(e); return p ? `${minuta(e.min)} ${e.typ === "zolta" ? "🟨" : "🟥"} ${p}` : null; }).filter((x): x is string => !!x);
  if (kar.length) out.push(`⚖ Kartki — powody: ${lista(kar, 4)}`);
  const v = zd.filter((e) => e.typ === "var" && /^VAR · /.test(e.opis));
  if (v.length) {
    const spr = v.filter((e) => /: sprawdzenie/.test(e.opis)).length, ofr = v.filter((e) => /\(OFR\)/.test(e.opis)).length, woz = v.length - spr - ofr;
    const zm = v.filter((e) => !/: sprawdzenie/.test(e.opis)).map((e) => `${minuta(e.min)} ${e.opis.replace(/^VAR · [^:]+: [^—]*— /, "").replace(/; oczywisty i ewidentny błąd, /, " → ")}`);
    out.push(`📺 VAR: ${[spr ? `${spr}× sprawdzenie bez zmiany` : "", ofr ? `${ofr}× przegląd przy monitorze (OFR)` : "", woz ? `${woz}× przegląd z wozu (fakt)` : ""].filter(Boolean).join(", ")}${zm.length ? ` — ${lista(zm, 3)}` : ""}`);
  }
  return out;
}

/** Wynik meczu klubu gracza z ostatnio rozegranej kolejki ligi (po zagrajKolejke). */
export function wynikMojejKolejki(s: StanGry): Wynik | null {
  const l = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]; if (!l) return null;
  for (const k of [s.kolejka - 1, s.kolejka]) { const w = l.wyniki?.[k]?.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub); if (w) return w; }
  return null;
}
