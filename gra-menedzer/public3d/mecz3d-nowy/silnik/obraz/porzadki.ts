// Porządki na karcie. Rzeczy potrzebne tylko w jednej scenie (widzowie z pierwszych rzędów po cieszynce pod trybuną, koń policji, garnitury sztabu, tunel przy zmianie) zostawały na karcie do końca meczu:
// w 4K z 410 MB w 6. minucie robiło się ponad 620 MB w 85., a telefon wyrzuca z gry za sumę. Karta oddaje to, czego kamera od kilkunastu sekund nie pokazuje, ale tylko takie siatki i obrazy, które strona i tak
// ma u siebie. Przy następnym ujęciu idą na kartę jeszcze raz, tak samo jak za pierwszym razem, więc obraz się nie zmienia. Co wraca co chwilę, ma coraz dłuższy czas, żeby nie wysyłać w kółko tego samego.
// Działa przy silniku rysowania sceny „mecz-grany” (three/renderer/utworzRenderer.ts), więc w nowym i w dawnym meczu, na dużym boisku, w hali i na plaży.
import * as THREE from "three";
import { profilAktywny, type ProfilGrafiki } from "../../../../src/ui/jakosc4k/profil";
import { wPamieci } from "./leniwaTablica";
import { bajtyNaKarcie } from "./naKarcie";

/** po ilu sekundach niewidoczności, najdłużej, co ile nowy przegląd [s], czas pracy w klatce [ms], mniejszych rzeczy nie rusza [B] */
const PRZERWA = 3, BUDZET = 1.2, KLATEK = 10, MIN_SIATKA = 8192, MIN_OBRAZ = 49152; let CZEKA = 14, NAJDLUZEJ = 240;
/** Ludzie poza kadrem: po ilu sekundach niewidoczna siatka osoby (upieczeni przy boisku, a u grających i sztabu siatki planu, którego kamera teraz nie używa) schodzi z karty także wtedy, gdy strona nie ma już jej kopii. Dane
 *  wracają w tle do pamięci strony (naKarcie.naBok), a na kartę idą w tej samej klatce, w której ktoś znów jest rysowany. PRZEŁĄCZNIK PROFILU: 0 — nigdy. W 4K wystarczy wpisać 60 przy `ultra`. */
export const LUDZIE_POZA_KADREM: Record<ProfilGrafiki, number> = { slaby: 60, sredni: 0, wysoki: 0, ultra: 0 }; /** ile siatek na klatkę: odbiór danych z karty nie może zatrzymać obrazu */ const LUDZI_NA_KLATKE = 1;
/** znaki na siatce i materiale: kiedy ostatnio rysowane (zegar rysowania), w której klatce, ile ma czekać, kiedy oddane */ interface Znaki { __kl?: number; __nr?: number; __cz?: number; __od?: number }
type Silnik = THREE.WebGLRenderer & { renderBufferDirect: (k: THREE.Camera, s: THREE.Scene | null, g: THREE.BufferGeometry, m: THREE.Material, o: THREE.Object3D, gr: unknown) => void };
export const stanPorzadkow = { /** z tego siatki ludzi, których strona nie miała już u siebie */ ludzie: 0, siatki: 0, obrazy: 0, mb: 0, wrocilo: 0, przegladow: 0, /** zrobione od razu, przed sceną albo po niej */ pilnych: 0, najdluzszy: 0 }; if (typeof window !== "undefined") (window as unknown as { __porzadki?: unknown }).__porzadki = stanPorzadkow;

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

/** Przegląd od razu, nie czekając na kolejny: schodzi to, czego kamera nie pokazuje od `s` sekund (ludzie, jeśli profil ich oddaje — od `ludzie` s). Praca w klatce zostaje ta sama. To, co wróci, nie dostaje za to dłuższego czekania. */
let pilne: { s: number; ludzie: number } | null = null; export function zrobMiejsce(s = 3, ludzie = 4): void { pilne = pilne ? { s: Math.min(pilne.s, s), ludzie: Math.min(pilne.ludzie, ludzie) } : { s, ludzie }; }
/** Kiedy karta potrzebuje miejsca: gol (zanim kamera podejdzie do cieszynki), zmiana (zanim wejdzie nowa osoba) i chwila po każdej scenie albo powtórce, gdy znów widać grę. Wołane w każdej klatce. */
export class Miejsce { private c = -1; private bylo = false; private spokoj = 0; private t = 0;
  krok(od: { t: number; przerwy?: { cieszynkaDo?: number; wScence?: boolean } }, powtorka: boolean): void { const t = od.t, dt = Math.max(0, Math.min(0.5, t - this.t)), k = od.przerwy?.cieszynkaDo ?? -1; this.t = t; if (k > t && k > this.c + 1) { this.c = k; zrobMiejsce(6, 6); } const scena = powtorka || k > t || !!od.przerwy?.wScence; if (scena) { this.bylo = true; this.spokoj = 0; } else if (this.bylo && (this.spokoj += dt) > 3.5) { this.bylo = false; zrobMiejsce(3.2, 3.2); } }
  zmiana(): void { zrobMiejsce(4, 4); } }

export function porzadkiKarty(r0: THREE.WebGLRenderer): void {
  const r = r0 as Silnik & { __porzadki?: boolean }; if (r.__porzadki || typeof r.renderBufferDirect !== "function") return; r.__porzadki = true; /* „Słaby”: telefon z najmniejszą pamięcią — to, co było tylko do jednej sceny, schodzi z karty szybciej i nigdy nie zostaje na długo; rzeczy są tu małe, więc ponowne wysłanie nic nie kosztuje */ { const sl = profilAktywny().profil === "slaby"; CZEKA = sl ? 9 : 14; NAJDLUZEJ = sl ? 14 : 240; } const GT = globalThis as { __ludziePozaKadrem?: number; __mecz3dTrwa?: boolean }, POZA = GT.__ludziePozaKadrem ?? LUDZIE_POZA_KADREM[profilAktywny().profil]; let LUDZIE = 0;
  let zegar = 0, nr = 0, ost = 0, glebokosc = 0, scena: THREE.Object3D | null = null, praca: Generator<void> | null = null, nast = 20, zKarty = 0; const czekaO = new WeakMap<THREE.Texture, { cz: number; od: number }>(), st = stanPorzadkow;
  const rysuj = r.renderBufferDirect; r.renderBufferDirect = function (k, s, g, m, o, gr) {
    const z = g as unknown as Znaki; if (z.__od !== undefined) { st.wrocilo++; if (zegar - z.__od < 90) z.__cz = Math.min(NAJDLUZEJ, (z.__cz ?? CZEKA) * 2); z.__od = undefined; } z.__kl = zegar; z.__nr = nr; (m as unknown as Znaki).__kl = zegar; (m as unknown as Znaki).__nr = nr; rysuj.call(r, k, s, g, m, o, gr); };
  const stare = (z: Znaki, cz = z.__cz ?? CZEKA): boolean => z.__kl !== undefined && zegar - z.__kl > cz && nr - z.__nr! > KLATEK, budzet = (): number => (globalThis as { __budzetPorzadkow?: number }).__budzetPorzadkow ?? BUDZET;
  function* przeglad(s: THREE.Object3D): Generator<void> {
    LUDZIE = GT.__mecz3dTrwa ? POZA : 0; /* dawny mecz bez zmian */ const teraz = pilne; pilne = null; if (teraz && LUDZIE) LUDZIE = Math.min(LUDZIE, teraz.ludzie); const ile = (cz: number | undefined): number => Math.min(cz ?? CZEKA, teraz?.s ?? Infinity), oddane = teraz ? Math.max(0, zegar - 999) : -1; if (teraz) st.pilnych++;
    const A = new Map<object, THREE.BufferGeometry[]>(), G = new Set<THREE.BufferGeometry>(), M = new Set<THREE.Material>(), T = new Map<THREE.Texture, THREE.Material[]>(), stos: THREE.Object3D[] = [s], LU = new Set<THREE.BufferGeometry>(), luS: boolean[] = [false]; let n = 0; if ((s as THREE.Scene).environment) T.set((s as THREE.Scene).environment!, []);
    while (stos.length) {
      const o = stos.pop()!, lu = luS.pop()! || (LUDZIE > 0 && (o.userData.lodAkt !== undefined || o.name === "ludzie-upieczeni")); for (let i = 0; i < o.children.length; i++) { stos.push(o.children[i]); luS.push(lu); } if ((++n & 31) === 0) yield;
      const m = o as THREE.Mesh, g = m.geometry as THREE.BufferGeometry | undefined; if (!g?.isBufferGeometry || !m.material) continue; if (lu) LU.add(g);
      if (!G.has(g)) { G.add(g); for (const k in g.attributes) { const a = baza(g.attributes[k]), l = A.get(a); if (l) l.push(g); else A.set(a, [g]); } if (g.index) { const l = A.get(g.index); if (l) l.push(g); else A.set(g.index, [g]); } }
      for (const q of Array.isArray(m.material) ? m.material : [m.material]) if (!M.has(q)) { M.add(q); if ((q as unknown as Znaki).__kl !== undefined) obrazy(r, q, (t) => { const l = T.get(t); if (l) { if (l[l.length - 1] !== q) l.push(q); } else T.set(t, [q]); }); }
    }
    yield; // siatki: znika tylko to, czego nie używa żadna siatka rysowana ostatnio; wspólne tablice zostają na karcie
    const wolna = (a: THREE.BufferAttribute, dawno: boolean): boolean => (dawno || wPamieci(a)) && a.usage === THREE.StaticDrawUsage && (A.get(a) ?? []).every((g) => { const z = g as unknown as Znaki; return z.__kl === undefined || stare(z, dawno ? LUDZIE : ile(z.__cz)); }), waga = (a: THREE.BufferAttribute): number => (wPamieci(a) ? (a.array as unknown as ArrayBufferView).byteLength : bajtyNaKarcie(a));
    for (const g of G) {
      if ((++n & 7) === 0) yield; const z = g as unknown as Znaki, dawno = LUDZIE > 0 && LU.has(g) && stare(z, LUDZIE); if (!stare(z, ile(z.__cz)) || (g.attributes.skinIndex && !dawno) || (g.morphAttributes.position?.length ?? 0) > 12 /* ciało i strój żywej osoby: potrzebne przy każdym zbliżeniu, a tekstura kształtów liczy się za długo */) continue;
      const zost: [string, THREE.BufferAttribute | THREE.InterleavedBufferAttribute][] = []; let b = 0, tk = false; for (const k in g.attributes) { const a = baza(g.attributes[k]); if (wolna(a, dawno)) { b += waga(a); tk ||= !wPamieci(a); } else zost.push([k, g.attributes[k] as THREE.BufferAttribute]); } const I = g.index, zI = !!I && !wolna(I, dawno); if (I && !zI) { b += waga(I); tk ||= !wPamieci(I); } if (b < (dawno ? MIN_SIATKA / 8 : MIN_SIATKA)) continue;
      for (const [k] of zost) delete g.attributes[k]; if (zI) g.index = null; try { g.dispose(); } finally { for (const [k, a] of zost) g.attributes[k] = a; if (zI) g.index = I; } z.__kl = undefined; z.__od = oddane < 0 ? zegar : oddane; st.siatki++; st.mb += b / 1048576; if (tk) { st.ludzie++; zKarty++; yield; }
    }
    yield; // obrazy
    for (const [t, L] of T) { if ((++n & 7) === 0) yield; if (!L.length) continue; const c = czekaO.get(t), jest = !!(r.properties.get(t) as { __webglTexture?: unknown }).__webglTexture; if (c && c.od >= 0 && jest) { st.wrocilo++; if (zegar - c.od < 180) c.cz = Math.min(NAJDLUZEJ, c.cz * 4); c.od = -1; }
      if (!jest || !L.every((m) => stare(m as unknown as Znaki, ile(c?.cz)))) continue; const b = zrodlo(r, t); if (b < MIN_OBRAZ || (b > 2e6 && L.length >= 12) /* skóra i twarze wszystkich: przy zbliżeniu musiałoby wejść naraz kilkadziesiąt MB */) continue; t.dispose(); czekaO.set(t, { cz: c?.cz ?? CZEKA, od: oddane < 0 ? zegar : oddane }); st.obrazy++; st.mb += b / 1048576; }
    st.przegladow++;
  }
  const sprzataj = (): void => { const t0 = performance.now(), B = budzet(); zKarty = 0; try { while (praca && zKarty < (LUDZI_NA_KLATKE * B) / BUDZET && performance.now() - t0 < B /* próba ma kilka klatek na sekundę zamiast 60, więc w jednej klatce robi tyle, co telefon w dwudziestu */) if (praca.next().done) { praca = null; nast = zegar + PRZERWA; } } catch { praca = null; nast = zegar + 30; } st.najdluzszy = Math.max(st.najdluzszy, performance.now() - t0); };
  const render = r.render; r.render = function (s: THREE.Object3D, k: THREE.Camera) {
    if (!glebokosc) { const t = performance.now(); if (t - ost > 6) { zegar += Math.min(1, (t - ost) / 1000); /* gra zatrzymana albo w tle: czas stoi */ ost = t; nr++; } } glebokosc++; try { render.call(r, s as THREE.Scene, k); } finally { glebokosc--; }
    if (glebokosc || !(s as THREE.Scene).isScene || !(k as THREE.PerspectiveCamera).isPerspectiveCamera || s.children.length < 8) return; if (scena !== s) { scena = s; praca = null; nast = zegar + 20; } if (pilne && zegar > 20) praca = przeglad(s); else if (!praca && zegar >= nast) praca = przeglad(s); if (praca) sprzataj();
  } as typeof r.render;
  const koniec = r.dispose; r.dispose = function () { scena = null; praca = null; nast = Infinity; koniec.call(r); };
}
/* wspólne moduły gry nie znają silnika meczu */ (globalThis as { __porzadkiKarty?: typeof porzadkiKarty }).__porzadkiKarty = porzadkiKarty; /* próby: jakość, którą widzi gra */ (globalThis as { __profilGry?: () => string }).__profilGry = () => profilAktywny().profil;
