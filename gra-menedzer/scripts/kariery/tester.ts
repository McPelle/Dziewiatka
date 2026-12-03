// Tester spójności ścieżek klubowych i kadr + pokrycie prawdziwymi danymi.
//   npx tsx scripts/kariery/tester.ts [--sezony=3] [--region=0] [--wszystkie-regiony] [--pokaz="Imię Nazwisko"] [--lista] [--fuzz=2000]
//   --wszystkie-regiony: świat startowy każdej z regionalnych ścieżek (różne niższe ligi z generowanymi zawodnikami)
// 1) świat startowy: KAŻDY zawodnik (Ekstraklasa → klasa B, juniorzy, wolni) — reguły R1–R8 (generatorKarier/sciezka.ts),
//    kadry (bez duplikatów, mecze ≥ gole, A = kadraStat), sumy w profilu = sumyKariery (bieżący sezon doliczony raz);
// 2) pokrycie prawdziwymi danymi: zawodowcy (poziom 1–3) per liga — pełne / niepełne / bez liczb / bez danych, każdy brak
//    wymieniony z powodem (--lista);
// 3) symulacja kilku sezonów (dalejDzien + nowySezon: transfery, wypożyczenia, powroty, koniec kariery) — po każdym sezonie
//    ponownie wszyscy zawodnicy; 0 naruszeń = OK;
// 4) fuzz naprawy: losowo zepsute kariery → naprawKariere → 0 naruszeń;
// 5) migracja starego zapisu: dawne błędy (wypożyczenie do własnych rezerw, nakładanie, zdublowany dorobek) → krok „spójność karier”.
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { kontekstZawodnika, naprawKariere, sprawdzKariere, sumyKariery, uporzadkujKariery, opisSciezki, type Naruszenie } from "../../src/engine/generatorKarier/sciezka";
import { karieraRealnaDane, klubyJuniorskie } from "../../src/engine/generatorKarier/realne";
import { KARIERY_REALNE } from "../../src/data/karieryRealne";
import type { StanGry, WpisKariery, Zawodnik } from "../../src/engine/types";

const arg = process.argv.slice(2);
const opc = (n: string, d: string) => arg.find((a) => a.startsWith(`--${n}=`))?.split("=").slice(1).join("=") ?? d;
const SEZONY = Number(opc("sezony", "3"));
const REGION = Number(opc("region", "0"));
const POKAZ = opc("pokaz", "");
const LISTA = arg.includes("--lista");
const FUZZ = Number(opc("fuzz", "2000"));
let bledy = 0;
const blad = (t: string) => { bledy++; if (bledy <= 60) console.log("  ✗ " + t); };

const poziomZ = (s: StanGry, z: Zawodnik) => (z.klubId ? s.kluby[z.klubId]?.poziom ?? 0 : 0);
const opisK = (k: WpisKariery[]) => k.map((w) => `${w.klub} ${w.od}–${w.do ?? ""}${w.wypozyczenie ? ` (wyp.${w.z ? " z " + w.z : ""})` : ""} ${w.bezStat ? "?" : w.mecze}${w.czesciowe ? "+" : ""}/${w.gole}${w.rez ? ` rez ${w.rez.mecze}` : ""}${w.ck !== undefined ? ` ck ${w.ck}` : ""}`).join(" → ");

function sprawdzSwiat(s: StanGry, etykieta: string) {
  const kody: Record<string, number> = {};
  const przyk: Record<string, string> = {};
  let n = 0;
  for (const z of Object.values(s.zawodnicy)) {
    if (!z) continue;
    n++;
    const ctx = kontekstZawodnika(s, z);
    const nar: Naruszenie[] = sprawdzKariere(z.kariera ?? [], ctx);
    // kadry
    const kd = z.kadry ?? [];
    const druz = new Set<string>();
    for (const k of kd) {
      if (druz.has(k.druzyna)) nar.push({ kod: "K1", opis: `zdublowana drużyna ${k.druzyna}` });
      druz.add(k.druzyna);
      if (k.mecze < 0 || k.gole < 0) nar.push({ kod: "K2", opis: `ujemny dorobek ${k.druzyna}` });
      if (k.gole > Math.max(3, k.mecze * 3)) nar.push({ kod: "K2", opis: `gole > mecze ${k.druzyna}` });
      if (k.od !== undefined && k.do !== null && k.do !== undefined && k.do < k.od) nar.push({ kod: "K3", opis: `lata ${k.druzyna} ${k.od}–${k.do}` });
    }
    const a = kd.find((k) => k.druzyna === z.kadraStat?.kraj);
    if (z.kadraStat && a && z.kadraStat.mecze < a.mecze) nar.push({ kod: "K4", opis: `kadraStat (${z.kadraStat.mecze}) < kadra A (${a.mecze})` });
    // suma w profilu: etapy + bieżący sezon raz
    const su = sumyKariery(z.kariera ?? [], { mecze: z.mecze, gole: z.gole });
    const recz = (z.kariera ?? []).reduce((x, w) => x + w.mecze, 0) + (su.indeksBiezacego >= 0 ? z.mecze : 0);
    if (su.mecze !== recz) nar.push({ kod: "S1", opis: `suma ${su.mecze} ≠ ${recz}` });
    for (const x of nar) {
      kody[x.kod] = (kody[x.kod] ?? 0) + 1;
      if (!przyk[x.kod]) przyk[x.kod] = `${z.imie} ${z.nazwisko} (${z.realny ? "prawdziwy" : "gen."}, poz. ${poziomZ(s, z)}): ${x.opis} | ${opisK(z.kariera ?? [])}`;
    }
  }
  const suma = Object.values(kody).reduce((a, b) => a + b, 0);
  console.log(`${etykieta}: ${n} zawodników, naruszeń ${suma}${suma ? " — " + Object.entries(kody).map(([k, v]) => `${k}: ${v}`).join(", ") : " ✓"}`);
  for (const [k, t] of Object.entries(przyk)) blad(`[${k}] ${t}`);
}

function pokrycie(s: StanGry) {
  const nazwy = ["", "Ekstraklasa", "I liga", "II liga"];
  const braki: string[] = [];
  console.log("\nPOKRYCIE PRAWDZIWYMI KARIERAMI (zawodowcy w grze):");
  for (const p of [1, 2, 3]) {
    const zaw = Object.values(s.zawodnicy).filter((z) => z.realny && poziomZ(s, z) === p);
    let dane = 0, pelne = 0, czesc = 0, bezL = 0, kadry = 0, sezony = 0, br = 0, brCk = 0;
    for (const z of zaw) {
      const d = karieraRealnaDane(z.imie, z.nazwisko, z.dataUr);
      if (z.kadry?.length) kadry++;
      if (z.poz === "BR") br++;
      if (!d?.e.length) { braki.push(`${z.imie} ${z.nazwisko} (${z.dataUr ?? "bez daty"}, ${s.kluby[z.klubId!]?.nazwa}, ${z.wiek} l.): brak profilu w źródłach — ${z.wiek <= 19 ? "junior bez seniorskich występów" : "brak w bazach"}`); continue; }
      dane++;
      const prz = d.e.filter((e) => e.od < s.sezon || e.do !== null);
      if (d.e.some((e) => e.s?.length)) sezony++;
      if (prz.every((e) => !e.bez && !e.cz)) pelne++;
      else if (prz.some((e) => e.bez && !e.m)) { bezL++; braki.push(`${z.imie} ${z.nazwisko} (${s.kluby[z.klubId!]?.nazwa}): bez liczb meczów — ${prz.filter((e) => e.bez).map((e) => `${e.k} ${e.od}`).join(", ")}`); }
      else { czesc++; braki.push(`${z.imie} ${z.nazwisko} (${s.kluby[z.klubId!]?.nazwa}): liczby niepełne — ${prz.filter((e) => e.cz || e.bez).map((e) => `${e.k} ${e.od}–${e.do ?? ""}`).join(", ")}`); }
      if (z.poz === "BR" && prz.filter((e) => e.od < s.sezon).every((e) => e.ck !== undefined)) brCk++;
    }
    const pr = (x: number) => `${x} (${((100 * x) / Math.max(1, zaw.length)).toFixed(1)}%)`;
    console.log(`  ${nazwy[p].padEnd(12)} ${zaw.length} zaw.: z prawdziwą ścieżką ${pr(dane)}, liczby pełne ${pr(pelne)}, niepełne ${pr(czesc)}, bez liczb ${pr(bezL)}, sezon po sezonie ${pr(sezony)}, kadry ${pr(kadry)}; bramkarze z czystymi kontami ${brCk}/${br}`);
  }
  console.log(`  Baza: ${Object.keys(KARIERY_REALNE).length} karier.`);
  console.log(`  Braki/niepełne: ${braki.length}${LISTA ? "" : " (pełna lista: --lista; także scripts/kariery/raport-pokrycia.txt)"}`);
  if (LISTA) for (const b of braki) console.log("   · " + b);
}

function pokazZawodnika(s: StanGry, fraza: string) {
  for (const z of Object.values(s.zawodnicy).filter((z) => `${z.imie} ${z.nazwisko}`.includes(fraza))) {
    console.log(`\n${z.imie} ${z.nazwisko} (${z.dataUr ?? z.wiek + " l."}, ${z.klubId ? s.kluby[z.klubId].nazwa : "bez klubu"}, ${z.poz})`);
    console.log("  Etapy: " + opisK(z.kariera));
    for (const l of opisSciezki(z.kariera, { juniorzy: klubyJuniorskie(z).map((j) => j[0]), biezacy: { mecze: z.mecze, gole: z.gole }, bramkarz: z.poz === "BR" })) console.log("  Ścieżka: " + l);
    for (const k of z.kadry ?? []) console.log(`  Kadra: ${k.druzyna} ${k.od ?? ""}–${k.do ?? ""} ${k.mecze} m. ${k.gole} g.${k.debiut ? ` debiut ${k.debiut}` : ""}${k.turnieje ? ` [${k.turnieje.join(", ")}]` : ""}`);
    const nar = sprawdzKariere(z.kariera, kontekstZawodnika(s, z));
    console.log(nar.length ? "  NARUSZENIA: " + nar.map((x) => x.opis).join("; ") : "  spójna ✓");
  }
}

function fuzz(n: number) {
  let zle = 0; let seed = 7;
  const r = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const kluby = ["Raków Częstochowa", "Raków II Częstochowa", "ŁKS Łódź", "ŁKS Łódź II", "Victoria Częstochowa", "Legia Warszawa", "Legia II Warszawa", "Wigry Suwałki", "Jong Ajax", "Ajax"];
  for (let i = 0; i < n; i++) {
    const k: WpisKariery[] = [];
    const ile = 1 + Math.floor(r() * 7);
    for (let j = 0; j < ile; j++) {
      const od = 2010 + Math.floor(r() * 17);
      k.push({ klub: kluby[Math.floor(r() * kluby.length)], od, do: r() < 0.15 ? null : od + Math.floor(r() * 5) - 1, mecze: Math.floor(r() * 60) - 3, gole: Math.floor(r() * 30), ...(r() < 0.3 ? { wypozyczenie: true } : {}) });
    }
    const obecny = r() < 0.8 ? kluby[Math.floor(r() * kluby.length)] : "";
    const ctx = { sezon: 2026, rokUr: 1995 + Math.floor(r() * 8), obecnyKlub: obecny };
    const nap = naprawKariere(k, ctx);
    const nar = sprawdzKariere(nap, ctx);
    if (nar.length) { zle++; if (zle <= 5) blad(`fuzz: ${nar.map((x) => x.kod + " " + x.opis).join("; ")} | ${opisK(k)} ⇒ ${opisK(nap)}`); }
  }
  console.log(`\nFuzz naprawy: ${n} losowo zepsutych karier → ${zle ? `${zle} nadal niespójnych ✗` : "wszystkie spójne ✓"}`);
}

function migracja(s: StanGry) {
  // dawne błędy z zapisu: wypożyczenie do własnych rezerw + nakładanie + zdublowany dorobek (przypadek z profilu bramkarza ŁKS)
  const z = Object.values(s.zawodnicy).find((x) => x.realny && x.klubId && s.kluby[x.klubId].nazwa === "ŁKS Łódź")!;
  const zly: WpisKariery[] = [
    { klub: "Victoria Częstochowa", od: 2022, do: 2022, mecze: 0, gole: 0, wypozyczenie: true },
    { klub: "Raków Częstochowa", od: 2022, do: 2023, mecze: 0, gole: 0 },
    { klub: "ŁKS Łódź II", od: 2023, do: 2026, mecze: 19, gole: 0, wypozyczenie: true },
    { klub: "ŁKS Łódź", od: 2023, do: null, mecze: 19, gole: 0 },
  ];
  const kopia = JSON.parse(JSON.stringify(z)) as Zawodnik; kopia.kariera = zly;
  const st = { ...s, zawodnicy: { [kopia.id]: kopia } } as StanGry;
  const przed = sprawdzKariere(zly, kontekstZawodnika(s, kopia)).length;
  uporzadkujKariery(st);
  const po = sprawdzKariere(kopia.kariera, kontekstZawodnika(s, kopia));
  console.log(`\nMigracja starego zapisu (dawny błędny wpis): naruszeń przed ${przed}, po ${po.length} — ${opisK(kopia.kariera)}`);
  if (po.length) blad("migracja: " + po.map((x) => x.opis).join("; "));
  const su = sumyKariery(kopia.kariera);
  console.log(`  suma po migracji: ${su.mecze} m. w lidze, osobno rezerwy ${su.rezMecze} (zamiast 38 liczonych podwójnie)`);
}

// ——— przebieg ———
if (arg.includes("--wszystkie-regiony")) {
  let suma = 0;
  for (const sc of SCIEZKI) { const sw = nowaGra("Tester", sc); suma += Object.keys(sw.zawodnicy).length; sprawdzSwiat(sw, sc.nazwa); }
  console.log(`\nWszystkie regiony (${SCIEZKI.length}): ${suma} zawodników sprawdzonych; ${bledy ? `BŁĘDY: ${bledy}` : "0 naruszeń"}`);
}
const sc = SCIEZKI[REGION % SCIEZKI.length];
console.log(`Region: ${sc.nazwa}`);
let t = Date.now();
const s = nowaGra("Tester", sc);
console.log(`Świat: ${Object.keys(s.zawodnicy).length} zawodników (${Date.now() - t} ms)`);
sprawdzSwiat(s, "Start");
pokrycie(s);
if (POKAZ) pokazZawodnika(s, POKAZ);
for (const f of ["Łukasz Bomba", "Damian Węglarz"]) if (!POKAZ) pokazZawodnika(s, f);
fuzz(FUZZ);
migracja(s);
if (SEZONY > 0) {
  rozpocznijKariere(s, s.ligi[Math.min(s.ligi.length - 1, 3)].kluby[0]);
  let zw = 0;
  for (let n = 0; n < SEZONY; n++) {
    t = Date.now();
    let dni = 0;
    while (!s.koniecSezonu && !s.zwolniony && dni++ < 700) { ustawAutoBadania(s, true); dalejDzien(s); }
    sprawdzSwiat(s, `Koniec sezonu ${s.sezon}/${(s.sezon + 1) % 100} (${dni} dni, ${((Date.now() - t) / 1000).toFixed(0)} s)`);
    if (s.zwolniony) { // trener gracza zwolniony — symulacja świata idzie dalej z innym klubem
      const nowy = s.ligi[Math.min(s.ligi.length - 1, 4)].kluby.find((id) => id !== s.mojKlub)!;
      console.log(`  (trener zwolniony — dalej w klubie ${s.kluby[nowy].nazwa})`);
      rozpocznijKariere(s, nowy);
      if (!s.koniecSezonu && zw++ < 3) { n--; continue; }
    }
    nowySezon(s);
    sprawdzSwiat(s, `Po starcie sezonu ${s.sezon}/${(s.sezon + 1) % 100}`);
  }
  // przykłady karier po sezonach: wypożyczeni i transferowani w grze
  const wyp = Object.values(s.zawodnicy).filter((z) => z.kariera.some((w) => w.wypozyczenie && w.od >= 2026)).slice(0, 3);
  for (const z of wyp) console.log(`  przykład (wypożyczenie w grze): ${z.imie} ${z.nazwisko}: ${opisK(z.kariera)}`);
  const tr = Object.values(s.zawodnicy).filter((z) => z.realny && z.kariera.filter((w) => w.od >= 2026).length >= 2).slice(0, 3);
  for (const z of tr) console.log(`  przykład (transfer w grze): ${z.imie} ${z.nazwisko}: ${opisK(z.kariera)}`);
}
console.log(`\n${bledy ? `BŁĘDY: ${bledy}` : "OK — 0 naruszeń reguł spójności"}`);
process.exit(bledy ? 1 : 0);
