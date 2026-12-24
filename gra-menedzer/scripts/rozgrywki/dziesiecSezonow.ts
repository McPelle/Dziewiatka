// [rozgrywki] Tester rozgrywek na N sezonów (domyślnie 10): kariera menedżera „Dalej” do końca sezonu, przełom sezonu (nowySezon).
// Na koniec każdego sezonu (tabela przed przełomem) i po przełomie (nowe składy lig) sprawdza dla każdego szczebla ścieżki
// (s.ligi: EK → klasa C):
//  • liczba drużyn: EK–IV liga stała jak na starcie; klasy niższe ±2 od startu (liczebność A/B/C waha się wg danych ZPN);
//  • awanse i spadki zgodne ze strefami regulaminu (engine/sezon.strefyTabeli): ile z szczebla i+1 weszło do i, ile z i spadło;
//    różnica tłumaczona barażami (zakres barażu) — poza nim ✗;
//  • województwo: na szczeblach regionalnych (poziom ≥ 5) wszystkie kluby z województwa ścieżki; brak klubu w dwóch ligach;
//  • puchary: Puchar Polski / regionalny — zdobywca ustalony na koniec sezonu (gdy klub gracza nie gra w PP, zdobywca z drabinki).
// Wynik: tabela ✓/✗ na sezon i szczebel; kod wyjścia 1 przy ✗.
//   npx tsx scripts/rozgrywki/dziesiecSezonow.ts [--sezony 10] [--ziarno 2026] [--sciezka krakow-i]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra, tabelaLigi } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego, strefyTabeli } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { AWANSE_SPOZA_STREFY } = await import("../../src/engine/generatorAwansowSpadkow/awanseSpozaStrefy");
  const N = Number(arg("--sezony", "10")), ziarno = Number(arg("--ziarno", "2026"));
  const sc = SCIEZKI.find((x) => x.id === arg("--sciezka", "krakow-i"))!;
  ustawZiarno(ziarno);
  const s = nowaGra("Rozgrywki", sc);
  const kl = Object.values(s.kluby).find((k) => k.poziom === 6 && !k.rezerwaDla && !k.pozaPiramida)!; rozpocznijKariere(s, kl.id);
  const rozmiar0 = s.ligi.map((l) => l.kluby.length), wojSc = s.kluby[s.ligi[s.ligi.length - 1].kluby[0]]?.woj;
  const wiersze: { sezon: number; poziom: number; nazwa: string; n: number; awans: string; spadek: string; woj: string; ok: boolean }[] = [];
  const bledy: string[] = []; const puchary: string[] = []; const kaskady: string[] = []; const baraze: string[] = []; let rezerwyOk = 0, rezerwyPominiete = 0;
  for (let sez = 0; sez < N; sez++) {
    for (let d = 0; d < 700 && !s.koniecSezonu; d++) { if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (w) przejmijKlub(s, w); else break; } dalejDzien(s); }
    if (!s.koniecSezonu) { bledy.push(`sezon ${s.sezon}: nie doszedł do końca w 700 dniach`); break; }
    const przed = s.ligi.map((l) => ({ poziom: l.poziom, nazwa: l.nazwa, tab: tabelaLigi(s, l).map((w) => w.klubId), n: l.kluby.length }));
    const str = przed.map((l) => strefyTabeli(s, l.poziom, l.n));
    const pp = s.puchar;
    if (!pp?.zdobywcaRegion) bledy.push(`sezon ${s.sezon}: brak zdobywcy PP ZPN (regionalny puchar musi być rozegrany zawsze)`);
    if (!pp?.zdobywcaGlowny) bledy.push(`sezon ${s.sezon}: brak zdobywcy STS PP`);
    puchary.push(`${s.sezon} (klub gracza: poziom ${s.kluby[s.mojKlub]?.poziom}, faza ${pp?.faza ?? "—"}): ${pp ? `PP region: ${pp.zdobywcaRegion ? s.kluby[pp.zdobywcaRegion]?.nazwa ?? pp.zdobywcaRegion : "—"}, PP: ${pp.zdobywcaGlowny ? s.kluby[pp.zdobywcaGlowny]?.nazwa ?? pp.zdobywcaGlowny : "—"}` : "brak stanu pucharu"}`);
    const sezonStary = s.sezon;
    nowySezon(s);
    const po = s.ligi.map((l) => new Set(l.kluby));
    const gdzie = new Map<string, number>(); let dup = 0; s.ligi.forEach((l, i) => l.kluby.forEach((id) => { if (gdzie.has(id)) dup++; gdzie.set(id, i); }));
    if (dup) bledy.push(`sezon ${sezonStary}: ${dup} klubów w dwóch ligach naraz`);
    // [rozgrywki] rezerwy (PZPN IX/140 § 2 ust. 7–8): drużyna rezerw gra co najmniej klasę niżej niż pierwszy zespół —
    // awans rezerw zablokowany, gdy pierwszy zespół jest szczebel wyżej; spadek pierwszego zespołu do klasy rezerw → rezerwy niżej
    for (const [id, i] of gdzie) { const k = s.kluby[id]; if (!k?.rezerwaDla) continue; const j = gdzie.get(k.rezerwaDla);
      if (j !== undefined && j >= i) bledy.push(`sezon ${sezonStary}: rezerwy ${k.nazwa} (${s.ligi[i].nazwa}) nie niżej niż pierwszy zespół (${s.ligi[j].nazwa})`); else if (j !== undefined) rezerwyOk++; }
    for (const w of AWANSE_SPOZA_STREFY.wpisy) if (w.sezon === sezonStary) rezerwyPominiete += w.pominieteRezerwy.length;
    // [rozgrywki] baraże na granicach centralnych (regulamin 1., 2. i 3. Ligi, terminarze PZPN 2026/27): 1. Liga → Ekstraklasa
    // i 2. Liga → 1. Liga — miejsca 1–2 + zwycięzca baraży 3.–6. (dokładnie 3); 3. Liga → 2. Liga — mistrz grupy + najwyżej
    // wicemistrz po barażach; 2. Liga: spadek 15.–18. + 13./14. po przegranych barażach (4–6)
    for (const i of [0, 1, 2]) { const g = przed[i], d = przed[i + 1], st = str[i + 1]; if (!g || !d || !st) continue;
      const weszli = d.tab.filter((id) => po[i].has(id)), poz = weszli.map((id) => d.tab.indexOf(id) + 1);
      const okZ = poz.every((p) => p <= (st.barazA ? st.barazA[1] : st.awans)) || AWANSE_SPOZA_STREFY.wpisy.some((w) => w.sezon === sezonStary && w.i === i);
      const wyj = AWANSE_SPOZA_STREFY.wpisy.some((w) => w.sezon === sezonStary && w.i === i); // rezerwy / licencja / wycofanie — z przyczyną w rejestrze
      const okL = wyj || (i < 2 ? weszli.length === st.awans + 1 : weszli.length >= 1 && weszli.length <= 2 && poz.includes(1));
      baraze.push(`${sezonStary} ${d.nazwa.slice(0, 16)} → ${g.nazwa.slice(0, 16)}: z miejsc ${poz.sort((a, b) => a - b).join(",")}${okZ && okL ? "" : " ✗"}`);
      if (!okZ || !okL) bledy.push(`sezon ${sezonStary}: awanse ${d.nazwa} → ${g.nazwa} z miejsc ${poz.join(",")} (regulamin: 1–${st.awans}${st.barazA ? ` + baraże ${st.barazA.join("–")}` : ""})`); }
    { const g = przed[2]; if (g) { const spadli = g.tab.filter((id) => !po[2].has(id) && !po[1].has(id)).map((id) => g.tab.indexOf(id) + 1);
      if (spadli.length < 4 || spadli.length > 6 || spadli.some((p) => p < 13)) bledy.push(`sezon ${sezonStary}: spadki z ${g.nazwa} z miejsc ${spadli.join(",")} (regulamin: 15–18 + 13./14. po barażach)`); } }
    przed.forEach((l, i) => {
      const n = s.ligi[i]?.kluby.length ?? 0, okN = l.poziom <= 5 ? n === rozmiar0[i] : Math.abs(n - rozmiar0[i]) <= 2;
      // awanse z szczebla i+1 do i (górne miejsca tabeli niższej ligi teraz w lidze i)
      const nizej = przed[i + 1], st = str[i + 1];
      let awOk = true, awTxt = "—";
      if (nizej && st) { const weszli = nizej.tab.filter((id) => po[i].has(id)).length, poz = nizej.tab.slice(0, st.awans).filter((id) => po[i].has(id)).length;
        const max = st.awans + (st.barazA ? st.barazA[1] - st.barazA[0] + 1 : 0) + (st.dodatkoweAwanse ?? 0);
        // ponad strefę przy stałej liczebności ligi = kaskada uzupełnień (z ligi wyżej spadło więcej / mniej klubów z okręgu,
        // uchwały ZPN o uzupełnieniu lig) — ostrzeżenie, nie błąd; poniżej strefy (minus baraż) — błąd
        awOk = weszli >= Math.max(0, st.awans - (st.barazA ? 1 : 0) - 1) && (weszli <= max || n === rozmiar0[i]); if (weszli > max) {
          // każdy awans ponad strefę musi mieć przyczynę z regulaminu w rejestrze silnika (wycofanie/fuzja, licencja, spadki
          // zależne — uzupełnienie, degradacja, pominięte rezerwy); bez niej — błąd kaskady
          const rej = AWANSE_SPOZA_STREFY.wpisy.filter((w) => w.sezon === sezonStary && w.i === i && (w.powod !== "rezerwy" || w.pominieteRezerwy.length));
          const ponad = nizej.tab.filter((id) => po[i].has(id)).slice(max);
          const bez = ponad.filter((id) => !rej.some((w) => w.id === id));
          const pow = ponad.map((id) => `${s.kluby[id]?.nazwa ?? id} (${nizej.tab.indexOf(id) + 1}.: ${rej.find((w) => w.id === id)?.powod ?? "BRAK PRZYCZYNY"})`).join(", ");
          kaskady.push(`${sezonStary} poziom ${l.poziom + 1} → ${l.poziom}: ${weszli} > strefa ${max} — ${pow}`);
          if (bez.length) { awOk = false; }
        } awTxt = `${weszli} (strefa ${st.awans}${st.barazA ? `+baraż ${st.barazA.join("–")}` : ""}, z top ${poz})`; }
      let spOk = true, spTxt = "—";
      const sti = str[i]; if (sti && i < s.ligi.length - 1) { const spadli = l.tab.filter((id) => !po[i].has(id) && !(i > 0 && po[i - 1].has(id))).length; // w dół: do ligi ścieżki albo do sąsiedniej grupy / ligi swojego województwa (poza ścieżką)
        const max = sti.spadek + (sti.barazU ? sti.barazU[1] - sti.barazU[0] + 1 : 0) + 1; spOk = spadli <= max && spadli >= Math.max(0, sti.spadek - 2); spTxt = `${spadli} (strefa ${sti.spadek}${sti.barazU ? `+baraż ${sti.barazU.join("–")}` : ""})`; }
      const pozaWoj = l.poziom >= 5 && wojSc ? s.ligi[i].kluby.filter((id) => s.kluby[id]?.woj && s.kluby[id].woj !== wojSc).length : 0;
      const ok = okN && awOk && spOk && pozaWoj === 0;
      wiersze.push({ sezon: sezonStary, poziom: l.poziom, nazwa: l.nazwa.slice(0, 34), n, awans: awTxt, spadek: spTxt, woj: l.poziom >= 5 ? `${pozaWoj} poza` : "—", ok });
      if (!ok) bledy.push(`sezon ${sezonStary} poziom ${l.poziom} (${l.nazwa}): n ${n}/${rozmiar0[i]}${okN ? "" : " ✗"}, awanse ${awTxt}${awOk ? "" : " ✗"}, spadki ${spTxt}${spOk ? "" : " ✗"}, poza województwem ${pozaWoj}`);
    });
  }
  console.table(wiersze.map((w) => ({ ...w, ok: w.ok ? "✓" : "✗" })));
  console.log("PUCHARY:\n  " + puchary.join("\n  "));
  console.log("BARAŻE (granice centralne):\n  " + baraze.join("\n  "));
  console.log(`REZERWY: ${rezerwyOk} sprawdzeń drużyn rezerw poniżej pierwszego zespołu, ${rezerwyPominiete} pominiętych przy awansie (prawo awansu przeszło dalej)`);
  if (kaskady.length) console.log(`⚠ awanse ponad strefę przy stałej liczebności (kaskada uzupełnień, ${kaskady.length}):\n  ` + kaskady.join("\n  "));
  if (bledy.length) { console.log(`\n✗ ${bledy.length}:\n  ` + bledy.join("\n  ")); process.exit(1); }
  console.log(`\n✓ rozgrywki: ${N} sezonów, ${wiersze.length} wierszy bez błędów`);
}
void main();
