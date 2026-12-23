// Tester generatora głosów (Node, ten sam kod co Web Worker gry):
//  • próbki WAV dla ~12 różnych osób (M/K, wiek, role, akcenty, emocje) → katalog wyjściowy,
//  • kontrola: dźwięk niepusty, bez przesterowania (szczyt < −0,9 dBFS, brak obciętych próbek), sensowna długość
//    (sylaby/s w normie mowy), średnia wysokość zgodna z profilem, cisza w pauzach (bez szelestu), przepróbkowanie bez aliasów,
//  • unikalność: 5000 losowych osób — odległość do najbliższego sąsiada (w JND), odsetek par „brzmiących tak samo”,
//    test drużyny (25 zawodników + sztab) i studia meczu (komentator, spiker, trenerzy, dziennikarze),
//  • stałość: ta sama osoba → identyczny profil i identyczne próbki,
//  • czas syntezy zdania (Node, 1 wątek WASM).
// Użycie: npx tsx scripts/glosy/tester.ts [katalog_wav] [--kalibracja] [--bez-wav]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { F0_MODELU, odlegloscGlosow, parametryWypowiedzi, profilGlosu, rozsunGlos, ustawDostepnoscMc, type Emocje, type ModelGlosu, type OpcjeOsoby, type RolaGlosu } from "../../src/ui/glosy/generator";
import { syntezuj, modelZdanie, SR_MODELU, type OrtModul, type OrtSesja } from "../../src/ui/glosy/synteza";
import { analizaF0, doWav, przeprobkuj } from "../../src/ui/glosy/przetwarzanie";
import { fonemyZdania, idsFonemow, zdaniaTekstu } from "../../src/ui/glosy/fonetyka";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "../..");
const MOD = join(REPO, "glosy-modele");
const args = process.argv.slice(2);
const KAT = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--tylko") ?? join(REPO, "../../glosy-probki");
const bledy: string[] = [];
const sprawdz = (w: boolean, opis: string) => { if (!w) bledy.push(opis); console.log(`${w ? "✔" : "✘"} ${opis}`); };

async function zaladuj(): Promise<{ ort: OrtModul & { env: any; InferenceSession: any }; sesje: Record<ModelGlosu, OrtSesja> }> {
  const ort = await import(pathToFileURL(join(MOD, "ort/ort.wasm.bundle.min.mjs")).href);
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = gunzipSync(readFileSync(join(MOD, "ort/ort-wasm-simd-threaded.wasm.gz")));
  const sesje = {} as Record<ModelGlosu, OrtSesja>;
  for (const m of ["darkman", "gosia"] as ModelGlosu[]) sesje[m] = await ort.InferenceSession.create(gunzipSync(readFileSync(join(MOD, `${m}.onnx.gz`))));
  return { ort, sesje };
}

const OSOBY: { plik: string; rola: RolaGlosu; o: OpcjeOsoby; e?: Emocje; tekst: string }[] = [
  { plik: "01_komentator_gol", rola: "komentator", o: { kto: "komentator" }, e: { emocje: 1 }, tekst: "Lewandowski! Strzał! Gol! Jest dwa do jednego w czterdziestej piątej minucie!" },
  { plik: "02_komentator_spokojnie", rola: "komentator", o: { kto: "komentator" }, e: { emocje: 0 }, tekst: "Piłka krąży w środku pola, Legia spokojnie rozgrywa akcję od własnej bramki." },
  { plik: "03_spiker_stadion", rola: "spiker", o: { kto: "spiker-Wisła Kraków" }, e: { emocje: 0.6 }, tekst: "Bramkę dla Wisły Kraków zdobył zawodnik z numerem dziewięć… Angel… Rodado!" },
  { plik: "04_dziennikarka", rola: "dziennikarz", o: { kto: "Anna Wiśniewska", plec: "K", wiek: 31 }, tekst: "Trenerze, czy wynik jest dla pana rozczarowaniem po tak dobrej pierwszej połowie?" },
  { plik: "05_dziennikarz_starszy", rola: "dziennikarz", o: { kto: "Zbigniew Kaczmarek", plec: "M", wiek: 58 }, tekst: "Jak ocenia pan postawę obrony w drugiej połowie spotkania?" },
  { plik: "06_trener_slask", rola: "trener", o: { kto: "Jan Urban", plec: "M", wiek: 63, region: "śląskie" }, e: { intonacja: { ton: -0.05, tempo: -0.05 } }, tekst: "Panowie, spokojnie. Trzymamy się planu, róbmy swoje i wszystko będzie dobrze." },
  { plik: "07_trener_krzyk", rola: "trener", o: { kto: "Marek Papszun", plec: "M", wiek: 51 }, e: { emocje: 0.9 }, tekst: "Co to było?! Tak się nie gra! Chcę widzieć walkę do ostatniej minuty!" },
  { plik: "08_zawodnik_mlody", rola: "zawodnik", o: { kto: "Kacper Kozłowski", plec: "M", wiek: 19 }, tekst: "Cieszę się z gola, ale najważniejsze są trzy punkty dla drużyny." },
  { plik: "09_zawodniczka", rola: "zawodnik", o: { kto: "Ewa Pajor", plec: "K", wiek: 27 }, tekst: "To był bardzo trudny mecz, rywalki grały twardo, ale wytrzymałyśmy." },
  { plik: "10_prezes_podhale", rola: "prezes", o: { kto: "Józef Gąsienica", plec: "M", wiek: 72, region: "Podhale, Nowy Targ" }, tekst: "Panie trenerze, zarząd liczy na awans. Szkoda, że w zeszłym sezonie się nie udało." },
  { plik: "11_kibice_chor", rola: "kibice", o: { kto: "kibice-trybuna" }, e: { emocje: 0.7 }, tekst: "Jazda, jazda, biała gwiazda!" },
  { plik: "12_sztab_lekarka", rola: "sztab", o: { kto: "dr Katarzyna Nowak", plec: "K", wiek: 44, region: "pomorskie" }, tekst: "Uraz mięśnia dwugłowego, przerwa potrwa około trzech tygodni." },
  { plik: "13_kibic_starszy", rola: "kibic", o: { kto: "pan Henryk z sektora C", plec: "M", wiek: 77, region: "podlaskie" }, e: { emocje: 0.3 }, tekst: "Ja tu chodzę od sześćdziesiątego roku, takiego meczu dawno nie widziałem!" },
];

function statystyki(x: Float32Array, sr: number) {
  let pk = 0, s = 0, obc = 0;
  for (const v of x) { const a = Math.abs(v); if (a > pk) pk = a; s += v * v; if (a >= 0.999) obc++; }
  return { szczytDb: 20 * Math.log10(pk || 1e-9), rmsDb: 10 * Math.log10(s / x.length || 1e-12), obciete: obc, sek: x.length / sr };
}
/** Szum w pauzach: odcinki ≥ 100 ms ponad 30 dB ciszej niż mowa, bez 40 ms brzegów; mediana mocy środka (dBFS). */
function szumPauz(x: Float32Array, sr: number): { sr: number; maks: number; n: number } {
  const F = Math.round(sr * 0.02), r: number[] = [];
  for (let o = 0; o + F <= x.length; o += F) { let e = 0; for (let k = 0; k < F; k++) e += x[o + k] ** 2; r.push(e / F); }
  const mx = Math.max(...r); let sm = 0, cm = 0; for (const e of r) if (e > mx * 0.0025) { sm += e; cm++; }
  const mowa = sm / Math.max(1, cm), db = (e: number) => Math.max(-120, 10 * Math.log10(e + 1e-15)), odc: number[] = [];
  for (let j = 0, st = -1; j <= r.length; j++) {
    const c = j < r.length && r[j] < mowa * 1e-3;
    if (c && st < 0) st = j;
    if (!c && st >= 0) { if (j - st >= 5) { const q = r.slice(st + 2, j - 2).sort((a, b) => a - b); odc.push(db(q[q.length >> 1])); } st = -1; }
  }
  return { sr: odc.length ? odc.reduce((a, b) => a + b, 0) / odc.length : -120, maks: odc.length ? Math.max(...odc) : -120, n: odc.length };
}
/** Obrazy/aliasy przepróbkowania: sinus przemiatany 200 Hz–9 kHz (22 050 Hz) → 48 kHz; energia powyżej 11,5 kHz względem całości (dB). */
function aliasyPrzeprobkowania(liniowo: boolean): number {
  const sr = 22050, n = sr * 2, x = new Float32Array(n);
  let ph = 0; for (let i = 0; i < n; i++) { const f = 200 + (8800 * i) / n; ph += (2 * Math.PI * f) / sr; x[i] = 0.5 * Math.sin(ph); }
  let y: Float32Array;
  if (liniowo) { const m = Math.floor(n * 48000 / sr); y = new Float32Array(m); for (let j = 0; j < m; j++) { const t = j * sr / 48000, i = Math.floor(t), fr = t - i; y[j] = x[i] + ((x[i + 1] ?? 0) - x[i]) * fr; } }
  else y = przeprobkuj(x, sr, 48000);
  // DFT po blokach 2048 (okno Hanna): energia > 11.5 kHz / całkowita
  let eW = 0, eC = 0; const N = 2048;
  for (let o = 4096; o + N < y.length - 4096; o += N) for (let k = 1; k < N / 2; k++) {
    let re = 0, im = 0; for (let t = 0; t < N; t += 1) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / N), v = y[o + t] * w, a = (2 * Math.PI * k * t) / N; re += v * Math.cos(a); im -= v * Math.sin(a); }
    const e = re * re + im * im; eC += e; if ((k * 48000) / N > 11500) eW += e;
  }
  return 10 * Math.log10(eW / eC + 1e-20);
}
const sylaby = (t: string) => (zdaniaTekstu(t).join(" ").toLowerCase().match(/[aeiouyąęó]+/g) ?? []).length;

async function main() {
  const t0 = performance.now();
  const { ort, sesje } = await zaladuj();
  console.log(`modele wczytane w ${((performance.now() - t0) / 1000).toFixed(1)} s`);

  if (args.includes("--kalibracja")) {
    // średnia wysokość modeli bazowych (do F0_MODELU) — kilka zdań, domyślne skale
    for (const m of ["darkman", "gosia"] as ModelGlosu[]) {
      const f: number[] = [];
      for (const z of ["Dzień dobry, witam państwa na stadionie.", "Piłka nożna to najpiękniejsza gra na świecie.", "Trener zapowiedział zmiany w składzie na najbliższy mecz ligowy.", "Kibice czekają na pierwszą bramkę."]) {
        const pcm = await modelZdanie(ort, sesje[m], idsFonemow(fonemyZdania(zdaniaTekstu(z)[0])), [0.5, 1, 0.333]);
        f.push(analizaF0(pcm, SR_MODELU).srednieF0);
      }
      console.log(`F0 ${m}: ${f.map((x) => x.toFixed(0)).join(", ")} → średnio ${(Math.exp(f.reduce((a, b) => a + Math.log(b), 0) / f.length)).toFixed(1)} Hz (w kodzie: ${F0_MODELU[m]})`);
    }
  }

  // ——— unikalność i stałość ———
  const role: RolaGlosu[] = ["zawodnik", "trener", "dziennikarz", "prezes", "sztab", "kibic", "sedzia"];
  const N = 5000, prof = Array.from({ length: N }, (_, i) => profilGlosu(role[i % role.length], { kto: `osoba-${i}` }));
  let ponizej1 = 0, sumaNN = 0, minNN = Infinity;
  const nn: number[] = [];
  for (let i = 0; i < N; i++) {
    let m = Infinity; for (let j = 0; j < N; j++) if (j !== i) { const d = odlegloscGlosow(prof[i], prof[j]); if (d < m) m = d; }
    nn.push(m); sumaNN += m; if (m < minNN) minNN = m; if (m < 1) ponizej1++;
  }
  nn.sort((a, b) => a - b);
  let par = 0, parBlisko = 0;
  for (let i = 0; i < 1500; i++) for (let j = i + 1; j < 1500; j++) { par++; if (odlegloscGlosow(prof[i], prof[j]) < 1) parBlisko++; }
  console.log(`\nunikalność (${N} osób): najbliższy sąsiad — min ${minNN.toFixed(2)} JND, mediana ${nn[N >> 1].toFixed(2)}, średnio ${(sumaNN / N).toFixed(2)}; osób z „bliźniakiem” < 1 JND: ${ponizej1} (${(100 * ponizej1 / N).toFixed(2)}%)`);
  console.log(`pary losowe < 1 JND: ${parBlisko} z ${par} (${(100 * parBlisko / par).toFixed(4)}%)`);
  sprawdz(parBlisko / par < 0.0005, "losowe pary osób praktycznie nigdy nie brzmią tak samo (< 0,05% par poniżej 1 JND)");
  // drużyna + sztab i studio meczu: wszystkie pary rozróżnialne
  const druzyna = [...Array.from({ length: 25 }, (_, i) => profilGlosu("zawodnik", { kto: `Zawodnik ${i}`, plec: "M" })), ...["trener", "asystent", "trener bramkarzy", "fizjoterapeuta", "lekarz", "kierownik"].map((k) => profilGlosu(k === "trener" ? "trener" : "sztab", { kto: k + " Kowalski" }))];
  let minD = Infinity; for (let i = 0; i < druzyna.length; i++) for (let j = i + 1; j < druzyna.length; j++) minD = Math.min(minD, odlegloscGlosow(druzyna[i], druzyna[j]));
  console.log(`drużyna (25 + sztab 6): najmniejsza odległość par ${minD.toFixed(2)} JND`);
  sprawdz(minD >= 1, "w drużynie ze sztabem każda para głosów rozróżnialna (≥ 1 JND)");
  // sesja 7 (zasada gracza 23.12: każdy głos unikalny jak twarz): 1000 osób po rozsunięciu w sesji (droga gry: three/glos.ts →
  // rozsunGlos), z drugim modelem męskim i bez niego — żaden zestaw parametrów się nie powtarza i nikt nie ma bliźniaka < 1 JND
  for (const mc of [false, true]) {
    ustawDostepnoscMc(mc);
    const p1k = Array.from({ length: 1000 }, (_, i) => rozsunGlos(profilGlosu(role[i % role.length], { kto: `unik-${mc ? "mc" : "dm"}-${i}` })));
    const zestawy = new Set(p1k.map((p) => [p.model, p.f0.toFixed(3), p.formant.toFixed(4), p.tempo.toFixed(4), p.intonacja.toFixed(3), p.akcent].join("|")));
    let bliz = 0; for (let i = 0; i < p1k.length; i++) { let m = Infinity; for (let j = 0; j < p1k.length; j++) if (j !== i) m = Math.min(m, odlegloscGlosow(p1k[i], p1k[j])); if (m < 1) bliz++; }
    console.log(`1000 osób po rozsunięciu (${mc ? "z modelem mc" : "bez mc"}): powtórzone zestawy ${1000 - zestawy.size}, z bliźniakiem < 1 JND ${bliz}`);
    sprawdz(zestawy.size === 1000 && bliz === 0, `1000 osób (${mc ? "z mc" : "bez mc"}): parametry się nie powtarzają, każda para ≥ 1 JND`);
  }
  ustawDostepnoscMc(null);
  const a1 = profilGlosu("zawodnik", { kto: "Jan Kowalski" }), a2 = profilGlosu("zawodnik", { kto: "Jan Kowalski" });
  sprawdz(JSON.stringify(a1) === JSON.stringify(a2), "ta sama osoba → identyczny profil głosu");
  const b1 = profilGlosu("zawodnik", { kto: "Jan Kowalski", dna: 123 }), b2 = profilGlosu("zawodnik", { kto: "Jan Kowalski", dna: 456 });
  sprawdz(odlegloscGlosow(b1, b2) > 1, "dwóch „Janów Kowalskich” z różnym DNA brzmi inaczej");

  if (args.includes("--bez-wav")) return koniec();
  // ——— próbki ———
  mkdirSync(KAT, { recursive: true });
  const raport: string[] = [];
  const profile = OSOBY.map((x) => profilGlosu(x.rola, x.o));
  let minPar = Infinity; for (let i = 0; i < profile.length; i++) for (let j = i + 1; j < profile.length; j++) if (OSOBY[i].o.kto !== OSOBY[j].o.kto) minPar = Math.min(minPar, odlegloscGlosow(profile[i], profile[j]));
  console.log(`\npróbki: najmniejsza odległość między różnymi osobami ${minPar.toFixed(2)} JND`);
  const czasy: number[] = [];
  const tylko = args.includes("--tylko") ? args[args.indexOf("--tylko") + 1].split(",") : null;
  for (let k = 0; k < OSOBY.length; k++) {
    if (tylko && !tylko.some((t) => OSOBY[k].plik.startsWith(t))) continue;
    const x = OSOBY[k], p = profile[k], w = parametryWypowiedzi(p, x.rola, x.e);
    const czesci: { pcm: Float32Array; od: number }[] = [];
    const ts = performance.now(); let pierwsza = 0, kursor = 0, suche = 0;
    for await (const z of syntezuj(ort, sesje, x.tekst, w)) {
      if (!pierwsza) pierwsza = performance.now() - ts;
      czesci.push({ pcm: z.pcm, od: kursor }); kursor += z.sucha + Math.round(z.pauza * z.sr); suche += z.sucha;
    }
    const dt = performance.now() - ts; czasy.push(dt);
    // jak odtwarzacz gry: następna fraza po suchej części poprzedniej, ogony pogłosu się nakładają
    const dl = Math.max(...czesci.map((c) => c.od + c.pcm.length)), pcm = new Float32Array(dl);
    for (const c of czesci) for (let i = 0; i < c.pcm.length; i++) pcm[c.od + i] += c.pcm[i];
    let m = 0; for (const v of pcm) m = Math.max(m, Math.abs(v)); if (m > 0.891) for (let i = 0; i < pcm.length; i++) pcm[i] *= 0.891 / m;
    writeFileSync(join(KAT, x.plik + ".wav"), doWav(pcm, SR_MODELU));
    const st = statystyki(pcm, SR_MODELU), syl = sylaby(x.tekst), tempoSyl = syl / (suche / SR_MODELU);
    const f0 = analizaF0(pcm, SR_MODELU).srednieF0;
    const opis = `${x.plik}: ${p.plec} ${p.wiek} l., ${p.akcent}, f0 cel ${p.f0.toFixed(0)} Hz → zmierz. ${f0.toFixed(0)} Hz, barwa ×${p.formant.toFixed(3)}, chrypka ${p.chrypka.toFixed(2)}; ${st.sek.toFixed(2)} s, ${tempoSyl.toFixed(1)} syl/s, szczyt ${st.szczytDb.toFixed(1)} dBFS, RMS ${st.rmsDb.toFixed(1)} dBFS; synteza ${dt.toFixed(0)} ms (pierwsze zdanie ${pierwsza.toFixed(0)} ms)`;
    console.log(opis); raport.push(opis);
    sprawdz(st.rmsDb > -40, `${x.plik}: dźwięk niepusty`);
    sprawdz(st.szczytDb < -0.9 && st.obciete === 0, `${x.plik}: bez przesterowania`);
    sprawdz(tempoSyl > (x.rola === "kibice" ? 1.5 : 2.2) && tempoSyl < 9, `${x.plik}: długość sensowna (${tempoSyl.toFixed(1)} sylab/s)`);
    // cisza między słowami ma być ciszą (spiker i chór mają celowe echo stadionu — tam tylko ogon pogłosu)
    const sz = szumPauz(pcm, SR_MODELU), poglosowe = x.rola === "spiker" || x.rola === "kibice";
    console.log(`   pauzy (${sz.n}): średnio ${sz.sr.toFixed(1)} dBFS, najgłośniejsza ${sz.maks.toFixed(1)} dBFS`);
    sprawdz(poglosowe || sz.sr <= -80, `${x.plik}: cisza w pauzach (średnio ${sz.sr.toFixed(0)} dBFS ≤ −80)`);
  }
  // przepróbkowanie do częstotliwości urządzenia (Safari robi to liniowo → aliasy słyszalne jako syk)
  if (!tylko) {
    const aS = aliasyPrzeprobkowania(false), aL = aliasyPrzeprobkowania(true);
    console.log(`przepróbkowanie 22 050 → 48 000 Hz: energia obrazów > 11,5 kHz ${aS.toFixed(1)} dB (liniowe: ${aL.toFixed(1)} dB)`);
    sprawdz(aS < -80, "przepróbkowanie sinc bez aliasów (< −80 dB)");
  }
  // deterministyczność próbek
  const w0 = parametryWypowiedzi(profile[7], OSOBY[7].rola);
  const p1: number[] = [], p2: number[] = [];
  for await (const z of syntezuj(ort, sesje, "Raz, dwa, trzy.", { ...w0, skale: [0, w0.skale[1], 0] })) p1.push(...z.pcm.slice(0, 2000));
  for await (const z of syntezuj(ort, sesje, "Raz, dwa, trzy.", { ...w0, skale: [0, w0.skale[1], 0] })) p2.push(...z.pcm.slice(0, 2000));
  sprawdz(p1.every((v, i) => Math.abs(v - p2[i]) < 1e-6), "ta sama osoba i tekst → identyczny dźwięk (bez szumu modelu)");
  writeFileSync(join(KAT, "raport.txt"), raport.join("\n") + "\n");
  writeFileSync(join(KAT, "spis.json"), JSON.stringify(OSOBY.map((x) => ({ plik: join(KAT, x.plik + ".wav"), tekst: zdaniaTekstu(x.tekst).join(" "), grupa: x.rola }))));
  console.log(`\nśredni czas syntezy wypowiedzi (Node, WASM 1 wątek): ${(czasy.reduce((a, b) => a + b, 0) / czasy.length).toFixed(0)} ms`);
  koniec();
}
function koniec() {
  console.log(bledy.length ? `\nBŁĘDY (${bledy.length}):\n  ${bledy.join("\n  ")}` : "\nWszystko OK.");
  process.exit(bledy.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
