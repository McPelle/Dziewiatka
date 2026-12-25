// G. (2.1.26 [postac], G47) getry na modelu 3D bez przeglądarki: każdy wariant × każda kolejność przełączania × zawodnik i bramkarz
// × nawyk z DNA („nad kolano”, „do kolana”, „opuszczone” przy 15°). Ta sama ścieżka co okno 360°, karta i zdjęcie (ubiorPodgladu →
// stworzPostac(...opcjeModeluUbioru) → warstwyPoUtworzeniu) i mecz (warstwyPoUtworzeniu z ubiorem pogody). Sprawdza:
//  - siatki getra nad kolanem (rękaw getrNadKolano2110, ściągacz sciagaczGetra2110): dokładnie po jednej przy „nad kolano”, żadnej przy
//    innym wariancie — także po kolejnych przełączeniach na TEJ SAMEJ postaci (brak resztek z nawyku i poprzedniego wariantu),
//  - kolor getra na skórze (bielizna): od kolana do krawędzi przy „do kolana”/„nad kolano”, wyłączony przy „opuszczonym”,
//  - próg getra w shaderze getra: przy „opuszczonym” krawędź zrolowanego getra (skóra pod nim odsłonięta do krawędzi),
//  - rękaw bez przebić: żaden wierzchołek skóry nogi (po morfach budowy osoby) nie wystaje poza rękaw (układ spoczynkowy; ruch — zrzuty).
//   samodzielnie: npx tsx scripts/komplet-meczowy/getry3d.ts
import * as THREE from "three";

type Ok = (w: boolean, kat: string, opis: string) => void;
const NAD = ["getrNadKolano2110", "sciagaczGetra2110"];
/** DNA bramkarza/zawodnika z nawykiem (wariantGetrow przy 15°) — wyszukane raz dla id „g47-…”. */
async function dnaNawykow(br: boolean): Promise<Record<string, number>> {
  const { wariantGetrow } = await import("../../src/engine/kompletMeczowy/getry");
  const o: Record<string, number> = {};
  for (let i = 0; i < 2000 && Object.keys(o).length < 3; i++) { const dna = (i * 2654435761) >>> 0, w = wariantGetrow(`g47-${br ? "br" : "pole"}`, dna, { temp: 15 }, br, 27).wariant; if (o[w] === undefined) o[w] = dna; }
  return o;
}
const permutacje = <T,>(a: T[]): T[][] => a.length <= 1 ? [a] : a.flatMap((x, i) => permutacje([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r]));

export async function sprawdzGetry3d(ok: Ok, log: (s: string) => void): Promise<void> {
  await import("../studio-grafiki/generatory/stadiony/atrapaDom");
  { const d = (globalThis as unknown as { document: Record<string, unknown> }).document; d.addEventListener ??= () => {}; d.removeEventListener ??= () => {}; d.visibilityState ??= "visible";
    (globalThis as unknown as { ImageData: unknown }).ImageData ??= class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} }; }
  const PM = await import("../../src/ui/three/pilkarzModel");
  const Z = await import("../../src/ui/three/zawodnik3d");
  const U = await import("../../src/ui/ubior3d");
  const gotowy = await PM.ladujModelPilkarza(); for (let i = 0; i < 40 && !PM.modeleGotowe(); i++) await new Promise((x) => setTimeout(x, 50));
  if (!gotowy) { ok(false, "G-getry3d", "model postaci (GLB) nie wczytał się headless"); return; }
  let postaci = 0, przelaczen = 0, przebic = 0;
  for (const br of [false, true]) {
    const dna = await dnaNawykow(br), id = `g47-${br ? "br" : "pole"}`;
    ok(Object.keys(dna).length === 3, "G-getry3d", `${br ? "bramkarz" : "zawodnik"}: nie znaleziono DNA dla każdego nawyku (${Object.keys(dna).join(",")})`);
    const P = { baza: "#1c1c1c", dodatek: "#d8b600", wzor: "jednolity", spodenki: "#1c1c1c", getry: "#1c1c1c", bramkarz: br, kolnierz: "okragly" } as never as Parameters<typeof U.ubiorPodgladu>[1];
    for (const [nawyk, d] of Object.entries(dna)) for (const kolej of permutacje(["nadKolano", "doKolana", "opuszczone"] as const)) {
      const zw = { id, dna: d, wiek: 27, poz: br ? "BR" : "POM" } as never;
      const ub0 = U.ubiorPodgladu({ pogoda: "lato", zawodnik: zw, rekaw: "termo", getry: kolej[0] }, P); const { nazwisko: _n, ...warstwy } = U.opcjeModeluUbioru(ub0);
      const post = Z.stworzPostac({ osoba: id, rola: br ? "bramkarz" : "zawodnik", koszulka: "#1c1c1c", dodatek: "#d8b600", wzor: "jednolity", spodenki: "#1c1c1c", getry: "#1c1c1c", nr: 1, seed: 7, model: true, dna: d, wiek: 27, ...warstwy } as never);
      postaci++; if (!post.rig) { ok(false, "G-getry3d", `${id}: postać bez szkieletu`); continue; }
      for (const [krok, chip] of kolej.entries()) {
        const ub = krok === 0 ? ub0 : U.ubiorPodgladu({ pogoda: "lato", zawodnik: zw, rekaw: "termo", getry: chip }, P);
        U.warstwyPoUtworzeniu(post.rig, ub); przelaczen++;
        const tag = `${br ? "bramkarz" : "zawodnik"} nawyk ${nawyk}, kolejność ${kolej.join("→")}, krok ${krok + 1} (${chip})`;
        const g = ub.nogi!.getry, nad = g.wariant === "nadKolano";
        let skora: THREE.SkinnedMesh | undefined, getr: THREE.Mesh | undefined; const n: Record<string, THREE.SkinnedMesh[]> = {};
        post.g.updateMatrixWorld(true);
        post.g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; if (m.userData.czesc === "Skora" && !skora) skora = m; if (m.userData.czesc === "Getry") getr = m; if (NAD.includes(m.name)) (n[m.name] ??= []).push(m); });
        for (const nm of NAD) ok((n[nm]?.length ?? 0) === (nad ? 1 : 0), "G-getry3d", `${tag}: ${nm} ×${n[nm]?.length ?? 0} (oczekiwane ${nad ? 1 : 0}) — resztki siatki getra nad kolanem`);
        const UB = (skora?.material as THREE.Material & { userData: { lajkryU?: { uGetOd: { value: number }; uGetDo: { value: number } } } })?.userData?.lajkryU;
        if (UB) ok(g.wariant === "zrolowane" ? UB.uGetOd.value > 5 : Math.abs(UB.uGetDo.value - g.gora) < 1e-6 && UB.uGetOd.value < 0.6, "G-getry3d", `${tag}: kolor getra na skórze ${UB.uGetOd.value.toFixed(3)}–${UB.uGetDo.value.toFixed(3)} przy wariancie ${g.wariant} (krawędź ${g.gora.toFixed(3)})`);
        const prog = (post.rig as unknown as { styl?: { getry?: number } }).styl?.getry ?? 9, uProg = (getr?.material as THREE.Material | undefined)?.userData?.uProg?.value as number | undefined;
        ok(g.wariant === "zrolowane" ? prog < 1 : prog > 1, "G-getry3d", `${tag}: próg getra ${prog} przy wariancie ${g.wariant} (krawędź ${g.gora.toFixed(3)})`);
        if (uProg !== undefined) ok(Math.abs(uProg - prog) < 1e-6, "G-getry3d", `${tag}: próg w shaderze getra ${uProg} ≠ ${prog}`);
        const rk = n.getrNadKolano2110?.[0];
        if (nad && rk && skora) {
          przebic += przebicia(rk, skora, g.gora, ok, tag);
        }
      }
    }
  }
  log(`  G. getry 3D: ${postaci} postaci, ${przelaczen} przełączeń wariantu (zawodnik i bramkarz × nawyk × kolejność), przebić rękawa ${przebic}`);
}
/** Wierzchołki skóry nogi (po morfach i skórowaniu) wystające poza rękaw getra nad kolanem (> 0,5 mm) — liczba. Przekrój rękawu na
 *  wysokości wierzchołka: wielokąt z interpolacji dwóch sąsiednich pierścieni (kolejność wierzchołków jak w rekawNaNogach), test
 *  „punkt w wielokącie” i odległość od najbliższej krawędzi. */
function przebicia(rk: THREE.SkinnedMesh, skora: THREE.SkinnedMesh, gora: number, ok: Ok, tag: string): number {
  const SP = skora.geometry.getAttribute("position"), NK = 32, RP = rk.geometry.getAttribute("position"), rzedow = RP.count / NK / 2; if (!Number.isInteger(rzedow)) return 0;
  const v = new THREE.Vector3(), pier: THREE.Vector3[][][] = [[], []];
  for (let s = 0; s < 2; s++) for (let w = 0; w < rzedow; w++) { const pk: THREE.Vector3[] = []; for (let k = 0; k < NK; k++) pk.push(new THREE.Vector3().fromBufferAttribute(RP, (s * rzedow + w) * NK + k)); pier[s].push(pk); }
  // układ spoczynkowy modelu: skóra PO morfach budowy osoby (te same wpływy co na ekranie), rękaw — jego geometria
  const MP = skora.geometry.morphAttributes.position ?? [], WP = skora.morphTargetInfluences ?? [], rel = skora.geometry.morphTargetsRelative;
  const zMorfami = (i: number, o: THREE.Vector3) => { o.fromBufferAttribute(SP, i); const b = o.clone(); for (let j = 0; j < MP.length; j++) { const w = WP[j] ?? 0; if (Math.abs(w) < 1e-6) continue; o.x += (MP[j].getX(i) - (rel ? 0 : b.x)) * w; o.y += (MP[j].getY(i) - (rel ? 0 : b.y)) * w; o.z += (MP[j].getZ(i) - (rel ? 0 : b.z)) * w; } return o; };
  const SI = skora.geometry.getAttribute("skinIndex"), SW = skora.geometry.getAttribute("skinWeight"); let zle = 0, max = 0, gdzie = "";
  const noga = new Set(skora.skeleton.bones.map((b, j) => (/thigh|calf/.test(b.name) ? j : -1)).filter((j) => j >= 0));
  for (let i = 0; i < SP.count; i++) {
    const y0 = SP.getY(i), x0 = SP.getX(i); if (y0 < 0.505 || y0 > gora - 0.01 || Math.abs(x0) < 0.015 || Math.abs(x0) > 0.25) continue;
    let wn = 0; for (let c = 0; c < 4; c++) if (noga.has(SI.getComponent(i, c))) wn += SW.getComponent(i, c); if (wn < 0.5) continue; // tylko skóra nogi (nie dłoń przy udzie)
    zMorfami(i, v); const P = pier[x0 > 0 ? 0 : 1]; if (P.length < 2) continue;
    const yr = P.map((r) => r.reduce((a, q) => a + q.y, 0) / NK); let w = 0; while (w < P.length - 2 && yr[w + 1] < v.y) w++;
    const t = Math.max(0, Math.min(1, (v.y - yr[w]) / ((yr[w + 1] - yr[w]) || 1)));
    const pol = P[w].map((q, k) => [q.x + (P[w + 1][k].x - q.x) * t, q.z + (P[w + 1][k].z - q.z) * t]);
    let wew = false, dmin = 1e9;
    for (let k = 0, j = NK - 1; k < NK; j = k++) { const [xi, zi] = pol[k], [xj, zj] = pol[j];
      if ((zi > v.z) !== (zj > v.z) && v.x < ((xj - xi) * (v.z - zi)) / (zj - zi) + xi) wew = !wew;
      const ex = xj - xi, ez = zj - zi, l2 = ex * ex + ez * ez || 1, u = Math.max(0, Math.min(1, ((v.x - xi) * ex + (v.z - zi) * ez) / l2)); dmin = Math.min(dmin, Math.hypot(v.x - (xi + ex * u), v.z - (zi + ez * u))); }
    if (!wew && dmin > 0.0005) { zle++; if (dmin > max) { max = dmin; gdzie = `y ${y0.toFixed(3)} x ${x0.toFixed(3)} z ${SP.getZ(i).toFixed(3)}`; } }
  }
  const akt = (skora.morphTargetInfluences ?? []).filter((x) => Math.abs(x) > 1e-4).length;
  ok(zle === 0, "G-getry3d", `${tag}: ${zle} wierzchołków skóry kolana poza rękawem getra (maks. ${(max * 1000).toFixed(1)} mm, ${gdzie}; morfy skóry ${akt})`);
  return zle;
}

if (process.argv[1]?.endsWith("getry3d.ts")) void (async () => {
  await import("../testy-gry/srodowisko");
  let b = 0, t = 0; const pierwsze = new Map<string, number>();
  await sprawdzGetry3d((w, kat, opis) => { t++; if (!w) { b++; const kl = kat + opis.replace(/^.*?: /, "").replace(/[0-9.]+/g, "#"); const m = (pierwsze.get(kl) ?? 0) + 1; pierwsze.set(kl, m); if (m <= (process.env.WSZYSTKIE ? 999 : 2)) console.log(`    ✗ [${kat}] ${opis}`); } }, console.log);
  console.log(`\n${b ? "✗" : "✓"} getry 3D: testy ${t}, błędy ${b}`); process.exit(b ? 1 : 0);
})();
