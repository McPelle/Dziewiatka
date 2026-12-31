// Wyjazdy kibiców: ilu pojedzie (szczebel, renoma, siła sceny, odległość drogowa, derby/kosa, zgoda, pogoda, pojemność
// sektora gości), czym (pieszo, auta, busy, autokary, pociąg specjalny/rejsowy), czy z eskortą, czy sektor zamknięto,
// czy po drodze dosiada się zgoda. Wszystko deterministyczne z ziarna meczu.
import { odlegloscDrogowa } from "../../data/miasta";
import { dopKlubu } from "../odmiana";
import { druzynaKibicow } from "../kibiceRelacje/druzyna";
import { mnoznikWyjazdu, skadJada } from "../mapaKibicow";
import type { Klub, StanGry } from "../types";
import { Los } from "./los";
import { ekipyWsparcia } from "../kibiceRelacje/wsparcie";
import { relacjaMeczu } from "./relacje";
import { czysc, D, liczNarz, lp } from "./tekst";
import { silaSceny } from "./tozsamosc";
import type { Wyjazd } from "./typy";

const BAZA = [1400, 600, 260, 110, 45, 22, 12, 7, 4, 3];

export interface OpcjeWyjazdu { pogoda?: string; miejsca?: number /* pojemność sektora gości */; puchar?: boolean; liczba?: number /* liczba ustalona przez wywołującego (np. sektor gości w meczu na żywo) */ }

export function wyjazdKibicow(s: StanGry, gosc: Klub, gospodarz: Klub, o: OpcjeWyjazdu = {}): Wyjazd {
  const L = new Los(`wyjazd:${gosc.id}:${gospodarz.id}:${s.sezon}:${s.kolejka}`);
  const d = Math.round(odlegloscDrogowa(gosc.miasto, gospodarz.miasto, gosc.woj, gospodarz.woj));
  const rel = relacjaMeczu(s, gospodarz, gosc);
  const sila = silaSceny(s, gosc);
  const czynniki: string[] = [];
  let n = BAZA[Math.min(BAZA.length - 1, gosc.poziom - 1)] * (0.45 + (gosc.renoma ?? 0.5)) * (0.5 + sila);
  const fd = d < 4 ? 1.5 : d < 30 ? 1.35 : d < 100 ? 1 : d < 250 ? 0.7 : d < 450 ? 0.45 : 0.3;
  n *= fd; czynniki.push(`odległość ${d} km (×${fd})`);
  if (rel.typ === "derby" || rel.typ === "kosa") { n *= rel.typ === "kosa" ? 2.6 : 2.2; czynniki.push(rel.typ === "kosa" ? "kosa — mobilizacja" : "derby — komplet chętnych"); }
  if (rel.typ === "zgoda" || rel.typ === "uklad") { n *= rel.typ === "zgoda" ? 2 : 1.4; czynniki.push("zgoda — wyjazd do przyjaciół"); }
  if (o.puchar && gospodarz.poziom < gosc.poziom) { n *= 1.6; czynniki.push("puchar z wyżej notowanym"); }
  if (gospodarz.poziom < gosc.poziom && !o.puchar) n *= 1.2;
  const fp = o.pogoda === "snieg" || o.pogoda === "sztorm" ? 0.7 : o.pogoda === "deszcz" || o.pogoda === "mroz" ? 0.85 : 1;
  if (fp < 1) { n *= fp; czynniki.push(`pogoda (×${fp})`); }
  n *= L.zakres(0.8, 1.2);
  const kib = druzynaKibicow(s, gosc).nazwa, fm = mnoznikWyjazdu(kib, gospodarz.miasto, gospodarz.woj); if (fm > 1) { n *= fm; czynniki.push(`kibice mieszkający blisko (×${fm.toFixed(2)})`); } // KM1
  // zakaz wyjazdowy (decyzja administracyjna przy meczu podwyższonego ryzyka) — rzadko, tylko szczebel centralny
  let zakaz: string | undefined;
  if (o.liczba == null && rel.typ === "kosa" && gospodarz.poziom <= 3 && L.szansa(0.12)) zakaz = L.jeden(["wojewoda wydał zakaz wyjazdowy (decyzja administracyjna na wniosek policji)", "gospodarz nie udostępnił sektora gości po opinii policji", "sektor gości zamknięty decyzją służb — mecz podwyższonego ryzyka"]);
  if (o.miejsca != null && o.miejsca <= 0) zakaz = zakaz ?? "sektor gości na tym stadionie jest zamknięty";
  let liczba = zakaz ? 0 : Math.max(0, Math.round(n));
  if (o.miejsca != null && liczba > o.miejsca) { liczba = o.miejsca; czynniki.push("sektor gości wyprzedany"); }
  if (gosc.rezerwaDla) { liczba = Math.round(liczba * 0.08); czynniki.push("rezerwy — jeżdżą tylko najbliżsi"); }
  if (gosc.poziom >= 7 && liczba > 40) liczba = 40 + Math.round((liczba - 40) * 0.3);
  if (o.liczba != null) liczba = Math.max(0, Math.round(o.liczba));
  const transport: Wyjazd["transport"] = d < 4 ? "pieszo" : liczba < 15 ? "auta" : liczba < 70 ? "busy" : liczba >= 900 && d > 150 && gosc.poziom <= 2 ? (L.szansa(0.6) ? "pociag_specjalny" : "pociag_rejsowy") : "autokary";
  const eskorta = liczba > 0 && gosc.poziom <= 4 && (rel.typ === "kosa" || rel.typ === "derby" || liczba >= 300);
  const wsparcie = liczba > 0 ? ekipyWsparcia(s, gosc, gospodarz, gospodarz.miasto, rel.typ === "derby", gospodarz.woj).filter((x) => x.typ !== "oboz").slice(0, 3).map((x) => x.klub.nazwa) : []; // ta sama lista co w 3D
  const skad = liczba > 0 ? skadJada(kib, gospodarz.miasto, gospodarz.woj, `${s.sezon}|${s.kolejka}|${gosc.id}`) : [];
  return { liczba, odleglosc: d, ...(skad.length ? { skad: skad.map((x) => x.miejsce) } : {}), transport, eskorta, zakaz, wsparcieZgody: wsparcie.length ? wsparcie : undefined, czynniki, opis: opisWyjazdu(L, gosc, gospodarz, liczba, d, transport, eskorta, zakaz, wsparcie, rel.typ) + zMiejsc(skad) };
}

/** KM1: „Jadą też kibice z miejscowości: Bytów, Kościerzyna.” */
const zMiejsc = (l: { miejsce: string; km?: number; blisko: boolean }[]) => { if (!l.length) return ""; const b = l.filter((x) => x.blisko), r = l.filter((x) => !x.blisko), n = (q: typeof l) => q.map((x) => x.miejsce).join(", "); return `${b.length ? ` Blisko mieli kibice z miejscowości: ${n(b)}.` : ""}${r.length ? ` ${b.length ? "Dojechali też" : "Jadą też"} kibice z miejscowości: ${n(r)}.` : ""}`; };
function opisWyjazdu(L: Los, gosc: Klub, gosp: Klub, n: number, d: number, tr: Wyjazd["transport"], eskorta: boolean, zakaz: string | undefined, zgody: string[], rel: string): string {
  const KD = D(gosc);
  if (zakaz) return czysc(`🚫 Bez kibiców ${KD} — ${zakaz}. ${L.jeden(["Kilkunastu najwierniejszych ogląda mecz w pubie w swoim mieście.", "W klatce gości tylko pusty płot.", "Goście wywieszają w swoim mieście transparent z pozdrowieniami dla drużyny."])}`);
  if (n === 0) return `Kibice ${KD} nie przyjechali.`;
  const ilu = n >= 20 ? `ok. ${n.toLocaleString("pl")}` : `${n}`;
  const srodek: Record<Wyjazd["transport"], string[]> = {
    pieszo: ["przyszli pieszo, zwartą grupą przez osiedle", "przeszli przez miasto pieszo, ze śpiewem"],
    auta: [`dojechali ${n <= 4 ? "jednym autem" : "kilkoma prywatnymi autami"}`, "przyjechali autami — szwagier za kierownicą, bęben w bagażniku"],
    busy: [`przyjechali ${liczNarz(Math.ceil(n / 9))} ${lp(Math.ceil(n / 9), "busem", "busami", "busami")}`, `dotarli ${liczNarz(Math.ceil(n / 9))} ${lp(Math.ceil(n / 9), "busem", "busami", "busami")}, wynajętymi na zrzutkę`],
    autokary: Math.ceil(n / 50) === 1 ? ["przyjechali jednym autokarem", "dotarli jednym autokarem, pełnym po dach"] : Math.ceil(n / 50) <= 4 ? [`dotarli ${liczNarz(Math.ceil(n / 50))} autokarami`, `przyjechali ${liczNarz(Math.ceil(n / 50))} autokarami`] : [`przyjechali kolumną ${Math.ceil(n / 50)} autokarów`, `dotarli ${liczNarz(Math.ceil(n / 50))} autokarami`],
    pociag_specjalny: ["przyjechali pociągiem specjalnym", "dotarli wynajętym pociągiem specjalnym"],
    pociag_rejsowy: ["przyjechali pociągami rejsowymi, z przesiadką", "dojechali koleją — pół składu w barwach"],
  };
  let t = `🚌 Kibice ${KD} (${ilu}) ${L.jeden(srodek[tr])}`;
  if (eskorta) t += tr.startsWith("pociag") ? L.jeden([" — policja odebrała ich na dworcu i doprowadziła pod bramę", ", eskortowani z dworca przez kordon policji"]) : tr === "pieszo" ? " w asyście policji" : L.jeden([" pod eskortą policji", ", z radiowozami z przodu i z tyłu kolumny", " — policja prowadziła ich od zjazdu z trasy aż pod bramę"]);
  t += ".";
  if (zgody.length) t += L.jeden([` Na miejscu dołączyli przyjaciele ze zgody: kibice ${zgody.map((z) => dopKlubu(z)).join(", ")}.`, ` W klatce stanęli z nimi przyjaciele — kibice ${zgody.map((z) => dopKlubu(z)).join(", ")}.`]);
  if (d > 450) t += L.jeden([" Wyjazd na drugi koniec Polski — kilkanaście godzin w trasie.", " Wyjazd sezonu: wyjechali w nocy, wrócą nad ranem."]);
  else if (d > 250) t += L.jeden([" Kawał drogi — szacunek za wyjazd.", " Ponad dwieście kilometrów w jedną stronę."]);
  else if (d < 30 && tr !== "pieszo") t += L.jeden([" Rzut beretem — część dojechała rowerami.", " Bliski wyjazd, więc frekwencja dopisała."]);
  if (rel === "kosa") t += L.jeden([" Przy bramie dokładna kontrola, sektor gości oddzielony kordonem.", " Służby rozdzieliły kibiców już na parkingu."]);
  if (rel === "zgoda" || rel === "uklad") t += L.jeden([" Na parkingu powitanie z gospodarzami — wymiana szalików.", " Gospodarze czekali na nich z grillem pod stadionem."]);
  if (gosc.poziom >= 7) t += L.jeden([" Na barierce rozwiesili jedną flagę.", " Bęben, jedna flaga i dużo dobrego humoru.", ""]);
  return czysc(t);
}
