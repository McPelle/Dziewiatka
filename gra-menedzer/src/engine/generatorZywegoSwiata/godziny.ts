// Realne godziny rozpoczęcia meczów wg szczebla, dnia tygodnia, miesiąca i oświetlenia stadionu.
//  • Ekstraklasa / 1. Liga / 2. Liga — sloty transmisyjne (sobota/niedziela), mecze wieczorne pod światłami.
//  • III liga — gospodarz wybiera z typowych godzin sobota/niedziela (zwykle 11:00–17:00).
//  • IV liga i niżej — „godzina urzędowa” z komunikatu ZPN wg miesiąca (sierpień 17:00 … listopad 13:00);
//    gospodarz może grać wcześniej (np. niedziela 11:00), a bez masztów oświetleniowych mecz musi skończyć się
//    przed zmrokiem — godzina cofana do pełnej, która mieści 2 połowy, przerwę i doliczony czas przed zachodem słońca.
// Deterministyczne: klub gospodarza (FNV z id), kolejka i sezon.
import { typLigi } from "../regulyZpn";
import type { StanGry } from "../types";
import { hasz, hhmm, losZ } from "./los";
import { slonceMiasta } from "./pora";
import { terminNadawcy } from "../terminyTV"; // P87

export interface GodzinaMeczu {
  godz: string;          // „HH:MM”
  wieczor: boolean;      // mecz kończy się po zachodzie słońca — gra przy sztucznym świetle
  swiatla: boolean;      // potrzebne oświetlenie (jak wieczor; czytelna nazwa dla UI)
  zachod: string;        // zachód słońca w mieście gospodarza
  urzedowa?: string;     // godzina urzędowa ZPN w tym miesiącu (niższe ligi)
  opis: string;          // krótko po polsku, bez przypisów
}

const MIN_MECZU = 115; // 2 × 45 + 15 przerwy + doliczony czas
const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Godzina urzędowa (komunikaty ZPN: „mecze rozpoczynają się o godzinie urzędowej, chyba że gospodarz ustali wcześniejszą”). */
export function godzinaUrzedowa(d: Date): string {
  const m = d.getMonth() + 1, dz = d.getDate();
  if (m === 3) return dz < 20 ? "14:00" : "15:00";
  if (m === 4) return dz < 10 ? "15:00" : "16:00";
  if (m >= 5 && m <= 8) return "17:00";
  if (m === 9) return dz < 15 ? "17:00" : "16:00";
  if (m === 10) return dz < 15 ? "15:00" : "14:00";
  if (m === 11) return "13:00";
  return "12:00"; // grudzień–luty: mecze tylko wyjątkowo (zaległe, sztuczne boiska)
}

type Szczebel = "E" | "1L" | "2L" | "3L" | "IV" | "OKR" | "A" | "BC";
function szczebel(s: StanGry, poziom: number): Szczebel {
  if (poziom <= 1) return "E"; if (poziom === 2) return "1L"; if (poziom === 3) return "2L"; if (poziom === 4) return "3L";
  const t = typLigi(s.ligi[poziom - 1]?.nazwa ?? "");
  if (t === "IV") return "IV";
  if (t === "V" || t === "OKR") return "OKR";
  if (t === "A") return "A";
  if (t === "B" || t === "C") return "BC";
  return poziom === 5 ? "IV" : poziom === 6 ? "OKR" : poziom === 7 ? "A" : "BC";
}
export const SLOTY: Record<"E" | "1L" | "2L" | "3L", { sob: string[]; nd: string[] }> = {
  E: { sob: ["14:45", "17:30", "20:15"], nd: ["12:15", "14:45", "17:30", "14:45", "17:30"] },
  "1L": { sob: ["12:40", "15:00", "17:30", "20:00"], nd: ["12:40", "15:00", "17:30"] },
  "2L": { sob: ["12:00", "13:00", "15:00", "16:00", "17:00", "18:00"], nd: ["12:00", "13:00", "15:00", "16:00"] },
  "3L": { sob: ["11:00", "12:00", "13:00", "15:00", "16:00", "17:00"], nd: ["11:00", "12:00", "13:00", "15:00"] },
};

/** Godzina meczu z realiami polskich lig. `data` — dzień meczu. */
export function godzinaMeczuRealna(s: StanGry, domId: string, kolejka: number, data: Date): GodzinaMeczu {
  const k = s.kluby[domId]; const p = k?.poziom ?? 6;
  const sz = szczebel(s, p);
  const r = losZ(hasz(`godz:${domId}:${s.sezon}:${kolejka}`));
  const stala = losZ(hasz(`godzKlubu:${domId}`)); // przyzwyczajenia klubu (ta sama pora co tydzień)
  const nd = data.getDay() === 0;
  const sl = slonceMiasta(data, k?.miasto, k?.woj);
  const oswietlenie = k?.oswietlenie ?? p <= 3;
  let start: number; let urz: string | undefined;
  const tv = terminNadawcy(s, domId, kolejka); // P87: mecz wybrany przez nadawcę — slot transmisji (MODEL slotów, engine/terminyTV)
  if (tv) { start = min(tv.godz); r(); }
  else if (sz === "E" || sz === "1L" || sz === "2L" || sz === "3L") {
    const t = SLOTY[sz][nd ? "nd" : "sob"];
    start = min(t[Math.floor(r() * t.length)]);
  } else {
    urz = godzinaUrzedowa(data);
    const u = min(urz);
    const nawyk = stala();
    const x = r();
    if (sz === "BC" || sz === "A") {
      // niedziela: część klubów gra przed południem (11:00) albo wcześniej po południu; sobota zwykle urzędowa
      if (nd && nawyk < 0.3) start = x < 0.8 ? 11 * 60 : u;
      else if (x < 0.62) start = u;
      else if (x < 0.85) start = Math.max(11 * 60, u - 60);
      else start = Math.max(11 * 60, u - 120);
    } else {
      if (x < 0.55) start = u;
      else if (x < 0.8) start = Math.max(11 * 60, u - 60 * (1 + Math.floor(r() * 2)));
      else if (oswietlenie && sz === "IV" && x < 0.9) start = Math.max(u, 18 * 60); // mecz pod światłami (IV liga)
      else start = u;
      if (nd && nawyk < 0.15) start = 11 * 60;
    }
  }
  const koniecMax = sl.zachod + 15; // zmierzch cywilny — jeszcze widać piłkę
  let przesuniete = false;
  if (!oswietlenie && start + MIN_MECZU > koniecMax) {
    const nowy = Math.max(11 * 60, Math.floor((koniecMax - MIN_MECZU) / 60) * 60);
    przesuniete = nowy !== start; start = nowy;
  }
  const swiatla = start + MIN_MECZU > sl.zachod;
  const godz = hhmm(start);
  const opis = przesuniete ? `Bez masztów oświetleniowych mecz musi skończyć się za dnia — początek o ${godz} (zachód słońca ${hhmm(sl.zachod)}).`
    : swiatla ? (oswietlenie ? `Mecz pod światłami — zachód słońca o ${hhmm(sl.zachod)}.` : `Końcówka meczu o zmierzchu (zachód ${hhmm(sl.zachod)}).`)
    : tv ? `Termin wyznaczony przez organizatora w uzgodnieniu z nadawcą TV (${tv.organ}).`
    : urz && godz === urz ? `Godzina urzędowa w tym miesiącu.` : urz ? `Gospodarz ustalił godzinę wcześniejszą niż urzędowa (${urz}).` : `Termin ustalony przez organizatora rozgrywek.`;
  return { godz, wieczor: swiatla, swiatla, zachod: hhmm(sl.zachod), urzedowa: urz, opis };
}
