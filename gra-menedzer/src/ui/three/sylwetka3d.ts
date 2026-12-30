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

/** Wysokość czubka głowy (skóra) modelu bazowego nad podłożem [m] i kości głowy — z glb (scripts/budowa3d/mierz). */
const KORONA_MODELU = 1.886, GLOWA_NAD_KOSCIA = 0.159; // 2.1.20: postać 4K (pełna czaszka MakeHuman; dawniej 1,843 / 0,115)
/** BMI modelu bazowego (wysportowany 184 cm, ~78 kg). */
const BMI_MODELU = 23;
/** Podeszwa buta — wzrost mierzy się boso, postać stoi w butach. */
const PODESZWA = 0.012;
/** Wysokość stawu biodrowego modelu (początek tułowia). */
const BIODRO = 1.03;
/** Grafika 4K (etap 3): bryła wobec modelu bazowego. Czaszka modelu jest wyższa i głębsza niż u dorosłego, a stawy barkowe szerzej niż w atlasach
 *  antropometrycznych — głowa [szerokość, wysokość, głębokość], obojczyk (długość) i klatka (szerokość). Wzrost zostaje co do centymetra. */
const GLOWA_BRYLA = [0.965, 0.94, 0.94] as const, OBOJCZYK_BRYLA = 0.86, KLATKA_BRYLA = 0.965, SZYJA_BRYLA = 0.9; // szyja: 0,72–0,82 szerokości głowy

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
  /** różnica wyskoku do główki względem klipu [m, w skali modelu] (skoczność, waga) */ skok: number;
}

type V3 = [number, number, number];
const _q = new THREE.Quaternion(), _v = new THREE.Vector3();
/** Skale docelowe kości (w ich własnych osiach: Y wzdłuż kości, X/Z poprzecznie) → skale lokalne z kompensacją rodzica. */
function nalozSkale(korzen: THREE.Object3D, cel: Record<string, V3>) {
  const idz = (o: THREE.Object3D, rodzic: V3) => {
    let ef: V3 = rodzic;
    if ((o as THREE.Bone).isBone) {
      const c = cel[o.name];
      // długości osi kości po skali rodzica (orientacja z pozy spoczynkowej; mikser zmienia tylko kwaterniony)
      _q.copy(o.quaternion);
      const L: V3 = [0, 0, 0];
      for (let i = 0; i < 3; i++) { _v.set(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0).applyQuaternion(_q); L[i] = Math.hypot(_v.x * rodzic[0], _v.y * rodzic[1], _v.z * rodzic[2]); }
      if (c) { o.scale.set(c[0] / L[0], c[1] / L[1], c[2] / L[2]); ef = c; } else { o.scale.set(1, 1, 1); ef = L; }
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
export function nalozSylwetke(g: THREE.Object3D, korzen: THREE.Object3D, b: BudowaCiala, prop: { barki: number; nogi: number; rece: number }, skocz?: number, kob = false): Sylwetka {
  const H = b.wzrost / 100 + PODESZWA, bmi = b.bmi;
  const endo = b.somatotyp === "endomorfik" ? 1 : 0, ekto = b.somatotyp === "ektomorfik" ? 1 : 0, mezo = b.somatotyp === "mezomorfik" ? 1 : 0;
  const tluszcz = Math.max(0, Math.min(1.3, (bmi - 24.5) / 7)) * (0.55 + 0.45 * endo); // brzuszek: rośnie z BMI, mocniej u endomorfików
  const glowa = Math.pow(H / KORONA_MODELU, 0.3); // głowa w świecie (allometria)
  // długonogi = krótszy tułów; zmienność proporcji jak w populacji (wskaźnik siedzeniowy ±~3%), żeby nogi rosły ze wzrostem
  const dlNog = 1 + Math.max(-0.06, Math.min(0.06, prop.nogi - 1)) * 0.5;
  // nogi rosną dokładnie ze wzrostem (×proporcja osobnicza) — skala postaci stała; do wzrostu co do cm dobierany jest tułów
  // (u niskich głowa względnie większa, więc tułów krótszy). Wcześniej dobierano skalę całości i brzuch/głowa przesuwały nogi.
  const k = (H / KORONA_MODELU) * dlNog;
  // 2.1.20 (postać 4K): masa ciała jako KSZTAŁT (morfy MakeHuman: waga, chudość, mięśnie, brzuch) — kości skalują już tylko
  // proporcje; poprzeczna skala kości zostaje w ~40% (reszta z morfów), więc sylwetka nie jest „nadmuchanym” manekinem
  const morfy4k = morfyCiala(korzen, b, tluszcz, { endo, ekto, mezo });
  let tulY = 1;
  for (let it = 0; it < 5; it++) {
    // przekrój poprzeczny: izometryczne skalowanie o k daje BMI = BMI_MODELU·k; reszta masy idzie w szerokość i głębokość
    const w0 = Math.max(0.8, Math.min(1.42, Math.sqrt(bmi / (BMI_MODELU * k)))), w = morfy4k ? 1 + (w0 - 1) * 0.4 : w0;
    const wKon = w * (1 - 0.07 * ekto + 0.03 * mezo); // kończyny: szczypiorek smuklejszy niż tułów, mezomorfik umięśniony
    const bark = Math.max(0.9, Math.min(1.12, prop.barki)) * (1 + 0.05 * mezo - 0.04 * ekto) * Math.pow(w, 0.45);
    const t = tluszcz;
    const cel: Record<string, V3> = {
      // plan 9.6: szerokości i głębokości przy nadwadze wg danych antropometrycznych (pas i biodra rosną głównie z morfów, brzuch — w głąb)
      pelvis: [w * (1 - 0.04 * t), tulY, w * (1 - 0.02 * t)],
      spine_01: [w * (1 - 0.03 * t) * (1 - 0.03 * mezo), tulY, w * (1 + 0.06 * t)], // brzuch: głębokość
      spine_02: [w * (1 - 0.02 * t) * (1 + KLATKA_BRYLA) / 2, tulY, w * (1 + 0.04 * t)],
      spine_03: [w * (1 + 0.04 * mezo - 0.03 * ekto) * (1 - 0.02 * t) * KLATKA_BRYLA, tulY, w * (1 + 0.02 * t + 0.03 * mezo)],
      neck_01: [w * (1 + 0.12 * t + 0.05 * mezo) * (1 - 0.04 * ekto) * SZYJA_BRYLA, 1, w * (1 + 0.12 * t + 0.05 * mezo) * (1 - 0.04 * ekto) * (1 + SZYJA_BRYLA) / 2],
      head: [GLOWA_BRYLA[0] * glowa / k, GLOWA_BRYLA[1] * glowa / k, GLOWA_BRYLA[2] * glowa / k],
    };
    const rece = Math.max(0.95, Math.min(1.05, prop.rece));
    for (const s of ["l", "r"]) {
      cel["clavicle_" + s] = [w, bark * OBOJCZYK_BRYLA, w];
      cel["upperarm_" + s] = [wKon * (1 + 0.03 * t + 0.04 * mezo), rece, wKon * (1 + 0.03 * t + 0.04 * mezo)];
      cel["lowerarm_" + s] = [wKon * (1 + 0.05 * t), rece, wKon * (1 + 0.05 * t)];
      cel["hand_" + s] = [Math.pow(w, 0.35), 1, Math.pow(w, 0.35)];
      cel["thigh_" + s] = [wKon * (1 + 0.02 * t), 1, wKon * (1 + 0.05 * t)];
      cel["calf_" + s] = [wKon * (1 + 0.02 * t) * 0.99, 1, wKon * (1 + 0.02 * t) * 0.99];
      cel["foot_" + s] = [Math.pow(w, 0.3), 1, 1];
    }
    if (kob) { const m = (n: string, a: number, b: number, c: number) => { const v = cel[n]; if (v) cel[n] = [v[0] * a, v[1] * b, v[2] * c]; }; m("spine_03", 0.93, 1, 0.95); m("spine_01", 0.95, 1, 0.96); m("pelvis", 1.03, 1, 1.02); m("neck_01", 0.86, 1, 0.86); m("head", 0.975, 0.985, 0.98); for (const s of ["l", "r"]) { m("clavicle_" + s, 0.95, 0.90, 0.95); m("upperarm_" + s, 0.87, 0.98, 0.87); m("lowerarm_" + s, 0.86, 0.98, 0.86); m("hand_" + s, 0.88, 0.94, 0.88); m("calf_" + s, 0.96, 1, 0.96); m("foot_" + s, 0.92, 0.94, 0.93); } } // kobieta: węższe barki, szyja i ramiona
    nalozSkale(korzen, cel);
    // zmierz czubek głowy przy skali 1 i dobierz długość tułowia tak, by wzrost był co do centymetra
    const sk0 = g.scale.clone(); g.scale.set(1, 1, 1); g.updateMatrixWorld(true);
    const kosc = korzen.getObjectByName("head");
    let korona = KORONA_MODELU;
    if (kosc) { kosc.getWorldPosition(_v); g.worldToLocal(_v); korona = _v.y + GLOWA_NAD_KOSCIA * GLOWA_BRYLA[1] * (glowa / k); }
    g.scale.copy(sk0);
    if (it < 4) tulY = Math.max(0.82, Math.min(1.18, tulY * (H / k - BIODRO) / Math.max(0.3, korona - BIODRO)));
  }
  g.scale.setScalar(k);
  const syl = parametrySylwetki(b, k, skocz);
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
    for (let i = 0; i < P.count; i++) { const x = Math.abs(P.getX(i)), y = P.getY(i) - 1.728, z = P.getZ(i) - 0.051; if (x < 0.03 && y > 0.11) ciemie.push(i); else if (x < 0.014 && z > 0.05 && y > -0.17 && y < -0.05) broda.push(i); }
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
