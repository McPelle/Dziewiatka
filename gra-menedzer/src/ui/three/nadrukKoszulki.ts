// 2.3.0 — NUMER I NAZWISKO W TKANINIE. Dotąd była to płaska kartka 0,3 × 0,3 m przypięta do jednej kości kręgosłupa, ok. 5 cm za
// plecami: przy obrocie wystawała za zawodnika, przy wślizgu wisiała nad nim, a z kamery TV w ogóle jej nie było. Teraz nadruk
// maluje materiał koszulki (rzut z pozy spoczynkowej, jak projekt kompletu): leży dokładnie na tkaninie, gnie się i faluje razem
// z nią, jest na każdym poziomie szczegółu i nie kosztuje osobnego wywołania rysowania.
// Wymiary jak w przepisach (Podręcznik marketingowy PZPN 2025/26 art. 6 ust. 10–16, FIFA Equipment Regulations): numer na plecach
// 25–35 cm, nazwisko nad numerem wielkimi literami 5,5–7,5 cm, numer na przodzie prawej nogawki 10–12 cm, z przodu koszulki 10–15 cm.
// Położenie, wysokości i jednolite pole pod numerem na koszulkach w pasy — wspólne z rysunkiem kompletu (numerPlecow.ts: PLECY).
import * as THREE from "three";
import type { KrojNapisu } from "../../engine/wygladDodatki";
import { kontrast } from "../../engine/generatorNaszywek/rekawy";
import { ZWEZENIE_KROJU, fontKroju, tekstKrojem } from "./krojNapisu";
import { PLECY, Y_NUMERU, wzorZPolem } from "./numerPlecow";
import { kolorNapisow, ukladPiersi, type ProjektStroju } from "./wzorStroju";

/** Położenie i wysokości w pozie spoczynkowej modelu [m]; wysokość = cyfra / wersalik, nie rozmiar czcionki. */
export const NADRUK = {
  pole: { szer: 0.32, gora: 1.556, wys: 0.388 }, numer: { y: Y_NUMERU, wys: PLECY.numer, maxSzer: PLECY.szer }, nazwisko: { y: PLECY.yNazwiska, wys: PLECY.litery, maxSzer: PLECY.szerNazwiska },
  nogawka: { x: -0.1, y: 0.86, wys: 0.11 },
} as const;
const rgbHex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) || 0), roznica = (a: string, b: string) => { const A = rgbHex(a), B = rgbHex(b); return A.reduce((s, v, i) => s + Math.abs(v - B[i]), 0); }, jasny = (h: string) => { const [r, g, b] = rgbHex(h); return r * 0.2126 + g * 0.7152 + b * 0.0722 > 128; };
/** Kolor i obwódka napisów kompletu oraz numer z przodu — te same zasady co malowanie projektu (wzorStroju.malujProjekt). */
export function napisyProjektu(p: ProjektStroju): { kolor: string; obwodka: string | null; przod: { cx: number; cy: number; h: number } | null; spodenki: string; /** jednolite pole pod numerem i nazwiskiem na koszulce w pasy */ pole: string | null } {
  const e = p.edycja?.kolorNapisow, w = p.wyglad?.kolorNumerow, kolor = e && roznica(e, p.baza) > 200 ? e : w && kontrast(w, p.baza) >= 2.5 ? w : kolorNapisow(p), wzor = wzorZPolem(p.wzor), nr = ukladPiersi(p).numer;
  return { kolor, obwodka: wzor ? (jasny(kolor) ? "#151515" : "#ffffff") : roznica(p.dodatek, p.baza) > 200 && roznica(p.dodatek, kolor) > 200 ? p.dodatek : null, przod: nr ? { cx: nr.cx, cy: nr.cy, h: nr.h } : null, spodenki: e && roznica(e, p.spodenki) > 200 ? e : jasny(p.spodenki) ? "#151515" : "#ffffff", pole: wzor ? p.baza : null };
}
const PX_CM = 11, MAKS_JASNOSC = 0.86;

export interface NadrukKoszulki {
  /** maska: R — litery i cyfry, G — obwódka (na jednolitym polu tylko z przodu) */ tex: THREE.DataTexture;
  /** pola: środek x, góra y, szerokość, wysokość */ tyl: THREE.Vector4; przod: THREE.Vector4; nogawka: THREE.Vector4;
  /** pasmo samego numeru w masce (dla przodu i nogawki) */ pas: THREE.Vector2;
  kolor: THREE.Color; obwodka: THREE.Color; kolorNogawki: THREE.Color;
  /** pole pod numerem z tyłu: pół szerokości (0 — bez pola), środek y, pół wysokości, promień rogu [m] */ pole: THREE.Vector4; kolorPola: THREE.Color;
  /** 0 — numer jest już w projekcie kompletu */ waga: { value: number };
  maluj(o: { nr: number | string; nazwisko?: string; kolor: string; kroj?: KrojNapisu; obwodka?: string | null; pole?: string | null; /** najjaśniejszy kolor pola (koszulka bez projektu ma biel przyciemnioną) */ poleMaks?: number; tasma?: (g: CanvasRenderingContext2D, x: number, y: number, h: number) => void }): void;
}
const kolorNadruku = (c: THREE.Color, hex: string) => { c.set(hex); const m = Math.max(c.r, c.g, c.b); if (m > MAKS_JASNOSC) c.multiplyScalar(MAKS_JASNOSC / m); return c; };
/** Rozmiar czcionki i przesunięcie, przy których cyfry (wersaliki) mają dokładnie zadaną wysokość i środek. */
function miara(g: CanvasRenderingContext2D, wzor: string, kroj: KrojNapisu | undefined, wys: number): { H: number; dy: number } {
  g.save(); g.font = fontKroju(kroj, 100); g.textAlign = "center"; g.textBaseline = "middle"; const m = g.measureText(wzor), a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent; g.restore();
  if (!(a + d > 30)) return { H: wys / 0.716, dy: 0 };
  const H = (wys * 100) / (a + d + (kroj === "zaokraglony" ? 8 : 0)) /* krój zaokrąglony: litery pogrubione obrysem 0,08 H */; return { H, dy: ((a - d) / 2) * (H / 100) };
}
/** Nadruk osoby. `lekka` — mniejsza maska (telefon, osoby w tle). */
export function nowyNadruk(o: { lekka?: boolean; /** numer z przodu koszulki: środek i wysokość cyfr [m] */ przod?: { cx: number; cy: number; h: number } | null; /** numer na prawej nogawce */ nogawka?: string | null; waga?: () => number } = {}): NadrukKoszulki {
  const s = PX_CM * 100 * (o.lekka ? 0.6 : 1), W = Math.round((NADRUK.pole.szer * s) / 4) * 4, Hp = Math.round((NADRUK.pole.wys * s) / 4) * 4;
  const tex = new THREE.DataTexture(new Uint8Array(W * Hp * 2), W, Hp, THREE.RGFormat, THREE.UnsignedByteType);
  tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 8; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.name = "nadruk";
  const N = NADRUK, wP = N.pole.gora - N.numer.y; // odległość środka cyfr od góry pola
  const pole = (cx: number, cy: number, h: number) => { const k = h / N.numer.wys; return new THREE.Vector4(cx, cy + wP * k, N.pole.szer * k, N.pole.wys * k); };
  const zero = () => new THREE.Vector4(0, 0, 0, 1);
  const n: NadrukKoszulki = {
    tex, tyl: new THREE.Vector4(0, N.pole.gora, N.pole.szer, N.pole.wys), przod: o.przod ? pole(o.przod.cx, o.przod.cy, o.przod.h) : zero(), nogawka: o.nogawka ? pole(N.nogawka.x, N.nogawka.y, N.nogawka.wys) : zero(),
    pas: new THREE.Vector2((wP - N.numer.wys / 2 - 0.011) / N.pole.wys, 1), kolor: new THREE.Color(1, 1, 1), obwodka: new THREE.Color(0, 0, 0), kolorNogawki: kolorNadruku(new THREE.Color(), o.nogawka ?? "#ffffff"), pole: new THREE.Vector4(), kolorPola: new THREE.Color(1, 1, 1),
    waga: o.waga ? { get value() { return o.waga!(); } } as { value: number } : { value: 1 },
    maluj(p) {
      const c = document.createElement("canvas"); c.width = W; c.height = Hp; const g = c.getContext("2d", { willReadFrequently: true }); if (!g) return;
      g.fillStyle = "#000000"; g.fillRect(0, 0, W, Hp);
      const y = (m: number) => ((N.pole.gora - m) / N.pole.wys) * Hp, x = W / 2;
      let najszer = 0; const pisz = (t: string, wzor: string, z: { y: number; wys: number; maxSzer: number }, grub: number) => { const m0 = miara(g, wzor, p.kroj, z.wys * s), maxW = z.maxSzer * s; g.save(); g.font = fontKroju(p.kroj, m0.H); const w0 = g.measureText(t).width * ZWEZENIE_KROJU(p.kroj), ile = maxW / Math.max(1, w0); g.restore(); const niz = ile < 0.7 ? Math.max(0.055 / PLECY.litery, ile / 0.7) : 1 /* długie nazwisko: litery trochę niższe (najmniej 5,5 cm, jak w przepisach), dopiero potem węższe — kreski zostają grube i czytelne */, H = m0.H * niz, yy = y(z.y) + m0.dy * niz;
        if (p.obwodka) tekstKrojem(g, t, x, yy, H, p.kroj, "#00ff00", { obw: "#00ff00", grubObw: grub, maxW });
        g.globalCompositeOperation = "lighter"; tekstKrojem(g, t, x, yy, H, p.kroj, "#ff0000", { maxW }); g.globalCompositeOperation = "source-over"; najszer = Math.max(najszer, Math.min(maxW, w0 * niz) / s); };
      if (p.nazwisko?.trim()) pisz(p.nazwisko.trim().toLocaleUpperCase("pl-PL"), "E", N.nazwisko, 0.12);
      if (p.tasma) { g.globalCompositeOperation = "lighter"; p.tasma(g, x, y(N.numer.y), N.numer.wys * s); g.globalCompositeOperation = "source-over"; najszer = N.numer.maxSzer * 0.8; } else pisz(String(p.nr), "0", N.numer, 0.06);
      const D = g.getImageData(0, 0, W, Hp).data, M = tex.image.data as unknown as Uint8Array; for (let i = 0, j = 0; i < D.length; i += 4) { M[j++] = D[i]; M[j++] = D[i + 1]; }
      c.width = c.height = 0; tex.needsUpdate = true; kolorNadruku(n.kolor, p.kolor); if (p.obwodka) kolorNadruku(n.obwodka, p.obwodka);
      if (p.pole) { const q = PLECY.zapas, gora = (p.nazwisko?.trim() ? N.nazwisko.y + N.nazwisko.wys / 2 : N.numer.y + N.numer.wys / 2) + q, dol = N.numer.y - N.numer.wys / 2 - q; n.pole.set(najszer / 2 + q, (gora + dol) / 2, (gora - dol) / 2, PLECY.promien); n.kolorPola.set(p.pole); const m = Math.max(n.kolorPola.r, n.kolorPola.g, n.kolorPola.b); if (m > (p.poleMaks ?? 1)) n.kolorPola.multiplyScalar((p.poleMaks ?? 1) / m); } else n.pole.set(0, 0, 0, 0);
    },
  };
  return n;
}
export const uniformyNadruku = (n: NadrukKoszulki) => ({ uNadT: { value: n.tex }, uNadTyl: { value: n.tyl }, uNadPrz: { value: n.przod }, uNadPas: { value: n.pas }, uNadK: { value: n.kolor }, uNadO: { value: n.obwodka }, uNadW: n.waga, uNadN: { value: n.nogawka }, uNadKN: { value: n.kolorNogawki }, uNadPl: { value: n.pole }, uNadPK: { value: n.kolorPola } });
/** `nadruk(c, p, sila)` — kolor koszulki `c` w punkcie `p` pozy spoczynkowej z numerem i nazwiskiem; `nadrukNog` — numer na nogawce. */
export const NADRUK_GLSL = /* glsl */ `
uniform sampler2D uNadT; uniform vec4 uNadTyl; uniform vec4 uNadPrz; uniform vec2 uNadPas; uniform vec3 uNadK; uniform vec3 uNadO; uniform float uNadW; uniform vec4 uNadN; uniform vec3 uNadKN; uniform vec4 uNadPl; uniform vec3 uNadPK;
float gNadruk = 0.0;
vec3 nadruk(vec3 c, vec3 p, float sila) {
  vec2 a = vec2(0.5 - (p.x - uNadTyl.x) / uNadTyl.z, (uNadTyl.y - p.y) / uNadTyl.w), w = step(abs(a - 0.5), vec2(0.5));
  float tyl = 1.0 - smoothstep(-0.045, -0.02, p.z);
  vec2 m = texture2D(uNadT, a).rg * w.x * w.y * tyl; // poza polem nic (brzeg maski nie rozlewa się po koszulce)
  if (uNadPl.x > 0.0) { // jednolite pole pod numerem i nazwiskiem (koszulka w pasy): prostokąt z zaokrąglonymi rogami, litery bez obwódki
    vec2 q = abs(p.xy - vec2(uNadTyl.x, uNadPl.y)) - uNadPl.xz + uNadPl.w; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uNadPl.w, e = max(fwidth(d), 0.0004);
    c = mix(c, uNadPK, (1.0 - smoothstep(-e, e, d)) * tyl * uNadW * sila); m.g = 0.0; }
  if (uNadPrz.z > 0.0) { vec2 b = vec2(0.5 + (p.x - uNadPrz.x) / uNadPrz.z, (uNadPrz.y - p.y) / uNadPrz.w);
    m += texture2D(uNadT, b).rg * smoothstep(0.02, 0.045, p.z) * step(uNadPas.x, b.y) * step(b.y, uNadPas.y) * step(abs(b.x - 0.5), 0.5); }
  m *= uNadW * sila; gNadruk = m.r;
  return mix(mix(c, uNadO, min(m.g, 1.0)), uNadK, min(m.r, 1.0));
}
vec3 nadrukNog(vec3 c, vec3 p) {
  if (uNadN.z <= 0.0) return c;
  vec2 b = vec2(0.5 + (p.x - uNadN.x) / uNadN.z, (uNadN.y - p.y) / uNadN.w);
  return mix(c, uNadKN, min(1.0, texture2D(uNadT, b).r * uNadW * smoothstep(0.0, 0.03, p.z) * step(uNadPas.x, b.y) * step(b.y, uNadPas.y) * step(abs(b.x - 0.5), 0.5)));
}
`;
/** Numer na nogawce w zwykłym materiale spodenek (pełna postać). */
export function nadrukNaSpodenkach(m: THREE.Material, n: NadrukKoszulki): void {
  if (n.nogawka.z <= 0) return; const przed = m.onBeforeCompile?.bind(m), klucz = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => { przed?.(sh, r); Object.assign(sh.uniforms, uniformyNadruku(n));
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPozN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPozN = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vPozN;${NADRUK_GLSL}`).replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = nadrukNog(diffuseColor.rgb, vPozN);"); };
  m.customProgramCacheKey = () => `${klucz()}|nadrukNog`;
}
