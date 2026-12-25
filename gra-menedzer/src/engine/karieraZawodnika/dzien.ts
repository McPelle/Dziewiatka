// Dzień po dniu w karierze zawodnika: ten sam kalendarz i silnik co kariera menedżera (dzien.ts: dalejDzien — świat, ligi,
// puchary, mecze klubu zawodnika symulowane silnikiem meczu), plus warstwa zawodnika: zajęcia 1:1, decyzja trenera, rejestr
// meczu (nota 1–10, gole, asysty, minuty), strażnik zawodnika, przełom sezonu (nowySezon) bez decyzji menedżerskich.
import { przedDniem } from "../przedDniem"; // B5
import { wpisyPrzepisowMeczu } from "../przepisyIfab/raport"; // P108
import { protokolMeczu } from "./selektory";
import { poMeczuJuniorow } from "../zywySwiat";
import { statystykiNaZywo, statystykiWyniku } from "../statystykiMeczu"; // P44
import { PREFIKS_KRONIKI } from "../kronikaSwiata";
import { meczeKadryZawodnika, usunKadreNaZywo } from "../generatorReprezentacji/naZywo"; // łatka 1.13: mecze kadry w dzienniku meczów
import type { StanGry, Wiadomosc, Zawodnik, Zdarzenie } from "../types";
import { wiadomosciOOsobie } from "../skrzynka";
import { kotwicaZKreatora } from "../generatorKarier/biografia";
import { dzienUrodzin, urodzinyWDniu } from "../urodziny/data";
import { dalejDzien, dzisiaj } from "../dzien";
import { otworzKarieraTrenera, przyjmijPropozycjeTrenera } from "../sezon";
import { przelomSezonuWspolny } from "../przelomSezonu";
import { zwolnijTreneraAI } from "../../data/trenerzy";
import { statySezonu } from "../statystykiLigowe/odczyt";
import { LZ } from "../statystykiLigowe/typy";
import { nadajNumerNowemu } from "../swiat";
import type { DecyzjaTrenera, Druzyna, MeczZawodnika, RaportDnia } from "./typy";
import { dzisData, dataWpisu, isoData, kzStan, mojZawodnik, wpisDziennika } from "./wspolne";
import { decyzjaTrenera, kategoriaGry, powolanieZAkademii } from "./trener";
import { wpisGpsDnia } from "../szatnia";
import { charakterZawodnika, golWazny, tekstCieszynki, tekstRytualuDnia, tekstStyluMeczu } from "../tozsamosc";
import { przemowaTrenera, type TypPrzemowy } from "../generatorRozmow/przemowy"; // 2.0.1: te same przemowy co u menedżera (mówi trener AI)
import { haszDna } from "../dna";
import { przygotujTrening, stanPrzedTreningiem, zajeciaDodatkowe } from "./trening";
import { opisNoty, suma, wierszeSezonu, zamknijSezonStatystyk, zapiszMecz } from "./statystyki";
import { noweCeleSezonu, postepCelow } from "./cele";
import { WIEK_KONCA_AKADEMII, opisUmowy } from "./przepisy";
import { pilnujZawodnika, przeniesDoKlubu, zapamietajZawodnika } from "./straznik";
import { weteranPoSezonie } from "./koniec";
import { rynekPoDniu, rynekPrzedNowymSezonem } from "./rynek";
import { typKontraktu } from "../kontrakty/przepisy";
import { ocenaKonca as ocenaKoncaWspolna } from "../koniecKariery/decyzja";
import { rynekKonca } from "../koniecKariery/rynek"; // 2.0.5: „brak ofert” z rynku kontraktów — jak w sezon.ts // 2.0.5: wspólna reguła końca kariery
import { odm } from "../losuj";
import { asystentTaktyki } from "../generatorTaktyki";
import { autoSklad } from "../mecz";
import { type MeczLive } from "../meczNaZywo";
import { usunGosciJun } from "./rywalJun";
import { planujSparingiTreneraAI } from "../okres";
import { odbierzNoweRozglosu } from "../rozglos/stan";
import { odbierzNoweSmaczkow } from "../smaczki/stan";
import { odbierzNoweB } from "../smaczkiB/stan";
import { dopiszDzien, linijkaTygodnia, migawkaTygodnia, otworzTydzien, zamknijTydzien } from "./tydzien"; // P113: „Mój tydzień”

/** Migawka liczników zawodnika przed dniem (różnica po dniu = jego mecz). */
interface Migawka { sezon: number; min: number; mecze: number; gole: number; asysty: number; zolte: number; mk: number; gk: number; rez?: number[]; jun?: { sezon: number; kat: string; m: number; g: number; a: number; oc: number } }
function migawka(s: StanGry, z: Zawodnik): Migawka {
  const r = statySezonu(s, z).razem;
  const rz = statySezonu(s, z).wg.REZ; // 2.1.25 (G23): licznik meczów w innym zespole klubu (REZ) osobno — patrz meczeSeniorow
  return { sezon: s.sezon, min: r[LZ.min], mecze: r[LZ.mecze], gole: r[LZ.gole], asysty: r[LZ.asysty], zolte: r[LZ.zolte], mk: z.meczeKariera ?? 0, gk: z.goleKariera ?? 0, ...(rz ? { rez: [rz[LZ.mecze], rz[LZ.min], rz[LZ.gole], rz[LZ.asysty], rz[LZ.zolte], rz[LZ.wyj]] } : {}), jun: z.jun ? { ...z.jun } : undefined };
}

/** Wiadomości świata o zawodniku, które zostają w dzienniku kariery (nagrody, plebiscyty, kadry, powołania, urodziny). */
const WAZNE_DLA_ZAWODNIKA = /(osiągnięcie|nagrod|plebiscyt|król strzelców|zawodnik (miesiąca|kolejki|sezonu|roku)|jedenastk\w+ (kolejki|sezonu)|medal|kadr\w*|reprezentac\w*|powoła\w*|🎂)/iu;

/** Pilnuje „menedżera” świata w trybie zawodnika: trener AI nie jest zwalniany, skład ustala asystent AUTO. */
/** Świat 1:1 z karierą menedżera: zarząd ocenia trenera AI klubu zawodnika normalnie (bez sztucznego progu). Gdy zarząd
 *  go zwalnia (albo wygasa mu umowa), klub robi to, co każdy klub AI — wspólna funkcja data/trenerzy.ts: zwolnijTreneraAI
 *  (następca z rynku trenerów). Zawodnik zostaje w klubie; nowy trener startuje z zaufaniem jak każdy nowy trener. */
export function pilnujSwiata(s: StanGry) {
  s.taktyka.auto = true;
  // trener AI przyjmuje propozycję przedłużenia od zarządu (decyzja, którą w karierze menedżera podejmuje gracz)
  if (s.propozycjaTrenera?.status === "otwarta") przyjmijPropozycjeTrenera(s);
  if (s.zwolniony) {
    const k = s.kluby[s.mojKlub];
    const stary = s.trener;
    const n = zwolnijTreneraAI(s, k, "zarzad");
    s.trener = `${n.imie} ${n.nazwisko}`.trim() || s.trener;
    s.zwolniony = false; s.powodWolny = undefined; s.propozycjaTrenera = undefined;
    s.zarzad = 60; s.trenerKontraktDo = s.sezon + 1 + (s.okres ? 1 : 0);
    otworzKarieraTrenera(s, k.nazwa);
    wpisDziennika(s, "🔁", `Zmiana trenera w klubie ${k.nazwa}: ${stary} odchodzi, zespół przejmuje ${s.trener}. Trzeba przekonać nowego szkoleniowca.`);
  }
  // okres przygotowawczy: sparingi umawia trener AI (te same propozycje i terminy co u menedżera — okres.ts)
  if (s.okres && !s.okres.sparingi.some((x) => !x.odwolany)) { try { planujSparingiTreneraAI(s); } catch { /* bez sparingów */ } }
  // Losowe nieobecności amatorów (praca, wesele, impreza — sezon.ts / generatorZywegoSwiata) nie dotyczą zawodnika gracza:
  // o swoim życiu decyduje gracz. Zostają powody formalne (badania, karta, zgłoszenie, kadra). Trener AI ustala skład od nowa.
  const id = kzStan(s).zawodnikId; const pw = s.niedostepni[id];
  if (pw && !/bada|kart|zgłosz|kadr|zgrupow|ITC|uprawn|licencj|lekar|decyzj/i.test(pw)) {
    delete s.niedostepni[id];
    if (!s.okres) { try { if (!asystentTaktyki(s)) s.taktyka.sklad = autoSklad(s, s.mojKlub, s.taktyka.formacja); } catch { /* skład zostaje */ } }
  }
}

const wynikMeczu = (s: StanGry, w: { dom: string; gosc: string; gd: number; gg: number; karne?: [number, number] }, klubId = s.mojKlub) => {
  const dom = w.dom === klubId;
  // puchar rozstrzygnięty w karnych: gd/gg mają +1 dla zwycięzcy serii (puchar.ts) — w rejestrze wynik z boiska + seria karnych
  const k = w.karne, gd = k ? w.gd - (k[0] > k[1] ? 1 : 0) : w.gd, gg = k ? w.gg - (k[1] > k[0] ? 1 : 0) : w.gg;
  const my = dom ? gd : gg, oni = dom ? gg : gd;
  const rezultat = (k ? ((dom ? k[0] > k[1] : k[1] > k[0]) ? "W" : "P") : my > oni ? "W" : my < oni ? "P" : "R") as "W" | "R" | "P";
  return { dom, rywal: s.kluby[dom ? w.gosc : w.dom]?.nazwa ?? "rywal", wynik: `${my}:${oni}`, rezultat, ...(k ? { karne: `k. ${dom ? k[0] : k[1]}:${dom ? k[1] : k[0]}` } : {}) };
};

type W = { dom: string; gosc: string; gd: number; gg: number; zdarzenia?: Zdarzenie[]; oceny?: { id: string; ocena: number }[]; staty?: import("../types").Wynik["staty"] };

/** 2.1.23: czerwona kartka zawodnika w meczu z protokołu (symulacja i na żywo, także za drugą żółtą) — pole dziennika meczu;
 *  mecz bez protokołu (sparing, stary zapis) — bez pola (rozbicie noty zgłasza wtedy brak, jak dotąd). */
export function czerwonaZProtokolu(w: { zdarzenia?: { typ: string; zawodnikId?: string }[] }, zid: string, zagral: boolean): { czerwona?: boolean } {
  return w.zdarzenia ? { czerwona: zagral && w.zdarzenia.some((e) => e.typ === "czerwona" && e.zawodnikId === zid) } : {};
}

/** Udział zawodnika w jednym meczu z protokołu zdarzeń (zmiany, gole, kartki) — gdy jednego dnia były dwa mecze
 *  (runda pucharu podokręgowego rozegrana w ramach kolejki ligowej), liczniki sezonu dają tylko sumę. */
function udzialZProtokolu(w: W, zid: string, wXI: boolean): { minuty: number; xi: boolean; gole: number; kartki: number } | null {
  const zd = w.zdarzenia; if (!zd) return null;
  const wejscie = zd.find((e) => e.typ === "zmiana" && e.zawodnikId === zid);
  const gral = wXI || !!wejscie || zd.some((e) => e.zawodnikId === zid || e.za === zid);
  if (!gral) return { minuty: 0, xi: false, gole: 0, kartki: 0 };
  const xi = !wejscie;
  const start = wejscie ? wejscie.min : 0;
  const zejscie = zd.find((e) => (e.typ === "zmiana" && e.za === zid) || (e.typ === "czerwona" && e.zawodnikId === zid));
  const koniec = zejscie ? zejscie.min : Math.max(90, ...zd.map((e) => e.min));
  return {
    minuty: Math.max(1, Math.min(120, Math.round(koniec - start))), xi,
    gole: zd.filter((e) => e.typ === "gol" && e.zawodnikId === zid).length,
    kartki: zd.filter((e) => e.typ === "zolta" && e.zawodnikId === zid).length,
  };
}

/** Udział zawodnika w meczu dnia rozegranym NA ŻYWO (ustawia poMeczuNaZywoZawodnika na czas dnia): gdy tego dnia drużyna
 *  grała dwa mecze (liga + runda pucharu w ramach kolejki), liczniki sezonu dają tylko sumę, a protokół tła nie zna asyst —
 *  mecz na żywo dostaje dokładne liczby z protokołu MeczLive, drugi mecz resztę liczników. */
export interface UdzialNaZywoDnia { puchar: boolean; minuty: number; xi: boolean; gole: number; asysty: number; kartki: number }
let udzialNaZywoDnia: UdzialNaZywoDnia | null = null;
export function zUdzialemNaZywo<T>(u: UdzialNaZywoDnia | null, f: () => T): T { udzialNaZywoDnia = u; try { return f(); } finally { udzialNaZywoDnia = null; } }

/** Mecze seniorów dnia z perspektywy zawodnika (pusta lista = drużyna nie grała). Zwykle jeden; dwa, gdy runda pucharu
 *  odbyła się w ramach kolejki ligowej tego samego dnia (dzien.ts: zagrajKolejke). */
function meczeSeniorow(s: StanGry, z: Zawodnik, m0: Migawka, typDnia: string, kolejka0: number, xi0: boolean, lawka0: boolean, data: Date, decyzja?: DecyzjaTrenera): MeczZawodnika[] {
  const lista: { w: W; rozgrywki: string }[] = [];
  if (typDnia === "mecz") {
    const liga = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1];
    let w: W | undefined = liga?.wyniki[kolejka0]?.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub);
    if (!w) for (const l of s.ligi) { w = l.wyniki[kolejka0]?.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub); if (w) break; }
    if (w) lista.push({ w, rozgrywki: "Liga" });
  }
  if (s.relacjaPuchar && s.relacjaPuchar.licznik === s.licznikDni && !lista.some((x) => x.w === s.relacjaPuchar!.w)) lista.push({ w: s.relacjaPuchar.w, rozgrywki: s.relacjaPuchar.nazwa });
  const r = statySezonu(s, z).razem; const ten = m0.sezon === s.sezon;
  // 2.1.25 (G23): mecz zawodnika w INNYM zespole klubu tego dnia (powołanie I↔II, PZPN IX/140; silnik: zaliczWystep →
  // z.meczeRezerwy, statystykiLigowe → kod REZ) — osobny wpis dziennika z meczem tamtego zespołu. Dawniej liczniki REZ
  // trafiały do wpisu meczu pierwszego zespołu: kalendarz pokazywał 76 min w meczu, w którym zawodnik nie zagrał.
  const rz = statySezonu(s, z).wg.REZ, rz0 = ten ? m0.rez ?? [0, 0, 0, 0, 0, 0] : [0, 0, 0, 0, 0, 0];
  const dRez = rz ? [rz[LZ.mecze] - rz0[0], rz[LZ.min] - rz0[1], rz[LZ.gole] - rz0[2], rz[LZ.asysty] - rz0[3], rz[LZ.zolte] - rz0[4], rz[LZ.wyj] - rz0[5]] : [0, 0, 0, 0, 0, 0];
  const mRez = dRez[0] > 0 ? meczInnegoZespolu(s, z, kolejka0) : null;
  const odejmij = mRez ? dRez : [0, 0, 0, 0, 0, 0];
  if (!lista.length && !mRez) return [];
  const sMin = (ten ? r[LZ.min] - m0.min : r[LZ.min]) - odejmij[1];
  const sMecze = Math.max((z.meczeKariera ?? 0) - m0.mk, ten ? r[LZ.mecze] - m0.mecze : r[LZ.mecze]) - odejmij[0];
  const sGole = Math.max(ten ? r[LZ.gole] - m0.gole : 0, (z.goleKariera ?? 0) - m0.gk) - odejmij[2];
  const sAsysty = ten ? Math.max(0, r[LZ.asysty] - m0.asysty - odejmij[3]) : 0;
  const sKartki = ten ? Math.max(0, r[LZ.zolte] - m0.zolte - odejmij[4]) : 0;
  const niedostepny = !!decyzja && ["kontuzja", "zawieszenie", "zaMlody", "niedostepny"].includes(decyzja.status);
  const zbuduj = (w: W, rozgrywki: string, zagral: boolean, xi: boolean, minuty: number, gole: number, asysty: number, kartki: number): MeczZawodnika => {
    const rola: MeczZawodnika["rola"] = zagral ? (xi ? "XI" : "zLawki") : lawka0 ? "lawka" : niedostepny ? "niedostepny" : "pozaKadra";
    const oc = w.oceny?.find((o) => o.id === z.id)?.ocena ?? z.ocenaMeczu ?? 6;
    const nota = zagral ? Math.max(1, Math.min(10, Math.round(oc * 10) / 10)) : null;
    const sm = statystykiWyniku(w); // P44: pełne statystyki meczu drużyny (te same co w relacji menedżera)
    const czerwona = czerwonaZProtokolu(w, z.id, zagral);
    const kl = w === mRez?.w ? mRez.klubId : s.mojKlub;
    return { data: dataWpisu(data), sezon: s.sezon, kolejka: kolejka0 + 1, rozgrywki, druzyna: "seniorzy", klubId: kl, ...wynikMeczu(s, w, kl), ...(sm ? { staty: sm } : {}), ...czerwona, rola, minuty: zagral ? Math.max(1, Math.min(120, Math.round(minuty))) : 0, gole: Math.max(0, gole), asysty: Math.max(0, asysty), kartki: Math.max(0, kartki), nota, ...(nota != null ? { opisNoty: opisNoty(nota) } : {}) };
  };
  const wpisRez = mRez ? [zbuduj(mRez.w, mRez.rozgrywki, true, mRez.xi || dRez[5] > 0, Math.max(1, dRez[1]), Math.max(0, dRez[2]), Math.max(0, dRez[3]), Math.max(0, dRez[4]))] : [];
  if (!lista.length) return wpisRez;
  if (wpisRez.length) return [...meczeWlasne(), ...wpisRez];
  return meczeWlasne();
  function meczeWlasne(): MeczZawodnika[] {
  if (lista.length === 1) {
    const { w, rozgrywki } = lista[0];
    let minuty = sMin;
    const zagral = sMecze > 0 || minuty > 0;
    if (zagral && minuty <= 0) minuty = xi0 ? 90 : 20;
    return [zbuduj(w, rozgrywki, zagral, xi0, minuty, sGole, sAsysty, sKartki)];
  }
  // dwa mecze jednego dnia: liga z protokołu (skład sprzed dnia), puchar = reszta liczników
  const [L, P] = lista;
  const lv = udzialNaZywoDnia;
  if (lv) { // jeden z meczów rozegrany na żywo — jego liczby z protokołu MeczLive, drugi dostaje resztę
    const zywy = lv.puchar ? P : L, inny = lv.puchar ? L : P;
    const zagralZ = lv.minuty > 0;
    const uI = udzialZProtokolu(inny.w, z.id, false);
    const resztaMin = sMin - lv.minuty, resztaMeczy = sMecze - (zagralZ ? 1 : 0);
    const zagralI = uI ? uI.minuty > 0 || resztaMeczy > 0 : resztaMeczy > 0 || resztaMin > 0;
    const minI = uI && uI.minuty > 0 ? uI.minuty : resztaMin > 0 ? resztaMin : 90;
    const mZ = zbuduj(zywy.w, zywy.rozgrywki, zagralZ, lv.xi, lv.minuty, lv.gole, lv.asysty, lv.kartki);
    const mI = zbuduj(inny.w, inny.rozgrywki, zagralI, uI ? uI.xi : minI >= 60, minI, Math.max(uI?.gole ?? 0, sGole - lv.gole), zagralI ? sAsysty - lv.asysty : 0, Math.max(uI?.kartki ?? 0, sKartki - lv.kartki));
    return lv.puchar ? [mI, mZ] : [mZ, mI];
  }
  const uL = udzialZProtokolu(L.w, z.id, xi0) ?? { minuty: sMecze > 0 && xi0 ? 90 : 0, xi: xi0, gole: 0, kartki: 0 };
  const zagralL = uL.minuty > 0;
  const uP = udzialZProtokolu(P.w, z.id, false);
  const resztaMin = sMin - uL.minuty, resztaMeczy = sMecze - (zagralL ? 1 : 0);
  const zagralP = uP ? uP.minuty > 0 || resztaMeczy > 0 : resztaMeczy > 0 || resztaMin > 0;
  const minP = uP && uP.minuty > 0 ? uP.minuty : resztaMin > 0 ? resztaMin : 90;
  const golP = Math.max(uP?.gole ?? 0, sGole - uL.gole);
  return [
    zbuduj(L.w, L.rozgrywki, zagralL, uL.xi, uL.minuty, Math.min(uL.gole, sGole), zagralL ? sAsysty : 0, uL.kartki),
    zbuduj(P.w, P.rozgrywki, zagralP, uP ? uP.xi : minP >= 60, minP, golP, zagralL ? 0 : sAsysty, Math.max(uP?.kartki ?? 0, sKartki - uL.kartki)),
  ];
  }
}

/** 2.1.25 (G23): mecz innego zespołu klubu (rezerwy / pierwszy zespół dla zawodnika rezerw) rozegrany w tej kolejce,
 *  w którym zagrał zawodnik — ten, w którego protokole jest; inaczej pierwszy mecz zespołu z rodziny klubu w tej kolejce. */
function meczInnegoZespolu(s: StanGry, z: Zawodnik, kolejka0: number): { w: W; klubId: string; rozgrywki: string; xi: boolean } | null {
  const moj = s.kluby[s.mojKlub]; if (!moj) return null;
  const rodzina = new Set(Object.values(s.kluby).filter((k) => k.id !== s.mojKlub && (k.rezerwaDla === s.mojKlub || moj.rezerwaId === k.id || (!!moj.rezerwaDla && (k.id === moj.rezerwaDla || k.rezerwaDla === moj.rezerwaDla)))).map((k) => k.id));
  if (!rodzina.size) return null;
  let wybor: { w: W; klubId: string; rozgrywki: string; xi: boolean } | null = null;
  for (const l of s.ligi) for (const w of l.wyniki[kolejka0] ?? []) {
    const klubId = rodzina.has(w.dom) ? w.dom : rodzina.has(w.gosc) ? w.gosc : null; if (!klubId) continue;
    const u = udzialZProtokolu(w, z.id, false);
    const kand = { w, klubId, rozgrywki: `${s.kluby[klubId]?.nazwa ?? "Inny zespół klubu"} — ${l.nazwa}`, xi: !!u && u.minuty > 0 && u.xi };
    if (u && u.minuty > 0) return kand;
    wybor ??= kand;
  }
  return wybor;
}

/** Mecze juniorów dnia (liga juniorów rozgrywana w kolejce seniorów — ligaJuniorow.ts). 2.0.0: junior może zagrać tego samego dnia
 *  w U-17 i w U-19 (xiJun dobiera młodszych do U-19) — raport pokazuje wtedy oba mecze, tak jak liczą je liczniki ligi juniorów. */
function meczeJuniorow(s: StanGry, z: Zawodnik, m0: Migawka, data: Date, kolejka0: number, decyzja?: DecyzjaTrenera): MeczZawodnika[] {
  const mj = (s.meczeJun ?? []).filter((x) => x.sezon === s.sezon && x.kolejka === kolejka0);
  if (!mj.length) return [];
  const wpis = (m: (typeof mj)[number], zagral: boolean, gole: number, asysty: number, nota: number | null): MeczZawodnika => ({
    data: dataWpisu(data), sezon: s.sezon, kolejka: kolejka0 + 1, rozgrywki: m.puchar ?? (m.kat === "U17" ? "Liga juniorów U-17" : "Liga juniorów U-19") /* łatka 1.13: puchar juniorów */, druzyna: m.kat as Druzyna, klubId: s.mojKlub,
    rywal: m.rywal, dom: m.dom, wynik: `${m.moje}:${m.ich}`, rezultat: m.moje > m.ich ? "W" : m.moje < m.ich ? "P" : "R",
    rola: zagral ? "XI" : z.kontuzja > 0 ? "niedostepny" : "lawka", minuty: zagral ? 90 : 0, gole, asysty, kartki: 0, nota, ...(nota != null ? { opisNoty: opisNoty(nota) } : {}),
  });
  if (mj.every((m) => m.xi)) {
    const grane = mj.filter((m) => m.xi!.includes(z.id)).sort((a, b) => (a.kat === "U17" ? -1 : 1) - (b.kat === "U17" ? -1 : 1));
    if (grane.length) return grane.map((m) => wpis(m, true, m.strzelcy.filter((x) => x === z.id).length, (m.asysty ?? []).filter((x) => x === z.id).length, m.oceny?.[z.id] ?? null));
    const kat = decyzja?.druzyna === "U17" ? "U17" : "U19";
    return [wpis(mj.find((x) => x.kat === kat) ?? mj[0], false, 0, 0, null)];
  }
  // zapisy sprzed 2.0.0 (mecze bez składu): różnica liczników jak dotąd
  const j = z.jun, p = m0.jun && j && m0.jun.sezon === j.sezon && m0.jun.kat === j.kat ? m0.jun : undefined;
  const zagral = !!j && j.sezon === s.sezon && j.m > (p?.m ?? 0);
  const kat = zagral ? j!.kat : (decyzja?.druzyna === "U17" ? "U17" : "U19");
  const m = mj.find((x) => x.kat === kat) ?? mj[0];
  return [wpis(m, zagral, zagral ? j!.g - (p?.g ?? 0) : 0, zagral ? j!.a - (p?.a ?? 0) : 0, zagral ? Math.round((j!.oc - (p?.oc ?? 0)) * 10) / 10 : null)];
}

/** 2.1.13: każdy rozegrany mecz w dzienniku kariery (wynik, minuty, nota) — wyróżnione gole i noty od 8; filtr „Mecze” wspólnego
 *  Dziennika (ten sam ekran co u menedżera). Dzień ligowy, mecz na żywo (Superpuchar, baraże) — ta sama funkcja. */
export function wpisMeczuDoDziennika(s: StanGry, mecz: MeczZawodnika, data?: Date) {
  if (mecz.minuty <= 0) return;
  const wazny = !!mecz.gole || (mecz.nota ?? 0) >= 8;
  wpisDziennika(s, mecz.gole ? "⚽" : wazny ? "⭐" : "👟", `${mecz.rozgrywki}: ${mecz.wynik} z ${mecz.rywal}${mecz.gole ? ` — ${mecz.gole === 1 ? "gol" : odm(mecz.gole, "gol", "gole", "goli")}` : ""}, nota ${mecz.nota != null ? String(mecz.nota).replace(".", ",") : "—"}.`, data, "mecz", wazny ? 2 : 1,
    `${mecz.rola === "XI" ? "W pierwszym składzie" : "Z ławki"}, ${mecz.minuty} min${mecz.asysty ? `, asysty: ${mecz.asysty}` : ""}${mecz.opisNoty ? ` · ${mecz.opisNoty}` : ""}`);
}
/** 2.1.13: uraz i powrót do zdrowia w dzienniku kariery (raz na uraz — także po meczu na żywo; engine/urazy: z.uraz w dniach). */
export function wpisUrazu(s: StanGry, z: Zawodnik, data?: Date) {
  const kz = kzStan(s), u = z.uraz;
  if (z.kontuzja > 0 && u && kz.urazWDzienniku?.od !== u.od) {
    const dni = Math.max(1, Math.round(u.do - u.od)), tyg = Math.round(dni / 7);
    wpisDziennika(s, "🩹", `Uraz: ${u.typ} — przerwa ${dni < 10 ? odm(dni, "dzień", "dni", "dni") : `ok. ${odm(Math.max(2, tyg), "tydzień", "tygodnie", "tygodni")}`}.`, data, "kontuzja", 2);
    kz.urazWDzienniku = { od: u.od };
  } else if (kz.urazWDzienniku && !kz.urazWDzienniku.powrot && z.kontuzja <= 0) {
    wpisDziennika(s, "💪", "Powrót do pełnej gotowości po urazie — znów do dyspozycji trenera.", data, "kontuzja", 1);
    kz.urazWDzienniku.powrot = true;
  }
}

/** Sparing drużyny zawodnika (okres przygotowawczy albo sparing w tygodniu — engine/sparingRelacja: protokół z kadrą meczu).
 *  Trafia do dziennika meczów zawodnika; do statystyk ligowych nie (sparingi nie liczą się w rozgrywkach — jak u menedżera). */
function meczSparingu(s: StanGry, z: Zawodnik, data: Date, kolejka0: number): MeczZawodnika[] {
  const r = s.relacjaPuchar;
  if (kzStan(s).druzyna !== "seniorzy" || !r || r.licznik !== s.licznikDni || !/Sparing/.test(r.nazwa) || (r.w.dom !== s.mojKlub && r.w.gosc !== s.mojKlub)) return [];
  const idx = r.w.oceny?.findIndex((o) => o.id === z.id) ?? -1; // protokół: pierwsza jedenastka, potem zmiennicy
  const oc = idx >= 0 ? r.w.oceny![idx].ocena : undefined;
  const zagral = oc != null; const xi = idx >= 0 && idx < 11;
  const gole = (r.w.zdarzenia ?? []).filter((e) => e.typ === "gol" && e.zawodnikId === z.id).length;
  return [{ data: dataWpisu(data), sezon: s.sezon, kolejka: kolejka0 + 1, rozgrywki: r.nazwa.replace(/^\S+\s/, ""), druzyna: "seniorzy", klubId: s.mojKlub, ...wynikMeczu(s, r.w),
    rola: zagral ? (xi ? "XI" : "zLawki") : z.kontuzja > 0 ? "niedostepny" : "pozaKadra", minuty: zagral ? (xi ? 90 : 45) : 0, gole, asysty: 0, kartki: 0, nota: zagral ? oc! : null, ...(zagral ? { opisNoty: opisNoty(oc!) } : {}) }];
}

/** Morale i forma zawodnika po meczu (drobne, ponad to, co robi silnik). */
function poMeczu(s: StanGry, z: Zawodnik, m: MeczZawodnika) {
  if (m.nota != null) { z.morale = Math.max(0, Math.min(100, z.morale + (m.nota >= 7.5 ? 2 : m.nota >= 6.5 ? 0.5 : m.nota < 5.5 ? -2 : 0))); }
  else if (m.rola === "pozaKadra") z.morale = Math.max(0, z.morale - 1);
  const kz = kzStan(s);
  if (m.druzyna === "seniorzy" && m.minuty > 0 && !kz.debiutSeniorzy && !/Sparing/.test(m.rozgrywki)) { // sparing to nie debiut w rozgrywkach
    kz.debiutSeniorzy = { data: m.data, klub: s.kluby[m.klubId]?.nazwa ?? "", rywal: m.rywal };
    wpisDziennika(s, "🌟", `Debiut w seniorach! ${m.rozgrywki}: ${m.wynik} z ${m.rywal} — ${m.minuty} min, nota ${m.nota != null ? String(m.nota).replace(".", ",") : "—"}.`, undefined, "debiut", 3);
  }
}

/** Przejdź do następnego dnia kariery zawodnika. Zwraca raport dnia (UI pokazuje trening / mecz / decyzję trenera). */
export function dalejDzienZawodnika(s: StanGry): RaportDnia {
  przedDniem(); // B5: odroczone przygotowanie nowej kariery (ui/zapis) — przed pierwszym dniem
  const kz = kzStan(s);
  if (kz.koniec) throw new Error("Kariera zawodnika zakończona — " + kz.koniec.opis);
  usunGosciJun(s); // kadra meczowa rywala z meczu juniorów na żywo (rywalJun) nie zostaje w świecie
  usunKadreNaZywo(s); // łatka 1.13: drużyny meczowe kadr (mecz reprezentacji na żywo) nie zostają w świecie
  pilnujZawodnika(s); pilnujSwiata(s);
  if (s.koniecSezonu) return przelomSezonu(s);
  let z = mojZawodnik(s);
  // biografia z danych kreatora (wspólny generatorKarier) — bez zmyślonej przeszłości sprzed kariery
  // 2.1.12: także gdy strażnik biografii trafił w ten sam pierwszy klub (wychowanek), ale dopisał obcą akademię (`a` — kreator jej nie ma)
  if (z.bio?.j !== kz.start.klub || z.bio?.r !== kz.start.sezon || z.bio?.a != null) z.bio = kotwicaZKreatora(s, z, kz.start);
  const data = dzisData(s);
  const dz = s.okres ? null : dzisiaj(s);
  const typDnia = s.okres ? "okres" : dz!.typ;
  const meczowy = typDnia === "mecz" || typDnia === "puchar" || typDnia === "europa";
  if (kz.druzyna !== "seniorzy") kz.druzyna = kategoriaGry(s, z);
  const decyzja = meczowy || typDnia === "odprawa" ? decyzjaTrenera(s) : undefined;
  if (decyzja) kz.ostatniaDecyzja = decyzja;
  const m0 = migawka(s, z); const kolejka0 = s.kolejka;
  const xi0 = s.taktyka.sklad.includes(z.id), lawka0 = (s.taktyka.lawka ?? []).includes(z.id);
  const tyt = s.okres ? (s.okres.dzien < s.okres.dniUrlopu ? "Urlop" : "Okres przygotowawczy") : dz!.tytul;
  const trening = s.okres ? s.okres.dzien >= s.okres.dniUrlopu : typDnia === "trening";
  const akt = kz.planDni?.[isoData(data)] ?? kz.aktywnosc;
  if (kz.planDni) delete kz.planDni[isoData(data)];
  const przedTr = stanPrzedTreningiem(s, z, akt, przygotujTrening(s, z, akt));
  const seniorzyDnia = kz.druzyna === "seniorzy";

  // P113: pierwszy dzień nowego tygodnia — stan na koniec minionego (przed dniem) i nowy licznik
  const tydzDoZamkniecia = otworzTydzien(kz, z, data), m1Tyg = tydzDoZamkniecia ? migawkaTygodnia(z) : null;

  const w0 = s.wiadomosci[0];
  dalejDzien(s);

  const wpisyRynku: string[] = [];
  rynekPoDniu(s, wpisyRynku); // 2.0.2: kontrakty i transfery (engine/kontrakty) — przed strażnikiem
  pilnujZawodnika(s); pilnujSwiata(s);
  z = mojZawodnik(s);
  const wpisy: string[] = [];
  // wiadomości świata o zawodniku z tego dnia (nagrody, powołania do kadr, urazy, raport medyczny, urodziny) — ta sama
  // skrzynka co u menedżera (engine/skrzynka: wiadomosciOOsobie); ważne trafiają do dziennika kariery
  const nowe: Wiadomosc[] = []; for (const w of s.wiadomosci) { if (w === w0) break; nowe.push(w); }
  for (const w of [...wiadomosciOOsobie(s, z.id, nowe), ...nowe.filter((x) => x.tekst.startsWith("🏅 Osiągnięcie"))].slice(0, 5)) {
    wpisy.push(w.tekst);
    if (WAZNE_DLA_ZAWODNIKA.test(w.tekst)) { const kadra = /kadr|reprezentac|powoła/iu.test(w.tekst); wpisDziennika(s, kadra ? "🇵🇱" : /🎂/u.test(w.tekst) ? "🎂" : "🏅", w.tekst, data, kadra ? "powolanie" : /osiągnięcie|nagrod|plebiscyt|medal|zawodnik (miesiąca|kolejki|sezonu|roku)|jedenastk/iu.test(w.tekst) ? "osiagniecie" : "inne", 2); }
  }
  // łatka 1.13: kronika żywego świata (transfery i wypożyczenia klubów AI, karuzela trenerska, urazy, końce karier) — ta sama
  // wiadomość co w skrzynce menedżera (engine/kronikaSwiata), w dzienniku kariery jako wpis świata
  for (const w of nowe.filter((x) => x.tekst.startsWith(PREFIKS_KRONIKI)).slice(0, 2)) { wpisy.push(w.tekst); wpisDziennika(s, "🌍", w.tekst, data, "inne", 1); }
  const ur = dzienUrodzin(z); if (urodzinyWDniu(ur, data) && !nowe.some((w) => /🎂/u.test(w.tekst) && w.tekst.includes(z.nazwisko))) { wpisy.push(`🎂 Urodziny — kończysz ${z.wiek} lat. Koledzy z szatni śpiewają „Sto lat”.`); wpisDziennika(s, "🎂", `Urodziny: ${z.wiek} lat.`, data); }
  const raport: RaportDnia = { data: dataWpisu(data), typ: s.okres || typDnia === "okres" ? "okres" : (typDnia as RaportDnia["typ"]), tytul: tyt, wpisy, ...(decyzja ? { decyzja } : {}) };
  // P113: raport minionego tygodnia (po dalejDzien — raport treningu klubu za ten tydzień już zamknięty przez generator treningów)
  if (tydzDoZamkniecia && m1Tyg) { const rt = zamknijTydzien(s, kz, z, tydzDoZamkniecia, m1Tyg); if (rt) { raport.tydzien = rt; wpisy.unshift(linijkaTygodnia(rt)); } }
  // mecz drużyny zawodnika
  // B3: runda pucharu kraju rozegrana w swoim dniu pucharowym jeszcze w okresie przygotowawczym (dzien.ts: dzienPucharuWOkresie)
  // — mecz o stawkę, nie sparing: rejestr seniorów jak w dniu pucharowym tygodnia
  const pucharWOkresie = !meczowy && !!s.relacjaPuchar && s.relacjaPuchar.licznik === s.licznikDni && !!s.puchar && s.relacjaPuchar.w === s.puchar.ostatniMecz;
  const mecze: MeczZawodnika[] = pucharWOkresie ? (kz.druzyna === "seniorzy" ? meczeSeniorow(s, z, m0, "puchar", kolejka0, xi0, lawka0, data) : []) : !meczowy ? meczSparingu(s, z, data, kolejka0) : kz.druzyna === "seniorzy" ? meczeSeniorow(s, z, m0, typDnia, kolejka0, xi0, lawka0, data, decyzja) : (typDnia === "mecz" ? meczeJuniorow(s, z, m0, data, kolejka0, decyzja) : []);
  // raport.mecz = mecz drużyny z największym udziałem zawodnika (dwa mecze jednego dnia: liga + runda pucharu w ramach kolejki)
  if (mecze.length) { raport.mecz = [...mecze].sort((a, b) => b.minuty - a.minuty)[0]; raport.typ = "mecz"; if (mecze.length > 1) raport.mecze = mecze; }
  // P108: zdarzenia z przepisów gry i protokół VAR z protokołu meczu — te same wpisy co w raporcie dnia menedżera
  if (raport.mecz) { try { const w = protokolMeczu(s, raport.mecz); if (w) wpisy.push(...wpisyPrzepisowMeczu(w)); } catch { /* raport bez dodatku */ } }
  // 2.1.12: prasa i kibice o meczu drużyny juniorów zawodnika (zywySwiat: poMeczuJuniorow) — nie relacje seniorów
  for (const m of mecze) if (m.druzyna === "U17" || m.druzyna === "U19") { try { poMeczuJuniorow(s, { ...m, druzyna: m.druzyna, zawodnik: m.gole ? `${z.imie} ${z.nazwisko}` : undefined }); } catch { /* prasa milczy */ } }
  // łatka 2.0.1: odprawa w szatni przed meczem i słowa po meczu — ten sam generator przemów co u menedżera (mówi trener AI)
  const glowny = raport.mecz; let slowaPo = "";
  if (glowny && kz.druzyna === "seniorzy") {
    try {
      const rywalId = Object.values(s.kluby).find((k) => k.nazwa === glowny.rywal)?.id;
      const typy: TypPrzemowy[] = glowny.dom ? ["motywacja", "spokoj", "taktyka", "kibice", "presja"] : ["motywacja", "spokoj", "taktyka", "presja"];
      const typ = typy[(haszDna(`${s.trener}|${s.sezon}|${glowny.kolejka}`) >>> 0) % typy.length];
      const [mo, mi] = glowny.wynik.split(":").map(Number);
      wpisy.push(`🗣 Odprawa — ${s.trener}: „${przemowaTrenera(s, { rodzaj: "przed", typ, klubId: glowny.klubId, rywalId, uSiebie: glowny.dom, formacja: s.taktyka.formacja, pressing: s.taktyka.pressing })}”`);
      if (Number.isFinite(mo) && Number.isFinite(mi)) slowaPo = (`🗣 Po meczu — ${s.trener}: „${przemowaTrenera(s, { rodzaj: "po", typ: glowny.rezultat === "W" ? "wygrana" : glowny.rezultat === "R" ? "remis" : "porazka", klubId: glowny.klubId, rywalId, moje: mo, ich: mi })}”`);
    } catch { /* bez przemów */ }
  }
  // 2.1.11: rytuał przedmeczowy z kreatora (engine/tozsamosc/przedmecz) — raz w dniu meczowym, gdy zawodnik jest w kadrze meczowej
  if (mecze.some((x) => x.rola === "XI" || x.rola === "zLawki" || x.rola === "lawka")) {
    const tr = tekstRytualuDnia(z); wpisy.push(tr);
    // 2.1.13: rytuał w dzienniku kariery (ten sam ekran Dziennika co u menedżera — filtr „Rytuały”)
    const gl = [...mecze].sort((a, b) => b.minuty - a.minuty)[0], sp = tr.indexOf(" ");
    wpisDziennika(s, sp > 0 ? tr.slice(0, sp) : "🕯", `Przed meczem z ${gl.rywal}: ${(sp > 0 ? tr.slice(sp + 1) : tr).replace(/^Rytuał:\s*/u, "rytuał — ")}`, data, "rytual", 1);
  }
  for (const mecz of mecze) {
    zapiszMecz(s, mecz); poMeczu(s, z, mecz);
    wpisy.push(mecz.minuty > 0
      ? `⚽ ${mecz.rozgrywki}: ${mecz.dom ? "" : "@ "}${mecz.rywal} ${mecz.wynik}${mecz.karne ? ` (${mecz.karne})` : ""} — ${mecz.rola === "XI" ? "w pierwszym składzie" : "wszedłeś z ławki"}, ${mecz.minuty} min${mecz.gole ? `, gole: ${mecz.gole}` : ""}${mecz.asysty ? `, asysty: ${mecz.asysty}` : ""}, nota ${String(mecz.nota ?? "—").replace(".", ",")} (${mecz.opisNoty ?? ""}).`
      : `🪑 ${mecz.rozgrywki}: ${mecz.rywal} ${mecz.wynik}${mecz.karne ? ` (${mecz.karne})` : ""} — ${mecz.rola === "lawka" ? "cały mecz na ławce" : mecz.rola === "niedostepny" ? "nie mogłeś zagrać" : "poza kadrą meczową"}.`);
    // 2.1.10: cieszynka z kreatora (ulubiona na ważne gole: puchar/kadra, dublet, gol na wagę punktów) — engine/tozsamosc
    if (mecz.minuty > 0 && mecz.gole > 0) wpisy.push(tekstCieszynki(z, { wazny: !/^Liga/.test(mecz.rozgrywki) || golWazny({ wynik: mecz.wynik, rez: mecz.rezultat, gole: mecz.gole }), klucz: `${mecz.data}|${mecz.rozgrywki}` }));
    { const ts = tekstStyluMeczu(z, { minuty: mecz.minuty, gole: mecz.gole, asysty: mecz.asysty, klucz: `${mecz.data}|${mecz.rozgrywki}` }); if (ts) wpisy.push(ts); } // 2.1.11: styl gry widoczny w meczu
    if (mecz.minuty > 0 && mecz.kartki > 0 && charakterZawodnika(z) === "porywczy") wpisy.push("🗯 Dyskusja z sędzią — porywczy charakter znów dał o sobie znać. Trener prosi o więcej spokoju.");
    wpisMeczuDoDziennika(s, mecz, data);
  }
  if (slowaPo) wpisy.push(slowaPo);
  // łatka 1.13: mecz reprezentacji dnia (na żywo z kalendarza albo symulacją kalendarza kadr) → dziennik meczów zawodnika
  try {
    for (const k of meczeKadryZawodnika(s, z.id, isoData(data))) {
      if (kz.mecze.some((x) => x.data === dataWpisu(data) && x.rozgrywki === k.nazwa)) continue;
      const mk: MeczZawodnika = { data: dataWpisu(data), sezon: s.sezon, kolejka: kolejka0 + 1, rozgrywki: k.nazwa, druzyna: "seniorzy", klubId: s.mojKlub, rywal: k.rywal, dom: k.dom,
        wynik: `${k.my}:${k.oni}`, rezultat: k.my > k.oni ? "W" : k.my < k.oni ? "P" : "R", rola: k.xi ? "XI" : "zLawki", minuty: k.minuty, gole: k.gole, asysty: 0, kartki: k.kartki, nota: k.nota, ...(k.nota != null ? { opisNoty: opisNoty(k.nota) } : {}) };
      zapiszMecz(s, mk); if (!raport.mecz) { raport.mecz = mk; raport.typ = "mecz"; } else raport.mecze = [...(raport.mecze ?? [raport.mecz]), mk]; // dwa mecze dnia (np. liga juniorów + kadra)
      wpisy.push(`🇵🇱 ${k.nazwa}: ${k.rywal} ${mk.wynik} — ${k.xi ? "w pierwszym składzie" : "wszedłeś z ławki"}, ${k.minuty} min${k.gole ? `, gole: ${k.gole}` : ""}.`);
      wpisDziennika(s, "🇵🇱", `${k.nazwa}: ${k.dom ? "Polska – " + k.rywal : k.rywal + " – Polska"} ${k.dom ? mk.wynik : `${k.oni}:${k.my}`}${k.gole ? ` — ${odm(k.gole, "gol", "gole", "goli")}` : ""}.`, data, "mecz", 2, `${k.xi ? "W pierwszym składzie" : "Z ławki"}, ${k.minuty} min${k.nota != null ? `, nota ${String(k.nota).replace(".", ",")}` : ""}`);
    }
  } catch { /* kadry wyłączone */ }
  // zajęcia dodatkowe (po zajęciach drużyny)
  if (!meczowy) {
    const t = zajeciaDodatkowe(s, z, akt, trening, przedTr, seniorzyDnia, isoData(data));
    if (t) { raport.trening = t; wpisy.push(t.opis); }
    else if (trening) wpisy.push("Zajęcia z drużyną.");
    else wpisy.push(typDnia === "regeneracja" ? "Regeneracja po meczu." : s.okres ? "Przerwa w rozgrywkach." : "Dzień bez zajęć.");
    // kamizelka GPS — ten sam odczyt co w profilu zawodnika u menedżera (engine/szatnia/gps)
    if (trening && kz.druzyna === "seniorzy") { try { const g = wpisGpsDnia(s, z.id); if (g) wpisy.push(g); } catch { /* brak danych treningu */ } }
  }
  // poniedziałek: trener pierwszego zespołu przegląda akademię
  if (!s.okres && (s.dzien ?? 0) === 0 && kz.druzyna !== "seniorzy" && powolanieZAkademii(s)) wpisy.push("⬆ Powołanie do pierwszego zespołu!");
  wpisy.push(...wpisyRynku);
  for (const w of odbierzNoweRozglosu(s, z.id)) { wpisy.push(`${w.ikona} ${w.tekst}`); if (w.waga >= 2) wpisDziennika(s, w.ikona, w.tekst, undefined, "inne", w.waga); } // 2.0.4: kadra, media, kibice, sponsor (engine/rozglos — ten sam moduł co u menedżera)
  for (const w of odbierzNoweSmaczkow(s, z.id)) { wpisy.push(`${w.ikona} ${w.tekst}`); if (w.waga >= 2) wpisDziennika(s, w.ikona, w.tekst, undefined, "inne", w.waga); } // 2.0.6: smaczki (engine/smaczki — ten sam moduł co u menedżera)
  for (const w of odbierzNoweB(s, z.id)) { wpisy.push(`${w.ikona} ${w.tekst}`); if (w.waga >= 2) wpisDziennika(s, w.ikona, w.tekst, undefined, "inne", w.waga); } // 2.0.6 B: życie piłkarza, hala i plaża (engine/smaczkiB, engine/futsalPlaza — te same moduły co u menedżera)
  if (raport.decyzja && !mecze.length) wpisy.push(`🧑‍🏫 ${raport.decyzja.trener}: ${statusTekst(raport.decyzja)}.`);
  wpisUrazu(s, z, data);
  dopiszDzien(kz, z, raport, akt, trening); // P113: dzień do licznika tygodnia (mecze liczą się z dziennika meczów przy zamknięciu)
  zapamietajZawodnika(s);
  return raport;
}

export function statusTekst(d: DecyzjaTrenera): string {
  return ({ XI: `pierwszy skład${d.pozycja ? ` (${d.pozycja.toLowerCase()})` : ""}`, lawka: "ławka rezerwowych", pozaKadra: "poza kadrą meczową", kontuzja: "leczysz uraz", zawieszenie: "pauza za kartki", zaMlody: "za młody na seniorów", niedostepny: "niedostępny" } as Record<string, string>)[d.status] ?? d.status;
}

/** Przełom sezonu w karierze zawodnika: rozliczenie celów, koniec wieku juniora, nowySezon świata, nowe cele i umowa. */
function przelomSezonu(s: StanGry): RaportDnia {
  const kz = kzStan(s); let z = mojZawodnik(s);
  const stary = s.sezon;
  const wyniki = postepCelow(s);
  (kz.celeHist ??= []).push({ sezon: stary, wyniki });
  const t = suma(wierszeSezonu(s, stary));
  wpisDziennika(s, "📊", `Sezon ${stary}/${String((stary + 1) % 100).padStart(2, "0")}: ${odm(t.mecze, "mecz", "mecze", "meczów")}, ${t.minuty} min, ${odm(t.gole, "gol", "gole", "goli")}, ${odm(t.asysty, "asysta", "asysty", "asyst")}${t.srNota != null ? `, średnia not ${t.srNota.toFixed(2).replace(".", ",")}` : ""}. Cele: ${wyniki.filter((w) => w.ok).length}/${wyniki.length}.`);
  zamknijSezonStatystyk(s);
  // koniec wieku juniora: silnik usuwa z akademii zawodników > 19 l. bez miejsca w kadrze — zawodnik idzie do seniorów
  if (kz.druzyna !== "seniorzy" && z.wiek >= WIEK_KONCA_AKADEMII) {
    if (!powolanieZAkademii(s, true)) przeniesDoKlubu(s, s.mojKlub, "seniorzy", "koniec wieku juniora", { zachowajUmowe: true });
  }
  rynekPrzedNowymSezonem(s);
  zapamietajZawodnika(s);
  const kPrzed = s.kluby[s.mojKlub]; const seniorPrzed = kz.druzyna === "seniorzy";
  if (seniorPrzed && kPrzed) (kz.poziomy ??= {})[stary] = kPrzed.poziom; // 2.0.5: staż na szczeblu (kursy trenerskie PZPN)
  const meczeSezonu = (z.mecze ?? 0) + (z.meczeRezerwy ?? 0), poziomPrzed = kPrzed?.poziom ?? s.ligi.length;
  const przelom = przelomSezonuWspolny(s, "zawodnik"); // łatka 1.14: ten sam przełom sezonu co w karierze menedżera (engine/przelomSezonu.ts)
  if (przelom.kronika) wpisDziennika(s, "🌍", przelom.kronika, undefined, "inne", 1); // łatka 1.13: kronika przełomu sezonu
  rynekPoDniu(s); // powrót z wypożyczenia, koniec kontraktu (Bosman) — przed strażnikiem
  pilnujZawodnika(s); pilnujSwiata(s);
  // 2.0.5: ta sama ocena końca kariery co w sezon.ts dla zawodników świata (wiek i spadek już po nowySezon, minuty z sezonu)
  const ocenaKonca = seniorPrzed ? ocenaKoncaWspolna(mojZawodnik(s), poziomPrzed, stary, { meczeSezonu, kolejek: s.ligi[poziomPrzed - 1]?.terminarz.length, najnizszy: poziomPrzed >= s.ligi.length, rynek: rynekKonca(s, mojZawodnik(s)) }) : undefined;
  // klub wypadł z piramidy (wycofanie / rozgrywki spoza gry) — zawodnik szuka gry w najniższej klasie ścieżki (2.0.2: transfery)
  const wLidze = s.ligi.some((l) => l.kluby.includes(s.mojKlub));
  if (!wLidze) {
    const najn = s.ligi[s.ligi.length - 1];
    const cel = najn.kluby.find((id) => !s.kluby[id]?.rezerwaDla) ?? najn.kluby[0];
    przeniesDoKlubu(s, cel, "seniorzy", "klub poza rozgrywkami");
    wpisDziennika(s, "🧳", `Twój klub nie gra w tym sezonie w rozgrywkach. Najbliższy klub z wolnym miejscem to ${s.kluby[cel]?.nazwa ?? "klub"} — zmiana klubu będzie możliwa z transferami.`);
  }
  z = mojZawodnik(s);
  if (kz.druzyna !== "seniorzy") kz.druzyna = kategoriaGry(s, z);
  // umowa: deklaracja gry amatora na sezon; umowa szkoleniowa trwa do 18. roku życia
  if (typKontraktu(z) === "amator" && (kz.umowa.do < s.sezon || kz.umowa.klubId !== s.mojKlub)) {
    const typ = kz.druzyna !== "seniorzy" && s.kluby[s.mojKlub].poziom <= 4 && z.wiek < 18 ? "umowaSzkoleniowa" : "deklaracjaAmatora";
    const doS = typ === "umowaSzkoleniowa" ? s.sezon + Math.max(0, 18 - z.wiek) : s.sezon;
    kz.umowa = { typ, klubId: s.mojKlub, od: s.sezon, do: doS, opis: opisUmowy(typ, s.kluby[s.mojKlub].nazwa, doS) };
    wpisDziennika(s, "✍️", `${kz.umowa.opis}.`, undefined, "kontrakt", 2);
  }
  const wet = weteranPoSezonie(s, ocenaKonca); // 2.0.0/2.0.5: weteran za słaby na ligę — punkt zaczepienia transferu niżej (2.0.2), bez limitu wieku
  z = mojZawodnik(s);
  if (kz.druzyna === "seniorzy" && !z.numer) nadajNumerNowemu(s, s.kluby[s.mojKlub], z);
  if (kz.koniec) { zapamietajZawodnika(s); return { data: dataWpisu(dzisData(s)), typ: "nowySezon", tytul: "Koniec kariery", wpisy: [kz.koniec.opis] }; }
  kz.ovrStartSezonu = z.umiej;
  kz.cele = noweCeleSezonu(s);
  zapamietajZawodnika(s);
  return { data: dataWpisu(dzisData(s)), typ: "nowySezon", tytul: `Nowy sezon ${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}`, wpisy: [...(wet ? [wet] : []), `Cele na sezon: ${kz.cele.map((c) => c.tekst).join("; ")}.`] };
}

/** Mecz rozegrany na żywo poza dniem kolejki (Superpuchar, baraże — te same ekrany i silnik co u menedżera) → dziennik meczów
 *  zawodnika. Minuty, gole, asysty i kartki wprost z protokołu meczu na żywo (MeczLive), nota z ocen silnika. */
export function zapiszMeczNaZywoZawodnika(s: StanGry, m: MeczLive, rozgrywki: string): MeczZawodnika | null {
  const kz = kzStan(s); const z = mojZawodnik(s);
  const ja = m.dom.klubId === s.mojKlub ? m.dom : m.gosc.klubId === s.mojKlub ? m.gosc : null;
  if (!ja || kz.druzyna !== "seniorzy") return null;
  const dom = ja === m.dom; const koniec = m.polowa >= 3 ? 120 : 90;
  const wej = m.zmianyLog.find((x) => x.wchodzi === z.id), zej = m.zmianyLog.find((x) => x.schodzi === z.id);
  const czerw = m.kartki.find((k) => k.id === z.id && k.typ === "czerwona");
  const zagral = ja.zagrali.includes(z.id);
  const minuty = zagral ? Math.max(1, Math.min(koniec, (zej?.min ?? czerw?.min ?? koniec) - (wej?.min ?? 0))) : 0;
  const oc = m.oceny[z.id];
  const nota = zagral ? Math.max(1, Math.min(10, Math.round((oc ?? 6) * 10) / 10)) : null;
  const my = dom ? m.gd : m.gg, oni = dom ? m.gg : m.gd;
  const mecz: MeczZawodnika = { data: dataWpisu(dzisData(s)), sezon: s.sezon, kolejka: s.kolejka + 1, rozgrywki, druzyna: "seniorzy", klubId: s.mojKlub,
    dom, rywal: s.kluby[dom ? m.gosc.klubId : m.dom.klubId]?.nazwa ?? "rywal", wynik: `${my}:${oni}`, rezultat: my > oni ? "W" : my < oni ? "P" : "R",
    rola: zagral ? (ja.start.includes(z.id) ? "XI" : "zLawki") : ja.lawka.includes(z.id) ? "lawka" : z.kontuzja > 0 ? "niedostepny" : "pozaKadra", minuty,
    gole: m.gole.filter((g) => g.strzelec === z.id && g.typ !== "samoboj").length, asysty: m.gole.filter((g) => g.asysta === z.id).length,
    kartki: m.kartki.filter((k) => k.id === z.id).length, nota, ...(nota != null ? { opisNoty: opisNoty(nota) } : {}), staty: statystykiNaZywo(m) /* P44 */ };
  zapiszMecz(s, mecz); poMeczu(s, z, mecz); wpisMeczuDoDziennika(s, mecz); wpisUrazu(s, mojZawodnik(s));
  return mecz;
}

/** „Szybki mecz”: przewija dni do najbliższego meczu drużyny zawodnika i go rozgrywa (silnik meczu). Zwraca raporty dni. */
export function doNastepnegoMeczu(s: StanGry, maxDni = 120): { raporty: RaportDnia[]; mecz?: MeczZawodnika } {
  const raporty: RaportDnia[] = [];
  for (let i = 0; i < maxDni; i++) {
    if (kzStan(s).koniec) break;
    const r = dalejDzienZawodnika(s); raporty.push(r);
    if (r.mecz) return { raporty, mecz: r.mecz };
    if (r.typ === "nowySezon") break;
  }
  return { raporty };
}
