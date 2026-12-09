// TESTER PROGRAMU TRANSFERÓW I ROSZAD — bez sieci, na syntetycznych migawkach i KOPII danych gry w katalogu tymczasowym
// (główne drzewo tylko do odczytu). Uruchom: npx tsx scripts/transfery-roszady/tester.ts [--zostaw]
//
//  T01 okres scalenia z konfiguracji sezonu (lato/zima, okno otwarte/zamknięte) — bez dat na sztywno
//  T02 kolejne sezony: szablony 2027/28 → 2028/29 → 2029/30 łańcuchowo (daty, id źródeł, rocznik młodzieżowca, lista do potwierdzenia)
//  T03 pewność: 2 źródła = potwierdzona, 1 = jedno źródło, różne kluby = sprzeczna, „czarny” 90minut = przymiarka
//  T04 domyślnie stosujemy tylko potwierdzone; --jedno-zrodlo dopuszcza jedno źródło
//  T05 powrót z wypożyczenia + sprzedaż w tym samym oknie → stan końcowy = nowy klub
//  T06 przepisy PZPN: ruch ogłoszony po zamknięciu okna → ostrzeżenie; FIFA RSTP art. 10: > 6 wypożyczeń z zagranicy → wstrzymane
//  T07 trener (2 źródła) → zmiana trenera; sztab (asystent) → dane/<sezon>/sztaby.json
//  T08 zastosowanie na kopii: pełna kadra → przyjście wstrzymane (limit kadr), numer bez kolizji, walidacja bez NOWYCH błędów
//  T09 rollback: cofnij przywraca pliki bit w bit (SHA-1)
//  T10 CLI: „scal” odmawia przy otwartym oknie (kod 3), po zamknięciu robi raport na sucho, --zastosuj + cofnij per sezon
import { spawnSync } from "child_process";
import { createHash } from "crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join, resolve } from "path";
import { ustawGre, ustawWyjscie, ustawSezon, KORZEN_REPO, KATALOG_PROGRAMU, WYJ_SEZONU } from "../aktualizacja-swiata/rdzen/sciezki";
import { konfigSezonu } from "../aktualizacja-swiata/rdzen/konfigSezonu";
import { okresScalenia } from "../aktualizacja-swiata/rdzen/okresScalenia";
import { planZmian, zastosujZmiany } from "../aktualizacja-swiata/tryby/transfery";
import { czytajRostery, czytajTrenerow } from "../aktualizacja-swiata/rdzen/dane";
import { walidujCentralne, porownajWalidacje } from "../aktualizacja-swiata/rdzen/walidacja";
import { zrobKopie, domknijKopie, cofnij } from "../aktualizacja-swiata/rdzen/kopia";
import type { FaktTransferu, FaktTrenera, Migawka, Zmiana } from "../aktualizacja-swiata/rdzen/typy";

const TMP = mkdtempSync(join(tmpdir(), "transfery-roszady-test-"));
const GRA = join(TMP, "gra"), WYJ = join(TMP, "wyniki"), KONF = join(TMP, "konfig"), RECZ = join(TMP, "reczne");
for (const rel of ["assets/rostery-pelne.json", "src/data/kluby.ts", "src/data/trenerzy.ts"]) { mkdirSync(join(GRA, rel, ".."), { recursive: true }); cpSync(join(KORZEN_REPO, rel), join(GRA, rel)); }
cpSync(join(KATALOG_PROGRAMU, "konfig", "sezony"), KONF, { recursive: true });
mkdirSync(RECZ, { recursive: true });
process.env.DZ_KONFIG_SEZONOW = KONF; process.env.DZ_RECZNE = RECZ;
ustawGre(GRA); ustawWyjscie(WYJ); ustawSezon("2026/27");

let ok = 0, zle = 0;
const T = (id: string, nazwa: string, warunek: boolean, szczegol = "") => { if (warunek) ok++; else zle++; console.log(`${warunek ? "✓" : "✗"} ${id} ${nazwa}${szczegol ? " — " + szczegol : ""}`); };
const sha = (p: string) => createHash("sha1").update(readFileSync(p)).digest("hex");

// ── T01 / T02 konfiguracja i okresy ──
const k26 = konfigSezonu("2026/27");
const lato = okresScalenia("2026/27", "lato", "2026-09-20"), zima = okresScalenia("2026/27", "zima", "2027-03-01"), zimaOtw = okresScalenia("2026/27", undefined, "2027-02-10");
T("T01", "okres lata kończy się z końcem okna letniego z konfiguracji", lato.do === k26.okna.zawodowe.lato[1] && lato.zamkniete, `${lato.od} … ${lato.do}`);
T("T01", "okres zimy zaczyna się dzień po oknie letnim", zima.od > k26.okna.zawodowe.lato[1] && zima.do === k26.okna.zawodowe.zima[1] && zima.zamkniete, `${zima.od} … ${zima.do}`);
T("T01", "w trakcie okna zimowego: zima otwarta, domyślnie scalane ostatnie zamknięte (lato)", !okresScalenia("2026/27", "zima", "2027-02-10").zamkniete && zimaOtw.okno === "lato");
const k29 = konfigSezonu("2029/30");
const k28 = konfigSezonu("2028/29"), k27 = konfigSezonu("2027/28");
T("T02", "szablony łańcuchowo 2027/28 → 2028/29 → 2029/30", k27.status.zSzablonu === "2026/27" && k28.status.zSzablonu === "2027/28" && k29.status.zSzablonu === "2028/29", [k27, k28, k29].map((k) => `${k.sezon}←${k.status.zSzablonu}`).join(", "));
T("T02", "daty i identyfikatory przesunięte o rok na sezon", k29.okna.zawodowe.lato[0].startsWith("2029-") && k29.zrodla.id90 === k26.zrodla.id90 + 3 && k29.zrodla.rokTM === 2029 && k29.przepisy.mlodziezowiec.rocznikOd === k26.przepisy.mlodziezowiec.rocznikOd + 3);
T("T02", "nowy sezon ma listę do potwierdzenia (okna, sponsorzy, przepisy)", ["okna", "ligi.nazwy", "przepisy.mlodziezowiec"].every((p) => k29.status.doPotwierdzenia.some((x) => x.startsWith(p))) && !k29.status.potwierdzone.length);
const z29 = okresScalenia("2029/30", "lato", "2029-12-01");
T("T02", "okres scalenia lata 2029/30 zaczyna się po zimie 2028/29", z29.od > k28.okna.zawodowe.zima[1] && z29.od < k29.okna.zawodowe.lato[0] && !z29.oknoPewne);

// ── syntetyczne migawki ──
const f = (typ: "przyjscie" | "odejscie", klub: string, osoba: string, inny: string, rodzaj: FaktTransferu["rodzaj"], zrodlo: "90minut" | "transfermarkt", pewny = true, dane?: FaktTransferu["dane"]): FaktTransferu =>
  ({ typ, klub, osoba, inny, rodzaj, pewny, okno: "lato", zrodlo, url: `test://${zrodlo}`, dane });
const oba = (...a: Parameters<typeof f>) => [f(...a), f(a[0], a[1], a[2], a[3], a[4], "transfermarkt", a[6], a[7])].map((x, i) => (i === 0 ? { ...x, zrodlo: "90minut" as const, url: "test://90minut" } : x));
const r0 = czytajRostery();
const kluby = Object.keys(r0);
const lisLech = r0["Lech Poznań"].find((w) => w[1] === "Lis")!;
const crac = r0["Cracovia"][0];
const transfery1: FaktTransferu[] = [
  ...oba("przyjscie", "Lech Poznań", "Jan Testowy", "Celtic FC", "transfer", "90minut"),                                         // T03 potwierdzona
  f("odejscie", "Lech Poznań", `${lisLech[0]} ${lisLech[1]}`, "Fenerbahce", "transfer", "transfermarkt"),                        // T03 jedno źródło
  f("przyjscie", "Lech Poznań", "Piotr Sprzeczny", "Odra Opole", "transfer", "90minut"), f("przyjscie", "Legia Warszawa", "Piotr Sprzeczny", "Odra Opole", "transfer", "transfermarkt"), // sprzeczna
  f("przyjscie", "Lech Poznań", "Adam Plotkowy", "Zagłębie Sosnowiec", "transfer", "90minut", false),                            // przymiarka
  ...oba("przyjscie", "Cracovia", `${crac[0]} ${crac[1]}`, "Stal Rzeszów", "powrot", "90minut"),                                 // T05 powrót…
  ...oba("odejscie", "Cracovia", `${crac[0]} ${crac[1]}`, "Wisła Płock", "transfer", "90minut"),                                 // …i sprzedaż
  ...oba("przyjscie", "Cracovia", "Nowy Pierwszy", "Arka Gdynia II", "transfer", "90minut"),                                     // T08 pełna kadra
  ...oba("przyjscie", "Cracovia", "Nowy Drugi", "Arka Gdynia II", "transfer", "90minut"),
  ...Array.from({ length: 7 }, (_, i) => oba("przyjscie", "Ruch Chorzów", `Wypożyczony Numer${"ABCDEFG"[i]}`, "Udinese", "wypozyczenie", "90minut", true, { wiek: 25, krajKlubu: "Włochy" })).flat(), // T06 FIFA
];
const trenerzy1: FaktTrenera[] = [
  { klub: "Cracovia", trener: "Adam Trenerski", od: "2026-07-05", zrodlo: "90minut", url: "test://90minut" },
  { klub: "Cracovia", trener: "Adam Trenerski", od: "2026-07-05", zrodlo: "transfermarkt", url: "test://tm" },
  { klub: "Cracovia", trener: "Bogdan Asystencki", rola: "asystent", zrodlo: "transfermarkt", url: "test://tm" },
];
const kadry1 = [{ klub: "Lech Poznań", zawodnicy: [{ pelne: "Jan Testowy", numer: lisLech[4] === 1 ? 33 : 1, pozS: "ŚO" }], zrodlo: "transfermarkt" as const, url: "test://tm" }];
const zrodla = [{ nazwa: "90minut.pl", host: "x", stan: "dziala" as const, uwagi: "" }, { nazwa: "Transfermarkt", host: "x", stan: "dziala" as const, uwagi: "" }];
const objete = kluby;
const m1: Migawka = { data: "2026-07-10", czas: "", sezon: "2026/27", kluby: objete, zrodla, transfery: transfery1, trenerzy: trenerzy1, kadry: kadry1 };
const m2: Migawka = { ...m1, data: "2026-10-15", transfery: [...transfery1, ...oba("przyjscie", "Hutnik Kraków", "Kamil Późny", "Garbarnia Kraków", "transfer", "90minut")] };
const kat = join(WYJ_SEZONU(), "migawki");
mkdirSync(kat, { recursive: true });
writeFileSync(join(kat, "2026-07-10.json"), JSON.stringify(m1)); writeFileSync(join(kat, "2026-10-15.json"), JSON.stringify(m2));

const op = (x: Partial<Parameters<typeof planZmian>[0]> = {}) => ({ sezon: "2026/27", zastosuj: false, jednoZrodlo: false, bezSieci: true, bezKadr: false, bezSztabow: false, wszystkie: false, pelneTesty: false, do: "2026-10-31", ...x });
const { zmiany } = planZmian(op(), [m1, m2]);
const po = (osoba: string) => zmiany.find((z) => z.osoba === osoba);
T("T03", "dwa źródła → potwierdzona (Jan Testowy → Lech)", po("Jan Testowy")?.pewnosc === "potwierdzona" && po("Jan Testowy")?.rodzaj === "dodaj-zawodnika");
T("T03", "jedno źródło → jedno-zrodlo", po(`${lisLech[0]} ${lisLech[1]}`)?.pewnosc === "jedno-zrodlo");
T("T03", "różne kluby w źródłach → sprzeczna", po("Piotr Sprzeczny")?.pewnosc === "sprzeczna");
T("T03", "„czarny” wpis 90minut → przymiarka", po("Adam Plotkowy")?.pewnosc === "przymiarka");
T("T04", "domyślnie stosowane tylko potwierdzone", zmiany.filter((z) => z.stosowana).every((z) => z.pewnosc === "potwierdzona") && !po(`${lisLech[0]} ${lisLech[1]}`)?.stosowana);
const { zmiany: zJ } = planZmian(op({ jednoZrodlo: true }), [m1, m2]);
T("T04", "--jedno-zrodlo dopuszcza jedno źródło, nigdy sprzeczne/przymiarki", !!zJ.find((z) => z.osoba === `${lisLech[0]} ${lisLech[1]}`)?.stosowana && !zJ.find((z) => z.osoba === "Piotr Sprzeczny")?.stosowana && !zJ.find((z) => z.osoba === "Adam Plotkowy")?.stosowana);
const madej = po(`${crac[0]} ${crac[1]}`);
T("T05", "powrót z wypożyczenia + sprzedaż w tym samym oknie → Wisła Płock", madej?.klub === "Wisła Płock" && madej?.rodzaj === "przenies-zawodnika", madej?.opis);
const pozny = po("Kamil Późny");
T("T06", "PZPN: ogłoszony po zamknięciu okna → ostrzeżenie przepisów", !!pozny?.przepisy?.some((p) => /po zamknięciu okna/.test(p)), pozny?.przepisy?.join("; "));
const wyp = zmiany.filter((z) => z.klub === "Ruch Chorzów" && z.osoba?.startsWith("Wypożyczony"));
T("T06", "FIFA RSTP art. 10: 7 wypożyczeń z zagranicy > 6 → wszystkie wstrzymane", wyp.length === 7 && wyp.every((z) => !z.stosowana && z.przepisy?.some((p) => /limit FIFA/.test(p))));
const tr = zmiany.find((z) => z.rodzaj === "trener" && z.klub === "Cracovia");
T("T07", "nowy trener z 2 źródeł → potwierdzona zmiana trenera", tr?.pewnosc === "potwierdzona" && !!tr?.stosowana);
const sztaby = JSON.parse(readFileSync(join(WYJ_SEZONU(), "sztaby.json"), "utf8"));
T("T07", "sztab (asystent) zapisany w dane/<sezon>/sztaby.json", JSON.stringify(sztaby.kluby?.Cracovia ?? []).includes("Asystencki"));

// ── T08 / T09 zastosowanie na kopii + rollback ──
const pliki = ["assets/rostery-pelne.json", "src/data/trenerzy.ts"];
const shaPrzed = pliki.map((p) => sha(join(GRA, p)));
const { zmiany: doZast } = planZmian(op({ do: "2026-09-08" }), [m1]);
const walPrzed = walidujCentralne("2026/27");
const kopia = zrobKopie(pliki, "tester");
const wynik = zastosujZmiany(doZast, m1);
domknijKopie(kopia);
const r1 = czytajRostery();
const walNowe = porownajWalidacje(walPrzed, walidujCentralne("2026/27")).filter((w) => w.startsWith("NOWE"));
T("T08", "zastosowano zmiany potwierdzone", wynik.zastosowane >= 3, `zastosowano ${wynik.zastosowane}`);
T("T08", "Jan Testowy w Lechu, numer bez kolizji", !!r1["Lech Poznań"].find((w) => w[1] === "Testowy") && new Set(r1["Lech Poznań"].map((w) => w[4]).filter(Boolean)).size === r1["Lech Poznań"].map((w) => w[4]).filter(Boolean).length);
T("T08", "pełna kadra Cracovii → przyjście ponad limit WSTRZYMANE", wynik.pominiete.some((p) => /WSTRZYMANE/.test(p)) && r1["Cracovia"].length <= r0["Cracovia"].length, wynik.pominiete.filter((p) => /WSTRZYMANE/.test(p)).join("; "));
T("T08", "zawodnik przeniesiony do Wisły Płock, nie ma go w Cracovii", !!r1["Wisła Płock"].find((w) => w[1] === crac[1]) && !r1["Cracovia"].find((w) => w[1] === crac[1] && w[0] === crac[0]));
T("T08", "trener Cracovii zmieniony w trenerzy.ts", czytajTrenerow()["Cracovia"]?.nazwisko === "Trenerski");
T("T08", "walidacja po zmianach: brak NOWYCH błędów", !walNowe.length, walNowe.join("; "));
const c = cofnij(kopia.znacznik, false, "2026/27");
T("T09", "cofnij przywraca oba pliki bit w bit", pliki.every((p, i) => sha(join(GRA, p)) === shaPrzed[i]) && c.przywrocone.length === 2);

// ── T10 CLI end-to-end ──
const cli = (...arg: string[]) => spawnSync("npx", ["tsx", resolve(__dirname, "index.ts"), ...arg, "--gra", GRA, "--wyjscie", WYJ, "--bez-sieci"], { cwd: KORZEN_REPO, encoding: "utf8", env: { ...process.env, DZ_KONFIG_SEZONOW: KONF, DZ_RECZNE: RECZ } });
const otw = cli("scal", "--sezon", "2026/27", "--okno", "lato", "--dzis", "2026-08-01");
T("T10", "scal przy otwartym oknie → odmowa (kod 3)", otw.status === 3, (otw.stderr || "").split("\n").filter((l) => /otwarte/.test(l))[0]?.slice(0, 120));
const sucho = cli("scal", "--sezon", "2026/27", "--okno", "lato", "--dzis", "2026-09-20");
const raporty = existsSync(join(WYJ, "2026-27", "raporty")) ? readdirSync(join(WYJ, "2026-27", "raporty")) : [];
T("T10", "scal po zamknięciu okna → raport różnic MD + JSON na sucho, dane gry bez zmian", sucho.status === 0 && raporty.some((f) => f.endsWith(".md")) && raporty.some((f) => f.endsWith(".json")) && pliki.every((p, i) => sha(join(GRA, p)) === shaPrzed[i]), `kod ${sucho.status}`);
const zast = cli("scal", "--sezon", "2026/27", "--okno", "lato", "--dzis", "2026-09-20", "--zastosuj");
const zmienione = pliki.some((p, i) => sha(join(GRA, p)) !== shaPrzed[i]);
const cof = cli("cofnij", "--sezon", "2026/27");
T("T10", "scal --zastosuj zmienia dane kopii, cofnij --sezon przywraca", zmienione && cof.status === 0 && pliki.every((p, i) => sha(join(GRA, p)) === shaPrzed[i]), `zastosuj kod ${zast.status}, cofnij kod ${cof.status}`);
T("T10", "rejestr scaleń per sezon (dane/2026-27/scalenia.json)", existsSync(join(WYJ, "2026-27", "scalenia.json")) && JSON.parse(readFileSync(join(WYJ, "2026-27", "scalenia.json"), "utf8")).length === 2);

console.log(`\nTransfery i roszady — tester: ${ok} OK, ${zle} BŁĘDÓW${process.argv.includes("--zostaw") ? ` (katalog: ${TMP})` : ""}`);
if (!process.argv.includes("--zostaw")) rmSync(TMP, { recursive: true, force: true });
process.exit(zle ? 1 : 0);
void (null as unknown as Zmiana);
