// Tester poprawek po przeglądzie zrzutów (logika, nie piksele):
//  1. Śnieg na boisku (1.11.3): pokrywa śniegu ⊇ płyta i pas do band dla każdego wymiaru boiska (90–120 × 45–90 m, z bieżnią
//     i bez); przy opadzie brak ostrego cienia trybuny (szary pas „bez śniegu”) — swiatla() i oświetlenie TV.
//  2. Czapka zimowa (1.12): barwy klubu, otok w barwie korpusu / ciemniejszy, prążek, mały pompon w barwie dodatkowej albo bez;
//     NIGDY czerwony korpus + biały otok + biały pompon (wszystkie kluby z danych, ubiór sztabu i strój formalny).
//  3b. Mecz z oczu zawodnika (2.0.3): kolor szansy decyzji zależy od wartości (strzał i karny — względem typowej skuteczności),
//     nie od motywu klubu.
//  4. Pasek zakładek: przy braku miejsca pasek przewijany z PEŁNYMI nazwami, aktywna zakładka przewija się do widoku.
//  5. Herb: ponowienia z narastającym odstępem (1/3/10/30 s), wznowienie po powrocie aplikacji / sieci, cień tarczy w czasie
//     oczekiwania; herb generowany tylko bez oryginału w danych.
//   npx tsx scripts/poprawki-zrzutow/tester.ts
import fs from "node:fs"; import path from "node:path";
import { prostokatPokrywy, zawiera, swiatloOpadu, ODSTEP_BAND } from "../../src/ui/three/pokrywaSniegu";
import { wzorCzapkiZimowej, czapkaSwiateczna, czerwony, bialy, jasnoscKoloru, odcien } from "../../src/engine/generatorUbioru/czapkaZimowa";
import { kolorSztabu, ubiorSztabu, regulaminLawki, rozgrywkiLawki, ustawPreferencjeStrojuTrenera } from "../../src/engine/generatorUbioru";
import { POMPONY } from "../../src/engine/kreatorMenedzera";
import { BARWY_KLUBOW } from "../../src/data/barwy";
import { ocenaSzansy, TYPOWA_SKUTECZNOSC } from "../../src/engine/silnikSymulacja/ocenaSzansy";
import { trybZakladek, szerokoscZakladki, przewiniecieDoAktywnej } from "../../src/ui/zakladkiUklad";
import { odstepPonowienia, widokHerbu, naWznowienie, wznowHerby, liczbaCzekajacych } from "../../src/ui/herbPonawianie";

const SRC = path.resolve(__dirname, "../../src");
const czytaj = (p: string) => fs.readFileSync(path.join(SRC, p), "utf8");
let bledy = 0, ok = 0;
const sprawdz = (warunek: boolean, opis: string) => { if (warunek) ok++; else { bledy++; console.log(`  BŁĄD: ${opis}`); } };
const sekcja = (t: string) => console.log(`\n== ${t}`);

// ——— 1. Śnieg ———
sekcja("1. Śnieg na całej płycie");
{
  let n = 0;
  for (let dl = 90; dl <= 120; dl += 1) for (let sz = 45; sz <= 90; sz += 1) for (const bieznia of [false, true]) {
    const p = prostokatPokrywy(dl, sz, bieznia); n++;
    if (!zawiera(p, { dl, sz })) sprawdz(false, `pokrywa ${p.dl}×${p.sz} nie zawiera boiska ${dl}×${sz} (bieżnia ${bieznia})`);
    const bandy = bieznia ? { dl: dl + 2 * ODSTEP_BAND.bieznia, sz: sz + 2 * ODSTEP_BAND.bieznia } : { dl: dl + 2 * ODSTEP_BAND.konce, sz: sz + 2 * ODSTEP_BAND.boki };
    if (!(p.dl > bandy.dl && p.sz > bandy.sz)) sprawdz(false, `pokrywa ${p.dl}×${p.sz} nie sięga za bandy ${bandy.dl}×${bandy.sz}`);
  }
  sprawdz(true, ""); console.log(`  wymiary sprawdzone: ${n} (90–120 × 45–90 m, z bieżnią i bez)`);
  const s = swiatloOpadu("snieg"), b = swiatloOpadu(null);
  sprawdz(s.cienMaks <= 0.15, `śnieg: cień ≤ 0,15 (jest ${s.cienMaks})`);
  sprawdz(s.slonce < 0.5 && s.hemi > 1, "śnieg: słońce przygaszone, więcej światła z nieba");
  sprawdz(b.cienMaks === 1 && b.slonce === 1, "bez opadu: światło bez zmian");
  const st = czytaj("ui/three/stadion3d.ts");
  sprawdz(/prostokatPokrywy\(DL, SZ/.test(st) && !/PlaneGeometry\(DL \+ 8, SZ \+ 6\)/.test(st), "stadion3d: murawa wokół boiska z prostokatPokrywy (nie stałe DL+8 × SZ+6)");
  sprawdz(/opad\?: Opad/.test(st) && /swiatloOpadu\(opad\)/.test(st), "stadion3d.swiatla: parametr opadu");
  sprawdz(/ODSTEP_BAND\.boki/.test(st), "stadion3d: bandy z ODSTEP_BAND (jedna liczba dla band i pokrywy)");
  sprawdz(/swiatla\(scena, ust\.noc, [^)]*ust\.pogoda === "snieg"/.test(czytaj("ui/three/Mecz3D.tsx")), "Mecz3D przekazuje opad do swiatla()");
  sprawdz(/swiatloOpadu\(o\.pogoda\)/.test(czytaj("ui/three/tv/oswietlenieTV.ts")), "oświetlenie TV: cień przy opadzie ograniczony");
}

// ——— 2. Czapka zimowa ———
sekcja("2. Czapka zimowa w barwach klubu");
{
  const kluby = Object.entries(BARWY_KLUBOW);
  const formalne = ["#1c1f26", "#2b2f38", "#14161b", "#3a3530"];
  let n = 0, czerwonoBiale = 0;
  const sprawdzWzor = (ub: { kolor: string; dodatek: string; barwyKlubu?: [string, string] }, nazwa: string) => {
    for (const pom of [true, false]) {
      const w = wzorCzapkiZimowej(ub, pom); n++;
      if (czapkaSwiateczna(w)) sprawdz(false, `${nazwa}: czapka Mikołaja (${w.korpus}/${w.otok}/${w.pompon})`);
      if (jasnoscKoloru(w.otok) > jasnoscKoloru(w.korpus) + 1e-6) sprawdz(false, `${nazwa}: otok jaśniejszy od korpusu (${w.korpus}/${w.otok})`);
      if (czerwony(w.korpus) && bialy(w.otok)) sprawdz(false, `${nazwa}: biały otok na czerwonym korpusie`);
      const dh = Math.abs(odcien(w.korpus) - odcien(w.otok)), dh2 = Math.min(dh, 360 - dh);
      if (czerwony(w.korpus) && dh2 > 4) sprawdz(false, `${nazwa}: otok czerwonej czapki nie jest czerwony/ciemnoczerwony (${w.korpus}/${w.otok})`);
      if (!pom && w.pompon !== null) sprawdz(false, `${nazwa}: „bez pompona”, a pompon jest`);
      if (pom && !w.pompon) sprawdz(false, `${nazwa}: „z pomponem”, a pompona brak`);
      if (w.prazek !== true) sprawdz(false, `${nazwa}: brak prążka`);
    }
  };
  for (const [nazwa, barwy] of kluby) {
    if ((czerwony(barwy[0]) && bialy(barwy[1])) || (bialy(barwy[0]) && czerwony(barwy[1]))) czerwonoBiale++;
    sprawdzWzor(kolorSztabu(barwy, [], []), nazwa); // ubiór sztabu z generatora
    sprawdzWzor({ kolor: barwy[0], dodatek: barwy[1] }, nazwa + " (barwy)");
    sprawdzWzor({ kolor: barwy[1], dodatek: barwy[0] }, nazwa + " (barwy odwrotnie)");
    for (const f of [barwy[0], "#1c1f26"]) { sprawdzWzor({ kolor: f, dodatek: barwy[1], barwyKlubu: barwy }, nazwa + " (barwy klubu)"); sprawdzWzor({ kolor: f, dodatek: barwy[0], barwyKlubu: [barwy[1], barwy[0]] }, nazwa + " (barwy klubu odwrotnie)"); }
    { const w = wzorCzapkiZimowej({ kolor: "#1c1f26", dodatek: barwy[1], barwyKlubu: barwy }); if (((czerwony(barwy[0]) && bialy(barwy[1])) || (bialy(barwy[0]) && czerwony(barwy[1]))) && !(w.korpus === (czerwony(barwy[0]) ? barwy[0] : barwy[1]) && Math.abs(odcien(w.otok) - odcien(w.korpus)) < 4 && jasnoscKoloru(w.otok) < jasnoscKoloru(w.korpus) && bialy(w.pompon ?? ""))) sprawdz(false, `${nazwa}: czerwono-biali — oczekiwano czerwony korpus, czerwony otok, biały pompon (${w.korpus}/${w.otok}/${w.pompon})`); }
    for (const f of formalne) { sprawdzWzor({ kolor: f, dodatek: barwy[0] }, nazwa + " (garnitur)"); sprawdzWzor({ kolor: f, dodatek: barwy[1] }, nazwa + " (garnitur, dodatek 2)"); }
  }
  // przypadek ze zrzutu: płaszcz formalny, dodatek klubu czerwony (biała druga barwa)
  const zrzut = wzorCzapkiZimowej({ kolor: "#1c1f26", dodatek: "#d71920" }, true);
  sprawdz(!czapkaSwiateczna(zrzut) && czerwony(zrzut.otok) && !bialy(zrzut.otok), `zrzut 1.12: otok ciemnoczerwony (${zrzut.korpus}/${zrzut.otok}/${zrzut.pompon})`);
  const rb = wzorCzapkiZimowej({ kolor: "#d71920", dodatek: "#ffffff" }, true);
  sprawdz(!czapkaSwiateczna(rb) && czerwony(rb.otok) && rb.pompon === "#ffffff", `czerwono-biali: czerwony korpus, ciemnoczerwony otok, mały biały pompon (${rb.otok})`);
  console.log(`  kluby: ${kluby.length} (czerwono-białe: ${czerwonoBiale}), wzorów sprawdzonych: ${n}`);
  // kreator: wybór „z pomponem / bez” i przeniesienie na ubiór trenera
  sprawdz(POMPONY.length === 2 && POMPONY.some(([v]) => v === "nie"), "kreator menedżera: opcje „Z pomponem” / „Bez pompona”");
  const reg = regulaminLawki(rozgrywkiLawki("ekstraklasa"));
  ustawPreferencjeStrojuTrenera("trener-test", { gora: "plaszcz", czapka: "zimowa", szalik: "tak", pompon: "nie" });
  const ub = ubiorSztabu({ id: "trener-test" }, "trener", { temp: -8, opad: null, organizator: "PZPN" }, reg, { kolor: "#5a0f14", dodatek: "#d71920" });
  sprawdz(ub.czapka === "zimowa" && ub.pompon === false, `preferencja „bez pompona” trafia do ubioru trenera (${ub.czapka}, ${ub.pompon})`);
  ustawPreferencjeStrojuTrenera("trener-test", null);
  const u3 = czytaj("ui/ubiorSztabu3d.ts");
  sprawdz(/wzorCzapkiZimowej\(ub, ub\.pompon \?\? true\)/.test(u3) && /prazekDzianiny/.test(u3), "ubiorSztabu3d: czapka z reguły wzorCzapkiZimowej + prążek dzianiny");
  sprawdz(!/"#f2f2f2"\) : ub\.dodatek;\s*\n\s*const g = new THREE\.Group\(\); g\.name = "czapkaZimowa"/.test(u3), "ubiorSztabu3d: bez starego kontrastowego (białego) otoku");
  sprawdz(/POMPONY/.test(czytaj("ui/trener/KreatorMenedzera.tsx")), "KreatorMenedzera: wybór pompona w UI");
}

// ——— 3b. Kolor szansy decyzji ———
sekcja("3b. Kolor szansy wg wartości");
{
  // zrzut 2.0.3: gol 2%, dośrodkowanie 37%, podanie 38%, drybling 26% — wcześniej wszystkie czerwone
  sprawdz(ocenaSzansy(0.02, "strzal", "atak") === "slaba", "strzał 2% → słaba");
  sprawdz(ocenaSzansy(0.37, "dosrodkowanie", "atak") === "srednia", "dośrodkowanie 37% → średnia (złoty)");
  sprawdz(ocenaSzansy(0.38, "podanie", "atak") === "srednia", "podanie 38% → średnia (złoty)");
  sprawdz(ocenaSzansy(0.26, "drybling", "atak") === "slaba", "drybling 26% → słaba");
  sprawdz(ocenaSzansy(0.6, "podanie", "atak") === "dobra" && ocenaSzansy(0.59, "podanie", "atak") === "srednia" && ocenaSzansy(0.35, "odbior", "obrona") === "srednia" && ocenaSzansy(0.349, "pressing", "obrona") === "slaba", "progi 60% / 35%");
  sprawdz(ocenaSzansy(TYPOWA_SKUTECZNOSC.strzal * 2, "strzal", "atak") === "dobra" && ocenaSzansy(TYPOWA_SKUTECZNOSC.strzal, "strzal", "atak") === "srednia", "strzał: próg względem typowej skuteczności");
  sprawdz(ocenaSzansy(0.82, "lewo", "karny") === "dobra" && ocenaSzansy(0.7, "panenka", "karny") === "srednia" && ocenaSzansy(0.5, "mocno", "karny") === "slaba", "karny: względem typowej skuteczności karnych");
  let mono = true; const rank = { slaba: 0, srednia: 1, dobra: 2 };
  for (const r of ["strzal", "podanie", "drybling"] as const) for (let p = 0; p < 0.99; p += 0.01) if (rank[ocenaSzansy(p + 0.01, r, "atak")] < rank[ocenaSzansy(p, r, "atak")]) mono = false;
  sprawdz(mono, "ocena rośnie monotonicznie z szansą");
  const po = czytaj("ui/mecz/PanelOczu.tsx");
  sprawdz(/ocenaSzansy\(p, rodzaj, typ\)/.test(po) && /kolorSzansy\(op\.szansa, op\.rodzaj, mo\.typ\)/.test(po), "PanelOczu: kolor z ocenaSzansy");
  sprawdz(!/kolorSzansy[^\n]*M\.akcent/.test(po), "PanelOczu: kolor szansy nie zależy od motywu klubu");
}

// ——— 4. Pasek zakładek ———
sekcja("4. Pasek zakładek kariery zawodnika");
{
  const KZ = ["Profil", "Szatnia", "Kontrakt", "Kadra", "Media", "Sponsor", "Kalendarz", "Mecze", "Tabela", "Dziennik", "Świat"];
  for (const szer of [320, 360, 390, 430]) sprawdz(trybZakladek(KZ, szer - 34) === "przewijane", `11 zakładek na ${szer} px → pasek przewijany`);
  for (const e of KZ) sprawdz(szerokoscZakladki(e, true) >= [...e].length * 8 + 22, `„${e}”: zakładka mieści pełną nazwę z ikoną`);
  sprawdz(trybZakladek(["Kadra", "Media", "Sponsor"], 356) === "rowne", "3 krótkie zakładki → równy podział");
  sprawdz(trybZakladek(["Dziś", "Kronika", "Klub", "Ludzie", "Terminy"], 356) === "rowne", "5 zakładek Życia klubu na telefonie → równy podział (bez zmian)");
  // aktywna zakładka na środku i w granicach treści
  const w = KZ.map((e) => szerokoscZakladki(e, true)), x = w.map((_, i) => w.slice(0, i).reduce((a, b) => a + b, 0)), cal = w.reduce((a, b) => a + b, 0), widok = 356;
  for (let i = 0; i < KZ.length; i++) {
    const p = przewiniecieDoAktywnej(x[i], w[i], widok, cal);
    if (!(p >= 0 && p <= cal - widok && x[i] >= p && x[i] + w[i] <= p + widok)) sprawdz(false, `zakładka „${KZ[i]}” poza widokiem po przewinięciu (${p})`);
  }
  sprawdz(przewiniecieDoAktywnej(0, 80, 356, 1200) === 0 && przewiniecieDoAktywnej(1120, 80, 356, 1200) === 1200 - 356, "przewinięcie ograniczone do treści");
  const kz = czytaj("ui/zawodnik/KarieraZawodnika.tsx"), kom = czytaj("ui/komponenty.tsx");
  // 2.0.6: menu kariery zawodnika = menu menedżera (wspólny dolny/boczny pasek z pełnymi nazwami — parytet sekcja 21c)
  sprawdz(/<PasekDolny pozycje=\{pozycjeMenu\}/.test(kz) && /<BocznyPasek pozycje=\{pozycjeMenu\}/.test(kz) && !/<Zakladki opcje=\{zakladki\}/.test(kz), "KarieraZawodnika: menu jak u menedżera — wspólny dolny i boczny pasek (pełne nazwy z ikonami)");
  sprawdz(/trybZakladek\(/.test(kom) && /ScrollView ref=\{pasek as never\} horizontal/.test(kom) && /przewiniecieDoAktywnej\(/.test(kom), "Zakladki: tryb przewijany z przewinięciem do aktywnej");
}

// ——— 5. Herb ———
sekcja("5. Herb — odporność ładowania");
{
  sprawdz([1, 2, 3, 4, 5, 50].map(odstepPonowienia).join(",") === "1000,3000,10000,30000,30000,30000", "odstępy ponowień: 1 s, 3 s, 10 s, potem co 30 s");
  let gen = 0; for (let b = 0; b <= 500; b++) for (const wcz of [false, true]) if (widokHerbu({ maOryginal: true, bledy: b, wczytany: wcz }) === "generowany") gen++;
  sprawdz(gen === 0, "klub z oryginałem nigdy nie dostaje herbu generowanego (nawet po 500 błędach)");
  sprawdz(widokHerbu({ maOryginal: true, bledy: 4, wczytany: false }) === "cien", "w czasie oczekiwania: cień tarczy");
  sprawdz(widokHerbu({ maOryginal: true, bledy: 4, wczytany: true }) === "obraz", "po udanym ponowieniu: oryginał");
  sprawdz(widokHerbu({ maOryginal: false, bledy: 0, wczytany: false }) === "generowany", "bez oryginału w danych: herb generowany");
  let wywolano = 0; const odp = naWznowienie(() => wywolano++);
  sprawdz(wznowHerby() === 1 && wywolano === 1, "wznowienie (pierwszy plan / sieć) ponawia czekające herby od razu");
  odp(); sprawdz(liczbaCzekajacych() === 0, "odpięcie słuchacza po wczytaniu");
  const h = czytaj("ui/Herb.tsx"), fn = h.slice(h.indexOf("function HerbObraz"), h.indexOf("/** Własny herb gracza"));
  sprawdz(!/HerbGenerowany/.test(fn), "HerbObraz nie rysuje herbu generowanego (zaślepki z inicjałami)");
  sprawdz(/AppState\.addEventListener\("change"/.test(h) && /"online"/.test(h), "Herb: wznowienie po powrocie aplikacji i po odzyskaniu sieci");
  sprawdz(/CienTarczy/.test(fn), "HerbObraz: cień tarczy w czasie oczekiwania");
}

// ——— teksty UI: bez słowa „źródło” w nowych etykietach ———
sekcja("Teksty");
{
  const pliki = ["ui/trener/KreatorMenedzera.tsx", "ui/komponenty.tsx", "ui/mecz/PanelOczu.tsx", "ui/Herb.tsx"];
  for (const p of pliki) { const t = czytaj(p).split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l)).join("\n"); sprawdz(!/[„"'>]\s*[^"'<]*[Źź]ród[łl]/.test(t.replace(/\/\/.*$/gm, "")), `${p}: brak słowa „źródło” w UI`); }
}

console.log(`\nPoprawki po przeglądzie zrzutów: ${ok} OK, ${bledy} BŁĄD`);
process.exit(bledy ? 1 : 0);
