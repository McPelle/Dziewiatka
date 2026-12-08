// Tester „Oprawa rozgrywek” (engine/realizmMeczu/oprawaRozgrywek): KAŻDE rozgrywki w grze dostają własną oprawę transmisji —
// wszystkie ligi wszystkich ścieżek 16 województw (Ekstraklasa … klasa C, każda grupa), STS Puchar Polski (każda runda),
// STS Superpuchar, puchary 16 ZPN (każda runda etapu wojewódzkiego i każdy okręg/podokręg etapu I), superpuchary ZPN,
// LM/LE/LK (eliminacje, play-off, faza ligowa, pucharowa, finał). Sprawdza: emblemat, barwy nie-domyślne, kontrast,
// nazwy bez prawdziwych stacji i źródeł, realia (realizacja, VAR, młodzieżowiec, dogrywka/karne) na żywych meczach.
//   npx tsx scripts/oprawa-rozgrywek/tester.ts [wszystko|katalog|mecze|kadry] [--lista]
import { SCIEZKI } from "../../src/data/sciezki";
import { ZPN } from "../../src/engine/zpn";
import { PP_ZPN } from "../../src/engine/ppZpn";
import { NAZWY_GLOWNY } from "../../src/engine/puchar";
import { nowaGra, wymogMlodziezowca } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { rozpocznijMeczNaZywo, krokMinuty } from "../../src/engine/meczNaZywo";
import { szczebelLigi } from "../../src/engine/obsadaSedziowska";
import { wczytajPrzynaleznosc } from "../../src/data/przynaleznosc";
import { kontrast, zpnLigi, oprawaRozgrywek, stanBelki, planszaOtwarcia, tabelaNaZywo, pasekKolejki, tozsamoscLigi, tozsamoscPucharuOkregowego, tozsamoscPucharuPolski, tozsamoscPucharuZpn, tozsamoscSuperpucharu, tozsamoscUefa, type TozsamoscRozgrywek } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import { reprZEdycji, ustawKontekstReprezentacji } from "../../src/engine/generatorNaszywek";
import { logoEdycjiSwiata } from "../../src/engine/naszywkiReprezentacji";
import type { RundaPPOprawy } from "../../src/engine/realizmMeczu/oprawaRozgrywek/tozsamosc";

const tryb = process.argv[2] ?? "wszystko";
const lista = process.argv.includes("--lista");
let bledy = 0, ok = 0;
const spr = (w: boolean, t: string) => { if (w) ok++; else { bledy++; console.log(`✘ ${t}`); } };
const ZAKAZANE = /(canal\s*\+|polsat|\btvp\b|eleven|viaplay|\btvn\b|betclic tv|sport\.tvp|youtube|facebook|https?:|www\.|źródło|wikipedia|90minut|regiowyniki|łączy nas piłka)/i;

function sprawdzTozsamosc(t: TozsamoscRozgrywek, gdzie: string) {
  spr(!!t.nazwa && !!t.krotka, `${gdzie}: nazwa`);
  spr(!!t.plikLogo, `${gdzie}: brak emblematu (${t.logo?.nazwa})`);
  spr(t.zrodloBarw !== "domyslna", `${gdzie}: barwy domyślne`);
  const P = t.paleta;
  spr(kontrast(P.tekst, P.tlo) >= 4.5, `${gdzie}: kontrast tekstu ${kontrast(P.tekst, P.tlo).toFixed(2)}`);
  spr(kontrast(P.akcent, P.tlo) >= 2.9, `${gdzie}: kontrast akcentu ${kontrast(P.akcent, P.tlo).toFixed(2)} (${P.akcent} na ${P.tlo})`);
  spr(kontrast(P.wynikTekst, P.wynikTlo) >= 3, `${gdzie}: kontrast wyniku ${kontrast(P.wynikTekst, P.wynikTlo).toFixed(2)}`);
  spr(kontrast(P.zegarTekst, P.zegarTlo) >= 3, `${gdzie}: kontrast zegara ${kontrast(P.zegarTekst, P.zegarTlo).toFixed(2)}`);
  spr(!ZAKAZANE.test(`${t.nazwa} ${t.krotka} ${t.znak ?? ""} ${t.motyw ?? ""} ${t.organizator}`), `${gdzie}: zakazane słowo w tekstach`);
}

const katalog: TozsamoscRozgrywek[] = [];
if (tryb === "wszystko" || tryb === "katalog") {
  console.log("══ KATALOG ROZGRYWEK ══");
  // ligi: każda nazwa z każdej ścieżki (ten sam szczebel w różnych województwach — różne nazwy, różne grupy)
  const ligi = new Map<string, number>();
  for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => { if (!ligi.has(l.nazwa)) ligi.set(l.nazwa, i + 1); });
  const woj = new Set<string>();
  for (const [n, p] of ligi) for (const t of zpnLigi(n) || p <= 4 ? [tozsamoscLigi(n, p)] : Object.values(ZPN).map((z) => tozsamoscLigi(n, p, false, z))) { katalog.push(t); sprawdzTozsamosc(t, n); if (t.zpn) woj.add(t.zpn); if (lista) console.log(`  ${t.klucz} → ${t.nazwa} [${t.znak ?? ""}] ${t.plikLogo} ${t.zrodloBarw} ${t.paleta.tlo}/${t.paleta.akcent} ${t.styl.ksztalt}`); }
  spr(woj.size === 16, `ligi wojewódzkie z 16 ZPN (jest ${woj.size})`);
  // STS PP — każda runda
  for (const r of ["wstepna", "1/32", "1/16", "1/8", "1/4", "1/2", "final"] as RundaPPOprawy[]) { const t = tozsamoscPucharuPolski(r); katalog.push(t); sprawdzTozsamosc(t, `STS PP ${r}`); }
  spr(tozsamoscPucharuPolski("final").uroczystosc === 3 && tozsamoscPucharuPolski("final").styl.faktura === "zloto", "finał STS PP najbardziej uroczysty (złota oprawa)");
  katalog.push(tozsamoscSuperpucharu()); sprawdzTozsamosc(katalog[katalog.length - 1], "STS Superpuchar");
  // puchary 16 ZPN: rundy etapu wojewódzkiego + okręgi etapu I + superpuchar ZPN
  for (const z of Object.values(ZPN)) {
    const reg = PP_ZPN[z.kod]; spr(!!reg, `${z.kod}: regulamin PP ZPN`);
    for (const r of reg?.rundyII ?? ["Finał"]) { const t = tozsamoscPucharuZpn(z, r); katalog.push(t); sprawdzTozsamosc(t, `${z.kod} ${r}`); }
    const okregi = Object.keys(reg?.kwoty ?? {}).length ? Object.keys(reg!.kwoty!) : z.okregi;
    for (const o of okregi) { const t = tozsamoscPucharuOkregowego(z, o, reg?.nazwaEtapuI ?? "etap podokręgowy"); katalog.push(t); sprawdzTozsamosc(t, `${z.kod} okręg ${o}`); }
    const sp = tozsamoscSuperpucharu(z); katalog.push(sp); sprawdzTozsamosc(sp, `${z.kod} superpuchar`);
  }
  for (const u of ["LM", "LE", "LK"] as const) for (const f of ["eliminacje", "playoff", "ligowa", "pucharowa", "final"] as const) { const t = tozsamoscUefa(u, f); katalog.push(t); sprawdzTozsamosc(t, `${u} ${f}`); }
  // unikalność: klucz i „wygląd” (emblemat + barwy + kształt + znak + nazwa)
  const klucze = new Set(katalog.map((t) => t.klucz));
  spr(klucze.size === katalog.length, `klucze unikalne (${klucze.size}/${katalog.length})`);
  const wyglad = (t: TozsamoscRozgrywek) => [t.plikLogo, t.paleta.tlo, t.paleta.akcent, t.styl.ksztalt, t.styl.faktura, t.znak, t.nazwa].join("|");
  const w = new Set(katalog.map(wyglad));
  spr(w.size === katalog.length, `każde rozgrywki mają odrębny wygląd (${w.size}/${katalog.length})`);
  const dom = katalog.filter((t) => t.zrodloBarw === "domyslna").length;
  const zr = katalog.reduce<Record<string, number>>((a, t) => ((a[t.zrodloBarw] = (a[t.zrodloBarw] ?? 0) + 1), a), {});
  console.log(`Rozgrywek z oprawą: ${katalog.length} (ligi ${ligi.size}, STS PP 7 rund, Superpuchar, puchary ZPN ${katalog.filter((t) => t.rodzaj === "pucharZPN").length} rund, okręgowe ${katalog.filter((t) => t.rodzaj === "pucharOkregowy").length}, superpuchary ZPN ${katalog.filter((t) => t.rodzaj === "superpucharZPN").length}, UEFA 15).`);
  console.log(`Źródła barw: ${Object.entries(zr).map(([k, v]) => `${k} ${v}`).join(", ")}. Z oprawą domyślną: ${dom}.`);
  console.log(`Emblematy: ${new Set(katalog.map((t) => t.plikLogo)).size} różnych plików; kształty belki: ${[...new Set(katalog.map((t) => t.styl.ksztalt))].join(", ")}.`);
  spr(dom === 0, "żadne rozgrywki nie zostały z oprawą domyślną");
  // przykłady do przeczytania
  for (const n of ["PKO BP Ekstraklasa", "Betclic 1. Liga", "Betclic 2. Liga", "IV liga śląska", "IV liga mazowiecka", "Klasa B (Bochnia)", "Klasa C — śląska (Zabrze)"]) { const t = katalog.find((x) => x.klucz === `liga:${n}`); if (t) console.log(`  • ${t.nazwa} [${t.znak ?? "—"}] · emblemat ${t.plikLogo} · ${t.paleta.tlo}/${t.paleta.akcent} · ${t.styl.ksztalt}/${t.styl.faktura}/${t.styl.wejscie}`); }
}

async function mecze() {
  console.log("\n══ MECZE NA ŻYWO (16 województw) ══");
  await wczytajPrzynaleznosc().catch(() => {});
  const wojSc = new Map<string, (typeof SCIEZKI)[number]>();
  for (const sc of SCIEZKI) { const k = sc.nazwa.split(/\s+—\s+|\s+\(/)[0]; if (!wojSc.has(k) && !/Losowy/i.test(sc.nazwa)) wojSc.set(k, sc); }
  for (const [woj, sc] of wojSc) {
    const s = nowaGra("Test", sc); rozpocznijKariere(s, s.ligi[s.ligi.length - 1].kluby[0]);
    const lin: string[] = [];
    for (const l of s.ligi) {
      if (!l.terminarz[0]?.[0]) continue;
      const [d, g] = l.terminarz[0][0]; const m = rozpocznijMeczNaZywo(s, d, g);
      const o = oprawaRozgrywek(s, m); const sz = szczebelLigi(l.nazwa, l.poziom);
      const gdzie = `${woj} · ${l.nazwa}`;
      spr(o.klucz.split("@")[0] === `liga:${l.nazwa}`, `${gdzie}: rozpoznanie ligi (${o.klucz})`);
      spr(!!o.plikLogo && o.zrodloBarw !== "domyslna", `${gdzie}: emblemat i barwy`);
      if (sz === "ekstraklasa") spr(o.realizacja === "tv" && o.zasady.var && o.zasady.techniczny && o.elementy.tabelaNaZywo && o.elementy.statystykiXg, `${gdzie}: pełna TV, VAR, tabela, xG`);
      if (sz === "1liga") spr(o.realizacja === "tv_lekka" && o.zasady.var, `${gdzie}: każdy mecz transmitowany, VAR`);
      if (sz === "2liga") spr(o.realizacja === "tv_lekka" && !o.zasady.var && o.zasady.techniczny, `${gdzie}: transmisja, bez VAR, techniczny`);
      if (sz === "3liga") spr(o.realizacja === "stream_klub" && !o.zasady.var && !o.zasady.techniczny, `${gdzie}: stream klubowy, bez VAR`);
      if (sz === "4liga") spr(o.realizacja === "stream_klub" || o.realizacja === "stream_zpn", `${gdzie}: stream klubu/ZPN`);
      if (sz === "A" || sz === "B" || sz === "C") spr(o.realizacja === "telefon" && !o.zasady.var && o.stylBelki.ksztalt === "rec", `${gdzie}: nagranie telefonem`);
      spr(o.zasady.mlodziezowcy === wymogMlodziezowca(l.poziom, s.sciezka, l.nazwa), `${gdzie}: wymóg młodzieżowca zgodny z regulaminem`);
      spr(o.zasady.var === m.var, `${gdzie}: VAR zgodny z silnikiem meczu`);
      if (l.poziom <= 4) spr(o.zasady.zmiany === "5 zmian w maks. 3 przerwach", `${gdzie}: zmiany szczebla centralnego (${o.zasady.zmiany})`);
      for (let i = 0; i < 50; i++) krokMinuty(s, m);
      const b = stanBelki(m); spr(/^\d+'$|PRZERWA/.test(b.zegar), `${gdzie}: zegar „${b.zegar}”`);
      const p = planszaOtwarcia(s, m, o); spr(!!p.stadion && !ZAKAZANE.test(JSON.stringify(p)), `${gdzie}: plansza otwierająca ${JSON.stringify(p)}`);
      if (o.elementy.tabelaNaZywo) spr(!!tabelaNaZywo(s, m)?.wiersze.length, `${gdzie}: tabela na żywo`);
      if (o.elementy.pasekKolejki) spr(!!pasekKolejki(s, m), `${gdzie}: pasek kolejki`);
      spr(JSON.stringify(oprawaRozgrywek(s, m)) === JSON.stringify(oprawaRozgrywek(s, m)), `${gdzie}: determinizm`);
      lin.push(`${o.nazwa} → ${o.realizacja}${o.zasady.var ? " +VAR" : ""}${o.zasady.mlodziezowcy ? ` MŁ${o.zasady.mlodziezowcy}` : ""}`);
    }
    console.log(`${woj}: ${lin.join(" | ")}`);
  }
  // puchary przez dispatcher (nazwy rund jak w grze)
  const s = nowaGra("Test"); rozpocznijKariere(s, s.ligi[0].kluby[0]);
  const [d, g] = [s.ligi[0].kluby[0], s.ligi[0].kluby[1]];
  const mecz = (nazwa: string, x: object = {}) => { const m = rozpocznijMeczNaZywo(s, d, g); delete (m as { var?: boolean }).var; m.puchar = { nazwa, dogrywka: true, ...x }; return { m, o: oprawaRozgrywek(s, m) }; };
  for (const [i, r] of NAZWY_GLOWNY.entries()) {
    const { o } = mecz(`STS Puchar Polski — ${r}`, { dogrywka: true });
    const ocz = ["pp:wstepna", "pp:1/32", "pp:1/16", "pp:1/8", "pp:1/4", "pp:1/2", "pp:final"][i];
    spr(o.klucz === ocz, `STS PP „${r}” → ${o.klucz} (oczekiwano ${ocz})`);
    spr(o.zasady.var === (i > 0), `STS PP ${r}: VAR ${o.zasady.var ? "jest" : "brak"} (Konwencja: od 1/32)`);
    spr(o.zasady.dogrywka && o.zasady.karne, `STS PP ${r}: dogrywka i karne`);
  }
  { const { o } = mecz("Superpuchar Polski", { dogrywka: false }); spr(o.klucz === "sp" && !o.zasady.dogrywka && o.zasady.karne && o.zasady.var, "STS Superpuchar: od razu karne, VAR"); }
  for (const [n, k, varOk] of [["Liga Mistrzów — 2. runda eliminacji", "LM:eliminacje", true], ["Liga Mistrzów — Runda play-off eliminacji", "LM:playoff", true], ["Liga Mistrzów — Faza ligowa", "LM:ligowa", true], ["Liga Europy — 1/8 finału", "LE:pucharowa", true], ["Liga Konferencji — 2. runda eliminacji", "LK:eliminacje", false], ["Liga Konferencji — Runda play-off eliminacji", "LK:playoff", true], ["Liga Mistrzów — FINAŁ", "LM:final", true]] as const) {
    const { o } = mecz(n, n.includes("Faza ligowa") ? { dogrywka: false } : n.includes("FINAŁ") ? {} : { bilans: { d: 1, g: 1 } });
    spr(o.klucz === k, `UEFA „${n}” → ${o.klucz}`); spr(o.zasady.var === varOk, `UEFA ${k}: VAR ${o.zasady.var}`);
    if (k.endsWith("ligowa")) spr(!o.zasady.karne && !o.zasady.dogrywka, `${k}: remis bez dogrywki`);
  }
  const zpnS = nowaGra("Test", SCIEZKI.find((x) => /^Śląskie/.test(x.nazwa))); rozpocznijKariere(zpnS, zpnS.ligi[5].kluby[0]);
  const [zd, zg] = zpnS.ligi[5].kluby;
  for (const [n, k] of [["Puchar Polski (ZPN) — Półfinał Pucharu Polski Śląskiego ZPN", "ppzpn:SLA:woj:półfinał"], ["Puchar Polski (ZPN) — I runda — etap podokręgowy, Tychy", "ppzpn:SLA:okreg:tychy"]] as const) {
    const m = rozpocznijMeczNaZywo(zpnS, zd, zg); m.puchar = { nazwa: n, dogrywka: false }; const o = oprawaRozgrywek(zpnS, m);
    spr(o.klucz === k, `PP ZPN „${n}” → ${o.klucz}`); spr(/Poltent/.test(o.nazwa), `PP Śl. ZPN ze sponsorem (${o.nazwa})`); spr(!o.zasady.var, `${k}: bez VAR`); spr(o.zasady.karne && !o.zasady.dogrywka, `${k}: od razu karne (regulamin)`);
    console.log(`  ${o.nazwa} · ${o.faza} · ${o.realizacja} · ${o.realizator}`);
  }
}

// ——— mecze kadr (świat reprezentacji „Obejrzyj”): belka z logo EDYCJI turnieju, nie emblemat ligi podmienionych klubów ———
function kadry() {
  console.log("\n══ MECZE KADR (logo edycji na belce) ══");
  const E: [{ id: string; def: string; skrot: string; konf: string; kat: string; rok: number; nazwa: string; gosp?: string[] }, string, boolean][] = [
    [{ id: "euro2028", def: "turniej", skrot: "EURO 2028", konf: "UEFA", kat: "A", rok: 2028, nazwa: "EURO 2028", gosp: ["ENG", "IRL", "SCO", "WAL"] }, "Grupa B — 2. kolejka", true],
    [{ id: "elms2030", def: "el", skrot: "el. MŚ 2030", konf: "UEFA", kat: "A", rok: 2030, nazwa: "Eliminacje MŚ 2030" }, "Grupa G — 5. kolejka", true],
    [{ id: "ms2030", def: "turniej", skrot: "MŚ 2030", konf: "FIFA", kat: "A", rok: 2030, nazwa: "Mistrzostwa Świata 2030", gosp: ["ESP", "POR", "MAR"] }, "Finał", true],
    [{ id: "ln2026", def: "ln", skrot: "Liga Narodów", konf: "UEFA", kat: "A", rok: 2027, nazwa: "Liga Narodów UEFA 2026/27" }, "Dywizja A, grupa 1 — 3. kolejka", true],
    [{ id: "copa2028", def: "turniej", skrot: "Copa América", konf: "CONMEBOL", kat: "A", rok: 2028, nazwa: "Copa América 2028" }, "Grupa A — 1. kolejka", true],
    [{ id: "u21_2027", def: "turniej", skrot: "ME U-21 2027", konf: "UEFA", kat: "U21", rok: 2027, nazwa: "ME U-21 2027", gosp: ["SVK"] }, "Półfinał", true],
    [{ id: "tow2026", def: "tow", skrot: "", konf: "UEFA", kat: "A", rok: 2026, nazwa: "Mecze towarzyskie" }, "towarzyski", false],
  ];
  const logaWidziane = new Set<string>();
  for (const [e, f, maLogo] of E) {
    const w = nowaGra("Test"); const [a, b] = w.ligi[0].kluby; rozpocznijKariere(w, a);
    const r = reprZEdycji(e, f); const o0 = logoEdycjiSwiata(w, e, r.repr, r.skrot, r.konf);
    ustawKontekstReprezentacji(w, { repr: r.repr, skrot: r.skrot, konf: r.konf, kat: e.kat, rok: e.rok, nazwa: `${e.nazwa} — ${f}`, kraje: { [a]: "POL", [b]: "ESP" }, edycja: e, logo: o0 ? { uri: o0.uri, prop: o0.prop } : undefined });
    const m = rozpocznijMeczNaZywo(w, a, b); if (/fina/i.test(f)) m.puchar = { nazwa: `${e.nazwa} — ${f}`, dogrywka: true };
    const o = oprawaRozgrywek(w, m);
    spr(o.rodzaj === "reprezentacja", `${e.nazwa}: oprawa „${o.rodzaj}” zamiast reprezentacji`);
    spr(!/Ekstraklasa|Betclic/i.test(`${o.nazwa} ${o.krotka} ${o.znak}`) && !o.logo, `${e.nazwa}: belka z ligą podmienionych klubów (${o.nazwa})`);
    if (maLogo) { spr(!!o.logoObraz?.uri.startsWith("data:image/svg+xml"), `${e.nazwa}: brak logo edycji na belce`); if (o.logoObraz) { spr(!logaWidziane.has(o.logoObraz.uri), `${e.nazwa}: to samo logo co inna edycja`); logaWidziane.add(o.logoObraz.uri); } }
    spr(o.realizacja === "tv", `${e.nazwa}: realizacja ${o.realizacja}`);
    spr(o.zasady.var === (e.def !== "tow" && (e.kat === "A" || /U-21/.test(e.skrot))), `${e.nazwa}: VAR ${o.zasady.var}`);
    sprawdzTozsamosc({ ...o, plikLogo: o.logoObraz ? "logo-edycji" : maLogo ? undefined : "brak-logo-towarzyski" }, `kadry ${e.nazwa}`);
    console.log(`  ${o.nazwa.padEnd(28)} · ${o.znak} · ${o.organizator} · logo ${o.logoObraz ? "edycji" : "—"} · VAR ${o.zasady.var ? "tak" : "nie"}`);
  }
  // bez kontekstu świata (kadry PZPN): logo z rozgrywek PZPN
  const w = nowaGra("Test"); const [a, b] = w.ligi[0].kluby; rozpocznijKariere(w, a);
  ustawKontekstReprezentacji(w, { repr: "eliminacjeMS", kat: "A", rok: 2030, nazwa: "Eliminacje MŚ — grupa G", kraje: { [a]: "POL", [b]: "NED" } });
  const o = oprawaRozgrywek(w, rozpocznijMeczNaZywo(w, a, b)); spr(!!o.logoObraz, "kadra PZPN (bez edycji świata): brak logo rozgrywek");
}

(async () => {
if (tryb === "wszystko" || tryb === "kadry") kadry();
if (tryb === "wszystko" || tryb === "mecze") await mecze();
console.log(`\n${bledy ? "✘" : "✔"} ${ok} sprawdzeń OK, ${bledy} błędów`);
if (bledy) process.exitCode = 1;
})();
