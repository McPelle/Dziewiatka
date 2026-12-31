// UKŁAD RĘKAWÓW — jedno miejsce, które decyduje, co i gdzie jest na rękawach koszulki w CAŁEJ grze (podgląd strojów, mecz 3D,
// zdjęcie drużyny, portrety): naszywka rozgrywek (prawy rękaw — dokładnie jedna), znak pod nią (kampania UEFA), lewy rękaw
// (naszywka PP / kampanii, sponsor rękawa), opaska kapitana (LEWE ramię, zawsze kontrastowa ≥ 3:1), czarna opaska żałobna
// (osobny pas), mankiety edycji. Wynik to lista prostokątów we współrzędnych rękawa: t — metry wzdłuż osi ramienia od barku,
// th — kąt wokół osi (0 = zewnętrzna strona, + = ku przodowi). Malarz (ui/three/wzorStroju.ts → malujRekawy) rysuje DOKŁADNIE
// ten plan, a tester (scripts/naszywki/tester.ts tryb rekawy) sprawdza go na wszystkich klubach i rozgrywkach: duplikaty,
// widoczność opaski, minimalna wysokość napisów w pikselach, kontrast, nachodzenie elementów.
// Czysty TypeScript (bez three.js i React).

/** Geometria rękawa w siatce piłkarza (poza spoczynkowa, metry): krótki rękaw do t ≈ 0,145; długi (bramkarz) do ≈ 0,50. */
export const REKAW = {
  /** długość rozwinięcia tekstury rękawa wzdłuż osi (metry) */ TL: 0.52,
  /** średni promień rękawa (metry) — przelicznik obwodu (siatka: 0,05–0,095 m) */ PROMIEN: 0.068,
  /** dół krótkiego rękawa */ BRZEG_KROTKI: 0.146,
  /** dół długiego rękawa (nadgarstek) */ BRZEG_DLUGI: 0.5,
  /** największa szerokość znaku/napisu na obwodzie (m): 8 cm ≈ 1,18 rad — cały widoczny z jednej strony rękawa (szerszy zawija się i jest ucięty) */ MAX_SZER: 0.08,
  /** kąt środka naszywek i napisów (ku przodowi — widoczne z kamery TV i w podglądzie) */ TH_NASZYWKI: 0.45,
} as const;

export type TypElementuRekawa = "naszywka" | "naszywkaPod" | "sponsor" | "opaska" | "zaloba" | "mankiet";
export interface ElementRekawa {
  typ: TypElementuRekawa;
  /** wzdłuż osi (m) */ t0: number; t1: number;
  /** wokół osi (rad); pełny obwód = [−π, π] */ th0: number; th1: number;
  /** klucz obrazu (deduplikacja): naszywka — uri/id; sponsor — nazwa */ klucz?: string;
  kolor?: string; obwodka?: string; tlo?: string;
  /** napis (opaska: C / KAPITAN; sponsor: wiersze) */ napis?: string; wiersze?: string[];
  /** kolor napisu i jego wysokość (m) */ kolorNapisu?: string; wysNapisu?: number;
  /** proporcja obrazu (szer./wys.) — naszywki */ prop?: number;
  /** G41: opaska dwubarwna — druga barwa (pas środkowy), obwódka „C”, krawędź kontrastowa */ kolor2?: string; obwodkaNapisu?: string; krawedz?: boolean;
}
export interface PlanRekawow { lewy: ElementRekawa[]; prawy: ElementRekawa[]; uwagi: string[] }

// ——— kolory i kontrast (WCAG 2.x) ———
const rgb = (h: string) => { const x = h.replace("#", ""); const f = x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6); const n = parseInt(f, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lin = (c: number) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
export function luminancja(h: string): number { const [r, g, b] = rgb(h); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); }
/** Współczynnik kontrastu WCAG (1–21). */
export function kontrast(a: string, b: string): number { const x = luminancja(a), y = luminancja(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
/** Kolor napisu na tle (biały albo prawie czarny — wyższy kontrast). */
export const napisNa = (tlo: string) => ["#ffffff", "#141414", "#000000"].reduce((a, b) => (kontrast(b, tlo) > kontrast(a, tlo) ? b : a));

// ——— opaska kapitana ———
export interface OpaskaWejscie { kolor: string; napis: string; obwodka?: string; /** 2.1.18: opaska klubowa (ze znakiem wodnym) — zostaje w barwach klubu */ znak?: unknown;
  /** G41 (wzór gracza 25.12): TŁO w OBU barwach drużyny (klub / barwy narodowe) — pasy: zewnętrzne w barwie odcinającej się od rękawu, środkowy w drugiej */ tlo?: [string, string];
  /** G41: opaska jednokolorowa z przepisu (IFAB 4.2, kampania UEFA) — gdy jej kolor zlewa się z rękawem, barwa drużyny zamiast bieli/czerni */ zapas?: string[] }
export interface OpaskaNaRekaw { kolor: string; obwodka: string; napis: string; kolorNapisu: string; kontrast: number; zmieniona: boolean;
  /** 2.1.18: cienka kontrastowa krawędź (obwódka) — opaska klubowa w barwach, gdy żadna barwa klubu nie odcina się od rękawu */ krawedz?: boolean; kontrastKrawedzi?: number;
  /** G41: druga barwa tła (pas środkowy) — opaska dwubarwna */ kolor2?: string;
  /** G41: obwódka „C”, gdy litera nie ma ≥ 4,5:1 do OBU barw tła (kontrast „C” do obwódki ≥ 4,5) */ obwodkaNapisu?: string }
const BW = ["#ffffff", "#141414"];
/** G41: kolor „C” na dwubarwnym tle — biały albo prawie czarny o najwyższym NAJGORSZYM kontraście do obu barw; gdy < 4,5 — obwódka w kontrze. */
export function napisNaTle(a: string, b?: string): { kolor: string; obwodka?: string } {
  const ocena = (k: string) => Math.min(kontrast(k, a), b ? kontrast(k, b) : 99);
  const kolor = BW.reduce((x, y) => (ocena(y) > ocena(x) ? y : x));
  return ocena(kolor) >= 4.5 ? { kolor } : { kolor, obwodka: kolor === BW[0] ? BW[1] : BW[0] };
}
/** G41: opaska dwubarwna na rękawie — barwa zewnętrzna (brzegi opaski) ta z barw drużyny, która najlepiej odcina się od rękawu;
 *  żadna ≥ 3:1 → cienka krawędź biała/czarna (sama opaska zostaje w barwach drużyny — nigdy cała biała/czarna spoza barw). */
function opaskaDwubarwna(o: OpaskaWejscie, kolorRekawa: string): OpaskaNaRekaw {
  const [a, b] = o.tlo!; const rozne = a.toLowerCase() !== b.toLowerCase();
  const zew = kontrast(a, kolorRekawa) >= 3 && (kontrast(a, kolorRekawa) >= kontrast(b, kolorRekawa) || kontrast(b, kolorRekawa) < 3) ? a : kontrast(b, kolorRekawa) >= kontrast(a, kolorRekawa) ? b : a;
  const kolor2 = rozne ? (zew === a ? b : a) : undefined; const n = napisNaTle(zew, kolor2); const k = kontrast(zew, kolorRekawa);
  const kr = k < 3 ? (kontrast("#ffffff", kolorRekawa) >= kontrast("#111111", kolorRekawa) ? "#ffffff" : "#111111") : undefined;
  return { kolor: zew, ...(kolor2 ? { kolor2 } : {}), obwodka: kr ?? kolor2 ?? napisNa(zew), napis: o.napis || "C", kolorNapisu: n.kolor, ...(n.obwodka ? { obwodkaNapisu: n.obwodka } : {}), kontrast: k,
    zmieniona: zew.toLowerCase() !== o.kolor.toLowerCase(), ...(kr ? { krawedz: true, kontrastKrawedzi: kontrast(kr, kolorRekawa) } : {}) };
}
/** Generator opaski na rękaw: kolor z rozgrywek (liga/UEFA/reprezentacja/klub), ale ZAWSZE widoczny na danym rękawie
 *  (kontrast ≥ 3:1 do koloru rękawa — jeśli nie, obwódka/żółć kapitańska/czerń/biel, co daje najwyższy kontrast);
 *  napis „C” (albo KAPITAN/CAPTAIN) w kontrze do opaski. */
export function opaskaNaRekaw(o: OpaskaWejscie, kolorRekawa: string): OpaskaNaRekaw {
  if (o.tlo) return opaskaDwubarwna(o, kolorRekawa);
  // G41: opaska jednokolorowa z przepisu — zapas w barwach drużyny (najlepszy kontrast; < 3 — z krawędzią), nie biel/czerń/żółć
  if (o.zapas?.length && kontrast(o.kolor, kolorRekawa) < 3) {
    const kl = o.zapas; const kolor = kl.find((k) => kontrast(k, kolorRekawa) >= 3) ?? kl.reduce((x, y) => (kontrast(y, kolorRekawa) > kontrast(x, kolorRekawa) ? y : x));
    const k = kontrast(kolor, kolorRekawa), kr = k < 3 ? (kontrast("#ffffff", kolorRekawa) >= kontrast("#111111", kolorRekawa) ? "#ffffff" : "#111111") : undefined;
    return { kolor, obwodka: kr ?? napisNa(kolor), napis: o.napis || "C", kolorNapisu: napisNa(kolor), kontrast: k, zmieniona: true, ...(kr ? { krawedz: true, kontrastKrawedzi: kontrast(kr, kolorRekawa) } : {}) };
  }
  const kand = [o.kolor, o.obwodka, "#ffd200", "#111111", "#ffffff", "#c8102e", "#0b1e5b"].filter((k): k is string => !!k);
  let kolor = o.kolor, zm = false;
  // 2.1.18: opaska klubowa zostaje KLUBOWA — najpierw druga barwa klubu; gdy żadna nie odcina się od rękawu, barwa klubu
  // (najbardziej kontrastowa) z cienką białą/czarną krawędzią zamiast żółci kapitańskiej
  if (o.znak && kontrast(kolor, kolorRekawa) < 3) {
    const kl = [o.kolor, o.obwodka].filter((k): k is string => !!k), ok = kl.find((k) => kontrast(k, kolorRekawa) >= 3);
    if (ok) kolor = ok, zm = ok !== o.kolor;
    else { kolor = kl.reduce((a, b) => (kontrast(b, kolorRekawa) > kontrast(a, kolorRekawa) ? b : a)); const kr = kontrast("#ffffff", kolorRekawa) >= kontrast("#111111", kolorRekawa) ? "#ffffff" : "#111111"; // krawędź odcina opaskę od rękawu
      return { kolor, obwodka: kr, napis: o.napis || "C", kolorNapisu: napisNa(kolor), kontrast: kontrast(kolor, kolorRekawa), zmieniona: kolor !== o.kolor, krawedz: true, kontrastKrawedzi: kontrast(kr, kolorRekawa) }; }
  }
  if (kontrast(kolor, kolorRekawa) < 3) { kolor = kand.find((k) => kontrast(k, kolorRekawa) >= 3) ?? kand.reduce((a, b) => (kontrast(b, kolorRekawa) > kontrast(a, kolorRekawa) ? b : a)); zm = true; }
  // obwódka: z danych, jeśli odróżnia się od opaski; inaczej kontrastowa do opaski
  const obw = o.obwodka && kontrast(o.obwodka, kolor) >= 1.6 ? o.obwodka : napisNa(kolor);
  return { kolor, obwodka: obw, napis: o.napis || "C", kolorNapisu: napisNa(kolor), kontrast: kontrast(kolor, kolorRekawa), zmieniona: zm };
}

// ——— sponsor rękawa: wiersze ———
/** Podział nazwy sponsora na 1–2 wiersze (długie nazwy w dwóch, przy spacji/myślniku najbliżej środka). */
export function wierszeSponsora(nazwa: string): string[] {
  const t = nazwa.trim().replace(/\s+/g, " ");
  if (t.length <= 11) return [t];
  const cand = [...t.matchAll(/[ -]/g)].map((m) => m.index ?? -1).filter((i) => i > 0);
  if (!cand.length) return [t];
  const i = cand.reduce((a, b) => (Math.abs(b - t.length / 2) < Math.abs(a - t.length / 2) ? b : a));
  return [t.slice(0, i + (t[i] === "-" ? 1 : 0)).trim(), t.slice(i + 1).trim()];
}
/** Szacowana szerokość napisu (em) — wersaliki bold ≈ 0,72 em/znak. */
const szerEm = (t: string) => t.length * 0.72;

export interface WejscieRekawow {
  bramkarz?: boolean; dlugiRekaw?: boolean; kolorRekawa: string; kolorRekawaPrawego?: string;
  /** naszywki (już po deduplikacji generatora): prawy rękaw — główna, pod nią; lewy */ prawy: { klucz: string; prop: number; tlo?: string; obwodka?: string }[]; lewy: { klucz: string; prop: number; tlo?: string; obwodka?: string }[];
  sponsorRekawa?: string;
  kapitan?: OpaskaWejscie; zaloba?: boolean;
  /** P21: własna opaska zawodnika na ramieniu (kreator): kolor — czarna albo w barwach klubu; żałoba drużyny ma pierwszeństwo */ opaskaWlasna?: string;
  mankiety?: string[];
}

const PI = Math.PI;
/** Szerokość (m) → kąt (rad) na obwodzie rękawa. */
export const m2th = (m: number) => m / REKAW.PROMIEN;

/** Plan rękawów jednej koszulki. Strefy (krótki rękaw, t od barku): 0,018–0,084 naszywki/sponsor; 0,09–0,128 opaska;
 *  0,128–0,140 mankiet. Długi rękaw (bramkarz): opaska nad łokciem 0,16–0,21, mankiety przy nadgarstku. */
export function planRekawow(w: WejscieRekawow): PlanRekawow {
  const uwagi: string[] = [];
  const dlugi = !!(w.bramkarz || w.dlugiRekaw);
  const lewy: ElementRekawa[] = [], prawy: ElementRekawa[] = [];
  const thc = REKAW.TH_NASZYWKI;
  const kolP = w.kolorRekawaPrawego ?? w.kolorRekawa;
  // mankiety (obręcze przy brzegu)
  const brzeg = dlugi ? REKAW.BRZEG_DLUGI : REKAW.BRZEG_KROTKI;
  (w.mankiety ?? []).slice(0, 2).forEach((k, i) => { for (const L of [lewy, prawy]) L.push({ typ: "mankiet", t0: brzeg - 0.014 - i * 0.012 - 0.002, t1: brzeg - 0.002 - i * 0.012 - 0.002, th0: -PI, th1: PI, kolor: k }); });
  // strefa opaski
  const [o0, o1] = dlugi ? [0.16, 0.212] : [0.088, 0.13];
  // opaska kapitana — LEWE ramię; żałobna — lewe, a u kapitana prawe
  if (w.kapitan) {
    const op = opaskaNaRekaw(w.kapitan, w.kolorRekawa);
    if (op.zmieniona) uwagi.push(`opaska ${w.kapitan.kolor} niewidoczna na rękawie ${w.kolorRekawa} — kolor ${op.kolor} (kontrast ${op.kontrast.toFixed(1)}:1)`);
    lewy.push({ typ: "opaska", t0: o0, t1: o1, th0: -PI, th1: PI, kolor: op.kolor, obwodka: op.obwodka, napis: op.napis, kolorNapisu: op.kolorNapisu, wysNapisu: (o1 - o0) * 0.78,
      ...(op.kolor2 ? { kolor2: op.kolor2 } : {}), ...(op.obwodkaNapisu ? { obwodkaNapisu: op.obwodkaNapisu } : {}), ...(op.krawedz ? { krawedz: true } : {}) });
  }
  if (w.zaloba) (w.kapitan ? prawy : lewy).push({ typ: "zaloba", t0: o0, t1: o1, th0: -PI, th1: PI, kolor: "#111111" });
  else if (w.opaskaWlasna) (w.kapitan ? prawy : lewy).push({ typ: "zaloba", t0: o0, t1: o1, th0: -PI, th1: PI, kolor: w.opaskaWlasna }); // P21: ta sama opaska na drugim ramieniu niż kapitańska
  // strefa znaków (nad opaską)
  const z0 = dlugi ? 0.03 : 0.018, z1 = dlugi ? 0.15 : 0.084;
  // prawy rękaw: dokładnie jedna naszywka rozgrywek; pod nią najwyżej jeden INNY znak
  const [glowna, pod] = w.prawy;
  const rozmiar = (hMax: number, prop: number, maxSzer: number) => { const h = Math.min(hMax, maxSzer / Math.max(0.2, prop)); return { h, hw: m2th(h * prop) / 2 }; };
  // 2.2.0 (5.20): dwie naszywki UEFA na prawym rękawie bez opaski sięgają nad mankiet — odznaka ~6 cm, fundacja ~2,7 cm (na zdjęciach odznak 2026/27 wypełniają rękaw); wcześniej odznaka miała 3,7 cm
  const zP = !dlugi && pod && !prawy.some((e) => e.typ === "zaloba") ? { z0: 0.014, z1: 0.112, gl: 0.62, pd: 0.3 } : { z0, z1, gl: 0.56, pd: 0.36 };
  if (glowna) {
    const { h, hw } = rozmiar(pod ? (zP.z1 - zP.z0) * zP.gl : Math.min(0.066, z1 - z0), glowna.prop, REKAW.MAX_SZER);
    prawy.push({ typ: "naszywka", t0: pod ? zP.z0 : z0, t1: (pod ? zP.z0 : z0) + h, th0: thc - hw, th1: thc + hw, klucz: glowna.klucz, prop: glowna.prop, tlo: glowna.tlo, obwodka: glowna.obwodka });
    if (pod && pod.klucz !== glowna.klucz) { const r2 = rozmiar((zP.z1 - zP.z0) * zP.pd, pod.prop, zP.z1 > z1 ? 0.08 : 0.07); prawy.push({ typ: "naszywkaPod", t0: zP.z1 - r2.h, t1: zP.z1, th0: thc - r2.hw, th1: thc + r2.hw, klucz: pod.klucz, prop: pod.prop, tlo: pod.tlo, obwodka: pod.obwodka }); }
  }
  // lewy rękaw: naszywka (PP/kampania) nad sponsorem albo sam sponsor
  const [nl] = w.lewy;
  let zs0 = z0;
  if (nl) { const { h, hw } = rozmiar(w.sponsorRekawa ? (z1 - z0) * 0.48 : Math.min(0.066, z1 - z0), nl.prop, 0.08); lewy.push({ typ: "naszywka", t0: z0, t1: z0 + h, th0: thc - hw, th1: thc + hw, klucz: nl.klucz, prop: nl.prop, tlo: nl.tlo, obwodka: nl.obwodka }); zs0 = z0 + h + 0.006; }
  if (w.sponsorRekawa) {
    const wiersze = wierszeSponsora(w.sponsorRekawa), szer = REKAW.MAX_SZER; // ≤ 8 cm na zewnętrznej stronie rękawa (PZPN: ≤ 64 cm², np. 80 × 80 mm; UEFA ≤ 100 cm²) — szerszy napis zawijał się za rękaw i był ucięty
    const dost = z1 - zs0, maxLinia = Math.max(...wiersze.map(szerEm));
    const wys = Math.max(0.012, Math.min(dost / (wiersze.length * 1.12), szer / maxLinia, 0.034));
    const hTot = wys * wiersze.length * 1.12, tc = zs0 + dost / 2;
    const szerFakt = Math.min(szer, maxLinia * wys);
    lewy.push({ typ: "sponsor", t0: tc - hTot / 2, t1: tc + hTot / 2, th0: thc - m2th(szerFakt) / 2, th1: thc + m2th(szerFakt) / 2, klucz: w.sponsorRekawa, wiersze, kolorNapisu: napisNa(w.kolorRekawa), wysNapisu: wys });
  }
  void kolP;
  return { lewy, prawy, uwagi };
}

// ——— walidacja planu (tester) ———
export interface BladRekawa { strona: "lewy" | "prawy"; opis: string }
/** Sprawdza plan: duplikaty znaków, jedna naszywka rozgrywek na prawym rękawie, opaska na LEWYM i widoczna (≥3:1), napisy
 *  ≥ minPx pikseli w teksturze `R` (px na TL), kontrast napisu ≥ 4,5:1 (sponsor) / 3:1 (opaska), brak nachodzenia elementów. */
export function sprawdzPlan(p: PlanRekawow, w: WejscieRekawow, o: { R: number; minPx: number }): BladRekawa[] {
  const bl: BladRekawa[] = [];
  const pxM = o.R / REKAW.TL;
  for (const strona of ["lewy", "prawy"] as const) {
    const L = p[strona];
    const klucze = L.filter((e) => e.klucz).map((e) => `${e.typ === "sponsor" ? "s" : "n"}:${e.klucz}`);
    if (new Set(klucze).size !== klucze.length) bl.push({ strona, opis: `zdublowany znak: ${klucze.join(", ")}` });
    for (const t of ["naszywka", "naszywkaPod", "sponsor", "opaska", "zaloba"] as const) if (L.filter((e) => e.typ === t).length > 1) bl.push({ strona, opis: `więcej niż jeden element „${t}”` });
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; if (a.typ === "mankiet" || b.typ === "mankiet") continue;
      const tN = Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0), thN = Math.min(a.th1, b.th1) - Math.max(a.th0, b.th0);
      if (tN > 0.0005 && thN > 0.001) bl.push({ strona, opis: `nachodzą: ${a.typ} i ${b.typ}` });
    }
    for (const e of L) {
      if (e.th1 - e.th0 < 6 && e.th1 - e.th0 > m2th(REKAW.MAX_SZER) + 0.01) bl.push({ strona, opis: `${e.typ}: ${((e.th1 - e.th0) * REKAW.PROMIEN * 100).toFixed(1)} cm szerokości — zawija się za rękaw (ucięty z boku)` });
      if (e.t0 < 0 || e.t1 > REKAW.TL) bl.push({ strona, opis: `${e.typ} poza rękawem` });
      const brzeg = w.bramkarz || w.dlugiRekaw ? REKAW.BRZEG_DLUGI : REKAW.BRZEG_KROTKI;
      if (e.t1 > brzeg + 0.0005) bl.push({ strona, opis: `${e.typ} poniżej brzegu rękawa` });
      if (e.wysNapisu != null && e.wysNapisu * pxM < o.minPx) bl.push({ strona, opis: `${e.typ}: napis ${(e.wysNapisu * pxM).toFixed(1)} px < ${o.minPx} px` });
      if (e.typ === "sponsor" && e.kolorNapisu && kontrast(e.kolorNapisu, w.kolorRekawa) < 4.5) bl.push({ strona, opis: `sponsor: kontrast ${kontrast(e.kolorNapisu, w.kolorRekawa).toFixed(1)}:1` });
      if (e.typ === "opaska") { if (strona !== "lewy") bl.push({ strona, opis: "opaska kapitana nie na lewym ramieniu" }); if (kontrast(e.kolor!, w.kolorRekawa) < 3 && !(e.krawedz && e.obwodka && kontrast(e.obwodka, w.kolorRekawa) >= 3)) bl.push({ strona, opis: `opaska niewidoczna (${kontrast(e.kolor!, w.kolorRekawa).toFixed(2)}:1)` }); if (kontrast(e.kolorNapisu!, e.obwodkaNapisu ?? e.kolor!) < 3) bl.push({ strona, opis: "litera C nieczytelna" }); }
    }
  }
  const nGl = p.prawy.filter((e) => e.typ === "naszywka").length;
  if (w.prawy.length && nGl !== 1) bl.push({ strona: "prawy", opis: `naszywek rozgrywek na prawym rękawie: ${nGl} (ma być 1)` });
  if (w.kapitan && !p.lewy.some((e) => e.typ === "opaska")) bl.push({ strona: "lewy", opis: "brak opaski kapitana" });
  return bl;
}

/** Wejście planu z naszywek generatora (silnik/tester; UI liczy to samo z obrazów w wzorStroju.wejscieRekawow):
 *  prawy — naszywka rozgrywek i znak pod nią, lewy — naszywka lewego rękawa. */
export function wejscieZNaszywek(nm: { naszywki: { id: string; miejsce: string; emblemat: unknown }[] }, o: Omit<WejscieRekawow, "prawy" | "lewy">, klucz: (n: never) => string): WejscieRekawow {
  const el = (m: string) => nm.naszywki.filter((n) => n.miejsce === m).map((n) => ({ klucz: klucz(n as never), prop: 1 }));
  return { ...o, prawy: [...el("rekawPrawy").slice(0, 1), ...el("rekawPrawyPod").slice(0, 1)], lewy: el("rekawLewy").slice(0, 1) };
}
