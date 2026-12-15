// Tester awansów, spadków i baraży 2026/27 — od Ekstraklasy do klasy B/C w 16 województwach (łatka 1.6.5).
//
//   npx tsx scripts/awanse-spadki/tester.ts [--sezony 3] [--woj pomorskie,slaskie] [--sciezek N] [--szybko]
//
// Dla każdej ścieżki (województwo + podokręg + grupa) symuluje kilka sezonów silnikiem (nowaGra → nowySezon) na sztucznych
// tabelach (renoma / odwrócona / losowa) i na KAŻDEJ granicy sprawdza liczby z tabeli regulaminów (TABELA niżej + regulyZpn.ts):
//   • ligi centralne (PZPN 2026/27): Ekstraklasa 3 spadki / 2+baraż awansów, 1. Liga 3/3, 2. Liga 4–6 spadków (15.–18. + baraże),
//     IV liga → 3. Liga: mistrz + najwyżej zwycięzca baraży wicemistrzów;
//   • ligi ZPN: spadło = max(minimum regulaminu po korekcie, bilans), gdzie bilans = przybysze − awansujący wyżej (spadki zależne);
//     dla ZWERYFIKOWANYCH regulaminów (TABELA) dokładnie: przybyło z ligi niżej = mistrzowie + baraże, spadło = bazowo
//     + spadkowicze z ligi wyżej z okręgu − dodatkowi awansujący wyżej (np. PomZPN uchw. 145/Z/2025 art. 2, 6–8);
//   • przed 1. kolejką strefa spadku = liczba bazowa z regulaminu (bez „spadków zależnych” z pustych tabel lig wyżej);
//   • liczebność każdej grupy stała, kluby w swoim województwie i podokręgu, poziom klubu = szczebel;
//   • rezerwy (PZPN IX/140): nigdy dwie drużyny jednego klubu w jednej lidze, rezerwy zawsze niżej niż I zespół, najwyżej 2. Liga.
// Kod wyjścia 1 przy błędach. Wynik na konsolę (bez plików).
import { SCIEZKI } from "../../src/data/sciezki";
import type { Sciezka } from "../../src/data/kluby";
import { regulaGranicy, spadekMinEfekt, typLigi, type RegulaGranicy } from "../../src/engine/regulyZpn";
import { zpnSciezki } from "../../src/engine/zpn";
import { wojKlubu, wojSciezki, podokregLigi } from "../../src/engine/regiony";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere, strefyTabeli } from "../../src/engine/sezon";
import { SLAD_GRANIC } from "../../src/engine/generatorAwansowSpadkow/prognoza";
import { docelowaLiga } from "../../src/engine/generatorPrzynaleznosci";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const opcja = (n: string) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const SZYBKO = argv.includes("--szybko");
const SEZONY = Number(opcja("--sezony") ?? (SZYBKO ? 2 : 3));
const SCIEZEK = opcja("--sciezek") ? Number(opcja("--sciezek")) : SZYBKO ? 2 : Infinity;
const WOJ = opcja("--woj")?.split(",");

/** Tabela regulaminów ZWERYFIKOWANYCH w audycie 1.6.5 (tekst źródła przeczytany): klucz `KOD:górna>dolna`.
 *  przybywa — ilu łącznie awansuje z WSZYSTKICH grup ligi niżej do jednej grupy ligi wyżej (mistrzowie + baraże);
 *  spadekBazowy — spadają bazowo; zalezne — +1 za spadkowicza z ligi wyżej z okręgu, −1 za dodatkowy awans wyżej (baraż).
 *  przybywa −1: napływ z klas B zależy od przydziału grup B do grup A (nie w pełni w danych) — sprawdzane tylko minimum spadków. */
const TABELA: Record<string, { przybywa: number; spadekBazowy: number; zrodlo: string; podokregi?: [RegExp, { przybywa?: number; spadekBazowy: number }][] }> = {
  "POM:IV>OKR": { przybywa: 4, spadekBazowy: 3, zrodlo: "PomZPN uchw. 145/Z/2025 art. 2, 6 (3 mistrzów okręgówek + zwycięzca turnieju 3 wicemistrzów i najlepszej 3. drużyny; spadają 16.–18. ± zależne)" },
  "POM:OKR>A": { przybywa: 3, spadekBazowy: 2, zrodlo: "PomZPN uchw. 145/Z/2025 art. 3, 7 (2 mistrzów klas A + zwycięzca dwumeczu wicemistrzów; spadają 15.–16. ± zależne)" },
  "POM:A>B": { przybywa: -1, spadekBazowy: 2, zrodlo: "PomZPN uchw. 145/Z/2025 art. 4, 8 (spadają 13.–14.; Słupsk: ostatni)", podokregi: [[/Słupsk/, { spadekBazowy: 1 }]] },
  "SLA:IV>V": { przybywa: 3, spadekBazowy: 2, zrodlo: "Śl. ZPN reg. IV ligi 2026/27 § 12 (2 mistrzów V ligi + zwycięzca dwumeczu wicemistrzów; spadają 17.–18., o 1 mniej przy awansie wicemistrza IV ligi)" },
  "LUBL:IV>OKR": { przybywa: 5, spadekBazowy: 4, zrodlo: "LZPN zał. 7 2026/27 pkt 2 (4 mistrzów okręgówek + zwycięzca baraży wicemistrzów; spadają 13.–16., najwyżej sklasyfikowany spadkowicz utrzymuje się przy awansie wicemistrza)" },
};

function mulberry32(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const kolejnosc = (s: StanGry, ids: string[], se: number, rnd: () => number): string[] => {
  const r = [...ids];
  if (se % 3 === 0) return r.sort((a, b) => (s.kluby[b]?.renoma ?? 0) - (s.kluby[a]?.renoma ?? 0));
  if (se % 3 === 1) return r.sort((a, b) => (s.kluby[a]?.renoma ?? 0) - (s.kluby[b]?.renoma ?? 0));
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r;
};
const klucz = (s: StanGry, i: number) => `${zpnSciezki(s.sciezka).kod}:${typLigi(s.ligi[i].nazwa)}>${typLigi(s.ligi[i + 1].nazwa)}`;
const wpisTabeli = (s: StanGry, i: number) => { const w = TABELA[klucz(s, i)]; if (!w) return null; const p = w.podokregi?.find(([re]) => re.test(s.sciezka ?? ""))?.[1]; return { ...w, ...p }; };

const st = { sciezek: 0, sezonow: 0, granic: 0, zweryfikowane: 0, zalezne: 0, zmniejszone: 0, baraze: 0 };

function rezerwy(s: StanGry, tag: string, out: string[]) {
  for (const l of s.ligi) {
    const rodzic = new Map<string, string>();
    for (const id of l.kluby) {
      const k = s.kluby[id]; if (!k) continue;
      const r = k.rezerwaDla ?? id;
      if (rodzic.has(r)) out.push(`${tag}: ${l.nazwa} — dwie drużyny jednego klubu: ${s.kluby[rodzic.get(r)!]?.nazwa} i ${k.nazwa}`);
      rodzic.set(r, id);
      if (k.rezerwaDla) {
        const p = s.kluby[k.rezerwaDla];
        if (l.poziom <= 2) out.push(`${tag}: rezerwy ${k.nazwa} w ${l.nazwa} (PZPN: najwyżej 2. Liga)`);
        if (p && !p.pozaPiramida && p.poziom >= k.poziom) out.push(`${tag}: rezerwy ${k.nazwa} (poziom ${k.poziom}) nie niżej niż I zespół ${p.nazwa} (poziom ${p.poziom})`);
      }
    }
  }
}

function strefyStartowe(s: StanGry, out: string[]) {
  // przed 1. kolejką: strefa spadku = bazowa liczba z regulaminu (minimum / tabela), nie prognoza z pustych tabel lig wyżej
  for (let i = 4; i + 1 < s.ligi.length; i++) {
    const r = regulaGranicy(s, i); if (!r) continue;
    const z = strefyTabeli(s, i + 1, s.ligi[i].kluby.length);
    const w = wpisTabeli(s, i);
    if (w && w.przybywa >= 0 && z.spadek !== w.spadekBazowy) out.push(`start: ${s.ligi[i].nazwa} — strefa spadku ${z.spadek}, regulamin bazowo ${w.spadekBazowy} (${w.zrodlo})`);
    if (r.uzupelnienie !== "utrzymanie" && z.spadek < r.spadekMin) out.push(`start: ${s.ligi[i].nazwa} — strefa spadku ${z.spadek} < minimum ${r.spadekMin}`);
  }
  const z3 = strefyTabeli(s, 4, s.ligi[3].kluby.length);
  if (/3\.? ?Liga/.test(s.ligi[3].nazwa) && z3.spadek !== 4) out.push(`start: ${s.ligi[3].nazwa} — strefa spadku ${z3.spadek}, bazowo 4 (15.–18.)`);
}

function symuluj(sc: Sciezka, ziarno: number): string[] {
  const out: string[] = [];
  const orygR = Math.random; const rnd = mulberry32(ziarno); Math.random = rnd;
  const log = console.log, warn = console.warn; console.log = () => {}; console.warn = () => {};
  try {
    const s = nowaGra("Tester awansów", sc);
    rozpocznijKariere(s, s.ligi[s.ligi.length - 1].kluby[0]);
    const woj = wojSciezki(sc.nazwa);
    strefyStartowe(s, out);
    let start = s.ligi.map((l) => l.kluby.length);
    for (let se = 0; se < SEZONY; se++) {
      const tag = `sezon ${se + 1}`;
      const porz = s.ligi.map((l) => kolejnosc(s, l.kluby, se, rnd));
      s.ligi.forEach((l, li) => { const rank = new Map(porz[li].map((id, k) => [id, k])); l.wyniki = l.terminarz.map((k) => k.map(([dom, gosc]) => (rank.get(dom)! < rank.get(gosc)! ? { dom, gosc, gd: 2, gg: 0 } : { dom, gosc, gd: 0, gg: 2 }))); });
      s.kolejka = Math.max(...s.ligi.map((l) => l.terminarz.length)); s.koniecSezonu = true; s.zwolniony = false;
      const przed = s.ligi.map((l) => tabelaLigi(s, l).map((x) => x.klubId));
      const reg = s.ligi.map((_, i) => (i >= 4 && i + 1 < s.ligi.length ? regulaGranicy(s, i) : null));
      const tab = s.ligi.map((_, i) => (i >= 4 && i + 1 < s.ligi.length ? wpisTabeli(s, i) : null));
      SLAD_GRANIC.wlaczony = true; SLAD_GRANIC.wpisy = [];
      try { nowySezon(s); } finally { SLAD_GRANIC.wlaczony = false; }
      st.sezonow++;
      if (s.ligi.length !== przed.length) { start = s.ligi.map((l) => l.kluby.length); continue; } // reforma struktury (PKR 2027/28)
      const slad = new Map(SLAD_GRANIC.wpisy.map((w) => [w.i, w]));
      // liczebność, duplikaty, poziom, województwo/podokręg, rezerwy
      s.ligi.forEach((l, i) => { if (l.kluby.length !== start[i]) out.push(`${tag}: ${l.nazwa} — liczebność ${start[i]} → ${l.kluby.length}`); });
      const wsz = s.ligi.flatMap((l) => l.kluby); const dup = wsz.filter((x, i) => wsz.indexOf(x) !== i);
      if (dup.length) out.push(`${tag}: klub w dwóch ligach (${dup.slice(0, 3).map((x) => s.kluby[x]?.nazwa).join(", ")})`);
      s.ligi.forEach((l, i) => l.kluby.forEach((id) => { const k = s.kluby[id]; if (k && k.poziom !== i + 1) out.push(`${tag}: ${k.nazwa} — poziom ${k.poziom} w lidze ${i + 1}. szczebla`); }));
      for (const l of s.ligi) {
        if (l.poziom < 5) continue;
        for (const id of l.kluby) {
          const k = s.kluby[id]; if (!k) continue;
          const wk = wojKlubu(k);
          if (woj && wk && wk !== woj) { out.push(`${tag}: ${k.nazwa} (woj. ${wk}) w ${l.nazwa}`); continue; }
          if (l.poziom < 7 || k.rezerwaDla || s.ligi.some((x) => typLigi(x.nazwa) === "V" && /podkarpack/i.test(x.nazwa))) continue;
          const d = docelowaLiga(k, l.poziom); const a = d && podokregLigi(d.nazwa), b = podokregLigi(l.nazwa);
          if (a && b && a !== b) out.push(`${tag}: ${k.nazwa} — gra w ${l.nazwa}, a przynależy do podokręgu ${a} (${d!.nazwa})`);
        }
      }
      rezerwy(s, tag, out);
      // granice
      for (let i = 0; i + 1 < s.ligi.length; i++) {
        const sl = slad.get(i); if (!sl) continue;
        st.granic++;
        const nG = s.ligi[i].nazwa;
        if (sl.barazAwans) st.baraze++;
        if (i === 0 && /Ekstraklasa/.test(nG)) { if (sl.spadek !== 3) out.push(`${tag}: Ekstraklasa — spadło ${sl.spadek}, regulamin 3 (16.–18.)`); if (sl.awans !== 3) out.push(`${tag}: z 1. Ligi awansowało ${sl.awans}, regulamin 2 + zwycięzca baraży 3.–6.`); continue; }
        if (i === 1 && /1\.? ?Liga/.test(nG)) { if (sl.spadek !== 3) out.push(`${tag}: 1. Liga — spadło ${sl.spadek}, regulamin 3`); if (sl.awans !== 3) out.push(`${tag}: z 2. Ligi awansowało ${sl.awans}, regulamin 2 + baraż 3.–6.`); continue; }
        if (i === 2 && /2\.? ?Liga/.test(nG)) { if (sl.spadek < 4 || sl.spadek > 6) out.push(`${tag}: 2. Liga — spadło ${sl.spadek}, regulamin 15.–18. + najwyżej 2 przegrani baraży (13.–14.)`); if (sl.awans + sl.wirtualni !== sl.spadek) out.push(`${tag}: 2. Liga — awansowało z 3. Ligi ${sl.awans + sl.wirtualni} ≠ spadło ${sl.spadek}`); continue; }
        if (i === 3 && /3\.? ?Liga/.test(nG)) { if (sl.awans < 1 || sl.awans > 2) out.push(`${tag}: z IV ligi do 3. Ligi awansowało ${sl.awans} (VI/85: mistrz + najwyżej zwycięzca baraży)`); continue; }
        const r: RegulaGranicy | null = reg[i]; if (!r) continue;
        // spadki zależne: bilans = przybysze − awansujący wyżej; minimum regulaminu po korekcie (PomZPN: mniej przy awansie przez baraż)
        const wycof = sl.wycofani && !/klasa (a|b|c)\b/i.test(nG) ? sl.wycofani : 0;
        const bilans = sl.awans + sl.wirtualni + sl.uratowani + sl.zGory - sl.wGore - wycof;
        const minEf = spadekMinEfekt(s, i, r, sl.wGore);
        if (minEf < r.spadekMin) st.zmniejszone++;
        if (sl.spadek > r.spadekMin) st.zalezne++;
        if (r.uzupelnienie !== "utrzymanie" && r.baraz?.vsWyzsza !== "pierwszySpadkowy" && sl.spadek < minEf) out.push(`${tag}: ${nG} — spadło ${sl.spadek} < minimum ${minEf}`);
        if (!sl.wycofani && !sl.uratowani && r.uzupelnienie !== "utrzymanie" && bilans >= minEf && bilans <= s.ligi[i].kluby.length - 2 && sl.spadek !== bilans)
          out.push(`${tag}: ${nG} — spadło ${sl.spadek}, a bilans (przybysze − awanse wyżej) daje ${bilans} [ślad ${JSON.stringify(sl)}]`);
        const t = tab[i]; if (!t) continue;
        // regulamin zweryfikowany: przybywa dokładnie tylu (+ dodatkowi za zwolnione miejsca), spadek = bazowo + z góry − dodatkowe awanse wyżej
        st.zweryfikowane++;
        const bazowyAwans = i === 4 ? 1 : (reg[i - 1]?.awans ?? sl.wGore);
        const oczekSpadek = t.spadekBazowy + sl.zGory - Math.max(0, sl.wGore - bazowyAwans);
        const przybylo = sl.awans + sl.wirtualni;
        if (t.przybywa >= 0 && !sl.wycofani && przybylo !== t.przybywa) out.push(`${tag}: ${s.ligi[i + 1].nazwa} → ${nG} — awansowało łącznie ${przybylo}, regulamin ${t.przybywa} (${t.zrodlo}) [ślad ${JSON.stringify(sl)}]`);
        if (t.przybywa >= 0 && !sl.wycofani && !sl.uratowani && oczekSpadek >= 0 && oczekSpadek <= s.ligi[i].kluby.length - 2 && przybylo === t.przybywa && sl.spadek !== oczekSpadek)
          out.push(`${tag}: ${nG} — spadło ${sl.spadek}, regulamin: ${t.spadekBazowy} + ${sl.zGory} z ligi wyżej − ${Math.max(0, sl.wGore - bazowyAwans)} dodatkowy awans wyżej = ${oczekSpadek} (${t.zrodlo})`);
      }
      start = s.ligi.map((l) => l.kluby.length);
    }
  } catch (e) { out.push(`wyjątek: ${(e as Error).stack?.split("\n").slice(0, 3).join(" | ")}`); }
  finally { Math.random = orygR; console.log = log; console.warn = warn; }
  return out;
}

const bledy: string[] = [];
const sciezki = SCIEZKI.filter((sc) => wojSciezki(sc.nazwa) && (!WOJ || WOJ.some((w) => (wojSciezki(sc.nazwa) ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/[- ]/g, "").includes(w.replace(/[-_ ]/g, "")))));
const poWoj = new Map<string, Sciezka[]>();
for (const sc of sciezki) { const w = wojSciezki(sc.nazwa)!; poWoj.set(w, [...(poWoj.get(w) ?? []), sc]); }
const t0 = Date.now();
for (const [w, lista] of poWoj) {
  let n = 0;
  for (const sc of lista.slice(0, SCIEZEK)) {
    st.sciezek++;
    const b = symuluj(sc, 1650 + n++);
    for (const x of b) bledy.push(`${sc.nazwa}: ${x}`);
  }
  console.log(`${w}: ${Math.min(lista.length, SCIEZEK)} ścieżek, błędów ${bledy.filter((x) => lista.some((sc) => x.startsWith(sc.nazwa + ":"))).length}`);
}
console.log(`\nŚcieżek ${st.sciezek}, sezonów ${st.sezonow}, granic ${st.granic} (zweryfikowanych z tabelą ${st.zweryfikowane}); spadki zależne ${st.zalezne}×, minimum zmniejszone przez awans barażowy ${st.zmniejszone}×, baraże o awans ${st.baraze}× — ${((Date.now() - t0) / 1000).toFixed(0)} s`);
const uniq = [...new Set(bledy)];
if (uniq.length) { console.log(`\nBŁĘDY (${uniq.length}):`); for (const b of uniq.slice(0, 80)) console.log(" ✗ " + b); process.exit(1); }
console.log("OK — wszystkie granice zgodne z regulaminami 2026/27.");
