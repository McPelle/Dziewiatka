// GP1: każda edycja rozgrywek kadr (seniorzy, kobiety, U-23…U-15; sześć konfederacji) ma gospodarza, własną naszywkę i własną piłkę
// w barwach naszywki — bez granicy lat (do 2400); do tego piłki sezonów LM/LE/LK i lig.  npx tsx scripts/pilki-edycji/tester.ts
import { nowaGra } from "../../src/engine/swiat";
import { KATALOG, obrazEdycji, gospodarzeR, maMaskotke, pelnaEdycjaWpisu, tozWizualna } from "../../src/engine/naszywkiReprezentacji";
import { CYKL } from "../../src/engine/gospodarzeTurniejow/turnieje";
import { pilkaDlaTozsamosci, pilkaWpisu } from "../../src/engine/pilki";
import { turniejEliminacji } from "../../src/engine/pilkaRozgrywek/eliminacje";
import { rokTurnieju } from "../../src/engine/pilkaRozgrywek/edycje";
import { rokCyklu } from "../../src/engine/gospodarzeTurniejow/regionalne";
import { PO_KODZIE } from "../../src/engine/generatorSwiataReprezentacji/kraje";
const [OD, DO] = (process.argv.find((a) => a.startsWith("--lata="))?.slice(7) ?? "2026-2400").split("-").map(Number), BEZ = new Set(["afc:asean", "fifa:finalissima", "uefa:lnF"]); // dwumecze / teren neutralny / gospodarz znany po ćwierćfinałach
const s = nowaGra("Test"); let zle = 0; const ok = (w: boolean, t: string) => { if (!w) { zle++; console.log("✗ " + t); } };
const marki: Record<string, Set<string>> = {}; let nTur = 0; const wiersze: string[] = []; let edycji = 0;
for (const w of KATALOG) {
  if (w.typ === "towarzyski" || w.typ === "kampania" || w.typ === "wyroznienie") continue;
  const c = w.cykl ? (CYKL as Record<string, { rok: (r: number) => boolean }>)[w.cykl] : null, turniej = w.typ === "turniej" || w.typ === "finaly";
  for (const kat of w.kat) {
    const naz = new Map<string, number>(), mas = new Set<string>(), imi = new Set<string>(); let ileM = 0, zM = 0; const pil = new Set<string>(); let n = 0, bezG = 0, bezN = 0, pod = 0, barwy = 0, znane = 0, prev = "";
    for (let rok = OD; rok <= DO; rok++) {
      if (c ? !c.rok(rok) : w.cyklD ? !rokCyklu(w.cyklD, rok) : rok % 2 === 0) continue; n++; edycji++;
      const gosp = gospodarzeR(w, rok, s), o = obrazEdycji({ klucz: w.klucz, rok, gosp, kat }, "naszywka", w);
      if (turniej && !gosp.length && !BEZ.has(w.klucz)) bezG++; if (!o) bezN++; else { const wid = o.svg.replace(/(id="|url\(#|href="#)[^")]+/g, "$1"); naz.set(wid, (naz.get(wid) ?? 0) + 1); } // sam widoczny rysunek, bez ukrytych identyfikatorów;
      if (maMaskotke(w, rok)) zM++;
      for (const m of pelnaEdycjaWpisu(s, w, rok, gosp).maskotki) { ileM++; mas.add(m.obraz.svg.replace(/(id="|url\(#)[^")]+/g, "$1")); imi.add(m.imie); }
      const p = w.cyklD ? pilkaWpisu(s, w, rok, gosp) : pilkaDlaTozsamosci(s, { klucz: `repr:${w.repr}:${kat}:${rok}:${w.skrot ?? ""}`, rodzaj: "reprezentacja", poziom: 1, zpn: "", nazwa: w.nazwa,
        kadra: { repr: w.repr, kat, konf: w.konf[0] === "*" ? undefined : w.konf[0], skrot: w.skrot, etap: "faza grupowa" } } as never);
      if (!p.id.startsWith("edycja:")) { znane++; prev = p.wzor; continue; }
      if (p.wzor === prev) pod++; prev = p.wzor; { const k = `${w.klucz}|${rok}`; (marki[w.klucz] ??= new Set()).add(p.marka.id); if (turniej && gosp.length && rok > 2030) { nTur++; if (p.marka.id !== pilkaWpisu(s, w, rok, gosp).marka.id) ok(false, `${k}: inna marka w meczu niż na ekranie turnieju`); } } pil.add(`${p.model}|${p.wzor}|${JSON.stringify(p.barwy)}`);
      const cel = turniejEliminacji(w), rc = cel ? rokTurnieju(cel, rok) : rok, pal = tozWizualna(cel ?? w, rc, cel ? gospodarzeR(cel, rc, s) : turniej ? gosp : []).paleta; /* eliminacje: barwy turnieju, do którego prowadzą */ if (![p.barwy.p1, p.barwy.p2, p.barwy.p3].some((x) => pal.includes(x))) barwy++;
    }
    for (const k of w.cyklD?.pula ?? []) if (!PO_KODZIE[k]) ok(false, `${w.klucz}: nieznany kod kraju ${k}`);
    const nz = `${w.klucz}/${kat}`;
    ok(!bezG, `${nz}: ${bezG} edycji bez gospodarza`); ok(!bezN, `${nz}: ${bezN} edycji bez naszywki`);
    ok(pil.size === n - znane, `${nz}: piłki powtarzają się (${pil.size} z ${n - znane})`); ok(!pod, `${nz}: ten sam wzór piłki pod rząd ${pod}×`); ok(!barwy, `${nz}: ${barwy} piłek bez barwy naszywki`);
    ok(naz.size === n, `${nz}: naszywki powtarzają się (${naz.size} z ${n})`);
    ok(mas.size === ileM && (w.org === "CONCACAF" || imi.size === ileM) && ileM >= zM && (zM > 0 || !ileM), `${nz}: maskotki — ${ileM}, różnych rysunków ${mas.size}, różnych imion ${imi.size}, edycji z maskotką ${zM}`);
    wiersze.push(`${nz.padEnd(20)} ${w.typ.padEnd(10)} edycji ${String(n).padStart(3)} · naszywek różnych ${String(naz.size).padStart(3)} · piłek różnych ${String(pil.size).padStart(3)} · piłka prawdziwa ${znane}`);
  }
}
if (process.argv.includes("--tabela")) console.log(wiersze.join("\n"));
// kluby i ligi: co sezon inna piłka od 2027/28, prawdziwa w 2026/27
for (const t of [["LM:ligowa", "uefa"], ["LE:ligowa", "uefa"], ["LK:ligowa", "uefa"], ["liga:PKO BP Ekstraklasa", "liga", 1], ["liga:Betclic 1. Liga", "liga", 2]] as const) {
  const z = new Set<string>(); for (let r = 2026; r < 2126; r++) { const p = pilkaDlaTozsamosci({ ...s, sezon: r } as never, { klucz: t[0], rodzaj: t[1], poziom: t[2] ?? 1, nazwa: t[0], barwyZrodla: ["#0a2a66", "#c8102e"] } as never); z.add(p.nazwa + JSON.stringify(p.barwy)); if (r === 2026) ok(!p.id.startsWith("edycja:"), `${t[0]}: 2026/27 bez prawdziwej piłki`); }
  ok(z.size === 100, `${t[0]}: ${z.size} różnych piłek na 100 sezonów`);
}
console.log(zle ? `BŁĘDY: ${zle}` : `OK — ${wiersze.length} rozgrywek i kategorii, ${edycji} edycji do ${DO} r., każda z własną piłką; z własną naszywką; turnieje z gospodarzem, a tam, gdzie organizator ma maskotkę — z własną maskotką`);
{ const zGosp = Object.entries(marki).filter(([, m]) => m.size > 1).length; ok(OD > 2026 || zGosp > 60, `umowy turniejów: marka zmienia się w ${zGosp} rozgrywkach`); console.log(`umowy: ${nTur} turniejów po 2030 r. z własną umową gospodarza; marka zmienia się w ${zGosp} z ${Object.keys(marki).length} rozgrywek`); }
process.exit(zle ? 1 : 0);
