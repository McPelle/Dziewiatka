// 2.3.0 (pamięć telefonu): dwa rodzaje małych obrazów liczonych w grze leżały podwójnie — na karcie i w pamięci strony: światło z kształtu głowy każdej osoby (ok. 14 MB) i nadruk każdej koszulki
// (ok. 12 MB). Po wysłaniu kopia ze strony znika; kto jej potrzebuje, dostaje te same bajty z karty. Zasady jak w naKarcie.ts: przed końcem sceny, zejściem gry w tło i skasowaniem obrazu dane wracają.
import * as THREE from "three";

export const NAZWY_OBRAZOW: ReadonlySet<string> = new Set(["normalneOsoby", "nadruk", "porySkory"]);
type Obraz = { data: Uint8Array; width: number; height: number }; type Wpis = { o: Obraz; w: WebGLTexture; kan: number; s?: number };
/** Obrazy zgłoszone przez tych, którzy je liczą (sceny nie mają ich w materiałach, tylko w uniformach). */ const zgloszone = new Set<WeakRef<THREE.Texture>>();
export function zglosObraz(t: THREE.Texture): void { if (zgloszone.size > 600) for (const w of zgloszone) if (!w.deref()) zgloszone.delete(w); zgloszone.add(new WeakRef(t)); }
export const stanObrazow = { oddane: 0, mb: 0, wrocilo: 0, brak: 0, rozne: 0 };
const okno = (): { __naKarcieSuma?: boolean; __obrazy?: unknown } => (typeof window !== "undefined" ? window : globalThis) as never;
const zwykly = (o: Obraz, d: Uint8Array) => Object.defineProperty(o, "data", { configurable: true, enumerable: true, writable: true, value: d });
const suma = (U: Uint8Array): number => { let a = 2166136261; for (let i = 0; i < U.length; i++) a = Math.imul(a ^ U[i], 16777619); return a >>> 0; };

/** Największy poziom obrazu z karty, bajt w bajt; null, gdy karta odmawia. Stan karty zostaje jak był. */
export function zKarty(gl: WebGL2RenderingContext, w: WebGLTexture, W: number, H: number, kan: number): Uint8Array | null {
  if (gl.isContextLost()) return null; const byl = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING) as WebGLFramebuffer | null, pak = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING) as WebGLBuffer | null, f = gl.createFramebuffer();
  try {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f); if (pak) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, w, 0);
    if (gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return null; const A = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); if (kan === 4) return A;
    const d = new Uint8Array(W * H * kan); for (let i = 0, n = W * H; i < n; i++) for (let k = 0; k < kan; k++) d[i * kan + k] = A[i * 4 + k]; return d;
  } finally { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, byl); if (pak) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pak); gl.deleteFramebuffer(f); }
}

export class ObrazyNaKarcie {
  private oddane = new Map<WebGLTexture, Wpis>(); private czytane = new WeakSet<object>(); private stop = false;
  constructor(private gl: WebGL2RenderingContext, private wpis: (t: THREE.Texture) => { __webglTexture?: WebGLTexture; __version?: number }) {
    okno().__obrazy = stanObrazow; const usun = gl.deleteTexture.bind(gl); gl.deleteTexture = (t) => { if (t) { const z = this.oddane.get(t); if (z) this.wroc(z); } usun(t); };
  }
  private wroc(z: Wpis): Uint8Array { this.oddane.delete(z.w); let d = zKarty(this.gl, z.w, z.o.width, z.o.height, z.kan); if (!d) { stanObrazow.brak++; d = new Uint8Array(z.o.width * z.o.height * z.kan); } else if (z.s !== undefined && suma(d) !== z.s) stanObrazow.rozne++; stanObrazow.wrocilo++; zwykly(z.o, d); return d; }
  /** Jeden obraz; wraca false, gdy nie ma czego oddać (jeszcze niewysłany, zmieniony po wysłaniu, czytany w tej scenie). */
  jeden(t: THREE.Texture | null | undefined): boolean {
    if (this.stop || !t || !NAZWY_OBRAZOW.has(t.name) || !(t as THREE.DataTexture).isDataTexture || t.type !== THREE.UnsignedByteType) return false; const o = t.image as Obraz, kan = t.format === THREE.RGBAFormat ? 4 : t.format === THREE.RGFormat ? 2 : 0;
    if (!kan || !o || this.czytane.has(o) || Object.getOwnPropertyDescriptor(o, "data")?.get) return false; const D = o.data, p = this.wpis(t), w = p.__webglTexture;
    if (!(D instanceof Uint8Array) || D.length !== o.width * o.height * kan || D.length < 4096 || !w || p.__version !== t.version || t.version === 0 || this.oddane.has(w) || t.flipY || t.premultiplyAlpha || (t.colorSpace as string) === THREE.SRGBColorSpace) return false;
    const z: Wpis = { o, w, kan, ...(okno().__naKarcieSuma ? { s: suma(D) } : {}) }; this.oddane.set(w, z); stanObrazow.oddane++; stanObrazow.mb += D.byteLength / 1048576; this.podmien(z); return true;
  }
  /** Osobno, żeby domknięcia nie trzymały oddanych bajtów. */
  private podmien(z: Wpis): void { Object.defineProperty(z.o, "data", { configurable: true, enumerable: true, get: () => { this.czytane.add(z.o); return this.wroc(z); }, set: (d: Uint8Array) => { this.oddane.delete(z.w); this.czytane.add(z.o); zwykly(z.o, d); } }); }
  /** Zgłoszone obrazy po kawałku; false, gdy coś zostało. */
  porcja(ms = Infinity): boolean { if (this.stop || this.gl.isContextLost()) return true; const t0 = performance.now(); let n = 0; for (const w of zgloszone) { const t = w.deref(); if (!t) { zgloszone.delete(w); continue; } if (n && performance.now() - t0 > ms) return false; if (this.jeden(t)) n++; } return true; }
  wrocWszystko(): void { for (const z of [...this.oddane.values()]) this.wroc(z); }
  koniec(): void { this.stop = true; this.wrocWszystko(); this.wpis = () => ({}); /* karta bywa trzymana po meczu, a przez nią ten obiekt: nie może trzymać renderera i sceny */ }
  get ile(): number { return this.oddane.size; }
}

/** Mapy cieni: głębia 16 bitów zamiast 24 (telefon: 10 MB mniej). Służy tylko do wyboru najbliższej powierzchni; sam cień czyta dokładną odległość z obrazu obok, więc wygląda tak samo. */
export function lekkaGlebiaCieni(gl: WebGL2RenderingContext): void { const s = gl.renderbufferStorage.bind(gl); gl.renderbufferStorage = (c, f, w, h) => s(c, f === gl.DEPTH_COMPONENT24 && w === h && w >= 512 ? gl.DEPTH_COMPONENT16 : f, w, h); }
