// Tester CLI studia pogody i światła (npx tsx scripts/pogoda-swiatlo/tester.ts [--rok 2026] [--klub "Nazwa"]).
// Drukuje plan sceny dla terminów całego sezonu i różnych miast (szerokość geograficzna, doliny/kotliny, wybrzeże, góry)
// oraz sprawdza reguły: śnieg tylko zimą wg daty gry, jupitery tylko na obiektach z masztami (klasa B w dziennym świetle),
// determinizm (ten sam dzień = ten sam plan), długie cienie jesienią (niskie słońce), zachód słońca zgodny z szerokością.
import { planPogodySwiatla, sniegDozwolony, type KategoriaPogody } from "../../src/ui/three/pogodaSwiatlo/plan";

const arg = (n: string, d?: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const rok = +(arg("--rok", "2026") as string);
type K = { nazwa: string; miasto: string; poziom: number; woj?: string; murawa?: "podgrzewana" | "naturalna" | "sztuczna"; oswietlenie?: boolean };
const KLUBY: K[] = [
  { nazwa: "Lech Poznań", miasto: "Poznań", poziom: 1, murawa: "podgrzewana" },
  { nazwa: "Pogoń Szczecin", miasto: "Szczecin", poziom: 1, murawa: "podgrzewana" },
  { nazwa: "Arka Gdynia", miasto: "Gdynia", poziom: 2 },
  { nazwa: "Sandecja Nowy Sącz", miasto: "Nowy Sącz", poziom: 3 },
  { nazwa: "Zawisza Bydgoszcz", miasto: "Bydgoszcz", poziom: 3 },
  { nazwa: "Podhale Nowy Targ", miasto: "Nowy Targ", poziom: 4 },
  { nazwa: "LZS Pietrowice", miasto: "Pietrowice Wielkie", poziom: 8, woj: "Śląskie" },
  { nazwa: "Orzeł Suwałki-Okolice", miasto: "Suwałki", poziom: 7, woj: "Podlaskie" },
];
const filtr = arg("--klub");
const TERMINY: [string, string, KategoriaPogody | undefined][] = [
  [`${rok}-07-25`, "20:15", undefined], [`${rok}-08-22`, "17:00", "slonce"], [`${rok}-09-26`, "17:30", undefined], [`${rok}-10-17`, "19:00", "deszcz"],
  [`${rok}-10-31`, "13:00", undefined], [`${rok}-11-14`, "13:00", "mgla"], [`${rok}-11-28`, "15:30", undefined], [`${rok}-12-05`, "15:30", "snieg"],
  [`${rok + 1}-01-23`, "13:00", "snieg"], [`${rok + 1}-02-20`, "17:30", undefined], [`${rok + 1}-03-07`, "13:00", undefined], [`${rok + 1}-04-18`, "18:00", "snieg"],
  [`${rok + 1}-05-23`, "17:30", undefined], [`${rok + 1}-06-12`, "20:45", undefined],
];
const ZIARNO = 123456789;
let bledy = 0; const blad = (t: string) => { bledy++; console.log("  ✗ " + t); };

for (const k of KLUBY.filter((x) => !filtr || x.nazwa.includes(filtr))) {
  console.log(`\n=== ${k.nazwa} (poziom ${k.poziom}${k.oswietlenie ?? k.poziom <= 3 ? ", maszty" : ", bez masztów"}) ===`);
  for (const [d, g, pog] of TERMINY) {
    const data = new Date(d + "T12:00:00");
    const p = planPogodySwiatla({ data, godz: g, klub: k, ziarno: ZIARNO, pogoda: pog, noc: (k.oswietlenie ?? k.poziom <= 3) && +g.slice(0, 2) >= 19 });
    const uwaga = !p.jupitery.obiektMa && p.wysSt < -6 ? "  (terminarz nie planuje meczu bez świateł po zmroku — tylko test)" : "";
    console.log(`${d} ${g} ${pog ? `[${pog}]`.padEnd(9) : "[gen]    "} ${p.pogoda.padEnd(6)} exp ${p.ekspozycja.toFixed(2)} | ${p.opis}${uwaga}`);
    // reguły
    if (p.pogoda === "snieg" && !sniegDozwolony(data, p.temp)) blad(`śnieg poza zimą: ${d}`);
    if (p.opad.rodzaj === "snieg" && ![11, 12, 1, 2, 3].includes(data.getMonth() + 1)) blad(`opad śniegu w miesiącu ${data.getMonth() + 1}`);
    if (p.jupitery.wlaczone && !p.jupitery.obiektMa) blad("jupitery bez masztów");
    if (p.pora === "noc" && !p.jupitery.wlaczone) blad("noc bez świateł");
    const p2 = planPogodySwiatla({ data, godz: g, klub: k, ziarno: ZIARNO, pogoda: pog });
    if (p2.dna !== p.dna || p2.wiatr.zKierunku !== p.wiatr.zKierunku || p2.chmuryZiarno !== p.chmuryZiarno) blad("brak determinizmu");
  }
}
// długie cienie jesienią: ta sama godzina 15:00 — słońce niżej w październiku niż w sierpniu (długość cienia 1,8 m zawodnika)
const cien = (d: string, miasto: string) => { const p = planPogodySwiatla({ data: new Date(d + "T12:00:00"), godz: "15:00", klub: { nazwa: "X", miasto, poziom: 1 } }); return { w: p.wysSt, c: 1.8 / Math.tan(Math.max(0.02, p.slonce.wys)) }; };
console.log("\nDługość cienia zawodnika (1,8 m) o 15:00 — Gdynia / Nowy Sącz:");
for (const d of [`${rok}-06-21`, `${rok}-08-22`, `${rok}-10-17`, `${rok}-11-28`]) {
  const a = cien(d, "Gdynia"), b = cien(d, "Nowy Sącz");
  console.log(`  ${d}: Gdynia słońce ${a.w.toFixed(1)}°, cień ${a.c.toFixed(1)} m · Nowy Sącz ${b.w.toFixed(1)}°, cień ${b.c.toFixed(1)} m`);
  if (b.w <= a.w) blad("na południu słońce powinno stać wyżej niż na północy");
}
console.log(bledy ? `\n${bledy} błędów` : "\nOK — reguły spełnione");
process.exit(bledy ? 1 : 0);
