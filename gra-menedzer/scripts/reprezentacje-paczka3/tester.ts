// Tester paczki 3 „Reprezentacje” (#57, #809–814, #887–889, #1125):
//   npx tsx scripts/reprezentacje-paczka3/tester.ts [--lata 3]
// 1) stroje: każda z 211 federacji, każda kategoria — 3 komplety z pola (trzeci z Wikipedii albo rezerwowy gry z barw flagi),
//    rozróżnialne (prawidło 4), + 3 bramkarskie; generator reprezentacji (mecze Polski) dostaje trzeci komplet każdego rywala;
// 2) wiek: kategorie młodzieżowe wg konfederacji (UEFA U-17/U-19/U-21, reszta U-17/U-20/U-23) i ROCZNIKA (nie wieku) — tabela
//    przypadków granicznych; w symulacji świata (kilka sezonów) żaden powołany obcokrajowiec gry nie jest za stary na kategorię;
// 3) historia: występy powołanych obcokrajowców trafiają do z.kadry (profil „Kariera reprezentacyjna”) — każda kategoria, debiut
//    z rywalem, turnieje; kadra A także kadraStat;
// 4) kalendarz klubu (engine/reprezentacjeKlubu): okna FIFA, „liga pauzuje” tylko w Ekstraklasie, III liga i klasa B grają;
//    powołania i powroty zawodników klubu; mecze Polski; turnieje finałowe kadr A — dla klubów Ekstraklasy, III ligi i klasy B.
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { nrDnia } from "../../src/engine/extranet";
import { reprezentacjeDo } from "../../src/engine/generatorReprezentacji";
import { KADRY } from "../../src/engine/generatorReprezentacji/dane";
import { strojeRywala } from "../../src/engine/generatorReprezentacji/stroje";
import { KRAJE } from "../../src/engine/generatorReprezentacji/kraje";
import type { StanGry } from "../../src/engine/types";
import { isoZNr, PO_KODZIE, stanSwiata, swiatDo, nazwaKraju } from "../../src/engine/generatorSwiataReprezentacji";
import { katMlodziezowa, rocznikU23 } from "../../src/engine/generatorSwiataReprezentacji/powolania";
import { KATEGORIE_Z, kompletyZ, krajeZ, reprezentacjaZ } from "../../src/engine/reprezentacjeZagraniczne";
import { wczytajStrojeRywali } from "../../src/engine/reprezentacjeZagraniczne/stroje";
import { bramkarzeZ } from "../../src/ui/reprezentacje/strojeReprezentacji";
import { roznicaKolorow } from "../../src/ui/strojeDane";
import { oknaKadry, wpisyKadrKalendarza, zgrupowanieZawodnika } from "../../src/engine/reprezentacjeKlubu";

const argv = process.argv.slice(2);
const LATA = Number(argv[argv.indexOf("--lata") + 1] || 3) || 3;
console.warn = () => {};
const bledy: string[] = [];
const ok = (w: boolean, t: string) => { if (!w) bledy.push(t); };
const sek = (t: string) => console.log(`\n—— ${t} ——`);

(async () => {
  // ——— 1. stroje 3 + 3 ———
  sek("1. Stroje: 3 z pola + 3 bramkarskie, każda federacja i kategoria");
  const kraje = await krajeZ(); let kadr = 0, rez = 0, z3 = 0, wyjatki = 0;
  for (const kraj of kraje) {
    const r = (await reprezentacjaZ(kraj))!;
    rez += (r.kategorie.A?.pole ?? []).filter((c) => c.generowany).length;
    z3 += (r.kategorie.A?.pole ?? []).filter((c) => c.rodzaj === "trzeci" && !c.generowany).length;
    for (const kat of KATEGORIE_Z) {
      if (!r.kategorie[kat]) continue; kadr++;
      const pk = kompletyZ(r, kat), br = bramkarzeZ(kraj, pk);
      ok(pk.length === 3, `${kraj} ${kat}: ${pk.length} komplety z pola`);
      // dobrane przez grę (rezerwowy z barw / z kadry A do własnych kompletów młodzieżówki) muszą się odróżniać; pary realne — jak w źródle
      for (let i = 0; i < pk.length; i++) for (let j = i + 1; j < pk.length; j++) if (pk[i].zrodlo === "generowany" || pk[j].zrodlo === "generowany" || !!pk[i].zKadryA !== !!pk[j].zKadryA) ok(roznicaKolorow(pk[i].baza, pk[j].baza) >= 120, `${kraj} ${kat}: komplety ${pk[i].nazwa} i ${pk[j].nazwa} zlewają się`);
      ok(br.length === 3, `${kraj} ${kat}: ${br.length} bramkarskie`);
      // 2.4.0 (zgoda koordynatora 1.01.2027): dobrany przez grę bramkarski odróżnia się od KAŻDEGO kompletu z pola; prawdziwy (ze źródłem) może być podobny do jednego
      // z nich (np. Argentyna: czarny bramkarski i czarny wyjazdowy), ale do każdego kompletu z pola musi być choć jeden, który się z nim nie zlewa (Przepis 4)
      for (const b of br) for (const p of pk) { const w = roznicaKolorow(b.baza, p.baza) >= 150; if (!w && b.zrodlo === "realny") { wyjatki++; continue; } ok(w, `${kraj} ${kat}: bramkarski ${b.baza} zlewa się z ${p.nazwa}`); }
      for (const p of pk) ok(br.some((b) => roznicaKolorow(b.baza, p.baza) >= 150), `${kraj} ${kat}: żaden bramkarski nie odróżnia się od ${p.nazwa}`);
    }
  }
  console.log(`   Prawdziwe bramkarskie podobne do jednego z kompletów z pola (dopuszczone, w meczu wybierany jest inny): ${wyjatki}.`);
  await wczytajStrojeRywali();
  const gen = (KRAJE as { n: string }[]).map((k) => k.n).filter((n) => n !== "Polska");
  for (const n of gen) ok(!!strojeRywala(n, "A").trzeci, `${n}: rywal Polski bez trzeciego kompletu w generatorze`);
  console.log(`   ${kraje.length} federacji, ${kadr} kadr — każda 3 + 3. Kadry A: trzeci prawdziwy ${z3}, rezerwowy gry (barwy flagi) ${rez}.`);
  for (const k of ["Szwecja", "Kambodża", "Bahamy", "Anglia"]) { const r = (await reprezentacjaZ(k))!; console.log(`   ${k.padEnd(10)} ${kompletyZ(r, "A").map((c) => `${c.nazwa}: ${c.baza}/${c.spodenki}`).join(" · ")}`); }

  // ——— 2. wiek: tabela przypadków ———
  sek("2. Wiek: kategoria wg konfederacji i rocznika");
  const przyp: [string, string, string | undefined, string | null][] = [
    ["15.03.2010", "2026-11-10", "UEFA", "U17"], ["31.12.2009", "2026-11-10", "UEFA", "U19"], ["01.01.2008", "2026-11-10", "UEFA", "U19"],
    ["31.12.2007", "2026-11-10", "UEFA", "U21"], ["01.01.2004", "2026-11-10", "UEFA", "U21"], ["31.12.2003", "2026-11-10", "UEFA", null],
    ["01.01.2006", "2027-09-20", "UEFA", "U21"], ["31.12.2005", "2027-09-20", "UEFA", null],
    ["10.05.2008", "2026-11-10", "CAF", "U20"], ["01.01.2007", "2026-11-10", "AFC", "U20"], ["31.12.2006", "2026-11-10", "CONMEBOL", "U23"],
    ["01.01.2005", "2027-03-22", "CONCACAF", "U23"], ["31.12.2004", "2027-03-22", "OFC", null], ["01.06.2006", "2028-09-20", "CAF", "U23"],
  ];
  for (const [d, t, konf, exp] of przyp) {
    const wiek = Number(t.slice(0, 4)) - Number(d.slice(-4));
    const k = katMlodziezowa({ dataUr: d, wiek }, t, konf);
    ok(k === exp, `katMlodziezowa(${d}, ${t}, ${konf}) = ${k}, oczekiwano ${exp}`);
  }
  console.log(`   ${przyp.length} przypadków granicznych; U-23 (igrzyska): 2026/27 od ${rocznikU23(2026)}, 2028/29 od ${rocznikU23(2028)}, 2030/31 od ${rocznikU23(2030)}`);

  // ——— 3. symulacja świata: powołania obcokrajowców gry, wiek i historia ———
  sek(`3. Symulacja ${LATA} sezonów: powołania obcokrajowców gry`);
  const s: StanGry = nowaGra("Tester"); rozpocznijKariere(s, s.ligi[0].kluby[3]);
  // więcej obcokrajowców w lidze gracza (różne konfederacje, młodzi i starsi) — żeby każda ścieżka miała próbkę
  const zagr = ["Kambodża", "Bahamy", "Nigeria", "Japonia", "Brazylia", "Szwecja", "Gruzja", "Honduras", "Nowa Zelandia", "Maroko", "Ukraina", "Kolumbia"];
  let i = 0;
  for (const z of Object.values(s.zawodnicy)) {
    if (!z.klubId || s.kluby[z.klubId]?.poziom !== 1 || i >= 240) continue;
    if (i % 2 === 0) { z.kraj = zagr[(i / 2) % zagr.length]; z.umiej = Math.max(z.umiej, 60 + (i % 20)); z.wiek = 17 + (i % 16); z.dataUr = `15.0${1 + (i % 9)}.${2026 - z.wiek}`; }
    i++;
  }
  // #814: reprezentant słabej federacji w III lidze / klasie B (Bahamy, Kambodża, San Marino…) też dostaje powołanie, gdy jest przydatny
  const slabe = ["Bahamy", "Kambodża", "San Marino", "Anguilla", "Tonga", "Erytrea"]; let j = 0;
  const nizsze = new Set(s.ligi.filter((l) => /III liga|klasa B/i.test(l.nazwa)).flatMap((l) => l.kluby));
  for (const z of Object.values(s.zawodnicy)) if (z.klubId && nizsze.has(z.klubId) && j < 60) { z.kraj = slabe[j % slabe.length]; z.wiek = 19 + (j % 12); z.dataUr = `10.10.${2026 - z.wiek}`; z.umiej = Math.max(z.umiej, 45 + (j % 15)); j++; }
  const t0 = performance.now();
  for (let r = 2026; r < 2026 + LATA; r++) for (const m of [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]) {
    const d = new Date(r, m, 1); reprezentacjeDo(s, d); swiatDo(s, isoZNr(nrDnia(d)));
  }
  const sw = stanSwiata(s);
  const naKat: Record<string, number> = {}; let zle = 0;
  for (const p of sw.powolania) {
    naKat[p.kat] = (naKat[p.kat] ?? 0) + 1;
    if (p.kat === "A") continue;
    const z = s.zawodnicy[p.id]; if (!z) continue;
    const rJ = Number(p.od.slice(5, 7)) >= 7 ? Number(p.od.slice(0, 4)) : Number(p.od.slice(0, 4)) - 1;
    const rok = z.dataUr && /\d{4}$/.test(z.dataUr) ? Number(z.dataUr.slice(-4)) : Number(p.od.slice(0, 4)) - z.wiek;
    const L = p.kat === "U23" ? rocznikU23(rJ) : KADRY[p.kat as "U17"].rocznik(rJ)!;
    const konf = PO_KODZIE[p.kraj]?.konf;
    if (rok < L) { zle++; ok(false, `${z.imie} ${z.nazwisko} (${z.dataUr}) za stary na ${nazwaKraju(p.kraj)} ${p.kat} ${p.od} (rocznik od ${L})`); }
    ok(konf === "UEFA" ? ["U17", "U19", "U21"].includes(p.kat) : ["U17", "U20", "U23"].includes(p.kat), `${nazwaKraju(p.kraj)} (${konf}): kategoria ${p.kat} spoza konfederacji`);
  }
  console.log(`   ${sw.powolania.length} powołań (${Object.entries(naKat).map(([k, v]) => `${k}: ${v}`).join(", ")}), za starych: ${zle}, czas ${Math.round(performance.now() - t0)} ms`);
  ok(Object.keys(naKat).some((k) => k !== "A"), "brak powołań do kadr młodzieżowych");
  const zNizszych = sw.powolania.filter((p) => nizsze.has(s.zawodnicy[p.id]?.klubId ?? "")).length;
  console.log(`   powołani z III ligi i klasy B (słabe federacje): ${zNizszych} — np. ${sw.powolania.filter((p) => nizsze.has(s.zawodnicy[p.id]?.klubId ?? "")).slice(0, 3).map((p) => `${s.zawodnicy[p.id].nazwisko} (${s.kluby[s.zawodnicy[p.id].klubId!].nazwa}) → ${nazwaKraju(p.kraj)} ${p.kat}`).join(", ")}`);
  ok(zNizszych > 0, "nikt z III ligi / klasy B nie dostał powołania (słabe federacje)");
  // historia kariery
  let zHist = 0, mlodzHist = 0, debiutRywal = 0, turn = 0;
  for (const z of Object.values(s.zawodnicy)) {
    if (!z.kraj || z.kraj === "Polska") continue;
    for (const k of z.kadry ?? []) {
      if (!k.druzyna.startsWith(z.kraj)) continue;
      if ((k.od ?? 0) < 2026) continue; // prawdziwa historia sprzed gry (generatorKarier) — liczymy tylko dorobek z gry
      zHist++; if (/U-\d{2}$/.test(k.druzyna)) mlodzHist++;
      if (k.debiut && / vs /.test(k.debiut)) debiutRywal++;
      if (k.turnieje?.length) turn++;
      ok(k.mecze > 0 && k.gole >= 0 && k.gole <= k.mecze * 4, `${z.imie} ${z.nazwisko}: zły wpis kariery ${JSON.stringify(k)}`);
    }
    if (z.kadraStat && z.kadraStat.kraj === z.kraj && z.kadraStat.mecze > 0 && (z.kadry ?? []).some((k) => k.druzyna === z.kraj && (k.od ?? 0) >= 2026)) ok((z.kadry ?? []).some((k) => k.druzyna === z.kraj && k.mecze === z.kadraStat!.mecze), `${z.imie} ${z.nazwisko}: kadraStat ≠ historia kariery (${z.kadraStat.mecze})`);
  }
  console.log(`   historia kariery (z.kadry) obcokrajowców: ${zHist} wpisów, młodzieżowych ${mlodzHist}, debiut z rywalem ${debiutRywal}, z turniejami ${turn}`);
  ok(zHist > 0 && mlodzHist > 0, "występy w kadrach nie trafiają do historii kariery");
  const przyk = Object.values(s.zawodnicy).find((z) => (z.kadry ?? []).some((k) => k.druzyna.startsWith(z.kraj ?? "#") && /U-/.test(k.druzyna) && (k.od ?? 0) >= 2026 && !!k.debiut));
  if (przyk) console.log(`   przykład: ${przyk.imie} ${przyk.nazwisko} (${przyk.kraj}, ur. ${przyk.dataUr}) — ${(przyk.kadry ?? []).filter((k) => (k.od ?? 0) >= 2026).map((k) => `${k.druzyna}: ${k.mecze} m., ${k.gole} g., debiut ${k.debiut}`).join("; ")}`);

  // ——— 4. kalendarz klubu: Ekstraklasa, III liga, klasa B ———
  sek("4. Kalendarz kadr klubu (Ekstraklasa, III liga, klasa B)");
  const ligi = [s.ligi.find((l) => l.poziom === 1), s.ligi.find((l) => /III liga/i.test(l.nazwa)), s.ligi.find((l) => /klasa B|B klasa/i.test(l.nazwa))];
  for (const lg of ligi) {
    if (!lg) { console.log("   (brak ligi w świecie testowym)"); continue; }
    const k0 = s.mojKlub; s.mojKlub = lg.kluby[0];
    const okna = oknaKadry(s, 2026, 2026).filter((w) => w.ikona === "🌍");
    ok(okna.length === 3, `${lg.nazwa}: ${okna.length} okna FIFA zamiast 3`);
    const pauza = okna[0]?.tekst.includes("pauzuje");
    ok(pauza === (lg.poziom === 1), `${lg.nazwa}: błędna informacja o pauzie w oknie FIFA`);
    const w = wpisyKadrKalendarza(s, "2027-03-10");
    console.log(`   ${lg.nazwa.padEnd(34)} ${w.length} wpisów; okno: „${okna[0]?.tekst.slice(0, 110)}…”`);
    s.mojKlub = k0;
  }
  // powołania własnego klubu w kalendarzu i w profilu
  const pw = sw.powolania.filter((p) => s.zawodnicy[p.id]?.klubId === s.mojKlub).sort((a, b) => b.od.localeCompare(a.od))[0];
  if (pw) {
    const w = wpisyKadrKalendarza(s, pw.od);
    ok(w.some((x) => x.ikona === "🛫" && x.data === pw.od), "kalendarz nie pokazuje powołania zawodnika klubu");
    const zg = zgrupowanieZawodnika(s, s.zawodnicy[pw.id], pw.od);
    ok(!!zg, "profil: brak bieżącego zgrupowania");
    console.log(`   powołanie w kalendarzu: ${w.find((x) => x.ikona === "🛫")?.tekst}; profil: ${zg}`);
  } else console.log("   (żaden zawodnik klubu nie dostał powołania w próbce)");
  const tur = wpisyKadrKalendarza(s, "2027-12-01").filter((x) => x.ikona === "🏆");
  console.log(`   turnieje kadr A w kalendarzu (od 2027-12): ${tur.slice(0, 4).map((x) => `${x.data} ${x.tekst.slice(0, 60)}`).join(" | ")}`);
  ok(tur.length > 0, "kalendarz bez turniejów finałowych kadr A");
  // UI bez źródeł i angielskiego
  for (const x of w0(s)) ok(!/https?:|wikipedia|źródło/i.test(x.tekst), `źródło w tekście kalendarza: ${x.tekst}`);

  console.log(bledy.length ? `\nBŁĘDY (${bledy.length}):\n  ${bledy.slice(0, 40).join("\n  ")}` : "\nOK — 0 błędów");
  process.exit(bledy.length ? 1 : 0);
})();

function w0(s: StanGry) { return wpisyKadrKalendarza(s, "2027-03-10"); }
