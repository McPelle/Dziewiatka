// Mapa województwa (i Polski) w 3D — makieta terenu z prawdziwych danych: rzeźba terenu (SRTM / EU-DEM — Tatry, Sudety,
// Bieszczady, wyżyny, pojezierza), zdjęcie satelitarne Sentinel-2 (lasy, pola, łąki, miasta, wybrzeże, Hel, zalewy),
// rzeki wg rangi, jeziora, autostrady, granice województw i podokręgów, Bałtyk z falującą wodą, zabudowa miast w skali.
// Pora dnia i pogoda jak w biurze trenera (zegar urządzenia + słońce w mieście klubu): słońce lub księżyc, światła
// i łuny miast nocą, śnieg zimą (zależny od wysokości) i padający śnieg, cienie gór i budynków.
// Wybrane województwo wyniesione jak plansza (ściany w barwach klubu), sąsiednie niżej; tryb „Polska” — cały kraj w reliefie.
// Kluby: szpilki w kolorze ligi (jedna siatka instancji), przy zbliżeniu małe stadiony (LOD) i herby wszystkich lig
// najbliżej środka widoku; Twój klub z pulsującym pierścieniem, rywale z Twojej ligi z herbami i obwódką, linie derbów,
// etykiety miast i szczytów, płynny przelot kamery do wybranego klubu.
// Sterowanie: przeciągnij — obrót i nachylenie, szczypnij / kółko — przybliżenie, dotknij szpilki — karta klubu.
// Wydajność (iPhone): dane terenu i zdjęcia to osobne, leniwie pobierane kawałki (src/ui/menu/teren), jeden renderer,
// ~30 kl./s, pauza poza ekranem i w tle, lżejsza siatka i bez cieni w trybie lekkim, pełne sprzątanie; utrata kontekstu
// → mapa 2D. Gdy dane terenu się nie wczytają, zostaje płaska makieta (jak wcześniej).
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import * as THREE from "three";
import { uriHerbu } from "../Herb";
import { lekkaGrafika } from "../leniwe/grafika";
import { KOLOR_KAT, RANGA_KAT, type PunktKlubu } from "../mapaKlubow";
import { CZCIONKA, K } from "../styl";
import { konturySciezki } from "./sciezkaSvg";
import { okazjeDnia, poraDnia } from "./poraDnia";
import { wysokosci as wczytajWysokosci, zdjeciePolski, ZDJECIA_WOJ } from "./teren";
import { etykietyMiejsc, maskaSciezki, maskaWody, normalneFal, przygotujWysokosci, scianaKonturu, siatkaTerenu, teksturaSatelitarna, wczytajObraz, zabudowa, type Rama } from "./teren3d";
import { AUTOSTRADY, RZEKI, WODY_D, WOJ_GEO } from "../zasoby/mapaPolski";
import { RELIEF } from "../zasoby/mapaRelief";
import { startujScene } from "../three/renderer/scenaZywa";
import { kluczKadruSceny } from "../leniwe/kadrTla";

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
  /** miasto klubu gracza (pora dnia: wschód/zachód słońca) */
  miasto?: string;
  /** kluby derbowe (linie od Twojego klubu) */
  derby?: string[];
};

/** Tekstura zapasowa (płaska makieta): kolor bazowy + relief + wody, rzeki i autostrady (raz, na płótnie). */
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

export function Mapa3D({ woj, punkty, mojId, rywale, wyb, onWybierz, wysokosc, barwa, akcent, onBlad, miasto, derby }: Props) {
  const host = useRef<any>(null);
  const [blad, setBlad] = useState(false);
  const klKadru = kluczKadruSceny("mapa", woj);
  const [laduje, setLaduje] = useState(true);
  const wybRef = useRef(wyb); wybRef.current = wyb;
  const onWybRef = useRef(onWybierz); onWybRef.current = onWybierz;
  const derbyRef = useRef(derby); derbyRef.current = derby;
  useEffect(() => {
    const el = host.current as HTMLElement | null;
    if (!el || typeof document === "undefined") return;
    const lekka = lekkaGrafika();
    return startujScene(el, { nazwa: "menu-mapa", kadr: klKadru, antialias: !lekka, powerPreference: "low-power", tylkoWebGL: lekka, styl: { touchAction: "none" } }, (sz) => { // P9: fabryka WebGPU/WebGL + prerender + bateria
    const renderer = sz.renderer;
    const W = () => el.clientWidth || 360, H = () => el.clientHeight || wysokosc;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lekka ? 1.25 : 1.75)); renderer.setSize(W(), H());
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !lekka; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    let zyje = true;
    setLaduje(true);
    renderer.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (!zyje) return; /* własne zwolnienie przy zmianie widoku (forceContextLoss) — to nie błąd */ zyje = false; setBlad(true); onBlad?.(); });

    // ——— pora dnia i pogoda (jak w biurze trenera) ———
    const teraz = new Date();
    const pora = poraDnia(teraz, miasto);
    const okaz = okazjeDnia(teraz);
    const mies = teraz.getMonth() + 1;
    const zima = mies === 12 || mies <= 2, noc = pora.kod === "noc" || pora.kod === "zmierzch";
    const snieg = zima ? (okaz.snieg ? 1 : 0.55) : mies === 3 || mies === 11 ? 0.2 : 0;
    const tloNieba = new THREE.Color(pora.niebo[0]).lerp(new THREE.Color(0x071226), 0.45);
    const sc = new THREE.Scene(); sc.background = tloNieba; sc.fog = new THREE.Fog(tloNieba, 900, 2200);
    const polkula = new THREE.HemisphereLight(noc ? 0x8090c0 : 0xdde8ff, 0x1a2230, noc ? 0.45 : 0.95 * pora.otoczenie); sc.add(polkula);
    const slonce = new THREE.DirectionalLight(noc ? 0x9fb4ff : new THREE.Color(pora.swiatlo.kolor), noc ? 0.35 : 0.5 + pora.swiatlo.sila * 0.75); sc.add(slonce, slonce.target);

    // ——— płaska makieta (zapas i podstawa): wybrane województwo wyniesione, reszta Polski niżej ———
    const polska = woj === "polska" || !WOJ_GEO[woj];
    const b = polska ? Object.values(WOJ_GEO).reduce<[number, number, number, number]>((a, w) => [Math.min(a[0], w.b[0]), Math.min(a[1], w.b[1]), Math.max(a[2], w.b[2]), Math.max(a[3], w.b[3])], [1e9, 1e9, -1e9, -1e9]) : WOJ_GEO[woj].b;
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
    const plaskie: { m: THREE.Mesh; moje: boolean; n: string }[] = [];
    for (const [n, w] of Object.entries(WOJ_GEO)) {
      const moje = !polska && n === woj;
      const ksztalty = konturySciezki(w.d).map((k) => new THREE.Shape(k.map(([x, y]) => new THREE.Vector2(x, -y))));
      const geo = new THREE.ExtrudeGeometry(ksztalty, { depth: moje ? H_MOJ : H_INNY, bevelEnabled: false, UVGenerator: uv });
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, [moje || polska ? gruntMoj : gruntInny, moje ? bokMoj : bokInny]); sc.add(m); plaskie.push({ m, moje, n });
    }
    // wysokość powierzchni w punkcie (po wczytaniu terenu — z rzeźbą)
    let yNa = (_x: number, _y: number): number => H_MOJ;

    // ——— szpilki klubów: jedna siatka instancji ———
    const wysSzp = (p: PunktKlubu) => 4 + (9 - Math.min(9, RANGA_KAT[p.kat])) * (polska ? 2.6 : 1.6);
    const skala = rozp / 300;
    const szpG = new THREE.CylinderGeometry(0.9 * skala, 0.35 * skala, 1, 8); szpG.translate(0, 0.5, 0);
    const glowaG = new THREE.SphereGeometry(1.7 * skala, 10, 8);
    const pk = punkty.slice(0, 1500);
    const szp = new THREE.InstancedMesh(szpG, new THREE.MeshLambertMaterial({ color: 0xffffff }), pk.length);
    const glowy = new THREE.InstancedMesh(glowaG, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: noc ? 0x333333 : 0x111111 }), pk.length);
    szp.castShadow = !lekka; glowy.castShadow = !lekka;
    // stadiony (LOD przy zbliżeniu): murawa + trybuny wokół
    const murawaG = new THREE.BoxGeometry(1, 1, 1); murawaG.translate(0, 0.5, 0);
    const murawy = new THREE.InstancedMesh(murawaG, new THREE.MeshLambertMaterial({ color: 0x3a9a48 }), pk.length);
    const trybuny = new THREE.InstancedMesh(murawaG, new THREE.MeshLambertMaterial({ color: 0xffffff }), pk.length * 4);
    murawy.visible = trybuny.visible = false; murawy.castShadow = trybuny.castShadow = !lekka;
    // obwódki rywali z Twojej ligi (podświetlenie grupy ligowej)
    const rywaleLista = pk.filter((p) => rywale.has(p.id));
    const obwG = new THREE.RingGeometry(2.1 * skala, 2.9 * skala, 24); obwG.rotateX(-Math.PI / 2);
    const obwodki = new THREE.InstancedMesh(obwG, new THREE.MeshBasicMaterial({ color: akcent, transparent: true, opacity: 0.85, depthWrite: false }), Math.max(1, rywaleLista.length));
    obwodki.count = rywaleLista.length;
    const mx = new THREE.Matrix4(), kol = new THREE.Color(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
    let mn = 1; // mnożnik szpilek i herbów: przy zbliżeniu maleją, żeby nie zasłaniały stadionów
    const wysPinu = (p: PunktKlubu) => wysSzp(p) * skala * mn * (p.id === mojId ? 1.8 : rywale.has(p.id) ? 1.3 : 1);
    const ulozKluby = () => {
      pk.forEach((p, i) => {
        const y = yNa(p.x, p.y), h = wysPinu(p);
        mx.makeScale(mn, h, mn).setPosition(p.x, y, p.y); szp.setMatrixAt(i, mx);
        mx.makeScale(mn, mn, mn).setPosition(p.x, y + h, p.y); glowy.setMatrixAt(i, mx);
        kol.set(p.id === mojId ? barwa : KOLOR_KAT[p.kat]); szp.setColorAt(i, kol); glowy.setColorAt(i, kol);
        // stadion: wielkość wg szczebla (Ekstraklasa — duża misa), murawa ok. 105×68 m w przewyższeniu makiety
        const st = 0.35 + (9 - Math.min(9, RANGA_KAT[p.kat])) * 0.06, ob = Math.atan2(p.y * 0.37 + p.x, 7) * 2;
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ob);
        mx.compose(v3.set(p.x, y, p.y), q, s3.set(1.05 * st, 0.05, 0.68 * st)); murawy.setMatrixAt(i, mx);
        const tw = 0.18 * st, th = (0.06 + (9 - Math.min(9, RANGA_KAT[p.kat])) * 0.03) * st * 3;
        const czlony: [number, number, number, number][] = [[0, -0.34 * st - tw / 2, 1.05 * st + tw * 2, tw], [0, 0.34 * st + tw / 2, 1.05 * st + tw * 2, tw], [-0.525 * st - tw / 2, 0, tw, 0.68 * st], [0.525 * st + tw / 2, 0, tw, 0.68 * st]];
        czlony.forEach(([dx, dz, sx, sz], k) => {
          const o = new THREE.Vector3(dx, 0, dz).applyQuaternion(q);
          mx.compose(v3.set(p.x + o.x, y, p.y + o.z), q, s3.set(sx, th, sz)); trybuny.setMatrixAt(i * 4 + k, mx);
          kol.set(k < 2 ? (p.id === mojId ? barwa : "#b9c2cc") : "#8d97a3"); trybuny.setColorAt(i * 4 + k, kol);
        });
      });
      rywaleLista.forEach((p, i) => { mx.makeTranslation(p.x, yNa(p.x, p.y) + 0.25, p.y); obwodki.setMatrixAt(i, mx); });
      for (const m of [szp, glowy, murawy, trybuny, obwodki]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); }
    };
    ulozKluby();
    sc.add(szp, glowy, murawy, trybuny, obwodki);

    // ——— herby: Twój klub i Twoja liga od razu, pozostałe kluby przy zbliżeniu ———
    const ladowarka = new THREE.TextureLoader();
    const herby = new Map<string, { s: THREE.Sprite; p: PunktKlubu; staly: boolean }>();
    const dodajHerb = (p: PunktKlubu, staly: boolean) => {
      if (herby.has(p.id)) return; const uri = uriHerbu(p.k); if (!uri) return;
      const mat = new THREE.SpriteMaterial({ transparent: true, depthWrite: false });
      const s = new THREE.Sprite(mat); const r = (p.id === mojId ? 9 : staly ? 6 : 4.2) * skala; s.userData.r0 = r; const rm = r * Math.max(0.6, mn); s.scale.set(rm, rm, rm); s.visible = false; sc.add(s);
      herby.set(p.id, { s, p, staly });
      ladowarka.load(uri, (t) => { if (!zyje) { t.dispose(); return; } t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.needsUpdate = true; s.userData.gotowy = true; });
    };
    const ulozHerby = () => { for (const { s, p } of herby.values()) { const r = (s.userData.r0 as number) * Math.max(0.6, mn); s.scale.set(r, r, r); /* herb maleje wolniej niż szpilka */ s.position.set(p.x, yNa(p.x, p.y) + wysPinu(p) + r * 0.75, p.y); s.userData.y = s.position.y; } };
    for (const p of pk.filter((p) => p.id === mojId || rywale.has(p.id)).slice(0, 24)) dodajHerb(p, true);
    ulozHerby();
    // pierścień Twojego klubu i znacznik wybranego
    const ja = pk.find((p) => p.id === mojId);
    const pierscien = new THREE.Mesh(new THREE.RingGeometry(3 * skala, 4.2 * skala, 32), new THREE.MeshBasicMaterial({ color: barwa, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    pierscien.rotation.x = -Math.PI / 2; pierscien.visible = !!ja; sc.add(pierscien);
    const zazn = new THREE.Mesh(new THREE.RingGeometry(2.2 * skala, 3 * skala, 24), new THREE.MeshBasicMaterial({ color: akcent, side: THREE.DoubleSide })); zazn.rotation.x = -Math.PI / 2; zazn.visible = false; sc.add(zazn);
    // linie derbów: łuki od Twojego klubu
    const derbyGrupa = new THREE.Group(); sc.add(derbyGrupa);
    const rysujDerby = () => {
      derbyGrupa.children.forEach((o) => { (o as THREE.Line).geometry.dispose(); }); derbyGrupa.clear();
      if (!ja) return;
      for (const id of derbyRef.current ?? []) {
        const p = pk.find((x) => x.id === id); if (!p) continue;
        const a = new THREE.Vector3(ja.x, yNa(ja.x, ja.y) + wysPinu(ja), ja.y), c = new THREE.Vector3(p.x, yNa(p.x, p.y) + wysPinu(p), p.y);
        const sr = a.clone().add(c).multiplyScalar(0.5); sr.y += Math.max(3 * skala, a.distanceTo(c) * 0.35);
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.QuadraticBezierCurve3(a, sr, c).getPoints(32)), new THREE.LineDashedMaterial({ color: 0xff4d4d, dashSize: 1.2 * skala, gapSize: 0.8 * skala }));
        l.computeLineDistances(); derbyGrupa.add(l);
      }
    };
    rysujDerby();
    const ustawPierscien = () => { if (ja) pierscien.position.set(ja.x, yNa(ja.x, ja.y) + 0.3, ja.y); };
    ustawPierscien();

    // ——— kamera orbitalna z przelotem ———
    const cam = new THREE.PerspectiveCamera(40, W() / H(), 1, 5000);
    const st = { az: 0, el: 0.95, dist: rozp * 1.35 };
    const cel = new THREE.Vector3(cx, H_MOJ, cz);
    const ustawKamere = () => { const r = st.dist; cam.position.set(cel.x + Math.sin(st.az) * Math.cos(st.el) * r, cel.y + Math.sin(st.el) * r, cel.z + Math.cos(st.az) * Math.cos(st.el) * r); cam.lookAt(cel); };
    ustawKamere();
    let lot: { od: THREE.Vector3; do: THREE.Vector3; d0: number; d1: number; t: number } | null = null;
    const lec = (x: number, y: number, dist: number) => { lot = { od: cel.clone(), do: new THREE.Vector3(x, yNa(x, y), y), d0: st.dist, d1: dist, t: 0 }; };
    // słońce: kierunek wg pory (wschód rano, południe w dzień, zachód wieczorem), cienie nad całą ramą
    const kat = ((teraz.getHours() * 60 + teraz.getMinutes()) - (pora.wschod + pora.zachod) / 2) / Math.max(60, (pora.zachod - pora.wschod) / 2) * (Math.PI / 2);
    const wysSl = noc ? 0.9 : Math.max(0.25, pora.slonce) * 1.1;
    slonce.position.set(cx + Math.sin(kat) * rozp, Math.max(0.3, wysSl) * rozp, cz + Math.cos(kat) * rozp * 0.8); slonce.target.position.set(cx, 0, cz);
    if (!lekka) { slonce.castShadow = true; const sc2 = slonce.shadow.camera as THREE.OrthographicCamera; sc2.left = -rozp * 0.75; sc2.right = rozp * 0.75; sc2.top = rozp * 0.75; sc2.bottom = -rozp * 0.75; sc2.near = 1; sc2.far = rozp * 4; slonce.shadow.mapSize.set(2048, 2048); slonce.shadow.bias = -0.0008; slonce.shadow.normalBias = 0.6; }

    // ——— sterowanie: przeciąganie, szczypanie, kółko, dotknięcie ———
    const wsk = new Map<number, { x: number; y: number }>();
    let start: { x: number; y: number; t: number } | null = null, odl0 = 0, dist0 = st.dist, przesun = 0;
    const cv = el; // P9: nasłuchy na ramce (płótno może się podmienić WebGPU → WebGL)
    const dol = (e: PointerEvent) => { cv.setPointerCapture?.(e.pointerId); wsk.set(e.pointerId, { x: e.clientX, y: e.clientY }); lot = null; if (wsk.size === 1) { start = { x: e.clientX, y: e.clientY, t: performance.now() }; przesun = 0; } if (wsk.size === 2) { const [a, c] = [...wsk.values()]; odl0 = Math.hypot(a.x - c.x, a.y - c.y); dist0 = st.dist; } };
    const ruch = (e: PointerEvent) => {
      const p = wsk.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; przesun += Math.abs(dx) + Math.abs(dy);
      if (wsk.size === 1) { st.az -= dx * 0.008; st.el = Math.max(0.2, Math.min(1.45, st.el + dy * 0.006)); }
      else if (wsk.size === 2) { const [a, c] = [...wsk.values()]; const o = Math.hypot(a.x - c.x, a.y - c.y); if (odl0 > 0) st.dist = Math.max(rozp * 0.06, Math.min(rozp * 2.2, dist0 * odl0 / Math.max(1, o))); }
      ustawKamere();
    };
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const gora = (e: PointerEvent) => {
      wsk.delete(e.pointerId);
      if (start && przesun < 8 && performance.now() - start.t < 500 && wsk.size === 0) {
        const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, cam);
        const cele: THREE.Object3D[] = [glowy, szp]; if (murawy.visible) cele.push(murawy);
        const hit = ray.intersectObjects(cele, false)[0];
        const id = hit?.instanceId != null ? pk[hit.instanceId]?.id : null;
        const sprity = [...herby.values()].filter((h) => h.s.visible).map((h) => h.s);
        const hs = !id ? ray.intersectObjects(sprity, false)[0] : undefined;
        const idH = hs ? [...herby.values()].find((h) => h.s === hs.object)?.p.id : undefined;
        onWybRef.current(id ?? idH ?? null);
      }
      if (wsk.size === 0) start = null;
    };
    const kolko = (e: WheelEvent) => { e.preventDefault(); lot = null; st.dist = Math.max(rozp * 0.06, Math.min(rozp * 2.2, st.dist * (e.deltaY > 0 ? 1.12 : 0.89))); ustawKamere(); };
    cv.addEventListener("pointerdown", dol); cv.addEventListener("pointermove", ruch); cv.addEventListener("pointerup", gora); cv.addEventListener("pointercancel", gora);
    cv.addEventListener("wheel", kolko, { passive: false });

    // ——— teren z prawdziwych danych (leniwie): rzeźba, zdjęcie, woda, miasta, etykiety ———
    let woda: THREE.Mesh | null = null, fale: THREE.Texture | null = null;
    let etyk: THREE.Sprite[] = [], poswiaty: THREE.Sprite[] = [];
    let opad: THREE.Points | null = null;
    (async () => {
      try {
        const rama: Rama = polska ? [b[0] - 20, b[1] - 20, b[2] + 20, b[3] + 20] : [b[0] - 30, b[1] - 30, b[2] + 30, b[3] + 30];
        const [dw, zd] = await Promise.all([wczytajWysokosci(), (polska ? zdjeciePolski() : ZDJECIA_WOJ[woj]?.()) ?? zdjeciePolski()]);
        if (!zyje) return;
        const wys = await przygotujWysokosci(dw); const obraz = await wczytajObraz(zd.uri);
        if (!zyje) return;
        const przew = polska ? 9 : 6; // przewyższenie rzeźby (makieta)
        const ramaZd = zd.rama;
        const rozm = lekka ? 1536 : 2048;
        const tex = teksturaSatelitarna({ zdjecie: obraz, rama: ramaZd, rozm, wys, woj: polska ? null : woj, snieg, noc, akcent });
        const seg = lekka ? 150 : 230;
        const matTeren = (alpha?: THREE.Texture) => new THREE.MeshLambertMaterial({ map: tex, alphaMap: alpha ?? null, alphaTest: alpha ? 0.5 : 0, transparent: false });
        const ramaT: Rama = [Math.max(rama[0], ramaZd[0]), Math.max(rama[1], ramaZd[1]), Math.min(rama[2], ramaZd[2]), Math.min(rama[3], ramaZd[3])];
        const uvRamy = (g: THREE.BufferGeometry) => { // UV wg ramy zdjęcia (siatka może być mniejsza)
          const p = g.getAttribute("position") as THREE.BufferAttribute, u = g.getAttribute("uv") as THREE.BufferAttribute;
          for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - ramaZd[0]) / (ramaZd[2] - ramaZd[0]), 1 - (p.getZ(i) - ramaZd[1]) / (ramaZd[3] - ramaZd[1]));
          u.needsUpdate = true;
        };
        const hW = (x: number, y: number) => (wys.h(x, y) / 1000) * przew;
        if (polska) {
          const g = siatkaTerenu(ramaT, seg, wys, H_MOJ + 0.05, przew, false); uvRamy(g);
          const m = new THREE.Mesh(g, matTeren()); m.receiveShadow = m.castShadow = !lekka; sc.add(m);
          yNa = (x, y) => H_MOJ + 0.05 + hW(x, y);
          for (const f of plaskie) (f.m.material as THREE.Material[])[0].visible = false;
        } else {
          const d = WOJ_GEO[woj].d;
          const mIn = maskaSciezki(d, ramaZd, 1024), mOut = maskaSciezki(d, ramaZd, 1024, true);
          const gIn = siatkaTerenu(ramaT, seg, wys, H_MOJ, przew, false); uvRamy(gIn);
          const gOut = siatkaTerenu(ramaT, Math.round(seg * 0.7), wys, H_INNY + 0.05, przew, true); uvRamy(gOut);
          const mi = new THREE.Mesh(gIn, matTeren(mIn)), mo = new THREE.Mesh(gOut, matTeren(mOut));
          mi.receiveShadow = mi.castShadow = mo.receiveShadow = !lekka; sc.add(mi, mo);
          // cień rzuca tylko wnętrze maski (bez tego prostokąt siatki zaciemniałby otoczenie)
          mi.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: mIn, alphaTest: 0.5 });
          const [rx0, ry0, rx1, ry1] = ramaT;
          const fal = (x: number, y: number) => Math.max(0, Math.min(1, Math.min(x - rx0, rx1 - x, y - ry0, ry1 - y) / 12));
          yNa = (x, y) => H_MOJ + hW(x, y);
          const dolOt = (x: number, y: number) => H_INNY + 0.05 + hW(x, y) * fal(x, y);
          const sc3 = new THREE.Mesh(scianaKonturu(konturySciezki(d), dolOt, (x, y) => H_MOJ + hW(x, y)), new THREE.MeshLambertMaterial({ color: new THREE.Color(barwa).multiplyScalar(0.8), side: THREE.DoubleSide }));
          sc3.castShadow = !lekka; sc.add(sc3);
          // płaskie plansze w ramie przykrywa teren — wybrane województwo: bez płaskiego wieka i ścian
          for (const f of plaskie) { const mats = f.m.material as THREE.Material[]; if (f.moje) { mats[0].visible = false; mats[1].visible = false; } }
          // woda poza województwem (morze, zalewy) na poziomie otoczenia
          const mw = maskaWody(wys, ramaZd, 512);
          fale = normalneFal(); fale.repeat.set((ramaZd[2] - ramaZd[0]) / 6, (ramaZd[3] - ramaZd[1]) / 6);
          const gw = new THREE.PlaneGeometry(ramaT[2] - ramaT[0], ramaT[3] - ramaT[1]); gw.rotateX(-Math.PI / 2); gw.translate((ramaT[0] + ramaT[2]) / 2, H_INNY + 0.2, (ramaT[1] + ramaT[3]) / 2); uvRamy(gw);
          woda = new THREE.Mesh(gw, new THREE.MeshPhongMaterial({ color: noc ? 0x0d2238 : 0x1d4f7a, specular: noc ? 0x445577 : 0xaaccee, shininess: 70, normalMap: fale, normalScale: new THREE.Vector2(0.6, 0.6), alphaMap: mw, transparent: true, opacity: 0.78, depthWrite: false }));
          woda.receiveShadow = !lekka; sc.add(woda);
        }
        if (polska) { // Bałtyk i zalewy w trybie kraju
          const mw = maskaWody(wys, ramaZd, 512);
          fale = normalneFal(); fale.repeat.set((ramaZd[2] - ramaZd[0]) / 10, (ramaZd[3] - ramaZd[1]) / 10);
          const gw = new THREE.PlaneGeometry(ramaT[2] - ramaT[0], ramaT[3] - ramaT[1]); gw.rotateX(-Math.PI / 2); gw.translate((ramaT[0] + ramaT[2]) / 2, H_MOJ + 0.25, (ramaT[1] + ramaT[3]) / 2); uvRamy(gw);
          woda = new THREE.Mesh(gw, new THREE.MeshPhongMaterial({ color: noc ? 0x0d2238 : 0x1d4f7a, specular: noc ? 0x445577 : 0xaaccee, shininess: 70, normalMap: fale, normalScale: new THREE.Vector2(0.6, 0.6), alphaMap: mw, transparent: true, opacity: 0.78, depthWrite: false }));
          sc.add(woda);
        }
        // zabudowa miast (nocą świeci) i łuny
        const zb = zabudowa(ramaT, yNa, przew, noc, lekka); sc.add(zb.grupa); poswiaty = zb.poswiaty;
        // etykiety miast i szczytów
        etyk = etykietyMiejsc(ramaT, yNa, Math.max(2.2, rozp / 70), polska ? 1 : 3); etyk.forEach((e) => sc.add(e));
        // padający śnieg
        if (zima && okaz.snieg) {
          const n = lekka ? 500 : 1200, poz = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) { poz[i * 3] = cx + (Math.random() - 0.5) * rozp; poz[i * 3 + 1] = Math.random() * rozp * 0.35; poz[i * 3 + 2] = cz + (Math.random() - 0.5) * rozp; }
          const gs = new THREE.BufferGeometry(); gs.setAttribute("position", new THREE.BufferAttribute(poz, 3));
          opad = new THREE.Points(gs, new THREE.PointsMaterial({ color: 0xffffff, size: Math.max(0.6, rozp / 260), transparent: true, opacity: 0.85, depthWrite: false })); sc.add(opad);
        }
        ulozKluby(); ulozHerby(); ustawPierscien(); rysujDerby();
        cel.y = yNa(cel.x, cel.z); ustawKamere();
      } catch { /* brak danych terenu (offline bez pamięci) — zostaje płaska makieta */ }
      if (zyje) setLaduje(false);
    })();

    // ——— pętla: ~30 kl./s, pauza poza ekranem i w tle ———
    let widac = true, ukryte = document.visibilityState === "hidden";
    const obs = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((w) => { widac = w[0]?.isIntersecting ?? true; }) : null; obs?.observe(el);
    const vis = () => { ukryte = document.visibilityState === "hidden"; }; document.addEventListener("visibilitychange", vis);
    let raf = 0, ost = 0, t = 0, wjazd = 0, ostWyb: string | null = null, ostLod = 0;
    const petla = (n: number) => {
      raf = requestAnimationFrame(petla);
      if (!zyje || !widac || ukryte || n - ost < 33) return;
      const dt = ost ? Math.min(0.05, (n - ost) / 1000) : 0.033; ost = n; t += dt;
      if (wjazd < 1) { wjazd = Math.min(1, wjazd + dt * 0.6); const e = 1 - Math.pow(1 - wjazd, 3); st.el = 1.45 - (1.45 - 0.95) * e; if (!wsk.size) st.az = (1 - e) * -0.6; ustawKamere(); }
      // przelot do wybranego klubu
      if (wybRef.current !== ostWyb) { ostWyb = wybRef.current; const w = ostWyb ? pk.find((p) => p.id === ostWyb) : undefined; if (w) lec(w.x, w.y, Math.min(st.dist, rozp * 0.32)); }
      if (lot) { const L = lot as { od: THREE.Vector3; do: THREE.Vector3; d0: number; d1: number; t: number }; L.t = Math.min(1, L.t + dt * 0.8); const e = L.t < 0.5 ? 4 * L.t ** 3 : 1 - (-2 * L.t + 2) ** 3 / 2; cel.lerpVectors(L.od, L.do, e); st.dist = L.d0 + (L.d1 - L.d0) * e; ustawKamere(); if (L.t >= 1) lot = null; }
      const s = 1 + (Math.sin(t * 3) + 1) * 0.35; pierscien.scale.set(s, s, s); (pierscien.material as THREE.MeshBasicMaterial).opacity = 0.9 - (s - 1) * 0.9;
      // LOD: stadiony i herby wszystkich lig przy zbliżeniu
      const blisko = st.dist < rozp * 0.55;
      const mnN = Math.max(0.3, Math.min(1, st.dist / (rozp * 0.55)));
      if (Math.abs(mnN - mn) > 0.04 || (mnN === 1 && mn !== 1)) { mn = mnN; ulozKluby(); ulozHerby(); rysujDerby(); }
      murawy.visible = trybuny.visible = blisko;
      if (blisko && n - ostLod > 600) {
        ostLod = n; const R2 = (st.dist * 0.9) ** 2;
        const kand = pk.filter((p) => (p.x - cel.x) ** 2 + (p.y - cel.z) ** 2 < R2).sort((a, c) => ((a.x - cel.x) ** 2 + (a.y - cel.z) ** 2) - ((c.x - cel.x) ** 2 + (c.y - cel.z) ** 2)).slice(0, lekka ? 24 : 40);
        for (const p of kand) dodajHerb(p, false);
        ulozHerby();
        const wKadrze = new Set(kand.map((p) => p.id));
        if (herby.size > 90) for (const [id, h] of herby) { if (herby.size <= 90) break; if (!h.staly && !wKadrze.has(id)) { (h.s.material as THREE.SpriteMaterial).map?.dispose(); h.s.material.dispose(); sc.remove(h.s); herby.delete(id); } }
        for (const h of herby.values()) h.s.userData.wKadrze = wKadrze.has(h.p.id);
      }
      for (const h of herby.values()) { h.s.visible = !!h.s.userData.gotowy && (h.staly || (blisko && !!h.s.userData.wKadrze)); if (h.s.visible) h.s.position.y = (h.s.userData.y ?? h.s.position.y) + Math.sin(t * 2 + h.s.position.x) * 0.25 * skala; }
      // etykiety: drobne miasta dopiero przy zbliżeniu
      for (const e of etyk) e.visible = (e.userData.ranga as number) <= (st.dist < rozp * 0.5 ? 3 : st.dist < rozp * 0.9 ? 2 : 1);
      const w = wybRef.current ? pk.find((p) => p.id === wybRef.current) : undefined;
      zazn.visible = !!w; if (w) { zazn.position.set(w.x, yNa(w.x, w.y) + 0.25, w.y); zazn.rotation.z += dt; }
      if (fale) { fale.offset.x += dt * 0.012; fale.offset.y += dt * 0.007; }
      for (const p of poswiaty) (p.material as THREE.SpriteMaterial).opacity = 0.75 + Math.sin(t * 0.7 + p.position.x) * 0.08;
      if (opad) { const a = opad.geometry.getAttribute("position") as THREE.BufferAttribute; const top = rozp * 0.35; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * rozp * 0.02; if (y < H_INNY) y = top; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(t + i) * dt * 0.3); } a.needsUpdate = true; }
      (sz.czyRysowac(performance.now()) && sz.klatka(sc, cam));
    };
    raf = requestAnimationFrame(petla);
    const resize = () => { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); };
    window.addEventListener("resize", resize); const tr = setTimeout(resize, 60);
    return () => {
      zyje = false; cancelAnimationFrame(raf); clearTimeout(tr); obs?.disconnect();
      window.removeEventListener("resize", resize); document.removeEventListener("visibilitychange", vis);
      cv.removeEventListener("pointerdown", dol); cv.removeEventListener("pointermove", ruch); cv.removeEventListener("pointerup", gora); cv.removeEventListener("pointercancel", gora); cv.removeEventListener("wheel", kolko);
      sz.zwolnij(sc);
    };
    }, () => { setBlad(true); onBlad?.(); });
  }, [woj, punkty, mojId, barwa]);
  if (blad) return <View style={{ height: wysokosc, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: "#081426" }}><Text style={{ color: K.szary, fontFamily: CZCIONKA, fontSize: 12 }}>Mapa 3D niedostępna na tym urządzeniu — użyj mapy 2D.</Text></View>;
  return (
    <View style={{ height: wysokosc, borderRadius: 14, overflow: "hidden", backgroundColor: "#071226", borderWidth: 1, borderColor: "rgba(255,255,255,0.16)" }}>
      <View ref={host} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 } as any} />
      <View pointerEvents="none" style={{ position: "absolute", left: 10, top: 10, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: "rgba(8,15,28,0.72)" }}>
        <Text style={{ color: "#eef4fb", fontSize: 10.5, fontWeight: "700", fontFamily: CZCIONKA }}>Przeciągnij — obrót · szczypnij — zbliżenie · dotknij szpilki</Text>
      </View>
      {laduje && <View pointerEvents="none" style={{ position: "absolute", right: 10, top: 10, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: "rgba(8,15,28,0.72)" }}>
        <ActivityIndicator size="small" color="#ffce47" /><Text style={{ color: "#eef4fb", fontSize: 10.5, fontFamily: CZCIONKA }}>Wczytywanie terenu…</Text>
      </View>}
    </View>
  );
}
