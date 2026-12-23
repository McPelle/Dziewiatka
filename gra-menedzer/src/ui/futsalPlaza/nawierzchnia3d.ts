// 2.1.19 (sesja 3, D1 „wszystko w 4K”) — nawierzchnie hali i areny plażowej składane w przeglądarce do 4096 px z kafli generatora
// (scripts/generatory/nawierzchnie.py → nawierzchnieDane.ts). Parkiet sportowy wg producenta (Junckers, deska sportowa): deski 129 mm × 3,7 m,
// każda z dwóch rzędów klepek (~64,5 mm), łączone na pióro-wpust z przesuniętymi stykami; jasne drewno o równym usłojeniu (klon / buk),
// lakier PU półmatowy (Silkmatt) — źródła w README (P-nawierzchnie). Długości klepek w desce i odcień — model. Piasek: kafle z losowym obrotem i przesunięciem + makro-falowanie
// jasności (bez widocznego powtarzania), mapa normalnych ziaren i zmarszczek. Słabsze urządzenia — 2048 px (lekka grafika). Deterministycznie.
import * as THREE from "three";
import { PAR_DREWNO_A, PAR_DREWNO_N, PIA_A, PIA_N } from "./nawierzchnieDane";
import { zrodlo4k, dostosujTeksture, ustawLekkaFP } from "./tekstury4kFP";

export const PARKIET = { deska: [0.129, 3.7] as [number, number], rzedyKlepek: 2, dlKlepki: [0.4, 1.4] as [number, number], kolor: [0.9, 0.76, 0.56] as [number, number, number] }; // deska — Junckers; klepki i barwa — model
export const PIASEK = { kolor: [0.86, 0.76, 0.58] as [number, number, number], kafelM: 2 };
const obraz = (src: string) => new Promise<HTMLImageElement>((ok, zle) => { const im = new Image(); im.onload = () => ok(im); im.onerror = zle; im.src = src; });
const losZ = (z: number) => () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };

/** Kafel w kolorach (R jasność, G słoje/ciemne ziarna, B pory/jasne ziarna → barwa). */
function kolorujKafel(im: HTMLImageElement, rodzaj: "drewno" | "piasek"): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d")!; g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height); const p = d.data; const K = rodzaj === "drewno" ? PARKIET.kolor : PIASEK.kolor;
  for (let i = 0; i < p.length; i += 4) {
    const a = p[i] / 255, b = p[i + 1] / 255, e = p[i + 2] / 255;
    const m = rodzaj === "drewno" ? (0.88 + 0.18 * a) * (1 - 0.1 * b) * (1 - 0.08 * e) : (0.78 + 0.4 * a) * (1 - 0.45 * b);
    const dod = rodzaj === "piasek" ? 0.12 * e : 0;
    p[i] = Math.min(255, (K[0] * m + dod) * 255); p[i + 1] = Math.min(255, (K[1] * m + dod) * 255); p[i + 2] = Math.min(255, (K[2] * m + dod) * 255);
  }
  g.putImageData(d, 0, 0); return c;
}

/** Materiał nawierzchni dla płaszczyzny `dl` × `sz` m (płaszczyzna obrócona −90° wokół X, UV 0..1). Tekstury dochodzą asynchronicznie. */
export function materialNawierzchni(dysc: "futsal" | "plaza", dl: number, sz: number, lekka: boolean, o: { mokry?: boolean } = {}): THREE.MeshPhysicalMaterial {
  const fut = dysc === "futsal"; const mokry = !fut && !!o.mokry; // piasek po deszczu / burzy (P139) — ciemniejszy i gładszy (wartości — model)
  const mat = new THREE.MeshPhysicalMaterial({ color: fut ? new THREE.Color(...PARKIET.kolor) : new THREE.Color(...PIASEK.kolor), roughness: fut ? 0.42 : 0.96, metalness: 0, clearcoat: fut ? 0.8 : 0, clearcoatRoughness: 0.12 /* lakier PU z połyskiem (wartość — model) */ });
  if (typeof document === "undefined") return mat;
  ustawLekkaFP(lekka); const W = zrodlo4k(sz / dl); const H = Math.max(256, Math.round(W * sz / dl / 64) * 64);
  void (async () => {
    const [ia, inn] = await Promise.all([obraz(fut ? PAR_DREWNO_A : PIA_A), obraz(fut ? PAR_DREWNO_N : PIA_N)]);
    const kafel = kolorujKafel(ia, fut ? "drewno" : "piasek");
    const r = losZ(fut ? 4242 : 777);
    let ca: HTMLCanvasElement, ga: CanvasRenderingContext2D, pxM: number;
    if (fut) {
      // kafel powtarzalny: 2 deski długości × 58 desek szerokości (7,4 × 7,48 m) w W px → ~550 px/m (klepka ~35 px) — ostrość z bliska (D1)
      const [DS, DL] = PARKIET.deska; const kw = DS / PARKIET.rzedyKlepek; const TW = 2 * DL, NR = 58, TH = NR * DS;
      ca = document.createElement("canvas"); ca.width = W; ca.height = Math.round(W * TH / TW); ga = ca.getContext("2d")!; pxM = W / TW;
      const cn = document.createElement("canvas"); cn.width = ca.width; cn.height = ca.height; const gn = cn.getContext("2d")!;
      const cr = document.createElement("canvas"); cr.width = ca.width; cr.height = ca.height; const gr = cr.getContext("2d")!; // chropowatość lakieru (kanał G)
      const tpx = ia.width; // kafel słojów = 1 m drewna
      const rysuj = (x: number, y: number, w: number, h: number, sx: number, sy: number, sw: number, sh: number, odcien: string, rv: number) => {
        for (const ox of [0, -TW]) { if (x + ox + w <= 0 || x + ox >= TW) continue; const dx = (x + ox) * pxM, dy = y * pxM, dw = w * pxM, dh = h * pxM;
          const s1 = Math.min(sw, tpx - sx), f = s1 / sw; // źródło zawinięte w kaflu (kafel słojów powtarzalny w X)
          ga.drawImage(kafel, sx, sy, s1, sh, dx, dy, dw * f, dh); gn.drawImage(inn, sx, sy, s1, sh, dx, dy, dw * f, dh);
          if (f < 1) { ga.drawImage(kafel, 0, sy, sw - s1, sh, dx + dw * f, dy, dw * (1 - f), dh); gn.drawImage(inn, 0, sy, sw - s1, sh, dx + dw * f, dy, dw * (1 - f), dh); }
          ga.fillStyle = odcien; ga.fillRect(dx, dy, dw, dh); gr.fillStyle = `rgb(${rv},${rv},${rv})`; gr.fillRect(dx, dy, dw, dh); } }; // chropowatość lakieru klepki (0,27–0,35 — połysk)
      for (let rz = 0; rz < NR; rz++) {
        const y = rz * DS; const x0 = r() * TW; // styki desek przesunięte rząd do rzędu (zawinięte w kaflu)
        for (let d = 0; d < 2; d++) { const x = x0 + d * DL;
          for (let q = 0; q < PARKIET.rzedyKlepek; q++) { const yy = y + q * kw; // klepka na całą długość deski — długie, równe rzędy
            const sy = r() * (tpx - kw * tpx), sx0 = r() * tpx; const od = `rgba(${r() < 0.5 ? "255,246,230" : "120,80,40"},${(0.02 + r() * 0.04).toFixed(3)})`; const rv = Math.round(70 + r() * 18);
            for (let xx = 0; xx < DL - 1e-6; xx += 1) { const L = Math.min(1, DL - xx); // kafel słojów (1 m, ciągły w X) kładziony kolejno
              rysuj((x + xx) % TW, yy, L, kw, (sx0 + xx * tpx) % tpx, sy, L * tpx, kw * tpx, od, rv); } }
          ga.fillStyle = "rgba(80,52,25,0.22)"; for (const ox of [0, -TW]) ga.fillRect(((x % TW) + ox) * pxM, y * pxM, Math.max(1, pxM * 0.001), DS * pxM); } // styk desek
        ga.fillStyle = "rgba(80,52,25,0.16)"; ga.fillRect(0, y * pxM, ca.width, Math.max(1, pxM * 0.001)); // pióro-wpust wzdłuż desek
        ga.fillStyle = "rgba(90,60,30,0.08)"; ga.fillRect(0, (y + kw) * pxM, ca.width, Math.max(1, pxM * 0.0006)); } // spoina klepek w desce
      const tn = new THREE.CanvasTexture(cn); tn.wrapS = tn.wrapT = THREE.RepeatWrapping; tn.repeat.set(dl / TW, sz / TH); tn.anisotropy = 16; mat.normalMap = tn; mat.normalScale.set(0.12, 0.12);
      const ta = new THREE.CanvasTexture(ca); ta.colorSpace = THREE.SRGBColorSpace; ta.wrapS = ta.wrapT = THREE.RepeatWrapping; ta.repeat.set(dl / TW, sz / TH); ta.anisotropy = 16;
      const tr = new THREE.CanvasTexture(cr); tr.wrapS = tr.wrapT = THREE.RepeatWrapping; tr.repeat.set(dl / TW, sz / TH); dostosujTeksture(tr, undefined, { nazwa: "parkiet-chropowatosc", scena: "halaFP" }); mat.roughnessMap = tr; mat.roughness = 1;
      dostosujTeksture(tn, undefined, { nazwa: "parkiet-normalne", scena: "halaFP" }); dostosujTeksture(ta, undefined, { nazwa: "parkiet-albedo", scena: "halaFP" });
      mat.map = ta; mat.color.set(0xffffff); mat.needsUpdate = true; return;
    }
    ca = document.createElement("canvas"); ca.width = W; ca.height = H; ga = ca.getContext("2d")!; pxM = W / dl;
    {
      const kpx = PIASEK.kafelM * pxM; // kafel piasku = 2 m
      ga.fillStyle = `rgb(${PIASEK.kolor.map((v) => Math.round(v * 255)).join(',')})`; ga.fillRect(0, 0, W, H); // podkład — bez prześwitów między obróconymi kaflami
      for (let y = -kpx; y < H + kpx; y += kpx * 0.8) for (let x = -kpx; x < W + kpx; x += kpx * 0.8) {
        ga.save(); ga.translate(x + kpx / 2, y + kpx / 2); ga.rotate(r() * Math.PI * 2); ga.globalAlpha = 0.85; ga.drawImage(kafel, -kpx / 2, -kpx / 2, kpx, kpx); ga.restore();
      }
      for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * H, rr = (2 + r() * 6) * pxM; const gr = ga.createRadialGradient(x, y, 0, x, y, rr);
        gr.addColorStop(0, `rgba(${r() < 0.5 ? "255,245,225" : "150,120,80"},0.05)`); gr.addColorStop(1, "rgba(0,0,0,0)"); ga.fillStyle = gr; ga.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
      const tn = new THREE.Texture(inn); tn.wrapS = tn.wrapT = THREE.RepeatWrapping; tn.repeat.set(dl / PIASEK.kafelM, sz / PIASEK.kafelM); dostosujTeksture(tn, undefined, { nazwa: "piasek-normalne", scena: "plazaFP" }); tn.needsUpdate = true;
      mat.normalMap = tn; mat.normalScale.set(mokry ? 0.7 : 1.3, mokry ? 0.7 : 1.3); // wyraźne ziarno, zmarszczki i ślady stóp
    }
    if (mokry) { ga.globalCompositeOperation = "multiply"; ga.fillStyle = "rgb(178,168,155)"; ga.fillRect(0, 0, W, H); ga.globalCompositeOperation = "source-over"; mat.roughness = 0.6; }
    const ta = new THREE.CanvasTexture(ca); ta.colorSpace = THREE.SRGBColorSpace; dostosujTeksture(ta, undefined, { nazwa: "piasek-albedo", scena: "plazaFP" });
    mat.map = ta; mat.color.set(0xffffff); mat.needsUpdate = true;
  })().catch(() => undefined);
  return mat;
}
