// Audyt 2026 runda 8 — testy regresji poprawek (pozycje 293+ listy audytu) i ścieżki rzadkie kariery.
//   npx tsx scripts/audyt-2026/r8.ts [--bez-karier]
// --bez-karier: tylko szybkie testy jednostkowe (bez dwóch sezonów botem: spadek z Ekstraklasy → awans, zwolnienie → nowy klub).
// Kod wyjścia 1 przy błędzie.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { Bot } from "../testy-gry/bot";
import { startKariery } from "../testy-gry/kariera";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { generujKonferencje, nowySezon, rozpocznijKariere, wolneKlubyDlaZwolnionego, przejmijKlub } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ubierzKonferencje, watkiDodatkowe } from "../../src/engine/generatorRozmow/konferencja";
import { rozpocznijMeczNaZywo, krokMinuty } from "../../src/engine/meczNaZywo";
import { sezonCelu } from "../../src/engine/celeZarzadu";
import { wiadomoscEpoki } from "../../src/engine/generatorEpoki/teksty";
import { czKlubu } from "../../src/engine/audyt2026/rodzaj";
import { wLidze } from "../../src/engine/audyt2026/ligi";
import { wpisyTransferow } from "../../src/engine/rejestrTransferow";
import { zakresUmiej } from "../../src/engine/zakresUmiej";
import { rozwinAtrybuty } from "../../src/engine/atrybuty";
import { wojKlubu } from "../../src/engine/regiony";
import type { StanGry } from "../../src/engine/types";
import type { PytanieKonfG } from "../../src/engine/generatorRozmow/typy";
import type { WpisKroniki } from "../../src/engine/generatorSwiata/stan";

const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (!w) bledy.push(opis); console.log(`${w ? "  ✓" : "  ✗"} ${opis}`); };
const cicho = <T>(f: () => T): T => { const l = console.log, w = console.warn, e = console.error; console.log = () => {}; console.warn = () => {}; console.error = () => {}; try { return f(); } finally { console.log = l; console.warn = w; console.error = e; } };

function kariera(poziom: number, ziarno = 88): StanGry {
  ustawZiarno(ziarno);
  return cicho(() => {
    const s = nowaGra("Test r8", SCIEZKI.find((x) => x.id === "krakow-i")!);
    rozpocznijKariere(s, [...s.ligi[poziom - 1].kluby].sort()[0]);
    return s;
  });
}

/** Gra botem do końca sezonu (bez nowySezon). Zwraca liczbę dni. */
function grajSezon(s: StanGry, bot: Bot, maxDni = 520): number {
  let d = 0;
  while (!s.koniecSezonu && d < maxDni) { bot.dzien(s); cicho(() => dalejDzien(s)); d++; }
  return d;
}
/** Wiadomości (z archiwum ważnych) — opcjonalnie tylko z danego sezonu (rozliczenie po sezonie ma numer kończonego sezonu). */
const teksty = (s: StanGry, sezon?: number) => s.wiadomosci.concat(s.wiadomosciWazne ?? []).filter((w) => sezon == null || w.sezon === sezon).map((w) => w.tekst);

/** Sprzeczności celu sezonu: raport „niezrealizowany/na granicy” vs „✅ … zrealizowany” (i odwrotnie) dla tego samego celu. */
function sprzecznoscCelu(t: string[]): string | null {
  const rap = t.find((x) => x.startsWith("📊 Raport sezonu dla zarządu"));
  if (!rap) return null;
  const m = rap.match(/Cel „([^”]+)”: (zrealizowany|na granicy|niezrealizowany)/); if (!m) return null;
  const ok = t.some((x) => x.startsWith(`✅ Cel zarządu „${m[1]}”`)), zle = t.some((x) => x.startsWith(`Zarząd rozczarowany — cel „${m[1]}”`));
  if (m[2] === "zrealizowany" && zle) return `raport: zrealizowany, rozliczenie: rozczarowanie (${m[1]})`;
  if (m[2] !== "zrealizowany" && ok) return `raport: ${m[2]}, rozliczenie: ✅ zrealizowany (${m[1]})`;
  return null;
}

async function main() {
  const tylkoSzybkie = process.argv.includes("--bez-karier");

  console.log("293. Generator rozmów: nagłówek pasuje do cytatu (wsparcie ≠ laurka, zawodnik ≠ zespół, ostrożność ≠ krytyka)");
  {
    const s = kariera(1); const z = s.zawodnicy[s.kluby[s.mojKlub].zawodnicy[3]];
    const opcje: { t: string; m: number; zm?: number; zle: RegExp; dobre?: RegExp }[] = [
      { t: "To ogromna strata, nie da się go zastąpić.", m: -1, zm: 4, zle: /stawia na|Laurka|wielkie słowa|chwali/ },
      { t: "Każdy ma gorszy mecz — dalej w niego wierzę.", m: 1, zm: 6, zle: /stawia na|Laurka|wielkie słowa|chwali/, dobre: /broni|Kredyt zaufania|murem|wspiera|nie skreśla/ },
      { t: "Uczy się — zapisaliśmy go na kurs, reszta pomaga.", m: 1, zm: 4, zle: /stawia na|Laurka|wielkie słowa|chwali/ },
      { t: "Tak grać nie można. Wyciągnę konsekwencje.", m: -1, zm: -8, zle: /krytykuje zespół|pod adresem drużyny/ },
      { t: "Każdy ma swoją cenę — taka jest piłka.", m: -1, zm: -4, zle: /krytykuje zespół|pod adresem drużyny/ },
      { t: "Remis będzie dobrym wynikiem.", m: -1, zle: /krytykuje zespół|pod adresem drużyny/ },
      { t: "Szukamy konkretnie — jeden, dwóch zawodników do środka pola.", m: -1, zle: /krytykuje zespół|pod adresem drużyny/ },
      { t: "Zawodnicy muszą dać więcej.", m: -3, zle: /^$/, dobre: /krytykuje zespół|pod adresem drużyny|iskrzy|pod presją/ },
    ];
    const zle: string[] = []; let dobrych = 0, zDobrym = 0;
    for (let i = 0; i < 25; i++) {
      const pyt: PytanieKonfG[] = [{ kontekst: "Test", pytanie: "Pytanie?", opcje: opcje.map((o) => ({ tekst: o.t, morale: o.m, zarzad: 0, odzew: "x", ...(o.zm != null ? { zawodnik: { id: z.id, morale: o.zm } } : {}) })) }];
      const [p] = cicho(() => ubierzKonferencje(s, "po", pyt));
      p.opcje.forEach((o, j) => {
        const n = o.naglowek ?? "";
        if (opcje[j].zle.test(n)) zle.push(`„${opcje[j].t}” → ${n}`);
        if (opcje[j].dobre) { zDobrym++; if (opcje[j].dobre!.test(n)) dobrych++; }
      });
    }
    ok(!zle.length, `25 × 8 nagłówków bez szablonu niepasującego do cytatu${zle.length ? `: ${zle.slice(0, 3).join(" | ")}` : ""}`);
    ok(dobrych === zDobrym, `wsparcie i krytyka zespołu dostają własne nagłówki (${dobrych}/${zDobrym})`);
  }

  console.log("294. Konferencja po meczu: pytanie szablonu pasuje do meczu i ligi");
  {
    const s = kariera(1, 89); const zle: string[] = [];
    s.kluby[s.mojKlub].seria = 0; s.zarzad = 80;
    for (let i = 0; i < 300; i++) {
      s.konferencja = undefined;
      const [m, n] = i % 3 === 0 ? [4, 0] : i % 3 === 1 ? [1, 0] : [1, 1];
      cicho(() => generujKonferencje(s, m, n, false));
      const k = s.konferencja as { pytanie: string; opcje: { tekst: string }[] } | undefined;
      if (!k) continue;
      const t = [k.pytanie, ...k.opcje.map((o) => o.tekst)].join(" | ");
      if (/hat-trick|z rzędu|Prowadziliście|plotki o zwolnieniu|awans/i.test(t)) zle.push(t);
    }
    ok(!zle.length, `300 konferencji w Ekstraklasie (seria 0, zarząd 80, bez hat-tricka): bez „awansu”, „hat-tricka”, „z rzędu”, „prowadziliście”, „zwolnienia”${zle.length ? `: ${zle[0]}` : ""}`);
  }

  console.log("295. Mecz na żywo: race w doliczonym czasie 1. połowy nie przerywają gry w 46. minucie");
  {
    const s = kariera(1, 90); const ryw = s.ligi[0].kluby.find((x) => x !== s.mojKlub)!;
    const m = cicho(() => rozpocznijMeczNaZywo(s, s.mojKlub, ryw));
    let i = 0;
    while (!(m.polowa === 1 && m.min >= 46) && i++ < 80) cicho(() => krokMinuty(s, m));
    m.dolicz[0] = 12; // sufit doliczonego czasu — kolejne opóźnienie już go nie wydłuża, więc połowa kończy się w tej samej minucie co raca
    const kon1 = 45 + m.dolicz[0];
    while (m.polowa === 1 && m.min < kon1 - 1 && i++ < 120) cicho(() => krokMinuty(s, m));
    m.akcjeKibicow = [...(m.akcjeKibicow ?? []).slice(0, m.akcjeIdx ?? 0), { min: m.min + 1, tekst: "🔥 Race na murawie!", sektor: "gosci", kara: 2, opoznienie: 8, wizual: "pirotechnika" }];
    while (m.polowa === 1 && i++ < 140) cicho(() => krokMinuty(s, m));
    for (let j = 0; j < 3; j++) cicho(() => krokMinuty(s, m));
    const po = m.komentarz.filter((c) => /Gra przerwana — stewardzi gaszą race/.test(c.tekst) && /^4[6-9]'/.test(c.min));
    ok(m.polowa === 2 && !po.length, `po przerwie bez „Gra przerwana — stewardzi gaszą race” (2. połowa, ${m.min}. min, przerwaRac=${m.przerwaRac ?? 0})`);
    // kontrola: w trakcie połowy przerwa działa (2 minuty: gaszenie + wznowienie)
    const m2 = cicho(() => rozpocznijMeczNaZywo(s, s.mojKlub, ryw)); m2.akcjeKibicow = [{ min: 20, tekst: "🔥 Race na murawie!", sektor: "gosci", kara: 2, opoznienie: 8, wizual: "pirotechnika" }]; m2.akcjeIdx = 0;
    for (let j = 0; j < 24; j++) cicho(() => krokMinuty(s, m2));
    const k2 = m2.komentarz.map((c) => c.tekst);
    ok(k2.some((t) => /Gra przerwana — stewardzi/.test(t)) && k2.some((t) => /sędzia wznawia grę/.test(t)), "race w 20. minucie: przerwa i wznowienie w komentarzu");
  }

  console.log("296. Cele zarządu: termin jak w całej grze („do sezonu 2027/28”)");
  ok(sezonCelu(2027) === "2027/28" && sezonCelu(2099) === "2099/00", `sezonCelu: ${sezonCelu(2027)}, ${sezonCelu(2099)}`);

  console.log("297. Teksty: karuzela trenerska, wycofanie klubu, nagroda za miejsce");
  {
    const s = kariera(4, 91);
    const blekitni = Object.values(s.kluby).find((k) => /^Błękitni/.test(k.nazwa)) ?? s.kluby[s.mojKlub];
    const w: WpisKroniki = { k: blekitni.id, s: s.sezon, kol: 0, t: "epoka" as WpisKroniki["t"], d: { e: "trenerAwans", a: "Jan Kowalczyk", b: "Kania Gostyń", c: "Michał Nowicki" }, n: 0 };
    let zle = "", n = 0;
    for (let i = 0; i < 12; i++) {
      const t = cicho(() => wiadomoscEpoki(s, { ...w, n: i }));
      if (/sięga po Kowalczyk\b|poprowadził Kania|Zastępuje Michał Nowicki| — Szkoleniowiec/.test(t) || (/^Błękitni/.test(blekitni.nazwa) && /Błękitni \S+ sięga /.test(t))) zle = t;
      if (/Szkoleniowiec, który poprowadził Kanię Gostyń do sukcesu.*Zastępuje Michała Nowickiego/.test(t)) n++;
    }
    ok(!zle && n > 0, `karuzela: „poprowadził Kanię Gostyń”, „Zastępuje Michała Nowickiego”${zle ? ` — było: ${zle}` : ""}`);
    ok(czKlubu("Stal Pleszew", "wycofał", "wycofali") === "wycofała" && czKlubu("Pogoń Szczecin", "wygrał", "wygrali") === "wygrała" && czKlubu("Start Krasnystaw", "wygrał", "wygrali") === "wygrał", "rodzaj: Stal/Pogoń żeńskie, Start męski");
    ok(wLidze("Betclic 3. Liga, gr. II") === "w Betclic 3. Lidze, gr. II", `nagroda za miejsce: „${wLidze("Betclic 3. Liga, gr. II")}”`);
  }

  console.log("300. Konferencja „Sprawy lokalne”: murawa i warunki z engine/pogoda od III ligi w górę (niżej — dotychczasowe pytanie)");
  for (const [poziom, ma] of [[4, true], [9, false]] as const) {
    const s = kariera(poziom, 92); const ryw = s.ligi[poziom - 1].kluby.find((x) => x !== s.mojKlub)!;
    const deszcz = { nazwa: "Ulewa", ikona: "🌧️", gole: 0.9, frek: 0.8, atut: 0.95, kod: "deszcz", temp: 6, kodBoiska: "blotnista" } as unknown as NonNullable<StanGry["prognoza"]>["final"];
    let zCytatem = 0, lok = 0, podwojne = 0;
    for (let i = 0; i < 400; i++) {
      s.prognoza = { sezon: s.sezon, kolejka: s.kolejka, final: deszcz } as unknown as StanGry["prognoza"];
      const pyt = cicho(() => watkiDodatkowe(s, "po", { rywalId: ryw }));
      const l = pyt.find((p) => p.kontekst === "Sprawy lokalne" && /Jak się na tym gra\?|To wymówka czy realny problem\?|Kto za to odpowiada\?|Murawa|Boisko jest|trawa zamieniła/.test(p.pytanie));
      if (l) { lok++; if (/„/.test(l.pytanie)) zCytatem++; if (/„/.test(l.pytanie) && pyt.some((p) => p.kontekst === "Warunki")) podwojne++; }
    }
    ok(ma ? zCytatem > 0 && podwojne === 0 : zCytatem === 0, `poziom ${poziom}: pytanie o murawę ${lok}×, z wypowiedzią o warunkach ${zCytatem}×, podwójnie z „Warunki” ${podwojne}×`);
  }

  if (tylkoSzybkie) { koniec(); return; }

  console.log("298. Ścieżka rzadka: spadek z Ekstraklasy → cel „powrót”, potem awans → cel beniaminka; raport = rozliczenie");
  {
    const s = startKariery({ ziarno: 2026, sciezkaId: "krakow-i", poziom: 1, typ: "istniejacy", tryb: "kariera", klubIdx: 3, woj: "małopolskie" } as Parameters<typeof startKariery>[0]);
    const bot = new Bot(2026); const moj = () => s.kluby[s.mojKlub];
    const nazwa = moj().nazwa;
    const oslab = (u: number) => { for (const id of moj().zawodnicy) { const z = s.zawodnicy[id]; if (z) { rozwinAtrybuty(z, u - z.umiej); z.umiej = u; z.potencjal = Math.max(u, z.potencjal ?? u); } } }; // atrybuty razem z OVR (silnik meczu liczy z atrybutów)
    oslab(35); s.zarzad = 100;
    let dni = 0;
    while (!s.koniecSezonu && dni < 520) { bot.dzien(s); if (s.zwolniony) break; s.zarzad = 100; if (dni % 7 === 0) oslab(35); cicho(() => dalejDzien(s)); dni++; }
    const sez1 = s.sezon; const t1 = teksty(s, sez1);
    ok(!s.zwolniony && s.koniecSezonu, `sezon w Ekstraklasie dograny (${nazwa}, ${dni} dni)`);
    const sp1 = sprzecznoscCelu(t1); ok(!sp1, `raport sezonu zgodny z rozliczeniem celu${sp1 ? `: ${sp1}` : ""}`);
    cicho(() => nowySezon(s));
    const t2 = teksty(s, sez1);
    ok(moj().poziom === 2, `spadek: ${nazwa} w ${s.ligi[1].nazwa} (poziom ${moj().poziom})`);
    ok(!!s.celDlugo && /powrót do Ekstraklasy/.test(s.celDlugo.opis) && s.celDlugo.startPoziom === 2, `cel długofalowy po spadku: „${s.celDlugo?.opis}” (do sezonu ${sezonCelu(s.celDlugo?.doSezonu ?? 0)})`);
    ok(teksty(s).some((x) => /Spadek przekreśla długofalowy cel/.test(x)), "wiadomość: spadek przekreśla poprzedni cel");
    ok(!/natychmiastowy/.test(s.celDlugo?.opis ?? "") || s.cel === "Awans", `cel sezonu zgodny z „natychmiastowym powrotem”: ${s.cel}`);
    ok(!t2.some((x) => /Nagroda za \d+\. miejsce w (PKO|Betclic)/.test(x)), "nagroda za miejsce w miejscowniku");
    // sezon w 1. Lidze: drużyna wzmocniona — awans
    oslab(80); dni = 0;
    while (!s.koniecSezonu && dni < 520) { bot.dzien(s); if (s.zwolniony) break; s.zarzad = 100; if (dni % 7 === 0) oslab(80); cicho(() => dalejDzien(s)); dni++; }
    const sez2 = s.sezon; const sp2 = sprzecznoscCelu(teksty(s, sez2)); ok(!sp2, `1. Liga: raport sezonu zgodny z rozliczeniem${sp2 ? `: ${sp2}` : ""}`);
    cicho(() => nowySezon(s));
    ok(moj().poziom === 1, `awans: ${nazwa} wraca do Ekstraklasy (poziom ${moj().poziom})`);
    ok(teksty(s).some((x) => /Długofalowy cel zarządu ZREALIZOWANY: natychmiastowy powrót|Długofalowy cel zarządu ZREALIZOWANY: powrót/.test(x)), "wiadomość: cel „powrót” zrealizowany");
    ok(!!s.celDlugo && s.celDlugo.startPoziom === 1 && /Ekstraklas/.test(s.celDlugo.opis) && !/awans|powrót/.test(s.celDlugo.opis), `nowy cel w Ekstraklasie: „${s.celDlugo?.opis}”`);
    ok(s.cel !== "Awans", `cel sezonu w Ekstraklasie: ${s.cel}`);
  }

  console.log("299. Ścieżka rzadka: zwolnienie → nowy klub w innym województwie (liga centralna)");
  {
    const s = startKariery({ ziarno: 7, sciezkaId: "pomorskie-slupsk", poziom: 4, typ: "istniejacy", tryb: "kariera", klubIdx: 2, woj: "pomorskie" } as Parameters<typeof startKariery>[0]);
    const bot = new Bot(7); const stary = s.mojKlub; const wojS = wojKlubu(s.kluby[stary]);
    let dni = 0;
    while (!s.zwolniony && !s.koniecSezonu && dni < 400) { bot.dzien(s); s.zarzad = 0; for (const id of s.kluby[s.mojKlub].zawodnicy) { const z = s.zawodnicy[id]; if (z) z.umiej = 20; } cicho(() => dalejDzien(s)); dni++; }
    ok(!!s.zwolniony, `zwolnienie po ${dni} dniach (${s.kluby[stary].nazwa}, zarząd 0)`);
    if (s.zwolniony) {
      const lista = wolneKlubyDlaZwolnionego(s);
      const inny = lista.find((id) => wojKlubu(s.kluby[id]) !== wojS);
      ok(!!inny, `na liście wolnych klubów jest klub z innego województwa (${lista.length} klubów; ${inny ? `${s.kluby[inny].nazwa}, ${wojKlubu(s.kluby[inny])}` : "brak"})`);
      if (inny) {
        cicho(() => przejmijKlub(s, inny));
        const k = s.kluby[s.mojKlub];
        ok(s.mojKlub === inny && !s.zwolniony, `nowy klub: ${k.nazwa} (${wojKlubu(k)})`);
        ok(!!s.celDlugo && s.celDlugo.startPoziom === k.poziom, `cel długofalowy nowego klubu: „${s.celDlugo?.opis}” (szczebel ${k.poziom})`);
        const w = s.wiadomosci.slice(0, 15).map((x) => x.tekst).join("\n");
        ok(w.includes(k.nazwa) && !w.includes(`Witaj w klubie ${s.kluby[stary].nazwa}`), "wiadomości powitalne dotyczą nowego klubu");
        const b2 = new Bot(8); dni = 0;
        while (!s.koniecSezonu && dni < 400) { b2.dzien(s); if (s.zwolniony) break; cicho(() => dalejDzien(s)); dni++; }
        ok(s.koniecSezonu || !!s.zwolniony, `sezon w nowym klubie dograny (${dni} dni)`);
        const sp = sprzecznoscCelu(teksty(s, s.sezon)); ok(!sp, `raport sezonu zgodny z rozliczeniem${sp ? `: ${sp}` : ""}`);
      }
    }
    // równowaga szczebli — wolni zawodnicy podpisani przez kluby AI w tym sezonie: na miarę ligi?
    const wolni = wpisyTransferow(s).filter((x) => x.t === "wolny" && x.do && x.s === s.sezon);
    const zKlubu = (n: string) => Object.values(s.kluby).find((k) => k.nazwa === n);
    let ponad = 0, n = 0;
    for (const x of wolni) { const k = zKlubu(x.do!); if (!k || k.id === s.mojKlub) continue; n++; const [lo, hi] = zakresUmiej(k.poziom); if (x.u > hi + 6 || x.u < lo - 8) ponad++; }
    ok(n === 0 || ponad / n < 0.1, `wolni podpisani przez AI w sezonie: ${n}, poza zakresem ligi (hi+6 / lo−8): ${ponad}`);
  }
  koniec();
}
function koniec() {
  console.log(bledy.length ? `\n✗ BŁĘDY: ${bledy.length}` : "\nOK — wszystkie testy rundy 8");
  process.exit(bledy.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
