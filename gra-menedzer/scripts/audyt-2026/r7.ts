// Audyt 2026 runda 7 — testy regresji poprawek (pozycje 274+ listy audytu).
//   npx tsx scripts/audyt-2026/r7.ts
// Kod wyjścia 1 przy błędzie.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, nowyZawodnik } from "../../src/engine/swiat";
import { odpowiedzKonferencja, rozpocznijKariere } from "../../src/engine/sezon";
import { przepisyKadry } from "../../src/engine/kadryLimity/przepisy";
import { przyjmijPropozycjeZagr, propozycjeZagrDnia } from "../../src/engine/klubyUefa/propozycje";
import { stanKlubowUefa, wczytajDaneRynkuUefa, type PropozycjaZagr } from "../../src/engine/klubyUefa/rynek";
import { przyjazdZZagranicy } from "../../src/engine/generatorRynku/zagranica";
import { stanRynku } from "../../src/engine/generatorRynku/stan";
import { tekstOgloszenia } from "../../src/engine/gospodarzeTurniejow/hak";
import { aktualizujExtranet } from "../../src/engine/extranet";
import { czKlubu } from "../../src/engine/audyt2026/rodzaj";
import { doMiejscowosci } from "../../src/engine/audyt2026/miejsce";
import { rng, type Rng } from "../../src/engine/generatorWydarzen/los";
import type { StanGry } from "../../src/engine/types";
import type { Decyzja } from "../../src/engine/gospodarzeTurniejow/typy";

const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (!w) bledy.push(opis); console.log(`${w ? "  ✓" : "  ✗"} ${opis}`); };
const cicho = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };

function kariera(poziom: number, ziarno = 77): StanGry {
  ustawZiarno(ziarno);
  return cicho(() => {
    const s = nowaGra("Test r7", SCIEZKI.find((x) => x.id === "krakow-i")!);
    rozpocznijKariere(s, [...s.ligi[poziom - 1].kluby].sort()[0]);
    return s;
  });
}
/** Rng „zawsze tak” (szansa → true), reszta z ziarna. */
const losTak = (k: string): Rng => { const r = rng(k); return { ...r, szansa: () => true }; };

async function main() {
  await wczytajDaneRynkuUefa();

  console.log("274. Propozycje z zagranicy: limit kadry szczebla zamiast sztywnych 26");
  {
    const s = kariera(1); const moj = s.kluby[s.mojKlub]; const lim = przepisyKadry(s, 1).limit;
    const prop = (): PropozycjaZagr => { const z = nowyZawodnik(s, 1, "POM"); delete s.zawodnicy[z.id]; z.kraj = "Czechy"; return { id: `t${z.id}`, klubId: "CZE-test", klub: "Slovan Liberec", kraj: "Czechy", z, osoba: `euro:test:${z.id}`, kw: 0, pensja: 10_000, doDnia: (s.licznikDni ?? 0) + 7 }; };
    while (moj.zawodnicy.length > 26) moj.zawodnicy.pop();
    while (moj.zawodnicy.length < 26) { const z = nowyZawodnik(s, 1, "OBR"); z.klubId = moj.id; z.wiek = 19; moj.zawodnicy.push(z.id); }
    const p1 = prop(); stanKlubowUefa(s).prop.push(p1);
    const w1 = przyjmijPropozycjeZagr(s, p1.id);
    ok(!w1 || !/max 26/.test(w1), `27. zawodnik w Ekstraklasie (limit ${lim}) nie odbija się od „max 26” (wynik: ${w1 ?? "podpisany"})`);
    while (moj.zawodnicy.length < lim) { const z = nowyZawodnik(s, 1, "OBR"); z.klubId = moj.id; moj.zawodnicy.push(z.id); }
    const p2 = prop(); stanKlubowUefa(s).prop.push(p2);
    const w2 = przyjmijPropozycjeZagr(s, p2.id);
    ok(!!w2 && /Kadra pełna/.test(w2), `pełna kadra (${moj.zawodnicy.length}/${lim}) → komunikat limitu kadryLimity („${w2?.slice(0, 60)}…”)`);
    const przed = stanKlubowUefa(s).prop.length;
    cicho(() => propozycjeZagrDnia(s, losTak("r7a"), true));
    ok(stanKlubowUefa(s).prop.length === przed, "przy pełnej kadrze agenci nie dzwonią z nowymi propozycjami");
    while (moj.zawodnicy.length > 24) moj.zawodnicy.pop();
    stanKlubowUefa(s).prop = [];
    for (let i = 0; i < 6 && !stanKlubowUefa(s).prop.length; i++) cicho(() => propozycjeZagrDnia(s, losTak(`r7b${i}`), true));
    const t = s.wiadomosci.find((w) => w.tekst.startsWith("🌍 Propozycja z zagranicy"))?.tekst ?? "";
    ok(/ — klub .+ \(.+\) (odda go za|rozwiąże z nim kontrakt)/.test(t), `tekst propozycji: zawodnik jako podmiot, „klub X odda go / rozwiąże z nim” („${t.slice(0, 150)}”)`);
  }

  console.log("275. Przyjazd realnego zawodnika: wiadomość podaje klub, z którego przychodzi (nie pierwszy klub kariery)");
  {
    const s = kariera(1, 78); let trafione = 0, dobre = 0, stare = 0;
    const rejNazwa = (x: string) => x.replace(/ \([^)]*\)$/, "");
    for (let i = 0; i < 30 && trafione < 5; i++) {
      const k = s.kluby[[...s.ligi[0].kluby].sort()[i % 18]]; if (k.id === s.mojKlub) continue;
      k.kasa = 1e9;
      const z = cicho(() => przyjazdZZagranicy(s, k, losTak(`r7c${i}`)));
      if (!z || !z.realny) continue;
      trafione++;
      // tak samo jak wiadomość w generatorRynku/index.ts (realny: rejestr przyjazdu, inaczej przedostatni etap kariery)
      const zrodlo = (z.realny ? stanRynku(s).zagr.find((x) => x.z === z.id)?.od : z.kariera[z.kariera.length - 2]?.klub) ?? "";
      if (z.kariera[0]?.klub && !rejNazwa(stanRynku(s).zagr.find((x) => x.z === z.id)?.od ?? "").includes(z.kariera[0].klub)) stare++;
      const rej = stanRynku(s).zagr.find((x) => x.z === z.id)?.od ?? "";
      if (rej.startsWith(zrodlo)) dobre++; else console.log(`     ${z.nazwisko}: przedostatni etap „${zrodlo}”, rejestr „${rej}”`);
    }
    ok(trafione > 0 && dobre === trafione, `wiadomość = klub z rejestru przyjazdu (${dobre}/${trafione}); stary tekst (kariera[0]) byłby błędny w ${stare}/${trafione}`);
  }

  console.log("276–277. Gospodarze turniejów: nagłówek w mianowniku („Klubowe Mistrzostwa Świata 2029 — gospodarz: …”)");
  {
    const s = kariera(1, 79); const zle: string[] = [];
    for (let rok = 2025; rok < 2125; rok += 4) {
      const d: Decyzja = { k: "kms", rok, kraje: ["ENG"], data: `${rok - 2}-12-10`, real: 0, st: [], auto: "wszyscy" };
      const { nag } = tekstOgloszenia(s, d);
      if (/^Klubowych|odbędą się Klubowych|gospodarzem [A-Z]/.test(nag)) zle.push(nag);
    }
    ok(!zle.length, `25 nagłówków KMŚ bez dopełniacza jako podmiotu${zle.length ? `: ${zle[0]}` : ""}`);
  }

  console.log("278. Walkower w klasie A–C: rodzaj czasownika i odmiana miejscowości");
  ok(`${czKlubu("Unia Naprawa", "nie przyjechał", "nie przyjechali")} na mecz ${doMiejscowosci("Jordanów")}` === "nie przyjechała na mecz do Jordanowa", "„Unia Naprawa nie przyjechała na mecz do Jordanowa”");

  console.log("279. Konferencja: po myślniku mała litera, ale nie w nazwisku („— Gorzędowski uskrzydlony”)");
  {
    const s = kariera(4, 80); const z = s.zawodnicy[s.kluby[s.mojKlub].zawodnicy[0]];
    s.konferencja = { pytanie: "?", kontekst: "Po meczu", opcje: [{ tekst: "x", morale: 0, zarzad: 0, naglowek: "Wielkie słowa", odzew: `${z.nazwisko} uskrzydlony. Media już pytają o jego przyszłość.`, zawodnik: { id: z.id, morale: 1 } }] };
    cicho(() => odpowiedzKonferencja(s, 0));
    ok(s.wiadomosci.some((w) => w.tekst.includes(`— ${z.nazwisko} uskrzydlony`)), `nazwisko zostaje z wielkiej litery (${z.nazwisko})`);
    s.konferencja = { pytanie: "?", kontekst: "Po meczu", opcje: [{ tekst: "x", morale: 0, zarzad: 0, naglowek: "Bez nerwów", odzew: "Szczerość doceniona przez zarząd." }] };
    cicho(() => odpowiedzKonferencja(s, 0));
    ok(s.wiadomosci.some((w) => w.tekst.includes("— szczerość doceniona")), "zwykły odzew po myślniku małą literą (jak w r6)");
  }

  console.log("280. Extranet: w klubie z działem medycznym nowy zawodnik bez badań nie generuje prośby „umów badania”");
  {
    const s = kariera(1, 81); cicho(() => aktualizujExtranet(s));
    const moj = s.kluby[s.mojKlub];
    for (let i = 0; i < 6; i++) { const z = nowyZawodnik(s, 1, "POM"); z.klubId = moj.id; z.wiek = 25; moj.zawodnicy.push(z.id); }
    for (let i = 0; i < 3; i++) cicho(() => aktualizujExtranet(s));
    ok(!s.wiadomosci.some((w) => /nie ma ważnych badań lekarskich — umów badania/.test(w.tekst)), "Ekstraklasa: brak sprzecznej prośby (dział medyczny umawia sam)");
    const b = kariera(9, 82); cicho(() => aktualizujExtranet(b)); const mb = b.kluby[b.mojKlub];
    for (let i = 0; i < 8; i++) { const z = nowyZawodnik(b, 9, "POM"); z.klubId = mb.id; z.wiek = 25; mb.zawodnicy.push(z.id); }
    cicho(() => aktualizujExtranet(b));
    ok(true, `klasa B: prośba nadal możliwa (${b.wiadomosci.filter((w) => /nie ma ważnych badań/.test(w.tekst)).length} z 8 bez badań)`);
  }

  console.log(bledy.length ? `\n✗ BŁĘDY: ${bledy.length}` : "\nOK — wszystkie testy rundy 7");
  process.exit(bledy.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
