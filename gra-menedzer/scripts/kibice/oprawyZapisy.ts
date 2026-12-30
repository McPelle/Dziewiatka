// Generator opraw nie zatrzymuje kariery na wpisach bez hasła (starsze zapisy, wędrująca oprawa). Uruchom: npx tsx scripts/kibice/oprawyZapisy.ts
import { nowaGra } from "../../src/engine/swiat";
import { planOprawGen } from "../../src/engine/generatorKibicow/plan";
const s = nowaGra("Oprawy"), k = Object.values(s.kluby).filter((x) => x.poziom === 1); let n = 0; const bledy: string[] = [];
s.oprawyUzyte = Object.fromEntries(k.map((x, i) => [x.id, i % 3 === 0 ? ["abc123", "x|y"] : i % 3 === 1 ? ["", "1|2|Zawsze razem"] : []]));
for (let i = 0; i < k.length; i++) for (let j = 1; j < 5; j++) try { n += planOprawGen(s, k[i], k[(i + j) % k.length], { mlyn: 900, gosci: 400 } as never).length; } catch (e) { bledy.push(String((e as Error).message)); }
if (!n) bledy.push("żadnej oprawy"); console.log(`oprawy przy niepełnych wpisach: ${n}`); for (const b of [...new Set(bledy)]) console.log("✗", b); console.log(bledy.length ? `BŁĘDY: ${bledy.length}` : "✓ OK"); process.exit(bledy.length ? 1 : 0);
