// Wspólny start obu programów (scripts/transfery-roszady i scripts/nowy-sezon): sieć przez pośrednika, parametry wspólne,
// katalog wyników PROGRAMU (każdy program ma własne dane/<RRRR-RR>/: raporty, migawki, kopie zapasowe → osobny rollback).
import { spawnSync } from "child_process";
import { join } from "path";
import { argumenty, type Argumenty } from "./argumenty";
import { ustawGre, ustawWyjscie, ustawSezon, WYJ, GRA } from "./sciezki";
import { normSezon } from "./konfigSezonu";
import { ustawBezSieci } from "./siec";

/** Node (fetch) nie korzysta sam z HTTPS_PROXY — w środowisku z pośrednikiem uruchamiamy się ponownie z NODE_USE_ENV_PROXY=1
 *  (zwykła konfiguracja sieci systemu, nie obchodzenie blokad serwisów). Wołać na samym początku programu. */
export function siecPrzezPosrednika(): void {
  if (process.env.HTTPS_PROXY && !process.env.NODE_USE_ENV_PROXY) {
    const r = spawnSync(process.execPath, [...process.execArgv, ...process.argv.slice(1)], { stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1", NODE_NO_WARNINGS: "1" } });
    process.exit(r.status ?? 1);
  }
}

export interface Start { a: Argumenty; zastosuj: boolean; sezonArg?: string }

/** Parametry wspólne: --gra, --wyjscie (domyślnie <katalog programu>/dane), --bez-sieci, --sezon, --zastosuj / --na-sucho. */
export function start(nazwaProgramu: string, katalogProgramu: string): Start | number {
  const a = argumenty(process.argv.slice(2));
  if (a.flaga("gra")) ustawGre(a.wartosc("gra")!);
  ustawWyjscie(a.wartosc("wyjscie") ?? process.env.DZ_AKTUALIZACJA ?? join(katalogProgramu, "dane"));
  if (a.flaga("bez-sieci")) ustawBezSieci(true);
  const zastosuj = a.flaga("zastosuj");
  if (zastosuj && a.flaga("na-sucho")) { console.error("--zastosuj i --na-sucho wykluczają się"); return 2; }
  const sezonArg = a.wartosc("sezon");
  if (sezonArg) ustawSezon(normSezon(sezonArg));
  if (a.polecenie && a.polecenie !== "pomoc") console.error(`[${nazwaProgramu}] dane gry: ${GRA()} · wyniki: ${WYJ()} · tryb: ${zastosuj ? "ZASTOSUJ" : "na sucho"}`);
  return { a, zastosuj, sezonArg };
}

/** Polecenia wspólne obu programów: konfig, kopie, cofnij, walidacja, zrodla. Zwraca kod albo undefined (nie obsłużono). */
export async function polecenieWspolne(s: Start): Promise<number | undefined> {
  const { a, sezonArg } = s;
  switch (a.polecenie) {
    case "konfig": {
      if (!sezonArg) { console.error("„konfig” wymaga --sezon RRRR/RR"); return 2; }
      const { konfigSezonu, potwierdz, KAT_KONF, plikSezonu } = await import("./konfigSezonu");
      const k = a.lista("potwierdz") ? potwierdz(sezonArg, a.lista("potwierdz")!) : konfigSezonu(sezonArg);
      console.log(`Konfiguracja ${k.sezon}: ${KAT_KONF()}/${plikSezonu(k.sezon)}.json\n potwierdzone: ${k.status.potwierdzone.join(", ") || "—"}\n do potwierdzenia:\n${k.status.doPotwierdzenia.map((x) => "  - " + x).join("\n") || "  —"}\n okna zawodowe: lato ${k.okna.zawodowe.lato.join("–")}, zima ${k.okna.zawodowe.zima.join("–")}; amatorskie: lato ${k.okna.amatorskie.lato.join("–")}, zima ${k.okna.amatorskie.zima.join("–")}\n źródła: 90minut id_sezon ${k.zrodla.id90}, TM ${k.zrodla.rokTM}, regiowyniki ${k.zrodla.regio}`);
      return 0;
    }
    case "kopie": {
      const { listaKopii } = await import("./kopia");
      const { normSezon: n } = await import("./konfigSezonu");
      const l = listaKopii(sezonArg ? n(sezonArg) : undefined);
      for (const m of l) console.log(`${m.sezon ?? "?"}  ${m.znacznik}  ${m.cofnieta ? "(wycofana)" : "          "}  ${m.gra}  ${m.polecenie}  [${m.pliki.map((p) => p.rel).join(", ")}]`);
      if (!l.length) console.log("Brak kopii zapasowych.");
      return 0;
    }
    case "cofnij": {
      const { cofnij } = await import("./kopia");
      const { normSezon: n } = await import("./konfigSezonu");
      const r = cofnij(a.pozycyjne[0], a.flaga("sila"), sezonArg ? n(sezonArg) : undefined);
      console.log(r.m ? `Wycofano kopię ${r.m.znacznik} (${r.m.polecenie}):` : "Nic do wycofania.", "\n przywrócone: " + (r.przywrocone.join(", ") || "—"), "\n pominięte: " + (r.pominiete.join("; ") || "—"));
      return r.pominiete.length && r.m ? 1 : 0;
    }
    case "walidacja": {
      const { walidujCentralne } = await import("./walidacja");
      const w = walidujCentralne();
      console.log(w.length ? w.join("\n") : "Brak problemów.");
      return w.some((x) => !x.startsWith("UWAGA")) ? 1 : 0;
    }
    case "zrodla": {
      const { rozpoznanie } = await import("../tryby/rozpoznanie");
      return rozpoznanie(a.wartosc("plik"));
    }
  }
  return undefined;
}

export const POMOC_WSPOLNA = (p: string) => `Wspólne:
  ${p} konfig --sezon 2027/28 [--potwierdz okna,ligi.nazwy,przepisy.mlodziezowiec]   # konfiguracja sezonu (brak → szablon z poprzedniego)
  ${p} kopie [--sezon X] | cofnij [znacznik] [--sezon X] [--sila] | walidacja | zrodla [--plik zrodla.md]
  Opcje: --gra <kopia danych gry> · --wyjscie <katalog wyników> · --bez-sieci (tylko pamięć podręczna) · DZ_KONFIG_SEZONOW=<katalog konfiguracji>`;
