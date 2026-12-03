// Tester herbów przy klubach z NAZWY (transfery, historia kariery, rynek, wypożyczenia, kadry rywali europejskich).
// Przechodzi po każdym wierszu z nazwą klubu: dane startowe (rejestr transferów „przed startem gry”, kariery wszystkich
// zawodników świata, historie trenerów, kadry i kariery klubów europejskich) oraz świat po zasymulowaniu okien
// transferowych (lato + zima, opcjonalnie kolejne sezony) — i sprawdza, co pokaże ui/HerbKlubuNazwa.tsx.
//   npx tsx scripts/herby-transferow/tester.ts [--sezony 1] [--bez-symulacji] [--lista] [--json plik] [--braki plik]
// Wynik: liczba wierszy wg źródła herbu; „BEZ HERBU” = typ „nieznany” (emblemat z samej nazwy, bez prawdziwych barw).
// Kod wyjścia 1, gdy jest choć jeden wiersz bez herbu (bramka wydania: scripts/straznik/bramka.sh).
import "../herby-brakujace/png";
import "../../src/data/sciezki";
import { writeFileSync } from "fs";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { wpisyTransferow, zasiejRejestr } from "../../src/engine/rejestrTransferow";
import { stanRynku } from "../../src/engine/generatorRynku";
import { TRENERZY } from "../../src/data/trenerzy";
import { HISTORIA } from "../../src/data/kluby-europejskie/historia";
import { SZCZEGOLY } from "../../src/data/kluby-europejskie/szczegoly";
import { herbDlaNazwy, rodzajBrakuZTypu, type ZrodloHerbu } from "../../src/ui/herbKlubuNazwa";
import type { StanGry } from "../../src/engine/types";

console.log = ((o) => (...a: unknown[]) => { if (typeof a[0] === "string" && a[0].startsWith("§")) o(String(a[0]).slice(1), ...a.slice(1)); })(console.log);
console.warn = () => {}; console.info = () => {};
const out = (t = "") => console.log("§" + t);
const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const SEZONY = Number(arg("--sezony") ?? 1), SYM = !process.argv.includes("--bez-symulacji"), LISTA = process.argv.includes("--lista");

type Kat = ZrodloHerbu["typ"] | "barwyPL";
const kat = (h: ZrodloHerbu): Kat => (h.typ === "barwy" && !h.zagraniczny ? "barwyPL" : h.typ);
interface Zbior { wiersze: number; kat: Record<string, number>; braki: Map<string, number>; plBezPliku: Map<string, number> }
const nowy = (): Zbior => ({ wiersze: 0, kat: {}, braki: new Map(), plBezPliku: new Map() });
function licz(z: Zbior, s: Pick<StanGry, "kluby"> | undefined, nazwa: string | undefined, brak: Parameters<typeof herbDlaNazwy>[2] = "bezKlubu") {
  const h = herbDlaNazwy(s, nazwa, brak); const k = kat(h);
  z.wiersze++; z.kat[k] = (z.kat[k] ?? 0) + 1;
  if (h.typ === "nieznany") z.braki.set(nazwa!, (z.braki.get(nazwa!) ?? 0) + 1);
  if (k === "barwyPL") z.plBezPliku.set(nazwa!, (z.plBezPliku.get(nazwa!) ?? 0) + 1);
}
function raport(tytul: string, z: Zbior) {
  const k = z.kat;
  out(`\n=== ${tytul} ===`);
  out(`wierszy ${z.wiersze} · klub świata ${k.klub ?? 0} · plik herbu ${k.plik ?? 0} · emblemat w barwach (zagr./spoza świata) ${k.barwy ?? 0} · emblemat w barwach (PL bez pliku) ${k.barwyPL ?? 0} · ikona bez klubu ${k.bez ?? 0} · BEZ HERBU ${k.nieznany ?? 0} (${z.braki.size} nazw)`);
  if (z.braki.size) out(`  bez herbu: ${[...z.braki].sort((a, b) => b[1] - a[1]).slice(0, LISTA ? 1e9 : 40).map(([n, c]) => `${n}${c > 1 ? ` ×${c}` : ""}`).join(" · ")}`);
  if (LISTA && z.plBezPliku.size) out(`  PL bez pliku herbu: ${[...z.plBezPliku].sort((a, b) => b[1] - a[1]).map(([n, c]) => `${n}${c > 1 ? ` ×${c}` : ""}`).join(" · ")}`);
}

const s: StanGry = nowaGra("Tester"); zasiejRejestr(s);
const wszystkieBraki = new Map<string, number>();
const zbierz = (z: Zbior) => { for (const [n, c] of z.braki) wszystkieBraki.set(n, (wszystkieBraki.get(n) ?? 0) + c); };

// ——— dane startowe ———
const rej0 = nowy();
for (const w of wpisyTransferow(s)) { licz(rej0, s, w.od, rodzajBrakuZTypu(w.t, "in")); licz(rej0, s, w.do, rodzajBrakuZTypu(w.t, "out")); }
raport("START: rejestr transferów (Historia transferów klubu)", rej0); zbierz(rej0);
const kar0 = nowy();
for (const z of Object.values(s.zawodnicy)) for (const k of z.kariera ?? []) licz(kar0, s, k.klub);
raport("START: historia kariery zawodników (profil zawodnika)", kar0); zbierz(kar0);
const tr = nowy();
for (const t of Object.values(TRENERZY)) for (const h of t.historia ?? []) licz(tr, s, h.klub);
raport("Historia trenerów (profil trenera, oferty pracy)", tr); zbierz(tr);
const eu = nowy();
for (const h of Object.values(HISTORIA)) for (const w of h.h) licz(eu, s, w[0]);
for (const d of Object.values(SZCZEGOLY)) for (const u of Object.values(d.uwagiKadry ?? {})) if (u.wypozyczonyZ) licz(eu, s, u.wypozyczonyZ);
raport("Kluby europejskie: kariery zawodników i wypożyczenia (podgląd rywala)", eu); zbierz(eu);

// ——— symulacja okien ———
if (SYM) {
  rozpocznijKariere(s, s.ligi[0].kluby[4]);
  const n0 = wpisyTransferow(s).length; const t0 = Date.now();
  for (let n = 0; n < SEZONY; n++) {
    let dni = 0;
    while (!s.koniecSezonu && !s.zwolniony && dni++ < 900) { ustawAutoBadania(s, true); s.zarzad = Math.max(s.zarzad, 70); dalejDzien(s); }
    if (n < SEZONY - 1 || SEZONY === 1) nowySezon(s); // nowy sezon = letnie okno (końce umów, Bosman, akademia, awanse)
  }
  const rej1 = nowy();
  for (const w of wpisyTransferow(s).slice(n0)) { licz(rej1, s, w.od, rodzajBrakuZTypu(w.t, "in")); licz(rej1, s, w.do, rodzajBrakuZTypu(w.t, "out")); }
  for (const x of stanRynku(s).zagr ?? []) { licz(rej1, s, x.od); licz(rej1, s, x.do); }
  raport(`PO SYMULACJI (${SEZONY} sez., ${((Date.now() - t0) / 1000).toFixed(0)} s): nowe ruchy w rejestrze i rynek zagraniczny`, rej1); zbierz(rej1);
  const kar1 = nowy();
  for (const z of Object.values(s.zawodnicy)) for (const k of z.kariera ?? []) licz(kar1, s, k.klub);
  raport("PO SYMULACJI: historia kariery zawodników", kar1); zbierz(kar1);
}

out(`\nRAZEM wierszy bez herbu: ${[...wszystkieBraki.values()].reduce((a, b) => a + b, 0)} (${wszystkieBraki.size} nazw)`);
const plik = arg("--braki"); if (plik) writeFileSync(plik, JSON.stringify([...wszystkieBraki.keys()], null, 1));
const js = arg("--json"); if (js) writeFileSync(js, JSON.stringify({ braki: Object.fromEntries(wszystkieBraki) }, null, 1));
process.exit(wszystkieBraki.size ? 1 : 0);
