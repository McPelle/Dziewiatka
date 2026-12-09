// PROGRAM NOWEGO SEZONU — 2027/28 i każdy kolejny sezon (zawsze parametr --sezon RRRR/RR).
// README: scripts/nowy-sezon/README.md · tester: scripts/nowy-sezon/tester.ts
// Wspólna biblioteka (źródła, konfiguracja sezonów, edycja plików lig, kopie, walidacja): scripts/aktualizacja-swiata/
//
//   analiza     — awanse, spadki, baraże wszystkich szczebli (Ekstraklasa → klasa C, 16 województw), nowe i wycofane
//                 drużyny, grupy III ligi, nazwy lig ze sponsorem, przepisy, puchary UEFA + pakiety danych nowych klubów;
//                 domyślnie NA SUCHO, --zastosuj = kopia zapasowa → zmiany potwierdzone → walidacja i testy
//   kompletnosc — pakiet danych nowych klubów (herb, stroje 3+3, stadion OSM, kadra, sztab, adres, rok założenia, …)
//   historia    — co program zrobił w sezonie: raporty, kopie, zastosowania
//   nowe-kluby  — #1160: fikcyjne kluby z prawdziwych miejscowości (pula OSM/TERYT, boiska OSM, częstość z list ZPN, podgląd)
//   + wspólne: konfig, kopie, cofnij, walidacja, zrodla
import { siecPrzezPosrednika, start, polecenieWspolne, POMOC_WSPOLNA } from "../aktualizacja-swiata/rdzen/start";
siecPrzezPosrednika();
import { existsSync, readdirSync } from "fs";
import { join } from "path";
import { WYJ_SEZONU, WYJ } from "../aktualizacja-swiata/rdzen/sciezki";

const P = "npx tsx scripts/nowy-sezon/index.ts";

async function main(): Promise<number> {
  const s = start("nowy-sezon", __dirname);
  if (typeof s === "number") return s;
  const { a, zastosuj, sezonArg } = s;
  if (["analiza", "kompletnosc", "konfig", "historia", "cofnij", "nowe-kluby"].includes(a.polecenie) && !sezonArg) {
    console.error(`„${a.polecenie}” wymaga --sezon RRRR/RR — sezonu, DO którego przechodzimy (np. --sezon 2027/28).`);
    return 2;
  }
  const wsp = await polecenieWspolne(s);
  if (wsp !== undefined) return wsp;

  switch (a.polecenie) {
    case "analiza": {
      const { polecenieSezon } = await import("../aktualizacja-swiata/tryby/sezon");
      return polecenieSezon({ sezon: sezonArg!, zastosuj, woj: a.lista("woj"), szczeble: a.lista("szczeble"), bezSieci: a.flaga("bez-sieci"), jednoZrodlo: a.flaga("jedno-zrodlo"), pakiety: !a.flaga("bez-pakietow"), limitPakietow: Number(a.wartosc("limit-pakietow") ?? 25), pelneTesty: a.flaga("pelne-testy"), regioKatalog: a.wartosc("regio-katalog") });
    }
    case "kompletnosc": {
      const { polecenieKompletnosc } = await import("../aktualizacja-swiata/tryby/kompletnosc");
      return polecenieKompletnosc({ kluby: a.lista("kluby") ?? [], plik: a.wartosc("plik"), zastosuj, bezSieci: a.flaga("bez-sieci") });
    }
    case "nowe-kluby": {
      const pod = a.pozycyjne?.[0] ?? "";
      if (!["pula", "czestosc", "podglad"].includes(pod)) { console.error("nowe-kluby pula|czestosc|podglad — patrz pomoc"); return 2; }
      const { polecenieNoweKluby } = await import("../aktualizacja-swiata/tryby/noweKluby");
      return polecenieNoweKluby({ polecenie: pod as "pula", woj: a.lista("woj"), zastosuj: zastosuj && pod !== "podglad", bezSieci: a.flaga("bez-sieci"), limitBoisk: Number(a.wartosc("limit-boisk") ?? 40), ile: Number(a.wartosc("ile") ?? 3), sezon: sezonArg! });
    }
    case "historia": {
      const { listaKopii } = await import("../aktualizacja-swiata/rdzen/kopia");
      const { normSezon } = await import("../aktualizacja-swiata/rdzen/konfigSezonu");
      const sez = normSezon(sezonArg!);
      const kr = join(WYJ_SEZONU(sez), "raporty");
      console.log(`Historia sezonu ${sez} (${WYJ_SEZONU(sez)}):`);
      console.log(" raporty:", existsSync(kr) ? readdirSync(kr).filter((f) => f.endsWith(".md")).sort().join(", ") || "—" : "—");
      for (const m of listaKopii(sez)) console.log(` kopia ${m.znacznik}${m.cofnieta ? " (wycofana " + m.cofnieta + ")" : ""}: ${m.polecenie} → ${m.pliki.map((p) => p.rel).join(", ")}`);
      const inne = existsSync(WYJ()) ? readdirSync(WYJ()).filter((f) => /^\d{4}-\d\d$/.test(f)).sort() : [];
      console.log(` sezony z historią: ${inne.join(", ") || "—"}`);
      return 0;
    }
    default:
      console.log(`PROGRAM NOWEGO SEZONU — awanse, spadki, baraże, nowe ligi i kluby (pełne dane). README: scripts/nowy-sezon/README.md
Sezon ZAWSZE parametrem: --sezon RRRR/RR = sezon, do którego przechodzimy (np. 2027/28 po zakończeniu 2026/27).

  ${P} konfig --sezon 2027/28                    # szablon z poprzedniego sezonu + lista do potwierdzenia (okna, sponsorzy, grupy, przepisy, kalendarz)
  ${P} analiza --sezon 2027/28 [--woj opolskie,śląskie] [--szczeble E,1L,2L,3L,IV,V,OKR,A,B,C] [--bez-pakietow] [--limit-pakietow 25]
        [--regio-katalog <katalog>] [--jedno-zrodlo] [--zastosuj] [--pelne-testy]
  ${P} kompletnosc --sezon 2027/28 [--kluby "Klub A,Klub B"] [--plik nowe_kluby.json] [--zastosuj]
  ${P} historia --sezon 2027/28
  ${P} nowe-kluby pula --sezon 2027/28 [--woj opolskie,…] [--limit-boisk 40] [--zastosuj]   # prawdziwe miejscowości bez klubu + boiska OSM
  ${P} nowe-kluby czestosc --sezon 2027/28 [--woj …] [--zastosuj]                           # nowe/wycofane na grupę najniższej klasy (raporty analiza)
  ${P} nowe-kluby podglad --sezon 2027/28 [--woj …] [--ile 3]                               # NA SUCHO: silnik zakłada kluby z puli, herby SVG
${POMOC_WSPOLNA(P)}
Tester: npx tsx scripts/nowy-sezon/tester.ts`);
      return a.polecenie && a.polecenie !== "pomoc" ? 2 : 0;
  }
}

main().then((k) => process.exit(k), (e) => { console.error(e); process.exit(1); });
