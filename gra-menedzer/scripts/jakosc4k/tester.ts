// Łatka 2.1.18 — FUNDAMENT 4K: profile auto-jakości (słaby / średni / wysoki / 4K), rozgrzewka, rozdzielczość tekstur,
// gęstość pikseli renderu, budżet pamięci tekstur (iOS: limit Safari). Czyste funkcje bez three.js i bez przeglądarki.
//   npx tsx scripts/jakosc4k/tester.ts
// Ten sam zestaw woła parytet trybów (sekcja 76) — sprawdzenieJakosci4k() zwraca listę [warunek, opis].
import { obnizkaPoZamknieciach,
  PARAMETRY, PROFILE, wykryjProfil, krokRozgrzewki, nowaRozgrzewka, rozmiarTekstury, dprSceny, budzetTeksturMB, bajtyTekstury,
  obnizProfil, iosProMax, mapaCieni, probkiMsaa, tlumProfilu, ustawCechy, profilAktywny, ustawUstawienieProfilu, zapiszKorekte, lekkaDomyslna, type CechyUrzadzenia,
} from "../../src/ui/jakosc4k/profil";
import { Czekajacy } from "../../src/ui/obraz3d/kolejka";
import { BudzetTekstur } from "../../src/ui/jakosc4k/budzet";
import { INWENTARZ_4K, licznik4K } from "../../src/ui/jakosc4k/inwentarz";
import * as fs from "node:fs";
import { minaPrzebiegu, nowyPrzebieg, PRZEBIEGI, warstwaZywa } from "../../src/ui/three/twarzMeczu/przebiegEmocji";
import { EMOCJE_MECZU } from "../../src/ui/three/twarzMeczu/emocjeMeczu";

const baza: CechyUrzadzenia = { ios: false, android: false, iosWersja: 0, rdzenie: 8, pamiecGB: 8, dpr: 1, ekranW: 1920, ekranH: 1080, gpu: "ANGLE (Intel, Intel(R) UHD Graphics 620)", webgpu: false, maxTekstura: 16384 };
export const URZADZENIA: Record<string, CechyUrzadzenia> = {
  iphone17ProMax: { ...baza, ios: true, iosWersja: 26, rdzenie: 6, pamiecGB: undefined, dpr: 3, ekranW: 440, ekranH: 956, gpu: "Apple GPU", webgpu: true, maxTekstura: 16384 },
  iphone13: { ...baza, ios: true, iosWersja: 18, rdzenie: 6, pamiecGB: undefined, dpr: 3, ekranW: 390, ekranH: 844, gpu: "Apple GPU", webgpu: false, maxTekstura: 16384 },
  androidSlaby: { ...baza, android: true, rdzenie: 8, pamiecGB: 3, dpr: 2, ekranW: 360, ekranH: 800, gpu: "Mali-G52 MC2", maxTekstura: 8192 },
  androidSredni: { ...baza, android: true, rdzenie: 8, pamiecGB: 6, dpr: 2.625, ekranW: 412, ekranH: 915, gpu: "Adreno (TM) 619", maxTekstura: 16384 },
  androidMocny: { ...baza, android: true, rdzenie: 8, pamiecGB: 8, dpr: 3, ekranW: 412, ekranH: 915, gpu: "Adreno (TM) 750", maxTekstura: 16384 },
  komputer4k: { ...baza, rdzenie: 16, pamiecGB: 8, dpr: 1.5, ekranW: 2560, ekranH: 1440, gpu: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4070)", maxTekstura: 16384 },
  komputer: { ...baza },
  programowy: { ...baza, gpu: "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))" },
};

export function sprawdzenieJakosci4k(): [boolean, string][] {
  const w: [boolean, string][] = []; const ok = (c: boolean, t: string) => w.push([c, t]);
  const P = (k: string) => wykryjProfil(URZADZENIA[k]).profil;
  // 1. wykrywanie
  ok(P("iphone17ProMax") === "ultra" && iosProMax(URZADZENIA.iphone17ProMax), "iPhone 17 Pro Max (440×956 pt, DPR 3, WebGPU/iOS 26) → 4K");
  ok(P("iphone13") === "slaby", "starszy iPhone → słaby (lekka grafika jak dotąd — bezpieczna pamięć Safari)");
  ok(P("androidSlaby") === "slaby" && P("programowy") === "slaby", "słaby Android (3 GB) i renderer programowy → słaby");
  ok(P("androidSredni") === "sredni" && P("androidMocny") === "wysoki", "Android średni (Adreno 619) → średni, flagowiec (Adreno 750, 8 GB) → wysoki");
  ok(P("komputer4k") === "ultra" && P("komputer") === "wysoki", "komputer z mocnym GPU i ekranem 4K → 4K, zwykły komputer → wysoki");
  ok(wykryjProfil({ ...URZADZENIA.komputer4k, maxTekstura: 2048 }).profil === "wysoki", "GPU bez tekstur 4096 nie dostaje 4K");
  // 2. rozgrzewka
  const st = nowaRozgrzewka("ultra", "ultra", 0); let t = 10000, z: string | null = null;
  for (let i = 0; i < 200 && !z; i++) { t += 16; z = krokRozgrzewki(st, i % 30 === 0 ? 80 : 16.6, t); }
  ok(z === null, "60 kl./s z pojedynczymi przycięciami — profil bez zmian (mediana)");
  for (let i = 0; i < 200 && !z; i++) { t += 28; z = krokRozgrzewki(st, 28, t); }
  ok(z === "wysoki", "4K poniżej ~48 kl./s → automatycznie wysoki");
  const tDol = st.ostZmiana; let z2: string | null = null; for (let i = 0; i < 8000 && !z2; i++) { t += 7; z2 = krokRozgrzewki(st, 7, t); }
  ok(z2 === "ultra" && st.ostZmiana - tDol >= 30000, "duży zapas przez ≥ 30 s → z powrotem 4K (nie wcześniej)");
  let z3: string | null = null; for (let i = 0; i < 8000 && !z3; i++) { t += 7; z3 = krokRozgrzewki(st, 7, t); }
  ok(z3 === null, "nigdy powyżej wykrytego sufitu");
  const sl = nowaRozgrzewka("slaby", "slaby", 0); let z4: string | null = null; for (let i = 0; i < 300; i++) z4 = krokRozgrzewki(sl, 90, 10000 + i * 90) ?? z4;
  ok(z4 === null && obnizProfil("slaby") === "slaby", "słaby to dno — bez dalszego obniżania");
  // 3. tekstury
  const R = (p: keyof typeof PARAMETRY, b: number, o = {}) => rozmiarTekstury(PARAMETRY[p], b, o);
  ok(R("ultra", 1024) === 2048 && R("ultra", 2048) === 4096 && R("ultra", 4096) === 4096, "4K: ×2, maks. 4096");
  ok(R("wysoki", 1024) === 1024 && R("sredni", 2048) === 2048 && R("wysoki", 4096) === 2048, "wysoki/średni: dzisiejsze rozmiary (bez regresji), maks. 2048");
  ok(R("slaby", 2048) === 1024 && R("slaby", 512) === 512, "słaby: maks. 1024, mniejsze bez zmian");
  ok(R("ultra", 2048, { gpuMax: 2048 }) === 2048, "4K ograniczone przez MAX_TEXTURE_SIZE GPU");
  ok(R("ultra", 2048, { wolneB: bajtyTekstury(2048, 2048) }) === 2048 && R("ultra", 2048, { wolneB: 1 }) === 128, "brak miejsca w budżecie → bok połówkowany (min. 128)");
  ok(Math.abs(bajtyTekstury(4096, 4096) / 1048576 - 85.3) < 0.2, "4096² RGBA z mipmapami ≈ 85 MB");
  // 4. rozdzielczość renderu
  const ip = URZADZENIA.iphone17ProMax;
  ok(dprSceny(PARAMETRY.ultra, 3, ip.ekranW, ip.ekranH, 2) === 3, "4K na iPhonie Pro Max: natywne 3× (1320×2868)");
  ok(dprSceny(PARAMETRY.ultra, 2, 3840, 2160, 2) === 2 && dprSceny(PARAMETRY.ultra, 1, 3840, 2160, 2) === 1, "4K nie schodzi poniżej sufitu sceny ani DPR urządzenia");
  ok(Math.abs(dprSceny(PARAMETRY.ultra, 3, 1920, 1080, 1) - Math.sqrt(8.3e6 / (1920 * 1080))) < 0.01, "4K ponad sufit sceny — tylko w limicie 4K (8,3 Mpx)");
  ok(dprSceny(PARAMETRY.wysoki, 3, 412, 915, 2) === 2 && dprSceny(PARAMETRY.sredni, 3, 412, 915, 2) === 2 && dprSceny(PARAMETRY.slaby, 3, 412, 915, 1.25) === 1.25, "niższe profile: ostrość scen jak dotąd");
  ok(PROFILE.every((p) => dprSceny(PARAMETRY[p], 0.5, 300, 200, 2) >= 1), "nigdy poniżej 1 piksela na punkt");
  // 4b. cienie, MSAA, tłum (2.1.18 krok 2)
  ok(mapaCieni(PARAMETRY.ultra, 2048, 16384) === 4096 && mapaCieni(PARAMETRY.ultra, 1024, 16384) === 2048 && mapaCieni(PARAMETRY.ultra, 2048, 2048) === 2048, "cienie 4K: mapa ×2 (do 4096, w limicie GPU; auto-jakość meczu dalej schodzi)");
  ok(mapaCieni(PARAMETRY.wysoki, 2048) === 2048 && mapaCieni(PARAMETRY.sredni, 2048) === 1024 && mapaCieni(PARAMETRY.slaby, 1024) === 1024, "cienie: wysoki jak dotąd, średni do 1024");
  ok(probkiMsaa(PARAMETRY.ultra, 3) === 2 && probkiMsaa(PARAMETRY.ultra, 2) === 4 && probkiMsaa(PARAMETRY.wysoki, 2) === 4 && probkiMsaa(PARAMETRY.slaby, 1) === 0, "MSAA: 4 próbki jak dotąd, 4K przy natywnym 3× — 2 (gęstość pikseli wygładza)");
  ok(tlumProfilu(PARAMETRY.ultra, true).maks >= 43000 && tlumProfilu(PARAMETRY.ultra, true).budzet3d === 0, "tłum w lekkiej grafice: komplet Bułgarskiej bez przerzedzania (2.2.0), bez kibiców 3D");
  ok(tlumProfilu(PARAMETRY.wysoki, false).maks >= 100000 && tlumProfilu(PARAMETRY.sredni, false).maks >= 58000 && tlumProfilu(PARAMETRY.wysoki, false).pelneDo === 40 && tlumProfilu(PARAMETRY.wysoki, false).budzet3d === 700, "tłum wysoki/średni: komplet każdego stadionu / Narodowego (22 000 przerzedzało trybuny do połowy), kibice 3D do 40 m, 700 na klatkę");
  ok(tlumProfilu(PARAMETRY.ultra, false).maks > 22000 && tlumProfilu(PARAMETRY.ultra, false).pelneDo === 60 && tlumProfilu(PARAMETRY.ultra, false).budzet3d === 1400, "tłum 4K: komplet każdego stadionu, kibice 3D do 60 m, 1400 na klatkę");
  // 5. budżet pamięci
  const B = new BudzetTekstur(100 * 1048576);
  const a = B.zarejestruj(bajtyTekstury(2048, 2048), "murawa", "mecz"), b = B.zarejestruj(bajtyTekstury(1024, 1024), "baner", "mecz");
  B.zarejestruj(bajtyTekstury(1024, 1024), "herb", "menu");
  ok(B.stan().wpisy === 3 && Math.abs(B.stan().uzyteMB - 32) < 0.2 && B.odmowy === 0, "licznik: 3 tekstury ≈ 32 MB");
  B.zwolnij(a); B.zwolnij(a); ok(Math.abs(B.stan().uzyteMB - 10.7) < 0.2, "dispose zwalnia raz (podwójne zwolnienie bez skutku)");
  ok(B.zwolnijScene("mecz") > 0 && B.stan().wpisy === 1 && B.wpisySceny("mecz").length === 0 && b > 0, "zmiana sceny: wpisy sceny zwolnione, inne zostają");
  B.zarejestruj(bajtyTekstury(4096, 4096), "x", "mecz"); B.zarejestruj(bajtyTekstury(4096, 4096), "y", "mecz");
  ok(B.odmowy === 1 && B.szczytB > B.limitB && B.wolneB === 0, "przekroczenie limitu liczone (odmowy), wolne = 0 → nowe tekstury się zmniejszają");
  ok(budzetTeksturMB(PARAMETRY.ultra, true) === 512 && budzetTeksturMB(PARAMETRY.ultra, false) === 768 && budzetTeksturMB(PARAMETRY.slaby, true) <= 96, "iOS: niższy sufit budżetu (Safari) — 4K 512 MB");
  // 6. ustawienie gracza / Auto (localStorage zastępczy)
  const mapa = new Map<string, string>(); const g = globalThis as unknown as { window?: unknown };
  const stary = g.window; g.window = { localStorage: { getItem: (k: string) => mapa.get(k) ?? null, setItem: (k: string, v: string) => void mapa.set(k, v), removeItem: (k: string) => void mapa.delete(k) } };
  try {
    ustawCechy(URZADZENIA.iphone17ProMax);
    ok(profilAktywny().profil === "ultra" && !profilAktywny().reczny && lekkaDomyslna(true) === false, "Auto na iPhonie Pro Max: 4K i pełna grafika (bez domyślnej lekkiej)");
    zapiszKorekte("wysoki"); ok(profilAktywny().profil === "wysoki" && mapa.get("dz_profil_korekta") === "1", "korekta rozgrzewki zapamiętana (następne sceny: wysoki)");
    ustawUstawienieProfilu("slaby"); ok(profilAktywny().profil === "slaby" && profilAktywny().reczny && mapa.get("dz_lekka") === "1" && !mapa.has("dz_profil_korekta"), "wybór gracza: słaby = lekka grafika");
    zapiszKorekte("sredni"); ok(profilAktywny().profil === "slaby", "rozgrzewka nie zmienia wyboru gracza");
    ustawUstawienieProfilu("ultra"); ok(mapa.get("dz_lekka") === "0" && profilAktywny().profil === "ultra", "wybór 4K wyłącza lekką grafikę");
    ustawUstawienieProfilu("auto"); ok(!mapa.has("dz_profil") && !mapa.has("dz_lekka") && profilAktywny().profil === "ultra", "Auto oddaje decyzję auto-jakości");
    ustawCechy(URZADZENIA.iphone13); ok(lekkaDomyslna(true) === true, "starszy iPhone w Auto: lekka grafika jak dotąd");
  } finally { g.window = stary; ustawCechy(null); }
  // ——— ŹRÓDŁO 4K (wymóg gracza 22.12): każdy element ma wersję 4096 px; niższe profile tylko zmniejszają ———
  ok(R("ultra", 4096) === 4096 && R("wysoki", 4096) === 2048 && R("sredni", 4096) === 2048 && R("slaby", 4096) === 1024, "źródło 4096: profil 4K 4096, wysoki/średni 2048, słaby 1024 (automatyczne zmniejszenie)");
  ok(PARAMETRY.ultra.etykieta === "4K", "najwyższy profil nazywa się „4K”");
  { const T = fs.readFileSync("src/ui/jakosc4k/tekstury3d.ts", "utf8"); ok(/export const ZRODLO_4K = 4096/.test(T) && /export function zrodlo4k\(proporcja = 1\): number \{ return rozmiar4k\(ZRODLO_4K, proporcja\); \}/.test(T), "zrodlo4k(): jedno źródło 4096 dla wszystkich elementów"); }
  // inwentarz: element ze statusem 4K musi mieć potwierdzenie w kodzie; liczba N/M rośnie z łatkami (próg = stan po 2.1.18)
  { const zle = INWENTARZ_4K.filter((e) => e.status === "4K" && !(e.kontrola && new RegExp(e.kontrola).test(fs.readFileSync(e.plik, "utf8"))));
    const { n, m } = licznik4K(), md = fs.readFileSync("src/ui/jakosc4k/INWENTARZ_4K.md", "utf8");
    ok(!zle.length, `elementy ze źródłem 4K: ${n}/${m} — każdy potwierdzony w kodzie${zle.length ? ` — BEZ POTWIERDZENIA: ${zle.map((e) => e.element).join("; ")}` : ""}`);
    ok(n >= 9 && m >= 47, `inwentarz nie maleje (próg 2.1.18: 9/47; dziś ${n}/${m})`);
    ok(md.includes(`Elementy ze źródłem 4K: ${n}/${m}`) && INWENTARZ_4K.every((e) => md.includes(e.element)), "INWENTARZ_4K.md zgodny z danymi (wszystkie elementy, licznik)"); }
  // E5 (mimika z bliska): przebieg emocji zdarzeń meczu — narastanie, szczyt, wygaszenie; ciągłość (bez skoków między klatkami)
  { const mina = (n: string, t: number) => { const st = nowyPrzebieg(0.37); st.klucze = PRZEBIEGI[n]; st.t = t; return { ...minaPrzebiegu(st) }; };
    const zdarzenia = ["gol", "krzyk", "frustracja", "rozpacz", "bol"];
    ok(zdarzenia.every((n) => EMOCJE_MECZU[n]?.przebieg === n && PRZEBIEGI[n]?.length >= 3), "zdarzenia meczu (gol, krzyk, pudło, rozpacz, ból) mają przebieg w czasie (EMOCJE_MECZU.przebieg)");
    const g0 = mina("gol", 0.05), g1 = mina("gol", 1.2), g5 = mina("gol", 7);
    ok((g0.krzyk ?? 0) < 0.4 && (g1.krzyk ?? 0) > 0.6 && (g5.krzyk ?? 0) < 0.2 && (g5.radosc ?? 0) > 0.7, `gol: narastanie → krzyk → uśmiech (krzyk ${(g0.krzyk ?? 0).toFixed(2)} → ${(g1.krzyk ?? 0).toFixed(2)} → ${(g5.krzyk ?? 0).toFixed(2)})`);
    const f = mina("frustracja", 1.6), f2 = mina("frustracja", 3);
    ok((f.wydech ?? 0) > 0.7 && (f2.wzrokDol ?? 0) > 0.4 && (f2.smutek ?? 0) > 0.6, "pudło: wydech, potem rozczarowanie ze wzrokiem w dół");
    let skok = 0; for (const n of zdarzenia) for (let t = 0; t < 6; t += 1 / 30) { const a = mina(n, t), b = mina(n, t + 1 / 30); for (const k of ["radosc", "krzyk", "smutek", "bol", "wydech"] as const) skok = Math.max(skok, Math.abs((a[k] ?? 0) - (b[k] ?? 0))); }
    ok(skok < 0.15, `przebiegi płynne: największa zmiana składowej na klatkę 30 fps ${skok.toFixed(3)} (< 0,15; mimika i tak wygładzana w twarzModelu)`);
    const wb: Record<string, number> = { e_szczeka: 0.4 }; warstwaZywa(wb, { bol: 1 });
    const wu: Record<string, number> = { e_szczeka: 0.18, e_usmL: 1, e_usmP: 0.6 }; warstwaZywa(wu, { radosc: 1 });
    ok(wb.e_szczeka <= 0.1 && wb.e_wargaGora > 0.6 && wb.e_mruzL > 0.5 && wu.e_szczeka < 0.05 && wu.e_wargaGora >= 0.7 && Math.abs(wu.e_usmL - wu.e_usmP) < 0.15,
      "warstwa 4K: ból — zaciśnięte zęby i powieki; uśmiech — górne zęby (warga), bez opuszczonej żuchwy, kąciki prawie symetrycznie"); }
  // sesja 5: linia włosów 4K — maska wypalona w Blenderze (scripts/postac4k/liniaWlosow): lekka, ta sama mapa w GLSL i TSL, bez profilu słabego
  { const D = fs.readFileSync("src/ui/three/zasoby/liniaWlosowDane.ts", "utf8"), L = fs.readFileSync("src/ui/three/postac4k/liniaWlosow4k.ts", "utf8");
    const G = fs.readFileSync("src/ui/three/twarzModelu.ts", "utf8"), T = fs.readFileSync("src/ui/three/renderer/portyPostaci.ts", "utf8");
    const el = /LINIA_WLOSOW_EL = \[(-?[\d.]+), (-?[\d.]+)\]/.exec(D), el2 = /EL_LINII_WLOSOW: readonly \[number, number\] = \[(-?[\d.]+), (-?[\d.]+)\]/.exec(L);
    ok(!!el && !!el2 && +el[1] === +el2[1] && +el[2] === +el2[2] && G.includes(`(elM + ${-+el[1]}.0) / ${+el[2] - +el[1]}.0`) && T.includes(`elM.add( ${-+el[1]}.0 ).div( ${+el[2] - +el[1]}.0 )`),
      `linia włosów 4K: zakres elewacji mapy ${el?.[1]}…${el?.[2]}° zgodny w danych, module i obu shaderach (GLSL, TSL)`);
    const kb = Buffer.from((/base64,([^"]+)"/.exec(D) ?? ["", ""])[1], "base64").length / 1024;
    const fr = JSON.parse((/LINIA_WLOSOW_FRYZURY = (\[[^\]]*\])/.exec(D) ?? ["", "[]"])[1]) as string[];
    const kan = [...L.matchAll(/(\w+): \{ k: (\d), kart:/g)].map((m) => [m[1], +m[2]] as const), gpuMB = (1024 * 512 * 4 * 4) / 3 / 1048576;
    ok(kb > 20 && kb < 700 && /import\("\.\.\/zasoby\/liniaWlosowDane"\)/.test(L) && fr.length === 4 && kan.length === 4 && kan.every(([n, k]) => fr[k] === n) && gpuMB <= 3,
      `linia włosów 4K: atlas ${fr.length} fryzur (${fr.join(", ")}) ${kb.toFixed(0)} KB (< 700 KB), ładowany leniwie, kanały zgodne z modułem; GPU: jedna RGBA 1024×512 + mipmapy ≈ ${gpuMB.toFixed(2)} MB (≤ 3 MB)`);
    ok(/isMeshLambertMaterial \? maskaLiniiWlosow|!\(m as THREE\.MeshLambertMaterial\)\.isMeshLambertMaterial \? maskaLiniiWlosow/.test(G) && /#ifdef LINIA_W/.test(G), "linia włosów 4K: profil słaby (Lambert) bez maski i bez jej kodu w shaderze (#ifdef LINIA_W)"); }
  { // 2.3.0: telefon zamknął grę z braku pamięci → „Auto” schodzi o stopień; nowa wersja, inny powód i ponowny wybór „Auto” nie obniżają
    const T = 1e12, G = 3_600_000, r = (kiedy: number, przyczyna = "awaria", wersja = "a") => ({ kiedy, przyczyna, poprzednia: { wersja } }), f = obnizkaPoZamknieciach;
    ok(f([r(T - G)], "a", 0, T) === 1 && f([r(T - G), r(T - 2 * G)], "a", 0, T) === 2 && f([1, 2, 3, 4, 5].map((n) => r(T - n * G)), "a", 0, T) === 3
      && f([r(T - G, "tlo"), r(T - G, "aktualizacja"), r(T - G, "awaria", "b"), r(T - 80 * G)], "a", 0, T) === 0 && f([r(T - G)], "a", T - G / 2, T) === 0 && f([r(T - G)], undefined, 0, T) === 0,
      "zamknięcie z braku pamięci: Auto o stopień niżej (najwyżej 3), tylko ta wersja, 3 dni, od ostatniego wyboru Auto");
    const SZ = fs.readFileSync("src/ui/three/renderer/scenaZywa.ts", "utf8"), RD = fs.readFileSync("src/ui/obraz3d/renderer.ts", "utf8"), TW = fs.readFileSync("src/ui/three/twarz3d.ts", "utf8");
    ok(/CIEZKIE_SCENY\.test\(o\.nazwa\)\) miejsceNaScene3D/.test(SZ) && /puscObrazy \?\?= wstrzymajObrazy3D\(\)/.test(SZ) && /disconnect\(\); pilnujObrazow\(\)/.test(SZ) && /zwolnijPamieci3D\("scena: "/.test(RD),
      "iPhone: przed ciężką sceną zwolniona pamięć miniatur, zdjęcia w tle czekają i ruszają po wyjściu");
    // 2.3.0: pełne awatary wróciły na iPhone'a, bo po każdym karta wraca do stanu wspólnych zasobów (pomiar w przeglądarce: scripts/obraz3d/pamiec.mjs --scen awatary --ile 100 --test)
    const PO = fs.readFileSync("src/ui/obraz3d/portret.ts", "utf8"), PS = fs.readFileSync("src/ui/obraz3d/postac.ts", "utf8");
    ok(!/awatarMozliwy = .*IOS_PORTRETY/.test(TW) && /finally \{ r\.clippingPlanes = \[\]; posprzataj\(r, /.test(PO) && /oddajZasoby\(\(x\) => ta\.mat\.has\(x\)/.test(PO) && /zapomnijWlosyObrazkow\(\)/.test(PO) && /oddajZasoby\(\(x\) => mat\.has\(x\)\); ustawRozmiar\(r, 2, 2\)/.test(PS), "awatary i zdjęcia strojów oddają kartę po każdym obrazku, także na iPhonie");
    // 2.3.0: obraz dla zamkniętego ekranu nie powstaje (po wyjściu z karty klubu do tabeli zostawało na karcie graficznej 150 MB; pomiar całej gry: scripts/obraz3d/pamiecGry.mjs)
    const CZ = new Czekajacy(); let patrzy = true; CZ.dodaj("a", () => patrzy); CZ.dodaj("b", () => false); CZ.dodaj("b", () => true); CZ.dodaj("c", () => false); CZ.dodaj("c"); const otwarty = CZ.potrzebny("a"); patrzy = false; const zamkniety = CZ.potrzebny("a"); CZ.koniec("a");
    ok(otwarty && !zamkniety && CZ.potrzebny("b") && CZ.potrzebny("c") && CZ.potrzebny("a") && ["obrazPostaci.ts", "obrazPrzedmiotu.ts", "../three/stroj3d.ts"].every((f) => /if \(!czekajacy\.potrzebny\(k0?\)\)/.test(fs.readFileSync("src/ui/obraz3d/" + f, "utf8"))) && /wyrzucNiepotrzebne\(\); if/.test(TW),
      "zdjęcia strojów, miniatury, przedmioty i awatary zamkniętego ekranu schodzą z kolejki; zlecone na zapas albo z innego ekranu zostają");
    const ZS = fs.readFileSync("src/ui/zdjecie/scena3d.ts", "utf8"), ZD = fs.readFileSync("src/ui/zdjecie/zdjecie3d.ts", "utf8");
    ok(/zamrozKsztalty\(renderer, scena, cam, q\.g\)/.test(ZS) && /oddajZasoby\(\); ustawRozmiar\(renderer, 2, 2\)/.test(ZS) && /potrzebne: \(\) => czekajacy\.potrzebny\(k\)/.test(ZD), "zdjęcie drużyny: każda osoba z jednym złożonym kształtem, karta wolna po zdjęciu, zamknięte okno przerywa pracę");
    ok(/odEkranu\(z\.k\) === 0/.test(TW) && /rola === "trener" \? 0\.5/.test(TW), "awatary: najpierw to, co na ekranie, trener pierwszy, lekki portret na czas czekania");
  }
  return w;
}

if (process.argv[1]?.includes("jakosc4k")) {
  const w = sprawdzenieJakosci4k(); let bl = 0;
  for (const [c, t] of w) { console.log(`${c ? "✓" : "✗"} ${t}`); if (!c) bl++; }
  console.log(bl ? `\nBŁĘDY: ${bl}` : `\nOK — fundament 4K (${w.length} kontroli)`); process.exit(bl ? 1 : 0);
}
