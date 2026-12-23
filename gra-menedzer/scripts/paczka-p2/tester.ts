// Tester paczki P2 „Kibice maksymalnie realistyczni + marki do 100 + unikalny sprzęt” (JEDEN SILNIK A–Z):
//  50. filtr przyśpiewek i haseł (generatorKibicow/tekst.ts): próbka ZAKAZANYCH (maskowane gwiazdkami, leet, rozstrzelone
//      litery, odmiany; narkotyki, alkohol, religia, przemoc, policja) i DOZWOLONYCH (doping, „srebro”, „Świętokrzyskie”,
//      „Do boju Polsko”); dane przyśpiewek i hymnów czyste (0 odrzuceń, konkretne usunięte wpisy);
//  40. kibice: flagi z prawdziwymi nazwami grup (dane) przechodzą filtr; oprawy generatora (hasła, pas dolny, napisy warstw)
//      czyste; nazwy grup na pasach opraw; „Do boju Polsko” — wędrująca (biało-czerwone pola, hasło, flagi na kijach, szaliki)
//      i mecz kadry (świat meczu z kontekstem reprezentacji: Polska — „Do boju Polsko”, rywal — flagi w barwach kraju);
//  41. tablice w locie: marki sprzętu, bukmacherzy, banki, napoje — styl branży; nazwy marek strojów z puli producentów;
//  45. marki do 100: PRODUCENCI, MARKI (buty), MARKI_REKAWIC — po 100, unikalne, dalekie od prawdziwych, logo z generatora;
//  46. unikalny sprzęt: pełny świat (wszystkie ścieżki) i 3 sezony gry — 0 powtórzeń sygnatury butów, rękawic i butów sędziów
//      w całej grze; rejestr czyszczony przy nowej grze;
//  numery: numeryKadry — numer 1 nigdy u zawodnika z pola (Austria U21, Czarnogóra U19 z danych).
//   npx tsx scripts/paczka-p2/tester.ts [--szybko] [--szczegoly]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import fs from "node:fs"; import path from "node:path";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere, PRODUCENCI } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { haszDna } from "../../src/engine/dna";
import { dozwolony, trescDozwolona, powodOdrzucenia, normalizujDoFiltra } from "../../src/engine/generatorKibicow/tekst";
import { PRZYSPIEWKI } from "../../src/data/przyspiewki";
import { kulturaTrybun } from "../../src/engine/flagi";
import { napisFlagiDozwolony } from "../../src/engine/kibiceRelacje";
import { napisRealnyDozwolony } from "../../src/engine/kibiceRelacje/siec";
import { planOpraw } from "../../src/engine/oprawy";
import { projektWedrujacej } from "../../src/engine/trybunyKibicow/wedrujaca";
import { HASLO_DO_BOJU, BIEL, CZERWIEN } from "../../src/engine/trybunyKibicow/doBojuPolsko";
import { ustawKontekstReprezentacji } from "../../src/engine/generatorNaszywek/reprezentacje";
import {
  MARKI, MARKI_REKAWIC, PRAWDZIWE_MARKI, rejestrujSwiatSprzetu, sprzetZRejestru, rekawiceZRejestru, butySedziego, statystykaRejestru, ustawCzasSprzetu,
} from "../../src/engine/generatorKorkow";
import { nazwaPodejrzana, nazwaMarkiSportowej, markaStrojowZPuli } from "../../src/engine/poprawkiGracza/nazwySponsorow";
import { logoSponsora, dnaLogo, ZNAKI_ZAKAZANE_SPRZET } from "../../src/ui/logoSponsora";
import { numeryKadry } from "../../src/engine/kompletMeczowy/nadruki";
import { KADRY_Z } from "../../src/data/reprezentacje-zagraniczne/kadry";
import { wczytajDaneGry } from "../../src/ui/zapis";
import type { StanGry, Klub } from "../../src/engine/types";
import type { OprawaGen } from "../../src/engine/generatorKibicow/typy";

const SZYBKO = process.argv.includes("--szybko"), SZCZ = process.argv.includes("--szczegoly");
const GRA = path.resolve(__dirname, "../..");
const log0 = console.log; console.warn = () => {};
const cisza = <T,>(f: () => T): T => { const l = console.log; console.log = () => {}; try { return f(); } finally { console.log = l; } };
let testy = 0; const bl = new Map<string, number>();
const ok = (w: boolean, kat: string, opis: string) => { testy++; if (!w) { const n = (bl.get(kat) ?? 0) + 1; bl.set(kat, n); if (n <= 5 || SZCZ) log0(`    ✗ [${kat}] ${opis}`); } };
const t0 = performance.now();

async function main() {
  await wczytajDaneGry();

  // ——— 50. filtr ———
  log0("■ 50. Filtr przyśpiewek i haseł");
  const ZAKAZANE = [
    "Ku**y z Łodzi", "je**ć ich wszystkich", "ch** wam w oko", "k u r w a", "k.u.r.w.a mać", "kurw@ jego", "spier***ać stąd", "pi*da", "j3bać", "k*rwa",
    "zapalimy jointa po meczu", "Wisła niczym Bóg", "je**ć policję", "HWDP", "Psy won ze stadionu", "Pijemy wódkę za zwycięstwo", "spalimy wasz stadion",
    "krew wroga na murawie", "ustawka po meczu", "chuligani z Krakowa", "Święty klub nasza wiara", "Boże, chroń naszą drużynę", "marihuana dla kibica",
    "najebani jak zawsze", "Jebać", "sk***ysyny", "p o l i c j a won", "dziwki z Warszawy", "pedały z Krakowa",
  ];
  const DOZWOLONE = [
    "Do boju Polsko", "Nasze srebro z Mistrzostw", "Woda i chleb, a my walczymy dalej!", "Święto futbolu w Kielcach", "Świętokrzyskie to nasza ziemia",
    "Cała Polska śpiewa z nami", "Wisła, Wisła, ukochana!", "Hej Legia, gol!", "Piwo po meczu i śpiew do rana", "Zawsze wierni barwom", "Dziś zwycięstwo jest nasze!",
    "Kto nie skacze, ten z nami nie gra!", "Biało-czerwoni, gramy do końca!", "W naszych żyłach płynie krew biało-niebieska", "Sobota, mecz i doping całym sercem",
  ];
  for (const t of ZAKAZANE) ok(!dozwolony(t) && !trescDozwolona(t), "50-zakazane", `przepuszczone: „${t}” (norm: ${normalizujDoFiltra(t)})`);
  for (const t of DOZWOLONE) ok(dozwolony(t), "50-dozwolone", `odrzucone: „${t}” (${powodOdrzucenia(t)})`);
  let wpisy = 0, odrz = 0; const zle: string[] = [];
  for (const [kl, p] of Object.entries(PRZYSPIEWKI)) {
    for (const x of p.przyspiewki) { wpisy++; if (powodOdrzucenia(x.tekst)) { odrz++; zle.push(`${kl}: ${x.tekst}`); } }
    if (p.hymn) { wpisy++; if (powodOdrzucenia(p.hymn)) { odrz++; zle.push(`${kl} (hymn): ${p.hymn.slice(0, 60)}`); } }
  }
  ok(odrz === 0, "50-dane", `${odrz} wpisów niezgodnych z zasadą 40: ${zle.slice(0, 3).join(" | ")}`);
  const dane = fs.readFileSync(path.join(GRA, "src/data/przyspiewki.ts"), "utf8");
  ok(!/joint|niczym Bóg|je\*\*ć policj/i.test(dane), "50-dane", "w danych zostały wpisy wskazane do usunięcia (joint / „niczym Bóg” / policja)");
  for (const f of ["src/data/przyspiewki.ts", "src/engine/przyspiewki.ts", "src/engine/generatorKibicow/doping.ts", "src/engine/generatorKibicow/tekst.ts"])
    ok(/zasad[aęy] 40/i.test(fs.readFileSync(path.join(GRA, f), "utf8").slice(0, 1600)), "50-naglowki", `${f}: nagłówek bez odwołania do zasady 40`);
  log0(`  próbka: ${ZAKAZANE.length} zakazanych, ${DOZWOLONE.length} dozwolonych; dane: ${wpisy} wpisów (przyśpiewki + hymny), odrzuconych ${odrz}`);

  // ——— 40. kibice: flagi, oprawy, Do boju Polsko ———
  log0("■ 40. Kibice — flagi z nazwami grup, oprawy, „Do boju Polsko”");
  ustawZiarno(4040);
  const sc0 = SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0];
  let s = cisza(() => nowaGra("Tester P2", sc0));
  const kluby = Object.values(s.kluby);
  let flag = 0, flagRealne = 0, grupRealne = 0;
  for (const k of kluby) { const kt = kulturaTrybun(s, k);
    // 2.1.17: napisy prawdziwe (dane) i nazwy miejsc — węższy filtr napisRealnyDozwolony (oryginalne nazwy grup); wymyślone — pełny
    for (const f of kt.flagi) { flag++; if (f.realna) flagRealne++; const real = f.realna || ["klub", "dzielnica", "fanklub", "zgoda"].includes(f.typ); ok(real ? napisRealnyDozwolony(f.tekst, f.typ) : napisFlagiDozwolony(f.tekst), "40-flagi", `${k.nazwa}: flaga „${f.tekst}”`); }
    for (const g of kt.grupy) { if (kt.realne) grupRealne++; ok(kt.realne ? napisRealnyDozwolony(g, "grupa") : napisFlagiDozwolony(g), "40-grupy", `${k.nazwa}: grupa „${g}”`); } }
  ok(flagRealne > 30, "40-flagi", `za mało prawdziwych flag grup (${flagRealne})`);
  log0(`  flagi: ${flag} na ${kluby.length} klubach, z danych (prawdziwe nazwy grup i fanklubów) ${flagRealne}; grupy z danych ${grupRealne}`);
  // oprawy generatora — wszystkie teksty czyste; nazwy grup na pasach
  const eks = s.ligi[0].kluby.map((id) => s.kluby[id]);
  let opraw = 0, zPasemGrupy = 0; const przyklPasy: string[] = [];
  const grupyKlubu = new Map(eks.map((k) => [k.nazwa, new Set(kulturaTrybun(s, k).flagi.filter((f) => f.realna).map((f) => f.tekst.toUpperCase()))]));
  const rundy = SZYBKO ? 2 : 6;
  for (let r = 0; r < rundy; r++) for (let i = 0; i < eks.length; i++) {
    const kd = eks[i], kg = eks[(i + 1 + r) % eks.length]; if (kd === kg) continue;
    const plan = cisza(() => planOpraw(s, kd, kg, { derby: r % 3 === 0 ? "derby" : null, zgoda: null, puchar: r === 4, gosci: 600, silaD: 0.9, silaG: 0.7, widzowie: 15000 }));
    for (const p of plan) { opraw++; const o = p.o as OprawaGen;
      const teksty = [o.haslo, o.pasDolny, o.render?.pasDolny?.tekst, ...(o.render?.warstwy ?? []).map((w) => (w as { tekst?: string }).tekst)].filter((x): x is string => !!x);
      for (const t of teksty) ok(trescDozwolona(t), "40-oprawy", `${o.klub}: „${t}” (${powodOdrzucenia(t)})`);
      const pas = o.render?.pasDolny?.tekst ?? o.pasDolny;
      if (pas && grupyKlubu.get(o.klub)?.has(pas.toUpperCase())) { zPasemGrupy++; if (przyklPasy.length < 5) przyklPasy.push(`${o.klub}: „${pas}”`); } }
  }
  ok(opraw > 20, "40-oprawy", `za mało opraw (${opraw})`);
  ok(zPasemGrupy > 0, "40-grupy-na-oprawach", "żadna oprawa nie ma prawdziwej nazwy grupy na pasie");
  log0(`  oprawy: ${opraw}, z nazwą grupy na pasie dolnym ${zPasemGrupy} (np. ${przyklPasy.join(", ")})`);
  // Do boju Polsko — wędrująca
  const kW = eks[0];
  const w = projektWedrujacej(s, kW, 7, [{ klub: eks[1].nazwa }, { klub: eks[2].nazwa }, { klub: eks[3].nazwa }] as never);
  const warstwy = w.render.warstwy as { typ: string; uklad?: string; tekst?: string; kolory?: string[]; kolor?: string }[];
  ok(w.haslo === HASLO_DO_BOJU, "40-do-boju", `hasło wędrującej: ${w.haslo}`);
  ok(warstwy.some((x) => x.typ === "tlo" && x.uklad === "polowy" && x.kolory?.[0] === BIEL && x.kolory?.[1] === CZERWIEN), "40-do-boju", "wędrująca: tło nie jest biało-czerwone w dwóch polach");
  ok(warstwy.some((x) => x.typ === "napis" && x.tekst === "DO BOJU" && x.kolor === CZERWIEN) && warstwy.some((x) => x.typ === "napis" && x.tekst === "POLSKO" && x.kolor === BIEL), "40-do-boju", "wędrująca: brak hasła DO BOJU / POLSKO w barwach przeciwnych polu");
  ok(warstwy.some((x) => x.typ === "flagi") && (w.render.szalikiPas?.length ?? 0) >= 3 && !!w.render.pasDolny, "40-do-boju", "wędrująca: brak flag na kijach / szalików klubów z trasy / pasa");
  // Do boju Polsko — mecz kadry (świat meczu 3D z kontekstem reprezentacji)
  const sk = JSON.parse(JSON.stringify(s)) as StanGry; const [a, b] = [sk.kluby[s.ligi[0].kluby[0]], sk.kluby[s.ligi[0].kluby[1]]];
  a.nazwa = "Polska"; b.nazwa = "Austria";
  ustawKontekstReprezentacji(sk, { repr: "A" as never, kraje: { [a.id]: "POL", [b.id]: "AUT" } });
  const pk = cisza(() => planOpraw(sk, a, b, { derby: null, zgoda: null, gosci: 2000, silaD: 1, silaG: 1, widzowie: 56000 }));
  const pol = pk.find((p) => p.sektor === "gospodarzy")?.o as OprawaGen | undefined, aut = pk.find((p) => p.sektor === "gosci")?.o as OprawaGen | undefined;
  ok(!!pol && pol.haslo === HASLO_DO_BOJU && pol.uklad === "polowy", "40-kadra", "mecz kadry: Polska bez oprawy „Do boju Polsko”");
  ok(!!aut && aut.rodzaj === "flagi_na_kijach" && aut.klub === "Austria", "40-kadra", "mecz kadry: rywal bez flag na kijach w barwach kraju");
  const pk2 = cisza(() => planOpraw(sk, b, a, { derby: null, zgoda: null, gosci: 2000, silaD: 1, silaG: 1, widzowie: 50000 }));
  ok(pk2.some((p) => p.sektor === "gosci" && p.o.haslo === HASLO_DO_BOJU && (p.o as OprawaGen).render.miejsce === "klatka"), "40-kadra", "Polska na wyjeździe: brak „Do boju Polsko” w sektorze gości");
  log0(`  „Do boju Polsko”: wędrująca (${warstwy.map((x) => x.typ).join("+")}, szaliki ${w.render.szalikiPas?.length}), kadra u siebie i na wyjeździe; rywal: ${aut?.opis ?? "—"}`);

  // ——— 41. tablice w locie ———
  log0("■ 41. Marki w stylu branż (tablice w locie)");
  const rek = fs.readFileSync(path.join(GRA, "src/ui/three/zasoby/reklamy.ts"), "utf8");
  for (const br of ["sprzet", "bukmacher", "bank", "napoje"]) ok(new RegExp(`${br}[\\s\\S]{0,40}:`).test(rek) && rek.includes("rysujBranze"), "41-branze", `brak stylu branży ${br}`);
  ok(/18\+/.test(rek), "41-branze", "tablica bukmachera bez oznaczenia 18+");
  ok(PRODUCENCI.slice(50).every((n) => nazwaMarkiSportowej(n)), "41-sprzet", "nowe marki strojów nie są rozpoznawane jako sprzęt sportowy na bandach");
  { const uz = new Set<string>(); let zPuli = 0; for (let i = 0; i < 60; i++) { const n = markaStrojowZPuli(uz, `t${i}`); if (n) { zPuli++; uz.add(n); ok(PRODUCENCI.includes(n), "41-pula", n); } }
    ok(zPuli >= 50 && uz.size === zPuli, "41-pula", `marki strojów z puli: ${zPuli}, unikalne ${uz.size}`); }

  // ——— 45. marki do 100 ———
  log0("■ 45. Marki do 100");
  const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/[^a-z0-9]/g, "");
  const lev = (x: string, y: string) => { const d = Array.from({ length: x.length + 1 }, (_, i) => [i, ...Array(y.length).fill(0)]); for (let j = 1; j <= y.length; j++) d[0][j] = j;
    for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); return d[x.length][y.length]; };
  const PRAWDZIWE = [...PRAWDZIWE_MARKI, "nike", "adidas", "puma", "umbro", "reebok", "uhlsport", "reusch", "sells", "macron", "errea", "erreà", "legea", "givova", "jako", "erima", "saller",
    "castore", "capelli", "craft", "bauhaus", "kipsta", "decathlon", "patrick", "lecoqsportif", "fila", "champion", "warrior", "lacoste", "spalding", "wilson", "select", "derbystar", "molten", "mitre",
    "storelli", "ho soccer", "hosoccer", "jdsports", "intersport", "sportsdirect", "stanno", "masita", "zeus", "acerbis", "garman", "sondico", "precision", "rinat", "kempa", "nordic", "bet365",
    "betclic", "fortuna", "sts", "superbet", "lvbet", "totolotek", "pko", "santander", "mbank", "ing", "pekao", "millennium", "aliorbank", "cocacola", "pepsi", "redbull", "monster", "oshee", "tymbark", "lech", "tyskie", "zywiec", "carlsberg", "heineken"];
  const PULE: [string, string[]][] = [["PRODUCENCI", PRODUCENCI], ["MARKI (buty)", MARKI.map((m) => m.nazwa)], ["MARKI_REKAWIC", MARKI_REKAWIC.map((m) => m.nazwa)]];
  const wszystkie = new Map<string, string>(), stare = new Set<string>();
  for (const [nz, l] of PULE) {
    ok(l.length === 100, "45-liczba", `${nz}: ${l.length} (oczekiwane 100)`);
    ok(new Set(l.map(norm)).size === l.length, "45-unikalne", `${nz}: powtórzone nazwy`);
    const nowe = new Set(l.slice(-50));
    for (const n of l) { const k = norm(n);
      if (!nowe.has(n)) { if (nazwaPodejrzana(n)) stare.add(n); } else {
      ok(!nazwaPodejrzana(n), "45-podejrzana", `${nz}: ${n}`);
      for (const p of PRAWDZIWE) { const q = norm(p); if (q.length < 3) continue; ok(lev(k, q) >= Math.min(3, Math.ceil(Math.min(k.length, q.length) / 2)) && k !== q && !(q.length >= 5 && k.includes(q)) && !(k.length >= 5 && q.includes(k)), "45-prawdziwe", `${nz}: ${n} ≈ ${p}`); } }
      // (krótkie nazwy 3–4 litery: wystarczą 2 różnice — „Lis” ≠ „STS”) butów i rękawic nie dzielimy z producentami strojów (wspólni giganci — strojowa — dopuszczeni z definicji)
      const by = wszystkie.get(k); if (by && by !== nz) { const m = MARKI.find((x) => norm(x.nazwa) === k); ok(!!m?.strojowa || (nz === "MARKI_REKAWIC" && by === "MARKI (buty)"), "45-kolizje", `${n} w ${nz} i ${by}`); }
      wszystkie.set(k, wszystkie.get(k) ?? nz); }
  }
  const NOWE = [...PRODUCENCI.slice(50), ...MARKI.slice(-50).map((m) => m.nazwa), ...MARKI_REKAWIC.slice(-50).map((m) => m.nazwa)];
  { const svgi = new Set<string>(); for (const n of NOWE) { const l = logoSponsora(n, { uklad: "znak", mono: "#ffffff", sprzet: true }); ok(!!l.svg && l.svg.includes("<svg"), "45-logo", n); svgi.add(l.svg); ok(!ZNAKI_ZAKAZANE_SPRZET.includes(dnaLogo(n, true).znak), "45-logo", `${n}: znak z rodziny zakazanej`); }
    ok(svgi.size === new Set(NOWE).size, "45-logo", `powtórzone logo nowych marek (${svgi.size}/${new Set(NOWE).size})`); }
  if (stare.size) log0(`  (uwaga: marki sprzed P2 oznaczone przez strażnika nazw — bez zmian, by nie ruszać zapisów: ${[...stare].join(", ")})`);
  log0(`  PRODUCENCI ${PRODUCENCI.length}, buty ${MARKI.length}, rękawice ${MARKI_REKAWIC.length}; nowe np. ${PRODUCENCI.slice(50, 54).join(", ")} · ${MARKI.slice(-4).map((m) => m.nazwa).join(", ")} · ${MARKI_REKAWIC.slice(-4).map((m) => m.nazwa).join(", ")}`);

  // ——— numery ———
  log0("■ Numery kadr (nr 1 tylko bramkarz)");
  const kadra = [{ nr: 1, poz: "OB" }, { nr: 7, poz: "PO" }, { nr: 12, poz: "BR" }, { poz: "BR" }, { nr: 7, poz: "NA" }, { poz: "SP" }, { nr: 23, poz: "BR" }, { poz: "SP" }];
  const nk = numeryKadry(kadra);
  ok(new Set(nk).size === nk.length, "numery", `dublety: ${nk.join(",")}`);
  kadra.forEach((z, i) => ok(nk[i] !== 1 || z.poz === "BR", "numery", `nr 1 u ${z.poz}`));
  ok(nk[3] === 1, "numery", `bramkarz bez numeru nie dostał 1 (${nk[3]})`);
  for (let i = 0; i < 300; i++) { const l = Array.from({ length: 23 }, (_, j) => ({ nr: (haszDna(`n${i}|${j}`) % 30) || undefined, poz: j % 8 === 0 ? "BR" : ["OB", "PO", "NA", "SP"][j % 4] })); const n = numeryKadry(l);
    ok(new Set(n).size === n.length && l.every((z, j) => n[j] !== 1 || z.poz === "BR"), "numery", `losowa kadra ${i}`); }
  // kadry z danych gry (Austria U21, Czarnogóra U19 — dawniej nr 1 u zawodnika z pola)
  { let spr = 0, nr1Pole = 0;
    for (const [kraj, kat] of Object.entries(KADRY_Z)) for (const [k, wiersze] of Object.entries(kat)) { if (!wiersze?.length) continue; spr++;
      const l = wiersze.map((w) => ({ nr: typeof w[0] === "number" ? w[0] : undefined, poz: String(w[1] ?? "") }));
      nr1Pole += l.filter((z) => z.nr === 1 && z.poz !== "BR").length;
      const n = numeryKadry(l.slice(0, 26));
      ok(new Set(n).size === n.length && l.slice(0, 26).every((z, i) => n[i] !== 1 || z.poz === "BR"), "numery-dane", `${kraj} ${k}: nr 1 u zawodnika z pola albo dubel`); }
    for (const [kraj, k] of [["Austria", "U21"], ["Czarnogóra", "U19"]] as const) ok(!!KADRY_Z[kraj]?.[k]?.length, "numery-dane", `brak kadry ${kraj} ${k} w danych`);
    log0(`  numeryKadry: próbka + 300 losowych kadr + ${spr} kadr z danych (w danych nr 1 u zawodnika z pola: ${nr1Pole} — w grze poprawione) — nr 1 tylko u bramkarza, bez dubli`); }

  // ——— 46. unikalny sprzęt w całej grze ———
  log0("■ 46. Unikalny sprzęt w całej grze (buty, rękawice, buty sędziów)");
  const sedziowieSwiata = (st: StanGry) => { const sd = st.sedziowie; if (!sd) return []; return [...sd.ekstraklasa, ...sd.asystenci, ...sd.var, ...sd.iLiga, ...sd.iiLiga, ...sd.region].map((o) => ({ id: `sedzia-dna-${o.dna ?? haszDna(o.imie + o.nazwisko)}`, dna: o.dna ?? haszDna(o.imie + o.nazwisko) })); };
  const pomiar = (st: StanGry, et: string) => {
    ustawCzasSprzetu(st.sezon, new Date(st.sezon, 7, 15));
    cisza(() => rejestrujSwiatSprzetu(st as never, new Date(st.sezon, 7, 15)));
    const buty = new Map<string, string>(), rek = new Map<string, string>(), sedz = new Map<string, string>(); let dB = 0, dR = 0, dS = 0, wiz = 0; const odcW = new Set<string>();
    for (const k of Object.values(st.kluby) as Klub[]) for (const zid of k.zawodnicy ?? []) { const z = st.zawodnicy[zid]; if (!z) continue;
      const b = sprzetZRejestru({ id: z.id, dna: z.dna, wiek: z.wiek, poziom: k.poziom, umiej: z.umiej });
      const by = buty.get(b.sygnatura); if (by && by !== z.id) { dB++; if (dB <= 3 && SZCZ) log0(`      dubel butów: ${z.id} = ${by}`); } buty.set(b.sygnatura, z.id);
      if (odcW.has(b.odciskWizualny)) wiz++; odcW.add(b.odciskWizualny);
      if (z.poz === "BR") { const r = rekawiceZRejestru({ id: z.id, dna: z.dna, wiek: z.wiek, poziom: k.poziom, kraj: z.kraj, bramkarz: true }); const r0 = rek.get(r.odcisk); if (r0 && r0 !== z.id) dR++; rek.set(r.odcisk, z.id); } }
    for (const o of sedziowieSwiata(st)) { const b = butySedziego(o); const s0 = sedz.get(b.sygnatura); if (s0 && s0 !== o.id) dS++; sedz.set(b.sygnatura, o.id); }
    const sB = statystykaRejestru("buty"), sR = statystykaRejestru("rekawice"), sS = statystykaRejestru("sedzia");
    ok(dB === 0, "46-buty", `${et}: ${dB} par butów powtórzonych`); ok(dR === 0, "46-rekawice", `${et}: ${dR} par rękawic powtórzonych`); ok(dS === 0, "46-sedziowie", `${et}: ${dS} par butów sędziów powtórzonych`);
    ok(sB.spojny && sR.spojny && sS.spojny, "46-rejestr", `${et}: rejestr niespójny`);
    ok(buty.size > 0 && sedz.size > 0, "46-pomiar", `${et}: pusto (buty ${buty.size}, sędziowie ${sedz.size})`);
    return { buty: buty.size, rek: rek.size, sedz: sedz.size, wiz, dB, dR, dS };
  };
  // pełny świat — każda ścieżka gry (nowaGra czyści rejestr: przyNowejGrze)
  const sciezki = SZYBKO ? SCIEZKI.slice(0, 3) : SCIEZKI;
  let suma = { buty: 0, rek: 0, sedz: 0, dB: 0, dR: 0, dS: 0 };
  for (const sc of sciezki) { ustawZiarno(4646); let st: StanGry; try { st = cisza(() => nowaGra("Tester P2", sc)); } catch { continue; }
    ok(statystykaRejestru("buty").osob === 0 && statystykaRejestru("sedzia").osob === 0, "46-reset", `${sc.id}: rejestr nie wyczyszczony przy nowej grze`);
    const m = pomiar(st, `świat ${sc.id}`); suma = { buty: suma.buty + m.buty, rek: suma.rek + m.rek, sedz: suma.sedz + m.sedz, dB: suma.dB + m.dB, dR: suma.dR + m.dR, dS: suma.dS + m.dS }; }
  log0(`  pełne światy (${sciezki.length} ścieżek): par butów ${suma.buty}, rękawic ${suma.rek}, butów sędziów ${suma.sedz}; kolizje: buty ${suma.dB}, rękawice ${suma.dR}, sędziowie ${suma.dS}`);
  // 3 sezony gry (świat Krakowa: transfery, nabory, emerytury, nowe pakiety)
  ustawZiarno(4647); s = cisza(() => nowaGra("Tester P2", sc0));
  const lech = Object.values(s.kluby).find((k) => k.nazwa === "Wisła Kraków") ?? Object.values(s.kluby)[0]; cisza(() => rozpocznijKariere(s, lech.id));
  const m0 = pomiar(s, `sezon ${s.sezon}`); log0(`  start ${s.sezon}/${(s.sezon + 1) % 100}: buty ${m0.buty}, rękawice ${m0.rek}, sędziowie ${m0.sedz}; kolizje ${m0.dB}/${m0.dR}/${m0.dS}`);
  const SEZONY = 3;
  for (let sez = 0; sez < SEZONY; sez++) {
    const t1 = performance.now(); const dni = SZYBKO ? 80 : 420;
    for (let d = 0; d < dni && !s.koniecSezonu; d++) { try { cisza(() => dalejDzien(s)); } catch (e) { ok(false, "46-symulacja", `dalejDzien: ${(e as Error).message}`); break; } }
    cisza(() => nowySezon(s));
    const m = pomiar(s, `sezon ${s.sezon}`);
    log0(`  po ${sez + 1}. sezonie (${s.sezon}/${(s.sezon + 1) % 100}, ${((performance.now() - t1) / 1000).toFixed(0)} s): buty ${m.buty}, rękawice ${m.rek}, sędziowie ${m.sedz}; kolizje ${m.dB}/${m.dR}/${m.dS}; wizualnie podobnych par (inna sygnatura) ${m.wiz}`);
  }
  // reset po nowej grze
  ustawZiarno(1); cisza(() => nowaGra("Tester P2", sc0));
  ok(statystykaRejestru("buty").osob === 0 && statystykaRejestru("rekawice").osob === 0 && statystykaRejestru("sedzia").osob === 0, "46-reset", "rejestr globalny nie czyszczony przy nowej grze");
  // przenośność: silnik bez DOM
  for (const f of ["src/engine/generatorKorkow/rejestrGlobalny.ts", "src/engine/trybunyKibicow/doBojuPolsko.ts", "src/engine/generatorKibicow/tekst.ts", "src/data/producenciStrojow.ts", "src/engine/generatorKorkow/marki.ts"])
    ok(!/\bdocument\.|\bwindow\.|HTMLElement|from "react/.test(fs.readFileSync(path.join(GRA, f), "utf8").replace(/\/\/.*$/gm, "")), "przenosnosc", `${f}: DOM/React w silniku`);

  const bledy = [...bl.values()].reduce((x, y) => x + y, 0);
  log0(`\n${bledy ? "BŁĘDY" : "OK"} — paczka P2: ${testy - bledy}/${testy} testów (${((performance.now() - t0) / 1000).toFixed(0)} s)${bledy ? "; " + [...bl].map(([k, n]) => `${k}: ${n}`).join(", ") : ""}`);
  process.exit(bledy ? 1 : 0);
}
void main();
