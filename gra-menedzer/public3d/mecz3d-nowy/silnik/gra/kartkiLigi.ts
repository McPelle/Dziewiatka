// Czerwona kartka z zapisu ligi w hali i na plaży: nie pojawia się znikąd. Kto ma ją dostać, rusza do rywala z piłką i fauluje; kto ma już żółtą, dostaje drugą (Przepis 12: druga żółta w meczu to czerwona).
// Liczby tylko do wyglądu (kiedy i przy kim), wynik meczu i osłabienie są z ligi. Źródła: Futsal Laws of the Game 2025/26, art. 12.3–12.4; Beach Soccer Laws of the Game 2024/25, art. 12.3–12.4.
import { POWOD } from "./przepisyGry";
import type { StanMeczu, Zaw } from "./stan";

export interface CzerwonaLigi { z: Zaw; /** od kiedy czeka [s] */ od: number; /** przy najbliższej przerwie, bez dalszego czekania na faul */ zaraz?: boolean }
/** MODEL: po tylu sekundach bez okazji do faulu czerwona idzie przy najbliższej przerwie w grze (druga żółta za protesty albo obraźliwe słowa) */
export const CZEKA_NA_FAUL = 7;
/** MODEL: na ile minut przed czerwoną jej zawodnik może dostać pierwszą z dwóch żółtych */ export const PIERWSZA_ZOLTA_OD = 11;
/** MODEL: ile czerwonych kartek jest z dwóch żółtych, gdy drużyna ma w zapisie choć jedną żółtą (mistrzostwa świata w piłce plażowej 2011: dwie z trzech czerwonych) */ export const Z_DWOCH_ZOLTYCH = 0.6;

/** MODEL: tyle najdłużej ostatnia minuta okresu czeka na zapisaną w niej czerwoną [s] */ const KONIEC_CZEKA = 32;
/** Czerwona z ostatniej minuty okresu albo meczu: gra trwa, aż zawodnik ją dostanie. */
export function czekaNaCzerwona(g: StanMeczu): boolean { const q = g.czerwLigi[0]; return g.protest?.liga !== undefined || (!!q && g.t - q.od < KONIEC_CZEKA); }

/** Kto teraz szuka faulu: czekający na czerwoną albo ten, kto ma dostać pierwszą żółtą. */
const szuka = (g: StanMeczu): Zaw | null => g.czerwLigi[0]?.z ?? g.pierwszaZolta;
/** Ten zawodnik szuka faulu: w `naciska` od razu idzie w piłkę, zamiast czekać na błąd. */ export const szukaFaulu = (g: StanMeczu, z: Zaw): boolean => !!g.scen && szuka(g) === z;
/** Ten zawodnik fauluje przy najbliższym odbiorze (woła `odbior` hali i plaży). W swoim polu karnym nie: wynik meczu jest znany, karny by go zmienił. */
export function musiFaulowac(g: StanMeczu, z: Zaw, o: Zaw): boolean { return szukaFaulu(g, z) && !g.wPolu(o.c.p[0], o.c.p[1], z.sd) && (!!g.czerwLigi.length || g.los.szansa(0.6)); }
/** MODEL: po tylu sekundach bez rywala z piłką fauluje najbliższego bez piłki (przytrzymanie, odepchnięcie w kryciu) */ const BEZ_PILKI = 1.5;
interface Ruchy { idz(z: Zaw, x: number, y: number, v?: number, pilne?: number): void; faul(z: Zaw, o: Zaw, zTylu?: boolean): void }
/** Co kilka kroków gry: szukający faulu idzie do rywala. Przy rywalu z piłką próbuje odbioru (faul jest w `odbior`), a gdy długo takiego nie ma — łapie najbliższego. */
export function szukajFaulu(g: StanMeczu & Ruchy, naciska: (z: Zaw, o: Zaw) => void): void {
  const q = celFaulu(g); if (q) { naciska(q.z, q.o); return; } const w = g.czerwLigi[0]; if (!w || g.t - w.od < BEZ_PILKI || g.faza !== "gra") return; const z = w.z; if (z.poza || z.br || z.stun > 0 || z.a || g.palec(z) || g.wl === z || g.trzyma === z) return;
  const o = g.na((1 - z.sd) as 0 | 1).filter((p) => !p.br && p.stun <= 0 && !p.a && !g.wPolu(p.c.p[0], p.c.p[1], z.sd)).sort((a, b) => g.odl(z, a.c.p[0], a.c.p[1]) - g.odl(z, b.c.p[0], b.c.p[1]))[0]; if (!o) return;
  const dx = o.c.p[0] + o.c.v[0] * 0.2 - z.c.p[0], dy = o.c.p[1] + o.c.v[1] * 0.2 - z.c.p[1]; if (Math.hypot(dx, dy) < 0.85) { g.licz("~faul bez piłki"); g.faul(z, o, z.c.h[0] * o.c.h[0] + z.c.h[1] * o.c.h[1] > 0.5); } else g.idz(z, o.c.p[0] + o.c.v[0] * 0.3, o.c.p[1] + o.c.v[1] * 0.3, 7, 1);
}
/** Kogo ma teraz nacisnąć szukający faulu; null — nie ma okazji (piłka u kolegów, leży, prowadzi go gracz). */
function celFaulu(g: StanMeczu): { z: Zaw; o: Zaw } | null {
  const z = szuka(g), o = g.wl; if (!z || !o || o.sd === z.sd || o.br || z.br || z.poza || z.stun > 0 || g.palec(z) || g.wPolu(o.c.p[0], o.c.p[1], z.sd)) return null; return { z, o };
}
/** Faul: czy to ten na czerwoną z ligi. Zdejmuje go z kolejki i mówi, za co kartka. */
export function czerwonaZaFaul(g: StanMeczu, z: Zaw, o: Zaw, zTylu: boolean): string | null {
  const i = g.czerwLigi.findIndex((q) => q.z === z); if (i < 0) return null; g.czerwLigi.splice(i, 1); if (z.zolte > 0) { z.zolte = 2; return zTylu ? POWOD.zTylu : POWOD.nierozwazny; }
  const k = -g.dr[z.sd].kier, dg = Math.hypot((g.mala === "plaza" ? 18 : 20) * k - o.c.p[0], o.c.p[1]), wolna = !g.na(z.sd).some((p) => p !== z && !p.br && p.c.p[0] * k > o.c.p[0] * k); return dg < 13 && wolna ? POWOD.dogso : zTylu ? POWOD.brutalny : POWOD.ostre;
}
/** Przerwa w grze: kto czeka za długo, dostaje kartkę teraz. `zaraz` — próbowano już w poprzedniej. */
export function czerwonaWPrzerwie(g: StanMeczu): { z: Zaw; druga: boolean; od: number } | null {
  const q = g.czerwLigi[0]; if (!q || (!q.zaraz && g.t - q.od < CZEKA_NA_FAUL)) return null; g.czerwLigi.shift(); const druga = q.z.zolte > 0; if (druga) q.z.zolte = 2; return { z: q.z, druga, od: q.od };
}
/** Czy z tej czerwonej będą dwie żółte; rozstrzyga ziarno meczu, więc przy powtórzeniu meczu jest tak samo. */
export function zDwochZoltych(los01: number, zolteDruzyny: number): boolean { return zolteDruzyny > 0 && los01 < Z_DWOCH_ZOLTYCH; }
