// Laboratorium generatora pogody i boisk — „przed/po": dawna losowa pogoda wg numeru kolejki vs generator
// (klimat miejsca, data, ciągłość, boisko, decyzja sędziego). Bez stanu gry — czyste funkcje, szybko.
// Uruchom: npx tsx scripts/pogoda/lab.ts [sezony=10] [sekcje=seria,ciaglosc,mecze,prognoza]
import { lokalizacja } from "../../src/engine/generatorPogody/klimat";
import { przebieg, nrDaty, dataNr } from "../../src/engine/generatorPogody/przebieg";
import { warunkiMeczu, fmtNr } from "../../src/engine/generatorPogody/warunki";
import { prognozaNaDzien } from "../../src/engine/generatorPogody/prognoza";
import { nawierzchniaDomyslna } from "../../src/engine/generatorPogody/boisko";
import { opisDnia } from "../../src/engine/generatorPogody";
import { pogodaMeczu } from "../../src/engine/pogoda";
import { dateKolejki, kalendarzSzczebla } from "../../src/engine/kalendarz";

const SEZONY = Number(process.argv[2] ?? 10);
const SEKCJE = (process.argv[3] ?? "seria,ciaglosc,mecze,prognoza").split(",");
const Z = 777;
const MIES = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "—");

// Miejsca: stolice 16 województw + charakterystyczne (góry, wybrzeże, biegun zimna, Bieszczady, Sudety)
const MIEJSCA: [string, string][] = [
  ["Gdańsk", "pomorskie"], ["Szczecin", "zachodniopomorskie"], ["Bydgoszcz", "kujawsko-pomorskie"], ["Olsztyn", "warmińsko-mazurskie"],
  ["Białystok", "podlaskie"], ["Poznań", "wielkopolskie"], ["Zielona Góra", "lubuskie"], ["Warszawa", "mazowieckie"], ["Łódź", "łódzkie"],
  ["Wrocław", "dolnośląskie"], ["Opole", "opolskie"], ["Katowice", "śląskie"], ["Kraków", "małopolskie"], ["Kielce", "świętokrzyskie"],
  ["Lublin", "lubelskie"], ["Rzeszów", "podkarpackie"],
  ["Zakopane", "małopolskie"], ["Nowy Targ", "małopolskie"], ["Suwałki", "podlaskie"], ["Władysławowo", "pomorskie"], ["Ustrzyki Dolne", "podkarpackie"], ["Karpacz", "dolnośląskie"], ["Wisła", "śląskie"],
];

if (SEKCJE.includes("seria")) {
  console.log("\n=== 1. SERIA DNI (ciągłość: fronty, odwilże, śnieg narasta i topnieje) — 10.11–30.11.2026 ===");
  for (const [m, w] of [["Zakopane", "małopolskie"], ["Gdańsk", "pomorskie"], ["Suwałki", "podlaskie"], ["Wrocław", "dolnośląskie"]] as const) {
    const lok = lokalizacja(m, w);
    console.log(`\n— ${m} (${lok.h} m n.p.m., ${Math.round(lok.morze)} km od morza${lok.halny ? ", halny" : ""}${lok.kotlina ? ", kotlina" : ""})`);
    for (const d of przebieg(lok, Z, nrDaty(new Date(2026, 10, 10)), nrDaty(new Date(2026, 10, 30))))
      console.log(`  ${fmtNr(d.nr).padEnd(26)} ${opisDnia(d, "").slice(2).padEnd(64)} gleba ${Math.round(d.gleba * 100)}%${d.mrozGleby < -2 ? `, mróz w gruncie ${d.mrozGleby}` : ""}`);
  }
}

if (SEKCJE.includes("ciaglosc")) {
  console.log("\n=== 2. CIĄGŁOŚĆ I SPÓJNOŚĆ PRZESTRZENNA (10 lat) ===");
  const od = nrDaty(new Date(2010, 0, 1)), doN = nrDaty(new Date(2020, 0, 1));
  const krakow = przebieg(lokalizacja("Kraków", "małopolskie"), Z, od, doN);
  const wiel = przebieg(lokalizacja("Wieliczka", "małopolskie"), Z, od, doN);
  const tarnow = przebieg(lokalizacja("Tarnów", "małopolskie"), Z, od, doN);
  const gdansk = przebieg(lokalizacja("Gdańsk", "pomorskie"), Z, od, doN);
  const mok = (a: typeof krakow) => a.map((d) => d.opad >= 1);
  const K = mok(krakow);
  let pR = 0, pRR = 0, nR = 0; for (let i = 1; i < K.length; i++) { if (K[i]) pR++; if (K[i - 1]) { nR++; if (K[i]) pRR++; } }
  console.log(`Kraków: P(opad) = ${pct(pR, K.length - 1)}, P(opad | wczoraj padało) = ${pct(pRR, nR)}  ← serie deszczowe`);
  const an = krakow.map((d) => d.tSr); const sr = an.reduce((a, b) => a + b, 0) / an.length;
  // autokorelacja anomalii (po odjęciu średniej 31-dniowej)
  const anom = an.map((_, i) => an[i] - an.slice(Math.max(0, i - 15), i + 16).reduce((a, b) => a + b, 0) / (Math.min(an.length, i + 16) - Math.max(0, i - 15)));
  const ac = (lag: number) => { let s1 = 0, s2 = 0; for (let i = lag; i < anom.length; i++) { s1 += anom[i] * anom[i - lag]; s2 += anom[i] * anom[i]; } return (s1 / s2).toFixed(2); };
  console.log(`Kraków: autokorelacja anomalii temperatury: 1 dzień ${ac(1)}, 3 dni ${ac(3)}, 7 dni ${ac(7)} (średnia ${sr.toFixed(1)}°C)`);
  const zgod = (a: typeof krakow, b: typeof krakow) => pct(a.filter((d, i) => (d.opad >= 1) === (b[i].opad >= 1)).length, a.length);
  console.log(`Zgodność „pada / nie pada": Kraków–Wieliczka ${zgod(krakow, wiel)}, Kraków–Tarnów ${zgod(krakow, tarnow)}, Kraków–Gdańsk ${zgod(krakow, gdansk)}`);
  let maxSuche = 0, c = 0; for (const k of K) { c = k ? 0 : c + 1; maxSuche = Math.max(maxSuche, c); }
  let maxMokre = 0; c = 0; for (const k of K) { c = k ? c + 1 : 0; maxMokre = Math.max(maxMokre, c); }
  console.log(`Kraków: najdłuższa seria bez opadu ${maxSuche} dni, najdłuższa seria z opadem ${maxMokre} dni`);
  const detA = przebieg(lokalizacja("Kraków", "małopolskie"), Z, od, od + 30), detB = przebieg(lokalizacja("Kraków", "małopolskie"), Z, od + 10, od + 30);
  console.log(`Determinizm (ten sam dzień liczony z różnym oknem): ${detA.slice(10).every((d, i) => JSON.stringify(d) === JSON.stringify(detB[i])) ? "OK" : "RÓŻNICA"}`);
}

if (SEKCJE.includes("mecze")) {
  console.log(`\n=== 3. MECZE: PRZED (dawna losowa pogoda) vs PO (generator) — ${SEZONY} sezonów, ${MIEJSCA.length} miejsc, szczeble 1–9 ===`);
  type Lic = Record<string, number>;
  const kodyStare: Lic[] = Array.from({ length: 12 }, () => ({})), kodyNowe: Lic[] = Array.from({ length: 12 }, () => ({}));
  const meczeMies = Array(12).fill(0);
  const przelSz = Array(10).fill(0), meczeSz = Array(10).fill(0), sztSz = Array(10).fill(0), starePrzelSz = Array(10).fill(0);
  const przelMies = Array(12).fill(0); const powody: Lic = {}; const boiska: Lic = {}; const przerwy: Lic = {};
  const przelWoj: Lic = {}, meczeWoj: Lic = {}; const probki: string[] = [];
  let sumG = 0, sumGS = 0, n = 0, wiosna = 0;
  for (let sez = 2026; sez < 2026 + SEZONY; sez++) for (const [m, w] of MIEJSCA) for (let poz = 1; poz <= 9; poz++) {
    const kal = kalendarzSzczebla("", poz), lk = poz === 1 ? 34 : poz <= 3 ? 34 : poz <= 5 ? 30 : 26;
    const lok = lokalizacja(m, w), klubId = `${m}-${poz}`;
    for (let k = 0; k < lk; k += 2) { // co druga kolejka u siebie
      const d = dateKolejki(sez, lk, k, kal), nr = nrDaty(d), mi = d.getMonth();
      const godz = poz <= 2 ? ["15:00", "17:30", "20:15"][k % 3] : (mi >= 9 || mi <= 2) ? "13:00" : "16:00";
      const wm = warunkiMeczu({ ziarno: Z, lok, nr, godz, klubId, poziom: poz, zpnSkrot: "ZPN" });
      const st = pogodaMeczu(m, k, lk); // dawna (losowa)
      meczeMies[mi]++; kodyNowe[mi][wm.kod] = (kodyNowe[mi][wm.kod] ?? 0) + 1; kodyStare[mi][st.kod ?? "?"] = (kodyStare[mi][st.kod ?? "?"] ?? 0) + 1;
      meczeSz[poz]++; meczeWoj[w] = (meczeWoj[w] ?? 0) + 1;
      const naw = nawierzchniaDomyslna(poz);
      if (st.frek <= 0.72 && naw === "naturalna" && Math.random() < 0.32) starePrzelSz[poz]++;
      boiska[wm.boisko.kod] = (boiska[wm.boisko.kod] ?? 0) + 1;
      for (const p of wm.przerwy) { const k2 = p.split(":")[0].split(" ok.")[0]; przerwy[k2] = (przerwy[k2] ?? 0) + 1; }
      if (wm.decyzja.naSztucznej) sztSz[poz]++;
      if (!wm.decyzja.odbywa) {
        przelSz[poz]++; przelMies[mi]++; przelWoj[w] = (przelWoj[w] ?? 0) + 1; powody[wm.decyzja.powod ?? "?"] = (powody[wm.decyzja.powod ?? "?"] ?? 0) + 1;
        if (wm.decyzja.naWiosne) wiosna++;
        if (probki.length < 14 && (sez + poz + k) % 5 === 0) probki.push(`  [${fmtNr(nr)} ${d.getFullYear()}, ${m}, poziom ${poz}] ${wm.opis}\n      → ${wm.decyzja.tekst}`);
      }
      sumG += wm.gole; sumGS += st.gole; n++;
    }
  }
  const KODY = ["slonce", "pochmurno", "wiatr", "deszcz", "sztorm", "snieg", "mroz", "mgla", "upal"];
  console.log("\nRozkład aury w meczach wg miesiąca (PRZED → PO), % meczów:");
  console.log("mies  mecze  " + KODY.map((k) => k.padStart(13)).join(""));
  for (let mi = 0; mi < 12; mi++) if (meczeMies[mi]) console.log(`${MIES[mi].padEnd(5)} ${String(meczeMies[mi]).padStart(5)}  ` + KODY.map((k) => `${Math.round((100 * (kodyStare[mi][k] ?? 0)) / meczeMies[mi])}→${Math.round((100 * (kodyNowe[mi][k] ?? 0)) / meczeMies[mi])}`.padStart(13)).join(""));
  console.log(`\nŚredni mnożnik goli: PRZED ${(sumGS / n).toFixed(3)}, PO ${(sumG / n).toFixed(3)}`);
  console.log("\nPrzełożenia wg szczebla (PO: decyzja sędziego wg stanu boiska; PRZED: 32% przy śnieżycy/mrozie/sztormie na naturalnej):");
  for (let p = 1; p <= 9; p++) console.log(`  poziom ${p} (${nawierzchniaDomyslna(p).padEnd(11)}): PRZED ${pct(starePrzelSz[p], meczeSz[p]).padStart(6)}  PO ${pct(przelSz[p], meczeSz[p]).padStart(6)}  + mecz przeniesiony na sztuczną: ${pct(sztSz[p], meczeSz[p])}`);
  console.log("Przełożenia wg miesiąca (PO): " + MIES.map((x, i) => (meczeMies[i] ? `${x} ${pct(przelMies[i], meczeMies[i])}` : "")).filter(Boolean).join(", "));
  console.log("Przełożenia wg województwa/miejsca (PO): " + Object.keys(meczeWoj).map((w) => `${w} ${pct(przelWoj[w] ?? 0, meczeWoj[w])}`).join(", "));
  console.log(`Powody: ${Object.entries(powody).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ")} · na wiosnę: ${wiosna}`);
  console.log(`Stany boisk: ${Object.entries(boiska).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, n)}`).join(", ")}`);
  console.log(`Przerwy w meczach: ${Object.entries(przerwy).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  console.log("\nPróbka przełożeń:\n" + probki.join("\n"));
}

if (SEKCJE.includes("prognoza")) {
  console.log("\n=== 4. PROGNOZA: trafność wg wyprzedzenia (2000 dni × 6 miast) ===");
  const miasta: [string, string][] = [["Kraków", "małopolskie"], ["Gdańsk", "pomorskie"], ["Suwałki", "podlaskie"], ["Wrocław", "dolnośląskie"], ["Zakopane", "małopolskie"], ["Lublin", "lubelskie"]];
  for (const L of [0, 1, 2, 3, 5, 7]) {
    let traf = 0, mae = 0, n = 0, brier = 0;
    for (const [m, w] of miasta) {
      const lok = lokalizacja(m, w); const od = nrDaty(new Date(2015, 0, 1));
      const prawda = przebieg(lok, Z, od, od + 2000);
      for (let i = 0; i < 2000; i += 7) {
        const d = prawda[i]; const p = prognozaNaDzien(lok, Z, d.nr, d.nr - L, 15);
        const opadP = p.szansaOpadu / 100, opadT = d.opad >= 1 ? 1 : 0;
        brier += (opadP - opadT) ** 2; mae += Math.abs((p.tMax + p.tMin) / 2 - (d.tMax + d.tMin) / 2);
        traf += (p.opad >= 1) === (d.opad >= 1) ? 1 : 0; n++;
      }
    }
    console.log(`  wyprzedzenie ${L} d: trafność „pada/nie pada" ${pct(traf, n)}, błąd temp. ${(mae / n).toFixed(1)}°C, Brier opadu ${(brier / n).toFixed(3)}`);
  }
  const lok = lokalizacja("Nowy Targ", "małopolskie"), cel = nrDaty(new Date(2026, 10, 21));
  console.log(`\nPrognoza na sobotę ${fmtNr(cel)} w Nowym Targu (mecz 13:00, IV liga, naturalna murawa) wydawana kolejno:`);
  for (const L of [6, 4, 2, 1, 0]) { const p = prognozaNaDzien(lok, Z, cel, cel - L, 13, { id: "Nowy Targ-4", poziom: 4 }); console.log(`  ${fmtNr(cel - L).padEnd(26)} ${p.nazwa}, ${p.temp}°C, opady ${p.szansaOpadu}%, porywy ${p.porywy} km/h, boisko: ${p.boisko}, ryzyko przełożenia ${p.ryzyko}% · pewność ${p.pewnosc}%`); }
  const wm = warunkiMeczu({ ziarno: Z, lok, nr: cel, godz: "13:00", klubId: "Nowy Targ-4", poziom: 4, zpnSkrot: "MZPN" });
  console.log(`  RZECZYWIŚCIE: ${wm.opis}${wm.decyzja.tekst ? ` → ${wm.decyzja.tekst}` : ""}`);
  console.log(`\nData kontrolna: ${dataNr(cel).toDateString()}`);
}
