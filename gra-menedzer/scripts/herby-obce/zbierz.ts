// Zbiera WSZYSTKIE nazwy obcych klubów z danych gry (z podpowiedziami: kraj klubu, artykuł Wikipedii, Q Wikidanych)
// i liczy pokrycie herbami wg ui/herbZNazwy.ts (jedyna droga nazwa → herb).
//   npx tsx scripts/herby-obce/zbierz.ts [--bez-swiata] [--wyjscie scripts/herby-obce/.dane/nazwy.json]
// Źródła w grze: kadry reprezentacji zagranicznych (wszystkie kategorie wiekowe), kluby europejskie (baza, kariery,
// wypożyczenia), baza prawdziwych karier, historie trenerów, kluby spoza świata (herbyZagraniczne.ts), rywale sparingowi
// z zagranicy, rejestr transferów i kariery zawodników świata (nowa gra).
import "../herby-brakujace/png";
import "../../src/data/sciezki";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { KADRY_Z } from "../../src/data/reprezentacje-zagraniczne/kadry";
import { KLUBY_BAZA } from "../../src/data/kluby-europejskie/baza";
import { HISTORIA } from "../../src/data/kluby-europejskie/historia";
import { SZCZEGOLY } from "../../src/data/kluby-europejskie/szczegoly";
import { KARIERY_REALNE } from "../../src/data/karieryRealne";
import { TRENERZY } from "../../src/data/trenerzy";
import { KLUBY_SPOZA_SWIATA } from "../../src/data/herbyZagraniczne";
import { KLUBY_ZAGR } from "../../src/engine/generatorOkresuPrzygotowawczego/rywaleZagraniczni";
import { herbDlaNazwy } from "../../src/ui/herbZNazwy";
import type { StanGry } from "../../src/engine/types";

console.log = ((o) => (...a: unknown[]) => { if (typeof a[0] === "string" && a[0].startsWith("§")) o(String(a[0]).slice(1), ...a.slice(1)); })(console.log);
console.warn = () => {}; console.info = () => {};
const out = (t = "") => console.log("§" + t);
const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const WYJ = arg("--wyjscie") ?? join(__dirname, ".dane/nazwy.json");

interface Wpis { n: string; kraje: Set<string>; art: Set<string>; zr: Set<string>; ile: number }
const W = new Map<string, Wpis>();
function dodaj(n: string | undefined | null, zr: string, kraj?: string | null, art?: string | null) {
  n = (n ?? "").trim(); if (!n) return;
  let w = W.get(n); if (!w) W.set(n, (w = { n, kraje: new Set(), art: new Set(), zr: new Set(), ile: 0 }));
  w.ile++; w.zr.add(zr); if (kraj) w.kraje.add(kraj); if (art) w.art.add(art);
}

// 1) reprezentacje zagraniczne — artykuł klubu z wikitekstu kadry (parsuj.py → .dane/parsed.json)
const PARSED = join(__dirname, "../reprezentacje-zagraniczne/.dane/parsed.json");
const artKadry = new Map<string, string>();
if (existsSync(PARSED)) {
  const p = JSON.parse(readFileSync(PARSED, "utf8")) as Record<string, { kat?: Record<string, { kadra?: { klub?: string; klubArt?: string; klubKraj?: string }[] }> }>;
  for (const v of Object.values(p)) for (const x of Object.values(v.kat ?? {})) for (const z of x.kadra ?? []) if (z.klub && z.klubArt) artKadry.set(`${z.klub}|${z.klubKraj ?? ""}`, z.klubArt);
}
for (const [kraj, kat] of Object.entries(KADRY_Z)) for (const [k, wiersze] of Object.entries(kat)) for (const w of wiersze ?? []) {
  const klub = w[5] as string, kk = w[6] as string;
  if (!klub || /^(unattached|free agent|without club|no club|retired)$/i.test(klub)) continue;
  dodaj(klub, `kadry:${k}`, kk, artKadry.get(`${klub}|${kk}`));
}
// 2) kluby europejskie
const artEuro = (id: string) => { const u = SZCZEGOLY[id]?.zrodla?.dane; const m = u?.match(/en\.wikipedia\.org\/wiki\/(.+)$/); return m ? decodeURIComponent(m[1]).replace(/_/g, " ") : undefined; };
for (const b of KLUBY_BAZA) { dodaj(b[1], "euro:baza", b[3], artEuro(b[0])); if (b[2] !== b[1]) dodaj(b[2], "euro:baza", b[3], artEuro(b[0])); }
for (const h of Object.values(HISTORIA)) for (const w of h.h) dodaj(w[0] as string, "euro:kariery");
for (const d of Object.values(SZCZEGOLY)) for (const u of Object.values(d.uwagiKadry ?? {})) if (u.wypozyczonyZ) dodaj(u.wypozyczonyZ, "euro:wypozyczenia");
// 3) kariery realne, trenerzy, kluby spoza świata, sparingi
for (const d of Object.values(KARIERY_REALNE)) { for (const e of d.e ?? []) { dodaj(e.k, "kariery"); if (e.z) dodaj(e.z, "kariery"); } for (const j of d.j ?? []) dodaj(j[0], "kariery"); }
for (const t of Object.values(TRENERZY)) for (const h of t.historia ?? []) dodaj(h.klub, "trenerzy");
for (const w of KLUBY_SPOZA_SWIATA) dodaj(w[0], "spozaSwiata");
for (const z of KLUBY_ZAGR) dodaj(z.n, "sparingi", z.kraj);
// starsza lista rywali zagranicznych (engine/okres.ts: ZAGRANICZNI — gdy generator okresu nie działa)
for (const m of readFileSync(join(__dirname, "../../src/engine/okres.ts"), "utf8").match(/const ZAGRANICZNI = \[([^\]]+)\]/)?.[1].match(/"[^"]+"/g) ?? []) dodaj(JSON.parse(m), "sparingi");
// 4) świat gry: rejestr transferów i kariery (nowa gra)
let s: StanGry | undefined;
if (!process.argv.includes("--bez-swiata")) {
  const { nowaGra } = require("../../src/engine/swiat") as typeof import("../../src/engine/swiat");
  const { wpisyTransferow, zasiejRejestr } = require("../../src/engine/rejestrTransferow") as typeof import("../../src/engine/rejestrTransferow");
  s = nowaGra("Herby"); zasiejRejestr(s);
  for (const w of wpisyTransferow(s)) { dodaj(w.od, "transfery"); dodaj(w.do, "transfery"); }
  for (const z of Object.values(s.zawodnicy)) for (const k of z.kariera ?? []) dodaj(k.klub, "swiat:kariery");
}

// pokrycie: tylko nazwy, które NIE są klubem świata gry ani polskim herbem → obce do pobrania
const wynik: { n: string; kraje: string[]; art: string[]; zr: string[]; ile: number; typ: string }[] = [];
const licz: Record<string, Record<string, number>> = {};
for (const w of W.values()) {
  const h = herbDlaNazwy(s, w.n);
  const typ = h.typ === "barwy" && !h.zagraniczny ? "barwyPL" : h.typ;
  for (const z of w.zr) { const g = z.split(":")[0]; (licz[g] ??= {})[typ] = ((licz[g] ??= {})[typ] ?? 0) + 1; }
  if (typ === "klub" || typ === "bez" || (h.typ === "barwy" && h.fikcyjny)) continue;
  if (typ === "plik" && h.typ === "plik" && !h.klucz.startsWith("obcy-")) continue; // polski herb
  wynik.push({ n: w.n, kraje: [...w.kraje], art: [...w.art], zr: [...w.zr], ile: w.ile, typ });
}
out(`Nazw razem ${W.size}; obcych (bez polskiego herbu/klubu świata) ${wynik.length}`);
for (const [g, k] of Object.entries(licz)) out(`  ${g.padEnd(14)} ${Object.entries(k).map(([t, c]) => `${t} ${c}`).join(" · ")}`);
mkdirSync(dirname(WYJ), { recursive: true });
writeFileSync(WYJ, JSON.stringify(wynik.sort((a, b) => b.ile - a.ile), null, 0));
out(`→ ${WYJ}`);
