// „BEZ POWTÓRZEŃ” — wybór zdań komentarza bez zgrzytu powtórek (łatka 1.8). Własny, mały moduł komentarza meczu 3D
// (nie wspólny generator rozmów ani tekstów — ten zostaje nietknięty):
//  • worek (shuffle bag) na kategorię: każdy szablon pada raz, zanim któryś padnie drugi raz;
//  • pamięć ostatnich zdań w całym meczu (okno N): szablon użyty niedawno w innej kategorii też czeka;
//  • różne początki: dwa kolejne zdania nie zaczynają się tym samym słowem („Strzał… Strzał…”);
//  • szablon wymaga pól (np. {kD} — nazwisko w dopełniaczu): bez danych wypada z worka, nie zostawia dziury w zdaniu.
// Deterministyczny (ziarno meczu) — tester CLI liczy powtórzenia w długim meczu.

export type Pola = Record<string, string | undefined>;

/** Prosty generator liczb (mulberry32) — deterministyczny z ziarna. */
export function losZ(ziarno: number): () => number {
  let a = ziarno >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hasz = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };

const TOKEN = /\{([a-zA-Z]+)\}/g;
/** Pola, których wymaga szablon. */
export const wymagane = (szablon: string) => [...szablon.matchAll(TOKEN)].map((m) => m[1]);
/** Wstawia pola do szablonu; brak pola → null (szablon odpada). */
export function wypelnij(szablon: string, p: Pola): string | null {
  let brak = false;
  const t = szablon.replace(TOKEN, (_, k: string) => { const v = p[k]; if (!v) { brak = true; return ""; } return v; });
  return brak ? null : t.replace(/\s+/g, " ").replace(/\s([!?.,…])/g, "$1").trim();
}
/** Części zdania (zdania składowe po „. ! ? …”): złożenia „rdzeń + dopowiedzenie” — żadna część nie wraca za szybko (K6). */
export const czesci = (t: string) => t.split(/(?<=[.!?…])\s+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
const pierwszeSlowo = (t: string) => (t.toLowerCase().match(/[a-ząćęłńóśźż]+/)?.[0] ?? "");

export class BezPowtorzen {
  private los: () => number;
  private worki = new Map<string, number[]>();
  private ostatnie: string[] = []; private ostSlowo = ""; private czesciOst: string[] = [];
  /** K6: zdania już powiedziane w tym meczu — drobiazgi (bez trybu „luzno”) nigdy się nie powtarzają; ważne chwile mogą wrócić dopiero, gdy nic innego nie pasuje. */
  private uzyte = new Set<string>();
  constructor(ziarno: number, private okno = 40) { this.los = losZ(ziarno); }
  /** Liczba 0–1 z generatora meczu (szanse w komentatorze — ten sam determinizm). */
  f() { return this.los(); }
  szansa(p: number) { return this.los() < p; }

  /** Zdanie z kategorii: pierwszy szablon z worka, który da się wypełnić i nie był użyty niedawno. null = nic pasującego.
   *  `luzno` (ważne chwile: gol, czerwona): gdy wszystko było niedawno, i tak coś powie; drobiazg wtedy milczy. */
  wybierz(kat: string, pula: readonly string[], p: Pola, luzno = true, maks = Infinity): string | null {
    if (!pula.length) return null;
    let worek = this.worki.get(kat);
    const nowyWorek = () => { const w = pula.map((_, i) => i); for (let i = w.length - 1; i > 0; i--) { const j = Math.floor(this.los() * (i + 1)); [w[i], w[j]] = [w[j], w[i]]; } return w; };
    if (!worek || !worek.length) { worek = nowyWorek(); this.worki.set(kat, worek); }
    // dwa przebiegi: najpierw ścisłe reguły (bez niedawnych, inne pierwsze słowo), potem łagodne (tylko wypełnialne)
    for (const scisle of luzno ? [true, false] : [true]) {
      for (let k = 0; k < worek.length; k++) {
        const idx = worek[k], szablon = pula[idx], id = `${kat}#${idx}`;
        const t = wypelnij(szablon, p); if (!t || t.length > maks) continue;
        const cz = czesci(t);
        if ((scisle || !luzno) && this.uzyte.has(t)) continue;
        if (scisle && (this.ostatnie.includes(id) || this.ostatnie.includes(t) || (cz.length > 1 && cz.some((c) => this.czesciOst.includes(c))) || (this.ostSlowo && pierwszeSlowo(t) === this.ostSlowo))) continue;
        worek.splice(k, 1);
        this.ostatnie.push(id, t); while (this.ostatnie.length > this.okno * 2) this.ostatnie.shift();
        this.uzyte.add(t);
        this.czesciOst.push(...cz); while (this.czesciOst.length > this.okno) this.czesciOst.shift();
        this.ostSlowo = pierwszeSlowo(t);
        return t;
      }
      // ścisłe nic nie dało, a worek ma tylko „zużyte” — dosypujemy świeży worek i próbujemy łagodnie
      if (scisle && worek.length < pula.length) { worek.push(...nowyWorek().filter((i) => !worek!.includes(i))); }
    }
    return null;
  }
}
