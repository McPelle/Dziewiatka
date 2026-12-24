// 2.1.24: spiker zawodów nad nową sceną (ui/spiker/spikerZawodow — ten sam moduł kwestii co stara scena Mecz3D).
// Cały mecz z silnika minuta po minucie: czy padają kwestie S1–S8 (powitanie, przerwa, frekwencja, zmiany, doliczony, koniec),
// każda raz, oraz czy wczytanie w trakcie meczu nie powtarza tego, co już minęło.
//   npx tsx scripts/glosy/test-spiker-zawodow.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { startKariery } from "../testy-gry/kariera";
import { rozpocznijMeczNaZywo, krokMinuty } from "../../src/engine/meczNaZywo";
import { krokSpikeraZawodow, stanSpikeraZawodow } from "../../src/ui/spiker/spikerZawodow";
import type { StanGry } from "../../src/engine/types";

ustawZiarno(2124);
const log = console.log; console.log = () => {}; console.warn = () => {};
let bledy = 0; const ok = (w: boolean, t: string) => { log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
const s: StanGry = startKariery({ nr: 0, ziarno: 2124, woj: "", sciezkaId: "krakow-i", poziom: 1, typ: "istniejacy", tryb: "kariera", klubIdx: 7 });
const liga = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]; const gosc = (liga?.kluby ?? []).find((id: string) => id !== s.mojKlub)!;

function mecz(odMinuty = 0) {
  const m = rozpocznijMeczNaZywo(s, s.mojKlub, gosc);
  let g = 0; while (m.min < odMinuty && !m.koniec && g++ < 400) krokMinuty(s, m);
  const spk = stanSpikeraZawodow(s, m), plan: { min: number; tekst: string }[] = [];
  const krok = () => { for (const p of krokSpikeraZawodow(s, m, spk, { widzowie: 5000, duzySektorGosci: true })) for (const k of p.kw) if (k.kto === "spiker") plan.push({ min: m.min, tekst: k.tekst }); };
  krok(); g = 0;
  while (!m.koniec && g++ < 400) { krokMinuty(s, m); krok(); }
  krok(); krok(); // po końcu — nic więcej
  return { m, plan };
}
const { m, plan } = mecz();
const zawiera = (re: RegExp) => plan.filter((p) => re.test(p.tekst));
ok(plan.length >= 6, `cały mecz: ${plan.length} kwestii spikera`);
ok(plan.some((p) => p.min === 0), "powitanie / składy przed pierwszym gwizdkiem");
ok(zawiera(/przerw/i).length >= 1, "przerwa");
ok(plan.some((p) => p.min >= 70 && /widz|frekwencj|kibic/i.test(p.tekst)), "frekwencja w 2. połowie");
const zm = m.zmianyLog?.length ?? 0;
ok(zm === 0 || plan.some((p) => /zmian|schodzi|wchodzi|zmienia/i.test(p.tekst)), `zmiany (${zm} w meczu)`);
ok(plan.some((p) => /dolicz|minut/i.test(p.tekst) && p.min >= 45), "doliczony czas");
ok(plan.some((p) => /dziękuj|zapraszam|do zobaczenia|bezpieczn|powrot/i.test(p.tekst)), "koniec: zbiórka i pożegnanie");
const dup = plan.filter((p, i) => plan.findIndex((q) => q.tekst === p.tekst && q.min === p.min) !== i);
ok(dup.length === 0, `bez powtórzeń tej samej kwestii (${dup.length})`);
{ const m2 = rozpocznijMeczNaZywo(s, s.mojKlub, gosc), spk2 = stanSpikeraZawodow(s, m2);
  const pow = krokSpikeraZawodow(s, m2, spk2, { widzowie: 5000, bezPowitania: true }); krokMinuty(s, m2);
  ok(pow.length === 0 && krokSpikeraZawodow(s, m2, spk2, { widzowie: 5000, bezPowitania: true }).every((p) => p.po !== 1500), "bezPowitania: powitanie mówi przedmecz (sesja 3), tu nic — bez dwóch powitań"); }
const w = mecz(60);
ok(!w.plan.some((p) => p.min < 60), "wczytanie w 60. min: nic z tego, co już minęło");
ok(!w.plan.some((p) => /przerw/i.test(p.tekst) && p.min < 60), "wczytanie: bez drugiej zapowiedzi przerwy");
log(bledy ? `BŁĘDY: ${bledy}` : "OK — spiker zawodów nad nową sceną");
process.exit(bledy ? 1 : 0);
