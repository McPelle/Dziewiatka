// Porządki na karcie. Rzeczy potrzebne tylko w jednej scenie (widzowie z pierwszych rzędów po cieszynce pod trybuną, koń policji, garnitury sztabu, tunel przy zmianie) zostawały na karcie do końca meczu:
// w 4K z 410 MB w 6. minucie robiło się ponad 620 MB w 85., a telefon wyrzuca z gry za sumę. Karta oddaje to, czego kamera od kilkunastu sekund nie pokazuje, ale tylko takie siatki i obrazy, które strona i tak
// ma u siebie. Przy następnym ujęciu idą na kartę jeszcze raz, tak samo jak za pierwszym razem, więc obraz się nie zmienia. Co wraca co chwilę, ma coraz dłuższy czas, żeby nie wysyłać w kółko tego samego.
// Działa przy silniku rysowania sceny „mecz-grany” (three/renderer/utworzRenderer.ts), więc w nowym i w dawnym meczu, na dużym boisku, w hali i na plaży.
import * as THREE from "three";
import { profilAktywny } from "../../../../src/ui/jakosc4k/profil";
import { wPamieci } from "./leniwaTablica";

/** po ilu sekundach niewidoczności, najdłużej, co ile nowy przegląd [s], czas pracy w klatce [ms], mniejszych rzeczy nie rusza [B] */
const PRZERWA = 3, BUDZET = 1.2, KLATEK = 10, MIN_SIATKA = 8192, MIN_OBRAZ = 49152; let CZEKA = 14, NAJDLUZEJ = 240;
/** znaki na siatce i materiale: kiedy ostatnio rysowane (zegar rysowania), w której klatce, ile ma czekać, kiedy oddane */ interface Znaki { __kl?: number; __nr?: number; __cz?: number; __od?: number }
type Silnik = THREE.WebGLRenderer & { renderBufferDirect: (k: THREE.Camera, s: THREE.Scene | null, g: THREE.BufferGeometry, m: THREE.Material, o: THREE.Object3D, gr: unknown) => void };
export const stanPorzadkow = { siatki: 0, obrazy: 0, mb: 0, wrocilo: 0, przegladow: 0, najdluzszy: 0 }; if (typeof window !== "undefined") (window as unknown as { __porzadki?: unknown }).__porzadki = stanPorzadkow;

const baza = (a: unknown): THREE.BufferAttribute => ((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data : a) as THREE.BufferAttribute;
/** Obrazy materiału: zwykłe pola i to, co dokłada shader (nadruki, twarz, brud). */
function obrazy(r: THREE.WebGLRenderer, m: THREE.Material, dod: (t: THREE.Texture) => void): void {
  for (const k in m) { const v = (m as unknown as Record<string, unknown>)[k] as THREE.Texture | null; if (v && v.isTexture) dod(v); } const u = (r.properties.get(m) as { uniforms?: Record<string, { value?: unknown }> }).uniforms; if (!u) return;
  for (const k in u) { const v = u[k]?.value; if (Array.isArray(v)) { for (const x of v) if ((x as THREE.Texture | null)?.isTexture) dod(x as THREE.Texture); } else if ((v as THREE.Texture | null)?.isTexture) dod(v as THREE.Texture); }
}
/** Ile bajtów karty wróci po oddaniu obrazu; 0 — strona nie ma go już u siebie (cel rysowania, płótno i tablice zwolnione po wysłaniu), więc zostaje. */
function zrodlo(r: THREE.WebGLRenderer, t: THREE.Texture): number {
  const q = t as THREE.Texture & { isVideoTexture?: boolean; isDepthTexture?: boolean; isFramebufferTexture?: boolean; isDataArrayTexture?: boolean; isData3DTexture?: boolean; isCubeTexture?: boolean }; if (q.isRenderTargetTexture || q.isVideoTexture || q.isDepthTexture || q.isFramebufferTexture || q.isDataArrayTexture || q.isData3DTexture || q.isCubeTexture || !(t.version > 0)) return 0;
  if (!(r.properties.get(t) as { __webglTexture?: unknown }).__webglTexture) return 0; const mm = t.mipmaps as unknown as { data?: ArrayBufferView | null }[] | undefined; if (mm?.length) { let b = 0; for (const x of mm) { if (!x?.data?.byteLength) return 0; b += x.data.byteLength; } return b; }
  const im = t.image as { width?: number; height?: number; naturalWidth?: number; complete?: boolean; data?: ArrayBufferView | null } | null | undefined; if (!im) return 0; const w = im.width ?? 0, h = im.height ?? 0, k = t.generateMipmaps ? 4 / 3 : 1;
  if (ArrayBuffer.isView(im.data)) return im.data.byteLength * k; if (im.data !== undefined || w < 8 || h < 8) return 0; if (im.complete === false || im.naturalWidth === 0) return 0; return w * h * 4 * k;
}

export function porzadkiKarty(r0: THREE.WebGLRenderer): void {
  const r = r0 as Silnik & { __porzadki?: boolean }; if (r.__porzadki || typeof r.renderBufferDirect !== "function") return; r.__porzadki = true; /* „Słaby”: telefon z najmniejszą pamięcią — to, co było tylko do jednej sceny, schodzi z karty szybciej i nigdy nie zostaje na długo; rzeczy są tu małe, więc ponowne wysłanie nic nie kosztuje */ { const sl = profilAktywny().profil === "slaby"; CZEKA = sl ? 9 : 14; NAJDLUZEJ = sl ? 20 : 240; }
  let zegar = 0, nr = 0, ost = 0, glebokosc = 0, scena: THREE.Object3D | null = null, praca: Generator<void> | null = null, nast = 20; const czekaO = new WeakMap<THREE.Texture, { cz: number; od: number }>(), st = stanPorzadkow;
  const rysuj = r.renderBufferDirect; r.renderBufferDirect = function (k, s, g, m, o, gr) {
    const z = g as unknown as Znaki; if (z.__od !== undefined) { st.wrocilo++; if (zegar - z.__od < 90) z.__cz = Math.min(NAJDLUZEJ, (z.__cz ?? CZEKA) * 2); z.__od = undefined; } z.__kl = zegar; z.__nr = nr; (m as unknown as Znaki).__kl = zegar; (m as unknown as Znaki).__nr = nr; rysuj.call(r, k, s, g, m, o, gr); };
  const stare = (z: Znaki, cz = z.__cz ?? CZEKA): boolean => z.__kl !== undefined && zegar - z.__kl > cz && nr - z.__nr! > KLATEK;
  function* przeglad(s: THREE.Object3D): Generator<void> {
    const A = new Map<object, THREE.BufferGeometry[]>(), G = new Set<THREE.BufferGeometry>(), M = new Set<THREE.Material>(), T = new Map<THREE.Texture, THREE.Material[]>(), stos: THREE.Object3D[] = [s]; let n = 0; if ((s as THREE.Scene).environment) T.set((s as THREE.Scene).environment!, []);
    while (stos.length) {
      const o = stos.pop()!; for (let i = 0; i < o.children.length; i++) stos.push(o.children[i]); if ((++n & 31) === 0) yield;
      const m = o as THREE.Mesh, g = m.geometry as THREE.BufferGeometry | undefined; if (!g?.isBufferGeometry || !m.material) continue;
      if (!G.has(g)) { G.add(g); for (const k in g.attributes) { const a = baza(g.attributes[k]), l = A.get(a); if (l) l.push(g); else A.set(a, [g]); } if (g.index) { const l = A.get(g.index); if (l) l.push(g); else A.set(g.index, [g]); } }
      for (const q of Array.isArray(m.material) ? m.material : [m.material]) if (!M.has(q)) { M.add(q); if ((q as unknown as Znaki).__kl !== undefined) obrazy(r, q, (t) => { const l = T.get(t); if (l) { if (l[l.length - 1] !== q) l.push(q); } else T.set(t, [q]); }); }
    }
    yield; // siatki: znika tylko to, czego nie używa żadna siatka rysowana ostatnio; wspólne tablice zostają na karcie
    const wolna = (a: THREE.BufferAttribute): boolean => wPamieci(a) && a.usage === THREE.StaticDrawUsage && (A.get(a) ?? []).every((g) => { const z = g as unknown as Znaki; return z.__kl === undefined || stare(z); });
    for (const g of G) {
      if ((++n & 7) === 0) yield; const z = g as unknown as Znaki; if (!stare(z) || g.attributes.skinIndex || (g.morphAttributes.position?.length ?? 0) > 12 /* ciało i strój żywej osoby: potrzebne przy każdym zbliżeniu, a tekstura kształtów liczy się za długo */) continue;
      const zost: [string, THREE.BufferAttribute | THREE.InterleavedBufferAttribute][] = []; let b = 0; for (const k in g.attributes) { const a = baza(g.attributes[k]); if (wolna(a)) b += (a.array as unknown as ArrayBufferView).byteLength; else zost.push([k, g.attributes[k] as THREE.BufferAttribute]); } const I = g.index, zI = !!I && !wolna(I); if (I && !zI) b += (I.array as unknown as ArrayBufferView).byteLength; if (b < MIN_SIATKA) continue;
      for (const [k] of zost) delete g.attributes[k]; if (zI) g.index = null; try { g.dispose(); } finally { for (const [k, a] of zost) g.attributes[k] = a; if (zI) g.index = I; } z.__kl = undefined; z.__od = zegar; st.siatki++; st.mb += b / 1048576;
    }
    yield; // obrazy
    for (const [t, L] of T) { if ((++n & 7) === 0) yield; if (!L.length) continue; const c = czekaO.get(t), jest = !!(r.properties.get(t) as { __webglTexture?: unknown }).__webglTexture; if (c && c.od >= 0 && jest) { st.wrocilo++; if (zegar - c.od < 180) c.cz = Math.min(NAJDLUZEJ, c.cz * 4); c.od = -1; }
      if (!jest || !L.every((m) => stare(m as unknown as Znaki, c?.cz ?? CZEKA))) continue; const b = zrodlo(r, t); if (b < MIN_OBRAZ || (b > 2e6 && L.length >= 12) /* skóra i twarze wszystkich: przy zbliżeniu musiałoby wejść naraz kilkadziesiąt MB */) continue; t.dispose(); czekaO.set(t, { cz: c?.cz ?? CZEKA, od: zegar }); st.obrazy++; st.mb += b / 1048576; }
    st.przegladow++;
  }
  const sprzataj = (): void => { const t0 = performance.now(); try { while (praca && performance.now() - t0 < ((globalThis as { __budzetPorzadkow?: number }).__budzetPorzadkow ?? BUDZET) /* próba ma kilka klatek na sekundę zamiast 60, więc w jednej klatce robi tyle, co telefon w dwudziestu */) if (praca.next().done) { praca = null; nast = zegar + PRZERWA; } } catch { praca = null; nast = zegar + 30; } st.najdluzszy = Math.max(st.najdluzszy, performance.now() - t0); };
  const render = r.render; r.render = function (s: THREE.Object3D, k: THREE.Camera) {
    if (!glebokosc) { const t = performance.now(); if (t - ost > 6) { zegar += Math.min(1, (t - ost) / 1000); /* gra zatrzymana albo w tle: czas stoi */ ost = t; nr++; } } glebokosc++; try { render.call(r, s as THREE.Scene, k); } finally { glebokosc--; }
    if (glebokosc || !(s as THREE.Scene).isScene || !(k as THREE.PerspectiveCamera).isPerspectiveCamera || s.children.length < 8) return; if (scena !== s) { scena = s; praca = null; nast = zegar + 20; } if (!praca && zegar >= nast) praca = przeglad(s); if (praca) sprzataj();
  } as typeof r.render;
  const koniec = r.dispose; r.dispose = function () { scena = null; praca = null; nast = Infinity; koniec.call(r); };
}
/* wspólne moduły gry nie znają silnika meczu */ (globalThis as { __porzadkiKarty?: typeof porzadkiKarty }).__porzadkiKarty = porzadkiKarty;
