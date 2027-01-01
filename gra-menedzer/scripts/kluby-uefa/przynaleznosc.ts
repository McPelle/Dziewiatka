// Przynależność zawodników klubów UEFA ustalona ze źródeł, które już są w danych (historia.ts — Wikidane, szczegoly.ts — uwagi kadr en.wikipedii): kto jest tylko wypożyczony
// i skąd, w której z dwóch kadr zawodnik ma zostać, pod jakimi nazwami klub występuje w karierach. Zapis: npx tsx scripts/kluby-uefa/przynaleznosc.ts --zapisz ; bez --zapisz porównuje z plikiem.
import "../testy-gry/srodowisko"; import { readFileSync, writeFileSync } from "node:fs";
import { KADRY } from "../../src/data/kluby-europejskie/kadry"; import { HISTORIA } from "../../src/data/kluby-europejskie/historia"; import { SZCZEGOLY } from "../../src/data/kluby-europejskie/szczegoly";
import { KLUBY_BAZA } from "../../src/data/kluby-europejskie/baza"; import { KLUBY_RYNKU_UEFA } from "../../src/data/kluby-europejskie/rynek"; import { normNazwyKlubu as norm } from "../../src/engine/klubyEuropejskieRealne/gosc";
export const ROK_DANYCH = 2026;
const REZERWY = /(^|[\s-])(ii|iii|b|c|2|3|u-?\d\d|castilla|primavera|jong|youth|junior\w*|academy|reserves?|next gen|juvenil|jugend|amateure|nxt)([\s).]|$)/i;
type Wpis = [string, number, number, number, number, 1?];
export function policz() {
  const nazwyBaz = new Map<string, Set<string>>(), wlasciciel = new Map<string, string>(); for (const k of KLUBY_BAZA) nazwyBaz.set(k[0], new Set([k[1], k[2]])); for (const k of KLUBY_RYNKU_UEFA) (nazwyBaz.get(k[0]) ?? nazwyBaz.set(k[0], new Set()).get(k[0])!).add(k[1]);
  for (const [id, n] of nazwyBaz) for (const x of n) if (!wlasciciel.has(norm(x))) wlasciciel.set(norm(x), id);
  const hist = (k: string, w: readonly unknown[]) => (HISTORIA[`${k}|${w[1]}|${w[2]}`]?.h ?? []) as Wpis[];
  // nazwa klubu w karierach: ta, którą ma jako obecny klub co najmniej trzech i 12% zawodników kadry (bez rezerw i bez nazw innych klubów)
  const NAZWY: Record<string, string[]> = {}; for (const k of Object.keys(KADRY)) { const ile = new Map<string, number>(); for (const w of KADRY[k]) for (const n of new Set(hist(k, w).filter((x) => !x[2] && !x[5]).map((x) => x[0]))) ile.set(n, (ile.get(n) ?? 0) + 1);
    const znane = new Set([...(nazwyBaz.get(k) ?? [])].map(norm)), l = [...ile].filter(([n, c]) => c >= 3 && c >= KADRY[k].length * 0.12 && !REZERWY.test(n) && !znane.has(norm(n)) && (wlasciciel.get(norm(n)) ?? k) === k).map(([n]) => n).sort(); for (const n of l) if (!wlasciciel.has(norm(n))) wlasciciel.set(norm(n), k); if (l.length) NAZWY[k] = l; }
  const nalezy = (n: string, k: string) => { const x = norm(n); return [...(nazwyBaz.get(k) ?? []), ...(NAZWY[k] ?? [])].some((y) => norm(y) === x); };
  const tu = (k: string, h: Wpis[]) => h.filter((x) => nalezy(x[0], k) && (!x[2] || x[2] >= ROK_DANYCH)).sort((a, b) => b[1] - a[1] || +!b[2] - +!a[2] || (b[5] ?? 0) - (a[5] ?? 0))[0];
  const gdzie = new Map<string, string[]>(); for (const k of Object.keys(KADRY)) for (const w of KADRY[k]) if (w[2]) { const q = `${w[1]}|${w[2]}|${w[0]}`; (gdzie.get(q) ?? gdzie.set(q, []).get(q)!).push(k); }
  const W_INNEJ: Record<string, string> = {}, WYP: Record<string, [string, string?]> = {}, nazwaGry = (k: string) => KLUBY_RYNKU_UEFA.find((x) => x[0] === k)?.[1] ?? KLUBY_BAZA.find((x) => x[0] === k)?.[1] ?? k;
  for (const [q, l] of gdzie) { const [nazwisko, data] = q.split("|"), klucz = (k: string) => `${k}|${nazwisko}|${data}`, h = l.map((k) => hist(k, [0, nazwisko, data])).sort((a, b) => b.length - a.length)[0], uw = (k: string) => SZCZEGOLY[k]?.uwagiKadry?.[`${nazwisko}|${data}`]?.wypozyczonyZ;
    let gra = l[0], w = tu(gra, h); if (l.length > 1) for (const k of l.slice(1)) { const e = tu(k, h); if ((uw(k) && !uw(gra)) || (!uw(gra) && e && (!w || e[1] > w[1] || (e[1] === w[1] && (+!e[2] > +!w[2] || (!!e[5] && !w[5] && !e[2] === !w[2])))))) { gra = k; w = e; } }
    for (const k of l) if (k !== gra) W_INNEJ[klucz(k)] = gra;
    const mac = h.filter((x) => !x[2] && !x[5] && !nalezy(x[0], gra)).sort((a, b) => b[1] - a[1])[0], z = uw(gra) ?? (w?.[5] ? mac?.[0] ?? (l.length > 1 ? nazwaGry(l.find((k) => k !== gra)!) : undefined) : undefined);
    if (z || w?.[5]) { const zId = z ? wlasciciel.get(norm(z)) : undefined; WYP[klucz(gra)] = zId && zId !== gra ? [nazwaGry(zId), zId] : z ? [z] : [""]; } }
  const srt = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1))); return { NAZWY: srt(NAZWY), W_INNEJ: srt(W_INNEJ), WYP: srt(WYP) };
}
export function tekstPliku(): string { const { NAZWY, W_INNEJ, WYP } = policz(), wiersze = (o: Record<string, unknown>) => Object.entries(o).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join("\n");
  return `// WYGENEROWANE: scripts/kluby-uefa/przynaleznosc.ts --zapisz — nie edytować ręcznie. Źródła: te same co kadry.ts i historia.ts (Wikidane, en.wikipedia). Klucz: „id klubu|nazwisko|data ur.”.
/** nazwy, pod którymi klub występuje w karierach zawodników (historia.ts), a których nie ma w baza.ts */
export const NAZWY_W_KARIERACH: Record<string, string[]> = {\n${wiersze(NAZWY)}\n};
/** zawodnik zapisany w dwóch kadrach: tutaj już nie gra, jest w kadrze podanego klubu */
export const W_INNEJ_KADRZE: Record<string, string> = {\n${wiersze(W_INNEJ)}\n};
/** gra w tym klubie na wypożyczeniu: [klub macierzysty ("" — źródło go nie podaje), jego id, gdy jest w danych] */
export const WYPOZYCZENI: Record<string, [string, string?]> = {\n${wiersze(WYP)}\n};\n`; }
const PLIK = new URL("../../src/data/kluby-europejskie/przynaleznosc.ts", import.meta.url);
if (/przynaleznosc\.ts$/.test(process.argv[1] ?? "")) { const t = tekstPliku(); if (process.argv.includes("--zapisz")) { writeFileSync(PLIK, t); const p = policz(); console.log("nazwy", Object.keys(p.NAZWY).length, "w innej kadrze", Object.keys(p.W_INNEJ).length, "wypożyczeni", Object.keys(p.WYP).length, "bez klubu macierzystego", Object.values(p.WYP).filter((x) => !x[0]).length); } else { const ok = readFileSync(PLIK, "utf8") === t; console.log(ok ? "✓ przynaleznosc.ts zgodny ze źródłami" : "✗ przynaleznosc.ts nieaktualny: uruchom z --zapisz"); process.exit(ok ? 0 : 1); } }
