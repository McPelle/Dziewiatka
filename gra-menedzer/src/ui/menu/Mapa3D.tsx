// Mapa województwa (i Polski) w 3D — makieta terenu z prawdziwych danych mapy gry (granice PRG, relief SRTM/EU-DEM,
// rzeki, jeziora, autostrady — te same zasoby co mapa 2D), wybrane województwo wyniesione jak plansza, sąsiednie niżej.
// Kluby jako szpilki w kolorze ligi (wysokość wg szczebla: Ekstraklasa najwyżej), Twój klub i rywale z Twojej ligi
// z herbami nad szpilkami; Twój klub z pulsującym pierścieniem w barwach. Przeciągnij palcem — obrót i nachylenie,
// szczypnij / kółko — przybliżenie, dotknij szpilki — karta klubu (tę samą obsługuje mapa 2D).
// Wydajność: jeden renderer, szpilki jako JEDNA siatka instancji (setki klubów = 1 wywołanie rysowania), tekstura terenu
// rysowana raz na płótnie (Path2D ze ścieżek SVG mapy), herby tylko dla Twojej ligi (≤ 24 tekstur), pauza poza ekranem,
// pełne sprzątanie i obsługa utraty kontekstu (wtedy wraca mapa 2D).
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import * as THREE from "three";
import { uriHerbu } from "../Herb";
import { lekkaGrafika } from "../leniwe/grafika";
import { KOLOR_KAT, RANGA_KAT, type PunktKlubu } from "../mapaKlubow";
import { CZCIONKA, K } from "../styl";
import { zwolnijWidok } from "../three/sprzatanie";
import { AUTOSTRADY, RZEKI, WODY_D, WOJ_GEO } from "../zasoby/mapaPolski";
import { RELIEF } from "../zasoby/mapaRelief";

type Props = {
  woj: string;
  punkty: PunktKlubu[];
  mojId: string;
  rywale: Set<string>;
  wyb: string | null;
  onWybierz: (id: string | null) => void;
  wysokosc: number;
  barwa: string;
  akcent: string;
  /** utrata WebGL / brak — rodzic wraca do mapy 2D */
  onBlad?: () => void;
};

/** Ścieżka SVG mapy (M/m/L/l/H/h/V/v/Z/z, współrzędne w km) → kontury (tablice punktów). */
export function konturySciezki(d: string): [number, number][][] {
  const out: [number, number][][] = []; let akt: [number, number][] = [];
  let x = 0, y = 0, sx = 0, sy = 0;
  const tok = d.match(/[MmLlHhVvZz]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [];
  let cmd = "M", i = 0;
  const num = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    if (/[A-Za-z]/.test(tok[i])) { cmd = tok[i++]; if (cmd === "Z" || cmd === "z") { if (akt.length > 2) out.push(akt); akt = []; x = sx; y = sy; continue; } }
    switch (cmd) {
      case "M": x = num(); y = num(); if (akt.length > 2) out.push(akt); akt = [[x, y]]; sx = x; sy = y; cmd = "L"; break;
      case "m": x += num(); y += num(); if (akt.length > 2) out.push(akt); akt = [[x, y]]; sx = x; sy = y; cmd = "l"; break;
      case "L": x = num(); y = num(); akt.push([x, y]); break;
      case "l": x += num(); y += num(); akt.push([x, y]); break;
      case "H": x = num(); akt.push([x, y]); break;
      case "h": x += num(); akt.push([x, y]); break;
      case "V": y = num(); akt.push([x, y]); break;
      case "v": y += num(); akt.push([x, y]); break;
      default: i++;
    }
  }
  if (akt.length > 2) out.push(akt);
  return out;
}

/** Tekstura terenu: kolor bazowy + relief + wody, rzeki i autostrady (raz, na płótnie). */
function teksturaTerenu(baza: string, rozm: number): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = rozm; c.height = Math.round(rozm * RELIEF.h / RELIEF.w);
  const g = c.getContext("2d")!;
  g.fillStyle = baza; g.fillRect(0, 0, c.width, c.height);
  const sk = c.width / RELIEF.w;
  const naKm = () => g.setTransform(sk, 0, 0, sk, -RELIEF.x * sk, -RELIEF.y * sk);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const rysujWektory = () => {
    naKm();
    try {
      g.fillStyle = "#2a6fb0"; g.fill(new Path2D(WODY_D));
      g.lineCap = "round"; g.lineJoin = "round";
      for (const r of RZEKI) { g.strokeStyle = "#3f86cf"; g.lineWidth = (r.r === 1 ? 2.4 : r.r === 2 ? 1.6 : 1.0) / sk * 1.6; g.stroke(new Path2D(r.d)); }
      for (const a of AUTOSTRADY) { g.strokeStyle = "#f2a33a"; g.lineWidth = 2 / sk * 1.4; g.stroke(new Path2D(a.d)); }
    } catch { /* Path2D niedostępne — sam relief */ }
    g.setTransform(1, 0, 0, 1, 0, 0); tex.needsUpdate = true;
  };
  const im = new Image();
  im.onload = () => { g.globalCompositeOperation = "hard-light"; g.globalAlpha = 0.9; g.drawImage(im, 0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; rysujWektory(); };
  im.onerror = rysujWektory;
  im.src = RELIEF.uri;
  return tex;
}

export function Mapa3D({ woj, punkty, mojId, rywale, wyb, onWybierz, wysokosc, barwa, akcent, onBlad }: Props) {
  const host = useRef<any>(null);
  const [blad, setBlad] = useState(false);
  const wybRef = useRef(wyb); wybRef.current = wyb;
  const onWybRef = useRef(onWybierz); onWybRef.current = onWybierz;
  useEffect(() => {
    const el = host.current as HTMLElement | null;
    if (!el || typeof document === "undefined") return;
    const lekka = lekkaGrafika();
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: !lekka, powerPreference: "low-power" }); } catch { setBlad(true); onBlad?.(); return; }
    const W = () => el.clientWidth || 360, H = () => el.clientHeight || wysokosc;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lekka ? 1.25 : 1.75)); renderer.setSize(W(), H());
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    Object.assign(renderer.domElement.style, { width: "100%", height: "100%", display: "block", touchAction: "none" });
    el.appendChild(renderer.domElement);
    let zyje = true;
    renderer.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); zyje = false; setBlad(true); onBlad?.(); });

    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x071226); sc.fog = new THREE.Fog(0x071226, 900, 2200);
    sc.add(new THREE.HemisphereLight(0xdde8ff, 0x1a2230, 1.0));
    const slonce = new THREE.DirectionalLight(0xfff1d6, 1.3); slonce.position.set(-300, 500, -200); sc.add(slonce);

    // ——— teren: wybrane województwo wyniesione, reszta Polski niżej ———
    const polska = woj === "polska" || !WOJ_GEO[woj];
    const b = polska ? Object.values(WOJ_GEO).reduce((a, w) => [Math.min(a[0], w.b[0]), Math.min(a[1], w.b[1]), Math.max(a[2], w.b[2]), Math.max(a[3], w.b[3])], [1e9, 1e9, -1e9, -1e9] as [number, number, number, number]) : WOJ_GEO[woj].b;
    const cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, rozp = Math.max(b[2] - b[0], b[3] - b[1]);
    const texJasna = teksturaTerenu("#3e6b45", lekka ? 1024 : 2048), texCiemna = teksturaTerenu("#26384a", 1024);
    const uv: THREE.UVGenerator = {
      generateTopUV: (_g, v, a, bb, c) => [a, bb, c].map((k) => new THREE.Vector2((v[k * 3] - RELIEF.x) / RELIEF.w, 1 - (-v[k * 3 + 1] - RELIEF.y) / RELIEF.h)),
      generateSideWallUV: () => [new THREE.Vector2(0, 0), new THREE.Vector2(1, 0), new THREE.Vector2(1, 1), new THREE.Vector2(0, 1)],
    };
    const bokMoj = new THREE.MeshLambertMaterial({ color: new THREE.Color(barwa).multiplyScalar(0.8) });
    const bokInny = new THREE.MeshLambertMaterial({ color: 0x18222f });
    const gruntMoj = new THREE.MeshLambertMaterial({ map: texJasna }), gruntInny = new THREE.MeshLambertMaterial({ map: texCiemna });
    const H_MOJ = polska ? 3 : 9, H_INNY = 2;
    for (const [n, w] of Object.entries(WOJ_GEO)) {
      const moje = !polska && n === woj;
      const ksztalty = konturySciezki(w.d).map((k) => new THREE.Shape(k.map(([x, y]) => new THREE.Vector2(x, -y))));
      const geo = new THREE.ExtrudeGeometry(ksztalty, { depth: moje ? H_MOJ : H_INNY, bevelEnabled: false, UVGenerator: uv });
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, [moje || polska ? gruntMoj : gruntInny, moje ? bokMoj : bokInny]); sc.add(m);
    }

    // ——— szpilki klubów: jedna siatka instancji ———
    const wysSzp = (p: PunktKlubu) => 4 + (9 - Math.min(9, RANGA_KAT[p.kat])) * (polska ? 2.6 : 1.6);
    const podstawa = H_MOJ;
    const skala = rozp / 300;
    const szpG = new THREE.CylinderGeometry(0.9 * skala, 0.35 * skala, 1, 8); szpG.translate(0, 0.5, 0);
    const glowaG = new THREE.SphereGeometry(1.7 * skala, 10, 8);
    const pk = punkty.slice(0, 1500);
    const szp = new THREE.InstancedMesh(szpG, new THREE.MeshLambertMaterial({ color: 0xffffff }), pk.length);
    const glowy = new THREE.InstancedMesh(glowaG, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x111111 }), pk.length);
    const mx = new THREE.Matrix4(), kol = new THREE.Color();
    pk.forEach((p, i) => {
      const h = wysSzp(p) * skala * (p.id === mojId ? 1.8 : rywale.has(p.id) ? 1.3 : 1);
      mx.makeScale(1, h, 1).setPosition(p.x, podstawa, p.y); szp.setMatrixAt(i, mx);
      mx.makeTranslation(p.x, podstawa + h, p.y); glowy.setMatrixAt(i, mx);
      kol.set(p.id === mojId ? barwa : KOLOR_KAT[p.kat]); szp.setColorAt(i, kol); glowy.setColorAt(i, kol);
    });
    sc.add(szp, glowy);

    // ——— herby: Twój klub i Twoja liga (ograniczona liczba tekstur) ———
    const herby: { s: THREE.Sprite; id: string; y: number }[] = [];
    const ladowarka = new THREE.TextureLoader();
    const zHerbem = pk.filter((p) => p.id === mojId || rywale.has(p.id)).slice(0, 24);
    for (const p of zHerbem) {
      const uri = uriHerbu(p.k); if (!uri) continue;
      const mat = new THREE.SpriteMaterial({ transparent: true, depthWrite: false });
      const s = new THREE.Sprite(mat); const h = wysSzp(p) * skala * (p.id === mojId ? 1.8 : 1.3);
      const r = (p.id === mojId ? 9 : 6) * skala; s.scale.set(r, r, r); s.position.set(p.x, podstawa + h + r * 0.75, p.y); s.visible = false; sc.add(s);
      herby.push({ s, id: p.id, y: s.position.y });
      ladowarka.load(uri, (t) => { if (!zyje) { t.dispose(); return; } t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.needsUpdate = true; s.visible = true; });
    }
    // pierścień Twojego klubu
    const ja = pk.find((p) => p.id === mojId);
    const pierscien = new THREE.Mesh(new THREE.RingGeometry(3 * skala, 4.2 * skala, 32), new THREE.MeshBasicMaterial({ color: barwa, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    pierscien.rotation.x = -Math.PI / 2; pierscien.visible = !!ja; if (ja) pierscien.position.set(ja.x, podstawa + 0.3, ja.y); sc.add(pierscien);
    // znacznik wybranego klubu
    const zazn = new THREE.Mesh(new THREE.RingGeometry(2.2 * skala, 3 * skala, 24), new THREE.MeshBasicMaterial({ color: akcent, side: THREE.DoubleSide })); zazn.rotation.x = -Math.PI / 2; zazn.visible = false; sc.add(zazn);

    // ——— kamera orbitalna ———
    const cam = new THREE.PerspectiveCamera(40, W() / H(), 1, 5000);
    const st = { az: 0, el: 0.95, dist: rozp * 1.35 };
    const cel = new THREE.Vector3(cx, 0, cz);
    const ustawKamere = () => { const r = st.dist; cam.position.set(cel.x + Math.sin(st.az) * Math.cos(st.el) * r, Math.sin(st.el) * r, cel.z + Math.cos(st.az) * Math.cos(st.el) * r); cam.lookAt(cel); };
    ustawKamere();
    // ——— sterowanie: przeciąganie, szczypanie, kółko, dotknięcie ———
    const wsk = new Map<number, { x: number; y: number }>();
    let start: { x: number; y: number; t: number } | null = null, odl0 = 0, dist0 = st.dist, przesun = 0;
    const cv = renderer.domElement;
    const dol = (e: PointerEvent) => { cv.setPointerCapture?.(e.pointerId); wsk.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (wsk.size === 1) { start = { x: e.clientX, y: e.clientY, t: performance.now() }; przesun = 0; } if (wsk.size === 2) { const [a, c] = [...wsk.values()]; odl0 = Math.hypot(a.x - c.x, a.y - c.y); dist0 = st.dist; } };
    const ruch = (e: PointerEvent) => {
      const p = wsk.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; przesun += Math.abs(dx) + Math.abs(dy);
      if (wsk.size === 1) { st.az -= dx * 0.008; st.el = Math.max(0.35, Math.min(1.45, st.el + dy * 0.006)); }
      else if (wsk.size === 2) { const [a, c] = [...wsk.values()]; const o = Math.hypot(a.x - c.x, a.y - c.y); if (odl0 > 0) st.dist = Math.max(rozp * 0.25, Math.min(rozp * 2.2, dist0 * odl0 / Math.max(1, o))); }
      ustawKamere();
    };
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const gora = (e: PointerEvent) => {
      wsk.delete(e.pointerId);
      if (start && przesun < 8 && performance.now() - start.t < 500 && wsk.size === 0) {
        const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, cam);
        const hit = ray.intersectObjects([glowy, szp], false)[0];
        const id = hit?.instanceId != null ? pk[hit.instanceId]?.id : null;
        const hs = !id ? ray.intersectObjects(herby.map((h) => h.s), false)[0] : undefined;
        const idH = hs ? herby.find((h) => h.s === hs.object)?.id : undefined;
        onWybRef.current(id ?? idH ?? null);
      }
      if (wsk.size === 0) start = null;
    };
    const kolko = (e: WheelEvent) => { e.preventDefault(); st.dist = Math.max(rozp * 0.25, Math.min(rozp * 2.2, st.dist * (e.deltaY > 0 ? 1.12 : 0.89))); ustawKamere(); };
    cv.addEventListener("pointerdown", dol); cv.addEventListener("pointermove", ruch); cv.addEventListener("pointerup", gora); cv.addEventListener("pointercancel", gora);
    cv.addEventListener("wheel", kolko, { passive: false });

    // ——— pętla: ~30 kl./s, pauza poza ekranem i w tle ———
    let widac = true, ukryte = document.visibilityState === "hidden";
    const obs = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((w) => { widac = w[0]?.isIntersecting ?? true; }) : null; obs?.observe(el);
    const vis = () => { ukryte = document.visibilityState === "hidden"; }; document.addEventListener("visibilitychange", vis);
    let raf = 0, ost = 0, t = 0, wjazd = 0;
    const petla = (n: number) => {
      raf = requestAnimationFrame(petla);
      if (!zyje || !widac || ukryte || n - ost < 33) return;
      const dt = ost ? Math.min(0.05, (n - ost) / 1000) : 0.033; ost = n; t += dt;
      if (wjazd < 1) { wjazd = Math.min(1, wjazd + dt * 0.6); const e = 1 - Math.pow(1 - wjazd, 3); st.el = 1.45 - (1.45 - 0.95) * e; if (!wsk.size) st.az = (1 - e) * -0.6; ustawKamere(); }
      const s = 1 + (Math.sin(t * 3) + 1) * 0.35; pierscien.scale.set(s, s, s); (pierscien.material as THREE.MeshBasicMaterial).opacity = 0.9 - (s - 1) * 0.9;
      for (const h of herby) h.s.position.y = h.y + Math.sin(t * 2 + h.s.position.x) * 0.25 * skala;
      const w = wybRef.current ? pk.find((p) => p.id === wybRef.current) : undefined;
      zazn.visible = !!w; if (w) { zazn.position.set(w.x, podstawa + 0.25, w.y); zazn.rotation.z += dt; }
      renderer.render(sc, cam);
    };
    raf = requestAnimationFrame(petla);
    const resize = () => { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); };
    window.addEventListener("resize", resize); const tr = setTimeout(resize, 60);
    return () => {
      zyje = false; cancelAnimationFrame(raf); clearTimeout(tr); obs?.disconnect();
      window.removeEventListener("resize", resize); document.removeEventListener("visibilitychange", vis);
      cv.removeEventListener("pointerdown", dol); cv.removeEventListener("pointermove", ruch); cv.removeEventListener("pointerup", gora); cv.removeEventListener("pointercancel", gora); cv.removeEventListener("wheel", kolko);
      zwolnijWidok(renderer, sc);
    };
  }, [woj, punkty, mojId, barwa]);
  if (blad) return <View style={{ height: wysokosc, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: "#081426" }}><Text style={{ color: K.szary, fontFamily: CZCIONKA, fontSize: 12 }}>Mapa 3D niedostępna na tym urządzeniu — użyj mapy 2D.</Text></View>;
  return (
    <View style={{ height: wysokosc, borderRadius: 14, overflow: "hidden", backgroundColor: "#071226", borderWidth: 1, borderColor: "rgba(255,255,255,0.16)" }}>
      <View ref={host} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 } as any} />
      <View pointerEvents="none" style={{ position: "absolute", left: 10, top: 10, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: "rgba(8,15,28,0.72)" }}>
        <Text style={{ color: "#eef4fb", fontSize: 10.5, fontWeight: "700", fontFamily: CZCIONKA }}>Przeciągnij — obrót · szczypnij — zbliżenie · dotknij szpilki</Text>
      </View>
    </View>
  );
}
