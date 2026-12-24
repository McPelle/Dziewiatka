// Audyt TRENERA PRZYGOTOWANIA FIZYCZNEGO i ANALITYKA (sesja 5, 2.1.20): wpływ na kondycję i taktykę — MODEL GRY
// (opis: src/engine/generatorSztabu/kondycjaAnalityk.README.md). Wzory: rownowaga/index.ts (względem standardu szczebla),
// zmeczenieMeczu.ts, generatorTreningu/obciazenia.ts (monitoring), trening.ts (limit indywidualnych), przedmeczowe.ts.
//   npx tsx scripts/audyt-szkolenia/kondycjaAnalityk.ts
// Kontrole (✓/✗):
//  K1 zmęczenie meczowe maleje z poziomem trenera przygotowania; kara za wakat ≤ +4%; kluby AI bez zmian.
//  K2 tygodniowa regeneracja rośnie z poziomem; strata za wakat ≥ −1 pkt.
//  K3 spadek kondycji w meczu (12–22 pkt × mnożnik): poziom 5 oszczędza 2–5 pkt względem wakatu.
//  K4 monitoring obciążeń (RPE → pulsometry → GPS) zależy od trenera przygotowania na szczeblach pół- i amatorskich.
//  K5 limit treningów indywidualnych +1 od poziomu 3.
//  A1 analityk: skuteczność ataku rośnie z poziomem; 0 → 5 daje +5–7%; standard szczebla ≈ 1,00.
//  A2 analityk: gole tracone maleją z poziomem (0 → 5: −3–5%).
//  A3 analiza rywala (bramkarz, wykonawcy SFG) wymaga skauta albo analityka.
//  A4 kluby AI: sztab gracza nie zmienia ich mnożników.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { nowyPracownik } from "../../src/engine/sztab";
import { mnoznikAnalityka, mnoznikObronySztabu, mnoznikZmeczeniaSztabu, regeneracjaSztabu, standardSztabu } from "../../src/engine/rownowaga";
import { mnoznikZmeczenia } from "../../src/engine/zmeczenieMeczu";
import { poziomMonitoringu } from "../../src/engine/generatorTreningu/obciazenia";
import { limitIndywidualnych } from "../../src/engine/trening";
import { analizaRywalaSfg } from "../../src/engine/generatorTreningu/przedmeczowe";
import type { RolaSztabu, StanGry } from "../../src/engine/types";

console.warn = () => {}; const log = console.log; console.log = () => {};
const wyn: boolean[] = [];
const ok = (k: string, w: boolean, opis: string) => { wyn.push(w); log(`${w ? "✓" : "✗"} ${k}: ${opis}`); };
const f2 = (x: number) => x.toFixed(3).replace(".", ",");

ustawZiarno(2026);
const s: StanGry = nowaGra("Audyt kondycji i analizy", SCIEZKI.find((x) => x.id === "krakow-i")!);
rozpocznijKariere(s, [...s.ligi[1].kluby].sort()[0]);
const k = s.kluby[s.mojKlub]; if (s.personel) s.personel.bonus = {};
const ustaw = (rola: RolaSztabu, poziom: number) => {
  if (poziom > 0) { const p = nowyPracownik(s, rola, k.poziom); p.poziom = poziom; p.kraj = "Polska"; k.sztab = { ...(k.sztab ?? {}), [rola]: p }; }
  else if (k.sztab) delete k.sztab[rola];
};
const ai = Object.values(s.kluby).find((x) => x.id !== k.id && x.poziom === k.poziom)!;
const P = [0, 1, 2, 3, 4, 5];
const stK = standardSztabu(s, k.poziom, "kondycja"), stA = standardSztabu(s, k.poziom, "analityk");
log(`  ${k.nazwa} (szczebel ${k.poziom}); standard szczebla: przygotowanie ${stK.toFixed(2)}, analityk ${stA.toFixed(2)}`);

// ——— Trener przygotowania fizycznego ———
const aiZm0 = mnoznikZmeczeniaSztabu(s, ai.id), aiReg0 = regeneracjaSztabu(s, ai.id);
const zm = P.map((p) => { ustaw("kondycja", p); return mnoznikZmeczeniaSztabu(s, k.id); });
const reg = P.map((p) => { ustaw("kondycja", p); return regeneracjaSztabu(s, k.id); });
log("  mnożnik zmęczenia: " + P.map((p, i) => `${p}: ${f2(zm[i])}`).join(" | "));
log("  regeneracja (pkt/tydz.): " + P.map((p, i) => `${p}: ${reg[i].toFixed(1)}`).join(" | "));
const aiZm1 = mnoznikZmeczeniaSztabu(s, ai.id), aiReg1 = regeneracjaSztabu(s, ai.id);
ok("K1 zmęczenie maleje z poziomem, wakat ≤ +4%", zm.every((x, i) => i === 0 || x <= zm[i - 1] + 1e-9) && zm[5] < zm[0] && Math.max(...zm) <= 1.04 + 1e-9 && aiZm0 === aiZm1,
  `wakat ×${f2(zm[0])}, poziom 5 ×${f2(zm[5])}; klub AI ×${f2(aiZm1)} (bez zmian)`);
ok("K2 regeneracja rośnie z poziomem, strata ≥ −1", reg.every((x, i) => i === 0 || x >= reg[i - 1] - 1e-9) && reg[5] > reg[0] && Math.min(...reg) >= -1 && aiReg0 === aiReg1,
  `wakat ${reg[0].toFixed(1)} pkt, poziom 5 +${reg[5].toFixed(1)} pkt/tydz.`);
const z = k.zawodnicy.map((id) => s.zawodnicy[id]).find((x) => x && x.poz !== "BR")!;
const spadek = (p: number) => { ustaw("kondycja", p); return 17 * mnoznikZmeczenia(s, z, k.id, undefined, 1); };
const sp0 = spadek(0), sp5 = spadek(5);
ok("K3 mecz: poziom 5 oszczędza 2–5 pkt kondycji", sp0 - sp5 >= 2 && sp0 - sp5 <= 5, `średni spadek ${sp0.toFixed(1)} → ${sp5.toFixed(1)} pkt (${z.nazwisko})`);
const pozOrg = k.poziom;
const mon = (szczebel: number) => { k.poziom = szczebel; const r = P.map((p) => { ustaw("kondycja", p); return poziomMonitoringu(s); }); return r; };
const m4 = mon(4), m7 = mon(7), m1 = mon(1); k.poziom = pozOrg;
ok("K4 monitoring zależy od trenera przygotowania (szczeble 4 i 7)", m4[0] < m4[5] && m7[0] < m7[5] && m1.every((x) => x === 3),
  `szczebel 4: ${m4.join("/")}, szczebel 7: ${m7.join("/")}, Ekstraklasa: ${m1.join("/")} (0 = na oko … 3 = GPS)`);
const li = P.map((p) => { ustaw("kondycja", p); return limitIndywidualnych(s); });
ok("K5 limit indywidualnych +1 od poziomu 3", li[3] - li[2] === 1 && li[0] === li[2] && li[5] === li[3], `limit: ${li.join("/")}`);

// ——— Analityk ———
ustaw("kondycja", Math.round(stK));
const aiA0 = mnoznikAnalityka(s, ai.id), aiO0 = mnoznikObronySztabu(s, ai.id);
const at = P.map((p) => { ustaw("analityk", p); return mnoznikAnalityka(s, k.id); });
const ob = P.map((p) => { ustaw("analityk", p); return mnoznikObronySztabu(s, k.id); });
log("  atak (analityk): " + P.map((p, i) => `${p}: ${f2(at[i])}`).join(" | "));
log("  gole tracone (analityk): " + P.map((p, i) => `${p}: ${f2(ob[i])}`).join(" | "));
const zysk = at[5] / at[0] - 1, strata = 1 - ob[5] / ob[0];
ok("A1 atak rośnie z poziomem, 0 → 5: +5–7%, standard ≈ 1", at.every((x, i) => i === 0 || x > at[i - 1]) && zysk >= 0.05 && zysk <= 0.07 && Math.abs(aiA0 - 1) < 0.05,
  `+${(zysk * 100).toFixed(1)}%; klub AI (standard) ×${f2(aiA0)}`);
ok("A2 gole tracone maleją, 0 → 5: −3–5%", ob.every((x, i) => i === 0 || x < ob[i - 1]) && strata >= 0.03 && strata <= 0.05, `−${(strata * 100).toFixed(1)}%`);
const skaut = k.sztab?.skaut; if (k.sztab) delete k.sztab.skaut;
ustaw("analityk", 0); const bez = analizaRywalaSfg(s);
ustaw("analityk", 2); const z_ = analizaRywalaSfg(s);
if (skaut) k.sztab = { ...(k.sztab ?? {}), skaut };
ok("A3 analiza rywala wymaga skauta albo analityka", typeof bez === "string" && /skaut albo analityk/.test(bez) && (typeof z_ !== "string" || !/skaut albo analityk/.test(z_)),
  `bez: „${typeof bez === "string" ? bez : "obiekt"}”, z analitykiem: ${typeof z_ === "string" ? `„${z_}”` : `raport (${z_.klub})`}`);
ok("A4 kluby AI niezależne od sztabu gracza", mnoznikAnalityka(s, ai.id) === aiA0 && mnoznikObronySztabu(s, ai.id) === aiO0, `${ai.nazwa}: atak ×${f2(aiA0)}, obrona ×${f2(aiO0)}`);

log(`\n${wyn.filter(Boolean).length}/${wyn.length} ✓`);
process.exit(wyn.every(Boolean) ? 0 : 1);
