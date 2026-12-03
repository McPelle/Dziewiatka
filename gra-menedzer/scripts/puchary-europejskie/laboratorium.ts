// Laboratorium z ZAŁADOWANYM silnikiem pucharów europejskich (generatorPucharowEuropejskich jest leniwy — w zwykłym
// laboratorium, które biegnie synchronicznie, nigdy się nie ładuje).
//   npx tsx scripts/puchary-europejskie/laboratorium.ts                    — porównanie dryfu: ten sam świat i ziarno, sezon z UEFA i bez
//   npx tsx scripts/puchary-europejskie/laboratorium.ts --sezony 2 --ziarno 7
//   npx tsx scripts/puchary-europejskie/laboratorium.ts --lab --sezony 2 --poziom 1 --ziarno 42   — pełne laboratorium (scripts/laboratorium) z UEFA
// Porównanie mierzy: kasę klubów AI Ekstraklasy, mediany pensji, średni OVR ligi, liczbę klubów i zawodników w świecie
// (kluby-goście UEFA muszą znikać), kasę klubu gracza (premie UEFA) i to, czy sezon UEFA faktycznie działał.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };

async function zaladuj() {
  const most = await import("../../src/engine/generatorPucharowEuropejskich/most");
  const gra = await import("../../src/engine/generatorPucharowEuropejskich/gra");
  await most.zaladujUefa(); await gra.wczytajKadryEuro();
}

interface Pomiar { kasaAI: number; pensjaMed: number; ovr: number; kluby: number; zawodnicy: number; kasaGracza: number; meczeUefa: number; premieEur: number; goscie: number; lista: string[] }
async function przebieg(zUefa: boolean, ziarno: number, sezony: number): Promise<Pomiar> {
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, nowySezon } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { Bot } = await import("../testy-gry/bot");
  ustawZiarno(ziarno);
  const sc = SCIEZKI.find((x) => /wielkopol/i.test(x.nazwa)) ?? SCIEZKI[0];
  const s: StanGry = nowaGra("Laboratorium UEFA", sc);
  const lech = Object.values(s.kluby).find((k) => k.nazwa === "Lech Poznań")!;
  rozpocznijKariere(s, lech.id);
  const bot = new Bot(ziarno);
  const ai0 = s.ligi[0].kluby.filter((id) => id !== lech.id);
  const kasa0 = ai0.reduce((a, id) => a + s.kluby[id].kasa, 0), kasaG0 = s.kluby[lech.id].kasa;
  let premie = 0, mecze = 0;
  for (let sez = 0; sez < sezony; sez++) {
    let dni = 0;
    while (!s.koniecSezonu && dni++ < 520) { bot.dzien(s); bot.bledy.splice(0); try { dalejDzien(s); } catch { s.dzien = Math.min(6, (s.dzien ?? 0) + 1); } }
    if (s.uefa) { premie += (s.uefa.premie[s.uefa.mojKlub ?? ""] ?? []).reduce((a, p) => a + p.eur, 0); mecze += Object.values(s.uefa.mecze).filter((m) => m.gracz).length; }
    bot.koniecSezonu(s); nowySezon(s);
    for (let i = 0; i < 3; i++) { bot.dzien(s); try { dalejDzien(s); } catch { /* */ } }
  }
  void zUefa;
  const ai = ai0.filter((id) => s.kluby[id]);
  const pensje = s.ligi[0].kluby.flatMap((id) => s.kluby[id]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]?.pensja ?? 0).filter((x) => x > 0).sort((a, b) => a - b);
  const ovr = s.ligi[0].kluby.flatMap((id) => s.kluby[id]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]?.umiej ?? 0);
  return {
    kasaAI: Math.round((ai.reduce((a, id) => a + s.kluby[id].kasa, 0) - kasa0) / Math.max(1, ai.length)),
    pensjaMed: pensje[Math.floor(pensje.length / 2)] ?? 0, ovr: Math.round((ovr.reduce((a, x) => a + x, 0) / Math.max(1, ovr.length)) * 100) / 100,
    kluby: Object.keys(s.kluby).length, zawodnicy: Object.keys(s.zawodnicy).length,
    kasaGracza: Math.round(s.kluby[lech.id].kasa - kasaG0), meczeUefa: mecze, premieEur: premie,
    goscie: Object.values(s.kluby).filter((k) => (k as { goscUefa?: number }).goscUefa != null).length,
    lista: Object.values(s.kluby).map((k) => k.nazwa),
  };
}

(async () => {
  if (argv.includes("--lab")) { await zaladuj(); await import("../laboratorium/symuluj"); return; }
  const ziarno = Number(opt("ziarno", "7")), sezony = Number(opt("sezony", "1"));
  const bez = await przebieg(false, ziarno, sezony); // silnik UEFA jeszcze niezaładowany — sezon bez pucharów (jak zwykłe laboratorium)
  await zaladuj();
  const z = await przebieg(true, ziarno, sezony);
  const proc = (a: number, b: number) => (b ? `${(((a - b) / Math.abs(b)) * 100).toFixed(1)}%` : "—");
  const wiersze: [string, number, number, string, boolean][] = [
    ["Δ kasy klubu AI Ekstraklasy (zł, średnio)", bez.kasaAI, z.kasaAI, proc(z.kasaAI, bez.kasaAI), Math.abs(z.kasaAI - bez.kasaAI) <= Math.max(1_500_000, Math.abs(bez.kasaAI) * 0.25)],
    ["Mediana pensji Ekstraklasy (zł)", bez.pensjaMed, z.pensjaMed, proc(z.pensjaMed, bez.pensjaMed), Math.abs(z.pensjaMed - bez.pensjaMed) <= bez.pensjaMed * 0.1],
    ["Średni OVR Ekstraklasy", bez.ovr, z.ovr, proc(z.ovr, bez.ovr), Math.abs(z.ovr - bez.ovr) <= 1.5],
    ["Kluby w świecie (±3%, niższe ligi losowe)", bez.kluby, z.kluby, proc(z.kluby, bez.kluby), Math.abs(z.kluby - bez.kluby) <= bez.kluby * 0.03],
    ["Zawodnicy w świecie", bez.zawodnicy, z.zawodnicy, proc(z.zawodnicy, bez.zawodnicy), Math.abs(z.zawodnicy - bez.zawodnicy) <= bez.zawodnicy * 0.02],
    ["Kluby-goście UEFA po sezonie", bez.goscie, z.goscie, "", z.goscie === 0],
    ["Mecze UEFA klubu gracza", bez.meczeUefa, z.meczeUefa, "", z.meczeUefa > 0],
    ["Premie UEFA gracza (€)", bez.premieEur, z.premieEur, "", z.premieEur > 0],
    ["Δ kasy klubu gracza (zł)", bez.kasaGracza, z.kasaGracza, "", z.kasaGracza > bez.kasaGracza],
  ];
  console.log(`LABORATORIUM UEFA — ziarno ${ziarno}, sezony ${sezony}, Lech Poznań (mistrz 2025/26)\n`);
  console.log("metryka".padEnd(46) + "bez UEFA".padStart(16) + "z UEFA".padStart(16) + "różnica".padStart(10) + "  status");
  for (const [n, a, b, r, ok] of wiersze) console.log(n.padEnd(46) + a.toLocaleString("pl-PL").padStart(16) + b.toLocaleString("pl-PL").padStart(16) + r.padStart(10) + `  ${ok ? "OK" : "DRYF?"}`);
  if (z.kluby !== bez.kluby) { const a = new Set(bez.lista), b = new Set(z.lista); console.log(`\nRóżnica w klubach (świat niższych lig — inny przebieg losu, nie goście UEFA):\n  tylko bez UEFA: ${bez.lista.filter((x) => !b.has(x)).join("; ") || "—"}\n  tylko z UEFA: ${z.lista.filter((x) => !a.has(x)).join("; ") || "—"}`); }
  const zle = wiersze.filter((w) => !w[4]).length;
  console.log(`\n${zle ? "✗" : "✓"} ${wiersze.length - zle}/${wiersze.length} OK`);
  process.exit(zle ? 1 : 0);
})();
