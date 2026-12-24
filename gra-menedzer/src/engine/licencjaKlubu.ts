// Licencja klubowa jako warunek awansu (R101) i stadion zastępczy (R102) — realia PZPN.
// • Podręczniki licencyjne PZPN (Ekstraklasa 2026/27 — uchwała VI/133 z 10.12.2025; 1. Liga 2025/26; 2. Liga 2025/26):
//   klub ubiega się o licencję na szczebel, na którym może grać w kolejnym sezonie — także wyższy (awans). Wniosek składa się
//   zimą, Komisja ds. Licencji Klubowych decyduje wiosną (w kwietniu, z prawem odwołania).
// • Klub bez licencji na wyższy szczebel nie awansuje i nie może przystąpić do baraży o awans (np. kwiecień 2026 — Wieczysta
//   Kraków bez licencji na Ekstraklasę za kryterium infrastrukturalne; PAP, Flashscore) — miejsce zajmuje kolejna drużyna.
// • Obiekt nie musi być własny: klub wskazuje stadion, z którego korzysta na podstawie umowy (np. Puszcza Niepołomice grała
//   w Ekstraklasie na stadionie Cracovii; dwa krakowskie kluby wskazały ten sam stadion we wnioskach na 2026/27).
//   Licencja bywa przyznawana z nadzorem infrastrukturalnym.
// Gra sprawdza kryterium pojemności stadionu (miejsca siedzące) wobec szczebla, o który klub gracza może walczyć.
// 2.1.20 P89: także oświetlenie (PLE I.10 A: 1600 lx; PL1 I.10 A: 1400 lx; PL2/PL3 — przepisyPzpn/licencjaCykl), podgrzewana
// murawa (PLE i PL1 I.16 A) i monitoring wizyjny (PLE I.23 A, PL1 I.23 A, PL2 I.22 A) — dla KAŻDEGO klubu, który wywalczył awans
// (gracz i AI). Kryterium ocenia się tylko, gdy obiekt klubu jest opisany w grze (brak danych = bez zarzutu).
import { polowaLigi } from "./kalendarz";
import type { Klub, StanGry } from "./types";
import { odm } from "./losuj";
import { zKlubem } from "./odmiana";
import { odlegloscDrogowa } from "../data/miasta";
import { wojKlubu } from "./regiony";
import { wLidze } from "./audyt2026/ligi";
import { LUKSY_LICENCJI } from "./przepisyPzpn/licencjaCykl";

/** Minimalna liczba miejsc siedzących wg szczebla (1 = Ekstraklasa): PZPN 2026/27 — ESA 4500 (1000 zadaszonych),
 *  1. Liga 2000, 2. Liga 900, 3. Liga 500. Niżej — bez wymogu pojemności w licencji. */
export const LIC_POJEMNOSC = [4500, 2000, 900, 500, 0, 0, 0, 0, 0];
export const minPojemnoscLicencji = (poziom: number) => LIC_POJEMNOSC[Math.max(0, Math.min(poziom - 1, LIC_POJEMNOSC.length - 1))];

/** 2.1.20 P89: braki infrastrukturalne obiektu wobec szczebla `cel` (opisane kryteria A podręczników licencyjnych). */
export function brakiInfraObiektu(k: Klub, cel: number): string[] {
  const b: string[] = []; const min = minPojemnoscLicencji(cel);
  if (k.pojemnosc != null && k.pojemnosc < min) b.push(`pojemność ${k.pojemnosc.toLocaleString("pl")} miejsc (wymóg ${min.toLocaleString("pl")} siedzących)`);
  const wym = LUKSY_LICENCJI[cel] ?? 0; const lx = k.oswietlenieLx ?? (k.oswietlenie === false ? 0 : undefined);
  if (wym && lx != null && lx < wym) b.push(lx ? `oświetlenie ${lx} lx (wymóg ${wym} lx)` : `brak oświetlenia (wymóg ${wym} lx)`);
  if (cel <= 2 && k.murawa && k.murawa !== "podgrzewana") b.push("brak podgrzewanej murawy");
  if (cel <= 3 && k.monitoring === false) b.push("brak monitoringu wizyjnego");
  return b;
}
/** Decyzja licencyjna na szczebel `cel` (gracz i AI, ta sama): własny obiekt bez braków — licencja; z brakami — stadion
 *  zastępczy w województwie, który je spełnia (licencja z nadzorem infrastrukturalnym); bez takiego obiektu — odmowa. */
export function ocenaLicencjiAwansu(s: StanGry, k: Klub, cel: number): { przyznana: boolean; zastepczyId?: string; braki: string[] } {
  const braki = brakiInfraObiektu(k, cel); if (!braki.length) return { przyznana: true, braki };
  const zast = znajdzStadionZastepczy(s, k, minPojemnoscLicencji(cel), cel);
  return zast ? { przyznana: true, zastepczyId: zast.id, braki } : { przyznana: false, braki };
}
/** Czy klub (gracz albo AI) traci awans z powodu licencji. Gracz — decyzja z procedury (s.licencjaAwans); AI — ta sama ocena. */
export function brakLicencjiNaAwansKlubu(s: StanGry, klubId: string): boolean {
  if (klubId === s.mojKlub) return brakLicencjiNaAwans(s);
  const k = s.kluby[klubId]; if (!k || k.poziom < 2 || k.poziom > 5) return false;
  return !ocenaLicencjiAwansu(s, k, k.poziom - 1).przyznana;
}

/** Najbliższy stadion w tym samym województwie spełniający wymóg pojemności (umowa na korzystanie ze stadionu).
 *  2.1.20: z `cel` — obiekt bez braków infrastrukturalnych na ten szczebel. */
export function znajdzStadionZastepczy(s: StanGry, k: Klub, minPoj: number, cel?: number): Klub | undefined {
  const woj = wojKlubu(k);
  let best: Klub | undefined; let bestD = Infinity;
  for (const x of Object.values(s.kluby)) {
    if (x.id === k.id || x.rezerwaDla === k.id || x.pozaLiga || (x.pojemnosc ?? 0) < minPoj || (cel != null && brakiInfraObiektu(x, cel).length)) continue;
    if (woj && wojKlubu(x) !== woj) continue;
    const d = x.miasto === k.miasto ? 0 : odlegloscDrogowa(k.miasto, x.miasto, k.woj, x.woj);
    if (d < bestD) { bestD = d; best = x; }
  }
  return best;
}

/** Pojemność obiektu, na którym klub rozgrywa mecze u siebie (własny albo zastępczy). */
export function pojemnoscMeczowa(s: StanGry, k: Klub): number {
  const z = k.stadionZastepczy ? s.kluby[k.stadionZastepczy.klubId] : undefined;
  return z ? Math.max(k.pojemnosc ?? 0, z.pojemnosc ?? 0) : k.pojemnosc ?? 0;
}

/** Procedura licencyjna klubu gracza na wyższy szczebel (wołana co kolejkę z tydzienRealiow): zimą informacja o wymogach,
 *  wiosną decyzja. Wynik zapisany w s.licencjaAwans (sezon, przyznana, stadion zastępczy). */
export function proceduraLicencyjna(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k || k.poziom < 2 || k.poziom > 5) return out; // awans na szczebel centralny (ESA, 1., 2. i 3. Liga — IV liga: proces nadzwyczajny, System licencyjny PZPN 2026/27 pkt 3.6)
  const cel = k.poziom - 1, min = minPojemnoscLicencji(cel), ma = k.pojemnosc ?? 0;
  const inne = brakiInfraObiektu(k, cel).filter((x) => !x.startsWith("pojemność")); // 2.1.20 P89: oświetlenie, murawa, monitoring
  const nazwaCel = s.ligi[cel - 1]?.nazwa ?? `${cel}. poziom`;
  const komisja = "Komisja ds. Licencji Klubowych PZPN";
  const pol = polowaLigi(s, undefined, n);
  if (r === pol - 1) {
    if (inne.length) out.push(`📑 Wniosek licencyjny (${komisja}): na grę ${wLidze(nazwaCel)} obiekt nie spełnia kryteriów infrastrukturalnych: ${inne.join(", ")}. Do decyzji wiosną — modernizacja albo umowa na stadion zastępczy.`);
    out.push(ma >= min
      ? `📑 Wniosek licencyjny (${komisja}): klub ubiega się także o licencję na grę ${wLidze(nazwaCel)} — stadion na ${odm(ma, "miejsce", "miejsca", "miejsc")} spełnia wymóg ${min.toLocaleString("pl")} miejsc.`
      : `📑 Wniosek licencyjny (${komisja}): licencja na grę ${wLidze(nazwaCel)} wymaga stadionu z min. ${min.toLocaleString("pl")} miejscami siedzącymi — wasz ma ${ma.toLocaleString("pl")}. Do decyzji wiosną rozbudujcie trybuny (Stadion → budowy) albo komisja oceni umowę na stadion zastępczy w województwie. Bez licencji nie ma awansu ani baraży o awans.`);
  }
  if (r === n - 6 && s.licencjaAwans?.sezon !== s.sezon) {
    if (ma >= min && !inne.length) {
      s.licencjaAwans = { sezon: s.sezon, przyznana: true };
      out.push(`✅ ${komisja}: licencja na grę ${wLidze(nazwaCel)} przyznana — w razie awansu klub może grać na własnym stadionie.`);
    } else {
      const zast = znajdzStadionZastepczy(s, k, min, cel);
      if (zast) {
        s.licencjaAwans = { sezon: s.sezon, przyznana: true, zastepczyId: zast.id };
        out.push(`🟡 ${komisja}: licencja na grę ${wLidze(nazwaCel)} przyznana z nadzorem infrastrukturalnym — wasz stadion na ${odm(ma, "miejsce", "miejsca", "miejsc")} nie spełnia wymogu ${min.toLocaleString("pl")} miejsc, więc w razie awansu mecze u siebie rozegracie na obiekcie „${zast.stadion}” (${zast.miasto}, ${odm(zast.pojemnosc ?? 0, "miejsce", "miejsca", "miejsc")}) na podstawie umowy ${zKlubem(zast.nazwa)} — do czasu rozbudowy własnego obiektu.`);
      } else {
        s.licencjaAwans = { sezon: s.sezon, przyznana: false };
        out.push(`⛔ ${komisja}: odmowa licencji na grę ${wLidze(nazwaCel)} — stadion ma ${odm(ma, "miejsce", "miejsca", "miejsc")} (wymóg ${min.toLocaleString("pl")}), a w województwie nie ma obiektu, z którego klub mógłby korzystać. Nawet zajmując miejsce premiowane awansem, nie awansujecie ani nie zagracie w barażach — miejsce przejdzie na kolejną drużynę.`);
      }
    }
  }
  return out;
}

/** Czy klub gracza ma w tym sezonie prawo do awansu (licencja). Brak decyzji = brak przeszkód (stare zapisy, niższe szczeble). */
export function brakLicencjiNaAwans(s: StanGry): boolean {
  return s.licencjaAwans?.sezon === s.sezon && !s.licencjaAwans.przyznana;
}
