// Tester WSZYSTKICH systemów rozmów (łatka 2.0.1) — każdy przez wspólny rejestr generatora rozmów, w obu trybach:
//  A. każdy system osobno: duża próbka, 0 identycznych pełnych tekstów (przemowy przed/przerwa/po, szatnia przed meczem,
//     mowa przed meczem i w przerwie z meczu na żywo, konferencje, rozmowy 1:1, szybkie rozmowy, zarząd, sponsorzy,
//     tekst stały przez API negocjacji 2.0.2);
//  B. łącznie: wszystkie systemy przez 10 sezonów w karierze menedżera i w karierze zawodnika — 0 duplikatów w każdym zapisie
//     (plus dni kariery zawodnika z odprawami trenera AI);
//  C. parytet: oba tryby wołają te same funkcje generatora (licznik rejestru + importy modułów).
//   npx tsx scripts/latka201/test_systemy.ts [--ile 6000]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { performance } from "node:perf_hooks";
import { readFileSync } from "node:fs";
import { join as sciezkaGry } from "node:path";
const GRA = sciezkaGry(__dirname, "../..");   // katalog gry wg położenia skryptu — działa z dowolnego katalogu startowego
import type { StanGry, Wynik } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { SCIEZKI } from "../../src/data/sciezki";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika } from "../../src/engine/karieraZawodnika";
import { przemowaTrenera, tekstRozmowy, licznikSystemow, wyzerujLicznikSystemow, SYSTEMY_ROZMOW, type TypPrzemowy } from "../../src/engine/generatorRozmow";
import { rozpocznijRozmowe } from "../../src/engine/generatorRozmow/silnik";
import { rozmowcaZawodnik } from "../../src/engine/generatorRozmow/osobowosc";
import { rozpocznijMeczNaZywo, mowaWPrzerwie, type Mowa } from "../../src/engine/meczNaZywo";
import { mowaPrzedMeczem, rozmowySzatni, type MowaPrzed } from "../../src/engine/przedmecz";
import { konferencjaPrzed, konferencjaPo } from "../../src/engine/konferencje";
import { tematyRozmowy, zastosujRozmowe } from "../../src/engine/rozmowy";
import { budzetSezonu, wybierzWariant, kwartalZarzadu } from "../../src/engine/budzetZarzadu";
import { stanSponsoringu } from "../../src/engine/generatorSponsorow/stan";
import { szukajPartnerow } from "../../src/engine/generatorSponsorow";
import { negocjuj, ZADANIA, zadanieDostepne } from "../../src/engine/generatorSponsorow/negocjacje";
import { rozmowaSponsora } from "../../src/engine/generatorRozmow/sceny";
import { sprawdzTekst } from "../lowca-bledow/korektor";

const argv = process.argv.slice(2);
const ILE = Number(argv[argv.indexOf("--ile") + 1] || 6000) || 6000;
let bledy = 0;
const wynik = (ok: boolean, opis: string, info: string[] = []) => { console.log(`${ok ? "✓" : "✗"} ${opis}`); for (const i of info) console.log(`   ${i}`); if (!ok) bledy++; };

class Zbior { n = 0; dupl = 0; t = new Set<string>(); dodaj(x: string) { this.n++; const k = x.replace(/\s+/g, " ").trim(); if (this.t.has(k)) this.dupl++; else this.t.add(k); } }

function swiatMenedzera(ziarno: number): StanGry {
  ustawZiarno(ziarno);
  const s = nowaGra("Robert Szatniowy", SCIEZKI.find((x) => x.id === "krakow-i")!);
  rozpocznijKariere(s, s.ligi[0].kluby[0]); s.taktyka.auto = true;
  return s;
}
function swiatZawodnika(ziarno: number): StanGry {
  ustawZiarno(ziarno);
  let s = swiatDlaKreatora("krakow-i");
  const kl = klubyStartowe(s, "amator");
  s = stworzKariereZawodnika(s, { imie: "Szymon", nazwisko: "Rozmowny", dataUr: "03.03.2004", pozS: "SP", noga: "prawa", wzrost: 181, start: "amator", klubId: kl[0].klubId, numer: 8 });
  return s;
}
/** Moment w zapisie: sezon, kolejka, dzień (rozmowy w różnych dniach kariery). */
function moment(s: StanGry, sezon: number, kolejka: number, dzien: number) { s.sezon = sezon; s.kolejka = kolejka; (s as { licznikDni?: number }).licznikDni = dzien; s.dzien = dzien % 7; }

const TYPY_PRZED: TypPrzemowy[] = ["motywacja", "spokoj", "taktyka", "kibice", "presja", "kapitan"];
const TYPY_PRZERWA: TypPrzemowy[] = ["pochwala", "spokoj", "wiara", "ochrzan"];
const TYPY_PO: TypPrzemowy[] = ["wygrana", "remis", "porazka"];

/** Wszystkie systemy na jednym zapisie, przez `sezony` sezonów, po `naSezon` próbek na system. */
function wszystkieSystemy(s: StanGry, sezony: number, naSezon: number, Z: Record<string, Zbior>, laczny: Zbior, bledyKor: string[], tylko?: string) {
  const klub = s.mojKlub; const liga = s.ligi.find((l) => l.kluby.includes(klub))!; const rywale = liga.kluby.filter((k) => k !== klub);
  const kadra = s.kluby[klub].zawodnicy.filter((id) => s.zawodnicy[id]);
  const ma = (sys: string) => !tylko || sys.startsWith(tylko);
  const dodaj = (sys: string, t: string) => { (Z[sys] ??= new Zbior()).dodaj(t); laczny.dodaj(t); if (bledyKor.length < 6) for (const u of sprawdzTekst(t)) if (u.waga === "blad") bledyKor.push(`${sys}: ${u.opis} — „${u.fragment}”`); };
  for (let sez = 0; sez < sezony; sez++) for (let i = 0; i < naSezon; i++) {
    const sezon = 2026 + sez, kol = i % 30, dz = sezon * 400 + i * 3;
    moment(s, sezon, kol, dz);
    const ryw = rywale[i % rywale.length]; const kap = s.zawodnicy[kadra[i % kadra.length]];
    // przemowy trenera (szatnia przed meczem, przerwa, po meczu)
    if (ma("przemowa przed")) dodaj("przemowa przed", przemowaTrenera(s, { rodzaj: "przed", typ: TYPY_PRZED[i % 6], klubId: klub, rywalId: ryw, kapitan: kap, formacja: "4-4-2", pressing: ["wysoki", "sredni", "niski"][i % 3] }));
    if (ma("przemowa przerwa")) dodaj("przemowa przerwa", przemowaTrenera(s, { rodzaj: "przerwa", typ: TYPY_PRZERWA[i % 4], klubId: klub, rywalId: ryw, moje: i % 3, ich: (i >> 2) % 3 }));
    if (ma("przemowa po")) dodaj("przemowa po", przemowaTrenera(s, { rodzaj: "po", typ: TYPY_PO[i % 3], klubId: klub, rywalId: ryw, moje: (i + 1) % 4, ich: i % 3 }));
    // rozmowy 1:1 (silnik) — co 2. próbka
    if (ma("rozmowa 1:1") && (tylko || i % 2 === 0)) { try { const ses = rozpocznijRozmowe(s, rozmowcaZawodnik(s, s.zawodnicy[kadra[(i * 7) % kadra.length]])); dodaj("rozmowa 1:1", ses.wezel.kwestie.map((k) => k.tekst).join("\n")); } catch { /* brak tematu */ } }
    // szybka rozmowa (rozmowy.ts)
    if (ma("szybka rozmowa")) { const z = s.zawodnicy[kadra[(i * 3) % kadra.length]]; const t = tematyRozmowy(s, z); if (t.length) { const tm = t[i % t.length]; const o = tm.opcje[i % tm.opcje.length]; const w = zastosujRozmowe(s, z, o, tm.kwestia); dodaj("szybka rozmowa", (w.rozmowa ?? []).map((l) => l.tekst).join("\n") || w.reakcja); } }
    // konferencje przed i po
    if (ma("konferencja") && (tylko ? i % 2 === 0 : i % 3 === 0)) { try { const k = konferencjaPrzed(s, ryw, false); if (k) dodaj("konferencja", k.pytania.map((p) => [p.scena ?? "", p.pytanie, ...p.opcje.map((o) => o.tekst)].join(" ")).join("\n")); } catch { /* */ } }
    if (ma("konferencja") && (tylko ? i % 2 === 1 : i % 3 === 1)) { try {
      const w = { dom: klub, gosc: ryw, gd: i % 4, gg: (i >> 1) % 3, zdarzenia: [] } as unknown as Wynik;
      const k = konferencjaPo(s, w, w.gd, w.gg, { kontekst: "Wynik", pytanie: "Jak ocenia pan mecz?", opcje: [{ tekst: "Zasłużony wynik.", morale: 0, zarzad: 0, motywacja: 0, odzew: "" }] } as never);
      dodaj("konferencja", k.pytania.map((p) => [p.scena ?? "", p.pytanie, ...p.opcje.map((o) => o.tekst)].join(" ")).join("\n"));
    } catch { /* */ } }
    // zarząd: zatwierdzenie budżetu (ten sam komunikat co sezon) — strażnik musi go różnicować
    if (ma("zarząd") && (tylko || i % 5 === 0)) {
      const b = budzetSezonu(s);
      if (i % 2 === 0) { b.wariant = undefined; dodaj("zarząd", wybierzWariant(s, (["oszczedny", "zrownowazony", "ambitny"] as const)[i % 3] as never)); }
      else { b.kwartaly = b.kwartaly.slice(0, i % 4); s.kolejka = 34; const k = kwartalZarzadu(s, 34); if (k) dodaj("zarząd", k); s.kolejka = kol; }
    }
    // API negocjacji (2.0.2) i sponsorów: stały tekst bazowy — unikalność daje rama kontekstowa
    if (ma("negocjacje") && (tylko || i % 4 === 0)) dodaj("negocjacje (API 2.0.2)", tekstRozmowy(s, "negocjacje", `test|${i}`, "Agent: „Mój klient oczekuje lepszych warunków.”").tekst);
    if (ma("sponsor") && (tylko || i % 4 === 2)) {
      // prawdziwe negocjacje, gdy są otwarte oferty; poza tym ta sama scena z danymi kolejnych rund
      const st = stanSponsoringu(s); if (!st.oferty.some((o) => o.status === "otwarta" || o.status === "kontra")) { st.szukano = {}; for (const ty of ["glowny", "techniczny", "rekaw"]) { try { szukajPartnerow(s, ty as never); } catch { /* slot */ } } }
      const of = st.oferty.find((o) => (o.status === "otwarta" || o.status === "kontra") && !o.blokada);
      const zad = of ? ZADANIA.filter((x) => zadanieDostepne(of, x.z, s.sezon))[i % 3] : undefined;
      if (of && zad) dodaj("sponsor", negocjuj(s, of.id, zad.z).tekst);
      else dodaj("sponsor", rozmowaSponsora(s, { ofertaId: `t${i % 50}`, runda: i, nazwa: ["Tamova", "Kowalpol", "Agro-Mix", "Bud-Rem"][i % 4], wynik: (["zgoda", "kontra", "wycofanie", "obraza"] as const)[i % 4], zadanie: "podwyżka kwoty o 10%", zadanieD: "podwyżki o 10%", kontra: "Zgadzamy się w połowie." }).tekst);
    }
    // mecz na żywo: szatnia przed meczem, mowa przed meczem, mowa w przerwie
    if (ma("mecz na żywo") && (tylko ? i % 2 === 0 : i % 10 === 0)) { try {
      const m = rozpocznijMeczNaZywo(s, klub, ryw);
      dodaj("mecz na żywo: szatnia przed meczem", rozmowySzatni(s, m, "przebranie").map((q) => q.tekst).join("\n"));
      const r = mowaPrzedMeczem(s, m, (["motywacja", "spokoj", "taktyka", "kibice", "presja", "kapitan"] as MowaPrzed[])[Math.floor(i / 2) % 6]);
      dodaj("mecz na żywo: mowa przed meczem", r.tekst);
      mowaWPrzerwie(s, m, (["pochwala", "spokoj", "wiara", "ochrzan"] as Mowa[])[Math.floor(i / 2) % 4]);
      if (m.mowaTekst) dodaj("mecz na żywo: mowa w przerwie", m.mowaTekst);
    } catch (e) { if (bledyKor.length < 6) bledyKor.push(`mecz na żywo: ${(e as Error).message}`); } }
  }
}

const t0 = performance.now();
// ——— A: każdy system osobno — duża próbka w świeżym zapisie (10 sezonów) ———
const SYS = ["przemowa przed", "przemowa przerwa", "przemowa po", "rozmowa 1:1", "szybka rozmowa", "konferencja", "zarząd", "negocjacje", "sponsor", "mecz na żywo"];
for (const [ix, sys] of SYS.entries()) {
  const s = ix % 2 ? swiatZawodnika(600 + ix) : swiatMenedzera(600 + ix);
  const Z: Record<string, Zbior> = {}; const laczny = new Zbior(); const kor: string[] = [];
  const ile = sys === "mecz na żywo" ? Math.ceil(ILE / 4) : sys === "rozmowa 1:1" || sys === "konferencja" ? Math.ceil(ILE / 2) : ILE;
  wszystkieSystemy(s, 10, Math.ceil(ile / 10), Z, laczny, kor, sys);
  for (const [nazwa, z] of Object.entries(Z)) wynik(z.dupl === 0 && kor.length === 0, `${nazwa} (${ix % 2 ? "kariera zawodnika" : "kariera menedżera"}): ${z.n} tekstów, identycznych ${z.dupl}`, kor);
}

// ——— przykłady: po 2 konferencje, spotkania z zarządem i rozmowy ze sponsorem ———
{
  const s = swiatMenedzera(4242); const klub = s.mojKlub; const ryw = s.ligi.find((l) => l.kluby.includes(klub))!.kluby.find((k) => k !== klub)!;
  const P: string[] = [];
  for (let i = 0; i < 2; i++) { moment(s, 2026, 4 + i, 2026 * 400 + 30 + i * 7); const k = konferencjaPrzed(s, ryw, false) ?? konferencjaPrzed(s, ryw, false); if (k) P.push(`KONFERENCJA: ${k.pytania[0].scena ?? ""}\n      ${k.pytania[0].pytanie}\n      → ${k.pytania[0].opcje[0].tekst}`); }
  P.push(`ZARZĄD: ${wybierzWariant(s, "zrownowazony")}`.replace(/\n/g, "\n      "));
  s.kolejka = 9; const kw = kwartalZarzadu(s, 34); if (kw) P.push(`ZARZĄD: ${kw}`.replace(/\n/g, "\n      "));
  for (const ty of ["glowny", "techniczny"]) { try { szukajPartnerow(s, ty as never); } catch { /* */ } }
  const of = stanSponsoringu(s).oferty.find((o) => o.status === "otwarta" && !o.blokada);
  if (of) for (const z of ZADANIA.filter((x) => zadanieDostepne(of, x.z, s.sezon)).slice(0, 2)) P.push(`SPONSOR: ${negocjuj(s, of.id, z.z).tekst}`.replace(/\n/g, "\n      "));
  wynik(P.length >= 6, `przykłady (${P.length})`, P);
}

// ——— B: wszystkie systemy łącznie przez 10 sezonów, w obu trybach (gęściej niż w realnej grze: ~30 rozmów na kolejkę) ———
const liczniki: Record<string, Record<string, number>> = {};
for (const [tryb, fabryka] of [["kariera menedżera", () => swiatMenedzera(501)], ["kariera zawodnika", () => swiatZawodnika(502)]] as const) {
  const s = fabryka();
  const Z: Record<string, Zbior> = {}; const laczny = new Zbior(); const kor: string[] = [];
  wyzerujLicznikSystemow();
  wszystkieSystemy(s, 10, 300, Z, laczny, kor);
  liczniki[tryb] = licznikSystemow();
  wynik(laczny.dupl === 0 && kor.length === 0, `${tryb} · ŁĄCZNIE wszystkie systemy przez 10 sezonów: ${laczny.n} tekstów, identycznych ${laczny.dupl}, błędy korektora ${kor.length}`, [Object.entries(Z).map(([k, z]) => `${k} ${z.n}`).join(" · "), ...kor]);
}

// ——— B2: dni kariery zawodnika (odprawy i słowa trenera AI w raporcie dnia) ———
{
  const s = swiatZawodnika(77);
  const z = new Zbior(); let dni = 0; const przyklad: string[] = [];
  for (; dni < 420; dni++) {
    let r; try { r = dalejDzienZawodnika(s); } catch { break; }
    for (const w of r?.wpisy ?? []) if (w.startsWith("🗣")) { z.dodaj(w); if (przyklad.length < 2) przyklad.push(w); }
  }
  wynik(z.n > 0 && z.dupl === 0, `kariera zawodnika: ${dni} dni — przemowy trenera AI w raporcie: ${z.n}, identycznych ${z.dupl}`, przyklad);
}

// ——— C: parytet ———
{
  const m = liczniki["kariera menedżera"], k = liczniki["kariera zawodnika"];
  const sys = Object.keys(SYSTEMY_ROZMOW).filter((x) => (m[x] ?? 0) > 0 || (k[x] ?? 0) > 0);
  const roz = sys.filter((x) => !(m[x] > 0) || !(k[x] > 0));
  wynik(roz.length === 0, `parytet: te same systemy rejestru w obu trybach (${sys.join(", ")})`, roz.map((x) => `tylko w jednym trybie: ${x}`));
  const kz = readFileSync(sciezkaGry(GRA, "src/engine/karieraZawodnika/dzien.ts"), "utf8"), pm = readFileSync(sciezkaGry(GRA, "src/engine/przedmecz.ts"), "utf8"), nz = readFileSync(sciezkaGry(GRA, "src/engine/meczNaZywo.ts"), "utf8");
  const ok = [kz, pm, nz].every((t) => t.includes('from "./generatorRozmow/przemowy"') || t.includes('from "../generatorRozmow/przemowy"'));
  wynik(ok, "parytet: przemowy w karierze zawodnika (dzien.ts) i u menedżera (przedmecz, meczNaZywo) z tego samego modułu generatorRozmow/przemowy");
}

console.log(`\n${bledy ? `✗ błędów: ${bledy}` : "✓ bez błędów"} · ${((performance.now() - t0) / 1000).toFixed(0)} s`);
process.exit(bledy ? 1 : 0);
