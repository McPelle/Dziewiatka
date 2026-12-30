// Hale i areny drużyn ze wszystkich lig gry: czy każda jest inna, stała i zgodna z Przepisem 1 (narzedzia/test-obiektow.mjs).
import { nowaGra } from "../../../src/engine/swiat";
import { wczytajDaneGry } from "../../../src/ui/zapis";
import { obiektDruzyny } from "../../../src/engine/futsalPlaza/obiekty";
import { ligaFP } from "../../../src/engine/futsalPlaza/liga";
import { ROZGRYWKI } from "../../../src/engine/futsalPlaza/rozgrywki";
import { naruszeniaPrzepisow, odciskiElementow, projektAreny, projektHali } from "../../../src/ui/futsalPlaza/generatorObiektow";
const WOJ = ["dolnośląskie", "kujawsko-pomorskie", "lubelskie", "lubuskie", "łódzkie", "małopolskie", "mazowieckie", "opolskie", "podkarpackie", "podlaskie", "pomorskie", "śląskie", "świętokrzyskie", "warmińsko-mazurskie", "wielkopolskie", "zachodniopomorskie"];
export async function obiekty(): Promise<string[]> {
  await wczytajDaneGry(); const s = nowaGra("Obiekty"), O: string[] = [];
  for (const dysc of ["futsal", "plaza"] as const) {
    const dr = new Map<string, { nazwa: string; miasto: string; poziom: number }>(); for (const r of ROZGRYWKI) if (r.dysc === dysc) for (const w of WOJ) try { for (const d of ligaFP(s, r.kod, 2026, w).druzyny) if (!dr.has(`${d.nazwa}|${d.miasto}`)) dr.set(`${d.nazwa}|${d.miasto}`, { ...d, poziom: r.poziom }); } catch { /* liga bez grupy w tym województwie */ }
    const cale = new Set<string>(), el: Record<string, Set<string>> = {}, malow = { samo: 0, wybieg: 0, trumna: 0, pu: 0 }, tla: Record<string, number> = {}; let zle = 0, rozne = 0;
    for (const d of dr.values()) { const o = obiektDruzyny(s, d.nazwa, d.miasto, dysc, d.poziom), p = dysc === "futsal" ? projektHali(o as never) : projektAreny(o as never), p2 = dysc === "futsal" ? projektHali(o as never) : projektAreny(o as never); if (JSON.stringify(p) !== JSON.stringify(p2)) rozne++; zle += naruszeniaPrzepisow(o as never, p).length ? 1 : 0; const k = odciskiElementow(p); cale.add(JSON.stringify(k)); for (const [n, v] of Object.entries(k)) (el[n] ??= new Set()).add(v);
      if (p.rodzaj === "hala") { const m = (p.podloga as { malowanie?: { wybieg: number | null; trumna: number | null } }).malowanie; if (p.podloga.typ === "pu") malow.pu++; else if (!m) malow.samo++; else { if (m.wybieg !== null) malow.wybieg++; if (m.trumna !== null) malow.trumna++; } } else tla[p.otoczenie.tlo] = (tla[p.otoczenie.tlo] ?? 0) + 1; }
    const n = dr.size, ok = cale.size === n && !zle && !rozne; O.push(`${ok ? "✓" : "✗"} ${dysc}: ${n} drużyn, różnych obiektów ${cale.size}, niezgodnych z Przepisem 1: ${zle}, zmiennych przy drugim otwarciu: ${rozne} · różnych elementów: ${Object.entries(el).map(([k, v]) => `${k} ${v.size}`).join(", ")}`); O.push(dysc === "futsal" ? `   podłoga: samo drewno ${malow.samo}, malowany wybieg ${malow.wybieg}, pola pod koszami ${malow.trumna}, tworzywo w dwóch kolorach ${malow.pu}` : `   otoczenie: ${Object.entries(tla).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  } return O;
}
