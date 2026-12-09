// TESTER PROGRAMU NOWEGO SEZONU — bez sieci, na KOPII danych gry w katalogu tymczasowym (główne drzewo tylko do odczytu).
// Dwa kolejne sezony (2027/28, potem 2028/29) z wpisami gracza (reczne/<RRRR-RR>/sezon.csv) zamiast źródeł sieciowych.
// Uruchom: npx tsx scripts/nowy-sezon/tester.ts [--zostaw]
//
//  N01 indeks lig gry: ≥ 300 grup, 16 województw, każdy klub w dokładnie jednej grupie, szczeble E → klasa C rozpoznane
//  N02 konfiguracja: szablon 2027/28 z 2026/27 (rocznik młodzieżowca +1, okna +1 r.), lista do potwierdzenia, raport ją pokazuje
//  N03 analiza 2027/28 na sucho: nowy klub, awans, spadek, wycofanie, nazwa ligi — sklasyfikowane, potwierdzone (wpis gracza), dane gry BEZ zmian
//  N04 pakiet nowego klubu: wszystkie pola (herb, stroje 3+3, stadion OSM, kadra i sztab, adres, rok założenia, …) z powodem braku
//  N05 --zastosuj: kluby w nowych grupach, wycofany usunięty, nazwa ligi zmieniona, nikt w dwóch grupach, walidacja bez NOWYCH błędów
//  N06 historia per sezon + rollback: cofnij --sezon 2027/28 przywraca wszystkie pliki bit w bit
//  N07 kolejny sezon 2028/29: szablon z 2027/28, osobny katalog historii, kopie 2027/28 nienaruszone; cofnij działa per sezon
import { spawnSync } from "child_process";
import { createHash } from "crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join, resolve } from "path";
import { ustawGre, KORZEN_REPO, KATALOG_PROGRAMU } from "../aktualizacja-swiata/rdzen/sciezki";
import { indeksGrup, type GrupaGry } from "../aktualizacja-swiata/rdzen/plikiLig";
import { szczebelLigiGry } from "../aktualizacja-swiata/tryby/sezon";

const TMP = mkdtempSync(join(tmpdir(), "nowy-sezon-test-"));
const GRA = join(TMP, "gra"), WYJ = join(TMP, "wyniki"), KONF = join(TMP, "konfig"), RECZ = join(TMP, "reczne");
mkdirSync(join(GRA, "assets"), { recursive: true });
cpSync(join(KORZEN_REPO, "src/data"), join(GRA, "src/data"), { recursive: true });
cpSync(join(KORZEN_REPO, "assets/rostery-pelne.json"), join(GRA, "assets/rostery-pelne.json"));
cpSync(join(KATALOG_PROGRAMU, "konfig", "sezony"), KONF, { recursive: true });
for (const f of readdirSync(KONF)) if (f !== "2026-27.json") rmSync(join(KONF, f)); // tylko sezon wyjściowy — reszta z szablonu

let ok = 0, zle = 0;
const T = (id: string, nazwa: string, warunek: boolean, szczegol = "") => { if (warunek) ok++; else zle++; console.log(`${warunek ? "✓" : "✗"} ${id} ${nazwa}${szczegol ? " — " + szczegol : ""}`); };
const sha = (p: string) => (existsSync(p) ? createHash("sha1").update(readFileSync(p)).digest("hex") : "brak");
const shaWszystkich = () => Object.fromEntries(readdirSync(join(GRA, "src/data")).filter((f) => f.endsWith(".ts")).map((f) => [f, sha(join(GRA, "src/data", f))]));
const rozne = (a: Record<string, string>, b: Record<string, string>) => Object.keys({ ...a, ...b }).filter((k) => a[k] !== b[k]);
const cli = (...arg: string[]) => spawnSync("npx", ["tsx", resolve(__dirname, "index.ts"), ...arg, "--gra", GRA, "--wyjscie", WYJ, "--bez-sieci"], { cwd: KORZEN_REPO, encoding: "utf8", env: { ...process.env, DZ_KONFIG_SEZONOW: KONF, DZ_RECZNE: RECZ }, timeout: 20 * 60e3 });
const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));

// ── N01 indeks lig ──
ustawGre(GRA);
const grupy = indeksGrup();
const klubGrupy = new Map<string, Set<string>>();
for (const g of grupy) if (!/Ekstraklasa|1\. Liga|2\. Liga/.test(g.liga)) for (const k of g.kluby) klubGrupy.set(k, new Set([...(klubGrupy.get(k) ?? []), g.liga]));
const podwojne = [...klubGrupy].filter(([, s]) => s.size > 1);
const woj = new Set(grupy.flatMap((g) => g.plikiOdwolan.map((p) => p.replace(/^src\/data\/|\.ts$/g, ""))));
const szczeble = new Set(grupy.map((g) => szczebelLigiGry(g.liga)).filter(Boolean));
T("N01", "indeks lig: ≥ 300 grup, każdy klub w jednej grupie", grupy.length >= 300 && !podwojne.length, `${grupy.length} grup, ${klubGrupy.size} klubów, w dwóch grupach: ${podwojne.slice(0, 3).map(([k, s]) => `${k} (${[...s].join(" / ")})`).join("; ") || "0"}`);
T("N01", "szczeble E, 1L, 2L, 3L, IV, V, OKR, A, B, C rozpoznane w plikach gry", ["E", "1L", "2L", "3L", "IV", "OKR", "A", "B", "C"].every((s) => szczeble.has(s as never)), [...szczeble].join(","));
T("N01", "pliki 16 województw w indeksie", woj.size >= 16, `${woj.size} plików`);

// ── scenariusz 2027/28 (opolskie, wpisy gracza) ──
const op = (g: GrupaGry) => g.plikiOdwolan.some((p) => p.includes("opolskie")) && !g.generowany;
const gB = grupy.find((g) => op(g) && /^Klasa B/.test(g.liga) && g.kluby.length >= 4)!;
const gA = grupy.find((g) => op(g) && /^Klasa A/.test(g.liga) && g.kluby.length >= 4)!;
const awans = gB.kluby[0], wycof = gB.kluby[1], spadek = gA.kluby[gA.kluby.length - 1], nowy = "LZS Testowo Wielkie";
const nazwaA = `${gA.liga} (Sponsor Testowy)`;
mkdirSync(join(RECZ, "2027-28"), { recursive: true });
writeFileSync(join(RECZ, "2027-28", "sezon.csv"), [
  "zmiana;klub;z_ligi;do_ligi;miasto;wojewodztwo;uwagi",
  `nowy;${nowy};;${gB.liga};Testowo Wielkie;opolskie;tester`,
  `awans;${awans};${gB.liga};${gA.liga};;opolskie;tester`,
  `spadek;${spadek};${gA.liga};${gB.liga};;opolskie;tester`,
  `wycofany;${wycof};${gB.liga};;;opolskie;tester`,
  `nazwa-ligi;${gA.liga};;${nazwaA};;;tester`,
].join("\n"));
const przed = shaWszystkich();
const sucho = cli("analiza", "--sezon", "2027/28", "--woj", "opolskie", "--szczeble", "A,B");
const rap = join(WYJ, "2027-28", "raporty", "sezon_2027-28.json");
const R = existsSync(rap) ? json(rap) : { zmiany: [] };
const zm = (rodzaj: string, klub?: string) => (R.zmiany as { rodzaj: string; klub?: string; pewnosc: string; stosowana?: boolean; opis: string; dane?: Record<string, unknown> }[]).find((z) => z.rodzaj === rodzaj && (!klub || z.klub === klub));
const k28 = existsSync(join(KONF, "2027-28.json")) ? json(join(KONF, "2027-28.json")) : null;
T("N02", "szablon 2027/28 z 2026/27: rocznik młodzieżowca +1, okna +1 rok, wszystko do potwierdzenia", !!k28 && k28.status.zSzablonu === "2026/27" && k28.przepisy.mlodziezowiec.rocznikOd === json(join(KONF, "2026-27.json")).przepisy.mlodziezowiec.rocznikOd + 1 && k28.okna.zawodowe.lato[0].startsWith("2027-") && k28.status.doPotwierdzenia.length >= 5);
const md = existsSync(rap.replace(".json", ".md")) ? readFileSync(rap.replace(".json", ".md"), "utf8") : "";
T("N02", "raport pokazuje pola konfiguracji do potwierdzenia i przepisy do sprawdzenia", /DO POTWIERDZENIA: okna/.test(md) && /młodzieżowiec/.test(md));
T("N03", "analiza na sucho zakończona, raport MD + JSON", sucho.status === 0 && !!md, `kod ${sucho.status}${sucho.status ? "; " + (sucho.stderr || "").slice(-300) : ""}`);
T("N03", "nowy klub → klub-nowy, potwierdzony (wpis gracza), do zastosowania", zm("klub-nowy", nowy)?.pewnosc === "potwierdzona" && !!zm("klub-nowy", nowy)?.stosowana);
T("N03", "awans klasa B → A rozpoznany jako awans", zm("liga-sklad", awans)?.dane?.ruch === "awans" && !!zm("liga-sklad", awans)?.stosowana, zm("liga-sklad", awans)?.opis);
T("N03", "spadek klasa A → B rozpoznany jako spadek", zm("liga-sklad", spadek)?.dane?.ruch === "spadek", zm("liga-sklad", spadek)?.opis);
T("N03", "wycofanie (wpis gracza) → klub-wycofany, potwierdzony", zm("klub-wycofany", wycof)?.pewnosc === "potwierdzona" && !!zm("klub-wycofany", wycof)?.stosowana, zm("klub-wycofany", wycof)?.opis);
T("N03", "nazwa ligi ze sponsorem → zmiana nazwy", !!(R.zmiany as { rodzaj: string; dane?: { nowa?: string } }[]).find((z) => z.rodzaj === "nazwa-ligi" && z.dane?.nowa === nazwaA));
T("N03", "na sucho dane gry bez zmian", !rozne(przed, shaWszystkich()).length, rozne(przed, shaWszystkich()).join(", "));
const kp = join(WYJ, "2027-28", "sezon", "pakiety", "kompletnosc.json");
const pola = existsSync(kp) ? Object.keys(json(kp).kluby?.[nowy]?.pola ?? {}) : [];
const wymagane = ["herb", "stroje 3+3", "stadion OSM (położenie, kształt)", "kadra i sztab", "adres", "rok założenia", "barwy", "stadion", "pojemność", "województwo", "ZPN", "podokręg", "ekonomia / sponsorzy / kibice"];
T("N04", "pakiet nowego klubu ma wszystkie pola audytu województw", wymagane.every((p) => pola.includes(p)), `brak: ${wymagane.filter((p) => !pola.includes(p)).join(", ") || "—"} (${pola.length} pól)`);
const brakiBezPowodu = existsSync(kp) ? Object.entries(json(kp).kluby?.[nowy]?.pola ?? {}).filter(([, v]) => !(v as { ok: boolean }).ok && !(v as { powod?: string }).powod) : [["?", 0]];
T("N04", "każda luka ma powód", !brakiBezPowodu.length, brakiBezPowodu.map(([n]) => n).join(", "));

// ── N05 zastosowanie ──
const zast = cli("analiza", "--sezon", "2027/28", "--woj", "opolskie", "--szczeble", "A,B", "--zastosuj");
const grupyPo = indeksGrup();
const gdzie = (k: string) => grupyPo.filter((g) => g.kluby.includes(k)).map((g) => g.liga);
const RZ = existsSync(rap.replace(".json", "_zastosowane.json")) ? json(rap.replace(".json", "_zastosowane.json")) : {};
T("N05", "zastosowano na kopii", zast.status === 0, `kod ${zast.status}; ${(zast.stdout || "").split("\n").filter((l) => /Zastosowano/.test(l))[0] ?? (zast.stderr || "").slice(-300)}`);
T("N05", "nowy klub w swojej grupie", gdzie(nowy).join() === gB.liga, gdzie(nowy).join());
T("N05", "awansujący w klasie A, spadkowicz w klasie B", gdzie(awans).join() === gA.liga && gdzie(spadek).join() === gB.liga, `${awans}: ${gdzie(awans)}; ${spadek}: ${gdzie(spadek)}`);
T("N05", "wycofany usunięty z gry", !gdzie(wycof).length);
T("N05", "nazwa ligi zmieniona w nazwyLigOficjalne.ts", readFileSync(join(GRA, "src/data/nazwyLigOficjalne.ts"), "utf8").includes(nazwaA));
const klubGrupyPo = new Map<string, number>();
for (const g of grupyPo) if (!/Ekstraklasa|1\. Liga|2\. Liga/.test(g.liga)) for (const k of g.kluby) klubGrupyPo.set(k, (klubGrupyPo.get(k) ?? 0) + 1);
T("N05", "nikt w dwóch grupach po zmianach", [...klubGrupyPo.values()].every((n) => n === 1));
T("N05", "walidacja po zmianach bez NOWYCH błędów", Array.isArray(RZ.walidacja) && !RZ.walidacja.some((w: string) => w.startsWith("NOWE")), (RZ.walidacja ?? []).filter((w: string) => w.startsWith("NOWE")).join("; "));

// ── N06 historia + rollback ──
const hist = cli("historia", "--sezon", "2027/28");
T("N06", "historia sezonu pokazuje raporty i kopię", /sezon_2027-28_zastosowane\.md/.test(hist.stdout) && /kopia /.test(hist.stdout));
const cof = cli("cofnij", "--sezon", "2027/28");
T("N06", "cofnij --sezon 2027/28 przywraca wszystkie pliki bit w bit", cof.status === 0 && !rozne(przed, shaWszystkich()).length, rozne(przed, shaWszystkich()).join(", ") || `kod ${cof.status}`);

// ── N07 kolejny sezon 2028/29 ──
mkdirSync(join(RECZ, "2028-29"), { recursive: true });
writeFileSync(join(RECZ, "2028-29", "sezon.csv"), ["zmiana;klub;z_ligi;do_ligi;miasto;wojewodztwo;uwagi", `nowy;LKS Drugi Sezon;;${gA.liga};Drugi Sezon;opolskie;tester`].join("\n"));
const s29 = cli("analiza", "--sezon", "2028/29", "--woj", "opolskie", "--szczeble", "A,B", "--zastosuj");
const k29 = existsSync(join(KONF, "2028-29.json")) ? json(join(KONF, "2028-29.json")) : null;
T("N07", "2028/29: szablon z 2027/28 (łańcuch), id źródeł +1", !!k29 && k29.status.zSzablonu === "2027/28" && k29.zrodla.id90 === k28.zrodla.id90 + 1, `kod ${s29.status}`);
T("N07", "2028/29: osobny katalog historii, wpisy 2027/28 nie przechodzą na 2028/29", existsSync(join(WYJ, "2028-29", "raporty", "sezon_2028-29_zastosowane.json")) && !json(join(WYJ, "2028-29", "raporty", "sezon_2028-29_zastosowane.json")).zmiany.some((z: { klub?: string }) => z.klub === nowy) && indeksGrup().some((g) => g.liga === gA.liga && g.kluby.includes("LKS Drugi Sezon")));
const kop28 = cli("kopie", "--sezon", "2027/28").stdout, kop29 = cli("kopie", "--sezon", "2028/29").stdout;
T("N07", "kopie per sezon: 2027/28 (wycofana) i 2028/29 osobno", /2027\/28 .*\(wycofana\)/.test(kop28) && /2028\/29/.test(kop29) && !/2027\/28/.test(kop29));
const cof29 = cli("cofnij", "--sezon", "2028/29");
T("N07", "cofnij --sezon 2028/29 przywraca stan sprzed sezonu", cof29.status === 0 && !rozne(przed, shaWszystkich()).length, rozne(przed, shaWszystkich()).join(", "));

console.log(`\nNowy sezon — tester: ${ok} OK, ${zle} BŁĘDÓW${process.argv.includes("--zostaw") ? ` (katalog: ${TMP})` : ""}`);
if (!process.argv.includes("--zostaw")) rmSync(TMP, { recursive: true, force: true });
process.exit(zle ? 1 : 0);
