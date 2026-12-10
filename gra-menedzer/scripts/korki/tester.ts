// Tester GENERATORA KORKÓW I SPRZĘTU (#1156) — src/engine/generatorKorkow:
//  A. marki: ≥ 50 wymyślonych (1.6.3: ≥ 25 wspólnych gigantów, logo bez tła, udziały top 4 ≥ 45% w elicie/pro), znaki tylko z dozwolonych figur, żaden motyw z ZAKAZANE_MOTYWY, nazwy dalekie od prawdziwych
//     (odległość edycyjna ≥ 3 i brak zawierania), para (znak, pełny/kontur) unikalna;
//  B. nawierzchnia → podeszwa: sucha trawa FG/MG, mokra SG (kto ma), sztuczna AG/TF/MG (nigdy SG), hala IC/TF, zmrożona TF/AG/MG;
//  C. szczeble → ceny, marki, kontrakty (Ekstraklasa droższe i premium, klasa B — market/budżet, premie tylko na górze);
//  D. UNIKALNOŚĆ: cały świat gry (wszystkie ścieżki ligowe PL: Ekstraklasa → klasa B/C, kluby UEFA z danych, reprezentacje A
//     wszystkich federacji) — 0 powtórzeń odcisku wizualnego w drużynie; miara globalna: udział zawodników z unikalnym
//     odciskiem pełnym oraz odsetek par wizualnie identycznych w różnych drużynach;
//  E. stabilność w czasie: dzień po dniu bez zmian poza pakietem/zakupem; zawodowiec z kontraktem — nowa kolorystyka co pakiet;
//  F. symulacja sezonów (Ekstraklasa, III liga, klasa B): dalejDzien z hakami (wiadomości, ryzyko urazu), unikalność po transferach;
//  G. rękawice bramkarzy, akcesoria, zgodność ubioru (rękawice z generatora).
//   npx tsx scripts/korki/tester.ts [--szybko] [--pelny] [--sezony 2] [--szczegoly] [--probka]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { sciezkaDlaKlubu } from "../../src/engine/regiony";
import { dalejDzien } from "../../src/engine/dzien";
import { haszDna } from "../../src/engine/dna";
import {
  MARKI, MARKI_REKAWIC, ZNAKI, ZAKAZANE_MOTYWY, PRAWDZIWE_MARKI, butyZawodnika, butyNaMecz, ocenaPodeszwy, rejestrujDruzyneSprzetu, rekawiceBramkarskie,
  akcesoriaZawodnika, rekawiceDruzyny, sprzetZRejestru, rejestrujKlubSprzetu, type OsobaSprzetu, type SprzetButow, type NawierzchniaMeczu, type Podeszwa,
} from "../../src/engine/generatorKorkow";
import { logoSponsora, dnaLogo, ZNAKI_ZAKAZANE_SPRZET } from "../../src/ui/logoSponsora";
import { ryzykoUrazuSprzetu } from "../../src/engine/generatorKorkow/wplyw";
import { przedmeczSprzetu, opisSprzetu, wiadomosciSprzetu } from "../../src/engine/generatorKorkow/smaczki";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
const SZYBKO = process.argv.includes("--szybko"), PELNY = process.argv.includes("--pelny"), SZCZ = process.argv.includes("--szczegoly"), PROBKA = process.argv.includes("--probka");
const SEZONY = Number(arg("--sezony") ?? (SZYBKO || PROBKA ? 1 : 2));
console.warn = () => {}; const log0 = console.log; console.log = () => {};
let bledy = 0, testy = 0; const bl = new Map<string, number>();
const ok = (w: boolean, kat: string, opis: string) => { testy++; if (!w) { bledy++; const n = (bl.get(kat) ?? 0) + 1; bl.set(kat, n); if (n <= 4 || SZCZ) log0(`    ✗ [${kat}] ${opis}`); } };
const t0 = performance.now();

// ——— A. marki ———
const lev = (a: string, b: string) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/[^a-z0-9]/g, "");
log0("■ A. Marki (wymyślone)");
ok(MARKI.length >= 50, "A-marki", `liczba marek butów ${MARKI.length} (≥ 50, łatka 1.6.3)`);
ok(new Set(MARKI.map((m) => m.id)).size === MARKI.length && new Set(MARKI.map((m) => norm(m.nazwa))).size === MARKI.length, "A-marki", "powtórzone id/nazwy marek");
ok(MARKI.filter((m) => m.strojowa).length >= 25, "A-marki", `wspólnych gigantów (buty + stroje) ${MARKI.filter((m) => m.strojowa).length} (≥ 25)`);
ok(new Set(MARKI.map((m) => m.pochodzenie ?? "global")).size >= 8, "A-marki", "za mało pochodzeń marek");
// znaki-logo bez tła (kanał alfa): SVG „znak” bez prostokąta tła, dla każdej marki inny kształt/inicjały
{ const svgi = new Set<string>(); for (const m of MARKI.filter((x) => x.logo)) { const s = logoSponsora(m.nazwa, { uklad: "znak", mono: "#ffffff", sprzet: true }).svg; ok(!ZNAKI_ZAKAZANE_SPRZET.includes(dnaLogo(m.nazwa, true).znak), "A-logo", `${m.nazwa}: znak z rodziny zakazanej (belki/liść)`); ok(!/<rect[^>]*(width="100%"|x="0" y="0" width="100" height="100")/.test(s) && !/fill="#000000"/.test(s.slice(0, 300)), "A-logo", `${m.nazwa}: logo z tłem`); svgi.add(s); }
  ok(svgi.size === MARKI.filter((x) => x.logo).length, "A-logo", "powtórzone logo marek"); }
// udziały: elita/pro — top 4 ≥ 45%, niżej płaściej
{ const ud = [0, 1, 2].map(() => new Map<string, number>()); for (let i = 0; i < 30000; i++) { const p = i % 9, b = butyZawodnika({ id: `u${i}`, dna: (i * 2654435761) >>> 0, wiek: 18 + (i % 17), umiej: 40 + (i % 50), poziom: p }, { sezon: 2025 }); const g = p === 0 ? 0 : p <= 2 ? 1 : 2; ud[g].set(b.marka.id, (ud[g].get(b.marka.id) ?? 0) + 1); }
  const top4 = ud.map((m) => { const v = [...m.values()].sort((a, b) => b - a), t = v.reduce((a, b) => a + b, 0); return v.slice(0, 4).reduce((a, b) => a + b, 0) / t; });
  log0(`  udział top 4 marek: elita ${(top4[0] * 100).toFixed(0)}%, pro ${(top4[1] * 100).toFixed(0)}%, niższe ligi ${(top4[2] * 100).toFixed(0)}%`);
  ok(top4[0] >= 0.45 && top4[1] >= 0.45 && top4[2] < top4[1], "A-udzial", "udziały marek nierealistyczne"); }
const pary = new Set<string>();
for (const m of [...MARKI, ...MARKI_REKAWIC]) {
  const n = norm(m.nazwa);
  for (const p of PRAWDZIWE_MARKI) { const q = norm(p); ok(lev(n, q) >= 3 && !(q.length >= 4 && n.includes(q)) && !(n.length >= 4 && q.includes(n)), "A-nazwa", `${m.nazwa} za blisko prawdziwej marki`); }
  ok(ZNAKI.includes(m.znak) && !(ZAKAZANE_MOTYWY as readonly string[]).includes(m.znak), "A-znak", `${m.nazwa}: znak ${m.znak}`);
}
for (const m of MARKI.filter((x) => !x.logo)) { const k = `${m.znak}${m.pelny}`; ok(!pary.has(k), "A-znak", `${m.nazwa}: znak ${k} powtarza się`); pary.add(k); }
log0(`  ${MARKI.length} marek butów (${MARKI.map((m) => m.nazwa).join(", ")}), ${MARKI_REKAWIC.length} marek rękawic; znaki: ${[...new Set(MARKI.map((m) => m.znak))].join(", ")}`);

// ——— B. nawierzchnia → podeszwa ———
log0("■ B. Nawierzchnia → podeszwa");
const SC: [string, { nawierzchnia: NawierzchniaMeczu; opad?: "deszcz" | null; kodBoiska?: string }, Podeszwa[], Podeszwa[]][] = [
  ["sucha trawa", { nawierzchnia: "naturalna" }, ["FG", "MG", "SG", "TF", "AG"], ["IC"]],
  ["deszcz, naturalna", { nawierzchnia: "naturalna", opad: "deszcz", kodBoiska: "mokra" }, ["SG", "FG", "MG", "AG"], ["IC"]],
  ["hybryda, błoto", { nawierzchnia: "hybryda", kodBoiska: "blotnista" }, ["SG", "FG", "MG", "AG"], ["IC"]],
  ["sztuczna", { nawierzchnia: "sztuczna" }, ["AG", "TF", "MG", "FG"], ["SG", "IC"]],
  ["hala", { nawierzchnia: "hala" }, ["IC", "TF"], ["SG", "FG", "AG", "MG"]],
  ["zmrożona trawa", { nawierzchnia: "naturalna", kodBoiska: "zmrozona" }, ["TF", "AG", "MG", "FG"], ["SG", "IC"]],
];
const rozkladB: Record<string, Record<string, number>> = {};
for (const [et, w, dozw, zak] of SC) {
  const r: Record<string, number> = {}; rozkladB[et] = r;
  for (let p = 1; p <= 9; p++) for (let i = 0; i < 300; i++) {
    const b = butyZawodnika({ id: `B${p}_${i}`, dna: haszDna(`B${p}_${i}`), wiek: 17 + (i % 18), umiej: 30 + (i % 60), poziom: p }, { sezon: 2026, nawierzchniaDomowa: p >= 5 ? "sztuczna" : "naturalna" });
    const m = butyNaMecz(b, w); r[m.podeszwa] = (r[m.podeszwa] ?? 0) + 1;
    ok(dozw.includes(m.podeszwa) && !zak.includes(m.podeszwa), "B-podeszwa", `${et}: ${m.podeszwa} (szafka ${b.szafka.join("/")})`);
    if (w.opad === "deszcz" && b.szafka.includes("SG") && !b.szafka.every((x) => x === "SG")) ok(m.podeszwa === "SG", "B-mokro", `deszcz: ma SG, a gra w ${m.podeszwa}`);
  }
  log0(`  ${et.padEnd(18)} ${Object.entries(r).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${Math.round((n / 2700) * 100)}%`).join(", ")}`);
}
ok(ocenaPodeszwy("SG", { nawierzchnia: "sztuczna" }) === "zle" && ocenaPodeszwy("FG", { nawierzchnia: "sztuczna" }) === "slabe" && ocenaPodeszwy("SG", { nawierzchnia: "naturalna", opad: "deszcz" }) === "idealne", "B-ocena", "oceny podeszew");

// ——— C. szczeble ———
log0("■ C. Szczeble → ceny, marki, kontrakty");
const C: { cena: number; premium: number; budzet: number; kontr: number; premia: number; n: number; szafka: number }[] = [];
for (let p = 0; p <= 9; p++) {
  const c = { cena: 0, premium: 0, budzet: 0, kontr: 0, premia: 0, n: 0, szafka: 0 };
  for (let i = 0; i < 600; i++) {
    const o: OsobaSprzetu = { id: `C${p}_${i}`, dna: haszDna(`C${p}_${i}`), wiek: 18 + (i % 17), umiej: Math.max(10, Math.min(92, 78 - p * 6 + (i % 21) - 10)), poziom: p, imie: "Adam", nazwisko: "Nowak", kraj: "POL" };
    const b = butyZawodnika(o, { sezon: 2026, data: new Date(2026, 9, 15) });
    c.n++; c.cena += b.cena; c.szafka += b.szafka.length;
    if (b.marka.segment === "premium") c.premium++; if (b.marka.segment === "budzet" || b.poziom === "market") c.budzet++;
    if (b.kontrakt.rodzaj === "sprzetowy" || b.kontrakt.rodzaj === "sprzetowyPremia" || b.kontrakt.rodzaj === "gwiazda") c.kontr++;
    if (b.kontrakt.premia > 0) c.premia++;
    if (p >= 4) ok(b.kontrakt.premia === 0, "C-premia", `poziom ${p}: premia ${b.kontrakt.premia}`);
    ok(b.cena >= 60 && b.cena <= 1500, "C-cena", `cena ${b.cena}`);
  }
  C.push(c);
  log0(`  ${p === 0 ? "elita/kadra " : `poziom ${p}     `} śr. cena ${String(Math.round(c.cena / c.n)).padStart(4)} zł · premium ${String(Math.round(c.premium / c.n * 100)).padStart(3)}% · budżet ${String(Math.round(c.budzet / c.n * 100)).padStart(3)}% · kontrakt ${String(Math.round(c.kontr / c.n * 100)).padStart(3)}% · premia ${String(Math.round(c.premia / c.n * 100)).padStart(3)}% · par ${(c.szafka / c.n).toFixed(1)}`);
}
ok(C[1].cena > C[4].cena && C[4].cena > C[8].cena, "C-ceny", "ceny maleją ze szczeblem");
ok(C[1].premium / C[1].n > 0.6 && C[8].budzet / C[8].n > 0.25, "C-marki", "premium w Ekstraklasie, budżet w klasie B");
ok(C[0].kontr / C[0].n > 0.75 && C[1].kontr / C[1].n > 0.4 && C[6].kontr / C[6].n < 0.03, "C-kontrakty", "kontrakty wg szczebla");

// ——— D. unikalność w całym świecie ———
log0("■ D. Unikalność (cały świat gry)");
const swiat: { druzyna: string; b: SprzetButow }[] = [];
let druzyn = 0, dublWDruzynie = 0;
function druzyna(klucz: string, osoby: OsobaSprzetu[], dom?: NawierzchniaMeczu) {
  const m = rejestrujDruzyneSprzetu(klucz, osoby, { sezon: 2026, data: new Date(2026, 9, 15), nawierzchniaDomowa: dom });
  const odc = new Set<string>(); druzyn++;
  for (const b of m.values()) { if (odc.has(b.odciskWizualny)) dublWDruzynie++; odc.add(b.odciskWizualny); swiat.push({ druzyna: klucz, b }); }
  ok(odc.size === m.size, "D-druzyna", `${klucz}: ${m.size - odc.size} powtórzeń butów w drużynie`);
  // rękawice bramkarzy różne w drużynie
  const r = new Set([...rekawiceDruzyny(osoby.filter((o) => o.bramkarz), { sezon: 2026 }).values()].map((x) => x.odcisk));
  ok(r.size === osoby.filter((o) => o.bramkarz).length || osoby.filter((o) => o.bramkarz).length <= 1, "G-rekawice", `${klucz}: rękawice bramkarzy się powtarzają`);
}
const sciezki = PROBKA ? SCIEZKI.slice(0, 1) : PELNY ? SCIEZKI : SCIEZKI.slice(0, SZYBKO ? 2 : 6);
const widziane = new Set<string>();
ustawZiarno(1156);
let polskich = 0;
for (const sc of sciezki) {
  let s: StanGry; try { s = nowaGra("Tester Korków", sc); } catch { continue; }
  for (const k of Object.values(s.kluby)) {
    if (widziane.has(k.id) || !k.zawodnicy?.length) continue; widziane.add(k.id);
    const osoby: OsobaSprzetu[] = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).map((z) => ({ id: z.id, dna: z.dna, wiek: z.wiek, imie: z.imie, nazwisko: z.nazwisko, umiej: z.umiej, kraj: z.kraj, poz: z.poz, bramkarz: z.poz === "BR", poziom: k.poziom, klubId: k.id }));
    polskich += osoby.length;
    druzyna(k.id, osoby, (k.murawa as NawierzchniaMeczu | undefined) ?? (k.poziom >= 5 ? "sztuczna" : k.poziom <= 2 ? "podgrzewana" : "naturalna"));
  }
}
log0(`  Polska: ${widziane.size} klubów, ${polskich} zawodników (${sciezki.length}/${SCIEZKI.length} ścieżek ligowych)`);
(async () => {
let euro = 0, kadr = 0;
await (async () => {
  if (PROBKA) return;
  try {
    const { KADRY } = await import("../../src/data/kluby-europejskie/kadry");
    for (const [kid, w] of Object.entries(KADRY).slice(0, SZYBKO ? 40 : 100000)) {
      const osoby: OsobaSprzetu[] = (w as unknown as [string, string, string?, string?, string?][]).map(([imie, nazwisko, dataUr, kraj, poz]) => {
        const id = `euro:${kid}:${imie} ${nazwisko}`; const wiek = dataUr ? Math.max(16, 2026 - Number(dataUr.slice(-4))) : 26;
        return { id, dna: haszDna(id), imie, nazwisko, kraj, wiek, poz: poz === "BR" || /bramk|goal/i.test(poz ?? "") ? "BR" : poz, bramkarz: poz === "BR", umiej: 72, poziom: 0 };
      });
      euro += osoby.length; druzyna(`euro:${kid}`, osoby, "podgrzewana");
    }
  } catch (e) { ok(false, "D-dane", `kadry UEFA: ${(e as Error).message}`); }
  try {
    const rz = await import("../../src/engine/reprezentacjeZagraniczne");
    const kraje = await rz.krajeZ();
    for (const kr of kraje.slice(0, SZYBKO ? 30 : 1000)) {
      const zz = await rz.zawodnicyZ(kr, "A").catch(() => []);
      if (!zz.length) continue;
      kadr += zz.length;
      druzyna(`kadra:${kr}`, zz.map((z) => ({ id: z.id, dna: z.dna, imie: z.imie, nazwisko: z.nazwisko, wiek: z.wiek, poz: z.poz, bramkarz: z.poz === "BR", umiej: 74, poziom: 0, reprezentant: true, kraj: kr })), "podgrzewana");
    }
  } catch (e) { ok(false, "D-dane", `reprezentacje: ${(e as Error).message}`); }
})();
const pelne = new Map<string, number>(), wiz = new Map<string, Set<string>>();
for (const { druzyna: d, b } of swiat) { pelne.set(b.odcisk, (pelne.get(b.odcisk) ?? 0) + 1); let st = wiz.get(b.odciskWizualny); if (!st) wiz.set(b.odciskWizualny, (st = new Set())); st.add(d); }
const N = swiat.length, unikPelne = [...pelne.values()].filter((n) => n === 1).length;
const wizUnik = [...wiz.values()].filter((s) => s.size === 1).length;
const modele = new Set(swiat.map((x) => x.b.model)).size, kolek = new Set(swiat.map((x) => x.b.kolorystyka.nazwa)).size;
log0(`  świat: ${N} zawodników (${polskich} PL, ${euro} kluby UEFA, ${kadr} kadry A) w ${druzyn} drużynach`);
log0(`  powtórzenia w drużynie: ${dublWDruzynie} (wymóg 0)`);
log0(`  odcisk pełny (model+krój+kolory+wzór+podeszwa+kołnierz+materiał+personalizacja) unikalny: ${(unikPelne / N * 100).toFixed(2)}% zawodników`);
log0(`  odcisk wizualny (znak+kolor cholewki+akcent+wzór): ${wiz.size} różnych wyglądów; ${wizUnik} używa tylko jedna drużyna; średnio ${(N / wiz.size).toFixed(1)} zawodnika na wygląd`);
log0(`  różnorodność: ${modele} modeli, ${kolek} kolorystyk/kolekcji`);
ok(dublWDruzynie === 0, "D-druzyna", "powtórzenia w drużynach");
ok(unikPelne / N > 0.6, "D-swiat", `unikalny odcisk pełny tylko ${(unikPelne / N * 100).toFixed(1)}%`);
// 1.6.3: sygnatura pary (odcisk + detale: sznurówki, sznurowanie, wykończenie, kołki, odcień, wkładka, przeszycia, rozmiar) — 0 powtórzeń w świecie
{ const syg = new Set(swiat.map((x) => x.b.sygnatura)); log0(`  sygnatura pary: ${syg.size} różnych na ${N} zawodników — powtórzeń ${N - syg.size} (wymóg 0)`); ok(syg.size === N, "D-sygnatura", `powtórzone sygnatury par: ${N - syg.size}`); }
{ const M = 50000, syg = new Set<string>(); for (let i = 0; i < M; i++) syg.add(butyZawodnika({ id: `s${i}`, dna: (i * 2246822519) >>> 0, wiek: 16 + (i % 22), umiej: 35 + (i % 55), poziom: i % 11, poz: ["BR", "OBR", "POM", "NAP"][i % 4] }, { sezon: 2026 }).sygnatura);
  log0(`  próba ${M} zawodników: powtórzeń sygnatury ${M - syg.size}`); ok(syg.size === M, "D-sygnatura", `próba ${M}: powtórzeń ${M - syg.size}`); }

// ——— E. stabilność w czasie ———
log0("■ E. Stabilność");
let zmDzien = 0, nDzien = 0, zmPakiet = 0, nPak = 0;
for (let i = 0; i < 400; i++) {
  const o: OsobaSprzetu = { id: `E${i}`, dna: haszDna(`E${i}`), wiek: 20 + (i % 14), umiej: 50 + (i % 40), poziom: i % 9 + (i % 9 === 0 ? 0 : 0) };
  const a = butyZawodnika(o, { sezon: 2026, data: new Date(2026, 9, 10) }), a2 = butyZawodnika(o, { sezon: 2026, data: new Date(2026, 9, 10) });
  ok(a.odcisk === a2.odcisk, "E-det", "deterministyczność");
  for (let d = 0; d < 30; d++) { const x = butyZawodnika(o, { sezon: 2026, data: new Date(2026, 9, 11 + d) }); nDzien++; if (x.odcisk !== a.odcisk) zmDzien++; }
  if (a.kontrakt.rodzaj.startsWith("sprzetowy") || a.kontrakt.rodzaj === "gwiazda") { nPak++; const z = butyZawodnika(o, { sezon: 2026, data: new Date(2027, 1, 20) }); if (z.kolorystyka.nazwa !== a.kolorystyka.nazwa || z.model !== a.model) zmPakiet++; }
}
log0(`  zmiany w ciągu 30 dni: ${(zmDzien / nDzien * 100).toFixed(1)}% (tylko granica pakietu); kontrakty: nowa kolorystyka jesień→zima ${nPak ? Math.round(zmPakiet / nPak * 100) : 0}%`);
ok(zmDzien / nDzien < 0.06, "E-stabilnosc", `za częste zmiany: ${(zmDzien / nDzien * 100).toFixed(1)}%`);
ok(nPak === 0 || zmPakiet / nPak > 0.5, "E-pakiet", "zawodowcy nie zmieniają kolorystyki co pakiet");

// ——— F. symulacja sezonów ———
function stanDla(nazwa: string): StanGry | null {
  ustawZiarno(1156);
  for (const sc of SCIEZKI) {
    const i = sc.ligi.findIndex((l) => l.kluby.some((k) => k.nazwa === nazwa)); if (i < 0) continue;
    const k0 = sc.ligi[i].kluby.find((k) => k.nazwa === nazwa)!;
    const s = nowaGra("Tester Korków", sciezkaDlaKlubu(k0, i) ?? sc);
    const id = Object.values(s.kluby).find((x) => x.nazwa === nazwa)?.id; if (!id) continue;
    rozpocznijKariere(s, id); return s;
  }
  return null;
}
const klubNaPoziomie = (p: number, wz?: RegExp) => { for (const sc of SCIEZKI) { const l = sc.ligi[p - 1]; if (!l || (wz && !wz.test(l.nazwa))) continue; if (l.kluby[0]) return l.kluby[0].nazwa; } return null; };
log0("■ F. Sezony (Ekstraklasa, III liga, klasa B)");
const przyklady: string[] = [];
for (const [et, nazwa] of [["Ekstraklasa", "Lech Poznań"], ["III liga", klubNaPoziomie(4)], ["klasa B", klubNaPoziomie(8, /klasa b/i) ?? klubNaPoziomie(9)]] as [string, string | null][]) {
  if (!nazwa) { ok(false, "F-setup", et); continue; }
  const s = stanDla(nazwa); if (!s) { ok(false, "F-setup", nazwa); continue; }
  let wiad = 0, ryz = 0, ryzN = 0;
  for (let sez = 0; sez < SEZONY; sez++) {
    const n0 = s.wiadomosci.length;
    const dni = SZYBKO || PROBKA ? 60 : 420;
    for (let d = 0; d < dni && !s.koniecSezonu; d++) { try { dalejDzien(s); } catch (e) { ok(false, "F-symulacja", `dalejDzien: ${(e as Error).message}`); break; } }
    wiad += s.wiadomosci.filter((w) => /^(👟|🩹|🏪|❤️|📦|🏆) /.test(w.tekst)).length; void n0;
    // unikalność po transferach — rejestr klubu gracza
    const k = s.kluby[s.mojKlub];
    rejestrujKlubSprzetu(s as never, s.mojKlub);
    const odc = new Set<string>(); let ile = 0;
    for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; if (!z) continue; ile++; odc.add(sprzetZRejestru({ id, dna: z.dna, wiek: z.wiek, poziom: k.poziom, umiej: z.umiej }).odciskWizualny); }
    ok(odc.size === ile, "F-unikalnosc", `${nazwa} sezon ${s.sezon}: ${ile - odc.size} powtórzeń`);
    for (const id of k.zawodnicy.slice(0, 20)) { const z = s.zawodnicy[id]; if (!z) continue; const r = ryzykoUrazuSprzetu(s, z, s.mojKlub); ryzN++; if (r > 1) ryz++; ok(r >= 1 && r <= 1.3, "F-ryzyko", `mnożnik ${r}`); }
    const pm = przedmeczSprzetu(s, s.mojKlub, { nawierzchnia: k.poziom >= 5 ? "sztuczna" : "naturalna", opad: "deszcz", kodBoiska: "mokra" }, `${s.sezon}|t`, true);
    if (przyklady.length < 14) przyklady.push(...pm.slice(0, 3).map((x) => `[${et}] ${x.tekst}`));
    if (sez + 1 >= SEZONY) break;
    if (s.koniecSezonu) nowySezon(s);
  }
  const z0 = s.zawodnicy[s.kluby[s.mojKlub].zawodnicy[0]];
  const b0 = sprzetZRejestru({ id: z0.id, dna: z0.dna, wiek: z0.wiek });
  const op = opisSprzetu(b0);
  log0(`  ${et} (${nazwa}): wiadomości sprzętowe ${wiad}, zawodnicy z podwyższonym ryzykiem (zła podeszwa) ${ryz}/${ryzN}`);
  log0(`    karta: ${z0.imie} ${z0.nazwisko} — ${op.wiersze.map(([a, b]) => `${a}: ${b}`).join(" · ")}${op.smaczki.length ? " · " + op.smaczki.join(" ") : ""}`);
  for (let d = 0; d < 200 && przyklady.length < 18; d++) { const w = wiadomosciSprzetu(s, new Date(2026, 0, 1 + d)); if (w) przyklady.push(`[${et}] ${w.tekst}`); }
}
log0("  przykłady:"); for (const p of przyklady.slice(0, 18)) log0("    " + p);

// ——— G. akcesoria ———
log0("■ G. Akcesoria i rękawice");
const ak = { nadg: 0, wlosy: 0, kinezjo: 0, naciete: 0, biz: 0, n: 0 };
for (let i = 0; i < 2000; i++) { const a = akcesoriaZawodnika({ id: `G${i}`, dna: haszDna(`G${i}`), wiek: 18 + (i % 16), poziom: 1 + (i % 9) }, { sezon: 2026 }); ak.n++; if (a.opaskaNadgarstek) ak.nadg++; if (a.opaskaWlosy) ak.wlosy++; if (a.tasmaKinezjo) ak.kinezjo++; if (a.getryNaciete) ak.naciete++; if (a.bizuteria.length) ak.biz++; }
log0(`  opaska na nadgarstek ${Math.round(ak.nadg / ak.n * 100)}%, na włosy ${Math.round(ak.wlosy / ak.n * 100)}%, kinezjotaping ${Math.round(ak.kinezjo / ak.n * 100)}%, getry nacinane ${Math.round(ak.naciete / ak.n * 100)}%, biżuteria do zdjęcia ${Math.round(ak.biz / ak.n * 100)}%`);
for (let p = 1; p <= 8; p += 3) { const r = rekawiceBramkarskie({ id: `R${p}`, dna: haszDna(`R${p}`), poziom: p }, { sezon: 2026 }); log0(`  rękawice (poziom ${p}): ${r.model} — ${r.kroj}, lateks ${r.lateks === "twardy" ? "twardy" : "meczowy"}, ${r.usztywniacze ? "z usztywniaczami, " : ""}${r.cena} zł, ${r.parNaSezon} ${r.parNaSezon === 1 ? "para" : r.parNaSezon < 5 ? "pary" : "par"} na sezon; ${r.nawyk}`); }

log0(`\n${bledy ? "✗" : "✓"} testy: ${testy}, błędy: ${bledy}${bledy ? ` (${[...bl].map(([k, n]) => `${k}: ${n}`).join(", ")})` : ""} · ${Math.round((performance.now() - t0) / 1000)} s`);
process.exit(bledy ? 1 : 0);
})();
