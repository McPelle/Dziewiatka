// Drużyna kibicowska klubu — rezerwy (II, III) mają tych samych kibiców co pierwsza drużyna: zgody, układy, kosy, młyn,
// grupy, flagi i oprawy liczone są dla pierwszej drużyny (1:1). Przywraca zasadę sprzed łatki 1.9 (data/kibiceSiec.ts:
// „Rezerwy dziedziczą relacje pierwszej drużyny”, scripts/kibice/README.md), którą łatka 1.9 (c9b258b6e) wyłączyła.
// Decyzja gracza (zgłoszenie „rezerwy II/III bez zgód i kos”), nie przepis — to dane kibicowskie, nie regulamin rozgrywek.
// Kolejność: pole klubu rezerwaDla (świat gry) > lista REZERWY_SIECI (dane sieci) > nazwa bez „II/III” istniejąca w świecie.
// Mecz rezerw z własną pierwszą drużyną (albo dwóch rezerw tego samego klubu) — bez relacji (ten sam klub).
// Bez importów silnika — czytają derby.ts, flagi.ts, kibice.ts, kibiceRelacje/*, trybunyKibicow/*.
import { REZERWY_SIECI } from "../../data/relacjeKibicowSiec";
import type { Klub, StanGry } from "../types";
import { podpisKlubow } from "../podpisKlubow";

const RE_REZ = /\s+(II|III)(?=\s|$)/;
/** Rezerwy zapisane w tabelach inaczej niż pierwsza drużyna z tej samej miejscowości (PK133). */
const INNA_PISOWNIA: Record<string, string> = { "Termalica Bruk-Bet II Nieciecza": "Bruk-Bet Termalica Nieciecza", "Ekoball II Sanok": "Ekoball Stal Sanok", "Energia II Kozienice": "ENEA KS Energia Kozienice", "Trzciana 2000 II": "LKS Trzciana 2000", "Termy II Poddębice": "Termy Ner Poddębice",
  "Tuchovia II Tuchów/Biała Lubaszowa": "Tuchovia Tuchów", "Piast II Żerniki": "Piast Żerniki-Wrocław", "Ogrodnik II Chróścina Nyska/Czarnolas": "Ogrodnik Chróścina Nyska", "Gmina II Miękinia": "UKS Gminy Miękinia" };
/** Nazwa pierwszej drużyny z samej nazwy (lista sieci albo nazwa bez „II/III”) — gdy klubu nie ma w świecie. */
export const nazwaPierwszejDruzyny = (n: string): string => INNA_PISOWNIA[n] ?? REZERWY_SIECI[n] ?? (RE_REZ.test(n) ? n.replace(RE_REZ, "").trim() : n);

const _poNazwie = new WeakMap<object, { n: string; m: Map<string, Klub> }>(); // n: podpis klubów (sesja 2: zmiana nazwy = nowa mapa)
function pierwszaPoNazwie(s: StanGry, n: string): Klub | undefined {
  const ile = podpisKlubow(s.kluby); let c = _poNazwie.get(s.kluby);
  if (!c || c.n !== ile) { const m = new Map<string, Klub>(); for (const k of Object.values(s.kluby)) if (k && !k.rezerwaDla && !m.has(k.nazwa)) m.set(k.nazwa, k); c = { n: ile, m }; _poNazwie.set(s.kluby, c); }
  return c.m.get(n);
}

/** Klub, którego kibice „są” kibicami danego klubu: dla rezerw — pierwsza drużyna, dla pozostałych — ten sam klub. */
export function druzynaKibicow(s: StanGry, k: Klub): Klub {
  if (k.rezerwaDla) { const m = s.kluby[k.rezerwaDla]; if (m && m !== k) return m.rezerwaDla ? druzynaKibicow(s, m) : m; }
  const p = nazwaPierwszejDruzyny(k.nazwa);
  if (p !== k.nazwa) { const m = pierwszaPoNazwie(s, p); if (m && m.id !== k.id) return m; }
  return k;
}
/** To samo po identyfikatorze (brak klubu → undefined). */
export const druzynaKibicowId = (s: StanGry, id: string): Klub | undefined => { const k = s.kluby[id]; return k ? druzynaKibicow(s, k) : undefined; };
/** Nazwa drużyny kibicowskiej po nazwie klubu (świat gry, a bez stanu — lista sieci / nazwa bez „II/III”). */
export function nazwaKibicow(s: StanGry | undefined, n: string): string {
  if (s) { const k = Object.values(s.kluby).find((x) => x?.nazwa === n); if (k) return druzynaKibicow(s, k).nazwa; }
  return nazwaPierwszejDruzyny(n);
}
