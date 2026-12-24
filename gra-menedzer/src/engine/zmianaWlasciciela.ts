// 2.1.20 P85: zmiana właściciela klubu — sprzedaż klubu (spółki) nowemu inwestorowi z celem: szybki awans albo oszczędności.
// Jedna reguła dla każdego klubu piramidy (gracz i AI, obie kariery), na przełomie sezonu.
// Źródła (tylko w kodzie): System licencyjny dla klubów Ekstraklasy 2026/27 (uchwała Zarządu PZPN VI/133 z 10.12.2025):
//  • pkt 4.1.11 — zmiana właściciela (zbycie akcji) dopuszczalna na zasadach ogólnych;
//  • pkt 4.1.12 — klub informuje Komisję ds. Licencji Klubowych PZPN o zbyciu akcji w ciągu 3 dni roboczych;
//  • pkt 4.1.13–4.1.14 — zbycie ≥ 20% akcji (albo zmiana podmiotu kontrolującego) od 1 kwietnia do końca sezonu licencyjnego:
//    Komisja z urzędu weryfikuje licencję (do 14 dni od otrzymania dokumentów) i może ją cofnąć;
//  • pkt 12.16 lit. k — zmiana struktury właścicielskiej to zdarzenie, które klub zgłasza licencjodawcy.
// MODEL GRY (bez źródła na częstość sprzedaży klubów w Polsce): szansa 3% na sezon (6%, gdy klub ma dług), tylko kluby-spółki
// i kluby inwestora; profil nabywcy 55% „szybki awans” (dokapitalizowanie 20–35% rocznych przychodów planu, księgowane jako
// „właściciel”), 45% „oszczędności” (bez dopłat, presja na koszty). Konflikt z kibicami i miastem — przy profilu oszczędnym
// i przy klubie z obiektem gminnym (komunikat; w karierze menedżera także zaufanie kibiców i zarządu).
import type { Klub, StanGry } from "./types";
import { haszDna } from "./dna";
import { budzetKlubu, wlascicielKlubu } from "./generatorFinansow/budzet";
import { firmaDuza, firmaLokalna } from "./generatorFinansow/firmy";
import { ksieguj } from "./ksiegaFinansow/ksiega";
import { zl } from "./losuj";
import { przytnijSkrzynke } from "./skrzynka";

export type ProfilInwestora = "awans" | "oszczednosci";
export interface ZmianaWlasciciela { sezon: number; klubId: string; nabywca: string; profil: ProfilInwestora; kwota: number }
export const SZANSA_SPRZEDAZY = 0.03, SZANSA_SPRZEDAZY_DLUG = 0.06;

const u = (k: string) => (haszDna(k) % 100000) / 100000;
function wiad(s: StanGry, tekst: string) { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst }); przytnijSkrzynke(s); }

/** Czy klub zmienia właściciela w tym sezonie i z jakim profilem (ta sama reguła dla wszystkich klubów). */
export function sprzedazKlubu(s: StanGry, k: Klub): { profil: ProfilInwestora; nabywca: string; kwota: number } | null {
  if (k.pozaLiga || k.pozaPiramida || k.wycofany || k.rezerwaDla) return null;
  const wl = wlascicielKlubu(k); if (wl !== "spolka" && wl !== "inwestor") return null;
  if (u(`wl-sprzedaz:${k.id}:${s.sezon}`) >= (k.kasa < 0 ? SZANSA_SPRZEDAZY_DLUG : SZANSA_SPRZEDAZY)) return null;
  const profil: ProfilInwestora = u(`wl-profil:${k.id}:${s.sezon}`) < 0.55 ? "awans" : "oszczednosci";
  const firma = (k.poziom <= 3 ? firmaDuza : firmaLokalna)("inwestor", k.id, s.sezon).nazwa;
  const kwota = profil === "awans" ? Math.round((budzetKlubu(s, k).przychodyRazem * (0.2 + 0.15 * u(`wl-kwota:${k.id}:${s.sezon}`))) / 1000) * 1000 : 0;
  return { profil, nabywca: firma, kwota };
}

/** Przełom sezonu: sprzedaże klubów. Zwraca liczbę zmian. */
export function przelomWlascicieli(s: StanGry): number {
  let n = 0; const lista = (s.zmianyWlascicieli ??= []);
  for (const k of Object.values(s.kluby)) {
    const x = sprzedazKlubu(s, k); if (!x) continue;
    k.wlasciciel = "inwestor";
    if (x.kwota > 0) { k.kasa += x.kwota; if (s.ksiega?.kluby[k.id]) ksieguj(s, k.id, x.kwota, "wlasciciel"); }
    lista.push({ sezon: s.sezon, klubId: k.id, ...x }); n++;
    const gracz = k.id === s.mojKlub;
    const lic = k.poziom === 1 ? " Klub zawiadomił Komisję ds. Licencji Klubowych PZPN (3 dni robocze); przy zbyciu co najmniej 20% akcji komisja z urzędu weryfikuje licencję." : "";
    const cel = x.profil === "awans" ? `cel: szybki awans, dokapitalizowanie ${zl(x.kwota)}` : "cel: oszczędności — bez dopłat, cięcie kosztów";
    if (gracz) {
      if (!s.karieraZawodnika) {
        s.zarzad = Math.max(0, Math.min(100, s.zarzad + (x.profil === "awans" ? -6 : -3))); // nowy właściciel — nowe oczekiwania
        if (x.profil === "oszczednosci") s.zaufanieKibicow = Math.max(0, (s.zaufanieKibicow ?? 50) - 8);
      }
      wiad(s, `🏢 Zmiana właściciela: ${k.nazwa} przejmuje ${x.nabywca} (${cel}).${x.profil === "oszczednosci" ? " Kibice protestują przeciw oszczędnościom, miasto pyta o przyszłość klubu i obiektu." : " Kibice czekają na wzmocnienia, a zarząd na szybkie wyniki."}${lic}`);
    } else if (k.poziom <= 2) wiad(s, `🏢 ${k.nazwa} ma nowego właściciela — ${x.nabywca} (${cel}).`);
  }
  if (lista.length > 40) s.zmianyWlascicieli = lista.slice(-40);
  return n;
}
