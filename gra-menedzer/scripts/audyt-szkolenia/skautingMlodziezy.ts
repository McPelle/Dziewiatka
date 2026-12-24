// Audyt SKAUTINGU MŁODZIEŻY (sesja 5, 2.1.20): zasięg, liczba i jakość znalezionych młodych oraz dokładność raportów
// według poziomu skauta (etat `Klub.sztab.skaut`) i liczby skautów (personel, sieć skautów) — MODEL GRY
// (opis: src/engine/skautingMlodziezy.README.md). Wzory: skauting.ts (planMisji, limitMisjiGlownego, talent,
// zakonczMisjeFiltr, sporzadzRaport), generatorSztabu/wplyw.ts (premieEtatow → b.skaut), poprawkiGracza/siecSkautow.ts.
//   npx tsx scripts/audyt-szkolenia/skautingMlodziezy.ts [--sezony 5] [--poziomy 0,3,5] [--misje 40] [--ziarno 2026] [--json plik]
//   (--sezony 0 = tylko część statyczna, kilka sekund; jeden sezon całego świata ≈ 85 s na wariant)
// Premie personelu wyłączone (s.personel.bonus = {} — utrwalone getterem, bo przelicz() odświeża cache),
// specjalizacja skauta usunięta (żeby mierzyć sam poziom). Koszty misji zwracane do kasy (finanse bez wpływu).
// Kontrole (✓/✗):
//  Z1 bez skauta (poziom 0) misji nie ma; od poziomu 1 dostępne są WSZYSTKIE regiony (województwo, Polska, zagranica).
//  Z2 liczba równoległych misji: 1/1/2/2/3 dla poziomów 1–5; każdy skaut sieci +1.
//  Z3 czas misji maleje z poziomem (−6 pkt proc. na poziom), zagranica dłużej niż województwo.
//  Z4 (2.1.22) lepszy skaut ogląda TYLE SAMO albo WIĘCEJ meczów (mecze z bazowego czasu misji), także ze specjalizacją.
//  L1 liczba talentów z misji rośnie z poziomem (2 + round(0,9·lvl) + 1 w województwie).
//  J1 średni potencjał talentów rośnie z poziomem (≈ +2 pkt/poziom), 0 → 5 / 1 → 5: +6–14 pkt.
//  D1 dokładność: szerokość przedziału potencjału w raporcie i błąd środka maleją z poziomem.
//  G2 (2.1.22) wiek docelowy z filtra, atrybuty dopasowane do wieku: OVR rośnie ≈ 2,2 pkt/rok do 17 l. (15-latek nie ma
//        atrybutów 10-latka), wąskie widełki (10–12, 15–15) trzymane, pozycja wg filtra.
//  G1 granice: wiek 15–19 (filtr domyślny), potencjał ≤ 99, OVR ≤ potencjał; region krajowy → Polak, zagranica → kraj regionu.
//  P1 personel: premia skautów rośnie z liczbą skautów z malejącymi zwrotami, ≤ +2; bez etatu poziom ≤ 1.
//  A1 kluby AI: misje skautów gracza nie zmieniają ich kadr ani akademii.
//  O1 (2.1.22) „odkrycie życia” zachodzi: szansa lvl/5 × dni bazowe / 300 (≈ 1 na sezon na kraj przy lvl 5, 0 bez skauta),
//        najwyżej 1 na kraj na sezon, podbity potencjał już w raporcie.
//  S1–S3 (N sezonów): talenty i ich potencjał rosną z poziomem; podpisani do akademii mają wyższy potencjał; nabór
//        „z ulicy” bez zmian (skaut go nie dotyczy — ℹ); kluby AI: średni potencjał kadr w granicach szumu.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, przejmijKlub, rozpocznijKariere, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { nowyPracownik, poziomSztabu } from "../../src/engine/sztab";
import { DNI_SEZONU_SKAUTA, FILTR_DOMYSLNY, limitMisji, szansaOdkryciaZycia, planMisji, REGIONY_SKAUT, sciagnijTalent, wiekMinimalny, wyslijMisje, zakonczMisjeJesliCzas, type RegionSkaut } from "../../src/engine/skauting";
import { premieEtatow } from "../../src/engine/generatorSztabu/wplyw";
import { stanPersonelu } from "../../src/engine/generatorSztabu/stan";
import { kontekstKlubu, nowyCzlonek } from "../../src/engine/generatorSztabu/osoby";
import { limitSieci, rynekSkautow, zatrudnijSkauta } from "../../src/engine/poprawkiGracza/siecSkautow";
import { dzisiaj } from "../../src/engine/urazy";
import type { StanGry, Zawodnik } from "../../src/engine/types";
import fs from "node:fs";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const SEZONY = Number(arg("--sezony", "5")), ZIARNO = Number(arg("--ziarno", "2026")), MISJE = Number(arg("--misje", "40"));
const POZIOMY = arg("--poziomy", "0,3,5").split(",").map(Number);
console.warn = () => {}; const log = console.log; console.log = () => {};
const wyniki: { kontrola: string; ok: boolean; opis: string }[] = [];
const ok = (k: string, w: boolean, opis: string) => { wyniki.push({ kontrola: k, ok: w, opis }); log(`${w ? "✓" : "✗"} ${k}: ${opis}`); };
const info = (k: string, opis: string) => log(`ℹ ${k}: ${opis}`);
const f1 = (x: number) => (Number.isFinite(x) ? x.toFixed(1).replace(".", ",") : "—");
const sr = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const rosnie = (a: number[], tol = 0) => a.every((x, i) => i === 0 || x >= a[i - 1] - tol);
const KRAJE_ZAGR: Record<string, string[]> = {
  "Europa Zachodnia": ["Hiszpania", "Portugalia", "Francja", "Niemcy", "Szwecja"], "Europa Środk.-Wsch.": ["Ukraina", "Czechy", "Słowacja", "Chorwacja", "Serbia", "Litwa"],
  "Ameryka Płd.": ["Brazylia", "Argentyna"], "Afryka": ["Nigeria", "Senegal"],
};

/** Nowa kariera (ten sam klub co kondycjaAnalityk.ts: I liga, ścieżka krakow-i) z wyłączonymi premiami personelu. */
function nowaKariera(): StanGry {
  ustawZiarno(ZIARNO);
  const s = nowaGra("Audyt skautingu młodzieży", SCIEZKI.find((x) => x.id === "krakow-i")!);
  rozpocznijKariere(s, [...s.ligi[1].kluby].sort()[0]);
  return s;
}
/** s.personel.bonus = {} na stałe (przelicz()/sztabWGrze nadpisują cache — getter zwraca pusty obiekt, setter ignoruje). */
function bezPremii(s: StanGry) {
  const st = s.personel as unknown as Record<string, unknown> | undefined;
  if (!st || (st as { __bezPremii?: boolean }).__bezPremii) return;
  Object.defineProperty(st, "bonus", { get: () => ({}), set: () => {}, configurable: true, enumerable: true });
  Object.defineProperty(st, "__bezPremii", { value: true, enumerable: false });
}
/** Etat skauta o zadanym poziomie (Polak, bez specjalizacji); 0 = wakat. Zwraca pracownika (do ponownego wstawienia). */
function ustawSkauta(s: StanGry, poziom: number) {
  const k = s.kluby[s.mojKlub];
  if (poziom <= 0) { if (k.sztab) delete k.sztab.skaut; return undefined; }
  const p = nowyPracownik(s, "skaut", k.poziom); p.poziom = poziom; p.kraj = "Polska"; delete p.specjalizacja; p.kontraktDo = s.sezon + 20;
  k.sztab = { ...(k.sztab ?? {}), skaut: p };
  return p;
}
const odcisk = (s: StanGry) => Object.values(s.kluby).filter((k) => k.id !== s.mojKlub).map((k) => `${k.id}:${k.zawodnicy.join(",")}|${(k.juniorzy ?? []).join(",")}`).join(";");

// ═════════════════ CZĘŚĆ STATYCZNA (misje „na zawołanie”: dzienDo = dziś → zakonczMisjeJesliCzas) ═════════════════
const s = nowaKariera(); bezPremii(s);
const k = s.kluby[s.mojKlub];
log(`  ${k.nazwa} (szczebel ${k.poziom}); misji na wariant: ${MISJE} × region; sezonów: ${SEZONY}, poziomy: ${POZIOMY.join("/")}`);

// Z1 — zasięg
ustawSkauta(s, 0); s.misjeSkautow = []; k.kasa += 1e7;
const odm0 = wyslijMisje(s, "Moje województwo", { ...FILTR_DOMYSLNY });
ustawSkauta(s, 1);
const zasieg1 = REGIONY_SKAUT.map((r) => { s.misjeSkautow = []; return wyslijMisje(s, r, { ...FILTR_DOMYSLNY }) === null; });
s.misjeSkautow = [];
ok("Z1 bez skauta brak misji; od poziomu 1 wszystkie regiony", typeof odm0 === "string" && zasieg1.every(Boolean),
  `poziom 0: „${odm0}”; poziom 1: ${REGIONY_SKAUT.filter((_, i) => zasieg1[i]).length}/${REGIONY_SKAUT.length} regionów (zasięg NIE zależy od poziomu)`);

// Z2 — równoległe misje (etat + sieć)
const LV = [1, 2, 3, 4, 5];
const lim = LV.map((l) => { ustawSkauta(s, l); return limitMisji(s); });
ustawSkauta(s, 3);
const limS: number[] = [limitMisji(s)];
for (let i = 0; i < Math.min(3, limitSieci(s)); i++) { const kand = rynekSkautow(s)[0]; if (!kand || zatrudnijSkauta(s, kand.id)) break; limS.push(limitMisji(s)); }
if (s.poprawki) s.poprawki.siecSkautow = [];
ok("Z2 równoległe misje 1/1/2/2/3, skaut sieci +1", lim.join("/") === "1/1/2/2/3" && limS.every((x, i) => i === 0 || x === limS[i - 1] + 1),
  `poziomy 1–5: ${lim.join("/")}; poziom 3 + sieć 0…${limS.length - 1}: ${limS.join("/")} (limit sieci na szczeblu ${k.poziom}: ${limitSieci(s)})`);

// Z3 — czas misji
const REG_T: RegionSkaut[] = ["Moje województwo", "Polska", "Europa Zachodnia", "Afryka"];
const dni = LV.map((l) => { ustawSkauta(s, l); return REG_T.map((r) => planMisji(s, r)); });
log("  czas misji (dni / mecze): " + LV.map((l, i) => `lvl ${l}: ` + dni[i].map((d) => `${d.dni}/${d.mecze}`).join(" ")).join(" | ") + `  [${REG_T.join(", ")}]`);
ok("Z3 czas misji maleje z poziomem, zagranica dłużej", REG_T.every((_, j) => dni.every((d, i) => i === 0 || d[j].dni <= dni[i - 1][j].dni) && dni[4][j].dni < dni[0][j].dni) && dni.every((d) => d[0].dni < d[3].dni),
  `województwo ${dni[0][0].dni} → ${dni[4][0].dni} dni, Polska ${dni[0][1].dni} → ${dni[4][1].dni}, Afryka ${dni[0][3].dni} → ${dni[4][3].dni}`);

// Z4 — obejrzane mecze nie maleją z poziomem (poprawka 2.1.22: wcześniej liczone ze skróconych dni — lvl 5 widział mniej)
{
  const zle: string[] = [];
  for (const r of REGIONY_SKAUT) for (const cel of ["talenty", "kluby"] as const) for (const sp of [undefined, "region", "zagranica"] as const) {
    const m = LV.map((l) => { const p = ustawSkauta(s, l)!; if (sp) p.specjalizacja = sp; return planMisji(s, r, { ...FILTR_DOMYSLNY, cel }).mecze; });
    const obs = m.map((x) => Math.min(4, Math.max(1, Math.round(x / 2))));
    if (!rosnie(m) || !rosnie(obs)) zle.push(`${r}/${cel}/${sp ?? "—"}: ${m.join("/")}`);
  }
  ustawSkauta(s, 1); const m1 = planMisji(s, "Polska").mecze; ustawSkauta(s, 5); const m5 = planMisji(s, "Polska").mecze;
  ok("Z4 lepszy skaut ogląda tyle samo albo więcej meczów (wszystkie regiony, cele, specjalizacje)", !zle.length && m5 >= m1,
    `${REGIONY_SKAUT.length * 6} kombinacji, malejących ${zle.length}${zle.length ? ` (np. ${zle.slice(0, 2).join("; ")})` : ""}; Polska lvl 1 → 5: ${m1} → ${m5} meczów`);
  ustawSkauta(s, 1);
}

// L1, J1, D1, G1 — misje „talenty” (filtr domyślny 15–19 l.) w 4 regionach
type Pomiar = { ile: number[]; pot: number[]; potMax: number; szer: number[]; blad: number[]; szerO: number[]; zle: string[]; krajZle: number; doPodpisu: number };
const ai0 = odcisk(s);
const pomiar = (l: number): Pomiar => {
  ustawSkauta(s, l);
  const P: Pomiar = { ile: [], pot: [], potMax: 0, szer: [], blad: [], szerO: [], zle: [], krajZle: 0, doPodpisu: 0 };
  for (let i = 0; i < MISJE; i++) for (const [j, r] of REG_T.entries()) {
    ustawZiarno(ZIARNO + 1000 * i + j); // te same losowania dla każdego poziomu (na ile pozwala silnik)
    s.misjeSkautow = []; s.raportySkauta = {}; s.odkryci = []; k.kasa += 1e6;
    if (wyslijMisje(s, r, { ...FILTR_DOMYSLNY })) { P.zle.push(`odmowa ${r}`); continue; }
    s.misjeSkautow![0].dzienDo = dzisiaj(s);
    zakonczMisjeJesliCzas(s);
    const ids = Object.keys(s.raportySkauta ?? {});
    P.ile.push(ids.length);
    for (const id of ids) {
      const z = s.zawodnicy[id] as Zawodnik, rp = s.raportySkauta![id];
      P.pot.push(z.potencjal); P.potMax = Math.max(P.potMax, z.potencjal);
      P.szer.push(rp.potMax - rp.potMin); P.szerO.push(rp.ovrMax - rp.ovrMin); P.blad.push(Math.abs((rp.potMin + rp.potMax) / 2 - z.potencjal));
      if (z.wiek < 15 || z.wiek > 19 || z.potencjal > 99 || z.umiej > z.potencjal + 0.5) P.zle.push(`${z.wiek} l./pot ${z.potencjal}/OVR ${z.umiej.toFixed(1)}`);
      const zagr = KRAJE_ZAGR[r];
      if (zagr ? !z.kraj || !zagr.includes(z.kraj) : !!z.kraj && z.kraj !== "Polska") P.krajZle++;
      if (z.wiek >= wiekMinimalny(z)) P.doPodpisu++;
    }
    for (const id of ids) if (!s.zawodnicy[id]?.klubId) delete s.zawodnicy[id]; // sprzątanie (talenty bezklubowe)
    s.raportySkauta = {}; s.odkryci = [];
  }
  return P;
};
const POM = LV.map(pomiar);
const aiPo = odcisk(s);
log("  ┌ poziom │ talenty/misję │ śr. potencjał │ maks. │ szer. przedziału pot. │ błąd środka │ szer. OVR │ do podpisu");
for (const [i, l] of LV.entries()) { const p = POM[i]; log(`  │   ${l}    │ ${f1(sr(p.ile)).padStart(13)} │ ${f1(sr(p.pot)).padStart(13)} │ ${String(Math.round(p.potMax)).padStart(5)} │ ${f1(sr(p.szer)).padStart(21)} │ ${f1(sr(p.blad)).padStart(11)} │ ${f1(sr(p.szerO)).padStart(9)} │ ${(p.doPodpisu / Math.max(1, p.pot.length) * 100).toFixed(0)}%`); }
const ileS = POM.map((p) => sr(p.ile)), potS = POM.map((p) => sr(p.pot)), szS = POM.map((p) => sr(p.szer)), blS = POM.map((p) => sr(p.blad));
ok("L1 liczba talentów na misję rośnie z poziomem", rosnie(ileS) && ileS[4] > ileS[0] + 2, `${ileS.map(f1).join(" → ")} (województwo +1)`);
ok("J1 średni potencjał rośnie z poziomem, 1 → 5: +6–14 pkt", rosnie(potS, 0.5) && potS[4] - potS[0] >= 6 && potS[4] - potS[0] <= 14, `${potS.map(f1).join(" → ")} (Δ ${f1(potS[4] - potS[0])})`);
ok("D1 przedział potencjału i błąd środka maleją z poziomem", rosnie(szS.map((x) => -x), 0.3) && szS[4] < szS[0] && blS[4] < blS[0], `szerokość ${szS.map(f1).join(" → ")}; błąd ${blS.map(f1).join(" → ")}`);
const zleG = POM.flatMap((p) => p.zle), krajZ = POM.reduce((a, p) => a + p.krajZle, 0);
ok("G1 granice: wiek 15–19, pot ≤ 99, OVR ≤ pot, kraj wg regionu", !zleG.length && !krajZ && Math.max(...POM.map((p) => p.potMax)) <= 99,
  `${POM.reduce((a, p) => a + p.pot.length, 0)} talentów; poza granicami ${zleG.length}${zleG.length ? ` (np. ${zleG.slice(0, 3).join(", ")})` : ""}; zły kraj ${krajZ}; maks. potencjał ${f1(Math.max(...POM.map((p) => p.potMax)))}; ułamkowy potencjał u ${POM.reduce((a, p) => a + p.pot.filter((x) => x % 1).length, 0)}`);
ok("A1 kluby AI niezależne od misji gracza", ai0 === aiPo, `${Object.keys(s.kluby).length - 1} klubów: kadry i akademie ${ai0 === aiPo ? "bez zmian" : "ZMIENIONE"}`);

// O1 — „odkrycie życia” (poprawka 2.1.22: wcześniej martwy kod — zakonczMisjeFiltr przenosił s.skauting, więc nigdy nie zachodziło)
{
  const M = 200, RO: RegionSkaut = "Polska";
  const perly = (l: number, opcje: { reset: boolean; bezEtatu?: boolean }) => {
    ustawSkauta(s, l); s.perelkiSkauta = {}; let n = 0, wRaporcie = 0;
    for (let i = 0; i < M; i++) {
      ustawZiarno(ZIARNO + 7000 + i);
      s.misjeSkautow = []; s.raportySkauta = {}; s.odkryci = []; k.kasa += 1e6; if (opcje.reset) s.perelkiSkauta = {};
      if (wyslijMisje(s, RO, { ...FILTR_DOMYSLNY })) continue;
      s.misjeSkautow![0].dzienDo = dzisiaj(s);
      if (opcje.bezEtatu) ustawSkauta(s, 0); // skaut odszedł w trakcie misji
      const w0 = s.wiadomosci.length;
      zakonczMisjeJesliCzas(s);
      const nowe = s.wiadomosci.slice(0, s.wiadomosci.length - w0).filter((w) => w.tekst.startsWith("💎"));
      n += nowe.length;
      for (const w of nowe) { const z = Object.keys(s.raportySkauta ?? {}).map((id) => s.zawodnicy[id]).find((x) => x && w.tekst.includes(`pot. ${Math.floor(x.potencjal)}`)); if (z) wRaporcie++; }
      for (const id of Object.keys(s.raportySkauta ?? {})) if (!s.zawodnicy[id]?.klubId) delete s.zawodnicy[id];
      s.raportySkauta = {}; s.odkryci = [];
      if (opcje.bezEtatu) ustawSkauta(s, l);
    }
    return { n, wRaporcie };
  };
  const p5 = szansaOdkryciaZycia(5, 16), p1 = szansaOdkryciaZycia(1, 16);
  const r5 = perly(5, { reset: true }), r1 = perly(1, { reset: true }), lim = perly(5, { reset: false }), bez = perly(5, { reset: true, bezEtatu: true });
  const e5 = M * p5, sd5 = Math.sqrt(M * p5 * (1 - p5)), e1 = M * p1, sd1 = Math.sqrt(M * p1 * (1 - p1));
  const naSezon = LV.map((l) => { ustawSkauta(s, l); return (DNI_SEZONU_SKAUTA / planMisji(s, RO).dni) * szansaOdkryciaZycia(l, 16); });
  ok("O1 „odkrycie życia” zachodzi: lvl/5 × dni/300, 0 bez skauta, ≤ 1 na kraj na sezon",
    szansaOdkryciaZycia(0, 16) === 0 && Math.abs(p5 - 5 * p1) < 1e-9 && Math.abs(r5.n - e5) <= 3 * sd5 + 1 && Math.abs(r1.n - e1) <= 3 * sd1 + 1 && r5.n > r1.n
      && lim.n <= 1 && bez.n === 0 && r5.wRaporcie === r5.n && naSezon[4] >= 0.8 && naSezon[4] <= 1.3 && Math.abs(naSezon[0] / naSezon[4] - 0.2) < 0.05,
    `${M} misji „Polska”: lvl 5 → ${r5.n} (oczek. ${f1(e5)}), lvl 1 → ${r1.n} (oczek. ${f1(e1)}); bez resetu sezonu ${lim.n} (limit 1); skaut odszedł w trakcie → ${bez.n}; `
    + `w raporcie z podbitym potencjałem ${r5.wRaporcie}/${r5.n}; ciągła praca w Polsce — na sezon: ${naSezon.map((x) => x.toFixed(2).replace(".", ",")).join(" / ")} (lvl 1–5)`);
  s.perelkiSkauta = {};
}

// G2 — wiek docelowy i atrybuty do wieku (poprawka 2.1.22: wcześniej wiek przycinano po „odmłodzeniu” atrybutów)
{
  ustawSkauta(s, 3);
  const zbierz = (f: typeof FILTR_DOMYSLNY, n: number) => {
    const out: Zawodnik[] = [];
    for (let i = 0; i < n; i++) for (const [j, r] of (["Polska", "Afryka", "Europa Zachodnia"] as RegionSkaut[]).entries()) {
      ustawZiarno(ZIARNO + 9000 + 10 * i + j);
      s.misjeSkautow = []; s.raportySkauta = {}; s.odkryci = []; s.perelkiSkauta = {}; k.kasa += 1e6;
      if (wyslijMisje(s, r, { ...f })) continue;
      s.misjeSkautow![0].dzienDo = dzisiaj(s);
      zakonczMisjeJesliCzas(s);
      for (const id of Object.keys(s.raportySkauta ?? {})) { const z = s.zawodnicy[id]; if (z && !z.klubId) { out.push({ ...z }); delete s.zawodnicy[id]; } }
      s.raportySkauta = {}; s.odkryci = [];
    }
    return out;
  };
  const T = zbierz({ ...FILTR_DOMYSLNY }, MISJE);
  const ovrW = (w: number) => sr(T.filter((z) => z.wiek === w).map((z) => z.umiej));
  const d1516 = ovrW(16) - ovrW(15), d1617 = ovrW(17) - ovrW(16);
  const mlodzi = zbierz({ ...FILTR_DOMYSLNY, wiekOd: 10, wiekDo: 12 }, Math.ceil(MISJE / 4));
  const rowno15 = zbierz({ ...FILTR_DOMYSLNY, wiekOd: 15, wiekDo: 15, pozycja: "BR" }, Math.ceil(MISJE / 4));
  const zleWiek = [...mlodzi.filter((z) => z.wiek < 10 || z.wiek > 12), ...rowno15.filter((z) => z.wiek !== 15)].length;
  const zlaPoz = rowno15.filter((z) => z.poz !== "BR").length;
  const ovr10_12 = sr(mlodzi.map((z) => z.umiej)), ovr15 = sr(rowno15.map((z) => z.umiej));
  ok("G2 wiek z filtra docelowy, atrybuty dopasowane do wieku (≈ +2,2 OVR/rok do 17 l.)",
    d1516 > 0.8 && d1516 < 4 && d1617 > 0.8 && d1617 < 4 && !zleWiek && !zlaPoz && ovr10_12 < ovr15 - 4,
    `filtr 15–19 (${T.length} talentów): OVR 15/16/17 l. ${f1(ovrW(15))} / ${f1(ovrW(16))} / ${f1(ovrW(17))} (Δ ${f1(d1516)}, ${f1(d1617)}); `
    + `filtr 10–12: ${mlodzi.length}, śr. OVR ${f1(ovr10_12)}; filtr 15–15 BR: ${rowno15.length}, śr. OVR ${f1(ovr15)}; zły wiek ${zleWiek}, zła pozycja ${zlaPoz}`);
  s.perelkiSkauta = {};
}

// P1 — liczba skautów w personelu (premieEtatow → b.skaut)
{
  const st = stanPersonelu(s); bezPremii(s); // personel powstaje leniwie
  const reszta = st.osoby.filter((o) => !["skaut", "analitykRynku", "dyrektorSportowy"].includes(o.rola));
  const ctx = kontekstKlubu(k);
  const b = [0, 1, 2, 3, 4, 6].map((n) => premieEtatow({ ...st, osoby: [...reszta, ...Array.from({ length: n }, (_, i) => nowyCzlonek(s, ctx, "skaut", `audytSk${i}`, { jakosc: 3 }))] }).skaut ?? 0);
  const b5 = premieEtatow({ ...st, osoby: [...reszta, ...Array.from({ length: 6 }, (_, i) => nowyCzlonek(s, ctx, "skaut", `audytSk5_${i}`, { jakosc: 5 }))] }).skaut ?? 0;
  const przyr = b.slice(1).map((x, i) => x - b[i]);
  if (k.sztab) delete k.sztab.skaut;
  const bezEtatu = Math.min(1, b[3]); // poziomSztabu bez etatu: min(1, premia)
  ok("P1 premia skautów personelu rośnie z malejącymi zwrotami, ≤ +2; bez etatu ≤ 1", rosnie(b) && b[1] > 0 && przyr[0] >= przyr[2] && b5 <= 2 && bezEtatu <= 1,
    `0/1/2/3/4/6 skautów (jakość 3): +${b.map((x) => x.toString().replace(".", ",")).join(" / +")} poziomu; 6 × jakość 5: +${b5}; bez etatu poziom ${bezEtatu}`);
  info("P1 skala", `poziom = min(5, etat + premia) — premia jest w ćwiartkach (np. 3,25), więc talenty/misję, mgła i limit misji liczą się z poziomu ułamkowego`);
}

// ═════════════════ CZĘŚĆ SEZONOWA (N sezonów całego świata) ═════════════════
type Wariant = { poziom: number; talenty: number; pot: number[]; potTop: number; podpisani: number[]; nabor: number[]; aiPot: number; aiTalenty: number; aiN: number; misje: number; koszt: number; czas: number; regiony: Record<string, number> };
const warianty: Wariant[] = [];
if (SEZONY > 0) for (const poz of POZIOMY) {
  const t0 = performance.now(); // Date.now jest podmienione przez ustawZiarno
  const g = nowaKariera(); bezPremii(g);
  let etat = ustawSkauta(g, poz);
  const W: Wariant = { poziom: poz, talenty: 0, pot: [], potTop: 0, podpisani: [], nabor: [], aiPot: 0, aiTalenty: 0, aiN: 0, misje: 0, koszt: 0, czas: 0, regiony: {} };
  const widziani = new Set<string>(), juniorzyZnani = new Set<string>(g.kluby[g.mojKlub].juniorzy ?? []);
  const zSkautingu = new Set<string>(), talentyId = new Set<string>(); // talentyId: tylko talenty z misji (bez raportów ze sparingów)
  let ri = 0;
  for (let sez = 0; sez < SEZONY; sez++) {
    let d = 0;
    while (!g.koniecSezonu && d < 520) {
      const kk = g.kluby[g.mojKlub];
      bezPremii(g);
      // silnik sam obsadza wymagane etaty (licencja I ligi wymaga skauta) — wariant trzymamy na siłę, sieć skautów pusta
      if (kk.sztab?.skaut !== etat) { etat = ustawSkauta(g, poz); }
      if (g.poprawki?.siecSkautow?.length) g.poprawki.siecSkautow = [];
      // gracz wysyła skautów w kółko po regionach, gdy tylko ktoś jest wolny (koszt zwracany — finanse bez wpływu)
      for (let n = 0; n < 4 && (g.misjeSkautow?.length ?? 0) < limitMisji(g); n++) {
        const r = REGIONY_SKAUT[ri % REGIONY_SKAUT.length]; const kasa = kk.kasa; kk.kasa += 1e7;
        const e = wyslijMisje(g, r, { ...FILTR_DOMYSLNY }); kk.kasa -= 1e7;
        if (e) break;
        ri++; W.misje++; W.koszt += kasa - kk.kasa; kk.kasa = kasa;
      }
      dalejDzien(g); d++;
      if (g.zwolniony) { const w = wolneKlubyDlaZwolnionego(g); if (!w.length) break; przejmijKlub(g, w[0]); etat = ustawSkauta(g, poz); }
      // talenty z misji = nowe raporty o bezklubowych ≤ 19 l. (lista „odkryci” jest przycinana do 30 jeszcze w dniu misji,
      // raporty — do 60 najnowszych, więc liczymy je codziennie; raporty ze sparingów dotyczą zawodników z klubów)
      for (const id of Object.keys(g.raportySkauta ?? {})) if (!widziani.has(id)) {
        widziani.add(id); const z = g.zawodnicy[id]; if (!z || z.klubId || z.wiek > 19) continue;
        talentyId.add(id); W.talenty++; W.pot.push(z.potencjal); W.potTop = Math.max(W.potTop, z.potencjal);
        const reg = z.kraj && z.kraj !== "Polska" ? "zagranica" : "Polska"; W.regiony[reg] = (W.regiony[reg] ?? 0) + 1;
      }
      for (const id of g.kluby[g.mojKlub].juniorzy ?? []) if (!juniorzyZnani.has(id)) { juniorzyZnani.add(id); const z = g.zawodnicy[id]; if (z && !zSkautingu.has(id)) W.nabor.push(z.potencjal); }
    }
    // przed przełomem: podpisz do 3 najlepszych (wg prawdziwego potencjału) dostępnych talentów
    const kand = (g.odkryci ?? []).map((id) => g.zawodnicy[id]).filter((z): z is Zawodnik => !!z && !z.klubId && z.wiek <= 19).sort((a, b) => b.potencjal - a.potencjal);
    let podp = 0;
    for (const z of kand) { if (podp >= 3) break; zSkautingu.add(z.id); if (!sciagnijTalent(g, z.id)) { W.podpisani.push(z.potencjal); juniorzyZnani.add(z.id); podp++; } }
    nowySezon(g);
    log(`  [skaut ${poz}] s${g.sezon}: ${d} dni, misje ${W.misje}, talenty ${W.talenty}, podpisani ${W.podpisani.length} (${Math.round((performance.now() - t0) / 1000)} s)`);
  }
  const aiZ = Object.values(g.kluby).filter((x) => x.id !== g.mojKlub && x.poziom <= 4).flatMap((x) => x.zawodnicy).map((id) => g.zawodnicy[id]).filter(Boolean);
  W.aiPot = sr(aiZ.map((z) => z.potencjal)); W.aiN = aiZ.length; W.aiTalenty = [...talentyId].filter((id) => { const z = g.zawodnicy[id]; return !!z?.klubId && z.klubId !== g.mojKlub; }).length; W.czas = (performance.now() - t0) / 1000;
  warianty.push(W);
}
if (warianty.length) {
  log(`\n  ┌ skaut │ misje │ talenty │ śr. pot. │ maks. │ zagranica │ podpisani (śr. pot.) │ nabór z ulicy (śr. pot.) │ AI śr. pot. kadr │ koszt misji │ czas`);
  for (const w of warianty) log(`  │   ${w.poziom}   │ ${String(w.misje).padStart(5)} │ ${String(w.talenty).padStart(7)} │ ${f1(sr(w.pot)).padStart(8)} │ ${String(Math.round(w.potTop)).padStart(5)} │ ${String(w.regiony["zagranica"] ?? 0).padStart(9)} │ ${`${w.podpisani.length} (${f1(sr(w.podpisani))})`.padStart(20)} │ ${`${w.nabor.length} (${f1(sr(w.nabor))})`.padStart(24)} │ ${f1(w.aiPot).padStart(16)} │ ${Math.round(w.koszt / 1000)} tys. zł │ ${Math.round(w.czas)} s`);
  const tal = warianty.map((w) => w.talenty), pt = warianty.map((w) => sr(w.pot)).filter(Number.isFinite), pp = warianty.map((w) => sr(w.podpisani)).filter(Number.isFinite);
  ok(`S1 talenty przez ${SEZONY} sez. rosną z poziomem`, rosnie(tal) && tal[tal.length - 1] > tal[0] && (POZIOMY[0] > 0 || tal[0] === 0), POZIOMY.map((p, i) => `skaut ${p}: ${tal[i]}`).join(", "));
  ok("S2 potencjał talentów i podpisanych rośnie z poziomem", rosnie(pt, 0.5) && rosnie(pp, 1), `talenty: ${pt.map(f1).join(" → ")}; podpisani: ${pp.map(f1).join(" → ")}`);
  // Światy wariantów rozchodzą się losowo (inna liczba losowań), więc średnia AI nie jest testem niezależności (to robi A1);
  // tu sprawdzamy kanał, którym skauting gracza mógłby zasilić AI: talenty z misji podpisane przez kluby AI.
  const aiP = warianty.map((w) => w.aiPot);
  ok("S3 kluby AI: talenty z misji gracza nie zasilają kadr AI (≤ 1% kadr szczebli 1–4)", warianty.every((w) => w.aiTalenty <= 0.01 * w.aiN),
    warianty.map((w) => `skaut ${w.poziom}: ${w.aiTalenty} talentów w AI / ${w.aiN} zawodników`).join("; "));
  info("S3 średni potencjał kadr AI (szczeble 1–4)", `${aiP.map(f1).join(" / ")} — rozrzut światów, nie efekt skauta`);
  info("S nabór z ulicy", `${warianty.map((w) => `skaut ${w.poziom}: ${w.nabor.length} adeptów, śr. pot. ${f1(sr(w.nabor))}`).join("; ")} — nabór akademii nie czyta poziomu skauta`);
}

const j = arg("--json", ""); if (j) fs.writeFileSync(j, JSON.stringify({ sezony: SEZONY, ziarno: ZIARNO, statyczne: LV.map((l, i) => ({ poziom: l, ile: ileS[i], pot: potS[i], szer: szS[i], blad: blS[i] })), warianty, wyniki }, null, 1));
log(wyniki.every((w) => w.ok) ? "\nOK — audyt skautingu młodzieży" : `\nBŁĘDY: ${wyniki.filter((w) => !w.ok).length}`);
process.exit(wyniki.every((w) => w.ok) ? 0 : 1);
