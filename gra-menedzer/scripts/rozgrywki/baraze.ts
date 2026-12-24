// [rozgrywki] Tester baraży PZPN na granicach centralnych — kariera „Dalej” dzień po dniu przez N sezonów (domyślnie 3).
// Format wg Regulaminu rozgrywek o mistrzostwo 1. Ligi, 2. Ligi i 3. Ligi 2026/27 (uchwała Zarządu PZPN VI/78 z 14.05.2026)
// i Regulaminu Ekstraklasy (spadek 16.–18., bez baraży o utrzymanie):
//  • o Ekstraklasę: 1. Liga 1.–2. awans bezpośrednio, 3.–6. baraże: półfinały 3–6 i 4–5 (jeden mecz u wyżej sklasyfikowanego),
//    finał u wyżej sklasyfikowanego zwycięzcy; remis → dogrywka, dalej remis → rzuty karne; 16.–18. 1. Ligi spada;
//  • o 1. Ligę: 2. Liga — to samo (1.–2. + zwycięzca baraży 3.–6.);
//  • o 2. Ligę: mistrz grupy 3. Ligi awansuje; wicemistrzowie 4 grup — I etap (jeden mecz, pary i gospodarze losowani,
//    dogrywka i karne); II etap — dwumecze zwycięzców z 13. i 14. drużyną 2. Ligi (pierwszy mecz u drużyny 3. Ligi,
//    po rewanżu dogrywka i karne); 2. Liga 15.–18. spada + przegrani dwumeczów.
// Sprawdza: uczestników wg miejsc (bez rezerw, które nie mogą awansować), gospodarzy, rozstrzygnięcia (remis → dogrywka → karne,
// zwycięzca zgodny z wynikiem), skład lig po przełomie (awanse/spadki), liczebność lig (18), terminy baraży w kalendarzu.
//   npx tsx scripts/rozgrywki/baraze.ts [--sezony 3] [--sciezka krakow-i] [--ziarno 2026] [--poziom 6]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra, tabelaLigi } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const S = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { dziennikBarazy, terminyBarazy } = await import("../../src/engine/generatorAwansowSpadkow/wydarzenia");
  const { przepisyLigi } = await import("../../src/engine/generatorAwansowSpadkow");
  const { dateKolejki, kalendarzSzczebla } = await import("../../src/engine/kalendarz");
  const { brakLicencjiNaAwansKlubu } = await import("../../src/engine/licencjaKlubu");
  const N = Number(arg("--sezony", "3"));
  ustawZiarno(Number(arg("--ziarno", "2026")));
  const s = nowaGra("Baraże", SCIEZKI.find((x) => x.id === arg("--sciezka", "krakow-i"))!);
  const kl = Object.values(s.kluby).find((k) => k.poziom === Number(arg("--poziom", "6")) && !k.rezerwaDla && !k.pozaPiramida)!; S.rozpocznijKariere(s, kl.id);
  let ok = 0; const bledy: string[] = []; const log: string[] = [];
  const spr = (warunek: boolean, opis: string) => { if (warunek) { ok++; log.push(`  ✓ ${opis}`); } else { bledy.push(opis); log.push(`  ✗ ${opis}`); } };
  const nm = (id: string) => s.kluby[id]?.nazwa ?? id;
  /** Wynik meczu/dwumeczu z dziennika: zwycięzca zgodny z bramkami, remis → dogrywka (gdy przewidziana) → karne. */
  const rozstrzygniecie = (w: { dom: string; gosc: string; wynik: string; zwyciezca: string; dogrywka: boolean; karne: boolean }, dwumecz: boolean): string | null => {
    const k = /k\. (\d+):(\d+)/.exec(w.wynik);
    let a: number, b: number;
    if (dwumecz) { const m = /\(dwumecz (\d+):(\d+)\)/.exec(w.wynik); if (!m) return `brak bilansu dwumeczu w „${w.wynik}”`; a = +m[1]; b = +m[2]; }
    else { const m = /^(\d+):(\d+)/.exec(w.wynik); if (!m) return `nieczytelny wynik „${w.wynik}”`; a = +m[1]; b = +m[2]; }
    if (a !== b) { if (k) return `karne mimo rozstrzygnięcia w grze (${w.wynik})`; return (a > b ? w.dom : w.gosc) === w.zwyciezca ? null : `zwycięzca ${w.zwyciezca} niezgodny z wynikiem ${w.wynik}`; }
    if (!w.dogrywka) return `remis ${w.wynik} bez dogrywki`;
    if (!k) return `remis po dogrywce bez rzutów karnych (${w.wynik})`;
    if (+k[1] === +k[2]) return `nierozstrzygnięta seria karnych (${w.wynik})`;
    return (+k[1] > +k[2] ? w.dom : w.gosc) === w.zwyciezca ? null : `zwycięzca ${w.zwyciezca} niezgodny z karnymi ${w.wynik}`;
  };
  // rezerwy nie awansują wyżej niż 2. Liga ani do ligi pierwszego zespołu (PZPN IX/140 § 2 ust. 7–8) — jak silnik (nowySezonWlasciwy)
  const mozeDo = (id: string, poziomDocel: number) => { const k = s.kluby[id]; if (!k?.rezerwaDla) return true; return poziomDocel > 2 && poziomDocel > (s.kluby[k.rezerwaDla]?.poziom ?? 99); };
  for (let n = 0; n < N; n++) {
    for (let i = 0; i < 800 && !s.koniecSezonu; i++) { if (s.zwolniony) { const w = S.wolneKlubyDlaZwolnionego(s)[0]; if (w) S.przejmijKlub(s, w); else break; } dalejDzien(s); }
    if (!s.koniecSezonu) { bledy.push(`sezon ${s.sezon}: nie doszedł do końca`); break; }
    for (let i = 0; i < 6 && S.barazDoRozegrania(s); i++) S.symulujBarazGracza(s); // baraże gracza (gdy jest w strefie) — symulacja
    const sezon = s.sezon; log.push(`Sezon ${sezon}/${(sezon + 1) % 100} (klub gracza: ${nm(s.mojKlub)}, poziom ${s.kluby[s.mojKlub].poziom})`);
    const T = s.ligi.slice(0, 4).map((l) => tabelaLigi(s, l).map((w) => w.klubId));
    const nazwy = s.ligi.slice(0, 4).map((l) => l.nazwa);
    const bezLic = new Set(T.slice(1, 4).flat().filter((id) => { const p = s.kluby[id].poziom; return p <= 4 && brakLicencjiNaAwansKlubu(s, id); }));
    if (bezLic.size) log.push(`  · bez licencji na wyższy szczebel: ${[...bezLic].map((id) => `${nm(id)} (${s.kluby[id].poziom}. poziom, ${T[s.kluby[id].poziom - 1].indexOf(id) + 1}.)`).join(", ")}`);
    // strefy tabeli (kolorowanie) zgodne z regulaminem
    { const z1 = S.strefyTabeli(s, 2, T[1].length), z2 = S.strefyTabeli(s, 3, T[2].length), z0 = S.strefyTabeli(s, 1, T[0].length);
      spr(z0.spadek === 3 && !z0.barazU, `strefy Ekstraklasy: spadek 3 (16.–18.), bez baraży o utrzymanie`);
      spr(z1.awans === 2 && z1.barazA?.join("-") === "3-6" && z1.spadek === 3 && !z1.barazU, `strefy 1. Ligi: awans 1.–2., baraż 3.–6., spadek 16.–18.`);
      spr(z2.awans === 2 && z2.barazA?.join("-") === "3-6" && z2.barazU?.join("-") === "13-14" && z2.spadek === 4, `strefy 2. Ligi: awans 1.–2., baraż 3.–6., baraż o utrzymanie 13.–14., spadek 15.–18.`); }
    // terminy baraży w kalendarzu (zaraz po ostatniej kolejce)
    for (const p of [2, 3]) {
      const l = s.ligi[p - 1]; const ost = dateKolejki(s.sezon, l.terminarz.length, l.terminarz.length - 1, kalendarzSzczebla(l.nazwa, l.poziom));
      const t = terminyBarazy(ost, przepisyLigi(s, p).baraze.oAwans); const dni = t.map((x) => Math.round((x.data.getTime() - ost.getTime()) / 864e5));
      spr(t.length === 2 && dni[0] === 4 && dni[1] === 7, `${l.nazwa}: ostatnia kolejka ${ost.toLocaleDateString("pl-PL")}, półfinały +${dni[0]} dni (${t[0]?.data.toLocaleDateString("pl-PL")}), finał +${dni[1]} (${t[1]?.data.toLocaleDateString("pl-PL")})`);
    }
    // bez licencji na wyższy szczebel: nie awansuje i nie gra w barażach o Ekstraklasę / 1. Ligę — miejsce bierze kolejna drużyna
    const E = [T[0], T[1].filter((id) => mozeDo(id, 1) && !bezLic.has(id)), T[2].filter((id) => mozeDo(id, 2) && !bezLic.has(id)), T[3].filter((id) => mozeDo(id, 3))];
    for (const p of [2, 3]) { const pom = T[p - 1].slice(0, 6).filter((id) => bezLic.has(id)); if (pom.length) log.push(`  · ${nazwy[p - 1]}: w strefie 1.–6. bez licencji ${pom.map((id) => `${nm(id)} (${T[p - 1].indexOf(id) + 1}.)`).join(", ")} — strefa przesunięta`); }
    S.nowySezon(s);
    const dz = dziennikBarazy(s).filter((w) => w.sezon === sezon);
    const zwyciezcaBarazy: (string | undefined)[] = [];
    // ——— baraże o Ekstraklasę (1. Liga) i o 1. Ligę (2. Liga) ———
    for (const p of [2, 3]) {
      const el = E[p - 1], liga = nazwy[p - 1];
      const wpisy = dz.filter((w) => w.liga === liga && /baraż o awans/.test(w.etap));
      const sf = wpisy.filter((w) => /półfinał/.test(w.etap)), fin = wpisy.filter((w) => /finał$/.test(w.etap) && !/półfinał/.test(w.etap));
      const oczek = [[el[2], el[5]], [el[3], el[4]]].map((x) => x.map(nm));
      spr(sf.length === 2 && oczek.every(([d, g]) => sf.some((w) => w.dom === d && w.gosc === g)),
        `${liga}: półfinały ${oczek.map(([d, g]) => `${d} (gosp.) – ${g}`).join(", ")} — w dzienniku: ${sf.map((w) => `${w.dom}–${w.gosc} ${w.wynik}`).join(", ") || "brak"}`);
      spr(!wpisy.some((w) => [...bezLic].some((id) => nm(id) === w.dom || nm(id) === w.gosc)), `${liga}: w barażach żadnego klubu bez licencji na wyższy szczebel`);
      for (const w of [...sf, ...fin]) { const e = rozstrzygniecie(w, false); spr(!e, `${liga}: ${w.etap} ${w.dom}–${w.gosc} ${w.wynik} → ${w.zwyciezca}${e ? ` — ${e}` : ""}`); }
      const zw = sf.map((w) => w.zwyciezca); const pozycja = (x: string) => el.findIndex((id) => nm(id) === x);
      const [fd, fg] = [...zw].sort((a, b) => pozycja(a) - pozycja(b));
      spr(fin.length === 1 && fin[0].dom === fd && fin[0].gosc === fg, `${liga}: finał u wyżej sklasyfikowanego — oczekiwany ${fd} (gosp.) – ${fg}, w dzienniku: ${fin.map((w) => `${w.dom}–${w.gosc}`).join(", ") || "brak"}`);
      zwyciezcaBarazy[p - 1] = fin[0] ? el.find((id) => nm(id) === fin[0].zwyciezca) : undefined;
    }
    // ——— baraże o 2. Ligę (I etap wicemistrzów 3. Ligi, II etap — dwumecze z 13. i 14. drużyną 2. Ligi) ———
    const t2 = T[2], wice3 = E[3][1], g13 = t2[12], g14 = t2[13];
    const e1 = dz.filter((w) => /baraż o 2\. Ligę — I etap/.test(w.etap)), e2 = dz.filter((w) => /baraż o 2\. Ligę — II etap/.test(w.etap));
    spr(e1.length >= 1 && e1.length <= 2 && e1.some((w) => w.dom === nm(wice3) || w.gosc === nm(wice3)), `I etap baraży o 2. Ligę: wicemistrz ${nazwy[3]} ${nm(wice3)} gra jeden mecz z wicemistrzem innej grupy — ${e1.map((w) => `${w.dom}–${w.gosc} ${w.wynik}`).join(", ") || "brak"}`);
    for (const w of e1) { const e = rozstrzygniecie(w, false); spr(!e, `I etap: ${w.dom}–${w.gosc} ${w.wynik} → ${w.zwyciezca}${e ? ` — ${e}` : ""}`); }
    const dwa = e2.filter((w) => /dwumecz z/.test(w.etap));
    if (dwa.length) { // ścieżka AI (gracz nie grał baraży o 2. Ligę)
      spr(dwa.length === 2 && [g13, g14].every((g) => dwa.some((w) => w.gosc === nm(g))), `II etap: dwumecze z 13. (${nm(g13)}) i 14. (${nm(g14)}) drużyną 2. Ligi, pierwszy mecz u drużyny 3. Ligi — ${dwa.map((w) => `${w.dom}–${w.gosc} ${w.wynik}`).join("; ")}`);
      for (const w of dwa) { const e = rozstrzygniecie(w, true); spr(!e, `II etap: ${w.dom}–${w.gosc} ${w.wynik} → ${w.zwyciezca}${e ? ` — ${e}` : ""}`); }
      spr(e1.filter((w) => w.zwyciezca === nm(wice3)).length === dwa.filter((w) => w.dom === nm(wice3)).length, `II etap gra wicemistrz ${nazwy[3]} tylko po wygranym I etapie`);
    } else log.push(`  · II etap baraży o 2. Ligę z udziałem gracza (${e2.length} wpisów) — sprawdzany tylko skład lig`);
    // ——— skład lig po przełomie ———
    const nowe = s.ligi.slice(0, 4).map((l) => new Set(l.kluby));
    const roz = (st: string[], ex: string[]) => { const a = [...st].filter((x) => !ex.includes(x)), b = ex.filter((x) => !st.includes(x)); return `${a.length ? `brak: ${a.map(nm).join(", ")}` : ""}${b.length ? ` nadmiar: ${b.map(nm).join(", ")}` : ""}`; };
    const awansE = [E[1][0], E[1][1], zwyciezcaBarazy[1]].filter(Boolean) as string[];
    const awans1 = [E[2][0], E[2][1], zwyciezcaBarazy[2]].filter(Boolean) as string[];
    const spadE = T[0].slice(15), spad1 = T[1].slice(15);
    const ocz0 = [...T[0].filter((id) => !spadE.includes(id)), ...awansE];
    const ocz1 = [...T[1].filter((id) => !spad1.includes(id) && !awansE.includes(id)), ...spadE, ...awans1];
    { const r0 = roz(ocz0, [...nowe[0]]), r1 = roz(ocz1, [...nowe[1]]);
      spr(!r0, `Ekstraklasa ${sezon + 1}/${(sezon + 2) % 100}: spadli ${spadE.map(nm).join(", ")}; awansowali ${awansE.map(nm).join(", ")} (1., 2., zwycięzca baraży)${r0 ? ` — ${r0}` : ""}`);
      spr(!r1, `1. Liga: spadli 16.–18. ${spad1.map(nm).join(", ")}; awans z 2. Ligi ${awans1.map(nm).join(", ")}${r1 ? ` — ${r1}` : ""}`); }
    { const zII = [...nowe[2]].filter((id) => T[3].includes(id)), spadII = t2.filter((id) => !nowe[2].has(id) && !nowe[1].has(id));
      const pozSp = spadII.map((id) => t2.indexOf(id) + 1).sort((a, b) => a - b);
      spr(pozSp.length >= 4 && pozSp.length <= 6 && [15, 16, 17, 18].every((x) => pozSp.includes(x)) && pozSp.every((x) => x >= 13), `2. Liga: spadek z miejsc ${pozSp.join(", ")} (15.–18. + przegrani dwumeczów 13./14.)`);
      const lost = dwa.filter((w) => w.zwyciezca !== w.gosc).map((w) => t2.findIndex((id) => nm(id) === w.gosc) + 1);
      if (dwa.length) spr(pozSp.filter((x) => x < 15).join(",") === lost.sort((a, b) => a - b).join(","), `2. Liga: z 13./14. spadli dokładnie przegrani dwumeczów (${lost.join(", ") || "nikt"})`);
      const wiceAw = dz.some((w) => /II etap/.test(w.etap) && w.zwyciezca === nm(wice3));
      const ocz = [E[3][0], ...(wiceAw ? [wice3] : [])];
      spr(roz(ocz, zII) === "" || [...bezLic].some((id) => ocz.includes(id)), `z ${nazwy[3]} do 2. Ligi: mistrz ${nm(E[3][0])}${wiceAw ? ` + wicemistrz ${nm(wice3)} (baraże)` : ""} — w nowej 2. Lidze: ${zII.map(nm).join(", ")}`); }
    s.ligi.slice(0, 4).forEach((l, i) => spr(l.kluby.length === 18, `liczebność ${l.nazwa} w sezonie ${s.sezon}/${(s.sezon + 1) % 100}: ${l.kluby.length} (regulamin 18)`));
  }
  console.log(log.join("\n"));
  if (bledy.length) { console.log(`\n✗ ${bledy.length} (✓ ${ok}):\n  ` + bledy.slice(0, 30).join("\n  ")); process.exit(1); }
  console.log(`\n✓ baraże PZPN: ${N} sezonów, ${ok} sprawdzeń — uczestnicy, gospodarze, dogrywka/karne, awanse/spadki, liczebność lig`);
}
main();
