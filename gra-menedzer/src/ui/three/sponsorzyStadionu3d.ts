// SPONSORZY WIDOCZNI NA STADIONIE (3D) — po podpisaniu umowy (s.sponsorzy klubu gracza, umowa ważna w bieżącym sezonie).
// Uzupełnia bandy reklamowe (stadion3d.ts → bandy) o nośniki, które w polskiej piłce widać na każdym obiekcie od II ligi wzwyż:
//   • sponsor stadionowy / tytularny (naming rights, np. „… Arena”): wielki napis z logo na krawędzi dachu trybuny głównej
//     i pylon z logo przy wejściu (nazwa obiektu w barwach sponsora),
//   • sponsor trybuny („trybuna im./sponsora”): logo na elewacji trybuny naprzeciw głównej,
//   • sponsor główny: maty perspektywiczne „3D” na trawie obok bramek (z kamery głównej wyglądają jak stojące bandy;
//     stoją za linią bramkową, poza polem gry — jak w Ekstraklasie i pucharach UEFA), tylko szczebel centralny,
//   • ścianka sponsorska (flash interview / strefa wywiadów) przy wyjściu z tunelu: kafelki logo wszystkich partnerów,
//   • sponsor telebimu: logo na belce nad tablicą (tu: osobna tablica-logo przy narożniku trybuny głównej).
// Zasady rozmieszczenia (Regulamin rozgrywek PZPN / przepisy gry IFAB, Reguła 1): reklama nie może wchodzić na pole gry ani
// przeszkadzać zawodnikom i sędziom; maty leżą płasko za linią bramkową, ≥ 1 m od siatki; ściany i pylony poza strefą boiska.
// Logo: logoSponsora (znak + krój z DNA nazwy, przezroczyste tło) — to samo, co na koszulkach, bandach i ekranie sponsorów.
import * as THREE from "three";
import type { Klub, StanGry } from "../../engine/types";
import type { ObrysTrybuny } from "./stadion3d";
import { logoSponsora } from "../logoSponsora";
import { DL, SZ } from "./trybuny3d";

export interface NosnikReklamy { rodzaj: "dach" | "pylon" | "elewacja" | "mata" | "scianka" | "telebim"; sponsor: string }

/** Kto i gdzie (czysta logika — testowalna bez WebGL). */
export function planReklamStadionu(s: StanGry | null, klub: Klub): NosnikReklamy[] {
  if (!s || s.mojKlub !== klub.id) return [];
  const aktywne = (s.sponsorzy ?? []).filter((x) => (x.sezonDo ?? 0) >= (s.sezon ?? 0));
  const typ = (...t: string[]) => aktywne.find((x) => t.includes(x.typ));
  const out: NosnikReklamy[] = [];
  const naming = typ("stadionowy", "tytularny"); if (naming) { out.push({ rodzaj: "dach", sponsor: naming.nazwa }); out.push({ rodzaj: "pylon", sponsor: naming.nazwa }); }
  const tryb = typ("trybuna"); if (tryb) out.push({ rodzaj: "elewacja", sponsor: tryb.nazwa });
  const gl = typ("glowny"); if (gl && klub.poziom <= 3) out.push({ rodzaj: "mata", sponsor: gl.nazwa });
  const tel = typ("telebim"); if (tel) out.push({ rodzaj: "telebim", sponsor: tel.nazwa });
  if (aktywne.length >= 2 && klub.poziom <= 4) out.push({ rodzaj: "scianka", sponsor: aktywne.map((x) => x.nazwa).slice(0, 6).join("|") });
  return out;
}

/** Tekstura z logo (SVG → canvas, przezroczyste tło). Rysowana asynchronicznie; do tego czasu — sam napis. */
function teksturaLogo(nazwy: string[], w: number, h: number, tlo: string | null, kafelki = false): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d")!;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const tloRys = () => { x.clearRect(0, 0, w, h); if (tlo) { x.fillStyle = tlo; x.fillRect(0, 0, w, h); } };
  tloRys(); x.fillStyle = tlo ? "#ffffff" : "#f4f4f0"; x.font = `bold ${Math.round(h * (kafelki ? 0.12 : 0.5))}px sans-serif`; x.textAlign = "center"; x.textBaseline = "middle";
  if (!kafelki) x.fillText(nazwy[0].toUpperCase(), w / 2, h / 2);
  if (typeof Image === "undefined") return t;
  const obrazy: (HTMLImageElement | null)[] = nazwy.map(() => null); let gotowe = 0;
  const rysuj = () => {
    tloRys();
    if (!kafelki) { const im = obrazy[0], L = logoSponsora(nazwy[0], { uklad: "poziomy" }); if (im) { const sk = Math.min((w * 0.94) / L.w, (h * 0.86) / L.h); x.drawImage(im, (w - L.w * sk) / 2, (h - L.h * sk) / 2, L.w * sk, L.h * sk); } }
    else { const kol = 3, rz = 4, cw = w / kol, ch = h / rz; for (let r = 0; r < rz; r++) for (let k = 0; k < kol; k++) { const i = (r * kol + k + (r % 2)) % nazwy.length, im = obrazy[i]; if (!im) continue; const L = logoSponsora(nazwy[i], { uklad: "poziomy" }), sk = Math.min((cw * 0.8) / L.w, (ch * 0.6) / L.h); x.drawImage(im, k * cw + (cw - L.w * sk) / 2, r * ch + (ch - L.h * sk) / 2, L.w * sk, L.h * sk); } }
    t.needsUpdate = true;
  };
  nazwy.forEach((n, i) => { const im = new Image(); im.onload = () => { obrazy[i] = im; if (++gotowe === nazwy.length || !kafelki) rysuj(); }; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(logoSponsora(n, { uklad: "poziomy" }) /* logo bez tła — tablicę (jeśli jest) maluje płótno */.svg); });
  return t;
}

const plaszczyzna = (tex: THREE.Texture, w: number, h: number, przezr = true) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: przezr, alphaTest: przezr ? 0.05 : 0, roughness: 0.6, side: THREE.DoubleSide }));

/** Dodaje nośniki reklam sponsorów do sceny stadionu. */
export function dodajSponsorowStadionu(grupa: THREE.Group, s: StanGry | null, klub: Klub, o: { obrysy: ObrysTrybuny[]; lekka: boolean; nisko: boolean }): NosnikReklamy[] {
  const plan = planReklamStadionu(s, klub); if (!plan.length || typeof document === "undefined") return plan;
  const S = o.obrysy.find((b) => b.klucz === "S"), N = o.obrysy.find((b) => b.klucz === "N");
  const g = new THREE.Group(); g.name = "sponsorzyStadionu";
  for (const n of plan) {
    if (n.rodzaj === "dach" && S) { // nazwa obiektu: elewacja trybuny głównej od ulicy + napis na szczycie trybuny naprzeciw (widać go w transmisji z kamery głównej)
      const w = Math.min(46, (S.max.x - S.min.x) * 0.45), h = w / 6.5, tex = teksturaLogo([n.sponsor], 1024, 158, null);
      const ul = plaszczyzna(tex, w, h); ul.position.set(0, Math.max(h / 2 + 2.5, S.max.y * 0.6), S.max.z + 0.6); g.add(ul); // od strony ulicy (twarzą do +z)
      if (N) { const w2 = Math.min(40, (N.max.x - N.min.x) * 0.4), h2 = w2 / 6.5; const m = plaszczyzna(tex, w2, h2); m.position.set(0, N.max.y + h2 / 2 + 0.6, N.min.z + 0.5); g.add(m); } // nad ostatnim rzędem, twarzą do boiska
    }
    if (n.rodzaj === "pylon") { // pylon przy wejściu (narożnik działki od strony trybuny głównej)
      const z = (S ? S.max.z : SZ / 2 + 12) + 10, x = DL / 2 - 6;
      const slup = new THREE.Mesh(new THREE.BoxGeometry(2.6, 9, 0.8), new THREE.MeshStandardMaterial({ color: 0x23272d, roughness: 0.5, metalness: 0.4 })); slup.position.set(x, 4.5, z); g.add(slup);
      for (const zn of [-1, 1]) { const m = plaszczyzna(teksturaLogo([n.sponsor], 256, 768, "#ffffff", false), 2.3, 6.9, false); m.position.set(x, 5.2, z + zn * 0.41); m.rotation.y = zn > 0 ? 0 : Math.PI; g.add(m); }
    }
    if (n.rodzaj === "elewacja" && N) { const w = Math.min(36, (N.max.x - N.min.x) * 0.4), h = w / 5; const m = plaszczyzna(teksturaLogo([n.sponsor], 1024, 205, null), w, h); m.position.set(0, Math.max(2.5, N.max.y * 0.55), N.min.z - 0.4); m.rotation.y = Math.PI; g.add(m); } // elewacja od strony ulicy
    if (n.rodzaj === "mata") { // maty perspektywiczne: płasko na trawie za linią bramkową, po obu stronach bramki, pochylone w stronę kamery głównej
      const tex = teksturaLogo([n.sponsor], 512, 128, null);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const m = plaszczyzna(tex, 6, 1.6); m.rotation.x = -Math.PI / 2; m.rotation.z = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        m.position.set(sx * (DL / 2 + 1.6), 0.02, sz * 7.2); m.renderOrder = 2; (m.material as THREE.MeshStandardMaterial).polygonOffset = true; (m.material as THREE.MeshStandardMaterial).polygonOffsetFactor = -2; g.add(m);
      }
    }
    if (n.rodzaj === "scianka") { // ścianka do wywiadów przy tunelu (strona trybuny głównej, poza strefą techniczną)
      const nazwy = n.sponsor.split("|"); const m = plaszczyzna(teksturaLogo(nazwy, 768, 512, "#ffffff", true), 4.2, 2.6, false);
      m.position.set(-16, 1.4, SZ / 2 + 4.2); m.rotation.y = Math.PI; g.add(m);
      const stopa = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.12, 0.6), new THREE.MeshStandardMaterial({ color: 0x333333 })); stopa.position.set(-16, 0.06, SZ / 2 + 4.3); g.add(stopa);
    }
    if (n.rodzaj === "telebim") { const z = S ? S.min.z + 2 : SZ / 2 + 10; const m = plaszczyzna(teksturaLogo([n.sponsor], 512, 128, "#101418", false), 8, 2, false); m.position.set(DL / 2 - 4, (S?.max.y ?? 8) + 1.5, z); m.rotation.y = Math.PI; g.add(m); }
  }
  if (!o.lekka) g.traverse((x) => { if ((x as THREE.Mesh).isMesh) (x as THREE.Mesh).castShadow = true; });
  grupa.add(g);
  return plan;
}
