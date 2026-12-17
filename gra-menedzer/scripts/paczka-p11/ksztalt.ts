// Paczka P11 (pkt 42c) — kształt twarzy „analizą przez syntezę”: proporcje twarzy (szczęka, podbródek, policzki, skronie, nos,
// usta, oczy, brwi, długość twarzy) mierzone tym samym detektorem na zdjęciu-wzorze i na renderze NASZEJ głowy z parametrami
// osoby. Różnica (w odchyleniach standardowych populacji zdjęć) = błąd dopasowania. Morfy poprawiane metodą Gaussa–Newtona
// (macierz wrażliwości z renderów), aż render ma te same proporcje co zdjęcie. Wynik: liczby (p11_cache/ksztalt.json) —
// do gry trafiają tylko parametry (twarze.ts → src/data/twarzeRealne.ts).
//   npx tsx scripts/paczka-p11/ksztalt.ts [--jakobian] [--tylko id1,id2] [--iter 2]
import fs from "node:fs";
import path from "node:path";
import { haszDna, dnaOsoby } from "../../src/engine/dna";
import { dekoduj, normNazwy } from "../../src/data/twarzeRealne";
import { zakresMorfu } from "../../src/ui/three/twarzParametry";
import { rozwiazSPD } from "../../src/engine/skanerTwarzy/algebra";
import { dopasuj, indeksOsobGry, sedziowiePzpn, wczytajKatalog, wiekNaZdjeciu } from "../paczka-p8/osoby";
import { ZAKRESY_DODATKOWE } from "../paczka-p8/korekta";
import { KAT, P11, PLIK_PUNKTOW, NAZWY_PROPORCJI, proporcje, punktyZapisu, type ZapisPunktow } from "./wspolne";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
type Det = { punkty: number[]; mimika: Record<string, number> } | null;
export const PLIK_KSZTALTU = path.join(P11, "ksztalt.json");
const PLIK_J = path.join(P11, "jakobian.json");

/** Morfy dopasowywane do proporcji (te, które punkty twarzy en face widzą). */
export const MORFY_P11 = ["glowa_szer", "glowa_dl", "glowa_kwadr", "glowa_okr", "szczeka", "broda_szer", "broda_dl", "kosci_pol", "policzki", "pol_zapad", "skronie",
  "nos_dl", "nos_szer", "nos_skrzydla", "usta_szer", "usta_gorna", "usta_dolna", "oczy_rozstaw", "oczy_wiel", "brwi_wys", "czolo_wys", "tusza", "chudy"] as const;
const zakres = (m: string): [number, number] => (ZAKRESY_DODATKOWE[m] ?? zakresMorfu(m) ?? [-0.6, 0.8]);
/** Proporcje zależne od ust/żuchwy — przy otwartych ustach lub uśmiechu na zdjęciu pomijane. */
const OD_UST = new Set(["dl_twarzy", "broda_dl", "usta_wys", "zuchwa_dol", "broda_szer"]), OD_USMIECHU = new Set(["usta_szer", "policzki", "usta_wys"]);
const WIDOK = { obrot: 0, pochylenie: 0, rozmiar: 640 };

function wektor(p: ArrayLike<number>): number[] { const r = proporcje(p); return NAZWY_PROPORCJI.map((n) => r[n]); }

export interface WynikKsztaltu { przed: number; po: number; m: Record<string, number>; maska: number[] }

async function main() {
  const { otworz } = await import("../latka1171/przegladarka");
  const zap = JSON.parse(fs.readFileSync(PLIK_PUNKTOW, "utf8")) as Record<string, ZapisPunktow>;
  // rozrzut proporcji na zdjęciach (en face) — jednostka błędu
  const fot = Object.entries(zap).filter(([, z]) => z.ok && Math.abs(z.yaw ?? 1) <= 0.35).map(([id, z]) => [id, wektor(punktyZapisu(z))] as const);
  const sd = NAZWY_PROPORCJI.map((_, j) => { const xs = fot.map(([, v]) => v[j]); const mu = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.sqrt(xs.reduce((a, b) => a + (b - mu) ** 2, 0) / xs.length) || 1; });
  const p = await otworz(); await p.wywolaj("przygotuj");
  const render = async (os: object, v: Record<string, number>): Promise<number[] | null> => {
    const u = await p.wywolaj<string | null>("renderuj", os, v, WIDOK); if (!u) return null;
    const d = await p.wywolaj<Det>("wykryj", u); return d ? wektor(d.punkty) : null;
  };
  try {
    // ——— macierz wrażliwości: proporcje / morf (różnice skończone na kilku głowach) ———
    let J: number[][];
    if (process.argv.includes("--jakobian") || !fs.existsSync(PLIK_J)) {
      const sumy = MORFY_P11.map(() => NAZWY_PROPORCJI.map(() => 0)); let n = 0;
      for (const [i, wiek] of [[1, 24], [2, 30], [3, 45]] as const) {
        const os = { dna: haszDna(`p11-j:${i}`), seed: `p11j${i}`, wiek, rola: "zawodnik", realna: false, kraj: "Polska" };
        const baza: Record<string, number> = { fryzura: 2, zarost: 0, kolorWlosow: 1, karnacja: 1.5 };
        for (const m of MORFY_P11) baza["m_" + m] = 0;
        const r0 = await render(os, baza); if (!r0) continue; n++;
        for (const [a, m] of MORFY_P11.entries()) {
          const h = Math.min(0.5, zakres(m)[1] * 0.8);
          const r1 = await render(os, { ...baza, ["m_" + m]: h });
          if (r1) NAZWY_PROPORCJI.forEach((_, j) => { sumy[a][j] += (r1[j] - r0[j]) / h / sd[j]; });
        }
      }
      J = sumy.map((r) => r.map((x) => x / Math.max(1, n)));
      fs.writeFileSync(PLIK_J, JSON.stringify({ morfy: MORFY_P11, proporcje: NAZWY_PROPORCJI, sd, J }));
      for (const [a, m] of MORFY_P11.entries()) console.log(m.padEnd(13), J[a].map((x) => x.toFixed(1).padStart(5)).join(""));
    } else J = (JSON.parse(fs.readFileSync(PLIK_J, "utf8")) as { J: number[][] }).J;
    if (process.argv.includes("--jakobian")) return;

    // ——— dopasowanie osób ———
    const kat = wczytajKatalog(KAT); const ix = indeksOsobGry(), sedz = sedziowiePzpn();
    const zrodlo = fs.readFileSync(path.join(__dirname, "../../src/data/twarzeRealne.ts"), "utf8");
    const kody: Record<string, string> = Object.fromEntries([...zrodlo.matchAll(/"([^"]+)":\s*"([0-9a-z]+)"/g)].map((m) => [m[1], m[2]]));
    const tylko = arg("--tylko")?.split(","); const LAM = +(arg("--lam") ?? 0.6);
    const START = arg("--start") ? (JSON.parse(fs.readFileSync(arg("--start")!, "utf8")) as Record<string, Record<string, number>>) : null; const ITER = +(arg("--iter") ?? 2);
    const WY = arg("--wyjscie") ?? PLIK_KSZTALTU;
    const wyn: Record<string, WynikKsztaltu> = fs.existsSync(WY) && !process.argv.includes("--od-nowa") ? JSON.parse(fs.readFileSync(WY, "utf8")) : {};
    // osoby do dopasowania + render z parametrami startowymi (pamięć: p11_cache/start.json — t: zdjęcie, r0: render startowy)
    type Os = { id: string; os: object; v0: Record<string, number>; t: number[]; maska: number[] };
    const lista: Os[] = []; const kodOsoby = new Map<string, string>();
    for (const k of kat) {
      if (tylko && !tylko.includes(k.id)) continue;
      const z = zap[k.id]; const d = dopasuj(k, ix, sedz); if (!z?.ok || d.rodzaj === "pomin" || Math.abs(z.yaw ?? 1) > 0.35) continue;
      const sedzia = d.rodzaj === "sedzia"; const dnaS = sedzia ? dnaOsoby("sedzia", `${k.imie} ${k.nazwisko}|centralny`) : 0;
      const kod = kody[sedzia ? String(dnaS) : d.klucz]; if (!kod) continue;
      // --start <json>: parametry początkowe (np. dane sprzed P11: { klucz | "dna:<dna>": parametry }) — pomiar „przed” na stałej bazie
      const v0 = START ? START[sedzia ? `dna:${dnaS}` : d.klucz] : dekoduj(kod); if (!v0 || v0.m_szczeka == null) continue; // tylko kolory (głowa obrócona) — kształt z DNA
      const os = { dna: sedzia ? dnaS : haszDna(`p8:${k.imie}|${k.nazwisko}`), seed: `${k.imie} ${k.nazwisko}`, wiek: wiekNaZdjeciu(k), rola: sedzia ? "sedzia" : k.id.startsWith("st-") ? "trener" : "zawodnik", realna: false, kraj: "Polska" };
      const mim = z.mim ?? {};
      const maska = NAZWY_PROPORCJI.map((nm) => ((mim.jawOpen ?? 0) > 0.12 && OD_UST.has(nm)) || ((mim.mouthSmileLeft ?? 0) + (mim.mouthSmileRight ?? 0) > 0.5 && OD_USMIECHU.has(nm)) ? 0 : 1);
      lista.push({ id: k.id, os, v0, t: wektor(punktyZapisu(z)), maska }); kodOsoby.set(k.id, kod);
    }
    const PLIK_STARTU = path.join(P11, "start.json");
    const start: Record<string, { r0: number[]; klucz: string }> = fs.existsSync(PLIK_STARTU) ? JSON.parse(fs.readFileSync(PLIK_STARTU, "utf8")) : {};
    const kluczStartu = (o: Os) => JSON.stringify(NAZWY_PROPORCJI.length) + JSON.stringify(MORFY_P11.map((m) => o.v0["m_" + m] ?? 0));
    let n = 0;
    for (const o of lista) if (start[o.id]?.klucz !== kluczStartu(o)) { const r0 = await render(o.os, o.v0); if (r0) start[o.id] = { r0, klucz: kluczStartu(o) }; if (++n % 50 === 0) console.log(`  start: ${n}`); }
    fs.writeFileSync(PLIK_STARTU, JSON.stringify(start));
    // stałe przesunięcie zdjęcie − render (średnia po wszystkich osobach): różnica między prawdziwymi twarzami i modelem głowy
    // (perspektywa, obiektyw, budowa siatki) — wspólna dla wszystkich, więc to NIE cecha osoby: dopasowujemy odchylenia od niej
    const wsz = Object.entries(start).filter(([id]) => zap[id]?.ok);
    const off = NAZWY_PROPORCJI.map((_, j) => wsz.reduce((a, [id, s]) => a + (wektor(punktyZapisu(zap[id]))[j] - s.r0[j]), 0) / Math.max(1, wsz.length));
    if (!tylko) fs.writeFileSync(path.join(P11, "przesuniecie.json"), JSON.stringify(off));
    if (process.argv.includes("--ocena")) {
      // ocena końcowa: render z parametrami, które są TERAZ w danych gry (po P11 i przeglądzie ręcznym), wobec startu (--start)
      const bl: [number, number][] = []; const per: Record<string, [number, number]> = {};
      for (const o of lista) {
        const r0 = start[o.id]?.r0; const kod = kodOsoby.get(o.id); if (!r0 || !kod) continue;
        const r1 = await render(o.os, dekoduj(kod)); if (!r1) continue;
        const t = o.t.map((x, j) => x - off[j]);
        const blad = (r: number[]) => { let s = 0, c = 0; r.forEach((x, j) => { if (o.maska[j]) { s += Math.abs((t[j] - x) / sd[j]); c++; } }); return c ? s / c : 0; };
        bl.push([blad(r0), blad(r1)]); per[o.id] = [Math.round(blad(r0) * 1000) / 1000, Math.round(blad(r1) * 1000) / 1000];
      }
      const sr = (i: 0 | 1) => bl.reduce((a, x) => a + x[i], 0) / Math.max(1, bl.length);
      fs.writeFileSync(path.join(P11, "ocena-ksztaltu.json"), JSON.stringify({ n: bl.length, przed: sr(0), po: sr(1), osoby: per }));
      console.log(`OCENA (dane gry): ${bl.length} osób, błąd proporcji śr. |z|: przed (P8) ${sr(0).toFixed(3)} → po (P11) ${sr(1).toFixed(3)}; lepiej u ${bl.filter((x) => x[1] < x[0]).length}`);
      return;
    }
    n = 0;
    for (const o of lista) {
      if (!tylko && wyn[o.id] && !process.argv.includes("--od-nowa")) continue;
      const r0 = start[o.id]?.r0; if (!r0) continue;
      const t = o.t.map((x, j) => x - off[j]), maska = o.maska;
      const blad = (r: number[]) => { let s = 0, c = 0; r.forEach((x, j) => { if (maska[j]) { s += Math.abs((t[j] - x) / sd[j]); c++; } }); return c ? s / c : 0; };
      let v = { ...o.v0 }, r = r0; const e0 = blad(r0); let e = e0;
      for (let it = 0; it < ITER; it++) {
        // Gauss–Newton z regularyzacją (ridge): min |W(JᵀΔ − (t − r))|² + λ|Δ|²
        const M = MORFY_P11.length, H = new Float64Array(M * M), g = new Float64Array(M);
        for (let a = 0; a < M; a++) {
          for (let j = 0; j < t.length; j++) if (maska[j]) g[a] += J[a][j] * ((t[j] - r[j]) / sd[j]);
          for (let b = 0; b < M; b++) for (let j = 0; j < t.length; j++) if (maska[j]) H[a * M + b] += J[a][j] * J[b][j];
          H[a * M + a] += LAM;
        }
        const dl = rozwiazSPD(H, g, M); if (!dl) break;
        const v1 = { ...v };
        MORFY_P11.forEach((m, a) => { const [lo, hi] = zakres(m); v1["m_" + m] = Math.round(Math.max(lo, Math.min(hi, (v["m_" + m] ?? 0) + dl[a])) * 100) / 100; });
        const r1 = await render(o.os, v1); if (!r1) break;
        const e1 = blad(r1);
        if (e1 < e) { v = v1; r = r1; e = e1; } else break;
      }
      wyn[o.id] = { przed: Math.round(e0 * 1000) / 1000, po: Math.round(e * 1000) / 1000, m: Object.fromEntries(MORFY_P11.map((m) => ["m_" + m, v["m_" + m] ?? 0])), maska };
      if (++n % 20 === 0) { fs.writeFileSync(WY, JSON.stringify(wyn)); const w = Object.values(wyn); console.log(`  ${n}: błąd średnio ${(w.reduce((a, x) => a + x.przed, 0) / w.length).toFixed(3)} → ${(w.reduce((a, x) => a + x.po, 0) / w.length).toFixed(3)}`); }
    }
    fs.writeFileSync(WY, JSON.stringify(wyn));
    const w = Object.values(wyn);
    console.log(`osób: ${w.length}; błąd dopasowania proporcji (śr. |z|): przed ${(w.reduce((a, x) => a + x.przed, 0) / w.length).toFixed(3)} → po ${(w.reduce((a, x) => a + x.po, 0) / w.length).toFixed(3)}`);
  } finally { await p.zamknij(); }
}
if (require.main === module) void main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
void normNazwy;
