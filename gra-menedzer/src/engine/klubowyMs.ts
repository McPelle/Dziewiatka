// 2.1.20 P98: Klubowe Mistrzostwa Świata FIFA w kalendarzu świata — kwalifikacja klubów UEFA i ogłoszenie uczestników.
// Źródła (tylko w kodzie):
//  • inside.fifa.com „FIFA Council confirms key details for FIFA Club World Cup 2025” — 32 drużyny; Europa 12 miejsc:
//    4 ścieżką mistrzów (zwycięzcy Ligi Mistrzów z czterech sezonów), 8 ścieżką rankingu klubów z czterech ostatnich sezonów
//    (dla Europy: punkty Ligi Mistrzów — model gry: punkty współczynnika klubu z archiwum sezonów UEFA);
//  • inside.fifa.com — pierwsza edycja w USA 15.06–13.07.2025; cykl co 4 lata — engine/gospodarzeTurniejow (kms: co 4 lata od 2025).
//  • Zwycięzcy LM spoza symulacji: 2024/25 i 2025/26 — Paris Saint-Germain (uefa.com, Superpuchar UEFA 2026 — superpucharUefa).
// NIEPOTWIERDZONE w oficjalnym źródle: format edycji 2029 (32 albo więcej drużyn) i limit klubów z jednej federacji — gra
// tego nie zakłada: ogłasza tylko 12 klubów UEFA wg zasad edycji 2025 i nie rozgrywa turnieju (brak oficjalnych zasad = neutralnie).
import type { StanGry } from "./types";
import { gospodarze } from "./gospodarzeTurniejow/stan";
import { przytnijSkrzynke } from "./skrzynka";

const MISTRZ_REAL: Record<number, string> = { 2024: "Paris Saint-Germain", 2025: "Paris Saint-Germain" };
export const rokKMS = (rok: number) => rok >= 2025 && (rok - 2025) % 4 === 0;

export interface UczestnikKMS { nazwa: string; droga: "mistrz" | "ranking"; pkt?: number; polski?: string }

/** Kluby UEFA na KMŚ w roku `rok` (edycja w czerwcu–lipcu): sezony UEFA rok−5 … rok−2 (np. 2029: 2024/25–2027/28). */
export function kwalifikacjaKMS(s: StanGry, rok: number): UczestnikKMS[] {
  const h = s.uefaHist; const lata = [rok - 5, rok - 4, rok - 3, rok - 2];
  const nazwa = (k: string) => h?.nazwy?.[k] ?? k;
  const mistrzowie: string[] = [];
  for (const r of lata) { const m = h?.zwyciezcy?.[r]?.LM ? nazwa(h.zwyciezcy[r].LM!) : MISTRZ_REAL[r]; if (m && !mistrzowie.includes(m)) mistrzowie.push(m); }
  const out: UczestnikKMS[] = mistrzowie.map((n) => ({ nazwa: n, droga: "mistrz" }));
  const pkt = Object.entries(h?.kluby ?? {}).map(([k, x]) => ({ k, n: nazwa(k), p: lata.reduce((a, r) => a + (x[r] ?? 0), 0) }))
    .filter((x) => x.p > 0 && !mistrzowie.includes(x.n)).sort((a, b) => b.p - a.p || a.n.localeCompare(b.n));
  for (const x of pkt) { if (out.length >= 12) break; out.push({ nazwa: x.n, droga: "ranking", pkt: Math.round(x.p * 10) / 10, ...(x.k.startsWith("pl:") ? { polski: x.k.slice(3) } : {}) }); }
  return out;
}

/** Kalendarz: 1 czerwca roku edycji — ogłoszenie europejskich uczestników (wiadomość), raz na edycję. */
export function kalendarzKMS(s: StanGry, data: Date): void {
  const rok = data.getFullYear(); if (!rokKMS(rok) || data.getMonth() < 5 || data.getMonth() > 6) return;
  if (s.kmsOgloszono === rok) return; s.kmsOgloszono = rok;
  const lista = kwalifikacjaKMS(s, rok); if (!lista.length) return;
  const g = gospodarze(s, "kms", rok); const gdzie = g?.kraje?.length ? ` (gospodarz: ${g.kraje.join(", ")})` : "";
  const pl = lista.filter((x) => x.polski);
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🌍 Klubowe Mistrzostwa Świata FIFA ${rok}${gdzie}, czerwiec–lipiec. Europa: ${lista.map((x) => x.nazwa + (x.droga === "mistrz" ? " (zwycięzca LM)" : "")).join(", ")}.${pl.length ? ` W gronie także polski klub: ${pl.map((x) => x.nazwa).join(", ")}!` : ""}` });
  przytnijSkrzynke(s);
}
