// Tester MECHANIZMU POGODY KARIERY (engine/pogoda) — kilka sezonów dzień po dniu dla Ekstraklasy, III ligi i klasy B:
// wiadomości pogodowe (pierwszy śnieg, grad, przymrozek, upał, orkan…), wypowiedzi po meczach, przełożenia, temperatury
// w terminarzu (wynik / prognoza / norma), statystyki klimatu (dni upalne, mroźne, grad, pierwszy śnieg) i kontrola reguł.
// Uruchom: npx tsx scripts/pogoda/sezony.ts [szczeble=1,4,9] [sezony=2] [--klimat]
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { lokalizacja, nrDaty, przebieg, fmtNr } from "../../src/engine/generatorPogody";
import { pogodaDniaKlubu, pogodaKolejki, zjawiskaDnia, pierwszySniegSezonu, sezonSceny, poraTermiczna } from "../../src/engine/pogoda/index";
import { hashTekstu } from "../../src/engine/generatorPogody/szum";
import type { StanGry } from "../../src/engine/types";

const arg = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const szczeble = (arg[0] ?? "1,4,9").split(",").map(Number);
const ileSezonow = Number(arg[1] ?? 2);
let bledy = 0;
const blad = (t: string) => { bledy++; console.log("  ✗ " + t); };

// ——— 1. klimat: 10 lat w kilku miastach (bez gry) ———
if (process.argv.includes("--klimat") || true) {
  console.log("=== Klimat (10 lat, ziarno testowe) ===");
  const z = hashTekstu("tester-klimatu");
  for (const [miasto, woj] of [["Gdańsk", "pomorskie"], ["Warszawa", "mazowieckie"], ["Wrocław", "dolnośląskie"], ["Suwałki", "podlaskie"], ["Zakopane", "małopolskie"], ["Rzeszów", "podkarpackie"]] as const) {
    const lok = lokalizacja(miasto, woj);
    let upal = 0, mrozne = 0, grad = 0, krupa = 0, przym = 0, pierwsze: number[] = [], styczen = 0, lipiec = 0, nS = 0, nL = 0, orkan = 0;
    for (let r = 2026; r < 2036; r++) {
      const od = nrDaty(new Date(r, 0, 1)), dni = przebieg(lok, z, od, od + 364);
      for (const d of dni) {
        if (d.tMax >= 30) upal++; if (d.tMax < 0) mrozne++;
        if (d.mies === 0) { styczen += d.tSr; nS++; } if (d.mies === 6) { lipiec += d.tSr; nL++; }
        const zj = zjawiskaDnia(lok, z, d);
        if (zj.some((x) => x.kod === "grad")) grad++; if (zj.some((x) => x.kod === "krupa")) krupa++;
        if (zj.some((x) => x.kod === "przymrozek" || x.kod === "przymrozekGrunt")) przym++;
        if (zj.some((x) => x.kod === "orkan")) orkan++;
      }
      const ps = pierwszySniegSezonu(lok, z, nrDaty(new Date(r, 11, 31)));
      if (ps != null) pierwsze.push(ps);
    }
    const fmtP = pierwsze.length ? pierwsze.map((n) => fmtNr(n).replace(/^\S+ /, "")).slice(0, 4).join(", ") : "—";
    console.log(`  ${miasto.padEnd(10)} I ${(styczen / nS).toFixed(1)}°C, VII ${(lipiec / nL).toFixed(1)}°C · dni upalne/rok ${(upal / 10).toFixed(1)}, mroźne ${(mrozne / 10).toFixed(1)}, grad ${(grad / 10).toFixed(1)}, krupa ${(krupa / 10).toFixed(1)}, przymrozki ${(przym / 10).toFixed(1)}, orkan ${(orkan / 10).toFixed(1)} · pierwszy śnieg: ${fmtP}`);
    // reguły realizmu (norma IMGW: dni upalne Wrocław ~8–12, Gdańsk ~2–4; mroźne Suwałki ~45–60, Gdańsk ~20–30)
    if (miasto === "Gdańsk" && upal / 10 > 8) blad("Gdańsk: za dużo dni upalnych");
    if (miasto === "Suwałki" && mrozne / 10 < 25) blad("Suwałki: za mało dni mroźnych");
    if (grad / 10 > 6) blad(`${miasto}: za dużo dni z gradem`);
  }
}

// ——— 2. kariera: kilka sezonów dzień po dniu ———
for (const poz of szczeble) {
  const s: StanGry = nowaGra("Tester");
  const lig = s.ligi[poz - 1]; if (!lig) { console.log(`brak ligi poziomu ${poz}`); continue; }
  rozpocznijKariere(s, lig.kluby[2]);
  const k = s.kluby[s.mojKlub];
  console.log(`\n=== ${k.nazwa} (${k.miasto}, ${k.woj ?? "?"}, poziom ${poz}, murawa: ${k.murawa ?? "domyślna"}) — ${ileSezonow} sez. ===`);
  // terminarz: temperatury kolejek
  const tk = [0, 3, 8, 14, 20].map((kol) => pogodaKolejki(s, kol)).filter(Boolean).map((p) => `k${p!.kolejka + 1} ${fmtNr(p!.nr)}: ${p!.krotko} (${p!.typ})`);
  console.log(`  Terminarz: ${tk.join(" | ")}`);
  const sezon0 = s.sezon; let dni = 0, wiad = 0, konf = 0, przel = 0; const kody = new Map<string, number>();
  const pokazane = new Set<string>();
  while (s.sezon - sezon0 < ileSezonow && dni++ < 400 * ileSezonow) {
    ustawAutoBadania(s, true);
    const pierwsza = s.wiadomosci[0];
    if (s.koniecSezonu) { try { nowySezon(s); } catch { break; } if (s.koniecSezonu) break; continue; }
    dalejDzien(s);
    const i0 = s.wiadomosci.indexOf(pierwsza);
    for (const w of (i0 >= 0 ? s.wiadomosci.slice(0, i0) : [])) {
      const t = w.tekst;
      if (/^(❄️ Pierwszy|🌨️|🥵|🌡️|🧊|🥶 Siarczysty|🌪️|💧 Odwilż|🌧️ Ulewa)/.test(t)) { wiad++; const kl = t.slice(0, 14); kody.set(kl, (kody.get(kl) ?? 0) + 1); if (!pokazane.has(kl) || /Pierwszy/.test(t)) { pokazane.add(kl); console.log(`  [s${s.sezon} k${w.kolejka + 1}] ${t}`); } }
      if (/^🎙 .*(konferencji|portalem|przy linii)/.test(t)) { konf++; if (konf <= 4) console.log(`  [s${s.sezon} k${w.kolejka + 1}] ${t}`); }
      if (/nie odbył się w terminie/.test(t)) { przel++; if (przel <= 3) console.log(`  [s${s.sezon} k${w.kolejka + 1}] ${t.slice(0, 220)}`); }
      if (/w miejscowości w|undefined|NaN|\[object/.test(t)) blad(`zły tekst: ${t}`);
    }
  }
  const p = pogodaDniaKlubu(s);
  console.log(`  Dziś: ${p.ikona} ${p.opis} · teraz ${p.temp}°C (odczuwalna ${p.odczuwalna}) · pora: ${p.poraNazwa}, termicznie ${p.poraTermNazwa}`);
  console.log(`  Wiadomości pogodowe: ${wiad} (${[...kody.entries()].map(([a, b]) => `${a.trim()}×${b}`).join(", ")}), wypowiedzi po meczu: ${konf}, przełożenia: ${przel}`);
  if (wiad / ileSezonow > 40) blad("za dużo wiadomości pogodowych (spam)");
  if (Number.isNaN(p.temp)) blad("temperatura NaN");
}

// ——— 3. sceny 3D: wskazówki sezonowe ———
console.log("\n=== Sceny 3D (sezonSceny) ===");
{
  const z = hashTekstu("sceny"), lok = lokalizacja("Białystok", "podlaskie");
  for (const [data, godz] of [[new Date(2026, 6, 25), 18], [new Date(2026, 9, 24), 14.75], [new Date(2026, 10, 14), 13], [new Date(2026, 11, 5), 12.5], [new Date(2027, 0, 23), 13], [new Date(2027, 2, 7), 12]] as [Date, number][]) {
    const d = przebieg(lok, z, nrDaty(data), nrDaty(data))[0];
    const t = d.tMin + (d.tMax - d.tMin) * 0.8;
    const sc = sezonSceny(lok, z, d, data, godz, t, d.opad >= 1 ? (d.rodzaj === "snieg" ? "snieg" : "deszcz") : "slonce");
    const pt = poraTermiczna(lok, z, nrDaty(data));
    console.log(`  ${data.toISOString().slice(0, 10)} ${godz}h ${t.toFixed(0)}°C: liście ${sc.liscie.toFixed(2)}/${sc.liscieNaZiemi.toFixed(2)}, czapki ${sc.czapki}, szron ${sc.szronTrybun.toFixed(2)}, śnieg ${sc.sniegTrybun.toFixed(2)}, grad ${sc.grad}, para ${sc.para} · ${sc.pora}/${pt.pora} (${pt.srednia}°C)`);
    if (data.getMonth() === 6 && (sc.czapki > 0 || sc.liscie > 0 || sc.sniegTrybun > 0)) blad("lipiec: czapki/liście/śnieg");
  }
}
console.log(`\n${bledy ? `✗ BŁĘDY: ${bledy}` : "✓ reguły spełnione"}`);
process.exit(bledy ? 1 : 0);
