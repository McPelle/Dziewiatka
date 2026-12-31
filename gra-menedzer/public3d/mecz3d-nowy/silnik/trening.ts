// TRENING STAŁYCH FRAGMENTÓW: rzuty wolne, rożne i karne na tym samym boisku, z tym samym sterowaniem i bramkarzem co w meczu. Zegar stoi, a po każdej próbie piłka wraca na nowe miejsce.
// Hala: karny z 6 m i rzut z 10 m (Futsal Laws of the Game, przepisy 13 i 14). Plaża: karny z 9 m i rzut wolny bez muru (Beach Soccer Laws of the Game, przepisy 13 i 14).
// Wolne zaczynają się 18 m na wprost bramki i z każdą próbą są dalej i bardziej z boku; rożne na zmianę z obu stron; karne z punktu. Nic nie trafia do wyniku, statystyk ani formy.
import { BY, BZ, H, HX, HZ, KARNY, kl, znak, type Strona } from "./gra/model";
import type { Zdarzenie } from "./gra/stan";
import type { OdgrywaczGra } from "./odgrywaczGra";

export type RodzajTreningu = "wolny" | "rozny" | "karny" | /** hala: drugi punkt karny, 10 m */ "przedluzony";
export interface StanTreningu { co: RodzajTreningu; proby: number; gole: number; celne: number; /** gole z rzędu */ seria: number; najSeria: number; /** co się stało w ostatniej próbie i ocena uderzenia */ ostatni: string; ocena: string; /** odległość od bramki [m] */ dg: number; nr: number }
const PUSTY = (co: RodzajTreningu): StanTreningu => ({ co, proby: 0, gole: 0, celne: 0, seria: 0, najSeria: 0, ostatni: "", ocena: "", dg: 0, nr: 0 });

export class Trening {
  stan: StanTreningu; private faza: "czeka" | "leci" | "wynik" = "czeka"; private tK = 0; private nast = -1; private celny = false; private slupek = false; private strzal = false; private sd: Strona = 0;
  constructor(private od: OdgrywaczGra, co: RodzajTreningu) { this.stan = PUSTY(co); this.sd = od.o.m.moja === "gosc" ? 1 : 0; const g = od.g; g.czl = this.sd; g.bezLimitu = true; g.skala = 0; this.ustaw(); }
  zmien(co: RodzajTreningu) { if (co !== this.stan.co) { this.stan = PUSTY(co); this.ustaw(); } }
  /** Miejsce próby nr `n`: wolne coraz dalej i bardziej z boku (wraca do łatwych po 12), rożne na zmianę. */
  miejsce(n: number): [number, number] {
    const k = this.od.g.dr[this.sd].kier; if (this.stan.co === "karny") return [k * (HX - KARNY), 0]; if (this.stan.co === "przedluzony") return [k * (HX - 10), 0]; if (this.stan.co === "rozny") return [k * (HX - 0.25), (n % 2 ? 1 : -1) * (HZ - 0.25)];
    if (this.od.o.mala) { const i = n % 10, d = 9.5 + i * 0.6, kat = ((i % 3) - 1) * (0.2 + i * 0.05); return [k * (HX - Math.cos(kat) * d), Math.sin(kat) * d]; }
    const i = n % 12, d = 18 + i * 1, kat = ((i % 3) - 1) * (0.12 + i * 0.045) + (i % 2 ? 0.05 : -0.05); return [k * (HX - Math.cos(kat) * d), Math.sin(kat) * d];
  }
  private ustaw() { const g = this.od.g, [x, z] = this.miejsce(this.stan.proby); this.faza = "czeka"; this.nast = -1; this.celny = this.slupek = this.strzal = false; this.stan.dg = Math.round(H(HX * g.dr[this.sd].kier - x, z)); g.strzal = null; g.przerwa(this.stan.co === "przedluzony" ? "karny" : this.stan.co, this.sd, x, z, this.stan.proby ? 0.35 : 0.05); }
  private wynik(tekst: string, ile: number, ocena = "") { if (this.faza !== "leci") return; const s = this.stan; this.faza = "wynik"; s.proby++; s.nr++; s.ostatni = tekst; s.ocena = ocena; const gol = tekst === "GOL!"; if (gol) { s.gole++; s.seria++; s.najSeria = Math.max(s.najSeria, s.seria); } else s.seria = 0; if (gol || this.celny) s.celne++; this.nast = this.od.t + ile; }
  /** Ocena strzału po miejscu, w które leciała piłka: róg bramki — doskonały, blisko słupka albo pod poprzeczką — dobry. */
  private ocena(): string { const b = this.od.g.b.p, u = Math.abs(b[2]) / BZ, v = b[1] / BY; return u > 0.7 && (v > 0.62 || v < 0.22) ? "DOSKONAŁY STRZAŁ" : u > 0.55 || v > 0.68 ? "DOBRY STRZAŁ" : "W ŚRODEK BRAMKI"; }
  zdarzenie(e: Zdarzenie) {
    const g = this.od.g, moj = "kto" in e && e.kto?.sd === this.sd;
    if (this.faza === "czeka" && g.faza === "gra" && (e.r === "kop" || e.r === "strzal") && moj) { this.faza = "leci"; this.tK = this.od.t; } if (this.faza !== "leci") return;
    if (e.r === "strzal" && moj) this.strzal = true; else if (e.r === "slupek") this.slupek = true; else if (e.r === "gol") this.wynik(e.sd === this.sd ? "GOL!" : "SAMOBÓJ", 3, e.sd === this.sd ? this.ocena() : "");
    else if (e.r === "obrona") { this.celny = true; if (e.chwyt || this.stan.co !== "rozny") this.wynik("BRAMKARZ BRONI", 1.7, this.ocena()); } else if (e.r === "chwyt" || e.r === "piastka") this.wynik(e.r === "chwyt" ? "BRAMKARZ ŁAPIE" : "BRAMKARZ PIĄSTKUJE", 1.5);
    else if (e.r === "odBramki" || e.r === "roznyDany" || e.r === "aut") this.wynik(this.slupek ? "SŁUPEK!" : this.strzal ? "PUDŁO" : "ZA LINIĘ", 1.5); else if (e.r === "spalony" || e.r === "faul") this.wynik(e.r === "spalony" ? "SPALONY" : "FAUL W ATAKU", 1.5);
  }
  krok() {
    const g = this.od.g, t = this.od.t; if (g.czl !== this.sd && g.faza === "wznowienie") g.czl = this.sd;
    if (this.faza === "leci") { const o = g.wl ?? g.trzyma, u = t - this.tK; if (u > 1.2 && o && o.sd !== this.sd) this.wynik(o.br ? "BRAMKARZ ŁAPIE" : this.slupek ? "SŁUPEK!" : "OBRONA WYBIJA", 1.2); else if (u > (this.stan.co === "rozny" ? 9 : 6)) this.wynik(this.slupek ? "SŁUPEK!" : "KONIEC AKCJI", 0.8); }
    else if (this.faza === "wynik" && t > this.nast) this.ustaw(); else if (this.faza === "czeka" && g.faza === "gra" && g.tFazy > 8) { this.faza = "leci"; this.tK = t - 9; }
    void kl; void znak;
  }
}
