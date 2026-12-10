// N33 — równowaga: gracz bez decyzji (asystent AUTO + morale/forma z „życia klubu”) vs kluby AI. Pełne sezony samym
// „Dalej” i pomiar przewagi efektywnej siły:
//   npx tsx scripts/asystent-auto/n33.ts [--ziarna 2026,7,42,11] [--kluby "Górnik Zabrze,Korona Kielce"] [--poziom 1]
// Na wyjściu (dla każdego sezonu i średnio):
//  • mnożnik morale×forma (silnik: efektywna = (umiej×kondycja + forma×0,6) × (0,92 + morale/625)) 14 najlepszych zdrowych:
//    gracz vs WSZYSTKIE kluby AI ligi vs AI z czołówki tabeli (te same miejsca co gracz ± 2 — wynik też podnosi morale
//    i formę, więc porównanie z „całą ligą” zawyża przewagę lidera);
//  • reszta punktowa: pkt/mecz gracza − oczekiwane z regresji pkt/mecz klubów AI względem siły kadry (top 11);
//  • miejsce − ranking siły kadry.
import "../testy-gry/srodowisko";
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";
import { performance } from "node:perf_hooks";

const argv = process.argv.slice(2); const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };

async function main() {
  const { nowaGra, tabelaLigi, silaKlubu } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, mojaLiga, wolneKlubyDlaZwolnionego, przejmijKlub } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { sciezkaDlaKlubu } = await import("../../src/engine/regiony");
  const ziarna = opt("ziarna", "2026,7,42,11").split(",").map(Number);
  const nazwy = opt("kluby", "Górnik Zabrze").split(",");
  const poziom = Number(opt("poziom", "1"));
  console.warn = () => {};
  const kal: Record<number, number[]> = {};
  const wyniki: { resztaAI: number; przewSil: number; przew: number; przewTop: number; reszta: number; roz: number; m: number; mAI: number; mTop: number; f: number; fAI: number; fTop: number }[] = [];
  for (const ziarno of ziarna) for (const nazwa of nazwy) {
    const t0 = performance.now();
    ustawZiarno(ziarno);
    let s = nowaGra("Tester N33", SCIEZKI.find((x) => x.id === "krakow-i"));
    let klub = Object.values(s.kluby).find((k) => k.nazwa === nazwa && k.poziom === poziom) ?? Object.values(s.kluby).find((k) => k.poziom === poziom && !k.rezerwaDla)!;
    const sc2 = sciezkaDlaKlubu(klub, klub.poziom - 1);
    if (sc2 && sc2.id !== s.sciezka) { ustawZiarno(ziarno); const nowy = nowaGra("Tester N33", sc2); const k2 = Object.values(nowy.kluby).find((x) => x.nazwa === klub.nazwa); if (k2) { s = nowy; klub = k2; } }
    rozpocznijKariere(s, klub.id);
    const liga0 = mojaLiga(s);
    const sila = new Map(liga0.kluby.map((id) => [id, silaKlubu(s, id)]));
    const rank = [...liga0.kluby].sort((a, b) => sila.get(b)! - sila.get(a)!).indexOf(s.mojKlub) + 1;
    const mn = (z: { morale?: number; forma: number; umiej: number; kondycja: number }) => {
      const baza = z.umiej * (0.8 + 0.2 * z.kondycja / 100);
      return ((baza + z.forma * 0.6) * (0.92 + (z.morale ?? 68) / 625)) / (baza * (0.92 + 68 / 625));
    };
    const acc = { moj: [0, 0, 0, 0], ai: [0, 0, 0, 0], top: [0, 0, 0, 0], sil: [0, 0, 0, 0] };
    const rankSily = [...liga0.kluby].sort((a, b) => sila.get(b)! - sila.get(a)!); // łatka 1.10: kluby AI o podobnej sile kadry (±2 w rankingu)
    const podobnaSila = new Set(rankSily.filter((id, i) => id !== s.mojKlub && Math.abs(i + 1 - rank) <= 2)); // suma mnożnika, morale, formy, n
    let kol = -1;
    for (let d = 0; d < 520 && !s.koniecSezonu; d++) {
      if (s.zwolniony) { const nowe = wolneKlubyDlaZwolnionego(s); if (!nowe.length) break; przejmijKlub(s, nowe[0]); continue; }
      dalejDzien(s);
      if (s.kolejka === kol || s.kolejka < 2) continue; kol = s.kolejka;
      const liga = mojaLiga(s); const tab = tabelaLigi(s, liga); const mm = tab.findIndex((w) => w.klubId === s.mojKlub);
      for (const [i, w] of tab.entries()) {
        const zs = (s.kluby[w.klubId]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && z.kontuzja === 0).sort((a, b) => b.umiej - a.umiej).slice(0, 14);
        const grupy = w.klubId === s.mojKlub ? [acc.moj] : [acc.ai, ...(Math.abs(i - mm) <= 2 ? [acc.top] : []), ...(podobnaSila.has(w.klubId) ? [acc.sil] : [])];
        for (const g of grupy) for (const z of zs) { g[0] += mn(z); g[1] += z.morale ?? 68; g[2] += z.forma; g[3]++; }
      }
    }
    const liga = mojaLiga(s); const tab = tabelaLigi(s, liga);
    // kalibracja lig (łatka 1.6, formacjaAI pod rywala): średnie gole na mecz i odsetek remisów/wygranych gospodarzy we wszystkich ligach świata
    for (const l of s.ligi) for (const kol of l.wyniki ?? []) for (const w of kol ?? []) {
      if (!w || (w as { walkower?: boolean }).walkower) continue;
      const k = kal[l.poziom] ??= [0, 0, 0, 0]; k[0] += w.gd + w.gg; k[1] += w.gd === w.gg ? 1 : 0; k[2] += w.gd > w.gg ? 1 : 0; k[3]++;
    }
    const ppm = (id: string) => { const w = tab.find((x) => x.klubId === id); return w ? w.pkt / Math.max(1, w.m) : 0; };
    const ai = liga.kluby.filter((id) => id !== s.mojKlub && sila.has(id));
    const xs = ai.map((id) => sila.get(id)!), ys = ai.map(ppm);
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
    const b = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / Math.max(1e-9, xs.reduce((a, x) => a + (x - mx) ** 2, 0));
    const reszta = ppm(s.mojKlub) - (my + b * ((sila.get(s.mojKlub) ?? mx) - mx));
    const miejsce = tab.findIndex((w) => w.klubId === s.mojKlub) + 1;
    // kontrola (łatka 1.10): reszta klubów AI o podobnej sile kadry (ranking siły ±2) — ta sama regresja; jeśli też dodatnia,
    // to „przewaga” lidera to krzywizna zależności pkt(siła), nie darmowy bonus gracza
    const ranking = [...liga.kluby].filter((id) => sila.has(id)).sort((a, c) => sila.get(c)! - sila.get(a)!);
    const podobne = ai.filter((id) => Math.abs((ranking.indexOf(id) + 1) - rank) <= 2);
    const resztaAI = podobne.reduce((a, id) => a + ppm(id) - (my + b * (sila.get(id)! - mx)), 0) / Math.max(1, podobne.length);
    const g = (a: number[]) => ({ mn: a[0] / Math.max(1, a[3]), m: a[1] / Math.max(1, a[3]), f: a[2] / Math.max(1, a[3]) });
    const M = g(acc.moj), A = g(acc.ai), T = g(acc.top), P = g(acc.sil);
    const r = { resztaAI, przewSil: (M.mn / P.mn - 1) * 100, przew: (M.mn / A.mn - 1) * 100, przewTop: (M.mn / T.mn - 1) * 100, reszta, roz: miejsce - rank, m: M.m, mAI: A.m, mTop: T.m, f: M.f, fAI: A.f, fTop: T.f };
    wyniki.push(r);
    console.log(`[${ziarno}] ${s.kluby[s.mojKlub].nazwa}: ${miejsce}/${tab.length} (siła #${rank}), ${tab[miejsce - 1]?.pkt} pkt, reszta ${reszta >= 0 ? "+" : ""}${reszta.toFixed(2)} pkt/mecz (AI o podobnej sile ${resztaAI >= 0 ? "+" : ""}${resztaAI.toFixed(2)}) · morale ${M.m.toFixed(1)} vs AI ${A.m.toFixed(1)} / sąsiedzi w tabeli ${T.m.toFixed(1)} · forma ${M.f.toFixed(2)} vs ${A.f.toFixed(2)} / ${T.f.toFixed(2)} · przewaga efektywnej siły ${r.przew.toFixed(2)}% (vs sąsiedzi ${r.przewTop.toFixed(2)}%, vs kadry o podobnej sile ${r.przewSil.toFixed(2)}%) · ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  }
  przywrocLosowosc();
  console.log("\nKalibracja lig (wszystkie mecze świata, wszystkie ziarna): poziom: gole/mecz · remisy · wygrane gospodarzy · meczów");
  for (const [p, k] of Object.entries(kal)) console.log(`  ${p}: ${(k[0] / k[3]).toFixed(3)} · ${(k[1] / k[3] * 100).toFixed(1)}% · ${(k[2] / k[3] * 100).toFixed(1)}% · ${k[3]}`);
  const sr = (k: keyof (typeof wyniki)[0]) => wyniki.reduce((a, x) => a + x[k], 0) / Math.max(1, wyniki.length);
  console.log(`\nŚrednio (n=${wyniki.length}): przewaga efektywnej siły ${sr("przew").toFixed(2)}% vs cała liga AI, ${sr("przewTop").toFixed(2)}% vs sąsiedzi w tabeli, ${sr("przewSil").toFixed(2)}% vs kadry o podobnej sile · morale ${sr("m").toFixed(1)} vs ${sr("mAI").toFixed(1)} / ${sr("mTop").toFixed(1)} · forma ${sr("f").toFixed(2)} vs ${sr("fAI").toFixed(2)} / ${sr("fTop").toFixed(2)} · reszta ${sr("reszta").toFixed(2)} pkt/mecz (AI o podobnej sile ${sr("resztaAI").toFixed(2)}) · miejsce − ranking ${sr("roz").toFixed(1)}`);
}
main();
