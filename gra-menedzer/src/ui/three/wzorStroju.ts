// Projekt graficzny stroju (płótno 2D) — wspólny dla strojów 3D (stroj3d.ts) i koszulki na portretach 3D (twarz3d.ts).
// Płótno 2×2 paneli: [przód koszulki | tył koszulki] / [przód spodenek | tył spodenek]. Każdy panel to rzut prostokątny
// w układzie modelu piłkarza (metry, przodem do +Z): przód — x rośnie w prawo obrazu od strony widza patrzącego na pierś,
// tył — lustrzanie (widz patrzy na plecy). Wzór (pasy, obręcze, szarfa, połówki, szachownica, rękawy), herb, logo producenta,
// sponsorzy (wersja jednokolorowa z logoSponsora — nadruk w kontrze do materiału), naszywka ligi, nazwisko i numer.
// Shader rzutuje panel na tkaninę: nadruk dostaje fałdy, splot i światło materiału (wtopiony, nie naklejony).
import { rysujPlecy, wzorZPolem } from "./numerPlecow";
import type { ZnakWodnyOpaski } from "../../engine/generatorBrandinguLig/opaskaKlubowa";
import { herbWodny, koloryTla, PAS_SRODKOWY, pierwszyPlan, wczytajZnakiOpaski, type UkladOpaski, type ZnakiOpaski } from "./opaskaZnaki"; // G41: ten sam rysunek co bryła 3D
import { tekstKrojem } from "./krojNapisu"; // 2.1.10
import type { KrojNapisu } from "../../engine/wygladDodatki";
import { kolorRekawa } from "../../engine/generatorUbioru";
import { jestKodemKolnierza, krojBazowyZKodu } from "../../engine/generatorKolnierzy/kod";
import { PAS_PIERSI, ukladPiersi } from "./ukladPiersi";
export { ukladPiersi, kolizjePiersi, KOLNIERZ_PRZOD, type ProstokatPiersi } from "./ukladPiersi";
import type * as THREE from "three";
import { kolorNadruku, logoSponsora, uriLogo } from "../logoSponsora";
import type { SponsorzyStroju } from "../sponsorzyStroju";
import { obwodkaHaftu, rysujZnakBezTla, wariantNaPodloze } from "../naszywkiWektorowe";
import { kontrast as kontrastWcag, planRekawow, REKAW, type ElementRekawa, type PlanRekawow, type WejscieRekawow } from "../../engine/generatorNaszywek/rekawy";

export type WzorProjektu = "jednolity" | "pasy" | "rekaw" | "poziome" | "szarfa" | "polowki" | "szachownica" | "prazki" | "pasPiers" | "pasSrodek" | "pasSzeroki" | "gradient" | "tonalny";
export interface NaszywkaProjektu { uri: string; tlo?: string; obwodka: string; prop: number; promien: number; /** id naszywki z generatora (klucz pamięci tekstur stroju) */ id?: string;
  /** naszywka BEZ TŁA: kolor dominujący znaku (obwódka haftu, gdy zlewa się z tkaniną) */ kolor?: string; /** warianty koloru znaku (np. Betclic czerwony/biały/czarny) — wybór wg podłoża */ warianty?: { kolor: string; uri: string }[];
  /** znak z własnym polem (cała naszywka = kształt znaku): bez obwódki haftu, z cieniem grubości materiału */ pole?: boolean; /** PK101: w linii herbu i producenta (partner główny Ekstraklasy) — ukladPiersi */ liniaHerbu?: boolean }
/** Układ naszywek meczu (ui/naszywkiObraz.ts ← generatorNaszywek/generatorBrandinguLig): prawy rękaw góra→dół, lewy rękaw,
 *  śliniak (przód pod kołnierzykiem), plecy nad nazwiskiem (1. Liga), małe oznaczenia nad herbem (jubileusz, 11.11). */
export interface NaszywkiProjektu { prawy: NaszywkaProjektu[]; lewy: NaszywkaProjektu[]; sliniak?: NaszywkaProjektu; plecy?: NaszywkaProjektu; nadHerbem: NaszywkaProjektu[];
  /** limit sponsora na piersi w tych rozgrywkach (cm²; UEFA 200, PZPN 350; reprezentacje 0 — FIFA 12.1) — ukladPiersi */ piersMaxCm2?: number;
  /** numer z przodu koszulki (reprezentacje: regulamin turnieju; FIFA 13.4.2 / UEFA 10.10 — 10–15 cm w strefie piersi) */ numerPrzod?: boolean }
/** Edycja okolicznościowa (generatorBrandinguLig/edycje.ts → ProjektEdycji): obszycia, napisy, herb jubileuszowy, logo charytatywne. */
export interface EdycjaProjektu {
  wzor?: WzorProjektu; kolnierz?: KrojKolnierza; kolorKolnierza?: string; mankiety?: string[]; napisKark?: string; flagaKark?: boolean;
  herbJubileuszowy?: { od: number; do: number; kolor: string }; piersCharytatywna?: string; kolorNapisow?: string;
}
/** Opaski na rękawach: kapitana (lewy rękaw) i czarna żałobna (lewy; u kapitana — prawy). */
export interface OpaskiProjektu { kapitan?: { kolor: string; napis: string; obwodka?: string; /** 2.1.18: znak wodny opaski klubowej */ znak?: ZnakWodnyOpaski;
    /** G41 (sesja 7): herb (wodny/ostry) i znak rozgrywek obok „C” (obraz naszywki prawego rękawa) — three/opaskaZnaki.ts */ znaki?: ZnakiOpaski;
    /** G41 (wzór gracza): tło w obu barwach drużyny / barwy zapasowe opaski jednokolorowej (rekawy.OpaskaWejscie) */ tlo?: [string, string]; zapas?: string[];
    /** 2.2.0: wykończenie opaski wybrane przez klub */ wariant?: "A" | "B" | "C" }; zaloba?: boolean;
  /** P21: własna opaska zawodnika z kreatora (czarna albo w barwach klubu) — na ramieniu bez opaski kapitana */ wlasna?: "czarna" | "barwy" }
/** 2.1.18: druga opaska na ramię jako bryła 3D — żałobna drużyny (czarna) ma pierwszeństwo przed własną z kreatora. */
export function drugaOpaska3D(p: Pick<ProjektStroju, "wzor" | "baza" | "dodatek" | "wyglad" | "opaski">): { kolor: string } | null {
  if (p.opaski?.zaloba) return { kolor: "#111111" };
  const w = kolorOpaskiWlasnej(p); return w ? { kolor: w } : null;
}
/** P21: kolor własnej opaski na ramię: czarna albo barwa klubu odróżniająca się od rękawa. */
export function kolorOpaskiWlasnej(p: Pick<ProjektStroju, "wzor" | "baza" | "dodatek" | "wyglad" | "opaski">): string | undefined {
  const w = p.opaski?.wlasna; if (!w) return undefined; if (w === "czarna") return "#111111";
  const r = kolorRekawaProjektu(p); return [p.dodatek, p.baza, "#111111", "#f4f4f4"].find((k) => roznica(k, r) > 120) ?? "#111111";
}
export interface ProjektStroju {
  baza: string; dodatek: string; wzor: WzorProjektu; spodenki: string; getry: string;
  bramkarz?: boolean; /** krój kołnierza (kolnierz3d.ts): okrągły, V, polo z guzikami, okrągły z listwą i guzikiem, stójka (polo bez guzików) */ kolnierz: KrojKolnierza;
  /** pełny kołnierz z generatora kołnierzy (#1155, kod „K1.…”; `kolnierz` = krój bazowy dla układu przodu) — kolnierz3d.ts */ kolnierzKod?: string;
  numer?: string; nazwisko?: string; herb?: string | null; naszywka?: NaszywkaProjektu | null; sponsorzy?: SponsorzyStroju;
  /** 2.1.10: krój nazwiska i numeru na plecach (krojNapisu.ts; brak — blokowy) */ krojNapisu?: KrojNapisu;
  /** pełny układ naszywek meczu (zastępuje `naszywka`) */ naszywki?: NaszywkiProjektu;
  edycja?: EdycjaProjektu; opaski?: OpaskiProjektu;
  /** wygląd z danych kompletu (reprezentacje U-15→A, kluby europejskie) */ wyglad?: WygladKompletu;
}
/** Szczegóły kompletu z opisu (StrojeKadry, dane klubów): kolor numerów i nazwiska, kolor kołnierza (ściągacza), rękawy —
 *  własny kolor, mankiet i wzór (marmurek, zygzak, paski). Brak pola — gra liczy sama (kontrast, kolor dodatku). */
export interface WygladKompletu {
  kolorNumerow?: string; kolorKolnierza?: string;
  rekawy?: { kolor?: string; mankiet?: string; wzor?: "gladki" | "marmurek" | "zygzak" | "paski"; kolorWzoru?: string };
}

/** Opcje kompletu (strój 3D i koszulka portretu). */
export interface OpcjeStroju3D {
  baza: string; dodatek: string; wzor: string; spodenki?: string; getry?: string;
  bramkarz?: boolean; /** bramkarz w pozie A siatki (dawny wygląd) — domyślnie ręce wzdłuż tułowia */ rozlozoneRece?: boolean; tylkoKoszulka?: boolean; tyl?: boolean; numer?: number | string; nazwisko?: string;
  /** 2.1.10: krój napisu na plecach (engine/wygladDodatki.krojNaKoszulce) */ krojNapisu?: KrojNapisu;
  herb?: string | null; naszywka?: NaszywkaProjektu | null; sponsorzy?: SponsorzyStroju; naszywki?: NaszywkiProjektu;
  /** kolor skóry — postać z rękami i nogami (zdjęcie drużyny) */ skora?: string;
  edycja?: EdycjaProjektu; opaski?: OpaskiProjektu;
  /** szczegóły kompletu z danych (kolor numerów, kołnierza, rękawy) */ wyglad?: WygladKompletu;
  /** kamera z boku (podgląd rękawa): lewy — lewy rękaw zawodnika, prawy — prawy */ widok?: "lewy" | "prawy";
  /** krój kołnierza z danych kompletu (kluby europejskie, reprezentacje: "okragly" | "v" | "polo" | "stojka"); brak — gra dobiera sama */ kolnierz?: string;
  /** (stroj3d) docelowa szerokość obrazu w pikselach URZĄDZENIA (szerokość CSS × DPR) — render bez skalowania w górę */ piksele?: number;
  /** (studio) wymuszony bok panelu tekstury projektu / rękawów — podgląd tekstur takich jak w meczu 3D */ teksturaR?: number; rekawyR?: number;
}
/** Krój kołnierza z danych → krój rysowany (stójka ≈ polo bez wyłogów: wyższy ściągacz). */
export type KrojKolnierza = "okragly" | "V" | "polo" | "guzik" | "stojka";
export function normalizujKolnierz(k: string | undefined): KrojKolnierza | undefined {
  if (jestKodemKolnierza(k)) return krojBazowyZKodu(k); // kod generatora kołnierzy → krój bazowy (zawiera cały kołnierz)
  const x = (k ?? "").toLowerCase();
  return x === "v" ? "V" : x === "polo" ? "polo" : x === "stojka" ? "stojka" : x === "guzik" ? "guzik" : x === "okragly" ? "okragly" : undefined;
}
const rgbK = (h: string) => { const x = h.replace("#", ""); const f = x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6); const n = parseInt(f, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const ok = (h: unknown, d: string) => (typeof h === "string" && /^#[0-9a-fA-F]{3,8}$/.test(h) ? h : d);
/** Krój kołnierza stały dla kompletu (jak w StrojSvg — deterministyczny z kolorów); bramkarz — okrągły. */
export function kolnierzStroju(baza: string, dodatek: string, bramkarz?: boolean): KrojKolnierza {
  // ten sam wybór co StrojSvg (okrągły / V / polo); w 3D część „okrągłych” ma listwę z guzikiem, część „polo” — stójkę bez guzików
  const h = rgbK(baza).reduce((x, y) => x + y, 0) + rgbK(dodatek)[1] * 3, h2 = (rgbK(dodatek)[0] + rgbK(baza)[2] * 7) % 4;
  const k = bramkarz ? "okragly" : (["okragly", "V", "polo", "okragly", "V"] as const)[h % 5];
  return k === "okragly" && h2 === 0 ? "guzik" : k === "polo" && h2 === 1 ? "stojka" : k;
}
export function projektZOpcji(o: OpcjeStroju3D): ProjektStroju {
  const baza = ok(o.baza, "#1f7a43"), dodatek = ok(o.dodatek, "#ffffff");
  return {
    baza, dodatek, wzor: o.edycja?.wzor ?? ((o.wzor as WzorProjektu) || "jednolity"), spodenki: ok(o.spodenki, o.bramkarz ? baza : dodatek), getry: ok(o.getry, baza),
    bramkarz: o.bramkarz, kolnierz: o.edycja?.kolnierz && !o.bramkarz ? o.edycja.kolnierz : normalizujKolnierz(o.kolnierz) ?? kolnierzStroju(baza, dodatek, o.bramkarz),
    ...(jestKodemKolnierza(o.kolnierz) && !(o.edycja?.kolnierz && !o.bramkarz) ? { kolnierzKod: o.kolnierz } : {}), numer: o.numer != null && o.numer !== "" ? String(o.numer) : undefined,
    nazwisko: o.nazwisko, herb: o.herb ?? null, naszywka: o.naszywka ?? null, sponsorzy: o.sponsorzy, naszywki: o.naszywki, edycja: o.edycja, opaski: o.opaski, wyglad: o.wyglad,
    ...(o.krojNapisu ? { krojNapisu: o.krojNapisu } : {}),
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

/** Ostry obraz do narysowania na płótnie w szerokości `wPx` pikseli: SVG (logo sponsora, naszywki, odznaki, herby wektorowe)
 *  dostaje w korzeniu width/height równe DOCELOWEMU rozmiarowi — przeglądarka rasteryzuje wektor raz, w pełnej rozdzielczości
 *  (WebKit na iOS rysował SVG bez wymiarów w rozmiarze naturalnym i skalował bitmapę w górę — rozmyte logotypy). Rozmiar
 *  zaokrąglany w górę do 64 px (mała pamięć podręczna); obrazy rastrowe (PNG herbów) — bez zmian, skalowane tylko w dół. */
export async function obrazOstry(uri: string, wPx: number): Promise<HTMLImageElement | null> {
  const im = await obraz(uri);
  if (!im || !uri.startsWith("data:image/svg+xml")) return im;
  const W = Math.min(4096, Math.ceil(Math.max(1, wPx) / 64) * 64);
  if (W <= im.naturalWidth) return im;
  const przec = uri.indexOf(","); if (przec < 0) return im;
  let svg: string;
  try { svg = uri.slice(0, przec).includes(";base64") ? atob(uri.slice(przec + 1)) : decodeURIComponent(uri.slice(przec + 1)); } catch { return im; }
  const tag = /<svg\b[^>]*>/i.exec(svg); if (!tag) return im;
  const attr = (n: string) => new RegExp(`\\s${n}\\s*=\\s*["']([^"']*)["']`, "i").exec(tag[0])?.[1];
  let vb = attr("viewBox"); const w0 = parseFloat(attr("width") ?? ""), h0 = parseFloat(attr("height") ?? "");
  if (!vb && w0 > 0 && h0 > 0) vb = `0 0 ${w0} ${h0}`;
  const v = (vb ?? "").split(/[\s,]+/).map(Number); const a = v.length === 4 && v[2] > 0 && v[3] > 0 ? v[2] / v[3] : im.naturalWidth / Math.max(1, im.naturalHeight);
  const nowy = tag[0].replace(/\s(width|height)\s*=\s*["'][^"']*["']/gi, "").replace(/^<svg/i, `<svg width="${W}" height="${Math.max(1, Math.round(W / a))}"${vb && !attr("viewBox") ? ` viewBox="${vb}"` : ""}`);
  const ostry = await obraz("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace(tag[0], nowy)));
  return ostry ?? im;
}

/** Urządzenie mobilne (iOS/iPadOS albo ≤4 GB pamięci) — ciaśniejszy budżet pamięci tekstur WebGL. */
export function urzadzenieMobilne(): boolean {
  const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { deviceMemory?: number }) : null;
  if (!nav) return false;
  const ios = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === "MacIntel" && (nav.maxTouchPoints ?? 0) > 1);
  return ios || (nav.deviceMemory ?? 8) <= 4;
}
/** Bok panelu tekstury stroju. Zamówienia poniżej progu ostrości (mecz 3D i ceremonia malowały 2×256 px — herb miał ~29 px,
 *  numer ~70 px: rozmyte w każdym zbliżeniu) podnoszone do atlasu 2048 (komputer) / 1536 px (telefon; 6 tekstur drużyn
 *  w meczu ≈ 75 MB z mipmapami). Rękawy: 2×768 / 2×512. `staly` — wywołujący trzyma wiele kopii (zdjęcie drużyny, portrety). */
export function bokPaneluStroju(R: number, rodzaj: "projekt" | "rekawy", staly = false): number {
  if (staly) return R;
  const mob = urzadzenieMobilne();
  if (rodzaj === "projekt") return R < 512 ? (mob ? 768 : 1024) : R;
  return R < 512 ? (mob ? 512 : 768) : R;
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
    case "prazki": for (let i = -6; i <= 6; i++) prost(i * 0.04 - 0.004, 0.9, i * 0.04 + 0.004, 1.7); break; // cienkie prążki
    case "pasPiers": if (!P.tyl) { const s = ukladPiersi(p).sponsor, y = s?.cy ?? PAS_PIERSI.y, h = Math.max(PAS_PIERSI.pol, (s?.h ?? 0) / 2 + 0.012); prost(-0.5, y - h, 0.5, y + h); } break; // 2.4.0: pas przez pierś (sponsor leży na nim); tył gładki pod numer — MODEL
    case "pasSzeroki": if (!P.tyl) prost(-0.085, 0.9, 0.085, 1.7); break; // 2.4.0: pas na ok. 42% szerokości przodu (zdjęcia strojów PSG, Ajax, CFR Cluj, Go Ahead Eagles 2026/27)
    case "pasSrodek": if (!P.tyl) prost(-0.042, 0.9, 0.042, 1.7); break; // 2.4.0: jeden pionowy pas środkiem przodu, między herbem a znakiem producenta; tył gładki pod numer — MODEL
    case "gradient": { // przejście od barwy głównej (barki) do drugiej (dół koszulki)
      const gr = g.createLinearGradient(0, py(P, 1.3), 0, py(P, 0.95)); gr.addColorStop(0, p.baza); gr.addColorStop(1, d);
      g.fillStyle = gr; g.fillRect(P.ox, P.oy, P.R, P.R); g.fillStyle = d; break;
    }
    case "tonalny": g.fillStyle = "rgba(0,0,0,0.09)"; for (let i = -2; i <= 2; i++) if (i % 2 === 0) prost(i * 0.09 - 0.035, 0.9, i * 0.09 + 0.035, 1.7); g.fillStyle = d; break; // pasy ton w ton
    case "jednolity": break; // 2.2.0: bez bocznych pasków x 0,19–0,215 m — na luźnej koszulce wychodziły jako biały / czarny klin od pachy do pasa
    default: break;
  }
  // rękawy w drugim kolorze; mankiety
  if (p.wzor === "rekaw") { prost(-0.6, 0.9, -0.212, 1.7); prost(0.212, 0.9, 0.6, 1.7); }
  if (p.wzor === "polowki") { g.fillStyle = d; prost(-0.6, 0.9, -0.212, 1.7); }
  g.restore();
}

/** Jednolite pole w barwie koszulki pod znakiem na wzorze (pasy, szachownica…): prostokąt o zaokrąglonych rogach, zapas `z` pikseli. */
function poleZnaku(g: Ctx, x: number, y: number, w: number, h: number, z: number, kol: string) {
  const x0 = x - z * 1.3, y0 = y - z, x1 = x + w + z * 1.3, y1 = y + h + z, r = Math.min(z, (y1 - y0) / 2); g.save(); g.fillStyle = kol; g.beginPath(); g.moveTo(x0 + r, y0); g.lineTo(x1 - r, y0); g.quadraticCurveTo(x1, y0, x1, y0 + r); g.lineTo(x1, y1 - r); g.quadraticCurveTo(x1, y1, x1 - r, y1); g.lineTo(x0 + r, y1); g.quadraticCurveTo(x0, y1, x0, y1 - r); g.lineTo(x0, y0 + r); g.quadraticCurveTo(x0, y0, x0 + r, y0); g.closePath(); g.fill(); g.restore();
}

/** Logo sponsora jako nadruk jednokolorowy, wpasowany w prostokąt (środek cx, cy; szerokość/wysokość w metrach). */
async function nadruk(P: Panel, nazwa: string | undefined, tlo: string, cx: number, cy: number, w: number, h: number, uklad: "poziomy" | "napis" = "poziomy", obwodka = false) {
  if (!nazwa) return;
  const kol = obwodka ? (jasnosc(tlo) > 0.58 ? "#151515" : "#ffffff") : kolorNadruku(tlo, nazwa);
  const W = m2p(P, w), H = m2p(P, h);
  const litery = (dwaWiersze: boolean) => { const l = logoSponsora(nazwa, { uklad, mono: kol, dwaWiersze }); return Math.min(W / l.w, H / l.h); }, dwaWiersze = uklad === "napis" && /\S\s+\S/.test(nazwa) && litery(true) > litery(false) * 1.15;
  const im = await obrazOstry(uriLogo(nazwa, { uklad, mono: kol, dwaWiersze }), W); if (!im) return;
  const a = im.naturalWidth / Math.max(1, im.naturalHeight);
  let dw = W, dh = W / a; if (dh > H) { dh = H; dw = H * a; }
  const x = px(P, cx) - dw / 2, y = py(P, cy) - dh / 2;
  // 2.2.0: koszulka w pasy, obręcze, szachownicę — jednolite pole w barwie koszulki pod znakiem (jak pod numerem); sam kontur zostawiał litery nieczytelne na granicach pasów. MODEL: zapas pola
  if (obwodka) poleZnaku(P.g, x, y, dw, dh, Math.max(2, dh * 0.22), tlo);
  P.g.drawImage(im, x, y, dw, dh);
}

function napis(P: Panel, t: string, cx: number, cy: number, wys: number, maxW: number, kol: string, obw: string | null, grubObw = 0.12, kroj?: KrojNapisu) {
  const { g } = P; const H = m2p(P, wys);
  if (kroj && kroj !== "blokowy") { tekstKrojem(g, t, px(P, cx), py(P, cy) + H * 0.04, H, kroj, kol, { obw, grubObw, maxW: m2p(P, maxW) }); return; } // 2.1.10: krój napisu (krojNapisu.ts)
  g.save(); g.font = `900 ${H}px 'Arial Black', 'Helvetica Neue', Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  const w = g.measureText(t).width, max = m2p(P, maxW); const sk = w > max ? max / w : 1;
  g.translate(px(P, cx), py(P, cy)); g.scale(sk, 1);
  if (obw) { g.lineJoin = "round"; g.lineWidth = H * grubObw; g.strokeStyle = obw; g.strokeText(t, 0, H * 0.04); }
  g.fillStyle = kol; g.fillText(t, 0, H * 0.04); g.restore();
}

/** Druga barwa, która leży pod znakami na piersi i plecach (pasy, szachownica, połówki…); null — tło jednolite. */
export const drugaBarwa = (p: Pick<ProjektStroju, "wzor" | "baza" | "dodatek">): string | null => (["jednolity", "rekaw", "tonalny", "gradient", "pasPiers"].includes(p.wzor) ? null : p.dodatek);
/** 2.3.0: jednobarwny znak na piersi czytelny na OBU barwach wzoru: gdy zlewa się z drugą, dostaje jednolite pole w barwie koszulki, jak
 *  sponsor i numer (biały znak na granatowo-białych pasach znikał na białym). */
export function znakNaWzorze(p: Pick<ProjektStroju, "wzor" | "baza" | "dodatek">): { kolor: string; pole: string | null } {
  const kolor = kolorNadruku(p.baza), d = drugaBarwa(p); return { kolor, pole: d && kontrastWcag(kolor, d) < 2.5 ? p.baza : null };
}
/** Kontur znaku naszywki bez tła: jak na jednolitym tle, a na wzorze także wtedy, gdy znak ginie na drugiej barwie. */
export const obwodkaNaWzorze = (kol: string | undefined, podloze: string, d: string | null): string | null => obwodkaHaftu(kol, podloze) ?? (d && obwodkaHaftu(kol, d) ? podloze : null);

/** Naszywka (obraz w zaokrąglonej ramce z tłem i obwódką) wyśrodkowana w (cx, cy), wysokość hM metrów. */
async function naszywkaNa(P: Panel, n: NaszywkaProjektu, cx: number, cy: number, hM: number, podloze?: string, /** druga barwa wzoru pod naszywką */ druga: string | null = null) {
  const { g } = P;
  if (!n.tlo && podloze) { // naszywka bez tła (naszywkiWektorowe): znak w kolorze dobranym do tkaniny, w razie potrzeby obwódka haftu
    const w = n.warianty?.length ? wariantNaPodloze(n.warianty, podloze) : null; const H = m2p(P, hM), W = H * n.prop;
    const im = await obrazOstry(w?.uri ?? n.uri, W); if (!im) return;
    rysujZnakBezTla(g, im, px(P, cx) - W / 2, py(P, cy) - H / 2, W, H, n.pole ? null : obwodkaNaWzorze(w?.kolor ?? n.kolor, podloze, druga), n.pole); return;
  }
  const H = m2p(P, hM), W = H * n.prop, r = m2p(P, hM * n.promien / 8);
  const im = await obrazOstry(n.uri, W);
  g.save(); g.translate(px(P, cx), py(P, cy));
  const zaokr = () => { g.beginPath(); g.moveTo(-W / 2 + r, -H / 2); g.arcTo(W / 2, -H / 2, W / 2, H / 2, r); g.arcTo(W / 2, H / 2, -W / 2, H / 2, r); g.arcTo(-W / 2, H / 2, -W / 2, -H / 2, r); g.arcTo(-W / 2, -H / 2, W / 2, -H / 2, r); g.closePath(); };
  if (n.tlo) { zaokr(); g.fillStyle = n.tlo; g.fill(); }
  if (im) { g.save(); zaokr(); g.clip(); const k = n.tlo ? 0.78 : 1; g.drawImage(im, -W * k / 2, -H * k / 2, W * k, H * k); g.restore(); }
  zaokr(); g.lineWidth = Math.max(1, H * 0.05); g.strokeStyle = n.obwodka; g.stroke(); g.restore();
}

// ——— rękaw: oś ramienia w pozie spoczynkowej siatki (kości upperarm → lowerarm → hand), lewy rękaw zawodnika = +x ———
const BARK = [0.21, 1.516] as const, LOKIEC = [0.395, 1.304] as const, DLON = [0.54, 1.165] as const;
/** Pas w poprzek rękawa (obręcz: ten sam pas na panelu przodu i tyłu) — `t0..t1` metry wzdłuż osi od barku (krótki rękaw ≈ do 0,14);
 *  `przedramie` — liczone od łokcia (długi rękaw bramkarza). */
function pasRekawa(P: Panel, strona: 1 | -1, t0: number, t1: number, kolor: string, przedramie = false) {
  const [a, b] = przedramie ? [LOKIEC, DLON] : [BARK, LOKIEC];
  const dx = (b[0] - a[0]) * strona, dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux, pol = 0.085;
  const ax = a[0] * strona, ay = a[1];
  const pkt = [[t0, -pol], [t1, -pol], [t1, pol], [t0, pol]].map(([t, n]) => [ax + ux * t + nx * n, ay + uy * t + ny * n]);
  const { g } = P; g.save(); g.beginPath(); g.moveTo(px(P, pkt[0][0]), py(P, pkt[0][1])); for (const q of pkt.slice(1)) g.lineTo(px(P, q[0]), py(P, q[1])); g.closePath(); g.fillStyle = kolor; g.fill(); g.restore();
  return { cx: ax + ux * (t0 + t1) / 2, cy: ay + uy * (t0 + t1) / 2, kat: Math.atan2(uy, ux) };
}
/** Opaska (kapitańska / żałobna) na rękawie: pas z obwódką i literą „C” na przodzie. */
function opaskaNa(P: Panel, strona: 1 | -1, kolor: string, napisO: string, obw?: string, kolor2?: string, napisK?: { kolor?: string; obwodka?: string }) {
  const t0 = 0.1, t1 = 0.126;
  if (obw) pasRekawa(P, strona, t0 - 0.004, t1 + 0.004, obw);
  const c = pasRekawa(P, strona, t0, t1, kolor);
  if (kolor2) pasRekawa(P, strona, t0 + (t1 - t0) * PAS_SRODKOWY[0], t0 + (t1 - t0) * PAS_SRODKOWY[1], kolor2); // G41: tło w obu barwach drużyny
  if (napisO && !P.tyl) { const { g } = P; g.save(); g.translate(px(P, c.cx), py(P, c.cy)); g.rotate(-(c.kat + Math.PI / 2)); g.font = `900 ${m2p(P, 0.02)}px Arial Black, Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; if (napisK?.obwodka) { g.strokeStyle = napisK.obwodka; g.lineJoin = "round"; g.lineWidth = m2p(P, 0.002); g.strokeText(napisO, 0, 0); }
    g.fillStyle = napisK?.kolor ?? (jasnosc(kolor) > 0.55 ? "#151515" : "#ffffff"); g.fillText(napisO, 0, 0); g.restore(); }
}
/** Herb jubileuszowy: złoty wieniec (liście laurowe) wokół herbu i lata pod nim (UEFA 14.04: łącznie ≤100 cm²). */
function wieniec(P: Panel, cx: number, cy: number, kolor: string, od: number, doR: number) {
  const { g } = P; const R = m2p(P, 0.056);
  g.save(); g.translate(px(P, cx), py(P, cy)); g.strokeStyle = kolor; g.fillStyle = kolor; g.lineWidth = Math.max(1, R * 0.06);
  for (const st of [-1, 1]) { g.beginPath(); g.arc(0, 0, R, Math.PI / 2 + st * 0.35, Math.PI / 2 + st * 2.6, st < 0); g.stroke();
    for (let i = 0; i < 7; i++) { const a = Math.PI / 2 + st * (0.55 + i * 0.3); g.save(); g.translate(Math.cos(a) * R, Math.sin(a) * R); g.rotate(a + st * 0.9); g.beginPath(); g.ellipse(0, 0, R * 0.16, R * 0.06, 0, 0, Math.PI * 2); g.fill(); g.restore(); } }
  g.font = `900 ${R * 0.3}px Arial Black, Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(`${od}`, -R * 0.62, R * 0.98); g.fillText(`${doR}`, R * 0.62, R * 0.98); // lata nad sponsorem głównym (ukladPiersi: herb+wieniec)
  g.restore();
}

/** Maluje cały projekt stroju. `R` — bok jednego panelu w pikselach (płótno 2R × 2R). */
export async function malujProjekt(p: ProjektStroju, R = 1024, plotno?: HTMLCanvasElement, o: { rekawy?: "osobno" | "rzut"; /** bez podnoszenia rozdzielczości (bokPaneluStroju) */ staly?: boolean } = {}): Promise<HTMLCanvasElement> {
  R = bokPaneluStroju(R, "projekt", o.staly);
  const rzutRekawow = o.rekawy !== "osobno"; // „osobno” — rękawy maluje malujRekawy (osobna tekstura, wlaczRekawy w shaderze)
  const c = plotno ?? document.createElement("canvas"); c.width = c.height = 2 * R;
  const g = c.getContext("2d")!; g.clearRect(0, 0, 2 * R, 2 * R);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; // herb i logotypy skalowane w dół — ostre, bez schodków
  const K = RZUT.koszulka, S = RZUT.spodenki;
  const przod: Panel = { g, R, ox: 0, oy: 0, x0: K.x0, y1: K.y1, s: K.s, tyl: false };
  const tyl: Panel = { g, R, ox: R, oy: 0, x0: K.x0, y1: K.y1, s: K.s, tyl: true };
  wzorKoszulki(przod, p); wzorKoszulki(tyl, p);
  const ed = p.edycja ?? {};
  // krój i kolor kołnierza dla shadera modelu (pilkarzModel.materialStroju czyta dataset płótna — kolnierz3d.ts)
  const ds = (c as HTMLCanvasElement).dataset; if (ds) { ds.kolnierz = p.kolnierz; ds.kolnierzKod = p.kolnierzKod ?? ""; ds.kolorKolnierza = ed.kolorKolnierza ?? p.wyglad?.kolorKolnierza ?? ""; ds.numer = p.numer ?? ""; } // 2.1.20 (sesja 5): numer nadrukowany w projekcie — model chowa płaski numer na plecach (bez „ducha”)
  // mankiety edycji (obszycie: 1–2 paski przy brzegu rękawa; bramkarz — przy nadgarstku)
  if (rzutRekawow && ed.mankiety?.length) for (const P of [przod, tyl]) for (const st of [1, -1] as const) ed.mankiety.slice(0, 2).forEach((k, i) => p.bramkarz ? pasRekawa(P, st, 0.1 + i * 0.012, 0.112 + i * 0.012, k, true) : pasRekawa(P, st, 0.112 + i * 0.012, 0.124 + i * 0.012, k));
  // opaski: kapitańska na lewym rękawie (+x), żałobna na lewym (u kapitana — na prawym)
  const opR = p.opaski?.kapitan ? planRekawow(wejscieRekawow(p)).lewy.find((e) => e.typ === "opaska") : undefined; // kolor zawsze kontrastowy do rękawa
  if (rzutRekawow) for (const P of [przod, tyl]) {
    if (p.opaski?.kapitan) opaskaNa(P, 1, opR?.kolor ?? p.opaski.kapitan.kolor, p.opaski.kapitan.napis, opR?.kolor2 && !opR.krawedz ? undefined : opR?.obwodka ?? p.opaski.kapitan.obwodka, opR?.kolor2, opR?.kolor2 ? { kolor: opR.kolorNapisu, obwodka: opR.obwodkaNapisu } : undefined);
    if (p.opaski?.zaloba) opaskaNa(P, p.opaski.kapitan ? -1 : 1, "#111111", "");
    else if (p.opaski?.wlasna) opaskaNa(P, p.opaski.kapitan ? -1 : 1, kolorOpaskiWlasnej(p)!, ""); // P21
  }
  const sp = p.sponsorzy ?? {};
  const kolW = p.wyglad?.kolorNumerow, kolN = ed.kolorNapisow && roznica(ed.kolorNapisow, p.baza) > 200 ? ed.kolorNapisow : kolW && kontrastWcag(kolW, p.baza) >= 2.5 ? kolW : kolorNapisow(p); // numer kontrastowy (Podręcznik art. 6 ust. 12)
  const wzorzysty = wzorZPolem(p.wzor) || p.wzor === "pasSrodek" || p.wzor === "pasSzeroki", tloSponsora = p.wzor === "pasPiers" ? p.dodatek : p.baza;
  const obwNapisu = wzorzysty ? (jasnosc(kolN) > 0.5 ? "#151515" : "#ffffff") : roznica(p.dodatek, p.baza) > 200 && roznica(p.dodatek, kolN) > 200 ? p.dodatek : null;
  // ——— przód: herb (lewa pierś zawodnika = +x), producent (prawa pierś), sponsor główny, naszywka ligi (prawy rękaw = −x), sponsor rękawa (lewy) ———
  const uk = ukladPiersi(p); // jedno źródło położeń przodu (ukladPiersi.ts): kołnierz → śliniak → herb i producent → sponsor; malowanie i tester kolizji
  if (p.herb) { const im = await obrazOstry(p.herb, m2p(przod, 0.085)); if (im) { const s = m2p(przod, 0.085), a = im.naturalWidth / Math.max(1, im.naturalHeight); const w = a > 1 ? s : s * a, h = a > 1 ? s / a : s; g.drawImage(im, px(przod, uk.herb.cx) - w / 2, py(przod, uk.herb.cy) - h / 2, w, h); } }
  if (ed.herbJubileuszowy) wieniec(przod, uk.herb.cx, uk.herb.cy, ed.herbJubileuszowy.kolor, ed.herbJubileuszowy.od, ed.herbJubileuszowy.do);
  if (sp.producent) { // znak marki sprzętu jak na koszulce meczowej (pilkarzModel: sprzet — bez rodzin kojarzonych z prawdziwymi producentami)
    const { kolor: kol, pole } = znakNaWzorze(p);
    const im = await obrazOstry(uriLogo(sp.producent, { uklad: "znak", mono: kol, sprzet: true }), m2p(przod, 0.045));
    if (im) { const s = m2p(przod, 0.045); const x = px(przod, uk.producent.cx) - s / 2, y = py(przod, uk.producent.cy) - s / 2; if (pole) poleZnaku(g, x, y, s, s, s * 0.12, pole); g.drawImage(im, x, y, s, s); }
  }
  if (uk.sponsor) await nadruk(przod, ed.piersCharytatywna ?? sp.piers, tloSponsora, uk.sponsor.cx, uk.sponsor.cy, uk.sponsor.w, uk.sponsor.h, "poziomy", wzorzysty);
  const nzw = p.naszywki ?? { prawy: p.naszywka ? [p.naszywka] : [], lewy: [], nadHerbem: [] };
  // prawy rękaw (−x): naszywka rozgrywek, pod nią druga (sponsor rozgrywek 1. Ligi / kampania UEFA) — mniejsza
  if (rzutRekawow) for (const [i, n] of nzw.prawy.slice(0, 2).entries()) await naszywkaNa(przod, n, -0.275, i ? 1.41 : nzw.prawy.length > 1 ? 1.482 : 1.47, i ? 0.048 : nzw.prawy.length > 1 ? 0.062 : 0.072, kolorRekawaProjektu(p));
  // lewy rękaw (+x): naszywka (np. kampania reprezentacji; STS Puchar Polski jest na prawym rękawie i na śliniaku) — sponsor rękawa niżej
  if (rzutRekawow) for (const n of nzw.lewy.slice(0, 1)) await naszywkaNa(przod, n, 0.275, 1.482, 0.062, kolorRekawaProjektu(p));
  // śliniak: przód pod kołnierzykiem, centralnie (sponsor tytularny Betclic 1./2./3. Ligi; logo STS w Pucharze i Superpucharze Polski)
  // śliniak i znaki nad herbem — ukladPiersi (Podręcznik PZPN art. 6 ust. 22: pod kołnierzykiem, centralnie; bez kolizji z herbem i producentem)
  if (uk.numer && p.numer) napis(przod, p.numer, uk.numer.cx, uk.numer.cy, uk.numer.h, uk.numer.w, kolN, obwNapisu, 0.13, p.krojNapisu); // numer z przodu (reprezentacje)
  if (nzw.sliniak && uk.sliniak) await naszywkaNa(przod, nzw.sliniak, uk.sliniak.cx, uk.sliniak.cy, uk.sliniak.h, p.baza, drugaBarwa(p));
  for (const [i, n] of nzw.nadHerbem.slice(0, 2).entries()) { const r = uk.nadHerbem[i]; await naszywkaNa(przod, { ...n, prop: r.w / r.h }, r.cx, r.cy, r.h, p.baza, drugaBarwa(p)); }
  const kolRekawa = p.wzor === "rekaw" || p.wzor === "polowki" ? p.dodatek : p.baza;
  if (rzutRekawow) await nadruk(przod, sp.rekaw, kolRekawa, 0.275, nzw.lewy.length ? 1.415 : 1.475, 0.09, nzw.lewy.length ? 0.04 : 0.05, "napis");
  // ——— tył: kark, sponsor nad nazwiskiem, nazwisko, numer, sponsor pod numerem ———
  if (ed.napisKark || ed.flagaKark) { // edycja: hasło / lata / flaga na karku zamiast sponsora karku
    const fx = ed.napisKark ? -0.075 : 0;
    if (ed.flagaKark) { g.fillStyle = "#ffffff"; g.fillRect(px(tyl, fx + 0.016), py(tyl, 1.6), m2p(tyl, 0.032), m2p(tyl, 0.01)); g.fillStyle = "#d4213d"; g.fillRect(px(tyl, fx + 0.016), py(tyl, 1.59), m2p(tyl, 0.032), m2p(tyl, 0.01)); }
    if (ed.napisKark) napis(tyl, ed.napisKark, ed.flagaKark ? 0.02 : 0, 1.59, 0.017, ed.flagaKark ? 0.12 : 0.15, ed.kolorKolnierza && roznica(ed.kolorKolnierza, p.baza) > 160 ? ed.kolorKolnierza : kolN, obwNapisu);
  } else await nadruk(tyl, sp.kark, p.baza, 0, 1.592, 0.08, 0.022, "napis", wzorzysty);
  if (p.numer || p.nazwisko?.trim()) rysujPlecy(g, { nr: p.numer, nazwisko: p.nazwisko, kolor: kolN, kroj: p.krojNapisu, pole: wzorZPolem(p.wzor) ? p.baza : null }, (x) => px(tyl, x), (y) => py(tyl, y), m2p(tyl, 1)); // 2.2.0: przepisowa wysokość i jednolite pole na wzorach; w meczu numer i nazwisko maluje tkanina każdej osoby (nadrukKoszulki — te same wymiary)
  await nadruk(tyl, sp.plecyGora, p.baza, 0, 1.568, 0.17, 0.026, "napis", wzorzysty);
  if (nzw.plecy) await naszywkaNa(tyl, nzw.plecy, 0, 1.568, 0.026, p.baza, drugaBarwa(p)); // 1. Liga: sponsor rozgrywek nad nazwiskiem
  await nadruk(tyl, sp.plecyDol, p.baza, 0, 1.142, 0.2, 0.05, "napis", wzorzysty);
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
  // numer na przedniej części PRAWEJ nogawki 10–12 cm (Podręcznik art. 6 ust. 11; UEFA 10.05: 10–15 cm), bez logotypów (art. 6 ust. 27)
  if (p.numer) napis(sPrz, p.numer, -0.1, 0.86, 0.105, 0.1, ed.kolorNapisow && roznica(ed.kolorNapisow, p.spodenki) > 200 ? ed.kolorNapisow : kolS, null);
  // herb na LEWEJ nogawce (art. 6 ust. 19), sponsor spodenek pod nim
  if (p.herb) { const im = await obrazOstry(p.herb, m2p(sPrz, 0.045)); if (im) { const s2 = m2p(sPrz, 0.045), a = im.naturalWidth / Math.max(1, im.naturalHeight); const w = a > 1 ? s2 : s2 * a, h = a > 1 ? s2 / a : s2; g.drawImage(im, px(sPrz, 0.1) - w / 2, py(sPrz, 0.93) - h / 2, w, h); } }
  await nadruk(sPrz, sp.spodenki, p.spodenki, 0.1, p.herb ? 0.86 : 0.85, 0.09, 0.03, "napis");
  return c;
}

// ————————————————————————————— RĘKAWY: osobna tekstura (rozwinięcie walca wokół osi ramienia) —————————————————————————————
// Płótno 2R × R: lewa połowa — LEWY rękaw zawodnika (+x), prawa — PRAWY (−x). Oś pozioma — kąt wokół ramienia (środek panelu =
// zewnętrzna strona; na lewym rękawie kąt rośnie w lewo, żeby napisy czytały się z zewnątrz), oś pionowa — odległość od barku
// (0 … REKAW.TL m). Co i gdzie — WYŁĄCZNIE z planu engine/generatorNaszywek/rekawy.ts (planRekawow), ten sam w testerze.
/** Kolor rękawa koszulki (wzór „rękaw” i połówki — kolor dodatkowy). */
export function kolorRekawaProjektu(p: Pick<ProjektStroju, "wzor" | "baza" | "dodatek" | "wyglad">): string { return kolorRekawa({ koszulka: p.baza, dodatek: p.dodatek, wzor: p.wzor, spodenki: p.baza, getry: p.baza, rekaw: p.wyglad?.rekawy?.kolor }); } // jedno źródło: generatorUbioru.kolorRekawa
/** Wejście planu rękawów z projektu stroju. */
export function wejscieRekawow(p: ProjektStroju): WejscieRekawow {
  const nzw = p.naszywki ?? { prawy: p.naszywka ? [p.naszywka] : [], lewy: [], nadHerbem: [] };
  const n = (x: NaszywkaProjektu) => ({ klucz: x.uri, prop: x.prop, tlo: x.tlo, obwodka: x.obwodka });
  return { bramkarz: p.bramkarz, kolorRekawa: kolorRekawaProjektu(p), prawy: nzw.prawy.slice(0, 2).map(n), lewy: nzw.lewy.slice(0, 1).map(n), sponsorRekawa: p.sponsorzy?.rekaw,
    kapitan: p.opaski?.kapitan, zaloba: !!p.opaski?.zaloba, opaskaWlasna: kolorOpaskiWlasnej(p), mankiety: p.edycja?.mankiety };
}
/** Plan rękawów projektu (do testów i podpowiedzi). */
export function planRekawowProjektu(p: ProjektStroju): PlanRekawow { return planRekawow(wejscieRekawow(p)); }

export async function malujRekawy(p: ProjektStroju, R = 512, plotno?: HTMLCanvasElement, o: { staly?: boolean; /** 2.1.15: opaska kapitana jako bryła 3D (wyglad3d2110.opaskaKapitana3D) — bez nadruku */ opaska3d?: boolean; /** 2.1.18: opaska żałobna / własna też jako bryła 3D (opaskaKapitana3D, argument `druga`) — bez nadruku */ opaskiDrugie3d?: boolean } = {}): Promise<HTMLCanvasElement> {
  R = bokPaneluStroju(R, "rekawy", o.staly);
  const c = plotno ?? document.createElement("canvas"); c.width = 2 * R; c.height = R;
  const g = c.getContext("2d")!; g.clearRect(0, 0, 2 * R, R); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  const plan = planRekawowProjektu(p);
  const nasz = new Map<string, NaszywkaProjektu>();
  const nzw = p.naszywki ?? { prawy: p.naszywka ? [p.naszywka] : [], lewy: [], nadHerbem: [] };
  for (const x of [...nzw.prawy, ...nzw.lewy]) nasz.set(x.uri, x);
  const kx = R / (2 * Math.PI * REKAW.PROMIEN), ky = R / REKAW.TL; // px na metr: wokół i wzdłuż
  for (const [strona, L] of [[1, plan.lewy], [-1, plan.prawy]] as const) {
    const ox = strona > 0 ? 0 : R, f = strona > 0 ? -1 : 1;
    const X = (th: number) => ox + (0.5 + f * th / (2 * Math.PI)) * R, Y = (t: number) => t * ky;
    g.save(); g.beginPath(); g.rect(ox, 0, R, R); g.clip();
    tloRekawa(g, p, ox, R, ky, strona);
    for (const e of L) if (!(o.opaska3d && e.typ === "opaska") && !(o.opaskiDrugie3d && e.typ === "zaloba")) await malujElement(g, e, { X, Y, kx, ky, ox, R, f, nasz, kolorRekawa: kolorRekawaProjektu(p), znakiOpaski: p.opaski?.kapitan?.znaki });
    g.restore();
  }
  return c;
}
/** Tło rękawa z danych kompletu: własny kolor, wzór (marmurek / zygzak / paski) i mankiet — przed naszywkami. */
function tloRekawa(g: CanvasRenderingContext2D, p: ProjektStroju, ox: number, R: number, ky: number, strona: 1 | -1) {
  const r = p.wyglad?.rekawy ?? {};
  // mankiet domyślny (zawodnik): wąski ściągacz w drugim kolorze klubu, gdy odcina się od rękawa — jak w kompletach meczowych
  const mankiet = r.mankiet ?? (!p.bramkarz && roznica(p.dodatek, kolorRekawaProjektu(p)) > 90 ? p.dodatek : undefined);
  const brzeg = (p.bramkarz ? REKAW.BRZEG_DLUGI : REKAW.BRZEG_KROTKI) * ky, start = 0.012 * ky;
  if (r.kolor) { g.fillStyle = r.kolor; g.fillRect(ox, start, R, brzeg - start); }
  const kw = r.kolorWzoru ?? p.dodatek;
  g.save(); g.beginPath(); g.rect(ox, start, R, brzeg - start); g.clip(); g.strokeStyle = kw; g.fillStyle = kw;
  let z = 2166136261 ^ (strona > 0 ? 7 : 13); const los = () => { z = Math.imul(z ^ (z >>> 15), 2246822507) >>> 0; z ^= z >>> 13; return (z >>> 0) / 4294967296; };
  if (r.wzor === "marmurek") { g.globalAlpha = 0.55; for (let i = 0; i < 26; i++) { g.lineWidth = 1 + los() * R * 0.006; g.beginPath(); let x = ox + los() * R, y = start + los() * (brzeg - start); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (los() - 0.5) * R * 0.16; y += (los() - 0.3) * (brzeg - start) * 0.22; g.lineTo(x, y); } g.stroke(); } }
  else if (r.wzor === "zygzak") { g.lineWidth = R * 0.018; for (let j = 0; j < 5; j++) { const y0 = start + (j + 0.5) * (brzeg - start) / 5; g.beginPath(); for (let i = 0; i <= 16; i++) g.lineTo(ox + i * R / 16, y0 + (i % 2 ? 1 : -1) * (brzeg - start) * 0.05); g.stroke(); } }
  else if (r.wzor === "paski") { for (let j = 0; j < 4; j++) g.fillRect(ox, start + (j * 2 + 1) * (brzeg - start) / 8, R, (brzeg - start) / 16); }
  g.restore();
  if (mankiet) { g.fillStyle = mankiet; g.fillRect(ox, brzeg - 0.012 * ky, R, 0.012 * ky); }
}
async function malujElement(g: CanvasRenderingContext2D, e: ElementRekawa, k: { X: (th: number) => number; Y: (t: number) => number; kx: number; ky: number; ox: number; R: number; f: number; nasz: Map<string, NaszywkaProjektu>; kolorRekawa: string; /** G41: herb i znak rozgrywek opaski */ znakiOpaski?: ZnakiOpaski }) {
  const y0 = k.Y(e.t0), y1 = k.Y(e.t1), cy = (y0 + y1) / 2, hPx = y1 - y0;
  const xa = k.X(e.th0), xb = k.X(e.th1), x0 = Math.min(xa, xb), wPx = Math.abs(xb - xa), cx = x0 + wPx / 2;
  const tekst = (t: string, x: number, y: number, wysM: number, kol: string, maxSzerPx?: number) => {
    g.save(); g.translate(x, y); g.scale(k.kx / k.ky, 1); // tekst w jednostkach „wzdłuż”, rozciągnięty do fizycznych proporcji wokół rękawa
    const H = wysM * k.ky; g.font = `900 ${H}px 'Arial Black', 'Helvetica Neue', Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    if (maxSzerPx) { const w = g.measureText(t).width * (k.kx / k.ky); if (w > maxSzerPx) g.scale(maxSzerPx / w, 1); }
    g.fillStyle = kol; g.fillText(t, 0, H * 0.05); g.restore();
  };
  switch (e.typ) {
    case "mankiet": case "zaloba": g.fillStyle = e.kolor!; g.fillRect(k.ox, y0, k.R, hPx); break;
    case "opaska": {
      if (e.kolor2 || k.znakiOpaski) { // G41 (wzór gracza): płaski nadruk jak bryła 3D — tło w obu barwach, herb w tle, „C” + znak rozgrywek
        g.fillStyle = e.kolor!; g.fillRect(k.ox, y0, k.R, hPx);
        if (e.kolor2) { g.fillStyle = e.kolor2; g.fillRect(k.ox, y0 + hPx * PAS_SRODKOWY[0], k.R, hPx * (PAS_SRODKOWY[1] - PAS_SRODKOWY[0])); }
        if (e.krawedz && e.obwodka) { const b = Math.max(1, hPx * 0.06); g.fillStyle = e.obwodka; g.fillRect(k.ox, y0, k.R, b); g.fillRect(k.ox, y1 - b, k.R, b); }
        const U: UkladOpaski = { W: k.R, H: hPx, xC: k.X(REKAW.TH_NASZYWKI) - k.ox, sx: k.kx / k.ky, lustro: 1, pion: 1, font: hPx * 0.83, wolne: () => true, maxPlan: k.kx * 0.07 };
        const ob = k.znakiOpaski ? await wczytajZnakiOpaski(k.znakiOpaski, e.kolor!) : {};
        g.save(); g.beginPath(); g.rect(k.ox, y0, k.R, hPx); g.clip(); g.translate(k.ox, y0);
        const wodny = k.znakiOpaski?.herb?.tryb === "wodny" && !!ob.herb;
        if (wodny) herbWodny(g, U, ob.herb!, { kolor: e.kolor!, kolor2: e.kolor2 }, false);
        pierwszyPlan(g, U, { napis: e.napis ?? "C", kolorNapisu: e.kolorNapisu ?? "#ffffff", kolor: e.kolor!, kolor2: e.kolor2, obwodkaNapisu: e.obwodkaNapisu, tla: koloryTla({ kolor: e.kolor!, kolor2: e.kolor2 }, wodny) }, k.znakiOpaski ?? {}, ob);
        g.restore(); break;
      }
      g.fillStyle = e.obwodka ?? e.kolor!; g.fillRect(k.ox, y0, k.R, hPx);
      const b = Math.max(1, hPx * 0.12); g.fillStyle = e.kolor!; g.fillRect(k.ox, y0 + b, k.R, hPx - 2 * b);
      // „C” z przodu-boku i z boku (widoczne z każdej kamery), napis w kontrze
      for (const th of [REKAW.TH_NASZYWKI, REKAW.TH_NASZYWKI + 1.1, REKAW.TH_NASZYWKI - 1.1]) tekst(e.napis ?? "C", k.X(th), cy, e.wysNapisu ?? (e.t1 - e.t0) * 0.75, e.kolorNapisu ?? "#ffffff");
      break;
    }
    case "naszywka": case "naszywkaPod": {
      const n = e.klucz ? k.nasz.get(e.klucz) : undefined; if (!n) break;
      if (!n.tlo) { // bez tła: znak na rękawie w proporcji fizycznej (kx/ky) + obwódka haftu, gdy zlewa się z rękawem
        const w = n.warianty?.length ? wariantNaPodloze(n.warianty, k.kolorRekawa) : null; const im = await obrazOstry(w?.uri ?? n.uri, wPx); if (!im) break;
        rysujZnakBezTla(g, im, x0, y0, wPx, hPx, n.pole ? null : obwodkaHaftu(w?.kolor ?? n.kolor, k.kolorRekawa), n.pole); break;
      }
      const im = await obrazOstry(n.uri, wPx), r = Math.min(wPx, hPx) * (n.promien / 8);
      const zaokr = () => { g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x0 + wPx, y0, x0 + wPx, y1, r); g.arcTo(x0 + wPx, y1, x0, y1, r); g.arcTo(x0, y1, x0, y0, r); g.arcTo(x0, y0, x0 + wPx, y0, r); g.closePath(); };
      if (n.tlo) { zaokr(); g.fillStyle = n.tlo; g.fill(); }
      if (im) { g.save(); zaokr(); g.clip(); const s = n.tlo ? 0.8 : 1; g.drawImage(im, cx - wPx * s / 2, cy - hPx * s / 2, wPx * s, hPx * s); g.restore(); }
      zaokr(); g.lineWidth = Math.max(1.5, hPx * 0.05); g.strokeStyle = n.obwodka; g.stroke();
      break;
    }
    case "sponsor": {
      const wiersze = e.wiersze ?? [e.klucz ?? ""], kol = e.kolorNapisu ?? kolorNadruku(k.kolorRekawa);
      const hW = (e.wysNapisu ?? 0.02) * k.ky, krok = hPx / wiersze.length;
      for (const [i, w] of wiersze.entries()) {
        const im = await obrazOstry(uriLogo(w, { uklad: "napis", mono: kol }), wPx);
        const yc = y0 + krok * (i + 0.5);
        if (im) { const a = im.naturalWidth / Math.max(1, im.naturalHeight); let dh = hW * 1.15, dw = dh * a * (k.kx / k.ky); if (dw > wPx) { dw = wPx; dh = dw / a / (k.kx / k.ky); } g.drawImage(im, cx - dw / 2, yc - dh / 2, dw, dh); }
        else tekst(w, cx, yc, e.wysNapisu ?? 0.02, kol, wPx);
      }
      break;
    }
  }
}

/** GLSL: kolor z tekstury rękawów dla punktu siatki w pozie spoczynkowej (p — position). Zwraca rgba (a = 0 poza rękawem). */
export const REKAW_GLSL = /* glsl */ `
uniform sampler2D uRekTex; uniform float uRekGot;
vec4 rekawKolor(vec3 p) {
  float s = p.x > 0.0 ? 1.0 : -1.0;
  vec3 B = vec3(0.21 * s, 1.516, 0.019), L = vec3(0.395 * s, 1.304, 0.02), D = vec3(0.54 * s, 1.165, 0.227);
  vec3 ax = normalize(L - B); float Lu = length(L - B);
  vec3 d = p - B; float t = dot(d, ax); float tt = t; vec3 baza = B;
  if (t > Lu) { ax = normalize(D - L); baza = L; d = p - L; t = dot(d, ax); tt = Lu + t; }
  vec3 r = d - ax * t;
  // 2.1.18 (biały „płat” przy pasze): niżej na ramieniu tułów leży < 0,1 m od osi — tam rzut rękawa (z mankietem) malował
  // klin na tułowiu. Promień zasięgu zwęża się z 0,1 m przy barku do 0,082 m od 6 cm wzdłuż osi (sam rękaw ma ~0,07 m).
  float rMax = mix(0.1, 0.082, smoothstep(0.03, 0.06, tt));
  float w = (1.0 - smoothstep(rMax, rMax + 0.012, length(r))) * smoothstep(0.004, 0.014, tt) * step(0.16, p.x * s);
  if (w <= 0.0) return vec4(0.0);
  vec3 o = normalize(cross(vec3(0.0, 0.0, 1.0), ax)); if (o.x * s < 0.0) o = -o; // zewnętrzna strona ramienia (prostopadle do osi, w płaszczyźnie ciała)
  vec3 fr = normalize(cross(ax, o)); if (fr.z < 0.0) fr = -fr; // przód rękawa (+z)
  float th = atan(dot(r, fr), dot(r, o));
  float u = 0.5 + (s > 0.0 ? -th : th) / 6.2831853;
  float v = tt / ${REKAW.TL.toFixed(3)};
  vec4 c = texture2D(uRekTex, vec2((s > 0.0 ? 0.0 : 0.5) + clamp(u, 0.002, 0.998) * 0.5, 1.0 - clamp(v, 0.002, 0.998)));
  return c * (w * uRekGot); // alfa premultiplikowana (premultiplyAlpha): rgb już pomnożone przez a
}`;
/** Dokleja rękawy do materiału stroju (stroj3d, pilkarzModel — przez łańcuch onBeforeCompile): po linii `kotwica` w shaderze
 *  fragmentów miesza kolor rękawów. `poz` — nazwa varying z pozycją spoczynkową wierzchołka. Jeden program dla wszystkich. */
export function wlaczRekawy(m: THREE.Material, tex: THREE.Texture, gotowe: { value: number }, o: { poz: string; kotwica: string }) {
  // ostrość rękawów: mipmapy + filtrowanie anizotropowe (rękaw ogląda się pod ostrym kątem), alfa premultiplikowana — filtrowanie
  // i mipmapy nie mieszają koloru przezroczystych (czarnych) pikseli z krawędzią naszywki (ciemna, rozmyta obwódka)
  if (!tex.premultiplyAlpha || tex.anisotropy < 8) { tex.premultiplyAlpha = true; tex.anisotropy = Math.max(tex.anisotropy, 8); tex.generateMipmaps = true; tex.needsUpdate = true; }
  if ((m.userData as { rekawy?: boolean }).rekawy) { (m.userData.rekTex as { value: THREE.Texture }).value = tex; m.userData.rekGot = gotowe; return; }
  const uTex = { value: tex }; m.userData.rekawy = true; m.userData.rekTex = uTex;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.uniforms.uRekTex = uTex; sh.uniforms.uRekGot = m.userData.rekGot ?? gotowe;
    if (!sh.fragmentShader.includes(o.kotwica)) return;
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + REKAW_GLSL)
      .replace(o.kotwica, `${o.kotwica}\n{ vec4 cR = rekawKolor(${o.poz}); diffuseColor.rgb = diffuseColor.rgb * (1.0 - cR.a) + cR.rgb; }`);
  };
  m.userData.rekGot = gotowe;
  m.customProgramCacheKey = () => `${prevKey.call(m)}|rekawy2`;
  m.needsUpdate = true;
}
