// OTOCZENIE MECZU 3D — oflagowanie młyna i klatki gości (2.2.0, etap 1): ciągła ściana różnych płócien na balustradzie pierwszego
// rzędu (szerokość 2–12 m z długości napisu, miejscami drugi rząd i zakładki, oczka, sznurki, fałdy, obszyty brzeg, nierówne napięcie),
// transparent z hasłem podnoszony nad płótnami oraz flagi na kijach w rękach prawdziwych kibiców z tłumu (tkanina z bezwładnością).
// Napisy tylko z danych gry (engine/flagi: KulturaTrybun.flagi); płótno dopełniające ścianę jest bez napisu albo z nazwą klubu / miasta.
// Wszystko w jednym atlasie na mecz: ściany = 1 rysowanie, flagi na kijach = 1 rysowanie. Wygląd i rozmiary — MODEL (własny rysunek).
import { U_UBIOR } from "../zasoby/ubiorKibicow";
import { GODLO_RP_URI } from "../../../data/godloRpDane";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { skompresuj } from "../../jakosc4k/kompresjaNaKarcie";
import { PRZED_KRZESLEM } from "../zasoby/kibic3d";
import type { Flaga, WygladFlagi } from "../../../engine/flagi";
import { fontyFlagGotowe, kolorNapisu, rysujFlageZeZdjecia, naHerbFlagi, polaFlagi, rodzinaFontu, wczytajFontyFlag, wygladFlagi } from "../../flagaRysunek";
import { PAS_ZA_BRAMKA } from "../../../engine/ukladTrybun";
import { czytelnaZObuStron } from "../zasoby/naTrybunie";
import { ODSTEP_BAND } from "../pokrywaSniegu";
import { pozaTrzymania } from "../srodkiPirotechniczne3d";

export const losP = (z: number) => () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };
export const ziarnoZ = (t: string) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// ——— plan płócien (czysta logika, bez three — sprawdzana testem) ———
export interface Plotno { f: Flaga; w: number; h: number; /** środek wzdłuż ściany [m] */ s: number; rzad: 0 | 1; /** drugi rząd: ile metrów pod górnym brzegiem ściany się zaczyna */ pod?: number; styl: number; ziarno: number }
const CZCIONKI: (WygladFlagi["font"] | undefined)[] = [undefined, "gotyk", "pedzel", "skrypt", undefined, "pedzel"];
const UKLADY: WygladFlagi["u"][] = ["obszycie", "gladka", "pasy_poziom", "pol_pion", "ramka", "ukos", "krzyz", "pasy_pion", "gladka", "szachownica"];
/** Wygląd płótna: prawdziwa flaga ze źródeł zostaje, jaka jest; pozostałe dostają własne tło, krój i symbol (stałe dla klubu i napisu). */
export function wygladPlotna(f: Flaga, barwy0: [string, string], ziarno: number): Flaga {
  const przyjaciel = f.typ === "zgoda" && !f.kolory2, barwy = przyjaciel ? f.kolory : barwy0; // płótno przyjaciół: ich barwy i ich herb, nie tych, u których wiszą
  if (f.realna && f.wyglad) return f;
  if (f.kolory2) return f;
  const r = losP(ziarno), zest: [string, string][] = [[barwy[0], barwy[1]], [barwy[1], barwy[0]], ["#121214", barwy[0]], [barwy[0], "#121214"], ["#f1efe8", barwy[0]]], z = zest[Math.floor(r() * zest.length)], u = UKLADY[Math.floor(r() * UKLADY.length)];
  const k = u === "pasy_poziom" || u === "pasy_pion" ? [z[0], z[1], z[0]] : [z[0], z[1]], s = r(), sym = f.typ === "klub" || przyjaciel ? "herb" : s < 0.3 ? "herb" : s < 0.42 ? "gwiazda" : s < 0.5 ? "korona" : undefined;
  return { ...f, kolory: [k[0], k[1]], wyglad: { u, k, sym, font: CZCIONKI[Math.floor(r() * CZCIONKI.length)], ks: "plot" } };
}
/** Herb na płótnie: u przyjaciół ich własny (`herbKlubu` po nazwie), a gdy go nie ma — żaden; pozostałe płótna mają herb sektora. */
export function herbPlotna(f: Flaga, sektora: string | undefined, herbKlubu?: (nazwa: string) => string | undefined): string | undefined { return f.typ === "zgoda" && !f.kolory2 ? (f.zKlubem ? herbKlubu?.(f.zKlubem) : undefined) : sektora; }
/** Płótno ekipy przyjaciół na ścianę i na kij. */
export const flagaEkipy = (nazwa: string, kolory: [string, string], kij = false): Flaga => ({ tekst: nazwa.toUpperCase(), typ: "zgoda", kolory, zKlubem: nazwa, ...(kij ? { wyglad: { u: "obszycie" as const, k: [...kolory], sym: "herb", ks: "kij" as const } } : {}) });
/** Flagi zgód: najwyżej trzy i nigdy obok siebie (dane podają je jedna po drugiej). */
/** płótna z meczu reprezentacji (engine/flagiKadry): orzeł albo zwykła flaga kraju wśród płócien */ const meczKadry = (l: Flaga[]) => l.some((x) => x.wyglad?.godlo || x.wyglad?.hp === "F");
const flagaKraju = (pr: number): Flaga => ({ tekst: "", typ: "klub", kolory: ["#ffffff", "#ffffff"], realna: true, wyglad: { u: "gladka", k: ["#ffffff"], st: "z", pr, hp: "F", sym: "herb" } });
export function rozsunZgody(l: Flaga[]): Flaga[] { const zg = l.filter((f) => f.typ === "zgoda").slice(0, 3), w = l.filter((f) => f.typ !== "zgoda"); zg.forEach((f, i) => w.splice(Math.min(w.length, 2 + i * 5), 0, f)); return w; }
/** Sąsiednie płótna zachodzą na siebie najwyżej tą częścią szerokości: napis i herb zaczynają się 3% od brzegu (ui/flagaRysunek), więc zakładka leży zawsze na pustym obszyciu. */
export const ZAKLADKA = 0.015;
/** Ściana płócien na odcinku `L` m. Mała scena (klasa A i B) — 1–3 płótna; duża — cała szerokość, miejscami drugi rząd. Żadne płótno się nie powtarza. */
export function planPlocien(o: { flagi: Flaga[]; barwy: [string, string]; klub: string; miasto?: string; L: number; ziarno: number; drugiRzad: boolean; /** wysokość ściany od górnego brzegu płócien do murawy [m] */ sciana?: number }): Plotno[] {
  const { L } = o, r = losP(o.ziarno), wyn: Plotno[] = [], n0 = o.flagi.length, mala = n0 <= 7, lista = [...o.flagi];
  if (mala) lista.length = Math.min(n0, Math.max(1, Math.min(3, Math.round(n0 / 2))));
  const szer = (f: Flaga, h: number) => f.wyglad?.pr ? h * f.wyglad.pr : Math.max(2, Math.min(12, h * (1.5 + Math.max(3, f.tekst.length) * 0.4) * (0.85 + r() * 0.4))), pelna = n0 >= 10;
  const poloz = (f: Flaga, rzad: 0 | 1, s0: number): Plotno => { const z = ziarnoZ(f.tekst + f.kolory.join() + wyn.length) ^ o.ziarno, h = ((mala ? 0.85 : 1.15) + r() * (mala ? 0.1 : 0.4)) * (f.wyglad?.pr && f.wyglad.pr < 2.4 ? 1.3 : 1) /* prawie kwadratowe płótna są wyższe */ * (f.wyglad?.hp === "F" ? 0.55 + r() * 0.75 : 1) /* flagi kraju przywiezione przez kibiców: od ręcznika do kilkumetrowej */, f2 = wygladPlotna(f, o.barwy, z), w = Math.min(szer(f, h), L); return { f: f2, w, h, s: s0 + w / 2, rzad, styl: Math.floor(r() * 6), ziarno: z }; };
  let s = 0, wyp = 0, zakl = false; const kraj = meczKadry(o.flagi);
  const nast = (): Flaga | undefined => { if (lista.length) return lista.shift(); if (!pelna) return undefined; if (kraj) return flagaKraju([1.5, 1.5, 1.6, 1.8, 2, 2.4][Math.floor(r() * 6)]); /* mecz kadr: dalej zwykłe flagi kraju, bez płócien z wymyślonym wyglądem */
    // brakuje płócien z danych: same barwy, nazwa klubu, miasto — bez wymyślonych grup
    const t = wyp === 0 && !o.flagi.some((f) => f.tekst === o.klub.toUpperCase()) ? o.klub.toUpperCase() : wyp === 1 && o.miasto ? o.miasto.toUpperCase() : ""; wyp++; return { tekst: t, typ: "klub", kolory: wyp % 2 ? o.barwy : [o.barwy[1], o.barwy[0]] }; };
  while (s < L - 0.6) { const f = nast(); if (!f) break; const p = poloz(f, 0, s), w0 = wyn[wyn.length - 1]?.w; if (zakl && w0) { const q = ZAKLADKA * Math.min(w0, p.w) * (0.4 + 0.6 * r()); p.s -= q; s -= q; } wyn.push(p); zakl = f.wyglad?.hp !== "F" && pelna; s += p.w + (f.wyglad?.hp === "F" ? 0.04 + r() * r() * 1.1 : zakl ? 0 : 0.25 + r() * 1.2); }
  // ściana wypełniona dokładnie: szerokości wspólnie dociągnięte do długości balustrady; mniejsza scena — pośrodku
  const kon = wyn.length ? wyn[wyn.length - 1].s + wyn[wyn.length - 1].w / 2 : 0;
  if (kon > L || pelna) { const q = L / kon; for (const p of wyn) { p.s *= q; p.w *= q; } } else for (const p of wyn) p.s += (L - kon) / 2;
  if (o.drugiRzad && pelna) { let x = r() * 3; while (x < L - 3 && lista.length) { const p = poloz(lista[0], 1, x); if (x + p.w > L) break; p.h *= 0.9;
    /* zaczyna się pod najniższym brzegiem płócien wiszących nad nim i mieści się nad murawą; gdy nie ma miejsca — kawałek dalej */ const nad = wyn.filter((q) => !q.rzad && Math.abs(q.s - p.s) < (q.w + p.w) / 2).reduce((m, q) => Math.max(m, q.h), 1.24) + 0.08, wolne = (o.sciana ?? 2.6) - nad; if (wolne < p.h * 0.75) { x += 0.8; continue; }
    if (p.h > wolne) { p.w *= wolne / p.h; p.h = wolne; p.s = x + p.w / 2; } p.pod = nad; lista.shift(); wyn.push(p); x += p.w + (r() < 0.45 ? 0.1 : 1.5 + r() * 5); } }
  return wyn;
}
/** Rozmiar flagi na kiju [szer., wys., długość kija]: od małej na metrowym kiju do kilkumetrowej. */
export const rozmiarKija = (q: number): [number, number, number] => { const w = q < 0.4 ? 1.1 + q : q < 0.8 ? 1.9 + (q - 0.4) * 2 : 3.2 + (q - 0.8) * 6; return [w, w * 0.68, w * 0.68 + 1.1 + w * 0.32]; };

// ——— rysunek jednego płótna w atlasie ———
function rysuj(g: CanvasRenderingContext2D, p: Pick<Plotno, "f" | "styl" | "ziarno">, W: number, H: number, herb: HTMLImageElement | null | undefined, rodzaj: "plotno" | "kij" | "haslo") {
  const f = p.f, w = wygladFlagi(f), r = losP(p.ziarno ^ 0x51f3); g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
  const zdj = w.st === "z" && !!w.pr; if (zdj) rysujFlageZeZdjecia(g, f, W, H, herb); else if (rodzaj === "haslo") { g.fillStyle = "#ece8dc"; g.fillRect(0, 0, W, H); } else for (const q of polaFlagi(w)) { g.fillStyle = q.kolor;
    if (q.ksztalt === "ukos") { g.beginPath(); g.moveTo(W * 0.1, 0); g.lineTo(W * 0.3, 0); g.lineTo(W * 0.9, H); g.lineTo(W * 0.7, H); g.fill(); } else if (q.ksztalt === "krzyz") { g.fillRect(0, H * 0.4, W, H * 0.2); g.fillRect(W * 0.12, 0, H * 0.22, H); } else g.fillRect(q.x * W, q.y * H, q.w * W + 1, q.h * H + 1); }
  if (f.kolory2) { g.fillStyle = f.kolory2[0]; g.fillRect(W / 2, 0, W / 2, H); g.fillStyle = f.kolory2[1]; g.fillRect(W / 2, 0, W / 2, H * 0.17); g.fillRect(W / 2, H * 0.83, W / 2, H * 0.17); }
  let x0 = W * 0.03, x1 = W * 0.97;
  const znak = (cx: number, R: number) => { if (w.sym === "herb" && herb && herb.naturalWidth > 0) { const a = herb.naturalWidth / herb.naturalHeight, hw = a > 1 ? 2 * R : 2 * R * a, hh = a > 1 ? (2 * R) / a : 2 * R; g.drawImage(herb, cx - hw / 2, H / 2 - hh / 2, hw, hh); return; }
    g.fillStyle = w.sym === "korona" ? "#e2bb3c" : kolorNapisu(w); g.strokeStyle = "#141414"; g.lineWidth = H * 0.02; g.beginPath();
    if (w.sym === "gwiazda") for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? R * 0.42 : R; g.lineTo(cx + Math.cos(a) * q, H / 2 + Math.sin(a) * q); }
    else if (w.sym === "korona") for (const [x, y] of [[-1, 0.6], [-1, -0.4], [-0.5, 0.1], [0, -0.7], [0.5, 0.1], [1, -0.4], [1, 0.6]]) g.lineTo(cx + x * R, H / 2 + y * R);
    else { const c0 = H / 2; g.moveTo(cx - R * 0.78, c0 - R * 0.9); g.lineTo(cx + R * 0.78, c0 - R * 0.9); g.lineTo(cx + R * 0.78, c0 + R * 0.1); g.quadraticCurveTo(cx + R * 0.7, c0 + R * 0.75, cx, c0 + R); g.quadraticCurveTo(cx - R * 0.7, c0 + R * 0.75, cx - R * 0.78, c0 + R * 0.1); g.closePath(); // klub bez pliku herbu: tarcza w barwach
      g.fillStyle = f.kolory[0]; g.fill(); g.save(); g.clip(); g.fillStyle = f.kolory[1]; g.fillRect(cx, 0, R, H); g.restore(); g.strokeStyle = kolorNapisu(w); g.lineWidth = H * 0.03; g.stroke(); return; }
    g.closePath(); g.fill(); g.stroke(); };
  if (!zdj && rodzaj !== "haslo" && (w.sym || !f.tekst)) { w.sym ??= w.u === "gladka" || w.u === "obszycie" ? "herb" : undefined; { const R = H * 0.33; if (!f.tekst) { if (w.u !== "gladka" && w.u !== "obszycie" && !w.sym) { /* same barwy */ } else for (let i = 0, n = Math.max(1, Math.round(W / H / 2.2)); i < n; i++) znak((W * (i + 0.5)) / n, R * 1.05); } else if (rodzaj === "kij" || W > H * 2.4) { znak(x0 + R, R); x0 += R * 2.25; if (p.styl === 1 && W > H * 4.5) { znak(x1 - R, R); x1 -= R * 2.25; } } } }
  if (f.tekst && !zdj) {
    const rodz = rodzinaFontu(rodzaj === "haslo" ? "pedzel" : w.font), kr = (px: number) => (rodz ? `${px}px "${rodz}", Arial` : p.styl === 4 ? `italic 900 ${px}px "Arial Black", Arial` : p.styl === 2 ? `bold ${px}px Georgia, serif` : `900 ${px}px Arial, sans-serif`);
    const sl = f.tekst.split(" "), dwa = rodzaj !== "haslo" && sl.length > 1 && f.tekst.length > (W / H) * 3.2; let linie = [f.tekst];
    if (dwa) { let naj = 1, roz = 1e9; for (let i = 1; i < sl.length; i++) { const d = Math.abs(sl.slice(0, i).join(" ").length - sl.slice(i).join(" ").length); if (d < roz) { roz = d; naj = i; } } linie = [sl.slice(0, naj).join(" "), sl.slice(naj).join(" ")]; }
    const kol = rodzaj === "haslo" ? w.k.find((c) => /^#[0-9a-f]{6}$/i.test(c) && parseInt(c.slice(1, 3), 16) * 0.3 + parseInt(c.slice(3, 5), 16) * 0.59 + parseInt(c.slice(5), 16) * 0.11 < 130) ?? "#16161a" : kolorNapisu(w), jas = (() => { const v = parseInt(kol.slice(1), 16); return ((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11; })() > 140;
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.fillStyle = kol; g.strokeStyle = rodzaj === "haslo" ? kol : jas ? "#101012" : "#f4f2ea";
    linie.forEach((l, i) => { let px = Math.round(H * (dwa ? 0.36 : rodzaj === "haslo" ? 0.82 : 0.6)); g.font = kr(px); let sz = g.measureText(l).width; if (sz > x1 - x0) { px = Math.max(9, Math.floor((px * (x1 - x0)) / sz)); g.font = kr(px); sz = g.measureText(l).width; }
      const roz = Math.min(1.5, (x1 - x0) / Math.max(1, sz)), luk = p.styl === 3 && !dwa ? H * 0.12 : 0, reczne = rodzaj === "haslo" || p.styl === 5 ? 1 : 0.25; let x = (x0 + x1) / 2 - (sz * roz) / 2; g.lineWidth = px * (rodzaj === "haslo" ? 0.05 : p.styl === 0 ? 0.2 : 0.1);
      // litera po literze: rozłożone na całe płótno, malowane ręcznie (drobne różnice wysokości i pochylenia), czasem po łuku
      for (const c of l) { const cw = g.measureText(c).width * roz, u = (x + cw / 2 - (x0 + x1) / 2) / ((x1 - x0) / 2); g.save(); g.translate(x + cw / 2, H * (dwa ? (i ? 0.71 : 0.31) : 0.52) + luk * (u * u - 0.5) + (r() - 0.5) * H * 0.05 * reczne); g.rotate((r() - 0.5) * 0.09 * reczne + (luk ? u * 0.05 : 0)); g.scale(Math.min(1.25, roz), 1 + (r() - 0.5) * 0.1 * reczne); g.strokeText(c, 0, 0); g.fillText(c, 0, 0); g.restore(); x += cw; } });
  }
  // materiał: szwy brytów, obszyty brzeg, przebarwienia i cienie fałd, oczka
  g.globalAlpha = 1; for (let x = H * (0.9 + r() * 0.6); x < W; x += H * 1.4) { g.fillStyle = "rgba(0,0,0,0.13)"; g.fillRect(x, 0, Math.max(1, H * 0.012), H); }
  for (let i = 0; i < (W / H) * 5; i++) { const x = r() * W, s = H * (0.04 + r() * 0.12), gr = g.createLinearGradient(x - s, 0, x + s, 0), c = r() < 0.5 ? "0,0,0" : "255,255,255", a = 0.05 + r() * 0.1; gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(0.5, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.save(); g.transform(1, 0, (r() - 0.5) * 0.5, 1, 0, 0); g.fillStyle = gr; g.fillRect(x - s, 0, 2 * s, H); g.restore(); }
  g.strokeStyle = "rgba(0,0,0,0.32)"; g.lineWidth = Math.max(1, H * 0.012); g.strokeRect(H * 0.04, H * 0.04, W - H * 0.08, H * 0.92); g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 0, W, H * 0.03); g.fillRect(0, H * 0.97, W, H * 0.03);
  if (rodzaj !== "kij") for (const y of [H * 0.04, H * 0.96]) for (let i = 0, n = Math.max(2, Math.round(W / H / 0.6)); i <= n; i++) { const x = H * 0.045 + ((W - H * 0.09) * i) / n; g.fillStyle = "#c9c9c4"; g.beginPath(); g.arc(x, y, H * 0.028, 0, 7); g.fill(); g.fillStyle = "#222"; g.beginPath(); g.arc(x, y, H * 0.013, 0, 7); g.fill(); }
  g.restore();
}

// ——— kibice na trybunie: pierwszy rząd sektora i trzymający flagi ———
export interface Miejsce { x: number; y: number; z: number; yaw: number }
export interface Rzad { osX: boolean; zn: number; linia: number; podloga: number; od: number; do: number; miejsca: Miejsce[]; zPrzodu: Miejsce[] }
export function rzadSektora(stadion: THREE.Object3D, gosc: boolean, DL: number, SZ: number): Rzad | null {
  let naj: Miejsce[] = []; const pod = new Map<Miejsce, number>(), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();
  stadion.traverse((o) => { const im = o as THREE.InstancedMesh; if (!im.isInstancedMesh || !im.name.startsWith("kibice:")) return; const g = im.geometry, pr = g.getAttribute("aProg"), go = g.getAttribute("aGosc"); if (!pr || !go) return; const l: Miejsce[] = [];
    for (let i = 0; i < pr.count; i++) { if (gosc ? go.getX(i) < 0.5 : pr.getX(i) >= 0 || go.getX(i) > 0.5) continue; im.getMatrixAt(i, M); M.decompose(P, Q, S); if (S.x < 0.01) continue; E.setFromQuaternion(Q, "YXZ"); l.push({ x: P.x, y: P.y, z: P.z, yaw: E.y }); pod.set(l[l.length - 1], P.y - 0.56 * S.y); }
    if (l.length > naj.length) naj = l; });
  if (naj.length < 4) return null;
  const sx = naj.reduce((a, m) => a + m.x, 0) / naj.length, sz = naj.reduce((a, m) => a + m.z, 0) / naj.length, osX = Math.abs(sx) - DL / 2 > Math.abs(sz) - SZ / 2, zn = Math.sign(osX ? sx : sz) || -1, a = (m: Miejsce) => Math.abs(osX ? m.x : m.z), t = (m: Miejsce) => (osX ? m.z : m.x);
  const y0 = naj.reduce((q, m) => Math.min(q, m.y), 1e9), przod = naj.filter((m) => m.y < y0 + 0.3), a0 = przod.reduce((q, m) => Math.min(q, a(m)), 1e9), min = przod.reduce((q, m) => Math.min(q, t(m)), 1e9), max = przod.reduce((q, m) => Math.max(q, t(m)), -1e9);
  return { osX, zn, linia: osX ? Math.max(a0 - 0.85, DL / 2 + PAS_ZA_BRAMKA + 0.05) : a0 - 0.85, podloga: przod.reduce((q, m) => Math.min(q, pod.get(m)!), 1e9) - 0.028 /* słupki 3 cm w betonie; do tej wysokości zmierzone są siad i łokcie na rurze */, od: min - 0.4, do: max + 0.4, miejsca: naj, zPrzodu: przod };
}

/** prostopadłościany w jednej siatce (słupki i rura klatki gości) */
class Bryly { private l: THREE.BufferGeometry[] = []; dodaj(p: number[], w: [number, number, number]) { this.l.push(new THREE.BoxGeometry(...w).translate(p[0], p[1], p[2])); }
  geo(): THREE.BufferGeometry { return mergeGeometries(this.l)!; } }
export interface OpcjePlocien { stadion: THREE.Object3D; DL: number; SZ: number; ziarno: string; uCzas: { value: number }; lekki: boolean; /** las flag oprawy: same flagi na drzewcach w tych barwach, tyle sztuk, bez płócien na płocie */ las?: { ile: number; kolory: [string, string]; /** 0 mieszane, 1 same dwubarwne, 2 biała i czerwona połowa sektora, 3 biel u góry i czerwień u dołu, 4 pasy co kilka metrów */ uklad?: number };
  /** herb klubu po nazwie (płótna przyjaciół) */ herbKlubu?: (nazwa: string) => string | undefined; /** ZG3: flaga każdej ekipy zgody na kiju, pośrodku jej ludzi (nr = kolejność ekipy) */ ekipy?: { gosc: boolean; nr: number; flaga: Flaga }[]; dom: { /** mecz zgody: płótna gości na płocie gospodarzy — z ich herbem */ goscie?: { flagi: Set<Flaga>; herb?: string }; flagi: Flaga[]; barwy: [string, string]; klub: string; miasto?: string; herb?: string }; gosc?: { flagi: Flaga[]; barwy: [string, string]; klub: string; miasto?: string; herb?: string } }
export interface PlotnaMeczu { obiekty: THREE.Object3D[]; /** poza „obie dłonie na kiju” u trzymających flagi */ trzymaja: (wl: boolean) => void; stan: () => { plotna: number; kije: number; hasla: number; trojkaty: number; dlugosc: number[]; sciany: { osX: boolean; zn: number; linia: number; podloga: number; od: number; do: number }[] } }

/** Mały obiekt: płótna na barierce boiska (stadion3d: rura 1,05 m, `ODSTEP_BAND.barierka` od linii) naprzeciw największej grupy widzów; bez widzów — po stronie +z. */
export function plotnaBarierki(cel: THREE.Object3D, o: OpcjePlocien): PlotnaMeczu | null {
  const ile = [0, 0], sr = [0, 0], M = new THREE.Matrix4(), P = new THREE.Vector3(); o.stadion.traverse((x) => { const im = x as THREE.InstancedMesh; if (!im.isInstancedMesh || !im.name.startsWith("kibice:")) return; for (let i = 0; i < im.instanceMatrix.count; i++) { im.getMatrixAt(i, M); P.setFromMatrixPosition(M); if (Math.abs(P.z) < o.SZ / 2) continue; const k = P.z > 0 ? 1 : 0; ile[k]++; sr[k] += P.x; } });
  const k = ile[1] >= ile[0] ? 1 : 0, L = k ? 10 : 16, s = k || !ile[k] ? 0 : Math.max(-o.DL / 2 + 10, Math.min(o.DL / 2 - 10, sr[k] / ile[k])); // po stronie ławek — między wiatami
  return plotnaMlyna(cel, o, { osX: false, zn: k ? 1 : -1, linia: o.SZ / 2 + ODSTEP_BAND.barierka, podloga: -0.05, od: s - L / 2, do: s + L / 2, miejsca: [], zPrzodu: [] });
}
/** Buduje oflagowanie młyna i klatki gości. Zwraca null, gdy na stadionie nie ma sektora z tłumem (wtedy zostaje proste oflagowanie barierki). */
export function plotnaMlyna(cel: THREE.Object3D, o: OpcjePlocien, barierka?: Rzad): PlotnaMeczu | null {
  const rm = barierka ?? rzadSektora(o.stadion, false, o.DL, o.SZ), rg = o.gosc ? rzadSektora(o.stadion, true, o.DL, o.SZ) : null; if (!rm && !rg) return null;
  type Poz = { p: Pick<Plotno, "f" | "styl" | "ziarno">; w: number; h: number; rodzaj: "plotno" | "kij" | "haslo"; herb?: string; u?: [number, number, number, number]; ax?: number; ay?: number; aw?: number; ah?: number; /** las flag: obraz z innej flagi atlasu */ wzor?: Poz };
  const wsz: Poz[] = [], sciany: { r: Rzad; p: Plotno; q: Poz }[] = [], hasla: { r: Rzad; q: Poz; s: number }[] = [], kije: { m: Miejsce; q: Poz; kij: number; los: number }[] = [], dlugosc: number[] = [];
  for (const [rz, st, kto] of [[rm, o.dom, "dom"], [rg, o.gosc, "gosc"]] as const) { if (!rz || !st) continue; const L = rz.do - rz.od, z = ziarnoZ(o.ziarno + kto), r = losP(z); dlugosc.push(+L.toFixed(1));
    const hs = st.flagi.filter((f) => f.typ === "haslo" && !f.wyglad?.st), plan = planPlocien({ flagi: rozsunZgody(st.flagi.filter((f) => f !== hs[0])), barwy: st.barwy, klub: st.klub, miasto: st.miasto, L, ziarno: z, drugiRzad: rz.podloga > 1.81, sciana: rz.podloga + 1.02 - 0.12 });
    for (const p of o.las ? [] : plan) { const q: Poz = { p, w: p.w, h: p.h, rodzaj: "plotno", herb: p.f.wyglad?.godlo ? GODLO_RP_URI : kto === "dom" && o.dom.goscie?.flagi.has(p.f) ? o.dom.goscie.herb : herbPlotna(p.f, st.herb, o.herbKlubu) }; wsz.push(q); sciany.push({ r: rz, p, q }); }
    if (hs[0] && L > 14 && !o.las) { const w = Math.min(L * 0.62, hs[0].tekst.length * 0.58 + 1.2), q: Poz = { p: { f: { ...hs[0], wyglad: { u: "gladka", k: [st.barwy[0], st.barwy[1]] } }, styl: 5, ziarno: z ^ 77 }, w, h: 1.25, rodzaj: "haslo" }; wsz.push(q); hasla.push({ r: rz, q, s: L / 2 + (r() - 0.5) * (L - w) * 0.5 }); }
    // flagi na kijach: trzymają je kibice od drugiego rzędu wzwyż, rozsunięci; największe pośrodku
    const ile = Math.min(o.lekki ? 5 : 14, st.flagi.length <= 7 ? 1 : Math.round(rz.miejsca.length / 55) + 2, kto === "gosc" ? 5 : 14), kand = rz.miejsca.filter((m) => m.y > rz.podloga + 0.8 && m.y < rz.podloga + (o.las ? 13 : 7)), ileF = o.las?.ile ?? ile, odst = o.las ? 1.5 : 3.2, wez: Miejsce[] = [];
    for (let proby = 0; proby < (o.las ? 4000 : 400) && wez.length < ileF && kand.length; proby++) { const m = kand[Math.floor(r() * kand.length)]; if (wez.some((x) => Math.hypot(x.x - m.x, x.z - m.z) < odst)) continue; wez.push(m); }
    const naKij = [...st.flagi.filter((f) => f.wyglad?.ks === "kij"), ...st.flagi.filter((f) => f.wyglad?.ks !== "kij" && f.typ !== "zgoda" && f.typ !== "haslo" && f.tekst.length < 16)];
    if (o.las) { /* WZÓR: jesień 2025 — 300 biało-czerwonych flag na kijach; flagi 1,1–1,5 m, co piąta większa (MODEL). Kilka projektów w atlasie wystarcza: każda faluje i buja się po swojemu */
      const K = o.las.kolory, pr = [["pasy_poziom", K[0], K[1]], ["pasy_poziom", K[0], K[1]], ["pasy_poziom", K[0], K[1]], ["pol_pion", K[0], K[1]], ["gladka", K[1], K[0]], ["gladka", K[0], K[1]]].map(([u, a, b], i): Poz => { const [w, h] = rozmiarKija(0.2 + i * 0.05); return { p: { f: { tekst: "", typ: "klub", kolory: [a, b], wyglad: { u, k: [a, b], ks: "kij" } } as Flaga, styl: i, ziarno: z ^ (i * 131 + 7) }, w, h, rodzaj: "kij" }; }); wsz.push(...pr);
      wez.forEach((m) => { const q0 = r(), [w, h, kij] = rozmiarKija(q0 < 0.8 ? q0 * 0.5 : 0.4 + (q0 - 0.8) * 2.2), los5 = Math.floor(r() * (r() < 0.8 ? 3 : 6)), t = rz.osX ? m.z : m.x, sr = (rz.od + rz.do) / 2, uk = o.las!.uklad ?? 0, bialy = uk === 2 ? t < sr : uk === 3 ? m.y > rz.podloga + 5 : Math.floor((t - rz.od) / 7) % 2 === 0, b = uk === 0 ? pr[los5] : uk === 1 ? pr[los5 % 3] : pr[bialy ? 5 : 4]; kije.push({ m, q: { ...b, w, h, wzor: b } as Poz, kij, los: r() }); });
    } else wez.forEach((m, i) => { const f0: Flaga = i % 2 && naKij[i >> 1] ? naKij[i >> 1] : meczKadry(st.flagi) ? /* mecz kadry: na kijach flagi kraju */ flagaKraju(1.47) : { tekst: "", typ: "klub", kolory: i % 4 ? st.barwy : [st.barwy[1], st.barwy[0]] }, zi = z ^ ((i + 1) * 7919), q0 = r(), [w, h, kij] = rozmiarKija(st.flagi.length <= 7 ? q0 * 0.5 : i === 0 ? 0.92 : q0), q: Poz = { p: { f: wygladPlotna(f0, st.barwy, zi), styl: i % 6, ziarno: zi }, w, h, rodzaj: "kij", herb: f0.wyglad?.godlo ? GODLO_RP_URI : st.herb }; wsz.push(q); kije.push({ m, q, kij, los: r() }); });
  }
  if (!o.las && !barierka) for (const e of o.ekipy ?? []) { const rz = e.gosc ? rg : rm, gdzie: { gosc: boolean; nr: number; x: number; y: number; z: number }[] = []; o.stadion.traverse((x) => { if (Array.isArray(x.userData.ekipy)) gdzie.push(...x.userData.ekipy); }); const g = gdzie.find((x) => x.gosc === e.gosc && x.nr === e.nr); if (!rz || !g) continue; let m: Miejsce | undefined, d = 9; for (const q of rz.miejsca) { const o2 = Math.hypot(q.x - g.x, (q.y - g.y) * 1.6, q.z - g.z); if (o2 < d) { d = o2; m = q; } } if (!m) continue; const zi = ziarnoZ(`${o.ziarno}|ekipa|${e.nr}|${e.gosc}`), [w, h, kij] = rozmiarKija(0.8), q: Poz = { p: { f: e.flaga, styl: 5, ziarno: zi }, w: w * 1.25, h, rodzaj: "kij", herb: herbPlotna(e.flaga, undefined, o.herbKlubu) }; wsz.push(q); kije.push({ m, q, kij: kij + 0.35, los: (zi % 97) / 97 }); }
  if (!barierka && !o.las) U_UBIOR.uSiatka.value = 0; if (!wsz.length) return null; let trzymaja: Miejsce[] = [];
  // atlas: półki; gęstość dobrana tak, by wszystko się zmieściło
  const AW = 2048, AH0 = o.lekki ? 1024 : 2048, kol = [...wsz].sort((a, b) => b.h - a.h); let ppm = 150;
  for (; ppm > 20; ppm *= 0.93) { let x = 0, y = 8, hh = 0, ok = true; for (const q of kol) { let sk = Math.min(ppm, (AW - 4) / q.w); if (q.rodzaj === "kij") sk = Math.min(sk, 150 / q.h); const w = Math.floor(q.w * sk), h = Math.floor(q.h * sk); if (x + w + 4 > AW) { x = 0; y += hh + 4; hh = 0; } if (y + h > AH0) { ok = false; break; } q.ax = x + 2; q.ay = y; q.aw = w; q.ah = h; x += w + 4; hh = Math.max(hh, h); } if (ok) break; }
  const AH = Math.min(AH0, Math.ceil((Math.max(...wsz.map((q) => q.ay! + q.ah!)) + 2) / 64) * 64); // płótno tylko do ostatniej zajętej półki: ta sama ostrość, mniej pamięci
  const c = document.createElement("canvas"); c.width = AW; c.height = AH; const g = c.getContext("2d")!, tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const obrazy = new Map<string, HTMLImageElement>(), odrysuj = () => { if (c.width !== AW) return; g.fillStyle = "#d8d6cf"; g.fillRect(0, 0, AW, AH); for (const q of wsz) { g.save(); g.translate(q.ax!, q.ay!); rysuj(g, q.p, q.aw!, q.ah!, q.herb ? obrazy.get(q.herb) : null, q.rodzaj); g.restore(); } g.fillStyle = "#d8d6cf"; g.fillRect(0, 0, AW, 7); tex.needsUpdate = true; };
  odrysuj(); let brakuje = 0; /* telefon: gotowe płótna (czcionki i wszystkie herby są) idą na kartę skompresowane, 4,5 MB zamiast 18 */ const gotowe = () => { odrysuj(); if (--brakuje === 0) void skompresuj(tex).then((ok) => { if (!ok) tex.needsUpdate = true; }); }, herbyP = new Set(wsz.map((q) => q.herb).filter((x): x is string => !!x)); brakuje = herbyP.size + 1;
  if (fontyFlagGotowe()) queueMicrotask(gotowe); else void wczytajFontyFlag().then(gotowe, gotowe); for (const h of herbyP) naHerbFlagi({ tekst: "", typ: "klub", kolory: ["", ""], wyglad: { u: "gladka", k: [], sym: "herb" } }, h, (im) => { const nowy = !obrazy.has(h); obrazy.set(h, im); if (nowy) gotowe(); else odrysuj(); });
  for (const q of wsz) q.u = [(q.ax! + 1) / AW, 1 - (q.ay! + q.ah! - 1) / AH, (q.ax! + q.aw! - 1) / AW, 1 - (q.ay! + 1) / AH];
  for (const { q } of kije) if (q.wzor) q.u = q.wzor.u;
  const BIALY: [number, number] = [0.5, 1 - 3 / AH];

  // ściany i transparenty: jedna siatka; pozycje w świecie, fałdy w geometrii (normalne), ruch i podnoszenie hasła w shaderze
  const pos: number[] = [], uv: number[] = [], ruch: number[] = [], lus: number[] = [], idx: number[] = [], obiekty: THREE.Object3D[] = [];
  const pkt = (r: Rzad, s: number, y: number, wys: number) => { const t = r.od + s, a = r.zn * (r.linia - wys); return r.osX ? [a, y, t] : [t, y, a]; };
  // kierunek czytania: patrząc z boiska napis biegnie w prawo
  const prawo = (r: Rzad) => (r.osX ? (r.zn < 0 ? -1 : 1) : r.zn < 0 ? 1 : -1);
  const plotno = (r: Rzad, q: Poz, s: number, yG: number, wys: number, ziarno: number, haslo: number) => { const l = losP(ziarno), nx = Math.max(6, Math.round(q.w / 0.28)), ny = 5, b = pos.length / 3, kier = prawo(r), [u0, v0, u1, v1] = q.u!, napiecie = 0.4 + l() * 0.9, f1 = l() * 9, f2 = l() * 9, oczka = Math.max(2, Math.round(q.w / q.h / 0.6)), lz = q.p.f.wyglad?.hp === "F" ? 2.4 : 1 /* zwykłe flagi wiązane byle jak: krzywo i z opadającym rogiem */, lewo = (l() - 0.5) * 0.1 * lz, luzL = l() < 0.2 * lz ? 0.16 * Math.sqrt(lz) : 0, luzP = l() < 0.2 * lz ? 0.16 * Math.sqrt(lz) : 0;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, zw = Math.abs(Math.sin(u * Math.PI * oczka)) * 0.045 * napiecie, rog = luzL * Math.max(0, 1 - u * 5) ** 2 + luzP * Math.max(0, 1 - (1 - u) * 5) ** 2;
      const y = yG - zw * (1 - v * 0.4) - rog * (1 - v) - lewo * (u - 0.5) - v * q.h * (1 - 0.02 * napiecie * Math.sin(u * 7 + f1)), fald = (Math.sin(u * q.w * 5.1 + f1 + v * 1.8) * 0.03 + Math.sin(u * q.w * 2.3 + f2 - v * 2.4) * 0.035) * (0.25 + 0.75 * v) * napiecie + Math.sin(v * Math.PI) * 0.035;
      pos.push(...pkt(r, s + kier * (u - 0.5) * q.w, Math.max(0.06, y), wys + 0.03 + fald)); lus[pos.length / 3 - 1] = u0 + u1; uv.push(u0 + (u1 - u0) * u, v1 + (v0 - v1) * v); ruch.push(f1, (0.2 + 0.8 * v) * 0.02 * napiecie * (haslo ? 2 : 1), haslo ? yG - q.h : 0, haslo ? 1 + (ziarno % 7) : 0); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = b + j * (nx + 1) + i; idx.push(p, p + nx + 1, p + 1, p + 1, p + nx + 1, p + nx + 2); }
    if (!haslo) for (let i = 0; i <= oczka; i++) { const x = s + kier * (i / oczka - 0.5) * (q.w - 0.12), n = pos.length / 3, y = yG - 0.05, dx = 0.03 * (l() - 0.5); for (const [a, h] of [[-0.009, 0], [0.009, 0], [-0.009, 0.16], [0.009, 0.16]]) { pos.push(...pkt(r, x + a + (h ? dx : 0), y + h, wys + 0.02)); uv.push(...BIALY); ruch.push(0, 0, 0, 0); } idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); } };
  for (const { r, p, q } of sciany) { const gora = r.podloga + 1.02; plotno(r, q, p.s, p.rzad ? gora - (p.pod ?? 1.32) : gora - (p.ziarno % 5) * 0.012, (p.rzad ? 0 : 0.05) + (p.ziarno % 3) * 0.012, p.ziarno, 0); }
  for (const { r, q, s } of hasla) plotno(r, q, s, r.podloga + 1.06 + q.h, -0.1, q.p.ziarno, 1);
  // na odcinku płotu młyna i klatki gości balustrada trybuny ustępuje miejsca temu płotowi (ludzie opierają się o niego i na nim siadają)
  if (!o.las && !barierka) { const M = new THREE.Matrix4(), W = new THREE.Matrix4(), P = new THREE.Vector3(), R = new Set(sciany.map((x) => x.r)); o.stadion.updateMatrixWorld(true); o.stadion.traverse((x) => { const im = x as THREE.InstancedMesh; if (!im.isInstancedMesh || !im.name.startsWith("trybuna:balustrada")) return; let z = false; for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, M); P.setFromMatrixPosition(W.multiplyMatrices(im.matrixWorld, M)); for (const r of R) { const a = r.osX ? P.x : P.z, t = r.osX ? P.z : P.x; if (Math.sign(a) === r.zn && Math.abs(Math.abs(a) - r.linia) < 1.6 && t > r.od - 0.9 && t < r.do + 0.9) { im.setMatrixAt(i, M.makeScale(0, 0, 0)); z = true; break; } } } if (z) im.instanceMatrix.needsUpdate = true; }); }
  // poręcz, do której wiążą sznurki
  for (const r of new Set(sciany.map((x) => x.r))) { const L = r.do - r.od, y = r.podloga + 1.1, n = pos.length / 3; for (const s of [0, L]) for (const [dy, dz] of [[0.025, 0.02], [-0.025, 0.02], [-0.025, -0.03], [0.025, -0.03]]) { pos.push(...pkt(r, s, y + dy, dz)); uv.push(...BIALY); ruch.push(0, 0, 0, 0); } for (let i = 0; i < 4; i++) { const a = n + i, b2 = n + ((i + 1) % 4); idx.push(a, b2, a + 4, a + 4, b2, b2 + 4); } }
  // SW1: klatka gości — siatka na słupkach nad poręczą, jak w większości sektorów gości; kibice trzymają dłonie na oczkach (kibic3d: siat). Wysokość MODEL. Mecz kadry bez siatki
  if (!o.las && !barierka && rg && o.gosc && !meczKadry(o.gosc.flagi) && sciany.some((x) => x.r === rg)) { const r = rg, L = r.do - r.od, y0 = r.podloga + 1.12, H = 1.25, OCZKO = 0.075, b = new Bryly(), ile = Math.max(1, Math.round(L / 2.4));
    const cv = document.createElement("canvas"); cv.width = cv.height = 64; const q = cv.getContext("2d")!; q.strokeStyle = "#aeb4b8"; q.lineWidth = 5; for (const d of [-64, 0, 64]) { q.beginPath(); q.moveTo(d - 32, 0); q.lineTo(d + 32, 64); q.moveTo(d + 32, 0); q.lineTo(d - 32, 64); q.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([[0, 0], [L, 0], [L, H], [0, H]].flatMap(([s, h]) => pkt(r, s, y0 + h, 0)), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, L / OCZKO, 0, L / OCZKO, H / OCZKO, 0, H / OCZKO], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.name = "siatkaSektoraGosci"; m.renderOrder = 6; cel.add(m); obiekty.push(m);
    for (let i = 0; i <= ile; i++) b.dodaj(pkt(r, (L * i) / ile, y0 + H / 2, 0), [0.045, H, 0.045]); b.dodaj(pkt(r, L / 2, y0 + H, 0), r.osX ? [0.04, 0.04, L] : [L, 0.04, 0.04]);
    const s = new THREE.Mesh(b.geo(), new THREE.MeshLambertMaterial({ color: 0x9aa0a4 })); s.name = "slupkiSiatkiGosci"; cel.add(s); obiekty.push(s); U_UBIOR.uSiatka.value = 1; }
  // SW1: koszulki przewieszone przez poręcz naprzeciw środka młyna i sektora gości — gdy jest ciepło, część potężnych kibiców stoi bez nich
  if (!o.las && U_UBIOR.uZima.value < 0.25) { const pk: number[] = [], ik: number[] = [], NX = 10, NY = 12; for (const r of new Set(sciany.map((x) => x.r))) { const l = losP(Math.round(r.linia * 97) + (r.zn > 0 ? 31 : 7)), y0 = r.podloga + 1.13, sr = (r.od + r.do) / 2 - r.od, ile = Math.min(o.lekki ? 3 : 6, Math.floor((r.do - r.od) / 3)); for (let n = 0; n < ile; n++) { const s0 = sr + (n - (ile - 1) / 2) * 2.1 + (l() - 0.5) * 1.3, szer = 0.5 + l() * 0.12, przodD = 0.34 + l() * 0.12, tylD = 0.22 + l() * 0.12, f = l() * 9, b = pk.length / 3;
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const u = i / NX - 0.5, v = j / NY, d = -tylD + v * (tylD + przodD), nad = Math.abs(d) < 0.05, y = nad ? y0 + 0.012 * Math.cos((d / 0.05) * 1.57) : y0 - (Math.abs(d) - 0.05) * (1 - 0.06 * Math.sin(u * 9 + f)), glab = nad ? (d / 0.05) * 0.045 : (d > 0 ? 2.6 : -1) * (0.045 + 0.018 * (Math.sin(u * 21 + f) + 1) * Math.min(1, Math.abs(d) * 4)); pk.push(...pkt(r, s0 + u * szer * (1 - 0.1 * Math.min(1, Math.abs(d) * 3)), y, 0.005 + glab)); }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const p = b + j * (NX + 1) + i; ik.push(p, p + NX + 1, p + 1, p + 1, p + NX + 1, p + NX + 2); } } }
    if (pk.length) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pk, 3)); g.setIndex(ik); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x141417, side: THREE.DoubleSide })); m.name = "koszulkiNaPoreczy"; cel.add(m); obiekty.push(m); } }
  const material = () => new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.22, side: THREE.DoubleSide });
  if (pos.length) { const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); ge.setAttribute("aRuch", new THREE.Float32BufferAttribute(ruch, 4)); ge.setAttribute("aLustro", new THREE.Float32BufferAttribute(Float32Array.from({ length: pos.length / 3 }, (_, i) => lus[i] ?? 1), 1)); ge.setIndex(idx); ge.computeVertexNormals(); const m = material();
    m.onBeforeCompile = (sh) => { sh.uniforms.uCzasP = o.uCzas; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aRuch; uniform float uCzasP;").replace("#include <begin_vertex>", `#include <begin_vertex>
transformed += objectNormal * aRuch.y * (sin(uCzasP * 2.3 + aRuch.x + dot(position.xz, vec2(1.7))) + 0.5 * sin(uCzasP * 4.1 + dot(position.xz, vec2(3.1)) + position.y * 2.0));
if (aRuch.w > 0.5) { float gora = smoothstep(-0.25, 0.05, sin(uCzasP * 0.055 + aRuch.w)); transformed.y = mix(aRuch.z - 0.25, transformed.y + 0.05 * sin(uCzasP * 1.7 + dot(position.xz, vec2(0.6))), gora); } // hasło: kibice podnoszą je co pewien czas
`); }; m.customProgramCacheKey = () => "plotnaMlyna"; czytelnaZObuStron(m, true);
    const me = new THREE.Mesh(ge, m); me.name = "plotnaMlyna"; me.receiveShadow = true; cel.add(me); obiekty.push(me); }

  if (kije.length) { const po: number[] = [], u2: number[] = [], bz: number[] = [], rm2: number[] = [], lu: number[] = [], ix: number[] = [], NX = 20, NY = 7;
    // flaga na kiju: wierzchołek = (położenie na kiju, położenie na tkaninie); kij kołysze się w dłoniach kibica, tkanina ciągnie się za nim
    for (const { m, q, kij, los } of kije) { const b = po.length / 3, wsp = (a: number, h: number, u: number, v: number, typ: number, uu: number, vv: number) => { po.push(a, h, u); u2.push(uu, vv); bz.push(m.x, m.y, m.z, m.yaw); rm2.push(q.w, typ, los, v); lu.push(q.u![0] + q.u![2]); }, [a0, b0, a1, b1] = q.u!;
      for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) wsp(0, kij - 0.04 - q.h * (1 - j / NY), i / NX, j / NY, 1, a0 + ((a1 - a0) * i) / NX, b0 + ((b1 - b0) * j) / NY);
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const p = b + j * (NX + 1) + i; ix.push(p, p + 1, p + NX + 1, p + 1, p + NX + 2, p + NX + 1); }
      const n = po.length / 3; for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) wsp((i * Math.PI * 2) / 5, j * kij, 0, 0, 0, ...BIALY); for (let i = 0; i < 5; i++) { const p = n + i, p2 = n + ((i + 1) % 5); ix.push(p, p2, p + 5, p2, p2 + 5, p + 5); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.Float32BufferAttribute(po, 3)); ge.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(po.length).fill(0.577), 3)); ge.setAttribute("uv", new THREE.Float32BufferAttribute(u2, 2)); ge.setAttribute("aBaza", new THREE.Float32BufferAttribute(bz, 4)); ge.setAttribute("aLustro", new THREE.Float32BufferAttribute(lu, 1)); ge.setAttribute("aFl", new THREE.Float32BufferAttribute(rm2, 4)); ge.setIndex(ix); const m = material();
    m.onBeforeCompile = (sh) => { sh.uniforms.uCzas = o.uCzas;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
attribute vec4 aBaza; attribute vec4 aFl; uniform float uCzas;
float katKija(float t) { float w = 6.28318 * mix(0.55, 0.3, clamp((aFl.x - 1.0) / 3.0, 0.0, 1.0)) * (0.85 + 0.3 * aFl.z), przerwa = 0.35 + 0.65 * smoothstep(-0.5, 0.1, sin(uCzas * 0.13 + aFl.z * 40.0)); return sin(t * w + aFl.z * 30.0) * mix(0.75, 0.5, clamp((aFl.x - 1.0) / 3.0, 0.0, 1.0)) * przerwa; }
vec3 punktFlagi(float u, float h) { // u — wzdłuż tkaniny (0 przy kiju), h — wzdłuż kija; tkanina powtarza ruch kija z opóźnieniem
  float t = uCzas - u * 0.2, t2 = uCzas - 0.12 - u * 0.05 /* zwrot płótna: cała tkanina niemal razem — opóźniona końcówka zaginała się i chowała herb, flaga z tyłu wyglądała na pustą */, k = katKija(uCzas - u * 0.1), kp = katKija(t), pr = (katKija(t2 + 0.06) - katKija(t2 - 0.06)) / 0.12, wiatr = (aFl.z < 0.5 ? -0.5 : 0.5) + 0.12 * sin(uCzas * 0.7 + aFl.z * 25.0), b0 = -pr * 0.8 + wiatr * (1.0 - min(1.0, abs(pr))), bok = clamp(b0 / sqrt(0.06 + b0 * b0), -1.0, 1.0); // na postoju kija tkaninę trzyma z boku lekki wiatr
  vec2 os = vec2(sin(k), cos(k)); vec3 p = vec3(os * (h - 0.55), 0.0); if (u > 0.0) { float kt = (1.0 - bok) * 1.5708, luz = 1.0 - abs(bok); // zwrot przechodzi łukiem przed kijem: płótno cały czas rozwinięte (skracane zwijało się w gładką rurę)
    vec2 po = vec2(cos(kp), -sin(kp)) * cos(kt); vec3 kier = normalize(vec3(po, 0.75 * sin(kt) + 0.1) - vec3(0.0, 0.14 + 0.28 * luz, 0.0)), norm = normalize(vec3(-kier.z, 0.0, kier.x) + vec3(0.0, 0.0, 1e-4)); float s = u * aFl.x;
    p += kier * s; float f = uCzas * 6.5 + aFl.z * 9.0, a = smoothstep(0.0, 0.5, u) * (0.55 + 0.45 * u); // fale biegną od kija do brzegu, na brzegu największe; dół i góra nie w jednym takcie
    p += norm * a * (0.085 * sin(s * 5.2 - f + h * 1.7) + 0.05 * sin(s * 9.5 - f * 1.55 + h * 3.1 + aFl.z * 17.0) + 0.03 * sin(h * 6.0 + uCzas * 2.3)); p.y += a * (0.035 * sin(s * 4.1 - f * 0.8 + aFl.z * 5.0) - 0.05 * u * (1.0 - h * 0.2)); }
  return p; }`).replace("#include <beginnormal_vertex>", `vec3 pF = punktFlagi(position.z, position.y); vec3 objectNormal = vec3(0.0, 0.0, 1.0);
if (aFl.y > 0.5) { vec3 dU = punktFlagi(position.z + 0.04, position.y) - punktFlagi(max(0.001, position.z - 0.04), position.y), dH = punktFlagi(max(0.001, position.z), position.y + 0.1) - pF; objectNormal = normalize(cross(dU, dH) + vec3(0.0, 0.0, 1e-5)); }
else { pF += vec3(cos(position.x), 0.0, sin(position.x)) * (0.012 + 0.004 * aFl.x); objectNormal = vec3(cos(position.x), 0.0, sin(position.x)); }
float cY = cos(aBaza.w), sY = sin(aBaza.w); objectNormal = vec3(cY * objectNormal.x + sY * objectNormal.z, objectNormal.y, -sY * objectNormal.x + cY * objectNormal.z);`).replace("#include <begin_vertex>", `// dłonie kibica nad głową (kibic3d: trzymający flagę) ; trzymający nie podskakuje
vec3 lok = pF + vec3(0.0, 1.36, ${(0.3 + PRZED_KRZESLEM).toFixed(2)}); vec3 transformed = aBaza.xyz + vec3(cY * lok.x + sY * lok.z, lok.y, -sY * lok.x + cY * lok.z);`); };
    m.customProgramCacheKey = () => "flagiKijeMlyna"; czytelnaZObuStron(m, true); const me = new THREE.Mesh(ge, m); me.name = "flagiKijeMlyna"; me.frustumCulled = false; m.transparent = true; m.depthWrite = true; me.renderOrder = 8.5; /* po łunie rac (zasoby/race: 7 i 8), przed płomieniem (9): płótno zasłania racę, która jest za nim */ cel.add(me); obiekty.push(me);
    // trzymający: ci sami ludzie w tłumie 3D dostają pozę „obie dłonie na kiju nad głową” (kibic3d: aPG.y + 4)
    trzymaja = kije.map((q) => q.m); pozaTrzymania(o.stadion, trzymaja, true); }
  // dawne ogólne płótna i drzewce stadionu (bez człowieka przy kiju) ustępują temu oflagowaniu
  o.stadion.traverse((x) => { if (x.userData.rekwizytMlyna) x.visible = false; });
  return { obiekty, trzymaja: (wl) => pozaTrzymania(o.stadion, trzymaja, wl), stan: () => ({ plotna: sciany.length, kije: kije.length, hasla: hasla.length, trojkaty: idx.length / 3 + kije.length * 154, dlugosc, sciany: [rm, rg].filter((x): x is Rzad => !!x).map((x) => ({ osX: x.osX, zn: x.zn, linia: x.linia, podloga: x.podloga, od: x.od, do: x.do })) }) };
}
