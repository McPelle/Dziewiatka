// SW3: MECHANIZM ZACHOWAŃ MŁYNA I SEKTORA GOŚCI (2.4.0, tylko 11 × 11). Nie lista scenek, lecz klocki: kto × miejsce × poza × rekwizyt × nastrój × chwila meczu.
// 1) układ grupy = jeden wzór ruchu w shaderze (zasoby/kibic3d GLSL_RUCH, U_UKLAD) i wiersz parametrów: okres, przesunięcie w rzędach / kolumnach / między połowami, ręce, skok, siad, obrót, kołysanie;
// 2) katalog wszystkich zachowań z miejscem w kodzie, które je pokazuje; 3) plan meczu z numeru meczu klubu: kolejność układów jest numerem w systemie pozycyjnym, więc dwa mecze tego samego klubu
// nie mają tego samego planu, a zapis kariery nie potrzebuje nowego pola. Wzory: doping stadionowy, „siadamy i wstajemy”, objęci i kołysanie, dwie strony na przemian. Liczby i czasy — MODEL.
import { Vector4 } from "three";
import { U_UKLAD } from "../zasoby/kibic3d";

export type ChwilaMeczu = "spokoj" | "napor" | "gol" | "stracony" | "koncowka" | "porazka" | "przed";
/** T okres [s]; rz / kol / str: opóźnienie na rząd, na metr wzdłuż trybuny, między połowami (część okresu); szer: jaka część okresu trwa ruch; rece 1 obie, −1 jedna, 2 klaskanie nad głową, 3 ramiona na barkach sąsiadów; skok [m]; siad, obrot 0…1; kolys [rad] */
export interface UkladGrupy { id: string; nazwa: string; chwile: ChwilaMeczu[]; T: number; rz?: number; kol?: number; str?: number; szer: number; rece?: number; skok?: number; siad?: number; obrot?: number; kolys?: number; /** rekwizyt całej grupy */ rekwizyt?: "szaliki" | "race"; /** układ, który ma nastąpić od razu po tym (przysiad → wybuch radości) */ potem?: string; /** ile trwa [s] */ czas: number }
const S: ChwilaMeczu[] = ["spokoj", "przed"], N: ChwilaMeczu[] = ["spokoj", "napor", "koncowka"], W: ChwilaMeczu[] = ["spokoj", "napor", "przed", "koncowka"];
export const UKLADY: UkladGrupy[] = [
  { id: "fala-bok", nazwa: "fala rąk wzdłuż sektora", chwile: W, T: 3.6, kol: 0.03, szer: 0.3, rece: 1, skok: 0.05, czas: 22 },
  { id: "fala-powrot", nazwa: "fala w drugą stronę", chwile: W, T: 3.2, kol: -0.035, szer: 0.3, rece: 1, skok: 0.05, czas: 20 },
  { id: "fala-gora", nazwa: "fala od płotu do góry sektora", chwile: N, T: 3, rz: 0.06, szer: 0.28, rece: 1, czas: 20 },
  { id: "fala-dol", nazwa: "fala z góry na dół", chwile: N, T: 2.8, rz: -0.06, szer: 0.28, rece: 1, skok: 0.06, czas: 18 },
  { id: "fala-skos", nazwa: "fala na ukos", chwile: N, T: 3.4, rz: 0.05, kol: 0.025, szer: 0.3, rece: 1, czas: 20 },
  { id: "rzedy-skok", nazwa: "rzędy skaczą na przemian", chwile: N, T: 0.96, rz: 0.5, szer: 0.5, skok: 0.1, kolys: 0.02, czas: 24 },
  { id: "strony-rece", nazwa: "dwie połowy odpowiadają sobie", chwile: W, T: 4.4, str: 0.5, szer: 0.42, rece: 1, czas: 26 },
  { id: "strony-skok", nazwa: "raz skacze jedna połowa, raz druga", chwile: N, T: 6, str: 0.5, szer: 0.46, skok: 0.07, rece: -1, czas: 26 },
  { id: "siad-wstan", nazwa: "siadamy i wstajemy", chwile: S, T: 5.2, szer: 0.46, siad: 1, czas: 28 },
  { id: "siad-rzedy", nazwa: "siadanie rzędami od płotu", chwile: S, T: 6.4, rz: 0.045, szer: 0.42, siad: 1, czas: 30 },
  { id: "siad-wybuch", nazwa: "długi przysiad i nagłe wstanie", chwile: N, T: 7.6, szer: 0.66, siad: 0.85, czas: 31 },
  { id: "objeci", nazwa: "objęci, kołysanie w bok", chwile: S, T: 3.4, szer: 0.5, rece: 3, kolys: 0.2, czas: 30 },
  { id: "objeci-rzedy", nazwa: "objęci, co drugi rząd w przeciwną stronę", chwile: S, T: 3.2, rz: 0.5, szer: 0.5, rece: 3, kolys: 0.18, czas: 28 },
  { id: "tylem-skok", nazwa: "plecami do boiska, skoki", chwile: N, T: 0.96, szer: 0.5, skok: 0.1, obrot: 1, czas: 20 },
  { id: "tylem-kolys", nazwa: "plecami do boiska, kołysanie", chwile: S, T: 3.3, szer: 0.5, kolys: 0.14, obrot: 1, czas: 22 },
  { id: "rece-wolno", nazwa: "ręce powoli w górę i w dół", chwile: S, T: 7.5, szer: 0.5, rece: 1, czas: 30 },
  { id: "piesc", nazwa: "pięść w górę w takt", chwile: N, T: 1.92, szer: 0.4, rece: -1, czas: 24 },
  { id: "klasniecie", nazwa: "jedno klaśnięcie nad głową i cisza", chwile: ["koncowka", "przed", "spokoj"], T: 3.8, szer: 0.12, rece: 1, czas: 26 },
  { id: "szachownica", nazwa: "szachownica: co druga osoba", chwile: N, T: 1.92, rz: 0.5, kol: 1, szer: 0.42, rece: 1, czas: 22 },
  { id: "kolumny", nazwa: "pionowe pasy ludzi na przemian", chwile: S, T: 3.8, kol: 0.125, szer: 0.42, rece: 1, czas: 24 },
  { id: "klask-gora", nazwa: "całą grupą klaskanie nad głową", chwile: W, T: 0.96, szer: 0.5, rece: 2, czas: 26 },
  { id: "szaliki", nazwa: "szaliki rozciągnięte nad głową, kołysanie", chwile: W, T: 4.2, szer: 0.5, rece: 1, kolys: 0.07, rekwizyt: "szaliki", czas: 30 },
  { id: "skok-razem", nazwa: "cała grupa skacze w jednym takcie", chwile: N, T: 0.72, szer: 0.6, skok: 0.24, rece: -1, czas: 24 },
  { id: "race-naraz", nazwa: "race odpalone naraz, ręce w górze", chwile: ["koncowka", "przed"], T: 5, szer: 0.6, rece: 1, rekwizyt: "race", czas: 26 },
  { id: "kucniecie", nazwa: "wszyscy w dół przed wspólnym wybuchem", chwile: N, T: 60, szer: 0.98, siad: 1, czas: 9, potem: "wybuch" },
  { id: "podwojny", nazwa: "krótkie skoki całego sektora", chwile: ["napor", "koncowka", "gol"], T: 0.48, szer: 0.55, skok: 0.07, czas: 20 },
  { id: "wybuch", nazwa: "wybuch radości: skoki i ręce", chwile: ["gol"], T: 0.96, szer: 0.55, skok: 0.16, rece: 1, czas: 18 },
  { id: "lawina", nazwa: "lawina radości z góry sektora", chwile: ["gol"], T: 1.9, rz: -0.09, szer: 0.5, skok: 0.14, rece: 1, czas: 16 },
  { id: "gol-strony", nazwa: "po golu: połowy przekrzykują się", chwile: ["gol"], T: 2.4, str: 0.5, szer: 0.5, skok: 0.12, rece: 1, czas: 18 },
  { id: "cisza", nazwa: "cisza i bezruch", chwile: ["stracony", "porazka"], T: 10, szer: 0.5, czas: 9 },
  { id: "podniesienie", nazwa: "po stracie: ręce w górę na znak wsparcia", chwile: ["stracony", "porazka"], T: 5.5, szer: 0.55, rece: 1, czas: 22 },
  { id: "porazka-tylem", nazwa: "część odwraca się plecami", chwile: ["porazka"], T: 9, kol: 1, rz: 0.5, szer: 0.5, obrot: 1, czas: 20 },
];

/** Skąd w kodzie widać zachowanie: układ grupy (wyżej), poza osoby w shaderze albo istniejący moduł sceny. */
export interface Zachowanie { id: string; grupa: "plot" | "mlyn" | "emocje" | "zwykle" | "goscie" | "napiecie" | "piro"; nazwa: string; gdzie: string }
const Z = (grupa: Zachowanie["grupa"], gdzie: string, ...n: string[]): Zachowanie[] => n.map((nazwa) => ({ id: nazwa.toLowerCase().replace(/[^a-ząćęłńóśźż]+/g, "-"), grupa, nazwa, gdzie }));
export const KATALOG: Zachowanie[] = [
  ...UKLADY.map((u) => ({ id: u.id, grupa: (u.chwile.includes("gol") || u.chwile.includes("stracony") || u.chwile.includes("porazka") ? "emocje" : "mlyn") as Zachowanie["grupa"], nazwa: u.nazwa, gdzie: "zachowaniaKibicow" })),
  ...Z("plot", "zasoby/kibic3d.ts", "wspinanie na płot", "siad na poręczy przodem", "siad okrakiem", "siad plecami do boiska i prowadzenie swoich", "stanie na poręczy z ręką na siatce", "machanie nogami z płotu", "zejście z płotu", "dłonie na siatce", "oparcie łokciami o poręcz", "ręce w górę na płocie"),
  ...Z("plot", "otoczenieMeczu/kibiceNaPlocie.ts", "raca w dłoni na płocie"), ...Z("plot", "otoczenieMeczu/plotnaMlyna.ts", "koszulka przewieszona przez poręcz", "flagi i płótna na płocie"),
  ...Z("mlyn", "zasoby/kibic3d.ts", "skakanie w takt bębna", "klaskanie nad głową", "szalik nad głową", "śpiew z jedną ręką", "klaskanie przed piersią", "dłonie przy ustach"), ...Z("mlyn", "otoczenieNowejSceny/ludzie.ts", "gniazdowy prowadzi doping", "bębniarz"), ...Z("mlyn", "otoczenieMeczu/oprawyKibicow.ts", "sektorówka", "kartoniada"), ...Z("mlyn", "otoczenieMeczu/flagiKibicow.ts", "flagi na kijach"), ...Z("mlyn", "otoczenieMeczu/akcjeKibicow.ts", "transparent", "balony", "dron", "kukła"),
  ...Z("emocje", "zasoby/kibic3d.ts", "zdjęcie koszulki po golu", "kręcenie koszulką", "koszulka za paskiem", "gwizdy i wymachiwanie", "latarki telefonów", "fala całego stadionu", "zrywanie się z miejsc"), ...Z("emocje", "otoczenieMeczu/rezyserTrybun.ts", "wychodzenie przed końcem"),
  ...Z("zwykle", "zasoby/kibic3d.ts", "splecione dłonie", "telefon w dłoniach", "łokcie na kolanach", "rozparty na krzesełku", "rozmowa z sąsiadem", "ręka przy brodzie", "oklaski na siedząco", "ręce założone na piersi", "wskazywanie na boisko", "ręka na oparciu"),
  ...Z("napiecie", "otoczenieNowejSceny/ludzie.ts", "kordon", "stewardzi gonią intruza"), ...Z("napiecie", "otoczenieMeczu/akcjeKibicow.ts", "wtargnięcie na murawę"),
  ...Z("piro", "otoczenieMeczu/pirotechnikaMurawy.ts", "raca na murawie", "świeca dymna na murawie", "stroboskop na murawie", "petarda", "ogień wrocławski", "rakieta", "rzymski ogień", "wulkan", "konfetti z wyrzutni", "serpentyny z wyrzutni", "gaszenie przez porządkowych"), ...Z("piro", "zasoby/race.ts", "race w młynie"), ...Z("piro", "fajerwerki3d.ts", "fajerwerki nad trybuną")];

const hs = (n: number) => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const tekst = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
export const DLUGOSC_PLANU = 8;
const PULA = UKLADY.filter((u) => !u.chwile.some((c) => c === "gol" || c === "stracony" || c === "porazka") || u.id === "podwojny");
/** Plan układów na mecz: `nr` — który to mecz klubu (sezon i kolejka). Permutacja o numerze zależnym od nr, więc przy tym samym klubie plan nie wraca; sąsiednie mecze zaczynają się od innych układów. */
export function planUkladow(klub: string, nr: number): UkladGrupy[] {
  const n = PULA.length, z = tekst(klub); let ile = 1; for (let i = 0; i < 4; i++) ile *= n - i; /* pierwsze cztery pozycje jednoznacznie z numeru */ let k = (((nr * 7919 + (z % ile)) % ile) + ile) % ile; /* 7919 względnie pierwsze z ile: różne nr → różne k */
  const wolne = PULA.map((_, i) => i).sort((a, b) => hs(z + a * 31) - hs(z + b * 31)), out: number[] = []; for (let i = 0; i < 4; i++) { const d = n - i; out.push(wolne.splice(k % d, 1)[0]); k = Math.floor(k / d); }
  wolne.sort((a, b) => hs(z + nr * 977 + a * 131) - hs(z + nr * 977 + b * 131)); return [...out, ...wolne.slice(0, DLUGOSC_PLANU - 4)].map((i) => PULA[i]); }
/** Układ na szczególną chwilę (gol, strata, wysoka porażka) — też z numeru meczu. */
export const ukladNaChwile = (klub: string, nr: number, chwila: ChwilaMeczu, ktory: number): UkladGrupy => { const l = UKLADY.filter((u) => u.chwile.includes(chwila)); return l[Math.floor(hs(tekst(klub + chwila) + nr * 613 + ktory * 7001) * l.length)]; };

export interface RezyserZachowan { krok: (dt: number, o: { /** szaliki w górze u gospodarzy albo gości */ szaliki?: (wl: boolean) => void; /** zapal race sektora (z rozsądkiem: najwyżej raz na mecz na sektor) */ race?: (gosc: boolean) => void; gra: boolean; gd: number; gg: number; min: number; doping: boolean; gosc: boolean; oprawa: boolean }) => void; stan: () => { dom: string | null; gosc: string | null; plan: string[] }; wymus: (id: string, gosc?: boolean) => void; koniec: () => void }
/** Prowadzi oba sektory: przerwy między układami wypełnia zwykły doping. Podczas oprawy (płótno, kartony, szaliki) układy milkną. */
export function rezyserZachowan(o: { dom: string; gosc: string; nr: number; /** środek młyna i sektora gości wzdłuż trybuny [m] */ srodekD: number; srodekG: number }): RezyserZachowan {
  const sekt = ([["dom", o.dom, 0, o.srodekD], ["gosc", o.gosc, 3, o.srodekG]] as const).map(([id, klub, w, sr]) => ({ id, klub, w, sr, plan: planUkladow(klub, o.nr + (w ? 500009 : 0)), i: 0, u: null as UkladGrupy | null, t: -(12 + 25 * hs(tekst(klub) + o.nr)), moc: 0, stale: false, bylyRace: false, wej: 1.5, ost: [0, 0] as [number, number], n: 0 }));
  const ustaw = (q: (typeof sekt)[number]) => { const u = q.u, v = U_UKLAD.value as Vector4[]; if (!u) { v[q.w + 2].w = 0; return; } const d = 0.94 + 0.12 * hs(tekst(u.id) + o.nr * 17 + q.w); v[q.w].set(u.T * d, u.rz ?? 0, u.kol ?? 0, u.str ?? 0); v[q.w + 1].set(u.rece ?? 0, u.skok ?? 0, u.siad ?? 0, u.obrot ?? 0); v[q.w + 2].set(u.kolys ?? 0, u.szer, q.sr, q.moc); };
  return { stan: () => ({ dom: sekt[0].u?.id ?? null, gosc: sekt[1].u?.id ?? null, plan: sekt[0].plan.map((u) => u.id) }), wymus: (id, gosc) => { const q = sekt[gosc ? 1 : 0]; q.u = UKLADY.find((u) => u.id === id) ?? null; q.t = 0; q.moc = 1; q.stale = true; ustaw(q); }, koniec: () => { for (const v of U_UKLAD.value as Vector4[]) v.set(0, 0, 0, 0); },
    krok(dt, m) { for (const q of sekt) { if (q.stale) { if (q.u?.rekwizyt === "race" && !q.bylyRace) { q.bylyRace = true; m.race?.(q.w > 0); } continue; } /* studio */ const swoje = q.w ? m.gg : m.gd, obce = q.w ? m.gd : m.gg; let ch: ChwilaMeczu | null = swoje > q.ost[0] ? "gol" : obce > q.ost[1] ? (obce - swoje >= 3 ? "porazka" : "stracony") : null; q.ost = [swoje, obce];
        q.t += dt; if (ch) { q.u = ukladNaChwile(q.klub, o.nr, ch, q.n++); q.t = ch === "gol" ? -3 : -1; /* najpierw żywioł, potem razem */ q.moc = 0; }
        const wolno = m.doping && !m.oprawa && (q.w === 0 || m.gosc); if (!wolno && q.u) { q.moc = Math.max(0, q.moc - dt); if (q.moc <= 0) { q.u = null; q.t = -20; } ustaw(q); continue; } if (!wolno) { q.t = Math.min(q.t, -4); continue; }
        if (!q.u && q.t >= 0 && wolno) { const kon = m.min >= 80 ? "koncowka" : "spokoj"; for (let k = 0; k < DLUGOSC_PLANU && !q.u; k++) { const u = q.plan[q.i++ % DLUGOSC_PLANU]; if (u.chwile.includes(kon)) q.u = u; } q.t = 0; }
        if (q.u) { q.moc = q.t < 0 ? 0 : Math.min(1, q.t / q.wej, Math.max(0, (q.u.czas - q.t) / 1.5)); if (q.u.rekwizyt === "race" && !q.bylyRace && q.t > 1) { q.bylyRace = true; m.race?.(q.w > 0); } if (q.t > q.u.czas && q.u.potem) { q.u = UKLADY.find((u) => u.id === q.u!.potem) ?? null; q.t = 0; q.wej = 0.7; } else if (q.t > q.u.czas) { q.u = null; q.wej = 1.5; q.t = -(18 + 38 * hs(o.nr * 31 + q.i * 7 + q.w)); } ustaw(q); } } m.szaliki?.(sekt.slice(0, 1).some((q) => !!q.u && q.u.rekwizyt === "szaliki" && (q.stale || q.t > 0.5))); } };
}
