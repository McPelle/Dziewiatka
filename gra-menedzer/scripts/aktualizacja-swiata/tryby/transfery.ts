// TRYB „transfery” — bieżące roszady kadrowe Ekstraklasy, I i II ligi (od III ligi w dół osoby są generowane — nie ruszamy).
//  1) migawka: każde uruchomienie zbiera fakty ze wszystkich dozwolonych źródeł do dane/migawki/<data>.json
//     i zapisuje różnice względem poprzedniej migawki (dane/roznice/<data>.{json,md}) — śledzenie dzień po dniu;
//  2) plan: fakty, które pojawiły się w okresie --od … --do, porównane z danymi gry → lista zmian z pewnością
//     (2 niezależne źródła = potwierdzona; jedno; sprzeczna; przymiarka) i ostrzeżeniami przepisów;
//  3) --zastosuj: kopia zapasowa → zapis TYLKO zmian „stosowanych” → walidacja → testy gry → raport (+ `cofnij`).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { czytajLigiCentralne, czytajRostery, czytajTrenerow, ustawTrenera, zapiszRostery, type Rostery, type WierszKadry } from "../rdzen/dane";
import { domknijKopie, zrobKopie } from "../rdzen/kopia";
import { dopasujKlub, kluczOsoby, kluczPelny, rozdzielOsobe } from "../rdzen/nazwy";
import { sprawdzRuch, sprawdzWypozyczenia } from "../rdzen/przepisy";
import { konfigSezonu, komunikatyKonfigu, normSezon, sezonDaty } from "../rdzen/konfigSezonu";
import { przepisyKadrySzczebla } from "../../../src/engine/kadryLimity/przepisy";
import { zapiszRaport } from "../rdzen/raport";
import { PLIKI, WYJ, WYJ_SEZONU, SEZON, naGlownymDrzewie } from "../rdzen/sciezki";
import { STAT } from "../rdzen/siec";
import { testyGry } from "../rdzen/testy";
import type { FaktKadry, FaktTransferu, FaktTrenera, Migawka, Pewnosc, StanZrodla, Zmiana } from "../rdzen/typy";
import { walidujCentralne, porownajWalidacje } from "../rdzen/walidacja";
import { kartaKlubu90, transfery90 } from "../zrodla/minut90";
import { numeryReczne, sztabyReczne, transferyReczne } from "../zrodla/reczne";
import { kadraTM, sztabTM, transferyTM, type KlubTM } from "../zrodla/transfermarkt";
import { sztabWiki } from "../zrodla/wikipedia";

export interface OpcjeTransferow { sezon?: string; od?: string; do?: string; okno?: "lato" | "zima"; zastosuj: boolean; jednoZrodlo: boolean; bezSieci: boolean; kluby?: string[]; bezKadr: boolean; bezSztabow: boolean; wszystkie: boolean; pelneTesty: boolean }

const dzis = () => new Date().toISOString().slice(0, 10);
const KAT_MIGAWEK = () => join(WYJ_SEZONU(), "migawki");
const KAT_ROZNIC = () => join(WYJ_SEZONU(), "roznice");
/** Sezon polecenia: --sezon albo z daty końca okresu (sezon od 1 lipca) — nigdy na stałe w kodzie. */
export const sezonPolecenia = (o: { sezon?: string; do?: string }) => (o.sezon ? normSezon(o.sezon) : sezonDaty(o.do ?? dzis()));

export function klubyCentralne(): { nazwy: string[]; poziom: Map<string, 1 | 2 | 3> } {
  const l = czytajLigiCentralne();
  const poziom = new Map<string, 1 | 2 | 3>();
  for (const p of [1, 2, 3] as const) for (const k of l[p]) poziom.set(k.nazwa, p);
  return { nazwy: [...poziom.keys()], poziom };
}

// ═════════════════════════ 1. MIGAWKA ═════════════════════════
export async function zrobMigawke(o: OpcjeTransferow): Promise<Migawka> {
  const data = dzis();
  const sezon = SEZON() || sezonPolecenia(o);
  const ks = konfigSezonu(sezon).zrodla;
  const { nazwy, poziom } = klubyCentralne();
  const objete = o.kluby?.length ? nazwy.filter((n) => o.kluby!.some((k) => dopasujKlub(k, [n]) === n)) : nazwy;
  const zrodla: StanZrodla[] = [];
  const transfery: FaktTransferu[] = [], trenerzy: FaktTrenera[] = [], kadry: FaktKadry[] = [];
  const log = (s: string) => process.stderr.write(s + "\n");

  // — 90minut: transfery (lato i zima) każdego szczebla + karty klubów (trenerzy) —
  const id90: Record<string, number> = {};
  let blok90 = "";
  for (const p of [1, 2, 3] as const) for (const runda of [1, 2] as const) {
    const r = await transfery90(ks.id90, runda, p, nazwy);
    if (r.blokada) blok90 = r.blokada;
    Object.assign(id90, r.idKlubow);
    transfery.push(...r.fakty.filter((f) => objete.includes(f.klub)));
    if (r.nieznaneKluby.length) log(`90minut: kluby spoza gry na liście poziomu ${p}: ${r.nieznaneKluby.join(", ")}`);
  }
  log(`90minut: ${transfery.length} faktów transferowych`);
  let kart = 0;
  for (const k of objete) {
    if (!id90[k]) continue;
    const c = await kartaKlubu90(id90[k], ks.id90, k);
    if (c.blokada) { blok90 ||= c.blokada; continue; }
    kart++;
    const ost = c.trenerzy[c.trenerzy.length - 1];
    if (ost) trenerzy.push(ost);
    if (c.prezes) trenerzy.push({ klub: k, trener: c.prezes, rola: "prezes", zrodlo: "90minut", url: c.url });
  }
  zrodla.push({ nazwa: "90minut.pl", host: "www.90minut.pl", stan: blok90 ? (transfery.length ? "czesciowo" : "blokada") : "dziala", uwagi: blok90 || `transfery E/I/II liga (lato+zima), ${kart} kart klubów (trenerzy, prezesi)` });

  // — Transfermarkt: transfery lig (lato i zima), sztaby, kadry z numerami (przy blokadzie WAF — wycofanie) —
  const klubyTM: KlubTM[] = [];
  let blokTM = "", brakTM = "";
  let ileTM = 0;
  for (const l of ks.ligiTM) for (const okno of ["lato", "zima"] as const) {
    if (blokTM || brakTM) break;
    const r = await transferyTM(l.kod, l.slug, ks.rokTM, okno, nazwy);
    if (r.blokada) { blokTM = r.blokada; break; }
    if (r.brak) { brakTM = r.brak; break; } // sezon jeszcze nieopublikowany: TM pokazałby bieżący — nie mieszamy sezonów
    for (const k of r.kluby) if (!klubyTM.some((x) => x.id === k.id)) klubyTM.push(k);
    const f = r.fakty.filter((x) => objete.includes(x.klub));
    ileTM += f.length; transfery.push(...f);
    if (r.nieznaneKluby.length) log(`Transfermarkt ${l.kod}: kluby spoza gry: ${r.nieznaneKluby.join(", ")}`);
  }
  let sztabyTM = 0, kadryTM = 0;
  for (const k of klubyTM.filter((x) => objete.includes(x.nazwa))) {
    if (blokTM || brakTM) break;
    if (!o.bezSztabow) {
      const s = await sztabTM(k);
      if (s.blokada) { blokTM = s.blokada; break; }
      trenerzy.push(...s.sztab); sztabyTM++;
    }
    if (!o.bezKadr) {
      const kd = await kadraTM(k, ks.rokTM);
      if (kd.blokada) { blokTM = kd.blokada; break; }
      if (kd.kadra) { kadry.push(kd.kadra); kadryTM++; }
    }
  }
  zrodla.push({ nazwa: "Transfermarkt", host: "www.transfermarkt.pl", stan: blokTM ? (ileTM ? "czesciowo" : "blokada") : brakTM && !ileTM ? "brak-danych" : "dziala", uwagi: (blokTM ? `${blokTM}; ` : "") + (brakTM ? `${brakTM}; ` : "") + `${ileTM} faktów transferowych, sztaby ${sztabyTM}, kadry z numerami ${kadryTM} (cache 20 h — kolejne uruchomienie dociąga resztę)` });

  // — Wikipedia (sztab szkoleniowy) — tylko gdy nie 429 —
  let blokW = "", ileW = 0;
  if (!o.bezSztabow) for (const k of objete) {
    const s = await sztabWiki(k, k);
    if (s.blokada) { blokW = s.blokada; break; }
    trenerzy.push(...s.sztab.map((x) => ({ ...x, klub: k }))); ileW += s.sztab.length;
  }
  zrodla.push({ nazwa: "Wikipedia (pl)", host: "pl.wikipedia.org", stan: blokW ? (/429/.test(blokW) ? "wycofano-429" : "blokada") : "dziala", uwagi: blokW ? `${blokW} — brak danych sztabów z Wikipedii w tym przebiegu` : `sztaby: ${ileW} osób` });

  // — Ręczne CSV gracza —
  const rt = transferyReczne(nazwy);
  transfery.push(...rt.fakty.filter((f) => objete.includes(f.klub)));
  trenerzy.push(...sztabyReczne(nazwy));
  kadry.push(...numeryReczne(nazwy));
  zrodla.push({ nazwa: "pliki gracza (reczne/*.csv)", host: "lokalnie", stan: "dziala", uwagi: `${rt.fakty.length} transferów, ${sztabyReczne(nazwy).length} wpisów sztabów, numery ${numeryReczne(nazwy).length} klubów${rt.bledy.length ? "; BŁĘDY: " + rt.bledy.join("; ") : ""}` });

  const m: Migawka = { data, czas: new Date().toISOString(), sezon, kluby: objete, zrodla, transfery, trenerzy, kadry };
  mkdirSync(KAT_MIGAWEK(), { recursive: true });
  writeFileSync(join(KAT_MIGAWEK(), `${data}.json`), JSON.stringify(m));
  zapiszRoznice(m);
  void poziom;
  return m;
}

const kluczFaktu = (f: FaktTransferu) => `${f.typ}|${f.klub}|${kluczPelny(f.osoba)}|${f.zrodlo}|${f.okno}`;
const kluczTrenera = (t: FaktTrenera) => `${t.klub}|${t.rola ?? "trener"}|${kluczPelny(t.trener)}|${t.zrodlo}`;

export function wczytajMigawki(): Migawka[] {
  if (!existsSync(KAT_MIGAWEK())) return [];
  return readdirSync(KAT_MIGAWEK()).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().map((f) => JSON.parse(readFileSync(join(KAT_MIGAWEK(), f), "utf8")) as Migawka);
}

function zapiszRoznice(m: Migawka): void {
  const poprz = wczytajMigawki().filter((x) => x.data < m.data).pop();
  const stareF = new Set((poprz?.transfery ?? []).map(kluczFaktu)), noweF = new Set(m.transfery.map(kluczFaktu));
  const stareT = new Set((poprz?.trenerzy ?? []).map(kluczTrenera)), noweT = new Set(m.trenerzy.map(kluczTrenera));
  // źródło, które dziś było zablokowane, nie „usuwa” faktów — porównujemy tylko źródła działające w obu migawkach
  const dzialajace = (x?: Migawka) => new Set((x?.zrodla ?? []).filter((z) => z.stan === "dziala" || z.stan === "czesciowo").map((z) => z.nazwa));
  const oba = new Set([...dzialajace(m)].filter((n) => !poprz || dzialajace(poprz).has(n)));
  const zrNazwa: Record<string, string> = { "90minut": "90minut.pl", transfermarkt: "Transfermarkt", wikipedia: "Wikipedia (pl)", reczne: "pliki gracza (reczne/*.csv)" };
  const r = {
    data: m.data, poprzednia: poprz?.data ?? null,
    nowe: m.transfery.filter((f) => !stareF.has(kluczFaktu(f))),
    zniknely: (poprz?.transfery ?? []).filter((f) => !noweF.has(kluczFaktu(f)) && oba.has(zrNazwa[f.zrodlo])),
    trenerzyNowi: m.trenerzy.filter((t) => !stareT.has(kluczTrenera(t))),
    trenerzyOdeszli: (poprz?.trenerzy ?? []).filter((t) => !noweT.has(kluczTrenera(t)) && oba.has(zrNazwa[t.zrodlo])),
  };
  mkdirSync(KAT_ROZNIC(), { recursive: true });
  writeFileSync(join(KAT_ROZNIC(), `${m.data}.json`), JSON.stringify(r, null, 1));
  const opis = (f: FaktTransferu) => `${f.typ === "przyjscie" ? "→" : "←"} ${f.osoba} ${f.typ === "przyjscie" ? "do" : "z"} ${f.klub} (${f.typ === "przyjscie" ? "z" : "do"} ${f.inny}; ${f.rodzaj}${f.pewny ? "" : ", przymiarka"}) — ${f.zrodlo}`;
  const md = [`# Różnice migawki ${m.data} względem ${poprz?.data ?? "(pierwsza migawka — wszystko nowe)"}`, "",
    `Nowe fakty transferowe: ${r.nowe.length}, zniknęły: ${r.zniknely.length}, zmiany w sztabach: +${r.trenerzyNowi.length} / −${r.trenerzyOdeszli.length}`, "",
    ...(poprz ? ["## Nowe", ...r.nowe.map((f) => "- " + opis(f)), "", "## Zniknęły (sprostowania / przymiarki, które upadły)", ...r.zniknely.map((f) => "- " + opis(f)), "",
      "## Sztaby: nowe wpisy", ...r.trenerzyNowi.map((t) => `- ${t.klub}: ${t.rola ?? "trener"} ${t.trener} — ${t.zrodlo}`), "", "## Sztaby: zniknęły", ...r.trenerzyOdeszli.map((t) => `- ${t.klub}: ${t.rola ?? "trener"} ${t.trener} — ${t.zrodlo}`)] : ["(pełna lista w migawce)"])];
  writeFileSync(join(KAT_ROZNIC(), `${m.data}.md`), md.join("\n"));
}

// ═════════════════════════ 2. PLAN ZMIAN ═════════════════════════
const POZ90: Record<string, string> = { B: "BR", O: "SO", P: "SP", N: "NAP" };
const NIEZALEZNE = (zr: Set<string>) => [...zr].filter((z) => z !== "reczne").length;

interface Stan { stan: "in" | "out"; dokad?: string; fakt: FaktTransferu }

function pierwszeWystapienia(migawki: Migawka[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const x of migawki) for (const f of x.transfery) if (!m.has(kluczFaktu(f))) m.set(kluczFaktu(f), x.data);
  for (const x of migawki) for (const f of transferyReczne(x.kluby).fakty) if (f.data) m.set(kluczFaktu(f), f.data);
  return m;
}

export function planZmian(o: OpcjeTransferow, migawki: Migawka[]): { zmiany: Zmiana[]; ostatnia: Migawka; sekcje: { tytul: string; linie: string[] }[] } {
  // scalenie okna (program transfery-roszady „scal”): stan z NAJNOWSZEJ migawki (także zrobionej po zamknięciu okna — źródła
  // przypisują ruch do okna lato/zima), a do planu wchodzą fakty przypisane przez źródło do scalanego okna
  const doDnia = o.okno ? "9999-12-31" : o.do ?? dzis();
  const wOkresie = migawki.filter((m) => m.data <= doDnia);
  const ostatnia = wOkresie[wOkresie.length - 1];
  if (!ostatnia) throw new Error("Brak migawek do tej daty — uruchom najpierw `migawka` (albo `transfery` bez --bez-sieci).");
  const pierwsze = pierwszeWystapienia(migawki);
  const wPeriodzie = (f: FaktTransferu) => { const d = pierwsze.get(kluczFaktu(f)) ?? ostatnia.data; return o.wszystkie || (o.okno ? f.okno === o.okno : (!o.od || d >= o.od) && d <= doDnia); };
  const { nazwy, poziom } = klubyCentralne();
  const r = czytajRostery();
  const gdzieJest = new Map<string, string>(); // osoba → klub (rostery)
  for (const [k, kadra] of Object.entries(r)) for (const w of kadra) gdzieJest.set(kluczOsoby(w[0], w[1]), k);

  // stan każdej osoby wg każdego źródła: najnowsze okno wygrywa (zima > lato)
  const fakty = ostatnia.transfery.filter((f) => f.rodzaj !== "nieznany");
  // ta sama osoba zapisana różnie w dwóch źródłach („Bohdan Wjunnyk” / „Bogdan Vyunnyk”): ten sam klub, kierunek i okno,
  // to samo nazwisko (ostatni człon) albo te same 4 pierwsze litery nazwiska i inicjał → jeden klucz osoby
  const kanon = new Map<string, string>();
  const nazw = (s: string) => kluczPelny(s).split(" ");
  for (const f of fakty) {
    const k = kluczPelny(f.osoba);
    if (kanon.has(k)) continue;
    const inne = fakty.filter((g) => g.zrodlo !== f.zrodlo && g.klub === f.klub && g.typ === f.typ && g.okno === f.okno && kluczPelny(g.osoba) !== k);
    if (fakty.some((g) => g.zrodlo !== f.zrodlo && kluczPelny(g.osoba) === k)) continue;
    const [i1, ...n1] = nazw(f.osoba);
    const para = inne.find((g) => { const [i2, ...n2] = nazw(g.osoba); const a = n1.join(" "), b = n2.join(" "); return a === b || (a.slice(0, 4) === b.slice(0, 4) && i1[0] === i2[0] && a.length > 3); });
    if (para && !fakty.some((g) => g.zrodlo === f.zrodlo && kluczPelny(g.osoba) === kluczPelny(para.osoba))) kanon.set(k, kluczPelny(para.osoba));
  }
  const stany = new Map<string, Map<string, Stan>>(); // osoba → (źródło → stan)
  // kolejność w obrębie okna: powrót z wypożyczenia (30.06 / koniec rundy) → odejście → przyjście
  // (np. Szymczak: koniec wypożyczenia w Lechu, potem sprzedaż do Zagłębia — stanem końcowym jest Zagłębie)
  const kolejnosc = (f: FaktTransferu) => (f.okno === "zima" ? 2 : 1) * 10 + (f.typ === "przyjscie" ? (f.rodzaj === "powrot" ? 0 : 2) : 1);
  for (const f of [...fakty].sort((a, b) => kolejnosc(a) - kolejnosc(b))) {
    f.innyWGrze = dopasujKlub(f.inny, nazwy) ?? undefined;
    const os = kanon.get(kluczPelny(f.osoba)) ?? kluczPelny(f.osoba);
    const st: Stan = f.typ === "przyjscie" ? { stan: "in", dokad: f.klub, fakt: f } : { stan: "out", dokad: f.innyWGrze ?? f.inny, fakt: f };
    const zr = f.zrodlo + (f.pewny ? "" : ":przymiarka");
    const mapa = stany.get(os) ?? new Map<string, Stan>();
    const jest = mapa.get(zr);
    // ten sam przebieg okna: przyjście do A i odejście z B (np. lato) — przyjście jest stanem końcowym
    if (!jest || kolejnosc(f) >= kolejnosc(jest.fakt)) mapa.set(zr, st);
    stany.set(os, mapa);
  }

  const zmiany: Zmiana[] = [];
  let licz = 0;
  const nowaZmiana = (z: Omit<Zmiana, "id">) => { const pelna = { id: `Z${String(++licz).padStart(4, "0")}`, ...z } as Zmiana; zmiany.push(pelna); return pelna; };
  for (const [os, mapa] of stany) {
    const pewne = [...mapa].filter(([zr]) => !zr.endsWith(":przymiarka"));
    const przym = [...mapa].filter(([zr]) => zr.endsWith(":przymiarka"));
    const uzyte = pewne.length ? pewne : przym;
    const fakt0 = uzyte[0][1].fakt;
    if (!uzyte.some(([, s]) => wPeriodzie(s.fakt))) continue;
    // cel w grze: klub (E–II liga) albo „poza grą”
    const cele = new Map<string, Set<string>>();
    for (const [zr, s] of uzyte) {
      const cel = s.stan === "in" ? s.dokad! : (s.dokad && nazwy.includes(s.dokad) ? s.dokad : "§poza");
      cele.set(cel, new Set([...(cele.get(cel) ?? []), zr.split(":")[0]]));
    }
    const obecny = gdzieJest.get(os) ?? gdzieJest.get(kluczPelny(fakt0.osoba)) ?? uzyte.map(([, s]) => gdzieJest.get(kluczPelny(s.fakt.osoba))).find(Boolean);
    let pewnosc: Pewnosc;
    let cel: string;
    let zrodlaCelu: Set<string>;
    if (cele.size > 1) {
      // „odejście bez celu” z jednego źródła i „przyjście do X” z drugiego to nie sprzeczność, tylko doprecyzowanie
      const wGrze = [...cele.keys()].filter((c) => c !== "§poza");
      if (wGrze.length === 1 && [...cele.get("§poza")!].every((zr) => uzyte.find(([z]) => z.split(":")[0] === zr)?.[1].fakt.inny.match(/^\?$|bez klubu/i))) {
        cel = wGrze[0]; zrodlaCelu = new Set([...cele.get(cel)!, ...cele.get("§poza")!]);
        pewnosc = NIEZALEZNE(zrodlaCelu) >= 2 || zrodlaCelu.has("reczne") ? "potwierdzona" : "jedno-zrodlo";
      } else { pewnosc = "sprzeczna"; cel = [...cele.keys()][0]; zrodlaCelu = new Set(uzyte.map(([z]) => z.split(":")[0])); }
    } else {
      [cel, zrodlaCelu] = [...cele][0];
      pewnosc = !pewne.length ? "przymiarka" : NIEZALEZNE(zrodlaCelu) >= 2 || zrodlaCelu.has("reczne") ? "potwierdzona" : "jedno-zrodlo";
    }
    // fakt referencyjny: Transfermarkt (rodzaj ruchu, dane) > ręczny > 90minut
    const faktTM = uzyte.find(([z]) => z.startsWith("transfermarkt"))?.[1].fakt;
    const faktR = uzyte.find(([z]) => z.startsWith("reczne"))?.[1].fakt;
    const ref = faktR ?? faktTM ?? fakt0;
    const zr = uzyte.map(([, s]) => ({ zrodlo: s.fakt.zrodlo, url: s.fakt.url, pewny: s.fakt.pewny }));
    const data = uzyte.map(([, s]) => pierwsze.get(kluczFaktu(s.fakt)) ?? ostatnia.data).sort()[0];
    const rodzaj = (faktTM ?? ref).rodzaj;
    const RODZ: Record<string, string> = { transfer: "transfer", wypozyczenie: "wypożyczenie", powrot: "powrót z wypożyczenia", wolny: "jako wolny zawodnik", rozwiazanie: "rozwiązanie umowy", bez_klubu: "bez klubu", koniec_kariery: "koniec kariery", rezerwy: "przesunięcie do/z rezerw", junior: "z juniorów" };
    const daneZm = { rodzaj, wiek: faktTM?.dane?.wiek, kraj: faktTM?.dane?.kraj, krajKlubu: faktTM?.dane?.krajKlubu, pozS: faktTM?.dane?.pozS ?? ref.dane?.pozS ?? POZ90[fakt0.poz ?? ""], wartosc: faktTM?.dane?.wartosc, kwota: faktTM?.dane?.kwota, dataKoncaWyp: faktTM?.dane?.dataKoncaWyp, z: obecny, cel, okno: (faktTM ?? ref).okno, sezonFaktu: ostatnia.sezon, zPierwszejMigawki: data === migawki[0].data };
    if (cel === "§poza") {
      if (!obecny) continue; // już nie ma go w danych gry — nic do zrobienia
      const dokad = (faktTM ?? fakt0).inny;
      const bezKl = /^\?$|bez klubu|brak klubu/i.test(dokad) || rodzaj === "rozwiazanie";
      nowaZmiana({ rodzaj: bezKl ? "bez-klubu" : "usun-zawodnika", opis: bezKl ? `Odszedł ${fakt0.osoba} z ${obecny} — bez klubu (${RODZ[rodzaj] ?? rodzaj})` : `Odszedł ${fakt0.osoba} z ${obecny} do ${dokad} (${RODZ[rodzaj] ?? rodzaj})`, pewnosc, zrodla: zr, data, klub: obecny, osoba: fakt0.osoba, dane: daneZm });
    } else {
      if (obecny === cel) continue; // dane gry już aktualne
      nowaZmiana({ rodzaj: obecny ? "przenies-zawodnika" : "dodaj-zawodnika", opis: `Przyszedł ${fakt0.osoba} do ${cel}${obecny ? ` z ${obecny}` : ` (z ${(faktTM ?? fakt0).inny === cel ? "?" : (faktTM ?? fakt0).inny})`} — ${RODZ[rodzaj] ?? rodzaj}`, pewnosc, zrodla: zr, data, klub: cel, osoba: fakt0.osoba, dane: daneZm });
    }
  }

  // — numery na koszulkach i nowi zawodnicy z kadr (jedno źródło, chyba że ręczne) —
  const sekcje: { tytul: string; linie: string[] }[] = [];
  const uwagiKadr: string[] = [];
  for (const kd of ostatnia.kadry) {
    const kadra = r[kd.klub] ?? [];
    const zrKadry = new Map(kd.zawodnicy.map((z) => [kluczPelny(z.pelne), z]));
    for (const w of kadra) {
      const z = zrKadry.get(kluczOsoby(w[0], w[1]));
      if (z?.numer && z.numer !== w[4]) nowaZmiana({ rodzaj: "numer", opis: `Numer: ${w[0]} ${w[1]} (${kd.klub}) ${w[4] || "brak"} → ${z.numer}`, pewnosc: kd.zrodlo === "reczne" ? "potwierdzona" : "jedno-zrodlo", zrodla: [{ zrodlo: kd.zrodlo, url: kd.url }], data: ostatnia.data, klub: kd.klub, osoba: `${w[0]} ${w[1]}`, dane: { numer: z.numer } });
    }
    if (kd.zrodlo !== "transfermarkt") continue;
    const wGrze = new Set(kadra.map((w) => kluczOsoby(w[0], w[1])));
    for (const z of kd.zawodnicy) if (!wGrze.has(kluczPelny(z.pelne)) && !zmiany.some((x) => x.osoba && kluczPelny(x.osoba) === kluczPelny(z.pelne)))
      uwagiKadr.push(`${kd.klub}: w kadrze źródła jest ${z.pelne} (${z.pozS ?? "?"}, nr ${z.numer ?? "-"}) — brak w danych gry i brak transferu (junior/rezerwy?)`);
    for (const w of kadra) if (!zrKadry.has(kluczOsoby(w[0], w[1])) && !zmiany.some((x) => x.osoba && kluczPelny(x.osoba) === kluczOsoby(w[0], w[1])))
      uwagiKadr.push(`${kd.klub}: ${w[0]} ${w[1]} jest w danych gry, ale nie ma go w kadrze źródła (rezerwy/wypożyczenie bez wpisu?)`);
  }
  if (uwagiKadr.length) sekcje.push({ tytul: `Kadry ze źródła a dane gry — do ręcznego przeglądu (${uwagiKadr.length})`, linie: uwagiKadr });

  // — trenerzy (pierwszy trener: 90minut + Transfermarkt; ręczne = potwierdzenie) —
  const tr = czytajTrenerow();
  for (const k of ostatnia.kluby) {
    const f = ostatnia.trenerzy.filter((t) => t.klub === k && (t.rola ?? "trener") === "trener");
    if (!f.length) continue;
    const po = new Map<string, FaktTrenera[]>();
    for (const t of f) po.set(kluczPelny(t.trener), [...(po.get(kluczPelny(t.trener)) ?? []), t]);
    const obecny = tr[k] ? kluczOsoby(tr[k].imie, tr[k].nazwisko) : "";
    const zrodlaOs = [...po].map(([kl, l]) => ({ kl, l, zr: new Set(l.map((x) => x.zrodlo)) }));
    const zgodne = zrodlaOs.length === 1;
    for (const { kl, l, zr } of zrodlaOs) {
      if (kl === obecny) continue;
      const pew: Pewnosc = !zgodne ? "sprzeczna" : NIEZALEZNE(zr) >= 2 || zr.has("reczne") ? "potwierdzona" : "jedno-zrodlo";
      const od = l.find((x) => x.od)?.od;
      nowaZmiana({ rodzaj: "trener", opis: `Trener ${k}: ${tr[k] ? `${tr[k].imie} ${tr[k].nazwisko}` : "(brak w danych)"} → ${l[0].trener}${od ? ` (od ${od})` : ""}`, pewnosc: pew, zrodla: l.map((x) => ({ zrodlo: x.zrodlo, url: x.url })), data: od && od >= (o.od ?? "") ? od : ostatnia.data, klub: k, osoba: l[0].trener, dane: { od, kraj: l.find((x) => x.kraj)?.kraj } });
    }
  }
  // — sztaby (poza pierwszym trenerem) — dane bez odpowiednika w grze: raport + dane/sztaby.json —
  const sztaby = ostatnia.trenerzy.filter((t) => t.rola && t.rola !== "trener");
  const sztabyKlubow: Record<string, { rola: string; osoba: string; zrodla: string[] }[]> = {};
  for (const t of sztaby) {
    const l = (sztabyKlubow[t.klub] ??= []);
    const jest = l.find((x) => x.rola === t.rola && kluczPelny(x.osoba) === kluczPelny(t.trener));
    if (jest) { if (!jest.zrodla.includes(t.zrodlo)) jest.zrodla.push(t.zrodlo); } else l.push({ rola: t.rola!, osoba: t.trener, zrodla: [t.zrodlo] });
  }
  mkdirSync(WYJ_SEZONU(), { recursive: true });
  writeFileSync(join(WYJ_SEZONU(), "sztaby.json"), JSON.stringify({ data: ostatnia.data, kluby: sztabyKlubow }, null, 1));
  sekcje.push({ tytul: "Sztaby szkoleniowe i władze (dane/sztaby.json — gra nie ma jeszcze realnych sztabów E–II ligi; hak w raporcie)", linie: Object.entries(sztabyKlubow).map(([k, l]) => `${k}: ${l.map((x) => `${x.rola} ${x.osoba} [${x.zrodla.join("+")}]`).join("; ")}`) });

  // — zawężenie do wybranych klubów (--kluby): zmiany, w których klub jest celem albo źródłem —
  if (o.kluby?.length) {
    const wyb = new Set(nazwy.filter((n) => o.kluby!.some((k) => dopasujKlub(k, [n]) === n)));
    for (let i = zmiany.length - 1; i >= 0; i--) { const z = zmiany[i]; if (!(wyb.has(z.klub ?? "") || wyb.has(String(z.dane?.z ?? "")))) zmiany.splice(i, 1); }
  }
  // — przepisy i decyzja „stosowana” —
  for (const z of zmiany) {
    z.przepisy = sprawdzRuch(z);
    z.stosowana = z.rodzaj !== "uwaga" && (z.pewnosc === "potwierdzona" || (o.jednoZrodlo && z.pewnosc === "jedno-zrodlo"));
    if (z.rodzaj === "dodaj-zawodnika" || z.rodzaj === "przenies-zawodnika") if (!poziom.has(z.klub!)) z.stosowana = false;
  }
  for (const w of sprawdzWypozyczenia(zmiany)) {
    for (const z of zmiany) if (z.klub === w.klub && z.dane?.rodzaj === "wypozyczenie" && z.rodzaj === "dodaj-zawodnika") { z.przepisy!.push(`limit FIFA: ${w.liczba} wypożyczonych z zagranicy > ${w.limit} (RSTP art. 10) — wstrzymane do decyzji`); z.stosowana = false; }
  }
  const wolni = zmiany.filter((z) => z.rodzaj === "bez-klubu").map((z) => `${z.osoba} (ostatnio ${z.klub}; ${z.pewnosc})`);
  if (wolni.length) sekcje.push({ tytul: `Zawodnicy bez klubu (${wolni.length}) — mogą podpisać kontrakt także poza oknem (FIFA RSTP art. 6.1)`, linie: wolni });
  return { zmiany, ostatnia, sekcje };
}

// ═════════════════════════ 3. ZASTOSOWANIE ═════════════════════════
const sezonKontraktu = (d?: string) => { if (!d) return 0; const [, mm, rr] = d.split(".").map(Number); return mm <= 7 ? rr - 1 : rr; };

function wierszNowego(z: Zmiana, kadry: FaktKadry[]): WierszKadry {
  const { imie, nazwisko } = rozdzielOsobe(z.osoba!);
  const zk = kadry.filter((k) => k.klub === z.klub).flatMap((k) => k.zawodnicy).find((x) => kluczPelny(x.pelne) === kluczPelny(z.osoba!));
  const kraj = (zk?.kraje?.[0] ?? String(z.dane?.kraj ?? "")).replace(/^Polska$/, "");
  return [imie, nazwisko, zk?.pozS ?? String(z.dane?.pozS ?? "SP"), zk?.ur ?? "", zk?.numer ?? 0, kraj, zk?.noga ?? "", sezonKontraktu(zk?.kontraktDo), zk?.wartosc ?? Number(z.dane?.wartosc ?? 0), zk?.wzrost ?? 0];
}

export function zastosujZmiany(zmiany: Zmiana[], m: Migawka): { zastosowane: number; pominiete: string[] } {
  const r: Rostery = czytajRostery();
  const pominiete: string[] = [];
  let ile = 0;
  const znajdz = (klub: string, osoba: string) => (r[klub] ?? []).findIndex((w) => kluczOsoby(w[0], w[1]) === kluczPelny(osoba));
  const ligi = czytajLigiCentralne();
  const SZ = { 1: "ekstraklasa", 2: "1liga", 3: "2liga" } as const;
  const limit = (klub: string) => { for (const p of [1, 2, 3] as const) if (ligi[p].some((k) => k.nazwa === klub)) return przepisyKadrySzczebla(SZ[p]).limit; return 99; };
  const wolnyNumer = (klub: string, n: number) => (n && !(r[klub] ?? []).some((w) => w[4] === n) ? n : 0); // stały numer na sezon — kolizja → 0 (gra nada)
  // najpierw odejścia (zwalniają miejsca w kadrze), potem przyjścia
  const kol = (z: Zmiana) => (["usun-zawodnika", "bez-klubu"].includes(z.rodzaj) ? 0 : z.rodzaj === "przenies-zawodnika" ? 1 : 2);
  for (const z of zmiany.filter((x) => x.stosowana).sort((a, b) => kol(a) - kol(b))) {
    if ((z.rodzaj === "przenies-zawodnika" || z.rodzaj === "dodaj-zawodnika") && (r[z.klub!]?.length ?? 0) >= limit(z.klub!)) {
      pominiete.push(`${z.id}: ${z.osoba} → ${z.klub} WSTRZYMANE — kadra pełna (${r[z.klub!].length}/${limit(z.klub!)}; limit kadr/list zgłoszeń); zwolnij miejsce (odejście/rezerwy) i uruchom ponownie`);
      z.stosowana = false; continue;
    }
    if (z.rodzaj === "usun-zawodnika" || z.rodzaj === "bez-klubu") {
      const i = znajdz(z.klub!, z.osoba!); if (i < 0) { pominiete.push(`${z.id}: brak ${z.osoba} w ${z.klub}`); continue; }
      r[z.klub!].splice(i, 1); ile++;
    } else if (z.rodzaj === "przenies-zawodnika") {
      const zKlubu = String(z.dane?.z ?? ""); const i = znajdz(zKlubu, z.osoba!);
      const w = i >= 0 ? r[zKlubu].splice(i, 1)[0] : wierszNowego(z, m.kadry);
      const nowy = wierszNowego(z, m.kadry);
      w[4] = wolnyNumer(z.klub!, nowy[4] || w[4]); // numer w nowym klubie (ze źródła), bez kolizji
      (r[z.klub!] ??= []).push(w); ile++;
    } else if (z.rodzaj === "dodaj-zawodnika") {
      if (znajdz(z.klub!, z.osoba!) >= 0) { pominiete.push(`${z.id}: ${z.osoba} już jest w ${z.klub}`); continue; }
      const w = wierszNowego(z, m.kadry); w[4] = wolnyNumer(z.klub!, w[4]);
      (r[z.klub!] ??= []).push(w); ile++;
    } else if (z.rodzaj === "numer") {
      const i = znajdz(z.klub!, z.osoba!); if (i < 0) { pominiete.push(`${z.id}: brak ${z.osoba}`); continue; }
      r[z.klub!][i][4] = Number(z.dane?.numer); ile++;
    } else if (z.rodzaj === "trener") {
      const { imie, nazwisko } = rozdzielOsobe(z.osoba!);
      ustawTrenera(z.klub!, imie, nazwisko, z.dane?.od as string | undefined, KRAJ_KODU[String(z.dane?.kraj ?? "").split("/")[0]]); ile++;
    }
  }
  zapiszRostery(r);
  return { zastosowane: ile, pominiete };
}

const KRAJ_KODU: Record<string, string> = { SRB: "Serbia", CRO: "Chorwacja", SVK: "Słowacja", CZE: "Czechy", UKR: "Ukraina", ESP: "Hiszpania", POR: "Portugalia", DEN: "Dania", SWE: "Szwecja", NOR: "Norwegia", GER: "Niemcy", AUT: "Austria", NED: "Holandia", ENG: "Anglia", SCO: "Szkocja", ITA: "Włochy", FRA: "Francja", BIH: "Bośnia i Hercegowina", SLO: "Słowenia", HUN: "Węgry", LTU: "Litwa", BLR: "Białoruś", GEO: "Gruzja", MNE: "Czarnogóra", MKD: "Macedonia Północna", BUL: "Bułgaria", ROU: "Rumunia", GRE: "Grecja", BEL: "Belgia", IRL: "Irlandia", ISL: "Islandia", FIN: "Finlandia" };

// ═════════════════════════ POLECENIE ═════════════════════════
export async function polecenieTransfery(o: OpcjeTransferow): Promise<number> {
  if (!o.bezSieci) await zrobMigawke(o);
  const migawki = wczytajMigawki();
  if (!migawki.length) { console.error(`Brak migawek sezonu ${SEZON()} w ${KAT_MIGAWEK()} — uruchom bez --bez-sieci (albo \`migawka --sezon ${SEZON()}\`).`); return 2; }
  const { zmiany, ostatnia, sekcje } = planZmian(o, migawki);
  const migracja = [
    "Dane (assets/rostery-pelne.json, src/data/trenerzy.ts) czyta tylko `nowaGra` — ISTNIEJĄCE kariery mają własny stan w zapisie i NIE zmieniają się po aktualizacji; nowe dane wchodzą do nowych karier.",
    "Bezpieczna migracja (do decyzji koordynatora, nie wykonana automatycznie): krok w src/ui/zapis.ts → dla klubów AI (nie klubu gracza) przenieść realnych zawodników wg listy zmian „stosowanych” z raportu JSON (klucz: imię+nazwisko+data ur.), wolnych dopisać do s.wolni, numerów nie zmieniać w trakcie sezonu (stały numer na sezon), trenera AI podmienić tylko przy `trenerReal`. Zawodników klubu gracza NIE ruszać.",
    `Do migracji gotowa lista: ${zmiany.filter((z) => z.stosowana).length} zmian stosowanych (pole „zmiany” w raporcie JSON).`,
  ];
  const kk = konfigSezonu(SEZON() || sezonPolecenia(o));
  if (komunikatyKonfigu().length || kk.status.doPotwierdzenia.length) sekcje.unshift({ tytul: `Konfiguracja sezonu ${kk.sezon} — do potwierdzenia`, linie: [...komunikatyKonfigu(), ...kk.status.doPotwierdzenia.map((x) => `do potwierdzenia: ${x}`)] });
  const param = { sezon: kk.sezon, okno: o.okno ?? "—", od: o.od ?? "(od pierwszej migawki)", do: o.do ?? dzis(), migawka: ostatnia.data, migawek: migawki.length, jednoZrodlo: o.jednoZrodlo, gra: naGlownymDrzewie() ? "główne drzewo" : "KOPIA" };
  const nazwa = o.okno ? `scalenie_${o.okno}_${dzis()}` : `podglad_${o.od ?? "start"}_${o.do ?? dzis()}`;
  if (!o.zastosuj) {
    const p = zapiszRaport({ program: "transfery-roszady", tytul: `Transfery i roszady — (${param.od} … ${param.do})`, tryb: "na-sucho", parametry: param, zrodla: ostatnia.zrodla, zmiany, sekcje, migracja }, join(WYJ_SEZONU(), "raporty", nazwa));
    podsumuj(zmiany, p.md);
    return 0;
  }
  const przed = walidujCentralne();
  const kopia = zrobKopie([PLIKI.rostery, PLIKI.trenerzy], process.argv.slice(2).join(" "));
  const wynik = zastosujZmiany(zmiany, ostatnia);
  domknijKopie(kopia);
  const walidacja = porownajWalidacje(przed, walidujCentralne());
  const testy = testyGry(o.pelneTesty, [{ nazwa: "nadruki: numery 1–99 bez dubli, nazwiska (stroje-komplet/nadruki)", polecenie: "npx tsx scripts/stroje-komplet/nadruki.ts --bez-kadr" }]);
  sekcje.push({ tytul: "Zastosowanie", linie: [`zastosowano ${wynik.zastosowane} zmian`, ...wynik.pominiete.map((p) => "pominięto " + p)] });
  const p = zapiszRaport({ program: "transfery-roszady", tytul: `Transfery i roszady — ZASTOSOWANE (${param.od} … ${param.do})`, tryb: "zastosuj", parametry: param, zrodla: ostatnia.zrodla, zmiany, sekcje, walidacja, testy, migracja, kopia: kopia.znacznik }, join(WYJ_SEZONU(), "raporty", nazwa + "_zastosowane"));
  podsumuj(zmiany, p.md);
  console.log(`Zastosowano ${wynik.zastosowane}; kopia ${kopia.znacznik}; walidacja: ${walidacja.filter((w) => !w.startsWith("UWAGA")).length} błędów, ${walidacja.filter((w) => w.startsWith("UWAGA")).length} uwag; testy: ${testy.map((t) => `${t.nazwa} ${t.wynik.startsWith("POMINIĘTE") ? "POMINIĘTE (praca na kopii)" : t.ok ? "OK" : "BŁĄD"}`).join(", ")}`);
  return testy.every((t) => t.ok) && !walidacja.some((w) => w.startsWith("NOWE")) ? 0 : 1;
}

function podsumuj(zmiany: Zmiana[], md: string): void {
  const l = (p: Pewnosc) => zmiany.filter((z) => z.pewnosc === p).length;
  console.log(`Zmiany: potwierdzone ${l("potwierdzona")}, jedno źródło ${l("jedno-zrodlo")}, sprzeczne ${l("sprzeczna")}, przymiarki ${l("przymiarka")}; do zastosowania ${zmiany.filter((z) => z.stosowana).length}.`);
  console.log(`Ruch: ${Object.entries(STAT).map(([h, s]) => `${h} ${s.zapytania}+${s.pamiec}p${s.blokada ? " BLOKADA" : ""}`).join(", ")}`);
  console.log(`Raport: ${md}`);
}
