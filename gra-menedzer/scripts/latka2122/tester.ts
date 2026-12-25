// Łatka 21.22: dwa błędy z raportu łowcy błędów.
//  B1 — odejście decyzją Izby PZPN / amatora z powodu zaległości (wydzialGier.ts, odejdz): zawodnik nie może „zniknąć”
//       (klubId=null poza kadrą i poza wolnymi); wypożyczony wraca do klubu macierzystego, reszta to rozwiązanie umowy.
//  B6 — przebudowa kadr AI w nowySezon (sezon.ts, odswiezAI): klub AI nie zwalnia/usuwa wypożyczonych (nie jest właścicielem).
//  B3 — co najmniej 8 Polaków w zespole (uchwała PZPN VIII/124 § 35 ust. 8, mecz.ts MIN_POLAKOW / brakPolakow): odejście Polaka
//       (sprzedaż, wypożyczenie od klubu, rozwiązanie umowy) zablokowane przy 8, przechodzi przy 9; AI przy 7 woli Polaka.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import type { StanGry, Zawodnik } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { tydzienWydzialu, wydzial } from "../../src/engine/wydzialGier";
import { wpisyTransferow } from "../../src/engine/rejestrTransferow";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozwinAtrybuty } from "../../src/engine/atrybuty";
import { blokadaOdejsciaPolaka, ilePolakow, MIN_POLAKOW, premiaPolakaAI } from "../../src/engine/mecz";
import { maObywatelstwoPolskie } from "../../src/engine/lista2Reszta/obywatelstwo";
import { porzadkujKadreAI } from "../../src/engine/kadryLimity";
import { przepisyKadry } from "../../src/engine/kadryLimity/przepisy";
import { indeksWolnegoAI } from "../../src/engine/rownowaga/szczeble";
import { kandydaciWyjazdu } from "../../src/engine/generatorRynku/zagranica";
import { oknoOtwarte, przyjmijOferte, wypozyczDoKlubu, wypozyczDoSiebie, zwolnijZawodnika } from "../../src/engine/sezon";

const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };

function gra(): StanGry {
  ustawZiarno(2122);
  const s = nowaGra("Trener Testowy", SCIEZKI.find((x) => x.id === "tarnow-i")!);
  rozpocznijKariere(s, s.ligi[0].kluby[0]);
  return s;
}
/** Wypożycza zawodnika z klubu `zKlubu` do `doKlubu` (stan jak po wypozyczDoKlubu/wypozycz AI: macierzysty, termin, pensja). */
function wypozycz(s: StanGry, z: Zawodnik, doKlubu: string) {
  const m = s.kluby[z.klubId!];
  m.zawodnicy = m.zawodnicy.filter((x) => x !== z.id);
  z.macierzysty = m.id; z.wypozyczenieDo = s.sezon; z.klubId = doKlubu;
  s.kluby[doKlubu].zawodnicy.push(z.id);
}
const imieN = (z: Zawodnik) => [z.imie, z.nazwisko].filter(Boolean).join(" ");
const wKadrze = (s: StanGry, id: string) => Object.values(s.kluby).filter((k) => k.zawodnicy.includes(id)).map((k) => k.id);
/** Wywołanie z wymuszonym losowaniem (Math.random → stała): ścieżka Izby/amatora zachodzi deterministycznie. */
function zLosem<T>(v: number, f: () => T): T { const r = Math.random; Math.random = () => v; try { return f(); } finally { Math.random = r; } }

// ——— B1: decyzja Izby (spór przegrany przez klub) ———
console.log("B1. Wydział Gier — odejście decyzją Izby i amatora (zaległości)");
{
  const s = gra(); const mk = s.kluby[s.mojKlub];
  const lech = s.kluby[s.ligi[0].kluby.find((id) => id !== s.mojKlub)!];
  const wyp = s.zawodnicy[lech.zawodnicy[0]]; wypozycz(s, wyp, mk.id); // np. Kozubal wypożyczony z Lecha
  const zw = s.zawodnicy[mk.zawodnicy.find((id) => id !== wyp.id && !s.zawodnicy[id].macierzysty)!];
  const W = wydzial(s); W.zaleglosci = 1; mk.kasa = -50_000_000; // zaległości trwają (brak spłaty)
  s.kontrakty ??= {} as NonNullable<StanGry["kontrakty"]>; (s.kontrakty as { spory?: unknown[] }).spory ??= [];
  for (const z of [wyp, zw]) s.kontrakty!.spory!.push({ id: `sp-${z.id}`, zid: z.id, klubId: mk.id, powod: "zaleglosci", kwota: 1000, zasadny: true, oplata: 0, zlozony: 0, decyzja: 0, st: "uwzgledniony" });
  const przed = wpisyTransferow(s).length;
  zLosem(0.1, () => tydzienWydzialu(s));
  ok(!mk.zawodnicy.includes(wyp.id) && !mk.zawodnicy.includes(zw.id), "obaj zawodnicy opuścili kadrę klubu gracza");
  ok(wyp.klubId === lech.id && lech.zawodnicy.includes(wyp.id) && wKadrze(s, wyp.id).length === 1, `wypożyczony wraca do klubu macierzystego (${lech.nazwa}) — w jednej kadrze`);
  ok(wyp.macierzysty == null && wyp.wypozyczenieDo == null && !s.wolni.includes(wyp.id), "wypożyczenie zamknięte (bez klubu macierzystego), nie trafia do wolnych");
  ok(zw.klubId == null && s.wolni.includes(zw.id) && zw.kontraktDo === s.sezon && wKadrze(s, zw.id).length === 0, "zwykły zawodnik: rozwiązanie umowy — wolny zawodnik, kontrakt do bieżącego sezonu");
  const nowe = wpisyTransferow(s).slice(przed);
  ok(nowe.some((w) => w.z === wyp.id && w.t === "powrot" && w.do === lech.nazwa), "rejestr transferów: powrót wypożyczonego");
  ok(nowe.some((w) => w.z === zw.id && w.t === "rozwiazanie" && w.od === mk.nazwa), "rejestr transferów: rozwiązanie umowy");
  ok(!s.taktyka.sklad.includes(wyp.id) && !s.taktyka.sklad.includes(zw.id), "żaden z nich nie zostaje w składzie");
}
// ——— B1: amator odchodzi po > 2 miesiącach zaległości ———
{
  const s = gra(); const mk = s.kluby[s.mojKlub];
  for (const id of mk.zawodnicy) s.zawodnicy[id].kontraktTyp = "zawodowy" as Zawodnik["kontraktTyp"];
  const am = s.zawodnicy[mk.zawodnicy[mk.zawodnicy.length - 1]]; am.kontraktTyp = "amator" as Zawodnik["kontraktTyp"];
  const W = wydzial(s); W.zaleglosci = 8; mk.kasa = -50_000_000;
  zLosem(0.1, () => tydzienWydzialu(s));
  ok(!mk.zawodnicy.includes(am.id) && am.klubId == null && s.wolni.includes(am.id) && wKadrze(s, am.id).length === 0, "amator odchodzi z klubu jako wolny zawodnik (nie znika ze świata)");
  ok(wpisyTransferow(s).some((w) => w.z === am.id && w.t === "rozwiazanie"), "rejestr transferów: odejście amatora");
}

// ——— B6: przebudowa kadr AI w nowySezon nie zwalnia wypożyczonych ———
console.log("\nB6. nowySezon — klub AI nie zwalnia ani nie usuwa wypożyczonych");
{
  const s = gra(); const mk = s.kluby[s.mojKlub];
  // klub AI z najniższej ligi (porzucanie przez amatorów) i drugi, do którego wypożyczamy zawodnika innego klubu AI
  const aiDol = s.kluby[s.ligi[s.ligi.length - 1].kluby.find((id) => id !== s.mojKlub)!];
  const aiGora = s.kluby[s.ligi[0].kluby.find((id) => id !== s.mojKlub)!];
  const oslab = (z: Zawodnik) => { rozwinAtrybuty(z, -(z.umiej + 10)); z.potencjal = z.umiej; z.wiek = 35; }; // najsłabszy (OVR liczony z atrybutów) i ≥ 33 l. — przed łatką: usunięcie ze świata
  const slaby = (k: typeof mk) => { const z = s.zawodnicy[k.zawodnicy[0]]; oslab(z); return z; };
  // 1) zawodnik klubu gracza wypożyczony do AI, wypożyczenie trwa dłużej (nie kończy się po tym sezonie)
  const mojDlugi = slaby(mk); wypozycz(s, mojDlugi, aiDol.id); mojDlugi.wypozyczenieDo = s.sezon + 1;
  // 2) zawodnik klubu gracza wypożyczony do AI do końca sezonu — po nowySezon wraca do nas
  const mojKoniec = s.zawodnicy[mk.zawodnicy[0]]; oslab(mojKoniec); wypozycz(s, mojKoniec, aiDol.id);
  // 3) zawodnik innego klubu AI wypożyczony do AI do końca sezonu — wraca do macierzystego
  const aiWyp = slaby(aiGora); wypozycz(s, aiWyp, aiDol.id);
  const umiejPrzed = [mojDlugi, mojKoniec, aiWyp].map((z) => Math.round(z.umiej));
  ok(umiejPrzed.every((u) => u <= 5) && [mojDlugi, mojKoniec, aiWyp].every((z) => aiDol.zawodnicy.map((id) => s.zawodnicy[id].umiej).filter((u) => u < z.umiej).length < 3), `wypożyczeni są wśród 3 najsłabszych w kadrze ${aiDol.nazwa} (OVR ${umiejPrzed.join("/")}) — dotąd cel zwolnienia`);
  s.koniecSezonu = true;
  nowySezon(s);
  const istnieje = (z: Zawodnik) => !!s.zawodnicy[z.id];
  ok(istnieje(mojDlugi) && istnieje(mojKoniec) && istnieje(aiWyp), "żaden wypożyczony nie został usunięty ze świata (wiek ≥ 33, najsłabszy w kadrze)");
  ok(istnieje(mojDlugi) && mojDlugi.klubId === aiDol.id && aiDol.zawodnicy.includes(mojDlugi.id) && mojDlugi.macierzysty === mk.id && !s.wolni.includes(mojDlugi.id), "trwające wypożyczenie: zostaje w klubie AI, macierzysty = klub gracza");
  ok(istnieje(mojKoniec) && mojKoniec.klubId === mk.id && mk.zawodnicy.includes(mojKoniec.id) && wKadrze(s, mojKoniec.id).length === 1, "zakończone wypożyczenie zawodnika gracza: wraca do klubu gracza");
  ok(istnieje(aiWyp) && aiWyp.klubId === aiGora.id && aiGora.zawodnicy.includes(aiWyp.id) && wKadrze(s, aiWyp.id).length === 1, `zakończone wypożyczenie AI→AI: wraca do ${aiGora.nazwa}`);
}

// ——— B3: co najmniej 8 Polaków w zespole przy każdym odejściu ———
console.log("\nB3. Odejście Polaka — w zespole zostaje co najmniej 8 Polaków (VIII/124 § 35 ust. 8)");
/** Ustawia w kadrze klubu dokładnie `n` zawodników z polskim obywatelstwem (`polacy` najpierw), resztę — Czesi. */
function ustawPolakow(s: StanGry, kid: string, n: number, polacy: string[] = []) {
  const k = s.kluby[kid]; const ids = [...polacy, ...k.zawodnicy.filter((id) => !polacy.includes(id))];
  ids.forEach((id, i) => { const z = s.zawodnicy[id] as Zawodnik & { obywatelstwo2?: string }; delete z.obywatelstwo2; if (i < n) delete z.kraj; else z.kraj = "Czechy"; });
  return ilePolakow(s, kid);
}
{
  const s = gra(); const mk = s.kluby[s.mojKlub];
  // klub AI z najniższej ligi, bez drugiego zespołu: porządki kadrowe poza oknem = rozwiązanie umowy najmniej przydatnego
  const ai = Object.values(s.kluby).find((k) => k.poziom === s.ligi[s.ligi.length - 1].poziom && k.id !== s.mojKlub && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !Object.values(s.kluby).some((x) => x.rezerwaDla === k.id) && k.zawodnicy.length - 1 >= przepisyKadry(s, k.poziom).minimum && k.zawodnicy.filter((id) => s.zawodnicy[id].poz === "POM").length > 5)!;
  const proba = (polakow: number) => {
    const s2 = structuredClone(s) as StanGry; const k = s2.kluby[ai.id];
    const pol = s2.zawodnicy[k.zawodnicy.find((id) => s2.zawodnicy[id].poz === "POM" && !s2.zawodnicy[id].macierzysty)!];
    rozwinAtrybuty(pol, -(pol.umiej + 10)); pol.potencjal = pol.umiej; pol.wiek = 26; // najmniej przydatny — pierwszy do odejścia
    const n = ustawPolakow(s2, k.id, polakow, [pol.id]);
    const drogi = porzadkujKadreAI(s2, k, k.zawodnicy.length - 1, false);
    return { n, drogi, odszedl: !k.zawodnicy.includes(pol.id), po: ilePolakow(s2, k.id), bl: blokadaOdejsciaPolaka(s2, k.id, pol) };
  };
  const p8 = proba(MIN_POLAKOW), p9 = proba(MIN_POLAKOW + 1);
  ok(p8.n === 8 && !p8.odszedl && p8.po === 8 && p8.drogi.length === 1, `klub AI ${ai.nazwa} z 8 Polakami: najmniej przydatny Polak zostaje, odchodzi kto inny (${p8.drogi.join(", ")}), Polaków ${p8.po}`);
  ok(p9.n === 9 && p9.odszedl && p9.po === 8 && p9.drogi[0] === "rozwiazanie", `ten sam klub z 9 Polakami: Polakowi rozwiązano umowę (${p9.drogi.join(", ")}), zostaje 8`);
  // wyjazd za granicę: kandydaci klubów AI szczebla centralnego bez Polaka, który zszedłby poniżej 8
  {
    const s2 = structuredClone(s) as StanGry; const before = kandydaciWyjazdu(s2).filter((z) => z.klubId !== s2.mojKlub && maObywatelstwoPolskie(z));
    const z = before[0]; const k = z ? s2.kluby[z.klubId!] : undefined;
    if (z && k) { ustawPolakow(s2, k.id, MIN_POLAKOW, [z.id]); const po8 = kandydaciWyjazdu(s2).some((x) => x.id === z.id); ustawPolakow(s2, k.id, MIN_POLAKOW + 1, [z.id]); const po9 = kandydaciWyjazdu(s2).some((x) => x.id === z.id);
      ok(!po8 && po9, `wyjazd za granicę: ${imieN(z)} (${k.nazwa}) nie jest kandydatem przy 8 Polakach, jest przy 9`); }
    else ok(false, "wyjazd za granicę: brak polskiego kandydata w klubach AI");
  }
  // gracz (kariera menedżera): sprzedaż, wypożyczenie i rozwiązanie umowy Polaka — ta sama blokada
  ok(oknoOtwarte(s), "okno transferowe otwarte na starcie (warunek prób gracza)");
  const zGr = () => mk.zawodnicy.find((id) => !s.zawodnicy[id].macierzysty && s.zawodnicy[id].poz !== "BR")!;
  for (const [opis, f] of [
    ["sprzedaż (przyjęcie oferty)", (s2: StanGry, id: string) => { const kup = s2.ligi[1].kluby[0]; s2.oferty.push({ zawodnikId: id, klubId: kup, kwota: 1000, waznaDo: s2.kolejka + 2, odDnia: s2.licznikDni }); return przyjmijOferte(s2, s2.oferty.length - 1); }],
    ["wypożyczenie do innego klubu", (s2: StanGry, id: string) => wypozyczDoKlubu(s2, id, s2.ligi[1].kluby[0])],
    ["rozwiązanie umowy", (s2: StanGry, id: string) => { s2.kluby[s2.mojKlub].kasa = 1e9; return zwolnijZawodnika(s2, id); }],
  ] as [string, (s2: StanGry, id: string) => string | null][]) {
    const wyn = (n: number) => { const s2 = structuredClone(s) as StanGry; const id = zGr(); ustawPolakow(s2, s2.mojKlub, n, [id]); const b = f(s2, id); return { b, odszedl: !s2.kluby[s2.mojKlub].zawodnicy.includes(id) }; };
    const a = wyn(MIN_POLAKOW), b = wyn(MIN_POLAKOW + 1);
    ok(!!a.b && /co najmniej 8/.test(a.b) && !a.odszedl, `gracz, ${opis}: przy 8 Polakach zablokowane — „${a.b?.slice(0, 90)}…”`);
    ok(!b.b && b.odszedl, `gracz, ${opis}: przy 9 Polakach przechodzi${b.b ? ` (powód: ${b.b})` : ""}`);
  }
  // gracz wypożycza Polaka OD klubu AI: klub AI z 8 Polakami odmawia, z 9 — zgadza się
  {
    const par = s.kluby[s.ligi[0].kluby.find((id) => id !== s.mojKlub && s.kluby[id].zawodnicy.length > 18)!];
    const wyn = (n: number) => { const s2 = structuredClone(s) as StanGry; const id = s2.kluby[par.id].zawodnicy.find((x) => !s2.zawodnicy[x].macierzysty && s2.zawodnicy[x].wiek <= 21 && s2.zawodnicy[x].poz !== "BR") ?? s2.kluby[par.id].zawodnicy.find((x) => !s2.zawodnicy[x].macierzysty && s2.zawodnicy[x].poz !== "BR")!; ustawPolakow(s2, par.id, n, [id]); ustawPolakow(s2, s2.mojKlub, 20); s2.kluby[s2.mojKlub].kasa = 1e9; return { b: wypozyczDoSiebie(s2, id), u: s2.zawodnicy[id].klubId === s2.mojKlub }; };
    const a = wyn(MIN_POLAKOW), b = wyn(MIN_POLAKOW + 1);
    ok(!!a.b && /nie puści/.test(a.b) && !a.u, `wypożyczenie od klubu AI (${par.nazwa}) przy 8 Polakach zablokowane — „${a.b?.slice(0, 90)}…”`);
    ok(!b.b && b.u, `wypożyczenie od klubu AI przy 9 Polakach przechodzi${b.b ? ` (powód: ${b.b})` : ""}`);
  }
  // AI przy 7 Polakach woli wolnego Polaka (rownowaga/szczeble indeksWolnegoAI: rynek AI, uzupełnianie kadry)
  {
    const s2 = structuredClone(s) as StanGry; const k = s2.kluby[ai.id];
    const wolni = s2.wolni.map((id) => s2.zawodnicy[id]).filter((z) => z && !z.klubId && !z.realny).slice(0, 2);
    const [obcy, polak] = wolni; obcy.kraj = "Czechy"; delete (obcy as { obywatelstwo2?: string }).obywatelstwo2;
    const pasuje = (z: Zawodnik) => z.id === obcy.id || z.id === polak.id;
    const wybor = (polakow: number) => { ustawPolakow(s2, k.id, polakow); return s2.zawodnicy[s2.wolni[indeksWolnegoAI(s2, k, pasuje, () => 0)]]?.id; };
    // drugi kandydat o ~5 OVR dalej od celu szczebla niż cudzoziemiec: bez premii (obaj cudzoziemcy) klub wybiera cudzoziemca
    polak.kraj = "Czechy";
    for (const d of [-5, 5]) { rozwinAtrybuty(polak, obcy.umiej + d - polak.umiej); if (wybor(7) === obcy.id) break; }
    const bazowy = wybor(7); delete polak.kraj; delete (polak as { obywatelstwo2?: string }).obywatelstwo2;
    const przy7 = wybor(7), pr7 = premiaPolakaAI(s2, k.id)(polak), przy14 = wybor(14), pr14 = premiaPolakaAI(s2, k.id)(polak);
    ok(bazowy === obcy.id && przy7 === polak.id, `klub AI z 7 Polakami wybiera wolnego Polaka (OVR ${Math.round(polak.umiej)}) zamiast lepiej dopasowanego cudzoziemca (OVR ${Math.round(obcy.umiej)}); premia ${pr7}`);
    ok(przy14 === obcy.id && pr14 === 0, `przy 14 Polakach bez premii za obywatelstwo — wybór jak bez Polaka (cudzoziemiec)`);
  }
}

if (bledy.length) { console.log(`\n✗ ${bledy.length} błędów`); process.exit(1); }
console.log("\nOK — łatka 21.22: odejście decyzją Izby i przebudowa kadr AI nie gubią zawodników; w zespole zostaje 8 Polaków");
