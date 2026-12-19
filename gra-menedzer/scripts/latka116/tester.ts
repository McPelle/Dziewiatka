// Tester łatki 1.16 „Grafika całej gry + stadiony 3D” (#69, #72).
//  A. Dolny pasek nawigacji (ds/pasekDolny + ds/pasekDolnyUklad): każdy podpis w całości na telefonie 320–430 px w obu
//     karierach (przed 1.16 na 360 px nie mieściły się „Transfery” i „Kalendarz”), czcionka nie mniejsza niż 8,5 px.
//  B. Belki zakładek kariery zawodnika (ui/zawodnik/belkiZakladek) — jak NaglowekZakladki menedżera, liczby z silnika.
//  C. Okna (edytory, zapis, kapitanowie, własny herb) z nagłówkiem NaglowekArkusza.
//  D. Stadiony 3D: dachy przezroczyste i rozsuwane w danych dużych aren, kształt dla klubów > 36 tys. (Real, Bayern…),
//     kolizje sceny z boiskiem (otwarty dach i deszcz z zasuniętym dachem) dla aren > 36 tys., pojemność 3D.
//     Kamera TV meczu: trybuna/dach przy kamerze nie zasłania murawy (scripts/latka116/kameraTV.ts).
//     Pełny przebieg wszystkich klubów: scripts/studio-grafiki/generatory/stadiony/kolizjeBoiska.ts (osobno, ~30 min).
//   npx tsx scripts/latka116/tester.ts [--bez-3d]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process";
import * as PU from "../../src/ui/ds/pasekDolnyUklad";
import * as MK from "../../src/ui/ds/menuKariery";
import { belkaZakladkiZawodnika, ZAKLADKI_Z_WLASNA_BELKA } from "../../src/ui/zawodnik/belkiZakladek";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika } from "../../src/engine/karieraZawodnika";
import { DUZE_STADIONY, ksztaltDuzegoStadionu } from "../../src/data/ksztaltyDuzychStadionow";
import { ksztaltRealny } from "../../src/ui/three/ksztaltTrybun";
import { kwotaSkrot } from "../../src/ui/ds/kwota";

const GRA = path.resolve(__dirname, "../..");
const czytaj = (f: string) => fs.readFileSync(path.join(GRA, f), "utf8");
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };

console.log("A. Dolny pasek nawigacji — podpisy w całości od 320 px");
const menu: Record<string, string[]> = { menedżer: MK.MENU_MENEDZERA.map((x) => x[2]), zawodnik: MK.MENU_ZAWODNIKA.map((x) => x[2]), "po karierze": MK.MENU_PO_KARIERZE.map((x) => x[2]) };
for (const szer of [320, 340, 360, 375, 390, 412, 430]) for (const [n, et] of Object.entries(menu)) {
  const uk = PU.ukladPaska(et, szer); const zle = PU.podpisyZaSzerokie(et, szer);
  ok(!zle.length && uk.czcionka >= PU.PASEK_DOLNY.czcionkaMin, `${n} ${szer} px: czcionka ${uk.czcionka} px, odstęp ${uk.paddingPola} px${zle.length ? ` — ucięte: ${zle.join(", ")}` : ""}`);
}
ok(PU.ukladPaska(menu.menedżer, 390).czcionka === PU.PASEK_DOLNY.czcionkaTelefon && PU.ukladPaska(menu.menedżer, 390).paddingPola === PU.PASEK_DOLNY.paddingPola, "390 px i szersze: układ bez zmian względem 2.0.6 (czcionka 10 px, odstęp 8 px)");
ok(PU.podpisyZaSzerokieBezDopasowania(menu.menedżer, 360).includes("Transfery") && PU.podpisyZaSzerokieBezDopasowania(menu.zawodnik, 360).includes("Kalendarz"), "kontrola miary: stały układ 2.0.6 na 360 px ucinał „Transfery” i „Kalendarz”");
for (const szer of [600, 768, 834]) for (const [n, et] of Object.entries(menu)) ok(!PU.podpisyZaSzerokie(et, szer, true).length && PU.ukladPaska(et, szer, true).czcionka === PU.PASEK_DOLNY.czcionkaTablet, `${n}, tablet ${szer} px: czcionka tabletu w całości`);
const pd = czytaj("src/ui/ds/pasekDolny.tsx");
ok(/ukladPaska\(/.test(pd) && !/numberOfLines/.test(pd) && !/ellipsizeMode/.test(pd), "komponent liczy układ z szerokości okna (web, Android, iOS) i nie ucina podpisów");

console.log("\nB. Belki zakładek kariery zawodnika");
ustawZiarno(116); let s = swiatDlaKreatora("krakow-i"); const kl = klubyStartowe(s, "amator")[0];
s = stworzKariereZawodnika(s, { imie: "Jan", nazwisko: "Pasek", dataUr: "12.04.2008", pozS: "NAP", noga: "lewa", wzrost: 178, start: "amator", klubId: kl.klubId });
const zakladki = [...new Set<string>([...MK.MENU_ZAWODNIKA.map((x) => x[0]), ...MK.DZIALY_ZAWODNIKA.map((d) => d.key), ...MK.MENU_PO_KARIERZE.map((x) => x[0])])] as MK.ZakZawodnika[];
for (const zak of zakladki) {
  let b: ReturnType<typeof belkaZakladkiZawodnika> = null, blad = "";
  try { b = belkaZakladkiZawodnika(s, zak); } catch (e) { blad = String(e).slice(0, 120); }
  if (ZAKLADKI_Z_WLASNA_BELKA.includes(zak)) { ok(!b && !blad, `${zak}: wspólny ekran menedżera z własną belką`); continue; }
  ok(!!b && !blad && !!b.tytul && b.statystyki.length <= 4 && b.statystyki.every((x) => x.v !== "" && !/NaN|undefined|null/.test(String(x.v))), `${zak}: ${b ? `${b.nadtytul} / ${b.tytul} / ${b.statystyki.map((x) => `${x.e} ${x.v}`).join(", ")}` : blad || "brak belki"}`);
}
ok(kwotaSkrot(6030000) === "6,03 mln zł" && kwotaSkrot(-12000) === "−12 tys. zł" && czytaj("src/ui/ds/ekrany.tsx").includes('from "./kwota"'), "kwotaSkrot w jednym miejscu (ds/kwota), ds/ekrany ją re-eksportuje");

console.log("\nC. Nagłówki okien z systemu wizualnego");
/** Otwarcie <ArkuszEkranu …> (atrybuty do pierwszego „>” poza wyrażeniami {…}) z onZamknij (i opcjonalnym fragmentem). */
function arkuszZZamknieciem(t: string, musi = ""): boolean {
  for (let i = t.indexOf("<ArkuszEkranu"); i >= 0; i = t.indexOf("<ArkuszEkranu", i + 1)) {
    let g = 0, j = i;
    for (; j < t.length; j++) { const c = t[j]; if (c === "{") g++; else if (c === "}") g--; else if (c === ">" && g === 0) break; }
    const otw = t.slice(i, j);
    if (/\bonZamknij=/.test(otw) && !/\bnaglowek=/.test(otw) && (!musi || otw.includes(musi))) return true;
  }
  return false;
}
for (const f of ["src/ui/EdytorZawodnika.tsx", "src/ui/ZapiszGre.tsx", "src/ui/KapitanowieWybor.tsx", "src/ui/EdytorKlubu.tsx", "src/ui/herbWlasny/PanelHerbuWlasnego.tsx", "src/ui/KartaDnia.tsx", "src/ui/wizerunek/EdytorKadru.tsx"]) {
  // 2.1.6 (P10, ds/arkusz): okna przeszły na wspólny ArkuszEkranu, który sam rysuje NaglowekArkusza z ✕ (onZamknij) —
  // akceptujemy oba zapisy (bezpośredni NaglowekArkusza albo ArkuszEkranu z onZamknij); gołego st.tytul nadal być nie może.
  const t = czytaj(f); ok((/<NaglowekArkusza\b[^>]*onZamknij=/.test(t) || arkuszZZamknieciem(t)) && !/style=\{st\.tytul\}>/.test(t), `${path.basename(f)}: NaglowekArkusza z zamknięciem (bezpośrednio albo przez ArkuszEkranu)`);
}
ok(/<NaglowekArkusza\b[^>]*nadtytul="Stałe fragmenty gry"[^>]*onZamknij=/.test(czytaj("src/ui/Sklad.tsx")) || arkuszZZamknieciem(czytaj("src/ui/Sklad.tsx"), 'nadtytul="Stałe fragmenty gry"'), "Skład: okno wykonawcy stałych fragmentów z NaglowekArkusza (bezpośrednio albo przez ArkuszEkranu)");
ok(/<KartaWyboru\b/.test(czytaj("src/ui/PucharEkran.tsx")), "Puchary: wejście do pucharów europejskich jako KartaWyboru");
ok(/<NaglowekZakladki\b/.test(czytaj("src/ui/TuraHotseat.tsx")) && /<TytulSekcji\b/.test(czytaj("src/ui/TuraHotseat.tsx")) && /<Przycisk\b/.test(czytaj("src/ui/TuraHotseat.tsx")) && !/st\.przycisk\b/.test(czytaj("src/ui/TuraHotseat.tsx")), "gra wieloosobowa (TuraHotseat): belka NaglowekZakladki z liczbami tury, TytulSekcji, Przycisk z ds");
ok(/<NaglowekArkusza\b/.test(czytaj("src/ui/TreningNaZywo.tsx")) && !/st\.naglowek/.test(czytaj("src/ui/TreningNaZywo.tsx")) && !/🏋 TRENING ·/.test(czytaj("src/ui/TreningNaZywo.tsx")), "trening na żywo: nagłówek NaglowekArkusza (✕ 44 px), sekcje TytulSekcji");
ok(/<KartaWyboru\b/.test(czytaj("src/ui/PrzegladLig.tsx")) && /<TytulSekcji\b/.test(czytaj("src/ui/PrzegladLig.tsx")) && !/st\.naglowek/.test(czytaj("src/ui/PrzegladLig.tsx")), "przegląd lig: wiersze lig i klubów jako KartaWyboru, grupy z TytulSekcji, podgląd klubu z NaglowekZakladki");
{ // audyt: ekrany z gołym tytułem (st.tytul) — dozwolone tylko nazwiska/nazwy w karcie-bohaterze i tablice wyników (lista zamknięta)
  const DOZW = new Set(["Pulpit.tsx", "MeczSwiata3D.tsx", "PucharEkran.tsx", "EkranReprezentacji.tsx", "TuraHotseat.tsx", "Transfery.tsx", "KarieraTrenera.tsx", "EuropejskiePuchary.tsx", "EdytorZawodnika.tsx", "ZakladkiTreningu.tsx", "SklepKibica.tsx", "WierszKadrowicza.tsx", "KartaWychowanka.tsx", "WidokKlubu.tsx", "SzybkiMeczReprezentacji.tsx", "ProfilZawodnika.tsx", "ProfilTrenera.tsx", "Prezentacja.tsx", "KalendarzMiesiac.tsx",
    // wyjątek tymczasowy (regresja 2.1.11): okno skanera twarzy (1.17.1) ma własny wiersz tytułu z ✕ zamiast NaglowekArkusza —
    // zgłoszone do poprawy w UI (scripts/regresja/MAPA.md, „Otwarte”); po przejściu na NaglowekArkusza usunąć z listy.
    "SkanerTwarzy.tsx"]);
  const pl = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? pl(path.join(d, e.name)) : /\.tsx$/.test(e.name) ? [path.join(d, e.name)] : []));
  const nowe = [...pl(path.join(GRA, "src/ui")), path.join(GRA, "App.tsx")].filter((f) => /style=\{\[?st\.tytul/.test(fs.readFileSync(f, "utf8")) && !DOZW.has(path.basename(f))).map((f) => path.relative(GRA, f));
  ok(!nowe.length, `audyt ds: brak nowych ekranów z gołym nagłówkiem st.tytul (lista zamknięta: ${DOZW.size} — nazwy w kartach-bohaterach)${nowe.length ? ` — nowe: ${nowe.join(", ")}` : ""}`);
}

console.log("\nD. Stadiony 3D — dachy, duże areny, kolizje");
{
  const { mrozDachu } = require("../../src/ui/three/dachMroz") as typeof import("../../src/ui/three/dachMroz");
  ok(mrozDachu(-3, null) && !mrozDachu(4, { kod: "mroz", temp: -5 }) && mrozDachu(undefined, { kod: "mroz" }) && mrozDachu(undefined, { temp: -1 }) && !mrozDachu(undefined, { temp: 6 }) && !mrozDachu(undefined, null), "mróz dla dachu rozsuwanego: plan pogody TV, a bez niego pogoda meczu (kod „mroz” / ≤ 0 °C)");
  ok(/mroz: mrozDachu\(pogPlan\?\.temp, m\.realizm\?\.pogoda\)/.test(czytaj("src/ui/three/Mecz3D.tsx")), "Mecz3D przekazuje mróz do dachu rozsuwanego także bez obrazu TV");
  ok(/klinKameryTV\(stad\.otoczenie/.test(czytaj("src/ui/three/Mecz3D.tsx")) && /klinTV\?\.ustaw\(tryb === "tv" \|\| tryb === "auto" \? cam\.position : null\)/.test(czytaj("src/ui/three/Mecz3D.tsx")) && /localClippingEnabled = true/.test(czytaj("src/ui/three/Mecz3D.tsx")), "Mecz3D: klin kamery TV tylko w ujęciu TV (inne kamery widzą pełne otoczenie)");
}
const nar = ksztaltDuzegoStadionu("PGE Narodowy"), rm = ksztaltDuzegoStadionu("Estadio Santiago Bernabéu"), al = ksztaltDuzegoStadionu("Allianz Arena");
ok(!!nar?.dachRozsuwany && !!rm?.dachRozsuwany && !al?.dachRozsuwany, "dach rozsuwany: Narodowy i Bernabéu tak, Allianz Arena nie");
ok((nar?.dachPrzezr ?? 0) >= 0.5 && (al?.dachPrzezr ?? 0) >= 0.6 && DUZE_STADIONY.every((d) => !Object.values(d.ksztalt.trybuny).some((t) => t?.dach) || ((d.ksztalt.dachPrzezr ?? 0) > 0 && (d.ksztalt.dachPrzezr ?? 0) < 1)), `dach przezroczysty od boiska w każdej zadaszonej arenie (${DUZE_STADIONY.length} aren)`);
for (const [nazwa, stadion, poj] of [["Real Madryt", "Estadio Santiago Bernabéu", 83186], ["Bayern Monachium", "Allianz Arena", 75024], ["Legia Warszawa", "Stadion Wojska Polskiego", 31103]] as const) {
  const k = ksztaltRealny({ nazwa, pojemnosc: poj, stadion }); ok(!!k, `${nazwa} (${poj} miejsc): kształt prawdziwego stadionu`);
}
if (!process.argv.includes("--bez-3d")) {
  const K = path.join(GRA, "scripts/studio-grafiki/generatory/stadiony");
  const uruchom = (plik: string, args: string[]) => { const r = spawnSync("npx", ["tsx", path.join(K, plik), ...args], { cwd: GRA, encoding: "utf8", timeout: 1_200_000 }); return { kod: r.status, wyj: `${r.stdout}\n${r.stderr}` }; };
  for (const tryb of [[], ["--deszcz"]]) {
    const r = uruchom("kolizjeBoiska.ts", ["--duze", ...tryb]);
    const lin = r.wyj.split("\n").find((l) => l.startsWith("KOLIZJE BOISKA")) ?? r.wyj.slice(-300);
    ok(r.kod === 0 && /z kolizjami: 0/.test(lin), `kolizje z boiskiem, areny > 36 tys.${tryb.length ? " (deszcz, dach zasunięty)" : " (dach otwarty)"}: ${lin.trim()}`);
  }
  const p = uruchom("pojemnosc3d.ts", []);
  const lp = p.wyj.split("\n").filter((l) => /^kluby gry > 36 tys\.|^POJEMNOŚĆ 3D/.test(l)).join(" · ");
  ok(p.kod === 0 && /poza ±15%: 0/.test(lp) && /z błędem: 0/.test(lp), `pojemność 3D: ${lp}`);
  const kt = spawnSync("npx", ["tsx", path.join(GRA, "scripts/latka116/kameraTV.ts")], { cwd: GRA, encoding: "utf8", timeout: 600_000 });
  const lk = `${kt.stdout}`.split("\n").find((l) => l.startsWith("KAMERA TV")) ?? `${kt.stderr}`.slice(-200);
  ok(kt.status === 0, `kamera TV meczu: trybuna, dach i otoczenie (drzewa, domy) przy kamerze nie zasłaniają murawy (małe i duże obiekty): ${lk}`);
  const kk = spawnSync("npx", ["tsx", path.join(GRA, "scripts/latka116/kameraTV.ts"), "--bez-klina", "Wigry Suwałki:2910"], { cwd: GRA, encoding: "utf8", timeout: 600_000 });
  ok(kk.status === 1 && /z otoczeniem w kadrze: 1/.test(kk.stdout), "kontrola: bez klina kamery TV drzewa za schowaną trybuną Wigier wchodzą w kadr (miara działa)");
  const ks = spawnSync("npx", ["tsx", path.join(GRA, "scripts/latka116/kameraTV.ts"), "--wszystkie", "--co", "10"], { cwd: GRA, encoding: "utf8", timeout: 1_200_000 });
  const lks = `${ks.stdout}`.split("\n").find((l) => l.startsWith("KAMERA TV")) ?? `${ks.stderr}`.slice(-200);
  ok(ks.status === 0, `szybki skan kamery TV (co 10. klub gry + areny UEFA; pełny: kameraTV.ts --wszystkie): ${lks}`);
  const o = uruchom("kolizjeOtoczenia.ts", []);
  const lo = o.wyj.split("\n").find((l) => l.startsWith("klubów z OSM")) ?? "";
  ok(/z kolizjami na murawie: 0/.test(lo), `otoczenie (budynki, boiska kompleksu, drzewa…) poza murawą: ${lo}`);
}

{ const co = czytaj("docs/CO_NOWEGO_116.txt"); ok(co.split("\n").filter(Boolean).length >= 10 && !/https?:|źródł|regulamin|uchwał|IFAB|art\.|podręcznik/i.test(co), "docs/CO_NOWEGO_116.txt — linie dla gracza bez źródeł"); }
if (bledy.length) { console.log(`\nBŁĘDY: ${bledy.length}`); for (const b of bledy) console.log(` • ${b}`); process.exit(1); }
console.log("\nOK — łatka 1.16");
