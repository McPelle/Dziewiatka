// Audyt 2026 r6 — diagnostyka alertu fuzzera „gole-zawodników>drużyny”: skąd zawodnik ma w klubie gole, których drużyna nie strzeliła.
// Śledzi dzień po dniu kadrę klubu gracza: (1) zawodnicy, którzy weszli do klubu z niezerowym licznikiem goli/meczów z innego klubu,
// (2) mecze ligowe anulowane/zweryfikowane jako walkower po rozegraniu, (3) bilans: statyKlubowe (src/engine/statyKlubowe.ts) vs tabela.
//   npx tsx scripts/audyt-2026/gole_klubowe.ts <ziarno> <sciezkaId> <poziom> [sezony=1]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon } from "../../src/engine/sezon";
import type { StanGry } from "../../src/engine/types";
import { startKariery } from "../testy-gry/kariera";
import { Bot } from "../testy-gry/bot";
import type { Scenariusz } from "../testy-gry/scenariusze";
import { statyKlubowe } from "../../src/engine/statyKlubowe";

const [zi = "964", sciezkaId = "zachodniopomorskie-b7", poz = "6", sez = "1"] = process.argv.slice(2);
const sc: Scenariusz = { nr: 0, ziarno: Number(zi) >>> 0, woj: "", sciezkaId, poziom: Number(poz), typ: "istniejacy", tryb: "kariera", klubIdx: Number(zi) % 997 };
ustawZiarno(sc.ziarno);
const log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const s: StanGry = startKariery(sc);
const bot = new Bot(sc.ziarno);
const wejscia: string[] = [];
let alarmy = 0;
function bilans(s: StanGry) {
  const l = s.ligi.find((x) => x.kluby.includes(s.mojKlub)); if (!l) return null;
  let druzyna = 0, anul = 0;
  for (const kol of l.wyniki) for (const w of kol) { const moj = w.dom === s.mojKlub ? w.gd : w.gosc === s.mojKlub ? w.gg : null; if (moj == null) continue; if (w.anulowany) { anul++; continue; } druzyna += moj; }
  let ligowe = 0; // gole zawodników klubu w meczach ligowych (zdarzenia wyników) — reszta z.gole to puchary/inne rozgrywki
  for (const kol of l.wyniki) for (const w of kol) if (!w.anulowany && (w.dom === s.mojKlub || w.gosc === s.mojKlub)) for (const e of w.zdarzenia ?? []) if (e.typ === "gol" && e.klubId === s.mojKlub && e.zawodnikId && s.kluby[s.mojKlub].zawodnicy.includes(e.zawodnikId)) ligowe++;
  let surowe = 0, klubowe = 0;
  for (const id of s.kluby[s.mojKlub].zawodnicy) { const z = s.zawodnicy[id]; if (!z) continue; surowe += z.gole; klubowe += statyKlubowe(s, z).gole; }
  return { druzyna, surowe, klubowe, anul, ligowe };
}
for (let i = 0; i < Number(sez); i++) {
  let d = 0;
  while (!s.koniecSezonu && d < 520) {
    bot.dzien(s);
    const przed = new Map(Object.values(s.zawodnicy).map((z) => [z.id, { k: z.klubId, g: z.gole, m: z.mecze }]));
    try { dalejDzien(s); } catch { s.dzien = Math.min(6, (s.dzien ?? 0) + 1); }
    for (const id of s.kluby[s.mojKlub]?.zawodnicy ?? []) {
      const z = s.zawodnicy[id], p = przed.get(id); if (!z || !p) continue;
      if (p.k !== s.mojKlub && (z.gole > 0 || z.mecze > 0)) wejscia.push(`${s.sezon}/${s.kolejka}: ${z.imie} ${z.nazwisko} z ${p.k ? s.kluby[p.k]?.nazwa : "bez klubu"} — przyniósł ${z.mecze} m., ${z.gole} g. (klubowe: ${statyKlubowe(s, z).mecze} m., ${statyKlubowe(s, z).gole} g.)`);
    }
    const b = bilans(s); if (b && b.klubowe > b.druzyna) alarmy++;
    d++;
  }
  const b = bilans(s);
  log(`sezon ${s.sezon}: drużyna ${b?.druzyna}, zawodnicy surowo ${b?.surowe}, klubowo ${b?.klubowe}, w tym w lidze (zdarzenia) ${b?.ligowe}, anulowane mecze ${b?.anul}`);
  if (i + 1 < Number(sez)) nowySezon(s);
}
log(`wejścia z dorobkiem z innego klubu: ${wejscia.length}`); for (const w of wejscia.slice(0, 20)) log("  " + w);
log(`dni z klubowymi golami > drużyny: ${alarmy}`);
