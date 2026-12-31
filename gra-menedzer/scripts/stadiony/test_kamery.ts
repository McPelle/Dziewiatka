// Kamera zwiedzania (src/ui/three/zwiedzanie): ujęcia z trybun, przybliżanie i spacer nie kończą się za ścianą — ligi 1–4.
// npx tsx scripts/stadiony/test_kamery.ts [--gadaj]
import * as THREE from "three";
import type { Klub } from "../../src/engine/types";
import type { Stadion3D } from "../../src/ui/three/stadion3d";
import { SCIEZKI } from "../../src/data/sciezki";
import { pojemnoscKlubu } from "../../src/data/pojemnosci";
import { ksztaltStadionu } from "../../src/data/ksztaltyStadionow";
import { ksztaltOgolny, ksztaltRealny, ksztaltZDachami } from "../../src/ui/three/ksztaltTrybun";
import { DL, SZ, dopasujDoPojemnosci, zbudujTrybuny } from "../../src/ui/three/trybuny3d";
import { KameraZwiedzania, wolneUjecie } from "../../src/ui/three/zwiedzanie/kamera";
import { zbudujSiatkeKolizji } from "../../src/ui/three/zwiedzanie/kolizje";
import { startSpaceru, ujeciaStadionu } from "../../src/ui/three/zwiedzanie/ujecia";

(globalThis as any).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) };
(globalThis as any).window ??= { addEventListener: () => {}, removeEventListener: () => {} };
const GADAJ = process.argv.includes("--gadaj"); let bledy = 0, poprawione = 0, wsz = 0; const zle = (o: string) => { bledy++; if (bledy < 40) console.log("BŁĄD", o); };
const el = { addEventListener: () => {}, removeEventListener: () => {}, style: {}, clientHeight: 300, getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }), matches: () => false } as unknown as HTMLElement;
const kluby = new Map<string, number>(); for (const s of SCIEZKI) s.ligi.slice(0, 4).forEach((l, i) => l.kluby.forEach((k) => { if (!kluby.has(k.nazwa)) kluby.set(k.nazwa, i + 1); }));
const gran = { x: DL / 2 + 75, z: SZ / 2 + 75 };

(async () => {
  for (const [nazwa, poziom] of kluby) {
    const poj = pojemnoscKlubu(nazwa, poziom) ?? 1000; if (poj < 150) continue;
    const klub = { nazwa, miasto: "", poziom, pojemnosc: poj, obiekty: {} } as unknown as Klub;
    const ks = ksztaltZDachami(dopasujDoPojemnosci(ksztaltRealny(klub) ?? ksztaltStadionu(nazwa) ?? ksztaltOgolny(klub, "#ff0000", "#ffffff"), poj), klub);
    const t = zbudujTrybuny(ks, poj, new THREE.MeshStandardMaterial(), { lekka: false, snieg: false, kol1: "#ff0000", kol2: "#ffffff", y0: 1.2 }, 3);
    const K = await zbudujSiatkeKolizji(t.grupa, gran, () => false); if (!K) { zle(nazwa + ": brak siatki"); continue; }
    const wolna = (poz: THREE.Vector3, cel: THREE.Vector3, d: number) => { const k = cel.clone().sub(poz), L = k.length(); return K.promien(poz, k.divideScalar(L), Math.min(d, L * 0.6)) === Infinity; };
    const obrysy = t.miejsca.filter((z) => z.klucz !== "L").map((z) => { const b = new THREE.Box3(), p = new THREE.Vector3(); for (const m of [z.dolne, z.gorne]) for (let i = 0; i + 2 < m.length; i += 3) b.expandByPoint(p.set(m[i], m[i + 1], m[i + 2])); const c = b.getCenter(new THREE.Vector3()); return { klucz: z.klucz, min: b.min, max: b.max, srX: c.x, srZ: c.z }; }).filter((o) => Number.isFinite(o.min.x)); // jak stadion3d
    if (obrysy.some((q) => q.klucz === "S")) { // miejsce w narożniku trybuny głównej: zostaje na trybunie, nie na dachu
      const S0 = obrysy.find((q) => q.klucz === "S")!, u = { poz: new THREE.Vector3(S0.max.x * 0.9, THREE.MathUtils.lerp(S0.min.y, S0.max.y, 0.4), THREE.MathUtils.lerp(S0.min.z, S0.max.z, 0.45)), cel: new THREE.Vector3(-30, 7, -30) }, w = wolneUjecie(K, u);
      if (w.poz.y > S0.max.y + 6) zle(`${nazwa}: miejsce na trybunie trafiło na dach (${w.poz.y.toFixed(1)} m przy trybunie do ${S0.max.y.toFixed(1)} m)`);
    }
    for (const u of ujeciaStadionu({ grupa: t.grupa, obrysy } as unknown as Stadion3D, 70 + Math.sqrt(poj) * 0.9)) {
      if (u.klucz === "ptak" || u.klucz === "tablica") continue; wsz++;
      const w = wolneUjecie(K, u); if (w !== u) { poprawione++; if (GADAJ) console.log(nazwa, u.klucz, u.poz.toArray().map((x) => +x.toFixed(1)).join(","), "→", w.poz.toArray().map((x) => +x.toFixed(1)).join(",")); }
      if (!wolna(w.poz, w.cel, 5)) zle(`${nazwa} (${poziom}, ${poj}): „${u.nazwa}” zasłonięte z ${w.poz.toArray().map((x) => x.toFixed(1)).join(", ")}`);
    }
    // przelot z zewnątrz na trybunę główną i spacer: 16 kierunków po 40 m, kamera nigdy tuż przy ścianie, w którą patrzy
    const cam = new THREE.PerspectiveCamera(40, 1.5, 0.5, 1000), R = 150, kam = new KameraZwiedzania(cam, el, { granice: { ...gran, yMax: 40 }, dystMin: 1.2, dystMax: 300, startSpaceru: startSpaceru(), start: { cel: new THREE.Vector3(0, 2, 0), poz: new THREE.Vector3(R, 60, R * 0.7) } });
    kam.kolizje = K;
    // przybliżanie kółkiem w trybunę: kamera zostaje po tej samej stronie przegrody co cel
    for (let i = 0; i < 30; i++) kam.aktualizuj(1 / 30);
    for (let q = 0; q < 14; q++) { kam.przybliz(0.72); for (let i = 0; i < 8; i++) kam.aktualizuj(1 / 30); }
    { const c = (kam as unknown as { cur: { cel: THREE.Vector3; d: number } }).cur, od = cam.position.distanceTo(c.cel); if (GADAJ && od > 4) console.log(`${nazwa}: przybliżanie stanęło ${od.toFixed(0)} m od celu`); if (!wolna(cam.position, c.cel, 4)) zle(`${nazwa}: po przybliżeniu ściana przed kamerą (${cam.position.toArray().map((x) => x.toFixed(1)).join(", ")})`); }
    if (cam.position.y < 0) zle(`${nazwa}: kamera pod murawą`);
    kam.spacer(true);
    for (let a = 0; a < 16; a++) {
      const s = kam as unknown as { stopy: THREE.Vector3; yaw: number; gYaw: number }; s.stopy.copy(startSpaceru().stopy); s.yaw = s.gYaw = (a / 16) * Math.PI * 2; kam.ruchSpaceru(1, 0);
      for (let i = 0; i < 360; i++) kam.aktualizuj(1 / 30);
      const kier = new THREE.Vector3(Math.cos(s.yaw), 0, Math.sin(s.yaw)), d = K.promien(cam.position, kier, 3); if (d < 0.16) zle(`${nazwa}: spacer kończy się w ścianie (kierunek ${a}, ${d.toFixed(2)} m, ${cam.position.toArray().map((x) => x.toFixed(1)).join(", ")})`);
      if (K.podloga(cam.position.x, cam.position.z, cam.position.y) > cam.position.y - 0.9) zle(`${nazwa}: oczy za nisko nad stopniem (kierunek ${a})`);
    }
    kam.zwolnij();
  }
  console.log(`ujęć ${wsz}, przestawionych ${poprawione}, błędów ${bledy}`); process.exit(bledy ? 1 : 0);
})();
