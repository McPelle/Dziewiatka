// 2.1.21: skala ekonomii GT 2025/26 (generatorFinansow/stawki.skalaGT) — szybki test przejścia starego zapisu.
// Nowa gra ma flagę od startu; „stary zapis” = ta sama gra bez flagi (pensje i kasa w starej skali). Sprawdza:
//  • bez flagi plan budżetu Ekstraklasy/I ligi jest w starej skali, a pensjaDla nie skaluje;
//  • migrujSkaleGT: pensje × mnożnik pensji szczebla, kasa × mnożnik kosztów, II liga i niżej bez zmian, flaga ustawiona;
//  • druga migracja nic nie zmienia (idempotentna).
//   npx tsx scripts/ekonomia-rownowaga/skalaGT.ts
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
async function main() {
  const { nowaGra, pensjaDla } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { budzetKlubu, odswiezBudzety, migrujSkaleGT } = await import("../../src/engine/generatorFinansow");
  const { SKALA_GT_PENSJE, SKALA_GT_KOSZTY } = await import("../../src/engine/generatorFinansow/stawki");
  ustawZiarno(2026);
  const s = nowaGra("SkalaGT", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const bledy: string[] = []; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy.push(t); };
  const sr = (p: number) => { const L = s.ligi[p - 1].kluby.map((id) => s.kluby[id]); return L.reduce((a, k) => a + budzetKlubu(s, k).przychodyRazem, 0) / L.length; };
  const nowe = [1, 2, 3].map(sr);
  ok(s.skalaGT === 1, `nowa gra: flaga skali GT od startu (przychody planu: ${nowe.map((x) => (x / 1e6).toFixed(1)).join(" / ")} mln zł)`);
  for (const p of [1, 2]) { // mediana pensji miesięcznej szczebla (kolejki sezonu / 12) — informacyjnie
    const kol = s.ligi[p - 1].terminarz.length;
    const pz = s.ligi[p - 1].kluby.flatMap((id) => s.kluby[id].zawodnicy.map((z) => s.zawodnicy[z]?.pensja ?? 0)).filter((x) => x > 0).sort((a, b) => a - b);
    console.log(`  szczebel ${p}: mediana pensji ${Math.round(pz[Math.floor(pz.length / 2)] * kol / 12 / 1000)} tys. zł/mies., średnia ${Math.round(pz.reduce((a, b) => a + b, 0) / pz.length * kol / 12 / 1000)} tys. zł/mies.`);
  }
  // „stary zapis”: ta sama gra w starej skali
  const fP = (p: number) => SKALA_GT_PENSJE[p - 1] ?? 1, fK = (p: number) => SKALA_GT_KOSZTY[p - 1] ?? 1;
  delete s.skalaGT; odswiezBudzety(s);
  for (const k of Object.values(s.kluby)) { k.kasa = Math.round(k.kasa / fK(k.poziom)); for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; if (z) z.pensja = Math.round(z.pensja / fP(k.poziom) / 10) * 10; } }
  const stare = [1, 2, 3].map(sr);
  ok(stare[0] < nowe[0] * 0.8 && stare[1] < nowe[1] * 0.8 && Math.abs(stare[2] / nowe[2] - 1) < 0.02, `stary zapis: plan w starej skali (${stare.map((x) => (x / 1e6).toFixed(1)).join(" / ")} mln zł), II liga bez zmian`);
  ok(pensjaDla(70, 1, s) === pensjaDla(70, 1, undefined) && pensjaDla(70, 1, { skalaGT: 1 }) > pensjaDla(70, 1, s) * 2, "pensjaDla: stary zapis bez skali, nowa gra ze skalą");
  const przed = Object.fromEntries(Object.values(s.kluby).map((k) => [k.id, { kasa: k.kasa, pl: k.zawodnicy.reduce((a, id) => a + (s.zawodnicy[id]?.pensja ?? 0), 0) }]));
  ok(migrujSkaleGT(s) && s.skalaGT === 1, "migrujSkaleGT: przeliczono, flaga ustawiona");
  for (const p of [1, 2, 3]) {
    const L = s.ligi[p - 1].kluby.map((id) => s.kluby[id]).filter((k) => Math.abs(przed[k.id].kasa) > 1000 && przed[k.id].pl > 0);
    const rk = L.map((k) => k.kasa / przed[k.id].kasa), rp = L.map((k) => k.zawodnicy.reduce((a, id) => a + (s.zawodnicy[id]?.pensja ?? 0), 0) / przed[k.id].pl);
    ok(rk.every((x) => Math.abs(x - fK(p)) < 0.01) && rp.every((x) => Math.abs(x - fP(p)) < 0.02), `szczebel ${p}: kasa ×${fK(p)}, pensje ×${fP(p)} (${L.length} klubów)`);
  }
  const kasa = Object.values(s.kluby).map((k) => k.kasa);
  ok(!migrujSkaleGT(s) && Object.values(s.kluby).every((k, i) => k.kasa === kasa[i]), "druga migracja: bez zmian (idempotentna)");
  const po = [1, 2, 3].map(sr);
  ok(po.every((x, i) => Math.abs(x / nowe[i] - 1) < 0.05), `po migracji plan jak w nowej grze (${po.map((x) => (x / 1e6).toFixed(1)).join(" / ")} mln zł)`);
  console.log(bledy.length ? `BŁĘDY: ${bledy.length}` : "OK"); process.exit(bledy.length ? 1 : 0);
}
main();
