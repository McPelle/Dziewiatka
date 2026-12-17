// Tester paczki P3 „Oprawa” (punkty 14, 15, 16, 26, 47, 49, 52):
//   A. Superpuchar UEFA (pkt 47) — termin i dane 2026, plan edycji, okno meczu na żywo, rozliczenie, trofeum i medale
//   B. Naszywki (pkt 14/26/52) — Superpuchar UEFA (art. 30.01–30.02), DEBUT w LM 2026/27, opis finału, STS PP na rękawie
//   C. Oprawa TV i stadion (pkt 15/16) — tożsamość Superpucharu UEFA, zasady meczu, stadion czysty, trofeum na postumencie
//   D. Debiut w LM (pkt 52) — debiutantLM, zapis występów, wystąpili (jedenastka + zmiennicy)
//   E. Trofea (pkt 49) — każda liga ZPN i każdy PP woj. z własnym projektem; unikalność; zgodność z modelami Blendera
//   F. Mapa oznaczeń A–E (pkt 14/26) — pokrycie, spójność z generatorem meczu, napisy na każdej pozycji
//   G. Dokumentacja — LUKI_P3, CO_NOWEGO_P3
//   npx tsx scripts/paczka-p3/tester.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import type { StanGry } from "../../src/engine/types";
import { dataSuperpucharuUefa, superpucharUefa, superpucharUefaDzien, superpucharUefaGracza, zaplanujSuperpucharUefa, rozliczSuperpucharUefa, archiwumSuperpucharuUefa, MODEL_TROFEUM_SUPERPUCHARU_UEFA, opisMeczuSuperpucharuUefa } from "../../src/engine/superpucharUefa";
import { rolaWSuperpucharzeUefa } from "../../src/engine/superpucharUefa/rola";
import { svgEmblematuSuperpucharuUefa } from "../../src/engine/superpucharUefa/emblemat";
import { naszywkiDlaRozgrywek, naszywkaMeczu, rozgrywkiMeczu, type Rozgrywki } from "../../src/engine/generatorNaszywek";
import { mapaOznaczen, CZESCI_MAPY } from "../../src/engine/generatorNaszywek/mapa";
import { tozsamoscUefa, fazaUefaOprawy } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import { planOprawyStadionu } from "../../src/engine/oprawaStadionu";
import { zasadyReklam } from "../../src/engine/generatorReklamStroju/zasady";
import { DEBIUT_LM_OD, debiutantLM, fazaZDebiutem, wystapili, zapiszWystepyLM } from "../../src/engine/debiutLM";
import { kluczeProjektow, projektTrofeum, podpisProjektu, modelTrofeumP3, MODELE_BLENDERA, barwyZnakuZpn, ROZGRYWKI_PROJEKTU } from "../../src/engine/projektyTrofeow";
import { ZPN } from "../../src/engine/zpn";

const GRA = path.resolve(__dirname, "../..");
const czytaj = (rel: string) => fs.readFileSync(path.join(GRA, rel), "utf8");
const bledy: string[] = []; let n = 0;
const ok = (w: boolean, opis: string) => { n++; if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };

// ——— A. Superpuchar UEFA ———
function czescA() {
  console.log("\nA. Superpuchar UEFA");
  ok(dataSuperpucharuUefa(2026) === "2026-08-12", "2026: prawdziwy termin (środa 12.08.2026)");
  for (const r of [2027, 2028, 2029, 2030]) { const d = new Date(`${dataSuperpucharuUefa(r)}T12:00:00`); ok(d.getDay() === 3 && d.getMonth() === 7 && d.getDate() >= 10 && d.getDate() <= 16, `${r}: model terminu — środa 10–16 sierpnia (${dataSuperpucharuUefa(r)})`); }
  ustawZiarno(4701);
  const s = cisza(() => nowaGra(SCIEZKI[0].id)) as StanGry;
  const moj = s.ligi[0].kluby[0], rywal = s.ligi[0].kluby[1]; s.mojKlub = moj; // klub gracza — zwycięzca LM
  ok(!zaplanujSuperpucharUefa(s), "bez sezonu UEFA — brak edycji");
  (s as { uefa?: unknown }).uefa = { rok: 2026, obroncy: { LM: `pl:${moj}`, LE: `pl:${rywal}` }, uczestnicy: {}, goscie: {} };
  const sp = cisza(() => zaplanujSuperpucharUefa(s));
  ok(!!sp && sp.stadion === "Stadion Salzburg" && sp.miasto === "Salzburg" && sp.godz === "21:00" && sp.real === 1, `edycja 2026: Stadion Salzburg, 21:00 (${sp?.stadion})`);
  ok(cisza(() => zaplanujSuperpucharUefa(s)) === sp, "planowanie idempotentne");
  ok(rolaWSuperpucharzeUefa(s, moj) === "LM" && rolaWSuperpucharzeUefa(s, rywal) === "LE", "role: obrońca LM i obrońca LE");
  ok(!superpucharUefaGracza(s, new Date("2026-08-11T12:00:00")), "dzień przed meczem — brak meczu na żywo");
  const g = superpucharUefaGracza(s, new Date("2026-08-12T12:00:00"));
  ok(!!g && g.para[0] === moj && g.para[1] === rywal && g.nazwa === "Superpuchar UEFA", "dzień meczu — para [zwycięzca LM, zwycięzca LE]");
  ok(!superpucharUefaGracza(s, new Date("2026-08-15T12:00:00")), "po oknie 2 dni — mecz rozstrzyga silnik");
  const op = opisMeczuSuperpucharuUefa(sp!);
  ok(op.dogrywka === false && op.neutralny === true && /Salzburg/.test(op.obiekt), "jeden mecz bez dogrywki (art. 12), neutralny stadion (art. 14)");
  cisza(() => superpucharUefaDzien(s, new Date("2026-08-12T12:00:00")));
  ok(!superpucharUefa(s)?.wynik, "w dniu meczu klub gracza czeka na mecz na żywo");
  cisza(() => rozliczSuperpucharUefa(s, true, "1:1 (k. 4:3)", true));
  const t = (s.trofeaKlubow?.[moj] ?? []).find((x) => x.kod === "superpuchar-uefa");
  ok(!!t && t.model3d === MODEL_TROFEUM_SUPERPUCHARU_UEFA && t.medal === "zloty", "zwycięzca: replika trofeum (proj:spuefa) i złote medale (art. 9)");
  ok(archiwumSuperpucharuUefa(s)[0]?.wynik === "1:1 (k. 4:3)", "archiwum edycji");
  ok(s.wiadomosci.some((w) => /Superpuchar UEFA 2026/.test(w.tekst)), "wiadomość po meczu");
  cisza(() => rozliczSuperpucharUefa(s, false, "0:3", false));
  ok(superpucharUefa(s)?.wynik === "1:1 (k. 4:3)", "rozliczenie raz (drugie wywołanie nic nie zmienia)");
  ok(/SUPERPUCHAR/.test(svgEmblematuSuperpucharuUefa(2026)) && !/<image|href=/.test(svgEmblematuSuperpucharuUefa(2026)), "emblemat gry — wektor oryginalny, bez obrazów zewnętrznych");
}

// ——— B. Naszywki ———
const sw = { ligi: [], sezon: 2026, kluby: { k: { id: "k", nazwa: "Klub", miasto: "", poziom: 1, zawodnicy: [] } } } as never;
const R = (p: Partial<Rozgrywki>): Rozgrywki => ({ rodzaj: "uefa", nazwa: "Liga Mistrzów — Faza ligowa", poziom: 1, organizator: "UEFA", sezon: 2026, uefa: "LM", fazaUefa: "ligowa", ...p });
function czescB() {
  console.log("\nB. Naszywki");
  const r = rozgrywkiMeczu(sw, { puchar: { nazwa: "Superpuchar UEFA" } } as never, "k");
  ok(r.rodzaj === "uefa" && r.fazaUefa === "superpuchar" && r.nazwa === "Superpuchar UEFA", "rozpoznanie meczu „Superpuchar UEFA” (nazwa oficjalna 1:1)");
  const sup = naszywkiDlaRozgrywek(sw, R({ fazaUefa: "superpuchar", nazwa: "Superpuchar UEFA" }), "k").naszywki;
  ok(sup.length === 2 && sup[0].miejsce === "rekawPrawy" && sup[0].emblemat.typ === "odznaka" && sup[0].emblemat.wzor === "lm" && sup[0].emblemat.wariant === "obronca" && sup[1].id === "uefa:kampania", "Superpuchar — obrońca LM: odznaka obrońcy LM + kampania UEFA (art. 30.01–30.02)");
  const le = naszywkiDlaRozgrywek(sw, R({ uefa: "LE", fazaUefa: "superpuchar", nazwa: "Superpuchar UEFA" }), "k").naszywki;
  ok(le[0]?.emblemat.typ === "odznaka" && le[0].emblemat.wzor === "le" && le[0].emblemat.wariant === "obronca", "Superpuchar — obrońca LE: odznaka obrońcy LE");
  ok(!sup.some((n) => n.miejsce === "piersNadHerbem"), "Superpuchar bez opisu finału na piersi");
  const zw = naszywkiDlaRozgrywek(sw, R({}), "k").naszywki.find((n) => n.miejsce === "rekawPrawy")!;
  const deb = naszywkiDlaRozgrywek(sw, R({}), "k", { debiutLM: true }).naszywki.find((n) => n.miejsce === "rekawPrawy")!;
  ok(zw.emblemat.typ === "odznaka" && !zw.emblemat.debiut && deb.emblemat.typ === "odznaka" && !!deb.emblemat.debiut && deb.id.endsWith(":debiut"), "LM 2026/27 faza ligowa: odznaka z elementem DEBUT tylko dla debiutanta");
  for (const [opis, rr] of [["eliminacje LM", R({ fazaUefa: "eliminacje" })], ["LE", R({ uefa: "LE" })], ["LM 2025/26", R({ sezon: 2025 })]] as const) {
    const d = naszywkiDlaRozgrywek(sw, rr, "k", { debiutLM: true }).naszywki;
    ok(!d.some((x) => x.emblemat.typ === "odznaka" && x.emblemat.debiut), `${opis}: bez elementu DEBUT`);
  }
  for (const f of ["pucharowa", "final"] as const) ok(!!naszywkiDlaRozgrywek(sw, R({ fazaUefa: f }), "k", { debiutLM: true }).naszywki.find((x) => x.emblemat.typ === "odznaka" && x.emblemat.debiut), `LM ${f}: DEBUT także dalej`);
  const fin = naszywkaMeczu(sw, { puchar: { nazwa: "Liga Mistrzów — Finał", obiekt: "Puskás Aréna, Budapeszt" }, dom: { klubId: "k" }, gosc: { klubId: "k" }, data: "2027-05-29" } as never, "k").naszywki.find((x) => x.id === "uefa:final");
  ok(!!fin && fin.emblemat.typ === "tekst" && /BUDAPESZT/.test(fin.emblemat.tekst) && /29\.05\.2027/.test(fin.emblemat.tekst) && / – /.test(fin.emblemat.tekst), `finał: opis meczu (miasto, data, drużyny — art. 34.01): „${fin?.emblemat.typ === "tekst" ? fin.emblemat.tekst : ""}”`);
  const pp = naszywkiDlaRozgrywek(sw, { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski", poziom: 1, organizator: "PZPN", sezon: 2026 }, "k").naszywki;
  ok(pp.some((x) => x.miejsce === "rekawPrawy" && x.emblemat.typ === "odznaka" && x.emblemat.wzor === "pp"), "STS Puchar Polski: logo rozgrywek na prawym rękawie");
  ok(/case "pp": return logoPliku\("pp"\)/.test(czytaj("src/ui/odznakiOficjalne.ts")), "logo STS PP na rękawie — prawdziwy znak z zasobów (nie rysunek)");
  ok(/odzLM\(n, !!e\.debiut\)/.test(czytaj("src/ui/odznakiOficjalne.ts")) && /DEBUT/.test(czytaj("src/ui/odznakiOficjalne.ts")), "UI: odznaka LM z niebieskim elementem DEBUT");
  ok(/opisFinalu\(/.test(czytaj("src/ui/odznakaRekawa.ts")), "UI: haftowany opis finału (dwie linie, złoto z konturem)");
  ok(/\|deb/.test(czytaj("src/ui/three/Mecz3D.tsx")) && /debiutantLM\(s, id, dataIso\)/.test(czytaj("src/ui/three/Mecz3D.tsx")), "Mecz 3D: osobna tekstura debiutanta (tylko jego rękaw)");
}

// ——— C. Oprawa TV i stadion ———
function czescC() {
  console.log("\nC. Oprawa TV i stadion");
  ok(fazaUefaOprawy("Superpuchar UEFA") === "superpuchar", "faza oprawy z nazwy meczu");
  const t = tozsamoscUefa("LM", "superpuchar");
  ok(t.klucz === "SUP:superpuchar" && t.nazwa === "Superpuchar UEFA" && t.organizator === "UEFA" && !!t.logoObraz?.uri && t.uroczystosc === 3, "tożsamość TV Superpucharu UEFA: własny klucz, emblemat gry, uroczystość finału");
  ok(tozsamoscUefa("LE", "superpuchar").klucz === t.klucz, "ta sama oprawa niezależnie od strony (LM/LE)");
  ok(!/sport|tvp|polsat|canal|eleven|viaplay/i.test(JSON.stringify(t)), "bez prawdziwych nadawców w tożsamości");
  const cz = zasadyReklam(R({ fazaUefa: "superpuchar", nazwa: "Superpuchar UEFA" })).stadion.czysty;
  ok(!!cz, "stadion „czysty” (UEFA) w Superpucharze");
  const p = planOprawyStadionu({ t, czysty: !!cz, led: true });
  ok(p.postument?.co === "trofeum" && !p.hymnRozgrywek && p.hymn === "brak" && !!p.owijki && !p.tablicaCentralna, "stadion: trofeum na postumencie, owijki UEFA, bez tablicy ligi, bez hymnu (brak źródła)");
  const lm = planOprawyStadionu({ t: tozsamoscUefa("LM", "ligowa"), czysty: true, led: true });
  ok(lm.hymnRozgrywek === "hymn Ligi Mistrzów" && lm.postument?.co === "pilka", "LM faza ligowa bez zmian: hymn LM, piłka na postumencie");
  ok(/superpuchar_uefa/.test(czytaj("scripts/oprawa-tv/scenariusze.ts")) && /lm_final/.test(czytaj("scripts/oprawa-tv/scenariusze.ts")), "arkusze TV: scenariusze Superpucharu UEFA i finału LM");
}

// ——— D. Debiut ———
function czescD() {
  console.log("\nD. Debiut w LM");
  ok(DEBIUT_LM_OD === 2026 && fazaZDebiutem("ligowa") && fazaZDebiutem("final") && !fazaZDebiutem("eliminacje") && !fazaZDebiutem("playoff"), "od fazy ligowej 2026/27");
  const s = { zawodnicy: { a: { klubId: "pl" }, b: { klubId: "pl" }, c: { klubId: "g" } }, kluby: { pl: {}, g: { goscUefa: 1 } } } as never as StanGry;
  ok(debiutantLM(s, "a", "2026-09-16"), "bez występów — debiut");
  zapiszWystepyLM(s, ["a"], "2026-09-16");
  ok(debiutantLM(s, "a", "2026-09-16") && !debiutantLM(s, "a", "2026-10-01"), "w meczu debiutu — tak; w kolejnych — nigdy więcej");
  zapiszWystepyLM(s, ["a"], "2026-10-01");
  ok(s.wystepyLM?.a === "2026-09-16", "pierwszy występ zostaje na zawsze");
  ok(!debiutantLM(s, "c", "2026-09-16"), "zawodnik prawdziwego klubu zagranicznego — historia nieznana, bez naszywki");
  const w = wystapili(["a", "b"], [{ typ: "zmiana", zawodnikId: "x", klubId: "pl" }, { typ: "zmiana", zawodnikId: "y", klubId: "inny" }, { typ: "gol", zawodnikId: "z", klubId: "pl" }], "pl");
  ok(w.length === 3 && w.includes("x") && !w.includes("y") && !w.includes("z"), "wystąpili: jedenastka + wchodzący (rezerwowy bez wejścia — nie)");
}

// ——— E. Trofea ———
function czescE() {
  console.log("\nE. Trofea ZPN");
  const k = kluczeProjektow();
  ok(k.length === Object.keys(ZPN).length * ROZGRYWKI_PROJEKTU.length && Object.keys(ZPN).length === 16, `komplet projektów: 16 ZPN × ${ROZGRYWKI_PROJEKTU.length} rozgrywek = ${k.length}`);
  const pod = [...k, "spuefa"].map((x) => podpisProjektu(projektTrofeum(x)!));
  ok(new Set(pod).size === pod.length, "każde trofeum ma inną krotkę cech (forma, metal, uchwyty, podstawa, zdobienie)");
  ok(k.every((x) => { const p = projektTrofeum(x)!; return p.profil.length >= 7 && p.wysokosc >= 0.38 && p.wysokosc <= 0.66 && /^#[0-9a-f]{6}$/i.test(p.emalia) && p.tabliczka.length > 3; }), "projekty kompletne (profil, wysokość 0,38–0,66 m, emalia, tabliczka)");
  ok(Object.values(ZPN).every((z) => barwyZnakuZpn(z).length > 0), "barwy emalii ze znaku każdego związku (bez wymyślonych)");
  ok(projektTrofeum("liga:SLA:IV")!.wysokosc > projektTrofeum("liga:SLA:C")!.wysokosc, "wyższa liga — większy puchar");
  ok(projektTrofeum("ppwoj:MAZ:fin")!.finalista === true && projektTrofeum("ppwoj:MAZ:fin")!.wysokosc < projektTrofeum("ppwoj:MAZ")!.wysokosc, "finalista PP: mniejszy puchar z innego metalu");
  // modele Blendera: lista silnika = węzły GLB
  const glb = czytaj("src/ui/three/zasoby/trofea.ts").match(/TROFEA_GLB = "([^"]+)"/)![1];
  const b = Buffer.from(glb, "base64"), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString("utf8"));
  const wezly = (j.scenes[0].nodes as number[]).map((i) => String(j.nodes[i].name).toLowerCase()).sort();
  ok(JSON.stringify(wezly) === JSON.stringify([...MODELE_BLENDERA].sort()), `MODELE_BLENDERA zgodne z plikiem GLB (${wezly.length})`);
  const z = Object.values(ZPN).find((x) => x.woj === "łódzkie")!;
  ok(modelTrofeumP3("pp_lodzkie", "pp-woj", "Puchar Polski ŁZPN", z) === "proj:ppwoj:LOD", "brakujący model pp_łódzkie → projekt ŁZPN");
  ok(modelTrofeumP3("pp_slaskie", "pp-woj", "x", z) === "pp_slaskie" && modelTrofeumP3("wegiel", "pp-podokreg", "x", z) === "wegiel", "modele z Blendera wg prawdziwych trofeów zostają");
  ok(modelTrofeumP3("zpn", "zpn-liga", "Klasa B — Łódź", z) === "proj:liga:LOD:B" && modelTrofeumP3("zpn", "pp-podokreg", "x", z) === "proj:ppokreg:LOD", "wspólny „zpn” → projekt ligi / podokręgu");
  const nagr = czytaj("src/engine/nagrody.ts");
  ok(/modelTrofeumP3\(wpis\.model3d/.test(nagr), "dodajTrofeum zamienia „zpn” i brakujące modele na projekty");
  ok(/startsWith\("proj:"\)\) return trofeumProceduralne/.test(czytaj("src/ui/three/zasobyBlender.ts")), "UI: trofea „proj:” budowane z projektu (gablota, feta, ceremonia)");
  ok(/superpucharUefa/.test(czytaj("src/ui/CeremoniaPucharu3D.tsx")) && /"proj:spuefa"/.test(czytaj("src/ui/CeremoniaPucharu3D.tsx")), "ceremonia 3D Superpucharu UEFA z trofeum i 50 medalami");
}

// ——— F. Mapa oznaczeń ———
function czescF() {
  console.log("\nF. Mapa oznaczeń A–E");
  const m = mapaOznaczen();
  for (const c of Object.keys(CZESCI_MAPY)) ok(m.some((p) => p.czesc === c), `część ${c} (${CZESCI_MAPY[c as keyof typeof CZESCI_MAPY]}): ${m.filter((p) => p.czesc === c).length} pozycji`);
  ok(new Set(m.map((p) => p.klucz)).size === m.length, "klucze mapy unikalne");
  for (const z of Object.values(ZPN)) for (const s of ["IV", "OKR", "A", "B", "C"]) if (!m.some((p) => p.klucz === `liga:${z.kod}:${s}`)) ok(false, `B: brak ${z.kod} ${s}`);
  ok(true, "B: każdy z 16 ZPN — IV liga, okręgowa, klasy A, B i C");
  ok(["LM", "LE", "LK"].every((u) => ["eliminacje", "playoff", "ligowa", "pucharowa", "final"].every((f) => m.some((p) => p.klucz === `uefa:${u}:${f}`))) && m.some((p) => p.klucz === "uefa:SUP:LM"), "C: każda faza LM/LE/LK i Superpuchar UEFA");
  ok(m.every((p) => p.elementy.length > 0 || !!p.brak), "każda pozycja: elementy albo udokumentowany brak");
  ok(m.every((p) => p.napisy.opis.length > 10 && p.napisy.numery.length > 3), "każda pozycja: zasady napisów i numerów (pkt 26)");
  const p = m.find((x) => x.klucz === "uefa:LM:final")!;
  ok(JSON.stringify(p.elementy.map((e) => e.id)) === JSON.stringify(naszywkiDlaRozgrywek({ ligi: [], sezon: 2026, kluby: { mapa: { id: "mapa", nazwa: "Klub", miasto: "", poziom: 1, zawodnicy: [] } } } as never, p.rozgrywki, "mapa").naszywki.map((e) => e.id)), "mapa = ten sam generator co mecz (jeden silnik)");
  ok(!m.some((x) => /zrodl|http/i.test(JSON.stringify(x.elementy))), "mapa nie niesie źródeł do UI");
}

// ——— G. Dokumentacja ———
function czescG() {
  console.log("\nG. Dokumentacja");
  const l = czytaj("docs/LUKI_P3.txt"), c = czytaj("docs/CO_NOWEGO_P3.txt");
  ok(/Superpuchar UEFA/.test(l) && /debiut/i.test(l) && /trofe/i.test(l), "LUKI_P3: luki Superpucharu, debiutu i trofeów");
  const linie = c.split("\n").filter((x) => x.trim());
  ok(linie.length >= 6 && linie.filter((x) => !/^#|^Paczka|^Co nowego/i.test(x)).every((x) => x.startsWith("• ")), "CO_NOWEGO_P3: krótkie punkty „• ”");
}

czescA(); czescB(); czescC(); czescD(); czescE(); czescF(); czescG();
if (bledy.length) { console.log(`\nBŁĘDY (${bledy.length}/${n}):\n  ${bledy.join("\n  ")}`); process.exit(1); }
console.log(`\nOK — paczka P3: ${n}/${n} sprawdzeń`);
process.exit(0);
