// Tester „Kalendarz 1:1 menedżer / zawodnik” + „mecz na żywo 3D w karierze zawodnika” (JEDEN SILNIK A–Z).
//  A. Statycznie: kariera zawodnika renderuje TE SAME komponenty kalendarza co menedżer (PanelDnia → PanelOkresu,
//     KalendarzMiesiac, KartaDnia, PrzejscieDnia, PrzyciskUefa, PrzyciskSuperpucharu, KartaBarazy) — bez własnego kalendarza
//     tygodnia; wpisy miesiąca liczy jedna funkcja (zdarzeniaKalendarza); „Do meczu” nie symuluje meczu (doMeczuZawodnika).
//  B. Ten sam świat (ziarno) w karierze menedżera i zawodnika: te same wpisy kalendarza miesiąca (ikony i teksty), ten sam
//     plan tygodnia (typy dni) i ta sama kartka dnia — dla tego samego klubu.
//  C. Senior: w dniu meczu ligi / pucharu / sparingu wejście „na żywo” istnieje i daje tę samą parę i oprawę co u menedżera
//     (paraMojegoMeczu / meczPucharuGracza / sparing z okresu); zawodnik poza kadrą też może oglądać mecz; mecz na żywo →
//     protokół → raport dnia z tym samym wynikiem.
//  D. Junior U-17 (zgłoszenie gracza: „Przewinięto 7 dni do meczu” i mecz zasymulowany): „Do meczu” ZATRZYMUJE SIĘ w dniu
//     meczu (bez rozegrania), mecz ligi juniorów da się zagrać na żywo oczami zawodnika (MeczNaZywo / Mecz3D, decyzje),
//     a jego wynik, strzelcy i noty trafiają do ligi juniorów i do raportu kariery.
//   npx tsx scripts/kalendarz-zawodnika/tester.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path";
import type { StanGry } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { dzisiaj, planTygodnia } from "../../src/engine/dzien";
import { meczPucharuGracza } from "../../src/engine/puchar";
import { paraMojegoMeczu, rozpocznijMeczNaZywo, krokMinuty, decyzjaAuto, type MeczLive } from "../../src/engine/meczNaZywo";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika, mojZawodnik, kzStan, meczNaZywoDnia, startMeczuZawodnika, zakonczMeczZawodnika, dzienMeczuZawodnika, doMeczuZawodnika, oczyZawodnika, przygotujMeczZawodnika } from "../../src/engine/karieraZawodnika";
import { zdarzeniaKalendarza } from "../../src/ui/kalendarzZdarzenia";
import { kartaDnia } from "../../src/ui/perspektywaKalendarza";

const GRA = path.resolve(__dirname, "../..");
const czytaj = (f: string) => fs.readFileSync(path.join(GRA, f), "utf8");
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const rozegraj = (s: StanGry, m: MeczLive) => { let n = 0; while (!m.koniec && n++ < 400) { krokMinuty(s, m); if (m.oczy?.moment) decyzjaAuto(m); } };
// znacznik JSX z atrybutem (atrybuty mogą zawierać „=>”, więc nie [^>]*)
const tag = (zr: string, komp: string, attr: string) => new RegExp(`<${komp}\\b(?:[^>]|=>)*?${attr}`).test(zr);
const importuje = (plik: string, modul: string) => new RegExp(`from\\s+["'][^"']*${modul.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}["']`).test(czytaj(plik));

// ═══ A. statycznie: te same komponenty ═══
console.log("A. Kariera zawodnika renderuje kalendarz menedżera (import, nie kopia)");
{
  const KZ = "src/ui/zawodnik/KarieraZawodnika.tsx", kz = czytaj(KZ);
  ok(importuje(KZ, "/PanelDnia") && tag(kz, "PanelDnia", "zawodnik="), "zakładka „Kalendarz” = wspólny PanelDnia z perspektywą zawodnika");
  ok(importuje(KZ, "/PrzejscieDnia") && /<PrzejscieDnia\b/.test(kz), "„Dalej” zawodnika: ta sama kartka zmiany dnia (PrzejscieDnia)");
  ok(importuje(KZ, "/PanelBarazy"), "baraże: ten sam panel co na pulpicie menedżera (PanelBarazy)");
  ok(importuje("src/ui/Pulpit.tsx", "/PanelBarazy") && /<PanelDnia\b/.test(czytaj("src/ui/Pulpit.tsx")), "pulpit menedżera używa tych samych komponentów");
  const pd = czytaj("src/ui/PanelDnia.tsx"), po = czytaj("src/ui/PanelOkresu.tsx");
  ok(tag(pd, "PanelOkresu", "zawodnik=\\{zawodnik\\}") && tag(pd, "KalendarzMiesiac", "zawodnik=\\{zawodnik\\}") && tag(pd, "KartaDnia", "zawodnik=\\{zawodnik\\}"), "PanelDnia przekazuje perspektywę do PanelOkresu, KalendarzMiesiac i KartaDnia");
  ok(tag(po, "KalendarzMiesiac", "zawodnik=\\{zawodnik\\}") && tag(pd, "PrzyciskUefa", "zawodnik=\\{zawodnik\\}") && /zawodnikId=\{zawodnik\?\.zawodnikId\}/.test(pd), "okres przygotowawczy, UEFA i Superpuchar — te same przyciski w obu trybach");
  ok(/zdarzeniaKalendarza\(/.test(czytaj("src/ui/KalendarzMiesiac.tsx")), "wpisy miesiąca: jedna funkcja zdarzeniaKalendarza (ui/kalendarzZdarzenia.ts)");
  ok(/<KalendarzMiesiac\b[^>]*zawodnik=\{zawodnik\}/.test(czytaj("src/ui/zawodnik/SwiatZawodnika.tsx")), "„Świat → Kalendarz” zawodnika: ten sam kalendarz z perspektywą zawodnika");
  const ui = fs.readdirSync(path.join(GRA, "src/ui/zawodnik")).filter((f) => /\.tsx?$/.test(f)).map((f) => czytaj(`src/ui/zawodnik/${f}`)).join("\n");
  ok(!/kalendarzTygodnia\(|function\s+Tydzien\b|function\s+\w*Kalendarz\w*Miesi/.test(ui), "brak własnego kalendarza tygodnia / miesiąca w ui/zawodnik");
  ok(!/doNastepnegoMeczu\(/.test(kz) && /doMeczuZawodnika\(/.test(kz), "„Do meczu” w UI: doMeczuZawodnika (staje w dniu meczu), nie doNastepnegoMeczu (symulował mecz)");
  ok(/MeczNaZywo\b[^\n]*opcje=\{naZywo\.opcje\}/.test(kz) && (pd.match(/zawodnik\.zagraj\(\)/g) ?? []).length >= 3 && /zawodnik\.zagraj\(\)/.test(po) && !/<MeczNaZywo\b[^\n]*zawodnikId/.test(pd + po),
    "JEDNA droga do meczu na żywo zawodnika: przyciski wspólnego PanelDnia/PanelOkresu wołają „Zagraj mecz” kariery (MeczNaZywo ze składami, także juniorów)");
  const nowe = ["src/ui/perspektywaKalendarza.ts", "src/ui/kalendarzZdarzenia.ts", KZ].map(czytaj).join("\n");
  ok(!/brak źródła|źródło|źródła/i.test(nowe.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "")), "teksty kalendarza bez słów o źródłach");
}

// ═══ B. ten sam świat → ten sam kalendarz ═══
console.log("B. Ten sam świat: te same wpisy kalendarza w karierze menedżera i zawodnika");
const SCIEZKA = "krakow-i";
function karieraZawodnika(ziarno: number, start: "amator" | "akademiaU17" | "akademiaU19", sciezka = SCIEZKA, wybor = 0): StanGry {
  ustawZiarno(ziarno); let s = swiatDlaKreatora(sciezka);
  const kl = klubyStartowe(s, start); const k = kl[Math.min(wybor, kl.length - 1)];
  s = stworzKariereZawodnika(s, { imie: "Kamil", nazwisko: "Kalendarzowy", dataUr: start === "akademiaU17" ? `14.03.${s.sezon - 15}` : start === "akademiaU19" ? `14.03.${s.sezon - 17}` : `14.03.${s.sezon - 20}`, pozS: "NAP", noga: "prawa", wzrost: 180, start, klubId: k.klubId });
  return s;
}
{
  const KOL = { zielony: "z", czerwony: "c", akcent: "a", szary: "s" };
  const lista = (x: ReturnType<typeof zdarzeniaKalendarza>) => [...x.entries()].sort(([p], [q]) => p.localeCompare(q)).map(([k, w]) => `${k}|${w.map((y) => `${y.ikona} ${y.tekst}`).join(";")}`);
  const porownaj = (z: StanGry, etap: string) => {
    // ten sam stan świata oczami menedżera: ta sama gra bez warstwy kariery zawodnika
    const m = JSON.parse(JSON.stringify(z)) as StanGry; delete m.karieraZawodnika;
    const dz = kartaDnia(z)?.data ?? new Date(z.sezon, 6, 1);
    const la = lista(zdarzeniaKalendarza(m, dz, KOL)), lb = lista(zdarzeniaKalendarza(z, dz, KOL)); const rozne = la.filter((x, i) => x !== lb[i]);
    ok(la.length > 50 && la.length === lb.length && !rozne.length, `${etap}: wpisy kalendarza miesiąca identyczne w obu trybach (${la.length} dni z wpisami${rozne.length ? `; różnice: ${rozne.slice(0, 3).join(" ‖ ")}` : ""})`);
    ok(JSON.stringify(kartaDnia(m)) === JSON.stringify(kartaDnia(z)), `${etap}: kartka dnia (PrzejscieDnia) identyczna`);
    if (!z.okres && !z.koniecSezonu) ok(JSON.stringify(planTygodnia(m).map((d) => [d.typ, d.tytul, d.ikona])) === JSON.stringify(planTygodnia(z).map((d) => [d.typ, d.tytul, d.ikona])), `${etap}: plan tygodnia (typy, ikony, tytuły dni) identyczny`);
    return new Set([...zdarzeniaKalendarza(z, dz, KOL).values()].flat().map((w) => w.ikona));
  };
  const z = cisza(() => karieraZawodnika(5151, "amator"));
  const ik0 = porownaj(z, "start kariery");
  for (let i = 0; i < 70; i++) cisza(() => dalejDzienZawodnika(z));
  const ik1 = porownaj(z, "po 70 dniach");
  const ikony = new Set([...ik0, ...ik1]);
  ok(["🏟", "🚌", "🎌"].every((i) => ikony.has(i)), `oznaczenia w obu trybach: ${[...ikony].join(" ")}`);
  // świat z kreatora kariery zawodnika = świat nowej gry menedżera (to samo ziarno): te same terminy kolejek klubu
  ustawZiarno(5151); const mg = cisza(() => nowaGra("Trener Kalendarza", SCIEZKI.find((x) => x.id === SCIEZKA)!)); const z0 = cisza(() => karieraZawodnika(5151, "amator")); mg.mojKlub = z0.mojKlub;
  const mecze = (s: StanGry) => [...zdarzeniaKalendarza(s, new Date(s.sezon, 6, 1), KOL).entries()].filter(([, w]) => w.some((x) => /kolejka/.test(x.tekst) && /🏟|🚌|⏸/.test(x.ikona))).map(([k, w]) => `${k}|${w.filter((x) => /🏟|🚌|⏸/.test(x.ikona)).map((x) => x.tekst).join(";")}`).sort();
  ok(JSON.stringify(mecze(mg)) === JSON.stringify(mecze(z0)) && mecze(z0).length > 10, `nowa gra menedżera i kreator zawodnika (to samo ziarno, ten sam klub): te same mecze klubu w kalendarzu (${mecze(z0).length})`);
}

// ═══ C. senior: wejścia na żywo jak u menedżera ═══
console.log("C. Senior: liga, puchar, sparing — wejście na żywo z tą samą parą i oprawą co u menedżera");
{
  const s = cisza(() => karieraZawodnika(6262, "amator"));
  const zid = kzStan(s).zawodnikId;
  let sparing = 0, liga = 0, puchar = 0, poza = 0, zagrane = 0, stopy = 0, zleStopy = 0; const opisyStopow: string[] = [];
  for (let i = 0; i < 260 && kzStan(s).druzyna === "seniorzy"; i++) {
    if (s.koniecSezonu) { cisza(() => dalejDzienZawodnika(s)); continue; }
    const md = meczNaZywoDnia(s);
    if (md) {
      if (md.rodzaj === "sparing") { const o = s.okres; const sp = o?.sparingi.find((x) => x.dzien === o.dzien && !x.wynik); const d = !o ? dzisiaj(s) : null;
        const para = o ? [s.mojKlub, Object.values(s.kluby).find((x) => x.nazwa === sp?.rywal && x.id !== s.mojKlub)?.id] : d?.akt?.uSiebie !== false ? [s.mojKlub, d?.akt?.rywalId] : [d?.akt?.rywalId, s.mojKlub];
        if (JSON.stringify(para) === JSON.stringify(md.para)) sparing++; else bledy.push(`sparing: para ${md.para} ≠ ${para}`); }
      // zaległy mecz ligowy (2.1.22: termin zastępczy, np. boisko niezdatne do gry) — para z dnia zaległego, nie z bieżącej kolejki
      if (md.rodzaj === "liga") { const dz = dzisiaj(s); const ocz = dz.typ === "zalegly" && dz.zalegly ? [dz.zalegly.dom, dz.zalegly.gosc] : paraMojegoMeczu(s);
        if (JSON.stringify(md.para) === JSON.stringify(ocz)) liga++; else bledy.push(`liga: para ${md.para} ≠ ${ocz}`); }
      if (md.rodzaj === "puchar") { const p = meczPucharuGracza(s); if (p && JSON.stringify(md.para) === JSON.stringify(p.para) && md.puchar?.nazwa === p.nazwa && JSON.stringify(md.puchar?.oprawa ?? null) === JSON.stringify(p.oprawa ?? null)) puchar++; else bledy.push(`puchar: ${md.para} / ${md.puchar?.nazwa} ≠ ${p?.para} / ${p?.nazwa}`); }
      if (md.rola === "poza") poza++;
      if ((md.rodzaj === "liga" || md.rodzaj === "puchar") && zagrane < 3) { // mecz na żywo oczami zawodnika → protokół → raport
        const m = cisza(() => startMeczuZawodnika(s))!; cisza(() => rozegraj(s, m));
        const r = cisza(() => zakonczMeczZawodnika(s, m, md));
        const moje = m.dom.klubId === s.mojKlub ? `${m.gd}:${m.gg}` : `${m.gg}:${m.gd}`;
        const mz = (r.mecze ?? (r.mecz ? [r.mecz] : [])).find((x) => x.wynik === moje);
        ok(!!mz, `${md.rodzaj} na żywo (${md.rola}): wynik ${moje} w raporcie dnia zawodnika${m.oczy ? `, decyzje oczami zawodnika: ${m.oczy.historia.length}` : ""}`);
        zagrane++; continue;
      }
    } else if (!dzienMeczuZawodnika(s) && i % 3 === 0) { // „Do meczu” z dnia bez meczu: staje w dniu meczu, nic nie rozgrywa
      const { raporty, dzienMeczu } = cisza(() => doMeczuZawodnika(s)); stopy++;
      const zgr = raporty.find((r) => r.mecz);
      const zle = zgr ? `rozegrano ${zgr.data} ${JSON.stringify(zgr.mecz).slice(0, 160)}` : !dzienMeczu && !s.koniecSezonu && !raporty.some((r) => r.typ === "nowySezon") ? `nie stanął (${raporty.length} dni, ${dzisiaj(s)?.data ?? "?"}${s.okres ? ", okres" : ""})` : "";
      if (zle) { zleStopy++; opisyStopow.push(zle); }
      continue;
    }
    cisza(() => dalejDzienZawodnika(s));
  }
  void zid;
  ok(liga >= 3, `liga: wejście na żywo z parą paraMojegoMeczu (${liga} dni meczowych)`);
  ok(puchar + sparing >= 1, `puchar / sparing: wejście na żywo z parą i oprawą menedżera (puchar ${puchar}, sparing ${sparing})`);
  ok(stopy >= 3 && zleStopy === 0, `„Do meczu” staje w dniu meczu bez rozegrania (${stopy} przewinięć, błędnych ${zleStopy}${opisyStopow.length ? `: ${opisyStopow.slice(0, 3).join("; ")}` : ""})`);
  console.log(`   (dni z zawodnikiem poza kadrą meczową, z wejściem „oglądaj na żywo”: ${poza})`);
}

// ═══ D. junior U-17: zgłoszenie gracza ═══
console.log("D. Junior U-17: „Do meczu” staje w dniu meczu, mecz ligi juniorów na żywo oczami zawodnika");
{
  let s = cisza(() => karieraZawodnika(7373, "akademiaU17", "pomorskie-gdansk"));
  ok(kzStan(s).druzyna === "U17", `start w akademii: ${kzStan(s).druzyna} (${s.kluby[s.mojKlub].nazwa})`);
  let mecze = 0, stopy = 0, bezMeczu = 0, wynikOk = 0, ligaOk = 0, decyzji = 0, xi = 0;
  for (let i = 0; i < 400 && mecze < 4; i++) {
    if (kzStan(s).druzyna !== "U17") break;
    if (!dzienMeczuZawodnika(s)) {
      const { raporty, dzienMeczu } = cisza(() => doMeczuZawodnika(s));
      if (raporty.some((r) => r.mecz)) bledy.push(`junior: „Do meczu” rozegrał mecz (${raporty.find((r) => r.mecz)!.mecz!.rozgrywki}) zamiast stanąć w dniu meczu`);
      if (dzienMeczu) stopy++; else continue;
    }
    const md = meczNaZywoDnia(s);
    if (!md) { bezMeczu++; cisza(() => dalejDzienZawodnika(s)); continue; }
    if (md.rodzaj !== "junior") { cisza(() => dalejDzienZawodnika(s)); continue; }
    const mp = cisza(() => przygotujMeczZawodnika(s, md)); // ta sama droga co „Zagraj mecz” w UI
    if (!mp.opcje?.dom || !mp.opcje?.gosc) { bledy.push(`junior: brak składów obu jedenastek (${md.para})`); cisza(() => dalejDzienZawodnika(s)); continue; }
    const m = cisza(() => rozpocznijMeczNaZywo(s, mp.para[0], mp.para[1], mp.opcje)); if (mp.rola !== "poza") oczyZawodnika(s, m);
    const zid = mojZawodnik(s).id; if (md.rola === "XI") xi++;
    ok(m.dom.naBoisku.length === 11 && m.gosc.naBoisku.length === 11 && [...m.dom.naBoisku, ...m.gosc.naBoisku].every((id) => { const z = s.zawodnicy[id]; return z && z.wiek <= 19; }), `mecz ${mecze + 1}: dwie jedenastki juniorów na boisku (${s.kluby[md.para[0]].nazwa} — ${s.kluby[md.para[1]].nazwa}, zawodnik: ${md.rola})`);
    cisza(() => rozegraj(s, m)); decyzji += m.oczy?.historia.length ?? 0;
    const goscie = s.goscieJun?.ids ?? [];
    const r = cisza(() => zakonczMeczZawodnika(s, m, md));
    if (s.goscieJun || goscie.some((id) => s.zawodnicy[id])) bledy.push(`junior mecz ${mecze + 1}: kadra meczowa rywala została w świecie po meczu`);
    const moje = m.dom.klubId === s.mojKlub ? `${m.gd}:${m.gg}` : `${m.gg}:${m.gd}`;
    const mz = (r.mecze ?? (r.mecz ? [r.mecz] : [])).find((x) => /juniorów U-17/.test(x.rozgrywki));
    if (mz && mz.wynik === moje) wynikOk++; else bledy.push(`junior mecz ${mecze + 1}: raport ${mz?.wynik ?? "—"} ≠ na żywo ${moje}`);
    const liga = s.juniorRozgrywki?.ligi.find((l) => l.kat === "U17" && l.kluby.includes(s.mojKlub));
    const w = liga?.wyniki[md.jun!.kolejka]?.find((x) => x.dom === md.para[0] && x.gosc === md.para[1]);
    if (w && w.gd === m.gd && w.gg === m.gg) ligaOk++; else bledy.push(`junior mecz ${mecze + 1}: tabela ligi juniorów ${w ? `${w.gd}:${w.gg}` : "—"} ≠ ${m.gd}:${m.gg}`);
    if (md.rola === "XI" && mz && (mz.nota == null || mz.nota !== Math.round(Math.max(1, Math.min(10, m.oceny[zid])) * 10) / 10)) bledy.push(`junior mecz ${mecze + 1}: nota ${mz.nota} ≠ nota na żywo ${m.oceny[zid]?.toFixed(1)}`);
    mecze++;
  }
  ok(mecze >= 3, `mecze ligi juniorów U-17 rozegrane na żywo: ${mecze} (w pierwszym składzie: ${xi}, decyzje oczami zawodnika: ${decyzji})`);
  ok(stopy >= 2, `„Do meczu” zatrzymał się w dniu meczu juniorów ${stopy}× (nie zasymulował meczu)`);
  ok(wynikOk === mecze && ligaOk === mecze, `wynik meczu na żywo w raporcie kariery (${wynikOk}/${mecze}) i w tabeli ligi juniorów (${ligaOk}/${mecze})`);
  void s; s = s as StanGry;
}

if (bledy.length) { console.log(`\nBŁĘDY: ${bledy.length}`); for (const b of bledy.slice(0, 20)) console.log(` - ${b}`); process.exit(1); }
console.log("\nOK — kalendarz 1:1 i mecz na żywo w karierze zawodnika");
