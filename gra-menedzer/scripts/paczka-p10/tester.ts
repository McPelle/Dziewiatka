// Paczka P10 — tester zmian (punkt 60: przebudowa menu, punkt 42b: skaner twarzy w obu kreatorach).
// Uruchom: npx tsx scripts/paczka-p10/tester.ts      Wynik ✓/✗, kod wyjścia 0 = wszystko zielone.
// Część wizualna (zrzuty iPhone/Android/tablet, ucięte teksty, przyciski skanera w obu kreatorach na żywo) — scripts/paczka-p10/przeglad.mjs.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import fs from "node:fs";
import path from "node:path";

const GRA = path.resolve(__dirname, "../..");
const czytaj = (f: string) => fs.readFileSync(path.join(GRA, f), "utf8");
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
function pliki(kat: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(kat, { withFileTypes: true })) { const p = path.join(kat, e.name); if (e.isDirectory()) pliki(p, out); else if (/\.(ts|tsx)$/.test(e.name)) out.push(p); }
  return out;
}
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };

async function main() {
  const { obliczUklad } = await import("../../src/ui/ds/responsywnoscProgi");
  const IPHONE = obliczUklad(390, 844, false, true), SE = obliczUklad(375, 667, false, true), ANDROID = obliczUklad(412, 915, false, true);
  const IPAD_PION = obliczUklad(820, 1180, false, true), IPAD_POZIOM = obliczUklad(1180, 820, false, true), PC = obliczUklad(1440, 900, true, false);

  // ——— 1. jeden arkusz ekranu (ds/arkusz) ———
  console.log("60.1 Jeden system arkuszy ekranów klubu (ds/arkusz)");
  const A = await import("../../src/ui/ds/arkuszUklad");
  ok(A.kolumnyArkusza(IPHONE) === 1 && A.kolumnyArkusza(SE) === 1 && A.kolumnyArkusza(ANDROID) === 1, "telefony (iPhone 390, SE 375, Android 412): arkusz w jednej kolumnie");
  ok(A.kolumnyArkusza(IPAD_POZIOM) === 2 && A.kolumnyArkusza(PC) === 2 && A.kolumnyArkusza(IPAD_PION) === 1, `tablet poziomo i komputer: dwie kolumny kart (iPad pionowo ${IPAD_PION.szer} px: jedna)`);
  ok(A.szerokoscArkusza(IPHONE, 1) === null && A.szerokoscArkusza(IPAD_PION, 1) === 760 && A.szerokoscArkusza(IPAD_POZIOM, 2)! >= 1000 && A.szerokoscArkusza(PC, 2)! <= 1120, "szerokość arkusza: telefon cały ekran, tablet 760 px (1 kol.), szeroki do 1120 px (2 kol.)");
  const ark = czytaj("src/ui/ds/arkusz.tsx");
  ok(/<NaglowekArkusza /.test(ark) && /<PasekLiczb /.test(ark) && /<Zakladki /.test(ark) && ark.indexOf("<Zakladki ") < ark.indexOf("<ScrollView"), "ArkuszEkranu: nagłówek, liczby i zakładki NAD przewijaną treścią (zawsze pod palcem)");
  ok(/<DostawcaArkusza value>/.test(ark) && /useWArkuszu\(\)/.test(czytaj("src/ui/komponenty.tsx")) && /wArkuszu && \{ marginHorizontal: 0 \}/.test(czytaj("src/ui/komponenty.tsx")), "karty sekcji w arkuszu bez własnych marginesów (koniec „karty w karcie”) — kontekst WArkuszu → Sekcja");
  ok(/ograniczRuch\(\) \? "none" : wejscie/.test(ark) && /anim\("wejscie"/.test(ark), "arkusz: wejście treści przy zmianie zakładki; „ogranicz ruch” → bez wjazdu od dołu");
  const migr = ["Finanse", "Akademia", "Trening", "Sztab", "Dziennik"];
  for (const e of migr) {
    const k = czytaj(`src/ui/${e}.tsx`);
    ok(/<ArkuszEkranu /.test(k) && !/st\.zaslona|st\.arkusz|<NaglowekArkusza /.test(k), `${e}: wspólny ArkuszEkranu (bez własnego Modal/zasłony/nagłówka)`);
  }
  // runda 2: wszystkie okna na ArkuszEkranu; wyjątki: sam ArkuszEkranu, konferencja i rozmowa (moduły głosu/mimiki — poza P10)
  const WYJATKI = ["ds/arkusz.tsx", "Konferencja.tsx", "Rozmowa.tsx"];
  const reczne = pliki(path.join(GRA, "src/ui")).filter((f) => /st\.arkusz\b/.test(fs.readFileSync(f, "utf8"))).map((f) => path.relative(path.join(GRA, "src/ui"), f));
  const poza = reczne.filter((f) => !WYJATKI.includes(f));
  ok(!poza.length, `arkusze składane ręcznie: ${poza.length} poza wyjątkami (przed P10: 34)${poza.length ? " — " + poza.join(", ") : ""}`);
  const naArkuszu = pliki(path.join(GRA, "src/ui")).filter((f) => /<ArkuszEkranu\b/.test(fs.readFileSync(f, "utf8")) && !f.endsWith("ds/arkusz.tsx")).length;
  ok(naArkuszu >= 32, `okna na wspólnym ArkuszEkranu: ${naArkuszu} plików`);
  const akad = czytaj("src/ui/Akademia.tsx");
  ok(!/flexWrap: "wrap", gap: 6, marginTop: 10 \}\]\}>\s*\{WIDOKI\.map/.test(akad) && /zakladki=\{\{ opcje: WIDOKI/.test(akad), "Akademia: 9 widoków w jednym rzędzie zakładek (było: 3 rzędy zawijanych chipów)");
  const { trybZakladek } = await import("../../src/ui/zakladkiUklad");
  ok(trybZakladek(["Przegląd", "Roczniki", "U-19", "U-17", "Wychowankowie", "Nabór", "Szkoła i rodzice", "Finanse", "Kronika"], 390 - 36 - 10) === "przewijane", "Akademia na iPhonie: pasek przewijany z pełnymi nazwami (bez skrótów i bez zawijania)");
  ok(!/slice\(0, 10\) \+ "…"/.test(czytaj("src/ui/Trening.tsx")) && /\["obc", "Obciążenia"\]/.test(czytaj("src/ui/Trening.tsx")), "Trening: pełna nazwa fokusu i zakładki „Obciążenia” (bez ręcznego „…”/skrótu)");
  ok(/<Sekcja tytul="Budżet sezonu z zarządem"/.test(czytaj("src/ui/BudzetZarzadu.tsx")), "Finanse: budżet z zarządem jako karta sekcji (ten sam nagłówek co pozostałe, bez wcięcia)");
  ok(/wymus\?: 1 \| 2 \| 3/.test(czytaj("src/ui/ds/uklad.tsx")) && /odstep\?: number/.test(czytaj("src/ui/ds/uklad.tsx")), "KolumnyUkladu: liczba kolumn z pojemnika (arkusz) i odstęp kolumn dla kart bez marginesów");

  // ——— 2. telefony bez ucinania ———
  console.log("60.2 Długie nazwy bez „…” (iPhone 375/390, Android 412)");
  const T = await import("../../src/ui/ds/tekst");
  const nazwa = "44 Apostolos Konstantopoulos";
  for (const [et, u] of [["iPhone SE", SE], ["iPhone", IPHONE], ["Android", ANDROID]] as const) {
    const sz = T.szerNazwyKadry(u.szer), r = T.rozmiarNazwy(nazwa, sz);
    ok(T.szerokoscEm(nazwa) * 1.04 * r.fontSize <= 2 * sz && r.fontSize >= 13, `${et}: „${nazwa}” mieści się w 2 liniach wiersza kadry (${r.fontSize} px, kolumna ${sz} px)`);
  }
  const skl = czytaj("src/ui/Sklad.tsx");
  ok(/rozmiarNazwy\(/.test(skl) && /numberOfLines=\{2\}>\s*<Text style=\{\{ color: K\.szary, fontWeight: "700" \}\}>\{z\.numer/.test(skl), "Skład: nazwisko z numerem — mniejsza czcionka i 2. linia zamiast wielokropka");
  // wszyscy zawodnicy świata (najdłuższe nazwiska z danych) mieszczą się w 2 liniach na najwęższym telefonie
  ustawZiarno(1010);
  const { nowaGra } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const s = SCIEZKI?.length ? cisza(() => nowaGra(SCIEZKI[0].id)) : null;
  if (s) {
    const sz = T.szerNazwyKadry(SE.szer);
    const zle = Object.values(s.zawodnicy).map((z) => `${z.numer ?? 99} ${z.imie} ${z.nazwisko} 🟢🟨`).filter((t) => T.szerokoscEm(t) * 1.04 * T.rozmiarNazwy(t, sz).fontSize > 2 * sz);
    ok(zle.length === 0, `wszystkie nazwiska świata (${Object.keys(s.zawodnicy).length}) mieszczą się w 2 liniach na iPhonie SE${zle.length ? ` — za długie: ${zle.slice(0, 3).join(", ")}` : ""}`);
  } else ok(true, "(świat testowy niedostępny — sprawdzenie nazwisk pominięte)");
  const { stylTytuluBelki } = T;
  ok(/numberOfLines=\{ts\.linie\}/.test(czytaj("src/ui/ds/naglowki.tsx")) && stylTytuluBelki("Apostolos Konstantopoulos").linie === 2 && stylTytuluBelki("Jan Kowalski").linie === 1, "belka ekranu (kariera zawodnika): długie imię i nazwisko w 2 liniach, krótkie w jednej");

  // ——— 3. lista wirtualna ———
  console.log("60.3 Długie listy na telefonie — FlatList (lista wirtualna)");
  const LW = await import("../../src/ui/ds/listaWirtualnaParametry");
  ok(LW.zamontowaneWiersze(600, 9) <= 70 && LW.zamontowaneWiersze(10, 9) === 10, `600 wpisów → zamontowanych ≤ ${LW.zamontowaneWiersze(600, 9)} (okno ${LW.PARAMETRY_LISTY.okno} ekranów)`);
  const lw = czytaj("src/ui/ds/listaWirtualna.tsx");
  ok(/<FlatList/.test(lw) && /windowSize=\{PARAMETRY_LISTY\.okno\}/.test(lw) && /initialNumToRender/.test(lw) && /removeClippedSubviews/.test(lw), "ListaWirtualna: FlatList z oknem, startową partią i odcinaniem niewidocznych wierszy");
  const { pozycjeOsi } = await import("../../src/ui/dziennikPozycje");
  const mom = (sezon: number, n: number) => Array.from({ length: n }, (_, i) => ({ klucz: `${sezon}-${i}`, sezon, kolejka: i, typ: "derby", tytul: "x", ikona: "🔥" }));
  const poz = pozycjeOsi([...mom(2026, 3), ...mom(2027, 2)] as never);
  ok(poz.length === 7 && poz[0].t === "sezon" && (poz[0] as { sezon: number }).sezon === 2027 && poz.filter((p) => p.t === "moment" && p.ostatni).length === 2, "dziennik: płaska oś czasu (najnowszy sezon na górze, koniec linii w każdym sezonie)");
  ok(/lista=\{\{ dane: pozycje/.test(czytaj("src/ui/Dziennik.tsx")), "Dziennik kariery: wpisy w liście wirtualnej arkusza (montowane tylko widoczne)");
  ok(/useStopniowo/.test(skl) && /wierszWirtualny/.test(skl), "kadra (lista w przewijanym ekranie): dalej partiami + content-visibility (ds/listaStopniowa)");

  // ——— 4. luki P6: LED, stary herb ———
  console.log("60.4 Luki P6 — tablica LED za nazwą klubu, „stary herb”");
  const MOTYW = JSON.parse(czytaj("src/ui/motywGry.json"));
  const alfy = [...String(MOTYW.gradienty.naglowek).matchAll(/rgba\(7,12,20,([\d.]+)\) (\d+)%/g)].map((m) => [+m[2], +m[1]] as const);
  const alfa = (x: number) => { for (let i = 1; i < alfy.length; i++) if (x <= alfy[i][0]) { const [x0, a0] = alfy[i - 1], [x1, a1] = alfy[i]; return a0 + (a1 - a0) * (x - x0) / (x1 - x0); } return alfy[alfy.length - 1][1]; };
  ok(alfa(70) >= 0.9 && alfa(80) >= 0.88, `nagłówek kariery: pod nazwą klubu gradient ≥ 0,88 krycia (70%: ${alfa(70).toFixed(2)}, 80%: ${alfa(80).toFixed(2)})`);
  ok(/const x = -3\.6 \+ Math\.sin\(t \* 0\.09\) \* 0\.8; c\.position\.set\(x, 2\.7/.test(czytaj("src/ui/tlo3d/scenyNaglowka.ts")), "scena „tabela”: tablica LED w prawej części paska (kamera przesunięta), nie za nazwą klubu");
  ok(!/export function Emblemat\b/.test(czytaj("src/ui/Grafika.tsx")), "dawny emblemat gry (⚽ w złotym pierścieniu) usunięty z kodu");
  const { kodIndexHtml } = await import("../../scripts/paczka/indexHtml.mjs" as string) as { kodIndexHtml: (o: Record<string, unknown>) => string };
  const html = kodIndexHtml({ wIk: "test123", ikonaStartu: "data:x", skrypty: [], hash: "h", numer: "2.1.7", wersjaSw: "w" });
  ok(/--dz-logo-gry: url\("\.\/ikona-180\.png\?v=test123"\)/.test(html) && /\.nw-ikona \{[^}]*var\(--dz-logo-gry/.test(html), "pasek „Nowa wersja” (u samej góry): herb gry z ikony aplikacji zamiast piłki w złotym kółku");
  ok(/\.pobieranie \.nw-ikona \{[^}]*--dz-pilka/.test(html), "w trakcie pobierania aktualizacji toczy się piłka (postęp), po pobraniu — herb gry");
  const uzyte = [czytaj("app.json"), czytaj("scripts/build-strona.mjs"), czytaj("scripts/build-html.mjs")].join("\n");
  ok(!/ikona9-|android-icon-|assets\/icon\.png|assets\/favicon\.png/.test(uzyte) && /swiaty-180\.png/.test(uzyte), "ikony aplikacji tylko z nowym znakiem (assets/ikona/swiaty-*)");

  // ——— 5. 3D i ruch ———
  console.log("60.5 Tła 3D na żywo i przejścia");
  const kz = czytaj("src/ui/zawodnik/KarieraZawodnika.tsx");
  // 2.1.9: kariera zawodnika ma ten sam nagłówek kariery co menedżer (ds/naglowekKariery) — scena 3D zakładki w nim, także na telefonie
  ok(/<NaglowekKariery s=\{s\} zakladka=\{SCENA_ZAKLADKI\[zak\]/.test(kz) && /grafika3D\(\) \? <>\s*<ScenaNaglowka/.test(czytaj("src/ui/ds/naglowekKariery.tsx")), "kariera zawodnika: żywa scena 3D zakładki w nagłówku także na telefonie (ten sam ScenaNaglowka i nagłówek co u menedżera)");
  ok(/ograniczRuch\(\) \? "none"/.test(czytaj("src/ui/ds/komponenty.tsx")), "okna (ds Okno): bez animacji wjazdu przy „ogranicz ruch”");

  // ——— 6. 42b: skaner twarzy w obu kreatorach ———
  console.log("42b. Skaner twarzy — kreator zawodnika (kariera zawodnika) i kreator menedżera");
  const kw = czytaj("src/ui/zawodnik/KreatorWygladu.tsx");
  ok(/export function SkanerKreatora/.test(kw) && /<PrzyciskSkanera dna=\{k\.dnaW\}[^>]*onZastosuj=\{k\.setV\}/.test(kw), "SkanerKreatora: ten sam PrzyciskSkanera (ui/skaner), wynik → stan kreatora (setV)");
  ok(/<SkanerKreatora k=\{kw\} wiek=\{wiek \?\? 17\} rola=\{rolaTwarzy\} \/>/.test(czytaj("src/ui/zawodnik/KreatorZawodnika.tsx")), "kariera zawodnika: przycisk skanera na kroku „Twarz” kreatora zawodnika");
  ok(/<SkanerKreatora k=\{kw\} wiek=\{wiek\} rola="trener" \/>/.test(czytaj("src/ui/trener/KreatorMenedzera.tsx")), "kariera menedżera: przycisk skanera na kroku „Twarz” kreatora menedżera");
  ok(/<PrzyciskSkanera /.test(czytaj("src/ui/zawodnik/EdytorWygladu.tsx")) && /<EdytorWygladu /.test(czytaj("src/ui/trener/KreatorMenedzera.tsx")) && /<EdytorWygladuKreatora /.test(czytaj("src/ui/zawodnik/KreatorZawodnika.tsx")), "krok „Wygląd” obu kreatorów: skaner w edytorze wyglądu (jak dotąd)");
  // zapis: wynik skanu → suwaki → zapis kreatora = same liczby (tylkoZmiany), bez zdjęcia
  const { wartosciBazowe, tylkoZmiany } = await import("../../src/ui/zawodnik/wygladSchemat");
  const { scalSkan } = await import("../../src/ui/skaner/adapter");
  const baza = wartosciBazowe(777, 182, 18);
  const skan = { m_noseWidth: 0.31, m_jawWidth: -0.22, ksztaltGlowy: 0.4 } as Record<string, number>;
  const v = scalSkan({ ...baza }, { ...skan, zdjecie: Number.NaN } as Record<string, number>);
  const zap = tylkoZmiany(v, baza);
  ok(Object.values(zap.v).every((x) => typeof x === "number" && Number.isFinite(x)) && zap.v.m_noseWidth === 0.31 && !("zdjecie" in zap.v), "zapis kreatora po skanie: tylko parametry liczbowe (żadnych danych zdjęcia)");
  ok(/wyglad: kw\.zmiany \?\? undefined/.test(czytaj("src/ui/trener/KreatorMenedzera.tsx")) && /zmianyWygladu \? \{ wyglad: zmianyWygladu \}/.test(czytaj("src/ui/zawodnik/KreatorZawodnika.tsx")), "oba kreatory zapisują parametry wyglądu (wyglad) w danych postaci");
  const { skanerDostepny } = await import("../../src/ui/skaner/dostepnosc");
  ok(!skanerDostepny(), "bez przeglądarki (aplikacja natywna / brak WebAssembly) przycisk ukryty — zwykły kreator");
  const skanerUi = pliki(path.join(GRA, "src/ui/skaner")).map((f) => fs.readFileSync(f, "utf8")).join("\n");
  const fetche = [...skanerUi.matchAll(/fetch\(([^)]*)\)/g)].map((m) => m[1].trim());
  ok(fetche.every((a) => a === "url") && /const url = bazaSkanera\(\) \+ nazwa/.test(skanerUi) && !/method:\s*["']POST|XMLHttpRequest|sendBeacon|WebSocket|navigator\.share|FormData/i.test(skanerUi),
    "skaner: zdjęcie nie opuszcza urządzenia (jedyne pobieranie to pliki modelu z gry; brak wysyłki: POST/XHR/beacon/WebSocket/FormData)");

  console.log("\n— Ustawienia → Grafika: oszczędzanie baterii —");
  const wc = czytaj("src/ui/Wiecej.tsx");
  ok(/accessibilityLabel="Oszczędzanie baterii"/.test(wc) && /removeItem\("dz_bateria"\)/.test(wc) && /setItem\("dz_bateria", v\)/.test(wc) && /v === "1" \|\| v === "0" \? v : "auto"/.test(wc) && !/renderer\/scenaZywa/.test(wc),
    "oszczędzanie baterii: Auto / Wł. / Wył. — stan faktyczny (brak dz_bateria = „Auto”), zapis \"1\"/\"0\", Auto usuwa klucz; bez importu kodu renderera");

  console.log("\n— Runda 2: szybkość, przejścia, kolumny —");
  const sz = czytaj("src/ui/Sztab.tsx");
  ok(/const reszta = useOdroczone\(widoczny\)/.test(sz) && /!reszta \?/.test(sz) && /export function useOdroczone/.test(czytaj("src/ui/ds/listaStopniowa.ts")), "Sztab: personel, licencja i języki montowane po pierwszym obrazie okna (szybkie otwarcie)");
  ok((czytaj("src/ui/Tabela.tsx").match(/wierszWirtualny\(44\)/g) ?? []).length >= 2, "Tabela i strzelcy: wiersze poza ekranem nie są układane (content-visibility)");
  ok(/<FlatList/.test(czytaj("src/ui/Transfery.tsx")) && /<ListaWirtualna /.test(czytaj("src/ui/ds/arkusz.tsx")), "rynek transferowy (FlatList) i listy w arkuszach (ListaWirtualna) — wirtualne");
  ok(/<PrzejscieZakladki klucz=\{zak\} kierunek=\{kierZak\.current\}/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")), "kariera zawodnika: przejście przy zmianie zakładki (jak u menedżera; „ogranicz ruch” — bez ruchu)");
  ok(/<KolumnyUkladu maks=\{2\}>/.test(czytaj("src/ui/zawodnik/KontraktZawodnika.tsx")) && /<KolumnyUkladu maks=\{2\}>/.test(czytaj("src/ui/zawodnik/SzatniaZawodnika.tsx")) && /<KolumnyUkladu maks=\{2\}>/.test(czytaj("src/ui/Transfery.tsx")) && /<KolumnyUkladu maks=\{2\}>/.test(czytaj("src/ui/Reprezentacja.tsx")) && /<KolumnyUkladu maks=\{2\}>/.test(czytaj("src/ui/TaktykaPanel.tsx")),
    "tablet: dwie kolumny kart — kontrakt, szatnia i profil zawodnika, transfery, reprezentacje, taktyka");

  if (bledy.length) { console.log(`\nBŁĘDY (${bledy.length}):\n  ${bledy.join("\n  ")}`); process.exit(1); }
  console.log("\nOK — paczka P10");
  process.exit(0);
}
void main();
