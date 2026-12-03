// Próbka generatora rozmów — do przeglądu jakości i testów unikalności.
//   npx tsx scripts/rozmowy/probka.ts                 → 50 przykładowych rozmów (ligi, role, sytuacje) + konferencje
//   npx tsx scripts/rozmowy/probka.ts --ile 80        → więcej rozmów
//   npx tsx scripts/rozmowy/probka.ts --ta-sama 200   → 200 rozmów w IDENTYCZNEJ sytuacji (ta sama osoba, ten sam stan) + statystyki powtórek
//   npx tsx scripts/rozmowy/probka.ts --stres 10000   → test nasycenia: unikalne otwarcia, unikalne zdania, różnorodność n-gramów
//   npx tsx scripts/rozmowy/probka.ts --konferencje 6 → same konferencje prasowe
//   --trenerka                                        → trenerka (zgodność rodzajowa „pani”)
//   npx tsx scripts/rozmowy/probka.ts --przyklady      → v2: 10 rozmów z RÓŻNYMI zawodnikami (tematy własne, drzewo, pamięć) + sztab + 3 konferencje
//   npx tsx scripts/rozmowy/probka.ts --masowo 100000  → v2: test 100 000 rozmów i konferencji (otwarcia, zdania, kształty, czas)
//   npx tsx scripts/rozmowy/probka.ts --kadra          → tematy kadry: powołany / pominięty / kadra wojewódzka (kod wyjścia 1 = błąd)
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, zagrajKolejke } from "../../src/engine/sezon";
import { konferencjaPo, konferencjaPrzed, type PytanieKonf } from "../../src/engine/konferencje";
import type { StanGry } from "../../src/engine/types";
import {
  infoEmocji, odpowiedzWRozmowie, rozmowcaAgent, rozmowcaKierownik, rozmowcaLekarz, rozmowcaPracownik, rozmowcaPrezes, rozmowcaZawodnik,
  rozpocznijRozmowe, type Kwestia, type RolaRozmowcy, type Rozmowca, type Sesja,
} from "../../src/engine/generatorRozmow";
import { pytanieWyniku, zapamietajOdpowiedzKonf } from "../../src/engine/generatorRozmow/konferencja";
import { kartaRozmowcy, tematyDostepne } from "../../src/engine/generatorRozmow";
import { podobienstwo, _trigramy } from "../../src/engine/generatorRozmow/pamiec";
import { stanReprezentacji } from "../../src/engine/generatorReprezentacji";
import { dataGry } from "../../src/engine/extranet";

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

// ——— v2: przykłady (10 różnych zawodników + sztab + 3 konferencje) ———
function przeprowadzGleboko(s: StanGry, r: Rozmowca, temat: string | undefined, strategia: number): string[] {
  let ses: Sesja;
  try { ses = rozpocznijRozmowe(s, r, { temat, inicjatywa: strategia % 3 === 0 ? "npc" : "trener" }); } catch { return ["   (brak tematu)"]; }
  const out: string[] = [`   ▸ temat: ${ses.plan.join(" → ")} · miejsce: ${ses.scena.miejsce} · zaczyna: ${ses.scena.ktoZaczyna}`, ...ses.wezel.kwestie.map((k) => druk(k, r))];
  let g = 0;
  while (!ses.zakonczona && g++ < 8) {
    out.push("     opcje: " + ses.wezel.opcje.map((x) => `[${x.ton}] ${x.tekst}`).join("  |  "));
    // strategia: najpierw ciekawość (wspierający → schodzi w głąb drzewa), potem różnie
    const pref = (["wspierajacy", "obietnica", "zartobliwy", "stanowczy", "krytyczny"] as const)[(strategia + g) % 5];
    const op = ses.wezel.opcje.find((x) => x.ton === (g === 1 ? "wspierajacy" : pref)) ?? ses.wezel.opcje[(strategia + g) % ses.wezel.opcje.length];
    if (!op) break;
    out.push(...odpowiedzWRozmowie(s, ses, op.id).map((k) => druk(k, r)));
  }
  const b = ses.bilans;
  out.push(`     ⇒ kształt: ${ses.ksztaltCz.join(" › ")}\n     ⇒ morale ${b.morale >= 0 ? "+" : ""}${b.morale}, zaufanie ${b.relacja >= 0 ? "+" : ""}${b.relacja}, sympatia ${b.sympatia >= 0 ? "+" : ""}${b.sympatia}${b.uwagi.length ? " · " + [...new Set(b.uwagi)].join(" · ") : ""}`);
  return out;
}
function drukKonf(tytul: string, s: StanGry, pyt: PytanieKonf[], wybory: number[]) {
  console.log(`\n━━━ ${tytul} ━━━`);
  pyt.forEach((q, i) => {
    if (q.scena) console.log(`   🎬 ${q.scena}`);
    const d = q.dziennikarz;
    console.log(`   [${q.kontekst}] ${d ? `${d.imie} ${d.nazwisko} — ${d.redakcja} (${d.opis ?? d.styl})` : "?"}:\n      „${q.pytanie}”${q.wspomnienie ? `\n      📒 pamięta: „${q.wspomnienie}”` : ""}`);
    const w = Math.min(q.opcje.length - 1, wybory[i % wybory.length]);
    q.opcje.forEach((o, j) => console.log(`      ${j === w ? "▶" : "·"} ${o.tekst}${o.unik ? "  [unik]" : ""}`));
    const o = q.opcje[w];
    console.log(`      📰 ${o.naglowek ?? "—"}\n      ↳ ${o.odzew}`);
    if (o.dopytanie) { console.log(`      🔁 dopytuje: „${o.dopytanie.pytanie}”\n      ▶ ${o.dopytanie.opcje[0].tekst}  📰 ${o.dopytanie.opcje[0].naglowek ?? ""}`); }
    zapamietajOdpowiedzKonf(s, q, w);
  });
}
function przyklady() {
  const stany = [stan(1, 2, 4), stan(3, 5, 5), stan(5, 1, 6), stan(7, 4, 5), stan(8, 6, 4)];
  let n = 0;
  for (let i = 0; n < 10; i++) {
    const s = stany[i % stany.length];
    const k = s.kluby[s.mojKlub];
    const kad = k.zawodnicy.map((id) => s.zawodnicy[id]);
    const z = kad[(i * 7 + 3) % kad.length];
    if (i % 4 === 1) z.relacja = 72; // większe zaufanie — zwierzenia
    const r = rozmowcaZawodnik(s, z);
    const karta = kartaRozmowcy(s, r);
    const tem = tematyDostepne(s, r);
    const wlasne = tem.filter((t) => t.grupa !== "sport");
    if (!wlasne.length) continue;
    n++;
    console.log(`\n━━━ ROZMOWA #${n} · ${NAZWY_LIG[k.poziom - 1]} · ${k.nazwa} · ${opisZ(s, r)} ━━━`);
    console.log(`   🧬 ${[...karta.cechy, karta.sposob].join(", ")}${karta.powiedzonko ? ` · powiedzonko: „${karta.powiedzonko}”` : ""}\n   pasje: ${karta.pasje.join(", ") || "—"} · marzenie: ${karta.marzenie ?? "—"} · kumpel: ${karta.przyjaciel ?? "—"} · konflikt: ${karta.konflikt ?? "—"}`);
    console.log(`   menu: ${tem.map((t) => `${t.ikona} ${t.etykieta}`).join(" | ")}`);
    const t1 = wlasne[i % wlasne.length].id;
    console.log(przeprowadzGleboko(s, r, t1, i).join("\n"));
    // pamięć: druga rozmowa o tym samym — tydzień później
    if (n % 3 === 0) { cisza(() => zagrajKolejke(s)); console.log(`   — tydzień później, znowu „${t1}” —`); console.log(przeprowadzGleboko(s, rozmowcaZawodnik(s, z), t1, i + 1).join("\n")); }
  }
  // sztab, prezes, lekarz, kierownik — własne tematy
  const s = stany[3]; const k = s.kluby[s.mojKlub];
  const sz = Object.entries(k.sztab ?? {}).filter(([, p]) => p);
  const osoby: Rozmowca[] = [rozmowcaPrezes(s), rozmowcaLekarz(s), rozmowcaKierownik(s), ...(sz.length ? [rozmowcaPracownik(s, sz[0][0] as RolaRozmowcy, sz[0][1]!)] : [])];
  for (const r of osoby) {
    const tem = tematyDostepne(s, r);
    console.log(`\n━━━ ${r.rola.toUpperCase()}: ${r.imie} ${r.nazwisko} (${r.wiek} l.) · menu: ${tem.map((t) => `${t.ikona} ${t.etykieta}`).join(" | ")} ━━━`);
    const wl = tem.filter((t) => t.grupa === "praca" || t.grupa === "prywatne");
    console.log(przeprowadzGleboko(s, r, wl[0]?.id, 1).join("\n"));
  }
  // 3 konferencje: przed (Ekstraklasa), po (III liga), przed tydzień później (pamięć dziennikarzy)
  const sE = stany[0]; const kE = sE.kluby[sE.mojKlub];
  const para = sE.ligi[kE.poziom - 1].terminarz[sE.kolejka]?.find(([a, b]) => a === sE.mojKlub || b === sE.mojKlub);
  const ryw = para ? (para[0] === sE.mojKlub ? para[1] : para[0]) : sE.ligi[kE.poziom - 1].kluby.find((x) => x !== sE.mojKlub)!;
  let p = null; for (let t = 0; t < 30 && !p; t++) p = konferencjaPrzed(sE, ryw, false);
  if (p) drukKonf(`KONFERENCJA 1 · przedmeczowa · ${NAZWY_LIG[kE.poziom - 1]} · ${kE.nazwa} przed meczem z ${sE.kluby[ryw].nazwa}`, sE, p.pytania, [2, 0, 1, 0, 2, 1]);
  const s3 = stany[3]; const k3 = s3.kluby[s3.mojKlub];
  const w = s3.ligi[k3.poziom - 1].wyniki.slice(0, s3.kolejka).reverse().flat().find((x) => x && (x.dom === s3.mojKlub || x.gosc === s3.mojKlub));
  if (w) { const moje = w.dom === s3.mojKlub ? w.gd : w.gg, ich = w.dom === s3.mojKlub ? w.gg : w.gd; const po = konferencjaPo(s3, w, moje, ich, { kontekst: "Po meczu", pytanie: "Jak ocenia pan mecz?", opcje: [{ tekst: "Dobry mecz.", morale: 1, zarzad: 1, odzew: "Spokojnie." }, { tekst: "Nie komentuję.", morale: 0, zarzad: 0, odzew: "Unik." }] }); drukKonf(`KONFERENCJA 2 · pomeczowa · ${NAZWY_LIG[k3.poziom - 1]} · ${k3.nazwa} ${moje}:${ich} z ${s3.kluby[w.dom === s3.mojKlub ? w.gosc : w.dom].nazwa}`, s3, po.pytania, [1, 2, 0, 1]); }
  cisza(() => zagrajKolejke(sE)); sE.konferencja = undefined;
  const para2 = sE.ligi[kE.poziom - 1].terminarz[sE.kolejka]?.find(([a, b]) => a === sE.mojKlub || b === sE.mojKlub);
  const ryw2 = para2 ? (para2[0] === sE.mojKlub ? para2[1] : para2[0]) : ryw;
  let p2 = null; for (let t = 0; t < 30 && !p2; t++) p2 = konferencjaPrzed(sE, ryw2, false);
  if (p2) drukKonf(`KONFERENCJA 3 · przedmeczowa tydzień później (dziennikarze pamiętają) · ${kE.nazwa} przed meczem z ${sE.kluby[ryw2].nazwa}`, sE, p2.pytania, [0, 1, 2, 3]);
}

// ——— v2: test masowy (domyślnie 100 000: 80% rozmów, 20% konferencji) ———
function masowo(ile: number) {
  const stany = [1, 2, 3, 4, 5, 6, 7, 8].map((p, i) => stan(p, i * 3 + 1, 3 + (i % 3)));
  const otwR = new Set<string>(), otwK = new Set<string>(), kszR = new Set<string>(), kszK = new Set<string>(), zdR = new Set<string>(), zdK = new Set<string>(), calR = new Set<string>();
  let nR = 0, nK = 0, wszZdR = 0, wszZdK = 0, wRzedzie = 0, poprzednie = "", glebokie = 0, wlasne = 0;
  const czasy = { r: 0, k: 0 };
  const t0 = Date.now();
  const krzywa: string[] = []; let nowychPaczka = 0, zdPaczka = 0;
  const zdania = (t: string) => t.split(/(?<=[.!?…])\s+/).filter((x) => x.length > 3);
  for (let i = 0; i < ile; i++) {
    const s = stany[i % stany.length];
    const k = s.kluby[s.mojKlub];
    if (i % 5 === 4) {
      const t1 = Date.now();
      const liga = s.ligi[k.poziom - 1];
      const para = liga.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
      const ryw = para ? (para[0] === s.mojKlub ? para[1] : para[0]) : liga.kluby.find((x) => x !== s.mojKlub)!;
      let pyt: PytanieKonf[] | null = null;
      if (i % 10 === 9) { const w = liga.wyniki.slice(0, s.kolejka).reverse().flat().find((x) => x && (x.dom === s.mojKlub || x.gosc === s.mojKlub)); if (w) pyt = konferencjaPo(s, w, w.dom === s.mojKlub ? w.gd : w.gg, w.dom === s.mojKlub ? w.gg : w.gd, { kontekst: "Po meczu", pytanie: "Jak ocenia pan mecz?", opcje: [{ tekst: "Dobry mecz.", morale: 1, zarzad: 1, odzew: "." }, { tekst: "Nie komentuję.", morale: 0, zarzad: 0, odzew: "." }] }).pytania; }
      else { for (let t = 0; t < 5 && !pyt; t++) pyt = konferencjaPrzed(s, ryw, false)?.pytania ?? null; }
      czasy.k += Date.now() - t1;
      if (!pyt?.length) continue;
      nK++;
      const otw = `${pyt[0].scena ?? ""} ${pyt[0].pytanie}`;
      otwK.add(otw);
      kszK.add(pyt.map((q) => `${q.kontekst}/${q.dziennikarz?.klucz ?? q.dziennikarz?.nazwisko}`).join("|") + "|" + (pyt[0].scena ?? "").slice(0, 25));
      for (const q of pyt) { for (const z of zdania(q.pytanie)) { wszZdK++; zdK.add(z); } zapamietajOdpowiedzKonf(s, q, (i >> 3) % q.opcje.length); }
      continue;
    }
    const t1 = Date.now();
    const kad = k.zawodnicy;
    let r: Rozmowca;
    const typ = i % 10;
    if (typ < 6) r = rozmowcaZawodnik(s, s.zawodnicy[kad[(i * 7) % kad.length]]);
    else if (typ === 6) { const sz = Object.entries(k.sztab ?? {}).filter(([, p]) => p); r = sz.length ? rozmowcaPracownik(s, sz[i % sz.length][0] as RolaRozmowcy, sz[i % sz.length][1]!) : rozmowcaKierownik(s); }
    else r = [rozmowcaPrezes, rozmowcaKierownik, rozmowcaLekarz][i % 3](s);
    // co trzecia rozmowa — temat własny (pasja, sprawa prywatna, szatnia, marzenie)
    let temat: string | undefined;
    if (i % 3 === 0) { const t = tematyDostepne(s, r).filter((x) => x.grupa !== "sport"); if (t.length) { temat = t[i % t.length].id; wlasne++; } }
    let ses: Sesja;
    try { ses = rozpocznijRozmowe(s, r, { temat }); } catch { continue; }
    let g = 0;
    while (!ses.zakonczona && g++ < 7) { const op = ses.wezel.opcje[(i + g * 3) % Math.max(1, ses.wezel.opcje.length)]; if (!op) break; odpowiedzWRozmowie(s, ses, op.id); }
    czasy.r += Date.now() - t1;
    nR++;
    if (ses.ksztaltCz.some((x) => x.startsWith("w:"))) glebokie++;
    const otw = otwarcieTekst(ses);
    if (otw === poprzednie) wRzedzie++; poprzednie = otw;
    otwR.add(otw); kszR.add(ses.ksztaltCz.join("|"));
    const cal = ses.historia.map((q) => q.tlumaczenie ?? q.tekst).join(" ");
    calR.add(cal);
    for (const q of ses.historia) for (const z of zdania(q.tlumaczenie ?? q.tekst)) { wszZdR++; zdPaczka++; if (!zdR.has(z)) { zdR.add(z); nowychPaczka++; } }
    if (nR % Math.max(1000, Math.floor(ile / 10)) === 0) { krzywa.push(`${((nowychPaczka / Math.max(1, zdPaczka)) * 100).toFixed(0)}%`); nowychPaczka = 0; zdPaczka = 0; }
    if (i % 2000 === 1999) for (const st of stany) { cisza(() => zagrajKolejke(st)); st.konferencja = undefined; }
  }
  const pr = (a: number, b: number) => `${((a / Math.max(1, b)) * 100).toFixed(1)}%`;
  console.log(`\n══ TEST MASOWY ×${ile} (${((Date.now() - t0) / 1000).toFixed(0)} s; rozmowa śr. ${(czasy.r / Math.max(1, nR)).toFixed(1)} ms, konferencja śr. ${(czasy.k / Math.max(1, nK)).toFixed(1)} ms) ══`);
  console.log(`ROZMOWY: ${nR} (tematy własne: ${wlasne}, zejście w głąb drzewa: ${glebokie})`);
  console.log(`  unikalne otwarcia:         ${pr(otwR.size, nR)} (${otwR.size}) · identyczne z rzędu: ${wRzedzie}`);
  console.log(`  unikalne kształty:         ${pr(kszR.size, nR)} (${kszR.size})`);
  console.log(`  unikalne całe rozmowy:     ${pr(calR.size, nR)}`);
  console.log(`  unikalne zdania:           ${zdR.size} różnych z ${wszZdR} (${pr(zdR.size, wszZdR)})`);
  console.log(`  nowe zdania w kolejnych paczkach (krzywa nasycenia): ${krzywa.join(" → ")}`);
  console.log(`KONFERENCJE: ${nK}`);
  console.log(`  unikalne otwarcia (scena + 1. pytanie): ${pr(otwK.size, nK)} (${otwK.size})`);
  console.log(`  unikalne kształty (wątki × dziennikarze × scena): ${pr(kszK.size, nK)} (${kszK.size})`);
  console.log(`  unikalne zdania pytań:     ${zdK.size} różnych z ${wszZdK} (${pr(zdK.size, wszZdK)})`);
}

// ——— tematy kadry (hak generatora reprezentacji: tematyKadry → generatorRozmow/tematyKadry.ts) ———
function kadra() {
  const s = stan(1, 0, 3);
  const st = stanReprezentacji(s);
  const dzis = (() => { const d = dataGry(s); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })();
  const kad = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => !z.kraj || z.kraj === "Polska").sort((a, b) => b.umiej - a.umiej);
  const plusD = (iso: string, n: number) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  // zgrupowanie „za tydzień”, powołania ogłoszone — jeśli generator akurat go nie ma, test ustawia najbliższe okno kadry A
  const zg = st.zgrupowania.find((x) => x.kat === "A" && x.od > dzis) ?? st.zgrupowania[0];
  if (!zg || kad.length < 3) { console.log("BŁĄD: brak zgrupowania albo kadry do testu"); process.exit(1); }
  const [pow, pom] = kad;
  zg.ogloszenie = dzis; zg.od = plusD(dzis, 6); zg.do = plusD(dzis, 14);
  zg.powolani = [...(zg.powolani ?? []).filter((p) => p.id !== pom.id && p.id !== pow.id), { id: pow.id, poz: pow.poz as "BR" | "OBR" | "POM" | "NAP", klub: s.kluby[s.mojKlub].nazwa }];
  // pominięty: był na poprzednim zgrupowaniu kadry A
  st.zgrupowania.push({ ...zg, id: zg.id + "-poprz", od: plusD(dzis, -80), do: plusD(dzis, -72), ogloszenie: plusD(dzis, -90), zakonczone: true, powolani: [{ id: pom.id, poz: pom.poz as "BR", klub: "" }] });
  // junior w kadrze wojewódzkiej (wpis „kw” jak w generatorTalentow/wydarzenia.ts)
  const jun = [...kad].sort((a, b) => a.wiek - b.wiek)[0]; jun.wiek = Math.min(jun.wiek, 16);
  jun.tal = { ...(jun.tal ?? {}), e: [[s.sezon, "kw", "U-16"]] } as unknown as typeof jun.tal;
  let bledy = 0;
  for (const [z, temat] of [[pow, "kadraPowolanie"], [pom, "kadraPominiety"], [jun, "kadraWojewodzka"]] as const) {
    const r = rozmowcaZawodnik(s, z);
    const tem = tematyDostepne(s, r);
    const jest = tem.find((x) => x.id === temat);
    console.log(`\n━━━ ${temat} · ${opisZ(s, r)} ━━━\n   menu: ${tem.map((x) => `${x.ikona} ${x.etykieta}`).join(" | ")}`);
    if (!jest) { console.log(`   BŁĄD: brak tematu ${temat} w menu`); bledy++; continue; }
    for (let i = 0; i < 3; i++) {
      const ses = przeprowadz(s, r, { temat, wypisz: i === 0 });
      const tekst = ses?.historia.map((k) => k.tekst).join(" ") ?? "";
      if (!ses || /\{s_kd|#kd|undefined|null/.test(tekst)) { console.log(`   BŁĄD: niewypełniony szablon: ${tekst.slice(0, 300)}`); bledy++; }
    }
  }
  // kontrola: zawodnik bez sprawy kadrowej nie widzi tematów kadry
  const inny = kad.find((z) => z !== pow && z !== pom && z !== jun && !(z.kadry ?? []).length && !z.reprezentant && !st.zgrupowania.some((x) => x.powolani?.some((p) => p.id === z.id)));
  if (inny && tematyDostepne(s, rozmowcaZawodnik(s, inny)).some((x) => x.id.startsWith("kadra"))) { console.log("BŁĄD: temat kadry u zawodnika bez sprawy kadrowej"); bledy++; }
  console.log(bledy ? `\nKADRA: ${bledy} błędów` : "\nKADRA: OK — powołany, pominięty i junior z kadry wojewódzkiej rozmawiają o kadrze");
  if (bledy) process.exit(1);
}

if (process.argv.includes("--kadra")) kadra();
else if (process.argv.includes("--przyklady")) przyklady();
else if (arg("--masowo")) masowo(Number(arg("--masowo")) || 100000);
else if (process.argv.includes("--rozmiar")) rozmiar();
else if (arg("--ta-sama")) taSama(Number(arg("--ta-sama")) || 200);
else if (arg("--stres")) stres(Number(arg("--stres")) || 10000);
else if (arg("--konferencje")) konferencje(Number(arg("--konferencje")) || 6);
else { probka(Number(arg("--ile")) || 50); konferencje(4); }
