// Plotki transferowe — kompozycyjne (źródło × czasownik zainteresowania × opis zawodnika × szczegół × kwota).
// Prawdziwe biorą się z faktycznych licytacji (faza „sondaż” i „oferty”) i wyjazdów za granicę; fałszywe — z „kontrolowanych
// przecieków” agentów (medialny agent podbija stawkę przed rozmowami o kontrakcie) i z pomyłek mediów. Prawdziwość jest
// ukryta, dopóki sprawa się nie rozstrzygnie (potwierdzenie / dementi). Media są wymyślone.
import { ETYKIETA_POZ } from "../../data/pozycje";
import { dopKlubu } from "../odmiana";
import { rozmowaKontraktowa } from "../generatorRozmow/kontrakty";
import { profilAgenta } from "./agenci";
import { KRAJ_DOP } from "./zagranica";
import type { Rng } from "./los";
import { stanRynku } from "./stan";
import type { Plotka } from "./typy";
import type { Klub, StanGry, Zawodnik } from "../types";

const MEDIA_KRAJ = ["Tygodnik Murawa", "Kurier Futbolowy", "portal Linia Spalonego", "Echo Trybun", "serwis Okienko Transferowe", "Dziennik Boiskowy", "kanał „Za Kulisami Szatni”", "magazyn Pressing"];
const MEDIA_REGION = ["regionalny tygodnik", "lokalny portal sportowy", "forum kibiców", "lokalne radio", "profil kibiców w mediach społecznościowych", "gazeta powiatowa", "relacja z trybun na lokalnym blogu"];

/** Źródło plotki dopasowane do szczebla (wiarygodność 1–5). */
function zrodlo(poziom: number, r: Rng, prawdziwa: boolean): { zr: string; w: number } {
  if (r.szansa(prawdziwa ? 0.15 : 0.35)) return { zr: "z otoczenia agenta", w: prawdziwa ? 3 : 2 };
  if (poziom <= 3 || r.szansa(0.15)) { const i = r.int(0, MEDIA_KRAJ.length - 1); return { zr: MEDIA_KRAJ[i], w: Math.max(1, Math.min(5, (prawdziwa ? 3 : 2) + (i % 3 === 0 ? 1 : 0) - (i % 4 === 3 ? 1 : 0) + r.int(-1, 1))) }; }
  return { zr: r.wybierz(MEDIA_REGION), w: r.int(prawdziwa ? 2 : 1, prawdziwa ? 4 : 3) };
}

/** „22-letni środkowy obrońca Wisły Kraków” — opis zawodnika do zdania. */
export function opisZawodnika(s: StanGry, z: Zawodnik, r: Rng): string {
  const poz = (z.pozS && ETYKIETA_POZ[z.pozS]) ? ETYKIETA_POZ[z.pozS].toLowerCase() : ({ BR: "bramkarz", OBR: "obrońca", POM: "pomocnik", NAP: "napastnik" } as Record<string, string>)[z.poz];
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const wiek = z.wiek >= 31 && r.szansa(0.5) ? "doświadczony" : z.wiek <= 20 && r.szansa(0.5) ? "młody" : `${z.wiek}-letni`;
  return `${wiek} ${poz}${k ? ` ${dopKlubu(k.nazwa)}` : ""}`;
}

/** Kwota „na ucho” (jak w prasie): kilkaset złotych / kilka tysięcy / ok. 450 tys. / ok. 2,5 mln. */
export function kwotaPlotki(kw: number): string {
  if (kw <= 0) return "bez kwoty odstępnego";
  if (kw < 1000) return "kilkaset złotych";
  if (kw < 10_000) return "kilka tysięcy złotych";
  if (kw < 1_000_000) return `ok. ${Math.max(10, Math.round(kw / 10_000) * 10)} tys. zł`;
  return `ok. ${(Math.round(kw / 100_000) / 10).toLocaleString("pl-PL")} mln zł`;
}

/** Imię i nazwisko bez podwójnej spacji (zawodnicy jednoimienni, np. Brazylijczycy). */
export const pelne = (z: { imie: string; nazwisko: string }) => [z.imie, z.nazwisko].filter(Boolean).join(" ");
/** Dopełniacz klubu zagranicznego: „klubu z ligi cypryjskiej”, „Sparty Praga”, „klubu Real Madryt”. */
export function dopZagr(n: string): string {
  if (/^klub /.test(n)) return n.replace(/^klub /, "klubu ");
  if (/^beniaminek /.test(n)) return n.replace(/^beniaminek /, "beniaminka ");
  const d = dopKlubu(n); return d !== n ? d : `klubu ${n}`;
}
// 2.0.2: teksty plotek z generatora rozmów (generatorRozmow/kontrakty.ts, system „gieldaPlotek”) — kompozycja z faktów,
// unikalna w zapisie gry; ziarno z losu rynku (deterministycznie).
const zr = (r: Rng, tag: string) => `${tag}|${r.int(0, 1_000_000_000)}`;
/** Tekst plotki o zainteresowaniu klubu (z Polski albo zza granicy). */
export function tekstZainteresowania(s: StanGry, z: Zawodnik, klub: Klub | string, r: Rng, prawdziwa: boolean, faza: "sondaz" | "oferty", kwota = 0): string {
  const zagr = typeof klub === "string";
  const stary = z.klubId ? s.kluby[z.klubId] : undefined;
  return rozmowaKontraktowa(s, zagr ? "plotkaZagranica" : faza === "sondaz" ? "plotkaSondaz" : "plotkaOferta", { z, klub, stary, kwota: faza === "oferty" || zagr ? kwota : undefined, prawdziwa, opisZaw: opisZawodnika(s, z, r), sluchacz: "menedzer" }, { ziarno: zr(r, "zaint") });
}

/** Licytacja: kilka klubów — „O X biją się trzy kluby: A, B i C”. */
export function tekstLicytacji(s: StanGry, z: Zawodnik, kluby: string[], r: Rng): string {
  return rozmowaKontraktowa(s, "plotkaLicytacja", { z, kluby, opisZaw: opisZawodnika(s, z, r), prawdziwa: true, sluchacz: "menedzer" }, { ziarno: zr(r, "lic") });
}

/** Fałszywa plotka od agenta (kontrolowany przeciek) — zwykle przed rozmowami o kontrakcie. */
export function tekstPrzecieku(s: StanGry, z: Zawodnik, r: Rng): { t: string; kraj?: string } {
  const p = z.agent ? profilAgenta(z.agent) : undefined;
  const kraj = p?.kraj ?? r.wybierz(["Niemcy", "Turcja", "Cypr", "Belgia", "Czechy", "Holandia", "Grecja"]);
  const krajD = KRAJ_DOP[kraj] ?? kraj;
  const t = rozmowaKontraktowa(s, "plotkaPrzeciek", { z, kraj, krajD, agent: p?.nazwa, agencja: p?.agencja, opisZaw: opisZawodnika(s, z, r), prawdziwa: false, sluchacz: "menedzer" }, { ziarno: zr(r, "przec") });
  return { t, kraj };
}

/** Plotka potwierdzona: wyjazd za granicę (komunikat). */
export function tekstWyjazdu(s: StanGry, z: Zawodnik, od: Klub, kierunek: string, kwota: number, r: Rng): string {
  return rozmowaKontraktowa(s, "plotkaWyjazd", { z, stary: od, kierunek, kwota, sluchacz: "menedzer" }, { ziarno: zr(r, "wyj") });
}

export function dodajPlotke(s: StanGry, p: Omit<Plotka, "id" | "d" | "s">): Plotka {
  const st = stanRynku(s);
  const pl: Plotka = { id: `p${(s.licznikDni ?? 0).toString(36)}${st.n.toString(36)}`, d: s.licznikDni ?? 0, s: s.sezon, ...p };
  st.pl.push(pl);
  if (st.pl.length > 60) st.pl = st.pl.slice(-60);
  return pl;
}
export const zrodloPlotki = zrodlo;

/** Rozstrzygnięcie plotek licytacji (transfer doszedł / nie doszedł) i dementi starych fałszywych. */
export function rozstrzygnijPlotki(s: StanGry, licId: string, doszlo: boolean): void {
  for (const p of stanRynku(s).pl) if (p.lic === licId && !p.st) p.st = doszlo ? "potw" : "dem";
}
export function dementujStare(s: StanGry, r: Rng): void {
  const dzis = s.licznikDni ?? 0;
  for (const p of stanRynku(s).pl) if (!p.st && !p.lic && dzis - p.d > 6 && r.szansa(0.2)) p.st = "dem";
}

/** Presja plotek w negocjacjach: aktywna plotka o zawodniku (≤ 30 dni) daje agentowi argument — żądania wyższe o kilka %. */
export function presjaPlotek(s: StanGry, z: Zawodnik): number {
  const dzis = s.licznikDni ?? 0;
  const akt = stanRynku(s).pl.filter((p) => p.z === z.id && p.st !== "dem" && dzis - p.d <= 30).length;
  if (!akt) return 1;
  const os = z.agent ? profilAgenta(z.agent).os : null;
  return 1 + Math.min(0.08, akt * (os === "medialny" || os === "twardy" ? 0.04 : 0.02));
}
