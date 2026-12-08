// Otoczenie meczu UEFA klubu gracza (smaczki z realiów pucharów, kompozycyjnie i deterministycznie z ziarna sezonu).
// Źródła w zrodla.ts (klucze w nawiasach):
//  • D-10 — bilety dla kibiców gości: min. 5% pojemności UEFA stadionu (BILETY_GOSCI), cena maks. LM 50 €, LE 35 €, LK 20 €
//    (CENY_GOSCI); finał — pula UEFA dla każdego finalisty ok. 28–30% biletów finału (PULE_FINALOW: 2024–2026).
//    Zakaz wyjazdowy (s.kluby[].sankcje.zakazWyjazdowy — istniejący mechanizm sankcji) albo recydywa pirotechniczna
//    w tym sezonie → brak puli dla kibiców gości (model gry).
//  • MD-1 — przyjazd najpóźniej wieczorem dzień przed meczem, z czasem na obowiązki medialne; goście trenują godzinę na
//    stadionie meczu (PRZYJAZD_TRENING); trening otwarty dla mediów: cały albo pierwsze lub ostatnie 15 minut, konferencja
//    dzień przed meczem — trener i co najmniej jeden zawodnik, obowiązkowe tłumaczenie symultaniczne (MEDIA_MD1).
// Bez nowych osób (nie trzeba DNA): wypowiadają się istniejące postaci (trener gracza, kapitan / najlepszy zawodnik).
// Teksty widoczne dla gracza bez źródeł i numerów artykułów (zasada gry) — źródła tylko w tym komentarzu.
import type { StanGry } from "../types";
import type { MeczU, Rozg, SezonUefa } from "./typy";
import { dodajDni, rng, type Rng } from "./los";
import { nazwaEtapu } from "./dostep";
import { klubPoId } from "./obsada";
import { KRAJE } from "./wspolczynniki";
import { dopMiasta } from "../generatorKibicow/tekst";
import { czKlubu } from "../audyt2026/rodzaj";
import { odmSlowo } from "../losuj";

/** „do Poznania” (polskie miasta z odmianą) albo „— cel: Baku” (nazwy, których nie odmieniamy pewnie). */
const DOP: Record<string, string> = { Poznań: "Poznania", Warszawa: "Warszawy", Wrocław: "Wrocławia", Łódź: "Łodzi", Białystok: "Białegostoku", Radom: "Radomia", Zabrze: "Zabrza",
  Częstochowa: "Częstochowy", Gdynia: "Gdyni", Nieciecza: "Niecieczy", Mielec: "Mielca", Opole: "Opola", Łęczna: "Łęcznej", Legnica: "Legnicy", Sosnowiec: "Sosnowca", Tychy: "Tychów",
  Bydgoszcz: "Bydgoszczy", Toruń: "Torunia", "Bielsko-Biała": "Bielska-Białej", "Grodzisk Wielkopolski": "Grodziska Wielkopolskiego", "Nowy Sącz": "Nowego Sącza", "Stalowa Wola": "Stalowej Woli",
  Wronki: "Wronek", Puszcza: "Puszczy", Niepołomice: "Niepołomic", Pruszków: "Pruszkowa", Głogów: "Głogowa" };
const doMiasta = (m: string) => { if (!m) return "do miasta rywala"; const d = DOP[m] ?? dopMiasta(m); return d ? `do ${d}` : `(cel: ${m})`; };

export const CENA_MAX_GOSCIE: Record<Rozg, number> = { LM: 50, LE: 35, LK: 20 };
export const PULA_GOSCI = 0.05;
const NAZWA: Record<Rozg, string> = { LM: "Ligi Mistrzów", LE: "Ligi Europy", LK: "Ligi Konferencji" };
const NAZWA_EN: Record<Rozg, string> = { LM: "Champions League", LE: "Europa League", LK: "Conference League" };

const DALEKO = ["ISL", "KAZ", "AZE", "ARM", "GEO", "CYP", "ISR", "POR", "ESP", "FRO", "MLT", "IRL", "NIR", "SCO", "WAL", "ENG", "TUR", "GIB", "AND"];
const loty = (n: number) => (n === 1 ? "lot czarterowy" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? `${n} loty czarterowe` : `${n} lotów czarterowych`);
const bilety = (n: number) => `${n.toLocaleString("pl-PL")} ${n === 1 ? "bilet" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "bilety" : "biletów"}`;
const w = <T,>(R: Rng, t: readonly T[]): T => t[Math.floor(R() * t.length) % t.length];
const idGry = (k: string) => (k.startsWith("pl:") ? k.slice(3) : undefined);

/** Pojemność stadionu gospodarza meczu (klub gry albo baza klubów europejskich). */
function pojemnosc(s: StanGry, sz: SezonUefa, k: string): number {
  const id = idGry(k) ?? sz.goscie?.[k];
  return (id && s.kluby[id]?.pojemnosc) || klubPoId(k)?.pojemnosc || 15000;
}
function miasto(s: StanGry, sz: SezonUefa, k: string): string {
  const id = idGry(k); if (id && s.kluby[id]) return s.kluby[id].miasto;
  return (klubPoId(k)?.miasto ?? KRAJE[sz.uczestnicy[k]?.kraj ?? ""]?.nazwa ?? "").replace(/^[Gg]mina /, "");
}

/** Komunikaty przedmeczowe dla meczów klubu gracza; wołane codziennie z dzienUefa (idempotentnie: sz.zapowiedzi). */
export function przedMeczemUefa(s: StanGry, sz: SezonUefa, dzis: string, wiad: (t: string) => void) {
  if (!sz.mojKlub) return;
  const zrobione = (sz.zapowiedzi ??= []);
  for (const m of Object.values(sz.mecze)) {
    if (m.d !== sz.mojKlub && m.g !== sz.mojKlub) continue;
    if (m.gd != null) continue;
    const bilety = `${m.id}:b`, md1 = `${m.id}:md1`;
    if (!zrobione.includes(bilety) && dzis >= dodajDni(m.data, -10) && dzis < m.data) { zrobione.push(bilety); wiad(tekstBiletow(s, sz, m)); }
    if (!zrobione.includes(md1) && dzis >= dodajDni(m.data, -2) && dzis < m.data) { zrobione.push(md1); for (const t of tekstyMD1(s, sz, m)) wiad(t); }
  }
  if (zrobione.length > 400) zrobione.splice(0, zrobione.length - 400);
}

/** Pula biletów i wyjazd kibiców (albo sektor gości u nas). */
export function tekstBiletow(s: StanGry, sz: SezonUefa, m: MeczU): string {
  const R = rng(sz.ziarno, m.id, "bilety"); const moj = s.kluby[s.mojKlub]; const uSiebie = m.d === sz.mojKlub;
  const ryw = sz.uczestnicy[uSiebie ? m.g : m.d]; const etap = nazwaEtapu(m.r, m.e); const cena = CENA_MAX_GOSCIE[m.r];
  if (m.e === "F") {
    const poj = m.widzowie ?? 60000; const pula = Math.round((poj * (0.28 + R() * 0.02)) / 100) * 100; // PULE_FINALOW
    const chetni = Math.round(pula * (2.5 + R() * 4));
    return `🎟️ Finał ${NAZWA[m.r]}: ${moj?.nazwa ?? "klub"} ${czKlubu(moj?.nazwa ?? "klub", "otrzymał", "otrzymali")} od UEFA pulę ${pula.toLocaleString("pl-PL")} biletów dla swoich kibiców. Wnioski ${odmSlowo(chetni, "złożyła", "złożyły", "złożyło")} ${chetni.toLocaleString("pl-PL")} ${odmSlowo(chetni, "osoba", "osoby", "osób")} — o przydziale decyduje losowanie wśród posiadaczy karnetów i członków klubu.`;
  }
  if (uSiebie) {
    const poj = moj?.pojemnosc ?? 15000; const pula = Math.max(300, Math.round(poj * PULA_GOSCI));
    const kraj = KRAJE[ryw?.kraj ?? ""]?.nazwa ?? ""; const daleko = DALEKO.includes(ryw?.kraj ?? "");
    const przyjedzie = Math.max(30, Math.round(Math.min(pula, pula * (0.25 + R() * 0.75) * (daleko ? 0.2 : 1) * (0.6 + Math.min(1, (ryw?.sila ?? 60) / 80)))));
    const zamkniety = (moj?.sankcje?.sektorGosciZamkniety ?? 0) > 0;
    return zamkniety
      ? `🎟️ ${etap} ${NAZWA[m.r]}: sektor gości zamknięty (kara) — kibice rywala${ryw?.nazwa ? ` (${ryw.nazwa})` : ""} nie dostaną biletów.`
      : `🎟️ ${etap} ${NAZWA[m.r]}: ${ryw?.nazwa ?? "rywal"} ${czKlubu(ryw?.nazwa ?? "rywal", "dostaje", "dostają")} pulę ${pula.toLocaleString("pl-PL")} biletów (5% pojemności) w cenie najwyżej ${cena} €. Służby spodziewają się ok. ${przyjedzie.toLocaleString("pl-PL")} kibiców gości${kraj ? ` (${kraj})` : ""} — trasa przejazdu i strefa zbiórki uzgodnione z policją.`;
  }
  // wyjazd
  const zakaz = (moj?.sankcje?.zakazWyjazdowy ?? 0) > 0;
  const recydywa = Object.values(sz.mecze).filter((x) => x.pirotechnika && x.data < m.data && (x.d === sz.mojKlub || x.g === sz.mojKlub)).length >= 2;
  if (zakaz || recydywa) return `🎟️ ⛔ ${etap} ${NAZWA[m.r]}: ${recydywa ? "po kolejnej karze za pirotechnikę UEFA zakazała sprzedaży biletów naszym kibicom na mecz wyjazdowy" : "obowiązuje zakaz wyjazdowy"} — sektor gości na stadionie rywala${miasto(s, sz, m.d) ? ` (${miasto(s, sz, m.d)})` : ""} pozostanie pusty. Klub apeluje, by nie kupować biletów w innych sektorach.`;
  const poj = m.widzowie ? Math.max(m.widzowie, pojemnosc(s, sz, m.d)) : pojemnosc(s, sz, m.d);
  const pula = Math.max(200, Math.round(poj * PULA_GOSCI));
  const zaufanie = s.zaufanieKibicow ?? 60; const kraj = ryw?.kraj ?? "";
  const daleko = DALEKO.includes(kraj);
  const popyt = pula * (0.35 + (zaufanie / 100) * 0.9 + (["LP", "KPO", "R16", "QF", "SF"].includes(m.e) ? 0.6 : 0) - (daleko ? 0.35 : 0) + R() * 0.5);
  const sprzedane = Math.min(pula, Math.max(40, Math.round(popyt)));
  const czarter = sprzedane > 400 && R() < 0.6 ? ` Stowarzyszenie kibiców organizuje ${loty(Math.max(1, Math.round(sprzedane / 180)))}${daleko ? "" : " i autokary"}.` : daleko ? " Większość jedzie z przesiadkami — część przez okoliczne lotniska." : " Kibice jadą autokarami i pociągiem.";
  return `🎟️ ${etap} ${NAZWA[m.r]}: pula dla naszych kibiców na wyjeździe${miasto(s, sz, m.d) ? ` (${miasto(s, sz, m.d)})` : ""} — ${bilety(pula)} (5% pojemności), cena maks. ${cena} €. ${sprzedane >= pula ? "Wyprzedane w kilka godzin." : `Sprzedano ${sprzedane.toLocaleString("pl-PL")}.`}${czarter} Bilety imienne — tylko dla osób z kartą kibica klubu.`;
}

const LOTNISKA: [RegExp, string][] = [[/Poznań|Grodzisk|Wronki/, "z Ławicy"], [/Warszawa|Płock|Radom|Pruszków|Grodzisk Maz/, "z Okęcia"], [/Kraków|Niepołomice|Nowy Sącz|Tarnów/, "z Balic"],
  [/Gdańsk|Gdynia|Sopot/, "z Rębiechowa"], [/Katowice|Chorzów|Zabrze|Gliwice|Sosnowiec|Bytom|Bielsko|Tychy|Częstochowa|Ruda|Rybnik|Jastrzębie/, "z Pyrzowic"],
  [/Wrocław|Legnica|Lubin|Opole/, "ze Strachowic"], [/Szczecin/, "z Goleniowa"], [/Lublin|Łęczna/, "ze Świdnika"], [/Rzeszów|Mielec|Stalowa/, "z Jasionki"],
  [/Łódź/, "z Lublinka"], [/Bydgoszcz|Toruń/, "ze Szwederowa"], [/Olsztyn|Ostróda/, "z Szyman"], [/Kielce|Radom/, "z Radomia"]];
const lotnisko = (miasto: string) => `czarterem ${LOTNISKA.find(([r]) => r.test(miasto))?.[1] ?? "z najbliższego lotniska"}`;

/** MD-1: przyjazd, oficjalny trening, konferencja prasowa UEFA w dwóch językach. */
export function tekstyMD1(s: StanGry, sz: SezonUefa, m: MeczU): string[] {
  const R = rng(sz.ziarno, m.id, "md1"); const moj = s.kluby[s.mojKlub]; const uSiebie = m.d === sz.mojKlub;
  const rywK = uSiebie ? m.g : m.d; const ryw = sz.uczestnicy[rywK]; const rywN = ryw?.nazwa ?? "rywal";
  const gdzie = uSiebie ? moj?.miasto ?? "" : miasto(s, sz, m.d); const obiekt = m.e === "F" ? m.obiekt ?? "stadion finału" : uSiebie ? moj?.stadion ?? "nasz stadion" : (m.obiekt ?? klubPoId(m.d)?.stadion ?? "stadion rywala").replace(/[Gg]mina /, "");
  const godzT = w(R, ["18:00", "18:30", "19:00", "19:45", "20:00"]);
  const media = w(R, ["pierwsze 15 minut otwarte dla mediów, potem zajęcia zamknięte", "ostatnie 15 minut otwarte dla mediów, wcześniej zajęcia zamknięte", "cały trening otwarty dla mediów"]); // MEDIA_MD1: wybór klubu
  const godzK = w(R, ["17:00", "17:15", "17:45", "18:15"]);
  const out: string[] = [];
  if (m.e === "F") out.push(`✈️ Obie drużyny są już na miejscu finału (${obiekt}). Oficjalny trening na stadionie finału o ${godzT} — ${media}.`);
  else if (uSiebie) {
    const jak = w(R, ["przylecieli czarterem", "przylecieli rejsem czarterowym", "dotarli autokarem z lotniska"]);
    const hotel = w(R, ["w hotelu w centrum", "w hotelu pod miastem", "w hotelu przy stadionie"]);
    const detal = w(R, ["Przywieźli własnego kucharza i ponad tonę sprzętu.", "Przy wyjściu z lotniska czekało kilkudziesięciu kibiców gości.", "Na płycie lotniska przywitali ich przedstawiciele naszego klubu.", "Kierownik drużyny od razu sprawdził szatnię gości i stan murawy."]);
    out.push(`✈️ Piłkarze ${rywN} ${jak} ${doMiasta(gdzie)} i zameldowali się ${hotel}. ${detal} O ${godzT} godzinny oficjalny trening gości na stadionie meczu (${obiekt}) — ${media}.`);
  } else {
    const lot = lotnisko(moj?.miasto ?? "");
    out.push(`✈️ Wylot ${lot} ${doMiasta(gdzie)}. Na pokładzie ${18 + Math.floor(R() * 6)} zawodników z listy A, sztab, lekarze i delegacja zarządu. O ${godzT} godzinny oficjalny trening na stadionie meczu (${obiekt}) — ${media}. Delegat UEFA zatwierdził stroje i kolejność wyjścia na rozgrzewkę.`);
  }
  // konferencja (trener + zawodnik), tłumaczenie PL/EN
  const zaw = (s.kapitan && s.zawodnicy[s.kapitan]) || [...(moj?.zawodnicy ?? [])].map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => (b.umiej ?? 0) - (a.umiej ?? 0))[0];
  const zawN = zaw ? `${zaw.imie} ${zaw.nazwisko}` : "kapitan";
  const etap = nazwaEtapu(m.r, m.e);
  const pyt: [string, string][] = [
    [`Czego spodziewa się pan po jutrzejszym rywalu — ${rywN}?`, `What do you expect from ${rywN}?`],
    [`Jak wygląda sytuacja kadrowa przed meczem?`, `How is the squad ahead of the game?`],
    [`Co oznacza dla klubu ${m.e === "LP" ? "faza ligowa" : etap} ${NAZWA[m.r]}?`, `What does this ${NAZWA_EN[m.r]} tie mean for the club?`],
    [`Czy liga w weekend wpłynie na wyjściowy skład?`, `Will the weekend league fixture affect your line-up?`],
  ];
  const odp: [string, string][] = [
    [`Szanujemy rywala, ale gramy o swoje — od pierwszej minuty.`, `We respect our opponent, but we play our own game from the first minute.`],
    [`Wszyscy są do dyspozycji poza jednym zawodnikiem — decyzja jutro po rozruchu.`, `Everyone is available except one player — we will decide tomorrow after the warm-up.`],
    [`To dla nas wielka rzecz. Kibice czekali na takie wieczory.`, `It is a big thing for us. Our fans have been waiting for nights like this.`],
    [`Mecz w Europie ma pierwszeństwo, liga potem — rotacja będzie rozsądna.`, `The European game comes first, the league after — rotation will be sensible.`],
  ];
  const i = Math.floor(R() * pyt.length), j = (i + 1 + Math.floor(R() * (pyt.length - 1))) % pyt.length;
  const zOdp: [string, string] = w(R, [
    [`Jesteśmy gotowi. W szatni nikt nie mówi o niczym innym.`, `We are ready. Nobody in the dressing room talks about anything else.`],
    [`Takie mecze ogląda się jako dziecko. Teraz chcemy je wygrywać.`, `You watch games like this as a kid. Now we want to win them.`],
    [`Trzeba zostawić na boisku wszystko — o resztę zadbają kibice.`, `We have to leave everything on the pitch — the fans will do the rest.`],
  ]);
  out.push(`🎙️ Konferencja prasowa UEFA ${uSiebie ? "w sali konferencyjnej stadionu" : "na stadionie rywala"} (${godzK}, tłumaczenie PL/EN). „${pyt[i][0]}” / “${pyt[i][1]}” — trener ${s.trener}: „${odp[i][0]}” / “${odp[i][1]}” „${pyt[j][0]}” — „${odp[j][0]}” ${zawN}: „${zOdp[0]}” / “${zOdp[1]}”${R() < 0.5 ? ` Trener ${rywN} chwalił naszą intensywność: “They are well organised and dangerous on the break.” — „Są dobrze zorganizowani i groźni w kontrze.”` : ""}`);
  return out;
}
