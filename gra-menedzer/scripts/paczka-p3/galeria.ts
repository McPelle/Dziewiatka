// Galeria paczki P3 (podgląd do zrzutów, bez builda gry): naszywki Superpucharu UEFA i debiutu LM, opis finału, STS PP,
// emblemat Superpucharu UEFA i trofea z projektów (engine/projektyTrofeow → ui/three/trofeumProceduralne).
// Budowa: node scripts/paczka-p3/buduj_galerie.mjs <katalog>  (esbuild, jak scripts/oprawa-tv)
import * as THREE from "three";
import { naszywkaMeczu, mapaOznaczenDlaGalerii } from "./galeriaDane";
import { obrazEmblematu } from "../../src/ui/naszywkiObraz";
import { uriEmblematuSuperpucharuUefa } from "../../src/engine/superpucharUefa/emblemat";
import { zbuduj } from "../../src/ui/three/trofeumProceduralne";
import { projektTrofeum, kluczeProjektow } from "../../src/engine/projektyTrofeow";

const tryb = new URLSearchParams(location.search).get("t") ?? "naszywki";
const root = document.getElementById("root")!;
document.body.style.cssText = "margin:0;background:#0b1420;color:#e8eef7;font-family:system-ui,sans-serif";

function karta(tytul: string, uri: string, h = 110, tlo = "#f4f6f9") {
  const d = document.createElement("div"); d.style.cssText = `display:inline-flex;flex-direction:column;align-items:center;gap:8px;margin:10px;padding:14px;border-radius:12px;background:#132033;width:230px;vertical-align:top`;
  const b = document.createElement("div"); b.style.cssText = `background:${tlo};border-radius:10px;padding:14px;display:flex;align-items:center;justify-content:center;width:200px;height:${h + 10}px`;
  const i = document.createElement("img"); i.src = uri; i.style.cssText = `max-height:${h}px;max-width:196px`; b.appendChild(i);
  const t = document.createElement("div"); t.textContent = tytul; t.style.cssText = "font-size:12px;text-align:center;line-height:1.35;color:#c9d6e8";
  d.append(b, t); root.appendChild(d);
}
function naglowek(t: string) { const h = document.createElement("h2"); h.textContent = t; h.style.cssText = "margin:18px 12px 4px;font-size:17px;color:#f14d04"; root.appendChild(h); }

if (tryb === "naszywki") {
  naglowek("Superpuchar UEFA — prawy rękaw (art. 30.01–30.02)");
  for (const [t, n] of naszywkaMeczu()) { const o = obrazEmblematu(n.emblemat); if (o) karta(t, o.uri, n.miejsce === "piersNadHerbem" ? 60 : 110, n.miejsce === "piersNadHerbem" ? "#0e2a66" : "#f4f6f9"); }
  naglowek("Emblemat Superpucharu UEFA (oprawa TV, stadion)");
  karta("Emblemat gry — Superpuchar UEFA 2026", uriEmblematuSuperpucharuUefa(2026).uri, 120, "#0b1420");
  naglowek("Mapa oznaczeń A–E (liczba pozycji)");
  const p = document.createElement("pre"); p.textContent = mapaOznaczenDlaGalerii(); p.style.cssText = "margin:8px 14px;font-size:12px;color:#c9d6e8"; root.appendChild(p);
} else {
  const klucze = tryb === "trofea" ? ["spuefa", "ppwoj:LOD", "ppwoj:MAZ", "ppwoj:WLKP", "ppwoj:LUBL", "ppwoj:PKR", "ppwoj:SWK", "liga:SLA:IV", "liga:MZPN:OKR", "liga:POM:A", "liga:DOL:B", "liga:LOD:C"] : kluczeProjektow().filter((k) => k.endsWith(":IV") || k.startsWith("ppokreg"));
  const W = 1600, kol = 6, rz = Math.ceil(klucze.length / kol), H = rz * 300;
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
  root.appendChild(r.domElement);
  const pm = new THREE.PMREMGenerator(r); const env = new THREE.Scene(); env.background = new THREE.Color(0x8899aa);
  const sw = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide })); env.add(sw);
  const ga = new THREE.Mesh(new THREE.BoxGeometry(2, 0.2, 2), new THREE.MeshBasicMaterial({ color: 0x223355 })); ga.position.y = 4; env.add(ga);
  const envMap = pm.fromScene(env, 0.04).texture;
  r.setScissorTest(true);
  klucze.forEach((k, i) => {
    const sc = new THREE.Scene(); sc.environment = envMap; sc.background = new THREE.Color(0x101c2e);
    sc.add(new THREE.HemisphereLight(0xffffff, 0x223344, 0.8)); const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(1.5, 2.5, 2); sc.add(dl);
    const p = projektTrofeum(k)!; const o = zbuduj(p); sc.add(o);
    const cam = new THREE.PerspectiveCamera(30, (W / kol) / 300, 0.01, 20); const h = p.wysokosc; cam.position.set(0, h * 0.62, h * 2.6); cam.lookAt(0, h * 0.46, 0);
    const x = (i % kol) * (W / kol), y = H - (Math.floor(i / kol) + 1) * 300;
    r.setViewport(x, y, W / kol, 300); r.setScissor(x, y, W / kol, 300); r.render(sc, cam);
    const l = document.createElement("div"); l.textContent = p.nazwa; l.style.cssText = `position:absolute;left:${x + 6}px;top:${(Math.floor(i / kol)) * 300 + 270}px;width:${W / kol - 12}px;font-size:11px;text-align:center;color:#d8e2f0`;
    root.appendChild(l);
  });
  root.style.position = "relative";
  (window as unknown as { gotowe: boolean }).gotowe = true;
}

