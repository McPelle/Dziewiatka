// Obraz ciała zawodnika w nowym silniku: stopa naprawdę trafia w piłkę (przyjęcie, prowadzenie, kopnięcie), krok zgadza się z dotknięciami,
// a ciało pochyla się przy ruszaniu, hamowaniu i w zakręcie. Klipy zostają bez zmian — to tylko poprawka po mikserze (IK nogi) i obrót postaci.
// Pozę liczymy przed rysowaniem klatki (klatkaRig w haczyku siatki działał już po policzeniu szkieletu: obraz ciała był o klatkę spóźniony, a włosy — nie).
import { krotszeListy } from "./krotszeListy";
import { gdySaDane } from "./naKarcie";
import { ustawStyl } from "./stylRuchu";
import { krokStroju } from "./ruchStroju";
import { kontakty, kontaktyPostaci } from "./kontaktyPodloza";
export { kontaktyPilki } from "./kontaktyPodloza";
import * as THREE from "three";
import { animuj, type Postac } from "../../../../src/ui/three/zawodnik3d";
import * as studio from "../../../../src/ui/three/ruchStudio";
import { KLIP_GLOWKI, lotKlipuGlowki } from "../../../../src/ui/mecz3d/rdzen/glowka";
import type { KlatkaPowtorki, BuforPowtorki } from "../../../../src/ui/mecz3d/powtorka";
import type { AkcjaObrazu } from "../odgrywaczGra";
import { klatkaRig, statRigow, type Rig } from "../../../../src/ui/three/pilkarzModel";
import { kontaktCiala, przyZiemi } from "./kontaktCiala";
import { stopyNaPodlozu } from "./stopyNaPodlozu";
import { chwytPilki } from "./chwytPilki";
export { pilkaWDloniach } from "./chwytPilki";
import { celuj } from "./kosci";
import { receNaGlowie } from "./receNaGlowie";
import { czySlizg, ustawSlizg } from "./slizg3d";
import { zyjTwarz } from "./twarze3d";
import type { OsobaZTwarza } from "../emocje/twarze";
import type { WDrodze } from "../emocje/wykonanie";
import { maGest, tylkoZywy } from "../ruch/gesty";
import { gestZPoz, chodZPoz, czekaTeraz, czekaZPoz, obokZPoz, ruchZPoz, stoiObok, type Czeka } from "./warstwaPoz";
import type { ZlecRuchu } from "../ruch/zlecenie";
import type { OChodu } from "../ruch/chod";
import { poOstatniejScenie, przyZapomnieniu } from "./koniecSceny";
import { uscisk, type DaneUscisku } from "./uscisk3d";
import { naObraz, type UsciskOsoby } from "../podanieReki";
import { statInercji } from "../../../../src/ui/mecz3d/ruch/inercja";
import { PILKA } from "../../../../src/ui/mecz3d/rdzen/stale";

const { kontaktKlipu } = studio;
/** Ręce na głowie tak długo, jak trwa gest: klip ma 1,7 s i sam je opuszcza, więc między chwilami, gdy dłonie leżą na głowie, chodzi tam i z powrotem. */
const trzymajGlowe = (r: Rig, s: string): void => { const a = r.akcje[(r.akcje[s]?.getClip().name ?? s) + "@gora"]; if (!a || a.getEffectiveWeight() <= 0) return; if (a.time < 0.6) a.timeScale = 1; else if (a.time > 1.2) { a.time = 1.2; a.paused = false; a.timeScale = -0.45; } else if (a.timeScale < 0 && a.time < 0.72) a.timeScale = 0.45; else if (a.timeScale === 1) a.timeScale = 0.45; };
/** Klip gestu na górę ciała: ze studia ruchu albo z podstawowego modelu (klaskanie — w pętli, dopóki trwa gest). */
export const klipNaGore = (r: Rig, n: string): string | undefined => { const s = (studio as unknown as { akcja?: (r: Rig, n: string) => string | undefined }).akcja?.(r, n); if (s) { if (n === "lawkaZaGlowe") { trzymajGlowe(r, s); receNaGlowie(r); } return s; } if (!r.akcje[n]) return undefined; const a = r.akcje[n + "@gora"]; if (a && a.loop !== THREE.LoopRepeat) { a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = false; a.paused = false; a.play(); } return n; };

/** Kontakt stopy z piłką: chwila `t` (czas gry), punkt kostki względem ciała [m, układ boiska], wysokość kostki; noga null — ta, która w tej fazie kroku jest z przodu. */
export interface Kontakt { n: "l" | "r" | null; t: number; x: number; z: number; y: number; /** kierunek od kostki do piłki */ ux: number; uz: number }
export interface ObrazCiala { /** uścisk dłoni z drugą osobą (układ boiska silnika) */ uscisk?: DaneUscisku; /** bramkarz stoi albo idzie z piłką w rękach */ wRekach?: boolean; /** idzie krokami na żywo (ruch/chod.ts), a nie klipem */ chod?: OChodu; /** scena po golu albo po meczu: biegnie lub idzie z rękami i wzrokiem z partytury */ emo?: WDrodze; /** czyja to twarz (emocje/twarze.ts) */ kto?: Omit<OsobaZTwarza, "zmecz">; /** faza kroku z silnika 0..1 */ faza: number; /** o ile fazy przesunie się krok do kontaktu */ doKontaktu: number; kontakty: Kontakt[]; /** przyspieszenie ciała [m/s²] w układzie boiska */ a: [number, number]; /** kierunek ciała */ h: [number, number]; v: number; /** trwa akcja z klipu (bez pochylania i zgrywania kroku) */ akcja: boolean; /** zmęczenie 0..1 */ zmecz: number; /** bramkarz: akcja blisko — postawa gotowości */ czujny?: boolean; /** numer cięcia: zmiana = zawodnik przestawiony albo inne ujęcie, poza zaczyna się od nowa */ nrC?: number; /** gest samą górą ciała (klip studia), nogi dalej biegną */ gest?: string; /** jak długo ma trwać [s] */ gestT?: number; /** dłonie prowadzone do punktów (uścisk, ręka na ramieniu, piłka pod pachą) — układ boiska silnika */ rece?: { l?: [number, number, number]; r?: [number, number, number] } | null; /** kontuzjowany: dłoń na twarzy, obie dłonie na kolanie */ trzyma?: string; /** stojący po stracie gola: dłonie na biodrach */ postawa?: "biodra"; /** na co patrzy zamiast na piłkę (układ boiska silnika) */ patrzy?: [number, number, number]; /** stoi i nic nie robi: sytuacja do czekania składanego na żywo */ stoi?: Czeka; /** czas gry */ t: number }

/** Chwila, w której kostka nogi kopiącej jest ~25 cm przed miednicą i najniżej [s] — zmierzone w klipach (dotąd kontakt zakładano ~0,07 s za wcześnie: piłka ruszała, zanim noga do niej doszła). */
export const KONTAKT_STOPY: Record<string, number> = { strzal: 0.5, strzalPodbicie: 0.5, strzalPodbicieB: 0.51, strzalPodbicieC: 0.505, strzalWewnetrzna: 0.53, strzalWolej: 0.435, podanie: 0.47, podanieKrotkie: 0.49, podanieGorne: 0.495, podanieDlugie: 0.46, bramkarzWykop: 0.465 };

const WZROK = new THREE.Vector3();
interface StanNogi { w: number; x: number; z: number; y: number }
interface Stan { l: StanNogi; r: StanNogi; af: number; ab: number; f: number }
const stany = new WeakMap<Rig, Stan>();
/** Numer klatki sceny i klatka, w której poza postaci jest już policzona — wtedy haczyk szkieletu (pilkarzModel, łatka „poza policzona przed rysowaniem”) jej nie powtarza.
 *  Pozostałe haczyki siatek (twarz, gałki oczu, opaska, kołnierz, listy z odległości) działają w każdej klatce: dawniej obejście wyłączało je wszystkie. */
/** krótsze listy trójkątów: najwyżej jedna nowa osoba na klatkę (zmiennik; reszta ma je sprzed meczu) */ /** osoby, których listy czekają na dane z karty */ const listyWTle = new WeakSet<object>(); let zakladaj = 1; let nrKlatki = 0; const policzone = new WeakMap<Rig, number>();
export const nowaKlatka = (r?: THREE.WebGLRenderer) => { nrKlatki++; zakladaj = 1; if (r) { EKRAN.domElement.height = r.domElement.height; EKRAN.info.render.frame = r.info.render.frame; } kontakty.ileStop = 0; const t = performance.now(); if (t - ostKlatka > 0.5) { sredniaKlatka += (Math.min(60, t - ostKlatka) - sredniaKlatka) * 0.1; ostKlatka = t; } };
/** Poziom twarzy i gęstość włosów idą za planem postaci. Robi to haczyk siatki głowy, ale na planie średnim i dalekim tej siatki nie ma w kadrze: po jednym zbliżeniu (także po rozgrzewce) gęste
 *  włosy, 20–40 tys. punktów na osobę, zostawały w kamerze TV do końca meczu. Po cięciu na zbliżenie poziom ustala się tu, przed rysowaniem klatki. */
/** tyle z rysownika czyta poziom twarzy: wysokość obrazu i numer klatki */ const EKRAN = { domElement: { height: 800 }, info: { render: { frame: 0 } } };
function poziomTwarzy(p: Postac, kam: THREE.Camera): void {
  const z = p.twarzM?.zywa; if (!z) return; const lod = p.g.userData.lodAkt as number | undefined;
  const r = EKRAN as unknown as THREE.WebGLRenderer; if (lod) { if (z.lod) { z.wymusLod(0); z.sprawdzLod(r, kam); z.wymusLod(null); } } else if (!z.lod) z.sprawdzLod(r, kam);
  if (!lod) { drobneTwarzy(p, z.lod > 0 || !!(globalThis as { __pelneListy?: boolean }).__pelneListy); p.g.userData.malyWKadrze = z.lod === 0; if (p.g.userData.krotsze === undefined && !listyWTle.has(p.g) && --zakladaj >= 0) { listyWTle.add(p.g); if (gdySaDane(p.g, () => { krotszeListy(p); })) listyWTle.delete(p.g); } }
}
/** Zęby, język, rogówka, rzęsy, sznurówki i korki pod butem: 18 tys. trójkątów i siedem wywołań na osobę, a przy głowie mniejszej niż ok. 30 pikseli nie widać z nich nic. Warstwa, nie `visible` — tym steruje plan postaci. */
const DROBNE = /^(Zeby|Jezyk|Rogowka|Rzesy|Sznurowki|Korki)$/, drobne = new WeakMap<Postac, THREE.Object3D[]>();
function drobneTwarzy(p: Postac, widac: boolean): void {
  if ((p.g.userData.drobneTwarzy ?? true) === widac) return; p.g.userData.drobneTwarzy = widac; let l = drobne.get(p); if (!l) { l = []; p.g.traverse((x) => { if (DROBNE.test(String(x.userData.czesc))) l!.push(x); }); drobne.set(p, l); } for (const x of l) if (widac) x.layers.enable(0); else x.layers.disable(0);
}
let ostKlatka = 0, sredniaKlatka = 33; const parzystosc = new WeakMap<Rig, number>(); let ileRigow = 0;
/** Przy pełnych 60 klatkach postać z planu dalekiego (poniżej ok. 55 pikseli) liczy pozę co drugą klatkę: połowa w jednej, połowa w następnej; na ekranie przesuwa się w każdej. */
const pomijaPoze = (p: Postac, r: Rig): boolean => { if (sredniaKlatka > 21 || p.g.userData.lodAkt !== 2 || swiezo.has(r)) return false; let k = parzystosc.get(r); if (k === undefined) parzystosc.set(r, (k = ileRigow++ & 1)); return ((nrKlatki + k) & 1) === 1; };
/** koszt liczenia póz [ms] i liczba (pomiar: narzedzia/koszt-poz.mjs) */ export const statPoz = { ms: 0, n: 0, nogi: true }; if (typeof window !== "undefined") (window as unknown as { __statPoz?: typeof statPoz }).__statPoz = statPoz;
/** jak mocno lewa i prawa stopa idzie teraz do piłki */ const PRZY_PILCE: [number, number] = [0, 0];
/** Liczy pozę postaci teraz (przed rysowaniem). */
export function policzPoze(p: Postac, kam: THREE.Camera, kto = "") {
  const r = p.rig; if (!r || !p.g.visible) return; krokStroju(p);
  (r as Rig & { policzona?: () => boolean }).policzona ??= () => policzone.get(r) === nrKlatki; poziomTwarzy(p, kam);
  if (pomijaPoze(p, r)) { policzone.set(r, nrKlatki); return; } kontaktCiala(p); const t = performance.now(), bylo = statInercji.wylaczona; policzone.set(r, nrKlatki); if (swiezo.delete(r)) statInercji.wylaczona = true; const ileRig = statRigow.n; klatkaRig(r, kam); statInercji.wylaczona = bylo; if (statRigow.n !== ileRig) { const s = stany.get(r); PRZY_PILCE[0] = s?.l.w ?? 0; PRZY_PILCE[1] = s?.r.w ?? 0; stopyNaPodlozu(p, PRZY_PILCE, przyZiemi(r)); } kontaktyPostaci(p, kto); statPoz.ms += performance.now() - t; statPoz.n++;
}
/** Klip prowadzony przez silnik ma zatrzymany zegar — po akcji trzeba go puścić (inaczej wstawanie z murawy zamierało w pół ruchu). */
const prowadzony = new WeakMap<Rig, THREE.AnimationAction>(), pusc = (r: Rig) => { const a = prowadzony.get(r); if (a) { a.timeScale = 1; prowadzony.delete(r); } };
/** Postacie po cięciu obrazu: ta klatka bez wygładzania pozy. */ const swiezo = new WeakSet<Rig>(), nrCiecia = new WeakMap<Rig, number>();
/** Cięcie: zawodnik przestawiony na miejsce albo początek innego ujęcia — kończy klip ze starej chwili (leżenie, wstawanie), nic nie przenika. `nr` — numer cięcia; ten sam nic nie zmienia. */
export function ciecie(p: Postac, v: number, nr: number): boolean {
  const r = p.rig; if (!r) return false; const q = nrCiecia.get(r); nrCiecia.set(r, nr); if (q === undefined || q === nr) return false; pusc(r); p.poza = "bieg"; p.pozaT = 0; animuj(p, 3, 0.02); p.vS = v; const s = stany.get(r); if (s) { s.l.w = s.r.w = 0; s.af = s.ab = 0; } swiezo.add(r); return true;
}
/** Po animacji w klatce cięcia: przenikania klipów od razu skończone. */ export const poCieciu = (p: Postac) => { const r = p.rig; if (!r) return; if (r.gornaKlip && r.gornaCel) { r.wGora = 1; r.akcje[r.gornaKlip]?.setEffectiveWeight(/^lawkaZaGlowe/.test(r.gornaKlip) ? 50 : 4); } /* gest na górze ciała też od razu cały: ręce nie dojeżdżają do głowy po cięciu */ r.mixer.update(0.5); };
const DOJSCIE = 0.2, POWROT = 0.14, gladko = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, kl = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Przed animacją: noga kopiąca z silnika (klip lustrzany, gdy kopie druga noga); głowa patrzy na piłkę. */
export function przedAnimacja(p: Postac, noga: "l" | "r" | undefined, pilka: THREE.Vector3) { const r = p.rig; if (!r) return; r.patrz = pilka; const st = r.styl as (Rig["styl"] & { lewa0?: boolean }) | undefined; if (!st) return; st.lewa0 ??= st.lewonozny; st.lewonozny = noga ? noga === "l" : st.lewa0; }

/** Punkty na własnym ciele, których trzyma się kontuzjowany (układ sceny). */
/** Rana na głowie stojącego: wysokość nadgarstka względem kości głowy [m], gdy palce leżą na ranie. */
const RANA_Y: Record<string, number> = { luk: -0.02, glowa: 0.05, nos: -0.08, warga: -0.11 };
function chwytCiala(p: Postac, r: Rig, co: string): { l?: [number, number, number] | null; r?: [number, number, number] | null } | null {
  const k = r.kosci; if (co in RANA_Y) { if (!k.head) return null; k.head.getWorldPosition(H); const a = p.g.rotation.y, s = p.g.scale.y || 1, fx = Math.sin(a) * s, fz = Math.cos(a) * s; const b = co === "luk" ? -1 : 1 /* rozcięty jest lewy łuk — przyciska go lewa dłoń */, q: [number, number, number] = [H.x + fx * 0.15 - fz * 0.08 * b, H.y + (RANA_Y[co] - 0.03) * s, H.z + fz * 0.15 + fx * 0.08 * b]; return b < 0 ? { l: q, r: null } : { l: null, r: q }; } if (co === "twarz") { if (!k.head) return null; k.head.getWorldPosition(H); return { l: null, r: [H.x, H.y + 0.15, H.z] }; } if (!k.calf_l || !k.spine_03) return null; k.calf_l.getWorldPosition(K); k.spine_03.getWorldPosition(H); const x = H.x - K.x, z = H.z - K.z, n = Math.hypot(x, z) || 1, a = p.g.rotation.y, bx = Math.cos(a) * 0.075, bz = -Math.sin(a) * 0.075;
  return { l: [K.x + bx + (x / n) * 0.05, K.y + 0.02, K.z + bz + (z / n) * 0.05], r: [K.x - bx + (x / n) * 0.05, K.y, K.z - bz + (z / n) * 0.05] };
}
/** Co klatkę, po ustawieniu pozycji i animacji postaci. `f` — odbicie układu boiska w obrazie (±1). */
export function obrazCiala(p: Postac, o: ObrazCiala, f: number, dt: number) {
  const r = p.rig; if (!r || dt <= 0) return; let s = stany.get(r);
  if (!s) { stany.set(r, (s = { l: { w: 0, x: 0, z: 0, y: 0 }, r: { w: 0, x: 0, z: 0, y: 0 }, af: 0, ab: 0, f })); p.g.rotation.order = "YXZ"; const prev = r.poMikserze, st = s; r.poMikserze = (q) => { prev?.(q); nogi(q, st); }; }
  s.f = f; r.stopyIK = statPoz.nogi; r.zmeczenie = o.zmecz; { const q = o.uscisk; uscisk(p, q && f !== 1 ? { ...q, c: [q.c[0] * f, q.c[1], q.c[2] * f], e: [q.e[0] * f, q.e[1] * f] } : q); } dlonie(p, o.rece ? { l: o.rece.l && [o.rece.l[0] * f, o.rece.l[1], o.rece.l[2] * f], r: o.rece.r && [o.rece.r[0] * f, o.rece.r[1], o.rece.r[2] * f] } : o.trzyma ? chwytCiala(p, r, o.trzyma) : null, dt);
  // krok w rytmie dotknięć piłki: faza z silnika, dosuwana powoli (najwyżej ćwierć tempa kroku — bez ślizgania stóp)
  if (!o.akcja && r.gen && o.v > 0.8 && r.faza !== undefined) { const e = ((((o.faza - r.faza + 0.25) % 0.5) + 0.5) % 0.5) - 0.25, m = 0.25 * (o.v * dt) / Math.max(1, r.Lkroku ?? 2.2); r.faza = (r.faza + kl(e, -m, m) + 1) % 1; }
  // stopy: dojście do piłki i powrót do animacji
  const cel: Record<"l" | "r", { w: number; k: Kontakt } | null> = { l: null, r: null };
  for (const k of o.kontakty) { const za = k.t - o.t, w = za > 0 ? gladko(1 - za / DOJSCIE) : gladko(1 + za / POWROT); if (w <= 0) continue; if (!k.n) { const fz = ((r.faza ?? 0) + o.doKontaktu) % 1; k.n = fz > 0.2 && fz < 0.7 ? "r" : "l"; } const q = cel[k.n]; if (!q || q.w < w) cel[k.n] = { w, k }; }
  for (const n of ["l", "r"] as const) { const c = cel[n], q = s[n], w = c?.w ?? 0; if (c) { const g = q.w < 0.05 ? 1 : 1 - Math.exp(-dt * 40); const bl = PILKA.r * 0.6; /* stopa dochodzi do powierzchni prawdziwej piłki */ q.x += (c.k.x + c.k.ux * bl - q.x) * g; q.z += (c.k.z + c.k.uz * bl - q.z) * g; q.y += (c.k.y - q.y) * g; } q.w += kl(w - q.w, -16 * dt, 16 * dt); }
  r.priorytet = s.l.w > 0 || s.r.w > 0 || o.kontakty.length > 0 || undefined;
  // pochylenie: w przód przy ruszaniu, w tył przy hamowaniu, do środka zakrętu — jak odwrócone wahadło (część całym ciałem, część tułowiem)
  const af = o.akcja ? 0 : o.a[0] * o.h[0] + o.a[1] * o.h[1], ab = o.akcja ? 0 : o.a[0] * o.h[1] - o.a[1] * o.h[0], k = 1 - Math.exp(-dt / 0.11); s.af += (af - s.af) * k; s.ab += (ab - s.ab) * k;
  const luk = Math.abs(r.wLuk ?? 0), przod = kl(Math.atan(s.af / 9.81) * 0.7, -0.17, 0.26), bok = kl(Math.atan(s.ab / 9.81) * 0.8 * (1 - 0.6 * luk), -0.3, 0.3);
  p.g.rotation.x = przod * 0.35; p.g.rotation.z = -bok; r.pochylenie = (r.pochylenie ?? 0) + przod * 0.65;
}
/** Sędzia podaje rękę (po meczu): jego pozę liczy scena, więc uścisk i spojrzenie dochodzą tu. */
export function usciskSedziego(p: Postac, od: { przerwy?: { podanie(id: string): UsciskOsoby | null; dlonie?(id: string): { l?: [number, number, number]; r?: [number, number, number] } | null }; f?: number }, id: string) { const dl = od.przerwy?.dlonie?.(id) ?? null; if (dl || p.g.userData.receSedziego) { p.g.userData.receSedziego = !!dl; dlonie(p, dl, 1 / 50); } /* rzut monetą: dłonie prowadzi scena (układ obrazu) */ const q = naObraz(od.przerwy?.podanie(id) ?? null, od.f ?? 1); uscisk(p, q?.d); if (q && p.rig) p.rig.patrz = WZROK_S.set(...q.patrzy); }
const WZROK_S = new THREE.Vector3();
/** Sędzia, który stoi i niczego nie pokazuje: czekanie złożone na żywo. Przy geście, biegu, powtórce i z kartką albo tablicą w dłoniach oddaje ciało. Asystent trzyma chorągiewkę, więc rąk nie splata. */
export function sedziaStoi(p: Postac, id: string, v: number, dt: number, zajety: boolean, rk: { kartka?: THREE.Object3D; tablica?: { g: THREE.Object3D } } | undefined, pilka: THREE.Vector3, od?: { t: number; f?: number; rzutSedz?: { zlec(t: number): (ZlecRuchu & { ma: boolean }) | null } | null; intencjeSedziow?: Map<string, { gest?: { klip: string; od: number; do: number } }> }): void { /* rzut sędziowski: podnosi piłkę, trzyma i upuszcza */ const zr = id === "S" && !zajety ? od?.rzutSedz?.zlec(od.t) ?? null : null, pr = ruchZPoz(p, zr, od?.f ?? 1, dt, pilka), ud = p.g.userData as { pilkaS?: boolean }; if (pr || ud.pilkaS) { chwytPilki(p, zr?.ma ? "chwyt" : undefined, pilka, !!zr?.ma, PILKA.r + 0.016, dt); ud.pilkaS = pr; } if (pr) zajety = true; const gi = od?.intencjeSedziow?.get(id)?.gest, wlasny = !!gi && tylkoZywy(gi.klip) && od!.t >= gi.od && od!.t <= gi.do, gest = wlasny ? gi!.klip : maGest(p.poza) && p.pozaT > 0 ? p.poza as string : null, wolny = !zajety && (!!gest || (!rk?.kartka?.visible && !rk?.tablica?.g.visible && (!p.poza || /^(stoi|reke)/.test(p.poza)))); obokZPoz(p, wolny && v < 0.3 ? stoiObok(p, `sedzia|${id}`, "sedzia", -1, /^A/.test(id) ? "r" : undefined) : null, v, dt, pilka, wolny); gestZPoz(p, wolny ? gest : null, dt, gi && gest === gi.klip ? Math.min(12, gi.do - gi.od) : undefined /* trzyma sygnał tyle, ile ma trwać, zamiast pokazywać go drugi raz */, wlasny && od!.t - gi!.od < 0.12); zyjTwarz(p, { id: `sedzia|${id}`, rola: "sedzia", sd: -1, zmecz: 0 }); }
/** Kontuzjowany leży, aż go opatrzą. Studio ruchu po każdym upadku samo podnosi postać, gdy poza nie nazywa się „lezy” — dlatego leżenie z bólu idzie jako „lezy” z klipem urazu, a klip upadku przenika w nie płynnie. */
function lezenie(p: Postac, boli: boolean) {
  const r = p.rig!, ud = p.g.userData; if (!boli) { if (ud.uraz) ud.uraz = undefined; return; } p.poza = "lezy"; if (ud.uraz) return; ud.uraz = true; const j = r.jednorazowa; if (j && r.akcje[j]) { pusc(r); r.akcje._upadek = r.akcje[j]; r.jednorazowa = "_upadek"; }
}
/** Zwija się z bólu tam i z powrotem, zamiast zastygnąć po końcu klipu. */
const boli = (r: Rig | undefined) => { const a = r?.jednorazowa && /^lezyBol/.test(r.jednorazowa) ? r.akcje[r.jednorazowa] : undefined; if (!a) return; if (a.loop !== THREE.LoopPingPong) { a.setLoop(THREE.LoopPingPong, Infinity); a.clampWhenFinished = false; } a.timeScale = a.timeScale < 0 ? -0.6 : 0.6; };
/** komu silnik kazał oprzeć dłonie na biodrach (tylko im wolno je potem zdjąć: innym trzyma je scena) */ const naBiodrach = new WeakSet<Rig>();
/** Cały ruch postaci na tę klatkę z danych silnika (na żywo albo z zapisu powtórki). Zwraca lot zawarty w klipie główki — do odjęcia od wysokości. */
export function ruchZSilnika(p: Postac, ak: AkcjaObrazu | null, ob: ObrazCiala | null, v: number, dt: number, f: number, pilka: THREE.Vector3): number {
  const cie = !!ob && ciecie(p, v, ob.nrC ?? 0);
  const zl = ak?.ruch ?? null, zRuchu = ruchZPoz(p, zl, f, dt, pilka), zRak = zRuchu && zl ? (zl.co === "rekami" ? (zl.rodzaj === "czeka" ? 1e9 : zl.tK) : zl.trzymaDo ?? -1) : -1 /* do tej chwili ma piłkę w dłoniach */, jedna = zRuchu && zl?.co === "rekami" && /^(bark|zBoku|dolny)$/.test(zl.rodzaj) && zl.t > zl.tK * 0.26 ? zl.noga : undefined, sam = !zRuchu && !ak && (!ob?.gest || maGest(ob.gest)) && !ob?.rece && !ob?.trzyma && (!ob?.wRekach || !!ob.emo), byly = !!p.g.userData.krokami, czeka = czekaTeraz(p), stanal = sam && !ob?.emo && !!ob?.stoi && !ob.czujny && v < (czeka ? 0.4 : 0.2) /* stoi: po chwili kroki przechodzą wprost w czekanie */, krokami = sam && !!ob?.chod && (!!ob.emo || (v < (ob.czujny !== undefined ? (byly ? 3.3 : 2.6) : byly ? 2.7 : 1.9) && (!stanal || (byly && !czeka)))); p.g.userData.krokami = chodZPoz(p, krokami ? ob!.chod! : null, (p as unknown as { id?: string }).id ?? "br", dt, pilka, "pilka", ob?.emo ?? null); if (zRuchu && ak) { ak = null; if (ob) ob = { ...ob, akcja: true, kontakty: [] }; } else if (ak?.poza === "zongl") ak = null; /* żonglerka nie ma klipu: gdy warstwa jej nie rysuje, zostaje bieg */ // ciało prowadzi ruch złożony na żywo: bez klipu
  czekaZPoz(p, stanal ? ob!.stoi! : null, f, v, dt, pilka); const gestNaZywo = gestZPoz(p, sam ? ob?.gest ?? null : null, dt, ob?.gestT); if (ob?.kto) zyjTwarz(p, { ...ob.kto, zmecz: ob.zmecz ?? 0 }, ob.t);
  ustawStyl(p, v, dt, !!ak || !!ob?.gest || !!ob?.wRekach, ob?.zmecz ?? 0);
  const sl = !!ak && czySlizg(ak.poza); ustawSlizg(p.rig, sl ? ak!.poza : null, ak?.noga, ak?.t); if (ak) { p.poza = (sl ? "wslizg" : ak.poza) as Postac["poza"]; p.pozaT = Math.max(p.pozaT, Math.min(ak.zostalo, 0.6)); if (ak.kier) p.kierParady = ak.kier; if (ak.typStrzalu) p.g.userData.typStrzalu = ak.typStrzalu; if (ak.wysoka !== undefined) p.g.userData.paradaWysoka = ak.wysoka; if (ak.parada) p.g.userData.parada = ak.parada; }
  if (p.rig) lezenie(p, ak?.poza === "lezyBol"); const bierze = zl?.co === "rekami" && /^(podnosi|lapie)$/.test(zl.rodzaj), wRekachZ = !!zl && zl.rodzaj !== "kladzie" && (bierze ? zl.t >= zl.tK : zl.t < zRak); chwytPilki(p, zl && wRekachZ ? (/^(aut|czeka)$/.test(zl.rodzaj) ? "aut" : "chwyt") : ak?.zDolu ? "bramkarzChwytDol" : ak?.poza ?? (ob?.wRekach ? "chwyt" : undefined), pilka, wRekachZ ? true : ak ? !!ak.wReku && (ak.poza !== "aut" || (ak.za ?? 1) > 0) : !!ob?.wRekach, PILKA.r + 0.016 /* dłoń przy skórze piłki */, dt, ak?.poza === "bramkarzChwytKlatka" && ak.wysoka ? 1 - gladko(((-(ak.za ?? 0)) - 0.34) / 0.42) : 0, zl && zl.t < zRak ? jedna : undefined);
  if (!ak && p.poza === "lezy") { p.poza = "stoi"; p.pozaT = 0; } // poza „leży” sama się nie kończyła: faulowany grał dalej na leżąco
  if (ob?.czujny !== undefined) p.g.userData.bramkarzCzujny = ob.czujny; if (ob) przedAnimacja(p, ak?.noga, ob.patrzy ? WZROK.set(ob.patrzy[0] * f, ob.patrzy[1], ob.patrzy[2] * f).clone() : pilka); if (ob?.gest && !ak && !gestNaZywo && p.rig) p.rig.gornaPoza = klipNaGore(p.rig, ob.gest); if (p.rig && (ob?.postawa || naBiodrach.has(p.rig))) { if (ob?.postawa) { naBiodrach.add(p.rig); p.rig.rece = ob.postawa; } else { naBiodrach.delete(p.rig); p.rig.rece = undefined; } } animuj(p, v, dt); if (cie) poCieciu(p); if (p.g.userData.uraz) boli(p.rig); if (ob) obrazCiala(p, ob, f, dt); const r = p.rig, j = r?.jednorazowa; if (r && (!ak || !j)) pusc(r); if (!ak || !r || !j) return 0;
  // chwila klipu prowadzona przez silnik: kontakt stopy (głowy, rąk) z piłką wypada wtedy, gdy piłka naprawdę rusza
  const n = j.replace(/@.*$/, ""), a = r.akcje[j], t = ak.za !== undefined ? (KONTAKT_STOPY[n] ?? (/^glowka/.test(n) ? KLIP_GLOWKI.szczyt : kontaktKlipu(n)) ?? (/^aut/.test(n) ? 0.5 : /^przyjecie/.test(n) ? 0.3 : /^parada/.test(n) ? 0.62 : 0.4)) - ak.za : ak.t; if (!a || t === undefined) return 0;
  if (prowadzony.get(r) !== a) { pusc(r); prowadzony.set(r, a); } a.timeScale = 1e-4; a.time = Math.max(0, Math.min(t, a.getClip().duration - 0.01)); return /^glowka/.test(n) ? lotKlipuGlowki(a.time, r.syl?.skok ?? 0) : 0;
}
/** Klatka powtórki między dwiema zapisanymi: w zwolnionym tempie obraz płynie, zamiast powtarzać te same klatki. */
export function plynnaKlatka(B: BuforPowtorki, n: number, u: number, ost: number, a: KlatkaPowtorki, b: KlatkaPowtorki): KlatkaPowtorki {
  B.odczyt(n, a); if (u < 0.01 || n + 1 > ost) return a; B.odczyt(n + 1, b); const w = plynna; w.a = a; w.b = b; w.u = Math.hypot(b.pilka[0] - a.pilka[0], b.pilka[2] - a.pilka[2]) > 2 ? 0 : u; for (let i = 0; i < 3; i++) w.pilka[i] = a.pilka[i] + (b.pilka[i] - a.pilka[i]) * w.u; for (let i = 0; i < 2; i++) w.osl[i] = a.osl[i] + (b.osl[i] - a.osl[i]) * w.u; w.t = a.t + w.u / 60; return w;
}
const wyn: [number, number, number, number, number] = [0, 0, 0, 0, 0];
const plynna: KlatkaPowtorki & { a: KlatkaPowtorki | null; b: KlatkaPowtorki | null; u: number } = { a: null, b: null, u: 0, pilka: [0, 0, 0], osl: [0, 0], t: 0, cialo(id) { const p = this.a!.cialo(id); if (!p) return undefined; for (let i = 0; i < 5; i++) wyn[i] = p[i]; const q = this.b!.cialo(id); if (!q || Math.hypot(q[0] - wyn[0], q[2] - wyn[2]) > 1) return wyn; const u = this.u; for (const i of [0, 1, 2, 4]) wyn[i] += (q[i] - wyn[i]) * u; const d = q[3] - wyn[3]; wyn[3] += Math.atan2(Math.sin(d), Math.cos(d)) * u; return wyn; } };
/** Tablica sędziego technicznego trzymana oburącz i prosto (była przypięta do jednej dłoni i kręciła się razem z nią). */
export function tablicaWDloniach(p: Postac, t: THREE.Object3D) {
  const a = p.rig?.kosci.hand_l, b = p.rig?.kosci.hand_r; if (!a || !b || !t.parent || !t.visible) return; a.getWorldPosition(A); b.getWorldPosition(T); P.copy(T); A.add(T).multiplyScalar(0.5); const u = Math.min(1, Math.max(0, (A.y - p.g.position.y - 0.98) / 0.2)), y = p.g.rotation.y; A.y += 0.1; A.x += Math.sin(y) * 0.06; A.z += Math.cos(y) * 0.06; /* ręce opuszczone: tablica zwisa z prawej dłoni wzdłuż nogi */ P.y -= 0.13; P.x -= Math.cos(y) * 0.03; P.z += Math.sin(y) * 0.03; A.lerpVectors(P, A, u * u * (3 - 2 * u)); qa.setFromAxisAngle(D.set(0, 1, 0), y - (Math.PI / 2) * (1 - u)); t.parent.updateWorldMatrix(true, false); MT.compose(A, qa, K2.set(1, 1, 1)); MT.premultiply(MO.copy(t.parent.matrixWorld).invert()); MT.decompose(t.position, t.quaternion, t.scale);
}
/** Kartka sędziego trzymana w palcach: wystaje ponad dłoń, przodem do ukaranego (była w środku pięści i widać było najwyżej jej krawędź). 8 × 11,5 cm. */
export function kartkaWDloni(p: Postac, k: THREE.Object3D) {
  const h = p.rig?.kosci.hand_r, m = p.rig?.korzen.getObjectByName("middle_01_r"); if (!h || !m || !k.parent || !k.visible) return; h.getWorldPosition(A); m.getWorldPosition(T); D.subVectors(T, A).normalize(); A.copy(T).addScaledVector(D, 0.062); P.set(Math.sin(p.g.rotation.y), 0, Math.cos(p.g.rotation.y)); P.addScaledVector(D, -P.dot(D)); if (P.lengthSq() < 0.02) return; P.normalize(); K2.crossVectors(D, P);
  k.parent.updateWorldMatrix(true, false); MT.makeBasis(K2, D, P).setPosition(A); MT.premultiply(MO.copy(k.parent.matrixWorld).invert()); MT.decompose(k.position, k.quaternion, k.scale); k.scale.multiplyScalar(1.15);
}
/** Postać bez silnika (powtórka bez zapisu, cieszynka): prosto. */
export function wyprostuj(p: Postac) { if (p.g.rotation.x || p.g.rotation.z) p.g.rotation.x = p.g.rotation.z = 0; if (p.rig) { const s = stany.get(p.rig); if (s) { s.l.w = s.r.w = 0; s.af = s.ab = 0; } } }

const H = new THREE.Vector3(), K = new THREE.Vector3(), A = new THREE.Vector3(), T = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), K2 = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), G = new THREE.Vector3(), MT = new THREE.Matrix4(), MO = new THREE.Matrix4();
/** IK dwóch kości: biodro–kolano–kostka; kolano zostaje po tej stronie, na którą zgina je animacja. */
function nogi(r: Rig, s: Stan) {
  if ((s.l.w < 0.01 && s.r.w < 0.01) || !r.g) return; r.g.updateMatrixWorld(true); r.g.getWorldPosition(G); const sk = r.g.scale.y || 1;
  for (const n of ["l", "r"] as const) {
    const q = s[n], th = r.kosci["thigh_" + n], ca = r.kosci["calf_" + n], fo = r.kosci["foot_" + n]; if (q.w < 0.01 || !th || !ca || !fo) continue;
    th.getWorldPosition(H); ca.getWorldPosition(K); fo.getWorldPosition(A); T.set(G.x + q.x * s.f, G.y + Math.max(q.y, 0.08 * sk), G.z + q.z * s.f); T.lerp(A, 1 - q.w);
    const a = K.distanceTo(H), b = A.distanceTo(K); D.subVectors(T, H); const dl = kl(D.length(), Math.abs(a - b) + 1e-3, (a + b) * 0.995); D.normalize();
    const c = (a * a + dl * dl - b * b) / (2 * a * dl), si = Math.sqrt(Math.max(0, 1 - c * c)); P.subVectors(K, H); P.addScaledVector(D, -P.dot(D)); if (P.lengthSq() < 1e-6) { P.set(0, 0, 1).applyQuaternion(r.g.quaternion); P.addScaledVector(D, -P.dot(D)); } P.normalize();
    K2.copy(H).addScaledVector(D, a * c).addScaledVector(P, a * si); celuj(th, ca, K2.sub(H).normalize()); ca.getWorldPosition(K); T.copy(H).addScaledVector(D, dl); celuj(ca, fo, T.sub(K).normalize());
  }
}

interface StanRak { l: StanNogi; r: StanNogi; gx: number; gz: number } const raki = new WeakMap<Rig, StanRak>(), B = new THREE.Vector3(), L = new THREE.Vector3();
/** Dłonie do punktów w obrazie [m]: płynne dojście i powrót do animacji. Wołać co klatkę przed policzeniem pozy; bez celu ręce wracają do klipu. */
export function dlonie(p: Postac, cel: { l?: [number, number, number] | null; r?: [number, number, number] | null } | null, dt: number) {
  const r = p.rig; if (!r) return; let s = raki.get(r); if (!s) { if (!cel) return; raki.set(r, (s = { l: { w: 0, x: 0, z: 0, y: 0 }, r: { w: 0, x: 0, z: 0, y: 0 }, gx: p.g.position.x, gz: p.g.position.z })); const prev = r.poMikserze, st = s; r.poMikserze = (q) => { prev?.(q); ramiona(q, st); }; }
  const mx = p.g.position.x - s.gx, mz = p.g.position.z - s.gz, idzie = Math.hypot(mx, mz) < 1; s.gx = p.g.position.x; s.gz = p.g.position.z; // cel wygładzany względem ciała, nie boiska — u biegnącego dłoń nie zostaje w tyle
  const a = 1 - Math.exp(-8 * dt), b = Math.min(1, 16 * dt); for (const n of ["l", "r"] as const) { const q = s[n], k = cel?.[n]; if (idzie) { q.x += mx; q.z += mz; } if (k) { const e = q.w < 0.02 ? 1 : b; q.x += (k[0] - q.x) * e; q.y += (k[1] - q.y) * e; q.z += (k[2] - q.z) * e; q.w += (1 - q.w) * a; } else { q.w *= 1 - a; if (q.w < 0.01) q.w = 0; } }
}
/** IK ramienia: bark–łokieć–nadgarstek z trójkąta; łokieć w dół, lekko na zewnątrz i do tyłu. */
function ramiona(r: Rig, s: StanRak) {
  if ((s.l.w < 0.01 && s.r.w < 0.01) || !r.g) return; r.g.updateMatrixWorld(true); const kat = r.g.rotation.y, fx = Math.sin(kat), fz = Math.cos(kat);
  for (const n of ["l", "r"] as const) { const q = s[n], ra = r.kosci["upperarm_" + n], pr = r.kosci["lowerarm_" + n], dl = r.kosci["hand_" + n]; if (q.w < 0.01 || !ra || !pr || !dl) continue; const b = n === "r" ? 1 : -1, w = q.w * q.w * (3 - 2 * q.w);
    ra.getWorldPosition(B); pr.getWorldPosition(L); dl.getWorldPosition(A); const l1 = B.distanceTo(L), l2 = L.distanceTo(A); T.set(q.x, q.y, q.z).sub(A).multiplyScalar(w).add(A); D.subVectors(T, B); let d = D.length(); if (d < 0.05) continue; D.divideScalar(d); d = Math.min(d, (l1 + l2) * 0.995); T.copy(B).addScaledVector(D, d);
    P.set(-fz * 0.4 * b - fx * 0.25, -1, fx * 0.4 * b - fz * 0.25); P.addScaledVector(D, -P.dot(D)).normalize(); const c = kl((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), si = Math.sqrt(1 - c * c); L.copy(B).addScaledVector(D, c * l1).addScaledVector(P, si * l1);
    celuj(ra, pr, K2.subVectors(L, B).normalize()); pr.getWorldPosition(L); celuj(pr, dl, K2.subVectors(T, L).normalize()); }
}

const zaslaniaja = new Set<Postac>();
poOstatniejScenie(() => { zaslaniaja.clear(); plynna.a = plynna.b = null; }); przyZapomnieniu((p) => { zaslaniaja.delete(p as Postac); });
/** Nikt nie wbiega w obiektyw: postać tuż przed kamerą powtórki albo scenki znika na te klatki (zasłaniała gola albo było widać wnętrze koszulki). `prog` — ile metrów od kamery ma być pusto; 0 — wyłączone. */
export function odslonKadr(poz: readonly number[], cel: readonly number[], grupy: readonly Iterable<Postac>[], prog: number) {
  for (const p of zaslaniaja) p.g.visible = true; zaslaniaja.clear(); if (prog <= 0 || poz[1] > 2.8) return; const kx = cel[0] - poz[0], kz = cel[2] - poz[2], n = Math.hypot(kx, kz) || 1;
  for (const g of grupy) for (const p of g) { if (!p.g.visible) continue; const x = p.g.position.x - poz[0], z = p.g.position.z - poz[2]; if (Math.hypot(x, z) < prog && (x * kx + z * kz) / n > -0.5) { p.g.visible = false; zaslaniaja.add(p); } }
}
