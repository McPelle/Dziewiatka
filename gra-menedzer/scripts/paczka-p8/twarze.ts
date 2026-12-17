// Paczka P8 (pkt 42) — twarze prawdziwych osób NA PODOBIEŃSTWO ze zdjęć na wolnych licencjach (katalog zbieracza, pliki lokalne).
// Zdjęcie jest tylko WZOREM: punkty twarzy liczy detektor gry (ui/skaner/detektor.ts — MediaPipe, w przeglądarce testowej),
// a parametry — ten sam silnik skanera co w kreatorach (engine/skanerTwarzy.skanujTwarz + ui/skaner/adapter.opcjeSkanu, runda 2).
// Do gry trafiają WYŁĄCZNIE liczby (src/data/twarzeRealne.ts, ok. 90 znaków na osobę) — nigdy zdjęcie ani jego fragment.
//
//   npx tsx scripts/paczka-p8/twarze.ts [--katalog <dir>] [--od-nowa] [--tylko id1,id2] [--bez-detekcji]
//
// Idempotentne: czyta aktualny katalog.json + stan/pobrane.json (zbieracz pracuje w tle), skanuje tylko nowe/zmienione zdjęcia
// (pamięć wyników w scratchpad/p8_cache/skany.json — tylko liczby), potem przebudowuje: src/data/twarzeRealne.ts,
// docs/ATRYBUCJE_TWARZE.md i część „luki” w docs/LUKI_P8.txt. Nie łączy się z siecią (Commons/Wikidane — nigdy).
import fs from "node:fs";
import path from "node:path";
import { KALIBRACJA, koloryTwarzy, odchylenieZPunktow, skanujTwarz, wygladZeSkanu, type ObrazRGBA, type WynikSkanu } from "../../src/engine/skanerTwarzy";
import { rozklad } from "../../src/engine/skanerTwarzy/cechy";
import { RODZINY_FRYZUR } from "../../src/engine/skanerTwarzy/wyglad";
import { wartosciBazowe } from "../../src/ui/zawodnik/wygladSchemat";
import { dnaOsoby, haszDna, type RolaOsoby } from "../../src/engine/dna";
import { KLUCZE_WZORU, koduj, normNazwy } from "../../src/data/twarzeRealne";
import { STALE_DODATKOWE, korekta, opcjeP8, priorKraju, type KalibracjaZdjec, type RefOdczytow } from "./korekta";
import { AZJA } from "../../src/engine/karnacja";
import { NADPISANIA, ODRZUCONE, polaNadpisania } from "../paczka-p11/nadpisania";
import { korektaP11, type KalibracjaP11 } from "../paczka-p11/korekta";
import type { CechyP11 } from "../paczka-p11/cechy";
import { SCR, dopasuj, grupaEtapu, indeksOsobGry, iso, krajeOsobGry, sedziowiePzpn, wczytajKatalog, wiekNaZdjeciu, type Grupa, type WpisKatalogu } from "./osoby";

const GRA = path.resolve(__dirname, "../..");
const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const KAT = arg("--katalog") ?? process.env.P8_KATALOG ?? path.join(SCR, "twarze42");
const CACHE = path.join(SCR, "p8_cache"); const PLIK_CACHE = path.join(CACHE, "skany.json");
/** Wersja potoku (zmiana = skan od nowa): kadrowanie, detektor, silnik skanera. */
const WERSJA_POTOKU = 9; // 9: runda 4 — tusza i rysy pochodzenia dopasowywane ze zdjęcia (opcjeP8)

/** Surowe odczyty skanera (liczby) — do korekty zdjęć prawdziwych (korekta.ts) bez ponownej detekcji. */
export interface Surowe { pW: number[]; pZ: number[]; skora: number[] | null; wlosy: number[] | null; wlosyPas: number[] | null; brwi: number[] | null; pokrycie: number; objetosc: number; boki: number; linia: number; balans: boolean; ekspozycja: number; mimika: Record<string, number>; yaw: number; tylkoKolory: boolean; mnoz: number[]; cW: number[]; cZ: number[]; nasycenie: number; zar: number[]; policzki: number[]; bialka?: number[]; wl8?: number[] }
export interface Skan { bajty: number; wersja: number; ok: boolean; powod?: string; v?: Record<string, number>; sur?: Surowe; zgodnosc?: number; uwagi?: string[]; ro?: number; wiek?: number; rola?: string }

export type Det = { punkty: number[]; mimika: Record<string, number>; szer: number; wys: number; rgba: string; ile: number };

/** Kadr wokół twarzy (jak selfie w kreatorze): kwadrat ~2,1× wysokości twarzy, głowa z włosami, 640 px, tło szare jak rendery kalibracji. */
const KADRUJ = `async ([u, x0, y0, bok, roz]) => {
  const im = await new Promise((ok, nie) => { const i = new Image(); i.onload = () => ok(i); i.onerror = nie; i.src = u; });
  const c = document.createElement("canvas"); c.width = c.height = roz; const g = c.getContext("2d");
  g.fillStyle = "#7d8590"; g.fillRect(0, 0, roz, roz); g.imageSmoothingQuality = "high";
  g.drawImage(im, x0, y0, bok, bok, 0, 0, roz, roz); return c.toDataURL("image/png");
}`;

const STALE_DODATKOWE_P8 = () => Object.fromEntries(Object.entries(STALE_DODATKOWE).map(([m, x]) => ["m_" + m, x]));
/** P11: wyniki rundy 5 (pamięć narzędzia: p11_cache — same liczby) i wagi modeli (repozytorium). Brak pamięci → tylko P8 + przegląd ręczny. */
function wczytajP11(): { kal: KalibracjaP11 | null; cechy: Record<string, CechyP11>; ksztalt: Record<string, { m: Record<string, number> }> } {
  const czytaj = <T>(p: string, d: T): T => { try { return JSON.parse(fs.readFileSync(p, "utf8")) as T; } catch { return d; } };
  const c = path.join(SCR, "p11_cache");
  return { kal: czytaj<KalibracjaP11 | null>(path.join(__dirname, "../paczka-p11/kalibracja-p11.json"), null), cechy: czytaj(path.join(c, "cechy.json"), {}), ksztalt: czytaj(path.join(c, "ksztalt.json"), {}) };
}

export async function detekcja(p: { wywolaj<T>(f: string, ...a: unknown[]): Promise<T>; strona: { evaluate<T>(f: string, a?: unknown): Promise<T> } }, plik: string): Promise<{ det: Det | null; powod?: string }> {
  const u = "data:image/jpeg;base64," + fs.readFileSync(plik).toString("base64");
  let d0 = await p.wywolaj<Det | null>("wykryj", u);
  if (!d0) {
    // mała twarz (zdjęcie całej postaci, ujęcie z meczu): okna o boku 1/2 i 1/3 krótszego boku, powiększone do 640 px
    const [W, H] = await p.strona.evaluate<[number, number]>(`new Promise((ok) => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.src = ${JSON.stringify(u)}; })`);
    szukaj: for (const ul of [0.5, 0.34]) {
      const bok = Math.min(W, H) * ul, krok = bok / 2;
      for (let y = 0; y + bok <= H + 1; y += krok) for (let x = 0; x + bok <= W + 1; x += krok) {
        const okno = await p.strona.evaluate<string>(`(${KADRUJ})(${JSON.stringify([u, x, y, bok, 640])})`);
        const d = await p.wywolaj<Det | null>("wykryj", okno);
        if (d) { const s = bok / 640; d0 = { ...d, punkty: d.punkty.map((v, i) => (i % 3 === 0 ? x + v * s : i % 3 === 1 ? y + v * s : v * s)), szer: W, wys: H }; break szukaj; }
      }
    }
  }
  if (!d0) return { det: null, powod: "detektor nie znalazł twarzy" };
  // obrys twarzy z punktów (największa twarz) → kadr
  let a = Infinity, b = -Infinity, c = Infinity, e = -Infinity;
  for (let i = 0; i < 478; i++) { const x = d0.punkty[i * 3], y = d0.punkty[i * 3 + 1]; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); e = Math.max(e, y); }
  const fw = b - a, fh = e - c; const bok = Math.max(fw, fh) * 2.1;
  const cx = (a + b) / 2, cy = (c + e) / 2 - fh * 0.12;
  if (fh < 28) return { det: null, powod: `twarz na zdjęciu za mała (${Math.round(fh)} px)` };
  const kadr = await p.strona.evaluate<string>(`(${KADRUJ})(${JSON.stringify([u, cx - bok / 2, cy - bok / 2, bok, 640])})`);
  const d = await p.wywolaj<Det | null>("wykryj", kadr);
  return d ? { det: { ...d, ile: d0.ile } } : { det: null, powod: "detektor nie znalazł twarzy w kadrze" };
}

/** Średnie nasycenie barw kadru (zdjęcia czarno-białe / sepia ≈ 0 — kolorów z nich nie bierzemy). */
function nasycenie(o: ObrazRGBA): number {
  let s = 0, n = 0; const d = o.dane;
  for (let i = 0; i < d.length; i += 4 * 7) { const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); if (mx > 20) { s += (mx - mn) / mx; n++; } }
  return n ? Math.round((s / n) * 1000) / 1000 : 0;
}

/** Skóra policzków bez odblasków: kwantyle 15–50% jasności pikseli w kołach na policzkach (sRGB 0..1, bez korekty światła).
 *  Skaner bierze też czoło, które na zdjęciach z boiska błyszczy — u ciemnej karnacji zawyża jasność. */
function policzki(o: ObrazRGBA, p: ArrayLike<number>): number[] {
  const ro = Math.hypot(p[33 * 3] - p[263 * 3], p[33 * 3 + 1] - p[263 * 3 + 1]); const r = Math.max(2, ro * 0.12);
  const px: number[][] = [];
  for (const i of [50, 280, 101, 330, 205, 425]) {
    const cx = p[i * 3], cy = p[i * 3 + 1];
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      if (x < 0 || y < 0 || x >= o.szer || y >= o.wys || (x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
      const j = (y * o.szer + x) * 4; px.push([o.dane[j] / 255, o.dane[j + 1] / 255, o.dane[j + 2] / 255]);
    }
  }
  if (!px.length) return [];
  px.sort((a, b) => a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11 - (b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11));
  const cz = px.slice(Math.floor(px.length * 0.15), Math.max(Math.floor(px.length * 0.15) + 1, Math.floor(px.length * 0.5)));
  return [0, 1, 2].map((k) => Math.round((cz.reduce((a, q) => a + q[k], 0) / cz.length) * 1e4) / 1e4);
}

/** Białka oczu (między kącikiem oka a tęczówką, jaśniejsze piksele) — biały punkt odniesienia niezależny od
 *  ekspozycji zdjęcia: stosunek skóry do białek odróżnia ciemną karnację od niedoświetlonego zdjęcia. */
function bialka(o: ObrazRGBA, p: ArrayLike<number>): number[] {
  if (p.length < 478 * 3) return [];
  const ro = Math.hypot(p[33 * 3] - p[263 * 3], p[33 * 3 + 1] - p[263 * 3 + 1]); const r = Math.max(1.5, ro * 0.03);
  const px: number[][] = [];
  for (const [kac, tecz] of [[33, 468], [133, 468], [263, 473], [362, 473]]) {
    const cx = p[kac * 3] * 0.45 + p[tecz * 3] * 0.55, cy = p[kac * 3 + 1] * 0.45 + p[tecz * 3 + 1] * 0.55;
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      if (x < 0 || y < 0 || x >= o.szer || y >= o.wys || (x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
      const j = (y * o.szer + x) * 4; px.push([o.dane[j] / 255, o.dane[j + 1] / 255, o.dane[j + 2] / 255]);
    }
  }
  if (px.length < 4) return [];
  px.sort((a, b) => a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11 - (b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11));
  const cz = px.slice(Math.floor(px.length * 0.7));
  return [0, 1, 2].map((k) => Math.round((cz.reduce((a, q) => a + q[k], 0) / cz.length) * 1e4) / 1e4);
}

/** Runda 4 — własny pomiar włosów (skaner gry był strojony na renderach; na zdjęciach z boiska jego cechy włosów nie
 *  odróżniały długości). Wszystko względem punktów twarzy: wys. twarzy fh (10→152), szer. fw (234→454).
 *  [0] różnica kolor pasa nad czołem − skóra, [1] jasność pasa / skóra, [2] tekstura pasa (śr. |Laplasjan| / jasność),
 *  [3] wysokość włosów nad czołem / fh, [4] włosy obok twarzy na wys. oczu–ust (udział), [5] poniżej ust (udział),
 *  [6] rozrzut jasności pasa, [7] nasycenie pasa. */
function wlosyP8(o: ObrazRGBA, p: ArrayLike<number>, skora: number[]): number[] {
  const P = (i: number) => [p[i * 3], p[i * 3 + 1]];
  const [x10, y10] = P(10), [, y152] = P(152), [xl] = P(234), [xr] = P(454), [, yo] = P(33), [, yu] = P(13);
  const fh = Math.max(10, y152 - y10), fw = Math.max(10, Math.abs(xr - xl)); const xL = Math.min(xl, xr), xR = Math.max(xl, xr);
  const px = (x: number, y: number) => { const xi = Math.round(x), yi = Math.round(y); if (xi < 0 || yi < 0 || xi >= o.szer || yi >= o.wys) return null; const j = (yi * o.szer + xi) * 4; return [o.dane[j] / 255, o.dane[j + 1] / 255, o.dane[j + 2] / 255]; };
  const lum = (c: number[]) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // pas nad czołem
  const pas: number[][] = []; let lap = 0, nl = 0;
  for (let y = y10 - fh * 0.2; y <= y10 - fh * 0.05; y += Math.max(1, fh / 60)) for (let x = x10 - fw * 0.22; x <= x10 + fw * 0.22; x += Math.max(1, fw / 50)) {
    const c = px(x, y); if (!c) continue; pas.push(c);
    const a = px(x - 1, y), b = px(x + 1, y), d = px(x, y - 1), e = px(x, y + 1);
    if (a && b && d && e) { lap += Math.abs(4 * lum(c) - lum(a) - lum(b) - lum(d) - lum(e)); nl++; }
  }
  if (pas.length < 10) return [];
  const sred = [0, 1, 2].map((k) => pas.map((c) => c[k]).sort((a, b) => a - b)[pas.length >> 1]);
  const lp = pas.map(lum), ml = lp.reduce((a, b) => a + b, 0) / lp.length, sdl = Math.sqrt(lp.reduce((a, b) => a + (b - ml) ** 2, 0) / lp.length);
  const nas = (Math.max(...sred) - Math.min(...sred)) / Math.max(0.05, Math.max(...sred));
  const jakWlosy = (c: number[] | null) => !!c && dist(c, sred) < 0.12 + sdl * 0.8 && dist(c, skora) > 0.1;
  // wysokość: w kolumnach środkowych idziemy w górę, dopóki piksele „jak włosy” (z tolerancją 3 kolejnych)
  let wys = 0;
  for (const dx of [-0.12, 0, 0.12]) {
    let y = y10 - fh * 0.05, zle = 0, ost = y;
    while (y > y10 - fh * 1.0) { if (jakWlosy(px(x10 + dx * fw, y))) { ost = y; zle = 0; } else if (++zle > 3) break; y -= Math.max(1, fh / 80); }
    wys += (y10 - ost) / fh / 3;
  }
  // obok twarzy
  const udzial = (y0: number, y1: number) => { let t = 0, n = 0; for (let y = y0; y <= y1; y += Math.max(1, fh / 40)) for (const strona of [-1, 1]) for (let d = 0.06; d <= 0.3; d += 0.04) { const x = strona < 0 ? xL - d * fw : xR + d * fw; const c = px(x, y); if (!c) continue; n++; if (jakWlosy(c)) t++; } return n ? t / n : 0; };
  const r = (x: number) => Math.round(x * 1e4) / 1e4;
  return [r(dist(sred, skora)), r(lum(sred) / Math.max(0.05, lum(skora))), r(nl ? lap / nl / Math.max(0.05, ml) : 0), r(wys), r(udzial(yo, yu)), r(udzial(yu, y152 + fh * 0.15)), r(sdl), r(nas)];
}

function skanuj(k: WpisKatalogu, det: Det, kraj: string): Skan & { wynik: WynikSkanu } {
  const rola = k.id.startsWith("s-") ? "sedzia" : k.id.startsWith("st-") ? "trener" : "zawodnik";
  const wiek = wiekNaZdjeciu(k);
  const dna = rola === "sedzia" ? dnaOsoby("sedzia", `${k.imie} ${k.nazwisko}|centralny`) : haszDna(`zawodnik:real:${k.imie}|${k.nazwisko}`);
  const baza = wartosciBazowe(dna, 182, wiek);
  const opc = opcjeP8({ dna, wiek, rola: rola as RolaOsoby }, baza, priorKraju(kraj), AZJA.test(kraj));
  const buf = Buffer.from(det.rgba, "base64");
  const obraz: ObrazRGBA = { szer: det.szer, wys: det.wys, dane: new Uint8Array(buf.buffer, buf.byteOffset, buf.length) };
  let w = skanujTwarz({ punkty: det.punkty, szer: det.szer, wys: det.wys, obraz, mimika: det.mimika, ileTwarzy: 1 }, null, opc);
  // głowa obrócona (ujęcie ¾ — częste na zdjęciach meczowych): kształtu nie mierzymy (zostaje z DNA), kolory, włosy i zarost —
  // ta sama ścieżka silnika (koloryTwarzy → wygladZeSkanu), do kąta ok. 60°
  const yaw = odchylenieZPunktow(det.punkty);
  let tylkoKolory = false;
  if (!w.ok && Math.abs(yaw) <= 0.85 && w.uwagi.filter((u) => u.poziom === "blad").every((u) => /obrócona/.test(u.tekst))) {
    const kol = koloryTwarzy(obraz, det.punkty);
    w = { ok: true, uwagi: w.uwagi, dopasowanie: null, kolory: kol, wyglad: wygladZeSkanu(null, kol, KALIBRACJA), zgodnosc: 0 };
    tylkoKolory = true;
  }
  const ro = Math.hypot(det.punkty[33 * 3] - det.punkty[263 * 3], det.punkty[33 * 3 + 1] - det.punkty[263 * 3 + 1]);
  const v: Record<string, number> = {};
  for (const [kl, x] of Object.entries(w.wyglad.v)) if (KLUCZE_WZORU.includes(kl) && Number.isFinite(x)) v[kl] = Math.round(x * 100) / 100;
  const kk = w.kolory, r3 = (a: number[] | null | undefined) => (a ? a.map((x) => Math.round(x * 1e4) / 1e4) : null);
  const mim: Record<string, number> = {}; for (const m of ["jawOpen", "mouthSmileLeft", "mouthSmileRight", "eyeBlinkLeft", "eyeBlinkRight"]) mim[m] = Math.round((det.mimika[m] ?? 0) * 100) / 100;
  const sur: Surowe | undefined = kk ? { pW: r3(KALIBRACJA.klasyWlosow && kk.cechyWlosow.length ? rozklad(kk.cechyWlosow, KALIBRACJA.klasyWlosow, RODZINY_FRYZUR.length) : [])!, pZ: r3(KALIBRACJA.klasyZarostu && kk.cechyZarostu.length ? rozklad(kk.cechyZarostu, KALIBRACJA.klasyZarostu, 7) : [])!,
    skora: r3(kk.skora), wlosy: r3(kk.wlosy), wlosyPas: r3(kk.wlosyPas), brwi: r3(kk.brwi), pokrycie: kk.pokrycieWlosow, objetosc: kk.objetosc, boki: kk.boki, linia: kk.liniaWlosow, balans: kk.balans.pewny, ekspozycja: kk.balans.ekspozycja, mimika: mim, yaw: Math.round(yaw * 100) / 100, tylkoKolory,
    mnoz: r3(kk.balans.mnoz)!, cW: r3(kk.cechyWlosow)!, cZ: r3(kk.cechyZarostu)!, nasycenie: nasycenie(obraz),
    zar: [kk.zarost.warga, kk.zarost.broda, kk.zarost.zuchwa, kk.zarost.policzki].map((x) => Math.round(x * 1e4) / 1e4), policzki: policzki(obraz, det.punkty), bialka: bialka(obraz, det.punkty), wl8: wlosyP8(obraz, det.punkty, ((pc) => (pc.length ? pc : kk.skora ?? [0.6, 0.45, 0.35]))(policzki(obraz, det.punkty))) } : undefined;
  return { bajty: 0, wersja: WERSJA_POTOKU, ok: w.ok, sur, powod: w.ok ? undefined : w.uwagi.filter((x) => x.poziom === "blad").map((x) => x.tekst).join(" "), v: w.ok ? v : undefined, zgodnosc: Math.round(w.zgodnosc), uwagi: w.uwagi.map((x) => x.tekst), ro: Math.round(ro), wiek, rola, wynik: w };
}

const NAZWY_GRUP: Record<Grupa, string> = { ekstraklasa: "Ekstraklasa", "1-liga": "1. Liga", "2-liga": "2. Liga", "sedziowie-pzpn": "sędziowie PZPN (szczebel centralny)", trenerzy: "trenerzy klubów E–II liga", "kluby-lm": "kluby Ligi Mistrzów (kadry i sztaby)", "kluby-le": "kluby Ligi Europy", "kluby-lk": "kluby Ligi Konferencji / pozostałe europejskie", "kadra-pl": "kadra Polski", "kadry-uefa": "reprezentacje UEFA", "kadry-swiat": "reprezentacje spoza UEFA", inne: "inne" };

async function main() {
  fs.mkdirSync(CACHE, { recursive: true });
  const kat = wczytajKatalog(KAT);
  const tylko = arg("--tylko")?.split(",");
  const cache: Record<string, Skan> = process.argv.includes("--od-nowa") ? {} : (() => { try { return JSON.parse(fs.readFileSync(PLIK_CACHE, "utf8")); } catch { return {}; } })();
  const ix = indeksOsobGry(), sedz = sedziowiePzpn(); const kraje = krajeOsobGry();
  const dop = new Map(kat.map((k) => [k.id, dopasuj(k, ix, sedz)] as const));
  const doSkanu = kat.filter((k) => dop.get(k.id)!.rodzaj !== "pomin" && (!tylko || tylko.includes(k.id))).filter((k) => {
    const c = cache[k.id]; return !c || c.wersja !== WERSJA_POTOKU || c.bajty !== fs.statSync(path.join(KAT, k.plik_lokalny)).size || !!tylko;
  });
  console.log(`katalog: ${kat.length} zdjęć, do gry pasuje ${kat.length - [...dop.values()].filter((d) => d.rodzaj === "pomin").length}, do skanowania (nowe/zmienione): ${doSkanu.length}`);
  const SPRAWDZ = process.argv.includes("--sprawdz");
  if (doSkanu.length && !process.argv.includes("--bez-detekcji") && !SPRAWDZ) {
    const { otworz } = await import("../latka1171/przegladarka");
    const p = await otworz(); await p.wywolaj("przygotuj");
    let n = 0;
    try {
      for (const k of doSkanu) {
        const bajty = fs.statSync(path.join(KAT, k.plik_lokalny)).size;
        let s: Skan;
        try {
          const { det, powod } = await detekcja(p as never, path.join(KAT, k.plik_lokalny));
          if (!det) s = { bajty, wersja: WERSJA_POTOKU, ok: false, powod };
          else { const { wynik: _w, ...r } = skanuj(k, det, kraje.get(normNazwy(`${k.imie} ${k.nazwisko}`)) ?? "Polska"); s = { ...r, bajty }; }
        } catch (e) { s = { bajty, wersja: WERSJA_POTOKU, ok: false, powod: "błąd odczytu zdjęcia: " + String((e as Error).message).slice(0, 80) }; }
        cache[k.id] = s;
        if (++n % 20 === 0) { fs.writeFileSync(PLIK_CACHE, JSON.stringify(cache)); console.log(`  ${n}/${doSkanu.length}`); }
      }
    } finally { await p.zamknij(); fs.writeFileSync(PLIK_CACHE, JSON.stringify(cache)); }
  }
  // ——— budowa danych gry ———
  const osoby: Record<string, string> = {}, sedziowie: Record<string, string> = {};
  const grupy: Record<string, number> = {}; const luki: string[] = []; const atryb: WpisKatalogu[] = [];
  const wlasciciel = new Map<string, string>();
  const KAL = JSON.parse(fs.readFileSync(path.join(__dirname, "kalibracja-zdjec.json"), "utf8")) as KalibracjaZdjec;
  const P11 = wczytajP11();
  // środki odczytów morfów na wszystkich zdjęciach-wzorach (korekta: wspólne przesunięcie zdjęć z boiska to nie cecha osoby)
  const ref: RefOdczytow = {};
  {
    const ok = kat.filter((k) => dop.get(k.id)!.rodzaj !== "pomin" && cache[k.id]?.ok && cache[k.id].v && cache[k.id].sur && !cache[k.id].sur!.tylkoKolory).map((k) => cache[k.id]);
    const klucze = new Set(ok.flatMap((c) => Object.keys(c.v!).filter((x) => x.startsWith("m_"))));
    for (const kl of klucze) {
      const xs = ok.map((c) => c.v![kl]).filter((x) => Number.isFinite(x)); if (xs.length < 20) continue;
      const mu = xs.reduce((a, b) => a + b, 0) / xs.length, sd = Math.sqrt(xs.reduce((a, b) => a + (b - mu) ** 2, 0) / xs.length);
      const inni = ok.filter((c) => c.rola !== "zawodnik").map((c) => c.v![kl]).filter((x) => Number.isFinite(x));
      ref[kl.slice(2)] = { mu: Math.round(mu * 1000) / 1000, sd: Math.round(sd * 1000) / 1000, ...(inni.length >= 10 ? { muInni: Math.round((inni.reduce((a, b) => a + b, 0) / inni.length) * 1000) / 1000 } : {}) };
    }
  }
  for (const k of kat) {
    const d = dop.get(k.id)!; const s = cache[k.id];
    const opis = `${k.imie} ${k.nazwisko} (${k.klub}${iso(k.dob) ? ", ur. " + iso(k.dob) : ""})`;
    if (d.rodzaj === "pomin") { luki.push(`${opis} — pominięto: ${d.powod}`); continue; }
    if (!s) { luki.push(`${opis} — jeszcze nie zeskanowano (uruchom narzędzie ponownie)`); continue; }
    const nadR = NADPISANIA[k.id];
    if ((!s.ok || !s.v || !s.sur) && !(nadR && !ODRZUCONE[k.id])) { luki.push(`${opis} — zdjęcie nie nadaje się do skanu: ${s.powod ?? "?"}`); continue; }
    if (!s.ok || !s.v || !s.sur) {
      // P11: głowa zbyt obrócona do pomiaru, ale osoba sprawdzona ręcznie na zdjęciu — kolory, włosy, zarost i karnacja z przeglądu,
      // kształt z DNA (proporcje neutralne jak P8: tusza sportowca, waga/chudość 0)
      const kod = koduj({ ...STALE_DODATKOWE_P8(), m_tusza: s.rola === "zawodnik" || k.id.startsWith("z-") ? -0.25 : 0.1, ksztaltGlowy: 0, opaskaWlosy: 0, ...polaNadpisania(nadR!) });
      if (d.rodzaj === "sedzia") sedziowie[String(dnaOsoby("sedzia", `${d.imie} ${d.nazwisko}|centralny`))] = kod;
      else { if (wlasciciel.get(d.klucz)) continue; wlasciciel.set(d.klucz, k.id); osoby[d.klucz] = kod; }
      const g = grupaEtapu(k.etap, k.rola); grupy[g] = (grupy[g] ?? 0) + 1; atryb.push(k); continue;
    }
    const kraj = kraje.get(normNazwy(`${k.imie} ${k.nazwisko}`)) ?? "Polska";
    if (ODRZUCONE[k.id]) { luki.push(`${opis} — zdjęcie odrzucone w przeglądzie ręcznym (P11): ${ODRZUCONE[k.id]}`); continue; }
    // P11 (pkt 42c): runda 5 — kształt dopasowany analizą przez syntezę, nowe modele koloru włosów i zarostu, przegląd ręczny
    let wz = korekta(s.v, s.sur!, priorKraju(kraj), KAL, s.rola, ref, AZJA.test(kraj));
    const nad = NADPISANIA[k.id];
    if (P11.kal) wz = korektaP11(wz, s.sur!, P11.cechy[k.id], priorKraju(kraj), P11.kal, nad?.bezKsztaltu ? undefined : P11.ksztalt[k.id]?.m);
    if (nad) wz = { ...wz, ...polaNadpisania(nad) };
    const kod = koduj(wz);
    if (d.rodzaj === "sedzia") sedziowie[String(dnaOsoby("sedzia", `${d.imie} ${d.nazwisko}|centralny`))] = kod;
    else {
      const byl = wlasciciel.get(d.klucz);
      if (byl) { luki.push(`${opis} — drugie zdjęcie tej samej osoby (${byl}) — użyto pierwszego`); continue; }
      wlasciciel.set(d.klucz, k.id); osoby[d.klucz] = kod;
    }
    const g = grupaEtapu(k.etap, k.rola); grupy[g] = (grupy[g] ?? 0) + 1; atryb.push(k);
  }
  const posort = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
  const zrodlo = fs.readFileSync(path.join(GRA, "src/data/twarzeRealne.ts"), "utf8");
  const nowy = zrodlo
    .replace(/\/\/ <dane>[\s\S]*\/\/ <\/dane>/, `// <dane>\nconst OSOBY: Record<string, string> = ${JSON.stringify(posort(osoby)).replace(/","/g, "\",\n  \"").replace(/^\{/, "{\n  ").replace(/\}$/, ",\n}")};\nconst SEDZIOWIE: Record<string, string> = ${JSON.stringify(posort(sedziowie))};\nexport const GRUPY_WZORU: Record<string, number> = ${JSON.stringify(Object.fromEntries(Object.entries(grupy).sort()))};\n// </dane>`);
  if (!SPRAWDZ) fs.writeFileSync(path.join(GRA, "src/data/twarzeRealne.ts"), nowy);
  // atrybucje (repozytorium, nie UI)
  const md = [
    "# Atrybucje — twarze na podobieństwo (paczka P8, pkt 42)", "",
    "Twarze części prawdziwych osób w grze są **generowane** przez awatar 3D gry, a ich parametry (kształt twarzy, karnacja, kolor",
    "oczu i włosów, fryzura, linia włosów, brwi, zarost) zostały **wyliczone** skanerem twarzy gry ze zdjęć na wolnych licencjach",
    "z Wikimedia Commons. Gra nie zawiera tych zdjęć ani ich fragmentów — tylko liczby (`src/data/twarzeRealne.ts`).",
    "Narzędzie: `scripts/paczka-p8/twarze.ts`. Poniżej autorzy i licencje zdjęć-wzorów.", "",
    "| Osoba | Klub / funkcja | Plik na Commons | Autor | Licencja |", "|---|---|---|---|---|",
    ...atryb.map((k) => `| ${k.imie} ${k.nazwisko} | ${k.klub.replace(/\|/g, "/")} | [${k.plik_commons.replace(/\|/g, "/")}](${k.url_strony ?? ""}) | ${(k.autor || "?").replace(/\|/g, "/").replace(/\s+/g, " ").slice(0, 160)} | ${k.licencja_url ? `[${k.licencja}](${k.licencja_url})` : k.licencja} |`),
    "",
  ].join("\n");
  if (SPRAWDZ) {
    const zgodne = nowy === zrodlo && md === fs.readFileSync(path.join(GRA, "docs/ATRYBUCJE_TWARZE.md"), "utf8");
    console.log(zgodne ? `zgodne: ${Object.keys(osoby).length + Object.keys(sedziowie).length} twarzy` : "RÓŻNICA: dane w repozytorium ≠ wynik narzędzia");
    process.exit(zgodne ? 0 : 1);
  }
  fs.writeFileSync(path.join(GRA, "docs/ATRYBUCJE_TWARZE.md"), md);
  const lukiPlik = path.join(GRA, "docs/LUKI_P8.txt");
  const stare = fs.existsSync(lukiPlik) ? fs.readFileSync(lukiPlik, "utf8") : "";
  const blok = `=== luki dopasowania (generowane: scripts/paczka-p8/twarze.ts, ${luki.length} pozycji) ===\n${luki.join("\n")}\n=== koniec luk dopasowania ===`;
  fs.writeFileSync(lukiPlik, /=== luki dopasowania[\s\S]*=== koniec luk dopasowania ===/.test(stare) ? stare.replace(/=== luki dopasowania[\s\S]*=== koniec luk dopasowania ===/, blok) : `${stare}${stare ? "\n\n" : ""}${blok}\n`);
  const ile = Object.keys(osoby).length + Object.keys(sedziowie).length;
  console.log(`twarze z wzoru: ${ile} (osoby ${Object.keys(osoby).length}, sędziowie ${Object.keys(sedziowie).length}); luki: ${luki.length}`);
  for (const [g, n] of Object.entries(grupy).sort((a, b) => b[1] - a[1])) console.log(`  ${NAZWY_GRUP[g as Grupa] ?? g}: ${n}`);
}
// P11: moduł importowany przez scripts/paczka-p11 (detekcja) — main tylko przy uruchomieniu wprost
if (require.main === module) void main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
