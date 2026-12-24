// Test łatki 1.6.2 (zgłoszenia gracza: niewidoczne termo i lajkry, termo przy kołnierzu, getry bez stopy + skarpety antypoślizgowe):
//  (1) Przepis 4 IFAB (PZPN, UEFA 42.01): we wszystkich klubach kilku ścieżek, wszystkich kompletach (pole + bramkarskie),
//      w mrozie/zimie/chłodzie — termo (także golf) w kolorze rękawa koszulki, lajkry w kolorze spodenek (albo ich dołu),
//      widoczna skarpeta / taśma w kolorze getra, cała drużyna w jednym kolorze (ubiorDruzyny), zero naruszeń zgodnoscZPrzepisami;
//  (2) krój termo (okrągły dekolt / golf): deterministyczny z DNA, golf częściej w mrozie i u bramkarzy, oba kroje występują;
//  (3) brzegi warstw (bielizna3d.kolorLamowki): lamówka rękawa i nogawki wyraźnie inna niż kolor termo/lajkr dla KAŻDEJ
//      kombinacji barw klubów (max kanał ≥ 12%) — także przy kompletach jednobarwnych (biel na bieli, czerń na czerni);
//  (4) getry: każdy zawodnik w getrach ciętych nad kostką, lajkry krótkie wystają 0,8–1,5 cm spod nogawki (1.6.3).
//  (5) długie lajkry / spodnie bramkarza (1.6.3, mróz + getry opuszczone): pełne legginsy do kostki — cięcie wewnątrz skarpety
//      (0,113–0,188 m) dla KAŻDEGO ubioru z długimi lajkrami, więc od pasa do kostki 0 widocznej skóry w każdym stanie getrów.
//   npx tsx scripts/lowca-bledow/test_lataka162.ts [--sciezek 3]
// Test obrazu (kontrast krawędzi w 3D, zgodność kolorów po wyrenderowaniu): scripts/stroje3d/termo360.mjs.
import * as THREE from "three";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { kity } from "../../src/ui/strojeDane";
import { ubiorDruzyny, ubiorZawodnika, kolorBielizny, krojTermo, zgodnoscZPrzepisami, type RolaUbioru, type Organizator, type StrojUbioru } from "../../src/engine/generatorUbioru";
import { skarpetyZawodnika } from "../../src/engine/kompletMeczowy/getry";
import { kolorLamowki, ciecieLajkr, BRZEG_SPODENEK, KOSTKA_LAJKR } from "../../src/ui/three/bielizna3d";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const low = (x: string) => x.toLowerCase();
let bledy = 0;
const N = Number(arg("--sciezek", "3"));
const swiaty = [nowaGra("T"), ...SCIEZKI.filter((_, i) => i % Math.max(1, Math.floor(SCIEZKI.length / N)) === 0).slice(0, N).map((sc) => nowaGra("T", sc))];
const roznica = (a: string, b: THREE.Color) => { const c = new THREE.Color(a); return Math.max(Math.abs(c.r - b.r), Math.abs(c.g - b.g), Math.abs(c.b - b.b)) * 100; };

// (1) + (3)
const widz = new Set<string>(); let kompl = 0, ubiory = 0, termo = 0, golf = 0, zle = 0, slabaLam = 0; const przyklady: string[] = [];
const ROLE: RolaUbioru[] = ["pole", "rezerwowy", "rozgrzewka"];
for (const s of swiaty) for (const k of Object.values(s.kluby)) {
  if (widz.has(k.id + k.nazwa)) continue; widz.add(k.id + k.nazwa);
  const kk = kity(k);
  for (const [br, kit] of [...kk.pole.map((x) => [false, x] as const), ...kk.bramkarz.map((x) => [true, x] as const)]) {
    kompl++;
    const st: StrojUbioru = { koszulka: kit.baza, dodatek: kit.dodatek, wzor: kit.wzorSvg ?? kit.wzor, spodenki: kit.spodenki ?? kit.baza, getry: kit.getry ?? kit.dodatek };
    const kb = kolorBielizny(st);
    const org: Organizator = k.poziom >= 5 ? "ZPN" : "PZPN";
    for (const temp of [-8, 2, 8]) {
      const w = { temp, organizator: org, poziom: k.poziom };
      const osoby = Array.from({ length: 18 }, (_, j) => ({ osoba: { id: `${k.id}:${j}`, dna: (j * 7919 + 13) >>> 0, wiek: 18 + (j % 17) }, rola: (br ? (j ? "rezerwowyBramkarz" : "bramkarz") : ROLE[j % ROLE.length]) as RolaUbioru }));
      const dr = ubiorDruzyny(osoby, w, st);
      const kolT = new Set<string>(), kolL = new Set<string>();
      for (const ub of dr) {
        ubiory++;
        const bl: string[] = [];
        if (ub.termo) { termo++; if (ub.termo.kroj === "golf") golf++; kolT.add(low(ub.termo.kolor)); if (low(ub.termo.kolor) !== low(kb.termo)) bl.push(`termo ${ub.termo.kolor} ≠ rękaw ${kb.termo}`); if (!ub.termo.kroj) bl.push("termo bez kroju"); }
        if (ub.lajkry) { kolL.add(low(ub.lajkry.kolor)); if (low(ub.lajkry.kolor) !== low(kb.lajkry)) bl.push(`lajkry ${ub.lajkry.kolor} ≠ spodenki ${kb.lajkry}`); }
        if (ub.nogi?.tasma && low(ub.nogi.tasma.kolor) !== low(st.getry)) bl.push(`taśma ${ub.nogi.tasma.kolor} ≠ getry`);
        const nar = zgodnoscZPrzepisami(ub, st, w); if (nar.length) bl.push(...nar.map((x) => x.opis));
        if (bl.length) { zle++; if (przyklady.length < 6) przyklady.push(`${k.nazwa} ${kit.nazwa} ${temp}°: ${bl.join("; ")}`); }
      }
      if (kolT.size > 1 || kolL.size > 1) { zle++; if (przyklady.length < 6) przyklady.push(`${k.nazwa} ${kit.nazwa}: drużyna w różnych kolorach termo/lajkr`); }
    }
    // lamówka brzegu rękawa (na tle termo) i nogawki (na tle lajkr) — tak jak pilkarzModel → bielizna3d
    const lamR = kolorLamowki(kb.termo, st.dodatek, st.koszulka), lamS = kolorLamowki(st.spodenki, st.dodatek, st.koszulka);
    const dR = roznica(kb.termo, lamR), dS = roznica(kb.lajkry, lamS);
    if (dR < 12 || dS < 12) { slabaLam++; if (przyklady.length < 8) przyklady.push(`${k.nazwa} ${kit.nazwa}: lamówka rękawa ${dR.toFixed(0)}%, nogawki ${dS.toFixed(0)}%`); }
  }
}
console.log(`${zle ? "✗" : "✓"} Przepis 4: ${kompl} kompletów, ${ubiory} ubiorów (${termo} z termo, w tym ${golf} z golfem) — naruszeń ${zle}`);
console.log(`${slabaLam ? "✗" : "✓"} brzegi warstw: lamówka rękawa/nogawki ≥ 12% od koloru termo/lajkr — za słaba w ${slabaLam} kompletach`);
for (const p of przyklady) console.log("   ", p);
bledy += zle + slabaLam;

// (2) krój termo
{
  const ile = (temp: number, br: boolean) => { let g = 0; for (let i = 0; i < 4000; i++) if (krojTermo({ id: `k${i}`, dna: (i * 2654435761) >>> 0 }, temp, br) === "golf") g++; return g / 4000; };
  const m = ile(-6, false), c = ile(8, false), b = ile(-6, true);
  let det = 0; for (let i = 0; i < 500; i++) { const o = { id: `d${i}`, dna: i }; if (krojTermo(o, -3) !== krojTermo({ ...o }, -3)) det++; }
  const u1 = ubiorZawodnika({ id: "x", dna: 7 }, { temp: -6 }, { koszulka: "#ffffff", dodatek: "#000000", spodenki: "#ffffff", getry: "#ffffff" });
  const ok = m > c && b > m && c > 0.05 && m < 0.7 && det === 0 && (!u1.termo || !!u1.termo.kroj);
  console.log(`${ok ? "✓" : "✗"} krój termo: golf w mrozie ${Math.round(m * 100)}%, w chłodzie ${Math.round(c * 100)}%, bramkarze w mrozie ${Math.round(b * 100)}%, niedeterministyczne ${det}`);
  if (!ok) bledy++;
}
// (4) getry cięte, długość krótkich lajkr
{
  let nieCiete = 0; for (let i = 0; i < 5000; i++) if (skarpetyZawodnika({ id: `g${i}`, dna: i * 31 }, { organizator: "ZPN", poziom: 8 }, "#ffffff", i % 9 === 0).styl !== "ciete") nieCiete++;
  const wyst: number[] = []; for (let h = 0; h < 200000; h += 997) wyst.push((BRZEG_SPODENEK - ciecieLajkr("krotkie", h)) * 100);
  const ok = nieCiete === 0 && Math.min(...wyst) === 0 && Math.max(...wyst) === 0; // 1.6.6: krótkie lajkry kończą się równo z nogawką (wcześniej pasek 0,8–1,5 cm)
  console.log(`${ok ? "✓" : "✗"} getry bez stopy: ${nieCiete} zawodników w getrach ze stopą; krótkie lajkry wystają ${Math.min(...wyst).toFixed(1)}–${Math.max(...wyst).toFixed(1)} cm spod nogawki`);
  if (!ok) bledy++;
}
// (5) długie lajkry do kostki — 0 skóry od pasa do kostki (getry wysoko / opuszczone / zrolowane: nad getrem lajkry, ciecie < dół getra)
{
  const SKARPETA = [0.113, 0.188]; let dlugich = 0, skora = 0; const przyk: string[] = [];
  for (let i = 0; i < 20000; i++) {
    const t = -10 + (i % 15); const u = ubiorZawodnika({ id: `l${i}`, dna: i * 7919 }, { temp: t }, { koszulka: "#ffffff", dodatek: "#000000", spodenki: "#1d428a", getry: "#c8102e" }, i % 11 === 0 ? "bramkarz" : "pole");
    // 2.1.18 (decyzja gracza 22.12): do kostki tylko spodnie bramkarza; lajkry każdej długości kończą się z nogawką
    const dl = u.spodnieBramkarza ? "spodnie" : u.lajkry?.dlugosc; if (!dl || dl !== "spodnie") { if (dl && ciecieLajkr(dl, i) !== BRZEG_SPODENEK) { skora++; if (przyk.length < 3) przyk.push(`${dl} spod spodenek`); } continue; }
    dlugich++;
    for (let h = 0; h < 1 << 16; h += 4099) { const c = ciecieLajkr(dl, h + i); if (c < SKARPETA[0] || c > SKARPETA[1]) { skora++; if (przyk.length < 3) przyk.push(`${dl} ${c.toFixed(3)}`); } }
  }
  const ok = dlugich > 100 && skora === 0 && KOSTKA_LAJKR >= SKARPETA[0];
  console.log(`${ok ? "✓" : "✗"} spodnie bramkarza do kostki, lajkry nigdy spod spodenek: ${dlugich} spodni bramkarza, cięć z widoczną skórą łydki ${skora} ${przyk.join(", ")}`);
  if (!ok) bledy++;
}
console.log(bledy ? `✗ łatka 1.6.2: błędów ${bledy}` : "✓ łatka 1.6.2: wszystko w porządku");
process.exit(bledy ? 1 : 0);
