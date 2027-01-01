// 2.2.0 (życzenie gracza 29.12: „jak Batman” → prawdziwi ludzie): ZAMASKOWANI z pirotechniki i zadymy — zwykły człowiek z modelu zawodnika w luźnym
// ubraniu. Grupa miesza cztery sposoby zasłonięcia twarzy: kominiarka i kaptur; kaptur i komin na nosie; kaptur, czapka z daszkiem i szalik; jednakowe
// cienkie peleryny przeciwdeszczowe z rękawami. Bez barw i napisów. Kto i kiedy — silnik (otoczenieMeczu/akcjeKibicow), tu tylko wygląd.
import { pora, oddechKroku, poraP, miejsce } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce();
import * as THREE from "three";
import { ubiorOsoby, type WarunkiOsoby } from "../ubiorOsob";
import { dolLuzny, postacZUbioru, postacZUbioruKroki, type OpcjeOsoby3D } from "./osoby3d";
import { naGlowie, type Postac } from "./zawodnik3d";
import { lzejszaOdziez } from "./lzejszaOdziez";
import { luzneCzesci } from "./luzneUbranie";
import { koloryOdziezy, odcienSpodni, zalozOdziez, zalozOdziezKroki } from "./odziez3d";

const _geo = new Map<string, THREE.BufferGeometry>();
const geo = (k: string, f: () => THREE.BufferGeometry) => { let g = _geo.get(k); if (!g) _geo.set(k, (g = f())); return g; };
const mat = (c: string, r = 0.92) => new THREE.MeshStandardMaterial({ color: c, roughness: r, side: THREE.DoubleSide });
const wys = (i: number, k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

/** Kaptur bluzy na głowie: powłoka z otworem na twarz, opadająca na kark i barki, z grubszym brzegiem. Układ kości głowy (jak kominiarka). */
export function kaptur(kolor: string): THREE.Group {
  const g = new THREE.Group(), m = mat(kolor); g.name = "kaptur";
  g.add(new THREE.Mesh(geo("kaptur", () => { const b = new THREE.SphereGeometry(1, 36, 28), P = b.getAttribute("position"), I = b.index!, w: number[] = [];
    for (let i = 0; i < P.count; i++) { let x = P.getX(i) * 0.121, y = P.getY(i) * 0.176, z = P.getZ(i) * 0.15 - 0.012; if (z < -0.06) z -= (y > 0 ? 0.02 : 0.03) * Math.min(1, (-0.06 - z) / 0.06); // luz z tyłu
      if (y < -0.085) { const u = Math.min(1, (-0.085 - y) / 0.09); x *= 1 + u * 0.75; z = z * (1 + u * 0.35) - u * 0.012; y -= u * 0.055; } const f = Math.sin(P.getY(i) * 11 + P.getX(i) * 5) * 0.0035; P.setXYZ(i, x * (1 + f * 6), y, z + f); }
    for (let t = 0; t < I.count; t += 3) { let x = 0, y = 0, z = 0; for (let q = 0; q < 3; q++) { const i = I.getX(t + q); x += P.getX(i) / 3; y += P.getY(i) / 3; z += P.getZ(i) / 3; } if (!(z > 0.02 && (x / 0.082) ** 2 + ((y + 0.012) / 0.118) ** 2 < 1) && y > -0.215) w.push(I.getX(t), I.getX(t + 1), I.getX(t + 2)); }
    b.setIndex(w); b.computeVertexNormals(); return b; }), m));
  g.add(new THREE.Mesh(geo("kapturBrzeg", () => { const p: THREE.Vector3[] = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, x = Math.cos(a) * 0.086, y = Math.sin(a) * 0.121 - 0.012; p.push(new THREE.Vector3(x, y, 0.15 * Math.sqrt(Math.max(0.05, 1 - (x / 0.121) ** 2 - (y / 0.176) ** 2)) - 0.006)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 64, 0.0085, 8, true); }), m));
  g.position.set(0, -0.045, 0.018); return g;
}

/** Komin / szalik podciągnięty na nos: dzianina układa się na nosie i brodzie, niżej fałdy na szyi. */
function komin(kolor: string): THREE.Mesh {
  const m = new THREE.Mesh(geo("komin", () => { const K = 36, R = [[-0.012, 0.079, 0.112, 0.033], [-0.03, 0.084, 0.12, 0.033], [-0.055, 0.086, 0.118, 0.03], [-0.085, 0.084, 0.11, 0.026], [-0.115, 0.082, 0.1, 0.016], [-0.14, 0.09, 0.1, 0.008], [-0.165, 0.098, 0.106, 0.002], [-0.185, 0.094, 0.1, -0.002], [-0.21, 0.104, 0.11, -0.004]], p: number[] = [], idx: number[] = [];
    R.forEach(([y, rx, rz, z0], w) => { for (let k = 0; k <= K; k++) { const a = (k / K) * Math.PI * 2, sa = Math.sin(a), nos = Math.max(0, sa - 0.86) / 0.14, f = 1 + Math.sin(a * 7 + w * 2.1) * 0.012 * Math.min(1, w / 3); p.push(Math.cos(a) * rx * f, y + (sa > 0 ? sa * 0.012 : sa * -0.02) + Math.sin(a * 3 + w) * 0.003, sa * rz * f + z0 + Math.max(0, sa) * 0.012 + nos * (w < 3 ? 0.016 : w < 5 ? 0.006 : 0)); } });
    for (let w = 0; w + 1 < R.length; w++) for (let k = 0; k < K; k++) { const a = w * (K + 1) + k, b = a + K + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }), mat(kolor, 1)); m.name = "komin"; m.position.set(0, -0.048, 0); return m;
}

/** Sposób zasłonięcia: 0 kominiarka + kaptur, 1 kaptur + komin, 2 kaptur + czapka z daszkiem + szalik, 3 peleryna przeciwdeszczowa, 4 biały kombinezon ochronny z kapturem i czarną kominiarką (3 i 4 — cała grupa naraz). */
export type Maska = 0 | 1 | 2 | 3 | 4;
const BLUZY = ["#17181b", "#22252b", "#2b2f38", "#1a2130", "#4b4f56", "#24291f", "#5a5f52", "#3b2226", "#6b6f75", "#2f3f5c"], SPODNIE = ["#1b1d22", "#2c3a52", "#55708f", "#7a7362", "#3a3d43", "#25304a", "#8a8d91", "#17181b"], BUTY = ["#e9e7e2", "#1a1c20", "#c9ccd1", "#2b2f36"], PELERYNY = ["#20242b", "#e4e6e8", "#28313f", "#2d3b33"];

/** PK40: w co ubrani są ludzie z racami — tam, gdzie pirotechnika jest zwyczajem (od niższych lig z prawdziwą grupą po Ekstraklasę), jednolite kombinezony całej grupy
 *  i kominiarki; kolor stały dla meczu: przeważnie biały, czasem ciemny (MODEL). Małe kluby: zwykłe bluzy, kaptury i kominiarki. */
export function kombinezonGrupy(pirotechnika: number, ziarno: number): string | undefined {
  if (pirotechnika < 0.3) return undefined; return wys(ziarno % 9973, 41) < 0.8 ? "#e9ebec" : "#2b2f36";
}

/** rysunek mankietu rękawiczek zależy tylko od ich koloru: jeden na kolor, nie osobny dla każdej osoby w grupie (po 2,6 MB pamięci karty) */
const MANKIETY = new Map<string, { map: THREE.Texture | null; bumpMap: THREE.Texture | null }>();
function wspolnyMankiet(p: Postac, kolor: string): void {
  p.g.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || m.userData.czesc !== "MankietRekawic") return; const k = m.material as THREE.MeshStandardMaterial; if (!k.map) return;
    const j = MANKIETY.get(kolor); if (!j) { MANKIETY.set(kolor, { map: k.map, bumpMap: k.bumpMap ?? null }); return; } if (j.map === k.map) return; k.map.dispose(); k.bumpMap?.dispose(); k.map = j.map; if (k.bumpMap) k.bumpMap = j.bumpMap; });
}
/** Zamaskowany człowiek. `nr` — numer w grupie (wariant i kolory), `ziarno` — wspólne dla grupy (kolor peleryn). */
export function zamaskowany(id: string, nr: number, ziarno: number, w: WarunkiOsoby, o: { dna?: number; budowa?: OpcjeOsoby3D["budowa"]; seed?: number; lekka?: boolean; maska?: Maska; /** kolor kombinezonu grupy (pod oprawę) */ kombinezon?: string }): Postac {
  const maska = o.maska ?? (wys(nr, ziarno % 89 + 2) < 0.27 ? 4 : (nr + (ziarno % 3)) % 3) as Maska, bluza = maska === 4 ? (o.kombinezon ?? "#e9ebec") : maska === 3 ? PELERYNY[ziarno % PELERYNY.length] : BLUZY[Math.floor(wys(nr, ziarno % 97) * BLUZY.length)], u = ubiorOsoby("pirotechnik", id, w);
  Object.assign(u, { koszulka: bluza, dodatek: bluza, spodnie: maska === 4 ? bluza : SPODNIE[Math.floor(wys(nr, 5) * SPODNIE.length)], buty: BUTY[Math.floor(wys(nr, 9) * BUTY.length)], dlugiRekaw: true, szalik: false, czapka: maska === 2 ? "z daszkiem" : maska === 1 ? null : "kominiarka", kolorCzapki: ["#121214", "#1d2026", "#2a2d33"][nr % 3] });
  const rek = ["#111214", "#8a6a3a", "#2a3550", "#33363b", "#5b6066"][Math.floor(wys(nr, 11) * 5)] /* cienkie czarne, robocze, zimowe */;
  const p = postacZUbioru(u, { dna: o.dna, budowa: o.budowa, osoba: id, seed: o.seed ?? 700 + nr, lekka: o.lekka, lod: 0, rekawiczki: rek } as never, false); wspolnyMankiet(p, `${rek}|${o.lekka ? 1 : 0}`);
  // ubranie jako bryła (odziez3d — wspólny moduł sesji strojów): bluza albo kurtka z kapturem, dżinsy / dres; kombinezon — kurtka i spodnie z tego samego materiału
  const kurtka = maska === 4 || (maska !== 3 && wys(nr, 21) < 0.45), jeden = maska === 4 ? [bluza, bluza, ...(o.kombinezon && o.kombinezon !== "#e9ebec" ? [`#${new THREE.Color(bluza).multiplyScalar(0.55).getHexString()}`, `#${new THREE.Color(bluza).multiplyScalar(0.8).getHexString()}`] : ["#c9ced2", "#dfe3e5"])] : koloryOdziezy(bluza, bluza);
  if (maska === 3) { luzneCzesci(p, "peleryna"); dolLuzny(p, bluza, { dol: 0.7, luz: 0.045, rough: 0.35 }); } else zalozOdziez(p.rig, kurtka ? "kurtka" : "bluza", jeden, !!o.lekka);
  zalozOdziez(p.rig, "spodnie", maska === 4 ? jeden : koloryOdziezy(u.spodnie, odcienSpodni(u.spodnie)), !!o.lekka);
  const czesci: THREE.Object3D[] = [kaptur(bluza)]; if (maska === 1 || maska === 2) czesci.push(komin(["#1b1d22", "#3b3f46", "#4a2027", "#22324a"][Math.floor(wys(nr, 3) * 4)]));
  for (const c of czesci) { c.traverse((x) => { x.userData.wszystkieLod = true; }); naGlowie(p, c); }
  if (maska === 3) p.g.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && (m.userData.czesc === "Koszulka" || m.userData.czesc === "Przedramie")) { const k = m.material as THREE.MeshStandardMaterial; if ("roughness" in k) k.roughness = 0.38; } });
  lzejszaOdziez(p); p.g.userData.maska = maska; if (maska !== 3) { p.g.userData.progBliski = 300; p.g.userData.scalonaZDaleka = true; } return p;
}
/** zamaskowany w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function zamaskowanyKroki(id: string, nr: number, ziarno: number, w: WarunkiOsoby, o: { dna?: number; budowa?: OpcjeOsoby3D["budowa"]; seed?: number; lekka?: boolean; maska?: Maska; /** kolor kombinezonu grupy (pod oprawę) */ kombinezon?: string }): Promise<Postac> {
  const maska = o.maska ?? (wys(nr, ziarno % 89 + 2) < 0.27 ? 4 : (nr + (ziarno % 3)) % 3) as Maska, bluza = maska === 4 ? (o.kombinezon ?? "#e9ebec") : maska === 3 ? PELERYNY[ziarno % PELERYNY.length] : BLUZY[Math.floor(wys(nr, ziarno % 97) * BLUZY.length)], u = ubiorOsoby("pirotechnik", id, w);
  if (pora()) await oddechKroku(); Object.assign(u, { koszulka: bluza, dodatek: bluza, spodnie: maska === 4 ? bluza : SPODNIE[Math.floor(wys(nr, 5) * SPODNIE.length)], buty: BUTY[Math.floor(wys(nr, 9) * BUTY.length)], dlugiRekaw: true, szalik: false, czapka: maska === 2 ? "z daszkiem" : maska === 1 ? null : "kominiarka", kolorCzapki: ["#121214", "#1d2026", "#2a2d33"][nr % 3] });
  if (pora()) await oddechKroku(); const rek = ["#111214", "#8a6a3a", "#2a3550", "#33363b", "#5b6066"][Math.floor(wys(nr, 11) * 5)] /* cienkie czarne, robocze, zimowe */;
  if (pora()) await oddechKroku(); const p = (await postacZUbioruKroki(u, { dna: o.dna, budowa: o.budowa, osoba: id, seed: o.seed ?? 700 + nr, lekka: o.lekka, lod: 0, rekawiczki: rek } as never, false)); if (pora()) await oddechKroku(); wspolnyMankiet(p, `${rek}|${o.lekka ? 1 : 0}`);
  // ubranie jako bryła (odziez3d — wspólny moduł sesji strojów): bluza albo kurtka z kapturem, dżinsy / dres; kombinezon — kurtka i spodnie z tego samego materiału
  if (pora()) await oddechKroku(); const kurtka = maska === 4 || (maska !== 3 && wys(nr, 21) < 0.45), jeden = maska === 4 ? [bluza, bluza, ...(o.kombinezon && o.kombinezon !== "#e9ebec" ? [`#${new THREE.Color(bluza).multiplyScalar(0.55).getHexString()}`, `#${new THREE.Color(bluza).multiplyScalar(0.8).getHexString()}`] : ["#c9ced2", "#dfe3e5"])] : koloryOdziezy(bluza, bluza);
  if (pora()) await oddechKroku(); if (maska === 3) { if (pora()) await oddechKroku(); luzneCzesci(p, "peleryna"); if (pora()) await oddechKroku(); dolLuzny(p, bluza, { dol: 0.7, luz: 0.045, rough: 0.35 }); } else (await zalozOdziezKroki(p.rig, kurtka ? "kurtka" : "bluza", jeden, !!o.lekka));
  if (pora()) await oddechKroku(); (await zalozOdziezKroki(p.rig, "spodnie", maska === 4 ? jeden : koloryOdziezy(u.spodnie, odcienSpodni(u.spodnie)), !!o.lekka));
  if (pora()) await oddechKroku(); const czesci: THREE.Object3D[] = [kaptur(bluza)]; if (pora()) await oddechKroku(); if (maska === 1 || maska === 2) czesci.push(komin(["#1b1d22", "#3b3f46", "#4a2027", "#22324a"][Math.floor(wys(nr, 3) * 4)]));
  if (pora()) await oddechKroku(); for (const c of czesci) { if (poraP(kL1_)) await oddechKroku();  c.traverse((x) => { x.userData.wszystkieLod = true; }); if (poraP(kL0_)) await oddechKroku(); naGlowie(p, c); }
  if (pora()) await oddechKroku(); if (maska === 3) p.g.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && (m.userData.czesc === "Koszulka" || m.userData.czesc === "Przedramie")) { const k = m.material as THREE.MeshStandardMaterial; if ("roughness" in k) k.roughness = 0.38; } });
  if (pora()) await oddechKroku(); lzejszaOdziez(p); if (pora()) await oddechKroku(); p.g.userData.maska = maska; if (pora()) await oddechKroku(); if (maska !== 3) { if (pora()) await oddechKroku(); p.g.userData.progBliski = 300; if (pora()) await oddechKroku(); p.g.userData.scalonaZDaleka = true; } if (pora()) await oddechKroku(); return p;
}
