#!/usr/bin/env node
// Studio strojów 3D — zrzuty okna stroju 360° (Stroj360 pelny, jak Okno360) w profilu telefonu: cała postać, kołnierz, getry.
//   node scripts/stroje3d/zrzuty360.mjs <nazwa> [--zrodla <katalog gra-menedzer>] [--urzadzenie iphone|pixel7] [--tylko id,id] [--cpu 4]
// Buduje harness360.tsx (esbuild, react-native-web) ze wskazanych źródeł (przed/po: `git stash`/kopia źródeł), otwiera Chromium
// (SwiftShader, dotyk, UA telefonu, DPR 2), dla każdego scenariusza: przód, zbliżenie kołnierza, getry; klika chipy z listy `chipy`.
// Wynik: <scratch>/stroje3d/<nazwa>/<scenariusz>_{caly,kolnierz,getry}.png + staty.json (fps, ms klatki, wywołania, trójkąty).
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
// katalog roboczy: STUDIO_TMP albo ZRZUTY_DIR, domyślnie scripts/regresja/robocze (poza repo — .gitignore)
const TMP = process.env.STUDIO_TMP || process.env.ZRZUTY_DIR || path.join(GRA, "scripts/regresja/robocze"); void os;
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "teraz";
const ZR = path.resolve(arg("--zrodla", GRA));
const OUT = path.join(TMP, "stroje3d", nazwa); fs.mkdirSync(OUT, { recursive: true });
const URZ = { iphone: { w: 390, h: 844, dpr: 2, ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" },
  pixel7: { w: 412, h: 915, dpr: 2, ua: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36" } }[arg("--urzadzenie", "iphone")];

// scenariusze: zgłoszenie gracza (bramkarz Zenitu, fiolet + liliowe rękawy), wszystkie kołnierze z pola, warstwy pogodowe
// 2.1.20 (sesja 5): kadry pierś/rękawy na punkt modelu (ciało 4K) — kadr „kąt + zoom” celował w środek sylwetki (obraz za nisko: brzuch, nadgarstek)
const POZY_UBIORU = [["stoi", 0], ["sprint", 0.25], ["strzal", 0.35], ["wslizg", 0.5], ["radoscKolana", 0.6]];
const KADRY_UBIORU = [["kolano", 0.5, "calf_l", 5], ["tyl", 2.6, "calf_l", 5], ["kostka", 0.9, "foot_l", 6], ["cale", 0.6, "pelvis", 1.1]];
const SCEN = [
  { id: "br_hala_ochr", q: "br=1&ochr=%23161616&baza=%23f2c418&dod=%23111111&spod=%23111111&getry=%23f2c418&wzor=jednolity&kol=okragly", chipy: ["Lato 18°", "Krótki"], kadry: [["caly", 0, 1], ["bok", 1.2, 1], ["lokiec", 0.3, [0.36, 1.22, 0.05], 3.2], ["kolano", 0.3, [0.1, 0.5, 0.05], 3.2]] },
  { id: "br_zenit", q: "br=1&baza=%237b2fd6&dod=%23d9b8f5&wzor=rekaw" },
  { id: "br_zenit_zima", q: "br=1&baza=%237b2fd6&dod=%23d9b8f5&wzor=rekaw", chipy: ["Mróz −8°"] },
  { id: "pole_okragly", q: "baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly" },
  { id: "pole_V", q: "baza=%231d428a&dod=%23ffffff&wzor=jednolity&kol=V" },
  { id: "pole_polo", q: "baza=%23ffffff&dod=%23006b3f&wzor=pasy&kol=polo" },
  { id: "pole_guzik", q: "baza=%23111111&dod=%23ffd400&wzor=jednolity&kol=guzik" },
  { id: "pole_termo", q: "baza=%231d428a&dod=%23ffffff&wzor=jednolity&kol=okragly", chipy: ["Krótki + termo"] },
  { id: "pole_getry_nisko", q: "baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly", chipy: ["Opuszczone"] },
  // 2.2.0 (LZ9): dodatki z kreatora — opaska i frotka na włosach, taśma palców i kostek, małe i duże ochraniacze
  ...[["opaska1", { opaskaWlosy: 2 }, 1], ["opaska3", { opaskaWlosy: 2 }, 3], ["opaska5", { opaskaWlosy: 2 }, 5], ["frotka1", { opaskaWlosy: 1 }, 1]].map(([i, v, z]) => ({ id: `dod_${i}`, q: `baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly&zaw=${z}&wyg=${encodeURIComponent(JSON.stringify(v))}`, kadry: [["glprz", 0.4, [0, 1.72, 0.06], 6], ["gltyl", 2.6, [0, 1.72, 0], 6]] })),
  { id: "dod_palce", q: `baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly&zaw=1&rek=krotki&wyg=${encodeURIComponent('{"tejpy":3}')}`, kadry: [["dlon", 1.3, [0.37, 0.84, 0.06], 6], ["dlon2", 0.4, [0.37, 0.84, 0.06], 6], ["dlon3", 2.6, [0.37, 0.84, 0.06], 6], ["kropka", 0, [0, 0.93, 0.13], 8]] },
  ...[["mal", 1], ["duz", 2]].map(([i, o]) => ({ id: `dod_ochr_${i}`, q: `baza=%23c8102e&dod=%23ffffff&spod=%23ffffff&getry=%23c8102e&wzor=jednolity&kol=okragly&zaw=1&get=doKolana&wyg=${encodeURIComponent(JSON.stringify({ ochraniacze: o, tejpy: 1 }))}`, kadry: [["prz", 0.3, [0.1, 0.32, 0.05], 3.4], ["bok", 1.4, [0.1, 0.32, 0.05], 3.4]] })),
  // 2.2.0 (H49): wybór z zakładki „Hala i plaża”: buty halowe w kolorze, plaża boso albo z opaskami
  ...[["hala_czerw", { buty: "#c8102e", butyAkcent: "#f4f4f4", korki: "IC" }], ["hala_fluo", { buty: "#d9f425", butyAkcent: "#17191d", korki: "TF" }], ["plaza_boso", { boso: true, opaski: null }], ["plaza_opaski", { boso: true, opaski: "#1f4fbf" }]].map(([i, w]) => ({ id: `h49_${i}`, q: `baza=%23c8102e&dod=%23ffffff&spod=%23ffffff&getry=%23c8102e&wzor=jednolity&kol=okragly&zaw=1&rek=krotki&stopy=${encodeURIComponent(JSON.stringify(w))}`, kadry: [["stopy", 0.6, [0.1, 0.1, 0.06], 4], ["spod", 0.6, [0.1, 0.05, 0.06], 5, -0.35]] })),
  // 2.2.0 (G47): getry przełączane w otwartym oknie — po zmianie nie może zostać nic z poprzedniej długości
  ...[["dokol", ["Nad kolano", "Do kolana"]], ["opu", ["Nad kolano", "Opuszczone"]], ["opunad", ["Opuszczone", "Nad kolano"]], ["dokolopu", ["Do kolana", "Opuszczone"]]].flatMap(([i, ch]) => [["cz", "baza=%231c1c1c&dod=%23d8b600&spod=%231c1c1c&getry=%231c1c1c"], ["bi", "baza=%23c8102e&dod=%23ffffff&spod=%23ffffff&getry=%23ffffff"]].map(([k, q]) => ({ id: `przel_${i}_${k}`, q: `${q}&wzor=jednolity&kol=okragly&zaw=1`, chipy: ch, kadry: [["nprz", 0.35, [0.1, 0.42, 0.05], 3], ["ntyl", 2.8, [0.1, 0.42, 0.05], 3]] }))),
  { id: "pole_getry_wysoko", q: "baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly", chipy: ["Nad kolano"] },
  // 1.6.6 (zgłoszenie z iPhone'a, Zenit Łęczyce, wyjazdowy): poza stojąca — ręce odwiedzione, dłonie OBOK ud, nie w spodenkach
  { id: "rece_termo", q: "baza=%231d2b5a&dod=%231e5bff&spod=%231e5bff&getry=%231d2b5a&wzor=jednolity&kol=okragly&zaw=1", chipy: ["Lato 18°", "Krótki + termo"] },
  { id: "rece_masywny", q: "baza=%231d2b5a&dod=%231e5bff&spod=%231e5bff&getry=%231d2b5a&wzor=jednolity&kol=okragly&zaw=1&waga=104&wzrost=176&poziom=8", chipy: ["Lato 18°", "Krótki"] },
  { id: "rece_dlugi_br", q: "br=1&baza=%2300a651&dod=%23111111&spod=%23111111&getry=%2300a651&wzor=jednolity&kol=okragly&zaw=0", chipy: ["Mróz −8°", "Długi"] },
  // 1.6.6: audyt naszywek 2026/27 — przykładowa koszulka z każdego typu rozgrywek (prawy rękaw + przód); ekstra_legia: biała koszulka (granatowy wariant naszywki)
  ...[["bialy", "baza=%23ffffff&dod=%23111111&spod=%23111111&wzor=jednolity&kol=okragly"], ["pasy", "baza=%23ffffff&dod=%23c8102e&spod=%23c8102e&wzor=pasy&kol=okragly"], ["zielony_V", "baza=%23006a44&dod=%23ffffff&spod=%23ffffff&wzor=jednolity&kol=V"], ["zolty_polo", "baza=%23ffd400&dod=%23111111&spod=%23111111&wzor=jednolity&kol=polo"]].map(([n, q]) => ({ id: `lotto_${n}`, q: `betclic=1&piers=Fikcja%20Bank&liga=ekstra100&${q}`, kadry: [["przod", 0, [0, 1.38, 0.1], 3]] })), // PK101: partner główny Ekstraklasy na środku piersi
  { id: "nogawka_tyl", q: "baza=%231e5bff&dod=%23ffffff&spod=%231e5bff&getry=%231e5bff&wzor=jednolity&kol=okragly&zaw=1&pog=lato", pozy: [["strzal", 0.35], ["wslizg", 0.5], ["sprint", 0.35]], kadry: [["tylL", 2.6, "calf_l", 3.4], ["tylP", 3.7, "calf_r", 3.4]] }, // G139: tylny brzeg nogawki na mocno ugiętym udzie
  { id: "uefa_debiut_final", q: `betclic=1&wzor=jednolity&kol=okragly&piers=Fikcja%20Bank&liga=lm&debiut=1&baza=%23ffffff&dod=%23006a44&spod=%23ffffff&final=${encodeURIComponent("FINAŁ · MADRYT · 05.06.2027 · LEG – RMA")}`, kadry: [["przod", 0, [0, 1.4, 0.1], 3], ["rekaw_bok", 1.25, [-0.29, 1.43, 0.02], 5.5]] }, // 5.20: element debiutu w LM i opis finału na koszulce 3D
  { id: "n_ekstra_legia", q: "betclic=1&wzor=jednolity&kol=okragly&piers=Fikcja%20Bank&liga=ekstra&baza=%23ffffff&dod=%23111111&spod=%23111111", kadry: ["rekaw", ["przod", 0, [0, 1.42, 0.1], 3.2]] },
  { id: "n_ekstra100_legia", q: "betclic=1&wzor=jednolity&kol=okragly&piers=Fikcja%20Bank&liga=ekstra100&baza=%23ffffff&dod=%23111111&spod=%23111111", kadry: ["rekaw", ["rekaw_bok", 1.25, [-0.29, 1.43, 0.02], 5.5]] },
  { id: "n_ekstra100_granat", q: "betclic=1&wzor=jednolity&kol=okragly&piers=Fikcja%20Bank&liga=ekstra100&baza=%23005ca9&dod=%23ffffff&spod=%23ffffff", kadry: ["rekaw"] },
  { id: "n_ekstra_granat", q: "betclic=1&wzor=jednolity&kol=okragly&piers=Fikcja%20Bank&liga=ekstra&baza=%23005ca9&dod=%23ffffff&spod=%23ffffff", kadry: [["rekawP", -1.35, [-0.2, 1.33, 0], 2.4], "rekaw"] },
  { id: "n_l1", q: "betclic=1&wzor=jednolity&kol=okragly&piers=Fikcja%20Bank&liga=l1&baza=%23ffd400&dod=%23111111&spod=%23111111", kadry: ["rekaw", ["przod", 0, [0, 1.42, 0.1], 3.2]] },
  { id: "n_l4", q: "betclic=1&wzor=jednolity&kol=okragly&piers=Fikcja%20Bank&liga=l4&baza=%23c8102e&dod=%23ffffff&spod=%23ffffff", kadry: ["rekaw", ["przod", 0, [0, 1.42, 0.1], 3.2]] },
  { id: "n_pp", q: "betclic=1&wzor=jednolity&kol=okragly&piers=Fikcja%20Bank&liga=pp&baza=%23ffffff&dod=%23c8102e&spod=%23c8102e", kadry: ["rekaw", ["przod", 0, [0, 1.42, 0.1], 3.2]] },
  { id: "n_sp", q: "betclic=1&wzor=jednolity&kol=okragly&piers=Fikcja%20Bank&liga=sp&baza=%23004c97&dod=%23ffffff&spod=%23ffffff", kadry: ["rekaw", ["przod", 0, [0, 1.42, 0.1], 3.2]] },
  { id: "n_lm", q: "betclic=1&wzor=jednolity&kol=okragly&piers=Fikcja%20Bank&liga=lm&baza=%23004c97&dod=%23ffffff&spod=%23ffffff", kadry: ["rekaw", ["przod", 0, [0, 1.42, 0.1], 3.2]] },
  { id: "n_le", q: "betclic=1&wzor=jednolity&kol=okragly&piers=Fikcja%20Bank&liga=le&baza=%23ffffff&dod=%23c8102e&spod=%23c8102e", kadry: ["rekaw", ["przod", 0, [0, 1.42, 0.1], 3.2]] },
  { id: "n_lk", q: "betclic=1&wzor=jednolity&kol=okragly&piers=Fikcja%20Bank&liga=lk&baza=%23006b3f&dod=%23ffffff&spod=%23ffffff", kadry: ["rekaw", ["przod", 0, [0, 1.42, 0.1], 3.2]] },
  { id: "n_repr_ln", q: "betclic=1&liga=repr&mecz=ln&odz=ln&baza=%23ffffff&dod=%23dc143c&spod=%23dc143c&wzor=jednolity&kol=okragly", kadry: ["rekaw", ["przod", 0, [0, 1.42, 0.1], 3.2]] },
  { id: "n_repr_elms", q: "betclic=1&liga=repr&mecz=elMs&baza=%23dc143c&dod=%23ffffff&spod=%23ffffff&wzor=jednolity&kol=V", kadry: ["rekaw", ["przod", 0, [0, 1.42, 0.1], 3.2]] },
  // 1.6.6 (zgłoszenie: Zenit Łęczyce domowy, Chłód 8°, lajkry do połowy uda — biały pas spod nogawki): dół lajkr = dół spodenek,
  // lajkry i termo przylegają, spodenki i rękaw koszulki lekko odstają
  { id: "lajkry_udo", q: "baza=%231e5bff&dod=%23ffffff&spod=%23ffffff&getry=%231e5bff&wzor=jednolity&kol=okragly&zaw=1", chipy: ["Chłód 8°"], kadry: [["udo_bok", 1.45, [-0.14, 0.77, 0.02], 4.5], ["udo_przod", 0, [-0.07, 0.77, 0.06], 3.6], ["udo_nisko", 0.9, [-0.12, 0.77, 0.05], 4.0, -0.18], "rekaw"] },
  { id: "lajkry_krotkie", q: "baza=%231e5bff&dod=%23ffffff&spod=%23ffffff&getry=%231e5bff&wzor=jednolity&kol=okragly&zaw=1", chipy: ["Lato 18°", "Krótki + termo"], kadry: [["udo_bok", 1.45, [-0.14, 0.77, 0.02], 4.5], ["udo_przod", 0, [-0.07, 0.77, 0.06], 3.6], ["udo_nisko", 0.9, [-0.12, 0.77, 0.05], 4.0, -0.18], "rekaw"] },
  { id: "lajkry_kolano", q: "baza=%231e5bff&dod=%23ffffff&spod=%23ffffff&getry=%231e5bff&wzor=jednolity&kol=okragly&zaw=2", chipy: ["Chłód 8°"], kadry: [["udo_bok", 1.45, [-0.14, 0.77, 0.02], 4.5], ["udo_przod", 0, [-0.07, 0.77, 0.06], 3.6], ["udo_nisko", 0.9, [-0.12, 0.77, 0.05], 4.0, -0.18], "rekaw"] },
  { id: "lajkry_masywny", q: "baza=%231e5bff&dod=%23ffffff&spod=%23ffffff&getry=%231e5bff&wzor=jednolity&kol=okragly&zaw=1&waga=104&wzrost=176&poziom=8", chipy: ["Chłód 8°", "Krótki + termo"], kadry: [["udo_bok", 1.45, [-0.14, 0.77, 0.02], 4.5], ["udo_przod", 0, [-0.07, 0.77, 0.06], 3.6], ["udo_nisko", 0.9, [-0.12, 0.77, 0.05], 4.0, -0.18], "rekaw"] },
  { id: "lajkry_inny", q: "baza=%231e5bff&dod=%23ffffff&spod=%23ffffff&getry=%231e5bff&wzor=jednolity&kol=okragly&zaw=1", lajk: "#0b1d4f", chipy: ["Chłód 8°"], kadry: [["udo_bok", 1.45, [-0.14, 0.77, 0.02], 4.5], ["udo_przod", 0, [-0.07, 0.77, 0.06], 3.6], ["udo_nisko", 0.9, [-0.12, 0.77, 0.05], 4.0, -0.18], "rekaw"] },
  { id: "lajkry_br", q: "br=1&baza=%2300a651&dod=%23111111&spod=%23111111&getry=%2300a651&wzor=jednolity&kol=okragly&zaw=0", chipy: ["Chłód 8°"], kadry: [["udo_bok", 1.45, [-0.14, 0.77, 0.02], 4.5], ["udo_przod", 0, [-0.07, 0.77, 0.06], 3.6], ["udo_nisko", 0.9, [-0.12, 0.77, 0.05], 4.0, -0.18], "rekaw"] },
  // 2.1.20 (sesja 5, E2): zbliżenia twarzy postaci 4K prawdziwą ścieżką gry (twarz z DNA, oczy, włosy, kołnierz) — kontrola K1–K10
  { id: "twarz4k", q: "baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly", kadry: [["twarz", 0, [0, 1.74, 0.06], 5], ["twarz34", 0.6, [0, 1.74, 0.06], 5], ["ucho", 1.45, [0, 1.74, 0.03], 5], ["oko", 0.2, [0.036, 1.77, 0.12], 11]] },
  { id: "twarz4k_z1", q: "baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly&zaw=1", kadry: [["twarz", 0, [0, 1.74, 0.06], 5], ["twarz34", 0.6, [0, 1.74, 0.06], 5], ["ucho", 1.45, [0.06, 1.74, 0.03], 7]] },
  { id: "twarz4k_z2", q: "baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly&zaw=2", kadry: [["twarz", 0, [0, 1.74, 0.06], 5], ["twarz34", 0.6, [0, 1.74, 0.06], 5], ["ucho", 1.45, [0.06, 1.74, 0.03], 7]] },
  { id: "twarz4k_z3", q: "baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly&zaw=3", kadry: [["twarz", 0, [0, 1.74, 0.06], 5], ["twarz34", 0.6, [0, 1.74, 0.06], 5], ["ucho", 1.45, [0.06, 1.74, 0.03], 7]] },
  { id: "twarz4k_z4", q: "baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly&zaw=4", kadry: [["twarz", 0, [0, 1.74, 0.06], 5], ["twarz34", 0.6, [0, 1.74, 0.06], 5], ["ucho", 1.45, [0.06, 1.74, 0.03], 7]] },
  { id: "lod0", q: "baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly&lod=0", kadry: [["caly", 0.5, [0, 0.95, 0], 1.3], ["twarz", 0.4, [0, 1.65, 0.03], 3], ["tv", 0.5, [0, 0.95, 0], 0.3]] },
  { id: "lod1", q: "baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly&lod=1", kadry: [["caly", 0.5, [0, 0.95, 0], 1.3], ["twarz", 0.4, [0, 1.65, 0.03], 3], ["tv", 0.5, [0, 0.95, 0], 0.3]] },
  { id: "lod2", q: "baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly&lod=2", kadry: [["caly", 0.5, [0, 0.95, 0], 1.3], ["twarz", 0.4, [0, 1.65, 0.03], 3], ["tv", 0.5, [0, 0.95, 0], 0.3]] },
  { id: "lodp0", q: "baza=%23c8102e&dod=%23ffffff&wzor=pasy&kol=okragly&lod=0", kadry: [["caly", 0.5, [0, 0.95, 0], 1.3], ["twarz", 0.4, [0, 1.65, 0.03], 3], ["tv", 0.5, [0, 0.95, 0], 0.3]] },
  { id: "lodp1", q: "baza=%23c8102e&dod=%23ffffff&wzor=pasy&kol=okragly&lod=1", kadry: [["caly", 0.5, [0, 0.95, 0], 1.3], ["twarz", 0.4, [0, 1.65, 0.03], 3], ["tv", 0.5, [0, 0.95, 0], 0.3]] },
  { id: "twarz4k_ciemna", q: "baza=%23005ca9&dod=%23ffffff&wzor=jednolity&kol=V&sk=6", kadry: [["twarz", 0, [0, 1.74, 0.06], 5], ["twarz34", 0.6, [0, 1.74, 0.06], 5]] },
  { id: "pole_zima", q: "baza=%23006b3f&dod=%23ffffff&wzor=jednolity&kol=V&zaw=3", chipy: ["Mróz −8°"] },
  // zgłoszenie: Wikęd Luzino (Betclic 3. Liga), komplet wyjazdowy — śliniak Betclic między producentem a herbem, ucięty napis na rękawie
  { id: "betclic_wiked", q: "betclic=1&baza=%231d2b5a&dod=%23d4213d&spod=%23d4213d&wzor=jednolity&kol=V", kadry: ["herb", ["rekawL", 1.35, [0.2, 1.33, 0], 2.4], ["rekawP", -1.35, [-0.2, 1.33, 0], 2.4], ["piers", 0, [0, 1.38, 0.1], 2.6]] },
  { id: "betclic_okragly", q: "betclic=1&baza=%231d2b5a&dod=%23d4213d&spod=%23d4213d&wzor=jednolity&kol=okragly", kadry: ["herb", ["rekawL", 1.35, [0.2, 1.33, 0], 2.4], ["piers", 0, [0, 1.38, 0.1], 2.6]] },
  // zgłoszenie #1151: AKS 1947 Busko Zdrój (Betclic 3. Liga), domowy — „Betclic” pod linią herbu, nad sponsorem; + Ekstraklasa i II liga
  { id: "betclic_busko", q: "betclic=1&liga=l3&baza=%23e0262b&dod=%23ffffff&spod=%23ffffff&getry=%23e0262b&wzor=jednolity&kol=V&rekaw=Gajewski%20Transport", kadry: [["rekawL", 1.35, [0.2, 1.33, 0], 2.4], ["piers", 0, [0, 1.38, 0.1], 2.6]] },
  { id: "betclic_busko_sam", q: "betclic=1&liga=l3&baza=%23e0262b&dod=%23ffffff&spod=%23ffffff&wzor=jednolity&kol=V&tryb=stroj&rekaw=Gajewski%20Transport", kadry: [["piers", 0, [0, 1.38, 0.1], 2.6]] },
  { id: "ekstraklasa", q: "betclic=1&liga=ekstra&baza=%23005ca9&dod=%23ffffff&spod=%23ffffff&wzor=jednolity&kol=okragly&piers=Kamionylan%20Ogrody", kadry: [["rekawP", -1.35, [-0.2, 1.33, 0], 2.4], ["piers", 0, [0, 1.38, 0.1], 2.6]] },
  { id: "liga2_polo", q: "betclic=1&liga=l2&baza=%23ffd400&dod=%23111111&spod=%23111111&wzor=jednolity&kol=polo", kadry: [["rekawP", -1.35, [-0.2, 1.33, 0], 2.4], ["piers", 0, [0, 1.38, 0.1], 2.6]] },
  // #1154: rozgrywki świata — Lech w LM, klub zagraniczny w LE, Polska A el. MŚ i towarzyski, CONMEBOL (Brazylia, 5 gwiazdek), CAF (Senegal)
  { id: "lech_lm", q: "betclic=1&liga=lm&baza=%23004c97&dod=%23ffffff&spod=%23ffffff&wzor=jednolity&kol=okragly&piers=Fikcja%20Bank", kadry: [["rekawP", -1.35, [-0.2, 1.33, 0], 2.4], ["rekawL", 1.35, [0.2, 1.33, 0], 2.4], ["piers", 0, [0, 1.38, 0.1], 2.6]] },
  { id: "zagr_le", q: "betclic=1&liga=le&baza=%23ffffff&dod=%23c8102e&spod=%23c8102e&wzor=pasy&kol=V&piers=Fikcja%20Bank", kadry: [["piers", 0, [0, 1.38, 0.1], 2.6]] },
  { id: "polska_elms", q: "betclic=1&liga=repr&mecz=elMs&baza=%23ffffff&dod=%23dc143c&spod=%23dc143c&wzor=jednolity&kol=okragly", kadry: [["rekawP", -1.35, [-0.2, 1.33, 0], 2.4], ["piers", 0, [0, 1.38, 0.1], 2.6]] },
  { id: "polska_herb", q: "betclic=1&liga=repr&mecz=tow&herbKadr=1&baza=%23ffffff&dod=%23dc143c&spod=%23dc143c&wzor=jednolity&kol=V", kadry: [["piers", 0, [0, 1.38, 0.1], 2.6]] }, // G60: herb kadry na koszulce Polski
  { id: "polska_tow", q: "betclic=1&liga=repr&mecz=tow&baza=%23dc143c&dod=%23ffffff&spod=%23ffffff&wzor=jednolity&kol=V", kadry: [["piers", 0, [0, 1.38, 0.1], 2.6]] },
  { id: "brazylia", q: "betclic=1&liga=repr&mecz=tow&gw=5&baza=%23ffdf00&dod=%23009c3b&spod=%23002776&getry=%23ffffff&wzor=jednolity&kol=V", kadry: [["piers", 0, [0, 1.38, 0.1], 2.6]] },
  { id: "senegal", q: "betclic=1&liga=repr&mecz=tow&baza=%23ffffff&dod=%2300853f&spod=%23ffffff&wzor=jednolity&kol=polo", kadry: [["piers", 0, [0, 1.38, 0.1], 2.6]] },
  { id: "betclic_polo", q: "betclic=1&baza=%23ffffff&dod=%23d4213d&wzor=jednolity&kol=polo", kadry: [["piers", 0, [0, 1.38, 0.1], 2.6]] },
  // łatka 1.4: getry cięte nad kostką + skarpety antypoślizgowe (nawyk z DNA — kilku zawodników kadry) i łydka nad opuszczonym getrem
  // w mrozie (zgłoszenie: Zenit Łęczyce, „Opaska kapitana”) — odcień skóry z DNA, różne karnacje
  ...[0, 1, 2, 3, 4, 5].map((z) => ({ id: `skarpety_z${z}`, q: `baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly&zaw=${z}` })),
  ...[0, 1, 2, 4].map((z) => ({ id: `skarpety_klB_z${z}`, q: `baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly&zaw=${z}&poziom=9` })), // klasa B: dowolny kolor skarpet
  // ochraniacze: spod opuszczonego getra widać ochraniacz (kolor, obrys, opaska), getr normalny — lekkie wybrzuszenie
  ...[1, 3, 5, 6].map((z) => ({ id: `ochr_nisko_z${z}`, q: `baza=%23005ca9&dod=%23ffffff&wzor=jednolity&kol=okragly&zaw=${z}`, chipy: ["Opuszczone"] })),
  ...[1, 3].map((z) => ({ id: `ochr_wysoko_z${z}`, q: `baza=%23005ca9&dod=%23ffffff&wzor=jednolity&kol=okragly&zaw=${z}`, chipy: ["Nad kolano"] })),
  ...[0, 2, 4, 7].map((z) => ({ id: `lydka_mroz_z${z}`, q: `baza=%237b2fd6&dod=%23ffffff&wzor=jednolity&kol=V&zaw=${z}`, chipy: ["Mróz −8°", "Opuszczone"] })),
  // 2.2.0 UBIÓR: strój w ruchu — trzy wysokości getra × pozy z klipów gry; kadry na kość (kolano, kostka) i z daleka (TV); --szybko pomija pomiar fps
  ...[["kol", "doKolana"], ["nad", "nadKolano"], ["opu", "opuszczone"]].flatMap(([i, chip]) => [["", ""], ["_br", "br=1&"]].map(([b, q]) => ({ id: `ruch_${i}${b}`, q: `${q}baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly&zaw=${b ? 0 : 1}&pog=lato&get=${chip}`, pozy: POZY_UBIORU, kadry: KADRY_UBIORU }))),
  ...[["lajkry", 1, "chlod"], ["mroz", 3, "mroz"]].map(([i, z, chip]) => ({ id: `ruch_${i}`, q: `baza=%231e5bff&dod=%23ffffff&spod=%23ffffff&getry=%231e5bff&wzor=jednolity&kol=okragly&zaw=${z}&pog=${chip}`, pozy: POZY_UBIORU, kadry: KADRY_UBIORU })),
  ...[[0, "#c62828"], [1, "#111111"]].map(([z, m]) => ({ id: `czapka_z${z}`, q: `br=1&baza=%2300a651&dod=%23111111&wzor=jednolity&kol=okragly&zaw=${z}&pog=lato`, maska: m, pozy: [["stoi", 0]], kadry: [["przod", 0, "head", 6], ["polprofil", 0.75, "head", 6], ["bok", 1.5, "head", 5], ["tyl", 3.1, "head", 5]] })), // czapka bramkarza z daszkiem
  ...[1, 2, 5].map((z) => ({ id: `ruch_czarne_z${z}`, q: `baza=%231a1816&dod=%23ffffff&spod=%23ffffff&getry=%231a1816&wzor=jednolity&kol=okragly&zaw=${z}&pog=lato&get=doKolana`, pozy: [["stoi", 0]], kadry: [["kostka", 0.9, "foot_l", 6]] })), // czarne getry: skarpeta i taśma w tym samym kolorze
  ...[[1, "czarna"], [3, "przezroczysta"], [0, "czarna"]].map(([z, m]) => ({ id: `maska_${m}_z${z}`, q: `baza=%23c8102e&dod=%23ffffff&wzor=jednolity&kol=okragly&zaw=${z}&pog=lato`, maska: m, pozy: [["stoi", 0]], kadry: [["przod", 0, "head", 6], ["polprofil", 0.75, "head", 6], ["bok", 1.5, "head", 6], ["tyl", 3.1, "head", 5]] })), // 2.2.0: maska ochronna
].filter((s) => !arg("--tylko") || arg("--tylko").split(",").includes(s.id));

// ——— build ———
const esbuild = await import(GRA + "/node_modules/esbuild/lib/main.js");
const H = path.join(ZR, "scripts/stroje3d");
if (ZR !== GRA) { fs.mkdirSync(H, { recursive: true }); fs.copyFileSync(path.join(TU, "harness360.tsx"), path.join(H, "harness360.tsx")); fs.mkdirSync(path.join(ZR, "scripts/zdjecie-druzyny/podglad"), { recursive: true }); fs.copyFileSync(path.join(GRA, "scripts/zdjecie-druzyny/podglad/stan.json"), path.join(ZR, "scripts/zdjecie-druzyny/podglad/stan.json")); }
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onResolve({ filter: /\/naszywkiObraz$/ }, () => ({ path: "nasz", namespace: "stub" }));
  b.onResolve({ filter: /data\/herby$/ }, () => ({ path: "herby", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: a.path === "nasz" ? "export function strojMeczu() { throw new Error('stub'); } export const tloNaszywki = () => null;" : a.path === "herby" ? "export const HERBY = {};" : "export const getAssetByID = () => null; export const registerAsset = () => 0;", loader: "js" }));
} };
const BUD = path.join(OUT, "build"); fs.mkdirSync(BUD, { recursive: true });
await esbuild.build({ entryPoints: [path.join(H, "harness360.tsx")], bundle: true, outdir: BUD, format: "esm", splitting: true, plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".js": "jsx" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "error", minify: true,
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(path.join(BUD, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;margin:0;background:#05080d}#root{display:flex}</style></head><body><div id="root"></div><script type="module" src="harness360.js"></script></body></html>`);

// ——— serwer + przeglądarka (jedna naraz) ———
const srv = spawn("python3", ["-m", "http.server", "0", "--bind", "127.0.0.1"], { cwd: BUD, stdio: ["ignore", "pipe", "pipe"] });
const port = await new Promise((ok) => { const f = (d) => { const m = /port (\d+)/.exec(String(d)); if (m) ok(+m[1]); }; srv.stdout.on("data", f); srv.stderr.on("data", f); });
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const SZYBKO = process.argv.includes("--szybko"), PROFIL = arg("--profil"); // --profil wysoki|ultra: pełna postać 4K (bez tego programowy WebGL = profil słaby)
const ctx = await b.newContext({ viewport: { width: URZ.w, height: URZ.h }, deviceScaleFactor: +arg("--dpr", URZ.dpr), userAgent: URZ.ua, isMobile: true, hasTouch: true });
if (PROFIL) await ctx.addInitScript((v) => localStorage.setItem("dz_profil", v), PROFIL);
const wyniki = {}; const bledy = [];
try {
  for (const sc of SCEN) {
    const p = await ctx.newPage(); p.on("pageerror", (e) => bledy.push(`${sc.id}: ${e.message}`));
    const cdp = await ctx.newCDPSession(p); const cpu = +arg("--cpu", "1"); if (cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
    try {
      await p.goto(`http://127.0.0.1:${port}/index.html?${sc.q}`);
      await p.waitForFunction(() => window.__stroj360?.staty?.gotowy === true, null, { timeout: 180000 });
      for (const c of sc.chipy ?? []) {
        const loc = p.getByText(c, { exact: true }).first();
        if (await loc.count()) { await p.evaluate(() => { window.__stroj360.staty.gotowy = false; }); await loc.click(); await p.waitForFunction(() => window.__stroj360?.staty?.gotowy === true, null, { timeout: 180000 }).catch(() => undefined); }
        else bledy.push(`${sc.id}: brak chipu „${c}” (stara wersja?)`);
      }
      if (sc.lajk) await p.evaluate((kol) => { // 1.6.6: lajkry w innym kolorze niż spodenki (kontrola widoczności warstwy w szparze nogawki)
        window.__stroj360.widok().scena.traverse((o) => { const u = o.material?.userData?.lajkryU; if (u) u.uLajk.value.set(kol); }); }, sc.lajk);
      if (sc.pozy && process.env.POMIAR360) console.log(await p.evaluate(fs.readFileSync(process.env.POMIAR360, "utf8")));
      if (sc.pozy) { // 2.2.0: zamrożone pozy z ruchu × kadry na kość
        if (sc.maska) console.log("maska", await p.evaluate((m) => window.__maska(m), sc.maska));
        for (const [klip, faza] of sc.pozy) { if (arg("--poza") && !arg("--poza").split(",").includes(klip)) continue;
          if (!(await p.evaluate(([k, f]) => window.__poza(k, f), [klip, faza]))) { bledy.push(`${sc.id}: brak klipu ${klip}`); continue; }
          for (const [n, kat, kosc, zoom] of sc.kadry) { if (arg("--kadr") && !arg("--kadr").split(",").includes(n)) continue;
            const jpg = await p.evaluate(({ kat, kosc, zoom }) => window.__kadr(kat, kosc, zoom), { kat, kosc, zoom });
            fs.writeFileSync(path.join(OUT, `${sc.id}_${klip}_${n}.jpg`), Buffer.from(jpg.split(",")[1], "base64")); } }
        wyniki[sc.id] = { pozy: sc.pozy.length, etapy: await p.evaluate(() => window.__stroj360.staty.etapy) }; await p.close(); continue; }
      await p.evaluate(() => window.__ochr?.()); if (process.env.POMIAR360) console.log(await p.evaluate(fs.readFileSync(process.env.POMIAR360, "utf8"))); await p.evaluate(() => window.__stroj360.ustaw(0, 1)); await p.waitForTimeout(1500);
      await p.screenshot({ path: path.join(OUT, `${sc.id}_caly.png`) });
      const kadr = async (cel, plik, zap) => { await p.evaluate(({ cel, zap }) => { const s = window.__stroj360; if (cel === "kolnierz" && !s.kadry?.includes?.("kolnierz")) s.ustaw(zap[0], zap[1]); else s.pokaz(cel); }, { cel, zap }); await p.waitForTimeout(2200); await p.screenshot({ path: path.join(OUT, plik) }); };
      await kadr("kolnierz", `${sc.id}_kolnierz.png`, [0, 3.2]);
      await kadr("korki", `${sc.id}_getry.png`, [0.55, 3.4]);
      for (const k of sc.kadry ?? []) {
        if (Array.isArray(k) && k.length >= 4) { // [nazwa, kąt (rad), punkt modelu [x,y,z], zoom, pochylenie?] — kadr na dowolny punkt (jak dlonie360.mjs); pochylenie < 0 — z dołu
          await p.evaluate(({ kat, pt, zoom, poch }) => { const w = window.__stroj360.widok(); const s = w.skala || 1; const t = w.tgt.clone().set(pt[0] * s, pt[1] * s, pt[2] * s).applyAxisAngle(w.tgt.clone().set(0, 1, 0), kat);
            const kk = w.kat + Math.atan2(Math.sin(kat - w.kat), Math.cos(kat - w.kat)); w.auto = false; w.v = 0; w.cel = { kat: kk, zoom, pochyl: poch, t }; w.budz(); }, { kat: k[1], pt: k[2], zoom: k[3], poch: k[4] ?? 0.04 });
          await p.waitForTimeout(2200); await p.screenshot({ path: path.join(OUT, `${sc.id}_${k[0]}.png`) }); }
        else if (Array.isArray(k)) { await p.evaluate(([a, z]) => window.__stroj360.ustaw(a, z), [k[1], k[2]]); await p.waitForTimeout(2200); await p.screenshot({ path: path.join(OUT, `${sc.id}_${k[0]}.png`) }); }
        else await kadr(k, `${sc.id}_${k}.png`, [0, 3]);
      }
      if (SZYBKO) { wyniki[sc.id] = { ubior: await p.evaluate(() => window.__stroj360.staty.ubior) }; await p.close(); continue; }
      // pomiar płynności: 3 s obrotu (auto) — fps i koszt klatki
      await p.evaluate(() => { window.__stroj360.ustaw(0, 1); });
      const t0 = await p.evaluate(() => window.__stroj360.staty.klatki);
      const box = await p.evaluate(() => { const c = [...document.querySelectorAll("canvas")].find((x) => x.getBoundingClientRect().width > 100); const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
      const dotyk = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
      const ts = Date.now(); await dotyk("touchStart", [[box.x - 100, box.y]]);
      for (let i = 1; i <= 40; i++) { await dotyk("touchMove", [[box.x - 100 + i * 5, box.y]]); await p.waitForTimeout(30); }
      await dotyk("touchEnd", []); await p.waitForTimeout(800);
      const st = await p.evaluate(() => ({ ...window.__stroj360.staty }));
      wyniki[sc.id] = { fps: Math.round(((st.klatki - t0) * 1000) / (Date.now() - ts)), msKlatki: st.msKlatki, wywolania: st.wywolania, trojkaty: st.trojkaty, pamiec: st.pamiec, ubior: st.ubior };
    } catch (e) { wyniki[sc.id] = { blad: String(e).split("\n")[0] }; }
    await p.close();
  }
} finally { await b.close(); srv.kill(); }
fs.writeFileSync(path.join(OUT, "staty.json"), JSON.stringify({ urzadzenie: arg("--urzadzenie", "iphone"), cpu: +arg("--cpu", "1"), wyniki, bledy }, null, 1));
console.log(JSON.stringify({ OUT, wyniki, bledy }, null, 1));
