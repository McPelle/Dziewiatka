// Sceny 3D paska nagłówka kariery — każda zakładka ma własną, małą scenę związaną z treścią:
//   pulpit → boisko klubu z flagą w barwach i masztami jupiterów (niebo pory dnia),
//   skład → szatnia: szafki, koszulki z numerami i nazwiskami zawodników na wieszakach, ławka,
//   tabela → tablica LED z czołówką tabeli (Twój klub podświetlony barwą),
//   mecze → wyjście z tunelu na murawę (piłka na linii, bramka w głębi),
//   transfery → sala negocjacji: stół, umowa z długopisem, szklanki z wodą, laptop,
//   więcej → gabinet prezesa: biurko, sejf, wykres finansów na ścianie, flaga klubu.
// Budżet: ≤ ~60 wywołań rysowania, materiały Lambert, tekstury z canvasu 512 px, bez cieni. Kamera to funkcja czasu.
import * as THREE from "three";

export type IdSceny = "pulpit" | "sklad" | "tabela" | "mecze" | "transfery" | "wiecej";
export interface DaneSceny {
  k1: string; k2: string; klub: string; skrot: string;
  niebo: [string, string]; noc: boolean;
  koszulki: { numer: number; nazwisko: string }[];
  tabela: { poz: number; nazwa: string; pkt: number; moj: boolean; /** P6: kolor strefy (awans, puchary, spadek) */ strefa?: string }[]; liga: string;
  finanse: number[]; // ostatnie salda (do wykresu w gabinecie prezesa); mniej niż 2 → sama kwota w kasie
  kasa: string;
}
export interface ScenaNaglowka { scena: THREE.Scene; kamera: (cam: THREE.PerspectiveCamera, t: number) => void; aktualizuj: (t: number) => void }

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
function plotno(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!]; }
function tex(c: HTMLCanvasElement) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t; }
const jasny = (h: string) => { const n = parseInt(h.replace("#", "").padEnd(6, "0").slice(0, 6), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150; };

function niebo(d: DaneSceny): THREE.Texture {
  const [c, g] = plotno(4, 128); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, d.niebo[0]); gr.addColorStop(1, d.niebo[1]); g.fillStyle = gr; g.fillRect(0, 0, 4, 128); return tex(c);
}

/** Koszulka na wieszaku: sylwetka w barwach klubu, wykończenie w drugiej barwie, numer i nazwisko na plecach. */
function koszulka(d: DaneSceny, numer: number, nazwisko: string): THREE.Texture {
  const [c, g] = plotno(256, 300);
  g.fillStyle = d.k1; g.beginPath();
  g.moveTo(70, 20); g.quadraticCurveTo(128, 46, 186, 20); g.lineTo(250, 62); g.lineTo(222, 118); g.lineTo(196, 104); g.lineTo(198, 292); g.lineTo(58, 292); g.lineTo(60, 104); g.lineTo(34, 118); g.lineTo(6, 62); g.closePath(); g.fill();
  g.strokeStyle = d.k2; g.lineWidth = 8; g.stroke();
  g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(58, 240, 140, 52); // fałda
  const kol = jasny(d.k1) ? "#111" : "#fff";
  g.fillStyle = kol; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `800 24px ${FONT}`; g.fillText(nazwisko.toUpperCase().slice(0, 11), 128, 92);
  g.font = `900 112px ${FONT}`; g.lineWidth = 6; g.strokeStyle = d.k2; g.strokeText(String(numer), 128, 182); g.fillText(String(numer), 128, 182);
  return tex(c);
}

function tablicaLED(d: DaneSceny): THREE.Texture {
  const [c, g] = plotno(512, 256);
  g.fillStyle = "#05070b"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = d.k1; g.fillRect(0, 0, 512, 40); g.fillStyle = jasny(d.k1) ? "#111" : "#fff"; g.font = `800 20px ${FONT}`; g.textBaseline = "middle"; g.fillText(d.liga.toUpperCase().slice(0, 34), 14, 21);
  d.tabela.slice(0, 6).forEach((w, i) => {
    const y = 52 + i * 33;
    if (w.moj) { g.fillStyle = d.k1; g.globalAlpha = 0.45; g.fillRect(6, y - 2, 500, 30); g.globalAlpha = 1; }
    if (w.strefa) { g.fillStyle = w.strefa; g.fillRect(6, y, 5, 26); } // P6: strefa miejsca jak w tabeli
    g.fillStyle = w.strefa ?? "#ffcf3f"; g.font = `800 20px ${FONT}`; g.fillText(`${w.poz}.`, 18, y + 14);
    // P6: pełna nazwa — czcionka zwęża się, zamiast ucinać („Jagiellonia Białystok”, „Bruk-Bet Termalica Nieciecza”)
    let px = 20; g.font = `800 ${px}px ${FONT}`; while (px > 12 && g.measureText(w.nazwa).width > 380) { px--; g.font = `800 ${px}px ${FONT}`; }
    g.fillStyle = "#f2f5f8"; g.fillText(w.nazwa, 58, y + 14); g.font = `800 20px ${FONT}`;
    g.textAlign = "right"; g.fillStyle = "#7df59a"; g.fillText(String(w.pkt), 496, y + 14); g.textAlign = "left";
  });
  // siatka diod LED
  g.fillStyle = "rgba(0,0,0,0.35)"; for (let x = 0; x < 512; x += 4) g.fillRect(x, 0, 1, 256); for (let y = 0; y < 256; y += 4) g.fillRect(0, y, 512, 1);
  return tex(c);
}

function umowa(d: DaneSceny): THREE.Texture {
  const [c, g] = plotno(256, 340);
  g.fillStyle = "#f7f4ec"; g.fillRect(0, 0, 256, 340); g.fillStyle = d.k1; g.fillRect(0, 0, 256, 10);
  g.fillStyle = "#222"; g.font = `900 17px ${FONT}`; g.textAlign = "center"; g.fillText("UMOWA TRANSFEROWA", 128, 42);
  g.font = `600 11px ${FONT}`; g.fillText(d.klub.slice(0, 30), 128, 62);
  g.fillStyle = "rgba(0,0,0,0.35)"; for (let i = 0; i < 12; i++) g.fillRect(24, 86 + i * 15, 208 - (i % 3) * 30, 3);
  g.strokeStyle = "#1a3fb0"; g.lineWidth = 2; g.beginPath(); g.moveTo(140, 300); g.bezierCurveTo(160, 280, 175, 312, 196, 292); g.bezierCurveTo(205, 286, 214, 300, 228, 294); g.stroke(); // podpis
  g.fillStyle = "#555"; g.fillRect(24, 304, 90, 1); g.fillRect(140, 304, 90, 1);
  return tex(c);
}

function wykres(d: DaneSceny): THREE.Texture {
  const [c, g] = plotno(384, 256);
  g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 384, 256); g.fillStyle = "#333"; g.font = `800 18px ${FONT}`; g.fillText("FINANSE KLUBU", 16, 28);
  if (d.finanse.length < 2) { g.fillStyle = "#555"; g.font = `700 16px ${FONT}`; g.fillText("W kasie klubu:", 16, 90); g.fillStyle = "#1f6b3a"; g.font = `900 40px ${FONT}`; g.fillText(d.kasa, 16, 150); return tex(c); }
  const v = d.finanse.slice(-8); const mx = Math.max(...v.map(Math.abs), 1);
  v.forEach((x, i) => { const h = (Math.abs(x) / mx) * 170; g.fillStyle = x >= 0 ? "#2e8b57" : "#c62828"; g.fillRect(24 + i * 44, 230 - h, 30, h); });
  g.strokeStyle = "#555"; g.lineWidth = 2; g.beginPath(); g.moveTo(16, 231); g.lineTo(370, 231); g.stroke();
  return tex(c);
}

export function zbudujScene(id: IdSceny, d: DaneSceny): ScenaNaglowka {
  const sc = new THREE.Scene();
  const mat = new Map<string, THREE.MeshLambertMaterial>();
  const M = (k: number | string, e?: number | string) => { const key = `${k}|${e ?? ""}`; let m = mat.get(key); if (!m) { m = new THREE.MeshLambertMaterial({ color: k, emissive: e ?? 0 }); mat.set(key, m); } return m; };
  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const box = (w: number, h: number, g: number, k: number | string, x: number, y: number, z: number, e?: number | string) => { const m = new THREE.Mesh(BOX, M(k, e)); m.scale.set(w, h, g); m.position.set(x, y, z); sc.add(m); return m; };
  const plaszcz = (w: number, h: number, t: THREE.Texture, x: number, y: number, z: number, swieci = false) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), swieci ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.05 })); m.position.set(x, y, z); sc.add(m); return m; };
  const wnetrze = (kolor: number, sila = 1) => { sc.add(new THREE.HemisphereLight(0xfff1dd, 0x2a2018, 0.9 * sila)); const l = new THREE.PointLight(kolor, 2.2 * sila, 14, 1.4); l.position.set(0, 3, 3); sc.add(l); };
  let anim: (t: number) => void = () => undefined;
  let kam: ScenaNaglowka["kamera"] = (c, t) => { c.position.set(Math.sin(t * 0.1) * 0.4, 1.6, 6); c.lookAt(0, 1.4, 0); };

  if (id === "pulpit" || id === "mecze") {
    sc.background = niebo(d);
    sc.add(new THREE.HemisphereLight(d.noc ? 0x8da0d8 : 0xffffff, 0x2a4a22, d.noc ? 0.7 : 1.3));
    const sl = new THREE.DirectionalLight(d.noc ? 0xfff4dd : 0xfff2d6, d.noc ? 0.9 : 1.6); sl.position.set(5, 8, 6); sc.add(sl);
    // murawa w pasy koszenia
    const [mc, mg] = plotno(256, 256); for (let i = 0; i < 8; i++) { mg.fillStyle = i % 2 ? "#2f8a45" : "#287a3c"; mg.fillRect(i * 32, 0, 32, 256); }
    mg.fillStyle = "rgba(255,255,255,0.9)"; mg.fillRect(0, 126, 256, 3);
    const mt = tex(mc); mt.wrapS = mt.wrapT = THREE.RepeatWrapping; mt.repeat.set(6, 3);
    const mur = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshLambertMaterial({ map: mt })); mur.rotation.x = -Math.PI / 2; sc.add(mur);
    // bramka w głębi i piłka
    const bramka = (x: number, z: number) => { box(0.12, 2.44, 0.12, 0xffffff, x - 3.66, 1.22, z); box(0.12, 2.44, 0.12, 0xffffff, x + 3.66, 1.22, z); box(7.44, 0.12, 0.12, 0xffffff, x, 2.44, z); };
    bramka(0, -14);
    const pilka = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), M(0xf4f4f4)); pilka.position.set(1.2, 0.22, 1.5); sc.add(pilka);
    // maszty jupiterów (po zmroku świecą)
    for (const x of [-16, 16]) { box(0.35, 14, 0.35, 0x9aa0a6, x, 7, -12); box(3, 1.4, 0.3, 0xdddddd, x, 14.4, -12, d.noc ? 0xfff2c8 : 0); }
    // flaga klubu na maszcie — łopocze (wierzchołki liczone na CPU, 12×6 segmentów)
    box(0.08, 6, 0.08, 0xcfd3d6, -6, 3, -4);
    const [fc, fg] = plotno(128, 64); fg.fillStyle = d.k1; fg.fillRect(0, 0, 128, 32); fg.fillStyle = d.k2; fg.fillRect(0, 32, 128, 32);
    const flGeo = new THREE.PlaneGeometry(2.4, 1.2, 12, 6); const flaga = new THREE.Mesh(flGeo, new THREE.MeshLambertMaterial({ map: tex(fc), side: THREE.DoubleSide })); flaga.position.set(-4.8, 5.3, -4); sc.add(flaga);
    const baza = (flGeo.getAttribute("position").array as Float32Array).slice();
    anim = (t) => { const p = flGeo.getAttribute("position") as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = baza[i * 3] + 1.2; p.setZ(i, Math.sin(x * 2.4 - t * 4) * 0.12 * x); } p.needsUpdate = true; flGeo.computeVertexNormals(); pilka.rotation.z = -t * 0.3; };
    if (id === "mecze") {
      // wyjście z tunelu: ciemne ściany po bokach kadru, kamera na wysokości oczu idzie w stronę murawy
      for (const x of [-2.4, 2.4]) box(0.3, 3.2, 8, 0x1b1f26, x, 1.6, 9);
      box(5.2, 0.3, 8, 0x14171c, 0, 3.3, 9);
      kam = (c, t) => { const u = (Math.sin(t * 0.12) + 1) / 2; c.position.set(Math.sin(t * 0.3) * 0.15, 1.65, 11 - u * 5); c.lookAt(0, 1.3, -10); };
    } else kam = (c, t) => { c.position.set(-2 + Math.sin(t * 0.08) * 3, 2.2, 9); c.lookAt(-1 + Math.sin(t * 0.08) * 2, 2.4, -6); };
  } else if (id === "sklad") {
    sc.background = new THREE.Color(0x15110d); wnetrze(0xffe1b0);
    box(16, 4, 0.1, 0x3a3f46, 0, 2, -1.2); // ściana
    for (let i = -3; i <= 3; i++) { box(1.9, 3.2, 0.5, i % 2 ? 0x6b4a2e : 0x5e4128, i * 2, 1.9, -0.9); box(1.7, 0.06, 0.4, 0xb8bcc0, i * 2, 3.2, -0.6); } // szafki + drążki
    const lista = d.koszulki.length ? d.koszulki : [1, 4, 5, 8, 9, 10, 11].map((n) => ({ numer: n, nazwisko: "" }));
    lista.slice(0, 7).forEach((k, i) => { const m = plaszcz(1.5, 1.76, koszulka(d, k.numer, k.nazwisko), (i - 3) * 2, 2.25, -0.55); m.rotation.y = (i % 2 ? 1 : -1) * 0.04; });
    box(14, 0.12, 0.7, 0x8a6238, 0, 0.55, 0.6); for (const x of [-6, 0, 6]) box(0.12, 0.5, 0.5, 0x4a3420, x, 0.27, 0.6); // ławka
    // ręcznik i korki na ławce
    box(0.8, 0.06, 0.5, d.k2, -2.5, 0.64, 0.6); box(0.35, 0.18, 0.15, 0x1b1b1b, 1.5, 0.7, 0.55); box(0.35, 0.18, 0.15, 0x1b1b1b, 1.9, 0.7, 0.55);
    kam = (c, t) => { c.position.set(Math.sin(t * 0.07) * 3.2, 1.9, 5.2); c.lookAt(Math.sin(t * 0.07) * 2.6, 1.9, -0.5); };
  } else if (id === "tabela") {
    sc.background = new THREE.Color(0x07090d); sc.add(new THREE.HemisphereLight(0x8899bb, 0x111111, 0.5));
    box(9.2, 4.8, 0.3, 0x111418, 0, 2.6, -0.3); // obudowa
    plaszcz(8.8, 4.4, tablicaLED(d), 0, 2.6, -0.12, true);
    for (const x of [-3, 3]) { const s = new THREE.SpotLight(0xfff2d6, 18, 14, 0.5, 0.6); s.position.set(x, 6, 4); s.target.position.set(x * 0.5, 2.5, 0); sc.add(s, s.target); }
    // P10: kamera przesunięta w lewo — tablica stoi w PRAWEJ części paska (pod przyciskami), nie za nazwą klubu po lewej
    kam = (c, t) => { const x = -3.6 + Math.sin(t * 0.09) * 0.8; c.position.set(x, 2.7, 6.6 - Math.sin(t * 0.05) * 0.6); c.lookAt(x, 2.6, 0); };
  } else if (id === "transfery") {
    sc.background = new THREE.Color(0x1a1714); wnetrze(0xfff0d8);
    box(14, 5, 0.1, 0xcfc6b5, 0, 2.5, -2.5); for (let i = 0; i < 9; i++) box(3.4, 0.05, 0.05, 0xe8e2d6, 3.6, 1.2 + i * 0.25, -2.42); // żaluzje
    box(6, 0.12, 2.6, 0x3b2a1d, 0, 1.0, 0); for (const [x, z] of [[-2.7, -1.1], [2.7, -1.1], [-2.7, 1.1], [2.7, 1.1]]) box(0.12, 1.0, 0.12, 0x2a1d13, x, 0.5, z);
    const u = plaszcz(0.9, 1.2, umowa(d), -0.4, 1.065, 0.3); u.rotation.x = -Math.PI / 2; u.rotation.z = 0.12;
    const dl = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8), M(0x111111)); dl.rotation.z = Math.PI / 2; dl.rotation.y = 0.5; dl.position.set(0.25, 1.09, 0.45); sc.add(dl);
    const szkl = new THREE.MeshLambertMaterial({ color: 0xd8ecff, transparent: true, opacity: 0.45 });
    for (const x of [-1.8, 1.9]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.3, 14), szkl); s.position.set(x, 1.21, -0.3); sc.add(s); }
    box(1.1, 0.04, 0.75, 0x2a2d31, 1.4, 1.08, 0.2); const ekr = box(1.1, 0.7, 0.04, 0x0d0f12, 1.4, 1.43, -0.17, d.k1); ekr.rotation.x = -0.25; // laptop z ekranem w barwie klubu
    for (const x of [-2.2, 2.2]) { box(0.9, 0.1, 0.9, 0x1d1d1d, x, 0.6, 1.7); box(0.9, 1, 0.1, 0x1d1d1d, x, 1.1, 2.1); }
    kam = (c, t) => { const a = 0.35 + Math.sin(t * 0.08) * 0.35; c.position.set(Math.sin(a) * 4.5, 3.0, Math.cos(a) * 4.5); c.lookAt(0, 1.1, 0); };
  } else {
    sc.background = new THREE.Color(0x16120e); wnetrze(0xffe6c0);
    box(14, 5, 0.1, 0x5a3d2a, 0, 2.5, -2.5); // boazeria
    plaszcz(2.6, 1.7, wykres(d), -2.6, 2.6, -2.42);
    const [fc, fg] = plotno(64, 128); fg.fillStyle = d.k1; fg.fillRect(0, 0, 32, 128); fg.fillStyle = d.k2; fg.fillRect(32, 0, 32, 128);
    plaszcz(0.9, 1.8, tex(fc), 1.2, 2.6, -2.4); box(0.05, 3.2, 0.05, 0xc9a227, 1.65, 1.6, -2.3);
    box(4.2, 0.14, 1.8, 0x3a2412, 0.2, 1.0, 0); box(4.0, 0.9, 0.08, 0x2e1c0e, 0.2, 0.5, 0.85); // biurko
    box(1.1, 1.3, 1.0, 0x2f3338, 3.4, 0.65, -1.6); const pok = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 20), M(0xb9bec4)); pok.rotation.x = Math.PI / 2; pok.position.set(3.4, 0.8, -1.08); sc.add(pok); // sejf z pokrętłem
    box(0.5, 0.04, 0.35, 0xf2efe6, -0.3, 1.09, 0.1); box(0.25, 0.25, 0.25, 0xd4a72c, 1.1, 1.2, -0.2); // dokumenty, pucharek
    kam = (c, t) => { c.position.set(Math.sin(t * 0.07) * 1.8, 2.3, 5.5); c.lookAt(Math.sin(t * 0.07) * 1.0, 2.0, -1); };
  }
  return { scena: sc, kamera: kam, aktualizuj: (t) => anim(t) };
}
