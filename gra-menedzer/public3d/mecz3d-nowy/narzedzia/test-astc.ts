// npx tsx public3d/mecz3d-nowy/narzedzia/test-astc.ts (z folderu gra-menedzer) — kompresja obrazów na karcie, bez przeglądarki: bloki zapisane przez kartę (narzedzia/probka-astc.mjs) czyta
// dekoder napisany wg specyfikacji (Khronos Data Format 1.3, rozdz. 23 „ASTC”: tryb bloku, końce barw, wagi, interpolacja 16-bitowa) i porównuje ze wzorcem; te same bloki przeczytane niezależnym dekoderem leżą w próbce.
import "../../../scripts/naszywki-meczu/atrapaRN";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
let bl = 0, n = 0; const ok = (w: boolean, t: string) => { n++; if (!w) bl++; console.log(`${w ? "✓" : "✗"} ${t}`); };

const bit = (b: Uint8Array, i: number) => (b[i >> 3] >> (i & 7)) & 1, bity = (b: Uint8Array, od: number, ile: number) => { let v = 0; for (let i = 0; i < ile; i++) v |= bit(b, od + i) << i; return v; };
/** Jeden blok 4 × 4 → 16 pikseli RGBA (0–255). Tylko to, czego używa koder: jedna partycja, wagi zapisane samymi bitami, końce RGB (8) i RGBA (12) — o wszystkim decydują pola bloku, nie wiedza o koderze. */
export function dekodujBlok(b: Uint8Array, srgb: boolean): number[][] {
  const m = bity(b, 0, 11); if ((m & 0x1ff) === 0x1fc) throw new Error("blok jednobarwny"); if (!(m & 3)) throw new Error("tryb spoza tabeli"); // tabela trybów 2D, gdy bity 0–1 ≠ 00: R = b4 b1 b0, bity 2–3 wybierają układ, A = b6 b5, B = b8 b7, H = b9, D = b10
  const R = ((m & 3) << 1) | ((m >> 4) & 1), A = (m >> 5) & 3, B = (m >> 7) & 3, H = (m >> 9) & 1, D = (m >> 10) & 1, uk = (m >> 2) & 3, [w, h] = uk === 0 ? [B + 4, A + 2] : uk === 1 ? [B + 8, A + 2] : uk === 2 ? [A + 2, B + 8] : B & 2 ? [(B & 1) + 2, A + 2] : [A + 2, (B & 1) + 6];
  const bitow = ({ 2: 1, 4: 2, 7: 3 } as Record<number, number>)[H ? -1 : R]; if (!bitow || D || w !== 4 || h !== 4) throw new Error(`wagi: siatka ${w}×${h}, zakres R${R} H${H} D${D}`); // R 2, 4, 7 przy H = 0: 2, 4 i 8 stopni
  if (bity(b, 11, 2)) throw new Error("więcej partycji"); const cem = bity(b, 13, 4), ile = ({ 8: 6, 12: 8 } as Record<number, number>)[cem]; if (!ile) throw new Error(`końce ${cem}`);
  if (Math.floor((128 - 17 - 16 * bitow) / ile) < 8) throw new Error("końce mają mniej niż 8 bitów"); // zakres końców wynika z wolnego miejsca: największy, który się mieści
  const v = Array.from({ length: ile }, (_, i) => bity(b, 17 + 8 * i, 8)); let e0 = [v[0], v[2], v[4], ile === 8 ? v[6] : 255], e1 = [v[1], v[3], v[5], ile === 8 ? v[7] : 255];
  if (v[1] + v[3] + v[5] < v[0] + v[2] + v[4]) { const s = ([r, g, x, a]: number[]) => [(r + x) >> 1, (g + x) >> 1, x, a]; [e0, e1] = [s(e1), s(e0)]; } // „niebieski skrót”
  return Array.from({ length: 16 }, (_, i) => { let q = 0; for (let j = 0; j < bitow; j++) q |= bit(b, 127 - (bitow * i + j)) << j; let u = 0; for (let k = 6 - bitow; k > -bitow; k -= bitow) u |= k >= 0 ? q << k : q >> -k; if (u > 32) u++; // waga powielona do 6 bitów, 0–64
    return e0.map((c0, k) => { const r = (c: number) => (srgb && k < 3 ? (c << 8) | 0x80 : (c << 8) | c), x = (r(c0) * (64 - u) + r(e1[k]) * u + 32) >> 6; return srgb && k < 3 ? x >> 8 : Math.round((x / 65535) * 255); }); });
}
const obraz = (d: Uint8Array, W: number, H: number, srgb: boolean) => { const o = new Uint8Array(W * H * 4); for (let i = 0; i < d.length / 16; i++) { const p = dekodujBlok(d.subarray(i * 16, i * 16 + 16), srgb), x = (i % (W / 4)) * 4, y = Math.floor(i / (W / 4)) * 4; p.forEach((c, k) => o.set(c, ((y + (k >> 2)) * W + x + (k & 3)) * 4)); } return o; };
const roznica = (a: ArrayLike<number>, b: ArrayLike<number>) => { let s = 0, m = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); s += d; if (d > m) m = d; } return { sr: s / a.length, max: m }; };

(async () => {
  const K = await import("../../../src/ui/jakosc4k/kompresjaNaKarcie"), { W, H } = K.PROBA, P = JSON.parse(fs.readFileSync(path.join(path.dirname(process.argv[1]), "probka-astc.json"), "utf8")) as { skrot: string; srgb: string; liniowa: string; srgbNiezalezny: string; liniowaNiezalezny: string };
  ok(P.skrot === K.skrotKodera(), `próbka pochodzi z obecnego kodera (${P.skrot} = ${K.skrotKodera()})`); const w0 = K.wzorzecProby(), wz = new Uint8Array(w0.length); for (let y = 0; y < H; y++) wz.set(w0.subarray(y * W * 4, (y + 1) * W * 4), (H - 1 - y) * W * 4); // na karcie obraz z płótna leży od dołu
  for (const [nazwa, srgb] of [["srgb", true], ["liniowa", false]] as const) {
    const d = new Uint8Array(Buffer.from(P[nazwa], "base64")), o = obraz(d, W, H, srgb), r = roznica(o, wz), nz = roznica(o, zlib.inflateSync(Buffer.from(P[`${nazwa}Niezalezny`], "base64")));
    ok(d.length === (W / 4) * (H / 4) * 16 && K.poprawneBloki(new Uint32Array(d.buffer.slice(0))), `${nazwa}: ${d.length / 16} bloków, każdy w jednym z dwóch trybów`);
    ok(nz.max <= 1, `${nazwa}: dekoder wg specyfikacji = dekoder niezależny (największa różnica ${nz.max})`);
    ok(r.sr <= K.PROG_PROBY.srednia / 2 && r.max <= K.PROG_PROBY.najwieksza, `${nazwa}: od wzorca średnio ${r.sr.toFixed(2)}, najwięcej ${r.max} (granice próby na karcie ${K.PROG_PROBY.srednia} i ${K.PROG_PROBY.najwieksza})`);
    // próba na karcie musi wyłapać typowe usterki: każda daje różnicę ponad granicę
    const zla = (t: string, q: Uint8Array) => { const z = roznica(q, wz); ok(z.sr > K.PROG_PROBY.srednia || z.max > K.PROG_PROBY.najwieksza, `${nazwa}: usterka „${t}” wykryta (średnio ${z.sr.toFixed(1)}, najwięcej ${z.max})`); };
    const bloki = (f: (b: Uint8Array) => void) => { const q = d.slice(); for (let i = 0; i < q.length; i += 16) f(q.subarray(i, i + 16)); return obraz(q, W, H, srgb); };
    zla("obraz do góry nogami", Uint8Array.from({ length: o.length }, (_, i) => o[(H - 1 - Math.floor(i / (W * 4))) * W * 4 + (i % (W * 4))])); zla("wagi zapisane od złej strony", bloki((b) => { const k = b.slice(12); for (let i = 0; i < 4; i++) b[12 + i] = k[3 - i]; }));
    zla("zamienione końce barw", bloki((b) => { let t = 0; for (let k = 0; k < 6; k += 2) { t = bity(b, 17 + 8 * k, 8); for (let j = 0; j < 8; j++) for (const [a, v] of [[17 + 8 * k + j, bit(b, 17 + 8 * (k + 1) + j)], [17 + 8 * (k + 1) + j, (t >> j) & 1]]) b[a >> 3] = (b[a >> 3] & ~(1 << (a & 7))) | (v << (a & 7)); } }));
    if (srgb) zla("barwy odczytane jako liniowe", Uint8Array.from(o, (v, i) => ((i & 3) === 3 ? v : Math.round(255 * Math.pow(v / 255, 2.2)))));
  }
  ok(!K.poprawneBloki(new Uint32Array(64)) && !K.poprawneBloki(new Uint32Array(0)), "pusty odczyt (utrata karty) odrzucony"); { const d = new Uint32Array(Buffer.from(P.srgb, "base64").buffer.slice(0, 0)); void d; const q = new Uint8Array(Buffer.from(P.srgb, "base64")); q.fill(0, q.length - 16); ok(!K.poprawneBloki(new Uint32Array(q.buffer)), "odczyt urwany na ostatnim bloku odrzucony"); }
  console.log(`${n - bl}/${n}`); process.exit(bl ? 1 : 0);
})();
