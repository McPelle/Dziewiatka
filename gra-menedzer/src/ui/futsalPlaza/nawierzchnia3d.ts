// 2.1.19 (sesja 3, D1 „wszystko w 4K”) — nawierzchnie hali i areny plażowej składane w przeglądarce do 4096 px z kafli generatora
// (scripts/generatory/nawierzchnie.py → nawierzchnieDane.ts). Parkiet sportowy wg producenta (Junckers, deska sportowa): deski 129 mm × 3,7 m,
// każda z dwóch rzędów klepek (~64,5 mm), łączone na pióro-wpust z przesuniętymi stykami; jasne drewno o równym usłojeniu (klon / buk),
// lakier PU półmatowy (Silkmatt) — źródła w README (P-nawierzchnie). Długości klepek w desce i odcień — model. Piasek: kafle z losowym obrotem i przesunięciem + makro-falowanie
// jasności (bez widocznego powtarzania), mapa normalnych ziaren i zmarszczek. Słabsze urządzenia — 2048 px (lekka grafika). Deterministycznie.
import { naTelefonie } from "./tekstury4kFP";
import * as THREE from "three";
import { PAR_DREWNO_A, PAR_DREWNO_N, PIA_A, PIA_N } from "./nawierzchnieDane";
import { zrodlo4k, dostosujTeksture, ustawLekkaFP } from "./tekstury4kFP";
import type { PodlogaHali, PiasekAreny } from "./generatorObiektow";
import { skompresuj as naKarte } from "../jakosc4k/kompresjaNaKarcie";
/** Gotowy obraz nawierzchni już się nie zmienia: ASTC na karcie (parkiet 2865×2897: 42 → 11 MB, piasek 4096×3328: 69 → 18 MB); gdzie karta nie umie, zostaje zwykły. */
const scisnij = (t: THREE.Texture): void => { if ((t as THREE.CanvasTexture).isCanvasTexture) void naKarte(t); };

export const PARKIET = { deska: [0.129, 3.7] as [number, number], rzedyKlepek: 2, dlKlepki: [0.4, 1.4] as [number, number], kolor: [0.9, 0.76, 0.56] as [number, number, number] }; // deska — Junckers; klepki i barwa — model
export const PIASEK = { kolor: [0.86, 0.76, 0.58] as [number, number, number], kafelM: 2 };
const obraz = (src: string) => new Promise<HTMLImageElement>((ok, zle) => { const im = new Image(); im.onload = () => ok(im); im.onerror = zle; im.src = src; });
const losZ = (z: number) => () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };

/** Kafel w kolorach (R jasność, G słoje/ciemne ziarna, B pory/jasne ziarna → barwa). */
function kolorujKafel(im: HTMLImageElement, rodzaj: "drewno" | "piasek", Kw?: [number, number, number]): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d")!; g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height); const p = d.data; const K = Kw ?? (rodzaj === "drewno" ? PARKIET.kolor : PIASEK.kolor);
  for (let i = 0; i < p.length; i += 4) {
    const a = p[i] / 255, b = p[i + 1] / 255, e = p[i + 2] / 255;
    const m = rodzaj === "drewno" ? (0.88 + 0.18 * a) * (1 - 0.1 * b) * (1 - 0.08 * e) : (0.78 + 0.4 * a) * (1 - 0.45 * b);
    const dod = rodzaj === "piasek" ? 0.12 * e : 0;
    p[i] = Math.min(255, (K[0] * m + dod) * 255); p[i + 1] = Math.min(255, (K[1] * m + dod) * 255); p[i + 2] = Math.min(255, (K[2] * m + dod) * 255);
  }
  g.putImageData(d, 0, 0); return c;
}

/** Materiał nawierzchni dla płaszczyzny `dl` × `sz` m (płaszczyzna obrócona −90° wokół X, UV 0..1). Tekstury dochodzą asynchronicznie. */
/** `boisko` — prostokąt boiska w układzie płaszczyzny (środek cx, cz; wymiary L × S) dla podłóg PU i mokrych plam piasku. */
export interface OpcjeNawierzchni { mokry?: boolean; podloga?: PodlogaHali; piasek?: PiasekAreny; ziarno?: number; boisko?: { L: number; S: number; cx: number; cz: number } }
export function materialNawierzchni(dysc: "futsal" | "plaza", dl: number, sz: number, lekka: boolean, o: OpcjeNawierzchni = {}): THREE.MeshPhysicalMaterial {
  const fut = dysc === "futsal"; const mokry = !fut && !!o.mokry; const pd = o.podloga; const pu = fut && pd?.typ === "pu"; // piasek po deszczu / burzy (P139) — ciemniejszy i gładszy (wartości — model)
  const kolDrewna = pd?.odcien ?? PARKIET.kolor, kolPiasku = o.piasek?.odcien ?? PIASEK.kolor; const polysk = pd?.polysk ?? 0.8;
  const mat = new THREE.MeshPhysicalMaterial({ color: pu ? new THREE.Color(pd!.puObrzeze!) : fut ? new THREE.Color(...kolDrewna) : new THREE.Color(...kolPiasku), roughness: pu ? 0.72 : fut ? 0.42 : 0.96, metalness: 0, specularIntensity: pu ? 0.35 : 1,
    clearcoat: pu ? 0.04 : fut ? 0.3 + 0.6 * polysk : 0, clearcoatRoughness: fut ? 0.3 - 0.2 * polysk : 0.12 /* lakier: od Ultra Matt do połysku (wartości — model) */ });
  if (typeof document === "undefined") return mat;
  ustawLekkaFP(lekka); const W = zrodlo4k(sz / dl); const H = Math.max(256, Math.round(W * sz / dl / 64) * 64);
  void (async () => {
    const r = losZ(o.ziarno ?? (fut ? 4242 : 777));
    if (pu) { // podłoga sportowa PU / winyl: warstwa wierzchnia tłoczona (kalandrowana) — boisko i strefa w różnych kolorach (MODEL barw)
      const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d")!; const pxM = W / dl; const hx = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
      x.fillStyle = hx(pd!.puObrzeze!); x.fillRect(0, 0, W, H); const b = o.boisko ?? { L: dl - 8, S: sz - 8, cx: 0, cz: 0 };
      x.fillStyle = hx(pd!.puBoisko!); x.fillRect((dl / 2 + b.cx - b.L / 2) * pxM, (sz / 2 + b.cz - b.S / 2) * pxM, b.L * pxM, b.S * pxM);
      for (let i = 0; i < 30; i++) { const gx = r() * W, gy = r() * H, rr = (1 + r() * 4) * pxM; const g2 = x.createRadialGradient(gx, gy, 0, gx, gy, rr); g2.addColorStop(0, `rgba(${r() < 0.5 ? "255,255,255" : "0,0,0"},0.03)`); g2.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g2; x.fillRect(gx - rr, gy - rr, 2 * rr, 2 * rr); }
      const ta = new THREE.CanvasTexture(c); ta.colorSpace = THREE.SRGBColorSpace; dostosujTeksture(ta, undefined, { nazwa: "pu-albedo", scena: "halaFP" });
      const cn = document.createElement("canvas"); cn.width = cn.height = 256; const xn = cn.getContext("2d")!; const d = xn.createImageData(256, 256);
      for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 128 + (r() - 0.5) * 40; d.data[i + 1] = 128 + (r() - 0.5) * 40; d.data[i + 2] = 255; d.data[i + 3] = 255; } xn.putImageData(d, 0, 0);
      const tn = new THREE.CanvasTexture(cn); tn.wrapS = tn.wrapT = THREE.RepeatWrapping; tn.repeat.set(dl / 0.25, sz / 0.25); dostosujTeksture(tn, undefined, { nazwa: "pu-normalne", scena: "halaFP" });
      mat.map = ta; scisnij(ta); mat.normalMap = tn; mat.normalScale.set(0.25, 0.25); mat.color.set(0xffffff); mat.needsUpdate = true; return;
    }
    const [ia, inn] = await Promise.all([obraz(fut ? PAR_DREWNO_A : PIA_A), obraz(fut ? PAR_DREWNO_N : PIA_N)]);
    const kafel = kolorujKafel(ia, fut ? "drewno" : "piasek", fut ? kolDrewna : kolPiasku);
    let ca: HTMLCanvasElement, ga: CanvasRenderingContext2D, pxM: number;
    if (fut) {
      // kafel powtarzalny: 2 deski długości × 58 desek szerokości (7,4 × 7,48 m) w W px → ~550 px/m (klepka ~35 px) — ostrość z bliska (D1)
      const K = pd?.klepka; const DS = K?.szer ?? PARKIET.deska[0], DL = K?.dlDeski ?? PARKIET.deska[1], RZ = K?.rzedy ?? PARKIET.rzedyKlepek; const kw = DS / RZ;
      const TW = 2 * DL, NR = Math.round(7.5 / DS), TH = NR * DS; const pojedyncze = RZ === 1; // klepka pojedyncza (MFMA 57 / 83 mm) — losowe długości
      const rv0 = 255 * (0.5 - 0.28 * polysk); // chropowatość lakieru wg połysku
      const WK = naTelefonie(W, Math.min(W, Math.floor(Math.sqrt(8.3e6 * TW / TH)))); // telefon: płótno pod limitem przeglądarki iPhone'a (16,7 mln px), 42 MB zamiast 134 MB karty
      ca = document.createElement("canvas"); ca.width = WK; ca.height = Math.round(WK * TH / TW); ga = ca.getContext("2d")!; pxM = WK / TW;
      const cn = document.createElement("canvas"); cn.width = ca.width >> 1; cn.height = ca.height >> 1; const gn = cn.getContext("2d")!; gn.scale(cn.width / ca.width, cn.height / ca.height);
      const cr = document.createElement("canvas"); cr.width = ca.width >> 2; cr.height = ca.height >> 2; const gr = cr.getContext("2d")!; gr.scale(cr.width / ca.width, cr.height / ca.height); // chropowatość lakieru (kanał G)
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
          for (let q = 0; q < RZ; q++) { const yy = y + q * kw; // klepka na całą długość deski (deska wielorzędowa) albo klepki o losowych długościach
            let x1 = 0; while (x1 < DL - 1e-6) { const Lk = pojedyncze ? Math.min(DL - x1, (K?.dlKlepki[0] ?? 0.6) + r() * ((K?.dlKlepki[1] ?? 2) - (K?.dlKlepki[0] ?? 0.6))) : DL;
              const sy = r() * (tpx - kw * tpx), sx0 = r() * tpx; const od = `rgba(${r() < 0.5 ? "255,246,230" : "120,80,40"},${(0.02 + r() * 0.04).toFixed(3)})`; const rv = Math.round(rv0 + r() * 18);
              for (let xx = 0; xx < Lk - 1e-6; xx += 1) { const L = Math.min(1, Lk - xx); // kafel słojów (1 m, ciągły w X) kładziony kolejno
                rysuj((x + x1 + xx) % TW, yy, L, kw, (sx0 + xx * tpx) % tpx, sy, L * tpx, kw * tpx, od, rv); }
              if (pojedyncze) { ga.fillStyle = "rgba(80,52,25,0.2)"; for (const ox of [0, -TW]) ga.fillRect((((x + x1) % TW) + ox) * pxM, yy * pxM, Math.max(1, pxM * 0.001), kw * pxM); }
              x1 += Lk; } }
          ga.fillStyle = "rgba(80,52,25,0.22)"; for (const ox of [0, -TW]) ga.fillRect(((x % TW) + ox) * pxM, y * pxM, Math.max(1, pxM * 0.001), DS * pxM); } // styk desek
        ga.fillStyle = "rgba(80,52,25,0.16)"; ga.fillRect(0, y * pxM, ca.width, Math.max(1, pxM * 0.001)); // pióro-wpust wzdłuż desek
        ga.fillStyle = "rgba(90,60,30,0.08)"; ga.fillRect(0, (y + kw) * pxM, ca.width, Math.max(1, pxM * 0.0006)); } // spoina klepek w desce
      const tn = new THREE.CanvasTexture(cn); tn.wrapS = tn.wrapT = THREE.RepeatWrapping; tn.repeat.set(dl / TW, sz / TH); tn.anisotropy = 16; mat.normalMap = tn; mat.normalScale.set(0.12, 0.12);
      const ta = new THREE.CanvasTexture(ca); ta.colorSpace = THREE.SRGBColorSpace; ta.wrapS = ta.wrapT = THREE.RepeatWrapping; ta.repeat.set(dl / TW, sz / TH); ta.anisotropy = 16;
      const tr = new THREE.CanvasTexture(cr); tr.wrapS = tr.wrapT = THREE.RepeatWrapping; tr.repeat.set(dl / TW, sz / TH); dostosujTeksture(tr, undefined, { nazwa: "parkiet-chropowatosc", scena: "halaFP" }); mat.roughnessMap = tr; mat.roughness = 1;
      dostosujTeksture(tn, undefined, { nazwa: "parkiet-normalne", scena: "halaFP" }); dostosujTeksture(ta, undefined, { nazwa: "parkiet-albedo", scena: "halaFP" });
      scisnij(ta);
      mat.map = ta; mat.color.set(0xffffff); mat.needsUpdate = true; return;
    }
    ca = document.createElement("canvas"); ca.width = W; ca.height = H; ga = ca.getContext("2d")!; pxM = W / dl;
    {
      const kpx = PIASEK.kafelM * pxM; // kafel piasku = 2 m
      ga.fillStyle = `rgb(${kolPiasku.map((v) => Math.round(v * 255)).join(',')})`; ga.fillRect(0, 0, W, H); // podkład — bez prześwitów między obróconymi kaflami
      for (let y = -kpx; y < H + kpx; y += kpx * 0.8) for (let x = -kpx; x < W + kpx; x += kpx * 0.8) {
        ga.save(); ga.translate(x + kpx / 2, y + kpx / 2); ga.rotate(r() * Math.PI * 2); ga.globalAlpha = 0.85; ga.drawImage(kafel, -kpx / 2, -kpx / 2, kpx, kpx); ga.restore();
      }
      for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * H, rr = (2 + r() * 6) * pxM; const gr = ga.createRadialGradient(x, y, 0, x, y, rr);
        gr.addColorStop(0, `rgba(${r() < 0.5 ? "255,245,225" : "150,120,80"},0.05)`); gr.addColorStop(1, "rgba(0,0,0,0)"); ga.fillStyle = gr; ga.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
      const pa = o.piasek; if (pa) { const b = o.boisko ?? { L: dl - 12, S: sz - 12, cx: 0, cz: 0 }; const bx = (x0: number) => (dl / 2 + b.cx + x0) * pxM, bz = (z0: number) => (sz / 2 + b.cz + z0) * pxM;
        for (let i = 0; i < Math.round(pa.mokre * 18); i++) { const gx = bx((r() - 0.5) * (b.L + 6)), gy = bz((r() - 0.5) * (b.S + 6)), rr = (0.8 + r() * 3) * pxM; // mokre plamy (polewanie / deszcz) — ciemniejszy piasek
          const g2 = ga.createRadialGradient(gx, gy, 0, gx, gy, rr); g2.addColorStop(0, "rgba(95,75,50,0.28)"); g2.addColorStop(0.7, "rgba(95,75,50,0.12)"); g2.addColorStop(1, "rgba(95,75,50,0)"); ga.fillStyle = g2; ga.fillRect(gx - rr, gy - rr, 2 * rr, 2 * rr); }
        if (pa.grabienie > 0.4) { ga.globalAlpha = (pa.grabienie - 0.4) * 0.25; for (let zz = -b.S / 2 - 3; zz < b.S / 2 + 3; zz += 0.06) { ga.fillStyle = Math.round(zz / 0.06) % 2 ? "rgb(255,248,230)" : "rgb(120,95,60)"; ga.fillRect(bx(-b.L / 2 - 3), bz(zz), (b.L + 6) * pxM, Math.max(1, 0.025 * pxM)); } ga.globalAlpha = 1; } } // ślady grabienia przed meczem
      const tn = new THREE.Texture(inn); tn.wrapS = tn.wrapT = THREE.RepeatWrapping; tn.repeat.set(dl / PIASEK.kafelM, sz / PIASEK.kafelM); dostosujTeksture(tn, undefined, { nazwa: "piasek-normalne", scena: "plazaFP" }); tn.needsUpdate = true;
      mat.normalMap = tn; mat.normalScale.set(mokry ? 0.7 : 1.3, mokry ? 0.7 : 1.3); // wyraźne ziarno, zmarszczki i ślady stóp
    }
    if (mokry) { ga.globalCompositeOperation = "multiply"; ga.fillStyle = "rgb(178,168,155)"; ga.fillRect(0, 0, W, H); ga.globalCompositeOperation = "source-over"; mat.roughness = 0.6; }
    const ta = new THREE.CanvasTexture(ca); ta.colorSpace = THREE.SRGBColorSpace; dostosujTeksture(ta, undefined, { nazwa: "piasek-albedo", scena: "plazaFP" });
    scisnij(ta);
    mat.map = ta; mat.color.set(0xffffff); mat.needsUpdate = true;
  })().catch(() => undefined);
  return mat;
}
