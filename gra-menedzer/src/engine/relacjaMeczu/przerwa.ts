// P48 — ekran przerwy z analizą pierwszej połowy: co działa, co nie, strefy strat (z toru piłki — powtorka.ts), xG na tle
// stylu gry, rekomendacja asystenta (kariera menedżera) albo uwagi trenera AI do zawodnika (kariera zawodnika).
// Liczby wyłącznie z przebiegu meczu (m.staty, m.stP, m.powt). Progi oceny („mało”, „dużo”) to reguły asystenta w grze —
// opis w README (nie są danymi z rzeczywistości).
import type { MeczLive } from "../meczNaZywo";
import type { Nastawienie, StanGry } from "../types";
import { charakterTrenera, type StylTrenera } from "../generatorAkcji/trenerAI";

export interface AnalizaPrzerwy {
  strona: "dom" | "gosc"; styl: StylTrenera | "normalny"; zrodloStylu: "taktyka" | "trener AI";
  xg: [number, number]; posiadanie: number; celnosc: number | null; polePk: [number, number];
  /** straty piłki drużyny wg tercji boiska (własna, środkowa, rywala) */
  straty: [number, number, number];
  dziala: string[]; nieDziala: string[];
  rekomendacja: { tekst: string; stylAtaku?: "posiadanie" | "skrzydla" | "dlugie" | "kontra" | "normalny"; nastawienie?: Nastawienie };
  /** kariera zawodnika: uwagi trenera AI do zawodnika gracza */
  uwagiDoZawodnika?: string[];
}

const PROG = { stratyWlasnaTercja: 0.35, celnoscNiska: 0.72, celnoscWysoka: 0.84, xgPrzewaga: 0.35, posiadanieStylu: 52, pkMalo: 3 } as const;

/** Straty piłki stron z zapisu toru (piłka przechodzi od zawodnika jednej drużyny do zawodnika drugiej). */
export function stratyZToru(m: MeczLive, doMinuty = Infinity): { druzyna: [[number, number, number], [number, number, number]]; zaw: Record<string, number> } {
  const D = new Set([...m.dom.zagrali, ...m.dom.naBoisku]), G = new Set([...m.gosc.zagrali, ...m.gosc.naBoisku]);
  const sd = (id?: string): number => (!id ? -1 : D.has(id) ? 0 : G.has(id) ? 1 : -1);
  const out: [[number, number, number], [number, number, number]] = [[0, 0, 0], [0, 0, 0]]; const zaw: Record<string, number> = {};
  const P = m.powt; if (!P) return { druzyna: out, zaw };
  // 2.1.23: ostatni znany nośnik piłki przechodzi przez punkty bez nośnika i przez granicę minut (akcja rywala zaczyna się
  // w następnej minucie) — wcześniej liczone były tylko zmiany w obrębie jednego odcinka, co zaniżało straty
  let ost: { id: string; x: number; polowa: number; zd: number } | null = null;
  for (const w of P.minuty) {
    if (w[0] > doMinuty) break;
    if (ost && ost.polowa !== w[1]) ost = null; // nowa połowa — rozpoczęcie ze środka, to nie strata
    for (let j = 4; j + 3 < w.length; j += 4) {
      const id = w[j + 2] >= 0 ? P.ids[w[j + 2]] : undefined; const x = w[j]; const zd = w[j + 3];
      if (!id || sd(id) < 0) continue;
      // strata = piłka u rywala w grze; strzał kończący akcję nie jest stratą (bez przerwy: aut, rożny, wolny, karny, faul, spalony — to stałe fragmenty, nie odbiór)
      if (ost && sd(ost.id) !== sd(id) && ![5, 6, 7, 8, 9, 10].includes(zd) && ![1, 2, 3, 4].includes(ost.zd)) { // po strzale (gol, obrona, słupek) — nie strata
        const s0 = sd(ost.id); const xw = s0 === 0 ? ost.x : 100 - ost.x; // od własnej bramki
        (out[s0] as number[])[xw < 100 / 3 ? 0 : xw < 200 / 3 ? 1 : 2]++; zaw[ost.id] = (zaw[ost.id] ?? 0) + 1;
      }
      ost = { id, x, polowa: w[1], zd };
    }
  }
  return { druzyna: out, zaw };
}

/** Analiza po pierwszej połowie dla drużyny `strona` (domyślnie drużyna gracza). */
export function analizaPrzerwy(s: StanGry, m: MeczLive, strona: "dom" | "gosc" = m.moja): AnalizaPrzerwy {
  const i = strona === "dom" ? 0 : 1, j = 1 - i; const z = m[strona];
  const gracz = z.klubId === s.mojKlub && !s.karieraZawodnika;
  let styl: AnalizaPrzerwy["styl"] = "normalny";
  if (gracz) styl = s.taktyka.stylAtaku ?? "normalny"; else { try { styl = charakterTrenera(s, z.klubId).styl; } catch { /* */ } }
  const xg: [number, number] = [Math.round(m.staty.xg[i] * 100) / 100, Math.round(m.staty.xg[j] * 100) / 100];
  const pd = m.staty.posD / Math.max(1, m.staty.posD + m.staty.posN); const pos = Math.round((i === 0 ? pd : 1 - pd) * 100);
  const d = m.stP?.d; const cel = d && d.pod[i] ? d.podC[i] / d.pod[i] : null; const pk: [number, number] = d ? [d.pk[i], d.pk[j]] : [0, 0];
  const st = stratyZToru(m); const straty = st.druzyna[i]; const sumS = straty[0] + straty[1] + straty[2];
  const dziala: string[] = [], nie: string[] = [];
  const r = (strona === "dom" ? m.gd - m.gg : m.gg - m.gd);
  if (xg[0] - xg[1] >= PROG.xgPrzewaga) dziala.push(`stwarzamy więcej: xG ${xg[0].toFixed(2)} do ${xg[1].toFixed(2)}`);
  else if (xg[1] - xg[0] >= PROG.xgPrzewaga) nie.push(`rywal stwarza więcej: xG ${xg[1].toFixed(2)} do naszych ${xg[0].toFixed(2)}`);
  if (cel != null) { if (cel >= PROG.celnoscWysoka) dziala.push(`rozegranie: ${Math.round(cel * 100)}% celnych podań`); else if (cel <= PROG.celnoscNiska) nie.push(`niedokładne podania: tylko ${Math.round(cel * 100)}% celnych`); }
  if (sumS > 0 && straty[0] / sumS >= PROG.stratyWlasnaTercja) nie.push(`tracimy piłkę we własnej tercji (${straty[0]} z ${sumS} strat)`);
  if (pk[0] <= PROG.pkMalo && pk[1] > pk[0]) nie.push(`mało wejść w pole karne (${pk[0]}, rywal ${pk[1]})`); else if (pk[0] > pk[1] + 2) dziala.push(`często wchodzimy w pole karne (${pk[0]} akcji)`);
  // styl a przebieg
  if (styl === "posiadanie") (pos >= PROG.posiadanieStylu ? dziala : nie).push(`gra posiadaniem: ${pos}% przy piłce`);
  if (styl === "kontra") (pos <= 50 && xg[0] >= xg[1] ? dziala : nie).push(pos > 55 ? `rywal oddaje nam piłkę (${pos}%) — kontry nie mają miejsca` : `kontry: xG ${xg[0].toFixed(2)} przy ${pos}% posiadania`);
  if (styl === "skrzydla") (pk[0] >= pk[1] ? dziala : nie).push(`gra skrzydłami: ${pk[0]} akcji w polu karnym`);
  if (styl === "dlugie" && d) (d.pow[i] >= d.pow[j] ? dziala : nie).push(`długie piłki: ${d.pow[i]} wygranych pojedynków w powietrzu (rywal ${d.pow[j]})`);
  // rekomendacja asystenta — jedna, najważniejsza
  let rek: AnalizaPrzerwy["rekomendacja"];
  if (sumS > 0 && straty[0] / sumS >= PROG.stratyWlasnaTercja && styl === "posiadanie") rek = { tekst: "Rywal zbiera piłki pod naszym polem karnym — proponuję grać dłużej od tyłu, mniej ryzyka w rozegraniu.", stylAtaku: "dlugie" };
  else if (r < 0 && xg[1] - xg[0] < PROG.xgPrzewaga) rek = { tekst: "Przegrywamy, a gra jest wyrównana — trzeba zaryzykować: więcej ludzi do przodu.", nastawienie: "ofensywne" };
  else if (r > 0 && xg[1] - xg[0] >= PROG.xgPrzewaga) rek = { tekst: "Prowadzimy, ale rywal stwarza więcej — zamknijmy środek i grajmy z kontry.", nastawienie: "obronne", stylAtaku: "kontra" };
  else if (r === 0 && xg[1] - xg[0] >= PROG.xgPrzewaga) rek = { tekst: "Rywal ma więcej sytuacji — zagęśćmy środek i nie otwierajmy się, punkt też jest coś wart.", nastawienie: "obronne" };
  else if (styl === "kontra" && pos > 55) rek = { tekst: "Rywal cofnął się i oddał nam piłkę — kontry nie mają miejsca, przejdźmy na rozegranie.", stylAtaku: "posiadanie" };
  else if (pk[0] <= PROG.pkMalo && pk[1] > pk[0]) rek = { tekst: "Brakuje wejść w pole karne — spróbujmy skrzydłami i dośrodkowaniami.", stylAtaku: "skrzydla" };
  else rek = { tekst: "Plan działa — bez zmian, tylko więcej koncentracji przy stałych fragmentach." };
  const a: AnalizaPrzerwy = { strona, styl, zrodloStylu: gracz ? "taktyka" : "trener AI", xg, posiadanie: pos, celnosc: cel == null ? null : Math.round(cel * 100) / 100, polePk: pk, straty, dziala, nieDziala: nie, rekomendacja: rek };
  // kariera zawodnika: trener AI mówi zawodnikowi gracza, co poprawić (z jego liczb w tej połowie)
  const zid = s.karieraZawodnika?.zawodnikId;
  if (zid && (z.zagrali.includes(zid) || z.naBoisku.includes(zid))) {
    const u: string[] = []; const L = m.stP?.zaw[zid]; const str = st.zaw[zid] ?? 0;
    if (L && L[0] > 0) { const c = L[1] / L[0]; u.push(c >= PROG.celnoscWysoka ? `Dobrze rozgrywasz — ${L[1]} z ${L[0]} podań celnych.` : c <= PROG.celnoscNiska ? `Za dużo niedokładnych podań (${L[1]} z ${L[0]}) — graj prościej.` : `Podania w porządku (${L[1]} z ${L[0]}).`); }
    if (str >= 4) u.push(`Straciłeś piłkę ${str} razy — szybciej się jej pozbywaj.`);
    if (L && L[3] > 0) u.push(`Masz ${L[3]} ${L[3] === 1 ? "strzał" : "strzały"} — szukaj dalej takich sytuacji.`);
    if (!u.length) u.push("Mało cię przy piłce — pokazuj się do gry, wychodź na pozycję.");
    a.uwagiDoZawodnika = u;
  }
  return a;
}
