// Reprezentacje z perspektywy KLUBU gracza (paczka 3, #57/#814): kalendarz kadr i powołań, bieżące zgrupowanie zawodnika.
// Nie losuje niczego — tylko czyta wspólne API: okna FIFA (engine/kalendarz.oknaFifa — kalendarz FIFA 2026–2030), powołania
// wszystkich federacji (generatorReprezentacji/powolaniaApi.powolaniNaDzien: PZPN + świat), mecze Polski (stan PZPN) i turnieje
// finałowe kadr A (stan świata). Stan NIE jest tworzony (brak stanu = brak wpisów), więc UI może pytać bez skutków ubocznych.
// Zasady w tekstach: zał. 1 RSTP FIFA (obowiązek zwolnienia na okna i turnieje kadr A; młodzieżowe — za zgodą klubu),
// kalendarz szczebla (Ekstraklasa pauzuje w oknach; niższe ligi grają — przerwa ich nie dotyczy).
import type { StanGry, Zawodnik } from "../types";
import { kalendarzSzczebla, oknaFifa, rokJesieni } from "../kalendarz";
import { powolaniNaDzien, type PowolanieInfo } from "../generatorReprezentacji/powolaniaApi";
import type { StanReprezentacji } from "../generatorReprezentacji/typy";
import type { StanSwiata } from "../generatorSwiataReprezentacji/typy";
import { nazwaKraju } from "../generatorSwiataReprezentacji/kraje";
import { dataGry } from "../extranet";

export interface WpisKadry { data: string; ikona: string; tekst: string; waga: 1 | 2 | 3 }

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const kr = (t: string) => `${t.slice(8, 10)}.${t.slice(5, 7)}`;
const plus = (t: string, dni: number) => { const d = new Date(`${t}T12:00:00`); d.setDate(d.getDate() + dni); return iso(d); };
const nazwaKat = (kraj: string, kat: string) => (kat === "A" ? kraj : `${kraj} ${kat.replace(/^U(\d)/, "U-$1")}`);

/** Okna FIFA (przerwy na kadrę) w sezonach od `odRJ` do `doRJ` (rok jesieni), z informacją, czy liga klubu pauzuje. */
export function oknaKadry(s: StanGry, odRJ: number, doRJ: number): WpisKadry[] {
  const k = s.kluby[s.mojKlub]; const liga = s.ligi[(k?.poziom ?? 1) - 1];
  const pauza = !!kalendarzSzczebla(liga?.nazwa ?? "", liga?.poziom ?? 1).przerwyFifa;
  const out: WpisKadry[] = [];
  for (let r = odRJ; r <= doRJ; r++) for (const [a, b] of oknaFifa(r)) {
    const od = iso(a), dO = iso(b), dni = Math.round((b.getTime() - a.getTime()) / 864e5) + 1;
    // kalendarz FIFA 2026–2030: wrzesień i październik połączone w jedno okno (16 dni, do 4 meczów), listopad i marzec — po 2 mecze
    out.push({ data: od, ikona: "🌍", waga: 2, tekst: `Okno FIFA ${kr(od)}–${kr(dO)} (${dni >= 14 ? "podwójne, do 4 meczów kadry" : "do 2 meczów kadry"}) — przerwa na kadrę. ${pauza ? "Twoja liga pauzuje (terminy kolejek przesunięte)." : "Twoja liga gra normalnie — przerwa dotyczy Ekstraklasy; powołani reprezentanci opuszczają klub."} Kadry A: obowiązkowe zwolnienie zawodnika.` });
    out.push({ data: dO, ikona: "🏁", waga: 1, tekst: `Koniec okna FIFA — powroty reprezentantów do klubów (zawodnicy spoza Europy wracają dzień później).` });
  }
  return out;
}

/** Powołania zawodników klubu (wszystkie federacje) widoczne w dniach [od, do]: jeden wpis na wyjazd i jeden na powrót. */
export function powolaniaKlubu(s: StanGry, od: string, doD: string, klubId = s.mojKlub): { z: Zawodnik; p: PowolanieInfo }[] {
  const out = new Map<string, { z: Zawodnik; p: PowolanieInfo }>();
  for (let t = od; t <= doD; t = plus(t, 1)) {
    let lista: PowolanieInfo[] = [];
    try { lista = powolaniNaDzien(s, t); } catch { lista = []; }
    for (const p of lista) {
      const z = s.zawodnicy[p.zawodnikId]; if (!z || z.klubId !== klubId || p.zwolniony) continue;
      const kl = `${p.zawodnikId}|${p.zgrupowanieId}`; if (!out.has(kl)) out.set(kl, { z, p });
    }
  }
  return [...out.values()].sort((a, b) => a.p.od.localeCompare(b.p.od));
}

/** Wpisy kalendarza: okna FIFA, powołania i powroty zawodników klubu, mecze reprezentacji Polski, turnieje finałowe kadr A świata. */
export function wpisyKadrKalendarza(s: StanGry, dzisIso: string): WpisKadry[] {
  const rJ = rokJesieni(s.sezon);
  const out: WpisKadry[] = oknaKadry(s, rJ, rJ + 2);
  // powołania zawodników klubu: od miesiąca wstecz do ~3 miesięcy naprzód (lista ogłaszana 10–21 dni przed zgrupowaniem)
  for (const { z, p } of powolaniaKlubu(s, plus(dzisIso, -31), plus(dzisIso, 92))) {
    const kad = nazwaKat(p.kraj, String(p.kat));
    out.push({ data: p.od, ikona: "🛫", waga: 3, tekst: `Powołanie: ${z.imie} ${z.nazwisko} — ${kad}${p.rezerwowy ? " (lista rezerwowa)" : ""}, zgrupowanie ${kr(p.od)}–${kr(p.do)}${p.obowiazkowe ? " (zwolnienie obowiązkowe)" : " (za zgodą klubu)"}` });
    if (!p.rezerwowy) out.push({ data: plus(p.do, 1), ikona: "🛬", waga: 2, tekst: `Powrót z kadry: ${z.imie} ${z.nazwisko} (${kad})` });
  }
  // mecze Polski — tylko gdy stan PZPN już istnieje (nie tworzymy go z UI)
  const pz = (s as StanGry & { reprezentacjePZPN?: StanReprezentacji }).reprezentacjePZPN;
  if (pz?.mecze) for (const m of Object.values(pz.mecze)) {
    if (m.kat !== "A" && !powolaniaKlubu(s, m.data, m.data).some(({ p }) => p.kraj === "Polska" && p.kat === m.kat)) continue;
    if (m.data < plus(dzisIso, -60) || m.data > plus(dzisIso, 400)) continue;
    const wynik = m.gd != null && m.data <= dzisIso ? ` ${m.gd}:${m.gg}${m.karne ? ` (k. ${m.karne[0]}:${m.karne[1]})` : ""}` : "";
    out.push({ data: m.data, ikona: "🇵🇱", waga: m.kat === "A" ? 3 : 2, tekst: `${nazwaKat("Polska", m.kat)}: ${m.dom} – ${m.gosc}${wynik} · ${m.faza}${m.miejsce ? ` · ${m.miejsce}` : ""}${m.orient ? " (termin orientacyjny)" : ""}` });
  }
  // turnieje finałowe kadr A (MŚ, EURO, Copa, PNA, Puchar Azji, Złoty Puchar, OFC) — start i finał
  const sw = (s as StanGry & { swiatReprezentacji?: StanSwiata }).swiatReprezentacji;
  if (sw?.edycje) for (const e of Object.values(sw.edycje)) {
    if (e.kat !== "A" || (e.def !== "turniej" && e.def !== "goldcup") || !e.par?.start) continue;
    if (e.par.start < plus(dzisIso, -60) || e.par.start > plus(dzisIso, 800)) continue;
    const gosp = e.gosp?.length && !e.nazwa.includes("(") ? ` (${e.gosp.length > 1 ? "gospodarze" : "gospodarz"}: ${e.gosp.map((g) => nazwaKraju(g)).join(", ")})` : "";
    out.push({ data: e.par.start, ikona: "🏆", waga: 2, tekst: `Start: ${e.nazwa}${gosp}${e.par.zwol ? "" : " — kluby muszą zwolnić powołanych (lista 21 dni przed startem)"}` });
    const fin = e.par.ko?.[e.par.ko.length - 1];
    if (fin) out.push({ data: fin[1], ikona: "🏆", waga: 2, tekst: `Finał: ${e.nazwa}` });
  }
  return out.sort((a, b) => a.data.localeCompare(b.data) || b.waga - a.waga);
}

/** Bieżące zgrupowanie zawodnika (profil): „Kambodża U-20 — zgrupowanie 21.09–07.10” albo null. */
export function zgrupowanieZawodnika(s: StanGry, z: Zawodnik, dzisIso: string): string | null {
  let lista: PowolanieInfo[] = [];
  try { lista = powolaniNaDzien(s, dzisIso); } catch { return null; }
  const p = lista.find((x) => x.zawodnikId === z.id && !x.zwolniony); if (!p) return null;
  return `${nazwaKat(p.kraj, String(p.kat))} — ${p.rezerwowy ? "lista rezerwowa" : "zgrupowanie"} ${kr(p.od)}–${kr(p.do)}`;
}

/** Jak `zgrupowanieZawodnika`, w dniu bieżącym gry (dataGry — okres przygotowawczy albo tydzień kolejki). */
export function zgrupowanieTeraz(s: StanGry, z: Zawodnik): string | null {
  try { return zgrupowanieZawodnika(s, z, iso(dataGry(s))); } catch { return null; }
}
