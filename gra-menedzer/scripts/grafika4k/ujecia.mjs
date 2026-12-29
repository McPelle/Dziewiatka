// Sceny i stałe ujęcia do porównań „przed / po”. Kamera: funkcja (r = window.__rdzen) → { poz, cel, fov } albo null (kamera TV z reżysera).
export const SCENY = {
  dzien: { hash: "tempo=1&profil=komputer&szczebel=4&staly=1&noc=0&widzowie=26000" },
  noc: { hash: "tempo=1&profil=komputer&szczebel=4&staly=1&noc=1&widzowie=26000" },
  deszcz: { hash: "tempo=1&profil=komputer&szczebel=4&staly=1&noc=0&pogoda=deszcz&widzowie=26000" },
  snieg: { hash: "tempo=1&profil=komputer&szczebel=4&staly=1&noc=0&pogoda=snieg&widzowie=26000", studio: { tv: true, data: "2026-12-05", godz: "15:00", jakosc: 3, bezWyjscia: true } },
  mgla: { hash: "tempo=1&profil=komputer&szczebel=4&staly=1&noc=0&pogoda=mgla&widzowie=26000" },
  zlota: { hash: "tempo=1&profil=komputer&szczebel=4&staly=1&noc=auto&data=2026-09-19&godz=18:15&widzowie=26000" },
  lekki: { hash: "tempo=1&profil=iphone&szczebel=2&staly=1&noc=0&widzowie=9000" },
};
/** Kamera względem zawodnika nr `i` (kolejność ciał rdzenia, bez bramkarzy): kąt względem jego przodu, odległość, wysokości, fov. */
const postac = (i, kat, odl, wysK, wysC, fov, bramkarz = false) => new Function("r", `const f = r.o.__f ?? 1, z = [...r.o.ciala.values()].filter((x) => ${bramkarz ? "" : "!"}x.bramkarz)[${i}];
  const x = z.p[0] * f, y = z.p[1] * f, g = Math.atan2(z.h[0] * f, z.h[1] * f) + ${kat};
  return { poz: [x + Math.sin(g) * ${odl}, ${wysK}, y + Math.cos(g) * ${odl}], cel: [x, ${wysC}, y], fov: ${fov} };`);
export const UJECIA = {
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
  narozny: { kamera: () => ({ poz: [-56, 9, 40], cel: [10, 3, -10], fov: 55 }), sceny: ["dzien", "noc", "deszcz", "snieg"] },
  lot: { kamera: () => ({ poz: [-190, 120, 210], cel: [0, 0, 0], fov: 42 }), sceny: ["dzien", "noc"] },
};
