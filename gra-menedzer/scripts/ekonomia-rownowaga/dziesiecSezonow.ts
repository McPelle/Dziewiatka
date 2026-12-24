// P92 (2.1.18): równowaga ekonomii AI ↔ gracz w długiej grze — N sezonów (domyślnie 10) „Dalej” w karierze menedżera
// i w karierze zawodnika (ten sam świat, ziarno). Kariery „grane” różnią się od symulowanych tylko rozgrywaniem meczów —
// kod finansów (dzień, kolejka, przełom sezonu, nadzorFinansowy) jest wspólny, więc wystarczą dwie kariery symulowane.
// Mierzy na koniec każdego sezonu: średnią pensję (inflacja płac), odsetek klubów AI pod kreską, medianę salda AI
// względem przychodów planu, zakazy rejestracji, postępowania restrukturyzacyjne i upadłości (nadzorFinansowy).
// Progi (README): upadłości ≤ 1% aktywnych klubów na sezon, pod kreską ≤ 30%, inflacja płac ≤ +60% w 10 sezonów,
// mediana salda AI ≤ 3× roczne przychody (brak „nieskończonych pieniędzy”), saldo klubu gracza ≤ max(1, 2× p90 AI).
//   npx tsx scripts/ekonomia-rownowaga/dziesiecSezonow.ts [--sezony 10] [--ziarno 2026] [--kariery m,z] [--sciezka krakow-i]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra, widzowiePoziomu } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const KZ = await import("../../src/engine/karieraZawodnika");
  const { budzetKlubu } = await import("../../src/engine/generatorFinansow");
  const NF = await import("../../src/engine/nadzorFinansowy");
  const { placeWyplacane, kolejekKlubu } = await import("../../src/engine/generatorFinansow/budzet");
  const { wpisyTransferow } = await import("../../src/engine/rejestrTransferow");
  const N = Number(arg("--sezony", "10")), ziarno = Number(arg("--ziarno", "2026"));
  const sc = SCIEZKI.find((x) => x.id === arg("--sciezka", "krakow-i"))!;
  const bledy: string[] = [];
  for (const kariera of arg("--kariery", "m,z").split(",")) {
    ustawZiarno(ziarno);
    let s = nowaGra("Ekonomia", sc);
    if (kariera === "m") { const kl = Object.values(s.kluby).find((k) => k.poziom === 4 && !k.rezerwaDla && !k.pozaPiramida)!; rozpocznijKariere(s, kl.id); }
    else { const kl = KZ.klubyStartowe(s, "amator")[0]; s = KZ.stworzKariereZawodnika(s, { imie: "Jan", nazwisko: "Ekonomiczny", dataUr: "01.03.2006", pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId }); }
    const dzien = () => (kariera === "z" ? KZ.dalejDzienZawodnika(s) : dalejDzien(s));
    const pens0 = srPensja(); const upadli = new Set<string>();
    console.log(`— kariera ${kariera === "m" ? "menedżera" : "zawodnika"} (ziarno ${ziarno})`);
    for (let n = 0; n < N; n++) {
      for (let d = 0; d < 600 && !s.koniecSezonu; d++) {
        if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (w) przejmijKlub(s, w); else break; }
        dzien();
      }
      const ai = Object.values(s.kluby).filter((k) => k.id !== s.mojKlub && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !k.wycofany);
      const pod = ai.filter((k) => k.kasa < 0).length / ai.length;
      const rel = ai.map((k) => k.kasa / Math.max(1000, budzetKlubu(s, k).przychodyRazem)).sort((a, b) => a - b);
      const med = rel[Math.floor(rel.length / 2)], p90 = rel[Math.floor(rel.length * 0.9)];
      const st = NF.stanNF(s).kluby;
      const zakazy = Object.values(st).filter((x) => x.zakaz?.trwa || x.zakazLic != null).length;
      const restr = Object.values(st).filter((x) => x.upad && x.upad.etap !== "upadlosc").length;
      const nowiUp = Object.entries(st).filter(([id, x]) => x.upad?.etap === "upadlosc" && !upadli.has(id)).map(([id]) => id); nowiUp.forEach((id) => upadli.add(id));
      const mk = s.kluby[s.mojKlub]; const mRel = mk ? mk.kasa / Math.max(1000, budzetKlubu(s, mk).przychodyRazem) : 0;
      const infl = srPensja() / pens0 - 1;
      console.log(`  sezon ${s.sezon}: pensje ${(infl * 100).toFixed(1)}% · AI pod kreską ${(pod * 100).toFixed(1)}% · saldo/przychody mediana ${med.toFixed(2)} p90 ${p90.toFixed(2)} · gracz ${mRel.toFixed(2)} · zakazy ${zakazy} · restrukturyzacje ${restr} · upadłości +${nowiUp.length}`);
      // sesja 6 (--liga1): budżety klubów I ligi (przychody planu) i frekwencja modelu (bez losowania) — kalibracja WIDZOWIE[1]
      // wg „Finansowa pierwsza liga 2025/2026” (Grant Thornton z Pierwszą Ligą Piłkarską): przychody ogółem 8,7–56 mln zł, średnio 20 mln; frekwencja 5 337
      if (process.argv.includes("--liga1")) {
        const L1 = s.ligi[1]?.kluby.map((id) => s.kluby[id]).filter(Boolean) ?? [];
        const pr = L1.map((k) => budzetKlubu(s, k).przychodyRazem).sort((a, b) => a - b);
        const fr = L1.map((k) => Math.min(k.pojemnosc, widzowiePoziomu(s, 2) * (0.5 + k.renoma * 0.7) * 0.9));
        const mln = (x: number) => (x / 1e6).toFixed(1);
        console.log(`    I liga: przychody planu min ${mln(pr[0])} · mediana ${mln(pr[Math.floor(pr.length / 2)])} · średnio ${mln(pr.reduce((a, b) => a + b, 0) / pr.length)} · max ${mln(pr[pr.length - 1])} mln zł · frekwencja modelu ${Math.round(fr.reduce((a, b) => a + b, 0) / fr.length)}`);
      }
      // 2.1.21 (--poziomy): skala ekonomii szczebli vs raporty Grant Thornton 2025/26 („Ekstraklasa Piłkarskiej Ligi”, „Finansowa
      // pierwsza liga”): przychody planu na klub, fundusz płac zawodników na sezon, płace/przychody, wpływy z transferów szczebla
      // (sprzedaże do innych klubów gry + za granicę) — GT: Ekstraklasa ~88 mln / ~46 mln / ~0,5 / 301 mln; I liga ~20 mln / ~16 mln / ~0,8 / 19 mln
      if (process.argv.includes("--poziomy")) {
        const poNazwie = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k]));
        const w = wpisyTransferow(s).filter((x) => x.s === s.sezon && (x.k ?? 0) > 0);
        const mln = (x: number) => (x / 1e6).toFixed(1);
        for (const p of [1, 2, 3, 4]) {
          const L = (s.ligi[p - 1]?.kluby ?? []).map((id) => s.kluby[id]).filter(Boolean);
          if (!L.length) continue;
          const pr = L.map((k) => budzetKlubu(s, k).przychodyRazem), pl = L.map((k) => placeWyplacane(s, k) * kolejekKlubu(s, k));
          const sr = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
          const med = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
          const sprz = w.filter((x) => x.od && poNazwie.get(x.od)?.poziom === p && !poNazwie.get(x.od)?.rezerwaDla);
          const zagr = sprz.filter((x) => x.do && !poNazwie.has(x.do));
          const kasa = L.map((k) => k.kasa);
          console.log(`    szczebel ${p}: przychody planu śr. ${mln(sr(pr))} (mediana ${mln(med(pr))}) · płace śr. ${mln(sr(pl))} (mediana ${mln(med(pl))}) · płace/przychody ${(sr(pl) / sr(pr)).toFixed(2)} · sprzedaże ${mln(sprz.reduce((a, x) => a + x.k!, 0))} (za granicę ${zagr.length} za ${mln(zagr.reduce((a, x) => a + x.k!, 0))}) · kasa śr. ${mln(sr(kasa))} mln zł`);
        }
      }
      if (nowiUp.length > ai.length * 0.01) bledy.push(`${kariera}/${s.sezon}: masowe upadłości (${nowiUp.length})`);
      if (pod > 0.3) bledy.push(`${kariera}/${s.sezon}: ${(pod * 100).toFixed(0)}% klubów AI pod kreską`);
      if (mRel > Math.max(1, p90 * 2)) bledy.push(`${kariera}/${s.sezon}: klub gracza ${mRel.toFixed(2)}× przychodów — ponad 2× p90 klubów AI (akumulacja bez hamulca)`);
      if (med > 3) bledy.push(`${kariera}/${s.sezon}: mediana salda AI ${med.toFixed(2)}× przychodów (nieograniczone pieniądze)`);
      if (n === N - 1 && infl > 0.6) bledy.push(`${kariera}: inflacja płac ${(infl * 100).toFixed(0)}% w ${N} sezonów`);
      if (s.koniecSezonu) nowySezon(s); else { bledy.push(`${kariera}/${s.sezon}: sezon nie doszedł do końca`); break; }
    }
    function srPensja() { const p = Object.values(s.zawodnicy).filter((z) => z.klubId && s.kluby[z.klubId] && !s.kluby[z.klubId].pozaPiramida).map((z) => z.pensja ?? 0); return p.reduce((a, b) => a + b, 0) / Math.max(1, p.length); }
  }
  console.log(bledy.length ? `BŁĘDY (${bledy.length}):\n  ${bledy.join("\n  ")}` : "OK — bez masowych upadłości i bez nieograniczonych pieniędzy");
  process.exit(bledy.length ? 1 : 0);
}
main();
