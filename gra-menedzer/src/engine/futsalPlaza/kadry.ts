// Futsal i piłka plażowa — powołania do reprezentacji: futsal (A, U-19), plaża (A). Kadry kobiet tylko w katalogu
// (postacie w grze to mężczyźni). Terminy zgrupowań i rywale — model; próg: ocena halowa/plażowa z meczów i szczebel ligi.
import type { StanGry, Zawodnik } from "../types";
import { dataB, dzienB, isoB, logB, osobaB, pelne, txtB } from "../smaczkiB/stan";
import { losFP, odczytFP, terminDzis } from "./stan";
import { odm } from "../losuj";
import { tekstFP } from "./rozmowy";
import { KADRY_FP } from "./rozgrywki";
import type { Dyscyplina, OsobaFP } from "./typy";
import { kwalifikujeSieDoPolski, naKadrze } from "../generatorReprezentacji/powolaniaApi";
import { KADRY } from "../generatorReprezentacji/dane";
import { rokUr } from "../generatorReprezentacji/pula";

/** 2.1.20: FIFA Futsal International Match Calendar 2025–2028 (FIFA, wersja ostateczna 28.08.2025) — okna reprezentacji A:
 *  Type I — zwolnienie zawodników od poniedziałku rano do środy wieczorem następnego tygodnia, najwyżej 4 mecze; Type II — od niedzieli
 *  rano do środy, najwyżej 2 mecze. Turnieje finałowe (EURO 21.01–8.02.2026, MŚ 7–29.10.2028) — swiat.ts / reprezentacje.ts.
 *  2.1.23 (a): 24.01–6.02.2028 to w kalendarzu FIFA okno „Championships for »A« representative teams of all confederations” — UEFA nie
 *  rozgrywa wtedy EURO (EURO co 4 lata: 2026, 2030 — uefa.com); wcześniejszy dopisek „EURO … 2028” był błędny. Zwolnienie na turnieje
 *  finałowe (IMC, s. 2): MŚ — rano 12 dni przed startem, mistrzostwa konfederacji — rano 10 dni przed startem, do rana dnia po ostatnim
 *  meczu drużyny (`zwolnienieReprFP`, reprezentacje.ts).
 *  MODEL: po 2028 — okna jak w 2027 (kalendarz na kolejny cykl nieopublikowany). */
export const OKNA_FIFA_FUTSAL: Record<number, { od: string; do: string; typ: "I" | "II"; mecze: number }[]> = {
  2025: [["01-27", "02-05"], ["03-03", "03-12"], ["04-07", "04-16"], ["09-15", "09-24"], ["10-13", "10-22"], ["11-09", "11-12", "II"], ["12-15", "12-24"]].map(o),
  2026: [["04-06", "04-15"], ["10-12", "10-21"], ["11-02", "11-11"], ["12-06", "12-09", "II"]].map(o),
  2027: [["02-22", "03-03"], ["04-12", "04-21"], ["09-06", "09-15"], ["10-11", "10-20"], ["12-13", "12-22"]].map(o),
  2028: [["04-10", "04-19"], ["09-03", "09-06", "II"], ["12-10", "12-13", "II"]].map(o),
};
function o(x: string[]) { const typ = x[2] === "II" ? "II" : "I"; return { od: x[0], do: x[1], typ, mecze: typ === "I" ? 4 : 2 } as const; }
/** Okna FIFA w roku `rok` (ISO od–do). */
export const oknaFifaFutsal = (rok: number) => (OKNA_FIFA_FUTSAL[rok] ?? (rok > 2028 ? OKNA_FIFA_FUTSAL[2027] : [])).map((w) => ({ ...w, od: `${rok}-${w.od}`, do: `${rok}-${w.do}` }));
/** Zawodnik na zgrupowaniu kadry w dniu `iso` (okno FIFA z powołania) — mecz klubowy hali tego dnia opuszcza. */
export const naZgrupowaniu = (o: OsobaFP, iso: string) => o.kadry.some((k) => !!k.od && !!k.do && k.od <= iso && iso <= k.do);

/** Okna zgrupowań (miesiąc, dzień): kadra A futsalu — początki okien FIFA (wyżej); U-19 futsalu i plaża — MODEL. */
export const OKNA: Record<string, [number, number][]> = {
  fA: [], // z OKNA_FIFA_FUTSAL (rok bieżący) — kadryFPDnia
  fU19: [[10, 6], [3, 3], [4, 20]],
  pA: [[6, 22], [7, 13], [8, 10], [9, 7]],
};
const RYWALE = ["Czechy", "Słowacja", "Węgry", "Chorwacja", "Słowenia", "Ukraina", "Litwa", "Łotwa", "Rumunia", "Portugalia", "Hiszpania", "Włochy", "Francja", "Niemcy", "Holandia", "Belgia", "Szwajcaria", "Gruzja", "Azerbejdżan", "Kazachstan"];
const PROGI: Record<string, { min: number; poziomMax: number; wiekMax?: number; wiekMin?: number; dysc: Dyscyplina }> = {
  fA: { min: 74, poziomMax: 2, wiekMin: 19, dysc: "futsal" },
  fU19: { min: 58, poziomMax: 4, wiekMax: 19, dysc: "futsal" },
  pA: { min: 70, poziomMax: 2, wiekMin: 18, dysc: "plaza" },
};
/** 2.1.23 (a): edycja ME U-19 w futsalu, do której liczy się dzień `iso` — turniej finałowy kończy się 3.10 roku R (uefa.com „2027 U19 Futsal
 *  EURO: Match dates”); edycje co 2 lata od 2027 (MODEL po 2027 — README H19). */
export const edycjaU19Futsal = (iso: string) => { const y = Number(iso.slice(0, 4)); let R = iso.slice(5) <= "10-03" ? y : y + 1; if ((R - 2027) % 2) R++; return Math.max(2027, R); };
/** 2.1.23 (a): najstarszy uprawniony rocznik ME U-19 w futsalu edycji R — „players born on or after 1 January 2008” dla 2027 (Regulations of the
 *  UEFA European Under-19 Futsal Championship 2026/27, rozdz. IV); wspólna definicja z kadrą U-19 11 × 11 (generatorReprezentacji/dane
 *  KADRY.U19.rocznik(rJ), rJ — rok jesieni cyklu = R − 1). */
export const rocznikU19Futsal = (R: number) => KADRY.U19.rocznik(R - 1) ?? R - 19;
/** 2.1.19 (H18/H39): czy osoba spełnia próg powołania do kadry `kod` (ten sam próg co powołania na zgrupowania — model).
 *  2.1.23 (a): U-19 — rocznik z regulaminu UEFA (`rocznikMin`; domyślnie edycja wg dnia gry) zamiast wieku w dniu; powołanie do kadry
 *  11 × 11 tego dnia (wspólne API `naKadrze`) ma pierwszeństwo — MODEL (zawodnik jest w jednym dniu na jednym zgrupowaniu). */
export function progKadry(s: StanGry, z: Zawodnik, o: OsobaFP, kod: string, rocznikMin?: number): boolean {
  const pr = PROGI[kod]; if (!pr) return false; const u = o.udzial[pr.dysc] ?? o.historia.find((h) => h.dysc === pr.dysc); if (!u || z.uraz) return false;
  const L = odczytFP(s)?.ligi[u.ligaKey]; const poziom = L?.poziom ?? 9;
  const iso = isoB(dataB(s)); let na11 = false; try { na11 = !!naKadrze(s, z.id, iso); } catch { na11 = false; }
  const wiekOk = pr.wiekMax ? rokUr(z, Number(iso.slice(0, 4))) >= (rocznikMin ?? rocznikU19Futsal(edycjaU19Futsal(iso))) : true;
  // 2.1.20: prawo gry dla Polski — wspólna reguła powołań 11 × 11 (generatorReprezentacji/powolaniaApi.kwalifikujeSieDoPolski)
  return kwalifikujeSieDoPolski(z) && !na11 && poziom <= pr.poziomMax && wiekOk && !(pr.wiekMin && z.wiek < pr.wiekMin) && o.rating[pr.dysc] >= pr.min;
}
export const nazwaKadry = (kod: string) => [...KADRY_FP.futsal, ...KADRY_FP.plaza].find((k) => k.kod === kod)?.nazwa ?? kod;

export function kadryFPDnia(s: StanGry, z: Zawodnik, o: OsobaFP): void {
  const dt = dataB(s);
  const fifa = oknaFifaFutsal(dt.getFullYear());
  for (const [kod, okna0] of Object.entries(OKNA)) {
    const okna: [number, number][] = kod === "fA" ? fifa.map((w) => [Number(w.od.slice(5, 7)), Number(w.od.slice(8, 10))]) : okna0;
    const ok = okna.findIndex(([mm, d]) => terminDzis(o, dt, mm, d, kod)); if (ok < 0) continue;
    const okno = kod === "fA" ? fifa[ok] : undefined;
    const pr = PROGI[kod];
    if (!progKadry(s, z, o, kod)) continue; // ten sam próg co turnieje reprezentacji (+ prawo gry dla Polski)
    const r = losFP(s, "kadraFP", z.id, kod, dzienB(s));
    if (!r.szansa(0.55 + (o.rating[pr.dysc] - pr.min) / 40)) continue;
    const rywal = r.wybierz(RYWALE); const kadra = nazwaKadry(kod);
    logB(s, osobaB(s, z.id), 31, "🇵🇱", tekstFP(s, "powolanie", `pow|${z.id}|${kod}|${dzienB(s)}`, { imie: pelne(z), kadra, rywal }), 3);
    const zagral = r.szansa(0.75); const gole = zagral ? r.int(0, pr.dysc === "plaza" ? 2 : 1) : 0;
    const ga = r.int(0, pr.dysc === "plaza" ? 7 : 5) + gole, gb = r.int(0, pr.dysc === "plaza" ? 7 : 5);
    const wynik = `${ga}:${gb}`;
    o.kadry.unshift({ d: dzienB(s), data: txtB(dt), kadra, dysc: pr.dysc, rywal, wynik, gole, zagral, ...(okno ? { od: okno.od, do: okno.do } : {}) });
    if (o.kadry.length > 30) o.kadry.length = 30;
    if (zagral) logB(s, osobaB(s, z.id), 31, "🏟", tekstFP(s, "kadra_mecz", `km|${z.id}|${kod}|${dzienB(s)}`, { kadra, rywal, wynik, imie: pelne(z), gole_t: gole ? odm(gole, "gol", "gole", "goli") : "bez gola", minuty: r.int(12, 34) }), 2);
    z.morale = Math.min(100, z.morale + 4);
  }
}

/** 2.1.19 (H39): statystyki reprezentacyjne osoby w każdej kategorii (A, U-19 futsalu, A plaży): powołania, mecze, gole, debiut, turnieje.
 *  Źródło danych: historia powołań (zgrupowania i mecze towarzyskie z 2.0.6 + mecze turniejów reprezentacji z 2.1.19 — swiat.ts). Kadry
 *  kobiet — tylko w katalogu (postacie gry to mężczyźni); młodzieżowych kadr plażowych PZPN nie prowadzi w źródłach — nie wymyślamy. */
export function statystykiKadry(o: OsobaFP | undefined) {
  const out = new Map<string, { kadra: string; dysc: Dyscyplina; powolania: number; mecze: number; gole: number; debiut?: string; turnieje: string[] }>();
  for (const k of [...(o?.kadry ?? [])].reverse()) {
    const x = out.get(k.kadra) ?? { kadra: k.kadra, dysc: k.dysc, powolania: 0, mecze: 0, gole: 0, turnieje: [] as string[] };
    x.powolania++; if (k.zagral) { x.mecze++; x.gole += k.gole || 0; x.debiut ??= `${k.data} vs ${k.rywal}`; }
    const t = (k as { turniej?: string }).turniej; if (t && !x.turnieje.includes(t)) x.turnieje.push(t);
    out.set(k.kadra, x);
  }
  return [...out.values()];
}
