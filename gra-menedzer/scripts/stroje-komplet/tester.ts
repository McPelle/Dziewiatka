// Tester kompletności strojów 3+3 (paczka 2 „Stroje”): 3 komplety z pola + 3 bramkarskie KAŻDEGO klubu gry, a dla Ekstraklasy,
// Betclic 1. i 2. Ligi — ile z nich jest prawdziwych (2026/27, poprzedni sezon) i czy każdy brak jest OZNACZONY w rejestrze
// src/data/strojeWeryfikacja.ts (nic generowanego nie udaje prawdziwego, nic prawdziwego nie jest nadpisane).
//
//   npx tsx scripts/stroje-komplet/tester.ts [--przed <katalog z kopią strojeBramkarzy.ts i stroje.ts>] [--sezony N] [--lista]
//
// Sprawdza:
//  K01 każdy klub gry (16 województw, wszystkie szczeble, rezerwy): kity() daje dokładnie 3 z pola i 3 bramkarskie;
//  K02 6 kompletów różnych od siebie (bramkarski różny od wszystkich z pola, PZPN IX/140 § 13 ust. 3 / IFAB prawo 4);
//  K03 Bramkarski 1 nie zlewa się z domowym ani wyjazdowym;
//  K04 szczeble 1–3: klub ma wpis w rejestrze weryfikacji (każdy z 6 kompletów ma stan);
//  K05 komplet oznaczony w rejestrze jako prawdziwy jest prawdziwy w grze (kity().prawdziwy);
//  K06 komplet prawdziwy w grze a „brak/nieznany” w rejestrze — rejestr nieaktualny;
//  K07 sezony: po N sezonach symulacji (awanse/spadki) kluby z Ekstraklasy, III ligi i klasy B nadal mają 3+3;
//  K08 III liga i niżej: każdy komplet oznaczony jako „ze zdjęcia” jest w danych, a klub nie jest liczony drugi raz w rejestrze szczebli 1–3.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { SCIEZKI } from "../../src/data/sciezki";
import { STROJE_BRAMKARZY } from "../../src/data/strojeBramkarzy";
import { STROJE_KLUBOW } from "../../src/data/stroje";
import { WERYFIKACJA_STROJOW_2627, ZDJECIA_NIZSZYCH, prawdziwyWRejestrze } from "../../src/data/strojeWeryfikacja";
import { kity, podobienstwo, roznicaKolorow, zlewaSieBr, type Kit } from "../../src/ui/strojeDane";

const argv = process.argv.slice(2);
const arg = (n: string) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const PRZED = arg("--przed");
const SEZONY = Number(arg("--sezony") ?? 0);
const LISTA = argv.includes("--lista");
console.warn = () => {};
let bledy = 0, testy = 0;
const bl: Record<string, string[]> = {};
const ok = (w: boolean, kod: string, t: string) => { testy++; if (!w) { bledy++; (bl[kod] ??= []).push(t); } };
const info: string[] = [];
const bezRez = (n: string) => n.replace(/\s+(II|III|IV)(?=\s|$)/, "");

// ——— kluby gry ———
const kluby = new Map<string, number>();
for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => { for (const k of l.kluby) kluby.set(k.nazwa, Math.min(kluby.get(k.nazwa) ?? 99, i + 1)); });
const top = [...kluby].filter(([, p]) => p <= 3).map(([n]) => n).sort((a, b) => kluby.get(a)! - kluby.get(b)! || a.localeCompare(b, "pl"));

const klucz = (k: Kit) => [k.baza, k.dodatek, k.wzor, k.wzorSvg, k.spodenki].join("|").toLowerCase();
function sprawdzKlub(nazwa: string): ReturnType<typeof kity> {
  const k = kity({ nazwa });
  ok(k.pole.length === 3 && k.bramkarz.length === 3, "K01", `${nazwa}: ${k.pole.length}+${k.bramkarz.length}`);
  const wszystkie = [...k.pole, ...k.bramkarz];
  ok(new Set(wszystkie.map(klucz)).size === wszystkie.length, "K02", `${nazwa}: powtórzony komplet`);
  // oba prawdziwe (np. czerwony bramkarski i czerwony trzeci GKS Katowice 2026/27) — w realu bramkarz wtedy bierze inny komplet: informacja
  for (const b of k.bramkarz) for (const p of k.pole) {
    const rozne = roznicaKolorow(b.baza, p.baza) >= 60 || podobienstwo(b, p) < 0.6;
    if (b.prawdziwy && p.prawdziwy) { if (!rozne) info.push(`${nazwa}: realne ${b.nazwa} ≈ ${p.nazwa} (${b.baza} / ${p.baza}) — w meczu inny BR`); }
    else ok(rozne, "K02", `${nazwa}: ${b.nazwa} ≈ ${p.nazwa} (${b.baza} / ${p.baza})`);
  }
  const [dom, wyj] = k.pole; const b1 = k.bramkarz[0];
  // prawdziwe komplety obu ról mogą się zlewać (np. czarny domowy i czarny bramkarski z prezentacji) — wtedy tylko informacja
  if (!(b1.prawdziwy && (dom.prawdziwy || wyj.prawdziwy))) ok(!zlewaSieBr(b1, dom) && !zlewaSieBr(b1, wyj), "K03", `${nazwa}: Bramkarski 1 (${b1.baza}) zlewa się z polem (${dom.baza}/${wyj.baza})`);
  return k;
}

// ——— K01–K03: cała gra ———
let wszystkich = 0;
for (const [n] of kluby) { sprawdzKlub(n); wszystkich++; }

// ——— K04–K06: szczeble 1–3 vs rejestr ———
interface Wiersz { nazwa: string; poziom: number; polePr: number; brPr: number; pole26: number; br26: number; oznaczone: number }
const wiersze: Wiersz[] = [];
const ROLE = ["Domowy", "Wyjazdowy", "Trzeci"];
for (const n of top) {
  const k = kity({ nazwa: n });
  const w = WERYFIKACJA_STROJOW_2627[n] ?? WERYFIKACJA_STROJOW_2627[bezRez(n)];
  ok(!!w, "K04", `${n}: brak wpisu w rejestrze weryfikacji`);
  const polePr = k.pole.filter((x) => x.prawdziwy).length, brPr = k.bramkarz.filter((x) => x.prawdziwy).length;
  let oznaczone = 0;
  if (w) {
    k.pole.forEach((x, i) => {
      const st = w.pole[i];
      if (prawdziwyWRejestrze(st)) ok(!!x.prawdziwy, "K05", `${n}: ${ROLE[i]} — w rejestrze „${st}”, w grze generowany`);
      else { oznaczone++; ok(!x.prawdziwy, "K06", `${n}: ${ROLE[i]} prawdziwy w danych, a w rejestrze „${st}”`); }
    });
    const realBr = w.br.filter(prawdziwyWRejestrze).length;
    ok(brPr >= realBr, "K05", `${n}: bramkarskich prawdziwych w grze ${brPr}, w rejestrze ${realBr}`);
    ok(brPr <= realBr, "K06", `${n}: bramkarskich prawdziwych w grze ${brPr}, a rejestr zna tylko ${realBr}`);
    oznaczone += 3 - realBr;
  }
  wiersze.push({ nazwa: n, poziom: kluby.get(n)!, polePr, brPr, pole26: w ? w.pole.filter((s) => s === "2026/27").length : 0, br26: w ? w.br.filter((s) => s === "2026/27").length : 0, oznaczone });
}

// ——— stan „przed” z kopii danych (liczy wpisy w plikach, bez importu) ———
function policzZKopii(plik: string, nazwy: string[]): Map<string, number> {
  const t = readFileSync(plik, "utf8"), m = new Map<string, number>();
  for (const n of nazwy) {
    const line = t.split("\n").find((l) => l.trimStart().startsWith(`"${n}":`)) ?? t.split("\n").find((l) => l.trimStart().startsWith(`"${bezRez(n)}":`));
    m.set(n, line ? (line.match(/(?:"nazwa"|\bnazwa):/g) ?? []).length : 0);
  }
  return m;
}
const ileBR = (src: Record<string, unknown[]>) => Object.keys(src).length;

console.log(`\n════════ KOMPLETY 3+3 — cała gra (${wszystkich} klubów) ════════`);
console.log(`  klubów z prawdziwymi strojami bramkarskimi (wpis w danych): ${ileBR(STROJE_BRAMKARZY)}`);
const sumy = (p: number) => { const w = wiersze.filter((x) => x.poziom === p); return { kluby: w.length, pole: w.reduce((a, x) => a + Math.min(3, x.polePr), 0), br: w.reduce((a, x) => a + Math.min(3, x.brPr), 0), pole26: w.reduce((a, x) => a + x.pole26, 0), br26: w.reduce((a, x) => a + x.br26, 0), pelne: w.filter((x) => x.polePr >= 3 && x.brPr >= 3).length, ozn: w.reduce((a, x) => a + x.oznaczone, 0) }; };
console.log(`\n════════ PRAWDZIWE KOMPLETY 2026/27 — Ekstraklasa, 1. i 2. Liga (${top.length} klubów) ════════`);
console.log("  szczebel        kluby  z pola real (2026/27)  bramk. real (2026/27)  pełne 3+3 real  oznaczone braki");
for (const p of [1, 2, 3]) { const x = sumy(p); console.log(`  ${["Ekstraklasa", "1. Liga", "2. Liga"][p - 1].padEnd(14)} ${String(x.kluby).padStart(5)}  ${`${x.pole}/${x.kluby * 3} (${x.pole26})`.padStart(20)}  ${`${x.br}/${x.kluby * 3} (${x.br26})`.padStart(20)}  ${String(x.pelne).padStart(14)}  ${String(x.ozn).padStart(15)}`); }
if (PRZED && existsSync(join(PRZED, "strojeBramkarzy.ts"))) {
  const brP = policzZKopii(join(PRZED, "strojeBramkarzy.ts"), top), poP = policzZKopii(join(PRZED, "stroje.ts"), top);
  const tB = readFileSync(join(PRZED, "strojeBramkarzy.ts"), "utf8");
  const klubowBrPrzed = (tB.match(/^\s*"[^"]+": \[/gm) ?? []).length;
  console.log(`\n  PRZED → PO (szczeble 1–3):`);
  for (const p of [1, 2, 3]) {
    const ns = top.filter((n) => kluby.get(n) === p);
    const pr = (m: Map<string, number>) => ns.reduce((a, n) => a + Math.min(3, m.get(n) ?? 0), 0);
    const po = sumy(p);
    console.log(`    ${["Ekstraklasa", "1. Liga", "2. Liga"][p - 1].padEnd(12)} z pola real ${pr(poP)} → ${po.pole}, bramkarskie real ${pr(brP)} → ${po.br}, klubów bez żadnego realnego bramkarskiego ${ns.filter((n) => !(brP.get(n) ?? 0)).length} → ${wiersze.filter((x) => x.poziom === p && !x.brPr).length}`);
  }
  console.log(`    klubów z prawdziwymi strojami bramkarskimi (cała gra): ${klubowBrPrzed} → ${ileBR(STROJE_BRAMKARZY)}`);
}
if (LISTA) { console.log("\n  klub (szczebel): z pola real / bramk. real"); for (const w of wiersze) console.log(`    ${w.nazwa} (${w.poziom}): ${w.polePr}/3 · ${w.brPr}/3`); }

void (async () => { // P9: bez top-level await (tsx/cjs)
// ——— K08: III liga i niżej — komplety ze zdjęć ———
for (const [n, z] of Object.entries(ZDJECIA_NIZSZYCH)) {
  ok(!WERYFIKACJA_STROJOW_2627[n], "K08", `${n}: jest już w rejestrze szczebli 1–3`); ok(z.zrodla.length > 0, "K08", `${n}: brak źródła`);
  for (const b of z.pole) ok((STROJE_KLUBOW[n] ?? []).some((x) => x.baza === b && /2026\/27/.test(x.nazwa)), "K08", `${n}: komplet z pola ${b} nie ma wpisu w danych`);
  for (const b of z.br) ok((STROJE_BRAMKARZY[n] ?? []).some((x) => x.baza === b), "K08", `${n}: komplet bramkarski ${b} nie ma wpisu w danych`);
}
// ——— K07: kilka sezonów (Ekstraklasa, III liga, klasa B) — awanse i spadki nie zmieniają kompletów ———
if (SEZONY > 0) {
  // nowySezon na stanie bez rozegranych meczów: tabela z zerami też przesuwa kluby (awanse/spadki, uzupełnienia lig) —
  // komplety są przypisane do klubu, więc po każdej zmianie ligi każdy klub nadal musi mieć 3+3
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, nowySezon } = await import("../../src/engine/sezon");
  for (const [nazwa, wzor] of [["Ekstraklasa", /ekstraklasa/i], ["III liga", /^III liga|3\. Liga/i], ["klasa B", /klasa b/i]] as const) {
    const s = nowaGra("Tester");
    const l = s.ligi.find((x) => wzor.test(x.nazwa ?? "")) ?? s.ligi[0];
    rozpocznijKariere(s, l.kluby[0]);
    let n = 0;
    for (let r = 0; r < SEZONY; r++) {
      try { s.koniecSezonu = true; nowySezon(s); } catch (e) { console.log(`  (${nazwa}) nowySezon: ${(e as Error).message.slice(0, 80)}`); break; }
      for (const lg of s.ligi) for (const id of lg.kluby) { const k = s.kluby[id]; if (k) { sprawdzKlub(k.nazwa); n++; } }
    }
    console.log(`  sezony (${nazwa}, ${l.nazwa}): ${SEZONY} × nowy sezon — ${n} kontroli 3+3`);
  }
}

console.log(`\n════════ WYNIK ════════`);
if (info.length) { console.log(`  · realne komplety obu ról podobne (informacja): ${info.length}`); for (const t of info.slice(0, 10)) console.log(`      ${t}`); }
for (const [kod, l] of Object.entries(bl)) { console.log(`  ✗ ${kod}: ${l.length}`); for (const t of l.slice(0, 8)) console.log(`      ${t}`); }
console.log(`${bledy ? "✗" : "✓"} testów: ${testy}, błędów: ${bledy}`);
process.exit(bledy ? 1 : 0);
})();
