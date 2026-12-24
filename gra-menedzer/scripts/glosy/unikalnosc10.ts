// Sesja 7: audyt unikalności głosu — każda mówiąca osoba świata (zawodnicy, trenerzy, sztaby, prezesi, dziennikarze, sędziowie,
// spikerzy, ludzie świata…) po 10 sezonach w obu trybach, nowe osoby włącznie. Głos liczony tak jak w grze: profilGlosu(rola, { dna }).
//  — 0 identycznych wektorów głosu u różnych DNA (twardy warunek)
//  — pary bliżej niż 1 JND: raport surowego generatora i po rozsunGlos (rejestr sesji, jak w grze)
//  — ta sama osoba pod różnymi kluczami (id / „Imię Nazwisko”) = ten sam głos
//   npx tsx scripts/glosy/unikalnosc10.ts [--sezony 10]
import { symuluj, type Tryb } from "../latka167/symulacja";
import { zbierz } from "../../src/engine/osobyGenerowane/indeks";
import { profilGlosu, rozsunGlos, odlegloscGlosow, type ProfilGlosu, type RolaGlosu } from "../../src/ui/glosy/generator";
const SEZ = Number(process.argv[process.argv.indexOf("--sezony") + 1]) || 10;
const rolaZ = (g: string): RolaGlosu => /sedzi/i.test(g) ? "sedzia" : /koment/i.test(g) ? "komentator" : /spiker/i.test(g) ? "spiker" : /dzienn|media/i.test(g) ? "dziennikarz"
  : /prezes|zarzad|dzialacz/i.test(g) ? "prezes" : /trener/i.test(g) ? "trener" : /sztab|personel|lekarz|fizjo/i.test(g) ? "sztab" : /kibic/i.test(g) ? "kibic" : "zawodnik";
const wektor = (p: ProfilGlosu) => [p.model, p.f0, p.formant, p.tempo, p.intonacja, p.chrypka, p.oddech, p.nosowosc, p.cialo, p.jasnosc, p.obecnosc, p.rytm, p.ekspresja, p.drzenie, p.akcent].map((x) => typeof x === "number" ? x.toFixed(6) : String(x)).join("|");
(async () => {
  let zle = 0;
  for (const tryb of ["menedzer", "zawodnik"] as Tryb[]) {
    const p = await symuluj(tryb, { sezony: SEZ, ziarno: 1919 });
    const os = new Map<number, { rola: RolaGlosu; kto: string; plec?: "M" | "K"; wiek?: number }>();
    const role: Record<string, number> = {};
    for (const w of zbierz(p.s as unknown as Record<string, unknown>, null)) {
      const o = w.o as { imie: string; nazwisko: string; dna?: number; plec?: "M" | "K"; wiek?: number };
      if (typeof o.dna !== "number" || os.has(o.dna >>> 0)) continue;
      const rola = rolaZ(w.gdzie); role[rola] = (role[rola] ?? 0) + 1;
      os.set(o.dna >>> 0, { rola, kto: `${o.imie} ${o.nazwisko}`, plec: o.plec ?? w.plec, wiek: o.wiek });
    }
    const surowe: ProfilGlosu[] = [], wek = new Map<string, number>();
    let ident = 0;
    for (const [dna, x] of os) {
      const g = profilGlosu(x.rola, { kto: x.kto, dna, plec: x.plec, wiek: x.wiek }); surowe.push(g);
      const k = wektor(g); if (wek.has(k) && wek.get(k) !== dna) ident++; else wek.set(k, dna);
    }
    // ta sama osoba wołana różnymi kluczami (jak Rozmowa / Wywiad3D / PrzedMeczem) — po rozsunGlos ma być jeden głos
    let rozjazd = 0; const probka = surowe.slice(0, 300);
    for (const g of probka) { const a = rozsunGlos(profilGlosu(g.rola, { kto: "id-" + g.dna, dna: g.dna })), b = rozsunGlos(profilGlosu(g.rola, { kto: g.klucz, dna: g.dna })); if (wektor(a) !== wektor(b)) rozjazd++; }
    // pary < 1 JND w obrębie roli (próbka do 4000 osób, jak pojemność rejestru gry)
    const pr = surowe.slice(0, 4000); let blisko = 0, par = 0, minD = Infinity;
    for (let i = 0; i < pr.length; i++) for (let j = i + 1; j < pr.length; j++) { par++; const d = odlegloscGlosow(pr[i], pr[j]); if (d < 1) blisko++; if (d < minD) minD = d; }
    const rz = pr.slice(0, 1600).map((g) => rozsunGlos(g)); let bliskoR = 0; // rejestr gry mieści 4000 głosów sesji (oba tryby w jednym procesie: 2 × (300 + 1600))
    for (let i = 0; i < rz.length; i++) for (let j = i + 1; j < rz.length; j++) if (rz[i].dna !== rz[j].dna && odlegloscGlosow(rz[i], rz[j]) < 1) bliskoR++;
    console.log(`${tryb}: ${SEZ} sezonów, ${os.size} osób z DNA (${Object.entries(role).map(([k, v]) => `${k} ${v}`).join(", ")})`);
    console.log(`  identyczne wektory głosu: ${ident} | ta sama osoba pod 2 kluczami → inny głos: ${rozjazd}/${probka.length}`);
    console.log(`  pary < 1 JND (${pr.length} osób, ${par} par): surowo ${blisko} (${(100 * blisko / par).toFixed(4)}%), min ${minD.toFixed(2)} JND; po rozsunGlos (${rz.length} osób) ${bliskoR}`);
    zle += ident + rozjazd + bliskoR;
  }
  console.log(zle ? "BŁĄD" : "OK — każdy głos unikalny"); if (zle) process.exitCode = 1;
})();
