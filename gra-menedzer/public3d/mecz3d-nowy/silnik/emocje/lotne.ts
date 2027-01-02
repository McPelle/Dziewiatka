// ZMIANY W LOCIE w hali i na plaży: bez przerwy w grze i bez zgody sędziego, tylko przez strefę zmian. Zmiennik wstaje z ławki, staje przy linii i zdejmuje znacznik; schodzący zbiega, bierze go z jego ręki
// i dopiero gdy jest za linią, tamten wbiega (Przepisy Gry w Futsal 2025/26, art. 3 i 4; Przepisy Gry w Piłkę Plażową, art. 3 i 4). Schodzący siada na zwolnionym miejscu i może wrócić na boisko.
// Ile stoi na boisku: futsal 7,2 min w pierwszej i 9,5 min w drugiej połowie (pomiar jednego meczu ligi stanowej São Paulo, repozytorium UNESP); plaża: MODEL (4 min — krótsze okresy, ciężki piasek).
// Kto z zapisu ligi zaraz strzeli gola albo dostanie kartkę, jest wtedy na boisku: wchodzi wcześniej i nie schodzi.
import { zaWczesnie } from "../gra/przepisyGry";
import type { SkladOdgrywacza } from "../../../../src/ui/mecz3d/rdzen/odgrywacz";
import { H, HX, HZ, type P2, type Strona } from "../gra/model";
import { Los } from "../ruch/skladacz";
import type { Zaw } from "../gra/gra";
import type { Czlowiek } from "../ludzie";
import type { OdgrywaczGra } from "../odgrywaczGra";

interface Lotna { sd: Strona; /** kogo zmienia: zawodnik z boiska */ z: Zaw; kto: SkladOdgrywacza; c: Czlowiek; i: number; etap: "podchodzi" | "czeka" | "schodzi"; od: number; pilna: boolean; /** zmiennik wbiegnie, zanim kolega zejdzie (Przepis 3.7: kartka i wolny) */ zaWczesnie?: boolean; /** schodzący ma uraz: idzie wolno, a gra na niego czeka */ uraz?: boolean }
/** co ile sekund obrazu najwyżej zmienia jedna drużyna i jak długo zmiennik czeka przy linii na dobrą chwilę */ const ODSTEP = [15, 26] as const, CZEKA = 16; /** najpierw czeka, aż schodzący sam znajdzie się blisko strefy [m]: wtedy drużyna krócej gra w czterech (9 s, potem schodzi skądkolwiek) */ const BLISKO = 13; /** jak często zmiennik nie poczeka, aż kolega zejdzie: raz na kilkanaście meczów (MODEL) */ const ZA_WCZESNIE = 0.004;

export class Lotne {
  private L: Lotna[] = []; private los: Los | null = null; private nast: [number, number] = [14, 20]; private krokT = 0; private okres = -1; /** od kiedy gra i ile wytrzyma [minuty meczu]; od kiedy siedzi */ private gra = new Map<string, { od: number; ile: number }>(); private siedzi = new Map<string, number>();
  /** kto teraz gra w miejscu zawodnika z protokołu (klucz — miejsce w składzie z ligi) */ readonly zamiast = new Map<string, string>(); /** kogo nie zmieniać (kamera jednego zawodnika) */ zostaje: string | null = null; /** ile zmian od początku meczu */ ile: [number, number] = [0, 0];
  constructor(private readonly od: OdgrywaczGra) {}

  /** Miejsce z protokołu → ten, kto na nim teraz gra. */ teraz(id: string): string { return this.zamiast.get(id) ?? id; }
  /** Skład z ligi przepisany na tych, którzy po zmianach naprawdę są na boisku. */ naBoisku(na: ReadonlySet<string>): Set<string> { return new Set([...na].map((id) => this.teraz(id))); }
  private miejsceKogo(id: string): string { for (const [m, k] of this.zamiast) if (k === id) return m; return id; }
  /** zmiennik w drodze albo przy linii: jego ruchem rządzi zmiana, nie ławka */ zajety(id: string): boolean { return this.L.some((q) => q.c.id === id); }

  krok(): void {
    const od = this.od, M = od.o.mala, g = od.g; if (!M?.zmiennicy || od.o.trening || !od.nagrywaj) return; const los = (this.los ??= new Los(`${od.o.ziarno}|lotne`)), t = od.t, min = g.zegar / 60;
    if (M.okres() !== this.okres) { const byl = this.okres >= 0; this.okres = M.okres(); this.odwolaj(); if (byl) this.wPrzerwie(los, min); this.nast = [t + los.od(10, 24), t + los.od(12, 28)]; }
    if (g.seria || od.o.m.koniec) { this.odwolaj(); return; } if (this.L.length) for (const q of [...this.L]) this.prowadz(q, los, min); this.doLawki(); if (t - this.krokT < 0.4) return; this.krokT = t;
    for (const sd of [0, 1] as const) { if (this.L.some((q) => q.sd === sd) || od.przerwy.mowia || od.przerwy.wScence) continue; const pilni = this.pilni(), brak = [...pilni].find((id) => this.naLawce(id, sd)); if (!brak && t < this.nast[sd]) continue; this.zacznij(sd, los, min, pilni, brak); }
  }
  /** Kto musi być na boisku: strzelcy i ukarani z najbliższych minut zapisu ligi, także gol, który ma paść teraz. */
  private pilni(): ReadonlySet<string> { const M = this.od.o.mala!, S = M.potrzebni?.() ?? PUSTY, T = this.od.g.scen?.kto; return T && (T[0].length || T[1].length) ? new Set([...S, ...[...T[0], ...T[1]].filter((x): x is string => !!x)]) : S; }
  /** Siedzi (albo grzeje się) na ławce tej drużyny i ma już swoją postać. */
  private naLawce(id: string, sd: Strona): Czlowiek | null { const q = this.od.ludzie.osoby.get(id); return q && q.sd === sd && q.rola === "rezerwowy" && !q.sztab && !this.zajety(id) && (q.stan === "siedzi" || q.stan === "grzeje") ? q : null; }

  private zacznij(sd: Strona, los: Los, min: number, pilni: ReadonlySet<string>, brak?: string): void {
    const od = this.od, g = od.g, ost = this.doKonca(min), K = this.kandydaci(sd); if (!K.length || (!brak && ost < 1.2)) return;
    const pole = g.dr[sd].z.filter((z) => !z.poza && !z.br && z !== g.ster && z.id !== this.zostaje && !pilni.has(z.id) && !od.przerwy.krew.ma(z.id)); if (pole.length < 2) return; const liga = od.o.mala!.wedlugLigi?.() ?? PUSTY;
    const zuzyty = (z: Zaw): number => { const q = this.gra.get(z.id) ?? this.nowyCzas(z.id, 0, los); return (min - q.od) / q.ile + z.c.zmecz * 0.5 + (liga.size && !liga.has(z.id) ? 0.25 : 0); }, z = [...pole].sort((a, b) => zuzyty(b) - zuzyty(a))[0]; if (!brak && zuzyty(z) < 1) { this.nast[sd] = od.t + 3; return; }
    const kto = brak ? K.find((q) => q.id === brak) : K.map((q) => [q, min - (this.siedzi.get(q.id) ?? -los.od(3, 9)) + (liga.has(q.id) ? 6 : 0)] as const).sort((a, b) => b[1] - a[1])[los.n() < 0.72 ? 0 : Math.min(1, K.length - 1)][0]; if (!kto) return; this.wstaje(sd, z, kto, !!brak); this.nast[sd] = od.t + los.od(ODSTEP[0], ODSTEP[1]);
  }
  /** zmiennik wstaje z ławki i idzie do linii */
  private wstaje(sd: Strona, z: Zaw, kto: SkladOdgrywacza, pilna: boolean, uraz = false): void { const od = this.od, c = this.naLawce(kto.id, sd)!, x = od.strefaZmian(sd, 0); if (c.stan === "siedzi") od.ludzie.wstan(c); c.stan = "scenka"; c.wraca = false; c.po = undefined; c.v = uraz ? 3.2 : 2; c.cele = [[x, HZ + 1.05]]; c.patrz = [x * 0.6, 0]; c.gest = null; this.L.push({ sd, z, kto, c, i: 0, etap: "podchodzi", od: od.t, pilna, uraz }); }
  /** Kto zaraz będzie potrzebny na boisku (gol albo kartka z zapisu ligi): temu nic się nie stanie. */ potrzebny(id: string): boolean { return this.pilni().has(id); }
  /** Uraz (Przepis 5.3): zmiennik staje przy linii już w czasie opatrywania, poszkodowany schodzi wolno przez strefę zmian i dopiero gdy jest za linią, tamten wchodzi. Zwraca false, gdy nie ma kogo wpuścić. */
  zaUraz(z: Zaw): boolean { const od = this.od; if (!od.o.mala?.zmiennicy || !od.nagrywaj || this.L.some((q) => q.sd === z.sd && q.etap === "schodzi")) return false; for (const q of this.L.filter((q) => q.sd === z.sd)) this.usun(q); const kto = this.kandydaci(z.sd)[0]; if (!kto) return false; this.wstaje(z.sd, z, kto, true, true); this.nast[z.sd] = od.t + ODSTEP[1]; return true; }
  /** Kto z ławki może wejść: rezerwowi z protokołu i ci, którzy zaczęli mecz, a teraz odpoczywają. Bramkarze się nie zmieniają. */
  private kandydaci(sd: Strona): SkladOdgrywacza[] { const byli = new Set<string>(); return [...this.od.o.mala!.zmiennicy!(sd), ...this.od.o.sloty().filter((q) => q.sd === sd)].filter((q) => { if (q.bramkarz || byli.has(q.id) || !this.naLawce(q.id, sd)) return false; byli.add(q.id); return true; }); }
  private nowyCzas(id: string, od: number, los: Los): { od: number; ile: number } { const f = this.od.o.mala!.dysc === "futsal", q = { od, ile: (f ? (this.okres > 1 ? 9.5 : 7.2) : 4) * los.od(0.72, 1.28) }; this.gra.set(id, q); return q; }
  /** ile minut meczu zostało w tym okresie */
  private doKonca(min: number): number { const k = this.od.minutaOkresu; return Math.max(0, k - min); }

  private prowadz(q: Lotna, los: Los, min: number): void {
    const od = this.od, g = od.g, P = od.przerwy, t = od.t, f = od.f, x = od.strefaZmian(q.sd, q.i), c = q.c, z = q.z; if (!od.ludzie.osoby.has(c.id) || (q.etap !== "schodzi" && (z.poza || !g.po.has(z.id)))) { this.usun(q); return; }
    const d = H(c.c.p[0] - x, c.c.p[1] - (HZ + 1.05)); if (q.etap !== "schodzi" && !c.cele.length && d > 0.6 && !P.emo.zlecenie(c.id)) { c.stan = "scenka"; c.poza = null; c.cele = [[x, HZ + 1.05]]; } /* radość po golu go odciągnęła: wraca do linii */
    if (q.etap === "podchodzi") { if (d < 0.5) { q.etap = "czeka"; q.od = t; P.narzutki.set(c.id, P.kolorNarzutki(q.sd)); } else if (t - q.od > 14) this.usun(q); return; }
    if (q.etap === "czeka") { c.patrz = [g.b.p[0] * f, g.b.p[2] * f]; if (q.uraz ? P.leczy(z.id) || !!z.a || z.stun > 0 || g.faza === "gol" : P.mowia || P.wScence || g.faza === "gol" || !this.dobraChwila(q, t)) { if (t - q.od > CZEKA * (q.pilna ? 3 : 1)) this.usun(q); return; }
      q.etap = "schodzi"; q.od = t; q.zaWczesnie = !q.uraz && los.n() < ZA_WCZESNIE && g.faza === "gra" && (!g.scen || (g.zolteLigi[q.sd] > 0 && !g.po.get(c.id)?.zolte)) /* kartki w hali i na plaży są tylko te z zapisu ligi */; if (!q.uraz) od.ustawGest(z.id, "rekaWGorze", t, t + 0.8); c.gest = "machaReka"; c.gestDo = t + 1.1; c.patrz = [z.c.p[0] * f, z.c.p[1] * f]; const dom: P2 = c.dom ? [c.dom[0], c.dom[1]] : [x, HZ + 2.4]; P.zbiega(z, [[x * f, f * (HZ - 0.15)], [(x + Math.sign(x) * 0.75) * f, f * (HZ + 1.25)], [dom[0] * f, f * (dom[1] - 0.95)]], q.uraz ? 2.3 : 5.4); return; }
    /* schodzi: podaje rękę po znacznik, a gdy jest cały za linią, zmiennik wbiega */ const yz = z.c.p[1] * f, blisko = H(z.c.p[0] * f - c.c.p[0], yz - c.c.p[1]); c.patrz = [z.c.p[0] * f, z.c.p[1] * f];
    if (q.uraz && g.faza === "stop" && g.nast && t - q.od < 12 && yz < HZ - 2.2) g.nast.czas = Math.max(g.nast.czas, g.tFazy + 0.6); /* sędzia wznawia, gdy poszkodowany jest za linią */
    if (blisko < 1.6 && P.narzutki.has(c.id)) { const k = P.narzutki.get(c.id)!; P.podajeDalej(c, z, 0.42); P.narzutki.delete(c.id); P.narzutki.set(z.id, k); }
    if (q.zaWczesnie && g.faza === "gra" && yz > HZ - 3.2 && yz < HZ - 0.5) { const w = this.wchodzi(q, los, min); zaWczesnie(g, w); P.narzutki.delete(c.id); } else if (yz > HZ + 0.12 && !P.narzutki.has(c.id)) { this.wchodzi(q, los, min); } else if (t - q.od > (q.uraz ? 24 : 9)) { /* nie zdążył zejść (faul, kartka) — wszystko wraca */ P.zawroc(z.id); z.poza = false; od.ciala.set(z.id, z.c); this.usun(q); }
  }
  /** Chwila, w której drużyna może na moment zostać bez jednego zawodnika: ma piłkę i nie przy własnym polu albo gra stoi, a schodzący nie jest przy piłce. */
  private dobraChwila(q: Lotna, t: number): boolean {
    const g = this.od.g, z = q.z, kier = g.dr[q.sd].kier, b = g.b.p, dl = H(z.c.p[0] - b[0], z.c.p[1] - b[2]); if (z === g.wl || z === g.ster || z.a || z.stun > 0 || z === g.adresat || dl < 4.5) return false; if (!q.pilna && t - q.od < 9 && H(z.c.p[0] * this.od.f - this.od.strefaZmian(q.sd, q.i), z.c.p[1] * this.od.f - HZ) > BLISKO) return false; if (g.faza === "stop") return g.nast?.typ !== "karny" && g.nast?.kto !== z; if (g.faza === "wznowienie") return !!g.wzn && g.wzn.typ !== "karny" && g.wzn.kto !== z && (g.wzn.sd === q.sd || b[0] * kier > -HX * 0.35);
    return g.faza === "gra" && !g.strzal && (g.posiada === q.sd ? b[0] * kier > -HX * 0.55 : t - q.od > CZEKA * 0.6 && b[0] * kier > HX * 0.25);
  }
  /** Zmiennik staje się zawodnikiem na boisku, a schodzący — kimś z ławki. Nikt nie powstaje od nowa: to te same dwie postacie. */
  private wchodzi(q: Lotna, los: Los, min: number): Zaw {
    const od = this.od, f = od.f, z = q.z, c = q.c, L = od.ludzie, m = this.miejsceKogo(z.id), dom: P2 = c.dom ? [c.dom[0], c.dom[1]] : [c.c.p[0], HZ + 2.4]; L.osoby.delete(c.id); const w = od.zLawki(q.kto, [c.c.p[0] * f, c.c.p[1] * f], [c.c.h[0] * f, c.c.h[1] * f]); this.przejmij(z, w); if (m === w.id) this.zamiast.delete(m); else this.zamiast.set(m, w.id);
    w.c.v = [0, -f * 1.8]; this.nowyCzas(w.id, min, los); this.siedzi.set(z.id, min); L.zamienMiejsce(c.id, z.id); this.L.splice(this.L.indexOf(q), 1); this.ile[q.sd]++; this.pozegnaj.push({ z, dom, od: od.t }); return w;
  }
  /** schodzący, którzy jeszcze idą do ławki: gdy są za linią, siadają jak wszyscy na ławce */ private pozegnaj: { z: Zaw; dom: P2; od: number }[] = [];
  private doLawki(): void { const od = this.od, f = od.f; for (const id of od.przerwy.narzutki.keys()) if (od.ludzie.osoby.get(id)?.stan === "siedzi" && !this.zajety(id)) od.przerwy.narzutki.delete(id); /* usiadł i założył znacznik */ for (const q of [...this.pozegnaj]) { const c = q.z.c; if (q.z.poza && c.p[1] * f < HZ + 0.9 && od.t - q.od < 4) continue; this.pozegnaj.splice(this.pozegnaj.indexOf(q), 1); if (!q.z.poza) continue; od.przerwy.zawroc(q.z.id); od.ciala.delete(q.z.id); od.ludzie.dosiada(q.z.id, q.z.sd, q.dom, [c.p[0] * f, c.p[1] * f], [c.h[0] * f, c.h[1] * f], [c.v[0] * f, c.v[1] * f]); } }
  /** Nowy gra tam, gdzie grał poprzednik: to samo miejsce w ustawieniu. */
  private przejmij(z: Zaw, w: Zaw): void { w.slot = z.slot; w.linia = z.linia; w.gl = z.gl; w.bok = z.bok; w.miejsceM = z.miejsceM; w.poza = false; w.a = null; w.stun = 0; w.bieg = null; w.pogw = undefined; w.gl2 = undefined; }

  private usun(q: Lotna): void { this.L.splice(this.L.indexOf(q), 1); this.od.przerwy.narzutki.delete(q.c.id); const c = this.od.ludzie.osoby.get(q.c.id); if (c && c.stan !== "siedzi") this.od.ludzie.naMiejsce(c); }
  /** Koniec okresu, karne, koniec meczu: kto stał przy linii, wraca na ławkę. */
  private odwolaj(): void { for (const q of [...this.L]) { if (q.etap === "schodzi" && q.z.poza) { this.od.przerwy.zawroc(q.z.id); q.z.poza = false; this.od.ciala.set(q.z.id, q.z.c); } this.usun(q); } }
  /** Po przerwie drużyna często wychodzi w innym składzie: jedna–dwie zmiany, których nikt nie widzi, bo kamera ma cięcie. */
  private wPrzerwie(los: Los, min: number): void { for (const sd of [0, 1] as const) { const pilni = this.pilni(); for (let n = Math.floor(los.n() * 2.6); n > 0; n--) { const K = this.kandydaci(sd), pole = this.od.g.dr[sd].z.filter((z) => !z.poza && !z.br && z.id !== this.zostaje && !pilni.has(z.id)); if (!K.length || pole.length < 2) break; this.odRazu(los.z(pole, () => 1)!, los.z(K, () => 1)!, los, min); } } }
  /** Zamiana bez schodzenia (cięcie kamery). */
  private odRazu(z: Zaw, kto: SkladOdgrywacza, los: Los, min: number): void { const od = this.od, c = this.naLawce(kto.id, z.sd); if (!c) return; const m = this.miejsceKogo(z.id), dom: P2 = c.dom ? [c.dom[0], c.dom[1]] : [c.c.p[0], c.c.p[1]]; od.ludzie.osoby.delete(c.id); const w = od.zLawki(kto, [z.c.p[0], z.c.p[1]], [z.c.h[0], z.c.h[1]]); this.przejmij(z, w); w.nrC = (w.nrC ?? 0) + 1; z.poza = true; od.ciala.delete(z.id); if (m === w.id) this.zamiast.delete(m); else this.zamiast.set(m, w.id); this.nowyCzas(w.id, min, los); this.siedzi.set(z.id, min); od.ludzie.zamienMiejsce(kto.id, z.id); od.ludzie.dosiada(z.id, z.sd, dom, dom, [0, -1], [0, 0], true); this.ile[z.sd]++; }
  /** Liga wpuszcza kogoś po osłabieniu albo do karnych: gdy siedzi, wchodzi on; gdy już gra po zmianie, wchodzi inny z ławki. */
  dochodzi(n: SkladOdgrywacza): SkladOdgrywacza | null { const g = this.od.g, q = g.po.get(n.id); if (!q || q.poza) return n; const K = this.od.o.mala?.zmiennicy ? this.kandydaci(n.sd) : []; if (!K.length) return null; this.zamiast.set(n.id, K[0].id); return { ...K[0], slot: n.slot }; }
}
const PUSTY: ReadonlySet<string> = new Set();
