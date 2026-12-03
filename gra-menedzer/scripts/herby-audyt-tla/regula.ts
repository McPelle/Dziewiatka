// Reguła strażnika „herb-tlo” (scripts/straznik/sprawdz.ts): herby klubów i emblematy lig/ZPN/pucharów/federacji BEZ TŁA.
// Decyzja gracza: wszystkie herby i emblematy w grze pokazujemy tak, jak oryginały wycięte z tła — bez kafelka, plakietki,
// obrysu czy pudełka z cieniem za nimi. Reguła ma dwie części:
//  1. KOD: element <Herb>, <HerbKlubuNazwa>, <LogoLigi>, <EmblematFederacji> będący JEDYNYM dzieckiem <View>/<Pressable>,
//     którego styl ma backgroundColor (nieprzezroczysty), borderWidth, boxShadow albo backgroundImage → BŁĄD (kafelek za herbem).
//     Do tego LogoLigi.tsx nie może rysować tła plakietki z generatora kontrastu (k.tlo / k.obrys).
//     Świadomy wyjątek (np. znacznik na mapie, naszywka na stroju): komentarz `herb-tlo: ok` w linii rodzica lub herbu.
//  2. PLIKI: każdy PNG z assets/herby/** i assets/ligi, który gra pokazuje (require w src/), musi mieć przezroczyste tło — co najmniej 0,5% pikseli przezroczystych
//     i nie może być „kafelkiem” (≥3 kryjące narożniki + ≥85% kryjącej ramki w jednym kolorze). Wyjątki (herby/flagi
//     kwadratowe z natury) — scripts/herby-audyt-tla/wyjatki.json z uzasadnieniem. Pełny audyt z arkuszami: audyt.py.
//   npx tsx scripts/herby-audyt-tla/regula.ts      (samodzielnie; kod wyjścia 1 = są naruszenia)
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import * as zlib from "zlib";

export interface NaruszenieTla { plik: string; linia?: number; tekst: string }

const KOMPONENTY = /<(Herb|HerbKlubuNazwa|LogoLigi|EmblematFederacji)\b/g;
const RODZICE = /<(View|Pressable|Animated\.View|TouchableOpacity)\b/g;
const POMIN = [/^src\/ui\/three\//];
const TLO = /backgroundColor:\s*(?!"transparent"|'transparent'|undefined|null)[^,}\]]+|borderWidth:\s*(?!0\b)[\w.]+|boxShadow|backgroundImage/;

/** Indeks znaku `>` kończącego znacznik otwarty na pozycji i (z pominięciem {…} i napisów); -1 gdy brak. */
function koniecZnacznika(t: string, i: number): { k: number; sam: boolean } {
  let gl = 0; let nap: string | null = null;
  for (let j = i + 1; j < t.length; j++) {
    const c = t[j];
    if (nap) { if (c === "\\") { j++; continue; } if (c === nap) nap = null; continue; }
    if (c === '"' || c === "'" || c === "`") { nap = c; continue; }
    if (c === "{") gl++; else if (c === "}") gl--;
    else if (c === ">" && gl === 0) return { k: j, sam: t[j - 1] === "/" };
  }
  return { k: -1, sam: false };
}
const linia = (t: string, i: number) => t.slice(0, i).split("\n").length;

/** Naruszenia w jednym pliku TSX (rel — ścieżka od korzenia gry, t — treść). */
export function sprawdzTekstTla(rel: string, t: string): NaruszenieTla[] {
  const wyn: NaruszenieTla[] = [];
  if (rel === "src/ui/LogoLigi.tsx" && /backgroundColor:\s*k\.tlo|borderColor:\s*k\.obrys/.test(t))
    wyn.push({ plik: rel, tekst: "LogoLigi rysuje tło plakietki (k.tlo/k.obrys) za emblematem — emblematy mają być bez tła, kontrast tylko poświatą" });
  // znaczniki otwierające rodziców: pozycja `>` → [początek, treść znacznika]
  const rodzice = new Map<number, [number, string]>();
  for (const m of t.matchAll(RODZICE)) { const { k, sam } = koniecZnacznika(t, m.index!); if (k > 0 && !sam) rodzice.set(k, [m.index!, t.slice(m.index!, k + 1)]); }
  for (const m of t.matchAll(KOMPONENTY)) {
    const i = m.index!;
    let j = i - 1; while (j >= 0 && /\s/.test(t[j])) j--;
    const r = rodzice.get(j); if (!r) continue; // herb nie jest pierwszym dzieckiem znacznika
    const { k, sam } = koniecZnacznika(t, i); if (k < 0) continue;
    let kon = k + 1;
    if (!sam) { const z = t.indexOf(`</${m[1]}>`, k); if (z < 0) continue; kon = z + m[1].length + 3; }
    const reszta = t.slice(kon).trimStart();
    if (!/^<\/(View|Pressable|Animated\.View|TouchableOpacity)>/.test(reszta)) continue; // herb nie jest jedynym dzieckiem
    const [p0, znacznik] = r;
    const l0 = linia(t, p0), l1 = linia(t, i);
    const okno = t.split("\n").slice(l0 - 1, l1).join("\n");
    if (/herb-tlo:\s*ok/.test(okno)) continue;
    const traf = znacznik.match(TLO);
    if (traf) wyn.push({ plik: rel, linia: l0, tekst: `<${m[1]}> na kafelku (${traf[0].slice(0, 40)}) — herby i emblematy bez tła; usuń tło/obrys/cień rodzica albo dopisz „herb-tlo: ok” z powodem` });
  }
  return wyn;
}

export function sprawdzKodTla(korzen: string): NaruszenieTla[] {
  const wyn: NaruszenieTla[] = [];
  const idz = (kat: string) => {
    for (const w of fs.readdirSync(kat, { withFileTypes: true })) {
      const p = path.join(kat, w.name);
      if (w.isDirectory()) { idz(p); continue; }
      if (!/\.tsx$/.test(w.name)) continue;
      const rel = path.relative(korzen, p).split(path.sep).join("/");
      if (POMIN.some((r) => r.test(rel))) continue;
      wyn.push(...sprawdzTekstTla(rel, fs.readFileSync(p, "utf8")));
    }
  };
  idz(path.join(korzen, "src/ui"));
  for (const f of ["App.tsx"]) if (fs.existsSync(path.join(korzen, f))) wyn.push(...sprawdzTekstTla(f, fs.readFileSync(path.join(korzen, f), "utf8")));
  return wyn;
}

// ───────────── pliki PNG: dekoder (8-bit; RGBA, RGB, szarość, paleta 1–8 bit z tRNS) ─────────────
interface Obraz { w: number; h: number; a: Uint8Array; rgb: Uint8Array }
function dekoduj(b: Buffer): Obraz {
  let p = 8; let w = 0, h = 0, gl = 8, typ = 6; let plte: Buffer | null = null; let trns: Buffer | null = null; const idat: Buffer[] = [];
  while (p < b.length) {
    const n = b.readUInt32BE(p); const typC = b.toString("latin1", p + 4, p + 8); const d = b.subarray(p + 8, p + 8 + n);
    if (typC === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); gl = d[8]; typ = d[9]; if (d[12]) throw new Error("przeplot"); }
    else if (typC === "PLTE") plte = d; else if (typC === "tRNS") trns = d; else if (typC === "IDAT") idat.push(d); else if (typC === "IEND") break;
    p += 12 + n;
  }
  const kan = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[typ as 0 | 2 | 3 | 4 | 6]!;
  if (gl === 16) throw new Error("16 bit");
  const bpp = Math.max(1, (kan * gl) >> 3); const wiersz = Math.ceil((w * kan * gl) / 8);
  const raw = zlib.inflateSync(Buffer.concat(idat)); const out = Buffer.alloc(wiersz * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (wiersz + 1)]; const s = y * (wiersz + 1) + 1; const o = y * wiersz;
    for (let x = 0; x < wiersz; x++) {
      const r = raw[s + x]; const a = x >= bpp ? out[o + x - bpp] : 0; const u = y ? out[o - wiersz + x] : 0; const c = y && x >= bpp ? out[o - wiersz + x - bpp] : 0;
      let v = r;
      if (f === 1) v = r + a; else if (f === 2) v = r + u; else if (f === 3) v = r + ((a + u) >> 1);
      else if (f === 4) { const pp = a + u - c; const pa = Math.abs(pp - a), pb = Math.abs(pp - u), pc = Math.abs(pp - c); v = r + (pa <= pb && pa <= pc ? a : pb <= pc ? u : c); }
      out[o + x] = v & 255;
    }
  }
  const A = new Uint8Array(w * h), RGB = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; const o = y * wiersz;
    if (typ === 3) {
      const bit = x * gl; const v = (out[o + (bit >> 3)] >> (8 - gl - (bit & 7))) & ((1 << gl) - 1);
      A[i] = trns && v < trns.length ? trns[v] : 255; RGB[i * 3] = plte![v * 3]; RGB[i * 3 + 1] = plte![v * 3 + 1]; RGB[i * 3 + 2] = plte![v * 3 + 2];
    } else if (typ === 6) { const q = o + x * 4; RGB.set(out.subarray(q, q + 3), i * 3); A[i] = out[q + 3]; }
    else if (typ === 2) { const q = o + x * 3; RGB.set(out.subarray(q, q + 3), i * 3); A[i] = trns && out[q] === trns.readUInt16BE(0) && out[q + 1] === trns.readUInt16BE(2) && out[q + 2] === trns.readUInt16BE(4) ? 0 : 255; }
    else if (typ === 4) { const q = o + x * 2; RGB.fill(out[q], i * 3, i * 3 + 3); A[i] = out[q + 1]; }
    else { const q = o + x; RGB.fill(out[q], i * 3, i * 3 + 3); A[i] = trns && out[q] === trns.readUInt16BE(0) ? 0 : 255; }
  }
  return { w, h, a: A, rgb: RGB };
}

/** Ocena pliku: "BRAK_ALFY" (tło nieprzezroczyste), "PROSTOKAT" (kafelek w jednym kolorze) albo null. */
export function wadaTla(o: Obraz): string | null {
  const { w, h, a, rgb } = o; const n = w * h;
  let przezr = 0; for (let i = 0; i < n; i++) if (a[i] < 16) przezr++;
  if (przezr / n < 0.005) return "BRAK_ALFY";
  const k = Math.max(2, Math.round(Math.min(w, h) * 0.02));
  const rog = (x0: number, y0: number) => { let s = 0; for (let y = y0; y < y0 + k; y++) for (let x = x0; x < x0 + k; x++) s += a[y * w + x]; return s / (k * k); };
  const rogi = [rog(0, 0), rog(w - k, 0), rog(0, h - k), rog(w - k, h - k)].filter((v) => v > 128).length;
  if (rogi < 3) return null;
  const ramka: number[] = []; for (let x = 0; x < w; x++) ramka.push(x, (h - 1) * w + x); for (let y = 1; y < h - 1; y++) ramka.push(y * w, y * w + w - 1);
  if (ramka.filter((i) => a[i] > 128).length / ramka.length < 0.85) return null;
  const r = Math.max(1, Math.round(Math.min(w, h) * 0.01));
  const obw: number[] = []; for (let x = r; x < w - r; x++) obw.push(r * w + x, (h - 1 - r) * w + x); for (let y = r; y < h - r; y++) obw.push(y * w + r, y * w + w - 1 - r);
  const kr = obw.filter((i) => a[i] > 128); if (!kr.length) return null;
  const med = [0, 1, 2].map((c) => { const v = kr.map((i) => rgb[i * 3 + c]).sort((x, y) => x - y); return v[v.length >> 1]; });
  const jedn = kr.filter((i) => Math.abs(rgb[i * 3] - med[0]) + Math.abs(rgb[i * 3 + 1] - med[1]) + Math.abs(rgb[i * 3 + 2] - med[2]) < 48).length / kr.length;
  return jedn >= 0.85 ? "PROSTOKAT" : null;
}

const KATALOGI = ["assets/herby", "assets/ligi"];
const PAMIEC = path.join(os.tmpdir(), "dziewiatka-herb-tlo-cache.json");

/** Pliki herbów/emblematów, które gra naprawdę pokazuje: require("…/assets/herby|ligi/….png") w src/ (także dane generowane). */
export function plikiUzywane(korzen: string): Set<string> {
  const wyn = new Set<string>();
  const idz = (kat: string) => {
    for (const w of fs.readdirSync(kat, { withFileTypes: true })) {
      const p = path.join(kat, w.name);
      if (w.isDirectory()) { idz(p); continue; }
      if (!/\.tsx?$/.test(w.name)) continue;
      const t = fs.readFileSync(p, "utf8"); if (!t.includes("assets/")) continue;
      for (const m of t.matchAll(/require\("([^"]+\.png)"\)/g)) {
        const rel = path.relative(korzen, path.resolve(path.dirname(p), m[1])).split(path.sep).join("/");
        if (KATALOGI.some((k) => rel.startsWith(k + "/"))) wyn.add(rel);
      }
    }
  };
  idz(path.join(korzen, "src"));
  return wyn;
}

export function sprawdzPlikiTla(korzen: string): { sprawdzone: number; naruszenia: NaruszenieTla[] } {
  const wyjatki: Record<string, string> = JSON.parse(fs.readFileSync(path.join(__dirname, "wyjatki.json"), "utf8"));
  let pam: Record<string, string> = {};
  try { pam = JSON.parse(fs.readFileSync(PAMIEC, "utf8")); } catch { /* pierwszy przebieg */ }
  const nowa: Record<string, string> = {};
  const naruszenia: NaruszenieTla[] = []; let sprawdzone = 0;
  const uzywane = plikiUzywane(korzen); // plik leżący w assets, ale niepokazywany (np. flaga zamiast znaku federacji) — nie blokuje
  const idz = (kat: string) => {
    if (!fs.existsSync(kat)) return;
    for (const w of fs.readdirSync(kat, { withFileTypes: true })) {
      const p = path.join(kat, w.name);
      if (w.isDirectory()) { idz(p); continue; }
      if (!/\.png$/i.test(w.name)) continue;
      const rel = path.relative(korzen, p).split(path.sep).join("/");
      if (!uzywane.has(rel)) continue;
      const st = fs.statSync(p); const klucz = `${rel}|${st.size}|${st.mtimeMs}`;
      let wada = pam[klucz];
      if (wada === undefined) { try { wada = wadaTla(dekoduj(fs.readFileSync(p))) ?? ""; } catch (e) { wada = `NIECZYTELNY (${(e as Error).message})`; } }
      nowa[klucz] = wada; sprawdzone++;
      if (wada && !wyjatki[rel]) naruszenia.push({ plik: rel, tekst: `${wada}: herb/emblemat z tłem — wytnij tło (scripts/herby-audyt-tla/README.md) albo dopisz uzasadniony wyjątek do wyjatki.json` });
    }
  };
  for (const k of KATALOGI) idz(path.join(korzen, k));
  try { fs.writeFileSync(PAMIEC, JSON.stringify(nowa)); } catch { /* bez pamięci podręcznej */ }
  for (const rel of Object.keys(wyjatki)) if (!fs.existsSync(path.join(korzen, rel))) naruszenia.push({ plik: rel, tekst: "wyjątek w wyjatki.json dla nieistniejącego pliku — usuń wpis" });
  return { sprawdzone, naruszenia };
}

// ───────────── samotest: reguła musi wykrywać typowe przypadki (inaczej strażnik zgłasza zepsuty skaner) ─────────────
function png(w: number, h: number, piksel: (x: number, y: number) => [number, number, number, number]): Buffer {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) Buffer.from(piksel(x, y)).copy(raw, y * (w * 4 + 1) + 1 + x * 4);
  const kawal = (typ: string, d: Buffer) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(typ, 4, "latin1"); d.copy(b, 8); return b; };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), kawal("IHDR", ihdr), kawal("IDAT", zlib.deflateSync(raw)), kawal("IEND", Buffer.alloc(0))]);
}
export const SAMOTEST_TLA_MIN = 6;
export function samotestTla(): number {
  let ok = 0;
  const tarcza = (x: number, y: number) => (x - 32) ** 2 + (y - 32) ** 2 < 28 ** 2;
  if (wadaTla(dekoduj(png(64, 64, () => [255, 255, 255, 255]))) === "BRAK_ALFY") ok++;                                         // biały kwadrat
  if (wadaTla(dekoduj(png(64, 64, (x, y) => tarcza(x, y) ? [200, 0, 0, 255] : [255, 255, 255, 255]))) === "BRAK_ALFY") ok++;  // herb na białym tle
  if (wadaTla(dekoduj(png(64, 64, (x, y) => tarcza(x, y) ? [200, 0, 0, 255] : [0, 0, 0, 0]))) === null) ok++;                   // herb wycięty
  const kafel = (x: number, y: number): [number, number, number, number] => (x < 2 || y < 2) && x + y < 3 ? [0, 0, 0, 0] : tarcza(x, y) ? [200, 0, 0, 255] : [20, 40, 120, 255];
  if (wadaTla(dekoduj(png(64, 64, kafel))) !== null) ok++;                                                                       // granatowy kafelek, 1 róg przezroczysty
  if (sprawdzTekstTla("src/ui/X.tsx", `<View style={{ padding: 4, backgroundColor: "#fff", borderRadius: 8 }}><Herb klub={k} rozmiar={30} /></View>`).length === 1) ok++;
  if (sprawdzTekstTla("src/ui/X.tsx", `<View style={{ width: 40, alignItems: "center" }}><LogoLigi nazwa={n} plakietka /></View>`).length === 0) ok++;
  return ok;
}

export function sprawdzTlaHerbow(korzen: string): { sprawdzone: number; naruszenia: NaruszenieTla[] } {
  const pl = sprawdzPlikiTla(korzen);
  return { sprawdzone: pl.sprawdzone, naruszenia: [...sprawdzKodTla(korzen), ...pl.naruszenia] };
}

if (require.main === module) {
  const t0 = Date.now();
  const st = samotestTla(); console.log(`samotest: ${st}/${SAMOTEST_TLA_MIN}`); if (st < SAMOTEST_TLA_MIN) process.exit(2);
  const w = sprawdzTlaHerbow(path.join(__dirname, "../.."));
  for (const x of w.naruszenia) console.log(`BŁĄD ${x.plik}${x.linia ? ":" + x.linia : ""} ${x.tekst}`);
  console.log(`plików PNG: ${w.sprawdzone}; naruszeń: ${w.naruszenia.length} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  process.exit(w.naruszenia.length ? 1 : 0);
}
