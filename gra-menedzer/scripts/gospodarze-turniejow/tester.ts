// Tester gospodarzy turniejów (src/engine/gospodarzeTurniejow/).
//
//   npx tsx scripts/gospodarze-turniejow/tester.ts                 # dane znane + symulacja 30 lat dla 40 ziaren + próbka
//   npx tsx scripts/gospodarze-turniejow/tester.ts --ziaren 200    # więcej karier
//   npx tsx scripts/gospodarze-turniejow/tester.ts --swiat 4       # dodatkowo świat reprezentacji przez 4 lata (nazwy, stadiony, gospodarz u siebie)
//   npx tsx scripts/gospodarze-turniejow/tester.ts --probka 2026-2056 --ziarno abc   # wypisz wszystkie edycje kariery
//
// Sprawdza: (1) znane edycje = dane (kraje, data decyzji, prawdziwe); (2) dla wielu karier przez 30 lat: rotacja konfederacji
// MŚ (bez konfederacji dwóch poprzednich), MŚ kobiet / igrzysk (bez poprzedniej), konfederacje gospodarzy zgodne z federacją,
// brak powtórzeń kraju w oknie `bezPowt`, brak krajów bez gospodarza (zawieszone, wojna), wymogi infrastruktury (stadiony
// z danych), Złoty Puchar z USA, finały LM/LE/LK w różnych krajach; (3) stałość: ten sam wynik przy innej kolejności zapytań
// i po „zapisie/odczycie” (JSON); (4) wyprzedzenie decyzji (MŚ ~7 lat, EURO ~5, młodzież 1–3); (5) nazwy z rokiem i gospodarzem.
import { CYKL, edycjeGospodarzy, gospodarze, nazwaZGospodarzem, stanGospodarzy, awansGospodarzy } from "../../src/engine/gospodarzeTurniejow/stan";
import { stadionyKraju } from "../../src/engine/gospodarzeTurniejow/generator";
import { ZNANI } from "../../src/engine/gospodarzeTurniejow/dane/znani";
import { BEZ_GOSPODARZA, BEZ_WSPOLNEJ } from "../../src/engine/gospodarzeTurniejow/dane/regiony";
import type { Decyzja, KluczT } from "../../src/engine/gospodarzeTurniejow/typy";
import { PO_KODZIE, nazwaKraju } from "../../src/engine/generatorSwiataReprezentacji/kraje";
import type { StanGry } from "../../src/engine/types";
import { writeFileSync } from "node:fs";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { nrDnia } from "../../src/engine/extranet";
import { reprezentacjeDo } from "../../src/engine/generatorReprezentacji";
import { isoZNr, stanSwiata, swiatDo } from "../../src/engine/generatorSwiataReprezentacji";
import { gospodarzeEdycji } from "../../src/engine/gospodarzeTurniejow/stan";

const argv = process.argv.slice(2);
const opt = (n: string, d?: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const ZIAREN = Number(opt("ziaren", "40")); const SWIAT = Number(opt("swiat", "0"));
const OD = 2026, DO = 2056;
const bledy: string[] = []; const uwagi: string[] = [];
const ok = (w: boolean, t: string) => { if (!w && bledy.length < 400) bledy.push(t); return w; };
const stan = (z: string) => ({ trenerSeed: z }) as unknown as StanGry;
const konf = (k: string) => PO_KODZIE[k]?.konf;
const krajeTxt = (d: Decyzja) => d.kraje.join("/") + (d.otw?.length ? `+${d.otw.join("/")}` : "");

// —— 1) znane edycje ——
{
  const s = stan("znane"); let n = 0;
  for (const [k, lata] of Object.entries(ZNANI) as [KluczT, Record<number, { kraje: string[]; decyzja: string; kandydaci?: string[][] }>][]) {
    if (k === "lnf") continue;
    for (const [r, z] of Object.entries(lata)) {
      const d = gospodarze(s, k, Number(r));
      if (!z.kraje.length) { ok(!!d && (z.kandydaci ?? []).some((kk) => kk.join() === d.kraje.join()) || !z.kandydaci, `${k} ${r}: wybór spoza kandydatów (${d && krajeTxt(d)})`); continue; }
      n++;
      if (!ok(!!d, `${k} ${r}: brak decyzji dla znanej edycji`)) continue;
      ok(d!.kraje.join() === z.kraje.join(), `${k} ${r}: ${d!.kraje.join()} ≠ dane ${z.kraje.join()}`);
      ok(d!.real === 1, `${k} ${r}: znana edycja nieoznaczona jako prawdziwa`);
      ok(d!.data.startsWith(z.decyzja.slice(0, 4)), `${k} ${r}: data decyzji ${d!.data} ≠ ${z.decyzja}`);
      ok(d!.st.length > 0, `${k} ${r}: brak stadionów`);
    }
  }
  // kluczowe fakty wprost
  const f = (k: KluczT, r: number, oczek: string) => { const d = gospodarze(s, k, r); ok(!!d && krajeTxt(d) === oczek, `${k} ${r}: ${d ? krajeTxt(d) : "—"} ≠ ${oczek}`); };
  f("ms", 2026, "USA/CAN/MEX"); f("ms", 2030, "MAR/ESP/POR+URU/ARG/PAR"); f("ms", 2034, "KSA"); f("euro", 2028, "ENG/SCO/WAL/IRL"); f("euro", 2032, "ITA/TUR");
  f("pna", 2027, "KEN/TAN/UGA"); f("pa", 2027, "KSA"); f("io", 2028, "USA"); f("io", 2032, "AUS"); f("msu17", 2029, "QAT"); f("msu20k", 2026, "POL"); f("copa", 2028, "USA");
  ok(gospodarze(s, "euro", 2028)!.auto === "max2", "EURO 2028: awans z urzędu najwyżej 2 gospodarzy");
  ok(awansGospodarzy(gospodarze(s, "euro", 2032)).length === 0, "EURO 2032: gospodarze bez gwarancji");
  ok(awansGospodarzy(gospodarze(s, "ms", 2030)).length === 6, "MŚ 2030: 6 drużyn z urzędu (3 gospodarzy + 3 mecze stulecia)");
  console.log(`1) znane edycje: ${n} zgodnych z danymi sprawdzonych`);
}

// —— 2) symulacja karier ——
const roz: Record<string, Record<string, number>> = {}; const lagodz: Record<string, number> = {}; let edycji = 0;
for (let i = 0; i < ZIAREN; i++) {
  const s = stan(`kariera-${i}`);
  const lista = edycjeGospodarzy(s, OD, DO);
  for (const d of lista) {
    edycji++; const def = CYKL[d.k]; const id = `${d.k} ${d.rok} [${i}]`;
    ok(d.kraje.length > 0, `${id}: pusty gospodarz`);
    for (const k of [...d.kraje, ...(d.otw ?? [])]) ok(!!PO_KODZIE[k], `${id}: nieznany kraj ${k}`);
    if (d.real) continue;
    ok(d.kraje.length <= def.maxGosp * (def.grupy ?? 1), `${id}: za dużo gospodarzy (${d.kraje.length})`);
    for (const k of d.kraje) {
      ok(!BEZ_GOSPODARZA.has(k) && !PO_KODZIE[k]?.zawieszony, `${id}: niemożliwy gospodarz ${k}`);
      if (def.konf) ok(def.konf.includes(konf(k)!), `${id}: ${k} spoza konfederacji ${def.konf.join("/")}`);
      if (!def.jeden) ok(stadionyKraju(k).length > 0, `${id}: ${k} bez stadionów w danych`);
    }
    ok(d.st.length > 0, `${id}: brak stadionów turnieju`);
    if (def.duzy && !def.grupy) ok(d.st[0][2] >= def.duzy * 0.75, `${id}: największy stadion ${d.st[0][2]} < wymóg ${def.duzy}`);
    if (!def.grupy && !def.jeden) ok(d.st.filter((x) => x[2] >= def.min * 0.75).length >= Math.min(def.n, 2), `${id}: za mało obiektów ≥ ${def.min}`);
    const lata = Number(d.rok) - Number(d.data.slice(0, 4)); const wBloku = def.blok ? (d.rok - def.od) % def.blok : 0; // blok (MŚ U-17): jedna decyzja na 5 edycji
    ok(lata >= 0 && lata <= def.decyzja[0] + 1 + wBloku, `${id}: decyzja ${d.data} — wyprzedzenie ${lata} l. (zasada ${def.decyzja[0]})`);
    if (d.k === "gc") ok(d.kraje.includes("USA"), `${id}: Złoty Puchar bez USA`);
    if (!def.grupy) ok(!BEZ_WSPOLNEJ.some(([a, b]) => d.kraje.includes(a) && d.kraje.includes(b)), `${id}: niemożliwa wspólna kandydatura ${krajeTxt(d)}`);
    if (d.k === "io" || def.jeden) ok(!!d.miasto, `${id}: brak miasta-gospodarza`);
    // rotacja i powtórzenia (wobec poprzednich edycji tej samej serii, prawdziwych i wygenerowanych)
    const poprz = lista.filter((x) => x.k === d.k && x.rok < d.rok).sort((a, b) => b.rok - a.rok);
    if (def.rotKonf && (d.lag ?? 0) < 3) for (const p of poprz.slice(0, def.rotKonf)) for (const k of d.kraje) ok(!p.kraje.map(konf).includes(konf(k)), `${id}: rotacja — ${k} (${konf(k)}) jak ${p.k} ${p.rok} (${krajeTxt(p)})`);
    if (!def.blok && !d.lag) for (const p of poprz.slice(0, def.bezPowt)) for (const k of d.kraje) if (!(d.k === "gc" && k === "USA") && !def.grupy) ok(!p.kraje.includes(k), `${id}: ${k} powtórzony po ${p.rok}`);
    if (d.lag) lagodz[`${d.k}/${d.lag}`] = (lagodz[`${d.k}/${d.lag}`] ?? 0) + 1;
    for (const k of d.kraje) ((roz[d.k] ??= {})[k] = (roz[d.k][k] ?? 0) + 1);
  }
  // finały europejskie: różne kraje w jednym roku
  for (let r = 2030; r <= DO; r++) { const f = (["flm", "fle", "flk"] as KluczT[]).map((k) => gospodarze(s, k, r)?.kraje[0]).filter(Boolean); ok(new Set(f).size === f.length, `finały ${r} [${i}]: ten sam kraj ${f.join(",")}`); }
  // stałość: inna kolejność zapytań, zapis/odczyt
  if (i < 6) {
    const s2 = stan(`kariera-${i}`); const odwr = [...lista].reverse().map((d) => gospodarze(s2, d.k, d.rok));
    lista.forEach((d) => { const x = odwr.find((y) => y?.k === d.k && y.rok === d.rok); ok(!!x && krajeTxt(x) === krajeTxt(d), `stałość ${d.k} ${d.rok}: ${krajeTxt(d)} vs ${x && krajeTxt(x)} (odwrotna kolejność)`); });
    const s3 = JSON.parse(JSON.stringify(s)) as StanGry; for (const d of lista) { const x = gospodarze(s3, d.k, d.rok); ok(!!x && krajeTxt(x) === krajeTxt(d), `stałość ${d.k} ${d.rok} po zapisie`); }
    ok(Object.keys(stanGospodarzy(s).d).length > 50, "stan gospodarzy nie zapisuje decyzji");
  }
}
// różnorodność między karierami (generator nie jest stały dla wszystkich ziaren)
for (const k of ["ms", "euro", "msu20", "copa", "pa"] as KluczT[]) { const r = Object.keys(roz[k] ?? {}).length; ok(ZIAREN < 10 || r >= 4, `${k}: tylko ${r} różnych gospodarzy w ${ZIAREN} karierach`); if (r) uwagi.push(`${k}: ${r} różnych krajów-gospodarzy; najczęściej ${Object.entries(roz[k]).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([x, n]) => `${x}×${n}`).join(", ")}`); }
if (Object.keys(lagodz).length) uwagi.push(`łagodzenie zasad (seria/poziom: liczba edycji): ${Object.entries(lagodz).map(([k, n]) => `${k}:${n}`).join(", ")}`);
console.log(`2) ${ZIAREN} karier × ${OD}–${DO}: ${edycji} edycji sprawdzonych`);

// —— 3) nazwy z rokiem i gospodarzem ——
{
  const s = stan("nazwy");
  const t = (k: KluczT, r: number, baza: string, ma: RegExp) => { const d = gospodarze(s, k, r); const n = nazwaZGospodarzem(baza, d); ok(ma.test(n), `nazwa: „${n}”`); return n; };
  const przyk = [t("ms", 2030, "Mistrzostwa Świata 2030 (stara)", /^Mistrzostwa Świata 2030 \(Maroko.*Hiszpania.*\)$/), t("euro", 2032, "EURO 2032", /^EURO 2032 \(Włochy i Turcja\)$/), t("io", 2032, "Igrzyska olimpijskie 2032 — turniej mężczyzn", /2032 — turniej mężczyzn \(Brisbane\)$/),
    t("msu17", 2031, "MŚ U-17 2031", /^MŚ U-17 2031 \(.+\)$/), t("ms", 2042, "Mistrzostwa Świata 2042", /^Mistrzostwa Świata 2042 \(.+\)$/)];
  const d = gospodarze(s, "ms", 2046)!; ok(nazwaZGospodarzem("Mistrzostwa Świata 2046", d, "2030-01-01") === "Mistrzostwa Świata 2046", "nazwa przed ogłoszeniem ujawnia gospodarza");
  console.log(`3) nazwy: ${przyk.join(" · ")}`);
}

// —— 4) świat reprezentacji (opcjonalnie): turnieje mają gospodarzy z generatora, stadiony i mecze gospodarza u siebie ——
if (SWIAT > 0) {
  console.warn = () => {};
  const s = nowaGra("Tester"); rozpocznijKariere(s, s.ligi[0].kluby[3]);
  const t0 = performance.now();
  for (let r = 2026; r < 2026 + SWIAT; r++) for (const m of [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]) { const d = new Date(r, m, 1); reprezentacjeDo(s, d); swiatDo(s, isoZNr(nrDnia(d))); }
  const sw = stanSwiata(s); let tur = 0, meczeSt = 0, meczeBez = 0, gospU = 0, gospN = 0;
  for (const e of Object.values(sw.edycje)) {
    const d = gospodarzeEdycji(s, e.id); if (!d || !e.def.startsWith("turniej") || !e.mecze.length) continue;
    tur++;
    ok(d.kraje.every((k) => !PO_KODZIE[k] || e.gosp?.includes(k)), `${e.id}: gospodarze edycji ${e.gosp?.join()} ≠ ${d.kraje.join()}`);
    ok(e.nazwa.includes(String(e.rok)), `${e.id}: nazwa bez roku „${e.nazwa}”`);
    for (const m of e.mecze) {
      if (m.st) meczeSt++; else meczeBez++;
      const g = [m.a, m.b].find((x) => d.kraje.includes(x));
      if (g && !e.zasady.some((z) => /u siebie i na wyjeździe/.test(z))) { if (m.n) gospN++; else gospU++; }
    }
    const przyciete = e.stan === "koniec" && e.rok <= 2026 + SWIAT - 3; // świat przycina grupy starych edycji (stan.ts/przytnij)
    if (!przyciete && d.auto !== "brak" && !d.real && d.kraje.length <= 2) for (const k of awansGospodarzy(d)) ok(e.grupy.some((g) => g.d.includes(k)) || e.mecze.some((m) => m.a === k || m.b === k), `${e.id}: gospodarz ${k} z urzędu nie gra`);
  }
  ok(meczeSt > meczeBez * 4, `stadiony: ${meczeSt} meczów ze stadionem, ${meczeBez} bez`);
  ok(gospU > gospN * 3, `przewaga gospodarza: ${gospU} meczów gospodarza u siebie, ${gospN} na neutralnym`);
  console.log(`4) świat ${SWIAT} l. (${((performance.now() - t0) / 1000).toFixed(1)} s): ${tur} turniejów z gospodarzem; meczów ze stadionem ${meczeSt}/${meczeSt + meczeBez}; gospodarz u siebie ${gospU}, neutralnie ${gospN}`);
  const ms = Object.values(sw.edycje).filter((e) => /^(ms|euro|msu20|msu17|pna|pa|io)\d|^(msu20|msu17)-/.test(e.id)).map((e) => `${e.id}: ${e.nazwa}`).slice(0, 30);
  console.log("   " + ms.join("\n   "));
}

// —— 5) próbka kariery ——
{
  const z = opt("ziarno", "kariera-0")!; const [a, b] = (opt("probka", `${OD}-${DO}`)!).split("-").map(Number);
  const s = stan(z);
  const seniorzy: KluczT[] = argv.includes("--probka") ? (Object.keys(CYKL) as KluczT[]) : ["ms", "euro", "copa", "pna", "pa", "gc", "msk", "io", "msu20", "msu17", "meu21", "flm"];
  console.log(`\n5) próbka kariery „${z}” ${a}–${b} (* — wygenerowane; data decyzji):`);
  for (const d of edycjeGospodarzy(s, a, b, seniorzy)) console.log(`   ${d.rok} ${CYKL[d.k]?.nazwa.padEnd(34) ?? d.k} ${d.real ? " " : "*"} ${(d.miasto ? `${d.miasto}, ` : "") + krajeTxt(d)}`.padEnd(90) + ` (${d.data})`);
}

// —— 6) --html plik: lista gospodarzy jednej kariery (podgląd/zrzut bez budowania gry) ——
const HTML = opt("html");
if (HTML) {
  const z = opt("ziarno", "kariera-0")!; const s = stan(z); const dzis = opt("dzis", "2031-06-01")!;
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const lata = new Map<number, string[]>();
  for (const d of edycjeGospodarzy(s, Number(dzis.slice(0, 4)), Number(dzis.slice(0, 4)) + 12)) {
    const zn = d.data <= dzis; const nazwa = d.k === "lnf" ? "Liga Narodów UEFA — turniej finałowy" : CYKL[d.k]?.nazwa ?? d.k;
    const gdzie = zn ? `${d.kraje.map(nazwaKraju).join(", ")}${d.otw?.length ? ` + ${d.otw.map(nazwaKraju).join(", ")}` : ""}${d.miasto ? ` · ${d.miasto}` : ""}` : `<i>wybór gospodarza: ${d.data}</i>`;
    (lata.get(d.rok) ?? lata.set(d.rok, []).get(d.rok)!).push(`<div class="w${zn && d.kraje.includes("POL") ? " pl" : ""}"><b>${esc(nazwa)} ${d.rok}</b><br><span>${gdzie}</span></div>`);
  }
  const html = `<!doctype html><meta charset="utf-8"><style>body{background:#101418;color:#e8eef2;font:14px system-ui;margin:0;padding:16px;width:420px}h1{font-size:18px}h2{font-size:15px;margin:14px 0 4px}.w{border-top:1px solid #2a333b;padding:5px 0}.w span{color:#9fb0bd;font-size:12.5px}.pl b{color:#f5c542}</style>
<h1>🏟 Gospodarze turniejów — stan na ${dzis}</h1>${[...lata].map(([r, w]) => `<h2>${r}</h2>${w.join("")}`).join("")}`;
  writeFileSync(HTML, html); console.log(`zapisano ${HTML}`);
}

for (const u of uwagi) console.log(`   · ${u}`);
if (bledy.length) { console.log(`\nBŁĘDY (${bledy.length}):`); for (const b of bledy.slice(0, 80)) console.log(`  ✗ ${b}`); process.exit(1); }
console.log("\nOK — gospodarze turniejów bez błędów.");
