// Sesja 7: audyt powtórzeń fraz w dialogach — kariera menedżera prowadzona botem (scripts/testy-gry) przez N sezonów:
//  — konferencje (pytania dziennikarzy i odpowiedzi trenera), rozmowy 1:1 z zawodnikami (silnik rozmów, co tydzień),
//    spiker na meczach domowych (przedmeczowe, gole, zmiany, doliczony, frekwencja, pożegnanie) i wszystko z rejestru rozmów.
// Miara jak audyt komentarza sesji 3: zdania ≥ 30 znaków; powtórzenia tej samej frazy w sezonie (dosłownie i szkielet:
// liczby → #, nazwy własne → X) oraz ta sama fraza u różnych osób przez wszystkie sezony.
//   npx tsx scripts/dialogi/dialogi10.ts [--sezony 10] [--top 20] [--ziarno 1919] [--poziom 4]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { writeFileSync } from "node:fs";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon, odpowiedzKonferencja } from "../../src/engine/sezon";
import type { StanGry, Zawodnik } from "../../src/engine/types";
import { startKariery } from "../testy-gry/kariera";
import { Bot } from "../testy-gry/bot";
import { sluchajTekstowRozmow } from "../../src/engine/generatorRozmow/rejestr";
import { rozmowcaZawodnik } from "../../src/engine/generatorRozmow/osobowosc";
import { rozpocznijRozmowe, odpowiedzWRozmowie } from "../../src/engine/generatorRozmow/silnik";
import { rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";
import { sprawdzTekst } from "../lowca-bledow/korektor";
import { kwestiePrzedmeczowe, kwestieGola, kwestieZmiany, kwestieDoliczonego, kwestieFrekwencji, kwestiePozegnania, kwestieZawodnikaMeczu } from "../../src/engine/spiker/przebieg";
const arg = (k: string, d: number) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) || d : d; };
const SEZ = arg("--sezony", 10), TOP = arg("--top", 20), ZI = arg("--ziarno", 1919), POZ = arg("--poziom", 4);
export const zdaniaZ = (t: string) => t.split(/(?<=(?<!\b(?:gr|ok|m|tys|nr|ul|godz|im|św|ks))[.!?…])\s+|\n+/).map((z) => z.trim().replace(/^[„"]|[”"]$/g, "")).filter((z) => z.length >= 30);
export const szkielet = (z: string) => z.replace(/\d+([.,:]\d+)?/g, "#").replace(/(?<=\S\s)[A-ZĄĆĘŁŃÓŚŹŻ][\wąćęłńóśźż-]+/g, "X");
type Wpis = { kanal: string; kto: string; sezon: number; z: string };
const wpisy: Wpis[] = [];
let sezonTeraz = 0;
const dodaj = (kanal: string, kto: string, t: string) => { for (const z of zdaniaZ(t)) wpisy.push({ kanal, kto, sezon: sezonTeraz, z }); };
ustawZiarno(ZI);
const log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
let s: StanGry = startKariery({ nr: 0, ziarno: ZI, woj: "", sciezkaId: "krakow-i", poziom: POZ, typ: "istniejacy", tryb: "kariera", klubIdx: ZI % 997 });
const bot = new Bot(ZI); let r = ZI >>> 0; const los = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; };
sluchajTekstowRozmow((sys, ziarno, tekst) => { if (sys !== "konferencja" && sys !== "rozmowa1na1") dodaj("rejestr:" + sys, ziarno.split("|").slice(0, 2).join("|"), tekst); });
const sklad = (id: string): Zawodnik[] => ((s.kluby[id]?.zawodnicy ?? []) as string[]).map((x) => s.zawodnicy[x]).filter(Boolean) as Zawodnik[];
const moi = () => sklad(s.mojKlub);
function konferencje() {
  for (let i = 0; i < 12 && s.konferencja; i++) {
    const k = s.konferencja; const dz = k.dziennikarz ? `${k.dziennikarz.imie} ${k.dziennikarz.nazwisko}` : `media-${k.media ?? ""}`;
    dodaj("konferencja:pytanie", dz, k.pytanie); const ix = Math.floor(los() * Math.max(1, k.opcje.length));
    if (k.opcje[ix]) dodaj("konferencja:trener", "trener", k.opcje[ix].tekst);
    try { odpowiedzKonferencja(s, ix); } catch { break; }
  }
}
function rozmowa() {
  const sk = moi(); if (!sk.length) return; const z = sk[Math.floor(los() * sk.length)];
  const rz = rozmowcaZawodnik(s, z); let ses;
  try { ses = rozpocznijRozmowe(s, rz); } catch { return; }
  const zapisz = (ks: { kto: string; tekst: string; mowca?: string }[]) => { for (const k of ks) dodaj("rozmowa:" + (k.kto === "npc" ? "zawodnik" : k.kto), k.kto === "trener" ? "trener" : k.kto === "narrator" ? "narrator" : k.mowca ?? rz.klucz, k.tekst); };
  zapisz(ses.wezel.kwestie as never); let g = 0;
  while (!ses.zakonczona && g++ < 6) { const op = ses.wezel.opcje[Math.floor(los() * ses.wezel.opcje.length)]; if (!op) break; try { zapisz(odpowiedzWRozmowie(s, ses, op.id) as never); } catch { break; } }
}
function spiker(nr: number) {
  const liga = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]; const rywale = (liga?.kluby ?? []).filter((id: string) => id !== s.mojKlub);
  if (!rywale.length) return; const gosc = rywale[nr % rywale.length];
  let m; try { m = rozpocznijMeczNaZywo(s, s.mojKlub, gosc); } catch { return; }
  const kto = `spiker|${s.mojKlub}`; const mow = (ks: { tekst: string; kto: string }[]) => { for (const k of ks) if (k.kto === "spiker") dodaj("spiker", kto, k.tekst); };
  try {
    mow(kwestiePrzedmeczowe(s, m));
    const sd = sklad(s.mojKlub), sg = sklad(gosc);
    const goli = 1 + Math.floor(los() * 3);
    for (let i = 0; i < goli; i++) { const dom = los() < 0.6, sk = dom ? sd : sg; const st = sk[Math.floor(los() * sk.length)]; if (st) mow(kwestieGola(s, m, { min: 10 + i * 20, klubId: dom ? s.mojKlub : gosc, strzelec: st.id, typ: "gol" })); }
    for (let i = 0; i < 3; i++) { const a = sd[11 + i], b = sd[i + 1]; if (a && b) mow(kwestieZmiany(s, m, s.mojKlub, b.id, a.id, i + 1)); }
    mow(kwestieDoliczonego(s, m, 1 + Math.floor(los() * 3), 1)); mow(kwestieDoliczonego(s, m, 2 + Math.floor(los() * 4), 2));
    mow(kwestieFrekwencji(s, m, 300 + Math.floor(los() * 3000))); mow(kwestieZawodnikaMeczu(s, m)); mow(kwestiePozegnania(s, m, { sektorGosci: los() < 0.5 }));
  } catch { /* */ }
}
let dzien = 0, mecz = 0;
for (let sez = 0; sez < SEZ; sez++) {
  sezonTeraz = s.sezon;
  for (let d = 0; d < 400 && !s.koniecSezonu; d++, dzien++) {
    konferencje();
    if (dzien % 7 === 3) rozmowa();
    if (dzien % 14 === 5) spiker(mecz++);
    try { bot.dzien(s); dalejDzien(s); } catch { /* */ }
  }
  try { bot.koniecSezonu(s); nowySezon(s); } catch { break; }
}
console.log = log;
const kanaly = [...new Set(wpisy.map((w) => w.kanal))].sort();
const tab: Record<string, Record<string, number | string>> = {};
const lista: string[] = [];
for (const k of kanaly) {
  const w = wpisy.filter((x) => x.kanal === k), sez = [...new Set(w.map((x) => x.sezon))];
  let dos = 0, szk = 0; for (const se of sez) { const ws = w.filter((x) => x.sezon === se); dos += ws.length - new Set(ws.map((x) => x.z)).size; szk += ws.length - new Set(ws.map((x) => szkielet(x.z))).size; }
  const osob = new Map<string, Set<string>>(); for (const x of w) { const o = osob.get(x.z) ?? new Set(); o.add(x.kto); osob.set(x.z, o); }
  const ileOs = [...osob.values()].filter((o) => o.size > 1).length;
  // frazy „ozdobne” = bez faktów (szkielet bez liczb i nazw własnych): to one brzmią jak powtórka, fakty („zmiana: X za Y”) — nie
  const oz = w.filter((x) => !/[#X]/.test(szkielet(x.z))); let ozP = 0; for (const se of sez) { const ws = oz.filter((x) => x.sezon === se); ozP += ws.length - new Set(ws.map((x) => x.z)).size; }
  tab[k] = { zdań: w.length, ozdobnych: oz.length, "ozdobne powt./sezon": +(ozP / sez.length).toFixed(1), "% ozd. powt.": +(100 * ozP / Math.max(1, oz.length)).toFixed(1), osób: new Set(w.map((x) => x.kto)).size, "dosł./sezon": +(dos / sez.length).toFixed(1), "szkielet/sezon": +(szk / sez.length).toFixed(1), "% dosł.": +(100 * dos / Math.max(1, w.length)).toFixed(1), "fraz u ≥2 osób": ileOs };
  const n = new Map<string, number>(); for (const x of w) n.set(x.z, (n.get(x.z) ?? 0) + 1);
  for (const [z, c] of [...n].sort((a, b) => b[1] - a[1]).slice(0, TOP)) if (c > 1) lista.push(`${k}\t${c}\t${z}`);
}
console.log(`${SEZ} sezonów (kariera menedżera, poziom ${POZ}), ${wpisy.length} zdań ≥ 30 zn.`); console.table(tab);
// bramka językowa (lowca-bledow/korektor) na wszystkich unikalnych zdaniach konferencji, rozmów i spikera
const doKorekty = [...new Set(wpisy.filter((w) => /^(konferencja|rozmowa|spiker)/.test(w.kanal)).map((w) => w.z))];
const uwagi = doKorekty.flatMap((z) => sprawdzTekst(z).map((u) => `${JSON.stringify(u).slice(0, 160)} ← ${z.slice(0, 120)}`));
console.log(`bramka językowa: ${doKorekty.length} zdań, uwag ${uwagi.length}`); for (const u of uwagi.slice(0, 30)) console.log("  " + u);
console.log("@@NAJCZESTSZE"); for (const l of lista) console.log(l);
console.log("@@JSON" + JSON.stringify(tab));
const iz = process.argv.indexOf("--zrzut"); if (iz > 0) { writeFileSync(process.argv[iz + 1], JSON.stringify(wpisy)); }
