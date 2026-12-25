// Tester łatki 1.11 (silnik 3D cz. 3: oprawa TV, stadion, światło i murawa). Bez przeglądarki i bez builda:
//  1. KATALOG — każde rozgrywki w grze (ligi wszystkich ścieżek E…klasa C, STS PP każda runda, Superpuchar, puchary 16 ZPN
//     i ich okręgi, superpuchary ZPN, LM/LE/LK × 5 faz, kadry: eliminacje, turnieje, finał MŚ, towarzyski) dostają profil
//     oprawy TV (engine/realizmMeczu/oprawaTV) i plan oprawy stadionu (engine/oprawaStadionu) — bez braków i bez złego
//     zapasowego wariantu; skala od pełnej realizacji do nagrania z trybuny maleje razem z liczbą grafik;
//  2. MECZE NA ŻYWO (scenariusze scripts/oprawa-tv: ten sam stan gry co w grze) — „czysty stadion” (engine/reklamyStadionu)
//     tylko w fazach UEFA od fazy ligowej, STS PP od 1/4, Superpucharze i meczach kadr; tablica centralna nigdy na czystym;
//  3. brak prawdziwych stacji TV i logotypów w tekstach oprawy i w module 3D (żadnych plików graficznych, tylko napisy);
//  4. poziomy jakości (auto-jakość 1.8): niski wyłącza ciężkie elementy, wysoki włącza wszystkie, zależność monotoniczna;
//  5. siatka bramki: lokalny worek w miejscu trafienia, nieruchome brzegi, wygaszenie po czasie reakcji;
//  6. KOSZT 3D (zastępczy pomiar fps — bez GPU): scena oprawy zbudowana w Node (zaślepka canvas) — wywołania rysowania,
//     trójkąty i czas JS na klatkę wg poziomu jakości, porównane z budżetem sceny meczu z pomiaru 1.8.
//   npx tsx scripts/latka111/tester.ts [--szybko]   (--szybko: bez meczów na żywo)
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import * as THREE from "three";
import { SCIEZKI } from "../../src/data/sciezki";
import { ZPN } from "../../src/engine/zpn";
import { PP_ZPN } from "../../src/engine/ppZpn";
import { zpnLigi, tozsamoscLigi, tozsamoscPucharuOkregowego, tozsamoscPucharuPolski, tozsamoscPucharuZpn, tozsamoscSuperpucharu, tozsamoscUefa, tozsamoscSparingu, type OprawaRozgrywek, type TozsamoscRozgrywek } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import { tozsamoscReprezentacji } from "../../src/engine/realizmMeczu/oprawaRozgrywek/reprezentacje";
import type { RundaPPOprawy } from "../../src/engine/realizmMeczu/oprawaRozgrywek/tozsamosc";
import { profilOprawyTV, type ProfilOprawyTV } from "../../src/engine/realizmMeczu/oprawaTV";
import { CIEZKIE_ELEMENTY, KOLEJNOSC_SKALI, elementyPlanu, elementyWgJakosci, planOprawyStadionu, poziomJakosci, realizacjaTypowa, szczebelRozgrywek, type PlanOprawyStadionu, type SkalaTV } from "../../src/engine/oprawaStadionu";
import { planBandTV } from "../../src/engine/reklamyStadionu/bandyTV";
import { ugiecieSiatki, CZAS_REAKCJI } from "../../src/ui/three/siatkaReakcja";

ustawZiarno(111);
const SZYBKO = process.argv.includes("--szybko");
const log = console.log; const cisza = () => { console.log = () => {}; console.warn = () => {}; }; const glos = () => { console.log = log; };
let bledy = 0, ok = 0;
const spr = (w: boolean, t: string) => { if (w) ok++; else { bledy++; log(`✘ ${t}`); } };
const NADAWCY = /(canal\s*\+|polsat|\btvp\b|eleven|viaplay|\btvn\b|dazn|\bsky\b|\bbbc\b|\bespn\b|\bitv\b|\bzdf\b|\bard\b|rai sport|bein|youtube|facebook|https?:|www\.)/i;
/** Na stadionie (tablica, łuk, koło, flagi) — łatka 1.11.2 (zgłoszenie gracza): PEŁNA oficjalna nazwa rozgrywek z partnerem
 *  tytularnym (PKO BP Ekstraklasa, Betclic 1.–3. Liga, STS Puchar Polski) — wymagana, nie zakazana; nadal bez stacji TV. */
const SPONSOR_WYMAGANY: [RegExp, RegExp][] = [[/^liga:.*Ekstraklasa/, /^PKO BP EKSTRAKLASA/], [/^liga:Betclic [123]\. Liga/, /^BETCLIC [123]\. LIGA/], [/^pp:/, /^STS PUCHAR POLSKI/], [/^sp$/, /^STS SUPERPUCHAR POLSKI/]];
const PUSTE = /\bundefined\b|\bNaN\b|\bnull\b/;

// ══ 1. KATALOG ══
type T = TozsamoscRozgrywek;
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
  const kadry: [string, Parameters<typeof tozsamoscReprezentacji>[0], string][] = [
    ["el. MŚ", { repr: "eliminacjeMS", kat: "A", rok: 2030, skrot: "el. MŚ 2030", konf: "UEFA", nazwa: "Eliminacje MŚ 2030", organizator: "UEFA" } as never, "Grupa G — 5. kolejka"],
    ["EURO", { repr: "turniejME", kat: "A", rok: 2028, skrot: "EURO 2028", konf: "UEFA", nazwa: "EURO 2028", organizator: "UEFA" } as never, "Grupa B"],
    ["Liga Narodów", { repr: "ligaNarodow", kat: "A", rok: 2026, skrot: "LN", konf: "UEFA", nazwa: "Liga Narodów", organizator: "UEFA" } as never, "Dywizja A"],
    ["finał MŚ", { repr: "turniejMS", kat: "A", rok: 2030, skrot: "MŚ 2030", konf: "FIFA", nazwa: "Mistrzostwa Świata 2030", organizator: "FIFA" } as never, "Finał"],
    ["PNA", { repr: "kontynentalny", kat: "A", rok: 2027, skrot: "PNA 2027", konf: "CAF", nazwa: "Puchar Narodów Afryki 2027", organizator: "CAF" } as never, "Ćwierćfinał"],
    ["EURO U-21", { repr: "turniejU21", kat: "U21", rok: 2027, skrot: "EURO U21", konf: "UEFA", nazwa: "EURO U-21 2027", organizator: "UEFA" } as never, "Grupa A"],
    ["towarzyski", { repr: "towarzyski", kat: "A", rok: 2026, skrot: "", konf: "UEFA", nazwa: "Mecze towarzyskie", organizator: "UEFA" } as never, ""],
  ];
  for (const [, r, f] of kadry) katalog.push(tozsamoscReprezentacji(r, null, f));
  katalog.push(tozsamoscSparingu());
}
/** Stadion „czysty” wg zasad gry (generatorReklamStroju.zasady) — weryfikowane na żywych meczach w części 2. */
const czystyWgZasad = (t: T) => (t.rodzaj === "uefa" && !/:(eliminacje|playoff)$/.test(t.klucz)) || (t.rodzaj === "pucharPolski" && ["1/4", "1/2", "final"].includes(t.klucz.slice(3))) || t.rodzaj === "superpuchar" || t.rodzaj === "reprezentacja";
const ledWgSzczebla = (t: T) => { const sz = szczebelRozgrywek(t); return sz ? ["ekstraklasa", "1liga", "2liga"].includes(sz) : ["uefa", "superpuchar", "reprezentacja", "pucharPolski"].includes(t.rodzaj); };
function oprawaZT(t: T): OprawaRozgrywek {
  const realizacja = realizacjaTypowa(t), tv = realizacja === "tv" || realizacja === "tv_lekka";
  return { ...t, realizacja, realizator: "", faza: "", stylBelki: t.styl, elementy: {} as never,
    zasady: { var: tv && (t.rodzaj !== "liga" || t.poziom <= 2), techniczny: tv, tablicaZmian: tv ? "elektroniczna" : t.poziom <= 6 ? "reczna" : "brak", zmiany: "5", mlodziezowcy: t.rodzaj === "liga" && t.poziom <= 3 ? 1 : 0, remis: "", dogrywka: false, karne: false, dwumecz: false } };
}
/** Ile grafik TV pokazuje profil (skala oprawy). */
const liczGrafik = (p: ProfilOprawyTV) => [p.zegar !== "brak", p.otwarcie !== "brak", p.planszaSkladu !== "brak", p.planszaRezerwowych, p.planszaSedziow, p.gol !== "brak", p.kartka !== "brak", p.zmiana !== "brak", p.var, p.doliczony !== "brak", p.statystyki !== "brak", p.zawodnikMeczu, p.przejscie !== "ciecie", p.znakRealizatora !== "brak" && p.znakRealizatora !== "rec"].filter(Boolean).length;

log("══ 1. KATALOG ROZGRYWEK: oprawa TV i oprawa stadionu ══");
const wgSkali = new Map<SkalaTV, number[]>();
const planyKat = new Map<string, PlanOprawyStadionu>();
const teksty: string[] = [], tekstyStadionu: string[] = [];
for (const t of katalog) {
  const o = oprawaZT(t), prof = profilOprawyTV(o, 2026);
  const plan = planOprawyStadionu({ t: { ...t, realizacja: o.realizacja }, czysty: czystyWgZasad(t), led: ledWgSzczebla(t) });
  planyKat.set(t.klucz, plan);
  const g = liczGrafik(prof); (wgSkali.get(plan.skalaTV) ?? wgSkali.set(plan.skalaTV, []).get(plan.skalaTV)!).push(g);
  spr(!!prof && !!prof.opis && !!prof.krój, `${t.klucz}: brak profilu oprawy TV`);
  spr(t.zrodloBarw !== "domyslna", `${t.klucz}: barwy domyślne (zły zapasowy wariant)`);
  spr(!!t.plikLogo || !!t.logoObraz || t.rodzaj === "reprezentacja" || t.rodzaj === "sparing", `${t.klucz}: brak emblematu rozgrywek`);
  const sz = plan.szczebel;
  // oczekiwania wg szczebla / rozgrywek (spec. sekcje 2, 2B, 2.10)
  if (sz && ["4liga", "5liga", "okregowa", "A", "B", "C"].includes(sz)) spr(!plan.tablicaCentralna && !plan.luk && !plan.koloSrodkowe && !plan.postument && !plan.flagi.length && !plan.owijki && !plan.kubiki && !plan.akredytacje, `${t.klucz}: niższa liga nie może mieć oprawy rozgrywek (${elementyPlanu(plan).join(", ")})`);
  if (sz && ["A", "B", "C"].includes(sz)) spr(plan.skalaTV === "amatorska" && g <= 1, `${t.klucz}: klasa A–C — nagranie z trybuny, bez grafik (skala ${plan.skalaTV}, grafik ${g})`);
  if (sz === "ekstraklasa") spr(plan.skalaTV === "pelna" && !!plan.koloSrodkowe && !!plan.postument && !plan.luk && !plan.tablicaCentralna && plan.ledDoliczonyLigi, `${t.klucz}: Ekstraklasa — pełna TV, koło, postument, LED ligi w doliczonym, bez łuku i tablicy`);
  if (sz === "1liga") spr(!!plan.tablicaCentralna && !!plan.luk && !!plan.kubiki && !!plan.koloSrodkowe && !!plan.postument && plan.skalaTV === "transmisja", `${t.klucz}: 1. Liga — tablica centralna, łuk, kubiki, koło, postument`);
  if (sz === "2liga") spr(!!plan.tablicaCentralna && plan.skalaTV === "transmisja", `${t.klucz}: 2. Liga — tablica centralna`);
  if (sz === "3liga") spr(!!plan.tablicaCentralna && !!plan.postument && !plan.luk && !plan.koloSrodkowe && plan.skalaTV === "lokalna", `${t.klucz}: 3. Liga — tablica centralna i ekspozytor, bez łuku i koła, stream klubu`);
  if (t.rodzaj === "uefa") {
    const f = t.klucz.split(":")[1];
    spr(plan.flagi.some((x) => x.tekst === "RESPECT") && !!plan.akredytacje && !!plan.postument && plan.skalaTV === "pelna", `${t.klucz}: UEFA — RESPECT, akredytacje, postument, pełna TV`);
    spr(!!plan.koloSrodkowe === (f !== "eliminacje"), `${t.klucz}: koło środkowe UEFA od play-off`);
    spr(!!plan.owijki === plan.czysty, `${t.klucz}: owijki trybun tylko na czystym stadionie UEFA`);
    spr((plan.postument?.co === "trofeum") === (f === "final"), `${t.klucz}: trofeum na postumencie tylko w finale`);
    spr(prof.pakiet === (f === "eliminacje" || (f === "playoff" && !t.klucz.startsWith("LM:")) ? "nadawca" : "organizator"), `${t.klucz}: pakiet grafiki ${prof.pakiet}`); // play-off LM: host broadcaster UEFA (Regulamin LM 2026/27 art. 86.01 — audyt 3896b13dc)
  }
  if (t.rodzaj === "pucharPolski") {
    const r = t.klucz.slice(3);
    spr(!!plan.tablicaCentralna === !czystyWgZasad(t), `${t.klucz}: tablica centralna PP tylko gdy stadion nie jest czysty`);
    if (r === "final") spr(plan.postument?.co === "trofeum" && !!plan.owijki && plan.hymn === "narodowe", `${t.klucz}: finał PP — trofeum, owijki, hymn`);
  }
  if (t.rodzaj === "superpuchar") spr(plan.postument?.co === "trofeum" && !!plan.koloSrodkowe, `${t.klucz}: Superpuchar — trofeum i koło`);
  // 2.1.26 (S7): flagi na masztach (UEFA, FIFA, rozgrywek, Respect, flagi państw) — protokół meczu Regulaminu Ligi Narodów UEFA
  // 2026/27 art. 50.01 i turniejów organizatora; mecz towarzyski organizuje związek gospodarza, bez tego protokołu — od fbc1e2c7a
  // (23.12, 2.1.19) gra świadomie bez flag organizatora (engine/oprawaStadionu). Towarzyski: akredytacje, hymny, pełna TV — bez flag.
  { const tow = t.kadra?.repr === "towarzyski" || t.klucz.startsWith("repr:towarzyski:");
    if (t.rodzaj === "reprezentacja") spr(!!plan.akredytacje && (tow ? plan.flagi.length === 0 : plan.flagi.length >= 2) && plan.hymn === "narodowe" && plan.skalaTV === "pelna", `${t.klucz}: kadry — akredytacje, ${tow ? "bez flag organizatora (towarzyski)" : "flagi"}, hymny, pełna TV`); }
  if ((t.rodzaj === "pucharZPN" && t.uroczystosc >= 2) || t.rodzaj === "superpucharZPN") spr(plan.stolTrofeum && plan.skalaTV === "regionalna", `${t.klucz}: finał/superpuchar ZPN — stół z trofeum, stream związku`);
  if (plan.czysty) spr(!plan.tablicaCentralna && !plan.ledDoliczonyLigi, `${t.klucz}: czysty stadion bez tablicy i czasu ligi`);
  for (const p of [plan.tablicaCentralna, plan.luk, plan.postument?.plansza, plan.koloSrodkowe, plan.owijki, plan.kubiki, plan.banerZwiazku, ...plan.flagi]) if (p) { tekstyStadionu.push(p.tekst, p.pod ?? ""); spr(!!p.tekst.trim() && /^#[0-9a-f]{6}$/i.test(p.tlo) && /^#[0-9a-f]{6}$/i.test(p.akcent), `${t.klucz}: plansza bez napisu lub barw (${p.tekst})`); }
  if (plan.akredytacje) tekstyStadionu.push(plan.akredytacje.napis);
  teksty.push(prof.opis, t.nazwa, t.krotka, t.znak ?? "");
}
// skala: im skromniejsza realizacja, tym mniej grafik
const sr = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
let poprz = Infinity;
for (const sk of KOLEJNOSC_SKALI) { const a = wgSkali.get(sk); if (!a) continue; const m = sr(a); log(`  skala ${sk.padEnd(10)} rozgrywek ${String(a.length).padStart(4)} · grafik TV śr. ${m.toFixed(1)} (min ${Math.min(...a)}, maks ${Math.max(...a)})`); spr(m <= poprz, `skala ${sk}: więcej grafik niż w wyższej skali`); poprz = m; }
spr(sr(wgSkali.get("pelna") ?? []) >= 12, "pełna realizacja ma komplet grafik (≥ 12)");
spr(KOLEJNOSC_SKALI.every((s) => wgSkali.has(s)), `wszystkie skale realizacji występują (${[...wgSkali.keys()].join(", ")})`);
log(`Rozgrywek: ${katalog.length} · z planem oprawy stadionu: ${planyKat.size} · z elementami rozgrywek: ${[...planyKat.values()].filter((p) => elementyPlanu(p).length).length}`);
for (const k of ["liga:PKO BP Ekstraklasa", "liga:Betclic 1. Liga", "liga:Betclic 2. Liga", "pp:1/16", "pp:final", "sp", "LM:eliminacje", "LM:ligowa", "LE:final"]) { const p = planyKat.get(k); if (p) log(`  • ${k.padEnd(26)} ${p.skalaTV.padEnd(10)} ${elementyPlanu(p).join(", ")}`); }

// ══ 3. PRAWDZIWE LOGOTYPY / STACJE ══
log("\n══ 3. BEZ PRAWDZIWYCH STACJI TV I LOGOTYPÓW ══");
const zle = teksty.filter((x) => NADAWCY.test(x) || PUSTE.test(x));
spr(zle.length === 0, `teksty oprawy TV bez prawdziwych stacji i pustych pól (${zle.slice(0, 5).join(" | ")})`);
const zleS = tekstyStadionu.filter((x) => NADAWCY.test(x) || PUSTE.test(x));
spr(zleS.length === 0, `napisy oprawy stadionu bez stacji i pustych pól (${[...new Set(zleS)].slice(0, 5).join(" | ")})`);
for (const [rk, rn] of SPONSOR_WYMAGANY) for (const [k, p] of planyKat) if (rk.test(k)) {
  const n = [p.tablicaCentralna, p.luk, p.koloSrodkowe, p.postument?.plansza].find(Boolean)?.tekst;
  if (n) spr(rn.test(n), `1.11.2: ${k} — pełna nazwa z partnerem tytularnym na nośnikach (${n})`);
}
log(`  napisów TV: ${teksty.length}, napisów na stadionie: ${tekstyStadionu.length} (przykłady: ${[...new Set(tekstyStadionu.filter(Boolean))].slice(0, 8).join(" · ")})`);
{
  const zrodla = ["src/ui/three/oprawaStadionu3d.ts", "src/engine/oprawaStadionu/index.ts", "src/ui/three/siatkaReakcja.ts"].map((p) => fs.readFileSync(path.join(__dirname, "../..", p), "utf8"));
  // 1.11.2: logo ROZGRYWEK na nośnikach — adres podaje UI (ui/logoOprawy.ts, te same zasoby co belka TV); moduły 3D/silnika nie ładują plików
  spr(zrodla.every((z) => !/require\(|\.png|\.jpe?g|\.svg["']|assets\//.test(z.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, ""))), "moduły oprawy stadionu nie ładują plików obrazów (logo rozgrywek podaje UI)");
  spr(zrodla.every((z) => !NADAWCY.test(z.replace(/\/\/.*$/gm, ""))), "w kodzie oprawy stadionu nie ma nazw prawdziwych stacji");
}

// ══ 4. POZIOMY JAKOŚCI ══
log("\n══ 4. POZIOMY JAKOŚCI (auto-jakość 1.8) ══");
{
  const wl = (j: number, l = false) => { const e = elementyWgJakosci(j, l); return (Object.keys(e) as (keyof typeof e)[]).filter((k) => e[k] === true || e[k] === "pelna"); };
  for (const j of [0, 1, 2, 3]) log(`  ${j} (${poziomJakosci(j)}): ${wl(j).join(", ")}`);
  const n = elementyWgJakosci(0), w = elementyWgJakosci(3), lek = elementyWgJakosci(3, true);
  spr(CIEZKIE_ELEMENTY.every((k) => !n[k]), "poziom niski: ciężkie elementy wyłączone");
  spr(CIEZKIE_ELEMENTY.every((k) => !lek[k]), "tryb lekki: ciężkie elementy wyłączone także przy wysokim poziomie");
  spr(CIEZKIE_ELEMENTY.every((k) => !!w[k]), "poziom wysoki: wszystkie elementy włączone");
  spr(n.siatka === "prosta" && w.siatka === "pelna", "siatka: proste drganie na niskim, lokalny worek od średniego");
  spr([0, 1, 2].every((j) => wl(j).length <= wl(j + 1).length && wl(j).every((k) => wl(j + 1).includes(k))), "zależność monotoniczna: wyższy poziom niczego nie wyłącza");
  spr(!elementyWgJakosci(2).cienieOprawy, "telefon (najwyżej średni): oprawa nie rzuca cieni (mapa cieni bez dodatkowych obiektów)");
}

// ══ 5. SIATKA BRAMKI ══
log("\n══ 5. SIATKA BRAMKI REAGUJĄCA NA GOL ══");
{
  const W = 7.32, H = 3.2, imp = { u: 0.8, v: 0.3, sila: 1, t0: 0 };
  const szczyt = Math.max(...[0.03, 0.06, 0.09, 0.12].map((t) => ugiecieSiatki(0.8, 0.3, imp, t, W, H)));
  const daleko = Math.max(...[0.03, 0.06, 0.09, 0.12].map((t) => Math.abs(ugiecieSiatki(0.15, 0.8, imp, t, W, H))));
  spr(szczyt > 0.2, `worek w miejscu trafienia (${szczyt.toFixed(2)} m)`);
  spr(daleko < szczyt * 0.2, `reakcja lokalna: daleki róg ${daleko.toFixed(3)} m ≪ ${szczyt.toFixed(2)} m`);
  spr([0, 1].every((u) => [0.1, 0.5, 0.9].every((v) => Math.abs(ugiecieSiatki(u, v, imp, 0.1, W, H)) < 1e-6)) && [0, 1].every((v) => Math.abs(ugiecieSiatki(0.8, v, imp, 0.1, W, H)) < 1e-6), "brzegi siatki nieruchome (słupki, poprzeczka, ziemia)");
  spr(ugiecieSiatki(0.8, 0.3, imp, CZAS_REAKCJI + 0.01, W, H) === 0 && Math.abs(ugiecieSiatki(0.8, 0.3, imp, CZAS_REAKCJI - 0.05, W, H)) < 0.02, "wahnięcie gaśnie przed końcem reakcji");
  const luzna = Math.max(...[0.06, 0.09, 0.12].map((t) => ugiecieSiatki(0.8, 0.3, imp, t, W, H, 1.8)));
  log(`  worek ${szczyt.toFixed(2)} m · daleki róg ${daleko.toFixed(3)} m · luźna siatka ${luzna.toFixed(2)} m · reakcja ${CZAS_REAKCJI} s`);
  spr(luzna > szczyt, `luźna siatka („chmurka”) głębszy worek (${luzna.toFixed(2)} > ${szczyt.toFixed(2)} m)`);
}

// ══ 6. KOSZT 3D (zastępczy pomiar fps) ══
async function koszt3d() {
log("\n══ 6. KOSZT SCENY OPRAWY (Node, bez GPU) ══");
{
  // zaślepka canvas: rysowanie bez efektu (liczymy geometrię, wywołania i czas JS, nie piksele)
  const ctx = new Proxy({}, { get: (_t, k) => (k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() { /* */ } }) : k === "measureText" ? () => ({ width: 10 }) : () => undefined), set: () => true });
  (globalThis as unknown as { document: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
  const { zbudujOpraweStadionu } = await import("../../src/ui/three/oprawaStadionu3d");
  const { krokSiatek, trafienieSiatki } = await import("../../src/ui/three/siatkaReakcja");
  const obrysy = [{ klucz: "S", min: new THREE.Vector3(-55, 0, 40), max: new THREE.Vector3(55, 18, 62) }, { klucz: "N", min: new THREE.Vector3(-55, 0, -62), max: new THREE.Vector3(55, 14, -40) }, { klucz: "W", min: new THREE.Vector3(-75, 0, -34), max: new THREE.Vector3(-58, 10, 34) }, { klucz: "E", min: new THREE.Vector3(58, 0, -34), max: new THREE.Vector3(75, 10, 34) }];
  const licz = (g: THREE.Object3D, tylkoWidoczne = true) => { let w = 0, tr = 0; const idz = (o: THREE.Object3D) => { if (tylkoWidoczne && !o.visible) return; const m = o as THREE.Mesh; if (m.isMesh) { w++; const gg = m.geometry; const n = gg.index ? gg.index.count : gg.getAttribute("position").count; tr += (n / 3) * ((m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1); } for (const c of o.children) idz(c); }; idz(g); return { w, tr: Math.round(tr) }; };
  for (const k of ["liga:Betclic 1. Liga", "LM:ligowa", "pp:final"]) {
    const plan = planyKat.get(k)!;
    for (const j of [0, 3]) {
      const o3 = zbudujOpraweStadionu(plan, { obrysy, bandyOdl: 4, jakosc: j, lekka: false });
      const postac = new THREE.Group(); for (let i = 0; i < 6; i++) o3.akredytacja(postac);
      o3.ustawJakosc(j, false); o3.grupa.add(postac);
      o3.aktualizuj(0, 0, 0.016); const mecz = licz(o3.grupa);
      o3.aktualizuj(0.1, 9.5, 0.016); const wyj = licz(o3.grupa);
      // czas JS na klatkę: wyjście (falowanie koła) i reakcja siatki
      const siatka = new THREE.Mesh(new THREE.PlaneGeometry(7.32, 3.2, 16, 6)); siatka.name = "siatka"; siatka.updateMatrixWorld(true);
      trafienieSiatki([siatka], new THREE.Vector3(1.5, -0.5, 0), 0, 1);
      const N = 600, t0 = performance.now(); for (let i = 0; i < N; i++) { o3.aktualizuj(0.1 + i / 60, 9.5, 1 / 60); krokSiatek([siatka], i / 60 * (CZAS_REAKCJI / 10)); } const ms = (performance.now() - t0) / N;
      log(`  ${k.padEnd(22)} poziom ${j} (${poziomJakosci(j).padEnd(6)}): w meczu +${mecz.w} wywołań / +${mecz.tr} trójkątów · przy wyjściu +${wyj.w} / +${wyj.tr} · JS ${ms.toFixed(3)} ms/klatkę`);
      spr(mecz.w <= (j === 0 ? 8 : 12), `${k} poz. ${j}: dodatkowe wywołania rysowania w meczu w budżecie (${mecz.w})`);
      spr(mecz.tr < 6000, `${k} poz. ${j}: dodatkowe trójkąty w meczu w budżecie (${mecz.tr})`);
      spr(ms < (j === 0 ? 0.25 : 0.5), `${k} poz. ${j}: JS oprawy i siatki na klatkę < ${j === 0 ? 0.25 : 0.5} ms (${ms.toFixed(3)})`);
    }
  }
  log("  odniesienie (pomiar 1.8, telefon, poziom 0): scena meczu ~330–380 wywołań i 0,5–0,6 mln trójkątów na klatkę");
}
}

// ══ 2. MECZE NA ŻYWO: czysty stadion wg reklamyStadionu ══
async function mecze() {
if (!SZYBKO) {
  log("\n══ 2. MECZE NA ŻYWO: czysty stadion i oprawa (scenariusze oprawy TV) ══");
  const { SCENARIUSZE, przygotujScen } = await import("../oprawa-tv/scenariusze");
  // P3 (17.12) dodała scenariusze lm_final i superpuchar_uefa — UEFA od fazy ligowej wzwyż, więc też stadion „czysty”
  // 2.1.26 (S7): le_dlugie (scenariusz z 24.12, 5f4778ef6 — Liga Europy, 1/8 finału) — faza po fazie ligowej, więc „czysty stadion”:
  // Regulamin LE 2026/27 art. 73.01 (i LM 2026/27 art. 74.01) — engine/reklamyStadionu/bandyTV.ts; gra była dobra, lista nieaktualna
  const CZYSTE = new Set(["lm_liga", "le_puchar", "le_dlugie", "lm_final", "superpuchar_uefa", "pp_final", "superpuchar", "kadra_pl", "kadra_ms_final", "kadra_pna", "kadra_euro", "kadra_tow"]);
  for (const sc of SCENARIUSZE) {
    cisza(); let d; try { d = await przygotujScen(sc); } catch (e) { glos(); spr(false, `${sc.id}: ${(e as Error).message}`); continue; } glos();
    const { s, m, o } = d; const kd = s.kluby[m.dom.klubId];
    const pb = planBandTV(s, kd, m);
    const plan = planOprawyStadionu({ t: o, czysty: pb.czysty, led: pb.led });
    const prof = profilOprawyTV(o, s.sezon);
    spr(pb.czysty === CZYSTE.has(sc.id), `${sc.id}: czysty stadion ${pb.czysty ? "TAK" : "nie"} (oczekiwano ${CZYSTE.has(sc.id) ? "TAK" : "nie"})`);
    spr(pb.czysty === czystyWgZasad(o), `${sc.id}: reguła katalogu zgodna z reklamyStadionu`);
    spr(!pb.czysty || (!plan.tablicaCentralna && pb.sponsorow === 0), `${sc.id}: na czystym stadionie zero reklam klubu i bez tablicy ligi`);
    spr(!NADAWCY.test(o.realizator) && !PUSTE.test(o.realizator), `${sc.id}: realizator „${o.realizator}” — wymyślony`);
    const ocz = planyKat.get(o.klucz);
    if (ocz && o.realizacja === realizacjaTypowa(o)) spr(elementyPlanu(ocz).join() === elementyPlanu(plan).join() || ocz.czysty !== plan.czysty || ocz.led !== plan.led, `${sc.id}: plan meczu = plan katalogu`);
    log(`  ${sc.id.padEnd(15)} ${o.realizacja.padEnd(11)} ${plan.skalaTV.padEnd(10)} TV: ${prof.opis.padEnd(20)} grafik ${String(liczGrafik(prof)).padStart(2)} · stadion: ${elementyPlanu(plan).join(", ") || "tylko bandy/banery klubu"}`);
  }
}
}

void (async () => { await koszt3d(); await mecze();
log(`\n${bledy ? "✘" : "✔"} łatka 1.11: ${ok} sprawdzeń OK, ${bledy} błędów`);
process.exit(bledy ? 1 : 0); })();
