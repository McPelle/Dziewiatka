// Tester KOMPLETU MECZOWEGO (src/engine/kompletMeczowy + generatorUbioru + generatorNaszywek + ui/naszywkiObraz) — cała gra:
//  A. śliniak Betclic: TYLKO mecze ligowe/baraże 1./2./3. Ligi, na WSZYSTKICH 6 kompletach (projekt jeden dla pola i bramkarzy),
//     znika w STS PP / PP ZPN / Superpucharze / UEFA / sparingu; Ekstraklasa i ligi ZPN — bez śliniaka;
//  B. każda naszywka bez tła (brak plakietki i ramki), wektor tam, gdzie jest (Betclic, ligi 1–3), warianty koloru znaku Betclic;
//  C. kilka sezonów (Ekstraklasa, III liga, klasa B): po awansie/spadku śliniak i naszywka zmieniają się same od nowego sezonu;
//  D. ubiór przy -6/4/12/22/31°C: rękawy, termo/lajkry w kolorach kompletu, rękawiczki, getry (zrolowane/do kolana/nad kolano),
//     taśma = kolor getra, nagolenniki zawsze, komin nigdy na boisku, buty i korki wg murawy; zgodnoscZPrzepisami = 0 naruszeń;
//  E. numery i nazwiska wg szczebla (Ekstraklasa–3. Liga obowiązkowe, ligi ZPN — maleją ze szczeblem);
//  F. kolory: bramkarz różny od obu drużyn, gość nie zlewa się z gospodarzem, sędzia wolny (dobierzStroje);
//  G. (2.1.26, G47) getry na modelu 3D: każdy wariant × każda kolejność przełączania × zawodnik i bramkarz — bez resztek siatek (getry3d.ts).
//   npx tsx scripts/komplet-meczowy/tester.ts [--szybko] [--sezony 2] [--szczegoly] [--bez-3d]
import "../testy-gry/srodowisko";
import "../naszywki-meczu/atrapaRN";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { sciezkaDlaKlubu } from "../../src/engine/regiony";
import { dalejDzien } from "../../src/engine/dzien";
import { strojMeczu } from "../../src/ui/naszywkiObraz";
import { kompletMeczowy, NAZWA_WARIANTU_GETROW } from "../../src/engine/kompletMeczowy";
import { zgodnoscZPrzepisami, type StrojUbioru } from "../../src/engine/generatorUbioru";
import { dobierzStroje, kity, zlewaSie, zlewaSieBr, roznicaKolorow } from "../../src/ui/strojeDane";
import type { MeczOpis } from "../../src/engine/generatorNaszywek";
import type { StanGry } from "../../src/engine/types";
import { sprawdzGetry3d } from "./getry3d";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
const SZYBKO = process.argv.includes("--szybko"), SZCZ = process.argv.includes("--szczegoly");
const SEZONY = Number(arg("--sezony") ?? (SZYBKO ? 1 : 2));
console.warn = () => {}; const log0 = console.log; console.log = () => {};
let bledy = 0, testy = 0; const bl: Map<string, number> = new Map();
const ok = (w: boolean, kat: string, opis: string) => { testy++; if (!w) { bledy++; const n = (bl.get(kat) ?? 0) + 1; bl.set(kat, n); if (n <= 4 || SZCZ) log0(`    ✗ [${kat}] ${opis}`); } };

const MECZE: [string, MeczOpis, "Betclic" | "STS" | null][] = [ // [etykieta, opis meczu, marka śliniaka (dla szczebla 2–4 / każdego w STS PP)]
  ["liga", null, "Betclic"], ["baraż", { rodzaj: "baraz" }, "Betclic"], ["STS PP", { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski — 1/16 finału" }, "STS"],
  ["PP ZPN", { rodzaj: "pucharZPN", nazwa: "Puchar Polski (ZPN)" }, null], ["Superpuchar", { rodzaj: "superpuchar", nazwa: "Superpuchar Polski" }, "STS"],
  ["LK", { rodzaj: "uefa", uefa: "LK", fazaUefa: "ligowa" }, null], ["sparing", "Sparing", null],
];

/** A + B: wszystkie kluby stanu — śliniak i naszywki bez tła. */
function sprawdzNaszywki(s: StanGry, etap: string) {
  const ile = { sliniak: 0, bez: 0 };
  for (const l of s.ligi) for (const id of l.kluby) {
    const k = s.kluby[id]; if (!k) continue;
    for (const [et, m, marka] of MECZE) {
      if (et !== "liga" && l.poziom > 5 && et !== "PP ZPN") continue; // niższe ligi: liga + PP ZPN wystarczą (szybkość)
      const sm = strojMeczu(s, m, id, { bezEdycji: true });
      // PK101 (2.2.0): Ekstraklasa — partner główny LOTTO na środku piersi w meczach ligi (zdjęcia koszulek 2026/27); w tym samym polu projektu co śliniak, ale to nie śliniak
      const lotto = sm.projekt.sliniak?.id === "partnerLigi:LOTTO";
      ok(lotto ? marka === "Betclic" && k.poziom === 1 : !(marka === "Betclic" && k.poziom === 1 && s.sezon === 2026), "A-lotto", `${etap}: ${k.nazwa} (poziom ${k.poziom}, ${et}) znak LOTTO ${lotto ? "JEST" : "brak"}`);
      if (lotto) { const w = sm.projekt.sliniak!; ok(/^data:image\/svg\+xml/.test(w.uri) && (w.warianty?.length ?? 0) >= 2, "B-lotto", `${k.nazwa}: LOTTO bez wektora albo bez wersji na jasną i ciemną koszulkę`); }
      const ma = !!sm.projekt.sliniak && !lotto;
      const powinien = marka === "STS" || (marka === "Betclic" && k.poziom >= 2 && k.poziom <= 4);
      ok(ma === powinien, "A-śliniak", `${etap}: ${k.nazwa} (poziom ${k.poziom}, ${et}) śliniak ${ma ? "JEST" : "brak"}, oczekiwano ${powinien ? "jest" : "brak"}`);
      ok(sm.sliniak.jest === ma, "A-opis", `${k.nazwa}: opis śliniaka niespójny`);
      if (ma) {
        ile.sliniak++;
        const sl = sm.projekt.sliniak!;
        // Betclic: wektor generowany; STS PP / Superpuchar: oryginalny plik logo rozgrywek z zasobów (odznakiOficjalne.logoPliku) — też cały znak z polem
        ok(marka === "STS" ? /^zasob:naszywki\//.test(sl.uri) || /^data:image\/svg\+xml/.test(sl.uri) : /^data:image\/svg\+xml/.test(sl.uri), "B-wektor", `${k.nazwa} ${et}: śliniak nie jest wektorem ani oryginałem (${sl.uri.slice(0, 40)})`);
        ok(!!sl.pole && !sl.warianty, "B-pole", `${k.nazwa}: śliniak bez własnego pola znaku (logotyp sponsora niezmieniony)`);
        ok(sm.sliniak.marka === marka || (marka === "STS" && /^STS (Super)?[Pp]uchar Polski$/.test(sm.sliniak.marka ?? "")) || (marka === "Betclic" && s.sezon > 2026), "A-marka", `${k.nazwa} ${et}: marka śliniaka ${sm.sliniak.marka}, oczekiwano ${marka}`);
      } else ile.bez++;
      for (const n of [...sm.projekt.prawy, ...sm.projekt.lewy, ...sm.projekt.nadHerbem, ...(sm.projekt.sliniak ? [sm.projekt.sliniak] : []), ...(sm.projekt.plecy ? [sm.projekt.plecy] : [])]) {
        ok(!n.tlo && n.obwodka === "transparent", "B-bez-tla", `${k.nazwa} ${et}: naszywka ${n.id} z tłem ${n.tlo ?? ""} / obwódką ${n.obwodka}`);
        if (/^l[123]$/.test(n.id ?? "")) ok(/^data:image\/svg\+xml/.test(n.uri) && !!n.pole, "B-wektor", `${k.nazwa}: naszywka ligi ${n.id} nie jest wektorem z polem znaku`);
      }
    }
    // 6 kompletów: projekt naszywek jest wspólny dla pola i bramkarzy (Stroje.tsx / Mecz3D) — sprawdź, że są 3 + 3
    const kt = kity(k); ok(kt.pole.length === 3 && kt.bramkarz.length === 3, "A-6-kompletow", `${k.nazwa}: kompletów ${kt.pole.length}+${kt.bramkarz.length}`);
  }
  return ile;
}

/** D + E: ubiór drużyny w różnych temperaturach. */
const STAT = { dlugi: [0, 0], rekawiczki: [0, 0], getry: { zrolowane: 0, doKolana: 0, nadKolano: 0 } as Record<string, number>, tasma: 0, n: 0, korki: {} as Record<string, number>, fgSzt: 0 as number | undefined, szt: 0 as number | undefined };
function sprawdzUbior(s: StanGry, id: string) {
  const k = s.kluby[id]; const kt = kity(k);
  const st = (x: (typeof kt.pole)[0]): StrojUbioru => ({ koszulka: x.baza, dodatek: x.dodatek, wzor: x.wzor, spodenki: x.spodenki ?? x.dodatek, getry: x.getry ?? x.baza });
  const zaw = (k.zawodnicy ?? []).map((zid, i) => { const z = s.zawodnicy[zid]; return { id: zid, dna: z?.dna, wiek: z?.wiek, nazwisko: z?.nazwisko, numer: z?.numer, bramkarz: z?.poz === "BR", kapitan: i === 0, rezerwowy: i >= 11 }; });
  for (const temp of [-6, 4, 12, 22, 31]) for (const naw of ["naturalna", "sztuczna"] as const) {
    const opad = temp === 4 ? "deszcz" as const : temp === -6 ? "snieg" as const : null;
    const km = kompletMeczowy(s, null, id, { zawodnicy: zaw, warunki: { temp, opad, organizator: k.poziom >= 5 ? "ZPN" : "PZPN", klucz: `${id}:${temp}` }, stroj: st(kt.pole[0]), strojBr: st(kt.bramkarz[0]), nawierzchnia: naw });
    for (const [i, u] of km.zawodnicy.entries()) {
      const z = zaw[i]; const stz = z.bramkarz ? st(kt.bramkarz[0]) : st(kt.pole[0]);
      const nar = zgodnoscZPrzepisami(u.ubior, stz, { temp, opad, organizator: k.poziom >= 5 ? "ZPN" : "PZPN", poziom: k.poziom }); // te same warunki co komplet (łatka 1.4: kolor skarpet wg szczebla)
      ok(nar.length === 0, "D-przepisy", `${k.nazwa} ${temp}°C ${z.nazwisko}: ${nar.map((x) => x.opis).join("; ")}`);
      ok(u.ubior.komin === false, "D-komin", `${z.nazwisko}: komin na boisku`);
      ok(!!u.nogi.nagolenniki, "D-nagolenniki", `${z.nazwisko}: brak nagolenników`);
      if (u.nogi.tasma) { ok(u.nogi.tasma.kolor === stz.getry, "D-tasma", `${z.nazwisko}: taśma ${u.nogi.tasma.kolor} na getrze ${stz.getry}`); STAT.tasma++; }
      // generatorKorkow: amator bez pary AG/TF/MG gra na sztucznej w lanych (dopasowanie „słabe”, realne w ligach okręgowych) — nigdy SG
      if (naw === "sztuczna") { ok(u.nogi.buty.korki === "AG" || u.nogi.buty.korki === "TF" || (u.nogi.buty.korki === "MG" && u.nogi.buty.dopasowanie === "dobre") || (u.nogi.buty.korki === "FG" && u.nogi.buty.dopasowanie === "slabe"), "D-korki", `${z.nazwisko}: ${u.nogi.buty.korki} na sztucznej`); if (u.nogi.buty.korki === "FG") STAT.fgSzt = (STAT.fgSzt ?? 0) + 1; STAT.szt = (STAT.szt ?? 0) + 1; }
      if (temp >= 30 && !z.bramkarz) ok(u.ubior.koszulka.rekaw === "krotki" && !u.ubior.termo, "D-upal", `${z.nazwisko}: warstwy w upale`);
      if (temp <= -5 && z.rezerwowy) ok(!!u.ubior.wierzch, "D-lawka", `${z.nazwisko}: rezerwowy bez kurtki w mrozie`);
      ok(km.nadruki.nazwiska ? u.nazwiskoNaPlecach === (z.nazwisko ?? null) : u.nazwiskoNaPlecach === null, "E-nazwisko", `${z.nazwisko}: nazwisko na plecach niezgodne z zasadą drużyny`);
      if (!z.rezerwowy && !z.bramkarz) { STAT.n++; if (u.ubior.koszulka.rekaw === "dlugi" || u.ubior.termo) STAT.dlugi[temp < 8 ? 0 : 1]++; if (u.ubior.rekawiczki) STAT.rekawiczki[temp < 8 ? 0 : 1]++; }
      if (temp === 12 && naw === "naturalna") STAT.getry[u.nogi.getry.wariant]++;
      STAT.korki[u.nogi.buty.korki] = (STAT.korki[u.nogi.buty.korki] ?? 0) + 1;
      if (z.bramkarz && !z.rezerwowy) ok(!!u.ubior.rekawiczki?.bramkarskie, "D-bramkarz", `${z.nazwisko}: bramkarz bez rękawic`);
    }
    if (temp === 12 && naw === "naturalna" && SZCZ) log0(`      ${k.nazwa}: ${km.zawodnicy.slice(0, 3).map((u) => u.opis).join(" | ")}`);
  }
}

/** E: nadruki wszystkich klubów — udział nazwisk wg szczebla. */
function nadrukiWgSzczebla(s: StanGry) {
  const t = new Map<number, [number, number]>();
  for (const l of s.ligi) for (const id of l.kluby) {
    const sm = strojMeczu(s, null, id, { bezEdycji: true }); const x = t.get(l.poziom) ?? [0, 0];
    x[0]++; if (sm.nadruki.nazwiska) x[1]++; t.set(l.poziom, x);
    if (l.poziom <= 4) ok(sm.nadruki.nazwiska && sm.nadruki.numery === "stale", "E-centralne", `${s.kluby[id].nazwa}: bez nazwisk/stałych numerów na szczeblu centralnym`);
  }
  return [...t.entries()].sort((a, b) => a[0] - b[0]).map(([p, [n, z]]) => `${p}: ${Math.round((z / n) * 100)}%`).join(" · ");
}

/** F: kolory w meczach ligowych (pierwsza kolejka każdej ligi). */
function kolory(s: StanGry) {
  let mecze = 0;
  for (const l of s.ligi) {
    const ids = l.kluby;
    for (let i = 0; i + 1 < ids.length; i += 2) {
      const d = s.kluby[ids[i]], g = s.kluby[ids[i + 1]]; if (!d || !g) continue;
      const m = dobierzStroje(d, g, "dom"); mecze++;
      if (!m.kolizja) ok(!zlewaSie(m.dom.pole, m.gosc.pole), "F-pole", `${d.nazwa}–${g.nazwa}: komplety z pola się zlewają`);
      ok(!zlewaSieBr(m.dom.br, m.gosc.pole) && !zlewaSieBr(m.gosc.br, m.dom.pole), "F-bramkarz", `${d.nazwa}–${g.nazwa}: bramkarz zlewa się z rywalem`);
      ok(roznicaKolorow(m.sedzia.baza, m.dom.pole.baza) > 60 && roznicaKolorow(m.sedzia.baza, m.gosc.pole.baza) > 60, "F-sedzia", `${d.nazwa}–${g.nazwa}: sędzia ${m.sedzia.baza} zlewa się z drużyną (${m.dom.pole.baza}/${m.dom.pole.dodatek} ${m.dom.pole.wzor} vs ${m.gosc.pole.baza}/${m.gosc.pole.dodatek} ${m.gosc.pole.wzor}; br ${m.dom.br.baza}, ${m.gosc.br.baza})`);
    }
  }
  return mecze;
}

function stanDla(nazwa: string): StanGry | null {
  ustawZiarno(7070);
  for (const sc of SCIEZKI) {
    const i = sc.ligi.findIndex((l) => l.kluby.some((k) => k.nazwa === nazwa)); if (i < 0) continue;
    const k0 = sc.ligi[i].kluby.find((k) => k.nazwa === nazwa)!;
    const s = nowaGra("Tester Kompletu", sciezkaDlaKlubu(k0, i) ?? sc);
    const id = Object.values(s.kluby).find((x) => x.nazwa === nazwa)?.id; if (!id) continue;
    rozpocznijKariere(s, id); return s;
  }
  return null;
}
function klubNaPoziomie(poziom: number, wzor?: RegExp): string | null {
  for (const sc of SCIEZKI) { const l = sc.ligi[poziom - 1]; if (!l || (wzor && !wzor.test(l.nazwa))) continue; if (l.kluby[0]) return l.kluby[0].nazwa; }
  return null;
}

const t0 = performance.now();
const scen: [string, string | null][] = [["Ekstraklasa", "Lech Poznań"], ["III liga", klubNaPoziomie(4)], ["klasa B", klubNaPoziomie(8, /klasa b/i) ?? klubNaPoziomie(9)]];
for (const [et, nazwa] of scen) {
  if (!nazwa) { ok(false, "setup", `brak klubu dla ${et}`); continue; }
  const s = stanDla(nazwa); if (!s) { ok(false, "setup", `brak stanu dla ${nazwa}`); continue; }
  log0(`\n■ ${et}: ${nazwa} — ścieżka ${s.ligi.map((l) => l.nazwa).slice(0, 3).join(" / ")}…`);
  for (let sez = 0; sez < SEZONY; sez++) {
    const ile = sprawdzNaszywki(s, `sezon ${s.sezon}`);
    const kl = kolory(s);
    log0(`  sezon ${s.sezon}: śliniak w ${ile.sliniak} wersjach meczu, bez w ${ile.bez}; mecze kolorów ${kl}; nazwiska wg szczebla — ${nadrukiWgSzczebla(s)}`);
    for (const l of s.ligi.slice(0, 9)) if (l.kluby[0]) sprawdzUbior(s, l.kluby[0]);
    if (sez + 1 >= SEZONY) break;
    const przed = new Map(Object.values(s.kluby).map((k) => [k.id, k.poziom]));
    for (let d = 0; d < 420 && !s.koniecSezonu; d++) { try { dalejDzien(s); } catch (e) { ok(false, "symulacja", `dalejDzien: ${(e as Error).message}`); break; } }
    if (s.koniecSezonu) nowySezon(s);
    let zm = 0; for (const k of Object.values(s.kluby)) { const p0 = przed.get(k.id); if (p0 != null && p0 !== k.poziom) { zm++; if ((p0 >= 2 && p0 <= 4) !== (k.poziom >= 2 && k.poziom <= 4) && zm <= 3) log0(`    ${p0 > k.poziom ? "↑" : "↓"} ${k.nazwa}: poziom ${p0} → ${k.poziom}, śliniak ${strojMeczu(s, null, k.id, { bezEdycji: true }).sliniak.jest ? "JEST" : "brak"}`); } }
    log0(`  → nowy sezon ${s.sezon}: ${zm} klubów zmieniło szczebel`);
  }
}
log0(`\nUbiór (zawodnicy z pola): długi rękaw/termo ${Math.round((STAT.dlugi[0] / Math.max(1, STAT.n * 0.4)) * 100)}% w chłodzie (<8°C) vs ${Math.round((STAT.dlugi[1] / Math.max(1, STAT.n * 0.6)) * 100)}% przy ≥12°C; rękawiczki ${Math.round((STAT.rekawiczki[0] / Math.max(1, STAT.n * 0.4)) * 100)}% w chłodzie`);
const g = STAT.getry, sg = g.zrolowane + g.doKolana + g.nadKolano || 1;
ok((STAT.fgSzt ?? 0) <= 0.12 * Math.max(1, STAT.szt ?? 0), "D-korki", `lane korki na sztucznej: ${STAT.fgSzt}/${STAT.szt} (limit 12%)`);
log0(`Getry (12°C): ${Object.entries(g).map(([w, n]) => `${NAZWA_WARIANTU_GETROW[w as keyof typeof NAZWA_WARIANTU_GETROW]} ${Math.round((n / sg) * 100)}%`).join(", ")}; taśma: ${STAT.tasma}; korki: ${Object.entries(STAT.korki).map(([k, n]) => `${k} ${n}`).join(", ")}`);
ok(g.zrolowane > 0 && g.doKolana > 0 && g.nadKolano > 0, "D-warianty", "brak któregoś wariantu getrów");
// G. (2.1.26, G47) getry na modelu 3D bez przeglądarki: warianty × kolejność przełączania × zawodnik i bramkarz (getry3d.ts)
void (async () => {
  if (!process.argv.includes("--bez-3d")) { log0("\nG. Getry na modelu 3D (siatki nad kolanem, kolor getra na skórze, próg getra, rękaw bez przebić)"); await sprawdzGetry3d(ok, log0); }
  log0(`\n${bledy ? "✗" : "✓"} testy: ${testy}, błędy: ${bledy}${bl.size ? ` (${[...bl.entries()].map(([k, n]) => `${k}: ${n}`).join(", ")})` : ""} · ${Math.round((performance.now() - t0) / 1000)} s`);
  process.exit(bledy ? 1 : 0);
})();
