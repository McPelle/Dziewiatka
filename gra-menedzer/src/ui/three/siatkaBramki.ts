// Siatki bramkowe 3D: wzór oczek (kwadratowe, rombowe, heksagonalne „plaster miodu”, gruba linka), kolor (biała, w barwach
// klubu, dwukolorowa, biało-czerwona, czarna, sprana szara) i sposób napięcia (box na stelażu, trapez na wysięgnikach,
// „chmurka” — luźny worek, siatka na szpilkach w trawie). Specyfikację daje generator engine/osrodek/siatki.ts (DNA obiektu
// + szczebel albo wybór gracza na ekranie Murawa → Koszenie). Realia: przepisy gry (IFAB, Reguła 1) dopuszczają dowolny
// wzór i kolor siatki, byle nie przeszkadzała bramkarzowi — ale bez reklam i herbów na siatce.
// Wydajność: tekstury kafla 64×64 w pamięci podręcznej (jedna na komplet), ściany bramki jedną siatką trójkątów
// (UV w kaflach), tył osobno (PlaneGeometry 16×6 — falowanie od wiatru w pogodaSwiatlo/wiatr.ts i drganie po golu w Mecz3D).
import * as THREE from "three";
import type { Klub, StanGry } from "../../engine/types";
import { siatkaNaStadionie } from "../../engine/osrodek/stan";
import type { NapiecieSiatki, SiatkaSpec } from "../../engine/osrodek/siatki";

export type WzorSiatki = "kwadrat" | "romb" | "heks" | "gruba" | "pasy";
export interface SiatkaBramki {
  wzor: WzorSiatki; kolor: string; kolor2?: string; grubosc: number;
  /** sposób napięcia (brak = dawny box 2 m) */ napiecie?: NapiecieSiatki; glebGora?: number; glebDol?: number;
  wysiegniki?: "brak" | "rury" | "stelaz"; /** 0..1 — sprana, przybrudzona */ sprana?: number; /** oczko w cm */ oczko?: number;
}
export const NAZWA_SIATKI: Record<WzorSiatki, string> = { kwadrat: "kwadratowe oczka", romb: "rombowe oczka", heks: "heksagonalna (plaster miodu)", gruba: "gruba linka, duże oczka", pasy: "dwukolorowa w pasy" };

/** Spec z generatora (engine) → parametry rysunku. */
export function zeSpecyfikacji(sp: SiatkaSpec): SiatkaBramki {
  return { wzor: sp.wzor, kolor: sp.rgb, kolor2: sp.rgb2, grubosc: Math.max(1.3, Math.min(3.4, sp.lina * 0.55)), napiecie: sp.napiecie, glebGora: sp.glebGora, glebDol: sp.glebDol, wysiegniki: sp.wysiegniki, sprana: sp.sprana, oczko: sp.oczko };
}

/** Siatka dla stadionu klubu: gracz — jego wybór, reszta — z DNA obiektu i szczebla (engine/osrodek). */
export function siatkaDlaStadionu(s: StanGry | null, klub: Klub): SiatkaBramki {
  try { return zeSpecyfikacji(siatkaNaStadionie(s, klub.id, klub)); } catch { return { wzor: "kwadrat", kolor: "250,250,248", grubosc: 2 }; }
}

/** Siatka boiska treningowego z siatki klubu (wzór i kolor te same): „glowne” w elicie — identyczna jak na stadionie; „boczne” — starsza,
 *  bardziej sprana, na trapezie; „rury” — bramki z rur, siatka na szpilkach. 2.1.28: przywrócona (opis w scripts/stadion-baza/README.md). */
export function siatkaTreningowa(sk: SiatkaBramki, boisko: "glowne" | "boczne" | "rury", elita = false): SiatkaBramki {
  const spr = sk.sprana ?? 0;
  if (boisko === "glowne" && elita) return { ...sk };
  if (boisko === "rury") return { ...sk, grubosc: Math.min(sk.grubosc, 1.5), napiecie: "szpilki", glebGora: 0.4, glebDol: 1.4, wysiegniki: "brak", sprana: Math.max(0.5, Math.min(1, spr + 0.35)) };
  return { ...sk, grubosc: Math.min(sk.grubosc, 1.8), napiecie: "trapez", glebGora: 0.8, glebDol: 1.8, wysiegniki: "rury", sprana: Math.min(1, spr + (boisko === "glowne" ? 0.1 : 0.25)) };
}

/** Dawne API (los + szczebel + kolor klubu) — zostawione dla zgodności (np. baza treningowa, narzędzia). */
export function siatkaStadionu(los: () => number, poziom: number, kolorKlubu: string): SiatkaBramki {
  const r = los();
  if (poziom <= 2) { const wzor: WzorSiatki = r < 0.45 ? "heks" : r < 0.75 ? "kwadrat" : r < 0.9 ? "pasy" : "gruba"; return { wzor, kolor: los() < 0.6 ? "255,255,255" : kolorKlubu, kolor2: wzor === "pasy" ? kolorKlubu : undefined, grubosc: wzor === "gruba" ? 3 : 2 }; }
  if (poziom <= 5) return { wzor: r < 0.5 ? "kwadrat" : r < 0.75 ? "romb" : r < 0.9 ? "heks" : "gruba", kolor: los() < 0.75 ? "255,255,255" : kolorKlubu, grubosc: 1.8 };
  return { wzor: r < 0.6 ? "kwadrat" : "romb", kolor: los() < 0.7 ? "235,235,230" : "190,190,185", grubosc: 1.5 };
}

const _tex = new Map<string, THREE.CanvasTexture>();
/** Tekstura kafla siatki (64×64, powtarzalna) — wspólna dla wszystkich bramek z tym samym kompletem. */
export function teksturaSiatki(s: SiatkaBramki): THREE.CanvasTexture {
  const klucz = `${s.wzor}|${s.kolor}|${s.kolor2 ?? ""}|${s.grubosc}|${Math.round((s.sprana ?? 0) * 10)}`;
  const jest = _tex.get(klucz); if (jest) return jest;
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!;
  const alfa = 0.9 - (s.sprana ?? 0) * 0.25;
  const kol = (i: number) => `rgba(${s.kolor2 && Math.floor(i / 16) % 2 ? s.kolor2 : s.kolor},${alfa})`;
  x.lineWidth = s.grubosc; x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = `rgba(${s.kolor},${alfa})`;
  const l = (a: number, b: number, cc: number, d: number) => { x.beginPath(); x.moveTo(a, b); x.lineTo(cc, d); x.stroke(); };
  if (s.wzor === "kwadrat" || s.wzor === "gruba" || s.wzor === "pasy") {
    const k = s.wzor === "gruba" ? 32 : 16; // kafel 64 px = 4 oczka (gruba: 2)
    for (let i = 0; i <= 64; i += k) { x.strokeStyle = kol(i); l(i, 0, i, 64); } // pionowe linki — co druga para w drugim kolorze (pasy)
    x.strokeStyle = `rgba(${s.kolor},${alfa})`; for (let i = 0; i <= 64; i += k) l(0, i, 64, i);
    if (s.wzor === "gruba") { x.fillStyle = `rgba(${s.kolor},${alfa})`; for (let i = 0; i <= 64; i += k) for (let j = 0; j <= 64; j += k) { x.beginPath(); x.arc(i, j, s.grubosc * 0.9, 0, Math.PI * 2); x.fill(); } } // węzły grubej linki
  } else if (s.wzor === "romb") {
    for (let i = -64; i <= 128; i += 16) { x.strokeStyle = kol(i + 64); l(i, 0, i + 64, 64); x.strokeStyle = `rgba(${s.kolor},${alfa})`; l(i, 0, i - 64, 64); }
  } else { // heks: 4 kolumny co 16 px (√3·Rx) i 4 rzędy co 16 px (1,5·Ry), co drugi rząd przesunięty — kafel się powtarza
    const Rx = 16 / Math.sqrt(3), Ry = 16 / 1.5;
    const hex = (cx: number, cy: number) => { x.beginPath(); for (let k = 0; k < 6; k++) { const a = (Math.PI / 3) * k + Math.PI / 6; const px = cx + Rx * Math.cos(a), py = cy + Ry * Math.sin(a); if (k) x.lineTo(px, py); else x.moveTo(px, py); } x.closePath(); x.stroke(); };
    for (let row = -1; row <= 5; row++) { x.strokeStyle = kol(row * 16 + 16); for (let col = -1; col <= 5; col++) hex(col * 16 + (((row % 2) + 2) % 2 ? 8 : 0), row * 16); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  _tex.set(klucz, t); return t;
}

/** Rozmiar kafla tekstury w metrach (4 oczka; gruba — 2). */
const kafel = (s: SiatkaBramki) => ((s.wzor === "gruba" ? 2 : 4) * (s.oczko ?? (s.wzor === "gruba" ? 14 : 10))) / 100;

/**
 * Dokłada siatkę do grupy bramki (słupki w x = 0, bramka wzdłuż z, siatka w stronę `strona`·x).
 * Tył: Mesh „siatka” (PlaneGeometry 16×6, uv 0..1, płaski — wiatr i drganie po golu), boki i dach: jedna siatka trójkątów.
 */
export function siatkaNaBramke(g: THREE.Group, sb: SiatkaBramki, strona: -1 | 1, W = 7.32, H = 2.44, o: { lekka?: boolean } = {}): void {
  const nap = sb.napiecie ?? "box", Dg = sb.glebGora ?? 2, Dd = sb.glebDol ?? 2;
  const tex = teksturaSiatki(sb), K = kafel(sb);
  const matScian = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.02 });
  // ——— tył: od poprzeczki (głęb. Dg na wys. H) do ziemi (głęb. Dd) — płaszczyzna pochylona; chmurka — wybrzuszona
  const dx = Dd - Dg, dl = Math.hypot(dx, H);
  const tyl = new THREE.PlaneGeometry(W, dl, 16, nap === "chmurka" ? 8 : 6);
  if (nap === "chmurka") { const P = tyl.attributes.position as THREE.BufferAttribute, uv = tyl.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const u = uv.getX(i), v = uv.getY(i); P.setZ(i, Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.45 + (1 - v) * 0.1 * Math.sin(u * Math.PI)); } P.needsUpdate = true; tyl.computeVertexNormals(); }
  const tt = tex.clone(); tt.repeat.set(W / K, dl / K); tt.needsUpdate = true;
  const tylM = new THREE.Mesh(tyl, new THREE.MeshBasicMaterial({ map: tt, transparent: true, side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.02 }));
  tylM.name = "siatka";
  // obrót: płaszczyzna XY → szerokość wzdłuż z, nachylona o kąt od pionu; normalna (lokalne +z) na zewnątrz boiska
  const kat = Math.atan2(dx, H);
  const piv = new THREE.Group(); piv.position.set((Dg + dx / 2) * strona, H / 2, 0); piv.rotation.y = strona > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(piv);
  tylM.rotation.x = -kat; piv.add(tylM);
  // ——— boki (trapezy) i dach (prostokąt Dg × W): jedna geometria, UV w kaflach
  const pos: number[] = [], uvs: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[], dach = false) => { // a-b-c-d w kolejności obwodu; UV z rzutu na płaszczyznę ściany
    // dach: rzut na płaszczyznę XZ (wszystkie jego wierzchołki mają |z| = W/2 — test po z dawał stałe v i pełną „płytę” zamiast oczek)
    for (const p of [a, b, c, a, c, d]) { pos.push(...p); const t = !dach ? [Math.abs(p[0]) / K, p[1] / K] : [p[2] / K, Math.abs(p[0]) / K]; uvs.push(...t); }
  };
  for (const z of [-W / 2, W / 2]) quad([0, 0, z], [Dd * strona, 0, z], [Dg * strona, H, z], [0, H, z]);
  if (Dg > 0.05) quad([0, H, -W / 2], [Dg * strona, H, -W / 2], [Dg * strona, H, W / 2], [0, H, W / 2], true);
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  const sciany = new THREE.Mesh(geo, matScian); sciany.name = "siatkaBoki"; g.add(sciany);
  // ——— stelaż / wysięgniki
  if (sb.wysiegniki && sb.wysiegniki !== "brak" && !o.lekka) {
    const mat = new THREE.MeshStandardMaterial({ color: sb.wysiegniki === "stelaz" ? 0xe9ecef : 0xd8dbdf, roughness: 0.45, metalness: 0.5 });
    const rura = (a: THREE.Vector3, b: THREE.Vector3, r = 0.022) => { const L = a.distanceTo(b); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 6), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); };
    for (const z of [-W / 2, W / 2]) {
      if (sb.wysiegniki === "stelaz") { rura(new THREE.Vector3(Dd * strona, 0, z), new THREE.Vector3(Dg * strona, H, z)); rura(new THREE.Vector3(0, H, z), new THREE.Vector3(Dg * strona, H, z)); rura(new THREE.Vector3(0, 0.02, z), new THREE.Vector3(Dd * strona, 0.02, z)); }
      else { // wygięty wysięgnik: od poprzeczki łukiem do ziemi za bramką (3 odcinki)
        const p0 = new THREE.Vector3(0, H, z), p1 = new THREE.Vector3(Dg * 0.8 * strona, H * 0.95, z), p2 = new THREE.Vector3((Dd * 0.85) * strona, H * 0.5, z), p3 = new THREE.Vector3(Dd * strona, 0, z);
        rura(p0, p1); rura(p1, p2); rura(p2, p3); rura(new THREE.Vector3(0, 0.02, z), p3, 0.018);
      }
    }
    if (sb.wysiegniki === "stelaz") { rura(new THREE.Vector3(Dg * strona, H, -W / 2), new THREE.Vector3(Dg * strona, H, W / 2)); rura(new THREE.Vector3(Dd * strona, 0.02, -W / 2), new THREE.Vector3(Dd * strona, 0.02, W / 2)); }
  }
  if (nap === "szpilki" && !o.lekka) { // szpilki wbite w trawę wzdłuż dolnej krawędzi
    const n = 9, im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 4), new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.6, roughness: 0.4 }), n);
    const m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { m.makeRotationZ(0.35 * strona).setPosition(Dd * strona, 0.05, -W / 2 + (i / (n - 1)) * W); im.setMatrixAt(i, m); } g.add(im);
  }
  g.userData.siatka = { napiecie: nap, glebGora: Dg, glebDol: Dd }; // hak dla fizyki piłki (Mecz3D/fizykaPilki): kształt siatki
}
