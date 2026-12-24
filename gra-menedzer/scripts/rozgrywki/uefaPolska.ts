// [rozgrywki] Tester współczynnika UEFA Polski na N sezonów (domyślnie 10): kariera menedżera „Dalej” (klub 6. poziomu — gracz nie gra
// w pucharach, więc wszystkie polskie kluby gra model), przełom sezonu (nowySezon). Dla każdego sezonu UEFA: polskie kluby i faza
// (start → gdzie doszły), punkty sezonu Polski (współczynnik sezonowy = suma punktów / liczba klubów), pozycja Polski w rankingu
// federacji po sezonie, δ kalibracji siły (gra.kalibracjaPL, MODEL — zrodla KALIBRACJA_PL).
// Pasmo realne (API UEFA comp.uefa.com/v2/coefficients, 2021/22–2025/26): 4,625 / 7,75 / 6,875 / 11,75 / 15,75; 1–4 drużyny w fazie ligowej.
// Kod wyjścia 1, gdy: średnia punktów sezonu poza 6–14, którykolwiek sezon poza 2–19 (UEFA: Polska 2018/19 — 2,25, 2017/18 — 2,875; 2025/26 — 15,75) albo średnio poza 1–4 drużyn w fazie ligowej.
//   npx tsx scripts/rozgrywki/uefaPolska.ts [--sezony 10] [--ziarno 2026] [--sciezka krakow-i] [--bez-kalibracji] [--kotwica 70.5]
// --bez-kalibracji: zdejmuje δ z każdego nowego sezonu UEFA (jak stary zapis) — pomiar porównawczy;
// Parytet gracz = AI (po N sezonach, w świeżym sezonie UEFA): najsilniejszy polski uczestnik przeciw 6 rywalom zagranicznym
// (od najsłabszego do najsilniejszego), u siebie i na wyjeździe. AI — dokładny rozkład modelu symulacji (Poisson z lambdy dla siły
// po kalibracji); gracz — silnik meczu gry (zagrajMecz, jak grajGracza) z nakładką kalibracji na rywala (kalibracjaGosci).
// Miara: punkty współczynnika na mecz (zwycięstwo 2, remis 1), --parytet-n meczów na rywala i stronę (domyślnie 120, łącznie 1440;
// błąd standardowy ok. 0,02); ✗ (kod 1), gdy |gracz − AI| > 0,2 pkt/mecz (≈ ±2 pkt współczynnika na 10 meczów sezonu).
// Dla porównania ta sama seria bez nakładki (informacyjnie). --bez-parytetu pomija tę część.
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
    wiersze.push({ rok, kluby, pkt: p.wsp, lp, poz, delta, ok: p.wsp >= 2 && p.wsp <= 19 });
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
  for (const w of wiersze) if (!w.ok) bledy.push(`${w.rok}/${String(w.rok + 1).slice(2)}: ${w.pkt} pkt poza 2–19`);
  if (srLP < 1 || srLP > 4) bledy.push(`średnio ${srLP.toFixed(1)} drużyn w fazie ligowej poza 1–4`);
  console.log(`\nŚrednio: ${sr.toFixed(2)} pkt/sezon (realnie 9,35), ${srLP.toFixed(1)} drużyn w fazie ligowej; pozycje PL: ${wiersze.map((w) => w.poz).join(", ")}`);
  if (!process.argv.includes("--bez-parytetu")) {
    const P = await parytet(s, Number(arg("--parytet-n", "120")));
    if (P) bledy.push(P);
  }
  console.log(bledy.length ? `✗ ${bledy.join("; ")}` : "✓ współczynnik Polski w realnym paśmie, parytet gracz = AI");
  process.exit(bledy.length ? 1 : 0);
}
/** Parytet gracz = AI — zwraca opis błędu albo null. */
async function parytet(s: import("../../src/engine/types").StanGry, n: number): Promise<string | null> {
  const G = await import("../../src/engine/generatorPucharowEuropejskich/gra");
  const { lambdy } = await import("../../src/engine/generatorPucharowEuropejskich/symulacja");
  const { nalozKalibracjeRywala, zdejmijKalibracjeRywala } = await import("../../src/engine/generatorPucharowEuropejskich/kalibracjaGosci");
  const { zagrajMecz, autoSklad } = await import("../../src/engine/mecz");
  const { dalejDzien } = await import("../../src/engine/dzien");
  for (let d = 0; d < 60 && !(s.uefa && !s.uefa.gotowy && s.uefa.kalibracjaPL != null); d++) dalejDzien(s);
  const sz = s.uefa; if (!sz || sz.kalibracjaPL == null) return "parytet: brak sezonu UEFA z kalibracją";
  const ucz = Object.values(sz.uczestnicy);
  const pl = ucz.filter((u) => u.kraj === "POL" && u.idGry && s.kluby[u.idGry]).sort((a, b) => b.sila - a.sila)[0];
  if (!pl) return "parytet: brak polskiego uczestnika";
  const P = pl.idGry!; const silaAI = G.silaPLwUefa(sz, G.silaUefa(s, sz, P));
  const obce = ucz.filter((u) => u.kraj !== "POL").sort((a, b) => a.sila - b.sila);
  const rywale = [0.02, 0.2, 0.4, 0.6, 0.8, 0.98].map((q) => obce[Math.floor(q * (obce.length - 1))]);
  const pkt = (a: number, b: number) => (a > b ? 2 : a === b ? 1 : 0);
  const pois = (l: number) => { const p: number[] = []; let x = Math.exp(-l); for (let k = 0; k <= 15; k++) { p.push(x); x *= l / (k + 1); } return p; };
  const model = (sd: number, sg: number) => { const [ld, lg] = lambdy(sd, sg, false); const a = pois(ld), b = pois(lg); let w = 0, r = 0;
    for (let i = 0; i <= 15; i++) for (let j = 0; j <= 15; j++) { if (i > j) w += a[i] * b[j]; else if (i === j) r += a[i] * b[j]; } return [2 * w + r, 2 * (1 - w - r) + r]; }; // [gospodarz, gość]
  const graj = (rywId: string, uSiebie: boolean, nakl: boolean): number => {
    if (nakl) nalozKalibracjeRywala(s, sz, rywId);
    const ids = [...s.kluby[P].zawodnicy, ...s.kluby[rywId].zawodnicy]; const kopia = new Map(ids.map((id) => [id, structuredClone(s.zawodnicy[id])]));
    const kasa = [s.kluby[P].kasa, s.kluby[rywId].kasa], wiad = s.wiadomosci.length, nied = { ...s.niedostepni };
    let suma = 0;
    for (let i = 0; i < n; i++) {
      const dP = { klubId: P, sklad: autoSklad(s, P, "4-3-3", undefined, "uefa"), formacja: "4-3-3", nastawienie: "zrownowazone" as const };
      const dR = { klubId: rywId, sklad: autoSklad(s, rywId, "4-3-3"), formacja: "4-3-3", nastawienie: "zrownowazone" as const };
      const w = zagrajMecz(s, uSiebie ? dP : dR, uSiebie ? dR : dP, true, { puchar: "polski", rozgrywki: "Liga Konferencji UEFA — faza ligowa" });
      suma += uSiebie ? pkt(w.gd, w.gg) : pkt(w.gg, w.gd);
      for (const [id, z] of kopia) s.zawodnicy[id] = structuredClone(z); // bez zmęczenia, urazów i kartek z serii
      s.kluby[P].kasa = kasa[0]; s.kluby[rywId].kasa = kasa[1]; s.wiadomosci.length = Math.min(s.wiadomosci.length, wiad); s.niedostepni = { ...nied };
    }
    if (nakl) zdejmijKalibracjeRywala(s);
    return suma / n;
  };
  console.log(`\nParytet gracz = AI — ${pl.nazwa} (siła kadry ${G.silaUefa(s, sz, P).toFixed(1)}, w UEFA ${silaAI.toFixed(1)}, δ ${sz.kalibracjaPL}), ${n} meczów na rywala i stronę; pkt współczynnika/mecz (2/1/0)`);
  console.log("rywal (siła) | AI dom/wyj | gracz dom/wyj | gracz bez nakładki dom/wyj");
  let sAI = 0, sG = 0, sB = 0, m = 0;
  for (const u of rywale) {
    const rid = G.klubGoscia(s, sz, u.k);
    const [aiD] = model(silaAI, u.sila), [, aiW] = model(u.sila, silaAI);
    const gD = graj(rid, true, true), gW = graj(rid, false, true), bD = graj(rid, true, false), bW = graj(rid, false, false);
    sAI += aiD + aiW; sG += gD + gW; sB += bD + bW; m += 2;
    console.log(`${u.nazwa} (${u.sila}) | ${aiD.toFixed(2)}/${aiW.toFixed(2)} | ${gD.toFixed(2)}/${gW.toFixed(2)} | ${bD.toFixed(2)}/${bW.toFixed(2)}`);
  }
  const roz = (sG - sAI) / m;
  console.log(`Średnio: AI ${(sAI / m).toFixed(3)}, gracz ${(sG / m).toFixed(3)} (różnica ${roz >= 0 ? "+" : ""}${roz.toFixed(3)}, próg ±0,2) ${Math.abs(roz) <= 0.2 ? "✓" : "✗"}; bez nakładki ${(sB / m).toFixed(3)} (${((sB - sAI) / m).toFixed(3)})`);
  return Math.abs(roz) <= 0.2 ? null : `parytet gracz = AI: różnica ${roz.toFixed(3)} pkt/mecz poza ±0,2`;
}
main().catch((e) => { console.error(e); process.exit(1); });
