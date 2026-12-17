// Skaner twarzy — wynik (kształt + kolory) → wartości edytora wyglądu (te same klucze co suwaki kreatora: engine/wygladOsoby,
// ui/zawodnik/wygladSchemat). Zapis gry dostaje tylko te liczby — nigdy zdjęcie.
import { KALIBRACJA, type Kalibracja } from "./kalibracja";
import { dE, lab, type KoloryTwarzy, type RGB } from "./kolory";
import type { WynikDopasowania } from "./dopasowanie";

const kl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const r2 = (x: number) => Math.round(x * 100) / 100;

/** Najbliższy pomiar kalibracji (Lab) — indeks palety. */
function wybor(c: RGB, tab: RGB[], wL = 1): { i: number; d: number } {
  const a = lab(c); let i = 0, d = Infinity; tab.forEach((x, k) => { const e = dE(a, lab(x), wL); if (e < d) { d = e; i = k; } }); return { i, d };
}
/** Karnacja ciągła 0..7,4: rzut na łamaną kalibracji skóry (jasność waży najwięcej). */
function karnacja(c: RGB, tab: RGB[]): number {
  const a = lab(c); let best = 0, bd = Infinity;
  for (let t = 0; t <= 7.4 + 1e-9; t += 0.05) {
    const i = Math.min(6, Math.floor(t)), f = Math.min(1.4, t - i);
    const x: RGB = [0, 1, 2].map((j) => tab[i][j] + (tab[i + 1][j] - tab[i][j]) * f) as RGB;
    const e = dE(a, lab(x), 1.3); if (e < bd) { bd = e; best = t; }
  }
  return Math.round(best * 10) / 10;
}

export interface WygladZeSkanu {
  /** wartości pól edytora (m_<morf>, karnacja, kolorOczu, fryzura…) */ v: Record<string, number>;
  /** co skaner ustawił (dla gracza) */ opisy: string[];
}

/** Kształt (dopasowanie) + kolory → pola edytora. `kal` — kalibracja (domyślnie z testera). */
export function wygladZeSkanu(ks: WynikDopasowania | null, k: KoloryTwarzy | null, kal: Kalibracja = KALIBRACJA): WygladZeSkanu {
  const v: Record<string, number> = {}; const opisy: string[] = [];
  if (ks) {
    for (const [m, x] of Object.entries(ks.morfy)) v["m_" + m] = r2(x);
    v.ksztaltGlowy = 0; // kształt głowy wprost z morfów (bez gotowego przyrostu)
    const zmierzone = Object.values(ks.pewnosc).filter((p) => p >= 0.15).length;
    opisy.push(`Kształt twarzy: ${zmierzone} proporcji zmierzonych ${ks.pozy.length > 1 ? "na dwóch zdjęciach" : "na zdjęciu"} (głowa, oczy, usta, broda). Drobne rysy nosa i profilu są przeciętne — popraw je suwakami.`);
  }
  if (k) {
    if (k.skora) {
      const t = karnacja(k.skora, kal.skora); v.karnacja = t;
      // odcień: stosunek czerwieni i błękitu do zieleni względem najbliższej karnacji
      const i = Math.min(7, Math.round(t)), ref = kal.skora[i];
      const rg = k.skora[0] / Math.max(1e-3, k.skora[1]) - ref[0] / ref[1], bg = k.skora[2] / Math.max(1e-3, k.skora[1]) - ref[2] / ref[1];
      v.odcien = bg < -0.035 && rg < 0.02 ? 2 : rg > 0.03 ? 1 : 0;
      opisy.push("Karnacja i odcień skóry z policzków i czoła (z korektą światła).");
    }
    if (k.oczy) { v.kolorOczu = wybor(k.oczy, kal.oczy, 0.7).i; opisy.push("Kolor oczu z tęczówek."); }
    // włosy: kolor, pokrycie (łysy/ogolony), objętość i długość → fryzura edytora
    if (k.wlosy && k.pokrycieWlosow > 0.25) {
      v.kolorWlosow = wybor(k.wlosy, kal.wlosy, 1.2).i;
      const obj = k.objetosc, boki = k.boki;
      // fryzura ostrożnie: ze zdjęcia z przodu pewne są tylko „krótkie / maszynka / długie po bokach”; długie tylko, gdy włosy
      // wyraźnie różnią się od skóry (inaczej ciemna skóra przy policzkach wygląda jak włosy) — resztę gracz wybiera sam
      const odSkory = k.skora ? dE(lab(k.wlosy), lab(k.skora)) : 0;
      v.fryzura = k.pokrycieWlosow < 0.45 ? 1 : boki > 0.8 && obj > 0.12 && odSkory > 25 ? 6 : 0;
      v.dlugosc = r2(v.fryzura === 6 ? kl(1.4 + obj * 4, 1.4, 3) : kl(0.8 + obj * 3, 0.5, 1.4));
      v.linia = Math.round(kl((k.liniaWlosow - kal.linia0) / kal.liniaNaJedn, -0.03, 0.08) * 200) / 200;
      v.opaskaWlosy = 0; // sprzęt meczowy to nie twarz
      opisy.push("Kolor włosów, linia włosów i przybliżona fryzura (fryzurę najlepiej poprawić ręcznie).");
    } else if (k.skora) { v.fryzura = 2; v.dlugosc = 0; opisy.push("Głowa ogolona lub bardzo krótkie włosy."); }
    // brwi
    if (k.brwiGrubosc > 0) {
      const [a, b] = kal.brwiGrub; v.brwiGrub = r2(kl(0.25 + ((k.brwiGrubosc - a) / Math.max(1e-6, b - a)) * 1.1, 0.25, 1.35));
      v.brwiGest = r2(kl(0.4 + k.brwiGestosc * 0.9, 0.4, 1));
      v.brwiLuk = 0; v.brwiKat = 0; // kształt brwi niesie siatka (morfy brwi_*) — malowanie bez dodatkowego łuku
    }
    // zarost: ciemnienie obszarów ponad tło (cień pod wargą i brodą jest też u gładko ogolonych)
    const z = k.zarost, tl = kal.zarostTlo, pe = kal.zarostPelny;
    const n = (x: number, i: number) => kl((x - tl[i]) / Math.max(1e-6, pe[i] - tl[i]), 0, 1.2);
    const w = n(z.warga, 0), b = n(z.broda, 1), zu = n(z.zuchwa, 2);
    const sila = Math.max(w, b, zu);
    let typ = 0;
    if (sila < 0.18) typ = 0;
    else if (zu > 0.55 && b > 0.5) typ = 3;
    else if (zu > 0.3 && b > 0.3 && w > 0.25) typ = sila > 0.45 ? 2 : 1;
    else if (b > 0.4 && w > 0.3 && zu < 0.3) typ = 4;
    else if (w > 0.4 && b < 0.3 && zu < 0.3) typ = (b + zu) / 2 > 0.15 ? 5 : 6;
    else typ = 1;
    v.zarost = typ; v.zarostGest = r2(kl(0.25 + sila * 0.7, 0, 1));
    opisy.push(["Bez zarostu.", "Zarost kilkudniowy.", "Krótka broda.", "Pełna broda.", "Kozia bródka.", "Wąsy z zarostem.", "Wąsy."][typ]);
  }
  return { v, opisy };
}
