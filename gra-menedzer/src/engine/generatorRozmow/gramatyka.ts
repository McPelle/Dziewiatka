// Gramatyka generatywna (rekurencyjna) generatora rozmów.
//
// Składnia szablonu:
//   [a|b|c]        — wybór jednej z alternatyw (zagnieżdżalne; pusta alternatywa = element opcjonalny: [|, szczerze mówiąc])
//   [@a|b|c]       — wariant osoby (sesja 7, 2.1.24): to samo zdanie innymi słowami, wybór STAŁY z DNA mówiącego (idiolekt —
//                    ta sama osoba zawsze tak samo, różne osoby zwykle różnie); bez losowania i bez pamięci fraz (generator
//                    zużywa tyle samo losów co bez wariantów), w stanie gry nic nowego. Bez DNA albo przy wyłączonych wariantach —
//                    pierwszy wariant, czyli dawny tekst.
//   #symbol#       — rozwinięcie symbolu nieterminalnego z gramatyki (rekurencja: zdania podrzędne, wtrącenia, modyfikatory)
//   {slot}         — wartość z kontekstu (fakty z gry, odmienione nazwy). Brak/niepewna odmiana → ta alternatywa odpada
//   <m:on|ona>     — zgodność z płcią MÓWIĄCEGO („byłem|byłam”)
//   <a:pan|pani>   — zgodność z płcią ADRESATA („mówił pan|mówiła pani”)
//
// Wybór alternatyw unika fraz użytych niedawno (pamięć fraz: globalna i per rozmowa), więc nawet przy tych samych
// faktach kolejne wypowiedzi brzmią inaczej. Przestrzeń kombinacji rośnie multiplikatywnie z każdym poziomem
// zagnieżdżenia — przy kilkunastu poziomach i faktach z gry jest praktycznie nieskończona.
import { przyNowejGrze } from "../resetModulow";
import { hasz, type Los } from "./los";

export type WartoscSlotu = string | number | null | undefined | (() => string | null | undefined);
export type Gramatyka = Record<string, readonly string[]>;

/** Pamięć ostatnio użytych fraz (kluczy alternatyw) — kara za powtórki. */
export class PamiecFraz {
  private kolejka: string[] = [];
  private licz = new Map<string, number>();
  constructor(private rozmiar = 1500) {}
  uzyj(k: string) {
    this.kolejka.push(k); this.licz.set(k, (this.licz.get(k) ?? 0) + 1);
    if (this.kolejka.length > this.rozmiar) { const s = this.kolejka.shift()!; const n = (this.licz.get(s) ?? 1) - 1; if (n <= 0) this.licz.delete(s); else this.licz.set(s, n); }
  }
  ile(k: string) { return this.licz.get(k) ?? 0; }
  wyczysc() { this.kolejka = []; this.licz.clear(); }
}
/** Globalna pamięć fraz (cała sesja gry) — współdzielona przez wszystkie rozmowy. */
export const pamiecGlobalna = new PamiecFraz(2500);
/** Sesja 7: pamięć fraz osób (klucz: DNA mówiącego + fraza) — ta sama osoba nie powtarza własnego zwrotu, póki ma inne. */
export const pamiecOsob = new PamiecFraz(20000);
przyNowejGrze(() => pamiecOsob.wyczysc());
przyNowejGrze(() => pamiecGlobalna.wyczysc()); // łatka 1.14: frazy poprzedniej gry nie zmieniają tekstów nowej (ten sam start = ten sam świat)

export interface OpcjeGen {
  r: Los;
  gram: Gramatyka;
  sloty?: Record<string, WartoscSlotu>;
  plecMowiacego?: "M" | "K";
  plecAdresata?: "M" | "K";
  pamiec?: PamiecFraz;
  glebokosc?: number;
  /** Sesja 7: DNA mówiącego — idiolekt (stałe upodobanie do wariantów) i pamięć jego własnych fraz */
  osoba?: number;
}
/** Upodobanie osoby do wariantu: stałe z DNA, 0,35–1,65 (każdy ma „swoje” zwroty, różni ludzie — różne). */
const upodobanie = (dna: number, k: string) => { let h = (dna ^ 0x9e3779b9) >>> 0; for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15; return 0.35 + 1.3 * (h / 4294967296); };

/** Sesja 7 (2.1.24): przełącznik wariantów osoby „[@a|b|c]” — false = zawsze pierwszy wariant (dawny tekst; testy porównawcze). */
let wariantyOsob = true;
export function ustawWariantyOsob(w: boolean): boolean { const p = wariantyOsob; wariantyOsob = w; return p; }
/** Kolejność prób wariantów osoby: najbardziej „lubiany” przez DNA najpierw (klucz = pierwszy wariant, więc to samo zdanie
 *  w różnych szablonach osoba mówi tak samo); bez DNA — kolejność zapisu. Czyste: bez losowania. */
export function kolejnoscWariantow(dna: number | undefined, alt: readonly string[]): number[] {
  const ix = alt.map((_, i) => i);
  if (dna == null || !wariantyOsob || alt.length < 2) return ix;
  const k = "@" + hasz(alt[0]);
  const u = ix.map((i) => upodobanie(dna >>> 0, k + ":" + i));
  return ix.sort((a, b) => u[b] - u[a] || a - b);
}

export class Generator {
  r: Los; gram: Gramatyka; sloty: Record<string, WartoscSlotu>; pm: "M" | "K"; pa: "M" | "K"; pamiec: PamiecFraz; osoba?: number;
  private gl = 0; private maxGl: number;
  /** Frazy (klucze) użyte w tej wypowiedzi — do kształtu rozmowy i testów unikalności. */
  uzyte: string[] = [];
  constructor(o: OpcjeGen) {
    this.r = o.r; this.gram = o.gram; this.sloty = o.sloty ?? {}; this.pm = o.plecMowiacego ?? "M"; this.pa = o.plecAdresata ?? "M";
    this.pamiec = o.pamiec ?? pamiecGlobalna; this.maxGl = o.glebokosc ?? 14; this.osoba = o.osoba == null ? undefined : o.osoba >>> 0;
  }
  /** Kopia z innymi płciami / slotami (ten sam los i pamięć). */
  dla(o: { pm?: "M" | "K"; pa?: "M" | "K"; sloty?: Record<string, WartoscSlotu>; osoba?: number }): Generator {
    const g = new Generator({ r: this.r, gram: this.gram, sloty: { ...this.sloty, ...(o.sloty ?? {}) }, plecMowiacego: o.pm ?? this.pm, plecAdresata: o.pa ?? this.pa, pamiec: this.pamiec, glebokosc: this.maxGl, osoba: "osoba" in o ? o.osoba : this.osoba });
    return g;
  }
  slot(n: string): string | null {
    const v = this.sloty[n];
    const w = typeof v === "function" ? v() : v;
    if (w == null || w === "") return null;
    return String(w);
  }
  /** Rozwiń szablon; null = nie da się (brak faktu / niepewna odmiana). */
  rozwin(t: string): string | null {
    if (++this.gl > 400) { this.gl--; return null; }
    const w = this.parsuj(t, 0, "");
    this.gl--;
    return w ? w.tekst : null;
  }
  /** Rozwiń symbol nieterminalny. */
  symbol(n: string): string | null {
    const reg = this.gram[n];
    if (!reg || !reg.length) return null;
    return this.wybierzIRozwin(reg.map((x) => x), "#" + n);
  }
  /** Gotowe zdanie: rozwinięcie + korekta interpunkcji i wielkich liter. */
  zdanie(t: string): string | null { const w = this.rozwin(t); return w == null ? null : popraw(w); }
  /** Pierwsza alternatywa z listy szablonów, która się uda (z unikaniem powtórek). */
  jedno(lista: readonly string[], klucz = ""): string | null { const w = this.wybierzIRozwin([...lista], klucz); return w == null ? null : popraw(w); }

  private glebokosc = 0;
  private wybierzIRozwin(alt: string[], klucz: string): string | null {
    if (this.glebokosc > this.maxGl) return null;
    this.glebokosc++;
    try {
      // kolejność prób: losowa, z karą za niedawno użyte frazy
      // sesja 7: z DNA mówiącego — upodobanie (idiolekt) i silna kara za jego własną powtórkę; losowań tyle samo co wcześniej
      // kara osoby: ile razy TA osoba użyła wariantu ponad najrzadziej użyty (bez ucięcia licznika ulubiony wariant wracałby po
      // wyczerpaniu puli); umiarkowana i z losem — ścisła rotacja synchronizuje zagnieżdżone wybory ([A|B] [C|D] → tylko AC, BD);
      // upodobanie z DNA (0,7–1,3) — lekki idiolekt
      const os = alt.length > 1 ? this.osoba : undefined;
      const kl = alt.map((a) => klucz + ":" + hasz(a));
      const nOs = os != null ? kl.map((k) => pamiecOsob.ile(os + "|" + k)) : null, minOs = nOs ? Math.min(...nOs) : 0;
      const oceny = alt.map((a, i) => {
        const k = kl[i]; const n = this.pamiec.ile(k);
        let w = this.r() * (n ? Math.pow(0.18, Math.min(n, 4)) : 1);
        if (os != null && nOs) w *= (0.7 + 0.6 * (upodobanie(os, k) - 0.35) / 1.3) * Math.pow(0.3, Math.min(nOs[i] - minOs, 6));
        return { a, i, k, w };
      });
      oceny.sort((x, y) => y.w - x.w);
      for (const o of oceny) {
        const w = this.rozwin(o.a);
        if (w != null) { this.pamiec.uzyj(o.k); if (os != null) pamiecOsob.uzyj(os + "|" + o.k); if (alt.length > 1) this.uzyte.push(o.k); return w; }
      }
      return null;
    } finally { this.glebokosc--; }
  }

  /** Parser: zwraca tekst do znaku końca `stop` (dla [ ] i < >). */
  private parsuj(t: string, i: number, stop: string): { tekst: string; i: number } | null {
    let out = "";
    while (i < t.length) {
      const c = t[i];
      if (stop.includes(c)) return { tekst: out, i };
      if (c === "[") {
        const idio = t[i + 1] === "@"; // [@a|b|c] — wariant osoby z DNA (bez losowania)
        const alt: string[] = []; let j = i + (idio ? 2 : 1), start = j, glb = 0;
        for (; j < t.length; j++) {
          const d = t[j];
          if (d === "[" || d === "<") glb++;
          else if (d === "]" || d === ">") { if (glb === 0 && d === "]") break; if (glb > 0) glb--; }
          else if (d === "|" && glb === 0) { alt.push(t.slice(start, j)); start = j + 1; }
        }
        alt.push(t.slice(start, j));
        let w: string | null = null;
        if (idio) { for (const k of kolejnoscWariantow(this.osoba, alt)) { w = this.rozwin(alt[k]); if (w != null) break; } }
        else w = this.wybierzIRozwin(alt, "[" + hasz(t.slice(i, j)));
        if (w == null) return null;
        out += w; i = j + 1; continue;
      }
      if (c === "<") {
        const typ = t[i + 1]; let j = i + 3, glb = 0, start = j; const alt: string[] = [];
        for (; j < t.length; j++) {
          const d = t[j];
          if (d === "[" || d === "<") glb++;
          else if (d === "]" || (d === ">" && glb > 0)) glb--;
          else if (d === ">" && glb === 0) break;
          else if (d === "|" && glb === 0) { alt.push(t.slice(start, j)); start = j + 1; }
        }
        alt.push(t.slice(start, j));
        const plec = typ === "a" ? this.pa : this.pm;
        const w = this.rozwin(plec === "K" ? (alt[1] ?? alt[0]) : alt[0]);
        if (w == null) return null;
        out += w; i = j + 1; continue;
      }
      if (c === "#") {
        const j = t.indexOf("#", i + 1);
        if (j < 0) { out += c; i++; continue; }
        const w = this.symbol(t.slice(i + 1, j));
        if (w == null) return null;
        out += w; i = j + 1; continue;
      }
      if (c === "{") {
        const j = t.indexOf("}", i + 1);
        let w = this.slot(t.slice(i + 1, j));
        if (w != null && /[[#<]/.test(w)) w = this.rozwin(w);
        if (w == null) return null;
        out += w; i = j + 1; continue;
      }
      out += c; i++;
    }
    return { tekst: out, i };
  }
}

/** Korekta: spacje, interpunkcja, wielkie litery po kropce, wielokropek, puste wtrącenia. */
export function popraw(t: string): string {
  let s = t.replace(/\.\.\./g, "…").replace(/\s+/g, " ").trim();
  s = s.replace(/\s+([,.!?…:;)])/g, "$1").replace(/([(„])\s+/g, "$1");
  s = s.replace(/,\s*,/g, ",").replace(/,\s*([.!?…])/g, "$1").replace(/([.!?])\s*\./g, "$1").replace(/\?\s*\?/g, "?").replace(/!\s*!/g, "!");
  s = s.replace(/^[,;:\s]+/, "").replace(/—\s*—/g, "—").replace(/,\s*—/g, " —");
  s = s.replace(/([,.!?;:])(?=[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż„])/g, "$1 ").replace(/(?<=\p{L})…(?=\p{Lu})/gu, "… ");
  // wielka litera na początku i po końcu zdania (nie po „…” w środku zdania, gdy dalej mała — zawahanie)
  s = s.replace(/^(\(?[„"]?)([a-ząćęłńóśźż])/, (_, a, b) => a + b.toUpperCase());
  // …ale nie po liczebniku porządkowym („po 9. kolejce”, „1. kwartał”, „6. miejsce”)
  s = s.replace(/((?<!\d)[.!?]\s+[„"(]?|(?<=\d)[!?]\s+[„"(]?)([a-ząćęłńóśźż])/g, (_, a, b) => a + b.toUpperCase());
  // powtórzone słowo obok siebie (np. „no no” zostaje, ale „że że” nie; „Jeszcze jeszcze w poprzednim sezonie” — z {kiedy})
  s = s.replace(/(?<!\p{L})(że|i|a|to|w|z|na|się|nie|pan|pani|jeszcze)\s+\1(?!\p{L})/giu, "$1");
  return s;
}

/** Złącz kilka zdań w wypowiedź. */
export const zlacz = (...cz: (string | null | undefined | false)[]) => popraw(cz.filter(Boolean).join(" "));
