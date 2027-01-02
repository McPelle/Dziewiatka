// VAR w nowym meczu 11: pojawia się tylko tam, gdzie jest w rozgrywkach (engine/przepisyIfab/var.ts — Ekstraklasa, I liga, Puchar Polski od 1/32, puchary UEFA, mecze kadr o punkty).
// IFAB, „Video Assistant Referee (VAR) protocol”: cztery rodzaje sytuacji, decyzja zmienia się tylko przy oczywistym błędzie; fakty (pozycja spalona) rozstrzyga sam wóz, oceny — sędzia przy monitorze (OFR), a na koniec
// pokazuje sygnał ekranu i decyzję. Co jest błędem, wynika z boiska: spalony o kilka–kilkanaście centymetrów, którego asystent nie zauważył, i faul w polu karnym ocenionym źle z daleka (gra/gra.ts).
// MODEL: częstości z engine/przepisyIfab/var (CZESTOSC_VAR), czasy skrócone do skali meczu na ekranie.
import type { IntencjaSedziego } from "../../../src/engine/aiSedziow3d";
import { HX, HZ, type P2 } from "./gra/model";
import type { OdgrywaczGra } from "./odgrywaczGra";

export interface SprawaVar { co: "gol" | "karny"; /** sędzia przy monitorze */ ofr: boolean; zmiana: boolean; /** napis w czasie sprawdzania i po decyzji */ tekst: string; wynik: string; /** kiedy napis, kiedy decyzja, kiedy koniec [s meczu] */ od: number; decyzja: number; do: number }

export class VarMeczu {
  sprawa: (SprawaVar & { byla?: boolean }) | null = null; /** monitor przy linii jest potrzebny (obraz/monitorVar3d.ts): gdzie stoi i dokąd zwrócony, w układzie obrazu */ monitor: { x: number; z: number; do: number } | null = null;
  constructor(private readonly od: OdgrywaczGra) {}

  sprawdz(q: SprawaVar): void { this.sprawa = q; const S = this.od.sedziowie.get("S"); if (!S) return; if (q.ofr) this.przyMonitorze(q); else this.naSluchawce(q.od, q.decyzja); }
  krok(): void {
    const q = this.sprawa; if (!q) return; const t = this.od.t, P = this.od.przerwy; if (t >= q.od && t < q.decyzja && P.napis?.tekst !== q.tekst) P.napis = { tekst: q.tekst, od: q.od, do: q.decyzja };
    if (t >= q.decyzja && !q.byla) { q.byla = true; P.napis = { tekst: q.wynik, od: q.decyzja, do: q.do }; } if (t > q.do) this.sprawa = null; if (this.monitor && t > this.monitor.do) this.monitor = null;
    { const d = this.decyzja; if (d && t >= d.t) { this.decyzja = null; P.prowadzSedziego("S", { do: d.t + 1.6, i: d.i }); } } // gest decyzji zaraz po sygnale ekranu
  }
  /** Sygnał „sprawdzam”: palec przy słuchawce, druga ręka wyciągnięta, wznowienie czeka. */
  private naSluchawce(od: number, do_: number): void { const S = this.od.sedziowie.get("S")!; this.od.przerwy.prowadzSedziego("S", { do: do_, i: { id: "S", ruch: { cel: [S.p[0], S.p[1]], v: 0, patrz: [this.od.g.b.p[0], this.od.g.b.p[2]], chod: "stoi" }, zadanie: "VAR sprawdza", gest: { klip: "sedziaVarSluchawka", od: od + 0.1, do: do_ } } as IntencjaSedziego }); }
  /** Przegląd przy monitorze przy linii środkowej, po stronie ławek; potem sygnał ekranu i decyzja. Dwa krótkie ujęcia: sędzia przed ekranem i sędzia z decyzją. */
  private przyMonitorze(q: SprawaVar): void {
    const od = this.od, f = od.f, P = od.przerwy, S = od.sedziowie.get("S")!, M: P2 = [3.4 * f, (HZ + 3.1) * f], stoi: P2 = [3.4 * f, (HZ + 2.05) * f], t1 = q.od + 1.2, t2 = q.decyzja - 1.5, wraca: P2 = [Math.sign(od.g.b.p[0] || 1) * (HX - 17), Math.max(-8, Math.min(8, od.g.b.p[2] * 0.5))];
    this.monitor = { x: M[0] * f, z: M[1] * f, do: q.do }; this.naSluchawce(q.od - 0.6, t1);
    P.zamienUjecia([{ od: t1, do: t2, szyb: 1.2, wejscie: () => { P.postawSedziego("S", stoi, [0, f]); P.prowadzSedziego("S", { do: t2, i: { id: "S", ruch: { cel: stoi, v: 0, patrz: M, chod: "stoi" }, zadanie: "przegląd przy monitorze" } as IntencjaSedziego }); }, kadr: () => ({ poz: [stoi[0] + f * 1.9, 1.62, stoi[1] - f * 1.5], cel: [stoi[0] - f * 0.05, 1.5, stoi[1] + f * 0.45], fov: 32 }) },
      { od: t2, do: q.do - 0.5, szyb: 1.5, wejscie: () => { P.postawSedziego("S", wraca, [Math.sign(wraca[0]), 0]); const gest = (klip: string, a: number, b: number) => ({ id: "S", ruch: { cel: wraca, v: 0, patrz: [Math.sign(wraca[0]) * HX, 0], chod: "stoi" }, zadanie: "sygnał ekranu i decyzja", gest: { klip, od: a, do: b, kierunek: [Math.sign(wraca[0]) * (HX - 11), 0] } } as unknown as IntencjaSedziego); P.prowadzSedziego("S", { do: q.decyzja + 0.1, i: gest("sedziaVarEkran", t2 + 0.15, q.decyzja) }); this.decyzja = { t: q.decyzja, i: gest(q.co === "karny" && q.zmiana === (q.wynik === "RZUT KARNY!") ? "sedziaKarny" : "sedziaWskazanie", q.decyzja + 0.1, q.do) }; }, kadr: () => ({ poz: [S.p[0] + Math.sign(wraca[0]) * 3.6, 1.55, S.p[1] + f * 1.3], cel: [S.p[0], 1.45, S.p[1]], fov: 30 }) }]);
  }
  private decyzja: { t: number; i: IntencjaSedziego } | null = null;
}
