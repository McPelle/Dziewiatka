// Tester łatki 1.11.2 — oryginalne oprawy meczów i oryginalne piłki meczowe w KAŻDEJ rozgrywce (sezon 2026/27). Bez przeglądarki:
//  1. KATALOG: wszystkie rozgrywki klubowe (ligi wszystkich ścieżek E…klasa C, STS PP każda runda, Superpuchar, puchary 16 ZPN
//     i okręgi, superpuchary ZPN, LM/LE/LK × 5 faz) i KAŻDY rodzaj meczu kadr × fazy (grupa, ćwierćfinał, półfinał, o 3. miejsce,
//     finał) × konfederacje × kategorie — każdy ma oprawę stadionu (plan) i piłkę meczową;
//  2. TOŻSAMOŚĆ Z BADANIA: nazwa na nośnikach = pełna oficjalna nazwa z partnerem tytularnym, barwy palety pochodzą z barw zbadanych
//     DLA TEJ rozgrywki (barwyZrodla), znane źródło danych i oficjalne logo (emblemat / logo edycji) — nie ogólny wzór;
//  3. PIŁKI: oczekiwane przypisanie (Ekstraklasa, 1.–3. Liga, ZPN, LM/LE/LK, LN, el. EURO/MŚ, EURO, MŚ + finały, konfederacje),
//     brak zapasowej piłki tam, gdzie badanie dało piłkę; stałe przypisanie producent → nasza marka; wersje zimowe; różne wzory;
//  4. bez prawdziwych producentów i nazw modeli w tekstach UI (nazwa piłki, podgląd), bez stacji TV;
//  5. PARYTET TRYBÓW i DETERMINIZM: mecze z gry (scenariusze oprawy TV: liga, PP, Superpuchar, UEFA, kadry) — ta sama oprawa
//     i ta sama piłka bez względu na tryb gry / klub gracza (menedżer gospodarza, gościa, zawodnik — jedno wywołanie silnika).
//   npx tsx scripts/latka1112/tester.ts [--szybko]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import fs from "node:fs";
import path from "node:path";
import { SCIEZKI } from "../../src/data/sciezki";
import { ZPN } from "../../src/engine/zpn";
import { PP_ZPN } from "../../src/engine/ppZpn";
import { zpnLigi, tozsamoscLigi, tozsamoscMeczu, tozsamoscPucharuOkregowego, tozsamoscPucharuPolski, tozsamoscPucharuZpn, tozsamoscSuperpucharu, tozsamoscUefa, tozsamoscSparingu, type TozsamoscRozgrywek } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import { logoOprawyReprezentacji, tozsamoscReprezentacji } from "../../src/engine/realizmMeczu/oprawaRozgrywek/reprezentacje";
import type { RundaPPOprawy } from "../../src/engine/realizmMeczu/oprawaRozgrywek/tozsamosc";
import { planOprawyStadionu, realizacjaTypowa, szczebelRozgrywek, type PlanOprawyStadionu } from "../../src/engine/oprawaStadionu";
import { PILKI, PRODUCENT_NA_MARKE, idPilkiRozgrywek, pilkaRozgrywek, type PilkaMeczu } from "../../src/engine/pilkaRozgrywek";
import { podpisWzoru } from "../../src/engine/pilkaRozgrywek/wzory";
import { pilkaDlaMeczu } from "../../src/engine/pilki";
import { MARKA } from "../../src/engine/generatorKorkow/marki";
import type { ReprRodzaj } from "../../src/engine/generatorNaszywek/typy";
import { ustawTryb } from "../../src/engine/tryby";
import { umowyKlubu } from "../../src/engine/generatorReklamStroju/sponsorzyKlubu";
import type { StanGry } from "../../src/engine/types";
import type { MeczLive } from "../../src/engine/meczNaZywo";
// Parytet trybów: piłka gospodarza („gospodarz:<marka>”) bierze markę z umowy producenta strojów gospodarza — dla klubu gracza
// prawdziwa umowa (s.sponsorzy, 1.6.3), dla AI przetarg okresowy (P2, 17.12). Przełączenie s.mojKlub zmienia więc ŹRÓDŁO marki
// (zamierzone); odcisk parytetu liczy piłkę gospodarza zawsze z jednego źródła (umowa jak dla klubu AI w bieżącym sezonie).
const pilkaParytet = (s: StanGry, m: MeczLive): PilkaMeczu => {
  const kd = s.kluby[m.dom.klubId];
  const producent = kd ? umowyKlubu({ mojKlub: "", sezon: s.sezon }, kd).find((x) => x.typ === "producent")?.nazwa : undefined;
  return pilkaRozgrywek(tozsamoscMeczu(s, m), { nazwa: kd?.nazwa, producent });
};


ustawZiarno(1112);
const SZYBKO = process.argv.includes("--szybko");
const log = console.log; const cisza = () => { console.log = () => {}; console.warn = () => {}; }; const glos = () => { console.log = log; };
let bledy = 0, ok = 0;
const spr = (w: boolean, t: string) => { if (w) ok++; else { bledy++; log(`✘ ${t}`); } };
type T = TozsamoscRozgrywek;

/** Prawdziwi producenci piłek i nazwy ich modeli — nie mogą trafić do tekstów gry (tylko komentarze w kodzie). */
const PRAWDZIWE_PILKI = /\b(adidas|select|kipsta|decathlon|molten|puma|kelme|nike|erima|keeza|jako|macron|mitre|derbystar|derby star|joma|uhlsport|umbro|hummel|trionda|fussballliebe|starball|tiro|cyclone|senzor|vantaggio|cumbre|khuzama|itri|rihla|jabulani|brillant|orbita|telstar|tango|uniforia|conext|pinnacle|accentus|flight)\b/i;
const NADAWCY = /(canal\s*\+|polsat|\btvp\b|eleven|viaplay|\btvn\b|dazn|\bsky\b|youtube|facebook|https?:|www\.)/i;

// ══ KATALOG ══
const katalog: T[] = [];
{
  const ligi = new Map<string, number>();
  for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => { if (!ligi.has(l.nazwa)) ligi.set(l.nazwa, i + 1); });
  for (const [n, p] of ligi) for (const t of zpnLigi(n) || p <= 4 ? [tozsamoscLigi(n, p)] : Object.values(ZPN).map((z) => tozsamoscLigi(n, p, false, z))) katalog.push(t);
  for (const r of ["wstepna", "1/32", "1/16", "1/8", "1/4", "1/2", "final"] as RundaPPOprawy[]) katalog.push(tozsamoscPucharuPolski(r));
  katalog.push(tozsamoscSuperpucharu());
  for (const z of Object.values(ZPN)) {
    const reg = PP_ZPN[z.kod];
    for (const r of reg?.rundyII ?? ["Finał"]) katalog.push(tozsamoscPucharuZpn(z, r));
    const okregi = Object.keys(reg?.kwoty ?? {}).length ? Object.keys(reg!.kwoty!) : z.okregi;
    for (const o of okregi) katalog.push(tozsamoscPucharuOkregowego(z, o, reg?.nazwaEtapuI ?? "etap podokręgowy"));
    katalog.push(tozsamoscSuperpucharu(z));
  }
  for (const u of ["LM", "LE", "LK"] as const) for (const f of ["eliminacje", "playoff", "ligowa", "pucharowa", "final"] as const) katalog.push(tozsamoscUefa(u, f));
  katalog.push(tozsamoscSparingu());
}
/** Każdy rodzaj meczu kadr × fazy × konfederacje (to, co gra tworzy w kalendarzu kadr i świecie reprezentacji). */
type RR = { repr: ReprRodzaj; kat: string; rok: number; skrot: string; konf: string; nazwa: string; organizator: string };
const KADRY: { r: RR; fazy: string[]; ocz: (f: string) => string | null }[] = [];
{
  const FAZY_T = ["Grupa A — 1. kolejka", "1/8 finału", "Ćwierćfinał", "Półfinał", "Mecz o 3. miejsce", "Finał"];
  const FAZY_EL = ["Grupa G — 5. kolejka", "Baraże — półfinał", "Baraże — finał"];
  const fin = (f: string) => /półfina|o 3\. miejsce|^fina/i.test(f);
  const R = (repr: ReprRodzaj, skrot: string, nazwa: string, konf = "UEFA", organizator = "UEFA", kat = "A", rok = 2027): RR => ({ repr, kat, rok, skrot, konf, nazwa, organizator });
  KADRY.push(
    { r: R("eliminacjeMS", "el. MŚ 2030", "Eliminacje MŚ 2030", "UEFA", "UEFA", "A", 2030), fazy: FAZY_EL, ocz: () => "LNel" },
    { r: R("eliminacjeMS", "el. MŚ 2030", "Eliminacje MŚ 2030 (CONMEBOL)", "CONMEBOL", "FIFA", "A", 2030), fazy: ["10. kolejka"], ocz: () => "CONMEBOL" },
    { r: R("eliminacjeMS", "el. MŚ 2030", "Eliminacje MŚ 2030 (AFC)", "AFC", "FIFA", "A", 2030), fazy: ["Runda 3 — grupa B"], ocz: () => "AFC" },
    { r: R("eliminacjeMS", "el. MŚ 2030", "Eliminacje MŚ 2030 (OFC)", "OFC", "FIFA", "A", 2030), fazy: ["Finał OFC"], ocz: () => "neutralna" },
    { r: R("turniejMS", "MŚ 2030", "Mistrzostwa Świata 2030", "FIFA", "FIFA", "A", 2030), fazy: FAZY_T, ocz: (f) => (fin(f) ? "MSfinal" : "MS") },
    { r: R("eliminacjeME", "el. EURO 2028", "Eliminacje EURO 2028", "UEFA", "UEFA", "A", 2027), fazy: FAZY_EL, ocz: () => "LNel" },
    { r: R("turniejME", "EURO 2028", "EURO 2028", "UEFA", "UEFA", "A", 2028), fazy: FAZY_T, ocz: (f) => (fin(f) ? "EUROfinal" : "EURO") },
    { r: R("turniej", "EURO 2028", "EURO 2028", "UEFA", "UEFA", "A", 2028), fazy: ["Grupa B — 2. kolejka", "Finał"], ocz: (f) => (fin(f) ? "EUROfinal" : "EURO") },
    { r: R("ligaNarodow", "LN 2026/27", "Liga Narodów 2026/27", "UEFA", "UEFA", "A", 2026), fazy: ["Dywizja A — 3. kolejka", "Ćwierćfinał"], ocz: () => "LN" },
    { r: R("ligaNarodowFinaly", "Finały LN 2027", "Finały Ligi Narodów 2027", "UEFA", "UEFA", "A", 2027), fazy: ["Półfinał", "Mecz o 3. miejsce", "Finał"], ocz: () => "LN" },
    { r: R("kontynentalny", "Copa América 2028", "Copa América 2028", "CONMEBOL", "CONMEBOL", "A", 2028), fazy: FAZY_T, ocz: () => "CONMEBOL" },
    { r: R("kontynentalny", "Puchar Narodów Afryki 2027", "Puchar Narodów Afryki 2027", "CAF", "CAF", "A", 2027), fazy: FAZY_T, ocz: () => "CAF" },
    { r: R("kontynentalny", "Puchar Azji 2027", "Puchar Azji 2027", "AFC", "AFC", "A", 2027), fazy: FAZY_T, ocz: () => "AFC" },
    { r: R("kontynentalny", "Złoty Puchar 2027", "Złoty Puchar CONCACAF 2027", "CONCACAF", "CONCACAF", "A", 2027), fazy: FAZY_T, ocz: () => "CONCACAF" },
    { r: R("kontynentalny", "Puchar Narodów OFC 2028", "Puchar Narodów OFC 2028", "OFC", "OFC", "A", 2028), fazy: ["Finał"], ocz: () => "neutralna" },
    { r: R("eliminacjeKontynentalne", "el. PNA 2027", "Eliminacje PNA 2027", "CAF", "CAF", "A", 2026), fazy: ["Grupa C — 4. kolejka"], ocz: () => "CAF" },
    { r: R("eliminacjeKontynentalne", "el. Puchar Azji 2027", "Eliminacje Pucharu Azji 2027", "AFC", "AFC", "A", 2026), fazy: ["Runda 3"], ocz: () => "AFC" },
    { r: R("olimpijski", "IO 2028", "Turniej olimpijski 2028", "FIFA", "FIFA", "U23", 2028), fazy: FAZY_T, ocz: () => "neutralna" },
    { r: R("msU20", "MŚ U-20 2027", "Mistrzostwa Świata U-20 2027", "FIFA", "FIFA", "U20", 2027), fazy: FAZY_T, ocz: () => "neutralna" },
    { r: R("msU17", "MŚ U-17 2027", "Mistrzostwa Świata U-17 2027", "FIFA", "FIFA", "U17", 2027), fazy: FAZY_T, ocz: () => "neutralna" },
    { r: R("turniejU21", "EURO U-21 2027", "EURO U-21 2027", "UEFA", "UEFA", "U21", 2027), fazy: FAZY_T, ocz: () => "neutralna" },
    { r: R("turniejU19", "EURO U-19 2027", "EURO U-19 2027", "UEFA", "UEFA", "U19", 2027), fazy: ["Grupa A — 1. kolejka", "Półfinał", "Finał"], ocz: () => "neutralna" },
    { r: R("turniejU17", "EURO U-17 2027", "EURO U-17 2027", "UEFA", "UEFA", "U17", 2027), fazy: ["Grupa A — 1. kolejka", "Finał"], ocz: () => "neutralna" },
    { r: R("eliminacjeU21", "el. EURO U-21 2027", "Eliminacje EURO U-21 2027", "UEFA", "UEFA", "U21", 2026), fazy: ["Grupa D — 6. kolejka"], ocz: () => "neutralna" },
    { r: R("eliminacjeU19", "el. EURO U-19 2027", "Eliminacje EURO U-19 2027", "UEFA", "UEFA", "U19", 2026), fazy: ["Runda 1 — grupa 3", "Runda elitarna"], ocz: () => "neutralna" },
    { r: R("eliminacjeU17", "el. EURO U-17 2027", "Eliminacje EURO U-17 2027", "UEFA", "UEFA", "U17", 2026), fazy: ["Runda 1 — grupa 5", "Runda 2"], ocz: () => "neutralna" },
    { r: R("towarzyski", "", "Mecze towarzyskie", "UEFA", "UEFA", "A", 2026), fazy: ["towarzyski"], ocz: () => null },
    { r: R("towarzyski", "", "Mecze towarzyskie", "UEFA", "UEFA", "U21", 2026), fazy: ["towarzyski"], ocz: () => null },
  );
}
const WSZYSTKIE_REPR: ReprRodzaj[] = ["towarzyski", "ligaNarodow", "ligaNarodowFinaly", "eliminacjeME", "turniejME", "eliminacjeMS", "turniejMS", "turniej", "eliminacjeU21", "turniejU21", "eliminacjeU19", "turniejU19", "eliminacjeU17", "turniejU17", "msU20", "msU17", "kontynentalny", "eliminacjeKontynentalne", "olimpijski"];
spr(WSZYSTKIE_REPR.every((r) => KADRY.some((k) => k.r.repr === r)), `tester obejmuje każdy rodzaj meczu kadr (${WSZYSTKIE_REPR.filter((r) => !KADRY.some((k) => k.r.repr === r)).join(", ")})`);

// ══ 1–3. OPRAWA I PIŁKA KAŻDEJ ROZGRYWKI ══
const czysty = (t: T) => (t.rodzaj === "uefa" && !/:(eliminacje|playoff)$/.test(t.klucz)) || (t.rodzaj === "pucharPolski" && ["1/4", "1/2", "final"].includes(t.klucz.slice(3))) || t.rodzaj === "superpuchar" || t.rodzaj === "reprezentacja";
const ledSz = (t: T) => { const sz = szczebelRozgrywek(t); return sz ? ["ekstraklasa", "1liga", "2liga"].includes(sz) : ["uefa", "superpuchar", "reprezentacja", "pucharPolski"].includes(t.rodzaj); };
const planDla = (t: T) => planOprawyStadionu({ t: { ...t, realizacja: realizacjaTypowa(t) }, czysty: czysty(t), led: ledSz(t) });
const hex = (c: string) => c.trim().toLowerCase().replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/, "#$1$1$2$2$3$3");
const rgb = (c: string) => { const h = hex(c); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const odl = (a: string, b: string) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const hsl = (c: string) => { const [r, g, b] = rgb(c).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)); let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: sat, l }; };
/** Barwa palety pochodzi z barw zbadanych dla TEJ rozgrywki: ta sama barwa albo jej odcień (przyciemnienie tła pod czytelność
 *  napisów, rozjaśnienie akcentu) — ten sam ton (±30°: odcień szczebla); barwy neutralne (biel/czerń/szarość) — gdy rozgrywki je mają albo jako napis. */
const zBadania = (c: string, zr: string[]) => {
  const a = hsl(c); if (zr.some((z) => odl(c, z) < 40)) return true;
  if (a.s < 0.18 || a.l < 0.07 || a.l > 0.93) return true; // neutralna (napis/tło bez barwy)
  return zr.some((z) => { const b = hsl(z); if (b.s < 0.18) return false; const dh = Math.abs(a.h - b.h); return Math.min(dh, 360 - dh) <= 30; });
};
const tekstyPlanu = (p: PlanOprawyStadionu) => [p.tablicaCentralna, p.luk, p.postument?.plansza, p.koloSrodkowe, p.owijki, p.kubiki, p.banerZwiazku, ...p.flagi].filter(Boolean).flatMap((x) => [x!.tekst, x!.pod ?? ""]);

/** Oczekiwana pełna nazwa na nośnikach (zgłoszenie gracza: nazwa z partnerem tytularnym). */
const NAZWA_OCZ: [RegExp, RegExp][] = [
  [/^liga:.*Ekstraklasa/, /^PKO BP EKSTRAKLASA$/], [/^liga:Betclic 1\. Liga/, /^BETCLIC 1\. LIGA$/], [/^liga:Betclic 2\. Liga/, /^BETCLIC 2\. LIGA$/],
  [/^liga:Betclic 3\. Liga/, /^BETCLIC 3\. LIGA/], [/^pp:/, /^STS PUCHAR POLSKI$/], [/^sp$/, /^STS SUPERPUCHAR POLSKI$/],
  [/^LM:/, /LIGA MISTRZÓW/], [/^LE:/, /LIGA EUROPY/], [/^LK:/, /LIGA KONFERENCJI/],
];
const PILKA_OCZ: [RegExp, string | null][] = [
  [/^liga:.*Ekstraklasa/, "ekstraklasa"], [/^liga:Betclic 1\. Liga/, "1liga"], [/^liga:Betclic 2\. Liga/, "2liga"], [/^liga:Betclic 3\. Liga/, "3liga"],
  [/^LM:final/, "LMfinal"], [/^LM:/, "LM"], [/^LE:/, "LE"], [/^LK:/, "LK"], [/^(pp|sp|pucharZPN|superpucharZPN|pucharOkr|sparing)/, null],
];

log("══ 1. KATALOG: oprawa i piłka każdej rozgrywki ══");
const wiersze: { k: string; nazwa: string; tlo: string; pilka: PilkaMeczu; elementy: number; logo: boolean; zr: string }[] = [];
const sprawdzRozgrywke = (t: T, oczPilka: string | null | undefined, kadraLogo?: boolean) => {
  const p = planDla(t), b = pilkaRozgrywek(t, { nazwa: "Gospodarz testowy", producent: undefined });
  spr(!!p && Array.isArray(p.ceremonia) && p.ceremonia[0] === "wyjscie", `${t.klucz}: plan oprawy z ceremonią`);
  spr(!!b && !!b.nazwa && !!b.marka.id && !!MARKA[b.marka.id], `${t.klucz}: piłka meczowa z marką z rejestru gry`);
  // tożsamość z badania
  spr(!!t.nazwaStadion && !!t.barwyZrodla?.length && !!t.zrodloDanych && t.zrodloDanych !== "brak", `${t.klucz}: nazwa/barwy/źródło tożsamości (${t.zrodloDanych})`);
  spr(zBadania(t.paleta.tlo, t.barwyZrodla) && zBadania(t.paleta.akcent, t.barwyZrodla), `${t.klucz}: barwy oprawy z barw zbadanych dla rozgrywek (tło ${t.paleta.tlo}, akcent ${t.paleta.akcent} ∉ ${t.barwyZrodla.join(" ")})`);
  const logo = !!(t.plikLogo || t.logoObraz || t.logo) || !!kadraLogo;
  spr(logo || t.rodzaj === "sparing", `${t.klucz}: oficjalne logo rozgrywek (emblemat / logo edycji)`);
  for (const [rk, rn] of NAZWA_OCZ) if (rk.test(t.klucz)) spr(rn.test(t.nazwaStadion), `${t.klucz}: pełna oficjalna nazwa na nośnikach (${t.nazwaStadion})`);
  for (const x of tekstyPlanu(p)) spr(!NADAWCY.test(x) && !/undefined|NaN|null/.test(x), `${t.klucz}: napis oprawy bez stacji TV i pustych pól (${x})`);
  if (p.luk || p.tablicaCentralna || p.koloSrodkowe) spr([p.luk, p.tablicaCentralna, p.koloSrodkowe].filter(Boolean).every((x) => x!.tekst === t.nazwaStadion), `${t.klucz}: łuk/tablica/koło z nazwą rozgrywek (${[p.luk, p.tablicaCentralna, p.koloSrodkowe].filter(Boolean).map((x) => x!.tekst).join(" | ")})`);
  if (p.luk || p.koloSrodkowe || p.postument) spr(!!p.logo || !!kadraLogo, `${t.klucz}: nośniki oprawy z logo rozgrywek`);
  // piłka
  const id = idPilkiRozgrywek(t);
  if (oczPilka !== undefined) spr(id === oczPilka, `${t.klucz}: piłka ${id ?? "gospodarza"} (oczekiwana ${oczPilka ?? "gospodarza"})`);
  if (id && PILKI[id] && PILKI[id].pewnosc !== "niepotwierdzone") spr(b.oficjalna && b.id === id && !b.id.startsWith("gospodarz"), `${t.klucz}: badanie dało piłkę ${id} — bez zapasowej (${b.id})`);
  // (nazwa rozgrywek w dopisku może zawierać oficjalnego partnera tytularnego ligi, np. „KEEZA 4 Liga ZZPN” — to nazwa ligi, nie piłki)
  spr(!PRAWDZIWE_PILKI.test(b.nazwa.split(" — ")[0]) && !PRAWDZIWE_PILKI.test(b.model) && !PRAWDZIWE_PILKI.test(b.marka.nazwa), `${t.klucz}: nazwa piłki bez prawdziwego producenta/modelu (${b.nazwa})`);
  spr(b.zimowa.baza !== b.barwy.baza || b.zimowaProducenta, `${t.klucz}: piłka ma wersję zimową`);
  wiersze.push({ k: t.klucz, nazwa: t.nazwaStadion, tlo: t.paleta.tlo, pilka: b, elementy: tekstyPlanu(p).length, logo, zr: t.zrodloDanych });
};
for (const t of katalog) {
  const o = PILKA_OCZ.find(([r]) => r.test(t.rodzaj === "liga" ? t.klucz : t.rodzaj === "pucharZPN" ? "pucharZPN" : t.rodzaj === "superpucharZPN" ? "superpucharZPN" : t.rodzaj === "pucharOkregowy" ? "pucharOkr" : t.rodzaj === "sparing" ? "sparing" : t.klucz));
  sprawdzRozgrywke(t, o ? o[1] : undefined);
}
let kadrMeczy = 0;
for (const k of KADRY) for (const f of k.fazy) {
  const logo = logoOprawyReprezentacji(undefined, k.r as never, { id: `${k.r.repr}${k.r.rok}`, def: /^el|eliminacje/.test(k.r.repr) ? "el" : k.r.repr === "towarzyski" ? "tow" : "turniej", skrot: k.r.skrot, konf: k.r.konf, kat: k.r.kat, rok: k.r.rok, nazwa: k.r.nazwa } as never);
  const t = tozsamoscReprezentacji(k.r as never, logo, f);
  spr(!!logo || k.r.repr === "towarzyski", `${t.klucz} ${f}: logo edycji rozgrywek kadr`);
  sprawdzRozgrywke(t, k.ocz(f), !!logo); kadrMeczy++;
  const p = planDla(t);
  if (k.r.repr !== "towarzyski") spr(p.ceremonia.includes("hymnyNarodowe"), `${t.klucz} ${f}: hymny narodowe w ceremonii`);
  if (k.r.organizator === "FIFA" && k.r.repr === "turniejMS") spr(p.hymnRozgrywek === "hymn FIFA", `${t.klucz}: hymn FIFA przy wyjściu`);
}
log(`  rozgrywek klubowych: ${katalog.length} · meczów kadr (rodzaj × faza × konfederacja): ${kadrMeczy} · rodzajów kadr: ${new Set(KADRY.map((k) => k.r.repr)).size}/${WSZYSTKIE_REPR.length}`);
{
  // UEFA: hymn rozgrywek od play-off, nie w eliminacjach
  spr(planDla(tozsamoscUefa("LM", "ligowa")).hymnRozgrywek === "hymn Ligi Mistrzów" && !planDla(tozsamoscUefa("LM", "eliminacje")).hymnRozgrywek, "LM: hymn rozgrywek w fazie ligowej, bez hymnu w eliminacjach");
  // Ekstraklasa 2026/27: jubileuszowe logo i królewski błękit identyfikacji (ekstraklasa.org)
  const ek = katalog.find((t) => /Ekstraklasa/.test(t.klucz))!;
  spr(ek.plikLogo === "ekstraklasa_100" && hex(ek.paleta.tlo) === "#001fc2" && hex(ek.paleta.akcent) === "#c49a6c", `PKO BP Ekstraklasa: logo 100-lecia i barwy 2026/27 (${ek.plikLogo}, ${ek.paleta.tlo}, ${ek.paleta.akcent})`);
  const l1 = katalog.find((t) => /^liga:Betclic 1\. Liga/.test(t.klucz))!;
  spr(hex(l1.paleta.tlo) === "#e41c2b" && l1.plikLogo === "1liga", `Betclic 1. Liga: czerwień emblematu i emblemat ligi (${l1.paleta.tlo}, ${l1.plikLogo})`);
  // nie ogólny wzór: rozgrywki centralne mają różne nazwy i palety
  const centr = ["ekstraklasa", "1liga", "2liga", "3liga"].map((sz) => katalog.find((t) => szczebelRozgrywek(t) === sz)!).concat([tozsamoscPucharuPolski("1/16"), tozsamoscSuperpucharu(), tozsamoscUefa("LM", "ligowa"), tozsamoscUefa("LE", "ligowa"), tozsamoscUefa("LK", "ligowa")]);
  spr(new Set(centr.map((t) => t.nazwaStadion)).size === centr.length && new Set(centr.map((t) => `${t.paleta.tlo}|${t.paleta.akcent}`)).size >= centr.length - 2, `rozgrywki centralne i UEFA — własne nazwy i palety (${centr.map((t) => `${t.nazwaStadion} ${t.paleta.tlo}/${t.paleta.akcent}`).join(" · ")})`);
  // ligi ZPN: barwy z emblematu ligi albo znaku ZPN
  const zpnL = katalog.filter((t) => t.rodzaj === "liga" && !["ekstraklasa", "1liga", "2liga", "3liga"].includes(szczebelRozgrywek(t) ?? ""));
  spr(zpnL.every((t) => /^(logo|znak):/.test(t.zrodloDanych)), `ligi ZPN — barwy z emblematu ligi / znaku związku (${zpnL.filter((t) => !/^(logo|znak):/.test(t.zrodloDanych)).slice(0, 4).map((t) => `${t.klucz} ${t.zrodloDanych}`).join(", ")})`);
}

// ══ 3. PIŁKI: przypisania, marki, zima, wzory ══
log("\n══ 3. PIŁKI MECZOWE 2026/27 ══");
{
  const OCZ_MARKI: Record<string, string> = { adidas: "strefa", select: "fjerda", kipsta: "orkan", molten: "hayate", puma: "vigor", kelme: "remate", nike: "aero", erima: "haldner", keeza: "murawa", jako: "kadar", macron: "calvetta" };
  spr(JSON.stringify(PRODUCENT_NA_MARKE) === JSON.stringify(OCZ_MARKI), "stałe przypisanie producent → nasza marka (bez zmian między wersjami)");
  spr(Object.isFrozen(PRODUCENT_NA_MARKE), "przypisanie producent → marka zamrożone");
  spr(new Set(Object.values(PRODUCENT_NA_MARKE)).size === Object.keys(PRODUCENT_NA_MARKE).length, "przypisanie różnowartościowe (każdy producent — inna nasza marka)");
  spr(Object.values(PRODUCENT_NA_MARKE).every((m) => !!MARKA[m]), "każda marka piłek istnieje w rejestrze marek gry");
  for (const d of Object.values(PILKI)) {
    spr(!PRAWDZIWE_PILKI.test(d.model), `${d.id}: nasz model bez prawdziwej nazwy (${d.model})`);
    spr(/^#[0-9a-f]{6}$/i.test(d.barwy.baza) && /^#[0-9a-f]{6}$/i.test(d.zimowa.baza), `${d.id}: barwy piłki i wersji zimowej`);
    const zh = rgb(d.zimowa.baza); spr(d.zimowaProducenta || (zh[0] > 200 && zh[1] > 80 && zh[1] < 170 && zh[2] < 80), `${d.id}: wersja zimowa widoczna na śniegu (${d.zimowa.baza})`);
  }
  spr(PILKI.MS.zimowaProducenta && PILKI.LN.zimowaProducenta, "MŚ i Liga Narodów — zimowa wersja producenta (z badania)");
  const wz = [...new Set(Object.values(PILKI).map((d) => d.wzor))];
  const podp = wz.map((w) => podpisWzoru(w, 24).map((x) => x.toFixed(2)).join(","));
  spr(new Set(podp).size === wz.length || wz.length - new Set(podp).size <= 1, `wzory paneli są różne (${wz.length} wzorów, ${new Set(podp).size} różnych podpisów)`);
  // ZPN z badania
  const zpnBad: [string, string, string | null][] = [["zachodniopomorskie", "4liga", "zzpn"], ["zachodniopomorskie", "B", "zzpn"], ["zachodniopomorskie", "C", null], ["mazowieckie", "4liga", "mazKipsta"], ["mazowieckie", "5liga", "mazKipsta"], ["małopolskie", "4liga", "mzpnErima"], ["pomorskie", "4liga", "odlamki"], ["warmińsko-mazurskie", "4liga", "odlamki"], ["dolnośląskie", "4liga", "odlamkiKp"], ["śląskie", "4liga", null], ["wielkopolskie", "4liga", null], ["mazowieckie", "okregowa", null]];
  for (const [woj, sz, ocz] of zpnBad) {
    const z = Object.values(ZPN).find((x) => x.woj === woj)!;
    const ligaZ = katalog.find((t) => t.rodzaj === "liga" && szczebelRozgrywek(t) === sz && t.zpn === z.kod);
    if (!ligaZ) { log(`  (brak ligi ${woj} ${sz} w katalogu)`); continue; }
    spr(idPilkiRozgrywek(ligaZ) === ocz, `${ligaZ.klucz}: piłka ZPN ${idPilkiRozgrywek(ligaZ)} (oczekiwana ${ocz ?? "gospodarza"})`);
  }
  // źródła UI nie zawierają prawdziwych producentów (poza komentarzami)
  for (const f of ["src/engine/pilkaRozgrywek/index.ts", "src/engine/pilkaRozgrywek/katalog.ts", "src/ui/three/pilkaTekstura.ts", "src/ui/PodgladPilki.tsx", "src/engine/pilki.ts"]) {
    const kod = fs.readFileSync(path.join(__dirname, "../..", f), "utf8").replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, "");
    const napisy = [...kod.matchAll(/(["'`])((?:\\.|(?!\1).)*)\1/g)].map((x) => x[2]).filter((s) => !/^(adidas|select|kipsta|molten|puma|kelme|nike|erima|keeza|jako|macron)$/.test(s)); // klucze producentów (tylko w kodzie)
    const zle = napisy.filter((s) => PRAWDZIWE_PILKI.test(s));
    spr(zle.length === 0, `${f}: teksty bez prawdziwych producentów/modeli (${zle.slice(0, 4).join(" | ")})`);
  }
}

// ══ 4. TABELA ══
log("\n══ 4. ROZGRYWKI → OPRAWA I PIŁKA (wybór) ══");
for (const w of wiersze.filter((x, i, a) => a.findIndex((y) => y.pilka.id === x.pilka.id && y.nazwa === x.nazwa) === i).filter((x) => !/^liga:.*(\bKlasa\b|\bklasa\b|IV liga|V liga|okręg)/i.test(x.k)).slice(0, 70))
  log(`  ${w.k.slice(0, 44).padEnd(44)} ${w.nazwa.slice(0, 30).padEnd(30)} ${w.tlo} ${w.logo ? "logo" : "    "} │ ${w.pilka.marka.nazwa} ${w.pilka.model} (${w.pilka.pewnosc})`);

// ══ 5. PARYTET TRYBÓW I DETERMINIZM — mecze z gry ══
async function mecze() {
  log("\n══ 5. PARYTET TRYBÓW (menedżer gospodarza / gościa / zawodnik) I DETERMINIZM ══");
  const { SCENARIUSZE, przygotujScen } = await import("../oprawa-tv/scenariusze");
  const OCZ: Record<string, string | null> = { ekstraklasa: "ekstraklasa", "1liga": "1liga", "2liga": "2liga", "3liga": "3liga", "4liga": null, okregowka: null, klasaB: null, pp_116: null, pp_final: null, superpuchar: null, pp_zpn: null, lm_elim: "LM", lm_liga: "LM", le_puchar: "LE", lk_po: "LK", kadra_pl: "LNel", kadra_ms_final: "MSfinal", kadra_pna: "CAF", kadra_euro: "EURO", kadra_tow: null, sparing: null };
  for (const sc of SCENARIUSZE) {
    cisza(); let d; try { d = await przygotujScen(sc); } catch (e) { glos(); spr(false, `${sc.id}: scenariusz (${(e as Error).message})`); continue; } glos();
    const { s, m } = d;
    const t = tozsamoscMeczu(s, m), b = pilkaDlaMeczu(s, m);
    const odcisk = () => { const tt = tozsamoscMeczu(s, m); const pp = planOprawyStadionu({ t: { ...tt, realizacja: realizacjaTypowa(tt) }, czysty: false, led: true }); return JSON.stringify([tt.nazwaStadion, tt.paleta, tt.plikLogo ?? tt.logoObraz?.uri.slice(0, 40), pp, pilkaParytet(s, m)]); };
    const o0 = odcisk();
    spr(odcisk() === o0, `${sc.id}: determinizm (dwa wywołania — ten sam wynik)`);
    // tryb gry i klub gracza: menedżer gospodarza → gościa → kariera zawodnika (flaga) → sezon jednej rundy
    const moj = s.mojKlub; const st = s as unknown as Record<string, unknown>;
    s.mojKlub = m.gosc.klubId; const o1 = odcisk();
    st.karieraZawodnika = { zawodnikId: m.dom.klubId }; st.trybKariery = "zawodnik"; const o2 = odcisk();
    try { cisza(); ustawTryb(s, "runda"); } catch { /* tryb poza karierą */ } finally { glos(); }
    const o3 = odcisk();
    s.mojKlub = moj; delete st.karieraZawodnika; delete st.trybKariery;
    spr(o1 === o0 && o2 === o0 && o3 === o0, `${sc.id}: ta sama oprawa i piłka w obu karierach i trybach`);
    const ocz = OCZ[sc.id];
    if (ocz !== undefined) spr(ocz === null ? b.id.startsWith("gospodarz") : b.id === ocz, `${sc.id}: piłka meczu ${b.id} (oczekiwana ${ocz ?? "gospodarza"})`);
    spr(!PRAWDZIWE_PILKI.test(b.nazwa), `${sc.id}: nazwa piłki w relacji bez prawdziwych marek (${b.nazwa})`);
    log(`  ${sc.id.padEnd(15)} ${t.nazwaStadion.slice(0, 34).padEnd(34)} │ ${b.nazwa}`);
  }
}

(async () => {
  if (!SZYBKO) await mecze();
  log(`\n${bledy ? "✘" : "✔"} łatka 1.11.2: ${ok} sprawdzeń OK, ${bledy} błędów`);
  process.exit(bledy ? 1 : 0);
})();
