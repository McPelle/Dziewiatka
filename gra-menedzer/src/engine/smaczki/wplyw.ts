// Smaczki (2.0.6) — jedna funkcja skutków dla wszystkich punktów: morale, forma, kondycja, popularność (wspólny rozgłos 2.0.4),
// pieniądze (portfel osoby), sen, stres, relacje (trener, rodzina, agent, szef), nauka, atrybuty (rozwinUmiejetnosc), podatność.
import type { StanGry, Zawodnik } from "../types";
import { rozwinUmiejetnosc, rozwinCecheUkryta, type KluczUm, KLUCZE_UM, KLUCZE_UKRYTE } from "../umiejetnosci";
import { osobaR } from "../rozglos/stan";
import { cl } from "./stan";
import { notujSmaczekKadry } from "../rownowaga/smaczkiAI"; // łatka 1.19: kluby AI dostają średni skutek smaczków (N33)
import type { OsobaS, Skutki } from "./typy";

const KLUCZE = new Set<string>(KLUCZE_UM as readonly string[]);
const UKRYTE = new Set<string>(KLUCZE_UKRYTE as readonly string[]);

/** Na utrzymaniu rodziców: mieszka w domu (albo w internacie), uczy się albo studiuje dziennie, nie ma etatu. Jedzenie
 *  i rachunki pokrywa dom; z własnej kieszeni tylko to, co ponad zwykłe posiłki; co miesiąc kieszonkowe. */
export function naUtrzymaniu(z: Pick<Zawodnik, "wiek">, o: OsobaS): boolean {
  if (o.prywatne.mieszkanie !== "rodzice" && o.prywatne.mieszkanie !== "internat") return false;
  const etat = o.praca && (o.praca.etat === "pelny" || o.praca.etat === "zmiany" || o.praca.etat === "pol");
  return !etat && (z.wiek < 20 || (!!o.szkola && !o.szkola.ukonczona) || o.praca?.studia?.tryb === "stacjonarne");
}

/** Księguje kwotę w portfelu osoby (miesiąc z daty gry). Dodatnia — przychód, ujemna — wydatek. */
export function ksiegujS(o: OsobaS, iso: string, kat: string, kwota: number) {
  if (!kwota) return;
  const m = iso.slice(0, 7);
  let w = o.portfel.mies[0];
  if (!w || w.m !== m) { w = { m, przychody: {}, wydatki: {} }; o.portfel.mies.unshift(w); if (o.portfel.mies.length > 14) o.portfel.mies.length = 14; }
  const t = kwota > 0 ? w.przychody : w.wydatki;
  t[kat] = Math.round((t[kat] ?? 0) + Math.abs(kwota));
  o.portfel.saldo = Math.round(o.portfel.saldo + kwota);
}

export function zastosujSkutki(s: StanGry, z: Zawodnik, o: OsobaS, sk: Skutki, iso: string, kat = "inne"): void {
  const m0 = z.morale, f0 = z.forma;
  if (sk.morale) z.morale = cl(Math.round((z.morale + sk.morale) * 10) / 10, 0, 100);
  if (sk.forma) z.forma = cl(Math.round((z.forma + sk.forma) * 100) / 100, -5, 5);
  if (sk.morale || sk.forma) notujSmaczekKadry(s, z, z.morale - m0, z.forma - f0);
  if (sk.kondycja) z.kondycja = cl(Math.round(z.kondycja + sk.kondycja), 0, 100);
  if (sk.pop) { try { const r = osobaR(s, z); r.pop = cl(r.pop + sk.pop, 0, 100); } catch { /* rozgłos niedostępny */ } }
  if (sk.kasa) ksiegujS(o, iso, kat, sk.kasa);
  if (sk.sen) o.dieta.dlugSnu = cl(o.dieta.dlugSnu - sk.sen, 0, 30);
  if (sk.stres) o.stres = cl(o.stres + sk.stres, 0, 100);
  if (sk.relTrener) z.relacja = cl((z.relacja ?? 60) + sk.relTrener, 0, 100);
  if (sk.relRodzina) o.bliscy.rodzice = cl(o.bliscy.rodzice + sk.relRodzina, 0, 100);
  if (sk.relAgent && o.bliscy.agent >= 0) o.bliscy.agent = cl(o.bliscy.agent + sk.relAgent, 0, 100);
  if (sk.relPraca && o.praca) o.praca.relacja = cl(o.praca.relacja + sk.relPraca, 0, 100);
  if (sk.nauka && o.szkola && !o.szkola.ukonczona) o.szkola.nauka = cl(o.szkola.nauka + sk.nauka, 0, 100);
  if (sk.podatnosc) z.podatnosc = cl(Math.round(((z.podatnosc ?? 1) + sk.podatnosc) * 1000) / 1000, 0.8, 1.6);
  if (sk.atr) for (const [k, v] of Object.entries(sk.atr)) if (v && KLUCZE.has(k)) { try { if (UKRYTE.has(k)) rozwinCecheUkryta(z, k as KluczUm, v); else rozwinUmiejetnosc(z, k as KluczUm, v); } catch { /* zawodnik bez umiejętności szczegółowych */ } }
}

/** Opis skutków dla gracza („morale +3 · forma −0,2 · 150 zł”). */
export function opisSkutkow(sk: Skutki): string {
  const f = (n: number, d = 0) => `${n > 0 ? "+" : "−"}${Math.abs(n).toFixed(d).replace(".", ",")}`;
  const t: string[] = [];
  if (sk.morale) t.push(`morale ${f(sk.morale)}`);
  if (sk.forma) t.push(`forma ${f(sk.forma, 1)}`);
  if (sk.kondycja) t.push(`kondycja ${f(sk.kondycja)}`);
  if (sk.pop) t.push(`popularność ${f(sk.pop)}`);
  if (sk.kasa) t.push(`${sk.kasa > 0 ? "+" : "−"}${Math.abs(Math.round(sk.kasa)).toLocaleString("pl-PL")} zł`);
  if (sk.sen) t.push(`sen ${f(sk.sen, 1)} h`);
  if (sk.stres) t.push(`stres ${f(sk.stres)}`);
  if (sk.relTrener) t.push(`zaufanie trenera ${f(sk.relTrener)}`);
  if (sk.relRodzina) t.push(`rodzina ${f(sk.relRodzina)}`);
  if (sk.relAgent) t.push(`agent ${f(sk.relAgent)}`);
  if (sk.relPraca) t.push(`szef ${f(sk.relPraca)}`);
  if (sk.nauka) t.push(`nauka ${f(sk.nauka)}`);
  if (sk.nieobecny) t.push("opuszcza mecz");
  return t.join(" · ");
}
