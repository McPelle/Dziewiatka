// „Co dziś ważne” — podsumowanie dnia gry (czysta funkcja, do pulpitu): data, pora roku i słońce, święto, pogoda,
// dzisiejszy/jutrzejszy mecz (godzina wg realiów szczebla, wyjazd: środek transportu i zbiórka), urodziny w kadrze,
// nieobecni z powodów życiowych (praca, wesele, wyjazd), najnowszy artykuł prasy.
// Nie zmienia stanu gry. Moduł ładowany tylko przez UI (importuje plan tygodnia i pogodę — bez cykli z sezon.ts).
import { dzisiaj as dzisiajPlan, fmtData } from "../dzien";
import { pogodaDzisiaj } from "../generatorPogody";
import { dataGry } from "../extranet";
import { dataUrodzenia } from "../swiat";
import type { StanGry } from "../types";
import { godzinaMeczuRealna } from "./godziny";
import { planWyjazdu } from "./podroz";
import { poraRoku, type PoraRoku } from "./pora";
import { imieINazwisko } from "../odmiana";

export type CelWpisu = "transfery" | "sklad" | "klub";
export interface WpisDnia { ikona: string; tekst: string; gdzie?: CelWpisu; pilne?: boolean }
export interface Dzisiaj { naglowek: string; pora: PoraRoku; wpisy: WpisDnia[] }

const DNI = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];

/** Dane „Co dziś ważne” (bez spraw do decyzji — te liczy UI). */
export function coDzisWaznePodsumowanie(s: StanGry): Dzisiaj | null {
  const k = s.kluby[s.mojKlub]; if (!k) return null;
  let plan: ReturnType<typeof dzisiajPlan> | null = null;
  try { plan = s.okres ? null : dzisiajPlan(s); } catch { plan = null; }
  let data: Date;
  try { data = dataGry(s); } catch { data = plan?.data ?? new Date(); }
  const pora = poraRoku(data, k.miasto, k.woj);
  const wpisy: WpisDnia[] = [];
  if (pora.swieto) wpisy.push({ ikona: "🎌", tekst: `${pora.swieto.nazwa} — ${pora.swieto.uwaga}.` });
  // mecz dziś / jutro
  if (plan && !s.koniecSezonu) {
    const lg = s.ligi[k.poziom - 1];
    const para = lg?.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
    if (para) {
      const dniDo = plan.typ === "mecz" ? 0 : plan.typ === "odprawa" ? 1 : -1;
      if (dniDo >= 0) {
        const dzienMeczu = new Date(data); dzienMeczu.setDate(dzienMeczu.getDate() + dniDo);
        const g = godzinaMeczuRealna(s, para[0], s.kolejka, dzienMeczu);
        const dom = para[0] === s.mojKlub; const ryw = s.kluby[dom ? para[1] : para[0]];
        wpisy.push({ ikona: "⚽", tekst: `${dniDo === 0 ? "Dziś" : "Jutro"} mecz ${dom ? "u siebie" : "na wyjeździe"}: ${dom ? `${k.nazwa} – ${ryw?.nazwa}` : `${ryw?.nazwa} – ${k.nazwa}`}, godz. ${g.godz}. ${g.opis}`, gdzie: "sklad", pilne: dniDo === 0 });
        if (!dom) { const w = planWyjazdu(s, para[0], g.godz); if (w) wpisy.push({ ikona: "🚌", tekst: w.nocleg ? `${w.srodek[0].toUpperCase()}${w.srodek.slice(1)}: wyjazd ${dniDo === 1 ? "dziś" : "wczoraj"} o ${w.zbiorka}, nocleg przed meczem (${w.km} km).` : `${w.srodek[0].toUpperCase()}${w.srodek.slice(1)}: zbiórka ${dniDo === 0 ? "dziś" : "jutro"} o ${w.zbiorka} ${w.miejsceZbiorki} (${w.km} km).` }); }
      }
    }
  }
  try { const p = pogodaDzisiaj(s); if (p) wpisy.push({ ikona: "🌦", tekst: `Pogoda — ${p.tekst}.` }); } catch { /* bez pogody */ }
  // urodziny w kadrze (dzień i miesiąc z daty urodzenia — prawdziwej albo stałej z id)
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const dd = `${String(data.getDate()).padStart(2, "0")}.${String(data.getMonth() + 1).padStart(2, "0")}`;
  const urodz = kadra.filter((z) => dataUrodzenia(z, s.sezon).startsWith(dd));
  if (urodz.length) wpisy.push({ ikona: "🎂", tekst: `Urodziny: ${urodz.map((z) => { const r = Number(dataUrodzenia(z, s.sezon).slice(6)); return `${imieINazwisko(z)} (${data.getFullYear() - r} l.)`; }).join(", ")} — tort w szatni po treningu.` });
  // nieobecni z powodów życiowych (bez kontuzji i kartek — te pokazuje lista spraw)
  const nied = kadra.filter((z) => s.niedostepni?.[z.id]);
  if (nied.length) {
    // P7 (punkt 53): ten sam powód raz, z listą nazwisk („Zgłoszenie: poza listą (…): A, B, C”) — zamiast pięciu powtórzeń na telefonie
    const powod = (z: (typeof nied)[number]) => s.niedostepni[z.id].replace(/^[^\p{L}]+/u, "").replace(/^Extranet:\s*/, "");
    const grupy = new Map<string, string[]>();
    for (const z of nied.slice(0, 8)) { const p = powod(z); grupy.set(p, [...(grupy.get(p) ?? []), z.nazwisko]); }
    const opis = [...grupy].map(([p, kto]) => (kto.length > 1 ? `${p}: ${kto.join(", ")}` : `${kto[0]} — ${p}`)).join("; ");
    wpisy.push({ ikona: "🧳", tekst: `Niedostępni: ${opis}${nied.length > 8 ? ` (+${nied.length - 8})` : ""}.`, gdzie: "sklad" });
  }
  const art = s.prasa?.[0];
  if (art && art.sezon === s.sezon && s.kolejka - art.kolejka <= 1) wpisy.push({ ikona: "📰", tekst: `${art.gazeta}: „${art.tytul}”` });
  const naglowek = `${DNI[data.getDay()][0].toUpperCase()}${DNI[data.getDay()].slice(1)}, ${fmtData(data)} · ${pora.ikona} ${pora.nazwa}`;
  return { naglowek, pora, wpisy };
}
