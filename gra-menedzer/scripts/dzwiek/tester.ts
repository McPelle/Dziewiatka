// Tester generatora dźwięku meczu: renderuje pojedyncze efekty i całe sceny (B-klasa vs Ekstraklasa, pusty stadion,
// deszcz, wiatr) do WAV i drukuje analizę widma/obwiedni, żeby ocenić realizm bez słuchawek.
// Uruchom:  npx tsx scripts/dzwiek/tester.ts [katalog_wyjściowy] [filtr]
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Los, Stereo, dodajMono, normalizuj, nowyStereo } from "../../src/ui/dzwiek/dsp";
import { wygeneruj, type ParametryZdarzenia, type TypZdarzenia } from "../../src/ui/dzwiek/generator";
import { doWav, renderujScene, type Scena } from "../../src/ui/dzwiek/mikser";
import { profilStadionu } from "../../src/ui/dzwiek/profil";
import { deszcz, wiatr } from "../../src/ui/dzwiek/efekty";

const OUT = process.argv[2] ?? "dzwiek_proby", FILTR = process.argv[3] ?? "";
const SR = 44100;
mkdirSync(OUT, { recursive: true });

// —— analiza ——
function widmo(x: Float32Array, sr: number) {
  const N = 4096, bins = new Float64Array(N / 2); let ramki = 0;
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let o = 0; o + N <= x.length; o += N / 2) {
    for (let i = 0; i < N; i++) { re[i] = x[o + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)); im[i] = 0; }
    fft(re, im); for (let k = 0; k < N / 2; k++) bins[k] += re[k] * re[k] + im[k] * im[k]; ramki++;
  }
  if (!ramki) return null;
  const hz = (k: number) => (k * sr) / N;
  let suma = 0, cent = 0, logS = 0, cnt = 0; const pasma = [0, 0, 0, 0, 0];
  const gran = [200, 1000, 4000, 8000, Infinity];
  for (let k = 1; k < N / 2; k++) { const e = bins[k]; suma += e; cent += e * hz(k); if (hz(k) > 100 && hz(k) < 8000) { logS += Math.log(e + 1e-20); cnt++; } pasma[gran.findIndex((g) => hz(k) < g)] += e; }
  let am = 0; for (let k = 1; k < N / 2; k++) if (hz(k) > 100 && hz(k) < 8000) am += bins[k];
  const flat = Math.exp(logS / cnt) / (am / cnt);
  // dominujące szczyty
  const szczyty: [number, number][] = [];
  for (let k = 3; k < N / 2 - 3; k++) if (bins[k] > bins[k - 1] && bins[k] > bins[k + 1] && bins[k] > bins[k - 2] && bins[k] > bins[k + 2]) szczyty.push([hz(k), bins[k]]);
  szczyty.sort((a, b) => b[1] - a[1]);
  return { centroid: cent / suma, pasma: pasma.map((p) => (100 * p) / suma), flat, szczyty: szczyty.slice(0, 5).map(([f]) => Math.round(f)) };
}
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const h = i + k + len / 2, vr = re[h] * cr - im[h] * ci, vi = re[h] * ci + im[h] * cr; re[h] = re[i + k] - vr; im[h] = im[i + k] - vi; re[i + k] += vr; im[i + k] += vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
}
const db = (x: number) => (x > 1e-9 ? (20 * Math.log10(x)).toFixed(1) : "-inf");
function obwiednia(x: Float32Array, sr: number, krok = 0.1): string {
  const m = Math.floor(krok * sr), sym = " ▁▂▃▄▅▆▇█"; let out = "";
  let max = 1e-9; const v: number[] = [];
  for (let o = 0; o < x.length; o += m) { let a = 0; for (let i = o; i < Math.min(x.length, o + m); i++) a += x[i] * x[i]; const r = Math.sqrt(a / m); v.push(r); if (r > max) max = r; }
  for (const r of v) { const d = 20 * Math.log10(r / max + 1e-9); out += sym[Math.max(0, Math.min(8, Math.round((d + 48) / 6)))]; }
  return out;
}
function raport(nazwa: string, s: Stereo, ms: number) {
  const mono = new Float32Array(s.l.length); let pk = 0, sq = 0;
  for (let i = 0; i < mono.length; i++) { mono[i] = (s.l[i] + s.r[i]) / 2; pk = Math.max(pk, Math.abs(s.l[i]), Math.abs(s.r[i])); sq += mono[i] * mono[i]; }
  let kor = 0, el = 0, er = 0; for (let i = 0; i < s.l.length; i++) { kor += s.l[i] * s.r[i]; el += s.l[i] ** 2; er += s.r[i] ** 2; }
  const w = widmo(mono, s.sr);
  console.log(`\n■ ${nazwa}  (${(s.l.length / s.sr).toFixed(2)} s, render ${ms} ms)`);
  console.log(`  szczyt ${db(pk)} dBFS · RMS ${db(Math.sqrt(sq / mono.length))} dBFS · korelacja L/P ${(kor / Math.sqrt(el * er + 1e-20)).toFixed(2)}`);
  if (w) console.log(`  centroid ${Math.round(w.centroid)} Hz · płaskość ${w.flat.toFixed(3)} · pasma <200/200–1k/1–4k/4–8k/>8k: ${w.pasma.map((p) => p.toFixed(0) + "%").join(" / ")} · szczyty ${w.szczyty.join(", ")} Hz`);
  console.log(`  obwiednia (0,1 s/znak): ${obwiednia(mono, s.sr, s.l.length / s.sr > 8 ? 0.25 : 0.05)}`);
}
function zapisz(nazwa: string, s: Stereo, ms: number) { writeFileSync(join(OUT, `${nazwa}.wav`), doWav(s)); raport(nazwa, s, ms); }

// —— stadiony ——
const BKLASA = profilStadionu({ klucz: "LZS Orzeł Wólka Dolna", pojemnosc: 300, poziom: 8, nazwaKlubu: "LZS Orzeł Wólka Dolna", miasto: "Wólka Dolna", miesiac: 5 });
const OKREGOWKA = profilStadionu({ klucz: "KS Sokół Wąchock", pojemnosc: 1500, poziom: 6, nazwaKlubu: "KS Sokół Wąchock", mlyn: true, zapal: 0.25 });
const EKSTRA = profilStadionu({ klucz: "Lech Poznań", pojemnosc: 42000, poziom: 1, zadaszenie: "pelne", konstrukcja: "zelbetowa", nazwaKlubu: "Lech Poznań", mlyn: true, zapal: 0.85 });
for (const [n, p] of [["B-klasa", BKLASA], ["okręgówka", OKREGOWKA], ["Ekstraklasa", EKSTRA]] as const) console.log(`${n}: rt60 pusty ${p.rt60Pusty.toFixed(2)} s, echo ${(p.echo.t * 1000).toFixed(0)} ms ×${p.echo.powt} g=${p.echo.g.toFixed(2)}, dach ${p.dach.toFixed(2)}, młyn ${p.mlyn.toFixed(2)}, bęben ${p.beben}, tempo ${p.tempo}, słupek ${p.slupekStal ? "stal" : "alu"}`);

const proby: [string, () => Stereo][] = [];
const efekt = (nazwa: string, typ: TypZdarzenia, par: ParametryZdarzenia, p = EKSTRA, widzow = 0, licznik = 0) => proby.push([nazwa, () => { const w = wygeneruj(typ, { odleglosc: 2, x: 0, ...par }, p, widzow, licznik, SR); return normalizuj(w.s, 0.8); }]);
efekt("e_gwizdek_krotki", "gwizdek", { rodzaj: "krotki" });
efekt("e_gwizdek_przewinienie", "gwizdek", { rodzaj: "przewinienie" }, EKSTRA, 0, 3);
efekt("e_gwizdek_dlugi", "gwizdek", { rodzaj: "dlugi" });
efekt("e_gwizdek_potrojny", "gwizdek", { rodzaj: "potrojny" });
efekt("e_kopniecie_strzal", "kopniecie", { rodzaj: "strzal", sila: 1 });
efekt("e_kopniecie_podanie", "kopniecie", { rodzaj: "podanie", sila: 0.5 });
efekt("e_glowka", "kopniecie", { rodzaj: "glowka", sila: 0.7 });
efekt("e_slupek_alu", "odbicie", { powierzchnia: "slupek", sila: 1 });
efekt("e_slupek_stal_bklasa", "odbicie", { powierzchnia: "slupek", sila: 1 }, { ...BKLASA, slupekStal: true });
efekt("e_siatka", "odbicie", { powierzchnia: "siatka", sila: 1 });
efekt("e_murawa", "odbicie", { powierzchnia: "murawa", sila: 0.8 });
efekt("e_sztuczna", "odbicie", { powierzchnia: "sztuczna", sila: 0.8 });
efekt("e_rekawice", "odbicie", { powierzchnia: "rekawice", sila: 0.9 });
efekt("e_okrzyk_zawodnika", "okrzykZawodnika", { tekst: "graj", klucz: "z1" });
efekt("e_okrzyk_zawodnika2", "okrzykZawodnika", { tekst: "Kowalski, tutaj!", klucz: "z2" });
efekt("e_okrzyk_trenera", "okrzykTrenera", { tekst: "wyżej, przesuń się", klucz: "t1" });
efekt("e_okrzyk_bramkarza", "okrzykBramkarza", { tekst: "moja", klucz: "b1" });
efekt("e_beben", "beben", { sila: 1 });
efekt("t_oklaski_bklasa", "oklaski", { sila: 1, udzial: 1 }, BKLASA, 40);
efekt("t_oklaski_ekstra", "oklaski", { sila: 1 }, EKSTRA, 30000);
efekt("t_gwizdy_ekstra", "gwizdy", { sila: 1 }, EKSTRA, 30000);
efekt("t_jek_ekstra", "pudlo", { sila: 1 }, EKSTRA, 30000);
efekt("t_uuu_ekstra", "uuu", { sila: 1 }, EKSTRA, 30000);
efekt("t_gol_ekstra", "gol", { sila: 1 }, EKSTRA, 30000);
efekt("t_gol_bklasa", "gol", { sila: 1 }, BKLASA, 45);
efekt("t_doping_ekstra", "doping", { tekst: "Lech Poznań", szablon: 0, powtorzen: 2 }, EKSTRA, 30000);
efekt("t_doping_okregowka", "doping", { tekst: "KS Sokół Wąchock", szablon: 1, powtorzen: 2 }, OKREGOWKA, 500);
efekt("t_doping_przyspiewka", "doping", { tekst: "Lech Poznań", przyspiewka: "Lech Poznań, zawsze z Tobą", powtorzen: 2 }, EKSTRA, 30000);
proby.push(["p_deszcz", () => normalizuj(deszcz(0.7, 0.8, 6, new Los("d"), SR), 0.7)]);
proby.push(["p_wiatr", () => normalizuj(wiatr(1, 8, new Los("w"), SR), 0.7)]);

const scena = (nazwa: string, sc: Scena) => proby.push([nazwa, () => renderujScene(sc, SR)]);
const mecz = (t0: number): Scena["zdarzenia"] => [
  { t: t0 + 0.2, typ: "kopniecie", p: { rodzaj: "podanie", sila: 0.5, x: -0.3, odleglosc: 25 } },
  { t: t0 + 1.4, typ: "okrzykZawodnika", p: { x: 0.2 } },
  { t: t0 + 1.9, typ: "kopniecie", p: { rodzaj: "podanie", sila: 0.6, x: 0.2, odleglosc: 22 } },
  { t: t0 + 2.6, typ: "odbicie", p: { powierzchnia: "murawa", sila: 0.4, x: 0.3 } },
  { t: t0 + 3.4, typ: "okrzykTrenera", p: { x: -0.5 } },
  { t: t0 + 4.2, typ: "kopniecie", p: { rodzaj: "strzal", sila: 1, x: 0.5, odleglosc: 30 } },
  { t: t0 + 4.25, typ: "uuu" },
  { t: t0 + 4.65, typ: "odbicie", p: { powierzchnia: "slupek", sila: 1, x: 0.7, odleglosc: 40 } },
  { t: t0 + 4.9, typ: "pudlo" },
];
scena("s_bklasa_mecz", { profil: BKLASA, widzow: 60, emocja: 0.25, sek: 16, zdarzenia: [{ t: 0.5, typ: "gwizdek", p: { rodzaj: "krotki" } }, ...mecz(1.5), { t: 9, typ: "okrzykKibica" }, { t: 11.5, typ: "gwizdek", p: { rodzaj: "przewinienie" } }, { t: 12.4, typ: "okrzykKibica" }] });
scena("s_bklasa_gol", { profil: BKLASA, widzow: 60, emocja: 0.4, sek: 12, zdarzenia: [{ t: 0.8, typ: "kopniecie", p: { rodzaj: "strzal", sila: 1, x: 0.4 } }, { t: 1.2, typ: "odbicie", p: { powierzchnia: "siatka", x: 0.5, odleglosc: 35 } }, { t: 1.3, typ: "gol", p: { udzial: 0.9 } }, { t: 1.9, typ: "gwizdek", p: { rodzaj: "krotki" } }] });
scena("s_pusty_duzy_stadion", { profil: EKSTRA, widzow: 0, emocja: 0, sek: 12, zdarzenia: [{ t: 0.5, typ: "gwizdek", p: { rodzaj: "krotki" } }, ...mecz(1.5).filter((z) => z.typ !== "uuu" && z.typ !== "pudlo")] });
scena("s_ekstra_mecz", { profil: EKSTRA, widzow: 38000, emocja: 0.45, sek: 16, zdarzenia: [...mecz(1), { t: 9, typ: "gwizdy" }, { t: 9.1, typ: "gwizdek", p: { rodzaj: "przewinienie" } }] });
scena("s_ekstra_gol", { profil: EKSTRA, widzow: 38000, emocja: 0.6, sek: 14, zdarzenia: [{ t: 1.0, typ: "kopniecie", p: { rodzaj: "strzal", sila: 1, x: 0.4 } }, { t: 1.05, typ: "uuu" }, { t: 1.4, typ: "odbicie", p: { powierzchnia: "siatka", x: 0.5, odleglosc: 40 } }, { t: 1.45, typ: "gol" }, { t: 2.2, typ: "gwizdek", p: { rodzaj: "krotki" } }, { t: 7.5, typ: "doping", p: { tekst: "Lech Poznań", szablon: 3, powtorzen: 1 } }] });
scena("s_okregowka_deszcz", { profil: OKREGOWKA, widzow: 400, emocja: 0.3, pogoda: "deszcz", sek: 12, zdarzenia: mecz(2) });
scena("s_bklasa_wiatr", { profil: BKLASA, widzow: 35, emocja: 0.2, pogoda: "wiatr", sek: 12, zdarzenia: mecz(2) });
scena("s_ekstra_koniec", { profil: EKSTRA, widzow: 38000, emocja: 0.7, sek: 10, zdarzenia: [{ t: 0.5, typ: "gwizdek", p: { rodzaj: "potrojny" } }, { t: 2.5, typ: "oklaski", p: { sek: 6 } }] });

for (const [n, f] of proby) { if (FILTR && !n.includes(FILTR)) continue; const t = Date.now(); const s = f(); zapisz(n, s, Date.now() - t); }
void dodajMono; void nowyStereo;
