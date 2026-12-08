// Generator taktyki — role i zadania na każdej pozycji. Rola z katalogu data/role.ts (silnik liczy jej wkład przez
// bonusRol/wagaRoli), wybór wg slotu, umiejętności zawodnika (dopasowanieRoli), lepszej nogi i całości ustawienia:
// jeden rozgrywający z głębi, napastnicy uzupełniający się w parze, bramkarz-libero tylko przy wysokiej linii itd.
import { ROLE_POZYCJI, dopasowanieRoli, type RolaDef } from "../../data/role";
import { detale, IDX, type KluczUm } from "../umiejetnosci";
import type { Nastawienie, PozycjaSzczegolowa, StanGry, Zawodnik } from "../types";
import type { Zadanie } from "./typy";

const A = (z: Zawodnik, k: KluczUm) => detale(z)[IDX[k]];

/** Preferowane role wg slotu (kolejność = preferencja przy remisie). Klucz: pozycja slotu. */
const ROLE_SLOTU: Record<PozycjaSzczegolowa, string[]> = {
  BR: ["klasyczny", "rozgrywajacy"],
  SO: ["stoper", "kryjacy", "libero", "kotwica", "niszczyciel"],
  LO: ["boczny_of", "kryjacy", "odwrocony_obr", "wahadlowy", "skrzydlowy", "box2box"], PO: ["boczny_of", "kryjacy", "odwrocony_obr", "wahadlowy", "skrzydlowy", "box2box"],
  LWA: ["wahadlowy", "boczny_of", "skrzydlowy"], PWA: ["wahadlowy", "boczny_of", "skrzydlowy"],
  DP: ["kotwica", "niszczyciel", "regista", "libero", "kryjacy"],
  SP: ["box2box", "mezzala", "regista", "niszczyciel"],
  OP: ["playmaker", "cien", "mezzala", "falszywa9", "wszechstronny"],
  LP: ["skrzydlowy", "odwr_skrzydl", "box2box", "odwrocony", "wysuniety", "boczny_of", "wahadlowy"], PP: ["skrzydlowy", "odwr_skrzydl", "box2box", "odwrocony", "wysuniety", "boczny_of", "wahadlowy"],
  LS: ["odwrocony", "wysuniety", "odwr_skrzydl", "skrzydlowy"], PS: ["odwrocony", "wysuniety", "odwr_skrzydl", "skrzydlowy"],
  NAP: ["snajper", "slup", "wszechstronny", "wysuniety", "pressujacy", "falszywa9", "cien"],
  DN: ["wszechstronny", "falszywa9", "cien", "snajper"],
};

/** Domyślne zadanie roli (przed korektą nastawienia i strony). */
const ZADANIE_ROLI: Record<string, Zadanie> = {
  klasyczny: "obrona", rozgrywajacy: "wsparcie", stoper: "obrona", kryjacy: "obrona", libero: "wsparcie",
  boczny_of: "wsparcie", wahadlowy: "wsparcie", odwrocony_obr: "wsparcie",
  box2box: "wsparcie", regista: "wsparcie", niszczyciel: "obrona", kotwica: "obrona", playmaker: "wsparcie", mezzala: "atak",
  skrzydlowy: "wsparcie", odwr_skrzydl: "atak", cien: "atak",
  snajper: "atak", slup: "wsparcie", falszywa9: "wsparcie", wszechstronny: "atak", wysuniety: "atak", pressujacy: "obrona", odwrocony: "atak",
};

export interface KontekstRol { formacja: string; sloty: PozycjaSzczegolowa[]; nastawienie: Nastawienie; wysokaLinia: boolean; slabaStronaRywala?: "lewa" | "prawa" }

/** Wybór ról i zadań dla jedenastki (kolejność = sloty). Zwraca kody ról i zadania. */
export function dobierzRole(s: StanGry, xiWe: Zawodnik[], k: KontekstRol): { role: string[]; zadania: Zadanie[] } {
  const xi = xiWe.filter(Boolean);
  const role: string[] = new Array(xi.length).fill("");
  const zad: Zadanie[] = new Array(xi.length).fill("wsparcie");
  const uzyte = new Map<string, number>();
  const maSkrzydla = k.sloty.some((p) => ["LS", "PS", "LP", "PP", "LWA", "PWA"].includes(p));
  const ileNap = k.sloty.filter((p) => p === "NAP").length;
  // kolejność: najpierw najlepsi zawodnicy — wybierają rolę pierwsi (rozgrywający z głębi tylko jeden)
  const kolej = xi.map((_, i) => i).sort((a, b) => xi[b].umiej - xi[a].umiej);
  for (const i of kolej) {
    const z = xi[i]; const slot = k.sloty[i] ?? z.pozS ?? "SP";
    const lista: RolaDef[] = ROLE_POZYCJI[z.poz] ?? [];
    const pref = ROLE_SLOTU[slot] ?? [];
    let best: { r: RolaDef; w: number } | null = null;
    for (const r of lista) {
      const idx = pref.indexOf(r.kod);
      if (idx < 0 && pref.some((p) => lista.some((x) => x.kod === p))) continue; // rola spoza slotu, gdy są pasujące
      let w = dopasowanieRoli(z, r) - (idx < 0 ? 0.3 : idx * 0.02);
      // ograniczenia całości ustawienia
      if (r.kod === "regista" && (uzyte.get("regista") ?? 0) >= 1) w -= 0.5;
      if (r.kod === "libero" && (uzyte.get("libero") ?? 0) >= 1) w -= 0.5;
      if (r.kod === "playmaker" && (uzyte.get("playmaker") ?? 0) >= 1) w -= 0.35;
      if (r.kod === "falszywa9" && (!maSkrzydla || ileNap > 1)) w -= 0.6; // fałszywa 9 potrzebuje skrzydłowych, nie gra w parze
      if (r.kod === "slup" && (uzyte.get("slup") ?? 0) >= 1) w -= 0.4;     // dwóch „słupów” to za dużo
      if (slot === "SO" && r.kod === "kryjacy" && (uzyte.get("kryjacy@SO") ?? 0) >= 1) w -= 0.25; // para stoperów: stoper + asekurujący
      if (slot === "SO" && r.kod === "stoper") w += 0.04;
      if (r.kod === "pressujacy" && (uzyte.get("pressujacy") ?? 0) >= 1) w -= 0.2;
      if (r.kod === "snajper" && (uzyte.get("snajper") ?? 0) >= 1) w -= 0.15;
      if (r.kod === "rozgrywajacy" && !k.wysokaLinia) w -= 0.4;            // bramkarz-libero tylko przy wysokiej linii
      if (r.kod === "wahadlowy" && (slot === "LO" || slot === "PO") && maBocznegoPrzed(k.sloty, slot)) w -= 0.25;
      if ((r.kod === "odwr_skrzydl" || r.kod === "odwrocony") && slot !== "NAP") w += odwrotnaNoga(z, slot) ? 0.12 : -0.12;
      if (r.kod === "skrzydlowy" && !odwrotnaNoga(z, slot)) w += 0.06;
      if ((r.kod === "boczny_of" || r.kod === "wahadlowy") && A(z, "wytrz") < z.umiej - 8) w -= 0.15;
      if (!best || w > best.w) best = { r, w };
    }
    const kod = best?.r.kod ?? lista[0]?.kod ?? "";
    role[i] = kod; uzyte.set(kod, (uzyte.get(kod) ?? 0) + 1); uzyte.set(`${kod}@${slot}`, (uzyte.get(`${kod}@${slot}`) ?? 0) + 1);
    zad[i] = ZADANIE_ROLI[kod] ?? "wsparcie";
  }
  // korekty zadań: nastawienie, równowaga boków (jeden boczny atakuje, drugi asekuruje), strona słabszego rywala
  // tylko obsadzone sloty (niepełna jedenastka: urazy, mała kadra — xi krótsze niż sloty formacji)
  const boki = k.sloty.map((p, i) => ({ p, i })).filter((x) => x.i < xi.length && !!xi[x.i] && ["LO", "PO", "LWA", "PWA"].includes(x.p));
  if (boki.length === 2) {
    const naSlaba = k.slabaStronaRywala === "lewa" ? ["PO", "PWA"] : k.slabaStronaRywala === "prawa" ? ["LO", "LWA"] : null; // jego lewa = nasza prawa
    const atakuje = boki.find((b) => naSlaba?.includes(b.p)) ?? boki.sort((a, b) => A(xi[b.i], "dosr") + A(xi[b.i], "wytrz") - A(xi[a.i], "dosr") - A(xi[a.i], "wytrz"))[0];
    for (const b of boki) zad[b.i] = b === atakuje ? (k.nastawienie === "autobus" ? "wsparcie" : "atak") : (k.nastawienie === "ofensywne" ? "wsparcie" : "obrona");
  }
  // boczny z zadaniem „atak” nie może być „kryjącym” — przechodzi na ofensywnego bocznego (wahadłowego przy wahadłach)
  for (const b of boki) {
    const z = xi[b.i]; const lista = ROLE_POZYCJI[z.poz] ?? [];
    if (zad[b.i] === "atak" && role[b.i] === "kryjacy") { const nowa = lista.find((r) => r.kod === (b.p === "LWA" || b.p === "PWA" ? "wahadlowy" : "boczny_of")); if (nowa) role[b.i] = nowa.kod; }
    if (zad[b.i] === "obrona" && (role[b.i] === "wahadlowy" || role[b.i] === "boczny_of") && b.p !== "LWA" && b.p !== "PWA" && lista.some((r) => r.kod === "kryjacy")) role[b.i] = "kryjacy";
  }
  if (k.nastawienie === "autobus" || k.nastawienie === "obronne") {
    for (let i = 0; i < zad.length; i++) if (zad[i] === "atak" && !["NAP", "LS", "PS", "OP", "DN"].includes(k.sloty[i])) zad[i] = "wsparcie";
  } else if (k.nastawienie === "ofensywne") {
    for (let i = 0; i < zad.length; i++) if (zad[i] === "wsparcie" && ["OP", "LS", "PS", "LP", "PP"].includes(k.sloty[i])) zad[i] = "atak";
  }
  return { role, zadania: zad };
}

const LEWE = new Set<PozycjaSzczegolowa>(["LO", "LWA", "LP", "LS"]), PRAWE = new Set<PozycjaSzczegolowa>(["PO", "PWA", "PP", "PS"]);
/** Odwrócony: lewonożny na prawej stronie albo prawonożny na lewej — ścina do środka na strzał. */
export function odwrotnaNoga(z: Zawodnik, slot: PozycjaSzczegolowa): boolean {
  if (z.noga === "obie") return true;
  return (LEWE.has(slot) && z.noga === "prawa") || (PRAWE.has(slot) && z.noga === "lewa");
}
function maBocznegoPrzed(sloty: PozycjaSzczegolowa[], slot: PozycjaSzczegolowa): boolean {
  const przed = slot === "LO" ? ["LP", "LS", "LWA"] : ["PP", "PS", "PWA"];
  return sloty.some((p) => przed.includes(p));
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
