// Pkt 46 (sesja 2): GŁOSY A–Z — spis wszystkich mówiących miejsc gry, generowany z kodu (bez ręcznej listy):
//  1) systemy rozmów z rejestru (engine/generatorRozmow/rejestr.ts) → ekrany UI, które importują ich moduły → czy mówią
//     (wywołują mow() albo osadzają widok, który mówi: Rozmowa, Rozmowa3DScena, RozmowaWidok, Konferencja, Wywiad3D),
//  2) każde wywołanie mow() z rolą głosu, 3) role głosu bez żadnego użycia, 4) barwa każdej roli rozmówcy.
// npx tsx scripts/glosy/spisGlosow.ts [plik.md]   — bez argumentu wypisuje podsumowanie; z argumentem zapisuje tabelę.
import fs from "fs";
import path from "path";
import { SYSTEMY_ROZMOW } from "../../src/engine/generatorRozmow/rejestr";
import { ROLA_GLOSU_ROZMOWCY } from "../../src/ui/glosy/rolaRozmowcy";

const SRC = path.join(__dirname, "../../src");
const pliki = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? pliki(path.join(d, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [path.join(d, e.name)] : []));
const ui = pliki(path.join(SRC, "ui")).filter((f) => f.endsWith(".tsx"));
const kod = new Map(ui.map((f) => [f, fs.readFileSync(f, "utf8")]));
const MOWIACE = ["Rozmowa", "Rozmowa3DScena", "RozmowaWidok", "Konferencja", "Wywiad3D"];
const mowi = (f: string) => { const t = kod.get(f) ?? ""; return /\bmow\(/.test(t) || MOWIACE.some((k) => new RegExp(`<${k}[\\s/>]`).test(t)); };

/** Moduły silnika z opisu systemu („generatorRozmow/kontrakty + transfery.ts + kontrakty/oferty.ts”) → ścieżki engine/. */
function moduly(opis: string): string[] {
  return opis.split(/\s*\+\s*/).map((m) => m.replace(/\s*\(.*\)$/, "").replace(/\.ts$/, "").replace(/^engine\//, "").replace(/\/\*$/, "").trim()).filter(Boolean)
    // moduły ogólne (stan meczu, symulacja, rynek, reprezentacje) importuje pół UI dla typów — kwestie postaci produkują tylko moduły rozmów
    .filter((m) => /rozmow|konferenc|przedmecz|budzetZarzadu|kontrakty|odprawa|negocjacje|rozglos|plotki|spory|prezentacja|^testy$|smaczki|koniecKariery|szatnia/i.test(m));
}
const importuje = (t: string, m: string) => new RegExp(`from "(?:\\.\\./)+engine/${m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:/index)?"`).test(t);

/** Ekrany sprawdzone ręcznie: importują moduł rozmów, ale same nie pokazują kwestii postaci (albo głos ma rodzic). */
export const SPRAWDZONE: Record<string, string> = {
  "ui/KapitanowieWybor.tsx": "wyniki głosowania na kapitana (dane, bez kwestii)",
  "ui/szatnia/PanelSzatni.tsx": "dane szatni; kwestie prośby mówi ProsbaDoMenedzera (RozmowaWidok → Odsłuchaj)",
  "ui/BudzetZarzadu.tsx": "liczby budżetu sezonu (bez kwestii prezesa)",
  "ui/three/Prezentacja3D.tsx": "animacja ust i wzroku — głos mówi rodzic ui/Prezentacja.tsx",
};
/** Nieme miejsca z kwestiami — znane, do zrobienia w kolejnej części pkt 46 (test pilnuje, by nie przybywało nowych). */
export const DO_ZROBIENIA: Record<string, string> = {
  "ui/SkautPanel.tsx": "raport z testów zawodnika (kwestie skauta i trenera testów) — tekst",
  "ui/Transfery.tsx": "raport z testów zawodnika na liście transferów — tekst",
};

export interface WierszSpisu { system: string; nazwa: string; menedzer: string; zawodnik: string; ekrany: string[]; mowiace: string[]; nieme: string[] }
export function spisSystemow(): WierszSpisu[] {
  return Object.entries(SYSTEMY_ROZMOW).map(([system, o]) => {
    const ms = moduly(o.modul);
    const ekrany = ui.filter((f) => ms.some((m) => importuje(kod.get(f)!, m))).map((f) => path.relative(SRC, f)).sort();
    return { system, nazwa: o.nazwa, menedzer: o.menedzer, zawodnik: o.zawodnik, ekrany, mowiace: ekrany.filter((f) => mowi(path.join(SRC, f))), nieme: ekrany.filter((f) => !mowi(path.join(SRC, f)) && !SPRAWDZONE[f]) };
  });
}
export function wywolaniaMow(): { plik: string; rola: string }[] {
  const out: { plik: string; rola: string }[] = [];
  for (const f of pliki(SRC)) for (const m of fs.readFileSync(f, "utf8").matchAll(/\bmow\((?:[^,()]|\([^()]*\))+,\s*([^,]+?),/g)) out.push({ plik: path.relative(SRC, f), rola: m[1].trim() });
  return out;
}

if (require.main === module) {
  const sp = spisSystemow(), mw = wywolaniaMow();
  const role = ["dziennikarz", "trener", "komentator", "zawodnik", "spiker", "prezes", "sztab", "kibic", "kibice", "sedzia", "tlumacz"];
  const uzyte = new Set([...mw.map((x) => x.rola.replace(/"/g, "")), ...Object.values(ROLA_GLOSU_ROZMOWCY)]);
  const md = [
    "# Głosy A–Z — spis mówiących miejsc (generowany: `npx tsx scripts/glosy/spisGlosow.ts scripts/glosy/GLOSY_A_Z.md`)", "",
    "## Systemy rozmów → ekrany → głos", "", "| System | Co | Ekrany mówiące | Ekrany nieme (bez głosu) |", "|---|---|---|---|",
    ...sp.map((w) => `| ${w.system} | ${w.nazwa} | ${w.mowiace.join("<br>") || "—"} | ${w.nieme.join("<br>") || "—"} |`), "",
    "## Wywołania mow() (rola głosu)", "", "| Plik | Rola |", "|---|---|", ...mw.map((x) => `| ${x.plik} | \`${x.rola}\` |`), "",
    "## Barwa roli rozmówcy (generator rozmów → rola głosu)", "", "| Rozmówca | Głos |", "|---|---|", ...Object.entries(ROLA_GLOSU_ROZMOWCY).map(([a, b]) => `| ${a} | ${b} |`), "",
    "## Sprawdzone (import modułu rozmów bez kwestii albo głos w rodzicu)", "", ...Object.entries(SPRAWDZONE).map(([f, w]) => `- ${f} — ${w}`), "",
    "## Do zrobienia (nieme miejsca z kwestiami)", "", ...Object.entries(DO_ZROBIENIA).map(([f, w]) => `- ${f} — ${w}`), "",
    "## Systemy bez własnego ekranu (kwestie trafiają do skrzynki/dziennika — czytane jako wiadomości)", "", sp.filter((w) => !w.ekrany.length).map((w) => w.system).join(", "), "",
    `## Role głosu bez użycia: ${role.filter((r) => ![...uzyte].some((u) => u === r)).join(", ") || "brak"}`, "",
  ].join("\n");
  if (process.argv[2]) fs.writeFileSync(process.argv[2], md);
  const nieme = sp.flatMap((w) => w.nieme.map((f) => `${w.system}: ${f}`));
  console.log(`systemów ${sp.length}, ekranów z rozmowami ${new Set(sp.flatMap((w) => w.ekrany)).size}, mówiących ${new Set(sp.flatMap((w) => w.mowiace)).size}, niemych ${new Set(sp.flatMap((w) => w.nieme)).size}; wywołań mow() ${mw.length}`);
  console.log("bez ekranu:", sp.filter((w) => !w.ekrany.length).map((w) => w.system).join(", ") || "—");
  console.log("nieme:", nieme.slice(0, 60).join(" | "));
}
