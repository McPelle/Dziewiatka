// Grafika 4K — kształt twarzy modelu według miar prawdziwych ludzi i światło z kształtu osoby.
// POMIAR (400 zawodników z DNA na siatce modelu): żuchwa śr. 130 mm zamiast ok. 110, suwak „szczeka” zmieniał ją o 1,5 mm, „usta_gorna/dolna” grubość czerwieni o ok. 1 mm, skrzydełka
// nosa o 1 mm — stąd „wszyscy z tą samą szeroką szczęką i tymi samymi ustami”. MIARY: mężczyźni ok. 22 l. (PMC6714104: żuchwa 113,5 ± 6,2, nos 36,6 ± 3,3, usta 51,1 ± 4,8, n–broda 120,4 ± 8,2 mm),
// ANSUR II (policzki 141,9 ± 6,0, siodełko nosa–broda 122,3 ± 6,7, ucho 64,4 ± 4,4 mm). Sprawdzian: scripts/grafika4k/miaryTwarzy.ts.
// NORMALNE: morfy modelu mają tylko położenia, więc z bliska każda twarz miała cieniowanie twarzy bazowej — różny nos było widać tylko w obrysie. Tu normalne liczone z kształtu osoby (raz, przy
// tworzeniu twarzy) trafiają do tekstury czytanej w shaderze wierzchołków (ok. 60 KB na osobę); geometria i tekstura morfów zostają wspólne.
import { pora, oddechKroku, drzewoKroki, poraP, miejsce } from "../../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce(), kL11_ = miejsce(), kL12_ = miejsce(), kL13_ = miejsce(), kL14_ = miejsce(), kL15_ = miejsce(), kL16_ = miejsce(), kL17_ = miejsce(), kL18_ = miejsce(), kL19_ = miejsce(), kL20_ = miejsce(), kL21_ = miejsce(), kL22_ = miejsce(), kL23_ = miejsce(), kL24_ = miejsce(), kL25_ = miejsce(), kL26_ = miejsce(), kL27_ = miejsce(), kL28_ = miejsce(), kL29_ = miejsce();
import * as THREE from "three";
import { zrodloGlowy } from "./mimikaGlowy";
import { teksturaNaKarcie } from "../../mecz2/silnik/obraz/naKarcie"; import { zglosObraz } from "../../jakosc4k/obrazyNaKarcie";
import { zageszczObszar, zageszczObszarKroki, zageszczSkoreKolana, zageszczSkoreKolanaKroki } from "../skoraKolana";
import { poprawMorfyKonczyn } from "../morfyKonczyn";
import { naprawUvPoUproszczeniu } from "../uvDalszychPlanow";
import { jezykZaZuchwa, miaryZebow, minyUst, schowajWnetrzeUst } from "./usta4k";

type Atr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, dz = (x: number, s: number) => Math.exp(-((x / s) ** 2));
/** Stała poprawka bryły (waga 1 u każdego): węższa żuchwa, wyższa warga skórna. */
export const KOREKTA = "korekta4k";
type Przes = [number, number, number];
/** Przednia część żuchwy: pełna przy kącie i brodzie, zero na karku, szyi i ustach (położenie spoczynkowe modelu, m). */
const zuchwa = (x: number, y: number, z: number) => ss(0.004, 0.05, z) * ss(0.014, 0.046, Math.abs(x)) * ss(1.59, 1.64, y);
/** Krzywa bez załamań przez punkty [wysokość, wartość]; za końcami stała. */
const prof = (y: number, P: readonly (readonly [number, number])[]): number => {
  const n = P.length; if (y <= P[0][0]) return P[0][1]; if (y >= P[n - 1][0]) return P[n - 1][1]; let i = 1; while (y > P[i][0]) i++;
  const h = P[i][0] - P[i - 1][0], t = (y - P[i - 1][0]) / h, m = (k: number) => (k <= 0 || k >= n - 1 ? 0 : ((P[k + 1][1] - P[k - 1][1]) / (P[k + 1][0] - P[k - 1][0])) * h), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * P[i - 1][1] + (t3 - 2 * t2 + t) * m(i - 1) + (3 * t2 - 2 * t3) * P[i][1] + (t3 - t2) * m(i);
};
/** Profil warg pośrodku [wysokość, przesunięcie do przodu]. W modelu górna warga była daszkiem: brzeg czerwieni 7,7 mm przed stykiem warg i 6 mm przed dolną — z przodu zamiast warg widać było ciemną wnękę i jasną półkę.
 *  Ludzie (PMC8683052, od prostej nos–broda): górna +4,0 mm, dolna +3,0, bruzda −3,0, styk 3–4 mm za górną „?”. Brzeg górnej cofnięty, jej dół i styk wysunięte (czerwień patrzy do przodu), dolna obła, bruzda płytsza. */
const WARGI_PROFIL = [[1.6655, 0], [1.67, 0.0009], [1.6751, 0.0022], [1.6783, 0.0031], [1.6806, 0.0035], [1.6827, 0.0010], [1.6858, 0.0014], [1.6882, 0.0019], [1.6904, 0.0019], [1.6918, 0.0017], [1.6926, 0.0017], [1.6938, 0.0028], [1.6952, 0.0024], [1.6961, 0.0015], [1.6972, 0.0006], [1.6986, -0.0003], [1.7005, -0.0008], [1.7025, -0.0005], [1.7055, -0.0001], [1.709, 0]] as const;
/** Linia ust [odległość od środka, przesunięcie w pionie]: guzek górnej wargi opada pośrodku, obok linia się podnosi i schodzi do kącików — w modelu była prosta jak od linijki.
 *  POMIAR (28 oficjalnych portretów): kąciki niżej niż środek linii o 3,7% szerokości ust; u nas były wyżej i każdy miał „wydęte” usta. */
const LINIA_UST = [[0, 0.0003], [0.0056, 0.0005], [0.0089, 0.0006], [0.0116, 0.0006], [0.0144, 0.0005], [0.0172, 0.0004], [0.02, 0.0002], [0.023, 0], [0.026, 0], [0.029, 0]] as const;
/** Dolny brzeg dolnej wargi: łagodny łuk zwężony ku kącikom — siatka ma tu cztery kolumny punktów i między nimi rysowała u każdego szpic „V”. */
const BRZEG_DOLNEJ = [[0, 0.0014], [0.0036, 0.0010], [0.0072, 0.0002], [0.0105, 0.0003], [0.0141, 0.0014], [0.0197, 0.003], [0.024, 0.0029], [0.028, 0.0012], [0.033, 0]] as const;
/** Górny brzeg czerwieni górnej wargi w spoczynku modelu [odległość od środka → wysokość]; ten sam wzór rysuje czerwień w shaderze (twarzSkora4k, `ga`). */
const brzegGorny = (a: number) => 1.7736 + (-0.0663 + 0.0011 * dz(a - 0.0057, 0.0033) - 0.0006 * dz(a, 0.0022) - 0.0066 * Math.pow(Math.max(0, Math.min(1, (a - 0.0055) / 0.0197)), 0.95)) / 0.9;
/** O ile wyżej ten brzeg: POMIAR (28 portretów) — czerwień 12,9% szerokości ust pośrodku, 15,5% na szczytach łuku i 10,6% w połowie drogi do kącika (u nas 9,3 / 10,8 / 7,6). Najwięcej po bokach: podniesiony sam środek robił z górnej wargi daszek. */
const GORNA_WYZEJ = [[0, 0.0005], [0.006, 0.0007], [0.0095, 0.0014], [0.0135, 0.0017], [0.0175, 0.0013], [0.0215, 0.0005], [0.025, 0]] as const;
/** Obrys twarzy z przodu: zmiana połowy szerokości (ułamek) na każdej wysokości; oczy, nos, uszy i tył głowy zostają. */
const obrys = (x: number, y: number, z: number, o: Przes, P: readonly (readonly [number, number])[]) => {
  const v = prof(y, P), a = Math.abs(x), g = ss(1.722, 1.742, y); if (v) o[0] += x * v * (ss(0.014, 0.046, a) * (1 - g) + ss(0.048, 0.067, a) * g) * (ss(0.004, 0.05, z) * (1 - g) + ss(0.05, 0.085, z) * g);
};
/** Broda niżej o `k` (m; ujemne — wyżej): dół twarzy od wysokości `y0` rozciąga się płynnie, szyja wraca do zera. */
const dolTwarzy = (x: number, y: number, z: number, o: Przes, y0: number, k: number) => { o[1] -= k * ss(y0, 1.647, y) * ss(1.598, 1.64, y) * ss(-0.01, 0.05, z) * ss(0.075, 0.066, Math.abs(x)); };
/** Policzek pełniejszy (dodatnie) albo zapadnięty: `k` m na zewnątrz i do przodu. */
const policzek = (x: number, y: number, z: number, o: Przes, k: number, y0 = 1.712) => { const w = k * dz(Math.abs(x) - 0.047, 0.019) * dz(y - y0, 0.022) * dz(z - 0.137, 0.04); o[0] += Math.sign(x) * 0.62 * w; o[2] += 0.78 * w; };
/** Małżowina (0–1): ucho modelu leży przy x 74–95 mm, y 1,72–1,80, z 18–80 mm; przy nasadzie przechodzi w skórę głowy. */
const ucho = (x: number, y: number, z: number) => ss(0.0745, 0.0815, Math.abs(x)) * ss(1.706, 1.716, y) * ss(1.818, 1.806, y) * ss(0.004, 0.014, z) * ss(0.092, 0.082, z);
/** Ruch powiek po gałce: górna w górę o `g`, dolna o `d` (m); pełny na brzegu powieki, zero w kącikach oka, pod brwią i na policzku. */
const GALKA = [0.0316, 1.7701, 0.1402, 0.0167] as const;
const powieki = (x: number, y: number, z: number, o: Przes, g: number, d: number) => {
  const a = Math.abs(x), t = (a - 0.0325) / 0.0157; if (t * t >= 1 || z < 0.138 || y < 1.75 || y > 1.788) return;
  const luk = Math.pow(1 - t * t, 0.75), sr = 1.7652 + 0.0022 * ss(0.018, 0.031, a) - 0.001 * ss(0.04, 0.048, a), ym = sr + 0.0041 * luk, gora = ss(sr - 0.0003, sr + 0.0012, y), dy = luk * (g * gora * (1 - ss(ym + 0.002, ym + 0.013, y)) + d * (1 - gora) * ss(1.751, 1.7605, y)); if (!dy) return;
  const rx = a - GALKA[0], ry = y - GALKA[1], rz = z - GALKA[2], l = Math.hypot(rx, ry, rz), k = 1 + (l / Math.hypot(rx, ry + dy, rz) - 1) * (1 - ss(GALKA[3] + 0.003, GALKA[3] + 0.009, l)); /* powieka ślizga się po gałce, nie wchodzi w nią */
  o[0] += Math.sign(x) * rx * (k - 1); o[1] += (ry + dy) * k - ry; o[2] += rz * (k - 1);
};
/** Otwarcie oczu (waga 1 — przeciętne, jak u ludzi 20–35 lat): brzeg górnej powieki modelu wisiał 1,5 mm nad środkiem źrenicy (ludzie 4–4,5 mm), dolnej 6,8 mm pod nim (5,5) — każdy miał smutną, zmęczoną minę. */
export const POWIEKI = "powieki4k";
/** Głowa dziecka (waga 1 — ok. 7–8 lat, z wiekiem maleje do zera przed siedemnastką) po zmniejszeniu całej głowy w scenie. Głowa dorosłego tylko pomniejszona wyglądała jak mały dorosły: długi nos, ostra żuchwa, wąska czaszka.
 *  POMIAR (PMC8156684, 85 dzieci: 5–6,5 i 10–11,5 roku; dorośli z nagłówka): w wieku ok. 9 lat nos–broda 0,78 wymiaru dorosłego, nos 0,77, szerokość nosa 0,84, usta 0,78, policzki 0,89, a czaszka i oczy ok. 0,95 (PMC4841054, zestawienie „?”). */
export const DZIECKO = "dziecko4k";
/** O ile dół twarzy dziecka idzie w górę na tej wysokości (m): oczy zostają, nos krótszy o 4 mm, broda wyżej o 12 mm. */
const skrotTwarzy = (y: number) => { const t = 1.755 - Math.max(y, 1.641); return t <= 0 ? 0 : (0.112 * t * t) / (t + 0.008); };
const glowaDziecka = (x: number, y: number, z: number, o: Przes) => { const a = Math.abs(x), zn = Math.sign(x), u = ucho(x, y, z), przod = ss(0.085, 0.12, z) * ss(1.815, 1.79, y);
  o[1] += skrotTwarzy(y) * ss(-0.005, 0.055, z) * (1 - u) * ss(1.596, 1.641, y); // dół twarzy niższy, szyja wraca do zera
  o[0] += x * 0.066 * ss(1.735, 1.8, y) * (1 - przod); if (z < 0.05) o[2] += (z - 0.05) * 0.075 * ss(1.715, 1.77, y); // czaszka szersza i dłuższa niż twarz (oczy na miejscu)
  o[2] += 0.0032 * dz(y - 1.828, 0.026) * ss(0.06, 0.02, a) * ss(0.1, 0.14, z) - 0.0022 * dz(y - 1.788, 0.0105) * ss(0.056, 0.034, a) * ss(0.13, 0.15, z); // czoło wypukłe, bez wału nad oczami
  o[0] -= x * (0.045 * ss(1.735, 1.7, y) + 0.06 * ss(1.687, 1.655, y)) * zuchwa(x, y, z); o[2] -= 0.0042 * dz(y - 1.658, 0.013) * ss(0.045, 0.01, a) * ss(0.1, 0.14, z); // drobna żuchwa, cofnięta broda
  { const w = 0.0042 * dz(a - 0.046, 0.019) * dz(y - 1.717, 0.021) * dz(z - 0.137, 0.04); o[0] += zn * 0.62 * w; o[2] += 0.78 * w; } // pełny policzek
  const f = ss(0.024, 0.008, a); o[2] -= 0.0046 * dz(y - 1.729, 0.0125) * f * ss(0.166, 0.182, z) + 0.0028 * dz(y - 1.756, 0.013) * ss(0.017, 0.004, a) * ss(0.15, 0.162, z); o[1] += 0.0011 * dz(y - 1.724, 0.008) * f * ss(0.168, 0.184, z); // mały, lekko zadarty nos z niskim grzbietem
  o[2] -= 0.0017 * dz(y - 1.69, 0.0115) * ss(0.036, 0.012, a) * ss(0.13, 0.15, z); }; // wargi mniej wysunięte
/** Górny brzeg czerwieni górnej wargi i skóra tuż nad nim (0–1). */
const czerwien = (x: number, y: number, z: number) => ss(1.6942, 1.6992, y) * ss(1.712, 1.7025, y) * ss(0.031, 0.018, Math.abs(x)) * ss(0.13, 0.15, z);
/** Zwężenie dołu twarzy sprzed 2.3.0 — zostaje u kobiet i dzieci. Sięgało szyi za kątem żuchwy (112 mm między bokami) i u mężczyzn żuchwa miała dokładnie szerokość szyi: jedno zlewało się z drugim. */
const zwezStare = (x: number, y: number, z: number) => x * (0.13 * ss(1.722, 1.68, y) + 0.005 * ss(1.68, 1.655, y)) * zuchwa(x, y, z);
/** Zwężenie samej żuchwy [wysokość, ułamek], szyja bez zmian. POMIAR (28 oficjalnych portretów, szerokość twarzy = 1): linia żuchwy 0,90 na wysokości ust i 0,815 / 0,656 / 0,355 na 30 / 60 / 90% drogi do brody,
 *  a obrys szyi za nią 0,86 aż do brody. U nas było 0,865, 0,76 / 0,59 / 0,32 i szyja 0,78. */
const ZWEZENIE = [[1.64, 0.02], [1.65, 0.026], [1.657, 0.03], [1.664, 0.036], [1.671, 0.05], [1.679, 0.064], [1.686, 0.069], [1.693, 0.06], [1.703, 0.029], [1.712, 0.003], [1.722, 0]] as const;
const zwezMez = (x: number, y: number, z: number) => { const a = Math.abs(x); return x * prof(y, ZWEZENIE) * ss(0.044, 0.078, z) * ss(0.014, 0.046, a) * ss(1.622, 1.652, y) - Math.sign(x) * 0.0034 * dz(y - 1.655, 0.0095) * ss(0.009, 0.02, a) * ss(0.046, 0.03, a) * ss(0.1, 0.135, z); /* broda szersza u dołu */ };
/** Dolny brzeg żuchwy modelu od kąta do brody [z, wysokość]. */
const BRZEG_ZUCHWY = [[0.055, 1.683], [0.07, 1.6765], [0.09, 1.668], [0.107, 1.663], [0.125, 1.658], [0.143, 1.654], [0.16, 1.65]] as const;
/** Linia żuchwy: pod brzegiem kości skóra wraca pod brodę (dół podżuchwowy), więc światło załamuje się na krawędzi zamiast rozlewać łukiem z policzka na szyję. */
const liniaZuchwy = (x: number, y: number, z: number, o: Przes, k: number) => { const a = Math.abs(x), m = k * ss(0.06, 0.092, z) * (0.62 + 0.38 * ss(0.095, 0.125, z)) /* przy kącie łagodniej: pełna siła robiła z twarzy maskę nałożoną na szyję */ * ss(0.162, 0.142, z) * ss(0.012, 0.026, a) * ss(0.078, 0.07, a); if (!m) return; const d = prof(z, BRZEG_ZUCHWY) - y, w = ss(-0.001, 0.0125, d) * ss(0.036, 0.017, d), g = dz(d + 0.001, 0.0055);
  o[0] += Math.sign(x) * m * (0.0007 * g - 0.0027 * w); o[1] += m * (0.0022 * w - 0.0005 * g); };
/** Nos: obły płatek skrzydełka z rowkiem, który biegnie łukiem nad nim (od boku czubka do policzka), kulisty czubek i pełniejsze boki grzbietu nad skrzydełkami. Portrety od przodu: grzbiet przechodzi w czubek płynnie i jest nad nim
 *  tylko trochę węższy. Dawny pionowy rowek obok czubka (1,9 mm) ciągnął się w górę wzdłuż grzbietu: grzbiet wyglądał na ściśnięty, a skrzydełka na doklejone. */
const nos = (x: number, y: number, o: Przes) => { const a = Math.abs(x), zn = Math.sign(x), dx = a - 0.0152, dy = y - 1.7262, r = Math.hypot(dx, dy), kat = Math.atan2(dy, -dx); /* 0 — ku czubkowi, π/2 — w górę, π — ku policzkowi */
  const luk = dz(r - 0.0078, 0.0022) * ss(-0.2, 0.75, kat) * ss(3.1, 2.3, kat), platek = dz(r, 0.0052), kula = dz(a, 0.0066) * dz(y - 1.7305, 0.0062), bok = ss(1.733, 1.743, y) * ss(1.768, 1.752, y) * dz(a - 0.0088, 0.0042);
  o[2] += 0.0009 * kula + 0.0007 * platek - 0.0012 * luk + 0.0009 * bok; o[0] += zn * (0.0007 * platek - 0.0005 * luk + 0.0012 * bok); };
/** Dodatki do przesunięć morfów na jednostkę wagi. Nazwy, których model nie ma, stają się nowymi morfami (wagi: twarzParametry.cechyBryly). */
const DODATKI: Record<string, (x: number, y: number, z: number, o: Przes) => void> = {
  [KOREKTA]: (x, y, z, o) => { o[0] -= zwezMez(x, y, z); liniaZuchwy(x, y, z, o, 1); o[1] -= 0.0022 * ss(1.7125, 1.7025, y) * ss(0.1, 0.13, z) * ss(0.062, 0.036, Math.abs(x)) * ss(1.6, 1.64, y);
    if (z > 0.13 && y > 1.655 && y < 1.71) { const a = Math.abs(x), f = ss(0.13, 0.15, z), w = f * ss(0.032, 0.010, a), gor = ss(1.6925, 1.6942, y); const v = prof(y, WARGI_PROFIL); o[2] += (v < 0 ? v * ss(0.0115, 0.005, a) /* po bokach brzeg czerwieni i tak nie wystaje */ : v) * (w + (f * ss(0.024, 0.008, a) - w) * gor /* ku kącikom dół górnej wargi zostaje zaokrąglony jak w modelu */);
      { const kl = 1.6932 - 0.0016 * ss(0.02, 0.0265, a), za = 0.0105 * ss(0.0262, 0.034, a) /* za kącikiem przejście łagodne: ostra półka ciągnęła się 6 mm poza usta i z obu stron świeciła inaczej — stąd u wszystkich ten sam „grymas” */; o[2] += ss(0.118, 0.136, z) * ss(0.010, 0.0215, a) * ss(0.047, 0.027, a) * ss(kl + 0.0006 + za, kl - 0.0012 - za, y) * (0.0019 * ss(1.664, 1.679, y) + 0.0008 * dz(y - kl + 0.0085, 0.0042)); } /* przy kącikach skóra pod linią ust leżała 3,5 mm za skórą nad nią (człowiek ok. 1): górna warga robiła daszek z cieniem i usta wyglądały na wydęte */ o[1] += (prof(a, GORNA_WYZEJ) * dz(y - brzegGorny(a), 0.0028) - 0.0007 * dz(a - 0.0165, 0.006) * dz(y - 1.6992, 0.0028) /* górny brzeg od łuku Kupidyna opada prosto ku kącikom */ - 0.0005 * dz(y - 1.6958, 0.0016)) * w + f * (prof(a, LINIA_UST) * dz(y - 1.6935, 0.0026) + prof(a, BRZEG_DOLNEJ) * dz(y - 1.6822 - 0.0045 * ss(0.012, 0.024, a), 0.0036)); } // wargi: profil, falista linia ust, dolna z łukiem (czerwień 8 i 9 mm jak u ludzi)
    if (z > 0.146 && y > 1.708 && y < 1.77) nos(x, y, o);
    { const a = Math.abs(x); if (a > 0.074 && y > 1.704 && y < 1.734 && z > 0.012 && z < 0.078) { const w = ss(1.733, 1.718, y); o[1] += 0.0027 * ss(0.0775, 0.0865, a) * w; o[0] -= Math.sign(x) * 0.0022 * ss(0.08, 0.087, a) * w; } else if (a > 0.083 && y > 1.784 && z > 0.02 && z < 0.08) o[1] -= 0.0022 * ss(0.085, 0.0935, a) * ss(1.784, 1.7915, y); } // płatek ucha obły (z przodu był uciętym prostokątem), czubek małżowiny bez rogu
    const c = 0.21 * ss(1.861, 1.888, y); o[0] -= x * c; o[2] -= (z - 0.052) * c * 0.8; /* czubek czaszki modelu był płaski (6 mm pod szczytem 91 mm szerokości, u człowieka ok. 65) — łysi wyglądali jak ścięci */ },
  [POWIEKI]: (x, y, z, o) => powieki(x, y, z, o, 0.0029, -0.0012), // POMIAR na portretach: górna powieka 0,68 promienia tęczówki nad jej środkiem, dolna 0,87 pod nim (u nas było 0,63 i 0,70 — wzrok przymknięty)
  [DZIECKO]: (x, y, z, o) => { glowaDziecka(x, y, z, o); o[0] -= zwezStare(x, y, z) - zwezMez(x, y, z); liniaZuchwy(x, y, z, o, -1); }, kobieta: (x, y, z, o) => { o[0] -= zwezStare(x, y, z) - zwezMez(x, y, z); liniaZuchwy(x, y, z, o, -0.6); const a = Math.abs(x); if (a < 0.034 && z > 0.13) { const f = ss(0.13, 0.15, z), w = f * ss(0.032, 0.010, a); o[1] += f * dz(y - brzegGorny(a), 0.003) * (0.0006 * dz(a - 0.013, 0.005) - 0.0015 * dz(a - 0.0045, 0.0042)) /* łagodny łuk, nie szpic pośrodku */
      + w * 0.0026 * dz(y - 1.6808, 0.0042); o[2] -= w * (0.0021 * dz(y - 1.6845, 0.0062) + 0.0012 * dz(y - 1.6975, 0.005)); } /* wargi są pełne już w morfie płci: z poprawką profilu (liczoną na mężczyznach) dolna miała 12 mm, zwisała i usta wyglądały na wydęte */ }, // żuchwa i szyja kobiet i dzieci jak przed 2.3.0 (ich miary się zgadzały)
  // fałd skóry nad powieką: dodatni zachodzi na powiekę (głębiej na zewnątrz), ujemny odsłania całą powiekę
  powieka_fald: (x, y, z, o) => { const a = Math.abs(x), w = dz(y - 1.7795, 0.0048) * ss(0.02, 0.03, a) * ss(0.054, 0.046, a) * ss(0.142, 0.15, z) * (0.65 + 0.35 * ss(0.03, 0.044, a)); o[1] -= 0.003 * w; o[2] += 0.0011 * w; },
  // typy twarzy (obrys i broda; waga 1 — wyraźny, ale ludzki: żuchwa do 2 odchyleń od średniej)
  typ_okr: (x, y, z, o) => { obrys(x, y, z, o, [[1.6, 0], [1.645, 0.1], [1.665, 0.09], [1.685, 0.082], [1.705, 0.072], [1.735, 0.045], [1.765, 0.02], [1.8, 0]]); dolTwarzy(x, y, z, o, 1.686, -0.0045); policzek(x, y, z, o, 0.0036); },
  typ_kwadr: (x, y, z, o) => { obrys(x, y, z, o, [[1.6, 0], [1.645, 0.12], [1.662, 0.135], [1.683, 0.11], [1.703, 0.06], [1.735, 0.02], [1.765, 0.005], [1.8, 0.01], [1.83, 0]]); o[1] -= 0.0028 * dz(Math.abs(x) - 0.055, 0.02) * dz(y - 1.68, 0.02) * ss(0.02, 0.06, z) * ss(0.14, 0.11, z); },
  typ_dl: (x, y, z, o) => { obrys(x, y, z, o, [[1.6, 0], [1.645, -0.01], [1.68, -0.03], [1.71, -0.045], [1.75, -0.05], [1.8, -0.035], [1.84, 0]]); dolTwarzy(x, y, z, o, 1.69, 0.0058); policzek(x, y, z, o, -0.0014); },
  typ_serce: (x, y, z, o) => { obrys(x, y, z, o, [[1.6, 0], [1.645, -0.16], [1.662, -0.145], [1.683, -0.105], [1.705, -0.055], [1.735, 0], [1.765, 0.025], [1.8, 0.03], [1.84, 0]]); o[2] += 0.0018 * dz(y - 1.66, 0.012) * ss(0.024, 0.006, Math.abs(x)) * ss(0.1, 0.14, z); },
  typ_diam: (x, y, z, o) => { obrys(x, y, z, o, [[1.6, 0], [1.645, -0.06], [1.683, -0.055], [1.705, -0.03], [1.735, 0.02], [1.755, 0.042], [1.775, 0.02], [1.8, -0.03], [1.84, 0]]); policzek(x, y, z, o, -0.0026, 1.706); const w = dz(Math.abs(x) - 0.059, 0.013) * dz(y - 1.745, 0.011) * ss(0.08, 0.11, z); o[0] += Math.sign(x) * 0.0018 * w; o[2] += 0.0016 * w; },
  typ_grusz: (x, y, z, o) => { obrys(x, y, z, o, [[1.6, 0], [1.645, 0.03], [1.665, 0.065], [1.685, 0.082], [1.705, 0.074], [1.735, 0.025], [1.765, -0.015], [1.8, -0.035], [1.84, 0]]); policzek(x, y, z, o, 0.0024, 1.7); },
  // nos: szeroki albo wąski grzbiet; krzywy (po złamaniu) — grzbiet w jedną stronę, czubek w drugą
  nos_grzb: (x, y, z, o) => { o[0] += x * 0.3 * ss(1.722, 1.753, y) /* przejście przez całą dolną połowę nosa: na 13 mm wąski grzbiet robił nad czubkiem talię */ * ss(1.78, 1.764, y) * ss(0.019, 0.011, Math.abs(x)) * ss(0.15, 0.158, z); },
  nos_krzywy: (x, y, z, o) => { o[0] += (0.0032 * dz(y - 1.747, 0.0125) - 0.0014 * dz(y - 1.726, 0.0085)) * ss(0.024, 0.012, Math.abs(x)) * ss(0.148, 0.16, z); },
  // łuk nadoczodołowy wysunięty (dodatni) albo płaski
  /* łuk brwiowy modelu: jedna prosta półka przez całe czoło (7 mm na jednostkę, także pośrodku) — pod nią między brwiami leżał ciemny pas i brwi wyglądały na zrośnięte. U ludzi to dwa osobne wzgórki, a gładyszka jest jaśniejsza od czoła (28 portretów). */
  brwi_luk: (x, _y, _z, o) => { o[2] *= 0.6 - 0.36 * ss(0.021, 0.007, Math.abs(x)); },
  luk_brwi: (x, y, z, o) => { const a = Math.abs(x); o[2] += 0.0032 * dz(y - 1.787, 0.0105) * ss(0.056, 0.036, a) * ss(0.13, 0.15, z) * (0.75 + 0.25 * dz(a - 0.024, 0.014)); },
  // wysunięty nos nie ciągnie za sobą warg: morf modelu przesuwał też skórę nad czerwienią i brzeg wargi zapadał się pod nią w ciemny rowek
  nos_wysun: (_x, y, _z, o) => { if (y < 1.7145) { const k = ss(1.7005, 1.7145, y); o[0] *= k; o[1] *= k; o[2] *= k; } },
  // usta: łuk Kupidyna wyraźny (dodatni) albo prosty brzeg; wargi wysunięte albo cofnięte
  afryka: (x, y, z, o) => { const w = ss(0.034, 0.010, Math.abs(x)) * ss(0.13, 0.15, z); o[1] += 0.0024 * dz(y - 1.6808, 0.0042) * w; o[2] -= 0.0011 * dz(y - 1.6855, 0.006) * w; }, // dolna warga pełna, ale nie 16 mm wysoka i nie zwisająca
  usta_luk: (x, y, z, o) => { const a = Math.abs(x), f = ss(0.12, 0.14, z); o[1] += f * ((0.0011 * dz(a - 0.0068, 0.0036) - 0.001 * dz(a, 0.0032)) * dz(y - 1.7006, 0.0034) + (0.0008 * dz(a - 0.0105, 0.005) - 0.0008 * dz(a, 0.0045)) * dz(y - 1.6935, 0.0026)); }, // linia ust: od prostej do wyraźnie falistej
  usta_kaciki: (x, _y, _z, o) => { o[1] *= 1 - 0.4 * dz(Math.abs(x) - 0.0165, 0.005); }, // opada (albo unosi się) sam kącik: ruch zaczynał się już w połowie wargi i niżej położone kąciki robiły smutną minę
  usta_wysun: (x, y, z, o) => { o[2] += 0.0028 * dz(y - 1.692, 0.0115) * ss(0.036, 0.012, Math.abs(x)) * ss(0.13, 0.15, z); },
  // nierówność twarzy: broda w bok, jeden kącik ust i jedna brew wyżej
  asym_twarz: (x, y, z, o) => { const b = Math.tanh(x / 0.018); o[0] += 0.0014 * ss(1.706, 1.652, y) * ss(0.05, 0.11, z) * ss(1.6, 1.64, y); o[1] += b * (0.0010 * dz(y - 1.6925, 0.009) * ss(0.045, 0.03, Math.abs(x)) * ss(0.13, 0.15, z) - 0.0007 * dz(y - 1.791, 0.0085) * ss(0.13, 0.15, z)); }, // usta pochylone do 1,5–2,5°, brwi i broda 1–2 mm jak u ludzi (przechył ust na portretach ±1,3°, było ±0,7)
  // uszy: płatek długi i luźny (dodatni) albo krótki, przyrośnięty; góra małżowiny szersza i odstająca albo wąska; pochylenie; szerokość
  ucho_platek: (x, y, z, o) => { const w = ucho(x, y, z); if (!w) return; const d = ss(1.744, 1.7225, y) * w; o[1] -= 0.0052 * d; o[2] += 0.0012 * d * (z - 0.05 > 0 ? 1 : -1); o[0] += Math.sign(x) * 0.0012 * d; },
  ucho_gora: (x, y, z, o) => { const w = ucho(x, y, z); if (!w) return; const d = ss(1.758, 1.788, y) * w; o[0] += Math.sign(x) * 0.0045 * d * ss(0.062, 0.03, z); o[1] += 0.0026 * d; o[2] -= 0.0026 * d; },
  ucho_kat: (x, y, z, o) => { const w = ucho(x, y, z) * 0.17; if (!w) return; o[1] += (z - 0.058) * w; o[2] -= (y - 1.757) * w; },
  ucho_szer: (x, y, z, o) => { const w = ucho(x, y, z); if (w) o[2] += (z - 0.064) * 0.17 * w; },
  // szeroka żuchwa: kąt niżej i na zewnątrz; ujemna: zwężenie ku brodzie, kąt wyżej
  szczeka: (x, y, z, o) => { const w = zuchwa(x, y, z) * ss(1.722, 1.686, y), k = dz(Math.abs(x) - 0.058, 0.024) * dz(y - 1.686, 0.028) * dz(z - 0.075, 0.045); o[0] += x * (0.06 * w + 0.015 * k); o[1] -= 0.002 * k; },
  // czerwień górna: brzeg wyżej (łuk Kupidyna przy 6 mm od środka), zwęża się ku kącikom
  usta_gorna: (x, y, z, o) => { o[2] *= 1 - 0.5 * dz(y - 1.6965, 0.0022); /* cienka górna warga miała kilka schodków jeden pod drugim */ const a = Math.abs(x), w = dz(y - 1.7008, 0.0032) * ss(0.031, 0.013, a) * ss(0.12, 0.14, z); o[1] += 0.0018 * w * (1 + 0.35 * dz(a - 0.006, 0.004) - 0.25 * dz(a, 0.003)); },
  usta_dolna: (x, y, z, o) => { const w = dz(y - 1.683, 0.0036) * ss(0.033, 0.011, Math.abs(x)) * ss(0.12, 0.14, z); o[1] -= 0.0021 * w; o[2] += 0.0006 * w; },
  // górna czerwień unosi się w całości: morfy min podnosiły jej dół o 6 mm, a górny brzeg o 4 (albo ściągały go w dół) i przy kilku minach naraz warga przenikała sama przez siebie
  e_wargaGora: (x, y, z, o) => { o[1] += 0.0015 * czerwien(x, y, z); },
  e_rozciag: (x, y, z, o) => { o[1] += 0.0013 * czerwien(x, y, z); },
  e_policzkiUn: (x, y, z, o) => { o[1] += 0.0009 * czerwien(x, y, z); },
  // kąt oczu: w modelu odwrotnie niż opis w edytorze (dodatni opuszczał zewnętrzny kącik) i ledwo widoczny (0,8 mm)
  oczy_kat: (_x, _y, _z, o) => { o[0] *= -2.4; o[1] *= -2.4; o[2] *= -2.4; },
  // czubek nosa: dodatni — szeroki, okrągły, ujemny — wąski, ostry
  nos_skrzydla: (x, y, z, o) => { o[0] += x * 0.2 * dz(y - 1.727, 0.0115) * ss(0.152, 0.18, z) * ss(0.034, 0.022, Math.abs(x)); }, // całe skrzydełko aż do policzka — zwężany był tylko przód i zostawał ostry rowek
};
/** Cechy, których model nie miał — nowe morfy skóry (na rzęsach tylko te przy oku). */
const RZES = new Set([POWIEKI, "powieka_fald", "oczy_kat"]);
const PORTRET = { S: 0.9, T: [0, 1.7736, 0.1379] } as const; // jak wlosyModelu.DOPAS_S / DOPAS_T (tam z three.js i całą głową)
let portretD: { base: Float32Array; d: [string, Float32Array][] } | null = null;
/** Portret z menu (AW1): te same poprawki bryły na głowie portretu. `base` — położenia spoczynkowe, `pos` — wynik po morfach. Układ: x_modelu = x_portretu / S + T (wlosyModelu.DOPAS_S, DOPAS_T). */
export function ksztaltPortretu(base: Float32Array, morfy: Record<string, number>, pos: Float32Array): void {
  const S = PORTRET.S, T = PORTRET.T; if (portretD?.base !== base) portretD = { base, d: Object.entries(DODATKI).filter(([n]) => n !== "szczeka" && n !== "oczy_kat" /* morf szczęki portretu sam ma pełną siłę */).map(([n, f]) => { const D = new Float32Array(base.length), o: [number, number, number] = [0, 0, 0]; for (let i = 0; i < base.length; i += 3) { const y = base[i + 1] / S + T[1]; if (y < 1.585) continue; o[0] = o[1] = o[2] = 0; f(base[i] / S + T[0], y, base[i + 2] / S + T[2], o); D[i] = o[0] * S; D[i + 1] = o[1] * S; D[i + 2] = o[2] * S; } return [n, D]; }) };
  for (const [n, D] of portretD.d) { const w = n === KOREKTA ? 1 : morfy[n] ?? (n === POWIEKI ? 1 : 0); if (Math.abs(w) > 1e-3) for (let i = 0; i < D.length; i++) pos[i] += D[i] * w; }
}
/** Dodatkowy morf: skóra i rzęsy wokół oka odsunięte od gałki, waga 1 = 1 mm. U ok. 11% osób kształt oczu wpychał skórę w gałkę i pod okiem albo za kącikiem prześwitywała biała plama. */
export const OKO = "oko4k";
interface DaneOka { c: number[]; r: number; /** przesunięcie gałki na jednostkę wagi morfu */ d: [string, number[]][]; /** widoczna skóra przed gałką (lewe oko; prawe jest odbiciem) */ pier: number[]; sila: number[] }
const OKA = new WeakMap<THREE.BufferGeometry, DaneOka>();
/** Środek i promień lewej gałki, ruch jej środka w morfach kształtu. */
function zmierzGalke(m: THREE.Mesh): Omit<DaneOka, "pier" | "sila"> {
  const P = m.geometry.getAttribute("position") as Atr, M = (m.geometry.morphAttributes.position ?? []) as Atr[], L: number[] = [], a = [9, 9, 9], b = [-9, -9, -9]; for (let i = 0; i < P.count; i++) if (P.getX(i) > 0) { L.push(i); for (let k = 0; k < 3; k++) { const v = P.getComponent(i, k); a[k] = Math.min(a[k], v); b[k] = Math.max(b[k], v); } }
  const d = Object.entries(m.morphTargetDictionary ?? {}).filter(([n]) => !n.startsWith("e_")).map(([n, j]) => [n, [0, 1, 2].map((k) => L.reduce((s, i) => s + M[j].getComponent(i, k), 0) / L.length)] as [string, number[]]).filter(([, v]) => Math.hypot(...v) > 1e-5); const r = (b[0] - a[0]) / 2; return { c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[2] - r], r, d }; // siatka to tylko przednia część kuli — środek z promienia, nie z połowy głębokości
}
/** O ile milimetrów odsunąć skórę wokół oka u tej osoby (waga morfu OKO). */
export function zapasOka(m: THREE.Mesh, waga: (n: string) => number): number {
  const o = OKA.get(m.geometry), P = m.geometry.getAttribute("position") as Atr, M = m.geometry.morphAttributes.position as Atr[] | undefined; if (!o || !M) return 0; const c = [...o.c]; for (const [n, v] of o.d) { const w = waga(n); if (w) for (let k = 0; k < 3; k++) c[k] += v[k] * w; }
  const akt = Object.entries(m.morphTargetDictionary ?? {}).filter(([n]) => n !== OKO && !n.startsWith("e_")).map(([n, j]) => [M[j], waga(n)] as const).filter(([, w]) => Math.abs(w) > 1e-4); let z = 0;
  o.pier.forEach((i, k) => { let x = P.getX(i) - c[0], y = P.getY(i) - c[1], q = P.getZ(i) - c[2]; for (const [a, w] of akt) { x += w * a.getX(i); y += w * a.getY(i); q += w * a.getZ(i); } z = Math.max(z, (o.r + 4e-4 - Math.hypot(x, y, q)) / o.sila[k]); }); return Math.min(3, z * 1e3);
}
/** Rzęsy krótsze o 1/5 i cieńsze (waga 1 — mężczyzna): karty miały 0,3 mm szerokości i z bliska wyglądały jak doklejone. Kawałek = 4 pary punktów od nasady do końca. */
export const RZESY_KR = "rzesy_kr";
function skrocRzesy(m: THREE.Mesh, g: THREE.BufferGeometry, P: Atr, d: Record<string, number>, M: Atr[]): void {
  if (d[RZESY_KR] != null || P.count % 8) return; const T = new Float32Array(P.count * 3), s = (i: number, k: number) => (P.getComponent(i, k) + P.getComponent(i + 1, k)) / 2;
  for (let b = 0; b < P.count; b += 8) for (let q = 0; q < 8; q += 2) for (let k = 0; k < 3; k++) { const n0 = s(b, k), c = s(b + q, k); for (const i of [b + q, b + q + 1]) T[i * 3 + k] = n0 + (c - n0) * 0.8 + (P.getComponent(i, k) - c) * 0.5 - P.getComponent(i, k); }
  d[RZESY_KR] = M.length; const a = new THREE.BufferAttribute(T, 3); a.name = RZESY_KR; M.push(a); m.morphTargetInfluences?.push(1); void g;
}
/** Wargi i bruzda pod nimi (bez wnętrza ust): siatka modelu miała tu cztery kolumny punktów na pół ust i usta z bliska były kanciaste. */
const OKOLICA_UST = (x: number, y: number, z: number) => Math.abs(x) < 0.0312 && y > 1.6665 && y < 1.7065 && z > 0.152;
/** Małżowina i płatek ucha: obrys z przodu i z boku był wielokątem. */
const UCHO_GESTE = (x: number, y: number, z: number) => (Math.abs(x) > 0.079 || (Math.abs(x) > 0.0735 && y > 1.708 && y < 1.7265)) && y > 1.7 && y < 1.816 && z > 0.02 && z < 0.08;
/** Broda i dolny brzeg żuchwy: krawędzie 8–20 mm na tak ciasnym łuku dawały w zbliżeniu obrys z odcinków. */
const BRODA = (x: number, y: number, z: number) => y > 1.598 && y < 1.675 && Math.abs(x) < 0.07 && z > 0.07;
/** Raz po wczytaniu modelu, na wspólnych geometriach skóry (plan bliski i dalsze). */
export function poprawMorfyTwarzy(scena: THREE.Object3D): void {
  scena.traverse((ob) => { const m = ob as THREE.Mesh; if (m.isMesh && (Array.isArray(m.material) ? m.material[0] : m.material)?.name === "SkoraLod") naprawUvPoUproszczeniu(m.geometry); }); // dalsze plany bez smug z niewłaściwego kawałka mapy skóry
  poprawMorfyKonczyn(scena); // zanim siatki się zagęszczą: kształty budowy bez przesuwania skóry wzdłuż kości
  zageszczSkoreKolana(scena); // najpierw kolano, czaszka i palce (stała numeracja punktów), usta i uszy dochodzą na końcu
  let zeby: [THREE.BufferGeometry, Atr | undefined] | undefined; const jezyki: [THREE.BufferGeometry, Atr | undefined][] = []; let oko: Omit<DaneOka, "pier" | "sila"> | undefined; scena.traverse((ob) => { const m = ob as THREE.Mesh; if (m.isMesh && !oko && (Array.isArray(m.material) ? m.material[0] : m.material)?.name === "Oczy") oko = zmierzGalke(m); });
  scena.traverse((ob) => {
    const m = ob as THREE.Mesh; if (!m.isMesh) return; const n = (Array.isArray(m.material) ? m.material[0] : m.material)?.name, g = m.geometry; if (n === "Skora" && !g.userData.twarz4k && g.morphAttributes.position?.length) { g.userData.indeksBazowy = g.getIndex()?.array; /* siatka sprzed zagęszczenia ust i uszu (te same numery punktów): z niej liczy się lekka lista trójkątów kibica — scripts/kibice3d/indeksy.ts */ for (const o of [OKOLICA_UST, UCHO_GESTE]) zageszczObszar(g, o, 2e-4, 1); zageszczObszar(g, BRODA, 0.006, 2); } /* te same trójkąty PN co kolano i czaszka */ const P = g.getAttribute("position") as Atr, d = m.morphTargetDictionary, M = g.morphAttributes.position as Atr[] | undefined; if (g.userData.twarz4k) return;
    if (n === "Zeby" || n === "Jezyk") { g.userData.twarz4k = true; for (let i = 0; i < P.count; i++) { const x = P.getX(i), a = Math.abs(x); P.setXY(i, a > 0.016 ? Math.sign(x) * (0.016 + (a - 0.016) * 0.5) : x, P.getY(i) - 0.0022); } P.needsUpdate = true; if (d && M?.length && d[DZIECKO] == null) { const T = new Float32Array(P.count * 3), k = skrotTwarzy(1.6935); for (let i = 0; i < P.count; i++) { T[i * 3 + 1] = k; T[i * 3 + 2] = -0.0019; } d[DZIECKO] = M.length; const a = new THREE.BufferAttribute(T, 3); a.name = DZIECKO; M.push(a); m.morphTargetInfluences?.push(0); } /* dziecko: zęby i język za wyżej położonymi ustami */ if (n === "Zeby" && d) { zeby = [g, M?.[d.e_szczeka]]; miaryZebow(g, M?.[d.e_szczeka]); } else if (d) jezyki.push([g, M?.[d.e_szczeka]]); return; } // łuk zębów modelu miał 74 mm szerokości: przy wąskiej żuchwie trzonowce wychodziły przez policzek; w uśmiechu widać tylko przednie, a te zostają bez zmian
    // film łzowy (Rogowka) rozciągał się razem z powiekami i wystawał jako biała plama za zewnętrznym kącikiem: poza rogówką leży 0,07 mm nad gałką (przy 0,2 mm przebijał dolną powiekę kobiet białą kreską) i jedzie z nią sztywno
    if (n === "Rogowka" && oko && d && M?.length) { g.userData.twarz4k = true; const { c, r, d: ruch } = oko, ile = P.count; for (let v = 0; v < ile; v++) { const zn = P.getX(v) < 0 ? -1 : 1, x = Math.abs(P.getX(v)) - c[0], y = P.getY(v) - c[1], z = P.getZ(v) - c[2], l = Math.hypot(x, y, z) || 1, t = ss(0.86, 0.76, z / l), k = (l + (Math.min(l, r + 7e-5) - l) * t) / l; P.setXYZ(v, zn * (c[0] + x * k), c[1] + y * k, c[2] + z * k); } P.needsUpdate = true;
      const R = new Map(ruch); for (const [nazwa, j] of Object.entries(d)) { if (nazwa.startsWith("e_")) continue; const w = R.get(nazwa) ?? [0, 0, 0], T = new Float32Array(ile * 3); for (let v = 0; v < ile; v++) T.set([P.getX(v) < 0 ? -w[0] : w[0], w[1], w[2]], v * 3); const a = new THREE.BufferAttribute(T, 3); a.name = M[j].name; M[j] = a; } return; }
    if (oko && d && M?.length && d[OKO] == null && (n === "Skora" || n === "Rzesy")) { const { c, r } = oko, T = new Float32Array(P.count * 3), N = g.getAttribute("normal") as Atr | undefined, pier: number[] = [], sila: number[] = [];
      for (let v = 0; v < P.count; v++) { const zn = P.getX(v) < 0 ? -1 : 1, x = Math.abs(P.getX(v)) - c[0], y = P.getY(v) - c[1], z = P.getZ(v) - c[2], l = Math.hypot(x, y, z); if (l > r + 0.011 || l < 1e-4) continue; const f = (n === "Skora" ? ss(r - 0.0015, r + 2e-4, l) : 1) * ss(r + 0.011, r + 0.0035, l) * ss(-0.002, 0.003, z); if (!f) continue; T.set([(zn * x / l) * f * 1e-3, (y / l) * f * 1e-3, (z / l) * f * 1e-3], v * 3);
        if (n === "Skora" && zn > 0 && N && f > 0.3 && l > r + 2e-4 && l < r + 0.007 && z > 0.0015 && (N.getX(v) * x + N.getY(v) * y + N.getZ(v) * z) / l > 0.45) { pier.push(v); sila.push(f); } }
      { d[OKO] = M.length; const a = new THREE.BufferAttribute(T, 3); a.name = OKO; M.push(a); m.morphTargetInfluences?.push(0); } if (n === "Skora") OKA.set(g, { ...oko, pier, sila }); }
    if (n === "StrojLod" && d && M?.length && d[DZIECKO] == null) { const C = g.getAttribute("_czesc") as Atr | undefined, T = new Float32Array(P.count * 3), o: Przes = [0, 0, 0]; if (!C) return; g.userData.twarz4k = true; for (let v = 0; v < P.count; v++) if (Math.round(C.getX(v)) === 9) { o[0] = o[1] = o[2] = 0; glowaDziecka(P.getX(v), P.getY(v), P.getZ(v), o); T.set(o, v * 3); } d[DZIECKO] = M.length; const a = new THREE.BufferAttribute(T, 3); a.name = DZIECKO; M.push(a); m.morphTargetInfluences?.push(0); return; } // bryła włosów dalszych planów rośnie razem z czaszką dziecka — inaczej do czasu mapy twarzy skóra wychodziła przez włosy
    if ((n !== "Skora" && n !== "SkoraLod" && n !== "Rzesy") || !d || !M?.length) return; g.userData.twarz4k = true; if (n === "Rzesy") skrocRzesy(m, g, P, d, M); const cz = g.getAttribute("_czesc") as Atr | undefined, ile = P.count;
    for (const [nazwa, f] of Object.entries(DODATKI)) { const i = d[nazwa], z = i != null ? M[i] : undefined; if (n === "Rzesy" && !RZES.has(nazwa)) continue; if (i == null) DODANE.add(nazwa); const T = new Float32Array(ile * 3), o: Przes = [0, 0, 0];
      for (let v = 0; v < ile; v++) { o[0] = z ? z.getX(v) : 0; o[1] = z ? z.getY(v) : 0; o[2] = z ? z.getZ(v) : 0; const y = P.getY(v); if (y > 1.585 && (!cz || Math.round(cz.getX(v)) === 0)) f(P.getX(v), y, P.getZ(v), o); T.set(o, v * 3); }
      const a = new THREE.BufferAttribute(T, 3); a.name = z?.name ?? nazwa; if (i != null) M[i] = a; else { d[nazwa] = M.length; M.push(a); m.morphTargetInfluences?.push(nazwa === KOREKTA || nazwa === POWIEKI ? 1 : 0); } }
    if (n !== "Rzesy") minyUst(g, d, M); if (n === "Skora") { schowajWnetrzeUst(g, d, M); dodajDomkniecie(m, g, d, M); }
  });
  if (zeby) for (const [g, j] of jezyki) jezykZaZuchwa(g, j, zeby[0], zeby[1]);
}
/** poprawMorfyTwarzy w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function poprawMorfyTwarzyKroki(scena: THREE.Object3D): Promise<void> {
  scena.traverse((ob) => { const m = ob as THREE.Mesh; if (m.isMesh && (Array.isArray(m.material) ? m.material[0] : m.material)?.name === "SkoraLod") naprawUvPoUproszczeniu(m.geometry); }); // dalsze plany bez smug z niewłaściwego kawałka mapy skóry
  if (pora()) await oddechKroku(); poprawMorfyKonczyn(scena); // zanim siatki się zagęszczą: kształty budowy bez przesuwania skóry wzdłuż kości
  if (pora()) await oddechKroku(); (await zageszczSkoreKolanaKroki(scena)); // najpierw kolano, czaszka i palce (stała numeracja punktów), usta i uszy dochodzą na końcu
  if (pora()) await oddechKroku(); let zeby: [THREE.BufferGeometry, Atr | undefined] | undefined; if (pora()) await oddechKroku(); const jezyki: [THREE.BufferGeometry, Atr | undefined][] = []; if (pora()) await oddechKroku(); let oko: Omit<DaneOka, "pier" | "sila"> | undefined; if (pora()) await oddechKroku(); scena.traverse((ob) => { const m = ob as THREE.Mesh; if (m.isMesh && !oko && (Array.isArray(m.material) ? m.material[0] : m.material)?.name === "Oczy") oko = zmierzGalke(m); });
  if (pora()) await oddechKroku(); (await drzewoKroki(scena, async (ob) => {
    const m = ob as THREE.Mesh; if (pora()) await oddechKroku(); if (!m.isMesh) return; if (pora()) await oddechKroku(); const n = (Array.isArray(m.material) ? m.material[0] : m.material)?.name, g = m.geometry; if (pora()) await oddechKroku(); if (n === "Skora" && !g.userData.twarz4k && g.morphAttributes.position?.length) { if (pora()) await oddechKroku(); g.userData.indeksBazowy = g.getIndex()?.array; /* siatka sprzed zagęszczenia ust i uszu (te same numery punktów): z niej liczy się lekka lista trójkątów kibica — scripts/kibice3d/indeksy.ts */ if (pora()) await oddechKroku(); for (const o of [OKOLICA_UST, UCHO_GESTE]) { if (poraP(kL0_)) await oddechKroku(); (await zageszczObszarKroki(g, o, 2e-4, 1)); } if (pora()) await oddechKroku(); (await zageszczObszarKroki(g, BRODA, 0.006, 2)); } /* te same trójkąty PN co kolano i czaszka */ if (pora()) await oddechKroku(); const P = g.getAttribute("position") as Atr, d = m.morphTargetDictionary, M = g.morphAttributes.position as Atr[] | undefined; if (pora()) await oddechKroku(); if (g.userData.twarz4k) return;
    if (pora()) await oddechKroku(); if (n === "Zeby" || n === "Jezyk") { if (pora()) await oddechKroku(); g.userData.twarz4k = true; if (pora()) await oddechKroku(); for (let i = 0; i < P.count; i++) { if (poraP(kL2_)) await oddechKroku();  const x = P.getX(i), a = Math.abs(x); if (poraP(kL1_)) await oddechKroku(); P.setXY(i, a > 0.016 ? Math.sign(x) * (0.016 + (a - 0.016) * 0.5) : x, P.getY(i) - 0.0022); } if (pora()) await oddechKroku(); P.needsUpdate = true; if (pora()) await oddechKroku(); if (d && M?.length && d[DZIECKO] == null) { if (pora()) await oddechKroku(); const T = new Float32Array(P.count * 3), k = skrotTwarzy(1.6935); if (pora()) await oddechKroku(); for (let i = 0; i < P.count; i++) { if (poraP(kL3_)) await oddechKroku();  T[i * 3 + 1] = k; T[i * 3 + 2] = -0.0019; } if (pora()) await oddechKroku(); d[DZIECKO] = M.length; if (pora()) await oddechKroku(); const a = new THREE.BufferAttribute(T, 3); if (pora()) await oddechKroku(); a.name = DZIECKO; if (pora()) await oddechKroku(); M.push(a); if (pora()) await oddechKroku(); m.morphTargetInfluences?.push(0); } /* dziecko: zęby i język za wyżej położonymi ustami */ if (pora()) await oddechKroku(); if (n === "Zeby" && d) { if (pora()) await oddechKroku(); zeby = [g, M?.[d.e_szczeka]]; if (pora()) await oddechKroku(); miaryZebow(g, M?.[d.e_szczeka]); } else if (d) jezyki.push([g, M?.[d.e_szczeka]]); if (pora()) await oddechKroku(); return; } // łuk zębów modelu miał 74 mm szerokości: przy wąskiej żuchwie trzonowce wychodziły przez policzek; w uśmiechu widać tylko przednie, a te zostają bez zmian
    // film łzowy (Rogowka) rozciągał się razem z powiekami i wystawał jako biała plama za zewnętrznym kącikiem: poza rogówką leży 0,07 mm nad gałką (przy 0,2 mm przebijał dolną powiekę kobiet białą kreską) i jedzie z nią sztywno
    if (pora()) await oddechKroku(); if (n === "Rogowka" && oko && d && M?.length) { if (pora()) await oddechKroku(); g.userData.twarz4k = true; if (pora()) await oddechKroku(); const { c, r, d: ruch } = oko, ile = P.count; if (pora()) await oddechKroku(); for (let v = 0; v < ile; v++) { if (poraP(kL5_)) await oddechKroku();  const zn = P.getX(v) < 0 ? -1 : 1, x = Math.abs(P.getX(v)) - c[0], y = P.getY(v) - c[1], z = P.getZ(v) - c[2], l = Math.hypot(x, y, z) || 1, t = ss(0.86, 0.76, z / l), k = (l + (Math.min(l, r + 7e-5) - l) * t) / l; if (poraP(kL4_)) await oddechKroku(); P.setXYZ(v, zn * (c[0] + x * k), c[1] + y * k, c[2] + z * k); } if (pora()) await oddechKroku(); P.needsUpdate = true;
      if (pora()) await oddechKroku(); const R = new Map(ruch); if (pora()) await oddechKroku(); for (const [nazwa, j] of Object.entries(d)) { if (poraP(kL8_)) await oddechKroku();  if (nazwa.startsWith("e_")) continue; if (poraP(kL6_)) await oddechKroku(); const w = R.get(nazwa) ?? [0, 0, 0], T = new Float32Array(ile * 3); if (poraP(kL7_)) await oddechKroku(); for (let v = 0; v < ile; v++) T.set([P.getX(v) < 0 ? -w[0] : w[0], w[1], w[2]], v * 3); const a = new THREE.BufferAttribute(T, 3); a.name = M[j].name; M[j] = a; } if (pora()) await oddechKroku(); return; }
    if (pora()) await oddechKroku(); if (oko && d && M?.length && d[OKO] == null && (n === "Skora" || n === "Rzesy")) { if (pora()) await oddechKroku(); const { c, r } = oko, T = new Float32Array(P.count * 3), N = g.getAttribute("normal") as Atr | undefined, pier: number[] = [], sila: number[] = [];
      if (pora()) await oddechKroku(); for (let v = 0; v < P.count; v++) { if (poraP(kL13_)) await oddechKroku();  const zn = P.getX(v) < 0 ? -1 : 1, x = Math.abs(P.getX(v)) - c[0], y = P.getY(v) - c[1], z = P.getZ(v) - c[2], l = Math.hypot(x, y, z); if (l > r + 0.011 || l < 1e-4) continue; if (poraP(kL9_)) await oddechKroku(); const f = (n === "Skora" ? ss(r - 0.0015, r + 2e-4, l) : 1) * ss(r + 0.011, r + 0.0035, l) * ss(-0.002, 0.003, z); if (!f) continue; if (poraP(kL10_)) await oddechKroku(); T.set([(zn * x / l) * f * 1e-3, (y / l) * f * 1e-3, (z / l) * f * 1e-3], v * 3);
        if (poraP(kL12_)) await oddechKroku(); if (n === "Skora" && zn > 0 && N && f > 0.3 && l > r + 2e-4 && l < r + 0.007 && z > 0.0015 && (N.getX(v) * x + N.getY(v) * y + N.getZ(v) * z) / l > 0.45) { pier.push(v); if (poraP(kL11_)) await oddechKroku(); sila.push(f); } }
      if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); d[OKO] = M.length; if (pora()) await oddechKroku(); const a = new THREE.BufferAttribute(T, 3); if (pora()) await oddechKroku(); a.name = OKO; if (pora()) await oddechKroku(); M.push(a); if (pora()) await oddechKroku(); m.morphTargetInfluences?.push(0); } if (pora()) await oddechKroku(); if (n === "Skora") OKA.set(g, { ...oko, pier, sila }); }
    if (pora()) await oddechKroku(); if (n === "StrojLod" && d && M?.length && d[DZIECKO] == null) { if (pora()) await oddechKroku(); const C = g.getAttribute("_czesc") as Atr | undefined, T = new Float32Array(P.count * 3), o: Przes = [0, 0, 0]; if (pora()) await oddechKroku(); if (!C) return; if (pora()) await oddechKroku(); g.userData.twarz4k = true; if (pora()) await oddechKroku(); for (let v = 0; v < P.count; v++) { if (poraP(kL16_)) await oddechKroku(); if (Math.round(C.getX(v)) === 9) { o[0] = o[1] = o[2] = 0; if (poraP(kL14_)) await oddechKroku(); glowaDziecka(P.getX(v), P.getY(v), P.getZ(v), o); if (poraP(kL15_)) await oddechKroku(); T.set(o, v * 3); } } if (pora()) await oddechKroku(); d[DZIECKO] = M.length; if (pora()) await oddechKroku(); const a = new THREE.BufferAttribute(T, 3); if (pora()) await oddechKroku(); a.name = DZIECKO; if (pora()) await oddechKroku(); M.push(a); if (pora()) await oddechKroku(); m.morphTargetInfluences?.push(0); if (pora()) await oddechKroku(); return; } // bryła włosów dalszych planów rośnie razem z czaszką dziecka — inaczej do czasu mapy twarzy skóra wychodziła przez włosy
    if (pora()) await oddechKroku(); if ((n !== "Skora" && n !== "SkoraLod" && n !== "Rzesy") || !d || !M?.length) return; if (pora()) await oddechKroku(); g.userData.twarz4k = true; if (pora()) await oddechKroku(); if (n === "Rzesy") skrocRzesy(m, g, P, d, M); if (pora()) await oddechKroku(); const cz = g.getAttribute("_czesc") as Atr | undefined, ile = P.count;
    if (pora()) await oddechKroku(); for (const [nazwa, f] of Object.entries(DODATKI)) { if (poraP(kL28_)) await oddechKroku();  const i = d[nazwa], z = i != null ? M[i] : undefined; if (poraP(kL17_)) await oddechKroku(); if (n === "Rzesy" && !RZES.has(nazwa)) continue; if (poraP(kL18_)) await oddechKroku(); if (i == null) DODANE.add(nazwa); const T = new Float32Array(ile * 3), o: Przes = [0, 0, 0];
      if (poraP(kL24_)) await oddechKroku(); for (let v = 0; v < ile; v++) { o[0] = z ? z.getX(v) : 0; if (poraP(kL19_)) await oddechKroku(); o[1] = z ? z.getY(v) : 0; if (poraP(kL20_)) await oddechKroku(); o[2] = z ? z.getZ(v) : 0; if (poraP(kL21_)) await oddechKroku(); const y = P.getY(v); if (poraP(kL22_)) await oddechKroku(); if (y > 1.585 && (!cz || Math.round(cz.getX(v)) === 0)) f(P.getX(v), y, P.getZ(v), o); if (poraP(kL23_)) await oddechKroku(); T.set(o, v * 3); }
      const a = new THREE.BufferAttribute(T, 3); a.name = z?.name ?? nazwa; if (poraP(kL27_)) await oddechKroku(); if (i != null) M[i] = a; else { d[nazwa] = M.length; if (poraP(kL25_)) await oddechKroku(); M.push(a); if (poraP(kL26_)) await oddechKroku(); m.morphTargetInfluences?.push(nazwa === KOREKTA || nazwa === POWIEKI ? 1 : 0); } }
    if (pora()) await oddechKroku(); if (n !== "Rzesy") minyUst(g, d, M); if (pora()) await oddechKroku(); if (n === "Skora") { if (pora()) await oddechKroku(); schowajWnetrzeUst(g, d, M); if (pora()) await oddechKroku(); dodajDomkniecie(m, g, d, M); }
  }));
  if (pora()) await oddechKroku(); if (zeby) for (const [g, j] of jezyki) { if (poraP(kL29_)) await oddechKroku(); jezykZaZuchwa(g, j, zeby[0], zeby[1]); }
}

/** Normalne siatki z położeń `X`, punkty zespawane po położeniu spoczynkowym (szwy UV gładkie). */
function normalne(X: Float32Array, I: ArrayLike<number>, rep: Int32Array): Float32Array {
  const N = new Float32Array(X.length); for (let t = 0; t + 2 < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const i of [a, b, c]) { const r = rep[i / 3] * 3; N[r] += nx; N[r + 1] += ny; N[r + 2] += nz; } }
  for (let i = 0; i < rep.length; i++) if (rep[i] === i) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; } for (let i = 0; i < rep.length; i++) if (rep[i] !== i) { const r = rep[i] * 3; N[i * 3] = N[r]; N[i * 3 + 1] = N[r + 1]; N[i * 3 + 2] = N[r + 2]; } return N;
}
const BAZA = new WeakMap<THREE.BufferGeometry, { rep: Int32Array; n0: Float32Array; /** normalna modelu uśredniona w zespawanych punktach */ nB: Float32Array; n: number }>();
/** Punkty, które w świetle mają być jednym: to samo miejsce (do 0,06 mm, szwy UV), a nad brwiami i na czaszce także wąskie paski siatki (dwa rzędy punktów co 0,6–1,3 mm): normalne po obu stronach różniły się
 *  o 5–8° i przez skroń każdej osoby biegła ostra krawędź światła. */
function zespawane(X: Float32Array): Int32Array {
  const ile = X.length / 3, rep = new Int32Array(ile), mp = new Map<number, number[]>(), kl = (a: number, b: number, c: number) => (a + 5e4) * 1e10 + (b + 5e4) * 1e5 + (c + 5e4), T = 6e-5, G = 2e-4;
  for (let i = 0; i < ile; i++) { const x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2], a = Math.floor(x / G), b = Math.floor(y / G), c = Math.floor(z / G); let r = -1;
    for (let da = x - a * G < T ? -1 : 0; r < 0 && da <= (x - a * G > G - T ? 1 : 0); da++) for (let db = y - b * G < T ? -1 : 0; r < 0 && db <= (y - b * G > G - T ? 1 : 0); db++) for (let dc = z - c * G < T ? -1 : 0; r < 0 && dc <= (z - c * G > G - T ? 1 : 0); dc++) for (const j of mp.get(kl(a + da, b + db, c + dc)) ?? []) if (Math.abs(X[j * 3] - x) < T && Math.abs(X[j * 3 + 1] - y) < T && Math.abs(X[j * 3 + 2] - z) < T) { r = j; break; }
    if (r < 0) { r = i; const k = kl(a, b, c); (mp.get(k) ?? mp.set(k, []).get(k)!).push(i); } rep[i] = r; }
  const G2 = 2e-3, T2 = 1.7e-3, m2 = new Map<number, number[]>(), n2 = new Map<number, number>(); for (let i = 0; i < ile; i++) { const x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2]; if (rep[i] !== i || y < 1.795 || (Math.abs(x) > 0.0735 && y < 1.816 && z < 0.092) /* ucho */) continue; const a = Math.floor(x / G2), b = Math.floor(y / G2), c = Math.floor(z / G2); let r = i;
    for (let k = 0; r === i && k < 27; k++) for (const j of m2.get(kl(a + (k % 3) - 1, b + (Math.floor(k / 3) % 3) - 1, c + Math.floor(k / 9) - 1)) ?? []) if (Math.hypot(X[j * 3] - x, X[j * 3 + 1] - y, X[j * 3 + 2] - z) < T2) { r = j; break; }
    if (r === i) { const k = kl(a, b, c); (m2.get(k) ?? m2.set(k, []).get(k)!).push(i); } else n2.set(i, r); }
  for (let i = 0; i < ile; i++) { const r = n2.get(rep[i]); if (r !== undefined) rep[i] = r; } return rep;
}
/** Normalne osoby: normalna modelu + różnica wynikająca z kształtu (bez mimiki). `wagi` — wagi morfów wg numerów, `pomin` — numery mimiki. */
import { normalneOsobySzybko } from "../../mecz2/silnik/obraz/szybkieWczytanie";
export const normalneOsoby = (g: THREE.BufferGeometry, wagi: readonly number[], pomin?: ReadonlySet<number>): Float32Array | null => normalneOsobySzybko(g, wagi, pomin, zespawane);
function normalneOsobyDawne(g: THREE.BufferGeometry, wagi: readonly number[], pomin?: ReadonlySet<number>): Float32Array | null {
  const P = g.getAttribute("position") as Atr, N = g.getAttribute("normal") as Atr | undefined, M = g.morphAttributes.position as Atr[] | undefined, I = g.getIndex()?.array; if (!N || !M?.length || !I) return null; const ile = P.count, X = new Float32Array(ile * 3); for (let i = 0; i < ile; i++) { X[i * 3] = P.getX(i); X[i * 3 + 1] = P.getY(i); X[i * 3 + 2] = P.getZ(i); }
  let b = BAZA.get(g); if (!b || b.n !== ile) { const rep = zespawane(X), nB = new Float32Array(ile * 3); for (let i = 0; i < ile; i++) { const r = rep[i] * 3; nB[r] += N.getX(i); nB[r + 1] += N.getY(i); nB[r + 2] += N.getZ(i); } for (let i = 0; i < ile; i++) { const r = rep[i]; if (r === i) { const l = Math.hypot(nB[i * 3], nB[i * 3 + 1], nB[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) nB[i * 3 + k] /= l; } else for (let k = 0; k < 3; k++) nB[i * 3 + k] = nB[r * 3 + k]; } BAZA.set(g, (b = { rep, n0: normalne(X, I, rep), nB, n: ile })); }
  let zm = false; for (let j = 0; j < M.length; j++) { const w = wagi[j] ?? 0; if (Math.abs(w) < 1e-4 || pomin?.has(j)) continue; zm = true; const a = M[j]; if (a instanceof THREE.BufferAttribute && !a.normalized && a.array instanceof Float32Array) { const A = a.array; for (let i = 0; i < X.length; i++) X[i] += w * A[i]; } else for (let i = 0; i < ile; i++) { X[i * 3] += w * a.getX(i); X[i * 3 + 1] += w * a.getY(i); X[i * 3 + 2] += w * a.getZ(i); } }
  if (!zm) return null; const n1 = normalne(X, I, b.rep), o = new Float32Array(ile * 3);
  for (let i = 0; i < ile; i++) { const k = i * 3, w = ss(1.5, 1.57, P.getY(i)) /* tylko głowa i szyja: doszyty pas skóry pod nogawką ma rzadką siatkę i dostawał pionowe pasy cieni */, B = w > 0 ? b.nB : null, r0 = b.n0, dx = n1[k] - r0[k], dy = n1[k + 1] - r0[k + 1], dz1 = n1[k + 2] - r0[k + 2], f = 1 - 0.9 * w * ss(0.14, 0.5, Math.hypot(dx, dy, dz1)) /* tam, gdzie kształt osoby mocno odbiega od modelu (szyja kobiety), rzeźba modelu — męska krtań i ścięgna — nie pasuje i robiła pod brodą dwa ciemne dołki */, x = (B ? r0[k] + (B[k] - r0[k]) * f : N.getX(i)) + dx * w, y = (B ? r0[k + 1] + (B[k + 1] - r0[k + 1]) * f : N.getY(i)) + dy * w, z = (B ? r0[k + 2] + (B[k + 2] - r0[k + 2]) * f : N.getZ(i)) + dz1 * w, l = Math.hypot(x, y, z) || 1; o[k] = x / l; o[k + 1] = y / l; o[k + 2] = z / l; } return o;
}
const SZER = 256;
export interface UniformyNormalnych { uNorO: { value: THREE.DataTexture | null }; uNorJ: { value: number } }
/** Uniformy materiału skóry; bez danych (`uNorJ` = 0) zostaje normalna modelu. */
export function uniformyNormalnych(): UniformyNormalnych { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return { uNorO: { value: t }, uNorJ: { value: 0 } }; }
/** Uniformy normalnych materiału skóry (nie w userData: klonowanie materiału zapisywałoby teksturę do JSON). */
export const NORMALNE_MATERIALU = new WeakMap<THREE.Material, UniformyNormalnych>();
/** To samo wg siatki twarzy — materiał bywa później sklonowany (tatuaże, jedna skóra ciała). */
export const NORMALNE_SIATKI = new WeakMap<THREE.Object3D, UniformyNormalnych>();
export const GLSL_NORMALNE_DEKL = "uniform sampler2D uNorO; uniform float uNorJ;\n", GLSL_NORMALNE = "#include <beginnormal_vertex>\n  if (uNorJ > 0.5 && position.y > 1.5) /* głowa i szyja; ten sam materiał mają też osobne siatki ud i rąk z inną numeracją wierzchołków */ objectNormal = normalize(texelFetch(uNorO, ivec2(gl_VertexID % 256, gl_VertexID / 256), 0).xyz * 2.0 - 1.0); // światło z kształtu osoby (ksztaltTwarzy4k)";
/** Liczy normalne osoby i wpisuje je do uniformów materiału. Wołać po ustawieniu wag kształtu (twarz i sylwetka). */
export function wpiszNormalne(m: THREE.Mesh, U: UniformyNormalnych): void {
  NORMALNE_SIATKI.set(m, U);
  const d = m.morphTargetDictionary, w = m.morphTargetInfluences; if (!d || !w) return; const mim = new Set(Object.entries(d).filter(([n]) => n.startsWith("e_") || n === "lysy" || n === "grzywka").map(([, i]) => i)), N = normalneOsoby(m.geometry, w, mim); if (!N) return;
  const ile = N.length / 3, wys = Math.ceil(ile / SZER), T = new Uint8Array(SZER * wys * 4); for (let i = 0; i < ile; i++) for (let c = 0; c < 3; c++) T[i * 4 + c] = Math.round((N[i * 3 + c] * 0.5 + 0.5) * 255); U.uNorO.value?.dispose();
  const t = new THREE.DataTexture(T, SZER, wys, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; t.name = "normalneOsoby"; teksturaNaKarcie(t); t.needsUpdate = true; zglosObraz(t); U.uNorO.value = t; U.uNorJ.value = 1;
}

/** Domknięcie ust w trzech strefach (środek, bok, kącik): waga 1 = wargi bliżej o 1 mm (pół milimetra każda). Jeden morf mimiki domykał środek, a przy kącikach zostawała szpara z jasnym paskiem wnętrza wargi. */
export const DOMKNIECIE = ["domk_s", "domk_b", "domk_k"] as const;
const DODANE = new Set<string>([OKO, ...DOMKNIECIE]); // + wszystkie nowe nazwy z DODATKI (dopisuje poprawMorfyTwarzy)
/** Morfy skóry bez dołożonych tutaj (tylko głowa): getry i skarpety budowane ze skóry nogi mają te same morfy co reszta stroju. */
export const morfyCiala = <T extends { name: string }>(M: readonly T[]): T[] => M.filter((m) => !DODANE.has(m.name));
interface Wargi { /** krawędzie siatki [górna warga, dolna warga]: pary numerów wierzchołków */ kraw: [number[], number[]] }
const WARGI = new WeakMap<THREE.BufferGeometry, Wargi>(), strefy = (a: number): [number, number, number] => { const s = ss(0.0115, 0.0065, a), k = ss(0.0145, 0.0195, a); return [s, Math.max(0, 1 - s - k), k * ss(0.0285, 0.0255, a)]; };
/** Morfy domknięcia: wargi rozdzielone po ruchu szczęki (dolna jedzie w dół o ponad 2 cm, górna stoi). */
function dodajDomkniecie(m: THREE.Mesh, g: THREE.BufferGeometry, d: Record<string, number>, M: Atr[]): void {
  const P = g.getAttribute("position") as Atr, J = M[d.e_szczeka]; if (!J || d[DOMKNIECIE[0]] != null) return; const L: [number, number, number][] = []; for (let i = 0; i < P.count; i++) { const a = Math.abs(P.getX(i)), y = P.getY(i); if (a < 0.0285 && y > 1.686 && y < 1.7015 && P.getZ(i) > 0.146) L.push([i, a, -J.getY(i)]); }
  const gora = new Array(29).fill(9) as number[], dol = new Array(29).fill(-9) as number[]; for (const [i, a, j] of L) { const y = P.getY(i); for (let k = Math.max(0, Math.round(a * 1e3) - 2); k <= Math.min(28, Math.round(a * 1e3) + 2); k++) if (j < 0.009) gora[k] = Math.min(gora[k], y); else if (j > 0.018) dol[k] = Math.max(dol[k], y); }
  const T = DOMKNIECIE.map(() => new Float32Array(P.count * 3)), rodz = new Map<number, number>(), kraw: [number[], number[]] = [[], []];
  for (const [i, a, j] of L) { const k = Math.round(a * 1e3), y = P.getY(i), t = Math.max(0, Math.min(1, (j - 0.009) / 0.009)), f = -(1 - t) * (gora[k] < 9 ? ss(0.0055, 0.001, y - gora[k]) : 0) + t * (dol[k] > -9 ? ss(0.0055, 0.001, dol[k] - y) : 0), W = strefy(a); T.forEach((B, q) => { B[i * 3 + 1] = 5e-4 * f * W[q]; });
    if (a < 0.0248 && y > 1.6905 && y < 1.6962) rodz.set(i, j < 0.0125 ? 0 : j > 0.0145 ? 1 : 2); }
  const I = g.getIndex(), byly = new Set<number>(), nI = I ? I.count : 0; for (let t = 0; I && t < nI; t += 3) for (let k = 0; k < 3; k++) { const a = I.getX(t + k), b = I.getX(t + ((k + 1) % 3)), r = rodz.get(a); if (r === undefined || r > 1 || rodz.get(b) !== r) continue; const kl = Math.min(a, b) * P.count + Math.max(a, b); if (!byly.has(kl)) { byly.add(kl); kraw[r].push(a, b); } }
  DOMKNIECIE.forEach((n, q) => { d[n] = M.length; const a = new THREE.BufferAttribute(T[q], 3); a.name = n; M.push(a); m.morphTargetInfluences?.push(0); }); WARGI.set(g, { kraw });
}
/** Wagi domknięcia ust tej osoby w spoczynku: szpara policzona z siatki z jej kształtem i miną, w przekrojach co 1 mm osobno po lewej i prawej (wspólny pomiar obu stron przy pochylonych ustach wychodził za mały i zostawała
 *  kreska 0,2–1,3 mm, przez którą było widać zęby). Zakładka 0,6 mm: oddech w spoczynku opuszcza dolną wargę o 0,27 mm. */
export function domkniecieUst(m: THREE.Mesh, wagi: readonly number[] = m.morphTargetInfluences ?? [], /** mina spoczynkowa osoby (lekki uśmiech rozchylał wargi i było widać zęby) */ mina: Record<string, number> = {}): [number, number, number] {
  const g = zrodloGlowy(m.geometry) /* „Średni”: głowa rysuje się z lżejszej siatki, kształty ma ta */, d = m.morphTargetDictionary, M = g.morphAttributes.position as Atr[] | undefined, W = WARGI.get(g), P = g.getAttribute("position") as Atr, o: [number, number, number] = [0, 0, 0]; if (!d || !M || !W) return o;
  const akt = Object.entries(d).filter(([n]) => (!n.startsWith("e_") || mina[n]) && !n.startsWith("domk_")).map(([n, j]) => [M[j], mina[n] ?? wagi[j] ?? 0] as const).filter(([, w]) => Math.abs(w) > 1e-4), poz = new Map<number, [number, number]>();
  const XY = (i: number) => { let q = poz.get(i); if (!q) { let x = P.getX(i), y = P.getY(i); for (const [a, w] of akt) { x += w * a.getX(i); y += w * a.getY(i); } poz.set(i, (q = [x * 1e3, y * 1e3])); } return q; };
  const D3 = DOMKNIECIE.map((n) => M[d[n]]), Y = (i: number) => XY(i)[1] + (D3[0].getY(i) * o[0] + D3[1].getY(i) * o[1] + D3[2].getY(i) * o[2]) * 1e3;
  for (let n = 0; n < 4; n++) { // wagi dokładane, aż w każdym przekroju od −26 do 26 mm spód górnej wargi zajdzie na wierzch dolnej
    const gora = new Array(53).fill(1e9) as number[], dol = new Array(53).fill(-1e9) as number[], baza = new Array(53).fill(0) as number[]; let brakow = 0;
    W.kraw.forEach((K, r) => { for (let e = 0; e < K.length; e += 2) { const i = K[e], j = K[e + 1], a = XY(i)[0], dx = XY(j)[0] - a; if (Math.abs(dx) < 1e-6) continue; const ya = Y(i), dy = Y(j) - ya; for (let k = Math.max(0, Math.ceil(Math.min(a, a + dx) + 26)), kk = Math.min(52, Math.floor(Math.max(a, a + dx) + 26)); k <= kk; k++) { const f = (k - 26 - a) / dx, y = ya + dy * f; if (r) dol[k] = Math.max(dol[k], y); else if (y < gora[k]) { gora[k] = y; baza[k] = Math.abs(P.getX(i) + (P.getX(j) - P.getX(i)) * f); } } } });
    const o0 = [...o]; for (let k = 0; k < 53; k++) { if (gora[k] > 1e8 || dol[k] < -1e8) continue; const s = strefy(baza[k]), brak = gora[k] - dol[k] + 0.6 - s[0] * (o[0] - o0[0]) - s[1] * (o[1] - o0[1]) - s[2] * (o[2] - o0[2]), q = s[0] * s[0] + s[1] * s[1] + s[2] * s[2]; if (brak > 0.02 && q > 0.2) { brakow++; for (let c = 0; c < 3; c++) o[c] = Math.min(4.8, o[c] + (brak * s[c]) / q); } }
    if (!brakow) break;
  }
  return o;
}
