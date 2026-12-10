// Test łatki 1.6.3 (zgłoszenia gracza do 1.6.2 i punkty 5–8 sprzętu):
//  (0) rękawice: 100% rękawic ma znak marki (bramkarskie — marka prywatna, zimowe — producent strojów klubu); napis na rzepie
//      tylko u bramkarzy, wyłącznie imię ALBO nazwisko (wielkie litery), ~20% bez napisu (częściej w niższych ligach), stały z DNA;
//      rękawice bramkarskie kolorowe (nie domyślna czerń przy kolorowym stroju) z lateksem wnętrza i paskiem w innym kolorze.
//  (6) rękawice bramkarskie: ≥ 50 marek, ≥ 30 wyłącznie rękawicowych (spoza marek butów i producentów strojów), nazwy dalekie od
//      prawdziwych; bramkarz z umową „jedna marka” ma korki i rękawice tej samej marki (100%), oba warianty umów na górze i na dole,
//      marka rękawic niezależna od producenta strojów klubu, pary unikalne; rękawiczki zimowe — warianty w linii producenta.
//   npx tsx scripts/lowca-bledow/test_lataka163.ts
import { ubiorZawodnika, napisRzepu, type StrojUbioru } from "../../src/engine/generatorUbioru";
import { MARKI, MARKI_REKAWIC, PRAWDZIWE_MARKI, rekawiceBramkarskie, rekawiceDruzyny, butyZawodnika } from "../../src/engine/generatorKorkow";
import { PRODUCENCI } from "../../src/engine/sezon";

let bledy = 0;
const ok = (w: boolean, opis: string) => { console.log(`${w ? "✓" : "✗"} ${opis}`); if (!w) bledy++; };
const ST: StrojUbioru[] = [
  { koszulka: "#b9a3e3", dodatek: "#ffffff", spodenki: "#b9a3e3", getry: "#b9a3e3" }, { koszulka: "#111111", dodatek: "#ff7a00", spodenki: "#111111", getry: "#111111" },
  { koszulka: "#00a651", dodatek: "#111111", spodenki: "#111111", getry: "#00a651" }, { koszulka: "#ffffff", dodatek: "#c8102e", spodenki: "#ffffff", getry: "#ffffff", producent: "Kadar" },
];
const IM = ["Łukasz", "Bartłomiej", "Kacper", "Ørjan", "José", "Mateusz"], NZ = ["Żółkiewski", "Nowak", "Grabara", "Søndergaard", "Muñoz", "Ćwik"];
// (0) rękawice
{
  let rek = 0, bezMarki = 0, br = 0, napisy = 0, zle = 0, czarne = 0, bezLateksu = 0, prodZgodny = 0, prodN = 0; const brakPoz = [0, 0], nPoz = [0, 0];
  for (let i = 0; i < 12000; i++) {
    const os = { id: `r${i}`, dna: i * 7919, imie: IM[i % 6], nazwisko: NZ[(i >> 3) % 6] }, st = ST[i % 4], poz = 1 + (i % 9);
    for (const rola of ["bramkarz", "pole"] as const) {
      const u = ubiorZawodnika(os, { temp: -8 + (i % 12), poziom: poz }, st, rola); const r = u.rekawiczki; if (!r) continue;
      rek++; if (!r.marka) bezMarki++;
      if (!r.bramkarskie) { if (r.napis) zle++; if (st.producent) { prodN++; if (r.marka === st.producent) prodZgodny++; } continue; }
      br++; if (!r.dlon || r.dlon === r.kolor) bezLateksu++; if (r.kolor === "#111111" && st.koszulka !== "#111111") czarne++;
      const g = poz <= 1 ? 0 : poz >= 5 ? 1 : -1; if (g >= 0) { nPoz[g]++; if (!r.napis) brakPoz[g]++; }
      if (r.napis) { napisy++; if (r.napis !== os.imie.toLocaleUpperCase("pl") && r.napis !== os.nazwisko.toLocaleUpperCase("pl")) zle++; }
      if (napisRzepu(os, poz) !== (r.napis ?? null)) zle++;
    }
  }
  const bez = 1 - napisy / br;
  ok(rek > 10000 && bezMarki === 0, `rękawice ze znakiem marki: ${rek - bezMarki}/${rek} (100%)`);
  ok(prodN > 0 && prodZgodny === prodN, `rękawiczki zimowe w marce producenta stroju: ${prodZgodny}/${prodN}`);
  ok(zle === 0 && bez > 0.12 && bez < 0.3, `napisy na rzepie: tylko imię/nazwisko, deterministyczne (błędów ${zle}); bez napisu ${(bez * 100).toFixed(0)}% bramkarzy`);
  ok(brakPoz[1] / nPoz[1] > brakPoz[0] / nPoz[0], `bez napisu: Ekstraklasa ${(brakPoz[0] / nPoz[0] * 100).toFixed(0)}%, IV liga i niżej ${(brakPoz[1] / nPoz[1] * 100).toFixed(0)}%`);
  ok(bezLateksu === 0 && czarne / br < 0.2, `rękawice bramkarskie: lateks wnętrza inny niż wierzch (bez ${bezLateksu}), czarne przy kolorowym stroju ${(czarne / br * 100).toFixed(0)}%`);
}
// (6) rękawice bramkarskie i umowy
{
  const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/[^a-z]/g, "");
  const nB = new Set(MARKI.map((m) => norm(m.nazwa))), nP = new Set(PRODUCENCI.map(norm));
  const spec = MARKI_REKAWIC.filter((m) => m.specjalista && !nB.has(norm(m.nazwa)) && !nP.has(norm(m.nazwa)));
  const blisko = MARKI_REKAWIC.filter((m) => PRAWDZIWE_MARKI.some((p) => norm(p) === norm(m.nazwa) || (norm(p).length >= 4 && norm(m.nazwa).includes(norm(p)))));
  ok(MARKI_REKAWIC.length >= 50 && spec.length >= 30 && new Set(MARKI_REKAWIC.map((m) => m.id)).size === MARKI_REKAWIC.length && !blisko.length,
    `marki rękawic: ${MARKI_REKAWIC.length} (wyłącznie rękawicowych ${spec.length}, polskich ${MARKI_REKAWIC.filter((m) => m.pochodzenie === "PL").length})${blisko.length ? " — za blisko prawdziwych: " + blisko.map((m) => m.nazwa).join(", ") : ""}`);
  const st = { gora: [0, 0], dol: [0, 0] }; let zgodne = 0, jedna = 0; const gkAll: any[] = [];
  for (let i = 0; i < 20000; i++) {
    const p = i % 2 ? 1 : 6, o = { id: `gk${i}`, dna: i * 2654435761 >>> 0, poziom: p, bramkarz: true, wiek: 20 + (i % 15), kraj: i % 3 ? "POL" : "ESP" };
    const r = rekawiceBramkarskie(o, { sezon: 2026 }); gkAll.push(o);
    const g = p <= 1 ? st.gora : st.dol; g[r.jednaMarka ? 0 : 1]++;
    if (r.jednaMarka) { jedna++; if (butyZawodnika(o, { sezon: 2026 }).marka.id === r.marka.id) zgodne++; }
  }
  const ug = st.gora[0] / (st.gora[0] + st.gora[1]), ud = st.dol[0] / (st.dol[0] + st.dol[1]);
  ok(jedna > 0 && zgodne === jedna, `umowa „jedna marka”: korki = rękawice u ${zgodne}/${jedna} bramkarzy`);
  ok(st.gora[0] && st.gora[1] && st.dol[0] && st.dol[1] && ug >= 0.45 && ug <= 0.65 && ud < ug, `oba warianty umów: Ekstraklasa jedna marka ${(ug * 100).toFixed(0)}%, niższe ligi ${(ud * 100).toFixed(0)}%`);
  // rejestr świata (jak rejestr butów): wariant podbijany przy powtórce
  const rej = rekawiceDruzyny(gkAll, { sezon: 2026 }), ods = new Set([...rej.values()].map((r) => r.odcisk)); let zgR = 0, jR = 0;
  for (const o of gkAll) { const r = rej.get(o.id)!; if (r.jednaMarka) { jR++; if (butyZawodnika(o, { sezon: 2026 }).marka.id === r.marka.id) zgR++; } }
  ok(ods.size === gkAll.length && zgR === jR, `unikalne pary rękawic bramkarskich (rejestr świata): ${ods.size}/${gkAll.length}, umowa po wariancie ${zgR}/${jR}`);
  // niezależność od producenta strojów klubu
  let rozne = 0; for (let i = 0; i < 2000; i++) { const os = { id: `np${i}`, dna: i * 31 }; const a = ubiorZawodnika(os, { temp: 5, poziom: 1 }, { ...ST[0], producent: "Strefa" }, "bramkarz").rekawiczki?.marka, b = ubiorZawodnika(os, { temp: 5, poziom: 1 }, { ...ST[0], producent: "Kadar" }, "bramkarz").rekawiczki?.marka; if (a !== b) rozne++; }
  ok(rozne === 0, `marka rękawic bramkarza niezależna od producenta strojów klubu (różnic ${rozne})`);
  // zimowe: warianty w linii producenta — duplikaty w 25-osobowej kadrze
  let dupl = 0, kadry = 0; for (let k = 0; k < 400; k++) { const s2 = new Set<string>(); let m = 0; for (let j = 0; j < 25; j++) { const r = ubiorZawodnika({ id: `k${k}z${j}`, dna: (k * 977 + j) * 2246822519 >>> 0 }, { temp: -5, poziom: 3 }, { ...ST[3] }, "pole").rekawiczki; if (!r) continue; m++; s2.add(r.odcisk ?? ""); } dupl += m - s2.size; kadry++; }
  ok(dupl / kadry < 0.6, `rękawiczki zimowe: średnio ${(dupl / kadry).toFixed(2)} powtórzonej pary na kadrę (warianty w linii producenta)`);
}
// (7) opaska/taśma podtrzymująca ochraniacz: nad kostką 100% (opaska ~65% / taśma ~35%), pod kolanem nawyk (opaska 55–65%,
//     taśma 15–20%), kolor = getr w tym miejscu (100%)
{
  let n = 0, zlyKolor = 0, brakK = 0; const c = { ko: 0, kt: 0, no: 0, nt: 0 };
  for (let i = 0; i < 20000; i++) {
    const st = { ...ST[i % ST.length], ...(i % 5 === 0 ? { getryDol: "#123456" } : {}) };
    const ub = ubiorZawodnika({ id: `op${i}`, dna: i * 2246822519 >>> 0 }, { temp: 4 + (i % 25), poziom: 1 + (i % 9) }, st, i % 11 ? "pole" : "bramkarz");
    const op = ub.nogi?.opaski; if (!op) continue; n++;
    if (!op.kostka) { brakK++; continue; }
    if (op.kostka.kolor.toLowerCase() !== (st.getryDol ?? st.getry).toLowerCase() || (op.kolano && op.kolano.kolor.toLowerCase() !== st.getry.toLowerCase())) zlyKolor++;
    op.kostka.rodzaj === "opaska" ? c.ko++ : c.kt++;
    if (op.kolano) op.kolano.rodzaj === "opaska" ? c.no++ : c.nt++;
  }
  const P = (x: number) => x / n;
  ok(n > 19000 && brakK === 0 && zlyKolor === 0, `opaska/taśma nad kostką: ${n - brakK}/${n}, kolor ≠ getr: ${zlyKolor}`);
  ok(c.ko && c.kt && P(c.ko) >= 0.58 && P(c.ko) <= 0.72, `nad kostką: opaska ${(P(c.ko) * 100).toFixed(0)}%, taśma ${(P(c.kt) * 100).toFixed(0)}%`);
  ok(P(c.no) >= 0.55 && P(c.no) <= 0.65 && P(c.nt) >= 0.15 && P(c.nt) <= 0.2, `pod kolanem: opaska ${(P(c.no) * 100).toFixed(0)}%, taśma ${(P(c.nt) * 100).toFixed(0)}%, nic ${(100 - P(c.no + c.nt) * 100).toFixed(0)}%`);
}
console.log(bledy ? `✗ łatka 1.6.3: błędów ${bledy}` : "✓ łatka 1.6.3: wszystko w porządku");
process.exit(bledy ? 1 : 0);
