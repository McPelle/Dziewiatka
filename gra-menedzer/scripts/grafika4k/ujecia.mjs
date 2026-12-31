// Sceny i stałe ujęcia do porównań „przed / po”. Kamera: funkcja (r = window.__rdzen) → { poz, cel, fov } albo null (kamera TV z reżysera).
export const SCENY = {
  dzien: { hash: "tempo=1&profil=komputer&szczebel=4&staly=1&noc=0&widzowie=26000" },
  noc: { hash: "tempo=1&profil=komputer&szczebel=4&staly=1&noc=1&widzowie=26000" },
  deszcz: { hash: "tempo=1&profil=komputer&szczebel=4&staly=1&noc=0&pogoda=deszcz&widzowie=26000" },
  snieg: { hash: "tempo=1&profil=komputer&szczebel=4&staly=1&noc=0&pogoda=snieg&widzowie=26000", studio: { tv: true, data: "2026-12-05", godz: "15:00", jakosc: 3, bezWyjscia: true } },
  mroz: { hash: "tempo=1&profil=komputer&szczebel=4&staly=1&noc=1&data=2026-12-12&godz=20:30&minuta=78&widzowie=26000" }, // pot i para z ust (3.9)
  mgla: { hash: "tempo=1&profil=komputer&szczebel=4&staly=1&noc=0&pogoda=mgla&widzowie=26000" },
  zlota: { hash: "tempo=1&profil=komputer&szczebel=4&staly=1&noc=auto&data=2026-09-19&godz=18:15&widzowie=26000" },
  hala: { hash: "hala=futsal&tempo=1&profil=komputer" },
  plaza: { hash: "hala=plaza&tempo=1&profil=komputer&data=2026-07-11" },
  lekki: { hash: "tempo=1&profil=iphone&szczebel=2&staly=1&noc=0&widzowie=9000" },
};
/** Kamera względem zawodnika nr `i` (kolejność ciał rdzenia, bez bramkarzy): kąt względem jego przodu, odległość, wysokości, fov. */
const postac = (i, kat, odl, wysK, wysC, fov, bramkarz = false) => new Function("r", `const f = r.o.__f ?? 1, z = [...r.o.ciala.values()].filter((x) => ${bramkarz ? "" : "!"}x.bramkarz)[${i}];
  const x = z.p[0] * f, y = z.p[1] * f, g = Math.atan2(z.h[0] * f, z.h[1] * f) + ${kat};
  return { poz: [x + Math.sin(g) * ${odl}, ${wysK}, y + Math.cos(g) * ${odl}], cel: [x, ${wysC}, y], fov: ${fov} };`);
/** Kamera względem kości głowy zawodnika nr `i`: kąt od przodu głowy, odległość, przesunięcie celu w górę i w bok, fov. */
const glowa = (i, kat, odl, dy = 0.1, bok = 0, fov = 20, dyK = 0) => new Function("r", `const z = [...r.o.ciala.values()].filter((x) => !x.bramkarz)[${i}], g = r.narz.postacie.get(z.id).g; let k = null; g.traverse((x) => { if (x.isBone && /head/i.test(x.name) && !k) k = x; });
  k.updateWorldMatrix(true, false); const e = k.matrixWorld.elements, f = r.o.__f ?? 1, a = Math.atan2(z.h[0] * f, z.h[1] * f), q = a + ${kat}, c = [e[12] + Math.cos(a) * ${bok}, e[13] + ${dy}, e[14] - Math.sin(a) * ${bok}];
  return { poz: [c[0] + Math.sin(q) * ${odl}, c[1] + ${dyK}, c[2] + Math.cos(q) * ${odl}], cel: c, fov: ${fov} };`);
/** Kamera względem głowy osoby spoza składów (0 sędzia główny, 1–2 liniowi, 3 techniczny): kąt od jej przodu, odległość, cel nad kością, fov. */
const osoba = (i, kat, odl, dy = 0.05, fov = 20) => new Function("r", `const gr = new Set(); let sc = null; r.narz.postacie.forEach((q) => { gr.add(q.g); sc ??= q.g.parent; }); const L = []; sc.traverse((x) => { if (x.userData?.sylwetka && !gr.has(x)) L.push(x); }); L.sort((a, b) => Math.abs(a.position.z) - Math.abs(b.position.z));
  const g = L[${i}]; let k = null; g.traverse((x) => { if (x.isBone && /head/i.test(x.name) && !k) k = x; }); k.updateWorldMatrix(true, false); const e = k.matrixWorld.elements, q = g.rotation.y + ${kat}, c = [e[12], e[13] + ${dy}, e[14]];
  return { poz: [c[0] + Math.sin(q) * ${odl}, c[1], c[2] + Math.cos(q) * ${odl}], cel: c, fov: ${fov} };`);
export const UJECIA = {
  sedzia: { kamera: osoba(0, 0.3, 1.5, 0, 22), sceny: [] }, techniczny: { kamera: osoba(3, 0.25, 1.5, 0, 22), sceny: [] }, sedziaC: { kamera: osoba(0, 0.5, 5.2, -0.75, 26), sceny: [] },
  g0: { kamera: glowa(0, 0.15, 1.1), sceny: [] }, g1: { kamera: glowa(1, 0.3, 1.1), sceny: [] }, g2: { kamera: glowa(2, -0.3, 1.1), sceny: [] }, g5: { kamera: glowa(5, 0.2, 1.1), sceny: [] }, g8: { kamera: glowa(8, -0.2, 1.1), sceny: [] },
  g10: { kamera: glowa(10, 0.2, 1.1), sceny: [] }, g12: { kamera: glowa(12, -0.2, 1.1), sceny: [] }, g15: { kamera: glowa(15, 0.25, 1.1), sceny: [] }, g18: { kamera: glowa(18, -0.25, 1.1), sceny: [] }, gb: { kamera: glowa(5, 1.35, 1.2), sceny: [] }, gt: { kamera: glowa(5, 3.0, 1.2), sceny: [] },
  kosz: { kamera: postac(5, 0.3, 1.5, 1.5, 1.32, 22), sceny: [] }, rekaw: { kamera: postac(5, 0.95, 1.4, 1.45, 1.3, 20), sceny: [] }, spod: { kamera: postac(5, 0.4, 1.9, 1.0, 0.78, 26), sceny: [] }, getry: { kamera: postac(5, 0.7, 1.5, 0.6, 0.3, 24), sceny: [] }, korki: { kamera: postac(5, 1.1, 1.0, 0.32, 0.08, 24), sceny: [] }, korkiT: { kamera: postac(5, 2.6, 1.1, 0.4, 0.1, 24), sceny: [] },
  oko: { kamera: glowa(0, 0.1, 0.9, 0.075, 0, 8.3), sceny: [] }, oko5: { kamera: glowa(5, 0.1, 0.9, 0.075, 0, 8.3), sceny: [] },
  tv: { kamera: () => null, hud: true, sceny: ["dzien", "noc", "deszcz", "snieg", "mgla", "lekki"] },
  twarz: { kamera: postac(0, 0.25, 1.5, 1.66, 1.6, 20), sceny: ["dzien", "noc"] },
  twarz2: { kamera: postac(12, -0.35, 1.5, 1.66, 1.6, 20), sceny: ["dzien", "noc"] },
  popiersie: { kamera: postac(5, 0.45, 2.6, 1.55, 1.35, 26), sceny: ["dzien", "noc"] },
  cala: { kamera: postac(3, 0.5, 5.2, 1.35, 0.95, 26), sceny: ["dzien", "noc", "deszcz"] },
  tyl: { kamera: postac(3, 3.4, 5.2, 1.5, 0.95, 26), sceny: ["dzien"] },
  buty: { kamera: postac(3, 0.9, 1.9, 0.55, 0.24, 28), sceny: ["dzien"] },
  bramkarz: { kamera: postac(0, 0.4, 4.6, 1.4, 1.0, 26, true), sceny: ["dzien"] },
  bramka: { kamera: () => ({ poz: [59, 2.6, 9.5], cel: [51.5, 1.1, 0], fov: 42 }), sceny: ["dzien", "noc"] },
  murawa: { kamera: () => ({ poz: [10, 0.35, 6], cel: [2, 0.05, -1], fov: 38 }), sceny: ["dzien", "deszcz", "snieg"] },
  trybuna: { kamera: () => ({ poz: [6, 3.2, -28], cel: [10, 5.2, -46], fov: 38 }), sceny: ["dzien", "noc"] },
  lawka: { kamera: () => ({ poz: [-13, 1.9, 29], cel: [-15, 0.95, 38.5], fov: 40 }), sceny: ["dzien"] },
  lawka2: { kamera: () => ({ poz: [-12.4, 1.5, 34.2], cel: [-14.6, 1.0, 38.5], fov: 36 }), sceny: [] }, // miny rezerwowych z bliska
  narozny: { kamera: () => ({ poz: [-56, 9, 40], cel: [10, 3, -10], fov: 55 }), sceny: ["dzien", "noc", "deszcz", "snieg"] },
  lot: { kamera: () => ({ poz: [-190, 120, 210], cel: [0, 0, 0], fov: 42 }), sceny: ["dzien", "noc"] },
};
