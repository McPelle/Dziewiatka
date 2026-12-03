// Projekt graficzny stroju (płótno 2D) — wspólny dla strojów 3D (stroj3d.ts) i koszulki na portretach 3D (twarz3d.ts).
// Płótno 2×2 paneli: [przód koszulki | tył koszulki] / [przód spodenek | tył spodenek]. Każdy panel to rzut prostokątny
// w układzie modelu piłkarza (metry, przodem do +Z): przód — x rośnie w prawo obrazu od strony widza patrzącego na pierś,
// tył — lustrzanie (widz patrzy na plecy). Wzór (pasy, obręcze, szarfa, połówki, szachownica, rękawy), herb, logo producenta,
// sponsorzy (wersja jednokolorowa z logoSponsora — nadruk w kontrze do materiału), naszywka ligi, nazwisko i numer.
// Shader rzutuje panel na tkaninę: nadruk dostaje fałdy, splot i światło materiału (wtopiony, nie naklejony).
import { kolorNadruku, uriLogo } from "../logoSponsora";
import type { SponsorzyStroju } from "../sponsorzyStroju";

export type WzorProjektu = "jednolity" | "pasy" | "rekaw" | "poziome" | "szarfa" | "polowki" | "szachownica";
export interface NaszywkaProjektu { uri: string; tlo?: string; obwodka: string; prop: number; promien: number }
/** Układ naszywek meczu (ui/naszywkiObraz.ts ← generatorNaszywek/generatorBrandinguLig): prawy rękaw góra→dół, lewy rękaw,
 *  śliniak (przód pod kołnierzykiem), plecy nad nazwiskiem (1. Liga), małe oznaczenia nad herbem (jubileusz, 11.11). */
export interface NaszywkiProjektu { prawy: NaszywkaProjektu[]; lewy: NaszywkaProjektu[]; sliniak?: NaszywkaProjektu; plecy?: NaszywkaProjektu; nadHerbem: NaszywkaProjektu[] }
export interface ProjektStroju {
  baza: string; dodatek: string; wzor: WzorProjektu; spodenki: string; getry: string;
  bramkarz?: boolean; kolnierz: "okragly" | "V" | "polo";
  numer?: string; nazwisko?: string; herb?: string | null; naszywka?: NaszywkaProjektu | null; sponsorzy?: SponsorzyStroju;
  /** pełny układ naszywek meczu (zastępuje `naszywka`) */ naszywki?: NaszywkiProjektu;
}

/** Opcje kompletu (strój 3D i koszulka portretu). */
export interface OpcjeStroju3D {
  baza: string; dodatek: string; wzor: string; spodenki?: string; getry?: string;
  bramkarz?: boolean; /** bramkarz w pozie A siatki (dawny wygląd) — domyślnie ręce wzdłuż tułowia */ rozlozoneRece?: boolean; tylkoKoszulka?: boolean; tyl?: boolean; numer?: number | string; nazwisko?: string;
  herb?: string | null; naszywka?: NaszywkaProjektu | null; sponsorzy?: SponsorzyStroju; naszywki?: NaszywkiProjektu;
  /** kolor skóry — postać z rękami i nogami (zdjęcie drużyny) */ skora?: string;
}
const rgbK = (h: string) => { const x = h.replace("#", ""); const f = x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6); const n = parseInt(f, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const ok = (h: unknown, d: string) => (typeof h === "string" && /^#[0-9a-fA-F]{3,8}$/.test(h) ? h : d);
/** Krój kołnierza stały dla kompletu (jak w StrojSvg — deterministyczny z kolorów); bramkarz — okrągły. */
export function kolnierzStroju(baza: string, dodatek: string, bramkarz?: boolean): "okragly" | "V" | "polo" {
  return bramkarz ? "okragly" : (["okragly", "V", "polo", "okragly", "V"] as const)[(rgbK(baza).reduce((x, y) => x + y, 0) + rgbK(dodatek)[1] * 3) % 5];
}
export function projektZOpcji(o: OpcjeStroju3D): ProjektStroju {
  const baza = ok(o.baza, "#1f7a43"), dodatek = ok(o.dodatek, "#ffffff");
  return {
    baza, dodatek, wzor: (o.wzor as WzorProjektu) || "jednolity", spodenki: ok(o.spodenki, o.bramkarz ? baza : dodatek), getry: ok(o.getry, baza),
    bramkarz: o.bramkarz, kolnierz: kolnierzStroju(baza, dodatek, o.bramkarz), numer: o.numer != null && o.numer !== "" ? String(o.numer) : undefined,
    nazwisko: o.nazwisko, herb: o.herb ?? null, naszywka: o.naszywka ?? null, sponsorzy: o.sponsorzy, naszywki: o.naszywki,
  };
}

/** Obszary rzutu paneli (metry w układzie modelu): lewy górny róg (x0, y1) i bok kwadratu s. */
export const RZUT = { koszulka: { x0: -0.37, y1: 1.68, s: 0.74 }, spodenki: { x0: -0.25, y1: 1.1, s: 0.5 } } as const;

const rgb = (h: string) => { const x = h.replace("#", ""); const f = x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6); const n = parseInt(f, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const jasnosc = (h: string) => { const [r, g, b] = rgb(h); return (r * 0.2126 + g * 0.7152 + b * 0.0722) / 255; };
const roznica = (a: string, b: string) => { const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b); return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2); };

const obrazy = new Map<string, Promise<HTMLImageElement | null>>();
/** Wczytanie obrazka (pamięć podręczna; błąd → null). */
export function obraz(uri: string): Promise<HTMLImageElement | null> {
  let p = obrazy.get(uri);
  if (!p) {
    p = new Promise((ok) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => ok(im); im.onerror = () => ok(null); im.src = uri; setTimeout(() => ok(im.complete && im.naturalWidth ? im : null), 6000); });
    obrazy.set(uri, p); if (obrazy.size > 300) obrazy.delete(obrazy.keys().next().value as string);
  }
  return p;
}

/** Kolor napisów (numer, nazwisko) — jak nadruk klubowy: kontrast do koszulki. */
export function kolorNapisow(p: Pick<ProjektStroju, "baza">): string { return jasnosc(p.baza) > 0.58 ? "#151515" : "#ffffff"; }

type Ctx = CanvasRenderingContext2D;
interface Panel { g: Ctx; R: number; ox: number; oy: number; x0: number; y1: number; s: number; tyl: boolean }
/** Przejście z metrów modelu do pikseli panelu (tył — lustro w osi X). */
const px = (P: Panel, x: number) => P.ox + ((P.tyl ? -x : x) - P.x0) / P.s * P.R;
const py = (P: Panel, y: number) => P.oy + (P.y1 - y) / P.s * P.R;
const m2p = (P: Panel, m: number) => m / P.s * P.R;

function wzorKoszulki(P: Panel, p: ProjektStroju) {
  const { g } = P; const d = p.dodatek;
  g.save(); g.beginPath(); g.rect(P.ox, P.oy, P.R, P.R); g.clip();
  g.fillStyle = p.baza; g.fillRect(P.ox, P.oy, P.R, P.R);
  g.fillStyle = d;
  const prost = (x0: number, y0: number, x1: number, y1: number) => { const a = px(P, x0), b = px(P, x1); g.fillRect(Math.min(a, b), py(P, y1), Math.abs(b - a), py(P, y0) - py(P, y1)); };
  switch (p.wzor) {
    case "pasy": for (let i = -3; i <= 3; i++) if (i % 2 === 0) prost(i * 0.056 - 0.028, 0.9, i * 0.056 + 0.028, 1.7); break;
    case "poziome": for (let i = 0; i < 6; i++) if (i % 2 === 1) prost(-0.5, 1.02 + i * 0.1, 0.5, 1.02 + i * 0.1 + 0.1); break;
    case "polowki": prost(0, 0.9, 0.5, 1.7); break;
    case "szachownica": for (let r = 0; r < 10; r++) for (let c = -6; c < 6; c++) if ((r + c + 100) % 2) prost(c * 0.08, 0.98 + r * 0.08, c * 0.08 + 0.08, 0.98 + r * 0.08 + 0.08); break;
    case "szarfa": { // z prawego barku zawodnika (−x) do lewego biodra (+x); na plecach ciąg dalszy
      g.beginPath(); const pkt = [[-0.26, 1.62], [-0.15, 1.62], [0.26, 1.07], [0.26, 0.97], [0.17, 0.97]] as const;
      g.moveTo(px(P, pkt[0][0]), py(P, pkt[0][1])); for (const [x, y] of pkt.slice(1)) g.lineTo(px(P, x), py(P, y)); g.lineTo(px(P, -0.3), py(P, 1.52)); g.closePath(); g.fill(); break;
    }
    case "jednolity": prost(-0.215, 1.0, -0.19, 1.47); prost(0.19, 1.0, 0.215, 1.47); break; // wstawki boczne
    default: break;
  }
  // rękawy w drugim kolorze; mankiety
  if (p.wzor === "rekaw") { prost(-0.6, 0.9, -0.212, 1.7); prost(0.212, 0.9, 0.6, 1.7); }
  if (p.wzor === "polowki") { g.fillStyle = d; prost(-0.6, 0.9, -0.212, 1.7); }
  g.restore();
}

/** Logo sponsora jako nadruk jednokolorowy, wpasowany w prostokąt (środek cx, cy; szerokość/wysokość w metrach). */
async function nadruk(P: Panel, nazwa: string | undefined, tlo: string, cx: number, cy: number, w: number, h: number, uklad: "poziomy" | "napis" = "poziomy", obwodka = false) {
  if (!nazwa) return;
  const kol = obwodka ? (jasnosc(tlo) > 0.58 ? "#151515" : "#ffffff") : kolorNadruku(tlo, nazwa);
  const im = await obraz(uriLogo(nazwa, { uklad, mono: kol })); if (!im) return;
  const W = m2p(P, w), H = m2p(P, h), a = im.naturalWidth / Math.max(1, im.naturalHeight);
  let dw = W, dh = W / a; if (dh > H) { dh = H; dw = H * a; }
  const x = px(P, cx) - dw / 2, y = py(P, cy) - dh / 2;
  if (obwodka) { // strój wzorzysty (pasy, obręcze…): nadruk z konturem w kontrze — czytelny na obu barwach
    const ob = await obraz(uriLogo(nazwa, { uklad, mono: jasnosc(kol) > 0.5 ? "#141414" : "#ffffff" }));
    if (ob) { const r = Math.max(1, dh * 0.045); for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; P.g.drawImage(ob, x + Math.cos(t) * r, y + Math.sin(t) * r, dw, dh); } }
  }
  P.g.drawImage(im, x, y, dw, dh);
}

function napis(P: Panel, t: string, cx: number, cy: number, wys: number, maxW: number, kol: string, obw: string | null, grubObw = 0.12) {
  const { g } = P; const H = m2p(P, wys);
  g.save(); g.font = `900 ${H}px 'Arial Black', 'Helvetica Neue', Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  const w = g.measureText(t).width, max = m2p(P, maxW); const sk = w > max ? max / w : 1;
  g.translate(px(P, cx), py(P, cy)); g.scale(sk, 1);
  if (obw) { g.lineJoin = "round"; g.lineWidth = H * grubObw; g.strokeStyle = obw; g.strokeText(t, 0, H * 0.04); }
  g.fillStyle = kol; g.fillText(t, 0, H * 0.04); g.restore();
}

/** Naszywka (obraz w zaokrąglonej ramce z tłem i obwódką) wyśrodkowana w (cx, cy), wysokość hM metrów. */
async function naszywkaNa(P: Panel, n: NaszywkaProjektu, cx: number, cy: number, hM: number) {
  const { g } = P; const im = await obraz(n.uri);
  const H = m2p(P, hM), W = H * n.prop, r = m2p(P, hM * n.promien / 8);
  g.save(); g.translate(px(P, cx), py(P, cy));
  const zaokr = () => { g.beginPath(); g.moveTo(-W / 2 + r, -H / 2); g.arcTo(W / 2, -H / 2, W / 2, H / 2, r); g.arcTo(W / 2, H / 2, -W / 2, H / 2, r); g.arcTo(-W / 2, H / 2, -W / 2, -H / 2, r); g.arcTo(-W / 2, -H / 2, W / 2, -H / 2, r); g.closePath(); };
  if (n.tlo) { zaokr(); g.fillStyle = n.tlo; g.fill(); }
  if (im) { g.save(); zaokr(); g.clip(); const k = n.tlo ? 0.78 : 1; g.drawImage(im, -W * k / 2, -H * k / 2, W * k, H * k); g.restore(); }
  zaokr(); g.lineWidth = Math.max(1, H * 0.05); g.strokeStyle = n.obwodka; g.stroke(); g.restore();
}

/** Maluje cały projekt stroju. `R` — bok jednego panelu w pikselach (płótno 2R × 2R). */
export async function malujProjekt(p: ProjektStroju, R = 1024, plotno?: HTMLCanvasElement): Promise<HTMLCanvasElement> {
  const c = plotno ?? document.createElement("canvas"); c.width = c.height = 2 * R;
  const g = c.getContext("2d")!; g.clearRect(0, 0, 2 * R, 2 * R);
  const K = RZUT.koszulka, S = RZUT.spodenki;
  const przod: Panel = { g, R, ox: 0, oy: 0, x0: K.x0, y1: K.y1, s: K.s, tyl: false };
  const tyl: Panel = { g, R, ox: R, oy: 0, x0: K.x0, y1: K.y1, s: K.s, tyl: true };
  wzorKoszulki(przod, p); wzorKoszulki(tyl, p);
  const sp = p.sponsorzy ?? {};
  const kolN = kolorNapisow(p);
  const wzorzysty = p.wzor !== "jednolity" && p.wzor !== "rekaw";
  const obwNapisu = wzorzysty ? (jasnosc(kolN) > 0.5 ? "#151515" : "#ffffff") : roznica(p.dodatek, p.baza) > 200 && roznica(p.dodatek, kolN) > 200 ? p.dodatek : null;
  // ——— przód: herb (lewa pierś zawodnika = +x), producent (prawa pierś), sponsor główny, naszywka ligi (prawy rękaw = −x), sponsor rękawa (lewy) ———
  if (p.herb) { const im = await obraz(p.herb); if (im) { const s = m2p(przod, 0.085), a = im.naturalWidth / Math.max(1, im.naturalHeight); const w = a > 1 ? s : s * a, h = a > 1 ? s / a : s; g.drawImage(im, px(przod, 0.088) - w / 2, py(przod, 1.455) - h / 2, w, h); } }
  if (sp.producent) {
    const kol = kolorNadruku(p.baza);
    const im = await obraz(uriLogo(sp.producent, { uklad: "znak", mono: kol }));
    if (im) { const s = m2p(przod, 0.045); g.drawImage(im, px(przod, -0.088) - s / 2, py(przod, 1.465) - s / 2, s, s); }
  }
  await nadruk(przod, sp.piers, p.baza, 0, p.kolnierz === "V" ? 1.325 : 1.34, 0.27, 0.105, "poziomy", wzorzysty);
  const nzw = p.naszywki ?? { prawy: p.naszywka ? [p.naszywka] : [], lewy: [], nadHerbem: [] };
  // prawy rękaw (−x): naszywka rozgrywek, pod nią druga (sponsor rozgrywek 1. Ligi / kampania UEFA) — mniejsza
  for (const [i, n] of nzw.prawy.slice(0, 2).entries()) await naszywkaNa(przod, n, -0.275, i ? 1.41 : nzw.prawy.length > 1 ? 1.482 : 1.47, i ? 0.048 : nzw.prawy.length > 1 ? 0.062 : 0.072);
  // lewy rękaw (+x): naszywka (PP na obu rękawach, kampania reprezentacji) — sponsor rękawa niżej
  for (const n of nzw.lewy.slice(0, 1)) await naszywkaNa(przod, n, 0.275, 1.482, 0.062);
  // śliniak: przód pod kołnierzykiem, centralnie (sponsor tytularny Betclic 1./2./3. Ligi)
  if (nzw.sliniak) await naszywkaNa(przod, nzw.sliniak, 0, p.kolnierz === "V" ? 1.425 : 1.445, 0.036);
  for (const [i, n] of nzw.nadHerbem.slice(0, 2).entries()) await naszywkaNa(przod, n, 0.088 + i * 0.05 - (nzw.nadHerbem.length > 1 ? 0.025 : 0), 1.512, 0.022);
  const kolRekawa = p.wzor === "rekaw" || p.wzor === "polowki" ? p.dodatek : p.baza;
  await nadruk(przod, sp.rekaw, kolRekawa, 0.275, nzw.lewy.length ? 1.415 : 1.475, 0.09, nzw.lewy.length ? 0.04 : 0.05, "napis");
  // ——— tył: kark, sponsor nad nazwiskiem, nazwisko, numer, sponsor pod numerem ———
  await nadruk(tyl, sp.kark, p.baza, 0, 1.592, 0.08, 0.022, "napis", wzorzysty);
  if (p.nazwisko) napis(tyl, p.nazwisko.toUpperCase(), 0, 1.5, 0.05, 0.3, kolN, wzorzysty ? obwNapisu : null, 0.16);
  await nadruk(tyl, sp.plecyGora, p.baza, 0, p.nazwisko ? 1.552 : 1.53, 0.17, 0.034, "napis", wzorzysty);
  if (nzw.plecy) await naszywkaNa(tyl, nzw.plecy, 0, p.nazwisko ? 1.552 : 1.53, 0.032); // 1. Liga: sponsor rozgrywek nad nazwiskiem
  if (p.numer) napis(tyl, p.numer, 0, 1.335, 0.2, 0.3, kolN, obwNapisu, 0.13);
  await nadruk(tyl, sp.plecyDol, p.baza, 0, 1.175, 0.2, 0.05, "napis", wzorzysty);
  // ——— spodenki: lampas i pas, numer na prawej nogawce, sponsor na lewej ———
  const sPrz: Panel = { g, R, ox: 0, oy: R, x0: S.x0, y1: S.y1, s: S.s, tyl: false };
  const sTyl: Panel = { g, R, ox: R, oy: R, x0: S.x0, y1: S.y1, s: S.s, tyl: true };
  const trim = roznica(p.spodenki, p.dodatek) < 60 ? p.baza : p.dodatek;
  for (const P of [sPrz, sTyl]) {
    g.fillStyle = p.spodenki; g.fillRect(P.ox, P.oy, R, R);
    g.fillStyle = trim; for (const sx of [-1, 1]) { const a = px(P, sx * 0.2), b = px(P, sx * 0.215); g.fillRect(Math.min(a, b), py(P, 1.02), Math.abs(b - a), py(P, 0.78) - py(P, 1.02)); }
    g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(P.ox, py(P, 1.02), R, m2p(P, 0.022)); // pas (gumka)
  }
  const kolS = jasnosc(p.spodenki) > 0.58 ? "#151515" : "#ffffff";
  if (p.numer) napis(sPrz, p.numer, -0.1, 0.845, 0.055, 0.08, kolS, null);
  await nadruk(sPrz, sp.spodenki, p.spodenki, 0.1, 0.85, 0.09, 0.03, "napis");
  return c;
}
