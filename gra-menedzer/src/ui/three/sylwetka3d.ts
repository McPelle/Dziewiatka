// Sylwetka 3D z prawdziwej budowy ciała (engine/budowa.ts → budowaOsoby: wzrost cm, waga kg, BMI, somatotyp, szerokość).
// 1 jednostka = 1 m: postać ma DOKŁADNIE swój wzrost (czubek głowy nad podeszwą), a szerokość barków, klatki, talii, bioder,
// ud, łydek i ramion wynika z BMI i somatotypu — skalowanie kości (model nie ma morfów ciała, tylko twarzy).
//
// Zasady:
// • Głowa nie rośnie liniowo ze wzrostem (allometria ~wzrost^0,3) — 160 cm ma względnie większą głowę niż 198 cm.
// • Nogi skalują się dokładnie jak cała postać (animacje przesuwają miednicę w jednostkach modelu, więc stopy dalej stoją
//   na murawie); osobnicze proporcje nogi/tułów z DNA idą w długość tułowia, a wzrost i tak wychodzi co do centymetra.
// • Kość dziecka dziedziczy skalę rodzica — każda kość dostaje skalę „docelową” w świecie, a lokalna jest dzielona przez to,
//   co narzuca rodzic (z rzeczywistej orientacji kości w pozie spoczynkowej). Bez tego gruby brzuch pogrubiał też głowę i ręce.
// • Brzuszek (wysokie BMI, endomorfik): talia i dolna klatka głębsze niż szersze; „szczypiorek” (ektomorfik): smukłe kończyny.
import * as THREE from "three";
import { budowaOsoby, type BudowaCiala, type RolaBudowy } from "../../engine/budowa";
import type { RolaOsoby } from "../../engine/dna";
import { celMiar, type MiaryCiala } from "../../engine/miaryCiala";

/** Wysokość czubka głowy (skóra) modelu bazowego nad podłożem [m] i kości głowy — z glb (scripts/budowa3d/mierz). */
const KORONA_MODELU = 1.886, GLOWA_NAD_KOSCIA = 0.159; // 2.1.20: postać 4K (pełna czaszka MakeHuman; dawniej 1,843 / 0,115)
/** BMI modelu bazowego (wysportowany 184 cm, ~78 kg). */
const BMI_MODELU = 23;
/** Podeszwa buta — wzrost mierzy się boso, postać stoi w butach. */
const PODESZWA = 0.012;
/** Wysokość stawu biodrowego modelu (początek tułowia). */
const BIODRO = 1.03;
/** 2.2.0 (OD55): każda szerokość i obwód wynika z prawdziwych pomiarów ludzi o tym wzroście i wadze (engine/miaryCiala.ts), a nie z jednego mnożnika BMI — model miał stawy barkowe
 *  46 cm i biodrowe 24 cm od siebie (człowiek 188 cm: ok. 36 i 17), więc wszyscy byli jednakowo szerocy. Miara modelu [cm] bez morfów przy skali 1 i względna zmiana na pełny morf
 *  [waga, chudy, mięśnie, wiotki, brzuch] — zmierzone z siatki (scripts/grafika4k/miary.ts, ten sam sposób co sprawdzian). */
const MODEL: Record<"udo" | "udoGora" | "lydka" | "kostka" | "ramie" | "przedramie" | "nadgarstek" | "szyja" | "barki" | "klatkaS" | "klatkaG" | "pasS" | "pasG" | "biodraS" | "biodraG" | "glowaS" | "glowaD" | "glowaW", readonly number[]> = {
  udo: [54.3, 0.024, -0.101, -0.014, 0.009, 0], udoGora: [58.8, 0.055, -0.072, -0.023, 0.075, 0], lydka: [41.8, 0.003, -0.02, -0.05, 0.018, 0], kostka: [24.1, 0, -0.031, -0.079, 0.028, 0],
  ramie: [34.8, 0.114, -0.088, 0.035, -0.01, 0], przedramie: [28.1, -0.007, -0.061, -0.001, -0.067, 0], nadgarstek: [15.8, 0.151, 0, -0.039, 0.017, 0], szyja: [40.1, 0, -0.048, -0.003, 0.093, 0],
  barki: [61.9, 0.018, -0.025, -0.002, -0.028, 0], klatkaS: [37.5, 0.066, 0.024, -0.01, 0.015, 0], klatkaG: [24.2, 0.022, -0.032, -0.022, 0.157, 0], pasS: [31.8, 0.116, -0.076, 0.025, 0.092, 0.001], pasG: [20.5, 0.086, -0.092, -0.036, 0.336, 0.145],
  biodraS: [40.2, 0.051, -0.081, -0.009, 0.045, 0], biodraG: [22, 0.031, -0.062, -0.091, 0.263, 0.017], glowaS: [15.8, 0, 0, 0, 0.005, 0], glowaD: [21.9, 0, 0, 0, 0.002, 0], glowaW: [24.6, 0, 0, 0, 0, 0],
};
/** Kobieta: o ile kość głowy idzie w dół i do tyłu względem szyi [m, układ kości szyi: y — oś szyi, z — przód]. Morf płci cofa skórę tułowia i szyi o 17–23 mm, a kości zostają — bez tego głowa wystawała 2 cm za daleko przed klatkę. */
const GLOWA_KOBIETY = [-0.0157, -0.0148] as const;
/** Kobieta: miary modelu z pełnym morfem „kobieta” wobec bazy. */
const MODEL_K: Partial<Record<keyof typeof MODEL, number>> = { udo: 0.82 /* nowy pas uda (skoraUda) jest o 4% smuklejszy, a uda kobiet i tak wychodziły o 9% za chude */, udoGora: 0.98, lydka: 0.93, kostka: 0.93, ramie: 0.96, przedramie: 0.98, nadgarstek: 0.9, szyja: 0.79, klatkaS: 0.87, klatkaG: 0.88, pasG: 0.97, biodraS: 1.02, biodraG: 0.96, glowaS: 0.968, glowaD: 0.955, glowaW: 0.977 /* na głowie zostają ok. dwie trzecie morfu (ksztaltTwarzy4k.PLEC_GLOWA) */ };
/** Model przy skali 1 [cm]: początek obojczyka i staw barkowy od osi, mięsień naramienny poza stawem, staw biodrowy od osi, promień uda na zewnątrz stawu. */
const GLOWA_WYS = 1, OBOJCZYK_X = 2.49, STAW_BARKU_X = 23.23, NARAMIENNY = 7.7, STAW_BIODRA_X = 11.84, UDO_POZA_STAWEM = 8.26;
/** Rozrzut osobniczy miar przy tym samym wzroście i wadze (odchylenie w danych) i wpływ typu budowy [mezomorfik, endomorfik, ektomorfik]. */
const OSOBNICZE: Record<string, readonly [number, number, number, number]> = { barki: [0.02, 0.02, -0.01, -0.008], klatka: [0.026, 0.012, 0, -0.01], pas: [0.036, -0.03, 0.035, 0], biodra: [0.03, -0.008, 0.018, 0], udo: [0.032, 0.012, 0.004, -0.02], lydka: [0.04, 0.012, 0, -0.018], ramie: [0.042, 0.035, -0.02, -0.03], przedramie: [0.034, 0.018, -0.01, -0.018], szyja: [0.03, 0.02, 0.01, -0.02] };

/** Rola z DNA (engine/dna.ts) → rola budowy ciała. Prezes, dziennikarz, agent, „inna” — przekrój dorosłej populacji. */
export function rolaBudowy(r?: RolaOsoby): RolaBudowy {
  switch (r) {
    case "bramkarz": return "bramkarz";
    case "zawodnik": case "junior": case undefined: return "zawodnik";
    case "trener": return "trener";
    case "sztab": return "sztab";
    case "sedzia": return "sedzia";
    case "steward": return "porzadkowy";
    case "policjant": return "policja";
    default: return "kibic";
  }
}

/** Parametry sylwetki zapisane na postaci (g.userData.sylwetka) — cień, kolizje, animacja. */
export interface Sylwetka {
  budowa: BudowaCiala;
  /** skala całej postaci (g.scale) — długość nóg względem modelu bazowego */ k: number;
  /** poprzeczny mnożnik masy (1 = model bazowy) */ szer: number;
  /** promień obrysu ciała w poziomie [m] — cień, kolizje, odstęp w murze */ promien: number;
  /** bezwładność: ciężsi wolniej przyspieszają i hamują (1 = 78 kg) */ bezwl: number;
  /** odchylenie ramienia od pionu [rad], przy którym dłoń w staniu wisi tuż obok uda (szerokość bioder i barków osoby, długość ręki) */ reka?: number; /** osoba w ubraniu: najbliższe dopuszczalne położenie dłoni od osi ciała [j. modelu] — biodro, tkanina, pół dłoni (bez tego dłonie sztabu wisiały 7 cm od kurtki) */ dlonX?: number;
  /** różnica wyskoku do główki względem klipu [m, w skali modelu] (skoczność, waga) */ skok: number;
}

type V3 = [number, number, number];
const _v = new THREE.Vector3();
/** Macierz kości z własną skalą `c` (w osiach kości: Y wzdłuż, X/Z poprzecznie), bez dziedziczenia skali rodzica `r`: T · diag(1/r) · R · diag(c). Zwykłe skale lokalne z poprawką z pozy
 *  spoczynkowej dawały skos (pochylona szyja skracała ciężkim głowę) i długość zależną od pozy (ręka wisząca dłuższa o kilkanaście procent od rozłożonej). Liczona przy każdym złożeniu macierzy,
 *  więc działa w klipach, w silniku meczu i w pozach zdjęciowych. `scale` kości — dodatkowy mnożnik (dopasujGlowe). */
function macierzKosci(this: THREE.Object3D) {
  const d = this.userData.skalaKosci as { r: V3; c: V3 }, e = this.matrix.compose(this.position, this.quaternion, this.scale).elements;
  for (let k = 0; k < 3; k++) for (let w = 0; w < 3; w++) e[k * 4 + w] *= d.c[k] / d.r[w]; this.matrixWorldNeedsUpdate = true;
}
/** Skale docelowe kości → macierze (macierzKosci). `staw` — odsunięcie stawu od osi ciała (mnożnik x w układzie rodzica). */
function nalozSkale(korzen: THREE.Object3D, cel: Record<string, V3>, staw: Record<string, number> = {}) {
  const idz = (o: THREE.Object3D, rodzic: V3) => {
    let ef: V3 = rodzic;
    if ((o as THREE.Bone).isBone) {
      const c = cel[o.name], m = staw[o.name];
      if (m != null) { const p0 = (o.userData.staw0 as V3 | undefined) ?? (o.userData.staw0 = o.position.toArray() as V3); o.position.x = p0[0] * m; }
      o.scale.set(1, 1, 1); if (c) { o.userData.skalaKosci = { r: rodzic, c }; o.updateMatrix = macierzKosci; ef = c; } // palce, oczy: skala dłoni i głowy
    }
    for (const d of o.children) idz(d, ef);
  };
  idz(korzen, [1, 1, 1]);
}

/** Parametry sylwetki bez siatki (cień, kolizje, bezwładność, wyskok) — `k` = skala postaci (bez niej: wzrost / model). */
export function parametrySylwetki(b: BudowaCiala, k = (b.wzrost / 100 + PODESZWA) / KORONA_MODELU, skocz?: number): Sylwetka {
  const bmi = b.bmi, w = Math.max(0.8, Math.min(1.42, Math.sqrt(bmi / (BMI_MODELU * k))));
  const tluszcz = Math.max(0, Math.min(1.3, (bmi - 24.5) / 7)) * (b.somatotyp === "endomorfik" ? 1 : 0.55);
  return {
    budowa: b, k, szer: w,
    promien: 0.3 * k * w * (1 + 0.15 * tluszcz),
    bezwl: Math.max(0.8, Math.min(1.6, Math.pow(b.waga / 78, 0.7) * (1 + Math.max(0, bmi - 25) * 0.04))),
    // klip „glowka” ma własny wyskok ~0,4 m (przeciętny skoczek); tu różnica: skoczni wyżej, ciężcy i z brzuszkiem niżej
    skok: Math.max(-0.18, Math.min(0.15, ((skocz ?? 55) - 55) / 45 * 0.13 - Math.max(0, bmi - 24) * 0.025)),
  };
}

/** Budowa osoby do 3D: podana wprost (scena zna zawodnika i ligę) albo z DNA i roli (kibic, steward, sędzia…). */
export function budowaDo3D(o: { budowa?: BudowaCiala; dna?: number; rola?: RolaOsoby; osoba?: string; seed?: number; cywil?: boolean }, h0: number): BudowaCiala {
  if (o.budowa) return o.budowa; const kob = (o as { kobieta?: boolean }).kobieta, drob = (b: BudowaCiala): BudowaCiala => (kob ? { ...b, wzrost: Math.round(b.wzrost * 0.93), waga: Math.round(b.waga * 0.8), bmi: b.bmi * 0.925 } : b); // kobieta z tego samego rozkładu: ok. 12 cm niżej i lżej
  // bez roli: postać w cywilu (prezes, rzecznik, dziennikarz, asystent społeczny) = przekrój dorosłych; w stroju = zawodnik
  try { return drob(budowaOsoby({ dna: o.dna ?? h0, id: o.osoba ?? `seed:${o.seed ?? 0}` }, o.rola == null && o.cywil ? "kibic" : rolaBudowy(o.rola))); }
  catch { return { wzrost: 180, waga: 76, bmi: 23.5, somatotyp: "mezomorfik", szerokosc: 0.4 }; }
}

/**
 * Nakłada sylwetkę na świeży klon modelu (kości w pozie spoczynkowej). `prop` — osobnicze proporcje z DNA (StylOsoby:
 * barki, nogi, ręce; ~0,92–1,1), `skocz` — skoczność 1–100 (zawodnicy). Zwraca parametry zapisane też w g.userData.sylwetka.
 */
export function nalozSylwetke(g: THREE.Object3D, korzen: THREE.Object3D, b: BudowaCiala, prop: { barki: number; nogi: number; rece: number; /** 2.2.0: suwaki proporcji z kreatora (1 — bez zmian) */ wybor?: { rece: number; tulow: number; talia: number; dlonie: number } }, skocz?: number, kob = false, /** skrót osoby (rozrzut osobniczy), sportowiec: mniej tkanki tłuszczowej przy tej samej wadze */ os: { osoba?: number; sport?: boolean; /** ubranie cywilne albo służbowe (odziez4k) — kości noszą tkaninę, nie skórę */ odziez?: boolean } = {}): Sylwetka {
  const H = b.wzrost / 100 + PODESZWA, bmi = b.bmi;
  const endo = b.somatotyp === "endomorfik" ? 1 : 0, ekto = b.somatotyp === "ektomorfik" ? 1 : 0, mezo = b.somatotyp === "mezomorfik" ? 1 : 0;
  const tluszcz = Math.max(0, Math.min(1.3, (bmi - 24.5) / 7)) * (0.55 + 0.45 * endo); // brzuszek: rośnie z BMI, mocniej u endomorfików
  // długonogi = krótszy tułów; zmienność proporcji jak w populacji (wskaźnik siedzeniowy ±~3%), żeby nogi rosły ze wzrostem
  const wyb = prop.wybor ?? { rece: 1, tulow: 1, talia: 1, dlonie: 1 }, dlNog = (1 + Math.max(-0.06, Math.min(0.06, prop.nogi - 1)) * 0.5) * (1 - (wyb.tulow - 1) * 0.8); // dłuższy tułów przy tym samym wzroście = krótsze nogi
  // nogi rosną dokładnie ze wzrostem (×proporcja osobnicza) — skala postaci stała; do wzrostu co do cm dobierany jest tułów
  // (u niskich głowa względnie większa, więc tułów krótszy). Wcześniej dobierano skalę całości i brzuch/głowa przesuwały nogi.
  const k = (H / KORONA_MODELU) * dlNog;
  // 2.1.20 (postać 4K): masa ciała jako KSZTAŁT (morfy MakeHuman: waga, chudość, mięśnie, brzuch) — kości skalują już tylko
  // proporcje; poprzeczna skala kości zostaje w ~40% (reszta z morfów), więc sylwetka nie jest „nadmuchanym” manekinem
  const morfy4k = morfyCiala(korzen, b, tluszcz, { endo, ekto, mezo });
  const mw = morfy4k ? [morfy4k.c_waga, morfy4k.c_chudy, morfy4k.c_miesnie, morfy4k.c_wiotki, morfy4k.c_brzuch] : [0, 0, 0, 0, 0], M = celMiar(b.wzrost, b.waga, os.sport, kob);
  let los = (os.osoba ?? Math.round(b.waga * 10) * 401 + b.wzrost) >>> 0; const rz = () => { los = (Math.imul(los ^ (los >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return (los ^ (los >>> 13)) >>> 0; }, norm = () => { let x = 0; for (let q = 0; q < 4; q++) x += (rz() % 4096) / 4096; return Math.max(-2, Math.min(2, (x - 2) * 1.73)); }, W: Record<string, number> = {};
  for (const [n, [sd, m, e, c]] of Object.entries(OSOBNICZE)) W[n] = 1 + norm() * sd + m * mezo + e * endo + c * ekto; { const mm = mezo * Math.max(0, Math.min(1.3, (bmi - 22.5) / 3.5)); for (const [n, d] of [["barki", 0.032], ["klatka", 0.03], ["pas", -0.03], ["udo", 0.032], ["ramie", 0.04], ["szyja", 0.03], ["lydka", 0.015]] as const) W[n] *= 1 + d * mm; } /* umięśniony: ta sama waga siedzi w klatce, barkach i udach, nie w pasie */ W.barki *= 1 + Math.max(-0.1, Math.min(0.12, prop.barki - 1)) * 0.3;
  /** skala poprzeczna kości: miara człowieka / miara modelu z jego morfami (jedna skala na całą postać: k) */
  const sk = (n: keyof typeof MODEL, zm = 1) => { const [m0, ...d] = MODEL[n]; return ((M[n as keyof MiaryCiala] as number) * zm) / (k * m0 * (kob ? MODEL_K[n] ?? 1 : 1) * (1 + d.reduce((a, x, q) => a + x * mw[q], 0))); };
  // ubranie ma już swój luz w kroju; skala kości mnożyła go razem z ciałem (u tęgich rękaw 16 cm, dół kurtki 48 cm zamiast 13 i 43) — tu wspólna poprawka szerokości dla wszystkich ubranych osób
  const od = os.odziez ? 1 : 0, tg = od * Math.max(0, Math.min(1, (bmi - 24.5) / 7)), oR = 1 - 0.13 * od - 0.02 * tg, oP = 1 - 0.09 * od, oU = 1 - 0.06 * od, oB = 1 - 0.03 * od - 0.065 * tg, oT = 1 - 0.015 * od - 0.045 * tg;
  const sPas = [sk("pasS", W.pas) * oT * wyb.talia, sk("pasG", W.pas) * oT * (1 + (wyb.talia - 1) * 0.7)], sKl = [sk("klatkaS", W.klatka), sk("klatkaG", W.klatka) * 0.99], sBi = [sk("biodraS", W.biodra) * oB, sk("biodraG", W.biodra) * oB], sUda = ((sk("udo", W.udo) + sk("udoGora", W.udo)) / 2) * oU, sLyd = sk("lydka", W.lydka) * 0.75 + sk("kostka", W.lydka) * 0.25, sRam = sk("ramie", W.ramie) * 0.975 * oR, sPrz = (sk("przedramie", W.przedramie) * 0.72 + sk("nadgarstek", W.przedramie) * 0.28) * oP, sSz = sk("szyja", W.szyja) * (kob ? 1.12 : 1.03);
  const sOb = Math.max(0.6, Math.min(1.05, ((M.barki * W.barki * (kob ? 0.95 : 0.98) + 3 * od /* kurtka, marynarka: szew barkowy i wkład 1,5 cm z każdej strony — inaczej ramiona spadały jak szyjka butelki */) / 2 / k - OBOJCZYK_X * sKl[0] - NARAMIENNY * (kob ? 0.93 : 1) * sRam) / (STAW_BARKU_X - OBOJCZYK_X))), staw = Math.max(0.7, Math.min(1.1, ((M.biodraS * W.biodra * 0.98) / 2 / k - UDO_POZA_STAWEM * sUda) / (STAW_BIODRA_X * sBi[0])));
  let tulY = 1;
  for (let it = 0; it < 5; it++) {
    const sr = (a: number, b: number, t: number) => a + (b - a) * t, cel: Record<string, V3> = {
      pelvis: [sBi[0], tulY, sBi[1]], spine_01: [sPas[0], tulY, sPas[1]], spine_02: [sr(sPas[0], sKl[0], 0.5), tulY, sr(sPas[1], sKl[1], 0.5)], spine_03: [sKl[0], tulY, sKl[1]],
      neck_01: [sSz, 1, sSz], head: [sk("glowaS"), sk("glowaW") * GLOWA_WYS, sk("glowaD")],
    };
    const rece = Math.max(0.95, Math.min(1.05, prop.rece)) * wyb.rece, dl = Math.pow((sPrz * sRam) / (oR * oP), 0.25) * 1.05 * wyb.dlonie;
    for (const s of ["l", "r"]) {
      cel["clavicle_" + s] = [sKl[1], sOb, sKl[1]]; cel["upperarm_" + s] = [sRam, rece, sRam]; cel["lowerarm_" + s] = [sPrz, rece, sPrz]; cel["hand_" + s] = [dl, wyb.dlonie, dl];
      cel["thigh_" + s] = [sUda, 1, sUda]; cel["calf_" + s] = [sLyd, 1, sLyd]; cel["foot_" + s] = [Math.pow(sLyd / 0.92, 0.4), 1, 1];
    }
    if (kob) for (const s of ["l", "r"]) { const d = cel["hand_" + s], f = cel["foot_" + s]; cel["hand_" + s] = [d[0] * 0.92, 0.95, d[2] * 0.92]; cel["foot_" + s] = [f[0] * 0.93, 0.95, 0.94]; }
    nalozSkale(korzen, cel, { thigh_l: staw, thigh_r: staw });
    if (kob) { const gk = korzen.getObjectByName("head"); if (gk) { const p0 = (gk.userData.glowa0 as V3 | undefined) ?? (gk.userData.glowa0 = gk.position.toArray() as V3); gk.position.set(p0[0], p0[1] + GLOWA_KOBIETY[0], p0[2] + GLOWA_KOBIETY[1] / Math.max(0.6, sSz)); } }
    // zmierz czubek głowy przy skali 1 i dobierz długość tułowia tak, by wzrost był co do centymetra
    const sk0 = g.scale.clone(); g.scale.set(1, 1, 1); g.updateMatrixWorld(true);
    const kosc = korzen.getObjectByName("head");
    let korona = KORONA_MODELU;
    if (kosc) { kosc.getWorldPosition(_v); g.worldToLocal(_v); korona = _v.y + GLOWA_NAD_KOSCIA * sk("glowaW") * GLOWA_WYS; }
    g.scale.copy(sk0);
    if (it < 4) tulY = Math.max(0.82, Math.min(1.18, tulY * (H / k - BIODRO) / Math.max(0.3, korona - BIODRO)));
  }
  g.scale.setScalar(k);
  const syl = parametrySylwetki(b, k, skocz), bark = k * (OBOJCZYK_X * sKl[0] + (STAW_BARKU_X - OBOJCZYK_X) * sOb), luz = os.sport ? 2 : 3.5; /* strój na biodrze [cm] */
  syl.reka = Math.asin(Math.max(-0.02, Math.min(0.3, ((M.biodraS * W.biodra) / 2 + luz + 3.4 - bark) / (0.304 * b.wzrost * Math.max(0.95, Math.min(1.05, prop.rece)))))); /* 3,4: dłoń i 1,5 cm powietrza */
  if (os.odziez) syl.dlonX = ((M.biodraS * W.biodra) / 2 + luz + 2.8) / 100 / k;
  g.userData.sylwetka = syl;
  return syl;
}

/** Wierzchołki ciemienia i podbródka siatki głowy (pozycja spoczynkowa modelu) — pamiętane na geometrię. */
const _kraniec = new WeakMap<THREE.BufferGeometry, { ciemie: number[]; broda: number[]; h: number }>();
/**
 * Wysokość głowy osoby po morfach twarzy bywała od 21 do 29 cm. Cechy twarzy zostają, a rozrzut całej głowy maleje do ludzkiego (±4,5%):
 * kość głowy dostaje poprawkę skali (`wagi` — wagi morfów tożsamości siatki `skora`). Ponowne wywołanie zastępuje poprzednią poprawkę.
 */
export function dopasujGlowe(glowa: THREE.Object3D, skora: THREE.Mesh, wagi?: number[]) {
  const geo = skora.geometry, P = geo.attributes.position, M = geo.morphAttributes.position; if (!P || !M?.length || !wagi) return;
  let k = _kraniec.get(geo);
  if (!k) {
    const ciemie: number[] = [], broda: number[] = [];
    for (let i = 0; i < P.count; i++) { const x = Math.abs(P.getX(i)), y = P.getY(i) - 1.728, z = P.getZ(i) - 0.051; if (x < 0.03 && y > 0.11) ciemie.push(i); else if (x < 0.014 && z > 0.088 && y > -0.17 && y < -0.05) broda.push(i); /* przód brody — podgardle (rośnie z tuszą) skracało głowę ciężkim i wydłużało lekkim */ }
    if (!ciemie.length || !broda.length) return;
    k = { ciemie, broda, h: Math.max(...ciemie.map((i) => P.getY(i))) - Math.min(...broda.map((i) => P.getY(i))) }; _kraniec.set(geo, k);
  }
  const y = (i: number) => { let v = P.getY(i); for (let m = 0; m < wagi.length; m++) if (wagi[m]) v += wagi[m] * M[m].getY(i); return v; };
  const h = Math.max(...k.ciemie.map(y)) - Math.min(...k.broda.map(y)), cel = 1 + Math.max(-0.045, Math.min(0.045, (h / k.h - 1) * 0.4)), f = Math.max(0.85, Math.min(1.12, cel * k.h / h));
  const nowa: [number, number, number] = [Math.pow(f, 0.55), f, Math.pow(f, 0.75)], stara = (glowa.userData.bryla as [number, number, number] | undefined) ?? [1, 1, 1];
  glowa.scale.set(glowa.scale.x * nowa[0] / stara[0], glowa.scale.y * nowa[1] / stara[1], glowa.scale.z * nowa[2] / stara[2]); glowa.userData.bryla = nowa;
}

/** 2.1.20: morfy ciała postaci 4K z budowy (BMI, somatotyp, tłuszcz) — ten sam wynik dla tej samej osoby w każdej scenie
 *  i karierze (czysta funkcja budowy). Zwraca wagi albo null, gdy model nie ma morfów ciała. */
export function wagiMorfowCiala(b: BudowaCiala, tluszcz: number, s: { endo: number; ekto: number; mezo: number }): Record<string, number> {
  const c = (x: number) => Math.max(0, Math.min(1, x));
  return {
    c_waga: c((b.bmi - 23.5) / 13) * (0.7 + 0.3 * s.endo), // plan 9.6: pełny morf „waga” to otyłość II st. — BMI 31 ma ok. 60%
    c_chudy: c((22.5 - b.bmi) / 4) * (0.6 + 0.4 * s.ekto),
    c_miesnie: c(0.25 + 0.45 * s.mezo - 0.2 * s.ekto - c((b.bmi - 27) / 6) * 0.2),
    c_wiotki: c(0.3 * s.ekto + c((b.bmi - 28) / 6) * 0.3) * (1 - s.mezo),
    c_brzuch: c(tluszcz * 0.38),
  };
}
function morfyCiala(korzen: THREE.Object3D, b: BudowaCiala, tluszcz: number, s: { endo: number; ekto: number; mezo: number }): Record<string, number> | null {
  const w = wagiMorfowCiala(b, tluszcz, s); let jest = false;
  korzen.traverse((o) => { const m = o as THREE.Mesh; const d = m.morphTargetDictionary; if (!m.isMesh || !d || d.c_waga == null) return; jest = true;
    for (const [n, v] of Object.entries(w)) { const i = d[n]; if (i != null) m.morphTargetInfluences![i] = v; } });
  if (jest) korzen.userData.morfyCiala = w;
  return jest ? w : null;
}

const _qw = new THREE.Quaternion(), _os = new THREE.Vector3();
/** Korekta postawy z sylwetki (dokładana co klatkę po mikserze, jak maniera osoby): u masywnych i z brzuszkiem ramiona
 *  lekko odwiedzione — ręce opierają się o bok zamiast przenikać przez tułów. Wołać zaraz po nalozSylwetke (poza spoczynkowa). */
/** Postać 4K: minimalne odwiedzenie ramion (rad) — dłonie i przedramiona nie wchodzą w spodenki i koszulkę w pozach klipów
 *  (strażnik dopasowania stroju, parytet 164). */
export const ODWIEDZENIE_4K = 0.13;

export function postawaSylwetki(korzen: THREE.Object3D, s: Sylwetka): [THREE.Object3D, THREE.Quaternion][] {
  const tl = Math.max(0, (s.budowa.bmi - 24.5) / 7);
  const m4 = korzen.userData.morfyCiala as Record<string, number> | undefined; // 2.1.20: postać 4K — tułów poszerzony morfami
  const kat = Math.max(m4 ? ODWIEDZENIE_4K : 0, Math.min(0.3, (s.szer - 1) * 0.45 + tl * 0.08 + (m4 ? m4.c_waga * 0.16 + m4.c_brzuch * 0.1 + m4.c_miesnie * 0.05 : 0)));
  if (kat < 0.01) return [];
  const wynik: [THREE.Object3D, THREE.Quaternion][] = [];
  for (const [n, zn] of [["upperarm_l", 1], ["upperarm_r", -1]] as const) {
    const b = korzen.getObjectByName(n); if (!b) continue;
    b.getWorldQuaternion(_qw); _os.set(0, 0, 1).applyQuaternion(_qw.invert()); // oś „przód” w układzie kości
    wynik.push([b, new THREE.Quaternion().setFromAxisAngle(_os.normalize(), kat * zn)]);
  }
  return wynik;
}

/** Sylwetka postaci (lub undefined dla postaci proceduralnej). */
export const sylwetka = (g: THREE.Object3D | undefined): Sylwetka | undefined => g?.userData.sylwetka as Sylwetka | undefined;
