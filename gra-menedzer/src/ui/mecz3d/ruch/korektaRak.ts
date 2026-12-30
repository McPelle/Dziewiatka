// Korekta rąk po mikserze animacji (sesja 4, na prośbę sesji 5 — strażnik dopasowania stroju, parytet 164): przedramię i dłoń
// nie mogą wchodzić w biodra, spodenki, uda ani tułów (zamach rąk w sprincie, akcje). Kolizja kapsuł liczona na pozycjach
// stawów w świecie: tułów i biodra — kapsuła o przekroju ELIPTYCZNYM (szerokość z rozstawu stawów biodrowych, głębokość
// ok. 13 cm, z zapasem na koszulkę i spodenki), uda — kapsuły do połowy uda (pod nogawką spodenek). Gdy punkt ręki
// (połowa przedramienia, nadgarstek, czubki palców) jest w środku, całe ramię obraca się wokół barku o najmniejszy kąt,
// który wyprowadza ten punkt na powierzchnię (+5 mm zapasu) — naturalne odwiedzenie, bez skoków (kąt liczony co klatkę od
// pozy klipu, więc nic się nie kumuluje). Funkcja czysta na pozycjach (test w Node na macierzach GLB) + nakładka na kości.
import * as THREE from "three";

export type PozycjaStawu = (nazwa: string) => THREE.Vector3 | undefined;
export interface KorektaRamienia { strona: "l" | "r"; bark: THREE.Vector3; q: THREE.Quaternion; mm: number; /** kąt korekty [rad] */ kat: number }

const ZAPAS = 0.005;
/** MODEL, skalibrowane miarą strażnika sesji 5 (zmierz, 13 póz + cykle biegu/sprintu × 5 typów ciała): połowa głębokości
 *  tułowia/bioder z koszulką, dodatek do połowy rozstawu bioder (spodenki), promień uda ze spodenkami, promienie ręki, długość palców. */
export const WYMIARY_RAK = { glebTulowia: 0.15, dodSzer: 0.14, rUda: 0.12, rPrzedr: 0.042, rNadg: 0.034, rPalce: 0.026, palce: 0.11 };

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
function najblizszyNaOdcinku(p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, out: THREE.Vector3) {
  _a.subVectors(b, a); const l2 = _a.lengthSq(); const u = l2 > 1e-9 ? Math.max(0, Math.min(1, _c.subVectors(p, a).dot(_a) / l2)) : 0;
  return out.copy(a).addScaledVector(_a, u);
}

/** Wektor wypchnięcia punktu `p` (promień r) z kapsuł ciała; null — brak kolizji. */
function wypchniecie(p: THREE.Vector3, r: number, poz: PozycjaStawu, bok: THREE.Vector3, przod: THREE.Vector3, polSzer: number, strona: "l" | "r", luzUda = 0): THREE.Vector3 | null {
  const W = WYMIARY_RAK; let naj: THREE.Vector3 | null = null;
  // tułów + biodra: odcinek miednica → górny kręgosłup, przekrój eliptyczny
  const mied = poz("pelvis"), gora = poz("spine_03") ?? poz("spine_02");
  if (mied && gora && luzUda) mied.addScaledVector(_c.subVectors(mied, gora).normalize(), 0.16); // sędzia w szerokim kroku: dłoń za plecami nie przechodzi między udami na przód
  if (mied && gora) {
    const c = najblizszyNaOdcinku(p, mied, gora, new THREE.Vector3()), o = new THREE.Vector3().subVectors(p, c);
    const x = o.dot(bok), z = o.dot(przod), a = polSzer + W.dodSzer + r, b = W.glebTulowia + r;
    const e = Math.sqrt((x / a) ** 2 + (z / b) ** 2);
    if (e < 1) {
      const sk = e > 1e-6 ? 1 / e : 0, tx = e > 1e-6 ? x * sk : (strona === "l" ? -a : a), tz = e > 1e-6 ? z * sk : 0;
      const d = new THREE.Vector3().addScaledVector(bok, tx - x).addScaledVector(przod, tz - z);
      d.addScaledVector(d.lengthSq() > 1e-12 ? d.clone().normalize() : bok, ZAPAS);
      naj = d;
    }
  }
  // uda (górna połowa — pod nogawką spodenek)
  for (const st of ["l", "r"]) {
    const th = poz("thigh_" + st), ca = poz("calf_" + st); if (!th || !ca) continue;
    const kon = new THREE.Vector3().lerpVectors(th, ca, luzUda ? 0.75 : 0.5), c = najblizszyNaOdcinku(p, th, kon, new THREE.Vector3());
    const o = new THREE.Vector3().subVectors(p, c), d = o.length(), R = W.rUda + luzUda + r;
    if (d < R) { const n = d > 1e-6 ? o.multiplyScalar(1 / d) : bok.clone().multiplyScalar(strona === "l" ? -1 : 1); const w = n.multiplyScalar(R - d + ZAPAS); if (!naj || w.lengthSq() > naj.lengthSq()) naj = w; }
  }
  return naj;
}

/** Korekty obu ramion z pozycji stawów (świat). Bok: od lewego do prawego biodra; przód: z kierunku postaci. */
export function korektyRak(poz: PozycjaStawu, przodPostaci: THREE.Vector3, luzUda = 0): KorektaRamienia[] {
  const W = WYMIARY_RAK, out: KorektaRamienia[] = [];
  const tl = poz("thigh_l"), tr = poz("thigh_r"); if (!tl || !tr) return out;
  const bok = new THREE.Vector3().subVectors(tr, tl); const polSzer = bok.length() / 2; bok.normalize();
  const przod = przodPostaci.clone().addScaledVector(bok, -przodPostaci.dot(bok)); if (przod.lengthSq() < 1e-9) return out; przod.normalize();
  for (const st of ["l", "r"] as const) {
    const S = poz("upperarm_" + st), E = poz("lowerarm_" + st), H = poz("hand_" + st); if (!S || !E || !H) continue;
    const palce = new THREE.Vector3().subVectors(H, E).normalize().multiplyScalar(W.palce).add(H);
    const pkt: [THREE.Vector3, number][] = [[new THREE.Vector3().lerpVectors(E, H, 0.25), W.rPrzedr], [new THREE.Vector3().lerpVectors(E, H, 0.5), W.rPrzedr],
      [new THREE.Vector3().lerpVectors(E, H, 0.75), W.rNadg], [H.clone(), W.rNadg], [new THREE.Vector3().lerpVectors(H, palce, 0.5), W.rPalce], [palce, W.rPalce]];
    const q = new THREE.Quaternion(); let mm = 0;
    for (let it = 0; it < 3; it++) {
      let gl: THREE.Vector3 | null = null, P: THREE.Vector3 | null = null;
      for (const [p, r] of pkt) { const d = wypchniecie(p, r, poz, bok, przod, polSzer, st, luzUda); if (d && (!gl || d.lengthSq() > gl.lengthSq())) { gl = d; P = p; } }
      if (!gl || !P) break;
      if (it === 0) mm = Math.max(0, (gl.length() - ZAPAS) * 1000);
      const v0 = _b.subVectors(P, S).normalize().clone(), v1 = new THREE.Vector3().addVectors(P, gl).sub(S).normalize();
      const dq = new THREE.Quaternion().setFromUnitVectors(v0, v1);
      for (const [p] of pkt) p.sub(S).applyQuaternion(dq).add(S);
      q.premultiply(dq);
    }
    if (mm > 0) out.push({ strona: st, bark: S.clone(), q, mm, kat: 2 * Math.acos(Math.min(1, Math.abs(q.w))) });
  }
  return out;
}

/** Nakładka na szkielet three.js (po mikserze): obraca kość ramienia o korektę w świecie. Zwraca największe wejście [mm]. */
export function korygujRece(kosci: Record<string, THREE.Object3D | undefined>, korzen: THREE.Object3D, /** 2.2.0: luźniejsze spodenki (sędziowie) — tyle dalej od uda [m] */ luzUda = 0): number {
  korzen.updateMatrixWorld(true);
  const poz: PozycjaStawu = (n) => kosci[n]?.getWorldPosition(new THREE.Vector3());
  const przod = new THREE.Vector3(0, 0, 1).applyQuaternion(korzen.getWorldQuaternion(new THREE.Quaternion()));
  let maks = 0;
  for (const k of korektyRak(poz, przod, luzUda)) {
    const b = kosci["upperarm_" + k.strona]; if (!b || !b.parent) continue;
    const qp = b.parent.getWorldQuaternion(new THREE.Quaternion());
    // lokalnie: q_lok' = qp⁻¹ · dq · qp · q_lok
    b.quaternion.premultiply(qp.clone().invert().multiply(k.q).multiply(qp));
    b.updateMatrixWorld(true); maks = Math.max(maks, k.mm);
  }
  return maks;
}
