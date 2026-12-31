// Rysowanie flag kibiców generatorem (oryginalny rysunek, żadnych zdjęć): układ pól, kolory, napis, symbol.
// Wspólne dla 3D (canvas → tekstura w Mecz3D/flagaMesh) i 2D (FlagaSvg.tsx używa geometriiFlagi).
// Dane: engine/flagi.ts → Flaga.wyglad (prawdziwe flagi ze scripts/kibice/flagi) albo tło + obszycie w barwach klubu.
import { GODLO_RP_URI } from "../data/godloRpDane";
import type { Flaga, WygladFlagi } from "../engine/flagi";

export interface Pole { x: number; y: number; w: number; h: number; kolor: string; ksztalt?: "prost" | "ukos" | "krzyz" | "pol_ukos" | "krzyz_ukos" }
/** Proporcje (szer./wys.) wg kształtu: płot 4:1, transparent 6:1, sektorówka 3:2, kij 3:2. */
// Fonty napisów (OFL, src/ui/zasoby/fontyFlag.ts) — wczytywane leniwie przy pierwszej fladze z krojem gotyk/pędzel/skrypt;
// po wczytaniu rysunki czekające (tekstury 3D) są odświeżane przez naFontyFlag.
const RODZINA: Record<string, string> = { gotyk: "FlagaGotyk", pedzel: "FlagaPedzel", skrypt: "FlagaSkrypt" };
let fontyGotowe = false, fontyStart: Promise<void> | null = null;
const czekajace: (() => void)[] = [];
export const fontyFlagGotowe = () => fontyGotowe;
export function wczytajFontyFlag(): Promise<void> {
  if (fontyStart) return fontyStart;
  if (typeof document === "undefined" || typeof FontFace === "undefined") return (fontyStart = Promise.resolve());
  fontyStart = import("./zasoby/fontyFlag").then(async ({ FONTY_FLAG }) => {
    for (const v of Object.values(FONTY_FLAG)) { const ff = new FontFace(v.rodzina, `url(data:font/woff;base64,${v.woff})`); await ff.load(); (document as any).fonts.add(ff); }
    fontyGotowe = true; czekajace.splice(0).forEach((cb) => cb());
  }).catch(() => { fontyGotowe = true; czekajace.splice(0); });
  return fontyStart;
}
/** Odrysuj po wczytaniu fontów (tylko gdy flaga ma krój i fonty jeszcze nie są gotowe). */
export function naFontyFlag(f: Pick<Flaga, "wyglad">, cb: () => void) { if (f.wyglad?.font && !fontyGotowe) { czekajace.push(cb); void wczytajFontyFlag(); } }
export const rodzinaFontu = (font?: string) => (font ? RODZINA[font] : undefined);
export const proporcjaFlagi = (f: Pick<Flaga, "wyglad">) => f.wyglad?.pr ?? ({ plot: 4, transparent: 6, sektorowka: 1.5, kij: 1.5 })[f.wyglad?.ks ?? "plot"];

/** Wygląd z danych albo domyślny (tło kolory[0], obszycie kolory[1], połowa w barwach zgody). */
export function wygladFlagi(f: Flaga): WygladFlagi {
  if (f.wyglad) return f.wyglad;
  return { u: "obszycie", k: [f.kolory[0], f.kolory[1]] };
}

/** Pola flagi w jednostkach 0..1 (x, y od lewego górnego rogu) — prostokąty; ukos/krzyż jako pola specjalne. */
export function polaFlagi(w: WygladFlagi): Pole[] {
  const k = w.k.length ? w.k : ["#ffffff"], a = k[0], b = k[1] ?? k[0];
  const P = (x: number, y: number, ww: number, h: number, kolor: string): Pole => ({ x, y, w: ww, h, kolor });
  switch (w.u) {
    case "gladka": return [P(0, 0, 1, 1, a)];
    case "pasy_poziom": return k.map((c, i) => P(0, i / k.length, 1, 1 / k.length, c));
    case "pasy_pion": return k.map((c, i) => P(i / k.length, 0, 1 / k.length, 1, c));
    case "pol_pion": return [P(0, 0, 0.5, 1, a), P(0.5, 0, 0.5, 1, b)];
    case "ramka": return [P(0, 0, 1, 1, b), P(0.04, 0.12, 0.92, 0.76, a)];
    case "szachownica": { const o: Pole[] = []; for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) o.push(P(x / 8, y / 2, 1 / 8, 1 / 2, (x + y) % 2 ? b : a)); return o; }
    case "ukos": return [P(0, 0, 1, 1, a), { ...P(0, 0, 1, 1, b), ksztalt: "ukos" }];
    case "pasy_dwa": return Array.from({ length: 6 }, (_, i) => P(i < 3 ? 0 : 0.5, (i % 3) / 3, 0.5, 1 / 3, w.k[i] ?? a));
    case "pol_ukos": return [P(0, 0, 1, 1, a), { ...P(0, 0, 1, 1, b), ksztalt: "pol_ukos" }];
    case "krzyz_ukos": return [P(0, 0, 1, 1, a), { ...P(0, 0, 1, 1, b), ksztalt: "krzyz_ukos" }];
    case "krzyz": return [P(0, 0, 1, 1, a), { ...P(0, 0, 1, 1, b), ksztalt: "krzyz" }];
    case "obszycie": default: return [P(0, 0, 1, 1, a), P(0, 0, 1, 0.17, b), P(0, 0.83, 1, 0.17, b)];
  }
}

const jasnosc = (hex: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim()); if (!m) return 0.5; const v = parseInt(m[1], 16); return (((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11) / 255; };
/** Kolor napisu: z danych albo kontrastowy do pola pod napisem (środek flagi). */
export function kolorNapisu(w: WygladFlagi): string {
  if (w.n) return w.n;
  const pola = polaFlagi(w).filter((p) => !p.ksztalt && p.x <= 0.5 && p.x + p.w >= 0.5 && p.y <= 0.5 && p.y + p.h >= 0.5);
  const tlo = pola.length ? pola[pola.length - 1].kolor : w.k[0];
  return jasnosc(tlo) > 0.55 ? "#111111" : "#ffffff";
}

function symbol(g: CanvasRenderingContext2D, sym: string, cx: number, cy: number, r: number, k1: string, k2: string) {
  g.save(); g.translate(cx, cy); g.lineWidth = Math.max(1, r * 0.08); g.strokeStyle = "#111";
  g.beginPath();
  if (sym === "gwiazda") { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.42 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fillStyle = k2; g.fill(); g.stroke(); }
  else if (sym === "korona") { g.moveTo(-r, r * 0.5); g.lineTo(-r, -r * 0.4); g.lineTo(-r * 0.5, r * 0.05); g.lineTo(0, -r * 0.7); g.lineTo(r * 0.5, r * 0.05); g.lineTo(r, -r * 0.4); g.lineTo(r, r * 0.5); g.closePath(); g.fillStyle = "#e8c23a"; g.fill(); g.stroke(); }
  else if (sym === "kotwica") { g.strokeStyle = k2; g.lineWidth = r * 0.18; g.moveTo(0, -r * 0.8); g.lineTo(0, r * 0.8); g.moveTo(-r * 0.4, -r * 0.45); g.lineTo(r * 0.4, -r * 0.45); g.moveTo(-r * 0.8, r * 0.2); g.quadraticCurveTo(-r * 0.6, r * 0.9, 0, r * 0.8); g.quadraticCurveTo(r * 0.6, r * 0.9, r * 0.8, r * 0.2); g.stroke(); g.beginPath(); g.arc(0, -r * 0.85, r * 0.15, 0, Math.PI * 2); g.stroke(); }
  else { // herb / tarcza w barwach klubu (oryginalny uproszczony znak — nie kopia herbu)
    g.moveTo(-r * 0.75, -r * 0.85); g.lineTo(r * 0.75, -r * 0.85); g.lineTo(r * 0.75, r * 0.1); g.quadraticCurveTo(r * 0.7, r * 0.75, 0, r); g.quadraticCurveTo(-r * 0.7, r * 0.75, -r * 0.75, r * 0.1); g.closePath();
    g.fillStyle = k1; g.fill(); g.save(); g.clip(); g.fillStyle = k2; g.fillRect(-r, -r, r, r * 2); g.restore(); g.stroke();
  }
  g.restore();
}

/** Uścisk dłoni (znak układu dwóch klubów): dwie białe dłonie w czarnym obrysie. */
function uscisk(g: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  g.save(); g.translate(cx, cy); g.fillStyle = "#ffffff"; g.strokeStyle = "#15151a"; g.lineJoin = g.lineCap = "round"; g.lineWidth = r * 0.09;
  const ks = (p: number[][]) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x * r, y * r) : g.moveTo(x * r, y * r))); g.closePath(); g.fill(); g.stroke(); };
  ks([[1, 0.95], [0.45, 0.95], [-0.1, 0.35], [-0.2, -0.45], [0.2, -0.75], [0.75, -0.5], [0.95, 0.1]]); // prawa dłoń z przedramieniem
  ks([[-1, 0.95], [-0.95, 0.35], [-0.75, -0.2], [0.1, -0.7], [0.42, -0.5], [0.3, -0.22], [0.62, -0.05], [0.55, 0.3], [-0.05, 0.6], [-0.4, 0.95]]); // lewa z kciukiem na wierzchu
  for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse((-0.78 + i * 0.27) * r, (-0.42 - i * 0.13) * r, r * 0.17, r * 0.2, -0.5, 0, Math.PI * 2); g.fill(); g.stroke(); } // palce prawej dłoni
  g.beginPath(); g.moveTo(-0.15 * r, 0.05 * r); g.lineTo(0.3 * r, -0.22 * r); g.stroke(); g.restore();
}
/** Flaga odczytana ze zdjęcia (wyglad.st = „z”): pola, napis w kroju i miejscu jak na zdjęciu, herb klubu z lewej, z prawej albo między literami, małe napisy u góry i u dołu. */
export function rysujFlageZeZdjecia(g: CanvasRenderingContext2D, f: Flaga, W: number, H: number, herb?: HTMLImageElement | null) {
  const w = wygladFlagi(f), k = w.k, n = kolorNapisu(w), rodz = rodzinaFontu(w.font); if (rodz && !fontyGotowe) void wczytajFontyFlag(); const kr = (px: number, m = false) => (rodz && !m ? `${px}px "${rodz}", Arial, sans-serif` : `900 ${px}px Arial, sans-serif`);
  if (w.hp === "F") { if (herb && herb.naturalWidth > 0) g.drawImage(herb, 0, 0, W, H); else { g.fillStyle = k[0]; g.fillRect(0, 0, W, H); } return; } /* zwykła flaga kraju na całym płótnie */
  if (w.u === "ramka") { const b = H * 0.07; g.fillStyle = k[1] ?? k[0]; g.fillRect(0, 0, W, H); g.fillStyle = k[0]; g.fillRect(b, b, W - 2 * b, H - 2 * b); } else for (const p of polaFlagi(w)) { g.fillStyle = p.kolor; g.beginPath(); if (p.ksztalt === "pol_ukos") { g.moveTo(W, 0); g.lineTo(W, H); g.lineTo(0, H); g.fill(); } else if (p.ksztalt === "krzyz_ukos") { const b = H * 0.13; g.moveTo(0, 0); g.lineTo(b * 1.6, 0); g.lineTo(W, H - b); g.lineTo(W, H); g.lineTo(W - b * 1.6, H); g.lineTo(0, b); g.fill(); g.beginPath(); g.moveTo(W, 0); g.lineTo(W, b); g.lineTo(b * 1.6, H); g.lineTo(0, H); g.lineTo(0, H - b); g.lineTo(W - b * 1.6, 0); g.fill(); } else if (p.ksztalt === "krzyz") { g.fillRect(0, H * 0.32, W, H * 0.36); g.fillRect(W * 0.4, 0, W * 0.2, H); } else if (p.ksztalt === "ukos") { g.moveTo(W * 0.15, 0); g.lineTo(W * 0.35, 0); g.lineTo(W * 0.85, H); g.lineTo(W * 0.65, H); g.fill(); } else g.fillRect(p.x * W, p.y * H, p.w * W + 1, p.h * H + 1); }
  const pasek = (y: number) => { const p = polaFlagi(w).filter((q) => !q.ksztalt && q.x <= 0.5 && q.x + q.w >= 0.5 && q.y <= y && q.y + q.h >= y).pop(); return p?.kolor ?? k[0]; }, kontr = (t: string) => (Math.abs(jasnosc(n) - jasnosc(t)) > 0.3 ? n : jasnosc(t) > 0.55 ? (k.find((c) => jasnosc(c) < 0.45) ?? "#111111") : "#ffffff");
  /* litera w kolorze jednego z pól znikała: bez obwódki ze zdjęcia dostaje cienką, kontrastową */ const obw = w.o ?? ((w.u === "pasy_poziom" && k.length === 3 && Math.abs(jasnosc(k[1]) - jasnosc(n)) < 0.2) || (/^(pasy_pion|pol_|krzyz_ukos|szach|ukos)/.test(w.u) && k.some((c) => Math.abs(jasnosc(c) - jasnosc(n)) < 0.2)) ? (jasnosc(n) > 0.55 ? "#15151a" : "#ffffff") : undefined);
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; const ram = w.u === "ramka" ? 0.1 : 0.03, mal = H * (w.u === "obszycie" ? 0.115 : W / H > 4 ? 0.15 : 0.13) /* na pasie obszycia (17%) mieści się w pasie */, maly = (t: string, y: number) => { let px = mal; g.font = kr(px, true); const sz = g.measureText(t).width; if (sz > W * 0.86) px *= (W * 0.86) / sz; g.font = kr(px, true); const kt = w.u === "ramka" ? kontr(k[0]) : kontr(pasek(y / H)); g.fillStyle = kt; if (/^(pol_|krzyz|szach|pasy_pion|pasy_dwa|ukos)/.test(w.u)) { g.strokeStyle = jasnosc(kt) > 0.55 ? "#15151a" : "#ffffff"; g.lineWidth = px * 0.28; g.strokeText(t, W / 2, y); } g.fillText(t, W / 2, y); };
  const y0 = w.u === "obszycie" && w.g ? H * 0.19 : H * ram + (w.g ? mal * 1.25 : 0), y1 = w.u === "obszycie" && w.d ? H * 0.81 : H * (1 - ram) - (w.d ? mal * 1.25 : 0); if (w.g) maly(w.g, w.u === "obszycie" ? H * 0.092 : H * ram + mal * 0.72); if (w.d) maly(w.d, w.u === "obszycie" ? H * 0.922 : H * (1 - ram) - mal * 0.62);
  const znak = (cx: number, cy: number, R: number) => { if (herb && herb.naturalWidth > 0) { const a = herb.naturalWidth / herb.naturalHeight, hw = a > 1 ? 2 * R : 2 * R * a, hh = a > 1 ? (2 * R) / a : 2 * R; g.drawImage(herb, cx - hw / 2, cy - hh / 2, hw, hh); } else symbol(g, "herb", cx, cy, R, k[0], k[1] ?? n); };
  /** jeden napis w prostokącie: cała wysokość i szerokość, litery rozciągnięte najwyżej półtora raza */
  const pisz = (t: string, a: number, b: number, c: number, d: number, kol = n) => { if (!t) return; let px = (d - c) * (rodz ? 1.0 : 1.12); g.font = kr(px); let sz = g.measureText(t).width; const ws = Math.min(1.45, (b - a) / Math.max(1, sz)), sx = Math.max(0.72, ws); if (ws < 0.72) { px *= ws / 0.72; g.font = kr(px); sz = g.measureText(t).width; } g.save(); g.translate((a + b) / 2, (c + d) / 2 + px * 0.04); g.scale(sx, 1); (globalThis as { __napisy?: { t: string; f: string; h: number; ok: boolean }[] }).__napisy?.push({ t, f: f.tekst, h: px / H, ok: (() => { const mr = w.u === "ramka" ? H * 0.07 : 0; return (a + b) / 2 - (sz * sx) / 2 > mr - 1 && (a + b) / 2 + (sz * sx) / 2 < W - mr + 1 && c > mr - 1 && d < H - mr + 1; })() }); if (obw) { g.strokeStyle = obw; g.lineWidth = px * 0.16; g.strokeText(t, 0, 0); } g.fillStyle = kol; g.fillText(t, 0, 0); g.restore(); };
  const L = Math.max(W * 0.03 + H * ram * 0.4, w.u === "ramka" ? H * 0.1 : 0) /* napis także w wewnętrznej ramce */, P = W - L, hS = /S(\d+)U?$/.exec(w.hp ?? ""), usc = /U$/.test(w.hp ?? ""), my = (y0 + y1) / 2, wys = y1 - y0, R = Math.min(wys * 0.46, W * 0.17); let a = L, b = P;
  /* ostatnie słowo w osobnym, dolnym rzędzie na całą szerokość: „M” — herb pośrodku górnego rzędu (FAN | herb | CLUB / CHICAGO), „G” — herb z lewej nad dolnym rzędem */
  if (w.hp === "M" || w.hp === "G") { const sl = f.tekst.split(" "), dol = sl.pop()!, gora = sl, pas = w.u === "pasy_poziom" ? k.length : 0, yD = pas >= 3 ? H * (1 - 1 / pas) : H * 0.52, m0 = w.hp === "M", R3 = m0 ? Math.min(H * 0.27, W * 0.17) : Math.min(yD * 0.47, W * 0.19);
    if (m0) { const hg = pas >= 3 ? H / pas : H * 0.46, q = Math.ceil(gora.length / 2); pisz(gora.slice(0, q).join(" "), L, W / 2 - R3 * 1.05, H * 0.04, hg * 0.98); pisz(gora.slice(q).join(" "), W / 2 + R3 * 1.05, P, H * 0.04, hg * 0.98); pisz(dol, L, P, yD + H * 0.02, H * 0.97); znak(W / 2, H * 0.31, R3); }
    else { znak(L + R3, yD / 2, R3); const a3 = L + R3 * 2.2, h3 = yD / Math.max(1, gora.length); gora.forEach((t, i) => pisz(t, a3, P, h3 * (i + 0.08), h3 * (i + 0.94))); pisz(dol, L, P, yD + H * 0.02, H * 0.97); } return; }
  if (w.hp?.includes("L")) { znak(a + R, my, R); a += R * 2.25; } if (w.hp?.includes("P")) { znak(b - R, my, R); b -= R * 2.25; }
  /* litery w kolorze skrajnych pasów mieszczą się na środkowym pasie */ const srodek = w.u === "pasy_poziom" && k.length === 3 && !w.o && Math.abs(jasnosc(n) - jasnosc(k[0])) < 0.25, polowa = w.u === "pasy_poziom" && k.length === 2 && !w.o && Math.min(Math.abs(jasnosc(n) - jasnosc(k[0])), Math.abs(jasnosc(n) - jasnosc(k[1]))) < 0.3 ? (Math.abs(jasnosc(n) - jasnosc(k[1])) > Math.abs(jasnosc(n) - jasnosc(k[0])) ? 2 : 1) : 0, obsz = w.u === "obszycie" && !w.o && Math.abs(jasnosc(n) - jasnosc(k[1] ?? k[0])) < 0.25 /* litery w kolorze obszycia: tylko na polu między pasami */, c = obsz ? Math.max(y0, H * 0.2) : polowa === 2 ? H * 0.54 : w.u === "krzyz" ? H * 0.37 : srodek ? Math.max(y0, H * 0.35) : y0 + wys * 0.1, d = obsz ? Math.min(y1, H * 0.8) : polowa === 1 ? H * 0.46 : w.u === "krzyz" ? H * 0.63 : srodek ? Math.min(y1, H * 0.65) : y1 - wys * 0.1;
  if (w.n2) { const sl = f.tekst.split(" "), n1 = sl.length < 2 ? 1 : sl.reduce((q, _, i) => (i && Math.abs(sl.slice(0, i).join(" ").length - sl.slice(i).join(" ").length) < Math.abs(sl.slice(0, q).join(" ").length - sl.slice(q).join(" ").length) ? i : q), 1); pisz(sl.slice(0, n1).join(" "), a, b, H * 0.07, H * 0.46); pisz(sl.slice(n1).join(" "), a, b, H * 0.54, H * 0.93, w.n2); }
  else if (hS && Number(hS[1]) === 0 && f.tekst.includes(" ") && f.tekst.length * 0.62 > (W / (wys * 0.24)) * 1.15) { /* długi napis: dwa rzędy — nad herbem i pod nim (albo oba nad herbem, gdy u dołu jest mały napis) */ const sl = f.tekst.split(" "), n1 = sl.reduce((q, _, i) => (i && Math.abs(sl.slice(0, i).join(" ").length - sl.slice(i).join(" ").length) < Math.abs(sl.slice(0, q).join(" ").length - sl.slice(q).join(" ").length) ? i : q), 1), t1 = sl.slice(0, n1).join(" "), t2 = sl.slice(n1).join(" "), q = wys * 0.23; if (w.d) { pisz(t1, L, P, y0, y0 + q * 0.92); pisz(t2, L, P, y0 + q, y0 + q * 1.92); } else { pisz(t1, L, P, y0, y0 + q); pisz(t2, L, P, y1 - q, y1); } const a0 = y0 + q * (w.d ? 2 : 1.05), b0 = w.d ? y1 : y1 - q * 1.05; znak(W / 2, (a0 + b0) / 2, Math.min((b0 - a0) * 0.49, W * 0.42)); }
  else if (hS && Number(hS[1]) === 0) { const q = wys * 0.24; pisz(f.tekst, L, P, y0 + wys * 0.02, y0 + q); const R2 = Math.min((wys - q) * 0.47, W * 0.42); znak(W / 2, y0 + q + (wys - q) / 2, R2); }
  else if (hS) { const m = Number(hS[1]), R2 = Math.min(wys * 0.48, W * 0.2), l = f.tekst.slice(0, m).trim(), p = f.tekst.slice(m).trim(), s = W / 2 + (l.length - p.length) * (W / (l.length + p.length + 4)) * 0.4; pisz(l, a, s - R2 * 1.1, c, d); pisz(p, s + R2 * 1.1, b, c, d); if (usc) uscisk(g, s, my, R2); else znak(s, my, R2); }
  else { const sl = f.tekst.split(" "), dwa = sl.length > 1 && f.tekst.length * 0.62 > ((b - a) / (d - c)) * 1.75; if (!dwa) pisz(f.tekst, a, b, c, d); else { let naj = 1, roz = 1e9; for (let i = 1; i < sl.length; i++) { const q = Math.abs(sl.slice(0, i).join(" ").length - sl.slice(i).join(" ").length); if (q < roz) { roz = q; naj = i; } } const h2 = (d - c) / 2; pisz(sl.slice(0, naj).join(" "), a, b, c, c + h2 * 0.95); pisz(sl.slice(naj).join(" "), a, b, c + h2 * 1.05, d); } }
}

/** Rysuje flagę na kontekście canvas 2D w prostokącie W×H (od 0,0). */
export function rysujFlage(g: CanvasRenderingContext2D, f: Flaga, W: number, H: number, herb?: HTMLImageElement | null) {
  const w = wygladFlagi(f); if (w.st === "z" && w.pr) { rysujFlageZeZdjecia(g, f, W, H, herb); return; }
  for (const p of polaFlagi(w)) {
    g.fillStyle = p.kolor;
    if (p.ksztalt === "ukos") { g.beginPath(); g.moveTo(W * 0.15, 0); g.lineTo(W * 0.35, 0); g.lineTo(W * 0.85, H); g.lineTo(W * 0.65, H); g.closePath(); g.fill(); }
    else if (p.ksztalt === "krzyz") { g.fillRect(0, H * 0.4, W, H * 0.2); g.fillRect(W * 0.3, 0, W * 0.08, H); }
    else g.fillRect(p.x * W, p.y * H, p.w * W + 1, p.h * H + 1);
  }
  if (f.kolory2 && !f.wyglad) { // flaga zgody — druga połowa w barwach zgody
    g.fillStyle = f.kolory2[0]; g.fillRect(W / 2, 0, W / 2, H); g.fillStyle = f.kolory2[1]; g.fillRect(W / 2, 0, W / 2, H * 0.17); g.fillRect(W / 2, H * 0.83, W / 2, H * 0.17);
    g.fillStyle = "#ffffff"; g.fillRect(W / 2 - 3, 0, 6, H);
  }
  let x0 = 0;
  if (w.sym) {
    const r = Math.min(H * 0.36, W * 0.07), cx = W * 0.02 + r * 1.1;
    if (w.sym === "herb" && herb && herb.naturalWidth > 0) { // herb klubu z assets (ten sam plik co w grze), gdy na zdjęciu flaga ma herb
      const a = herb.naturalWidth / herb.naturalHeight, s = r * 2, hw = a > 1 ? s : s * a, hh = a > 1 ? s / a : s;
      g.drawImage(herb, cx - hw / 2, H * 0.5 - hh / 2, hw, hh);
    } else symbol(g, w.sym, cx, H * 0.5, r, w.k[0], w.k[1] ?? kolorNapisu(w));
    x0 = W * 0.02 + r * 2.3;
  }
  const t = f.tekst.slice(0, 64), sz = W - x0 - W * 0.04;
  let r = Math.round(H * (w.ks === "transparent" ? 0.62 : 0.5));
  const rodz = rodzinaFontu(w.font); if (rodz && !fontyGotowe) void wczytajFontyFlag();
  const font = () => (rodz ? `${r}px "${rodz}", Arial, sans-serif` : `bold ${r}px Arial, sans-serif`);
  g.font = font(); while (g.measureText(t).width > sz && r > 8) { r -= 1; g.font = font(); }
  // długi napis (hasło na transparencie) — w dwóch wierszach, jak na prawdziwej fladze, zamiast drobnych liter
  const sl = t.split(" "), dwa = sl.length > 2 && (w.ks === "transparent" || w.ks === "sektorowka" ? r < H * 0.3 : r < H * 0.2);
  let linie = [t];
  if (dwa) {
    let best = 1, roz = Infinity;
    for (let i = 1; i < sl.length; i++) { const d = Math.abs(sl.slice(0, i).join(" ").length - sl.slice(i).join(" ").length); if (d < roz) { roz = d; best = i; } }
    linie = [sl.slice(0, best).join(" "), sl.slice(best).join(" ")];
    r = Math.round(H * 0.36); g.font = font(); while (Math.max(...linie.map((l) => g.measureText(l).width)) > sz && r > 8) { r -= 1; g.font = font(); }
  }
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  // obwódka liter: grubsza na flagach w pasy (napis przechodzi przez pola różnych kolorów — jak obszyte litery na prawdziwych flagach)
  const kn = kolorNapisu(w); g.lineWidth = Math.max(1.5, r * (w.u === "pasy_poziom" || w.u === "pasy_pion" || w.u === "szachownica" ? 0.16 : 0.08)); g.strokeStyle = jasnosc(kn) > 0.55 ? "rgba(0,0,0,0.75)" : "rgba(255,255,255,0.5)";
  const cx = x0 + (W - x0) / 2; g.fillStyle = kn;
  linie.forEach((l, i) => { const y = linie.length === 1 ? H * 0.53 : H * (i ? 0.7 : 0.36); g.strokeText(l, cx, y); g.fillText(l, cx, y); });
}

/** Herb klubu do flagi z symbolem „herb” (odczytanym ze zdjęcia): wczytuje obrazek z assets i woła cb po załadowaniu. */
export function naHerbFlagi(f: Flaga, uri0: string | undefined, cb: (im: HTMLImageElement) => void) {
  const uri = f.wyglad?.godlo ? GODLO_RP_URI : uri0;
  if (!uri || f.wyglad?.sym !== "herb" || typeof Image === "undefined") return;
  const im = new Image(); im.onload = () => cb(im); im.src = uri;
}
