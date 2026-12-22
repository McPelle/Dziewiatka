// Tester regulaminów ZPN 2026/27 w silniku — spójność STREF TABELI, PRZEJŚĆ MIĘDZY SEZONAMI i OPISU „Zasady ligi”
// dla wszystkich 16 województw (od IV ligi do najniższej klasy, łącznie z awansem z IV ligi do grup 3. Ligi).
//
//   npx tsx scripts/regulaminy-zpn/tester.ts [katalog] [--sezony 3] [--woj dolnoslaskie,slaskie] [--sciezek N] [--szybko]
//
// Dla każdej ścieżki (województwo + podokręg + grupa) symuluje 2–3 sezony silnikiem gry (nowaGra → nowySezon) na sztucznych
// tabelach (kolejność wg renomy / odwrócona / losowa — każda kombinacja dochodzi do skrajnych przypadków spadków zależnych)
// i sprawdza na KAŻDEJ granicy od 3. Ligi w dół:
//   1. awanse: drużyny ze strefy „awans” tabeli (strefyTabeli) awansują; awansów bezpośrednich = regulamin (awans),
//      awansów łącznie ≤ regulamin + baraż + dodatkowe miejsca ze spadków zależnych;
//   2. spadki: spadło ≥ minimum regulaminu; liczba spadkowiczów = prognoza (prognozaSpadkow — z tabel lig wyżej, ta sama, którą
//      pokazuje tabela w trakcie sezonu) — rozbieżność tylko po barażach/wycofaniach; nikt nie spada z górnej połowy;
//   3. 3. Liga ← IV liga: 1 mistrz bezpośrednio + co najwyżej zwycięzca baraży wicemistrzów 4 województw grupy (VI/85),
//      grupa 3. Ligi wg przydziału województw (VI/78);
//   4. liczebność KAŻDEJ grupy stała przez wszystkie sezony; brak duplikatów; poziom klubu = szczebel ligi;
//   5. kluby zostają w swoim województwie i podokręgu (przynależność terytorialna: generatorPrzynaleznosci → docelowaLiga);
//   6. opis „Zasady ligi” (przepisyLigi — to, co widzi gracz) zgodny z regułą: liczba awansów bezpośrednich i minimum spadków
//      w tekście = regulamin, baraż w opisie ⇔ baraż w regule, tekst bez źródeł.
// Wynik: konsola + <katalog>/raport.md + <katalog>/wynik.json. Kod wyjścia 1 przy błędach.
import * as fs from "fs";
import * as path from "path";
import { SCIEZKI } from "../../src/data/sciezki";
import type { Sciezka } from "../../src/data/kluby";
import { regulaGranicy, typLigi } from "../../src/engine/regulyZpn";
import { wojKlubu, wojLigi, wojSciezki, podokregLigi } from "../../src/engine/regiony";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere, strefyTabeli } from "../../src/engine/sezon";
import { przepisyLigi, grupaIIILigi } from "../../src/engine/generatorAwansowSpadkow";
import { prognozaGranic, SLAD_GRANIC } from "../../src/engine/generatorAwansowSpadkow/prognoza";
import { docelowaLiga } from "../../src/engine/generatorPrzynaleznosci";
import { GRUPA_OKREGOWKI, jestVLigaPkr, nazwaOkregowki, nazwaVLigi, okregowkaKlubuPkr } from "../../src/engine/przepisyPzpn/reformaPkr";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const opcja = (n: string) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const Z_WART = new Set(["--sezony", "--woj", "--sciezek", "--sciezka"]);
const WYJ = path.resolve(argv.find((a, i) => !a.startsWith("--") && !Z_WART.has(argv[i - 1])) ?? "regulaminy-wynik");
const SZYBKO = argv.includes("--szybko");
const SEZONY = Number(opcja("--sezony") ?? (SZYBKO ? 2 : 3));
const SCIEZEK = opcja("--sciezek") ? Number(opcja("--sciezek")) : SZYBKO ? 2 : Infinity;
const TYLKO = opcja("--woj")?.split(",");
const SCIEZKA = opcja("--sciezka"); // tylko ścieżki o nazwie zawierającej tekst (to samo ziarno co w pełnym przebiegu)
fs.mkdirSync(WYJ, { recursive: true });

const WOJ16: [string, string][] = [["dolnoslaskie", "dolnośląskie"], ["kujawsko-pomorskie", "kujawsko-pomorskie"], ["lubelskie", "lubelskie"], ["lubuskie", "lubuskie"],
  ["lodzkie", "łódzkie"], ["malopolskie", "małopolskie"], ["mazowieckie", "mazowieckie"], ["opolskie", "opolskie"], ["podkarpackie", "podkarpackie"], ["podlaskie", "podlaskie"],
  ["pomorskie", "pomorskie"], ["slaskie", "śląskie"], ["swietokrzyskie", "świętokrzyskie"], ["warminsko-mazurskie", "warmińsko-mazurskie"], ["wielkopolskie", "wielkopolskie"], ["zachodniopomorskie", "zachodniopomorskie"]];

interface Stat { maxAwansow: number; strefaAwansuPelna: number; wejscieBaraze: number; strefaRezerw: number; granic: number; awansOk: number; spadekRowny: number; spadekPrognoza: number; spadekZalezny: number; baraze: number; inneGrupyPodokregu: number; bezPrzynaleznosci: number; spadekZPolowy: number; reformy?: number }
const nowaStat = (): Stat => ({ maxAwansow: 0, strefaAwansuPelna: 0, wejscieBaraze: 0, strefaRezerw: 0, granic: 0, awansOk: 0, spadekRowny: 0, spadekPrognoza: 0, spadekZalezny: 0, baraze: 0, inneGrupyPodokregu: 0, bezPrzynaleznosci: 0, spadekZPolowy: 0 });
const bledy: string[] = [];
const uwagi: string[] = [];
const statWoj = new Map<string, Stat>();
const rozbieznosci: string[] = []; // prognoza ≠ wynik (do raportu — rozbieżność dopuszczalna po barażach/wycofaniach)

// ——— 1) opis „Zasady ligi” vs reguła (wszystkie ścieżki, bez symulacji) ———
let opisow = 0;
const ZNACZNIKI = /https?:|www\.|§|uchwał|art\.\s*\d|źródł|regiowyniki|90minut|wikipedi|zał\.\s*\d/i;
for (const [klucz, woj] of WOJ16) {
  if (TYLKO && !TYLKO.includes(klucz)) continue;
  for (const sc of SCIEZKI.filter((x) => wojSciezki(x.nazwa) === woj)) {
    const st = { ligi: sc.ligi.map((l, i) => ({ nazwa: l.nazwa, poziom: i + 1, kluby: l.kluby.map((k) => k.nazwa), terminarz: [], wyniki: [] })), sciezka: sc.nazwa, kluby: {}, wymiana: sc.wymiana } as unknown as StanGry;
    for (let p = 5; p <= sc.ligi.length; p++) {
      opisow++;
      const pr = przepisyLigi(st, p);
      const tekst = [...pr.awans, ...pr.spadek, ...pr.baraze.oAwans.flatMap((e) => [e.etap, e.uczestnicy, e.gospodarz, e.remis]), ...pr.baraze.oUtrzymanie.flatMap((e) => [e.etap, e.uczestnicy])].join(" ");
      if (ZNACZNIKI.test(tekst)) bledy.push(`${sc.nazwa} — ${pr.nazwa}: opis dla gracza ze znacznikiem źródła: „${ZNACZNIKI.exec(tekst)![0]}”`);
      const rG = p >= 6 ? regulaGranicy(st, p - 2) : null, rD = p < sc.ligi.length ? regulaGranicy(st, p - 1) : null;
      const n = sc.ligi[p - 1].rozmiar ?? sc.ligi[p - 1].kluby.length;
      const z = strefyTabeli(st, p, n);
      if (p === 5) { // IV liga → 3. Liga
        if (z.awans !== 1 || !z.barazA || z.barazA[0] !== 2) bledy.push(`${sc.nazwa} — ${pr.nazwa}: strefy IV ligi (awans ${z.awans}, baraż ${z.barazA}) ≠ VI/85 (1. awans, 2. baraż)`);
        const g = grupaIIILigi(woj); if (g && !pr.awans.join(" ").includes(`gr. ${g}`)) bledy.push(`${sc.nazwa} — ${pr.nazwa}: opis nie wskazuje grupy ${g} 3. Ligi`);
      } else if (rG) {
        if (z.awans !== rG.awans) bledy.push(`${sc.nazwa} — ${pr.nazwa}: strefa awansu ${z.awans} ≠ regulamin ${rG.awans}`);
        const opisAw = pr.awans.join(" ");
        const oczek = rG.awans === 1 ? /awansuje bezpośrednio mistrz/ : rG.awans ? new RegExp(`miejsc 1\\.–${rG.awans}\\.`) : /grupa finałowa albo baraż/;
        if (!oczek.test(opisAw)) bledy.push(`${sc.nazwa} — ${pr.nazwa}: opis awansu nie mówi o ${rG.awans} awansach bezpośrednich: „${opisAw.slice(0, 120)}”`);
        if (!!rG.baraz !== !!pr.baraze.oAwans.length) bledy.push(`${sc.nazwa} — ${pr.nazwa}: baraż o awans w regule ${rG.baraz ? "jest" : "brak"}, w opisie ${pr.baraze.oAwans.length ? "jest" : "brak"}`);
        if (rG.baraz && !z.barazA) bledy.push(`${sc.nazwa} — ${pr.nazwa}: baraż o awans w regule, brak strefy barażu w tabeli`);
      }
      if (rD) {
        const opisSp = pr.spadek[0] ?? "";
        const k = rD.spadekMin;
        const ut = rD.uzupelnienie === "utrzymanie" || !!rD.zmniejszaAwansWyzej; // opis „bazowo” (PomZPN: mniej przy awansie przez baraż)
        const oczek = k === 0 ? /tylko wtedy, gdy z ligi wyżej spadnie więcej/ : k === 1 ? (ut ? /bazowo ostatnia/ : /co najmniej ostatnia/) : new RegExp(`${ut ? "bazowo" : "co najmniej"} ${k} ostatnie`);
        if (!oczek.test(opisSp)) bledy.push(`${sc.nazwa} — ${pr.nazwa}: opis spadku nie mówi o minimum ${k}: „${opisSp.slice(0, 120)}”`);
        if (z.spadek < k && rD.uzupelnienie !== "utrzymanie" && !rD.zmniejszaAwansWyzej) bledy.push(`${sc.nazwa} — ${pr.nazwa}: strefa spadku ${z.spadek} < minimum regulaminu ${k}`);
        if (rD.baraz?.vsWyzsza && !z.barazU) bledy.push(`${sc.nazwa} — ${pr.nazwa}: baraż z ligą niższą w regule, brak strefy baraż o utrzymanie`);
      } else if (p < sc.ligi.length) bledy.push(`${sc.nazwa}: brak reguły ZPN granicy ${sc.ligi[p - 1].nazwa} → ${sc.ligi[p].nazwa}`);
    }
  }
}

// ——— 2) symulacja sezonów ———
function mulberry32(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const kolejnosc = (s: StanGry, ids: string[], se: number, rnd: () => number): string[] => {
  const r = [...ids];
  if (se % 3 === 0) return r.sort((a, b) => (s.kluby[b]?.renoma ?? 0) - (s.kluby[a]?.renoma ?? 0));
  if (se % 3 === 1) return r.sort((a, b) => (s.kluby[a]?.renoma ?? 0) - (s.kluby[b]?.renoma ?? 0));
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r;
};
const podokreg = (nazwa: string) => podokregLigi(nazwa) ?? "";

function symuluj(sc: Sciezka, ziarno: number, st: Stat): string[] {
  const out: string[] = [];
  const orygR = Math.random; const rnd = mulberry32(ziarno); Math.random = rnd;
  const log = console.log, warn = console.warn; console.log = () => {}; console.warn = () => {};
  try {
    const s = nowaGra("Tester regulaminów", sc);
    rozpocznijKariere(s, s.ligi[s.ligi.length - 1].kluby[0]);
    const wojS = wojSciezki(sc.nazwa);
    let start = s.ligi.map((l) => l.kluby.length);
    for (let se = 0; se < SEZONY; se++) {
      const tag = `sezon ${se + 1}`;
      const porz = s.ligi.map((l) => kolejnosc(s, l.kluby, se, rnd));
      s.ligi.forEach((l, li) => { const rank = new Map(porz[li].map((id, k) => [id, k])); l.wyniki = l.terminarz.map((k) => k.map(([dom, gosc]) => (rank.get(dom)! < rank.get(gosc)! ? { dom, gosc, gd: 2, gg: 0 } : { dom, gosc, gd: 0, gg: 2 }))); });
      s.kolejka = Math.max(...s.ligi.map((l) => l.terminarz.length)); s.koniecSezonu = true; s.zwolniony = false;
      const przed = s.ligi.map((l) => tabelaLigi(s, l).map((x) => x.klubId));
      const strefy = s.ligi.map((l, i) => strefyTabeli(s, i + 1, l.kluby.length));
      const progG = prognozaGranic(s, przed);
      const prog = progG.map((g) => g?.spadek ?? 0);
      const reg = s.ligi.map((_, i) => (i >= 4 && i + 1 < s.ligi.length ? regulaGranicy(s, i) : null));
      const poziomPrzed = new Map(Object.values(s.kluby).map((k) => [k.id, k.poziom]));
      SLAD_GRANIC.wlaczony = true; SLAD_GRANIC.wpisy = [];
      try { nowySezon(s); } finally { SLAD_GRANIC.wlaczony = false; }
      const slad = new Map(SLAD_GRANIC.wpisy.map((w) => [w.i, w]));
      const po = s.ligi.map((l) => new Set(l.kluby));
      // zmiana struktury rozgrywek (reforma ZPN, np. V liga na Podkarpaciu od 2027/28 — engine/przepisyPzpn/reformaPkr.ts):
      // sezon przejściowy rozlicza zał. regulaminu o reformie (tester scripts/przepisy-pzpn), tu — liczebności od nowa
      if (s.ligi.length !== przed.length) { start = s.ligi.map((l) => l.kluby.length); st.reformy = (st.reformy ?? 0) + 1; continue; }
      // 4) liczebność, duplikaty, poziom
      s.ligi.forEach((l, i) => { if (l.kluby.length !== start[i]) out.push(`${tag}: ${l.nazwa} — liczebność ${start[i]} → ${l.kluby.length}`); });
      const wsz = s.ligi.flatMap((l) => l.kluby); const dup = wsz.filter((x, i) => wsz.indexOf(x) !== i);
      if (dup.length) out.push(`${tag}: klub w dwóch ligach (${dup.slice(0, 3).map((x) => s.kluby[x]?.nazwa).join(", ")})`);
      s.ligi.forEach((l, i) => l.kluby.forEach((id) => { const k = s.kluby[id]; if (k && k.poziom !== i + 1) out.push(`${tag}: ${k.nazwa} — poziom ${k.poziom} w lidze ${i + 1}. szczebla`); }));
      // 5) województwo i podokręg
      for (const l of s.ligi) {
        if (l.poziom < 5) continue;
        for (const id of l.kluby) {
          const k = s.kluby[id]; if (!k) continue;
          const wk = wojKlubu(k);
          if (wojS && wk && wk !== wojS) { out.push(`${tag}: ${k.nazwa} (woj. ${wk}) w ${l.nazwa}`); continue; }
          if (l.poziom < 6 || k.rezerwaDla) continue;
          // Podkarpacie od 2027/28: V liga wstawiona nad okręgówki — linia klubu z danych 2026/27 przesunięta o szczebel
          const vPkr = s.ligi.some((x) => jestVLigaPkr(x.nazwa));
          if (vPkr && l.poziom <= 7) { const o = okregowkaKlubuPkr(k); if (o && (l.poziom === 6 ? nazwaVLigi(GRUPA_OKREGOWKI[o]) : nazwaOkregowki(o)) === l.nazwa) continue; }
          const d = docelowaLiga(k, vPkr && l.poziom > 7 ? l.poziom - 1 : l.poziom);
          if (!d) { st.bezPrzynaleznosci++; continue; }
          if (d.nazwa === l.nazwa) continue;
          if (podokreg(d.nazwa) && podokreg(l.nazwa) && podokreg(d.nazwa) !== podokreg(l.nazwa)) out.push(`${tag}: ${k.nazwa} — gra w ${l.nazwa}, a przynależy do podokręgu ${podokreg(d.nazwa)} (${d.nazwa})`);
          else st.inneGrupyPodokregu++;
        }
      }
      // 1–3) granice
      for (let i = 3; i + 1 < s.ligi.length; i++) {
        const gora = przed[i], dol = przed[i + 1];
        const aw = dol.filter((id) => po[i].has(id) || (po[i - 1]?.has(id) ?? false));
        const spadli = gora.filter((id) => !po[i].has(id) && !po[i - 1]?.has(id) && (s.kluby[id]?.poziom ?? 0) > i + 1 && !s.kluby[id]?.wycofany);
        const nazwaD = s.ligi[i + 1].nazwa, nazwaG = s.ligi[i].nazwa;
        // uprawnieni do awansu jak w silniku: rezerwy najwyżej klasę niżej niż I zespół (poziom I zespołu w chwili rozliczenia granicy)
        // (silnik idzie od góry: ruch I zespołu na granicy j < i jest już zastosowany — spadek na granicy przed−1, awans na przed−2)
        const wChwili = (id: string): number => { const b = s.kluby[id]?.poziom ?? 99, a = poziomPrzed.get(id) ?? b; return (b > a && a - 1 < i) || (b < a && a - 2 < i) ? b : a; };
        // IX/140 § 18 ust. 1: w danej klasie tylko jedna drużyna klubu — rezerwy nie awansują do klasy, w której (po przejściu) gra zespół
        // tego klubu wyższego stopnia (I zespół albo rezerwy z niższym numerem: „II” wobec „III”); miejsce przechodzi na kolejną drużynę
        const nrZesp = (n: string) => ({ II: 2, III: 3, IV: 4, V: 5 } as Record<string, number>)[/\s(II|III|IV|V)(\s|$)/.exec(n)?.[1] ?? "II"] ?? 2;
        const wyzszyWKlasie = (k: { id: string; nazwa: string; rezerwaDla?: string }) => [...po[i]].some((x) => { const o = s.kluby[x]; return !!o && x !== k.id && o.rezerwaDla === k.rezerwaDla && nrZesp(o.nazwa) < nrZesp(k.nazwa); });
        const elig = dol.filter((id) => { const k = s.kluby[id]; return !(k?.rezerwaDla && ((i + 1) <= wChwili(k.rezerwaDla) || i + 1 <= 2 || wyzszyWKlasie(k))); });
        st.granic++;
        if (i === 3) { // IV liga → 3. Liga (VI/85)
          if (aw.length < 1 && elig.length) out.push(`${tag}: ${nazwaD} — mistrz nie awansował do 3. Ligi`);
          if (aw.length > 2) out.push(`${tag}: ${nazwaD} — ${aw.length} awansów do 3. Ligi (VI/85: mistrz + najwyżej zwycięzca baraży)`);
          const g = grupaIIILigi(wojS ?? ""); const gN = /gr\.?\s*(IV|III|II|I)\b/.exec(nazwaG)?.[1];
          if (g && gN && ({ I: 1, II: 2, III: 3, IV: 4 } as Record<string, number>)[gN] !== g) out.push(`${tag}: ${wojS} w 3. Lidze gr. ${gN}, VI/78: gr. ${g}`);
          if (aw.length === 2) st.baraze++;
          st.awansOk++;
          continue;
        }
        const r = reg[i]; if (!r) { out.push(`${tag}: brak reguły ${nazwaG} → ${nazwaD}`); continue; }
        const zD = strefy[i + 1], zG = strefy[i];
        // 1) awanse
        const strefaAw = elig.slice(0, r.awans).filter((id) => !s.kluby[id]?.wycofany && wsz.includes(id)); // awans bezpośredni z regulaminu — pewny
        if (elig.slice(0, zD.awans).every((id) => aw.includes(id) || s.kluby[id]?.wycofany)) st.strefaAwansuPelna++;
        // strefa w tabeli (z pominięciem rezerw) = te same drużyny co lista uprawnionych
        const zTabeli = dol.filter((_, k) => { const pom = zD.pomin ?? []; return !pom.includes(k + 1) && k - pom.filter((m) => m <= k).length < zD.awans; });
        const roznica = zTabeli.filter((id) => !elig.slice(0, zD.awans).includes(id));
        if (roznica.length) st.strefaRezerw++;
        const nieAw = strefaAw.filter((id) => !aw.includes(id));
        if (nieAw.length) out.push(`${tag}: ${nazwaD} — miejsce premiowane awansem (1.–${r.awans}.) bez awansu: ${nieAw.map((id) => `${s.kluby[id]?.nazwa} (${dol.indexOf(id) + 1}.)`).join(", ")}`);
        else st.awansOk++;
        // awanse = regulamin + baraż + dodatkowe miejsca ze spadków zależnych (minimum spadków z ligi wyżej większe niż bilans) — wg śladu
        // rozliczenia silnika; + przesunięte rezerwy (IX/140 § 2: rezerwy schodzą klasę niżej, gdy I zespół spadnie do ich klasy —
        // każde zwolnione miejsce zajmuje kolejna drużyna ligi niżej; co najmniej 1 na przesunięcie z ligi wyżej)
        const sl0 = slad.get(i);
        const przesRez = spadli.filter((id) => { const k = s.kluby[id]; return !!k?.rezerwaDla && (s.kluby[k.rezerwaDla]?.poziom ?? 99) <= i + 1; }).length;
        const limitAw = sl0 ? Math.max(sl0.awans, r.awans + (r.baraz?.awansuje ?? 0)) + Math.max(1, przesRez) : r.awans + (r.baraz?.awansuje ?? 0) + Math.max(0, spadli.length - r.spadekMin) + 2;
        if (sl0 && sl0.awans > r.awans + (r.baraz?.awansuje ?? 0)) st.maxAwansow = Math.max(st.maxAwansow, sl0.awans);
        if (aw.length > limitAw) out.push(`${tag}: ${nazwaD} — ${aw.length} awansów (${aw.map((id) => `${s.kluby[id]?.nazwa} ${dol.indexOf(id) + 1}.`).join(", ")}) > regulamin ${r.awans}${r.baraz ? ` + baraż ${r.baraz.awansuje}` : ""} + miejsca ze spadków zależnych; spadło ${spadli.length}, ślad ${JSON.stringify(slad.get(i))}`);
        if (r.baraz) st.baraze++;
        // 2) spadki
        const minEf = r.zmniejszaAwansWyzej && sl0 ? Math.max(0, r.spadekMin - Math.max(0, sl0.wGore - (i === 4 ? 1 : reg[i - 1]?.awans ?? sl0.wGore))) : r.spadekMin; // PomZPN art. 6–8
        // minimum spadków liczy także drużyny wycofane po sezonie (zdegradowane — w `spadli` pominięte, bo nie grają w lidze niżej)
        const spadliZWycof = gora.filter((id) => !po[i].has(id) && !po[i - 1]?.has(id) && (s.kluby[id]?.poziom ?? 0) > i + 1).length;
        if (spadliZWycof < minEf && r.baraz?.vsWyzsza !== "pierwszySpadkowy" && r.uzupelnienie !== "utrzymanie") out.push(`${tag}: ${nazwaG} — spadło ${spadliZWycof} < minimum ${minEf}`);
        if (spadli.length === zG.spadek) st.spadekRowny++;
        // prognoza vs silnik: przy tych samych danych wejściowych (awanse, przybysze, spadkowicze z góry, awanse wyżej) liczba spadków
        // MUSI się zgadzać; inne wejście = skutek baraży lub wycofań (wynik nieznany przed ich rozegraniem) — rozbieżność dopuszczalna
        const sl = slad.get(i), pg = progG[i];
        if (sl && pg) {
          const wejscieZgodne = sl.awans === pg.awans && sl.wirtualni === pg.wirtualni && sl.zGory === pg.zGory && sl.wGore === pg.wGore && !sl.uratowani && !sl.wycofani;
          if (sl.spadek === pg.spadek) st.spadekPrognoza++;
          else if (wejscieZgodne && !r.barazUtrzymania) out.push(`${tag}: ${nazwaG} — prognoza spadków ${pg.spadek} ≠ silnik ${sl.spadek} przy tych samych danych wejściowych`);
          else rozbieznosci.push(`${sc.nazwa} ${tag}: ${nazwaG} — prognoza ${pg.spadek}, silnik ${sl.spadek} (wejście prognoza/silnik: awans ${pg.awans}/${sl.awans}, z grup równoległych ${pg.wirtualni}/${sl.wirtualni}, z góry ${pg.zGory}/${sl.zGory}, w górę ${pg.wGore}/${sl.wGore}${sl.uratowani ? ", uratowany w barażu" : ""}${sl.wycofani ? `, wycofani ${sl.wycofani}` : ""})`);
          if (!wejscieZgodne) st.wejscieBaraze++;
        }
        if (spadli.length > r.spadekMin) st.spadekZalezny++;
        gora.forEach((id, p0) => {
          const k = s.kluby[id];
          // gdy sam bilans spadków zależnych sięga połowy grupy (skrajny układ: wielu spadkowiczów z ligi wyżej z tego okręgu,
          // grupy równoległe pełne) — spadek z 8. miejsca jest regulaminowy; liczy się do statystyki, nie jest błędem
          if (!k || k.rezerwaDla || k.wycofany || k.polaczonyZ || p0 + 1 > Math.floor(gora.length / 2)) return;
          // drużyna wycofana po sezonie (niżej w tabeli) też opuszcza ligę i zalicza się do spadkowiczów — liczy się do tego bilansu
          // (PodkarpZPN zał. 15 pkt 2: „spadają 15.–16. i tyle więcej, ile spadnie z IV ligi do tej grupy”; liczebność grupy stała)
          const wycofaniNizej = gora.slice(p0 + 1).filter((x) => !!s.kluby[x]?.wycofany && !po[i].has(x)).length;
          if (spadli.includes(id) && (slad.get(i)?.spadek ?? 0) + wycofaniNizej >= gora.length - p0) { st.spadekZPolowy++; return; }
          if (spadli.includes(id)) out.push(`${tag}: ${nazwaG} — spadek z górnej połowy: ${k.nazwa} (${p0 + 1}./${gora.length}; spadło ${spadli.length}, poziom ${k.poziom}, ślad ${JSON.stringify(slad.get(i))}, prognoza ${JSON.stringify(progG[i])})`);
        });
      }
    }
  } catch (e) { out.push(`wyjątek silnika: ${(e as Error).stack?.slice(0, 400)}`); }
  finally { Math.random = orygR; console.log = log; console.warn = warn; }
  return out;
}

let sciezekSym = 0;
const czasy: string[] = [];
for (const [klucz, woj] of WOJ16) {
  if (TYLKO && !TYLKO.includes(klucz)) continue;
  const st = nowaStat(); statWoj.set(woj, st);
  const sc = SCIEZKI.filter((x) => wojSciezki(x.nazwa) === woj);
  const wyb = SCIEZEK >= sc.length ? sc : [...new Set(Array.from({ length: SCIEZEK }, (_, k) => Math.floor((k * sc.length) / SCIEZEK)))].map((k) => sc[k]);
  const t0 = Date.now(); let bl = 0;
  wyb.forEach((x, k) => { if (SCIEZKA && !x.nazwa.includes(SCIEZKA)) return; const w = symuluj(x, 4100 + k * 37 + klucz.length, st); sciezekSym++; bl += w.length; for (const b of w) bledy.push(`${x.nazwa}: ${b}`); });
  const t = `  ${woj.padEnd(20)} ${String(wyb.length).padStart(3)} ścieżek × ${SEZONY} sezonów — ${((Date.now() - t0) / 1000).toFixed(1)} s, błędów ${bl}`;
  czasy.push(t); process.stderr.write(t + "\n");
}

// ——— raport ———
const pr = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : "—");
const tab = ["| województwo | granic | awans regulaminowy | cała strefa awansu (z dodatkowymi) | spadło = strefa tabeli | prognoza = silnik | wejście zmienione barażem/wycofaniem | spadki zależne (> min.) | z barażem | rezerwy w strefie | inna grupa podokręgu | bez przynależności | spadek z górnej połowy (bilans) |", "|---|---|---|---|---|---|---|---|---|---|---|---|---|"];
for (const [woj, x] of statWoj) tab.push(`| ${woj} | ${x.granic} | ${pr(x.awansOk, x.granic)} | ${pr(x.strefaAwansuPelna, x.granic - SEZONY)} | ${pr(x.spadekRowny, x.granic - SEZONY)} | ${pr(x.spadekPrognoza, x.granic - SEZONY)} | ${x.wejscieBaraze} | ${x.spadekZalezny} | ${x.baraze} | ${x.strefaRezerw} | ${x.inneGrupyPodokregu} | ${x.bezPrzynaleznosci} | ${x.spadekZPolowy} |`);
const md = ["# Regulaminy ZPN 2026/27 w silniku — strefy, przejścia, opis", "", `Wygenerowano: ${new Date().toISOString()} · opisów lig: ${opisow} · ścieżek w symulacji: ${sciezekSym} × ${SEZONY} sezonów · błędów: ${bledy.length}`, "",
  ...tab, "", "„spadło = strefa tabeli” — tabela przed końcem sezonu pokazała dokładnie tylu spadkowiczów, ilu spadło (prognoza spadków zależnych z tabel lig wyżej);",
  "różnice wynikają z baraży (wynik nieznany przed ich rozegraniem) i losowych wycofań drużyn.", ""];
if (bledy.length) md.push("## Błędy", "", ...bledy.map((b) => `- ${b}`), "");
if (uwagi.length) md.push("## Uwagi", "", ...uwagi.map((b) => `- ${b}`), "");
md.push("## Prognoza ≠ wynik (próbka)", "", ...rozbieznosci.slice(0, 200).map((b) => `- ${b}`));
fs.writeFileSync(path.join(WYJ, "raport.md"), md.join("\n"));
fs.writeFileSync(path.join(WYJ, "wynik.json"), JSON.stringify({ opisow, sciezekSym, sezony: SEZONY, bledy, statystyka: Object.fromEntries(statWoj), rozbieznosci }, null, 1));
console.log(`Opisy „Zasady ligi”: ${opisow} lig (IV liga → najniższa klasa).`);
console.log("województwo           granic  awans-reg  strefa-aw  spadek=strefa  prognoza=silnik  wejście≠(baraże)  zależne  baraże");
for (const [woj, x] of statWoj) console.log(`${woj.padEnd(22)}${String(x.granic).padStart(6)}  ${pr(x.awansOk, x.granic).padStart(9)}  ${pr(x.strefaAwansuPelna, x.granic - SEZONY).padStart(9)}  ${pr(x.spadekRowny, x.granic - SEZONY).padStart(13)}  ${pr(x.spadekPrognoza, x.granic - SEZONY).padStart(15)}  ${String(x.wejscieBaraze).padStart(16)}  ${String(x.spadekZalezny).padStart(7)}  ${String(x.baraze).padStart(6)}`);
console.log(bledy.length ? `\n✗ BŁĘDY (${bledy.length}):\n${bledy.slice(0, 50).map((b) => "  - " + b).join("\n")}` : "\n✓ 0 błędów");
console.log(`Raport: ${path.join(WYJ, "raport.md")}`);
process.exitCode = bledy.length ? 1 : 0;
