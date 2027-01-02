// OD58a: zgody, układy i kosy bez drugiego źródła mają dopisek; potwierdzone i zawarte w grze go nie mają. Lista potwierdzonych jest świeża (pewne.ts --sprawdz).
import { execFileSync } from "child_process"; import { join } from "path";
import { PARY_PEWNE } from "../../src/data/relacjePewne"; import { paryDanych, relacjaDanych } from "../../src/engine/kibiceRelacje/siec";
import { dopisekPary, opisPewnosci, paraPewna, podzielPewne } from "../../src/engine/kibiceRelacje/pewnosc"; import { potwierdzone } from "./regula"; import type { StanGry } from "../../src/engine/types";
let bledy = 0; const ok = (w: boolean, o: string) => { console.log(`${w ? "✓" : "✗"} ${o}`); if (!w) bledy++; };
const u = (h: string) => ({ url: `https://${h}/a` });
ok(!potwierdzone([u("a.pl"), u("www.a.pl")]) && potwierdzone([u("a.pl"), u("b.pl")]) && !potwierdzone([u("b.pl")]) && potwierdzone([{ ...u("klub.pl"), oficjalna: true }]) && !potwierdzone([]), "reguła: dwa różne serwisy albo strona oficjalna; dwie karty jednego serwisu to jedno źródło");
ok(PARY_PEWNE.length > 0 && PARY_PEWNE.every(([a, b]) => !!relacjaDanych(a, b) && paraPewna(a, b) && paraPewna(b, a)), `każda z ${PARY_PEWNE.length} potwierdzonych par jest w grze, w obie strony`);
const nie = paryDanych().find(([a, b]) => !paraPewna(a, b))!, [pa, pb] = PARY_PEWNE[0], [na, nb] = nie;
const klub = (id: string, nazwa: string) => ({ id, nazwa, poziom: 1 }), s = { kluby: { 1: klub("1", pa), 2: klub("2", pb), 3: klub("3", na), 4: klub("4", nb) } } as unknown as StanGry;
ok(dopisekPary(s, "1", "2", `Zgoda ${pa} – ${pb}`) === "", "para potwierdzona: bez dopisku"); ok(/niepotwierdzone/.test(dopisekPary(s, "3", "4", "Mecz podwyższonego ryzyka (kosa)")), "para z jednego źródła: dopisek");
ok(dopisekPary(s, "3", "4", "Derby regionu") === "" && dopisekPary(s, "3", "4", null) === "", "zwykłe derby i brak relacji: bez dopisku");
const dyn = { ...s, relacjeDyn: [{ a: na, b: nb, typ: "zgoda" }] } as unknown as StanGry; ok(dopisekPary(dyn, "3", "4", "Nowa zgoda kibicowska") === "" && podzielPewne(dyn, na, [nb]).pewne.length === 1, "relacja zawarta w grze jest pewna");
ok(opisPewnosci(null, pa, [pb]) === pb && opisPewnosci(null, na, [nb]) === `niepotwierdzone: ${nb}` && opisPewnosci(null, pa, []) === "", "lista klubu: potwierdzone osobno, reszta z dopiskiem");
ok(!/https?:|źródł|wikipedi/i.test(opisPewnosci(null, na, [nb])), "w tekście dla gracza nie ma źródeł");
try { execFileSync("npx", ["tsx", join(__dirname, "pewne.ts"), "--sprawdz"], { stdio: "pipe" }); ok(true, "relacjePewne.ts zgodny z dowodami"); } catch { ok(false, "relacjePewne.ts nieaktualny — uruchom scripts/kibice/pewne.ts"); }
if (bledy) { console.log(`BŁĘDY: ${bledy}`); process.exit(1); } console.log("OK");
