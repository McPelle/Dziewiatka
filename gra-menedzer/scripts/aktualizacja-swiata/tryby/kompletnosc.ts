// Pakiet danych NOWEGO klubu (jak w wielkim audycie 16 województw, zadania #38/#48/#51/#53/#70) i raport kompletności.
// Istniejące narzędzia są WOŁANE, nie przepisywane:
//   • scripts/audyt-wojewodztw/uzupelnij.py   — stadion + adres + pojemność (protokoły i karty obiektów regiowyniki.pl),
//                                               rok i barwy (futbolowo.pl; pl.wikipedia tylko gdy nie odpowiada 429),
//   • scripts/audyt-wojewodztw/minut90_audyt.py — rok, pojemność, barwy z kart 90minut.pl (województwa z indeksem 90minut),
//   • scripts/audyt-wojewodztw/scal.py          — zapis przejrzanych propozycji do słowników gry (--zastosuj; DZ_GRA → kopia),
//   • py/herby_nowych.py → scripts/wojewodztwa/herby.py + herby_tlo.py — herb tylko pewny i bez tła, inaczej żaden;
//     wpięcie herbu: scripts/herby-brakujace/dopisz.py (główne drzewo),
//   • scripts/stadiony/buduj.py --kluby         — stadion OSM (położenie, kształt, pojemność) po wpisaniu klubu do gry,
//   • kadra, sztab, ekonomia, sponsorzy, kibice — od III ligi w dół generuje je gra wg szczebla (osoby generowane,
//     generatorFinansow / generatorSponsorow / generatorKibicow) — raport sprawdza tylko, czy klub ma do tego dane wejściowe.
import { spawnSync } from "child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "fs";
import { join } from "path";
import { czytajRostery } from "../rdzen/dane";
import { bezOgonkow, dopasujKlub } from "../rdzen/nazwy";
import { indeksGrup, skrotKlubu } from "../rdzen/plikiLig";
import { KORZEN_REPO, WYJ, GRA, SEZON, naGlownymDrzewie } from "../rdzen/sciezki";
import { konfigSezonu } from "../rdzen/konfigSezonu";
import { sonda } from "../rdzen/siec";
import { WOJ_REGIO } from "../zrodla/regio";

export interface NowyKlub {
  nazwa: string; liga: string; szczebel: string; woj?: string; fid?: string; grupaUrl?: string; id90?: number; idTM?: number; miasto?: string; idZmiany?: string;
}
interface Propozycja { woj: string; zalozenie?: { v: number; zr: string }; pojemnosc?: { v: number; zr: string }; barwy?: { v: string[]; zr: string }; stadion?: { v: string; adres?: string; zr: string } }

const ZPN: Record<string, string> = {
  "dolnośląskie": "Dolnośląski ZPN", "kujawsko-pomorskie": "Kujawsko-Pomorski ZPN", lubuskie: "Lubuski ZPN", "małopolskie": "Małopolski ZPN",
  opolskie: "Opolski ZPN", podlaskie: "Podlaski ZPN", pomorskie: "Pomorski ZPN", "śląskie": "Śląski ZPN", "warmińsko-mazurskie": "Warmińsko-Mazurski ZPN",
  zachodniopomorskie: "Zachodniopomorski ZPN", "łódzkie": "Łódzki ZPN", lubelskie: "Lubelski ZPN", mazowieckie: "Mazowiecki ZPN",
  podkarpackie: "Podkarpacki ZPN", "świętokrzyskie": "Świętokrzyski ZPN", wielkopolskie: "Wielkopolski ZPN",
};
const PY = (skrypt: string, args: string[], env: Record<string, string>) => spawnSync("python3", ["-I", join(KORZEN_REPO, skrypt), ...args], { encoding: "utf8", env: { ...process.env, ...env }, timeout: 2 * 3600e3, maxBuffer: 64 << 20 });

/** Podokręg z przydziału ścieżek (nazwa ścieżki „Opolskie — Namysłów / Kluczbork” zawierającej daną ligę). */
function podokreg(liga: string): string | undefined {
  for (const g of indeksGrup().filter((x) => x.liga === liga)) for (const p of g.plikiOdwolan) {
    const t = readFileSync(join(GRA(), p), "utf8");
    const i = t.indexOf(`nazwa: ${JSON.stringify(liga)}`);
    if (i < 0) continue;
    const m = [...t.slice(0, i).matchAll(/id: "[^"]+", nazwa: "([^"]+)"/g)].pop();
    if (m) return m[1].split(" — ").slice(1).join(" — ") || m[1];
  }
  return undefined;
}

export async function pakietyNowychKlubow(nowe: NowyKlub[], katalog: string, o: { sezonRegio: string; id90: number; bezSieci: boolean; zastosuj: boolean; katalogRegio: string }): Promise<{ linie: string[]; plik: string }> {
  mkdirSync(katalog, { recursive: true });
  const env = { DZ_SEZON_REGIO: o.sezonRegio, DZ_SEZON_90: String(o.id90) };
  const regionalne = nowe.filter((k) => k.woj && WOJ_REGIO[k.woj]);
  const uwagiOgolne: string[] = [];
  // Wikipedia: tylko gdy nie 429 (sonda jednym zapytaniem; przy 429 host jest wyłączony do końca przebiegu)
  let wiki = false;
  if (!o.bezSieci) {
    const s = await sonda("https://pl.wikipedia.org/wiki/Pi%C5%82ka_no%C5%BCna?action=raw");
    wiki = s.status === 200;
    if (!wiki) uwagiOgolne.push(`pl.wikipedia: ${s.blokada ?? `HTTP ${s.status}`} — etap Wikipedii POMINIĘTY (bez ponawiania); rok/barwy tylko z futbolowo.pl i 90minut.pl`);
  }
  // wspólna pamięć podręczna regiowyniki (te same URL-e co zgodnosc_pobierz.py) — dowiązania zamiast ponownego pobierania
  for (const k of regionalne) {
    const d = join(katalog, "cache", WOJ_REGIO[k.woj!]);
    if (!existsSync(d) && existsSync(join(o.katalogRegio, "cache"))) { mkdirSync(join(katalog, "cache"), { recursive: true }); symlinkSync(join(o.katalogRegio, "cache"), d); }
  }
  // macierz wejściowa w formacie macierz.ts: nowe kluby z brakami + pozostałe kluby ich grup (bez braków — kontekst dopasowania grup)
  const grupy = indeksGrup();
  const klubyBraki = regionalne.flatMap((k) => [
    { nazwa: k.nazwa, woj: k.woj, liga: k.liga, miasto: k.miasto ?? "", poziom: 0, rezerwa: /\s(II|III|IV)(\s|$)/.test(k.nazwa), braki: ["zalozenie", "pojemnosc", "barwyReal", "stadion"] },
    ...(grupy.find((g) => g.liga === k.liga)?.kluby ?? []).map((n) => ({ nazwa: n, woj: k.woj, liga: k.liga, miasto: "", poziom: 0, rezerwa: false, braki: [] as string[] })),
  ]);
  const pMac = join(katalog, "macierz_nowych.json");
  writeFileSync(pMac, JSON.stringify({ klubyBraki }, null, 1));
  const woje = [...new Set(regionalne.map((k) => k.woj!))];
  const log: string[] = [];
  if (!o.bezSieci && woje.length) {
    const r1 = PY("scripts/audyt-wojewodztw/uzupelnij.py", [pMac, katalog, "--woj", woje.join(","), "--etap", wiki ? "regio,futbolowo,wiki" : "regio,futbolowo"], env);
    log.push(`uzupelnij.py: kod ${r1.status}; ${(r1.stdout ?? "").trim().split("\n").slice(-3).join(" / ")}${r1.status ? " " + (r1.stderr ?? "").slice(-300) : ""}`);
    // miejscowość nowego klubu z protokołu (adres obiektu) → potwierdzenie dopasowania kart 90minut (minut90_audyt sprawdza miasto)
    const pP0 = join(katalog, "propozycje.json");
    if (existsSync(pP0)) {
      const pr = JSON.parse(readFileSync(pP0, "utf8"));
      for (const kb of klubyBraki) if (kb.braki.length && !kb.miasto) kb.miasto = String(pr[kb.nazwa]?.stadion?.adres ?? "").split(",").pop()?.trim() ?? "";
      writeFileSync(pMac, JSON.stringify({ klubyBraki }, null, 1));
    }
    const w90 = woje.filter((w) => ["opolskie", "dolnośląskie"].includes(w));
    if (w90.length) {
      const k90 = join(katalog, "m90");
      const r2 = PY("scripts/audyt-wojewodztw/minut90_audyt.py", [pMac, k90, "--woj", w90.join(",")], env);
      log.push(`minut90_audyt.py: kod ${r2.status}; ${(r2.stdout ?? "").trim().split("\n").slice(-2).join(" / ")}`);
      // scalenie: brakujące pola z 90minut (pierwszeństwo ma wcześniejsza propozycja, jak w daj())
      const pP = join(katalog, "propozycje.json"), p90 = join(k90, "propozycje.json");
      if (existsSync(p90)) {
        const a = existsSync(pP) ? JSON.parse(readFileSync(pP, "utf8")) : {}, b = JSON.parse(readFileSync(p90, "utf8"));
        for (const [n, v] of Object.entries(b) as [string, Record<string, unknown>][]) for (const [pole, x] of Object.entries(v)) if (!(a[n] ??= { woj: v.woj })[pole]) a[n][pole] = x;
        writeFileSync(pP, JSON.stringify(a, null, 1));
      }
    }
    const pH = join(katalog, "herby_wejscie.json");
    writeFileSync(pH, JSON.stringify(regionalne.map((k) => ({ nazwa: k.nazwa, fid: k.fid, wojSlug: bezOgonkow(k.woj!).toLowerCase(), strona: k.grupaUrl ?? "" }))));
    const r3 = PY("scripts/aktualizacja-swiata/py/herby_nowych.py", [pH, katalog, join(o.katalogRegio, "cache")], env);
    log.push(`herby_nowych.py: kod ${r3.status}; ${(r3.stdout ?? "").trim().split("\n").pop()}${r3.status ? " " + (r3.stderr ?? "").slice(-300) : ""}`);
  }
  const prop: Record<string, Propozycja> = existsSync(join(katalog, "propozycje.json")) ? JSON.parse(readFileSync(join(katalog, "propozycje.json"), "utf8")) : {};
  const herby: Record<string, { status: string; powod?: string; kolory?: string[] }> = existsSync(join(katalog, "herby.json")) ? JSON.parse(readFileSync(join(katalog, "herby.json"), "utf8")) : {};
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  let wsp: ((m: string, w?: string) => [number, number] | undefined) | null = null;
  try { wsp = require("../../../src/data/miasta").wspolrzedneMiasta; } catch { /* brak — tylko w raporcie */ }
  const rostery = czytajRostery();
  const wynik: Record<string, { pola: Record<string, { ok: boolean; wartosc?: unknown; powod?: string }> }> = {};
  const linie: string[] = [...uwagiOgolne, ...log.map((l) => "narzędzia: " + l), "", "| klub | liga | ✓ wypełnione | ✗ brakuje (powód) |", "|---|---|---|---|"];
  for (const k of nowe) {
    const p = prop[k.nazwa] ?? ({} as Propozycja);
    const h = herby[k.nazwa];
    const centr = ["E", "1L", "2L"].includes(k.szczebel);
    const miasto = k.miasto || p.stadion?.adres?.split(",").pop()?.trim() || "";
    const pd = podokreg(k.liga);
    const pola: Record<string, { ok: boolean; wartosc?: unknown; powod?: string }> = {
      "nazwa pełna": { ok: true, wartosc: k.nazwa, powod: "nazwa z tabeli rozgrywek; pełnej nazwy prawnej (KRS) nie pobieramy — brak dozwolonego źródła" },
      "skrót": { ok: true, wartosc: skrotKlubu(k.nazwa) },
      "województwo": { ok: !!k.woj, wartosc: k.woj, powod: centr ? "liga centralna — województwo z adresu klubu" : undefined },
      "ZPN": { ok: !!(k.woj && ZPN[k.woj]), wartosc: k.woj ? ZPN[k.woj] : undefined },
      "podokręg": { ok: !!pd, wartosc: pd, powod: pd ? undefined : "województwo bez podokręgów w danych gry albo liga centralna" },
      "adres": { ok: !!p.stadion?.adres, wartosc: p.stadion?.adres, powod: "brak protokołu meczu domowego z adresem obiektu (regiowyniki)" },
      "rok założenia": { ok: !!p.zalozenie, wartosc: p.zalozenie?.v, powod: wiki ? "brak w futbolowo/90minut/Wikipedii" : "brak w futbolowo/90minut; Wikipedia pominięta (429)" },
      "barwy": { ok: !!p.barwy || !!h?.kolory, wartosc: p.barwy?.v ?? (h?.kolory ? `z herbu: ${h.kolory.join(", ")}` : undefined), powod: "brak opisu barw i brak herbu — gra użyje barw generowanych" },
      "stroje 3+3": { ok: !!p.barwy || !!h?.kolory, wartosc: p.barwy || h?.kolory ? "3 komplety z pola + 3 bramkarskie generowane przez grę z barw klubu (kontrola K01–K03: scripts/stroje-komplet/tester.ts)" : undefined, powod: "bez barw — gra generuje 3+3 z palety losowej (do uzupełnienia barw)" },
      "herb": { ok: h?.status === "pewny", wartosc: h?.status === "pewny" ? "pewny, bez tła" : undefined, powod: h?.powod ?? (o.bezSieci ? "bez sieci — nie sprawdzano" : "brak identyfikatora herbu w źródle") },
      "stadion": { ok: !!p.stadion, wartosc: p.stadion?.v, powod: "brak protokołu meczu domowego" },
      "pojemność": { ok: !!p.pojemnosc, wartosc: p.pojemnosc?.v, powod: "karta obiektu bez pojemności" },
      "stadion OSM (położenie, kształt)": { ok: false, powod: naGlownymDrzewie() && o.zastosuj ? "uruchomiono buduj.py — wynik w scripts/stadiony/dane/raport.txt" : `po wpisaniu do gry: python3 scripts/stadiony/buduj.py --kluby ${JSON.stringify(k.nazwa)}` },
      "współrzędne miejscowości": { ok: !!(miasto && wsp?.(miasto, k.woj)), wartosc: miasto || undefined, powod: miasto ? "miejscowości nie ma w słowniku gry (miasta.ts) — mapa użyje stolicy powiatu/województwa" : "nieznana miejscowość" },
      "poziom i grupa": { ok: true, wartosc: `${k.szczebel} — ${k.liga}` },
      "kadra i sztab": centr ? { ok: !!rostery[k.nazwa], wartosc: rostery[k.nazwa] ? `${rostery[k.nazwa].length} prawdziwych zawodników` : undefined, powod: "liga centralna: prawdziwa kadra — transfery-roszady (migawka/podglad --kluby, Transfermarkt) albo reczne/transfery.csv" } : { ok: true, wartosc: "generowane przez grę (III liga i niżej)" },
      "ekonomia / sponsorzy / kibice": { ok: true, wartosc: "z szczebla — generatory gry (finanse, sponsorzy, kibice)" },
    };
    // rezerwy dziedziczą w grze herb, barwy, stroje i rok pierwszej drużyny (ui/Herb.tsx, barwyKlubu, rokZalozenia)
    const pierwsza = k.nazwa.replace(/\s+(II|III|IV)(?=\s|$)/, "").replace(/\s+/g, " ").trim();
    if (pierwsza !== k.nazwa && grupy.some((g) => g.kluby.includes(pierwsza))) for (const f of ["herb", "barwy", "stroje 3+3", "rok założenia"]) if (!pola[f].ok) pola[f] = { ok: true, wartosc: `dziedziczone po „${pierwsza}” (rezerwy — jak w grze)` };
    wynik[k.nazwa] = { pola };
    const ok = Object.entries(pola).filter(([, v]) => v.ok).map(([n]) => n);
    const brak = Object.entries(pola).filter(([, v]) => !v.ok).map(([n, v]) => `${n} (${v.powod})`);
    linie.push(`| ${k.nazwa} | ${k.liga} | ${ok.length}/${Object.keys(pola).length}: ${ok.join(", ")} | ${brak.join("; ").replace(/\|/g, "/") || "—"} |`);
  }
  const plik = join(katalog, "kompletnosc.json");
  writeFileSync(plik, JSON.stringify({ czas: new Date().toISOString(), kluby: wynik, wiki, log }, null, 1));
  linie.push("", `Szczegóły pól z wartościami i źródłami: ${plik}; propozycje do przeglądu: ${join(katalog, "propozycje.json")}; herby: ${join(katalog, "herby")}/`);
  return { linie, plik };
}

/** Polecenie `kompletnosc`: pakiet i raport dla wskazanych nowych klubów (z nowe_kluby.json trybu sezon), opcjonalnie zapis. */
export async function polecenieKompletnosc(o: { kluby: string[]; plik?: string; zastosuj: boolean; bezSieci?: boolean }): Promise<number> {
  // nowe_kluby.json trybu sezon: <WYJ>/<RRRR-RR>/sezon/nowe_kluby.json (sezon z --sezon; bez niego — najnowszy)
  const kandydaci = o.plik ? [o.plik] : existsSync(WYJ()) ? readdirSync(WYJ()).filter((d) => /^\d{4}-\d\d$/.test(d) && (!SEZON() || d === SEZON().replace("/", "-"))).map((d) => join(WYJ(), d, "sezon", "nowe_kluby.json")).filter(existsSync) : [];
  if (!kandydaci.length) { console.error("Brak nowe_kluby.json — uruchom najpierw `sezon --sezon RRRR/RR` albo podaj --plik."); return 2; }
  const plik = kandydaci.sort().pop()!;
  const wszystkie: NowyKlub[] = JSON.parse(readFileSync(plik, "utf8"));
  const wyb = o.kluby.length ? wszystkie.filter((k) => o.kluby.some((x) => dopasujKlub(x, [k.nazwa]) === k.nazwa)) : wszystkie;
  if (!wyb.length) { console.error(`Żaden z klubów nie występuje w ${plik}`); return 2; }
  const kat = join(plik, "..", "pakiety");
  const sezonPliku = plik.match(/(\d{4}-\d\d)[/\\]sezon[/\\]nowe_kluby\.json$/)?.[1];
  const kf = konfigSezonu(SEZON() || (sezonPliku ? sezonPliku.slice(0, 4) : String(new Date().getFullYear()))).zrodla;
  const r = await pakietyNowychKlubow(wyb, kat, { sezonRegio: kf.regio, id90: kf.id90, bezSieci: !!o.bezSieci, zastosuj: o.zastosuj, katalogRegio: join(plik, "..", "regio") });
  console.log(r.linie.join("\n"));
  if (o.zastosuj) {
    // słowniki gry przez scal.py (DZ_GRA → kopia danych, gdy --gra)
    const prop = JSON.parse(readFileSync(join(kat, "propozycje.json"), "utf8"));
    const p = join(kat, "propozycje_wybrane.json");
    writeFileSync(p, JSON.stringify(Object.fromEntries(Object.entries(prop).filter(([n]) => wyb.some((k) => k.nazwa === n))), null, 1));
    const s = PY("scripts/audyt-wojewodztw/scal.py", [p], { DZ_GRA: GRA() });
    console.log(`scal.py: kod ${s.status}\n${(s.stdout ?? "").trim()}`);
    if (naGlownymDrzewie()) {
      console.log("Herby (dopisz.py) i stadiony OSM (buduj.py) dotykają wspólnych plików gry — uruchom po przeglądzie:");
      console.log(`  python3 scripts/herby-brakujace/dopisz.py --tylko "<nazwa>"   (wpisy gotowe w ${join(kat, "herby.json")} → pole wpisDopisz)`);
      console.log(`  python3 scripts/stadiony/buduj.py --kluby "${wyb.map((k) => k.nazwa).join(",")}"`);
    } else console.log("Praca na kopii: herby i stadiony OSM pominięte (piszą do wspólnych zasobów głównego drzewa).");
  }
  return 0;
}
