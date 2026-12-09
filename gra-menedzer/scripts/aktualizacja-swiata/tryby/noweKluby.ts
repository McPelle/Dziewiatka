// #1160 — NOWE FIKCYJNE KLUBY z prawdziwych miejscowości (program nowego sezonu: `nowe-kluby …`).
//   pula      — pula miejscowości bez klubu w grze (OSM/PRNG/TERYT: boisko, ulice, obiekty niemieszkalne z numerem, kod,
//               gmina, powiat) + układ boisk z OSM (ten sam potok co obiekty klubów z danych: scripts/stadiony)
//   czestosc  — ile nowych / wycofanych drużyn na grupę najniższej klasy (z raportów `analiza` — porównanie list ZPN)
//   podglad   — NA SUCHO: gra zakłada nowe kluby z puli (generatorNowychKlubow + istniejące generatory), raport + herby SVG
//   --zastosuj — kopia zapasowa → zapis src/data/noweKluby.ts (pula, boiska OSM, częstość) → walidacja → `cofnij`
import { spawnSync } from "child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { zrobKopie, domknijKopie } from "../rdzen/kopia";
import { zapiszRaport, type Raport } from "../rdzen/raport";
import { KORZEN_REPO, GRA, WYJ, WYJ_SEZONU, plikGry, naGlownymDrzewie } from "../rdzen/sciezki";
import type { Zmiana } from "../rdzen/typy";
import type { CzestoscNowych, MiejscowoscPuli, ObiektOsmNowego } from "../../../src/data/noweKluby";

export const WOJ16 = ["dolnośląskie", "kujawsko-pomorskie", "lubelskie", "lubuskie", "łódzkie", "małopolskie", "mazowieckie", "opolskie", "podkarpackie", "podlaskie", "pomorskie", "śląskie", "świętokrzyskie", "warmińsko-mazurskie", "wielkopolskie", "zachodniopomorskie"];
const PLIK = "src/data/noweKluby.ts";
const kat = () => join(WYJ_SEZONU(), "nowe-kluby");
const plikWoj = (w: string) => w.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/\s+/g, "_");
const PY = (skrypt: string, args: string[]) => spawnSync("python3", ["-I", join(KORZEN_REPO, skrypt), ...args], { encoding: "utf8", timeout: 3 * 3600e3, maxBuffer: 64 << 20 });

interface DaneNowych { PULA_MIEJSCOWOSCI: Record<string, MiejscowoscPuli[]>; OSM_BOISK_NOWYCH: Record<string, ObiektOsmNowego>; CZESTOSC_NOWYCH: Record<string, CzestoscNowych> }

/** Aktualna zawartość src/data/noweKluby.ts drzewa gry (kopii albo głównego). */
function wczytajDane(): DaneNowych {
  const p = plikGry(PLIK);
  if (!existsSync(p)) return { PULA_MIEJSCOWOSCI: {}, OSM_BOISK_NOWYCH: {}, CZESTOSC_NOWYCH: {} };
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const m = require(p) as DaneNowych;
  return { PULA_MIEJSCOWOSCI: { ...m.PULA_MIEJSCOWOSCI }, OSM_BOISK_NOWYCH: { ...m.OSM_BOISK_NOWYCH }, CZESTOSC_NOWYCH: { ...m.CZESTOSC_NOWYCH } };
}

/** Wpis puli w wersji do paczki gry (src/data trafia do bundla): bez pustych pól, bez nazw obiektów, najwyżej 2 obiekty
 *  z numerem na ulicę (najpierw boisko/szkoła/remiza/świetlica) i 12 na miejscowość — silnik bierze numer tylko z nich. */
const WAGA_OB: Record<string, number> = { pitch: 9, sports_centre: 9, stadium: 9, school: 7, community_centre: 7, fire_station: 7, townhall: 6, kindergarten: 5, place_of_worship: 5, library: 5, shop: 4, post_office: 4, office: 3 };
export function odchudzWpis(e: MiejscowoscPuli): MiejscowoscPuli {
  const bezPustych = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== "")) as T;
  const naUlice = new Map<string, number>();
  const obiekty = [...e.obiekty].sort((a, b) => (WAGA_OB[b.rodzaj ?? ""] ?? 1) - (WAGA_OB[a.rodzaj ?? ""] ?? 1)).filter((o) => {
    const u = o.ulica ?? `@${o.miejsce ?? ""}`; const n = naUlice.get(u) ?? 0; naUlice.set(u, n + 1); return n < 2;
  }).slice(0, 12).map((o) => bezPustych({ ulica: o.ulica, miejsce: o.miejsce, nr: o.nr, kod: o.kod && o.kod !== e.kod ? o.kod : undefined, rodzaj: o.rodzaj }) as typeof o);
  return bezPustych({ ...e, boisko: bezPustych(e.boisko), obiekty });
}

function zapiszDane(d: DaneNowych): void {
  for (const w of Object.keys(d.PULA_MIEJSCOWOSCI)) d.PULA_MIEJSCOWOSCI[w] = d.PULA_MIEJSCOWOSCI[w].map(odchudzWpis);
  const src = readFileSync(join(KORZEN_REPO, PLIK), "utf8"); // nagłówek i typy z kodu gry (jedno źródło prawdy)
  const blok = (nazwa: string, typ: string, v: unknown) => `export const ${nazwa}: Record<string, ${typ}> = ${JSON.stringify(v, null, 0).replace(/^\{/, "{\n").replace(/\}$/, "\n}")};\n`;
  const out = src
    .replace(/export const PULA_MIEJSCOWOSCI[\s\S]*?\n\};\n/, blok("PULA_MIEJSCOWOSCI", "MiejscowoscPuli[]", d.PULA_MIEJSCOWOSCI))
    .replace(/export const OSM_BOISK_NOWYCH[\s\S]*?\n\};\n/, blok("OSM_BOISK_NOWYCH", "ObiektOsmNowego", d.OSM_BOISK_NOWYCH))
    .replace(/export const CZESTOSC_NOWYCH[\s\S]*?\n\};\n/, blok("CZESTOSC_NOWYCH", "CzestoscNowych", d.CZESTOSC_NOWYCH));
  writeFileSync(plikGry(PLIK), out);
}

/** Miejscowości z klubami (dane gry 16 województw) — wykluczane z puli. */
async function miastaZKlubami(woj: string): Promise<string[]> {
  const { wszystkieKlubyDanych } = await import("../../../src/engine/generatorPrzynaleznosci");
  return [...new Set(wszystkieKlubyDanych().filter((k) => k.woj === woj).map((k) => k.miasto))];
}

export interface OpcjeNowych { polecenie: "pula" | "czestosc" | "podglad"; woj?: string[]; zastosuj: boolean; bezSieci: boolean; limitBoisk: number; ile: number; sezon: string }

export async function polecenieNoweKluby(o: OpcjeNowych): Promise<number> {
  mkdirSync(kat(), { recursive: true });
  const woje = o.woj?.length ? o.woj : WOJ16;
  const zmiany: Zmiana[] = []; const sekcje: Raport["sekcje"] = [];
  const dane = wczytajDane();
  const nowe: DaneNowych = { PULA_MIEJSCOWOSCI: {}, OSM_BOISK_NOWYCH: {}, CZESTOSC_NOWYCH: {} };

  if (o.polecenie === "pula") {
    const cache = join(WYJ(), "pamiec-osm"); mkdirSync(cache, { recursive: true });
    for (const w of woje) {
      const we = join(kat(), `we_${plikWoj(w)}.json`), wyP = join(kat(), `pula_${plikWoj(w)}.json`), wyB = join(kat(), `boiska_${plikWoj(w)}.json`);
      writeFileSync(we, JSON.stringify({ woj: w, miastaGry: await miastaZKlubami(w), cache, bezSieci: o.bezSieci }));
      const r = PY("scripts/aktualizacja-swiata/py/pula_miejscowosci.py", [we, wyP]);
      const p = existsSync(wyP) ? JSON.parse(readFileSync(wyP, "utf8")) : { blad: r.stderr?.slice(-300) };
      if (p.blad || !p.pula?.length) { sekcje.push({ tytul: `${w}: brak puli`, linie: [p.blad ?? "0 miejscowości z pełnym prawdziwym adresem — ponów (Overpass)", ...(r.stderr ?? "").split("\n").slice(-4)] }); continue; }
      nowe.PULA_MIEJSCOWOSCI[w] = p.pula;
      // --bez-sieci: układ boisk tylko z wcześniejszego przebiegu (plik boiska_<woj>.json), bez pobierania
      const rb = o.bezSieci ? { stderr: "" } : PY("scripts/aktualizacja-swiata/py/osm_boisk_nowych.py", [wyP, wyB, String(o.limitBoisk)]);
      const b = existsSync(wyB) ? JSON.parse(readFileSync(wyB, "utf8")) as Record<string, ObiektOsmNowego> : {};
      Object.assign(nowe.OSM_BOISK_NOWYCH, b);
      const zNr = p.pula.filter((e: MiejscowoscPuli) => e.obiekty.length).length;
      sekcje.push({ tytul: `${w}: pula ${p.pula.length} miejscowości`, linie: [
        `miejscowości w OSM: ${p.miejscowosci}, boisk: ${p.boiska}, z klubem w grze: ${p.zKlubemWGrze}, kandydaci z boiskiem: ${p.zBoiskiem}`,
        `w puli (kod + gmina + powiat + ulica/obiekt): ${p.pula.length}; z obiektem niemieszkalnym z numerem: ${zNr}; boiska z układem OSM: ${Object.keys(b).length}`,
        ...(rb.stderr ?? "").split("\n").filter((l) => /bez danych|gotowe/.test(l)).slice(-2),
        ...p.pula.slice(0, 8).map((e: MiejscowoscPuli) => `· ${e.m} (gm. ${e.gmina}, ${e.powiat}, ${e.kod}) — boisko ${e.boisko.osm}${e.ulicaPrzyBoisku ? ", ul. " + e.ulicaPrzyBoisku : ""}; ulic ${e.ulice.length}, obiektów ${e.obiekty.length}; okręg: ${e.sasiad}`),
      ] });
      zmiany.push({ id: `N${zmiany.length + 1}`, rodzaj: "uwaga", opis: `Pula nowych klubów: ${w} — ${p.pula.length} prawdziwych miejscowości, ${Object.keys(b).length} boisk z OSM`, pewnosc: "potwierdzona", zrodla: [{ zrodlo: "osm", url: "https://overpass-api.de (ODbL)" }], stosowana: true, dane: { woj: w, pula: p.pula.length } });
    }
  }

  if (o.polecenie === "czestosc") {
    const { poziomLigi, wojLigiDanych } = await import("../../../src/engine/generatorPrzynaleznosci");
    const { indeksGrup } = await import("../rdzen/plikiLig");
    const grupy = indeksGrup();
    // raporty `analiza` wszystkich sezonów w katalogu programu
    const raporty = existsSync(WYJ()) ? readdirSync(WYJ()).filter((d) => /^\d{4}-\d\d$/.test(d)).flatMap((d) => { const r = join(WYJ(), d, "raporty"); return existsSync(r) ? readdirSync(r).filter((f) => /^sezon_\d{4}-\d\d\.json$/.test(f)).map((f) => ({ sez: d, p: join(r, f) })) : []; }) : [];
    for (const w of woje) {
      const gr = grupy.filter((g) => wojLigiDanych(g.liga) === w);
      const najn = Math.max(0, ...gr.map((g) => poziomLigi(g.liga) ?? 0));
      const grNajn = gr.filter((g) => poziomLigi(g.liga) === najn).map((g) => g.liga);
      if (!grNajn.length) continue;
      let nw = 0, wy = 0; const sezony: string[] = [];
      for (const r of raporty) {
        const j = JSON.parse(readFileSync(r.p, "utf8")) as { zmiany: Zmiana[]; parametry: { woj?: string } };
        if (j.parametry.woj && !String(j.parametry.woj).split(",").includes(w)) continue;
        const naNajn = (z: Zmiana) => (z.dane?.woj === w) && grNajn.includes(String(z.dane?.liga ?? z.dane?.grupa ?? "")) ;
        const n = j.zmiany.filter((z) => z.rodzaj === "klub-nowy" && naNajn(z) && z.pewnosc !== "sprzeczna").length;
        const x = j.zmiany.filter((z) => z.rodzaj === "klub-wycofany" && naNajn(z) && z.pewnosc !== "sprzeczna").length;
        if (!j.zmiany.some((z) => z.dane?.woj === w)) continue; // sezon bez danych dla województwa
        nw += n; wy += x; sezony.push(r.sez.replace("-", "/"));
      }
      if (!sezony.length) { sekcje.push({ tytul: `${w}: brak danych`, linie: [`Brak raportów „analiza” z tym województwem — częstość zostaje (${dane.CZESTOSC_NOWYCH[w] ? "zmierzona wcześniej" : "model gry 0,6/grupę"}). Uruchom: analiza --sezon … --woj ${w}`] }); continue; }
      const c: CzestoscNowych = { nowe: +(nw / sezony.length / grNajn.length).toFixed(3), wycofane: +(wy / sezony.length / grNajn.length).toFixed(3), sezony, zrodlo: "listy ZPN (regiowyniki.pl + 90minut.pl) — porównanie sezon do sezonu, raporty `analiza`" };
      nowe.CZESTOSC_NOWYCH[w] = c;
      sekcje.push({ tytul: `${w}: częstość`, linie: [`najniższy szczebel: poziom ${najn}, grup: ${grNajn.length}; sezony: ${sezony.join(", ")}`, `nowe drużyny: ${nw} → ${c.nowe}/grupę/sezon; wycofane: ${wy} → ${c.wycofane}/grupę/sezon`] });
    }
  }

  if (o.polecenie === "podglad") return podglad(o, dane);

  // podsumowanie, ewentualne zastosowanie (tylko kopia drzewa gry — na głównym drzewie wymaga świadomej zgody: --zastosuj)
  const scal: DaneNowych = { PULA_MIEJSCOWOSCI: { ...dane.PULA_MIEJSCOWOSCI, ...nowe.PULA_MIEJSCOWOSCI }, OSM_BOISK_NOWYCH: { ...dane.OSM_BOISK_NOWYCH, ...nowe.OSM_BOISK_NOWYCH }, CZESTOSC_NOWYCH: { ...dane.CZESTOSC_NOWYCH, ...nowe.CZESTOSC_NOWYCH } };
  writeFileSync(join(kat(), `${o.polecenie}_wynik.json`), JSON.stringify(nowe, null, 1));
  let kopia: string | undefined;
  if (o.zastosuj && (Object.keys(nowe.PULA_MIEJSCOWOSCI).length || Object.keys(nowe.CZESTOSC_NOWYCH).length)) {
    const m = zrobKopie([PLIK], `nowe-kluby ${o.polecenie} --zastosuj ${woje.join(",")}`);
    zapiszDane(scal); domknijKopie(m); kopia = m.znacznik;
  }
  const r: Raport = { tytul: `Nowe kluby (#1160) — ${o.polecenie} ${o.sezon}`, tryb: kopia ? "zastosuj" : "na-sucho", parametry: { sezon: o.sezon, woj: woje.join(","), gra: naGlownymDrzewie() ? "GŁÓWNE DRZEWO" : GRA() }, zrodla: [], zmiany, sekcje, kopia, program: "nowy-sezon" };
  const pl = zapiszRaport(r, join(WYJ_SEZONU(), "raporty", `nowe-kluby_${o.polecenie}_${new Date().toISOString().slice(0, 10)}`));
  console.log(sekcje.map((s) => `${s.tytul}\n  ${s.linie.join("\n  ")}`).join("\n"));
  console.log(`\nRaport: ${pl.md}${kopia ? `\nZASTOSOWANO w ${plikGry(PLIK)} (kopia ${kopia}; cofnij: npx tsx scripts/nowy-sezon/index.ts cofnij --sezon ${o.sezon} ${kopia})` : "\nNA SUCHO — dane gry bez zmian (--zastosuj zapisze src/data/noweKluby.ts z kopią zapasową)."}`);
  return 0;
}

/** Podgląd: nowa gra w pamięci, pula z drzewa gry (albo z wyników `pula`), zakładanie klubów istniejącym silnikiem. */
async function podglad(o: OpcjeNowych, dane: DaneNowych): Promise<number> {
  const D = await import("../../../src/data/noweKluby");
  // pula: dane drzewa gry + niezastosowane wyniki `pula` z katalogu programu (podgląd przed --zastosuj)
  for (const w of WOJ16) {
    const p = join(kat(), `pula_${plikWoj(w)}.json`), b = join(kat(), `boiska_${plikWoj(w)}.json`);
    const pula = dane.PULA_MIEJSCOWOSCI[w] ?? (existsSync(p) ? JSON.parse(readFileSync(p, "utf8")).pula : undefined);
    if (pula?.length) D.PULA_MIEJSCOWOSCI[w] = pula;
    if (existsSync(b)) Object.assign(D.OSM_BOISK_NOWYCH, JSON.parse(readFileSync(b, "utf8")));
  }
  Object.assign(D.OSM_BOISK_NOWYCH, dane.OSM_BOISK_NOWYCH); Object.assign(D.CZESTOSC_NOWYCH, dane.CZESTOSC_NOWYCH);
  const { probaNowychKlubow } = await import("./noweKlubyProba");
  const wynik = probaNowychKlubow(o.woj?.length ? o.woj : Object.keys(D.PULA_MIEJSCOWOSCI), o.ile, join(kat(), "podglad"));
  const sekcje = wynik.map((w) => ({ tytul: `${w.woj} — ${w.liga}`, linie: w.kluby.length ? w.kluby.map((k) => `${k.nazwa} · ${k.adres} · gm. ${k.gmina}, pow. ${k.powiat} · ${k.stadion} (${k.pojemnosc} miejsc, ${k.murawa}${k.osm3d ? ", układ OSM 3D" : ""}) · zał. ${k.zalozony} · kadra ${k.kadra}, trener ${k.trener} · herb ${k.herbPlik}`) : [w.powod ?? "brak"] }));
  const r: Raport = { tytul: `Nowe kluby (#1160) — podgląd ${o.sezon}`, tryb: "na-sucho", parametry: { sezon: o.sezon, ile: o.ile }, zrodla: [], zmiany: [], sekcje, program: "nowy-sezon" };
  const pl = zapiszRaport(r, join(WYJ_SEZONU(), "raporty", `nowe-kluby_podglad_${new Date().toISOString().slice(0, 10)}`));
  console.log(sekcje.map((s) => `${s.tytul}\n  ${s.linie.join("\n  ")}`).join("\n"));
  console.log(`\nNA SUCHO — gra w pamięci, dane gry bez zmian. Herby: ${join(kat(), "podglad")} · raport: ${pl.md}`);
  return wynik.some((w) => w.kluby.length) ? 0 : 1;
}
