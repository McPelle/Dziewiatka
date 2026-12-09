// Stan generatora rynku + kanał wiadomości z budżetem (bez spamu) + migracja starych zapisów.
import type { StanGry } from "../types";
import { agentRealny, agentZPuli, nowyAgent } from "./agenci";
import { losStaly } from "./los";
import type { StanRynku } from "./typy";
import { przytnijSkrzynke } from "../skrzynka";

export const WERSJA_RYNKU = 1;

export function stanRynku(s: StanGry): StanRynku {
  let st = s.rynekGen;
  if (!st) st = s.rynekGen = { w: WERSJA_RYNKU, n: 0, lic: [], pl: [], bon: [], zagr: [], wiad: { t: -1, g: 0, l: 0, sw: 0 } };
  st.lic ??= []; st.pl ??= []; st.bon ??= []; st.zagr ??= []; st.wiad ??= { t: -1, g: 0, l: 0, sw: 0 };
  return st;
}

/** Budżet wiadomości na tydzień gry: o Twoich zawodnikach/klubie — 3, o Twojej lidze — 2, ze świata — 1.
 *  Resztę widać w „Giełdzie plotek” i rejestrze transferów (bez zaśmiecania skrzynki). */
const BUDZET = { g: 3, l: 2, sw: 1 } as const;
export type KanalWiesci = keyof typeof BUDZET;

export function wiesc(s: StanGry, kanal: KanalWiesci, tekst: string, wymus = false): boolean {
  const st = stanRynku(s);
  const t = Math.floor((s.licznikDni ?? 0) / 7);
  if (st.wiad.t !== t) st.wiad = { t, g: 0, l: 0, sw: 0 };
  if (!wymus && st.wiad[kanal] >= BUDZET[kanal]) return false;
  st.wiad[kanal]++;
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
  przytnijSkrzynke(s);
  return true;
}

/** Migracja zapisu: stan rynku + zamiana prawdziwych agentów (stare zapisy) na wymyślonych — deterministycznie,
 *  ten sam prawdziwy agent → ten sam wymyślony (zachowuje „jeden agent — wielu klientów”). */
export function migrujRynek(s: StanGry): number {
  stanRynku(s);
  let n = 0;
  const zamien = (stary: string) => agentZPuli("centrala", Math.floor(losStaly(`migracja|${stary}`).f() * 60));
  for (const z of Object.values(s.zawodnicy ?? {})) if (agentRealny(z.agent)) { z.agent = zamien(z.agent!); n++; }
  if (agentRealny(s.trenerAgent)) { s.trenerAgent = zamien(s.trenerAgent!); n++; }
  return n;
}

export { nowyAgent };
