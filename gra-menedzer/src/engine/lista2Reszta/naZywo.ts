// Lista urealnień 2 — zdarzenia meczu na żywo: #38 (rozgrzewka i zachowanie rezerwowych) i #42 (urazy głowy, procedura
// oceny i — tam, gdzie organizator rozgrywek ją przyjął — dodatkowa zmiana z powodu wstrząśnienia mózgu) oraz wyjątek
// bramkarza-młodzieżowca (#15). Moduł importuje z meczNaZywo WYŁĄCZNIE typy (bez cyklu); zmianę wykonuje callback
// przekazany przez meczNaZywo.ts (wykonajZmiane).
//
// Przepisy (źródła tylko w komentarzach):
//  • IFAB Przepisy Gry 2026/27 (wyd. PZPN), Przepis 3 („Zawodnicy”) i 12.3: rezerwowy lub wymieniony zawodnik, który
//    popełni przewinienie karane napomnieniem (niesportowe zachowanie, krytyka słowem/gestem, wejście na pole gry bez
//    zgody sędziego, opóźnianie wznowienia), otrzymuje żółtą kartkę; wykluczony rezerwowy nie może już wejść do gry, ale
//    drużyna nie gra w osłabieniu.
//  • Postanowienia PZPN do Przepisów Gry 2026/27, pkt 19–23: sędzia na odprawie przedmeczowej wyznacza strefę rozgrzewki
//    (na szczeblu centralnym oznaczoną, np. znacznikami); rezerwowi rozgrzewają się w ubiorze odróżniającym; po wykorzystaniu
//    limitu wymian dalsza rozgrzewka jest nieuprawniona; może im towarzyszyć jeden trener z protokołu; bez piłek (poza przerwą).
//  • Regulamin Ekstraklasy 2026/27 (uchwała PZPN VI/77), art. 29.3: rozgrzewa się do 5 rezerwowych jednej drużyny
//    (do 7, gdy miejsce pozwala) i jeden trener.
//  • Urazy głowy — Regulamin Ekstraklasy 2026/27 art. 25.10–25.11, Regulamin Pucharu Polski 2026/27 (uchwała VI/79)
//    pkt 15.7–15.8, Przepisy Gry art. 5: przy podejrzeniu wstrząśnienia sędzia zatrzymuje grę na ocenę lekarską
//    (zasadniczo do 3 minut); zawodnik wraca do gry tylko po potwierdzeniu lekarza. Protokół FIFA dot. wstrząsu mózgu
//    (2024, wersja polska na pzpn.pl): przy podejrzeniu — zawodnik nie wraca do gry tego dnia, stopniowy powrót.
//  • Dodatkowe stałe zmiany z powodu wstrząśnienia mózgu — Przepisy Gry 2026/27, „Uwagi i modyfikacje” (protokół IFAB
//    zatwierdzony na 138. AGM, 2.03.2024): 1 taka zmiana na drużynę, niezależnie od wykorzystanych, rywal dostaje
//    „dodatkową wymianę” i „dodatkową okazję”. Stosują je tylko organizatorzy, którzy je przyjęli. Sezon 2026/27:
//    Ekstraklasa (VI/77 art. 30: 5 wymian w 3 przerwach), 1.–3. Liga (VI/78 art. 7), Puchar Polski (VI/79 pkt 14) —
//    BEZ dodatkowej zmiany; regulaminy ZPN (sprawdzone: DZPN, ŚlZPN, ŁZPN, LZPN, MZPN, OZPN, PZPN Podlaski, PomZPN,
//    K-PZPN, WZPN, MałZPN) — bez tego protokołu; UEFA (LM/LE/LK) — bez (okólnik medyczny UEFA 42/2026: przepisy medyczne bez
//    zmian). Dlatego PROTOKOL_WSTRZASNIEN jest pusty dla rozgrywek, które gra rozgrywa na żywo — mechanizm działa, gdy
//    organizator go przyjmie (dopisanie kodu rozgrywek).
import { ZDERZENIE_GLOW } from "../urazyMeczu"; // 2.1.22
import { czasMinuty } from "../czasZdarzen";
import { los, szansa, wybierz, rnd } from "../losuj";
import type { MeczLive, ZespolLive } from "../meczNaZywo";
import type { StanGry } from "../types";
import { czKlubu } from "../audyt2026/rodzaj";
import { tekstOcenyGlowy } from "../przepisyIfab/przebieg";

/** Rozgrywki (kody), w których organizator przyjął protokół dodatkowych zmian z powodu wstrząśnienia mózgu. */
export const PROTOKOL_WSTRZASNIEN: ReadonlySet<string> = new Set<string>([]);
/** Kod rozgrywek meczu na żywo (do tabeli protokołów): „uefa”, „puchar”, „liga-<poziom>”. */
export function kodRozgrywekNaZywo(s: StanGry, m: Pick<MeczLive, "puchar" | "poziom">): string {
  return (s as { _uefaNaZywo?: boolean })._uefaNaZywo ? "uefa" : m.puchar ? "puchar" : `liga-${m.poziom}`;
}
export const protokolWstrzasnien = (s: StanGry, m: Pick<MeczLive, "puchar" | "poziom">) => PROTOKOL_WSTRZASNIEN.has(kodRozgrywekNaZywo(s, m));

type Wykonaj = (z: ZespolLive, schodzi: string, wchodzi: string, powod: string) => void;
interface PamL2R { ur?: number; glowa?: Record<string, number>; wstrz?: { dom?: number; gosc?: number }; dod?: { dom?: number; gosc?: number }; mlodzRed?: { dom?: number; gosc?: number }; upom?: { dom?: number; gosc?: number }; ileKartek?: number }
const pam = (m: MeczLive): PamL2R => ((m as unknown as { _l2r?: PamL2R })._l2r ??= {});
const strona = (m: MeczLive, z: ZespolLive): "dom" | "gosc" => (z === m.dom ? "dom" : "gosc");
const nz = (s: StanGry, id: string) => { const z = s.zawodnicy[id]; return z ? `${z.imie ? `${z.imie[0]}. ` : ""}${z.nazwisko}` : "?"; };
/** Doliczony czas — dopóki nie został ogłoszony (dolUst), zwiększa pulę bieżącej połowy. */
function dolicz(m: MeczLive, ile: number) {
  const i = m.polowa - 1; if (i > 1) return;
  if (!(m.dolUst?.[i])) m.dolicz[i] += ile;
}
/** Sędzia techniczny tylko na szczeblu centralnym (Ekstraklasa — 2. Liga); niżej rozgrzewki pilnuje sędzia asystent. */
const kontrolujacy = (m: MeczLive) => (m.poziom <= 3 ? "Sędzia techniczny" : m.poziom <= 6 ? "Sędzia asystent" : "Sędzia");

/** Zdarzenia minuty (po urazach i kartkach z boiska). Woła meczNaZywo.krokMinuty. */
export function zdarzeniaMinutyL2R(s: StanGry, m: MeczLive, minZap: number, minTxt: string, wykonaj: Wykonaj): void {
  if (m.koniec || m.karne) return;
  if (m.zasady.wstrzasnienie === undefined) m.zasady.wstrzasnienie = protokolWstrzasnien(s, m);
  const p = pam(m);
  urazyGlowy(s, m, p, minZap, minTxt, wykonaj);
  for (const z of [m.dom, m.gosc]) rezerwowi(s, m, p, z, minZap, minTxt);
}

// ——— #42: urazy głowy ———
function urazyGlowy(s: StanGry, m: MeczLive, p: PamL2R, minZap: number, minTxt: string, wykonaj: Wykonaj) {
  // 1) zderzenie głowami (rzadko — ok. 1 na 12 meczów): ocena lekarska; przy podejrzeniu wstrząśnienia koniec gry
  if (szansa(ZDERZENIE_GLOW.naMinute) && m.min >= ZDERZENIE_GLOW.odMinuty) { // 2.1.22: stałe w urazyMeczu.ts (wspólna pula urazów)
    const z = szansa(0.5) ? m.dom : m.gosc;
    const kand = z.naBoisku.filter((id) => s.zawodnicy[id] && !p.glowa?.[id]);
    if (kand.length) {
      const id = wybierz(kand), sd = strona(m, z), lekarz = m.poziom <= 4 ? "lekarz drużyny" : m.poziom <= 6 ? "fizjoterapeuta" : "kierownik drużyny z apteczką";
      dolicz(m, 2.5);
      const wraca = szansa(1 - ZDERZENIE_GLOW.wstrzasnienie); (m.przepisy ??= []).push({ min: minZap, klubId: z.klubId, zawodnikId: id, opis: tekstOcenyGlowy(wraca, m.poziom) }); // P15: protokół (ten sam wpis co mecz symulowany); 2.1.22: stałe w urazyMeczu.ts
      if (wraca) {
        m.komentarz.unshift({ min: minTxt, typ: "uraz", strona: sd, tekst: `🤕 Zderzenie głowami! Sędzia od razu przerywa grę — ${lekarz} bada ${nz(s, id)} przy linii. Po ocenie ${m.poziom <= 4 ? "lekarz potwierdza sędziemu, że" : ""} zawodnik może grać dalej — wraca na boisko z opatrunkiem na głowie.`.replace("  ", " ") });
        (p.glowa ??= {})[id] = 1;
      } else {
        const dni = Math.round(los(7, 15));
        (p.glowa ??= {})[id] = 2;
        m.urazy.push({ min: minZap, klubId: z.klubId, id, tyg: Math.max(1, Math.ceil(dni / 7)), dni, opis: "wstrząśnienie mózgu", ...czasMinuty(m.polowa, m.min) });
        p.ur = m.urazy.length; // już obsłużony tutaj
        m.komentarz.unshift({ min: minTxt, typ: "uraz", strona: sd, tekst: `🚑 Zderzenie głowami — ${nz(s, id)} długo leży. ${lekarz[0].toUpperCase()}${lekarz.slice(1)} nie ma wątpliwości: podejrzenie wstrząśnienia mózgu, zawodnik nie może wrócić do gry.${m.zasady.wstrzasnienie ? " Przysługuje dodatkowa zmiana z powodu wstrząśnienia mózgu." : ""}` });
        zejscieZGlowa(s, m, p, z, id, wykonaj);
      }
    }
  }
  // 2) urazy z silnika, które okazały się wstrząśnieniem — ta sama procedura (ocena, zakaz powrotu)
  const od = p.ur ?? 0;
  for (let i = od; i < m.urazy.length; i++) {
    const u = m.urazy[i]; if (!/wstrząśnienie/.test(u.opis)) continue;
    if (p.glowa?.[u.id] === 2) continue;
    (p.glowa ??= {})[u.id] = 2;
    const z = u.klubId === m.dom.klubId ? m.dom : m.gosc;
    dolicz(m, 2);
    m.komentarz.unshift({ min: minTxt, typ: "uraz", strona: strona(m, z), tekst: `🩺 Uraz głowy — sędzia zatrzymuje grę na ocenę lekarską. Podejrzenie wstrząśnienia mózgu: ${nz(s, u.id)} nie może kontynuować meczu.` });
    zejscieZGlowa(s, m, p, z, u.id, wykonaj);
  }
  p.ur = m.urazy.length;
}
function zejscieZGlowa(s: StanGry, m: MeczLive, p: PamL2R, z: ZespolLive, id: string, wykonaj: Wykonaj) {
  const moje = z.klubId === s.mojKlub, sd = strona(m, z);
  if (moje) {
    const zz = s.zawodnicy[id]; if (zz) zz.kondycja = Math.min(zz.kondycja, 30);
    m.wazne = { typ: "uraz", strona: sd, id, tekst: `${nz(s, id)} — uraz głowy, nie może grać dalej. ${m.zasady.wstrzasnienie ? "Możesz użyć dodatkowej zmiany (wstrząśnienie)." : "Zrób zmianę."}` };
    return; // zmianę robi gracz (UI); gdy zwleka — asystent i lekarz zdejmują go w kolejnej minucie (wymuszZejscie)
  }
  // AI: zmiana od razu (dodatkowa, jeśli protokół przyjęty)
  const poz = s.zawodnicy[id]?.poz;
  const wch = z.lawka.map((x) => s.zawodnicy[x]).filter((x) => x && (poz === "BR" ? x.poz === "BR" : x.poz !== "BR") && !m.zmianyLog.some((l) => l.schodzi === x.id && !m.zasady.powrotne)).sort((a, b) => (b.poz === poz ? 1 : 0) - (a.poz === poz ? 1 : 0))[0];
  if (m.zasady.wstrzasnienie && wch && !(p.wstrz?.[sd])) { zmianaWstrzasnieniaWew(s, m, p, z, id, wch.id, wykonaj); return; }
  if (wch && z.zmiany < m.zasady.limit) { wykonaj(z, id, wch.id, "kontuzja"); return; }
  z.naBoisku = z.naBoisku.filter((x) => x !== id); // brak zmian — drużyna kończy w osłabieniu
  m.komentarz.unshift({ min: `${m.min}'`, typ: "info", strona: sd, tekst: `➖ ${s.kluby[z.klubId]?.nazwa ?? ""} ${czKlubu(s.kluby[z.klubId]?.nazwa ?? "", "wykorzystał", "wykorzystali")} już zmiany — kończy mecz w dziesiątkę.` });
}
/** Gracz zwleka ze zmianą po urazie głowy — lekarz nie dopuszcza zawodnika do gry: zejście po 2 minutach. */
export function wymuszZejscieL2R(s: StanGry, m: MeczLive, wykonaj: Wykonaj): void {
  const p = pam(m); const z = m.moja === "dom" ? m.dom : m.gosc;
  for (const [id, st] of Object.entries(p.glowa ?? {})) {
    if (st !== 2 || !z.naBoisku.includes(id)) continue;
    const u = m.urazy.find((x) => x.id === id); if (!u || m.min < u.min + 2 || m.polowa > 2 && m.min < 92) continue;
    const poz = s.zawodnicy[id]?.poz;
    const wch = z.lawka.map((x) => s.zawodnicy[x]).filter((x) => x && (poz === "BR" ? x.poz === "BR" : x.poz !== "BR") && !m.zmianyLog.some((l) => l.schodzi === x.id && !m.zasady.powrotne))[0];
    if (wch && m.zasady.wstrzasnienie && !p.wstrz?.[m.moja]) zmianaWstrzasnieniaWew(s, m, p, z, id, wch.id, wykonaj);
    else if (wch && z.zmiany < m.zasady.limit) wykonaj(z, id, wch.id, "kontuzja");
    else { z.naBoisku = z.naBoisku.filter((x) => x !== id); }
    m.komentarz.unshift({ min: `${m.min}'`, typ: "info", strona: m.moja, tekst: `🩺 Lekarz nie dopuszcza ${nz(s, id)} do dalszej gry po urazie głowy — ${wch ? "asystent przeprowadza zmianę" : "drużyna gra w osłabieniu"}.` });
  }
}

function zmianaWstrzasnieniaWew(s: StanGry, m: MeczLive, p: PamL2R, z: ZespolLive, schodzi: string, wchodzi: string, wykonaj: Wykonaj) {
  const sd = strona(m, z), rywal = sd === "dom" ? "gosc" : "dom";
  const zm = z.zmiany, okna = [...z.oknaZmian];
  wykonaj(z, schodzi, wchodzi, "wstrząśnienie");
  z.zmiany = zm; z.oknaZmian = okna; // nie liczy się do limitu ani do przerw na zmiany
  (p.wstrz ??= {})[sd] = 1;
  (p.dod ??= {})[rywal] = ((p.dod?.[rywal]) ?? 0) + 1;
  m.komentarz.unshift({ min: `${m.min}'`, typ: "zmiana", strona: sd, tekst: `🧠 Zmiana z powodu wstrząśnienia mózgu (karta wymiany w innym kolorze) — nie wlicza się do limitu. Rywal dostaje dodatkową zmianę.` });
}

/** Twoja zmiana z powodu wstrząśnienia mózgu (tylko gdy organizator rozgrywek przyjął protokół). Zwraca powód odmowy albo null. */
export function zmianaWstrzasnieniaL2R(s: StanGry, m: MeczLive, schodzi: string, wchodzi: string, wykonaj: Wykonaj): string | null {
  const p = pam(m); const z = m.moja === "dom" ? m.dom : m.gosc;
  if (!m.zasady.wstrzasnienie) return "W tych rozgrywkach nie ma dodatkowej zmiany z powodu wstrząśnienia mózgu — użyj zwykłej zmiany.";
  if (p.wstrz?.[m.moja]) return "Dodatkowa zmiana z powodu wstrząśnienia mózgu została już wykorzystana.";
  if (!z.naBoisku.includes(schodzi) || !z.lawka.includes(wchodzi)) return "Wybierz zawodnika z boiska i rezerwowego.";
  if (p.glowa?.[schodzi] !== 2) return "Dodatkowa zmiana przysługuje tylko przy podejrzeniu wstrząśnienia mózgu.";
  zmianaWstrzasnieniaWew(s, m, p, z, schodzi, wchodzi, wykonaj);
  return null;
}
/** Dodatkowe zmiany drużyny gracza po zmianie rywala z powodu wstrząśnienia (podnoszą limit w zmianaGracza). */
export const dodatkoweZmianyL2R = (m: MeczLive) => pam(m).dod?.[m.moja] ?? 0;
/** Czy zawodnik gracza na boisku ma uraz głowy (UI: przycisk dodatkowej zmiany). */
export const urazGlowyNaBoisku = (m: MeczLive): string[] => { const z = m.moja === "dom" ? m.dom : m.gosc; return Object.entries(pam(m).glowa ?? {}).filter(([id, st]) => st === 2 && z.naBoisku.includes(id)).map(([id]) => id); };

// ——— #15: wyjątek bramkarza-młodzieżowca (ligi centralne) ———
/** Kontuzjowanego bramkarza-młodzieżowca może zastąpić bramkarz bez statusu młodzieżowca — wymagany limit maleje o 1. */
export function wyjatekBramkarzaL2R(s: StanGry, m: MeczLive, z: ZespolLive, schodzi: string, wchodzi: string): boolean {
  if (m.poziom < 2 || m.poziom > 4 || m.puchar) return false;
  if (s.zawodnicy[schodzi]?.poz !== "BR" || s.zawodnicy[wchodzi]?.poz !== "BR") return false;
  if (!m.urazy.some((u) => u.id === schodzi)) return false;
  const p = pam(m); const sd = strona(m, z); (p.mlodzRed ??= {})[sd] = (p.mlodzRed[sd] ?? 0) + 1;
  m.komentarz.unshift({ min: `${m.min}'`, typ: "info", strona: sd, tekst: "📋 Kontuzjowanego bramkarza-młodzieżowca zastępuje bramkarz bez statusu młodzieżowca — przepisy na to pozwalają, wymagana liczba młodzieżowców maleje o jednego." });
  return true;
}
export const redukcjaMlodziezowcowL2R = (m: MeczLive, z: ZespolLive) => pam(m).mlodzRed?.[strona(m, z)] ?? 0;

// ——— #38: rezerwowi w strefie rozgrzewki ———
const POWODY_KARTKI: { t: string; w: (z: ZespolLive, m: MeczLive) => number }[] = [
  { t: "rozgrzewka poza wyznaczoną strefą mimo wcześniejszego upomnienia", w: () => 3 },
  { t: "krytyka decyzji sędziego ze strefy rozgrzewki", w: () => 4 },
  { t: "dalsza rozgrzewka po wykorzystaniu limitu zmian i zignorowane polecenie sędziego", w: (z, m) => (z.zmiany >= m.zasady.limit ? 4 : 0) },
  { t: "wbiegł na boisko bez zgody sędziego, żeby cieszyć się z gola", w: (z, m) => (m.gole.some((g) => g.klubId === z.klubId && g.min >= m.min - 1 && g.typ !== "samoboj") ? 8 : 0) },
  { t: "opóźniał wznowienie gry, przetrzymując piłkę przy linii", w: (z, m) => (m.min > 75 ? 2 : 0) },
  { t: "rozgrzewka z piłką mimo zakazu", w: () => 1 },
];
const UPOMNIENIA = [
  "rozgrzewają się za blisko linii bocznej — zostają odesłani do wyznaczonej strefy",
  "jest ich w strefie rozgrzewki za dużo — część musi wrócić na ławkę",
  "rozgrzewają się bez znaczników — kierownik drużyny dostaje polecenie, żeby je założyli",
  "jeden z nich dyskutuje z kibicami przy płocie — sędzia każe mu wrócić do strefy",
];
function rezerwowi(s: StanGry, m: MeczLive, p: PamL2R, z: ZespolLive, minZap: number, minTxt: string) {
  if (!z.lawka.length) return;
  const sd = strona(m, z), kl = s.kluby[z.klubId]?.nazwa ?? "";
  if (szansa(0.0006) && !(p.upom?.[sd])) { // upomnienie bez kartki (raz na mecz)
    (p.upom ??= {})[sd] = 1;
    m.komentarz.unshift({ min: minTxt, typ: "info", strona: sd, tekst: `🦺 ${kontrolujacy(m)} przywołuje rezerwowych ${kl}: ${wybierz(UPOMNIENIA)}.` });
    return;
  }
  const kartka = 0.00009 * (p.upom?.[sd] ? 2.2 : 1) * (z.zmiany >= m.zasady.limit ? 1.6 : 1);
  if (!szansa(kartka) || (p.ileKartek ?? 0) >= 2) return;
  const powody = POWODY_KARTKI.filter((x) => x.w(z, m) > 0);
  let r = rnd() * powody.reduce((a, x) => a + x.w(z, m), 0); let powod = powody[0].t;
  for (const x of powody) { r -= x.w(z, m); if (r <= 0) { powod = x.t; break; } }
  const kand = z.lawka.filter((id) => s.zawodnicy[id] && !z.czerwoni.includes(id) && s.zawodnicy[id].poz !== "BR");
  if (!kand.length) return;
  const id = wybierz(kand);
  p.ileKartek = (p.ileKartek ?? 0) + 1;
  if (z.zolte.includes(id)) { // druga żółta dla rezerwowego — czerwona, ale drużyna gra dalej w jedenastu
    z.zolte = z.zolte.filter((x) => x !== id); z.czerwoni.push(id); z.lawka = z.lawka.filter((x) => x !== id);
    m.kartki.push({ min: minZap, klubId: z.klubId, id, typ: "czerwona", opis: `rezerwowy — druga żółta (${powod})`, ...czasMinuty(m.polowa, m.min) });
    m.komentarz.unshift({ min: minTxt, typ: "kartka", strona: sd, tekst: `🟨🟥 Druga żółta dla rezerwowego ${nz(s, id)} — ${powod}. Musi opuścić strefę techniczną; ${kl} gra dalej w jedenastu, ale nie może go już wprowadzić.` });
    return;
  }
  z.zolte.push(id);
  m.kartki.push({ min: minZap, klubId: z.klubId, id, typ: "zolta", opis: `rezerwowy — ${powod}`, ...czasMinuty(m.polowa, m.min) });
  dolicz(m, 0.3);
  m.komentarz.unshift({ min: minTxt, typ: "kartka", strona: sd, tekst: `🟨 Żółta kartka dla rezerwowego: ${nz(s, id)} (${kl}) — ${powod}. Kartka liczy się w klasyfikacji kar jak każda inna.` });
}
