// [rozgrywki] Tester współczynnika UEFA Polski na N sezonów (domyślnie 10): kariera menedżera „Dalej” (klub 6. poziomu — gracz nie gra
// w pucharach, więc wszystkie polskie kluby gra model), przełom sezonu (nowySezon). Dla każdego sezonu UEFA: polskie kluby i faza
// (start → gdzie doszły), punkty sezonu Polski (współczynnik sezonowy = suma punktów / liczba klubów), pozycja Polski w rankingu
// federacji po sezonie, δ kalibracji siły (gra.kalibracjaPL, MODEL — zrodla KALIBRACJA_PL).
// Pasmo realne (API UEFA comp.uefa.com/v2/coefficients, 2021/22–2025/26): 4,625 / 7,75 / 6,875 / 11,75 / 15,75; 1–4 drużyny w fazie ligowej.
// Kod wyjścia 1, gdy: średnia punktów sezonu poza 6–14, którykolwiek sezon poza 3–19 albo średnio poza 1–4 drużyn w fazie ligowej.
//   npx tsx scripts/rozgrywki/uefaPolska.ts [--sezony 10] [--ziarno 2026] [--sciezka krakow-i] [--bez-kalibracji] [--kotwica 70.5]
// --bez-kalibracji: zdejmuje δ z każdego nowego sezonu UEFA (jak stary zapis) — pomiar porównawczy;
// --kotwica X: pomiar z inną kotwicą niż KOTWICA_PL (δ przeliczane w teście przy tworzeniu sezonu UEFA).
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const W = await import("../../src/engine/generatorPucharowEuropejskich/wspolczynniki");
  const { ROZG } = await import("../../src/engine/generatorPucharowEuropejskich/symulacja");
  const { KOTWICA_PL } = await import("../../src/engine/generatorPucharowEuropejskich/gra");
  const { przygotujUefa } = await import("../../src/engine/generatorPucharowEuropejskich/most"); await przygotujUefa();
  const N = Number(arg("--sezony", "10")), ziarno = Number(arg("--ziarno", "2026")), bez = process.argv.includes("--bez-kalibracji"), kotwica = Number(arg("--kotwica", String(KOTWICA_PL)));
  const sc = SCIEZKI.find((x) => x.id === arg("--sciezka", "krakow-i"))!;
  ustawZiarno(ziarno);
  const s = nowaGra("Rozgrywki", sc);
  const kl = Object.values(s.kluby).find((k) => k.poziom === 6 && !k.rezerwaDla && !k.pozaPiramida)!; rozpocznijKariere(s, kl.id);
  const zdjete = new Set<number>();
  const zdejmij = () => { const sz = s.uefa; if ((!bez && kotwica === KOTWICA_PL) || !sz || zdjete.has(sz.rok)) return; zdjete.add(sz.rok);
    const d = sz.kalibracjaPL ?? 0, d2 = bez ? 0 : Math.round((d + KOTWICA_PL - kotwica) * 10) / 10;
    for (const u of Object.values(sz.uczestnicy)) if (u.kraj === "POL") u.sila = Math.round((u.sila + d - d2) * 10) / 10;
    if (bez) delete sz.kalibracjaPL; else sz.kalibracjaPL = d2; };
  const wiersze: { rok: number; kluby: string; pkt: number; lp: number; poz: number; delta: string; ok: boolean }[] = [];
  const t0 = Date.now();
  for (let sez = 0; sez < N; sez++) {
    for (let d = 0; d < 700 && !s.koniecSezonu; d++) { if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (w) przejmijKlub(s, w); else break; } dalejDzien(s); zdejmij(); }
    const sz = s.uefa; if (!sz) { console.log(`sezon ${s.sezon}: brak sezonu UEFA`); nowySezon(s); continue; }
    const rok = sz.rok; const silyPL = Object.values(sz.uczestnicy).filter((u) => u.kraj === "POL").map((u) => u.sila);
    nowySezon(s); zdejmij();
    const h = s.uefaHist; const p = h?.polska?.[rok];
    if (!p) { console.log(`sezon ${rok}: brak h.polska`); continue; }
    const poz = W.rankingDlaSezonu(h, rok + 2).kolejnosc.indexOf("POL") + 1;
    const keyPL = (nazwa: string) => Object.keys(sz.uczestnicy).find((k) => sz.uczestnicy[k].nazwa === nazwa && sz.uczestnicy[k].kraj === "POL");
    const wLP = (k?: string) => !!k && ROZG.some((r) => sz.rozg[r].wejscia.LP?.includes(k));
    const lp = p.druzyny.filter((d) => wLP(keyPL(d.nazwa))).length;
    const kluby = p.druzyny.map((d) => `${d.nazwa} (${d.r} ${d.e} → ${d.doszedl}${wLP(keyPL(d.nazwa)) ? ", LP" : ""})`).join("; ");
    const delta = `δ ${sz.kalibracjaPL ?? 0}, siła PL ${silyPL.map((x) => Math.round(x)).join("/")}`;
    wiersze.push({ rok, kluby, pkt: p.wsp, lp, poz, delta, ok: p.wsp >= 3 && p.wsp <= 19 });
    console.error(`  … ${rok}/${String(rok + 1).slice(2)} gotowy (${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  console.log(`\nWspółczynnik UEFA Polski — ${N} sezonów, ziarno ${ziarno}, ścieżka ${sc.id}${bez ? ", BEZ kalibracji" : `, kotwica ${kotwica}`}`);
  console.log("sezon   | polskie kluby i faza | pkt sezonu | pozycja PL | ✓/✗");
  for (const w of wiersze) console.log(`${w.rok}/${String(w.rok + 1).slice(2)} | ${w.kluby} [LP: ${w.lp}; ${w.delta}] | ${w.pkt.toFixed(3)} | ${w.poz}. | ${w.ok ? "✓" : "✗"}`);
  const n = Math.max(1, wiersze.length);
  const sr = wiersze.reduce((a, w) => a + w.pkt, 0) / n, srLP = wiersze.reduce((a, w) => a + w.lp, 0) / n;
  const bledy: string[] = [];
  if (wiersze.length < N) bledy.push(`tylko ${wiersze.length}/${N} sezonów z wynikiem`);
  if (sr < 6 || sr > 14) bledy.push(`średnia pkt ${sr.toFixed(2)} poza 6–14`);
  for (const w of wiersze) if (!w.ok) bledy.push(`${w.rok}/${String(w.rok + 1).slice(2)}: ${w.pkt} pkt poza 3–19`);
  if (srLP < 1 || srLP > 4) bledy.push(`średnio ${srLP.toFixed(1)} drużyn w fazie ligowej poza 1–4`);
  console.log(`\nŚrednio: ${sr.toFixed(2)} pkt/sezon (realnie 9,35), ${srLP.toFixed(1)} drużyn w fazie ligowej; pozycje PL: ${wiersze.map((w) => w.poz).join(", ")}`);
  console.log(bledy.length ? `✗ ${bledy.join("; ")}` : "✓ współczynnik Polski w realnym paśmie");
  process.exit(bledy.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
