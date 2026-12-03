// Sonda: liczebność najniższej ligi ścieżki przez kilka sezonów (sztuczne tabele jak scripts/zgodnosc/sprawdz.ts).
import "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import type { StanGry } from "../../src/engine/types";
function mulberry32(a: number) { return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const id = process.argv[2] ?? "lodzkie-lodz-klasa-b-gr-i"; const SEZ = Number(process.argv[3] ?? 3); const ziarno = Number(process.argv[4] ?? 1);
const sc = SCIEZKI.find((x) => x.id === id)!;
const rnd = mulberry32(ziarno); Math.random = rnd; console.warn = () => {};
const s: StanGry = nowaGra("T", sc);
rozpocznijKariere(s, s.ligi[s.ligi.length - 1].kluby[0]);
const kolejnosc = (ids: string[], se: number) => { const r = [...ids]; if (se % 3 === 0) return r.sort((a, b) => s.kluby[b].renoma - s.kluby[a].renoma); if (se % 3 === 1) return r.sort((a, b) => s.kluby[a].renoma - s.kluby[b].renoma); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const nm = (x: string) => `${s.kluby[x]?.nazwa}${s.kluby[x]?.rezerwaDla ? "(rez.)" : ""}`;
console.log("start:", s.ligi.slice(4).map((l) => `${l.nazwa}:${l.kluby.length}`).join(" | "));
for (let se = 0; se < SEZ; se++) {
  const porz = s.ligi.map((l) => kolejnosc(l.kluby, se));
  s.ligi.forEach((l, li) => { const rank = new Map(porz[li].map((id, k) => [id, k])); l.wyniki = l.terminarz.map((kol) => kol.map(([dom, gosc]) => (rank.get(dom)! < rank.get(gosc)! ? { dom, gosc, gd: 2, gg: 0 } : { dom, gosc, gd: 0, gg: 2 }))); });
  s.kolejka = Math.max(...s.ligi.map((l) => l.terminarz.length)); s.koniecSezonu = true; s.zwolniony = false;
  const przed = s.ligi.map((l) => tabelaLigi(s, l).map((x) => x.klubId));
  const w0 = s.wiadomosci[0];
  nowySezon(s);
  const k = w0 ? s.wiadomosci.indexOf(w0) : -1; const wi = (k >= 0 ? s.wiadomosci.slice(0, k) : []).map((w) => w.tekst);
  console.log(`\n== sezon ${se + 1}:`, s.ligi.slice(4).map((l) => `${l.kluby.length}`).join("/"));
  for (const i of [s.ligi.length - 2, s.ligi.length - 1]) {
    const po = new Set(s.ligi[i].kluby);
    const od = przed[i].filter((x) => !po.has(x)), pr = [...po].filter((x) => !przed[i].includes(x));
    console.log(`  ${s.ligi[i].nazwa}: ${przed[i].length} → ${po.size}\n    odeszli: ${od.map(nm).join(", ")}\n    przyszli: ${pr.map((x) => `${nm(x)}[${przed[i - 1]?.includes(x) ? "z góry" : przed[i + 1]?.includes(x) ? "z dołu" : "nowy/spoza"}]`).join(", ")}`);
  }
  for (const t of wi) if (/przesunięty|Nowy klub|zgłasza|Reaktywacja|założon|wycofa/i.test(t)) console.log("   •", t.slice(0, 200));
}
