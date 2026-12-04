// Wielki audyt zgodności 10 województw z rzeczywistością 2026/27 (część porównująca; tylko odczyt danych gry).
// npx tsx scripts/audyt-wojewodztw/zgodnosc.ts <katalog_roboczy> [--woj Podlaskie,Opolskie] [--json]
// Wejście: <katalog>/zrodlo.json z `zgodnosc_pobierz.py` (regiowyniki.pl, kalendarz 2026/2027).
// Sprawdza dla każdej grupy IV liga → najniższa klasa:
//  • dopasowanie grupy gry ↔ grupa źródła (po składzie), liczba drużyn, brakujące/nadmiarowe drużyny,
//  • ta sama drużyna w dwóch grupach gry, grupy źródła bez odpowiednika w grze (pokrycie),
//  • nazwa ligi widoczna w grze (nazwyLigOficjalne) — czy niesie szczebel, sponsor i numer grupy,
//  • start rundy jesiennej w kalendarzu gry vs pierwsza kolejka źródła (±3 dni),
//  • dane klubów: rok założenia (zakres), pojemność (wiarygodna dla szczebla), barwy (format), przydomek,
//  • kibice: przyśpiewki (filtr treści generatora + wulgaryzmy maskowane), relacje z nieistniejącymi klubami.
// Wynik: <katalog>/zgodnosc.txt (+ zgodnosc.json z --json). Kod wyjścia 0 zawsze (to raport, nie bramka).
import { existsSync, readFileSync, readdirSync, writeFileSync } from "fs";
import { join } from "path";
import { SCIEZKI } from "../../src/data/sciezki";
import { wojSciezki } from "../../src/engine/regiony";
import { nazwaLigi } from "../../src/data/nazwyLigOficjalne";
import { kalendarzSzczebla } from "../../src/engine/kalendarz";
import { typLigi } from "../../src/engine/regulyZpn";
import { rokZalozenia } from "../../src/data/zalozenie";
import { POJEMNOSC_KLUBOW } from "../../src/data/pojemnosci";
import { BARWY_KLUBOW } from "../../src/data/barwy";
import { PRZYDOMKI } from "../../src/data/przydomki";
import { PRZYSPIEWKI } from "../../src/data/przyspiewki";
import { GRUPY_KIBICOW } from "../../src/data/grupyKibicow";
import { RELACJE_KIBICOW } from "../../src/data/relacjeKibicow";
import { DERBY } from "../../src/data/derby";
import { dozwolony, maskuj, maWulgaryzm } from "../../src/engine/generatorKibicow/tekst";

const KAT = process.argv[2];
if (!KAT || !existsSync(join(KAT, "zrodlo.json"))) { console.error("Użycie: zgodnosc.ts <katalog z zrodlo.json> [--woj X,Y] [--json]"); process.exit(1); }
const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const TYLKO = arg("--woj")?.split(",");

interface DruzynaZ { id: string; nazwa: string; bezMeczow?: boolean }
interface GrupaZ { kat: string; grupa: string; url: string; tytul: string; n: number; druzyny: DruzynaZ[]; kolejek: number; startJesien: string | null; startWiosna: string | null; notki: string[] }
const ZRODLO: Record<string, GrupaZ[]> = JSON.parse(readFileSync(join(KAT, "zrodlo.json"), "utf8"));

// Drużyny dopisane świadomie w konfiguracji generatora (`dodatkoweDruzyny`, np. z oficjalnego terminarza ZPN, gdy
// regiowyniki ich nie ma) — nadmiar w grze traktowany jako uwaga, nie błąd.
const KONFIG = join(process.cwd(), "scripts", "wojewodztwa", "konfig") // uruchamiać z katalogu gra-menedzer;
const DODATKOWE = new Map<string, string>();
for (const f of existsSync(KONFIG) ? readdirSync(KONFIG).filter((x) => x.endsWith(".json")) : []) {
  const kf = JSON.parse(readFileSync(join(KONFIG, f), "utf8")) as { dodatkoweDruzyny?: Record<string, { nazwa: string; zrodlo?: string }[]> };
  for (const lista of Object.values(kf.dodatkoweDruzyny ?? {})) for (const x of lista) DODATKOWE.set(x.nazwa, x.zrodlo ?? "konfiguracja generatora");
}

const WOJ_GRY: Record<string, string> = {
  Dolnoslaskie: "dolnośląskie", "Kujawsko-Pomorskie": "kujawsko-pomorskie", Lubuskie: "lubuskie", Malopolskie: "małopolskie",
  Opolskie: "opolskie", Podlaskie: "podlaskie", Pomorskie: "pomorskie", Slaskie: "śląskie", "Warminsko-Mazurskie": "warmińsko-mazurskie",
  Zachodniopomorskie: "zachodniopomorskie",
  Lodzkie: "łódzkie", Lubelskie: "lubelskie", Mazowieckie: "mazowieckie", Podkarpackie: "podkarpackie", Swietokrzyskie: "świętokrzyskie",
  Wielkopolskie: "wielkopolskie",
};
const KAT_SZCZEBEL: Record<string, string> = { Superscore_IV_Liga: "IV", "4_Liga": "IV", "5_Liga": "V", Klasa_okregowa: "OKR", Liga_okregowa: "OKR", Liga_Okregowa: "OKR", Klasa_A: "A", Klasa_B: "B", Klasa_C: "C" };

// ——— Normalizacja nazw drużyn (bez form prawnych, ogonków, interpunkcji; rezerwy zachowane) ———
const FORMY = new Set(["ks", "lks", "gks", "mks", "uks", "lzs", "glks", "gls", "ts", "kp", "sks", "mlks", "mgks", "gminny", "klub", "sportowy", "ludowy", "stowarzyszenie", "sp", "z", "o", "oo", "sa", "kkp", "zks", "mzks", "rks", "aks", "oks", "pks", "gss", "ssa", "ss", "ckis", "gok", "gosir", "mosir", "osir", "fc", "cf", "mlks", "mgks", "lmks", "klks", "glzs", "ulks", "akademia", "pilkarska", "pilkarski"]);
const bezOg = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L");
const REZ: Record<string, string> = { ii: "2", iii: "3", iv: "4", "2": "2", "3": "3", "4": "4" };
function tokeny(n: string): { t: Set<string>; rez: string } {
  const w = bezOg(n).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  let rez = "1";
  const t = new Set<string>();
  for (const x of w) {
    if (REZ[x] && t.size > 0) { rez = REZ[x]; continue; }
    if (FORMY.has(x) || /^(19|20)\d\d$/.test(x) || x.length < 2) continue;
    t.add(x);
  }
  return { t, rez };
}
function podobne(a: string, b: string): number {
  const A = tokeny(a), B = tokeny(b);
  if (A.rez !== B.rez) return 0;
  if (!A.t.size || !B.t.size) return 0;
  let wsp = 0;
  for (const x of A.t) if ([...B.t].some((y) => y === x || (x.length >= 5 && y.length >= 5 && (x.startsWith(y.slice(0, 5)) || y.startsWith(x.slice(0, 5)))))) wsp++;
  return wsp / Math.min(A.t.size, B.t.size) * (wsp / Math.max(A.t.size, B.t.size)) ** 0.25;
}
/** Dopasowanie zachłanne par drużyn (próg 0,6). */
function dopasuj(gra: string[], zr: string[]): { pary: [string, string, number][]; brakWGrze: string[]; nadmiar: string[] } {
  const kandydaci: [number, number, number][] = [];
  gra.forEach((g, i) => zr.forEach((z, j) => { const p = podobne(g, z); if (p >= 0.6) kandydaci.push([p, i, j]); }));
  kandydaci.sort((x, y) => y[0] - x[0]);
  const ug = new Set<number>(), uz = new Set<number>(), pary: [string, string, number][] = [];
  for (const [p, i, j] of kandydaci) if (!ug.has(i) && !uz.has(j)) { ug.add(i); uz.add(j); pary.push([gra[i], zr[j], p]); }
  return { pary, brakWGrze: zr.filter((_, j) => !uz.has(j)), nadmiar: gra.filter((_, i) => !ug.has(i)) };
}

// ——— Ligi gry (IV liga i niżej) wg województwa ———
interface LigaG { nazwa: string; oficjalna: string; szczebel: string | null; poziom: number; kluby: { nazwa: string; miasto: string; stadion?: string; adres?: string }[] }
const LIGI: Record<string, Map<string, LigaG>> = {};
for (const sc of SCIEZKI) {
  const woj = wojSciezki(sc.nazwa);
  if (!woj) continue;
  const m = (LIGI[woj] ??= new Map());
  sc.ligi.forEach((l, i) => {
    if (i < 4 || m.has(l.nazwa)) return;
    m.set(l.nazwa, { nazwa: l.nazwa, oficjalna: nazwaLigi(l.nazwa), szczebel: typLigi(l.nazwa), poziom: i + 1, kluby: l.kluby ?? [] });
  });
}

const pierwsza = (n: string) => n.replace(/\s+(II|III|IV|2|3)(?=\s|$)/, "").replace(/\s+/g, " ").trim();
const out: string[] = [];
const json: Record<string, unknown> = {};
const P = (s = "") => out.push(s);
const BIEZ_ROK = 2026;

let sumaBledow = 0;
for (const [slugW, grupyZ] of Object.entries(ZRODLO)) {
  if (TYLKO && !TYLKO.includes(slugW)) continue;
  const woj = WOJ_GRY[slugW];
  const ligi = [...(LIGI[woj]?.values() ?? [])];
  const bledy: string[] = [], uwagi: string[] = [];
  P(`\n════════ ${woj.toUpperCase()} — grup w grze ${ligi.length}, w źródle ${grupyZ.length} ════════`);

  // 1) dopasowanie grup: każda liga gry → najlepsza grupa źródła tego samego szczebla (wg liczby wspólnych drużyn)
  const uzyteZ = new Set<string>();
  const kalSz: Record<string, { gra: number; zr: number }[]> = {};
  const wiersze: Record<string, unknown>[] = [];
  for (const L of ligi.sort((a, b) => a.poziom - b.poziom || a.nazwa.localeCompare(b.nazwa))) {
    let best: { g: GrupaZ; d: ReturnType<typeof dopasuj> } | null = null;
    for (const g of grupyZ) {
      const d = dopasuj(L.kluby.map((k) => k.nazwa), g.druzyny.map((x) => x.nazwa));
      if (!best || d.pary.length > best.d.pary.length) best = { g, d };
    }
    if (!best || best.d.pary.length < Math.min(3, L.kluby.length)) {
      bledy.push(`GRUPA bez odpowiednika w źródle: „${L.nazwa}” (${L.kluby.length} drużyn)`);
      continue;
    }
    const { g, d } = best;
    uzyteZ.add(g.url);
    const szZ = KAT_SZCZEBEL[g.kat] ?? g.kat;
    const w: Record<string, unknown> = { liga: L.nazwa, oficjalna: L.oficjalna, zrodlo: g.url, nGra: L.kluby.length, nZrodlo: g.n, brak: d.brakWGrze, nadmiar: d.nadmiar };
    wiersze.push(w);
    const nazwaOk = L.oficjalna !== L.nazwa ? "" : " [brak nazwy oficjalnej]";
    P(`• ${L.nazwa}  →  ${g.kat}/${g.grupa}  (gra ${L.kluby.length} / źródło ${g.n})  „${L.oficjalna}”${nazwaOk}`);
    if (L.szczebel && szZ !== L.szczebel && !(szZ === "OKR" && L.szczebel === "V")) bledy.push(`SZCZEBEL: „${L.nazwa}” w grze ${L.szczebel}, w źródle ${szZ} (${g.kat}/${g.grupa})`);
    const bezM = new Set(g.druzyny.filter((x) => x.bezMeczow).map((x) => x.nazwa));
    const brak = d.brakWGrze.filter((n) => !bezM.has(n));
    for (const n of d.brakWGrze.filter((n) => bezM.has(n))) uwagi.push(`w tabeli źródła bez żadnego meczu (pauza/wpis techniczny — w grze pominięta): „${n}” (${g.grupa})`);
    const dodane = d.nadmiar.filter((n) => DODATKOWE.has(n));
    const nadmiar = d.nadmiar.filter((n) => !DODATKOWE.has(n));
    for (const n of dodane) uwagi.push(`drużyna spoza tabeli źródła, dopisana w konfiguracji generatora: „${n}” (${L.nazwa}; ${DODATKOWE.get(n)})`);
    if (L.kluby.length - dodane.length !== g.n - (d.brakWGrze.length - brak.length)) bledy.push(`LICZBA: „${L.nazwa}” gra ${L.kluby.length} ≠ źródło ${g.n} (${g.url})`);
    if (brak.length) bledy.push(`BRAK w grze („${L.nazwa}”): ${brak.join("; ")}`);
    if (nadmiar.length) bledy.push(`NADMIAR w grze („${L.nazwa}”): ${nadmiar.join("; ")}`);
    for (const [ng, nz, p] of d.pary) if (p < 0.85 && tokeny(ng).t.size !== tokeny(nz).t.size) uwagi.push(`nazwa: „${ng}” (gra) ~ „${nz}” (źródło) [${p.toFixed(2)}]`);
    for (const n of g.notki) uwagi.push(`notka źródła (${g.grupa}): ${n}`);
    // kalendarz: start jesieni
    if (g.startJesien) {
      const k = kalendarzSzczebla(L.nazwa, L.poziom);
      const [mm, dd] = g.startJesien.split("-").map(Number);
      const dz = (new Date(2026, mm - 1, dd).getTime() - new Date(2026, k.startJesien[0] - 1, k.startJesien[1]).getTime()) / 864e5;
      (kalSz[L.szczebel ?? "?"] ??= []).push({ gra: new Date(2026, k.startJesien[0] - 1, k.startJesien[1]).getTime(), zr: new Date(2026, mm - 1, dd).getTime() });
      if (Math.abs(dz) > 3) uwagi.push(`kalendarz: „${L.nazwa}” start jesieni w grze ${k.startJesien[1]}.${String(k.startJesien[0]).padStart(2, "0")}, w źródle ${dd}.${String(mm).padStart(2, "0")} (różnica ${dz > 0 ? "+" : ""}${dz} dni)`);
    }
  }
  // 1b) kalendarz zbiorczo: szczebel → start jesieni w grze vs mediana pierwszych kolejek grup źródła
  for (const [sz, l] of Object.entries(kalSz)) {
    const zr = l.map((x) => x.zr).sort((a, b) => a - b), med = zr[Math.floor(zr.length / 2)];
    const gry = [...new Set(l.map((x) => x.gra))];
    const fmt = (t: number) => { const d = new Date(t); return `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, "0")}`; };
    const roz = gry.map((g) => Math.round((med - g) / 864e5));
    const linia = `kalendarz ${sz}: gra ${gry.map(fmt).join("/")}, źródło mediana ${fmt(med)} (grupy ${fmt(zr[0])}–${fmt(zr[zr.length - 1])}, n=${zr.length})`;
    if (roz.some((r) => Math.abs(r) > 3)) bledy.push("KALENDARZ: " + linia); else P("  ✓ " + linia);
  }
  // 2) ta sama drużyna w dwóch grupach gry
  const gdzie = new Map<string, string[]>();
  for (const L of ligi) for (const k of L.kluby) gdzie.set(k.nazwa, [...(gdzie.get(k.nazwa) ?? []), L.nazwa]);
  for (const [n, l] of gdzie) if (l.length > 1) bledy.push(`DUPLIKAT: „${n}” w ${l.length} grupach: ${l.join(" | ")}`);
  // 3) grupy źródła bez odpowiednika (pokrycie)
  const bezOdp = grupyZ.filter((g) => !uzyteZ.has(g.url));
  if (bezOdp.length) uwagi.push(`pokrycie: grup źródła poza grą ${bezOdp.length}: ${bezOdp.map((g) => `${g.kat}/${g.grupa} (${g.n})`).join(", ")}`);

  // 4) dane klubów
  const kluby = new Map<string, { miasto: string; poziom: number }>();
  for (const L of ligi) for (const k of L.kluby) if (!kluby.has(k.nazwa)) kluby.set(k.nazwa, { miasto: k.miasto, poziom: L.poziom });
  for (const [n, k] of kluby) {
    const rok = rokZalozenia(n); // jak w grze: rezerwy → rok pierwszego zespołu
    if (rok != null && (rok < 1890 || rok > BIEZ_ROK)) bledy.push(`ROK: „${n}” — ${rok}`);
    const m = n.match(/\b(18[89]\d|19\d\d|20[012]\d)\b/);
    if (m && rok != null && +m[1] !== rok && Math.abs(+m[1] - rok) > 0) uwagi.push(`rok: „${n}” ma w nazwie ${m[1]}, w danych ${rok} (sprawdzić — reaktywacja/fuzja?)`);
    const poj = POJEMNOSC_KLUBOW[n];
    if (poj != null && (poj < 20 || poj > 45000)) bledy.push(`POJEMNOŚĆ: „${n}” — ${poj}`);
    else if (poj != null && poj > (k.poziom <= 5 ? 20000 : 8000)) uwagi.push(`pojemność duża jak na szczebel (${k.poziom - 4 === 1 ? "IV liga" : "poziom " + k.poziom}): „${n}” — ${poj} (dawny duży stadion? sprawdzić)`);
    const b = BARWY_KLUBOW[pierwsza(n)] ?? BARWY_KLUBOW[n]; // jak barwyKlubu(): rezerwy → barwy pierwszego zespołu
    if (b && (!Array.isArray(b) || b.length < 1 || b.some((x) => typeof x !== "string" || !/^#[0-9a-f]{6}$/i.test(x)))) bledy.push(`BARWY: „${n}” — zły format ${JSON.stringify(b)}`);
    const pr = PRZYDOMKI[n] ?? PRZYDOMKI[pierwsza(n)];
    if (pr && /http|źródło|wikipedia|\d{4}/i.test(pr)) bledy.push(`PRZYDOMEK: „${n}” — „${pr}”`);
    // kibice: przyśpiewki
    for (const p of PRZYSPIEWKI[n]?.przyspiewki ?? []) {
      if (!dozwolony(p.tekst)) uwagi.push(`przyśpiewka odrzucana przez filtr (nie gra w meczu): „${n}”: ${maskuj(p.tekst).slice(0, 90)}`);
      else if (maWulgaryzm(p.tekst) && !/\*\*\*/.test(maskuj(p.tekst))) bledy.push(`PRZYŚPIEWKA: niezamaskowany wulgaryzm „${n}”`);
    }
  }
  // 5) relacje kibicowskie z klubami spoza gry (nazwa nieznana całej grze)
  const wszystkie = new Set<string>();
  for (const sc of SCIEZKI) for (const l of sc.ligi) for (const k of l.kluby ?? []) wszystkie.add(k.nazwa);
  for (const r of RELACJE_KIBICOW) {
    if (!kluby.has(r.a) && !kluby.has(r.b)) continue;
    for (const x of [r.a, r.b]) if (!wszystkie.has(x) && !wszystkie.has(pierwsza(x))) uwagi.push(`relacja kibiców z klubem spoza gry: ${r.a} — ${r.b} (${r.typ})`);
  }
  for (const d of DERBY) if ((kluby.has(d.a) || kluby.has(d.b)) && (!wszystkie.has(d.a) || !wszystkie.has(d.b))) uwagi.push(`derby z klubem spoza gry: ${d.a} — ${d.b}`);
  for (const n of kluby.keys()) {
    const g = GRUPY_KIBICOW[n];
    for (const z of [...(g?.zgody ?? []), ...(g?.kosy ?? [])]) {
      const c = z.replace(/\s*\(.*?\)\s*$/, "").trim();
      if (!wszystkie.has(c) && !wszystkie.has(pierwsza(c)) && !/\b(ultras|fc|sc|ac)\b/i.test(c) && /\s/.test(c) === false) uwagi.push(`zgoda/kosa „${n}” → „${z}” (nazwa nieznana grze)`);
    }
  }

  sumaBledow += bledy.length;
  P(`\n  BŁĘDY (${bledy.length}):`); for (const b of bledy) P("   ✗ " + b);
  P(`  UWAGI (${uwagi.length}):`); for (const u of uwagi) P("   · " + u);
  json[woj] = { grupy: wiersze, bledy, uwagi, bezOdpowiednika: bezOdp.map((g) => g.url) };
}
P(`\nRAZEM błędów: ${sumaBledow}`);
// Zrzut klubów IV/V ligi (i okręgówek z --okr) do weryfikacji z infoboksami pl.wikipedii (zgodnosc_wiki.py)
if (process.argv.includes("--zrzut")) {
  const z: Record<string, unknown>[] = [];
  for (const [slugW] of Object.entries(ZRODLO)) {
    const woj = WOJ_GRY[slugW];
    for (const L of LIGI[woj]?.values() ?? []) {
      if (!(L.szczebel === "IV" || L.szczebel === "V" || (process.argv.includes("--okr") && L.szczebel === "OKR"))) continue;
      for (const k of L.kluby) z.push({ nazwa: k.nazwa, miasto: k.miasto, woj, liga: L.nazwa, stadion: k.stadion, adres: k.adres,
        rok: rokZalozenia(k.nazwa), pojemnosc: POJEMNOSC_KLUBOW[k.nazwa],
        barwy: BARWY_KLUBOW[pierwsza(k.nazwa)] ?? BARWY_KLUBOW[k.nazwa], przydomek: PRZYDOMKI[k.nazwa] ?? PRZYDOMKI[pierwsza(k.nazwa)] });
    }
  }
  writeFileSync(join(KAT, "kluby_gry.json"), JSON.stringify(z, null, 1));
}
writeFileSync(join(KAT, "zgodnosc.txt"), out.join("\n"));
if (process.argv.includes("--json")) writeFileSync(join(KAT, "zgodnosc.json"), JSON.stringify(json, null, 1));
console.log(out.join("\n"));
