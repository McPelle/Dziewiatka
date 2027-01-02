// GOŚCIE HONOROWI (2.4.0, MAS1/X59): prezes, dwoje działaczy i stali goście klubu siedzą w jednym rzędzie na środku trybuny głównej — osobne osoby w garniturach,
// na każdym meczu te same (ludzieSwiata: prezes, działacze; ludzieMeczu: goście). Wzór: miejsca lóż są na zewnątrz, na trybunie (oferta lóż Legii 2025/26:
// biznes.legia.com — 12 miejsc na trybunie przy loży), więc bez szklanej ścianki ze starej wersji. Liczba osób i rząd: MODEL.
import * as THREE from "three";
import { postacMeczu, postacSwiata } from "../../../engine/budowaGra";
import type { StanGry } from "../../../engine/types";
import type { WarunkiOsoby } from "../../ubiorOsob";
import { postacOsoby } from "../osoby3d";
import { sciagacz, suknia, wsunSpodnie } from "../suknia3d";
import { wypalKsztaltGoscia } from "../lodKsztalt";
import { STROJE_VIP } from "../../ubiorOsob";
import { budowaOsoby } from "../../../engine/budowa";
import { dnaTla } from "../../../engine/dna";
import { plecTla, wiekTla } from "../../../engine/generatorStarzenia";
import { posadzOsobe, SIAD_KRZESLO } from "../posadzOsobe";
import { barwyKlubu } from "../../../data/barwy";
import { program3d, ruchVip } from "./gestyVip";
import { lzejszeWlosy, rekwizyt, rysyWidza } from "../kibiceZBliska";
import { NORMALNE_SIATKI, wpiszNormalne } from "../twarzMeczu/ksztaltTwarzy4k";
import { wzrokPostaci } from "../zyweOczy";
import { wDlonZacisnieta } from "../srodkiPirotechniczne3d";
import { animuj, type Postac } from "../zawodnik3d";
import { reakcjaRoli } from "../../../engine/generatorKibicow/reakcje";
import { REAKCJE_TERAZ } from "../zasoby/kibic3d";
import { uniformyTlumu } from "../stadion3d";
import { drugiRzad, rzadVip, type Miejsce } from "./rzadVip";
import { lekkiUsmiech, lodPostaci } from "../otoczenieNowejSceny/ludzie";

export interface LozaVip { g: THREE.Group; kroki: (() => void)[]; klatka: (dt: number, kam: THREE.Vector3, kamera: THREE.Camera, pilka?: THREE.Vector3) => void }

export function lozaVip(o: { s: StanGry; klubId: string; stadion: THREE.Object3D; wOs: WarunkiOsoby; lekki: boolean }): LozaVip {
  const g = new THREE.Group(); g.name = "goscieHonorowi"; const osoby: { p: Postac; k: THREE.Group; y: number; t: number; /** uśmiech, smutek: teraz i ostatnio narysowane */ mina: [number, number, number, number]; ruch: ReturnType<typeof ruchVip> }[] = []; let nr = 0; let czasT = 0; const zajete = new Set<number>(); let miejsca: Miejsce[] = [], tlum: THREE.InstancedMesh | null = null, nrMaks = 0;
  const znajdz = () => { const M = new THREE.Matrix4(), v = new THREE.Vector3(), siatki: THREE.InstancedMesh[] = [], zero = new THREE.Matrix4().makeScale(0, 0, 0), l: Miejsce[] = []; o.stadion.traverse((q) => { const im = q as THREE.InstancedMesh; if (im.isInstancedMesh && /^kibice(3d)?:S/.test(im.name)) siatki.push(im); }); tlum = siatki.find((q) => q.name.startsWith("kibice:")) ?? null;
    for (const im of siatki) if (im.name.startsWith("kibice:")) for (let i = 0; i < im.instanceMatrix.count; i++) { im.getMatrixAt(i, M); v.setFromMatrixPosition(M); l.push({ x: v.x, y: v.y, z: v.z }); }
    miejsca = rzadVip(l); if (miejsca.length && !o.lekki) miejsca = miejsca.concat(drugiRzad(l, miejsca)); /* drugi rząd gości tuż za pierwszym */ if (!miejsca.length) return; // figury tłumu z tych krzesełek znikają: siedzą na nich goście
    /** rząd tuż przed gośćmi wolny (przejście), następny zajęty w połowie przez niższe osoby (MODEL): gości widać także wtedy, gdy trybuna stoi */ const x0 = Math.min(...miejsca.map((q) => q.x)) - 0.4, x1 = Math.max(...miejsca.map((q) => q.x)) + 0.4, yV = miejsca[0].y, nizsza = (v: THREE.Vector3) => { const h = ((Math.round(v.x * 20) * 7919 + Math.round(v.y * 20) * 104729) >>> 0) % 100; return h < 45 && v.y < miejsca[0].y - 0.58; /* całe liczby: bryła i sylwetka tej samej osoby dostają tę samą decyzję */ }, przed = (v: THREE.Vector3) => v.x > x0 && v.x < x1 && v.y < yV - 0.2 && v.y > yV - 0.95;
    for (const im of siatki) { let zm = false; for (let i = 0; i < im.instanceMatrix.count; i++) { im.getMatrixAt(i, M); v.setFromMatrixPosition(M); if (przed(v) && nizsza(v)) { const sk = new THREE.Vector3().setFromMatrixScale(M).y; if (sk > 0.93) { M.scale(new THREE.Vector3(0.93 / sk, 0.93 / sk, 0.93 / sk)); im.setMatrixAt(i, M); zm = true; } } else if (przed(v) || miejsca.some((q) => Math.abs(q.x - v.x) < 0.02 && Math.abs(q.y - v.y) < 0.02 && Math.abs(q.z - v.z) < 0.02)) { im.setMatrixAt(i, zero); zm = true; if (im === tlum) nrMaks = Math.max(nrMaks, i); } } if (zm) im.instanceMatrix.needsUpdate = true; } };
  /** prezes pośrodku, obok działacze, na skrajach goście */
  const posadz = (i: number) => { const n = Math.min(6, miejsca.length), m = miejsca[i]; if (!m) return; const kol = [...Array(n).keys()].sort((a, b) => Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2)), kto = i < n ? kol.indexOf(i) : i, tlo = { rola: "kibic" as const, kontekst: o.klubId, nr: 700 + i, osoba: `vip-${o.klubId}-${i}` };
    const sw = kto === 0 ? postacSwiata(o.s, o.klubId, "prezes", 0, tlo) : kto < 3 ? postacSwiata(o.s, o.klubId, "dzialacz", kto - 1, tlo) : null, os = sw?.trwala ? sw : postacMeczu(o.s, o.klubId, "gosc", i);
    /* EM1: każdy inaczej i z umiarem; prezes zawsze w garniturze z krawatem, panie — osoby tła tej samej trybuny */ const strN = kto === 0 ? 0 : 1 + ((i * 5 + o.klubId.length) % (STROJE_VIP.length - 1)), str = STROJE_VIP[zajete.has(strN) ? STROJE_VIP.findIndex((_, q) => q && !zajete.has(q)) : strN], nrS = STROJE_VIP.indexOf(str); zajete.add(nrS); let dna = os.dna, budowa = os.budowa, kto2 = os.osoba;
    if (str.kob) for (let q = 0; q < 400; q++) { const d = dnaTla("kibic", `vip:${o.klubId}:${i}`, q), w = wiekTla(d, "kibic"); if (plecTla(d, "kibic") === "K" && w > 27 && w < 62) { dna = d; kto2 = `vipK-${o.klubId}-${i}`; budowa = budowaOsoby({ id: kto2, dna: d }, "kibic", { wiek: w, plec: "k" }); if (budowa.bmi < 26) break; } }
    const p = postacOsoby(kto === 0 ? "prezes" : "vip", kto2, { ...o.wOs, strojVip: nrS }, { dna, budowa, seed: 820 + i, lekka: o.lekki }, false); if (str.dol) suknia(p, str.c1, str.dol === "suknia" ? {} : { dol: 0.5, rozciecie: true }); wsunSpodnie(p, str.dol === "suknia" ? 0.38 : str.dol ? 0.52 : null, 0.1); lzejszeWlosy(p, str.kob ? 22000 : 12000); if (str.kob) { rysyWidza(p, true, wiekTla(dna, "kibic"), i); p.g.traverse((x) => { const U = NORMALNE_SIATKI.get(x); if (U) wpiszNormalne(x as THREE.Mesh, U); const mt = (x as THREE.Mesh).material as THREE.Material | undefined; if (U && mt && !Array.isArray(mt)) { const pop = mt.onBeforeCompile; mt.onBeforeCompile = function (h, r) { pop.call(this, h, r); const b = h.uniforms.uBrwiT?.value as THREE.Vector4 | undefined; if (b) h.uniforms.uBrwiT = { value: new THREE.Vector4(Math.max(0.3, Math.min(0.55, b.x)), Math.min(0.3, b.y * 0.4) + 0.05, -0.2, b.w * 0.8) }; }; } /* brwi jak u kobiet na trybunie (ceraWidza): bez grymasu złości; sam program bez zmian */ }); } /* JL1: łagodne rysy kobiet jak na trybunie, światło policzone dla nich od nowa */ wypalKsztaltGoscia(p.g); if (str.gora === "sweter") sciagacz(p, str.c1); /* dalsze plany i ubranie z kształtem osoby na stałe, jak zawodnicy i stewardzi: bez osobnej tablicy kształtów na gościa */ const k = new THREE.Group(); p.poza = "siedzi"; p.pozaT = 999; p.g.traverse((q) => { q.castShadow = false; });
    /* co trzeci trzyma telefon albo program meczowy */ const rzecz = i % 3 === 1 ? (i % 2 ? rekwizyt("telefon") : program3d(barwyKlubu(o.s.kluby[o.klubId]?.nazwa ?? "")[0])) : null; if (rzecz) wDlonZacisnieta(p, 0, rzecz, 0.09); k.position.set(m.x, m.y - 0.5, m.z); k.rotation.y = Math.atan2(-m.x * 0.35, -m.z); k.add(p.g); g.add(k); osoby.push({ p, k, y: m.y + 0.02, t: 0, mina: [0, 0, 0, 0], ruch: ruchVip(p, i, rzecz, str.dol === "suknia" ? 0.17 : 0) }); };
  return { g, kroki: [znajdz, ...Array.from({ length: 12 }, (_, i) => () => posadz(i))],
    klatka(dt, kam, kamera, pilka) { nr++; czasT += dt; const R = REAKCJE_TERAZ[0], tR = R ? uniformyTlumu().uCzas.value - R.od : 0; const lim = tlum?.userData.limKib as ((c: THREE.Camera) => number) | undefined; g.visible = !lim || lim(kamera) > nrMaks; if (!g.visible) return; /* trybuna schowana, bo kamera stoi w niej — goście też */ osoby.forEach((q, i) => { q.t += dt; const d = q.k.position.distanceTo(kam), co = d < 25 ? 1 : d < 60 ? 3 : 12; if ((nr + i) % co) return; const rr = reakcjaRoli("vip", R?.r ?? null, ((i + 1) * 0.618) % 1, tR), stoi = rr.wstaje; { const um = Math.max(rr.usmiech * 0.75, rr.smutek > 0.05 ? 0 : 0.05 + 0.09 * ((i * 0.618) % 1)) /* spokojna twarz z lekkim, własnym uśmiechem — neutralna wyglądała na nadąsaną */, sm = rr.smutek * 0.4, mi = q.mina; mi[0] += (um - mi[0]) * Math.min(1, q.t * 3); mi[1] += (sm - mi[1]) * Math.min(1, q.t * 3); if (d < 40 && Math.abs(mi[0] - mi[2]) + Math.abs(mi[1] - mi[3]) > 0.02) { lekkiUsmiech(q.p, mi[0], mi[1]); mi[2] = mi[0]; mi[3] = mi[1]; } } /* mina narasta ok. sekundy */ q.p.poza = stoi ? "stoi" : "siedzi"; q.p.pozaT = 1; animuj(q.p, 0, q.t); const dtO = q.t; q.t = 0;
      if (stoi) { q.p.g.position.z = 0.3; q.k.position.y = q.y - 0.47; /* stopień rzędu: punkt miejsca leży 0,45 m nad nim */ } else { q.p.g.position.z = 0; posadzOsobe(q.p.rig?.korzen, q.k, SIAD_KRZESLO(q.y)); } q.ruch(rr, czasT, dtO, stoi); if (d < 40) wzrokPostaci(q.p, rr.smutek > 0.5 || !pilka || (czasT + i * 3.7) % (11 + i) < 1.3 ? null : pilka); /* za piłką, co kilkanaście sekund gdzie indziej */ /* ręce i głowa: każdy gość po swojemu (gestyVip) */ lodPostaci(q.p, kam, kamera); }); } };
}
