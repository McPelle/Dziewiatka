// Język polski — kontrola tekstów z prawdziwych karier (bot z scripts/testy-gry). Uzupełnia statyczny skaner (skaner.ts):
// tu widać teksty już złożone z danymi — różne kluby, ligi, województwa, liczby.
// Użycie (jedna kariera na proces — pamięć; ciężkie → przez flock, patrz README):
//   npx tsx scripts/jezyk-polski/kariery.ts <ziarno> <sciezkaId> <poziom> [istniejacy|wlasny] [dni=200] [--zrzut plik.txt]
// Wynik: czytelna lista na stdout + linia @@JEZYK{json}.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon } from "../../src/engine/sezon";
import type { StanGry } from "../../src/engine/types";
import { startKariery } from "../testy-gry/kariera";
import { Bot } from "../testy-gry/bot";
import type { Scenariusz } from "../testy-gry/scenariusze";
import { dopKlubu } from "../../src/engine/odmiana";
import fs from "node:fs";
import { ANGIELSKIE, ANG_WYJATKI, FORMY, PRZED_DOPELNIACZ, TERMINOLOGIA, TERMIN_OK, formaLiczby, zgodna } from "./wspolne";

const argv = process.argv.slice(2);
const iz = argv.indexOf("--zrzut"); const zrzut = iz >= 0 ? argv.splice(iz, 2)[1] : undefined;
const [zi, sciezkaId, poz, typ = "istniejacy", dniArg = "200"] = argv;
const sc: Scenariusz = { nr: 0, ziarno: Number(zi) >>> 0, woj: "", sciezkaId, poziom: Number(poz), typ: typ as Scenariusz["typ"], tryb: "kariera", klubIdx: Number(zi) % 997 };

ustawZiarno(sc.ziarno);
const log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
let s: StanGry = startKariery(sc);
const bot = new Bot(sc.ziarno);
const widziane = new Map<string, string>(); // tekst → źródło
const zbierz = (t: unknown, zr: string) => { if (typeof t === "string" && t.trim() && !widziane.has(t)) widziane.set(t, zr); };
const zbierzDzien = () => {
  for (const w of s.wiadomosci.slice(0, 20)) zbierz(w.tekst, "wiadomość");
  for (const r of (s.raportyDni ?? []).slice(0, 2)) { zbierz(r.tytul, "raport-tytuł"); for (const w of r.wpisy) zbierz(w, "raport-wpis"); }
  const k = s.konferencja; if (k) { zbierz(k.pytanie, "konferencja"); for (const o of k.opcje) zbierz(o.tekst, "konferencja-opcja"); }
  for (const a of (s.prasa ?? []).slice(0, 6) as unknown as Record<string, unknown>[]) for (const v of Object.values(a)) zbierz(v, "prasa");
  for (const a of (s.social ?? []).slice(0, 10) as unknown as Record<string, unknown>[]) for (const v of Object.values(a)) zbierz(v, "social");
};
const DNI = Number(dniArg);
for (let d = 0; d < DNI; d++) {
  try { bot.dzien(s); dalejDzien(s); } catch { /* wyjątki łapie testy-gry */ }
  zbierzDzien();
  if (s.koniecSezonu) { try { bot.koniecSezonu(s); nowySezon(s); } catch { break; } zbierzDzien(); }
}
for (const h of s.historia ?? []) for (const v of Object.values(h)) zbierz(v, "historia");

// ——— nazwy z żywego stanu ———
const nazwyKlubow = [...new Set(Object.values(s.kluby).map((k) => k.nazwa))].filter((n) => n && dopKlubu(n) !== n);
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// przyimki, po których mianownik nazwy klubu jest błędem (w, o — miejscownik; z, do, od… — dopełniacz/narzędnik)
const PRZ = "(?:z|ze|do|od|dla|u|bez|przeciwko|wobec|spod|obok|według|nad|przed|pod|w|we|przy|o)";
const reKluby: RegExp[] = [];
for (let i = 0; i < nazwyKlubow.length; i += 150) reKluby.push(new RegExp(`(?:^|[\\s(„])${PRZ}\\s+(${nazwyKlubow.slice(i, i + 150).sort((a, b) => b.length - a.length).map(esc).join("|")})(?![\\p{L}])`, "u"));
const reLiga = /(?:^|[\s(„])(?:z|ze|do|od|dla|w|we|o)\s+((?:PKO BP )?Ekstraklasa|(?:Betclic )?\d\. Liga|[IV]+ liga|Klasa (?:okręgowa|[ABC])|Liga okręgowa)\b/u;
const MESKIE_NA_A = /^(Kuba|Barnaba|Bonawentura|Kosma|Jarema|Zawisza|Sasza|Misza|Nikita|Luca|Andrea|Mustafa|Elia|Ilja|Joshua|Jona|Musa|Moussa|Saba|Bora|Kenta|Ryota|Shota|Yuta|Akira|Juma|Issa)$/;

interface Uwaga { regula: string; tekst: string; zrodlo: string; uwaga: string }
const out: Uwaga[] = [];
const dodaj = (regula: string, t: string, zr: string, uwaga: string) => out.push({ regula, tekst: t.slice(0, 260), zrodlo: zr, uwaga });

for (const [t, zr] of widziane) {
  // liczebnik + rzeczownik (wszystkie rzeczowniki z listy wspólnej)
  for (const m of t.matchAll(/(?<![\d,.:\-–/])\b(\d{1,3}(?:[  ]\d{3})*)\s+(\p{L}+)(?![\p{L}.])/gu)) {
    const n = Number(m[1].replace(/[  ]/g, "")), slowo = m[2];
    if (!FORMY.has(slowo)) continue;
    if (PRZED_DOPELNIACZ.test(t.slice(Math.max(0, (m.index ?? 0) - 24), m.index)) || /\bw wieku\s*$/.test(t.slice(0, m.index))) continue;
    if (!zgodna(n, slowo)) dodaj("liczebnik", t, zr, `„${m[0]}”`);
  }
  // orzeczenie przy liczebniku: „5 kibiców przyszli”, „2 kibice przyszło”, „5 zawodników sięgają”
  for (const m of t.matchAll(/(?<![\d,.])\b(\d+)\s+(\p{L}+)\s+(\p{Ll}+)/gu)) {
    const n = Number(m[1]), e = FORMY.get(m[2]); if (!e) continue;
    const f = formaLiczby(n), cz = m[3];
    if (f === 2 && m[2] === e.trzy[2] && /(li|ły|ją|ują|ają)$/.test(cz) && !/^(nie|dni)$/.test(cz)) dodaj("orzeczenie", t, zr, `„${m[0]}” — przy 5+ orzeczenie w lp. nijakiej („przyszło”, „sięga”)`);
    if (f === 1 && m[2] === e.trzy[1] && /ło$/.test(cz)) dodaj("orzeczenie", t, zr, `„${m[0]}” — przy 2–4 orzeczenie w lm. („przyszli”, „sięgają”)`);
  }
  // przyimek + nazwa klubu w mianowniku
  for (const re of reKluby) { const m = t.match(re); if (m) { dodaj("przyimek-klub", t, zr, `„${m[0].trim()}” → ${dopKlubu(m[1])}`); break; } }
  const ml = t.match(reLiga); if (ml) dodaj("przyimek-liga", t, zr, `„${ml[0].trim()}”`);
  // rodzaj: kobieta + czasownik męski
  for (const m of t.matchAll(/(?<![\p{L}])(\p{Lu}\p{Ll}+a)\s+(\p{Lu}[\p{L}-]*(?:ska|cka|dzka|owa|ewa|ówna))\s+(?:\p{Ll}+\s+)?(\p{Ll}+ł)(?![\p{L}])/gu)) {
    if (MESKIE_NA_A.test(m[1])) continue;
    dodaj("rodzaj", t, zr, `„${m[0]}” — kobieta, czasownik w rodzaju męskim?`);
  }
  // mała litera na początku wiadomości / tytułu
  if (/^(wiadomość|raport-tytuł)$/.test(zr) && /\s/.test(t.trim())) { const b = t.replace(/^[\p{Extended_Pictographic}️‍\s•·–—\-#]+/u, ""); if (/^\p{Ll}/u.test(b) && !/^(np\.|m\.in\.|vs)/.test(b)) dodaj("mala-litera", t, zr, "zaczyna się małą literą"); }
  // angielski, terminologia
  const a = t.match(ANGIELSKIE); if (a && !ANG_WYJATKI.test(a[1])) dodaj("angielski", t, zr, `„${a[1]}”`);
  for (const [re, zal] of TERMINOLOGIA) {
    if (TERMIN_OK.test(zal)) continue; const x = t.match(re); if (!x) continue;
    // oficjalne nazwy lig (ze sponsorem, w nawiasie: „(Keeza Liga Okręgowa (Ciechanów))”) mają własną pisownię
    if (/Liga|Klasa/.test(x[0]) && (/\([^)]*$/.test(t.slice(0, x.index)) || /\p{Lu}\p{L}+ $/u.test(t.slice(0, x.index)))) continue;
    dodaj("termin", t, zr, `„${x[0]}” → ${zal}`);
  }
  // podwójne słowo („w w”, „się się”)
  const pd = t.match(/(?<![\p{L}])(\p{Ll}{1,})\s+\1(?![\p{L}])/u); if (pd && !/^(ha|hej|no|tak|nie|gol|jeszcze|dalej|bardzo|lepiej|coraz|raz|la|na|ole|bum|hop|e|o|a|szybciej|naprzód|go|ło)$/.test(pd[1])) dodaj("powtorzenie", t, zr, `„${pd[0]}”`);
}

if (zrzut) fs.writeFileSync(zrzut, [...widziane.keys()].join("\n"));
const wg = new Map<string, Uwaga[]>(); for (const u of out) (wg.get(u.regula) ?? wg.set(u.regula, []).get(u.regula)!).push(u);
for (const [r, l] of wg) { log(`\n=== ${r} (${l.length}) ===`); for (const u of l.slice(0, 60)) log(`[${u.zrodlo}] ${u.uwaga}\n    ${u.tekst}`); }
log(`\nKariera ${sciezkaId}/${poz}/${typ}: tekstów ${widziane.size}; ${[...wg].map(([r, l]) => `${r} ${l.length}`).join(", ") || "bez uwag"}`);
log("@@JEZYK" + JSON.stringify({ sciezkaId, poziom: sc.poziom, typ, teksty: widziane.size, uwagi: out }));
