// Punkt 42: indywidualny plan rozwoju zawodnika na sezon (IPR — jak w akademiach i klubach zawodowych: cele mierzalne,
// rozmowa przed sezonem, ocena okresowa, rozliczenie po sezonie). Cele z liczb gry: OVR, minuty (z agregatów), mecze,
// gole/asysty/czyste konta, średnia ocen, nowa pozycja (nauka z treningu), słabsza noga (umiejętność „slabN”), waga meczowa,
// dyscyplina (żółte). Rozliczenie: morale i zaufanie do trenera rosną za dotrzymany plan, spadają za plan nierealny
// lub zaniedbany (zawodnik bez minut, którymi go „kupiono”). Zapis: tylko klub gracza, jeden obiekt na zawodnika.
import { osobaP } from "../generatorRozmow/odmiana"; // pkt 47: „od Maksymiliana Soi” (LanguageTool PREP_CASUS)
import { um } from "../umiejetnosci";
import { nadwaga } from "../budowaGra";
import { dataGry } from "../extranet";
import { imieINazwisko } from "../odmiana";
import { ETYKIETA_POZ } from "../../data/pozycje";
import type { StanGry, Zawodnik } from "../types";
import { LZ, type CelPlanu, type PlanRozwoju, type RozliczeniePlanu } from "./typy";
import { statySezonu, sredniaOcen, sumuj } from "./odczyt";
import { stanStatystyk } from "./rejestr";
import { odm } from "../losuj";

const dataTxt = (d: Date) => `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
const ileMeczow = (s: StanGry) => { const k = s.kluby[s.mojKlub]; return Math.max(10, k ? (s.ligi[k.poziom - 1]?.terminarz.length ?? 30) : 30); };

/** Propozycje celów dopasowane do zawodnika (wiek, potencjał, pozycja, rola w kadrze, charakter). */
export function propozycjeCelow(s: StanGry, z: Zawodnik): CelPlanu[] {
  const out: CelPlanu[] = [];
  const m = ileMeczow(s);
  const luka = Math.max(0, z.potencjal - z.umiej);
  const dOvr = z.wiek <= 19 ? Math.min(7, Math.max(2, Math.round(luka / 3))) : z.wiek <= 23 ? Math.min(5, Math.max(1, Math.round(luka / 4))) : z.wiek <= 29 ? (luka >= 3 ? 2 : 1) : 0;
  if (dOvr > 0) out.push({ r: "ovr", cel: Math.floor(z.umiej) + dOvr, tekst: `Rozwój: OVR ${Math.floor(z.umiej) + dOvr} (+${dOvr})` });
  else out.push({ r: "ovr", cel: Math.floor(z.umiej) - 1, tekst: `Utrzymać poziom: OVR co najmniej ${Math.floor(z.umiej) - 1}` });
  // minuty wg roli w kadrze: pewniak / rotacja / młodzieżowiec do ogrania
  const kadra = (s.kluby[s.mojKlub]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((x) => x && x.poz === z.poz).sort((a, b) => b.umiej - a.umiej);
  const miejsce = kadra.findIndex((x) => x.id === z.id);
  const slotow = z.poz === "BR" ? 1 : z.poz === "NAP" ? 2 : 4;
  const udzial = miejsce < slotow ? 0.72 : miejsce < slotow * 2 ? 0.42 : 0.18;
  const min = Math.max(270, Math.round((m * 90 * udzial) / 90) * 90);
  out.push({ r: "minuty", cel: min, tekst: `${min.toLocaleString("pl-PL")} minut w lidze${z.wiek <= 21 ? " (ogranie młodzieżowca)" : ""}` });
  if (z.poz === "NAP" || (z.poz === "POM" && um(z, "wyk") >= 50)) { const g = Math.max(2, Math.round(m * udzial * (z.poz === "NAP" ? 0.38 : 0.16))); out.push({ r: "gole", cel: g, tekst: `${odm(g, "gol", "gole", "goli")} w lidze` }); }
  if (z.poz === "POM" || z.poz === "NAP") { const a = Math.max(2, Math.round(m * udzial * 0.15)); out.push({ r: "asysty", cel: a, tekst: `${a} asyst w lidze` }); }
  if (z.poz === "BR") { const c = Math.max(2, Math.round(m * udzial * 0.27)); out.push({ r: "czysteKonta", cel: c, tekst: `${c} czystych kont` }); }
  const oc = z.wiek <= 21 ? 6.5 : 6.8;
  out.push({ r: "ocena", cel: oc, tekst: `Średnia ocen co najmniej ${oc.toFixed(1).replace(".", ",")}` });
  if (z.noga !== "obie" && um(z, "slabN") <= 3 && z.wiek <= 27) out.push({ r: "slabszaNoga", cel: um(z, "slabN") + 1, tekst: `Słabsza noga: z ${um(z, "slabN")} na ${um(z, "slabN") + 1}/5 (dodatkowe zajęcia lewą/prawą)` });
  if (z.naukaPozycji) out.push({ r: "pozycja", cel: 100, poz: z.naukaPozycji.poz, tekst: `Opanować nową pozycję: ${ETYKIETA_POZ[z.naukaPozycji.poz]}` });
  if (nadwaga(z) >= 1.5) out.push({ r: "waga", cel: Math.round((z.wagaMeczowa ?? z.waga ?? 75) + 0.5), tekst: `Zejść do wagi meczowej (${Math.round((z.wagaMeczowa ?? 75) + 0.5)} kg)` });
  if (um(z, "temper") < 45 || z.cechy?.includes("nerwowy")) out.push({ r: "bezKartek", cel: 3, tekst: "Dyscyplina: najwyżej 3 żółte kartki w lidze" });
  if (z.wiek <= 23 && udzial < 0.5) { const mm = Math.max(5, Math.round(m * 0.4)); out.push({ r: "mecze", cel: mm, tekst: `${odm(mm, "występ", "występy", "występów")} w lidze` }); }
  return out;
}

export const planZawodnika = (s: StanGry, zid: string): PlanRozwoju | undefined => { const p = s.statyLigowe?.plany?.[zid]; return p && p.sezon === s.sezon ? p : undefined; };

/** Ustala plan (maks. 3 cele) — rozmowa: zawodnik ambitny przyjmuje z entuzjazmem, rozczarowany rolą — niechętnie. */
export function ustalPlan(s: StanGry, z: Zawodnik, cele: CelPlanu[]): string {
  const st = stanStatystyk(s);
  const wybrane = cele.slice(0, 3);
  const amb = um(z, "ambic"), mor = z.morale ?? 60;
  const minutyCel = wybrane.find((c) => c.r === "minuty")?.cel ?? 0;
  const rozmowa: PlanRozwoju["rozmowa"] = mor < 40 ? "niechetnie" : amb >= 65 || (minutyCel >= 1800 && z.wiek <= 23) ? "ambicja" : "zgoda";
  (st.plany ??= {})[z.id] = {
    zid: z.id, sezon: s.sezon, cele: wybrane, ustalony: dataTxt(dataGry(s)), rozmowa,
    start: { ovr: Math.floor(z.umiej), noga: String(um(z, "slabN")), pozycje: (z.pozycjeDodatkowe ?? []).length, waga: z.waga, morale: mor },
  };
  const d = rozmowa === "ambicja" ? 4 : rozmowa === "zgoda" ? 2 : -1;
  z.morale = Math.max(0, Math.min(100, mor + d));
  z.relacja = Math.max(0, Math.min(100, (z.relacja ?? 60) + (d > 0 ? 2 : -1)));
  return rozmowa === "ambicja" ? `${imieINazwisko(z)}: „Biorę to na siebie, trenerze. Rozliczmy mnie po sezonie.”`
    : rozmowa === "zgoda" ? `${imieINazwisko(z)} przyjął plan na sezon. Kierownik drużyny wpisał cele do teczki zawodnika.`
    : `${imieINazwisko(z)} przyjął plan bez przekonania — najpierw chciałby wiedzieć, czy będzie grał.`;
}
export function usunPlan(s: StanGry, zid: string) { if (s.statyLigowe?.plany) delete s.statyLigowe.plany[zid]; }

/** Stan realizacji jednego celu (na dziś albo na koniec sezonu `sezon`). */
export function stanCelu(s: StanGry, z: Zawodnik, p: PlanRozwoju, c: CelPlanu): { ok: boolean; postep: number; stan: string } {
  const segs = [...(z.stLH ?? []).filter((w) => w.s === p.sezon), ...(z.stL && z.stL.s === p.sezon ? [z.stL] : [])];
  const L = sumuj(...segs.map((w) => w.r.L));
  const proc = (v: number, cel: number) => Math.max(0, Math.min(1, cel ? v / cel : 0));
  switch (c.r) {
    case "ovr": { const v = Math.floor(z.umiej); return { ok: v >= c.cel, postep: c.cel > p.start.ovr ? proc(v - p.start.ovr, c.cel - p.start.ovr) : v >= c.cel ? 1 : 0, stan: `OVR ${v} (start ${p.start.ovr})` }; }
    case "minuty": return { ok: L[LZ.min] >= c.cel, postep: proc(L[LZ.min], c.cel), stan: `${L[LZ.min].toLocaleString("pl-PL")} min` };
    case "mecze": return { ok: L[LZ.mecze] >= c.cel, postep: proc(L[LZ.mecze], c.cel), stan: `${L[LZ.mecze]} m.` };
    case "gole": return { ok: L[LZ.gole] >= c.cel, postep: proc(L[LZ.gole], c.cel), stan: `${L[LZ.gole]} g.` };
    case "asysty": return { ok: L[LZ.asysty] >= c.cel, postep: proc(L[LZ.asysty], c.cel), stan: `${L[LZ.asysty]} as.` };
    case "czysteKonta": return { ok: L[LZ.czysteKonta] >= c.cel, postep: proc(L[LZ.czysteKonta], c.cel), stan: `${L[LZ.czysteKonta]} cz. k.` };
    case "ocena": { const o = sredniaOcen(L); return { ok: o != null && o >= c.cel && L[LZ.mecze] >= 5, postep: o == null ? 0 : proc(o - 5, c.cel - 5), stan: o == null ? "brak ocen" : `śr. ${o.toFixed(2).replace(".", ",")} (${L[LZ.mecze]} m.)` }; }
    case "slabszaNoga": { const v = um(z, "slabN"); return { ok: v >= c.cel || z.noga === "obie", postep: proc(v - Number(p.start.noga ?? v), c.cel - Number(p.start.noga ?? v)), stan: `${v}/5` }; }
    case "pozycja": { const ma = !!c.poz && (z.pozycjeDodatkowe ?? []).includes(c.poz as never); const pr = z.naukaPozycji && z.naukaPozycji.poz === c.poz ? z.naukaPozycji.postep / 100 : ma ? 1 : 0; return { ok: ma, postep: pr, stan: ma ? "opanowana" : `${Math.round(pr * 100)}%` }; }
    case "waga": { const w = z.waga ?? 0; return { ok: w <= c.cel, postep: p.start.waga && p.start.waga > c.cel ? proc(p.start.waga - w, p.start.waga - c.cel) : w <= c.cel ? 1 : 0, stan: `${w.toFixed(1).replace(".", ",")} kg` }; }
    case "bezKartek": return { ok: L[LZ.zolte] <= c.cel, postep: L[LZ.zolte] <= c.cel ? 1 : 0, stan: `${L[LZ.zolte]} żółtych` };
  }
}

/** Rozliczenie planów sezonu `sezon` (po jego zakończeniu): wiadomość, morale, zaufanie, archiwum rozliczeń. */
export function rozliczPlany(s: StanGry): string[] {
  const st = s.statyLigowe; if (!st?.plany) return [];
  const out: string[] = [];
  for (const [zid, p] of Object.entries(st.plany)) {
    if (p.sezon >= s.sezon) continue;
    delete st.plany[zid];
    const z = s.zawodnicy[zid]; if (!z) continue;
    const cele = p.cele.map((c) => { const x = stanCelu(s, z, p, c); return { tekst: c.tekst, ok: x.ok, stan: x.stan }; });
    const wynik = cele.length ? cele.filter((c) => c.ok).length / cele.length : 0;
    const wKlubie = z.klubId === s.mojKlub;
    const werdykt = wynik >= 1 ? "plan wykonany w całości" : wynik >= 0.5 ? "plan wykonany częściowo" : "plan niewykonany";
    if (wKlubie) {
      const minutyNiedane = p.cele.some((c) => c.r === "minuty") && !cele.find((c) => c.tekst.includes("minut"))?.ok;
      const d = wynik >= 1 ? 6 : wynik >= 0.5 ? 2 : minutyNiedane ? -6 : -3;
      z.morale = Math.max(0, Math.min(100, (z.morale ?? 60) + d));
      z.relacja = Math.max(0, Math.min(100, (z.relacja ?? 60) + (wynik >= 0.5 ? 3 : minutyNiedane ? -5 : -1)));
      out.push(`🎯 Plan rozwoju ${p.sezon}/${String((p.sezon + 1) % 100).padStart(2, "0")} — ${imieINazwisko(z)}: ${werdykt} (${cele.map((c) => `${c.ok ? "✓" : "✗"} ${c.tekst} — ${c.stan}`).join("; ")}).${minutyNiedane && wynik < 0.5 ? " Zawodnik ma żal, że nie dostał obiecanych minut." : wynik >= 1 ? " Zawodnik dziękuje za zaufanie — chce kolejnego planu." : ""}`);
    }
    (st.rozliczenia ??= []).unshift({ zid, nazwisko: imieINazwisko(z), sezon: p.sezon, wynik, cele, werdykt });
    if (st.rozliczenia.length > 30) st.rozliczenia.length = 30;
  }
  return out;
}

/** Przypomnienie na start sezonu: plany rozwoju dla młodych i rezerwowych (raz w sezonie). */
export function przypomnieniePlanow(s: StanGry): string | null {
  const st = stanStatystyk(s);
  if (st.przypomnieniePlanu === s.sezon) return null;
  if (s.kolejka > 2 || s.koniecSezonu) return null;
  st.przypomnieniePlanu = s.sezon;
  const kadra = (s.kluby[s.mojKlub]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean);
  const mlodzi = kadra.filter((z) => z.wiek <= 21 && z.potencjal - z.umiej >= 6).sort((a, b) => b.potencjal - a.potencjal).slice(0, 3);
  if (!mlodzi.length) return null;
  return `🎯 Asystent: początek sezonu to czas na indywidualne plany rozwoju. Warto zacząć od ${mlodzi.map((z) => `${osobaP(z.imie, z.nazwisko, "D", (z as { plec?: "M" | "K" }).plec ?? "M")} (${z.wiek} l.)`).join(", ")} — cel, minuty, rozliczenie po sezonie (profil zawodnika → Plan rozwoju).`;
}

/** Podsumowanie planów (kafel w profilu / zestawienie). */
export function postepPlanu(s: StanGry, z: Zawodnik): { p: PlanRozwoju; cele: { c: CelPlanu; ok: boolean; postep: number; stan: string }[] } | null {
  const p = planZawodnika(s, z.id); if (!p) return null;
  return { p, cele: p.cele.map((c) => ({ c, ...stanCelu(s, z, p, c) })) };
}
export const ostatnieRozliczenie = (s: StanGry, zid: string): RozliczeniePlanu | undefined => s.statyLigowe?.rozliczenia?.find((r) => r.zid === zid);
export { statySezonu };
