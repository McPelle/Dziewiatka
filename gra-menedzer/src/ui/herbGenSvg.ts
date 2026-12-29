// 2.2.0: herb klubu BEZ pliku (kreator klubu, kluby bez herbu w danych) jako obraz SVG (data URI) — ten sam projekt i układ co
// <HerbGenerowany> (HerbGen.tsx) i three/herb3dObraz.rysujEmblemat. Dzięki temu koszulka, opaska kapitana i sceny 3D pokazują ten sam
// herb co menu (wcześniej strój takiego klubu był bez herbu, a opaska miała sam monogram). Bez React Native i płótna.
import type { Klub } from "../engine/types";
import { barwyKlubu } from "../data/barwy";
import { rokZalozenia } from "../data/zalozenie";
import { nazwaPierwszejDruzyny } from "./herbKlucz";
import { kontrast, projektHerbuGen } from "./herbGenProjekt";

const pamiec = new Map<string, string>();
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Data URI herbu rysowanego przez grę — klub bez pliku herbu i bez herbu własnego. */
export function uriHerbuGenerowanego(k: Pick<Klub, "nazwa"> & Partial<Pick<Klub, "zalozony" | "herbProjekt" | "barwyWlasne">>): string {
  const nazwa = nazwaPierwszejDruzyny(k.nazwa) ?? k.nazwa; const [tlo, akcent] = k.barwyWlasne ?? barwyKlubu(nazwa); const rok = k.zalozony ?? rokZalozenia(nazwa);
  const kl = `${nazwa}|${tlo}|${akcent}|${rok ?? ""}|${JSON.stringify(k.herbProjekt ?? {})}`; const jest = pamiec.get(kl); if (jest) return jest;
  const R = 400, pj = projektHerbuGen({ nazwa, tlo, akcent, rok, rozmiar: 96, projekt: k.herbProjekt });
  const W = R, H = pj.kolo ? R : R * 1.16, y0 = pj.gw > 0 ? R * 0.2 : 0, n = (x: number) => +x.toFixed(1);
  const kszt = (x: number, y: number, w: number, h: number, a: string) => { if (pj.kolo) return `<ellipse cx="${n(x + w / 2)}" cy="${n(y + h / 2)}" rx="${n(w / 2)}" ry="${n(h / 2)}" ${a}/>`;
    const t = Math.min(R * 0.17, w / 2), b = Math.min(R * 0.5, w / 2, h / 2);
    return `<path d="M${n(x + t)} ${n(y)}H${n(x + w - t)}A${n(t)} ${n(t)} 0 0 1 ${n(x + w)} ${n(y + t)}V${n(y + h - b)}A${n(b)} ${n(b)} 0 0 1 ${n(x + w - b)} ${n(y + h)}H${n(x + b)}A${n(b)} ${n(b)} 0 0 1 ${n(x)} ${n(y + h - b)}V${n(y + t)}A${n(t)} ${n(t)} 0 0 1 ${n(x + t)} ${n(y)}Z" ${a}/>`; };
  const pr = (x: number, y: number, w: number, h: number, kol: string, dod = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${kol}" ${dod}/>`;
  const txt = (t: string, x: number, y: number, r: number, kol: string, dod = "") => `<text x="${n(x)}" y="${n(y + r * 0.36)}" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="${n(r)}" text-anchor="middle" fill="${kol}" ${dod}>${esc(t)}</text>`;
  const ring = R / 20, bw = R / 18, ix = ring, iy = y0 + ring, iw = W - 2 * ring, ih = H - 2 * ring, bx = ix + bw, by = iy + bw, BW = iw - 2 * bw, BH = ih - 2 * bw, ak = pj.ak;
  const obr = (cx: number, cy: number, w: number, h: number, kat: number) => pr(cx - w / 2, cy - h / 2, w, h, ak, `transform="rotate(${kat} ${n(cx)} ${n(cy)})"`);
  const wz: Record<string, () => string> = {
    pas: () => pr(bx, by + H * 0.37, BW, H * 0.28, ak), slupy: () => pr(bx + W * 0.19, by, W * 0.16, BH, ak) + pr(bx + BW - W * 0.35, by, W * 0.16, BH, ak),
    skos: () => obr(bx + BW / 2, by + H / 2, W * 1.5, W * 0.24, -42), szewron: () => obr(bx + W * 0.29, by + H * 0.26 + W * 0.075, W * 0.82, W * 0.15, 34) + obr(bx + BW - W * 0.29, by + H * 0.26 + W * 0.075, W * 0.82, W * 0.15, -34),
    polowa: () => pr(bx, by, BW / 2, BH, ak), cwiartki: () => pr(bx, by, BW / 2, BH / 2, ak) + pr(bx + BW / 2, by + BH / 2, BW / 2, BH / 2, ak),
    luk: () => `<ellipse cx="${n(bx + W * 0.5)}" cy="${n(by - H * 0.07)}" rx="${n(W * 0.6)}" ry="${n(H * 0.45)}" fill="${ak}"/>`,
  };
  const cx = W / 2, gwiazda = pj.wzor === "gwiazda", disc = W * (pj.kolo ? 0.64 : 0.6), cy = y0 + H / 2 + (gwiazda ? R * 0.05 : 0), t = pj.symbol || pj.mono;
  let s = kszt(0, y0, W, H, 'fill="#ffffff" fill-opacity="0.78"') + `<clipPath id="t">${kszt(ix, iy, iw, ih, "")}</clipPath><g clip-path="url(#t)">${pr(ix, iy, iw, ih, pj.tlo)}${wz[pj.wzor]?.() ?? ""}${pr(ix, iy, iw, H * 0.3, "#ffffff", 'fill-opacity="0.07"')}</g>`
    + kszt(ix + bw / 2, iy + bw / 2, iw - bw, ih - bw, `fill="none" stroke="${pj.akCiemny}" stroke-width="${n(bw)}"`)
    + (gwiazda ? txt("★", cx, y0 + H * 0.17, R * 0.26, ak) : "")
    + `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(disc / 2)}" fill="${pj.tlo}" stroke="${ak}" stroke-width="${n(R / 22)}"/>`
    + txt(t, cx, cy - (pj.sufiks ? disc * 0.06 : 0), disc * (t.length >= 3 ? 0.42 : 0.5), pj.tekst) + (pj.sufiks ? txt(pj.sufiks, cx, cy + disc * 0.26, disc * 0.2, pj.tekst, 'fill-opacity="0.8"') : "");
  if (pj.rokWstega && rok) { const tw = R * 0.17 * 0.556 * String(rok).length + R * 0.2, th = R * 0.22, ty = y0 + H - H * 0.05 - ring - th;
    s += pr(cx - tw / 2, ty, tw, th, pj.akCiemny, `rx="${n(R * 0.06)}"`) + txt(String(rok), cx, ty + th / 2, R * 0.17, kontrast(pj.akCiemny)); }
  if (pj.gw > 0) s += txt("★".repeat(pj.gw), cx, R * 0.09, R * 0.16, "#ffd100");
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${n(W)}" height="${n(y0 + H)}" viewBox="0 0 ${n(W)} ${n(y0 + H)}">${s}</svg>`)}`;
  if (pamiec.size > 200) pamiec.delete(pamiec.keys().next().value as string);
  pamiec.set(kl, uri); return uri;
}
