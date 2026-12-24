// Sesja 7 (2.1.24): jedna osoba = jeden własny głos (rozsuwanie po DNA, 415afe6fe) — także nowe rodzaje osób, których audyt
// 10 sezonów (unikalnosc10.ts) nie widzi w indeksie osób z DNA albo które w krótkiej symulacji się nie rodzą:
//  — spikerzy hali i plaży (engine/spiker/osoba: zarejestrujSpikeraFP, spikerObiektuFP) — głos jak w grze: kto/dna/płeć/wiek osoby spikera,
//  — trenerzy tymczasowi (karuzelaTrenerska/tymczasowi: przydzielTymczasowego) — DNA jak w scenach: generatorAkcji/trenerAI.dnaTreneraKlubu,
//  — prezesi klubów, także prawdziwi (generatorRozmow/osobowosc: prezesRealny / prezesZKlucza) — ta sama osoba w rozmowach,
//    rejestrze ludzi świata i życiu klubu = to samo DNA (jeden głos),
//  — goście życia klubu (generatorZyciaKlubu/zdarzenia/pomoc: gosc — sołtys, radny, legenda, muralista…).
// Warunki: każda osoba ma DNA; żadne DNA nie należy do dwóch różnych osób (także względem wszystkich osób świata z indeksu);
// 0 identycznych wektorów głosu; po rozsunGlos (rejestr sesji, jak w grze) żadna nowa osoba bliżej niż 1 JND od innej osoby;
// DNA trenera tymczasowego to samo w dniu nadania i po strażniku DNA (zapewnijDna) — głos nie zmienia się z dnia na dzień.
// Bez nowych modeli: 3 głosy Piper (darkman, gosia, mc) — profil wybiera model, reszta to parametry osoby.
//   npx tsx scripts/glosy/unikalnosc_nowe_osoby.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { zapewnijDna } from "../../src/engine/dna";
import { zapewnijLudziSwiata } from "../../src/engine/ludzieSwiata";
import { osobaSwiata } from "../../src/engine/ludzieSwiata/odczyt";
import { zbierz } from "../../src/engine/osobyGenerowane/indeks";
import { ligaFP } from "../../src/engine/futsalPlaza/liga";
import { spikerMeczuFP, zarejestrujSpikeraFP } from "../../src/engine/spiker";
import { przydzielTymczasowego } from "../../src/engine/karuzelaTrenerska/tymczasowi";
import { dnaTreneraKlubu } from "../../src/engine/generatorAkcji/trenerAI";
import { prezesZKlucza, prezesRealny } from "../../src/engine/generatorRozmow/osobowosc";
import { osobyKlubu } from "../../src/engine/generatorZyciaKlubu/ludzie";
import { gosc } from "../../src/engine/generatorZyciaKlubu/zdarzenia/pomoc";
import { profilGlosu, rozsunGlos, odlegloscGlosow, type ProfilGlosu, type RolaGlosu } from "../../src/ui/glosy/generator";
import type { StanGry } from "../../src/engine/types";

const bledy: string[] = []; const sprawdz = (w: boolean, o: string) => { if (!w) bledy.push(o); console.log(`${w ? "✔" : "✘"} ${o}`); };
const wektor = (p: ProfilGlosu) => [p.model, p.f0, p.formant, p.tempo, p.intonacja, p.chrypka, p.oddech, p.nosowosc, p.cialo, p.jasnosc, p.obecnosc, p.rytm, p.ekspresja, p.drzenie, p.akcent].map((x) => typeof x === "number" ? x.toFixed(6) : String(x)).join("|");
const rolaZ = (g: string): RolaGlosu => /sedzi/i.test(g) ? "sedzia" : /koment/i.test(g) ? "komentator" : /spiker/i.test(g) ? "spiker" : /dzienn|media/i.test(g) ? "dziennikarz"
  : /prezes|zarzad|dzialacz/i.test(g) ? "prezes" : /trener/i.test(g) ? "trener" : /sztab|personel|lekarz|fizjo/i.test(g) ? "sztab" : /kibic/i.test(g) ? "kibic" : "zawodnik";
interface Osoba { grupa: string; kto: string; dna: number; rola: RolaGlosu; plec?: "M" | "K"; wiek?: number }

ustawZiarno(2124);
const s = nowaGra("Trener Testowy", SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0]) as StanGry;
rozpocznijKariere(s, s.ligi[s.ligi.length - 1].kluby[0]);
zapewnijLudziSwiata(s);
const nowe: Osoba[] = [];

// 1) spikerzy hali i plaży — wszystkie drużyny lig hali i plaży, po rejestracji (jak pierwszy mecz u siebie w silniku hali)
for (const kod of ["fEkstra", "fI", "fII", "fZPN", "pEkstra", "pI"]) {
  const L = ligaFP(s, kod, s.sezon, "małopolskie");
  L.druzyny.forEach((d, a) => {
    zarejestrujSpikeraFP(s, `${L.dysc}|${d.nazwa}`);
    const sp = spikerMeczuFP(s, { L, kol: 0, m: { a, b: a } as never, nazwy: [d.nazwa, ""] });
    nowe.push({ grupa: "spiker FP", kto: sp.kto, dna: sp.dna, rola: "spiker", plec: sp.plec, wiek: sp.wiek });
  });
}
// 2) trenerzy tymczasowi — po jednym w klubach AI czterech najwyższych lig (DNA jak w scenach: dnaTreneraKlubu)
const kluby = s.ligi.slice(0, 4).flatMap((l) => l.kluby).filter((id) => id !== s.mojKlub).slice(0, 48);
const dnaTymcz = new Map<string, number>();
for (const id of kluby) { const k = s.kluby[id]; przydzielTymczasowego(s, k, `${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}`.trim()); dnaTymcz.set(id, dnaTreneraKlubu(s, id)); }
zapewnijDna(s as never);
let zmiana = 0;
for (const id of kluby) { const k = s.kluby[id], d = dnaTreneraKlubu(s, id); if (d !== dnaTymcz.get(id) || (k.trenerDna ?? -1) >>> 0 !== d) zmiana++;
  nowe.push({ grupa: "trener tymczasowy", kto: `${k.trenerImie} ${k.trenerNazwisko}`, dna: d, rola: "trener", wiek: k.trenerWiek }); }
sprawdz(zmiana === 0, `trenerzy tymczasowi (${kluby.length}): DNA głosu w dniu nadania = po strażniku DNA (klub.trenerDna) — głos nie zmienia się z dnia na dzień${zmiana ? ` (zmiana: ${zmiana})` : ""}`);
// 3) prezesi klubów (prawdziwi w nowych grach: s.prezesiRealni) — jedna osoba w rozmowach, ludziach świata i życiu klubu
let realni = 0, rozne = 0;
for (const id of Object.keys(s.kluby)) {
  const p = prezesZKlucza(s, id); if (prezesRealny(s, id)) realni++;
  nowe.push({ grupa: p.realny ? "prezes prawdziwy" : "prezes", kto: `${p.imie} ${p.nazwisko}`, dna: p.dna >>> 0, rola: "prezes", plec: p.plec, wiek: Math.max(p.wiek, 42) });
}
for (const id of [s.mojKlub, ...kluby.slice(0, 6)]) {
  const p = prezesZKlucza(s, id), ls = osobaSwiata(s, id, "prezes"), zy = osobyKlubu(s, id).find((o) => o.rola === "prezes");
  if ((ls && ((ls.dna >>> 0) !== (p.dna >>> 0) || `${ls.imie} ${ls.nazwisko}` !== `${p.imie} ${p.nazwisko}`)) || (zy && (zy.dna >>> 0) !== (p.dna >>> 0))) rozne++;
}
sprawdz(realni > 0 && rozne === 0, `prezesi: ${Object.keys(s.kluby).length} klubów, w tym ${realni} prawdziwych — ta sama osoba (imię, DNA = głos) w rozmowach, ludziach świata i życiu klubu`);
// 4) goście życia klubu — role ze zdarzeń (sołtys, radny, legenda, muralista, dziennikarz…), kilka klubów
const ROLE_G = ["soltys", "radny", "legenda", "muralista", "dziennikarz", "fotograf", "muzyk", "wlodarz", "honorowy", "najstarszyKibic", "kierowcaBusa", "dyrektorSzkoly", "kibicZagr", "przewodniczacyRN"];
const st = ((s as unknown as { zycieKlubu?: object }).zycieKlubu ??= {}) as never;
for (const id of [s.mojKlub, ...kluby.slice(0, 7)]) {
  const k = s.kluby[id]; const x = { s, k, c: { woj: "małopolskie", miasto: k.miasto ?? "Kraków", gmina: "Gmina Testowa" }, st } as never;
  for (const r of ROLE_G) { const g = gosc(x, r, 0); nowe.push({ grupa: "gość życia klubu", kto: g.id, dna: g.dna >>> 0, rola: /dzienn/.test(r) ? "dziennikarz" : /kibic/i.test(r) ? "kibic" : "prezes", plec: g.plec }); }
}

// osoby świata z indeksu (z DNA) — tło dla kolizji DNA i głosu
const swiat: Osoba[] = []; const tozDna = new Map<number, string>();
for (const w of zbierz(s as unknown as Record<string, unknown>, null)) {
  const o = w.o as { imie: string; nazwisko: string; dna?: number; plec?: "M" | "K"; wiek?: number };
  if (typeof o.dna !== "number") continue; const d = o.dna >>> 0, kto = `${o.imie} ${o.nazwisko}`;
  if (!tozDna.has(d)) { tozDna.set(d, kto); swiat.push({ grupa: "świat", kto, dna: d, rola: rolaZ(w.gdzie), plec: o.plec ?? w.plec, wiek: o.wiek }); }
}
const grupy = [...new Set(nowe.map((o) => o.grupa))];
sprawdz(nowe.every((o) => Number.isInteger(o.dna)), `każda nowa osoba ma DNA (${grupy.map((g) => `${g} ${nowe.filter((o) => o.grupa === g).length}`).join(", ")})`);
// DNA: jedna osoba — jedno DNA; to samo DNA u dwóch różnych osób = ten sam głos (rozsunGlos traktuje je jako jedną osobę)
const wlasc = new Map<number, string>(); let wspolne = 0; const przyklady: string[] = [];
for (const o of nowe) { const t = `${o.grupa}|${o.kto}`, b = wlasc.get(o.dna); if (b && b !== t) { wspolne++; if (przyklady.length < 4) przyklady.push(`${b} ↔ ${t}`); } else wlasc.set(o.dna, t); }
// ta sama osoba w innej strukturze (prezes w ludziach świata / życiu klubu, trener tymczasowy w trenerach klubów) — to samo DNA i to samo imię
for (const o of nowe) { const b = tozDna.get(o.dna); if (!b || b === o.kto) continue; wspolne++; if (przyklady.length < 4) przyklady.push(`świat: ${b} ↔ ${o.grupa}: ${o.kto}`); }
sprawdz(wspolne === 0, `DNA unikalne: żadne DNA nie należy do dwóch różnych osób (nowe ${nowe.length} + świat ${swiat.length})${przyklady.length ? ` — ${przyklady.join("; ")}` : ""}`);
// głos jak w grze (mow → profilGlosu z kto/dna/płcią/wiekiem → rozsunGlos)
const prof = (o: Osoba) => profilGlosu(o.rola, { kto: o.kto, dna: o.dna, plec: o.plec, wiek: o.wiek });
const wek = new Map<string, number>(); let ident = 0;
for (const o of [...swiat, ...nowe]) { const k = wektor(prof(o)); const b = wek.get(k); if (b !== undefined && b !== o.dna) ident++; else wek.set(k, o.dna); }
sprawdz(ident === 0, `0 identycznych wektorów głosu (${swiat.length + nowe.length} osób)${ident ? ` — ${ident}` : ""}`);
// rejestr sesji (jak w grze, do 4000 głosów): najpierw tło świata, potem nowe osoby — każda nowa ≥ 1 JND od wszystkich
const tlo = swiat.slice(0, 4000 - nowe.length - 50).map((o) => rozsunGlos(prof(o)));
const rz = nowe.map((o) => ({ o, g: rozsunGlos(prof(o)) })); let blisko = 0, minD = Infinity; const bl: string[] = [];
for (let i = 0; i < rz.length; i++) {
  for (const t of tlo) if (t.dna !== rz[i].g.dna) { const d = odlegloscGlosow(t, rz[i].g); minD = Math.min(minD, d); if (d < 1) { blisko++; if (bl.length < 3) bl.push(`${rz[i].o.grupa} ${rz[i].o.kto} ~ ${t.klucz}`); } }
  for (let j = i + 1; j < rz.length; j++) if (rz[j].g.dna !== rz[i].g.dna) { const d = odlegloscGlosow(rz[i].g, rz[j].g); minD = Math.min(minD, d); if (d < 1) { blisko++; if (bl.length < 3) bl.push(`${rz[i].o.kto} ~ ${rz[j].o.kto}`); } }
}
sprawdz(blisko === 0, `po rozsunGlos: nowe osoby ≥ 1 JND od siebie i od ${tlo.length} osób świata (min ${minD.toFixed(2)} JND)${bl.length ? ` — ${bl.join("; ")}` : ""}`);
// ta sama osoba wołana różnymi kluczami (scena / napisy) — jeden głos
let rozjazd = 0; for (const o of nowe) { const a = rozsunGlos(profilGlosu(o.rola, { kto: "inny-klucz:" + o.dna, dna: o.dna, plec: o.plec, wiek: o.wiek })), b = rozsunGlos(prof(o)); if (wektor(a) !== wektor(b)) rozjazd++; }
sprawdz(rozjazd === 0, `ta sama nowa osoba pod dwoma kluczami → ten sam głos (${nowe.length})`);
console.log(bledy.length ? `BŁĘDY: ${bledy.length}` : "OK — każda nowa osoba ma własny głos"); if (bledy.length) process.exitCode = 1;
