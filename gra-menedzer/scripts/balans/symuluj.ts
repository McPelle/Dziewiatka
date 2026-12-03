// BALANSER ROZGRYWKI — setki karier gracza-bota na prawdziwym silniku (równolegle, w procesach roboczych).
//
//   npx tsx scripts/balans/symuluj.ts                                  # 48 karier × 10 sezonów (pełna siatka styl × szczebel)
//   npx tsx scripts/balans/symuluj.ts --kariery 240 --sezony 10 --json wynik.json
//   npx tsx scripts/balans/symuluj.ts --kariery 36 --sezony 20 --szczeble B --style rozsadny,agresywny,bierny
//   npx tsx scripts/balans/symuluj.ts --z-pliku wynik.json             # sam raport z zapisanego przebiegu
//   npx tsx scripts/balans/symuluj.ts --z-pliku po.json --porownaj przed.json
//   npx tsx scripts/balans/symuluj.ts --sondy                          # szybkie sondy exploitów (bez karier)
import { fork } from "node:child_process";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { hash } from "../testy-gry/srodowisko";
import { wojewodztwa } from "../testy-gry/scenariusze";
import { STYLE, OPIS_STYLU, type Styl } from "./bot";
import { poziomSzczebla, type ScenariuszKariery, type Szczebel, type Trudnosc, type WynikKariery } from "./kariera";
import { raport, metryki, statusy, porownanie } from "./raport";

const argv = process.argv.slice(2);
const opt = (n: string, d?: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
const flaga = (n: string) => argv.includes(`--${n}`);
const KARIERY = Number(opt("kariery", "48"));
const SEZONY = Number(opt("sezony", "10"));
const WATKI = Math.max(1, Number(opt("watki", String(Math.max(1, os.cpus().length)))));
const ZIARNO = Number(opt("ziarno", "1"));
const SZCZEBLE = (opt("szczeble", "B,B,A,O,4L,3L,2L,E")!.split(",") as Szczebel[]);
const STYLE_WYB = (opt("style", STYLE.join(","))!.split(",") as Styl[]).filter((x) => STYLE.includes(x));
const JSON_OUT = opt("json");
const Z_PLIKU = opt("z-pliku");
const POROWNAJ = opt("porownaj");
/** --kalibracja '{"rozwojTreningowy":0.5}' — wariant stałych KALIBRACJA tylko w procesach roboczych (bez edycji pliku). */
const KALIB = opt("kalibracja");
if (KALIB) { JSON.parse(KALIB); process.env.BALANS_KALIBRACJA = KALIB; }
const err = (t: string) => process.stderr.write(t + "\n");

/** Siatka scenariuszy: styl × szczebel × trudność (rotacyjnie), województwo i ścieżka z ziarna. */
export function scenariuszeKarier(ile: number, sezony: number, ziarno: number): ScenariuszKariery[] {
  const W = wojewodztwa(); const TR: Trudnosc[] = ["latwy", "trudny", "sredni"];
  const out: ScenariuszKariery[] = [];
  for (let i = 0; i < ile; i++) {
    const styl = STYLE_WYB[i % STYLE_WYB.length];
    const j = Math.floor(i / STYLE_WYB.length);
    const szczebel = SZCZEBLE[j % SZCZEBLE.length];
    const trudnosc = TR[(i + j + Math.floor(j / SZCZEBLE.length)) % 3];
    const h = hash(`${ziarno}:${i}`);
    // województwo z ziarna; ścieżka, która ma szukany szczebel
    let w = W[h % W.length]; let sc = w.sciezki.find((x) => poziomSzczebla(x.ligi.map((l) => l.nazwa), szczebel) != null);
    for (let k = 1; !sc && k < W.length; k++) { w = W[(h + k) % W.length]; sc = w.sciezki.find((x) => poziomSzczebla(x.ligi.map((l) => l.nazwa), szczebel) != null); }
    const pas = w.sciezki.filter((x) => poziomSzczebla(x.ligi.map((l) => l.nazwa), szczebel) != null);
    sc = pas[(h >>> 8) % pas.length] ?? sc!;
    out.push({ nr: i, ziarno: h, sciezkaId: sc.id, woj: w.woj, szczebel, trudnosc, styl, sezony });
  }
  return out;
}

async function uruchom(sc: ScenariuszKariery[]): Promise<WynikKariery[]> {
  const wyniki: WynikKariery[] = []; let nast = 0; const t0 = Date.now();
  const plik = path.join(__dirname, "pracownik.ts");
  await Promise.all(Array.from({ length: Math.min(WATKI, sc.length) }, () => new Promise<void>((ok) => {
    const p = fork(plik, [], { execArgv: process.execArgv, stdio: ["ignore", "ignore", "inherit", "ipc"] });
    let biezacy: ScenariuszKariery | null = null;
    const dalej = () => { if (nast >= sc.length) { p.send({ koniec: true }); return; } biezacy = sc[nast++]; p.send({ sc: biezacy }); };
    p.on("message", (m: { gotowy?: boolean; wynik?: WynikKariery }) => {
      if (m.wynik) {
        wyniki.push(m.wynik);
        const w = m.wynik; const ost = w.sezony[w.sezony.length - 1];
        err(`  [${wyniki.length}/${sc.length}] #${w.sc.nr} ${w.sc.styl.padEnd(11)} ${w.sc.szczebel.padEnd(2)} ${w.sc.trudnosc.padEnd(6)} ${w.klubStart.slice(0, 26).padEnd(26)} → ${ost ? `${ost.liga.slice(0, 30)} (${ost.miejsce}.)` : "—"} · awanse ${w.sezony.filter((z) => z.wynik === "awans").length}, zwoln. ${w.zwolnienia}${w.blad ? " ⚠ " + w.blad.slice(0, 80) : ""} · ${((Date.now() - t0) / 60000).toFixed(1)} min`);
      }
      dalej();
    });
    p.on("exit", (kod) => {
      if (kod && biezacy && !wyniki.some((w) => w.sc.nr === biezacy!.nr)) wyniki.push({ sc: biezacy, klubStart: "?", poziomStart: 0, sezony: [], zwolnienia: 0, zmianyKlubu: 0, kasaMax: 0, kasaMin: 0, czasMs: 0, blad: `proces roboczy zakończył się kodem ${kod}` });
      ok();
    });
  })));
  return wyniki.sort((a, b) => a.sc.nr - b.sc.nr);
}

async function main() {
  if (flaga("sondy")) { const { sondy } = await import("./sondy"); console.log(sondy()); return; }
  let W: WynikKariery[]; let opis: string;
  if (Z_PLIKU) { W = JSON.parse(fs.readFileSync(Z_PLIKU, "utf8")); opis = `z pliku ${Z_PLIKU}`; }
  else {
    const sc = scenariuszeKarier(KARIERY, SEZONY, ZIARNO);
    err(`Balanser: ${sc.length} karier × ${SEZONY} sezonów, ${WATKI} procesów, ziarno ${ZIARNO}. Style: ${STYLE_WYB.join(", ")}; szczeble: ${SZCZEBLE.join(",")}`);
    W = await uruchom(sc);
    opis = `${KARIERY} karier × ${SEZONY} sezonów, ziarno ${ZIARNO}${KALIB ? `, kalibracja ${KALIB}` : ""}`;
    if (JSON_OUT) { fs.writeFileSync(JSON_OUT, JSON.stringify(W)); err(`Zapisano ${JSON_OUT}`); }
  }
  console.log(raport(W, opis));
  console.log("\n## 7. Referencje realne");
  const m = metryki(W);
  console.log(statusy(m));
  if (POROWNAJ) {
    const P: WynikKariery[] = JSON.parse(fs.readFileSync(POROWNAJ, "utf8"));
    console.log(`\n## 8. Porównanie: przed = ${POROWNAJ}, po = ${Z_PLIKU ?? "ten przebieg"}`);
    console.log(porownanie(metryki(P), m));
  }
  console.log("\nStyle bota:\n" + STYLE.map((s) => `  ${s}: ${OPIS_STYLU[s]}`).join("\n"));
}
main().catch((e) => { err(String(e?.stack ?? e)); process.exit(1); });
