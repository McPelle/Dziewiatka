// Audyt herbów A–Z (2.1.17): KAŻDA drużyna w KAŻDYM widoku rozwiązuje herb — brak = CZERWONO.
// Typy drużyn: kluby świata gry wszystkich ścieżek (Ekstraklasa → klasa C, 16 województw), rezerwy (II/III/IV), kluby UEFA
// (data/kluby-europejskie), reprezentacje (data/reprezentacje-zagraniczne). Widoki = drogi wyboru herbu w kodzie:
//   • lista „Nowa kariera”, tabele, terminarz, belka meczu  → <Herb klub> (ui/Herb.tsx → ui/herbKlucz.ts: kluczHerbu),
//   • podgląd klubu / historia / transfery / wiadomości     → <HerbKlubuNazwa> (ui/herbZNazwy.ts: herbDlaNazwy, ze światem i bez),
//   • 3D (odznaka, stroje, sceny, mapa)                     → ui/three/herb3dObraz.ts: zrodloHerbu3D({ klub } / { nazwa } / { federacja }).
// Reguły (czerwone):
//   R1 klub z oryginałem w danych (pole herb / mapy nazw) — każdy widok daje TEN plik (nie emblemat, nie „brak”),
//   R2 rezerwa — w każdym widoku herb PIERWSZEJ drużyny (gdy ta ma oryginał), także po samej nazwie bez świata (historia, transfery),
//   R3 żaden widok nie zwraca „brak/nieznany” dla drużyny świata gry (emblemat gry w barwach — tylko gdy oryginału nie ma),
//   R4 klub UEFA z polem herb — 2D i 3D dają ten plik; bez pola — co najmniej emblemat w barwach (nie „brak”),
//   R6 prawdziwy klub bez oryginału (data/herbyBrakOryginalu.ts) — neutralne pole tarczy w 2D, bez herbu w 3D; z oryginałem → usunąć z listy,
//   R5 reprezentacja — 3D: plik federacji; bez oryginału „brak” (2.1.25: bez wymyślonego emblematu — luka na liście), nigdy rysunek gry (svg).
// Plik herbu „istnieje”, gdy jest na dysku albo w indeksie gita (worktree bywa częściowy — sparse checkout).
//   npx tsx scripts/herby-audyt/tester.ts [--szybko] [--lista]      EXIT 0 = zielono
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import "../herby-brakujace/png"; // require("…png") → { uri } (przed danymi herbów)
import { existsSync } from "fs";
import { execSync } from "child_process";
import { relative, resolve } from "path";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { HERBY } from "../../src/data/herby";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import { kluczHerbu, nazwaPierwszejDruzyny } from "../../src/ui/herbKlucz";
import { herbDlaNazwy } from "../../src/ui/herbZNazwy";
import { zrodloHerbu3D } from "../../src/ui/three/herb3dObraz";
import { wczytajHerbyFederacji } from "../../src/ui/reprezentacje/herbFederacji";
import { klubyEuropejskie } from "../../src/data/kluby-europejskie";
import { HERBY_OBCE } from "../../src/data/herbyObce";
import { HERBY_BRAK_ORYGINALU } from "../../src/data/herbyBrakOryginalu";
import { REPREZENTACJE } from "../../src/data/reprezentacje-zagraniczne/kraje";
import type { Klub, StanGry } from "../../src/engine/types";

console.log = ((o) => (...a: unknown[]) => { if (typeof a[0] === "string" && a[0].startsWith("§")) o(String(a[0]).slice(1), ...a.slice(1)); })(console.log);
console.warn = () => {}; console.info = () => {};
const out = (t = "") => console.log("§" + t);
const SZYBKO = process.argv.includes("--szybko"), LISTA = process.argv.includes("--lista");

const KORZEN = resolve(__dirname, "../..");
let wGicie: Set<string> | null = null;
try { wGicie = new Set(execSync("git ls-files assets/herby", { cwd: KORZEN, maxBuffer: 64 << 20 }).toString().split("\n").filter(Boolean)); } catch { /* bez gita */ }
const plikZasobu = (z: unknown): boolean => { const f = (z as { uri?: string } | undefined)?.uri; return !!f && (existsSync(f) || !!wGicie?.has(relative(KORZEN, f))); };
const plik = (k: string | undefined): boolean => !!k && plikZasobu(HERBY[k] ?? HERBY_OBCE[k]);

const bledy: string[] = [];
const blad = (t: string) => bledy.push(t);
type Grupa = { druzyn: number; oryginal: number; emblemat: number };
const grupy = new Map<string, Grupa>();
const licz = (g: string, oryg: boolean) => { const x = grupy.get(g) ?? { druzyn: 0, oryginal: 0, emblemat: 0 }; x.druzyn++; if (oryg) x.oryginal++; else x.emblemat++; grupy.set(g, x); };

/** Oczekiwany plik herbu klubu świata gry (niezależnie od herbKlucz: rezerwa → pierwsza drużyna, pole herb, mapa nazw). */
function oczekiwany(k: Klub): string | undefined {
  const p = nazwaPierwszejDruzyny(k.nazwa);
  if (p && plik(HERB_PO_NAZWIE[p])) return HERB_PO_NAZWIE[p];
  if (plik(k.herb)) return k.herb;
  if (plik(HERB_PO_NAZWIE[k.nazwa])) return HERB_PO_NAZWIE[k.nazwa];
  return undefined;
}
const kluczZNazwy = (h: ReturnType<typeof herbDlaNazwy>): string | undefined => (h.typ === "klub" ? kluczHerbu(h.klub) : h.typ === "plik" ? h.klucz : undefined);
const kluczZ3D = (z: ReturnType<typeof zrodloHerbu3D>): string | undefined => (z.typ === "zasob" && z.klucz.startsWith("plik:") ? z.klucz.slice(5) : undefined);

function grupaKlubu(k: Klub, liga: string, poziom: number): string {
  if (nazwaPierwszejDruzyny(k.nazwa)) return "rezerwy (II/III/IV)";
  if (k.obcy || k.herb?.startsWith("obcy-")) return "kluby-goście z pucharów";
  if (/ekstraklasa/i.test(liga) || poziom === 1) return "Ekstraklasa";
  if (poziom <= 4) return `${poziom}. szczebel (${poziom === 2 ? "1. Liga" : poziom === 3 ? "2. Liga" : "3. Liga"})`;
  if (poziom === 5) return "IV liga";
  if (poziom === 6) return "V liga / klasa okręgowa";
  return poziom === 7 ? "klasa A" : poziom === 8 ? "klasa B" : "klasa C";
}

async function main() {
  // ——— kluby świata gry: wszystkie ścieżki (--szybko: pierwsza ścieżka każdego regionu) ———
  const reg = new Set<string>();
  const sciezki = SCIEZKI.filter((s) => { if (!SZYBKO) return true; const r = s.nazwa.split(" — ")[0]; if (reg.has(r)) return false; reg.add(r); return true; });
  const widziane = new Set<string>();
  let swiaty = 0;
  const t0 = performance.now();
  for (const sc of sciezki) {
    ustawZiarno(20261222);
    const s: StanGry = nowaGra("Audytor", sc); swiaty++;
    for (const liga of s.ligi) for (const id of liga.kluby) {
      const k = s.kluby[id]; if (!k) continue;
      const kl = `${k.nazwa}|${k.miasto}`; if (widziane.has(kl)) continue; widziane.add(kl);
      const ocz = oczekiwany(k), g = grupaKlubu(k, liga.nazwa, liga.poziom ?? 9);
      const v = {
        "lista/tabela/terminarz/belka": kluczHerbu(k),
        "podgląd/historia (ze światem)": kluczZNazwy(herbDlaNazwy(s, k.nazwa)),
        "historia/transfer (bez świata)": k.prawdziwy !== false ? kluczZNazwy(herbDlaNazwy(undefined, k.nazwa)) : ocz,
        "3D (klub)": kluczZ3D(zrodloHerbu3D({ klub: k })),
        "3D (po nazwie)": kluczZ3D(zrodloHerbu3D({ nazwa: k.nazwa, s })),
      } as Record<string, string | undefined>;
      const brak3d = zrodloHerbu3D({ klub: k }).typ === "brak" || zrodloHerbu3D({ nazwa: k.nazwa, s }).typ === "brak";
      // 2.1.23 (R6): prawdziwy klub bez oryginału (data/herbyBrakOryginalu) — 3D celowo bez herbu (nie wymyślamy); każdy inny brak = czerwono
      const brakOryg = HERBY_BRAK_ORYGINALU.has(nazwaPierwszejDruzyny(k.nazwa) ?? k.nazwa);
      if (brak3d && !brakOryg) blad(`R3 ${k.nazwa} (${liga.nazwa}): 3D bez herbu`);
      if (brakOryg && ocz) blad(`R6 ${k.nazwa}: ma już oryginał (${ocz}) — usuń z data/herbyBrakOryginalu.ts`);
      const zN = herbDlaNazwy(s, k.nazwa); if (zN.typ === "bez" || zN.typ === "nieznany") blad(`R3 ${k.nazwa} (${liga.nazwa}): podgląd po nazwie → ${zN.typ}`);
      if (ocz) {
        for (const [w, x] of Object.entries(v)) {
          // bez świata: klub obcy / nazwa używana przez kilka klubów może dać inny plik tej samej drużyny — liczy się, że to plik
          if (w === "historia/transfer (bez świata)") { if (!x || !plik(x)) blad(`${nazwaPierwszejDruzyny(k.nazwa) ? "R2" : "R1"} ${k.nazwa} (${liga.nazwa}) [${w}]: ${x ?? "emblemat"} zamiast ${ocz}`); continue; }
          if (x !== ocz && !(x && plik(x) && !nazwaPierwszejDruzyny(k.nazwa))) blad(`${nazwaPierwszejDruzyny(k.nazwa) ? "R2" : "R1"} ${k.nazwa} (${liga.nazwa}) [${w}]: ${x ?? "emblemat"} zamiast ${ocz}`);
        }
      }
      licz(g, !!ocz || !!(v["lista/tabela/terminarz/belka"] && plik(v["lista/tabela/terminarz/belka"])));
    }
  }
  const czasSwiatow = ((performance.now() - t0) / 1000).toFixed(0);

  // ——— kluby UEFA ———
  for (const e of klubyEuropejskie()) {
    const h2 = herbDlaNazwy(undefined, e.nazwa, "zagranica", e.kraj), z3 = zrodloHerbu3D({ nazwa: e.nazwa, kraj: e.kraj });
    if (h2.typ === "bez" || z3.typ === "brak") { blad(`R4 ${e.nazwa} (${e.kraj}): brak herbu (2D ${h2.typ}, 3D ${z3.typ})`); continue; }
    if (e.herb && plik(e.herb)) {
      const k2 = kluczZNazwy(h2);
      if (!k2 || !plik(k2)) blad(`R4 ${e.nazwa} (${e.kraj}): 2D ${k2 ?? h2.typ}, w danych ${e.herb}`);
      if (z3.typ !== "zasob") blad(`R4 ${e.nazwa} (${e.kraj}): 3D ${z3.typ}, w danych ${e.herb}`);
    }
    licz("kluby UEFA", h2.typ === "plik" || h2.typ === "klub");
  }

  // ——— reprezentacje ———
  await wczytajHerbyFederacji();
  for (const r of Object.values(REPREZENTACJE)) {
    const z = zrodloHerbu3D({ federacja: r.kod, emblemat: r.emblemat });
    if (z.typ === "svg") blad(`R5 ${r.kraj} (${r.kod}): rysunek gry zamiast oryginału/neutralnego pola`);
    licz("reprezentacje", z.typ === "zasob");
  }
  { const z = zrodloHerbu3D({ federacja: "POL" }); if (z.typ === "brak") blad("R5 Polska (POL): brak herbu"); licz("reprezentacje", z.typ === "zasob"); }

  out(`=== Audyt herbów A–Z (${swiaty} światów gry w ${czasSwiatow} s${SZYBKO ? ", --szybko" : ""}) ===`);
  out("grupa                              drużyn  oryginał  emblemat gry");
  for (const [g, x] of [...grupy].sort((a, b) => a[0].localeCompare(b[0], "pl"))) out(`${g.padEnd(34)} ${String(x.druzyn).padStart(6)}  ${String(x.oryginal).padStart(8)}  ${String(x.emblemat).padStart(12)}`);
  if (bledy.length) out(`\nBŁĘDY (${bledy.length}):\n  ${bledy.slice(0, LISTA ? 1e9 : 60).join("\n  ")}`);
  out(`\n${bledy.length ? "CZERWONO" : "ZIELONO"}: ${bledy.length} drużyn/widoków bez właściwego herbu`);
  process.exit(bledy.length ? 1 : 0);
}
void main();
