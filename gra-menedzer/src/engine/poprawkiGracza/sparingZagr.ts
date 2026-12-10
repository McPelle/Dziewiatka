// Rozegranie sparingu z rywalem zagranicznym w trakcie sezonu (planDnia → case "sparing" z a.zagr). Rywal spoza bazy
// klubów gry: siła szacowana z polskich lig o odpowiadającym szczeblu (`p` z KLUBY_ZAGR). Mecz międzynarodowy —
// zgłoszony do PZPN przy umawianiu (sparingi.ts). Nie importuje planDnia (planDnia importuje ten plik).
import { silaKlubu } from "../swiat";
import type { StanGry } from "../types";
import { rngP, stanPoprawek } from "./stan";
import { ksieguj } from "../ksiegaFinansow/ksiega"; // łatka 1.6: kategorie księgi (wcześniej „Pozostałe”)

export interface SparingZagrAkt { rywal?: string; uSiebie?: boolean; graja?: "rezerwowi" | "mieszany" | "pierwszy"; zagr?: { kraj: string; p: number } }

function silaSzczebla(s: StanGry, p: number): number {
  const poz = Math.max(1, Math.min(s.ligi.length, Math.round(p)));
  const ids = (s.ligi[poz - 1]?.kluby ?? []).slice(0, 8);
  const sr = ids.length ? ids.reduce((a, id) => a + silaKlubu(s, id), 0) / ids.length : 50;
  return sr * (p < 1 ? 1 + (1 - p) * 0.12 : 1) * (p > poz ? 1 - (p - poz) * 0.04 : 1 + (poz - p) * 0.04);
}

export function sparingZagraniczny(s: StanGry, a: SparingZagrAkt): string[] {
  const k = s.kluby[s.mojKlub]; const st = stanPoprawek(s); st.licznik++;
  const r = rngP(s, "sparingZagr", a.rywal, s.sezon, st.licznik);
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.kontuzja === 0 && z.zawieszenie === 0);
  const pierwsi = new Set(s.taktyka.sklad);
  const graja = a.graja === "pierwszy" ? kadra.filter((z) => pierwsi.has(z.id)).concat(kadra.filter((z) => !pierwsi.has(z.id)).slice(0, 5))
    : a.graja === "mieszany" ? kadra.slice(0, 18) : kadra.filter((z) => !pierwsi.has(z.id)).concat(kadra.filter((z) => pierwsi.has(z.id)).slice(0, 3));
  const sm = silaKlubu(s, k.id) * (a.graja === "pierwszy" ? 1 : a.graja === "mieszany" ? 0.95 : 0.88);
  const sr = silaSzczebla(s, a.zagr?.p ?? k.poziom) * (0.85 + r() * 0.15);
  const dom = a.uSiebie !== false ? 0.15 : -0.1;
  const pois = (x: number) => { let n = 0, p = Math.exp(-x), q = p; const u = r(); while (u > q && n < 10) { n++; p *= x / n; q += p; } return n; };
  const gm = pois(Math.max(0.2, 1.4 * Math.exp((sm - sr) / 12 + dom))), gr = pois(Math.max(0.2, 1.3 * Math.exp((sr - sm) / 12 - dom)));
  const nazwa = `${a.rywal ?? "Rywal zagraniczny"}${a.zagr ? ` (${a.zagr.kraj})` : ""}`;
  const wp = [`🌍 Sparing międzynarodowy: ${a.uSiebie !== false ? `${k.nazwa} — ${nazwa} ${gm}:${gr}` : `${nazwa} — ${k.nazwa} ${gr}:${gm}`}`];
  const strz = graja.filter((z) => z.poz !== "BR");
  if (gm && strz.length) wp.push(`⚽ Gole: ${Array.from({ length: gm }, () => strz[Math.floor(r() * strz.length)].nazwisko).join(", ")}`);
  for (const z of graja) {
    z.zgranie = Math.min(100, (z.zgranie ?? 70) + 2); z.forma = Math.max(-5, Math.min(5, z.forma + (gm > gr ? 0.5 : gm === gr ? 0.25 : 0)));
    z.kondycja = Math.max(45, z.kondycja - (a.graja === "pierwszy" ? 12 : 8));
    z.morale = Math.min(100, z.morale + 1); // mecz z zagranicznym rywalem — nowe doświadczenie
  }
  if (a.uSiebie !== false) { const wplyw = Math.round(Math.max(300, 26000 / Math.pow(2, k.poziom - 1)) / 100) * 100; k.kasa += wplyw; ksieguj(s, k.id, wplyw, "bilety"); wp.push(`🎟 Bilety (rywal z zagranicy przyciąga kibiców): +${wplyw.toLocaleString("pl")} zł.`); }
  else { const koszt = Math.round(Math.max(1500, 16000 / Math.pow(1.6, k.poziom - 1)) / 100) * 100; k.kasa -= koszt; ksieguj(s, k.id, -koszt, "wyjazdy"); wp.push(`🚌 Wyjazd za granicę (autokar, nocleg, ubezpieczenie): −${koszt.toLocaleString("pl")} zł.`); }
  wp.push(`Zagrali: ${a.graja === "pierwszy" ? "podstawowy skład" : a.graja === "mieszany" ? "skład mieszany" : "głównie rezerwowi"} (${graja.length}) — mecz nie liczy się do statystyk ligowych.`);
  return wp;
}
