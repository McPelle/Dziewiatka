// Tester dźwięku przestrzennego: (1) w Node — plany (doping rytmiczny z DNA, otoczenie z prawdziwego OSM, gwizdki
// sędziów, scenariusze reakcji, akustyka wg stadionu i pogody), (2) w Chromium (Playwright) — render offline
// (OfflineAudioContext) tego samego grafu Web Audio co w grze: poziomy RMS, brak przesterów (limiter), panorama
// HRTF/stereo/mono, przyciszanie pod głos, limit węzłów, pogłos pustego krytego stadionu vs otwartego boiska, determinizm.
// Uruchom:  npx tsx scripts/dzwiek/tester.przestrzen.ts [--wav katalog] [--bez-przegladarki]
import { build } from "esbuild";
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { profilStadionu } from "../../src/ui/dzwiek/profil";
import { akustykaMeczu } from "../../src/ui/dzwiek/przestrzen/akustyka";
import { opisDopingu, planDopingu } from "../../src/ui/dzwiek/przestrzen/dopingRytm";
import { ukladStadionu, wzgledem, kameraTV } from "../../src/ui/dzwiek/przestrzen/geometria";
import { reakcjaNaAkcje, warstwyTlumu, type RodzajAkcji } from "../../src/ui/dzwiek/przestrzen/reakcje";
import { opisGwizdka, stylGwizdka } from "../../src/ui/dzwiek/przestrzen/sedzia";
import { zrodlaOtoczenia } from "../../src/ui/dzwiek/przestrzen/otoczenie";
import { budzetUrzadzenia } from "../../src/ui/dzwiek/przestrzen/graf";
import type { OpisSceny } from "./przestrzen_strona";

const TU = join(process.cwd(), "scripts/dzwiek"); // uruchamiać z katalogu gra-menedzer
const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const WAV = arg("--wav");
let bledy = 0;
const ok = (warunek: boolean, opis: string) => { console.log(`  ${warunek ? "✔" : "✘"} ${opis}`); if (!warunek) bledy++; };

async function main() {
// ——— 1. plany (Node) ———
console.log("\n=== Warstwy tłumu wg frekwencji ===");
for (const [poj, poz, w] of [[300, 9, 74], [2500, 5, 900], [15000, 2, 6200], [31103, 1, 30000]] as const) {
  const u = ukladStadionu({ klucz: `t${poj}`, pojemnosc: poj, poziom: poz });
  const t = warstwyTlumu(w, u);
  console.log(`  ${String(w).padStart(6)} widzów: ${t.kategoria.padEnd(10)} masa ${t.masa.toFixed(2)}, blisko ${t.blisko.toFixed(2)}, sektory ${u.sektory.map((s) => `${s.id}${s.mlyn ? "(młyn)" : ""}:${Math.round(s.udzial * 100)}%`).join(" ")} — ${t.opis}`);
}

console.log("\n=== Akustyka: stadion × pogoda ===");
const POG = { slonce: { kod: "slonce", wiatrKmh: 8, porywyKmh: 15, opadMm: 0, temp: 18, mgla: 0 }, deszcz: { kod: "deszcz", wiatrKmh: 18, porywyKmh: 35, opadMm: 9, temp: 9, mgla: 0 }, wichura: { kod: "wiatr", wiatrKmh: 48, porywyKmh: 85, opadMm: 0, temp: 6, mgla: 0 }, snieg: { kod: "snieg", wiatrKmh: 12, porywyKmh: 25, opadMm: 4, temp: -3, mgla: 0 } } as const;
const pB = profilStadionu({ klucz: "Orzeł Wieś", pojemnosc: 300, poziom: 9, zadaszenie: "brak" }), pE = profilStadionu({ klucz: "Arena", pojemnosc: 31103, poziom: 1, zadaszenie: "pelne" });
for (const [n, p, w] of [["B-klasa", pB, 74], ["Ekstraklasa", pE, 30000], ["Ekstraklasa pusta", pE, 0]] as const) for (const [pn, pg] of Object.entries(POG)) {
  const a = akustykaMeczu(p, w, pg as any);
  console.log(`  ${n.padEnd(18)} ${pn.padEnd(8)} RT60 ${a.rt60.toFixed(2)} s, mokro ${a.mokro.toFixed(2)}, LP ${String(Math.round(a.lpPoglosu)).padStart(5)} Hz, echo ×${a.echo.toFixed(2)}, c ${a.c.toFixed(0)} m/s — ${a.opis}`);
}
ok(akustykaMeczu(pE, 0, POG.slonce as any).rt60 > akustykaMeczu(pB, 0, POG.slonce as any).rt60 * 2, "pusty kryty stadion ma ponad 2× dłuższy pogłos niż otwarte boisko");
ok(akustykaMeczu(pB, 74, POG.snieg as any).rt60 < akustykaMeczu(pB, 74, POG.slonce as any).rt60, "śnieg skraca pogłos");
ok(akustykaMeczu(pB, 74, POG.wichura as any).echo < 0.7, "wichura rozmywa echo");

console.log("\n=== Rytmiczny doping z DNA klubu (unikalność) ===");
const klucze = ["Legia", "Lech", "Wisła K", "Górnik Z", "Unia T", "Sokół R", "Orzeł T", "LKS Wieś", "Piast", "Stal M", "Motor", "Raków"];
const odciski = new Set<string>();
for (const k of klucze) {
  const pl = planDopingu({ klucz: k, nazwa: k, tempo: 96 + (k.length * 7) % 36, mlyn: 0.6, beben: true, bebny: 2, widzow: 12000, gosci: 800, kluczGosci: `${k}-rywal`, nazwaGosci: "Rywal", nastroj: "wsparcie", glosnosc: 70, relacja: "neutralna" });
  for (const d of pl.sektory) { odciski.add(JSON.stringify([d.beben, d.klaskanie, d.fraza])); if (d.sektor === "mlyn") console.log(`  ${opisDopingu(d)}`); }
}
ok(odciski.size >= klucze.length * 2 - 1, `każdy klub i sektor gra inaczej (${odciski.size} różnych wzorów na ${klucze.length * 2})`);
ok(planDopingu({ klucz: "x", nazwa: "x", tempo: 110, mlyn: 0.6, beben: true, bebny: 1, widzow: 5000, gosci: 0, nastroj: "protest" }).sektory.length === 0, "protest kibiców = brak dopingu");
ok(planDopingu({ klucz: "x", nazwa: "x", tempo: 110, mlyn: 0.6, beben: true, bebny: 1, widzow: 5000, gosci: 300, relacja: "zgoda" }).wspolny, "zgoda = wspólny doping na zmianę");

console.log("\n=== Gwizdek sędziego ze stylu (generatorSedziow) ===");
for (const [n, c] of [["surowy", { surowosc: 0.9, komunikacja: 0.8, odpornosc: 0.8 }], ["puszcza grę", { surowosc: 0.2, przepuszczanie: 0.9, komunikacja: 0.3 }], ["przeciętny", {}]] as const) console.log(`  ${n.padEnd(12)} ${opisGwizdka(stylGwizdka(`sedzia-${n}`, c))}`);
ok(stylGwizdka("a", { surowosc: 0.9 }).dl > stylGwizdka("a", { surowosc: 0.1 }).dl, "surowszy sędzia dmucha dłużej");

console.log("\n=== Scenariusze reakcji ===");
for (const r of ["okazja", "gol", "nieuznany", "faul", "karny", "karnyStrzal", "karnyPudlo", "czerwona", "koniec"] as RodzajAkcji[]) for (const nasi of [true, false]) {
  const sc = reakcjaNaAkcje(r, { nasi, widzow: 9000, gosci: 600, wynik: 1 }, "t");
  console.log(`  ${(r + (nasi ? " (nasi)" : " (rywal)")).padEnd(22)} ${sc.kroki.map((k) => `${k.t.toFixed(1)}s ${k.typ}@${k.skad}`).join(", ")}${sc.cisza ? `  [cisza ${sc.cisza.db} dB ${sc.cisza.sek}s]` : ""}`);
}
const nu = reakcjaNaAkcje("nieuznany", { nasi: true, widzow: 9000, gosci: 600 }, "t").kroki;
ok(nu.some((k) => k.typ === "gol" && k.par.ucin) && nu.some((k) => k.typ === "gwizdy"), "gol nieuznany: radość ucięta, potem gwizdy");
ok(!!reakcjaNaAkcje("karnyStrzal", { nasi: true, widzow: 9000, gosci: 0 }, "t").cisza, "karny: cisza przed strzałem");

console.log("\n=== Otoczenie z OSM (prawdziwe okolice stadionów) ===");
try {
  const { OTOCZENIE_OSM } = await import("../../src/data/otoczenieOsm");
  const { otoczenieKlubu } = await import("../../src/ui/three/otoczenieDane");
  const nazwy = Object.keys(OTOCZENIE_OSM);
  let zKosciolem = 0, zPsem = 0, zAutem = 0, pokaz = 0;
  for (let i = 0; i < nazwy.length; i += Math.max(1, Math.floor(nazwy.length / 60))) {
    const osm = otoczenieKlubu(nazwy[i]); if (!osm) continue;
    const p = profilStadionu({ klucz: nazwy[i], pojemnosc: 500, poziom: 8 });
    const zr = zrodlaOtoczenia(osm, p, { godzina: 17, dzienTygodnia: 6, miesiac: 5, pogoda: POG.slonce as any, widzow: 90, noc: false });
    if (zr.some((z) => z.rodzaj === "dzwon")) zKosciolem++; if (zr.some((z) => z.rodzaj === "pies")) zPsem++; if (zr.some((z) => z.rodzaj === "auto" || z.rodzaj === "traktor")) zAutem++;
    if (pokaz++ < 6) console.log(`  ${nazwy[i]}: ${zr.map((z) => z.opis).join("; ") || "cisza"}`);
  }
  console.log(`  (próbka ${pokaz} klubów: dzwon ${zKosciolem}, psy ${zPsem}, auta ${zAutem})`);
  ok(zPsem > 0 && zAutem > 0, "okolica z OSM daje psy i auta");
} catch (e) { console.log(`  (OSM niedostępne: ${String(e).slice(0, 80)})`); }
const bezOsm = zrodlaOtoczenia(null, profilStadionu({ klucz: "wies", pojemnosc: 200, poziom: 9 }), { godzina: 11.5, dzienTygodnia: 0, miesiac: 5, pogoda: POG.slonce as any, widzow: 50, noc: false });
console.log(`  bez OSM (niedziela 11:30, wieś): ${bezOsm.map((z) => z.opis).join("; ")}`);
const duzy = zrodlaOtoczenia(null, pE, { godzina: 18, dzienTygodnia: 6, miesiac: 5, pogoda: POG.slonce as any, widzow: 30000, noc: false });
ok(!duzy.some((z) => z.rodzaj === "kosiarka" || z.rodzaj === "pies"), "na Ekstraklasie bez psów i kosiarek (tłum zagłusza)");

console.log("\n=== Geometria i budżet ===");
const uE = ukladStadionu({ klucz: "Arena", pojemnosc: 31103, poziom: 1, gosci: 1500 }), kam = kameraTV(uE, [0, 0, 0]);
const lewo = wzgledem([-45, 2, 0], kam), prawo = wzgledem([45, 2, 0], kam);
ok(lewo.pan < -0.3 && prawo.pan > 0.3, `bramka lewa słyszana z lewej (pan ${lewo.pan.toFixed(2)}), prawa z prawej (${prawo.pan.toFixed(2)})`);
ok(!!uE.gosci, "klatka gości w układzie stadionu");
for (const ua of ["Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)", "Mozilla/5.0 (X11; Linux x86_64)"]) { const b = budzetUrzadzenia({ hardwareConcurrency: ua.includes("iPhone") ? 4 : 8, deviceMemory: ua.includes("iPhone") ? 3 : 8, userAgent: ua }); console.log(`  ${b.powod}: ${b.hrtf ? "HRTF" : "equalpower"}, maks. ${b.maxZrodel} źródeł, powietrze ${b.powietrze ? "tak" : "nie"}`); }

// ——— 2. render offline w Chromium ———
if (!process.argv.includes("--bez-przegladarki")) {
  console.log("\n=== Render offline (OfflineAudioContext w Chromium) ===");
  const r = await build({ entryPoints: [join(TU, "przestrzen_strona.ts")], bundle: true, format: "iife", target: "es2020", write: false, platform: "browser", logLevel: "error" });
  const kod = r.outputFiles[0].text;
  const req = createRequire(join(process.env.NODE_PATH ?? "/usr/local/lib/node_modules_global", "x.js"));
  let pw: any; try { pw = req("playwright"); } catch { pw = createRequire(join(process.cwd(), "x.js"))("playwright"); }
  const przegl = await pw.chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const strona = await przegl.newPage();
  const bledyStrony: string[] = []; strona.on("pageerror", (e: Error) => bledyStrony.push(e.message));
  await strona.setContent(`<html><body><script>${kod.replace(/<\/script>/g, "<\\/script>")}</script></body></html>`);
  await strona.waitForFunction(() => (window as any).gotowe === true, null, { timeout: 30000 });
  if (WAV) { mkdirSync(WAV, { recursive: true }); await strona.evaluate(() => { (window as any).__wav = true; }); }
  const graj = async (o: OpisSceny) => {
    const w = await strona.evaluate((x: OpisSceny) => (window as any).scena(x), o);
    console.log(`  ${w.nazwa.padEnd(34)} RMS L ${w.rmsL.toFixed(1)} / P ${w.rmsR.toFixed(1)} dBFS, szczyt ${w.szczyt.toFixed(3)}, przester ${w.przester}, skrót ${w.skrot}/${w.skrotSyntezy}, źródeł maks ${w.stat.maksAktywnych}, kotwic ${w.stat.kotwic}, do kotwicy ${w.stat.doKotwicy} (synteza ${w.msSyntezy} ms, render ${w.msRenderu} ms)`);
    if (w.okna.length) console.log(`      okna: ${w.okna.map((x: any) => `${x.od}–${x.do}s L ${x.L.toFixed(1)} P ${x.R.toFixed(1)}`).join(" | ")}`);
    if (w.doping) console.log(`      doping: ${w.doping}`);
    if (WAV && w.wav) { const pcm = Buffer.from(w.wav, "base64"); const h = Buffer.alloc(44); h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(22050, 24); h.writeUInt32LE(88200, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40); writeFileSync(join(WAV, `${w.nazwa.replace(/[^\p{L}\d]+/gu, "_")}.wav`), Buffer.concat([h, pcm])); }
    return w;
  };
  const bklasa: OpisSceny = {
    nazwa: "B-klasa, 74 widzów, otoczenie", klucz: "LKS Orzeł Wieś", pojemnosc: 300, poziom: 9, widzow: 74, tryb: "hrtf", sek: 12,
    zdarzenia: [{ t: 0.3, typ: "gwizdek", par: { rodzaj: "krotki" }, gdzie: "sedzia" }, { t: 1, typ: "kopniecie", par: { rodzaj: "podanie", sila: 0.6 }, gdzie: "pilka" }, { t: 2.5, typ: "okrzykTrenera", par: { tekst: "wyżej" }, gdzie: "lawka" }, { t: 4, typ: "kopniecie", par: { rodzaj: "strzal", sila: 1 }, gdzie: "pilka" }, { t: 4.3, typ: "odbicie", par: { powierzchnia: "slupek" }, gdzie: "bramka" }],
    akcje: [{ t: 4.5, rodzaj: "slupek", nasi: true }, { t: 8, rodzaj: "faul", nasi: true }],
    otoczenie: [{ t: 2, rodzaj: "pies", poz: [-60, 0.6, 90], sek: 3 }, { t: 5, rodzaj: "auto", poz: [-150, 0.8, -120], do: [150, 0.8, -120], sek: 7 }, { t: 1, rodzaj: "dzwon", poz: [200, 25, 300], sek: 10 }],
    okna: [[0, 12]],
  };
  const ekstra: OpisSceny = { nazwa: "Ekstraklasa, 30 tys., dach, gol", klucz: "Arena", pojemnosc: 31103, poziom: 1, widzow: 30000, gosci: 1500, zadaszenie: "pelne", tryb: "hrtf", sek: 12, doping: true, akcje: [{ t: 2, rodzaj: "gol", nasi: true }, { t: 9, rodzaj: "okazja", nasi: false }], okna: [[0, 1.8], [2.5, 5]] };
  // pierwszy render ładuje bazę HRTF przeglądarki (asynchronicznie) — determinizm sprawdzamy od drugiego
  const a0 = await graj(bklasa), a1 = await graj(bklasa), a2 = await graj(bklasa);
  ok(a0.skrotSyntezy === a1.skrotSyntezy && a1.skrotSyntezy === a2.skrotSyntezy, "determinizm syntezy: te same bufory w każdym renderze");
  // ConvolverNode w Chromium liczy długi ogon pogłosu w wątku tła — nawet w OfflineAudioContext kolejność bloków
  // bywa różna, więc z pogłosem porównujemy poziomy (±0,05 dB), a bez pogłosu — próbka w próbkę.
  const rownePoziomy = (x: any, y: any) => Math.abs(x.rmsL - y.rmsL) < 0.05 && Math.abs(x.rmsR - y.rmsR) < 0.05;
  ok(rownePoziomy(a1, a2), `determinizm renderu z pogłosem (HRTF): poziomy zgodne (${a1.rmsL.toFixed(3)} / ${a2.rmsL.toFixed(3)} dBFS)`);
  const s1 = await graj({ ...bklasa, nazwa: "B-klasa stereo (determinizm)", tryb: "stereo" }), s2 = await graj({ ...bklasa, nazwa: "B-klasa stereo (determinizm)", tryb: "stereo" });
  ok(rownePoziomy(s1, s2), "determinizm renderu z pogłosem (stereo): poziomy zgodne");
  for (const t of ["hrtf", "stereo"] as const) {
    const d1 = await graj({ ...bklasa, nazwa: `B-klasa ${t} bez pogłosu`, tryb: t, bezPoglosu: true }), d2 = await graj({ ...bklasa, nazwa: `B-klasa ${t} bez pogłosu`, tryb: t, bezPoglosu: true });
    ok(d1.skrot === d2.skrot, `determinizm renderu bez pogłosu (${t}): próbka w próbkę`);
  }
  ok(Math.abs(s1.rmsL - a1.rmsL) < 3, `HRTF i stereo w podobnym poziomie (różnica ${(a1.rmsL - s1.rmsL).toFixed(1)} dB)`);
  const e = await graj(ekstra);
  ok(e.rmsL > a1.rmsL + 4, `Ekstraklasa głośniejsza od B-klasy (${(e.rmsL - a1.rmsL).toFixed(1)} dB)`);
  ok(e.okna[1].L > e.okna[0].L + 3, `gol podnosi poziom trybun (+${(e.okna[1].L - e.okna[0].L).toFixed(1)} dB)`);
  for (const w of [a1, e]) { ok(w.przester === 0 && w.szczyt < 0.995, `${w.nazwa}: bez przesterów (szczyt ${w.szczyt.toFixed(3)})`); ok(w.rmsL > -45 && w.rmsL < -6, `${w.nazwa}: RMS w normie (${w.rmsL.toFixed(1)} dBFS)`); }
  const deszcz = await graj({ ...ekstra, nazwa: "Ekstraklasa, deszcz i wiatr", pogoda: { kod: "deszcz", wiatrKmh: 40, porywyKmh: 70, opadMm: 10, temp: 7, mgla: 0 } });
  ok(deszcz.przester === 0, "deszcz + wiatr bez przesterów");
  // panorama: gwizdek po lewej (x = −45) — HRTF i stereo: lewy kanał głośniej; mono: identyczne kanały
  const pan = (tryb: OpisSceny["tryb"]): OpisSceny => ({ nazwa: `panorama ${tryb}`, klucz: "pusty", pojemnosc: 500, poziom: 6, widzow: 0, bezGwaru: true, tryb, sek: 3, kamera: { poz: [0, 8, 50], cel: [0, 0, 0] }, zdarzenia: [{ t: 0.2, typ: "gwizdek", par: { rodzaj: "dlugi" }, gdzie: [-45, 1.7, 0] }], okna: [[0.2, 1.4]] });
  for (const t of ["hrtf", "stereo"] as const) { const w = await graj(pan(t)); ok(w.okna[0].L > w.okna[0].R + 3, `${t}: źródło po lewej słychać z lewej (L−P ${(w.okna[0].L - w.okna[0].R).toFixed(1)} dB)`); }
  const mono = await graj(pan("mono")); ok(mono.roznicaLR < 1e-6, "mono: oba kanały identyczne");
  // ducking pod głos komentatora
  const duck = await graj({ ...ekstra, nazwa: "przyciszanie pod głos", akcje: [], doping: false, sek: 9, przycisz: [3, 6], okna: [[1, 2.8], [3.6, 5.8], [7.5, 9]] });
  // −9 dB na wejściu miksu; głośny tłum Ekstraklasy jest już ściskany przez limiter, więc na wyjściu wychodzi mniej
  ok(duck.okna[1].L < duck.okna[0].L - 4.5, `ducking: trybuny ciszej o ${(duck.okna[0].L - duck.okna[1].L).toFixed(1)} dB pod głos`);
  ok(duck.okna[2].L > duck.okna[1].L + 5, "ducking: powrót po głosie");
  // limiter: przegrzany miks (×6) — bez obcięć cyfrowych
  const gor = await graj({ ...bklasa, nazwa: "limiter (miks ×6)", wzmocnienie: 6, zdarzenia: Array.from({ length: 12 }, (_, i) => ({ t: 0.5 + i * 0.4, typ: "kopniecie" as const, par: { rodzaj: "strzal" as const, sila: 1.5 }, gdzie: "pilka" as const })), akcje: [{ t: 1, rodzaj: "gol", nasi: true }] });
  ok(gor.przester === 0 && gor.szczyt < 0.995, `limiter trzyma szczyt (${gor.szczyt.toFixed(3)})`);
  // limit węzłów na telefonie
  const tel = await graj({ ...bklasa, nazwa: "telefon: limit 8 źródeł", tryb: "stereo", maxZrodel: 8, akcje: [], otoczenie: [], zdarzenia: Array.from({ length: 24 }, (_, i) => ({ t: 0.1 + i * 0.05, typ: "kopniecie" as const, par: { rodzaj: "podanie" as const, sila: 0.7 }, gdzie: [i * 4 - 48, 0.2, 0] as [number, number, number] })) });
  ok(tel.stat.maksAktywnych <= 8 && tel.stat.doKotwicy > 0, `limit węzłów: maks ${tel.stat.maksAktywnych} źródeł, ${tel.stat.doKotwicy} do kotwic`);
  // pogłos: pusty kryty stadion vs otwarte boisko — energia ogona po krótkim gwizdku
  const ogon = async (n: string, poj: number, poz: number, zad: "brak" | "pelne") => graj({ nazwa: `pogłos: ${n}`, klucz: n, pojemnosc: poj, poziom: poz, zadaszenie: zad, widzow: 0, bezGwaru: true, tryb: "stereo", sek: 4, kamera: { poz: [0, 10, 45], cel: [0, 0, 0] }, zdarzenia: [{ t: 0.2, typ: "gwizdek", par: { rodzaj: "krotki" }, gdzie: [0, 1.7, 0] }], okna: [[0.2, 0.5], [0.9, 2.2]] });
  const kryty = await ogon("kryty 30 tys.", 31103, 1, "pelne"), otwarty = await ogon("boisko wiejskie", 250, 9, "brak");
  const dK = kryty.okna[0].L - kryty.okna[1].L, dO = otwarty.okna[0].L - otwarty.okna[1].L;
  ok(dK < dO - 6, `ogon pogłosu: kryty spada o ${dK.toFixed(1)} dB, otwarte boisko o ${dO.toFixed(1)} dB`);
  ok(bledyStrony.length === 0, `brak błędów strony${bledyStrony.length ? ": " + bledyStrony.slice(0, 2).join(" | ") : ""}`);
  await przegl.close();
}
console.log(`\n${bledy ? `BŁĘDY: ${bledy}` : "WSZYSTKO OK"}`);
process.exit(bledy ? 1 : 0);
}
void main();
