// OBSŁUGA I MEDIA PRZY BOISKU HALI I PLAŻY (G137): stewardzi w narożnikach twarzą do trybun, fotoreporterzy za bramkami, operator z kamerą —
// te same postacie, ubiór i sprzęt co na stadionie (postacOsoby, stanowiskoFotoreportera, sprzetRealizacji3d). Liczba osób z wielkości widowni,
// stewardzi w narożnikach: MODEL. Fotoreporterzy — jak w przepisach UEFA dla futsalu: za bandami,
// między bramką a narożnikiem (rozdział o fotografach: spoleg.com/en/sport-regulations/737, UEFA Futsal EURO 2011/12; sprawdzone 31.12.2026); plaża: ta sama zasada (MODEL). Każde miejsce sprawdzane promieniami — nikt nie stoi w bandzie, ławce ani siatce.
import { ubiorPlazowy } from "../kibiceZBliska";
import * as THREE from "three";
import type { KontekstOtoczenia } from "../../mecz3d/haki";
import type { WarunkiOsoby } from "../../ubiorOsob";
import { osobaTla } from "../../../engine/budowaGra";
import { dnaTla } from "../../../engine/dna";
import { postacOsoby } from "../osoby3d";
import { animuj, gestZgiety, stworzPostac, type Postac } from "../zawodnik3d";
import { zbudujSprzetRealizacji, ZA_KAMERA } from "../sprzetRealizacji3d";
import { OBNIZENIE_KLECZACEGO, rekiFotoreportera, rodzajStanowiska, stanowiskoFotoreportera } from "../otoczenieMeczu/sceneria3d";
import { lodPostaci } from "./ludzie";
import { reakcjaRoli } from "../../../engine/generatorKibicow/reakcje";
import { GESTY_STEWARDA, ruchVip } from "../otoczenieMeczu/gestyVip";
import { obserwuje, wzrokPostaci } from "../zyweOczy";
import { planObslugiHali } from "./planHali";
import { barwyKlubu } from "../../../data/barwy";
import { osobaPilota, pilot3d, type Pilot3D } from "../otoczenieMeczu/pilot3d";
import { planPilota } from "../otoczenieMeczu/pilotPlan";
import { U_WZROK } from "../zasoby/kibic3d";

interface Os { ruch?: ReturnType<typeof ruchVip>; p: Postac; rodzaj: "steward" | "foto" | "operator"; y: number; akum: number }
export interface LudzieHali { kroki: (() => void)[]; klatka: (dt: number, kamera: THREE.Camera, pilka?: THREE.Vector3) => void; /** SW5: pokaz spadochroniarza — tylko plaża i tylko przed pierwszym gwizdkiem */ przed: (t: number, dt: number, kamera: THREE.Camera) => void; koniecPokazu: () => void; zwolnij: () => void }

export function ludzieHali(k: KontekstOtoczenia, root: THREE.Object3D): LudzieHali {
  const L = k.boisko.dl / 2, S = k.boisko.sz / 2, plaza = k.boisko.sz > 25.5 /* hala do 25 m, plaża od 26 m (dawny próg 23 stawiał w hali porządkowych boso i w szortach) */, lekka = k.profil === "lekki", idM = `${k.m.dom.klubId}-${k.m.gosc.klubId}`, zi = [...idM].reduce((q, c) => (q * 31 + c.charCodeAt(0)) >>> 0, 7), w: WarunkiOsoby = { temp: plaza ? 26 : 20 } as WarunkiOsoby;
  let widzow = 0, sr = 0; const siatki: THREE.Mesh[] = [], M = new THREE.Matrix4(), v = new THREE.Vector3(); k.scena.updateMatrixWorld(true);
  k.scena.traverse((o) => { const m = o as THREE.InstancedMesh; if (!m.isMesh || !m.visible) return; if (m.isInstancedMesh) { if (/^kibice/.test(m.name)) { widzow += m.count; for (let i = 0; i < m.count; i += 7) { m.getMatrixAt(i, M); sr += Math.sign(v.setFromMatrixPosition(M).applyMatrix4(m.matrixWorld).z); } } return; } if (!(m as unknown as THREE.SkinnedMesh).isSkinnedMesh) siatki.push(m); });
  const plan = planObslugiHali(widzow, lekka), r = new THREE.Raycaster(), g = new THREE.Group(); g.name = "obsługaHali"; root.add(g);
  const podloga = (x: number, z: number): number => { r.set(v.set(x, 1.8, z), new THREE.Vector3(0, -1, 0)); r.far = 3; return r.intersectObjects(siatki, false)[0]?.point.y ?? 0; };
  /** wolne koło o promieniu `pr` w pasie za linią: bez band, ławek i siatek na wysokości nóg i piersi */
  const wolne = (x: number, z: number, pr: number): boolean => Math.abs(podloga(x, z)) < 0.25 && [0.35, 1.1].every((y) => Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2).every((a) => { r.set(v.set(x, y, z), new THREE.Vector3(Math.cos(a), 0, Math.sin(a))); r.far = pr; return !r.intersectObjects(siatki, false).length; }));
  /** nic nie dzieli dwóch miejsc (banda, siatka) */
  const droga = (x: number, z: number, x2: number, z2: number): boolean => [0.3, 0.9].every((y) => [[x, z, x2, z2], [x2, z2, x, z]].every(([a, b, c, d]) => { const kier = new THREE.Vector3(c - a, 0, d - b); r.far = kier.length(); r.set(v.set(a, y, b), kier.normalize()); return !r.intersectObjects(siatki, false).length; }));
  const osoby: Os[] = [], glowna = Math.sign(sr) || 1; let kam: { obroc: (i: number, kat: number) => void; x: number; z: number; rotY: number; kat: number } | undefined;
  const dodaj = (rola: "steward" | "fotoreporter" | "operator", nr: number, x: number, z: number, ry: number, rodzaj: Os["rodzaj"], y = 0): Postac => { const id = `${rola}-hala-${idM}-${nr}`, nT = 700 + nr * 13 + rola.length, p = plaza ? naPlaze(rola, id, nT, nr) : postacOsoby(rola, id, w, { dna: dnaTla("dziennikarz", idM, nT), budowa: osobaTla(rodzaj === "steward" ? "porzadkowy" : "kibic", idM, nT).budowa, seed: 2300 + nr * 7 + rola.length, lekka, lod: 1 } as never, false); p.g.position.set(x, y, z); p.g.rotation.y = ry; p.g.traverse((o) => { o.castShadow = false; }); if (p.rig) p.rig.maniera = rodzaj === "steward"; p.g.userData.obsluga = rola; g.add(p.g); osoby.push({ p, rodzaj, y, akum: 0.3 }); return p; };
  const kroki: (() => void)[] = [];
  /** piasek: letni strój z krótkimi spodenkami, boso jak widzowie i sztab na plaży, na wierzchu koszulka obsługi z napisem (MODEL) */
  function naPlaze(rola: "steward" | "fotoreporter" | "operator", id: string, nT: number, nr: number): Postac { const dna = dnaTla("dziennikarz", idM, nT), kol = rola === "steward" ? (nr % 2 ? "#ff8a1a" : "#d8f01a") : rola === "fotoreporter" ? "#1f56a8" : "#22252b", o = { ...ubiorPlazowy({ dna, osoba: id, seed: 2300 + nr * 7, lekka }), koszulka: kol, dodatek: kol, spodenki: ["#2b3442", "#8a7d62", "#3d4a3a", "#22252b"][(nr + rola.length) % 4], wzor: "jednolity", budowa: osobaTla(rola === "steward" ? "porzadkowy" : "kibic", idM, nT).budowa, ...(rola === "steward" ? { napis: "STEWARD", napisKolor: "#15171b" } : rola === "fotoreporter" ? { napis: "FOTO", napisKolor: "#ffd400" } : {}) }; return stworzPostac(o as Parameters<typeof stworzPostac>[0]); }
  // stewardzi: narożniki, najpierw przy większej trybunie, twarzą do widzów
  { const rogi: [number, number][] = [[1, glowna], [-1, glowna], [1, -glowna], [-1, -glowna]]; for (let i = 0; i < plan.stewardzi; i++) kroki.push(() => { const [sx, sz] = rogi[i]; for (const [dx, dz] of [[1.1, 1.0], [1.6, 0.4], [0.6, 1.3], [1.2, -0.6]]) { const x = sx * (L + dx), z = sz * (S + dz); if (!wolne(x, z, 0.4)) continue; dodaj("steward", i, x, z, Math.atan2(-sx * 0.5, sz), "steward", podloga(x, z)); return; } }); }
  // fotoreporterzy: za linią końcową obok bramki, przodem do gry
  for (let i = 0; i < plan.foto; i++) kroki.push(() => { const sx = i % 2 ? -1 : 1; for (const [dx, az] of [[3.0, 5.4], [3.0, -5.4], [2.7, 5.4], [2.7, -5.4], [2.4, 6], [2.4, -6] /* za bandą */, [1.5, 4.4], [1.5, -4.4], [1.2, 5.8], [1.2, -5.8], [1.9, 3.6], [1.0, 7], [1.0, -7], [0.85, 4.6], [0.85, -4.6], [0.85, 7.6], [0.85, -7.6]]) { const x = sx * (L + dx), z = az; if (!wolne(x, z, dx < 1 ? 0.45 : 0.6)) continue; const st = rodzajStanowiska(i + 1, zi), y = podloga(x, z), p = dodaj("fotoreporter", i, x, z, Math.atan2(-x * 0.8, -z), "foto", y - (st === "kleczy" ? OBNIZENIE_KLECZACEGO : 0)); stanowiskoFotoreportera(p, st); return; } });
  // operator: kamera na statywie za linią końcową, człowiek za nią
  if (plan.operator) kroki.push(() => { for (const sx of [-1, 1]) for (const [dx, az] of [[1.0, 5.6], [1.0, -5.6], [1.0, 7.2], [1.0, -7.2], [1.0, 8.4], [1.0, -8.4], [0.7, 9], [0.7, -9], [0.7, S - 3], [0.7, 3 - S], [0.7, S - 1.5], [0.7, 1.5 - S]]) { const x = sx * (L + dx), rotY = Math.atan2(x, az * 0.6), ox = x + Math.sin(rotY) * ZA_KAMERA, oz = az + Math.cos(rotY) * ZA_KAMERA; if (osoby.some((o) => Math.hypot(o.p.g.position.x - x, o.p.g.position.z - az) < 2.2) || !wolne(x, az, 0.5) || !wolne(ox, oz, 0.32) || !droga(x, az, ox, oz)) continue; const sp = zbudujSprzetRealizacji({ kamery: [{ x, z: az, y: 0, rotY, rodzaj: "niska" }], skrzynie: [] }, { lekka }); sp.position.y = podloga(x, az); g.add(sp); kam = { obroc: sp.userData.obrocKamere as (i: number, kat: number) => void, x, z: az, rotY, kat: rotY }; dodaj("operator", 0, ox, oz, rotY + Math.PI, "operator", podloga(ox, oz)); return; } });
  const kp = new THREE.Vector3(); let nr = 0;
  // SW5: pokaz na plaży — ta sama postać i czasza co na stadionie; ląduje na piasku przy linii bocznej, zanim ruszy gra. W hali nigdy.
  let pokaz: Pilot3D | null = null, pokazByl = !plaza || k.powtorkaAkcji; const z2 = (zi ^ Math.floor((k.data?.getTime() ?? 0) / 864e5) * 7919) >>> 0;
  const zacznij = () => { pokazByl = true; const dr = k.druzyny?.[0], b = barwyKlubu(dr?.nazwa ?? ""), km = [["#27406e", "#d8742a"], ["#2e5b46", "#d9dcdf"], ["#8c2f2a", "#23262b"]][z2 % 3]; pokaz = pilot3d({ ziarno: z2, barwy: [b[0], b[1], "#f4f5f6"], herb: dr?.herb ?? undefined, cel: new THREE.Vector3((z2 % 9) - 4, 0, -glowna * (S - 3.4)), wyjscie: new THREE.Vector3((z2 % 2 ? 1 : -1) * (L + 1), 0, -glowna * (S - 1)),
    osoba: () => osobaPilota(`pilot-plaza-${idM}`, w, { dna: dnaTla("kibic", idM, 1201), budowa: osobaTla("kibic", idM, 1201).budowa, lekka, kolor: km[0], kolor2: km[1], kask: ["#e8e9ea", "#c9372c", "#e0a81c"][z2 % 3] }) }); g.add(pokaz.grupa); pokaz.start("pokaz"); };
  /** studio: pokaz na żądanie i kamera na pilota */ const studio = () => (globalThis as { __pokazPlazy?: { poz?: [number, number, number]; cel?: [number, number, number]; przewin?: number; stan?: unknown } }).__pokazPlazy;
  const koniecPokazu = () => { pokazByl = true; if (!pokaz) return; pokaz.zdejmij(); pokaz = null; U_WZROK.value.set(0, 0, 0, 0); };
  return { kroki: kroki.map((f) => () => { try { f(); } catch { /* bez tej osoby — mecz trwa */ } }),
    klatka(dt, kamera, pilka) { kamera.getWorldPosition(kp); nr++; if (kam && pilka) { let q = Math.atan2(kam.x - pilka.x, kam.z - pilka.z) - kam.rotY; q = Math.atan2(Math.sin(q), Math.cos(q)); q = kam.rotY + Math.max(-1, Math.min(1, q)) - kam.kat; if (Math.abs(q) > 0.004) { kam.kat += Math.max(-1.1 * dt, Math.min(1.1 * dt, q * Math.min(1, dt * 3))); kam.obroc(0, kam.kat); } }
      osoby.forEach((o, i) => { o.akum += dt; if ((nr + i) % 3 === 0) { if (o.rodzaj === "foto") { o.p.poza = "siedzi"; o.p.pozaT = 1; } if (o.rodzaj === "steward" && !lekka) { /* JL1: ten sam ruch rąk i oczu co u stewarda na stadionie */ if (nr % 15 < 3) obserwuje(o.p, i); if (o.p.g.userData.lodAkt === 0) { o.ruch ??= ruchVip(o.p, i, null, 0, GESTY_STEWARDA); o.ruch(reakcjaRoli("steward", null, 0, 0), performance.now() / 1000, Math.min(0.4, o.akum), true); } else o.ruch?.(null, 0, 0, true); } else if (pilka && nr % 6 < 3) wzrokPostaci(o.p, pilka); animuj(o.p, 0, Math.min(0.4, o.akum)); o.akum = 0; o.p.g.position.y = o.y; if (nr % 9 < 3) lodPostaci(o.p, kp, kamera); }
        if (o.rodzaj === "foto") rekiFotoreportera(o.p); if (o.rodzaj === "operator" && kam) { o.p.g.position.x = kam.x + Math.sin(kam.kat) * ZA_KAMERA; o.p.g.position.z = kam.z + Math.cos(kam.kat) * ZA_KAMERA; o.p.g.rotation.y = kam.kat + Math.PI; gestZgiety(o.p, 0, [-0.12, -0.92, 0.32], [0.12, 0.3, 1]); gestZgiety(o.p, 1, [0.12, -0.92, 0.32], [-0.12, 0.3, 1]); } }); },
    koniecPokazu, przed(t, dt, kamera) { if (!pokazByl) { if (planPilota(z2, { poziom: 1, widzowie: widzow >= 250 ? 3000 : 0, opad: /deszcz|burza|snieg|śnieg/i.test(JSON.stringify(k.pogoda ?? "")), noc: k.noc })?.rodzaj === "pokaz" || studio()) zacznij(); else pokazByl = true; } if (!pokaz) return; { const q = studio(); if (q?.poz && q.cel) { kamera.position.set(...q.poz); kamera.lookAt(...q.cel); kamera.updateMatrixWorld(); } for (; q && (q.przewin ?? 0) > 0; q.przewin! -= 0.05) pokaz.klatka(0.05, { t, kam: kp, kamera }); } kamera.getWorldPosition(kp); pokaz.klatka(dt, { t, kam: kp, kamera }); { const q = studio(); if (q) q.stan = pokaz.stan(); } const u = pokaz.uwaga(); if (u) U_WZROK.value.set(u.x, u.y, u.z, u.moc * 0.9 + (u.brawa ? 2 : 0)); else koniecPokazu(); },
    zwolnij() { koniecPokazu(); g.removeFromParent(); setTimeout(() => { g.clear(); osoby.length = 0; siatki.length = 0; }); /* po zwolnijScene */ } };
}
