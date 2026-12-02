// Tester generatora transmisji: rozgrywa mecze na żywo na różnych szczeblach i drukuje relację (dwa głosy),
// studio przed i po meczu, nagłówki oraz statystykę powtórzeń fraz (w meczu i między meczami).
// Uruchom: npx tsx scripts/transmisja/test.ts [poziom=1,4,5,7,8] [meczów=2] [--cicho]
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { rozpocznijMeczNaZywo, krokMinuty, dograjDoKonca } from "../../src/engine/meczNaZywo";
import { jestDerby } from "../../src/engine/derby";
import { krokTransmisji, podpisGlosu, startTransmisji } from "../../src/engine/generatorTransmisji";

const poziomy = (process.argv[2] ?? "1,4,5,7,8").split(",").map(Number);
const ile = Number(process.argv[3] ?? 2);
const cicho = process.argv.includes("--cicho");
const POGODY = ["deszcz", "slonce", "mgla", "snieg", "wiatr", "upal", "mroz", "pochmurno"];
const s = nowaGra("Test");
rozpocznijKariere(s, s.ligi[0].kluby[0]);
const wszystkie: string[] = [];
const poMediach: Record<string, Set<string>> = {}; let kolejne = 0, liczKolejne = 0;
let n = 0;
for (const p of poziomy) {
  const liga = s.ligi[p - 1]; if (!liga) continue;
  for (let i = 0; i < ile; i++) {
    const [d, g] = liga.terminarz[i % liga.terminarz.length][i % liga.terminarz[0].length];
    const m = rozpocznijMeczNaZywo(s, d, g);
    const kd = s.kluby[d];
    const t = startTransmisji(s, m, { pogoda: POGODY[n++ % POGODY.length], widzowie: Math.round(kd.pojemnosc * (0.2 + 0.7 * ((n * 37) % 10) / 10)), derby: jestDerby(s, d, g), godz: "17:30", noc: n % 2 === 0 });
    let k = 0;
    while (!m.koniec && k++ < 200) { if (i === 1 && m.min === 60) { dograjDoKonca(s, m); } else krokMinuty(s, m); krokTransmisji(s, m); }
    const ek = t.ekipa;
    const linie = [...t.linie].reverse();
    wszystkie.push(...linie.map((l) => l.tekst));
    { const poprz = poMediach[ek.medium]; const teraz = new Set(linie.map((l) => l.tekst)); if (poprz) { const pw = [...teraz].filter((x) => poprz.has(x)); kolejne += pw.length; if (process.env.DEBUG) for (const x of pw) console.log("  ↺ [" + ek.medium + "] " + x); liczKolejne += teraz.size; } poMediach[ek.medium] = teraz; }
    if (cicho) continue;
    console.log(`\n══════ ${liga.nazwa}: ${kd.nazwa} – ${s.kluby[g].nazwa} ${m.gd}:${m.gg} ══════`);
    console.log(`Medium: ${ek.medium} | ${ek.stacja} (${ek.format})`);
    console.log(`Głos 1: ${ek.s.imie} ${ek.s.nazwisko} — ${ek.s.rola}, ${ek.s.charakter} | Głos 2: ${ek.e.imie} ${ek.e.nazwisko} — ${ek.e.rola}, ${ek.e.charakter}`);
    console.log("— STUDIO PRZED —"); for (const x of t.przed!.zapowiedz) console.log("  " + x);
    for (const sk of t.przed!.sklady) console.log(`  ${sk.klub} (${sk.formacja}): ${sk.xi.join(", ")}${sk.uwagi.length ? " | " + sk.uwagi.join("; ") : ""}`);
    console.log("  Klucz: " + t.przed!.klucz.join(" / ")); console.log("  " + t.przed!.typ);
    console.log("— RELACJA —"); for (const l of linie) console.log(`  ${l.min.padStart(4)} ${podpisGlosu(ek, l.kto)}: ${l.tekst}`);
    console.log("— STUDIO PO —");
    console.log("  " + (t.po?.zawodnikMeczu?.tekst ?? "-"));
    for (const a of t.po?.analiza ?? []) console.log("  • " + a);
    console.log("  Oceny top3: " + (t.po?.oceny ?? []).slice(0, 3).map((o) => `${o.nazwisko} ${o.ocena}`).join(", "));
    console.log("  Nagłówki:"); for (const h of t.po?.naglowki ?? []) console.log("   ▸ " + h);
  }
}
const licz = new Map<string, number>(); for (const x of wszystkie) licz.set(x, (licz.get(x) ?? 0) + 1);
const powt = [...licz.entries()].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]);
console.log(`\nLinii: ${wszystkie.length}, unikalnych: ${licz.size}, powtórzonych zdań (między meczami): ${powt.length}`);
for (const [x, c] of powt.slice(0, 12)) console.log(`  ${c}× ${x}`);
console.log(`Zdania powtórzone względem poprzedniego meczu w tym samym medium: ${kolejne} z ${liczKolejne} (${liczKolejne ? (100 * kolejne / liczKolejne).toFixed(1) : 0}%)`);
console.log(`Pamięć fraz: ${s.transmisja?.ostatnie.length} kluczy, meczów: ${s.transmisja?.mecze}`);
