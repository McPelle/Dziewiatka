// Plan minuty w 3D (łatka 1.11.1) — JEDNO źródło tego, co widać na boisku w danej minucie, liczone z wyniku symulacji
// (sekwencja akcji PunktAkcji + przyrost statystyk i kartek tej minuty). Nie losuje niczego z Math.random: skrót z klucza
// (mecz, połowa, minuta, punkt) — ten sam mecz daje ten sam obraz (determinizm; kariera menedżera i zawodnika widzą to samo).
//  • rodzaj każdego zagrania (podanie, długie, dośrodkowanie, strzał, główka, wznowienie bramkarza, aut, prowadzenie),
//  • strzały z wynikiem z silnika (gol / obrona / słupek / obok / w mur / gol ze spalonego) — liczba = przyrost m.staty.strz,
//  • pojedynki przy odbiorze (przechwyt, bark, czysty wślizg, doskok, w powietrzu) — bez upadków i gwizdka,
//  • faule TYLKO z symulacji: „wolny” / „faul” / „karny” w sekwencji oraz faule z licznika silnika w tej minucie
//    (m.staty.faule — silnik liczy je osobno od sekwencji: 3D pokazuje je na początku albo na końcu akcji), kartka przy faulu
//    tego, kogo ukarał silnik,
//  • decyzje bramkarza przy dośrodkowaniu (chwyt / piąstka / zostaje — zgodnie z tym, kto ma piłkę dalej) i przy wznowieniu.
// Moduł czysty (bez three) — Mecz3D i tester (scripts/latka1111) liczą z niego to samo.
import type { PunktAkcji } from "../../../engine/meczNaZywo";
import { los01 } from "./los";
import { pojedynekOdbioru, rodzajFaulu, upadekPoFaulu, type Pojedynek, type RodzajFaulu } from "./pojedynki";
import { wyjscieDoDosrodkowania, wznowienieBramkarza, type DecyzjaDosrodkowania, type Wznowienie } from "./bramkarz";
import type { ProfilTaktyki } from "./taktyka";

type Sd = "dom" | "gosc";
export type RodzajZagrania = "start" | "podanie" | "dlugie" | "dosrodkowanie" | "strzal" | "glowka" | "wznowienie" | "aut" | "prowadzenie" | "rykoszet" | "staly";
export type WynikStrzalu = "gol" | "obrona" | "slupek" | "obok" | "mur" | "spalony";
export interface PlanOdcinka {
  /** indeks punktu końcowego (odcinek sek[i-1] → sek[i]); 0 — punkt startowy */ i: number;
  rodzaj: RodzajZagrania;
  strzal?: { sd: Sd; wynik: WynikStrzalu };
  /** liczba [0,1) z klucza — rozrzut prędkości zagrania (zamiast Math.random) */ jitter: number;
  /** strona podkręcenia (gdy zagranie bez fizyki z silnika) */ krec: -1 | 1;
  pojedynek?: Pojedynek;
  bramkarz?: { kto?: string; dosr?: DecyzjaDosrodkowania; wzn?: Wznowienie };
}
export interface FaulPlanu {
  /** drużyna faulująca */ sd: Sd;
  /** indeks punktu, przy którym faul (0 — przed akcją: rzut wolny to pierwsze zagranie; −1 — po akcji) */ przy: number;
  ofiara?: string; sprawca?: string; rodzaj: RodzajFaulu; /** ile sekund leży faulowany (0 — nie upada) */ upadek: number;
  kartka?: "zolta" | "czerwona";
  /** skąd faul: punkt sekwencji („wolny”, „karny”, „faul” przed kartką) albo licznik fauli silnika w tej minucie */ zrodlo: "wolny" | "karny" | "kartka" | "licznik";
  /** czy silnik liczy ten faul w m.staty.faule (faule przy karnym i przed kartką silnik pokazuje, ale nie dolicza) */ liczony: boolean;
}
export interface PlanMinuty { odcinki: PlanOdcinka[]; faule: FaulPlanu[]; strzaly: [number, number]; gole: [number, number]; faulyLiczone: [number, number]; uwagi: string[] }

export interface WejsciePlanu {
  /** klucz meczu i minuty (np. `${dom}|${gosc}|${polowa}|${min}`) — ziarno wszystkich decyzji */
  klucz: string;
  sek: readonly PunktAkcji[];
  /** strona zawodnika (dom/gość) i czy to bramkarz */
  sd: (id?: string) => Sd | undefined; br: (id?: string) => boolean;
  atr?: (id: string) => { odbior?: number; agr?: number; sila?: number } | undefined;
  /** przyrost statystyk w tej minucie z symulacji [dom, gość] */
  delta: { strz: [number, number]; faule: [number, number]; gole: [number, number] };
  /** kartki z tej minuty (z symulacji) */
  kartki: readonly { id: string; sd: Sd; typ: "zolta" | "czerwona"; opis?: string }[];
  profil?: Record<Sd, ProfilTaktyki>;
  /** zdarzenie kończące poprzednią akcję (wznowienie z rąk po obronie) */
  poprzZd?: string;
}

const NA_BRAMKE = new Set(["gol", "obrona", "slupek", "strzal", "spalony"]);
const SFG = new Set(["rozny", "wolny", "karny", "aut"]);
const M = (a: PunktAkcji, b: PunktAkcji) => Math.hypot((b.x - a.x) * 1.05, (b.y - a.y) * 0.68);
/** Strona strzelająca z kierunku (gospodarze atakują ku x = 100). */
const sdStrzalu = (b: PunktAkcji): Sd => (b.x > 50 ? "dom" : "gosc");
const przy = (b: PunktAkcji) => b.x >= 97 || b.x <= 3;

/** Punkt celu strzału, który jest golem (x silnika): w głąb siatki, przy wysokim strzale płycej — piłka mija linię pod poprzeczką
 *  (tor opada do punktu końcowego, więc na linii jest wyżej niż na końcu). */
export const celGolaX = (b: { x: number; hk?: number }) => (b.x > 50 ? 100.3 : -0.3); // tuż za linią: dalej piłkę niesie wolna fizyka w głąb siatki
/** Wysokość piłki (hk: środek = promień + hk) na końcu toru gola: na linii pod poprzeczką z zapasem — tor opadający jest na linii
 *  ~5 cm wyżej niż na końcu, a spód poprzeczki (2,44 − 0,06) nie może dotknąć piłki (promień 0,2): środek ≤ 2,1 m. */
export const wysGola = (hk: number) => Math.min(hk, 1.85);
/** Gol z ostrego kąta (np. główka przy bliższym słupku): koniec toru [m, układ sceny] odsunięty od słupka tak, by piłka
 *  (promień 0,2 m) minęła go z zapasem — bez tego gol z silnika odbijał się w 3D od słupka (tester 1.11.1). */
export function celGolaZ(a: { x: number; z: number }, b: { x: number; z: number }, linia: number): number {
  const ZAPAS = 0.45, SL = 3.66, px = Math.sign(b.x || 1) * linia;
  const odl = (z: number, ps: number) => { const dx = b.x - a.x, dz = z - a.z, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - a.x) * dx + (ps - a.z) * dz) / L)); return Math.hypot(a.x + t * dx - px, a.z + t * dz - ps); };
  let z = b.z;
  for (let i = 0; i < 60 && Math.abs(z) < SL - 0.3; i++) { const sl = odl(z, -SL) < ZAPAS ? -SL : odl(z, SL) < ZAPAS ? SL : 0; if (!sl) break; z -= Math.sign(sl) * 0.05; }
  return z;
}
/** Czas lotu zagrania [s] (wspólny dla sceny i testera): strzał z prędkości z silnika, górą — z wysokości łuku i dystansu
 *  (dalekie podanie wolniej: opór powietrza, piłka „wisi” — bez tego celowanie wymuszało ponad 40 m/s), po ziemi — z dystansu. */
export const czasZagrania = (d: number, h: number, strzal: boolean, vStrz: number) =>
  Math.max(0.2, strzal ? (d / vStrz) * 1.08 : h > 0.6 ? Math.max(Math.sqrt((8 * h) / 9.81) * 1.05, (d / 24) * (1 + d / 150)) : Math.max(0.45, d / (11 + d * 0.12)));

/** Czy punkt `i` kończy strzał (z wynikiem) — ta sama reguła w 3D i w testerze. */
export function wynikStrzalu(sek: readonly PunktAkcji[], i: number): WynikStrzalu | null {
  const b = sek[i], a = sek[i - 1]; if (!b || !a) return null;
  const z = b.zdarzenie;
  if (z && NA_BRAMKE.has(z) && przy(b)) return z === "strzal" ? "obok" : (z as WynikStrzalu);
  if (a.zdarzenie === "wolny" && !z && !b.nosnik && b.hk !== undefined && Math.abs(b.x - a.x) > 5 && Math.abs(b.x - a.x) < 12) return "mur"; // strzał w mur (9,15 m) → rykoszet
  return null;
}

export function planMinuty(w: WejsciePlanu): PlanMinuty {
  const { sek, klucz } = w, odc: PlanOdcinka[] = [], faule: FaulPlanu[] = [], uwagi: string[] = [];
  const strzaly: [number, number] = [0, 0], gole: [number, number] = [0, 0];
  const J = (sd: Sd) => (sd === "dom" ? 0 : 1), inna = (sd: Sd): Sd => (sd === "dom" ? "gosc" : "dom");
  const sdPkt = (p: PunktAkcji | undefined) => w.sd(p?.nosnik);
  for (let i = 0; i < sek.length; i++) {
    const b = sek[i], a = sek[i - 1], kl = `${klucz}|${i}`;
    const o: PlanOdcinka = { i, rodzaj: "start", jitter: los01(kl, "v"), krec: los01(kl, "k") < 0.5 ? -1 : 1 };
    if (a) {
      const dl = M(a, b), h = Math.max(b.h ?? 0, 0), ws = wynikStrzalu(sek, i);
      if (ws) {
        const sd = ws === "mur" ? (sdPkt(a) ?? (a.x > 50 ? "dom" : "gosc")) : sdStrzalu(b);
        o.rodzaj = (a.h ?? 0) >= 1.8 || b.fiz?.r === "gl" ? "glowka" : "strzal"; o.strzal = { sd, wynik: ws };
        strzaly[J(sd)]++; if (ws === "gol") gole[J(sd)]++;
      } else if (sek[i - 1 - 1] && wynikStrzalu(sek, i - 1) === "mur") o.rodzaj = "rykoszet";
      else if (w.br(a.nosnik) && (a.x < 12 || a.x > 88)) {
        o.rodzaj = "wznowienie";
        o.bramkarz = { kto: a.nosnik, wzn: wznowienieBramkarza(dl, w.profil?.[w.sd(a.nosnik) ?? "dom"]?.wznowienie ?? "mieszane", i === 1 && w.poprzZd === "obrona", kl) };
      } else if (a.zdarzenie === "aut") o.rodzaj = "aut";
      else if (a.zdarzenie === "rozny" || (h >= 2 && (a.y < 18 || a.y > 82) && (b.x > 80 || b.x < 20))) o.rodzaj = "dosrodkowanie";
      else if (a.zdarzenie && SFG.has(a.zdarzenie)) o.rodzaj = "staly";
      else if (a.nosnik && a.nosnik === b.nosnik) o.rodzaj = "prowadzenie";
      else o.rodzaj = h >= 3 || dl > 32 ? "dlugie" : "podanie";
      // dośrodkowanie w pole karne: bramkarz broniących — chwyt tylko, gdy silnik daje mu piłkę; przy strzale zostaje na linii
      if (o.rodzaj === "dosrodkowanie" && (b.x > 83 || b.x < 17)) {
        const brSd: Sd = b.x > 50 ? "gosc" : "dom", nast = sek[i + 1];
        const kto = b.nosnik && w.br(b.nosnik) && w.sd(b.nosnik) === brSd ? "bramkarz" : wynikStrzalu(sek, i + 1) || (b.zdarzenie && NA_BRAMKE.has(b.zdarzenie)) ? "strzal" : b.nosnik && w.sd(b.nosnik) !== brSd ? "atak" : "wybicie";
        const od = (brSd === "dom" ? b.x : 100 - b.x) * 1.05, bok = (b.y - 50) * 0.68; void nast;
        o.bramkarz = { dosr: wyjscieDoDosrodkowania({ od, bok }, Math.max(b.h ?? 2.2, 2.2), kto, { przedpole: 0.5 }, kl) };
      }
      // odbiór: nośnik zmienia drużynę (nie przy stałych fragmentach i strzałach) — pojedynek bez faulu
      const sa = sdPkt(a), sb = sdPkt(b);
      if (sa && sb && sa !== sb && !o.strzal && !(b.zdarzenie && SFG.has(b.zdarzenie)) && !w.br(b.nosnik) && b.nosnik) {
        const at = w.atr?.(b.nosnik);
        o.pojedynek = pojedynekOdbioru({ wygrywa: b.nosnik, przegrywa: a.nosnik, dl, h: a.h ?? h, hk: b.hk ?? 0, prowadzenie: dl < 9, wlasnaPolowa: (sb === "dom" ? b.x : 100 - b.x) < 50, odbior: at?.odbior, agr: at?.agr, sila: at?.sila }, kl);
      }
    }
    odc.push(o);
  }
  // ——— FAULE ———
  for (let i = 0; i < sek.length; i++) {
    const b = sek[i], kl = `${klucz}|${i}|f`;
    if (b.zdarzenie === "wolny") { // rzut wolny: faul drużyny broniącej na atakującym (poprzedni nośnik tej samej drużyny co wykonawca)
      const wyk = b.nosnik, sdW = w.sd(wyk) ?? (b.x > 50 ? "dom" : "gosc"), pop = sek[i - 1]?.nosnik, ofiara = pop && w.sd(pop) === sdW ? pop : wyk;
      const rodzaj = rodzajFaulu({ zTylu: los01(kl, "t") < 0.4 }, kl); faule.push({ sd: inna(sdW), przy: i, ofiara, rodzaj, upadek: upadekPoFaulu(rodzaj), zrodlo: "wolny", liczony: true });
    } else if (b.zdarzenie === "faul") {
      const sdO = w.sd(b.nosnik) ?? (b.x > 50 ? "dom" : "gosc"), karny = sek[i + 1]?.zdarzenie === "karny";
      const rodzaj = rodzajFaulu({ zTylu: false, pole: karny }, kl); faule.push({ sd: inna(sdO), przy: i, ofiara: b.nosnik, rodzaj, upadek: Math.max(1.2, upadekPoFaulu(rodzaj)), zrodlo: karny ? "karny" : "kartka", liczony: false });
    }
  }
  // faule z licznika silnika (m.staty.faule bez punktu w sekwencji): na końcu akcji, gdy piłkę ma rywal faulującego,
  // albo przed akcją (rzut wolny = pierwsze zagranie), gdy akcję zaczyna rywal; inaczej po akcji (faul po stracie)
  const ost = sek[sek.length - 1], pierw = sek[0];
  for (const sd of ["dom", "gosc"] as const) {
    const juz = faule.filter((f) => f.sd === sd && f.liczony).length, ile = w.delta.faule[J(sd)] - juz;
    if (ile < 0) uwagi.push(`${sd}: w sekwencji ${juz} fauli liczonych, silnik doliczył ${w.delta.faule[J(sd)]}`);
    for (let k = 0; k < ile; k++) {
      const kl = `${klucz}|L${sd}${k}`;
      const koniecOk = !ost?.zdarzenie && sdPkt(ost) !== sd && !faule.some((f) => f.przy === -1);
      const startOk = sdPkt(pierw) === inna(sd) && !faule.some((f) => f.przy === 0);
      const p = koniecOk ? -1 : startOk ? 0 : -1;
      const ofiara = p === -1 ? (sdPkt(ost) === inna(sd) ? ost?.nosnik : undefined) : undefined; // przed akcją faulowany jest kolega wykonawcy (wybiera scena)
      const rodzaj = rodzajFaulu({ zTylu: los01(kl, "t") < 0.45 }, kl);
      faule.push({ sd, przy: p, ofiara, rodzaj, upadek: upadekPoFaulu(rodzaj), zrodlo: "licznik", liczony: true });
    }
  }
  // kartki: przy faulu tej drużyny (sprawca = ukarany) — za faul / wejście / brutalność; za dyskusje i grę na czas bez faulu
  for (const k of w.kartki) {
    if (!/faul|wejści|brutal|przerwani|uderzeni|ręk|zagranie|nieczyst|łokie|atak/i.test(k.opis ?? "faul")) continue;
    const f = faule.find((x) => x.sd === k.sd && !x.kartka && x.zrodlo !== "wolny" && x.zrodlo !== "licznik") ?? faule.find((x) => x.sd === k.sd && !x.kartka);
    if (f) { f.kartka = k.typ; f.sprawca = k.id; f.upadek = upadekPoFaulu(f.rodzaj, k.typ); }
    else { const rodzaj = rodzajFaulu({ zTylu: true }, `${klucz}|K${k.id}`); faule.push({ sd: k.sd, przy: -1, sprawca: k.id, ofiara: sdPkt(ost) === inna(k.sd) ? ost?.nosnik : undefined, rodzaj, upadek: upadekPoFaulu(rodzaj, k.typ), kartka: k.typ, zrodlo: "kartka", liczony: false }); }
  }
  const faulyLiczone: [number, number] = [faule.filter((f) => f.sd === "dom" && f.liczony).length, faule.filter((f) => f.sd === "gosc" && f.liczony).length];
  return { odcinki: odc, faule, strzaly, gole, faulyLiczone, uwagi };
}

/** Wejście planu z meczu na żywo: przyrost statystyk między dwoma migawkami (scena trzyma poprzednią). */
export interface MigawkaStatystyk { strz: [number, number]; faule: [number, number]; gd: number; gg: number; kartki: number }
export const migawka = (m: { staty: { strz: [number, number]; faule: [number, number] }; gd: number; gg: number; kartki: unknown[] }): MigawkaStatystyk =>
  ({ strz: [m.staty.strz[0], m.staty.strz[1]], faule: [m.staty.faule[0], m.staty.faule[1]], gd: m.gd, gg: m.gg, kartki: m.kartki.length });
export const roznica = (a: MigawkaStatystyk, b: MigawkaStatystyk) => ({ strz: [b.strz[0] - a.strz[0], b.strz[1] - a.strz[1]] as [number, number], faule: [b.faule[0] - a.faule[0], b.faule[1] - a.faule[1]] as [number, number], gole: [b.gd - a.gd, b.gg - a.gg] as [number, number] });
