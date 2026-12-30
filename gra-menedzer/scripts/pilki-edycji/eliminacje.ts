// PL5: eliminacje KAŻDEGO turnieju kadr grają piłką tego turnieju (wzór, barwy, marka, wersja zimowa, rozmiar, znak edycji) — każda edycja bez
// granicy lat, trawa, hala, plaża, U-15…seniorzy, kobiety, sześć konfederacji; mecz, ekran i turniej dają to samo.  npx tsx scripts/pilki-edycji/eliminacje.ts
import { nowaGra } from "../../src/engine/swiat";
import { KATALOG, gospodarzeR, tozWizualna, logoEdycji } from "../../src/engine/naszywkiReprezentacji";
import { CYKL } from "../../src/engine/gospodarzeTurniejow/turnieje";
import { rokCyklu } from "../../src/engine/gospodarzeTurniejow/regionalne";
import { pilkaDlaTozsamosci, pilkaWpisu } from "../../src/engine/pilki";
import { turniejEliminacji } from "../../src/engine/pilkaRozgrywek/eliminacje";
// bez granicy lat: domyślnie 2027–2400 (rok po roku), --lata=OD-DO — dowolnie odległe
const [OD, DO] = (process.argv.find((a) => a.startsWith("--lata="))?.slice(7) ?? "2027-2400").split("-").map(Number), s = nowaGra("Test"); let zle = 0, n = 0; const bl: Record<string, number> = {};
const ok = (w: boolean, k: string, t: string) => { n++; if (!w) { zle++; if ((bl[k] = (bl[k] ?? 0) + 1) <= 3) console.log(`✗ ${k}: ${t}`); } };
const jest = (w: (typeof KATALOG)[number], r: number) => w.cykl ? !!(CYKL as Record<string, { rok: (r: number) => boolean }>)[w.cykl]?.rok(r) : w.cyklD ? rokCyklu(w.cyklD, r) : r % 2 === 0;
const toz = (w: (typeof KATALOG)[number], kat: string, rok: number | "", etap: string, konf = w.konf[0]) => ({ klucz: `repr:${w.repr}:${kat}:${rok}:${w.skrot ?? ""}`, rodzaj: "reprezentacja", poziom: 1, zpn: "", nazwa: w.nazwa, kadra: { repr: w.repr, kat, konf: konf === "*" ? undefined : konf, skrot: w.skrot, etap } }) as never;
const rdzen = (p: ReturnType<typeof pilkaWpisu>) => JSON.stringify([p.id, p.model, p.wzor, p.marka, p.barwy, p.zimowa, p.rozmiar ?? 5, p.herby]);
const EL = KATALOG.filter((w) => w.typ === "eliminacje"), dys: Record<string, number> = {}, wiersze: string[] = [];
for (const w of EL) {
  const cel = turniejEliminacji(w); ok(!!cel, w.klucz, "brak turnieju docelowego"); if (!cel) continue; let ed = 0;
  ok(cel.dysc === w.dysc && cel.typ === "turniej" && cel.kat.some((k) => w.kat.includes(k)), w.klucz, `turniej ${cel.klucz} z innej dyscypliny albo kategorii`);
  for (let rok = OD; rok <= DO; rok++) {
    if (!jest(cel, rok)) continue; ed++; const g = gospodarzeR(cel, rok, s), T = pilkaWpisu(s, cel, rok, g), wz = rdzen(T);
    ok(g.length > 0, w.klucz, `${rok}: turniej bez gospodarza`);
    ok(rdzen(pilkaWpisu(s, w, rok, [])) === wz, w.klucz, `${rok}: ekran eliminacji — inna piłka niż turniej`);
    const mecz = (o: object, r: number | "", etap: string, konf?: string) => pilkaDlaTozsamosci({ ...s, ...o } as never, toz(w, w.kat[0], r, etap, konf));
    if (!w.dysc) { // hala i plaża kadr nie mają meczu na dużym boisku — piłkę biorą z pilkaWpisu
      const MT = pilkaDlaTozsamosci(s, toz(cel, w.kat.find((k) => cel.kat.includes(k))!, rok, "Grupa A — 1. kolejka"));
      ok(rdzen(MT) === wz, w.klucz, `${rok}: mecz turnieju ${cel.klucz} — inna piłka niż ekran\n   ${rdzen(MT).slice(0, 170)}\n   ${wz.slice(0, 170)}`);
      for (const [r, etap] of [[rok, "Grupa C — 3. kolejka"], [rok, "Baraże — finał"], [rok, "Półfinał baraży"], ["", "Grupa A — 1. kolejka"]] as const) for (const konf of rok < 2045 ? w.konf : [w.konf[0]])
        { const p = mecz({ sezon: rok - 1 }, r, etap, konf); ok(rdzen(p) === wz, w.klucz, `${rok} ${etap} ${konf}: ${p.id} zamiast ${T.id}`); }
      if (!jest(cel, rok - 1)) ok(rdzen(mecz({ sezon: rok - 2 }, "", "Grupa A — 1. kolejka")) === wz, w.klucz, `${rok}: mecz rok wcześniej, bez podanego roku`);
    }
    if (T.id.startsWith("edycja:")) { const pal = tozWizualna(cel, rok, g).paleta; ok([T.barwy.p1, T.barwy.p2, T.barwy.p3].some((x) => pal.includes(x)), w.klucz, `${rok}: piłka bez barw gospodarza ${g}`); ok(!/final$/.test(T.id), w.klucz, `${rok}: wersja finałowa w eliminacjach`); }
    const L = logoEdycji(s, cel.klucz, rok, cel.kat[0]); ok(!!T.herby?.length && (!L || JSON.stringify(T.herby[0]) === JSON.stringify({ uri: L.uri })), w.klucz, `${rok}: na piłce nie ma znaku edycji`);
  }
  dys[w.dysc ?? "trawa"] = (dys[w.dysc ?? "trawa"] ?? 0) + 1; ok(ed >= Math.floor((DO - OD) / 4) - 1, w.klucz, `tylko ${ed} edycji`); wiersze.push(`${w.klucz.padEnd(16)} → ${cel.klucz.padEnd(14)} ${w.kat.join("/")} · ${ed} edycji`);
}
console.log(wiersze.join("\n"));
console.log(zle ? `BŁĘDY: ${zle} z ${n}` : `OK — ${EL.length} eliminacji (${Object.entries(dys).map(([k, v]) => `${k} ${v}`).join(", ")}), ${n} sprawdzeń, lata ${OD}–${DO}: piłka eliminacji = piłka turnieju`);
process.exit(zle ? 1 : 0);
