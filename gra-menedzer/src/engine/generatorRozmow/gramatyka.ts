// Gramatyka generatywna (rekurencyjna) generatora rozmów.
//
// Składnia szablonu:
//   [a|b|c]        — wybór jednej z alternatyw (zagnieżdżalne; pusta alternatywa = element opcjonalny: [|, szczerze mówiąc])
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
przyNowejGrze(() => pamiecGlobalna.wyczysc()); // łatka 1.14: frazy poprzedniej gry nie zmieniają tekstów nowej (ten sam start = ten sam świat)

export interface OpcjeGen {
  r: Los;
  gram: Gramatyka;
  sloty?: Record<string, WartoscSlotu>;
  plecMowiacego?: "M" | "K";
  plecAdresata?: "M" | "K";
  pamiec?: PamiecFraz;
  glebokosc?: number;
}

export class Generator {
  r: Los; gram: Gramatyka; sloty: Record<string, WartoscSlotu>; pm: "M" | "K"; pa: "M" | "K"; pamiec: PamiecFraz;
  private gl = 0; private maxGl: number;
  /** Frazy (klucze) użyte w tej wypowiedzi — do kształtu rozmowy i testów unikalności. */
  uzyte: string[] = [];
  constructor(o: OpcjeGen) {
    this.r = o.r; this.gram = o.gram; this.sloty = o.sloty ?? {}; this.pm = o.plecMowiacego ?? "M"; this.pa = o.plecAdresata ?? "M";
    this.pamiec = o.pamiec ?? pamiecGlobalna; this.maxGl = o.glebokosc ?? 14;
  }
  /** Kopia z innymi płciami / slotami (ten sam los i pamięć). */
  dla(o: { pm?: "M" | "K"; pa?: "M" | "K"; sloty?: Record<string, WartoscSlotu> }): Generator {
    const g = new Generator({ r: this.r, gram: this.gram, sloty: { ...this.sloty, ...(o.sloty ?? {}) }, plecMowiacego: o.pm ?? this.pm, plecAdresata: o.pa ?? this.pa, pamiec: this.pamiec, glebokosc: this.maxGl });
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
      const oceny = alt.map((a, i) => { const k = klucz + ":" + hasz(a); const n = this.pamiec.ile(k); return { a, i, k, w: this.r() * (n ? Math.pow(0.18, Math.min(n, 4)) : 1) }; });
      oceny.sort((x, y) => y.w - x.w);
      for (const o of oceny) {
        const w = this.rozwin(o.a);
        if (w != null) { this.pamiec.uzyj(o.k); if (alt.length > 1) this.uzyte.push(o.k); return w; }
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
        const alt: string[] = []; let j = i + 1, start = j, glb = 0;
        for (; j < t.length; j++) {
          const d = t[j];
          if (d === "[" || d === "<") glb++;
          else if (d === "]" || d === ">") { if (glb === 0 && d === "]") break; if (glb > 0) glb--; }
          else if (d === "|" && glb === 0) { alt.push(t.slice(start, j)); start = j + 1; }
        }
        alt.push(t.slice(start, j));
        const w = this.wybierzIRozwin(alt, "[" + hasz(t.slice(i, j)));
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
  // powtórzone słowo obok siebie (np. „no no” zostaje, ale „że że” nie)
  s = s.replace(/(?<!\p{L})(że|i|a|to|w|z|na|się|nie|pan|pani)\s+\1(?!\p{L})/giu, "$1");
  return s;
}

/** Złącz kilka zdań w wypowiedź. */
export const zlacz = (...cz: (string | null | undefined | false)[]) => popraw(cz.filter(Boolean).join(" "));
