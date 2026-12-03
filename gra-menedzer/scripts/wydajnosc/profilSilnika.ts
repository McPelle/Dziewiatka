// Profil silnika bez przeglądarki: start kariery + okres przygotowawczy + N dni + (opcjonalnie) przejście sezonu.
//   npx tsx scripts/wydajnosc/profilSilnika.ts [--dni 60] [--sezon] [--scenariusz kod] [--profil plik.cpuprofile] [--zakres dni|start|wszystko]
// Czasy poszczególnych etapów; z --profil zapisuje profil CPU (node:inspector) i drukuje ranking funkcji (czas własny / całkowity).
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native/AsyncStorage)
import { performance } from "node:perf_hooks";
import { Session } from "node:inspector";
import fs from "node:fs";
import { startKariery } from "../testy-gry/kariera";
import { zKodu } from "../testy-gry/scenariusze";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon } from "../../src/engine/sezon";
import { zapisZTekstu } from "../../src/ui/zapis";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d?: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const DNI = Number(arg("--dni", "60"));
const kod = arg("--scenariusz", "20261203:slaskie-b-bytom:4:istniejacy:kariera:0")!;
const plikProfilu = arg("--profil");
const ZAKRES = arg("--zakres", "dni"); // co profilować: dni (okres + N dni + zapis), start (nowa kariera), wszystko

const sesja = new Session();
const wyslij = <T>(m: string, p?: object) => new Promise<T>((ok, zle) => sesja.post(m, p ?? {}, (e, r) => (e ? zle(e) : ok(r as T))));

type Wezel = { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] };
function ranking(pr: { nodes: Wezel[]; samples: number[]; timeDeltas: number[] }) {
  const w = new Map(pr.nodes.map((n) => [n.id, n])); const rodzic = new Map<number, number>();
  for (const n of pr.nodes) for (const c of n.children ?? []) rodzic.set(c, n.id);
  const lic = new Map<number, number>();
  pr.samples.forEach((s, i) => lic.set(s, (lic.get(s) ?? 0) + (pr.timeDeltas[i + 1] ?? 0)));
  const kl = (n: Wezel) => `${n.callFrame.functionName || "(anon)"} @${n.callFrame.url.split("/").slice(-2).join("/")}:${n.callFrame.lineNumber + 1}`;
  const self = new Map<string, number>(), total = new Map<string, number>();
  for (const [id, us] of lic) {
    self.set(kl(w.get(id)!), (self.get(kl(w.get(id)!)) ?? 0) + us);
    const bylo = new Set<string>(); let x: number | undefined = id;
    while (x != null) { const k = kl(w.get(x)!); if (!bylo.has(k)) { bylo.add(k); total.set(k, (total.get(k) ?? 0) + us); } x = rodzic.get(x); }
  }
  const top = (m: Map<string, number>, n: number) => [...m].filter(([k]) => !/^\((root|program|idle)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, n);
  console.log("\n—— czas własny (ms) ——"); for (const [k, us] of top(self, 30)) console.log(String(Math.round(us / 1000)).padStart(7), k);
  console.log("\n—— czas całkowity (ms) ——"); for (const [k, us] of top(total, 45)) console.log(String(Math.round(us / 1000)).padStart(7), k);
}

(async () => {
  if (plikProfilu) { sesja.connect(); await wyslij("Profiler.enable"); await wyslij("Profiler.setSamplingInterval", { interval: 200 }); }
  if (plikProfilu && ZAKRES !== "dni") await wyslij("Profiler.start");
  const sc = zKodu(kod);
  // czas CPU procesu (user+sys) — mniej czuły na obciążenie maszyny niż czas zegarowy
  const cpu = (od: NodeJS.CpuUsage) => { const u = process.cpuUsage(od); return (u.user + u.system) / 1000; };
  let t = performance.now(); let c0 = process.cpuUsage();
  const s: StanGry = startKariery(sc);
  const czasy: Record<string, number> = { start_kariery: performance.now() - t, cpu_start: cpu(c0) };
  if (plikProfilu && ZAKRES === "dni") await wyslij("Profiler.start");
  if (plikProfilu && ZAKRES === "start") { const { profile } = await wyslij<{ profile: { nodes: Wezel[]; samples: number[]; timeDeltas: number[] } }>("Profiler.stop"); fs.writeFileSync(plikProfilu, JSON.stringify(profile)); ranking(profile); }
  t = performance.now(); let n = 0; while (s.okres && n < 150) { dalejDzien(s); n++; } czasy[`okres_${n}_dni`] = performance.now() - t;
  const dni: number[] = []; c0 = process.cpuUsage();
  for (let i = 0; i < DNI && !s.koniecSezonu; i++) { const t0 = performance.now(); dalejDzien(s); dni.push(performance.now() - t0); }
  czasy.cpu_dni = cpu(c0);
  czasy.dni_suma = dni.reduce((a, b) => a + b, 0); czasy.dzien_sr = czasy.dni_suma / Math.max(1, dni.length); czasy.dzien_max = Math.max(...dni);
  t = performance.now(); const tekst = JSON.stringify(s); czasy.json = performance.now() - t; czasy.zapis_kb = tekst.length / 1024;
  t = performance.now(); zapisZTekstu(tekst); czasy.wczytanie = performance.now() - t;
  if (process.argv.includes("--sezon")) {
    t = performance.now(); let g = 0; while (!s.koniecSezonu && g++ < 400) dalejDzien(s); czasy.do_konca_sezonu = performance.now() - t;
    t = performance.now(); nowySezon(s); czasy.nowy_sezon = performance.now() - t;
  }
  // odcisk stanu końcowego: ten sam scenariusz przed/po optymalizacji musi dać identyczny stan (czyste przyspieszenie)
  let h = 2166136261; const t2 = JSON.stringify(s); for (let i = 0; i < t2.length; i++) h = Math.imul(h ^ t2.charCodeAt(i), 16777619);
  const odcisk = (h >>> 0).toString(16);
  if (arg("--zrzut")) fs.writeFileSync(arg("--zrzut")!, t2);
  const liczby = { odcisk, zawodnikow: Object.keys(s.zawodnicy).length, klubow: Object.keys(s.kluby).length, lig: s.ligi.length };
  console.log(JSON.stringify({ kod, liczby, czasy: Object.fromEntries(Object.entries(czasy).map(([k, v]) => [k, Math.round(v)])) }));
  if (plikProfilu && ZAKRES !== "start") {
    const { profile } = await wyslij<{ profile: { nodes: Wezel[]; samples: number[]; timeDeltas: number[] } }>("Profiler.stop");
    fs.writeFileSync(plikProfilu, JSON.stringify(profile)); ranking(profile);
  }
  ustawZiarno(0);
})();
