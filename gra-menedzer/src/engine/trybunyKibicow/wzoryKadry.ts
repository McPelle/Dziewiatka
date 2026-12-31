// Oprawy kibiców reprezentacji Polski bez powtórek (2.2.0): układy bieli i czerwieni, pozy orła, pieśni i kolejność na kolejne mecze. Czysty TS (bez DOM).
// PIEŚNI — tylko śpiewane na meczach kadry (odczyt 30.12.2026): „Do boju Polsko” — sport.fakt.pl; „Jesteśmy zawsze tam, gdzie nasza Polska gra”, „Polacy, gramy u siebie” —
// przegladsportowy.onet.pl (Kowno), sportowefakty.wp.pl (Helsinki); „Polska gola”, „Hej, Polska, gol!”, „Biało-czerwone to barwy niezwyciężone” — przegladsportowy.onet.pl (Malta);
// „Hej, hej, Polska” — youtube.com (oficjalna przyśpiewka kibiców); „Jeszcze Polska nie zginęła” — początek hymnu. „Polska, biało-czerwoni” — se.pl (Chorzów, mecz z Mołdawią).
// „Polacy, nic się nie stało” pominięte: śpiewa się po porażce. MODEL: układy pól, pozy orła i kolejność.
export const PIESNI_KADRY = ["Polacy, gramy u siebie", "Jesteśmy zawsze tam, gdzie nasza Polska gra", "Hej, Polska, gol!", "Biało-czerwone to barwy niezwyciężone", "Polska gola", "Jeszcze Polska nie zginęła", "Hej, hej, Polska", "Polska, biało-czerwoni"] as const;
export const POZY_ORLA = ["w koronie", "głowa z profilu", "w locie", "atakuje ze szponami", "szybuje pod słońce", "szpony na piłce", "jedno wielkie skrzydło", "siedzi na piłce", "ludowa wycinanka"] as const;
export const UKLADY_ORLA = ["gigant", "portret", "medalion", "skos", "pod-napisem"] as const;
export const POL_KADRY = 12, PISM = 6; /** style płachty z orłem (malowanaScena); bez negatywu — orzeł zostaje biały */ const STYLE_ORLA = [0, 1, 2, 3, 5, 6, 7], KROTKIE = ["Polska gola", "Hej, hej, Polska", "Polska"];
const u1 = (x: number) => x - Math.floor(x);
/** Czy punkt płachty (u, v — 0…1 od lewej i od góry; `a` = szerokość / wysokość) jest w pierwszym kolorze. Ten sam wzór dla płótna i dla kartonów. */
export function poleKadry(n: number, u: number, v: number, a: number): boolean {
  const x = (u - 0.5) * a, y = v - 0.5;
  switch (n) { // kartoniady: litera nigdy nie jest przecięta w poziomie, więc czyta się z kamery TV
    case 22: return Math.abs(x) > a / 6; // trzy szerokie pasy (płótno)
    case 23: return x < 0.13 * Math.sin(v * 9.4); // pionowa fala (płótno)
    case 12: return true; // jednolite
    case 13: return Math.abs(x) < a * 0.46 && Math.abs(y) < 0.4; // ramka
    case 14: return x < 0; // dwie połowy sektora
    case 15: return v < 0.8; // pas dolny
    case 16: return Math.abs(x) < a * 0.43; // boki
    case 17: return Math.abs(x) > a * 0.17; // środek
    case 18: return Math.abs(x) / a - Math.abs(y) * 0.5 < 0.27; // rogi
    case 19: return x + y * 1.2 < 0; // skos
    case 20: return Math.abs(x + y) < a * 0.3; // ukośna szarfa
    case 21: return v > 0.12 && v < 0.88; // pasy u góry i u dołu
  }
  switch (((n % POL_KADRY) + POL_KADRY) % POL_KADRY) {
    case 0: return y < 0; // flaga
    case 1: return x + y * 0.9 < 0; // przecięta na ukos
    case 2: return y < 0.13 * Math.sin(u * 9.4); // falująca
    case 3: return u1((x + y * 0.8) / 0.95 + 0.25) < 0.5; // szerokie skosy
    case 4: return Math.abs(x + y * 1.1) > a * 0.3; // dwa narożniki
    case 5: return (Math.floor(u * 4) + Math.floor(v * 2)) % 2 === 0; // wielka szachownica
    case 6: return u1((x + Math.abs(y) * 1.1) / 0.9) < 0.5; // strzałki
    case 7: { const q = x / 0.62, w = -(y + 0.02) / 0.42; return (q * q + w * w - 0.55) ** 3 - q * q * w * w * w > 0; } // serce
    case 8: return y < 0.42 - (Math.abs(x) / a) * 1.7; // klin
    case 9: return Math.abs(x) / (a * 0.46) + Math.abs(y) / 0.46 > 1; // romb
    case 10: return u1(v * 3 + 0.04) < 0.5; // pasy
    default: return (x < 0) === (y < 0); // cztery pola
  }
}
export type RodzajPokazu = "do-boju" | "orzel" | "kartony" | "flagi" | "szaliki";
export interface ProjektKadry { rodzaj: RodzajPokazu; haslo: string; pole: number; odwrotnie: boolean; pismo: number; obrys: boolean; poza: number; styl: number; uklad: number; /** ustawienie flag w lesie flag 0–4 */ las: number; klucz: string }
const PIERWSZE: RodzajPokazu[] = ["do-boju", "orzel", "kartony"], DRUGIE: RodzajPokazu[] = ["flagi", "kartony", "orzel", "szaliki", "do-boju", "orzel", "flagi", "do-boju", "kartony", "szaliki"], WYJAZD: RodzajPokazu[] = ["flagi", "do-boju", "szaliki", "do-boju"];
function rodzaje(n: number, dom: boolean): [RodzajPokazu, RodzajPokazu] { const A = dom ? PIERWSZE[n % 3] : "do-boju", B = dom ? DRUGIE : WYJAZD; for (let k = 0; ; k++) { const b = B[(n + k) % B.length]; if (b !== A || !dom) return [A, b]; } }
/** Dwa pokazy n-tego meczu kadry. Pierwszy zawsze z „Do boju Polsko” (zasada 40): flaga, orzeł albo kartoniada; drugi innego rodzaju (na wyjeździe czasem druga flaga), z pieśnią.
 *  Wygląd bierze się z licznika pokazów danego rodzaju, więc poza orła wraca najwcześniej po dziewięciu orłach, zawsze w innym stylu i układzie. */
export function projektyKadry(n: number, dom: boolean, doBoju: string): [ProjektKadry, ProjektKadry] {
  n = Math.max(0, Math.floor(n)); const ile = new Map<string, number>(), dolicz = (r: string) => { const q = ile.get(r) ?? 0; ile.set(r, q + 1); return q; }; for (let m = 0; m < n; m++) rodzaje(m, dom).forEach((r, k) => dolicz(r === "kartony" && k ? "kartony2" : r)); /* kartoniada z „Do boju Polsko” ma własny licznik */
  const p = (rodzaj: RodzajPokazu, haslo: string): ProjektKadry => { const i = dolicz(rodzaj === "kartony" && haslo !== doBoju ? "kartony2" : rodzaj), o = Math.floor(i / 14), oo = Math.floor(i / 9), m12 = (i * 7 + o * 3) % 12, kar = rodzaj === "kartony", dod = rodzaj === "flagi" ? 3 : rodzaj === "szaliki" ? 8 : 0, q = { rodzaj, haslo: kar && haslo !== doBoju ? KROTKIE[i % 3] : haslo, pole: kar ? 12 + ((i * 3) % 10) : ((q) => (q < POL_KADRY ? q : q + 10))((i * 5 + dod) % 14), odwrotnie: kar ? (i + Math.floor(i / 10)) % 2 === 1 : m12 >= 6, pismo: kar ? (i + o * 3) % PISM : m12 % 6, obrys: kar ? (Math.floor(i / 2) + o + Math.floor(o / 6)) % 2 === 0 : (m12 + Math.floor(m12 / 6)) % 2 === (dom ? 0 : 1) /* 2.4.0: u siebie i na wyjeździe osobne zestawy — liczniki obu serii nie wiedzą o sobie i ta sama płachta mogła wrócić po kilku pokazach */, poza: i % 9, styl: STYLE_ORLA[(i * 5 + oo) % 7], uklad: (i + oo * 2) % UKLADY_ORLA.length, las: i % 5 };
    return { ...q, klucz: rodzaj === "orzel" ? `orzel|${q.poza}|${q.styl}|${q.uklad}` : kar ? `kartony|${q.pole}|${q.odwrotnie}|${q.haslo}` : `${rodzaj}|${q.pole}|${q.odwrotnie}|${q.pismo}|${q.obrys}` }; };
  const [a, b] = rodzaje(n, dom); return [p(a, doBoju), p(b, PIESNI_KADRY[(n + Math.floor(n / PIESNI_KADRY.length)) % PIESNI_KADRY.length])];
}
/** Numer meczu kadry w tej karierze (0, 1, 2…): ten sam mecz zawsze dostaje ten sam numer. Zapis w `oprawyUzyte.Polska`, więc nowe oprawy nie wracają także po wczytaniu gry. */
export function numerMeczuKadry(s: { oprawyUzyte?: Record<string, string[]> }, klucz: string): number {
  const l = ((s.oprawyUzyte ??= {}).Polska ??= []), k = klucz.replace(/\|/g, "/"), j = l.find((x) => x.endsWith(`||${k}`)); if (j) return Number(j.split("|")[1]) || 0;
  const n = l.reduce((q, x) => Math.max(q, (Number(x.split("|")[1]) || 0) + 1), 0); l.push(`kadra|${n}||${k}`); if (l.length > 400) l.splice(0, l.length - 400); return n;
}
