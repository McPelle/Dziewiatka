// Lista klubów BEZ oryginalnego herbu — tych, dla których gra rysuje herb generowany (ui/Herb.tsx: kluczHerbu() → undefined → HerbGenerowany)
// albo plik-zaślepkę (szara tarcza „?”).
// Dla KAŻDEJ ścieżki (regionu) z data/sciezki.ts tworzy nową grę (nowaGra) i sprawdza wszystkie kluby świata gry
// (Ekstraklasa → najniższa klasa, z rezerwami). Klub liczony raz (pierwsza, najwyższa liga, w której wystąpił).
//   npx tsx scripts/herby-brakujace/lista.ts [--json plik.json] [--woj prefiks] [--szczegoly]
// Wynik: podsumowanie per województwo i liga + lista braków (liga | województwo | miejscowość | klub).
import "./png";
import "../../src/data/sciezki"; // najpierw ścieżki: przerywa cykl importów swiat → … → regiony → sciezki → swiat
import { createHash } from "crypto";
import { existsSync, readFileSync, writeFileSync } from "fs";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { wojKlubu, wojSciezki } from "../../src/engine/regiony";
import { HERBY } from "../../src/data/herby";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import type { Klub } from "../../src/engine/types";

// Kopia logiki ui/Herb.tsx (tamten plik importuje react-native, więc nie da się go wczytać w Node).
const REZERWA = /\s+(II|III|IV|2|3)(?=\s|\/|$)/;
function nazwaPierwszejDruzyny(nazwa: string): string | null {
  if (!REZERWA.test(nazwa)) return null;
  return nazwa.replace("II/KS", "KS").replace(REZERWA, "").replace(/\s+/g, " ").trim();
}
function kluczHerbu(klub: Pick<Klub, "nazwa" | "herb">): string | undefined {
  const pierwsza = nazwaPierwszejDruzyny(klub.nazwa);
  if (pierwsza && HERB_PO_NAZWIE[pierwsza] && HERBY[HERB_PO_NAZWIE[pierwsza]]) return HERB_PO_NAZWIE[pierwsza];
  if (klub.herb && HERBY[klub.herb]) return klub.herb;
  const k = HERB_PO_NAZWIE[klub.nazwa];
  return k && HERBY[k] ? k : undefined;
}

// Plik-zaślepka (np. szara tarcza „?” z regiowyniki flags/0.jpg) to też brak oryginału: gra pokazuje wtedy znak zapytania.
// Rozpoznanie: znany odcisk MD5 albo ten sam plik pod ≥ 8 różnymi kluczami (prawdziwe herby dzielą 2–4 drużyny jednego klubu).
const ZASLEPKI_MD5 = new Set(["3b8f20980622652a38cd9741ff7d6fd4"]);
const md5Klucza = new Map<string, string>();
const kluczeMd5 = new Map<string, Set<string>>();
for (const [k, v] of Object.entries(HERBY)) {
  const f = (v as { uri?: string })?.uri;
  if (!f || !existsSync(f)) continue;
  const h = createHash("md5").update(readFileSync(f)).digest("hex");
  md5Klucza.set(k, h);
  const z = kluczeMd5.get(h) ?? new Set<string>(); z.add(k); kluczeMd5.set(h, z);
}
const bezPliku = new Set(Object.entries(HERBY).filter(([, v]) => { const f = (v as { uri?: string })?.uri; return !!f && !existsSync(f); }).map(([k]) => k));
if (bezPliku.size) console.log(`UWAGA: ${bezPliku.size} kluczy herbów wskazuje NIEISTNIEJĄCY plik (build gry się nie uda): ${[...bezPliku].slice(0, 12).join(", ")}${bezPliku.size > 12 ? ", …" : ""}\n`);
const zaslepka = (k?: string) => { if (k && bezPliku.has(k)) return true; const h = k ? md5Klucza.get(k) : undefined; return !!h && (ZASLEPKI_MD5.has(h) || (kluczeMd5.get(h)?.size ?? 0) >= 8); };

const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
const plikJson = arg("--json");
const filtr = arg("--woj") ?? "";
const szczegoly = process.argv.includes("--szczegoly");

interface Wpis { nazwa: string; herbowa: string; miasto: string; woj: string; poziom: number; liga: string; sciezki: string[]; herb: boolean; klucz?: string; zaslepka?: boolean }
const kluby = new Map<string, Wpis>();
// Kluby z danych (prawdziwe). Gdy liga ścieżki ma za mało drużyn w danych, nowaGra dopełnia ją nazwą wylosowaną
// (swiat.ts: nazwaWylosowana — fikcyjny klub, który z natury nie ma oryginalnego herbu) — liczone osobno.
const PRAWDZIWE = new Set<string>();
for (const sc of SCIEZKI) for (const l of sc.ligi) for (const k of l.kluby ?? []) PRAWDZIWE.add(k.nazwa);
const wylosowane = new Map<string, Set<string>>(); // ścieżka → wylosowane nazwy
let nSciezek = 0;
for (const sc of SCIEZKI) {
  const wojSc = wojSciezki(sc.nazwa) ?? "(domyślna)";
  if (filtr && !sc.nazwa.startsWith(filtr) && wojSc !== filtr) continue;
  nSciezek++;
  const s = nowaGra("Test", sc);
  const ligaKlubu = new Map<string, { poziom: number; nazwa: string }>();
  for (const l of s.ligi) for (const id of l.kluby) ligaKlubu.set(id, { poziom: l.poziom, nazwa: l.nazwa });
  for (const k of Object.values(s.kluby)) {
    const l = ligaKlubu.get(k.id) ?? { poziom: 99, nazwa: "(poza ligą)" };
    const klucz = kluczHerbu(k);
    if (!PRAWDZIWE.has(k.nazwa)) { if (!klucz) { const z = wylosowane.get(`${sc.nazwa} — ${l.nazwa} (poziom ${l.poziom})`) ?? new Set<string>(); z.add(k.nazwa); wylosowane.set(`${sc.nazwa} — ${l.nazwa} (poziom ${l.poziom})`, z); } continue; }
    const w = kluby.get(k.nazwa);
    if (w) { if (!w.sciezki.includes(sc.nazwa)) w.sciezki.push(sc.nazwa); if (l.poziom < w.poziom) Object.assign(w, { poziom: l.poziom, liga: l.nazwa }); continue; }
    const woj = l.poziom <= 4 ? (wojKlubu(k) ?? "?") : (wojKlubu(k) ?? wojSc);
    kluby.set(k.nazwa, { nazwa: k.nazwa, herbowa: nazwaPierwszejDruzyny(k.nazwa) ?? k.nazwa, miasto: k.miasto, woj, poziom: l.poziom, liga: l.nazwa, sciezki: [sc.nazwa], herb: !!klucz && !zaslepka(klucz), klucz, zaslepka: zaslepka(klucz) || undefined });
  }
}
const wszystkie = [...kluby.values()];
const braki = wszystkie.filter((k) => !k.herb).sort((a, b) => a.poziom - b.poziom || a.woj.localeCompare(b.woj, "pl") || a.liga.localeCompare(b.liga, "pl") || a.nazwa.localeCompare(b.nazwa, "pl"));
// Herb „do znalezienia” to herb pierwszej drużyny — rezerwy bez herbu odziedziczą go automatycznie.
const doZnalezienia = new Map<string, Wpis>();
for (const k of braki) if (!doZnalezienia.has(k.herbowa)) doZnalezienia.set(k.herbowa, k);

const SZCZEBEL = ["", "Ekstraklasa", "I liga", "II liga", "III liga", "IV liga", "V liga / okręgowa", "okręgowa / A", "klasa A / B", "klasa B / C", "klasa C"];
console.log(`Ścieżek (nowaGra): ${nSciezek}; klubów w światach gry: ${wszystkie.length}; bez oryginalnego herbu: ${braki.length} (herb generowany: ${braki.filter((k) => !k.zaslepka).length}, plik-zaślepka „?”: ${braki.filter((k) => k.zaslepka).length}) (różnych herbów do znalezienia: ${doZnalezienia.size})\n`);
const poWoj = new Map<string, [number, number]>();
for (const k of wszystkie) { const w = k.poziom <= 4 ? "ligi centralne" : k.woj; const t = poWoj.get(w) ?? [0, 0]; t[0]++; if (!k.herb) t[1]++; poWoj.set(w, t); }
console.log("Województwo / szczebel       klubów  bez herbu");
for (const [w, [n, b]] of [...poWoj].sort((a, b) => b[1][1] - a[1][1])) console.log(`  ${w.padEnd(26)} ${String(n).padStart(6)} ${String(b).padStart(10)}`);
const poPoz = new Map<number, [number, number]>();
for (const k of wszystkie) { const t = poPoz.get(k.poziom) ?? [0, 0]; t[0]++; if (!k.herb) t[1]++; poPoz.set(k.poziom, t); }
console.log("\nPoziom                        klubów  bez herbu");
for (const [p, [n, b]] of [...poPoz].sort((a, b) => a[0] - b[0])) console.log(`  ${(p + ". " + (SZCZEBEL[p] ?? "")).padEnd(26)} ${String(n).padStart(6)} ${String(b).padStart(10)}`);
console.log("\nBraki (poziom | liga | województwo | miejscowość | klub):");
for (const k of braki) console.log(`  ${k.poziom} | ${k.liga} | ${k.woj} | ${k.miasto} | ${k.nazwa}${k.herbowa !== k.nazwa ? `  (rezerwy → ${k.herbowa})` : ""}${k.zaslepka ? `  [plik-zaślepka „?”: ${k.klucz}]` : ""}${szczegoly ? `  [${k.sciezki.length} ścieżek]` : ""}`);
if (wylosowane.size) {
  console.log(`\nLigi dopełnione klubami WYLOSOWANYMI (fikcyjne nazwy — brak drużyn w danych ścieżki; herb generowany z natury): ${wylosowane.size}`);
  for (const [g, z] of wylosowane) console.log(`  ${g}: ${z.size} (${[...z].slice(0, 3).join(", ")}${z.size > 3 ? ", …" : ""})`);
}
if (plikJson) { writeFileSync(plikJson, JSON.stringify({ braki, doZnalezienia: [...doZnalezienia.values()], wylosowane: Object.fromEntries([...wylosowane].map(([g, z]) => [g, [...z]])), liczby: { sciezek: nSciezek, klubow: wszystkie.length, brakow: braki.length } }, null, 1)); console.log(`\nJSON: ${plikJson}`); }
