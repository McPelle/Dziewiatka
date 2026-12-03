// Tester archiwum sezonów (npx tsx scripts/archiwum/test-archiwum.ts [opcje])
//   --region <fragment nazwy ścieżki>   (domyślnie: po jednej ścieżce z każdego województwa)
//   --kluby <n>                         ile historii klubów wypisać na ścieżkę (domyślnie 3)
//   --klub <fragment nazwy>             wypisz historię konkretnego klubu
//   --cicho                             tylko statystyki pokrycia i kontrole
// Kontrole: sezony z archiwum zgodne z tabelą źródła (miejsce, liczba drużyn), brak fikcji w sezonach archiwum klubu
// i w lukach między nimi, ciągłość szczebli (ostatni sezon archiwum ↔ szczebel startowy), brak „undefined/NaN”.
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { historiaKlubu, stanSwiata } from "../../src/engine/generatorSwiata";
import { poziomStartowy } from "../../src/engine/generatorSwiata/stan";
import { LATA_ARCHIWUM, archiwumKlubu, pokrycieArchiwum, pucharyWojewodztwa } from "../../src/data/archiwum";

const arg = (n: string, d?: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] ?? "" : d; };
const cicho = process.argv.includes("--cicho");
const ileKlubow = Number(arg("kluby", "3"));
const filtr = arg("region"), filtrKlubu = arg("klub");
const sciezki = filtr ? SCIEZKI.filter((s) => s.nazwa.toLowerCase().includes(filtr.toLowerCase()))
  : [...new Map(SCIEZKI.map((s) => [s.nazwa.split(" — ")[0], s])).values()];

const t0 = Date.now();
const pok = pokrycieArchiwum();
console.log(`Archiwum: sezony ${LATA_ARCHIWUM.join(", ")}; dekodowanie ${Date.now() - t0} ms`);
for (const [woj, x] of Object.entries(pok)) console.log(`  ${woj.padEnd(20)} ${Object.entries(x).map(([r, v]) => `${r}: ${v.grupy} gr./${v.druzyny}`).join(" · ")}`);

const bledy: string[] = [];
let klubow = 0, zArchiwum = 0, sezArch = 0, sezFik = 0;
const widziane = new Set<string>(); // każdy klub raz (kluby centralne powtarzają się w ścieżkach)
for (const sc of sciezki) {
  const s = nowaGra("Tester", sc);
  const st = stanSwiata(s);
  const kluby = Object.values(s.kluby).filter((k) => !k.pozaLiga && (!filtrKlubu || k.nazwa.toLowerCase().includes(filtrKlubu.toLowerCase())));
  let pokazane = 0;
  if (!cicho) console.log(`\n══════ ${sc.nazwa} ══════`);
  for (const k of kluby.sort((a, b) => a.poziom - b.poziom || a.nazwa.localeCompare(b.nazwa))) {
    if (widziane.has(k.nazwa)) continue;
    widziane.add(k.nazwa);
    const h = historiaKlubu(s, k.id);
    if (!h) continue;
    klubow++;
    const arch = h.sezony.filter((x) => x.zrodlo === "archiwum");
    if (arch.length) zArchiwum++;
    sezArch += arch.length; sezFik += h.sezony.filter((x) => x.zrodlo === "kronika").length;
    const lata = arch.map((x) => x.sezon);
    for (const x of h.sezony) if (x.zrodlo === "kronika" && lata.length && x.sezon >= Math.min(...lata)) bledy.push(`${k.nazwa}: fikcja w sezonie ${x.sezon} objętym archiwum klubu`);
    for (const x of arch) {
      const t = x.tabela!;
      const w = t.wiersze[x.miejsce - 1];
      if (!w || w.nazwa !== x.nazwaWTabeli || t.wiersze.length !== x.druzyn) bledy.push(`${k.nazwa}: niezgodność z tabelą ${x.grupa}`);
    }
    const ost = arch.find((x) => x.sezon === st.startSezon - 1);
    if (ost && Math.abs((ost.poziom ?? 0) - poziomStartowy(s, k.id)) > 1) bledy.push(`${k.nazwa}: ${ost.grupa} (szczebel ${ost.poziom}) → start gry na szczeblu ${poziomStartowy(s, k.id)} — skok o ponad 1 (sprawdź dopasowanie nazwy)`);
    const tekst = JSON.stringify({ k: h.kalendarium, r: h.rekordy, s: h.sezony.map(({ tabela, ...x }) => x) });
    if (/undefined|NaN/.test(tekst)) bledy.push(`${k.nazwa}: niewypełnione pole: ${tekst.match(/.{40}(undefined|NaN).{20}/)?.[0]}`);
    if (cicho || (!filtrKlubu && (pokazane >= ileKlubow || !arch.length))) continue;
    pokazane++;
    console.log(`\n━━━ ${k.nazwa} (${h.fakty.ligaOgolna}, ${k.miasto}, ${h.fakty.woj}) — w archiwum: ${archiwumKlubu(k.nazwa, h.fakty.woj).length} sez. ━━━`);
    for (const x of h.sezony.slice(0, 12)) console.log(`  ${x.sezon}/${String((x.sezon + 1) % 100).padStart(2, "0")} ${x.zrodlo.padEnd(8)} ${(x.grupa ?? x.liga).padEnd(46)} ${String(x.miejsce).padStart(2)}./${x.druzyn}${x.pkt != null ? ` ${x.pkt} pkt ${x.bz}:${x.bs}` : ""} → ${x.wynik}${x.nazwaWTabeli && x.nazwaWTabeli !== k.nazwa ? `  [w tabeli: ${x.nazwaWTabeli}]` : ""}`);
    for (const r of h.rekordy.filter((r) => r.zrodlo === "archiwum")) console.log(`  🏅 ${r.etykieta}: ${r.wartosc} — ${r.kto}`);
    for (const e of h.kalendarium.filter((e) => e.zrodlo === "archiwum")) console.log(`  📅 ${e.rok}: ${e.tekst}`);
  }
  const woj = SCIEZKI.length && Object.values(s.kluby).find((k) => k.poziom >= 5)?.woj;
  if (!cicho && woj) console.log(`  Puchar Polski ZPN (${woj}): ${pucharyWojewodztwa(woj).map((p) => `${p.rok}/${(p.rok + 1) % 100} ${p.zwyciezca}`).join(" · ") || "brak w archiwum"}`);
}
console.log(`\nKluby: ${klubow}, z prawdziwą historią: ${zArchiwum} (${Math.round((100 * zArchiwum) / Math.max(1, klubow))}%); sezony archiwum ${sezArch}, sezony fikcji ${sezFik}`);
console.log(bledy.length ? `\nPROBLEMY (${bledy.length}):\n  ${[...new Set(bledy)].slice(0, 60).join("\n  ")}` : "\nKontrole: OK");
console.log(`Czas: ${Date.now() - t0} ms`);
