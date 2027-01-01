// Łatka 1.10 — Kibice, część 2 (trybuny). Sprawdza na prawdziwym silniku (dalejDzien, wszystkie ligi świata):
//  1. sezony gry (domyślnie 2): rejestr zdarzeń i kar — każda kara wskazuje zdarzenie, mecze bez zdarzeń bez kar, kosa i
//     wyższy szczebel = więcej rozrób, organy wg szczebla; wędrująca oprawa „Do boju Polsko” się przemieszcza (każdy krok
//     po zgodzie / układzie / sojuszu albo powrót na trasę), pokazy niepowtarzalne;
//  2. oprawy w Ekstraklasie, III lidze i klasie B przez 3 sezony: 0 powtórzonych projektów (hasz), skala wg szczebla,
//     hasła bez zakazanych słów, pirotechnika = kara (zdarzenie + kara);
//  3. służby: minimum ustawowe wg rozporządzenia (od 1.17: 10 na pierwsze 300 + 1 na 100; ryzyko 15 na 200 + 2 na 100), impreza masowa od 1000 miejsc, prewencja i konwoje
//     tylko przy podwyższonym ryzyku;
//  4. mecze zgodowe: wsparcie zgody gości, wspólny doping, układy trójstronne;
//  5. UEFA: grzywny w euro, zamknięta trybuna i zakaz wyjazdu (tylko za zdarzenia, bez treści przewinień);
//  6. parytet trybów: prawdziwa kariera zawodnika (kreator 2.0) i widok menedżera tego samego świata krok w krok przez N sezonów
//     (każdy dzień i przełom z tym samym ziarnem — ten sam stan trybun); determinizm (osobny proces), zapis i wczytanie, migracja;
//  7. jeden silnik: moduł nie zna trybu, brak Math.random, wspólne punkty wywołań, ludzie z ludzi świata, bez kopii prawdziwej oprawy.
//   npx tsx scripts/latka110/tester.ts [--sezony 2]
import { swiat, swiatKariery } from "../latka19/scenariusz"; // (ładuje środowisko testów jako pierwsze)
import { krokWKrok, type Krok } from "../parytet-trybow/krokWKrok";
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { createHash } from "node:crypto";
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
import { planOpraw } from "../../src/engine/oprawy";
import { kulturaTrybun } from "../../src/engine/flagi";
import { profilKibicowMeczu, relacjaKibicow, relacjaKlubow } from "../../src/engine/kibiceRelacje";
import { RELACJE_ZAGRANICZNE } from "../../src/data/kibiceSiec";
import { EKIPY_ZAGRANICZNE } from "../../src/data/ekipyZagraniczne";
import { karaZaOprawe, planZabezpieczenia } from "../../src/engine/bezpieczenstwo";
import { wszyscyLudzieSwiata } from "../../src/engine/ludzieSwiata";
import { zapisZTekstu } from "../../src/ui/zapis";
import type { OprawaGen } from "../../src/engine/generatorKibicow/typy";
import type { Klub, StanGry } from "../../src/engine/types";
import {
  zapewnijTrybuny, planSluzb, minimumUstawowe, meczRelacji, kibiceUefa, sankcjeUefa, zakazWyjazduUefa, ORGAN_UEFA,
  ludzieTrybun, historiaWedrujacej, HASLO_WEDRUJACEJ, wedrujacaTydzien, type StanTrybun,
} from "../../src/engine/trybunyKibicow";

const GRA = path.resolve(__dirname, "../..");
const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Math.max(1, +arg("sezony", "2"));
let bledy = 0, testy = 0;
const ok = (w: boolean, t: string) => { testy++; console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
const ZAKAZANE = /kurw|jeb|chuj|pierd|hool|chulig|nienawi|zabij|śmier|smierc|(?<!\p{L})[żz]yd|(?<!\d)88(?!\d)|jude|white power|szmat|cwel|(?<!\p{L})(psy|pies)(?!\p{L})|kurest|frajer|lamus/iu;
const lp = (n: number, a: string, b: string, c: string) => `${n} ${n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c}`;
const SKALA = { "mała": 1, "średnia": 2, "duża": 3, "wielka": 4 } as const;

/** Przebieg: N pełnych sezonów prawdziwego silnika (wszystkie ligi), migawki stanu trybun na koniec każdego sezonu. */
function przebieg(ziarno: number, sezony: number, migawki?: (s: StanGry, i: number) => void): StanGry {
  let s = swiat(ziarno);
  for (let i = 0; i < sezony; i++) {
    let d = 0; while (!s.koniecSezonu && d < 420) { dalejDzien(s); d++; }
    migawki?.(s, i);
    if (i === 0) s = zapisZTekstu(JSON.stringify(s)); // zapis i wczytanie w trakcie — gramy dalej na wczytanym stanie
    nowySezon(s); dalejDzien(s);
    // menedżer bez klubu po sezonie (zwolnienie / kontrakt wygasł): jak gracz w UI (Pulpit → „Kluby bez trenera”) przejmuje
    // pierwszy wolny klub — inaczej dzień stoi (dalejDzien nic nie robi bez pracy) i sezon testu nie ma meczów
    if (s.zwolniony) { const wolne = wolneKlubyDlaZwolnionego(s); if (wolne.length) { przejmijKlub(s, wolne[0]); dalejDzien(s); } }
  }
  return s;
}
const haszStanu = (s: StanGry) => (zapewnijTrybuny(s), createHash("sha1").update(JSON.stringify({ t: s.trybunyKibicow, w: s.wedrujacaOprawa })).digest("hex")); // po zapewnijTrybuny: liczniki nowego sezonu wyzerowane tak samo w każdym przebiegu

if (argv.includes("--hasz")) { // proces pomocniczy (parytet i determinizm): ten sam przebieg w świeżym procesie
  const s = przebieg(+arg("ziarno", "110"), SEZONY);
  console.log(`HASZ ${haszStanu(s)}`);
  process.exit(0);
}

// ——— 1. sezony gry ———
function sekcjaSezony(): StanGry {
  console.log(`1. ${SEZONY} ${SEZONY === 1 ? "sezon" : "sezony"} prawdziwego silnika (wszystkie ligi świata)`);
  const per: { sezon: number; T: StanTrybun; mecze: { kd: string; kg: string; poziom: number; kosa: boolean }[] }[] = [];
  const t0 = process.hrtime.bigint(); // (Date jest w testach zamrożony)
  const s = przebieg(110, SEZONY, (s) => {
    const mecze: (typeof per)[number]["mecze"] = [];
    for (const l of s.ligi) for (const kol of l.terminarz) for (const [a, b] of kol) {
      if (!s.kluby[a] || !s.kluby[b]) continue;
      mecze.push({ kd: a, kg: b, poziom: s.kluby[a].poziom, kosa: relacjaKlubow(s, a, b)?.typ === "kosa" });
    }
    per.push({ sezon: s.sezon, T: JSON.parse(JSON.stringify(zapewnijTrybuny(s))), mecze });
  });
  console.log(`  (czas: ${Number((process.hrtime.bigint() - t0) / 1000000000n)} s)`);
  for (const { sezon, T, mecze } of per) {
    const zd = new Map(T.zdarzenia.map((z) => [z.id, z]));
    ok(T.licz.mecze > 1500 && T.licz.incydenty > 0, `sezon ${sezon}: ${T.licz.mecze} meczów świata, ${lp(T.licz.incydenty, "incydent", "incydenty", "incydentów")}, ${lp(T.licz.kary, "kara", "kary", "kar")} (${(T.licz.sumaZl / 1e6).toFixed(1)} mln zł)`);
    ok(T.kary.every((k) => zd.has(k.zdarzenie)), `sezon ${sezon}: każda kara wskazuje zdarzenie w rejestrze (${T.kary.length})`);
    ok(T.kary.every((k) => k.kwota >= 0 && (k.kwota > 0 || k.ile)), `sezon ${sezon}: kary to grzywny (kwota) albo sankcje z liczbą meczów/osób`);
    const zMeczu = new Map<string, number>(); for (const z of T.zdarzenia) if (z.sezon === sezon && z.rozgrywki === "liga") zMeczu.set(z.mecz, (zMeczu.get(z.mecz) ?? 0) + 1);
    const karaBez = T.kary.filter((k) => k.sezon === sezon && !zMeczu.has(zd.get(k.zdarzenie)?.mecz ?? "?"));
    ok(karaBez.length === 0, `sezon ${sezon}: kary tylko w meczach ze zdarzeniami (bez zdarzenia: ${karaBez.length})`);
    // kosa i szczebel: więcej rozrób w meczach z kosą i w wyższych ligach
    const stopa = (f: (m: (typeof mecze)[number]) => boolean) => { const ms = mecze.filter(f); return { n: ms.length, r: ms.filter((m) => zMeczu.has(`${m.kd}|${m.kg}`)).length / Math.max(1, ms.length) }; };
    const kosa = stopa((m) => m.kosa && m.poziom <= 4), bez = stopa((m) => !m.kosa && m.poziom <= 4);
    ok(kosa.n > 10 && kosa.r > bez.r, `sezon ${sezon}: mecze z kosą częściej z rozróbą (${(kosa.r * 100).toFixed(0)}% z ${kosa.n}) niż bez kosy (${(bez.r * 100).toFixed(0)}% z ${bez.n})`);
    const e = stopa((m) => m.poziom === 1), nisko = stopa((m) => m.poziom >= 7);
    ok(e.r > nisko.r * 2, `sezon ${sezon}: Ekstraklasa ${(e.r * 100).toFixed(0)}% meczów ze zdarzeniem, klasa okręgowa–B ${(nisko.r * 100).toFixed(1)}%`);
    const organy = T.kary.filter((k) => k.sezon === sezon && k.sankcja === "grzywna" && k.organ !== "Komisja Licencyjna PZPN").every((k) => {
      const p = mecze.find((m) => `${m.kd}|${m.kg}` === zd.get(k.zdarzenie)?.mecz)?.poziom; if (!p) return true;
      return k.organ === (p <= 1 ? "Komisja Ligi Ekstraklasy" : p <= 4 ? "Komisja Dyscyplinarna PZPN" : "Wydział Dyscypliny ZPN");
    });
    ok(organy, `sezon ${sezon}: grzywny nakłada organ właściwy dla szczebla (Komisja Ligi / KD PZPN / wydział dyscypliny ZPN)`);
    const woj = T.kary.filter((k) => k.organ.startsWith("Wojewoda (wniosek"));
    ok(woj.every((k) => { const z = zd.get(k.zdarzenie); const kd = z && s.kluby[z.mecz.split("|")[0]]; return !kd || kd.pojemnosc >= 1000; }), `sezon ${sezon}: decyzje wojewody tylko przy imprezach masowych (${woj.length}, w tym ${lp(woj.filter((k) => k.sankcja === "bez_publicznosci").length, "mecz", "mecze", "meczów")} bez publiczności)`);
    ok(T.zdarzenia.every((z) => !("tresc" in z) && !("opis" in z)), `sezon ${sezon}: rejestr bez treści przewinień (tylko rodzaj zdarzenia)`);
    ok(T.licz.pirotechnika > 0 && T.licz.oprawy > 0, `sezon ${sezon}: oprawy klubu gracza (${T.licz.oprawy}) i pirotechnika ukarana (${T.licz.pirotechnika})`);
  }
  // wędrująca oprawa
  const w = s.wedrujacaOprawa, tr = w?.wersja === 2 ? w.trasa : [];
  const kluby = new Set(tr.map((p) => p.klub));
  ok(tr.length >= 6 && kluby.size >= 4, `wędrująca oprawa „${HASLO_WEDRUJACEJ}” przemieszcza się: ${lp(tr.length, "przystanek", "przystanki", "przystanków")}, ${lp(kluby.size, "klub", "kluby", "klubów")} (${tr.slice(0, 6).map((p) => p.klub).join(" → ")}…)`);
  const poNazwie = new Map(Object.values(s.kluby).filter((k) => k && !k.rezerwaDla).map((k) => [k.nazwa, k]));
  const kroki = tr.slice(1).map((p, i) => {
    const a = poNazwie.get(tr[i].klub), b = poNazwie.get(p.klub); if (!a || !b) return false;
    if (p.przez === "powrot") return tr.slice(0, i + 1).some((x) => x.klub === p.klub);
    const r = relacjaKlubow(s, a.id, b.id); if (!r || r.typ === "kosa") return false;
    return p.przez === "zgoda" ? r.typ === "zgoda" : r.typ !== "zgoda";
  });
  ok(kroki.length > 0 && kroki.every(Boolean), `każdy krok trasy wynika z relacji (zgoda / układ / sojusz) albo jest powrotem na trasę (${kroki.filter(Boolean).length}/${kroki.length})`);
  const pokazy = tr.filter((p) => p.pokaz);
  const T = zapewnijTrybuny(s);
  ok(pokazy.length >= 3 && pokazy.every((p) => T.hasze.includes(p.pokaz!.hasz)) && new Set(pokazy.map((p) => p.pokaz!.hasz)).size === pokazy.length, `pokazy wędrującej oprawy na trybunach (${pokazy.length}) — każdy z innym projektem, zapisanym w strażniku`);
  ok(historiaWedrujacej(s)[0]?.klub === w?.klub, "historia wędrówki w grze (od najnowszego przystanku)");
  ok(new Set(T.hasze).size === T.hasze.length, `strażnik: ${T.hasze.length} projektów opraw w całej grze, 0 powtórzeń`);
  const wp = T.oprawy.map((o) => o.hasz); ok(new Set(wp).size === wp.length && wp.every((h) => T.hasze.includes(h)), `lista opraw klubu: ${wp.length} wpisów, każdy z innym projektem`);
  return s;
}

// ——— 2. oprawy w trzech ligach przez 3 sezony ———
function sekcjaOprawy() {
  console.log("\n2. Oprawy — Ekstraklasa, III liga, klasa B przez 3 sezony (0 powtórzonych projektów)");
  const s = swiat(1101);
  const ligi = [s.ligi[0], s.ligi.find((l) => s.kluby[l.kluby[0]]?.poziom === 4)!, s.ligi[s.ligi.length - 1]];
  const hasze: string[] = []; const skale: Record<number, number[]> = {}; const zle: string[] = []; let pirot = 0, pirotKary = 0, n = 0;
  for (let sez = 0; sez < 3; sez++) {
    for (const l of ligi) for (let k = 0; k < l.terminarz.length; k++) {
      s.kolejka = k;
      for (const [a, b] of l.terminarz[k]) {
        const kd = s.kluby[a], kg = s.kluby[b]; if (!kd || !kg) continue;
        const prof = profilKibicowMeczu(s, a, b); const rel = relacjaKlubow(s, a, b);
        const widzowie = Math.round(kd.pojemnosc * 0.6);
        const pl = planOpraw(s, kd, kg, { derby: prof.kategoria === 3 ? "derby" : null, zgoda: rel?.typ === "zgoda" ? "zgoda" : null, gosci: Math.round(widzowie * 0.05), silaD: kulturaTrybun(s, kd).pirotechnika, silaG: kulturaTrybun(s, kg).pirotechnika, widzowie });
        for (const p of pl) {
          const g = p.o as OprawaGen; n++;
          hasze.push(g.hasz ?? `brak:${g.id}`);
          (skale[kd.poziom] ??= []).push(SKALA[g.skala ?? "średnia"]);
          { const tx = `${p.o.haslo} ${g.render?.pasDolny?.tekst ?? ""} ${p.o.opis}`, m = tx.match(ZAKAZANE); if (m) zle.push(`${p.o.haslo} [${tx.slice(Math.max(0, m.index! - 25), m.index! + 15)}]`); }
          if (p.o.pirotechnika) {
            pirot++; const T = zapewnijTrybuny(s); const przed = T.kary.length;
            const kw = karaZaOprawe(s, kd, kg, p.sektor === "gospodarzy" ? kd : kg, p.min);
            const nowa = T.kary.slice(przed); if (kw > 0 && nowa.length === 1 && T.zdarzenia.some((z) => z.id === nowa[0].zdarzenie && z.typ === "pirotechnika")) pirotKary++;
          }
        }
      }
    }
    s.sezon++;
  }
  ok(n > 100, `wygenerowano ${n} opraw (${ligi.map((l) => l.nazwa).join(", ")})`);
  ok(hasze.every((h) => !h.startsWith("brak:")), "każda oprawa ma hasz projektu");
  const dup = hasze.length - new Set(hasze).size;
  ok(dup === 0, `0 powtórzonych opraw w ${hasze.length} (powtórzeń: ${dup})`);
  const T = zapewnijTrybuny(s);
  ok(new Set(T.hasze).size === T.hasze.length && hasze.every((h) => T.hasze.includes(h)), `strażnik w zapisie: ${T.hasze.length} projektów, wszystkie pokazane zarejestrowane`);
  ok(zle.length === 0, `hasła neutralne i pozytywne — bez zakazanych słów (${zle.slice(0, 3).join(" | ")})`);
  const sr = (p: number) => { const x = skale[p] ?? []; return x.length ? x.reduce((a, b) => a + b, 0) / x.length : 0; };
  const maks = (p: number) => Math.max(0, ...(skale[p] ?? []));
  const pB = s.kluby[ligi[2].kluby[0]].poziom;
  ok(sr(1) > sr(4) && sr(4) >= sr(pB) && maks(1) >= 3 && maks(pB) <= 2, `skala opraw rośnie ze szczeblem: Ekstraklasa ${sr(1).toFixed(2)} (maks. ${maks(1)}), III liga ${sr(4).toFixed(2)}, klasa B ${sr(pB).toFixed(2)} (maks. ${maks(pB)}) [1 = mała … 4 = wielka]`);
  ok(pirot > 0 && pirotKary === pirot, `pirotechnika w oprawie = kara ze zdarzeniem (${pirotKary}/${pirot})`);
}

// ——— 3. służby ———
function sekcjaSluzby(s: StanGry) {
  console.log("\n3. Służby porządkowe i informacyjne, policja");
  let zle = 0, n = 0, masoweMale = 0, prewencjaBezRyzyka = 0, konwojBezRyzyka = 0, ponizej = 0, konwoje = 0, plutony = 0;
  for (const l of s.ligi) for (const [a, b] of l.terminarz[0] ?? []) for (const ryzyko of [false, true]) for (const fr of [0.2, 0.9]) {
    const kd = s.kluby[a], kg = s.kluby[b]; if (!kd || !kg) continue; n++;
    const W = Math.round(kd.pojemnosc * fr), gosci = Math.round(W * 0.08);
    const p = planSluzb(s, kd, kg, W, gosci, ryzyko);
    if (p.masowa && p.minimum !== minimumUstawowe(W, ryzyko)) zle++;
    if (p.masowa && p.porzadkowa + p.informacyjna < p.minimum) ponizej++;
    if (p.masowa && kd.pojemnosc < 1000) masoweMale++;
    if (!ryzyko && p.plutonyPrewencji) prewencjaBezRyzyka++;
    if (!ryzyko && p.konwoj) konwojBezRyzyka++;
    if (p.konwoj) konwoje++; if (p.plutonyPrewencji) plutony++;
  }
  ok(zle === 0, `minimum ustawowe wg rozporządzenia (10 na pierwsze 300 + 1/100; podwyższone ryzyko 15 na 200 + 2/100 — łatka 1.17) w ${n} planach`);
  ok(ponizej === 0, "obsada służby porządkowej i informacyjnej nie mniejsza niż minimum (domyślne ustawienia ochrony)");
  ok(masoweMale === 0, "stadion poniżej 1000 miejsc — mecz nie jest imprezą masową");
  ok(prewencjaBezRyzyka === 0 && konwojBezRyzyka === 0 && plutony > 0 && konwoje > 0, `prewencja (${plutony}) i konwoje kibiców gości (${konwoje}) tylko przy podwyższonym ryzyku`);
  const kd = s.kluby[s.ligi[0].kluby[0]];
  const z = planZabezpieczenia(s, kd, 9000, true), p = planSluzb(s, kd, undefined, 9000, 0, true);
  ok(p.porzadkowa + p.informacyjna === z.ochroniarze && p.koszt === z.koszt, "plan służb z tego samego planu zabezpieczenia (koszty klubu w finansach)");
  const lt = ludzieTrybun(s, s.mojKlub); const ids = new Set(wszyscyLudzieSwiata(s).map((o) => o.id));
  const osoby = [lt.gniazdowy, lt.ultras, lt.steward, lt.kierownikOchrony, lt.policjant].filter(Boolean);
  ok(osoby.length >= 4 && osoby.every((o) => ids.has(o!.id)), `stewardzi, policjanci, gniazdowi i ultrasi to osoby z ludzi świata (${osoby.length})`);
}

// ——— 4. zgody ———
function sekcjaZgody(s: StanGry) {
  console.log("\n4. Mecze zgodowe i z kosą — wsparcie zgody na wyjeździe, układy trójstronne");
  const kl = Object.values(s.kluby).filter((k): k is Klub => !!k && !k.rezerwaDla);
  /* ta sama relacja, z której liczy gra: dane, zmiany w grze i pary potwierdzone źródłem spoza sieci (Widzew – Unia Oświęcim) */ const para = (a: Klub, b: Klub) => { const typ = relacjaKibicow(s, a, b); return typ ? { typ } : null; };
  /* 2.3.0 (ZG3): zaprzyjaźniony klub zagraniczny spoza lig gry (Banik Ostrawa – GKS Katowice) — relacja z tych samych danych */ const poza = (k: Klub, n: string) => { const z = (RELACJE_ZAGRANICZNE[k.nazwa] ?? []).find((x) => EKIPY_ZAGRANICZNE[x.klub]?.nazwa === n); return z ? { typ: z.typ } : null; };
  let wsparcie = 0, bledneW = 0, sojusze = 0, mnoz = 0;
  for (const kd of kl) for (const kg of kl) {
    if (kd.id === kg.id || kd.poziom > 3 || kg.poziom > 3) continue;
    const m = meczRelacji(s, kd, kg);
    for (const n of m.wsparcie) { const k = kl.find((x) => x.nazwa === n), r = k ? para(kd, k) : poza(kd, n); if (r && r.typ !== "kosa") sojusze++; } // ZG1 (decyzja gracza 31.12.2026): przyjaciel obu drużyn nie przyjeżdża, także trzeci klub sojuszu
    if (!m.wsparcie.length) { if (m.mnoznikGosci !== 1) mnoz++; continue; }
    wsparcie++;
    for (const n of m.wsparcie) { const k = kl.find((x) => x.nazwa === n); const r = k ? para(kg, k) : poza(kg, n); if (!r || r.typ === "kosa") bledneW++; }
    if (!(m.mnoznikGosci > 1)) mnoz++;
  }
  ok(wsparcie > 0, `zgoda (albo układ) gości wspiera ich na wyjeździe — ${wsparcie} par klubów`);
  ok(bledneW === 0, "wspierają tylko kluby w zgodzie / układzie z gośćmi");
  ok(mnoz === 0, "wsparcie zwiększa liczbę kibiców gości, bez wsparcia — bez zmian");
  ok(sojusze === 0, `kto ma zgodę albo układ z obiema drużynami, nie przyjeżdża — złamań ${sojusze}`);
}

// ——— 5. UEFA ———
function sekcjaUefa(s: StanGry) {
  console.log("\n5. Puchary europejskie — kary UEFA");
  const k = s.kluby[s.mojKlub]; const T = zapewnijTrybuny(s); // klub gracza — komunikaty idą do niego (oba tryby)
  // Rejestr usuwa najstarsze zdarzenia razem z karami. Po przycięciu długość nie wskazuje początku nowych wpisów.
  const przed = new Set(T.kary.map((x) => x.id));
  const licznik = T.licz.kary;
  const teksty: string[] = []; let zakaz = false, trybuna = false;
  for (let i = 0; i < 12; i++) {
    const dom = i % 2 === 0;
    teksty.push(...kibiceUefa(s, { id: `test-uefa-${i}`, dom: dom ? k.id : undefined, gosc: dom ? undefined : k.id, domNazwa: dom ? k.nazwa : "Rywal FC", goscNazwa: dom ? "Rywal FC" : k.nazwa, pirotechnika: true }));
    zakaz ||= zakazWyjazduUefa(s, k.id); trybuna ||= sankcjeUefa(s, k.id).trybuna > 0;
  }
  const nowe = T.kary.filter((x) => !przed.has(x.id) && x.organ === ORGAN_UEFA);
  const komplet = nowe.length === T.licz.kary - licznik && new Set(nowe.map((x) => x.id)).size === nowe.length;
  const zd = new Map(T.zdarzenia.map((z) => [z.id, z]));
  ok(komplet && nowe.length > 0 && nowe.every((x) => zd.get(x.zdarzenie)?.rozgrywki === "uefa"), `kary ${ORGAN_UEFA} (${nowe.length}) — każda za zdarzenie w meczu UEFA`);
  ok(nowe.filter((x) => x.sankcja === "uefa_grzywna").every((x) => (x.euro ?? 0) > 0 && x.kwota > x.euro!), "grzywny UEFA w euro (i przeliczone na złote)");
  ok(zakaz || trybuna || nowe.some((x) => x.sankcja !== "uefa_grzywna"), `recydywa: zamknięta trybuna / zakaz wyjazdu (trybuna: ${trybuna}, wyjazd: ${zakaz})`);
  ok(teksty.every((t) => !ZAKAZANE.test(t)) && teksty.length > 0, `komunikaty UEFA bez treści przewinień (${teksty.length})`);
  const bez = kibiceUefa(s, { id: "test-uefa-bez", domNazwa: "A", goscNazwa: "B", pirotechnika: true });
  ok(bez.length === 0, "mecz UEFA bez polskiego klubu — bez kar");
}

// ——— 6. parytet, determinizm, zapis ———
function sekcjaParytet(sm: StanGry, hm: string) {
  console.log("\n6. Parytet trybów, determinizm, zapis i migracja");
  // każdy przebieg w osobnym, świeżym procesie (jak parytet-trybow): bez wpływu pamięci podręcznych modułów innych przebiegów
  const wProcesie = () => {
    try {
      const out = execFileSync(path.join(GRA, "node_modules/.bin/tsx"), [__filename, "--hasz", "--sezony", String(SEZONY), "--ziarno", "110"], { cwd: GRA, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 << 20 });
      return out.split("\n").find((l) => l.startsWith("HASZ "))?.slice(5) ?? "";
    } catch (e) { return `błąd: ${(e as Error).message.slice(0, 80)}`; }
  };
  // parytet: prawdziwa kariera zawodnika i widok menedżera tego samego świata — każdy dzień i przełom sezonu z tym samym ziarnem
  // (osobne przebiegi rozchodzą się losowaniami treningu drużyny gracza, więc porównujemy krok w krok — scripts/parytet-trybow/krokWKrok.ts)
  const z = swiatKariery(110, "zawodnik");
  let sezonow = 0, poPrzelomie = false;
  const plan = (x: StanGry): Krok | null => {
    if (poPrzelomie) { poPrzelomie = false; return sezonow < SEZONY ? "dzien" : null; }
    if (x.koniecSezonu) { sezonow++; poPrzelomie = true; return "przelom"; }
    return "dzien";
  };
  // każdy krok porównany; różnica dopuszczalna tylko w kroku, w którym kariera zawodnika zużyła inną liczbę losowań (gałęzie trybu:
  // kadra i rynek klubu gracza jak klub AI, trening 1:1) przed meczami tła — wyniki meczów świata różnią się wtedy losem, nie funkcją
  const k = krokWKrok(z, plan, 110000, (x) => JSON.stringify({ t: x.trybunyKibicow, w: x.wedrujacaOprawa }), { losZgodny: true });
  ok(!!z.karieraZawodnika?.wersja && k.rozne === 0 && sezonow === SEZONY && k.zgodneZmiany >= 5 * SEZONY && (z.trybunyKibicow?.zdarzenia.length ?? 0) > 0,
    `kariera zawodnika (kreator 2.0, ${z.kluby[z.mojKlub].nazwa}) i menedżer krok w krok przez ${SEZONY} ${SEZONY === 1 ? "sezon" : "sezony"}: ten sam stan trybun i wędrującej oprawy (${k.kroki} kroków, ${k.zmian} ze zmianą, identycznych ${k.zgodneZmiany}, różnica przy innym strumieniu losowań ${k.innyLos}; zdarzeń ${z.trybunyKibicow?.zdarzenia.length ?? 0})${k.gdzie.length ? `; różnice: ${k.gdzie.join(", ")}` : ""}`);
  const hp = wProcesie();
  ok(hp === hm, `determinizm: ten sam przebieg w osobnym procesie daje ten sam stan (${hp.slice(0, 10)})`);
  const w = zapisZTekstu(JSON.stringify(sm));
  ok(JSON.stringify(w.trybunyKibicow) === JSON.stringify(sm.trybunyKibicow) && JSON.stringify(w.wedrujacaOprawa) === JSON.stringify(sm.wedrujacaOprawa), "zapis i wczytanie: stan trybun i trasa bez zmian");
  const stary = JSON.parse(JSON.stringify(sm)); delete stary.trybunyKibicow;
  const nazwy = (sm.wedrujacaOprawa?.trasa ?? []).slice(0, 3).map((p) => p.klub);
  stary.wedrujacaOprawa = { klub: nazwy[nazwy.length - 1], odKolejki: 3, sezon: sm.sezon, trasa: nazwy, pokazana: false };
  const m = zapisZTekstu(JSON.stringify(stary));
  ok(m.trybunyKibicow?.wersja === 1 && m.wedrujacaOprawa?.wersja === 2 && m.wedrujacaOprawa.trasa.length === nazwy.length && m.wedrujacaOprawa.trasa[0].przez === "start", "migracja zapisu z 1.9: czysty stan trybun, dawna trasa wędrującej oprawy → historia przystanków");
  const zep = JSON.parse(JSON.stringify(sm)); zep.trybunyKibicow = { wersja: 1, hasze: "x", zdarzenia: [null], kary: [{ id: 1 }], licz: null };
  const n = zapisZTekstu(JSON.stringify(zep));
  ok(Array.isArray(n.trybunyKibicow?.hasze) && n.trybunyKibicow!.zdarzenia.length === 0 && n.trybunyKibicow!.kary.length === 0, "uszkodzony stan trybun naprawiony przy wczytaniu");
  const t = wedrujacaTydzien(m); ok(t === null || typeof t.tekst === "string", "po migracji wędrująca oprawa działa dalej");
}

// ——— 7. jeden silnik ———
function sekcjaKod() {
  console.log("\n7. Jeden silnik dla obu karier, bez kopii prawdziwych opraw");
  const dir = path.join(GRA, "src/engine/trybunyKibicow");
  const kod = fs.readdirSync(dir).filter((f) => f.endsWith(".ts")).map((f) => fs.readFileSync(path.join(dir, f), "utf8").replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "")).join("\n");
  ok(!/karieraZawodnika|trybGry|czyKarieraZawodnika/.test(kod), "engine/trybunyKibicow nie rozróżnia trybów");
  ok(!/Math\.random/.test(kod), "engine/trybunyKibicow bez Math.random (deterministyczny Los)");
  ok(!/twarz|parametryTwarzy|generujTwarz/i.test(kod), "bez własnego modułu twarzy — ludzie z ludzi świata");
  const sez = fs.readFileSync(path.join(GRA, "src/engine/sezon.ts"), "utf8");
  for (const f of ["rozrobySwiata", "wedrujacaTydzien", "meczRelacji", "pokazWedrujaca", "karaZaOprawe", "planSluzb"]) ok(sez.includes(`${f}(`), `wspólny punkt silnika engine/sezon.ts woła ${f}`);
  ok(fs.readFileSync(path.join(GRA, "src/engine/europa.ts"), "utf8").includes("kibiceUefa(") && fs.readFileSync(path.join(GRA, "src/engine/generatorPucharowEuropejskich/gra.ts"), "utf8").includes("kibiceUefa("), "kary UEFA w obu trybach pucharów (uproszczony i generator)");
  ok(fs.readFileSync(path.join(GRA, "src/ui/zapis.ts"), "utf8").includes("zapewnijTrybuny"), "ui/zapis.ts naprawia stan trybun przy wczytaniu");
  const wk = fs.readFileSync(path.join(GRA, "src/ui/WidokKlubu.tsx"), "utf8");
  ok(wk.includes("<TrybunyKibicow") && fs.readFileSync(path.join(GRA, "src/ui/Bezpieczenstwo.tsx"), "utf8").includes("planSluzb"), "UI: oprawy i atmosfera (obie kariery) oraz bezpieczeństwo (menedżer)");
  const m3 = fs.readFileSync(path.join(GRA, "src/ui/three/Mecz3D.tsx"), "utf8").replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "");
  ok(!/\.orly\b/.test(m3), "Mecz3D bez kopii prawdziwej oprawy (orzeł w koronie usunięty)");
  ok(!/\borly\b|OPRAWA_ORLY|prowokacje/.test(fs.readFileSync(path.join(GRA, "src/engine/oprawy.ts"), "utf8")), "engine/oprawy bez dawnej wędrującej kopii i prowokacji");
}

const s1 = sekcjaSezony();
const h1 = haszStanu(s1);
sekcjaOprawy();
sekcjaSluzby(s1);
sekcjaZgody(s1);
sekcjaParytet(s1, h1);
sekcjaUefa(s1);
sekcjaKod();
console.log(`\n${bledy ? "BŁĘDY" : "OK"} — ${testy - bledy}/${testy} testów`);
process.exit(bledy ? 1 : 0);
