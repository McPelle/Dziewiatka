// Audyt 2026 — fuzzer kariery: gra botem (scripts/testy-gry) i wyłapuje to, czego inwarianty testów gry nie widzą:
//  • teksty: polszczyzna (liczebniki „2 goli”, „5 bramki”), podwójne spacje, „undefined/NaN/null”, puste nawiasy, „ ,”;
//  • realia wg szczebla: pensje (zł/kolejkę → zł/mies.), wiek, kasa klubów, pojemność stadionów, frekwencja, kwoty transferów;
//  • spójność statystyk: gole zawodników vs gole drużyny w tabeli, mecze > kolejek, kartki/zawieszenia ujemne.
// Uruchomienie (jedna kariera na proces — pamięć):
//   npx tsx scripts/audyt-2026/fuzzer.ts <ziarno> <sciezkaId> <poziom> [istniejacy|wlasny] [sezony=1] [dni]
//   npx tsx scripts/audyt-2026/fuzzer.ts --lista            # ścieżki i liczba szczebli
// Wynik: JSON na stdout (linia @@WYNIK) + czytelne podsumowanie na stderr.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { SCIEZKI } from "../../src/data/sciezki";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon } from "../../src/engine/sezon";
import { zapisZTekstu } from "../../src/ui/zapis";
import type { StanGry } from "../../src/engine/types";
import { startKariery } from "../testy-gry/kariera";
import { Bot } from "../testy-gry/bot";
import type { Scenariusz } from "../testy-gry/scenariusze";
import fs from "node:fs";
import { statyKlubowe } from "../../src/engine/statyKlubowe";

if (process.argv[2] === "--lista") {
  for (const s of SCIEZKI) console.log(`${s.id}\t${s.ligi.length}\t${s.nazwa}`);
  process.exit(0);
}
const [zi, sciezkaId, poz, typ = "istniejacy", sez = "1", dniMax = "0"] = process.argv.slice(2);
const sc: Scenariusz = { nr: 0, ziarno: Number(zi) >>> 0, woj: "", sciezkaId, poziom: Number(poz), typ: typ as Scenariusz["typ"], tryb: "kariera", klubIdx: Number(zi) % 997 };

// ——— reguły tekstowe ———
const LICZ_GEN = /(?<![\d,.:\-–/])\b(\d+)\s+(goli|bramek|meczów|punktów|kolejek|dni|tygodni|minut|sezonów|lat|razy|asyst|kartek|spotkań|zwycięstw|porażek|remisów|miejsc|trofeów|tytułów)(?![\p{L}])/gu;
const LICZ_MIAN = /(?<![\d,.:\-–/])\b(\d+)\s+(gole|bramki|mecze|punkty|kolejki|tygodnie|minuty|sezony|asysty|kartki|spotkania|zwycięstwa|porażki|remisy|miejsca|trofea|tytuły|gol|bramka|mecz|punkt|kolejka|minuta|sezon|asysta|kartka|zwycięstwo|porażka|remis|dzień|tydzień)(?![\p{L}])/gu;
const POJ: Record<string, string> = { gol: "1", bramka: "1", mecz: "1", punkt: "1", kolejka: "1", minuta: "1", sezon: "1", asysta: "1", kartka: "1", zwycięstwo: "1", porażka: "1", remis: "1", "dzień": "1", "tydzień": "1" };
function formaOk(n: number): "1" | "2-4" | "5+" { if (n === 1) return "1"; const j = n % 10, d = n % 100; return j >= 2 && j <= 4 && (d < 12 || d > 14) ? "2-4" : "5+"; }
function bledyTekstu(t: string): string[] {
  const out: string[] = [];
  if (/\bundefined\b|\bNaN\b|\[object |\bnull\b(?! ?%)|Infinity/.test(t)) out.push("dziura");
  if (/\S {2,}\S/.test(t)) out.push("podwójna-spacja");
  if (/ [,.;:!?](?!\.)/.test(t) && !/ \.\.\./.test(t) && !/\d [.,]\d/.test(t)) out.push("spacja-przed-interpunkcją");
  if (/\(\s*\)|„\s*”|"\s*"/.test(t)) out.push("puste-nawiasy");
  if (/,,|\.\.(?!\.)/.test(t)) out.push("podwójna-interpunkcja");
  for (const m of t.matchAll(LICZ_GEN)) {
    const n = Number(m[1]); const f = formaOk(n); const przed = t.slice(Math.max(0, (m.index ?? 0) - 12), m.index).toLowerCase();
    if (/\b(z|ze|od|do|bez|około|ok\.|ponad|spośród|dla|u|wśród|blisko|kilku|z ostatnich|w ciągu|seria|serię|serii|passa|passę|passy|bilans|po|w)\s*$/.test(przed)) continue; // dopełniacz po przyimku — poprawny
    if (m[2] === "dni" || m[2] === "razy") { if (n === 1) out.push(`liczebnik:${m[0]}`); continue; }
    if (f !== "5+") out.push(`liczebnik:${m[0]}`);
  }
  for (const m of t.matchAll(LICZ_MIAN)) {
    const n = Number(m[1]); const f = formaOk(n);
    if (POJ[m[2]]) { if (f !== "1") out.push(`liczebnik:${m[0]}`); }
    else if (f !== "2-4") out.push(`liczebnik:${m[0]}`);
  }
  return out;
}

// ——— przebieg ———
ustawZiarno(sc.ziarno);
const log = console.log; console.log = () => {}; const warnLog: string[] = []; console.warn = (...a: unknown[]) => { if (warnLog.length < 30) warnLog.push(a.map(String).join(" ").slice(0, 300)); }; console.error = console.warn;
let s: StanGry = startKariery(sc);
const bot = new Bot(sc.ziarno);
const teksty = new Map<string, { n: number; przyklad: string; zrodlo: string }>();
const widziane = new Set<string>();
const wyjatki: string[] = [];
const zbierz = (t: unknown, zrodlo: string) => {
  if (typeof t !== "string" || !t || widziane.has(t)) return; widziane.add(t);
  for (const b of bledyTekstu(t)) { const kl = `${b.startsWith("liczebnik") ? b.toLowerCase() : b}|${zrodlo}`; const e = teksty.get(kl); if (e) e.n++; else teksty.set(kl, { n: 1, przyklad: t.slice(0, 220), zrodlo }); }
};
const zbierzDzien = () => {
  for (const w of s.wiadomosci.slice(0, 15)) zbierz(w.tekst, "wiadomosc");
  for (const r of (s.raportyDni ?? []).slice(0, 2)) { zbierz(r.tytul, "raport-tytul"); for (const w of r.wpisy) zbierz(w, "raport-wpis"); }
  const k = s.konferencja; if (k) { zbierz(k.pytanie, "konferencja"); for (const o of k.opcje) zbierz(o.tekst, "konferencja-opcja"); }
  for (const a of (s.prasa ?? []).slice(0, 5) as unknown as Record<string, unknown>[]) for (const v of Object.values(a)) zbierz(v, "prasa");
  for (const a of (s.social ?? []).slice(0, 8) as unknown as Record<string, unknown>[]) for (const v of Object.values(a)) zbierz(v, "social");
};
// Audyt 2026: z.mecze / z.gole liczą wszystkie rozgrywki — dzienne przyrosty w dniach bez meczu ligowego klubu
// (puchary, sparingi) odkładamy osobno, żeby kontrola „mecze>kolejek” / „gole-zawodników>drużyny” porównywała tylko ligę.
const pozaLiga: Record<string, { m: number; g: number }> = {};
function meczeLigoweKlubow(s: StanGry): Record<string, number> {
  const o: Record<string, number> = {};
  for (const l of s.ligi) for (const kol of l.wyniki) for (const w of kol) { o[w.dom] = (o[w.dom] ?? 0) + 1; o[w.gosc] = (o[w.gosc] ?? 0) + 1; }
  return o;
}
function migawka(s: StanGry) {
  const z: Record<string, [string, number, number]> = {};
  for (const l of s.ligi) for (const id of l.kluby) for (const zid of s.kluby[id]?.zawodnicy ?? []) { const x = s.zawodnicy[zid]; if (x) z[zid] = [id, x.mecze, x.gole]; }
  return { lig: meczeLigoweKlubow(s), z };
}
function odejmijPuchary(s: StanGry, p: ReturnType<typeof migawka>) {
  const lig = meczeLigoweKlubow(s);
  for (const [zid, [klub, m, g]] of Object.entries(p.z)) {
    const x = s.zawodnicy[zid]; if (!x) continue;
    const dm = x.mecze - m, dg = x.gole - g; if (dm <= 0 && dg <= 0) continue;
    const ligowe = (lig[klub] ?? 0) - (p.lig[klub] ?? 0);
    const e = (pozaLiga[zid] ??= { m: 0, g: 0 });
    // w dniu meczu ligowego klubu przyrost ponad jeden mecz (np. puchar tego samego dnia) też jest poza ligą
    e.m += Math.max(0, dm - ligowe); if (ligowe <= 0) e.g += Math.max(0, dg);
  }
}
const SEZ = Number(sez), DNI = Number(dniMax);
let dni = 0;
const stanySezonow: ReturnType<typeof realia>[] = [];
const spojnosc: string[] = [];
for (let i = 0; i < SEZ; i++) {
  let d = 0;
  while (!s.koniecSezonu && d < 520) {
    bot.dzien(s); for (const b of bot.bledy.splice(0)) wyjatki.push(`${b.akcja}: ${b.komunikat} @ ${b.stos?.split("\n")[1]?.trim()}`);
    const przed = migawka(s);
    try { dalejDzien(s); } catch (e) { wyjatki.push(`dalejDzien: ${(e as Error).message} @ ${(e as Error).stack?.split("\n").slice(1, 3).join(" | ")}`); s.dzien = Math.min(6, (s.dzien ?? 0) + 1); if (wyjatki.length > 30) break; }
    odejmijPuchary(s, przed);
    zbierzDzien(); d++; dni++;
    if (DNI && dni >= DNI) break;
  }
  stanySezonow.push(realia(s));
  spojnosc.push(...sprawdzSpojnosc(s));
  if (DNI && dni >= DNI) break;
  for (const k of Object.keys(pozaLiga)) delete pozaLiga[k]; // nowy sezon zeruje z.mecze / z.gole
  try { bot.koniecSezonu(s); nowySezon(s); s = zapisZTekstu(JSON.stringify(s)); } catch (e) { wyjatki.push(`nowySezon/wczytanie: ${(e as Error).message} @ ${(e as Error).stack?.split("\n").slice(1, 3).join(" | ")}`); break; }
  zbierzDzien();
}
// wszystkie napisy stanu (kluby, zawodnicy: nazwy, opisy; historia) — jednorazowo
for (const h of s.historia ?? []) for (const v of Object.values(h)) zbierz(v, "historia");
for (const w of s.wiadomosci) zbierz(w.tekst, "wiadomosc");

// AUDYT_ZRZUT=plik — wszystkie unikalne teksty (do ręcznego czytania pod kątem realiów)
if (process.env.AUDYT_ZRZUT) fs.writeFileSync(process.env.AUDYT_ZRZUT, [...widziane].join("\n"));

function mediana(a: number[]) { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; }
function kw(a: number[], q: number) { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * q))]; }
function realia(s: StanGry) {
  const out: Record<string, unknown> = { sezon: s.sezon, kolejka: s.kolejka };
  const poz: Record<number, { pensje: number[]; wiek: number[]; kasa: number[]; poj: number[]; umiej: number[]; kadra: number[]; obcy: number; zaw: number; ponad40: string[]; ponizej16: string[]; bezPensji: number }> = {};
  for (const l of s.ligi) for (const id of l.kluby) {
    const k = s.kluby[id]; if (!k) continue; const p = (poz[l.poziom] ??= { pensje: [], wiek: [], kasa: [], poj: [], umiej: [], kadra: [], obcy: 0, zaw: 0, ponad40: [], ponizej16: [], bezPensji: 0 });
    p.kasa.push(k.kasa); p.poj.push(k.pojemnosc); p.kadra.push(k.zawodnicy.length);
    for (const zid of k.zawodnicy) { const z = s.zawodnicy[zid]; if (!z) continue; p.zaw++; p.pensje.push(z.pensja); p.wiek.push(z.wiek); p.umiej.push(z.umiej); if (z.kraj && z.kraj !== "Polska") p.obcy++; if (z.wiek > 40) p.ponad40.push(`${z.imie} ${z.nazwisko} ${z.wiek} (${k.nazwa})`); if (z.wiek < 16) p.ponizej16.push(`${z.imie} ${z.nazwisko} ${z.wiek} (${k.nazwa})`); if (!z.pensja && z.kontraktTyp !== "amator") p.bezPensji++; }
  }
  out.poziomy = Object.fromEntries(Object.entries(poz).map(([k, p]) => [k, {
    liga: s.ligi.find((l) => l.poziom === Number(k))?.nazwa, pensjaMed: mediana(p.pensje), pensjaP90: kw(p.pensje, 0.9), pensjaMax: Math.max(...p.pensje), wiekMed: mediana(p.wiek), wiekMin: Math.min(...p.wiek), wiekMax: Math.max(...p.wiek),
    kasaMed: mediana(p.kasa), kasaMin: Math.min(...p.kasa), kasaMax: Math.max(...p.kasa), pojMed: mediana(p.poj), pojMin: Math.min(...p.poj), pojMax: Math.max(...p.poj), umiejMed: Math.round(mediana(p.umiej)), kadraMin: Math.min(...p.kadra), kadraMax: Math.max(...p.kadra), obcyProc: Math.round((p.obcy / Math.max(1, p.zaw)) * 100), ponad40: p.ponad40.slice(0, 5), ponizej16: p.ponizej16.slice(0, 5), bezPensji: p.bezPensji,
  }]));
  out.maleKadry = s.ligi.flatMap((l) => l.kluby.map((id) => s.kluby[id]).filter((k) => k && k.zawodnicy.length < 15 && !k.wycofany).map((k) => `${k.nazwa} (${l.nazwa}): ${k.zawodnicy.length} zawodników, kasa ${Math.round(k.kasa)}`)).slice(0, 20);
  const mk = s.kluby[s.mojKlub];
  out.moj = mk ? { nazwa: mk.nazwa, poziom: mk.poziom, kasa: mk.kasa, poj: mk.pojemnosc, widzowie: s.widzowieOstatniDom?.widzowie, sponsorzy: s.sponsorzy.map((x) => `${x.nazwa}:${(x as unknown as { kwota?: number }).kwota ?? ""}`), trenerPensja: s.trenerPensja, zarzad: s.zarzad } : null;
  return out;
}
function sprawdzSpojnosc(s: StanGry): string[] {
  const out: string[] = [];
  for (const l of s.ligi) {
    const rozegrane = l.wyniki.filter((w) => w.length).length;
    const golePerKlub: Record<string, number> = {};
    for (const kol of l.wyniki) for (const w of kol) { if (w.anulowany) continue; golePerKlub[w.dom] = (golePerKlub[w.dom] ?? 0) + w.gd; golePerKlub[w.gosc] = (golePerKlub[w.gosc] ?? 0) + w.gg; }
    for (const id of l.kluby) {
      const k = s.kluby[id]; if (!k) continue;
      let sumaGoli = 0;
      for (const zid of k.zawodnicy) { const z0 = s.zawodnicy[zid]; if (!z0) continue; const pl = pozaLiga[zid]; const kl = statyKlubowe(s, z0); /* r6: tylko dorobek w barwach tego klubu */ const z = { ...z0, mecze: Math.max(0, kl.mecze - (pl?.m ?? 0)), gole: Math.max(0, kl.gole - (pl?.g ?? 0)) }; sumaGoli += z.gole; if (z.mecze > rozegrane + 2) out.push(`mecze>kolejek: ${z.imie} ${z.nazwisko} (${k.nazwa}, ${l.nazwa}) ${z.mecze} meczów przy ${rozegrane} kolejkach`); if (z0.gole < 0 || z0.kartki < 0 || z0.zawieszenie < 0) out.push(`ujemne: ${z.imie} ${z.nazwisko}`); if (z.poz === "BR" && z.gole > 3) out.push(`bramkarz-strzelec: ${z.imie} ${z.nazwisko} ${z.gole} goli`); }
      const druzyna = golePerKlub[id] ?? 0;
      if (sumaGoli > druzyna + 3 && id === s.mojKlub) out.push(`gole-zawodników>drużyny: ${k.nazwa} (${l.nazwa}) zawodnicy ${sumaGoli}, drużyna ${druzyna}`);
    }
  }
  return [...new Set(out)].slice(0, 40);
}

console.log = log;
const wynik = {
  kod: `${sc.ziarno}:${sc.sciezkaId}:${sc.poziom}:${sc.typ}`, klub: s.kluby[s.mojKlub]?.nazwa, dni, wyjatki: [...new Set(wyjatki)].slice(0, 30),
  teksty: [...teksty.entries()].map(([k, v]) => ({ k, ...v })).sort((a, b) => b.n - a.n), realia: stanySezonow, spojnosc, konsola: warnLog,
};
process.stdout.write("@@WYNIK" + JSON.stringify(wynik) + "\n");
process.stderr.write(`[${wynik.kod}] ${wynik.klub}: ${dni} dni, wyjątków ${wynik.wyjatki.length}, problemów tekstu ${wynik.teksty.length}, spójność ${spojnosc.length}\n`);
