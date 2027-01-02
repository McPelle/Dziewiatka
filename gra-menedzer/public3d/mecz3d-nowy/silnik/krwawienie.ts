// KRWAWIĄCY ZAWODNIK i opatrzenie poza boiskiem (Przepisy Gry 2026/27). Przepis 5: krwawiący opuszcza boisko i wraca dopiero na znak sędziego, gdy krew nie leci
// i nie ma jej na stroju; przy piłce w grze wraca przez linię boczną. Przepis 4: zmieniony strój sprawdza sędzia (tu techniczny przy linii). Kto miał przerwę na
// opatrzenie, zostaje za linią minutę od wznowienia; przy samym krwawieniu organizator może na to nie czekać (okólnik IFAB nr 34) — ile minut, liczy silnik ligi.
// Dotąd zawodnik zbiegał do ławki, znikał i po powrocie stał od razu na murawie. Teraz: sędzia wskazuje linię, zawodnik z dłonią przy ranie idzie do własnej strefy,
// medyk opatruje, potem świeża koszulka, czekanie przy linii i wejście na znak. Kolejność i czasy są tu, ranę i strój rysuje gra (zabrudzenia3d, ubiorPostaci).
import { krokCiala, noweCialo } from "../../../src/ui/mecz3d/rdzen/ciala";
import type { IntencjaSedziego } from "../../../src/engine/aiSedziow3d";
import type { Zaw } from "./gra/stan";
import { H, HZ, type P2 } from "./gra/model";
import { dlKroku } from "./gra/ruch";
import type { OdgrywaczGra } from "./odgrywaczGra";
import type { KadrPrzerwy, Przerwy } from "./przerwy";

type V = [number, number, number];
/** Czasy scenki [s]: dojście sędziego do decyzji, opatrzenie rany, zmiana koszulki (świeża od `ubrany`), najkrótsze czekanie i znak sędziego. */
const T = { znak: 0.9, opatrunek: 3.6, koszulka: 2.8, ubrany: 1.45, czeka: 1.2, wejscie: 0.8 };
export type FazaKrwi = "gra" | "znak" | "idzie" | "opatrunek" | "koszulka" | "czeka" | "wraca" | /** wrócił bez znaku sędziego: gra go na boisku aż do gwizdka */ "wbiegl";
/** MODEL: na jedno opatrzenie — wraca, nie czekając na sędziego (Przepis 3.8; w zapisie ligi to ok. 1% żółtych) */ const BEZ_ZGODY = 0.03;
export interface Krwawiacy { z: Zaw; /** rana z silnika ligi; null — samo opatrzenie po przerwaniu gry */ rana: string | null; faza: FazaKrwi; t: number; miejsce: P2; /** liga pozwala już wrócić */ moze: boolean; od0: number; /** rozstrzygnięte: czy wbiegnie bez zgody */ wbiega?: boolean }

export class Krwawienie {
  readonly lista = new Map<string, Krwawiacy>(); /** opatrzeni i przebrani: od tej chwili scena rysuje czysty strój i opatrunek */ readonly przebrani = new Set<string>();
  constructor(private od: OdgrywaczGra, private P: Przerwy) {}
  ma(id: string) { return this.lista.has(id); }
  /** Silnik ligi zdjął zawodnika z boiska: krwawi (rana) albo wymaga opatrzenia. Schodzi w najbliższej przerwie, a gdy gra się ciągnie — po kilku sekundach. */
  zacznij(z: Zaw, rana: string | null) { if (this.lista.has(z.id)) return; const f = this.od.f, x = f * this.od.lawkaPo(z.sd) * 8.5 + (z.c.p[0] > 0 ? 1 : -1) * 1.5; this.lista.set(z.id, { z, rana, faza: "gra", t: this.od.t, miejsce: [x, f * (HZ + 0.75)], moze: false, od0: this.od.t }); }
  /** Liga wpuszcza go z powrotem (minuta minęła, krew zatamowana). */
  wolno(id: string) { const q = this.lista.get(id); if (q) q.moze = true; }
  /** Zmieniony albo ukarany w tym czasie: z linii idzie prosto na ławkę. */
  odpusc(id: string) { const q = this.lista.get(id); if (!q) return; this.lista.delete(id); this.P.zejdz(q.z, 2.2, 0); }
  wyczysc() { for (const q of this.lista.values()) if (q.faza !== "gra") { q.z.poza = !q.moze; if (q.z.poza) this.od.zszedl(q.z); } this.lista.clear(); }

  krok(dt: number) {
    const od = this.od, g = od.g; for (const [id, q] of this.lista) {
      const z = q.z, c = z.c, m = q.miejsce, ile = od.t - q.t, dalej = (f: FazaKrwi) => { q.faza = f; q.t = od.t; };
      if (q.faza === "wbiegl") continue;
      if (q.faza === "gra") { const stoi = g.faza === "stop" || (g.faza === "wznowienie" && !g.wzn?.rozb && g.wzn?.kto !== z); if ((stoi || (ile > 7 && g.wl !== z && g.adresat !== z) || ile > 14) && !g.seria && g.trzyma !== z) { this.P.wylacz(z); dalej("znak"); this.znakSedziego(c.p, "opuszcza boisko", 1.8); if (stoi) this.ujecie(q); } continue; }
      if (q.faza === "znak") { c.celV = 0; if (ile > T.znak) { dalej("idzie"); this.medyk(q); } }
      else if (q.faza === "idzie") { const d = H(m[0] - c.p[0], m[1] - c.p[1]); c.cel = [m[0], m[1]]; c.celV = d < 0.35 ? 0 : d < 3 ? 1.9 : 4.7; if (d < 0.5 && H(c.v[0], c.v[1]) < 0.6) dalej("opatrunek"); }
      else { c.cel = [m[0], m[1]]; c.celV = 0; const kx = -c.p[0], ky = -c.p[1], n = H(kx, ky) || 1, co = Math.min(1, 5 * dt); c.h = [c.h[0] + (kx / n - c.h[0]) * co, c.h[1] + (ky / n - c.h[1]) * co]; const hn = H(c.h[0], c.h[1]) || 1; c.h = [c.h[0] / hn, c.h[1] / hn];
        if (q.faza === "opatrunek") { if (ile > T.opatrunek) dalej(q.rana ? "koszulka" : "czeka"); } else if (q.faza === "koszulka") { if (ile > T.ubrany) this.przebrani.add(id); if (ile > T.koszulka) dalej("czeka"); }
        else if (q.faza === "czeka") { if (q.moze && ile > T.czeka && !g.seria && g.faza !== "gol") { dalej("wraca"); this.znakSedziego(c.p, "pozwala wrócić", 1.7); } else if (!q.moze && ile > 2.5 && g.faza === "gra" && !od.o.mala && !g.bezZgody && !g.palec(z) && !z.zolte /* z żółtą na koncie nikt nie ryzykuje */ && (q.wbiega ??= g.los.szansa(BEZ_ZGODY))) { q.wbiega = false; dalej("wbiegl"); z.poza = false; z.stun = 0; z.a = null; g.bezZgody = { z, od: g.t }; continue; } }
        else if (ile > T.wejscie) { this.lista.delete(id); z.poza = false; z.stun = 0; continue; } }
      krokCiala(c, dt); const v = H(c.v[0], c.v[1]); z.fk = (z.fk + (v * dt) / dlKroku(v, z.wzrost)) % 1;
    }
  }
  /** Po gwizdku za powrót bez zgody: sędzia odsyła go za linię, tam czeka na znak. */
  cofnij(id: string) { const q = this.lista.get(id); if (!q || q.faza !== "wbiegl") return; this.P.wylacz(q.z); q.faza = "idzie"; q.t = this.od.t; }
  /** Sędzia główny zwraca się do zawodnika i wskazuje ręką. */
  private znakSedziego(gdzie: P2, zadanie: string, ile: number) { const S = this.od.sedziowie.get("S"), t = this.od.t; if (!S) return; this.P.prowadzSedziego("S", { do: t + ile, i: { id: "S", ruch: { cel: [S.p[0], S.p[1]], v: 0, patrz: [gdzie[0], gdzie[1]], chod: "stoi" }, zadanie, gest: { klip: "sedziaWskazanie", od: t + 0.15, do: t + ile } } as IntencjaSedziego }); }
  /** Medyk biegnie wzdłuż linii do strefy i opatruje; po wszystkim wraca na ławkę. */
  private medyk(q: Krwawiacy) { const f = this.od.f, rola = this.P.pomoc.has("fizjo") ? "lekarz" as const : "fizjo" as const; if (this.P.pomoc.has(rola)) return; const s = this.od.lawkaPo(q.z.sd), c = noweCialo(rola, q.z.sd, false, { masa: 78, wzrost: 178, szyb: 55, przysp: 50, zwin: 50, sila: 55, rown: 55, wytrz: 60, skocz: 40 }, [f * (8.5 * s + 4), f * (HZ + 2.6)]); c.h = [-f, 0]; this.P.pomoc.set(rola, { c, sd: q.z.sd, rola, faza: 0, cele: [[q.miejsce[0] + f * 0.12, q.miejsce[1] - f * 0.62]], krew: q }); }
  /** W przerwie w grze krótkie zbliżenie: dłoń przy ranie, krew na stroju. */
  private ujecie(q: Krwawiacy) { const c = q.z.c, f = this.od.f; this.P.dodajUjecie({ od: this.od.t + 0.5, do: this.od.t + 3.1, szyb: 3, kadr: (): KadrPrzerwy => ({ poz: [c.p[0] + c.h[0] * 4.9 + f * 1.2, 1.62, c.p[1] + c.h[1] * 4.9], cel: [c.p[0], 1.42, c.p[1]], fov: 16 }) }); }

  /** Ranę na głowie przyciska dłonią, aż przejmie go medyk (miejsce liczy obraz z kości głowy). */
  trzyma(id: string): string | undefined { const q = this.lista.get(id); return q?.rana && q.rana !== "kolano" && (q.faza === "znak" || q.faza === "idzie") ? q.rana : undefined; }
  /** Dłonie przy zmianie koszulki (układ boiska silnika). */
  dlonie(id: string): { l?: V; r?: V } | null {
    const q = this.lista.get(id); if (!q) return null; const c = q.z.c, w = q.z.wzrost / 181, ile = this.od.t - q.t  , p = (prz: number, bok: number, h: number): V => [c.p[0] + c.h[0] * prz - c.h[1] * bok, h * w, c.p[1] + c.h[1] * prz + c.h[0] * bok];
    if (q.faza !== "koszulka") return null; const k = (a: number, b: number) => { const t = Math.min(1, Math.max(0, (ile - a) / (b - a))); return t * t * (3 - 2 * t); };
    // rąbek w górę, przez głowę, na bok — potem świeża koszulka z góry w dół
    const gora = k(0.25, 0.85) - k(1.75, 2.45), prz = 0.17 + 0.16 * (k(0.85, 1.2) - k(1.2, 1.7)), h = 1.02 + 0.86 * gora; return { l: p(prz, -0.17, h), r: p(prz, 0.17, h) };
  }
}
