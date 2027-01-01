// Układ przodu koszulki 3D (metry siatki piłkarza, przodem do +Z; lewa pierś zawodnika = +x): herb, producent, sponsor główny,
// śliniak sponsora tytularnego, znaki nad herbem, strefa kołnierza. Czysta geometria (bez DOM) — wspólna dla malowania
// (wzorStroju.malujProjekt) i testera kolizji (scripts/naszywki/tester.ts uklad). Kołnierz: kolnierz3d.ts.
import type { KrojKolnierza, ProjektStroju } from "./wzorStroju";

// ——— układ piersi: herb, producent, sponsor główny, śliniak, znaki nad herbem — JEDNO źródło dla malowania i testera kolizji ———
/** Prostokąt na przodzie koszulki (metry siatki: x — lewa pierś zawodnika = +x, y — wysokość). */
export interface ProstokatPiersi { id: string; cx: number; cy: number; w: number; h: number }
/** Przód kołnierza (kolnierz3d.ts): dolny brzeg otworu na środku, szerokość ściągacza, dół listwy z guzikami (|x| < 0,013). */
export const KOLNIERZ_PRZOD: Record<KrojKolnierza, { otwor: number; sciagacz: number; listwa?: number; polSzer: number }> = {
  okragly: { otwor: 1.586, sciagacz: 0.013, polSzer: 0.075 }, V: { otwor: 1.514, sciagacz: 0.014, polSzer: 0.075 },
  polo: { otwor: 1.586, sciagacz: 0.024, listwa: 1.505, polSzer: 0.075 }, stojka: { otwor: 1.586, sciagacz: 0.02, listwa: 1.505, polSzer: 0.075 },
  guzik: { otwor: 1.586, sciagacz: 0.013, listwa: 1.536, polSzer: 0.075 },
};
const HERB = { cx: 0.088, cy: 1.455, s: 0.085 } as const, PRODUCENT = { cx: -0.088, cy: 1.465, s: 0.045 } as const;
/** Odstęp ochronny między elementami (m) — pole ochronne znaku (Podręcznik PZPN: „pola ochronne wokół śliniaczka”). */
export const ODSTEP_PIERSI = 0.006;
const nach = (a: ProstokatPiersi, b: ProstokatPiersi, m = 0) => Math.abs(a.cx - b.cx) < (a.w + b.w) / 2 + m && Math.abs(a.cy - b.cy) < (a.h + b.h) / 2 + m;
/** Pas przez pierś (wzór „pasPiers”) na koszulce bez sponsora: środek i połowa wysokości (m). */
export const PAS_PIERSI = { y: 1.335, pol: 0.05 } as const;
/** Układ przodu koszulki — z góry na dół: kołnierz → śliniak → linia herbu i producenta (klatka) → sponsor główny.
 *  Śliniak (sponsor tytularny Betclic 1./2./3. Ligi, STS w PP/Superpucharze): Podręcznik marketingowy PZPN 1./2./3. Ligi, art. 6
 *  ust. 22 — „pod kołnierzykiem (centralnie z przodu)”, ≤ 96 cm² (np. 120 × 80 mm, 80 × 50 mm); u nas ≤ 9 cm szerokości. Zawsze NAD
 *  linią herbu i producenta: przy głębokim dekolcie (V, polo, stójka, listwa z guzikiem) herb i producent schodzą niżej (dalej na
 *  klatce), a sponsor główny — pod nimi z odstępem ≥ 1 cm. Znaki nad herbem (jubileusz, 11.11) nad herbem, obok śliniaka.
 *  Nic nie nachodzi na siebie ani na kołnierz/listwę; `kolizjePiersi` sprawdza też kolejność pionową. */
export function ukladPiersi(p: Pick<ProjektStroju, "kolnierz" | "herb" | "sponsorzy" | "naszywki" | "naszywka" | "edycja"> & { wzor?: string }, o: { /** numer z przodu (zdjęcie drużyny: 9,5 cm pod sponsorem) */ numerPrzod?: number } = {}): { elementy: ProstokatPiersi[]; sliniak?: ProstokatPiersi; nadHerbem: ProstokatPiersi[]; sponsor?: ProstokatPiersi; numer?: ProstokatPiersi; herb: { cx: number; cy: number }; producent: { cx: number; cy: number } } {
  const ed = p.edycja ?? {}, sp = p.sponsorzy ?? {}, M = ODSTEP_PIERSI;
  const el: ProstokatPiersi[] = [];
  const nzw = p.naszywki ?? { prawy: [], lewy: [], nadHerbem: [] };
  // 1) śliniak: górą ~1 cm pod ściągaczem / listwą / szpicem dekoltu V, centralnie
  let sliniak: ProstokatPiersi | undefined; let partner: ProstokatPiersi | undefined; // partner — znak na środku piersi w LINII herbu i producenta (Ekstraklasa), nie nad nią
  if (nzw.sliniak && !nzw.sliniak.liniaHerbu) {
    const prop = Math.max(0.5, nzw.sliniak.prop), yTop = brzegKolnierza(p.kolnierz, 0) - 0.01, h = Math.min(0.036, 0.09 / prop);
    sliniak = { id: "sliniak", cx: 0, cy: yTop - h / 2, w: h * prop, h };
  }
  // 2) znaki nad herbem (jubileusz, 11.11, gwiazdki, odznaka mistrza, opis finału UEFA): wymiary i x — na prawo od śliniaka (pole ochronne)
  let xL = sliniak ? sliniak.w / 2 + M : -1;
  const wymNad = nzw.nadHerbem.slice(0, 2).map((n, i, a) => {
    const prop = Math.max(0.3, n.prop), maxW = a.length > 1 ? 0.05 - M : 0.09; // pojedynczy (np. opis finału UEFA art. 34: ≤50 cm², litery ≤2 cm) — do 9 cm
    const h = Math.min(prop < 1 ? 0.03 : n.id === "uefa:final" ? 0.029 : 0.022, maxW / prop), w = h * prop; // pionowa odznaka — wyższa, żeby nie była węższa niż 1,5 cm
    const cx = Math.max(HERB.cx + i * 0.05 - (a.length > 1 ? 0.025 : 0), xL + w / 2); xL = cx + w / 2 + M;
    return { cx, w, h };
  });
  // 3) linia herbu i producenta: domyślnie środek herbu 1,455 m; niżej, gdy nad nim musi się zmieścić śliniak albo znak nad herbem pod kołnierzem
  const jub = !!ed.herbJubileuszowy, gora = jub ? 0.0627 : HERB.s / 2, dol = jub ? 0.0633 : HERB.s / 2; // wieniec: liście ±1,16 R, lata 0,98 R pod herbem
  let herbTop = Math.min(HERB.cy + gora, sliniak ? sliniak.cy - sliniak.h / 2 - M : 9);
  for (const n of wymNad) for (const x of [n.cx - n.w / 2, n.cx, n.cx + n.w / 2]) herbTop = Math.min(herbTop, brzegKolnierza(p.kolnierz, x) - M - n.h - M);
  const herbC = { cx: HERB.cx, cy: herbTop - gora };
  const herb: ProstokatPiersi = { id: jub ? "herb+wieniec" : "herb", cx: HERB.cx, cy: herbC.cy + (gora - dol) / 2, w: jub ? 0.13 : HERB.s, h: gora + dol };
  if (p.herb || jub) el.push(herb);
  const producent = { cx: PRODUCENT.cx, cy: Math.min(PRODUCENT.cy, herbC.cy + (PRODUCENT.cy - HERB.cy), (sliniak ? sliniak.cy - sliniak.h / 2 - M : 9) - PRODUCENT.s / 2) };
  if (sp.producent) el.push({ id: "producent", cx: producent.cx, cy: producent.cy, w: PRODUCENT.s, h: PRODUCENT.s });
  if (sliniak) el.push(sliniak);
  if (nzw.sliniak?.liniaHerbu) { const w = 0.07, h = w / nzw.sliniak.prop; el.push((partner = { id: "partnerLigi", cx: -0.008, cy: Math.min(producent.cy, brzegKolnierza(p.kolnierz, 0) - 0.01 - h / 2), w, h })); }
  const nadHerbem = wymNad.map((n, i): ProstokatPiersi => ({ id: `nadHerbem${i}`, cx: n.cx, cy: herbTop + M + n.h / 2, w: n.w, h: n.h }));
  el.push(...nadHerbem);
  // 4) sponsor główny: pod linią herbu i producenta, odstęp ≥ 1 cm (z wieńcem jubileuszowym — niższy pas)
  let sponsor: ProstokatPiersi | undefined;
  const dolLinii = Math.min(herb.cy - herb.h / 2, sp.producent ? producent.cy - PRODUCENT.s / 2 : 9);
  const maxCm2 = nzw.piersMaxCm2 ?? 350; // PZPN 350 cm² (art. 6 ust. 25), UEFA 200 cm² (Equipment Regulations 2026 art. 28.03), reprezentacje 0 (FIFA 12.1)
  if ((ed.piersCharytatywna ?? sp.piers) && maxCm2 > 0) {
    let w = 0.27, h = jub ? 0.09 : 0.105; const k = Math.min(1, Math.sqrt(maxCm2 / (w * h * 1e4))); w *= k; h *= k; // pole (prostokąt wpisania logo) ≤ limit rozgrywek
    const dom = (p.kolnierz === "V" ? 1.325 : 1.34) - (jub ? 0.008 : 0);
    sponsor = { id: "sponsor", cx: 0, cy: Math.min(dom, dolLinii - 0.01 - h / 2), w, h };
    el.push(sponsor);
  }
  // 5) numer z przodu: reprezentacje (FIFA 13.4.2: 10–15 cm, strefa piersi, środek) — 12 cm pod linią herbu; zdjęcie drużyny — pod sponsorem
  let numer: ProstokatPiersi | undefined;
  const hN = o.numerPrzod ?? (nzw.numerPrzod ? 0.12 : 0);
  if (hN > 0) { const gora = sponsor ? sponsor.cy - sponsor.h / 2 - 0.012 : p.wzor === "pasPiers" ? Math.min(dolLinii, PAS_PIERSI.y - PAS_PIERSI.pol) - 0.012 : dolLinii - 0.012; /* pas przez pierś bez sponsora: numer pod pasem, nie na nim (biały numer ginął na białym pasie) */ numer = { id: "numer", cx: 0, cy: gora - hN / 2, w: 0.16, h: hN }; el.push(numer); }
  return { elementy: el, sliniak: sliniak ?? partner, nadHerbem, sponsor, numer, herb: herbC, producent };
}
/** Najwyższy punkt tkaniny wolnej od kołnierza nad punktem `x` (dolny brzeg ściągacza; V — skos dekoltu; listwa z guzikami). */
export function brzegKolnierza(kroj: KrojKolnierza, x: number): number {
  const k = KOLNIERZ_PRZOD[kroj] ?? KOLNIERZ_PRZOD.okragly, ax = Math.abs(x);
  if (ax >= k.polSzer) return 1.6; // bark
  let y = (kroj === "V" ? 1.586 - 0.072 * (1 - ax / k.polSzer) : k.otwor) - k.sciagacz;
  if (k.listwa && ax < 0.013) y = Math.min(y, k.listwa);
  return y;
}
/** Kolizje elementów przodu (pary z odstępem < `m`, wejście w kołnierz/listwę, za małe znaki) — tester (scripts/naszywki/tester.ts uklad). */
export function kolizjePiersi(u: { elementy: ProstokatPiersi[] }, kroj: KrojKolnierza, m = ODSTEP_PIERSI * 0.5): string[] {
  const out: string[] = [], L = u.elementy;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (nach(L[i], L[j], m)) out.push(`${L[i].id} × ${L[j].id}`);
  for (const e of L) {
    for (let t = 0; t <= 8; t++) { const x = e.cx - e.w / 2 + (e.w * t) / 8; if (e.cy + e.h / 2 > brzegKolnierza(kroj, x) - m) { out.push(`${e.id} × kołnierz`); break; } }
    if (e.w < 0.015 || e.h < 0.008) out.push(`${e.id} za mały (${(e.w * 100).toFixed(1)}×${(e.h * 100).toFixed(1)} cm)`);
  }
  // kolejność pionowa: śliniak nad linią herbu i producenta, znaki nad herbem nad herbem, sponsor główny pod nimi
  const g = (id: string) => L.find((e) => e.id === id || e.id.startsWith(id + "+")), top = (e: ProstokatPiersi) => e.cy + e.h / 2, bot = (e: ProstokatPiersi) => e.cy - e.h / 2;
  const sl = g("sliniak"), hb = g("herb"), pr = g("producent"), spn = g("sponsor");
  for (const x of [hb, pr]) if (x) {
    if (sl && bot(sl) < top(x) + m) out.push(`kolejność: śliniak nie nad ${x.id}`);
    if (spn && top(spn) > bot(x) - m) out.push(`kolejność: sponsor nie pod ${x.id}`);
  }
  const nr = g("numer"); if (nr) for (const x of [hb, pr, spn]) if (x && top(nr) > bot(x) - m) out.push(`kolejność: numer nie pod ${x.id}`);
  for (const n of L.filter((e) => e.id.startsWith("nadHerbem"))) if (hb && bot(n) < top(hb) + m * 0.5) out.push(`kolejność: ${n.id} nie nad herbem`);
  return out;
}
