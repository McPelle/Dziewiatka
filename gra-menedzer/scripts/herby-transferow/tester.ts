// Tester herbów przy klubach z NAZWY (transfery, historia kariery, rynek, wypożyczenia, kadry rywali europejskich).
// Przechodzi po każdym wierszu z nazwą klubu: dane startowe (rejestr transferów „przed startem gry”, kariery wszystkich
// zawodników świata, baza prawdziwych karier, historie trenerów, kadry i kariery klubów europejskich) oraz świat po
// zasymulowaniu okien transferowych (lato + zima + nowy sezon) — i sprawdza, co pokaże ui/HerbKlubuNazwa.tsx.
//   npx tsx scripts/herby-transferow/tester.ts [--sezony 1] [--bez-symulacji] [--lista] [--scisle] [--braki plik.json]
// Kategorie: klub świata (Herb), plik herbu po nazwie, emblemat gry w prawdziwych barwach (kluby spoza świata), ikona
// „bez klubu/akademia/reprezentacja”, EMBLEMAT Z NAZWY (barwy nieznane — dane do uzupełnienia: pobierz.py → buduj.ts),
// DZIURA (nic do pokazania / klucz herbu bez pliku — nie może się zdarzyć).
// Kod wyjścia 1 (blokuje bramkę wydania, scripts/straznik/bramka.sh): dziura gdziekolwiek ALBO emblemat z nazwy w rejestrze
// transferów (lista „Przyszli/Odeszli” — start i po symulacji); z --scisle także w karierach i kadrach.
import "../herby-brakujace/png";
import "../../src/data/sciezki";
import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { wpisyTransferow, zasiejRejestr } from "../../src/engine/rejestrTransferow";
import { stanRynku } from "../../src/engine/generatorRynku";
import { TRENERZY } from "../../src/data/trenerzy";
import { KARIERY_REALNE } from "../../src/data/karieryRealne";
import { HISTORIA } from "../../src/data/kluby-europejskie/historia";
import { SZCZEGOLY } from "../../src/data/kluby-europejskie/szczegoly";
import { HERBY } from "../../src/data/herby";
import { herbDlaNazwy, rodzajBrakuZTypu, type ZrodloHerbu } from "../../src/ui/herbZNazwy";
import type { StanGry } from "../../src/engine/types";

console.log = ((o) => (...a: unknown[]) => { if (typeof a[0] === "string" && a[0].startsWith("§")) o(String(a[0]).slice(1), ...a.slice(1)); })(console.log);
console.warn = () => {}; console.info = () => {};
const out = (t = "") => console.log("§" + t);
const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const SEZONY = Number(arg("--sezony") ?? 1), SYM = !process.argv.includes("--bez-symulacji"), LISTA = process.argv.includes("--lista"), SCISLE = process.argv.includes("--scisle");

// Świadome przypadki: kluby sprawdzone w źródłach (Wikidane, DBpedia, en.wikipedia), dla których barw nie opublikowano —
// emblemat z nazwy jest dla nich poprawnym wynikiem (nie blokuje bramki). Format: { "nazwa": "co sprawdzono" }.
const SWIADOME: Record<string, string> = existsSync(join(__dirname, "dane/bez_barw.json")) ? JSON.parse(readFileSync(join(__dirname, "dane/bez_barw.json"), "utf8")) : {};
type Kat = ZrodloHerbu["typ"] | "barwyPL" | "dziura" | "swiadomy";
function kat(h: ZrodloHerbu): Kat {
  if (h.typ === "plik") { const f = (HERBY[h.klucz] as { uri?: string } | undefined)?.uri; return f && existsSync(f) ? "plik" : "dziura"; }
  if (h.typ === "barwy") return h.zagraniczny ? "barwy" : "barwyPL";
  return h.typ;
}
function katNazwy(h: ZrodloHerbu, nazwa?: string): Kat {
  const k = kat(h); return k === "nieznany" && nazwa && SWIADOME[nazwa] ? "swiadomy" : k;
}
interface Zbior { wiersze: number; kat: Record<string, number>; braki: Map<string, number>; dziury: Map<string, number>; plBezPliku: Map<string, number> }
const nowy = (): Zbior => ({ wiersze: 0, kat: {}, braki: new Map(), dziury: new Map(), plBezPliku: new Map() });
const inc = (m: Map<string, number>, n: string) => m.set(n, (m.get(n) ?? 0) + 1);
function licz(z: Zbior, s: Pick<StanGry, "kluby"> | undefined, nazwa: string | undefined, brak: Parameters<typeof herbDlaNazwy>[2] = "bezKlubu") {
  const h = herbDlaNazwy(s, nazwa, brak); const k = katNazwy(h, nazwa);
  z.wiersze++; z.kat[k] = (z.kat[k] ?? 0) + 1;
  if (k === "nieznany") inc(z.braki, nazwa!);
  if (k === "dziura") inc(z.dziury, nazwa ?? "(brak nazwy)");
  if (k === "barwyPL" && !(h.typ === "barwy" && h.fikcyjny)) inc(z.plBezPliku, nazwa!);
}
const lista = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1]).slice(0, LISTA ? 1e9 : 40).map(([n, c]) => `${n}${c > 1 ? ` ×${c}` : ""}`).join(" · ");
function raport(tytul: string, z: Zbior) {
  const k = z.kat;
  out(`\n=== ${tytul} ===`);
  out(`wierszy ${z.wiersze} · klub świata ${k.klub ?? 0} · plik herbu ${k.plik ?? 0} · emblemat w prawdziwych barwach: spoza świata ${k.barwy ?? 0}, PL bez pliku ${k.barwyPL ?? 0} · ikona bez klubu ${k.bez ?? 0} · świadomie bez barw ${k.swiadomy ?? 0} · EMBLEMAT Z NAZWY ${k.nieznany ?? 0} (${z.braki.size} nazw) · DZIURA ${k.dziura ?? 0}`);
  if (z.dziury.size) out(`  DZIURY: ${lista(z.dziury)}`);
  if (z.braki.size) out(`  emblemat z nazwy (brak barw w danych): ${lista(z.braki)}`);
  if (LISTA && z.plBezPliku.size) out(`  PL bez pliku herbu (emblemat w barwach klubu): ${lista(z.plBezPliku)}`);
}

const s: StanGry = nowaGra("Tester"); zasiejRejestr(s);
const wszystkieBraki = new Map<string, number>();
let dziury = 0, brakiRejestru = 0, brakiInne = 0;
const zbierz = (z: Zbior, rejestr = false) => {
  for (const [n, c] of z.braki) wszystkieBraki.set(n, (wszystkieBraki.get(n) ?? 0) + c);
  dziury += z.kat.dziura ?? 0; if (rejestr) brakiRejestru += z.kat.nieznany ?? 0; else brakiInne += z.kat.nieznany ?? 0;
};

// ——— dane startowe ———
const rej0 = nowy();
for (const w of wpisyTransferow(s)) { licz(rej0, s, w.od, rodzajBrakuZTypu(w.t, "in")); licz(rej0, s, w.do, rodzajBrakuZTypu(w.t, "out")); }
raport("START: rejestr transferów (Historia transferów klubu: Przyszli / Odeszli)", rej0); zbierz(rej0, true);
const kar0 = nowy();
for (const z of Object.values(s.zawodnicy)) for (const k of z.kariera ?? []) licz(kar0, s, k.klub);
raport("START: historia kariery zawodników świata (profil zawodnika)", kar0); zbierz(kar0);
const kr = nowy();
for (const d of Object.values(KARIERY_REALNE)) { for (const e of d.e ?? []) { licz(kr, s, e.k); if (e.z) licz(kr, s, e.z); } for (const j of d.j ?? []) licz(kr, s, j[0]); }
raport(`Baza prawdziwych karier (${Object.keys(KARIERY_REALNE).length} zawodników)`, kr); zbierz(kr);
const tr = nowy();
for (const t of Object.values(TRENERZY)) for (const h of t.historia ?? []) licz(tr, s, h.klub);
raport("Historia trenerów (widok klubu, oferty pracy)", tr); zbierz(tr);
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
    nowySezon(s); // nowy sezon = letnie okno (końce umów, Bosman, akademia, awanse i spadki)
  }
  const rej1 = nowy();
  for (const w of wpisyTransferow(s).slice(n0)) { licz(rej1, s, w.od, rodzajBrakuZTypu(w.t, "in")); licz(rej1, s, w.do, rodzajBrakuZTypu(w.t, "out")); }
  for (const x of stanRynku(s).zagr ?? []) { licz(rej1, s, x.od); licz(rej1, s, x.do, x.t === "emigracja" ? "praca" : "bezKlubu"); }
  raport(`PO SYMULACJI (${SEZONY} sez., ${((Date.now() - t0) / 1000).toFixed(0)} s, ${wpisyTransferow(s).length - n0} ruchów): rejestr transferów i rynek zagraniczny`, rej1); zbierz(rej1, true);
  const kar1 = nowy();
  for (const z of Object.values(s.zawodnicy)) for (const k of z.kariera ?? []) licz(kar1, s, k.klub);
  raport("PO SYMULACJI: historia kariery zawodników", kar1); zbierz(kar1);
}

const zle = dziury > 0 || brakiRejestru > 0 || (SCISLE && brakiInne > 0);
out(`\nPODSUMOWANIE: dziur ${dziury} · emblemat z nazwy w rejestrze transferów ${brakiRejestru} · w karierach/kadrach ${brakiInne} (${wszystkieBraki.size} nazw) → ${zle ? "BŁĄD (blokuje wydanie)" : "OK"}`);
const plik = arg("--braki"); if (plik) writeFileSync(plik, JSON.stringify([...wszystkieBraki.keys()], null, 1));
process.exit(zle ? 1 : 0);
