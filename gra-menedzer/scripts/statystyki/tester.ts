// Tester spójności statystyk sezonu (mecze / gole / asysty / czyste konta) w symulacji szybkiej wszystkich szczebli.
//   npx tsx scripts/statystyki/tester.ts [--sezony=2] [--region=0] [--regiony=0,5,12] [--wszystkie-regiony] [--szczegoly]
// Każdy mecz symulacji szybkiej (engine/mecz.ts → obserwatorzyMeczu) jest wzorcem: kto zagrał, kto strzelił, gole samobójcze.
// Dzień po dniu (dalejDzien) sprawdzany jest KAŻDY zawodnik świata — Ekstraklasa → klasa B, rezerwy (I↔II↔III), wypożyczeni,
// juniorzy, przeniesieni w trakcie sezonu (dzień transferu pominięty):
//   M1 wynik ≠ liczba goli + samobójczych w meczu, M2 strzelec, który nie grał, M3 gol zaliczony zawodnikowi innego klubu,
//   D1 gol bez występu (własny zespół: gole ↔ mecze; inny zespół klubu: goleRezerwy ↔ meczeRezerwy), D2 asysta bez występu,
//   D3 czyste konto bez występu / nie-bramkarza, D4 przyrost występów ≠ liczba meczów, w których zagrał,
//   D5 suma goli zawodników klubu (wszystkie zespoły) ≠ gole klubu bez samobójczych, D6 przyrost goli ≠ gole strzelone;
// na koniec sezonu (przed zerowaniem): S1 gole > 0 przy 0 występów, S2 występy > mecze drużyny (liga + puchary + baraże),
// S3 czyste konta > mecze albo u nie-bramkarza, S4 gole/mecz ponad rekordowy zakres szczebla, S5 udział samobójczych poza 0,5–5%.
// Kolumna „gole zawodn.*” = przyrosty z.gole zawodników klubów danego szczebla (bez goli w innym zespole klubu i dni transferu).
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { zespolyKlubu } from "../../src/engine/rezerwy";
import { obserwatorzyMeczu } from "../../src/engine/mecz";
import type { StanGry, Zawodnik } from "../../src/engine/types";

const arg = process.argv.slice(2);
const opc = (n: string, d: string) => arg.find((a) => a.startsWith(`--${n}=`))?.split("=").slice(1).join("=") ?? d;
const SEZONY = Number(opc("sezony", "2"));
const SZCZEG = arg.includes("--szczegoly");
const regiony = arg.includes("--wszystkie-regiony") ? SCIEZKI.map((_, i) => i)
  : opc("regiony", "") ? opc("regiony", "").split(",").map(Number) : [Number(opc("region", "0"))];

let bledyRazem = 0;
type Licznik = Record<string, number>;
const dodaj = (l: Licznik, k: string, n = 1) => { l[k] = (l[k] ?? 0) + n; };

interface Migawka { k: string | null; g: number; m: number; a: number; ck: number; mR: number; gR: number }
const migawka = (z: Zawodnik): Migawka => ({ k: z.klubId ?? null, g: z.gole, m: z.mecze, a: z.asysty, ck: z.czysteKonta, mR: z.meczeRezerwy ?? 0, gR: z.goleRezerwy ?? 0 });
const kto = (s: StanGry, z: Zawodnik) => `${z.imie} ${z.nazwisko} (${z.poz}, ${z.wiek} l., ${z.klubId ? s.kluby[z.klubId]?.nazwa : "bez klubu"}, poz. ${z.klubId ? s.kluby[z.klubId]?.poziom : "-"}${z.macierzysty && z.macierzysty !== z.klubId ? ", wypożyczony" : ""})`;

function przebieg(region: number) {
  const sc = SCIEZKI[region % SCIEZKI.length];
  const s = nowaGra("Tester", sc);
  rozpocznijKariere(s, s.ligi[Math.min(s.ligi.length - 1, 3)].kluby[0]);
  const bl: Licznik = {}; const przyk: Record<string, string> = {}; const uwagi: string[] = [];
  const zgl = (kod: string, opis: string) => { dodaj(bl, kod); if (!przyk[kod]) przyk[kod] = opis; };
  console.log(`\n=== ${sc.nazwa} (region ${region}) — ${Object.keys(s.zawodnicy).length} zawodników, ${s.ligi.length} lig ===`);
  // rodzina klubu = wszystkie zespoły (I, II, III) — gole zawodnika w innym zespole liczą się do klubu
  const rodzina = new Map<string, string>();
  const rodz = (id: string) => { let r = rodzina.get(id); if (!r) { r = zespolyKlubu(s, id)[0]?.id ?? id; rodzina.set(id, r); } return r; };

  for (let sez = 0; sez < SEZONY; sez++) {
    const t0 = Date.now();
    rodzina.clear();
    const meczeDruzyny = new Map<string, number>(); // wszystkie mecze drużyny w sezonie (liga, puchary, baraże) — z obserwatora
    const goleDruzynySzczebel: Licznik = {}, goleZawSzczebel: Licznik = {}, samoboje: Licznik = {};
    // oczekiwane przyrosty dnia (z przebiegu meczów): występy i gole każdego zawodnika, gole klubów (bez samobójczych)
    let ocz = new Map<string, { w: number; g: number }>(), goleKlubu = new Map<string, number>();
    let dni = 0;
    obserwatorzyMeczu.length = 0;
    obserwatorzyMeczu.push((m) => { // każdy mecz symulacji szybkiej: strzelcy tylko z grających, wynik = gole + samobóje
      for (const [kid, g] of [[m.dom, m.gd], [m.gosc, m.gg]] as const) {
        meczeDruzyny.set(kid, (meczeDruzyny.get(kid) ?? 0) + 1);
        const sz = String(s.kluby[kid]?.poziom ?? 0);
        dodaj(goleDruzynySzczebel, sz, g);
        for (const id of m.naBoisku[kid] ?? []) { const o = ocz.get(id) ?? { w: 0, g: 0 }; o.w++; ocz.set(id, o); }
        const ev = m.zdarzenia.filter((e) => e.klubId === kid && (e.typ === "gol" || e.typ === "samoboj"));
        if (ev.length !== g) zgl("M1", `${s.kluby[kid]?.nazwa}: wynik ${g}, zdarzeń bramkowych ${ev.length}`);
        for (const e of ev) {
          if (e.typ === "samoboj") { dodaj(samoboje, sz); continue; }
          goleKlubu.set(rodz(kid), (goleKlubu.get(rodz(kid)) ?? 0) + 1);
          const z = s.zawodnicy[e.zawodnikId];
          if (!z) { zgl("M2", `${s.kluby[kid]?.nazwa}: strzelec spoza bazy zawodników`); continue; }
          if (!m.naBoisku[kid]?.has(z.id)) zgl("M2", `${kto(s, z)}: gol dla ${s.kluby[kid]?.nazwa} bez gry w meczu`);
          else if (z.klubId && rodz(z.klubId) !== rodz(kid)) zgl("M3", `${kto(s, z)}: gol dla innego klubu (${s.kluby[kid]?.nazwa})`);
          const o = ocz.get(z.id) ?? { w: 0, g: 0 }; o.g++; ocz.set(z.id, o);
        }
      }
    });
    while (!s.koniecSezonu && dni++ < 800) {
      if (s.zwolniony) rozpocznijKariere(s, s.ligi[Math.min(s.ligi.length - 1, 4)].kluby.find((id) => id !== s.mojKlub)!);
      const przed = new Map<string, Migawka>();
      for (const z of Object.values(s.zawodnicy)) if (z) przed.set(z.id, migawka(z));
      ocz = new Map(); goleKlubu = new Map();
      ustawAutoBadania(s, true); dalejDzien(s);
      const goleZawDnia = new Map<string, number>(), zTransferem = new Set<string>();
      for (const z of Object.values(s.zawodnicy)) {
        const n = migawka(z);
        const p = przed.get(z.id) ?? { k: n.k, g: 0, m: 0, a: 0, ck: 0, mR: 0, gR: 0 }; // nowy zawodnik (dołożony do kadry tego dnia)
        if (p.k !== n.k || n.g < p.g || n.m < p.m || n.mR < p.mR || n.gR < p.gR) { // transfer / wypożyczenie / koniec sezonu — dzień pominięty
          for (const k of [p.k, n.k]) if (k) zTransferem.add(rodz(k));
          continue;
        }
        const dg = n.g - p.g, dm = n.m - p.m, da = n.a - p.a, dck = n.ck - p.ck, dmR = n.mR - p.mR, dgR = n.gR - p.gR;
        const o = ocz.get(z.id) ?? { w: 0, g: 0 };
        if (dg > 0 && dm === 0) zgl("D1", `${kto(s, z)}: +${dg} gol bez występu`);
        if (dgR > 0 && dmR === 0) zgl("D1", `${kto(s, z)}: +${dgR} gol w innym zespole bez występu`);
        if (da > 0 && dm === 0) zgl("D2", `${kto(s, z)}: +${da} asysta bez występu`);
        if (dck > 0 && (dm === 0 || z.poz !== "BR")) zgl("D3", `${kto(s, z)}: czyste konto bez występu w bramce`);
        if (dm + dmR !== o.w) zgl("D4", `${kto(s, z)}: przyrost występów ${dm}+${dmR} (rez.), a zagrał w ${o.w} meczach`);
        if (dg + dgR !== o.g) zgl("D6", `${kto(s, z)}: przyrost goli ${dg}+${dgR} (rez.), a strzelił ${o.g}`);
        if (z.klubId && (dg || dgR)) { const r = rodz(z.klubId); goleZawDnia.set(r, (goleZawDnia.get(r) ?? 0) + dg + dgR); }
        if (z.klubId && dg) dodaj(goleZawSzczebel, String(s.kluby[z.klubId]?.poziom ?? 0), dg);
      }
      for (const [id, p] of przed) if (!s.zawodnicy[id] && p.k) zTransferem.add(rodz(p.k)); // zawodnik usunięty ze świata tego dnia
      for (const r of new Set([...goleZawDnia.keys(), ...goleKlubu.keys()])) {
        if (zTransferem.has(r)) continue;
        const g = goleZawDnia.get(r) ?? 0, druz = goleKlubu.get(r) ?? 0;
        if (g !== druz) zgl("D5", `${s.kluby[r]?.nazwa}: suma goli zawodników ${g} ≠ gole klubu bez samobójczych ${druz} w dniu`);
      }
    }
    // ——— koniec sezonu: tabela sezonu każdego zawodnika ———
    const naSzczebel: Record<string, { zaw: number; gole: number; wyst: number; maxGM: number; krol: string; krolG: number }> = {};
    for (const z of Object.values(s.zawodnicy)) {
      if (!z?.klubId) continue;
      const k = s.kluby[z.klubId]; if (!k) continue;
      const lim = meczeDruzyny.get(z.klubId) ?? 0; // wszystkie mecze drużyny (liga + puchary + baraże)
      if (z.gole > 0 && z.mecze === 0) zgl("S1", `${kto(s, z)}: ${z.gole} goli, 0 występów`);
      if ((z.goleRezerwy ?? 0) > 0 && !(z.meczeRezerwy ?? 0)) zgl("S1", `${kto(s, z)}: ${z.goleRezerwy} goli w innym zespole, 0 występów`);
      if (z.mecze > lim) zgl("S2", `${kto(s, z)}: ${z.mecze} występów przy ${meczeDruzyny.get(z.klubId) ?? 0} meczach drużyny`);
      if (z.czysteKonta > z.mecze || (z.czysteKonta > 0 && z.poz !== "BR")) zgl("S3", `${kto(s, z)}: ${z.czysteKonta} czystych kont, ${z.mecze} meczów`);
      { // S4: gole/mecz w realnym zakresie dla szczebla (sezonowi rekordziści: Ekstraklasa ~1 gol/mecz, IV liga ~1,5, klasa B ~2,5)
        const [miekki, twardy] = k.poziom <= 3 ? [1.0, 1.3] : k.poziom <= 6 ? [1.5, 2.0] : [2.2, 3.0];
        const gm = z.mecze ? z.gole / z.mecze : 0;
        if (z.mecze >= 8 && gm > twardy) zgl("S4", `${kto(s, z)}: ${z.gole} goli w ${z.mecze} meczach`);
        else if (z.mecze > 0 && z.mecze < 8 && z.gole > z.mecze * 3.5) zgl("S4", `${kto(s, z)}: ${z.gole} goli w ${z.mecze} meczach`);
        else if (z.mecze >= 8 && gm > miekki) uwagi.push(`${kto(s, z)}: ${z.gole} goli w ${z.mecze} meczach (${gm.toFixed(2)}/mecz)`);
      }
      const sz = String(k.poziom);
      const w = (naSzczebel[sz] ??= { zaw: 0, gole: 0, wyst: 0, maxGM: 0, krol: "", krolG: 0 });
      w.zaw++; w.gole += z.gole; w.wyst += z.mecze;
      if (z.mecze >= 10) w.maxGM = Math.max(w.maxGM, z.gole / z.mecze);
      if (z.gole > w.krolG) { w.krolG = z.gole; w.krol = `${z.imie} ${z.nazwisko} ${z.gole} w ${z.mecze}`; }
    }
    console.log(`Sezon ${s.sezon}/${(s.sezon + 1) % 100}: ${dni} dni, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    console.log("  szczebel | gole drużyn | gole zawodn.* | samobójcze | gole/występ | maks. gole/mecz (≥10 m.) | król strzelców");
    for (const sz of Object.keys(naSzczebel).sort((a, b) => +a - +b)) {
      const w = naSzczebel[sz]; const gd = goleDruzynySzczebel[sz] ?? 0, gz = goleZawSzczebel[sz] ?? 0;
      const sb = samoboje[sz] ?? 0, sam = gd ? sb / gd : 0;
      // S5: udział goli samobójczych realny (ok. 2–3% goli; dopuszczalnie 0,5–5%)
      if (gd > 200 && (sam < 0.005 || sam > 0.05)) zgl("S5", `szczebel ${sz}: gole drużyn ${gd}, samobójczych ${sb} (${(sam * 100).toFixed(1)}%)`);
      console.log(`  ${sz.padStart(8)} | ${String(gd).padStart(11)} | ${String(gz).padStart(12)} | ${(sam * 100).toFixed(1).padStart(10)}% | ${(w.gole / Math.max(1, w.wyst)).toFixed(3).padStart(11)} | ${w.maxGM.toFixed(2).padStart(24)} | ${w.krol}`);
    }
    if (sez < SEZONY - 1) nowySezon(s);
  }
  const suma = Object.values(bl).reduce((a, b) => a + b, 0);
  bledyRazem += suma;
  console.log(`Wynik: ${suma ? `${suma} naruszeń — ${Object.entries(bl).map(([k, v]) => `${k}: ${v}`).join(", ")}` : "0 naruszeń ✓"}`);
  for (const [k, t] of Object.entries(przyk)) console.log(`  ✗ [${k}] ${t}`);
  if (uwagi.length) console.log(`  Uwaga (dominatorzy szczebla, w granicach rekordów): ${uwagi.length} — np. ${uwagi.slice(0, 3).join("; ")}`);
  if (SZCZEG) console.log(bl);
}

for (const r of regiony) przebieg(r);
console.log(`\n${bledyRazem ? `BŁĘDY: ${bledyRazem}` : "OK — statystyki sezonu spójne z meczami (0 naruszeń)"}`);
process.exit(bledyRazem ? 1 : 0);
