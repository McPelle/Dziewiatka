// Pogoda w dniu treningu i stan boiska — deterministycznie z daty i miejscowości (klimat Polski wg miesiąca, regiony:
// wybrzeże, góry, kotliny, biegun zimna). Pogoda ma ciągłość: kilkudniowe „układy” (fronty, wyże), więc deszcz z
// poprzednich dni rozmięka murawę, a mróz po odwilży ją ścina. Na tej podstawie trener decyduje o przeniesieniu zajęć.
import { dolina, gorskie, kotlina, mrozne, nadmorskie } from "../../data/geografiaPogody"; // nie z ../pogoda — cykl pogoda ↔ generatorPogody
import type { Klub } from "../types";
import { losZ, wez } from "./los";
import { stanBoiskaTreninguMurawy } from "../murawa/hak";
import type { KodPogody, Miejsce, PogodaDnia, StanBoiska, Szczebel } from "./typy";
import { wMiejscowosci } from "../audyt2026/miejsce";

// Średnia temperatura popołudniowa (°C) i szansa opadu w danym dniu — klimat Polski (IMGW, normy 1991–2020, zaokr.).
const T_MIES = [1, 3, 8, 14, 19, 22, 24, 24, 19, 13, 7, 2];
const OPAD_MIES = [0.42, 0.38, 0.38, 0.36, 0.42, 0.44, 0.45, 0.4, 0.36, 0.38, 0.45, 0.46];
const DZIEN_MS = 86400000;
const nrDniaDaty = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DZIEN_MS);

const OPIS: Record<KodPogody, [string, string]> = {
  slonce: ["słonecznie", "☀️"], pochmurno: ["pochmurno", "☁️"], wiatr: ["silny wiatr", "🌬️"], deszcz: ["deszcz", "🌧️"], ulewa: ["ulewa", "⛈️"],
  snieg: ["śnieg", "❄️"], mroz: ["mróz", "🥶"], mgla: ["mgła", "🌫️"], upal: ["upał", "🥵"],
};

/** Region klimatyczny miejscowości (do ziarna „układu pogody”: sąsiednie kluby mają podobną pogodę). */
function region(miasto: string, woj?: string): string { return woj ?? (nadmorskie(miasto) ? "morze" : gorskie(miasto) ? "gory" : "nizina"); }

/** Pogoda dnia (popołudnie / wieczór) w miejscowości klubu. */
export function pogodaDnia(miasto: string, data: Date, woj?: string, wieczor = false): PogodaDnia {
  const n = nrDniaDaty(data), m = data.getMonth();
  const reg = region(miasto, woj);
  // układ synoptyczny: 3–4 dni o podobnym charakterze (anomalia temperatury i „mokrości”)
  const blok = Math.floor((n + (haszReg(reg) % 3)) / 3.5);
  const u = losZ("uklad", reg, blok);
  const anomT = (u() + u() + u() - 1.5) * 7; // ~N(0; 3,5 °C)
  const mokro = u() * 0.7 + 0.3 * u();       // 0–1
  const d = losZ("pogoda", miasto, n);
  let t = T_MIES[m] + anomT + (d() - 0.5) * 4;
  if (gorskie(miasto)) t -= 3;
  if (mrozne(miasto) && (m <= 2 || m >= 10)) t -= 2;
  if (nadmorskie(miasto) && m >= 5 && m <= 7) t -= 2; // bryza
  if (wieczor) t -= m >= 4 && m <= 8 ? 4 : 2;
  const pOpad = Math.min(0.92, OPAD_MIES[m] * (0.45 + mokro * 1.2));
  const opad = d() < pOpad ? Math.round((d() ** 2.2) * 26 * 10) / 10 + 0.3 : 0;
  let wiatr = Math.round(8 + d() * 22 + (nadmorskie(miasto) ? 12 : 0) + (mokro > 0.75 ? 10 : 0));
  let kod: KodPogody;
  if (opad > 0) kod = t <= 0.5 ? "snieg" : opad >= 12 ? "ulewa" : "deszcz";
  else if (t <= -4) kod = "mroz";
  else if (t >= 29) kod = "upal";
  else if ((kotlina(miasto) || dolina(miasto)) && (m >= 9 && m <= 11) && d() < 0.3) kod = "mgla";
  else if (wiatr >= 38) kod = "wiatr";
  else kod = d() < 0.45 - mokro * 0.25 ? "slonce" : "pochmurno";
  if (kod === "wiatr") wiatr = Math.max(wiatr, 40);
  return { kod, nazwa: OPIS[kod][0], ikona: OPIS[kod][1], temp: Math.round(t), opad, wiatr };
}
function haszReg(r: string): number { let h = 7; for (const c of r) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

/** Suma opadów z ostatnich dni (łącznie z dzisiejszym) i najniższa temperatura. */
function ostatnieDni(miasto: string, data: Date, woj: string | undefined, ile: number): { opad: number; snieg: number; minT: number } {
  let opad = 0, snieg = 0, minT = 99;
  for (let i = 0; i < ile; i++) {
    const x = new Date(data); x.setDate(x.getDate() - i);
    const p = pogodaDnia(miasto, x, woj);
    opad += p.opad * (i === 0 ? 1 : i === 1 ? 0.8 : 0.5);
    if (p.kod === "snieg") snieg += p.opad;
    else if (p.temp > 3) snieg = Math.max(0, snieg - 4); // odwilż
    minT = Math.min(minT, p.temp);
  }
  return { opad, snieg, minT };
}

/** Stan głównego boiska treningowego klubu. */
export function stanBoiska(k: Klub, data: Date, pog: PogodaDnia): StanBoiska {
  const mur = stanBoiskaTreninguMurawy(k); if (mur) return mur; // engine/murawa: płyta stadionu klubu gracza (śnieg, mróz, zalanie, łysiny)
  const murawa = k.murawa ?? (k.poziom <= 2 ? "podgrzewana" : "naturalna");
  const o = ostatnieDni(k.miasto, data, k.woj, 3);
  const m = data.getMonth();
  if (murawa === "sztuczna") {
    if (o.snieg >= 8 && pog.temp <= 2) return { kod: "zasniezony", opis: "sztuczna murawa pod grubą warstwą śniegu" };
    if (o.snieg >= 2 && pog.temp <= 2) return { kod: "dobry", opis: "sztuczna murawa odśnieżona przed zajęciami" };
    if (pog.temp <= -3) return { kod: "twardy", opis: "zmrożona, śliska sztuczna murawa" };
    return { kod: "dobry", opis: "sztuczna murawa w dobrym stanie" };
  }
  if (murawa === "podgrzewana") {
    if (o.opad >= 40) return { kod: "grzaski", opis: "murawa nasiąknięta mimo drenażu" };
    return { kod: "dobry", opis: "podgrzewana murawa w dobrym stanie" };
  }
  if (o.snieg >= 3 && pog.temp <= 2) return { kod: "zasniezony", opis: "boisko pod śniegiem" };
  if (o.minT <= -3 && pog.temp <= 1) return { kod: "zmrozony", opis: "zmarznięta, twarda jak beton murawa" };
  if (o.opad >= 16 || pog.opad >= 11) return { kod: "zalany", opis: "boisko zalane — kałuże w polu karnym" };
  if (o.opad >= 8) return { kod: "grzaski", opis: "grząska, rozmiękła murawa" };
  if (m >= 6 && m <= 7 && o.opad < 0.5 && pog.temp >= 26) return { kod: "twardy", opis: "wysuszona, twarda murawa" };
  return { kod: "dobry", opis: "murawa w dobrym stanie" };
}

/** Czy o tej porze jest już ciemno (zajęcia wieczorne od października do marca). */
export function ciemnoO(data: Date, godz: number): boolean {
  const m = data.getMonth();
  const zachod = [15.8, 16.7, 17.6, 19.4, 20.3, 21.0, 20.8, 20.0, 18.9, 17.7, 15.9, 15.5][m]; // ok. zachodu słońca (czas lokalny)
  return godz + 0.5 > zachod;
}

const NR = (k: Klub, ile: number) => 1 + (haszReg(k.id) % ile);

/** Nazwane miejsca zajęć klubu (stałe dla klubu — orlik przy tej samej szkole co tydzień). */
export function miejsca(k: Klub, szczebel: Szczebel): Record<"glowne" | "sztuczne" | "orlik" | "sala" | "hala" | "silownia" | "wideo" | "odnowa", Miejsce> {
  const baza = k.obiekty?.baza ?? 0;
  const r = losZ("miejsca", k.id);
  const stadion = k.stadion || `stadion ${wMiejscowosci(k.miasto)}`;
  const glowne: Miejsce = szczebel === "pro"
    ? (k.poziom <= 2 || baza >= 2 ? { kod: "baza", nazwa: wez(r, ["boisko nr 2 w ośrodku treningowym", "boisko treningowe przy stadionie", "główna płyta ośrodka treningowego"]), nawierzchnia: k.poziom <= 2 ? "podgrzewana" : "naturalna" }
      : { kod: "boczne", nazwa: "boczne boisko przy stadionie", nawierzchnia: "naturalna" })
    : szczebel === "polpro"
      ? { kod: baza >= 1 ? "boczne" : "stadion", nazwa: baza >= 1 ? "boczne boisko przy stadionie" : `płyta główna (${stadion})`, nawierzchnia: k.murawa === "sztuczna" ? "sztuczna" : "naturalna" }
      : { kod: "stadion", nazwa: k.murawa === "sztuczna" ? "własne boisko ze sztuczną nawierzchnią" : wez(r, ["własne boisko", "boisko przy klubie", "płyta przy budynku klubowym"]), nawierzchnia: k.murawa === "sztuczna" ? "sztuczna" : "naturalna" };
  return {
    glowne,
    sztuczne: { kod: "sztuczne", nazwa: szczebel === "pro" ? "boisko ze sztuczną nawierzchnią w ośrodku" : wez(r, ["sztuczne boisko miejskiego ośrodka sportu", "sztuczne boisko przy hali miejskiej", "boisko ze sztuczną trawą przy szkole"]), nawierzchnia: "sztuczna" },
    orlik: { kod: "orlik", nazwa: wez(r, [`orlik przy Szkole Podstawowej nr ${NR(k, 6)}`, "orlik przy szkole w centrum", "orlik przy zespole szkół", "gminny orlik"]), nawierzchnia: "sztuczna", maly: true },
    sala: { kod: "sala", nazwa: wez(r, ["sala gimnastyczna w szkole", "hala sportowa gminy", "sala gimnastyczna zespołu szkół", "hala miejskiego ośrodka sportu"]), nawierzchnia: "parkiet", maly: true },
    hala: { kod: "hala", nazwa: "hala pneumatyczna nad boiskiem ze sztuczną trawą", nawierzchnia: "sztuczna" },
    silownia: { kod: "silownia", nazwa: szczebel === "pro" ? "siłownia klubowa" : szczebel === "polpro" ? "siłownia w budynku klubowym" : "miejska siłownia (karnety od sponsora)", nawierzchnia: "brak" },
    wideo: { kod: "wideo", nazwa: szczebel === "pro" ? "sala odpraw" : "szatnia (laptop i telewizor)", nawierzchnia: "brak" },
    odnowa: { kod: "odnowa", nazwa: k.poziom <= 2 ? "centrum odnowy (basen, krioterapia)" : "basen miejski i sauna", nawierzchnia: "brak" },
  };
}
