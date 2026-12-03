// Tester „Studia życia klubu” (src/engine/generatorZyciaKlubu):
//   npx tsx scripts/zycie-klubu/tester.ts [probka|unikalnosc|determinizm|sezon|wszystko] [--dni N] [--sciezek N]
// • probka      — ludzie (z DNA i charakterem), relacje, sprawy dnia i kalendarz dla klubów z kilku szczebli i województw
// • unikalnosc  — ile różnych tekstów spraw dnia (kluby × dni), unikalność DNA osób w całym świecie
// • determinizm — ten sam stan (głęboka kopia) → identyczne osoby, sprawy, relacje i kalendarz
// • sezon       — pełny sezon dzień po dniu (dalejDzien) na kilku szczeblach: wiadomości/tydzień (limit), decyzje, skutki
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { decyzjeZycia, kalendarzKlubu, kontekstZycia, LIMIT_TYG, migawkaZycia, NAZWA_RELACJI, odpowiedzZycia, osobyKlubu, sluchaczeZycia, sprawyDnia, stanZycia } from "../../src/engine/generatorZyciaKlubu";
import { Los } from "../../src/engine/generatorSwiata/los";
import { wojKlubu } from "../../src/engine/regiony";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const tryb = argv.find((a) => !a.startsWith("--")) ?? "wszystko";
const opt = (n: string, d: number) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? Number(argv[i + 1]) : d; };
const DNI = opt("dni", 60), SCIEZEK = opt("sciezek", 5);
console.warn = () => {};
const linia = (t = "") => console.log(t);
let bledy = 0;
const blad = (t: string) => { bledy++; console.log(`  ✗ BŁĄD: ${t}`); };

// świat z kilku województw (różne ścieżki z prawdziwymi klubami) + domyślny
function swiaty(): { nazwa: string; s: StanGry }[] {
  const wyb = new Los("tester-sciezki").kilka(SCIEZKI.slice(0, -1), Math.max(1, SCIEZEK - 1));
  return [...wyb.map((sc) => ({ nazwa: sc.nazwa, s: nowaGra("Tester", sc) })), { nazwa: "domyślna", s: nowaGra("Tester") }];
}
const dzienDaty = (rok: number, m: number, d: number) => new Date(rok, m - 1, d);

function probka(lista: { nazwa: string; s: StanGry }[]) {
  linia("════════ PRÓBKA: kluby z różnych szczebli i województw ════════");
  for (const { nazwa, s } of lista.slice(0, 3)) {
    for (const poz of [1, 3, 5, 7, 8]) {
      const liga = s.ligi[poz - 1]; if (!liga) continue;
      const id = liga.kluby[new Los("t", nazwa, poz).int(0, liga.kluby.length - 1)]; const k = s.kluby[id];
      const m = migawkaZycia(s, id)!;
      linia(`\n── ${k.nazwa} (${k.miasto}, ${k.woj ?? wojKlubu(k) ?? "?"}) — ${liga.nazwa} · ${m.szczebel} · ścieżka: ${nazwa}`);
      linia(`   Ludzie (${m.osoby.length}): ` + m.osoby.slice(0, 9).map((o) => `${o.imie} ${o.nazwisko} — ${o.funkcja}${o.zawod ? ` [${o.zawod}]` : ""} {${o.charakter.cechy.join("; ")}}`).join("\n      "));
      const rel = m.relacje.slice(0, 3);
      linia("   Relacje: " + rel.map((r) => { const a = m.osoby.find((o) => o.id === r.a)!, b = m.osoby.find((o) => o.id === r.b)!; return `${a.potocznie} ↔ ${b.potocznie}: ${NAZWA_RELACJI[r.typ]} (${r.wartosc}) — ${r.powod}`; }).join("\n            "));
      linia(`   Atmosfera: ${m.atmosfera}/100`);
      for (const [mm, dd] of [[4, 22], [8, 9], [11, 14], [1, 20]]) {
        const rok = mm >= 7 ? s.sezon : s.sezon + 1;
        const c = kontekstZycia(s, id, dzienDaty(rok, mm, dd))!;
        for (const p of sprawyDnia(s, c, osobyKlubu(s, id))) linia(`   [${dd}.${mm}] (${p.kategoria}) ${p.tekst}`);
      }
      linia("   Kalendarz: " + kalendarzKlubu(s, id).map((w) => `${w.data} ${w.tytul}`).join(" | "));
    }
  }
}

function unikalnosc(lista: { nazwa: string; s: StanGry }[]) {
  linia(`\n════════ UNIKALNOŚĆ (kluby × ${DNI} dni) ════════`);
  // unikalność liczona W OBRĘBIE świata: ten sam prawdziwy klub w dwóch ścieżkach ma (celowo, deterministycznie) te same sprawy
  let razem = 0, unikalnych = 0; const teksty = new Set<string>(); const naKod = new Map<string, Set<string>>();
  const dna = new Map<number, string>(); let kolizjeDna = 0; let osob = 0;
  for (const { s } of lista) {
    for (const k of Object.values(s.kluby)) {
      if (k.rezerwaDla || k.pozaLiga) continue;
      for (const o of osobyKlubu(s, k.id)) {
        osob++;
        const juz = dna.get(o.dna);
        if (juz && juz !== o.id) kolizjeDna++;
        dna.set(o.dna, o.id);
      }
    }
    const wSwiecie = new Set<string>();
    const kluby = new Los("u", s.sezon).kilka(Object.values(s.kluby).filter((k) => !k.rezerwaDla && !k.pozaLiga), 40);
    for (const k of kluby) for (let d = 0; d < DNI; d++) {
      const data = dzienDaty(s.sezon, 8, 1); data.setDate(data.getDate() + d * 5);
      const c = kontekstZycia(s, k.id, data)!;
      for (const p of sprawyDnia(s, c, osobyKlubu(s, k.id))) { razem++; teksty.add(p.tekst); wSwiecie.add(p.tekst); if (!naKod.has(p.kod)) naKod.set(p.kod, new Set()); naKod.get(p.kod)!.add(p.tekst); }
    }
    unikalnych += wSwiecie.size;
  }
  const pct = (100 * unikalnych) / Math.max(1, razem);
  linia(`  sprawy dnia: ${razem} tekstów, unikalnych w obrębie świata ${unikalnych} (${pct.toFixed(1)}%), różnych we wszystkich światach ${teksty.size}`);
  linia("  per rodzaj: " + [...naKod.entries()].sort((a, b) => b[1].size - a[1].size).map(([k, v]) => `${k}:${v.size}`).join(" "));
  linia(`  osoby: ${osob}, kolizje DNA między różnymi osobami: ${kolizjeDna}`);
  if (pct < 85) blad(`za mało unikalnych tekstów (${pct.toFixed(1)}% < 85%)`);
  if (kolizjeDna > 0) blad(`kolizje DNA: ${kolizjeDna}`);
  // emoji / wulgaryzmy / prawdziwe marki — szybki filtr
  const zakazane = /orlen|lotos|biedronk|lidl|żabk|polsat|tvn|canal\+|onet|interia|wp\.pl|kurwa|chuj|pierdol/i;
  for (const t of teksty) if (zakazane.test(t)) blad(`zakazane słowo/marka: ${t.slice(0, 80)}`);
  for (const t of teksty) if (/undefined|NaN|\[object|\{[a-z]+\}/.test(t)) { blad(`niewypełniony szablon: ${t.slice(0, 100)}`); break; }
}

function determinizm(lista: { nazwa: string; s: StanGry }[]) {
  linia("\n════════ DETERMINIZM ════════");
  const { s } = lista[0];
  const kopia = JSON.parse(JSON.stringify(s)) as StanGry;
  let roznice = 0, sprawdzone = 0;
  for (const k of new Los("det").kilka(Object.values(s.kluby), 30)) {
    const a = migawkaZycia(s, k.id), b = migawkaZycia(kopia, k.id);
    const ja = JSON.stringify({ o: a?.osoby.map((o) => [o.id, o.imie, o.nazwisko, o.dna, o.charakter.cechy]), r: a?.relacje.slice(0, 10), s: a?.sprawy, kal: a?.kalendarz });
    const jb = JSON.stringify({ o: b?.osoby.map((o) => [o.id, o.imie, o.nazwisko, o.dna, o.charakter.cechy]), r: b?.relacje.slice(0, 10), s: b?.sprawy, kal: b?.kalendarz });
    sprawdzone++; if (ja !== jb) { roznice++; if (roznice <= 2) blad(`różnica dla ${k.nazwa}`); }
  }
  linia(`  ${sprawdzone} klubów: ${roznice ? `${roznice} różnic` : "identyczne wyniki na kopii stanu"}`);
}

function sezon() {
  linia("\n════════ SEZON DZIEŃ PO DNIU (wiadomości, decyzje, skutki) ════════");
  for (const [poz, sc] of [[2, undefined], [5, SCIEZKI[0]], [8, SCIEZKI[3]]] as const) {
    const s = sc ? nowaGra("Tester", sc) : nowaGra("Tester");
    const id = s.ligi[poz - 1].kluby[3]; rozpocznijKariere(s, id);
    let biez: string[] = []; const fn = (t: string) => biez.push(t); sluchaczeZycia.push(fn);
    const tyg = new Map<number, number>(); const probki: string[] = []; let dec = 0, odp = 0;
    const los = new Los("tester-odp", poz);
    let dni = 0;
    while (!s.koniecSezonu && !s.zwolniony && dni++ < 400) {
      ustawAutoBadania(s, true);
      dalejDzien(s);
      for (const d of decyzjeZycia(s)) if (d.decyzja.start === s.licznikDni) { dec++; probki.push(`  📌 ${d.decyzja.tytul}\n     ${d.decyzja.tekst}\n     [${d.decyzja.opcje.map((o) => o.etykieta).join(" | ")}]`); }
      for (const d of decyzjeZycia(s)) if (los.szansa(0.25)) { odp++; probki.push("  → " + odpowiedzZycia(s, d.id, los.z(d.decyzja.opcje).id)); }
      const t = Math.floor((s.licznikDni ?? 0) / 7);
      for (const w of biez) { tyg.set(t, (tyg.get(t) ?? 0) + 1); if (!/czeka na Twoją decyzję/.test(w) && !w.startsWith("  →")) probki.push("  ✉ " + w.replace(/\n/g, "\n    ")); }
      biez = [];
    }
    sluchaczeZycia.splice(sluchaczeZycia.indexOf(fn), 1);
    const st = stanZycia(s);
    const maks = Math.max(0, ...tyg.values()); const sr = [...tyg.values()].reduce((a, b) => a + b, 0) / Math.max(1, Math.floor(dni / 7));
    linia(`\n── ${s.kluby[id].nazwa} (${s.ligi[poz - 1].nazwa}) — ${dni} dni`);
    linia(`  wiadomości/tydzień: śr. ${sr.toFixed(2)}, maks. ${maks} (limit ${LIMIT_TYG} + wyniki decyzji); decyzji: ${dec}, odpowiedzi gracza: ${odp}, w pamięci: ${st.pamiec.length}`);
    linia(`  atmosfera (nastrój): ${st.nastroj}, zmienione relacje: ${Object.keys(st.relacje).length}, sympatie: ${Object.keys(st.sympatia).length}`);
    if (maks > LIMIT_TYG + 2) blad(`za dużo wiadomości w tygodniu (${maks})`);
    if (dec === 0) blad("brak decyzji w sezonie");
    for (const p of new Los("tester-probki", poz).kilka(probki, 14)) linia(p);
  }
}

const lista = tryb === "sezon" ? [] : swiaty();
if (tryb === "probka" || tryb === "wszystko") probka(lista);
if (tryb === "unikalnosc" || tryb === "wszystko") unikalnosc(lista);
if (tryb === "determinizm" || tryb === "wszystko") determinizm(lista);
if (tryb === "sezon" || tryb === "wszystko") sezon();
linia(`\n${bledy ? `✗ BŁĘDY: ${bledy}` : "✓ OK — brak błędów"}`);
process.exit(bledy ? 1 : 0);
