// Test łatki 1.4 (zgłoszenia gracza z podglądu strojów 3D):
//  (1) rękawiczki ZAWSZE wyraźnie inne niż widoczny rękaw (długi rękaw koszulki, termo, rękaw bluzy/kurtki) — wszystkie kluby
//      kilku ścieżek, wszystkie komplety (pole + bramkarskie), mróz…chłód, cała kadra meczowa i role; rękawice bramkarza
//      w 2D (StrojSvg) i na miniaturze 3D (stroj3d); rękawiczki sędziów;
//  (2) getry cięte nad kostką + skarpety antypoślizgowe: ta sama częstość na każdym szczeblu (Ekstraklasa … klasa C), kolor
//      widocznej skarpety = dół getra na KAŻDYM szczeblu (łatka 1.6.2, IFAB Przepis 4; albo taśma w tym kolorze);
//      deterministycznie z DNA;
//  (3) ochraniacze: KAŻDY zawodnik w każdym wieku (dzieci 6–12, juniorzy U-15–U-19, seniorzy, weterani) i na każdym szczeblu
//      ma ochraniacze; wysokość płytki w normie rozmiaru, rozmiar zgodny z tabelą wzrostu (±1), dzieci częściej z osłoną kostki,
//      wystają tylko spod zrolowanego getra (≤ 7,5 cm), kontrola sprzętu bez źródeł w tekstach, deterministycznie.
//   npx tsx scripts/lowca-bledow/test_lataka14.ts [--sciezek 3]
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { kity } from "../../src/ui/strojeDane";
import { ubiorZawodnika, kolorBielizny, type RolaUbioru, type Organizator } from "../../src/engine/generatorUbioru";
import { kolorKontrastowy, kontrastRekawiczek, widocznePrzyDloni, KONTRAST_REKAWICZEK } from "../../src/engine/generatorUbioru/rekawiczki";
import { przepisKoloruSkarpet, skarpetyZawodnika, udzialCietychGetrow, nogiZawodnika, NORMA_ROZMIARU, rozmiarDlaWzrostu, type RozmiarOchraniacza } from "../../src/engine/kompletMeczowy/getry";
import { kontrolaOchraniaczy } from "../../src/engine/kompletMeczowy/kontrolaOchraniaczy";
import { KOMPLETY_UEFA, KOMPLETY_PZPN, KOMPLETY_ZPN } from "../../src/engine/generatorSedziow/stroje";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
let bledy = 0;
const low = (x: string) => x.toLowerCase();

// (1) rękawiczki
const N = Number(arg("--sciezek", "3"));
const swiaty = [nowaGra("T"), ...SCIEZKI.filter((_, i) => i % Math.max(1, Math.floor(SCIEZKI.length / N)) === 0).slice(0, N).map((sc) => nowaGra("T", sc))];
const ROLE: RolaUbioru[] = ["pole", "rezerwowy", "rozgrzewka", "trening"];
const widz = new Set<string>(); let ubiory = 0, zRek = 0, zle = 0, kompl = 0, zle2d = 0;
for (const s of swiaty) for (const k of Object.values(s.kluby)) {
  if (widz.has(k.id + k.nazwa)) continue; widz.add(k.id + k.nazwa);
  const kk = kity(k);
  for (const [br, kit] of [...kk.pole.map((x) => [false, x] as const), ...kk.bramkarz.map((x) => [true, x] as const)]) {
    kompl++;
    const st = { koszulka: kit.baza, dodatek: kit.dodatek, wzor: kit.wzorSvg ?? kit.wzor, spodenki: kit.spodenki ?? kit.baza, getry: kit.getry ?? kit.dodatek };
    const org: Organizator = k.poziom >= 5 ? "ZPN" : "PZPN";
    for (const temp of [-8, -2, 3, 8]) for (let j = 0; j < 22; j++) {
      const rola: RolaUbioru = br ? (j ? "rezerwowyBramkarz" : "bramkarz") : ROLE[j % ROLE.length];
      const ub = ubiorZawodnika({ id: `${k.id}:${j}`, dna: (j * 7919 + temp * 31) >>> 0, wiek: 18 + (j % 17) }, { temp, organizator: org, poziom: k.poziom }, st, rola);
      ubiory++; if (!ub.rekawiczki) continue; zRek++;
      const w = widocznePrzyDloni(ub), d = kontrastRekawiczek(ub.rekawiczki.kolor, w);
      if (d < KONTRAST_REKAWICZEK) { zle++; if (zle <= 6) console.log(`  ✗ ${k.nazwa} ${kit.nazwa} ${temp}°C ${rola}: rękawiczki ${ub.rekawiczki.kolor} przy ${w.join("/")} (różnica ${d})`); }
    }
    if (br) { // 2D (StrojSvg: rękawice z [dodatek, baza] względem rękawa) i miniatura 3D (stroj3d: kolorRekawaProjektu)
      const rekaw2d = st.wzor === "rekaw" ? st.dodatek : st.koszulka, rekaw3d = kolorBielizny(st).termo;
      for (const [r, nazwa] of [[rekaw2d, "2D"], [rekaw3d, "3D"]] as const) {
        const g = kolorKontrastowy([st.dodatek, st.koszulka], [r]);
        if (kontrastRekawiczek(g, [r]) < KONTRAST_REKAWICZEK) { zle2d++; if (zle2d <= 4) console.log(`  ✗ ${nazwa} ${k.nazwa} ${kit.nazwa}: rękawice ${g} przy rękawie ${r}`); }
      }
    }
  }
}
console.log(`${zle || zle2d ? "✗" : "✓"} rękawiczki: ${kompl} kompletów, ${ubiory} ubiorów, ${zRek} w rękawiczkach — zlewa się z rękawem ${zle}; rękawice bramkarza 2D/3D: ${zle2d}`);
bledy += zle + zle2d;
let zleS = 0;
for (const kS of [...KOMPLETY_UEFA, ...KOMPLETY_PZPN, ...KOMPLETY_ZPN]) for (let j = 0; j < 30; j++) {
  const ub = ubiorZawodnika({ id: `sedzia:${kS.nazwa}:${j}`, dna: j }, { temp: -6 }, { koszulka: kS.baza, dodatek: kS.dodatek, wzor: kS.wzor, spodenki: kS.spodenki, getry: kS.getry }, "pole");
  if (!ub.rekawiczki) continue;
  const g = kolorKontrastowy([], [ub.koszulka.kolorRekawa, ub.termo?.kolor ?? ""]); // jak ubior3d.opcjeSedziego3d
  if (kontrastRekawiczek(g, widocznePrzyDloni(ub)) < KONTRAST_REKAWICZEK) zleS++;
}
console.log(`${zleS ? "✗" : "✓"} rękawiczki sędziów: zlewa się ${zleS}`); bledy += zleS;

// (2) skarpety antypoślizgowe
const GETR = "#c8102e"; const udz: number[] = []; let zleKol = 0, kolWolne = 0;
for (let p = 1; p <= 10; p++) {
  let ciete = 0; const n = 4000;
  for (let i = 0; i < n; i++) {
    const o = { id: `z${p}:${i}`, dna: (i * 2654435761) >>> 0, wiek: 18 + (i % 18) };
    const org = p >= 5 ? "ZPN" : "PZPN";
    const sk = skarpetyZawodnika(o, { organizator: org, poziom: p }, GETR);
    const sk2 = skarpetyZawodnika(o, { organizator: org, poziom: p }, GETR);
    if (JSON.stringify(sk) !== JSON.stringify(sk2)) { zleKol++; continue; }
    if (sk.styl !== "ciete") { zleKol++; continue; } // łatka 1.6.2: każdy w getrach bez stopy
    ciete++;
    if (low(sk.kolor) !== GETR) zleKol++; // IFAB Przepis 4 na każdym szczeblu (łatka 1.6.2): widoczna skarpeta/taśma = kolor getra
    if (sk.tasma && low(sk.wlasny) !== GETR) kolWolne++; // zgodna z przepisem różnorodność: własne skarpety pod taśmą
  }
  udz.push(ciete / n);
}
for (const org of ["UEFA", "FIFA"]) for (let i = 0; i < 2000; i++) { const sk = skarpetyZawodnika({ id: `e${i}`, dna: i }, { organizator: org, poziom: 9 }, GETR); if (sk.styl !== "ciete" || low(sk.kolor) !== GETR) zleKol++; }
const rozrzut = Math.max(...udz) - Math.min(...udz);
console.log(`${Math.min(...udz) === 1 && zleKol === 0 && kolWolne > 0 ? "✓" : "✗"} skarpety (łatka 1.6.2): getry cięte + antypoślizgowe wg szczebla 1–10: ${udz.map((x) => Math.round(x * 100) + "%").join(" ")} (oczekiwane 100%), widoczny kolor ≠ getr: ${zleKol}, własne skarpety pod taśmą w kolorze getra: ${kolWolne}`);
if (Math.min(...udz) !== 1 || zleKol || !kolWolne) bledy++; void rozrzut; void przepisKoloruSkarpet; void udzialCietychGetrow;
// (3) ochraniacze
{
  const R: RozmiarOchraniacza[] = ["XXS", "XS", "S", "M", "L", "XL"];
  const ZRODLO = /IFAB|PZPN\s*§|art\.|http|źródło|unifikac/i;
  let n = 0, zle = 0; const przyklad: string[] = []; const kostka: Record<string, [number, number]> = { dzieci: [0, 0], juniorzy: [0, 0], seniorzy: [0, 0] };
  const rozm: Record<string, Record<string, number>> = {};
  for (let wiek = 6; wiek <= 40; wiek++) for (let p = 1; p <= 10; p++) for (let i = 0; i < 40; i++) {
    const o = { id: `och:${wiek}:${p}:${i}`, dna: (i * 2654435761 + wiek * 97 + p) >>> 0, wiek, wzrost: i % 2 ? undefined : (wiek < 18 ? 110 + (wiek - 6) * 6 + (i % 7) : 165 + (i % 30)) };
    for (const br of [false, true]) {
      if (br && i % 4) continue;
      n++;
      const nogi = nogiZawodnika(o, { temp: 10, poziom: p }, "#c8102e", br), och = nogi.nagolenniki;
      const nogi2 = nogiZawodnika(o, { temp: 10, poziom: p }, "#c8102e", br);
      const [a, b] = NORMA_ROZMIARU[och.rozmiar];
      const bl: string[] = [];
      if (!och || !och.model) bl.push("brak ochraniaczy");
      if (och.wysokoscCm < a || och.wysokoscCm > b || och.wysokoscCm < 8.5 || och.wysokoscCm > 20.5) bl.push(`wysokość ${och.wysokoscCm} cm poza normą ${och.rozmiar}`);
      if (Math.abs(R.indexOf(och.rozmiar) - R.indexOf(rozmiarDlaWzrostu(och.wzrost))) > 1) bl.push(`rozmiar ${och.rozmiar} przy wzroście ${och.wzrost}`);
      if ((och.wystajeCm > 0) !== (nogi.getry.wariant === "zrolowane") || och.wystajeCm > 7.5) bl.push(`wystaje ${och.wystajeCm} przy ${nogi.getry.wariant}`);
      if (JSON.stringify(nogi.nagolenniki) !== JSON.stringify(nogi2.nagolenniki)) bl.push("niedeterministyczne");
      if (ZRODLO.test(och.opis)) bl.push("źródło w opisie");
      if (bl.length) { zle++; if (przyklad.length < 5) przyklad.push(`${o.id}: ${bl.join("; ")}`); }
      const kat = wiek <= 12 ? "dzieci" : wiek <= 18 ? "juniorzy" : "seniorzy"; kostka[kat][1]++; if (och.model === "zKostka") kostka[kat][0]++;
      (rozm[kat] ??= {})[och.rozmiar] = ((rozm[kat] ??= {})[och.rozmiar] ?? 0) + 1;
    }
  }
  const pk = (k: string) => kostka[k][0] / kostka[k][1];
  const okKostka = pk("dzieci") > pk("juniorzy") && pk("juniorzy") > pk("seniorzy");
  przyklad.forEach((t) => console.log("  ✗", t));
  console.log(`${zle || !okKostka ? "✗" : "✓"} ochraniacze: ${n} zawodników (wiek 6–40, szczeble 1–10, pole i bramkarze) — błędów ${zle}; z osłoną kostki: dzieci ${Math.round(pk("dzieci") * 100)}%, juniorzy ${Math.round(pk("juniorzy") * 100)}%, seniorzy ${Math.round(pk("seniorzy") * 100)}%`);
  for (const k of Object.keys(rozm)) console.log(`    rozmiary ${k}: ${R.filter((r) => rozm[k][r]).map((r) => `${r} ${Math.round((rozm[k][r] / kostka[k][1]) * 100)}%`).join(", ")}`);
  if (zle || !okKostka) bledy++;
  // kontrola sprzętu: dorośli (ligi 1–10) i dzieci
  const zdarz: Record<string, number> = {}; let zleK = 0;
  for (let m = 0; m < 400; m++) for (const [wiekB, p] of [[24, 1], [27, 6], [17, 4], [9, 7]] as const) {
    const druz = Array.from({ length: 14 }, (_, j) => ({ id: `k${m}:${j}`, nazwisko: `Zawodnik${j}`, dna: m * 31 + j, wiek: wiekB + (j % 4) - 1, bramkarz: j === 0 }));
    for (const q of kontrolaOchraniaczy(druz, { poziom: p, klucz: `m${m}:${p}` })) { zdarz[q.kod] = (zdarz[q.kod] ?? 0) + 1; if (ZRODLO.test(q.tekst)) zleK++; }
  }
  const okK = !zleK && ["wystaje", "brak", "dzieci"].every((k) => zdarz[k] > 0);
  console.log(`${okK ? "✓" : "✗"} kontrola ochraniaczy (1600 meczów): ${Object.entries(zdarz).map(([k, v]) => `${k} ${v}`).join(", ")}; źródła w tekście: ${zleK}`);
  if (!okK) bledy++;
  // ubiór meczowy: każdy zawodnik z pola i bramkarz ma komplet nóg z ochraniaczami
  let bezOch = 0; for (let j = 0; j < 500; j++) for (const r of ["pole", "bramkarz", "rezerwowy"] as RolaUbioru[]) { const ub = ubiorZawodnika({ id: `u${j}`, dna: j, wiek: 8 + (j % 30) }, { temp: 12, poziom: 1 + (j % 10) }, { koszulka: "#c8102e", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#c8102e" }, r); if (!ub.nogi?.nagolenniki?.model) bezOch++; }
  console.log(`${bezOch ? "✗" : "✓"} ubiór meczowy: zawodników bez ochraniaczy ${bezOch}`); bledy += bezOch;
}
console.log(bledy ? `✗ błędów: ${bledy}` : "✓ łatka 1.4: wszystko w porządku");
process.exit(bledy ? 1 : 0);
