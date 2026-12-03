// Tester generatora świata reprezentacji (src/engine/generatorSwiataReprezentacji/).
//
//   npx tsx scripts/swiat-reprezentacji/tester.ts             # szybki: kalendarz kadr PZPN + świat przez 4 lata (VII 2026 – VII 2030+)
//   npx tsx scripts/swiat-reprezentacji/tester.ts --lata 6    # dłużej (cykl 2031+)
//   npx tsx scripts/swiat-reprezentacji/tester.ts --gra 1     # pełna gra (dalejDzien) przez 1 sezon: przerwy ligowe w oknach FIFA,
//                                                             # powołani nie grają w klubie, wnioski o przełożenie (I–III liga)
//   npx tsx scripts/swiat-reprezentacji/tester.ts --gra 1 --liga 2  # jw., Twój klub w I lidze (wnioski o przełożenie, art. 18)
//   npx tsx scripts/swiat-reprezentacji/tester.ts --gra 1 --ziarno 7 # jw., powtarzalnie (Math.random z ziarna)
//   npx tsx scripts/swiat-reprezentacji/tester.ts --pokaz ms2030   # wypisz edycję (grupy, drabinka)
//
// Sprawdza: liczby drużyn i podział miejsc konfederacji w turniejach, formułę SUM (przykład FIFA 1300/1500 → 1317/1483),
// mecze o stawkę tylko w oknach FIFA (poza turniejami finałowymi), brak dwóch meczów drużyny w ≤ 2 dni, determinizm,
// czas dnia (świat włączony vs wyłączony), powołania zawodników gry (nie-Polacy) wg siły kraju, limit wiadomości.
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania, dataGry, nrDnia } from "../../src/engine/extranet";
import { reprezentacjeDo } from "../../src/engine/generatorReprezentacji";
import { powolaniNaDzien } from "../../src/engine/generatorReprezentacji/powolaniaApi";
import type { StanGry } from "../../src/engine/types";
import { dateKolejki, kalendarzSzczebla } from "../../src/engine/kalendarz";
import { PO_KODZIE, poMeczu, PRZYKLAD_FIFA, sluchaczeSwiata, stanSwiata, swiatDo, ustawSwiat, oknoDnia, isoZNr, nazwaKraju, tabelaGrupyS, type Edycja, type StanSwiata } from "../../src/engine/generatorSwiataReprezentacji";

const argv = process.argv.slice(2);
const opt = (n: string, d?: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const LATA = Number(opt("lata", "4")); const LIGA = Number(opt("liga", "1")); const GRA = Number(opt("gra", "0")); const POKAZ = opt("pokaz");
console.warn = () => {};
process.env.SWIAT_DEBUG = "1";
// --ziarno Z: deterministyczna losowość silnika (mulberry32 zamiast Math.random) — powtarzalny przebieg pełnej gry
const ZIARNO = opt("ziarno");
if (ZIARNO !== undefined) { let a = Number(ZIARNO) >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const bledy: string[] = []; const uwagi: string[] = [];
const ok = (w: boolean, t: string) => { if (!w) bledy.push(t); };
const nowyStan = (): StanGry => { const s = nowaGra("Tester"); rozpocznijKariere(s, (s.ligi.find((l) => l.poziom === LIGA) ?? s.ligi[0]).kluby[3]); return s; };
const wiad: string[] = []; sluchaczeSwiata.push((t) => wiad.push(t));

// —— 1) formuła SUM ——
{ const [a, b] = poMeczu(PRZYKLAD_FIFA.pA, PRZYKLAD_FIFA.pB, 1, 0, PRZYKLAD_FIFA.I);
  ok(Math.round(a) === PRZYKLAD_FIFA.oczekA && Math.round(b) === PRZYKLAD_FIFA.oczekB, `SUM: ${a}/${b} zamiast ${PRZYKLAD_FIFA.oczekA}/${PRZYKLAD_FIFA.oczekB}`);
  const [c2, d2] = poMeczu(1600, 1400, 0, 1, 50, { koFinalow: true }); ok(c2 === 1600 && d2 > 1400, "SUM: porażka w fazie pucharowej turnieju nie odbiera punktów");
  console.log(`SUM (przykład FIFA): A 1300 → ${a}, B 1500 → ${b}`); }

function przebieg(s: StanGry, lata: number, swiat = true) {
  ustawSwiat(swiat);
  const t0 = performance.now();
  for (let r = 2026; r < 2026 + lata; r++) for (const m of [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]) {
    const d = new Date(r, m, 1);
    reprezentacjeDo(s, d);
    if (swiat) swiatDo(s, isoZNr(nrDnia(d)));
  }
  ustawSwiat(true);
  return performance.now() - t0;
}

if (GRA > 0) {
  // —— pełna gra: przerwy ligowe w oknach FIFA i powołani w klubach ——
  const s = nowyStan(); let dni = 0; const tPocz = performance.now();
  const wOknie: Record<number, number> = {}; const razem: Record<number, number> = {}; const grali: string[] = []; let sprawdzonych = 0, pozniej = 0;
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  for (let sz = 0; sz < GRA; sz++) {
    while (!s.koniecSezonu && dni++ < 900) {
      s.zarzad = Math.max(s.zarzad, 70); s.zwolniony = false; ustawAutoBadania(s, true);
      const k0 = s.kolejka; const mecze0: Record<string, number> = {}; for (const z of Object.values(s.zawodnicy)) mecze0[z.id] = z.mecze;
      // powołania znane w chwili rozgrywania kolejki (gra rozgrywa kolejkę wszystkich lig naraz — w dniu kalendarza Twojej ligi;
      // powołanie ogłoszone później nie może jeszcze wyłączyć zawodnika). Tylko powołania wiążące (obowiązkowe, nie lista rezerwowa,
      // bez zwolnienia) — zawodnik z listy rezerwowej U-19 dopisany potem do kadry U-20 to powołanie „ogłoszone później”, nie błąd.
      const znane = new Map<string, Set<string>>();
      for (const l of s.ligi) { if (!l.terminarz?.length || k0 >= l.terminarz.length) continue; const d = iso(dateKolejki(s.sezon, l.terminarz.length, k0, kalendarzSzczebla(l.nazwa, l.poziom))); if (!znane.has(d)) znane.set(d, new Set(powolaniNaDzien(s, d).filter((p) => p.obowiazkowe && !p.rezerwowy && !p.zwolniony).map((p) => p.zawodnikId))); }
      const t = isoZNr(nrDnia(dataGry(s)));
      try { dalejDzien(s); } catch (e) { bledy.push(`dalejDzien ${t}: ${(e as Error).stack?.split("\n").slice(0, 5).join(" | ")}`); break; }
      if (s.kolejka === k0) continue;
      const sw = stanSwiata(s);
      for (const l of s.ligi) {
        if (!l.terminarz?.length || k0 >= l.terminarz.length) continue;
        const d = iso(dateKolejki(s.sezon, l.terminarz.length, k0, kalendarzSzczebla(l.nazwa, l.poziom)));
        razem[l.poziom] = (razem[l.poziom] ?? 0) + 1;
        if (!oknoDnia(d)) continue;
        wOknie[l.poziom] = (wOknie[l.poziom] ?? 0) + 1;
        if (l.poziom === 1) bledy.push(`Ekstraklasa gra w oknie FIFA: kolejka ${k0 + 1}, ${d}`);
        const zgoda = (sw.wnioski ?? []).some((w) => w.mecz.endsWith(`|${k0}`) && w.zgoda);
        for (const p of powolaniNaDzien(s, d)) {
          if (p.rezerwowy || p.zwolniony || !p.obowiazkowe) continue; const z = s.zawodnicy[p.zawodnikId]; if (!z || !l.kluby.includes(z.klubId ?? "")) continue;
          if (z.klubId === s.mojKlub && zgoda) continue; sprawdzonych++;
          if (z.mecze > (mecze0[z.id] ?? 0)) { if (znane.get(d)?.has(z.id) || z.klubId === s.mojKlub) grali.push(`${d} ${z.nazwisko} (${p.kraj} ${p.kat}, poziom ${l.poziom}${z.klubId === s.mojKlub ? ", Twój klub" : ""}; niedostępny: ${s.niedostepni[z.id] ?? "—"}; w XI gracza: ${s.taktyka.sklad.includes(z.id) ? "tak" : "nie"}; zgrupowanie ${p.od}–${p.do})`); else pozniej++; }
        }
      }
    }
    try { nowySezon(s); } catch (e) { bledy.push(`nowySezon: ${(e as Error).message}`); }
  }
  const sw = stanSwiata(s);
  console.log(`pełna gra: ${dni} dni, ${((performance.now() - tPocz) / dni).toFixed(1)} ms/dzień (całość gry)`);
  console.log(`kolejki w oknach FIFA wg poziomu ligi: ${JSON.stringify(wOknie)} / wszystkie: ${JSON.stringify(razem)}`);
  ok(Object.keys(wOknie).some((p) => Number(p) >= 2), "niższe ligi nie grają w oknach FIFA (powinny — art. 18 regulaminów 1./2./3. ligi)");
  console.log(`powołani (obowiązkowo) w kolejkach w oknach: ${sprawdzonych} sprawdzonych, zagrało w klubie: ${grali.length}`);
  ok(!grali.length, `powołani grali w klubie: ${grali.slice(0, 5).join("; ")}`);
  if (pozniej) uwagi.push(`${pozniej} powołanych ogłoszono dopiero po rozegraniu kolejki ich ligi (gra rozgrywa kolejkę wszystkich lig naraz w dniu Twojej ligi; niższe ligi mają termin w oknie FIFA)`);
  console.log(`powołania świata (zapis): ${sw.powolania.length}; wnioski o przełożenie (art. 18): ${(sw.wnioski ?? []).length}`, JSON.stringify((sw.wnioski ?? []).slice(0, 3)));
  console.log(`wiadomości świata: ${wiad.length}`); for (const w of wiad.slice(0, 8)) console.log("  ·", w.slice(0, 300));
} else {
  // —— szybki: 4 lata ——
  const s = nowyStan(); const kopia = structuredClone(s);
  let czas = 0;
  try { czas = przebieg(s, LATA); } catch (e) { bledy.push(`przebieg: ${(e as Error).stack?.split("\n").slice(0, 8).join(" | ")}`); }
  const sw = stanSwiata(s);
  // determinizm
  try { przebieg(kopia, LATA); } catch (e) { bledy.push(`kopia: ${(e as Error).message}`); }
  const odcisk = (x: StanSwiata) => JSON.stringify([x.pkt, Object.values(x.edycje).map((e) => [e.id, e.mistrz, e.awans, e.mecze.map((m) => [m.a, m.b, m.ga, m.gb, m.k])]), x.archiwum, x.powolania]);
  const det = odcisk(sw) === odcisk(stanSwiata(kopia)); ok(det, "determinizm: dwie kopie stanu dały różne wyniki");
  // czas: świat wyłączony
  const s3 = nowyStan(); const czasBez = przebieg(s3, LATA, false);
  console.log(`czas ${LATA} lat: z światem ${czas.toFixed(0)} ms, bez ${czasBez.toFixed(0)} ms → świat ≈ ${((czas - czasBez) / (LATA * 365)).toFixed(2)} ms/dzień; determinizm: ${det ? "OK" : "RÓŻNICA"}`);
  ok((czas - czasBez) / (LATA * 365) < 15, "świat dokłada > 15 ms na dzień gry");
  sprawdzEdycje(sw);
  // rozmiar zapisu
  const kb = JSON.stringify(sw).length / 1024; console.log(`rozmiar stanu świata: ${kb.toFixed(0)} KB`); ok(kb < 1500, `stan świata za duży: ${kb.toFixed(0)} KB`);
  if (POKAZ) pokaz(sw.edycje[POKAZ]);
  console.log(`wiadomości świata: ${wiad.length}`); for (const w of wiad.slice(0, 12)) console.log("  ·", w);
  console.log("archiwum (gra):", sw.archiwum.filter((a) => a.rok >= 2027).map((a) => `${a.rok} ${a.nazwa}: ${nazwaKraju(a.mistrz)}`).join("; "));
  const pub = sw.publikacje[sw.publikacje.length - 1]; console.log(`ranking ${pub.data}: ${pub.top.map(nazwaKraju).join(", ")}; Polska ${pub.pl[0]}. (${pub.pl[1]})`);
}

function sprawdzEdycje(sw: StanSwiata) {
  const E = sw.edycje;
  const ucz = (e?: Edycja) => (e ? [...new Set(e.grupy.flatMap((g) => g.d))] : []);
  const konfy = (l: string[]) => l.reduce((a, k) => { const c = PO_KODZIE[k]?.konf ?? "?"; a[c] = (a[c] ?? 0) + 1; return a; }, {} as Record<string, number>);
  const oczek: [string, number, number][] = [["pa2027", 24, 6], ["pna2027", 24, 6], ["gc2027", 16, 2], ["meu21-2027", 16, 4], ["meu19-2027", 8, 2], ["meu17-2027", 8, 2], ["msk2027", 32, 8], ["msu20-2027", 24, 6], ["msu17-2027", 48, 12], ["euro2028", 24, 6], ["copa2028", 16, 4], ["io2028", 12, 3], ["ofc2028", 8, 2], ["pna2028", 24, 6], ["eleuro2028", 54, 12], ["ln2027", 54, 14], ["ln2029", 54, 9], ["ms2030", 48, 12]];
  for (const [id, n, g] of oczek) {
    const e = E[id]; if (!e) { if (LATA >= 4 || !/2030/.test(id)) bledy.push(`brak edycji ${id}`); continue; }
    if (e.rok <= 2026 + LATA - 4) continue; // edycje sprzed > 3 lat są przycięte (zostaje faza pucharowa i mecze Polski)
    const u = ucz(e); ok(u.length === n, `${id}: ${u.length} drużyn zamiast ${n}`); ok(e.grupy.length === g, `${id}: ${e.grupy.length} grup zamiast ${g}`);
    ok(e.stan === "koniec" || e.rok > 2026 + LATA - 1 || id.startsWith("ms2030"), `${id}: nie zakończony (${e.etap})`);
    if (e.mistrz) ok(u.includes(e.mistrz) || e.def === "ln" , `${id}: mistrz spoza uczestników`);
  }
  // podział miejsc (edycje nieprzycięte)
  const pelna = (id: string) => (E[id]?.rok ?? 0) > 2026 + LATA - 4;
  if (E.euro2028 && pelna("euro2028")) { const k = konfy(ucz(E.euro2028)); ok(k.UEFA === 24, `EURO 2028: ${JSON.stringify(k)}`); }
  if (E.copa2028 && pelna("copa2028")) { const k = konfy(ucz(E.copa2028)); ok(k.CONMEBOL === 10 && k.CONCACAF === 6, `Copa 2028: ${JSON.stringify(k)}`); }
  if (E.io2028 && pelna("io2028")) { const k = konfy(ucz(E.io2028)); ok(k.UEFA === 3 && k.AFC === 2 && k.CAF === 2 && k.CONMEBOL === 2 && k.OFC === 1 && k.CONCACAF === 2, `IO 2028: ${JSON.stringify(k)}`); }
  if (E.ms2030 && pelna("ms2030")) { const k = konfy(ucz(E.ms2030)); console.log("MŚ 2030 — podział:", JSON.stringify(k));
    ok(k.UEFA === 16 && k.CONMEBOL >= 6 && k.CONMEBOL <= 7 && k.CAF >= 9 && k.CAF <= 10 && k.AFC >= 8 && k.AFC <= 9 && k.CONCACAF >= 6 && k.CONCACAF <= 7 && k.OFC >= 1 && k.OFC <= 2, `MŚ 2030: podział ${JSON.stringify(k)}`);
    for (const g of E.ms2030.grupy) { const kk = konfy(g.d); for (const [c, v] of Object.entries(kk)) ok(v <= (c === "UEFA" ? 2 : 1), `MŚ 2030 grupa ${g.n}: ${c} × ${v}`); } }
  for (const id of ["elms2030-uefa", "elms2030-conmebol", "elms2030-concacaf", "elms2030-caf", "elms2030-afc", "elms2030-ofc", "ic2030"]) { const e = E[id]; if (!e) { bledy.push(`brak ${id}`); continue; } ok(e.stan === "koniec", `${id}: nie zakończone (${e.etap})`); console.log(`${id}: awans ${(e.awans ?? []).length} (${(e.awans ?? []).join(" ")}) baraż ${(e.inne?.baraz ?? []).join(" ")}`); }
  if (E.eleuro2028) console.log(`eleuro2028: awans ${(E.eleuro2028.awans ?? []).length}`), ok((E.eleuro2028.awans ?? []).length === 24, `el. EURO 2028: awans ${(E.eleuro2028.awans ?? []).length}`);
  // okna FIFA i kolizje
  const dniDruzyny: Record<string, string[]> = {};
  for (const e of Object.values(E)) {
    if (e.kat !== "A") continue;
    const turniej = e.def === "turniej" || e.def === "goldcup" || e.def === "cnl" && false;
    for (const m of e.mecze) {
      if (!m.real && !turniej && !["ln", "ln18"].includes(e.def) || (["ln", "ln18"].includes(e.def) && !m.real && !/finał|o 3\./.test(m.f))) {
        if (!(e.def === "ln" || e.def === "ln18") || !/półfinał|finał|3\. miejsce/.test(m.f)) ok(!!oknoDnia(m.d) || e.def === "cnl" || e.def === "finalissima" && !!oknoDnia(m.d), `${e.id}: mecz ${m.a}–${m.b} (${m.f}) ${m.d} poza oknem FIFA`);
      }
      for (const k of [m.a, m.b]) (dniDruzyny[k] ??= []).push(`${m.d}|${e.id}${m.pl ? "|pl" : ""}`);
    }
  }
  // kolizja z meczem z terminarza generatora PZPN (lustro grupy Polski) — uwaga dla generatora PZPN, nie błąd świata
  let kol = 0; for (const [k, d] of Object.entries(dniDruzyny)) { const s = [...d].sort(); for (let i = 1; i < s.length; i++) if ((Date.parse(s[i].slice(0, 10)) - Date.parse(s[i - 1].slice(0, 10))) / 864e5 < 2) { kol++; const t = `kolizja: ${k} gra ${s[i - 1]} i ${s[i]}`; if (/\|pl/.test(s[i] + s[i - 1]) || (/eleuro2028/.test(s[i] + s[i - 1]) && /generatora/.test(E.eleuro2028?.losowanie?.miejsce ?? ""))) uwagi.push(t); else if (kol < 12) bledy.push(t); } }
  console.log(`kolizje terminów (mecz co < 2 dni): ${kol}`);
}
function pokaz(e?: Edycja) {
  if (!e) { console.log("brak edycji"); return; }
  console.log(`\n== ${e.nazwa} (${e.stan}, ${e.etap}) — mistrz ${e.mistrz ? nazwaKraju(e.mistrz) : "—"}`);
  for (const g of e.grupy.slice(0, 16)) console.log(`  ${g.n}: ${tabelaGrupyS(e, g.n).map((w) => `${w.d} ${w.pkt}`).join(", ")}`);
  for (const m of e.mecze.filter((m) => m.ko || m.dw)) console.log(`  ${m.d} ${m.f}: ${m.a} ${m.ga ?? "-"}:${m.gb ?? "-"} ${m.b}${m.k ? ` k.${m.k.join(":")}` : ""}`);
}
console.log(bledy.length ? `\nBŁĘDY (${bledy.length}):\n - ${bledy.slice(0, 40).join("\n - ")}` : "\nOK — brak błędów");
for (const u of uwagi) console.log("uwaga:", u);
process.exit(bledy.length ? 1 : 0);
