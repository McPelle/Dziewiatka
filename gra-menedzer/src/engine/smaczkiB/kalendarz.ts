// 19 — Święta i kalendarz PL (2.0.6 B): dni ustawowo wolne (z ruchomymi — Wielkanoc, Zielone Świątki, Boże Ciało),
// majówka, Wszystkich Świętych, Wigilia (wolna od 2025 r.), przerwa zimowa z planem na urlop. Skutki: morale, waga po
// świętach, impuls pewności przed meczem w Święto Niepodległości, kondycja w przerwie wg planu. Oba tryby; plan przerwy
// wybiera gracz (kariera zawodnika) albo AI zawodnika (kariera menedżera) — ta sama funkcja `planPrzerwyAI`.
import type { StanGry, Zawodnik } from "../types";
import { dodajImpuls } from "../szatnia/nastroj";
import { cl, dataB, decydujeGracz, isoB, logB, losB, osobaB, pelne } from "./stan";
import { swietaRoku } from "./zasady";
import { tekstB } from "./rozmowy";
import type { OsobaB } from "./typy";

export type PlanPrzerwy = NonNullable<OsobaB["przerwa"]>["plan"];
export const PLANY_PRZERWY: Record<PlanPrzerwy, { nazwa: string; opis: string }> = {
  rozpiska: { nazwa: "Rozpiska trenera", opis: "biegi i siłownia wg planu sztabu — kondycja trzyma się, mniej świątecznych kilogramów" },
  odpoczynek: { nazwa: "Pełny odpoczynek", opis: "rodzina, sen, zero biegania — więcej sił psychicznych, gorsza kondycja na starcie przygotowań" },
  aktywny: { nazwa: "Aktywny wypoczynek", opis: "basen, rower, narty biegowe — złoty środek, małe ryzyko urazu na stoku" },
  futsal: { nazwa: "Futsal w hali", opis: "rytm meczowy i technika w ciasnych przestrzeniach — zgodnie z zasadami łączenia gry (zakładka Hala i plaża)" },
};

/** Dzisiejsze święto (dzień ustawowo wolny) albo okazja kalendarzowa (majówka 2 maja). */
export function swietoDnia(d: Date): { kod: string; nazwa: string } | null {
  const sw = swietaRoku(d.getFullYear()).find((x) => isoB(x.data) === isoB(d));
  if (sw) return { kod: sw.kod, nazwa: sw.nazwa };
  if (d.getMonth() === 4 && d.getDate() === 2) return { kod: "majowka", nazwa: "majówka" };
  return null;
}
/** Kalendarz świąt sezonu (lipiec–czerwiec) — widok UI. */
export function swietaSezonu(sezon: number): { data: string; nazwa: string }[] {
  return [...swietaRoku(sezon), ...swietaRoku(sezon + 1)].filter((x) => (x.data.getFullYear() === sezon && x.data.getMonth() >= 6) || (x.data.getFullYear() === sezon + 1 && x.data.getMonth() < 6))
    .map((x) => ({ data: isoB(x.data), nazwa: x.nazwa }));
}

/** Plan przerwy zimowej wybierany przez AI zawodnika (profesjonaliści i wyższe ligi — rozpiska; amatorzy częściej odpoczywają). */
export function planPrzerwyAI(s: StanGry, z: Zawodnik): PlanPrzerwy {
  const p = z.klubId ? s.kluby[z.klubId]?.poziom ?? 9 : 9;
  const r = losB(s, "przerwa", z.id, s.sezon).f();
  if (z.cechy?.includes("profesjonalista") || p <= 2) return r < 0.85 ? "rozpiska" : "aktywny";
  if (p >= 5) return r < 0.35 ? "odpoczynek" : r < 0.6 ? "futsal" : r < 0.8 ? "aktywny" : "rozpiska";
  return r < 0.55 ? "rozpiska" : r < 0.8 ? "aktywny" : "odpoczynek";
}
/** Gracz ustala plan przerwy (kariera zawodnika). */
export function ustawPlanPrzerwy(s: StanGry, zid: string, plan: PlanPrzerwy): string {
  const o = osobaB(s, zid); o.przerwa = { sezon: s.sezon, plan, ustalona: true };
  return `Plan na przerwę zimową: ${PLANY_PRZERWY[plan].nazwa.toLowerCase()} — ${PLANY_PRZERWY[plan].opis}.`;
}

/** Dzień kalendarza dla osoby (wołane codziennie). */
export function kalendarzDnia(s: StanGry, z: Zawodnik, o: OsobaB): void {
  const d = dataB(s); const sw = swietoDnia(d);
  if (sw) {
    const klucz = `${d.getFullYear()}|${sw.kod}`;
    if (!o.swieta.includes(klucz)) {
      o.swieta.push(klucz); if (o.swieta.length > 40) o.swieta.splice(0, o.swieta.length - 40);
      const sym = sw.kod === "wszystkichSwietych" ? "swieto_wszystkich" : sw.kod === "wigilia" ? "swieto_wigilia" : sw.kod === "majowka" || sw.kod === "swietoPracy" || sw.kod === "3maja" ? "swieto_majowka" : sw.kod === "wielkanoc" ? "swieto_wielkanoc" : sw.kod === "niepodleglosc" ? "swieto_niepodleglosc" : "swieto_inne";
      const wazne = ["wigilia", "wszystkichSwietych", "wielkanoc", "niepodleglosc", "majowka"].includes(sw.kod);
      if (wazne || losB(s, "swieto", z.id, klucz).szansa(0.35)) logB(s, o, 19, sw.kod === "wigilia" ? "🎄" : sw.kod === "wszystkichSwietych" ? "🕯" : "📅", tekstB(s, sym, `sw|${z.id}|${klucz}`, { imie: pelne(z), swieto: sw.nazwa }), wazne ? 2 : 1);
      // skutki
      const prof = z.cechy?.includes("profesjonalista");
      if (sw.kod === "wigilia" || sw.kod === "bozeNarodzenie1" || sw.kod === "wielkanoc") { if (z.waga && !prof) z.waga = Math.round((z.waga + (sw.kod === "wielkanoc" ? 0.3 : 0.4)) * 10) / 10; z.morale = cl(z.morale + 2, 0, 100); }
      if (sw.kod === "majowka") z.morale = cl(z.morale + 1, 0, 100);
      if (sw.kod === "niepodleglosc") dodajImpuls(s, z, 3, -1, 5);
    }
  }
  // przerwa zimowa: plan i jego skutki dzień po dniu (urlop w okresie zimowym)
  const ok = s.okres;
  if (ok?.rodzaj === "zima") {
    if (!o.przerwa || o.przerwa.sezon !== s.sezon) {
      o.przerwa = { sezon: s.sezon, plan: planPrzerwyAI(s, z), ustalona: !decydujeGracz(s, z.id) };
      if (ok.dzien <= 1) logB(s, o, 19, "❄️", tekstB(s, "przerwa_plan", `przerwa|${z.id}|${s.sezon}`, { imie: pelne(z), plan: PLANY_PRZERWY[o.przerwa.plan].opis }), 1);
    }
    if (ok.dzien < ok.dniUrlopu) {
      const p = o.przerwa.plan;
      if (p === "rozpiska") z.kondycja = cl(z.kondycja + 0.25, 0, 100);
      else if (p === "odpoczynek") { z.kondycja = cl(z.kondycja - 0.45, 0, 100); z.morale = cl(z.morale + 0.25, 0, 100); }
      else if (p === "aktywny") { z.kondycja = cl(z.kondycja + 0.05, 0, 100); z.morale = cl(z.morale + 0.1, 0, 100); }
    }
  }
}
