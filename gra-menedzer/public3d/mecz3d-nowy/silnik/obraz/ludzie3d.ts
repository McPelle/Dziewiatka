// Rysowanie ludzi wokół boiska (ruch: silnik/ludzie.ts): trenerzy, rezerwowi na ławce i na rozgrzewce, podający piłki.
// Płynność: postacie powstają po jednej co kilka klatek; ławkę liczymy tylko w ujęciach, w których ją widać; dalekie pozy co 2–3 klatki; dzieci i piłki to dwie siatki instancjonowane.
import { gestZPoz, obokZPoz, ruchZPoz, stoiObok, type Lawka } from "./warstwaPoz";
import { maGest } from "../ruch/gesty";
import { zyjTwarz } from "./twarze3d";
import { gwizdek } from "../../../../src/ui/three/dzwiek";
import * as THREE from "three";
import { animuj, stworzPostac, ustawPozeZdjecia, wyglad3D, type Postac, type PozaZdjecia } from "../../../../src/ui/three/zawodnik3d";
import { gestStudia } from "../../../../src/ui/three/sedziowie3d";
import { dodajAkcesoriaSztabu, dodajCzapkeISzalik, dresZawodnikaKlubu, opcjePostaciSztabu, ubiorSztabuKlubu } from "../../../../src/ui/ubiorSztabu3d";
import { budowaTreneraKlubu } from "../../../../src/engine/budowaGra";
import { dnaTreneraKlubu } from "../../../../src/engine/generatorAkcji/trenerAI";
import type { MeczLive } from "../../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../../src/engine/types";
import { pilkaPodana, zapasowa, type Czlowiek, type Ludzie, type NaLawce } from "../ludzie";
import type { Przerwy } from "../przerwy";
import { ustawLodSceny, wypalKsztaltBlisko, wypalKsztaltLod } from "../../../../src/ui/three/lodKsztalt";
import { obrazSceny } from "../../../../src/ui/three/lodPostaci";
import { ciecie, dlonie, klipNaGore, poCieciu, policzPoze } from "./cialo3d";
import { terenZSiatki, ustawPodlozeStop } from "./stopyNaPodlozu";
import { poOstatniejScenie } from "./koniecSceny";
import { uscisk } from "./uscisk3d";
import { kontakty, type Nawierzchnia } from "./kontaktyPodloza";
import { Figura, otoczenie, wzrokLudzi, zywi, type OsobyPieczone } from "./pieczone";
import { obsadaHali } from "./obsadaHali";
import { PodajacyZBliska } from "./podajacy3d";
import type { ObslugaNawierzchni } from "../emocje/nawierzchnia";
import { Nawierzchnia3d } from "./nawierzchnia3d";
import { MonitorVar3d } from "./monitorVar3d";
import { Bidony3d, type Trzyma } from "./bidony3d";
import { Szmatki } from "./szmatka3d";
import { syrena, TrenerzyHali, type OdTrenerow } from "./trenerzyHali";
import { stworzPostacKroki } from "./osobyKroki";
import { oddechKroku, poKolei, pora, wKrokach as naKroki, zKrokami } from "./szybkieWczytanie";
import { odziezKlubu, ubierzOsobe, ubierzOsobeKroki } from "./ubiorKlubu";
import { WymianaKoszulek } from "./koszulki3d";
import { zabrudz, type CzescBrudu } from "../../../../src/ui/zabrudzenia3d";
import { PILKA } from "../../../../src/ui/mecz3d/rdzen/stale";
import { odRazu, poLudziach, tloTrwa } from "./dobudowa";
import { HX, HZ } from "../gra/model";
import type { Zaw } from "../gra/gra";
import { nrOsoby, siadaFP, wstajeFP, znacznikFP3d } from "./zmiany3d";
import type { Wierzch } from "../../../../src/engine/generatorUbioru";

const ZIEMIA = new THREE.Vector3(0, -50, 0), PILKA_L = new THREE.Vector3(0, 0.11, 0);
poOstatniejScenie(() => ustawPodlozeStop({})); // raz, przy wczytaniu modułu: dopisywane w każdym meczu z wnętrza klasy trzymało całą zamkniętą scenę (ok. 550 MB na mecz)
interface OdLudzi { /** monitor VAR przy linii */ varM?: { monitor: { x: number; z: number } | null }; /** mop w hali, grabie na plaży */ obslugaPola?: ObslugaNawierzchni; bidony?: { jak: [string, Trzyma] | null; zabrany: readonly [boolean, boolean] }; /** jaki gest górą ciała pokazuje ta osoba */ gestCo?(id: string): string | undefined; zdarzenia?: OdTrenerow["zdarzenia"]; ludzie?: Ludzie; przerwy?: Przerwy; t: number; /** odbicie układu boiska w obrazie */ f?: number; o?: { mala?: { dysc: "futsal" | "plaza" }; ziarno?: string; dane?: unknown; wymiana?: () => number }; g?: { zaw: Zaw[]; posiada: 0 | 1 | null; faza: string; b?: { p: readonly number[] } }; brud?: { kto: string; czesc: CzescBrudu; strona: 1 | -1; sila: number }[]; nawierzchnia?: () => Nawierzchnia }
/** Każda piłka u podającego leży inną stroną do kamery; ta w locie obraca się. */ const OBROTY = Array.from({ length: 9 }, (_, i) => new THREE.Quaternion().setFromEuler(new THREE.Euler(i * 1.7 + 0.4, i * 2.9, 0))), OBROT_LOTU = new THREE.Quaternion();
export class Ludzie3D {
  private p = new Map<string, Postac | null>(); private wzrok = new Map<string, THREE.Vector3>(); private nr = 0; private kula = new THREE.Sphere(); private frustum = new THREE.Frustum(); private M = new THREE.Matrix4(); private dzieci: Figura[] = []; private widziane = new Set<string>(); private L: Ludzie | null = null; private pilki: THREE.InstancedMesh | null = null; private V = new THREE.Vector3(); private Q = new THREE.Quaternion(); private J = new THREE.Vector3(1, 1, 1);
  private podloze = false; private monitor: MonitorVar3d | null = null;
  /** pomiar: ile postaci stoi w scenie i ile policzono w tej klatce */ stat = { jest: 0, liczone: 0, msTworzenia: 0 };
  constructor(private s: StanGry, private m: MeczLive, private scena: THREE.Scene, private lekka: boolean, private data: Date = new Date(2026, 8, 20), private wzorPilki: () => THREE.Mesh | null) { if (typeof window !== "undefined") (window as unknown as { __ludzie3d?: unknown }).__ludzie3d = this; }

  klatka(od: OdLudzi, dt: number, widac: boolean, kam: THREE.PerspectiveCamera, wysObrazu: number, postac?: (id: string) => Postac | undefined, kolor?: (id: string) => string | undefined) {
    obrazSceny.wys = wysObrazu; { const b = od.g?.b?.p, f = od.f ?? 1; wzrokLudzi.jest = !!b; if (b) wzrokLudzi.pilka.set(b[0] * f, b[1], b[2] * f); }
    if (od.przerwy?.gwizd) { gwizdek(true, od.przerwy.gwizd); od.przerwy.gwizd = 0; } if (od.przerwy?.syrena) { od.przerwy.syrena = 0; syrena(); } if (od.nawierzchnia) kontakty.nawierzchnia = od.nawierzchnia(); if (!this.podloze) { this.podloze = true; const pi = this.scena.getObjectByName("piasekBoiska") as THREE.Mesh | undefined; let sztuczna = false; if (!od.o?.mala) this.scena.traverse((x) => { const u = ((x as THREE.Mesh).material as THREE.Material | undefined)?.userData?.murawa as { uSztuczna?: { value: number } } | undefined; if ((u?.uSztuczna?.value ?? 0) > 0.5) sztuczna = true; }); ustawPodlozeStop({ teren: pi ? terenZSiatki(pi) : null, sztuczna }); } if (postac && od.brud?.length) { const n = kontakty.nawierzchnia, rodzaj = n === "piasek" ? "piasek" as const : n === "bloto" || n === "trawaMokra" ? "bloto" as const : "trawa" as const; for (const q of od.brud.splice(0)) zabrudz(postac(q.kto)?.rig ?? undefined, q.czesc, q.strona, rodzaj, q.sila); } // wślizg, upadek, parada: plama po tej stronie, na której leżał
    if (od.o?.mala) return this.hala(od, dt, widac, kam, wysObrazu, kolor, postac); if (od.varM?.monitor || this.monitor) (this.monitor ??= new MonitorVar3d(this.scena)).klatka(od.varM?.monitor); const L = od.ludzie; if (!L) return; this.nr++; this.stat.liczone = 0; this.L = L; this.widziane.clear(); if (zywi.scena !== this.scena) { zywi.scena = this.scena; zywi.rysuje = (id) => { const q = this.L?.osoby.get(id); return !!q && (this.widziane.has(id) || q.stan !== "siedzi"); }; } kam.updateMatrixWorld(); this.frustum.setFromProjectionMatrix(this.M.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse)); const nisko = kam.position.y < 7, px = (1.8 * wysObrazu) / (2 * Math.tan((kam.fov * Math.PI) / 360)), sl = this.lekka ? 2.2 : 1; let nowa = this.nr % 5 === 0, i = 0;
    for (const q of L.osoby.values()) {
      i++; let p = this.p.get(q.id); const siedzi = q.stan === "siedzi"; if (p === undefined) { if (!nowa || (this.lekka && siedzi && q.fotel > 5) || (siedzi && tloTrwa())) continue; nowa = false; if (!odRazu()) { if (!this.powstaje.has(q.id)) void poKolei(() => this.wKrokach(q), !siedzi); continue; } /* w grze powstaje w krokach i pojawia się, gdy jest gotowa */ const t0 = performance.now(); p = this.stworz(q); this.p.set(q.id, p); this.stat.msTworzenia = Math.max(this.stat.msTworzenia, performance.now() - t0); this.stat.jest++; } if (!p) continue;
      this.osoba(q, p, L, od, dt, kam, px, sl, i, widac, nisko, false);
    }
    for (const [id, p] of this.p) if (p && !L.osoby.has(id)) p.g.visible = false; this.drobne(L, od.t, dt, widac, kam, px, wysObrazu); if (postac) this.bidony(od, postac); if (postac) this.wymiana(od, postac);
  }
  /** Jedna osoba przy boisku w tej klatce: miejsce, plan z odległości, czekanie, chód, siedzenie, gest, scena i twarz. `mala` — hala i plaża: postać postawiła scena gry, więc jej widoczność i plan zostają po tamtej stronie. */
  private osoba(q: Czlowiek, p: Postac, L: Ludzie, od: OdLudzi, dt: number, kam: THREE.PerspectiveCamera, px: number, sl: number, i: number, widac: boolean, nisko: boolean, mala: boolean): void {
      const siedzi = q.stan === "siedzi", c = q.c, wstal = siedzi && !!q.poza && od.t < q.do, x = c.p[0], z = c.p[1] - (wstal ? 0.62 : siedzi && !mala ? 0.06 : 0); this.kula.center.set(x, 0.9, z); this.kula.radius = 1.3; const d = kam.position.distanceTo(this.kula.center), w = widac && this.frustum.intersectsSphere(this.kula) && (!siedzi || mala || (nisko && d < 45)); if (!mala) p.g.visible = w; if (!w || !p.g.visible) return; this.widziane.add(q.id); if (!mala) { const akt = (p.g.userData.lodAkt as 0 | 1 | 2) ?? 0, k = px / Math.max(0.5, d), n = k >= 160 * sl * (akt === 0 ? 0.87 : 1.15) ? 0 : k >= 55 * sl * (akt <= 1 ? 0.87 : 1.15) ? 1 : 2; if (n !== akt) ustawLodSceny(p.g, n as 0 | 1 | 2); }
      if (mala) { const y0 = p.g.userData.wysLawki as number | undefined ?? (p.g.userData.wysLawki = p.g.position.y); p.g.userData.podloze3d = y0 / (p.g.scale.y || 1); p.g.position.set(x, y0, z); } else p.g.position.set(x, 0, z); p.g.rotation.y = Math.atan2(c.h[0], c.h[1]); const co = d > 45 ? 3 : d > 22 ? 2 : 1; if (co > 1 && (this.nr + i) % co) return; const v = Math.hypot(c.v[0], c.v[1]), nc = ciecie(p, v, q.nrC), kl0 = siedzi && !wstal ? "siedzi" : q.poza, emo = od.przerwy?.emo.scena ? od.przerwy.emo : null, emoZ = emo?.zlecenie(q.id) ?? L.zlecenie(q), emoD = emoZ ? null : emo?.wDrodze(q.id) ?? null, lawka = siedzi && !wstal, gest = maGest(q.gest) ? q.gest : maGest(kl0) ? kl0 : null, wolny = !siedzi && (!q.gest || !!gest) && !q.dl && !q.us && (!kl0 || /^reke/.test(kl0) || kl0 === gest), czeka = lawka || (wolny && v < 0.3), kl = wolny && (v < 0.3 || kl0 === gest) ? undefined : kl0; if (emoZ && !lawka) ruchZPoz(p, emoZ, od.f ?? 1, dt * co, PILKA_L); else obokZPoz(p, czeka && !emoD ? stoiObok(p, q.id, q.rola === "trener" ? "trener" : q.sztab ? "sztab" : "rezerwowy", q.sd, undefined, lawka ? this.naLawce(L, q) : undefined) : null, v, dt * co, undefined, wolny && !kl, emoD, od.f ?? 1); const gestZ = gestZPoz(p, (wolny || lawka) && !emoZ ? gest : null, dt * co); zyjTwarz(p, { id: q.id, rola: q.rola, sd: q.sd, zmecz: 0 }, od.t); if (kl) { if (!gestStudia(p, kl, 0.3)) { p.poza = kl as Postac["poza"]; p.pozaT = 0.3; } } if (p.rig) p.rig.gornaPoza = q.gest && !kl && !gestZ ? klipNaGore(p.rig, q.gest) : undefined;
      dlonie(p, q.dl, dt * co); uscisk(p, q.us?.d); if (p.rig && (q.us || p.g.userData.patrzyNaDlon)) { p.g.userData.patrzyNaDlon = !!q.us; p.rig.patrz = q.us ? (this.wzrok.get(q.id) ?? this.wzrok.set(q.id, new THREE.Vector3()).get(q.id)!).set(...q.us.patrzy) : undefined; } animuj(p, v, dt * co); if (nc) poCieciu(p); policzPoze(p, kam, q.id); this.stat.liczone++;
  }
  private lawki = new Map<string, Lawka>();
  /** Kto siedzi obok niego i gdzie stoi jego trener (siedzą twarzą do boiska: lewa strona to mniejsze x). */
  private naLawce(L: Ludzie, q: Czlowiek): Lawka { let w = this.lawki.get(q.id); if (!w) this.lawki.set(q.id, (w = { l: 0, p: 0, trener: null })); w.l = w.p = 0; for (const o of L.osoby.values()) if (o !== q && o.sd === q.sd && o.stan === "siedzi") { const d = o.c.p[0] - q.c.p[0]; if (d < 0 && d > -0.9) w.l = -d; else if (d > 0 && d < 0.9) w.p = d; } const T = L.trener(q.sd)?.c.p; w.trener = T ? [T[0], T[1]] : null; return w; }
  /** Kroki do kolejki dobudowy: ławki i trenerzy powstają przed meczem, a nie w trakcie akcji (każda osoba to kilkadziesiąt ms). */
  kroki(od: OdLudzi, kolor?: (id: string) => string | undefined): (() => unknown)[] { if (od.o?.mala) return this.zalozObsade(od, kolor); try { od.ludzie?.przygotuj(); } catch { /* spis powstanie w pierwszym kroku */ } return [...(od.ludzie?.osoby.values() ?? [])].filter((q) => !(this.lekka && q.stan === "siedzi" && q.fotel > 5)).map((q) => zKrokami(() => { if (!this.p.has(q.id)) { this.p.set(q.id, this.stworz(q)); this.stat.jest++; } }, () => this.wKrokach(q))); }
  /** Ujęcia wstępu i wyjście drużyn, zanim ruszy gra: służby, media i obsługa hali stoją już na swoich miejscach. */
  przedGra(dt: number, kam: THREE.PerspectiveCamera): void { const O = this.obsada ?? otoczenie(); if (!O) return; O.obiekt.visible = true; kam.updateMatrixWorld(); O.klatka(dt, kam.position, kam); }
  private piecze = false; private obsada: OsobyPieczone | null = null; private trenerzy = new TrenerzyHali();
  /** Hala i plaża: ławki, trenerzy, stolik sędziowski, porządkowi, fotoreporterzy — upieczone postacie w miejscach obiektu. */
  private hala(od: OdLudzi, dt: number, widac: boolean, kam: THREE.PerspectiveCamera, wysObrazu: number, kolor?: (id: string) => string | undefined, postac?: (id: string) => Postac | undefined) { if (postac) { this.bidony(od, postac); this.narzutki(od, postac, dt); }; if (postac) this.wymiana(od, postac); if (od.obslugaPola && od.o?.mala && (od.obslugaPola.trwa || od.t > 30)) (this.obslugaPola ??= new Nawierzchnia3d(this.scena, String(od.o.ziarno ?? "hala"), od.o.mala.dysc === "plaza", this.lekka)).klatka(od.obslugaPola, dt, kam, wysObrazu / (2 * Math.tan((kam.fov * Math.PI) / 360)));
    if (od.ludzie && this.lawkaMala(od.ludzie)) { if (widac) this.lawkiMale(od.ludzie, od, dt, kam, wysObrazu); } else if (widac) this.trenerzy.klatka(this.scena, od, dt, kam, wysObrazu); if (!this.obsada) poLudziach.unshift(...this.zalozObsade(od, kolor));
    const O = this.obsada!; if (O.zostalo() && !tloTrwa() && this.nr++ % 20 === 0) { if (odRazu()) O.piecz(1); else if (!this.piecze) { this.piecze = true; void poKolei(() => O.pieczKroki()).finally(() => { this.piecze = false; }); } } O.obiekt.visible = widac; if (widac) O.klatka(dt, kam.position, kam);
  }
  private obslugaPola: Nawierzchnia3d | null = null;
  private grupaFP: THREE.Object3D | null = null; private ileFP = -1; private szukanoFP = 0;
  /** Ławki hali i plaży buduje scena gry (futsalPlaza/lawkaFP). Tu silnik dowiaduje się, kto gdzie siedzi, i od tej chwili każda z tych osób żyje jak na dużym boisku. */
  private lawkaMala(L: Ludzie): boolean {
    if (!this.grupaFP) { if (this.szukanoFP++ % 30 || this.szukanoFP > 3000) return false; this.grupaFP = this.scena.getObjectByName("rezerwowi-fp") ?? null; if (!this.grupaFP) return false; } const G = this.grupaFP; if (G.children.length === this.ileFP) return L.zywi; this.ileFP = G.children.length; G.updateWorldMatrix(true, false); const spis: NaLawce[] = [], ile: Record<string, number> = {};
    for (const x of G.children) { const p = x.userData.postac as Postac | undefined, sd = x.userData.sd as 0 | 1 | undefined; if (!p?.rig || sd === undefined) continue; const sztab = x.name.startsWith("sztab-fp"), trener = x.name === "sztab-fp-trener", id = trener ? `trener|${sd}` : sztab ? `sztab|${sd}|${(ile[`s${sd}`] = (ile[`s${sd}`] ?? 0) + 1)}` : (x.userData.idOsoby as string); this.p.set(id, p); spis.push({ id, sd, rola: trener ? "trener" : "rezerwowy", ...(sztab && !trener ? { sztab: true } : {}), x: x.position.x, z: x.position.z, siedzi: !x.userData.stoi }); }
    const R = (G.userData.rozgrzewka ?? []) as { sd?: 0 | 1; x0: number; x1: number; z: number }[], grz = ([0, 1] as const).map((sd) => { const q = R.find((r) => r.sd === sd); return q ? ([q.x0, q.x1, q.z] as const) : null; }); if (spis.length) { G.userData.naZywo = true; L.zglos(spis, grz); } return L.zywi;
  }
  private lawkiMale(L: Ludzie, od: OdLudzi, dt: number, kam: THREE.PerspectiveCamera, wysObrazu: number): void {
    this.nr++; this.stat.liczone = 0; this.L = L; this.widziane.clear(); kam.updateMatrixWorld(); this.frustum.setFromProjectionMatrix(this.M.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse)); const px = (1.8 * wysObrazu) / (2 * Math.tan((kam.fov * Math.PI) / 360)); let i = 0; for (const q of L.osoby.values()) { i++; const p = this.p.get(q.id); if (!p || this.wPowtorce.has(q.id)) continue; if (q.rola === "rezerwowy" && !q.sztab) this.ubiorLawki(q, p, od); this.osoba(q, p, L, od, dt, kam, px, 1, i, true, true, true); }
  }
  /** id osób z ławki, które właśnie grają w powtórce (zeszły już po tej akcji) */ private readonly wPowtorce = new Set<string>();
  private znacznikDruzyny(sd: 0 | 1 | undefined): Wierzch | undefined { return sd === undefined ? undefined : (this.grupaFP?.userData.znaczniki as [Wierzch?, Wierzch?] | undefined)?.[sd]; }
  /** Rezerwowy hali i plaży: znacznik ma na sobie, chyba że trzyma go w ręce (zmiana w locie); spodenki układają się do siadu i z powrotem. */
  private ubiorLawki(q: Czlowiek, p: Postac, od: OdLudzi): void { const w = this.znacznikDruzyny(q.sd), u = p.g.userData as { siedziFP?: boolean }, s = q.stan === "siedzi" && !(q.poza && od.t < q.do); if (w) znacznikFP3d(p, od.przerwy?.narzutki.has(q.id) ? null : w, this.lekka); if (u.siedziFP !== s) { u.siedziFP = s; if (s) siadaFP(p, nrOsoby(q.id), this.lekka); else wstajeFP(p); } }
  /** Postać, która siedzi na ławce tej hali albo plaży (`br` — w stroju bramkarza). */
  zmiennik(id: string): { p: Postac; br: boolean } | undefined { const G = (this.grupaFP ??= this.scena.getObjectByName("rezerwowi-fp") ?? null), p = this.p.get(id) ?? (G?.children.find((x) => x.userData.idOsoby === id)?.userData.postac as Postac | undefined); return p?.rig && G && (p.g.parent === G || !p.g.parent) ? { p, br: !!p.g.userData.bramkarzFP } : undefined; }
  /** Wchodzi z ławki na boisko: od tej chwili prowadzi go scena gry. */
  zLawki(id: string): void { const q = this.zmiennik(id), G = this.grupaFP; if (!q || !G) return; this.p.delete(id); this.scena.add(q.p.g); this.ileFP = G.children.length; this.graFP(q.p); }
  private graFP(p: Postac): void { znacznikFP3d(p, null, this.lekka); wstajeFP(p); const u = p.g.userData; u.siedziFP = false; delete u.wysLawki; delete u.podloze3d; delete u.progBliski; p.g.visible = true; }
  /** Zszedł z boiska i siada na ławce (silnik: Ludzie.dosiada). Zwraca, czy ławka go przejęła. */
  siada(od: OdLudzi, id: string, p: Postac): boolean { const q = od.ludzie?.osoby.get(id), G = this.grupaFP; if (!q || !G || q.rola !== "rezerwowy") return false; const u = p.g.userData; u.postac = p; u.sd = q.sd; u.idOsoby = id; u.wysLawki = 0; u.bramkarzFP = false; this.p.set(id, p); G.add(p.g); this.ileFP = G.children.length; p.g.visible = true; return true; }
  /** Powtórka: kto grał w tamtej chwili, a teraz siedzi na ławce, wraca na boisko na czas powtórki. Poza powtórką (`gra` = null) siada z powrotem. */
  zPowtorki(postacie: ReadonlyMap<string, Postac>, gra: ((id: string) => boolean) | null): Iterable<[string, Postac]> {
    if (!gra) { this.wPowtorce.clear(); return postacie; } const wynik: [string, Postac][] = []; for (const [id, p] of this.p) { if (!p || !this.grupaFP || p.g.parent !== this.grupaFP || !p.g.userData.idOsoby) continue; if (gra(id)) { if (!this.wPowtorce.has(id)) { this.wPowtorce.add(id); this.graFP(p); p.g.userData.wysLawki = 0; } wynik.push([id, p]); } else this.wPowtorce.delete(id); }
    return wynik.length ? [...postacie, ...wynik] : postacie;
  }
  /** Zawodnik pierwszego składu: znacznik gotowy, zanim kiedykolwiek siądzie na ławce (krok budowania pod ekranem składów). */
  przymierz(p: Postac, sd: 0 | 1): void { const w = ((this.grupaFP ??= this.scena.getObjectByName("rezerwowi-fp") ?? null), this.znacznikDruzyny(sd)); if (w) { znacznikFP3d(p, w, this.lekka); znacznikFP3d(p, null, this.lekka); } }
  /** Plaża: rezerwowi wychodzą w kolumnie z drużyną — ta sama postać, bez znacznika i na nogach; potem (`poPrzedmeczu`) wraca na swoje miejsce na ławce. */
  private wyszli: Postac[] = [];
  naWyjscie(id: string): Postac | undefined { const q = this.zmiennik(id); if (!q) return undefined; this.graFP(q.p); ustawPozeZdjecia(q.p, "stoi" as PozaZdjecia, 0); this.wyszli.push(q.p); return q.p; }
  poPrzedmeczu(): void { const G = this.grupaFP; if (G) for (const p of this.wyszli) { G.add(p.g); p.g.visible = true; p.g.userData.siedziFP = undefined; p.g.userData.wysLawki = 0; } this.wyszli = []; }
  /** Spis ludzi wokół boiska hali albo plaży i kroki, w których powstają. */
  private zalozObsade(od: OdLudzi, kolor?: (id: string) => string | undefined): (() => unknown)[] {
    if (this.obsada) return []; const kos = ([0, 1] as const).map((sd) => { const z = od.g?.zaw.find((q) => q.sd === sd && !q.br); return [(z && kolor?.(z.id)) || (sd ? "#c8102e" : "#1d8a4a"), "#1b2130"] as [string, string]; }) as [[string, string], [string, string]];
    const O = (this.obsada = obsadaHali({ dysc: od.o!.mala!.dysc, dl: 2 * HX, szer: 2 * HZ, kos, klucz: String(od.o?.ziarno ?? "hala"), lekka: this.lekka, lawki: !this.scena.getObjectByName("rezerwowi-fp"), media: !this.scena.getObjectByName("obsługaHali") })); this.scena.add(O.obiekt);
    return Array.from({ length: O.zostalo() }, () => zKrokami(() => O.piecz(1), () => O.pieczKroki().then(() => undefined)));
  }
  /** Podający piłki i ich piłki (także ta w locie i ta, która wypadła). */
  private podajacyZywi: PodajacyZBliska | null = null;
  private drobne(L: Ludzie, t: number, dt: number, widac: boolean, kam: THREE.PerspectiveCamera, px: number, wys: number) {
    const O = otoczenie(); if (!L.podajacy.length || !O?.podajacy.length) return; if (!this.dzieci.length) { if (O.ilePodajacych < 4) L.podajacy.splice(Math.max(2, O.ilePodajacych * 2)); /* mała liga: jeden–dwóch działaczy */ this.dzieci = L.podajacy.map((_, i) => { const f = new Figura(O.podajacy[i % O.podajacy.length].trzyma, i * 2.3); this.scena.add(f.g); return f; }); }
    if (!this.pilki) { const w = this.wzorPilki(); if (!w) return; const g = new THREE.SphereGeometry(PILKA.r, 20, 14); this.pilki = new THREE.InstancedMesh(g, Array.isArray(w.material) ? w.material[0] : w.material, 2 * L.podajacy.length + 2); this.pilki.frustumCulled = false; this.pilki.castShadow = false; this.scena.add(this.pilki); }
    this.pilki.visible = widac; for (const f of this.dzieci) f.g.visible = widac; if (!widac) { L.podajacy.forEach((_, i) => this.podajacyZywi?.schowaj(i)); return; } const P = this.pilki; let n = 0; const daj = (x: number, y: number, z: number, s = 1, q: THREE.Quaternion = OBROTY[n % OBROTY.length]) => { this.J.setScalar(s); P.setMatrixAt(n++, this.M.compose(this.V.set(x, y, z), q, this.J)); };
    const Z = (this.podajacyZywi ??= new PodajacyZBliska(this.scena)); let naj = -1, najPx = 0.16 * wys; L.podajacy.forEach((q, i) => {
      const f = this.dzieci[i], P3 = O.podajacy[i % O.podajacy.length]; if (!f) return; this.kula.center.set(q.x, 0.9, q.z); this.kula.radius = 1.3; const wKadrze = this.frustum.intersectsSphere(this.kula), ma = t >= q.od || (q.rzut !== undefined && t < q.rzut), rzuca = !ma && q.rzut !== undefined && t < q.rzut + 0.45; f.g.visible = wKadrze; if (!wKadrze) { Z.schowaj(i); if (q.od > 1e8 && t > (q.rzut ?? 0) + 8) q.od = t; if (!q.zapas && t > q.od + 15) q.zapas = i % 2 ? 1 : -1; /* nową zapasową ktoś mu przynosi, gdy nikt nie patrzy */ return; }
      const zap = (): void => { if (q.zapas && !(q.rzut !== undefined && t >= q.od)) { const [zx, zz] = zapasowa(q, Z.katStoi(i) ?? q.kat); daj(zx, PILKA.r, zz); } else if (q.zapas && q.rzut !== undefined && t >= q.od) q.zapas = 0; /* podniósł */ };
      if (Z.ma(i)) { f.g.visible = false; const m = Z.klatka(i, q, t, dt, kam, px); zap(); if (m) daj(m.x, m.y, m.z); return; }
      f.ubierz(ma ? P3.trzyma : rzuca ? P3.rzuca : P3.stoi); f.klatka(q.x, 0, q.z, q.kat, t, kam.position, px); zap(); if (ma) daj(q.x + Math.sin(q.kat) * P3.pilka[1], P3.pilka[0], q.z + Math.cos(q.kat) * P3.pilka[1]); if (f.px > najPx) { najPx = f.px; naj = i; } });
    if (naj >= 0 && !this.lekka && !tloTrwa()) Z.popros(naj, O.podajacy[naj % O.podajacy.length].zywa, (fn) => { void poKolei(fn); });
    if (L.lot && t >= L.lot.od) { const { a, b, od } = L.lot, m = pilkaPodana(L.lot, t); daj(m[0], m[1], m[2], 1, OBROT_LOTU.setFromAxisAngle(this.V.set(a[2] - b[2], 0, b[0] - a[0]).normalize(), (t - od) * 7)); } /* lekka rotacja wsteczna */ if (L.zgubiona) daj(...L.zgubiona.p);
    while (n < P.count) P.setMatrixAt(n++, this.M.compose(ZIEMIA, this.Q, this.J)); P.instanceMatrix.needsUpdate = true;
  }
  private szm: Szmatki | null = null; /** narzutki w dłoniach zmienników i schodzących (hala) */ private narzutki(od: OdLudzi, postac: (id: string) => Postac | undefined, dt: number) { const N = od.przerwy?.narzutki; if (!N || (!N.size && !this.szm)) return; (this.szm ??= new Szmatki(this.scena)).klatka([...N].map(([id, kolor]) => ({ id, kolor: this.znacznikDruzyny((this.L ?? od.ludzie)?.osoby.get(id)?.sd ?? od.g?.zaw.find((q) => q.id === id)?.sd)?.kolor ?? kolor, reka: "l" as const })), (id) => postac(id) ?? this.p.get(id) ?? undefined, dt); }
  private bid: Bidony3d | null = null;
  /** Bidony w dłoniach (przerwa na picie, minuta, bramkarz, piasek w oczach) i stojące za bramkami. */
  private bidony(od: OdLudzi, postac: (id: string) => Postac | undefined) { const B = od.bidony, j = B?.jak ?? null, L: [string, Trzyma][] = []; for (const id of od.przerwy?.bidony ?? []) L.push([id, j && j[0] === id ? j[1] : od.gestCo?.(id) === "pije" ? "pije" : od.gestCo?.(id) === "polewaGlowe" ? "glowa" : "trzyma"]); (this.bid ??= new Bidony3d(this.scena)).klatka(L, postac, B?.zabrany ?? [false, false]); }
  /** Wymiana koszulek po końcowym gwizdku (koszulki3d.ts). */ private zamiana: WymianaKoszulek | null = null; /** temperatura dnia meczu [°C]: od niej zależy, co kto ma pod koszulką */ temp?: number; /** shadery nowych siatek z wyprzedzeniem (ustawia scena: ma kartę) */ skompiluj?: (o: THREE.Object3D) => Promise<unknown>;
  private wymiana(od: OdLudzi, postac: (id: string) => Postac | undefined) {
    const P = od.przerwy; if (!P) return; if (P.bezKoszulki || this.zamiana) (this.zamiana ??= new WymianaKoszulek({ poziom: this.m.poziom, temp: this.temp, lekka: this.lekka }, (o) => this.skompiluj?.(o))).jedna(P.bezKoszulki, od.t, postac, (id) => P.dlonie(id)); if (P.bezKoszulki && od.t >= P.bezKoszulki.naloz) P.bezKoszulki = null; if (!P.koszulki.length && (this.zamiana || od.t < 25)) return; const nowa = !this.zamiana, W = (this.zamiana ??= new WymianaKoszulek({ poziom: this.m.poziom, temp: this.temp, lekka: this.lekka }, (o) => this.skompiluj?.(o)));
    if (nowa && od.o?.wymiana?.()) { const z = od.g?.zaw.find((q) => !q.br && !q.poza); W.zapas(z && postac(z.id)); } if (P.koszulki.length) W.klatka(P.koszulki, od.t, postac, (id) => P.dlonie(id));
  }
  private readonly powstaje = new Set<string>();
  /** Trener albo rezerwowy w krokach z oddechem dla ekranu. */
  private async wKrokach(q: Czlowiek): Promise<void> {
    if (this.p.has(q.id) || this.powstaje.has(q.id)) return; this.powstaje.add(q.id);
    try { const wz = this.zLawki(q), zw = wz && (await naKroki(wz)); if (zw) { this.p.set(q.id, this.gotowa(q, zw)); this.stat.jest++; return; } const { o, ub, kl } = this.opis(q), p = await stworzPostacKroki(o); if (ub) try { await ubierzOsobeKroki(p, ub, this.s, kl); for (const f of [dodajAkcesoriaSztabu, dodajCzapkeISzalik]) { if (pora()) await oddechKroku("akcesoria"); f(p, ub); } } catch { /* bez dodatków */ } this.p.set(q.id, this.gotowa(q, p)); this.stat.jest++; }
    catch (e) { console.warn("[mecz3d] postać przy boisku", q.id, e); this.p.set(q.id, null); } finally { this.powstaje.delete(q.id); }
  }
  private stworz(q: Czlowiek): Postac | null {
    try { const zw = this.zLawki(q)?.(); if (zw) return this.gotowa(q, zw); const { o, ub, kl } = this.opis(q), p = stworzPostac(o); if (ub) try { ubierzOsobe(p, ub, this.s, kl); dodajAkcesoriaSztabu(p, ub); dodajCzapkeISzalik(p, ub); } catch { /* bez dodatków */ } return this.gotowa(q, p); } catch (e) { console.warn("[mecz3d] postać przy boisku", q.id, e); return null; }
  }
  /** Rezerwowy z bliska w tym samym, co z kamery TV (JL1): dotąd na ławce siedział w stroju i bluzie, a po zbliżeniu ten sam człowiek był w dresie klubu, obok kolegów w bluzach. */
  private zLawki(q: Czlowiek): (() => Postac | undefined) | undefined { return q.rola === "trener" ? undefined : otoczenie()?.przepis(q.id); }
  private opis(q: Czlowiek) {
    const s = this.s, kId = this.m[q.sd ? "gosc" : "dom"].klubId, kl = s.kluby[kId]; type O = Parameters<typeof stworzPostac>[0];
    if (q.rola !== "trener") { const z = s.zawodnicy[q.id]; return { kl, ub: null, o: { ...wyglad3D(z, { poziom: this.m.poziom }), ...(kl ? dresZawodnikaKlubu(s, kl, q.id) : { koszulka: "#1d2536", spodenki: "#1d2536", getry: "#1d2536" }), nr: 0, osoba: q.id, seed: [...q.id].reduce((a, c) => a + c.charCodeAt(0) * 7, 0), model: true, lekka: this.lekka } as O }; }
    const id = kId === s.mojKlub ? "trener-moj" : `trener-${kId}`; let ub: ReturnType<typeof ubiorSztabuKlubu> | null = null; try { ub = kl ? ubiorSztabuKlubu(s, kl, "trener", id, { data: this.data }) : null; } catch { /* bez ubioru klubu */ }
    return { kl, ub, o: { dna: dnaTreneraKlubu(s, kId), budowa: kId !== s.mojKlub && kl ? budowaTreneraKlubu(kl) : undefined, rola: "trener", osoba: id, koszulka: "#1d2536", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: q.sd ? 44 : 21, model: true, cywil: true, lekka: this.lekka, ...(ub ? opcjePostaciSztabu(ub, odziezKlubu(s, kl)) : {}) } as O };
  }
  private gotowa(q: Czlowiek, p: Postac): Postac { if (q.rola === "trener" && p.rig) p.rig.maniera = true; p.g.traverse((x) => { x.castShadow = q.rola === "trener"; }); p.g.userData.lodAkt ??= 0; p.g.visible = false; wypalKsztaltLod(p.g); wypalKsztaltBlisko(p.g); /* kształt osoby wpisany w siatkę jak u zawodników: bez 81 kształtów na karcie */ this.scena.add(p.g); return p; }
}
