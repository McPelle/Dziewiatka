// [mecz3d] 2.1.24 — strażnik „NIC NIE GINIE” (zasada gracza: nie budujemy na nowo, nowa scena zastępuje starą dopiero, gdy ma
// wszystko, co stara). Lista funkcji starej sceny meczu (src/ui/three/Mecz3D.tsx) — każda pozycja to wywołanie GOTOWEGO modułu.
// Test: nowa scena (MeczGrany3D + wszystko, co importuje, + moduły podpięte hakami mecz3d/haki.ts, + nakładki MeczNaZywo) woła
// każdą z nich. Brak = ✗, chyba że pozycja jest na jawnej liście znanych braków z wersją docelową (⏳). Pozycja z listy braków,
// która już jest w nowej scenie — ✗ „zdejmij z listy braków” (lista ma być prawdziwa). Symbol, którego nie ma już w Mecz3D —
// ✗ „lista nieaktualna”.
//   npx tsx scripts/mecz3d/nicNieGinie.ts [--braki]   (--braki: wypisz też listę braków z wersjami)
import fs from "node:fs"; import path from "node:path";
import { CZAS_LOSOWANIA, obiektPrzedmeczu, planPrzedmeczu, polozenie, type Dyscyplina3D } from "../../src/ui/mecz3d/przedmecz/plan"; // 2.1.25 (S3): wyjście drużyn
const GRA = path.resolve(__dirname, "../.."), SRC = path.join(GRA, "src");
const czytaj = (p: string) => fs.readFileSync(p, "utf8");
const bezKomentarzy = new Map<string, string>(); // komentarz „woła X” nie jest wywołaniem
const kodPliku = (p: string) => { let t = bezKomentarzy.get(p); if (t === undefined) { t = czytaj(p).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1"); bezKomentarzy.set(p, t); } return t; };
const STARA = path.join(SRC, "ui/three/Mecz3D.tsx");

// ——— zbiór kodu nowej sceny: domknięcie importów (względnych) od korzeni, bez starej sceny ———
function rozwiaz(z: string, spec: string): string | null {
  const b = path.resolve(path.dirname(z), spec);
  for (const k of [b, `${b}.ts`, `${b}.tsx`, path.join(b, "index.ts"), path.join(b, "index.tsx")]) if (fs.existsSync(k) && fs.statSync(k).isFile()) return k;
  return null;
}
function domkniecie(korzenie: string[]): Set<string> {
  const wid = new Set<string>(), stos = [...korzenie];
  while (stos.length) {
    const f = stos.pop()!; if (wid.has(f) || f === STARA) continue; wid.add(f);
    const t = czytaj(f);
    for (const m of t.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)["'](\.{1,2}\/[^"']+)["']/g)) { const r = rozwiaz(f, m[1]); if (r && /\.(ts|tsx)$/.test(r)) stos.push(r); }
  }
  return wid;
}
const wszystkie = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (e.name === "node_modules" ? [] : wszystkie(path.join(d, e.name))) : /\.(ts|tsx)$/.test(e.name) ? [path.join(d, e.name)] : []);
const rejestrujace = wszystkie(SRC).filter((f) => f !== STARA && /zarejestrujHak(Postaci|OpcjiPostaci|Otoczenia)\(/.test(czytaj(f)) && !f.endsWith(path.join("mecz3d", "haki.ts")));
// zakres „scena woła”: pliki nowej sceny (src/ui/mecz3d/**), to, co MeczGrany3D importuje BEZPOŚREDNIO (np. ubiorStadionuMeczu),
// i moduły podpięte hakami z ich bezpośrednimi importami — nie całe domknięcie (wewnętrzne użycia głęboko w modułach się nie liczą)
const bezposrednie = (f: string) => [...czytaj(f).matchAll(/(?:from\s+|import\s*\(\s*|import\s+)["'](\.{1,2}\/[^"']+)["']/g)].map((m) => rozwiaz(f, m[1])).filter((x): x is string => !!x && /\.(ts|tsx)$/.test(x) && x !== STARA);
const GLOWNY = path.join(SRC, "ui/mecz3d/MeczGrany3D.tsx");
// moduły-wpięcia, które scena montuje w całości (ich wywołania są wywołaniami sceny); biblioteki importowane po jedną funkcję
// (stadion3d, Konferencja3D, sedziowie3d…) się nie liczą — ich wewnętrzne użycia nie znaczą, że scena coś woła
const WPIECIA = ["ui/three/ubiorStadionuMeczu.ts"].map((f) => path.join(SRC, f));
const kod = new Set<string>([...wszystkie(path.join(SRC, "ui/mecz3d")), ...WPIECIA.filter((f) => bezposrednie(GLOWNY).includes(f)), ...rejestrujace, ...rejestrujace.flatMap(bezposrednie)]);
void domkniecie;
// nakładki nad sceną z MeczNaZywo (tylko ten plik — jego import starej sceny jako zapasu nie liczy się)
const nakladki = kodPliku(path.join(SRC, "ui/MeczNaZywo.tsx"));
// wywołanie / użycie symbolu (nie sama definicja): nazwa jako identyfikator poza linią `export function|const nazwa`
const uzywa = (t: string, s: string) => new RegExp(`(?<![\\w.$])${s}(?![\\w$])`).test(t.replace(new RegExp(`export\\s+(async\\s+)?(function|const|class)\\s+${s}\\b`, "g"), ""));
const gdzie = (s: string) => [...(uzywa(nakladki, s) ? ["MeczNaZywo.tsx"] : []), ...[...kod].filter((f) => uzywa(kodPliku(f), s)).map((f) => path.relative(SRC, f))];
const wNowej = (s: string) => gdzie(s).length > 0;
const stara = kodPliku(STARA);

// ——— lista funkcji starej sceny (obszar → symbole gotowych modułów) ———
// IK stóp: moduły nowej sceny niepodpięte (audyt koordynatora) — eksporty czytane z plików, żeby lista nie kłamała
const IK_SYMBOLE = ["ruch/ik.ts", "ruch/dopasowanie.ts"].flatMap((f) => { const p = path.join(SRC, "ui/mecz3d", f); return fs.existsSync(p) ? [...czytaj(p).matchAll(/export\s+(?:function|const|class)\s+(\w+)/g)].map((m) => m[1]) : []; });
type Poz = { nazwa: string; symbole: string[]; /** użycia w tym katalogu (moduł sam w sobie) się nie liczą */ poza?: string; /** pozycja z planu (audyt), nie ze starej sceny */ zPlanu?: true; /** znany brak: wersja docelowa i kto */ brak?: { wersja: string; kto: string; uwaga?: string } };
const B = (wersja: string, kto: string, uwaga?: string) => ({ wersja, kto, uwaga });
const LISTA: Poz[] = [
  // ubiór i stroje
  { nazwa: "ubiór zawodnika z generatora (pogoda, warunki, organizator) — opcje i warstwy modelu", symbole: ["opcjeModeluUbioru", "warstwyPoUtworzeniu"] },
  { nazwa: "ubiór: decyzja generatora (ubiorZawodnika)", symbole: ["ubiorZawodnika"] },
  { nazwa: "komplet meczowy: projekt stroju (wzór, sponsorzy, naszywki)", symbole: ["strojMeczu", "malujProjekt"] },
  { nazwa: "rękawy z naszywką i opaską (tekstura rękawa)", symbole: ["wlaczRekawy"] },
  { nazwa: "numery wg protokołu, napis i krój nad numerem", symbole: ["numeryMeczowe", "napisNaKoszulce", "krojNaKoszulce"] },
  { nazwa: "zasłony sponsorów UEFA na koszulce", symbole: ["zaslonNaKoszulce"], brak: B("2.2.0", "S4") },
  { nazwa: "opaska kapitana 3D w barwach rozgrywek", symbole: ["opaskaKapitana3D"] },
  { nazwa: "opaska: przejęcie (zmiana / czerwona / uraz)", symbole: ["aktualizujOpaski"] },
  { nazwa: "stan stroju (brud, mokry) i koszulka zapasowa / zmiana stroju", symbole: ["ustawStanStroju", "koszulkaZapasowa3d", "zmienStroj"] },
  { nazwa: "opatrunek na głowie (wstrząśnienie)", symbole: ["opatrunek3d"], brak: B("2.2.0", "S4", "z kontuzją w 3D") },
  { nazwa: "znaczniki i wierzch rezerwowych", symbole: ["znacznikiMeczu", "wierzchRezerwowego"] }, // 2.1.24 S7: wierzch na ławce przez hak otoczenia (otoczenieNowejSceny); znaczniki rozgrzewki — brak rozgrzewki w nowej scenie
  { nazwa: "kamizelka GPS / akredytacje", symbole: ["kamizelkaGps", "akredytacjaOsoby"] },
  { nazwa: "debiut LM (naszywka debiutanta)", symbole: ["debiutantLM"], brak: B("2.2.0", "S4") },
  // ławki, sztab, służby, otoczenie
  { nazwa: "ławka meczu: wyposażenie, siedziska", symbole: ["wyposazenieLawkiMeczu", "siedziskaLawki"] }, // 2.1.24 S7: hak otoczenia (otoczenieNowejSceny)
  { nazwa: "sztab na ławce: ubiór, akcesoria, osoby sztabu", symbole: ["ubiorSztabuKlubu", "dodajAkcesoriaSztabu", "osobaSztabuMeczu"] }, // 2.1.24 S7: hak otoczenia
  { nazwa: "otoczenie meczu wg szczebla (służby, media, podający)", symbole: ["planOtoczeniaMeczu"] }, // 2.1.24 S7: hak otoczenia
  { nazwa: "reżyser trybun (fala, latarki, wychodzenie po meczu)", symbole: ["nowyRezyserTrybun"] },
  { nazwa: "dźwięk boiska i reakcje trybun ze zdarzeń 3D (most dźwięku)", symbole: ["podlaczDzwiek3D"] },
  { nazwa: "rozgrzewka rezerwowych", symbole: ["celRozgrzewki"] },
  // 2.1.24 (S7, otoczenie nowej sceny przez hak): elementy starej sceny jeszcze nieprzeniesione — z wersją docelową (koordynator 24.12)
  { nazwa: "armatka wodna policji przy zadymie", symbole: ["armatkaT"], brak: B("2.2.0", "S7") },
  { nazwa: "intruz na murawie (wtargnięcie)", symbole: ["intruzT"], brak: B("2.2.0", "S7") },
  { nazwa: "transparenty kibiców (napis w trakcie meczu)", symbole: ["pokazTransparent"], brak: B("2.2.0", "S7") },
  { nazwa: "pirotechnicy w kominiarkach (race gości), akcje specjalne: dron, balony, kukła", symbole: ["peleryna", "usunGrupe"], brak: B("2.2.0", "S7") },
  { nazwa: "tabliczka ręczna kierownika (zmiany w niższych ligach)", symbole: ["tablicaReczna"], brak: B("2.2.0", "S7") },
  // akredytacje SZTABU przy ławce są w nowej scenie (pozycja „kamizelka GPS / akredytacje”); mediów i służb nie ma w żadnej scenie
  { nazwa: "akredytacje mediów i służb", symbole: ["akredytacjaMediowSluzb"], zPlanu: true, brak: B("2.2.0", "S7", "sztab przy ławce gotowy (65a2ecd07); fotoreporterzy, stewardzi, policja — bez kart") },
  { nazwa: "osoby tła 3D (stewardzi, policja, fotoreporterzy)", symbole: ["postacOsoby", "ubiorOsoby"], /* 2.1.25 (S3): dzieci z eskorty w przedmeczu to model podającego (ubiorOsoby) — nie osoby tła */ poza: "ui/mecz3d/przedmecz/" }, // 2.1.24 S7: hak otoczenia (służby jako sylwetki w instancjach, media — LOD 2)
  { nazwa: "sceneria przy boisku (aparat, tablica ręczna, rekwizyty)", symbole: ["aparatFoto", "tablicaReczna", "rekwizytyPrzyBoisku"] }, // 2.1.24 S7: hak otoczenia (tablica ręczna — jeszcze nie)
  { nazwa: "flagi i oprawy kibiców", symbole: ["flagiOprawy", "meshOprawy", "rysujFlage", "ulozNaTrybunie"] }, // 2.1.24 S7: otoczenieMeczu/flagiKibicow + oprawyKibicow (wspólne z Mecz3D) przez hak
  { nazwa: "race (tylko gdzie realia)", symbole: ["stworzRace", "pozycjeRac"] }, // 2.1.24 S7: hak otoczenia
  { nazwa: "oprawa stadionu wg rozgrywek (3D, przez ubiór stadionu sesji 7)", symbole: ["zbudujOpraweStadionu"] },
  { nazwa: "reklamy stadionu: umowy na bandach, plan band TV", symbole: ["przygotujUbiorStadionu"] },
  // 2.1.25 (S3): pozycja rozdzielona — eskorta i rytuał są w przedmeczu (mecz3d/przedmecz, wspólne realizm3d/wyjscieDruzyn); dresy czekają na S5
  { nazwa: "eskorta dzieci i rytuał przy wyjściu (kolejność kolumny, rytuał przy linii)", symbole: ["stworzEskorte", "gestRytualu3d", "kolejnoscWyjscia", "rytualPrzyLinii"] },
  { nazwa: "wyjście drużyny w dresach (wierzch zdejmowany przy hymnie / powitaniu)", symbole: ["wyjscieDruzyny", "nalozWierzch"] }, // 2.1.25: JEST (otoczenieNowejSceny/ludzie.ts S7 + bluzy S5 przez hak faz S4)
  { nazwa: "losowanie stron w kole środkowym (moneta, proporczyki, uścisk dłoni)", symbole: ["scenaLosowania3D", "monetaLosowania", "kadrLosowania"] },
  { nazwa: "powitanie spikera przy wyjściu drużyn", symbole: ["powitanieSpikera"] },
  // dźwięk, spiker, komentarz
  { nazwa: "spiker stadionowy (głos)", symbole: ["powiedzSpiker"] },
  { nazwa: "napisy spikera na ekranie", symbole: ["NapisySpikera"] }, // 2.1.25 (S3): w przedmeczu MeczGrany3D; w meczu — most oprawy S7
  { nazwa: "komentarz 3D (duet) z szyny zdarzeń", symbole: ["NapisyKomentarza"] },
  { nazwa: "dźwięk 3D sceny (most dźwięku)", symbole: ["podlaczDzwiek3D", "nadajZRdzenia"] },
  // powtórki, kamera, twarze
  { nazwa: "powtórka gola z zestawu ujęć TV (3–4 kamery)", symbole: ["zestawUjec"], brak: B("2.3.0", "mecz 3D", "agent B: powtórka z kilku kamer w nowej scenie; przeniesione 29.12 przez koordynatora: robi to nowy silnik meczu (claude/mecz3d-silnik2)") },
  { nazwa: "linia spalonego (blok obrony, linie)", symbole: ["linieSpalonego"], brak: B("2.3.0", "mecz 3D", "przeniesione 29.12 przez koordynatora: robi to nowy silnik meczu (claude/mecz3d-silnik2)") },
  { nazwa: "cieszynka wybrana przez zawodnika i plan cieszynki", symbole: ["cieszynkaMeczu", "planCieszynki"], brak: B("2.2.0", "S4") },
  { nazwa: "emocje twarzy, wzrok za piłką, zbliżenia twarzy", symbole: ["emocja", "ustawCelWzroku", "kadrTwarzy"] },
  { nazwa: "siatka reaguje na gola (stara: siatkaReakcja; nowa: tkanina siatkaTkanina — ten sam gotowy moduł co Mecz3DFP)", symbole: ["krokSiatek", "trafienieSiatki", "krokTkaninSceny"] },
  { nazwa: "oświetlenie i obiektyw TV, słońce wg godziny i miasta", symbole: ["oswietlenieTV", "obiektywTV", "polozenieSlonca"] },
  { nazwa: "kadr transmisji (operator kamery głównej)", symbole: ["kadrTransmisji"], brak: B("2.3.0", "mecz 3D", "nowy reżyser rdzen/rezyser.ts — porównać z N1/N4/N5 (agent C); przeniesione 29.12 przez koordynatora: robi to nowy silnik meczu (claude/mecz3d-silnik2)") },
  { nazwa: "para z ust", symbole: ["paraZUst"] },
  { nazwa: "klin kamery TV (otoczenie nie wchodzi w kadr)", symbole: ["klinKameryTV"] },
  // murawa, piłka, pogoda
  { nazwa: "murawa: wygląd z haka murawy (koszenie, nawierzchnia)", symbole: ["widokMurawy", "ustawMurawe"] },
  { nazwa: "zużycie murawy i szron na dachu", symbole: ["zuzycieMurawy", "mrozDachu"], brak: B("2.2.0", "S4") },
  { nazwa: "oficjalna piłka rozgrywek (i zimowa) — w oprawie stadionu", symbole: ["pilkaRozgrywek", "pilkaZimowaMeczu", "decyzjaPilkiZimowej"] },
  { nazwa: "tekstura piłki", symbole: ["materialPilki"] },
  { nazwa: "cień kontaktu przy piłce", symbole: ["cienKontaktu"] },
  { nazwa: "jakość obrazu (postprocess)", symbole: ["ulepszObraz"] },
  // sędziowie, mecz
  { nazwa: "sędziowie: obsada, strój, gesty IFAB", symbole: ["sedziaNaZywo", "parametrySedziego3d", "gestStudia"] },
  { nazwa: "sędziowie: ubiór z generatora (warstwy sędziego)", symbole: ["opcjeSedziego3d", "warstwySedziego"] },
  { nazwa: "wstrząśnienie mózgu: znak nad zawodnikiem, zmiana gracza", symbole: ["urazGlowyNaBoisku", "zmianaGracza"] },
  { nazwa: "styl gry drużyny (postawa)", symbole: ["stylGry"] },
  { nazwa: "charakter bramkarza w 3D", symbole: ["charakterBramkarza"], brak: B("2.2.0", "S4") },
  { nazwa: "IK stóp i dopasowanie kroku (mecz3d/ruch/ik, dopasowanie)", symbole: IK_SYMBOLE, poza: "ui/mecz3d/ruch/", zPlanu: true, brak: B("2.3.0", "mecz 3D", "moduły ruch/{ik,dopasowanie}.ts niepodpięte — podłączyć albo zapisać powód; przeniesione 29.12 przez koordynatora: robi to nowy silnik meczu (claude/mecz3d-silnik2)") },
  { nazwa: "okazje meczu (żałoba, jubileusz) na strojach", symbole: ["okazjeMeczu"], brak: B("2.2.0", "S4") },
];

// ——— wersja docelowa braku: „X.Y.Z” (minęła, gdy wydana wersja gry ≥ X.Y.Z — src/data/wersja.json) albo „DD.MM” (termin
// dzienny, minął po końcu tego dnia w Polsce; rok z daty wydanej wersji). Brak po terminie = ✗ (koordynator 24.12).
const WERSJA = JSON.parse(czytaj(path.join(SRC, "data/wersja.json"))) as { numer: string; data?: string; wydana?: boolean };
const sem = (v: string) => v.split(".").map((x) => +x);
const nieMniejsza = (a: string, b: string) => { const x = sem(a), y = sem(b); for (let k = 0; k < 3; k++) { if ((x[k] ?? 0) !== (y[k] ?? 0)) return (x[k] ?? 0) > (y[k] ?? 0); } return true; };
export function terminMinal(wersja: string, teraz = new Date()): boolean | null {
  if (/^\d+\.\d+\.\d+$/.test(wersja)) return WERSJA.wydana !== false && nieMniejsza(WERSJA.numer, wersja);
  const d = /^(\d{1,2})\.(\d{1,2})$/.exec(wersja); if (!d) return null;
  const rok = +(WERSJA.data?.split(".")[2] ?? teraz.getUTCFullYear());
  return teraz.getTime() > Date.UTC(rok, +d[2] - 1, +d[1], 23, 0, 0); // koniec dnia w Polsce (CET = UTC+1)
}

export interface WynikNicNieGinie { bledy: string[]; obecne: string[]; braki: string[] }

/** 2.1.25 (S3): wyjście drużyn w przedmeczu nowej sceny — wszystkie postacie z protokołu (obie jedenastki / piątki i zespół
 *  sędziowski) wychodzą, nikt nie znika (w każdej chwili położenie skończone i przy boisku, na końcu każdy na miejscu w szeregu),
 *  sekwencja się kończy (ostatnie ujęcie = koniec), a po niej kamera wraca do reżysera (pętla meczu startuje zaraz po przedmeczu). */
export function sprawdzWyjscieDruzyn(): string[] {
  const bl: string[] = [];
  for (const [d, bo, n, sedz] of [["11", { dl: 105, sz: 68 }, 11, ["S", "A1", "A2", "T"]], ["futsal", { dl: 40, sz: 20 }, 5, ["S", "S2", "S3", "CZ"]], ["plaza", { dl: 37, sz: 28 }, 5, ["S", "S2", "S3", "CZ"]]] as const)
    for (const esk of [false, true]) for (const los of [false, true]) {
      const A = Array.from({ length: n }, (_, i) => `d${i}`), B = Array.from({ length: n }, (_, i) => `g${i}`);
      const p = planPrzedmeczu(obiektPrzedmeczu(d as Dyscyplina3D, bo), [A, B], [A[0], B[0]], (ids, k) => (k && ids.includes(k) ? [k, ...ids.filter((x) => x !== k)] : [...ids]), sedz, esk, los);
      const kto = `${d}${esk ? " z eskortą" : ""}${los ? " z losowaniem" : ""}`;
      for (const id of [...A, ...B, ...sedz]) { const ile = p.uczestnicy.filter((u) => u.id === id).length; if (ile !== 1) bl.push(`wyjście drużyn (${kto}): ${id} — ${ile} razy w sekwencji (ma być raz)`); }
      if (esk && p.uczestnicy.filter((u) => u.rola === "dziecko").length !== 2 * n) bl.push(`wyjście drużyn (${kto}): dzieci z eskorty ≠ liczbie zawodników`);
      const zasieg = (x: number, z: number) => Number.isFinite(x) && Number.isFinite(z) && Math.abs(x) < bo.dl / 2 + 30 && Math.abs(z) < bo.sz / 2 + 40;
      let znika = ""; for (let t = 0; t <= p.T + 1e-9 && !znika; t += 0.2) for (const u of p.uczestnicy) { const q = polozenie(u, p.ob.v, t); if (!zasieg(q.x, q.z)) { znika = `${u.id} w ${t.toFixed(1)} s`; break; } }
      if (znika) bl.push(`wyjście drużyn (${kto}): postać znika z obiektu (${znika})`);
      const nieDoszli = p.uczestnicy.filter((u) => !polozenie(u, p.ob.v, p.T).naMiejscu).map((u) => u.id);
      if (nieDoszli.length) bl.push(`wyjście drużyn (${kto}): nie doszli na miejsce przed końcem sekwencji: ${nieDoszli.join(", ")}`);
      const ost = p.ujecia[p.ujecia.length - 1];
      if (Math.abs(ost.do - p.T) > 1e-9 || ost.rodzaj !== (los ? "losowanie" : "sklad") || (los && Math.abs(ost.do - ost.od - CZAS_LOSOWANIA) > 1e-9)) bl.push(`wyjście drużyn (${kto}): sekwencja nie kończy się ostatnim ujęciem (${ost.rodzaj}, ${ost.do} ≠ ${p.T})`);
    }
  // kamera wraca do reżysera: po `await PM.odegrajPrzedmecz(` scena startuje pętlę meczu (kamera z reżysera rdzenia) — bez innej kamery pomiędzy
  const g3 = kodPliku(GLOWNY), i0 = g3.indexOf("await PM.odegrajPrzedmecz("), i1 = g3.indexOf("raf = requestAnimationFrame(petla);", i0), ix = kodPliku(path.join(SRC, "ui/mecz3d/przedmecz/index.ts"));
  if (i0 < 0 || i1 < 0 || /kamera\.(position|lookAt)/.test(g3.slice(i0, i1))) bl.push("wyjście drużyn: po przedmeczu kamera nie wraca do reżysera (pętla meczu nie startuje zaraz po odegrajPrzedmecz)");
  if (!/const zakoncz = \(\) => \{[\s\S]*?ok\(\);/.test(ix) || !/pc\.g\.visible = true/.test(kodPliku(path.join(SRC, "ui/mecz3d/przedmecz/szpaler.ts")))) bl.push("wyjście drużyn: przedmecz/index.ts bez zakończenia (ok) albo szpaler.ts nie pokazuje postaci z planu");
  return bl;
}
/** Strażnik „nic nie ginie” (także w strażniku wydania scripts/straznik/sprawdz.ts). */
export function sprawdzNicNieGinie(teraz = new Date()): WynikNicNieGinie {
  const w: WynikNicNieGinie = { bledy: [], obecne: [], braki: [] };
  { const bw = sprawdzWyjscieDruzyn(); if (bw.length) w.bledy.push(...bw); else w.obecne.push("wyjście drużyn w przedmeczu: wszyscy z protokołu wychodzą, nikt nie znika, kamera wraca do reżysera (11 × 11, hala, plaża)"); }
  for (const p of LISTA) {
    // symbole, które są w starej scenie (lista ma odpowiadać Mecz3D); symbol tylko nowej sceny (np. aktualizujOpaski) — pomijany
    const wStarej = p.symbole.filter((s) => uzywa(stara, s));
    const gdzieP = (s: string) => gdzie(s).filter((g) => !p.poza || !g.startsWith(p.poza));
    const jest = p.symbole.some((s) => gdzieP(s).length > 0);
    if (!wStarej.length && !jest && !(p.zPlanu && p.symbole.length)) { w.bledy.push(`lista nieaktualna: ${p.nazwa} — żadnego z symboli (${p.symbole.join(", ") || "—"}) nie ma w Mecz3D ani w nowej scenie`); continue; }
    if (jest && p.brak) { w.bledy.push(`${p.nazwa}: JEST już w nowej scenie (${[...new Set(p.symbole.flatMap(gdzieP))].join(", ")}) — zdejmij z listy braków (${p.brak.wersja})`); continue; }
    if (jest) { w.obecne.push(p.nazwa); continue; }
    if (!p.brak) { w.bledy.push(`${p.nazwa}: BRAK w nowej scenie (${p.symbole.join(", ")}) i nie ma na liście znanych braków`); continue; }
    const t = terminMinal(p.brak.wersja, teraz);
    if (t === null || !p.brak.kto.trim()) { w.bledy.push(`${p.nazwa}: brak bez poprawnej wersji docelowej („X.Y.Z” albo „DD.MM”) i właściciela (${p.brak.wersja || "—"}, ${p.brak.kto || "—"})`); continue; }
    if (t) { w.bledy.push(`${p.nazwa}: termin braku minął (${p.brak.wersja}, ${p.brak.kto}) — podłączyć gotowy moduł albo przesunąć wersję za zgodą koordynatora`); continue; }
    w.braki.push(`${p.nazwa} — ${p.brak.wersja}, ${p.brak.kto}${p.brak.uwaga ? ` (${p.brak.uwaga})` : ""}`);
  }
  return w;
}

if (/nicNieGinie\.ts$/.test(process.argv[1] ?? "")) {
  const w = sprawdzNicNieGinie();
  for (const n of w.obecne) console.log(`✓ ${n}`);
  for (const b of w.bledy) console.log(`✗ ${b}`);
  if (process.argv.includes("--braki")) for (const b of w.braki) console.log(`⏳ ${b}`);
  console.log(`\n${w.bledy.length ? `✗ ${w.bledy.length}` : "✓ nic nie ginie"} — ${w.obecne.length} obecnych, ${w.braki.length} znanych braków z wersją (${kod.size} plików nowej sceny, ${rejestrujace.length} modułów z hakami)`);
  process.exit(w.bledy.length ? 1 : 0);
}
