// AKCJE KIBICÓW W TRAKCIE MECZU (2.2.0) — przeniesione 1:1 ze starej sceny Mecz3D dla nowej (otoczenieNowejSceny): treść, częstość, miejsca i czasy bez
// zmian — wyzwala je silnik: m.transparentTeraz, m.wizualTeraz (engine/akcjeKatalog), m.incydenty, m.zadyma (engine/bezpieczenstwo, zadyma).
//  • transparent sektora 25 s (pokazTransparent); • dach trybuny, dron z flagą, balony, kukła 30 s (pokazWizual, usunGrupe);
//  • pirotechnicy (zamaskowani3d: kominiarki, kaptury, kominy, peleryny z rękawami) — przy każdej pirotechnice, w miejscach rac; raca na murawie;
//  • wtargnięcie: bieg i wyprowadzenie przez trzech stewardów (intruzT); • armatka wodna za trybuną gości — tylko derby (armatkaT).
//  • awantura: mała grupa zamaskowanych napiera na kordon przy płocie, w fazie oporu dwóch wchodzi za bandy, pod armatką osłaniają się i cofają.
// Inny jest tylko wygląd: zwykli ludzie w luźnych ubraniach zamiast stożków, raca z iskrami, strumień wody łukiem, postacie jak zawodnicy.
import * as THREE from "three";
import type { MeczLive } from "../../../engine/meczNaZywo";
import type { KontekstOtoczenia } from "../../mecz3d/haki";
import { dnaTla } from "../../../engine/dna";
import { osobaTla, postacSwiata } from "../../../engine/budowaGra";
import { dobierzStroje } from "../../strojeDane";
import { tekstZAliasami } from "../../../data/aliasyNazwKlubow";
import type { WarunkiOsoby } from "../../ubiorOsob";
import { postacOsoby } from "../osoby3d";
import { animuj, gest, gestZgiety, wDloni, type Postac } from "../zawodnik3d";
import { czytelnaZObuStron, ulozNaTrybunie } from "../zasoby/naTrybunie";
import { zwolnijScene } from "../sprzatanie";
import { flagaKibicow } from "./flagiKibicow";
import { racaNaMurawie } from "./sceneria3d";
import { teksturaKola } from "../zasoby/race";
import { racaWDloni, zamaskowany, type RacaWDloni } from "../zamaskowani3d";
import { lodPostaci, type DaneMeczu, type LudzieOtoczenia } from "../otoczenieNowejSceny/ludzie";

type Sektor = "gospodarzy" | "gosci";
interface Efekt { obj: THREE.Object3D; t: number; typ: "postac" | "dron" | "balon" | "ogien"; g: THREE.Object3D; p?: Postac; /** wysokość stóp (dach) */ y: number }
export interface AkcjeKibicow { kroki: (() => void)[]; klatka: (o: { t: number; dt: number; m: MeczLive; kam: THREE.Vector3; kamera: THREE.Camera; ludzie: LudzieOtoczenia; /** race płoną (s) */ raceT: number; /** grupa stoi już zamaskowana, race za chwilę (s) */ raceZa: number; /** pozycje rac */ race?: THREE.BufferAttribute }) => { /** czas rac do zapalenia (s) — pirotechnika z akcji */ race: number }; zwolnij: () => void; stan: () => object }

/** Strumień armatki: rura wody łukiem (14 m), rozszerza się i rozprasza na końcu. */
function strumienWody(): THREE.Mesh {
  const N = 26, S = 10, p: number[] = [], kol: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) { const u = i / N, x = 1.3 + u * 14, y = u * 1.9 - u * u * 3.1, r = 0.05 + u * u * 0.75; for (let k = 0; k <= S; k++) { const a = (k / S) * Math.PI * 2, s = 1 + Math.sin(k * 5.1 + i * 2.3) * 0.18 * u; p.push(x, y + Math.cos(a) * r * s, Math.sin(a) * r * s); kol.push(0.9, 0.96, 1, 0.8 * (1 - u * 0.85)); } }
  for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) { const a = i * (S + 1) + k, b = a + S + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(kol, 4)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, emissive: 0x33424d }));
}

export function akcjeKibicow(k: KontekstOtoczenia, root: THREE.Object3D, d: DaneMeczu, uFlagi: { value: number }): AkcjeKibicow {
  const { s, m } = k, { DL, SZ, pusto, derby, widzowie, lekki, obrysMlyna, idM } = d;
  const grupa = new THREE.Group(); grupa.name = "akcjeKibicow"; root.add(grupa);
  const domKit = { baza: "#c8102e", dodatek: "#ffffff" }, stroje = (() => { try { return dobierzStroje(d.kd, d.kg, m.moja === "gosc" ? "gosc" : "dom"); } catch { return undefined; } })();
  const kit = (x: Sektor) => (x === "gosci" ? stroje?.gosc.pole : stroje?.dom.pole) ?? domKit;
  const wOs: WarunkiOsoby = { grupa: d.uefa ? "uefa" : d.otoP.grupa, ...((k.pogoda === "snieg" || k.pogoda === "deszcz") ? { opad: k.pogoda } : {}) } as WarunkiOsoby;
  const flaga = (x: Sektor, w: number) => flagaKibicow(uFlagi, m.kultura?.[x === "gosci" ? "gosc" : "dom"].flagi[0]?.tekst ?? "", kit(x).baza, kit(x).dodatek, w);
  const ogl = { lekka: lekki, lod: 0 as const };

  // —— pirotechnicy: ultrasi gospodarzy (stali), peleryna, kominiarka z ubioru osoby, raca w górze ——
  const pirotechnicy: { p: Postac; raca: RacaWDloni; x: number; y: number; z: number; bok: boolean }[] = [], ziarno = [...idM].reduce((q, c) => (q * 31 + c.charCodeAt(0)) >>> 0, 7); let maskiT = 0, moc = 0, wersjaRac = -1;
  const zbudujPirotechnika = (i: number) => { const os = postacSwiata(s, m.dom.klubId, "ultras", i, { rola: "kibic", kontekst: idM, nr: 100 + i, osoba: `piro-${idM}-${i}` });
    const p = zamaskowany(os.osoba ?? `piro-${idM}-${i}`, i, ziarno, wOs, { dna: os.dna, budowa: os.budowa, seed: 700 + i, lekka: lekki }), raca = racaWDloni(i); wDloni(p, 0, raca.obj, 0.05);
    pirotechnicy.push({ p, raca, x: 0, y: 0, z: 0, bok: i % 3 === 1 }); }; // do sceny trafiają tylko na czas akcji
  /** miejsca: dwie zwarte grupy przy skupieniach rac; punkt racy (dym) przeniesiony do dłoni */
  const rozstaw = (race: THREE.BufferAttribute) => { pirotechnicy.forEach((q, i) => { const g = Math.floor(i / 4) * 28 % race.count /* skupienie rac — tych punktów nie przestawiamy */, x0 = race.getX(g), z0 = race.getZ(g), wz = Math.abs(x0) - DL / 2 > Math.abs(z0) - SZ / 2, od = ((i % 4) - 1.5) * 0.85; q.x = x0 + (wz ? 0 : od); q.z = z0 + (wz ? od : 0); q.y = Math.max(1.2, race.getY(g) - 1.6);
      const j = (i * 7 + 3) % race.count; race.setXYZ(j, q.x + (q.bok && !wz ? 0.7 : 0), q.y + (q.bok ? 1.75 : 2.25), q.z + (q.bok && wz ? 0.7 : 0)); }); race.needsUpdate = true; wersjaRac = race.version; };

  // —— akcje specjalne: dach trybuny, dron z flagą, balony, płonąca kukła ——
  const efekty: Efekt[] = [], grupy: { g: THREE.Object3D; do: number }[] = [], racaM = racaNaMurawie(); grupa.add(racaM.obj);
  const usunGrupe = (g: THREE.Object3D) => { for (let i = efekty.length - 1; i >= 0; i--) if (efekty[i].g === g) efekty.splice(i, 1); g.removeFromParent(); try { zwolnijScene(g); } catch { /* — */ } };
  let awanturaT = 0, ostWiz = m.wizualTeraz ? m.wizualTeraz.typ + m.wizualTeraz.min : "", ostTrans = m.transparentTeraz ? m.transparentTeraz.tekst + m.transparentTeraz.min : "", czas = 0, zapalRace = 0;
  /** wysokość dachu trybuny w tym miejscu (dawniej stałe 15 m — na wyższych stadionach wypadało na górnym poziomie, nie na dachu) */
  const dachY = (x: number, z: number): number => { const r = new THREE.Raycaster(new THREE.Vector3(x, 120, z), new THREE.Vector3(0, -1, 0)), l: THREE.Object3D[] = []; k.stadion.traverse((c) => { const q = c as THREE.InstancedMesh; if (q.isMesh && !q.isInstancedMesh && q.visible) l.push(q); }); k.stadion.updateMatrixWorld(true); const t = r.intersectObjects(l, false)[0]; return t ? t.point.y : 15; };
  const pokazWizual = (typ: string, sektor: Sektor, mL: MeczLive) => {
    const kol = kit(sektor), zS = sektor === "gosci" ? -SZ / 2 - 10 : SZ / 2 + 12, xS = sektor === "gosci" ? DL / 2 - 8 : -6, g = new THREE.Group(), barwy = [kol.baza, kol.dodatek] as [string, string], los = (i: number) => { const x = Math.sin(i * 127.1 + mL.min * 3.7) * 43758.5453; return x - Math.floor(x); };
    if (typ === "dach") { const yD = dachY(xS, zS + Math.sign(zS) * 6); for (let i = 0; i < 6; i++) { const p = postacOsoby("kibic", `dach-${idM}-${sektor}-${i}`, { ...wOs, barwy }, { dna: dnaTla("kibic", idM, 900 + i), seed: 900 + i, ...ogl } as never, false); p.g.position.set(xS - 5 + i * 1.6, yD, zS + Math.sign(zS) * 6); g.add(p.g); efekty.push({ obj: p.g, t: 0, typ: "postac", g, p, y: yD }); }
      const fl = flaga(sektor, 7); fl.position.set(xS, yD + 2.6, zS + Math.sign(zS) * 6); g.add(fl); }
    if (typ === "dron") { const q = new THREE.Group(), kor = new THREE.MeshStandardMaterial({ color: 0x26282c, roughness: 0.5 }), b = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.26, 4, 10).rotateX(Math.PI / 2), kor); q.add(b);
      for (const [x, z] of [[0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.01, 20), new THREE.MeshBasicMaterial({ color: 0x999999, transparent: true, opacity: 0.35 })); r.position.set(x, 0.1, z); q.add(r);
        const ra = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.57, 8), kor); ra.rotation.set(Math.PI / 2, 0, -Math.atan2(x, z)); ra.position.set(x / 2, 0.03, z / 2); q.add(ra); }
      const fl = flaga(sektor, 3); fl.position.y = -1.2; q.add(fl); q.position.set(0, 9, 0); g.add(q); efekty.push({ obj: q, t: 0, typ: "dron", g, y: 9 }); }
    if (typ === "balony") { const geo = new THREE.SphereGeometry(0.5, 18, 14), P = geo.getAttribute("position"); for (let i = 0; i < P.count; i++) if (P.getY(i) < 0) { const f = 1 + P.getY(i) * 0.35; P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * f); P.setY(i, P.getY(i) * 1.2); } geo.computeVertexNormals();
      const mat = [kol.dodatek, kol.baza].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.28 })); for (let i = 0; i < 18; i++) { const b = new THREE.Mesh(geo, mat[i % 2]); b.position.set(xS - 6 + los(i) * 12, 4 + los(i + 40) * 2, zS); g.add(b); efekty.push({ obj: b, t: los(i + 80), typ: "balon", g, y: 0 }); } }
    if (typ === "kukla") { const r = kit(sektor === "gosci" ? "gospodarzy" : "gosci"), p = postacOsoby("kibic", `kukla-${idM}-${sektor}`, { ...wOs, barwy: [r.baza, r.dodatek] }, { seed: 950, ...ogl } as never, false); g.add(p.g); /* nad głowami stojących (dawne 4 m chowało ją w tłumie) */ animuj(p, 0, 0.1); p.g.position.set(xS, 5.4, zS); // kukła w barwach rywala (animuj zeruje wysokość)
      const o = new THREE.Group(), tx = teksturaKola("rgba(255,244,200,1)", "rgba(255,130,20,0.75)", "rgba(200,30,0,0)"); for (let i = 0; i < 16; i++) { const u = i / 15, f = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, opacity: 0.6 - u * 0.3, blending: THREE.AdditiveBlending, depthWrite: false })); f.position.set((los(i) - 0.5) * (1 - u * 0.6), u * 2.5, (los(i + 9) - 0.5) * 0.5 + 0.1); f.scale.set(0.75 - u * 0.4, 1.1 - u * 0.5, 1); o.add(f); }
      o.position.set(xS, 5.4, zS); g.add(o); efekty.push({ obj: o, t: 0, typ: "ogien", g, p, y: 5.4 }); }
    if (typ === "pirotechnika") { zapalRace = 9; if (/murawę/.test(mL.komentarz.find((c) => c.typ === "kibice")?.tekst ?? "")) racaM.start(xS + (los(1) - 0.5) * 12, Math.sign(zS) * (SZ / 2 - 2 - los(2) * 5)); } // raca na murawie: gra przerwana (silnik: przerwaRac)
    grupa.add(g); grupy.push({ g, do: czas + 30 });
  };

  // —— transparent wieszany na trybunie sektora ——
  let transparent: THREE.Mesh | undefined, transT = 0;
  const zdejmijTransparent = () => { if (!transparent) return; transparent.removeFromParent(); transparent.geometry.dispose(); const tm = transparent.material as THREE.MeshBasicMaterial; tm.map?.dispose(); tm.dispose(); transparent = undefined; };
  const pokazTransparent = (tekst: string, sektor: Sektor) => {
    zdejmijTransparent(); const c = document.createElement("canvas"); c.width = 1024; c.height = 128; const g = c.getContext("2d")!;
    g.fillStyle = "#f4f1e8"; g.fillRect(0, 0, 1024, 128); g.fillStyle = kit(sektor).baza; g.fillRect(0, 0, 1024, 14); g.fillRect(0, 114, 1024, 14);
    { const tt = tekstZAliasami(tekst); let px = 58; g.font = `bold ${px}px Arial`; while (g.measureText(tt).width > 990 && px > 28) { px -= 2; g.font = `bold ${px}px Arial`; } g.fillStyle = "#111"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(tt, 512, 66, 990); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    transparent = new THREE.Mesh(new THREE.PlaneGeometry(sektor === "gosci" ? 13 : 30, sektor === "gosci" ? 1.6 : 3.6), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, ...(k.noc ? { color: 0xb8b8b8 } : {}) })); transparent.name = "transparentKibicow"; czytelnaZObuStron(transparent.material as THREE.Material);
    const ob = sektor === "gosci" ? undefined : obrysMlyna(); // gospodarze: w młynie (pierwsze rzędy), przodem do boiska
    if (sektor === "gosci") transparent.position.set(DL / 2 - 7, 3.0, -SZ / 2 - 5.45); else if (ob) ulozNaTrybunie(transparent, ob, 30, 3.6, DL, SZ, 0.0); else { transparent.position.set(-6, 4.2, -SZ / 2 - 9); transparent.rotation.x = -0.4; }
    grupa.add(transparent); transT = 25;
  };

  // —— armatka wodna: tylko mecze podwyższonego ryzyka; użyta przy poważnej zadymie ——
  let armatka: THREE.Group | undefined, wieza: THREE.Group | undefined, strumien: THREE.Mesh | undefined, armatkaT = 0, naAkcje = false;
  const zbudujArmatke = () => { if (!derby || pusto || widzowie <= 0) return;
    armatka = new THREE.Group(); armatka.name = "armatkaWodna"; const mB = new THREE.MeshLambertMaterial({ color: 0xeef0f3 }), mN = new THREE.MeshLambertMaterial({ color: 0x1846b8 }), mC = new THREE.MeshLambertMaterial({ color: 0x222222 }), sz = new THREE.MeshStandardMaterial({ color: 0x1b2530, roughness: 0.2 });
    const dodaj = (g: THREE.BufferGeometry, mt: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(g, mt); o.position.set(x, y, z); armatka!.add(o); return o; };
    dodaj(new THREE.BoxGeometry(2.4, 2.6, 2.5), mB, 3.4, 1.5, 0); dodaj(new THREE.BoxGeometry(5.6, 2.8, 2.5), mB, -0.6, 1.6, 0); dodaj(new THREE.BoxGeometry(8.05, 0.4, 2.52), mN, 0, 1.2, 0);
    dodaj(new THREE.BoxGeometry(0.06, 0.9, 2.1), sz, 4.6, 2.1, 0); dodaj(new THREE.BoxGeometry(1.1, 0.7, 2.54), sz, 3.7, 2.15, 0); // szyby kabiny
    for (const [x, z] of [[3.4, 1.3], [3.4, -1.3], [-1.8, 1.3], [-1.8, -1.3], [0.2, 1.3], [0.2, -1.3]]) dodaj(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 20), mC, x, 0.55, z).rotation.x = Math.PI / 2;
    wieza = new THREE.Group(); wieza.position.set(1.8, 3.1, 0); armatka.add(wieza); const lufa = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.4, 12), mC); lufa.rotation.z = Math.PI / 2; lufa.position.x = 0.6; wieza.add(lufa);
    dodaj(new THREE.BoxGeometry(0.8, 0.18, 0.4), new THREE.MeshBasicMaterial({ color: 0x3a7bff }), 3.4, 2.9, 0);
    strumien = strumienWody(); strumien.visible = false; wieza.add(strumien);
    armatka.position.set(DL / 2 + 12, 0, -SZ / 2 - 17); armatka.rotation.y = Math.PI * 0.85; grupa.add(armatka);
    // duży stadion: dawne miejsce wypada wewnątrz trybuny (w starej scenie armatki nie było tam widać) — wjeżdża pasem technicznym do narożnika, na czas akcji
    const P = armatka.position, ob = (k.stadion.userData.obrysy as { min: THREE.Vector3; max: THREE.Vector3 }[] | undefined) ?? [];
    naAkcje = ob.length >= 4 || ob.some((b) => P.x > b.min.x - 3 && P.x < b.max.x + 3 && P.z > b.min.z - 3 && P.z < b.max.z + 3); // cztery trybuny — narożnik zabudowany
    if (naAkcje) { P.set(DL / 2 + 4.4, 0, -SZ / 2 + 9); armatka.rotation.y = Math.PI * 0.62; armatka.visible = false; } };

  // —— wtargnięcie kibica na murawę: biegnie, stewardzi gonią i wyprowadzają ——
  let intruz: Postac | undefined, intruzT = 0, ostInc = (m.incydenty ?? []).length; const cel = new THREE.Vector3(), z0 = new THREE.Vector3();
  const barwyDom = [kit("gospodarzy").baza, kit("gospodarzy").dodatek] as [string, string];
  const zbudujIntruza = () => { intruz = postacOsoby("kibic", `intruz-${idM}`, { ...wOs, barwy: barwyDom }, { dna: dnaTla("kibic", idM, 999), budowa: osobaTla("kibic", idM, 999).budowa, seed: 777, ...ogl } as never, false); intruz.g.name = "intruz"; };

  const kroki = pusto || k.powtorkaAkcji ? [] : [zbudujArmatke, zbudujIntruza, ...Array.from({ length: lekki ? 4 : 8 }, (_, i) => () => zbudujPirotechnika(i))].map((f) => () => { try { f(); } catch { /* bez tej osoby — mecz trwa */ } });
  return {
    kroki,
    klatka({ dt, m: mL, kam, kamera, ludzie, raceT, raceZa, race }) {
      czas += dt; zapalRace = 0;
      const tr = mL.transparentTeraz; if (tr && tr.tekst + tr.min !== ostTrans) { ostTrans = tr.tekst + tr.min; if (!pusto) pokazTransparent(tr.tekst, tr.sektor); }
      if (transparent) { transT -= dt; if (transT <= 0) zdejmijTransparent(); }
      const wz = mL.wizualTeraz; if (wz && wz.typ + wz.min !== ostWiz) { ostWiz = wz.typ + wz.min; if (!pusto) try { pokazWizual(wz.typ, wz.sektor, mL); } catch { /* — */ } }
      for (const e of efekty) { e.t += dt;
        if (e.typ === "dron") e.obj.position.set(Math.sin(e.t * 0.4) * 18, 9 + Math.sin(e.t * 2) * 0.3, Math.cos(e.t * 0.3) * 10);
        else if (e.typ === "balon") e.obj.position.y += dt * (0.8 + (e.t % 1) * 0.6);
        else if (e.typ === "ogien") e.obj.scale.set(1 + Math.sin(e.t * 20) * 0.15, 1 + Math.sin(e.t * 13) * 0.2, 1);
        else if (e.typ === "postac" && e.p) { e.p.poza = "radosc"; e.p.pozaT = 9; animuj(e.p, 0, dt); e.obj.position.y = e.y + Math.abs(Math.sin(e.t * 6)) * 0.3; }
        if (e.p) lodPostaci(e.p, kam, kamera); }
      while (grupy.length && grupy[0].do < czas) usunGrupe(grupy.shift()!.g);
      racaM.krok(dt);
      // incydenty: wtargnięcie i bójka nieopanowana (armatka); zadyma: armatka przy policji i oporze
      const z = mL.zadyma; if (z && !z.koniec && z.armatka && (z.faza === "opor" || z.faza === "policja") && armatkaT <= 0) armatkaT = 6;
      if ((mL.incydenty ?? []).length > ostInc) { const inc = mL.incydenty![mL.incydenty!.length - 1]; ostInc = mL.incydenty!.length; const zSek = inc.sektor === "gosci" ? -SZ / 2 - 8 : SZ / 2 + 8, xSek = inc.sektor === "gosci" ? DL / 2 - 10 : 0;
        if (inc.typ === "wtargniecie" && intruz) { intruzT = inc.opanowany ? 5 : 8; intruz.g.position.set(xSek, 0, Math.sign(zSek) * (SZ / 2 + 2)); grupa.add(intruz.g); }
        if (armatka && !inc.opanowany && inc.typ === "bojka") armatkaT = 7; }
      if (intruz && intruzT > 0) { intruzT -= dt; cel.set(Math.sin(czas * 0.8) * 8, 0, Math.cos(czas * 0.6) * 6); const g = intruz.g; z0.copy(g.position); g.position.lerp(cel, Math.min(1, dt * 0.9)); g.rotation.y = Math.atan2(cel.x - z0.x, cel.z - z0.z); animuj(intruz, 6, dt); lodPostaci(intruz, kam, kamera); ludzie.gonitwa(g.position, dt);
        if (intruzT <= 0) { g.removeFromParent(); ludzie.gonitwa(null, dt); } }
      if (strumien && wieza) { armatkaT = Math.max(0, armatkaT - dt); if (naAkcje) armatka!.visible = armatkaT > 0 || !!(z?.armatka && !z.koniec); strumien.visible = armatkaT > 0; if (armatkaT > 0) { strumien.scale.set(1, 0.9 + Math.abs(Math.sin(czas * 31)) * 0.2, 1); wieza.rotation.y = Math.sin(czas * 1.5) * 0.3; } }
      // zamaskowani: stoją gotowi przed racami, potem race, po zgaśnięciu 4 s i wracają do zwykłych ubrań (znikają pod płótnem / w tłumie)
      const pali = raceT > 0 && raceZa <= 0; if (race && (pali || raceZa > 0 || zapalRace > 0)) maskiT = 4; else maskiT = Math.max(0, maskiT - dt); moc += ((pali ? 1 : 0) - moc) * Math.min(1, dt * (pali ? 3 : 1.2));
      const z2 = mL.zadyma, bije = !!z2 && !z2.koniec && ["przepychanki", "starcie", "stewardzi", "policja", "opor", "wycofanie"].includes(z2.faza), maski = maskiT > 0 && !!race && !bije; if (maski && race!.version !== wersjaRac) rozstaw(race!);
      const wejscie = bije && awanturaT === 0; // przejście z rac do awantury: od razu na miejsce przy płocie
      awanturaT = bije ? awanturaT + dt : 0;
      pirotechnicy.forEach((q, i) => { const g = q.p.g; if (!maski && !bije) { if (g.parent) g.removeFromParent(); return; } const nowy = !g.parent; if (nowy) grupa.add(g);
        if (bije) { // awantura przy płocie: napierają na kordon; w oporze dwóch wchodzi za bandy; pod wodą i przy wycofaniu osłaniają głowy i cofają się
          const sg = z2!.sektor === "gosci" ? -1 : 1, x0 = z2!.sektor === "gosci" ? DL / 2 - 10 : 0, cofa = armatkaT > 0 || z2!.faza === "wycofanie", pcha = Math.sin(czas * 2.6 + i * 1.7), wszedl = z2!.faza === "opor" && i < 2 && !cofa;
          const cx = x0 + (i - (pirotechnicy.length - 1) / 2) * 0.95 + Math.sin(i * 7.3) * 0.25 - (cofa ? 4.5 : 0), cz = sg * (SZ / 2 + (cofa ? 5.35 : wszedl ? 2.4 : 4.85) + (i % 2) * 0.35 - (cofa ? 0 : pcha * 0.2)); if (nowy || wejscie) g.position.set(cx, 0, sg * (SZ / 2 + 5.5));
          const dx = cx - g.position.x, dz = cz - g.position.z, od = Math.hypot(dx, dz), v = Math.min(od, (cofa ? 2.4 : 1.9) * dt); if (od > 0.01) { g.position.x += (dx / od) * v; g.position.z += (dz / od) * v; } g.rotation.y = (sg < 0 ? 0 : Math.PI) + Math.sin(i * 3.1) * 0.3; animuj(q.p, od > 0.4 ? 1.8 : 0, dt); lodPostaci(q.p, kam, kamera); q.raca.obj.visible = false;
          if (cofa) { gestZgiety(q.p, 0, [-0.35, 0.2, 0.9], [0.5, 0.9, 0.1]); gestZgiety(q.p, 1, [0.35, 0.2, 0.9], [-0.5, 0.9, 0.1]); } else { const r = 0.1 + Math.max(0, pcha) * 0.25; gestZgiety(q.p, 0, [-0.3, r, 0.9], [0.05, r + 0.1, 1]); gestZgiety(q.p, 1, [0.3, r, 0.9], [-0.05, r + 0.1, 1]); } return; }
        g.position.set(q.x, q.y, q.z); g.rotation.y = Math.abs(q.x) > DL / 2 ? (q.x < 0 ? Math.PI / 2 : -Math.PI / 2) : q.z > 0 ? Math.PI : 0; animuj(q.p, 0, dt); g.position.y = q.y; lodPostaci(q.p, kam, kamera); q.raca.obj.visible = moc > 0.02;
        if (moc > 0.05) gest(q.p, 0, q.bok ? [-1, 0.5 + Math.sin(czas * 1.3 + i) * 0.08, 0.25] : [-0.25, 1, 0.15 + Math.sin(czas * 1.7 + i) * 0.12]); q.raca.krok(czas, moc); });
      return { race: zapalRace };
    },
    stan: () => ({ pirotechnicy: pirotechnicy.length, awanturaT: +awanturaT.toFixed(1), moc: +moc.toFixed(2), grupa: pirotechnicy.filter((q) => q.p.g.parent).slice(0, 3).map((q) => q.p.g.position.toArray().map((v) => +v.toFixed(1))), armatka: !!armatka, armatkaT, intruzT, transparent: !!transparent, efekty: efekty.length, raca: racaM.aktywna() }),
    zwolnij() { for (const x of pirotechnicy) if (!x.p.g.parent) grupa.add(x.p.g); if (intruz && !intruz.g.parent) grupa.add(intruz.g); }, // odpięte wracają do drzewa — sprząta je otoczenie
  };
}
