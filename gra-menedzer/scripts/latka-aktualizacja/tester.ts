// Tester łatki „punkt 44” — aktualizacja gry jednym zamachem (zgłoszenie: „po nocy z kilkunastoma łatkami ciągle klikam
// »Uruchom ponownie«”). Atrapa przeglądarki (atrapa.ts) z PRAWDZIWYM kodem wydania: sw.js (scripts/paczka/serviceWorker.mjs),
// index.html (scripts/paczka/indexHtml.mjs → pasekAktualizacji.js + aktualizacja.js), wersja-gry.json — składane przez
// scripts/paczka/wydanie.mjs dokładnie jak w scripts/build-strona.mjs. Sztuczne wydania 1.0.1 … 1.0.14 (kod startowy i część
// zmieniają się w każdym wydaniu, część wspólna, manifest, ikona i model 3D — nie).
//   npx tsx scripts/latka-aktualizacja/tester.ts
// Scenariusze:
//  1. 10 łatek przespanych → jedno przejście prosto na najnowszą, postęp z bajtów rośnie do 100%, 0 kliknięć, stara gra nie startuje
//  2. nowa łatka w trakcie pobierania → przejście na nią bez drugiego kliknięcia (pośrednia nigdy nie startuje)
//  3. offline / „lie-fi” → start zapamiętanej wersji bez czekania dłużej niż limit; pobieranie w tle; następny start już w nowej
//  4. przerwane pobieranie → start obecnej wersji, potem wznowienie od miejsca przerwania (pobrane pliki nie są pobierane drugi raz)
//  5. łatka w trakcie meczu → pasek dopiero na zwykłym ekranie, blokada 1,5 s, jedno kliknięcie, zapis kariery przed przeładowaniem
//  6. 2 łatki w trakcie gry → jeden pasek „gotowa”, jedno kliknięcie, od razu najnowsza
//  7. powrót do aplikacji w menu → aktualizacja od razu (0 kliknięć); wolne łącze → „Wolne połączenie…” i „Zagraj w obecnej wersji”
//  8. pierwsze uruchomienie jak dziś; zapisy kariery, pamięć głosów i skanera nietknięte we wszystkich scenariuszach
import { createHash } from "node:crypto";
import fs from "node:fs"; import path from "node:path";
import { pathToFileURL } from "node:url";
import { Przegladarka, bajtyLosowe, ZAKRES, type Strona } from "./atrapa";

const GRA = path.resolve(__dirname, "../..");
const sha = (b: Buffer | string, n = 16) => createHash("sha1").update(b).digest("hex").slice(0, n);
const spij = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
let bledy = 0, testow = 0;
const ok = (w: unknown, t: string) => { testow++; if (w) console.log(`  ✓ ${t}`); else { bledy++; console.log(`  ✗ ${t}`); } };
const MB = (b: number) => (b / 1048576).toFixed(2);

type Wydanie = { k: number; numer: string; wersja: string; pliki: Map<string, Buffer>; start: string; czesc: string; razem: number };
const CZESC_B = 3_000_000, START_B = 300_000;
let zlozWersje: any;
const wydania = new Map<number, Wydanie>();
function wydanie(k: number, czesc = CZESC_B): Wydanie {
  if (wydania.has(k)) return wydania.get(k)!;
  const numer = `1.0.${k}`, pliki = new Map<string, Buffer>();
  const js = (n: string, b: Buffer) => { const f = `${n}-${sha(b)}.js`; pliki.set("./_expo/static/js/web/" + f, b); return f; };
  const start = js("index", Buffer.concat([Buffer.from(`/* start ${numer} */`), bajtyLosowe(START_B, "start" + k)]));
  const wspolna = js("wspolna", bajtyLosowe(1_500_000, "wspolna"));
  const cz = js("czesc", bajtyLosowe(czesc, "czesc" + k));
  pliki.set("./manifest.webmanifest", Buffer.from('{"name":"Dziewiątka"}'));
  pliki.set("./ikona-180.png", bajtyLosowe(40_000, "ikona"));
  pliki.set("./3d/model-4db4e6fba3.glb", bajtyLosowe(600_000, "glb"));
  pliki.set("./assets/herby/herb.webp", bajtyLosowe(20_000, "herb"));
  pliki.set("./index.html", Buffer.alloc(0));
  const w = zlozWersje({ pliki: [...pliki.keys()], czytaj: (p: string) => pliki.get(p)!, rozmiar: (p: string) => pliki.get(p)!.length,
    startowe: [start], leniwe: [wspolna, cz], paczki: [], hash: sha(start + cz, 10), numer, wIk: "1", ikonaStartu: "./ikona-180.png" });
  pliki.set("./index.html", Buffer.from(w.html)); pliki.set("./sw.js", Buffer.from(w.sw)); pliki.set("./wersja-gry.json", Buffer.from(w.json));
  const W: Wydanie = { k, numer, wersja: w.wersja, pliki, start: "./_expo/static/js/web/" + start, czesc: "./_expo/static/js/web/" + cz, razem: JSON.parse(w.json).bajty };
  wydania.set(k, W); return W;
}
const CFG = { limit: 3500, przycisk: 20000, wTrakcie: 400, pierwsze: 300, wTle: 3_600_000, ponowSiec: 60000 };

async function czekajNa(f: () => unknown, ms: number, opis: string) {
  const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await spij(10); }
  console.log(`    (nie doczekano: ${opis} w ${ms} ms)`); return false;
}
const grajaca = (P: Przegladarka) => P.strony.find((s) => !s.zamknieta && s.gra);

/** przeglądarka z zainstalowaną wersją k (pierwsze uruchomienie, service worker aktywny, gra działa); dane gracza zapisane */
async function zainstalowana(k: number, cfg: Record<string, number> = {}) {
  const P = new Przegladarka(); P.cfg = { ...CFG, ...cfg };
  for (const [n, w] of wydania) P.serwer.dodaj(w.wersja, w.pliki);
  P.serwer.wydaj(wydanie(k).wersja);
  const s = await P.otworz();
  await czekajNa(() => s.gra && P.rej?.active?.state === "activated" && s.kontroler, 15000, "pierwsza instalacja");
  // dane gracza: kariera (localStorage), głosy i skaner (własne pamięci — nie są częścią wersji)
  P.trwala.setItem("dz_kariera", "kariera-Legia-sezon-2027");
  await (await P.caches.open("dz-glosy-1")).put(ZAKRES + "glosy/pl.onnx", new Response("model-glosu"));
  await (await P.caches.open("dz-skaner-modele")).put(ZAKRES + "skaner/detektor.task", new Response("model-skanera"));
  return { P, s };
}
async function daneNietkniete(P: Przegladarka, opis: string) {
  const g = await (await P.caches.open("dz-glosy-1")).match(ZAKRES + "glosy/pl.onnx"), sk = await (await P.caches.open("dz-skaner-modele")).match(ZAKRES + "skaner/detektor.task");
  ok(P.trwala.getItem("dz_kariera") === "kariera-Legia-sezon-2027" && (await g?.text()) === "model-glosu" && (await sk?.text()) === "model-skanera", `${opis}: zapis kariery, pamięć głosów i skanera nietknięte`);
}
/** próbki ekranu aktualizacji (napis, szczegół, szerokość paska) co 15 ms */
function nagrywaj(P: Przegladarka) {
  const proby: { t: number; napis: string; szczegol: string; pasek: number; etap: string; strona: number }[] = []; let stop = false;
  (async () => { while (!stop) { const s = P.strona; if (s) { const n = s.dok.getElementById("aktNapis"), d = s.dok.getElementById("aktSzczegol"), p = s.dok.getElementById("aktPasek");
    if (n?.widoczny) proby.push({ t: Date.now(), napis: n.textContent, szczegol: d?.textContent ?? "", pasek: parseFloat(p?.style.width ?? "0"), etap: s.A?.etap, strona: s.nr }); } await spij(15); } })();
  return { proby, koniec: () => { stop = true; } };
}
const procent = (t: string) => { const m = /— (\d+)%$/.exec(t); return m ? +m[1] : /Uruchamianie/.test(t) ? 100 : null; };
const bezSw = (P: Przegladarka) => [...P.serwer.bajtyPliku].filter(([p]) => !/sw\.js$|wersja-gry\.json$/.test(p)).reduce((a, [, b]) => a + b, 0); // pliki gry (bez sw.js i wersja-gry.json)
const pobraneZ = (P: Przegladarka, k: number) => P.serwer.pobrane.filter((p) => [...wydanie(k).pliki.keys()].includes(p) && /_expo/.test(p) && !/wspolna/.test(p));

// ───────────────────────── 1 ─────────────────────────
async function s1() {
  console.log("\n1. Gracz spał — wyszło 10 łatek (1.0.2 … 1.0.11); rano jedno otwarcie gry");
  const { P } = await zainstalowana(1);
  await P.zamknijWszystko();
  P.serwer.predkosc = 2 * 1048576; // 2 MB/s — żeby postęp miał wiele kroków
  for (let k = 2; k <= 11; k++) P.serwer.wydaj(wydanie(k).wersja); // kolejne wydania na serwerze (zostaje tylko ostatnie)
  P.serwer.zeruj(); const instPrzed = P.rej!.instalacje.length;
  const nagr = nagrywaj(P); const t0 = Date.now();
  const s = await P.otworz();
  const doszlo = await czekajNa(() => grajaca(P)?.numer === "1.0.11", 30000, "start 1.0.11");
  nagr.koniec(); const czas = Date.now() - t0;
  const W = wydanie(11), proby = nagr.proby, ost = proby[proby.length - 1];
  console.log(`  ${P.dziennik.slice(-4).join(" · ")}`);
  console.log(`  czas do gry w nowej wersji: ${(czas / 1000).toFixed(1)} s, pobrano ${MB(P.serwer.bajty)} MB, próbek ekranu: ${proby.length}`);
  for (const p of proby.filter((_, i) => i % Math.max(1, Math.floor(proby.length / 6)) === 0).concat(ost ? [ost] : [])) console.log(`    „${p.napis} — ${p.szczegol}” (pasek ${p.pasek.toFixed(0)}%)`);
  ok(doszlo, "gra uruchomiła się w NAJNOWSZEJ wersji 1.0.11");
  ok(s.gra === null, "stara wersja 1.0.1 w ogóle nie wystartowała (ekran aktualizacji zamiast gry)");
  ok(P.klikniecia.length === 0, `zero kliknięć (${P.klikniecia.length})`);
  ok(P.przeladowania === 1, `dokładnie jedno przejście (przeładowanie) — ${P.przeladowania}`);
  ok(P.strony.map((x) => x.numer).join(",") === "1.0.1,1.0.1,1.0.11", `otwarte strony: ${P.strony.map((x) => x.numer).join(" → ")} (żadnej pośredniej)`);
  ok(P.rej!.instalacje.slice(instPrzed).join() === W.wersja, `zainstalowana tylko najnowsza (${P.rej!.instalacje.slice(instPrzed).length} instalacja)`);
  ok([2, 3, 4, 5, 6, 7, 8, 9, 10].every((k) => pobraneZ(P, k).filter((p) => !wydanie(11).pliki.has(p)).length === 0), "żaden plik wersji pośrednich nie został pobrany");
  const brakujace = W.pliki.get(W.start)!.length + W.pliki.get(W.czesc)!.length + W.pliki.get("./index.html")!.length * 2; // „./” i index.html
  const razem = s.A.postep?.razem ?? 0;
  ok(razem === brakujace, `MB na ekranie = suma brakujących plików nowej wersji: ${MB(razem)} MB (oczekiwane ${MB(brakujace)} MB; cała wersja ${MB(W.razem)} MB)`);
  ok(bezSw(P) === brakujace, `pobrano z sieci dokładnie tyle, ile pokazał pasek: ${MB(bezSw(P))} MB + sw.js i wersja-gry.json ${((P.serwer.bajty - bezSw(P)) / 1024).toFixed(0)} kB (manifest, ikony i model 3D skopiowane z poprzedniej wersji)`);
  ok(proby.length > 5 && proby.every((p) => /^Aktualizacja do wersji 1\.0\.11$/.test(p.napis)), `napis „Aktualizacja do wersji 1.0.11” (${proby.length} próbek)`);
  ok(proby.some((p) => /^Pobieranie \d+,\d \/ \d+,\d MB — \d+%$/.test(p.szczegol)), "szczegół „Pobieranie 1,2 / 3,4 MB — 35%”");
  const hist: [number, string, number, string][] = s.A.historia ?? []; // każdy stan ekranu (aktualizacja.js), także ostatnie ms przed przeładowaniem
  const pr = hist.map((h) => procent(h[1])).filter((x): x is number => x !== null);
  ok(pr.length > 4 && pr.every((x, i) => i === 0 || x >= pr[i - 1]) && hist.every((h, i) => i === 0 || h[2] >= hist[i - 1][2]) && proby.every((p, i) => i === 0 || p.pasek >= proby[i - 1].pasek), `procent i pasek rosną monotonicznie: ${[...new Set(pr)].join(" → ")}`);
  ok(pr[pr.length - 1] === 100 && hist[hist.length - 1][2] === 1 && hist[hist.length - 1][1] === "Uruchamianie nowej wersji…", `na końcu 100% i „${hist[hist.length - 1]?.[1]}”`);
  const bp = s.A.probki.map((x: number[]) => x[1]);
  ok(bp.every((x: number, i: number) => i === 0 || x >= bp[i - 1]) && bp[bp.length - 1] === razem, `bajty z service workera rosną do sumy (${bp.length} komunikatów postępu)`);
  ok(s.A.sprawdzenieMs < CFG.limit, `sprawdzenie wersji: ${s.A.sprawdzenieMs} ms (limit ${CFG.limit} ms)`);
  await daneNietkniete(P, "po 10 łatkach");
  const kl = await P.caches.keys();
  ok(kl.filter((k) => k.startsWith("dz-rdzen-")).join() === "dz-rdzen-" + W.wersja, `po przejściu jedna wersja rdzenia w pamięci (${kl.join(", ")})`);
}

// ───────────────────────── 2 ─────────────────────────
async function s2() {
  console.log("\n2. W trakcie pobierania 1.0.11 wychodzi 1.0.12");
  const { P } = await zainstalowana(1); await P.zamknijWszystko();
  P.serwer.predkosc = 1.5 * 1048576; P.serwer.wydaj(wydanie(11).wersja); P.serwer.zeruj();
  const nagr = nagrywaj(P);
  const s = await P.otworz();
  await czekajNa(() => s.A.postep && s.A.postep.bajty > s.A.postep.razem * 0.3, 15000, "30% pobierania 1.0.11");
  const w30 = s.A.postep ? Math.round(100 * s.A.postep.bajty / s.A.postep.razem) : -1;
  P.serwer.wydaj(wydanie(12).wersja);
  const doszlo = await czekajNa(() => grajaca(P)?.numer === "1.0.12", 30000, "start 1.0.12"); nagr.koniec();
  console.log(`  ${P.dziennik.slice(-3).join(" · ")}; zdarzenia: ${s.A.zdarzenia.map((z: [number, string]) => z[1]).filter((t: string) => /wyszła|przerywam|gotowa|aktywacja/.test(t)).join(" · ")}`);
  ok(doszlo, `łatka 1.0.12 wydana przy ${w30}% pobierania 1.0.11 → gra startuje w 1.0.12`);
  ok(P.klikniecia.length === 0 && P.przeladowania === 1, `zero kliknięć, jedno przejście (${P.klikniecia.length} / ${P.przeladowania})`);
  ok(!P.strony.some((x) => x.numer === "1.0.11"), "wersja pośrednia 1.0.11 nigdy nie wystartowała");
  ok(P.rej!.aktywacje.slice(-1)[0] === wydanie(12).wersja && !P.rej!.aktywacje.includes(wydanie(11).wersja), "aktywowana tylko 1.0.12 (instalacja 1.0.11 przerwana)");
  ok(nagr.proby.some((p) => /1\.0\.11/.test(p.napis)) && nagr.proby[nagr.proby.length - 1].napis.includes("1.0.12"), "ekran przełączył się z „do wersji 1.0.11” na „do wersji 1.0.12”");
  await daneNietkniete(P, "po zmianie celu w trakcie pobierania");
}

// ───────────────────────── 3 ─────────────────────────
async function s3() {
  console.log("\n3. Offline i „lie-fi” (sieć jest, ale nie odpowiada)");
  {
    const { P } = await zainstalowana(1); await P.zamknijWszystko();
    P.serwer.wydaj(wydanie(2).wersja); P.serwer.online = false;
    const t0 = Date.now(); await P.otworz(); await czekajNa(() => grajaca(P), 5000, "start offline"); const ms = Date.now() - t0;
    ok(grajaca(P)?.numer === "1.0.1" && ms < 300, `offline: gra startuje od razu w zapamiętanej wersji (${ms} ms)`);
    await daneNietkniete(P, "offline");
  }
  {
    const { P } = await zainstalowana(1); await P.zamknijWszystko();
    P.serwer.wydaj(wydanie(2).wersja); P.serwer.zawieszony = true;
    const t0 = Date.now(); const s = await P.otworz(); await czekajNa(() => grajaca(P), 8000, "start przy lie-fi"); const ms = Date.now() - t0;
    ok(grajaca(P)?.numer === "1.0.1" && ms <= CFG.limit + 300, `lie-fi: start zapamiętanej wersji po limicie sprawdzenia (${ms} ms ≤ ${CFG.limit} ms + 0,3 s)`);
    s.okno.__dzEkranGry = "gra";
    P.serwer.zawieszony = false; // sieć wraca — pobieranie w tle, pasek w grze
    s.A.sprawdzTeraz("online"); // jak zdarzenie „online” / powrót do gry (pierwsze sprawdzenie w tle jeszcze wisi — powtórka zaraz po nim)
    const got = await czekajNa(() => s.pasek?.tryb === "gotowa" && s.pasekWidoczny, 20000, "pasek gotowa");
    ok(got && /1\.0\.2/.test(s.pasek.tekst), `pobieranie w tle do skutku → pasek „${s.pasek?.tekst}”`);
    ok(P.przeladowania === 0, "bez przeładowania, dopóki gracz nie zdecyduje");
    // gracz nie klika, zamyka grę; następny start — już w nowej wersji, bez pobierania
    await P.zamknijWszystko(); P.serwer.zeruj(); P.serwer.online = false;
    const t1 = Date.now(); await P.otworz(); await czekajNa(() => grajaca(P), 5000, "następny start");
    ok(grajaca(P)?.numer === "1.0.2" && P.serwer.bajty === 0 && Date.now() - t1 < 500, `następne uruchomienie (offline): od razu 1.0.2, 0 bajtów, ${Date.now() - t1} ms`);
    await daneNietkniete(P, "lie-fi");
  }
  {
    // serwer podaje nowy wersja-gry.json, ale stary sw.js (np. opóźnienie CDN) — nikt nie utknie na ekranie aktualizacji
    const { P } = await zainstalowana(2, { ponow: 150, czekajInst: 150 }); await P.zamknijWszystko();
    P.serwer.wydaj(wydanie(3).wersja); P.serwer.podmiana.set("./sw.js", wydanie(2).pliki.get("./sw.js")!);
    const t0 = Date.now(); const s = await P.otworz(); await czekajNa(() => grajaca(P), 10000, "start przy starym sw.js");
    ok(grajaca(P)?.numer === "1.0.2" && s.A.etap === "gra" && P.klikniecia.length === 0, `stary sw.js na serwerze: po 3 próbach gra startuje sama w obecnej wersji (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    P.serwer.podmiana.clear();
    s.okno.__dzEkranGry = "gra"; s.A.sprawdzTeraz("okresowo");
    await czekajNa(() => s.pasek?.tryb === "gotowa" && s.pasekWidoczny, 15000, "gotowa 1.0.3");
    ok(s.pasek?.tryb === "gotowa" && s.pasekWidoczny && /1\.0\.3/.test(s.pasek?.tekst ?? ""), `gdy serwer już daje nowy sw.js — następne sprawdzenie w tle pobiera 1.0.3: „${s.pasek?.tekst}”`);
  }
  {
    // oczekująca wersja przy starcie bez sieci, gdy aplikacja nie była zamknięta (np. druga karta) — włącza się od razu
    const { P, s } = await zainstalowana(2); s.okno.__dzEkranGry = "gra";
    P.serwer.wydaj(wydanie(3).wersja); s.A.sprawdzTeraz("okresowo");
    await czekajNa(() => P.rej!.waiting, 15000, "oczekująca 1.0.3");
    P.serwer.online = false;
    const s2 = await P.otworz();
    await czekajNa(() => P.strony.some((x) => x.numer === "1.0.3" && x.gra), 10000, "druga karta w 1.0.3");
    ok(s2.gra === null && P.strony.some((x) => x.numer === "1.0.3" && x.gra), "druga karta offline: pobrana wcześniej 1.0.3 włącza się od razu (bez sieci, bez kliknięcia)");
    ok(!s.zamknieta && s.gra === "" + wydanie(2).wersja, "pierwsza karta (w trakcie kariery) nie została przeładowana");
    await czekajNa(() => s.pasekWidoczny, 6000, "pasek w pierwszej karcie");
    ok(s.pasekWidoczny, "pierwsza karta: pasek „Nowa wersja…” (przeładuje dopiero na życzenie)");
  }
}

// ───────────────────────── 4 ─────────────────────────
async function s4() {
  console.log("\n4. Przerwane pobieranie i wznowienie");
  const { P } = await zainstalowana(1); await P.zamknijWszystko();
  P.serwer.predkosc = 1.5 * 1048576; P.serwer.wydaj(wydanie(13, 5_000_000).wersja); P.serwer.zeruj();
  const s = await P.otworz();
  await czekajNa(() => s.A.postep && s.A.postep.bajty > s.A.postep.razem * 0.4, 15000, "40%");
  const razem1 = s.A.postep.razem, przed = s.A.postep.bajty;
  P.serwer.rozlacz(); const t0 = Date.now();
  const start = await czekajNa(() => grajaca(P), 10000, "start po zerwaniu");
  const W = wydanie(13);
  ok(start && grajaca(P)?.numer === "1.0.1", `zerwane łącze przy ${Math.round(100 * przed / razem1)}% → gra startuje w obecnej wersji (${((Date.now() - t0) / 1000).toFixed(1)} s, bez kliknięcia)`);
  const pl = await P.caches.open("dz-pliki");
  ok(!!(await pl.match(ZAKRES + W.start.slice(2))), "pobrany w całości plik startowy nowej wersji został w pamięci (dz-pliki)");
  ok(!(await pl.match(ZAKRES + W.czesc.slice(2))), "niedokończona część nie trafiła do pamięci (zapis tylko całego pliku)");
  ok(P.rej!.active!.id === wydanie(1).wersja && !P.rej!.waiting, "stara wersja nietknięta (instalacja atomowa)");
  await P.zamknijWszystko(); P.serwer.online = true; P.serwer.zeruj();
  const s2 = await P.otworz();
  const doszlo = await czekajNa(() => grajaca(P)?.numer === "1.0.13", 30000, "1.0.13 po wznowieniu");
  const razem2 = s2.A.postep?.razem ?? -1;
  ok(doszlo, "następne uruchomienie (sieć wróciła) → aktualizacja dokończona, gra w 1.0.13, bez kliknięcia");
  ok(razem2 === W.pliki.get(W.czesc)!.length, `wznowienie od miejsca przerwania: do pobrania ${MB(razem2)} MB z ${MB(razem1)} MB (plik startowy i index.html już były)`);
  ok(bezSw(P) === razem2 && !P.serwer.pobrane.includes(W.start), `ponownie pobrano tylko brakującą część (${MB(bezSw(P))} MB)`);
  ok(P.klikniecia.length === 0, "zero kliknięć");
  await daneNietkniete(P, "po przerwanym pobieraniu");
}

// ───────────────────────── 5 ─────────────────────────
async function s5() {
  console.log("\n5. Łatka wychodzi w trakcie meczu");
  const { P, s } = await zainstalowana(1);
  s.okno.__dzEkranGry = "gra"; s.okno.otwarte = true; // mecz (okno aria-modal)
  P.serwer.predkosc = 3 * 1048576; P.serwer.wydaj(wydanie(2).wersja);
  s.A.sprawdzTeraz("okresowo");
  let widacWMeczu = false; const t0 = Date.now();
  while (Date.now() - t0 < 4000) { if (s.pasekWidoczny) widacWMeczu = true; await spij(20); }
  ok(!!P.rej!.waiting && !widacWMeczu, "w trakcie meczu nowa wersja pobrała się w tle, pasek NIE pokazał się");
  ok(P.przeladowania === 0, "mecz nie został przerwany (bez przeładowania)");
  s.okno.otwarte = false; const t1 = Date.now();
  await czekajNa(() => s.pasekWidoczny, 6000, "pasek po meczu");
  ok(s.pasekWidoczny && s.pasek.tryb === "gotowa" && /1\.0\.2/.test(s.pasek.tekst), `po meczu (zwykły ekran) pasek „${s.pasek?.tekst}” po ${((Date.now() - t1) / 1000).toFixed(1)} s`);
  s.kliknij("nw-ok"); await spij(200);
  ok(P.przeladowania === 0 && s.zapisy === 0, "tapnięcie w pierwszych 1,5 s zignorowane");
  await spij(1500);
  s.kliknij("nw-ok");
  const doszlo = await czekajNa(() => grajaca(P)?.numer === "1.0.2", 10000, "1.0.2");
  ok(doszlo && P.przeladowania === 1, "jedno „Uruchom ponownie” → gra w 1.0.2");
  ok(s.zapisy === 1, "przed przeładowaniem zapis kariery (window.__dzPrzedPrzeladowaniem)");
  await daneNietkniete(P, "łatka w trakcie meczu");
}

// ───────────────────────── 6 ─────────────────────────
async function s6() {
  console.log("\n6. Dwie łatki w trakcie gry");
  {
    const { P, s } = await zainstalowana(2); s.okno.__dzEkranGry = "gra";
    P.serwer.predkosc = 0.6 * 1048576; P.serwer.wydaj(wydanie(3).wersja); // ok. 5 s pobierania — pasek postępu (po 2 s spokoju) zdąży się pokazać
    s.A.sprawdzTeraz("okresowo");
    await czekajNa(() => s.pasekWidoczny && s.pasek.tryb === "postep" && s.A.postep?.bajty > 0, 10000, "pasek postępu");
    const tPost = s.pasek?.tekst;
    ok(s.pasek?.tryb === "postep" && /Pobieranie nowej wersji 1\.0\.3 — \d+,\d \/ \d+,\d MB — \d+%/.test(tPost), `pasek pokazuje postęp: „${tPost}” (bez przycisków, nie przyjmuje dotyku)`);
    P.serwer.predkosc = 3 * 1048576; P.serwer.wydaj(wydanie(4).wersja); s.A.sprawdzTeraz("okresowo");
    await czekajNa(() => s.pasek?.tryb === "gotowa" && s.pasekWidoczny, 20000, "gotowa 1.0.4");
    ok(/1\.0\.4/.test(s.pasek?.tekst) && s.pasek.zgloszen === 1, `jeden pasek „gotowa” — od razu dla najnowszej: „${s.pasek?.tekst}” (zgłoszeń: ${s.pasek?.zgloszen})`);
    await spij(1600); s.kliknij("nw-ok");
    const doszlo = await czekajNa(() => grajaca(P)?.numer === "1.0.4", 10000, "1.0.4");
    ok(doszlo && P.przeladowania === 1 && P.klikniecia.length === 1, `jedno kliknięcie → 1.0.4 (kliknięć ${P.klikniecia.length}, przeładowań ${P.przeladowania}); 1.0.3 nigdy nie wystartowała: ${!P.strony.some((x) => x.numer === "1.0.3")}`);
    await daneNietkniete(P, "dwie łatki w trakcie pobierania");
  }
  {
    const { P, s } = await zainstalowana(4); s.okno.__dzEkranGry = "gra";
    P.serwer.wydaj(wydanie(5).wersja); s.A.sprawdzTeraz("okresowo");
    await czekajNa(() => s.pasek?.tryb === "gotowa" && s.pasekWidoczny, 15000, "gotowa 1.0.5");
    ok(/1\.0\.5/.test(s.pasek?.tekst), "pasek „gotowa” dla 1.0.5 — gracz jeszcze nie kliknął");
    P.serwer.wydaj(wydanie(6).wersja); s.A.sprawdzTeraz("okresowo");
    await czekajNa(() => s.pasek?.tryb === "postep", 5000, "powrót do postępu");
    const kl = s.dok.getElementById("nw-ok"); const przedKlik = P.przeladowania;
    s.kliknij("nw-ok"); await spij(100);
    ok(s.pasek?.tryb !== "gotowa" && P.przeladowania === przedKlik, "wyszła 1.0.6 → „Uruchom ponownie” dla 1.0.5 wycofany (pasek wraca do postępu, tapnięcie nic nie robi)");
    P.klikniecia.length = 0;
    await czekajNa(() => s.pasek?.tryb === "gotowa" && /1\.0\.6/.test(s.pasek?.tekst ?? "") && s.pasekWidoczny, 15000, "gotowa 1.0.6");
    await spij(1600); s.kliknij("nw-ok");
    const doszlo = await czekajNa(() => grajaca(P)?.numer === "1.0.6", 10000, "1.0.6");
    ok(doszlo && P.przeladowania === 1 && P.klikniecia.length === 1 && !P.strony.some((x) => x.numer === "1.0.5"), `jedno kliknięcie → od razu 1.0.6 (1.0.5 nigdy nie wystartowała); kl=${!!kl}`);
    await daneNietkniete(P, "łatka po łatce w trakcie gry");
  }
}

// ───────────────────────── 7 ─────────────────────────
async function s7() {
  console.log("\n7. Powrót do aplikacji w menu; wolne łącze");
  {
    const { P, s } = await zainstalowana(5); s.okno.__dzEkranGry = "menu";
    P.serwer.predkosc = 3 * 1048576; P.serwer.wydaj(wydanie(6).wersja);
    s.powrot();
    await czekajNa(() => s.dok.getElementById("akt-ekran"), 5000, "nakładka");
    ok(!!s.dok.getElementById("akt-ekran"), `powrót do aplikacji w menu → ekran „${s.dok.getElementById("aktNapis")?.textContent}”`);
    const doszlo = await czekajNa(() => grajaca(P)?.numer === "1.0.6", 15000, "1.0.6");
    ok(doszlo && P.klikniecia.length === 0 && P.przeladowania === 1, "… i sama przechodzi na 1.0.6 (0 kliknięć)");
  }
  {
    const { P, s } = await zainstalowana(6); s.okno.__dzEkranGry = "gra";
    P.serwer.wydaj(wydanie(7).wersja); s.powrot();
    await spij(1500);
    ok(!s.dok.getElementById("akt-ekran") && !s.zamknieta, "powrót do aplikacji w karierze → bez ekranu aktualizacji (pasek na zwykłym ekranie)");
  }
  {
    const { P } = await zainstalowana(1, { przycisk: 1500 }); await P.zamknijWszystko();
    P.serwer.predkosc = 120 * 1024; P.serwer.wydaj(wydanie(14).wersja);
    const s = await P.otworz();
    await czekajNa(() => s.dok.getElementById("aktStara")?.style.display === "inline-block", 5000, "przycisk");
    const wolno = s.dok.getElementById("aktWolno");
    ok(s.dok.getElementById("aktStara")?.textContent === "Zagraj w obecnej wersji" && s.gra === null, "wolne łącze: po czasie przycisk „Zagraj w obecnej wersji” (gra czeka do decyzji)");
    await czekajNa(() => wolno?.style.display === "block", 8000, "napis wolne");
    ok(/^Wolne połączenie — to może potrwać/.test(wolno?.textContent ?? ""), `„${wolno?.textContent}”`);
    s.kliknij("aktStara");
    await czekajNa(() => s.gra, 2000, "gra po kliknięciu");
    ok(s.gra && s.numer === "1.0.1" && s.A.etap === "gra", "„Zagraj w obecnej wersji” → gra startuje od razu, pobieranie trwa w tle");
    ok(!!P.rej!.installing, "instalacja 1.0.14 trwa dalej w tle");
  }
}

// ───────────────────────── 8 ─────────────────────────
async function s8() {
  console.log("\n8. Pierwsze uruchomienie, nawigacja, sw.js");
  const P = new Przegladarka(); P.cfg = CFG;
  for (const [, w] of wydania) P.serwer.dodaj(w.wersja, w.pliki);
  P.serwer.wydaj(wydanie(1).wersja);
  const t0 = Date.now(); const s = await P.otworz(); await czekajNa(() => s.gra, 3000, "pierwszy start");
  ok(s.gra && Date.now() - t0 < 300 && s.A.etap === "gra", `pierwsze uruchomienie: gra startuje od razu (bez sprawdzania wersji), ${Date.now() - t0} ms`);
  await czekajNa(() => P.rej?.active?.state === "activated" && s.kontroler, 15000, "instalacja");
  ok(P.przeladowania === 0 && !s.pasekWidoczny, "pierwsza instalacja przejmuje stronę bez przeładowania i bez paska");
  // nawigacja: index.html TEJ wersji z pamięci, nawet gdy serwer ma nowszą (o nowej decyduje strona)
  P.serwer.wydaj(wydanie(2).wersja);
  const { odp } = P.rej!.active!.zdarzenie("fetch", { request: { url: ZAKRES, method: "GET", mode: "navigate" } });
  const html = await (await odp!).text();
  ok(html.includes(`__WERSJA_SW = "${wydanie(1).wersja}"`), "nawigacja = index.html wersji aktywnego service workera (bez wyścigu z siecią)");
  const j = P.rej!.active!.zdarzenie("fetch", { request: { url: ZAKRES + "wersja-gry.json?t=1", method: "GET", mode: "cors" } });
  ok(j.odp === null, "wersja-gry.json omija pamięć service workera (zawsze sieć)");
  const sw = fs.readFileSync(path.join(GRA, "scripts/paczka/serviceWorker.mjs"), "utf8");
  ok(/cache: "no-store"/.test(sw) && /"\?"\) \? "&" : "\?"\) \+ "v=" \+ ID/.test(sw), "rdzeń (index.html) pobierany świeży: ?v=<wersja> i cache: no-store (nie z pamięci HTTP / CDN)");
  const ak = fs.readFileSync(path.join(GRA, "scripts/paczka/aktualizacja.js"), "utf8");
  ok(/cache: "no-store"/.test(ak) && /wersja-gry\.json\?t=/.test(ak), "strona sprawdza wersja-gry.json z cache: no-store i ?t=");
  const akt = sw.slice(sw.indexOf('addEventListener("activate"'), sw.indexOf("let porzadkowanie"));
  ok(/glosy\|skaner/.test(akt) && !/c\.keys\(\)/.test(akt), "aktywacja krótka i nie rusza pamięci głosów/skanera");
  const bs = fs.readFileSync(path.join(GRA, "scripts/build-strona.mjs"), "utf8");
  ok(/zlozWersje\(/.test(bs) && /wersja-gry\.json/.test(bs) && /\/wersja-gry\.json\\n  Cache-Control: no-store/.test(bs), "build-strona.mjs: wersja-gry.json (no-store w _headers) z tego samego składania co w teście");
  const app = fs.readFileSync(path.join(GRA, "App.tsx"), "utf8");
  ok(/Platform\.OS === "web" && typeof window !== "undefined"\) \(window as unknown as \{ __dzEkranGry/.test(app), "App.tsx: __dzEkranGry tylko na webie (bezpieczne na natywnym)");
}

(async () => {
  ({ zlozWersje } = await import(pathToFileURL(path.join(GRA, "scripts/paczka/wydanie.mjs")).href));
  for (let k = 1; k <= 12; k++) wydanie(k);
  wydanie(13, 5_000_000); wydanie(14, 6_000_000);
  const t0 = Date.now();
  await s8(); await s1(); await s2(); await s3(); await s4(); await s5(); await s6(); await s7();
  console.log(`\n${bledy ? `✗ BŁĘDY: ${bledy} z ${testow}` : `✓ Łatka „punkt 44” (aktualizacja jednym zamachem): ${testow}/${testow} OK`} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  process.exit(bledy ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
