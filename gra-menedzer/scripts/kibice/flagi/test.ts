// Kontrola prawdziwych flag kibiców: treść (filtr), kolory, układy, kształty, rezerwy, brak flag wymyślonych, determinizm.
// npx tsx scripts/kibice/flagi/test.ts [Klub;Klub…]   (bez argumentu: wszystkie kluby z danymi + przykłady)
import { readFileSync } from "fs";
import { join } from "path";
import { FLAGI_KIBICOW } from "../../../src/data/flagiKibicow";
import { kulturaTrybun } from "../../../src/engine/flagi";
import { wczytajFlagiKibicow, pierwszaDruzyna } from "../../../src/engine/flagiRealne";
import { SCIEZKI } from "../../../src/data/sciezki";
import { polaFlagi, kolorNapisu } from "../../../src/ui/flagaRysunek";

const ZAKAZANE = /\b(88|1488|ss|ns|white|aryan|jude|juden|żyd|zyd|jew|ciot|pedał|pedal|lgbt|antifa|acab|hwdp|1312|jeb|kurw|chuj|huj|pizd|pierdol|fuck|cwel|kutas|zabij|śmierć|smierc|kill|banderow|wołyń|smoleńsk|katyń|wyklęt|niepodleg|marsz|ojczyzn|swastyk|policj|pamięci|\[\*\]|tusk|kaczyń|sejm|islam|murzyn|cygan)\b/i;
const UKLADY = new Set(["gladka", "pasy_poziom", "pasy_pion", "obszycie", "ramka", "pol_pion", "ukos", "krzyz", "szachownica"]);
const KSZ = new Set(["plot", "sektorowka", "transparent", "kij"]);
const HEX = /^#[0-9a-f]{6}$/i;

(async () => {
  await wczytajFlagiKibicow();
  const bledy: string[] = [];
  const zr = JSON.parse(readFileSync(join(__dirname, "..", "flagi_zrodla.json"), "utf8")).kluby as Record<string, { t: string; zrodlo: string; odczyt: string; wyglad: string }[]>;
  const kluby = new Map<string, { miasto: string; poziom: number }>();
  for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => l.kluby.forEach((k) => { const st = kluby.get(k.nazwa); if (!st || st.poziom > i + 1) kluby.set(k.nazwa, { miasto: k.miasto, poziom: i + 1 }); }));
  let flag = 0, zObr = 0;
  for (const [n, fl] of Object.entries(FLAGI_KIBICOW)) {
    if (!kluby.has(n)) bledy.push(`${n}: brak klubu w grze`);
    if (pierwszaDruzyna(n)) bledy.push(`${n}: wpis dla rezerw (mają dziedziczyć)`);
    for (const f of fl) {
      flag++;
      if (ZAKAZANE.test(f.t.replace(/\bwhite(?=[\s-]+(red|blue|green|black)\b)/gi, "biało"))) bledy.push(`${n}: treść „${f.t}”`);
      if (f.k?.some((c) => !HEX.test(c))) bledy.push(`${n}: kolor ${f.k}`);
      if (f.n && !HEX.test(f.n)) bledy.push(`${n}: kolor napisu ${f.n}`);
      if (f.u && !UKLADY.has(f.u)) bledy.push(`${n}: układ ${f.u}`);
      if (f.ks && !KSZ.has(f.ks)) bledy.push(`${n}: kształt ${f.ks}`);
      if (f.font && !["gotyk", "pedzel", "skrypt"].includes(f.font)) bledy.push(`${n}: font ${f.font}`);
      const z = zr[n]?.find((x) => x.t === f.t);
      if (!z?.zrodlo?.startsWith("http") || !z.odczyt) bledy.push(`${n}: „${f.t}” bez źródła/daty`);
      else if (z.wyglad.startsWith("odczyt ze zdj")) zObr++;
    }
    // w grze: prawdziwe flagi, żadnych wymyślonych dzielnic / fanklubów z okolicy
    const k = { nazwa: n, miasto: kluby.get(n)?.miasto ?? "", poziom: kluby.get(n)?.poziom ?? 5, renoma: 0.5 } as any;
    const kt = kulturaTrybun({} as any, k), kt2 = kulturaTrybun({} as any, k);
    if (JSON.stringify(kt) !== JSON.stringify(kt2)) bledy.push(`${n}: niedeterministyczne`);
    if (!kt.realne) bledy.push(`${n}: kulturaTrybun bez realne`);
    const realne = new Set(fl.map((f) => f.t));
    for (const f of fl) if (!kt.flagi.some((x) => x.tekst === f.t) && kt.flagi.length < 46) bledy.push(`${n}: brak flagi „${f.t}” na płocie`);
    for (const f of kt.flagi) if (f.typ === "dzielnica" && !realne.has(f.tekst) && !f.realna) bledy.push(`${n}: wymyślona flaga dzielnicy „${f.tekst}”`);
    for (const f of kt.flagi) if (f.wyglad) { if (!polaFlagi(f.wyglad).length || !HEX.test(kolorNapisu(f.wyglad))) bledy.push(`${n}: rysunek „${f.tekst}”`); }
  }
  // rezerwy dziedziczą
  let rez = 0;
  for (const [n, k] of kluby) { const p = pierwszaDruzyna(n); if (p && FLAGI_KIBICOW[p]) { rez++; const kt = kulturaTrybun({} as any, { nazwa: n, miasto: k.miasto, poziom: k.poziom, renoma: 0.5 } as any); if (!kt.flagi.some((f) => f.tekst === FLAGI_KIBICOW[p][0].t)) bledy.push(`${n}: rezerwa nie dziedziczy flag ${p}`); } }
  console.log(`klubów z prawdziwymi flagami: ${Object.keys(FLAGI_KIBICOW).length}, flag: ${flag}, z wyglądem odczytanym ze zdjęć: ${zObr}, rezerw dziedziczących: ${rez}`);
  for (const n of (process.argv[2] ?? "").split(";").filter(Boolean)) {
    const k = kluby.get(n); const kt = kulturaTrybun({} as any, { nazwa: n, miasto: k?.miasto ?? "", poziom: k?.poziom ?? 5, renoma: 0.5 } as any);
    console.log(`\n${n} (poziom ${k?.poziom}) — ${kt.mlyn}${kt.realne ? ", prawdziwe" : ""}:`);
    for (const f of kt.flagi) console.log(`  [${f.typ}] ${f.tekst}${f.wyglad ? `  ${f.wyglad.u} ${f.wyglad.k.join("/")}${f.wyglad.n ? " napis " + f.wyglad.n : ""}${f.wyglad.ks ? " " + f.wyglad.ks : ""}${f.wyglad.sym ? " +" + f.wyglad.sym : ""}` : ""}`);
  }
  console.log(bledy.length ? `\nBŁĘDY (${bledy.length}):\n` + bledy.slice(0, 60).join("\n") : "\nOK — brak błędów");
  process.exit(bledy.length ? 1 : 0);
})();
