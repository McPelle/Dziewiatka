// Kluby na cudzym obiekcie (src/data/obiektyDomowe.ts): nowa kariera ma obiekt i liczby z danych, stara bez pola działa jak dawniej.
//   npx tsx scripts/stadiony/test_obiekty_domowe.ts                      — dane, bryła, otoczenie, stary zapis
//   npx tsx scripts/stadiony/test_obiekty_domowe.ts --finanse stare|nowe [--sezony 3]  — kariera w Ruchu: kasa i wpływy po każdym sezonie
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import type { Klub } from "../../src/engine/types";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] ?? d : d; };

async function main() {
  const { OBIEKTY_DOMOWE, OTOCZENIE_OBIEKTOW, kluczObiektu, pojemnoscObiektu } = await import("../../src/data/obiektyDomowe");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { ksztaltRealny } = await import("../../src/ui/three/ksztaltTrybun");
  const { otoczenieKlubu } = await import("../../src/ui/three/otoczenieDane");
  let bledy = 0; const ok = (w: unknown, o: string) => { console.log(w ? "ok  " : "BŁĄD", o); if (!w) bledy++; };
  ustawZiarno(2026); const s = nowaGra("Test"), kluby = Object.values(s.kluby), nazwa = "Ruch Chorzów";
  const stareLiczby = (k: Klub) => { k.pojemnosc = 9300; k.stadion = "Stadion Ruchu Chorzów"; delete k.pojemnoscObiektu; };
  const wariant = arg("--finanse", "");
  if (wariant) {
    const { rozpocznijKariere, nowySezon } = await import("../../src/engine/sezon"), { dalejDzien } = await import("../../src/engine/dzien");
    const k = kluby.find((x) => x.nazwa === nazwa)!; if (wariant === "stare") stareLiczby(k); ustawZiarno(2026); rozpocznijKariere(s, k.id); let widz = 0, mecze = 0, ost: unknown;
    console.log(`${wariant} start: ${k.stadion}, ${k.pojemnosc} miejsc, kasa ${Math.round(k.kasa)}`);
    for (let n = 0; n < +arg("--sezony", "3"); n++) {
      for (let i = 0; i < 600 && !s.koniecSezonu && !s.zwolniony; i++) { dalejDzien(s); const m = (s as unknown as { ostatniMecz?: { widzowie?: number; dom?: string } }).ostatniMecz; if (m && m !== ost && m.widzowie) { ost = m; widz += m.widzowie; mecze++; } }
      console.log(`${wariant} sezon ${n + 1}: poziom ${k.poziom}, kasa ${Math.round(k.kasa)}, rekord frekwencji ${s.rekordy?.rekordFrekwencji?.widzowie ?? "—"}${mecze ? `, średnio widzów w meczach ${Math.round(widz / mecze)}` : ""}${s.zwolniony ? " (zwolniony)" : ""}`);
      if (s.zwolniony) break; nowySezon(s); widz = mecze = 0;
    }
    return;
  }
  for (const [n, o] of Object.entries(OBIEKTY_DOMOWE)) {
    const k = kluby.find((x) => x.nazwa === n)!; ok(k, n + ": jest w grze"); if (!k) continue;
    ok(k.stadion === o.stadion && k.pojemnosc === o.pojemnosc && k.pojemnoscObiektu === o.pojemnoscObiektu, `${n}: ${k.stadion}, ${k.pojemnosc} miejsc w meczach ligowych z ${k.pojemnoscObiektu}`);
    ok(OTOCZENIE_OBIEKTOW[o.otoczenie] && otoczenieKlubu(kluczObiektu(k)), n + ": otoczenie obiektu z mapy");
    const stary = JSON.parse(JSON.stringify(k)) as Klub; stareLiczby(stary); // zapis sprzed 2.4.0
    ok(kluczObiektu(stary) === n && pojemnoscObiektu(stary) === 9300, n + ": stary zapis zostaje przy własnym stadionie");
    ok(ksztaltRealny(k)?.bieznia && !ksztaltRealny(stary)?.bieznia, n + ": bryła obiektu w nowej karierze, własnego stadionu w starej");
  }
  ok(kluby.filter((k) => k.pojemnoscObiektu).length === Object.keys(OBIEKTY_DOMOWE).filter((n) => kluby.some((k) => k.nazwa === n)).length, "pole mają tylko kluby z listy");
  console.log(bledy ? `BŁĘDY: ${bledy}` : "OK"); process.exit(bledy ? 1 : 0);
}
main();
