// Atrapa DOM/canvas dla budowy sceny stadionu w Node (bez WebGL): liczymy tylko geometrię, tekstury są puste.
const ctx2d = (c: { width: number; height: number }): any => new Proxy({}, {
  get: (_t, k) => {
    if (k === "getImageData" || k === "createImageData") return (_x: number, _y: number, w?: number, h?: number) => ({ data: new Uint8ClampedArray(Math.max(1, (w ?? c.width) * (h ?? c.height) * 4)), width: w ?? c.width, height: h ?? c.height });
    if (k === "createLinearGradient" || k === "createRadialGradient" || k === "createPattern" || k === "createConicGradient") return () => ({ addColorStop() {} });
    if (k === "measureText") return (t: string) => ({ width: String(t).length * 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 });
    if (k === "canvas") return c;
    return () => undefined;
  },
  set: () => true,
});
// <img>: „wczytuje się” od razu (GLTFLoader czeka na tekstury modeli z Blendera — geometria jest nam potrzebna, obraz nie)
const element = (tag: string): any => { const c: any = { tagName: tag, width: 1, height: 1, style: {}, removeEventListener() {}, setAttribute() {}, getContext: () => ctx2d(c), toDataURL: () => "data:,",
  addEventListener(typ: string, f: () => void) { if (typ === "load" && /img/i.test(tag)) c._load = f; } };
  if (/img/i.test(tag)) Object.defineProperty(c, "src", { set(v) { c._src = v; setTimeout(() => c._load?.(), 0); }, get() { return c._src; } });
  return c; };
const g: any = globalThis;
g.document ??= { createElement: element, createElementNS: (_n: string, t: string) => element(t), body: { appendChild() {} }, addEventListener() {}, removeEventListener() {}, visibilityState: "visible" };
g.window ??= g; g.self ??= g;
// obrazy (loga, tekstury modeli): 1×1 px, „wczytane” od razu
g.Image ??= class { width = 1; height = 1; onload?: () => void; onerror?: () => void; private _s = ""; private _l: (() => void)[] = [];
  addEventListener(t: string, f: () => void) { if (t === "load") this._l.push(f); } removeEventListener() {}
  set src(v: string) { this._s = v; setTimeout(() => { this.onload?.(); for (const f of this._l) f(); }, 0); } get src() { return this._s; } };
