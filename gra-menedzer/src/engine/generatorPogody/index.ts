// Generator pogody i boisk — punkt wejścia dla gry (StanGry). Pogoda jest DETERMINISTYCZNA: zależy od ziarna świata
// (zapisywanego w stanie), daty i miejsca. Ten sam dzień w tym samym mieście zawsze wygląda tak samo — mecz na żywo,
// wynik, prognoza, relacja i 3D widzą tę samą aurę; sąsiednie miasta mają podobną pogodę, a dni układają się w serie.
import type { Klub, StanGry } from "../types";
import { zarejestrujGeneratorPogody, type Pogoda, type Prognoza } from "../pogoda";
import { dateKolejki, kalendarzSzczebla } from "../kalendarz";
import { godzinaMeczu } from "../zywySwiat";
import { dataGry } from "../extranet";
import { ZPN } from "../zpn";
import { lokalizacja, type Lokalizacja } from "./klimat";
import { nrDaty, okno, tempOGodzinie, type DzienPogody } from "./przebieg";
import { warunkiMeczu, type WarunkiMeczu } from "./warunki";
import { prognozaNaDzien, prognozaDni, slowoRyzyka, type PrognozaDnia } from "./prognoza";
import { hashTekstu } from "./szum";

export { lokalizacja, STACJE, SRODKI_WOJ } from "./klimat";
export { przebieg, pogodaDnia, nrDaty, dataNr, tempOGodzinie, type DzienPogody } from "./przebieg";
export { profilBoiska, stanBoiska, type StanBoiska, type ProfilBoiska } from "./boisko";
export { warunkiMeczu, klasyfikuj, terminZastepczy, organRozgrywek, fmtNr, type WarunkiMeczu } from "./warunki";
export { prognozaNaDzien, prognozaDni, slowoRyzyka, type PrognozaDnia } from "./prognoza";

/** Ziarno pogody świata (stałe dla kariery; stare zapisy dostają je przy pierwszym użyciu). */
export function ziarnoPogody(s: StanGry): number {
  // sesja 6 (zgłoszenie sesji 3): zapasowo ścieżka świata, nie klub gracza — ta sama pogoda w karierze menedżera i zawodnika
  if (!s.ziarnoPogody) s.ziarnoPogody = s.trenerSeed ?? s.slotId ?? `${s.sciezka ?? ""}|${s.sezon}`;
  return hashTekstu(`pogoda|${s.ziarnoPogody}`);
}

export const lokalizacjaKlubu = (k: Pick<Klub, "miasto"> & { woj?: string }): Lokalizacja => lokalizacja(k.miasto, k.woj);

/** Dzień meczu gospodarza w danej kolejce (wg kalendarza jego ligi). */
export function nrDniaMeczu(s: StanGry, domId: string, kolejka = s.kolejka): number {
  const k = s.kluby[domId];
  const lg = s.ligi[(k?.poziom ?? 1) - 1];
  const n = Math.max(1, lg?.terminarz.length ?? 30);
  return nrDaty(dateKolejki(s.sezon, n, Math.min(kolejka, n - 1), kalendarzSzczebla(lg?.nazwa ?? "", k?.poziom ?? 1)));
}

const zpnSkrot = (woj?: string) => (woj ? Object.values(ZPN).find((z) => z.woj === woj)?.skrot : undefined);

/** Pełne warunki meczu gospodarza `domId` (pogoda o godzinie meczu, boisko, decyzja sędziego, skutki). */
export function warunkiMeczuKlubu(s: StanGry, domId: string, o: { kolejka?: number; odsniezone?: boolean; sedzia?: string; zTerminem?: boolean; nr?: number } = {}): WarunkiMeczu {
  const k = s.kluby[domId];
  const kolejka = o.kolejka ?? s.kolejka;
  const nr = o.nr ?? nrDniaMeczu(s, domId, kolejka);
  const godz = godzinaMeczu(s, domId, kolejka, new Date(nr * 86400000)).godz;
  return warunkiMeczu({ ziarno: ziarnoPogody(s), lok: lokalizacjaKlubu(k), nr, godz, klubId: domId, poziom: k.poziom, murawa: k.murawa, odsniezone: o.odsniezone, sedzia: o.sedzia, zpnSkrot: zpnSkrot(k.woj), zTerminem: o.zTerminem });
}

/** Warunki → obiekt Pogoda (zgodny z dotychczasowym API: nazwa, ikona, gole, frek, atut, kod + szczegóły). */
export function pogodaZWarunkow(w: WarunkiMeczu): Pogoda {
  return {
    nazwa: w.nazwa, ikona: w.ikona, gole: w.gole, frek: w.frek, atut: w.atut, kod: w.kod,
    temp: w.temp, opis: w.opis, widok3d: w.widok3d, boisko: w.decyzja.naSztucznej ? "zastępcza sztuczna nawierzchnia" : w.boisko.nazwa, kodBoiska: w.boisko.kod,
    kontuzje: w.kontuzje, zmeczenie: w.zmeczenie, odbywa: w.decyzja.odbywa, naSztucznej: w.decyzja.naSztucznej, decyzja: w.decyzja.tekst,
    przerwy: w.przerwy.length ? w.przerwy : undefined, opoznienie: w.decyzja.opoznienie,
  };
}

/** Pogoda meczu tła (bez szukania terminu zastępczego — szybko). */
export function pogodaMeczuKlubu(s: StanGry, domId: string, kolejka?: number): Pogoda {
  return pogodaZWarunkow(warunkiMeczuKlubu(s, domId, { kolejka, zTerminem: false }));
}

/** Gospodarz meczu gracza w danej kolejce (albo dowolny klub z tego miasta). */
function gospodarzWMiescie(s: StanGry, miasto: string, kolejka: number): Klub | undefined {
  const lg = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1];
  const para = lg?.terminarz[kolejka]?.find((p) => p.includes(s.mojKlub));
  if (para && s.kluby[para[0]]?.miasto === miasto) return s.kluby[para[0]];
  if (para && s.kluby[para[1]]?.miasto === miasto) return s.kluby[para[1]];
  return Object.values(s.kluby).find((k) => k.miasto === miasto);
}

/** Opis prognozy dla gracza (jedna linia). */
export function opisPrognozy(p: PrognozaDnia): string {
  const cz = [`${p.tMin}…${p.tMax}°C`, `opady ${p.szansaOpadu}%${p.opad >= 1 ? ` (~${Math.round(p.opad)} mm)` : ""}`];
  if (p.porywy >= 45) cz.push(`porywy do ${p.porywy} km/h`);
  if (p.boisko) cz.push(`boisko: ${p.boisko}`);
  if (p.ryzyko != null && p.ryzyko >= 8) cz.push(`ryzyko przełożenia: ${slowoRyzyka(p.ryzyko)} (${p.ryzyko}%)`);
  return cz.join(" · ");
}

/** Prognoza na mecz tej kolejki — odświeżana co dzień (dokładniejsza im bliżej meczu); po meczu zamrożona. */
export function prognozaGen(s: StanGry, miasto: string, kolejka: number): Prognoza {
  const x = s.prognoza;
  const dzis = nrDaty(dataGry(s));
  if (x && x.sezon === s.sezon && x.kolejka === kolejka && x.miasto === miasto && (x.final || x.wydana === dzis)) return x;
  const k = gospodarzWMiescie(s, miasto, kolejka);
  const lok = k ? lokalizacjaKlubu(k) : lokalizacja(miasto);
  const nrM = k ? nrDniaMeczu(s, k.id, kolejka) : dzis + 1;
  const godz = k ? Number(godzinaMeczu(s, k.id, kolejka, new Date(nrM * 86400000)).godz.slice(0, 2)) : 15;
  const pr = prognozaNaDzien(lok, ziarnoPogody(s), nrM, Math.min(dzis, nrM), godz, k ? { id: k.id, poziom: k.poziom, murawa: k.murawa } : undefined);
  const tmp: Pogoda = { nazwa: pr.nazwa, ikona: IKONA[pr.kod], kod: pr.kod, gole: 1, frek: 1, atut: 1, temp: pr.temp, opis: opisPrognozy(pr) };
  // mnożniki prognozy (UI pokazuje „trudne warunki" przy gole < 1) — przybliżone z kodu
  tmp.gole = { slonce: 1, pochmurno: 1, wiatr: 0.95, deszcz: 0.94, sztorm: 0.84, snieg: 0.86, mroz: 0.93, mgla: 0.9, upal: 0.92 }[pr.kod];
  s.prognoza = { sezon: s.sezon, kolejka, miasto, p: tmp, pewnosc: pr.pewnosc, temp: pr.temp, wydana: dzis, ryzyko: pr.ryzyko, szczegoly: tmp.opis, dom: k?.id };
  return s.prognoza;
}
const IKONA: Record<string, string> = { upal: "🥵", slonce: "☀️", pochmurno: "☁️", wiatr: "🌬️", deszcz: "🌧️", sztorm: "🌊", snieg: "❄️", mroz: "🥶", mgla: "🌫️" };

/** Pogoda w dniu meczu gracza: rzeczywista aura z generatora (prognoza mogła się mylić). Ustalona raz. */
export function pogodaWDniuGen(s: StanGry, miasto: string, kolejka: number): Pogoda {
  const x = prognozaGen(s, miasto, kolejka);
  if (x.final && x.finalGen) return x.final;
  // wydarzenie „odśnieżanie" ustawia final z dopiskiem — honorujemy akcję (śnieg zgarnięty z płyty)
  const odsn = !!x.final && /odśnież/i.test(x.final.nazwa);
  const domId = x.dom ?? gospodarzWMiescie(s, miasto, kolejka)?.id;
  if (!domId) { x.final = x.final ?? x.p; x.finalGen = true; return x.final; }
  const w = warunkiMeczuKlubu(s, domId, { kolejka, odsniezone: odsn });
  const p = pogodaZWarunkow(w);
  if (odsn) p.nazwa = `${p.nazwa} (boisko odśnieżone)`;
  x.final = p; x.finalGen = true; x.temp = w.temp;
  x.zmiana = p.kod !== x.p.kod && !(p.kod === "pochmurno" && x.p.kod === "slonce") && !(p.kod === "slonce" && x.p.kod === "pochmurno");
  return p;
}

/** Pogoda „dziś" w mieście klubu gracza (do raportu dnia). */
export function pogodaDzisiaj(s: StanGry): { dzien: DzienPogody; tekst: string } | null {
  const k = s.kluby[s.mojKlub]; if (!k) return null;
  const lok = lokalizacjaKlubu(k), nr = nrDaty(dataGry(s));
  const d = okno(lok, ziarnoPogody(s), nr, nr)[0];
  return { dzien: d, tekst: opisDnia(d, k.miasto) };
}

/** Krótki opis dnia: „Kraków: 3…8°C, deszcz 6 mm, wiatr do 40 km/h". */
export function opisDnia(d: DzienPogody, miasto: string): string {
  const op = d.rodzaj === "brak" ? (d.zachm < 0.35 ? "pogodnie" : d.zachm < 0.65 ? "przejaśnienia" : "pochmurno")
    : { mzawka: "mżawka", deszcz: "deszcz", przelotny: "przelotny deszcz", ulewa: "ulewa", burza: "burza", deszczSnieg: "deszcz ze śniegiem", snieg: "śnieg", sniezyca: "śnieżyca", marznacy: "marznący deszcz", brak: "" }[d.rodzaj];
  const cz = [`${Math.round(d.tMin)}…${Math.round(d.tMax)}°C`, `${op}${d.opad >= 1 ? ` ${Math.round(d.opad)} mm` : ""}`];
  if (d.mgla) cz.push(d.mglaCalyDzien ? "mgła przez cały dzień" : "rano mgła");
  if (d.porywy >= 50) cz.push(`${d.halny ? "halny, " : ""}porywy do ${d.porywy} km/h`);
  if (d.pokrywa >= 1) cz.push(`śniegu ${Math.round(d.pokrywa)} cm`);
  return `${miasto}: ${cz.join(", ")}`;
}

/** Tygodniowa prognoza dla miasta klubu gracza (np. do planowania treningów). */
export function prognozaTygodnia(s: StanGry): PrognozaDnia[] {
  const k = s.kluby[s.mojKlub]; if (!k) return [];
  return prognozaDni(lokalizacjaKlubu(k), ziarnoPogody(s), nrDaty(dataGry(s)), 7);
}

/** Temperatura w godzinie meczu (pomocniczo). */
export const temperaturaMeczu = (w: WarunkiMeczu) => tempOGodzinie(w.dzien, Number(w.godz.slice(0, 2)) || 15);

zarejestrujGeneratorPogody({ prognoza: prognozaGen, wDniu: pogodaWDniuGen });
