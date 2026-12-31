// KM1 — mapa kibicowska w grze (oba tryby kariery): skąd klub ma kibiców, skąd jadą na wyjazd, które zgody mieszkają blisko stadionu i jakie flagi miejscowości przywiozą.
// Dane: data/mapaKibicow. Wszystko policzone z danych i kolejki, bez losowania silnika, więc zapisane kariery przebiegają tak samo. MODEL: progi odległości i wpływ na liczbę osób na wyjeździe.
import { MAPA_KIBICOW, type MiejsceKibicow, type StanMiejsca } from "../../data/mapaKibicow";
import { AFILIACJE } from "../../data/derby";
import { AFILIACJE_DODATKOWE } from "../../data/obozy";
import { odlegloscMiast, wspolrzedneMiasta } from "../../data/miasta";
import { barwyKlubu } from "../../data/barwy";
import { hasz } from "../generatorKibicow/los";
import type { Flaga } from "../flagi";

export const WOJEWODZTWA = ["dolnośląskie", "kujawsko-pomorskie", "lubelskie", "lubuskie", "łódzkie", "małopolskie", "mazowieckie", "opolskie", "podkarpackie", "podlaskie", "pomorskie", "śląskie", "świętokrzyskie", "warmińsko-mazurskie", "wielkopolskie", "zachodniopomorskie"] as const;
export const NAZWA_STANU: Record<StanMiejsca | "brak", string> = { jeden: "jeden klub", podzielone: "podzielone", neutralne: "neutralne", miejscowy: "tylko miejscowy klub", brak: "brak danych" };
/** bez polskich znaków, wielkości liter i myślników — do wyszukiwarki i kluczy */
export const uproscNazwe = (t: string) => t.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[-–\s]+/g, " ").trim();
const klucz = (woj: string, m: string) => `${uproscNazwe(woj)}|${uproscNazwe(m)}`, bez = <T,>(l: T[]) => [...new Set(l)];

interface Indeks { wiersze: MiejsceKibicow[]; poKluczu: Map<string, MiejsceKibicow>; poKlubie: Map<string, MiejsceKibicow[]>; poNazwie: Map<string, MiejsceKibicow[]> }
let I: Indeks | null = null;
/** Wczytuje dane mapy (domyślnie z pliku gry). Błędne wiersze są pomijane i zwracane w `bledy`. */
export function wczytajMape(dane: readonly MiejsceKibicow[] = MAPA_KIBICOW): { miejsc: number; bledy: string[] } {
  const bledy: string[] = [], K = new Map<string, MiejsceKibicow>(), STANY = Object.keys(NAZWA_STANU).filter((x) => x !== "brak");
  for (const w of dane) {
    const woj = WOJEWODZTWA.find((x) => uproscNazwe(x) === uproscNazwe(w.woj ?? "")), m = w.miejsce?.trim(), kluby = bez(w.kluby ?? []);
    const zle = !woj ? "nieznane województwo" : !m ? "bez nazwy" : !STANY.includes(w.stan) ? `nieznany stan „${w.stan}”` : w.stan === "neutralne" && kluby.length ? "neutralne, a ma klub" : w.stan !== "neutralne" && !kluby.length ? "bez klubu" : ""; if (zle) { bledy.push(`${w.woj} / ${w.miejsce}: ${zle}`); continue; }
    const k = klucz(woj!, m), b = K.get(k), l = w.stan === "neutralne" ? [] : bez([...(b?.stan === "neutralne" ? [] : b?.kluby ?? []), ...kluby]);
    const fan = bez([...(b?.fankluby ?? []), ...(w.fankluby ?? [])]), n: MiejsceKibicow = { woj: woj!, miejsce: m, stan: l.length > 1 && w.stan !== "podzielone" ? "podzielone" : w.stan, kluby: l };
    if (fan.length) n.fankluby = fan; if (w.flaga ?? b?.flaga) n.flaga = w.flaga ?? b?.flaga; if (w.gps ?? b?.gps) n.gps = w.gps ?? b?.gps; if (w.niepelne && !(b && !b.niepelne)) n.niepelne = true; K.set(k, n);
  }
  const poKlubie = new Map<string, MiejsceKibicow[]>(), poNazwie = new Map<string, MiejsceKibicow[]>(), dod = (m: Map<string, MiejsceKibicow[]>, k: string, x: MiejsceKibicow) => { const l = m.get(k); if (l) l.push(x); else m.set(k, [x]); };
  for (const x of K.values()) { for (const c of x.kluby) dod(poKlubie, c, x); dod(poNazwie, uproscNazwe(x.miejsce), x); }
  I = { wiersze: [...K.values()].sort((a, b) => a.miejsce.localeCompare(b.miejsce, "pl")), poKluczu: K, poKlubie, poNazwie }; return { miejsc: K.size, bledy };
}
const ind = () => { if (!I) wczytajMape(); return I!; };
export const miejscaMapy = (woj?: string) => (woj ? ind().wiersze.filter((x) => x.woj === woj) : ind().wiersze);
/** Wiersz miejscowości. Bez województwa tylko wtedy, gdy nazwa jest jedna w kraju. */
export function miejsceMapy(miejsce: string, woj?: string): MiejsceKibicow | undefined { if (woj) return ind().poKluczu.get(klucz(woj, miejsce)); const l = ind().poNazwie.get(uproscNazwe(miejsce)); return l?.length === 1 ? l[0] : undefined; }
export const miejscaKlubu = (klub: string) => ind().poKlubie.get(klub) ?? [];
/** zasięg województw [szer. min, dł. min, szer. maks., dł. maks.] z zapasem kilku km — ta sama nazwa bywa w kilku województwach i gra zna czasem tylko tę drugą */
const ZASIEG: Record<string, [number, number, number, number]> = {"śląskie":[49.34,17.93,51.14,20.06],"opolskie":[49.92,16.79,51.24,18.77],"wielkopolskie":[51.02,15.62,53.72,19.19],"zachodniopomorskie":[52.56,14,54.62,17.12],"świętokrzyskie":[50.12,19.64,51.4,21.98],"kujawsko-pomorskie":[52.28,17.15,53.82,19.85],"podlaskie":[52.2,21.44,54.48,24.2],"dolnośląskie":[50,14.66,51.88,17.9],"podkarpackie":[48.94,21.02,50.88,23.66],"małopolskie":[49.12,19.01,50.56,21.56],"pomorskie":[53.44,16.61,54.88,19.73],"warmińsko-mazurskie":[53.04,19.04,54.5,22.91],"łódzkie":[50.78,17.99,52.44,20.75],"mazowieckie":[50.92,19.19,53.56,23.33],"lubelskie":[50.18,21.47,52.38,24.29],"lubuskie":[51.3,14.39,53.18,16.52]};
export function polozenieMiejsca(m: Pick<MiejsceKibicow, "miejsce" | "woj" | "gps">): [number, number] | undefined { if (m.gps) return m.gps; const g = wspolrzedneMiasta(m.miejsce, m.woj), z = ZASIEG[m.woj]; return g && z && g[0] >= z[0] && g[0] <= z[2] && g[1] >= z[1] && g[1] <= z[3] ? g : undefined; }
/** km w linii prostej do miasta; undefined, gdy położenie nieznane */
export function kmDoMiejsca(m: MiejsceKibicow, miasto: string, woj?: string): number | undefined {
  const a = polozenieMiejsca(m), b = wspolrzedneMiasta(miasto, woj); if (!a || !b) return undefined; 
  const r = Math.PI / 180, q = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(q)));
}
/** Klub, z którym sympatyzują kibice miejscowej drużyny (obozy). */
export const patronKlubu = (klub: string): string | undefined => AFILIACJE_DODATKOWE[klub] ?? AFILIACJE[klub];

/** Skąd jadą kibice na mecz w danym mieście: miejscowości klubu blisko stadionu i kilka stałych, które zmieniają się z kolejki na kolejkę. */
export function skadJada(klub: string, miastoMeczu: string, wojMeczu: string | undefined, ziarno: string, ile = 5): { miejsce: string; woj: string; km?: number; blisko: boolean }[] {
  const l = miejscaKlubu(klub).filter((x) => x.miejsce !== miastoMeczu).map((x) => { const d = kmDoMiejsca(x, miastoMeczu, wojMeczu); return { miejsce: x.miejsce, woj: x.woj, km: d, blisko: d !== undefined && d <= 60 }; });
  const los = (m: string) => hasz(`${ziarno}|${m}`), bl = l.filter((x) => x.blisko).sort((a, b) => a.km! - b.km!).slice(0, Math.ceil(ile * 0.6)), re = l.filter((x) => !bl.includes(x)).sort((a, b) => los(a.miejsce) - los(b.miejsce)); return [...bl, ...re].slice(0, ile);
}
/** Mnożnik liczby gości: im więcej miejscowości klubu blisko stadionu, tym liczniejszy wyjazd (najwyżej +20%). */
export function mnoznikWyjazdu(klub: string, miastoMeczu: string, wojMeczu?: string): number { let n = 0; for (const x of miejscaKlubu(klub)) { const d = kmDoMiejsca(x, miastoMeczu, wojMeczu); if (d !== undefined && d <= 60) n += x.stan === "podzielone" ? 0.5 : 1; } return 1 + Math.min(0.2, n * 0.02); }
/** Najbliższa stadionowi miejscowość, w której mieszkają kibice danego klubu (np. zgody). */
export function najblizejStadionu(klub: string, miastoMeczu: string, wojMeczu?: string): { miejsce: string; km: number } | null { let o: { miejsce: string; km: number } | null = null; for (const x of miejscaKlubu(klub)) { const d = kmDoMiejsca(x, miastoMeczu, wojMeczu); if (d !== undefined && (!o || d < o.km)) o = { miejsce: x.miejsce, km: d }; } return o; }

/** Flagi miejscowości na ten mecz: u siebie z całej okolicy, na wyjeździe najpierw te, które mają blisko. Tylko potwierdzone napisy (pole `flaga`) i tylko z miejscowości jednego klubu; wygląd w barwach klubu (MODEL). */
export function flagiMiejscowosci(klub: string, istnieja: readonly Flaga[], miastoMeczu: string, wojMeczu: string | undefined, ziarno: string, ile = 6): Flaga[] {
  const juz = new Set(istnieja.map((f) => uproscNazwe(f.tekst))), kol = barwyKlubu(klub), l = miejscaKlubu(klub).filter((x) => x.flaga && x.stan === "jeden" && !juz.has(uproscNazwe(x.flaga))).map((x) => ({ x, d: kmDoMiejsca(x, miastoMeczu, wojMeczu) ?? 9999, w: hasz(`${ziarno}|${x.miejsce}`) }));
  return l.sort((a, b) => (a.d <= 60 ? 0 : 1) - (b.d <= 60 ? 0 : 1) || a.w - b.w).slice(0, ile).map(({ x, w }): Flaga => ({ tekst: x.flaga!, typ: "fanklub", kolory: w % 2 ? [kol[1], kol[0]] : [kol[0], kol[1]], miejsce: x.miejsce }));
}
/** Flagi, które już wiszą: na wyjeździe na przód idą te z miejscowości blisko stadionu (dwa główne płótna zostają na miejscu). */
export function flagiNaWyjazd(flagi: Flaga[], miastoMeczu: string, wojMeczu?: string): Flaga[] {
  const blisko = (f: Flaga) => { if (f.typ !== "fanklub" && f.typ !== "dzielnica") return false; const t = f.tekst.replace(/^(fanklub|fan club|fc)\s+/i, ""), n = t.split(/\s+/).map((x) => x.charAt(0).toUpperCase() + x.slice(1).toLowerCase()).join(" "); return !!wspolrzedneMiasta(n) && odlegloscMiast(n, miastoMeczu, undefined, wojMeczu) <= 60; };
  const re = flagi.slice(2), b = re.filter(blisko); return b.length ? [...flagi.slice(0, 2), ...b, ...re.filter((f) => !b.includes(f))] : flagi;
}
