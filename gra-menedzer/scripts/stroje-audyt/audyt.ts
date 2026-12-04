// Audyt strojów WSZYSTKICH drużyn gry (16 województw: Ekstraklasa → klasa C, rezerwy; reprezentacje; kluby europejskie).
// npx tsx scripts/stroje-audyt/audyt.ts [--etykieta przed|po] [--pokaz "Nazwa klubu"] [--mecze] [--szczegoly N]
// Dla każdego klubu (kity() z src/ui/strojeDane.ts — ta sama droga co gra) sprawdza:
//  • dokładnie 3 komplety z pola: [Domowy, Wyjazdowy, Trzeci] (podpis wg roli, bez źródeł i dopisków w podpisie),
//  • domowy w barwach klubu (barwyKlubu — prawdziwe barwy / barwy z herbu), wyjazdowy wyraźnie kontrastuje z domowym,
//  • trzeci nie powiela domowego ani wyjazdowego, 3 komplety bramkarskie różne od siebie i od obu kompletów z pola,
//  • bramkarz + domowy zostawiają sędziom co najmniej jeden niekolidujący komplet (PZPN: 4 kolory ZINA),
//  • prawdziwe komplety z danych (data/stroje.ts, data/strojeBramkarzy.ts) nie są nadpisane generatorem,
//  • komplet „kapitan i żałoba” = domowy (indeks 0 to domowy),
//  • sponsorzy na koszulce generowani (filtr marek: nie przypominają prawdziwych firm), producent bez znaku prawdziwej marki;
//  --mecze: każdy mecz każdej ligi (dobierzStroje) — brak kolizji pole/pole, bramkarze/pola, sędzia/wszyscy.
// Wynik: scripts/stroje-audyt/wynik/<etykieta>.json + podsumowanie na konsoli (liczby do porównania przed/po).
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "fs";
import { join } from "path";
import { SCIEZKI } from "../../src/data/sciezki";
import { STROJE_KLUBOW } from "../../src/data/stroje";
import { STROJE_BRAMKARZY } from "../../src/data/strojeBramkarzy";
import { BARWY_KLUBOW } from "../../src/data/barwy";
import { BARWY_Z_HERBU } from "../../src/data/stroje";
import { barwyKlubu } from "../../src/ui/barwy";
import * as daneGry from "../../src/ui/strojeDane";
import type { Kit } from "../../src/ui/strojeDane";
import { sponsorzyStroju } from "../../src/ui/sponsorzyStroju";
import { nazwaPodejrzana } from "../../src/engine/poprawkiGracza/nazwySponsorow";
import { REKLAMY_INDEKS } from "../../src/ui/three/zasoby/reklamyDane";
import { SPONSORZY_NAZWY } from "../../src/engine/sezon";
import { STROJE_RYWALI } from "../../src/data/reprezentacje-zagraniczne/stroje";
import { kompletDoGry, kompletyPola as kompletyEuro } from "../../src/engine/klubyEuropejskieRealne";
import { UZUPELNIENIA } from "../../src/data/kluby-europejskie/uzupelnienia";
import { bramkarzeZ } from "../../src/ui/reprezentacje/strojeReprezentacji";
import type { Klub } from "../../src/engine/types";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
const ETYKIETA = arg("--etykieta") ?? "teraz";
const POKAZ = arg("--pokaz");
const MECZE = process.argv.includes("--mecze");
const SZCZEGOLY = Number(arg("--szczegoly") ?? 6);
const WYJ = join(__dirname, "wynik");
// --modul <plik>: alternatywna implementacja kity/dobierzStroje (np. kopia sprzed poprawek) — te same miary audytu
const MODUL = arg("--modul");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const M: typeof daneGry = MODUL ? require(MODUL) : daneGry;
const { kity, dobierzStroje } = M;

// ——— miary audytu (niezależne od gry — te same dla „przed” i „po”) ———
const rgbA = (h: string) => { const x = h.replace("#", ""); const v = parseInt(x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
function roznicaKolorow(a: string, b: string): number { const [r1, g1, b1] = rgbA(a), [r2, g2, b2] = rgbA(b); const rm = (r1 + r2) / 2; return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2); }
function plamy(k: Kit): [string, number][] { const w = (k.wzorSvg ?? k.wzor) as string; const u = w === "pasy" || w === "poziome" ? 0.45 : w === "polowki" || w === "szachownica" ? 0.5 : w === "rekaw" ? 0.28 : w === "szarfa" ? 0.2 : w === "prazki" ? 0.15 : w === "gradient" ? 0.25 : 0.08; return [[k.baza, 1 - u], [k.dodatek, u]]; }
/** część powierzchni koszulek w barwach nie do odróżnienia (0…1) */
function podobienstwo(a: Kit, b: Kit): number { let s = 0; for (const [ka, wa] of plamy(a)) for (const [kb, wb] of plamy(b)) { const r = roznicaKolorow(ka, kb); s += wa * wb * (r <= 120 ? 1 : r >= 200 ? 0 : (200 - r) / 80); } return Math.min(1, s); }
const zlewaSie = (a: Kit, b: Kit) => podobienstwo(a, b) >= 0.45;
const zlewaSieBr = (br: Kit, p: Kit) => podobienstwo(br, p) >= 0.3 || roznicaKolorow(br.baza, p.baza) < 110;

// Stroje sędziowskie PZPN (ZINA) — jak w dobierzStroje (strojeDane.ts) i generatorSedziow
const SEDZIA: Kit[] = [
  { baza: "#141414", dodatek: "#b5f23a", wzor: "rekaw", nazwa: "czarny" }, { baza: "#e6f52a", dodatek: "#141414", wzor: "rekaw", nazwa: "żółty neon" },
  { baza: "#16b6b0", dodatek: "#141414", wzor: "rekaw", nazwa: "turkusowy" }, { baza: "#ff7a1a", dodatek: "#16b6b0", wzor: "rekaw", nazwa: "pomarańczowy" },
];
const ROLA_DOM = /^Domowy$/, ROLA_WYJ = /^Wyjazdowy$/, ROLA_TRZ = /^(Trzeci|Rezerwowy)$/, ROLA_BR = /^Bramkarski [123]$/;
const ZRODLO_W_PODPISIE = /\bwg\b|FKA|http|wiki|źródł|\(|'|\d{4}/i;

// ——— kluby gry ———
interface KlubA { nazwa: string; poziom: number; woj: string; ligi: Set<string> }
const kluby = new Map<string, KlubA>();
const ligi = new Map<string, string[]>();
for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => {
  if (!ligi.has(l.nazwa)) ligi.set(l.nazwa, l.kluby.map((k) => k.nazwa));
  for (const k of l.kluby) {
    const a = kluby.get(k.nazwa) ?? { nazwa: k.nazwa, poziom: i + 1, woj: sc.nazwa.split(/\s+[—-]\s+/)[0], ligi: new Set<string>() };
    a.poziom = Math.min(a.poziom, i + 1); a.ligi.add(l.nazwa); kluby.set(k.nazwa, a);
  }
});
const klubGry = (a: KlubA): Klub => ({ id: a.nazwa, nazwa: a.nazwa, poziom: a.poziom, skrot: a.nazwa.slice(0, 3).toUpperCase(), miasto: "" } as unknown as Klub);

// ——— reguły ———
type Blad = { kod: string; opis: string };
const OPISY: Record<string, string> = {
  E01_liczba_pole: "liczba kompletów z pola ≠ 3",
  E02_role: "podpisy ról ≠ [Domowy, Wyjazdowy, Trzeci] (np. dwa „Domowy”, wyjazdowy jako pierwszy)",
  E03_podpis_zrodlo: "podpis kompletu z dopiskiem/źródłem/rokiem",
  E04_dom_barwy: "domowy poza barwami klubu",
  E04r_dom_sezon: "(informacja) domowy poza barwami z danych, ale to prawdziwy komplet z prezentacji sezonu — bez zmian",
  E05_wyj_kontrast: "wyjazdowy zlewa się z domowym",
  E05r_wyj_prawdziwe: "(informacja) oba komplety prawdziwe, a koszulki podobne — dane z prezentacji, bez zmian",
  E05b_wyj_slaby: "wyjazdowy słabo kontrastuje z domowym (koszulki < 200)",
  E06_duplikat_pole: "duplikat kompletu z pola (trzeci = domowy/wyjazdowy)",
  E07_br_liczba: "liczba kompletów bramkarskich ≠ 3",
  E07b_br_podpis: "podpis bramkarski spoza wzoru „Bramkarski 1/2/3”",
  E08_br_pole: "komplet bramkarski zlewa się z domowym lub wyjazdowym",
  E09_br_duplikat: "duplikat kompletu bramkarskiego",
  E10_br_sedzia: "bramkarz + domowy nie zostawiają sędziom koloru",
  E11_real_nadpisany: "prawdziwy komplet z danych zgubiony / nadpisany generatorem",
  E12_kapitan_nie_dom: "kapitan/żałoba nie na domowym (indeks 0 ≠ domowy)",
  E13_sponsor_marka: "sponsor/producent przypomina prawdziwą markę",
  E14_barwy_brak: "barwy klubu z hasza nazwy (brak danych o barwach i strojach)",
};
const ID = (a: string, b: string) => roznicaKolorow(a, b) < 40;
const glowneKolory = (k: Kit) => { const w = k.wzorSvg ?? k.wzor; return w === "pasy" || w === "polowki" || w === "poziome" || w === "szachownica" ? [k.baza, k.dodatek] : [k.baza]; };
const bezRez = (n: string) => n.replace(/\s+(II|III|IV|2)\b/g, "").replace(/\s+/g, " ").trim();

function audytKlubu(a: KlubA): { bledy: Blad[]; kit: ReturnType<typeof kity>; zrodloBarw: string } {
  const b: Blad[] = []; const dod = (kod: string, opis = "") => b.push({ kod, opis });
  const k = kity(klubGry(a));
  const [p0, p1, p2] = k.pole;
  if (k.pole.length !== 3) dod("E01_liczba_pole", `${k.pole.length}`);
  const role = k.pole.map((x) => x.nazwa);
  if (!(p0 && ROLA_DOM.test(p0.nazwa.replace(/\s.*$/, "")) && p1 && ROLA_WYJ.test(p1.nazwa.replace(/\s.*$/, "")) && p2 && ROLA_TRZ.test(p2.nazwa.replace(/\s.*$/, ""))) ||
    role.filter((r) => /^Domowy/.test(r)).length !== 1 || role.filter((r) => /^Wyjazdowy/.test(r)).length !== 1) dod("E02_role", role.join(" | "));
  for (const x of [...k.pole, ...k.bramkarz]) if (ZRODLO_W_PODPISIE.test(x.nazwa)) dod("E03_podpis_zrodlo", x.nazwa);
  const [c1, c2] = barwyKlubu(a.nazwa);
  const real = BARWY_KLUBOW[a.nazwa] ?? BARWY_KLUBOW[bezRez(a.nazwa)] ?? BARWY_Z_HERBU[a.nazwa] ?? BARWY_Z_HERBU[bezRez(a.nazwa)];
  const strojeReal = STROJE_KLUBOW[a.nazwa] ?? STROJE_KLUBOW[bezRez(a.nazwa)];
  const zrodloBarw = real ? "dane" : strojeReal?.length ? "stroje" : "generowane";
  if (zrodloBarw === "generowane") dod("E14_barwy_brak");
  const dom = k.pole.find((x) => /^Domowy/.test(x.nazwa)) ?? p0;
  const wyj = k.pole.find((x) => /^Wyjazdowy/.test(x.nazwa)) ?? p1;
  if (dom) {
    const ok = glowneKolory(dom).some((x) => roznicaKolorow(x, c1) < 130 || (roznicaKolorow(x, c2) < 130));
    const zSezonu = (strojeReal ?? []).some((r) => /\d{4}\/\d{2}/.test(r.nazwa) && ID(r.baza, dom.baza) && ID(r.dodatek, dom.dodatek));
    if (!ok) dod(zSezonu ? "E04r_dom_sezon" : "E04_dom_barwy", `${dom.baza}/${dom.dodatek} vs barwy ${c1}/${c2}`);
  }
  if (dom && wyj) {
    if (zlewaSie(dom, wyj)) dod([dom, wyj].every((x) => (strojeReal ?? []).some((r) => ID(r.baza, x.baza) && ID(r.dodatek, x.dodatek))) ? "E05r_wyj_prawdziwe" : "E05_wyj_kontrast", `${dom.baza} vs ${wyj.baza}`);
    else if (roznicaKolorow(dom.baza, wyj.baza) < 200) dod("E05b_wyj_slaby", `${dom.baza} vs ${wyj.baza}`);
  }
  for (let i = 0; i < k.pole.length; i++) for (let j = i + 1; j < k.pole.length; j++) if (ID(k.pole[i].baza, k.pole[j].baza) && ID(k.pole[i].dodatek, k.pole[j].dodatek) && (k.pole[i].wzorSvg ?? k.pole[i].wzor) === (k.pole[j].wzorSvg ?? k.pole[j].wzor)) dod("E06_duplikat_pole", `${k.pole[i].nazwa}=${k.pole[j].nazwa}`);
  if (k.bramkarz.length !== 3) dod("E07_br_liczba", `${k.bramkarz.length}`);
  for (const x of k.bramkarz) if (!ROLA_BR.test(x.nazwa)) { dod("E07b_br_podpis", x.nazwa); break; }
  // bramkarz 1 (pierwszy wybór) musi odróżniać się od domowego i wyjazdowego; pozostałe — co najmniej jeden od każdego kompletu z pola
  const br0 = k.bramkarz[0];
  if (br0 && dom && wyj && (zlewaSieBr(br0, dom) || zlewaSieBr(br0, wyj))) dod("E08_br_pole", `${br0.baza} vs ${dom.baza}/${wyj.baza}`);
  for (const pole of k.pole) if (k.bramkarz.length && k.bramkarz.every((g) => zlewaSieBr(g, pole))) dod("E08_br_pole", `wszystkie BR zlewają się z ${pole.nazwa}`);
  for (let i = 0; i < k.bramkarz.length; i++) for (let j = i + 1; j < k.bramkarz.length; j++) if (roznicaKolorow(k.bramkarz[i].baza, k.bramkarz[j].baza) < 60) dod("E09_br_duplikat", `${k.bramkarz[i].nazwa}~${k.bramkarz[j].nazwa}`);
  if (br0 && dom && !SEDZIA.some((s) => !zlewaSie(s, br0) && !zlewaSie(s, dom))) dod("E10_br_sedzia");
  // prawdziwe komplety zachowane
  for (const r of strojeReal ?? []) if (!k.pole.some((x) => ID(x.baza, r.baza) && ID(x.dodatek, r.dodatek))) dod("E11_real_nadpisany", `${r.nazwa} ${r.baza}`);
  const brReal = STROJE_BRAMKARZY[a.nazwa] ?? STROJE_BRAMKARZY[bezRez(a.nazwa)];
  for (const r of (brReal ?? []).slice(0, 3)) if (!k.bramkarz.some((x) => ID(x.baza, r.baza))) dod("E11_real_nadpisany", `BR ${r.nazwa} ${r.baza}`);
  if (p0 && !/^Domowy/.test(p0.nazwa)) dod("E12_kapitan_nie_dom", p0.nazwa);
  // sponsorzy (kluby AI — deterministycznie z nazwy klubu; wersja ligowa)
  const sp = sponsorzyStroju({ mojKlub: "-", sezon: 2026 } as never, klubGry(a));
  for (const [m, n] of Object.entries(sp)) if (n && nazwaPodejrzana(n)) dod("E13_sponsor_marka", `${m}: ${n}`);
  return { bledy: b, kit: k, zrodloBarw };
}

// ——— przebieg ———
const t0 = Date.now();
const licz: Record<string, number> = {}; const przyklady: Record<string, string[]> = {};
const poSzczeblu: Record<number, { kluby: number; zBledem: number }> = {};
let zBledem = 0;
const zrodla: Record<string, number> = {};
const wynikKlubow: Record<string, string[]> = {};
for (const a of kluby.values()) {
  const { bledy, kit, zrodloBarw } = audytKlubu(a);
  zrodla[zrodloBarw] = (zrodla[zrodloBarw] ?? 0) + 1;
  const twarde = bledy.filter((x) => !x.kod.startsWith("E14") && !x.kod.startsWith("E05b") && !x.kod.startsWith("E05r") && !x.kod.startsWith("E04r"));
  const sz = (poSzczeblu[a.poziom] ??= { kluby: 0, zBledem: 0 }); sz.kluby++;
  if (twarde.length) { zBledem++; sz.zBledem++; }
  for (const x of new Map(bledy.map((y) => [y.kod, y])).values()) {
    licz[x.kod] = (licz[x.kod] ?? 0) + 1;
    const l = (przyklady[x.kod] ??= []); if (l.length < SZCZEGOLY) l.push(`${a.nazwa} (${a.woj}, poz. ${a.poziom}): ${x.opis}`);
  }
  if (bledy.length) wynikKlubow[a.nazwa] = bledy.map((x) => `${x.kod}${x.opis ? ": " + x.opis : ""}`);
  if (POKAZ && a.nazwa === POKAZ) console.log(JSON.stringify({ klub: a.nazwa, barwy: barwyKlubu(a.nazwa), zrodloBarw, pole: kit.pole, bramkarz: kit.bramkarz, bledy }, null, 1));
}

// ——— mecze: każda para w każdej lidze ———
const mecze = { mecze: 0, kolizjaGosc: 0, poleZlewa: 0, brPole: 0, brBr: 0, sedzia: 0, przyklady: [] as string[] };
if (MECZE) for (const [ln, lista] of ligi) {
  const kl = lista.map((n) => kluby.get(n)).filter(Boolean).map((a) => klubGry(a!));
  for (const d of kl) for (const g of kl) {
    if (d === g) continue;
    const st = dobierzStroje(d, g, "dom"); mecze.mecze++;
    if (st.kolizja) mecze.kolizjaGosc++;
    const bl: string[] = [];
    if (zlewaSie(st.dom.pole, st.gosc.pole)) { mecze.poleZlewa++; bl.push("pole/pole"); }
    if ([st.dom.br, st.gosc.br].some((b) => zlewaSieBr(b, st.dom.pole) || zlewaSieBr(b, st.gosc.pole))) { mecze.brPole++; bl.push("BR/pole"); }
    if (zlewaSieBr(st.dom.br, st.gosc.br)) { mecze.brBr++; bl.push("BR/BR"); }
    if ([st.dom.pole, st.gosc.pole, st.dom.br, st.gosc.br].some((x) => zlewaSie(st.sedzia, x))) { mecze.sedzia++; bl.push("sędzia"); }
    if (bl.length && mecze.przyklady.length < SZCZEGOLY * 2) mecze.przyklady.push(`${ln}: ${d.nazwa} – ${g.nazwa}: ${bl.join(", ")}`);
  }
}

// ——— reprezentacje (kadry A rywali) i kluby europejskie ———
const repr = { kraje: 0, bezWyjazdowego: 0, wyjZlewa: 0, brMniejNiz3: 0, brZlewa: 0, przyklady: [] as string[] };
for (const [kraj, kat] of Object.entries(STROJE_RYWALI)) {
  const k = (kat.A ?? Object.values(kat)[0] ?? []).map((c, i) => kompletDoGry(c, ["Domowy", "Wyjazdowy", "Trzeci"][i] ?? "Inny"));
  if (!k.length) continue; repr.kraje++;
  const dk = k[0] as unknown as Kit, wk = k[1] as unknown as Kit | undefined;
  if (!wk) { repr.bezWyjazdowego++; if (repr.przyklady.length < SZCZEGOLY) repr.przyklady.push(`${kraj}: brak wyjazdowego`); }
  else if (zlewaSie(dk, wk)) { repr.wyjZlewa++; if (repr.przyklady.length < SZCZEGOLY * 2) repr.przyklady.push(`${kraj}: wyjazdowy ${wk.baza} zlewa się z domowym ${dk.baza}`); }
  const br = bramkarzeZ(kraj, k);
  if (br.length < 3) repr.brMniejNiz3++;
  if (br.some((b) => k.slice(0, 2).some((p) => zlewaSieBr(b as unknown as Kit, p as unknown as Kit)))) repr.brZlewa++;
}
const euro = { kluby: 0, zeStrojami: 0, bezWyjazdowego: 0, wyjZlewa: 0, podpisZrodlo: 0, przyklady: [] as string[] };
for (const u of UZUPELNIENIA as unknown as { id: string; stroje?: Parameters<typeof kompletyEuro>[0] }[]) {
  euro.kluby++; const k = kompletyEuro(u.stroje); if (!k.length) continue; euro.zeStrojami++;
  if (k.length < 2) euro.bezWyjazdowego++;
  else if (zlewaSie(k[0] as unknown as Kit, k[1] as unknown as Kit)) { euro.wyjZlewa++; if (euro.przyklady.length < SZCZEGOLY) euro.przyklady.push(`${u.id}: ${k[0].baza} vs ${k[1].baza}`); }
  if (k.some((x) => /http|wiki|wg /i.test(x.nazwa))) euro.podpisZrodlo++;
}

// ——— marki: pule nazw sponsorów (bandy/koszulki) ———
const pule = [...Object.keys(REKLAMY_INDEKS), ...SPONSORZY_NAZWY];
const markiPodejrzane = [...new Set(pule.filter((n) => nazwaPodejrzana(n)))];

const podsumowanie = {
  etykieta: ETYKIETA, data: new Date().toISOString(), klubow: kluby.size, ligi: ligi.size, zBledem, zrodlaBarw: zrodla,
  bledy: Object.fromEntries(Object.keys(OPISY).map((k) => [k, licz[k] ?? 0])), poSzczeblu, mecze: MECZE ? mecze : undefined, reprezentacje: repr, klubyEuropejskie: euro,
  pulaSponsorowPodejrzane: markiPodejrzane, czasMs: Date.now() - t0,
};
mkdirSync(WYJ, { recursive: true });
writeFileSync(join(WYJ, `${ETYKIETA}.json`), JSON.stringify({ ...podsumowanie, przyklady, kluby: wynikKlubow }, null, 1));

console.log(`AUDYT STROJÓW — ${ETYKIETA}: ${kluby.size} klubów, ${ligi.size} lig; kluby z błędem: ${zBledem}`);
console.log(`barwy klubów: ${Object.entries(zrodla).map(([k, v]) => `${k} ${v}`).join(", ")}`);
for (const [k, o] of Object.entries(OPISY)) {
  const n = licz[k] ?? 0; console.log(`${n ? "✗" : "✓"} ${k.padEnd(20)} ${String(n).padStart(5)}  ${o}`);
  if (n) for (const p of przyklady[k] ?? []) console.log(`      · ${p}`);
}
console.log("szczeble:", Object.entries(poSzczeblu).map(([p, v]) => `${p}: ${v.zBledem}/${v.kluby}`).join("  "));
if (MECZE) { console.log(`MECZE: ${mecze.mecze} — kolizja (gość bez kompletu): ${mecze.kolizjaGosc}, pole/pole: ${mecze.poleZlewa}, BR/pole: ${mecze.brPole}, BR/BR: ${mecze.brBr}, sędzia: ${mecze.sedzia}`); for (const p of mecze.przyklady) console.log(`      · ${p}`); }
console.log(`REPREZENTACJE: ${repr.kraje} krajów — bez wyjazdowego ${repr.bezWyjazdowego}, wyjazdowy zlewa się ${repr.wyjZlewa}, <3 BR ${repr.brMniejNiz3}, BR zlewa się ${repr.brZlewa}`); for (const p of repr.przyklady) console.log(`      · ${p}`);
console.log(`KLUBY EUROPEJSKIE: ${euro.kluby} (ze strojami ${euro.zeStrojami}) — bez wyjazdowego ${euro.bezWyjazdowego}, wyjazdowy zlewa się ${euro.wyjZlewa}, podpis ze źródłem ${euro.podpisZrodlo}`); for (const p of euro.przyklady) console.log(`      · ${p}`);
console.log(`pula nazw sponsorów (bandy/koszulki): podejrzane ${markiPodejrzane.length}${markiPodejrzane.length ? ": " + markiPodejrzane.slice(0, 12).join(", ") : ""}`);
// porównanie z poprzednim przebiegiem (przed → po)
const porown = arg("--porownaj");
if (porown && existsSync(join(WYJ, `${porown}.json`))) {
  const p = JSON.parse(readFileSync(join(WYJ, `${porown}.json`), "utf8")) as typeof podsumowanie;
  console.log(`\nPORÓWNANIE ${porown} → ${ETYKIETA}: kluby z błędem ${p.zBledem} → ${zBledem}`);
  for (const k of Object.keys(OPISY)) { const a = p.bledy[k] ?? 0, b = licz[k] ?? 0; if (a || b) console.log(`  ${k.padEnd(20)} ${String(a).padStart(5)} → ${String(b).padStart(5)}`); }
  if (p.mecze && MECZE) console.log(`  mecze: pole/pole ${p.mecze.poleZlewa} → ${mecze.poleZlewa}, BR/pole ${p.mecze.brPole} → ${mecze.brPole}, BR/BR ${p.mecze.brBr} → ${mecze.brBr}, sędzia ${p.mecze.sedzia} → ${mecze.sedzia}, kolizja ${p.mecze.kolizjaGosc} → ${mecze.kolizjaGosc}`);
}
console.log(`czas ${((Date.now() - t0) / 1000).toFixed(1)} s`);
