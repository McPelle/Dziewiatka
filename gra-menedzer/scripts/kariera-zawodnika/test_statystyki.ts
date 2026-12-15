// Statystyki kariery zawodnika z jednego źródła (statystykiLigowe + ligaJuniorow) — porównanie z dziennikiem meczów KZ.
//   npx tsx scripts/kariera-zawodnika/test_statystyki.ts [--dni 200]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika, statystykiSezonu, statystykiKariery, ostatnieMecze } from "../../src/engine/karieraZawodnika";
const argv = process.argv.slice(2); const DNI = Number(argv[argv.indexOf("--dni") + 1]) || 200;
let bledy = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
for (const [sc, start, pozS] of [["krakow-i", "amator", "NAP"], ["pomorskie-gdansk", "akademiaU17", "SP"]] as const) {
  ustawZiarno(9100);
  const s = swiatDlaKreatora(sc); const kl = klubyStartowe(s, start);
  const k = start === "amator" ? kl[0] : kl[Math.floor(kl.length / 3)];
  const rok = s.sezon - (start === "amator" ? 19 : 15);
  stworzKariereZawodnika(s, { imie: "Stanisław", nazwisko: "Licznikowy", dataUr: `01.03.${rok}`, pozS, noga: "prawa", wzrost: 180, start, klubId: k.klubId });
  for (let i = 0; i < DNI && !s.koniecSezonu; i++) dalejDzienZawodnika(s);
  const sez = statystykiSezonu(s).suma, kar = statystykiKariery(s).suma;
  const log = ostatnieMecze(s, 500).filter((m) => m.sezon === s.sezon && m.minuty > 0);
  const lg = { mecze: log.length, gole: log.reduce((a, m) => a + m.gole, 0) };
  console.log(`   ${sc}/${start}: wspólne liczniki sezonu ${sez.mecze} m., ${sez.minuty} min, ${sez.gole} g., ${sez.asysty} as., śr. ${sez.srNota ?? "—"} · dziennik meczów KZ: ${lg.mecze} m., ${lg.gole} g.`);
  ok(sez.mecze >= lg.mecze - 1 && sez.gole >= lg.gole - 1, `${start}: liczby z jednego źródła pokrywają mecze z dziennika (wspólne liczą też mecze spoza haka dnia)`);
  ok(kar.mecze >= sez.mecze, `${start}: kariera ≥ sezon`);
}
if (bledy) process.exit(1); console.log("\nOK — statystyki zawodnika z jednego źródła");
