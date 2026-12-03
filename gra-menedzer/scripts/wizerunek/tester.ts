// Tester generatora wizerunku: npx tsx scripts/wizerunek/tester.ts
// A. kolory zdjęcia → palety modelu 3D; B. rejestr: zapis/odczyt klucza, stare data URI → klucz, eksport/import ze zdjęciami;
// C. test statyczny: każde miejsce z portretem idzie przez API (Twarz.tsx → wizerunek), 3D przez hak w ustawTwarz,
//    kod 3D nie dociąga react-native, moduł wizerunku nie wysyła niczego w sieć (prywatność).
import "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native/AsyncStorage)
import fs from "node:fs";
import path from "node:path";

const GRA = path.resolve(__dirname, "../..");
let bledy = 0, ok = 0;
const sprawdz = (warunek: unknown, opis: string) => { if (warunek) { ok++; console.log("  ✔ " + opis); } else { bledy++; console.log("  ✘ " + opis); } };

async function main() {
  // ——— A. kolory ———
  console.log("A. Kolory zdjęcia → karnacja i włosy modelu");
  const { analizujKolory, KADR } = await import("../../src/ui/wizerunek/kolory");
  const syntetyczne = (skora: [number, number, number], wlosy: [number, number, number]) => {
    const N = 128, px = new Uint8ClampedArray(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, i = (y * N + x) * 4;
      const dx = (u - KADR.cx) / KADR.rx, dy = (v - KADR.cy) / KADR.ry;
      const c: [number, number, number] = dx * dx + dy * dy <= 1 ? skora : v < KADR.cy - KADR.ry + 0.06 && Math.abs(u - 0.5) < 0.3 ? wlosy : [70, 90, 140];
      px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
    }
    return analizujKolory(px, N, N);
  };
  const jasna = syntetyczne([240, 200, 170], [60, 40, 25]), ciemna = syntetyczne([110, 70, 45], [20, 16, 14]), blond = syntetyczne([226, 178, 140], [205, 176, 122]);
  console.log("   jasna:", jasna, "\n   ciemna:", ciemna, "\n   blond:", blond);
  sprawdz(jasna.skoraIdx <= 2, "jasna karnacja → indeks 0–2");
  sprawdz(ciemna.skoraIdx >= 5, "ciemna karnacja → indeks 5–7");
  sprawdz(blond.wlosyIdx === 6 || blond.wlosyIdx === 9 || blond.wlosyIdx === 5, "blond włosy → paleta jasnych włosów");
  sprawdz(ciemna.wlosyIdx <= 1, "czarne włosy → indeks 0–1");

  // ——— A2. fryzura i zarost z obrysu + natywny odczyt JPEG bez canvasu (wzorce: syntetyczne rysunki, nie prawdziwe osoby) ———
  console.log("A2. Fryzura i zarost z obrysu (dekoder JPEG bez canvasu)");
  const { jpegDoMalego, doKwadratu } = await import("../../src/ui/wizerunek/jpegMaly");
  const wz = (n: string) => { const m = jpegDoMalego(new Uint8Array(fs.readFileSync(path.join(__dirname, "wzorce", n)))); return m ? { m, k: analizujKolory(doKwadratu(m, 64), 64, 64) } : null; };
  const lb = wz("lysy_broda.jpg"), db = wz("dlugie_blond.jpg"), af = wz("afro_ciemna.jpg"), kr = wz("krotkie.jpg");
  for (const [n, x] of [["łysy z brodą", lb], ["długie blond", db], ["afro", af], ["krótkie", kr]] as const) console.log(`   ${n}: ${x ? `${x.m.w}×${x.m.h}, skóra ${x.k.skora} (${x.k.skoraIdx}), włosy ${x.k.wlosy} (${x.k.wlosyIdx}), styl ${x.k.stylIdx}, zarost ${x.k.zarostIdx}, obrys ${JSON.stringify(x.k.obrys)}` : "—"}`);
  sprawdz(lb && lb.m.w === 32 && lb.k.skoraIdx <= 3, "JPEG baseline 4:2:0 → obraz 1/8 i karnacja (bez canvasu)");
  sprawdz(db && db.k.skoraIdx <= 2, "JPEG 4:4:4 → jasna karnacja");
  sprawdz(jpegDoMalego(new Uint8Array(fs.readFileSync(path.join(__dirname, "wzorce", "progresywny.jpg")))) === null, "progresywny JPEG → null (kolory domyślne)");
  sprawdz(lb?.k.stylIdx === 3, "łysy → fryzura 3 (ogolona)");
  sprawdz(lb && lb.k.zarostIdx >= 2, "broda → zarost 2–3");
  sprawdz(db?.k.stylIdx === 5, "włosy po bokach poniżej oczu → dłuższa fryzura (5)");
  sprawdz(af?.k.stylIdx === 4, "wysoka objętość → fryzura 4 (afro/objętość)");
  sprawdz(kr && [0, 1, 2].includes(kr.k.stylIdx) && kr.k.zarostIdx === 0, "krótkie włosy bez zarostu → 0–2, zarost 0");

  // ——— B. rejestr, klucze, zapis/odczyt, eksport/import ———
  console.log("B. Rejestr wizerunków");
  const W = await import("../../src/ui/wizerunek");
  const R = await import("../../src/ui/wizerunek/rejestr");
  const uri = "data:image/jpeg;base64," + "A".repeat(4000);
  const s = { trener: "Jan Testowy", trenerSeed: "Jan Testowy", trenerDna: 4242, trenerZdjecie: uri, zawodnicy: { z1: { id: "z1", imie: "Adam", nazwisko: "Próbny", dna: 777, zdjecie: undefined as string | undefined, poz: "NAP", wiek: 23 } } } as any;
  W.migrujWizerunki(s);
  sprawdz(W.czyKluczWizerunku(s.trenerZdjecie), `stare data URI trenera → klucz w zapisie (${s.trenerZdjecie})`);
  sprawdz(JSON.stringify(s).length < 1000, `zapis bez zdjęcia (rozmiar ${JSON.stringify(s).length} B)`);
  const wt = W.wizerunekOsoby(W.OSOBA_TRENERA, s);
  sprawdz(wt.rodzaj === "zdjecie" && wt.duze === uri, "wizerunekOsoby('trener') → zdjęcie gracza");
  sprawdz(W.wizerunekPoDna(4242)?.klucz === s.trenerZdjecie, "wizerunekPoDna(DNA trenera) → to samo zdjęcie (3D, portrety po DNA)");
  sprawdz(W.wizerunekOsoby("zawodnik:z1", s).rodzaj === "generowany", "zawodnik bez zdjęcia → generowany (DNA)");
  // nowy rekord (jak z edytora kadru) i przypięcie do zawodnika
  const rek = { klucz: "wiz:test1", duze: "data:image/jpeg;base64,DUZE", mini: "data:image/jpeg;base64,MINI", skora: "#8d5a3b", wlosy: "#151010", skoraIdx: 6, wlosyIdx: 0, utworzono: 1 };
  await W.dodajRekordWizerunku(rek);
  W.ustawWizerunek(s, W.osobaZawodnika("z1"), rek.klucz);
  sprawdz(s.zawodnicy.z1.zdjecie === "wiz:test1", "ustawWizerunek → w zapisie tylko klucz");
  sprawdz(s.zawodnicy.z1.twarz?.skora === 6 && s.zawodnicy.z1.twarz?.wlosy === 0, "karnacja i włosy modelu 3D ze zdjęcia (z.twarz)");
  sprawdz(W.obrazPortretu(undefined, 777, 40)?.uri === rek.mini, "portret listy (mały) po DNA → miniatura");
  sprawdz(W.obrazPortretu("wiz:test1", undefined, 120)?.uri === rek.duze, "duży portret po kluczu → 512 px");
  // odczyt z magazynu po „odświeżeniu” (pusta pamięć RAM)
  const { wczytajRekord } = await import("../../src/ui/wizerunek/magazyn");
  sprawdz((await wczytajRekord("wiz:test1"))?.mini === rek.mini, "rekord zapisany w magazynie urządzenia i odczytany po kluczu");
  // eksport → import (inne urządzenie)
  const eksport = JSON.parse(JSON.stringify(W.zEksportemWizerunkow(s)));
  sprawdz(Object.keys(eksport.wizerunkiEksport ?? {}).length === 2, "plik eksportu zawiera oba zdjęcia");
  R.pamiec.clear(); R.wczytywane.clear();
  W.migrujWizerunki(eksport);
  sprawdz(!("wizerunkiEksport" in eksport) && W.wizerunekOsoby("zawodnik:z1", eksport).rodzaj === "zdjecie", "import zapisu: zdjęcia wracają do magazynu, w stanie tylko klucze");
  W.ustawWizerunek(s, W.OSOBA_TRENERA, undefined);
  sprawdz(!s.trenerZdjecie && !W.wizerunekPoDna(4242), "usunięcie zdjęcia trenera → znowu generowany");

  // ——— C. test statyczny ———
  console.log("C. Wszystkie miejsca z twarzą idą przez API wizerunku");
  const czytaj = (p: string) => fs.readFileSync(path.join(GRA, p), "utf8");
  const pliki: string[] = [];
  const chodz = (d: string) => { for (const f of fs.readdirSync(path.join(GRA, d), { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) chodz(p); else if (/\.tsx?$/.test(f.name)) pliki.push(p); } };
  chodz("src/ui");
  const zTwarza = pliki.filter((p) => /<Twarz\w*\b/.test(czytaj(p)) && !p.endsWith("Twarz.tsx"));
  console.log(`   komponenty z portretem (${zTwarza.length}): ${zTwarza.map((p) => path.basename(p, ".tsx")).join(", ")}`);
  sprawdz(zTwarza.length >= 20, "lista komponentów z portretem znaleziona");
  const tw = czytaj("src/ui/Twarz.tsx");
  sprawdz(/from "\.\/wizerunek"/.test(tw) && /obrazPortretu\(/.test(tw), "Twarz.tsx (wspólny portret) bierze obraz z API wizerunku");
  const obejscia = pliki.filter((p) => !p.endsWith("Twarz.tsx") && !p.includes("/wizerunek/") && /<Image[^>]*uri:\s*[\w.?]*(zdjecie|trenerZdjecie)\b/.test(czytaj(p)));
  sprawdz(!obejscia.length, `żaden ekran nie rysuje zdjęcia z pominięciem API${obejscia.length ? ": " + obejscia.join(", ") : ""}`);
  const zapisDanych = pliki.filter((p) => !p.includes("/wizerunek/") && /(trenerZdjecie|\.zdjecie)\s*=\s*r\b/.test(czytaj(p)));
  sprawdz(!zapisDanych.length, `żaden ekran nie zapisuje surowego zdjęcia do stanu${zapisDanych.length ? ": " + zapisDanych.join(", ") : ""}`);
  sprawdz(/nalozWizerunekNaModel\(root, osoba\)/.test(czytaj("src/ui/three/twarzModelu.ts")), "3D: hak w ustawTwarz (każda scena: mecz, ławka, konferencja, rozmowa, szatnia, zdjęcie drużyny)");
  sprawdz(/typ: "trener"/.test(czytaj("src/ui/three/Mecz3D.tsx")), "Mecz3D: ujęcia trenera przy linii (gol, zmiana, kartka)");
  sprawdz((czytaj("src/ui/MeczNaZywo.tsx").match(/<TwarzZawodnika /g) ?? []).length >= 3, "plansze transmisji (składy, zmiana/kartka, gol) z portretami przez Twarz");
  const z = czytaj("src/ui/zapis.ts");
  sprawdz(/migrujWizerunki\(s\)/.test(z) && /zEksportemWizerunkow\(s\)/.test(z), "zapis: migracja kluczy + eksport/schowek ze zdjęciami");
  sprawdz(/wizerunekPoDna/.test(czytaj("src/ui/zdjecie/opis.ts")), "zdjęcie drużyny 3D: klucz obrazu zmienia się ze zdjęciem gracza");
  // kod 3D bez react-native (strony testowe esbuild, leniwa paczka 3D)
  const importy = (p: string, odw = new Set<string>()): Set<string> => {
    if (odw.has(p)) return odw; odw.add(p);
    for (const m of czytaj(p).matchAll(/^import\s+(?!type)[^;]*?from\s+"([^"]+)"/gm)) {
      const spec = m[1]; if (!spec.startsWith(".")) { odw.add("pkg:" + spec); continue; }
      const baza = path.join(path.dirname(p), spec);
      const cel = [baza + ".ts", baza + ".tsx", path.join(baza, "index.ts")].find((x) => fs.existsSync(path.join(GRA, x)));
      if (cel && cel.includes("/wizerunek/")) importy(cel, odw);
    }
    return odw;
  };
  const z3d = [...importy("src/ui/wizerunek/wizerunek3d.ts")];
  sprawdz(!z3d.some((x) => /react-native/.test(x)), `wizerunek3d.ts bez react-native (${z3d.filter((x) => !x.startsWith("pkg:")).length} modułów)`);
  const siec = fs.readdirSync(path.join(GRA, "src/ui/wizerunek")).filter((f) => /\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|navigator\.share)\s*\(/.test(czytaj("src/ui/wizerunek/" + f)));
  sprawdz(!siec.length, "prywatność: moduł wizerunku nie wykonuje żadnych zapytań sieciowych");
  sprawdz(/nigdzie go nie wysyła/.test(czytaj("src/ui/wizerunek/rejestr.ts")) && /TEKST_PRYWATNOSCI/.test(czytaj("src/ui/wizerunek/EdytorKadru.tsx")), "komunikat o prywatności przy wgrywaniu");
  console.log(`\nWynik: ${ok} ✔, ${bledy} ✘`);
  process.exit(bledy ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
