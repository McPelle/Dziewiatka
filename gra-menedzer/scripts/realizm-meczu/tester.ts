// Tester „Realizm meczu i transmisji” (engine/realizmMeczu): oprawa wg szczebla, pogoda w symulacji na żywo, sędziowie,
// ławka (kartki sztabu), analiza po meczu (heatmapy, xG, skróty), grafika TV. Uruchom:
//   npx tsx scripts/realizm-meczu/tester.ts [oprawa|relacja|pogoda|analiza|determinizm|wszystko] [--mecze N]
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { rozpocznijMeczNaZywo, krokMinuty, type MeczLive } from "../../src/engine/meczNaZywo";
import { startTransmisji } from "../../src/engine/generatorTransmisji";
import { analizaMeczu, oprawaSzczebla, opisOprawy, profilGrafikiTV, planszaSkladu, planszaStatystyk, przebiegXg, stanRealizmu, ustawRealizmMeczu, zapiszAnalize, kartkiSztabuZMeczu } from "../../src/engine/realizmMeczu";
import { szczebelPoziomu } from "../../src/engine/obsadaSedziowska";
import type { StanGry } from "../../src/engine/types";

const tryb = process.argv[2] ?? "wszystko";
const ileM = Number(process.argv[process.argv.indexOf("--mecze") + 1]) || 60;
const s: StanGry = nowaGra("Test");
rozpocznijKariere(s, s.ligi[0].kluby[0]);
const ok = (w: boolean, t: string) => { console.log(`${w ? "✔" : "✘"} ${t}`); if (!w) process.exitCode = 1; };
const ZAKAZANE = /(kurw|chuj|pierdol|jeb|cwel|pedał|żyd|ciot|canal\+|polsat|tvp|eleven|viaplay|ekstraklasa s\.a\.)/i;

function mecz(p: number, i: number, poz?: { kod: string; gole: number; atut: number; wiatr?: boolean }): MeczLive {
  const liga = s.ligi[p - 1];
  const para = liga.terminarz[i % liga.terminarz.length][Math.floor(i / liga.terminarz.length) % liga.terminarz[0].length];
  const m = rozpocznijMeczNaZywo(s, para[0], para[1]);
  m.bezp = { ryzyko: 0, derby: false, widzowie: Math.round(s.kluby[para[0]].pojemnosc * 0.5) };
  startTransmisji(s, m, { widzowie: m.bezp.widzowie });
  if (poz) { const R = stanRealizmu(m); R.pogoda = { kod: poz.kod, nazwa: poz.kod, temp: 10, gole: poz.gole, atut: poz.atut, ...(poz.wiatr ? { wiatr: { zWiatrem1: "dom" as const, sila: 1 } } : {}) }; }
  let k = 0; while (!m.koniec && k++ < 400) krokMinuty(s, m);
  return m;
}
const poziomy = s.ligi.map((l, i) => ({ p: i + 1, sz: szczebelPoziomu(s, i + 1), nazwa: l.nazwa }));

if (tryb === "oprawa" || tryb === "wszystko") {
  console.log("\n══ OPRAWA WG SZCZEBLA ══");
  for (const { p, sz, nazwa } of poziomy) {
    const l = s.ligi[p - 1]; const [d, g] = l.terminarz[0][0];
    const o = oprawaSzczebla(s, { domId: d, goscId: g, poziom: p, widzowie: Math.round(s.kluby[d].pojemnosc * 0.4) });
    console.log(`\n— ${nazwa} (${sz}) · ${s.kluby[d].nazwa}: ${opisOprawy(o)}`);
    console.log(`  trybuny: ${o.trybuny.opis}; widownia: ${o.widownia}; tablica: ${o.tablica}; zmiany: ${o.tablicaZmian}; podający: ${o.podajacy}; foto: ${o.fotoreporterzy}; grafika: ${o.grafika}`);
    for (const t of o.linie) console.log("   " + t);
    ok(!o.linie.some((t) => ZAKAZANE.test(t)), "bez wulgaryzmów i prawdziwych stacji");
    if (sz === "ekstraklasa") ok(o.var && o.techniczny && o.grafika === "pelna" && o.boisko.dl === 105 && o.boisko.szer === 68, "Ekstraklasa: VAR, techniczny, pełna TV, 105×68");
    if (sz === "B") ok(!o.var && !o.techniczny && (o.grafika === "amatorska" || o.grafika === "brak") && o.boisko.dl <= 100 && o.podajacy === 0, "klasa B: bez VAR/technicznego/TV, małe boisko, bez podających");
    ok(o.boisko.dl >= 90 && o.boisko.dl <= 120 && o.boisko.szer >= 45 && o.boisko.szer <= 90, "wymiary w granicach Przepisu 1 (90–120 × 45–90)");
  }
}

if (tryb === "relacja" || tryb === "wszystko") {
  console.log("\n══ RELACJA: POGODA, SĘDZIOWIE, ŁAWKA ══");
  const pog = [{ kod: "deszcz", gole: 0.9, atut: 0.97 }, { kod: "snieg", gole: 0.8, atut: 0.9 }, { kod: "mgla", gole: 0.88, atut: 0.88 }, { kod: "wiatr", gole: 0.94, atut: 0.98, wiatr: true }, { kod: "upal", gole: 0.92, atut: 0.97 }];
  for (const [j, { p, nazwa }] of poziomy.filter((_, i) => [0, 2, 5, s.ligi.length - 1].includes(i)).entries()) {
    const m = mecz(p, j * 3 + 1, pog[j % pog.length]);
    const R = m.realizm!;
    const moje = m.komentarz.filter((c) => /^(📐|📺|💻|📱|📻|📝|🧑‍⚖️|⚽ Za|⚽ Pod|⚽ Zap|🖥|🔢|🗂|🌧|❄️|🌫|🌬|🌊|🥶|🥵|💦|🚩|🗣|🟨 Sędzia|🟥 (Czerw|Druga)|🙌|🧥|🪑|📺 Krótka)/u.test(c.tekst)).reverse();
    console.log(`\n— ${nazwa}: ${s.kluby[m.dom.klubId].nazwa} ${m.gd}:${m.gg} ${s.kluby[m.gosc.klubId].nazwa} (pogoda: ${R.pogoda?.kod})`);
    for (const c of moje) console.log(`  ${c.min.padStart(5)} ${c.tekst}`);
    console.log(`  kartki sztabu: ${R.kartkiSztabu.map((k) => `${k.min}' ${k.typ} ${k.kto}`).join(", ") || "brak"}`);
    ok(!moje.some((c) => ZAKAZANE.test(c.tekst)), "teksty czyste");
  }
}

if (tryb === "pogoda" || tryb === "wszystko") {
  console.log(`\n══ WPŁYW POGODY NA SYMULACJĘ (Ekstraklasa, ${ileM} meczów na wariant) ══`);
  const srednia = (poz?: Parameters<typeof mecz>[2], wl = true) => { ustawRealizmMeczu(wl); let g = 0, dom = 0, xg = 0; for (let i = 0; i < ileM; i++) { const m = mecz(1, i, poz); g += m.gd + m.gg; dom += m.gd; xg += m.staty.xg[0] + m.staty.xg[1]; } ustawRealizmMeczu(true); return { g: g / ileM, dom: dom / ileM, xg: xg / ileM }; };
  const baza = srednia(undefined, false), slonce = srednia({ kod: "slonce", gole: 1, atut: 1 }), snieg = srednia({ kod: "snieg", gole: 0.8, atut: 0.9 }), wiatr = srednia({ kod: "sztorm", gole: 0.8, atut: 0.92, wiatr: true });
  const f = (x: { g: number; dom: number; xg: number }) => `gole ${x.g.toFixed(2)} (gosp. ${x.dom.toFixed(2)}), xG ${x.xg.toFixed(2)}`;
  console.log(`  bez modułu: ${f(baza)}\n  słońce:     ${f(slonce)}\n  śnieżyca:   ${f(snieg)}\n  wichura:    ${f(wiatr)}`);
  ok(snieg.g < slonce.g, "śnieżyca: mniej goli niż przy słońcu");
}

if (tryb === "analiza" || tryb === "wszystko") {
  console.log("\n══ ANALIZA PO MECZU ══");
  const m = mecz(1, 5);
  const a = analizaMeczu(s, m);
  const rozmiar = JSON.stringify(a).length;
  console.log(`  ${s.kluby[m.dom.klubId].nazwa} ${m.gd}:${m.gg} ${s.kluby[m.gosc.klubId].nazwa} — strzałów ${a.strzaly.length}, xG ${a.xg.join(" : ")}, heatmap zawodników ${Object.keys(a.cieploZaw).length}, skrótów ${a.skroty.length}, rozmiar zapisu ${rozmiar} B`);
  for (const k of a.skroty) console.log(`   ${k.min.padStart(5)} [${k.typ}] ${k.tytul}: ${k.tekst.slice(0, 110)}`);
  const top = Object.entries(a.kontakty).sort((x, y) => y[1] - x[1])[0];
  if (top) { const h = a.cieploZaw[top[0]]; console.log(`  heatmapa ${s.zawodnicy[top[0]]?.nazwisko} (6×4):`); for (let r = 0; r < 4; r++) console.log("   " + h.slice(r * 6, r * 6 + 6).map((v) => " .:-=+*#%@"[Math.min(9, Math.floor(v / 10))]).join(" ")); }
  const px = przebiegXg(a); console.log(`  przebieg xG: ${px.length} punktów, koniec ${px[px.length - 1].map((v) => v.toFixed?.(2)).join(" / ")}`);
  ok(a.strzaly.every((x) => x.min >= 0 && x.min <= 125), "każdy strzał ma minutę");
  ok(a.strzaly.filter((x) => x.kto).length >= a.strzaly.length * 0.7, "≥70% strzałów ma wykonawcę");
  ok(Math.abs(a.strzaly.filter((x) => x.gol).length - (m.gd + m.gg)) <= 1, "gole na mapie strzałów = wynik (±samobój)");
  ok(rozmiar < 12000, "analiza mieści się w 12 KB");
  zapiszAnalize(s, m, "test");
  const w = { dom: m.dom.klubId, gosc: m.gosc.klubId, gd: m.gd, gg: m.gg };
  ok(Array.isArray(kartkiSztabuZMeczu(s, w)), "generator dyscypliny widzi kartki sztabu z obejrzanego meczu");
  ok(kartkiSztabuZMeczu(s, { ...w, gd: w.gd + 7 }) === undefined, "mecz nieoglądany → los jak dotąd");
  const prof = profilGrafikiTV("pelna", "Murawa Sport", true);
  const pl = planszaSkladu(s, m, "dom");
  console.log(`  plansza: ${pl.klub} (${pl.formacja}) — ${pl.xi.map((z) => `${z.nr} ${z.nazwisko}${z.kapitan ? " (K)" : ""}`).join(", ")}; trener ${pl.trener}`);
  console.log(`  statystyki TV: ${planszaStatystyk(m, prof).map((r) => r.join(" ")).join(" | ")}`);
  ok(pl.xi.length === 11, "plansza składu: 11 nazwisk");
}

if (tryb === "determinizm" || tryb === "wszystko") {
  console.log("\n══ DETERMINIZM OPRAWY I POGODY ══");
  const l = s.ligi[5]; const [d, g] = l.terminarz[1][1];
  const a = JSON.stringify(oprawaSzczebla(s, { domId: d, goscId: g, poziom: 6 })), b = JSON.stringify(oprawaSzczebla(s, { domId: d, goscId: g, poziom: 6 }));
  ok(a === b, "oprawa deterministyczna");
}
