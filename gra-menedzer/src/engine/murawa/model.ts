// Murawa — model dnia (CZYSTY: bez StanGry; ten sam model liczy grę i tester scripts/murawa).
// Biologia trawy chłodnego klimatu: wzrost zależny od temperatury gleby, wody, azotu i światła (pora roku, zachmurzenie,
// cień trybun, lampy), regeneracja ubytków (rozłogi wiechliny, dosiewka życicy, darń z rolek), filc, zbicie, równość,
// choroby (pleśń śniegowa / fuzarioza, czerwona nitkowatość, rdza, plamistość dolarowa, zgorzel), mróz, śnieg, susza,
// zalanie, kretowiska i chwasty; zużycie w siatce 12×8 (pola bramkowe, środek, linie sędziów asystentów);
// zabiegi wykonywane automatycznie przez greenkeepera wg planu gracza; podgrzewanie i lampy z kosztem energii.
import { CHOROBY, MIESZANKI, PLAN_NAWADNIANIA, PLAN_NAWOZENIA, SKALA_SZCZEBLA, ZABIEGI, ZRODLA_CIEPLA, cechyMieszanki, HYBRYDY, powierzchnia, wysokoscSzczebla } from "./dane";
import type { Choroba, KontekstMurawy, PogodaMurawy, RodzajZabiegu, StanMurawy, ZdarzenieMurawy } from "./typy";

export const NX = 12, NY = 8;
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** hasz 0..1 (deterministyczny los dnia) */
export function u(z: number, ...k: number[]): number {
  let h = (z ^ 0x9e3779b9) >>> 0;
  for (const x of k) { h ^= Math.imul((x | 0) + 0x7f4a7c15, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16; }
  return (h >>> 0) / 4294967296;
}

/** Waga zużycia komórki (środek komórki w układzie −1..1): pola bramkowe, karne, środek, korytarz, linie asystentów. */
export function wagaStrefy(i: number, j: number): number {
  const x = ((i + 0.5) / NX) * 2 - 1, y = ((j + 0.5) / NY) * 2 - 1, ax = Math.abs(x), ay = Math.abs(y);
  if (ax > 0.82 && ay < 0.3) return 1;            // pola bramkowe — bramkarze, stałe fragmenty
  if (ax > 0.66 && ay < 0.6) return 0.62;          // pola karne
  if (Math.hypot(x * 1.55, y) < 0.3) return 0.58;  // koło środkowe — wznowienia, środek pola
  if (ay > 0.86 && Math.sign(x) === Math.sign(y)) return 0.5; // ścieżki sędziów asystentów (każdy na swojej połowie)
  if (ay < 0.36) return 0.45;                      // korytarz środkowy
  return 0.24;
}
export const WAGI = Array.from({ length: NX * NY }, (_, k) => wagaStrefy(k % NX, Math.floor(k / NX)));
export const nowaMapa = (v = 0.96) => Array.from({ length: NX * NY }, () => v);
export const sredniaMapy = (m: number[]) => m.reduce((a, b) => a + b, 0) / Math.max(1, m.length);
/** średnia pól bramkowych (najsłabsze miejsca) */
export const bramkoweMapy = (m: number[]) => { let s = 0, n = 0; m.forEach((v, k) => { if (WAGI[k] >= 1) { s += v; n++; } }); return n ? s / n : sredniaMapy(m); };

/** Docelowa wysokość koszenia z ograniczeniem sprzętu (rotacyjna nie zejdzie poniżej ~30 mm). */
export function minWysokoscSprzetu(st: StanMurawy): number {
  return st.sprzet.bebnowaTrojka != null || st.sprzet.bebnowaReczna != null ? 20 : st.sprzet.rotacyjna != null || st.sprzet.traktorek != null ? 30 : 40;
}
export const docelowaWysokosc = (st: StanMurawy) => Math.max(st.koszenie.wysokoscMm, minWysokoscSprzetu(st));
/** Ile koszeń w tygodniu da się zrobić (ludzie i maszyny). */
export function maxKoszenTydzien(st: StanMurawy, poziom: number): number {
  const ludzie = (st.greenkeeper ? 1 : 0) + st.ludzie.length;
  const bebn = st.sprzet.bebnowaTrojka != null ? 7 : st.sprzet.bebnowaReczna != null ? 4 : st.sprzet.rotacyjna != null || st.sprzet.traktorek != null ? 3 : 1;
  const r = ludzie >= 3 ? bebn : ludzie >= 1 ? Math.min(bebn, poziom <= 4 ? 5 : 3) : poziom >= 7 ? 0.5 : 1;
  return Math.max(0.5, r);
}
/** Siła greenkeepera 0..1 (umiejętności 1–20; brak = działacze społecznie). */
export function siłaGreenkeepera(st: StanMurawy, co: "agronomia" | "koszenie" | "maszyny" | "organizacja" | "zima" = "agronomia"): number {
  const g = st.greenkeeper; if (!g) return 0.25;
  return cl((g.um[co] - 1) / 19, 0, 1) * 0.85 + (g.etat === "etat" ? 0.15 : g.etat === "pol" ? 0.08 : 0.03);
}

/** Światło dnia (0..1) wg miesiąca — długość dnia i wysokość słońca w Polsce. */
const SWIATLO = [0.28, 0.4, 0.62, 0.82, 0.98, 1, 1, 0.92, 0.74, 0.52, 0.34, 0.24];

export interface WynikDnia { zd: ZdarzenieMurawy[]; koszt: number; pozycje: Record<string, number>; wzrost: number; podgrzewanie: number; kWh: number }

/** Czy podgrzewanie dziś pracuje (tryb automatyczny: mróz w gruncie, śnieg, przymrozek, zbliżający się mecz zimą). */
export function podgrzewanieWlaczone(st: StanMurawy, p: PogodaMurawy, meczZa: number): boolean {
  const pg = st.podgrzewanie; if (!pg.jest || pg.tryb === "wyl") return false;
  const okres = p.mies >= 10 || p.mies <= 2;
  if (pg.tryb === "stale") return okres || p.tMin < 0;
  return p.tMin < 1.5 || p.mrozGleby < -1 || p.pokrywa > 0 || p.swiezySnieg > 0 || (meczZa <= 3 && p.tSr < 6) || (okres && p.tSr < 4);
}
/** Energia podgrzewania (kWh na dobę) — strata ciepła z płyty proporcjonalna do różnicy temperatur. */
export function energiaPodgrzewania(st: StanMurawy, p: PogodaMurawy): number {
  const A = powierzchnia(st.wymiary.dl, st.wymiary.sz) * (st.podgrzewanie.rozgrzewka ? 1.06 : 1);
  const dT = Math.max(0, 7 - p.tSr) + 1.5 + (p.swiezySnieg > 0 ? 2.5 : 0) + p.wiatr / 25;
  return A * 0.0042 * dT * 24 * (st.plandekaNa ? 0.7 : 1);
}
export function kosztEnergii(st: StanMurawy, kWh: number, p: PogodaMurawy): number {
  const z = ZRODLA_CIEPLA[st.podgrzewanie.zrodlo] ?? ZRODLA_CIEPLA.gaz;
  const spr = st.podgrzewanie.zrodlo === "pompa" ? z.sprawnosc * (p.tSr < -5 ? 0.72 : p.tSr < 0 ? 0.85 : 1) : z.sprawnosc;
  return (kWh / spr) * z.zlKWh;
}

/** Jakość murawy 0–100 (to, co widzi sędzia: pokrycie, równość, kolor, wysokość, choroby, śnieg, woda). */
export function jakoscMurawy(st: StanMurawy, poziom = 1): number {
  if (st.nawierzchnia === "sztuczna") {
    const wiek = Math.max(0, (st.pamiec.ostatniNr - st.polozona) / 365);
    let j = 93 - wiek * 3.2 - (1 - st.rownosc) * 25 - st.snieg * 3 - (st.lod ? 30 : 0) - (st.certyfikat && st.certyfikat.doNr < st.pamiec.ostatniNr ? 6 : 0);
    if (st.zamarznieta) j -= 8;
    return Math.round(cl(j, 0, 100));
  }
  const pokr = sredniaMapy(st.mapa) * st.gestosc, br = bramkoweMapy(st.mapa) * st.gestosc;
  const cel = docelowaWysokosc(st), odch = Math.min(1, Math.abs(st.wysokosc - cel) / cel);
  let j = 100 * (0.4 * pokr + 0.12 * br + 0.15 * st.rownosc + 0.1 * st.kolor + 0.08 * (1 - odch) + 0.15 * (1 - st.zbicie));
  j -= (st.choroba?.nasilenie ?? 0) * 26 + st.mrozUszk * 22 + Math.min(18, st.snieg * 3) + st.zalanie * 22 + Math.min(14, st.kretowiska * 1.1) + st.chwasty * 9 + st.stres * 12 + (st.zamarznieta ? 9 : 0) + (st.lod ? 20 : 0);
  if (st.darn != null && st.pamiec.ostatniNr - st.darn < 14) j -= 4; // świeża darń — szwy widoczne, rolki „pływają”
  j += poziom <= 2 ? 1 : 0;
  return Math.round(cl(j, 0, 100));
}
/** Ocena przygotowania boiska w skali 1–6 (jak w sprawozdaniach sędziów szczebla centralnego). */
export function ocenaZJakosci(j: number, los: number): number {
  return Math.round(cl(0.8 + j * 0.049 + (los - 0.5) * 0.7, 1, 6) * 2) / 2;
}
export function slowoJakosci(j: number): string {
  return j >= 92 ? "jak stół bilardowy" : j >= 84 ? "bardzo dobra" : j >= 74 ? "dobra" : j >= 62 ? "przeciętna" : j >= 48 ? "słaba" : j >= 34 ? "zniszczona" : "kartoflisko";
}

/** Zużycie płyty: mecz (siła 1 = 90 minut ligi), trening, impreza. Zwraca średni ubytek. */
export function zuzyj(st: StanMurawy, sila: number, rodzaj: "mecz" | "trening" | "impreza", p: PogodaMurawy, ziarno: number, ochrona = false): number {
  if (sila <= 0) return 0;
  const stab = st.nawierzchnia === "hybrydowa" ? (HYBRYDY[st.hybryda ?? "wszywana"]?.stabilnosc ?? 0.3) : st.nawierzchnia === "sztuczna" ? 0.85 : 0;
  const cechy = cechyMieszanki(st.mieszanka);
  const mokro = st.wilgoc > 0.7 ? 1 + (st.wilgoc - 0.7) * 3.2 : 1;
  const mroz = st.zamarznieta || (p.tMin < -2 && st.nawierzchnia !== "sztuczna") ? 1.5 : 1;
  const swieza = st.darn != null && p.nr - st.darn < 18 ? 1.8 : 1;
  const korzenie = st.korzenie < 40 ? 1.25 : st.korzenie > 90 ? 0.88 : 1;
  const baza = rodzaj === "mecz" ? 0.085 : rodzaj === "trening" ? 0.022 : ochrona ? 0.16 : 0.42;
  let suma = 0;
  for (let k = 0; k < st.mapa.length; k++) {
    const w = rodzaj === "impreza" ? 0.6 + 0.4 * (1 - Math.abs(((k % NX) + 0.5) / NX * 2 - 1)) : rodzaj === "trening" ? 0.35 + 0.65 * WAGI[k] : WAGI[k];
    const ub = baza * sila * w * (1 - stab) * mokro * mroz * swieza * korzenie * (1.1 - cechy.odpornosc * 0.35) * (0.75 + 0.5 * u(ziarno, p.nr, k, 7));
    const przed = st.mapa[k];
    st.mapa[k] = cl(przed - ub * (0.45 + 0.55 * przed), 0, 1);
    suma += przed - st.mapa[k];
  }
  if (rodzaj !== "trening") st.zbicie = cl(st.zbicie + 0.018 * sila * mokro * (rodzaj === "impreza" ? 4 : 1));
  if (mokro > 1.3 && rodzaj === "mecz") st.rownosc = cl(st.rownosc - 0.012 * sila * mokro);
  if (mroz > 1 && rodzaj === "mecz" && st.nawierzchnia !== "sztuczna") st.mrozUszk = cl(st.mrozUszk + 0.08 * (1.15 - cechy.zima));
  return suma / st.mapa.length;
}

/** Wpis zabiegu: koszt materiałów skalowany powierzchnią i szczeblem. */
export function kosztZabiegu(st: StanMurawy, r: RodzajZabiegu, poziom: number): number {
  const skal = powierzchnia(st.wymiary.dl, st.wymiary.sz) / 8030 * (SKALA_SZCZEBLA[Math.max(0, Math.min(8, poziom - 1))] ?? 0.5);
  return Math.round(ZABIEGI[r].koszt * (r === "wymianaDarni" && st.nawierzchnia === "hybrydowa" ? 2.6 : 1) * (r === "dosiewka" ? (MIESZANKI[st.mieszanka]?.cenaKg ?? 38) / 38 : 1) * skal / 10) * 10;
}

/** Wykonanie zabiegu na stanie (skutki biologiczne). Zwraca opis. */
export function wykonajZabieg(st: StanMurawy, r: RodzajZabiegu, p: PogodaMurawy, poziom: number): string {
  const sg = siłaGreenkeepera(st);
  switch (r) {
    case "koszenie": { const cel = docelowaWysokosc(st), przed = st.wysokosc;
      if (przed > cel * 1.6) { st.gestosc = cl(st.gestosc - 0.02); st.kolor = cl(st.kolor - 0.06); }
      st.wysokosc = cel; return przed > cel * 1.6 ? `skoszono z ${Math.round(przed)} do ${Math.round(cel)} mm — za dużo naraz, trawa zżółkła na końcówkach` : `skoszono do ${Math.round(cel)} mm`; }
    case "nawozenie": st.azot = cl(st.azot + PLAN_NAWOZENIA[st.plan.nawozenie === "brak" ? "standard" : st.plan.nawozenie].dawka * (0.85 + 0.3 * sg)); st.chwasty = cl(st.chwasty - 0.03); return "nawóz rozsiany równo na płycie";
    case "nawadnianie": st.wilgoc = cl(st.wilgoc + 0.22); st.stres = cl(st.stres - 0.1); return "płyta podlana nocą";
    case "polewanie": st.wilgoc = cl(st.wilgoc + 0.06); return "płyta polana równomiernie przed meczem";
    case "wertykulacja": st.filc = Math.max(0, st.filc - 4); st.gestosc = cl(st.gestosc - 0.03 + (p.tSr > 10 ? 0.0 : -0.02)); return "darń nacięta, wyczesano filc";
    case "aeracja": st.zbicie = cl(st.zbicie - (st.sprzet.aeratorGleboki != null ? 0.3 : 0.16)); st.wilgoc = cl(st.wilgoc - 0.05); return st.sprzet.aeratorGleboki != null ? "aeracja głęboka — gleba rozluźniona do 25 cm" : "aeracja szpilkowa";
    case "piaskowanie": st.rownosc = cl(st.rownosc + 0.12); st.podloze.piasek = cl(st.podloze.piasek + 0.01); st.podloze.drenaz = cl(st.podloze.drenaz + 0.006); st.filc = Math.max(0, st.filc - 1.5); return "płyta przesypana piaskiem płukanym";
    case "dosiewka": st.dosiewka = p.nr; return p.tSr < 8 ? "dosiano nasiona — za zimno, kiełkowanie ruszy z ociepleniem" : "dosiew szczelinowy w ubytki";
    case "wymianaDarni": st.mapa = nowaMapa(0.97); st.gestosc = 0.95; st.korzenie = 12; st.darn = p.nr; st.wysokosc = docelowaWysokosc(st) + 8; st.rownosc = 0.9; st.zbicie = 0.08; st.filc = 3; st.choroba = undefined; st.mrozUszk = 0; st.chwasty = 0; st.kretowiska = 0; st.ostatniaWymiana = p.nr; return "nowa darń z rolek na całej płycie";
    case "wymianaBramkowe": for (let k = 0; k < st.mapa.length; k++) if (WAGI[k] >= 0.58) st.mapa[k] = Math.max(st.mapa[k], 0.93); st.darn = st.darn && p.nr - st.darn < 20 ? st.darn : undefined; return "pola bramkowe i środek obłożone świeżą darnią";
    case "oprysk": if (st.choroba) st.choroba.nasilenie *= 0.3; st.ostatniOprysk = p.nr; return st.choroba ? `oprysk przeciw: ${CHOROBY[st.choroba.rodzaj].nazwa}` : "oprysk zapobiegawczy";
    case "walowanie": st.rownosc = cl(st.rownosc + 0.05 + Math.min(0.08, st.kretowiska * 0.008)); st.kretowiska = Math.max(0, st.kretowiska - 3); return "płyta wywałowana";
    case "malowanieLinii": return "linie odmalowane";
    case "plandeka": st.plandekaNa = true; return "płyta przykryta plandekami na noc";
    case "odsniezanie": st.snieg = st.snieg > 8 ? 1 : Math.min(st.snieg, 0.5); return "płyta odśnieżona";
    case "doswietlanie": return "lampy nad płytą przez noc";
    case "regeneracja": for (let k = 0; k < st.mapa.length; k++) st.mapa[k] = cl(st.mapa[k] + 0.12); st.zbicie = cl(st.zbicie - 0.15); st.dosiewka = p.nr; st.azot = cl(st.azot + 0.2); return "regeneracja płyty po imprezie: aeracja, dosiewka, nawóz";
    case "zwalczanieKretow": st.kretowiska = Math.max(0, Math.round(st.kretowiska * 0.4)); return "odstraszacze i łapki żywołowne — krety wyniosły się za ogrodzenie";
    case "logo": return "herb klubu wycięty w kole środkowym";
  }
  void poziom; return "";
}

const MSC = (p: PogodaMurawy) => p.mies;

/**
 * Jeden dzień murawy. `meczZa` — dni do najbliższego meczu na tej płycie (0 = dziś), `plan` steruje automatyką.
 * Zabiegi automatyczne wykonuje greenkeeper (albo działacze), koszty i zdarzenia wracają w wyniku.
 */
export function krokDnia(st: StanMurawy, p: PogodaMurawy, kx: KontekstMurawy, meczZa: number): WynikDnia {
  const zd: ZdarzenieMurawy[] = []; const poz: Record<string, number> = {}; let koszt = 0;
  const wydaj = (klucz: string, zl: number) => { if (zl <= 0) return; koszt += zl; poz[klucz] = (poz[klucz] ?? 0) + zl; };
  const zabieg = (r: RodzajZabiegu, auto = true) => { const zl = kosztZabiegu(st, r, kx.poziom); const opis = wykonajZabieg(st, r, p, kx.poziom); wydaj(r, zl); st.zabiegi.unshift({ nr: p.nr, rodzaj: r, koszt: zl, opis: auto ? opis : opis }); if (st.zabiegi.length > 140) st.zabiegi.length = 140; return opis; };
  const sztuczna = st.nawierzchnia === "sztuczna";
  const cechy = cechyMieszanki(st.mieszanka);
  const m = MSC(p);
  const sg = siłaGreenkeepera(st), sgZ = siłaGreenkeepera(st, "zima");
  st.plandekaNa = false;
  // zaplanowane ręcznie zabiegi na dziś
  for (const z of st.kalendarz) if (z.nr === p.nr && !z.zrobiony) { z.zrobiony = true; const op = zabieg(z.rodzaj, false); zd.push({ kod: "zabieg", tekst: `${ZABIEGI[z.rodzaj].ikona} ${ZABIEGI[z.rodzaj].nazwa[0].toUpperCase()}${ZABIEGI[z.rodzaj].nazwa.slice(1)}: ${op}.` }); }
  st.kalendarz = st.kalendarz.filter((z) => z.nr >= p.nr - 30);

  // —— podgrzewanie, lampy ——
  const grzeje = podgrzewanieWlaczone(st, p, meczZa);
  let kWh = 0, zlGrz = 0;
  if (grzeje) { kWh = energiaPodgrzewania(st, p); zlGrz = kosztEnergii(st, kWh, p); wydaj("podgrzewanie", zlGrz); st.sezonStat.dniPodgrzewania++; }
  const lampyNoc = st.lampy > 0 && !sztuczna && (m >= 9 || m <= 3 || kx.cien > 0.2) && p.tSr > -3;
  if (lampyNoc) wydaj("lampy", st.lampy * 20 * 11 * 0.92);

  // —— temperatura gleby i mróz ——
  const tGleby = grzeje ? Math.max(p.tSr + 2, 7) : p.tSr + (lampyNoc ? 1.2 : 0);
  const zmarz = !grzeje && p.mrozGleby < -6 && p.tMax < 3;
  st.zamarznieta = zmarz;
  st.lod = !grzeje && !sztuczna ? (p.rodzaj === "marznacy" || (p.mrozGleby < -3 && p.opad > 1 && p.tMax < 1.5)) : sztuczna && p.tMin < -1 && p.tMax < 2 && p.opad > 0.5 && p.rodzaj !== "snieg";
  // śnieg na płycie: z generatora pogody (pokrywa), podgrzewanie topi (poza śnieżycą)
  st.snieg = grzeje ? (p.rodzaj === "sniezyca" ? 1.5 : 0) : Math.max(0, p.pokrywa);
  if (!grzeje && p.mrozGleby < -10 && !sztuczna && p.pokrywa < 2) st.mrozUszk = cl(st.mrozUszk + 0.004 * (1 - cechy.zima)); // goły mróz wysusza darń

  // —— woda ——
  const drenaz = st.podloze.drenaz;
  let w = st.wilgoc * 0.55 + p.gleba * 0.45;
  if (w > 0.6) w -= (w - 0.6) * drenaz * 0.6; // drenaż piaskowy odprowadza nadmiar
  if (p.opad > 22 && drenaz < 0.6) { st.zalanie = cl(st.zalanie + (0.6 - drenaz) * (p.opad / 40)); if (st.zalanie > 0.35) zd.push({ kod: "zalanie", tekst: `🌊 Ulewa (${Math.round(p.opad)} mm) — woda stoi na płycie, drenaż nie nadąża.`, waga: 2 }); }
  else st.zalanie = cl(st.zalanie - 0.15 - drenaz * 0.2);
  st.wilgoc = cl(w);
  // nawadnianie wg planu
  const pn = PLAN_NAWADNIANIA[st.plan.nawadnianie];
  const mozePolac = st.podloze.nawadnianie !== "brak" || kx.poziom <= 6;
  if (!sztuczna && pn.prog > 0 && mozePolac && p.tSr > 8 && st.wilgoc < pn.prog && p.opad < 2) {
    const mm = pn.mm * (st.podloze.nawadnianie === "automatyczne" ? 1 : st.podloze.nawadnianie === "waz" ? 0.7 : 0.45);
    st.wilgoc = cl(st.wilgoc + mm / 22); st.stres = cl(st.stres - 0.06);
    wydaj("woda", Math.round(mm * powierzchnia(st.wymiary.dl, st.wymiary.sz) / 1000 * 11));
  }
  // susza i upał
  if (!sztuczna && st.wilgoc < 0.16 && p.tMax > 23) { st.stres = cl(st.stres + 0.035 * (1.1 - cechy.susza)); if (st.stres > 0.4 && u(kx.ziarno, p.nr, 91) < 0.15) zd.push({ kod: "susza", tekst: "🥵 Susza — trawa żółknie, piłka skacze na twardym gruncie.", waga: 1 }); }
  else st.stres = cl(st.stres * 0.93);

  // —— wzrost ——
  const fT = sztuczna ? 0 : tGleby < 5 ? 0 : tGleby < 15 ? (tGleby - 5) / 10 : tGleby <= 23 ? 1 : Math.max(0.12, 1 - (tGleby - 23) / 9);
  const fW = st.wilgoc < 0.22 ? st.wilgoc / 0.22 : st.wilgoc > 0.86 ? 0.7 : 1;
  const fN = 0.45 + 0.6 * st.azot;
  const cien = kx.cien * (1 - cechy.cien * 0.55);
  const fL = cl(SWIATLO[m] * (1 - 0.4 * p.zachm) * (1 - cien * 0.75) + (lampyNoc ? Math.min(0.35, st.lampy * 0.08) * Math.max(cien, 0.4) : 0), 0, 1.1);
  const fH = Math.max(0, 1 - (st.choroba?.nasilenie ?? 0) * 0.55 - st.stres * 0.5 - st.mrozUszk * 0.45 - st.zalanie * 0.5 - st.zbicie * 0.25);
  const wzrostRel = fT * fW * Math.min(1.15, fN) * Math.min(1, fL * 1.25) * fH;
  const wzrostMm = 4.6 * wzrostRel * cechy.tempo;
  st.wysokosc = Math.min(140, st.wysokosc + (sztuczna ? 0 : wzrostMm));
  st.korzenie = cl(st.korzenie + (wzrostRel > 0.2 ? 0.45 * wzrostRel : -0.02) - st.zbicie * 0.05 + (st.wilgoc < 0.35 && wzrostRel > 0.2 ? 0.15 : 0), 5, 160);
  st.filc = Math.min(30, st.filc + 0.03 * wzrostRel * (st.azot > 0.7 ? 1.4 : 1));
  // azot: zużywa go rosnąca trawa, wypłukuje deszcz
  st.azot = cl(st.azot - 0.004 - 0.012 * wzrostRel - (p.opad > 15 ? 0.015 : 0));
  if (st.azot < 0.22 && fT > 0) st.azot = cl(st.azot + 0.006); // mineralizacja próchnicy i skoszona trawa zostawiana na płycie
  st.kolor = cl(st.kolor + ((0.35 + 0.65 * st.azot) * (1 - st.stres * 0.6) * (1 - st.mrozUszk * 0.5) * (fT > 0 ? 1 : 0.8) - st.kolor) * 0.12);
  // regeneracja ubytków: rozłogi (wiechlina), krzewienie (życica), dosiewka, darń
  const kielk = Math.round(cechy.kielkowanie * (tGleby < 10 ? 1.6 : 1));
  if (st.dosiewka != null && tGleby < 8 && p.nr - st.dosiewka < kielk) st.dosiewka++; // zimno — nasiona czekają w glebie
  const dosiew = st.dosiewka != null && p.nr - st.dosiewka >= kielk && p.nr - st.dosiewka < kielk + 24 ? 2.6 : 1;
  if (st.dosiewka != null && p.nr - st.dosiewka >= kielk + 24) st.dosiewka = undefined;
  const rec = (sztuczna ? 0 : 0.045) * wzrostRel * (0.5 + cechy.regeneracja * 0.7) * dosiew * (0.85 + 0.3 * sg);
  for (let k = 0; k < st.mapa.length; k++) {
    const v = st.mapa[k];
    const sasiedzi = v < 0.3 ? (dosiew > 1 ? 1 : 0.35 + 0.6 * (cechy.regeneracja - 0.6)) : 1; // goła ziemia bez nasion zarasta tylko z rozłogów
    st.mapa[k] = cl(v + rec * sasiedzi * (1 - v) * (v < 0.9 ? 1 : 0.5));
  }
  st.gestosc = cl(st.gestosc + 0.006 * wzrostRel * (1 - st.gestosc) * (dosiew > 1 ? 2 : 1) - (st.choroba?.nasilenie ?? 0) * 0.008 - st.mrozUszk * 0.002 - (st.filc > 15 ? 0.002 : 0));
  if (wzrostRel > 0.3) st.mrozUszk = cl(st.mrozUszk - 0.01 * wzrostRel);
  if (st.darn != null && p.nr - st.darn > 28) st.darn = undefined;
  // chwasty i kretowiska (niższe klasy)
  if (!sztuczna) {
    st.chwasty = cl(st.chwasty + (wzrostRel > 0.3 ? 0.0012 * (1 - st.gestosc) * (kx.poziom >= 6 ? 2 : 0.6) : 0) - (st.azot > 0.6 ? 0.0006 : 0));
    const kretSezon = (m >= 2 && m <= 4) || (m >= 8 && m <= 10);
    if (kretSezon && kx.poziom >= 6 && u(kx.ziarno, p.nr, 77) < 0.012 * (kx.poziom - 5)) {
      const ile = 2 + Math.floor(u(kx.ziarno, p.nr, 78) * 5); st.kretowiska += ile; st.rownosc = cl(st.rownosc - ile * 0.006);
      zd.push({ kod: "krety", tekst: `🐾 Kret przekopał się pod ${u(kx.ziarno, p.nr, 79) < 0.5 ? "polem karnym" : "linią boczną"} — ${ile} świeżych kopców.`, waga: 1 });
    }
  }

  // —— choroby ——
  const oprysk = st.ostatniOprysk;
  const chroni = oprysk != null && p.nr - oprysk < 21 ? 0.15 : 1;
  if (!sztuczna) {
    const war: [Choroba, number][] = [];
    if (st.snieg > 1 && p.tSr > -2 && p.tSr < 6) war.push(["plesnSniegowa", 0.028 * (1.2 - cechy.zima)]);
    if ((m >= 8 || m <= 2) && p.tSr > 0 && p.tSr < 11 && st.wilgoc > 0.62) war.push(["fuzarioza", 0.012 * (1 + st.filc / 12) * (st.azot > 0.7 ? 1.6 : 1)]);
    if (p.tSr > 14 && p.tSr < 23 && st.azot < 0.33 && st.wilgoc > 0.45) war.push(["czerwonaNitkowatosc", 0.02]);
    if (m >= 6 && m <= 9 && st.azot < 0.38 && p.tSr > 14) war.push(["rdza", 0.008 * cechy.tempo]);
    if (p.tSr > 18 && st.wilgoc > 0.5 && st.azot < 0.42) war.push(["plamistoscDolarowa", 0.007]);
    if (p.tMin > 17 && p.tMax > 28 && st.wilgoc > 0.68) war.push(["zgorzel", 0.035]);
    if (st.choroba) {
      const trwa = war.some(([c]) => c === st.choroba!.rodzaj);
      st.choroba.nasilenie = cl(st.choroba.nasilenie + (trwa ? 0.035 * chroni : -0.03 - wzrostRel * 0.02));
      if (trwa && u(kx.ziarno, p.nr, 33) < 0.3) for (let k = 0; k < st.mapa.length; k++) if (u(kx.ziarno, p.nr, k, 34) < st.choroba.nasilenie * 0.12) st.mapa[k] = cl(st.mapa[k] - 0.06);
      if (st.choroba.nasilenie <= 0.02) { zd.push({ kod: "choroba-koniec", tekst: `🌿 ${CHOROBY[st.choroba.rodzaj].nazwa[0].toUpperCase()}${CHOROBY[st.choroba.rodzaj].nazwa.slice(1)} ustąpiła — trawa odrasta w miejscu plam.` }); st.choroba = undefined; }
    } else for (const [c, pr] of war) if (u(kx.ziarno, p.nr, 31, c.length) < pr * chroni * (1.25 - sg * 0.5)) {
      st.choroba = { rodzaj: c, nasilenie: 0.12, od: p.nr };
      zd.push({ kod: "choroba", tekst: `🍂 Na płycie pojawiła się ${CHOROBY[c].nazwa}: ${CHOROBY[c].opis}.`, waga: 2 }); break;
    }
    // automatyczny oprysk interwencyjny (greenkeeper ze sprzętem i planem ochrony)
    if (st.plan.oprysk && st.choroba && st.choroba.nasilenie > 0.15 && st.sprzet.opryskiwacz != null && (oprysk == null || p.nr - oprysk > 10)) zd.push({ kod: "zabieg", tekst: `🧴 Oprysk grzybobójczy: ${zabieg("oprysk")}.` });
    if (st.plan.oprysk && st.sprzet.opryskiwacz != null && m === 10 && (oprysk == null || p.nr - oprysk > 40) && st.plan.auto) zabieg("oprysk"); // jesienna profilaktyka przed zimą
  }

  // —— automatyka greenkeepera ——
  if (st.plan.auto && !sztuczna) {
    const cel = docelowaWysokosc(st);
    const naT = Math.min(st.koszenie.naTydzien, maxKoszenTydzien(st, kx.poziom));
    const ostK = st.zabiegi.find((z) => z.rodzaj === "koszenie")?.nr ?? -99;
    const odstep = Math.max(1, Math.round(7 / Math.max(0.5, naT)));
    const moznaKosic = !st.zamarznieta && st.snieg < 1 && p.opad < 8 && st.wilgoc < 0.9;
    if (moznaKosic && st.wysokosc > cel * 1.08 && (p.nr - ostK >= odstep || (meczZa === 1 && st.wysokosc > cel * 1.04) || st.wysokosc > cel * 1.45)) zabieg("koszenie");
    // nawożenie wg planu (sezon wegetacyjny III–X)
    const pz = PLAN_NAWOZENIA[st.plan.nawozenie];
    const ostN = st.zabiegi.find((z) => z.rodzaj === "nawozenie")?.nr ?? -99;
    if (pz.co > 0 && m >= 2 && m <= 9 && p.nr - ostN >= pz.co && tGleby > 6) zabieg("nawozenie");
    if (pz.co > 0 && grzeje && (m >= 10 || m <= 1) && p.nr - ostN >= pz.co * 1.6) zabieg("nawozenie"); // podgrzewana płyta rośnie zimą — trzeba ją karmić
    // wertykulacja i aeracja: wiosną i jesienią, w przerwach między meczami
    const ost = (r: RodzajZabiegu) => st.zabiegi.find((z) => z.rodzaj === r)?.nr ?? -999;
    if (meczZa >= 4 && st.filc > 12 && st.sprzet.wertykulator != null && (m === 3 || m === 4 || m === 8) && p.nr - ost("wertykulacja") > 30) zabieg("wertykulacja");
    if (meczZa >= 3 && st.zbicie > 0.3 && (st.sprzet.aerator != null || st.sprzet.aeratorGleboki != null) && p.nr - ost("aeracja") > 21 && !st.zamarznieta) zabieg("aeracja");
    if (meczZa >= 4 && st.rownosc < 0.82 && st.sprzet.piaskarka != null && p.nr - ost("piaskowanie") > 45 && m >= 3 && m <= 9) zabieg("piaskowanie");
    if (st.kretowiska > 4 && st.sprzet.walec != null && p.nr - ost("walowanie") > 6 && !st.zamarznieta) zabieg("walowanie");
    if (st.kretowiska > 8 && p.nr - ost("zwalczanieKretow") > 30) { zabieg("zwalczanieKretow"); zd.push({ kod: "krety", tekst: "🐾 Kretowiska wyrównane, w narożniku ustawiono odstraszacze." }); }
    // dosiewka ubytków, gdy pola bramkowe łyse, a ciepło (w sezonie co ~3 tygodnie)
    if (bramkoweMapy(st.mapa) < 0.7 && tGleby > 9 && p.nr - ost("dosiewka") > (kx.poziom >= 7 && !st.greenkeeper ? 150 : kx.poziom >= 6 ? 45 : 20) && st.dosiewka == null) { zabieg("dosiewka"); zd.push({ kod: "zabieg", tekst: "🌾 Greenkeeper dosiał ubytki w polach bramkowych i na środku." }); }
  }
  // sztuczna: szczotkowanie i uzupełnianie granulatu
  if (sztuczna) { st.rownosc = cl(st.rownosc - 0.0004 + (st.greenkeeper ? 0.0003 : 0)); if (u(kx.ziarno, p.nr, 55) < 0.14) wydaj("pielegnacja", 120); }

  // —— dzień meczu: przygotowanie (koszenie dzień wcześniej, odśnieżanie, plandeki, polewanie) ——
  if (meczZa === 1 && !sztuczna && !st.zamarznieta && st.snieg < 1 && st.wysokosc > docelowaWysokosc(st) * 1.02 && st.plan.auto) zabieg("koszenie");
  if (meczZa === 1 && st.plandeki && !grzeje && (p.tMin < 0 || p.swiezySnieg > 0)) { zabieg("plandeka"); zd.push({ kod: "plandeka", tekst: "⛺ Na noc przed meczem płyta przykryta plandekami — grunt nie przemarznie." }); }
  if (meczZa <= 0 && st.snieg > 0.5) {
    const sila = st.sprzet.odsniezarka != null ? "pług i zamiatarka" : kx.poziom >= 5 ? "działacze, rodzice i kibice z łopatami" : "ekipa porządkowa z łopatami";
    zabieg("odsniezanie"); zd.push({ kod: "odsniezanie", tekst: `❄️ Rano odśnieżanie płyty — ${sila}${kx.poziom >= 5 ? ", linie wyznaczone na czerwono" : ""}.` });
  }
  if (meczZa <= 0 && st.plan.polewaniePrzedMeczem && !sztuczna && p.tSr > 6 && st.wilgoc < 0.72 && p.opad < 2 && (st.podloze.nawadnianie !== "brak" || kx.poziom <= 3)) {
    zabieg("polewanie"); zd.push({ kod: "polewanie", tekst: "🚿 Płyta polana równomiernie przed meczem i w przerwie (w godzinach uzgodnionych z delegatem) — piłka szybko chodzi po trawie." });
  }
  if (meczZa <= 0 && st.zabiegi[0]?.nr !== p.nr && st.sprzet.malowarka != null) zabieg("malowanieLinii");
  st.pamiec.ostatniNr = p.nr;
  void sgZ; void wzrostMm;
  return { zd, koszt: Math.round(koszt), pozycje: poz, wzrost: wzrostMm, podgrzewanie: Math.round(zlGrz), kWh: Math.round(kWh) };
}

/** Przewidywana wysokość / wzrost na najbliższe dni (do prognozy w UI). */
export function prognozaWzrostu(st: StanMurawy, dni: PogodaMurawy[], kx: KontekstMurawy): { nr: number; wzrost: number; podgrzewanie: number; tGleby: number; ryzyko: string | null }[] {
  const kopia: StanMurawy = JSON.parse(JSON.stringify(st));
  kopia.plan = { ...kopia.plan, auto: true }; kopia.kalendarz = [];
  return dni.map((p) => {
    const r = krokDnia(kopia, p, { ...kx, mecz: 0, trening: 0 }, 9);
    const ryz = p.mrozGleby < -6 && !kopia.podgrzewanie.jest ? "zmarznięty grunt" : p.pokrywa > 3 && !kopia.podgrzewanie.jest ? "śnieg na płycie" : p.opad > 22 ? "ulewa" : p.tMax > 29 ? "upał" : null;
    return { nr: p.nr, wzrost: Math.round(r.wzrost * 10) / 10, podgrzewanie: r.podgrzewanie, tGleby: Math.round((kopia.podgrzewanie.jest && podgrzewanieWlaczone(kopia, p, 9) ? Math.max(p.tSr + 2, 7) : p.tSr) * 10) / 10, ryzyko: ryz };
  });
}

/** Domyślne parametry szczebla (do inicjalizacji i AI). */
export const domyslnaWysokosc = (poziom: number) => wysokoscSzczebla(poziom)[1];
