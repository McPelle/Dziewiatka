// Szatnia (2.0.1) — nastrój zawodnika: morale (pole silnika), pewność siebie i odczuwana presja. Pewność i presja to selektory
// liczone ze stanu świata (forma, oceny, minuty, zaufanie trenera, rola w drużynie, wynik klubu, ukryta odporność na presję)
// + chwilowy impuls po rozmowie z trenerem (Zawodnik.nastroj, wygasa). Bez losowości; zawsze w granicach 0–100. Oba tryby.
import type { StanGry, Zawodnik } from "../types";
import { um } from "../umiejetnosci";
import { formaOcen } from "../statystykiLigowe/odczyt";
import { rolaKapitana } from "../kapitanowie";
import { charakterZawodnika } from "../tozsamosc/rdzen"; // 2.1.10: charakter
import { meczeDruzyny, minutyZawodnika } from "./decyzja";
import type { NastrojZawodnika } from "./typy";
import { dzienGry, ogranicz } from "./stan";

const impuls = (s: StanGry, z: Zawodnik) => (z.nastroj && z.nastroj.do > dzienGry(s) ? z.nastroj : null);

/** Dodaje chwilowy impuls pewności / presji (np. po rozmowie z trenerem) na `dni` dni. Impulsy się sumują (±30). */
export function dodajImpuls(s: StanGry, z: Zawodnik, pewnosc: number, presja: number, dni = 14) {
  const ter = impuls(s, z);
  z.nastroj = { p: ogranicz((ter?.p ?? 0) + pewnosc, -30, 30), pr: ogranicz((ter?.pr ?? 0) + presja, -30, 30), do: Math.max(ter?.do ?? 0, dzienGry(s) + dni) };
}

/** Pewność siebie, presja i morale zawodnika (selektor). */
export function nastrojZawodnika(s: StanGry, zid: string): NastrojZawodnika {
  const z = s.zawodnicy[zid];
  const cp: string[] = [], cpr: string[] = [];
  const kl = z.klubId ? s.kluby[z.klubId] : undefined;
  const mojKlub = !!kl && kl.id === s.mojKlub;
  // ——— pewność siebie ———
  let p = 50;
  const f = Math.max(-5, Math.min(5, z.forma)); p += f * 4; if (Math.abs(f) >= 1.5) cp.push(f > 0 ? "dobra forma" : "słaba forma");
  const oc = formaOcen(z).slice(-5);
  if (oc.length) { const sr = oc.reduce((a, b) => a + b, 0) / oc.length; p += (sr - 6.4) * 7; if (sr >= 7) cp.push("wysokie noty w ostatnich meczach"); else if (sr < 5.8) cp.push("niskie noty w ostatnich meczach"); }
  if (mojKlub) {
    const m = minutyZawodnika(s, z);
    if (m.meczeDruzyny >= 3) { p += (m.udzial - 50) * 0.16; if (m.udzial >= 70) cp.push("regularna gra"); else if (m.udzial < 25) cp.push("mało minut"); }
    if (s.taktyka.sklad.includes(z.id)) p += 4;
  }
  const rel = z.relacja ?? 60; p += (rel - 60) * 0.12; if (rel >= 75) cp.push("zaufanie trenera"); else if (rel < 45) cp.push("chłodne relacje z trenerem");
  p += (z.morale - 60) * 0.1;
  if (z.cechy?.includes("nerwowy")) { p -= 5; cp.push("nerwowy charakter"); }
  if (z.cechy?.includes("lider")) p += 4;
  if (z.cechy?.includes("weteran")) p += 3;
  if (z.kontuzja > 0) { p -= 5; cp.push("uraz"); }
  // ——— presja ———
  let pr = 22;
  const poziom = kl?.poziom ?? 9; pr += Math.max(0, 9 - poziom) * 3.5; if (poziom <= 2) cpr.push("szczebel centralny — media i wymagania");
  if (kl) {
    const rk = rolaKapitana(s, kl.id, z.id);
    if (rk === 0) { pr += 9; cpr.push("opaska kapitana"); } else if (rk > 0) pr += 3;
    if (mojKlub) {
      const w = s.wykonawcy ?? {};
      if (w.karne === z.id) { pr += 5; cpr.push("wykonawca rzutów karnych"); }
      if (s.taktyka.sklad.includes(z.id) && z.umiej >= Math.max(...(kl.zawodnicy.map((id) => s.zawodnicy[id]?.umiej ?? 0))) - 2) { pr += 5; cpr.push("lider sportowy drużyny"); }
    }
    const se = kl.seria ?? 0; if (se <= -3) { pr += 8; cpr.push("seria porażek"); } else if (se >= 3) pr -= 4;
  }
  if (z.wiek <= 19 && poziom <= 6) { pr += 5; cpr.push("młody wiek w dorosłej piłce"); }
  if (z.obietnica?.typ === "minuty") { pr += 4; cpr.push("trzeba wykorzystać obiecane minuty"); }
  if (z.prosiOTransfer) { pr += 4; cpr.push("niepewna przyszłość"); }
  const odp = um(z, "presja"); pr -= (odp - 50) * 0.22; if (odp >= 70) cpr.push("dobrze znosi presję"); else if (odp < 35) cpr.push("źle znosi presję");
  const imp = impuls(s, z);
  if (imp) { p += imp.p; pr += imp.pr; if (imp.p) cp.push(imp.p > 0 ? "podbudowany rozmową z trenerem" : "zraniony rozmową z trenerem"); if (imp.pr >= 3) cpr.push("nowe oczekiwania po rozmowie z trenerem"); }
  const pewnosc = Math.round(ogranicz(p)), presja = Math.round(ogranicz(pr));
  return {
    morale: Math.round(ogranicz(z.morale)), pewnosc, presja,
    opisPewnosci: pewnosc >= 75 ? "pewny siebie, chce piłki" : pewnosc >= 55 ? "spokojny" : pewnosc >= 35 ? "trochę niepewny" : "zagubiony, gra asekuracyjnie",
    opisPresji: presja >= 70 ? "ogromna presja" : presja >= 50 ? "wyraźna presja" : presja >= 30 ? "umiarkowana presja" : "gra na luzie",
    czynnikiPewnosci: cp.slice(0, 5), czynnikiPresji: cpr.slice(0, 5),
  };
}

/** Poziom, ku któremu wraca morale zawodnika (rola w sezonie wg udziału w meczach drużyny, zaufanie trenera, seria, zdrowie).
 *  Silnik dokłada morale z wielu drobnych źródeł (najlepszy na zajęciach, premie, konferencje) — bez powrotu ku realnej
 *  sytuacji morale całych kadr (gracza i AI) dobijało do 90–100. Ten sam model dla każdego klubu: równowaga gracz ↔ AI zostaje. */
export function poziomMorale(s: StanGry, z: Zawodnik, wXI: boolean, md: number): number {
  let cel = MORALE_SRODEK;
  if (md >= 3) { const u = (z.mecze ?? 0) / md; cel += u >= 0.8 ? 8 : u >= 0.5 ? 2 : u >= 0.2 ? -7 : -13; }
  else cel += 3;
  cel += ((z.relacja ?? 60) - 60) * 0.15;
  const se = (z.klubId ? s.kluby[z.klubId]?.seria : 0) ?? 0; cel += se >= 3 ? 4 : se <= -3 ? -5 : 0;
  if (wXI) cel += 2;
  if (z.kontuzja > 0) cel -= 4;
  if (z.prosiOTransfer) cel -= 5;
  { const ch = charakterZawodnika(z); if (ch === "lider") cel += 1.5; else if (ch === "showman" && wXI) cel += 1.5; else if (ch === "porywczy" && !wXI && md >= 3) cel -= 1.5; } // 2.1.10: charakter
  return ogranicz(cel, 25, 90);
}
export const MORALE_SRODEK = 64;

/** Powrót morale kadry klubu ku poziomMorale — szybciej z góry (euforia gaśnie: 7% różnicy dziennie), wolniej z dołu
 *  (zawód trzyma dłużej: 3% dziennie). „tydzien” = te same tempa złożone z 7 dni (kluby AI liczą tydzień po meczu). */
export function dryfKlubu(s: StanGry, klubId: string, sklad: readonly string[], tempo: "dzien" | "tydzien" = "dzien"): void {
  const k = s.kluby[klubId]; if (!k) return;
  const xi = new Set(sklad); const md = meczeDruzyny(s, klubId);
  const [gora, dol] = tempo === "dzien" ? [0.07, 0.03] : [1 - 0.93 ** 7, 1 - 0.97 ** 7];
  for (const id of k.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z || z.klubId !== klubId) continue;
    const cel = poziomMorale(s, z, xi.has(id), md);
    z.morale = Math.round(ogranicz(z.morale + (cel - z.morale) * (z.morale > cel ? gora : dol)) * 10) / 10;
  }
}

/** Raz na dzień gry (engine/dzien.ts — oba tryby): dryf morale klubu prowadzonego w grze; nadszarpnięte zaufanie do trenera
 *  (poniżej 55) wolno wraca ku 60. Kluby AI: ten sam dryf raz w tygodniu (rownowaga/morale.ts: tydzienKlubuAI). */
export function dryfMorale(s: StanGry, sklad: readonly string[]): void {
  dryfKlubu(s, s.mojKlub, sklad, "dzien");
  for (const id of s.kluby[s.mojKlub]?.zawodnicy ?? []) {
    const z = s.zawodnicy[id];
    if (z && z.relacja != null && z.relacja < 55) z.relacja = Math.round((z.relacja + (60 - z.relacja) * 0.007) * 100) / 100;
  }
}
