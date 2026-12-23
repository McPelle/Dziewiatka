// P40 (łatka 2.1.22) — styl gry klubu (tożsamość) budowany latami. Każdy klub zapamiętuje, jak grali jego kolejni trenerzy
// (średnia krocząca po sezonach), więc tożsamość rodzi się dopiero po kilku latach tej samej filozofii — nie zmyślamy
// stylu prawdziwym klubom na starcie (brak oficjalnego źródła = start neutralny). Skutki (te same dla każdego klubu):
// • zarząd i kibice oczekują stylu: trener grający „po swojemu” wbrew tożsamości ma krótszą cierpliwość zarządu
//   (klub AI: szansa zwolnienia; menedżer-gracz: ocena zarządu i zaufanie kibiców na przełomie sezonu);
// • akademia uczy pod styl: wychowanek wchodzący do kadry ma podszlifowane umiejętności stylu;
// • nowy trener spoza stylu ma trudniej (ta sama cierpliwość zarządu od pierwszego sezonu).
// Styl trenera: AI — charakter z DNA (generatorAkcji/trenerAI: styl); gracz — jego taktyka (pressing, styl ataku, rozegranie).
// Klub postaci w karierze zawodnika prowadzi trener AI (4 kariery 1:1). Wagi — model gry, opis w README.md.
import { charakterTrenera, type StylTrenera } from "../generatorAkcji/trenerAI";
import { rozwinUmiejetnosc, type KluczUm } from "../umiejetnosci";
import type { Klub, StanGry, Taktyka, Zawodnik } from "../types";

export const STYL_KLUBU = { pamiec: 0.8, prog: 0.35, zarzad: 5, kibice: 4, zwolnienie: 0.5, akademia: 2 } as const;
export const NAZWA_STYLU: Record<StylTrenera, string> = { posiadanie: "gra posiadaniem", kontra: "gra z kontry", dlugie: "długie podania", skrzydla: "gra skrzydłami", pressing: "wysoki pressing", bezposredni: "gra bezpośrednia" };
/** Umiejętności, które akademia szlifuje pod styl (engine/umiejetnosci KLUCZE_UM). */
export const UM_STYLU: Record<StylTrenera, [KluczUm, KluczUm]> = { posiadanie: ["podK", "przyj"], kontra: ["przysp", "szyb"], dlugie: ["podD", "glow"], skrzydla: ["dosr", "dryb"], pressing: ["wytrz", "prac"], bezposredni: ["sila", "wyk"] };

const decydujeGracz = (s: StanGry, klubId: string) => klubId === s.mojKlub && !s.karieraZawodnika;

/** Styl gry z taktyki menedżera-gracza (null = bez wyraźnego stylu). */
export function stylZTaktyki(t: Pick<Taktyka, "pressing" | "stylAtaku" | "rozegranie"> | undefined): StylTrenera | null {
  if (!t) return null;
  if (t.pressing === "wysoki") return "pressing";
  if (t.rozegranie === "bezposrednie") return "bezposredni";
  return t.stylAtaku && t.stylAtaku !== "normalny" ? t.stylAtaku : null;
}

/** Styl obecnego trenera klubu. */
export function stylTreneraKlubu(s: StanGry, klubId: string): StylTrenera | null {
  if (decydujeGracz(s, klubId)) return stylZTaktyki(s.taktyka);
  try { return charakterTrenera(s, klubId).styl; } catch { return null; }
}

/** Tożsamość klubu: dominujący styl i jego siła (0–1); null, dopóki żaden styl nie przekroczy progu. */
export function tozsamoscKlubu(k: Pick<Klub, "stylKlubu"> | undefined): { styl: StylTrenera; sila: number } | null {
  const p = k?.stylKlubu; if (!p) return null;
  let best: StylTrenera | null = null, v = 0;
  for (const [st, w] of Object.entries(p) as [StylTrenera, number][]) if (w > v) { v = w; best = st; }
  return best && v >= STYL_KLUBU.prog ? { styl: best, sila: Math.round(v * 100) / 100 } : null;
}

/** Zgodność trenera z tożsamością: +siła (ten sam styl), +0,4·siła (styl drugi trenera AI), −siła (inny styl); 0 bez tożsamości. */
export function zgodnoscStylu(s: StanGry, klubId: string): number {
  const t = tozsamoscKlubu(s.kluby[klubId]); if (!t) return 0;
  const st = stylTreneraKlubu(s, klubId);
  if (st === t.styl) return t.sila;
  if (!decydujeGracz(s, klubId)) { try { if (charakterTrenera(s, klubId).styl2 === t.styl) return t.sila * 0.4; } catch { /* brak trenera */ } }
  return -t.sila;
}

/** Mnożnik szansy zwolnienia trenera przez zarząd (0,5–1,5) — sezon.ts zwolnienia AI. */
export const mnoznikZwolnieniaStylu = (s: StanGry, klubId: string) => 1 - STYL_KLUBU.zwolnienie * zgodnoscStylu(s, klubId);

/** Przełom sezonu: każdy klub dopisuje styl trenera minionego sezonu do pamięci; klub gracza — ocena zarządu i kibiców. */
export function przelomStyluKlubow(s: StanGry): void {
  for (const k of Object.values(s.kluby)) {
    if (!k || k.wycofany || k.rezerwaDla || k.pozaPiramida) continue;
    const st = stylTreneraKlubu(s, k.id);
    if (k.id === s.mojKlub && decydujeGracz(s, k.id)) {
      const zg = zgodnoscStylu(s, k.id), t = tozsamoscKlubu(k);
      if (t && Math.abs(zg) >= 0.2) {
        s.zarzad = Math.max(0, Math.min(100, s.zarzad + Math.round(STYL_KLUBU.zarzad * zg)));
        if (typeof s.zaufanieKibicow === "number") s.zaufanieKibicow = Math.max(0, Math.min(100, s.zaufanieKibicow + Math.round(STYL_KLUBU.kibice * zg)));
        s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: zg > 0
          ? `🎨 Zarząd i kibice: drużyna gra w stylu klubu (${NAZWA_STYLU[t.styl]}) — to buduje zaufanie.`
          : `🎨 Zarząd i kibice: ${k.nazwa} od lat słynie z innego stylu (${NAZWA_STYLU[t.styl]}) — Twoja filozofia budzi wątpliwości.` });
      }
    }
    const p: Partial<Record<StylTrenera, number>> = {};
    for (const [x, w] of Object.entries(k.stylKlubu ?? {}) as [StylTrenera, number][]) { const v = Math.round(w * STYL_KLUBU.pamiec * 100) / 100; if (v >= 0.05) p[x] = v; }
    if (st) p[st] = Math.round(((p[st] ?? 0) + (1 - STYL_KLUBU.pamiec)) * 100) / 100;
    if (Object.keys(p).length) k.stylKlubu = p; else delete k.stylKlubu;
  }
}

/** Akademia uczy pod styl: wychowanek wchodzący do kadry dostaje szlif dwóch umiejętności stylu (w granicy potencjału). */
export function szlifStyluAkademii(s: StanGry, k: Klub | undefined, z: Zawodnik): void {
  const t = tozsamoscKlubu(k); if (!t || z.poz === "BR") return;
  const d = Math.max(1, Math.round(STYL_KLUBU.akademia * t.sila * 2) / 2);
  for (const u of UM_STYLU[t.styl]) rozwinUmiejetnosc(z, u, d);
}
