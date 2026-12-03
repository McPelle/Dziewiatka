// Tester CLI astronomii meczu (npx tsx scripts/studio-meczu/slonce.ts): słońce, pora i temperatura dla terminów sezonu.
// Sprawdza m.in., że pora roku idzie z DATY GRY (śnieg/para tylko zimą), a zachody słońca zgadzają się z kalendarzem dla Polski.
import { godzinaDziesietna, polozenieSlonca, poraZeSlonca, strefaPL, temperaturaMeczu } from "../../src/ui/three/tv/slonce";

const TERMINY: [string, string, string][] = [
  ["2026-07-25", "20:15", "slonce"], ["2026-08-30", "15:00", "slonce"], ["2026-09-12", "17:30", "slonce"], ["2026-09-20", "12:15", "deszcz"],
  ["2026-10-31", "14:45", "mgla"], ["2026-11-08", "19:30", "deszcz"], ["2026-12-05", "15:30", "snieg"], ["2026-12-13", "12:30", "slonce"],
  ["2027-02-14", "17:30", "snieg"], ["2027-03-07", "13:00", "slonce"], ["2027-04-18", "18:00", "deszcz"], ["2027-05-23", "17:30", "slonce"], ["2027-06-21", "21:00", "slonce"],
];
const st = (r: number) => (r * 180 / Math.PI).toFixed(1).padStart(6);
console.log("data        godz   strefa  wys°   azym°  pora      temp°C  pogoda");
for (const [d, g, p] of TERMINY) {
  const data = new Date(d + "T12:00:00"), h = godzinaDziesietna(g), sl = polozenieSlonca(data, h);
  console.log(`${d}  ${g}  UTC+${strefaPL(data)}  ${st(sl.wys)} ${st(sl.azym)}  ${poraZeSlonca(sl.wys).padEnd(9)} ${temperaturaMeczu(data, h, p).toFixed(1).padStart(6)}  ${p}`);
}
// zachód słońca (wysokość −0,83°) w Warszawie — porównanie z tablicami: 21 VI ~21:01, 21 XII ~15:25, 21 III ~17:55, 23 IX ~18:40
for (const d of ["2026-06-21", "2026-09-23", "2026-12-21", "2027-03-21"]) {
  const data = new Date(d + "T12:00:00"); let h = 12; while (h < 23 && polozenieSlonca(data, h, 0, 52.23, 21.01).wys > -0.83 * Math.PI / 180) h += 1 / 60;
  console.log(`zachód ${d}: ${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}`);
}
