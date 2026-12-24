// Tester łatki 1.6.5 — puchary krajowe i miejsca europejskie (kilka sezonów kariery w grze):
//   npx tsx scripts/puchary/tester_miejsc.ts              — część A (lista dostępu UEFA, przypadki brzegowe) + część B (3 sezony kariery)
//   npx tsx scripts/puchary/tester_miejsc.ts --sezony 3   — więcej sezonów kariery
//   npx tsx scripts/puchary/tester_miejsc.ts --bez-gry    — tylko część A
//   npx tsx scripts/puchary/tester_miejsc.ts --ziarno 7   — inna kariera (domyślnie 165, klub: Jagiellonia; --klub "Nazwa" albo --poziom 4 — inny klub)
// Sprawdza:
//  A. lista dostępu UEFA 2024–27 dla Polski (15. → 2026/27, 12. → 2027/28, 16.+ → 4 miejsca): rozgrywki i rundy każdego miejsca,
//     przesunięcia (zdobywca PP w czołówce / na miejscu LE-LK / z niższej ligi / bez licencji), brak dubli;
//  B. w grze, w każdym sezonie: polskie drużyny w pucharach UEFA (s.uefa.przydzialPL) = lista dostępu dla miejsca Polski,
//     te same drużyny wchodzą do STS PP dopiero w 1/16; STS PP: runda wstępna 22 (18 z 2. ligi + 15.–18. z 1. ligi, stały schemat),
//     I runda 54 (16 zdobywców PP ZPN + Ekstraklasa + 1.–14. 1. ligi − drużyny UEFA + 11 zwycięzców wstępnej), 1/16 = 32,
//     mecze rund 11/27/16/8/4/2/1, finał 2 maja na PGE Narodowym, dogrywka; każdy z 16 ZPN wysyła dokładnie 1 drużynę ze swojego
//     województwa (III liga i niżej); Superpuchar: mistrz vs zdobywca PP (przy dublecie — finalista); żaden klub dwa razy.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki)
import { przydzielFederacji, miejscaLigowe, miejscePucharu, type KandydatFederacji } from "../../src/engine/generatorPucharowEuropejskich/dostep";
import { rokJesieni } from "../../src/engine/kalendarz";
import { ZPN, type KodZpn } from "../../src/engine/zpn";
import { KODY_ZPN } from "../../src/engine/generatorPucharow/model";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const log = console.log; console.warn = () => {}; console.log = () => {};
let bledy = 0, oki = 0;
const sprawdz = (w: boolean, opis: string, szczegoly?: unknown) => {
  if (w) { oki++; return; }
  bledy++; log(`  ✗ ${opis}${szczegoly !== undefined ? ` — ${typeof szczegoly === "string" ? szczegoly : JSON.stringify(szczegoly).slice(0, 500)}` : ""}`);
};
const sekcja = (t: string) => log(`\n■ ${t}`);
const dubel = (a: string[]) => a.filter((x, i) => a.indexOf(x) !== i);

// ================================================================ A. lista dostępu ================================================================
function czescA() {
  sekcja("A. Lista dostępu UEFA 2024–27 — miejsca Polski");
  const T = (n: number): KandydatFederacji[] => Array.from({ length: n }, (_, i) => ({ k: `pl:${i + 1}`, nazwa: `K${i + 1}` }));
  const opis = (w: { nazwa: string; r: string; e: string }[]) => w.map((x) => `${x.nazwa}:${x.r}-${x.e}`).join(" ");
  // 2026/27 (15. miejsce, ranking 2025) — stan faktyczny: Lech (mistrz) LM Q2 CH, Górnik (wicemistrz + PP) LM Q2 LP, Jagiellonia (3.) LE Q3 MP,
  // Raków (4.) i GKS Katowice (5.) LK Q2 LP
  {
    const t = T(18); const w = przydzielFederacji(15, t, t[1]);
    sprawdz(opis(w) === "K1:LM-Q2M K2:LM-Q2L K3:LE-Q3L K4:LK-Q2L K5:LK-Q2L", "2026/27 (15.): mistrz LM II r. (mistrzowie), wicemistrz+PP LM II r. (ligowa), 3. LE III r., 4.–5. LK II r.", opis(w));
  }
  {
    const t = T(18); const w = przydzielFederacji(15, t, t[7]);
    sprawdz(opis(w) === "K1:LM-Q2M K2:LM-Q2L K8:LE-Q3L K3:LK-Q2L K4:LK-Q2L", "15.: zdobywca PP z 8. miejsca → LE III r., 3.–4. LK", opis(w));
  }
  {
    const t = T(18); const w = przydzielFederacji(15, t, t[2]);
    sprawdz(opis(w) === "K1:LM-Q2M K2:LM-Q2L K3:LE-Q3L K4:LK-Q2L K5:LK-Q2L", "15.: zdobywca PP na 3. miejscu → jego miejsce LK przechodzi na 5.", opis(w));
  }
  {
    const t = T(18); const pp: KandydatFederacji = { k: "pl:x", nazwa: "Z1L" }; const w = przydzielFederacji(15, t, pp);
    sprawdz(opis(w) === "K1:LM-Q2M K2:LM-Q2L Z1L:LE-Q3L K3:LK-Q2L K4:LK-Q2L", "15.: zdobywca PP z 1. ligi (z licencją) gra w LE", opis(w));
  }
  {
    const t = T(18); const pp: KandydatFederacji = { k: "pl:x", nazwa: "Z2L", licencja: false }; const w = przydzielFederacji(15, t, pp);
    sprawdz(opis(w) === "K1:LM-Q2M K2:LM-Q2L K3:LE-Q3L K4:LK-Q2L K5:LK-Q2L", "15.: zdobywca PP bez licencji UEFA → miejsce LE dla 3. drużyny ligi", opis(w));
  }
  {
    const t = T(18); t[0].licencja = false; const w = przydzielFederacji(15, t, t[5]);
    sprawdz(opis(w) === "K2:LM-Q2M K3:LM-Q2L K6:LE-Q3L K4:LK-Q2L K5:LK-Q2L", "15.: mistrz bez licencji → miejsca przechodzą w dół tabeli", opis(w));
  }
  // 2027/28 (12. miejsce, ranking 2026): mistrz LM play-off (mistrzowie), wicemistrz LM II r. (ligowa), PP LE play-off, 3. LE II r., 4. LK II r.
  {
    const t = T(18); const w = przydzielFederacji(12, t, t[9]);
    sprawdz(opis(w) === "K1:LM-POM K2:LM-Q2L K10:LE-POM K3:LE-Q2M K4:LK-Q2L", "2027/28 (12.): LM PO / LM Q2 / LE PO (PP) / LE Q2 / LK Q2", opis(w));
  }
  {
    const t = T(18); const w = przydzielFederacji(12, t, t[0]);
    sprawdz(opis(w) === "K1:LM-POM K2:LM-Q2L K3:LE-POM K4:LE-Q2M K5:LK-Q2L", "12.: dublet mistrza → miejsce PP (LE PO) dla 3., LE Q2 dla 4., LK dla 5.", opis(w));
  }
  // liczba miejsc wg pozycji (domyślna lista dostępu 2024–27)
  const ile = (n: number) => miejscaLigowe(n).length + 1;
  sprawdz(ile(15) === 5 && ile(12) === 5 && ile(10) === 5 && ile(16) === 4 && ile(29) === 4 && ile(30) === 4 && ile(51) === 3, "liczba miejsc federacji: 10.–15. → 5, 16.–50. → 4, 51.+ → 3", [10, 12, 15, 16, 29, 30, 51].map((n) => `${n}:${ile(n)}`));
  {
    const t = T(18); const w = przydzielFederacji(17, t, t[9]);
    sprawdz(opis(w) === "K1:LM-Q2M K10:LE-Q2M K2:LK-Q2L K3:LK-Q2L", "17.: mistrz LM Q2, wicemistrz LK Q2, PP LE Q2, 3. LK Q2", opis(w));
  }
  sprawdz(miejscePucharu(15).r === "LE" && miejscePucharu(15).e === "Q3L" && miejscePucharu(12).e === "POM" && miejscePucharu(7).e === "LP", "miejsce zdobywcy pucharu: 13.–15. LE III r., 8.–12. LE play-off, 1.–7. faza ligowa LE");
  for (let n = 1; n <= 55; n++) { const t = T(18); const w = przydzielFederacji(n, t, t[n % 7]); if (dubel(w.map((x) => x.k)).length) { sprawdz(false, `pozycja ${n}: klub dwa razy`, opis(w)); break; } }
  oki++;
}

// ================================================================ B. kariera ================================================================
async function czescB() {
  const ileSezonow = Number(argv[argv.indexOf("--sezony") + 1]) || 3;
  sekcja(`B. Kariera w grze — ${ileSezonow} sezony (lista dostępu ↔ STS PP ↔ PP ZPN ↔ Superpuchar)`);
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, nowySezon } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { zaladujUefa } = await import("../../src/engine/generatorPucharowEuropejskich/most");
  const { miejscaLigowe: ml, miejscePucharu: mp } = await import("../../src/engine/generatorPucharowEuropejskich/dostep");
  const { federacjeEPS } = await import("../../src/engine/generatorPucharowEuropejskich/wspolczynniki");
  const { skladBiezacy } = await import("../../src/engine/generatorPucharow/silnik");
  const { sezonPucharow, zdobywcaPP, finalistaPP, zdobywcyZpnDoSts } = await import("../../src/engine/generatorPucharow/kraj");
  const { tabelePoprzednie } = await import("../../src/engine/generatorPucharow/centralny");
  const { Bot } = await import("../testy-gry/bot");
  const ziarno = Number(argv[argv.indexOf("--ziarno") + 1]) || 165; ustawZiarno(ziarno);
  await zaladujUefa();
  const sc = SCIEZKI.find((x) => /podlas/i.test(x.nazwa)) ?? SCIEZKI[0];
  let s: StanGry = nowaGra("Tester 1.6.5", sc);
  const nazwaKlubu = argv.includes("--klub") ? argv[argv.indexOf("--klub") + 1] : "Jagiellonia Białystok";
  const poz = argv.includes("--poziom") ? Number(argv[argv.indexOf("--poziom") + 1]) : 0;
  const klub = (poz ? s.ligi[poz - 1]?.kluby.map((id) => s.kluby[id]).find((k) => k && !k.rezerwaDla) : undefined) ?? Object.values(s.kluby).find((k) => k.nazwa === nazwaKlubu) ?? Object.values(s.kluby).find((k) => k.poziom === 1)!;
  rozpocznijKariere(s, klub.id);
  const bot = new Bot(ziarno);
  const wyjatki: string[] = [];
  const dzien = async () => { bot.dzien(s); bot.bledy.splice(0).forEach((b) => wyjatki.push(`${b.akcja}: ${b.komunikat}`)); try { dalejDzien(s); } catch (e) { wyjatki.push((e as Error).stack?.split("\n").slice(0, 4).join(" | ") ?? String(e)); } await new Promise((r) => setImmediate(r)); };

  const sprawdzSezon = async () => {
    const rok = rokJesieni(s.sezon); const tag = `${rok}/${String((rok + 1) % 100).padStart(2, "0")}`;
    // nowy sezon UEFA powstaje pierwszego dnia gry
    for (let i = 0; i < 40 && s.uefa?.rok !== rok; i++) await dzien();
    const sz = s.uefa;
    sprawdz(sz?.rok === rok, `${tag}: sezon UEFA utworzony`, sz?.rok);
    if (!sz) return;
    const n = sz.ranking.indexOf("POL") + 1;
    const t = tabelePoprzednie(s, s.sezon);
    const ppZw = zdobywcaPP(s, s.sezon - 1);
    const pl = sz.przydzialPL;
    log(`  ${tag}: Polska ${n}. · ${pl.map((p) => `${p.nazwa} ${p.r}-${p.e}`).join(" · ")} · PP ${rok - 1}/${String(rok % 100).padStart(2, "0")}: ${ppZw?.nazwa}`);
    // liczba i rundy = lista dostępu (bez obrońców tytułów z Polski)
    // UEFA 2024–27: dwie federacje z najlepszym współczynnikiem poprzedniego sezonu dostają dodatkowe miejsce w fazie ligowej LM
    // (European Performance Spot) — wtedy lista dostępu Polski ma o jedno miejsce więcej
    const eps = federacjeEPS(s.uefaHist, rok).includes("POL");
    const oczek = [...ml(n, eps), mp(n)].map((m) => `${m.r}-${m.e}`).sort();
    const obroncy = Object.values(sz.obroncy).some((k) => !!k && k.startsWith("pl:")) || sz.przesuniecia.some((x) => /Polsk|POL/.test(x));
    if (!obroncy) sprawdz(JSON.stringify(pl.map((p) => `${p.r}-${p.e}`).sort()) === JSON.stringify(oczek), `${tag}: rundy polskich drużyn = lista dostępu dla ${n}. miejsca`, { jest: pl.map((p) => `${p.r}-${p.e}`), oczek });
    sprawdz(!dubel(pl.map((p) => p.nazwa)).length, `${tag}: żaden polski klub dwa razy w pucharach UEFA`, pl.map((p) => p.nazwa));
    // mistrz = 1. drużyna poprzedniej Ekstraklasy (z licencją), zdobywca PP — na miejscu pucharowym (jeśli nie gra wyżej)
    const lic = (nazwa: string) => { const k = Object.values(s.kluby).find((x) => x.nazwa === nazwa); return !!k && k.poziom <= 2; };
    const mistrz = t.e.find((d) => lic(d.nazwa));
    sprawdz(!!mistrz && pl.some((p) => p.nazwa === mistrz.nazwa && p.r === "LM"), `${tag}: mistrz Polski (${mistrz?.nazwa}) w eliminacjach LM`, pl);
    const cup = mp(n);
    if (ppZw && lic(ppZw.nazwa)) {
      const wLM = pl.find((p) => p.nazwa === ppZw.nazwa && p.r === "LM");
      sprawdz(!!wLM || pl.some((p) => p.nazwa === ppZw.nazwa && p.r === cup.r && p.e === cup.e), `${tag}: zdobywca PP (${ppZw.nazwa}) na miejscu pucharowym ${cup.r}-${cup.e} (chyba że gra w LM)`, pl);
      if (wLM) { const kto = pl.find((p) => p.r === cup.r && p.e === cup.e && p.poz !== "P"); sprawdz(!!kto, `${tag}: miejsce PP przy dublecie/LM przechodzi na drużynę ligi`, pl); }
    }
    // STS PP: drużyny UEFA = przydzialPL, wchodzą w 1/16
    const sk = skladBiezacy(s);
    sprawdz(!!sk, `${tag}: skład STS PP wg regulaminu`);
    if (!sk) return;
    const uefaSts = sk.uefa.map((d) => d.nazwa).sort(), uefaPl = pl.map((p) => p.nazwa).sort();
    sprawdz(JSON.stringify(uefaSts) === JSON.stringify(uefaPl), `${tag}: STS PP — drużyny z pucharów UEFA (1/16) = polskie drużyny w UEFA`, { sts: uefaSts, uefa: uefaPl });
    const u = sk.uefa.length; const nU = new Set(sk.uefa.map((d) => d.nazwa));
    sprawdz(sk.wstepna.length === u + 6, `${tag}: runda wstępna — ${u + 6} par (${u} drużyn UEFA)`, sk.wstepna.length);
    if (t.l1.length >= 18 && t.l2.length >= 18) {
      const l1 = t.l1.filter((d) => !nU.has(d.nazwa)), l2 = t.l2.filter((d) => !nU.has(d.nazwa)); const x = 2 * (u + 6) - l2.length;
      const schem = [...Array.from({ length: x }, (_, i) => [l1[l1.length - x + i].nazwa, l2[l2.length - 1 - i].nazwa]), ...Array.from({ length: (l2.length - x) / 2 }, (_, i) => [l2[i].nazwa, l2[l2.length - x - 1 - i].nazwa])];
      sprawdz(JSON.stringify(sk.wstepna.map(([a, b]) => [a.nazwa, b.nazwa])) === JSON.stringify(schem), `${tag}: schemat rundy wstępnej (${x} najniższych 1. ligi u siebie z najniższymi 2. ligi; 2. liga 1.–${(l2.length - x) / 2}. z ${l2.length - x}.–${(l2.length - x) / 2 + 1}.)`);
      if (u === 5) sprawdz(x === 4 && sk.wstepna[0][0].nazwa === t.l1[14].nazwa && sk.wstepna[4][0].nazwa === t.l2[0].nazwa && sk.wstepna[4][1].nazwa === t.l2[13].nazwa, `${tag}: 5 drużyn UEFA → schemat pkt 4.2 regulaminu 2026/27 (15.**–18.*, …, 1.*–14.*)`);
    }
    const r1 = sk.pierwsza.length + sk.zpn.length + sk.wstepna.length;
    sprawdz(r1 === 2 * (32 - u), `${tag}: I runda — Ekstraklasa i 1. liga bez drużyn UEFA (${sk.pierwsza.length}) + 16 ZPN + ${sk.wstepna.length} z wstępnej = ${r1} → 1/16: ${r1 / 2} + ${u} UEFA = 32`, { pierwsza: sk.pierwsza.length, uefa: u });
    sprawdz(sk.zpn.length === 16 && new Set(sk.zpn.map((d) => d.kod)).size === 16, `${tag}: 16 zdobywców PP ZPN, po jednym z każdego ZPN`, sk.zpn.map((d) => d.kod));
    for (const d of sk.zpn) {
      const woj = ZPN[d.kod as KodZpn]?.woj;
      if (d.woj !== woj) sprawdz(false, `${tag}: zdobywca PP ZPN ${d.kod} (${d.nazwa}) spoza województwa`, { woj: d.woj, oczek: woj });
      if (t.e.concat(t.l1, t.l2).some((x) => x.nazwa === d.nazwa)) sprawdz(false, `${tag}: zdobywca PP ZPN ${d.nazwa} grał w poprzednim sezonie w lidze centralnej`);
    }
    const wszyscy = [...sk.wstepna.flat(), ...sk.pierwsza, ...sk.zpn, ...sk.uefa].map((d) => d.nazwa);
    sprawdz(wszyscy.length === 70 && !dubel(wszyscy).length, `${tag}: STS PP — 70 różnych drużyn`, { n: wszyscy.length, duble: dubel(wszyscy) });
    const zpnDalej = zdobywcyZpnDoSts(s, s.sezon);
    sprawdz(KODY_ZPN.every((k) => zpnDalej.filter((d) => d.kod === k).length === 1), `${tag}: każdy ZPN wysyła dokładnie 1 drużynę do STS PP`);
  };

  const sprawdzKoniec = () => {
    const rok = rokJesieni(s.sezon); const tag = `${rok}/${String((rok + 1) % 100).padStart(2, "0")}`;
    const sp = sezonPucharow(s, s.sezon);
    const rundy = sp.sts.rundy.filter((r) => r.etap === "centralny");
    const ile = rundy.map((r) => r.mecze.length + (r.wolnyLos?.length ?? 0) / 2);
    const u = ile[0] - 6;
    sprawdz(rundy.length === 7 && JSON.stringify(ile.slice(1)) === JSON.stringify([32 - u, 16, 8, 4, 2, 1]), `${tag}: STS PP — 7 rund, mecze ${ile.join("/")} (wstępna u+6, I runda 32−u, 1/16 16 …)`, ile);
    const fr = rundy[rundy.length - 1]; const fin = fr?.mecze[0];
    sprawdz(fr?.nazwa === "Finał" && fr.data === `${rok + 1}-05-02` && (fin?.zKariery || /Narodow/.test(fin?.obiekt ?? "")), `${tag}: finał STS PP 2 maja na PGE Narodowym`, { data: fr?.data, obiekt: fin?.obiekt });
    sprawdz(rundy.every((r) => r.dogrywka), `${tag}: STS PP — dogrywka i karne w każdej rundzie`);
    sprawdz(sp.wojewodzkie.length === 16 && sp.wojewodzkie.every((w) => !!w.zwyciezca), `${tag}: 16 PP ZPN ze zdobywcami`, { brak: sp.wojewodzkie.filter((w) => !w.zwyciezca).map((w) => `${w.kod}: ${w.rundy.slice(-2).map((r) => `${r.nazwa} ${r.data} ${r.mecze.length}`).join(" | ")}`), puchar: { faza: s.puchar?.faza, fazaGry: s.puchar?.fazaGry, zr: s.puchar?.zdobywcaRegion, pole: s.puchar?.pole?.length, rundaAI: (s.puchar as { rundaAI?: number })?.rundaAI } });
    for (const w of sp.wojewodzkie) { const z = w.zwyciezca; if (z && (z.poziom ?? 9) < 4) sprawdz(false, `${tag}: zdobywca PP ${w.kod} (${z.nazwa}) z ligi centralnej (poziom ${z.poziom})`); }
  };

  const sprawdzSuperpuchar = (tabE: string[]) => {
    const rok = rokJesieni(s.sezon - 1); const tag = `Superpuchar ${rok + 1}`;
    const mistrz = s.kluby[tabE[0]]?.nazwa;
    const pp = zdobywcaPP(s, s.sezon - 1)?.nazwa, fin = finalistaPP(s, s.sezon - 1)?.nazwa;
    const sp = s.superpuchar && rokJesieni(s.superpuchar.sezon) === rok ? [s.superpuchar.zwyciezca, s.superpuchar.przegrany] : s.superpucharMecz ? [s.kluby[s.superpucharMecz.dom]?.nazwa, s.kluby[s.superpucharMecz.gosc]?.nazwa] : [];
    const rywal = pp === mistrz ? fin : pp;
    log(`  ${tag}: mistrz ${mistrz}, PP ${pp} (finalista ${fin}) → ${sp.join(" – ")}`);
    sprawdz(sp.length === 2 && sp.includes(mistrz) && sp.includes(rywal) && sp[0] !== sp[1], `${tag}: mistrz vs zdobywca PP (przy dublecie — finalista PP)`, { sp, mistrz, rywal });
  };

  for (let sezon = 0; sezon < ileSezonow; sezon++) {
    await sprawdzSezon();
    let dni = 0;
    while (!s.koniecSezonu && dni < 520) { await dzien(); dni++; }
    sprawdzKoniec();
    bot.koniecSezonu(s);
    const tabE = [...s.ligi[0].kluby]; // przed nowySezon — kolejność wg tabeli liczy sezon.ts
    const { tabelaLigi } = await import("../../src/engine/swiat");
    const tE = tabelaLigi(s, s.ligi[0]).map((w) => w.klubId);
    try { nowySezon(s); } catch (e) { sprawdz(false, "nowySezon — wyjątek", (e as Error).stack?.split("\n").slice(0, 5).join(" | ")); break; }
    sprawdzSuperpuchar(tE.length ? tE : tabE);
  }
  if (ileSezonow) await sprawdzSezon();
  sprawdz(wyjatki.length === 0, "kariera bez wyjątków", wyjatki.slice(0, 3));
}

(async () => {
  czescA();
  if (!argv.includes("--bez-gry")) { try { await czescB(); } catch (e) { sprawdz(false, "część B — wyjątek", (e as Error).stack?.split("\n").slice(0, 6).join(" | ")); } }
  log(`\n${bledy ? "✗" : "✓"} ${oki} OK, ${bledy} błędów`);
  process.exit(bledy ? 1 : 0);
})();
