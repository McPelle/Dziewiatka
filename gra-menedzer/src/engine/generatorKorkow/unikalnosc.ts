// Niepowtarzalne pary butów: żaden zawodnik w świecie gry nie ma takich samych butów jak inny (marka może się powtarzać).
//  • „wygląd” (znak, kolor cholewki, akcent, wzór) — jeden w całym świecie, osobno korki i halówki;
//  • dwie pary tej samej marki różnią się co najmniej 3 z 10 cech widocznych gołym okiem (cechyPary).
// Pierwszeństwo ma para noszona dłużej, potem niższy numer osoby: zawodnik zostaje przy swoich butach, zmienia je tylko ten, kto powtarza.
import { h32, komorkaKoloru } from "./kolory";
import { koloryPodeszwy, type KoloryPodeszwy } from "./podeszwaModelu";
import { wolnaSygnatura, zajmijSygnature, type RodzajSprzetu } from "./rejestrGlobalny";
import type { Podeszwa, SprzetButow } from "./typy";

/** Wariant buta: skarpeta (dzianina nad kostkę) i sznurówki — cztery połączenia, zależne od modelu. But bez sznurówek bywa niski albo ze skarpetą. */
export function wariantButa(b: Pick<SprzetButow, "kroj" | "model">): { skarpeta: boolean; sznurowki: boolean; opis: string } {
  const szn = b.kroj !== "bezSznurowek", sk = b.kroj === "skarpeta" || (!szn && h32(`${b.model}|skarpeta`) % 2 === 0);
  return { skarpeta: sk, sznurowki: szn, opis: `${sk ? "ze skarpetą" : "niskie"}, ${szn ? (b.kroj === "boczneSznurowanie" ? "sznurowane z boku" : "sznurowane") : "bez sznurówek"}` };
}
/** Dane spodu pary dla modelu 3D i karty: ziarno modelu (układ kołków) i ziarno pary (kolory). */
export function spodPary(b: SprzetButow): { model: string; para: string; podeszwa: string; stonowana: boolean } {
  const k = b.kolorystyka; return { model: b.model, para: `${b.id}|${b.od.sezon}|${b.od.pakiet}|${b.wariant}`, podeszwa: k.podeszwa, stonowana: k.styl === "klasyczny" || k.styl === "budzetowy" };
}
export function koloryPary(b: SprzetButow, rodzaj: Podeszwa): KoloryPodeszwy { const s = spodPary(b); return koloryPodeszwy({ ziarno: s.para, baza: b.kolorystyka.baza, akcent: b.kolorystyka.akcent, podeszwa: s.podeszwa, rodzaj, stonowana: s.stonowana }); }

/** 10 cech pary widocznych gołym okiem: kolor cholewki, akcent, wzór, wariant, sznurówki, kołnierz, płyta, kołki, wykończenie, bryła (linia). */
export function cechyPary(b: SprzetButow, hala = false): string[] {
  const k = b.kolorystyka, w = wariantButa(b), s = koloryPary(b, hala ? "IC" : b.szafka[0] ?? "FG");
  return [komorkaKoloru(k.baza), komorkaKoloru(k.akcent), k.wzor, `${w.skarpeta ? "s" : "n"}${w.sznurowki ? "z" : "b"}`, w.sznurowki ? komorkaKoloru(b.detal.sznurowki) : "-", komorkaKoloru(k.kolnierz), `${s.tryb}${komorkaKoloru(s.plyta)}`, komorkaKoloru(s.kolki), b.detal.wykonczenie, b.kategoria];
}
/** Najmniejsza liczba cech, którymi muszą się różnić dwie pary tej samej marki. */
export const MIN_ROZNIC = 3;

export type RodzajPary = "buty" | "hala";
/** Osoba → marka i cechy pary; indeks: trzy bloki cech. Pary różniące się najwyżej dwiema cechami mają co najmniej jeden blok identyczny — porównuje się tylko takie. */
const CECHY: Record<RodzajPary, Map<string, { marka: string; c: string[] }>> = { buty: new Map(), hala: new Map() }, BLOKI = [[0, 3, 6], [1, 4, 7], [2, 5, 8, 9]], INDEKS: Record<RodzajPary, Map<string, Set<string>>> = { buty: new Map(), hala: new Map() };
const klucze = (marka: string, c: string[]) => BLOKI.map((b, i) => `${marka}|${i}|${b.map((j) => c[j]).join(",")}`);
const WYGLAD: Record<RodzajPary, RodzajSprzetu> = { buty: "wyglad", hala: "wygladHala" };
export function wyczyscCechy(): void { for (const r of ["buty", "hala"] as const) { CECHY[r].clear(); INDEKS[r].clear(); } }
/** Najmniejsza liczba różnic do innej pary tej marki, najwyżej MIN_ROZNIC. */
function najblizsza(r: RodzajPary, id: string, marka: string, c: string[]): number {
  let min = MIN_ROZNIC; for (const kl of klucze(marka, c)) for (const kto of INDEKS[r].get(kl) ?? []) { if (kto === id) continue; const d = CECHY[r].get(kto)!.c; let n = 0; for (let i = 0; i < c.length && n < min; i++) if (c[i] !== d[i]) n++; if (n < min) min = n; } return min;
}
function zapiszCechy(r: RodzajPary, id: string, marka: string, c: string[]): void {
  const st = CECHY[r].get(id); if (st) for (const kl of klucze(st.marka, st.c)) { const z = INDEKS[r].get(kl); if (z && z.delete(id) && !z.size) INDEKS[r].delete(kl); }
  CECHY[r].set(id, { marka, c }); for (const kl of klucze(marka, c)) { let z = INDEKS[r].get(kl); if (!z) INDEKS[r].set(kl, (z = new Set())); z.add(id); }
}

/** Pierwszy wariant kolorystyki (od `start`), którego wygląd jest wolny w całej grze; zajmuje go dla osoby. Gdy w PROBY próbach nie ma idealnego — najlepszy z nich
 *  (pierwszeństwo: inny niż koledzy z drużyny, potem inny niż ktokolwiek w grze, potem różnice w marce). `druzyna` — wyglądy zajęte w zespole; dopisuje do niej wybrany. */
const PROBY = 18;
export function przydzielPare(r: RodzajPary, id: string, sezon: number, gen: (w: number) => SprzetButow, start = 0, gotowa?: SprzetButow, druzyna?: Set<string>): { w: number; b: SprzetButow } {
  let naj: { w: number; b: SprzetButow; c: string[]; ocena: number } | null = null;
  for (let w = start; w < start + PROBY; w++) {
    const b = gotowa && gotowa.wariant === w ? gotowa : gen(w); if (!wolnaSygnatura(r, id, `${sezon}|${b.sygnatura}`)) continue;
    const c = cechyPary(b, r === "hala"), wolny = wolnaSygnatura(WYGLAD[r], id, `${sezon}|${b.odciskWizualny}`), d = najblizsza(r, id, b.marka.id, c), swoj = !druzyna?.has(b.odciskWizualny), ocena = (swoj ? 100 : 0) + (wolny ? 20 : 0) + d;
    if (!naj || ocena > naj.ocena) naj = { w, b, c, ocena };
    if (swoj && wolny && d >= MIN_ROZNIC) break;
  }
  if (!naj) { const b = gen(start); naj = { w: start, b, c: cechyPary(b, r === "hala"), ocena: 0 }; }
  zajmijSygnature(r, id, `${sezon}|${naj.b.sygnatura}`); zajmijSygnature(WYGLAD[r], id, `${sezon}|${naj.b.odciskWizualny}`);
  zapiszCechy(r, id, naj.b.marka.id, naj.c); druzyna?.add(naj.b.odciskWizualny);
  return { w: naj.w, b: naj.b };
}
/** Wpisuje znaną parę (z zapisu gry) do rejestru bez wybierania. */
export function wpiszPare(r: RodzajPary, id: string, sezon: number, b: SprzetButow): void { zajmijSygnature(r, id, `${sezon}|${b.sygnatura}`); zajmijSygnature(WYGLAD[r], id, `${sezon}|${b.odciskWizualny}`); zapiszCechy(r, id, b.marka.id, cechyPary(b, r === "hala")); }
/** Czy para osoby jest dalej tylko jej (wygląd wolny albo własny). */
export const paraWolna = (r: RodzajPary, id: string, sezon: number, b: SprzetButow): boolean => wolnaSygnatura(r, id, `${sezon}|${b.sygnatura}`) && wolnaSygnatura(WYGLAD[r], id, `${sezon}|${b.odciskWizualny}`);
