// Porządki na karcie. Rzeczy potrzebne tylko w jednej scenie (widzowie z pierwszych rzędów po cieszynce pod trybuną, koń policji, garnitury sztabu, tunel przy zmianie) zostawały na karcie do końca meczu:
// w 4K z 410 MB w 6. minucie robiło się ponad 620 MB w 85., a telefon wyrzuca z gry za sumę. Karta oddaje to, czego kamera od kilkunastu sekund nie pokazuje, ale tylko takie siatki i obrazy, które strona i tak
// ma u siebie. Przy następnym ujęciu idą na kartę jeszcze raz, tak samo jak za pierwszym razem, więc obraz się nie zmienia. Co wraca co chwilę, ma coraz dłuższy czas, żeby nie wysyłać w kółko tego samego.
// Działa przy silniku rysowania sceny „mecz-grany” (three/renderer/utworzRenderer.ts), więc w nowym i w dawnym meczu, na dużym boisku, w hali i na plaży.
import * as THREE from "three";
import { profilAktywny, type ProfilGrafiki } from "../../../../src/ui/jakosc4k/profil";
import { wPamieci } from "./leniwaTablica";
import { bajtyNaKarcie } from "./naKarcie";

/** po ilu sekundach niewidoczności, najdłużej, co ile nowy przegląd [s], czas pracy w klatce [ms], mniejszych rzeczy nie rusza [B] */
const PRZERWA = 3, BUDZET = 1.2, KLATEK = 10, MIN_SIATKA = 8192, MIN_OBRAZ = 49152; let CZEKA = 14, NAJDLUZEJ = 240, NAJDLUZEJ_ZYWI = 240;
/** Ludzie poza kadrem: po ilu sekundach niewidoczna siatka osoby (upieczeni przy boisku, a u grających i sztabu siatki planu, którego kamera teraz nie używa) schodzi z karty także wtedy, gdy strona nie ma już jej kopii. Dane
 *  wracają w tle do pamięci strony (naKarcie.naBok), a na kartę idą w tej samej klatce, w której ktoś znów jest rysowany. PRZEŁĄCZNIK PROFILU: 0 — nigdy. */
export const LUDZIE_POZA_KADREM: Record<ProfilGrafiki, number> = { slaby: 60, sredni: 60, wysoki: 60, ultra: 60 }; /** ile siatek na klatkę: odbiór danych z karty nie może zatrzymać obrazu */ const LUDZI_NA_KLATKE = 1;
/** Najdłuższe czekanie tego, co co chwilę wraca [s]: [rzeczy jednej sceny — widzowie z bliska, koń policji, media przy linii; obrazy żywych ludzi meczu (zawodnicy, sędziowie, trenerzy) i obrazy z plików, które przeglądarka przy każdym
 *  powrocie rozpakowuje od nowa (20–60 ms w jednej klatce)]. Przy 240 s dla wszystkiego pod koniec meczu leżało na karcie 110 MB obrazów, których nikt nie oglądał od 15 s do 4 minut, z tego zawodników tylko ok. 20 MB — a to oni wracają w kadr
 *  najczęściej, więc czekają dłużej i klatka po zbliżeniu się nie wydłuża. */
const NAJDLUZEJ_PROFIL: Record<ProfilGrafiki, [number, number]> = { slaby: [14, 14], sredni: [30, 120], wysoki: [30, 120], ultra: [30, 30] };
/** Ile siatek z bliska [MB] mogą trzymać na karcie ludzie meczu, których kamera od 2,5 s pokazuje tylko z daleka albo wcale. W 4K każde zbliżenie z długim obiektywem ściąga pełne siatki wszystkich w kadrze (ok. 4 MB na osobę),
 *  a kilka ujęć pod rząd (zmiany, gol, cieszynka) zostawiało ich na karcie ponad dwudziestu naraz. Ponad ten zapas schodzą najdawniej widziani; przy następnym zbliżeniu wracają w tej samej klatce, jak za pierwszym razem. */
const ZAPAS_BLISKICH: Record<ProfilGrafiki, number> = { slaby: Infinity, sredni: 5 /* dawniej 12: przy zmianie i golu dokładały się do włosów nowych osób */, wysoki: 20, ultra: 20 }, BLISKI_WIEK = 2.5;
/** znaki na siatce i materiale: kiedy ostatnio rysowane (zegar rysowania), w której klatce, ile ma czekać, kiedy oddane */ interface Znaki { __kl?: number; __nr?: number; __cz?: number; __od?: number }
type Silnik = THREE.WebGLRenderer & { renderBufferDirect: (k: THREE.Camera, s: THREE.Scene | null, g: THREE.BufferGeometry, m: THREE.Material, o: THREE.Object3D, gr: unknown) => void };
export const stanPorzadkow = { /** z tego siatki ludzi, których strona nie miała już u siebie */ ludzie: 0, siatki: 0, obrazy: 0, mb: 0, wrocilo: 0, przegladow: 0, /** zrobione od razu: przed sceną, w powtórce i po scenie */ pilnych: 0, najdluzszy: 0 }; if (typeof window !== "undefined") (window as unknown as { __porzadki?: unknown }).__porzadki = stanPorzadkow;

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

/** Przegląd od razu, nie czekając na kolejny: z karty schodzą rzeczy jednej sceny, których kamera nie pokazuje od `s` sekund i które jeszcze ani razu nie wróciły. `osoby` — także siatki z bliska (włosy, dłonie, buty) ludzi meczu:
 *  "poza" — tylko tych, których od `s` sekund nie widać wcale, "wszyscy" — każdego, kogo kamera pokazuje już tylko z daleka. Siatki dalszych planów, ludzie przy boisku, obrazy ludzi i obrazy z plików mają swój zwykły czas,
 *  więc w klatce po cięciu nie wraca nic, co leżało na karcie tuż przed nim. Praca w klatce zostaje ta sama, a to, co wróci, nie dostaje za to dłuższego czekania. */
type Osoby = "nie" | "poza" | "wszyscy"; let pilne: { s: number; osoby: Osoby } | null = null; const ILU: Osoby[] = ["nie", "poza", "wszyscy"];
export function zrobMiejsce(s: number, osoby: Osoby): void { if ((globalThis as { __bezMiejsca?: boolean }).__bezMiejsca) return; /* wyłącznik do porównań w próbach */ pilne = pilne ? { s: Math.min(pilne.s, s), osoby: ILU[Math.max(ILU.indexOf(pilne.osoby), ILU.indexOf(osoby))] } : { s, osoby }; }
/** Kiedy karta potrzebuje miejsca: gol (zanim kamera podejdzie do cieszynki), decyzja o zmianie (zanim powstanie nowa osoba), druga sekunda powtórki (ludzie z cieszynki, których w niej nie ma) i chwila po ostatnim ujęciu, gdy
 *  znów widać grę. Wołane w każdej klatce; w powtórce zegar meczu stoi, więc liczy się prawdziwy czas. */
export class Miejsce { private gol = -1; private bylo = false; private spokoj = 0; private powt = 0; private ost = 0;
  krok(od: { t: number; przerwy?: { cieszynkaDo?: number; wScence?: boolean } }, powtorka: boolean): void {
    const p = performance.now(), dt = Math.min(0.5, (p - this.ost) / 1000), k = od.przerwy?.cieszynkaDo ?? -1, cieszy = k > od.t; this.ost = p; if (cieszy && k > this.gol + 1) { this.gol = k; zrobMiejsce(6, "nie"); }
    if (!powtorka) this.powt = 0; else if (this.powt >= 0 && (this.powt += dt) > 2) { this.powt = -1; zrobMiejsce(1.8, "poza"); }
    if (powtorka || cieszy || od.przerwy?.wScence) { this.bylo = true; this.spokoj = 0; } else if (this.bylo && (this.spokoj += dt) > 3.5) { this.bylo = false; zrobMiejsce(3.2, "wszyscy"); } }
  zmiana(): void { zrobMiejsce(4, "nie"); } }

/** Silnik rysowania bieżącej sceny meczu: mapy twarzy osób przy boisku powstają, zanim ktoś je zobaczy (pieczone.ts). Słaby uchwyt — po meczu nic go nie trzyma. */
let biezacy: WeakRef<THREE.WebGLRenderer> | null = null; export const silnikRysowania = (): THREE.WebGLRenderer | null => biezacy?.deref() ?? null;
export function porzadkiKarty(r0: THREE.WebGLRenderer): void {
  const r = r0 as Silnik & { __porzadki?: boolean }; if (r.__porzadki || typeof r.renderBufferDirect !== "function") return; r.__porzadki = true; if (typeof WeakRef !== "undefined") biezacy = new WeakRef(r0); /* „Słaby”: telefon z najmniejszą pamięcią — to, co było tylko do jednej sceny, schodzi z karty szybciej i nigdy nie zostaje na długo; rzeczy są tu małe, więc ponowne wysłanie nic nie kosztuje */ { const pr = profilAktywny().profil; CZEKA = pr === "slaby" ? 9 : 14; [NAJDLUZEJ, NAJDLUZEJ_ZYWI] = NAJDLUZEJ_PROFIL[pr]; } const GT = globalThis as { __ludziePozaKadrem?: number; __mecz3dTrwa?: boolean }, POZA = GT.__ludziePozaKadrem ?? LUDZIE_POZA_KADREM[profilAktywny().profil]; let LUDZIE = 0;
  let zegar = 0, nr = 0, ost = 0, glebokosc = 0, scena: THREE.Object3D | null = null, praca: Generator<void> | null = null, nast = 20, zKarty = 0, /** zapas siatek z bliska przekroczony: następny przegląd prędzej */ predko = false; const czekaO = new WeakMap<THREE.Texture, { cz: number; od: number }>(), st = stanPorzadkow;
  const rysuj = r.renderBufferDirect; r.renderBufferDirect = function (k, s, g, m, o, gr) {
    const z = g as unknown as Znaki; if (z.__od !== undefined) { st.wrocilo++; if (zegar - z.__od < 90) z.__cz = Math.min(NAJDLUZEJ, (z.__cz ?? CZEKA) * 2); z.__od = undefined; } z.__kl = zegar; z.__nr = nr; (m as unknown as Znaki).__kl = zegar; (m as unknown as Znaki).__nr = nr; rysuj.call(r, k, s, g, m, o, gr); };
  const stare = (z: Znaki, cz = z.__cz ?? CZEKA): boolean => z.__kl !== undefined && zegar - z.__kl > cz && nr - z.__nr! > KLATEK, budzet = (): number => (globalThis as { __budzetPorzadkow?: number }).__budzetPorzadkow ?? BUDZET;
  function* przeglad(s: THREE.Object3D): Generator<void> {
    LUDZIE = GT.__mecz3dTrwa ? POZA : 0; /* dawny mecz bez zmian */ const teraz = pilne; pilne = null; if (teraz) st.pilnych++; /** siatki z bliska, które mogą zejść wcześniej niż po minucie, i po ilu sekundach */ const BL = new Map<THREE.BufferGeometry, number>(), ZAPAS = LUDZIE > 0 && !(globalThis as { __bezMiejsca?: boolean }).__bezMiejsca ? ZAPAS_BLISKICH[profilAktywny().profil] * 1048576 : Infinity, /** żywi ludzie meczu: ich siatki z bliska i kiedy ostatnio widać było cokolwiek z tej osoby */ OS: { bliskie: THREE.BufferGeometry[]; kl: number }[] = [];
    const A = new Map<object, THREE.BufferGeometry[]>(), G = new Set<THREE.BufferGeometry>(), M = new Set<THREE.Material>(), T = new Map<THREE.Texture, THREE.Material[]>(), stos: THREE.Object3D[] = [s], LU = new Set<THREE.BufferGeometry>(), luS: boolean[] = [false], ZY = new Set<THREE.Material>(), zyS: ((typeof OS)[number] | null)[] = [null]; let n = 0; if ((s as THREE.Scene).environment) T.set((s as THREE.Scene).environment!, []);
    while (stos.length) {
      const o = stos.pop()!; let zy = zyS.pop()!; if (!zy && o.parent === s && o.userData.lodAkt !== undefined) OS.push((zy = { bliskie: [], kl: -1e9 })); const lu = luS.pop()! || (LUDZIE > 0 && (o.userData.lodAkt !== undefined || o.name === "ludzie-upieczeni")); for (let i = 0; i < o.children.length; i++) { stos.push(o.children[i]); luS.push(lu); zyS.push(zy); } if ((++n & 31) === 0) yield;
      const m = o as THREE.Mesh, g = m.geometry as THREE.BufferGeometry | undefined; if (!g?.isBufferGeometry || !m.material) continue; if (lu) LU.add(g); if (zy && (teraz || ZAPAS < Infinity)) { zy.kl = Math.max(zy.kl, (g as unknown as Znaki).__kl ?? -1e9); if (!((o.userData.lod as number | undefined) ?? 0)) zy.bliskie.push(g); }
      if (!G.has(g)) { G.add(g); for (const k in g.attributes) { const a = baza(g.attributes[k]), l = A.get(a); if (l) l.push(g); else A.set(a, [g]); } if (g.index) { const l = A.get(g.index); if (l) l.push(g); else A.set(g.index, [g]); } }
      for (const q of Array.isArray(m.material) ? m.material : [m.material]) { if (zy) ZY.add(q); if (!M.has(q)) { M.add(q); if ((q as unknown as Znaki).__kl !== undefined) obrazy(r, q, (t) => { const l = T.get(t); if (l) { if (l[l.length - 1] !== q) l.push(q); } else T.set(t, [q]); }); } }
    }
    yield; // siatki: znika tylko to, czego nie używa żadna siatka rysowana ostatnio; wspólne tablice zostają na karcie
    if (teraz && LUDZIE > 0 && teraz.osoby !== "nie") for (const q of OS) if (teraz.osoby === "wszyscy" || zegar - q.kl > teraz.s) for (const g of q.bliskie) BL.set(g, teraz.s);
    const /** po ilu sekundach ta siatka może zejść: ludzie i reszta */ progL = (g: THREE.BufferGeometry): number => Math.min(LUDZIE, BL.get(g) ?? LUDZIE), prog = (cz: number | undefined): number => cz ?? Math.min(CZEKA, teraz?.s ?? CZEKA), /** zejście przed czasem nie wydłuża czekania */ oddane = (g?: THREE.BufferGeometry): number => (teraz || (g && BL.has(g)) ? zegar - 999 : zegar);
    const wolna = (a: THREE.BufferAttribute, dawno: boolean): boolean => (dawno || wPamieci(a)) && a.usage === THREE.StaticDrawUsage && (A.get(a) ?? []).every((g) => { const z = g as unknown as Znaki; return z.__kl === undefined || stare(z, dawno ? progL(g) : prog(z.__cz)); }), waga = (a: THREE.BufferAttribute): number => (wPamieci(a) ? (a.array as unknown as ArrayBufferView).byteLength : bajtyNaKarcie(a));
    if (ZAPAS < Infinity) { const W: { g: THREE.BufferGeometry[]; kl: number; b: number }[] = []; let suma = 0; for (const q of OS) { const w = { g: q.bliskie, kl: -1e9, b: 0 }; for (const g of q.bliskie) { const z = g as unknown as Znaki; if (z.__kl === undefined) continue; w.kl = Math.max(w.kl, z.__kl); for (const k in g.attributes) w.b += waga(baza(g.attributes[k])); if (g.index) w.b += waga(g.index); } if (w.b && zegar - w.kl > BLISKI_WIEK) { W.push(w); suma += w.b; } if ((++n & 3) === 0) yield; }
      predko = suma > ZAPAS; W.sort((a, b) => a.kl - b.kl); for (const w of W) { if (suma <= ZAPAS) break; suma -= w.b; for (const g of w.g) BL.set(g, Math.min(BL.get(g) ?? BLISKI_WIEK, BLISKI_WIEK)); } }
    for (const g of G) {
      if ((++n & 7) === 0) yield; const z = g as unknown as Znaki, dawno = LUDZIE > 0 && LU.has(g) && stare(z, progL(g)); if ((!(dawno && BL.has(g)) && !stare(z, prog(z.__cz))) || (g.attributes.skinIndex && !dawno) || (g.morphAttributes.position?.length ?? 0) > 12 /* ciało i strój żywej osoby: potrzebne przy każdym zbliżeniu, a tekstura kształtów liczy się za długo */) continue;
      const zost: [string, THREE.BufferAttribute | THREE.InterleavedBufferAttribute][] = []; let b = 0, tk = false; for (const k in g.attributes) { const a = baza(g.attributes[k]); if (wolna(a, dawno)) { b += waga(a); tk ||= !wPamieci(a); } else zost.push([k, g.attributes[k] as THREE.BufferAttribute]); } const I = g.index, zI = !!I && !wolna(I, dawno); if (I && !zI) { b += waga(I); tk ||= !wPamieci(I); } if (b < (dawno ? MIN_SIATKA / 8 : MIN_SIATKA)) continue;
      for (const [k] of zost) delete g.attributes[k]; if (zI) g.index = null; try { g.dispose(); } finally { for (const [k, a] of zost) g.attributes[k] = a; if (zI) g.index = I; } z.__kl = undefined; z.__od = oddane(g); st.siatki++; st.mb += b / 1048576; if (tk) { st.ludzie++; zKarty++; yield; }
    }
    yield; // obrazy
    for (const [t, L] of T) { if ((++n & 7) === 0) yield; if (!L.length) continue; const c = czekaO.get(t), jest = !!(r.properties.get(t) as { __webglTexture?: unknown }).__webglTexture; if (c && c.od >= 0 && jest) { st.wrocilo++; if (zegar - c.od < 180) c.cz = Math.min(t.image instanceof HTMLImageElement || L.some((m) => ZY.has(m)) ? NAJDLUZEJ_ZYWI : NAJDLUZEJ, c.cz * 4); c.od = -1; }
      const swoj = !teraz || t.image instanceof HTMLImageElement || L.some((m) => ZY.has(m)); if (!jest || !L.every((m) => stare(m as unknown as Znaki, swoj ? (c?.cz ?? CZEKA) : prog(c?.cz)))) continue; const b = zrodlo(r, t); if (b < MIN_OBRAZ || (b > 2e6 && L.length >= 12) /* skóra i twarze wszystkich: przy zbliżeniu musiałoby wejść naraz kilkadziesiąt MB */) continue; t.dispose(); czekaO.set(t, { cz: c?.cz ?? CZEKA, od: Math.max(0, oddane()) }); st.obrazy++; st.mb += b / 1048576; }
    st.przegladow++;
  }
  const sprzataj = (): void => { const t0 = performance.now(), B = budzet(); zKarty = 0; try { while (praca && zKarty < (LUDZI_NA_KLATKE * B) / BUDZET && performance.now() - t0 < B /* próba ma kilka klatek na sekundę zamiast 60, więc w jednej klatce robi tyle, co telefon w dwudziestu */) if (praca.next().done) { praca = null; nast = zegar + (predko ? 0.8 : PRZERWA); } } catch { praca = null; nast = zegar + 30; } st.najdluzszy = Math.max(st.najdluzszy, performance.now() - t0); };
  const render = r.render; r.render = function (s: THREE.Object3D, k: THREE.Camera) {
    if (!glebokosc) { const t = performance.now(); if (t - ost > 6) { zegar += Math.min(1, (t - ost) / 1000); /* gra zatrzymana albo w tle: czas stoi */ ost = t; nr++; } } glebokosc++; try { render.call(r, s as THREE.Scene, k); } finally { glebokosc--; }
    if (glebokosc || !(s as THREE.Scene).isScene || !(k as THREE.PerspectiveCamera).isPerspectiveCamera || s.children.length < 8) return; if (scena !== s) { scena = s; praca = null; nast = zegar + 20; } if ((pilne && zegar > 20) || (!praca && zegar >= nast)) praca = przeglad(s); if (praca) sprzataj();
  } as typeof r.render;
  const koniec = r.dispose; r.dispose = function () { if (biezacy?.deref() === r0) biezacy = null; scena = null; praca = null; nast = Infinity; koniec.call(r); };
}
/* wspólne moduły gry nie znają silnika meczu */ (globalThis as { __porzadkiKarty?: typeof porzadkiKarty }).__porzadkiKarty = porzadkiKarty;
