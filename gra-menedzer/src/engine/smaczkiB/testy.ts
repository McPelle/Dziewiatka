// 23 — Testy wydolnościowe na starcie okresu przygotowawczego (2.0.6 B). Wyniki liczy generator okresu
// (generatorOkresuPrzygotowawczego/gra.ts: testyStartowe — Yo-Yo IR1, beep test, VO2max wg Bangsbo, sprint, CMJ, tłuszcz).
// Tu: archiwum zawodnika z sezonu na sezon, prędkość końcowa beep testu i pułap tlenowy wg Légera (dorośli), normy
// szczebla i pozycji, skutki (pewność siebie, cel na przygotowania) i test kontrolny po 6 tygodniach dla słabych wyników.
import type { StanGry, Zawodnik } from "../types";
import { dodajImpuls } from "../szatnia/nastroj";
import { um } from "../umiejetnosci";
import { cl, dzienB, logB, losB, pelne } from "./stan";
import { tekstB } from "./rozmowy";
import type { OsobaB, TestB } from "./typy";

const DNI_RETESTU = 42;
/** Prędkość końcowa beep testu (km/h): poziom 1 = 8,5 km/h, +0,5 km/h na poziom; odcinek — część poziomu. */
export function masBeep(beep: string): { poziom: number; mas: number } {
  const [p, o] = beep.split(".").map(Number); const poziom = (p || 1) + Math.min(0.99, (o || 0) / 10);
  return { poziom, mas: Math.round((8 + 0.5 * poziom) * 100) / 100 };
}
/** Pułap tlenowy dorosłego z beep testu (Léger 1988): 6 × prędkość − 24,4. */
export const vo2Leger = (mas: number) => Math.round((6 * mas - 24.4) * 10) / 10;
/** Pułap tlenowy z Yo-Yo IR1 (Bangsbo 2008). */
export const vo2YoYo = (m: number) => Math.round((m * 0.0084 + 36.4) * 10) / 10;
/** Norma Yo-Yo IR1 (m) dla szczebla i pozycji — model gry (bramkarze niżej, boczni i środkowi pomocnicy wyżej). */
export function normaYoYo(poziom: number, poz: Zawodnik["poz"]): { dobra: number; slaba: number } {
  const baza = 2300 - (Math.min(9, poziom) - 1) * 115 + (poz === "POM" ? 120 : poz === "BR" ? -500 : poz === "NAP" ? -40 : 0);
  return { dobra: baza + 160, slaba: baza - 300 };
}

export function testyDnia(s: StanGry, z: Zawodnik, o: OsobaB): void {
  const ok = s.okres; const t = ok?.gen?.testy?.[z.id];
  if (ok && t) {
    const rodzaj = ok.rodzaj;
    if (!o.testy.some((x) => x.sezon === s.sezon && x.rodzaj === rodzaj)) {
      const p = z.klubId ? s.kluby[z.klubId]?.poziom ?? 9 : 9;
      const { poziom, mas } = masBeep(t.beep); const n = normaYoYo(p, z.poz);
      const norma = t.yoyo >= n.dobra ? "powyżej normy szczebla" : t.yoyo <= n.slaba ? "poniżej normy szczebla" : "w normie szczebla";
      const wpis: TestB = { sezon: s.sezon, rodzaj, beep: t.beep, poziom, mas, vo2Leger: vo2Leger(mas), yoyo: t.yoyo, vo2: t.vo2, sprint30: t.sprint30, cmj: t.cmj, tluszcz: t.tluszcz, ocena: t.ocena, norma };
      const pop = o.testy[0];
      o.testy.unshift(wpis); if (o.testy.length > 16) o.testy.length = 16;
      const zm = pop ? t.yoyo - pop.yoyo : 0;
      const kom = t.ocena === "słaba" ? `za mało — dodatkowe biegi po treningu i test kontrolny za ${DNI_RETESTU / 7} tygodni` : t.ocena === "bardzo dobra" ? "najlepsza forma od lat, trener stawia za przykład" : pop ? `${zm >= 0 ? "+" : ""}${zm} m względem poprzednich testów` : "punkt wyjścia na sezon";
      logB(s, o, 23, "🧪", tekstB(s, "testy_wynik", `test|${z.id}|${s.sezon}|${rodzaj}`, { beep: t.beep.replace(".", ","), yoyo: t.yoyo, vo2: String(t.vo2).replace(".", ","), ocena: `${t.ocena}, ${norma}`, komentarz: kom }), t.ocena === "słaba" || t.ocena === "bardzo dobra" ? 2 : 1);
      if (t.ocena === "słaba") { dodajImpuls(s, z, -4, 3, 21); z.morale = cl(z.morale - 2, 0, 100); }
      else if (t.ocena === "bardzo dobra") { dodajImpuls(s, z, 4, -2, 21); z.morale = cl(z.morale + 2, 0, 100); }
      wpis.dzien = dzienB(s);
    }
  }
  // test kontrolny po 6 tygodniach (słaby wynik)
  const ost = o.testy[0];
  if (ost && ost.ocena === "słaba" && !ost.retest && ost.dzien != null && dzienB(s) >= ost.dzien + DNI_RETESTU && z.kontuzja <= 0) {
    const r = losB(s, "retest", z.id, ost.sezon, ost.rodzaj);
    const popr = Math.round((120 + (z.kondycja - 70) * 6 + (um(z, "prac") - 50) * 3 + (z.cechy?.includes("profesjonalista") ? 120 : 0) + r.int(-80, 160)) / 40) * 40;
    const yoyo = Math.max(ost.yoyo, ost.yoyo + popr);
    ost.retest = { yoyo, zmiana: yoyo - ost.yoyo };
    const dobrze = ost.retest.zmiana >= 160;
    if (dobrze) dodajImpuls(s, z, 3, -2, 14);
    logB(s, o, 23, "📈", tekstB(s, "testy_retest", `retest|${z.id}|${ost.sezon}|${ost.rodzaj}`, { yoyo, zmiana: `${ost.retest.zmiana >= 0 ? "+" : ""}${ost.retest.zmiana} m`, komentarz: dobrze ? "Sztab odhacza: zaległości odrobione." : "Wciąż za mało — trener zapamięta." }), 2);
  }
}
/** Widok UI: historia testów z interpretacją. */
export function historiaTestow(o: OsobaB | undefined): (TestB & { opis: string })[] {
  return (o?.testy ?? []).map((t) => ({ ...t, opis: `beep ${t.beep.replace(".", ",")} (${String(t.mas).replace(".", ",")} km/h → ${String(t.vo2Leger).replace(".", ",")} ml/kg/min) · Yo-Yo ${t.yoyo} m (${String(t.vo2).replace(".", ",")}) · ${t.norma}${t.retest ? ` · kontrolny ${t.retest.yoyo} m` : ""}` }));
}
