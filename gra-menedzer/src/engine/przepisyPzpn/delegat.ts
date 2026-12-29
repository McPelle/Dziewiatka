// Delegat meczowy (audyt 9.12, poz. 6 i 13). Źródła (tylko w kodzie):
// • Regulamin rozgrywek 1., 2. i 3. Ligi 2026/27 (uchwała VI/78, pzpn.pl): art. 3 ust. 4 — obsady Delegatów Meczowych PZPN
//   dokonuje Departament Organizacji Imprez, Bezpieczeństwa i Infrastruktury PZPN; ust. 5 — koszty obsady sędziów,
//   obserwatorów i Delegatów Meczowych pokrywa PZPN (z zastrzeżeniem art. 19 ust. 2 lit. g); art. 19 ust. 2 lit. g — gospodarz
//   filmuje cały mecz i w 10 godzin wgrywa nagranie na serwer DRK; klub 2. Ligi (gospodarz meczu nietransmitowanego) i 3. Ligi,
//   który tego nie zrobi (albo nagranie jest niekompletne/nieczytelne), zwraca PZPN koszty delegowania sędziów, obserwatora
//   i delegata; art. 19 ust. 2 — obowiązki organizatora (karetka w 1. i 2. Lidze, spiker, min. 8 piłek i 6 podających,
//   15 dzieci do koła środkowego, oświetlenie najpóźniej 60 min przed meczem, druki: WIM / Informacja Klubu Gościa /
//   Spotkanie Organizacyjne w Dniu Meczu / Lista Obecności / Informacja Organizatora Zawodów); art. 8 — o dokończeniu meczu
//   przerwanego przez pogodę może zdecydować Delegat Meczowy/Obserwator; koszty dokończenia (noclegi) — gospodarz.
// • Regulamin Ekstraklasy 2020/21 (pzpn.pl): delegat meczowy PZPN na meczach Ekstraklasy, jego raport podstawą postępowań,
//   punkty Fair Play przyznają delegaci. Ekstraklasa 2026/27 — tekst regulaminu nieodczytany: wariant ostrożny — delegat na
//   każdym meczu, koszty po stronie organizatora rozgrywek (nie gospodarza).
// • Szczebel ZPN (IV liga i niżej): delegat tylko na meczach podwyższonego ryzyka albo z decyzji związku; koszt delegacji
//   wg taryf ZPN — gospodarz (MODEL: 450 zł; stawki ZPN nie są jednolite i nie wszystkie są publiczne).
// Kary za uchybienia organizacyjne z raportu delegata — MODEL (wysokość ustala organ dyscyplinarny w każdej sprawie).
import { ksieguj } from "../ksiegaFinansow/ksiega";
import { Los } from "../generatorSwiata/los";
import { nowaOsoba } from "../generatorSwiata/osoby";
import { RELACJE_KIBICOW } from "../../data/relacjeKibicow";
import { obsadaCentralna, szczebelPoziomu, type Szczebel } from "../obsadaSedziowska";
import { wojKlubu } from "../regiony";
import { zpnGracza } from "../zpn";
import { ryczaltMeczu } from "../generatorSedziow/ryczalty";
import type { StanGry, Wynik } from "../types";
import { hasz, przepisyStan } from "./typy";
import { zKlubem } from "../odmiana";
import { przyNowejGrze } from "../resetModulow";

const WOJ = ["dolnośląskie", "kujawsko-pomorskie", "lubelskie", "lubuskie", "łódzkie", "małopolskie", "mazowieckie", "opolskie", "podkarpackie",
  "podlaskie", "pomorskie", "śląskie", "świętokrzyskie", "warmińsko-mazurskie", "wielkopolskie", "zachodniopomorskie"];
const PROFILE = ["emerytowany oficer policji", "były sędzia szczebla centralnego", "były kierownik ds. bezpieczeństwa klubu", "inspektor ds. bezpieczeństwa imprez masowych",
  "były piłkarz, dziś działacz", "były komendant straży miejskiej", "były koordynator stewardów", "były kierownik drużyny ligowej", "prawnik, specjalista od imprez masowych"];
const PULA_PZPN = 84; // delegaci szczebla centralnego (MODEL liczebności)
const PULA_ZPN = 14;  // delegaci związku wojewódzkiego

export interface DelegatMeczu { id: string; imie: string; nazwisko: string; dna: number; rokUr: number; woj: string; profil: string; organ: "PZPN" | "ZPN"; kto: string }

/** Mecz podwyższonego ryzyka: kosa kibiców (dane relacji kibicowskich). */
export function meczRyzyka(s: StanGry, domId: string, goscId: string): boolean {
  const a = s.kluby[domId]?.nazwa, b = s.kluby[goscId]?.nazwa; if (!a || !b) return false;
  return RELACJE_KIBICOW.some((x) => x.typ === "kosa" && ((x.a === a && x.b === b) || (x.a === b && x.b === a)));
}

const PAMIEC = new Map<string, DelegatMeczu>();
przyNowejGrze(() => PAMIEC.clear()); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (delegat liczony z sezonem pierwszego użycia)
function osobaDelegata(id: string, woj: string, organ: "PZPN" | "ZPN", kto: string, sezon: number): DelegatMeczu {
  const kl = `${id}|${sezon}`; // sesja 2: klucz z sezonem — osoba zależy od sezonu (rok urodzenia); sam id dawał osobę z sezonu pierwszego użycia w tym uruchomieniu (po wczytaniu inną)
  const c = PAMIEC.get(kl); if (c) return c;
  const los = new Los("delegat-osoba", id);
  const rokUr = 2026 - los.int(42, 68) + Math.max(0, sezon - 2026); // pula odmładza się z sezonami (stali delegaci, wiek 42–68 lat)
  const o = nowaOsoba(los, id, { rokUr, woj, plec: los.szansa(0.06) ? "K" : "M" });
  const d: DelegatMeczu = { id, imie: o.imie, nazwisko: o.nazwisko, dna: o.dna, rokUr, woj, profil: los.z(PROFILE), organ, kto };
  if (PAMIEC.size > 2000) PAMIEC.clear();
  PAMIEC.set(kl, d); return d;
}

/** Delegat na mecz (deterministycznie): szczebel centralny — zawsze (PZPN, spoza województw obu klubów, gdy się da);
 *  ZPN — tylko mecz podwyższonego ryzyka. Brak delegata → null. */
export function delegatNaMecz(s: StanGry, domId: string, goscId: string, sezon = s.sezon, kolejka = s.kolejka): DelegatMeczu | null {
  const kd = s.kluby[domId], kg = s.kluby[goscId]; if (!kd || !kg) return null;
  const poz = Math.min(kd.poziom, kg.poziom); const sz = szczebelPoziomu(s, poz);
  const los = new Los("delegat", sezon, kolejka, domId, goscId);
  if (obsadaCentralna(sz) || poz === 1) {
    const wD = wojKlubu(kd), wG = wojKlubu(kg);
    for (let p = 0; p < 12; p++) {
      const i = los.int(0, PULA_PZPN - 1); const woj = WOJ[(i * 7 + 3) % WOJ.length];
      if (p < 11 && (woj === wD || woj === wG)) continue; // bezstronność: nie z województwa żadnej z drużyn
      return osobaDelegata(`delegat:pzpn:${i}`, woj, "PZPN", "Delegat Meczowy PZPN", sezon);
    }
  }
  if (!meczRyzyka(s, domId, goscId)) return null;
  const zpn = zpnGracza(s); const i = los.int(0, PULA_ZPN - 1);
  return osobaDelegata(`delegat:${zpn.kod}:${i}`, zpn.woj, "ZPN", `delegat ${zpn.dop}`, sezon);
}

/** Kto płaci za delegata: szczebel centralny — PZPN (nie gospodarz); ZPN — gospodarz wg taryfy związku (MODEL 450 zł). */
export function kosztDelegata(s: StanGry, poziom: number): { gospodarz: number; opis: string } {
  const sz = szczebelPoziomu(s, poziom);
  if (obsadaCentralna(sz) || poziom === 1) return { gospodarz: 0, opis: poziom === 1 ? "koszty delegata pokrywa organizator rozgrywek" : "koszty delegata, sędziów i obserwatora pokrywa PZPN" };
  return { gospodarz: 450, opis: "koszt delegacji po stronie gospodarza (taryfa związku wojewódzkiego)" };
}

/** Ryczałt delegata na szczeblu centralnym (do zwrotu kosztów przy braku nagrania). Ekstraklasa — zał. 6; niżej MODEL. */
const RYCZALT_DELEGATA: Partial<Record<Szczebel, number>> = { ekstraklasa: 1250, "1liga": 800, "2liga": 600, "3liga": 450 };

/** Mecz 2. Ligi pokazywany przez telewizję partnera (gospodarz zwolniony z obowiązku nagrania) — MODEL: 2 mecze na kolejkę. */
export const meczTelewizyjny2Ligi = (sezon: number, kolejka: number, domId: string) => hasz("tv2l", sezon, kolejka, domId) < 2 / 9;

/** Zwrot kosztów delegowania przy braku nagrania (2. Liga — mecze nietransmitowane, 3. Liga). */
export function zwrotZaNagranie(s: StanGry, poziom: number): number {
  const sz = szczebelPoziomu(s, poziom); if (sz !== "2liga" && sz !== "3liga") return 0;
  const r = ryczaltMeczu(sz);
  return r.glowny + 2 * r.asystent + (sz === "2liga" ? r.techniczny ?? 0 : 0) + (r.obserwator ?? 0) + (RYCZALT_DELEGATA[sz] ?? 0);
}

export type OcenaOrganizacji = "bez zastrzeżeń" | "drobne uwagi" | "poważne uchybienia";
export interface RaportDelegata { delegat: DelegatMeczu; ocena: OcenaOrganizacji; uwagi: string[]; kara: number; ryzyko: boolean; fairPlay?: number }

const UWAGI_DROBNE = [
  "Informacja Klubu Gościa wysłana po terminie", "spóźnione rozpoczęcie Spotkania Organizacyjnego w Dniu Meczu", "brak części dzieci do podawania piłek (regulamin: sześcioro)",
  "przy kole środkowym zamiast piętnaściorga dzieci stało dziesięcioro", "nieczytelne oznakowanie dojścia do sektora gości", "kolejka do bufetu blokowała ciąg komunikacyjny",
  "lista obecności osób funkcyjnych uzupełniana w przerwie", "spiker podawał składy z błędami w nazwiskach", "za mało piłek meczowych przy liniach — regulamin wymaga co najmniej ośmiu",
  "zamknięte sanitariaty w sektorze gości do przerwy", "wjazd autokaru gości bez wyznaczonego miejsca parkingowego",
];
const UWAGI_POWAZNE = [
  "karetka dojechała dopiero po rozpoczęciu rozgrzewki", "za mało stewardów w stosunku do liczby widzów", "oświetlenie włączone później niż godzinę przed meczem",
  "brak separacji kibiców gości przy wejściu na stadion", "dziennikarze bez wyznaczonej strefy pracy", "otwarta brama ewakuacyjna bez obsady stewarda",
];
const KARA_UCHYBIEN = [10000, 5000, 3000, 2000]; // MODEL: Ekstraklasa, 1., 2., 3. Liga

/** Raport delegata z meczu (deterministyczny). Ocena organizacji zależy od kondycji gospodarza (kasa) i szczebla. */
export function raportDelegata(s: StanGry, w: Pick<Wynik, "dom" | "gosc">, kolejka: number, sezon = s.sezon): RaportDelegata | null {
  const d = delegatNaMecz(s, w.dom, w.gosc, sezon, kolejka); if (!d) return null;
  const kd = s.kluby[w.dom]; const poz = Math.min(kd?.poziom ?? 9, s.kluby[w.gosc]?.poziom ?? 9);
  const ryzyko = meczRyzyka(s, w.dom, w.gosc);
  const los = new Los("raport-delegata", sezon, kolejka, w.dom, w.gosc);
  const bieda = (kd?.kasa ?? 0) < 0 ? 2 : 1, szczebel = poz <= 2 ? 0.7 : poz === 3 ? 1 : 1.4;
  const x = los.f();
  const pPowazne = 0.025 * bieda * szczebel * (ryzyko ? 1.6 : 1), pDrobne = 0.14 * bieda * szczebel;
  const ocena: OcenaOrganizacji = x < pPowazne ? "poważne uchybienia" : x < pPowazne + pDrobne ? "drobne uwagi" : "bez zastrzeżeń";
  const uwagi = ocena === "bez zastrzeżeń" ? [] : ocena === "drobne uwagi" ? los.kilka(UWAGI_DROBNE.filter((u) => poz <= 2 || !/karetka/.test(u)), los.int(1, 2))
    : [...los.kilka(UWAGI_POWAZNE.filter((u) => poz <= 2 || !/karetka/.test(u)), 1), ...los.kilka(UWAGI_DROBNE, 1)];
  const kara = ocena === "poważne uchybienia" && poz <= 4 ? KARA_UCHYBIEN[Math.min(3, poz - 1)] : 0;
  const fairPlay = poz === 1 ? los.int(6, 10) : undefined; // Ekstraklasa: punkty Fair Play z raportu delegata
  return { delegat: d, ocena, uwagi, kara, ryzyko, ...(fairPlay != null ? { fairPlay } : {}) };
}

export interface WpisDelegata { sezon: number; kolejka: number; rywal: string; dom: boolean; delegat: string; ocena: OcenaOrganizacji; uwagi: string[]; kara: number; nagranie?: number }

const pelne = (d: DelegatMeczu) => `${d.imie} ${d.nazwisko}`;

/** Po meczu klubu gracza (przepisyPoKolejce): raport delegata, koszty, nagranie meczu. Zwraca komunikaty do skrzynki. */
export function delegatPoMeczu(s: StanGry, w: Wynik | undefined, r: number): string[] {
  const k = s.kluby[s.mojKlub]; if (!w || !k || w.walkower || w.anulowany) return [];
  const uSiebie = w.dom === s.mojKlub; const out: string[] = [];
  const rap = raportDelegata(s, w, r);
  const rywal = s.kluby[uSiebie ? w.gosc : w.dom]?.nazwa ?? "rywal";
  const st = przepisyStan(s);
  const sz = szczebelPoziomu(s, k.poziom); const central = obsadaCentralna(sz) || k.poziom === 1;
  let nagranie = 0;
  if (rap) {
    const d = rap.delegat;
    if (w.sedzia) w.sedzia.delegat = { nazwisko: pelne(d), organ: d.organ, profil: d.profil, ocena: rap.ocena, uwagi: [...rap.uwagi] }; // P47: protokół meczu (delegat i jego uwagi)
    const koszt = kosztDelegata(s, k.poziom);
    // pierwszy mecz sezonu z delegatem: informacja, kto płaci (szczebel centralny — PZPN)
    const pierwszy = !(st.delegaci ?? []).some((x) => x.sezon === s.sezon);
    if (pierwszy && central) out.push(`🧾 Na meczach ligi jest Delegat Meczowy PZPN — dziś ${pelne(d)} (${d.profil}, ${d.woj}). Ocenia organizację, prowadzi Spotkanie Organizacyjne w Dniu Meczu i pisze raport do PZPN; ${koszt.opis}.`);
    if (rap.ryzyko) {
      if (central) out.push(`🚨 Mecz podwyższonego ryzyka ${uSiebie ? "u siebie" : "na wyjeździe"} (${rywal}): delegat ${pelne(d)} prowadził odprawę z policją i szefem stewardów, sprawdził separację sektora gości i decydował o kolejności otwarcia bram.`);
      else {
        if (uSiebie) { k.kasa -= koszt.gospodarz; ksieguj(s, k.id, -koszt.gospodarz, "kosztyMeczowe"); } // księga (1.4.2)
        out.push(`🧾 Mecz podwyższonego ryzyka: ${d.kto.replace(/^delegat/, "związek wyznaczył delegata")} — ${pelne(d)} (${d.profil}).${uSiebie ? ` Koszt delegacji ${koszt.gospodarz} zł po stronie gospodarza.` : ""}`);
      }
    }
    if (uSiebie && rap.ocena !== "bez zastrzeżeń") {
      if (rap.kara) { k.kasa -= rap.kara; ksieguj(s, k.id, -rap.kara, "kary"); }
      out.push(`📝 Raport delegata (${pelne(d)}): ${rap.ocena} — ${rap.uwagi.join("; ")}.${rap.kara ? ` Organ dyscyplinarny nałożył karę ${rap.kara.toLocaleString("pl-PL")} zł.` : " Na razie bez kary — powtórka grozi postępowaniem dyscyplinarnym."}`);
    }
  }
  // nagranie meczu w 10 godzin (gospodarz; 2. Liga — mecze nietransmitowane, 3. Liga)
  if (uSiebie && (sz === "2liga" || sz === "3liga") && !(sz === "2liga" && meczTelewizyjny2Ligi(s.sezon, r, w.dom))) {
    const p = (sz === "3liga" ? 0.012 : 0.008) * (k.kasa < 0 ? 2 : 1);
    if (hasz("nagranie", s.sezon, r, w.dom) < p) {
      nagranie = zwrotZaNagranie(s, k.poziom); k.kasa -= nagranie; ksieguj(s, k.id, -nagranie, "kosztyMeczowe");
      out.push(`📼 Nagranie meczu ${zKlubem(rywal)} nie trafiło na serwer PZPN w ciągu 10 godzin (padł dysk kamery na trybunie). Klub zwraca PZPN koszty delegowania sędziów, obserwatora i delegata: ${nagranie.toLocaleString("pl-PL")} zł.`);
    }
  }
  if (rap) {
    (st.delegaci ??= []).unshift({ sezon: s.sezon, kolejka: r, rywal, dom: uSiebie, delegat: pelne(rap.delegat), ocena: rap.ocena, uwagi: rap.uwagi, kara: uSiebie ? rap.kara : 0, ...(nagranie ? { nagranie } : {}) });
    st.delegaci = st.delegaci.slice(0, 12);
  }
  return out;
}

/** Delegat do protokołu meczu (Wynik.sedzia.delegat) — ten sam wybór w meczu symulowanym i na żywo (bez losowania meczu). */
export function delegatDoProtokolu(s: StanGry, domId: string, goscId: string): { nazwisko: string; organ: "PZPN" | "ZPN"; profil: string } | undefined {
  const d = delegatNaMecz(s, domId, goscId); return d ? { nazwisko: pelne(d), organ: d.organ, profil: d.profil } : undefined;
}
/** Linijka do zapowiedzi meczu (obsada). */
export function zapowiedzDelegata(s: StanGry, domId: string, goscId: string): string {
  const d = delegatNaMecz(s, domId, goscId); if (!d) return "";
  const poz = Math.min(s.kluby[domId]?.poziom ?? 9, s.kluby[goscId]?.poziom ?? 9);
  return `${d.organ === "PZPN" ? "Delegat Meczowy PZPN" : "Delegat związku (mecz podwyższonego ryzyka)"}: ${pelne(d)} (${d.profil}) — ${kosztDelegata(s, poz).opis}.`;
}
