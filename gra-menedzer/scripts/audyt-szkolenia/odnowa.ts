// Audyt ODNOWY (sesja 5, 2.1.20): fizjoterapeuta i sztab medyczny (lekarz, masażysta, ortopeda, dietetyk — premia do poziomu
// fizjoterapii, generatorSztabu/wplyw.ts) skracają przerwy po urazie — MODEL GRY (opis: src/engine/rehabilitacja.README.md).
//   npx tsx scripts/audyt-szkolenia/odnowa.ts
// Kontrole (✓/✗):
//  O1 przerwa maleje z poziomem fizjoterapii (0 → 5) przy tych samych losowaniach; skrócenie = 4,5% na poziom (bez bazy).
//  O2 granice modelu: poziom 5 skraca średnio o 20–25%, przerwa nigdy < 2 dni.
//  O3 nawrót: ryzyko w 21 dniach po powrocie maleje z poziomem fizjoterapii (ryzykoNawrotu).
//  O4 kluby AI: poziom fizjoterapii klubu gracza nie zmienia ich przerw (urazy liczone bez sztabu gracza).
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dzisiaj, losujUraz, ryzykoNawrotu } from "../../src/engine/urazy";
import { nowyPracownik } from "../../src/engine/sztab";
import type { StanGry } from "../../src/engine/types";

console.warn = () => {}; const log = console.log; console.log = () => {};
const wyn: boolean[] = [];
const ok = (k: string, w: boolean, opis: string) => { wyn.push(w); log(`${w ? "✓" : "✗"} ${k}: ${opis}`); };

ustawZiarno(2026);
const s: StanGry = nowaGra("Audyt odnowy", SCIEZKI.find((x) => x.id === "krakow-i")!);
rozpocznijKariere(s, [...s.ligi[1].kluby].sort()[0]);
const k = s.kluby[s.mojKlub]; k.obiekty = { ...(k.obiekty ?? {}), baza: 0 } as never; if (s.personel) s.personel.bonus = {};
const moi = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).slice(0, 12);
const obcy = Object.values(s.zawodnicy).filter((z) => z.klubId && z.klubId !== k.id).slice(0, 12);
const N = 400;
const srednia = (poziom: number, zaw = moi) => {
  if (poziom > 0) { const p = nowyPracownik(s, "fizjo", k.poziom); p.poziom = poziom; p.kraj = "Polska"; k.sztab = { ...(k.sztab ?? {}), fizjo: p }; } else if (k.sztab) delete k.sztab.fizjo;
  ustawZiarno(77); let suma = 0, min = 1e9;
  for (let i = 0; i < N; i++) { const z = zaw[i % zaw.length]; const u = losujUraz(s, z); suma += u.dni; min = Math.min(min, u.dni); }
  return { sr: suma / N, min };
};
const tab = [0, 1, 2, 3, 4, 5].map((p) => ({ p, ...srednia(p) }));
log("  średnia przerwa (dni): " + tab.map((t) => `fizjo ${t.p}: ${t.sr.toFixed(1)}`).join(" | "));
const mono = tab.every((t, i) => i === 0 || t.sr < tab[i - 1].sr);
const skr = 1 - tab[5].sr / tab[0].sr;
ok("O1 przerwa maleje z poziomem fizjoterapii", mono, `0 → 5: ${tab[0].sr.toFixed(1)} → ${tab[5].sr.toFixed(1)} dni`);
ok("O2 granice: poziom 5 skraca o 20–25%, min. 2 dni", skr >= 0.2 && skr <= 0.25 && tab.every((t) => t.min >= 2), `skrócenie ${(skr * 100).toFixed(1)}%, najkrótsza przerwa ${Math.min(...tab.map((t) => t.min))} dni`);
const z0 = moi[0]; z0.powrotPoUrazie = dzisiaj(s) - 5; // 5 dni po powrocie — okno nawrotu 21 dni
const nawr = [0, 3, 5].map((p) => { srednia(p, moi.slice(0, 1)); return ryzykoNawrotu(s, z0); });
ok("O3 ryzyko nawrotu maleje z fizjoterapią", nawr[0] > nawr[1] && nawr[1] > nawr[2], `mnożnik nawrotu fizjo 0/3/5: ${nawr.map((x) => x.toFixed(2)).join(" / ")}`);
const ai0 = srednia(0, obcy).sr, ai5 = srednia(5, obcy).sr;
ok("O4 kluby AI niezależne od sztabu gracza", Math.abs(ai0 - ai5) < 1e-9, `AI: ${ai0.toFixed(1)} vs ${ai5.toFixed(1)} dni`);
log(wyn.every(Boolean) ? "OK — audyt odnowy" : `BŁĘDY: ${wyn.filter((x) => !x).length}`);
