// 2.1.20 (sesja 3, KONTROLA 154): finanse sekcji hali i plaży w klubach AI przez 10 sezonów (2026–2035) — stabilność planu budżetu
// (budzet.ts: fundusz zawodników = przychody − koszty − MARGINES; amatorzy III ligi ZPN i plaży — gmina i składki).
// Dla każdej z 6 lig i każdego sezonu: średnie przychody i saldo drużyn, odsetek drużyn z deficytem > 1000 zł, dryf przychodów
// (zmiana średnich przychodów 10. sezonu wobec 1. oraz największy skok sezon do sezonu). Świat 11 × 11 nie jest grany — liczone są ligi kolejnych lat.
// Uruchomienie: npx tsx scripts/futsalPlaza3d/finanse10.ts. Kod wyjścia 1 przy deficytach > 10% (w lidze, łącznie 10 sezonów) albo dryfie > 20%.
import { ustawZiarno } from "../testy-gry/srodowisko";
(async () => { const { nowaGra } = await import("../../src/engine/swiat"); const FP = await import("../../src/engine/futsalPlaza");
  ustawZiarno(2026); const s: any = nowaGra("Fin"); delete s.futsalPlaza;
  const LIGI: [string, string | undefined][] = [["fEkstra", undefined], ["fI", "mazowieckie"], ["fI", "śląskie"], ["fII", "mazowieckie"], ["fII", "śląskie"], ["fZPN", "mazowieckie"], ["fZPN", "śląskie"], ["pEkstra", undefined], ["pI", undefined]];
  // zwrot za mecz jak w kontroli 3 sezonów (tester parytetu): FE 150 zł, pozostałe 60 zł
  const SEZONY = Array.from({ length: 10 }, (_, i) => 2026 + i); const sr = (x: number[]) => x.reduce((a, b) => a + b, 0) / Math.max(1, x.length);
  const zl = (x: number) => Math.round(x).toLocaleString("pl-PL").replace(/\u00a0/g, " ");
  let blad = false; const wiersze: string[] = [];
  for (const [kod, woj] of LIGI) { const prz: number[] = [], sal: number[] = []; let def = 0, n = 0, gmina = 0;
    for (const sez of SEZONY) { const L = FP.ligaFP(s, kod, kod.startsWith("p") ? sez + 1 : sez, woj); // plaża: rok kalendarzowy lata
      L.wyniki = L.terminarz.map((k: any, ki: number) => k.map(([a, b]: [number, number]) => FP.symulujMecz(s, L, ki, a, b)));
      const p: number[] = [], sl: number[] = [];
      for (const d of L.druzyny) { const b = FP.budzetDruzyny(s, L, d.nazwa, kod === "fEkstra" ? 150 : 60);
        const pk = b.przychody.reduce((a: number, x: any) => a + x.kwota, 0); const g = b.przychody.find((x: any) => x.tytul.startsWith("gmina"))?.kwota ?? 0;
        p.push(pk - g); gmina += g; sl.push(b.saldo); n++; if (b.saldo < -1000) def++; }
      prz.push(sr(p)); sal.push(sr(sl)); }
    // dryf: trend liniowy (MNK) średnich przychodów własnych przez 10 sezonów — wartość trendu w 10. sezonie wobec 1. (bez dopłaty gminy,
    // która z definicji domyka koszty amatorów). Surowe 10./1. i maks. skok sezon do sezonu — informacyjnie: w lidze 8 drużyn z 0–1 sponsorem
    // (szczebel 7) sam los umów daje skoki rzędu ±50%, co nie jest dryfem kwot.
    const xs = SEZONY.map((_, i) => i), mx = sr(xs), my = sr(prz); const a = xs.reduce((q, x, i) => q + (x - mx) * (prz[i] - my), 0) / xs.reduce((q, x) => q + (x - mx) ** 2, 0);
    const dryf = (my + a * (9 - mx)) / (my + a * (0 - mx)) - 1; const surowy = prz[9] / prz[0] - 1; const skok = Math.max(...prz.slice(1).map((x, i) => Math.abs(x / prz[i] - 1))); const defP = def / n;
    const zle = defP > 0.1 || Math.abs(dryf) > 0.2; blad ||= zle;
    wiersze.push(`${(kod + (woj ? " " + woj.slice(0, 4) : "")).padEnd(13)} | ${zl(prz[0]).padStart(10)} | ${zl(prz[9]).padStart(10)} | ${((surowy >= 0 ? "+" : "") + (surowy * 100).toFixed(1) + "%").padStart(7)} | ${((dryf >= 0 ? "+" : "") + (dryf * 100).toFixed(1) + "%").padStart(12)} | ${(skok * 100).toFixed(1).padStart(5)}% | ${zl(sr(sal)).padStart(9)} | ${(defP * 100).toFixed(1).padStart(5)}% | ${zl(gmina / n).padStart(8)}${zle ? "  ← POZA NORMĄ" : ""}`); }
  console.log("liga          | przych. 1. | przych.10. | 10./1.  | dryf (trend) | maks. skok | saldo śr. | deficyt | gmina śr.");
  console.log(wiersze.join("\n"));
  console.log(blad ? "BŁĄD — finanse sekcji poza normą (deficyt > 10% albo dryf > 20%)" : "OK — finanse sekcji hali i plaży stabilne przez 10 sezonów");
  if (blad) process.exitCode = 1; })();
