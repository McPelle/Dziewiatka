// Rysowanie opraw z generatora kibiców (engine/generatorKibicow → OprawaGen.render, format wersja 1):
// warstwy płótna (tło w układzie barw, motyw, herb, napis, liczba, kartoniada, folie, flagi, szaliki, pas dolny)
// na teksturze canvas oraz flagi na kijach jako rekwizyty 3D (rekwizytyKibicow) rozstawione w obrysie młyna.
import { malujFlageKadry } from "./malowanaFlagaKadry"; import { poleKadry } from "../../../engine/trybunyKibicow/wzoryKadry";
import * as THREE from "three";
import type { OprawaRender, WarstwaOprawy } from "../../../engine/generatorKibicow/typy";
import { rekwizytyKibicow, type Rekwizyty } from "./flagi";
import type { Obrys } from "./naTrybunie";
import { fontyFlagGotowe, wczytajFontyFlag } from "../../flagaRysunek";
import { malujScene } from "./malowanaScena";
import { malujMotyw } from "./malowaneMotywy";
import { ulozWarstwyOprawy, type WarstwaUlozona } from "./ukladOprawy";
import { krajZPodpisu, obrazFlagiKraju, teksturaFlagiKraju } from "./flagaKraju3d";

const los = (z: number) => () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };
const hasz = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
const CZCIONKI: Record<string, string> = { blok: "900 {r}px Arial, sans-serif", gotyk: "bold {r}px 'Times New Roman', serif", pismo: "italic bold {r}px Georgia, serif", szablon: "bold {r}px Impact, 'Arial Black', sans-serif" };

function tlo(g: CanvasRenderingContext2D, W: number, H: number, uklad: string, kol: string[], y0 = 0, h0 = H) {
  const a = kol[0], b = kol[1] ?? kol[0], c = kol[2];
  const naprz = (i: number) => (c && i % 3 === 2 ? c : i % 2 ? a : b);
  g.save(); g.beginPath(); g.rect(0, y0, W, h0); g.clip();
  g.fillStyle = a; g.fillRect(0, y0, W, h0);
  if (uklad === "pasy_pion") for (let i = 0; i < 16; i++) { g.fillStyle = naprz(i); g.fillRect(i * W / 16, y0, W / 16 + 1, h0); }
  else if (uklad === "pasy_poziom") for (let i = 0; i < 6; i++) { g.fillStyle = naprz(i); g.fillRect(0, y0 + i * h0 / 6, W, h0 / 6 + 1); }
  else if (uklad === "szachownica") for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * W / 16, y0 + y * h0 / 4, W / 16 + 1, h0 / 4 + 1); }
  else if (uklad === "ukos") { g.fillStyle = b; for (let i = -6; i < 24; i += 2) { g.beginPath(); g.moveTo(i * 64, y0); g.lineTo(i * 64 + 64, y0); g.lineTo(i * 64 + 64 - h0, y0 + h0); g.lineTo(i * 64 - h0, y0 + h0); g.fill(); } }
  else if (uklad === "promienie") { g.fillStyle = b; for (let i = 0; i < 24; i += 2) { g.beginPath(); g.moveTo(W / 2, y0 + h0 / 2); g.arc(W / 2, y0 + h0 / 2, W, (i / 24) * Math.PI * 2, ((i + 1) / 24) * Math.PI * 2); g.fill(); } }
  else if (uklad === "polowy") { g.fillStyle = b; g.fillRect(0, y0 + h0 / 2, W, h0 / 2 + 1); } // dwa pola jak flaga (biel u góry, czerwień u dołu)
  else if (uklad === "fale") { g.fillStyle = b; for (let y = y0; y < y0 + h0; y += 40) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 32) g.lineTo(x, y + Math.sin(x / 60) * 12); g.lineTo(W, y + 18); g.lineTo(0, y + 18); g.fill(); } }
  else { g.fillStyle = b; g.fillRect(0, y0 + h0 * 0.25, W, h0 * 0.5); }
  g.restore();
}

function napis(g: CanvasRenderingContext2D, W: number, H: number, tekst: string, x: number, y: number, wys: number, kolor: string, czc: string, tloN?: string, maxSzer = 0.9) {
  const t = tekst.toUpperCase();
  let r = Math.round(H * wys); const f = () => (CZCIONKI[czc] ?? CZCIONKI.blok).replace("{r}", String(r));
  g.font = f(); while (g.measureText(t).width > W * maxSzer && r > 14) { r -= 2; g.font = f(); }
  const sz = g.measureText(t).width;
  if (tloN) { g.fillStyle = tloN; g.fillRect(x * W - sz / 2 - r * 0.3, y * H - r * 0.75, sz + r * 0.6, r * 1.5); }
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.lineWidth = Math.max(2, r * 0.1); g.strokeStyle = kolor === "#ffffff" ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.5)"; g.strokeText(t, x * W, y * H);
  g.fillStyle = kolor; g.fillText(t, x * W, y * H);
}

/** 2.2.0: hasło wielkiej sektorówki — czytelne z kamery TV: do trzech wierszy, największe litery, jakie mieszczą się w polu, biel albo czerń z grubą obwódką (bez szarej podkładki). */
function napisWielki(g: CanvasRenderingContext2D, W: number, H: number, tekst: string, x: number, y: number, maxSzer: number, maxWys: number, kolor: string, czc: string, dol: number) {
  const sl = tekst.toUpperCase().split(/\s+/), f = (r: number) => (CZCIONKI[czc] ?? CZCIONKI.blok).replace("{r}", String(r)); let naj = { r: 0, l: [tekst.toUpperCase()] };
  for (let n = 1; n <= Math.min(3, sl.length); n++) { g.font = f(100); const cala = g.measureText(sl.join(" ")).width / n, l: string[] = [""]; for (const s of sl) { const t = l[l.length - 1]; if (t && l.length < n && g.measureText(t + " " + s).width > cala * 1.12) l.push(s); else l[l.length - 1] = t ? `${t} ${s}` : s; }
    const r = Math.floor(Math.min((maxSzer * W * 100) / Math.max(...l.map((q) => g.measureText(q).width)), (maxWys * H) / (l.length * 1.3))); if (r > naj.r) naj = { r, l }; }
  const { r, l } = naj, pol = (l.length * r * 1.3) / 2, ys = Math.max(pol + H * 0.03, Math.min(dol * H - pol - H * 0.02, y * H)), jasny = /^#(f|e|d|c)/i.test(kolor); g.font = f(r); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  l.forEach((q, i) => { const yy = ys - pol + r * 1.3 * (i + 0.52); g.strokeStyle = jasny ? "#0c0d12" : "#ffffff"; g.lineWidth = r * 0.2; g.strokeText(q, x * W, yy); g.fillStyle = jasny ? "#ffffff" : "#0c0d12"; g.fillText(q, x * W, yy); });
}
/** Maska napisu/liczby/kształtu w siatce kartonów (true = kolor 2). */
export function maskaKartonow(wzor: string, kol: number, wie: number, tekst?: string, /** litery rozciągnięte na całą wysokość sektora (kartony w dłoniach widzów) */ pelna: boolean | number = false): (cx: number, cy: number) => boolean {
  if (wzor === "pasy") return (cx) => Math.floor(cx / Math.max(1, Math.round(kol / 10))) % 2 === 1;
  if (wzor === "polowy") return (_, cy) => cy >= wie / 2; // flaga: biel u góry, czerwień u dołu
  if (wzor === "szachownica") return (cx, cy) => (Math.floor(cx / 3) + Math.floor(cy / 3)) % 2 === 1;
  if (wzor === "serce" || wzor === "herb") return (cx, cy) => {
    const x = (cx / kol - 0.5) * 2.4 * (kol / wie) / 3, y = (cy / wie - 0.45) * -2.4;
    return wzor === "serce" ? (x * x + y * y - 1) ** 3 - x * x * y * y * y <= 0 : Math.abs(x) < 0.8 && y < 0.9 && y > -1 + Math.abs(x) * 0.6;
  };
  // napis / liczba — rasteryzacja na małym canvasie
  const c = document.createElement("canvas"); c.width = kol; c.height = wie; const g = c.getContext("2d")!;
  const t = (tekst ?? "").toUpperCase(); let r = wie * 0.8; g.font = `900 ${r}px Arial`; while (g.measureText(t).width > kol * 0.94 && r > 4) { r -= 1; g.font = `900 ${r}px Arial`; }
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; if (pelna) { g.translate(kol / 2, wie / 2); g.scale(1, Math.max(1, (wie * (typeof pelna === "number" ? pelna : 0.72)) / (r * 0.72))); g.fillText(t, 0, r * 0.04); } else g.fillText(t, kol / 2, wie / 2);
  const d = g.getImageData(0, 0, kol, wie).data;
  return (cx, cy) => d[(cy * kol + cx) * 4 + 3] > 100;
}

function warstwa(g: CanvasRenderingContext2D, W: number, H: number, w: WarstwaUlozona, r: () => number, maTlo: boolean, herb: (x: number, y: number, s: number) => void, flaga?: HTMLCanvasElement | null) {
  switch (w.typ) {
    case "tlo": tlo(g, W, H, w.uklad, w.kolory); break;
    case "napis": napis(g, W, H, w.tekst, w.x, w.y, w.wys, w.kolor, w.czcionka, w.tlo, w.maxSzer); break;
    case "liczba": napis(g, W, H, w.tekst, w.x, w.y, w.wys, w.kolor, "blok", undefined, w.maxSzer); break;
    case "herb": herb(w.x * W, w.y * H, w.rozmiar * H); break;
    case "motyw": { // 2.2.0: malowany ręcznie (malowaneMotywy) — bez emoji i bez koła pod spodem
      malujMotyw(g, { ksztalt: w.ksztalt, opis: w.opis, kolory: [w.kolor, w.obrys ?? (w.kolor.toLowerCase() === "#ffffff" ? "#16161a" : "#ffffff")], ziarno: hasz(w.opis + w.x + w.rozmiar) ^ Math.floor(r() * 1e9), napis: /„(.+?)”/.exec(w.opis)?.[1] }, w.x * W, w.y * H, (w.rozmiar * H) / 2);
      break;
    }
    case "kartony": { // dwupoziomowa: kartony w dolnych 38% pod sektorówką
      const y0 = maTlo ? H * 0.62 : 0, h0 = maTlo ? H * 0.38 : H;
      const cw = W / w.kolumny, ch = h0 / w.wiersze, m0 = maskaKartonow(w.wzor, w.kolumny, w.wiersze, w.tekst), m = w.pole === undefined ? m0 : (x: number, y: number) => m0(x, y) !== poleKadry(w.pole!, (x + 0.5) / w.kolumny, (y + 0.5) / w.wiersze, w.kolumny / w.wiersze / 1.4);
      g.fillStyle = "#222"; g.fillRect(0, y0, W, h0);
      for (let cy = 0; cy < w.wiersze; cy++) for (let cx = 0; cx < w.kolumny; cx++) {
        g.fillStyle = r() < 0.015 ? "#777" : m(cx, cy) ? (w.kolory[1] ?? "#fff") : w.kolory[0]; // pojedyncze „dziury” — ktoś nie podniósł kartonu
        g.fillRect(cx * cw + 0.6, y0 + cy * ch + 0.6, cw - 1.2, ch - 1.2);
      }
      break;
    }
    case "folie": for (let k = 0; k < 140; k++) { g.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.25 * w.blysk})`; g.fillRect(r() * W, r() * H, 20 + r() * 40, 3 + r() * 4); } break;
    case "flagi": { if (maTlo) break; /* na płachcie nie ma malowanych prostokątów — flagi trzymają ludzie obok */ // tło pod flagami 3D: kibice w barwach, gęsto
      // P6: kibice rywala reprezentacji — prawdziwa flaga państwa (np. Austria: czerwień–biel–czerwień), nie dwa pola
      for (let k = 0; k < 220; k++) { const x = r() * W, y = r() * H, s = 18 + r() * 26;
        if (flaga) { g.drawImage(flaga, x, y, s, s * (flaga.height / flaga.width)); g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(x + s * 0.55, y, s * 0.12, s * 0.66); }
        else { g.fillStyle = w.kolory[k % w.kolory.length]; g.fillRect(x, y, s, s * 0.66); }
        g.fillStyle = "#3a3a3a"; g.fillRect(x - 2, y, 3, s * 1.3); }
      break;
    }
    case "szaliki": {
      const rz = 7, hh = H / rz;
      g.fillStyle = "#1a1a1a"; g.fillRect(0, 0, W, H);
      for (let i = 0; i < rz; i++) for (let x = (i % 2) * 30; x < W; x += 60) {
        g.save(); g.translate(x, i * hh + hh / 2); g.rotate(w.uklad === "kreci" ? (r() - 0.5) * 1.2 : w.uklad === "w_gorze" ? -0.15 : 0);
        for (let p = 0; p < 6; p++) { g.fillStyle = w.kolory[p % w.kolory.length]; g.fillRect(-26 + p * 9, -hh * 0.18, 9, hh * 0.36); }
        g.restore();
      }
      break;
    }
  }
}

/** Płótno oprawy (w × h metrów) jako siatka z teksturą. `herbUri` — obrazek herbu klubu (opcjonalnie). */
export function meshOprawy(r: OprawaRender, w: number, h: number, herbUri?: string | null): THREE.Mesh {
  const c = document.createElement("canvas"); const gest = w > 24 ? 2 : 1, W = 1024, H = Math.max(64, Math.round((1024 * h) / w)); c.width = W * gest; c.height = H * gest; const g = c.getContext("2d")!; g.scale(gest, gest); // wielkie płótna w 2048 px — hasło ostre z bliska i z kamery TV
  const maTlo = r.warstwy.some((x) => x.typ === "tlo");
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const herb = (x: number, y: number, s: number) => {
    g.fillStyle = "#ffffff"; g.strokeStyle = "#111"; g.lineWidth = 4; g.beginPath(); g.moveTo(x - s * 0.4, y - s * 0.45); g.lineTo(x + s * 0.4, y - s * 0.45); g.lineTo(x + s * 0.4, y + s * 0.05); g.quadraticCurveTo(x, y + s * 0.55, x, y + s * 0.5); g.quadraticCurveTo(x, y + s * 0.55, x - s * 0.4, y + s * 0.05); g.closePath(); g.fill(); g.stroke();
    if (herbUri && typeof Image !== "undefined") { const im = new Image(); im.onload = () => { g.drawImage(im, x - s / 2, y - s / 2, s, s); tex.needsUpdate = true; }; im.src = herbUri; }
  };
  let herbIm: HTMLImageElement | null = null; if (herbUri && typeof Image !== "undefined") { const im = new Image(); im.onload = () => { herbIm = im; rysuj(null); }; im.src = herbUri; }
  if (!fontyFlagGotowe()) void wczytajFontyFlag().then(() => rysuj(null));
  const kraj = krajZPodpisu(r.podpis);
  const rysuj = (flaga: HTMLCanvasElement | null) => {
  g.clearRect(0, 0, W, H);
  const rnd = los(hasz(r.podpis));
  // 2.2.0: płachta malowana jako jedna scena (malowanaScena) — sektorówki i transparenty; kartony, folie, flagi i oprawy reprezentacji po staremu
  if (!flaga && !kraj && !r.szalikiPas?.length && (maTlo || !r.warstwy.some((q) => q.typ === "kartony")) && !r.warstwy.some((q) => q.typ === "folie" || (q.typ === "flagi" && !r.podpis.startsWith("kadra|orzel") && !r.scena?.wielka) /* flagi 3D stoją obok malowanego orła */ || q.typ === "szaliki")) {
    const T = <K extends WarstwaOprawy["typ"]>(t: K) => r.warstwy.find((q): q is Extract<WarstwaOprawy, { typ: K }> => q.typ === t), mo = T("motyw"), hb = T("herb"), li = T("liczba"), tl = T("tlo");
    const ka = T("kartony"), Hs = ka ? Math.round(H * 0.62) : H; // dwupoziomowa: malowana płachta u góry, kartony pod nią
    malujScene(g, W, Hs, gest, { haslo: T("napis")?.tekst ?? "", pas: T("kartony") ? undefined : r.pasDolny?.tekst, kolory: tl?.kolory ?? [mo?.kolor ?? "#1f4fa0", "#ffffff"], motyw: mo ? { ksztalt: mo.ksztalt, opis: mo.opis } : null, liczba: li?.tekst, herb: herbIm, chceHerb: !!hb || (!mo && !li), mala: w < 24 || w / h > 6.5, ziarno: hasz(r.podpis), styl: r.scena?.styl, tow: r.scena?.tow, wielka: r.scena?.wielka, klub: r.scena?.klub, uklad: r.scena?.uklad });
    tkanina(g, W, Hs, hasz(r.podpis)); if (ka) warstwa(g, W, H, ka, rnd, maTlo, () => undefined, null); tex.needsUpdate = true; return;
  }
  if (r.scena?.flaga && !r.szalikiPas?.length) { malujFlageKadry(g, W, H, gest, r.warstwy.flatMap((q) => (q.typ === "napis" ? [q.tekst] : [])).join(" "), r.scena.flaga); tkanina(g, W, H, hasz(r.podpis)); tex.needsUpdate = true; return; } // biało-czerwone płachty kadry
  const dol = r.pasDolny ? (r.szalikiPas?.length ? 0.75 : 0.84) : 1, zLiczba = r.warstwy.some((q) => q.typ === "liczba"), kart = r.warstwy.some((q) => q.typ === "kartony") && maTlo;
  const dwa = r.warstwy.filter((q) => q.typ === "napis").length > 1;
  for (const x of ulozWarstwyOprawy(r.warstwy, W / H)) if (gest > 1 && x.typ === "napis") napisWielki(g, W, H, x.tekst, zLiczba ? 0.5 : x.x, zLiczba ? 0.7 : x.y, zLiczba ? 0.92 : x.maxSzer, kart ? 0.4 : zLiczba ? 0.34 : dwa && dol < 1 ? 0.4 : 0.56 /* dwa wiersze nad pasem dolnym (wędrująca) nie mogą na siebie zachodzić */, x.kolor, x.czcionka, kart ? 0.61 : dol); else if (gest > 1 && x.typ === "liczba") { const sz = Math.min(0.42, x.wys * x.tekst.length * 0.62 * (H / W)); napis(g, W, H, x.tekst, Math.max(sz / 2 + 0.02, Math.min(0.98 - sz / 2, x.x)), Math.min(x.y, 0.27), Math.min(x.wys, 0.46), x.kolor, "blok", undefined, 0.42); } else warstwa(g, W, H, x, rnd, maTlo, herb, flaga); // P6: motyw nigdy nie zasłania hasła
  if (r.szalikiPas?.length) { // P2: rząd szalików klubów nad pasem dolnym (pasy w barwach + frędzle)
    const y0 = H * (r.pasDolny ? 0.76 : 0.88), hh = H * 0.07, n = Math.max(8, Math.round(W / 46));
    for (let i = 0; i < n; i++) { const kol = r.szalikiPas[i % r.szalikiPas.length], x = (i + 0.5) * (W / n), sw = W / n * 0.82;
      g.fillStyle = kol; g.fillRect(x - sw / 2, y0, sw, hh); g.fillStyle = "rgba(255,255,255,0.85)"; g.fillRect(x - sw / 2, y0 + hh * 0.42, sw, hh * 0.16);
      g.fillStyle = kol; for (let f = 0; f < 6; f++) g.fillRect(x - sw / 2 + f * sw / 6 + 1, y0 + hh, 2, hh * 0.3); }
  }
  if (r.pasDolny) { const ph = H * 0.16; g.fillStyle = r.pasDolny.tlo; g.fillRect(0, H - ph, W, ph); napis(g, W, H, r.pasDolny.tekst, 0.5, 1 - 0.08, 0.1, r.pasDolny.kolor, "blok"); }
  if (!kartoniada) tkanina(g, W, H, hasz(r.podpis));
  tex.needsUpdate = true;
  };
  const kartoniada = r.warstwy.length > 0 && r.warstwy.every((x) => x.typ === "kartony");
  rysuj(null); tex.anisotropy = 4;
  if (kraj) void obrazFlagiKraju(kraj).then((f) => { if (f) rysuj(f); });
  return plotnoZFaldami(tex, w, h, kartoniada ? 0 : 1, hasz(r.podpis));
}

/** P6 (punkt 58): faktura TKANINY sektorówki — splot (drobna krata nitek), szwy łączące bryty co ~2,5 m i delikatne
 *  przetarcia farby; rysowane raz na płótnie (zero kosztu na klatkę). */
export function tkanina(g: CanvasRenderingContext2D, W: number, H: number, ziarno = 1) {
  const r = los(ziarno ^ 0x5eed);
  g.save();
  g.globalCompositeOperation = "multiply";
  g.fillStyle = "rgba(0,0,0,0.07)"; for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1); // wątek
  g.fillStyle = "rgba(0,0,0,0.05)"; for (let x = 0; x < W; x += 3) g.fillRect(x, 0, 1, H); // osnowa
  const bryty = Math.max(4, Math.round(W / 90));
  g.fillStyle = "rgba(0,0,0,0.22)"; for (let i = 1; i < bryty; i++) g.fillRect(Math.round((i * W) / bryty), 0, 2, H); // szwy brytów
  g.globalCompositeOperation = "screen";
  for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(255,255,255,${0.03 + r() * 0.05})`; g.fillRect(r() * W, r() * H, 6 + r() * 30, 1 + r() * 2); } // przetarcia
  g.restore();
}

/** P6: płótno z FAŁDAMI i światłem — siatka z pionowymi fałdami (materiał wisi na kibicach, napięty u góry, luźniejszy niżej)
 *  i Lambert (oświetlenie sceny: reflektory w nocy, słońce w dzień) z lekkim samoświeceniem tekstury, żeby hasło było czytelne
 *  także w cieniu dachu. `faldy` 0 — kartoniada (sztywne kartony, płasko). Program Lambert z mapą: wspólny z innymi płótnami. */
export function plotnoZFaldami(tex: THREE.Texture, w: number, h: number, faldy: number, ziarno = 1): THREE.Mesh {
  const sx = faldy > 0 ? Math.min(96, Math.max(16, Math.round(w * 1.4))) : 1, sy = faldy > 0 ? 8 : 1;
  const geo = new THREE.PlaneGeometry(w, h, sx, sy);
  if (faldy > 0) {
    const p = geo.attributes.position as THREE.BufferAttribute, f = (ziarno % 997) / 997 * 6.28;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), v = 0.5 - y / h; // v: 0 u góry (napięte), 1 na dole
      const z = (Math.sin(x * 2.1 + f) * 0.09 + Math.sin(x * 5.3 + f * 1.7) * 0.035) * (0.35 + 0.65 * v) * faldy;
      p.setZ(i, z);
    }
    geo.computeVertexNormals();
  }
  const m = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, emissive: new THREE.Color(0x4a4a4a), emissiveMap: tex });
  return new THREE.Mesh(geo, m);
}

/** Flagi na kijach (warstwa „flagi”) jako rekwizyty 3D rozstawione po obrysie młyna; null, gdy oprawa ich nie ma. */
export function flagiOprawy(r: OprawaRender, ob: Obrys, ziarno = 1): Rekwizyty | null {
  const f = r.warstwy.find((x): x is Extract<WarstwaOprawy, { typ: "flagi" }> => x.typ === "flagi"); if (!f) return null;
  const n = Math.min(140, Math.max(6, Math.round(f.ile / 3))), rnd = los(hasz(r.podpis) ^ ziarno), poz: number[] = [];
  const osX = ob.max.x - ob.min.x < ob.max.z - ob.min.z; // trybuna wzdłuż Z (za linią boczną X) — głębokość w osi X
  const [p0, p1] = osX ? (ob.srX < 0 ? [ob.max.x, ob.min.x] : [ob.min.x, ob.max.x]) : (ob.srZ < 0 ? [ob.max.z, ob.min.z] : [ob.min.z, ob.max.z]);
  for (let i = 0; i < n; i++) { const t = 0.08 + rnd() * 0.8, gl = p0 + t * (p1 - p0), wz = rnd(); // głębokość trybuny: dalej od boiska = wyżej
    const y = ob.min.y + t * (ob.max.y - ob.min.y) + 0.9;
    if (osX) poz.push(gl, y, ob.min.z + wz * (ob.max.z - ob.min.z)); else poz.push(ob.min.x + wz * (ob.max.x - ob.min.x), y, gl); }
  const kraj = krajZPodpisu(r.podpis);
  return rekwizytyKibicow({ pozycje: poz, kolory: [f.kolory[0], f.kolory[1] ?? f.kolory[0]], rodzaj: "drzewce", ziarno: hasz(r.podpis), flaga: kraj ? teksturaFlagiKraju(kraj, [f.kolory[0], f.kolory[1] ?? f.kolory[0]]) : null });
}
