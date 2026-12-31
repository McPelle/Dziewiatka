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
  const { getrNaSkorze4k, pasGetraNaSkorze, getrZeSkory4k, goraGetra4k } = await import("../../src/ui/three/wyglad3d2110");
  const { ODSTEP_GETRA, GORA_SIATKI } = await import("../../src/ui/three/getrZeSkory");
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
        const UBk = UB as unknown as { uGetUkryj?: { value: number } } | undefined;
        if (UB) ok(!pasW ? UB.uGetOd.value > 5 : Math.abs(UB.uGetDo.value - pasW.do) < 1e-6 && Math.abs(UB.uGetOd.value - pasW.od) < 1e-6 && (UBk?.uGetUkryj?.value ?? 0) === (pasW.ukryj ? 1 : 0), "G-getry3d", `${tag}: skóra pod getrem ${UB.uGetOd.value.toFixed(3)}–${UB.uGetDo.value.toFixed(3)} (ukryta ${UBk?.uGetUkryj?.value}) przy wariancie ${g.wariant} (oczekiwane ${pasW ? `${pasW.od}–${pasW.do.toFixed(3)} ukryta ${pasW.ukryj}` : "brak"})`);
        const prog = (post.rig as unknown as { styl?: { getry?: number } }).styl?.getry ?? 9, uProg = (getr?.material as THREE.Material | undefined)?.userData?.uProg?.value as number | undefined;
        ok(g.wariant === "zrolowane" ? prog < 1 : prog > 1, "G-getry3d", `${tag}: próg getra ${prog} przy wariancie ${g.wariant} (krawędź ${g.gora.toFixed(3)})`);
        const zs = getrZeSkory4k(post.rig as never), progW = zs ? goraGetra4k(g.wariant, g.gora) : prog; // G135 cz. 5: getr z powierzchni nogi — próg = widoczna góra
        if (uProg !== undefined) ok(Math.abs(uProg - progW) < 1e-6, "G-getry3d", `${tag}: próg w shaderze getra ${uProg} ≠ ${progW}`);
        const rk = n.getrNadKolano2110?.[0];
        if (nad && rk && skora) {
          przebic += przebicia(rk, skora, g.gora, ok, tag);
        }
        // w ruchu (2.1.26, G47 cz. 2): zgięte kolano — 3 klatki biegu (sprint, faza największego zgięcia) i strzał; raz na postać i wariant
        // G135 cz. 5: getr z powierzchni nogi — skóra pod nim ukryta (sprawdzane wyżej), przebicia skóry pod getrem niewidoczne
        if (!zs && skora && (nad ? rk : getr) && krok === kolej.indexOf(chip) && kolej[0] === chip && (nad || g.wariant === "doKolana")) {
          const w = wRuchu(post.rig!, skora, (nad ? rk : getr) as THREE.SkinnedMesh, nad ? [0.505, g.gora - 0.02] : [0.42, 0.5], ok, `${br ? "bramkarz" : "zawodnik"} nawyk ${nawyk}, ${g.wariant}`); ruch += w.pozy; przebicRuch += w.zle; maksRuch = Math.max(maksRuch, w.maks); tylKolana += w.zgiecie;
        }
      }
    }
  }
  // 2.1.27 (G135 cz. 5, wymóg gracza): getr 4K to JEDEN kawałek materiału od kostki do brzegu, wszędzie tej samej grubości.
  // (1) siatka bez krawędzi brzegowych między dołem (+2 cm) a górą siatki (skóra LOD 0 kończy się pod spodenkami na 0,62 m) —
  //     żadnego mankietu, stopnia ani drugiej warstwy;
  // (2) grubość (odległość wierzchołka getra od skóry pod nim, ta sama noga, ta sama wysokość) w 5 punktach — łydka 0,30, pod kolanem
  // 0,46, rzepka 0,53, nad kolanem 0,59, brzeg nad kolano — w spoczynku i w pozach (sprint, strzał, wślizg, klęk): różnica ≤ 1 mm;
  // (3) skóra kolana zagęszczona tylko na LOD 0, dalekie LOD-y bez zmian; (4) widoczna góra = próg shadera getra (do kolana pod rzepką).
  {
    let zMorfami = 0; const odejscia = { spoczynek: [] as number[], pozy: [] as number[] }; let maksRozn = 0, gdzieR = "", krawedzi = 0, skora0 = 0, lody = "", ksztaltLod = "", trojLod = "", kolanoLod = 0, pomiary = 0; const prz: string[] = [];
    for (const br of [false, true]) {
      const d = Object.values(await dnaNawykow(br))[0], id = `g135e-${br ? "br" : "pole"}`;
      const P = { baza: "#1c1c1c", dodatek: "#d8b600", wzor: "jednolity", spodenki: "#1c1c1c", getry: "#1c1c1c", bramkarz: br, kolnierz: "okragly" } as never as Parameters<typeof U.ubiorPodgladu>[1];
      const ub = U.ubiorPodgladu({ pogoda: "lato", zawodnik: { id, dna: d, wiek: 27, poz: br ? "BR" : "POM" } as never, rekaw: "termo", getry: "nadKolano" }, P);
      const { nazwisko: _n, ...warstwy } = U.opcjeModeluUbioru(ub);
      const post = Z.stworzPostac({ osoba: id, rola: br ? "bramkarz" : "zawodnik", koszulka: "#1c1c1c", dodatek: "#d8b600", wzor: "jednolity", spodenki: "#1c1c1c", getry: "#1c1c1c", nr: 1, seed: 7, model: true, dna: d, wiek: 27, ...warstwy } as never);
      if (!post.rig) continue; U.warstwyPoUtworzeniu(post.rig, ub); post.g.updateMatrixWorld(true);
      let sk: THREE.SkinnedMesh | undefined, gr: THREE.SkinnedMesh | undefined; lody = ""; ksztaltLod = ""; trojLod = "";
      post.g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; if (m.userData.czesc === "Skora" && !sk) sk = m; if (m.userData.czesc === "Getry") gr = m; if (m.userData.czesc === "SkoraLod") { const G = m.geometry, Y = G.getAttribute("position"), n0 = (G.userData.wierzModelu as number | undefined) ?? Y.count; for (let i = n0; i < Y.count; i++) if (Y.getY(i) < 0.6195) kolanoLod++; lody += n0 + " "; const X = new Set<string>(); for (let i = 0; i < n0; i++) X.add(`${Math.round(Y.getX(i) * 1e5)},${Math.round(Y.getY(i) * 1e5)},${Math.round(Y.getZ(i) * 1e5)}`); ksztaltLod += X.size + " "; trojLod += (((m.userData.indeksPelny as THREE.BufferAttribute | undefined) ?? G.getIndex()!).count / 3) + " "; } /* wierzchołki modelu; pas uda pod nogawką (udoPodNogawka) leży w całości nad kolanem */ });
      if (!sk || !gr || !getrZeSkory4k(post.rig as never)) { ok(false, "G-jeden", `${id}: getr nie jest siatką z powierzchni nogi`); continue; }
      skora0 = sk.geometry.getAttribute("position").count;
      const G = (gr.geometry.userData.zageszczona as THREE.BufferGeometry | undefined) ?? gr.geometry, GP = G.getAttribute("position"), GI = G.getIndex()!;
      let yMin = 9, yMax = -9; for (let i = 0; i < GP.count; i++) { yMin = Math.min(yMin, GP.getY(i)); yMax = Math.max(yMax, GP.getY(i)); } // góra siatki = koniec skóry LOD 0 pod spodenkami (0,62 m)
      { const kl = (i: number) => `${Math.round(GP.getX(i) * 1e5)},${Math.round(GP.getY(i) * 1e5)},${Math.round(GP.getZ(i) * 1e5)}`, kraw = new Map<string, number>();
        for (let t = 0; t < GI.count; t += 3) for (let k = 0; k < 3; k++) { const a = kl(GI.getX(t + k)), b = kl(GI.getX(t + ((k + 1) % 3))); const q = a < b ? a + "|" + b : b + "|" + a; kraw.set(q, (kraw.get(q) ?? 0) + 1); }
        for (const [q, n] of kraw) if (n === 1) { const ys = q.split("|").map((v) => +v.split(",")[1] / 1e5); if (Math.min(...ys) > yMin + 0.02 && Math.max(...ys) < Math.min(yMax, GORA_SIATKI) - 0.005) krawedzi++; } }
      const uP = ((gr.material as THREE.Material).userData?.uProg as { value: number } | undefined)?.value ?? 0;
      ok(Math.abs(uP - goraGetra4k("nadKolano", ub.nogi!.getry.gora)) < 1e-6, "G-jeden", `${id}: widoczna góra getra (próg shadera) ${uP.toFixed(3)} ≠ ${ub.nogi!.getry.gora.toFixed(3)}`);
      // grubość: getr (siatka z powierzchni nogi, bez zagęszczenia) a skóra — po pozie, na 5 wysokościach spoczynkowych
      const zrodlo = gr.geometry.userData.zageszczona as THREE.BufferGeometry | undefined ?? gr.geometry;
      const tmp = new THREE.SkinnedMesh(zrodlo, gr.material as THREE.Material); tmp.bind(gr.skeleton, gr.bindMatrix); tmp.morphTargetInfluences = (gr.userData.wplywyBudowy as number[] | undefined) ?? gr.morphTargetInfluences; gr.parent!.add(tmp);
      const H = [0.3, 0.46, 0.53, 0.59, ub.nogi!.getry.gora - 0.01];
      const rig = post.rig as unknown as { mixer: THREE.AnimationMixer; akcje: Record<string, THREE.AnimationAction>; korzen: THREE.Object3D };
      for (const klip of ["", "sprint", "strzal", "wslizg", "radoscKolana"]) {
        for (const a2 of Object.values(rig.akcje)) a2.setEffectiveWeight(0);
        if (klip) { const a = rig.akcje[klip]; if (!a) continue; a.enabled = true; a.play(); a.setEffectiveWeight(1); a.time = 0.5 * a.getClip().duration; }
        rig.mixer.update(0); rig.korzen.updateMatrixWorld(true); gr.skeleton.update();
        const SP = sk.geometry.getAttribute("position"), TP = zrodlo.getAttribute("position"), v = new THREE.Vector3(), w = new THREE.Vector3();
        // 2.2.0: RYSOWANY (zagęszczony) getr idzie za budową osoby — różnica od siatki źródłowej po morfach i pozie. Pomiar niżej bierze
        // siatkę źródłową, więc nie widział, że zagęszczona gubiła morfy (getr odstawał od umięśnionej nogi 7–13 mm)
        { const kot = gr.geometry.userData.kotwice as { i: Uint32Array; b: Float32Array } | undefined, GB = gr.geometry.getAttribute("position"), s0 = new THREE.Vector3(), s1 = new THREE.Vector3(), t0 = new THREE.Vector3();
          if (kot) { if ((tmp.morphTargetInfluences ?? []).some((x) => Math.abs(x) > 0.1) && !klip) zMorfami++;
            for (let i = 0; i < GB.count; i += 7) { s0.set(0, 0, 0); s1.set(0, 0, 0); for (let r = 0; r < 3; r++) { const q = kot.i[i * 3 + r], bb = kot.b[i * 3 + r]; s0.addScaledVector(t0.fromBufferAttribute(TP, q), bb); s1.addScaledVector(tmp.getVertexPosition(q, w), bb); }
              gr.getVertexPosition(i, v); odejscia[klip ? "pozy" : "spoczynek"].push(Math.abs(v.distanceTo(s1) - t0.fromBufferAttribute(GB, i).distanceTo(s0))); } } }
        for (const h of H) { const grub: number[] = [];
          for (let i = 0; i < TP.count; i += 2) { if (TP.getX(i) <= 0 || Math.abs(TP.getY(i) - h) > 0.004) continue; tmp.getVertexPosition(i, v);
            let best = 9; for (let j = 0; j < SP.count; j++) { if (SP.getX(j) <= 0 || Math.abs(SP.getY(j) - h) > 0.02) continue; sk.getVertexPosition(j, w); best = Math.min(best, w.distanceTo(v)); } if (best < 1) grub.push(best); }
          if (grub.length < 4) continue; grub.sort((x, y) => x - y); const med = grub[Math.floor(grub.length / 2)], rozn = Math.abs(med - ODSTEP_GETRA); pomiary++;
          if (!klip) prz.push(`${h.toFixed(2)}: ${(med * 1000).toFixed(1)} mm`);
          if (rozn > maksRozn) { maksRozn = rozn; gdzieR = `${id} ${klip || "spoczynek"} y ${h.toFixed(2)} — ${(med * 1000).toFixed(1)} mm`; } }
      }
      gr.parent!.remove(tmp);
    }
    ok(krawedzi === 0, "G-jeden", `getr jednym kawałkiem: ${krawedzi} krawędzi brzegowych wewnątrz pasa (mankiet, stopień, druga warstwa) — oczekiwane 0`);
    ok(pomiary >= 30 && maksRozn <= 0.001, "G-jeden", `grubość getra w 5 punktach (łydka, pod kolanem, rzepka, nad kolanem, brzeg) × 5 póz × zawodnik/bramkarz: ${pomiary} pomiarów, największa różnica od ${ODSTEP_GETRA * 1000} mm: ${(maksRozn * 1000).toFixed(2)} mm (${gdzieR}) — próg 1 mm`);
    // spoczynek ≤ 0,5 mm; w pozach 99% wierzchołków ≤ 2 mm (reszta: fałd z tyłu zgiętego kolana — mieszanie wag kości, nie budowa)
    const mxS = Math.max(9e-9, ...odejscia.spoczynek), p99 = odejscia.pozy.sort((x, y) => x - y)[Math.floor(odejscia.pozy.length * 0.99)] ?? 9;
    ok(zMorfami === 2 && odejscia.spoczynek.length > 1000 && mxS <= 0.0005 && p99 <= 0.002, "G-jeden", `rysowany getr zgodny z budową osoby (2.2.0): odejście od siatki z morfami w spoczynku ${(mxS * 1000).toFixed(2)} mm (próg 0,5), w pozach p99 ${(p99 * 1000).toFixed(2)} mm (próg 2), osób z morfami ${zMorfami}/2`);
    // 2.2.0: szwy mapy skóry na dalszych planach mają podwójne punkty (uvDalszychPlanow: bez czerwonej kreski na przedramieniu) — kształt i trójkąty te same, więc limit pilnuje kształtu i trójkątów, a punktów razem ze szwami osobno
    const LK = ksztaltLod.trim().split(" ").map(Number), LT = trojLod.trim().split(" ").map(Number), LP = lody.trim().split(" ").map(Number);
    ok(skora0 > 6052 && LP.length === 2 && LK[0] <= 1490 && LK[1] <= 751 && LT[0] <= 5544 && LT[1] <= 2762 && LP[0] <= 1750 && LP[1] <= 900 && kolanoLod === 0, "G-jeden", `skóra kolana zagęszczona tylko na LOD 0: LOD 0 ${skora0} wierzch. (model 6052), LOD dalekie: kształt ${LK.join(" ")} (limit 1490 751), trójkąty ${LT.join(" ")} (limit 5544 2762), punkty ze szwami ${LP.join(" ")} (limit 1750 900), dodanych przy kolanie ${kolanoLod}`);
    log(`  G. getr jednym kawałkiem (G135 cz. 5): krawędzi wewnątrz ${krawedzi}; grubość w spoczynku ${prz.slice(0, 5).join(", ")}; maks. różnica w pozach ${(maksRozn * 1000).toFixed(2)} mm (${gdzieR}); rysowany getr od siatki z morfami: spoczynek ≤ ${(mxS * 1000).toFixed(2)} mm, pozy p99 ${(p99 * 1000).toFixed(2)} mm; skóra LOD 0 ${skora0} wierzch.`);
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
