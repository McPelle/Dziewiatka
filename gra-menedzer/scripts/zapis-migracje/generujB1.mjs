// B1 (2.1.20): zapis zepsuty przez pierwsze wczytanie nowej gry — odtworzony KODEM SPRZED POPRAWKI (parytet-trybow, sekcja 271).
// git worktree na BAZA (tylko odczyt) z src/engine/swiat.ts sprzed 70a3be9f8 (nowa gra bez s.karieryWersja, dawny dorobekZGry);
// reszta kodu jak w BAZA, więc świat z tego samego ziarna jest ten sam co bez błędu. Wynik (<wyj>/b1-<tryb>-*.json.gz):
//   przed    — świeża nowa gra (stan poprawny, wersja karier jeszcze nieustawiona — jak w dawnej nowej grze),
//   zepsuty  — po pierwszym wczytaniu (zapisZTekstu) dawnym kodem: podwojone mecze i gole, kadry z do = null,
//   zepsutyD — zepsuty + DNI dni gry dawnym kodem (transfery, wypożyczenia, mecze) — zależności naprawy od zmian z gry.
//   node scripts/zapis-migracje/generujB1.mjs <katalog-wyjściowy> [dni=60] [tryby=menedzer,zawodnik]
import { execFileSync } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
const GRA = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), REPO = path.resolve(GRA, "..");
const BAZA = "9bd973138", POPRAWKA = "70a3be9f8"; // commit z poprawką B1 (swiat.ts sprzed niego = kod z błędem)
const wyj = path.resolve(process.argv[2] || path.join(os.tmpdir(), "dz-b1-zapisy")); fs.mkdirSync(wyj, { recursive: true });
const DNI = Number(process.argv[3] || 60), TRYBY = (process.argv[4] || "menedzer,zawodnik").split(",");
const wt = fs.mkdtempSync(path.join(os.tmpdir(), "dz-wt-b1-"));
try {
  execFileSync("git", ["-C", REPO, "worktree", "add", "--detach", "-q", wt, BAZA], { stdio: "inherit" });
  fs.writeFileSync(path.join(wt, "gra-menedzer/src/engine/swiat.ts"), execFileSync("git", ["-C", REPO, "show", `${POPRAWKA}^:gra-menedzer/src/engine/swiat.ts`]));
  fs.symlinkSync(path.join(GRA, "node_modules"), path.join(wt, "gra-menedzer/node_modules"));
  const gen = path.join(wt, "gra-menedzer/scripts/_gen_b1.ts");
  fs.writeFileSync(gen, `import { ustawZiarno } from "./testy-gry/srodowisko";
import { swiatKariery } from "./latka19/scenariusz";
import { dalejDzien } from "../src/engine/dzien";
import { dalejDzienZawodnika } from "../src/engine/karieraZawodnika";
import { zapisZTekstu, wczytajDaneGry } from "../src/ui/zapis";
import fs from "node:fs"; import zlib from "node:zlib";
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const zapisz = (n: string, t: string) => fs.writeFileSync(${JSON.stringify(wyj)} + "/b1-" + n + ".json.gz", zlib.gzipSync(t, { level: 9 }));
(async () => {
  await wczytajDaneGry();
  for (const tryb of ${JSON.stringify(TRYBY)} as ("menedzer" | "zawodnik")[]) {
    const s = cisza(() => swiatKariery(2120, tryb));
    if (s.karieryWersja !== undefined) throw new Error("worktree ma już poprawkę B1 (nowa gra ustawia wersję karier)");
    const przed = JSON.stringify(s); zapisz(tryb + "-przed", przed);
    const z = cisza(() => zapisZTekstu(przed)); zapisz(tryb + "-zepsuty", JSON.stringify(z));
    ustawZiarno(77);
    for (let d = 0; d < ${DNI}; d++) cisza(() => (tryb === "zawodnik" ? dalejDzienZawodnika(z) : dalejDzien(z)));
    zapisz(tryb + "-zepsutyD", JSON.stringify(z));
    console.log("B1", tryb, "sezon", z.sezon, "kolejka", z.kolejka);
  }
  process.exit(0);
})();
`);
  execFileSync(path.join(GRA, "node_modules/.bin/tsx"), [gen], { cwd: path.join(wt, "gra-menedzer"), stdio: "inherit", timeout: 1500000 });
} finally { try { execFileSync("git", ["-C", REPO, "worktree", "remove", "--force", wt], { stdio: "ignore" }); } catch { /* */ } }
