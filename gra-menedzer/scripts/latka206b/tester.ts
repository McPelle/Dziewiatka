// Tester łatki 2.0.6 „Smaczki” — CZĘŚĆ B (punkty 16–30 + futsal i piłka plażowa). Jeden silnik w obu trybach.
//  A. Reguły (czyste funkcje): podatki i ZUS 2026, PIT roczny, VO2max (Léger), Wielkanoc i dni wolne (Wigilia),
//     łączenie dyscyplin (amator bez zgody, kontrakt + zgoda, zakaz w umowie, cofnięcie = 7 dni, zmiana klubu, jeden klub
//     drugiej dyscypliny w sezonie, sekcja futsalu klubu), terminarze (Futsal Ekstraklasa od 29.08.2026), tabela.
//  B. Kariera menedżera: rok gry (dalejDzien) w trybie ścisłym — wpisy z punktów 16–31 w kadrze, determinizm (2 przebiegi).
//  C. Kariera zawodnika: rok gry postacią (dalejDzienZawodnika) — raport dnia z wpisami, decyzje gracza (rytuał, trener,
//     forma rozliczenia, oferta hali/plaży), licencja z kursu przechodzi do życia po karierze.
//  D. Parytet: ten sam świat (ziarno) w obu trybach — te same wyniki wspólnych reguł dla setek zawodników AI.
//  E. Teksty: korektor, bez śladów pochodzenia przepisów w tekstach gry; UI nie pokazuje pól z pochodzeniem.
//   npx tsx scripts/latka206b/tester.ts [--dni 365]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import type { StanGry } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI as SCIEZKI_GRY } from "../../src/data/sciezki";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { wybierzOboz } from "../../src/engine/okres";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, mojZawodnik, dalejDzienZawodnika } from "../../src/engine/karieraZawodnika";
import { pasek, pitRoczny } from "../../src/engine/smaczkiB/podatki";
import { vo2Leger, masBeep } from "../../src/engine/smaczkiB/testy";
import { wielkanoc, swietaRoku, ZASADY_B, PODATKI_2026 } from "../../src/engine/smaczkiB/zasady";
import { odczytB, osobaB, dataB } from "../../src/engine/smaczkiB/stan";
import { widokZyciaB } from "../../src/engine/smaczkiB/widok";
import { dodajRytual } from "../../src/engine/smaczkiB/rytualy";
import { ofertyTrenerow } from "../../src/engine/smaczkiB/trener";
import { zatrudnijTrenera, ustawFormeRozliczenia, uprawnieniaKariery } from "../../src/engine/smaczkiB";
import { kategoriaKadryWoj } from "../../src/engine/smaczkiB/kadryWoj";
import { planWyjazdu } from "../../src/engine/smaczkiB/wyjazdy";
import { SYMBOLE_B } from "../../src/engine/smaczkiB/rozmowy";
import { SYMBOLE_FP } from "../../src/engine/futsalPlaza/rozmowy";
import { sezonDaty, klauzula, sekcjaFutsalu, uprawnienie, poprosOZgode, rozpatrzWniosek, cofnijZgode, decyzjaKlubuAI } from "../../src/engine/futsalPlaza/zgoda";
import { osobaFP, odczytFP } from "../../src/engine/futsalPlaza/stan";
import { terminy } from "../../src/engine/futsalPlaza/rozgrywki";
import { ligaFP, symulujMecz, tabelaFP } from "../../src/engine/futsalPlaza/liga";
import { ocenaDyscypliny, przyjmijOferteFP, nowaOfertaFP } from "../../src/engine/futsalPlaza/dzien";
import { widokFP } from "../../src/engine/futsalPlaza/widok";
import { ZASADY_FP, PLAZA_2026, LACZENIE } from "../../src/engine/futsalPlaza/przepisy";
import { sprawdzTekst } from "../lowca-bledow/korektor";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const DNI = Number(arg("dni", "365"));
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const t0 = performance.now();
(globalThis as { __smaczkiScisle?: boolean }).__smaczkiScisle = true;
const GRA = path.resolve(__dirname, "../..");
const czytaj = (f: string) => fs.readFileSync(path.join(GRA, f), "utf8");

// ——— A. reguły ———
console.log("A. Reguły: podatki, testy, kalendarz, łączenie dyscyplin, terminarze");
{
  const p = pasek({ wiek: 30 }, "etat", 5000, { brutto: 0, zus: 0 });
  ok(Math.abs(p.zus - 685.5) < 0.01 && Math.abs(p.zdrowotna - 388.31) < 0.02 && p.zaliczka === 188 && Math.abs(p.netto - 3738.19) < 0.05, `umowa o pracę 5000 zł brutto: ZUS ${p.zus}, zdrowotna ${p.zdrowotna}, zaliczka ${p.zaliczka}, netto ${p.netto}`);
  const m = pasek({ wiek: 23 }, "etat", 5000, { brutto: 0, zus: 0 });
  ok(m.zaliczka === 0, "ulga dla młodych (do 26 lat): brak zaliczki na PIT");
  const zl = pasek({ wiek: 19 }, "zlecenie", 1500, { brutto: 0, zus: 0 }, true);
  ok(zl.zus === 0 && zl.zdrowotna === 0, "zlecenie ucznia/studenta: bez składek ZUS i zdrowotnej");
  const lim = pasek({ wiek: 30 }, "etat", 30000, { brutto: PODATKI_2026.limit30, zus: 0 });
  ok(lim.zus === Math.round(30000 * PODATKI_2026.zusPrac.chorobowa * 100) / 100, "po przekroczeniu 30-krotności tylko składka chorobowa");
  ok(pitRoczny({ rok: 2026, brutto: 60000, zus: 8226, zdrowotna: 0, zaliczki: 0, pitNalezny: 0, netto: 0, forma: "etat" }, 30) > 0, "PIT roczny liczony skalą");
  ok(Math.abs(vo2Leger(masBeep("11-5").mas) - (6 * masBeep("11-5").mas - 24.4)) < 0.11, `VO2max z beep testu (Léger): poziom 11-5 → ${vo2Leger(masBeep("11-5").mas)} ml/kg/min`);
  const w = wielkanoc(2027); ok(w.getMonth() === 2 && w.getDate() === 28, "Wielkanoc 2027 = 28 marca");
  const sw = swietaRoku(2026).map((x) => x.nazwa.toLowerCase());
  ok(sw.some((x) => x.includes("wigilia")) && sw.some((x) => x.includes("wszystkich świętych")) && sw.some((x) => x.includes("3 maja") || x.includes("konstytucji")), `dni wolne 2026: ${sw.length} (z Wigilią)`);
  ok(ZASADY_B.length >= 15 && new Set(ZASADY_B.map((z) => z.punkt)).size >= 15, `zasady punktów 16–30: ${ZASADY_B.length}`);
  const tf = terminy("fEkstra", 2026, 30);
  ok(tf[0] === "2026-08-29" && !tf.some((d) => d >= "2026-12-14" && d <= "2027-01-10"), `Futsal Ekstraklasa 2026/27: start ${tf[0]}, przerwa świąteczna, ostatnia kolejka ${tf[tf.length - 1]}`);
  const tp = terminy("pEkstra", 2027, 9);
  ok(tp.every((d) => d >= "2027-06-01" && d <= "2027-09-30"), `Ekstraklasa plażowa 2027: zjazdy ${tp[0]} … ${tp[8]} (maj–wrzesień)`);
  ok(PLAZA_2026.ekstraklasaDruzyn === 10 && PLAZA_2026.walkower[0] === 5 && LACZENIE.dniPoCofnieciu === 7 && LACZENIE.maxKlubowSezon === 3, "stałe regulaminowe: 10 drużyn Ekstraklasy plażowej, walkower 0:5, 7 dni po cofnięciu zgody, 3 kluby w sezonie");
  ok(ZASADY_FP.some((z) => z.pewnosc === "model" && z.kod === "plazaLaczenie"), "luka: łączenie plaży z piłką 11-osobową oznaczona jako model");
}

// ——— świat menedżera ———
function swiatM(z: number): StanGry {
  ustawZiarno(z);
  const s = cisza(() => nowaGra("Trener Smaczków", SCIEZKI_GRY.find((x) => x.id === "krakow-i")!));
  const liga = s.ligi.find((l) => l.poziom === 6) ?? s.ligi[s.ligi.length - 1];
  cisza(() => rozpocznijKariere(s, liga.kluby[2] ?? liga.kluby[0]));
  const k = s.kluby[s.mojKlub];
  // przekrój wieku: junior do kadry ZPN, weteran 35+
  const ids = k.zawodnicy;
  if (ids[0]) { s.zawodnicy[ids[0]].wiek = 36; }
  if (ids[1]) { s.zawodnicy[ids[1]].wiek = 15; }
  return s;
}
console.log("A2. Łączenie dyscyplin — przypadki");
{
  const s = swiatM(6060); const k = s.kluby[s.mojKlub];
  const am = k.zawodnicy.map((id) => s.zawodnicy[id]).find((z) => z.kontraktTyp === "amator");
  const pro = k.zawodnicy.map((id) => s.zawodnicy[id]).find((z) => z.kontraktTyp !== "amator");
  if (am) { const u = uprawnienie(s, am, "futsal"); ok(u.moze === !sekcjaFutsalu(s, am.klubId) || u.wlasnaSekcja === true, `amator: ${u.powod}`); ok(!u.potrzebnaZgoda, "amator nie potrzebuje zgody klubu"); }
  const z = pro ?? k.zawodnicy.map((id) => s.zawodnicy[id])[3];
  z.kontraktTyp = "kontraktowy" as never;
  const kl = klauzula(s, z);
  const u0 = uprawnienie(s, z, "plaza");
  ok(!u0.moze && u0.potrzebnaZgoda, `zawodnik z kontraktem (zapis: ${kl}): bez zgody nie gra — ${u0.powod}`);
  if (kl !== "zakaz") {
    const w = poprosOZgode(s, z.id, "plaza"); ok(/Wniosek/.test(w), `wniosek o zgodę: ${w}`);
    rozpatrzWniosek(s, z.id, "plaza", true); ok(uprawnienie(s, z, "plaza").moze, "menedżer wydaje zgodę → prawo gry");
    cofnijZgode(s, z.id, "plaza"); const u1 = uprawnienie(s, z, "plaza"); ok(u1.moze && /7 dni/.test(u1.powod), `cofnięcie: prawo gry jeszcze przez 7 dni (${u1.powod})`);
    s.licznikDni = (s.licznikDni ?? 0) + 8; ok(!uprawnienie(s, z, "plaza").moze, "po 7 dniach od cofnięcia — brak prawa gry");
    s.licznikDni = (s.licznikDni ?? 0) - 8;
  } else ok(!decyzjaKlubuAI(s, z, "plaza").zgoda, "zakaz w umowie: klub nie wyda zgody");
  // jeden klub drugiej dyscypliny w sezonie
  const a2 = am ?? z; a2.kontraktTyp = "amator" as never;
  const o = osobaFP(s, a2.id); const klucz = sezonDaty(dataB(s));
  o.kluby[klucz] = ["plaza:Mewa Hel"];
  const u2 = uprawnienie(s, a2, "plaza", "Fala Ustka");
  ok(!u2.moze && uprawnienie(s, a2, "plaza", "Mewa Hel").moze, `drugi klub plażowy w tym samym sezonie: ${u2.moze ? "dozwolony?!" : u2.powod}`);
  o.kluby[klucz] = [];
  const kluby = Object.keys(s.kluby); const sekcje = kluby.filter((id) => sekcjaFutsalu(s, id)).length;
  ok(sekcje > 0 && sekcje < kluby.length * 0.2, `sekcje futsalu w klubach (model): ${sekcje}/${kluby.length}`);
  // liga i tabela
  const L = ligaFP(s, "fZPN", 2026, k.woj);
  for (let i = 0; i < L.terminarz.length; i++) L.wyniki[i] = L.terminarz[i].map(([a, b]) => symulujMecz(s, L, i, a, b));
  const t = tabelaFP(L); const sumaPkt = t.reduce((x, w) => x + w.pkt, 0); const meczy = L.wyniki.flat().length; const remisy = L.wyniki.flat().filter((m) => m!.ga === m!.gb).length;
  ok(t.every((w) => w.m === (L.druzyny.length - 1) * 2) && sumaPkt === meczy * 3 - remisy, `liga futsalu ZPN: ${L.druzyny.length} drużyn, ${meczy} meczów, śr. ${(L.wyniki.flat().reduce((x, m) => x + m!.ga + m!.gb, 0) / meczy).toFixed(1)} gola/mecz, lider ${t[0].nazwa}`);
}

// ——— B. kariera menedżera ———
console.log(`B. Kariera menedżera: ${DNI} dni gry w trybie ścisłym`);
function przebiegM(z: number, dni: number): { s: StanGry; blad?: string } {
  const s = swiatM(z); let blad: string | undefined;
  for (let d = 0; d < dni; d++) { try {
    if (s.okres && !s.okres.oboz && s.okres.gen?.oferty?.length) for (const of of s.okres.gen.oferty.filter((x) => x.dni > 0)) if (cisza(() => wybierzOboz(s, of.id)) === null) break; // menedżer wybiera obóz
    cisza(() => dalejDzien(s)); } catch (e) { blad = `${d}: ${(e as Error).stack?.split("\n").slice(0, 4).join(" | ")}`; break; } }
  return { s, blad };
}
const bm = przebiegM(7070, DNI);
ok(!bm.blad, `menedżer: ${DNI} dni bez błędu${bm.blad ? ` — ${bm.blad}` : ""}`);
const punktyM = new Set<number>(); let wpisyM = 0;
for (const o of Object.values(odczytB(bm.s)?.osoby ?? {})) for (const [p, n] of Object.entries(o.punkty ?? {})) { punktyM.add(Number(p)); wpisyM += n; }
console.log(`   punkty z wpisami: ${[...punktyM].sort((a, b) => a - b).join(", ")} (${wpisyM} wpisów)`);
ok(punktyM.size >= 12, `kadra menedżera: wpisy z ${punktyM.size} punktów 16–31`);
const fp = odczytFP(bm.s);
const udzialy = Object.values(fp?.osoby ?? {}).reduce((a, o) => a + o.historia.length + Object.keys(o.udzial).length, 0);
ok(udzialy > 0, `kadra: zawodnicy grają w futsal/plażę (${udzialy} udziałów, lig: ${Object.keys(fp?.ligi ?? {}).length})`);
const boostSuma = Object.values(fp?.osoby ?? {}).reduce((a, o) => a + Object.values(o.boost).reduce((x, y) => x + y, 0), 0);
ok(boostSuma > 0, `boost umiejętności z hali/plaży w kadrze: ${boostSuma.toFixed(2)}`);
{
  const b2 = przebiegM(7070, Math.min(DNI, 120)); const b1 = przebiegM(7070, Math.min(DNI, 120));
  ok(JSON.stringify((b1.s as { smaczkiB?: unknown }).smaczkiB) === JSON.stringify((b2.s as { smaczkiB?: unknown }).smaczkiB) && JSON.stringify(odczytFP(b1.s)) === JSON.stringify(odczytFP(b2.s)), "determinizm: dwa przebiegi z tego samego ziarna — identyczny stan smaczków i hali/plaży");
}

// ——— C. kariera zawodnika ———
console.log(`C. Kariera zawodnika: ${DNI} dni postacią`);
let sz: StanGry;
{
  ustawZiarno(8080);
  let s = cisza(() => swiatDlaKreatora("krakow-i"));
  const kl = klubyStartowe(s, "amator");
  s = cisza(() => stworzKariereZawodnika(s, { imie: "Kamil", nazwisko: "Halowy", dataUr: `11.05.${s.sezon - 21}`, pozS: "SO", noga: "prawa", wzrost: 181, start: "amator", klubId: kl[kl.length - 1].klubId, numer: 10 }));
  const z = mojZawodnik(s); z.wiek = 27; z.dataUr = `11.05.${s.sezon - 27}`; // starszy amator (kurs PZPN, podatki bez ulgi)
  ok(dodajRytual(s, z.id, "skarpety").startsWith("Nowy"), "gracz wybiera rytuał (szczęśliwe skarpety)");
  const of = ofertyTrenerow(s, z); ok(of.length > 0, `oferty trenerów personalnych: ${of.length}`);
  ok(/./.test(zatrudnijTrenera(s, z.id, 0, 2)), "zatrudnienie trenera personalnego");
  ok(/./.test(ustawFormeRozliczenia(s, z.id, "zlecenie")), "forma rozliczenia wybrana przez gracza");
  // propozycja z hali (liga futsalu regionu, sezon 2026/27) — gracz przyjmuje; dalej mecze w tle dnia
  const ofH = nowaOfertaFP(s, z, "futsal", false); const tH = przyjmijOferteFP(s, z.id, ofH.id);
  ok(/Dołączasz|zgod|Wniosek/.test(tH), `gracz przyjmuje propozycję z hali: ${tH}`);
  let raport = 0, blad: string | undefined; const ikonyRap = new Set<string>(); let przyjete = 0;
  for (let d = 0; d < DNI; d++) {
    try {
      const r = cisza(() => dalejDzienZawodnika(s)) as unknown as { wpisy?: string[] } | undefined;
      { const zz = mojZawodnik(s); if (zz.uraz || zz.kontuzja) { delete zz.uraz; zz.kontuzja = 0; } } // sekcja sprawdza grę w hali, nie urazy — losowe zerwanie więzadeł (8 mies.) nie może wyłączyć całego sezonu
      const fo = odczytFP(s)?.osoby[z.id];
      if (fo?.oferty.length && !Object.keys(fo.udzial).length) { const t = przyjmijOferteFP(s, z.id, fo.oferty[0].id); if (/Dołączasz/.test(t)) przyjete++; }
      const wp = (r?.wpisy ?? (s.raportyDni?.[0]?.wpisy ?? [])) as string[]; void wp;
    } catch (e) { blad = `${d}: ${(e as Error).stack?.split("\n").slice(0, 4).join(" | ")}`; break; }
  }
  const fo = odczytFP(s)?.osoby[z.id]; const ud = [...(fo?.historia ?? []), ...Object.values(fo?.udzial ?? {})];
  ok(ud.some((u) => (u?.mecze ?? 0) > 0), `postać gra w hali: ${ud.map((u) => `${u!.druzyna} ${u!.mecze} m., ${u!.gole} g.`).join("; ")}`);
  for (const rd of s.raportyDni ?? []) for (const w of rd.wpisy) { raport++; ikonyRap.add(w.slice(0, 2)); }
  ok(!blad, `zawodnik: ${DNI} dni bez błędu${blad ? ` — ${blad}` : ""}`);
  const o = osobaB(s, z.id); const pk = new Set(Object.keys(o.punkty ?? {}).map(Number));
  console.log(`   punkty w dzienniku postaci: ${[...pk].sort((a, b) => a - b).join(", ")}; przyjęte oferty hali/plaży: ${przyjete}`);
  ok(pk.size >= 8, `postać: wpisy z ${pk.size} punktów`);
  ok(o.log.length > 0 && o.nowe === 0, "wpisy trafiły do raportu dnia (licznik nowych wyzerowany)");
  const w = widokZyciaB(s, z.id); const wf = widokFP(s, z.id);
  ok(!!w && !!wf && !!w.podatki.stan, "widoki zakładek „Życie” oraz „Hala i plaża” liczą się dla postaci");
  // licencja z kursu → życie po karierze
  o.uprawnienia.push({ kod: "lic-C", nazwa: "Licencja UEFA C", od: s.sezon });
  ok(uprawnieniaKariery(s, z.id).some((u) => u.kod === "lic-C") && /uprawnieniaKariery\(s, z\.id\)/.test(czytaj("src/engine/koniecKariery/poKarierze.ts")), "licencja z kursu PZPN zrobionego w trakcie gry przechodzi do życia po karierze (2.0.5)");
  sz = s;
}

// ——— D. parytet ———
console.log("D. Parytet: ten sam świat w obu trybach — te same reguły dla zawodników AI");
{
  ustawZiarno(2055); const M = cisza(() => nowaGra("Trener Parytetu", SCIEZKI_GRY.find((x) => x.id === "krakow-i")!));
  ustawZiarno(2055); const Z = cisza(() => swiatDlaKreatora("krakow-i"));
  let n = 0; const rozne: string[] = [];
  for (const id of Object.keys(M.zawodnicy).slice(0, 600)) {
    const a = M.zawodnicy[id], b = Z.zawodnicy[id]; if (!a || !b || !a.klubId) continue; n++;
    const fa = JSON.stringify([klauzula(M, a), sekcjaFutsalu(M, a.klubId), ocenaDyscypliny(a, "futsal"), ocenaDyscypliny(a, "plaza"), kategoriaKadryWoj(M, a), pasek(a, "etat", Math.round((a.pensja ?? 0) * 4), { brutto: 0, zus: 0 })]);
    const fb = JSON.stringify([klauzula(Z, b), sekcjaFutsalu(Z, b.klubId), ocenaDyscypliny(b, "futsal"), ocenaDyscypliny(b, "plaza"), kategoriaKadryWoj(Z, b), pasek(b, "etat", Math.round((b.pensja ?? 0) * 4), { brutto: 0, zus: 0 })]);
    if (fa !== fb) rozne.push(id);
  }
  ok(n > 100 && !rozne.length, `wspólne reguły (klauzula, sekcja futsalu, ocena hali/plaży, kadra ZPN, podatki): ${n} zawodników, różnic ${rozne.length}`);
  const k = Object.values(M.kluby).find((x) => x.poziom >= 4)!; const r = Object.values(M.kluby).find((x) => x.poziom === k.poziom && x.id !== k.id)!;
  ok(JSON.stringify(planWyjazdu(M, k.id, r.id)) === JSON.stringify(planWyjazdu(Z, k.id, r.id)), "plan wyjazdu na mecz (autokar, nocleg, posiłek) — ten sam w obu światach");
  const dz = czytaj("src/engine/dzien.ts"), kz = czytaj("src/engine/karieraZawodnika/dzien.ts");
  ok(/smaczkiBDnia\(s\)/.test(dz) && /futsalPlazaDnia\(s,/.test(dz) && /dalejDzien\(s\)/.test(kz) && /odbierzNoweB\(s, z\.id\)/.test(kz), "jeden hak w silniku dnia (oba tryby), kariera zawodnika tylko odbiera wpisy");
  const KZ = fs.readdirSync(path.join(GRA, "src/engine/karieraZawodnika")).map((f) => czytaj(`src/engine/karieraZawodnika/${f}`)).join("\n");
  ok(!/from "\.\.\/(smaczkiB|futsalPlaza)\/(?!stan")/.test(KZ), "kariera zawodnika bez własnych reguł smaczków B (importuje tylko odbiór wpisów)");
}

// ——— E. teksty ———
console.log("E. Teksty: korektor, bez pochodzenia przepisów w grze");
{
  const teksty: string[] = [];
  for (const o of Object.values(odczytB(bm.s)?.osoby ?? {})) for (const w of o.log) teksty.push(w.tekst);
  for (const o of Object.values(odczytB(sz)?.osoby ?? {})) for (const w of o.log) teksty.push(w.tekst);
  const zle = teksty.flatMap((t) => sprawdzTekst(t).filter((b) => b.waga === "blad").map((b) => `${b.kod}: ${b.opis} [${b.fragment}] ← ${t.slice(0, 80)}`));
  ok(!zle.length, `korektor: ${teksty.length} wpisów${zle.length ? `, błędy: ${zle.slice(0, 4).join(" || ")}` : ""}`);
  const unik = new Set(teksty).size; ok(unik >= teksty.length * 0.75, `różnorodność tekstów: ${unik}/${teksty.length} unikalnych`);
  const zakazane = /(https?:|źródł|uchwał\w* [IVX]+\/\d|§|art\. \d)/i;
  ok(!teksty.some((t) => zakazane.test(t)), "wpisy bez adresów, numerów uchwał i artykułów");
  const ui = [...fs.readdirSync(path.join(GRA, "src/ui/smaczkiB")).map((f) => czytaj(`src/ui/smaczkiB/${f}`)), ...fs.readdirSync(path.join(GRA, "src/ui/futsalPlaza")).map((f) => czytaj(`src/ui/futsalPlaza/${f}`))].join("\n");
  ok(!/\.zrodlo|\.pewnosc/.test(ui), "UI nie pokazuje pól z pochodzeniem przepisów");
  ok(SYMBOLE_B.length >= 30 && SYMBOLE_FP.length >= 12, `gramatyka: życie piłkarza ${SYMBOLE_B.length} symboli, hala i plaża ${SYMBOLE_FP.length}`);
}
console.log(`\nCzas: ${((performance.now() - t0) / 1000).toFixed(1)} s`);
if (bledy.length) { console.log(`\nBŁĘDY: ${bledy.length}`); for (const b of bledy) console.log(` - ${b}`); process.exit(1); }
console.log("\nOK — łatka 2.0.6 B: smaczki 16–30, futsal i piłka plażowa, jeden silnik");
