// Łatka 1.17.1 — tester skanera twarzy (JAKOŚĆ MIERZALNA + PRYWATNOŚĆ).
//   npx tsx scripts/latka1171/tester.ts            — całość: testy silnika + koniec-do-końca w przeglądarce (render → detektor → skan)
//   npx tsx scripts/latka1171/tester.ts --szybko   — bez przeglądarki (silnik, prywatność, dane modelu)
//   npx tsx scripts/latka1171/tester.ts --kalibruj — pomiar kolorów/progów na renderach gry → src/engine/skanerTwarzy/kalibracja.ts
//   opcje: --n <liczba twarzy> (domyślnie 12), --zrzuty (arkusz porównań: <scratchpad>/l1171_porownanie*.png)
// Twarze testowe to WYŁĄCZNIE rendery naszej głowy 3D ze znanymi parametrami (bez zdjęć prawdziwych osób): render → detektor
// gry → skanujTwarz (ta sama droga co w kreatorze) → porównanie odtworzonych parametrów z prawdą → progi.
import fs from "node:fs"; import path from "node:path";
import { KALIBRACJA, MORFY_PROFILU, MORFY_SKANU, dopasujKsztalt, koloryTwarzy, modelPunktow, punktyModelu, skanujTwarz, type ObrazRGBA, type WynikSkanu } from "../../src/engine/skanerTwarzy";
import { bialkoOka, hex, lab, dE, type RGB } from "../../src/engine/skanerTwarzy/kolory";
import type { Kalibracja } from "../../src/engine/skanerTwarzy/kalibracja";
import { obrotZWektora } from "../../src/engine/skanerTwarzy/algebra";
import { opcjeSkanu, scalSkan } from "../../src/ui/skaner/adapter";
import { tylkoZmiany, wartosciBazowe } from "../../src/ui/zawodnik/wygladSchemat";
import { KOLORY_OCZU_EDYTOR, KOLORY_WLOSOW_EDYTOR, zakresMorfu } from "../../src/ui/three/twarzParametry";

const GRA = path.resolve(__dirname, "../..");
const SCR = "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad";
const arg = (n: string, d = "") => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] ?? d : d; };
const jest = (n: string) => process.argv.includes("--" + n);
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const sr = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

// ——— progi jakości (ustalone na zestawie testowym; zmiana silnika nie może ich pogorszyć) ———
export const PROGI = {
  /** średni błąd bezwzględny morfów tożsamości (jednostki suwaka; zakres suwaków ~1,2) — tylko przód / przód + bok */ maePrzod: 0.11, maeDwa: 0.09,
  /** o ile skan zmniejsza błąd względem twarzy „przeciętnej” (wszystkie suwaki 0) */ poprawaPrzod: 0.5,
  /** błąd punktów twarzy po dopasowaniu [mm] (render naszej głowy) */ rmsMm: 1.2,
  /** karnacja: średni błąd (skala 0..7,4) */ karnacja: 0.45,
  /** kolor oczu / włosów trafiony albo bliski (ΔE palety < 14) */ oczy: 0.75, wlosy: 0.75,
  /** zarost: trafiona kategoria albo sąsiednia (kilkudniowy↔krótka broda, wąsy↔wąsy z zarostem) */ zarost: 0.7,
};

// ——— 1. dane modelu i silnik bez przeglądarki ———
function testModelu() {
  const M = modelPunktow();
  ok(M.n >= 250, `model punktów: ${M.n} punktów siatki twarzy na naszej głowie`);
  ok(MORFY_SKANU.every((m) => M.indeks.has(m)), `model zna wszystkie ${MORFY_SKANU.length} dopasowywane morfy`);
  // każdy dopasowywany morf rusza punktami (inaczej skaner nie może go zmierzyć)
  const N = M.n * 3; const ruch = MORFY_SKANU.map((m) => { const j = M.indeks.get(m)!; let x = 0; for (let i = 0; i < N; i++) x = Math.max(x, Math.abs(M.D[j * N + i])); return [m, x * 1000] as const; });
  const martwe = ruch.filter(([, x]) => x < 0.3);
  ok(!martwe.length, `każdy morf skanu przesuwa punkty twarzy ≥ 0,3 mm${martwe.length ? ": brak dla " + martwe.map(([m]) => m).join(", ") : ""}`);
  // silnik na idealnych punktach modelu (rzut perspektywiczny, szum 1 px) — odtwarzalność
  let s = 99; const r = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
  const bl: number[] = []; const bl2: number[] = [];
  for (let proba = 0; proba < 6; proba++) {
    const prawda: Record<string, number> = {}; for (const m of MORFY_SKANU) { const [a, b] = zakresMorfu(m) ?? [-0.5, 0.5]; prawda[m] = Math.min(0, a) * 0.7 + (b * 0.7 - Math.min(0, a) * 0.7) * ((r() + r() + r()) / 3); }
    const X = punktyModelu(M, prawda);
    const widok = (yaw: number) => { const R = obrotZWektora(0.04, yaw, 0.02); const sc = 2600, W = 900, H = 1200, f = (W / 2) / Math.tan(1.1 / 2), d = f / sc; const p = new Float64Array(478 * 3);
      for (let i = 0; i < M.n; i++) { const id = M.ids[i]; const x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2]; const c = [R[0] * x + R[1] * y + R[2] * z, R[3] * x + R[4] * y + R[5] * z, R[6] * x + R[7] * y + R[8] * z]; const k = d / (d - c[2]);
        p[id * 3] = W / 2 + c[0] * sc * k + (r() - 0.5) * 2; p[id * 3 + 1] = H / 2 - c[1] * sc * k + (r() - 0.5) * 2; p[id * 3 + 2] = -c[2] * sc + (r() - 0.5) * 30; }
      return { punkty: p, szer: W, wys: H, pole: 1.1 }; };
    const w1 = dopasujKsztalt([widok(0.05)], { morfy: MORFY_SKANU }), w2 = dopasujKsztalt([widok(0.05), widok(0.7)], { morfy: MORFY_SKANU });
    bl.push(sr(MORFY_SKANU.map((m) => Math.abs(w1.morfy[m] - prawda[m])))); bl2.push(sr(MORFY_SKANU.map((m) => Math.abs(w2.morfy[m] - prawda[m]))));
  }
  ok(sr(bl) < 0.08 && sr(bl2) < 0.06, `silnik na punktach modelu (perspektywa selfie, szum 1 px): błąd morfów ${sr(bl).toFixed(3)} (przód), ${sr(bl2).toFixed(3)} (przód + bok)`);
}

// ——— 2. prywatność ———
function testPrywatnosci() {
  const pliki: string[] = [];
  for (const d of ["src/engine/skanerTwarzy", "src/ui/skaner"]) for (const f of fs.readdirSync(path.join(GRA, d))) pliki.push(path.join(d, f));
  const kod = (f: string) => fs.readFileSync(path.join(GRA, f), "utf8").replace(/\/\/.*$/gm, "");
  const wszystko = pliki.map(kod).join("\n");
  ok(!/localStorage|sessionStorage|AsyncStorage|indexedDB/.test(wszystko), "skaner nie używa localStorage/sessionStorage/AsyncStorage/IndexedDB");
  ok(!/method:\s*["']POST|XMLHttpRequest|sendBeacon|WebSocket/.test(wszystko), "skaner niczego nie wysyła (brak POST/XHR/beacon/WebSocket)");
  const det = kod("src/ui/skaner/detektor.ts");
  ok((det.match(/fetch\(/g) ?? []).length === 1 && /const url = bazaSkanera\(\) \+ nazwa/.test(det), "jedyne pobranie sieciowe: pliki detektora z folderu gry (skaner/)");
  ok(/c\?\.put\(url/.test(det) && !/put\([^u]/.test(det), "pamięć podręczna skanera trzyma tylko pliki detektora (nie zdjęcia)");
  ok(!/zapisz|zapisGry|ustawWygladOsoby\(.*obraz/.test(kod("src/ui/skaner/SkanerTwarzy.tsx").replace(/zapisuje tylko/g, "")), "okno skanera nie zapisuje gry — zwraca tylko wartości edytora");
  // wynik skanu → zapis zawodnika: same liczby
  const M = modelPunktow(); const X = punktyModelu(M, { nos_dl: 0.3, szczeka: -0.2 }); const p = new Float64Array(478 * 3);
  for (let i = 0; i < M.n; i++) { const id = M.ids[i]; p[id * 3] = 300 + X[i * 3] * 2500; p[id * 3 + 1] = 400 - X[i * 3 + 1] * 2500; p[id * 3 + 2] = -X[i * 3 + 2] * 2500; }
  const obraz: ObrazRGBA = { szer: 600, wys: 800, dane: new Uint8ClampedArray(600 * 800 * 4).fill(180) };
  const dna = 31337, baza = wartosciBazowe(dna, 180, 18);
  const w = skanujTwarz({ punkty: p, szer: 600, wys: 800, obraz, pole: 0.5 }, null, opcjeSkanu({ dna, wiek: 18, rola: "junior" }, baza, baza));
  const zapis = { zawodnik: { id: "z1", dna, wyglad: tylkoZmiany(scalSkan(baza, w.wyglad.v), baza) } };
  const json = JSON.stringify(zapis);
  ok(w.ok && Object.keys(zapis.zawodnik.wyglad.v).length > 10, `skan → wygląd zawodnika (${Object.keys(zapis.zawodnik.wyglad.v).length} pól)`);
  ok(Object.values(zapis.zawodnik.wyglad.v).every((x) => typeof x === "number" && Number.isFinite(x)), "wygląd w zapisie = wyłącznie liczby (parametry twarzy)");
  ok(!/data:image|base64|[A-Za-z0-9+/]{120,}/.test(json) && json.length < 6000, `zapis bez zdjęcia i bez pikseli (${json.length} B)`);
  ok(!("obraz" in w.wyglad) && !JSON.stringify(w.wyglad).includes("dane"), "wynik dla edytora nie zawiera obrazu");
}

// ——— 3. koniec-do-końca w przeglądarce ———
type Twarz = { dna: number; wiek: number; rola: "zawodnik"; v: Record<string, number>; bok: number };
function losujTwarze(n: number): Twarz[] {
  let s = 20261216; const r = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
  const out: Twarz[] = [];
  for (let k = 0; k < n; k++) {
    const dna = 5000 + k * 7919; const v: Record<string, number> = {};
    for (const m of MORFY_SKANU) { const [a, b] = zakresMorfu(m) ?? [-0.5, 0.5]; const lo = Math.min(0, a); const g = (r() + r() + r()) / 3; v["m_" + m] = Math.round((lo + (b - lo) * (0.12 + 0.76 * g)) * 100) / 100; }
    Object.assign(v, {
      ksztaltGlowy: 0, karnacja: Math.round((k % 4 === 3 ? 3 + r() * 3.5 : r() * 3) * 10) / 10, odcien: 0, kolorOczu: Math.floor(r() * 10),
      kolorWlosow: [0, 1, 2, 3, 4, 5, 6, 10][Math.floor(r() * 8)], fryzura: [0, 1, 2, 4, 6][k % 5], dlugosc: 1, linia: 0, pasemka: 0,
      zarost: [0, 1, 3, 4, 0, 6, 2, 5][k % 8], zarostGest: 0.75 + r() * 0.25, brwiGrub: Math.round((0.45 + r() * 0.75) * 100) / 100, brwiGest: 0.85, brwiLuk: 0, brwiKat: 0,
      usmiech: 0, okulary: 0, piegi: 0, pieprzyki: 0, blizna: 0, nosLamany: 0, znamie: 0, opalenizna: 0, rumieniec: 0.2,
    });
    out.push({ dna, wiek: 24, rola: "zawodnik", v, bok: k % 2 ? 0.62 : -0.62 });
  }
  return out;
}
const rgba = (b64: string, szer: number, wys: number): ObrazRGBA => ({ szer, wys, dane: new Uint8Array(Buffer.from(b64, "base64")) });

async function testPrzegladarki(n: number, zrzuty: boolean) {
  const { otworz } = await import("./przegladarka");
  const p = await otworz();
  try {
    await p.wywolaj("przygotuj");
    const twarze = losujTwarze(n); const ROZ = 640;
    const wyn: { t: Twarz; w1: WynikSkanu; w2: WynikSkanu | null; zero: number }[] = [];
    const karty: { prawda: string; skan: string; skanBok: string; opis: string }[] = [];
    for (const t of twarze) {
      const osoba = { dna: t.dna, seed: `kz${t.dna}`, wiek: t.wiek, rola: t.rola };
      const fot = await p.wywolaj<string>("renderuj", osoba, t.v, { obrot: 0.04, pochylenie: 0.03, rozmiar: ROZ });
      const fotB = await p.wywolaj<string>("renderuj", osoba, t.v, { obrot: t.bok, pochylenie: 0.02, rozmiar: ROZ });
      const d = await p.wywolaj<{ punkty: number[]; mimika: Record<string, number>; szer: number; wys: number; rgba: string; ile: number } | null>("wykryj", fot);
      const dB = await p.wywolaj<{ punkty: number[]; mimika: Record<string, number>; szer: number; wys: number; rgba: string; ile: number } | null>("wykryj", fotB);
      if (!d) { ok(false, `detektor znalazł twarz testową ${t.dna}`); continue; }
      const baza = wartosciBazowe(t.dna, 180, t.wiek);
      const opc = opcjeSkanu({ dna: t.dna, wiek: t.wiek, rola: t.rola }, baza, baza);
      const zdj = (x: NonNullable<typeof d>) => ({ punkty: x.punkty, szer: x.szer, wys: x.wys, obraz: rgba(x.rgba, x.szer, x.wys), mimika: x.mimika, pole: 2 * Math.atan(Math.tan((17 * Math.PI) / 360)), ileTwarzy: x.ile });
      const w1 = skanujTwarz(zdj(d), null, opc);
      const w2 = dB ? skanujTwarz(zdj(d), zdj(dB), opc) : null;
      wyn.push({ t, w1, w2, zero: sr(MORFY_SKANU.map((m) => Math.abs(t.v["m_" + m]))) });
      if (zrzuty) {
        const vS = scalSkan(baza, (w2 ?? w1).wyglad.v);
        const s1 = await p.wywolaj<string>("renderuj", osoba, tylkoZmiany(vS, baza).v, { obrot: 0.04, pochylenie: 0.03, rozmiar: 320 });
        const s2 = await p.wywolaj<string>("renderuj", osoba, tylkoZmiany(vS, baza).v, { obrot: t.bok, pochylenie: 0.02, rozmiar: 320 });
        karty.push({ prawda: fot, skan: s1, skanBok: s2, opis: `#${t.dna} · dopasowanie ${(w2 ?? w1).zgodnosc}% · błąd morfów ${sr(MORFY_SKANU.map((m) => Math.abs(((w2 ?? w1).dopasowanie?.morfy[m] ?? 0) - t.v["m_" + m]))).toFixed(2)}` });
        if (karty.length === 1) fs.writeFileSync(path.join(SCR, "l1171_twarz_testowa.png"), Buffer.from(fot.split(",")[1], "base64"));
      }
    }
    // ——— wyniki ———
    const mae = (w: WynikSkanu | null, t: Twarz, lista = MORFY_SKANU) => (w?.dopasowanie ? sr(lista.map((m) => Math.abs(w.dopasowanie!.morfy[m] - t.v["m_" + m]))) : NaN);
    const m1 = sr(wyn.map((x) => mae(x.w1, x.t))), m2 = sr(wyn.filter((x) => x.w2).map((x) => mae(x.w2, x.t))), m0 = sr(wyn.map((x) => x.zero));
    const prof1 = sr(wyn.map((x) => mae(x.w1, x.t, MORFY_PROFILU))), prof2 = sr(wyn.filter((x) => x.w2).map((x) => mae(x.w2, x.t, MORFY_PROFILU)));
    console.log(`\nBłąd odtworzenia morfów (MAE, ${wyn.length} twarzy): twarz przeciętna ${m0.toFixed(3)} → przód ${m1.toFixed(3)} → przód + bok ${m2.toFixed(3)}`);
    console.log(`  morfy głębi (${MORFY_PROFILU.join(", ")}): przód ${prof1.toFixed(3)}, przód + bok ${prof2.toFixed(3)}`);
    const naMorf = MORFY_SKANU.map((m) => [m, sr(wyn.map((x) => Math.abs((x.w2 ?? x.w1).dopasowanie!.morfy[m] - x.t.v["m_" + m]))), sr(wyn.map((x) => Math.abs(x.t.v["m_" + m])))] as const).sort((a, b) => b[1] - a[1]);
    console.log("  na morf (błąd | przeciętna): " + naMorf.map(([m, e, z]) => `${m} ${e.toFixed(2)}|${z.toFixed(2)}`).join(", "));
    const rms = sr(wyn.map((x) => x.w1.dopasowanie?.rmsMm ?? 99)), zg = sr(wyn.map((x) => x.w1.zgodnosc));
    ok(m1 <= PROGI.maePrzod, `błąd morfów — samo zdjęcie z przodu: ${m1.toFixed(3)} ≤ ${PROGI.maePrzod}`);
    ok(m2 <= PROGI.maeDwa, `błąd morfów — przód + bok: ${m2.toFixed(3)} ≤ ${PROGI.maeDwa}`);
    ok(1 - m1 / m0 >= PROGI.poprawaPrzod, `skan zmniejsza błąd względem twarzy przeciętnej o ${Math.round((1 - m1 / m0) * 100)}% (≥ ${PROGI.poprawaPrzod * 100}%)`);
    ok(prof2 <= prof1 + 0.005, `zdjęcie z boku poprawia morfy głębi (${prof1.toFixed(3)} → ${prof2.toFixed(3)})`);
    ok(rms <= PROGI.rmsMm, `błąd punktów po dopasowaniu ${rms.toFixed(2)} mm ≤ ${PROGI.rmsMm} (wskaźnik dopasowania średnio ${zg.toFixed(0)}%)`);
    // kolory
    const kar = sr(wyn.map((x) => Math.abs((x.w1.wyglad.v.karnacja ?? 99) - x.t.v.karnacja)));
    const blisko = (a: number | undefined, b: number, pal: string[]) => a != null && (a === b || dE(lab(hex(pal[a])), lab(hex(pal[b]))) < 14);
    const oczy = sr(wyn.map((x) => (blisko(x.w1.wyglad.v.kolorOczu, x.t.v.kolorOczu, KOLORY_OCZU_EDYTOR) ? 1 : 0)));
    const wlosyLista = wyn.filter((x) => x.t.v.fryzura !== 2);
    const wlosy = sr(wlosyLista.map((x) => (blisko(x.w1.wyglad.v.kolorWlosow, x.t.v.kolorWlosow, KOLORY_WLOSOW_EDYTOR) ? 1 : 0)));
    const SAS: Record<number, number[]> = { 0: [0], 1: [1, 2], 2: [2, 1, 3], 3: [3, 2], 4: [4], 5: [5, 6, 1], 6: [6, 5] };
    const zar = sr(wyn.map((x) => ((SAS[x.t.v.zarost] ?? []).includes(x.w1.wyglad.v.zarost ?? -1) ? 1 : 0)));
    const lysi = wyn.filter((x) => x.t.v.fryzura === 2); const lysiOk = sr(lysi.map((x) => ([1, 2].includes(x.w1.wyglad.v.fryzura ?? -1) ? 1 : 0)));
    console.log(`  zarost: ${wyn.map((x) => `${x.t.v.zarost}→${x.w1.wyglad.v.zarost}`).join(" ")} · fryzury: ${wyn.map((x) => `${x.t.v.fryzura}→${x.w1.wyglad.v.fryzura}`).join(" ")}`);
    console.log(`  karnacja: ${wyn.map((x) => `${x.t.v.karnacja}→${x.w1.wyglad.v.karnacja}`).join(" ")}`);
    ok(kar <= PROGI.karnacja, `karnacja: średni błąd ${kar.toFixed(2)} ≤ ${PROGI.karnacja}`);
    ok(oczy >= PROGI.oczy, `kolor oczu trafiony/bliski: ${Math.round(oczy * 100)}% ≥ ${PROGI.oczy * 100}%`);
    ok(wlosy >= PROGI.wlosy, `kolor włosów trafiony/bliski: ${Math.round(wlosy * 100)}% ≥ ${PROGI.wlosy * 100}%`);
    ok(zar >= PROGI.zarost, `zarost: trafiona lub sąsiednia kategoria ${Math.round(zar * 100)}% ≥ ${PROGI.zarost * 100}%`);
    ok(!lysi.length || lysiOk >= 0.66, `ogolona głowa rozpoznana: ${Math.round(lysiOk * 100)}%`);
    // słabe zdjęcie: brak twarzy → czytelny komunikat
    const pusty = await p.wywolaj<unknown>("wykryj", await p.wywolaj<string>("renderuj", { dna: 1, seed: "x", wiek: 30, rola: "zawodnik" }, null, { obrot: Math.PI, rozmiar: 320 }));
    ok(pusty === null, "zdjęcie bez twarzy (tył głowy) → detektor nie zwraca twarzy (okno: komunikat i zwykły kreator)");
    if (zrzuty && karty.length) await arkusz(p, karty);
  } finally { await p.zamknij(); }
}

async function arkusz(p: Awaited<ReturnType<typeof import("./przegladarka")["otworz"]>>, karty: { prawda: string; skan: string; skanBok: string; opis: string }[]) {
  const html = (k: typeof karty) => `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#0d1117;font:13px system-ui;color:#c9d1d9"><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;padding:10px">${k.map((x) => `<div style="background:#161b22;border-radius:10px;padding:8px"><div style="display:flex;gap:6px"><figure style="margin:0"><img src="${x.prawda}" width="200"><figcaption>źródło (render testowy)</figcaption></figure><figure style="margin:0"><img src="${x.skan}" width="200"><figcaption>po skanie</figcaption></figure><figure style="margin:0"><img src="${x.skanBok}" width="200"><figcaption>po skanie, z boku</figcaption></figure></div><div style="margin-top:4px;color:#ffce47">${x.opis}</div></div>`).join("")}</div>`;
  for (let i = 0; i < karty.length; i += 6) {
    await p.strona.setViewportSize({ width: 1300, height: 860 });
    await p.strona.setContent(html(karty.slice(i, i + 6)));
    await new Promise((r) => setTimeout(r, 500));
    const plik = path.join(SCR, `l1171_porownanie${i ? "_" + (i / 6 + 1) : ""}.png`);
    await p.strona.screenshot({ path: plik, fullPage: true }); console.log("  arkusz:", plik);
  }
}

// ——— 4. kalibracja kolorów na renderach gry ———
async function kalibruj() {
  const { otworz } = await import("./przegladarka");
  const p = await otworz();
  const ROZ = 640; const OSOBY = [101, 2024, 777777];
  const zmierz = async (dna: number, v: Record<string, number>) => {
    const u = await p.wywolaj<string>("renderuj", { dna, seed: `kz${dna}`, wiek: 24, rola: "zawodnik" }, v, { obrot: 0.03, pochylenie: 0.03, rozmiar: ROZ });
    const d = await p.wywolaj<{ punkty: number[]; szer: number; wys: number; rgba: string } | null>("wykryj", u);
    if (!d) throw new Error("brak twarzy przy kalibracji");
    const o = rgba(d.rgba, d.szer, d.wys);
    return { o, p: d.punkty };
  };
  const NEUTR = { fryzura: 0, dlugosc: 1, zarost: 0, okulary: 0, usmiech: 0, brwiGrub: 0.8, brwiGest: 0.85, brwiLuk: 0, brwiKat: 0, piegi: 0, pieprzyki: 0, opalenizna: 0, rumieniec: 0.2, odcien: 0, karnacja: 1.5, kolorWlosow: 2, kolorOczu: 2, linia: 0 };
  const sredniaRGB = (a: RGB[]): RGB => [0, 1, 2].map((j) => sr(a.map((x) => x[j]))) as RGB;
  try {
    await p.wywolaj("przygotuj");
    const kal: Kalibracja = JSON.parse(JSON.stringify(KALIBRACJA));
    // białko oka (wzorzec balansu)
    const b: RGB[] = []; for (const dna of OSOBY) { const z = await zmierz(dna, NEUTR); const x = bialkoOka(z.o, z.p).kolor; if (x) b.push(x); }
    kal.bialko = sredniaRGB(b).map((x) => +x.toFixed(4)) as RGB; Object.assign(KALIBRACJA, { bialko: kal.bialko });
    console.log("białko", kal.bialko);
    const pomiar = async (v: Record<string, number>, f: (k: ReturnType<typeof koloryTwarzy>) => RGB | null) => { const a: RGB[] = []; for (const dna of OSOBY) { const z = await zmierz(dna, { ...NEUTR, ...v }); const x = f(koloryTwarzy(z.o, z.p)); if (x) a.push(x); } return sredniaRGB(a).map((x) => +x.toFixed(4)) as RGB; };
    kal.skora = []; for (let i = 0; i < 8; i++) kal.skora.push(await pomiar({ karnacja: i }, (k) => k.skora));
    kal.oczy = []; for (let i = 0; i < 10; i++) kal.oczy.push(await pomiar({ kolorOczu: i }, (k) => k.oczy));
    kal.wlosy = []; for (let i = 0; i < 11; i++) kal.wlosy.push(await pomiar({ kolorWlosow: i }, (k) => k.wlosy));
    const sk = async (v: Record<string, number>, f: (k: ReturnType<typeof koloryTwarzy>) => number) => { const a: number[] = []; for (const dna of OSOBY) { const z = await zmierz(dna, { ...NEUTR, ...v }); a.push(f(koloryTwarzy(z.o, z.p))); } return sr(a); };
    const l0 = await sk({ linia: 0 }, (k) => k.liniaWlosow), l1 = await sk({ linia: 0.06 }, (k) => k.liniaWlosow);
    kal.linia0 = +l0.toFixed(4); kal.liniaNaJedn = +((l1 - l0) / 0.06).toFixed(3);
    kal.brwiGrub = [+(await sk({ brwiGrub: 0.25 }, (k) => k.brwiGrubosc)).toFixed(4), +(await sk({ brwiGrub: 1.35 }, (k) => k.brwiGrubosc)).toFixed(4)];
    const zt: number[][] = []; const zp: number[][] = [];
    for (const dna of OSOBY) { const z = koloryTwarzy((await zmierz(dna, { ...NEUTR, zarost: 0 })).o, (await zmierz(dna, { ...NEUTR, zarost: 0 })).p).zarost; zt.push([z.warga, z.broda, z.zuchwa]); }
    for (const dna of OSOBY) { const m = await zmierz(dna, { ...NEUTR, zarost: 3, zarostGest: 1 }); const z = koloryTwarzy(m.o, m.p).zarost; zp.push([z.warga, z.broda, z.zuchwa]); }
    kal.zarostTlo = [0, 1, 2].map((j) => +sr(zt.map((x) => x[j])).toFixed(4)) as [number, number, number];
    kal.zarostPelny = [0, 1, 2].map((j) => +sr(zp.map((x) => x[j])).toFixed(4)) as [number, number, number];
    console.log(JSON.stringify(kal));
    // zapis do kalibracja.ts (sekcja wartości)
    const plik = path.join(GRA, "src/engine/skanerTwarzy/kalibracja.ts"); const t = fs.readFileSync(plik, "utf8");
    const i0 = t.indexOf("export const KALIBRACJA"); const nowy = t.slice(0, i0) + `export const KALIBRACJA: Kalibracja = ${JSON.stringify(kal)}; // scripts/latka1171/tester.ts --kalibruj\n`;
    fs.writeFileSync(plik, nowy.replace(/\/\*\* Wartości startowe = palety gry \(nadpisywane wynikami testera\)\. \*\/\n/, "/** Pomiary na renderach gry (scripts/latka1171/tester.ts --kalibruj). */\n").replace(/const h = \(s: string\)[^\n]*\n/, ""));
    console.log("zapisano", plik);
  } finally { await p.zamknij(); }
}

async function main() {
  if (jest("kalibruj")) { await kalibruj(); return; }
  console.log("— 1. model punktów i silnik dopasowania —"); testModelu();
  console.log("— 2. prywatność —"); testPrywatnosci();
  if (!jest("szybko")) { console.log("— 3. koniec-do-końca: render naszej głowy → detektor → skan —"); await testPrzegladarki(+arg("n", "12") || 12, jest("zrzuty")); }
  if (bledy.length) { console.log(`\nBŁĘDY (${bledy.length}):\n  ${bledy.join("\n  ")}`); process.exit(1); }
  console.log("\nOK — skaner twarzy (łatka 1.17.1)");
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
