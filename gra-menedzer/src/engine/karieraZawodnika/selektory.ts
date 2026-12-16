// Selektory i akcje dla ekranów kariery zawodnika (2.0.0). Selektory czyste (nie zmieniają stanu); akcje opisane jako akcje.
import type { StanGry, Wynik, Zawodnik } from "../types";
import { pogodaDniaKlubu } from "../pogoda/index";
import { jestDerby } from "../derby";
import { kadraWDniu } from "../rozglos/kadra";
import { ETYKIETA_POZ } from "../../data/pozycje";
import { ETYKIETA_ATRYB, SKILL } from "../atrybuty";
import { wartosc, zmienNumer } from "../swiat";
import { mojaLiga } from "../sezon";
import { planTygodnia } from "../dzien";
import { profilWygladu, type ProfilWygladu } from "../dna";
import { starzenieOsoby } from "../generatorStarzenia";
import { opisFormy } from "../statystykiLigowe/odczyt";
import { najblizszeMeczeJun } from "../ligaJuniorow";
import type { AktywnoscDnia, MeczZawodnika, StatySezonu, WpisDziennika } from "./typy";
import { isoData, kzStan, mojZawodnik, wpisyDziennika } from "./wspolne";
import { suma, wierszeKarieryZawodnika, wierszeSezonu, type Suma } from "./statystyki";
import { postepCelow } from "./cele";
import { decyzjaTrenera } from "./trener";
import { PRZEPISY, type Przepis } from "./przepisy";
import { odm } from "../losuj";

const PL = (x: number, m = 1) => x.toFixed(m).replace(".", ",");

export interface ProfilZawodnika {
  id: string; imie: string; nazwisko: string; wiek: number; dataUr: string;
  pozycja: string; pozS: string; kategoria: string; noga: string; wzrost: number | null; waga: number | null;
  numer: number | null; klubId: string; klub: string; liga: string; druzyna: string;
  ovr: number; potencjal: { od: number; do: number; opis: string }; // potencjał widziany przez gracza: przedział, nie dokładna liczba
  atrybuty: { klucz: string; nazwa: string; wartosc: number }[];
  forma: number; formaOpis: string; kondycja: number; morale: number;
  umowa: string; status: string; kontuzja: number; wartoscRynkowa: { zl: number; serwis: string };
  cechy: string[];
}

/** Profil „Mojego zawodnika” (ekran główny). */
export function profilZawodnika(s: StanGry): ProfilZawodnika {
  const kz = kzStan(s); const z = mojZawodnik(s); const k = s.kluby[s.mojKlub];
  const zapas = z.potencjal - z.umiej;
  const szer = z.wiek <= 17 ? 10 : z.wiek <= 20 ? 7 : 4; // im młodszy, tym mniej pewna prognoza
  const od = Math.round(Math.max(z.umiej, z.potencjal - szer / 2)), doP = Math.round(z.potencjal + szer / 2);
  return {
    id: z.id, imie: z.imie, nazwisko: z.nazwisko, wiek: z.wiek, dataUr: z.dataUr ?? "",
    pozycja: ETYKIETA_POZ[z.pozS ?? "SP"], pozS: z.pozS ?? "", kategoria: z.poz, noga: z.noga, wzrost: z.wzrost ?? null, waga: z.waga ?? null,
    numer: kz.druzyna === "seniorzy" ? (z.numer || null) : (kz.numerAkademii ?? null),
    klubId: k.id, klub: k.nazwa, liga: kz.druzyna === "seniorzy" ? (mojaLiga(s)?.nazwa ?? "") : `Akademia — ${kz.druzyna === "U17" ? "U-17" : "U-19"}`,
    druzyna: kz.druzyna === "seniorzy" ? "Seniorzy" : kz.druzyna === "U17" ? "Juniorzy młodsi U-17" : "Juniorzy starsi U-19",
    ovr: Math.round(z.umiej * 10) / 10,
    potencjal: { od, do: doP, opis: zapas >= 20 ? "ogromny talent" : zapas >= 12 ? "duży potencjał" : zapas >= 6 ? "spory zapas" : zapas >= 2 ? "blisko sufitu" : "osiągnięty sufit" },
    atrybuty: [...SKILL, "prz" as const].map((kk) => ({ klucz: kk, nazwa: ETYKIETA_ATRYB[kk], wartosc: Math.round((z.atrybuty?.[kk] ?? 0) * 10) / 10 })),
    forma: z.forma, formaOpis: opisFormy(z).tekst, kondycja: Math.round(z.kondycja), morale: Math.round(z.morale),
    umowa: kz.umowa.opis,
    status: z.kontuzja > 0 ? `Uraz (ok. ${z.kontuzja} tyg.)` : z.zawieszenie > 0 ? `Pauza za kartki (${odm(z.zawieszenie, "mecz", "mecze", "meczów")})` : "Gotowy do gry",
    kontuzja: z.kontuzja,
    wartoscRynkowa: { zl: wartosc(z), serwis: "szacunek rynkowy" },
    cechy: z.cechy ?? [],
  };
}

export function statystykiSezonu(s: StanGry): { wiersze: StatySezonu[]; suma: Suma } {
  const w = wierszeSezonu(s); return { wiersze: w, suma: suma(w) };
}
export function statystykiKariery(s: StanGry): { wiersze: StatySezonu[]; suma: Suma } {
  const w = wierszeKarieryZawodnika(s); return { wiersze: w, suma: suma(w) };
}
export const ostatnieMecze = (s: StanGry, ile = 10): MeczZawodnika[] => kzStan(s).mecze.slice(0, ile);
export const dziennikZawodnika = (s: StanGry, ile = 30): WpisDziennika[] => wpisyDziennika(s, ile);
export { postepCelow, decyzjaTrenera };
export const przepisyKariery = (): Przepis[] => PRZEPISY;

/** Najbliższe mecze drużyny zawodnika (seniorzy: terminarz ligi; akademia: liga juniorów). */
export function najblizszeMecze(s: StanGry, ile = 3): { rywal: string; dom: boolean; kolejka: number; rozgrywki: string }[] {
  const kz = kzStan(s);
  if (kz.druzyna !== "seniorzy") return najblizszeMeczeJun(s, kz.druzyna, ile).map((m) => ({ ...m, rozgrywki: kz.druzyna === "U17" ? "Liga juniorów U-17" : "Liga juniorów U-19" }));
  const l = mojaLiga(s); const out: { rywal: string; dom: boolean; kolejka: number; rozgrywki: string }[] = [];
  for (let r = s.kolejka; r < l.terminarz.length && out.length < ile; r++) {
    const p = l.terminarz[r].find(([a, b]) => a === s.mojKlub || b === s.mojKlub); if (!p) continue;
    const dom = p[0] === s.mojKlub; out.push({ rywal: s.kluby[dom ? p[1] : p[0]]?.nazwa ?? "rywal", dom, kolejka: r + 1, rozgrywki: l.nazwa });
  }
  return out;
}

/** Tydzień w kalendarzu z zajęciami zawodnika (okres przygotowawczy: pusta lista — dni okresu idą po kolei). */
export function kalendarzTygodnia(s: StanGry): { data: string; iso: string; nazwa: string; typ: string; tytul: string; aktywnosc: AktywnoscDnia; dzis: boolean; pogoda: string }[] {
  if (s.okres) return [];
  const kz = kzStan(s);
  const kadra = (iso: string) => { try { const k = kadraWDniu(s, kz.zawodnikId, iso); return k && k.rola === "powolany" ? ` · 🇵🇱 ${k.nazwa}` : ""; } catch { return ""; } }; // 2.0.4: dni zgrupowania
  return planTygodnia(s).map((d) => ({ data: `${String(d.data.getDate()).padStart(2, "0")}.${String(d.data.getMonth() + 1).padStart(2, "0")}`, iso: isoData(d.data), nazwa: d.nazwa, typ: d.typ, tytul: d.tytul + kadra(isoData(d.data)), aktywnosc: kz.planDni?.[isoData(d.data)] ?? kz.aktywnosc, dzis: d.idx === (s.dzien ?? 0), pogoda: auraDnia(s, d.data) }));
}

/** Pogoda dnia w mieście klubu zawodnika — ten sam generator co kalendarz i mecz menedżera (engine/pogoda: pogodaDniaKlubu). */
export function auraDnia(s: StanGry, data?: Date): string {
  try { const p = pogodaDniaKlubu(s, s.mojKlub, data); return `${p.ikona} ${p.tMin}…${p.tMax}°C, ${p.nazwa}`; } catch { return ""; }
}

/** Protokół meczu zawodnika (relacja, sędziowie, oceny) — wynik ze wspólnego rejestru ligi / ostatniej relacji pucharu.
 *  Mecze juniorów i dawne sezony nie mają pełnego protokołu (null). */
export function protokolMeczu(s: StanGry, m: MeczZawodnika): Wynik | null {
  if (m.druzyna !== "seniorzy" || m.sezon !== s.sezon) return null;
  const rywal = (w: { dom: string; gosc: string }) => s.kluby[w.dom === m.klubId ? w.gosc : w.dom]?.nazwa === m.rywal;
  if (m.rozgrywki === "Liga") for (const l of s.ligi) { const w = l.wyniki[m.kolejka - 1]?.find((x) => (x.dom === m.klubId || x.gosc === m.klubId) && rywal(x)); if (w) return w; }
  const p = s.relacjaPuchar; if (p && p.sezon === s.sezon && (p.w.dom === m.klubId || p.w.gosc === m.klubId) && rywal(p.w)) return p.w;
  return null;
}

/** Derby / mecz podwyższonego ryzyka (engine/derby — ten sam opis co w meczu menedżera). */
export function derbyMeczu(s: StanGry, m: MeczZawodnika): string | null {
  const r = Object.values(s.kluby).find((k) => k?.nazwa === m.rywal); if (!r) return null;
  try { return m.dom ? jestDerby(s, m.klubId, r.id) : jestDerby(s, r.id, m.klubId); } catch { return null; }
}

// ——— akcje ———
/** Akcja: domyślne zajęcia dodatkowe (trening 1:1 / odpoczynek / tylko drużyna). */
export function ustawAktywnosc(s: StanGry, a: AktywnoscDnia) { kzStan(s).aktywnosc = a; }
/** Akcja: zajęcia na konkretny dzień („rrrr-mm-dd”). */
export function ustawAktywnoscDnia(s: StanGry, iso: string, a: AktywnoscDnia | null) {
  const kz = kzStan(s); kz.planDni ??= {};
  if (a) kz.planDni[iso] = a; else delete kz.planDni[iso];
}

/** Wolne numery na koszulce w drużynie zawodnika. */
export function wolneNumery(s: StanGry): number[] {
  const kz = kzStan(s); const z = mojZawodnik(s); const k = s.kluby[s.mojKlub];
  if (kz.druzyna !== "seniorzy") return Array.from({ length: 99 }, (_, i) => i + 1);
  const zaj = new Set<number>([...(k.numeryZastrzezone ?? []), ...k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.id !== z.id).map((x) => x.numer)]);
  return Array.from({ length: 99 }, (_, i) => i + 1).filter((n) => !zaj.has(n));
}
/** Akcja: wybór numeru (tylko wolny). Zwraca komunikat błędu albo null. */
export function wybierzNumer(s: StanGry, n: number): string | null {
  const kz = kzStan(s);
  if (!Number.isInteger(n) || n < 1 || n > 99) return "Numer musi być od 1 do 99.";
  if (kz.druzyna !== "seniorzy") { kz.numerAkademii = n; return null; }
  const e = zmienNumer(s, kz.zawodnikId, n, false);
  if (!e) kz.kopia && (kz.kopia.numer = n);
  return e;
}

/** Porównanie z rówieśnikami (cały świat gry: ten sam wiek, ta sama kategoria pozycji). */
export function porownanieZRowiesnikami(s: StanGry): { rowiesnikow: number; miejsce: number; percentyl: number; sredniaOvr: number; najlepszy?: { imie: string; nazwisko: string; klub: string; ovr: number } } {
  const z = mojZawodnik(s);
  const r = Object.values(s.zawodnicy).filter((x): x is Zawodnik => !!x && x.wiek === z.wiek && x.poz === z.poz && !!x.klubId);
  const sort = r.sort((a, b) => b.umiej - a.umiej);
  const miejsce = sort.findIndex((x) => x.id === z.id) + 1;
  const n = sort.length; const b = sort[0];
  return { rowiesnikow: n, miejsce, percentyl: n ? Math.round((1 - (miejsce - 1) / n) * 100) : 100, sredniaOvr: n ? Math.round((sort.reduce((a, x) => a + x.umiej, 0) / n) * 10) / 10 : z.umiej, ...(b ? { najlepszy: { imie: b.imie, nazwisko: b.nazwisko, klub: s.kluby[b.klubId!]?.nazwa ?? "", ovr: Math.round(b.umiej * 10) / 10 } } : {}) };
}

/** Wygląd do awatara: DNA (unikalne), profil twarzy/postury, starzenie wg wieku (generatorStarzenia). */
export function wygladZawodnika(s: StanGry): { dna: number; wiek: number; profil: ProfilWygladu; starzenie: ReturnType<typeof starzenieOsoby> } {
  const z = mojZawodnik(s); const dna = (z.dna ?? 0) >>> 0;
  return { dna, wiek: z.wiek, profil: profilWygladu(dna, "zawodnik"), starzenie: starzenieOsoby({ dna, wiek: z.wiek, rola: "zawodnik" }) };
}

/** „Jak wyglądałem”: zawodnik w kolejnych sezonach kariery (wiek i klub sezonu) + zapowiedź „jako trener”. Portret liczy wspólny
 *  generator starzenia z tego samego DNA i genów (także tych z kreatora), więc twarz z każdego sezonu jest odtwarzalna po wczytaniu. */
export function galeriaWygladu(s: StanGry, trener = true): { sezon: number; wiek: number; klub: string; rola: "junior" | "zawodnik" | "bramkarz" | "trener"; przyszlosc?: boolean }[] {
  const kz = kzStan(s); const z = mojZawodnik(s);
  const out: ReturnType<typeof galeriaWygladu> = [];
  const klubSezonu = (sez: number) => wierszeKarieryZawodnika(s).filter((w) => w.sezon === sez).sort((a, b) => b.minuty - a.minuty)[0]?.klub
    ?? (sez === kz.start.sezon ? kz.start.klub : s.kluby[s.mojKlub]?.nazwa ?? "");
  for (let sez = kz.start.sezon; sez <= s.sezon; sez++) {
    const wiek = z.wiek - (s.sezon - sez);
    out.push({ sezon: sez, wiek, klub: klubSezonu(sez), rola: wiek < 19 ? "junior" : z.poz === "BR" ? "bramkarz" : "zawodnik" });
  }
  if (trener) for (const w of [Math.max(z.wiek + 5, 45), Math.max(z.wiek + 15, 58)]) out.push({ sezon: s.sezon + (w - z.wiek), wiek: w, klub: "", rola: "trener", przyszlosc: true });
  return out;
}

/** Krótka linijka statusu do nagłówka ekranu. */
export function naglowek(s: StanGry): string {
  const p = profilZawodnika(s); const d = decyzjaTrenera(s);
  return `${p.imie} ${p.nazwisko} · ${p.wiek} l. · ${p.pozycja} · OVR ${PL(p.ovr)} · ${p.klub} (${p.druzyna}) · ${d.status === "XI" ? "pierwszy skład" : d.status === "lawka" ? "ławka" : d.status === "pozaKadra" ? "poza kadrą" : p.status}`;
}
