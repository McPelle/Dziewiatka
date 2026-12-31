// 1.2b: dziesięć sezonów prawdziwej kariery bez powtórzonej twarzy. Silnik gry gra dzień po dniu (bot z testów gry podejmuje decyzje), a po każdym sezonie zbieramy wszystkie osoby świata:
// zawodników wszystkich klubów, juniorów, trenerów, wolnych trenerów, sztab (także wolny i poza piramidą), pełny personel klubu gracza i sędziów. Każda ma mieć własne DNA i twarz, której nie ma nikt inny.
//   npx tsx scripts/grafika4k/dziesiecSezonow.ts [ile sezonów = 10] [kod scenariusza]      WYNIK OK / BŁĄD
// Miara `roznica` (podobienstwo.ts): 0 — bliźniaki, ok. 1 — zupełnie inne osoby; ta sama osoba w dwóch rolach (piłkarz, potem trener) nie jest powtórką.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki)
import { startKariery } from "../testy-gry/kariera";
import { zKodu } from "../testy-gry/scenariusze";
import { Bot } from "../testy-gry/bot";
import { SCIEZKI } from "../../src/data/sciezki";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon } from "../../src/engine/sezon";
import { dnaOsoby, dnaSedziego } from "../../src/engine/dna";
import { parametryTwarzy, twarzZmierzona, wyrazistaTwarz } from "../../src/ui/three/twarzParametry";
import { doPorownania, roznica, type Osoba } from "./podobienstwo";
import type { StanGry } from "../../src/engine/types";

const log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const SEZONY = +(process.argv[2] ?? 10), kod = process.argv[3] ?? `20261231:${SCIEZKI[0].id}:1:istniejacy:kariera:3`, PROG = 0.2;
type Wpis = { rola: string; nazwa: string; wiek?: number; kraj?: string; dna: number; plec?: "M" | "K"; realna?: boolean; sezon: number };
const L = new Map<string, Wpis>(), naraz: string[] = [], zbierz = (s: StanGry, sezon: number) => {
  { const w = new Map<number, string>(); for (const z of Object.values(s.zawodnicy)) { const d = z.dna ?? dnaOsoby("zawodnik", z.id), b = w.get(d); if (b && b !== z.id) naraz.push(`${z.imie} ${z.nazwisko} [${b} i ${z.id}], sezon ${sezon}`); w.set(d, z.id); } } // dwie osoby z tym samym DNA w świecie w tej samej chwili
  const d = (rola: string, id: string, imie: string, nazwisko: string, dna: number, o: Partial<Wpis> = {}) => { const k = `${rola}:${id}`; if (!L.has(k)) L.set(k, { rola, nazwa: `${imie} ${nazwisko}`.trim(), dna: dna >>> 0, sezon, ...o }); };
  for (const z of Object.values(s.zawodnicy)) d("zawodnik", z.id, z.imie, z.nazwisko, z.dna ?? dnaOsoby("zawodnik", z.id), { wiek: z.wiek, kraj: z.kraj, realna: !!z.realny });
  for (const k of Object.values(s.kluby)) if (k.trener && k.trenerDna != null) d("trener", k.trenerId ?? k.trener, k.trener, "", k.trenerDna, { wiek: k.trenerWiek, kraj: k.trenerKraj });
  for (const t of s.trenerzyWolni ?? []) if (t.dna != null) d("trener", `${t.imie} ${t.nazwisko}${t.kraj ? `|${t.kraj}` : ""}`, t.imie, t.nazwisko, t.dna, { wiek: t.wiek, kraj: t.kraj, realna: t.real });
  for (const p of [...(s.sztabWolni ?? []), ...(s.sztabPozaPiramida ?? []), ...Object.values(s.kluby[s.mojKlub]?.sztab ?? {})] as { id?: string; imie?: string; nazwisko?: string; dna?: number; wiek?: number; kraj?: string }[]) if (p?.id && p.imie && p.nazwisko) d("sztab", p.id, p.imie, p.nazwisko, p.dna ?? dnaOsoby("sztab", p.id), { wiek: p.wiek, kraj: p.kraj });
  for (const p of s.personel?.osoby ?? []) d("sztab", p.id, p.imie, p.nazwisko, p.dna, { wiek: p.wiek, kraj: p.kraj, plec: p.plec });
  for (const [g, lista] of Object.entries(s.sedziowie ?? {})) if (Array.isArray(lista)) for (const o of lista) d("sedzia", `${o.imie} ${o.nazwisko}|${g === "region" ? o.region : "centralny"}`, o.imie, o.nazwisko, o.dna ?? dnaSedziego(o), { wiek: 38 });
};
ustawZiarno(20261231); const rz = process.hrtime.bigint(), sek = () => Number((process.hrtime.bigint() - rz) / 1000000000n);
const sc = zKodu(kod), s = startKariery(sc), bot = new Bot(sc.ziarno); zbierz(s, 0); log(`start: ${s.kluby[s.mojKlub].nazwa}, osób w świecie ${L.size}`); let wyj = 0;
for (let n = 1; n <= SEZONY; n++) { let dni = 0; while (!s.koniecSezonu && dni < 520) { try { bot.dzien(s); } catch { wyj++; } try { dalejDzien(s); } catch { wyj++; s.dzien = Math.min(6, (s.dzien ?? 0) + 1); } dni++; if (dni % 90 === 0) zbierz(s, n); } zbierz(s, n); try { bot.koniecSezonu(s); nowySezon(s); } catch { wyj++; } zbierz(s, n); log(`sezon ${n}: ${dni} dni, osób razem ${L.size} (${sek()} s)`); if (s.zwolniony) s.zwolniony = undefined as never; }
// ——— porównanie ———
const W = [...L.entries()], poDna = new Map<number, string[]>(); for (const [k, w] of W) (poDna.get(w.dna) ?? poDna.set(w.dna, []).get(w.dna)!).push(k);
const powt = [...poDna.values()].filter((g) => new Set(g.map((k) => L.get(k)!.nazwa)).size > 1);
const O: (Osoba & { nazwa: string; g: number; d: number })[] = W.map(([k, w]) => { const os = { seed: w.nazwa.replace(" ", ""), dna: w.dna, wiek: w.wiek, kraj: w.kraj, rola: w.rola as "zawodnik", plec: w.plec, ...(w.realna ? { realna: true } : {}) }, p = wyrazistaTwarz(parametryTwarzy(os), twarzZmierzona(os)); const o = doPorownania(k, p); return { ...o, w: Float64Array.from(o.w) as unknown as number[], nazwa: w.nazwa, g: p.plec === "K" ? 1 : 0, d: w.dna }; });
// szukanie najbliższej pary: sama bryła daje dolną granicę różnicy — większość par odpada po kilku cechach
const n = O.length, naj = new Float64Array(n).fill(9), prog2 = (d: number, m: number) => (d / 1.6) ** 2 * m; let minD = 9, para = "", bliskie = 0; const m = O[0].w.length, licz: [number, string][] = [];
for (let i = 0; i < n; i++) { const A = O[i], a = A.w; for (let j = i + 1; j < n; j++) { const B = O[j]; if (B.g !== A.g || B.nazwa === A.nazwa || B.d === A.d) continue; const gr = prog2(Math.max(PROG * 1.5, Math.min(naj[i], naj[j])), m), b = B.w; let q = 0, k = 0; for (; k < m; k++) { q += (a[k] - b[k]) ** 2; if (q > gr) break; } if (k < m) continue; const d = roznica(A, B); if (d < naj[i]) naj[i] = d; if (d < naj[j]) naj[j] = d; if (d < PROG) bliskie++; if (d < minD) { minD = d; para = `${A.nazwa} (${A.id.split(":")[0]}) – ${B.nazwa} (${B.id.split(":")[0]})`; } if (d < PROG * 1.5) licz.push([d, `${A.nazwa} – ${B.nazwa}`]); } }
licz.sort((x, y) => x[0] - y[0]); const role: Record<string, number> = {}; for (const w of L.values()) role[w.rola] = (role[w.rola] ?? 0) + 1; const po = new Map<number, number>(); for (const w of L.values()) po.set(w.sezon, (po.get(w.sezon) ?? 0) + 1);
log(`osób ${n}: ${Object.entries(role).map(([k, v]) => `${k} ${v}`).join(", ")}; nowych w kolejnych sezonach: ${[...po.entries()].sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}: ${v}`).join(", ")}`);
log(`powtórzone DNA w tej samej chwili: ${new Set(naraz).size}${naraz.length ? " " + [...new Set(naraz)].slice(0, 5).join("; ") : ""}`);
// klub-gość Pucharu Polski (spoza piramidy) znika po sezonie i po latach wraca z tymi samymi ludźmi (generatorPucharow/kadry: stałe DNA), pod nowym numerem, a gra nadaje im czasem nowe imię
log(`te same osoby po latach (goście Pucharu Polski wracają): ${powt.length}${powt.length ? ", np. " + powt.slice(0, 3).map((g) => g.map((k) => `${L.get(k)!.nazwa} (sezon ${L.get(k)!.sezon})`).join(" = ")).join("; ") : ""}`);
log(`najbliższa para: ${minD.toFixed(3)} (${para}); par bliższych niż ${PROG}: ${bliskie}; kolejne: ${licz.slice(1, 6).map(([d, x]) => `${x} ${d.toFixed(3)}`).join("; ")}`); if (wyj) log(`wyjątki silnika po drodze: ${wyj} (nie dotyczą twarzy)`);
const zle = naraz.length > 0 || bliskie > 0; log(zle ? "WYNIK: BŁĄD" : "WYNIK: OK"); process.exit(zle ? 1 : 0);
