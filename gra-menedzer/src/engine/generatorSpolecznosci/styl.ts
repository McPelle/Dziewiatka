// Styl pisania autora (warstwa na gotowym tekście): lekka gwara regionu i wtrącenia (generator rozmów), emoji, „!!!”,
// pisanie bez ogonków, WIELKIMI LITERAMI albo małymi literami; maskowanie wulgaryzmów i strażnik treści.
import { gwara, wtracenia } from "../generatorRozmow/styl";
import type { Los } from "../generatorSwiata/los";
import { przyimki } from "../generatorSwiata/teksty";
import { bezPl } from "./autorzy";
import type { Autor, Ton } from "./typy";

const EMOJI: Record<Ton, string[]> = {
  zachwyt: ["🔥", "💪", "⚽", "🙌", "❤️", "🎉", "👏"], plus: ["👏", "💪", "👍", "⚽", "🙂"], neutralny: ["⚽", "🤔", "📊"],
  ironia: ["🙃", "😏", "🤷"], zawod: ["😞", "🤦", "😔", "💔"], zlosc: ["😡", "😤", "🤦"], humor: ["😂", "🤣", "😅", "😄"], troska: ["🙏", "🤞", "💙"],
};
const MASKI = ["K***a, ", "No do ch***ry, ", "Ja pier***lę, ", "Kur*e, ", "Cholera jasna, "];

/** Wulgaryzmy, które mogłyby się przedostać (np. z nicków) → maskowanie. */
export function maskuj(t: string): string {
  return t.replace(/\b(k)(urw)(\w*)/giu, (_, a, b, c) => a + "***" + c.slice(-1))
    .replace(/\b(ch)(uj)(\w*)/giu, (_, a) => a + "**")
    .replace(/\b(pie)(rdol)(\w*)/giu, (_, a, b, c) => a + "***" + c)
    .replace(/\b(s?pierd)(al)(\w*)/giu, (_, a) => a.slice(0, 2) + "***")
    .replace(/\b(jeb)(\w*)/giu, (_, a, b) => "j**" + b);
}

/** Strażnik treści: polityka, mowa nienawiści, obelgi wobec osób — taki tekst w ogóle nie trafia do kanału. */
const SKROTY = /(^|[^\p{L}])(PiS|PO|KO|PSL)(?!\p{L})/u;
const ZAKAZANE = /(?<!\p{L})((Konfederacj|Lewic|Sejm|premier|rząd|parti[aię]|minister|wybor|polityk|ksiądz|Żyd|żydow|Cygan|cygań|murzyn|czarnuch|pedał|ciot|gej|lesb|kaczor|tusk|debil|kretyn|idiot|frajer|śmieć|złodziej|alkoholik|ćpun|grubas|brzydal)\w*)/iu;
export const bezpieczny = (t: string) => !ZAKAZANE.test(t) && !SKROTY.test(t);

/** Nałóż styl autora na tekst. */
export function stylizuj(t: string, a: Autor, ton: Ton, los: Los): string {
  let out = przyimki(t);
  const r = () => los.f();
  if (!a.oficjalny) {
    out = gwara(out, a.os, r);
    out = wtracenia(out, { ...a.os, wtracenia: a.os.wtracenia.filter((w) => !/pan|trenerze|słuchaj/.test(w)) }, r);
    if (ton === "zlosc" && a.os.temperament > 0.62 && a.os.rejestr !== "elokwentny" && los.szansa(0.22)) out = los.z(MASKI) + out.charAt(0).toLowerCase() + out.slice(1);
    if (a.styl.wykrzykniki > 0.6 && /!$/.test(out) && los.szansa(0.6)) out = out.replace(/!$/, los.z(["!!", "!!!", "!!!1"]));
  }
  if (!/[\u{1F300}-\u{1FAFF}☀-➿]$/u.test(out) && los.szansa(a.styl.emoji * (a.oficjalny ? 0.5 : 0.8))) {
    const e = los.z(EMOJI[ton]); out = out + " " + (a.styl.emoji > 0.7 && los.szansa(0.4) ? e + e : e);
  }
  if (a.styl.male) out = out.charAt(0).toLowerCase() + out.slice(1).replace(/\.$/, "");
  if (a.styl.bezOgonkow) out = bezPl(out).replace(/[ąćęńóśźż]/g, (c) => ({ ą: "a", ć: "c", ę: "e", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z" } as Record<string, string>)[c] ?? c);
  if (a.styl.caps) out = out.toUpperCase();
  return maskuj(out);
}
