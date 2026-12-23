// Generator Wydziału Gier i Dyscypliny — „zielony stolik” ligi gracza, kolejka po kolejce.
//
// Co robi (raz na kolejkę, po meczach — hak w sezon.ts tuż po tydzienWydzialu):
//  • czyta ŻYWY stan gry: żółte i pauzy zawodników całej ligi gracza (różnica względem poprzedniej kolejki — więc
//    obejmuje także mecze klubów AI, które silnik rozgrywa bez zapisu zdarzeń), zdarzenia meczu gracza, walkowery,
//    incydenty kibiców (engine/bezpieczenstwo.ts), komunikaty innych modułów;
//  • zamienia je w ORZECZENIA z realną strukturą: komunikat z numerem i datą posiedzenia, skład orzekający,
//    uchwały numerowane w roku, sentencja, podstawa (Regulamin Dyscyplinarny PZPN / regulamin rozgrywek ZPN), pouczenie;
//  • nakłada konsekwencje spójne z mechaniką gry: pauzy (Zawodnik.zawieszenie), kary pieniężne (kasa), walkowery
//    (Wynik → tabela), odjęcie punktów (Klub.karaPunktowa), mecz bez publiczności (s.zakazTrybun), zamknięta trybuna
//    (Klub.sankcje), zakaz ławki dla trenera gracza;
//  • protesty klubów AI (Wydział Gier → Komisja Odwoławcza) i odwołania gracza (Komisja Odwoławcza).
// Determinizm: każde losowanie z ziarna (trenerDna, sezon, kolejka, klub/zawodnik, kontekst) — engine/generatorSwiata/los.
// Uczciwość wobec realnych klubów: ciężkie kwalifikacje (znieważenie sędziego, plucie…), protesty i odjęcia punktów
// tylko dla klubów GENEROWANYCH (Klub.prawdziwy === false) albo klubu gracza; realne kluby — wyłącznie neutralne
// sentencje kar automatycznych (kartki). Kibice nigdy nie są przypisywani do realnych grup (tylko „kibice gospodarzy/gości”).
import { ewidencjaPauzZaZolte } from "../dyscyplinaRealia/kasowanie";
import { KAUCJA_PZPN, POMYLKA_OSOBY } from "../dyscyplinaRealia/zrodla";
import { czynNiedostrzezony, pomylkaCoDoOsoby, WYMIAR_NIEDOSTRZEZONEGO } from "../dyscyplinaRealia/wideo";
import { sankcjaDyskryminacjiPzpn } from "../dyscyplinaRealia/dyskryminacja";
import { Los } from "../generatorSwiata/los";
import { dateKolejki, kalendarzSzczebla, rokJesieni } from "../kalendarz";
import { zl } from "../losuj";
import type { Klub, Liga, StanGry, Wynik, Zawodnik } from "../types";
import { organyLigi, skladOrganu, typMojejLigi, zwiazekGracza, type Organ } from "./organy";
import {
  bezPauzyZaZolte, karaNiestawienia, KARY_KLUBOWE, kwotaZaNapomnienie, NIEUPRAWNIONY, ODJECIE_PUNKTOW, oplataOdwolania,
  PAUZA_ZA_NAPOMNIENIA, PODSTAWA_ZOLTE, PRZEWINIENIA, skalaKar, TERMIN_ODWOLANIA, type Przewinienie,
  mozeBycZatarta, odjeciePunktow, pauzaSztabuZaZolte, wymiarKarySztabu, type WykluczenieSztabu,
} from "./przepisy";
import type { KodOrganu, Komunikat, Orzeczenie, ProtestAI, StanDyscypliny } from "./typy";
import { imieINazwisko, dopKlubu, zKlubem } from "../odmiana";
import { czKlubu } from "../audyt2026/rodzaj";
import { kartkiSztabuZMeczu } from "../realizmMeczu/analiza"; // mecz obejrzany na żywo: kartki trenera z boiska, nie z losu

export type { Orzeczenie, Komunikat, StanDyscypliny } from "./typy";
export { organyLigi, zwiazekGracza, zwiazekWojewodztwa, ZPN16 } from "./organy";

const LIMIT_ORZ = 160, LIMIT_KOM = 40;

/** Stan generatora (tworzony leniwie — stare zapisy). */
export function stanDyscypliny(s: StanGry): StanDyscypliny {
  const x = s as StanGry & { dyscyplina?: StanDyscypliny };
  const D = (x.dyscyplina ??= { wersja: 1, sezon: s.sezon, nrUchwal: {}, nrKomunikatow: {}, orzeczenia: [], komunikaty: [], migawka: {}, trener: { zolte: 0, zakaz: 0, odKolejki: -1 }, niestawienia: {}, incydentyKolejek: 0, protesty: [], osoby: {} });
  D.nrUchwal ??= {}; D.nrKomunikatow ??= {}; D.orzeczenia ??= []; D.komunikaty ??= []; D.migawka ??= {};
  D.trener ??= { zolte: 0, zakaz: 0, odKolejki: -1 }; D.niestawienia ??= {}; D.protesty ??= []; D.osoby ??= {};
  D.incydentyKolejek ??= 0;
  return D;
}

/** Łatka 1.17 — ewidencja kar (RD art. 167–168): kary starsze niż 3 sezony są zacierane (wykreślone z ewidencji, uznane za
 *  niebyłe); kary za korupcję nie ulegają zatarciu. Zwraca liczbę zatartych orzeczeń. */
export function zatrzyjKary(D: StanDyscypliny, sezon: number): number {
  let n = 0;
  for (const o of D.orzeczenia) if (!o.zatarte && mozeBycZatarta(o, sezon)) { o.zatarte = true; n++; }
  return n;
}

/** Trener gracza odbywa karę zakazu prowadzenia drużyny z ławki (mecz ogląda z trybun). Dla silnika meczu / UI. */
export const trenerNaTrybunach = (s: StanGry): number => stanDyscypliny(s).trener.zakaz;

// ——— pomocnicze ———
const mojaLigaD = (s: StanGry): Liga | undefined => s.ligi.find((l) => l.kluby.includes(s.mojKlub));
const nazwaZ = (z: Zawodnik) => [z.imie, z.nazwisko].filter(Boolean).join(" ");
const meczeMian = (n: number) => (n === 1 ? "1 mecz" : n < 5 ? `${n} mecze` : `${n} meczów`);
const generowany = (k: Klub | undefined) => !!k && (!k.prawdziwy || !!k.wlasny);
const fmt = (d: Date) => `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
const zaokr = (n: number) => Math.round(n / 50) * 50;

function dataPosiedzenia(s: StanGry, liga: Liga, r: number, dni: number): Date {
  const d = dateKolejki(s.sezon, Math.max(1, liga.terminarz.length), Math.min(r, Math.max(0, liga.terminarz.length - 1)), kalendarzSzczebla(liga.nazwa, liga.poziom));
  return new Date(d.getTime() + dni * 864e5);
}

/** Kolejny numer uchwały w roku kalendarzowym (z przerwami — organ orzeka też w innych ligach). */
function numerUchwaly(D: StanDyscypliny, los: Los, organ: KodOrganu, rok: number): string {
  const k = `${organ}|${rok}`;
  if (D.nrUchwal[k] == null) D.nrUchwal[k] = los.int(organ === "KO" ? 1 : 8, organ === "KO" ? 12 : 60);
  D.nrUchwal[k] += 1 + (organ === "KO" ? los.int(0, 2) : los.int(0, 7));
  return `Uchwała nr ${D.nrUchwal[k]}/${organ === "KL" ? "KL" : organ === "KD" ? "KD" : organ}/${rok}`;
}

interface Ctx { s: StanGry; D: StanDyscypliny; liga: Liga; r: number; org: Organ; typ: ReturnType<typeof typMojejLigi>; kodZpn: string; los: Los; nowe: Orzeczenie[]; rok: number }

function dodaj(c: Ctx, o: Omit<Orzeczenie, "id" | "sezon" | "kolejka" | "nrUchwaly">): Orzeczenie {
  const nr = numerUchwaly(c.D, c.los, o.organ, c.rok);
  const pelne: Orzeczenie = { ...o, id: `orz_${c.s.sezon}_${c.r}_${c.nowe.length}_${o.organ}`, sezon: c.s.sezon, kolejka: c.r, nrUchwaly: nr };
  c.nowe.push(pelne);
  return pelne;
}

// ——— 1. Zawodnicy: napomnienia i wykluczenia (cała liga, z migawki) ———
/** Migawka żółtych i pauz zawodników ligi gracza NA POCZĄTKU kolejki (hak w sezon.ts → zagrajKolejke, przed meczami).
 *  Różnica po meczach = nowe kary — także w meczach klubów AI, które silnik rozgrywa bez zapisu zdarzeń. */
export function migawkaDyscypliny(s: StanGry) {
  if (!s.kluby[s.mojKlub]) return;
  const D = stanDyscypliny(s); const liga = mojaLigaD(s); if (!liga) return;
  const m: Record<string, [number, number]> = {};
  for (const kid of liga.kluby) for (const id of s.kluby[kid]?.zawodnicy ?? []) { const z = s.zawodnicy[id]; if (z) m[id] = [z.kartki, z.zawieszenie]; }
  D.migawka = m; D.migawkaKolejka = s.sezon * 1000 + s.kolejka;
}

function zawodnicy(c: Ctx, wynikMoj: Wynik | undefined) {
  const { s, D, liga, r } = c;
  if (D.migawkaKolejka !== s.sezon * 1000 + r) return; // brak migawki z początku tej kolejki (np. stary zapis) — pomijamy
  const graly = new Set<string>(); for (const [a, b] of liga.terminarz[r] ?? []) { graly.add(a); graly.add(b); }
  const bezPauzy = bezPauzyZaZolte(c.kodZpn, c.typ);
  const czerwoneMoje = new Map<string, string>(); // zawodnik → opis zdarzenia (np. „druga żółta — pauza 1 kol.”)
  for (const e of wynikMoj?.zdarzenia ?? []) if (e.typ === "czerwona" && e.klubId === s.mojKlub) czerwoneMoje.set(e.zawodnikId, e.opis);
  for (const kid of liga.kluby) {
    const k = s.kluby[kid]; if (!k || !graly.has(kid)) continue;
    for (const id of k.zawodnicy) {
      const z = s.zawodnicy[id]; const prev = D.migawka[id]; if (!z || !prev) continue;
      const dk = Math.max(0, z.kartki - prev[0]);
      const nowa = Math.max(0, z.zawieszenie - prev[1]);
      if (!dk && !nowa) { if (prev[1] > 0) ewidencjaPauzZaZolte(s, id, 1, 0); continue; } // 2.1.21 (P25): odbyta pauza — najpierw za kartki
      let zolta = 0; for (let n = z.kartki - dk + 1; n <= z.kartki; n++) zolta += PAUZA_ZA_NAPOMNIENIA.pauza(n);
      zolta = Math.min(zolta, nowa);
      const moj = kid === s.mojKlub;
      // taryfikator pieniężny (tylko informacja w komunikacie — silnik meczu pobrał już opłaty za kartki)
      let kwotaZ = 0; for (let n = z.kartki - dk + 1; n <= z.kartki; n++) kwotaZ += kwotaZaNapomnienie(c.kodZpn, c.typ, n);
      if (zolta > 0 && bezPauzy) {
        z.zawieszenie = Math.max(prev[1], z.zawieszenie - zolta);
        if (moj || kwotaZ) dodaj(c, { organ: c.org.kod, podmiot: "zawodnik", klubId: kid, osobaId: id, osoba: nazwaZ(z), moje: moj, pewne: bezPauzy.pewne, kwota: kwotaZ || undefined,
          tresc: `${z.kartki}. napomnienie w sezonie — bez dyskwalifikacji (w tej klasie rozgrywkowej wyłącznie kary pieniężne${kwotaZ ? `: ${zl(kwotaZ)}` : ""})`,
          podstawa: `regulamin rozgrywek ${zwiazekGracza(s).dop}` }); // RD PZPN art. 58 § 1 zd. 2
        zolta = 0;
      } else if (zolta > 0) {
        dodaj(c, { organ: c.org.kod, podmiot: "zawodnik", klubId: kid, osobaId: id, osoba: nazwaZ(z), moje: moj, pewne: true, wymiar: zolta,
          tresc: `dyskwalifikacja na ${meczeMian(zolta)} — ${z.kartki}. napomnienie w sezonie${kwotaZ ? `; kara pieniężna ${zl(kwotaZ)} (taryfikator)` : ""}`,
          podstawa: PODSTAWA_ZOLTE });
      } else if (kwotaZ && moj) {
        dodaj(c, { organ: c.org.kod, podmiot: "zawodnik", klubId: kid, osobaId: id, osoba: nazwaZ(z), moje: true, pewne: true, kwota: kwotaZ,
          tresc: `${z.kartki}. napomnienie w sezonie — kara pieniężna ${zl(kwotaZ)} wg taryfikatora`, podstawa: `taryfikator kar ${zwiazekGracza(s).dop}` });
      }
      ewidencjaPauzZaZolte(s, id, prev[1] > 0 ? 1 : 0, zolta); // 2.1.21 (P25): pochodzenie pauzy (za napomnienia przepada po sezonie)
      const czerw = nowa - zolta;
      if (czerw > 0) wykluczenie(c, k, z, czerw, czerwoneMoje.get(id));
    }
  }
  { // 2.1.21 (P28): RD art. 49 — czyn na czerwoną kartkę niedostrzeżony przez sędziego, ujawniony na zapisie wideo
    const mk = s.kluby[s.mojKlub];
    const sp = mk && graly.has(mk.id) ? czynNiedostrzezony(s, mk.id, r, s.taktyka?.sklad) : undefined;
    if (sp) { sp.zawieszenie += WYMIAR_NIEDOSTRZEZONEGO;
      dodaj(c, { organ: c.org.kod, podmiot: "zawodnik", klubId: mk.id, osobaId: sp.id, osoba: nazwaZ(sp), moje: true, pewne: false, wymiar: WYMIAR_NIEDOSTRZEZONEGO,
        tresc: `dyskwalifikacja na ${meczeMian(WYMIAR_NIEDOSTRZEZONEGO)} — brutalny faul niedostrzeżony przez sędziego, ujawniony na zapisie wideo i w sprawozdaniu delegata`, podstawa: "RD PZPN art. 49 § 1–2 (częstość i wymiar — model gry)" }); }
  }
}

function wykluczenie(c: Ctx, k: Klub, z: Zawodnik, pauza: number, opisMoj: string | undefined) {
  const { s } = c; const moj = k.id === s.mojKlub;
  if (moj) { // 2.1.21 (P28): RD art. 48 — pomyłka co do osoby wykazana na nagraniu: kara z automatu anulowana, ukarany sprawca
    const sp = pomylkaCoDoOsoby(s, k.id, z, c.r, s.taktyka?.sklad);
    if (sp) {
      const zd = Math.min(pauza, z.zawieszenie); z.zawieszenie -= zd; sp.zawieszenie += pauza;
      dodaj(c, { organ: c.org.kod, podmiot: "zawodnik", klubId: k.id, osobaId: z.id, osoba: nazwaZ(z), moje: true, pewne: false,
        tresc: `odstąpienie od kary z automatu — zapis wideo wykazał, że sędzia wykluczył niewłaściwego zawodnika (pomyłka co do osoby); kartka anulowana`, podstawa: POMYLKA_OSOBY.zrodlo });
      dodaj(c, { organ: c.org.kod, podmiot: "zawodnik", klubId: k.id, osobaId: sp.id, osoba: nazwaZ(sp), moje: true, pewne: false, wymiar: pauza,
        tresc: `dyskwalifikacja na ${meczeMian(pauza)} — sprawca przewinienia ustalony na nagraniu (zamiast ${nazwaZ(z)})`, podstawa: POMYLKA_OSOBY.zrodlo });
      return;
    }
  }
  const los = new Los("dyscyplina-czerwona", (s as { trenerDna?: number }).trenerDna, s.sezon, c.r, z.id);
  let p: Przewinienie = opisMoj?.startsWith("druga żółta") ? "druga_zolta" : pauza <= 1 ? (moj ? "dogso" : los.szansa(0.6) ? "druga_zolta" : "dogso") : pauza === 2 ? "powazny_faul" : "gwaltowne";
  let wymiar = pauza;
  // posiedzenie: komisja ogląda protokół sędziego i raport delegata — czasem kwalifikacja zaostrzona
  // (tylko klub gracza i kluby generowane; realnym klubom nie przypisujemy ciężkich przewinień)
  if ((moj || generowany(k)) && p !== "druga_zolta") {
    const temp = (z.cechy?.includes("nerwowy") ? 2 : 1) * (z.cechy?.includes("profesjonalista") ? 0.4 : 1) * (z.wiek <= 21 ? 1.2 : 1);
    if (los.szansa(0.05 * temp)) {
      p = los.wazone<Przewinienie>(["obelzywe", "zniewazenie_sedziego", "plucie", "nietykalnosc_sedziego"], (x) => ({ obelzywe: 55, zniewazenie_sedziego: 28, plucie: 13, nietykalnosc_sedziego: 4 } as Record<string, number>)[x]);
    }
  }
  const P = PRZEWINIENIA[p];
  const rokKary = p === "nietykalnosc_sedziego";
  if (rokKary) wymiar = Math.max(wymiar, c.liga.terminarz.length || 30); // „nie niższa niż 1 rok” ≈ pełny sezon meczów
  else if (P.komisja) wymiar = Math.max(wymiar, los.int(P.min, P.max));
  if (wymiar > pauza) z.zawieszenie += wymiar - pauza;
  const kwota = P.komisja ? zaokr(skalaKar(k.poziom) * (rokKary ? 0.5 : 0.15)) : 0;
  if (kwota) k.kasa -= kwota;
  const realny = !moj && !generowany(k);
  const tresc = realny
    ? `dyskwalifikacja na ${meczeMian(wymiar)} — wykluczenie z gry (czerwona kartka)`
    : `dyskwalifikacja ${rokKary ? "na okres 1 roku" : `na ${meczeMian(wymiar)}`} — ${P.nazwa}${kwota ? `; kara pieniężna ${zl(kwota)} (klub)` : ""}`;
  const o = dodaj(c, { organ: c.org.kod, podmiot: "zawodnik", klubId: k.id, osobaId: z.id, osoba: nazwaZ(z), moje: moj, pewne: P.pewne, wymiar, kwota: kwota || undefined,
    tresc, podstawa: P.komisja ? "Regulamin Dyscyplinarny PZPN — sprawa rozpatrzona na posiedzeniu (protokół sędziego, sprawozdanie delegata)" : "Regulamin Dyscyplinarny PZPN — kara automatyczna za wykluczenie z gry" });
  if (moj && (P.komisja || p === "powazny_faul")) o.odwolanie = { status: "mozliwe", termin: c.r + 1, oplata: oplataOdwolania(k.poziom).kwota };
}

// ——— 2. Trener gracza: napomnienia i wydalenia z ławki ———
const POWODY_TRENERA_Z = ["protesty po odgwizdanym spalonym", "wyjście ze strefy technicznej", "dyskusja z sędzią technicznym o zmianie", "ironiczne oklaski po decyzji sędziego", "kopnięcie butelki z wodą po straconym golu", "głośne komentowanie decyzji asystenta"];
/** Łowca N5: bez sędziego technicznego (IV sędziego) poniżej szczebla centralnego i bez asystentów w klasach A–C (sam sędzia główny). */
function powodyNaSzczebel(s: StanGry, poziom: number, lista: string[]): string[] {
  const klasa = /klasa [abc]/i.test(s.ligi[poziom - 1]?.nazwa ?? "");
  const out = lista.filter((p) => !(poziom > 3 && /sędzi\S* techniczn/.test(p)) && !(klasa && /asystent/.test(p)));
  return out.length ? out : lista;
}
const POWODY_TRENERA_C = ["niesportowe zachowanie wobec sędziego po końcowym gwizdku", "drugie napomnienie w meczu (dalsze protesty)", "wbiegnięcie na boisko w trakcie gry", "obraźliwe słowa pod adresem sędziego asystenta"];

function trener(c: Ctx, w: Wynik | undefined): string[] {
  const { s, D, r } = c; const out: string[] = [];
  const mk = s.kluby[s.mojKlub]; if (!mk) return out;
  // odbywanie kary: mecz klubu po kolejce nałożenia
  if (w && D.trener.zakaz > 0 && D.trener.odKolejki < r) {
    D.trener.zakaz--;
    out.push(D.trener.zakaz > 0 ? `🪑 Mecz z trybun — kara zakazu ławki: ${D.trener.zakaz === 1 ? "został 1 mecz" : D.trener.zakaz % 10 >= 2 && D.trener.zakaz % 10 <= 4 && (D.trener.zakaz % 100 < 12 || D.trener.zakaz % 100 > 14) ? `zostały ${D.trener.zakaz} mecze` : `zostało ${D.trener.zakaz} meczów`}. Drużynę z linii prowadził asystent.` : "🪑 Kara odbyta — w następnym meczu wracasz na ławkę.");
  }
  if (!w || w.walkower) return out;
  const los = new Los("dyscyplina-trener", (s as { trenerDna?: number }).trenerDna, s.sezon, r);
  const dom = w.dom === s.mojKlub; const my = dom ? w.gd : w.gg, oni = dom ? w.gg : w.gd;
  const czerwNasze = (w.zdarzenia ?? []).filter((e) => e.typ === "czerwona" && e.klubId === s.mojKlub).length;
  const emocje = (my < oni && oni - my <= 1 ? 1.35 : 1) * (czerwNasze ? 1.6 : 1) * (w.sedzia?.styl === "surowy" ? 1.3 : w.sedzia?.styl === "łagodny" ? 0.75 : 1);
  const baza = mk.poziom <= 2 ? 0.07 : mk.poziom <= 4 ? 0.09 : 0.11;
  // mecz obejrzany na żywo — decyduje to, co pokazał sędzia (engine/realizmMeczu); inaczej los jak dotąd
  const zBoiska = kartkiSztabuZMeczu(s, w)?.filter((k) => k.klubId === s.mojKlub && k.kto === "trener" && k.typ !== "upomnienie");
  const live = zBoiska ? (zBoiska.some((k) => k.typ === "czerwona") ? "czerwona" : zBoiska.length ? "zolta" : null) : undefined;
  const powLive = zBoiska?.find((k) => k.typ === live)?.powod;
  const dwieZolte = !!zBoiska?.find((k) => k.typ === "czerwona")?.dwieZolte;
  if (live === "czerwona" || (live === undefined && los.szansa(0.009 * emocje))) {
    const pow = powLive ?? los.z(powodyNaSzczebel(s, mk.poziom, POWODY_TRENERA_C)); const ciezkie = /obraźliwe|niesportowe/.test(pow);
    // łatka 1.17 — RD art. 62 / 621: po dwóch żółtych 1 mecz, samoistna czerwona 2 mecze, ciężkie przewinienie min. 3, wobec sędziego min. 5
    const rodzaj: WykluczenieSztabu = dwieZolte || /drugie napomnienie/.test(pow) ? "dwie_zolte" : ciezkie ? (/sędzi/.test(pow) ? "wobec_sedziego" : "ciezkie") : "samoistna";
    const wym = wymiarKarySztabu(rodzaj) + (ciezkie ? los.int(0, 1) : 0); const kwota = ciezkie ? zaokr(skalaKar(mk.poziom) * 0.1) : 0;
    D.trener.zakaz += wym; D.trener.odKolejki = r; if (kwota) mk.kasa -= kwota;
    const o = dodaj(c, { organ: c.org.kod, podmiot: "trener", klubId: mk.id, osoba: "trener pierwszej drużyny", moje: true, pewne: !ciezkie, wymiar: wym, kwota: kwota || undefined,
      tresc: `zakaz prowadzenia drużyny z ławki przez ${meczeMian(wym)} — wydalenie: ${pow}${kwota ? `; kara pieniężna ${zl(kwota)}` : ""}`,
      podstawa: "Regulamin Dyscyplinarny PZPN — wykluczenie osoby uprawnionej do przebywania na ławce rezerwowych" });
    if (ciezkie) o.odwolanie = { status: "mozliwe", termin: r + 1, oplata: KAUCJA_PZPN.osoba }; // 2.1.21: trener — osoba fizyczna, RD art. 145 § 1 pkt 5
    out.push(`🟥 Sędzia wyrzucił Cię z ławki (${pow}). ${c.org.nazwa}: zakaz ławki na ${meczeMian(wym)} — najbliższy mecz oglądasz z trybun, na ławce asystent.`);
  } else if (live === "zolta" || (live === undefined && los.szansa(baza * emocje))) {
    D.trener.zolte++;
    const pauza = pauzaSztabuZaZolte(mk.poziom) ? PAUZA_ZA_NAPOMNIENIA.pauza(D.trener.zolte) : 0; // RD art. 62 § 4: w ZPN bez automatycznej pauzy sztabu
    const pow = powLive ?? los.z(powodyNaSzczebel(s, mk.poziom, POWODY_TRENERA_Z));
    if (pauza) {
      D.trener.zakaz += pauza; D.trener.odKolejki = r;
      dodaj(c, { organ: c.org.kod, podmiot: "trener", klubId: mk.id, osoba: "trener pierwszej drużyny", moje: true, pewne: true, wymiar: pauza,
        tresc: `zakaz prowadzenia drużyny z ławki przez ${meczeMian(pauza)} — ${D.trener.zolte}. napomnienie w sezonie`,
        podstawa: `${PODSTAWA_ZOLTE} (osoby uprawnione do przebywania na ławce rezerwowych)` });
      out.push(`🟨 Żółta kartka dla Ciebie (${pow}) — to ${D.trener.zolte}. napomnienie w sezonie. Najbliższy mecz poprowadzisz z trybun.`);
    } else out.push(`🟨 Sędzia pokazał Ci żółtą kartkę (${pow}) — ${D.trener.zolte}. napomnienie w sezonie${D.trener.zolte % 4 === 3 && pauzaSztabuZaZolte(mk.poziom) ? "; kolejne oznacza mecz na trybunach" : ""}.`);
  }
  return out;
}

// ——— 3. Weryfikacja zawodów: walkowery, nieuprawniony zawodnik, niestawienie się ———
function walkowery(c: Ctx): string[] {
  const { s, D, liga, r } = c; const out: string[] = [];
  const zrobione = new Set(D.orzeczenia.filter((o) => o.organ === "WG").map((o) => o.osobaId ?? ""));
  for (const kol of [r - 1, r]) {
    if (kol < 0) continue;
    const msgs = s.wiadomosci.filter((m) => m.sezon === s.sezon && m.kolejka === kol).map((m) => m.tekst);
    for (const w of liga.wyniki[kol] ?? []) {
      if (!w.walkower || w.anulowany) continue;
      const klucz = `wo:${s.sezon}:${kol}:${w.dom}:${w.gosc}`;
      if (zrobione.has(klucz) || c.nowe.some((o) => o.osobaId === klucz)) continue;
      const winnyId = w.gd < w.gg ? w.dom : w.gosc; const winny = s.kluby[winnyId]; const inny = s.kluby[winnyId === w.dom ? w.gosc : w.dom];
      if (!winny || !inny) continue;
      const moj = w.dom === s.mojKlub || w.gosc === s.mojKlub;
      const wynik = `${s.kluby[w.dom]?.nazwa} – ${s.kluby[w.gosc]?.nazwa}`;
      let powod = "zawody zweryfikowane jako walkower"; let kwota = 0; let pewne = true; let podstawa = `regulamin rozgrywek ${c.org.kod === "WD" ? zwiazekGracza(s).dop : "PZPN"}`; let pkt = 0;
      const niestaw = msgs.find((t) => t.includes("nie przyjechał") && t.includes(winny.nazwa));
      const wycof = winny.wycofany || msgs.some((t) => t.includes(winny.nazwa) && /wycofał się/.test(t));
      const mojPow = moj ? msgs.find((t) => /^Walkower/.test(t)) : undefined;
      if (niestaw) {
        const n = (D.niestawienia[winnyId] = (D.niestawienia[winnyId] ?? 0) + 1);
        const k = karaNiestawienia(c.kodZpn, c.typ, winny.poziom);
        kwota = k.kwota * n; pewne = k.pewne && n === 1;
        winny.kasa -= Math.max(0, kwota - 500); // engine/realia.ts pobrało już grzywnę ~500 zł
        powod = `niestawienie się drużyny ${winny.nazwa} na zawody${n > 1 ? ` (${n}. raz w sezonie — kara podwyższona)` : ""}`;
        if (n >= 3 && generowany(winny) && winnyId !== s.mojKlub) { pkt = odjeciePunktow(3); winny.karaPunktowa = (winny.karaPunktowa ?? 0) + pkt; pewne = ODJECIE_PUNKTOW.pewne; }
      } else if (wycof) {
        powod = "drużyna wycofana z rozgrywek w rundzie wiosennej";
      } else if (mojPow) {
        powod = mojPow.replace(/^Walkower [0-9]:[0-9]\s*(dla Was|przeciw Wam)?\s*—\s*/, "").replace(/\.$/, "");
        if (/nieuprawnion|zawieszon|karty zgłoszeniowej|protokole/i.test(mojPow)) {
          kwota = zaokr(skalaKar(winny.poziom) * 0.25); winny.kasa -= kwota; podstawa = "Regulamin Dyscyplinarny PZPN — wystawienie zawodnika nieuprawnionego"; // NIEUPRAWNIONY.zrodlo
          powod = winnyId === s.mojKlub ? powod : "udział w zawodach zawodnika nieuprawnionego";
        }
      }
      const o = dodaj(c, { organ: "WG", podmiot: "klub", klubId: winnyId, osobaId: klucz, osoba: winny.nazwa, moje: moj, pewne, kwota: kwota || undefined, pkt: pkt || undefined,
        tresc: `zweryfikować zawody ${wynik} (kolejka ${kol + 1}) jako walkower ${w.gd}:${w.gg} — ${powod}${kwota ? `; kara pieniężna ${zl(kwota)}` : ""}${pkt ? `; odjęcie ${pkt} pkt` : ""}`,
        podstawa });
      if (moj && winnyId === s.mojKlub && kwota) o.odwolanie = { status: "mozliwe", termin: r + 1, oplata: oplataOdwolania(winny.poziom).kwota };
      if (pkt) out.push(`📋 ${c.org.wydzialGier}: ${winny.nazwa} po raz ${D.niestawienia[winnyId]}. nie stawił się na mecz — walkower, ${zl(kwota)} kary i odjęte ${pkt} pkt.`);
    }
  }
  return out;
}

// ——— 4. Protesty klubów AI (Wydział Gier → Komisja Odwoławcza) ———
const POWODY_PROTESTU = [
  "udział zawodnika pauzującego za napomnienia", "udział zawodnika bez ważnego potwierdzenia uprawnień w Extranecie",
  "udział zawodnika bez aktualnych badań lekarskich", "wpisanie do protokołu zawodnika pod nazwiskiem innej osoby",
  "przekroczenie limitu zawodników spoza UE na boisku", "brak wymaganego młodzieżowca przez część meczu",
];
function protesty(c: Ctx): string[] {
  const { s, D, liga, r } = c; const out: string[] = []; const li = s.ligi.indexOf(liga);
  for (const p of D.protesty) {
    if (p.status !== "rozpatrywany" || p.decyzja > r || p.sezon !== s.sezon) continue;
    const los = new Los("dyscyplina-protest", p.id, p.etap);
    const w = s.ligi[p.liga]?.wyniki[p.kolejka]?.find((x) => (x.dom === p.skarzacy && x.gosc === p.obwiniony) || (x.dom === p.obwiniony && x.gosc === p.skarzacy));
    const sk = s.kluby[p.skarzacy], ob = s.kluby[p.obwiniony]; if (!w || !sk || !ob) { p.status = "oddalony"; continue; }
    const organ: KodOrganu = p.etap === "KO" ? "KO" : "WG";
    const uwzgl = p.zasadny && los.szansa(p.etap === "KO" ? 0.7 : 0.8);
    const przed = `${w.gd}:${w.gg}`;
    if (uwzgl) {
      p.status = "uwzgledniony";
      if (w.dom === p.skarzacy) { w.gd = 3; w.gg = 0; } else { w.gd = 0; w.gg = 3; }
      w.walkower = true;
      const kwota = zaokr(skalaKar(ob.poziom) * 0.25); ob.kasa -= kwota;
      dodaj(c, { organ, podmiot: "klub", klubId: ob.id, osobaId: `wo:${s.sezon}:${p.kolejka}:${w.dom}:${w.gosc}`, osoba: ob.nazwa, moje: false, pewne: NIEUPRAWNIONY.pewne, kwota,
        tresc: `${organ === "KO" ? "uchylić uchwałę Wydziału Gier i " : ""}uwzględnić protest ${sk.nazwa}: ${p.powod} — zawody ${s.kluby[w.dom]?.nazwa} – ${s.kluby[w.gosc]?.nazwa} (${przed}) zweryfikować jako walkower ${w.gd}:${w.gg}; kara pieniężna ${zl(kwota)} dla ${dopKlubu(ob.nazwa)}; opłata protestowa zwrócona`,
        podstawa: "Regulamin Dyscyplinarny PZPN — wystawienie zawodnika nieuprawnionego; regulamin rozgrywek" }); // NIEUPRAWNIONY.zrodlo
      out.push(`📋 ${organ === "KO" ? c.org.odwolawczy : c.org.wydzialGier}: protest ${sk.nazwa} UWZGLĘDNIONY — mecz ${zKlubem(ob.nazwa)} (${przed}) zweryfikowany jako walkower ${w.dom === p.skarzacy ? "3:0" : "0:3"}. Tabela się zmienia.`);
    } else {
      const odwola = p.etap === "WG" && p.zasadny && los.szansa(0.55);
      dodaj(c, { organ, podmiot: "klub", klubId: sk.id, osoba: sk.nazwa, moje: false, pewne: true,
        tresc: `${organ === "KO" ? "utrzymać w mocy uchwałę Wydziału Gier — odwołanie" : "oddalić protest"} ${sk.nazwa} dotyczący zawodów ${zKlubem(ob.nazwa)} (${przed}): ${los.z(["zawodnik był uprawniony do gry", "brak wystarczających dowodów", "protest wniesiony z uchybieniem terminu", "zarzut nie potwierdził się w Extranecie"])}; opłata ${organ === "KO" ? "od odwołania" : "protestowa"} przepada`,
        podstawa: "regulamin rozgrywek — tryb protestów" });
      if (odwola) { p.etap = "KO"; p.decyzja = r + 1; out.push(`📋 ${c.org.wydzialGier} oddalił protest ${sk.nazwa} w sprawie meczu ${zKlubem(ob.nazwa)} — klub zapowiada odwołanie do ${c.org.odwolawczyDop}.`); continue; }
      p.status = "oddalony";
    }
  }
  D.protesty = D.protesty.filter((p) => p.sezon === s.sezon).slice(-12);
  // nowy protest w lidze (mecze AI–AI; obwiniony — wyłącznie klub generowany)
  const typ = c.typ; const pr = typ === "A" || typ === "B" || typ === "C" ? 0.07 : typ === "OKR" || typ === "V" ? 0.05 : typ === "IV" ? 0.03 : 0.015;
  const los = new Los("dyscyplina-nowy-protest", (s as { trenerDna?: number }).trenerDna, s.sezon, r, li);
  if (los.szansa(pr)) {
    const kand = (liga.wyniki[r] ?? []).filter((w) => !w.walkower && w.dom !== s.mojKlub && w.gosc !== s.mojKlub).flatMap((w) => {
      const x: { sk: string; ob: string }[] = [];
      if (w.gd <= w.gg && generowany(s.kluby[w.gosc])) x.push({ sk: w.dom, ob: w.gosc });
      if (w.gg <= w.gd && generowany(s.kluby[w.dom])) x.push({ sk: w.gosc, ob: w.dom });
      return x;
    });
    if (kand.length) {
      const k = los.z(kand); const sk = s.kluby[k.sk], ob = s.kluby[k.ob];
      const p: ProtestAI = { id: `pai_${s.sezon}_${r}_${k.sk}`, sezon: s.sezon, kolejka: r, liga: li, skarzacy: k.sk, obwiniony: k.ob, powod: los.z(POWODY_PROTESTU), zasadny: los.szansa(0.5), decyzja: r + 1, etap: "WG", status: "rozpatrywany" };
      D.protesty.push(p);
      out.push(`📨 ${sk.nazwa} ${czKlubu(sk.nazwa, "złożył", "złożyli")} protest do ${c.org.wydzialGierDop} po meczu ${zKlubem(ob.nazwa)}: „${p.powod}”. Decyzja na najbliższym posiedzeniu.`);
    }
  }
  return out;
}

// ——— 5. Kibice (mecz gracza): formalne uchwały do kar z bezpieczenstwo.ts + recydywa ———
const OPIS_INC: Record<string, string> = { dyskryminacja: "prezentowanie treści o charakterze dyskryminacyjnym (transparent, okrzyki)", race: "użycie środków pirotechnicznych", przedmioty: "rzucanie przedmiotów na pole gry", wtargniecie: "wtargnięcie widza na pole gry", bojka: "naruszenie porządku na trybunach (bójka)", transparent: "eksponowanie transparentu o treści obraźliwej" };
function kibice(c: Ctx, w: Wynik | undefined): string[] {
  const { s, D } = c; const out: string[] = []; const mk = s.kluby[s.mojKlub]; if (!w || !mk) return out;
  const msgs = s.wiadomosci.filter((m) => m.sezon === s.sezon && m.kolejka === c.r).map((m) => m.tekst);
  const kara = (t: string) => { const m = t.match(/Kara dla ([^:]+?):\s*([\d\s .]+)\s*zł/); return m ? { kto: m[1], kwota: Number(m[2].replace(/[^\d]/g, "")) } : null; };
  const dom = w.dom === s.mojKlub;
  const inc = dom && s.ostatnieZabezpieczenie?.rywal === s.kluby[w.gosc]?.nazwa ? s.ostatnieZabezpieczenie.incydenty.filter((i) => i.typ !== "oprawa") : [];
  const wyjazd = !dom ? msgs.filter((t) => t.startsWith("🚨 Na wyjeździe")) : [];
  if (!inc.length && !wyjazd.length) return out;
  const kary = msgs.filter((t) => t.startsWith("🚨")).map(kara).filter(Boolean) as { kto: string; kwota: number }[];
  for (const i of inc) {
    const k = kary.find((x) => x.kto.startsWith("naszego") || x.kto.startsWith(mk.nazwa));
    dodaj(c, { organ: c.org.kod, podmiot: "kibice", klubId: i.sektor === "gospodarzy" ? mk.id : w.gosc, osoba: i.sektor === "gospodarzy" ? "kibice gospodarzy" : "kibice gości", moje: i.sektor === "gospodarzy", pewne: true, kwota: k?.kwota,
      tresc: `kara pieniężna${k ? ` ${zl(k.kwota)}` : ""} za ${OPIS_INC[i.dyskryminacja ? "dyskryminacja" : i.typ] ?? "zachowanie kibiców"} (${i.min}. min, sektor ${i.sektor === "gospodarzy" ? "gospodarzy" : "gości"})${i.opanowany ? "" : "; organizator nie zapewnił skutecznej reakcji służb porządkowych"}`,
      podstawa: i.dyskryminacja ? "Regulamin Dyscyplinarny PZPN — zachowania dyskryminacyjne (kara dla klubu nie niższa niż 5 000 zł); sprawozdanie delegata" : "Regulamin Dyscyplinarny PZPN — odpowiedzialność klubu za zachowanie kibiców; sprawozdanie delegata" });
  }
  for (const t of wyjazd) { const k = kara(t); dodaj(c, { organ: c.org.kod, podmiot: "kibice", klubId: mk.id, osoba: "kibice gości (Wasi)", moje: true, pewne: true, kwota: k?.kwota, tresc: `kara pieniężna${k ? ` ${zl(k.kwota)}` : ""} za zachowanie kibiców drużyny gości na meczu wyjazdowym`, podstawa: "Regulamin Dyscyplinarny PZPN — odpowiedzialność klubu za zachowanie kibiców" }); }
  for (const sd of ["gospodarzy", "gosci"] as const) { // 2.1.21 (P27): sankcje po meczu za dyskryminację — RD art. 67 § 1–2 (dyscyplinaRealia/dyskryminacja)
    if (!inc.some((i) => i.dyskryminacja && i.sektor === sd)) continue;
    const kid = sd === "gospodarzy" ? mk.id : w.gosc; const kk = s.kluby[kid]; if (!kk) continue;
    const x = sankcjaDyskryminacjiPzpn(s, kid); const moj = kid === s.mojKlub;
    if (x.n < 2) continue;
    if (!moj && !generowany(kk)) continue; // realnym klubom nie przypisujemy kar punktowych (jak w walkowerach)
    kk.karaPunktowa = (kk.karaPunktowa ?? 0) + x.pkt;
    if (moj && x.bezPublicznosci) s.zakazTrybun = Math.max(s.zakazTrybun ?? 0, 1);
    dodaj(c, { organ: c.org.kod, podmiot: "klub", klubId: kid, osoba: kk.nazwa, moje: moj, pewne: x.pewne, wymiar: moj && x.bezPublicznosci ? 1 : undefined,
      tresc: `zachowania dyskryminacyjne kibiców: ${x.tresc}`, podstawa: x.zrodlo });
    if (moj) out.push(`⚖️ ${c.org.nazwa}: ${x.n}. mecz z zachowaniami dyskryminacyjnymi naszych kibiców — ${x.pkt} pkt ujemne${x.bezPublicznosci ? " i najbliższy mecz u siebie bez publiczności" : ""}.`);
  }
  const nasze = inc.some((i) => i.sektor === "gospodarzy") || wyjazd.length > 0;
  if (!nasze) return out;
  const n = ++D.incydentyKolejek;
  if (n === 2 && dom) {
    const sk = (mk.sankcje ??= {}); sk.trybunaZamknieta = Math.max(sk.trybunaZamknieta ?? 0, 1);
    dodaj(c, { organ: c.org.kod, podmiot: "klub", klubId: mk.id, osoba: mk.nazwa, moje: true, pewne: false, wymiar: 1, tresc: "zakaz udziału kibiców gospodarzy w najbliższym meczu (zamknięta trybuna z gniazdem dopingu) — powtórne naruszenie porządku w sezonie", podstawa: KARY_KLUBOWE.zrodlo.split(" — ")[0] + " — kary zasadnicze dla klubów (próg recydywy: przyjęty w grze)" });
    out.push(`⚖️ ${c.org.nazwa}: drugi mecz z incydentami kibiców w sezonie — najbliższy mecz u siebie z zamkniętą trybuną gospodarzy.`);
  } else if (n >= 3 && dom) {
    s.zakazTrybun = Math.max(s.zakazTrybun ?? 0, 1);
    const kw = zaokr(skalaKar(mk.poziom) * 0.5); mk.kasa -= kw;
    dodaj(c, { organ: c.org.kod, podmiot: "klub", klubId: mk.id, osoba: mk.nazwa, moje: true, pewne: false, wymiar: 1, kwota: kw, tresc: `rozegranie najbliższego meczu w roli gospodarza bez udziału publiczności i kara pieniężna ${zl(kw)} — kolejne (${n}.) naruszenie porządku w sezonie`, podstawa: KARY_KLUBOWE.zrodlo.split(" — ")[0] + " — kary zasadnicze dla klubów (próg recydywy: przyjęty w grze)" }).odwolanie = { status: "mozliwe", termin: c.r + 1, oplata: oplataOdwolania(mk.poziom).kwota };
    out.push(`⚖️ ${c.org.nazwa}: ${n}. mecz z incydentami kibiców w sezonie — najbliższy mecz u siebie BEZ PUBLICZNOŚCI i ${zl(kw)} kary.`);
  }
  return out;
}

// ——— 6. Odwołania gracza (Komisja Odwoławcza) ———
/** Gracz wnosi odwołanie od uchwały (opłata; decyzja na najbliższym posiedzeniu, kara wykonywana w tym czasie). */
export function zlozOdwolanie(s: StanGry, id: string): string {
  const D = stanDyscypliny(s); const o = D.orzeczenia.find((x) => x.id === id); const mk = s.kluby[s.mojKlub];
  if (!o?.odwolanie || o.odwolanie.status !== "mozliwe") return "Od tej uchwały nie można już wnieść odwołania.";
  if (s.kolejka > o.odwolanie.termin) { o.odwolanie.status = "prawomocne"; return `Minął termin ${TERMIN_ODWOLANIA.dni} dni na odwołanie — uchwała jest prawomocna.`; }
  return wniesOdwolanie(s, o, "gracz");
}
/** 2.1.21 (P26): wniesienie odwołania — RD PZPN art. 144 § 5–6: za pośrednictwem organu I instancji; wstrzymuje wykonanie
 *  kary, chyba że orzeczenie ma rygor natychmiastowej wykonalności (art. 141; kary za bezpieczeństwo na obiekcie — z mocy
 *  § 2, poza walkowerem i karą pieniężną). Pauza „z automatu” za wykluczenie (art. 58) biegnie niezależnie od odwołania. */
function wniesOdwolanie(s: StanGry, o: Orzeczenie, decydent: "gracz" | "klub"): string {
  const od = o.odwolanie!; const k = s.kluby[o.klubId] ?? s.kluby[s.mojKlub];
  k.kasa -= od.oplata; od.status = "zlozone"; od.decyzja = s.kolejka; od.decydent = decydent;
  const org = organyLigi(s, k.poziom, s.ligi[k.poziom - 1]?.nazwa);
  od.rygor ??= o.podmiot === "klub" && /publiczności|kibic|pirotechn|bezpiecze/i.test(o.tresc) && !/walkower/.test(o.tresc);
  let wstrz = "";
  if (!od.rygor) {
    const z = o.osobaId ? s.zawodnicy[o.osobaId] : undefined;
    const czesc = Math.max(0, (o.wymiar ?? 0) - (o.podmiot === "zawodnik" ? 1 : 0));
    if (o.podmiot === "zawodnik" && z && czesc > 0) { const x = Math.min(czesc, z.zawieszenie); if (x > 0) { z.zawieszenie -= x; od.wstrzymane = x; wstrz = ` Wykonanie kary wstrzymane do decyzji (${meczeMian(x)} ponad pauzę automatyczną) — RD art. 144 § 6.`; } }
    else if (o.podmiot === "trener" && (o.wymiar ?? 0) > 0) { const D = stanDyscypliny(s); const x = Math.min(o.wymiar ?? 0, D.trener.zakaz); if (x > 0) { D.trener.zakaz -= x; od.wstrzymane = x; wstrz = ` Wykonanie zakazu ławki wstrzymane do decyzji — RD art. 144 § 6.`; } }
  }
  const kto = decydent === "klub" ? `Zarząd klubu ${k.nazwa} wnosi odwołanie` : "📨 Odwołanie wniesione";
  return `${decydent === "klub" ? "📨 " : ""}${kto} do ${org.odwolawczyDop} za pośrednictwem organu I instancji (kaucja ${zl(od.oplata)}, zwrot tylko przy uwzględnieniu w całości).${od.rygor ? " Orzeczenie ma rygor natychmiastowej wykonalności — kara jest wykonywana mimo odwołania (RD art. 141)." : wstrz || " Wniesienie odwołania wstrzymuje wykonanie kary (RD art. 144 § 6)."} Decyzja na najbliższym posiedzeniu.`;
}
/** Kariera zawodnika: o odwołaniu decyduje klub (AI) — reguła: odwołanie od kar komisji ≥ 2 mecze albo kary pieniężnej
 *  ≥ 30% skali kar szczebla, jeśli stać klub na kaucję. Ta sama reguła dla każdej kariery prowadzonej przez AI. */
export function decyzjaKlubuOOdwolaniu(s: StanGry, o: Orzeczenie): boolean {
  const k = s.kluby[o.klubId]; if (!k || !o.odwolanie || o.odwolanie.status !== "mozliwe") return false;
  return ((o.wymiar ?? 0) >= 2 || (o.kwota ?? 0) >= skalaKar(k.poziom) * 0.3) && k.kasa > o.odwolanie.oplata * 4;
}

function odwolania(c: Ctx): string[] {
  const { s, D, r } = c; const out: string[] = []; const mk = s.kluby[s.mojKlub];
  for (const o of D.orzeczenia) {
    const od = o.odwolanie; if (!od) continue;
    if (od.status === "mozliwe" && s.karieraZawodnika && r <= od.termin && decyzjaKlubuOOdwolaniu(s, o)) out.push(wniesOdwolanie(s, o, "klub")); // 2.1.21 (P26): w karierze zawodnika decyduje klub
    if (od.status === "mozliwe" && r > od.termin) { od.status = "prawomocne"; continue; }
    if (od.status !== "zlozone" || (od.decyzja ?? 0) > r) continue;
    const los = new Los("dyscyplina-ko", o.id);
    const ciezka = (o.wymiar ?? 0) >= 3 || (o.kwota ?? 0) >= skalaKar(mk.poziom) * 0.3;
    const x = los.f();
    const wynik = x < 0.06 ? "uchylone" : x < (ciezka ? 0.42 : 0.26) ? "zlagodzone" : "utrzymane";
    od.status = wynik;
    { // 2.1.21 (P26): koniec wstrzymania — utrzymana albo złagodzona kara wraca do wykonania (bez podwyższenia: art. 146 § 2)
      const w = od.wstrzymane ?? 0; od.wstrzymane = 0;
      if (w > 0 && wynik !== "uchylone") { const z = o.osobaId ? s.zawodnicy[o.osobaId] : undefined; if (o.podmiot === "zawodnik" && z) z.zawieszenie += w; else if (o.podmiot === "trener") D.trener.zakaz += w; }
    }
    { const os = skladOrganu(s, D, `${zwiazekGracza(s).kod}:KO:${c.org.kod}`); od.sklad = `${imieINazwisko(os[0])} (przewodnicząc${os[0].plec === "K" ? "a" : "y"}), ${imieINazwisko(os[1])}, ${imieINazwisko(os[2])}`; }
    let opis = "";
    if (wynik !== "utrzymane") {
      const z = o.osobaId ? s.zawodnicy[o.osobaId] : undefined;
      const red = wynik === "uchylone" ? (o.wymiar ?? 0) : Math.max(1, Math.round((o.wymiar ?? 0) * 0.3));
      if (o.podmiot === "zawodnik" && z && o.wymiar) { const zdejm = Math.min(z.zawieszenie, red); z.zawieszenie -= zdejm; opis = zdejm ? `pauza krótsza o ${meczeMian(zdejm)}` : "kara była już odbyta — zmiana w ewidencji"; }
      else if (o.podmiot === "trener" && o.wymiar) { const zdejm = Math.min(D.trener.zakaz, red); D.trener.zakaz -= zdejm; opis = zdejm ? `zakaz ławki krótszy o ${meczeMian(zdejm)}` : "kara była już odbyta"; }
      if (o.kwota) { const zwrot = wynik === "uchylone" ? o.kwota : Math.round(o.kwota * 0.5 / 50) * 50; mk.kasa += zwrot; opis += `${opis ? ", " : ""}zwrot ${zl(zwrot)}`; }
      if (o.podmiot === "klub" && /bez udziału publiczności/.test(o.tresc) && wynik === "uchylone") s.zakazTrybun = Math.max(0, (s.zakazTrybun ?? 0) - 1);
      if (wynik === "uchylone") { mk.kasa += od.oplata; opis += `${opis ? ", " : ""}zwrot opłaty`; }
    }
    od.uzasadnienie = wynik === "utrzymane" ? los.z(["materiał dowodowy (protokół sędziego, sprawozdanie delegata) nie budzi wątpliwości", "wymiar kary odpowiada stopniowi zawinienia", "zarzuty odwołania nie podważają ustaleń organu I instancji"])
      : wynik === "zlagodzone" ? los.z(["zapis wideo częściowo potwierdza wersję klubu", "uwzględniono dotychczasową nienaganną postawę ukaranego", "organ I instancji nie wziął pod uwagę okoliczności łagodzących"])
      : los.z(["zapis wideo wykazał, że przewinienia nie popełnił ukarany", "istotne uchybienia proceduralne w postępowaniu I instancji"]);
    dodaj(c, { organ: "KO", podmiot: o.podmiot, klubId: o.klubId, osobaId: o.osobaId, osoba: o.osoba, moje: true, pewne: true,
      tresc: `w sprawie ${o.nrUchwaly.replace("Uchwała", "uchwały")}: ${wynik === "utrzymane" ? "utrzymać w mocy zaskarżoną uchwałę" : wynik === "zlagodzone" ? `zmienić zaskarżoną uchwałę i złagodzić karę (${opis})` : `uchylić zaskarżoną uchwałę (${opis})`} — ${od.uzasadnienie}`,
      podstawa: `RD PZPN art. 146 § 1 (orzeczenie II instancji; skład orzekający: ${od.sklad}); uzasadnienie z urzędu w 30 dni — art. 147: ${wynik === "utrzymane" ? "zarzuty odwołania nie zostały uwzględnione" : "wskazano powody zmiany orzeczenia I instancji"}; orzeczenie ostateczne` });
    out.push(`⚖️ ${c.org.odwolawczy} (${o.osoba}): ${wynik === "utrzymane" ? "odwołanie oddalone — kara utrzymana" : wynik === "zlagodzone" ? `kara złagodzona — ${opis}` : `uchwała uchylona — ${opis}`}. Orzeczenie jest ostateczne.`);
  }
  return out;
}

// ——— 7. Komunikaty ———
function komunikaty(c: Ctx): string[] {
  const { s, D, liga, r } = c; const out: string[] = [];
  const grupy = new Map<KodOrganu, Orzeczenie[]>();
  for (const o of c.nowe) grupy.set(o.organ, [...(grupy.get(o.organ) ?? []), o]);
  const rJ = rokJesieni(s.sezon);
  for (const [organ, lista] of grupy) {
    const los = new Los("dyscyplina-komunikat", s.sezon, r, organ);
    const nk = (D.nrKomunikatow[organ] = (D.nrKomunikatow[organ] ?? 0) + 1 + (los.szansa(0.15) ? 1 : 0));
    const data = dataPosiedzenia(s, liga, r, organ === "KO" ? 6 : organ === "WG" ? 2 : 3);
    const nazwa = organ === "KO" ? c.org.odwolawczy : organ === "WG" ? c.org.wydzialGier : c.org.nazwa;
    const dop = organ === "KO" ? c.org.odwolawczyDop : organ === "WG" ? c.org.wydzialGierDop : c.org.dop;
    const osoby = skladOrganu(s, D, `${zwiazekGracza(s).kod}:${organ}:${c.org.kod}`);
    const kom: Komunikat = {
      id: `kom_${s.sezon}_${r}_${organ}`, sezon: s.sezon, kolejka: r, organ, nazwaOrganu: nazwa, dopOrganu: dop, nr: `Komunikat nr ${nk}/${rJ}/${rJ + 1}`, data: fmt(data),
      sklad: [`przewodnicząc${osoby[0].plec === "K" ? "a" : "y"}: ${imieINazwisko(osoby[0])}`, `członkowie: ${imieINazwisko(osoby[1])}, ${imieINazwisko(osoby[2])}`],
      orzeczenia: lista.map((o) => o.id),
      pouczenie: organ === "KO" ? "Orzeczenia Komisji Odwoławczej są ostateczne w toku postępowania związkowego."
        : `Od uchwał przysługuje odwołanie do ${c.org.odwolawczyDop} w terminie ${TERMIN_ODWOLANIA.dni} dni od dnia doręczenia, za pośrednictwem ${dop}, po wniesieniu kaucji ${zl(oplataOdwolania(s.kluby[s.mojKlub]?.poziom ?? 9).kwota)} (zwrot przy uwzględnieniu odwołania w całości). Wniesienie odwołania wstrzymuje wykonanie kary, chyba że uchwała ma rygor natychmiastowej wykonalności; pauza za wykluczenie z gry biegnie z automatu.${organ !== "WG" ? " Dyskwalifikacje za napomnienia biegną od najbliższego meczu mistrzowskiego." : ""}`,
    };
    D.komunikaty.unshift(kom);
    const moje = lista.filter((o) => o.moje);
    if (!moje.length || organ === "KO") continue; // decyzje KO — osobna, krótka wiadomość (odwolania)
    const opis = moje.slice(0, 3).map((o) => `${o.podmiot === "zawodnik" ? `${o.osoba}` : o.podmiot === "trener" ? "trener" : o.osoba}: ${o.tresc.split(";")[0]}`).join(" · ");
    const reszta = lista.length - moje.length;
    const odw = moje.some((o) => o.odwolanie?.status === "mozliwe");
    out.push(`📜 ${kom.nr} ${dop} z ${kom.data} — ${opis}${moje.length > 3 ? ` (+${moje.length - 3})` : ""}${reszta > 0 ? `. Pozostałe uchwały w lidze: ${reszta}` : ""}.${odw ? ` Odwołanie: ${TERMIN_ODWOLANIA.dni} dni (Więcej → Wydział Dyscypliny).` : ""}`);
  }
  D.komunikaty = D.komunikaty.slice(0, LIMIT_KOM);
  return out;
}

/**
 * Co kolejkę (po meczach, przed s.kolejka++): wołać z sezon.ts po tydzienWydzialu(s).
 * Zwraca wiadomości do skrzynki (zwięzłe; pełne komunikaty — w panelu Wydział Dyscypliny).
 */
export function tydzienDyscypliny(s: StanGry, r: number): string[] {
  const mk = s.kluby[s.mojKlub]; if (!mk || s.zwolniony) return [];
  const D = stanDyscypliny(s);
  if (D.sezon !== s.sezon) { // nowy sezon: kartki wyzerowane w sezon.ts — pauzy przechodzą
    D.sezon = s.sezon; D.nrKomunikatow = {}; D.trener.zolte = 0; D.niestawienia = {}; D.incydentyKolejek = 0;
    zatrzyjKary(D, s.sezon); // łatka 1.17: RD art. 167 — zatarcie po 3 latach (bez kar za korupcję)
  }
  const znak = s.sezon * 1000 + r; if (D.ostatnio === znak) return []; D.ostatnio = znak;
  const liga = mojaLigaD(s); if (!liga) return [];
  const org = organyLigi(s, liga.poziom, liga.nazwa);
  const data = dataPosiedzenia(s, liga, r, 3);
  const c: Ctx = { s, D, liga, r, org, typ: typMojejLigi(s), kodZpn: zwiazekGracza(s).kod, los: new Los("dyscyplina-numery", (s as { trenerDna?: number }).trenerDna, s.sezon, r), nowe: [], rok: data.getFullYear() };
  const w = (liga.wyniki[r] ?? []).find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub);
  const out: string[] = [];
  out.push(...odwolania(c));
  zawodnicy(c, w);
  out.push(...trener(c, w));
  out.push(...walkowery(c));
  out.push(...protesty(c));
  out.push(...kibice(c, w));
  D.orzeczenia = [...c.nowe.slice().reverse(), ...D.orzeczenia].slice(0, LIMIT_ORZ);
  out.push(...komunikaty(c));
  return out;
}

/** Orzeczenia z komunikatu (UI). */
export const orzeczeniaKomunikatu = (s: StanGry, k: Komunikat): Orzeczenie[] => { const D = stanDyscypliny(s); return k.orzeczenia.map((id) => D.orzeczenia.find((o) => o.id === id)).filter(Boolean) as Orzeczenie[]; };

/** Pełny tekst komunikatu (jak na stronie związku): nagłówek, skład, uchwały, pouczenie. */
export function tekstKomunikatu(s: StanGry, k: Komunikat): string {
  const lin = [`${k.nr} ${k.dopOrganu ?? k.nazwaOrganu} z dnia ${k.data} r.`, `Skład orzekający — ${k.sklad.join("; ")}.`];
  for (const o of orzeczeniaKomunikatu(s, k)) {
    const kl = s.kluby[o.klubId]?.nazwa ?? "";
    const kto = o.podmiot === "zawodnik" ? `zawodnik ${o.osoba} (${kl})` : o.podmiot === "trener" ? `trener ${kl ? dopKlubu(kl) : ""}` : o.podmiot === "kibice" ? `${kl} — ${o.osoba}` : `${o.osoba}`;
    lin.push(`${o.nrUchwaly} — ${kto}: ${o.tresc}. Podstawa: ${o.podstawa}.${o.odwolanie ? ` [odwołanie: ${o.odwolanie.status}]` : ""}`);
  }
  if (k.pouczenie) lin.push(`Pouczenie: ${k.pouczenie}`);
  return lin.join("\n");
}

/** Orzeczenie spoza przebiegu kolejki (engine/uczciwoscRozgrywek: korupcja, match-fixing, zakłady) — trafia do rejestru
 *  uchwał (Wydział Dyscypliny w grze), z numerem uchwały organu. Hak dla innych modułów; nic nie odejmuje — skutki nakłada wołający. */
export function orzeczenieSpecjalne(s: StanGry, o: Omit<Orzeczenie, "id" | "sezon" | "kolejka" | "nrUchwaly">): Orzeczenie {
  const D = stanDyscypliny(s);
  const los = new Los("dyscyplina-spec", s.sezon, s.kolejka, D.orzeczenia.length);
  const nr = numerUchwaly(D, los, o.organ, rokJesieni(s.sezon) + (s.kolejka > 15 ? 1 : 0));
  const p: Orzeczenie = { ...o, id: `orz_${s.sezon}_${s.kolejka}_spec${D.orzeczenia.length}_${o.organ}`, sezon: s.sezon, kolejka: s.kolejka, nrUchwaly: nr };
  D.orzeczenia = [p, ...D.orzeczenia].slice(0, LIMIT_ORZ);
  return p;
}
