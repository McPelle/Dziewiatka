// 2.3.0: szybki mecz / wyzwania / mecz świata nie zabierają karierze pamięci modułów (wygląd z kreatora, buty, zapis).
//   npx tsx scripts/pamiec-kariery/tester.ts        Kod wyjścia 0 = OK.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien } from "../../src/engine/dzien";
import { wygladOsoby } from "../../src/engine/wygladOsoby";
import { pamiecPar, czasSprzetu, przydzielParySwiata } from "../../src/engine/generatorKorkow";
import { nrPamieci } from "../../src/engine/resetModulow";
import { doZapisu, odtworzPamiecKariery, przygotujNowaGre, zapisZTekstu } from "../../src/ui/zapis";
import type { StanGry } from "../../src/engine/types";
import { rozpocznijKariere } from "../../src/engine/sezon";
let zle = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) zle++; };
const buty = () => { let n = 0; while (!przydzielParySwiata(null, "buty", 50) && n++ < 4000); return JSON.stringify(pamiecPar() ?? {}); };
const dni = (s: StanGry, n: number) => { for (let i = 0; i < n; i++) { ustawZiarno(1000 + i); dalejDzien(s); } };
ustawZiarno(7);
const s = nowaGra("Tester Pamięci", SCIEZKI[0]); rozpocznijKariere(s, s.ligi[0].kluby[0]); przygotujNowaGre(s);
const z = s.zawodnicy[s.kluby[s.mojKlub].zawodnicy[0]]; z.wyglad = { wersja: 1, v: { wzrost: 1 } } as never; // jak z kreatora
const start = zapisZTekstu(JSON.stringify(s))!; dni(start, 5);
ok(!!wygladOsoby(start.zawodnicy[z.id].dna), "wygląd z kreatora działa w karierze");
ok(!odtworzPamiecKariery(start), "bez obcego świata nic się nie dzieje");
przydzielParySwiata(start as never, "buty", 50); const b1 = buty(), c1 = JSON.stringify(czasSprzetu());
doZapisu(start); const wzor = JSON.stringify(start); // zapis tuż przed szybkim meczem
const A = zapisZTekstu(wzor)!; przydzielParySwiata(A as never, "buty", 50); buty(); dni(A, 12); doZapisu(A); const bezPrzerwy = JSON.stringify(A);
const B = zapisZTekstu(wzor)!; B.czasSprzetu = undefined; // świeże dane butów są tylko w pamięci
const nr = nrPamieci(); nowaGra("Trener", SCIEZKI[1]);
ok(nrPamieci() > nr && !wygladOsoby(B.zawodnicy[z.id].dna), "szybki mecz naprawdę czyści pamięć (test ma sens)");
doZapisu(B); ok(JSON.stringify(B.czasSprzetu?.pary ?? {}) === JSON.stringify(JSON.parse(wzor).czasSprzetu?.pary ?? {}), "zapis w trakcie szybkiego meczu ma buty kariery, nie szybkiego meczu");
const obcy = nowaGra("Trener", SCIEZKI[2]); ok(!odtworzPamiecKariery(obcy, true), "mecz świata poza karierą nic nie odtwarza");
const t0 = performance.now(); ok(odtworzPamiecKariery(B), `powrót do kariery odtwarza pamięć (${Math.round(performance.now() - t0)} ms)`);
ok(!!wygladOsoby(B.zawodnicy[z.id].dna), "wygląd z kreatora wrócił"); ok(!odtworzPamiecKariery(B), "drugi raz nic nie robi");
przydzielParySwiata(B as never, "buty", 50); ok(buty() === b1, "te same buty u wszystkich"); ok(JSON.stringify(czasSprzetu()) === c1, "ten sam zegar sprzętu");
dni(B, 12); doZapisu(B); const zPrzerwa = JSON.stringify(B); let i = 0; while (i < bezPrzerwy.length && bezPrzerwy[i] === zPrzerwa[i]) i++;
ok(bezPrzerwy === zPrzerwa, "12 dni po szybkim meczu = 12 dni bez niego (co do znaku)"); if (bezPrzerwy !== zPrzerwa) console.log("   A " + bezPrzerwy.slice(i - 120, i + 80) + "\n   B " + zPrzerwa.slice(i - 120, i + 80));
console.log(zle ? `BŁĘDÓW: ${zle}` : "PAMIĘĆ KARIERY OK"); process.exit(zle ? 1 : 0);
