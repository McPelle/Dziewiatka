// Regresja wydanych wersji — małe kontrole tych pozycji listy nowości (src/data/wersja.json → historia), które nie mają
// własnego testera. Każda sekcja to jedna wydana wersja („== 1.3 …”), każda kontrola woła PRAWDZIWĄ funkcję silnika
// (albo czysty moduł UI bez DOM) i sprawdza zachowanie z opisu poprawki — nie samo istnienie pliku. Stałe ziarna, bez sieci,
// bez przeglądarki. Pełna mapa „wersja → linia → tester/sekcja”: scripts/regresja/MAPA.md; uruchamia go razem z resztą
// testerów spoza łańcucha wydania scripts/regresja/wszystkie.sh.
//   npx tsx scripts/regresja/tester.ts [--tylko 1.3,1.6] [--bez-sezonu]
//   --bez-sezonu — pomija jedyną dłuższą kontrolę (jeden sezon „Dalej” w najniższej klasie: tabele dłuższych lig końcowe).
// Kod wyjścia 0 = wszystko zielone.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native, deterministyczny los)
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const arg = (n: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : undefined; };
const TYLKO = arg("tylko")?.split(",").map((x) => x.trim());
const BEZ_SEZONU = argv.includes("--bez-sezonu");
let testy = 0; const bledy: string[] = [];
let wersjaTeraz = "";
const ok = (w: boolean, t: string) => { testy++; console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy.push(`${wersjaTeraz}: ${t}`); };

/** Świat testowy (kariera menedżera): ścieżka krakow-i, klub gracza z podanego szczebla (1 = Ekstraklasa). */
function swiat(ziarno: number, poziom: number): StanGry {
  ustawZiarno(ziarno);
  const sc = SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0];
  const s = nowaGra("Jan Regresja", sc);
  const liga = s.ligi.find((l) => l.poziom === poziom) ?? s.ligi[s.ligi.length - 1];
  rozpocznijKariere(s, liga.kluby[0]);
  return s;
}
let _swiatB: StanGry | null = null;
const swiatB = () => (_swiatB ??= swiat(2026, 99)); // najniższa klasa ścieżki — klub amatorski gracza

type Sekcja = [wersja: string, tytul: string, f: () => void | Promise<void>];
const SEKCJE: Sekcja[] = [];
const sekcja = (w: string, t: string, f: () => void | Promise<void>) => SEKCJE.push([w, t, f]);

// ─────────────────────────────────────────────── 1.3 ───────────────────────────────────────────────
sekcja("1.3", "ekonomia niższych lig (ochrona małych meczów) i krótki cel zarządu w rozmowach", async () => {
  const { ochronaAI } = await import("../../src/engine/generatorFinansow/rownowaga");
  const naWidza = (p: number) => ochronaAI(1000, 1, p) / 1000;
  ok(naWidza(1) >= 10 && naWidza(4) >= 10, `szczebel centralny — ochrona jak firma ochroniarska (${naWidza(1)} / ${naWidza(4)} zł na widza)`);
  ok([5, 6, 7, 8, 9].every((p) => naWidza(p) <= 2), `IV liga i niżej — tańsza ochrona małych meczów (≤ 2 zł/widz: ${[5, 6, 7, 8, 9].map(naWidza).join(", ")})`);
  const { planZabezpieczenia } = await import("../../src/engine/bezpieczenstwo");
  const s = swiatB();
  const amator = s.kluby[s.mojKlub];
  const k = { ...amator, pojemnosc: 2500, poziom: 6 };
  const z = planZabezpieczenia(s, k, 80, false);
  const zc = planZabezpieczenia(s, { ...k, poziom: 3 }, 80, false);
  ok(!z.masowa && zc.masowa && z.minimum < zc.minimum && z.koszt < zc.koszt,
    `okręgówka na stadionie 2500 miejsc przy 80 widzach to nie impreza masowa (służby ${z.minimum} vs ${zc.minimum}, koszt ${z.koszt} vs ${zc.koszt} zł na szczeblu centralnym)`);
  const { celZarzaduKrotko } = await import("../../src/engine/generatorRozmow/silnik");
  ok(celZarzaduKrotko("Miejsce w pierwszej ósemce") === "w pierwszej ósemce", `cel miejsca w najniższej klasie w zdaniu rozmowy: „${celZarzaduKrotko("Miejsce w pierwszej ósemce")}”`);
  ok(celZarzaduKrotko("Awans") === "w strefie awansu" && celZarzaduKrotko("Puchary europejskie") === "w strefie pucharowej" && celZarzaduKrotko("Utrzymanie") === "nad kreską",
    "krótki cel zarządu: awans / puchary / utrzymanie");
  const { frekwencja, jestDerby } = await import("../../src/engine/derby");
  const kl = Object.values(s.kluby).filter((x) => x && x.poziom >= 5 && s.ligi[x.poziom - 1]?.kluby.includes(x.id));
  let para: [string, string] | null = null;
  for (const a of kl) { for (const b of kl) if (a.id !== b.id && a.poziom === b.poziom && jestDerby(s, a.id, b.id)) { para = [a.id, b.id]; break; } if (para) break; }
  if (para) {
    let zw = 0, db = 0;
    for (let i = 0; i < 20; i++) { ustawZiarno(700 + i); zw += frekwencja(s, para[0], para[1], 0); ustawZiarno(700 + i); db += frekwencja(s, para[0], para[1], 0.45); }
    const poj = s.kluby[para[0]].pojemnosc;
    ok(db >= zw && db / 20 <= poj, `derby niższej ligi: frekwencja wyższa niż zwykły mecz, ale nie ponad pojemność (${Math.round(zw / 20)} → ${Math.round(db / 20)} / ${poj})`);
  } else ok(false, "derby niższej ligi: brak pary derbowej w świecie testowym");
});

// ─────────────────────────────────────────────── 1.3.1 ───────────────────────────────────────────────
sekcja("1.3.1", "ekrany ładowane leniwie po aktualizacji: zamiast wiecznego kółka — ponowienie", async () => {
  const { bladKawalka, leniwy } = await import("../../src/ui/leniwe/leniwy");
  ok(bladKawalka(new Error("Failed to fetch dynamically imported module: https://x/_expo/static/js/web/Wiecej-abc.js"))
    && bladKawalka(new Error("Importing a module script failed.")) && bladKawalka({ message: "Loading chunk 12 failed" }),
  "błąd pobrania kawałka JS po wydaniu nowej wersji rozpoznany (Chrome, Safari, webpack)");
  ok(!bladKawalka(new Error("Cannot read properties of undefined (reading 'x')")), "zwykły błąd ekranu nie jest brany za brak nowej wersji");
  let proby = 0;
  const L = leniwy(() => { proby++; return proby === 1 ? Promise.reject(new Error("Failed to fetch dynamically imported module")) : Promise.resolve(() => null); });
  let pierwsza = false; try { await L.wczytaj(); } catch { pierwsza = true; }
  let druga = false; try { await L.wczytaj(); druga = true; } catch { /* */ }
  ok(pierwsza && druga && proby === 2, `po nieudanym pobraniu (np. bez internetu) „Spróbuj ponownie” pobiera kawałek jeszcze raz (prób: ${proby})`);
});

// ─────────────────────────────────────────────── 1.4 ───────────────────────────────────────────────
sekcja("1.4", "ekonomia klasy A/B i okręgówki (bez podwójnych wyjazdów); kluby komputera mają tydzień jak gracz", async () => {
  const { narzutGracza } = await import("../../src/engine/generatorFinansow/rownowaga");
  ok(narzutGracza("wyjazdy", 10_000, 8) === 0 && narzutGracza("wyjazdy", 10_000, 9) === 0,
    "klasa A i B: plan „Dojazdy na mecze” to te same dojazdy, które gra liczy — bez drugiego narzutu");
  ok(narzutGracza("wyjazdy", 10_000, 1) > 0, "Ekstraklasa: narzut planu na hotele i obozy zostaje (gra liczy tylko przejazd)");
  const { kosztBusa } = await import("../../src/engine/generatorZywegoSwiata/podroz");
  ok(kosztBusa(8, 100) < kosztBusa(7, 100) && kosztBusa(7, 100) < kosztBusa(5, 100), `bus w klasie A tańszy niż w okręgówce i IV lidze (100 km: ${kosztBusa(8, 100)} / ${kosztBusa(7, 100)} / ${kosztBusa(5, 100)} zł)`);
  const { treningiAI, tydzienKlubuAI } = await import("../../src/engine/rownowaga/morale");
  ok([1, 2, 3, 4, 5, 6, 7, 8, 9].map(treningiAI).join(",") === "5,5,4,4,3,3,2,2,2", "jednostki treningowe klubu AI w tygodniu = jak u gracza na szczeblu (5/4/3/2)");
  const s = swiat(14, 1);
  const ai = s.ligi[0].kluby.find((id) => id !== s.mojKlub)!;
  const k = s.kluby[ai];
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.kontuzja === 0);
  for (const z of kadra) z.morale = 50;
  const przed = kadra.reduce((a, z) => a + z.morale, 0);
  ustawZiarno(15); tydzienKlubuAI(s, ai, new Set(kadra.slice(0, 11).map((z) => z.id)), 1);
  const po = kadra.reduce((a, z) => a + z.morale, 0);
  ok(po > przed, `klub AI po wygranej: trening, wyróżnieni i szatnia podnoszą morale kadry (suma ${przed} → ${Math.round(po)})`);
  const moj = s.kluby[s.mojKlub]; const mz = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const mPrzed = mz.map((z) => z.morale).join(",");
  tydzienKlubuAI(s, s.mojKlub, new Set(), 1);
  ok(mz.map((z) => z.morale).join(",") === mPrzed, "klub gracza nie dostaje „tygodnia AI” podwójnie (ma własny tydzień w dzien.ts)");
});

// ─────────────────────────────────────────────── 1.5 ───────────────────────────────────────────────
sekcja("1.5", "finanse klas A i B: koszt utrzymania boiska", async () => {
  const { KOSZTY_TYP, KOD_KOSZTU } = await import("../../src/engine/generatorFinansow/stawki");
  const ob = KOD_KOSZTU.indexOf("obiekt");
  ok(KOSZTY_TYP[8][ob] === KOSZTY_TYP[7][ob] && KOSZTY_TYP[8][ob] >= 5000, `boisko klasy B kosztuje tyle co w klasie A (${KOSZTY_TYP[8][ob]} = ${KOSZTY_TYP[7][ob]} zł/sezon)`);
});

// ─────────────────────────────────────────────── 1.6 ───────────────────────────────────────────────
sekcja("1.6", "ekonomia niższych lig, Piłkarz Miesiąca za końcówkę rundy, trener AI pod rywala", async () => {
  const { PREMIA_ZA_GOLA, DIETA_AMATORA, klasaAmatorska } = await import("../../src/engine/generatorFinansow/stawki");
  ok(PREMIA_ZA_GOLA[3] === 500 && PREMIA_ZA_GOLA[2] > PREMIA_ZA_GOLA[3], `III liga: premia za gola 500 zł (wcześniej 2000; 2. Liga ${PREMIA_ZA_GOLA[2]} zł)`);
  const { placeWyplacane } = await import("../../src/engine/generatorFinansow/budzet");
  const s = swiatB();
  const lA = s.ligi.find((l) => klasaAmatorska(l.nazwa) === "A");
  if (!lA) ok(false, "klasa A w świecie testowym");
  else {
    const kl = s.kluby[lA.kluby.find((id) => id !== s.mojKlub)!];
    const am = kl.zawodnicy.map((id) => s.zawodnicy[id]).find((z) => z?.kontraktTyp === "amator");
    if (!am) ok(false, "amator w klubie klasy A");
    else {
      const p0 = am.pensja, sam = { ...kl, zawodnicy: [am.id] };
      am.pensja = 3; const nisko = placeWyplacane(s, sam);
      am.pensja = 95; const wysoko = placeWyplacane(s, sam);
      am.pensja = p0;
      const [od, doo] = DIETA_AMATORA.A;
      ok(nisko === od && wysoko === doo, `klasa A: dieta za mecz w widełkach szczebla ${od}–${doo} zł bez względu na „pensję” ze wzoru (3 → ${nisko}, 95 → ${wysoko})`);
    }
  }
  const { miesiaceKolejek } = await import("../../src/engine/nagrody");
  const d = (dz: number, m: number, r = 2026) => new Date(r, m - 1, dz);
  const daty = [d(4, 10), d(11, 10), d(18, 10), d(25, 10), d(1, 11), d(8, 11), d(15, 11), d(22, 11), d(29, 11), d(6, 12), d(7, 3, 2027), d(14, 3, 2027)];
  const m = miesiaceKolejek(daty);
  ok(m[9] === m[8] && /listopad–grudzień 2026/.test(m[9]), `samotna końcówka rundy (6 grudnia) liczona razem z listopadem: „${m[9]}”`);
  ok(m[0] !== m[4] && m[10] !== m[9], `pozostałe miesiące osobno („${m[0]}”, „${m[4]}”, „${m[10]}”)`);
  const { formacjaAIPodRywala } = await import("../../src/engine/rownowaga/formacjaAI");
  const sE = swiat(31, 1);
  const kluby = sE.ligi[0].kluby.filter((id) => id !== sE.mojKlub);
  let rozne = 0, det = true;
  for (const a of kluby.slice(0, 8)) {
    const f = new Set<string>();
    for (const b of kluby) if (b !== a) { const x = formacjaAIPodRywala(sE, a, b); if (x !== formacjaAIPodRywala(sE, a, b)) det = false; f.add(x); }
    if (f.size >= 2) rozne++;
  }
  ok(det, "ustawienie trenera AI pod rywala deterministyczne (ta sama para → ta sama formacja)");
  ok(rozne >= 1, `trenerzy AI zmieniają ustawienie zależnie od rywala (${rozne}/8 klubów Ekstraklasy używa ≥ 2 formacji)`);
});

sekcja("1.6", "tabele dłuższych lig są końcowe w chwili zakończenia sezonu gracza (jeden sezon „Dalej”)", async () => {
  if (BEZ_SEZONU) { console.log("  (pominięte: --bez-sezonu)"); return; }
  const s = swiat(2026, 99);
  const mojaLiga = s.ligi.find((l) => l.kluby.includes(s.mojKlub))!;
  const dluzsze = s.ligi.filter((l) => l.terminarz.length > mojaLiga.terminarz.length);
  let dni = 0; while (!s.koniecSezonu && dni < 420) { dalejDzien(s); dni++; }
  ok(!!s.koniecSezonu, `sezon najniższej klasy dobiega końca samym „Dalej” (${dni} dni)`);
  const niedograne = s.ligi.filter((l) => l.terminarz.some((_, r) => !(l.wyniki[r]?.length)));
  ok(dluzsze.length === 0 || niedograne.length === 0, `ligi dłuższe od ligi gracza (${dluzsze.length}: ${dluzsze.map((l) => `${l.nazwa} ${l.terminarz.length} kol.`).slice(0, 3).join(", ")}) rozegrane do końca: niedograne ${niedograne.map((l) => l.nazwa).join(", ") || "0"}`);
});

// ─────────────────────────────────────────────── 1.8 ───────────────────────────────────────────────
sekcja("1.8", "ustawienia komentarza: głos / wyłączony, tempo, bez napisów na ekranie", async () => {
  const mapa = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mapa.get(k) ?? null, setItem: (k: string, v: string) => void mapa.set(k, v), removeItem: (k: string) => void mapa.delete(k) };
  const K = await import("../../src/ui/komentarz3d/ustawienia");
  ok(K.trybKomentarza() === "glos" && K.komentarzGlos(), "domyślnie głos komentatorów");
  ok(!/<Text|setLinie/.test((await import("fs")).readFileSync((await import("path")).join(__dirname, "../../src/ui/komentarz3d/NapisyKomentarza.tsx"), "utf8")), "słów komentatorów nie ma na ekranie");
  const wyn: string[] = [];
  for (const t of ["wyl", "glos"] as const) { K.ustawTrybKomentarza(t); wyn.push(`${K.trybKomentarza()}:${+K.komentarzGlos()}`); }
  for (const stary of ["napisy", "oba"]) { mapa.set("dz_komentarz3d", stary); wyn.push(`${stary}→${K.trybKomentarza()}`); }
  ok(wyn.join(" ") === "wyl:0 glos:1 napisy→glos oba→glos", `wybór trybu zapamiętany i działa (${wyn.join(" ")})`);
  K.ustawTempoKomentarza(2); const t1 = K.tempoKomentarza(); K.ustawTempoKomentarza(0.1); const t2 = K.tempoKomentarza();
  ok(t1 === 1.3 && t2 === 0.8, `tempo głosu w granicach 0,8–1,3 (${t1}, ${t2})`);
  ok(K.NAZWY_TRYBOW.length === 2, "włączony / wyłączony w ustawieniach");
  delete (globalThis as { localStorage?: unknown }).localStorage;
});

// ─────────────────────────────────────────────── 1.11.2 / 2.0.4 ───────────────────────────────────────────────
sekcja("1.11.2", "kreator klubu: każdy archetyp ma swoją ikonę (to samo w 2.0.4)", async () => {
  const { ARCHETYPY } = await import("../../src/engine/tworzenieKlubu");
  const ik = ARCHETYPY.map((a) => a.et.split(" ")[0]);
  ok(ARCHETYPY.length === 6 && new Set(ik).size === 6, `6 archetypów, 6 różnych ikon (${ik.join(" ")})`);
  const fs = await import("node:fs"); const path = await import("node:path");
  const ikona = fs.readFileSync(path.join(__dirname, "../../src/ui/Ikona.tsx"), "utf8");
  const brak = ik.filter((e) => !ikona.includes(`"${e}"`));
  ok(brak.length === 0, `każda ikona archetypu ma wektorowy odpowiednik w ui/Ikona.tsx (brak: ${brak.join(" ") || "0"})`);
});

// ─────────────────────────────────────────────── 2.0.0 ─────────────────
sekcja("2.0.0", "kariera zawodnika: postać gracza bez klubu nie trafia do klubu AI z puli wolnych (decyduje gracz)", async () => {
  const { indeksWolnegoAI } = await import("../../src/engine/rownowaga/szczeble");
  const s = swiat(2001, 99);
  const k = s.kluby[s.ligi[s.ligi.length - 1].kluby.find((id) => id !== s.mojKlub)!];
  const z = s.zawodnicy[k.zawodnicy.find((id) => s.zawodnicy[id]?.poz !== "BR")!];
  k.zawodnicy = k.zawodnicy.filter((id) => id !== z.id); z.klubId = null; s.wolni = [z.id, ...s.wolni.filter((id) => id !== z.id)];
  const tylkoOn = (x: { id: string }) => x.id === z.id;
  ok(indeksWolnegoAI(s, k, tylkoOn, () => 0.5) === 0, "kontrola: zwykły wolny zawodnik jest do wzięcia przez klub AI");
  (s as unknown as { karieraZawodnika: { zawodnikId: string } }).karieraZawodnika = { zawodnikId: z.id };
  ok(indeksWolnegoAI(s, k, tylkoOn, () => 0.5) === -1, "postać gracza (wolna po wygaśnięciu umowy) pominięta przez klub AI — przełom sezonu 2045 w test_starzenie");
});

// ─────────────────────────────────────────────── każda wydana wersja ───────────────────────────────────────────────
sekcja("2.1.21", "czerwone kartki zależne od poziomu ligi — ta sama tabela w symulacji i na żywo", async () => {
  const fs = await import("node:fs"); const path = await import("node:path");
  const { KALIBRACJA } = await import("../../src/engine/kalibracja");
  const T = KALIBRACJA.kartki.czerwoneSzczebla;
  ok(T.length === 9 && T[1] > T[2] && T[2] > T[3] && T[0] < T[1], `współczynnik czerwonych wg szczebla: ${T.join(" / ")}`);
  const src = (f: string) => fs.readFileSync(path.join(__dirname, "../../src/engine", f), "utf8");
  ok(["mecz.ts", "meczNaZywo.ts"].every((f) => src(f).includes("czerwoneSzczebla")), "oba silniki meczu czytają tę samą tabelę");
});

sekcja("2.1.25", "rozmowa o stałych fragmentach: wybór na mecz ≠ rola na dwa miesiące, bez drugiej takiej prośby", async () => {
  const P = await import("../../src/engine/szatnia/prosby"); const { stanSzatni, dzienGry } = await import("../../src/engine/szatnia/stan");
  const s = swiat(2125, 1); const zid = s.taktyka.sklad.find((id) => s.zawodnicy[id]?.poz === "NAP")!;
  const pr = { temat: "rola", rola: "karne" } as never;
  s.wykonawcy = { ...(s.wykonawcy ?? {}), karne: zid }; s.taktyka.auto = true;
  ok(P.faktyProsby(s, zid, pr, "spokojnie").przedluzenieSfg === true && !P.ocenProsbe(s, zid, pr).blokada, "wykonawca wybrany na jeden mecz może prosić o rolę na stałe (rozmowa o przedłużeniu)");
  const U = stanSzatni(s).ustalenia; U[zid] = [...(U[zid] ?? []), { typ: "sfg", rodzaj: "karne", doDnia: dzienGry(s) + 60 } as never];
  ok(!!P.ocenProsbe(s, zid, pr).blokada, `ustalona rola blokuje drugą prośbę („${P.ocenProsbe(s, zid, pr).blokada}”)`);
  U[zid] = [{ typ: "sfg", rodzaj: "karne", doDnia: dzienGry(s) } as never];
  ok(!P.ocenProsbe(s, zid, pr).blokada, "po upływie dwóch miesięcy można prosić znowu");
});

sekcja("2.1.26", "stadion Lecha: niebieskie krzesełka i jasny dach", async () => {
  const { ksztaltStadionu } = await import("../../src/data/ksztaltyStadionow");
  const k = ksztaltStadionu("Lech Poznań"); const j = JSON.stringify(k ?? {});
  const kolory = (j.match(/#[0-9a-f]{6}/gi) ?? []); const nieb = kolory.filter((c) => parseInt(c.slice(5, 7), 16) > parseInt(c.slice(1, 3), 16) + 40);
  ok(nieb.length >= 4, `krzesełka w odcieniach niebieskiego (${nieb.join(", ")})`);
  const d = /"dachKolor":"#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})"/i.exec(j);
  ok(!!d && [1, 2, 3].every((i) => parseInt(d[i], 16) > 190), `dach jasny (${d?.[0] ?? "brak"})`);
});

sekcja("2.1.27", "plaża: letni ubiór kibiców z temperatury", async () => {
  const U = await import("../../src/ui/three/zasoby/ubiorKibicow");
  ok(U.zimaZTemperatury(25) === 0 && U.zimaZTemperatury(3) === 1, "25 °C — bez zimowych ubrań, 3 °C — zimowe");
  ok(U.czapkiZDaty(new Date(2026, 6, 15)) === 0, "lipiec — bez zimowych czapek");
  ok("uLato" in U.U_UBIOR, "letni ubiór tłumu (szorty, klapki) w shaderze trybun");
});

sekcja("2.1.28", "prawdziwy rok założenia ośmiu klubów", async () => {
  const { rokZalozenia } = await import("../../src/data/zalozenie");
  const R: [string, number][] = [["Farmacja Tarchomin", 1948], ["Legsad Kościelec", 1993], ["Partyzant Leszno", 1934], ["Polonia Andrzejów", 1947], ["Sparta Zebrzydowa", 1951], ["Stal Pleszew", 1927], ["Walka Kosów", 2001], ["Soła Łęki", 1949]];
  const zle = R.filter(([n, r]) => rokZalozenia(n) !== r);
  ok(zle.length === 0, `8 klubów z rokiem z oficjalnej strony (złe: ${zle.map((x) => x[0]).join(", ") || "0"})`);
});

sekcja("wszystkie", "każda wydana wersja ma w MAPA.md wiersz na każdą linię nowości, a każdy wskazany tester istnieje i jest uruchamiany", async () => {
  const fs = await import("node:fs"); const path = await import("node:path");
  const GRA = path.join(__dirname, "../..");
  const W = JSON.parse(fs.readFileSync(path.join(GRA, "src/data/wersja.json"), "utf8")) as { numer: string; wydana?: boolean; coNowego: string[]; historia: { numer: string; coNowego: string[] }[] };
  const wydane = [...W.historia];
  if (W.wydana && !wydane.some((h) => h.numer === W.numer)) wydane.push({ numer: W.numer, coNowego: W.coNowego });
  const mapa = fs.readFileSync(path.join(__dirname, "MAPA.md"), "utf8");
  const wiersze = new Map<string, string[]>();
  let teraz: string | null = null;
  for (const l of mapa.split("\n")) {
    const h = /^## (\d+(?:\.\d+)+) \(\d\d\.\d\d\.\d{4}/.exec(l); if (h) { teraz = h[1]; wiersze.set(teraz, []); continue; }
    if (/^## /.test(l)) { teraz = null; continue; } // sekcje robocze sesji — poza listą nowości
    if (teraz && /^\| \d+ \|/.test(l)) wiersze.get(teraz)!.push(l);
  }
  const brak = wydane.filter((h) => (wiersze.get(h.numer)?.length ?? 0) !== h.coNowego.length).map((h) => `${h.numer} (linii ${h.coNowego.length}, w mapie ${wiersze.get(h.numer)?.length ?? 0})`);
  ok(brak.length === 0, `${wydane.length} wydanych wersji — każda linia nowości ma wiersz w scripts/regresja/MAPA.md (brakuje: ${brak.join(", ") || "0"})`);
  const sh = fs.readFileSync(path.join(__dirname, "wszystkie.sh"), "utf8");
  const lancuch = /\[łańcuch\]/;
  const zle = new Set<string>();
  for (const l of mapa.split("\n").filter((x) => /^\| \d+ \|/.test(x))) for (const m of l.matchAll(/`([^`(]+?)(?: \([^`]*\))?` \[([^\]]+)\]/g)) {
    const t = m[1].trim();
    if (t === "regresja") continue;
    const plik = fs.existsSync(path.join(GRA, "scripts", t, "tester.ts")) || fs.existsSync(path.join(GRA, "scripts", `${t}.ts`));
    const uruchamiany = lancuch.test(`[${m[2]}]`) || sh.includes(`\n${t}/tester.ts`) || sh.includes(`\n${t}.ts`);
    if (!plik || !uruchamiany) zle.add(t);
  }
  ok(zle.size === 0, `każdy tester z mapy istnieje i jest w łańcuchu albo w wszystkie.sh (złe: ${[...zle].join(", ") || "0"})`);
  const wiz = [...wiersze.values()].flat().filter((l) => /\| wizualne — bramka zrzutów \|$/.test(l)).length;
  const razem = [...wiersze.values()].flat().length;
  ok(wiz / Math.max(1, razem) < 0.08, `czysto wizualnych (tylko bramka zrzutów) najwyżej 8% linii (${wiz}/${razem})`);
});

async function main() {
  const t0 = performance.now(); // Date.now podmienia ustawZiarno
  for (const [w, t, f] of SEKCJE) {
    if (TYLKO && !TYLKO.includes(w)) continue;
    wersjaTeraz = w;
    console.log(`\n== ${w} — ${t}`);
    try { await f(); } catch (e) { ok(false, `wyjątek: ${(e as Error)?.stack?.split("\n").slice(0, 3).join(" | ") ?? e}`); }
  }
  console.log(`\n${bledy.length ? "BŁĘDY" : "OK"} — ${testy - bledy.length}/${testy} kontroli (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
  for (const b of bledy) console.log(`  ✗ ${b}`);
  process.exit(bledy.length ? 1 : 0);
}
main();
