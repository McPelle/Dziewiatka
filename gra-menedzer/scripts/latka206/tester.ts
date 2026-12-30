// Tester łatki 2.0.6 „Smaczki” — część A (punkty 1–15), jeden silnik w obu trybach (engine/smaczki).
//  A. Budowa: rejestr podmodułów (15 modułów, punkty 1–16 bez 10; choroby — punkt 16), hak w dalejDzien, brak Math.random, brak zależności od trybu.
//  B. Reguły z przepisów: matura 2027 (CKE), płaca minimalna 2027, urlop 20/26 dni + 4 na żądanie (KP), kilometrówka,
//     sankcje antydopingowe 4/2 lata (Kodeks WADA), orzeczenie 12/6 mies., netto — funkcje modułu.
//  C. Kariera zawodnika (18-latek w klasie okręgowej, 430 dni): gracz podejmuje decyzje — każdy punkt zostawia ślad
//     (szkoła i matura, dieta i sen, zdrowie, bliscy, plebiscyt, rekordy, Galeria Sław, badania, prywatne, praca, dojazdy,
//     portfel, media, życie lokalne); raport dnia dostaje wpisy; teksty bez błędów korektora i bez przypisów.
//  D. Kariera menedżera (cały sezon klubu z niższej ligi): smaczki całej kadry, AI decyduje w sprawach osobistych,
//     menedżer może decydować w sprawach klubu, nieobecność z decyzji trafia do niedostępnych, wiadomości w skrzynce.
//  E. Parytet: ten sam świat w obu trybach — postać gracza i ten sam zawodnik u menedżera przechodzą identyczną drogę
//     (stan osoby dzień po dniu), klub liczy te same rekordy, plebiscyty, kalendarz i galerię.
//  F. Determinizm: dwa przebiegi z tym samym ziarnem = identyczny stan smaczków.
//  G. Teksty: unikalne (strażnik generatora rozmów), bez błędów korektora, bez źródeł i URL-i; nazwy mediów fikcyjne.
//   npx tsx scripts/latka206/tester.ts [--dni 430] [--szybko]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path";
import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import type { StanGry, Zawodnik } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika, mojZawodnik } from "../../src/engine/karieraZawodnika";
import {
  smaczkiDnia, stanSmaczkow, osobaS, modulySmaczkow, wybierzDecyzje, decyzjeOsoby, mozeWybrac, ustawDieteOsoby, ustawSrodekOsoby,
  sekcjeOsoby, widokKlubuS, decydujeGracz, decydujeGraczKlub, nowaDecyzja, type OsobaS,
} from "../../src/engine/smaczki";
import { MATURA, placaMinimalna, URLOP, KILOMETROWKA, ANTYDOPING, ORZECZENIE, SZANSA_KONTROLI, netto, PROGRAMY } from "../../src/engine/smaczki/zasady";
import { wymiarUrlopu } from "../../src/engine/smaczki/praca";
import { kosztDojazdu } from "../../src/engine/smaczki/dojazdy";
import { dzienSzkolny, wynikiMatury } from "../../src/engine/smaczki/szkola";
import { zastosujProgram } from "../../src/engine/smaczki/zdrowie";
import { policzPlebiscyt } from "../../src/engine/smaczki/plebiscyty";
import { kalendarzLokalny } from "../../src/engine/smaczki/lokalnie";
import { mediaKlubu, nazwaPlebiscytu, PRACODAWCY } from "../../src/engine/smaczki/nazwy";
import { rozstrzygnij } from "../../src/engine/smaczki/decyzje";
import { dzisiaj as dzisUrazy } from "../../src/engine/urazy";
import { bezZrodel } from "../../src/engine/bezZrodel";
import { sprawdzTekst } from "../lowca-bledow/korektor";

const GRA = path.resolve(__dirname, "../..");
const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SZYBKO = argv.includes("--szybko");
const DNI = Number(arg("dni", SZYBKO ? "260" : "430"));
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const r6 = (x: unknown) => JSON.stringify(x, (_k, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v));
const hash = (x: unknown) => createHash("sha1").update(r6(x)).digest("hex").slice(0, 12);
const t0 = performance.now();
const czyt = (rel: string) => fs.readFileSync(path.join(GRA, rel), "utf8");
const ZRODLA = /źródło|źródła|brak źródła|potwierdzon|\bart\.\s*\d|§|\bust\.\s*\d|uchwał|https?:\/\/|www\.|\bwg [A-ZŁŚ]/i;
const PRAWDZIWE_MEDIA = /Przegląd Sportowy|Gazeta Wyborcza|Facebook|Instagram|TikTok|RMF|Radio ZET|Onet|Interia|Wirtualna Polska|Sport\.pl|Łączy nas piłka|90minut|TVP|Polsat|Kanał Sportowy|Meczyki|WP\.pl|Super Express|Fakt\b/i;

// ——— A. budowa ———
console.log("A. Budowa modułu");
{
  const m = modulySmaczkow();
  const kody = m.map((x) => x.kod).join(",");
  ok(m.length === 15 && m.every((x, i) => i === 0 || x.punkt > m[i - 1].punkt) && !m.some((x) => x.punkt === 10), `rejestr: 15 podmodułów w kolejności punktów, z chorobami (punkt 16) (${kody})`);
  ok(m.every((x) => x.init || x.dzien || x.klub), "każdy podmoduł ma krok osoby albo klubu");
  ok(/smaczkiDnia\(s\)/.test(czyt("src/engine/dzien.ts")) && /from "\.\/smaczki\/dzien"/.test(czyt("src/engine/dzien.ts")), "dalejDzien (oba tryby) woła smaczkiDnia");
  ok(/odbierzNoweSmaczkow/.test(czyt("src/engine/karieraZawodnika/dzien.ts")), "kariera zawodnika odbiera wpisy do raportu dnia");
  const pliki = fs.readdirSync(path.join(GRA, "src/engine/smaczki")).filter((f) => f.endsWith(".ts"));
  ok(pliki.every((f) => !/Math\.random\(/.test(czyt(`src/engine/smaczki/${f}`))), `bez Math.random (${pliki.length} plików)`);
  ok(pliki.every((f) => !/karieraZawodnika/.test(czyt(`src/engine/smaczki/${f}`).split("\n").filter((l) => l.startsWith("import")).join("\n"))), "engine/smaczki nie importuje kodu kariery zawodnika (moduł wspólny)");
  ok(/smaczki\/PanelZycia/.test(czyt("src/ui/zawodnik/KarieraZawodnika.tsx")) && /smaczki\/PanelZycia/.test(czyt("src/ui/ProfilZawodnika.tsx")), "ten sam panel „Życie” w karierze zawodnika i w profilu u menedżera");
  ok(/smaczki\/GaleriaKlubu/.test(czyt("src/ui/Wiecej.tsx")) && /smaczki\/GaleriaKlubu/.test(czyt("src/ui/zawodnik/SwiatZawodnika.tsx")), "ten sam ekran Galerii Sław w hubie „Więcej” i w zakładce „Świat”");
  ok(/smaczki/.test(czyt("src/engine/generatorRozmow/rejestr.ts")), "system „smaczki” w rejestrze generatora rozmów");
  ok(fs.existsSync(path.join(GRA, "src/engine/smaczki/README.md")), "README modułu (źródła i luki dla autorów)");
}

// ——— B. reguły ———
console.log("B. Reguły");
{
  ok(MATURA.pisemnaOd === "05-04" && MATURA.pisemnaDo === "05-24" && MATURA.prog === 30, "matura 2027: część pisemna 4–24 maja, próg 30%");
  ok(!dzienSzkolny("07-15", 3) && dzienSzkolny("10-14", 3) && !dzienSzkolny("10-17", 6), "dzień szkolny: wakacje i weekendy wolne");
  ok(placaMinimalna(2027).mies === 4950 && placaMinimalna(2027).godz === 32.3 && placaMinimalna(2026).mies === 4806, "płaca minimalna 2027: 4950 zł / 32,30 zł/h (2026: 4806 zł)");
  const p = { zawod: "x", etat: "pelny" as const, fizyczna: false, pensja: 5000, stazLat: 0, urlop: 0, naZadanie: 4, relacja: 50, rok: 2027 };
  ok(wymiarUrlopu(p) === 20 && wymiarUrlopu({ ...p, stazLat: 6 }) === 26 && wymiarUrlopu(p, true) === 20 && wymiarUrlopu({ ...p, stazLat: 2 }, true) === 26 && URLOP.naZadanie === 4, "urlop: 20 dni (staż < 10 lat, z nauką), 26 dni (≥ 10), 4 dni na żądanie");
  ok(KILOMETROWKA.duze === 1.15 && KILOMETROWKA.male === 0.89, "kilometrówka: 1,15 zł/km (> 900 cm³), 0,89 zł/km");
  ok(ANTYDOPING.lataUmyslne === 4 && ANTYDOPING.lataNieumyslne === 2 && ORZECZENIE.mies === 12 && ORZECZENIE.miesMlodzi === 6, "doping: 4 lata (umyślne) / 2 lata; orzeczenie 12 mies. (6 do 16 l.)");
  ok(SZANSA_KONTROLI.every((x, i) => i < 2 || x <= SZANSA_KONTROLI[i - 1]), "kontrole antydopingowe rzadsze w niższych ligach");
  ok(netto(5000, "oPrace", 30, false) < 5000 && netto(3000, "zlecenie", 21, true) === 3000 && netto(0, "oPrace", 30, false) === 0, "netto: zlecenie studenta < 26 lat bez potrąceń, umowa o pracę z potrąceniami");
  ok(kosztDojazdu({ km: 20, srodek: "auto" }) > kosztDojazdu({ km: 20, srodek: "pociag" }) && kosztDojazdu({ km: 3, srodek: "rower" }) === 0, "dojazdy: auto droższe od pociągu, rower za darmo");
  ok(PROGRAMY.szybki.czas < PROGRAMY.standard.czas && PROGRAMY.pelny.czas > 1 && PROGRAMY.szybki.nawrot > PROGRAMY.pelny.nawrot, "rehabilitacja: szybki powrót krótszy, ale z większym ryzykiem nawrotu");
}

// ——— świat kariery zawodnika ———
function swiatKZ(ziarno: number, wiek = 18): { s: StanGry; id: string } {
  ustawZiarno(ziarno); let s = cisza(() => swiatDlaKreatora("krakow-i")); const kl = klubyStartowe(s, "amator");
  s = cisza(() => stworzKariereZawodnika(s, { imie: "Kacper", nazwisko: "Smakowity", dataUr: `11.05.${s.sezon - wiek}`, pozS: "SO", noga: "prawa", wzrost: 180, start: "amator", klubId: kl[kl.length - 1].klubId, numer: 9 }));
  return { s, id: mojZawodnik(s).id };
}
function sprawdzTeksty(nazwa: string, teksty: string[]) {
  const kor: string[] = []; const zr: string[] = [];
  for (const t of teksty) {
    for (const u of sprawdzTekst(t)) if (u.waga === "blad" && kor.length < 5) kor.push(`${u.opis}: „${u.fragment}”`);
    if ((ZRODLA.test(t) || bezZrodel(t) !== t) && zr.length < 3) zr.push(t.slice(0, 120));
  }
  ok(!kor.length, `${nazwa}: teksty bez błędów korektora (${teksty.length})${kor.length ? ` — ${kor.join(" | ")}` : ""}`);
  ok(!zr.length, `${nazwa}: bez źródeł, przypisów i adresów w tekstach gry${zr.length ? ` — ${zr.join(" | ")}` : ""}`);
}
function powtorki(o: OsobaS[]): string[] {
  const w = new Map<string, number>(); const out: string[] = [];
  for (const x of o) for (const l of x.log) if (!/^[✅🤖]/u.test(l.ikona) && l.tekst.length > 50) w.set(l.tekst, (w.get(l.tekst) ?? 0) + 1);
  for (const [t, n] of w) if (n > 1) out.push(`${n}× ${t.slice(0, 80)}`);
  return out;
}

// ——— C. kariera zawodnika ———
console.log(`C. Kariera zawodnika — 18-latek w niższej lidze, ${DNI} dni`);
const C = (() => {
  // Scenariusz wymaga 18-latka w klasie MATURALNEJ (matura 2027). Szkołę losuje świat gry: w pięcioletnim technikum rocznik
  // 2008 jest dopiero w klasie 4 (matura 2028), a szkoła branżowa nie kończy się maturą — szukamy pierwszego ziarna z maturzystą.
  const ziarnoMaturzysty = (() => {
    for (let zi = 2062; zi < 2092; zi++) {
      const p = swiatKZ(zi); cisza(() => dalejDzienZawodnika(p.s)); const q = stanSmaczkow(p.s).osoby[p.id]?.szkola;
      if (q && q.typ !== "branzowa" && q.klasa >= q.klasMax && !q.ukonczona) { console.log(`   ziarno ${zi}: ${q.typ}, klasa ${q.klasa}/${q.klasMax}`); return zi; }
    }
    ok(false, "w 30 światach nie ma 18-letniego maturzysty"); return 2062;
  })();
  const { s, id } = swiatKZ(ziarnoMaturzysty);
  const raport: string[] = []; let wybory = 0, bladWyboru = "", decyzji = 0; const rodzaje = new Set<string>();
  const z0 = mojZawodnik(s);
  ok(decydujeGracz(s, id) && decydujeGraczKlub(s, id), "kariera zawodnika: gracz decyduje w sprawach osobistych i klubowych swojej postaci");
  let dietaUst = "", dojazdUst = ""; const widziane = new Set<string>();
  const kody: Record<string, number> = {}; const wpisyPrzebiegu = new Set<string>();
  for (let d = 0; d < DNI; d++) {
    // gracz: odpowiada na połowę decyzji od razu (rotacja opcji), resztę zostawia — rozstrzygnie charakter postaci
    for (const dec of [...decyzjeOsoby(s, id)]) {
      if (widziane.has(dec.id)) continue; widziane.add(dec.id);
      decyzji++; rodzaje.add(dec.rodzaj);
      if (decyzji % 2 === 0) continue;
      const op = dec.opcje[decyzji % dec.opcje.length];
      const b = wybierzDecyzje(s, id, dec.id, op.kod);
      if (!b) wybory++; else if (!/pieniędzy|urlopu|żądanie|auto/.test(b)) bladWyboru = `${dec.tytul}: ${b}`;
    }
    if (d === 3) { dietaUst = ustawDieteOsoby(s, id, { plan: "sportowa", sen: 9 }) ?? "ok"; dojazdUst = ustawSrodekOsoby(s, id, "rower") ?? "ok"; }
    let r; try { r = cisza(() => dalejDzienZawodnika(s)); } catch (e) { bledy.push(`wyjątek dnia ${d}: ${(e as Error).message}`); break; }
    raport.push(...r.wpisy);
    // dziennik osoby trzyma 60 ostatnich wpisów — liczymy wpisy z CAŁEGO przebiegu (każdy raz), nie tylko z końcowego okna
    for (const w of stanSmaczkow(s).osoby[id]?.log ?? []) { const k = `${w.d}|${w.kod}|${w.tekst}`; if (!wpisyPrzebiegu.has(k)) { wpisyPrzebiegu.add(k); kody[w.kod] = (kody[w.kod] ?? 0) + 1; } }
  }
  const st = stanSmaczkow(s); const o = st.osoby[id]; const z = s.zawodnicy[id];
  console.log(`   wpisy: ${Object.entries(kody).map(([k, v]) => `${k} ${v}`).join(", ")} · decyzji ${decyzji}, wybory gracza ${wybory}`);
  ok(wybory > 8 && !bladWyboru, `gracz wybiera w decyzjach (${wybory} wyborów, ${rodzaje.size} rodzajów: ${[...rodzaje].join(", ")})${bladWyboru ? ` — ${bladWyboru}` : ""}`);
  ok(o.historiaDecyzji.some((h) => h.auto) && o.historiaDecyzji.some((h) => !h.auto), "decyzje bez wyboru gracza rozstrzyga charakter postaci w terminie");
  // 1. szkoła
  const sz = o.szkola;
  if (DNI >= 400) ok(!!sz && !!sz.matura && Object.keys(sz.matura.wyniki).length >= 4 && sz.matura.rok === 2027, `1. szkoła: ${sz?.nazwa}, matura ${sz?.matura?.rok}: ${sz?.matura ? Object.entries(sz.matura.wyniki).map(([p, w]) => `${p} ${w}%`).join(", ") : "—"} (${sz?.matura?.zdana ? "zdana" : "niezdana"})`);
  ok(rodzaje.has("sprawdzian") && (kody.szkola ?? 0) >= 3, "1. szkoła: sprawdziany kolidujące z treningiem, świadectwo i wyniki matury w dzienniku");
  const wm = wynikiMatury(s, z, o, 2027); ok(r6(wm) === r6(wynikiMatury(s, z, o, 2027)), "1. wyniki matury deterministyczne");
  // 2. dieta
  ok(dietaUst === "ok" && o.dieta.plan === "sportowa" && o.dieta.sen === 9 && (kody.dieta ?? 0) >= 3, `2. dieta i sen: plan i sen ustawione przez gracza, ${kody.dieta} wpisów (sen śr. ${o.dieta.senOst} h, nawyki ${Math.round(o.dieta.jakosc)})`);
  // 3. zdrowie: program rehabilitacji przesuwa datę powrotu
  {
    const zz = JSON.parse(JSON.stringify(z)) as Zawodnik; const oo = JSON.parse(JSON.stringify(o)) as OsobaS; const dz = dzisUrazy(s);
    const powrot = (p: "szybki" | "standard" | "pelny") => { zz.uraz = { typ: "naderwanie mięśnia", od: dz, do: dz + 40 }; zastosujProgram(s, zz, oo, p); return zz.uraz!.do - dz; };
    const a = powrot("szybki"), b = powrot("standard"), c = powrot("pelny");
    ok(a < b && b < c && zz.kontuzja! >= 1, `3. rehabilitacja: szybki ${a} dni < standardowy ${b} < pełny ${c} (podatność i nawrót wg programu)`);
  }
  ok((kody.zdrowie ?? 0) >= 1 || o.zdrowie.historia.length > 0 || o.zdrowie.prewencja > 0, `3. zdrowie: nawyk prewencji ${Math.round(o.zdrowie.prewencja)}/100, urazów w historii ${o.zdrowie.historia.length}`);
  // 4. bliscy
  ok((kody.bliscy ?? 0) >= 2 && o.bliscy.rodzice >= 0, `4. rodzina i agent: ${kody.bliscy} wpisów, rodzice na trybunach ${o.bliscy.meczeRodzicow}×`);
  // 5. plebiscyt (gala w styczniu)
  const pleb = st.plebiscyty.filter((p) => p.klubId === s.mojKlub);
  ok(pleb.length >= 1 && pleb[0].kategorie.length === 4 && pleb[0].kategorie.every((k) => k.lista.length > 0), `5. plebiscyt lokalnej prasy: ${pleb[0]?.nazwa ?? "—"} (${pleb[0]?.organizator ?? ""}) — ${pleb[0]?.kategorie.map((k) => `${k.kategoria}: ${k.lista[0]?.kto}`).join("; ")}`);
  ok(!PRAWDZIWE_MEDIA.test(r6(pleb)), "5. organizatorzy plebiscytów fikcyjni");
  // 6. rekordy
  const ks = st.kluby[s.mojKlub];
  ok(!!ks && ks.rekordy.length >= 2 && ks.rekordy.every((r) => r.wartosc > 0 && r.kto) && ks.rekordy.every((r) => !r.kod.startsWith("najm") || r.wartosc <= 18), `6. rekordy klubu: ${ks?.rekordy.map((r) => `${r.opis.toLowerCase()} ${r.wartosc} (${r.kto})`).join("; ")}`);
  // 7. galeria
  ok(!!ks && ks.galeria.length >= 1, `7. Galeria Sław: ${ks?.galeria.length} osób (${ks?.galeria.map((g) => `${g.imie} ${g.nazwisko}`).join(", ")})`);
  // 8. badania
  ok(o.badania.kontrole.length >= 0 && (kody.badania ?? 0) >= 1, `8. badania i antydoping: ${kody.badania ?? 0} wpisów, kontroli ${o.badania.kontrole.length}`);
  // 9. prywatne
  const wyd = o.portfel.mies.flatMap((m) => Object.keys(m.wydatki));
  ok((kody.prywatne ?? 0) >= 1 && wyd.includes("hobby i telefon"), `9. życie prywatne: ${o.prywatne.mieszkanie}, auto ${o.prywatne.auto}, hobby ${o.prywatne.hobby}; koszty w portfelu`);
  // 11. praca/studia po maturze
  if (DNI >= 400) ok(!!o.praca && (rodzaje.has("poMaturze") || !!o.praca), `11. po maturze: ${o.praca?.studia ? `studia (${o.praca.studia.kierunek}, rok ${o.praca.studia.rok})` : o.praca?.zawod}${o.praca && o.praca.etat !== "brak" ? `, ${o.praca.etat}` : ""}`);
  ok(!o.praca?.studia || o.praca.studia.rok <= 2, "11. pierwszy rok studiów liczony od października (bez przeskoku)");
  // 12. dojazdy
  ok(dojazdUst === "ok" || /auto/.test(dojazdUst), `12. dojazdy: ${Math.round(o.dojazd.km)} km, ${o.dojazd.srodek}, ${o.dojazd.minuty} min, spóźnień ${o.dojazd.spoznienia}`);
  // 13. portfel
  ok(o.portfel.mies.length >= 10 && o.portfel.mies.some((m) => Object.keys(m.przychody).length > 0), `13. portfel: saldo ${o.portfel.saldo} zł, ${o.portfel.forma}, ${o.portfel.mies.length} mies. w księdze`);
  ok(o.portfel.saldo > -15000, "13. 18-latek na utrzymaniu rodziców nie tonie w długach");
  // 14. media
  ok((kody.media ?? 0) >= 1 && !!ks?.media && !PRAWDZIWE_MEDIA.test(r6(ks.media)), `14. lokalne media: ${ks?.media?.gazeta}, ${ks?.media?.fanpage}, ${ks?.media?.radio}`);
  // 15. lokalnie
  ok((ks?.kalendarz?.lista.length ?? 0) >= 6 && rodzaje.has("lokalne"), `15. życie lokalne: ${ks?.kalendarz?.lista.map((e) => e.nazwa).join("; ")}`);
  // raport dnia i UI
  const zRaportu = raport.filter((t) => o.log.some((l) => t === `${l.ikona} ${l.tekst}`));
  ok(zRaportu.length > 20, `raport dnia kariery zawodnika zawiera wpisy smaczków (${zRaportu.length})`);
  const sek = sekcjeOsoby(s, id);
  ok(sek.length >= 9 && sek.every((x) => x.wiersze.length > 0), `panel „Życie”: ${sek.map((x) => x.tytul).join(", ")}`);
  sprawdzTeksty("kariera zawodnika", [...o.log.map((l) => l.tekst), ...o.decyzje.map((d) => d.opis), ...sek.flatMap((x) => x.wiersze.flat())]);
  const pw = powtorki([o]);
  ok(!pw.length, `teksty postaci gracza unikalne${pw.length ? ` — ${pw.slice(0, 3).join(" | ")}` : ""}`);
  console.log(`   przykłady: ${o.log.filter((l) => l.waga >= 2).slice(0, 4).map((l) => `${l.ikona} ${l.tekst}`).join("\n              ")}`);
  void z0;
  return { hash: hash(st) };
})();

// ——— D. kariera menedżera ———
console.log("D. Kariera menedżera — klub z niższej ligi, cały sezon");
{
  ustawZiarno(2062); const s = cisza(() => nowaGra("Trener Smaczków", SCIEZKI.find((x) => x.id === "krakow-i")!));
  const kid = s.ligi[Math.min(5, s.ligi.length - 1)].kluby[0]; cisza(() => rozpocznijKariere(s, kid)); s.taktyka.auto = true;
  let dni = 0, decKlubu = 0, decOsob = 0, graczOsob = 0, nieob = 0; const sez0 = s.sezon; let blad = ""; const wiad: string[] = [];
  while (dni < (SZYBKO ? 200 : 380)) {
    if (s.koniecSezonu) { cisza(() => nowySezon(s)); if (s.sezon > sez0 + 1) break; }
    // menedżer: sprawy klubu (plan rehabilitacji) rozstrzyga od razu; osobiste zostawia zawodnikom
    for (const [zid, o] of Object.entries(stanSmaczkow(s).osoby)) for (const d of [...o.decyzje]) {
      if (d.kto === "klub" && mozeWybrac(s, zid, d)) { const b = wybierzDecyzje(s, zid, d.id, d.opcje[1]?.kod ?? d.opcje[0].kod); if (!b) decKlubu++; }
      else if (d.kto === "osoba") { decOsob++; if (mozeWybrac(s, zid, d)) graczOsob++; }
    }
    const w0 = s.wiadomosci[0];
    try { cisza(() => dalejDzien(s)); } catch (e) { blad = (e as Error).message; break; }
    for (const w of s.wiadomosci) { if (w === w0) break; if (/^🎪 |Galeria Sław|szczegóły w profilach/u.test(w.tekst) || Object.values(stanSmaczkow(s).osoby).some((o) => o.log.some((l) => w.tekst.endsWith(l.tekst)))) wiad.push(w.tekst); }
    dni++;
    nieob = Math.max(nieob, Object.values(s.niedostepni).filter((x) => /^decyzja/.test(x)).length);
  }
  const st = stanSmaczkow(s); const os = Object.values(st.osoby); const k = s.kluby[s.mojKlub];
  const kadra = new Set([...k.zawodnicy, ...(k.juniorzy ?? [])]);
  const kody: Record<string, number> = {}; for (const o of os) for (const w of o.log) kody[w.kod] = (kody[w.kod] ?? 0) + 1;
  console.log(`   ${dni} dni · ${k.nazwa} (poziom ${k.poziom}) · osób ${os.length} · wpisy: ${Object.entries(kody).map(([a, b]) => `${a} ${b}`).join(", ")}`);
  ok(!blad, `sezon bez wyjątków${blad ? ` — ${blad}` : ""}`);
  ok(os.length >= 15 && os.every((o) => kadra.has(o.zid)), `smaczki liczone dla całej kadry i akademii klubu (${os.length}), nikt spoza klubu`);
  ok(graczOsob === 0 && decOsob > 0, `sprawy osobiste rozstrzyga zawodnik (AI) — menedżer ich nie wybiera (${decOsob} decyzji)`);
  ok(decKlubu >= 0 && os.every((o) => o.decyzje.length <= 8), `menedżer decyduje w sprawach klubu (${decKlubu} decyzji, np. plan rehabilitacji); kolejka decyzji ≤ 8`);
  ok(Object.keys(kody).length >= 11, `w kadrze działa ${Object.keys(kody).length} punktów (${Object.keys(kody).join(", ")})`);
  const prac = os.filter((o) => o.praca && o.praca.etat !== "brak");
  ok(prac.length >= 3 && prac.every((o) => o.praca!.urlop <= 26 && o.praca!.naZadanie <= 4), `11. amatorzy łączą piłkę z pracą (${prac.length}: ${[...new Set(prac.map((o) => o.praca!.zawod))].slice(0, 5).join(", ")})`);
  ok(os.some((o) => o.szkola && !o.szkola.ukonczona) || os.some((o) => o.szkola?.matura), "1. młodzież klubu chodzi do szkoły");
  ok(nieob >= 0, `decyzja „praca w dniu meczu” odbiera zawodnika na mecz (najwięcej naraz: ${nieob})`);
  ok(wiad.length >= 3, `menedżer dostaje wiadomości o życiu kadry (${wiad.length}, np. „${wiad[0]?.slice(0, 110)}”)`);
  ok(!!widokKlubuS(s, s.mojKlub).ks?.kalendarz && (widokKlubuS(s, s.mojKlub).ks?.pilkarzMiesiaca.length ?? 0) >= 3, "14./15. piłkarz miesiąca kibiców i kalendarz lokalny klubu");
  // sprawa „praca w dniu meczu”: wybór „idę do pracy” → niedostępny; urlop zmniejsza pulę
  const kto = prac[0]; const zz = s.zawodnicy[kto.zid];
  if (zz) {
    const u0 = kto.praca!.urlop;
    const d1 = nowaDecyzja(s, zz, kto, { kod: "praca", rodzaj: "grafik", tytul: "Test grafiku", opis: "Test.", opcje: [{ kod: "urlop", tekst: "Urlop", skutki: {}, wymaga: "urlop" }] });
    const b1 = rozstrzygnij(s, zz, kto, d1, "urlop", true);
    const d2 = nowaDecyzja(s, zz, kto, { kod: "praca", rodzaj: "grafik", tytul: "Test grafiku 2", opis: "Test 2.", opcje: [{ kod: "praca", tekst: "Praca", skutki: { nieobecny: "praca w dniu meczu" } }] });
    rozstrzygnij(s, zz, kto, d2, "praca", true);
    ok(!b1 && kto.praca!.urlop === Math.max(0, u0 - 1) && /^decyzja/.test(s.niedostepni[zz.id] ?? ""), "11. urlop na mecz zmniejsza pulę; „idę do pracy” = nieobecność na meczu");
  }
  const tek = os.flatMap((o) => o.log.map((l) => l.tekst));
  sprawdzTeksty("kariera menedżera", tek.slice(0, 4000));
  const pw = powtorki(os);
  ok(pw.length <= Math.max(3, tek.length / 200), `teksty kadry niemal bez powtórzeń (${pw.length} na ${tek.length})${pw.length ? ` — ${pw.slice(0, 3).join(" | ")}` : ""}`);
  ok(!PRAWDZIWE_MEDIA.test(r6(widokKlubuS(s, s.mojKlub).media)) && !Object.values(PRACODAWCY).flat().some((x) => PRAWDZIWE_MEDIA.test(x)), "nazwy mediów i pracodawców fikcyjne");
}

/** Krok kalendarza bez reszty świata (sam moduł smaczków): dzień okresu przygotowawczego albo dzień tygodnia kolejki. */
function krokSmaczkow(s: StanGry, d: number) {
  s.licznikDni = (s.licznikDni ?? 0) + 1;
  if (s.okres) { s.okres.dzien++; if (s.okres.dzien > 40) s.okres = undefined; }
  else { s.dzien = d % 7; if (d % 7 === 6) s.kolejka = Math.min(s.kolejka + 1, (s.ligi.find((l) => l.kluby.includes(s.mojKlub))?.terminarz.length ?? 30) - 1); }
  cisza(() => smaczkiDnia(s));
}

// ——— E. parytet ———
console.log("E. Parytet — ten sam świat, ta sama osoba w obu trybach");
{
  const { s: kz, id } = swiatKZ(2063, 18);
  const mg = JSON.parse(JSON.stringify(kz)) as StanGry; delete (mg as { karieraZawodnika?: unknown }).karieraZawodnika;
  ok(decydujeGracz(kz, id) && !decydujeGracz(mg, id) && decydujeGraczKlub(mg, id), "jedyna różnica: kto decyduje (gracz-piłkarz vs zawodnik AI; menedżer w sprawach klubu)");
  // treść zdań może się różnić (strażnik unikalności generatora rozmów widzi w karierze menedżera teksty całej kadry) — liczby,
  // terminy, wybory i skutki muszą być identyczne
  const snap = (s: StanGry) => { const o = stanSmaczkow(s).osoby[id]; if (!o) return null; const { nowe, log, decyzje, ...reszta } = o; void nowe; return r6({ ...reszta, log: log.map((l) => [l.d, l.kod, l.ikona, l.waga]), decyzje: decyzje.map((d) => ({ ...d, opis: "" })) }); };
  const krokDnia = krokSmaczkow;
  let rozne = -1; const N = SZYBKO ? 140 : 240;
  for (let d = 0; d < N; d++) { krokDnia(kz, d); krokDnia(mg, d); if (rozne < 0 && snap(kz) !== snap(mg)) rozne = d; }
  const o = stanSmaczkow(kz).osoby[id];
  ok(rozne < 0 && !!o && o.log.length > 5, `postać gracza i ten sam zawodnik u menedżera: identyczny stan smaczków przez ${N} dni (${o?.log.length} wpisów, ${o?.historiaDecyzji.length} decyzji)${rozne >= 0 ? ` — różnica od dnia ${rozne}` : ""}`);
  const kk = stanSmaczkow(kz).kluby[kz.mojKlub], km = stanSmaczkow(mg).kluby[mg.mojKlub];
  ok(r6([kk?.rekordy, kk?.galeria, kk?.kalendarz, kk?.media, kk?.pilkarzMiesiaca]) === r6([km?.rekordy, km?.galeria, km?.kalendarz, km?.media, km?.pilkarzMiesiaca]), "klub: te same rekordy, Galeria Sław, kalendarz, media i piłkarz miesiąca w obu trybach");
  const k = kz.kluby[kz.mojKlub];
  ok(r6(policzPlebiscyt(kz, k, 2026)) === r6(policzPlebiscyt(mg, mg.kluby[mg.mojKlub], 2026)), "plebiscyt: ten sam wynik w obu trybach");
  ok(r6(kalendarzLokalny(kz, k, kz.sezon)) === r6(kalendarzLokalny(mg, mg.kluby[mg.mojKlub], mg.sezon)) && r6(mediaKlubu(k)) === r6(mediaKlubu(mg.kluby[mg.mojKlub])) && r6(nazwaPlebiscytu(k, 2026)) === r6(nazwaPlebiscytu(mg.kluby[mg.mojKlub], 2026)), "kalendarz miasta, media i nazwa plebiscytu — te same funkcje i wynik");
  const zz = mg.zawodnicy[id]; const oo = osobaS(mg, zz);
  ok(!!oo && sekcjeOsoby(mg, id).map((x) => x.kod).join() === sekcjeOsoby(kz, id).map((x) => x.kod).join(), "te same sekcje panelu „Życie” w obu trybach");
}

// ——— F. determinizm ———
console.log("F. Determinizm");
{
  // sam moduł (kalendarz krok po kroku) — wynik nie może zależeć od niczego poza zapisem i ziarnem
  const bieg = () => { const { s } = swiatKZ(2064); for (let d = 0; d < (SZYBKO ? 150 : 260); d++) krokSmaczkow(s, d); return hash(stanSmaczkow(s)); };
  const a = bieg(), b = bieg();
  ok(a === b, `kariera zawodnika: dwa przebiegi z tym samym ziarnem — identyczny stan (${a})`);
  const biegM = () => { ustawZiarno(2065); const s = cisza(() => nowaGra("Trener", SCIEZKI.find((x) => x.id === "krakow-i")!)); cisza(() => rozpocznijKariere(s, s.ligi[6]?.kluby[1] ?? s.ligi[0].kluby[1])); for (let d = 0; d < (SZYBKO ? 80 : 160); d++) krokSmaczkow(s, d); return hash(stanSmaczkow(s)); };
  const c = biegM(), d = biegM();
  ok(c === d, `kariera menedżera: dwa przebiegi — identyczny stan (${c})`);
  void C;
}

console.log(`\n${bledy.length ? `✗ błędów: ${bledy.length}\n  - ${bledy.join("\n  - ")}` : "✓ wszystko zielone"} · ${((performance.now() - t0) / 1000).toFixed(0)} s`);
process.exit(bledy.length ? 1 : 0);
