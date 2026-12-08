// Oprawa meczu pucharowego: transmisja (stacja rundy), godzina (sztuczne oświetlenie albo mecz w dzień), stadion (przeniesienie
// na obiekt z licencją, gdy własny jest za mały), frekwencja (rekordy klubów z niższych lig) — dla meczu klubu gracza
// (MeczNaZywo / 3D / generatorTransmisji) i dla meczów symulowanych przez generator (drabinki, wiadomości).
// Regulamin STS PP 2026/27 (uchwała VI/79, zrodla.ts REG_PZPN):
//  • pkt 12.x n–o: sztuczne oświetlenie włączone 60 min przed meczem, min. 800 lx przy meczach bez transmisji TV;
//  • pkt 13.1: dzień i godzinę wyznacza Departament Rozgrywek Krajowych (transmisje TV — wieczorem);
//  • pkt 13.5–13.6: mecz tylko na stadionie zweryfikowanym dla klasy drużyny (licencja); gdy własny obiekt nie może być użyty —
//    gospodarz przenosi mecz na inny stadion spełniający wymogi licencyjne (w praktyce: większy obiekt w regionie).
import { haszDna } from "../dna";
import type { Klub, StanGry } from "../types";
import { zIso } from "./model";
import { PREMIE_PP_CENTRALNY } from "../../data/nagrodyCentralne";
import type { Druzyna, MeczPuch, Rozgrywki } from "./typy";
import { wMiejscowosci } from "../audyt2026/miejsce";
import { dopKlubu } from "../odmiana";

const ZACHOD = [15.9, 16.8, 17.7, 19.6, 20.4, 21.0, 20.9, 20.1, 19.0, 17.9, 16.0, 15.5]; // zachód słońca (Polska, czas lokalny)
export const maSwiatla = (k: Pick<Klub, "oswietlenie" | "poziom"> | undefined, d?: Druzyna) => (k ? k.oswietlenie ?? k.poziom <= 3 : (d?.poziom ?? 9) <= 3);
const TV = new Set(["Kanał Stadion"]);
const godzinaZ = (h: number) => `${String(Math.floor(h)).padStart(2, "0")}:${h % 1 ? "30" : "00"}`;

/** Godzina meczu pucharowego w dzień powszedni: TV → wieczór pod światłami; bez świateł → przed zmrokiem (nawet 12:00 w listopadzie). */
export function godzinaPucharu(data: string, swiatla: boolean, tv: boolean, final = false, ziarno = 0): { godz: string; noc: boolean; opis?: string } {
  if (final) return { godz: "16:00", noc: false };
  const d = zIso(data); const zach = ZACHOD[d.getMonth()];
  const wieczor = tv ? (ziarno % 2 ? 20.5 : 18) : [17, 18, 19][ziarno % 3];
  if (swiatla) return { godz: godzinaZ(wieczor), noc: wieczor + 0.5 > zach, opis: wieczor + 0.5 > zach ? "przy sztucznym oświetleniu — jupitery włączone godzinę przed meczem" : undefined };
  const h = Math.min(wieczor, Math.floor(zach - 2.25)); // 105 min + zapas przed zmrokiem
  return { godz: godzinaZ(Math.max(12, h)), noc: false, opis: h < wieczor ? `o ${godzinaZ(Math.max(12, h))} — gospodarz nie ma sztucznego oświetlenia, mecz musi skończyć się przed zmrokiem` : undefined };
}

/** Większy obiekt z licencją w mieście/województwie gospodarza (stadiony klubów świata gry). */
export function stadionZastepczy(s: StanGry, gosp: Klub | undefined, potrzeba: number, miasto?: string, woj?: string): Klub | undefined {
  const m = miasto ?? gosp?.miasto, w = woj ?? gosp?.woj;
  const kand = Object.values(s.kluby).filter((k) => k !== gosp && !k.pozaLiga && !k.pozaPiramida && k.poziom <= 3 && (k.pojemnosc ?? 0) >= Math.min(potrzeba, 15000) && (k.miasto === m || (!!w && k.woj === w)));
  return kand.sort((a, b) => (a.miasto === m ? 0 : 1) - (b.miasto === m ? 0 : 1) || (a.pojemnosc ?? 0) - (b.pojemnosc ?? 0))[0];
}

/** Oprawa meczów generatora (STS PP i finały ZPN): godzina, światła, przeniesienie stadionu, sufit frekwencji. */
export function oprawModel(s: StanGry, roz: Rozgrywki, ziarno: number) {
  for (const r of roz.rundy) for (const m of r.mecze) {
    if (m.zKariery) continue;
    const kd = m.dom.id ? s.kluby[m.dom.id] : undefined;
    const fin = r.nazwa === "Finał" && roz.kod === "STS";
    const gz = godzinaPucharu(m.data, maSwiatla(kd, m.dom), TV.has(m.transmisja ?? ""), fin, haszDna(m.id) ^ ziarno);
    m.godz = gz.godz; m.swiatla = gz.noc || undefined;
    if (fin || m.neutralny || !kd?.pojemnosc) continue;
    if (m.widzowie > kd.pojemnosc) {
      const z = m.gosc.poziom <= 2 && kd.pojemnosc < 2500 ? stadionZastepczy(s, kd, m.widzowie) : undefined;
      if (z) { m.obiekt = `${z.stadion || `stadion ${dopKlubu(z.nazwa)}`}, ${z.miasto} (przeniesiony — za mały obiekt gospodarza)`; m.przeniesiony = true; m.widzowie = Math.min(m.widzowie, z.pojemnosc ?? m.widzowie); }
      else { m.widzowie = kd.pojemnosc; m.komplet = true; }
    }
  }
}

export interface OprawaMeczu {
  transmisja?: string; medium?: "tv" | "region" | "stream"; format?: string;
  godz: string; noc: boolean; obiekt?: string; pojemnosc?: number; widzowie?: number; opis: string[]; premia?: number; runda: string;
}
const PREMIE = (r: number) => (r >= 6 ? PREMIE_PP_CENTRALNY.finalista : PREMIE_PP_CENTRALNY.przegranyWRundzie[r] ?? 0); // pkt 14 regulaminu (data/nagrodyCentralne.ts)

/** Oprawa meczu klubu gracza (przekazywana do MeczNaZywo → transmisja, 3D, nagłówek). */
export function oprawaMeczuGracza(s: StanGry, domId: string, goscId: string, o: { faza: "regionalny" | "glowny"; runda: number; nazwaRundy: string; ostatnia: boolean; data: Date; kodZpn?: string; woj?: string }): OprawaMeczu {
  const kd = s.kluby[domId], kg = s.kluby[goscId]; const opis: string[] = [];
  const ziarno = haszDna(`opr:${s.sezon}:${o.faza}:${o.runda}:${domId}:${goscId}`);
  let transmisja: string | undefined, medium: OprawaMeczu["medium"], format: string | undefined;
  if (o.faza === "glowny") {
    const minP = Math.min(kd?.poziom ?? 9, kg?.poziom ?? 9);
    if (o.runda === 0) { transmisja = `stream klubowy ${kd?.nazwa ?? ""}`.trim(); medium = "stream"; format = "runda wstępna — transmisja klubowa"; }
    else if (o.runda >= 3 || minP === 1 || ziarno % 3 === 0) { transmisja = "Kanał Stadion"; medium = "tv"; format = `STS Puchar Polski — ${o.nazwaRundy}, transmisja na żywo`; }
    else { transmisja = "Związkowa platforma wideo"; medium = "stream"; format = `STS Puchar Polski — ${o.nazwaRundy}, transmisja internetowa związku`; }
    opis.push(`📺 ${transmisja}${medium === "tv" ? " — mecz pokazywany w telewizji" : ""}.`);
    const premia = PREMIE(o.runda);
    if (premia) opis.push(`💰 Premia PZPN za grę w tej rundzie: ${premia.toLocaleString("pl-PL")} zł (tyle dostaje przegrany tej rundy — zwycięzca gra o wyższą stawkę).`);
  } else if (o.ostatnia) {
    transmisja = `Pasmo ${o.woj ? o.woj[0].toUpperCase() + o.woj.slice(1) : "Regionalne"}`; medium = "region"; format = `finał ${o.nazwaRundy} — regionalna telewizja`;
    opis.push(`📺 Finał pokazuje ${transmisja}.`);
  }
  const final = o.faza === "glowny" && o.ostatnia;
  const iso = `${o.data.getFullYear()}-${String(o.data.getMonth() + 1).padStart(2, "0")}-${String(o.data.getDate()).padStart(2, "0")}`;
  const gz = godzinaPucharu(iso, maSwiatla(kd), medium === "tv", final, ziarno);
  if (gz.opis) opis.push(`🕒 Początek ${gz.opis.startsWith("o ") ? gz.opis : `o ${gz.godz} ${gz.opis}`}.`);
  let obiekt: string | undefined, pojemnosc = kd?.pojemnosc, widzowie: number | undefined;
  if (final) { obiekt = "PGE Narodowy, Warszawa"; pojemnosc = 58000; widzowie = 44000 + (ziarno % 9000); opis.push("🏟 Finał na PGE Narodowym — formalnym gospodarzem zwycięzca pierwszej pary półfinałowej."); }
  else if (kd && kg && kg.poziom < kd.poziom) {
    const popyt = Math.round((kd.pojemnosc ?? 500) * 1.6 + (kd.poziom - kg.poziom) * 400 * (kg.poziom <= 2 ? 3 : 1));
    if ((kd.pojemnosc ?? 0) < 2500 && kg.poziom <= 2 && o.faza === "glowny") {
      const z = stadionZastepczy(s, kd, popyt);
      if (z) { obiekt = `${z.stadion || `stadion ${dopKlubu(z.nazwa)}`}, ${z.miasto}`; pojemnosc = z.pojemnosc; widzowie = Math.min(z.pojemnosc ?? popyt, popyt); opis.push(`🏟 Mecz przeniesiony na ${obiekt} (${(z.pojemnosc ?? 0).toLocaleString("pl-PL")} miejsc) — własny obiekt ${kd.nazwa} za mały na taki mecz; obiekt z licencją na ten szczebel.`); }
    }
    if (!widzowie && kd.pojemnosc) { widzowie = Math.min(kd.pojemnosc, popyt); if (popyt >= kd.pojemnosc) opis.push(`🎟 Komplet: ${kd.pojemnosc.toLocaleString("pl-PL")} widzów — przyjazd ${kg.nazwa} to święto ${wMiejscowosci(kd.miasto)}.`); }
  }
  return { transmisja, medium, format, godz: gz.godz, noc: gz.noc, obiekt, pojemnosc, widzowie, opis, premia: o.faza === "glowny" ? PREMIE(o.runda) : undefined, runda: o.nazwaRundy };
}
