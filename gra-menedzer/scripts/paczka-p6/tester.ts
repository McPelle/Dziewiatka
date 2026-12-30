// Tester paczki P6 „Grafika”:
//   A. Menu i motyw — jeden motyw (motywGry.json: nowe tokeny), nagłówek kariery (medalion herbu, złota linia, bez pasków
//      w barwach klubu), skrócone tabele ze strefami i pełnymi nazwami, wirtualizacja kadry i sztabu, jedno DNA trenera,
//      strzelcy na planszy bez ucinania, brak src/fp.html, „▶ Graj mecz” i samouczek (studio)
//   B. 3D wszędzie — fabryka renderera WebGPU/WebGL (nagłówek), diagnostyka w KAŻDEJ scenie z własnym WebGLRenderer,
//      ustawienia renderera, herby/trofea/medale 3D, mini-miasto przy stadionie, osłony natywne
//   C. Konferencje i rozmowy — faktury wnętrz, mimika trenera, głos spójny z wyglądem
//   D. Akcesoria 3D — opaski dwukolorowe, kinesio, cięte getry, rękawice dwukolorowe
//   E. Poprawki — rękawica bez zębów, lekarz bez palców w spodniach, flagi państw rywali (Austria), tkanina „Do boju Polsko”,
//      motyw oprawy nie zasłania hasła (Widzew i wszystkie układy), SUPERPUCHAR w polu ochronnym tarczy
//   F. Strażniki GLSL (podwójne wstrzyknięcie w łańcuchach onBeforeCompile)
//   G. Dokumentacja — docs/CO_NOWEGO_P6.txt
//   npx tsx scripts/paczka-p6/tester.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import type { StanGry } from "../../src/engine/types";
import { generujOprawe } from "../../src/engine/generatorKibicow/oprawa";
import type { Okazja, TypOkazji, WarstwaOprawy } from "../../src/engine/generatorKibicow/typy";
import { oprawaKadryPolski, oprawaKadryRywala } from "../../src/engine/trybunyKibicow/doBojuPolsko";
import { POLE_NAPISU_SUPERPUCHARU, brzegLamowkiSuperpucharu, svgEmblematuSuperpucharuUefa } from "../../src/engine/superpucharUefa/emblemat";
import { akcesoriaZawodnika } from "../../src/engine/generatorKorkow/akcesoria";
import { flagaSvg } from "../../src/engine/reprezentacjeZagraniczne";
import { kolizjeOprawy, ulozWarstwyOprawy, type NapisUlozony } from "../../src/ui/three/zasoby/ukladOprawy";
import { krajZPodpisu } from "../../src/ui/three/zasoby/flagaKraju3d";
import { akcesoria3D, drugiKolorOpaski } from "../../src/ui/three/akcesoria3d";
import { dnaTreneraGracza, wiekTreneraGracza } from "../../src/ui/wiekOsoby";

const GRA = path.resolve(__dirname, "../..");
const czytaj = (rel: string) => fs.readFileSync(path.join(GRA, rel), "utf8");
const istnieje = (rel: string) => fs.existsSync(path.join(GRA, rel));
const bledy: string[] = []; let n = 0;
const ok = (w: boolean, opis: string) => { n++; if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const pliki = (kat: string, wz: RegExp): string[] => fs.readdirSync(path.join(GRA, kat), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? pliki(path.join(kat, e.name), wz) : wz.test(e.name) ? [path.join(kat, e.name)] : []);

// ——— A. Menu i motyw ———
function czescA() {
  console.log("\nA. Menu, motyw, ekrany wspólne");
  const m = JSON.parse(czytaj("src/ui/motywGry.json"));
  ok(!!m.kolory.zlotoLinia && !!m.kolory.medalion && !!m.gradienty.naglowek && !!m.gradienty.medalion && !!m.cienie.medalion && !!m.cienie.naglowek, "motywGry.json: tokeny nagłówka i medalionu (jedno źródło motywu, bez motywu równoległego)");
  ok(/export const CIENIE = \{ \.\.\.MOTYW\.cienie \}/.test(czytaj("src/ui/styl.ts")), "styl.ts: cienie z motywu (CIENIE) — bez wartości na sztywno w ekranach");
  ok(/MOTYW|motywGry/.test(czytaj("scripts/paczka/ekranStartu.mjs")) && /for \(const \[k, v\] of Object\.entries\(m\.cienie\)\)/.test(czytaj("scripts/paczka/ekranStartu.mjs")), "ekran startu czyta te same tokeny (zmienne --dzm-*)");
  const nk = czytaj("src/ui/ds/naglowekKariery.tsx"), nag = nk.slice(nk.indexOf("function NaglowekKariery"), nk.indexOf("function NaglowekKariery") + 9000); // 2.1.9: nagłówek wspólny obu karier
  ok(!/barwy klubu jako cienkie paski u góry/.test(nag) && !/borderBottomColor: akc/.test(nag), "nagłówek kariery: bez pasków w barwach klubu u góry i bez niebieskiej linii (złota linia z motywu)");
  ok(/K\.zlotoLinia/.test(nag) && /G\.naglowek/.test(nag) && !/K\.medalion/.test(nag), "nagłówek: złota linia i scrim sceny 3D z motywu, herb bez tła (bez medalionu — zasada herbów bez tła)");
  ok(!istnieje("src/fp.html"), "src/fp.html usunięty (nieużywana strona)");
  // skrócone tabele: strefy i pełne nazwy
  const kaf = czytaj("src/ui/KafelkiPulpitu.tsx");
  ok(/strefaKafla/.test(kaf) && /OPIS_STREFY/.test(kaf) && /"lm"/.test(kaf), "„Tabela wokół Ciebie”: strefy (z pucharami w Ekstraklasie) i legenda");
  ok(/numberOfLines=\{2\}/.test(czytaj("src/ui/WierszTabeli.tsx")), "wiersz skróconej tabeli: pełna nazwa w dwóch liniach (bez ucinania)");
  const wt = czytaj("src/ui/WierszTabeli.tsx");
  // P118 (22.12, 2772db43b): paleta stref przeniesiona do dostepnosc/strefy.ts (tryb dla daltonistów); 2.1.26: ds/ekrany bez własnej kopii
  const sp = czytaj("src/ui/dostepnosc/strefy.ts"), ekr = czytaj("src/ui/ds/ekrany.tsx");
  ok(/export function strefaMiejsca/.test(wt) && /lm: "#5aa9ff"/.test(sp) && /lk: "#2ed3b7"/.test(sp) && /from "\.\/dostepnosc\/strefy"/.test(wt)
    && /export \{ KOLOR_STREFY \} from "\.\.\/dostepnosc\/strefy"/.test(ekr) && !/lm: "#5aa9ff"/.test(ekr), "strefy miejsc (awans, baraż, spadek, puchary) — jedna funkcja i jedna paleta");
  const sn = czytaj("src/ui/tlo3d/scenyNaglowka.ts");
  ok(/strefa\?: string/.test(sn) && /measureText\(w\.nazwa\)/.test(sn) && !/w\.nazwa\.slice\(0, 26\)/.test(sn), "tablica LED w nagłówku: strefy i pełne nazwy (czcionka zwęża się zamiast ucinać)");
  // wirtualizacja
  const ls = czytaj("src/ui/ds/listaStopniowa.ts");
  ok(/requestIdleCallback/.test(ls) && /contentVisibility: "auto"/.test(ls), "lista stopniowa: partie w bezczynności + content-visibility (web)");
  ok(/useStopniowo\(kadra\.length\)/.test(czytaj("src/ui/Sklad.tsx")) && /wierszWirtualny\(62\)/.test(czytaj("src/ui/Sklad.tsx")), "kadra: wiersze partiami i wirtualnie");
  ok(/useStopniowo\(widoczny \? ROLE_SZTABU\.length : 0/.test(czytaj("src/ui/Sztab.tsx")) && /wierszWirtualny\(150\)/.test(czytaj("src/ui/Sztab.tsx")), "sztab: karty partiami i wirtualnie");
  // jedno DNA trenera
  ok(dnaTreneraGracza({ trener: "Andrzej Kowalczyk" }) === dnaTreneraGracza({ trener: "Andrzej Kowalczyk", trenerSeed: undefined }) && dnaTreneraGracza({ trenerDna: 7 }) === 7, "DNA trenera: trwałe z imienia, zapisane ma pierwszeństwo");
  ok(wiekTreneraGracza({ sezon: 2027, trenerDataUr: undefined, trenerDna: undefined, trener: "Jan Nowak" }) === (wiekTreneraGracza({ sezon: 2026, trenerDataUr: undefined, trenerDna: undefined, trener: "Jan Nowak" }) ?? 0) + 1, "wiek trenera bez kreatora: z DNA, rośnie z sezonami (portret i 3D starzeją się razem)");
  for (const f of ["src/ui/Pulpit.tsx", "src/ui/ProfilTrenera.tsx", "src/ui/KarieraTrenera.tsx", "src/ui/Rozmowa.tsx", "src/ui/WidokKlubu.tsx", "src/ui/Konferencja.tsx", "src/ui/three/Mecz3D.tsx", "src/ui/three/Szatnia3D.tsx", "src/ui/three/Prezentacja3D.tsx", "src/ui/three/CeremoniaMistrzostwa3D.tsx"])
    ok(/dnaTreneraGracza\(s\)/.test(czytaj(f)) && !/dna=\{s\.trenerDna\}|trenerDna=\{s\.trenerDna\}|dna: s\.trenerDna,/.test(czytaj(f)), `${path.basename(f)}: ten sam trener (łysy/brodaty już nie na zmianę)`);
  ok(/numberOfLines=\{2\}>\{prawa \? "" : "⚽ "\}/.test(czytaj("src/ui/realizm/OprawaTV.tsx")), "plansza przerwy/końca: strzelcy w dwóch liniach (nazwiska nie ucięte)");
  // punkt 4: studio meczu — „▶ Graj mecz” i samouczek
  const st = czytaj("scripts/studio-meczu/studio.mjs");
  ok(/zamknijNakladki/.test(st) && /Graj mecz/.test(st) && /▶ Graj mecz/.test(st), "studio meczu: znajduje „Graj mecz” / „▶ Graj mecz” i zamyka nakładki");
  ok(/samouczekZrobiony = true/.test(czytaj("src/ui/SzybkiMecz.tsx")), "szybki mecz: samouczek „Witaj, trenerze!” nie zasłania „Graj mecz”");
}

// ——— B. 3D wszędzie + WebGPU ———
function czescB() {
  console.log("\nB. 3D wszędzie, renderer WebGPU z WebGL w zapasie");
  const sceny = pliki("src/ui", /\.(tsx|ts)$/).filter((f) => !f.includes("three/renderer/") && /new THREE\.WebGLRenderer\(/.test(czytaj(f)));
  const bez = sceny.filter((f) => !/podepnijDiagnostyke\(|utworzRenderer\(/.test(czytaj(f)) && !/obraz3d\/renderer\.ts|twarz3d\.ts/.test(f));
  ok(!bez.length, `każda scena z własnym WebGLRenderer podpięta pod diagnostykę fabryki (${sceny.length} plików)${bez.length ? ` — brak: ${bez.join(", ")}` : ""}`);
  const sn = czytaj("src/ui/tlo3d/ScenaNaglowka.tsx");
  ok(/utworzRenderer\(\{ nazwa: "naglowek"[^)]*tylkoWebGL: lekka/.test(sn) && /u\.render\(/.test(sn) && /u\.zwolnij\(/.test(sn), "nagłówek kariery: fabryka (WebGPU, przy lekkiej grafice od razu WebGL), rysowanie przez u.render");
  ok(!/new THREE\.WebGLRenderer/.test(sn), "nagłówek: bez własnego WebGLRenderer");
  const ur = czytaj("src/ui/three/renderer/utworzRenderer.ts");
  ok(/typeof window === "undefined" \|\| typeof document === "undefined"/.test(ur) && /programowy/.test(ur) && /webgpuZablokowanePoAwarii/.test(ur), "wybór trybu: natywne/SSR → WebGL, programowy adapter → WebGL, awaria → 3 dni WebGL");
  ok(/<UstawieniaRenderera \/>/.test(czytaj("src/ui/Wiecej.tsx")), "Ustawienia → Grafika: wybór renderera (auto / WebGPU / WebGL) i licznik FPS");
  const herb = czytaj("src/ui/Herb.tsx");
  ok(/rozmiar >= PROG_HERBU_3D/.test(herb) && /<Herb3D/.test(herb), "herby ≥ 40 px jako odznaka 3D (obraz z 3D raz, potem z pamięci)");
  const tr = czytaj("src/ui/Trofea.tsx");
  ok(/<Trofeum3D t=\{t\}/.test(tr) && /<Medal3D medal=/.test(tr), "trofea i medale 3D w listach (emoji jako zapas)");
  const ob = czytaj("src/ui/obraz3d/obrazPrzedmiotu.ts");
  ok(/dz_lekka/.test(ob) && /Platform\.OS !== "web"/.test(ob), "przedmioty 3D: wyłączone przy lekkiej grafice i poza webem (auto-jakość, natywne)");
  const st = czytaj("src/ui/three/stadion3d.ts");
  ok(/if \(o\.miniMiasto\) \{ try \{ dodajMiniMiasto\(/.test(st), "mini-miasto: hak po sponsorach stadionu (bezpieczny try)");
  ok(/miniMiasto: !tlo && !lekka && !!s/.test(czytaj("src/ui/three/Stadion3DWidok.tsx")), "mini-miasto tylko na widoku własnego stadionu (nie w tle, nie w trybie lekkim)");
  ok(/<LegendaMiniMiasta klub=\{klub\} \/>/.test(czytaj("src/ui/WidokKlubu.tsx")), "legenda mini-miasta przy stadionie klubu");
  ok(/lekkaGrafika\(\)/.test(sn), "auto-jakość: lekka grafika (słabe telefony) w nagłówku");
}

// ——— C. Konferencje i rozmowy ———
function czescC() {
  console.log("\nC. Konferencje i rozmowy — głos, mimika, faktury");
  const tw = czytaj("src/ui/three/zywePostacie/teksturyWnetrz.ts");
  ok(/export function parkiet/.test(tw) && /export function tynk/.test(tw) && /export function drewno/.test(tw) && /export function widokZOkna/.test(tw) && /typeof document === "undefined"/.test(tw), "faktury wnętrz (parkiet, tynk, drewno, widok z okna) — z osłoną natywną");
  const rz = czytaj("src/ui/three/Rozmowa3D.tsx");
  ok(/parkiet\(/.test(rz) && /tynk\(/.test(rz) && /widokZOkna\(/.test(rz) && /fakturaDrewna\(/.test(rz), "rozmowa 3D: parkiet, tynk, biurko i gablota z drewna, widok na boisko");
  ok(/ustawEmocje\(trener,/.test(rz), "rozmowa 3D: mimika trenera");
  ok(/tynk\(kolSciany/.test(czytaj("src/ui/three/zywePostacie/scenografiaKonferencji.ts")), "konferencja: ściany z fakturą tynku");
  ok(/dna: dnaTreneraGracza\(s\), wiek: wiekTreneraGracza\(s\), intonacja: o\.unik/.test(czytaj("src/ui/Konferencja.tsx")), "konferencja: głos trenera spójny z wyglądem, intonacja z charakteru odpowiedzi");
  ok(/dna: dnaTreneraGracza\(s\), wiek: wiekTreneraGracza\(s\)/.test(czytaj("src/ui/Rozmowa.tsx")), "rozmowa: głos trenera spójny z wyglądem");
  ok(/dnaTreneraGracza\(s\)/.test(czytaj("src/ui/glosy/stan.ts")) && /dnaTreneraGracza\(s\)/.test(czytaj("src/ui/glosy/GeneratorGlosow.tsx")), "generator głosów i rejestr osób: to samo DNA trenera (podgląd = gra)");
  ok(/usta zsynchronizowane/.test(czytaj("src/ui/three/Konferencja3D.tsx")) && /naMowe\(|podepnijMowcow\(/.test(rz) /* P9: sygnał mowy przez wspólny moduł rozmowaZywa */, "usta w rytm wypowiedzi (sygnał głosu) w konferencji i rozmowie");
}

// ——— D. Akcesoria 3D ———
function czescD() {
  console.log("\nD. Akcesoria 3D — opaski, kinesio, cięte getry, rękawice");
  let opaski = 0, dwuk = 0, kin = 0, ciete = 0;
  for (let i = 0; i < 4000; i++) {
    const a = akcesoriaZawodnika({ id: `z${i}`, dna: (i * 2654435761) >>> 0, wiek: 18 + (i % 18), poziom: 1 + (i % 9), bramkarz: i % 11 === 0 }, { sezon: 0 });
    const d = akcesoria3D(a); if (!d) continue;
    if (d.opaska) { opaski++; if (d.opaska.kolor2 !== d.opaska.kolor) dwuk++; }
    if (d.kinezjo) kin++; if (d.getryNaciete) ciete++;
  }
  ok(opaski > 0 && dwuk === opaski, `opaski na nadgarstek: zawsze dwukolorowe (${dwuk}/${opaski})`);
  ok(kin > 0, `taśmy kinesio w 3D (${kin} na 4000)`); ok(ciete > 0, `cięte getry w 3D (${ciete} na 4000)`);
  ok(drugiKolorOpaski("#ffffff") !== "#ffffff" && drugiKolorOpaski("#111111") !== "#111111", "drugi kolor opaski kontrastuje z pierwszym (biała, czarna)");
  ok(/nalozAkcesoriaPostaci\(md\.g\)/.test(czytaj("src/ui/three/zawodnik3d.ts")) && /nacieciaGetrow\(matGetry\)/.test(czytaj("src/ui/three/pilkarzModel.ts")), "akcesoria nakładane na model zawodnika (skóra, getry)");
  const bz = czytaj("src/ui/three/bielizna3d.ts");
  ok(/r\.dlon \?\? .*#4a5059/.test(bz) && /silikonowy chwyt na wnętrzu dłoni/.test(bz) && /mix\(c, uRkD \*[^;]*kr\)/.test(bz), "rękawice: dwukolorowe (grip dłoni + akcent), silikonowe kropki na dłoni");
}

// ——— E. Poprawki ———
async function czescE() {
  console.log("\nE. Poprawki (rękawica, lekarz, flagi, „Do boju Polsko”, Widzew, Superpuchar)");
  const bz = czytaj("src/ui/three/bielizna3d.ts");
  // 2.2.0: brzeg to osobna bryła mankietu (rekawice3d.dodajMankiet), dłoń kończy się POD nią
  ok(/dodajMankiet\(korzen/.test(bz) && /uRkMk\.x - 0\.0085 : 0\.226\)\) discard/.test(bz) && /export function dodajMankiet/.test(czytaj("src/ui/three/rekawice3d.ts")), "rękawica bramkarza: dolna krawędź cięta gładko (bez zębów)");
  ok(/q === md\.lekarz \? "siedziRekeSkrzyz" : "siedzi"/.test(czytaj("src/ui/three/Mecz3D.tsx")), "lekarz na ławce: ręce założone — palce nie wchodzą w spodnie");
  // flagi państw
  ok(krajZPodpisu("kadra|flagi|2026|Austria|gosci") === "Austria" && krajZPodpisu(undefined) === null, "podpis oprawy kadry → kraj rywala");
  const at = await flagaSvg("Austria");
  ok(!!at && /#(c8102e|ed2939|ef3340|e4002b|c8102e)/i.test(at) && /#fff/i.test(at), "Austria: prawdziwa flaga (czerwono-biało-czerwona) z danych reprezentacji");
  const fl = czytaj("src/ui/three/zasoby/flagi.ts");
  ok(/uFlaga/.test(fl) && /vFlUv/.test(fl), "flagi na kijach: tekstura prawdziwej flagi państwa");
  ok(/kraj: meczKadry && kg && kg\.nazwa !== "Polska" \? kg\.nazwa : undefined/.test(czytaj("src/ui/three/Mecz3D.tsx")), "mecz kadry: kibice gości z flagą swojego państwa");
  const opr = czytaj("src/ui/three/zasoby/oprawaRender.ts");
  ok(/tkanina\(/.test(opr) && /plotnoZFaldami\(/.test(opr), "„Do boju Polsko” i sektorówki: faktura tkaniny, fałdy i światło");
  // Widzew i wszystkie układy: motyw nie zasłania hasła
  ustawZiarno(5801);
  const s = cisza(() => nowaGra(SCIEZKI[0].id)) as StanGry;
  const kluby = Object.values(s.kluby).filter((k) => k.poziom <= 2);
  const widzew = Object.values(s.kluby).find((k) => /Widzew/.test(k.nazwa));
  if (widzew && !kluby.includes(widzew)) kluby.push(widzew);
  const OKAZJE: TypOkazji[] = ["derby", "jubileusz", "wielki_mecz", "start_sezonu", "mistrzostwo", "pamiec"];
  const szer = (prop: number) => (x: NapisUlozony) => (x.tekst.length * x.wys * 0.62) / prop; // szerokość hasła ~ 0,62 wysokości litery na znak
  let oprawy = 0, kolizje = 0, kolizjePrzed = 0, widzewOprawy = 0, widzewKolizje = 0; const uklady = new Set<string>();
  for (const k of kluby) for (const sektor of ["gospodarzy", "gosci"] as const) for (const t of OKAZJE) {
    const rywal = Object.values(s.kluby).find((x) => x.id !== k.id && x.poziom === k.poziom) ?? k;
    const okazja: Okazja = { typ: t, opis: t, waga: 1 };
    let o; try { o = cisza(() => generujOprawe(s, k, { sektor, kibice: 3000, rywal, okazja, budzet: 0.8 })); } catch { continue; }
    const w = o.render.warstwy as WarstwaOprawy[];
    for (const prop of [7.3, 4, 2.2]) {
      oprawy++; uklady.add(`${o.render.miejsce}:${w.map((x) => x.typ).join("+")}`);
      const pr = w.map((x) => (x.typ === "napis" || x.typ === "liczba" ? { ...x, maxSzer: 0.9 } : { ...x })) as Parameters<typeof kolizjeOprawy>[0];
      kolizjePrzed += kolizjeOprawy(pr, prop, szer(prop));
      const c = kolizjeOprawy(ulozWarstwyOprawy(w, prop), prop, szer(prop)); kolizje += c;
      if (k === widzew) { widzewOprawy++; widzewKolizje += c; }
    }
  }
  ok(oprawy > 300 && kolizje === 0, `oprawy klubowe: motyw nie zasłania hasła — ${kolizje} kolizji w ${oprawy} płótnach (${uklady.size} układów; bez poprawki: ${kolizjePrzed})`);
  ok(!!widzew && widzewOprawy > 0 && widzewKolizje === 0, `Widzew: koło motywu nie zasłania hasła (${widzewOprawy} płócien)`);
  for (const o of [oprawaKadryPolski(2026, "Austria", "gospodarzy"), oprawaKadryRywala("Austria", ["#ed2939", "#ffffff"], 2026, "gosci")]) {
    const w = o.render.warstwy as WarstwaOprawy[]; let c = 0; for (const prop of [7.3, 4]) c += kolizjeOprawy(ulozWarstwyOprawy(w, prop), prop, szer(prop));
    ok(c === 0, `oprawa kadry (${o.render.podpis ?? o.render.miejsce}): bez kolizji hasła i motywu`);
  }
  const ul = ulozWarstwyOprawy([{ typ: "napis", tekst: "X", x: 0.5, y: 0.5, wys: 0.2, kolor: "#fff", czcionka: "blok" }, { typ: "tlo", uklad: "pasy", kolory: ["#000"] } as WarstwaOprawy], 4);
  ok(ul[0].typ === "tlo" && ul[ul.length - 1].typ === "napis", "kolejność rysowania: tło → … → hasło na wierzchu");
  // Superpuchar UEFA: napis w polu ochronnym tarczy
  const P = POLE_NAPISU_SUPERPUCHARU;
  const marg = (y: number, wys: number, sz: number) => Math.min(brzegLamowkiSuperpucharu(y), brzegLamowkiSuperpucharu(y - wys)) - (82 + sz / 2);
  const m1 = marg(P.y1 + 2, P.wys1 + 2, P.szer1), m2 = marg(P.y2 + 2, P.wys2 + 2, P.szer2);
  ok(m1 >= 8 && m2 >= 8, `„SUPERPUCHAR” i „UEFA rok” z marginesem od lamówki tarczy (${m1.toFixed(1)} i ${m2.toFixed(1)} j.)`);
  const svg = svgEmblematuSuperpucharuUefa(2026);
  ok(svg.includes(`textLength="${P.szer1}"`) && svg.includes(`y="${P.y1}"`) && svg.includes(`textLength="${P.szer2}"`), "emblemat: szerokości napisów z pola ochronnego (nie zależą od czcionki urządzenia)");
}

// ——— F. Strażniki GLSL ———
function czescF() {
  console.log("\nF. Strażniki GLSL (podwójne wstrzyknięcie)");
  const bz = czytaj("src/ui/three/bielizna3d.ts");
  ok(/const strzez = \(nazwa: string, kod: string\) => `\\n#ifndef \$\{nazwa\}\\n#define \$\{nazwa\}/.test(bz), "bielizna3d: strażnik #ifndef/#define dla pomocników GLSL");
  for (const g of ["BZ_BRZEG_NOG", "BZ_RAMIE", "BZ_SZYJA"]) ok(new RegExp(`strzez\\("${g}"`).test(bz), `bielizna3d: pomocnik GLSL ${g} w strażniku (wstrzyknięty dwa razy = jedna definicja)`);
  const ak = czytaj("src/ui/three/akcesoria3d.ts");
  ok(/if \(m\.userData\[klucz\]\) return false;/.test(ak) && /customProgramCacheKey/.test(ak), "akcesoria 3D: hak onBeforeCompile raz na materiał (userData) i osobny klucz programu");
  ok(/bzKosz/.test(ak), "akcesoria 3D: pomija materiały koszulki (bez drugiego wstrzyknięcia w ten sam program)");
  ok(/userData\.dwustronna/.test(czytaj("src/ui/three/zasoby/naTrybunie.ts")), "płótna na trybunie: podwójna strona tylko raz (strażnik userData)");
}

// ——— G. Dokumentacja ———
function czescG() {
  console.log("\nG. Dokumentacja");
  const t = istnieje("docs/CO_NOWEGO_P6.txt") ? czytaj("docs/CO_NOWEGO_P6.txt") : "";
  const linie = t.split("\n").filter((l) => l.trim());
  ok(linie.length >= 10 && linie.every((l) => l.startsWith("• ")), `docs/CO_NOWEGO_P6.txt: ${linie.length} punktów, każdy od „• ”`);
  ok(!/https?:\/\/|źródło|zrodlo/i.test(t), "notatki bez linków i źródeł");
}

async function main() {
  czescA(); czescB(); czescC(); czescD(); await czescE(); czescF(); czescG();
  if (bledy.length) { console.log(`\nBŁĘDY (${bledy.length}/${n}):\n  ${bledy.join("\n  ")}`); process.exit(1); }
  console.log(`\nOK — paczka P6: ${n} sprawdzeń`); process.exit(0);
}
void main();
