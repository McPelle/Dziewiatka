// Test łatki 1.6.3 (zgłoszenia gracza do 1.6.2 i punkty 5–8 sprzętu):
//  (0) rękawice: 100% rękawic ma znak marki (bramkarskie — marka prywatna, zimowe — producent strojów klubu); napis na rzepie
//      tylko u bramkarzy, wyłącznie imię ALBO nazwisko (wielkie litery), ~20% bez napisu (częściej w niższych ligach), stały z DNA;
//      rękawice bramkarskie kolorowe (nie domyślna czerń przy kolorowym stroju) z lateksem wnętrza i paskiem w innym kolorze.
//   npx tsx scripts/lowca-bledow/test_lataka163.ts
import { ubiorZawodnika, napisRzepu, type StrojUbioru } from "../../src/engine/generatorUbioru";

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
console.log(bledy ? `✗ łatka 1.6.3: błędów ${bledy}` : "✓ łatka 1.6.3: wszystko w porządku");
process.exit(bledy ? 1 : 0);
