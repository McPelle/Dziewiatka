// TEKSTURA PIŁKI MECZOWEJ (łatka 1.11.2): wzór paneli danej piłki (engine/pilkaRozgrywek/wzory — ten sam dla meczu, postumentu,
// zdjęć i podglądu), barwy z katalogu (zimą wersja zimowa), znak NASZEJ marki (logo z generatora, bez tła) i nazwa modelu.
// Bez prawdziwych producentów. Rozdzielczość wg auto-jakości: telefon/tryb lekki 256×128, średni 512×256, wysoki 1024×512;
// tekstury w pamięci podręcznej (klucz: piłka × zima × rozmiar) — kilka meczów pod rząd nie liczy wzoru ponownie.
import * as THREE from "three";
import { anizotropia4k, zarejestrujTeksture, zrodlo4k } from "../jakosc4k/tekstury3d"; // 2.1.18: fundament 4K
import { indeksyTekstury } from "../../engine/pilkaRozgrywek/wzory";
import { barwyNaMecz, type PilkaMeczu } from "../../engine/pilkaRozgrywek";
import { uriLogo } from "../logoSponsora";

const hex = (h: string): [number, number, number] => { const x = h.replace("#", ""); return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)]; };
export const rozmiarTeksturyPilki = (jakosc: number, lekka: boolean): number => (lekka || jakosc <= 0 ? 256 : jakosc >= 3 ? 1024 : 512);

/** Znak marki (sam symbol, bez tła — logo z generatora marek gry). */
export const uriZnakuMarki = (marka: string) => uriLogo(marka, { uklad: "znak", sprzet: true });

/** Rysuje piłkę (equirectangular) na kanwie; `gotowe` — po dorysowaniu znaku marki (obraz ładowany asynchronicznie). */
export function rysujPilke(c: HTMLCanvasElement, p: PilkaMeczu, zima: boolean, szer: number, gotowe?: () => void): void {
  const w = szer, h = szer / 2; c.width = w; c.height = h;
  const x = c.getContext("2d"); if (!x) return;
  const b = barwyNaMecz(p, zima);
  const kol = [b.baza, b.p1, b.p2, b.p3, b.linia].map(hex);
  const img = x.createImageData(w, h); const D = img.data;
  const ix = indeksyTekstury(p.wzor, w, h); // 2.1.24: ten sam wzór co indeksWzoru(kierunekUV) piksel po pikselu, bez trygonometrii na piksel
  for (let q = 0; q < w * h; q++) { const k = kol[ix[q]], o = q * 4; D[o] = k[0]; D[o + 1] = k[1]; D[o + 2] = k[2]; D[o + 3] = 255; }
  x.putImageData(img, 0, 0);
  // napisy przy równiku (najmniejsze zniekształcenie): model po obu stronach znaku, napis rozgrywek (np. „100”) na boku
  const s = h / 128;
  x.fillStyle = b.znak; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = `800 ${Math.round(7 * s)}px Arial, sans-serif`;
  for (const u of [0.25, 0.75]) x.fillText(`${p.marka.nazwa.toUpperCase()} · ${p.model.toUpperCase()}`, u * w, h * 0.5 + 9 * s);
  if (p.napis) { x.font = `900 ${Math.round(12 * s)}px Arial, sans-serif`; x.fillText(p.napis, 0.5 * w, h * 0.5); x.fillText(p.napis, 0.999 * w, h * 0.5); }
  if (typeof Image === "undefined") { gotowe?.(); return; }
  const z = new Image(); z.onload = () => { const r = 15 * s; for (const u of [0.25, 0.75]) x.drawImage(z, u * w - r / 2, h * 0.5 - r * 0.9, r, r); gotowe?.(); }; z.onerror = () => gotowe?.();
  z.src = uriZnakuMarki(p.marka.nazwa);
}

const PAMIEC = new Map<string, THREE.CanvasTexture>();
/** Tekstura piłki (sRGB, mipmapy, anizotropia) — wspólna dla wszystkich miejsc sceny. */
export function teksturaPilki(p: PilkaMeczu, o: { zima: boolean; jakosc: number; lekka: boolean }): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const r0 = rozmiarTeksturyPilki(o.jakosc, o.lekka), r = o.lekka ? r0 : Math.max(r0, zrodlo4k(0.5)), k = // źródło 4K: 4096×2048 (niższe profile — zmniejszenie)
    `${p.id}|${p.marka.id}|${o.zima ? 1 : 0}|${r}`;
  const jest = PAMIEC.get(k); if (jest) return jest;
  const c = document.createElement("canvas");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.lekka ? 1 : Math.max(4, anizotropia4k()); t.userData.wspolna = true; zarejestrujTeksture(t, { nazwa: "pilka", scena: "mecz", bajty: Math.ceil(r * r / 2 * 4 * 4 / 3) });
  rysujPilke(c, p, o.zima, r, () => { t.needsUpdate = true; });
  t.needsUpdate = true; PAMIEC.set(k, t); if (PAMIEC.size > 12) { const [k0, t0] = PAMIEC.entries().next().value as [string, THREE.CanvasTexture]; PAMIEC.delete(k0); t0.dispose(); }
  return t;
}

/** Materiał piłki: lekki — Lambert, inaczej Standard z połyskiem powłoki. */
export function materialPilki(p: PilkaMeczu, o: { zima: boolean; jakosc: number; lekka: boolean }): THREE.Material {
  const map = teksturaPilki(p, o) ?? undefined;
  return o.lekka ? new THREE.MeshLambertMaterial({ map, color: map ? 0xffffff : p.baza }) : new THREE.MeshStandardMaterial({ map, color: map ? 0xffffff : p.baza, roughness: 0.38 });
}

/** Podgląd piłki (okno podglądu w UI): kula z cieniowaniem, obrócona do kamery znakiem marki — data URI PNG. */
export function podgladPilki(p: PilkaMeczu, zima: boolean, rozmiar = 160): Promise<string> {
  return new Promise((ok) => {
    if (typeof document === "undefined") { ok(""); return; }
    const src = document.createElement("canvas");
    rysujPilke(src, p, zima, 512, () => {
      const sx = src.getContext("2d")!, sd = sx.getImageData(0, 0, src.width, src.height).data, sw = src.width, shh = src.height;
      const c = document.createElement("canvas"); c.width = c.height = rozmiar; const x = c.getContext("2d")!; const img = x.createImageData(rozmiar, rozmiar); const D = img.data;
      const R = rozmiar / 2 - 1;
      for (let j = 0; j < rozmiar; j++) for (let i = 0; i < rozmiar; i++) {
        const nx = (i - rozmiar / 2) / R, ny = -(j - rozmiar / 2) / R, r2 = nx * nx + ny * ny; if (r2 > 1) continue;
        const nz = Math.sqrt(1 - r2);
        // kierunek na kuli: znak marki (u = 0.25) zwrócony do widza, lekkie pochylenie
        const t = 0.35, dy = ny * Math.cos(t) + nz * Math.sin(t), dz = -ny * Math.sin(t) + nz * Math.cos(t);
        const fi = Math.atan2(dz, -nx), u = (((fi / (2 * Math.PI)) % 1) + 1) % 1, v = Math.acos(Math.max(-1, Math.min(1, dy))) / Math.PI;
        const si = Math.min(sw - 1, Math.floor(u * sw)), sj = Math.min(shh - 1, Math.floor(v * shh)), so = (sj * sw + si) * 4;
        const sh = 0.45 + 0.55 * Math.max(0, -0.35 * nx + 0.45 * ny + 0.82 * nz), spec = Math.pow(Math.max(0, -0.3 * nx + 0.5 * ny + 0.81 * nz), 40) * 90;
        const o = (j * rozmiar + i) * 4; D[o] = Math.min(255, sd[so] * sh + spec); D[o + 1] = Math.min(255, sd[so + 1] * sh + spec); D[o + 2] = Math.min(255, sd[so + 2] * sh + spec); D[o + 3] = r2 > 0.985 ? 160 : 255;
      }
      x.putImageData(img, 0, 0); ok(c.toDataURL("image/png"));
    });
  });
}
