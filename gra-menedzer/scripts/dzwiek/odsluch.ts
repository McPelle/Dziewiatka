// Krótkie próbki do odsłuchu (najważniejsze dźwięki meczu, z pogłosem stadionu) — WAV 44,1 kHz.
// Uruchom: npx tsx scripts/dzwiek/odsluch.ts <katalog>
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { doWav, renderujScene, type Scena } from "../../src/ui/dzwiek/mikser";
import { profilStadionu } from "../../src/ui/dzwiek/profil";

const OUT = process.argv[2] ?? "odsluch", SR = 44100;
mkdirSync(OUT, { recursive: true });
const BKL = profilStadionu({ klucz: "LZS Orzeł Wólka Dolna", pojemnosc: 300, poziom: 8, nazwaKlubu: "LZS Orzeł Wólka Dolna", miesiac: 5 });
const OKR = profilStadionu({ klucz: "KS Sokół Wąchock", pojemnosc: 1500, poziom: 6, nazwaKlubu: "KS Sokół Wąchock", mlyn: true, zapal: 0.25 });
const EKS = profilStadionu({ klucz: "Lech Poznań", pojemnosc: 42000, poziom: 1, zadaszenie: "pelne", konstrukcja: "zelbetowa", nazwaKlubu: "Lech Poznań", mlyn: true, zapal: 0.85 });
const sc = (profil: Scena["profil"], widzow: number, emocja: number, sek: number, zdarzenia: Scena["zdarzenia"], pogoda?: Scena["pogoda"], bezGwaru = false): Scena => ({ profil, widzow, emocja, sek, zdarzenia, pogoda, bezGwaru });
const PROBY: [string, Scena][] = [
  ["01_gwizdek_faul_bklasa", sc(BKL, 0, 0, 2.5, [{ t: 0.2, typ: "gwizdek", p: { rodzaj: "przewinienie", odleglosc: 12 } }])],
  ["02_gwizdek_koniec_meczu_ekstraklasa", sc(EKS, 0, 0, 6, [{ t: 0.2, typ: "gwizdek", p: { rodzaj: "potrojny", odleglosc: 15 } }], undefined, true)],
  ["03_tlo_bklasa_60_widzow", sc(BKL, 60, 0.25, 12, [{ t: 2, typ: "kopniecie", p: { rodzaj: "podanie", sila: 0.6, x: -0.3 } }, { t: 3.5, typ: "okrzykZawodnika", p: { x: 0.3 } }, { t: 4.1, typ: "kopniecie", p: { rodzaj: "podanie", sila: 0.6, x: 0.3 } }, { t: 7, typ: "okrzykKibica" }, { t: 9, typ: "okrzykTrenera", p: { x: -0.6 } }])],
  ["04_gol_ekstraklasa_38_tys", sc(EKS, 38000, 0.5, 10, [{ t: 1.0, typ: "kopniecie", p: { rodzaj: "strzal", sila: 1, x: 0.4 } }, { t: 1.05, typ: "uuu" }, { t: 1.35, typ: "odbicie", p: { powierzchnia: "siatka", x: 0.5, odleglosc: 40 } }, { t: 1.4, typ: "gol" }, { t: 2.2, typ: "gwizdek", p: { rodzaj: "krotki" } }])],
  ["05_gol_bklasa", sc(BKL, 60, 0.4, 7, [{ t: 0.6, typ: "kopniecie", p: { rodzaj: "strzal", sila: 1, x: 0.4 } }, { t: 0.95, typ: "odbicie", p: { powierzchnia: "siatka", x: 0.5, odleglosc: 35 } }, { t: 1.0, typ: "gol" }])],
  ["06_slupek_i_jek_ekstraklasa", sc(EKS, 38000, 0.5, 6, [{ t: 0.8, typ: "kopniecie", p: { rodzaj: "strzal", sila: 1, x: 0.5 } }, { t: 0.85, typ: "uuu" }, { t: 1.15, typ: "odbicie", p: { powierzchnia: "slupek", sila: 1, x: 0.6, odleglosc: 35 } }, { t: 1.4, typ: "pudlo" }])],
  ["07_slupek_stalowy_bklasa", sc({ ...BKL, slupekStal: true }, 30, 0.2, 5, [{ t: 0.5, typ: "kopniecie", p: { rodzaj: "strzal", sila: 1, x: 0.3 } }, { t: 0.8, typ: "odbicie", p: { powierzchnia: "slupek", sila: 1, x: 0.4, odleglosc: 25 } }, { t: 1.5, typ: "pudlo" }])],
  ["08_doping_mlyn_ekstraklasa", sc(EKS, 38000, 0.6, 11, [{ t: 0.3, typ: "doping", p: { tekst: "Lech Poznań", szablon: 0, powtorzen: 2 } }])],
  ["09_doping_okregowka", sc(OKR, 500, 0.5, 12, [{ t: 0.3, typ: "doping", p: { tekst: "KS Sokół Wąchock", szablon: 1, powtorzen: 2 } }])],
  ["10_pusty_stadion_echo", sc(EKS, 0, 0, 8, [{ t: 0.3, typ: "gwizdek", p: { rodzaj: "krotki" } }, { t: 1.5, typ: "kopniecie", p: { rodzaj: "wybicie", sila: 1, x: -0.4 } }, { t: 3, typ: "okrzykTrenera", p: { tekst: "wyżej, przesuń się", x: -0.6 } }, { t: 5, typ: "okrzykBramkarza", p: { tekst: "moja", x: 0.6 } }], undefined, true)],
  ["11_deszcz_okregowka", sc(OKR, 400, 0.3, 9, [{ t: 2, typ: "gwizdek", p: { rodzaj: "krotki" } }, { t: 4, typ: "kopniecie", p: { rodzaj: "podanie", sila: 0.6 } }], "deszcz")],
];
for (const [n, s] of PROBY) { const t = Date.now(); writeFileSync(join(OUT, `odsluch_${n}.wav`), doWav(renderujScene(s, SR))); console.log(`odsluch_${n}.wav (${s.sek} s, ${Date.now() - t} ms)`); }
