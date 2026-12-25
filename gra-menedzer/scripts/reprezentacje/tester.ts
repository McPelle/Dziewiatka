// Tester generatora reprezentacji (src/engine/generatorReprezentacji/).
//
//   npx tsx scripts/reprezentacje/tester.ts                 # szybki: sam kalendarz kadr przez 3 sezony (bez ligi) + determinizm
//   npx tsx scripts/reprezentacje/tester.ts --gra 1         # pełna gra: dalejDzien → zagrajKolejke → nowySezon (1 sezon)
//   npx tsx scripts/reprezentacje/tester.ts --lata 6        # szybki przez 6 sezonów (cykl EURO/MŚ, LN, ME U-21…)
//   npx tsx scripts/reprezentacje/tester.ts --kadra A       # pełna lista powołanych (A, U21, …, U15) przy pierwszym zgrupowaniu
//
// Sprawdza: brak wyjątków, rozgrywki i etapy, okna FIFA, powołania (rocznik, pozycje, rezerwowi), tabele, ranking FIFA,
// wiadomości (limit tygodniowy), determinizm (dwie kopie stanu → identyczny wynik), czas przetwarzania.
import { readFileSync, readdirSync } from "fs";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { KADRY, KATEGORIE, reprezentacjeDo, sluchaczeReprezentacji, stanReprezentacji, tabelaGrupy, meczeRozgrywek, type Kat, type StanReprezentacji } from "../../src/engine/generatorReprezentacji";
import type { StanGry } from "../../src/engine/types";
import { umiejPoza } from "../../src/engine/generatorReprezentacji/pula";
import { KOMPLETY_2026, herbKadryUri, kompletNaMecz, kompletyBramkarzy, kompletyPola, rozniceBarw, STROJE_KADR, TRZECI_2026, NASTEPNY_CYKL, rejestrujPowolania, powolaniNaDzien, sztabKadry, REGULAMINY, emblematRozgrywek, HISTORIA_STROJOW } from "../../src/engine/generatorReprezentacji";

const argv = process.argv.slice(2);
const opt = (n: string, d?: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const GRA = Number(opt("gra", "0"));
const LATA = Number(opt("lata", "3"));
const KADRA = opt("kadra") as Kat | undefined;
console.warn = () => {};
const bledy: string[] = [];
const ok = (w: boolean, t: string) => { if (!w) bledy.push(t); };

function nowyStan(): StanGry { const s = nowaGra("Tester"); rozpocznijKariere(s, s.ligi[0].kluby[3]); return s; }
const nazwa = (s: StanGry, st: StanReprezentacji, id: string) => { const z = s.zawodnicy[id]; if (z) return `${z.imie} ${z.nazwisko}`; const p = st.poza[id]; return p ? `${p.imie} ${p.nazwisko}` : id; };
const klub = (s: StanGry, st: StanReprezentacji, id: string) => { const z = s.zawodnicy[id]; if (z) return s.kluby[z.klubId ?? ""]?.nazwa ?? "—"; return st.poza[id]?.klub ?? "—"; };
const ovr = (s: StanGry, st: StanReprezentacji, id: string, rJ = st.sezon) => (s.zawodnicy[id]?.umiej ?? (st.poza[id] ? umiejPoza(st.poza[id], rJ) : 0));
/** rok urodzenia jak w pula.ts (data urodzenia albo sezon − wiek; w trybie szybkim świat się nie starzeje — patrz README) */
const rokUr = (s: StanGry, st: StanReprezentacji, id: string, rJ = st.sezon) => { const z = s.zawodnicy[id]; const d = z?.dataUr ?? st.poza[id]?.dataUr; return d && /\d{4}$/.test(d) ? Number(d.slice(-4)) : z ? rJ - z.wiek : 0; };

const wiad: string[] = [];
sluchaczeReprezentacji.push((t) => wiad.push(t));
const t0 = Date.now();
const s = nowyStan();
const tStart = Date.now();

if (GRA > 0) {
  for (let sz = 0; sz < GRA; sz++) {
    let dni = 0;
    while (!s.koniecSezonu && dni++ < 800) { s.zarzad = Math.max(s.zarzad, 70); s.zwolniony = false; ustawAutoBadania(s, true); try { dalejDzien(s); } catch (e) { bledy.push(`dalejDzien: ${(e as Error).stack?.split("\n").slice(0, 4).join(" | ")}`); break; } }
    try { nowySezon(s); } catch (e) { bledy.push(`nowySezon: ${(e as Error).message}`); }
  }
} else {
  // szybki: kopia do testu determinizmu, potem kalendarz kadr dzień po dniu
  const kopia = structuredClone(s);
  for (let r = 2026; r < 2026 + LATA; r++) for (const m of [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]) {
    try { reprezentacjeDo(s, new Date(r, m, 1)); } catch (e) { bledy.push(`reprezentacjeDo ${r}-${m}: ${(e as Error).stack?.split("\n").slice(0, 5).join(" | ")}`); break; }
  }
  const nW = wiad.length;
  try { reprezentacjeDo(kopia, new Date(2026 + LATA, 6, 1)); } catch (e) { bledy.push(`kopia: ${(e as Error).message}`); }
  wiad.length = nW;
  const a = stanReprezentacji(s), b = stanReprezentacji(kopia);
  const odcisk = (x: StanReprezentacji) => JSON.stringify([x.rozgrywki, Object.values(x.mecze).map((m) => [m.id, m.gd, m.gg, m.sd, m.sg]), x.ranking, x.archiwum]);
  ok(odcisk(a) === odcisk(b), "determinizm: dwie kopie stanu dały różne wyniki");
  console.log(`determinizm: ${odcisk(a) === odcisk(b) ? "OK" : "RÓŻNICA"}`);
}
const st = stanReprezentacji(s);
console.log(`czas: start ${tStart - t0} ms, kalendarz ${Date.now() - tStart} ms · sezon kadr ${st.sezon} · rozgrywek ${Object.keys(st.rozgrywki).length} · meczów ${Object.keys(st.mecze).length} · zgrupowań ${st.zgrupowania.length} · kadrowicze spoza ligi ${Object.keys(st.poza).length}`);

// ——— rozgrywki ———
console.log("\n=== ROZGRYWKI ===");
for (const r of Object.values(st.rozgrywki).sort((a, b) => a.kat.localeCompare(b.kat) || a.id.localeCompare(b.id))) {
  const pl = meczeRozgrywek(st, r).filter((m) => m.dom === "Polska" || m.gosc === "Polska");
  console.log(`[${r.kat}] ${r.nazwa} (${r.stan}) — ${r.wynik ?? r.etap ?? ""}`);
  for (const m of pl) console.log(`    ${m.data} ${m.dom} – ${m.gosc} ${m.gd ?? "-"}:${m.gg ?? "-"}${m.karne ? ` k.${m.karne.join(":")}` : ""}${m.realny ? " (realny)" : m.orient ? " (termin orient.)" : ""}  ${m.miejsce ?? ""}  ${[...(m.sd ?? []), ...(m.sg ?? [])].join(", ")}`);
  ok(pl.every((m) => m.gd == null || (m.gd >= 0 && m.gg! >= 0 && m.gd <= 9 && m.gg! <= 9)), `${r.id}: dziwny wynik`);
  for (const g of r.grupy.filter((x) => x.druzyny.includes("Polska") && r.typ !== "towarzyskie")) {
    const t = tabelaGrupy(st, r, g);
    console.log(`    tabela ${g.nazwa}: ${t.map((x, i) => `${i + 1}. ${x.d} ${x.pkt} pkt (${x.bz}:${x.bs}, ${x.m} m.)`).join(" · ")}`);
  }
}
console.log("\n=== ARCHIWUM ===");
for (const a of st.archiwum) console.log(`  ${a.sezon}/${String((a.sezon + 1) % 100).padStart(2, "0")} [${a.kat}] ${a.tekst}`);

// ——— powołania ———
console.log("\n=== POWOŁANIA (pierwsze zgrupowanie każdej kadry z listą) ===");
for (const kat of KATEGORIE) {
  const zg = st.zgrupowania.find((z) => z.kat === kat && z.powolani?.length);
  if (!zg) { console.log(`[${kat}] brak zgrupowania z powołaniami`); continue; }
  const p = zg.powolani!.filter((x) => !x.rez);
  const def = KADRY[kat]; const rocznik = def.rocznik(Number(zg.od.slice(0, 4)) - (Number(zg.od.slice(5, 7)) >= 7 ? 0 : 1));
  const rJzg = Number(zg.od.slice(0, 4)) - (Number(zg.od.slice(5, 7)) >= 7 ? 0 : 1);
  const zaStarzy = rocznik != null ? p.filter((x) => (s.zawodnicy[x.id] || st.poza[x.id]) && rokUr(s, st, x.id, GRA > 0 ? st.sezon : rJzg) < rocznik) : [];
  ok(zaStarzy.length === 0, `[${kat}] zawodnicy spoza rocznika ${rocznik}: ${zaStarzy.map((x) => nazwa(s, st, x.id)).join(", ")}`);
  ok(p.length === def.kadra || p.length >= 18, `[${kat}] kadra ${p.length} zamiast ${def.kadra}`);
  ok(p.filter((x) => x.poz === "BR").length >= 2, `[${kat}] mniej niż 2 bramkarzy`);
  const sr = p.reduce((a, x) => a + ovr(s, st, x.id), 0) / Math.max(1, p.length);
  const zLigi = p.filter((x) => s.zawodnicy[x.id]).length;
  console.log(`[${kat}] ${zg.od}–${zg.do} · ${p.length} powołanych (+${zg.powolani!.length - p.length} rez.) · śr. OVR ${sr.toFixed(1)} · z ligi gry ${zLigi}, spoza ${p.length - zLigi}${rocznik ? ` · rocznik ≥ ${rocznik}` : ""} · kapitan: ${zg.kapitan ? nazwa(s, st, zg.kapitan) : "—"}`);
  const lista = KADRA === kat ? p : p.slice(0, 6);
  for (const x of lista) console.log(`     ${x.poz.padEnd(3)} ${nazwa(s, st, x.id).padEnd(26)} ${String(rokUr(s, st, x.id)).padEnd(5)} ${ovr(s, st, x.id).toFixed(1).padStart(5)}  ${klub(s, st, x.id)}`);
}

// kalibracja: średni OVR najlepszej jedenastki powołanych (por. REF_XI w mecz.ts) i bilans Polski wg kadr
console.log("\n=== KALIBRACJA (śr. OVR top-11 powołanych · bilans W-R-P · bramki) ===");
for (const kat of KATEGORIE) {
  const zgs = st.zgrupowania.filter((z) => z.kat === kat && z.powolani?.length);
  const xi = zgs.map((z) => { const rz = Number(z.od.slice(0, 4)) - (Number(z.od.slice(5, 7)) >= 7 ? 0 : 1); const o = z.powolani!.filter((p) => !p.rez).map((p) => ovr(s, st, p.id, rz)).sort((a, b) => b - a).slice(0, 11); return o.reduce((a, b) => a + b, 0) / Math.max(1, o.length); });
  const mm = Object.values(st.mecze).filter((m) => m.kat === kat && m.gd != null && (m.dom === "Polska" || m.gosc === "Polska"));
  const w = mm.filter((m) => (m.dom === "Polska" ? m.gd! > m.gg! : m.gg! > m.gd!)).length, p = mm.filter((m) => (m.dom === "Polska" ? m.gd! < m.gg! : m.gg! < m.gd!)).length;
  const bz = mm.reduce((a, m) => a + (m.dom === "Polska" ? m.gd! : m.gg!), 0), bs = mm.reduce((a, m) => a + (m.dom === "Polska" ? m.gg! : m.gd!), 0);
  console.log(`  [${kat}] XI ${xi.length ? (xi.reduce((a, b) => a + b, 0) / xi.length).toFixed(1) : "-"} (${xi.length} zgr.) · ${w}-${mm.length - w - p}-${p} · ${bz}:${bs}`);
}
// ——— ranking, wiadomości ———
console.log(`\n=== RANKING FIFA === ${st.ranking.miejsce}. miejsce (${st.ranking.pkt} pkt, ${st.ranking.data}) · historia: ${st.ranking.hist.map((h) => `${h.data.slice(0, 7)}: ${h.miejsce}.`).join(", ")}`);
ok(st.ranking.miejsce >= 1 && st.ranking.miejsce <= 210, "ranking poza zakresem");
console.log(`\n=== WIADOMOŚCI (${wiad.length}) — próbka ===`);
for (const t of wiad.filter((_, i) => i % Math.max(1, Math.floor(wiad.length / 25)) === 0).slice(0, 30)) console.log("  " + t);
// ——— stroje: komplety, kołnierz V (formuła kolnierzStroju z wzorStroju.ts), herb, kontrast z rywalem ———
console.log("\n=== STROJE ===");
const rgbT = (h: string) => { const n = parseInt(h.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const kolnierz = (b: string, d: string) => (["okragly", "V", "polo", "okragly", "V"] as const)[(rgbT(b).reduce((x, y) => x + y, 0) + rgbT(d)[1] * 3) % 5];
for (const k of KATEGORIE) { ok(kompletyPola(k).length >= 2, `${k}: mniej niż 2 komplety z pola`); ok(kompletyBramkarzy(k).length === 3, `${k}: nie 3 komplety bramkarskie`); }
for (const k of KOMPLETY_2026) { ok(k.zrodla.length > 0 && k.zrodla.every((u) => u.startsWith("https://")), `${k.id}: brak źródła URL`); if (!k.bramkarz) ok(kolnierz(k.baza, k.dodatek) === "V", `${k.id}: kołnierz ${kolnierz(k.baza, k.dodatek)} zamiast V`); console.log(`  ${k.nazwa.padEnd(34)} ${k.baza}/${k.spodenki}/${k.getry} wzór ${k.wzor}${k.bramkarz ? "" : `, kołnierz ${kolnierz(k.baza, k.dodatek)}`} · ${k.pewnosc}`); }
ok(herbKadryUri().startsWith("data:image/png;base64,") && herbKadryUri().length > 10000, "herb: to nie godło RP z pliku (G60, sesja 7 — data/godloRpDane.ts)");
ok(HISTORIA_STROJOW.length >= 8, "historia strojów: za mało kompletów");
for (const [ryw, dom, ocz] of [["Szwecja", true, "pl26-dom"], ["Anglia", false, "pl26-wyj"], ["Niemcy", false, "pl26-wyj"], ["Szwajcaria", false, "pl26-dom"], ["Dania", false, "pl26-dom"]] as [string, boolean, string][]) {
  const w = kompletNaMecz("A", ryw, dom); console.log(`  ${dom ? "Polska –" : ""} ${ryw}${dom ? "" : " – Polska"}: ${w.pole.nazwa} / ${w.bramkarz.nazwa} · rywal ${w.rywalKomplet} · kontrast ${Math.round(rozniceBarw(w.pole.baza, w.rywal.baza))}`);
  ok(w.pole.id === ocz, `kontrast ${ryw}: ${w.pole.id} zamiast ${ocz}`); ok(rozniceBarw(w.bramkarz.baza, w.pole.baza) > 150 && rozniceBarw(w.bramkarz.baza, w.rywal.baza) > 150, `bramkarz ${ryw} nie odróżnia się`);
}
const zKoszulka = Object.values(st.mecze).filter((m) => m.gd != null && (m.dom === "Polska" || m.gosc === "Polska") && m.stroje).length;
console.log(`  mecze Polski z dobranym kompletem: ${zKoszulka}`);
// ——— emblematy, regulaminy, sztab ———
for (const r of ["LN", "EL_EURO", "MS", "ME_U21", "TOW"] as const) ok(decodeURIComponent(emblematRozgrywek(r)).includes("<svg"), `emblemat ${r}`);
for (const r of REGULAMINY) ok(r.zrodla.length > 0 && r.zrodla.every((u) => u.startsWith("https://")), `regulamin ${r.id}: brak URL`);
console.log("\n=== SZTABY (biogramy) ===");
for (const k of KATEGORIE) { const sz = sztabKadry(k); console.log(`  [${k}] ${sz.length} osób, z biogramem ${sz.filter((c) => c.bio).length}: ${sz.filter((c) => c.bio).map((c) => `${c.nazwa} (ur. ${c.bio!.ur})`).join(", ")}`); ok(sz[0].funkcja === "selekcjoner", `${k}: brak selekcjonera`); }
// ——— wspólne API powołań: rejestracja obcej federacji, Polacy tylko z PZPN ———
{
  const zg = st.zgrupowania.find((z) => z.powolani?.length && z.kat === "A");
  if (zg) {
    const d = zg.od; const pl = powolaniNaDzien(s, d).filter((p) => p.kraj === "Polska");
    ok(pl.length >= KADRY.A.kadra, `API powołań: ${pl.length} Polaków w dniu ${d}`);
    rejestrujPowolania("tester", () => [{ zawodnikId: "x1", kraj: "Czechy", kat: "A", zgrupowanieId: "cz", od: d, do: d, obowiazkowe: true, zrodlo: "tester" }, { zawodnikId: "x2", kraj: "Polska", kat: "A", zgrupowanieId: "zly", od: d, do: d, obowiazkowe: true, zrodlo: "tester" }]);
    const all = powolaniNaDzien(s, d);
    ok(all.some((p) => p.zawodnikId === "x1") && !all.some((p) => p.zawodnikId === "x2"), "API powołań: rejestracja obcej federacji / blokada Polaków spoza PZPN");
    console.log(`\n=== API POWOŁAŃ === ${d}: PZPN ${pl.length}, razem z zarejestrowanymi ${all.length}`);
  }
}
const zakazane = /undefined|NaN|\[object|null\b/;
for (const t of wiad) ok(!zakazane.test(t), `wiadomość z błędem: ${t}`);
if (GRA > 0) {
  const moi = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z?.kadry?.length);
  console.log(`\nTwoi zawodnicy z dorobkiem w kadrach: ${moi.map((z) => `${z.nazwisko} (${z.kadry!.map((k) => `${k.druzyna} ${k.mecze}/${k.gole}`).join("; ")})`).join(", ") || "—"}`);
}

// ——— regulaminy UEFA: losowanie el. EURO 2028 i Liga Narodów 3×18 (od 2028/29) ———
{
  const e = st.rozgrywki["eleuro2028"];
  if (e) {
    const busyQF = ["Hiszpania", "Francja", "Norwegia", "Anglia", "Holandia", "Portugalia", "Belgia", "Niemcy"];
    const po = ["Dania", "Chorwacja", "Walia", "Serbia", "Słowenia", "Bośnia i Hercegowina", "Węgry", "Irlandia", "Macedonia Północna", "Gruzja", "Izrael", "Rumunia", "Białoruś", "Cypr", "Wyspy Owcze", "Estonia"];
    e.grupy.forEach((g, i) => {
      ok(g.druzyny.length === (i < 6 ? 4 : 5), `el. EURO: grupa ${g.nazwa} ma ${g.druzyny.length} drużyn`);
      if (i >= 6) ok(g.druzyny.filter((d) => busyQF.includes(d) || po.includes(d)).length <= 1, `el. EURO: grupa ${g.nazwa} — więcej niż jedna drużyna zajęta w marcu`);
      ok(g.druzyny.filter((d) => ["Anglia", "Szkocja", "Walia", "Irlandia", "Irlandia Północna"].includes(d)).length <= 1, `el. EURO: gospodarze razem w grupie ${g.nazwa}`);
    });
    const gPL = e.grupy.find((g) => g.druzyny.includes("Polska"))!;
    const mPL = Object.values(st.mecze).filter((m) => m.roz === e.id && (m.dom === "Polska" || m.gosc === "Polska"));
    if (gPL.druzyny.length === 4) ok(mPL.every((m) => m.data >= "2027-09-01"), "el. EURO: grupa czterozespołowa gra przed wrześniem");
    console.log(`\n=== el. EURO 2028 === grupa Polski ${gPL.nazwa}: ${gPL.druzyny.join(", ")} · mecze Polski: ${mPL.length}`);
  }
  for (const l of Object.values(st.rozgrywki).filter((x) => x.rodzaj === "LN" && x.sezon >= 2028)) {
    const g = l.grupy[0]; const mm = Object.values(st.mecze).filter((m) => m.roz === l.id);
    ok(g.druzyny.length === 6, `${l.id}: grupa LN nie ma 6 drużyn`); ok(mm.length === 18, `${l.id}: ${mm.length} meczów zamiast 18`);
    for (const d of g.druzyny) ok(mm.filter((m) => m.dom === d || m.gosc === d).length === 6 && mm.filter((m) => m.dom === d).length === 3, `${l.id}: ${d} — nie 6 meczów / 3 u siebie`);
    const dni = [...new Set(mm.map((m) => m.data))]; ok(dni.every((d) => mm.filter((m) => m.data === d).length === 3), `${l.id}: kolejka bez 3 meczów`);
    console.log(`=== ${l.nazwa} === ${g.nazwa}: ${g.druzyny.join(", ")} (${mm.length} meczów)`);
  }
}

// ——— ŻADNYCH ŹRÓDEŁ W UI: teksty widoczne dla gracza bez URL-i, nazw serwisów, kodów, numerów artykułów, „potwierdzone” ———
{
  const ZAKAZ = /https?:|www\.|wikipedi|infobox|_pol\d|\bart\. ?\d|RSTP|Regulations|Programme|potwierdz|źródł|\bwg (strony|PZPN|Wikipedii)/i;
  const teksty: [string, string][] = [
    ...KOMPLETY_2026.map((k) => [`komplet ${k.id}`, `${k.nazwa} ${k.opis}`] as [string, string]),
    ...KATEGORIE.map((k) => [`STROJE_KADR.${k}`, STROJE_KADR[k].opis] as [string, string]),
    ["TRZECI_2026", TRZECI_2026.opis], ["NASTEPNY_CYKL", NASTEPNY_CYKL.opis],
    ...HISTORIA_STROJOW.map((h) => [`historia ${h.rok}`, `${h.okazja} ${h.opis}`] as [string, string]),
    ...REGULAMINY.flatMap((r) => r.zasady.map((z) => [`regulamin ${r.id}`, `${r.nazwa} ${z}`] as [string, string])),
  ];
  for (const [g, t] of teksty) ok(!ZAKAZ.test(t), `UI: tekst ze źródłem/kodem w ${g}: ${t.slice(0, 80)}`);
  const katUI = "src/ui/reprezentacje"; // uruchamiać z katalogu gra-menedzer
  for (const f of readdirSync(katUI).filter((x: string) => x.endsWith(".tsx"))) {
    readFileSync(`${katUI}/${f}`, "utf8").split("\n").forEach((l: string, i: number) => {
      const kod = l.trim(); if (kod.startsWith("//") || kod.startsWith("*") || kod.startsWith("/*")) return;
      const napisy = kod.match(/"[^"]*"|`[^`]*`|>[^<>{}]+</g) ?? [];
      for (const n of napisy) if (ZAKAZ.test(n) && !/xmlns|svg/.test(n)) ok(false, `UI: ${f}:${i + 1} ${n.slice(0, 80)}`);
    });
  }
  console.log(`\n=== UI bez źródeł === sprawdzone teksty: ${teksty.length} + pliki ${katUI}`);
}
console.log(bledy.length ? `\n❌ BŁĘDY (${bledy.length}):\n  ${bledy.slice(0, 40).join("\n  ")}` : "\n✅ Bez błędów.");
process.exit(bledy.length ? 1 : 0);
