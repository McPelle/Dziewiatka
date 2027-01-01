// AW1: awatar z menu to ta sama osoba co postać 3D.   npx tsx scripts/grafika4k/awatar.ts      WYNIK OK / BŁĄD
// 1) każdy suwak twarzy działa na portrecie i na postaci w tę samą stronę (siatki porównane punkt po punkcie; kąciki ust, skronie i czoło bywały odwrócone → nadąsane awatary);
// 2) zawodnik z karty: te same dane wejściowe w menu (Twarz.TwarzZawodnika) i w meczu (zawodnik3d.wyglad3D) dają tę samą fryzurę, kolor włosów, zarost, karnację, linię włosów i rysy;
// 3) zawodnik hali i plaży spoza kartoteki: karta strzelca w TV (OprawaZdarzenFP) i postać na boisku.
import * as THREE from "three";
import { wczytajGlb } from "../silnik-ruchu/glbNode";
import { PILKARZ_GLB } from "../../src/ui/three/modelPilkarza";
import { ksztaltPortretu, poprawMorfyTwarzy, ZASTAPIONE } from "../../src/ui/three/twarzMeczu/ksztaltTwarzy4k";
import { parametryTwarzy, type OsobaTwarzy, type ParametryTwarzy } from "../../src/ui/three/twarzParametry";
import { dnaOsoby } from "../../src/engine/dna";
import { nowaGra } from "../../src/engine/swiat";
import type { Zawodnik } from "../../src/engine/typy";

let zle = 0; const ok = (w: boolean, t: string) => { if (!w) { zle++; if (zle < 25) console.log("  ✗", t); } };
const hex = (c: readonly number[]) => c.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
/** Cechy, które widać: tekst do porównania. */
const cechy = (p: ParametryTwarzy) => `${p.fryzura3d ?? "—"}/${p.fryzura} włosy ${hex(p.wlosy)} siw ${p.siwizna.toFixed(2)} zarost ${p.zarost}/${p.zarostDl.toFixed(2)} skóra ${hex(p.skora)} oczy ${hex(p.oczy)} zakola ${p.zakola.toFixed(2)} łysina ${p.lysina.toFixed(2)} brwi ${p.brwiGrub.toFixed(2)}/${p.brwiKat.toFixed(2)}`;
const rysy = (a: ParametryTwarzy, b: ParametryTwarzy) => Math.max(...Object.keys(a.morfy).filter((k) => !k.startsWith("e_")).map((k) => Math.abs((a.morfy[k] ?? 0) - (b.morfy[k] ?? 0))));
/** jak Twarz.TwarzZawodnika */
export const osobaMenu = (z: Zawodnik): OsobaTwarzy => ({ seed: z.imie + z.nazwisko, dna: z.dna ?? dnaOsoby("zawodnik", z.id), rola: z.poz === "BR" ? "bramkarz" : z.wiek < 19 ? "junior" : "zawodnik", wiek: z.wiek, kraj: z.kraj, cechy: z.twarz, ...(z.realny ? { realna: true } : {}) });

void (async () => {
  await import("../studio-grafiki/generatory/stadiony/atrapaDom"); const { daneGlowy } = await import("../../src/ui/three/twarz3d"), { osobaBezKadry, wyglad3D } = await import("../../src/ui/three/zawodnik3d");
  { // 1) kierunek suwaków
    const d = daneGlowy(), B = d.base, g = await wczytajGlb(PILKARZ_GLB); poprawMorfyTwarzy(g.scene); let sk: THREE.Mesh | undefined; g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).name === "Skora") sk ??= m; });
    const P = sk!.geometry.getAttribute("position"), D = sk!.morphTargetDictionary!, M = sk!.geometry.morphAttributes.position!, K = 0.006, kl = (x: number, y: number, z: number) => `${Math.round(x / K)},${Math.round(y / K)},${Math.round(z / K)}`, U = (i: number) => [P.getX(i) * 0.9, (P.getY(i) - 1.7736) * 0.9, (P.getZ(i) - 0.1379) * 0.9], kosz = new Map<string, number[]>();
    for (let i = 0; i < P.count; i++) { const [x, y, z] = U(i); if (y > -0.16) { const k = kl(x, y, z); (kosz.get(k) ?? kosz.set(k, []).get(k)!).push(i); } }
    const para = (v: number) => { const x = B[v * 3], y = B[v * 3 + 1], z = B[v * 3 + 2]; let r = K * K, b = -1; if (y < -0.15) return b; for (let a = -1; a < 2; a++) for (let e = -1; e < 2; e++) for (let c = -1; c < 2; c++) for (const j of kosz.get(kl(x + a * K, y + e * K, z + c * K)) ?? []) { const u = U(j), q = (u[0] - x) ** 2 + (u[1] - y) ** 2 + (u[2] - z) ** 2; if (q < r) { r = q; b = j; } } return b; };
    /** suwak, którego kształt z pliku portretu jest zastąpiony (grubość warg): przesunięcia, jakie portret naprawdę robi */
    const zastapiony = (n: string) => { const a = new Float32Array(B), b = new Float32Array(B), i: number[] = [], q: number[] = []; ksztaltPortretu(B, {}, a, d.nBaza); ksztaltPortretu(B, { [n]: 1 }, b, d.nBaza); for (let v = 0; v < B.length; v += 3) if (Math.hypot(b[v] - a[v], b[v + 1] - a[v + 1], b[v + 2] - a[v + 2]) > 1e-6) { i.push(v / 3); q.push(b[v] - a[v], b[v + 1] - a[v + 1], b[v + 2] - a[v + 2]); } return { i, d: q }; };
    let ile = 0; for (const [n, m0] of d.morfy) { if (n.startsWith("e_") || D[n] == null || /^(kobieta|mlody|azja|afryka|stary)$/.test(n)) continue; let ab = 0, aa = 0, bb = 0; const A = M[D[n]], m = ZASTAPIONE.has(n) ? zastapiony(n) : m0; for (let j = 0; j < m.i.length; j++) { const p = para(m.i[j]); if (p < 0) continue; for (let c = 0; c < 3; c++) { const a = m.d[j * 3 + c], b = A.getComponent(p, c); ab += a * b; aa += a * a; bb += b * b; } } const r = ab / Math.sqrt(aa * bb || 1); ile++; ok(r > 0.2, `suwak ${n} działa na portrecie inaczej niż na postaci (zgodność ${r.toFixed(2)})`); }
    console.log(`suwaki twarzy: ${ile} sprawdzonych`);
  }
  { // 2) cała kartoteka
    const s = nowaGra("Awatar") as unknown as { zawodnicy: Record<string, Zawodnik> }; let n = 0, mlodzi = 0, naj = 0; for (const z of Object.values(s.zawodnicy)) { if (n >= 6000) break; n++; if (z.wiek < 19) mlodzi++; const a = parametryTwarzy(osobaMenu(z)), b = parametryTwarzy(wyglad3D(z).twarzOs!), r = rysy(a, b); naj = Math.max(naj, r); ok(cechy(a) === cechy(b), `${z.imie} ${z.nazwisko} (${z.wiek} l.): menu ${cechy(a)} | mecz ${cechy(b)}`); ok(r < 0.02, `${z.imie} ${z.nazwisko}: rysy różne o ${r.toFixed(2)}`); }
    console.log(`zawodnicy z kartoteki: ${n} (do 18 lat: ${mlodzi}), największa różnica rysów ${naj.toFixed(3)}`);
  }
  { // 3) hala i plaża
    const { osobaKartyFP } = await import("../../src/engine/futsalPlaza/osobaBezKadry"); let n = 0; for (let i = 0; i < 400; i++) { const id = `fp-${i % 40}:${i % 5}`, br = i % 5 === 0, a = parametryTwarzy(osobaKartyFP({ id, br })), b = parametryTwarzy(wyglad3D(osobaBezKadry(id, br)).twarzOs!); n++; ok(cechy(a) === cechy(b), `hala/plaża ${id}: TV ${cechy(a)} | boisko ${cechy(b)}`); } console.log(`zawodnicy hali i plaży: ${n}`);
  }
  console.log(zle ? `WYNIK: BŁĄD (${zle})` : "WYNIK: OK"); process.exit(zle ? 1 : 0);
})();
