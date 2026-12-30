// Tester długiego horyzontu rozgrywek reprezentacji (kariera bez końca): katalog, gospodarze, tożsamość edycji, eliminacje,
// rozmiar zapisu — do roku 2200 i dalej.
//
//   npx tsx scripts/horyzont-reprezentacji/tester.ts                  # katalog i gospodarze do 2210, świat: 14 lat od startu + 4 lata od 2196
//   npx tsx scripts/horyzont-reprezentacji/tester.ts --do 2300        # dłuższy horyzont katalogu / gospodarzy
//   npx tsx scripts/horyzont-reprezentacji/tester.ts --lata 6 --daleko 2150 --lataD 6   # dłuższe przebiegi świata
//   npx tsx scripts/horyzont-reprezentacji/tester.ts --bez-swiata     # tylko część strukturalna (kilkanaście sekund)
//
// Sprawdza:
//  (1) katalog: każde rozgrywki cykliczne mają edycję w KAŻDYM roku swojego cyklu aż do horyzontu (bez dziur i bez końca),
//      identyfikatory unikalne, każda edycja turnieju finałowego ma poprzedzające eliminacje (`kw`: edycje istnieją w katalogu
//      i są tworzone przed turniejem) albo zapisany powód ich braku (pełny skład konfederacji, turniej zaproszeniowy, prawdziwe
//      losowanie z 2026/27); eliminacje „zgubione” (wpis el… bez turnieju) też są błędem;
//  (2) gospodarze: dla każdego cyklu decyzja w każdym roku edycji, deterministyczna (dwa niezależne konteksty), kraje z FIFA;
//      tożsamość edycji (logo, naszywka, maskotki, hasło) — unikalna w cyklu i deterministyczna (dwa ziarna);
//  (3) świat (symulacja dzień po dniu): przebieg od startu gry i przebieg „daleki” (skok do roku --daleko): każde zakończone
//      eliminacje mają w `awans` dokładnie tyle drużyn, ile miejsc (`inne.miejsca`), uczestnicy turnieju finałowego = liczba
//      miejsc i wszyscy pochodzą z eliminacji (albo są gospodarzami); rozmiar zapisu (świat + gospodarze) w dalekim przebiegu
//      nie większy niż 1,5 × w przebiegu od startu; czas dnia nie rośnie z rokiem kariery.
import { katalog, eliminacjeTurnieju, type Wpis } from "../../src/engine/generatorSwiataReprezentacji/katalog";
import { CYKL } from "../../src/engine/gospodarzeTurniejow/turnieje";
import { decyzja, nowyCtx } from "../../src/engine/gospodarzeTurniejow/generator";
import type { KluczT } from "../../src/engine/gospodarzeTurniejow/typy";
import { KATALOG, pelnaEdycjaCyklu } from "../../src/engine/naszywkiReprezentacji";
import { PO_KODZIE } from "../../src/engine/generatorSwiataReprezentacji/kraje";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { stanSwiata, swiatDo, isoZNr, zIso, type Edycja } from "../../src/engine/generatorSwiataReprezentacji";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const opt = (n: string, d?: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const DO = Number(opt("do", "2210")); const LATA = Number(opt("lata", "14")); const DALEKO = Number(opt("daleko", "2196")); const LATA_D = Number(opt("lataD", "4"));
const BEZ_SWIATA = argv.includes("--bez-swiata");
console.warn = () => {};
const bledy: string[] = []; const info: string[] = [];
const ok = (w: boolean, t: string) => { if (!w && bledy.length < 400) bledy.push(t); return w; };
const czas = (f: () => void) => { const t = performance.now(); f(); return performance.now() - t; };

// ═════ (1) katalog do horyzontu ═════
let W: Wpis[] = [];
const tKat = czas(() => { W = katalog(2026, DO); });
const poId = new Map<string, Wpis>(); for (const w of W) { ok(!poId.has(w.id), `katalog: powtórzony id ${w.id}`); poId.set(w.id, w); }
const rokId = (id: string) => Number(/(\d{4})/.exec(id)?.[1] ?? 0);
const rodzina = (id: string) => id.replace(/-?\d{4}$/, "");
// rodziny cykliczne: lata edycji od 2031 (poza okresem przejściowym 2026–2030) muszą tworzyć ciąg arytmetyczny aż do horyzontu
const lata = new Map<string, number[]>();
for (const w of W) { const r = rokId(w.id); if (!r) continue; const k = rodzina(w.id); if (!lata.has(k)) lata.set(k, []); lata.get(k)!.push(r); }
let rodzin = 0;
for (const [k, l] of lata) {
  const x = [...new Set(l)].sort((a, b) => a - b).filter((r) => r >= 2031 && r <= DO - 4); if (x.length < 3) continue;
  rodzin++;
  const krok = x[1] - x[0];
  for (let i = 1; i < x.length; i++) ok(x[i] - x[i - 1] === krok, `${k}: dziura w cyklu (${x[i - 1]} → ${x[i]}, krok ${krok})`);
  ok(x[x.length - 1] > DO - 4 - Math.max(krok, 4), `${k}: ostatnia edycja ${x[x.length - 1]} (horyzont ${DO})`);
}
// turnieje finałowe i ich eliminacje
let fin = 0, zEl = 0, bezEl = 0; const uzyteEl = new Set<string>();
for (const w of W) {
  if (!w.fin) continue; fin++;
  if (!ok(!!(w.kw?.length || w.bezEl), `${w.id}: turniej finałowy bez eliminacji i bez powodu`)) continue;
  if (w.bezEl) { bezEl++; continue; }
  zEl++;
  for (const k of w.kw!) {
    uzyteEl.add(k);
    const e = poId.get(k);
    if (rokId(w.id) <= DO - 4) ok(!!e, `${w.id}: brak eliminacji ${k} w katalogu`);
    if (e) ok(e.data < w.data, `${w.id} (tworzony ${w.data}): eliminacje ${k} tworzone później (${e.data})`);
  }
}
for (const w of W) if (/^(el|ic)/.test(w.id) && rokId(w.id) <= DO - 4 && !["eleuro2028"].includes(w.id)) ok(uzyteEl.has(w.id) || uzyteEl.has(w.id.replace(/^el/, "")), `${w.id}: eliminacje bez turnieju finałowego`);
// eliminacje z danych modelu mają format i okna FIFA (stała struktura id); co najmniej jedne eliminacje każdej konfederacji w każdym roku
for (let r = 2031; r <= DO - 4; r++) {
  const el = W.filter((w) => /^(el|ic)/.test(w.id) && rokId(w.id) === r).map((w) => w.id);
  ok(el.length > 0, `${r}: brak jakichkolwiek eliminacji`);
}
info.push(`katalog 2026–${DO}: ${W.length} wpisów w ${tKat.toFixed(0)} ms, ${rodzin} rodzin cyklicznych bez dziur, turnieje finałowe ${fin} (z eliminacjami ${zEl}, bez eliminacji z powodem ${bezEl})`);
{ const pr = ["ms2198", "euro2200", "pna2199", "pa2200", "gc2199", "copa2200", "ofc2200", "meu21-2199", "meu19-2200", "msk2199", "msu20-2199", "io2200", "chan2199", "pau17-2200"];
  info.push("  przykłady: " + pr.map((id) => `${id} ← ${poId.get(id)?.kw?.join("+") ?? poId.get(id)?.bezEl ?? "BRAK"}`).join("; ")); }
ok(eliminacjeTurnieju("ms2202").kw?.length === 7, "ms2202: oczekiwane eliminacje 6 konfederacji + baraż międzykontynentalny");

// ═════ (2) gospodarze i tożsamość do horyzontu ═════
{
  const t0 = performance.now(); const ctxA = nowyCtx("horyzont-A"), ctxB = nowyCtx("horyzont-A"), ctxC = nowyCtx("horyzont-C");
  const cykle = (Object.keys(CYKL) as KluczT[]); let dec = 0, toz = 0;
  const cyklToz = new Set(KATALOG.filter((r) => r.cykl && (r.typ === "turniej" || r.typ === "finaly")).map((r) => r.cykl!));
  for (const k of cykle) {
    const imiona = new Map<string, number>(), hasla = new Map<string, number>(), loga = new Map<string, number>();
    let ost = 0;
    for (let rok = 2027; rok <= DO; rok++) {
      const a = decyzja(ctxA, k, rok); if (!a) continue;
      dec++; ost = rok;
      const b = decyzja(ctxB, k, rok);
      ok(JSON.stringify(a.kraje) === JSON.stringify(b?.kraje), `${k} ${rok}: gospodarze niedeterministyczni`);
      ok(a.kraje.length > 0 && a.kraje.every((x) => PO_KODZIE[x]), `${k} ${rok}: gospodarze ${a.kraje.join(",")}`);
      if (!cyklToz.has(k) || rok < 2031) continue;
      const p = pelnaEdycjaCyklu(undefined, k, rok, a.kraje); if (!p?.generowana) continue;
      toz++;
      const q = pelnaEdycjaCyklu(undefined, k, rok, [...a.kraje])!;
      ok(p.logo?.svg === q.logo?.svg && p.toz.haslo.en === q.toz.haslo.en && p.maskotki.map((m) => m.imie).join() === q.maskotki.map((m) => m.imie).join(), `${k} ${rok}: tożsamość niedeterministyczna`);
      for (const m of p.maskotki) { if (m.prawdziwa && m.imie === "Volar") continue; /* prawdziwa stała maskotka federacji CONCACAF (od 2025) — z założenia ta sama */ const x = imiona.get(m.imie); ok(x == null, `${k}: maskotka ${m.imie} ${rok} = ${x}`); imiona.set(m.imie, rok); }
      const h = hasla.get(p.toz.haslo.en); ok(h == null, `${k}: hasło ${rok} = ${h}`); hasla.set(p.toz.haslo.en, rok);
      const l = loga.get(p.logo!.svg); ok(l == null, `${k}: logo ${rok} = ${l}`); loga.set(p.logo!.svg, rok);
    }
    ok(ost >= DO - 8, `${k}: ostatnia decyzja gospodarzy ${ost}`);
  }
  // inne ziarno kariery — inni gospodarze przynajmniej w części edycji (nie stała lista)
  let rozne = 0; for (let rok = 2042; rok <= DO; rok += 4) if (decyzja(ctxA, "ms", rok)?.kraje.join() !== decyzja(ctxC, "ms", rok)?.kraje.join()) rozne++;
  ok(rozne > 5, `gospodarze MŚ: dwa ziarna dają prawie te same edycje (${rozne} różnic)`);
  info.push(`gospodarze: ${dec} decyzji w ${cykle.length} cyklach do ${DO}, tożsamość ${toz} edycji (unikalna i deterministyczna) — ${(performance.now() - t0).toFixed(0)} ms`);
}

// ═════ (3) świat: przebieg od startu i przebieg daleki ═════
interface Wynik { swiat: number[]; gosp: number[]; msDzien: number; edycji: number; sprawdzonychEl: number; sprawdzonychT: number }
function przebieg(etykieta: string, od: number | null, lat: number): Wynik {
  const s = nowaGra("Horyzont") as StanGry; rozpocznijKariere(s, s.ligi[0].kluby[3]);
  const sw = stanSwiata(s);
  let start = sw.dzien + 1;
  if (od) { sw.dzien = zIso(`${od}-01-01`) - 1; start = sw.dzien + 1; }
  const r0 = Number(isoZNr(start).slice(0, 4));
  const swiat: number[] = [], gosp: number[] = []; let dni = 0, tOst = 0, dniOst = 0; const sprawdzone = new Set<string>(); let nEl = 0, nT = 0;
  const rozG = () => JSON.stringify((s as StanGry & { gospodarzeTurniejow?: unknown }).gospodarzeTurniejow ?? {}).length;
  const sprawdz = () => {
    for (const e of Object.values(sw.edycje)) {
      if (sprawdzone.has(e.id) || e.rok < r0 + 2) continue;
      const w = poId.get(e.id);
      // eliminacje z liczbą miejsc
      const m = Number(e.inne?.miejsca?.[0] ?? 0);
      if (m && e.stan === "koniec") { sprawdzone.add(e.id); nEl++; ok(e.awans?.length === m, `${etykieta}: ${e.id} — awans ${e.awans?.length} drużyn przy ${m} miejscach`); ok(new Set(e.awans).size === e.awans!.length, `${etykieta}: ${e.id} — powtórzona drużyna w awansie`); }
      // turniej finałowy z eliminacjami: uczestnicy z eliminacji (albo gospodarze), liczba = miejsca
      if (w?.fin && w.kw?.length && e.grupy.length && w.kw.every((k) => /^(el|ic)/.test(k))) {
        sprawdzone.add(e.id); nT++;
        const ucz = [...new Set(e.grupy.flatMap((g) => g.d))];
        const el = w.kw.map((k) => sw.edycje[k]);
        if (!ok(el.every((x) => x && x.stan === "koniec"), `${etykieta}: ${e.id} utworzony przed końcem eliminacji (${w.kw.filter((k) => sw.edycje[k]?.stan !== "koniec").join(", ")})`)) continue;
        const pula = new Set([...(e.gosp ?? []), ...el.flatMap((x) => [...(x!.awans ?? []), ...(x!.inne?.baraz ?? [])])]);
        const obcy = ucz.filter((k) => !pula.has(k));
        ok(obcy.length === 0, `${etykieta}: ${e.id} — uczestnicy spoza eliminacji: ${obcy.join(", ")} (gospodarze ${(e.gosp ?? []).join(",")}; ${w.kw.map((k, i) => `${k}: ${el[i]!.awans?.length ?? 0}`).join(", ")})`);
        const zM = el.map((x) => Number(x!.inne?.miejsca?.[0] ?? 0));
        const miejsca = zM.every((x) => x > 0) ? zM.reduce((a, b) => a + b, 0) : (e.par?.grup ?? e.grupy.length) * 4;
        ok(ucz.length === miejsca || e.def === "goldcup" && ucz.length === 16, `${etykieta}: ${e.id} — ${ucz.length} uczestników przy ${miejsca} miejscach`);
      }
    }
  };
  for (let r = r0; r < r0 + lat; r++) for (let mies = 1; mies <= 12; mies++) {
    const t = `${r}-${String(mies).padStart(2, "0")}-01`; if (zIso(t) < start) continue;
    const d = zIso(t) - sw.dzien; const t1 = performance.now(); swiatDo(s, t); dni += d;
    if (r === r0 + lat - 1) { tOst += performance.now() - t1; dniOst += d; } // czas dnia — ostatni rok (bez jednorazowego wyliczenia historii gospodarzy)
    sprawdz();
    if (mies === 8) { swiat.push(JSON.stringify(sw).length); gosp.push(rozG()); }
  }
  const msDzien = tOst / Math.max(1, dniOst);
  const edycji = Object.keys(sw.edycje).length; const kb = (x: number) => (x / 1024).toFixed(0);
  info.push(`${etykieta}: ${r0}–${r0 + lat - 1}, ${msDzien.toFixed(2)} ms/dzień (ostatni rok), edycji w zapisie ${edycji}; zapis świata (1.08) ${swiat.map(kb).join(" → ")} KB, gospodarzy ${gosp.map(kb).join(" → ")} KB; sprawdzone eliminacje ${nEl}, turnieje ${nT}`);
  return { swiat, gosp, msDzien, edycji, sprawdzonychEl: nEl, sprawdzonychT: nT };
}
if (!BEZ_SWIATA) {
  process.env.SWIAT_DEBUG = "1";
  const a = przebieg("świat od startu", null, LATA);
  const b = przebieg("świat daleki", DALEKO, LATA_D);
  ok(a.sprawdzonychEl > 20 && b.sprawdzonychEl > 20, `za mało sprawdzonych eliminacji (${a.sprawdzonychEl} / ${b.sprawdzonychEl})`);
  ok(a.sprawdzonychT > 10 && b.sprawdzonychT > 10, `za mało sprawdzonych turniejów (${a.sprawdzonychT} / ${b.sprawdzonychT})`);
  const mx = (t: number[]) => Math.max(...t), kb = (x: number) => `${(x / 1024).toFixed(0)} KB`;
  // świat: daleki przebieg nie większy niż ustalony stan przebiegu od startu; gospodarze: bez wzrostu w dalekim przebiegu (okno 65 lat)
  ok(mx(b.swiat) <= 1.5 * mx(a.swiat), `zapis świata rośnie: daleki ${kb(mx(b.swiat))} vs od startu ${kb(mx(a.swiat))}`);
  // stan ustalony: edycje starsze niż 12 lat są przycinane — po ~12 latach zapis przestaje rosnąć (pomiar 2027–2046: 1,3–1,4 MB od 2039)
  const n = a.swiat.length; if (n >= 12) ok(a.swiat[n - 1] <= 1.15 * a.swiat[n - 4], `zapis świata wciąż rośnie po ${n} latach: ${a.swiat.map(kb).join(" → ")}`);
  ok(b.gosp[b.gosp.length - 1] <= 1.15 * b.gosp[0], `zapis gospodarzy rośnie w dalekim przebiegu: ${b.gosp.map(kb).join(" → ")}`);
  ok(b.msDzien <= 2.5 * a.msDzien + 0.5, `dzień świata zwalnia z rokiem kariery: ${b.msDzien.toFixed(2)} vs ${a.msDzien.toFixed(2)} ms`);
}

for (const x of info) console.log(x);
if (bledy.length) { console.log(`BŁĘDY (${bledy.length}):`); for (const b of bledy.slice(0, 80)) console.log("  " + b); process.exit(1); }
console.log("OK — 0 błędów");
export type { Edycja };
