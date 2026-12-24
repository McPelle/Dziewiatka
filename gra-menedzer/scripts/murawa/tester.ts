// Tester murawy (src/engine/murawa). Dwa tryby:
//  • model (domyślnie, szybki): rok dzień po dniu na czystym modelu z prawdziwą pogodą z generatora pogody, dla Ekstraklasy
//    (podgrzewana), III ligi i klasy B (+ warianty: Ekstraklasa bez podgrzewania, III liga z podgrzewaniem); mecze co 2 tygodnie
//    wg kalendarza szczebla; decyzja sędziego jak w generatorze pogody (stan boiska z profilu murawy klubu). Wynik: wykres
//    jakości/wysokości (ASCII + SVG), koszty roczne vs widełki, odwołania zimą w 12 latach pogody, kontrole wymogów.
//  • kariera: prawdziwa kariera na silniku gry (nowaGra → dalejDzien przez sezon) dla Ekstraklasy, III ligi i klasy B —
//    hak dnia, synchronizacja z polem klubu, oceny, wiadomości, zapis/migracja.
// Uruchom: npx tsx scripts/murawa/tester.ts [model|kariera|wszystko] [--lata 12] [--svg KATALOG]
import "../testy-gry/srodowisko";
import fs from "node:fs";
import path from "node:path";
import { lokalizacja } from "../../src/engine/generatorPogody/klimat";
import { okno, nrDaty, dataNr } from "../../src/engine/generatorPogody/przebieg";
import { profilBoiska, stanBoiska } from "../../src/engine/generatorPogody/boisko";
import { hashTekstu } from "../../src/engine/generatorPogody/szum";
import { krokDnia, jakoscMurawy, zuzyj, sredniaMapy, bramkoweMapy } from "../../src/engine/murawa/model";
import { nowyStanMurawy } from "../../src/engine/murawa/stan";
import { ocenaPoMeczu, kryteriaMurawy, wOkresiePodgrzewania } from "../../src/engine/murawa/licencja";
import { korektaProfiluMurawy, korektaStanuMurawy } from "../../src/engine/murawa/boiskoHak";
import { BUDZET_SZCZEBLA, wymogiSzczebla } from "../../src/engine/murawa/dane";
import type { Klub } from "../../src/engine/types";
import type { StanMurawy } from "../../src/engine/murawa/typy";

console.warn = () => {};
const argv = process.argv.slice(2);
const TRYB = argv.find((a) => !a.startsWith("--") && !/^\d+$/.test(a) && argv[argv.indexOf(a) - 1] !== "--svg") ?? "model";
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const LATA = Number(arg("lata", "12"));
const SVG_DOM = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/murawa";
const SVG = ((x?: string) => (x && !x.startsWith("--") ? x : SVG_DOM))(arg("svg", SVG_DOM));
const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;
let bledy = 0;
const sprawdz = (ok: boolean, t: string) => { console.log(`${ok ? "  ✔" : "  ✘"} ${t}`); if (!ok) bledy++; };

interface Profil { nazwa: string; poziom: number; miasto: string; woj: string; pojemnosc: number; murawa: Klub["murawa"]; podgrzewanie?: boolean; mecze: [number, number, number, number][] }
// [miesiąc startu, dzień, miesiąc końca, dzień] rund (rok sezonu / rok+1) — kalendarze szczebli
const PROFILE: Profil[] = [
  { nazwa: "Ekstraklasa (podgrzewana)", poziom: 1, miasto: "Warszawa", woj: "mazowieckie", pojemnosc: 31000, murawa: "podgrzewana", mecze: [[6, 19, 11, 14], [0, 31, 4, 23]] },
  { nazwa: "Ekstraklasa BEZ podgrzewania", poziom: 1, miasto: "Białystok", woj: "podlaskie", pojemnosc: 22000, murawa: "naturalna", podgrzewanie: false, mecze: [[6, 19, 11, 14], [0, 31, 4, 23]] },
  { nazwa: "III liga (naturalna)", poziom: 4, miasto: "Łomża", woj: "podlaskie", pojemnosc: 3000, murawa: "naturalna", mecze: [[7, 1, 10, 22], [2, 7, 5, 13]] },
  { nazwa: "III liga z podgrzewaniem", poziom: 4, miasto: "Łomża", woj: "podlaskie", pojemnosc: 3000, murawa: "podgrzewana", mecze: [[7, 1, 10, 22], [2, 7, 5, 13]] },
  { nazwa: "Klasa B (wiejskie boisko)", poziom: 8, miasto: "Kolno", woj: "podlaskie", pojemnosc: 150, murawa: "naturalna", mecze: [[7, 15, 10, 8], [2, 28, 5, 13]] },
];

function klub(p: Profil): Klub {
  return { id: `test-${p.poziom}-${p.miasto}`, nazwa: `Test ${p.miasto}`, miasto: p.miasto, woj: p.woj, poziom: p.poziom, pojemnosc: p.pojemnosc, murawa: p.murawa, obiekty: { gastronomia: 0, parking: 0, sklep: 0 }, renoma: 0.5, kasa: 1e9 } as unknown as Klub;
}
/** Dni meczów u siebie (co 14 dni w sobotę) w sezonie `rok`. */
function terminy(p: Profil, rok: number): number[] {
  const out: number[] = [];
  p.mecze.forEach(([m0, d0, m1, d1], i) => {
    const r = i === 0 ? rok : rok + 1;
    let d = new Date(Date.UTC(r, m0, d0)); const koniec = new Date(Date.UTC(r, m1, d1));
    while (d.getUTCDay() !== 6) d = new Date(d.getTime() + 86400000);
    for (; d <= koniec; d = new Date(d.getTime() + 14 * 86400000)) out.push(Math.round(d.getTime() / 86400000));
  });
  return out;
}

interface WynikRoku { st: StanMurawy; koszt: number; grz: number; pozycje: Record<string, number>; odwolane: number; zima: number; mecze: number; oceny: number[]; seria: { nr: number; j: number; h: number }[] }
function rok(p: Profil, rokSez: number, ziarno: number): WynikRoku {
  const k = klub(p);
  const od = nrDaty(new Date(rokSez, 6, 1)), doNr = nrDaty(new Date(rokSez + 1, 5, 30));
  const st = nowyStanMurawy(k, od, rokSez, { dl: p.poziom <= 2 ? 105 : p.poziom <= 4 ? 102 : 96, sz: p.poziom <= 2 ? 68 : p.poziom <= 4 ? 65 : 58 });
  if (p.podgrzewanie === false) st.podgrzewanie.jest = false;
  if (p.murawa === "podgrzewana") st.podgrzewanie.jest = true;
  const lok = lokalizacja(p.miasto, p.woj);
  const dni = okno(lok, ziarno, od, doNr);
  const mecze = new Set(terminy(p, rokSez));
  const kx = { poziom: p.poziom, pojemnosc: p.pojemnosc, zadaszenie: 0, cien: p.pojemnosc > 20000 ? 0.2 : 0.02, mecz: 0, trening: 0, ziarno };
  const w: WynikRoku = { st, koszt: 0, grz: 0, pozycje: {}, odwolane: 0, zima: 0, mecze: 0, oceny: [], seria: [] };
  const lista = [...mecze].sort((a, b) => a - b);
  for (const d of dni) {
    const nast = lista.find((x) => x >= d.nr); const za = nast != null ? nast - d.nr : 99;
    const dow = (dataNr(d.nr).getDay() + 6) % 7;
    const tr = p.poziom >= 4 && [1, 3].includes(dow) && za !== 0 ? 1 : 0;
    const r = krokDnia(st, d, kx, za);
    if (tr) zuzyj(st, tr * (p.poziom >= 7 ? 0.6 : 1), "trening", d, ziarno);
    w.koszt += r.koszt; w.grz += r.podgrzewanie; for (const [a, b] of Object.entries(r.pozycje)) w.pozycje[a] = (w.pozycje[a] ?? 0) + b;
    if (mecze.has(d.nr)) {
      // decyzja sędziego jak w generatorze pogody: grywalność stanu boiska z profilu murawy klubu (z korektą stanu klubu)
      const naw = st.nawierzchnia === "sztuczna" ? "sztuczna" : st.podgrzewanie.jest ? "podgrzewana" : "naturalna";
      let prof = profilBoiska(k.id, p.poziom, naw); prof = { ...prof, ...korektaProfiluMurawy(st, prof) };
      const b = korektaStanuMurawy(st, p.poziom, stanBoiska(prof, d, p.poziom));
      const prog = 0.36 + (p.poziom <= 3 ? 0.04 : 0);
      const m = dataNr(d.nr).getMonth(); const zimowy = m >= 10 || m <= 2;
      if (zimowy) w.zima++;
      w.mecze++;
      if (b.grywalnosc < prog) { w.odwolane++; continue; }
      zuzyj(st, 1, "mecz", d, ziarno + d.nr);
      w.oceny.push(ocenaPoMeczu(st, p.poziom, d.nr, ziarno).ocena);
    }
    if (d.nr % 7 === 0) w.seria.push({ nr: d.nr, j: jakoscMurawy(st, p.poziom), h: st.wysokosc });
    void wOkresiePodgrzewania;
  }
  return w;
}

function ascii(seria: { nr: number; j: number; h: number }[]) {
  const W = Math.min(53, seria.length), krok = seria.length / W;
  const pkt = Array.from({ length: W }, (_, i) => seria[Math.floor(i * krok)]);
  for (let y = 100; y >= 0; y -= 20) console.log(`   ${String(y).padStart(3)} │${pkt.map((p) => (p.j >= y && p.j < y + 20 ? "●" : p.j >= y + 20 ? " " : " ")).join("")}`);
  console.log(`       └${"─".repeat(W)}`);
  console.log(`        ${pkt.map((p) => { const d = dataNr(p.nr); return d.getDate() <= 7 ? "JFMAMJJASOND"[d.getMonth()] : " "; }).join("")}`);
}
function svg(nazwa: string, serie: { tytul: string; dane: { nr: number; j: number; h: number }[]; kolor: string }[]) {
  const W = 720, H = 300, L = 40, B = 30;
  const n = Math.max(...serie.map((s) => s.dane.length));
  const x = (i: number) => L + (i / Math.max(1, n - 1)) * (W - L - 10), y = (v: number) => H - B - (v / 100) * (H - B - 20);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H + 40}" font-family="sans-serif" font-size="11"><rect width="100%" height="100%" fill="#0f1a2e"/>`;
  for (let v = 0; v <= 100; v += 20) s += `<line x1="${L}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" stroke="#24344f"/><text x="6" y="${y(v) + 4}" fill="#9db0c6">${v}</text>`;
  serie[0].dane.forEach((p, i) => { const d = dataNr(p.nr); if (d.getDate() <= 7) s += `<text x="${x(i)}" y="${H - 10}" fill="#9db0c6">${["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"][d.getMonth()]}</text>`; });
  serie.forEach((se, k) => { s += `<polyline fill="none" stroke="${se.kolor}" stroke-width="2" points="${se.dane.map((p, i) => `${x(i)},${y(p.j)}`).join(" ")}"/><text x="${L + 6}" y="${H + 14 + k * 0}" dx="${k * 180}" fill="${se.kolor}">■ ${se.tytul}</text>`; });
  s += `<text x="${L}" y="14" fill="#e8eef6" font-size="13">${nazwa} — jakość murawy (0–100) w ciągu sezonu</text></svg>`;
  fs.mkdirSync(SVG, { recursive: true }); fs.writeFileSync(path.join(SVG, `${nazwa.replace(/[^a-z0-9]+/gi, "_")}.svg`), s);
}

function trybModel() {
  console.log(`\n═══ MODEL: rok murawy, ${LATA} lat pogody (generator pogody), 5 profili ═══`);
  const pierwsze: { tytul: string; dane: { nr: number; j: number; h: number }[]; kolor: string }[] = [];
  const kolory = ["#1ee68f", "#ff6a6a", "#ffce47", "#5aa9ff", "#c58bff"];
  PROFILE.forEach((p, pi) => {
    let odw = 0, zima = 0, mecze = 0, koszt = 0, grz = 0; const oceny: number[] = []; let w0: WynikRoku | null = null;
    for (let l = 0; l < LATA; l++) { const w = rok(p, 2026 + l, hashTekstu(`pogoda|tester${l}`)); if (!w0) w0 = w; odw += w.odwolane; zima += w.zima; mecze += w.mecze; koszt += w.koszt; grz += w.grz; oceny.push(...w.oceny); }
    const sr = oceny.reduce((a, b) => a + b, 0) / Math.max(1, oceny.length);
    console.log(`\n── ${p.nazwa} — ${p.miasto} ──`);
    console.log(`   mecze u siebie: ${mecze} (${zima} w XI–III) · odwołane: ${odw} (${(odw / LATA).toFixed(1)}/sezon) · średnia ocen ${sr.toFixed(2)} (1–6)`);
    console.log(`   koszty roczne (materiały, woda, energia; bez pensji): ${zl(koszt / LATA)} — w tym podgrzewanie ${zl(grz / LATA)}`);
    const st = w0!.st;
    console.log(`   koniec 1. sezonu: jakość ${jakoscMurawy(st, p.poziom)}, pokrycie ${Math.round(sredniaMapy(st.mapa) * 100)}%, pola bramkowe ${Math.round(bramkoweMapy(st.mapa) * 100)}%, wysokość ${Math.round(st.wysokosc)} mm, kretowiska ${st.kretowiska}, choroba: ${st.choroba?.rodzaj ?? "—"}`);
    console.log(`   pozycje 1. sezonu: ${Object.entries(w0!.pozycje).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([a, b]) => `${a} ${zl(b)}`).join(", ")}`);
    ascii(w0!.seria);
    pierwsze.push({ tytul: p.nazwa, dane: w0!.seria, kolor: kolory[pi] });
    // kontrole
    const [bMin, bMax] = BUDZET_SZCZEBLA[p.poziom - 1];
    const bezGrz = (koszt - grz) / LATA;
    if (p.poziom === 1 && p.murawa === "podgrzewana") {
      sprawdz(grz / LATA >= 120_000 && grz / LATA <= 700_000, `Ekstraklasa: podgrzewanie ${zl(grz / LATA)}/sezon w widełkach 120 tys. – 700 tys. zł`);
      sprawdz(odw / LATA <= 0.35, `Ekstraklasa z podgrzewaniem: prawie bez odwołań (${(odw / LATA).toFixed(2)}/sezon)`);
      sprawdz(sr >= 4.6 && sr <= 5.8, `Ekstraklasa: średnia ocen ${sr.toFixed(2)} jak w raportach PZPN (ok. 4,6–5,7)`);
    }
    if (p.podgrzewanie === false) sprawdz(odw >= 1 && odw / LATA <= 3, `Ekstraklasa bez podgrzewania: zimą odwołania (${(odw / LATA).toFixed(2)}/sezon, realnie 0,2–3)`);
    if (p.poziom === 4 && p.murawa === "naturalna") { sprawdz(odw / LATA <= 2.5, `III liga bez podgrzewania: odwołania w realistycznej skali (${(odw / LATA).toFixed(2)}/sezon)`); sprawdz(bezGrz >= bMin * 0.3 && bezGrz <= bMax * 1.3, `III liga: pielęgnacja ${zl(bezGrz)}/rok w widełkach budżetu szczebla ${zl(bMin)}–${zl(bMax)} (±)`); }
    if (p.poziom === 8) { sprawdz(bezGrz <= bMax * 1.5, `Klasa B: pielęgnacja ${zl(bezGrz)}/rok (≤ ${zl(bMax * 1.5)})`); sprawdz(sr <= 4.6, `Klasa B: przeciętne oceny (${sr.toFixed(2)})`); }
    if (p.poziom === 1 && p.murawa === "podgrzewana") sprawdz(bezGrz >= bMin * 0.25 && bezGrz <= bMax * 1.2, `Ekstraklasa: pielęgnacja bez pensji ${zl(bezGrz)}/rok (widełki budżetu z pensjami ${zl(bMin)}–${zl(bMax)})`);
  });
  svg("Murawa sezon", pierwsze);
  console.log(`\n   wykres SVG: ${path.join(SVG, "Murawa_sezon.svg")}`);
  // wymogi licencyjne
  console.log(`\n── Wymogi szczebli ──`);
  for (const p of [1, 2, 3, 4, 5, 8]) { const w = wymogiSzczebla(p); console.log(`   poziom ${p}: podgrzewanie ${w.podgrzewanie}${w.okresPodgrzewania ? ` (${w.okresPodgrzewania.join("–")})` : ""}; wymiary ${w.wymiary}`); }
  sprawdz(wymogiSzczebla(4).podgrzewanie === "brak" && wymogiSzczebla(8).podgrzewanie === "brak" && wymogiSzczebla(3).podgrzewanie === "C", "brak wymogu podgrzewania w III lidze i niżej, II liga — zalecenie");
  const st = nowyStanMurawy(klub(PROFILE[2]), nrDaty(new Date(2026, 9, 1)), 2026, { dl: 102, sz: 65 });
  sprawdz(!st.podgrzewanie.jest, "III liga startuje bez podgrzewania");
  const kr = kryteriaMurawy(nowyStanMurawy({ ...klub(PROFILE[1]) }, nrDaty(new Date(2026, 10, 20)), 2026, { dl: 105, sz: 68 }), 1, nrDaty(new Date(2026, 10, 20)));
  sprawdz(kr.some((x) => x.nazwa === "Podgrzewana murawa" && !x.ok), "Ekstraklasa bez instalacji — kryterium A niespełnione");
}

async function trybKariera() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { ustawZiarno } = await import("../testy-gry/srodowisko");
  const { raportMurawy } = await import("../../src/engine/murawa/gra");
  const { migrujMurawe } = await import("../../src/engine/murawa/gra");
  const cisza = <T>(f: () => T): T => { const l = console.log; console.log = () => {}; try { return f(); } finally { console.log = l; } };
  console.log(`\n═══ KARIERA: sezon na silniku gry ═══`);
  for (const poz of [1, 4, 8]) {
    ustawZiarno(70 + poz);
    const s = cisza(() => nowaGra("Tester"));
    const lg = s.ligi.find((l) => l.poziom === poz) ?? s.ligi[poz - 1];
    cisza(() => rozpocznijKariere(s, lg.kluby[3]));
    const t0 = Date.now(); const sez = s.sezon; let dni = 0;
    for (let g = 0; g < 420 && s.sezon === sez && !s.koniecSezonu; g++) { cisza(() => dalejDzien(s)); dni++; }
    const k = s.kluby[s.mojKlub]; const st = s.murawa!;
    const r = raportMurawy(s);
    const wiad = s.wiadomosci.filter((w) => /^(⚖️|🇪🇺|🌡|🌱|🍂|🎤|🎯|🏗|💬|💼|📋|📝|🚜|🧑‍🌾|🧻)/u.test(w.tekst) && /muraw|płyt|boisk|greenkeeper|podgrzew|trawa|darń|darni|herb|kosiar|koncert|festyn/i.test(w.tekst) && !/Odprawa|Kierownik drużyny|obserwator|Typer|Raport z treningu/i.test(w.tekst));
    console.log(`\n── ${lg.nazwa}: ${k.nazwa} (${k.miasto}) — ${dni} dni, ${((Date.now() - t0) / 1000).toFixed(0)} s ──`);
    console.log(`   nawierzchnia ${st.nawierzchnia}${st.podgrzewanie.jest ? " + podgrzewanie" : ""}, k.murawa=${k.murawa}, jakość ${r.jakosc} (${r.slowo}), średnia ocen ${r.ocenaSr ?? "—"}, mecze ${st.sezonStat.mecze}, odwołane ${st.sezonStat.odwolane}`);
    console.log(`   wydatki: pielęgnacja ${zl(st.budzet.wydano)} / budżet ${zl(st.budzet.limit)}, podgrzewanie ${zl(st.budzet.podgrzewanie)}, kary ${zl(st.budzet.kary)}`);
    console.log(`   wiadomości o murawie (${wiad.length}):`); for (const w of wiad.slice(0, 8)) console.log(`     · ${w.tekst.slice(0, 200)}`);
    sprawdz(st.sezonStat.mecze >= 5, `${lg.nazwa}: oceny po meczach u siebie (${st.sezonStat.mecze})`);
    sprawdz(poz > 2 || k.murawa === "podgrzewana", `${lg.nazwa}: pole klubu zsynchronizowane (${k.murawa})`);
    sprawdz(poz <= 3 || !st.podgrzewanie.jest, `${lg.nazwa}: brak podgrzewania w niższej lidze`);
    // zapis/migracja
    const kopia = JSON.parse(JSON.stringify(s)); delete kopia.murawa; migrujMurawe(kopia); sprawdz(kopia.murawa === undefined, "stary zapis bez murawy: migracja nie psuje (stan powstaje w pierwszym dniu)");
    const kopia2 = JSON.parse(JSON.stringify(s)); migrujMurawe(kopia2); sprawdz(!!kopia2.murawa && kopia2.murawa.mapa.length === 96, "zapis z murawą: wczytanie zachowuje stan");
    if (poz === 1) { const plik = path.join(SVG, "zapis_ekstraklasa.json"); fs.mkdirSync(SVG, { recursive: true }); void plik; }
  }
}

(async () => {
  if (TRYB === "model" || TRYB === "wszystko") trybModel();
  if (TRYB === "kariera" || TRYB === "wszystko") await trybKariera();
  console.log(`\n${bledy ? `✘ BŁĘDY: ${bledy}` : "✔ wszystko OK"}`);
  process.exit(bledy ? 1 : 0);
})();
