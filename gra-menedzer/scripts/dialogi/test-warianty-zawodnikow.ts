// Sesja 7 (2.1.24): wspólne frazy zawodników w rozmowach 1:1 (~220 zdań, które różne osoby mówiły słowo w słowo) dostały
// warianty osoby „[@a|b|c]” (generatorRozmow/gramatyka): wybór stały z DNA mówiącego (idiolekt), bez losowania i bez pamięci
// fraz (generator nie losuje dodatkowo); w stanie gry nic nowego — zmienia się tylko tekst. Pierwszy wariant = dawne zdanie, więc przełącznik
// `ustawWariantyOsob(false)` odtwarza dokładnie stary kod (porównanie „przed / po” w jednym procesie).
// Sprawdza: składnię w źródłach (2–4 warianty), determinizm i brak dodatkowych losowań (generator), determinizm kariery,
// brak składni na ekranie, ta sama osoba — ten sam wariant, oraz ile par osób mówi identyczne zdanie (przed / po).
//   npx tsx scripts/dialogi/test-warianty-zawodnikow.ts [--dni 56]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { readFileSync, readdirSync } from "node:fs";
import { dalejDzien } from "../../src/engine/dzien";
import type { StanGry, Zawodnik } from "../../src/engine/types";
import { startKariery } from "../testy-gry/kariera";
import { Bot } from "../testy-gry/bot";
import { rozmowcaZawodnik } from "../../src/engine/generatorRozmow/osobowosc";
import { rozpocznijRozmowe, odpowiedzWRozmowie } from "../../src/engine/generatorRozmow/silnik";
import { Generator, PamiecFraz, ustawWariantyOsob, kolejnoscWariantow } from "../../src/engine/generatorRozmow/gramatyka";

let bl = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bl++; };
const arg = (k: string, d: number) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) || d : d; };
const DNI = arg("--dni", 56), ZI = 1919;

// ——— 1. źródła: grupy „[@…]” w szablonach rozmów ———
const KAT = "src/engine/generatorRozmow/";
const grupy: string[][] = [];
for (const f of readdirSync(KAT).filter((x) => x.endsWith(".ts"))) {
  const t = readFileSync(KAT + f, "utf8");
  for (let i = t.indexOf("[@"); i >= 0; i = t.indexOf("[@", i + 2)) {
    if (f === "gramatyka.ts") continue;
    let g = 0, j = i + 2, st = j; const alt: string[] = [];
    for (; j < t.length; j++) { const c = t[j]; if (c === "[" || c === "<") g++; else if ((c === "]" || c === ">") && g > 0) g--; else if (c === "]") break; else if (c === "|" && g === 0) { alt.push(t.slice(st, j)); st = j + 1; } }
    alt.push(t.slice(st, j)); grupy.push(alt);
  }
}
const zle = grupy.filter((a) => a.length < 2 || a.length > 4 || a.some((x) => !x.trim()) || new Set(a).size < a.length);
ok(grupy.length >= 180, `grupy wariantów osoby w szablonach rozmów: ${grupy.length} (fraz: ${new Set(grupy.map((a) => a[0])).size})`);
ok(zle.length === 0, `każda fraza ma 2–4 różne, niepuste warianty (złe: ${zle.length}${zle.length ? " — " + zle.slice(0, 3).map((a) => a[0]).join("; ") : ""})`);

// ——— 2. generator: determinizm z DNA, bez DNA — dawny tekst, bez dodatkowych losowań ———
const sz = "[Hej|Cześć], [@Pierwsze zdanie.|Drugie zdanie.|Trzecie zdanie.] [koniec|tyle]";
const licz = (dna: number | undefined, ziarno: number, t: string) => { let n = 0, x = ziarno >>> 0; const r = () => { n++; x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; const g = new Generator({ r, gram: {}, pamiec: new PamiecFraz(10), osoba: dna }); return { tekst: g.zdanie(t) ?? "", n }; };
let niestale = 0; const rozklad = new Map<string, number>();
for (let d = 1; d <= 400; d++) {
  const dna = Math.imul(d, 2654435761) >>> 0, w = new Set<string>();
  for (let z = 1; z <= 6; z++) w.add(/(\S+) zdanie/.exec(licz(dna, z * 77, sz).tekst)?.[1] ?? "?");
  if (w.size !== 1) niestale++; const k = [...w][0]; rozklad.set(k, (rozklad.get(k) ?? 0) + 1);
}
ok(niestale === 0, `ta sama osoba (DNA) — zawsze ten sam wariant przy różnym losie: niestałych ${niestale}/400`);
ok(rozklad.size === 3 && Math.min(...rozklad.values()) > 80, `różne osoby — różne warianty: ${[...rozklad].map(([k, v]) => `${k} ${v}`).join(", ")}`);
ok(/Pierwsze/.test(licz(undefined, 5, sz).tekst), "bez DNA — pierwszy wariant (dawne zdanie)");
const bez = licz(12345, 9, sz.replace(/\[@([^|\]]*)[^\]]*\]/, "$1")), z = licz(12345, 9, sz);
ok(bez.n === z.n, `losowań tyle samo z wariantami i bez (${z.n} = ${bez.n})`);
const stara = ustawWariantyOsob(false); const wyl = licz(12345, 9, sz).tekst; ustawWariantyOsob(stara);
ok(/Pierwsze/.test(wyl) && JSON.stringify(kolejnoscWariantow(7, ["a", "b", "c"])) === JSON.stringify(kolejnoscWariantow(7, ["a", "b", "c"])), "wyłączone warianty — dawny tekst; kolejność wariantów stała dla DNA");

// ——— 3. kariera: rozmowy 1:1 z każdym zawodnikiem kadry, stary kod (warianty wyłączone) vs nowy ———
const zdaniaZ = (t: string) => t.split(/(?<=(?<!\b(?:gr|ok|m|tys|nr|ul|godz|im|św|ks))[.!?…])\s+|\n+/).map((x) => x.trim().replace(/^[„"]|[”"]$/g, "")).filter((x) => x.length >= 30);
type Wpis = { kto: string; z: string };
function kariera(warianty: boolean): { wpisy: Wpis[]; kwestii: number; dzienniki: string } {
  ustawWariantyOsob(warianty); ustawZiarno(ZI);
  const log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const wpisy: Wpis[] = []; let kwestii = 0, dz = "";
  try {
    const s: StanGry = startKariery({ nr: 0, ziarno: ZI, woj: "", sciezkaId: "krakow-i", poziom: 4, typ: "istniejacy", tryb: "kariera", klubIdx: ZI % 997 });
    const bot = new Bot(ZI); let r = ZI >>> 0; const los = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; };
    for (let d = 0; d < DNI; d++) {
      const sk = ((s.kluby[s.mojKlub]?.zawodnicy ?? []) as string[]).map((x) => s.zawodnicy[x]).filter(Boolean) as Zawodnik[];
      sk.forEach((zw, i) => {
        if ((d + i) % 7) return;
        const rz = rozmowcaZawodnik(s, zw); let ses;
        try { ses = rozpocznijRozmowe(s, rz); } catch { return; }
        const zapisz = (ks: { kto: string; tekst: string; mowca?: string }[]) => { for (const k of ks) { kwestii++; dz += k.kto + (k.kto === "narrator" ? ":" + k.tekst.length : "") + ";"; if (k.kto === "npc") for (const x of zdaniaZ(k.tekst)) wpisy.push({ kto: k.mowca ?? rz.klucz, z: x }); } };
        zapisz(ses.wezel.kwestie as never); let g = 0;
        while (!ses.zakonczona && g++ < 6) { const op = ses.wezel.opcje[Math.floor(los() * ses.wezel.opcje.length)]; if (!op) break; dz += op.id + ";"; try { zapisz(odpowiedzWRozmowie(s, ses, op.id) as never); } catch { break; } }
      });
      try { bot.dzien(s); dalejDzien(s); } catch { /* */ }
    }
    dz += `|morale:${Object.values(s.zawodnicy).filter((x) => x.klubId === s.mojKlub).map((x) => Math.round(x.morale)).join(",")}|dzien:${s.dzien}|kolejka:${s.kolejka}`;
  } finally { console.log = log; ustawWariantyOsob(true); }
  return { wpisy, kwestii, dzienniki: dz };
}
const pary = (w: Wpis[]) => { const m = new Map<string, Set<string>>(); for (const x of w) (m.get(x.z) ?? m.set(x.z, new Set()).get(x.z)!).add(x.kto); let p = 0, f = 0; for (const o of m.values()) if (o.size > 1) { f++; p += (o.size * (o.size - 1)) / 2; } return { pary: p, frazy: f }; };
const t0 = performance.now();
const przed = kariera(false), po = kariera(true), po2 = kariera(true);
const a = pary(przed.wpisy), b = pary(po.wpisy);
console.log(`  ${DNI} dni, ${po.kwestii} kwestii, ${po.wpisy.length} zdań zawodników ≥ 30 zn., osób: ${new Set(po.wpisy.map((x) => x.kto)).size} (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
// generator nie losuje dodatkowo, ale dalsze kroki rozmowy zależą od długości wypowiedzi (ogon, styl charakteru) — rozmowa może
// potoczyć się trochę inaczej; los rozmowy jest jej własny (losZ), więc los gry (Math.random) się nie przesuwa
console.log(`  przebieg: stary kod ${przed.kwestii} kwestii, nowy ${po.kwestii}; ${przed.dzienniki === po.dzienniki ? "identyczny" : "rozmowy rozchodzą się od długości tekstu (oczekiwane)"}`);
ok(po.kwestii > 0.8 * przed.kwestii && po.kwestii < 1.25 * przed.kwestii, `porównywalna liczba kwestii (${przed.kwestii} / ${po.kwestii})`);
ok(JSON.stringify(po.wpisy) === JSON.stringify(po2.wpisy), "determinizm: ta sama kariera dwa razy — identyczne wypowiedzi");
const skl = po.wpisy.filter((x) => /\[@|[[\]|#{}]/.test(x.z));
ok(skl.length === 0, `składnia wariantów na ekranie: ${skl.length}${skl.length ? " — " + skl[0].z : ""}`);
// ta sama osoba — ten sam wariant (grupy bez slotów i odmiany, rozpoznawalne w tekście)
const proste = grupy.filter((g) => g.every((x) => !/[{<#$[]/.test(x) && x.length >= 12));
let narusz = 0, sprawdz = 0;
const wgOsoby = new Map<string, string[]>(); for (const x of po.wpisy) (wgOsoby.get(x.kto) ?? wgOsoby.set(x.kto, []).get(x.kto)!).push(x.z.toLowerCase());
for (const [, zd] of wgOsoby) for (const g of proste) { const uz = g.filter((v) => { const k = v.toLowerCase().replace(/[.!?…]+$/, ""); return zd.some((x) => x.includes(k)); }); if (uz.length) { sprawdz++; if (uz.length > 1 && !uz.some((u, i) => uz.some((w, j) => i !== j && w.toLowerCase().includes(u.toLowerCase().replace(/[.!?…]+$/, ""))))) narusz++; } }
ok(narusz === 0, `ta sama osoba — ten sam wariant frazy: naruszeń ${narusz} (sprawdzonych par osoba–fraza: ${sprawdz})`);
console.log(`  stary kod: ${a.frazy} zdań u ≥ 2 osób, ${a.pary} par osób mówiących identyczne zdanie`);
console.log(`  nowy kod:  ${b.frazy} zdań u ≥ 2 osób, ${b.pary} par osób mówiących identyczne zdanie`);
ok(b.pary < a.pary * 0.6, `pary osób mówiących identycznie — wyraźnie mniej: ${a.pary} → ${b.pary} (−${(100 - (100 * b.pary) / Math.max(1, a.pary)).toFixed(0)}%)`);
console.log(bl ? `BŁĘDY: ${bl}` : "OK — warianty wspólnych fraz zawodników"); if (bl) process.exitCode = 1;
