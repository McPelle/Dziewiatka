// Tester paczki P8 (pkt 42) — twarze prawdziwych osób na podobieństwo (parametry z wzoru, bez zdjęć w grze).
//   npx tsx scripts/paczka-p8/tester.ts
// Kod wyjścia 0 = wszystko ✓.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { dekoduj, koduj, kluczeTwarzyWzoru, liczbaTwarzyWzoru, GRUPY_WZORU, KLUCZE_WZORU, normNazwy, ustawTwarzeWzoru } from "../../src/data/twarzeRealne";
import { kluczPortretu, parametryTwarzy, twarzWzoru } from "../../src/ui/three/twarzParametry";
import { indeksOsobGry, wiekNa, KATALOG_DOMYSLNY, SCR } from "./osoby";
import { execFileSync } from "node:child_process";

const GRA = path.resolve(__dirname, "../..");
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const czytaj = (rel: string) => fs.readFileSync(path.join(GRA, rel), "utf8");
function pliki(d: string, out: string[] = []): string[] {
  if (!fs.existsSync(d)) return out;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== "node_modules" && !e.name.startsWith(".")) pliki(p, out); } else out.push(p); }
  return out;
}

console.log("P8 — twarze z wzoru");
const dane = czytaj("src/data/twarzeRealne.ts");
const { osoby, sedziowie } = kluczeTwarzyWzoru();
const ile = liczbaTwarzyWzoru();

// 1. brak zdjęć i base64 w grze
ok(!/data:image|base64|\/9j\/|iVBOR|https?:|commons|wikimedia|\.jpe?g/i.test(dane), "data/twarzeRealne.ts: bez zdjęć, base64, adresów i nazw plików (tylko liczby)");
ok(!/[A-Za-z0-9+/=]{200,}/.test(dane), "data/twarzeRealne.ts: bez długich ciągów (blobów)");
ok(fs.statSync(path.join(GRA, "src/data/twarzeRealne.ts")).size < 150_000, `data/twarzeRealne.ts mały (${Math.round(fs.statSync(path.join(GRA, "src/data/twarzeRealne.ts")).size / 1024)} KB)`);
const zdjeciaKatalogu = fs.existsSync(path.join(KATALOG_DOMYSLNY, "zdjecia")) ? fs.readdirSync(path.join(KATALOG_DOMYSLNY, "zdjecia")).map((f) => path.join(KATALOG_DOMYSLNY, "zdjecia", f)) : [];
if (zdjeciaKatalogu.length) {
  const rozm = new Map<number, string[]>(); for (const f of zdjeciaKatalogu) { const n = fs.statSync(f).size; rozm.set(n, [...(rozm.get(n) ?? []), f]); }
  const hasz = (f: string) => crypto.createHash("sha1").update(fs.readFileSync(f)).digest("hex");
  const wzory = new Set(zdjeciaKatalogu.map(hasz));
  const repo = ["src", "assets", "public3d", "skaner-modele", "docs"].flatMap((d) => pliki(path.join(GRA, d)));
  const kopie = repo.filter((f) => rozm.has(fs.statSync(f).size) && wzory.has(hasz(f)));
  ok(!kopie.length, `żadne zdjęcie-wzór (${zdjeciaKatalogu.length}) nie leży w repozytorium gry${kopie.length ? ": " + kopie.join(", ") : ""}`);
} else console.log("  (katalog zdjęć niedostępny — porównanie plików pominięte)");
const srcTxt = pliki(path.join(GRA, "src")).filter((f) => /\.(ts|tsx|json)$/.test(f));
ok(!srcTxt.some((f) => /data:image\/jpe?g;base64,[A-Za-z0-9+/]{400}/.test(fs.readFileSync(f, "utf8"))), "src/: brak zdjęć JPEG zapisanych w base64");
let git = ""; try { git = execFileSync("git", ["ls-files"], { cwd: GRA, encoding: "utf8" }); } catch { git = ""; }
ok(!git.split("\n").some((f) => /twarze42|p8_zrzuty|p8_cache|zdjecia\//.test(f)), "git: brak plików katalogu zdjęć, zrzutów porównań i pamięci skanów");

// 2. kodowanie i liczby
ok(ile.osoby + ile.sedziowie >= 300, `liczba osób z twarzą z wzoru: ${ile.osoby} + ${ile.sedziowie} sędziów (≥ 300)`);
console.log("   grupy:", JSON.stringify(GRUPY_WZORU));
ok(Object.values(GRUPY_WZORU).reduce((a, b) => a + b, 0) === ile.osoby + ile.sedziowie, "suma grup = liczba osób z wzorem");
const kody = [...dane.matchAll(/"([^"]+)": ?"([0-9a-z]+)"/g)].map((m) => m[2]);
ok(kody.length === ile.osoby + ile.sedziowie && kody.every((k) => k.length === KLUCZE_WZORU.length * 2 && koduj(dekoduj(k)) === k), `kodowanie odwracalne (${kody.length} kodów × ${KLUCZE_WZORU.length} pól)`);
ok(kody.every((k) => { const v = dekoduj(k); return Object.keys(v).every((x) => KLUCZE_WZORU.includes(x)) && (v.karnacja == null || (v.karnacja >= 0 && v.karnacja <= 7.4)) && (v.zarost == null || [0, 1, 2, 3, 4, 5, 6].includes(v.zarost)); }), "wartości w zakresach pól edytora (karnacja 0–7,4, zarost 0–6)");

// 2b. runda 4 (uwagi gracza: „wszyscy mają tę samą pucołowatą głowę”): proporcje z wzoru, nie z DNA
{
  const V = kody.map((k) => dekoduj(k)); const sr = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  const sd = (a: number[]) => { const m = sr(a); return Math.sqrt(sr(a.map((x) => (x - m) ** 2))); };
  ok(V.every((v) => v.m_tusza != null && v.m_waga === 0 && v.m_chudy === 0), "runda 4: tusza z wzoru u każdego (waga/chudy neutralne — nie losowe z DNA)");
  const tu = V.map((v) => v.m_tusza!), gs = V.map((v) => v.m_glowa_szer).filter((x) => x != null) as number[];
  ok(sr(tu) < 0 && sd(tu) > 0.08, `runda 4: twarze szczupłe i zróżnicowane (tusza śr. ${sr(tu).toFixed(2)}, rozrzut ${sd(tu).toFixed(2)})`);
  ok(sd(gs) > 0.08, `runda 4: szerokość głowy zróżnicowana (rozrzut ${sd(gs).toFixed(2)})`);
  ok(V.every((v) => v.fryzura != null && v.dlugosc != null), "runda 4: fryzura z wzoru (najczęstszy styl), nie losowa z DNA");
}

// 3. bez juniorów, bez imienników
const ix = indeksOsobGry();
const juniorzy = osoby.filter((k) => (ix.get(k) ?? []).some((x) => x.ur && wiekNa(x.ur) < 18));
ok(!juniorzy.length, `brak juniorów (< 18 lat na 1.07.2026) z twarzą z wzoru${juniorzy.length ? ": " + juniorzy.slice(0, 5).join(", ") : ""}`);
const imiennicy = osoby.filter((k) => new Set((ix.get(k) ?? []).map((x) => x.ur).filter(Boolean)).size > 1);
ok(!imiennicy.length, `brak imienników (różne daty urodzenia) z twarzą z wzoru${imiennicy.length ? ": " + imiennicy.slice(0, 5).join(", ") : ""}`);
ok(osoby.every((k) => ix.has(k)), "każdy klucz z wzorem to realna osoba z danych gry");

// 4. podpięcie: jedno źródło (parametryTwarzy), determinizm, starzenie
const k0 = osoby[0]; const o = { dna: 123456, seed: k0, wiek: 27, rola: "zawodnik" as const, realna: true };
ok(normNazwy(k0) === k0 && !!twarzWzoru(o), "wzór po kluczu realnej osoby");
const a = JSON.stringify(parametryTwarzy(o)), b = JSON.stringify(parametryTwarzy(o));
ok(a === b, "deterministycznie: te same parametry przy kolejnym wywołaniu");
ustawTwarzeWzoru(false); const bez = JSON.stringify(parametryTwarzy(o)); const kBez = kluczPortretu(o); ustawTwarzeWzoru(true);
ok(bez !== a && kBez !== kluczPortretu(o), "twarz z wzoru różni się od twarzy z DNA i ma własny klucz pamięci portretu");
ok(!twarzWzoru({ ...o, realna: false }), "bez flagi realna (generowany imiennik) — twarz z DNA");
const m = parametryTwarzy({ ...o, wiek: 21 }), s = parametryTwarzy({ ...o, wiek: 70 });
ok(s.siwizna > m.siwizna || s.zmarszczki > m.zmarszczki, "starzenie działa na twarzy z wzoru");
if (sedziowie.length) ok(!!twarzWzoru({ seed: "", dna: Number(sedziowie[0]) }), "sędzia PZPN: wzór po DNA");
ok(/twarzWzoru\(/.test(czytaj("src/ui/three/twarzParametry.ts")) && /idTwarzySedziego/.test(czytaj("src/engine/generatorSedziow/obsada.ts")), "podpięcie: twarzParametry (wszystkie portrety i modele) + obsada sędziów (twarzZdjecieId)");

// 5. atrybucje (repozytorium, nie UI)
const atr = czytaj("docs/ATRYBUCJE_TWARZE.md");
const wiersze = atr.split("\n").filter((l) => /^\| .+\| \[File:/.test(l));
ok(wiersze.length === ile.osoby + ile.sedziowie && wiersze.every((l) => /\| [^|]+ \| [^|]+ \|$/.test(l.trim())), `docs/ATRYBUCJE_TWARZE.md: autor i licencja dla każdej z ${wiersze.length} osób`);
ok(!pliki(path.join(GRA, "src")).some((f) => /(import|require|fetch|readFile)[^\n]*(ATRYBUCJE_TWARZE|kalibracja-zdjec)|from\s+["'][^"']*(ATRYBUCJE|kalibracja-zdjec)/.test(fs.readFileSync(f, "utf8"))), "atrybucje i kalibracja nie są czytane przez grę (UI bez źródeł)");

// 6. narzędzie: dane w repozytorium = wynik narzędzia z pamięci skanów (idempotentne)
if (fs.existsSync(path.join(SCR, "p8_cache/skany.json")) && fs.existsSync(path.join(KATALOG_DOMYSLNY, "katalog.json"))) {
  let wynik = ""; let kod = 0;
  try { wynik = execFileSync("npx", ["tsx", "scripts/paczka-p8/twarze.ts", "--sprawdz"], { cwd: GRA, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); } catch (e) { kod = 1; wynik = String((e as { stdout?: string }).stdout ?? e); }
  ok(kod === 0, `narzędzie idempotentne: ponowna budowa z tego samego katalogu daje te same dane (${wynik.trim().split("\n").pop()})`);
} else console.log("  (pamięć skanów niedostępna — sprawdzenie idempotencji pominięte)");

if (bledy.length) { console.log(`\nBŁĘDY (${bledy.length}):\n  ${bledy.join("\n  ")}`); process.exit(1); }
console.log("\nOK — P8 twarze z wzoru");
