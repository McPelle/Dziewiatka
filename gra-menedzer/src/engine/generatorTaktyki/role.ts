// Generator taktyki — role i zadania na każdej pozycji. Rola z katalogu data/role.ts (silnik liczy jej wkład przez
// bonusRol/wagaRoli). Przydział ról CAŁEJ jedenastki jest optymalny (przydzial.ts, algorytm węgierski): najwyższa suma
// dopasowań do ról przy ograniczeniach układu (jeden rozgrywający z głębi, para stoperów stoper + asekurujący, jeden
// „słup”, bramkarz-libero tylko przy wysokiej linii, fałszywa 9 tylko ze skrzydłowymi, noga skrzydłowego, boki).
import { ROLE_POZYCJI } from "../../data/role";
import { optymalneRole, type KontekstRol } from "./przydzial";
import { detale, IDX, type KluczUm } from "../umiejetnosci";
import type { PozycjaSzczegolowa, StanGry, Zawodnik } from "../types";
import type { Zadanie } from "./typy";

const A = (z: Zawodnik, k: KluczUm) => detale(z)[IDX[k]];

/** Domyślne zadanie roli (przed korektą nastawienia i strony). */
export const ZADANIE_ROLI: Record<string, Zadanie> = {
  klasyczny: "obrona", rozgrywajacy: "wsparcie", stoper: "obrona", kryjacy: "obrona", libero: "wsparcie",
  boczny_of: "wsparcie", wahadlowy: "wsparcie", odwrocony_obr: "wsparcie",
  box2box: "wsparcie", regista: "wsparcie", niszczyciel: "obrona", kotwica: "obrona", playmaker: "wsparcie", mezzala: "atak",
  skrzydlowy: "wsparcie", odwr_skrzydl: "atak", cien: "atak",
  snajper: "atak", slup: "wsparcie", falszywa9: "wsparcie", wszechstronny: "atak", wysuniety: "atak", pressujacy: "obrona", odwrocony: "atak",
};

export type { KontekstRol } from "./przydzial";
export { odwrotnaNoga } from "./przydzial";

/** Który z bocznych obrońców / wahadłowych podłącza się do ataku (indeks slotu) — po słabszej stronie rywala, inaczej
 *  lepszy w dośrodkowaniach i wytrzymałości. Przy dwóch bokach atakuje jeden, drugi asekuruje. */
export function atakujacyBok(xi: Zawodnik[], k: KontekstRol): number[] {
  const boki = k.sloty.map((p, i) => ({ p, i })).filter((x) => x.i < xi.length && !!xi[x.i] && ["LO", "PO", "LWA", "PWA"].includes(x.p));
  if (boki.length !== 2) return boki.map((b) => b.i);
  const naSlaba = k.slabaStronaRywala === "lewa" ? ["PO", "PWA"] : k.slabaStronaRywala === "prawa" ? ["LO", "LWA"] : null; // jego lewa = nasza prawa
  const at = boki.find((b) => naSlaba?.includes(b.p)) ?? [...boki].sort((a, b) => A(xi[b.i], "dosr") + A(xi[b.i], "wytrz") - A(xi[a.i], "dosr") - A(xi[a.i], "wytrz") || a.i - b.i)[0];
  return [at.i];
}

/** Wybór ról i zadań dla jedenastki (kolejność = sloty). Role: OPTYMALNY przydział całej jedenastki (algorytm węgierski,
 *  przydzial.ts) — suma dopasowań do ról jest najwyższa przy ograniczeniach układu drużyny. Zwraca kody ról i zadania. */
export function dobierzRole(s: StanGry, xiWe: Zawodnik[], k: KontekstRol): { role: string[]; zadania: Zadanie[] } {
  void s;
  const xi = xiWe.filter(Boolean);
  const atakujace = atakujacyBok(xi, k);
  const kk: KontekstRol = { ...k, atakujaceBoki: atakujace };
  const role = optymalneRole(xi, kk);
  const zad: Zadanie[] = role.map((kod) => ZADANIE_ROLI[kod] ?? "wsparcie");
  // zadania bocznych: jeden atakuje, drugi asekuruje (nastawienie koryguje)
  const boki = k.sloty.map((p, i) => ({ p, i })).filter((x) => x.i < xi.length && !!xi[x.i] && ["LO", "PO", "LWA", "PWA"].includes(x.p));
  if (boki.length === 2) for (const b of boki) {
    const at = atakujace.includes(b.i);
    zad[b.i] = at ? (k.nastawienie === "autobus" ? "wsparcie" : "atak") : (k.nastawienie === "ofensywne" ? "wsparcie" : "obrona");
    if (zad[b.i] === "atak" && role[b.i] === "kryjacy") zad[b.i] = "wsparcie"; // kryjący nie biega pod pole karne rywala
  }
  if (k.nastawienie === "autobus" || k.nastawienie === "obronne") {
    for (let i = 0; i < zad.length; i++) if (zad[i] === "atak" && !["NAP", "LS", "PS", "OP", "DN"].includes(k.sloty[i])) zad[i] = "wsparcie";
  } else if (k.nastawienie === "ofensywne") {
    for (let i = 0; i < zad.length; i++) if (zad[i] === "wsparcie" && ["OP", "LS", "PS", "LP", "PP"].includes(k.sloty[i])) zad[i] = "atak";
  }
  return { role, zadania: zad };
}

/** Nazwa roli po polsku. */
export function nazwaRoli(z: Zawodnik, kod: string): string {
  return (ROLE_POZYCJI[z.poz] ?? []).find((r) => r.kod === kod)?.nazwa ?? kod;
}
export const NAZWA_ZADANIA: Record<Zadanie, string> = { obrona: "obrona", wsparcie: "wsparcie", atak: "atak" };

/** Instrukcje indywidualne z ról i zadań (kody z engine/taktyka.ts INSTRUKCJE_ZAW, maks. 2 na zawodnika). */
export function instrukcjeZRol(xi: Zawodnik[], sloty: PozycjaSzczegolowa[], role: string[], zadania: Zadanie[], o: { slabyBramkarz: boolean; slabyWPowietrzu: boolean; naszeGlowki: boolean; slabaStronaRywala?: "lewa" | "prawa" }): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  const dodaj = (id: string, k: string) => { const l = (out[id] ??= []); if (l.length < 2 && !l.includes(k)) l.push(k); };
  xi.forEach((z, i) => {
    const p = sloty[i], r = role[i], d = zadania[i];
    if (["LO", "PO", "LWA", "PWA"].includes(p)) { if (d === "atak") dodaj(z.id, "podlaczaj"); else if (d === "obrona") dodaj(z.id, "zostanZTylu"); }
    if ((p === "DP") && d === "obrona") dodaj(z.id, "zostanZTylu");
    if (r === "pressujacy") dodaj(z.id, "pressBR");
    if (r === "odwr_skrzydl" || r === "odwrocony" || r === "odwrocony_obr") dodaj(z.id, "doSrodka");
    const naSlabejStronie = (o.slabaStronaRywala === "lewa" && ["PP", "PS", "PO", "PWA"].includes(p)) || (o.slabaStronaRywala === "prawa" && ["LP", "LS", "LO", "LWA"].includes(p));
    if (naSlabejStronie && ["LP", "PP", "LS", "PS"].includes(p)) dodaj(z.id, A(z, "dryb") >= A(z, "dosr") ? "drybluj" : "dosrodkowuj");
    if (r === "skrzydlowy" && (o.slabyWPowietrzu || o.naszeGlowki)) dodaj(z.id, "dosrodkowuj");
    if ((r === "cien" || r === "mezzala" || r === "box2box") && d !== "obrona") dodaj(z.id, "wbiegaj");
    if (o.slabyBramkarz && ["SP", "OP", "DP", "LP", "PP"].includes(p) && A(z, "dyst") >= z.umiej + 3) dodaj(z.id, "dystans");
    if (p === "BR" && r === "klasyczny") dodaj(z.id, "bezpiecznie");
  });
  return out;
}
