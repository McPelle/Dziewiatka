// 2.2.0: realia meczu przeniesione ze starej sceny do nowej (src/ui/mecz3d/realiaMeczu.ts) — derby, żałoba, debiut w LM, cieszynka.
//   npx tsx scripts/mecz3d/testRealiaMeczu.ts
import "../naszywki-meczu/atrapaRN"; // MUSI być pierwsze
import { ustawZiarno } from "../testy-gry/srodowisko";
import { startKariery } from "../testy-gry/kariera";
import { rozpocznijMeczNaZywo, type MeczLive } from "../../src/engine/meczNaZywo";
import { jestDerby } from "../../src/engine/derby";
import { zapiszWystepyLM } from "../../src/engine/debiutLM";
import { okazjeMeczu } from "../../src/engine/generatorKibicow/okazje";
import { debiutuje, derbyMeczu, naszywkiDebiutu, planCieszynkiGola, sponsorzyNaMecz, zalobaMeczu } from "../../src/ui/mecz3d/realiaMeczu";
import { strojMeczu, type StrojMeczu } from "../../src/ui/naszywkiObraz";
import type { StanGry } from "../../src/engine/types";

ustawZiarno(2200);
const log = console.log; console.log = () => {}; console.warn = () => {};
let bledy = 0; const ok = (w: boolean, t: string) => { log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
const s: StanGry = startKariery({ nr: 0, ziarno: 2200, woj: "", sciezkaId: "krakow-i", poziom: 1, typ: "istniejacy", tryb: "kariera", klubIdx: 7 });
const liga = s.ligi[0], gosc = liga.kluby.find((id) => id !== s.mojKlub)!;
const m = rozpocznijMeczNaZywo(s, s.mojKlub, gosc), para = (d: string, g: string) => ({ ...m, dom: { ...m.dom, klubId: d }, gosc: { ...m.gosc, klubId: g } }) as MeczLive;

// derby: to samo co silnik dla każdej pary ligi
{ let zle = 0, n = 0, der = 0; for (const a of liga.kluby) for (const b of liga.kluby) if (a !== b) { n++; const e = jestDerby(s, a, b); if (e) der++; if (derbyMeczu(s, para(a, b)) !== e) zle++; }
  ok(zle === 0 && der > 0, `derby: ${n} par, ${der} derbowych, niezgodnych z silnikiem ${zle}`); }

// żałoba: gdy silnik daje okazję „pamięć zmarłego kibica”, i tylko wtedy; strój drużyny dostaje ją dalej
{ let zle = 0, z = 0, n = 0, ostatnia: MeczLive | null = null; const kol = s.kolejka;
  for (let k = 0; k < 12; k++) { s.kolejka = k; for (const a of liga.kluby) { const b = liga.kluby.find((x) => x !== a)!, mm = para(a, b); n++; const e = okazjeMeczu(s, s.kluby[a], s.kluby[b], {}).some((x) => x.typ === "pamiec"), j = !!zalobaMeczu(s, mm); if (e !== j) zle++; if (j) { z++; ostatnia = mm; } } }
  s.kolejka = kol; ok(zle === 0 && z > 0 && z < n / 5, `żałoba: ${z} z ${n} meczów, niezgodnych ${zle}`);
  if (ostatnia) { const opcje = { uSiebie: true, data: new Date(2026, 9, 3), derby: null }; const a = JSON.stringify(strojMeczu(s, ostatnia as never, ostatnia.dom.klubId, { ...opcje, zaloba: "pamięć zmarłego kibica" } as never)), b = JSON.stringify(strojMeczu(s, ostatnia as never, ostatnia.dom.klubId, { ...opcje, zaloba: null } as never)); ok(a !== b, "żałoba zmienia strój meczu (czarna opaska)"); } }

// debiut w LM: bez występu — debiut, po zapisanym występie — już nie; naszywka tylko w LM w fazie z debiutem
{ const id = m.dom.start[0], d = new Date(2026, 8, 16);
  const przed = debiutuje(s, id, d); zapiszWystepyLM(s, [id], "2026-09-16"); const po = debiutuje(s, id, new Date(2026, 8, 30));
  ok(przed && !po, `debiut LM: przed pierwszym występem ${przed}, po nim ${po}`); ok(!debiutuje(s, id, undefined), "debiut LM: bez daty meczu nic");
  const sm = strojMeczu(s, m as never, m.dom.klubId, { uSiebie: true, data: d } as never) as StrojMeczu; ok(naszywkiDebiutu(sm) === null, "liga krajowa: bez naszywki debiutu");
  ok(sponsorzyNaMecz(s, m, 0, sm) === sm.reklamy.naKoszulce && sponsorzyNaMecz(s, m, 1, sm) === sm.reklamy.naKoszulce, "liga krajowa: sponsorzy bez zasłon"); }

// cieszynka: taka sama po odtworzeniu z migawki (późniejsze gole bez wpływu), zależna od sytuacji, w zakresie sceny
{ const napast = m.dom.start.slice(1), typy = new Set<string>(); let rozne = 0, zakres = 0;
  for (const id of napast) for (const min of [12, 47, 88]) {
    const pol = min > 45 ? 2 : 1, gol = (klubId: string, mi: number, p: number) => ({ min: mi, pol: p, klubId, strzelecId: id }) as never;
    const mA = { ...m, gole: [gol(gosc, 5, 1), gol(m.dom.klubId, min, pol)] } as MeczLive, mB = { ...m, gole: [...mA.gole, gol(gosc, 89, 2), gol(gosc, 90, 2)] } as MeczLive, kl = `${m.dom.klubId}|${gosc}|${pol}|${min}|0`;
    const a = planCieszynkiGola(s, mA, id, kl), b = planCieszynkiGola(s, mB, id, kl); if (JSON.stringify(a) !== JSON.stringify(b)) rozne++; if (!(a.typ >= 0 && a.typ <= 6)) zakres++; typy.add(`${a.typ}/${a.wariant}`); }
  ok(rozne === 0, `cieszynka po odtworzeniu ta sama (różnych ${rozne})`); ok(zakres === 0 && typy.size >= 2, `cieszynki w zakresie sceny, rodzajów ${typy.size}: ${[...typy].join(", ")}`);
  ok(planCieszynkiGola(s, m, "nie-ma-takiego", "a|b|1|3|0").wariant === "brak", "nieznany strzelec: bez błędu"); }

log(bledy ? `\n✗ błędów: ${bledy}` : "\n✓ realia meczu OK"); process.exit(bledy ? 1 : 0);
