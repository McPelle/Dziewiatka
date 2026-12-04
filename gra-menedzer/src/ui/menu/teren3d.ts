// Teren mapy 3D (część Mapa3D.tsx, ładowana razem z nią): próbkowanie prawdziwych wysokości (SRTM / EU-DEM),
// tekstura ze zdjęcia satelitarnego (Sentinel-2 cloudless) z nakładkami (rzeki wg rangi, jeziora, autostrady, granice
// województw i podokręgów, śnieg zależny od wysokości i pory roku), siatki terenu (wybrane województwo wyniesione,
// otoczenie niżej), ściany planszy, Bałtyk i zalewy z falującą wodą, zabudowa miast w skali (nocą świeci), etykiety
// miast i szczytów. Wszystko na wspólnych materiałach, bez dodatkowych kontekstów WebGL.
import * as THREE from "three";
import { AUTOSTRADY, MIASTA_MAPY, PODOKREGI_GRANICE, POLSKA_D, RZEKI, SZCZYTY, WODY_D, WOJ_GEO } from "../zasoby/mapaPolski";

export type Rama = [number, number, number, number];
export interface DaneWysokosci { rama: Rama; maks: number; uri: string }
export interface Wysokosci { /** wysokość w metrach (km mapy) */ h: (x: number, y: number) => number; woda: (x: number, y: number) => boolean; W: number; H: number; px: Uint8ClampedArray; rama: Rama }

export const wczytajObraz = (uri: string) => new Promise<HTMLImageElement>((ok, zle) => { const im = new Image(); im.onload = () => ok(im); im.onerror = zle; im.src = uri; });

/** Dekoduje mapę wysokości (8 bitów, pierwiastek wysokości) do próbnika dwuliniowego. */
export async function przygotujWysokosci(d: DaneWysokosci): Promise<Wysokosci> {
  const im = await wczytajObraz(d.uri);
  const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
  const g = c.getContext("2d", { willReadFrequently: true } as CanvasRenderingContext2DSettings)!; g.drawImage(im, 0, 0);
  const px = g.getImageData(0, 0, c.width, c.height).data;
  const W = c.width, H = c.height, [x0, y0, x1, y1] = d.rama, sx = W / (x1 - x0), sy = H / (y1 - y0);
  const m = (v: number) => (v <= 0 ? 0 : ((v - 1) / 254) ** 2 * d.maks);
  const v = (i: number, j: number) => px[(Math.max(0, Math.min(H - 1, j)) * W + Math.max(0, Math.min(W - 1, i))) * 4];
  const h = (x: number, y: number) => {
    const fx = (x - x0) * sx - 0.5, fy = (y - y0) * sy - 0.5, i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j;
    return m(v(i, j)) * (1 - a) * (1 - b) + m(v(i + 1, j)) * a * (1 - b) + m(v(i, j + 1)) * (1 - a) * b + m(v(i + 1, j + 1)) * a * b;
  };
  const woda = (x: number, y: number) => v(Math.floor((x - x0) * sx), Math.floor((y - y0) * sy)) === 0;
  return { h, woda, W, H, px, rama: d.rama };
}

/** Tekstura terenu ze zdjęcia satelitarnego + nakładki wektorowe i śnieg. */
export function teksturaSatelitarna(o: { zdjecie: HTMLImageElement; rama: Rama; rozm: number; wys: Wysokosci; woj: string | null; snieg: number; noc: boolean; akcent: string }): THREE.CanvasTexture {
  const [x0, y0, x1, y1] = o.rama, wkm = x1 - x0, hkm = y1 - y0;
  const c = document.createElement("canvas"); c.width = o.rozm; c.height = Math.round(o.rozm * hkm / wkm);
  const g = c.getContext("2d")!; const sk = c.width / wkm;
  g.drawImage(o.zdjecie, 0, 0, c.width, c.height);
  // śnieg: biel zależna od wysokości (zimą także na nizinach), liczona w rozdzielczości mapy wysokości
  {
    const W = o.wys.W, H = o.wys.H, [rx0, ry0, rx1, ry1] = o.wys.rama;
    const i0 = Math.max(0, Math.floor((x0 - rx0) / (rx1 - rx0) * W)), i1 = Math.min(W, Math.ceil((x1 - rx0) / (rx1 - rx0) * W));
    const j0 = Math.max(0, Math.floor((y0 - ry0) / (ry1 - ry0) * H)), j1 = Math.min(H, Math.ceil((y1 - ry0) / (ry1 - ry0) * H));
    const sw = i1 - i0, sh = j1 - j0;
    if (sw > 0 && sh > 0) {
      const s = document.createElement("canvas"); s.width = sw; s.height = sh; const sg = s.getContext("2d")!; const id = sg.createImageData(sw, sh);
      for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) {
        const v = o.wys.px[((j0 + j) * W + i0 + i) * 4]; if (!v) continue;
        const hm = ((v - 1) / 254) ** 2 * 2600;
        const a = o.snieg > 0 ? Math.min(0.92, o.snieg * (0.35 + Math.max(0, hm - 200) / 900)) : Math.max(0, Math.min(0.8, (hm - 1900) / 500)); // latem tylko płaty w najwyższych partiach Tatr
        if (a <= 0) continue; const k = ((j * sw) + i) * 4; id.data[k] = 246; id.data[k + 1] = 249; id.data[k + 2] = 255; id.data[k + 3] = Math.round(a * 255);
      }
      sg.putImageData(id, 0, 0);
      const gx = (rx0 + i0 * (rx1 - rx0) / W - x0) * sk, gy = (ry0 + j0 * (ry1 - ry0) / H - y0) * sk;
      g.imageSmoothingEnabled = true; g.drawImage(s, gx, gy, sw * (rx1 - rx0) / W * sk, sh * (ry1 - ry0) / H * sk);
    }
  }
  g.setTransform(sk, 0, 0, sk, -x0 * sk, -y0 * sk);
  const px = (n: number) => n / sk; // grubość w px ekranu tekstury → km
  try {
    g.lineCap = "round"; g.lineJoin = "round";
    // jeziora: połysk wody
    g.fillStyle = "rgba(40,110,170,0.55)"; g.fill(new Path2D(WODY_D));
    // rzeki: szerokość wg rangi (Wisła i Odra najszersze)
    for (const r of RZEKI) { g.strokeStyle = "rgba(52,120,190,0.9)"; g.lineWidth = Math.max(px(1.1), r.r === 1 ? 0.55 : r.r === 2 ? 0.35 : r.r === 3 ? 0.22 : 0.14); g.stroke(new Path2D(r.d)); }
    // autostrady: obwódka + pas
    for (const a of AUTOSTRADY) { const p = new Path2D(a.d); g.strokeStyle = "rgba(20,14,8,0.8)"; g.lineWidth = Math.max(px(2.6), 0.42); g.stroke(p); g.strokeStyle = o.noc ? "#ffcf6a" : "#f2a33a"; g.lineWidth = Math.max(px(1.4), 0.24); g.stroke(p); }
    // granice województw i (w wybranym) podokręgów
    g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = Math.max(px(1.2), 0.25);
    for (const w of Object.values(WOJ_GEO)) g.stroke(new Path2D(w.d));
    if (o.woj && PODOKREGI_GRANICE[o.woj]) { g.setLineDash([1.6, 1.1]); g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = Math.max(px(1), 0.2); g.stroke(new Path2D(PODOKREGI_GRANICE[o.woj])); g.setLineDash([]); }
    if (o.woj && WOJ_GEO[o.woj]) { g.strokeStyle = o.akcent; g.lineWidth = Math.max(px(2.4), 0.6); g.stroke(new Path2D(WOJ_GEO[o.woj].d)); }
    else { g.strokeStyle = "#e7d6a3"; g.lineWidth = Math.max(px(2.2), 0.8); g.stroke(new Path2D(POLSKA_D)); }
  } catch { /* Path2D niedostępne — samo zdjęcie */ }
  g.setTransform(1, 0, 0, 1, 0, 0);
  // poza Polską (tryb kraju) / poza województwem — przygaszone
  try {
    g.setTransform(sk, 0, 0, sk, -x0 * sk, -y0 * sk);
    const zew = `M${x0 - 50} ${y0 - 50}H${x1 + 50}V${y1 + 50}H${x0 - 50}Z`;
    g.fillStyle = o.woj ? "rgba(6,12,24,0.38)" : "rgba(6,12,24,0.42)";
    g.fill(new Path2D(zew + (o.woj && WOJ_GEO[o.woj] ? WOJ_GEO[o.woj].d : POLSKA_D)), "evenodd");
    g.setTransform(1, 0, 0, 1, 0, 0);
  } catch { /* */ }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** Maska (biel = wnętrze ścieżki) w ramie — alphaMap siatek terenu i wody. */
export function maskaSciezki(d: string, rama: Rama, rozm: number, odwrotna = false): THREE.CanvasTexture {
  const [x0, y0, x1, y1] = rama; const c = document.createElement("canvas"); c.width = rozm; c.height = Math.round(rozm * (y1 - y0) / (x1 - x0));
  const g = c.getContext("2d")!; const sk = c.width / (x1 - x0);
  g.fillStyle = odwrotna ? "#fff" : "#000"; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(sk, 0, 0, sk, -x0 * sk, -y0 * sk); g.fillStyle = odwrotna ? "#000" : "#fff"; g.fill(new Path2D(d));
  const t = new THREE.CanvasTexture(c); return t;
}
/** Maska wody (morze i zalewy z mapy wysokości) w ramie. */
export function maskaWody(w: Wysokosci, rama: Rama, rozm: number): THREE.CanvasTexture {
  const [x0, y0, x1, y1] = rama; const c = document.createElement("canvas"); c.width = rozm; c.height = Math.round(rozm * (y1 - y0) / (x1 - x0));
  const g = c.getContext("2d")!; const id = g.createImageData(c.width, c.height);
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
    const x = x0 + (i + 0.5) / c.width * (x1 - x0), y = y0 + (j + 0.5) / c.height * (y1 - y0);
    const k = (j * c.width + i) * 4; const wd = w.woda(x, y) ? 255 : 0; id.data[k] = id.data[k + 1] = id.data[k + 2] = wd; id.data[k + 3] = 255;
  }
  g.putImageData(id, 0, 0); return new THREE.CanvasTexture(c);
}

/** Siatka terenu nad ramą: y = podstawa + wysokość · przewyższenie (przy brzegu ramy opcjonalnie wygaszana do podstawy). */
export function siatkaTerenu(rama: Rama, seg: number, wys: Wysokosci, podstawa: number, przew: number, wygasBrzeg: boolean): THREE.BufferGeometry {
  const [x0, y0, x1, y1] = rama, w = x1 - x0, h = y1 - y0;
  const sx = Math.max(8, Math.round(seg * Math.min(1, w / h))), sy = Math.max(8, Math.round(seg * Math.min(1, h / w)));
  const g = new THREE.PlaneGeometry(w, h, sx, sy); g.rotateX(-Math.PI / 2); g.translate(x0 + w / 2, 0, y0 + h / 2);
  const p = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    let f = 1; if (wygasBrzeg) { const d = Math.min(x - x0, x1 - x, z - y0, y1 - z); f = Math.max(0, Math.min(1, d / 12)); }
    p.setY(i, podstawa + (wys.h(x, z) / 1000) * przew * f);
  }
  g.computeVertexNormals(); return g;
}

/** Ściana planszy wzdłuż konturu województwa: od otoczenia (dół) do terenu województwa (góra). */
export function scianaKonturu(kontury: [number, number][][], dol: (x: number, y: number) => number, gora: (x: number, y: number) => number): THREE.BufferGeometry {
  const poz: number[] = [];
  for (const k of kontury) for (let i = 0; i < k.length; i++) {
    const [ax, ay] = k[i], [bx, by] = k[(i + 1) % k.length];
    const a0 = dol(ax, ay), a1 = gora(ax, ay), b0 = dol(bx, by), b1 = gora(bx, by);
    poz.push(ax, a0, ay, bx, b0, by, bx, b1, by, ax, a0, ay, bx, b1, by, ax, a1, ay);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3)); g.computeVertexNormals(); return g;
}

/** Tekstura normalnych fal (szum) — przesuwana w pętli: Bałtyk i zalewy „żyją”. */
export function normalneFal(): THREE.CanvasTexture {
  const n = 128, c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d")!; const id = g.createImageData(n, n);
  const hgt = (x: number, y: number) => Math.sin((x / n) * Math.PI * 2 * 3 + Math.sin((y / n) * Math.PI * 2 * 2) * 1.5) * 0.5 + Math.sin((y / n) * Math.PI * 2 * 5 + (x / n) * Math.PI * 2) * 0.35 + Math.sin(((x + y) / n) * Math.PI * 2 * 7) * 0.15;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1); const k = (y * n + x) * 4;
    id.data[k] = 128 + dx * 90; id.data[k + 1] = 128 + dy * 90; id.data[k + 2] = 255; id.data[k + 3] = 255;
  }
  g.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** Zabudowa miast w skali (instancje prostopadłościanów; gęstość i promień wg rangi miasta) + łuny nocą. */
export function zabudowa(rama: Rama, yNa: (x: number, y: number) => number, przew: number, noc: boolean, lekka: boolean): { grupa: THREE.Group; poswiaty: THREE.Sprite[] } {
  const grupa = new THREE.Group(); const poswiaty: THREE.Sprite[] = [];
  const [x0, y0, x1, y1] = rama;
  const miasta = MIASTA_MAPY.filter((m) => m.x > x0 && m.x < x1 && m.y > y0 && m.y < y1);
  const ILE = [170, 80, 34, 16], PROM = [11, 7, 4.2, 2.6];
  const suma = miasta.reduce((a, m) => a + Math.round(ILE[m.t] * (lekka ? 0.5 : 1)), 0);
  if (!suma) return { grupa, poswiaty };
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: noc ? 0x7a5a2a : 0x000000 });
  const im = new THREE.InstancedMesh(geo, mat, suma); im.castShadow = !lekka; im.receiveShadow = !lekka;
  const mx = new THREE.Matrix4(), kol = new THREE.Color(); let i = 0, los = 12345;
  const r = () => ((los = (los * 16807) % 2147483647) / 2147483647);
  for (const m of miasta) {
    const n = Math.round(ILE[m.t] * (lekka ? 0.5 : 1));
    for (let k = 0; k < n; k++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * PROM[m.t] * (0.3 + r() * 0.7), x = m.x + Math.cos(a) * d, y = m.y + Math.sin(a) * d;
      const centrum = 1 - d / PROM[m.t];
      const wys = (0.12 + r() * 0.25 + centrum * (m.t === 0 ? 1.3 : m.t === 1 ? 0.6 : 0.25) * r()) * Math.max(1, przew / 4);
      const s = 0.25 + r() * 0.45;
      mx.compose(new THREE.Vector3(x, yNa(x, y) - 0.02, y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * Math.PI), new THREE.Vector3(s, wys, s * (0.7 + r() * 0.6)));
      im.setMatrixAt(i, mx); kol.setHSL(0.08 + r() * 0.05, 0.12, noc ? 0.45 + r() * 0.3 : 0.6 + r() * 0.25); im.setColorAt(i, kol); i++;
    }
    if (noc) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: poswiata(), color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }));
      const s = PROM[m.t] * 3.2; sp.scale.set(s, s, s); sp.position.set(m.x, yNa(m.x, m.y) + 0.6, m.y); grupa.add(sp); poswiaty.push(sp);
    }
  }
  im.count = i; grupa.add(im);
  return { grupa, poswiaty };
}
let _posw: THREE.CanvasTexture | null = null;
function poswiata(): THREE.CanvasTexture {
  if (_posw && (_posw.image as HTMLCanvasElement).width) return _posw;
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,210,140,0.9)"); gr.addColorStop(0.4, "rgba(255,180,90,0.35)"); gr.addColorStop(1, "rgba(255,160,60,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); _posw = new THREE.CanvasTexture(c); return _posw;
}

/** Etykieta (sprite z napisem). */
export function etykieta(tekst: string, rozm: number, kolor = "#ffffff", tlo = "rgba(6,12,24,0.62)"): THREE.Sprite {
  const c = document.createElement("canvas"); const g = c.getContext("2d")!; const f = 44;
  g.font = `800 ${f}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`; const w = Math.ceil(g.measureText(tekst).width) + 28;
  c.width = w; c.height = f + 22; g.font = `800 ${f}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;
  g.fillStyle = tlo; const r = 14; g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, c.height, r); g.arcTo(w, c.height, 0, c.height, r); g.arcTo(0, c.height, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.fill();
  g.fillStyle = kolor; g.textBaseline = "middle"; g.fillText(tekst, 14, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false }));
  sp.scale.set(rozm * (w / c.height), rozm, 1); sp.renderOrder = 10; return sp;
}

/** Etykiety miast (wg rangi) i szczytów w ramie. */
export function etykietyMiejsc(rama: Rama, yNa: (x: number, y: number) => number, skala: number, maksRanga: number): THREE.Sprite[] {
  const [x0, y0, x1, y1] = rama; const out: THREE.Sprite[] = [];
  for (const m of MIASTA_MAPY) {
    if (m.t > maksRanga || m.x < x0 || m.x > x1 || m.y < y0 || m.y > y1) continue;
    const s = etykieta(m.n, skala * (m.t === 0 ? 1.35 : m.t === 1 ? 1.15 : 0.95)); s.position.set(m.x, yNa(m.x, m.y) + skala * 2.2, m.y); s.userData.ranga = m.t; out.push(s);
  }
  for (const p of SZCZYTY) {
    if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue;
    const s = etykieta(`▲ ${p.n} ${p.h} m`, skala * 0.8, "#f3e6c4"); s.position.set(p.x, yNa(p.x, p.y) + skala * 1.6, p.y); s.userData.ranga = 2; out.push(s);
  }
  return out;
}
