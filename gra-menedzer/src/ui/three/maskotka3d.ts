// Łatka 2.1.18 — MASKOTKA KLUBU W 3D: własny projekt gry (puchaty strój z dużą głową w barwach klubu; żadna prawdziwa maskotka).
// Zwierzę z tożsamości klubu (kreator klubu: Klub.tozsamosc.maskotka) albo z maskotki wprowadzonej w sklepie kibica
// (s.sklepKibica.maskotka) — kształt głowy (uszy, rogi, poroże, dziób, czułki, grzywa, kolce) i futro wg zwierzęcia,
// koszulka w barwach klubu z numerem. Ruch z charakteru osoby w stroju (rejestr stadionu — engine/ludzieMeczu: energia, humor):
// macha do trybun, tańczy, po golu gospodarzy skacze z rękami w górze i kręci się. Tylko za linią boiska (poza polem gry).
import * as THREE from "three";

export type GlowaMaskotki = "okragle" | "spiczaste" | "rogi" | "poroze" | "dziob" | "czulki" | "grzywa" | "kly" | "kolce";
export interface ProjektMaskotki { zwierze: string; glowa: GlowaMaskotki; futro: string; brzuch: string; pysk: string; akcent: string; paski?: string }

/** Projekt maskotki z nazwy zwierzęcia (emoji i imię dozwolone: „🦊 Lis”, „Niedźwiadek Bolek”). */
export function projektMaskotki(nazwa: string, barwy: [string, string]): ProjektMaskotki {
  const n = nazwa.toLowerCase();
  const P = (glowa: GlowaMaskotki, futro: string, brzuch: string, pysk: string, akcent: string, paski?: string): ProjektMaskotki => ({ zwierze: nazwa, glowa, futro, brzuch, pysk, akcent, paski });
  if (/niedźw|miś|mis\b/.test(n)) return P("okragle", "#6b4428", "#c9a27a", "#d8b48c", "#2a1a10");
  if (/lis/.test(n)) return P("spiczaste", "#d8661e", "#f4efe6", "#f6f1e8", "#1f1712");
  if (/wilk|wilcz/.test(n)) return P("spiczaste", "#71767e", "#d9d7d2", "#e4e2dc", "#2b2e33");
  if (/ryś|kot/.test(n)) return P("spiczaste", "#b98a52", "#efe2cc", "#f3e8d6", "#3a2a1a");
  if (/lew/.test(n)) return P("grzywa", "#d1a04a", "#f1d9a6", "#f4e1b5", "#7a4a1c");
  if (/dzik|borsuk/.test(n)) return P("kly", /borsuk/.test(n) ? "#5b5b5f" : "#4a3a2c", "#bdb4a8", "#c69a8a", "#f2efe6");
  if (/byk|żubr|zubr|kozio|baca|owiecz/.test(n)) return P("rogi", /żubr|zubr/.test(n) ? "#4b3423" : /owiecz|baca/.test(n) ? "#efeae0" : "#7a5233", "#d8c4a6", "#cbb090", "#efe6d0");
  if (/jele|łoś|los\b/.test(n)) return P("poroze", "#8a5a34", "#e6d2b4", "#e9d7bc", "#d9c7a4");
  if (/orzeł|orzel|mewa|bocian|kogut|gryf/.test(n)) return P("dziob", /mewa|bocian/.test(n) ? "#f2f2ef" : /kogut/.test(n) ? "#b5321f" : "#5a3d24", "#f4f1ea", "#f4f1ea", /kogut/.test(n) ? "#d8261c" : "#f0a21a");
  if (/pszczo/.test(n)) return P("czulki", "#f2c21a", "#f6dc6a", "#f8e48a", "#1a1a1a", "#1a1a1a");
  if (/smok/.test(n)) return P("kolce", "#3c8a3a", "#cfe39a", "#b9d982", "#f2d24a");
  // inne (bóbr, jeżyk, kret, foka, sum, krasnal, syrenek, pierniczek, winogronek, kotwica, górnik…): puchaty stwór w barwie klubu
  return P("okragle", barwy[0], "#f4f1ea", "#f6f2ea", barwy[1]);
}

export interface Maskotka3D { g: THREE.Group; aktualizuj: (dt: number, radosc: boolean) => void; projekt: ProjektMaskotki }

const tekstNumeru = (txt: string, kol: string, tlo: string) => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256; const x = c.getContext("2d")!;
  x.fillStyle = tlo; x.fillRect(0, 0, 256, 256); x.fillStyle = kol; x.font = "bold 150px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(txt, 128, 136);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

/**
 * Buduje maskotkę (ok. 2 m wysokości z głową). `energia`, `humor` (1–20) z charakteru osoby w stroju: tempo i rozmach ruchów.
 * `ultra` — gęstsze siatki (profil ULTRA), w trybie lekkim mniej segmentów.
 */
export function zbudujMaskotke(nazwa: string, barwy: [string, string], o: { energia?: number; humor?: number; numer?: string; ultra?: boolean; ziarno?: number } = {}): Maskotka3D {
  const pr = projektMaskotki(nazwa, barwy), seg = o.ultra ? 32 : 18, g = new THREE.Group(); g.name = "maskotka";
  const fur = (k: string) => new THREE.MeshStandardMaterial({ color: k, roughness: 0.95, metalness: 0 });
  const gl = (k: string, r = 0.35) => new THREE.MeshStandardMaterial({ color: k, roughness: r });
  const mF = fur(pr.futro), mB = fur(pr.brzuch), mP = fur(pr.pysk), mA = gl(pr.akcent, 0.5), mOko = gl("#fbfbf8", 0.2), mZr = gl("#121212", 0.1);
  const mesh = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = true; return k; };
  // nogi i stopy (duże, płaskie „kapcie”)
  const nogi: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const n = new THREE.Group(); n.position.set(sx * 0.17, 0.62, 0);
    n.add(mesh(new THREE.CapsuleGeometry(0.11, 0.36, 4, seg / 2), mF, 0, -0.26, 0));
    const st = mesh(new THREE.SphereGeometry(0.15, seg, seg / 2), mF, 0, -0.56, 0.07); st.scale.set(1, 0.55, 1.5); n.add(st);
    g.add(n); nogi.push(n);
  }
  // tułów: puchaty korpus + koszulka klubu (numer na plecach) + brzuch
  const tulow = new THREE.Group(); tulow.position.y = 0.66; g.add(tulow);
  const korpus = mesh(new THREE.SphereGeometry(0.4, seg, seg), mF, 0, 0.42, 0); korpus.scale.set(1, 1.18, 0.86); tulow.add(korpus);
  const nr = o.numer ?? "1";
  const mKosz = new THREE.MeshStandardMaterial({ color: barwy[0], roughness: 0.7 });
  // koszulka: powłoka dopasowana do korpusu (od ramion do pasa) + krótkie rękawy i kołnierz w drugiej barwie
  const kosz = mesh(new THREE.SphereGeometry(0.412, seg, seg, 0, Math.PI * 2, Math.PI * 0.2, Math.PI * 0.5), mKosz, 0, 0.42, 0); kosz.scale.set(1, 1.18, 0.86); tulow.add(kosz);
  const kol = mesh(new THREE.TorusGeometry(0.2, 0.03, 8, seg), new THREE.MeshStandardMaterial({ color: barwy[1], roughness: 0.6 }), 0, 0.83, 0); kol.rotation.x = Math.PI / 2; kol.scale.set(1, 0.86, 1); tulow.add(kol);
  const brzeg = mesh(new THREE.TorusGeometry(0.39, 0.022, 8, seg), new THREE.MeshStandardMaterial({ color: barwy[1], roughness: 0.6 }), 0, 0.2, 0); brzeg.rotation.x = Math.PI / 2; brzeg.scale.set(1.02, 0.88, 1); tulow.add(brzeg);
  const plecy = mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshStandardMaterial({ map: tekstNumeru(nr, barwy[1], barwy[0]), roughness: 0.7 }), 0, 0.44, -0.385); plecy.rotation.y = Math.PI; tulow.add(plecy);
  const brz = mesh(new THREE.SphereGeometry(0.27, seg, seg / 2), mB, 0, 0.3, 0.2); brz.scale.set(1, 1.1, 0.45); tulow.add(brz);
  if (pr.paski) for (const y of [0.2, 0.42, 0.64]) { const p = mesh(new THREE.TorusGeometry(0.37, 0.035, 8, seg), fur(pr.paski), 0, y + 0.05, 0); p.rotation.x = Math.PI / 2; p.scale.set(1.02, 0.88, 1); tulow.add(p); }
  // ręce z dużymi białymi rękawicami
  const rece: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const r = new THREE.Group(); r.position.set(sx * 0.38, 0.7, 0); tulow.add(r);
    const ram = mesh(new THREE.CapsuleGeometry(0.085, 0.34, 4, seg / 2), mF, sx * 0.04, -0.24, 0); r.add(ram);
    r.add(mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.16, seg / 2), mKosz, sx * 0.01, -0.06, 0)); // rękaw koszulki
    r.add(mesh(new THREE.SphereGeometry(0.11, seg, seg / 2), gl("#f7f7f5", 0.6), sx * 0.06, -0.5, 0));
    r.rotation.z = sx * 0.35; rece.push(r);
  }
  // głowa (duża) — pysk, nos, oczy z błyskiem, brwi, uśmiech
  const glowa = new THREE.Group(); glowa.position.y = 1.18; tulow.add(glowa);
  glowa.add(mesh(new THREE.SphereGeometry(0.36, seg, seg), pr.glowa === "dziob" && /orzeł|orzel/i.test(pr.zwierze) ? mB : mF, 0, 0.22, 0)); // orzeł: biała głowa
  const dlugiPysk = pr.glowa === "spiczaste" || pr.glowa === "kly" || pr.glowa === "rogi";
  if (pr.glowa !== "dziob") { const p = mesh(new THREE.SphereGeometry(0.17, seg, seg / 2), mP, 0, 0.12, 0.29); p.scale.set(1.15, 0.8, dlugiPysk ? 1.25 : 0.9); glowa.add(p); glowa.add(mesh(new THREE.SphereGeometry(0.055, 12, 8), mZr, 0, 0.17, dlugiPysk ? 0.5 : 0.44)); }
  const usm = mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 16, Math.PI), mZr, 0, 0.07, pr.glowa === "dziob" ? 0.34 : 0.43); usm.rotation.z = Math.PI; glowa.add(usm);
  for (const sx of [-1, 1]) {
    const ok = mesh(new THREE.SphereGeometry(0.075, 16, 12), mOko, sx * 0.12, 0.31, 0.28); ok.scale.set(1, 1.2, 0.7); glowa.add(ok);
    glowa.add(mesh(new THREE.SphereGeometry(0.038, 12, 8), mZr, sx * 0.115, 0.3, 0.335));
    glowa.add(mesh(new THREE.SphereGeometry(0.011, 6, 4), mOko, sx * 0.105, 0.315, 0.37));
    const brew = mesh(new THREE.BoxGeometry(0.09, 0.018, 0.02), mZr, sx * 0.12, 0.42, 0.3); brew.rotation.z = -sx * 0.18; glowa.add(brew);
    // uszy / rogi / poroże / czułki / kolce
    if (pr.glowa === "okragle" || pr.glowa === "grzywa") { const u = mesh(new THREE.SphereGeometry(0.1, seg / 2, seg / 2), mF, sx * 0.26, 0.5, 0); u.scale.set(1, 1, 0.5); glowa.add(u); glowa.add(mesh(new THREE.SphereGeometry(0.06, 12, 8), mB, sx * 0.26, 0.5, 0.03)); }
    if (pr.glowa === "spiczaste" || pr.glowa === "kly") { const u = mesh(new THREE.ConeGeometry(pr.glowa === "kly" ? 0.07 : 0.1, pr.glowa === "kly" ? 0.16 : 0.26, 4), mF, sx * 0.2, 0.58, 0); u.rotation.z = -sx * 0.3; glowa.add(u); const cz = mesh(new THREE.ConeGeometry(0.045, 0.08, 4), mA, sx * 0.235, 0.69, 0); cz.rotation.z = -sx * 0.3; if (pr.glowa === "spiczaste") glowa.add(cz); }
    if (pr.glowa === "kly") { const k = mesh(new THREE.ConeGeometry(0.022, 0.1, 8), mA, sx * 0.09, 0.07, 0.48); k.rotation.x = -0.4; glowa.add(k); }
    if (pr.glowa === "rogi") { const r = mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 14, Math.PI * 0.6), mA, sx * 0.3, 0.46, 0); r.rotation.set(0, 0, sx > 0 ? 0 : Math.PI * 0.4); glowa.add(r); }
    if (pr.glowa === "poroze") { const p0 = mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.3, 8), mA, sx * 0.17, 0.66, 0); p0.rotation.z = -sx * 0.45; glowa.add(p0); for (const k of [0.1, 0.2]) { const b = mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.14, 6), mA, sx * (0.17 + k * 0.5), 0.6 + k, 0.02); b.rotation.z = sx * 0.6; glowa.add(b); } }
    if (pr.glowa === "czulki") { const c = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.26, 6), mA, sx * 0.1, 0.66, 0.05); c.rotation.z = -sx * 0.3; glowa.add(c); glowa.add(mesh(new THREE.SphereGeometry(0.035, 10, 8), mA, sx * 0.14, 0.78, 0.05)); }
  }
  if (pr.glowa === "dziob") { const d = mesh(new THREE.ConeGeometry(0.12, 0.34, seg / 2), mA, 0, 0.17, 0.46); d.rotation.x = Math.PI / 2 + 0.25; d.scale.set(1.15, 1, 0.7); glowa.add(d); if (/kogut/i.test(pr.zwierze)) for (let i = 0; i < 3; i++) glowa.add(mesh(new THREE.SphereGeometry(0.055, 10, 8), mA, 0, 0.58 + i * 0.03, 0.12 - i * 0.1)); }
  if (pr.glowa === "grzywa") { const gr = mesh(new THREE.TorusGeometry(0.33, 0.12, 10, seg), fur(pr.akcent), 0, 0.2, -0.04); gr.scale.set(1, 1, 0.6); glowa.add(gr); }
  if (pr.glowa === "kolce") for (let i = 0; i < 4; i++) { const k = mesh(new THREE.ConeGeometry(0.05, 0.14, 6), mA, 0, 0.58 - i * 0.06, -0.08 - i * 0.12); k.rotation.x = -0.5 - i * 0.3; glowa.add(k); }
  // ogon (zwierzęta z ogonem)
  if (pr.glowa !== "dziob" && pr.glowa !== "czulki") { const og = mesh(new THREE.SphereGeometry(0.12, 12, 8), pr.glowa === "spiczaste" ? mB : mF, 0, 0.2, -0.38); og.scale.set(0.8, 0.8, pr.glowa === "spiczaste" ? 2.2 : 1); tulow.add(og); }

  const E = (o.energia ?? 10) / 20, H = (o.humor ?? 10) / 20;
  let t = (o.ziarno ?? 0) % 7, radT = 0;
  const aktualizuj = (dt: number, radosc: boolean) => {
    t += dt * (0.7 + E * 0.8);
    if (radosc) radT = 4; radT = Math.max(0, radT - dt);
    if (radT > 0) { // gol gospodarzy: podskoki, ręce w górze, obrót
      const s = Math.abs(Math.sin(t * 7)); g.position.y = s * 0.35 * (0.6 + E * 0.6); g.rotation.y += dt * (2 + E * 3) * (H > 0.5 ? 1 : 0.4);
      rece[0].rotation.z = -2.6 + Math.sin(t * 9) * 0.25; rece[1].rotation.z = 2.6 - Math.sin(t * 9) * 0.25; glowa.rotation.z = Math.sin(t * 7) * 0.15;
      nogi[0].rotation.x = Math.sin(t * 7) * 0.3; nogi[1].rotation.x = -Math.sin(t * 7) * 0.3;
    } else { // macha do trybun i kołysze się (rozmach z energii, taniec z humoru)
      g.position.y = Math.abs(Math.sin(t * 2)) * 0.04 * E;
      const tan = H > 0.55 && Math.sin(t * 0.35) > 0.6;
      rece[0].rotation.z = tan ? -1.2 + Math.sin(t * 4) * 0.5 : -0.35 - Math.max(0, Math.sin(t * 0.9)) * (1.6 + E) * (0.5 + 0.5 * Math.sin(t * 5)) * 0.8;
      rece[1].rotation.z = tan ? 1.2 - Math.sin(t * 4) * 0.5 : 0.35;
      tulow.rotation.z = Math.sin(t * (tan ? 4 : 1.4)) * (tan ? 0.12 : 0.04); glowa.rotation.y = Math.sin(t * 0.6) * 0.35; glowa.rotation.z = 0;
      nogi[0].rotation.x = tan ? Math.sin(t * 4) * 0.25 : 0; nogi[1].rotation.x = tan ? -Math.sin(t * 4) * 0.25 : 0;
    }
  };
  g.traverse((x) => { if ((x as THREE.Mesh).isMesh) (x as THREE.Mesh).receiveShadow = true; });
  return { g, aktualizuj, projekt: pr };
}
