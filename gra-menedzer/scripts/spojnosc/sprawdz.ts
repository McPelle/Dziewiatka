// Weryfikator spójności danych gry.
//   npx tsx scripts/spojnosc/sprawdz.ts [--woj <województwo>] [--napraw] [--szybko] [--wyj <katalog>] [--bez-swiata]
// Ładuje wszystkie dane (src/data/*, ścieżki, słowniki klubów, kibice, herby) oraz stan świata po nowaGra dla każdej
// ścieżki każdego województwa i wyłapuje sprzeczności (opis kontroli: scripts/spojnosc/README.md).
// --napraw: poprawki pewne i mechaniczne (przypadek w nazwie stadionu, symetria relacji kibiców) — tylko dla
// 10 „ręcznych” województw; województwa z generatora (scripts/wojewodztwa) są tylko raportowane.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "fs";
import { join } from "path";
import { SCIEZKI } from "../../src/data/sciezki";
import type { KlubDane } from "../../src/data/kluby";
import { wojSciezki, wojKlubu } from "../../src/engine/regiony";
import { nowaGra } from "../../src/engine/swiat";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import { BARWY_KLUBOW, barwyKlubu } from "../../src/data/barwy";
import { ZALOZENIE_KLUBOW, rokZalozenia } from "../../src/data/zalozenie";
import { POJEMNOSC_KLUBOW, pojemnoscKlubu } from "../../src/data/pojemnosci";
import { STROJE_KLUBOW } from "../../src/data/stroje";
import { GRUPY_KIBICOW } from "../../src/data/grupyKibicow";
import { RELACJE_KIBICOW } from "../../src/data/relacjeKibicow";
import { PRZYJAZNIE } from "../../src/data/derby";
import { MIASTA, wspolrzedneMiasta } from "../../src/data/miasta";
import { kontur } from "../../src/data/granice";
import { WOJ_GEN } from "../../src/data/wojewodztwaGen";
import { regulaGranicy } from "../../src/engine/regulyZpn";
import { miastoMs } from "../../src/engine/generatorRozmow/odmiana";
import { wMiejscowosci } from "../../src/engine/generatorKarier/miejsca";
import { historiaKlubu } from "../../src/engine/generatorSwiata";
import { dnaOsoby, dnaSedziego } from "../../src/engine/dna";
import { dnaTreneraKlubu } from "../../src/engine/generatorAkcji/trenerAI";
import { trenerKlubu } from "../../src/data/trenerzy";
import type { StanGry } from "../../src/engine/types";
import { KONTROLE, type Problem, type Waga, bezOgonkow, bliskieBarwy, deltaE, haszPliku, km, kluczDuplikatu, levenshtein, mediana, odKonturu, pierwsza, rdzen, slug, wWielokacie } from "./wspolne";
import { raportHtml } from "./raport";

const KORZEN = join(__dirname, "../..");
const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : undefined; };
const NAPRAW = process.argv.includes("--napraw");
const SZYBKO = process.argv.includes("--szybko");
const BEZ_SWIATA = process.argv.includes("--bez-swiata");
const WYJ = arg("wyj") ?? (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/spojnosc";
const FILTR = arg("woj") ? bezOgonkow(arg("woj")!).toLowerCase() : null;
const CENTRALNY = "szczebel centralny";
const ROK_GRY = 2026;

/** Województwa z generatora (6 nowych) — tylko raport, bez automatycznych poprawek (dane i tak nadpisze generator). */
const NOWE = new Set(["świętokrzyskie", "łódzkie", "lubelskie", "mazowieckie", "podkarpackie", "wielkopolskie", ...WOJ_GEN.map((w) => w.woj)]);
const pasujeWoj = (w: string) => !FILTR || bezOgonkow(w).toLowerCase() === FILTR || (w === CENTRALNY && FILTR === "centralny");

// ——— Zbiór problemów (bez powtórzeń między ścieżkami) ———
const problemy: Problem[] = [];
const klucze = new Set<string>();
interface Poprawka { plik: string; z: string; na: string; opis: string }
const poprawki = new Map<Problem, Poprawka[]>();
function zglos(woj: string, kod: string, waga: Waga, opis: string, klub?: string, popr?: Poprawka[]) {
  const k = `${woj}|${kod}|${klub ?? ""}|${kod === "dna-brak" ? "" : opis}`;
  if (klucze.has(k)) return;
  klucze.add(k);
  const p: Problem = { woj, kod, waga, opis, klub };
  if (popr?.length) { p.naprawa = popr.map((x) => x.opis).join("; "); if (!NOWE.has(woj)) poprawki.set(p, popr); else p.naprawa += " (województwo z generatora — tylko raport; popraw w scripts/wojewodztwa)"; }
  problemy.push(p);
}

// ——— Indeks klubów z danych: nazwa → wystąpienia (ścieżka, liga, poziom, województwo) ———
interface Wystapienie { sciezka: string; liga: string; poziom: number; woj: string; dane: KlubDane }
const wyst = new Map<string, Wystapienie[]>();
const ligiDane = new Map<string, { poziom: number; woj: string; sciezki: string[]; sklady: Set<string>; kluby: KlubDane[] }>();
for (const sc of SCIEZKI) {
  const wojS = wojSciezki(sc.nazwa);
  if (!wojS) continue;
  sc.ligi.forEach((l, i) => {
    for (const k of l.kluby) {
      const woj = i >= 4 ? wojS : (wojKlubu(k) ?? CENTRALNY);
      if (!wyst.has(k.nazwa)) wyst.set(k.nazwa, []);
      wyst.get(k.nazwa)!.push({ sciezka: sc.nazwa, liga: l.nazwa, poziom: i + 1, woj, dane: k });
    }
    const sk = l.kluby.map((k) => k.nazwa).sort().join("|");
    const e = ligiDane.get(l.nazwa) ?? { poziom: i + 1, woj: i >= 4 ? wojS : CENTRALNY, sciezki: [], sklady: new Set<string>(), kluby: l.kluby };
    e.sciezki.push(sc.nazwa); e.sklady.add(sk);
    ligiDane.set(l.nazwa, e);
  });
}
/** Województwo klubu do raportu: regionalne wystąpienie wygrywa z centralnym. */
const wojNazwy = (n: string): string => {
  const w = wyst.get(n) ?? wyst.get(rdzen(n)) ?? [];
  return w.find((x) => x.poziom >= 5)?.woj ?? w[0]?.woj ?? CENTRALNY;
};
const wszystkieNazwy = [...wyst.keys()];
const regionalne = (n: string) => (wyst.get(n) ?? []).some((x) => x.poziom >= 5);

// ——— Pliki danych (do poprawek): ręczne src/data/*.ts + assets/stadiony.json; pliki generatora pomijamy ———
const PLIKI_DANYCH = readdirSync(join(KORZEN, "src/data")).filter((f) => f.endsWith(".ts")).map((f) => join("src/data", f))
  .filter((f) => !/WYGENEROWANE przez scripts\/wojewodztwa/.test(readFileSync(join(KORZEN, f), "utf8").slice(0, 400)));
const tekstPliku = new Map<string, string>();
const czytajPlik = (p: string) => { if (!tekstPliku.has(p)) tekstPliku.set(p, readFileSync(join(KORZEN, p), "utf8")); return tekstPliku.get(p)!; };
const literal = (s: string) => JSON.stringify(s);
/** Pliki, w których dosłownie występuje literał napisu. */
const gdzieLiteral = (s: string) => [...PLIKI_DANYCH, "assets/stadiony.json"].filter((p) => czytajPlik(p).includes(literal(s)));

// ═══════════════════════ 1. Kluby, ligi, rezerwy (dane statyczne) ═══════════════════════
const STADIONY_JSON = JSON.parse(readFileSync(join(KORZEN, "assets/stadiony.json"), "utf8")) as Record<string, { stadion?: string; pojemnosc?: number; rok?: number }>;
const normStadion = (s: string) => slug(s).replace(/-/g, " ");
for (const [n, w] of wyst) {
  const woj = wojNazwy(n);
  const miasta = [...new Set(w.map((x) => x.dane.miasto))];
  if (miasta.length > 1) zglos(woj, "klub-dwa-stadiony", "błąd", `${n}: różne miejscowości w ścieżkach: ${miasta.join(" / ")}`, n);
  const stadiony = [...new Set(w.map((x) => x.dane.stadion).filter(Boolean) as string[])];
  if (stadiony.length > 1) zglos(woj, "klub-dwa-stadiony", "błąd", `${n}: dwa stadiony w danych ścieżek: ${stadiony.map((s) => `„${s}”`).join(" / ")}`, n);
  const herby = [...new Set(w.map((x) => x.dane.herb).filter(Boolean))];
  if (herby.length > 1) zglos(woj, "herb-obcy", "błąd", `${n}: różne herby w ścieżkach: ${herby.join(" / ")}`, n);
  const ligi = [...new Set(w.map((x) => x.liga))];
  if (ligi.length > 1) zglos(woj, "klub-dwie-ligi", "błąd", `${n} gra w kilku ligach naraz: ${ligi.join(" / ")}`, n);
  // stadion z assets/stadiony.json (encyklopedia) vs dane ścieżki
  const sj = STADIONY_JSON[n]?.stadion;
  if (sj && stadiony[0]) {
    const a = new Set(normStadion(sj).split(" ").filter((x) => x.length > 3 && !/^(stadion|miejski|sportowy|boisko|im|imienia)$/.test(x)));
    const b = normStadion(stadiony[0]).split(" ").filter((x) => x.length > 3 && !/^(stadion|miejski|sportowy|boisko|im|imienia)$/.test(x));
    if (a.size && b.length && !b.some((x) => a.has(x))) zglos(woj, "klub-dwa-stadiony", "ostrzeżenie", `${n}: stadion w danych ligi „${stadiony[0]}”, w encyklopedii stadionów (assets/stadiony.json) „${sj}”`, n);
  }
}

// Ligi: duplikaty w lidze, rezerwy z pierwszą drużyną, skład różny między ścieżkami, liczba drużyn vs źródło i regulamin
const ZRODLO_LIGI: Record<string, number> = {}; // komentarz „(16) — URL” nad listą klubów (jak audyt-wojewodztw/macierz.ts)
for (const p of readdirSync(join(KORZEN, "src/data")).filter((f) => f.endsWith(".ts"))) {
  const t = readFileSync(join(KORZEN, "src/data", p), "utf8");
  if (!/KlubDane\[\]/.test(t)) continue;
  const ile: Record<string, number> = {};
  const linie = t.split("\n");
  linie.forEach((l, i) => {
    const m = l.match(/^export const (\w+)(?::\s*KlubDane\[\])?\s*=\s*\[/);
    if (!m) return;
    for (let j = i - 1; j >= Math.max(0, i - 3); j--) {
      const c = linie[j].match(/^\s*\/\/.*?\((\d+)\)/);
      if (c) { ile[m[1]] = +c[1]; break; }
      if (!linie[j].trim().startsWith("//")) break;
    }
  });
  for (const m of t.matchAll(/nazwa:\s*"([^"]+)",\s*kluby:\s*(\w+)/g)) if (ile[m[2]] != null) ZRODLO_LIGI[m[1]] = ile[m[2]];
}
for (const [nazwa, l] of ligiDane) {
  const woj = l.woj === CENTRALNY ? CENTRALNY : l.woj;
  const nazwy = l.kluby.map((k) => k.nazwa);
  const dup = nazwy.filter((x, i) => nazwy.indexOf(x) !== i);
  for (const d of new Set(dup)) zglos(woj, "klub-duplikat", "błąd", `${d} występuje ${nazwy.filter((x) => x === d).length}× w lidze „${nazwa}”`, d);
  for (const n of nazwy) { const p = pierwsza(n); if (p && nazwy.includes(p)) zglos(wojNazwy(n), "rezerwy-liga", "błąd", `${n} i ${p} w tej samej lidze „${nazwa}” (rezerwy nie mogą grać z pierwszym zespołem)`, n); }
  if (l.sklady.size > 1) zglos(woj, "liga-sklad", "błąd", `Liga „${nazwa}” ma różne składy w ścieżkach: ${l.sciezki.join(", ")}`);
  const zr = ZRODLO_LIGI[nazwa];
  if (zr != null && zr !== nazwy.length) zglos(woj, "liga-liczba", "ostrzeżenie", `Liga „${nazwa}”: ${nazwy.length} drużyn w danych, źródło podaje ${zr}`);
  if (nazwy.length > 0 && nazwy.length < 6) zglos(woj, "liga-liczba", "info", `Liga „${nazwa}”: tylko ${nazwy.length} drużyn w danych — gra dopełni ligę klubami wygenerowanymi`);
}
// rezerwy wyżej niż pierwsza drużyna (wbrew zasadom PZPN)
for (const [n, w] of wyst) {
  const p = pierwsza(n);
  if (!p || !wyst.has(p)) continue;
  const pr = Math.min(...w.map((x) => x.poziom)), pp = Math.min(...wyst.get(p)!.map((x) => x.poziom));
  if (pr < pp) zglos(wojNazwy(n), "rezerwy-liga", "błąd", `${n} (poziom ${pr}) gra wyżej niż pierwszy zespół ${p} (poziom ${pp})`, n);
}
// rezerwy, których nazwa nie pasuje dokładnie do 1. zespołu (gra nie połączy ich w polaczRezerwy: herb, barwy, powołania)
{
  const poKluczu = new Map<string, string[]>();
  for (const n of wszystkieNazwy) if (!pierwsza(n)) { const k = kluczDuplikatu(n).replace(/\s+/g, ""); if (!poKluczu.has(k)) poKluczu.set(k, []); poKluczu.get(k)!.push(n); }
  for (const n of wszystkieNazwy) {
    const p = pierwsza(n);
    if (!p || wyst.has(p)) continue;
    const kand = (poKluczu.get(kluczDuplikatu(p).replace(/\s+/g, "")) ?? []).filter((x) => wojNazwy(x) === wojNazwy(n) || wojNazwy(x) === CENTRALNY);
    if (kand.length) zglos(wojNazwy(n), "rezerwy-liga", "ostrzeżenie", `${n}: nazwa rezerw nie pasuje do 1. zespołu ${kand.join(" / ")} (oczekiwano „${p}”) — gra nie połączy zespołów (polaczRezerwy, herb, barwy)`, n);
  }
}

// regulaminy ZPN: miejsca spadkowe / liczba drużyn w opisie reguły vs liczba drużyn w lidze
for (const sc of SCIEZKI) {
  const wojS = wojSciezki(sc.nazwa); if (!wojS) continue;
  const stub = { sciezka: sc.nazwa, ligi: sc.ligi.map((l) => ({ nazwa: l.nazwa })) } as unknown as StanGry;
  for (let i = 4; i < sc.ligi.length - 1; i++) {
    const r = regulaGranicy(stub, i);
    if (!r) continue;
    const l = sc.ligi[i], ile = l.kluby.length >= 6 ? l.kluby.length : (l.rozmiar ?? 0);
    if (!ile) continue;
    const dr = r.opis.match(/\(([^()]*?)(\d+) drużyn\)/);
    if (dr && /IV liga|okręgow|klasa/i.test(dr[1] + l.nazwa) && +dr[2] !== ile && new RegExp(dr[1].trim().split(" ")[0] || "^$", "i").test(l.nazwa))
      zglos(wojS, "liga-liczba", "ostrzeżenie", `Liga „${l.nazwa}”: ${ile} drużyn, a regulamin (regulyZpn) zakłada ${dr[2]} — „${r.opis}”`);
    // „spadają 16.–18.” / „spada 16.” — numer ostatniego miejsca spadkowego musi istnieć; bez „i dalsze” powinien równać się liczbie drużyn
    for (const m of r.opis.matchAll(/(z ([IVX]+ ligi|okręgówki|klasy [ABC]|[AB]) )?spada(?:ją)?(?: bazowo)? (\d+)\.(?:\s*[–-]\s*(\d+)\.)?( i dalsze)?/gi)) {
      const ost = +(m[4] ?? m[3]);
      if (m[1] && !new RegExp(m[2].replace("okręgówki", "okręgow").replace(/^klasy /, "klasa ").replace(/ ligi$/, " liga"), "i").test(l.nazwa)) continue;
      if (ost > ile) zglos(wojS, "liga-liczba", ost > ile + 1 ? "błąd" : "ostrzeżenie", `Liga „${l.nazwa}” ma ${ile} drużyn, a regulamin każe spaść miejscu ${ost}. — „${r.opis}”`);
      else if (m[4] && !m[5] && ost !== ile) zglos(wojS, "liga-liczba", "ostrzeżenie", `Liga „${l.nazwa}” ma ${ile} drużyn, a regulamin mówi o spadku miejsc ${m[3]}.–${m[4]}. (sugeruje ${ost} drużyn) — „${r.opis}”`);
    }
    if (r.awans + (r.baraz ? 1 : 0) >= ile) zglos(wojS, "liga-liczba", "błąd", `Liga „${l.nazwa}”: ${ile} drużyn, a awansuje ${r.awans} (+baraż) wg regulaminu`);
  }
}

// Duplikaty klubów (różna pisownia): ten sam klucz po normalizacji albo odległość edycyjna 1 w tym samym województwie
{
  const poKluczu = new Map<string, string[]>();
  // klucz: rdzeń nazwy bez form prawnych + województwo + miejscowość („LKS Rudnik (k. Myślenic)” i „(k. Cieszyna)” to różne kluby)
  for (const n of wszystkieNazwy) { const k = `${kluczDuplikatu(n)}|${wojNazwy(n)}|${slug((wyst.get(n) ?? [])[0]?.dane.miasto ?? "")}`; if (!poKluczu.has(k)) poKluczu.set(k, []); poKluczu.get(k)!.push(n); }
  // dwie nazwy w JEDNEJ lidze = źródło (tabela ligi) potwierdza dwa osobne zespoły (np. KS Wielopole i KS 1947 Wielopole)
  const razemWLidze = (a: string, b: string) => [...ligiDane.values()].some((l) => l.kluby.some((k) => k.nazwa === a) && l.kluby.some((k) => k.nazwa === b));
  for (const [k, ns] of poKluczu) if (ns.length > 1 && k.split("|")[0] && !ns.every((a, i) => ns.every((b, j) => i === j || razemWLidze(a, b)))) zglos(wojNazwy(ns[0]), "klub-duplikat", "błąd", `Ta sama drużyna pod różnymi nazwami: ${ns.join(" / ")}`, ns[0]);
  const wgWoj = new Map<string, string[]>();
  for (const n of wszystkieNazwy) { const w = wojNazwy(n); if (!wgWoj.has(w)) wgWoj.set(w, []); wgWoj.get(w)!.push(n); }
  for (const [woj, ns] of wgWoj) {
    const ks = ns.map((n) => [n, kluczDuplikatu(n)] as const).filter(([, k]) => k.length >= 8);
    for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
      const [a, ka] = ks[i], [b, kb] = ks[j];
      if (ka === kb || Math.abs(ka.length - kb.length) > 1) continue;
      const bezNr = (x: string) => x.replace(/\b(ii|iii|iv|2|3)\b/g, "").replace(/\s+/g, " ").trim();
      if (/\b(ii|iii|2|3)\b/.test(ka) || /\b(ii|iii|2|3)\b/.test(kb) || bezNr(ka) === bezNr(kb)) continue; // rezerwy II/III — różne zespoły
      if (levenshtein(ka, kb) === 1) {
        const ma = (wyst.get(a) ?? [])[0]?.dane.miasto, mb = (wyst.get(b) ?? [])[0]?.dane.miasto;
        if (ma !== mb && levenshtein(slug(ma ?? ""), slug(mb ?? "")) > 1) continue; // różne miejscowości (np. Wola / Wolica)
        const pa = ma ? wspolrzedneMiasta(ma, woj) : undefined, pb = mb ? wspolrzedneMiasta(mb, woj) : undefined;
        if (ma !== mb && pa && pb && km(pa, pb) > 12) continue; // dwie różne, odległe wsie o podobnych nazwach
        if (razemWLidze(a, b)) continue;
        zglos(woj, "klub-duplikat", "ostrzeżenie", `Prawdopodobnie ta sama drużyna (literówka): ${a} / ${b}`, a);
      }
    }
  }
}

// ═══════════════════════ 2. Rok założenia ═══════════════════════
const ROK_W_NAZWIE = /\b(18[6-9]\d|19\d\d|20[0-2]\d)\b/;
for (const n of wszystkieNazwy) {
  const woj = wojNazwy(n);
  const r = rokZalozenia(n), rj = STADIONY_JSON[n]?.rok, rd = ZALOZENIE_KLUBOW[n];
  for (const [rok, zr] of [[rd, "zalozenie.ts"], [rj, "assets/stadiony.json"]] as const) {
    if (rok == null) continue;
    if (rok < 1860 || rok > ROK_GRY) zglos(woj, "zalozenie-nierealne", "błąd", `${n}: rok założenia ${rok} (${zr}) jest nierealny${rok < 1860 ? " — to raczej data lokacji miejscowości" : ""}`, n);
    else if (rok < 1890) zglos(woj, "zalozenie-nierealne", "ostrzeżenie", `${n}: rok założenia ${rok} (${zr}) — przed powstaniem piłki w Polsce (towarzystwo gimnastyczne?)`, n);
  }
  if (rd != null && rj != null && rd !== rj && rj >= 1860) zglos(woj, "zalozenie-sprzeczne", "ostrzeżenie", `${n}: rok założenia ${rd} (zalozenie.ts) ≠ ${rj} (assets/stadiony.json — kronika klubu)`, n);
  const m = n.match(ROK_W_NAZWIE);
  if (m && r != null && r !== +m[1] && !pierwsza(n)) zglos(woj, "zalozenie-sprzeczne", "ostrzeżenie", `${n}: rok w nazwie ${m[1]}, a rok założenia w danych ${r}`, n);
  const p = pierwsza(n);
  if (p && rd != null && ZALOZENIE_KLUBOW[p] != null && rd !== ZALOZENIE_KLUBOW[p]) zglos(woj, "zalozenie-sprzeczne", "ostrzeżenie", `${n}: rezerwy z innym rokiem założenia (${rd}) niż pierwszy zespół ${p} (${ZALOZENIE_KLUBOW[p]})`, n);
}

// ═══════════════════════ 3. Herby ═══════════════════════
const PLIK_HERBU: Record<string, string> = {};
for (const f of ["src/data/herby.ts", "src/data/herbyGen.ts", "src/data/herbyOryginaly.ts"]) // + herby `or-*` (scripts/oryginaly; Object.assign w herby.ts)
  for (const m of czytajPlik(f).matchAll(/"([^"]+)":\s*require\("([^"]+)"\)/g)) PLIK_HERBU[m[1]] = join(KORZEN, "src/data", m[2]);
/** Klucz herbu jak kluczHerbu() z ui/Herb.tsx. */
function kluczHerbu(n: string, herb?: string): string | undefined {
  const p = pierwsza(n);
  if (p && HERB_PO_NAZWIE[p] && PLIK_HERBU[HERB_PO_NAZWIE[p]]) return HERB_PO_NAZWIE[p];
  if (herb && PLIK_HERBU[herb]) return herb;
  const k = HERB_PO_NAZWIE[n];
  return k && PLIK_HERBU[k] ? k : undefined;
}
{
  const slugKlubu = new Map<string, string>(); // slug nazwy → nazwa (do rozpoznania herbu innego klubu)
  for (const n of wszystkieNazwy) slugKlubu.set(slug(n), n);
  const poHaszu = new Map<string, { klucz: string; kluby: Set<string> }[]>();
  const hasz = new Map<string, string>();
  const tokeny = (s: string) => slug(s).split("-").filter((t) => t.length >= 3 && !/^\d+$/.test(t) && !/^nowy\d*$/.test(t));
  for (const n of wszystkieNazwy) {
    const herb = (wyst.get(n) ?? [])[0]?.dane.herb;
    const odwolanie = herb ?? HERB_PO_NAZWIE[n];
    const k = kluczHerbu(n, herb);
    if (odwolanie && !k && !(pierwsza(n) && kluczHerbu(pierwsza(n)!))) { if (!PLIK_HERBU[odwolanie] || !existsSync(PLIK_HERBU[odwolanie])) zglos(wojNazwy(n), "herb-brak-pliku", "ostrzeżenie", `${n}: herb „${odwolanie}” nie ma pliku w assets/herby (gra pokaże herb generowany)`, n); }
    if (!k) continue;
    const plik = PLIK_HERBU[k];
    if (!existsSync(plik)) { zglos(wojNazwy(n), "herb-brak-pliku", "błąd", `${n}: herb „${k}” wskazuje nieistniejący plik ${plik.replace(KORZEN + "/", "")}`, n); continue; }
    if (!hasz.has(plik)) hasz.set(plik, haszPliku(plik));
    const h = hasz.get(plik)!;
    if (!poHaszu.has(h)) poHaszu.set(h, []);
    const lista = poHaszu.get(h)!;
    let e = lista.find((x) => x.klucz === k);
    if (!e) { e = { klucz: k, kluby: new Set() }; lista.push(e); }
    if (!pierwsza(n)) e.kluby.add(n); // rezerwy legalnie dzielą herb z 1. zespołem (także gdy nazwy się różnią: „Fablok II” / „MKS Fablok”)
    // nazwa pliku herbu vs nazwa klubu (pomijamy klucze liczbowe — id z regiowyniki)
    if (pierwsza(n)) continue;
    const tk = tokeny(k.replace(/^nowy\d*-/, ""));
    if (!tk.length) continue;
    const obcy = slugKlubu.get(k.replace(/^nowy\d*-/, ""));
    const tn = new Set(tokeny(n));
    const miasto = (wyst.get(n) ?? [])[0]?.dane.miasto ?? "";
    for (const t of tokeny(miasto)) tn.add(t);
    if (obcy && rdzen(obcy) !== n) zglos(wojNazwy(n), "herb-obcy", "błąd", `${n}: herb „${k}” to herb klubu ${obcy}`, n);
    else if (!tk.some((t) => tn.has(t) || [...tn].some((x) => x.length >= 5 && t.length >= 5 && (x.startsWith(t.slice(0, 5)) || t.startsWith(x.slice(0, 5))))))
      zglos(wojNazwy(n), "herb-obcy", "ostrzeżenie", `${n}: nazwa pliku herbu „${k}” nie pasuje do nazwy klubu`, n);
  }
  for (const lista of poHaszu.values()) {
    const kluby = new Set(lista.flatMap((x) => [...x.kluby]));
    if (kluby.size < 2) continue;
    const ks = [...kluby].filter((a, _, t) => !t.some((b) => b !== a && a.startsWith(b))); // „X” i „X/Czarnolas” (rezerwy z dopiskiem) — ten sam klub
    if (ks.length < 2) continue;
    // ten sam klub pod różnymi nazwami (np. z rokiem w nazwie) — to duplikat, nie obcy herb
    const opis = `Identyczny herb (ten sam obraz: ${lista.map((x) => x.klucz).join(", ")}) u różnych klubów: ${ks.join(" / ")}`;
    zglos(wojNazwy(ks[0]), "herb-identyczny", "błąd", opis, ks[0]);
  }
}

// ═══════════════════════ 4. Barwy strojów vs barwy klubu ═══════════════════════
for (const n of wszystkieNazwy) {
  if (pierwsza(n)) continue; // rezerwy dziedziczą stroje i barwy
  const stroje = STROJE_KLUBOW[n];
  const barwy = BARWY_KLUBOW[n];
  if (!stroje?.length || !barwy) continue;
  const dom = stroje.find((s) => /domow/i.test(s.nazwa)) ?? stroje[0];
  const kolory = [dom.baza, dom.dodatek, dom.spodenki, dom.getry].filter(Boolean) as string[];
  const blisko = (a: string) => barwy.some((b) => bliskieBarwy(a, b));
  if (!blisko(dom.baza) && !kolory.some(blisko))
    zglos(wojNazwy(n), "stroj-barwy", "ostrzeżenie", `${n}: strój „${dom.nazwa}” (${kolory.join(", ")}) nie zawiera barw klubu (${barwy.join(", ")})`, n);
  else if (!barwy.some((b) => bliskieBarwy(dom.baza, b)) && deltaE(dom.baza, "#ffffff") > 12 && deltaE(dom.baza, "#111111") > 12)
    zglos(wojNazwy(n), "stroj-barwy", "info", `${n}: koszulka domowa ${dom.baza} spoza barw klubu (${barwy.join(", ")}) — barwy klubu tylko w dodatkach`, n);
}

// ═══════════════════════ 5. Miejscowości i odległości ═══════════════════════
const KONTURY = new Map<string, [number, number][]>();
const konturWoj = (w: string) => { if (!KONTURY.has(w)) KONTURY.set(w, kontur(w)); return KONTURY.get(w)!; };
for (const [nazwa, l] of ligiDane) {
  if (l.poziom < 5) continue;
  const woj = l.woj;
  const w = konturWoj(woj);
  const punkty: { n: string; p: [number, number] }[] = [];
  const bez: string[] = [];
  for (const k of l.kluby) {
    const p = wspolrzedneMiasta(k.miasto, woj);
    if (!p) { bez.push(`${k.nazwa} (${k.miasto})`); continue; }
    punkty.push({ n: k.nazwa, p });
    if (w.length && !wWielokacie(p[1], p[0], w)) {
      const d = odKonturu(p, w);
      if (d > 8) zglos(woj, "miejscowosc-woj", d > 25 ? "błąd" : "ostrzeżenie", `${k.nazwa}: miejscowość ${k.miasto} [${p[0].toFixed(3)}, ${p[1].toFixed(3)}] leży ${Math.round(d)} km poza województwem ${woj} (liga „${nazwa}”) — zła miejscowość lub złe współrzędne`, k.nazwa);
    }
  }
  if (bez.length) zglos(woj, "miejscowosc-brak", "info", `Liga „${nazwa}”: ${bez.length} miejscowości bez współrzędnych (odległości liczone od środka regionu): ${bez.slice(0, 12).join(", ")}${bez.length > 12 ? "…" : ""}`);
  if (punkty.length < 4) continue;
  const srodek: [number, number] = [mediana(punkty.map((x) => x.p[0])), mediana(punkty.map((x) => x.p[1]))];
  const odl = punkty.map((x) => km(srodek, x.p));
  const typowa = mediana(odl);
  const prog = l.poziom <= 5 ? 170 : l.poziom === 6 ? 110 : 75;
  punkty.forEach((x, i) => {
    if (odl[i] > prog && odl[i] > 3 * Math.max(typowa, 10))
      zglos(woj, "odleglosc", "ostrzeżenie", `${x.n}: ${Math.round(odl[i])} km od środka grupy „${nazwa}” (typowo ${Math.round(typowa)} km) — klub z innego podokręgu albo złe współrzędne`, x.n);
  });
}

// ═══════════════════════ 6. Nazwy stadionów: miejscownik („w Strzyżów” → „w Strzyżowie”) ═══════════════════════
const MIEJSCOWNIK_KONCOWKI = /(ie|iu|ach|ej|ym|im|ii|ni|li|dzy|rzy|szy|czy|cy)$/;
/** Miejscownik pewny albo null — dwa niezależne słowniki/wzorce muszą się zgadzać (albo jeden jest pewny, a drugi milczy). */
function locativ(m: string): string | null {
  const a = miastoMs(m)?.replace(/ówie$/, "owie") ?? null; // generatorRozmow/odmiana: „Lubaczówie” (ó → o) — patrz README, hak
  const wb = wMiejscowosci(m);
  const b = wb.startsWith("w miejscowości") ? null : wb.replace(/^we? /, "");
  if (a && b && a !== b) return null;
  return a ?? b;
}
const ZLY_PRZYPADEK = /(^|\s)(w|we) ([A-ZŁŚŻŹĆŃÓ][\p{L}.]*(?:[ -][A-ZŁŚŻŹĆŃÓ][\p{L}.]*){0,2})\s*$/u;
function sprawdzStadion(stadion: string, miasto: string, klub: string, woj: string) {
  const m = stadion.match(ZLY_PRZYPADEK);
  if (!m) return;
  const x = m[3];
  const mianownik = x === miasto || (x in MIASTA && !MIEJSCOWNIK_KONCOWKI.test(x));
  if (!mianownik) return;
  const ms = locativ(x);
  if (ms === x) return;
  if (!ms) { zglos(woj, "stadion-przypadek", "ostrzeżenie", `${klub}: „${stadion}” — „${m[2]} ${x}” w mianowniku (odmiana niepewna — popraw ręcznie)`, klub); return; }
  const przyim = /^[WwFf][^aeiouyąęó]/.test(ms) ? "we" : "w";
  const nowa = stadion.slice(0, m.index! + m[1].length) + `${przyim} ${ms}`;
  const pliki = gdzieLiteral(stadion);
  zglos(woj, "stadion-przypadek", "błąd", `${klub}: „${stadion}” → „${nowa}”${pliki.length ? "" : " (nazwa nie pochodzi z plików danych — generator)"}`, klub,
    pliki.map((plik) => ({ plik, z: literal(stadion), na: literal(nowa), opis: `${plik}: „${stadion}” → „${nowa}”` })));
}
for (const [n, w] of wyst) for (const x of w) if (x.dane.stadion) sprawdzStadion(x.dane.stadion, x.dane.miasto, n, wojNazwy(n));
for (const [n, d] of Object.entries(STADIONY_JSON)) if (d.stadion && wyst.has(n)) sprawdzStadion(d.stadion, wyst.get(n)![0].dane.miasto, n, wojNazwy(n));

// Stadion przypisany kilku klubom (poza rezerwami), stadion nazwany od innego klubu
{
  const OGOLNY = /^(stadion|boisko)( (miejski|gminny|sportowy|pilkarski|wiejski|ludowy|mosir|osir|gosir|gokis|im sportowcow|do pilki noznej))*$/;
  const poStadionie = new Map<string, Set<string>>();
  for (const [n, w] of wyst) {
    const st = w.find((x) => x.dane.stadion)?.dane;
    if (!st?.stadion) continue;
    const k = `${normStadion(st.stadion)}|${slug(st.miasto)}`;
    if (!poStadionie.has(k)) poStadionie.set(k, new Set());
    poStadionie.get(k)!.add(rdzen(n));
  }
  for (const [k, ks] of poStadionie) {
    if (ks.size < 2) continue;
    const [st, miasto] = k.split("|");
    const lista = [...ks];
    const ogolny = OGOLNY.test(st);
    zglos(wojNazwy(lista[0]), "stadion-dwa-kluby", ogolny ? "info" : "ostrzeżenie",
      `Stadion „${(wyst.get(lista[0]) ?? [])[0]?.dane.stadion}” (${miasto}) przypisany ${lista.length} klubom: ${lista.join(", ")}${ogolny ? " — nazwa ogólna, zapewne wspólny obiekt gminny" : " — sprawdź, czy to naprawdę wspólny obiekt"}`, lista[0]);
  }
  // „Stadion KS Brzoza” u klubu „AF Brzoza”: w nazwie stadionu nazwa innego klubu z danych
  const rdzenie = new Map<string, string>(); // słowo-rdzeń klubu (Naprzód, Wicher…) → nazwy
  for (const [n, w] of wyst) {
    const st = w.find((x) => x.dane.stadion)?.dane.stadion;
    if (!st) continue;
    const ns = normStadion(st);
    for (const inny of wszystkieNazwy) {
      if (rdzen(inny) === rdzen(n) || inny.length < 8) continue;
      const ni = normStadion(inny);
      if (ni.split(" ").length < 2) continue;
      if (ns.includes(ni) && !ns.includes(normStadion(rdzen(n)))) { zglos(wojNazwy(n), "stadion-obcy", "ostrzeżenie", `${n}: stadion „${st}” nosi nazwę innego klubu (${inny}) — wspólny obiekt czy pomyłka?`, n); break; }
    }
  }
  void rdzenie;
}

// ═══════════════════════ 7. Pojemność ═══════════════════════
const POJ_MIN = [5000, 2000, 1000, 150, 50, 30, 20, 20, 20];
const POJ_MAX = [80000, 45000, 35000, 25000, 20000, 15000, 10000, 8000, 8000];
for (const [n, w] of wyst) {
  const pj = pojemnoscKlubu(n);
  if (pj == null) continue;
  const poziom = Math.min(...w.map((x) => x.poziom));
  const p = pierwsza(n);
  if (p && pojemnoscKlubu(p) === pj) continue; // rezerwy na stadionie pierwszego zespołu
  const [mn, mx] = [POJ_MIN[poziom - 1], POJ_MAX[poziom - 1]];
  if (pj < 10 || pj > 90000) zglos(wojNazwy(n), "pojemnosc", "błąd", `${n}: pojemność ${pj} jest nierealna`, n);
  else if (pj > mx * 2) zglos(wojNazwy(n), "pojemnosc", "błąd", `${n}: pojemność ${pj} — absurdalnie dużo jak na poziom ${poziom} (${w[0].liga}; realnie do ~${mx})`, n);
  else if (pj > mx || pj < mn) zglos(wojNazwy(n), "pojemnosc", "ostrzeżenie", `${n}: pojemność ${pj} nietypowa dla poziomu ${poziom} (${w[0].liga}; typowo ${mn}–${mx})`, n);
  const pjs = STADIONY_JSON[n]?.pojemnosc, pjd = POJEMNOSC_KLUBOW[n];
  if (pjs && pjd && (pjs > 2 * pjd || pjd > 2 * pjs)) zglos(wojNazwy(n), "pojemnosc-zrodla", "ostrzeżenie", `${n}: pojemność ${pjd} (pojemnosci.ts) vs ${pjs} (assets/stadiony.json)`, n);
}

// ═══════════════════════ 8. Kibice: zgody/kosy ═══════════════════════
const czyste = (x: string) => x.replace(/\s*\(.*?\)\s*$/, "").trim();
const parKlucz = (a: string, b: string) => [a, b].sort().join(" ⇄ ");
const relacje = new Map<string, Set<string>>(); // para → typy (z RELACJE i z list zgód/kos)
const dodajRel = (a: string, b: string, t: string) => { const k = parKlucz(a, b); if (!relacje.has(k)) relacje.set(k, new Set()); relacje.get(k)!.add(t); };
for (const r of RELACJE_KIBICOW) dodajRel(r.a, r.b, r.typ === "kosa" ? "kosa" : "zgoda");
for (const [n, g] of Object.entries(GRUPY_KIBICOW)) {
  for (const z of g.zgody ?? []) dodajRel(n, czyste(z), "zgoda");
  for (const z of g.kosy ?? []) dodajRel(n, czyste(z), "kosa");
  const wspolne = (g.zgody ?? []).map(czyste).filter((x) => (g.kosy ?? []).map(czyste).includes(x));
  for (const x of wspolne) zglos(wojNazwy(n), "kibice-sprzecznosc", "błąd", `${n}: ${x} jednocześnie na liście zgód i kos`, n);
}
for (const p of PRZYJAZNIE) dodajRel(p.a, p.b, "przyjaźń");
for (const [k, t] of relacje) {
  if (t.has("kosa") && (t.has("zgoda") || t.has("przyjaźń"))) {
    const [a] = k.split(" ⇄ ");
    zglos(wojNazwy(a), "kibice-sprzecznosc", "błąd", `${k}: jednocześnie ${[...t].join(" i ")} (relacjeKibicow / grupyKibicow / derby)`, a);
  }
}
// Asymetria: A ma B na liście zgód (kos), B ma własny wpis, ale bez A. Poprawka: dopisanie A do listy B (relacja jest wzajemna).
const dopiski: { klub: string; lista: "zgody" | "kosy"; kogo: string }[] = [];
for (const [n, g] of Object.entries(GRUPY_KIBICOW)) {
  for (const lista of ["zgody", "kosy"] as const) for (const x of g[lista] ?? []) {
    const b = czyste(x);
    const gb = GRUPY_KIBICOW[b];
    if (!gb || b === n) continue;
    const ma = (gb[lista] ?? []).map(czyste).includes(n);
    const przeciwna = (gb[lista === "zgody" ? "kosy" : "zgody"] ?? []).map(czyste).includes(n);
    if (ma || przeciwna) continue; // sprzeczność zgłoszona wyżej
    const wojB = wojNazwy(b), wojA = wojNazwy(n);
    const mozna = !NOWE.has(wojB) && !NOWE.has(wojA);
    const popr = mozna ? [{ plik: "src/data/grupyKibicow.ts", z: "", na: "", opis: `grupyKibicow.ts: ${b}.${lista} += „${n}”` }] : [];
    if (mozna) dopiski.push({ klub: b, lista, kogo: n });
    zglos(wojB, "kibice-asymetria", "ostrzeżenie", `${n} ma ${b} na liście ${lista === "zgody" ? "zgód" : "kos"}, a ${b} nie ma ${n}`, b, popr);
  }
}

// ═══════════════════════ 9. Stan świata po nowaGra (każda ścieżka) ═══════════════════════
const czasSwiat = Date.now();
let swiatow = 0;
if (!BEZ_SWIATA) {
  const sciezki = SCIEZKI.filter((sc) => wojSciezki(sc.nazwa) && pasujeWoj(wojSciezki(sc.nazwa)!));
  const wybrane = SZYBKO ? [...new Map(sciezki.map((s) => [wojSciezki(s.nazwa), s])).values()] : sciezki;
  const dnaGlobal = new Map<number, string>();
  for (const sc of wybrane) {
    const wojS = wojSciezki(sc.nazwa)!;
    let s: StanGry;
    try { s = nowaGra("Weryfikator", sc); } catch (e) { zglos(wojS, "liga-sklad", "błąd", `nowaGra(${sc.nazwa}) rzuca wyjątek: ${(e as Error).message}`); continue; }
    swiatow++;
    const wojK = (id: string) => { const k = s.kluby[id]; return k.poziom >= 5 ? wojS : (wojKlubu(k) ?? CENTRALNY); };
    // zawodnik w dwóch klubach / niespójne klubId
    const gdzie = new Map<string, string[]>();
    for (const k of Object.values(s.kluby)) for (const zid of [...k.zawodnicy, ...(k.juniorzy ?? [])]) { if (!gdzie.has(zid)) gdzie.set(zid, []); gdzie.get(zid)!.push(k.id); }
    for (const [zid, ks] of gdzie) {
      const z = s.zawodnicy[zid];
      if (!z) { zglos(wojK(ks[0]), "zawodnik-dwa-kluby", "błąd", `${s.kluby[ks[0]].nazwa}: w kadrze nieistniejący zawodnik ${zid} (${sc.nazwa})`); continue; }
      if (ks.length > 1) zglos(wojK(ks[0]), "zawodnik-dwa-kluby", "błąd", `${z.imie} ${z.nazwisko} (${zid}) w kadrach: ${ks.map((k) => s.kluby[k].nazwa).join(", ")} (${sc.nazwa})`);
      else if (z.klubId !== ks[0]) zglos(wojK(ks[0]), "zawodnik-dwa-kluby", "błąd", `${z.imie} ${z.nazwisko}: w kadrze ${s.kluby[ks[0]].nazwa}, a klubId wskazuje ${s.kluby[z.klubId ?? ""]?.nazwa ?? z.klubId} (${sc.nazwa})`);
    }
    for (const zid of s.wolni) if (gdzie.has(zid)) zglos(wojS, "zawodnik-dwa-kluby", "błąd", `${s.zawodnicy[zid]?.imie} ${s.zawodnicy[zid]?.nazwisko}: na liście wolnych i w kadrze ${s.kluby[gdzie.get(zid)![0]].nazwa}`);
    // ta sama prawdziwa osoba (imię, nazwisko, data urodzenia) w dwóch klubach
    const osoby = new Map<string, string[]>();
    for (const z of Object.values(s.zawodnicy)) if (z.realny && z.dataUr && z.klubId) { const k = `${z.imie} ${z.nazwisko} ${z.dataUr}`; if (!osoby.has(k)) osoby.set(k, []); osoby.get(k)!.push(z.klubId); }
    for (const [o, ks] of osoby) if (ks.length > 1) zglos(wojK(ks[0]), "zawodnik-dwa-kluby", "błąd", `${o}: ta sama prawdziwa osoba w ${ks.map((k) => s.kluby[k].nazwa).join(" i ")}`);
    // rezerwy w lidze pierwszego zespołu / wyżej (po polaczRezerwy)
    for (const k of Object.values(s.kluby)) {
      if (!k.rezerwaDla) continue;
      const g = s.kluby[k.rezerwaDla];
      if (g && k.poziom <= g.poziom) zglos(wojK(k.id), "rezerwy-liga", "błąd", `${k.nazwa} (poziom ${k.poziom}) nie niżej niż pierwszy zespół ${g.nazwa} (poziom ${g.poziom}) w świecie ${sc.nazwa}`, k.nazwa);
    }
    // stadiony świata (w tym generowane nazwy) — przypadek; pojemność absurdalna
    for (const k of Object.values(s.kluby)) {
      sprawdzStadion(k.stadion, k.miasto, k.nazwa, wojK(k.id));
      if (k.pojemnosc < 10 || k.pojemnosc > 90000) zglos(wojK(k.id), "pojemnosc", "błąd", `${k.nazwa}: pojemność w świecie ${k.pojemnosc}`, k.nazwa);
    }
    // DNA: zawodnicy (zapisane), sztaby (zapisane lub jak w UI), trenerzy AI (jak w UI), sędziowie
    const dna = new Map<number, string>();
    const bezDna: Record<string, number> = {};
    const dodaj = (d: number | undefined, kto: string, zapisane: boolean) => {
      if (d == null) return;
      if (!zapisane) { const r = kto.split(" ")[0]; bezDna[r] = (bezDna[r] ?? 0) + 1; }
      const juz = dna.get(d);
      if (juz && juz !== kto) zglos(wojS, "dna-duplikat", "błąd", `DNA ${d} współdzielą: ${juz} i ${kto} (${sc.nazwa})`);
      dna.set(d, kto);
    };
    for (const z of Object.values(s.zawodnicy)) dodaj(z.dna ?? dnaOsoby("zawodnik", z.id), `zawodnik ${z.imie} ${z.nazwisko} (${z.id})`, z.dna != null);
    for (const k of Object.values(s.kluby)) {
      for (const p of Object.values(k.sztab ?? {})) if (p && typeof p === "object" && "imie" in p) { const q = p as { imie: string; nazwisko: string; dna?: number }; dodaj(q.dna ?? dnaOsoby("sztab", `${k.id}:${q.imie} ${q.nazwisko}`), `sztab ${q.imie} ${q.nazwisko} (${k.nazwa})`, q.dna != null); }
      dodaj(dnaTreneraKlubu(s, k.id), `trener ${trenerKlubu(k)} (${k.nazwa})`, true); // to samo źródło co WidokKlubu i Mecz3D
    }
    const sed = s.sedziowie;
    if (sed) for (const grupa of Object.values(sed)) for (const o of grupa as { imie: string; nazwisko: string; dna?: number }[]) dodaj(o.dna ?? dnaSedziego(o), `sędzia ${o.imie} ${o.nazwisko}${(o as { region?: string }).region === "centralny" ? "" : ` (${(o as { klasa?: string }).klasa ?? ""})`}`, o.dna != null);
    if (Object.keys(bezDna).length) zglos(wojS, "dna-brak", "info", `Osoby bez zapisanego DNA po nowaGra (${Object.keys(bezDna).join(", ")}; np. ${sc.nazwa}: ${Object.entries(bezDna).map(([r, n]) => `${r} ${n}`).join(", ")}) — DNA wyliczane z id/nazwiska (trwałe); sztab dostaje zapisane DNA dopiero w zapewnijDna przy wczytaniu, sędziowie nigdy`);
    // zderzenia DNA zawodników między światami są nieistotne (osobne gry) — tylko w obrębie świata
    void dnaGlobal;
    // kronika vs rok założenia (kluby z udokumentowanym rokiem, ligi regionalne)
    for (const k of Object.values(s.kluby)) {
      if (!k.zalozony || k.poziom < 4) continue;
      try {
        const h = historiaKlubu(s, k.id);
        if (!h) continue;
        const z = h.fakty.zalozony;
        if (z && z !== k.zalozony) zglos(wojK(k.id), "zalozenie-kronika", "błąd", `${k.nazwa}: kronika podaje założenie ${z}, dane klubu ${k.zalozony}`, k.nazwa);
        if (!z && k.zalozony) zglos(wojK(k.id), "zalozenie-kronika", "info", `${k.nazwa}: rok założenia ${k.zalozony} odrzucony przez kronikę jako niewiarygodny`, k.nazwa);
        if (!z) continue;
        for (const x of h.kalendarium) if (x.rok < z) zglos(wojK(k.id), "zalozenie-kronika", "błąd", `${k.nazwa}: wpis kroniki z ${x.rok} przed założeniem (${z}): „${x.tekst.slice(0, 80)}”`, k.nazwa);
        for (const l of h.legendy) if (l.od < z) zglos(wojK(k.id), "zalozenie-kronika", "błąd", `${k.nazwa}: legenda ${l.osoba.imie} ${l.osoba.nazwisko} od ${l.od}, przed założeniem (${z})`, k.nazwa);
        for (const x of h.sezony) { const rok = parseInt(String(x.sezon)); if (rok && rok < z) zglos(wojK(k.id), "zalozenie-kronika", "błąd", `${k.nazwa}: sezon ${x.sezon} w historii przed założeniem (${z})`, k.nazwa); }
      } catch (e) { zglos(wojK(k.id), "zalozenie-kronika", "ostrzeżenie", `${k.nazwa}: historiaKlubu rzuca wyjątek: ${(e as Error).message}`, k.nazwa); }
    }
  }
}
const czasSwiatMs = Date.now() - czasSwiat;

// ═══════════════════════ Naprawy (--napraw) ═══════════════════════
const wybraneProblemy = problemy.filter((p) => pasujeWoj(p.woj));
if (NAPRAW) {
  const zmienione = new Map<string, string>();
  const tekst = (p: string) => zmienione.get(p) ?? czytajPlik(p);
  for (const p of wybraneProblemy) {
    const lista = poprawki.get(p);
    if (!lista || p.kod === "kibice-asymetria") continue;
    let ok = true;
    for (const x of lista) {
      const t = tekst(x.plik);
      if (!t.includes(x.z)) { ok = false; continue; }
      zmienione.set(x.plik, t.split(x.z).join(x.na));
    }
    p.naprawiono = ok;
  }
  // symetria relacji kibiców: dopisanie brakujących wpisów w grupyKibicow.ts (literał obiektu = czysty JSON, wcięcie 1)
  const doWoj = dopiski.filter((d) => pasujeWoj(wojNazwy(d.klub)));
  if (doWoj.length) {
    const plik = "src/data/grupyKibicow.ts";
    const t = tekst(plik);
    const a = t.indexOf("= {") + 2, b = t.lastIndexOf("\n};") + 2;
    const lit = t.slice(a, b);
    const obj = JSON.parse(lit) as Record<string, Record<string, string[]>>;
    if (JSON.stringify(obj, null, 1) === lit) {
      for (const d of doWoj) { const g = obj[d.klub]; if (!g) continue; g[d.lista] = g[d.lista] ?? []; if (!g[d.lista].map(czyste).includes(d.kogo)) g[d.lista].push(d.kogo); }
      zmienione.set(plik, t.slice(0, a) + JSON.stringify(obj, null, 1) + t.slice(b));
      for (const p of wybraneProblemy) if (p.kod === "kibice-asymetria" && poprawki.has(p)) p.naprawiono = true;
    } else console.warn("grupyKibicow.ts: literał nie jest czystym JSON-em — symetrii nie poprawiam automatycznie.");
  }
  for (const [p, t] of zmienione) writeFileSync(join(KORZEN, p), t);
  console.log(`Naprawy: ${wybraneProblemy.filter((p) => p.naprawiono).length} problemów, zmienione pliki: ${[...zmienione.keys()].join(", ") || "—"}`);
}

// ═══════════════════════ Raport ═══════════════════════
mkdirSync(WYJ, { recursive: true });
const wgWoj = new Map<string, Problem[]>();
for (const p of wybraneProblemy) { if (!wgWoj.has(p.woj)) wgWoj.set(p.woj, []); wgWoj.get(p.woj)!.push(p); }
const WAGI: Waga[] = ["błąd", "ostrzeżenie", "info"];
const porz = [...wgWoj.keys()].sort((a, b) => (a === CENTRALNY ? 1 : 0) - (b === CENTRALNY ? 1 : 0) || a.localeCompare(b, "pl"));
const wynik = {
  data: new Date().toISOString(), filtr: FILTR, napraw: NAPRAW, swiatow, czasSwiatMs,
  kontrole: KONTROLE,
  podsumowanie: Object.fromEntries(WAGI.map((w) => [w, wybraneProblemy.filter((p) => p.waga === w).length])),
  wojewodztwa: porz.map((w) => ({
    woj: w, nowe: NOWE.has(w), problemy: wgWoj.get(w)!.sort((a, b) => WAGI.indexOf(a.waga) - WAGI.indexOf(b.waga) || a.kod.localeCompare(b.kod)),
  })),
};
const nazwaPl = FILTR ? `spojnosc-${slug(FILTR)}` : "spojnosc";
writeFileSync(join(WYJ, `${nazwaPl}.json`), JSON.stringify(wynik, null, 1));
writeFileSync(join(WYJ, `${nazwaPl}.html`), raportHtml(wynik));

console.log(`Światy (nowaGra): ${swiatow} w ${(czasSwiatMs / 1000).toFixed(1)} s`);
console.log(`Problemy: ${WAGI.map((w) => `${w} ${wynik.podsumowanie[w]}`).join(", ")}`);
for (const w of wynik.wojewodztwa) {
  const ile = (x: Waga) => w.problemy.filter((p) => p.waga === x).length;
  const kody = new Map<string, number>();
  for (const p of w.problemy) if (p.waga !== "info") kody.set(p.kod, (kody.get(p.kod) ?? 0) + 1);
  console.log(`  ${w.woj}${w.nowe ? " [z generatora — tylko raport]" : ""}: błędy ${ile("błąd")}, ostrzeżenia ${ile("ostrzeżenie")}, info ${ile("info")}${kody.size ? " — " + [...kody].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ") : ""}`);
}
console.log(`Raport: ${join(WYJ, nazwaPl + ".html")} (+ .json)`);
