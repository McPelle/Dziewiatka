// Jedna kariera headless (proces potomny uruchom.ts albo samodzielnie):
//   npx tsx scripts/testy-gry/kariera.ts "<kod scenariusza>" '{"sezony":2}'
// Komunikacja z rodzicem: linie stdout zaczynające się od "@@" (JSON): puls (postęp) i wynik.
import { ustawZiarno } from "./srodowisko"; // MUSI być pierwsze (zaślepki react-native/AsyncStorage)
import { performance } from "node:perf_hooks";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { sciezkaDlaKlubu } from "../../src/engine/regiony";
import { ligaOtwarta, stworzWlasnyKlub } from "../../src/engine/wlasnyKlub";
import { ustawTryb } from "../../src/engine/tryby";
import { zapisZTekstu } from "../../src/ui/zapis";
import type { StanGry } from "../../src/engine/types";
import { INWARIANTY, migawka, type Kontekst, type Moment, type Waga } from "./inwarianty";
import { Bot } from "./bot";
import { zKodu, kodScenariusza, type Scenariusz } from "./scenariusze";

export interface Problem { rodzaj: string; waga: Waga; opis: string; sezon: number; kolejka: number; dzien: number; licznikDni: number; ile: number; stos?: string }
export interface WynikKariery {
  kod: string; scenariusz: Scenariusz; opisStartu: string; klub: string; ligaStart: string;
  sezonyRozegrane: number; dniRozegrane: number; przerwana?: string;
  historia: { sezon: number; liga: string; miejsce: number; wynik: string }[];
  problemy: Problem[];
  czasy: { srDniaMs: number; p95DniaMs: number; maxDniaMs: number; maxDzien: string; nowySezonMs: number[]; zapisMs: number[]; wczytanieMs: number[]; calosc: number };
  rozmiaryKB: number[]; // rozmiar zapisu po każdym sezonie (JSON)
  akcjeBota: Record<string, number>;
  konsola: string[];
}
export interface Opcje { sezony: number; szybko?: boolean; progDniaMs?: number }

const emit = (o: unknown) => process.stdout.write("@@" + JSON.stringify(o) + "\n");

/** Start kariery jak w grze (ekran Nowa gra albo kreator własnego klubu) — także do sond/debugowania. */
export function startKariery(sc: Scenariusz): StanGry {
  ustawZiarno(sc.ziarno);
  let sciezka = SCIEZKI.find((x) => x.id === sc.sciezkaId)!;
  let s = nowaGra("Bot Testowy", sciezka);
  let liga = s.ligi[sc.poziom - 1] ?? s.ligi[s.ligi.length - 1];
  const kluby = [...liga.kluby].sort((a, b) => s.kluby[a].nazwa.localeCompare(s.kluby[b].nazwa, "pl"));
  let klubId = kluby[sc.klubIdx % kluby.length];
  if (sc.typ === "istniejacy") {
    // ścieżka zgodna z województwem klubu (jak NowaGra.wybierz)
    const k0 = s.kluby[klubId]; const sc2 = sciezkaDlaKlubu(k0, k0.poziom - 1);
    if (sc2 && sc2.id !== sciezka.id) {
      const nowy = nowaGra("Bot Testowy", sc2); const id = Object.values(nowy.kluby).find((x) => x.nazwa === k0.nazwa)?.id;
      if (id) { s = nowy; sciezka = sc2; klubId = id; liga = s.ligi[s.kluby[id].poziom - 1]; }
    }
    rozpocznijKariere(s, klubId);
  } else {
    const k0 = s.kluby[klubId];
    const id = stworzWlasnyKlub(s, {
      nazwa: `KS Testowo ${sc.ziarno % 1000}`, skrot: "TST", miasto: k0.miasto, rokZalozenia: 2026, barwy: ["#1a7f3c", "#ffffff"], stadion: "", pojemnosc: 300 + (sc.ziarno % 2000),
      wlasciciel: (["samorzad", "stowarzyszenie", "inwestor", "spolka"] as const)[sc.ziarno % 4], budzet: (["skromny", "sredni", "bogaty"] as const)[sc.ziarno % 3],
      zastepujeId: klubId, dolacz: ligaOtwarta(liga.nazwa), akademia: 1 + (sc.ziarno % 3),
    });
    rozpocznijKariere(s, id);
    klubId = id;
  }
  ustawTryb(s, sc.tryb);
  return s;
}

export function grajKariere(sc: Scenariusz, op: Opcje, puls: (o: unknown) => void = () => {}): WynikKariery {
  const t0 = performance.now();
  ustawZiarno(sc.ziarno);
  const konsola: string[] = [];
  const zKonsoli = (poziom: string) => (...a: unknown[]) => { const t = `${poziom}: ${a.map((x) => (x instanceof Error ? x.message : typeof x === "string" ? x : JSON.stringify(x)?.slice(0, 200))).join(" ")}`.slice(0, 400); if (konsola.length < 40 && !konsola.includes(t)) konsola.push(t); };
  const stareKons = { log: console.log, warn: console.warn, error: console.error };
  console.warn = zKonsoli("warn"); console.error = zKonsoli("error"); console.log = (...a: unknown[]) => process.stderr.write(a.join(" ") + "\n");
  const problemy = new Map<string, Problem>();
  let s: StanGry = null as unknown as StanGry;
  const dodaj = (rodzaj: string, waga: Waga, opis: string, stos?: string) => {
    const kl = `${rodzaj}|${opis}`;
    const p = problemy.get(kl);
    if (p) { p.ile++; return; }
    if ([...problemy.values()].filter((x) => x.rodzaj === rodzaj).length >= 40) return;
    problemy.set(kl, { rodzaj, waga, opis, sezon: s?.sezon ?? 0, kolejka: s?.kolejka ?? 0, dzien: s?.dzien ?? 0, licznikDni: s?.licznikDni ?? 0, ile: 1, stos });
  };
  const wynik: WynikKariery = {
    kod: kodScenariusza(sc), scenariusz: sc, opisStartu: "", klub: "", ligaStart: "", sezonyRozegrane: 0, dniRozegrane: 0, historia: [], problemy: [],
    czasy: { srDniaMs: 0, p95DniaMs: 0, maxDniaMs: 0, maxDzien: "", nowySezonMs: [], zapisMs: [], wczytanieMs: [], calosc: 0 }, rozmiaryKB: [], akcjeBota: {}, konsola,
  };
  const bot = new Bot(sc.ziarno);
  const pamiec: Record<string, Record<string, unknown>> = {};
  let start = { rozmiary: [] as number[] };
  const sprawdz = (moment: Moment, przed?: ReturnType<typeof migawka>) => {
    for (const inw of INWARIANTY) {
      if (!inw.kiedy.includes(moment)) continue;
      const k: Kontekst = { s, przed, start, pamiec: (pamiec[inw.id] ??= {}), tryb: sc.tryb };
      let wyn: string[];
      try { wyn = inw.sprawdz(k); } catch (e) { dodaj(`inwariant:${inw.id}`, "blad", `kontrola rzuciła wyjątek: ${(e as Error).message}`, (e as Error).stack?.split("\n").slice(0, 6).join("\n")); continue; }
      for (const o of wyn) { const ostr = o.startsWith("[ostrzeżenie] "); dodaj(inw.id, ostr ? "ostrzezenie" : inw.waga, ostr ? o.slice(14) : o); }
    }
  };
  const czasyDni: number[] = [];
  try {
    // ——— start kariery (jak ekran Nowa gra / kreator klubu) ———
    try {
      s = startKariery(sc);
      wynik.klub = s.kluby[s.mojKlub].nazwa; wynik.ligaStart = s.ligi[s.kluby[s.mojKlub].poziom - 1].nazwa;
      wynik.opisStartu = `${(s.sciezka ?? sc.woj).split(" — ")[0]} · ${wynik.ligaStart} · ${wynik.klub}${sc.typ === "wlasny" ? " (własny)" : ""}${sc.tryb !== "kariera" ? ` · tryb ${sc.tryb}` : ""}`;
      start = { rozmiary: s.ligi.map((l) => l.kluby.length) };
    } catch (e) {
      dodaj("start-kariery", "blad", `wyjątek przy tworzeniu kariery: ${(e as Error).message}`, (e as Error).stack?.split("\n").slice(0, 8).join("\n"));
      wynik.przerwana = "start kariery";
      return wynik;
    }
    sprawdz("przejscie"); sprawdz("tydzien");
    let staryZapisSprawdzony = false;
    for (let sezon = 0; sezon < op.sezony; sezon++) {
      let dni = 0, wyjatkow = 0, bezKlubu = 0;
      while (!s.koniecSezonu) {
        if (dni > 520) { dodaj("zawieszenie", "blad", `sezon ${s.sezon} nie kończy się po ${dni} dniach (kolejka ${s.kolejka}, dzień ${s.dzien}, okres: ${s.okres?.rodzaj ?? "-"})`); wynik.przerwana = "sezon bez końca"; break; }
        bot.dzien(s);
        for (const b of bot.bledy.splice(0)) dodaj(`wyjatek:${b.akcja}`, "blad", b.komunikat, b.stos); // od razu — z właściwą datą
        if (s.zwolniony) { if (++bezKlubu > 40) { wynik.przerwana = "trener bez klubu (brak ofert)"; break; } }
        else bezKlubu = 0;
        const t = performance.now();
        try { dalejDzien(s); }
        catch (e) {
          wyjatkow++;
          dodaj("wyjatek:dalejDzien", "blad", (e as Error).message, (e as Error).stack?.split("\n").slice(0, 10).join("\n"));
          if (wyjatkow > 25) { wynik.przerwana = "zbyt wiele wyjątków w dalejDzien"; break; }
          // wyjątek mógł zostawić dzień w miejscu — przesuń licznik, żeby nie kręcić się w kółko
          s.dzien = Math.min(6, (s.dzien ?? 0) + 1);
        }
        const dt = performance.now() - t;
        czasyDni.push(dt);
        if (dt > wynik.czasy.maxDniaMs) { wynik.czasy.maxDniaMs = dt; wynik.czasy.maxDzien = `sezon ${s.sezon}, kolejka ${s.kolejka}, dzień ${s.dzien}${s.okres ? ` (okres ${s.okres.rodzaj})` : ""}`; }
        if (dt > (op.progDniaMs ?? 4000)) dodaj("czas-dnia", "ostrzezenie", `dzień trwał ${Math.round(dt)} ms (kolejka ${s.kolejka}${s.okres ? `, okres ${s.okres.rodzaj}` : ""})`);
        dni++; wynik.dniRozegrane++;
        sprawdz("dzien");
        if (dni % (op.szybko ? 14 : 7) === 0) sprawdz("tydzien");
        if (dni % 10 === 0) puls({ typ: "puls", sezon: s.sezon, kolejka: s.kolejka, dni: wynik.dniRozegrane });
      }
      if (wynik.przerwana) break;
      for (const b of bot.bledy.splice(0)) dodaj(`wyjatek:${b.akcja}`, "blad", b.komunikat, b.stos);
      // ——— koniec sezonu ———
      sprawdz("koniec"); sprawdz("tydzien");
      bot.koniecSezonu(s);
      if (process.env.TESTY_GRY_ZRZUT) { const fs = require("node:fs") as typeof import("node:fs"); fs.mkdirSync(process.env.TESTY_GRY_ZRZUT, { recursive: true }); fs.writeFileSync(`${process.env.TESTY_GRY_ZRZUT}/${sc.ziarno}-${s.sezon}-przed-nowySezon.json`, JSON.stringify(s)); } // zrzut do debugowania przejścia sezonu
      const przed = migawka(s);
      const t1 = performance.now();
      try { nowySezon(s); }
      catch (e) { dodaj("wyjatek:nowySezon", "blad", (e as Error).message, (e as Error).stack?.split("\n").slice(0, 10).join("\n")); wynik.przerwana = "wyjątek w nowySezon"; break; }
      wynik.czasy.nowySezonMs.push(Math.round(performance.now() - t1));
      const h = s.historia?.[s.historia.length - 1];
      if (h) wynik.historia.push({ sezon: h.sezon, liga: h.liga, miejsce: h.miejsce, wynik: h.wynik });
      wynik.sezonyRozegrane++;
      sprawdz("przejscie", przed);
      for (const b of bot.bledy.splice(0)) dodaj(`wyjatek:${b.akcja}`, "blad", b.komunikat, b.stos);
      // ——— zapis i wczytanie (migracje src/ui/zapis.ts) ———
      const t2 = performance.now();
      const tekst = JSON.stringify(s);
      wynik.czasy.zapisMs.push(Math.round(performance.now() - t2));
      const kb = Math.round(tekst.length / 1024); wynik.rozmiaryKB.push(kb);
      const pop = wynik.rozmiaryKB[wynik.rozmiaryKB.length - 2];
      if (pop && kb > pop * 1.35 && kb - pop > 800) dodaj("rozmiar-zapisu", "ostrzezenie", `zapis urósł z ${pop} KB do ${kb} KB w jednym sezonie`);
      if (kb > 15 * 1024) dodaj("rozmiar-zapisu", "blad", `zapis ma ${kb} KB (> 15 MB — IndexedDB/eksport zaczną się dławić)`);
      const przedZap = migawka(s);
      const t3 = performance.now();
      try { s = zapisZTekstu(tekst); }
      catch (e) { dodaj("wyjatek:wczytanie", "blad", (e as Error).message, (e as Error).stack?.split("\n").slice(0, 10).join("\n")); wynik.przerwana = "wczytanie zapisu"; break; }
      wynik.czasy.wczytanieMs.push(Math.round(performance.now() - t3));
      sprawdz("wczytanie", przedZap);
      for (const k of konsola) if (/Migracja zapisu/.test(k)) dodaj("migracja", "blad", k);
      // stary zapis: bez pól dokładanych migracjami — musi się wczytać i grać dalej
      if (!staryZapisSprawdzony) {
        staryZapisSprawdzony = true;
        try {
          const stary = JSON.parse(tekst) as StanGry & Record<string, unknown>;
          delete stary.rezyser; delete stary.transmisja; delete stary.pamiecRozmow; delete stary.trenerKariera; delete stary.trenerAgent;
          for (const z of Object.values(stary.zawodnicy)) { delete (z as unknown as Record<string, unknown>).dna; delete (z as unknown as Record<string, unknown>).bio; }
          const w = zapisZTekstu(JSON.stringify(stary));
          for (let i = 0; i < 8 && !w.koniecSezonu; i++) dalejDzien(w);
          const zle = INWARIANTY.find((x) => x.id === "nan-undefined")!.sprawdz({ s: w, start, pamiec: {}, tryb: sc.tryb });
          for (const o of zle) dodaj("stary-zapis", "blad", `po migracji starego zapisu: ${o}`);
        } catch (e) { dodaj("stary-zapis", "blad", `stary zapis (bez rezysera/DNA/biografii) nie działa: ${(e as Error).message}`, (e as Error).stack?.split("\n").slice(0, 8).join("\n")); }
      }
      puls({ typ: "puls", sezon: s.sezon, kolejka: s.kolejka, dni: wynik.dniRozegrane, koniecSezonu: true });
    }
  } catch (e) {
    dodaj("wyjatek:testera", "blad", (e as Error).message, (e as Error).stack?.split("\n").slice(0, 10).join("\n"));
    wynik.przerwana = "wyjątek";
  } finally {
    Object.assign(console, stareKons);
  }
  czasyDni.sort((a, b) => a - b);
  wynik.czasy.srDniaMs = Math.round(czasyDni.reduce((a, b) => a + b, 0) / Math.max(1, czasyDni.length));
  wynik.czasy.p95DniaMs = Math.round(czasyDni[Math.floor(czasyDni.length * 0.95)] ?? 0);
  wynik.czasy.maxDniaMs = Math.round(wynik.czasy.maxDniaMs);
  wynik.czasy.calosc = Math.round(performance.now() - t0);
  wynik.problemy = [...problemy.values()];
  wynik.akcjeBota = bot.licznik;
  return wynik;
}

// ——— uruchomienie jako proces potomny ———
if (require.main === module) {
  const kod = process.argv[2];
  const op: Opcje = { sezony: 1, ...(JSON.parse(process.argv[3] ?? "{}") as Partial<Opcje>) };
  if (!kod) { console.error("Użycie: npx tsx scripts/testy-gry/kariera.ts <kod scenariusza> ['{\"sezony\":2}']"); process.exit(2); }
  // łowca N16: najpierw moduły ładowane przez import() (puchary UEFA, flagi, kadry zagraniczne) — inaczej bot nie gra w Europie
  void import("./leniwe").then((m) => m.zaladujLeniwe()).catch(() => false).then(() => {
    const w = grajKariere(zKodu(kod), op, emit);
    emit({ typ: "wynik", wynik: w });
  });
}
