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
  const { getrNaSkorze4k, pasGetraNaSkorze } = await import("../../src/ui/three/wyglad3d2110");
  const gotowy = await PM.ladujModelPilkarza(); for (let i = 0; i < 40 && !PM.modeleGotowe(); i++) await new Promise((x) => setTimeout(x, 50));
  if (!gotowy) { ok(false, "G-getry3d", "model postaci (GLB) nie wczytał się headless"); return; }
  let postaci = 0, przelaczen = 0, przebic = 0, ruch = 0, przebicRuch = 0, maksRuch = 0, tylKolana = 0;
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
        const rekaw = nad && !getrNaSkorze4k(post.rig as never); // G135: postać 4K — „nad kolano” jedną warstwą (dzianina na skórze), bez rękawa
        for (const nm of NAD) ok((n[nm]?.length ?? 0) === (rekaw ? 1 : 0), "G-getry3d", `${tag}: ${nm} ×${n[nm]?.length ?? 0} (oczekiwane ${rekaw ? 1 : 0}) — resztki siatki getra nad kolanem`);
        const UB = (skora?.material as THREE.Material & { userData: { lajkryU?: { uGetOd: { value: number }; uGetDo: { value: number } } } })?.userData?.lajkryU;
        const pasW = pasGetraNaSkorze(post.rig as never, g.wariant, g.gora); // G135: jedno źródło (4K „do kolana” — bez malowania nad brzegiem pod rzepką)
        if (UB) ok(!pasW ? UB.uGetOd.value > 5 : Math.abs(UB.uGetDo.value - pasW[1]) < 1e-6 && Math.abs(UB.uGetOd.value - pasW[0]) < 1e-6, "G-getry3d", `${tag}: kolor getra na skórze ${UB.uGetOd.value.toFixed(3)}–${UB.uGetDo.value.toFixed(3)} przy wariancie ${g.wariant} (krawędź ${g.gora.toFixed(3)})`);
        const prog = (post.rig as unknown as { styl?: { getry?: number } }).styl?.getry ?? 9, uProg = (getr?.material as THREE.Material | undefined)?.userData?.uProg?.value as number | undefined;
        ok(g.wariant === "zrolowane" ? prog < 1 : prog > 1, "G-getry3d", `${tag}: próg getra ${prog} przy wariancie ${g.wariant} (krawędź ${g.gora.toFixed(3)})`);
        if (uProg !== undefined) ok(Math.abs(uProg - prog) < 1e-6, "G-getry3d", `${tag}: próg w shaderze getra ${uProg} ≠ ${prog}`);
        const rk = n.getrNadKolano2110?.[0];
        if (nad && rk && skora) {
          przebic += przebicia(rk, skora, g.gora, ok, tag);
        }
        // w ruchu (2.1.26, G47 cz. 2): zgięte kolano — 3 klatki biegu (sprint, faza największego zgięcia) i strzał; raz na postać i wariant
        if (skora && (nad ? rk : getr) && krok === kolej.indexOf(chip) && kolej[0] === chip && (nad || g.wariant === "doKolana")) {
          const w = wRuchu(post.rig!, skora, (nad ? rk : getr) as THREE.SkinnedMesh, nad ? [0.505, g.gora - 0.02] : [0.42, 0.5], ok, `${br ? "bramkarz" : "zawodnik"} nawyk ${nawyk}, ${g.wariant}`); ruch += w.pozy; przebicRuch += w.zle; maksRuch = Math.max(maksRuch, w.maks); tylKolana += w.zgiecie;
        }
      }
    }
  }
  // 2.1.27 (G135 cz. 4): brzeg „do kolana” pod rzepką (BRZEG_GETRA_Y) — skóra kolana zagęszczona tylko na LOD 0, a skóra pod
  // pierścieniem nigdzie nie wychodzi nad getr: promień z osi łydki przez każdy wierzchołek skóry 0,42 m–brzeg (przód i tył ±60°)
  // trafia w siatkę getra co najmniej LUZ_MIN dalej (spoczynek i poza wyjściowa; zawodnik i bramkarz). Dawny pas 0,45–0,53 m skóry
  // miał kilkanaście wierzchołków; ściśnięty getr przebijał ją z tyłu o 5 cm.
  {
    const LUZ_MIN = 0.002, { BRZEG_GETRA_Y: BY } = PM; let najgorzej = -9, gdzie = "", skora0 = 0, lody = "";
    for (const br of [false, true]) {
      const d = Object.values(await dnaNawykow(br))[0], id = `g135c-${br ? "br" : "pole"}`;
      const P = { baza: "#1c1c1c", dodatek: "#d8b600", wzor: "jednolity", spodenki: "#1c1c1c", getry: "#1c1c1c", bramkarz: br, kolnierz: "okragly" } as never as Parameters<typeof U.ubiorPodgladu>[1];
      const ub = U.ubiorPodgladu({ pogoda: "lato", zawodnik: { id, dna: d, wiek: 27, poz: br ? "BR" : "POM" } as never, rekaw: "termo", getry: "doKolana" }, P);
      const { nazwisko: _n, ...warstwy } = U.opcjeModeluUbioru(ub);
      const post = Z.stworzPostac({ osoba: id, rola: br ? "bramkarz" : "zawodnik", koszulka: "#1c1c1c", dodatek: "#d8b600", wzor: "jednolity", spodenki: "#1c1c1c", getry: "#1c1c1c", nr: 1, seed: 7, model: true, dna: d, wiek: 27, ...warstwy } as never);
      if (!post.rig) continue; U.warstwyPoUtworzeniu(post.rig, ub); post.g.updateMatrixWorld(true);
      let sk: THREE.SkinnedMesh | undefined, gr: THREE.SkinnedMesh | undefined; lody = "";
      post.g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; if (m.userData.czesc === "Skora" && !sk) sk = m; if (m.userData.czesc === "Getry") gr = m; if (m.userData.czesc === "SkoraLod") lody += m.geometry.getAttribute("position").count + " "; });
      if (!sk || !gr) { ok(false, "G-luz", `${id}: brak skóry albo getra`); continue; }
      skora0 = sk.geometry.getAttribute("position").count;
      for (const surowe of [true, false]) {
        const v = new THREE.Vector3(), poz = (m: THREE.SkinnedMesh, i: number) => { const A = m.geometry.getAttribute("position"); if (surowe) return new THREE.Vector3(A.getX(i), A.getY(i), A.getZ(i)); m.getVertexPosition(i, v); return v.clone(); };
        const G = gr.geometry, GI = G.getIndex()!, GP = G.getAttribute("position"), gv: THREE.Vector3[] = []; for (let i = 0; i < GP.count; i++) gv.push(poz(gr, i));
        const S = sk.geometry.getAttribute("position"), ray = new THREE.Ray(), hit = new THREE.Vector3();
        for (let i = 0; i < S.count; i++) { const y0 = S.getY(i); if (S.getX(i) <= 0 || S.getX(i) > 0.3 || y0 < 0.42 || y0 > BY - 0.002) continue;
          const p = poz(sk, i); let cx = 0, cz = 0, n = 0; for (let j = 0; j < GP.count; j++) if (GP.getX(j) > 0 && Math.abs(GP.getY(j) - y0) < 0.006) { cx += gv[j].x; cz += gv[j].z; n++; } if (n < 6) continue; cx /= n; cz /= n;
          const dd = new THREE.Vector3(p.x - cx, 0, p.z - cz), r = dd.length(); dd.normalize(); const kat = (Math.atan2(dd.z, dd.x) * 180) / Math.PI; if (Math.abs(Math.abs(kat) - 90) > 60) continue;
          ray.set(new THREE.Vector3(cx, p.y, cz), dd); let best = -1;
          for (let t = 0; t < GI.count; t += 3) { const a = GI.getX(t); if (GP.getX(a) <= 0) continue; if (ray.intersectTriangle(gv[a], gv[GI.getX(t + 1)], gv[GI.getX(t + 2)], false, hit)) best = Math.max(best, hit.distanceTo(ray.origin)); }
          if (best > 0 && r - best > najgorzej) { najgorzej = r - best; gdzie = `${id} ${surowe ? "spoczynek" : "poza"} y ${y0.toFixed(3)} kąt ${kat.toFixed(0)}°`; } }
      }
    }
    ok(najgorzej <= -LUZ_MIN, "G-luz", `skóra pod brzegiem getra (${BY} m): najbliżej ${(-najgorzej * 1000).toFixed(1)} mm pod getrem (${gdzie}) — wymagane ≥ ${LUZ_MIN * 1000} mm`);
    ok(skora0 > 6052 && /^1490 751 $/.test(lody), "G-luz", `skóra kolana zagęszczona tylko na LOD 0: LOD 0 ${skora0} wierzch. (model 6052), LOD dalekie ${lody.trim()} (model 1490 751)`);
    log(`  G. luz pod brzegiem (G135 cz. 4): brzeg ${BY} m, skóra LOD 0 ${skora0} wierzch. (+${skora0 - 6052}), dalekie LOD bez zmian; skóra najbliżej ${(-najgorzej * 1000).toFixed(1)} mm pod getrem`);
  }
  // 2.1.27 (G135, gracz: zygzak górnego brzegu getra w zgięciu kolana): górna krawędź siatki getra 4K to jeden pierścień
  // (pilkarzModel.wyrownajBrzegGetra). W spoczynku rozrzut wysokości < 1 mm; w pozach z mocno zgiętym kolanem (strzał, sprint, wślizg,
  // klęk w cieszynce) × 3 wysokości × zawodnik i bramkarz × 2 budowy z DNA — punkty krawędzi wokół osi łydki: odchyłka wysokości od
  // gładkiej krzywej (średnia ±15° po obwodzie) < 4 mm, skok między sąsiadami < 6 mm. Dawna krawędź po trójkątach: 0,471–0,535 (zęby do 6 cm).
  {
    let pomiarow = 0, maksOdch = 0, maksSkok = 0, gdzieM = "", rozrzut = 0;
    for (const br of [false, true]) {
      const dna = await dnaNawykow(br), id = `g135-${br ? "br" : "pole"}`;
      const P = { baza: "#1c1c1c", dodatek: "#d8b600", wzor: "jednolity", spodenki: "#1c1c1c", getry: "#1c1c1c", bramkarz: br, kolnierz: "okragly" } as never as Parameters<typeof U.ubiorPodgladu>[1];
      for (const d of Object.values(dna).slice(0, 2)) for (const wariant of ["doKolana", "nadKolano", "opuszczone"] as const) {
        const zw = { id, dna: d, wiek: 27, poz: br ? "BR" : "POM" } as never, ub = U.ubiorPodgladu({ pogoda: "lato", zawodnik: zw, rekaw: "termo", getry: wariant }, P);
        const { nazwisko: _n, ...warstwy } = U.opcjeModeluUbioru(ub);
        const post = Z.stworzPostac({ osoba: id, rola: br ? "bramkarz" : "zawodnik", koszulka: "#1c1c1c", dodatek: "#d8b600", wzor: "jednolity", spodenki: "#1c1c1c", getry: "#1c1c1c", nr: 1, seed: 7, model: true, dna: d, wiek: 27, ...warstwy } as never);
        if (!post.rig) continue; U.warstwyPoUtworzeniu(post.rig, ub);
        let getr: THREE.SkinnedMesh | undefined; post.g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isMesh && m.userData.czesc === "Getry") getr = m; });
        if (!getr) { ok(false, "G-brzeg", `${id} ${wariant}: brak getra`); continue; }
        // WIDOCZNY brzeg po złożeniu warstw. Postać 4K: getr do 0,53 m (ten pierścień), nad nim przy „nad kolano” tylko dzianina
        // malowana na skórze (granica = izolinia wysokości spoczynkowej, z siatką skóry — bez drugiej warstwy). Starszy model przy
        // „nad kolano”: górny pierścień ściągacza rękawu. „Opuszczone”: brzeg rysuje próg shadera, siatka getra jak dotąd.
        let widoczny: THREE.SkinnedMesh = getr;
        if (wariant === "nadKolano") {
          let sc: THREE.SkinnedMesh | undefined, rk = 0; post.g.traverse((o) => { if (o.name === "sciagaczGetra2110") sc = o as THREE.SkinnedMesh; if (NAD.includes(o.name)) rk++; });
          let skU: { uGetDo?: { value: number } } | undefined; post.g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.czesc === "Skora" && !skU) skU = (m.material as THREE.Material).userData?.lajkryU; });
          if (getrNaSkorze4k(post.rig as never)) ok(rk === 0 && Math.abs((skU?.uGetDo?.value ?? 0) - ub.nogi!.getry.gora) < 1e-6, "G-brzeg", `${id} nad kolano (4K): jedna widoczna warstwa — siatek rękawa ${rk} (0), dzianina na skórze do ${skU?.uGetDo?.value?.toFixed(3)} m`);
          else if (sc) widoczny = sc;
        }
        const G = widoczny.geometry, PS = G.getAttribute("position"), I = G.getIndex()!;
        const zsp = new Map<string, number>(), rep = new Int32Array(PS.count); for (let i = 0; i < PS.count; i++) { const k = `${Math.round(PS.getX(i) * 1e5)},${Math.round(PS.getY(i) * 1e5)},${Math.round(PS.getZ(i) * 1e5)}`; const r0 = zsp.get(k); if (r0 === undefined) { zsp.set(k, i); rep[i] = i; } else rep[i] = r0; }
        const kraw = new Map<number, number>(), kl = (a: number, b: number) => (a < b ? a * 1e7 + b : b * 1e7 + a);
        const trs = I ? I.count : PS.count, ix = (t: number) => (I ? I.getX(t) : t);
        for (let t = 0; t < trs; t += 3) for (let k = 0; k < 3; k++) { const a0 = rep[ix(t + k)], b0 = rep[ix(t + ((k + 1) % 3))]; if (a0 === b0) continue; const q = kl(a0, b0); kraw.set(q, (kraw.get(q) ?? 0) + 1); }
        const brzeg0: number[] = []; { const jest = new Set<number>(); for (const [q, n] of kraw) if (n === 1) for (const v of [Math.floor(q / 1e7), q % 1e7]) if (PS.getY(v) > 0.44 && !jest.has(v)) { jest.add(v); brzeg0.push(v); } }
        const yMaxB = Math.max(...brzeg0.map((v) => PS.getY(v))), brzeg = brzeg0.filter((v) => PS.getY(v) > yMaxB - 0.01);
        let y0 = 9, y1 = -9; for (const v of brzeg) { y0 = Math.min(y0, PS.getY(v)); y1 = Math.max(y1, PS.getY(v)); } rozrzut = Math.max(rozrzut, y1 - y0);
        const rig = post.rig as unknown as { mixer: THREE.AnimationMixer; akcje: Record<string, THREE.AnimationAction>; korzen: THREE.Object3D };
        const kosc = (n: string) => rig.korzen.getObjectByName(n)!, w = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
        for (const klip of ["strzal", "sprint", "wslizg", "radoscKolana"]) {
          const a = rig.akcje[klip]; if (!a) continue;
          for (const a2 of Object.values(rig.akcje)) a2.setEffectiveWeight(0);
          a.enabled = true; a.play(); a.setEffectiveWeight(1);
          let bt = 0, bz = -1; for (let i = 0; i < 32; i++) { a.time = (i / 32) * a.getClip().duration; rig.mixer.update(0); rig.korzen.updateMatrixWorld(true);
            for (const st of ["l", "r"]) { const A = w(kosc(`thigh_${st}`)), B = w(kosc(`calf_${st}`)), C = w(kosc(`foot_${st}`)); const z = B.clone().sub(A).angleTo(C.clone().sub(B)); if (z > bz) { bz = z; bt = i / 32; } } }
          a.time = bt * a.getClip().duration; rig.mixer.update(0); rig.korzen.updateMatrixWorld(true); widoczny.skeleton.update();
          const V = wPozie(widoczny);
          for (const st of ["l", "r"]) {
            const udo = widoczny !== getr, B = w(kosc(udo ? `thigh_${st}` : `calf_${st}`)), C = w(kosc(udo ? `calf_${st}` : `foot_${st}`)), os = C.clone().sub(B).normalize(); // ściągacz nad kolanem — oś uda
            const e1 = new THREE.Vector3(1, 0, 0).cross(os); if (e1.lengthSq() < 1e-6) e1.set(0, 0, 1).cross(os); e1.normalize(); const e2 = os.clone().cross(e1);
            const pkt: [number, number][] = [];
            for (const v of brzeg) { if ((PS.getX(v) > 0) !== (st === "l")) continue; const p = new THREE.Vector3(V[v * 3], V[v * 3 + 1], V[v * 3 + 2]).sub(B); pkt.push([Math.atan2(p.dot(e2), p.dot(e1)), p.dot(os)]); }
            if (pkt.length < 12) continue;
            pkt.sort((x, y) => x[0] - y[0]); pomiarow++;
            for (let i = 0; i < pkt.length; i++) {
              let s0 = 0, n0 = 0; for (const q of pkt) { let da = Math.abs(q[0] - pkt[i][0]); da = Math.min(da, 2 * Math.PI - da); if (da < 0.26) { s0 += q[1]; n0++; } }
              const od = Math.abs(pkt[i][1] - s0 / n0), sk = Math.abs(pkt[i][1] - pkt[(i + 1) % pkt.length][1]);
              if (od > maksOdch) { maksOdch = od; gdzieM = `${id} ${wariant} ${klip} ${st}`; } maksSkok = Math.max(maksSkok, sk);
            }
          }
        }
      }
    }
    ok(rozrzut < 0.001, "G-brzeg", `górna krawędź siatki getra w spoczynku: rozrzut wysokości ${(rozrzut * 1000).toFixed(1)} mm (zęby po trójkątach) — próg 1 mm`);
    ok(pomiarow >= 24 && maksOdch < 0.004 && maksSkok < 0.006, "G-brzeg", `brzeg getra w zgięciu kolana: ${pomiarow} pomiarów, odchyłka od gładkiej krzywej ${(maksOdch * 1000).toFixed(1)} mm (${gdzieM}), skok sąsiadów ${(maksSkok * 1000).toFixed(1)} mm — próg 4 / 6 mm`);
    log(`  G. brzeg getra (G135): spoczynek — rozrzut ${(rozrzut * 1000).toFixed(1)} mm; zgięcie (strzał, sprint, wślizg, klęk × 3 wysokości × zawodnik/bramkarz × 2 budowy) — ${pomiarow} pomiarów, odchyłka maks. ${(maksOdch * 1000).toFixed(1)} mm, skok maks. ${(maksSkok * 1000).toFixed(1)} mm`);
  }
  // podpis = obraz (2.1.26, G47 cz. 3): każda pogoda × każdy rękaw okna 360° — opis ubioru (opisUbioru, podpis pod chipami) zgodny
  // z tym, co rysuje model: lajkry (do brzegu nogawki — zasada 2.1.18; spodnie bramkarskie do kostki), termo (okrągłe / golf), wariant getra
  const GU = await import("../../src/engine/generatorUbioru"), BZ = await import("../../src/ui/three/bielizna3d"), T360 = await import("../../src/ui/stroj360/typy");
  let podpisow = 0;
  for (const br of [false, true]) {
    const dna = await dnaNawykow(br), id = `g47-${br ? "br" : "pole"}`;
    const P = { baza: "#1c1c1c", dodatek: "#d8b600", wzor: "jednolity", spodenki: "#1c1c1c", getry: "#1c1c1c", bramkarz: br, kolnierz: "okragly" } as never as Parameters<typeof U.ubiorPodgladu>[1];
    for (const d of Object.values(dna)) for (const pg of T360.POGODY_360) for (const rekaw of ["auto", "krotki", "dlugi", "termo"] as const) {
      const zw = { id, dna: d, wiek: 27, poz: br ? "BR" : "POM" } as never, ub = U.ubiorPodgladu({ pogoda: pg.id, zawodnik: zw, rekaw, getry: "auto" }, P), opis = GU.opisUbioru(ub);
      const { nazwisko: _n, ...warstwy } = U.opcjeModeluUbioru(ub);
      const post = Z.stworzPostac({ osoba: id, rola: br ? "bramkarz" : "zawodnik", koszulka: "#1c1c1c", dodatek: "#d8b600", wzor: "jednolity", spodenki: "#1c1c1c", getry: "#1c1c1c", nr: 1, seed: 7, model: true, dna: d, wiek: 27, ...warstwy } as never);
      U.warstwyPoUtworzeniu(post.rig, ub); podpisow++;
      let sk: THREE.Mesh | undefined, nad = 0; post.g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.czesc === "Skora" && !sk) sk = m; if (NAD.includes(m.name)) nad++; });
      const L = (sk?.material as THREE.Material | undefined)?.userData?.lajkryU as { uCut: { value: number }; uTermoTyp: { value: number } } | undefined;
      const tag = `${br ? "bramkarz" : "zawodnik"} ${pg.etykieta}, rękaw ${rekaw}: „${opis}”`;
      const cut = L?.uCut.value ?? -1, dlugie = /spodnie bramkarskie|do kostki|do kolana|łydk/.test(opis.replace("getry do kolana", "")), lajk = /lajkry/.test(opis);
      ok(dlugie ? cut > -0.5 && cut < 0.3 : lajk ? Math.abs(cut - BZ.BRZEG_SPODENEK) < 0.002 || cut < -0.5 : true, "G-podpis", `${tag}: lajkry w podpisie ≠ na nodze (cięcie ${cut.toFixed(3)})`);
      const tt = L?.uTermoTyp.value ?? 0; ok(/termo z golfem/.test(opis) ? tt > 1.5 : /termo pod spodem/.test(opis) ? tt > 0.5 && tt < 1.5 : tt < 0.5, "G-podpis", `${tag}: termo w podpisie ≠ na modelu (typ ${tt})`);
      const w = ub.nogi?.getry.wariant; ok((/getry nad kolano/.test(opis) ? w === "nadKolano" && nad === (getrNaSkorze4k(post.rig as never) ? 0 : 2) : /getry do kolana/.test(opis) ? w === "doKolana" && nad === 0 : /getry zrolowane/.test(opis) ? w === "zrolowane" && nad === 0 : true), "G-podpis", `${tag}: getry w podpisie ≠ na modelu (${w}, siatek nad kolanem ${nad})`);
    }
  }
  log(`  G. podpis = obraz: ${podpisow} postaci (zawodnik i bramkarz × 3 nawyki × 5 pogód × 4 rękawy) — lajkry, termo, wariant getra`);
  log(`  G. getry 3D: ${postaci} postaci, ${przelaczen} przełączeń wariantu (zawodnik i bramkarz × nawyk × kolejność), przebić rękawa ${przebic}; w ruchu (zgięte kolano: 3 klatki sprintu i strzał) ${ruch} póz, przebić z przodu i z boku ${przebicRuch}, najgłębiej ${(maksRuch * 1000).toFixed(1)} mm (fałd skóry w zgięciu, tył kolana: ${tylKolana} wierzch.-póz)`);
}
/** Pozycje wierzchołków siatki w bieżącej pozie (morfy + kości), układ świata. */
function wPozie(m: THREE.SkinnedMesh): Float32Array { const P = m.geometry.getAttribute("position"), a = new Float32Array(P.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; } return a; }
/** Wszystkie trafienia promienia (o, d) w trójkąty siatki (Möller–Trumbore) — odległości. */
function promien(o: THREE.Vector3, d: THREE.Vector3, V: Float32Array, I: ArrayLike<number>, tMax: number): number[] {
  const hits: number[] = []; const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), t0 = new THREE.Vector3();
  for (let t = 0; t + 2 < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const ax = V[a], ay = V[a + 1], az = V[a + 2]; if (Math.abs(ax - o.x) > tMax || Math.abs(ay - o.y) > tMax || Math.abs(az - o.z) > tMax) continue;
    e1.set(V[b] - ax, V[b + 1] - ay, V[b + 2] - az); e2.set(V[c] - ax, V[c + 1] - ay, V[c + 2] - az); p.crossVectors(d, e2); const det = e1.dot(p); if (Math.abs(det) < 1e-12) continue;
    const inv = 1 / det; t0.set(o.x - ax, o.y - ay, o.z - az); const u = t0.dot(p) * inv; if (u < 0 || u > 1) continue; q.crossVectors(t0, e1); const w = d.dot(q) * inv; if (w < 0 || u + w > 1) continue;
    const tt = e2.dot(q) * inv; if (tt > 0 && tt < tMax) hits.push(tt); }
  return hits;
}
/** Zgięte kolano: skóra nogi (pas `pas`, y spoczynkowe) nie może wyjść poza `ubior` (rękaw getra / getr). Promień z osi kości nogi
 *  (udo → łydka → stopa w pozie) przez wierzchołek skóry: pierwsze trafienie ubioru bliżej osi niż skóra = przebicie (> 0,5 mm).
 *  Pozy: sprint — 3 klatki wokół największego zgięcia kolana, strzał — największe zgięcie. Na koniec powrót do pozy stojącej. */
function wRuchu(rig: { mixer: THREE.AnimationMixer; akcje: Record<string, THREE.AnimationAction>; korzen: THREE.Object3D }, skora: THREE.SkinnedMesh, ubior: THREE.SkinnedMesh, pas: [number, number], ok: Ok, tag: string): { pozy: number; zle: number; maks: number; zgiecie: number } {
  const kosc = (n: string) => rig.korzen.getObjectByName(n), wektor = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
  const ustaw = (klip: string, t: number) => { for (const a of Object.values(rig.akcje)) { a.setEffectiveWeight(0); } const a = rig.akcje[klip]; a.enabled = true; a.play(); a.setEffectiveWeight(1); a.time = t * a.getClip().duration; rig.mixer.update(0); rig.korzen.updateMatrixWorld(true); };
  const zgiecie = () => { let m = 0; for (const s of ["l", "r"]) { const th = kosc(`thigh_${s}`), ca = kosc(`calf_${s}`), fo = kosc(`foot_${s}`); if (!th || !ca || !fo) continue; const A = wektor(th), B = wektor(ca), C = wektor(fo); m = Math.max(m, B.clone().sub(A).angleTo(C.clone().sub(B))); } return m; };
  const pozy: [string, number][] = [];
  for (const [klip, ile] of [["sprint", 3], ["strzal", 1]] as [string, number][]) { if (!rig.akcje[klip]) { ok(false, "G-getry3d", `${tag}: brak klipu ${klip}`); continue; }
    let bt = 0, bz = -1; for (let i = 0; i < 48; i++) { ustaw(klip, i / 48); const z = zgiecie(); if (z > bz) { bz = z; bt = i / 48; } }
    for (const dt of ile === 3 ? [-1 / 24, 0, 1 / 24] : [0]) pozy.push([klip, (bt + dt + 1) % 1]); }
  const SP = skora.geometry.getAttribute("position"), SI = skora.geometry.getAttribute("skinIndex"), SW = skora.geometry.getAttribute("skinWeight");
  const noga = new Map<number, string>(); skora.skeleton.bones.forEach((b, j) => { const m = /^(thigh|calf)_([lr])$/.exec(b.name); if (m) noga.set(j, m[2]); });
  const I = ubior.geometry.getIndex()!.array; let zle = 0, maks = 0, gdzie = "", fald = 0;
  for (const [klip, t] of pozy) {
    ustaw(klip, t); const V = wPozie(ubior), o = new THREE.Vector3(), d = new THREE.Vector3(), v = new THREE.Vector3();
    const osie: Record<string, THREE.Vector3[]> = {}; for (const s of ["l", "r"]) { const th = kosc(`thigh_${s}`), ca = kosc(`calf_${s}`), fo = kosc(`foot_${s}`); if (th && ca && fo) osie[s] = [wektor(th), wektor(ca), wektor(fo)]; }
    let zleP = 0;
    for (let i = 0; i < SP.count; i++) {
      const y0 = SP.getY(i); if (y0 < pas[0] || y0 > pas[1]) continue;
      if (Math.abs(SP.getX(i)) > 0.2) continue;
      const tyl = SP.getZ(i) < -0.03; // dół podkolanowy (tył kolana): skóra w zgięciu się fałduje — liczony osobno, nie przebicie widoczne z zewnątrz
      const ws: Record<string, number> = { l: 0, r: 0 }; for (let c = 0; c < 4; c++) { const s = noga.get(SI.getComponent(i, c)), w = SW.getComponent(i, c); if (s && w > 0) ws[s] += w; }
      const st = ws.l >= ws.r ? "l" : "r", wn = ws[st]; if (wn < 0.5 || !osie[st]) continue;
      skora.getVertexPosition(i, v); v.applyMatrix4(skora.matrixWorld);
      const [A, B, C] = osie[st]; const naOdc = (P: THREE.Vector3, Q: THREE.Vector3) => { const u = Q.clone().sub(P), tt = Math.max(0, Math.min(1, v.clone().sub(P).dot(u) / u.lengthSq())); return P.clone().addScaledVector(u, tt); };
      const c1 = naOdc(A, B), c2 = naOdc(B, C); o.copy(c1.distanceTo(v) < c2.distanceTo(v) ? c1 : c2); d.copy(v).sub(o); const ts = d.length(); if (ts < 0.035) continue; d.normalize(); // < 3,5 cm od osi kości: promień z osi niewiarygodny (biodro, zgięcie)
      // ubiór może mieć dwie warstwy (wnętrze getra) — liczy się zewnętrzna: przebicie, gdy żadne trafienie nie leży na zewnątrz skóry
      // (do 3 cm dalej; dalej — druga noga), a jakieś leży pod skórą
      const hits = promien(o, d, V, I, ts + 0.03); if (!hits.length || hits.some((h) => h >= ts - 0.0005)) continue;
      const th = Math.max(...hits);
      if (ts - th > 0.0005 && tyl) { fald++; continue; }
      if (ts - th > 0.0005) { zleP++; if (ts - th > maks) { maks = ts - th; gdzie = `${klip}@${t.toFixed(2)} y ${y0.toFixed(3)} x ${SP.getX(i).toFixed(3)} z ${SP.getZ(i).toFixed(3)} ts ${ts.toFixed(3)} th ${th.toFixed(3)} o ${o.toArray().map((x) => x.toFixed(2))} v ${v.toArray().map((x) => x.toFixed(2))} V0 ${[V[0], V[1], V[2]].map((x) => x.toFixed(2))}`; } }
    }
    zle += zleP;
  }
  ok(zle === 0, "G-getry3d", `${tag}: w ruchu (przód i boki kolana) ${zle} wierzchołków skóry poza ${ubior.name || ubior.userData.czesc} (najgłębiej ${(maks * 1000).toFixed(1)} mm, ${gdzie})`);
  ustaw("stoi", 0); return { pozy: pozy.length, zle, maks, zgiecie: fald };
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
