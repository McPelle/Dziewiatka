// Procedura licencyjna na obecny szczebel (Ekstraklasa, 1., 2. i 3. Liga) — terminy, kryteria, nadzory, odwołanie.
// Źródła (tylko w kodzie):
// • Podręczniki licencyjne PZPN 2026/27: Ekstraklasa (uchwała VI/133 z 10.12.2025), 1. Liga (I/5 z 30.01.2026),
//   2. Liga (I/6 z 30.01.2026), Przepisy licencyjne 3. Ligi (IV/67 z 22.04.2026): wniosek i większość dokumentów do
//   31 marca roku rozpoczęcia sezonu licencyjnego; kryteria prawne, sportowe, infrastrukturalne, personalne i finansowe;
//   kryteria „A” — niespełnienie = odmowa, „B” — środki kontroli (nadzór), „C” — zalecenia.
// • Decyzje Komisji ds. Licencji Klubowych PZPN na 2026/27 — koniec kwietnia 2026 (np. licencje z nadzorem
//   infrastrukturalnym dla trzech klubów Ekstraklasy, nadzór infrastrukturalny i finansowy dla jednego), odwołania do
//   Komisji Odwoławczej ds. Licencji Klubowych w maju (np. klub 2. Ligi z licencją po odwołaniu). Kary za
//   niespełnione kryterium bezpieczeństwa (np. za każdy mecz u siebie) — tu tylko jako opis w nadzorze.
// • Lechia Gdańsk 2025/26 — licencja z nadzorem finansowym i 5 pkt ujemnymi za zaległości (przykład środka kontroli).
// Procedura licencji na WYŻSZY szczebel (awans, pojemność stadionu, stadion zastępczy) jest w engine/licencjaKlubu.ts.
import { brakKapitalu } from "../finansowanie"; // P88
import { minPojemnoscLicencji, pojemnoscMeczowa } from "../licencjaKlubu";
import { wymaganaLicencja } from "../licencje";
import { KASA_START } from "../generatorFinansow/stawki";
import { wydzial } from "../wydzialGier";
import { brakiMurawy } from "../murawa/licencja";
import { dataGry } from "../extranet";
import type { Klub, StanGry } from "../types";
import { maMonitoring, maOswietlenie } from "../sezon";
import { odmSlowo } from "../losuj";
import { przepisyStan, type LicencjaSezonu, type WynikLicencji } from "./typy";
import { wLidze } from "../audyt2026/ligi";

const RANGA_LIC: Record<string, number> = { C: 0, B: 1, A: 2, PRO: 3 };
export const NAZWA_WYNIKU: Record<WynikLicencji, string> = {
  bez_nadzoru: "licencja bez nadzoru",
  nadzor_infra: "licencja z nadzorem infrastrukturalnym",
  nadzor_fin: "licencja z nadzorem finansowym",
  nadzor_oba: "licencja z nadzorem infrastrukturalnym i finansowym",
  odmowa: "odmowa licencji",
};
export const KOMISJA = "Komisja ds. Licencji Klubowych PZPN";
export const KOMISJA_ODW = "Komisja Odwoławcza ds. Licencji Klubowych PZPN";

// ——— Łatka 1.17: kryteria z podręczników licencyjnych 2026/27 (PLE — Ekstraklasa, PL1 — 1. Liga, PL2 — 2. Liga, PL3 — 3. Liga) ———
/** Natężenie oświetlenia (Ev, lx): PLE I.10 1600 (zasilanie awaryjne 800), PL1 1400, PL2 800, PL3 500. */
export const LUKSY_LICENCJI: Record<number, number> = { 1: 1600, 2: 1400, 3: 800, 4: 500 };
export const wymogLuksow = (poziom: number) => LUKSY_LICENCJI[poziom] ?? 0;
/** Natężenie oświetlenia stadionu klubu: zapisane (lx) albo — gdy klub ma maszty bez pomiaru — na poziomie wymogu jego szczebla. */
export function luksyKlubu(k: Klub): number { return k.oswietlenieLx ?? (maOswietlenie(k) ? wymogLuksow(Math.min(4, Math.max(1, k.poziom))) : 0); }
/** Zespoły młodzieżowe: PLE S.02 — 5 (U-10, U-13, U-15, U-17, U-18/U-19 albo rezerwy z ≥ 70% zawodników do 21 lat),
 *  PL1/PL2 — 4 (U-13, U-15, U-17, U-18/U-19), PL3 S.01 — 3. */
export const ZESPOLY_MLODZIEZOWE: Record<number, number> = { 1: 5, 2: 4, 3: 4, 4: 3 };
/** Liczba zespołów młodzieżowych klubu — model gry: poziom akademii (1–5) + 1. */
export const zespolyMlodziezoweKlubu = (k: Klub) => Math.min(6, (k.akademia ?? 1) + 1);
/** PLE I.18 A: sektor gości co najmniej 5% udostępnionych miejsc (Ekstraklasa; dla 1.–3. Ligi wartości nie sprawdzono). */
export const SEKTOR_GOSCI_MIN = 0.05;
/** Monitoring wizyjny: PLE I.23 A, PL2 I.22 A (wymóg do 2. Ligi włącznie). */
export const monitoringWymagany = (poziom: number) => poziom <= 3;
/** PLE pkt 6.2.4 (i odpowiedniki PL1–PL3): widełki kar Komisji ds. Licencji — kwota (zł) i punkty ujemne.
 *  Punkty dla 1. i 2. Ligi — w podręcznikach nie odczytano osobnych widełek (null). */
export const WIDELKI_KAR_LICENCYJNYCH: Record<number, { kwota: [number, number]; pkt: [number, number] | null }> = {
  1: { kwota: [5_000, 1_000_000], pkt: [1, 10] }, 2: { kwota: [1_000, 200_000], pkt: null }, 3: { kwota: [1_000, 200_000], pkt: null }, 4: { kwota: [100, 5_000], pkt: [1, 6] },
};
/** F.09: zaległości na 30 września → obowiązkowo punkty ujemne w bieżącym sezonie (w widełkach szczebla; bez widełek — minimum 1). */
export function punktyF09(poziom: number, zaleglosci: number): number {
  if (zaleglosci <= 0) return 0;
  const w = WIDELKI_KAR_LICENCYJNYCH[poziom]?.pkt ?? [1, 1];
  return Math.min(w[1], Math.max(w[0], Math.ceil(zaleglosci / 100_000)));
}

/** Czy klub gracza przechodzi procedurę licencyjną PZPN (szczebel centralny). */
export const licencjaCyklAktywny = (s: StanGry) => { const k = s.kluby[s.mojKlub]; return !!k && k.poziom >= 1 && k.poziom <= 4 && !s.zwolniony; };

/** Kryteria, które klub gracza dziś by oblał (do UI i decyzji). */
export function brakiLicencyjne(s: StanGry): { infra: string[]; fin: string[]; personel: string[] } {
  const k = s.kluby[s.mojKlub];
  const infra: string[] = [], fin: string[] = [], personel: string[] = [];
  if (!k) return { infra, fin, personel };
  const min = minPojemnoscLicencji(k.poziom), ma = pojemnoscMeczowa(s, k);
  if (ma < min) infra.push(`stadion: ${ma.toLocaleString("pl-PL")} ${odmSlowo(ma, "miejsce siedzące", "miejsca siedzące", "miejsc siedzących")}, wymóg ${min.toLocaleString("pl-PL")}`);
  { const lx = luksyKlubu(k), wym = wymogLuksow(k.poziom); if (wym && lx < wym) infra.push(`oświetlenie: ${lx} lx, wymóg ${wym} lx`); } // łatka 1.17: luksy osobno od podgrzewania
  if (monitoringWymagany(k.poziom) && !maMonitoring(k)) infra.push("brak systemu monitoringu wizyjnego stadionu");
  if (k.poziom <= 1 && (s.sektorGosciProcent ?? 0.06) < SEKTOR_GOSCI_MIN) infra.push(`sektor gości poniżej ${Math.round(SEKTOR_GOSCI_MIN * 100)}% udostępnionych miejsc`);
  { const ile = zespolyMlodziezoweKlubu(k), wym = ZESPOLY_MLODZIEZOWE[k.poziom]; if (wym && ile < wym) personel.push(`zespoły młodzieżowe: ${ile}, wymóg ${wym}`); }
  if (s.murawa?.klubId === k.id) for (const b of brakiMurawy(s.murawa, k.poziom, s.murawa.pamiec.ostatniNr)) if (!(b.startsWith("podgrzewana murawa") && infra.some((x) => x.includes("podgrzewana")))) infra.push(b); // engine/murawa: wymiary, nawierzchnia, podgrzewanie z protokołem i okresem obowiązkowym
  if (k.kasa < 0) fin.push(`ujemne saldo klubu (${Math.round(k.kasa).toLocaleString("pl-PL")} zł) — brak zaświadczeń o niezaleganiu`);
  if ((wydzial(s).zaleglosci ?? 0) > 0) fin.push("zaległości wobec zawodników");
  { const kw = brakKapitalu(s); if (kw) fin.push(kw); } // P88: zasada kapitału własnego netto (kredyty i faktoring obniżają, pożyczka podporządkowana właściciela nie)
  const wym = wymaganaLicencja(k.poziom, s.ligi[k.poziom - 1]?.nazwa, s.sciezka);
  if ((RANGA_LIC[s.trenerLicencja ?? "C"] ?? 0) < (RANGA_LIC[wym] ?? 0)) personel.push(`pierwszy trener bez licencji UEFA ${wym === "PRO" ? "Pro" : wym}`);
  if (s.personel?.klubId === s.mojKlub) for (const b of s.personel.brakiLicencji ?? []) if (!personel.includes(b)) personel.push(b); // kryteria personalne sztabu i personelu (generatorSztabu: lekarz, SLO, bezpieczeństwo, rzecznik, koordynator, licencje asystentów)
  return { infra, fin, personel };
}

/** Po kolejce: terminy procedury wg daty gry (styczeń — przypomnienie, 31 marca — wniosek, koniec kwietnia — decyzja, maj — odwołanie). */
export function cyklLicencyjny(s: StanGry): string[] {
  const st = przepisyStan(s);
  const out: string[] = [];
  const k = s.kluby[s.mojKlub];
  // kara punktowa z procedury z poprzedniego sezonu — nakładana po starcie nowego sezonu (silnik zeruje kary przy przełomie)
  if (k && st.licencja && st.licencja.sezon === s.sezon - 1 && st.licencja.odwolanie === "oddalone" && !(st.licencja as LicencjaSezonu & { karaNalozona?: boolean }).karaNalozona) {
    k.karaPunktowa = (k.karaPunktowa ?? 0) + 5; (st.licencja as LicencjaSezonu & { karaNalozona?: boolean }).karaNalozona = true;
    out.push(`⚖️ ${KOMISJA}: warunek licencji — 5 punktów ujemnych w tabeli tego sezonu za nieuregulowane zobowiązania.`);
  }
  if (!licencjaCyklAktywny(s) || !k) return out;
  const d = dataGry(s); const rok = s.sezon + 1; // procedura toczy się wiosną (rok kalendarzowy sezon+1)
  // łatka 1.17 — kryterium F.09: stan zobowiązań na 30 września; zaległości → punkty ujemne w bieżącym sezonie
  { const xs = st as typeof st & { f09?: number }; const zal = wydzial(s).zaleglosci ?? 0;
    if (xs.f09 !== s.sezon && d.getTime() >= new Date(s.sezon, 8, 30).getTime() && d.getTime() < new Date(s.sezon + 1, 0, 1).getTime()) {
      xs.f09 = s.sezon; const pkt = punktyF09(k.poziom, zal);
      if (pkt) { k.karaPunktowa = (k.karaPunktowa ?? 0) + pkt; out.push(`⚖️ ${KOMISJA}: kontrola zobowiązań na 30 września — zaległości wobec zawodników. ${pkt === 1 ? "1 punkt ujemny" : `${pkt} punkty ujemne`} w tabeli tego sezonu.`); }
    } }
  const dzis = d.getTime();
  const T = (m: number, dz: number) => new Date(rok, m - 1, dz).getTime();
  let L = st.licencja;
  if (!L || L.sezon !== s.sezon) { if (dzis < T(1, 1)) return out; L = st.licencja = { sezon: s.sezon, etap: "brak", szczebel: k.poziom, braki: [] }; }
  const nazwa = s.ligi[k.poziom - 1]?.nazwa ?? "obecny szczebel";
  if (L.etap === "brak" && dzis >= T(1, 1)) {
    L.etap = "wniosek";
    out.push(`📑 ${KOMISJA}: rusza procedura licencyjna na sezon ${rok}/${String((rok + 1) % 100).padStart(2, "0")} (${nazwa}). Wniosek i dokumenty — do 31 marca: statut i odpis z KRS, zaświadczenia o niezaleganiu z ZUS i US, sprawozdanie finansowe, umowa na stadion, licencje sztabu, lista drużyn młodzieżowych.`);
  }
  if (L.etap === "wniosek" && dzis >= T(3, 31)) {
    L.etap = "zlozony";
    const b = brakiLicencyjne(s); L.braki = [...b.infra, ...b.fin, ...b.personel];
    out.push(`📨 Wniosek licencyjny złożony w terminie.${L.braki.length ? ` Kierownik ds. licencji ostrzega przed brakami: ${L.braki.join("; ")}.` : " Komplet dokumentów — bez uwag."}`);
  }
  if (L.etap === "zlozony" && dzis >= T(4, 25)) {
    L.etap = "decyzja";
    const b = brakiLicencyjne(s); L.braki = [...b.infra, ...b.fin, ...b.personel];
    const glebokiDlug = k.kasa < -KASA_START[Math.min(KASA_START.length - 1, k.poziom - 1)] * 0.5 && (wydzial(s).zaleglosci ?? 0) > 0;
    L.wynik = glebokiDlug ? "odmowa" : b.infra.length && b.fin.length ? "nadzor_oba" : b.infra.length ? "nadzor_infra" : b.fin.length ? "nadzor_fin" : "bez_nadzoru";
    if (L.wynik !== "bez_nadzoru") s.zarzad = Math.max(0, s.zarzad - (L.wynik === "odmowa" ? 10 : 3));
    out.push(L.wynik === "odmowa"
      ? `⛔ ${KOMISJA}: odmowa licencji na grę ${wLidze(nazwa)} (zadłużenie i zaległości wobec zawodników). Klub składa odwołanie do komisji odwoławczej — do maja trzeba uregulować zobowiązania.`
      : `${L.wynik === "bez_nadzoru" ? "✅" : "🟡"} ${KOMISJA}: ${NAZWA_WYNIKU[L.wynik]} na grę ${wLidze(nazwa)}.${L.braki.length ? (L.wynik === "bez_nadzoru" ? ` Zalecenia komisji (bez wpływu na licencję): ${L.braki.join("; ")}.` : ` Do poprawy: ${L.braki.join("; ")}.`) : ""}${L.wynik === "nadzor_fin" || L.wynik === "nadzor_oba" ? " Nadzór finansowy: kwartalne sprawozdania i plan spłaty zobowiązań." : ""}${L.wynik === "nadzor_infra" || L.wynik === "nadzor_oba" ? " Nadzór infrastrukturalny: harmonogram modernizacji obiektu do kontroli komisji." : ""}`);
    (st.licencjeHist ??= []).push({ sezon: s.sezon, wynik: L.wynik }); st.licencjeHist = st.licencjeHist.slice(-12);
    if (L.wynik !== "odmowa") L.etap = "ostateczna";
  }
  if (L.etap === "decyzja" && L.wynik === "odmowa" && dzis >= T(5, 15)) {
    L.etap = "ostateczna";
    L.odwolanie = k.kasa >= 0 ? "uwzglednione" : "oddalone";
    out.push(L.odwolanie === "uwzglednione"
      ? `✅ ${KOMISJA_ODW}: odwołanie uwzględnione — zobowiązania uregulowane, licencja z nadzorem finansowym.`
      : `🟠 ${KOMISJA_ODW}: licencja z nadzorem finansowym pod warunkiem — 5 punktów ujemnych na start przyszłego sezonu i plan spłaty zaległości.`);
  }
  return out;
}
