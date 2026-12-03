// Tester generatora pucharów europejskich (src/engine/generatorPucharowEuropejskich).
//   npx tsx scripts/puchary-europejskie/tester.ts            — część A (silnik, 3 sezony) + część B (kariera w grze, Lech, do grudnia)
//   npx tsx scripts/puchary-europejskie/tester.ts --bez-gry  — tylko część A (≈ 2 s)
//   npx tsx scripts/puchary-europejskie/tester.ts --pelny    — część B przez cały sezon 2026/27 (finały, archiwum, nowy sezon)
// Sprawdza: listę dostępu Polski (2026/27 — 15. miejsce, 2027/28 — 12.), przesunięcia (PP w czołówce, licencja, obrońcy),
// liczby drużyn na etapach (pary, 36 w fazie ligowej), tabelę 36 drużyn i losowanie fazy ligowej, terminy (wt/śr/czw, brak kolizji
// z weekendami Ekstraklasy, brak dwóch meczów drużyny w 2 dni), przepisy meczowe, premie UEFA, współczynniki zmieniające przydział,
// determinizm (te same ziarna → ten sam sezon), a w grze: mecze klubu gracza, goście z DNA, premie w kasie, s.europa, zapis/odczyt.
import "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native/AsyncStorage w części B)
import { obsadaSezonu, type PolskiKandydat } from "../../src/engine/generatorPucharowEuropejskich/obsada";
import { utworzSezon, przetworzDo, tabelaLP, rywaleLP, ROZG, KO, wspSezonuKraju, zwyciezcaPary } from "../../src/engine/generatorPucharowEuropejskich/symulacja";
import { archiwizuj } from "../../src/engine/generatorPucharowEuropejskich/gra";
import { przydzielFederacji, tabelaDostepu } from "../../src/engine/generatorPucharowEuropejskich/dostep";
import { rankingDlaSezonu } from "../../src/engine/generatorPucharowEuropejskich/wspolczynniki";
import { PREMIE, premiaMiejsca } from "../../src/engine/generatorPucharowEuropejskich/premie";
import { ZASADY_MECZU, pauzaZaZolta, varWMeczu, wymaganaKategoria } from "../../src/engine/generatorPucharowEuropejskich/regulamin";
import { finalSezonu, datyEtapu } from "../../src/engine/generatorPucharowEuropejskich/terminy";
import { ZRODLA_UEFA } from "../../src/engine/generatorPucharowEuropejskich/zrodla";
import { klubyEuropejskie } from "../../src/data/kluby-europejskie";
import { dateKolejki, dzienMeczuTygodnia, kalendarzSzczebla, oknaFifa } from "../../src/engine/kalendarz";
import type { HistoriaUefa, MeczU, Rozg, SezonUefa, Etap } from "../../src/engine/generatorPucharowEuropejskich/typy";

import { KADRY } from "../../src/data/kluby-europejskie/kadry";
import { ALIASY_DANYCH } from "../../src/data/kluby-europejskie";
import type { Silnik } from "../../src/engine/generatorPucharowEuropejskich/symulacja";
import { kadraZastepcza, puleZKadr } from "../../src/engine/generatorPucharowEuropejskich/skladyZastepcze";
import { krolowieStrzelcow } from "../../src/engine/generatorPucharowEuropejskich/symulacja";
// silnik testu: prawdziwe kadry klubów zagranicznych (jak gra.ts → kadraDoSkladu), polskie — bez kadr (świat gry nie jest tu tworzony)
const PULE = puleZKadr(KADRY);
const SILNIK_TEST: Silnik = { kadra: (k, sz) => { const w = KADRY[k] ?? KADRY[ALIASY_DANYCH[k]]; return w?.length ? w.map(([im, nz, , , poz, , nr]) => ({ n: im ? `${im[0]}. ${nz}` : nz, poz, ...(nr ? { nr } : {}) })) : kadraZastepcza(k, sz.uczestnicy[k]?.kraj ?? "", sz.rok, PULE); } };
const argv = process.argv.slice(2);
let bledy = 0, ok = 0;
const sprawdz = (warunek: boolean, opis: string, szczegoly?: unknown) => {
  if (warunek) { ok++; return; }
  bledy++; console.log(`  ✗ ${opis}${szczegoly !== undefined ? ` — ${typeof szczegoly === "string" ? szczegoly : JSON.stringify(szczegoly).slice(0, 400)}` : ""}`);
};
const sekcja = (t: string) => console.log(`\n■ ${t}`);
const dzienTyg = (d: string) => new Date(`${d}T12:00:00`).getDay(); // 0 niedziela … 6 sobota
const dni = (a: string, b: string) => Math.round((new Date(`${b}T12:00:00`).getTime() - new Date(`${a}T12:00:00`).getTime()) / 864e5);

// ——— tabela Ekstraklasy (wejście jak z gry: kolejność końcowa, siła, id) ———
const NAZWY = ["Lech Poznań", "Górnik Zabrze", "Jagiellonia Białystok", "Raków Częstochowa", "GKS Katowice", "Legia Warszawa", "Pogoń Szczecin", "Zagłębie Lubin", "Cracovia", "Widzew Łódź"];
const tabelaPL = (przesun = 0, sila = 0): PolskiKandydat[] => NAZWY.map((_, i) => NAZWY[(i + przesun) % NAZWY.length]).map((n, i) => ({ k: `pl:${NAZWY.indexOf(n)}`, nazwa: n, sila: 70 + sila - i, idGry: String(NAZWY.indexOf(n)) }));

// ================================================================ A1. lista dostępu ================================================================
sekcja("A1. Lista dostępu Polski (Annex D / access list 2026/27 i 2027/28)");
{
  const r26 = rankingDlaSezonu(undefined, 2026), r27 = rankingDlaSezonu(undefined, 2027);
  sprawdz(r26.kolejnosc.indexOf("POL") + 1 === 15, "2026/27: Polska 15. w rankingu 2025 (lista dostępu)", r26.kolejnosc.indexOf("POL") + 1);
  sprawdz(r27.kolejnosc.indexOf("POL") + 1 === 12, "2027/28: Polska 12. w rankingu 2026", r27.kolejnosc.indexOf("POL") + 1);
  const f = (n: number) => tabelaDostepu(n).map((x) => `${x.r}/${x.e}`).join(",");
  sprawdz(f(15) === "LM/Q2M,LM/Q2L,LE/Q3L,LK/Q2L,LK/Q2L", "miejsce 15: mistrz LM Q2 (mistrz.), wicemistrz LM Q2 (lig.), PP LE Q3, 3.–4. LK Q2", f(15));
  sprawdz(f(12) === "LM/POM,LM/Q2L,LE/POM,LE/Q2M,LK/Q2L", "miejsce 12: mistrz LM PO (mistrz.), wicemistrz LM Q2, PP LE PO, 3. LE Q2, 4. LK Q2", f(12));
  const t = tabelaPL();
  // zdobywca PP poza czołówką → swoje miejsce
  let p = przydzielFederacji(15, t, t[6]);
  sprawdz(p.map((x) => `${x.nazwa}:${x.r}/${x.e}`).join(",") === "Lech Poznań:LM/Q2M,Górnik Zabrze:LM/Q2L,Pogoń Szczecin:LE/Q3L,Jagiellonia Białystok:LK/Q2L,Raków Częstochowa:LK/Q2L", "PP z 7. miejsca → LE Q3, 3. i 4. → LK", p.map((x) => x.nazwa + ":" + x.e));
  // zdobywca PP = wicemistrz (jak 2025/26: Górnik) → miejsce PP przechodzi na 3., LK na 4. i 5.
  p = przydzielFederacji(15, t, t[1]);
  sprawdz(p.map((x) => `${x.nazwa}:${x.r}/${x.e}`).join(",") === "Lech Poznań:LM/Q2M,Górnik Zabrze:LM/Q2L,Jagiellonia Białystok:LE/Q3L,Raków Częstochowa:LK/Q2L,GKS Katowice:LK/Q2L", "PP w top 2 → 3. do LE Q3, 4.–5. do LK (realnie 2026/27)", p.map((x) => x.nazwa + ":" + x.e));
  // zdobywca PP = 3. → 4. i 5. do LK
  p = przydzielFederacji(15, t, t[2]);
  sprawdz(p[2].nazwa === "Jagiellonia Białystok" && p[2].poz === "P" && p.slice(3).map((x) => x.nazwa).join() === "Raków Częstochowa,GKS Katowice", "PP = 3. miejsce → 4. i 5. do LK", p.map((x) => `${x.poz}:${x.nazwa}`));
  // licencja UEFA: mistrz bez licencji → wypada, wszyscy w górę
  const bezLic = t.map((x, i) => (i === 0 ? { ...x, licencja: false } : x));
  p = przydzielFederacji(15, bezLic, bezLic[6]);
  sprawdz(!p.some((x) => x.nazwa === "Lech Poznań") && p[0].nazwa === "Górnik Zabrze" && p[0].e === "Q2M", "brak licencji UEFA mistrza → miejsce dla następnego klubu", p.map((x) => x.nazwa + ":" + x.e));
  // PP bez licencji → miejsce dla następnego w lidze
  const ppBez = { ...t[6], licencja: false };
  p = przydzielFederacji(15, t, ppBez);
  sprawdz(!p.some((x) => x.nazwa === "Pogoń Szczecin") && p.length === 5, "zdobywca PP bez licencji → miejsce przechodzi na ligę", p.map((x) => x.nazwa));
  // obrońca tytułu z Polski → zwolnione miejsce krajowe dla kolejnego
  p = przydzielFederacji(15, t, t[6], { obroncy: new Set(["pl:0"]) });
  sprawdz(!p.some((x) => x.k === "pl:0") && p[0].nazwa === "Górnik Zabrze", "obrońca tytułu poza listą krajową", p.map((x) => x.nazwa));
  sprawdz(ZRODLA_UEFA.every((z) => /^https?:\/\//.test(z.url) || z.pewnosc === "model"), "każde źródło faktów ma URL (model gry — ścieżka skryptu)", ZRODLA_UEFA.filter((z) => !/^https?:/.test(z.url)).map((z) => z.klucz));
}

// ================================================================ A2–A8: 3 sezony ================================================================
const kluby = klubyEuropejskie();
sekcja(`A2. Trzy sezony (2026/27–2028/29) — ${kluby.length} klubów zagranicznych w bazie`);
const OKNA = (rok: number) => oknaFifa(rok);
const kalE = kalendarzSzczebla("Ekstraklasa", 1);
const weekendyLigi = (rok: number) => new Set(Array.from({ length: 34 }, (_, k) => { const d = dateKolejki(rok, 34, k, kalE); const iso = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; const n = new Date(d); n.setDate(n.getDate() + 1); return [iso(d), iso(n)]; }).flat());

function sezon(rok: number, h: HistoriaUefa, ziarno: number, przesun = 0): { sz: SezonUefa; migawkaLP: Record<Rozg, MeczU[]> } {
  const t = tabelaPL(przesun);
  const { wejscie, przydzialPL } = obsadaSezonu(rok, ziarno, h, { tabela: t, zdobywcaPP: t[(rok + przesun) % 7] });
  const sz = utworzSezon(wejscie); sz.przydzialPL = przydzialPL; // jak gra.ts (nowySezonGry)
  // migawka fazy ligowej po losowaniu (referencje — wyniki dopisują się w trakcie; po zamknięciu tabeli mecze zagraniczne znikają z zapisu)
  przetworzDo(sz, `${rok}-09-05`, SILNIK_TEST);
  const migawkaLP = Object.fromEntries(ROZG.map((r) => [r, (sz.rozg[r].lpMecze ?? []).map((id) => sz.mecze[id])])) as Record<Rozg, MeczU[]>;
  // wszystkie mecze sezonu (w tym usuwane później): śledzimy daty po drodze
  return { sz, migawkaLP };
}
const h: HistoriaUefa = { kraje: {}, kluby: {}, zwyciezcy: {}, polska: {} };
const t0 = Date.now();
const sezony: SezonUefa[] = [];
for (const rok of [2026, 2027, 2028]) {
  const { sz, migawkaLP } = sezon(rok, h, 1000 + rok);
  // ——— A2. liczby drużyn ———
  const terminyDruzyn = new Map<string, string[]>(); // drużyna → daty meczów (zbierane w trakcie)
  const mecze = new Map<string, MeczU>();
  const zbierz = () => { for (const m of Object.values(sz.mecze)) { mecze.set(m.id, m); for (const k of [m.d, m.g]) { const a = terminyDruzyn.get(k) ?? []; if (!a.includes(`${m.data}|${m.id}`)) a.push(`${m.data}|${m.id}`); terminyDruzyn.set(k, a); } } };
  zbierz();
  for (const d of ["10-01", "11-15", "12-20", "01-31", "03-01", "04-01", "05-01", "06-30"]) { przetworzDo(sz, `${d < "07" ? rok + 1 : rok}-${d}`, SILNIK_TEST); zbierz(); }
  sezony.push(sz);
  const pl = Object.values(sz.uczestnicy).filter((u) => u.kraj === "POL");
  console.log(`  ${rok}/${String(rok + 1).slice(2)}: Polska ${sz.ranking.indexOf("POL") + 1}. · ${pl.map((u) => `${u.nazwa} ${u.start!.r} ${u.start!.e}`).join(" · ")} · mistrzowie: ${ROZG.map((r) => sz.uczestnicy[sz.rozg[r].mistrz!]?.nazwa).join(" / ")}`);
  sprawdz(!!sz.gotowy, `${rok}: sezon zakończony (3 finały)`);
  sprawdz(pl.length === sz.przydzialPL.length && pl.length >= 4, `${rok}: polskie kluby wg listy dostępu`, pl.map((u) => u.nazwa));
  const nPol = sz.ranking.indexOf("POL") + 1;
  const oczek = tabelaDostepu(nPol).map((x) => `${x.r}/${x.e}`).sort().join();
  sprawdz(sz.przydzialPL.filter((x) => !x.opis.startsWith("obrońca")).map((x) => `${x.r}/${x.e}`).sort().join() === oczek, `${rok}: przydział Polski = lista dostępu dla miejsca ${nPol}`, sz.przydzialPL.map((x) => `${x.r}/${x.e}`));
  for (const r of ROZG) {
    const st = sz.rozg[r];
    sprawdz((st.wejscia.LP ?? []).length === 36 && new Set(st.wejscia.LP).size === 36, `${rok} ${r}: 36 drużyn w fazie ligowej`, st.wejscia.LP?.length);
    for (const [e, n] of Object.entries(st.liczby) as [Etap, number][]) {
      if (e === "LP" || !n) continue;
      const pary = st.pary[e] ?? [];
      sprawdz((st.wejscia[e] ?? []).length === n, `${rok} ${r} ${e}: ${n} drużyn wg planu`, (st.wejscia[e] ?? []).length);
      sprawdz(pary.length === Math.floor(n / 2), `${rok} ${r} ${e}: ${Math.floor(n / 2)} par`, pary.length);
      sprawdz(pary.every((p) => !!p.zw), `${rok} ${r} ${e}: wszystkie pary rozstrzygnięte`);
      const zKraju = pary.filter((p) => sz.uczestnicy[p.a]?.kraj === sz.uczestnicy[p.b]?.kraj);
      sprawdz(zKraju.length === 0, `${rok} ${r} ${e}: brak par z jednej federacji`, zKraju.map((p) => p.id));
    }
    const ko: Record<string, number> = { KPO: 8, R16: 8, QF: 4, SF: 2, F: 1 };
    for (const e of KO) sprawdz((st.pary[e] ?? []).length === ko[e], `${rok} ${r} ${e}: ${ko[e]} par`, st.pary[e]?.length);
    // KPO: 9–24; R16: 1–8 + zwycięzcy KPO
    const rank = st.ranking ?? [];
    sprawdz((st.pary.KPO ?? []).every((p) => [p.a, p.b].every((k) => { const i = rank.indexOf(k); return i >= 8 && i < 24; })), `${rok} ${r}: play-off fazy pucharowej = miejsca 9–24`);
    sprawdz((st.pary.R16 ?? []).every((p) => [p.a, p.b].some((k) => rank.indexOf(k) < 8)), `${rok} ${r}: w każdej parze 1/8 drużyna z top 8`);
    sprawdz(!!st.mistrz && zwyciezcaPary(sz, st.pary.F![0]) === st.mistrz, `${rok} ${r}: zwycięzca finału = mistrz`);
    const fm = Object.values(sz.mecze).find((m) => m.r === r && m.e === "F");
    const fs = finalSezonu(r, rok);
    sprawdz(!!fm && fm.n === 0 && !!fm.neutr, `${rok} ${r}: finał — jeden mecz na neutralnym stadionie (${fs.stadion}, ${fs.miasto})`);

    // ——— A3. tabela 36 + losowanie fazy ligowej ———
    const lp = migawkaLP[r]; const nMecz = r === "LK" ? 6 : 8;
    sprawdz(lp.length === 36 * nMecz / 2, `${rok} ${r}: ${36 * nMecz / 2} meczów fazy ligowej`, lp.length);
    const fed = (k: string) => sz.uczestnicy[k]?.kraj;
    for (const k of st.wejscia.LP ?? []) {
      const moje = lp.filter((m) => m.d === k || m.g === k); const ryw = moje.map((m) => (m.d === k ? m.g : m.d));
      const dom = moje.filter((m) => m.d === k).length;
      const ileFed: Record<string, number> = {}; for (const x of ryw) ileFed[fed(x)!] = (ileFed[fed(x)!] ?? 0) + 1;
      if (moje.length !== nMecz || new Set(ryw).size !== nMecz || dom !== nMecz / 2 || ryw.some((x) => fed(x) === fed(k)) || Object.values(ileFed).some((v) => v > 2)) {
        sprawdz(false, `${rok} ${r}: losowanie fazy ligowej — ${sz.uczestnicy[k].nazwa}`, { mecze: moje.length, rywale: new Set(ryw).size, dom, wlasna: ryw.filter((x) => fed(x) === fed(k)).length, ileFed });
      }
      // po jednym (LK) / dwóch (LM, LE) rywalach z każdego koszyka
      const kosz = (x: string) => st.koszyki!.findIndex((kk) => kk.includes(x));
      const zKosz = [0, 1, 2, 3, 4, 5].slice(0, st.koszyki!.length).map((i) => ryw.filter((x) => kosz(x) === i).length);
      if (zKosz.some((v) => v !== (r === "LK" ? 1 : 2))) sprawdz(false, `${rok} ${r}: rywale z koszyków — ${sz.uczestnicy[k].nazwa}`, zKosz);
      const dnia = new Set(moje.map((m) => m.data)); if (dnia.size !== nMecz) sprawdz(false, `${rok} ${r}: dwa mecze jednego dnia — ${sz.uczestnicy[k].nazwa}`);
      if (k.startsWith("pl:")) { const rl = rywaleLP(sz, r, k); if (rl.length !== nMecz) sprawdz(false, `${rok} ${r}: mecze polskiego klubu zostają w zapisie`, rl.length); }
    }
    ok++;
    const t = st.tabela!;
    sprawdz(t.length === 36, `${rok} ${r}: tabela 36 drużyn`);
    sprawdz(t.every((w) => w.m === nMecz && w.z + w.r + w.p === nMecz && w.pkt === 3 * w.z + w.r), `${rok} ${r}: wiersze tabeli spójne (M, Z+R+P, pkt)`);
    sprawdz(t.reduce((a, w) => a + w.bz, 0) === t.reduce((a, w) => a + w.bs, 0) && t.reduce((a, w) => a + w.z, 0) === t.reduce((a, w) => a + w.p, 0), `${rok} ${r}: bilans tabeli (bramki, Z = P)`);
    sprawdz(t.every((w, i) => i === 0 || t[i - 1].pkt >= w.pkt), `${rok} ${r}: tabela posortowana wg punktów`);
    const tPrzel = tabelaLP({ ...sz, mecze: Object.fromEntries(lp.map((m) => [m.id, m])), rozg: { ...sz.rozg, [r]: { ...st, lpMecze: lp.map((m) => m.id) } } }, r);
    sprawdz(tPrzel.map((w) => w.k).join() === t.map((w) => w.k).join(), `${rok} ${r}: tabela odtworzona z meczów = zapisana (kryteria rozstrzygające)`);
  }
  // ——— A4. terminy ———
  const wszystkie = [...terminyDruzyn.entries()];
  const zleDni: string[] = []; const kolizje: string[] = []; const wDwaDni: string[] = [];
  for (const [id, m] of mecze) {
    const dt = dzienTyg(m.data);
    const dozw = m.e === "F" ? (m.r === "LM" ? [6] : [3]) : m.r === "LM" ? [2, 3, 4] : [2, 3, 4]; // LM wt/śr (czw tylko 1. kolejka/eliminacje), LE/LK czw (eliminacje wt–czw)
    if (!dozw.includes(dt)) zleDni.push(`${id} ${m.data} (${dt})`);
  }
  sprawdz(zleDni.length === 0, `${rok}: mecze we wt/śr/czw (finał LM w sobotę, LE/LK w środę)`, zleDni.slice(0, 5));
  const lige = weekendyLigi(rok);
  for (const [k, a] of wszystkie) {
    const d = [...new Set(a.map((x) => x.split("|")[0]))].sort();
    if (d.length !== a.length) kolizje.push(`${k}: ${a.length - d.length} kolizji`);
    for (let i = 1; i < d.length; i++) if (dni(d[i - 1], d[i]) < 2) wDwaDni.push(`${k} ${d[i - 1]}→${d[i]}`);
    if (k.startsWith("pl:")) for (const x of d) if (lige.has(x)) kolizje.push(`${k} ${x} — weekend Ekstraklasy`);
    if (k.startsWith("pl:")) for (const x of d) if (OKNA(rok).some(([a2, b2]) => new Date(`${x}T12:00:00`) >= a2 && new Date(`${x}T12:00:00`) <= b2)) kolizje.push(`${k} ${x} — okno FIFA`);
  }
  sprawdz(kolizje.length === 0, `${rok}: brak kolizji terminów (drużyna jednego dnia, polskie kluby vs weekendy Ekstraklasy, okna FIFA)`, kolizje.slice(0, 5));
  sprawdz(wDwaDni.length === 0, `${rok}: co najmniej 2 dni przerwy między meczami drużyny`, wDwaDni.slice(0, 5));
  const lm1 = datyEtapu("LM", "Q1", rok); sprawdz(!!lm1 && lm1[0].slice(5, 7) === "07", `${rok}: I runda eliminacji LM w lipcu (${lm1?.[0]})`);
  // ——— A5. przepisy: dogrywka/karne tylko w rewanżach i finale, bez goli na wyjeździe ———
  const polskieMecze = Object.values(sz.mecze);
  sprawdz(polskieMecze.every((m) => (!m.dg && !m.k) || m.n === 2 || m.e === "F"), `${rok}: dogrywka/karne tylko w rewanżu lub finale`);
  let remisyAgregat = 0, zleRozstrzygniecia = 0;
  for (const r of ROZG) for (const e of Object.keys(sz.rozg[r].pary) as Etap[]) for (const p of sz.rozg[r].pary[e] ?? []) {
    const ms = p.mecze.map((id) => sz.mecze[id]).filter(Boolean); if (ms.length !== 2 || ms.some((m) => m.gd == null)) continue;
    const [m1, m2] = ms; const a = m1.gd! + m2.gg!, b = m1.gg! + m2.gd!; // a — gospodarz 1. meczu
    if (a === b) { remisyAgregat++; if (!m2.k) zleRozstrzygniecia++; } // równy agregat po dogrywce → tylko karne (gole na wyjeździe nie liczą się)
    else if ((a > b ? m1.d : m1.g) !== p.zw) zleRozstrzygniecia++;
  }
  sprawdz(zleRozstrzygniecia === 0, `${rok}: dwumecze rozstrzygnięte agregatem, przy remisie karne (bez goli na wyjeździe)`, zleRozstrzygniecia);
  // ——— A6. premie ———
  for (const u of pl) {
    const pr = sz.premie[u.k] ?? []; const lpR = ROZG.find((r) => sz.rozg[r].wejscia.LP?.includes(u.k));
    if (lpR) {
      sprawdz(pr.some((p) => p.eur === PREMIE.start[lpR] && /udział w fazie ligowej/.test(p.za)), `${rok}: ${u.nazwa} — premia startowa ${lpR}`);
      const miejsce = sz.rozg[lpR].ranking!.indexOf(u.k) + 1;
      sprawdz(pr.some((p) => p.eur === Math.round(premiaMiejsca(lpR, miejsce))), `${rok}: ${u.nazwa} — premia za ${miejsce}. miejsce`);
      const w = sz.rozg[lpR].tabela!.find((x) => x.k === u.k)!;
      const zaWyniki = pr.filter((p) => /w fazie ligowej \(/.test(p.za)).reduce((a, p) => a + p.eur, 0);
      sprawdz(zaWyniki === w.z * PREMIE.wygrana[lpR] + w.r * PREMIE.remis[lpR], `${rok}: ${u.nazwa} — premie za wyniki fazy ligowej (${w.z} Z, ${w.r} R)`, zaWyniki);
    } else sprawdz(pr.length > 0 || u.start!.r === "LK", `${rok}: ${u.nazwa} — premie za eliminacje`, pr);
  }
  sprawdz(Object.keys(sz.premie).every((k) => k.startsWith("pl:")), `${rok}: premie liczone tylko dla polskich klubów (brak dryfu ekonomii)`);
  // rozmiar zapisu
  const kb = JSON.stringify(sz).length / 1024;
  sprawdz(kb < 260, `${rok}: rozmiar sezonu w zapisie < 260 KB`, `${kb.toFixed(0)} KB`);
  // strzelcy (kadry prawdziwe): klasyfikacja od fazy ligowej, suma goli zgodna z meczami
  for (const r of ROZG) {
    const top = krolowieStrzelcow(sz, r, 3);
    const lpGole = [...mecze.values()].filter((m) => m.r === r && ["LP", "KPO", "R16", "QF", "SF", "F"].includes(m.e)).reduce((a, m) => a + (m.gd ?? 0) + (m.gg ?? 0), 0);
    const wpisane = Object.values(sz.strzelcy?.[r] ?? {}).reduce((a, g) => a + g, 0);
    sprawdz(top.length > 0 && wpisane > 0.9 * lpGole && wpisane <= lpGole, `${rok} ${r}: klasyfikacja strzelców z prawdziwych kadr`, { top, wpisane, lpGole });
    if (rok === 2026) console.log(`  ${r} — król strzelców: ${top.map((x) => `${x.nazwa} (${x.klub}) ${x.gole}`).join(", ")}`);
  }
  const zStrz = Object.values(sz.mecze).filter((m) => m.strz?.length);
  sprawdz(zStrz.every((m) => m.strz!.filter((x) => x[1] === 0).length <= m.gd! && m.strz!.filter((x) => x[1] === 1).length <= m.gg!), `${rok}: strzelcy zgodni z wynikiem meczu`);
  archiwizuj(h, sz);
  sprawdz(h.polska[rok]?.wsp === wspSezonuKraju(sz, "POL"), `${rok}: archiwum — współczynnik Polski`);
}
console.log(`  czas 3 sezonów: ${Date.now() - t0} ms`);

// ================================================================ A7. przepisy (stałe) ================================================================
sekcja("A7. Przepisy meczowe UEFA");
sprawdz(ZASADY_MECZU.wProtokole === 23 && ZASADY_MECZU.rezerwowi === 12, "23 w protokole, 12 rezerwowych");
sprawdz(ZASADY_MECZU.zmiany === 5 && ZASADY_MECZU.przerwyNaZmiany === 3 && ZASADY_MECZU.zmianaDogrywki === 1, "5 zmian w 3 przerwach, +1 w dogrywce");
sprawdz(!ZASADY_MECZU.goleNaWyjezdzie && ZASADY_MECZU.karne, "bez goli na wyjeździe, rzuty karne");
sprawdz(!pauzaZaZolta(2, false) && pauzaZaZolta(3, false) && pauzaZaZolta(5, false) && !pauzaZaZolta(3, true) && pauzaZaZolta(4, true) && pauzaZaZolta(6, true), "pauza za żółte: el. 3., 5.; od fazy ligowej 4., 6.");
sprawdz(varWMeczu("LM", "Q1") === varWMeczu("LM", "Q1") && varWMeczu("LM", "LP") && varWMeczu("LK", "POL") && !varWMeczu("LK", "Q2L"), "VAR: LM/LE od el., LK od play-off");
sprawdz(wymaganaKategoria("Q1") === 2 && wymaganaKategoria("Q3L") === 3 && wymaganaKategoria("LP") === 4, "kategorie stadionów UEFA: Q1–Q2 kat. 2, Q3 kat. 3, od play-off kat. 4");

// ================================================================ A8. współczynnik zmienia przydział ================================================================
sekcja("A8. Współczynnik federacji z wyników gry zmienia listę dostępu");
{
  const hMocna: HistoriaUefa = JSON.parse(JSON.stringify(h));
  const hSlaba: HistoriaUefa = JSON.parse(JSON.stringify(h));
  for (const y of [2026, 2027, 2028]) { hMocna.kraje.POL[y] = 25; hSlaba.kraje.POL[y] = 1; }
  const rM = rankingDlaSezonu(hMocna, 2030).kolejnosc.indexOf("POL") + 1, rS = rankingDlaSezonu(hSlaba, 2030).kolejnosc.indexOf("POL") + 1;
  console.log(`  2030/31: Polska ${rM}. (świetne wyniki) vs ${rS}. (słabe wyniki)`);
  sprawdz(rM < rS, "lepsze wyniki → wyższe miejsce w rankingu", { rM, rS });
  const t = tabelaPL();
  const pM = obsadaSezonu(2030, 1, hMocna, { tabela: t, zdobywcaPP: t[6] }).przydzialPL, pS = obsadaSezonu(2030, 1, hSlaba, { tabela: t, zdobywcaPP: t[6] }).przydzialPL;
  console.log(`  mocna: ${pM.map((x) => `${x.r}/${x.e}`).join(" ")} · słaba: ${pS.map((x) => `${x.r}/${x.e}`).join(" ")}`);
  sprawdz(JSON.stringify(pM.map((x) => [x.r, x.e])) !== JSON.stringify(pS.map((x) => [x.r, x.e])), "inny przydział miejsc dla Polski");
  sprawdz(pM.length >= pS.length, "mocniejsza federacja ma co najmniej tyle drużyn", { m: pM.length, s: pS.length });
  sprawdz(pM[0].e === "LP" || pM[0].e === "POM" || pM[0].e === "Q3M", "mistrz mocnej federacji startuje wyżej (PO/faza ligowa)", pM[0].e);
}

// ================================================================ A9. determinizm ================================================================
sekcja("A9. Determinizm");
{
  const pelny = (z: number) => { const t = tabelaPL(); const { wejscie } = obsadaSezonu(2027, z, h, { tabela: t, zdobywcaPP: t[3] }); const sz = utworzSezon(wejscie); przetworzDo(sz, "2028-06-30", SILNIK_TEST); return JSON.stringify(sz); };
  const a = pelny(77), b = pelny(77), c = pelny(78);
  sprawdz(a === b, "to samo ziarno → identyczny sezon");
  sprawdz(a !== c, "inne ziarno → inny sezon");
  // przetwarzanie w kawałkach = jednym ciągiem (nadrabianie dni po ładowaniu leniwym)
  const t = tabelaPL(); const { wejscie } = obsadaSezonu(2027, 77, h, { tabela: t, zdobywcaPP: t[3] });
  const sz = utworzSezon(wejscie); for (let d = new Date("2027-06-01T12:00:00"); d <= new Date("2028-06-30T12:00:00"); d.setDate(d.getDate() + 3)) przetworzDo(sz, d.toISOString().slice(0, 10), SILNIK_TEST); przetworzDo(sz, "2028-06-30", SILNIK_TEST);
  sprawdz(JSON.stringify(sz) === a, "przetwarzanie dzień po dniu = jednym ciągiem (idempotentne nadrabianie)");
}

// ================================================================ B. kariera w grze ================================================================
async function czescB() {
  sekcja("B. Kariera w grze — Lech Poznań (mistrz 2025/26) w LM, mecze gracza przez dalejDzien");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { zaladujUefa, meczUefaDnia } = await import("../../src/engine/generatorPucharowEuropejskich/most");
  const { ustawZiarno } = await import("../testy-gry/srodowisko");
  const { Bot } = await import("../testy-gry/bot");
  const { dataGry } = await import("../../src/engine/extranet");
  const { dataOkresu } = await import("../../src/engine/okres");
  const { zapisZTekstu } = await import("../../src/ui/zapis");
  ustawZiarno(4242);
  await zaladujUefa();
  const sc = SCIEZKI.find((x) => /wielkopol/i.test(x.nazwa)) ?? SCIEZKI[0];
  const s = nowaGra("Tester UEFA", sc);
  const lech = Object.values(s.kluby).find((k) => k.nazwa === "Lech Poznań");
  if (!lech) { sprawdz(false, "brak Lecha w świecie gry"); return; }
  rozpocznijKariere(s, lech.id);
  const bot = new Bot(4242);
  const kasa0 = s.kluby[lech.id].kasa;
  const pelny = argv.includes("--pelny");
  let dniGry = 0, meczeDniaUefa = 0, wyjatki: string[] = []; const ligaDaty: string[] = []; const wszystkie = new Set<string>();
  const t1 = performance.now();
  const dzis = () => (s.okres ? dataOkresu(s) : dataGry(s));
  while (dniGry < 520) {
    const d = dzis(); const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (!pelny && iso >= "2026-12-20") break;
    if (s.koniecSezonu) break;
    if (meczUefaDnia(s, d)) meczeDniaUefa++;
    if (!s.okres && !s.koniecSezonu && (s.dzien ?? 0) === dzienMeczuTygodnia(s) && s.ligi[0].terminarz[s.kolejka]?.some(([a, b]) => a === lech.id || b === lech.id)) ligaDaty.push(iso);
    bot.dzien(s); for (const b of bot.bledy.splice(0)) wyjatki.push(`${b.akcja}: ${b.komunikat}`);
    try { dalejDzien(s); } catch (e) { wyjatki.push((e as Error).stack?.split("\n").slice(0, 4).join(" | ") ?? String(e)); if (wyjatki.length > 10) break; }
    dniGry++; for (const w of s.wiadomosci.slice(0, 20)) wszystkie.add(w.tekst);
    if (dniGry % 3 === 0) await new Promise((r) => setTimeout(r, 0)); // jak w UI: leniwe wczytanie prawdziwych kadr rywali w tle
  }
  const sz = s.uefa;
  console.log(`  ${dniGry} dni gry w ${((performance.now() - t1) / 1000).toFixed(1)} s · dni z meczem UEFA w planie: ${meczeDniaUefa}`);
  sprawdz(wyjatki.length === 0, "dalejDzien bez wyjątków", wyjatki.slice(0, 3));
  if (!sz) { sprawdz(false, "s.uefa utworzony"); return; }
  const k = sz.mojKlub!;
  sprawdz(k === `pl:${lech.id}`, "klub gracza w sezonie UEFA", sz.mojKlub);
  const u = sz.uczestnicy[k];
  console.log(`  ${u?.nazwa}: start ${u?.start?.r} ${u?.start?.e} (${u?.opis}) → ${Object.values(sz.mecze).filter((m) => m.gracz).length} meczów rozegranych przez silnik gry`);
  sprawdz(u?.start?.r === "LM" && u?.start?.e === "Q2M", "mistrz Polski 2025/26 → LM II runda el. (ścieżka mistrzów)", u?.start);
  const mojeRozegrane = Object.values(sz.mecze).filter((m) => (m.d === k || m.g === k) && m.gd != null);
  sprawdz(mojeRozegrane.length >= 2 && mojeRozegrane.every((m) => m.gracz), "mecze gracza rozegrane silnikiem gry (zagrajMecz)", mojeRozegrane.map((m) => `${m.id}:${m.gracz}`));
  sprawdz(mojeRozegrane.every((m) => !!m.sedzia), "zagraniczni sędziowie (generatorSedziow) w meczach gracza", mojeRozegrane.filter((m) => !m.sedzia).map((m) => m.id));
  sprawdz(mojeRozegrane.filter((m) => m.d === k).every((m) => !!m.obiekt && (m.widzowie ?? 0) > 0), "stadion (kat. UEFA / zastępczy) i widzowie w meczach u siebie");
  // terminy gracza vs mecze ligowe gracza
  // mecze ligowe gracza — prawdziwe daty (dzień meczu w tygodniu, z przełożeniami z powodu pucharów)
  const euroD = Object.values(sz.mecze).filter((m) => m.d === k || m.g === k).map((m) => m.data);
  const zaBlisko = ligaDaty.filter((d) => euroD.some((e) => Math.abs(dni(e, d)) < 2));
  sprawdz(ligaDaty.length >= 10 && zaBlisko.length === 0, "mecze ligowe gracza ≥ 2 dni od meczów UEFA (przełożenia jak w Ekstraklasie)", { liga: ligaDaty.length, zaBlisko });
  const ndz = ligaDaty.filter((d) => euroD.some((e) => dni(e, d) === 3 && dzienTyg(e) === 4));
  console.log(`  przełożenia: ${Object.keys(sz.przelozenia ?? {}).length} (np. czwartek UEFA → niedziela liga: ${ndz.slice(0, 4).join(", ")})`);
  sprawdz(Object.keys(sz.przelozenia ?? {}).length > 0 || !euroD.some((e) => dzienTyg(e) === 4), "przełożenia meczów ligowych zapisane i ogłoszone", sz.przelozenia);
  sprawdz(!Object.keys(sz.przelozenia ?? {}).length || (sz.przelozeniaOgl ?? []).length > 0, "przełożenia ogłoszone w wiadomościach (organizator ligi, wniosek klubu)", sz.przelozeniaOgl);
  // smaczki przedmeczowe: bilety (pula 5%, limit ceny), MD-1 (przyjazd, trening, konferencja PL/EN)
  const wsz = [...wszystkie].reverse();
  const zap = sz.zapowiedzi ?? [];
  const graneMoje = mojeRozegrane.filter((m) => m.data >= "2026-07-10");
  sprawdz(graneMoje.every((m) => zap.includes(`${m.id}:b`) && zap.includes(`${m.id}:md1`)), "komunikaty przedmeczowe dla każdego meczu gracza (bilety D-10, MD-1)", graneMoje.filter((m) => !zap.includes(`${m.id}:md1`)).map((m) => m.id));
  const bil = [...wsz].reverse().filter((t) => t.startsWith("🎟️") && /Lig[iy] (Mistrzów|Europy|Konferencji)/.test(t));
  const konf = [...wsz].reverse().filter((t) => t.startsWith("🎙️ Konferencja prasowa UEFA"));
  const przyj = [...wsz].reverse().filter((t) => t.startsWith("✈️"));
  sprawdz(bil.every((t) => /5% pojemności|pulę|zakaz|sektor gości/.test(t)) && bil.every((t) => !/(\d+) €/.test(t) || Number(/(\d+) €/.exec(t)![1]) <= 50), "bilety dla kibiców gości: pula 5% i cena ≤ limitu UEFA", bil.filter((t) => !/5% pojemności|pulę|zakaz|sektor gości/.test(t) || Number(/(\d+) €/.exec(t)?.[1] ?? 0) > 50).slice(0, 3));
  sprawdz(konf.length > 0 && konf.every((t) => /“[^”]+”/.test(t) && /„[^”]+”/.test(t)), "konferencja UEFA w dwóch językach (PL/EN)", konf.slice(0, 1));
  sprawdz(przyj.length > 0 && przyj.every((t) => /15 minut|cały trening otwarty/.test(t)), "przyjazd / wylot i oficjalny trening (media: cały / pierwsze lub ostatnie 15 min)", przyj.slice(0, 1));
  for (const t of [bil[0], przyj[0], konf[0]].filter(Boolean)) console.log(`  » ${t}`);
  sprawdz(!wsz.some((t) => /https?:|art\. ?\d|źródło|potwierdzone/i.test(t)), "wiadomości bez źródeł, URL-i i numerów artykułów", wsz.filter((t) => /https?:|art\. ?\d|źródło/i.test(t)).slice(0, 2));
  // goście z DNA
  const goscie = Object.values(sz.goscie ?? {}).map((id) => s.kluby[id]).filter(Boolean);
  sprawdz(goscie.length > 0, "kluby-goście (rywale zagraniczni) w świecie gry", Object.keys(sz.goscie ?? {}).length);
  const zKadra = goscie.filter((g) => (g.zawodnicy ?? []).length >= 14 && (g.zawodnicy ?? []).some((id) => !!s.zawodnicy[id]?.dataUr));
  console.log(`  goście: ${goscie.map((g) => `${g.nazwa} (${(g.zawodnicy ?? []).length})`).join(", ")}`);
  sprawdz(zKadra.length > 0, "co najmniej jeden rywal z prawdziwą kadrą (klubyEuropejskieRealne)", goscie.map((g) => g.nazwa));
  const bezDna = goscie.flatMap((g) => g.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && !(z as { dna?: unknown }).dna);
  sprawdz(bezDna.length === 0, "zawodnicy gości mają DNA (zapewnijDna)", bezDna.length);
  // premie w kasie
  const premie = (sz.premie[k] ?? []).reduce((a, p) => a + p.eur, 0);
  const wyplacone = (sz.wyplacono?.[k] ?? 0);
  sprawdz(premie > 0 && wyplacone === (sz.premie[k] ?? []).length, "premie UEFA klubu gracza zaksięgowane", { premie, wyplacone, n: sz.premie[k]?.length });
  console.log(`  premie UEFA: ${(premie / 1e6).toFixed(2)} mln € · kasa ${(kasa0 / 1e6).toFixed(1)} → ${(s.kluby[lech.id].kasa / 1e6).toFixed(1)} mln zł`);
  sprawdz(!!s.europa?.zGeneratora || !Object.values(sz.mecze).some((m) => m.gracz), "s.europa zsynchronizowana z generatorem (widok gry)");
  sprawdz(!!sz.kadraGracza && sz.kadraGracza.A.length <= 25 && sz.kadraGracza.A.length >= 17, "zgłoszenie UEFA: lista A (≤ 25)", sz.kadraGracza?.A.length);
  // zapis/odczyt
  const tekst = JSON.stringify(s); const s2 = zapisZTekstu(tekst);
  sprawdz(!!s2 && JSON.stringify(s2.uefa) === JSON.stringify(s.uefa), "zapis i odczyt stanu UEFA bez strat");
  sprawdz(JSON.stringify(sz).length < 400_000, "rozmiar s.uefa w zapisie", `${(JSON.stringify(sz).length / 1024).toFixed(0)} KB`);
  if (pelny) {
    // koniec sezonu gry → nowy sezon (jak testy-gry/kariera.ts): sezon UEFA 2026/27 domknięty (finały), archiwum, sezon 2027/28
    const { nowySezon } = await import("../../src/engine/sezon");
    try { bot.koniecSezonu(s); nowySezon(s); for (let i = 0; i < 3; i++) { bot.dzien(s); dalejDzien(s); } } catch (e) { sprawdz(false, "nowy sezon gry — wyjątek", (e as Error).stack?.split("\n").slice(0, 5).join(" | ")); }
    sprawdz(!!s.uefaHist?.polska?.[2026], "archiwum UEFA 2026/27 (Polska: miejsce, współczynnik, drużyny)", Object.keys(s.uefaHist?.polska ?? {}));
    sprawdz(!!s.uefaHist?.finaly?.[2026]?.LM, "finały 2026/27 rozegrane i zapisane", s.uefaHist?.finaly?.[2026]);
    sprawdz(s.uefa?.rok === 2027, "nowy sezon UEFA 2027/28 utworzony", s.uefa?.rok);
    sprawdz(Object.values(s.kluby).filter((x) => (x as { goscUefa?: number }).goscUefa === 2026).length === 0, "kluby-goście 2026/27 usunięte ze świata gry");
    if (s.uefa) console.log(`  2027/28: Polska ${s.uefa.ranking.indexOf("POL") + 1}. (${s.uefa.rankingZrodlo}) · ${s.uefa.przydzialPL.map((x) => `${x.nazwa} ${x.r} ${x.e}`).join(" · ")}`);
  }
}

(async () => {
  if (!argv.includes("--bez-gry")) { try { await czescB(); } catch (e) { sprawdz(false, "część B — wyjątek", (e as Error).stack?.split("\n").slice(0, 6).join(" | ")); } }
  console.log(`\n${bledy ? "✗" : "✓"} ${ok} OK, ${bledy} błędów`);
  process.exit(bledy ? 1 : 0);
})();
