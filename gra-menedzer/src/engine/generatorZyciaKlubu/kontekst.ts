// Kontekst dnia dla DOWOLNEGO klubu (klub gracza: dokładny terminarz tygodnia; kluby AI: z ich ligi i kolejki).
import { odlegloscDrogowa } from "../../data/miasta";
import { dataGry, nrDnia } from "../extranet";
import { gminaKlubu, samorzadNazwa, wlascicielKlubu } from "../generatorFinansow";
import { faktyKlubu } from "../generatorSwiata/fakty";
import { pogodaDnia } from "../generatorTreningu/pogodaDnia";
import { dzienMeczuTygodnia } from "../kalendarz";
import type { StanGry } from "../types";
import { szczebelZycia } from "./ludzie";
import type { KontekstZycia } from "./typy";

export function kontekstZycia(s: StanGry, klubId: string, data?: Date): KontekstZycia | null {
  const k = s.kluby[klubId]; if (!k) return null;
  const d = data ?? dataGry(s);
  const gracz = klubId === s.mojKlub;
  const liga = s.ligi.find((l) => l.kluby.includes(klubId));
  const para = !s.okres && liga ? liga.terminarz[s.kolejka]?.find(([a, b]) => a === klubId || b === klubId) : undefined;
  const rywalId = para ? (para[0] === klubId ? para[1] : para[0]) : undefined;
  const rywal = rywalId ? s.kluby[rywalId] : undefined;
  const dzienTyg = (d.getDay() + 6) % 7;
  let dniDoMeczu: number | null = null;
  if (!s.okres && !s.koniecSezonu && para) dniDoMeczu = gracz ? (s.niedzielaPo ? dzienMeczuTygodnia(s) + 1 : Math.max(0, dzienMeczuTygodnia(s) - (s.dzien ?? 0))) : Math.max(0, 5 - dzienTyg);
  let f: ReturnType<typeof faktyKlubu> | null = null;
  try { f = faktyKlubu(s, k); } catch { f = null; }
  const g = gminaKlubu(k.miasto);
  const p = pogodaDnia(k.miasto, d, k.woj);
  let odl: number | undefined;
  if (rywal && para && para[1] === klubId) { try { odl = odlegloscDrogowa(k.miasto, rywal.miasto, k.woj, rywal.woj); } catch { odl = undefined; } }
  return {
    klubId, poziom: k.poziom, szczebel: szczebelZycia(k.poziom), data: d, nr: nrDnia(d), miesiac: d.getMonth() + 1, dzienTyg,
    pogoda: { kod: p.kod, nazwa: p.nazwa, temp: p.temp, opad: p.opad },
    dniDoMeczu, uSiebie: para ? para[0] === klubId : null, rywal: rywal?.nazwa, odlegloscRywala: odl,
    okres: !!s.okres, kasa: k.kasa, seria: k.seria ?? 0, miasto: k.miasto, woj: k.woj,
    samorzad: f?.samorzad ?? (g.typ === "gmina_wiejska" ? "wójt" : g.typ === "male_miasto" ? "burmistrz" : "prezydent miasta"),
    gmina: samorzadNazwa(g), wlasnosc: wlascicielKlubu(k), murawa: k.murawa ?? (k.poziom <= 2 ? "podgrzewana" : k.poziom <= 5 ? "naturalna" : "naturalna"),
    pojemnosc: k.pojemnosc ?? 0, gracz,
  };
}

/** Skala kwot wg szczebla (ile kosztuje „drobna sprawa” w klubie danego szczebla). */
export function skalaKwot(poziom: number): number {
  return [60, 25, 8, 4, 1.6, 1, 0.6, 0.45, 0.4][Math.max(0, Math.min(8, poziom - 1))];
}
/** Kwota zaokrąglona „po ludzku” (do 10/50/100/500/1000 zł). */
export function kwota(x: number): number {
  const a = Math.abs(x); const krok = a < 300 ? 10 : a < 2000 ? 50 : a < 10000 ? 100 : a < 100000 ? 500 : 1000;
  return Math.max(krok, Math.round(x / krok) * krok);
}
export const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;
