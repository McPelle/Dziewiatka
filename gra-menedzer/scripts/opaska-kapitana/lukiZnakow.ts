// 2.2.0: LUKI ZNAKÓW — każda liga ZPN gry (wszystkie województwa, IV liga → klasa C): który znak dostaje rękaw i opaska kapitana.
// Kolejność: logo ligi → znak podokręgu → wojewódzki ZPN → PZPN (naszywkiObraz.obrazEmblematu); brak znaku = wpis w docs/LUKI_ZNAKOW_LIG.md.
//   npx tsx scripts/opaska-kapitana/lukiZnakow.ts [--zapisz]     (kod 1 = liga bez żadnego prawdziwego znaku albo nieaktualny spis luk)
import "../testy-gry/srodowisko"; // MUSI być pierwsze
import "../naszywki-meczu/atrapaRN";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { cpus } from "node:os"; import { fileURLToPath } from "node:url";
console.warn = () => {};
(async () => {
  const { SCIEZKI } = await import("../../src/data/sciezki"); const { nowaGra } = await import("../../src/engine/swiat");
  const { strojMeczu } = await import("../../src/ui/naszywkiObraz"); const { wojLigi } = await import("../../src/engine/regiony");
  const lig = new Map<string, { woj: string; poziom: number; znak: string }>(); const widz = new Set<string>();
  const plik = (u?: string) => (!u ? "—" : u.startsWith("data:") ? "PZPN" : (/([\w-]+)\.png/.exec(u)?.[1] ?? u.slice(-40)));
  // światy województw liczone równolegle (--czesc i/n — proces potomny wypisuje swoje ligi jako JSON)
  const ic = process.argv.indexOf("--czesc"), czesc = ic >= 0 ? process.argv[ic + 1].split("/").map(Number) : null;
  if (!czesc) { const n = Math.max(1, Math.min(4, cpus().length));
    const cz = await Promise.all(Array.from({ length: n }, (_, i) => new Promise<[string, { woj: string; poziom: number; znak: string }][]>((dobrze, zle) => { let o = ""; const c = spawn("npx", ["tsx", fileURLToPath(import.meta.url), "--czesc", `${i}/${n}`], { stdio: ["ignore", "pipe", "inherit"] });
      c.stdout.on("data", (d) => (o += d)); c.on("exit", (k) => (k ? zle(new Error(`część ${i}: kod ${k}`)) : dobrze(JSON.parse(o.slice(o.indexOf("@@") + 2))))); })));
    for (const l of cz) for (const [k, v] of l) if (!lig.has(k)) lig.set(k, v); }
  else {
  for (const sc of SCIEZKI) { // po jednej ścieżce na podokręg / województwo (id bez końcówki klasy)
    const kl = sc.id.split("-").slice(0, 3).join("-"); if (widz.has(kl)) continue; widz.add(kl); if (czesc && (widz.size - 1) % czesc[1] !== czesc[0]) continue;
    let s; try { s = nowaGra("Tester", sc); } catch { continue; }
    for (const l of s.ligi) { if (l.poziom < 5 || lig.has(l.nazwa) || !l.kluby.length) continue; const id = l.kluby[0];
      try { const st = strojMeczu(s as never, null as never, id); const k = s.kluby[id] as { woj?: string; przynaleznosc?: { woj?: string } };
        lig.set(l.nazwa, { woj: k.przynaleznosc?.woj ?? k.woj ?? wojLigi(l.nazwa)?.[0] ?? "?", poziom: l.poziom, znak: plik(st.projekt.prawy[0]?.uri) }); } catch { /* liga bez danych */ } }
  }
  process.stdout.write("@@" + JSON.stringify([...lig]), () => process.exit(0)); return; }
  const rodzaj = (z: string) => (z === "—" ? "BRAK" : z === "PZPN" ? "PZPN" : /^zpn_|^puchar_/.test(z) ? "ZPN" : /_pod_/.test(z) ? "podokręg" : "liga");
  const w = [...lig].map(([n, x]) => ({ n, ...x, r: rodzaj(x.znak) })).sort((a, b) => a.woj.localeCompare(b.woj, "pl") || a.poziom - b.poziom || a.n.localeCompare(b.n, "pl"));
  const ile = (r: string) => w.filter((x) => x.r === r).length;
  const t = ["# Luki znaków lig na rękawie i opasce kapitana", "", "Plik tworzy `npx tsx scripts/opaska-kapitana/lukiZnakow.ts --zapisz`. Kolejność: logo ligi → podokręg → wojewódzki ZPN → PZPN.",
    "Lista: ligi, dla których gra nie ma własnego logo ani znaku podokręgu — używa znaku z ostatniej kolumny. Niczego nie dorysowujemy.", "", `Lig: ${w.length} — logo ligi ${ile("liga")}, podokręg ${ile("podokręg")}, ZPN ${ile("ZPN")}, PZPN ${ile("PZPN")}, bez znaku ${ile("BRAK")}.`, "",
    "| Województwo | Poziom | Liga | Użyty znak |", "| --- | --- | --- | --- |", ...w.filter((x) => x.r !== "liga" && x.r !== "podokręg").map((x) => `| ${x.woj} | ${x.poziom} | ${x.n} | ${x.znak} |`), ""].join("\n");
  const P = new URL("../../docs/LUKI_ZNAKOW_LIG.md", import.meta.url);
  if (process.argv.includes("--zapisz")) writeFileSync(P, t);
  const akt = existsSync(P) && readFileSync(P, "utf8") === t;
  console.log(t.split("\n")[5]); console.log(`${ile("BRAK") ? "✗" : "✓"} każda liga ma prawdziwy znak`); console.log(`${akt ? "✓" : "✗"} spis luk aktualny (docs/LUKI_ZNAKOW_LIG.md)`);
  process.exit(ile("BRAK") || !akt ? 1 : 0);
})();
