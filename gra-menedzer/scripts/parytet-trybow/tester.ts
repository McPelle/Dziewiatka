// Tester parytetu trybów (2.0.0): kariera menedżera i kariera zawodnika to JEDEN silnik (docs/ZASADA_JEDNEGO_SILNIKA.md).
//  1. Ten sam świat z tym samym ziarnem w obu trybach: te same ligi, kluby, zawodnicy (DNA), twarze, starzenie, stroje.
//  2. Wygląd z edytora i historia osób działają tak samo w obu trybach (rejestry wspólne, nie zależą od trybu).
//  3. Statyczna kontrola importów: kariera zawodnika woła wspólne moduły (świat, dzień, sezon, DNA, starzenie, mecz…).
//  4. Heurystyka duplikatów: w karieraZawodnika/ i ui/zawodnik/ nie ma własnych funkcji starzenia, DNA, naszywek, strojów, pogody
//     ani funkcji o identycznym (znormalizowanym) ciele jak funkcja wspólnego modułu.
//  5. Każdy wiersz „działa” z docs/PARYTET_TRYBOW.md: wskazany moduł istnieje i jest osiągalny z kodu kariery zawodnika
//     (graf importów od karieraZawodnika/index.ts i ui/zawodnik/*) — albo wiersz dotyczy tła świata (dalejDzien).
//  6. Kreatory wspólne: kreator zawodnika (wygląd od głowy do stóp) i kreator klubu — ten sam komponent i moduł silnika
//     w obu trybach; identyczne wejście → identyczne DNA i wygląd zawodnika oraz identyczne dane klubu.
//  7. Zakładka „Świat” kariery zawodnika: te same ekrany co hub „Więcej” menedżera (import, nie kopia), na kopii stanu
//     (tylko do odczytu); profil zawodnika używa wspólnej karty, sprzętu i historii kariery; świat nie rusza zawodnika gracza.
//  8. Kreator klubu = lustro kreatora zawodnika: wspólna rama (ui/kreator/Ramka) w obu edytorach, ten sam komponent
//     w obu trybach; identyczne wejście (dane + DNA + wartości) → identyczny projekt i klub w świecie menedżera i zawodnika;
//     strażnik unikalności (nazwa, marka, skrót, herb + barwy); zapis i wczytanie zachowują projekt, stroje i herb.
//  9. Parytet A–Z: KAŻDY wiersz sekcji 1–27 ma stan „działa”, „nie dotyczy” (z powodem) albo „czeka na 2.0.4/2.0.5/1.10/1.12”
//     („brak”/„częściowo” = błąd); punkt podpięcia z kolumny stanu istnieje i jest osiągalny z kodu KZ; liczby zgodne z podsumowaniem.
// 10. Parytet A–Z w działaniu: trener AI decyduje w meczu na żywo, mecz na żywo trafia do rejestru zawodnika, sparingi trenera AI,
//     skrzynka zawodnika bez spraw zarządu, osiągnięcia zawodnika, biografia z kreatora, decyzja trenera z młodzieżowcem.
//   npx tsx scripts/parytet-trybow/tester.ts [--sciezka krakow-i]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { swiatDlaKreatora } from "../../src/engine/karieraZawodnika";
import { parametryTwarzy } from "../../src/ui/three/twarzParametry";
import { starzenieTwarzy, starzenieCiala, ustawHistorieOsoby } from "../../src/engine/generatorStarzenia";
import { profilWygladu } from "../../src/engine/dna";
import { ustawWygladOsoby } from "../../src/engine/wygladOsoby";
import { kity } from "../../src/ui/strojeDane";
import { nowyZawodnik, chronieniZawodnicy } from "../../src/engine/swiat";
import { klubyStartowe, stworzKariereZawodnika } from "../../src/engine/karieraZawodnika";
import { nadajWyglad, propozycjeTwarzy } from "../../src/engine/tworzenieZawodnika";
import { ligaOtwarta, stworzWlasnyKlub, type OpcjeKlubu } from "../../src/engine/wlasnyKlub";
import { ARCHETYPY, gotoweUstawienieKlubu, projektKlubu, propozycjeHerbow, walidujKlub, wartosciBazoweKlubu, etapKlubu, wplywKlubu, type DaneKlubu } from "../../src/engine/tworzenieKlubu";
import { STROJE_KLUBOW } from "../../src/data/stroje";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { dalejDzienZawodnika, meczDniaNaZywo, decyzjaTrenera } from "../../src/engine/karieraZawodnika";
import { rozpocznijMeczNaZywo, dograjDoKonca, decydujeGracz, przerwa, mowaTreneraAI, mowaWPrzerwie } from "../../src/engine/meczNaZywo";
import { wiadomosciZawodnika } from "../../src/engine/skrzynka";
import { OSIAGNIECIA_ZAWODNIKA } from "../../src/engine/osiagniecia";
import { planujSparingiTreneraAI } from "../../src/engine/okres";

const GRA = path.resolve(__dirname, "../..");
const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SCIEZKA = arg("sciezka", "krakow-i");
const bledy: string[] = []; const uwagi: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const r6 = (x: unknown) => JSON.stringify(x, (_k, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v));

// ——— 1. ten sam świat ———
console.log("1. Ten sam świat w obu trybach");
ustawZiarno(4242); const m = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!);
ustawZiarno(4242); const z = swiatDlaKreatora(SCIEZKA);
ok(r6(m.ligi.map((l) => [l.nazwa, l.poziom, l.kluby])) === r6(z.ligi.map((l) => [l.nazwa, l.poziom, l.kluby])), `ligi i kluby identyczne (${m.ligi.length} lig)`);
const ids = Object.keys(m.zawodnicy).sort();
ok(r6(ids) === r6(Object.keys(z.zawodnicy).sort()), `zawodnicy identyczni (${ids.length})`);
ok(ids.every((id) => m.zawodnicy[id].dna === z.zawodnicy[id].dna && m.zawodnicy[id].umiej === z.zawodnicy[id].umiej), "DNA i umiejętności zawodników identyczne");
const probka = ids.filter((_, i) => i % Math.max(1, Math.floor(ids.length / 40)) === 0).slice(0, 40);
const twarz = (s: typeof m, id: string, wiek: number) => { const x = s.zawodnicy[id]; return parametryTwarzy({ dna: x.dna!, seed: x.imie + x.nazwisko, wiek, kraj: x.kraj, rola: "zawodnik" }); };
ok(probka.every((id) => r6(twarz(m, id, 24)) === r6(twarz(z, id, 24))), `twarze identyczne (${probka.length} osób)`);
ok(probka.every((id) => [20, 35, 50, 70].every((w) => r6(starzenieTwarzy(m.zawodnicy[id].dna!, w)) === r6(starzenieTwarzy(z.zawodnicy[id].dna!, w)) && r6(starzenieCiala(m.zawodnicy[id].dna!, w)) === r6(starzenieCiala(z.zawodnicy[id].dna!, w)))), "starzenie twarzy i ciała identyczne (20/35/50/70 l.)");
const kl = Object.keys(m.kluby).slice(0, 25);
ok(kl.every((k) => r6(kity(m.kluby[k])) === r6(kity(z.kluby[k]))), `stroje klubów identyczne (${kl.length} klubów)`);
ok(r6(Object.keys(m.kluby).map((k) => [m.kluby[k].trenerDna ?? null, m.kluby[k].nazwa])) === r6(Object.keys(z.kluby).map((k) => [z.kluby[k].trenerDna ?? null, z.kluby[k].nazwa])), "trenerzy AI (DNA) identyczni");

// ——— 2. rejestry wspólne (wygląd z edytora, historia) ———
console.log("2. Wygląd z edytora i historia osób — jeden mechanizm");
const dna = m.zawodnicy[ids[0]].dna!;
const bez = r6(parametryTwarzy({ dna, seed: "x", wiek: 40 }));
ustawWygladOsoby(dna, { wersja: 1, v: { siwienieOd: 25, lysienie: 1, lysienieOd: 20, m_nos_garb: 0.8, getry: 2 } });
const zW = r6(parametryTwarzy({ dna, seed: "x", wiek: 40 }));
ok(bez !== zW && starzenieTwarzy(dna, 40).geny.startSiwienia === 25 && profilWygladu(dna).zwyczaje.getry === 1, "wygląd z edytora zmienia twarz, geny starzenia i zwyczaje tej osoby (wspólne funkcje)");
ustawWygladOsoby(dna, null);
ok(r6(parametryTwarzy({ dna, seed: "x", wiek: 40 })) === bez, "usunięcie wyglądu przywraca twarz z DNA");
ustawHistorieOsoby(dna, { stres: 0.9 });
ok(starzenieTwarzy(dna, 50, { stres: 0.9 }).siwizna >= starzenieTwarzy(dna, 50).siwizna, "stres (historia) przyspiesza siwienie — ten sam generator");
ustawHistorieOsoby(dna, { stres: 0 });

// ——— 3–4. statyczna kontrola importów i duplikatów ———
console.log("3. Importy kariery zawodnika");
const pliki = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? pliki(path.join(d, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [path.join(d, e.name)] : []));
const KZ = [...pliki(path.join(GRA, "src/engine/karieraZawodnika")), ...pliki(path.join(GRA, "src/ui/zawodnik"))];
const importy = (f: string) => [...fs.readFileSync(f, "utf8").matchAll(/from\s+"([^"]+)"/g)].map((x) => x[1]);
const wszystkieImp = new Set(KZ.flatMap(importy).map((i) => i.replace(/^(\.\.\/)+/, "")));
for (const mod of ["dzien", "sezon", "swiat", "dna", "generatorStarzenia", "mecz", "atrybuty", "umiejetnosci", "statystykiLigowe/odczyt", "ligaJuniorow", "juniorzy", "wygladOsoby", "three/twarzParametry", "zapis", "szatnia", "szatnia/decyzja"])
  ok([...wszystkieImp].some((i) => i === mod || i.endsWith("/" + mod) || i.endsWith(mod)), `kariera zawodnika importuje wspólny moduł „${mod}”`);

console.log("4. Heurystyka zdublowanej logiki");
const ZAKAZANE = /function\s+(starzenie\w*|geny\w*|siwizna\w*|norwood\w*|haszDna|losDna|noweDna|dnaOsoby|zapewnijDna|profilWygladu|parametryTwarzy|naszywk\w*|kity|strojOsoby\w*|pogoda\w*|ubior\w*|nadajUraz|losujUraz|nowaGra|nowySezon|dalejDzien)\s*\(/g;
for (const f of KZ) { const t = fs.readFileSync(f, "utf8"); const x = [...t.matchAll(ZAKAZANE)].map((y) => y[1]); ok(!x.length, `${path.relative(GRA, f)}: bez własnych kopii funkcji wspólnych${x.length ? ` (${x.join(", ")})` : ""}`); }
// identyczne ciała funkcji (po normalizacji) w KZ i w reszcie silnika
const cialo = (src: string) => { const o: [string, string][] = []; for (const mm of src.matchAll(/function\s+(\w+)\s*\([^)]*\)[^{]*\{/g)) { let d = 0, i = mm.index! + mm[0].length - 1; const st = i; for (; i < src.length; i++) { if (src[i] === "{") d++; else if (src[i] === "}" && --d === 0) break; } const b = src.slice(st, i + 1).replace(/\s+/g, "").replace(/\/\/[^\n]*/g, ""); if (b.length > 120) o.push([mm[1], b]); } return o; };
const wspolne = new Map<string, string>();
for (const f of pliki(path.join(GRA, "src/engine")).filter((f) => !f.includes("/karieraZawodnika/"))) for (const [n, b] of cialo(fs.readFileSync(f, "utf8"))) wspolne.set(b, `${path.relative(GRA, f)}:${n}`);
const kopie = KZ.flatMap((f) => cialo(fs.readFileSync(f, "utf8")).filter(([, b]) => wspolne.has(b)).map(([n, b]) => `${path.relative(GRA, f)}:${n} = ${wspolne.get(b)}`));
ok(!kopie.length, `brak funkcji o identycznym ciele jak we wspólnym silniku${kopie.length ? `: ${kopie.join("; ")}` : ""}`);
// starzenie: KZ nie liczy siwizny/zmarszczek sama — tylko przez generatorStarzenia
const wlasneStarzenie = KZ.filter((f) => /siwizn|zmarszcz|norwood|lysien/i.test(fs.readFileSync(f, "utf8").replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "").replace(/"[^"\n]*"|`[^`]*`/g, "")) && !/generatorStarzenia|wygladSchemat|EdytorWygladu/.test(f));
ok(!wlasneStarzenie.length, `starzenie tylko we wspólnym generatorze${wlasneStarzenie.length ? ` (podejrzane: ${wlasneStarzenie.map((f) => path.relative(GRA, f)).join(", ")})` : ""}`);

// ——— 5. wiersze „działa” z PARYTET_TRYBOW.md ———
console.log("5. Wiersze „działa” w docs/PARYTET_TRYBOW.md");
const doc = fs.readFileSync(path.join(GRA, "docs/PARYTET_TRYBOW.md"), "utf8");
// graf importów od kodu kariery zawodnika (+ dalejDzien — świat liczy się w tle)
const rozwiaz = (od: string, imp: string): string | null => {
  if (!imp.startsWith(".")) return null;
  const b = path.resolve(path.dirname(od), imp);
  for (const k of [b, b + ".ts", b + ".tsx", path.join(b, "index.ts"), path.join(b, "index.tsx")]) if (fs.existsSync(k) && fs.statSync(k).isFile()) return k;
  return null;
};
const osiagalne = new Set<string>(); const kolejka = [...KZ, path.join(GRA, "src/engine/dzien.ts"), path.join(GRA, "App.tsx")].filter((f) => fs.existsSync(f));
while (kolejka.length) { const f = kolejka.pop()!; if (osiagalne.has(f)) continue; osiagalne.add(f); const t = fs.readFileSync(f, "utf8"); for (const mm of t.matchAll(/(?:from|import\()\s*"([^"]+)"/g)) { const r = rozwiaz(f, mm[1]); if (r && !osiagalne.has(r)) kolejka.push(r); } }
const wszystkie = [...pliki(path.join(GRA, "src")), ...(fs.existsSync(path.join(GRA, "App.tsx")) ? [path.join(GRA, "App.tsx")] : [])];
const znajdz = (ref: string): string[] => {
  let r = ref.split(":")[0].trim().replace(/\/$/, "");
  if (/^\w+\.\w+$/.test(r) && !/\.(ts|tsx)$/.test(r)) r = r.split(".")[0]; // „modul.funkcja”
  if (!/\.(ts|tsx)$/.test(r) && !/\/$/.test(ref.split(":")[0]) && !r.includes("/") && !/^[a-z][\w]+$/i.test(r)) return [];
  return wszystkie.filter((f) => { const rel = path.relative(path.join(GRA, "src"), f).replace(/\\/g, "/"); return rel === r || rel.endsWith("/" + r) || rel.startsWith(r + "/") || rel.includes("/" + r + "/") || (/\.(ts|tsx)$/.test(r) ? false : rel.endsWith("/" + r + ".ts") || rel.endsWith("/" + r + ".tsx")); });
};
let wierszy = 0, sprawdzone = 0;
for (const linia of doc.split("\n")) {
  if (!linia.startsWith("|")) continue;
  const kol = linia.split("|").map((x) => x.trim());
  const stan = kol[3] ?? "";
  if (!/^działa/.test(stan)) continue;
  wierszy++;
  const refs = [...kol[1].matchAll(/`([^`]+)`/g)].map((x) => x[1]).filter((x) => /[a-z]/i.test(x) && !/\s/.test(x.split(":")[0]));
  const pl = refs.flatMap(znajdz);
  if (!pl.length) { uwagi.push(`wiersz bez wskazanego pliku: ${kol[1].slice(0, 70)}`); continue; }
  sprawdzone++;
  ok(pl.some((f) => osiagalne.has(f)), `„${kol[1].replace(/\s*\(.*$/, "").slice(0, 60)}” — moduł osiągalny z kariery zawodnika`);
}
console.log(`   wierszy „działa”: ${wierszy}, z plikiem do sprawdzenia: ${sprawdzone}`);
for (const u of uwagi) console.log(`   ⚠ ${u}`);

// ——— 6. kreatory zawodnika i klubu — wspólne ———
console.log("6. Kreator zawodnika i kreator klubu — jeden komponent, jeden moduł");
const czytaj = (rel: string) => fs.readFileSync(path.join(GRA, rel), "utf8");
const imp = (rel: string, mod: RegExp) => importy(path.join(GRA, rel)).some((i) => mod.test(i));
ok(imp("src/ui/zawodnik/KreatorZawodnika.tsx", /^\.\/KreatorWygladu$/) && imp("src/ui/EdytorZawodnika.tsx", /^\.\/zawodnik\/KreatorWygladu$/), "kreator wyglądu zawodnika: ten sam komponent (ui/zawodnik/KreatorWygladu) w karierze zawodnika i w kreatorze/edytorze menedżera");
ok(imp("src/engine/karieraZawodnika/kreator.ts", /tworzenieZawodnika$/) && imp("src/ui/EdytorZawodnika.tsx", /tworzenieZawodnika$/), "zapis i walidacja wyglądu: ten sam moduł silnika (engine/tworzenieZawodnika) w obu trybach");
ok(["src/ui/Sklad.tsx", "src/ui/ProfilZawodnika.tsx"].every((f) => imp(f, /^\.\/EdytorZawodnika$/)), "„Stwórz zawodnika” (skład) i edycja z profilu menedżera otwierają ten sam kreator");
ok(imp("src/ui/zawodnik/KreatorZawodnika.tsx", /^\.\.\/KreatorKlubu$/) && imp("src/ui/NowaGra.tsx", /^\.\/KreatorKlubu$/), "kreator klubu: ten sam komponent (ui/KreatorKlubu) w karierze menedżera i w ścieżce „Zacznij w swoim klubie”");
ok(imp("src/ui/zawodnik/KreatorZawodnika.tsx", /engine\/wlasnyKlub$/) && imp("src/ui/NowaGra.tsx", /engine\/wlasnyKlub$/), "tworzenie klubu: ten sam moduł silnika (engine/wlasnyKlub: stworzWlasnyKlub) w obu trybach");
ok(!KZ.some((f) => /function\s+(stworz\w*Klub|nowyZawodnik|nadajWyglad|propozycjeTwarzy|walidujWyglad)\s*\(/.test(czytaj(path.relative(GRA, f)))), "brak kopii funkcji kreatorów w kodzie kariery zawodnika");
{
  const W = { wersja: 1 as const, v: { m_nos_garb: 0.6, fryzura: 5, kolorWlosow: 3, zarost: 2, tatuaze: 2, waga: 81, siwienieOd: 31 } };
  ustawZiarno(5151); const a = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!);
  ustawZiarno(5151); const b = swiatDlaKreatora(SCIEZKA);
  const ziarnoT = "Jan|Kowalski|01.03.2007|1";
  const ta = propozycjeTwarzy(a, 6, ziarnoT), tb = propozycjeTwarzy(b, 6, ziarnoT);
  ok(r6(ta) === r6(tb), "propozycje twarzy identyczne w obu trybach (to samo ziarno)");
  const zm = nowyZawodnik(a, 9, "NAP", { wiek: 19 });
  nadajWyglad(a, zm, { dna: ta[0], wyglad: W, noga: "lewa", bramkarz: false });
  const klA = klubyStartowe(b, "amator")[0];
  const wiekOk = `01.03.${b.sezon - 19}`;
  stworzKariereZawodnika(b, { imie: "Jan", nazwisko: "Kowalski", dataUr: wiekOk, pozS: "NAP", noga: "lewa", wzrost: 180, start: "amator", klubId: klA.klubId, dna: tb[0], wyglad: W });
  const zk = b.zawodnicy[b.karieraZawodnika!.zawodnikId];
  ok(zm.dna === zk.dna && r6(zm.wyglad) === r6(zk.wyglad) && zm.waga === zk.waga, `identyczne wejście → identyczne DNA (${zk.dna}) i wygląd w obu trybach`);
  ok(r6(parametryTwarzy({ dna: zm.dna!, seed: "p", wiek: 30 })) === r6(parametryTwarzy({ dna: zk.dna!, seed: "p", wiek: 30 })), "ta sama twarz (parametry 3D) zawodnika z obu kreatorów");
  ustawWygladOsoby(zk.dna, null);
}
{
  ustawZiarno(6262); const a = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!);
  ustawZiarno(6262); const b = swiatDlaKreatora(SCIEZKA);
  const L = a.ligi[a.ligi.length - 1];
  const o: OpcjeKlubu = { nazwa: "KS Parytet", skrot: "PAR", miasto: "Wieliczka", rokZalozenia: 2026, barwy: ["#c8102e", "#ffffff"], stadion: "", pojemnosc: 300, wlasciciel: "stowarzyszenie", budzet: "sredni",
    zastepujeId: L.kluby[0], dolacz: ligaOtwarta(L.nazwa), herbProjekt: { kolo: true, wzor: "pas", mono: "P" }, tozsamosc: { przydomek: "Parytetowcy" }, akademia: 2, murawa: "naturalna", oswietlenie: true,
    strojeBramkarskie: [{ baza: "#c6ff00", dodatek: "#111111", wzor: "jednolity" }, { baza: "#111111", dodatek: "#f1c40f", wzor: "rekaw" }] };
  ustawZiarno(7373); const ia = stworzWlasnyKlub(a, JSON.parse(JSON.stringify(o)));
  ustawZiarno(7373); const ib = stworzWlasnyKlub(b, JSON.parse(JSON.stringify(o)));
  ok(ia === ib && r6(a.kluby[ia]) === r6(b.kluby[ib]), `identyczne wejście → identyczne dane klubu (herb, barwy, stroje bramkarskie, stadion, liga, budżet) — ${a.kluby[ia].nazwa}`);
  ok(r6(a.kluby[ia].zawodnicy.map((id) => [a.zawodnicy[id].dna, a.zawodnicy[id].umiej])) === r6(b.kluby[ib].zawodnicy.map((id) => [b.zawodnicy[id].dna, b.zawodnicy[id].umiej])), `identyczna kadra startowa nowego klubu (${a.kluby[ia].zawodnicy.length} zawodników)`);
  ok(r6(kity(a.kluby[ia])) === r6(kity(b.kluby[ib])), "identyczne komplety strojów nowego klubu");
  ok(klubyStartowe(b, "amator").some((x) => x.klubId === ib), "kariera zawodnika może zacząć w założonym klubie (lista klubów startowych)");
}
// ——— 7. zakładka „Świat” i wspólne klocki profilu ———
console.log("7. Zakładka „Świat” (ekrany menedżera tylko do odczytu) i klocki profilu");
{
  const SW = "src/ui/zawodnik/SwiatZawodnika.tsx", src = czytaj(SW), wiecej = importy(path.join(GRA, "src/ui/Wiecej.tsx"));
  const ekrany = ["PrzegladLig", "PucharEkran", "Encyklopedia", "AutorzyZdjec", "Akademia", "WidokKlubu", "Stroje", "ZdjecieDruzyny", "AlbumKart", "SerwisKraj", "ZywySwiat", "SprawyZwiazkowe", "WydzialGier", "WydzialDyscypliny", "Reprezentacja", "ZapiszGre", "Odtwarzacz", "dzwiek/UstawieniaDzwieku"];
  const brak = ekrany.filter((e) => !imp(SW, new RegExp(`^\\.\\./${e}$`)) || !wiecej.some((i) => i === `./${e}`));
  ok(!brak.length, `„Świat” importuje te same ekrany co hub „Więcej” menedżera (${ekrany.length})${brak.length ? `; brak: ${brak.join(", ")}` : ""}`);
  ok(/import\("\.\.\/reprezentacje\/EkranReprezentacji"\)/.test(src) && /import\("\.\.\/przepisy\/PrzepisyPzpn"\)/.test(src), "reprezentacje i przepisy: te same leniwe ekrany co w menedżerze");
  const naZywo = [...src.matchAll(/<(\w+)\s+s=\{s\}/g)].map((m) => m[1]).filter((n) => n !== "ZapiszGre");
  ok(!naZywo.length, `ekrany klubu i rozgrywek dostają kopię stanu (tylko odczyt)${naZywo.length ? `; na żywym stanie: ${naZywo.join(", ")}` : ""}`);
  ok(/structuredClone\(s\)/.test(src) && /tylko do odczytu/.test(src), "kopia stanu (structuredClone) i baner „tylko do odczytu”");
  ok(!/function\s+(PrzegladLig|PucharEkran|Encyklopedia|Akademia|Stroje|AlbumKart|SerwisKraj)\s*\(/.test(src), "brak kopii ekranów menedżera w zakładce „Świat”");
  const KZE = "src/ui/zawodnik/KarieraZawodnika.tsx";
  ok(["KartaKolekcjonerska", "SprzetZawodnika", "HistoriaKariery", "WykresyZawodnika"].every((e) => imp(KZE, new RegExp(`^\\.\\./${e}$`))) && imp(KZE, /^\.\/SwiatZawodnika$/), "profil zawodnika: wspólna karta kolekcjonerska, sprzęt, historia kariery i pierścień OVR; zakładka „Świat” podpięta");
  ustawZiarno(8484); const b = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(b, "amator")[0];
  stworzKariereZawodnika(b, { imie: "Piotr", nazwisko: "Chroniony", dataUr: `01.03.${b.sezon - 20}`, pozS: "SO", noga: "prawa", wzrost: 182, start: "amator", klubId: kl.klubId, dna: propozycjeTwarzy(b, 1, "ch")[0] });
  ok(chronieniZawodnicy(b).has(b.karieraZawodnika!.zawodnikId), "zawodnik gracza chroniony przed ruchami kadrowymi świata (sprzedaż, wypożyczenie, rozwiązanie, emigracja — decyduje gracz, 2.0.2)");
}
// ——— 8. kreator klubu = lustro kreatora zawodnika ———
console.log("8. Kreator klubu — lustro kreatora zawodnika (rama, dane, strażnik, zapis)");
{
  ok(imp("src/ui/zawodnik/EdytorWygladu.tsx", /kreator\/Ramka$/) && imp("src/ui/klub/EdytorKlubu.tsx", /kreator\/Ramka$/), "wspólna rama kreatorów (ui/kreator/Ramka) w edytorze wyglądu zawodnika i w edytorze klubu");
  ok(imp("src/ui/zawodnik/KreatorWygladu.tsx", /kreator\/Ramka$/) && imp("src/ui/klub/KreatorHerbu.tsx", /kreator\/Ramka$/), "siatka propozycji: te same klocki dla twarzy i herbów");
  ok(imp("src/ui/zawodnik/KreatorZawodnika.tsx", /kreator\/Ramka$/) && imp("src/ui/KreatorKlubu.tsx", /kreator\/Ramka$/), "pasek kroków i lista błędów: te same klocki w obu kreatorach");
  ok(imp("src/ui/KreatorKlubu.tsx", /engine\/tworzenieKlubu$/) && imp("src/engine/wlasnyKlub.ts", /tworzenieKlubu$/), "projekt, strażnik i wpływ klubu: jeden moduł silnika (engine/tworzenieKlubu)");
  const Ram = czytaj("src/ui/kreator/Ramka.tsx");
  ok(["Suwak", "Wybor", "SekcjePol", "PanelPodgladu", "PasekGotowych", "useHistoria", "SiatkaPropozycji", "KartaWplywu", "ListaBledow", "PasekKrokow"].every((n) => new RegExp(`export (function|const) ${n}\\b`).test(Ram)), "rama eksportuje suwaki, wybory, sekcje, panel podglądu z osią czasu, gotowe + cofnij, propozycje, kartę wpływu, błędy, kroki");
  ok(!/function\s+(Suwak|Wybor)\s*\(/.test(czytaj("src/ui/zawodnik/EdytorWygladu.tsx") + czytaj("src/ui/klub/EdytorKlubu.tsx")), "brak lokalnych kopii suwaka i wyboru w edytorach");

  ustawZiarno(9191); const a = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!);
  ustawZiarno(9191); const b = swiatDlaKreatora(SCIEZKA);
  const L = a.ligi[a.ligi.length - 1], Lb = b.ligi[b.ligi.length - 1];
  const ha = propozycjeHerbow(a, 6, `${L.nazwa}|${a.sezon}`, L.poziom, L.kluby), hb = propozycjeHerbow(b, 6, `${Lb.nazwa}|${b.sezon}`, Lb.poziom, Lb.kluby);
  ok(ha.length === 6 && r6(ha) === r6(hb) && new Set(ha).size === 6, "propozycje herbów (DNA klubu) identyczne w obu trybach i unikalne");
  const zajete = new Set(L.kluby.map((id) => a.kluby[id]).map((k) => `${k.barwyWlasne?.join("") ?? ""}|${k.herbProjekt?.wzor ?? ""}`));
  const proj = ha.map((d) => { const x = projektKlubu({ nazwa: "X", skrot: "", miasto: "Y", rokZalozenia: 2000, zastepujeId: L.kluby[0] }, d, {}, L.poziom); return `${x.barwy.join("")}|${x.herbProjekt?.wzor}`; });
  ok(proj.every((k) => !zajete.has(k)) && new Set(proj).size === proj.length, "propozycje herbów nie powtarzają herbu + barw klubów ligi ani siebie nawzajem");
  const dane: DaneKlubu = { nazwa: "KS Lustro Wieliczka", skrot: "LUS", miasto: "Wieliczka", rokZalozenia: 1946, mono: "L", przydomek: "Lustrzani", motto: "Jeden silnik", grupaKibicow: "Ultras Lustro", stadion: "Stadion Lustrzany",
    zastepujeId: L.kluby[0], dolacz: ligaOtwarta(L.nazwa), rywale: L.kluby.slice(0, 30), historia: "Test parytetu." };
  let v = { ...wartosciBazoweKlubu(ha[1], L.poziom, dane.rywale!.length), ...ARCHETYPY[3].v, brTryb: 1, gwiazdy: 2, symbol: 3, domWzor: 4, rywal: 2 };
  v = gotoweUstawienieKlubu("barwy", ha[1], v, 3, L.poziom);
  const oa = projektKlubu(dane, ha[1], v, L.poziom), ob = projektKlubu({ ...dane, zastepujeId: Lb.kluby[0], rywale: Lb.kluby.slice(0, 30) }, hb[1], { ...v }, Lb.poziom);
  ok(r6(oa) === r6(ob), "identyczne wejście → identyczny projekt klubu (OpcjeKlubu: herb, barwy, 3 stroje, GK, stadion, tożsamość, zarząd, DNA)");
  ok(oa.strojePola?.length === 3 && oa.strojeBramkarskie?.length === 3 && oa.herbProjekt?.gwiazdy === 2 && !!oa.herbProjekt?.symbol && oa.tozsamosc?.rywal === dane.rywale![2], "projekt zawiera 3 komplety pola, 3 bramkarskie, godło, gwiazdki i rywala z kreatora");
  ok(walidujKlub(a, oa).length === 0, `strażnik przepuszcza poprawny klub${walidujKlub(a, oa).length ? `: ${walidujKlub(a, oa).join(" | ")}` : ""}`);
  ok(r6(etapKlubu(oa, L.poziom, 30)) === r6(etapKlubu(ob, Lb.poziom, 30)) && r6(wplywKlubu(oa, L.poziom)) === r6(wplywKlubu(ob, Lb.poziom)), "oś czasu (etap +30 l.) i wpływ na grę identyczne w obu trybach");
  ustawZiarno(7474); const ra = stworzWlasnyKlub(a, JSON.parse(JSON.stringify(oa)));
  ustawZiarno(7474); const rb = stworzWlasnyKlub(b, JSON.parse(JSON.stringify(ob)));
  const sortuj = (x: unknown): unknown => (Array.isArray(x) ? x.map(sortuj) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sortuj((x as Record<string, unknown>)[k])])) : x);
  const bez = (k: unknown) => r6(sortuj({ ...(k as object), zawodnicy: undefined }));
  if (bez(a.kluby[ra]) !== bez(b.kluby[rb])) { const x = a.kluby[ra] as unknown as Record<string, unknown>, y = b.kluby[rb] as unknown as Record<string, unknown>; console.log("   różnice:", Object.keys(x).filter((k) => r6(x[k]) !== r6(y[k])).map((k) => `${k}: ${r6(x[k]).slice(0, 80)} / ${r6(y[k]).slice(0, 80)}`)); }
  ok(ra === rb && bez(a.kluby[ra]) === bez(b.kluby[rb]), `identyczny klub w świecie menedżera i zawodnika (${a.kluby[ra].nazwa})`);
  const ka = a.kluby[ra];
  ok(r6(ka.projektKlubu) === r6({ dna: ha[1], v }) && r6(ka.strojePola) === r6(oa.strojePola), "klub przechowuje DNA i wartości kreatora (projektKlubu) oraz stroje pola — jak zawodnik DNA i wygląd");
  ok(r6(kity(ka).pole.slice(0, 3).map((x) => [x.baza, x.dodatek, x.wzor])) === r6(oa.strojePola!.map((x) => [x.baza, x.dodatek, x.wzor])), "stroje z kreatora trafiają do meczu (strojeDane.kity)");
  // strażnik unikalności
  const zle = (zm: Partial<OpcjeKlubu>) => walidujKlub(b, { ...ob, ...zm });
  const istn = b.kluby[Lb.kluby[3]];
  ok(zle({ nazwa: istn.nazwa }).some((x) => /już istnieje/.test(x)), `strażnik: nazwa istniejącego klubu (${istn.nazwa}) odrzucona`);
  ok(zle({ nazwa: "KS Legia Wieliczka" }).some((x) => /markę/.test(x)) && zle({ nazwa: "Nike Team" }).some((x) => /markę/.test(x)), "strażnik: prawdziwe kluby i marki (Legia, Nike) odrzucone");
  ok(zle({ skrot: (istn.skrot ?? istn.nazwa.slice(0, 3)).toUpperCase() }).some((x) => /Skrót/.test(x)) || !istn.skrot, "strażnik: skrót zajęty w lidze odrzucony");
  { // inny klub ligi z własnym herbem i barwami (tymczasowo) — nowy klub nie może go przypominać
    const wz = b.kluby[Lb.kluby.find((id) => id !== ob.zastepujeId && id !== rb)!]; const [hp, bw] = [wz.herbProjekt, wz.barwyWlasne];
    wz.herbProjekt = { kolo: !!ob.herbProjekt?.kolo, wzor: ob.herbProjekt?.wzor ?? "pas" }; wz.barwyWlasne = [...ob.barwy] as [string, string];
    ok(zle({}).some((x) => /przypominają/.test(x)), `strażnik: herb i barwy jak ${wz.nazwa} (ta sama liga) odrzucone`);
    wz.herbProjekt = hp; wz.barwyWlasne = bw;
  }
  ok(zle({ barwy: ["#c8102e", "#c00f2a"] }).some((x) => /zlewają/.test(x)), "strażnik: niekontrastowe barwy odrzucone");
  ok(zle({ rokZalozenia: 1700 }).some((x) => /Rok/.test(x)), "strażnik: rok założenia spoza 1880–sezon odrzucony");
  // zapis i wczytanie (ten sam format w obu trybach — ui/zapis)
  const nazwa = ka.nazwa; const t = JSON.stringify(a); delete STROJE_KLUBOW[nazwa];
  const w = przygotujZTekstu(t); const kw = w.kluby[ra];
  ok(r6(kw.projektKlubu) === r6(ka.projektKlubu) && r6(kw.strojePola) === r6(ka.strojePola) && r6(kw.herbProjekt) === r6(ka.herbProjekt) && r6(kw.strojeBramkarskie) === r6(ka.strojeBramkarskie), "zapis → wczytanie: projekt, herb, stroje pola i bramkarskie zachowane (menedżer)");
  ok(r6(kity(kw).pole.slice(0, 3).map((x) => [x.baza, x.dodatek])) === r6(oa.strojePola!.map((x) => [x.baza, x.dodatek])), "po wczytaniu stroje z kreatora wracają do rejestru (mecz, podgląd)");
  const tb = JSON.stringify(b); const wb = przygotujZTekstu(tb);
  if (bez(wb.kluby[rb]) !== bez(kw)) { const x = wb.kluby[rb] as unknown as Record<string, unknown>, y = kw as unknown as Record<string, unknown>; console.log("   różnice:", Object.keys({ ...x, ...y }).filter((k) => r6(x[k]) !== r6(y[k])).map((k) => `${k}: ${r6(x[k])?.slice(0, 80)} / ${r6(y[k])?.slice(0, 80)}`)); }
  ok(bez(wb.kluby[rb]) === bez(kw), "zapis → wczytanie w karierze zawodnika daje ten sam klub co w menedżerze");
}
// ——— 9. Parytet A–Z: każdy wiersz inwentaryzacji ———
console.log("9. Parytet A–Z — każdy wiersz docs/PARYTET_TRYBOW.md (sekcje 1–27)");
{
  const STANY = /^(działa|nie dotyczy|czeka na (2\.0\.4|2\.0\.5|1\.10|1\.12))\b/;
  const licz: Record<string, number> = {}; let sekcja = 0, w = 0; const zle: string[] = [], bezPowodu: string[] = [], nieosiagalne: string[] = [];
  for (const linia of doc.split("\n")) {
    const h = /^## (\d+)\. /.exec(linia); if (h) { sekcja = Number(h[1]); continue; }
    if (/^## /.test(linia)) { sekcja = 0; continue; }
    if (!sekcja || !linia.startsWith("| ") || linia.startsWith("| Element")) continue;
    const kol = linia.split("|").map((x) => x.trim()); const el = kol[1].replace(/\s*\(.*$/, "").slice(0, 50), stan = kol[3] ?? "";
    w++;
    const m = STANY.exec(stan); if (!m) { zle.push(`${sekcja}. ${el}: „${stan.slice(0, 30)}”`); continue; }
    const k = m[1]; licz[k] = (licz[k] ?? 0) + 1;
    if (k === "nie dotyczy" && (kol[4] ?? "").length < 10) bezPowodu.push(el);
    if (k === "działa") { // punkt podpięcia z kolumny stanu (jeśli podany) — istnieje i osiągalny z KZ
      const refs = [...stan.matchAll(/`([^`]+)`/g)].map((x) => x[1]).filter((x) => /\//.test(x) && !/\s/.test(x.split(":")[0]));
      const pl = refs.flatMap(znajdz); if (refs.length && (!pl.length || !pl.some((f) => osiagalne.has(f)))) nieosiagalne.push(`${el} (${refs.join(", ")})`);
    }
  }
  ok(w === 204, `204 wiersze w 27 sekcjach (jest ${w})`);
  ok(!zle.length, `każdy wiersz: działa / nie dotyczy / czeka na 2.0.4|2.0.5|1.10|1.12${zle.length ? `; złe: ${zle.slice(0, 6).join("; ")}` : ""}`);
  ok(!bezPowodu.length, `„nie dotyczy” zawsze z powodem${bezPowodu.length ? `: ${bezPowodu.join(", ")}` : ""}`);
  ok(!nieosiagalne.length, `punkty podpięcia „działa” istnieją i są osiągalne z kodu KZ${nieosiagalne.length ? `; nie: ${nieosiagalne.slice(0, 6).join("; ")}` : ""}`);
  const pods = doc.slice(doc.indexOf("## Podsumowanie liczbowe"));
  const zPods = (n: string) => Number(new RegExp(`\\| ${n.replace(/\./g, "\\.")} \\| (\\d+) \\|`).exec(pods)?.[1] ?? -1);
  const klucze = ["działa", "nie dotyczy", "czeka na 2.0.4", "czeka na 2.0.5", "czeka na 1.10", "czeka na 1.12"];
  ok(klucze.every((k) => zPods(k) === (licz[k] ?? 0)), `podsumowanie liczbowe zgodne z tabelami (${klucze.map((k) => `${k}: ${licz[k] ?? 0}`).join(", ")})`);
}

// ——— 10. Parytet A–Z w działaniu ———
console.log("10. Parytet A–Z w działaniu (mecz na żywo, sparingi, skrzynka, osiągnięcia, biografia)");
{
  ok(decydujeGracz(m, m.mojKlub), "menedżer: o swojej drużynie w meczu na żywo decyduje gracz");
  ustawZiarno(77); const s = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(s, "amator")[0];
  stworzKariereZawodnika(s, { imie: "Jan", nazwisko: "Parytetowy", dataUr: `01.03.${s.sezon - 22}`, pozS: "SO", noga: "prawa", wzrost: 182, start: "amator", klubId: kl.klubId, dna: propozycjeTwarzy(s, 1, "pz")[0] });
  const kz = s.karieraZawodnika!, zz = s.zawodnicy[kz.zawodnikId];
  ok(!decydujeGracz(s, s.mojKlub), "kariera zawodnika: drużynę w meczu na żywo prowadzi trener AI (decydujeGracz = false)");
  let n = 0, mz = null as ReturnType<typeof meczDniaNaZywo>;
  while (n++ < 200 && !(mz = meczDniaNaZywo(s))) dalejDzienZawodnika(s);
  ok(!!mz, `mecz dnia na żywo w KZ znaleziony (dzień ${n})`);
  if (mz) {
    const ml = rozpocznijMeczNaZywo(s, mz.para[0], mz.para[1]);
    dograjDoKonca(s, ml, true); if (przerwa(ml)) mowaWPrzerwie(s, ml, mowaTreneraAI(s, ml)); dograjDoKonca(s, ml);
    const przed = kz.mecze.length; if (mz.puchar) s.meczLivePuchar = ml; else s.meczLive = ml;
    const r = dalejDzienZawodnika(s);
    ok(kz.mecze.length > przed && !!r.mecz, `mecz na żywo trafia do rejestru zawodnika (${r.mecz?.rozgrywki ?? "—"} ${r.mecz?.wynik ?? ""}, ${r.mecz?.rola ?? ""})`);
  }
  ok(zz.bio?.j === kz.start.klub, "biografia zakotwiczona w kreatorze (klub startowy)");
  const zarzad = wiadomosciZawodnika(s, zz.id, 200).filter((x) => !x.tekst.includes(zz.nazwisko) && /budżet|sponsor|zarząd|wójt|💰|🏗/iu.test(x.tekst));
  ok(!zarzad.length, `skrzynka zawodnika bez spraw zarządu i finansów klubu (${wiadomosciZawodnika(s, zz.id, 200).length} wiad.)`);
  ok(OSIAGNIECIA_ZAWODNIKA.length >= 5 && OSIAGNIECIA_ZAWODNIKA.every((o) => /^z_/.test(o.id)), `osiągnięcia zawodnika — ten sam mechanizm (${OSIAGNIECIA_ZAWODNIKA.length})`);
  // sparingi okresu: trener AI planuje, sparing trafia do rejestru
  let d = 0; while (d++ < 400 && !s.okres) dalejDzienZawodnika(s);
  if (s.okres) {
    planujSparingiTreneraAI(s);
    ok(s.okres.sparingi.some((x) => !x.odwolany), `trener AI planuje sparingi okresu przygotowawczego (${s.okres.sparingi.filter((x) => !x.odwolany).length})`);
    const przed = kz.mecze.filter((x) => /Sparing/i.test(x.rozgrywki)).length;
    for (let i = 0; i < 200 && s.okres; i++) dalejDzienZawodnika(s);
    ok(kz.mecze.filter((x) => /Sparing/i.test(x.rozgrywki)).length > przed, "sparingi trafiają do rejestru zawodnika");
  } else uwagi.push("okres przygotowawczy nie nastąpił w 400 dniach — sparingi niesprawdzone");
  const dt = decyzjaTrenera(s);
  ok(Array.isArray(dt.powody) && dt.powody.length > 0, "decyzja trenera z powodami (wspólna `decyzjaSkladu` + młodzieżowiec)");
}
if (bledy.length) { console.log(`\nBŁĘDY: ${bledy.length}`); process.exit(1); }
console.log("\nOK — parytet trybów: jeden silnik");
