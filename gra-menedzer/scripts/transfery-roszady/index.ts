// PROGRAM TRANSFERÓW I ROSZAD — Ekstraklasa, I liga, II liga: zawodnicy, trenerzy i całe sztaby.
// README: scripts/transfery-roszady/README.md · tester: scripts/transfery-roszady/tester.ts
// Wspólna biblioteka (źródła, przepisy PZPN/FIFA, konfiguracja sezonów, kopie, walidacja): scripts/aktualizacja-swiata/
//
//   migawka   — codzienna migawka w trakcie okna (tylko odczyt źródeł) + raport różnic do poprzedniej migawki
//   roznice   — raport różnic wskazanego dnia (albo ostatni) / zestawienie różnic z okresu
//   scal      — po zamknięciu okna: scalenie faktów z całego okna → poprawka danych gry (domyślnie NA SUCHO; --zastosuj)
//   podglad   — dowolny okres (--od/--do), na sucho — „co by weszło, gdyby scalić dziś”
//   harmonogram — wypisuje instrukcję codziennych migawek (NIE tworzy zadania; włączenie dopiero po zgodzie gracza)
//   + wspólne: konfig, kopie, cofnij, walidacja, zrodla
import { siecPrzezPosrednika, start, polecenieWspolne, POMOC_WSPOLNA } from "../aktualizacja-swiata/rdzen/start";
siecPrzezPosrednika();
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import { ustawSezon, SEZON, WYJ_SEZONU } from "../aktualizacja-swiata/rdzen/sciezki";
import { sezonDaty } from "../aktualizacja-swiata/rdzen/konfigSezonu";

const P = "npx tsx scripts/transfery-roszady/index.ts";
const dzis = () => process.env.DZ_DZIS ?? new Date().toISOString().slice(0, 10);

async function main(): Promise<number> {
  const s = start("transfery-roszady", __dirname);
  if (typeof s === "number") return s;
  const { a, zastosuj, sezonArg } = s;
  if (!sezonArg) ustawSezon(sezonDaty(a.wartosc("do") ?? a.wartosc("dzis") ?? dzis()));
  const wsp = await polecenieWspolne(s);
  if (wsp !== undefined) return wsp;

  const { polecenieTransfery, zrobMigawke } = await import("../aktualizacja-swiata/tryby/transfery");
  const opcje = (od?: string, doD?: string, zast = zastosuj) => ({ sezon: SEZON(), od, do: doD, zastosuj: zast, jednoZrodlo: a.flaga("jedno-zrodlo"), bezSieci: a.flaga("bez-sieci"), kluby: a.lista("kluby"), bezKadr: a.flaga("bez-kadr"), bezSztabow: a.flaga("bez-sztabow"), wszystkie: a.flaga("wszystkie"), pelneTesty: a.flaga("pelne-testy") });

  switch (a.polecenie) {
    case "migawka": {
      const m = await zrobMigawke(opcje());
      const r = join(WYJ_SEZONU(), "roznice", `${m.data}.md`);
      console.log(`Migawka ${m.data} (sezon ${SEZON()}): ${m.transfery.length} faktów transferowych, ${m.trenerzy.length} wpisów sztabów, ${m.kadry.length} kadr z numerami; źródła: ${m.zrodla.map((z) => `${z.nazwa}=${z.stan}`).join(", ")}\nRaport różnic: ${r}`);
      return 0;
    }
    case "roznice": {
      const kat = join(WYJ_SEZONU(), "roznice");
      const pliki = existsSync(kat) ? readdirSync(kat).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort() : [];
      if (!pliki.length) { console.log(`Brak różnic sezonu ${SEZON()} — najpierw „${P} migawka”.`); return 0; }
      const od = a.wartosc("od"), doD = a.wartosc("do"), dzien = a.pozycyjne[0];
      const wybrane = dzien ? pliki.filter((f) => f.startsWith(dzien)) : od || doD ? pliki.filter((f) => (!od || f >= od) && (!doD || f.slice(0, 10) <= doD)) : [pliki[pliki.length - 1]];
      const linie: string[] = [`# Różnice migawek — sezon ${SEZON()} (${wybrane.map((f) => f.slice(0, 10)).join(", ") || "—"})`, ""];
      let n = 0, z = 0, tn = 0, to = 0;
      for (const f of wybrane) {
        const r = JSON.parse(readFileSync(join(kat, f), "utf8"));
        n += r.nowe.length; z += r.zniknely.length; tn += r.trenerzyNowi.length; to += r.trenerzyOdeszli.length;
        const md = join(kat, f.replace(".json", ".md"));
        if (existsSync(md)) linie.push(readFileSync(md, "utf8"), "");
      }
      linie.splice(1, 0, `Razem: nowe fakty ${n}, zniknęły ${z}, sztaby +${tn} / −${to}`);
      const wyj = join(WYJ_SEZONU(), "raporty", `roznice_${wybrane[0]?.slice(0, 10)}_${wybrane[wybrane.length - 1]?.slice(0, 10)}.md`);
      mkdirSync(join(WYJ_SEZONU(), "raporty"), { recursive: true });
      writeFileSync(wyj, linie.join("\n"));
      console.log(`Różnice: nowe fakty ${n}, zniknęły ${z}, sztaby +${tn} / −${to}\nRaport: ${wyj}`);
      return 0;
    }
    case "podglad":
      return polecenieTransfery(opcje(a.wartosc("od"), a.wartosc("do"), false));
    case "scal": {
      const { okresScalenia } = await import("../aktualizacja-swiata/rdzen/okresScalenia");
      const okno = a.wartosc("okno") as "lato" | "zima" | undefined;
      if (okno && !["lato", "zima"].includes(okno)) { console.error("--okno lato|zima"); return 2; }
      const o = okresScalenia(SEZON(), okno, a.wartosc("dzis") ?? dzis());
      console.log(`Scalenie: ${o.opis}`);
      if (!o.zamkniete && !a.flaga("przed-zamknieciem")) {
        console.error(`Okno jest jeszcze otwarte (koniec ${o.do}). Scalenie robimy PO zamknięciu okna; teraz: „${P} podglad”. Świadomie wcześniej: --przed-zamknieciem.`);
        return 3;
      }
      if (zastosuj && !o.oknoPewne) console.error(`UWAGA: terminy okna ${o.sezon} niepotwierdzone w konfiguracji (${P} konfig --sezon ${o.sezon}) — zmiany spoza okna dostaną ostrzeżenie przepisów.`);
      const kod = await polecenieTransfery({ ...opcje(a.wartosc("od") ?? o.od, a.wartosc("do") ?? o.do), okno: o.okno });
      const pRej = join(WYJ_SEZONU(), "scalenia.json");
      const rej = existsSync(pRej) ? JSON.parse(readFileSync(pRej, "utf8")) : [];
      rej.push({ czas: new Date().toISOString(), okno: o.okno, od: a.wartosc("od") ?? o.od, do: a.wartosc("do") ?? o.do, tryb: zastosuj ? "zastosuj" : "na-sucho", kod });
      mkdirSync(WYJ_SEZONU(), { recursive: true });
      writeFileSync(pRej, JSON.stringify(rej, null, 1));
      return kod;
    }
    case "harmonogram": {
      const { konfigSezonu } = await import("../aktualizacja-swiata/rdzen/konfigSezonu");
      const k = konfigSezonu(SEZON());
      const z = k.okna.zawodowe;
      console.log(`Harmonogram migawek sezonu ${k.sezon} (z konfiguracji; okna ${k.status.potwierdzone.includes("okna") ? "potwierdzone" : "NIEPOTWIERDZONE"}):
  codziennie ${z.lato[0]} … ${z.lato[1]} oraz ${z.zima[0]} … ${z.zima[1]} (zalecane także 2 tygodnie przed oknem — ogłoszenia klubów):
    cd <repo>/gra-menedzer && ${P} migawka
  po zamknięciu okna letniego (od ${new Date(Date.parse(z.lato[1]) + 864e5).toISOString().slice(0, 10)}):  ${P} scal --sezon ${k.sezon} --okno lato   → przegląd → --zastosuj
  po zamknięciu okna zimowego (od ${new Date(Date.parse(z.zima[1]) + 864e5).toISOString().slice(0, 10)}): ${P} scal --sezon ${k.sezon} --okno zima   → przegląd → --zastosuj
Zadania cyklicznego program NIE tworzy — włączenie dopiero po zgodzie gracza (przykład crona w README).`);
      return 0;
    }
    default:
      console.log(`PROGRAM TRANSFERÓW I ROSZAD — Ekstraklasa, I liga, II liga (zawodnicy, trenerzy, sztaby). README: scripts/transfery-roszady/README.md
Sezon: --sezon RRRR/RR (domyślnie sezon dzisiejszej daty; sezon zaczyna się 1 lipca).

  ${P} migawka [--sezon 2027/28] [--kluby "Lech Poznań,Cracovia"] [--bez-kadr] [--bez-sztabow]   # codziennie w oknie
  ${P} roznice [RRRR-MM-DD | --od D --do D] [--sezon X]                                          # raport różnic migawek
  ${P} podglad [--od D] [--do D] [--sezon X]                                                     # na sucho, dowolny okres
  ${P} scal --sezon 2027/28 --okno lato|zima [--zastosuj] [--jedno-zrodlo] [--przed-zamknieciem] [--pelne-testy]
  ${P} harmonogram [--sezon X]                                                                   # instrukcja (nie tworzy zadania)
${POMOC_WSPOLNA(P)}
Tester: npx tsx scripts/transfery-roszady/tester.ts`);
      return a.polecenie && a.polecenie !== "pomoc" ? 2 : 0;
  }
}

main().then((k) => process.exit(k), (e) => { console.error(e); process.exit(1); });
