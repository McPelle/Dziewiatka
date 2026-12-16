// Łatka 1.6.6 — naszywka sponsora tytularnego Ekstraklasy na prawym rękawie (PKO Bank Polski Ekstraklasa 2026/27, NIE LOTTO):
// tylko mecze ligowe Ekstraklasy; po awansie z Betclic 1. Ligi pojawia się sama, po spadku znika (Betclic 1. Ligi); bez tła
// (warianty koloru biały/granat wg rękawa, bez pola i bez plakietki).
//   npx tsx scripts/latka166/test_naszywka_ekstraklasy.ts
import "../testy-gry/srodowisko";
import "../naszywki-meczu/atrapaRN";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozgrywkiKlubu } from "../../src/engine/generatorNaszywek";
import { strojMeczu } from "../../src/ui/naszywkiObraz";
import type { StanGry } from "../../src/engine/types";

let bledy = 0;
const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
const s = nowaGra("Test", SCIEZKI[0]);
const prawy = (st: StanGry, id: string, mecz: Parameters<typeof strojMeczu>[1] = null) => { const sm = strojMeczu(st, mecz, id, { bezEdycji: true }); return { n: sm.naszywki.naszywki.find((x) => x.miejsce === "rekawPrawy"), p: sm.projekt.prawy[0] }; };
const ekstra = s.ligi.find((l) => s.kluby[l.kluby[0]].poziom === 1)!, pierwsza = s.ligi.find((l) => s.kluby[l.kluby[0]].poziom === 2)!;
// liga Ekstraklasy — wszystkie kluby
let wszystkie = true; const mistrzowie: string[] = [];
for (const id of ekstra.kluby) { const { n, p } = prawy(s, id); if (n?.id === "mistrz") { mistrzowie.push(s.kluby[id].nazwa); continue; } /* złota naszywka mistrza zastępuje ligową (bez zmian) */ if (n?.id !== "ekstraklasa" || !/PKO Bank Polski/.test(n.nazwa) || n.emblemat.typ !== "zasob" || n.emblemat.klucz !== (s.sezon === 2026 ? "ekstraklasaRekaw100" : "ekstraklasaRekaw") || !p?.uri || p.pole || (p.warianty?.length ?? 0) !== 2) { wszystkie = false; console.log("   ", s.kluby[id].nazwa, n?.nazwa, p); } }
ok(mistrzowie.length <= 1, `złota naszywka mistrza (bez zmian): ${mistrzowie.join(", ") || "—"}`);
ok(wszystkie, `${ekstra.nazwa}: ${ekstra.kluby.length - mistrzowie.length} klubów — mecz ligowy = „Naszywka PKO Bank Polski Ekstraklasy” bez tła (warianty biały/granat)`);
const { n: n0, p: p0 } = prawy(s, ekstra.kluby.find((id) => !mistrzowie.includes(s.kluby[id].nazwa))!);
ok(!/lotto/i.test(n0?.nazwa ?? "") && Math.abs((p0?.prop ?? 0) - 1.675) < 0.01, `nazwa „${n0?.nazwa}”, proporcja ${p0?.prop} (złota piłka z „100” nad napisem, pion)`);
// 1.6.6: logo jubileuszowe (100. sezon) TYLKO w 2026/27; 2025/26 i od 2027/28 — zwykła naszywka PKO BP Ekstraklasy
{ const idJ = ekstra.kluby.find((id) => !mistrzowie.includes(s.kluby[id].nazwa))!; const s0 = s.sezon;
  for (const [sez, klucz, prop] of [[2025, "ekstraklasaRekaw", 1.795], [2026, "ekstraklasaRekaw100", 1.675], [2027, "ekstraklasaRekaw", 1.795], [2030, "ekstraklasaRekaw", 1.795]] as const) {
    s.sezon = sez; const { n, p } = prawy(s, idJ); const e = n?.emblemat as { klucz?: string } | undefined;
    const g = p?.warianty?.find((w) => w.kolor === "#0e1d45")?.uri ?? "", b = p?.warianty?.find((w) => w.kolor === "#ffffff")?.uri ?? "";
    ok(e?.klucz === klucz && Math.abs((p?.prop ?? 0) - prop) < 0.01 && !!g && !!b && g !== b && (sez === 2026) === /100/.test(n?.nazwa ?? ""),
      `sezon ${sez}/${String(sez + 1).slice(2)}: ${n?.nazwa} (${e?.klucz}, proporcja ${p?.prop}, warianty biały/granat)`); }
  s.sezon = s0; }
// inne rozgrywki klubu Ekstraklasy: Puchar Polski, Superpuchar, UEFA, sparing — bez naszywki ligi
const idE = ekstra.kluby[0];
for (const r of rozgrywkiKlubu(s, idE).filter((x) => x.klucz !== "liga")) {
  const { n } = prawy(s, idE, r.mecz);
  ok(n?.id !== "ekstraklasa", `${s.kluby[idE].nazwa} — ${r.etykieta}: ${n?.nazwa ?? "bez naszywki na prawym rękawie"}`);
}
// awans i spadek: zamiana klubów między Ekstraklasą a Betclic 1. Ligą (jak generator awansów: liga.kluby + klub.poziom)
const spada = ekstra.kluby[ekstra.kluby.length - 1], awansuje = pierwsza.kluby[0];
ok(prawy(s, awansuje).n?.id === "l1", `przed awansem ${s.kluby[awansuje].nazwa}: ${prawy(s, awansuje).n?.nazwa}`);
ekstra.kluby[ekstra.kluby.indexOf(spada)] = awansuje; pierwsza.kluby[0] = spada; s.kluby[awansuje].poziom = 1; s.kluby[spada].poziom = 2;
ok(prawy(s, awansuje).n?.id === "ekstraklasa", `po awansie ${s.kluby[awansuje].nazwa}: ${prawy(s, awansuje).n?.nazwa}`);
ok(prawy(s, spada).n?.id === "l1", `po spadku ${s.kluby[spada].nazwa}: ${prawy(s, spada).n?.nazwa}`);
console.log(bledy ? `BŁĘDY: ${bledy}` : "OK — wszystkie testy przeszły");
process.exit(bledy ? 1 : 0);
