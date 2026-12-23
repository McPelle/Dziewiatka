// Obraz herbu dla herbu 3D (three/herb3d.ts) — TEN SAM wybór co herb w UI:
//   • klub ze świata gry: herb własny gracza → plik po kluczHerbu() (herbKlucz.ts — jak <Herb>) → emblemat gry (projekt z
//     herbGenProjekt.ts — jak <HerbGenerowany>, w barwach klubu, z rokiem założenia i projektem z kreatora),
//   • klub po NAZWIE (transfer, puchary, kadra rywala): herbDlaNazwy() (herbZNazwy.ts — jak <HerbKlubuNazwa>),
//   • reprezentacja (federacja, kod FIFA): herbFederacji.ts (jak <EmblematFederacji>) — prawdziwy herb albo rysunek gry.
// Wynik: kwadratowe płótno z herbem BEZ tła (przezroczyste), wyśrodkowane, z marginesem na fazkę. Bez medalionu i bez cienia.
import { HERBY } from "../../data/herby";
import { barwyKlubu } from "../../data/barwy";
import { rokZalozenia } from "../../data/zalozenie";
import type { EmblematZ } from "../../data/reprezentacje-zagraniczne/typy";
import type { Klub, StanGry } from "../../engine/types";
import { kluczHerbu, nazwaPierwszejDruzyny } from "../herbKlucz";
import { herbDlaNazwy } from "../herbZNazwy";
import { kontrast, projektHerbuGen, type ProjektHerbuGen, type ProjektHerbuWlasny } from "../herbGenProjekt";
import { herbFederacji, wczytajHerbyFederacji } from "../reprezentacje/herbFederacji";
import { HERBY_BRAK_ORYGINALU } from "../../data/herbyBrakOryginalu";
import { herbHdNajwiekszy, wczytajHerbyHd } from "../herbHd";

export type KlubHerbu3D = Pick<Klub, "nazwa" | "herb"> & Partial<Pick<Klub, "herbWlasny" | "zalozony" | "herbProjekt" | "id">>;
/** Czyj herb: klub ze świata gry, klub po nazwie albo federacja (reprezentacja, kod FIFA: „POL”, „ESP”…). */
export type CelHerbu3D =
  | { klub: KlubHerbu3D }
  | { nazwa: string; s?: Pick<StanGry, "kluby">; kraj?: string }
  | { federacja: string; emblemat?: EmblematZ; barwy?: [string, string] };

/** Źródło obrazu po decyzji wyboru herbu (bez wczytywania). */
export type ZrodloObrazuHerbu3D =
  | { typ: "zasob"; zasob: unknown; klucz: string } // plik (require / { uri } / data URI herbu własnego) — adres rozwiązuje uriZasobu przy wczytaniu
  | { typ: "emblemat"; nazwa: string; tlo: string; akcent: string; rok?: number; projekt?: ProjektHerbuWlasny; klucz: string }
  | { typ: "svg"; svg: string; klucz: string }
  | { typ: "brak"; klucz: string };

function zrodloKlubu(k: KlubHerbu3D): ZrodloObrazuHerbu3D {
  if (k.herbWlasny) return { typ: "zasob", zasob: k.herbWlasny, klucz: `wlasny:${k.id ?? k.nazwa}:${k.herbWlasny.length}` };
  const kl = kluczHerbu(k);
  if (kl && HERBY[kl]) return { typ: "zasob", zasob: HERBY[kl], klucz: `plik:${kl}` };
  const nazwa = nazwaPierwszejDruzyny(k.nazwa) ?? k.nazwa; // rezerwy bez pliku — ten sam emblemat co pierwsza drużyna
  if (HERBY_BRAK_ORYGINALU.has(nazwa)) return { typ: "brak", klucz: `brakOryg:${nazwa}` }; // 2.1.23: prawdziwy klub bez oryginału — bez wymyślonego herbu w 3D
  const [tlo, akcent] = barwyKlubu(nazwa);
  return { typ: "emblemat", nazwa, tlo, akcent, rok: k.zalozony ?? rokZalozenia(nazwa), projekt: k.herbProjekt, klucz: `gen:${nazwa}:${tlo}${akcent}:${JSON.stringify(k.herbProjekt ?? {})}` };
}

/** Decyzja: skąd obraz herbu (synchronicznie; federacje — po wczytaniu mapy herbów, patrz obrazHerbu3D). */
export function zrodloHerbu3D(cel: CelHerbu3D): ZrodloObrazuHerbu3D {
  if ("klub" in cel) return zrodloKlubu(cel.klub);
  if ("federacja" in cel) {
    const kod = cel.federacja.toUpperCase(); const f = herbFederacji(kod);
    return f ? { typ: "zasob", zasob: f, klucz: `fed:${kod}` } : { typ: "brak", klucz: `fedbrak:${kod}` }; // 2.1.25: bez oryginału — bez wymyślonego herbu
  }
  const h = herbDlaNazwy(cel.s, cel.nazwa, "bezKlubu", cel.kraj);
  if (h.typ === "klub") return zrodloKlubu(h.klub);
  if (h.typ === "plik") return zrodloKlubu({ nazwa: h.nazwa, herb: h.klucz });
  if ((h.typ === "barwy" || h.typ === "nieznany") && HERBY_BRAK_ORYGINALU.has(nazwaPierwszejDruzyny(h.nazwa) ?? h.nazwa)) return { typ: "brak", klucz: `brakOryg:${h.nazwa}` };
  if (h.typ === "barwy") return { typ: "emblemat", nazwa: h.nazwa, tlo: h.barwy[0], akcent: h.barwy[1], rok: h.rok, klucz: `gen:${h.nazwa}:${h.barwy.join("")}:{}` };
  if (h.typ === "nieznany") { const [t, a] = barwyKlubu(h.nazwa); return { typ: "emblemat", nazwa: h.nazwa, tlo: t, akcent: a, klucz: `gen:${h.nazwa}:${t}${a}:{}` }; }
  return { typ: "brak", klucz: `brak:${cel.nazwa}` }; // brak klubu (wolny agent, akademia) — w 3D nie ma czego pokazać
}

const wczytaj = (src: string): Promise<HTMLImageElement | null> => new Promise((ok) => {
  const im = new Image(); im.crossOrigin = "anonymous"; let k = false;
  const kon = (v: HTMLImageElement | null) => { if (!k) { k = true; ok(v); } };
  im.onload = () => kon(im); im.onerror = () => kon(null); im.src = src; setTimeout(() => kon(null), 10000);
});

/** Emblemat gry na płótnie — ten sam układ co <HerbGenerowany> (HerbGen.tsx): jasny pierścień, tarcza/koło w barwie tła z obwódką,
 *  wzór heraldyczny w akcencie, połysk, roundel z monogramem (godłem), wstęga z rokiem, gwiazdki. Bez cienia rodzica. */
function rysujEmblemat(g: CanvasRenderingContext2D, N: number, pj: ProjektHerbuGen, R: number) {
  const W = R, Hh = pj.kolo ? R : R * 1.16, x0 = (N - W) / 2, y0 = (N - Hh) / 2 + (pj.gw > 0 ? R * 0.06 : 0);
  const sciezka = (x: number, y: number, w: number, h: number) => {
    g.beginPath();
    if (pj.kolo) g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    else { const rt = Math.min(R * 0.17, w / 2), rb = Math.min(R * 0.5, w / 2, h / 2); g.roundRect(x, y, w, h, [rt, rt, rb, rb]); }
  };
  const ring = Math.max(1.3, R / 20), bw = Math.max(1, R / 18);
  sciezka(x0, y0, W, Hh); g.fillStyle = "rgba(255,255,255,0.78)"; g.fill();
  const ix = x0 + ring, iy = y0 + ring, iw = W - 2 * ring, ih = Hh - 2 * ring;
  g.save(); sciezka(ix, iy, iw, ih); g.clip();
  g.fillStyle = pj.tlo; g.fillRect(ix, iy, iw, ih);
  g.fillStyle = pj.ak;
  const bx = ix + bw, by = iy + bw, BW = iw - 2 * bw, BH = ih - 2 * bw; // pole wewnątrz obwódki (pozycje absolutne jak w RN)
  const pas = (cx: number, cy: number, w: number, h: number, kat: number) => { g.save(); g.translate(cx, cy); g.rotate(kat); g.fillRect(-w / 2, -h / 2, w, h); g.restore(); };
  switch (pj.wzor) {
    case "pas": g.fillRect(bx, by + Hh * 0.37, BW, Hh * 0.28); break;
    case "slupy": g.fillRect(bx + W * 0.19, by, W * 0.16, BH); g.fillRect(bx + BW - W * 0.19 - W * 0.16, by, W * 0.16, BH); break;
    case "skos": pas(bx + BW / 2, by + Hh / 2, W * 1.5, W * 0.24, (-42 * Math.PI) / 180); break;
    case "szewron": pas(bx - W * 0.12 + W * 0.41, by + Hh * 0.26 + W * 0.075, W * 0.82, W * 0.15, (34 * Math.PI) / 180); pas(bx + BW + W * 0.12 - W * 0.41, by + Hh * 0.26 + W * 0.075, W * 0.82, W * 0.15, (-34 * Math.PI) / 180); break;
    case "polowa": g.fillRect(bx, by, BW / 2, BH); break;
    case "cwiartki": g.fillRect(bx, by, BW / 2, BH / 2); g.fillRect(bx + BW / 2, by + BH / 2, BW / 2, BH / 2); break;
    case "luk": g.beginPath(); g.ellipse(bx - W * 0.1 + W * 0.6, by - Hh * 0.52 + Hh * 0.45, W * 0.6, Hh * 0.45, 0, 0, Math.PI * 2); g.fill(); break;
    default: break;
  }
  g.fillStyle = "rgba(255,255,255,0.07)"; g.fillRect(ix, iy, iw, Hh * 0.3); // połysk u góry
  g.restore();
  // obwódka tarczy (akcent przyciemniony)
  g.save(); sciezka(ix + bw / 2, iy + bw / 2, iw - bw, ih - bw); g.lineWidth = bw; g.strokeStyle = pj.akCiemny; g.stroke(); g.restore();
  const cx = N / 2, gw = pj.wzor === "gwiazda" && R >= 32;
  if (gw) { g.fillStyle = pj.ak; g.font = `900 ${R * 0.26}px Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "top"; g.fillText("★", cx, y0 + Hh * 0.08); }
  const disc = W * (pj.kolo ? 0.64 : 0.6), cy = y0 + Hh / 2 + (gw ? R * 0.05 : 0);
  g.beginPath(); g.arc(cx, cy, disc / 2, 0, Math.PI * 2); g.fillStyle = pj.tlo; g.fill(); g.lineWidth = Math.max(1, R / 22); g.strokeStyle = pj.ak; g.stroke();
  const tekst = pj.symbol || pj.mono; g.fillStyle = pj.tekst; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `900 ${disc * (tekst.length >= 3 ? 0.42 : 0.5)}px Arial, sans-serif`; g.fillText(tekst, cx, cy - (pj.sufiks ? disc * 0.06 : 0));
  if (pj.sufiks) { g.globalAlpha = 0.8; g.font = `800 ${disc * 0.2}px Arial, sans-serif`; g.fillText(pj.sufiks, cx, cy + disc * 0.26); g.globalAlpha = 1; }
  if (pj.rokWstega && pj.rok) {
    g.font = `800 ${R * 0.17}px Arial, sans-serif`; const tw = g.measureText(String(pj.rok)).width + R * 0.2, th = R * 0.22, ty = y0 + Hh - Hh * 0.05 - ring - th;
    g.beginPath(); g.roundRect(cx - tw / 2, ty, tw, th, R * 0.06); g.fillStyle = pj.akCiemny; g.fill();
    g.fillStyle = kontrast(pj.akCiemny); g.fillText(String(pj.rok), cx, ty + th / 2 + 1);
  }
  if (pj.gw > 0) { g.fillStyle = "#ffd100"; g.font = `900 ${R * 0.16}px Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "top"; g.fillText("★".repeat(pj.gw), cx, y0 - R * 0.2); }
}

/** Płótno N×N z herbem (przezroczyste tło), wpisanym w `wypelnienie` boku. null — brak herbu / błąd obrazu. */
export async function obrazHerbu3D(cel: CelHerbu3D, N = 512, wypelnienie = 0.9): Promise<{ plotno: HTMLCanvasElement; klucz: string } | null> {
  if (typeof document === "undefined") return null;
  if ("federacja" in cel) await wczytajHerbyFederacji();
  const z = zrodloHerbu3D(cel); if (z.typ === "brak") return null;
  const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"); if (!g) return null;
  if (z.typ === "emblemat") {
    const R = N * wypelnienie / 1.16;
    rysujEmblemat(g, N, projektHerbuGen({ nazwa: z.nazwa, tlo: z.tlo, akcent: z.akcent, rok: z.rok, rozmiar: 96, projekt: z.projekt }), R);
    return { plotno: c, klucz: z.klucz };
  }
  // 2.1.25: scena 3D — największy wariant HD herbu (do 1024 px, nie większy niż źródło), gdy jest
  let zasob = z.typ === "zasob" ? z.zasob : undefined;
  if (z.typ === "zasob" && z.klucz.startsWith("plik:")) { await wczytajHerbyHd(); zasob = herbHdNajwiekszy(z.klucz.slice(5)) ?? zasob; }
  const uri = z.typ === "svg" ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(z.svg)}` : (await import("../uriZasobu")).uriZasobu(zasob!); // react-native tylko tu (Node: testy decyzji bez RN)
  if (!uri) return null;
  const im = await wczytaj(uri);
  if (!im) return null;
  const w0 = im.naturalWidth || im.width || N, h0 = im.naturalHeight || im.height || N;
  const sk = Math.min((N * wypelnienie) / w0, (N * wypelnienie) / h0), w = w0 * sk, h = h0 * sk;
  g.drawImage(im, (N - w) / 2, (N - h) / 2, w, h);
  return { plotno: c, klucz: z.klucz };
}
