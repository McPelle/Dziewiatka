// Próbka generatora rozmów — do przeglądu jakości i testów unikalności.
//   npx tsx scripts/rozmowy/probka.ts                 → 50 przykładowych rozmów (ligi, role, sytuacje) + konferencje
//   npx tsx scripts/rozmowy/probka.ts --ile 80        → więcej rozmów
//   npx tsx scripts/rozmowy/probka.ts --ta-sama 200   → 200 rozmów w IDENTYCZNEJ sytuacji (ta sama osoba, ten sam stan) + statystyki powtórek
//   npx tsx scripts/rozmowy/probka.ts --stres 10000   → test nasycenia: unikalne otwarcia, unikalne zdania, różnorodność n-gramów
//   npx tsx scripts/rozmowy/probka.ts --konferencje 6 → same konferencje prasowe
//   --trenerka                                        → trenerka (zgodność rodzajowa „pani”)
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, zagrajKolejke } from "../../src/engine/sezon";
import { konferencjaPrzed } from "../../src/engine/konferencje";
import type { StanGry } from "../../src/engine/types";
import {
  infoEmocji, odpowiedzWRozmowie, rozmowcaAgent, rozmowcaKierownik, rozmowcaLekarz, rozmowcaPracownik, rozmowcaPrezes, rozmowcaZawodnik,
  rozpocznijRozmowe, type Kwestia, type RolaRozmowcy, type Rozmowca, type Sesja,
} from "../../src/engine/generatorRozmow";
import { pytanieWyniku } from "../../src/engine/generatorRozmow/konferencja";
import { podobienstwo, _trigramy } from "../../src/engine/generatorRozmow/pamiec";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] ?? "1" : undefined; };
const trenerka = process.argv.includes("--trenerka");
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };

function stan(poziom: number, nrKlubu: number, kolejki: number): StanGry {
  return cisza(() => {
    const s = nowaGra(trenerka ? "Anna Wiśniewska" : "Jan Kowalski");
    rozpocznijKariere(s, s.ligi[poziom - 1].kluby[nrKlubu % s.ligi[poziom - 1].kluby.length]);
    for (let i = 0; i < kolejki; i++) zagrajKolejke(s);
    s.konferencja = undefined;
    return s;
  });
}

function druk(k: Kwestia, r: Rozmowca): string {
  if (k.kto === "narrator") return `   · ${k.tekst}`;
  const kto = k.kto === "trener" ? "TRENER" : `${r.nazwisko.toUpperCase()}`;
  const e = infoEmocji(k.emocja);
  const em = k.kto === "npc" && k.emocja !== "neutralna" ? ` ${e.ikona}${e.etykieta}` : "";
  return `   ${kto}${k.gest ? ` (${k.gest})` : ""}${em}: „${k.tekst}”${k.tlumaczenie ? `\n      ↳ ${k.tlumacz ? "tłumacz" : "sens"}: „${k.tlumaczenie}”` : ""}${k.przerywa ? "  [wchodzi w słowo]" : ""}`;
}

/** Przeprowadź rozmowę do końca (wybór odpowiedzi losowy albo wg strategii). */
function przeprowadz(s: StanGry, r: Rozmowca, o: { temat?: string; cel?: Record<string, string>; wypisz?: boolean } = {}): Sesja | null {
  let ses: Sesja;
  try { ses = rozpocznijRozmowe(s, r, { temat: o.temat, cel: o.cel }); } catch { return null; }
  const out: string[] = ses.wezel.kwestie.map((k) => druk(k, r));
  let g = 0;
  while (!ses.zakonczona && g++ < 5) {
    if (o.wypisz) out.push("     opcje: " + ses.wezel.opcje.map((x) => `[${x.ton}] ${x.tekst}`).join("  |  "));
    const op = ses.wezel.opcje[Math.floor(Math.random() * ses.wezel.opcje.length)];
    if (!op) break;
    out.push(...odpowiedzWRozmowie(s, ses, op.id).map((k) => druk(k, r)));
  }
  if (o.wypisz) {
    const b = ses.bilans;
    out.push(`     ⇒ morale ${b.morale >= 0 ? "+" : ""}${b.morale}, zaufanie ${b.relacja >= 0 ? "+" : ""}${b.relacja}, sympatia ${b.sympatia >= 0 ? "+" : ""}${b.sympatia}${b.szatnia ? `, szatnia ${b.szatnia > 0 ? "+" : ""}${b.szatnia.toFixed(1)}` : ""}${b.uwagi.length ? " · " + [...new Set(b.uwagi)].join(" · ") : ""}`);
    console.log(out.join("\n"));
  }
  return ses;
}

const NAZWY_LIG = ["Ekstraklasa", "I liga", "II liga", "III liga", "IV liga", "okręgówka", "A klasa", "B klasa", "C klasa"];
function opisZ(s: StanGry, r: Rozmowca) {
  const z = r.z!;
  return `${z.imie} ${z.nazwisko} (${z.wiek} l., ${z.kraj ?? "Polska"}, OVR ${Math.round(z.umiej)}, morale ${Math.round(z.morale)}${z.kontuzja ? `, kontuzja ${z.kontuzja} tyg.` : ""}${s.taktyka.sklad.includes(z.id) ? "" : ", rezerwa"})`;
}

function probka(ile: number) {
  const poziomy = [1, 2, 4, 6, 7, 8];
  const stany = poziomy.map((p, i) => stan(p, i * 3, 3 + i));
  let n = 0;
  for (let runda = 0; n < ile; runda++) {
    for (const s of stany) {
      if (n >= ile) break;
      const k = s.kluby[s.mojKlub];
      const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]);
      // urozmaicenie sytuacji: kontuzja, prośba o transfer, słaba forma, obcokrajowiec
      const z = kadra[(runda * 5 + n) % kadra.length];
      if (runda % 4 === 1) { z.kontuzja = 3; } if (runda % 5 === 2) { z.prosiOTransfer = true; } if (runda % 3 === 2) { z.forma = -3; z.ocenaMeczu = 4.8; }
      const typ = n % 6;
      let r: Rozmowca; let cel: Record<string, string> | undefined;
      if (typ <= 2) r = rozmowcaZawodnik(s, z);
      else if (typ === 3) { const sz = Object.entries(k.sztab ?? {}).filter(([, p]) => p); r = sz.length ? rozmowcaPracownik(s, sz[n % sz.length][0] as RolaRozmowcy, sz[n % sz.length][1]!) : rozmowcaKierownik(s); }
      else if (typ === 4) r = [rozmowcaPrezes, rozmowcaKierownik, rozmowcaLekarz][runda % 3](s);
      else { r = kadra.find((x) => x.kraj && x.kraj !== "Polska") ? rozmowcaZawodnik(s, kadra.find((x) => x.kraj && x.kraj !== "Polska")!) : rozmowcaAgent(s, z); if (r.rola === "agent") cel = { zaw: z.id }; }
      n++;
      console.log(`\n━━━ #${n} · ${NAZWY_LIG[k.poziom - 1]} · ${k.nazwa} · ${r.rola === "zawodnik" ? "zawodnik: " + opisZ(s, r) : `${r.rola}: ${r.imie} ${r.nazwisko}`} ━━━`);
      przeprowadz(s, r, { wypisz: true, cel });
      if (runda % 2 === 1) cisza(() => zagrajKolejke(s));
    }
  }
}

function konferencje(ile: number) {
  for (let i = 0; i < ile; i++) {
    const s = stan([1, 3, 5, 8][i % 4], i, 4 + i);
    const k = s.kluby[s.mojKlub];
    const liga = s.ligi[k.poziom - 1];
    const para = liga.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
    const ryw = para ? (para[0] === s.mojKlub ? para[1] : para[0]) : liga.kluby.find((x) => x !== s.mojKlub)!;
    let p = null; for (let t = 0; t < 20 && !p; t++) p = konferencjaPrzed(s, ryw, false);
    console.log(`\n━━━ KONFERENCJA #${i + 1} · ${NAZWY_LIG[k.poziom - 1]} · ${k.nazwa} przed meczem z ${s.kluby[ryw].nazwa} ━━━`);
    for (const q of p?.pytania ?? []) {
      console.log(`   ${q.dziennikarz ? `${q.dziennikarz.imie} ${q.dziennikarz.nazwisko} (${q.dziennikarz.redakcja}, ${q.dziennikarz.styl})` : "?"}: „${q.pytanie}”`);
      for (const o of q.opcje) console.log(`      → ${o.tekst}${o.unik ? "  [unik]" : ""}\n         📰 ${o.naglowek ?? "—"}${o.dopytanie ? `\n         🔁 dopytanie: „${o.dopytanie.pytanie}”` : ""}`);
    }
    const w = pytanieWyniku(s, 1 + (i % 3), i % 2 ? 2 : 0, false, ryw);
    if (w) console.log(`   [po meczu] ${w.pytanie}\n      → ${w.opcje.map((o) => o.tekst).join("\n      → ")}`);
  }
}

// ——— statystyki unikalności ———
function otwarcieTekst(ses: Sesja) { return ses.wezel ? ses.historia.filter((k) => k.kto !== "narrator").slice(0, 3).map((k) => k.tlumaczenie ?? k.tekst).join(" ") : ""; }
function statystyki(teksty: string[], otwarcia: string[], ksztalty: string[], etykieta: string, kwestie: string[] = []) {
  const zdania = teksty.flatMap((t) => t.split(/(?<=[.!?…])\s+/)).filter((x) => x.length > 3);
  // krzywa nasycenia: ile NOWYCH zdań przynosi każdy kolejny tysiąc rozmów
  const krzywa: string[] = []; const znane = new Set<string>();
  const krok = Math.max(100, Math.floor(teksty.length / 10));
  for (let i = 0; i + krok / 2 <= teksty.length; i += krok) { let n = 0, w = 0; for (const t of teksty.slice(i, i + krok)) for (const z of t.split(/(?<=[.!?…])\s+/)) { if (z.length <= 3) continue; w++; if (!znane.has(z)) { znane.add(z); n++; } } krzywa.push(`${((n / Math.max(1, w)) * 100).toFixed(0)}%`); }
  const slowa = teksty.join(" ").toLowerCase().replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter(Boolean);
  const ng = (n: number) => { const s = new Set<string>(); let c = 0; for (let i = 0; i + n <= slowa.length; i++) { s.add(slowa.slice(i, i + n).join(" ")); c++; } return c ? s.size / c : 0; };
  const unikOtw = new Set(otwarcia).size / otwarcia.length;
  let wRzedzie = 0; for (let i = 1; i < otwarcia.length; i++) if (otwarcia[i] === otwarcia[i - 1]) wRzedzie++;
  // średnie podobieństwo trigramowe par otwarć (próbka)
  let sum = 0, cnt = 0, bliskie = 0;
  const tri = otwarcia.map(_trigramy);
  for (let i = 0; i < Math.min(otwarcia.length, 300); i++) for (let j = i + 1; j < Math.min(otwarcia.length, 300); j++) { const p = podobienstwo(tri[i], tri[j]); sum += p; cnt++; if (p >= 0.8) bliskie++; }
  console.log(`\n══ ${etykieta} ══`);
  console.log(`rozmów: ${otwarcia.length}`);
  console.log(`unikalne otwarcia:            ${(unikOtw * 100).toFixed(1)}%`);
  console.log(`identyczne otwarcia z rzędu:  ${wRzedzie} (${((wRzedzie / Math.max(1, otwarcia.length - 1)) * 100).toFixed(2)}%)`);
  console.log(`unikalne kształty rozmów:     ${((new Set(ksztalty).size / ksztalty.length) * 100).toFixed(1)}%`);
  console.log(`prawie-duplikaty otwarć (≥0.8 podob.): ${cnt ? ((bliskie / cnt) * 100).toFixed(3) : 0}% par`);
  console.log(`śr. podobieństwo otwarć (Jaccard trigramów): ${cnt ? (sum / cnt).toFixed(3) : 0}`);
  console.log(`unikalne całe rozmowy:        ${((new Set(teksty).size / teksty.length) * 100).toFixed(1)}%`);
  if (kwestie.length) { const dl = kwestie.filter((k) => k.length >= 40); console.log(`unikalne kwestie (≥40 znaków): ${((new Set(dl).size / Math.max(1, dl.length)) * 100).toFixed(1)}% (${new Set(dl).size}/${dl.length}) · wszystkie kwestie: ${((new Set(kwestie).size / kwestie.length) * 100).toFixed(1)}%`); }
  console.log(`unikalne zdania:              ${((new Set(zdania).size / zdania.length) * 100).toFixed(1)}% (${new Set(zdania).size}/${zdania.length})`);
  console.log(`nowe zdania w kolejnych paczkach po ${krok} rozmów (krzywa nasycenia): ${krzywa.join(" → ")}`);
  console.log(`distinct-1/2/3 (różnorodność n-gramów): ${ng(1).toFixed(3)} / ${ng(2).toFixed(3)} / ${ng(3).toFixed(3)}`);
}

function taSama(ile: number) {
  const s = stan(7, 2, 5);
  const k = s.kluby[s.mojKlub];
  const z = k.zawodnicy.map((id) => s.zawodnicy[id]).find((x) => !s.taktyka.sklad.includes(x.id) && x.kontuzja === 0) ?? s.zawodnicy[k.zawodnicy[0]];
  const kopia = JSON.stringify(s);
  const teksty: string[] = [], otw: string[] = [], ksz: string[] = [], kw: string[] = [];
  console.log(`Ta sama sytuacja ×${ile}: ${z.imie} ${z.nazwisko}, temat „minuty”, ${k.nazwa} (${NAZWY_LIG[k.poziom - 1]})`);
  for (let i = 0; i < ile; i++) {
    const zz = s.zawodnicy[z.id];
    zz.morale = 50; zz.relacja = 60; // stan osoby wraca do wyjściowego — zmienia się tylko licznik rozmów i pamięć fraz
    const ses = przeprowadz(s, rozmowcaZawodnik(s, zz), { temat: "minuty", wypisz: i < 3 });
    if (!ses) continue;
    teksty.push(ses.historia.map((q) => q.tlumaczenie ?? q.tekst).join(" "));
    kw.push(...ses.historia.filter((q) => q.kto !== "narrator").map((q) => q.tlumaczenie ?? q.tekst));
    otw.push(otwarcieTekst(ses)); ksz.push(ses.ksztaltCz.join("|"));
  }
  void kopia;
  statystyki(teksty, otw, ksz, `TA SAMA SYTUACJA ×${ile}`, kw);
}

function stres(ile: number) {
  const stany = [1, 3, 5, 7, 8].map((p, i) => stan(p, i * 2, 4));
  const teksty: string[] = [], otw: string[] = [], ksz: string[] = [], kw: string[] = [];
  const t0 = Date.now();
  for (let i = 0; i < ile; i++) {
    const s = stany[i % stany.length];
    const k = s.kluby[s.mojKlub];
    let r: Rozmowca;
    if (i % 5 < 3) r = rozmowcaZawodnik(s, s.zawodnicy[k.zawodnicy[i % k.zawodnicy.length]]);
    else if (i % 5 === 3) { const sz = Object.entries(k.sztab ?? {}).filter(([, p]) => p); r = sz.length ? rozmowcaPracownik(s, sz[i % sz.length][0] as RolaRozmowcy, sz[i % sz.length][1]!) : rozmowcaKierownik(s); }
    else r = [rozmowcaPrezes, rozmowcaKierownik, rozmowcaLekarz][i % 3](s);
    const ses = przeprowadz(s, r);
    if (!ses) continue;
    teksty.push(ses.historia.map((q) => q.tlumaczenie ?? q.tekst).join(" "));
    kw.push(...ses.historia.filter((q) => q.kto !== "narrator").map((q) => q.tlumaczenie ?? q.tekst));
    otw.push(otwarcieTekst(ses)); ksz.push(ses.ksztaltCz.join("|"));
    // stan świata żyje: co 400 rozmów kolejka
    if (i % 400 === 399) for (const st of stany) cisza(() => zagrajKolejke(st));
  }
  statystyki(teksty, otw, ksz, `STRES ×${ile} (${((Date.now() - t0) / 1000).toFixed(1)} s)`, kw);
}

// ——— rozmiar przestrzeni kombinacji (liczba różnych rozwinięć szablonów, bez faktów z gry) ———
import { WSZYSTKIE_TEMATY } from "../../src/engine/generatorRozmow/silnik";
import { MIEJSCA, POWITANIA, ZAMKNIECIA, WSPOLNE, SMALLTALK } from "../../src/engine/generatorRozmow/wspolne";
function ile(t: string, gram: Record<string, readonly string[]>, gl = 0): number {
  if (gl > 8) return 1;
  let wynik = 1, i = 0;
  while (i < t.length) {
    const c = t[i];
    if (c === "[" || c === "<") {
      let j = i + 1, g = 0; const alt: string[] = []; let st = c === "<" ? i + 3 : i + 1; j = st;
      for (; j < t.length; j++) { const d = t[j]; if (d === "[" || d === "<") g++; else if ((d === "]" || d === ">") && g > 0) g--; else if ((d === "]" && c === "[") || (d === ">" && c === "<")) break; else if (d === "|" && g === 0) { alt.push(t.slice(st, j)); st = j + 1; } }
      alt.push(t.slice(st, j));
      wynik *= c === "<" ? 1 : alt.reduce((a, x) => a + ile(x, gram, gl + 1), 0); i = j + 1; continue;
    }
    if (c === "#") { const j = t.indexOf("#", i + 1); const sym = gram[t.slice(i + 1, j)]; if (sym) wynik *= sym.reduce((a, x) => a + ile(x, gram, gl + 1), 0); i = j + 1; continue; }
    i++;
  }
  return Math.min(wynik, 1e30);
}
function rozmiar() {
  const G = { ...WSPOLNE, ...SMALLTALK } as Record<string, readonly string[]>;
  const suma = (l: readonly string[]) => l.reduce((a, x) => a + ile(x, G), 0);
  const narr = MIEJSCA.reduce((a, m) => a + suma(m.opis), 0) * suma(G.detalOtoczenia as string[]);
  const pow = Object.values(POWITANIA).reduce((a, p) => a + Math.max(1, suma(p.npc ?? [""])) * Math.max(1, suma(p.trenerOdp ?? [""])) + Math.max(1, suma(p.trener ?? [""])), 0);
  const zam = Object.values(ZAMKNIECIA).reduce((a, z) => a + Math.max(1, suma(z.npc ?? [""])) * Math.max(1, suma(z.narracja ?? [""])) * Math.max(1, suma(z.trener ?? [""])), 0);
  console.log(`narracje scen: ~${narr.toExponential(1)} · powitania: ~${pow.toExponential(1)} · zamknięcia: ~${zam.toExponential(1)}`);
  let razem = 0;
  for (const t of WSZYSTKIE_TEMATY) {
    const otw = suma(t.npcZaczyna) + suma(t.trenerZaczyna) * Math.max(1, suma(t.npcOdp ?? [""]));
    const op = t.opcje.reduce((a, o) => a * Math.max(1, suma(o.t)), 1);
    const re = Object.values(t.reakcje).reduce((a, r) => a + suma(r ?? []), 0);
    const n = otw * op * re;
    razem += n;
    console.log(`  temat ${t.id.padEnd(20)} otwarcia ${otw.toExponential(1)} · zestawy odpowiedzi ${op.toExponential(1)} · reakcje ${re} → ${n.toExponential(1)}`);
  }
  const calosc = narr * pow * razem * zam * suma(G.ogonFaktu as string[]);
  console.log(`\nRAZEM (wszystkie tematy łącznie, bez wątków pobocznych i bez faktów z gry): ~${calosc.toExponential(1)} różnych przebiegów rozmowy`);
  console.log(`Z wątkiem pobocznym (×tematy), eskalacją/dopytaniem (×~10), stylem osoby (gwara, wtrącenia, zawahania) i faktami (rywale, tabela, gole, praca, rodzina) — wielokrotnie więcej.`);
}

if (process.argv.includes("--rozmiar")) rozmiar();
else if (arg("--ta-sama")) taSama(Number(arg("--ta-sama")) || 200);
else if (arg("--stres")) stres(Number(arg("--stres")) || 10000);
else if (arg("--konferencje")) konferencje(Number(arg("--konferencje")) || 6);
else { probka(Number(arg("--ile")) || 50); konferencje(4); }
