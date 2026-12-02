// Próba silnika na żywo bez przeglądarki: atrapa Web Audio, start meczu, rozgrzewka puli w tle, zdarzenia.
// Mierzy najdłuższy kawałek pracy (czy nie zatnie klatek 3D) i czas do gotowości gwaru/gola.
// Uruchom: npx tsx scripts/dzwiek/silnik.ts
const param = () => ({ value: 0, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
const wezel = (): any => ({ gain: param(), frequency: param(), Q: param(), threshold: param(), ratio: param(), attack: param(), release: param(), type: "", normalize: true, buffer: null, loop: false, connect(x: any) { return x; }, disconnect() {}, start() { grane++; }, stop() {}, onended: null });
let grane = 0, buforySek = 0;
class AtrapaAC {
  currentTime = 0; state = "running"; sampleRate = 48000; destination = wezel();
  constructor() { const t0 = Date.now(); setInterval(() => (this.currentTime = (Date.now() - t0) / 1000), 20).unref(); }
  createGain = wezel; createDynamicsCompressor = wezel; createBiquadFilter = wezel; createConvolver = wezel; createBufferSource = wezel;
  createBuffer(_c: number, n: number, sr: number) { buforySek += n / sr; return { copyToChannel() {} }; }
  resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); }
}
(globalThis as any).window = { AudioContext: AtrapaAC, addEventListener() {}, removeEventListener() {} };
const mem: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => (mem[k] = v) };
// pomiar kawałków pracy: owijamy setTimeout
const ost: number[] = []; const st0 = globalThis.setTimeout;
(globalThis as any).setTimeout = (f: () => void, ms?: number) => st0(() => { const t = performance.now(); f(); ost.push(performance.now() - t); }, ms);

async function main() {
const { dzwiekMeczu } = await import("../../src/ui/dzwiek/dzwiekMeczu");
for (const [nazwa, u] of [["B-klasa", { klucz: "LZS Orzeł", pojemnosc: 300, poziom: 8, widzow: 60, nazwaKlubu: "LZS Orzeł Wólka", pogoda: "wiatr" }], ["Ekstraklasa", { klucz: "Lech", pojemnosc: 42000, poziom: 1, widzow: 38000, nazwaKlubu: "Lech Poznań", miasto: "Poznań", mlyn: true, pogoda: "deszcz" }]] as const) {
  ost.length = 0; grane = 0; buforySek = 0;
  const t0 = performance.now();
  dzwiekMeczu.start(u as any);
  dzwiekMeczu.zdarzenie("gwizdek", { rodzaj: "krotki" }); dzwiekMeczu.zdarzenie("kopniecie", { rodzaj: "strzal" }); dzwiekMeczu.zdarzenie("okrzykTrenera");
  await new Promise((r) => st0(r, 200)); dzwiekMeczu.zdarzenie("gol");
  const kolejka = () => (dzwiekMeczu as any).zadania.length as number;
  while (kolejka() > 0 && performance.now() - t0 < 120000) await new Promise((r) => st0(r, 100));
  const pula = [...((dzwiekMeczu as any).pula as Map<string, unknown[]>).entries()].map(([k, v]) => `${k}×${v.length}`).join(", ");
  const s = [...ost].sort((a, b) => b - a);
  console.log(`${nazwa}: rozgrzewka ${((performance.now() - t0) / 1000).toFixed(1)} s · kawałków ${ost.length}, najdłuższe ${s.slice(0, 3).map((x) => x.toFixed(0)).join("/")} ms, mediana ${s[Math.floor(s.length / 2)]?.toFixed(1)} ms · zagrane źródła ${grane} · bufory ${buforySek.toFixed(0)} s · pula: ${pula}`);
  dzwiekMeczu.stop();
}
process.exit(0);
}
void main();
