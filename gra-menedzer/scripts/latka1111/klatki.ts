// Klatki łatki 1.11.1 bez przeglądarki: schematy z góry (i z boku) liczone TYMI SAMYMI modułami co Mecz3D — ustawienie bez piłki
// (mechanika/ustawienie), bramkarz (mechanika/bramkarz), pojedynki (mechanika/pojedynki), tor piłki (fizykaPilki.zagraj). Bez builda web.
//   npx tsx scripts/latka1111/klatki.ts [katalog_wyjścia]
// Pliki: pressing_wysoki_vs_niski.png, dosrodkowanie_bramkarz.png, wslizg.png, strzal_podkrecony.png
// Legenda: niebiescy — gospodarze (atak w prawo), czerwoni — goście, ciemniejsze kółko — bramkarz, żółta obwódka — pressujący,
// pomarańczowa — asekuracja, przerywana niebieska — linia obrony gospodarzy, biała kropka — piłka; tor piłki: kolor = wysokość
// (zielony nisko → czerwony ≥ 3 m); w rzucie z boku: oś pozioma = odległość, pionowa = wysokość, biała ramka = bramka.
import * as fs from "node:fs";
import * as path from "node:path";
import * as THREE from "three";
import { PNG } from "pngjs";
import { SLOT_XY } from "../../src/ui/three/mechanika/formacja";
import { profilZUstawien, type ProfilTaktyki } from "../../src/ui/three/mechanika/taktyka";
import { nowyUstawiacz, type CelUstawienia, type ZawodnikUkladu, type Sd } from "../../src/ui/three/mechanika/ustawienie";
import { ustawienieBramkarza, wyjscieDoDosrodkowania } from "../../src/ui/three/mechanika/bramkarz";
import { pojedynekOdbioru } from "../../src/ui/three/mechanika/pojedynki";
import { naTorze, parametryMurawy, R_PILKI, zagraj } from "../../src/ui/three/fizykaPilki";
import { rotacja3D } from "../../src/engine/silnikSymulacja/fizykaZagran";
import { celGolaX, wysGola } from "../../src/ui/three/mechanika/plan";

const OUT = process.argv[2] ?? path.join(process.cwd(), "klatki1111");
fs.mkdirSync(OUT, { recursive: true });
type RGB = [number, number, number];
const MX = 1.05, MY = 0.68;

class Obraz {
  png: PNG;
  constructor(public w: number, public h: number, tlo: RGB = [30, 110, 45]) { this.png = new PNG({ width: w, height: h }); this.prost(0, 0, w, h, tlo); }
  px(x: number, y: number, c: RGB, a = 1) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4, d = this.png.data;
    d[i] = d[i] * (1 - a) + c[0] * a; d[i + 1] = d[i + 1] * (1 - a) + c[1] * a; d[i + 2] = d[i + 2] * (1 - a) + c[2] * a; d[i + 3] = 255; }
  prost(x: number, y: number, w: number, h: number, c: RGB) { for (let j = Math.max(0, y | 0); j < Math.min(this.h, y + h); j++) for (let i = Math.max(0, x | 0); i < Math.min(this.w, x + w); i++) this.px(i, j, c); }
  kolo(x: number, y: number, r: number, c: RGB, obw?: RGB, gr = 2) { for (let j = -r - gr; j <= r + gr; j++) for (let i = -r - gr; i <= r + gr; i++) { const d = Math.hypot(i, j);
    if (d <= r) this.px(x + i, y + j, c); else if (obw && d <= r + gr) this.px(x + i, y + j, obw); } }
  linia(x0: number, y0: number, x1: number, y1: number, c: RGB, gr = 1, kreski = 0) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let k = 0; k <= n; k++) { if (kreski && Math.floor(k / kreski) % 2) continue; const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n;
      for (let j = -gr + 1; j < gr; j++) for (let i = -gr + 1; i < gr; i++) this.px(x + i, y + j, c); } }
  zapisz(nazwa: string) { const p = path.join(OUT, nazwa); fs.writeFileSync(p, PNG.sync.write(this.png)); console.log("  " + p); }
}
const BIALY: RGB = [240, 240, 240], NIEB: RGB = [40, 90, 230], CZERW: RGB = [220, 40, 40], ZOLTY: RGB = [255, 220, 0], POMAR: RGB = [255, 140, 0];
const kolorWys = (h: number): RGB => { const u = Math.max(0, Math.min(1, h / 3)); return [Math.round(60 + 195 * u), Math.round(230 - 180 * u), 60]; };

/** Rzut z góry fragmentu boiska [x0..x1]×[y0..y1] (jednostki silnika 0–100) w obrazie o skali `s` px/m z przesunięciem. */
class Rzut {
  constructor(public o: Obraz, public x0: number, public y0: number, public x1: number, public y1: number, public s: number, public ox = 0, public oy = 0) {}
  X = (x: number) => this.ox + (x - this.x0) * MX * this.s; Y = (y: number) => this.oy + (y - this.y0) * MY * this.s;
  boisko() { const o = this.o, X = this.X, Y = this.Y, w = 2;
    o.prost(X(Math.max(0, this.x0)), Y(Math.max(0, this.y0)), (Math.min(100, this.x1) - Math.max(0, this.x0)) * MX * this.s, (Math.min(100, this.y1) - Math.max(0, this.y0)) * MY * this.s, [36, 125, 52]);
    const l = (a: number, b: number, c: number, d: number) => o.linia(X(a), Y(b), X(c), Y(d), BIALY, w);
    l(0, 0, 100, 0); l(0, 100, 100, 100); l(0, 0, 0, 100); l(100, 0, 100, 100); l(50, 0, 50, 100);
    for (const [gx, s] of [[0, 1], [100, -1]] as const) { const pk = 16.5 / MX, pb = 5.5 / MX, sk = 20.16 / MY, sb = 9.16 / MY;
      l(gx, 50 - sk, gx + s * pk, 50 - sk); l(gx + s * pk, 50 - sk, gx + s * pk, 50 + sk); l(gx + s * pk, 50 + sk, gx, 50 + sk);
      l(gx, 50 - sb, gx + s * pb, 50 - sb); l(gx + s * pb, 50 - sb, gx + s * pb, 50 + sb); l(gx + s * pb, 50 + sb, gx, 50 + sb);
      o.linia(X(gx), Y(50 - 3.66 / MY), X(gx - s * 2 / MX), Y(50 - 3.66 / MY), [200, 200, 200], 1); o.linia(X(gx - s * 2 / MX), Y(50 - 3.66 / MY), X(gx - s * 2 / MX), Y(50 + 3.66 / MY), [200, 200, 200], 1);
      o.linia(X(gx), Y(50 + 3.66 / MY), X(gx - s * 2 / MX), Y(50 + 3.66 / MY), [200, 200, 200], 1); }
    for (let a = 0; a < 360; a += 1) { const r = 9.15, t = (a * Math.PI) / 180; o.px(X(50 + (r * Math.cos(t)) / MX), Y(50 + (r * Math.sin(t)) / MY), BIALY); } }
}

// ── układ 4-4-2 obu drużyn (jak w testerze) ──
const SL = ["BR", "LO", "SO", "PO", "LP", "SP", "PP", "LS", "NAP", "PS", "DP"] as const;
const ukl: ZawodnikUkladu[] = []; for (const sd of ["dom", "gosc"] as const) for (const k of SL) { const [d, l] = SLOT_XY[k]; ukl.push({ id: `${sd}${k}`, sd, d, l, br: k === "BR" }); }

/** Kilka sekund gry z piłką przy `nosnik` (kinematyka jak w boisko.ts: 7,2 m/s × tempo, 5 m/s²); zwraca pozycje i role. */
function rozegrajSytuacje(prof: Record<Sd, ProfilTaktyki>, pilka: { x: number; y: number }, nosnik: string, sek = 5, ruchPilki = { x: 0, y: 0 }) {
  const ust = nowyUstawiacz(), cele = new Map<string, CelUstawienia>(), dt = 1 / 15;
  const poz = new Map(ukl.map((u) => [u.id, { x: u.sd === "dom" ? u.d * 0.48 + 2 : 100 - u.d * 0.48 - 2, y: u.sd === "dom" ? u.l : 100 - u.l, vx: 0, vy: 0 }]));
  const atak: Sd = nosnik.startsWith("dom") ? "dom" : "gosc"; let press: string[] = [];
  for (let t = 0; t < sek; t += dt) {
    pilka.x += ruchPilki.x * dt; pilka.y += ruchPilki.y * dt; const pn = poz.get(nosnik)!; pn.x = pilka.x; pn.y = pilka.y;
    press = ust.klatka(ukl, (id) => poz.get(id), pilka, nosnik, prof, { atakuje: atak, odZmiany: 8 + t, podanieWPrzod: false, czas: t }, cele).pressujacy;
    for (const u of ukl) { if (u.id === nosnik) continue; const p = poz.get(u.id)!; let tx: number, ty: number, tempo = 1;
      if (u.br) { const prog = u.sd === "dom" ? pilka.x : 100 - pilka.x, lat = u.sd === "dom" ? pilka.y : 100 - pilka.y, b = ustawienieBramkarza(prog * MX, (lat - 50) * MY);
        tx = u.sd === "dom" ? 0.3 + b.od / MX : 99.7 - b.od / MX; ty = u.sd === "dom" ? 50 + b.bok / MY : 50 - b.bok / MY; }
      else { const c = cele.get(u.id); if (!c) continue; tx = c.x; ty = c.y; tempo = c.tempo; }
      const dx = (tx - p.x) * MX, dy = (ty - p.y) * MY, dist = Math.hypot(dx, dy), vmax = Math.min(9, 7.2 * tempo), vz = dist > 0.05 ? Math.min(vmax, Math.sqrt(10 * dist)) : 0;
      const ax = ((dist > 1e-6 ? dx / dist : 0) * vz - p.vx) / dt, ay = ((dist > 1e-6 ? dy / dist : 0) * vz - p.vy) / dt, al = Math.hypot(ax, ay), lim = al > 5 ? 5 / al : 1;
      p.vx += ax * lim * dt; p.vy += ay * lim * dt; p.x += (p.vx * dt) / MX; p.y += (p.vy * dt) / MY; }
  }
  return { poz, cele, press };
}
function rysujSytuacje(r: Rzut, s: ReturnType<typeof rozegrajSytuacje>, pilka: { x: number; y: number }) {
  r.boisko(); const o = r.o;
  const obr = ukl.filter((u) => u.sd === "dom" && !u.br && u.d < 25).map((u) => s.poz.get(u.id)!.x), lin = obr.reduce((a, b) => a + b, 0) / obr.length;
  o.linia(r.X(lin), r.Y(0), r.X(lin), r.Y(100), [120, 170, 255], 2, 8);
  for (const u of ukl) { const p = s.poz.get(u.id)!, rola = s.cele.get(u.id)?.rola, kol = u.sd === "dom" ? (u.br ? [20, 45, 140] as RGB : NIEB) : u.br ? [130, 20, 20] as RGB : CZERW;
    o.kolo(r.X(p.x), r.Y(p.y), 7, kol, s.press.includes(u.id) ? ZOLTY : rola === "asekuracja" ? POMAR : [20, 20, 20], s.press.includes(u.id) || rola === "asekuracja" ? 3 : 1); }
  o.kolo(r.X(pilka.x), r.Y(pilka.y), 4, BIALY, [0, 0, 0], 1);
  return lin;
}

console.log("Klatki łatki 1.11.1 →");
const def = profilZUstawien({ nastawienie: "zrownowazone" });
// ── 1. pressing wysoki vs niski: goście rozgrywają od środkowego obrońcy (ich bramka po prawej) ──
{
  const s = 6, W = Math.round(105 * s + 40), H = Math.round(68 * s + 30), o = new Obraz(W, H * 2 + 10, [15, 15, 15]);
  const wys = profilZUstawien({ nastawienie: "zrownowazone", liniaObrony: "wysoka", pressing: "wysoki", liniaPressingu: "wysoka", pulapka: true });
  const nis = profilZUstawien({ nastawienie: "zrownowazone", liniaObrony: "niska", pressing: "niski", liniaPressingu: "niska" });
  const wyniki: string[] = [];
  for (const [i, pr] of [[0, wys], [1, nis]] as const) {
    const pilka = { x: 84, y: 40 }, sy = rozegrajSytuacje({ dom: pr, gosc: def }, pilka, "goscSO", 5, { x: -0.6, y: 0.8 });
    const lin = rysujSytuacje(new Rzut(o, 0, 0, 100, 100, s, 20, 15 + i * (H + 10)), sy, pilka);
    wyniki.push(`${i ? "niski" : "wysoki"}: pressujących ${sy.press.length}, linia obrony ${(lin * MX).toFixed(1)} m od bramki`);
  }
  o.zapisz("pressing_wysoki_vs_niski.png"); console.log("    (góra: wysoki pressing + wysoka linia + pułapka; dół: niski) " + wyniki.join(" · "));
}

// ── 2. dośrodkowanie z wyjściem bramkarza (piąstkowanie: silnik — wybicie bez właściciela) ──
{
  const f = parametryMurawy({}), s = 14, o = new Obraz(Math.round(36 * s) + 40, Math.round(48 * s) + 40 + 200, [15, 15, 15]);
  const r = new Rzut(o, 68, 15, 102, 85, s, 20, 20); r.boisko();
  const a = { x: 93, y: 9 }, b = { x: 95.5, y: 53 }; // dośrodkowanie z prawego skrzydła (gospodarze atakują w prawo)
  const A = new THREE.Vector3((a.x / 100 - 0.5) * 105, R_PILKI, (a.y / 100 - 0.5) * 68), B = new THREE.Vector3((b.x / 100 - 0.5) * 105, R_PILKI + 2.6, (b.y / 100 - 0.5) * 68);
  const d = Math.hypot(B.x - A.x, B.z - A.z), T = Math.max(Math.sqrt((8 * 5) / 9.81) * 1.05, (d / 24) * (1 + d / 150)), zg = zagraj(A, B, T, 5, 1, f);
  let klucz = 0; while (wyjscieDoDosrodkowania({ od: (100 - b.x) * MX, bok: (b.y - 50) * MY }, 2.6, "wybicie", { przedpole: 1 }, `kl${klucz}`) !== "piastka") klucz++;
  const g0 = ustawienieBramkarza((100 - a.x) * MX, (a.y - 50) * MY, { wyjscie: 1, przedpole: 1 });
  const gk0 = { x: 99.7 - g0.od / MX, y: 50 + g0.bok / MY }; // bramka gości po prawej (bok w układzie sceny: odwrócony y gości pomijamy — schemat)
  const p = new THREE.Vector3(), boczny: [number, number][] = [];
  for (let t = 0; t <= T; t += 1 / 60) { naTorze(zg, t, p); const x = (p.x / 105 + 0.5) * 100, y = (p.z / 68 + 0.5) * 100; o.kolo(r.X(x), r.Y(y), 1, kolorWys(p.y)); boczny.push([t, p.y]); }
  // obrońcy i napastnicy w polu karnym (schemat), bramkarz: start → punkt piąstkowania (wyskok ~2,6 m)
  for (const [x, y, k] of [[91, 44, NIEB], [92, 58, NIEB], [89, 51, NIEB], [93, 47, CZERW], [93, 56, CZERW], [90, 62, CZERW], [93, 9, NIEB]] as [number, number, RGB][]) o.kolo(r.X(x), r.Y(y), 7, k, [20, 20, 20], 1);
  o.linia(r.X(gk0.x), r.Y(gk0.y), r.X(b.x), r.Y(b.y), ZOLTY, 2, 6);
  o.kolo(r.X(gk0.x), r.Y(gk0.y), 7, [130, 20, 20], [20, 20, 20], 1); o.kolo(r.X(b.x), r.Y(b.y), 8, [130, 20, 20], ZOLTY, 3);
  // rzut z boku: wysokość piłki w czasie, pozioma linia = zasięg rąk bramkarza w wyskoku (2,6 m)
  const y0 = o.h - 20, sx = (o.w - 40) / T, sy = 160 / Math.max(3, ...boczny.map((q) => q[1]));
  o.prost(20, o.h - 190, o.w - 40, 175, [25, 60, 30]); o.linia(20, y0, o.w - 20, y0, BIALY, 1); o.linia(20, y0 - 2.6 * sy, o.w - 20, y0 - 2.6 * sy, ZOLTY, 1, 6);
  for (const [t, h] of boczny) o.kolo(20 + t * sx, y0 - h * sy, 1, kolorWys(h));
  console.log(`    dośrodkowanie ${d.toFixed(1)} m, lot ${T.toFixed(2)} s, bramkarz wychodzi ${(Math.hypot((b.x - gk0.x) * MX, (b.y - gk0.y) * MY)).toFixed(1)} m i piąstkuje`);
  o.zapisz("dosrodkowanie_bramkarz.png");
}

// ── 3. wślizg: czysty odbiór (piłka pierwsza) — rodzaj z mechaniki pojedynków ──
{
  let k = 0; while (pojedynekOdbioru({ wygrywa: "domSO", przegrywa: "goscNAP", dl: 4, h: 0, hk: 0, prowadzenie: true, wlasnaPolowa: true, odbior: 75, agr: 60 }, `w${k}`).rodzaj !== "wslizg") k++;
  const s = 30, o = new Obraz(Math.round(22 * s) + 40, Math.round(14 * s) + 40, [15, 15, 15]), r = new Rzut(o, 20, 30, 41, 51, s, 20, 20); r.boisko();
  // napastnik prowadzi piłkę w stronę bramki gospodarzy (w lewo), obrońca z boku: dobieg → wślizg 3 m po murawie, piłka wybita w bok
  const nap = (t: number) => ({ x: 38 - t * 6.5 / MX, y: 38 + t * 0.4 }), obr0 = { x: 28, y: 47 };
  for (let t = 0; t <= 1.6; t += 0.04) { const n = nap(t); o.kolo(r.X(n.x), r.Y(n.y), 2, [240, 140, 140]); }
  const tW = 1.2, nW = nap(tW), sl0 = { x: nW.x - 1.2, y: nW.y + 4.4 / MY };
  for (let u = 0; u <= 1; u += 0.03) { const x = obr0.x + (sl0.x - obr0.x) * u, y = obr0.y + (sl0.y - obr0.y) * u; o.kolo(r.X(x), r.Y(y), 2, [140, 170, 255]); }
  o.linia(r.X(sl0.x), r.Y(sl0.y), r.X(nW.x - 0.4), r.Y(nW.y + 0.7 / MY), ZOLTY, 4); // ślad wślizgu (nogi pierwsze)
  const bW = { x: nW.x - 0.5, y: nW.y + 0.4 }; o.linia(r.X(bW.x), r.Y(bW.y), r.X(bW.x - 2), r.Y(bW.y - 6), BIALY, 1, 4); // piłka wybita
  o.kolo(r.X(nW.x + 0.3), r.Y(nW.y - 0.3), 9, CZERW, [20, 20, 20], 1); o.kolo(r.X(nW.x - 0.5), r.Y(nW.y + 0.9 / MY), 9, NIEB, ZOLTY, 3);
  o.kolo(r.X(bW.x - 2), r.Y(bW.y - 6), 5, BIALY, [0, 0, 0], 1);
  console.log("    wślizg czysty (bez faulu: silnik nie ma faulu w tym punkcie) — napastnik przeskakuje, piłka wybita w bok");
  o.zapisz("wslizg.png");
}

// ── 4. strzał podkręcony (rotacja z silnika: PunktAkcji.fiz) — z góry i z boku, linia prosta dla porównania ──
{
  const f = parametryMurawy({}), s = 16, o = new Obraz(Math.round(30 * s) + 40, Math.round(44 * s) + 40 + 200, [15, 15, 15]);
  const r = new Rzut(o, 72, 18, 101.5, 82, s, 20, 20); r.boisko();
  const a = { x: 81, y: 33 }, b = { x: 100, y: 54.5 }, fz = { r: "s" as const, v: 27, k: 0.9, t: 0.25 }, rz = rotacja3D(fz as never);
  const A = new THREE.Vector3((a.x / 100 - 0.5) * 105, R_PILKI, (a.y / 100 - 0.5) * 68), B = new THREE.Vector3((celGolaX(b) / 100 - 0.5) * 105, R_PILKI + wysGola(1.7), (b.y / 100 - 0.5) * 68);
  const d = Math.hypot(B.x - A.x, B.z - A.z), T = (d / fz.v) * 1.08, zg = zagraj(A, B, T, 1.2, 0, f, { wPion: rz.krec, gorna: rz.gorna, knuckle: false }, 0.5);
  o.linia(r.X(a.x), r.Y(a.y), r.X(celGolaX(b)), r.Y(b.y), [200, 200, 200], 1, 5);
  const p = new THREE.Vector3(), boczny: [number, number][] = []; let maxOdch = 0;
  for (let t = 0; t <= T; t += 1 / 120) { naTorze(zg, t, p); const x = (p.x / 105 + 0.5) * 100, y = (p.z / 68 + 0.5) * 100; o.kolo(r.X(x), r.Y(y), 1, kolorWys(p.y)); boczny.push([t / T, p.y]);
    const u = t / T, ly = a.y + (b.y - a.y) * u, lx = a.x + (celGolaX(b) - a.x) * u; maxOdch = Math.max(maxOdch, Math.hypot((x - lx) * MX, (y - ly) * MY)); }
  { const ux = (celGolaX(b) - a.x) * MX, uy = (b.y - a.y) * MY, ul = Math.hypot(ux, uy), mx = a.x + (ux / ul) * 9.15 / MX, my = a.y + (uy / ul) * 9.15 / MY; // mur 9,15 m na linii strzału
    for (const k of [-1.5, -0.5, 0.5, 1.5]) o.kolo(r.X(mx - (uy / ul) * k * 0.6 / MX), r.Y(my + (ux / ul) * k * 0.6 / MY), 5, CZERW, [20, 20, 20], 1); }
  o.kolo(r.X(98.6), r.Y(48.5), 6, [130, 20, 20], [20, 20, 20], 1); // bramkarz (bliższa część bramki — za murem)
  o.kolo(r.X(a.x), r.Y(a.y), 7, NIEB, ZOLTY, 2);
  const y0 = o.h - 20, sx = o.w - 40, sy = 55; o.prost(20, o.h - 190, o.w - 40, 175, [25, 60, 30]); o.linia(20, y0, o.w - 20, y0, BIALY, 1);
  o.linia(o.w - 22, y0, o.w - 22, y0 - 2.44 * sy, BIALY, 2); o.linia(o.w - 22, y0 - 2.44 * sy, o.w - 60, y0 - 2.44 * sy, BIALY, 2); // słupek i poprzeczka
  for (const [u, h] of boczny) o.kolo(20 + u * sx, y0 - h * sy, 1, kolorWys(h));
  console.log(`    rzut wolny ${d.toFixed(1)} m, ${fz.v} m/s, podkręcenie ${rz.krec.toFixed(0)} rad/s → odchylenie od prostej do ${maxOdch.toFixed(2)} m, wpada pod poprzeczkę przy słupku`);
  o.zapisz("strzal_podkrecony.png");
}
