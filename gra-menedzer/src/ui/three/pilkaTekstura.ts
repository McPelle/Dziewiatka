// TEKSTURA PIŁKI MECZOWEJ (łatka 1.11.2): wzór paneli danej piłki (engine/pilkaRozgrywek/wzory — ten sam dla meczu, postumentu,
// zdjęć i podglądu; 2.2.0: malowanie.ts — przejścia barw, rastr, szwy), barwy z katalogu (zimą wersja zimowa), znak NASZEJ marki (logo z generatora, bez tła) i nazwa modelu.
// Bez prawdziwych producentów. Rozdzielczość wg auto-jakości: telefon/tryb lekki 256×128, średni 512×256, wysoki 1024×512;
// tekstury w pamięci podręcznej (klucz: piłka × zima × rozmiar) — kilka meczów pod rząd nie liczy wzoru ponownie.
import * as THREE from "three";
import { anizotropia4k, zarejestrujTeksture, zrodlo4k } from "../jakosc4k/tekstury3d"; // 2.1.18: fundament 4K
import { naTelefonie } from "../jakosc4k/pamiecKarty";
import { skompresuj } from "../jakosc4k/kompresjaNaKarcie"; import { urzadzenieMobilne } from "./wzorStroju";
import { maMalarza, malujPilke, mapaSzwow } from "../../engine/pilkaRozgrywek/malowanie";
import { indeksyTekstury } from "../../engine/pilkaRozgrywek/wzory";
import { barwyNaMecz, type HerbPilki, type PilkaMeczu } from "../../engine/pilkaRozgrywek";
import { uriLogo } from "../logoSponsora";
import { pilkaWTle } from "./pilkaWTle";

const hex = (h: string): [number, number, number] => { const x = h.replace("#", ""); return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)]; };
export const rozmiarTeksturyPilki = (jakosc: number, lekka: boolean): number => (lekka || jakosc <= 0 ? 256 : jakosc >= 3 ? 1024 : 512);

/** Znak marki (sam symbol, bez tła — logo z generatora marek gry). */
export const uriZnakuMarki = (marka: string) => uriLogo(marka, { uklad: "znak", sprzet: true });

/** Źródło znaków rozgrywek i związku (ui/pilkaHerby — pliki LogoLigi); bez niego piłka zostaje bez znaku. */
let zrodloHerbu: ((h: HerbPilki) => string | undefined) | null = null;
export const ustawZrodloHerbuPilki = (f: (h: HerbPilki) => string | undefined): void => { zrodloHerbu = f; };
/** Adresy znaków piłki bez powtórzeń (klasa bez własnego znaku ma ten sam plik co związek). */
const uriHerbow = (p: PilkaMeczu): string[] => { const o: string[] = []; for (const h of p.herby ?? []) { let u: string | undefined; try { u = zrodloHerbu?.(h); } catch { u = undefined; } if (u && !o.includes(u)) o.push(u); } return o; };
const obrazZ = (uri: string): Promise<HTMLImageElement | null> => new Promise((ok) => { const z = new Image(); z.onload = () => ok(z); z.onerror = () => ok(null); z.src = uri; });

/** Nadruk znaku na jasnej piłce: obcięty pusty margines; znak w bieli (wersja na ciemne tło) dostaje ciemną barwę nadruku — jak na prawdziwych piłkach. */
function nadruk(q: HTMLImageElement, znak: string): HTMLImageElement | HTMLCanvasElement {
  try {
    const nw = q.naturalWidth || q.width, nh = q.naturalHeight || q.height, m = Math.min(1, 1024 / Math.max(nw, nh)) * (Math.max(nw, nh) < 300 ? 2 : 1), w = Math.round(nw * m), h = Math.round(nh * m), c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d")!; x.imageSmoothingQuality = "high"; x.drawImage(q, 0, 0, w, h);
    const im = x.getImageData(0, 0, w, h), D = im.data; let a = w, b = h, e = 0, f = 0, n = 0, bi = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = (j * w + i) * 4; if (D[o + 3] < 40) continue; if (i < a) a = i; if (i > e) e = i; if (j < b) b = j; if (j > f) f = j; n++; if (Math.min(D[o], D[o + 1], D[o + 2]) > 205) bi++; }
    if (!n) return q; if (bi / n > 0.55) { const [R, G, B] = hex(znak); for (let o = 0; o < D.length; o += 4) { const k = Math.min(1, Math.max(0, (Math.min(D[o], D[o + 1], D[o + 2]) - 120) / 90)); D[o] += (R - D[o]) * k; D[o + 1] += (G - D[o + 1]) * k; D[o + 2] += (B - D[o + 2]) * k; } x.putImageData(im, 0, 0); }
    const o = document.createElement("canvas"); o.width = e - a + 1; o.height = f - b + 1; o.getContext("2d")!.drawImage(c, a, b, o.width, o.height, 0, 0, o.width, o.height); return o;
  } catch { return q; }
}
/** Uchwyt kanwy szwów i faktury (mapa wypukłości) — rysowana razem z barwą, tylko gdy scena jej używa. */
type Szwy = { c: HTMLCanvasElement; szer: number };
/** Rysuje piłkę (equirectangular) na kanwie; `gotowe` — po dorysowaniu znaków (obrazy ładowane asynchronicznie). */
export function rysujPilke(c: HTMLCanvasElement, p: PilkaMeczu, zima: boolean, szer: number, gotowe?: () => void, szwy?: Szwy, /** wzór policzony w tle (pilkaWTle) */ zTla?: { obraz: Uint8ClampedArray<ArrayBuffer>; szwy?: Uint8ClampedArray<ArrayBuffer> }): void {
  const w = szer, h = szer / 2; c.width = w; c.height = h;
  const x = c.getContext("2d"); if (!x) return;
  const b = barwyNaMecz(p, zima), img = zTla ? new ImageData(zTla.obraz, w, h) : x.createImageData(w, h), sz = szwy && !zTla ? new Uint8Array(w * h) : undefined;
  if (!zTla) {
  const ix = maMalarza(p.wzor) ? null : indeksyTekstury(p.wzor, w, h); // wzór bez malarza: indeksy barw z wzory.ts (ten sam wzór co indeksWzoru), wykończenie z malowanie.ts
  malujPilke(p.wzor, b, w, h, img.data, ix, sz, p.dna);
  }
  x.putImageData(img, 0, 0);
  if (szwy && (sz || zTla?.szwy)) { const W = Math.min(w, szwy.szer); szwy.c.width = W; szwy.c.height = W / 2; szwy.c.getContext("2d")?.putImageData(new ImageData(zTla?.szwy ?? mapaSzwow(sz!, w, h, szwy.szer), W, W / 2), 0, 0); }
  // znaki jak na prawdziwych piłkach: duże logo marki z nazwą modelu na dwóch bokach, na pozostałych nadrukowany znak rozgrywek i związku
  const s = h / 128, sr = h * 0.5, tlo = (u: number, R: number, mx = 1, my = 0.8): number => { // udział jasnego tła pod znakiem
    const B = hex(b.baza), D = img.data; let n = 0, t = 0; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { if (i * i + j * j > 38) continue; const X = (((Math.round(u * w + (i / 6) * R * mx) % w) + w) % w), Y = Math.round(sr + (j / 6) * R * my), o = (Y * w + X) * 4; n++; if (Math.abs(D[o] - B[0]) + Math.abs(D[o + 1] - B[1]) + Math.abs(D[o + 2] - B[2]) < 80) t++; } return t / n; };
  /** Jasne pole z cienką podwójną obwódką — tylko tam, gdzie wzór wchodzi pod znak. */
  const pole = (cx: number, rx: number, ry: number) => { x.fillStyle = b.baza; x.beginPath(); x.ellipse(cx, sr, rx, ry, 0, 0, Math.PI * 2); x.fill(); x.lineWidth = 0.9 * s; x.strokeStyle = b.p1; x.stroke(); x.lineWidth = 0.35 * s; x.strokeStyle = b.linia; x.beginPath(); x.ellipse(cx, sr, rx - 1.5 * s, ry - 1.5 * s, 0, 0, Math.PI * 2); x.stroke(); };
  const naBokach = (us: number[], rys: (cx: number) => void) => { for (const u of us) { rys(u * w); if (u === 0) rys(w); } };
  const herby = uriHerbow(p), nazwaM = p.marka.nazwa.toUpperCase(), model = p.model.toUpperCase();
  const napisy = () => {
    x.fillStyle = b.znak; x.textAlign = "center"; x.textBaseline = "middle";
    naBokach([0.25, 0.75], (cx) => { x.font = `900 ${(Math.min(7.6, 46 / nazwaM.length) * s).toFixed(1)}px "Arial Black", Arial, sans-serif`; x.fillText(nazwaM, cx, sr + 6.5 * s); x.font = `600 ${(Math.min(3.1, 44 / model.length) * s).toFixed(1)}px Arial, sans-serif`; x.fillText(model, cx, sr + 12 * s); });
    if (p.napis) naBokach([0.5, 0], (cx) => { const dl = p.napis!.length; x.font = `800 ${((herby.length ? Math.min(3.8, 56 / dl) : Math.min(12, 90 / dl)) * s).toFixed(1)}px Arial, sans-serif`; x.fillText(p.napis!, cx, sr + (herby.length ? 12.4 * s : 0)); });
  };
  const podMarka = [0.25, 0.75].filter((u) => tlo(u, 16 * s, 1.3) < 0.94), podHerb = [0.5, 0].filter((u) => tlo(u, 14 * s) < 0.94);
  const rysuj = (znak: HTMLImageElement | null, ob: HTMLImageElement[]) => {
    for (const u of podMarka) naBokach([u], (cx) => pole(cx, 21 * s, 17.5 * s)); if (herby.length || p.napis) for (const u of podHerb) naBokach([u], (cx) => pole(cx, 18.5 * s, 18.5 * s));
    napisy(); if (znak) { const r = 17 * s; naBokach([0.25, 0.75], (cx) => x.drawImage(znak, cx - r / 2, sr - 14.5 * s, r, r)); }
    const herb = (q0: HTMLImageElement, cx: number) => { const q = nadruk(q0, b.znak), nw = q.width || 1, nh = q.height || 1, m = Math.min(((nw > nh * 2 ? 31 : 27) * s) / nw, ((p.napis ? 20 : 25) * s) / nh); x.save(); x.shadowColor = "#ffffff"; x.shadowBlur = 1.6 * s; const cy = sr - (p.napis ? 2.6 * s : 0); x.drawImage(q, cx - (nw * m) / 2, cy - (nh * m) / 2, nw * m, nh * m); x.restore(); };
    if (ob.length) { herb(ob[0], 0.5 * w); const d = ob[1] ?? ob[0]; herb(d, 0); herb(d, w); } // jeden bok — rozgrywki, drugi — związek
  };
  if (typeof Image === "undefined") { rysuj(null, []); gotowe?.(); return; }
  if (!zTla) rysuj(null, []);
  void Promise.all([obrazZ(uriZnakuMarki(p.marka.nazwa)), ...herby.map(obrazZ)]).then(([znak, ...hs]) => { if (c.width !== w) return; /* kanwa przejęta przez wersję 4K */ x.putImageData(img, 0, 0); rysuj(znak, hs.filter((q): q is HTMLImageElement => !!q)); gotowe?.(); });
}
const PAMIEC = new Map<string, THREE.CanvasTexture>();
/** Tekstura piłki (sRGB, mipmapy, anizotropia) — wspólna dla wszystkich miejsc sceny. */
export function teksturaPilki(p: PilkaMeczu, o: { zima: boolean; jakosc: number; lekka: boolean }): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const r0 = rozmiarTeksturyPilki(o.jakosc, o.lekka), r = o.lekka ? r0 : naTelefonie(Math.max(r0, zrodlo4k(0.5)), Math.min(2048, Math.max(r0, zrodlo4k(0.5)))), k = // źródło 4K: 4096×2048 (niższe profile — zmniejszenie)
    `${p.id}|${p.dna ? `${p.dna.k}:${p.dna.n}` : ""}|${uriHerbow(p).map((u) => `${u.length}${u.slice(-40)}`).join("+")}|${p.napis ?? ""}|${p.marka.id}|${o.zima ? 1 : 0}|${r}`;
  const jest = PAMIEC.get(k); if (jest) return jest;
  const c = document.createElement("canvas"), cs = o.lekka ? undefined : document.createElement("canvas");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.lekka ? 1 : Math.max(4, anizotropia4k()); t.userData.wspolna = true;
  const bt = cs ? new THREE.CanvasTexture(cs) : undefined; if (bt) { bt.anisotropy = 4; bt.userData.wspolna = true; t.userData.szwy = bt; }
  const wBudzecie = () => { zarejestrujTeksture(t, { nazwa: "pilka", scena: "mecz", bajty: Math.ceil(r * r / 2 * 4 * 4 / 3) }); if (bt) zarejestrujTeksture(bt, { nazwa: "pilka-szwy", scena: "mecz", bajty: Math.ceil(2048 * 1024 * 4 * 4 / 3) }); };
  const szwy = cs ? { c: cs, szer: 2048 } : undefined, szybka = Math.min(r, o.jakosc >= 3 && r <= 1024 ? 1024 : 512);
  rysujPilke(c, p, o.zima, szybka, () => { t.needsUpdate = true; }, szwy); if (bt) bt.needsUpdate = true;
  // PL8: 512 od razu, wzór 4K liczy się w tle i podmienia teksturę (dispose — inny rozmiar na karcie graficznej)
  // telefon: gotowa piłka idzie na kartę skompresowana (2048 × 1024: 2,7 MB zamiast 10,7), a szwy — jedna liczba na piksel — w jednym kanale zamiast czterech (2,7 zamiast 10,7)
  if (bt && urzadzenieMobilne()) bt.format = THREE.RedFormat;
  const doKarty = () => { if (!o.lekka) void skompresuj(t).then((u) => { if (!u) t.needsUpdate = true; }); };
  if (r <= szybka) wBudzecie();
  else t.userData.pelna = pilkaWTle({ wzor: p.wzor, b: barwyNaMecz(p, o.zima), w: r, h: r / 2, dna: p.dna, szwy: szwy?.szer ?? 0 }).then((w) => new Promise<void>((ok) => {
    if (PAMIEC.get(k) !== t) { ok(); return; } // piłka już zwolniona z pamięci
    rysujPilke(c, p, o.zima, r, () => { t.dispose(); t.needsUpdate = true; if (bt) { bt.dispose(); bt.needsUpdate = true; } wBudzecie(); doKarty(); ok(); }, szwy, w ?? undefined);
  }));
  t.needsUpdate = true; PAMIEC.set(k, t); if (PAMIEC.size > 12) { const [k0, t0] = PAMIEC.entries().next().value as [string, THREE.CanvasTexture]; PAMIEC.delete(k0); (t0.userData.szwy as THREE.Texture | undefined)?.dispose(); t0.dispose(); }
  return t;
}

/** Materiał piłki: lekki — Lambert, inaczej Standard z połyskiem powłoki. */
export function materialPilki(p: PilkaMeczu, o: { zima: boolean; jakosc: number; lekka: boolean }): THREE.Material {
  const map = teksturaPilki(p, o) ?? undefined;
  return o.lekka ? new THREE.MeshLambertMaterial({ map, color: map ? 0xffffff : p.baza }) : new THREE.MeshStandardMaterial({ map, color: map ? 0xffffff : p.baza, roughness: 0.38, ...(map?.userData.szwy ? { bumpMap: map.userData.szwy as THREE.Texture, bumpScale: 1.6 } : {}) });
}

/** Podgląd piłki (okno podglądu w UI): kula z cieniowaniem, obrócona do kamery znakiem marki — data URI PNG. */
export function podgladPilki(p: PilkaMeczu, zima: boolean, rozmiar = 160, /** strona: 0 — logo marki, 0,25 — znak rozgrywek (domyślnie między nimi) */ strona?: number): Promise<string> {
  return new Promise((ok) => {
    if (typeof document === "undefined") { ok(""); return; }
    const src = document.createElement("canvas");
    rysujPilke(src, p, zima, 1024, () => {
      const sx = src.getContext("2d")!, sd = sx.getImageData(0, 0, src.width, src.height).data, sw = src.width, shh = src.height;
      const c = document.createElement("canvas"); c.width = c.height = rozmiar; const x = c.getContext("2d")!; const img = x.createImageData(rozmiar, rozmiar); const D = img.data;
      const R = rozmiar / 2 - 1, obrot = strona ?? (p.herby?.length ? 0.16 : 0);
      for (let j = 0; j < rozmiar; j++) for (let i = 0; i < rozmiar; i++) {
        const nx = (i - rozmiar / 2) / R, ny = -(j - rozmiar / 2) / R, r2 = nx * nx + ny * ny; if (r2 > 1) continue;
        const nz = Math.sqrt(1 - r2);
        // kierunek na kuli: między znakiem marki (u = 0.25) a naklejką rozgrywek (u = 0.5), lekkie pochylenie
        const t = strona === undefined ? 0.35 : 0.12, dy = ny * Math.cos(t) + nz * Math.sin(t), dz = -ny * Math.sin(t) + nz * Math.cos(t);
        const fi = Math.atan2(dz, -nx), u = (((fi / (2 * Math.PI) + obrot) % 1) + 1) % 1, v = Math.acos(Math.max(-1, Math.min(1, dy))) / Math.PI;
        const si = Math.min(sw - 1, Math.floor(u * sw)), sj = Math.min(shh - 1, Math.floor(v * shh)), so = (sj * sw + si) * 4;
        const sh = 0.45 + 0.55 * Math.max(0, -0.35 * nx + 0.45 * ny + 0.82 * nz), spec = Math.pow(Math.max(0, -0.3 * nx + 0.5 * ny + 0.81 * nz), 40) * 90;
        const o = (j * rozmiar + i) * 4; D[o] = Math.min(255, sd[so] * sh + spec); D[o + 1] = Math.min(255, sd[so + 1] * sh + spec); D[o + 2] = Math.min(255, sd[so + 2] * sh + spec); D[o + 3] = r2 > 0.985 ? 160 : 255;
      }
      x.putImageData(img, 0, 0); ok(c.toDataURL("image/png"));
    });
  });
}
