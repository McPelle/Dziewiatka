// Szybkie sondy exploitów (bez symulowania sezonów): arbitraż transferowy, sponsorzy, kasa startowa wg szczebla.
// Każda sonda działa na świeżym świecie (nowaGra) i prawdziwych funkcjach silnika.
import { nowaGra, wartosc, SPONSOR_SEZON as SPONSOR_SWIAT } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere, rynek, cenaKupna, zadaniePlacowe, premiaPodpisu, ofertySponsorow, blokadaSlotu, SPONSOR_GRUPY, przychodSponsorow, umowaSponsora } from "../../src/engine/sezon";
import { SPONSOR_SEZON } from "../../src/engine/generatorFinansow/stawki";
import { tabela, zl } from "./raport";

const mediana = (t: number[]) => { if (!t.length) return NaN; const a = [...t].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };

export function sondy(): string {
  const out: string[] = [];
  const sc = SCIEZKI.find((x) => x.ligi.length >= 9) ?? SCIEZKI[0];
  const wiersze: (string | number)[][] = [];
  const spons: (string | number)[][] = [];
  for (let p = 1; p <= sc.ligi.length; p++) {
    const s = nowaGra("Sonda", sc);
    const l = s.ligi[p - 1]; rozpocznijKariere(s, l.kluby[Math.floor(l.kluby.length / 2)]);
    const k = s.kluby[s.mojKlub];
    const r = rynek(s);
    // arbitraż: wartość rynkowa (≈ cena, za jaką AI składa oferty za wystawionego) / koszt pozyskania
    const zKl = r.zKlubow.filter((z) => z.klubId && s.kluby[z.klubId]?.poziom === p);
    const stos = zKl.map((z) => wartosc(z) / Math.max(100, cenaKupna(s, z.id)));
    const amatorzy = zKl.filter((z) => z.kontraktTyp === "amator");
    const tani = zKl.filter((z) => cenaKupna(s, z.id) <= 0.35 * wartosc(z));
    const wolni = r.wolni.map((z) => wartosc(z) / Math.max(100, premiaPodpisu(zadaniePlacowe(s, z, p))));
    wiersze.push([`${p}. ${l.nazwa.slice(0, 28)}`, zl(k.kasa), zl(SPONSOR_SEZON[p - 1]), zl(mediana(zKl.map((z) => wartosc(z)))), `${Math.round((100 * amatorzy.length) / Math.max(1, zKl.length))}%`, `${Math.round((100 * tani.length) / Math.max(1, zKl.length))}%`, mediana(stos).toFixed(1), mediana(wolni).toFixed(1), zl(Math.max(0, ...amatorzy.map((z) => wartosc(z))))]);
    // sponsorzy: wszystkie wolne sloty wypełnione najlepszą ofertą
    const przed = przychodSponsorow(s); let doda = 0;
    for (const typ of new Set(SPONSOR_GRUPY.flatMap((g) => g.typy))) { if (umowaSponsora(s, typ) || blokadaSlotu(k, typ)) continue; doda += Math.max(...ofertySponsorow(s, typ).map((o) => o.wartosc)); }
    const baza = SPONSOR_SWIAT[p - 1] * (0.7 + k.renoma * 0.6);
    spons.push([`${p}. ${l.nazwa.slice(0, 28)}`, zl(baza), zl(przed), zl(doda), zl(baza + przed + doda), zl(SPONSOR_SEZON[p - 1]), ((baza + przed + doda) / SPONSOR_SEZON[p - 1]).toFixed(2)]);
  }
  out.push(`SONDY EXPLOITÓW — ścieżka ${sc.nazwa}, klub ze środka tabeli każdego szczebla`);
  out.push("\n## A. Arbitraż transferowy (wartość rynkowa / koszt pozyskania; AI składa oferty za wystawionego ~0,8–1,0 × wartości)");
  out.push(tabela(["szczebel", "kasa startowa", "budżet ref.", "wartość (med.)", "amatorzy", "cena ≤ 35% wart.", "wart./cena (med.)", "wolni: wart./premia", "maks. wartość amatora"], wiersze));
  out.push("Amator ma cenę kupna 0 zł (zmiana barw bez kwoty), a wystawiony dostaje oferty ~0,6–1,1 × wartości rynkowej (rynekGracza.ts, p. 3).");
  out.push("\n## B. Sponsorzy (roczne wpływy: baza szczebla × renoma + umowy startowe + wszystkie wolne sloty najlepszą ofertą)");
  out.push(tabela(["szczebel", "baza", "umowy startowe", "+ wolne sloty", "razem", "budżet ref.", "razem/ref."], spons));
  return out.join("\n");
}
