// Twarze na podobieństwo (#52) — tester stabilności i spójności w czasie gry (kilka sezonów, Ekstraklasa, III liga, klasa B):
//  1. stabilność: ta sama osoba (DNA + imię i nazwisko) w tym samym wieku, roli i kraju ma IDENTYCZNE parametry twarzy i klucz
//     portretu każdego dnia (sprawdzane co tydzień); DNA zawodnika (po id) nigdy się nie zmienia; po urodzinach twarz zmienia się
//     tylko o starzenie (kształt — morfy tożsamości — prawie bez zmian);
//  2. osoby generowane (na każdym szczeblu, także bez klubu) nie są imiennikami prawdziwych osób z danych gry
//     (osobyGenerowane/realne.czyRealnaOsoba) — ani na starcie, ani po kolejnych sezonach (juniorzy z akademii, wolni,
//     regeneracja kadr AI, sztab, trenerzy): każdy imiennik to BŁĄD; cechy z data/cechyRealnych trafiają tylko do osób
//     oznaczonych jako realne (OsobaTwarzy.realna ← z.realny / trenerReal), nigdy po samym imieniu i nazwisku;
//  3. spójność 2D ↔ 3D: twarz wektorowa (karnacjaPortretu.cechyZParametrow) = portret 3D = model 3D (zawodnik3d.wyglad3D):
//     karnacja, kolor włosów, łysienie, broda — jedno źródło (twarzParametry).
//   npx tsx scripts/twarze-podobienstwo/stabilnosc_dni.ts [--sezony 3] [--co 7] [--swiaty E,III,B]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { haszDna, kluczDna, zapewnijDna, type RolaOsoby } from "../../src/engine/dna";
import { indeksKarnacji } from "../../src/engine/karnacja";
import { CECHY_REALNYCH } from "../../src/data/cechyRealnych";
import { cechyRealne, kluczPortretu, normNazwy, parametryTwarzy, type OsobaTwarzy, type ParametryTwarzy } from "../../src/ui/three/twarzParametry";
import { historiaOsoby, kluczHistorii } from "../../src/engine/generatorStarzenia/historia";
import { czyRealnaOsoba } from "../../src/engine/osobyGenerowane/realne";
import { cechyZParametrow, zarostWektorowy } from "../../src/ui/karnacjaPortretu";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const opc = (n: string, d: string) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Number(opc("--sezony", "3"));
const CO = Number(opc("--co", "7"));
const SWIATY = opc("--swiaty", "E,III,B").split(",");
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
let bledy = 0;
const blad = (t: string) => { bledy++; if (bledy <= 30) console.log("  ✗ " + t); };

interface Czlowiek { klucz: string; osoba: OsobaTwarzy; poziom: number | null; realny: boolean; id?: string; zrodlo?: string; oid?: string }
// osoby z generatora rozmów (osobowosc.osobaZKlucza): dziennikarze konferencji i ludzie klubu gracza z rozmów (prezes, kierownik, lekarz — generatorZyciaKlubu/ludzie.osobaZRozmow)
const HAK_ROZMOW = /^(konferencja|rozmow)/i, OSOBY_ROZMOW = /^(prezes|kierownik|lekarz):/;
const KSZTALT = ["nos_dl", "nos_szer", "nos_garb", "szczeka", "broda_wysun", "broda_szer", "kosci_pol", "oczy_rozstaw", "usta_szer", "glowa_szer", "uszy_wiel", "brwi_luk"];

/** Wszyscy ludzie stanu gry z imieniem i nazwiskiem + trenerzy klubów (jak scripts/karnacja/tester.ts), z poziomem klubu. */
function ludzie(s: StanGry): Czlowiek[] {
  const out = new Map<string, Czlowiek>();
  const widziane = new Set<object>();
  const poziomKlubu = (id: unknown) => (typeof id === "string" && s.kluby[id] ? s.kluby[id].poziom : null);
  const rolaZ = (sc: string, o: Record<string, unknown>): RolaOsoby => {
    if (sc.startsWith("zawodnicy")) return o.pozycja === "BR" || o.poz === "BR" ? "bramkarz" : (o.wiek as number) < 19 ? "junior" : "zawodnik";
    if (/junior|akademi|talent/i.test(sc)) return "junior";
    if (/sedzi|dyscyplin/i.test(sc)) return "sedzia";
    if (/sztab|personel|murawa|zycieKlubu|skaut/i.test(sc)) return "sztab";
    if (/sponsor|prezes/i.test(sc)) return "prezes";
    if (/dziennik|media/i.test(sc)) return "dziennikarz";
    return "inna";
  };
  // prawdziwi sędziowie szczebla centralnego (types.ts Sedziowie: wszystkie listy poza „region”) — realne osoby bez flagi realny
  const realneObiekty = new Set<object>();
  const sd = (s as unknown as { sedziowie?: Record<string, unknown[]> }).sedziowie;
  for (const [kl, l] of Object.entries(sd ?? {})) if (kl !== "region" && Array.isArray(l)) for (const o of l) if (o && typeof o === "object") realneObiekty.add(o);
  const idz = (x: unknown, sc: string, gl: number) => {
    if (!x || typeof x !== "object" || gl > 7 || widziane.has(x as object)) return;
    widziane.add(x as object);
    if (Array.isArray(x)) { for (const e of x) idz(e, sc, gl + 1); return; }
    const o = x as Record<string, unknown>;
    if (typeof o.imie === "string" && typeof o.nazwisko === "string" && o.imie.trim() && o.nazwisko.trim()) {
      const imie = o.imie.trim(), nazwisko = o.nazwisko.trim(), rola = rolaZ(sc, o);
      const dna = typeof o.dna === "number" ? o.dna >>> 0 : haszDna(kluczDna(rola, String(o.id ?? `${imie} ${nazwisko}`)));
      const kraj = String(o.kraj ?? o.narodowosc ?? "Polska") || "Polska";
      const k = `${dna}|${imie} ${nazwisko}`;
      const realny = !!(o.realny || o.real === true || realneObiekty.has(o));
      const juz = out.get(k); if (juz) { if (realny) { juz.realny = true; juz.osoba.realna = true; } } // ta sama osoba w kilku miejscach stanu (np. historia) — realny, gdy którykolwiek wpis jest realny (spadek klubu nie zmienia osoby)
      else out.set(k, { klucz: k, zrodlo: sc, oid: o.id != null ? String(o.id) : undefined, poziom: poziomKlubu(o.klubId ?? o.klub), realny, id: sc.startsWith("zawodnicy") ? String(o.id) : undefined,
        osoba: { dna, seed: `${imie} ${nazwisko}`, ...(realny ? { realna: true } : {}), wiek: typeof o.wiek === "number" ? Math.floor(o.wiek) : undefined, kraj, rola } });
    }
    for (const [kl, v] of Object.entries(o)) if (v && typeof v === "object") idz(v, gl === 0 ? kl : sc, gl + 1);
  };
  idz(s, "", 0);
  for (const kl of Object.values(s.kluby)) {
    const t = kl as unknown as { trenerImie?: string; trenerNazwisko?: string; trenerKraj?: string; trenerDna?: number; trenerReal?: boolean; poziom: number };
    if (!t.trenerNazwisko) continue;
    const seed = `${t.trenerImie ?? ""} ${t.trenerNazwisko}`.trim(), dna = t.trenerDna ?? haszDna(kluczDna("trener", seed));
    out.set(`${dna}|${seed}`, { klucz: `${dna}|${seed}`, poziom: t.poziom, realny: !!t.trenerReal, osoba: { dna, seed, ...(t.trenerReal ? { realna: true } : {}), kraj: t.trenerKraj || "Polska", rola: "trener", wiek: 48 } });
  }
  return [...out.values()];
}

/** Ślad kariery (uraz głowy → złamany nos albo blizna) to uzasadniona zmiana — ale WOLNO zmienić się tylko bliźnie i garbowi/łukowi nosa. */
const tylkoSladUrazu = (a: { p: ParametryTwarzy; h: string; hist: string }, b: { p: ParametryTwarzy; h: string; hist: string }): boolean => {
  if (a.hist === b.hist) return false;
  const czysty = (x: { p: ParametryTwarzy; h: string; hist: string }) => { const { nos_garb: _g, nos_luk: _l, ...m } = x.p.morfy as Record<string, number>; const k = x.h.split("§")[1]; return JSON.stringify({ ...x.p, markaOpaski: null, blizna: 0, morfy: m }) + (x.hist ? k.replace(`${x.hist}|`, "|") /* znacznik śladów stoi tuż przed „|” — sam ciąg mógłby trafić w skrót cech */ : k); };
  return czysty(a) === czysty(b);
};
const odcisk = (o: OsobaTwarzy) => { const p = parametryTwarzy(o); return { p, h: JSON.stringify({ ...p, markaOpaski: null }) /* logo na opasce idzie za umową na buty — nowa umowa w trakcie sezonu to nie inna twarz */ + "§" + kluczPortretu({ ...o, wiek: o.wiek ?? Math.floor(p.wiek) }) /* wpis bez wieku — wiek z rejestru DNA, twarz ta sama */.replace(/\|mo[^|]*/, "") }; };
const rgbL = (c: readonly number[]) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
const hexL = (h: string) => { const n = parseInt(h.slice(1), 16); return rgbL([((n >>> 16) & 255) / 255, ((n >>> 8) & 255) / 255, (n & 255) / 255]); };

/** Spójność 2D ↔ 3D dla jednej osoby (te same reguły co Twarz.tsx i zawodnik3d.wyglad3D). */
function spojnosc2d3d(c: Czlowiek, p: ParametryTwarzy): string | null {
  const w = cechyZParametrow(p);
  if (w.skora !== indeksKarnacji(p.skora)) return "karnacja 2D ≠ 3D";
  const l3 = rgbL(p.wlosy.map((x, i) => x + ([0.72, 0.71, 0.69][i] - x) * Math.min(1, Math.max(0, p.siwizna))));
  if (Math.abs(hexL(w.wlosy) - l3) > 0.01) return "kolor włosów 2D ≠ 3D";
  const broda3d = p.zarost >= 2 && p.zarost <= 4; // zawodnik3d.wyglad3D.zarost
  if (broda3d !== (w.zarost === 2)) return `broda 2D (${w.zarost}) ≠ 3D (${p.zarost})`;
  if (w.zarost !== zarostWektorowy(p.zarost)) return "zarost 2D";
  if ((p.lysina > 0.3) && !w.lysienie) return "łysy w 3D, z włosami w 2D";
  if (p.plec === "K" && w.zarost) return `kobieta z zarostem w 2D (${c.osoba.seed})`;
  return null;
}

for (const sw of SWIATY) {
  ustawZiarno(700 + sw.length);
  const s = cisza(() => nowaGra("Tester twarzy #52"));
  const lg = sw === "E" ? s.ligi.find((l) => l.poziom === 1)! : sw === "III" ? s.ligi.find((l) => l.poziom === 4)!
    : (s.ligi.find((l) => /klasa b/i.test(l.nazwa)) ?? [...s.ligi].sort((a, b) => b.poziom - a.poziom)[0]);
  cisza(() => rozpocznijKariere(s, lg.kluby[1]));
  const t0 = performance.now();
  const stan = new Map<string, { wiek?: number; rola?: string; kraj?: string; h: string; hist: string; p: ParametryTwarzy }>();
  const dnaId = new Map<string, number>();
  let przecieki = 0, bezCech = 0, kolizjeZCechami = 0, kolizjeHak = 0;
  let sladow = 0, porownan = 0, zmianBezPowodu = 0, urodzin = 0, maxKsztalt = 0, kolizje = 0, kolizjeStart = 0, realneZDanymi = 0, realnych = 0, niespojne = 0, sprawdzonych2d = 0;
  const kolizjePrzyklady: string[] = [], policzeni = new Set<string>(), realniZ = new Set<string>(), realneKlucze = new Set<string>();
  let d = 0, sezonow = 0;
  const kontrola = (koniec: boolean) => {
    {
      // prawdziwi zawodnicy (realny) — także ci, których klub spadł do III ligi i niżej (pozostają prawdziwymi osobami)
      // (narastająco przez całą symulację: prawdziwy zawodnik, który zniknął ze stanu — np. odszedł za granicę — w historii zostaje realny)
      for (const z of Object.values(s.zawodnicy)) if (z.realny) realniZ.add(`${z.imie.trim()} ${z.nazwisko.trim()}`);
      // najpierw osoby ze znanym wiekiem (zapisują go w rejestrze wieku DNA), potem wpisy bez wieku (historia, kolekcje), które biorą
      // wiek z rejestru — kolejność przejścia stanu nie może zmieniać twarzy (artefakt testu w dniu urodzin)
      for (const c of ludzie(s).sort((a, b) => +(a.osoba.wiek == null) - +(b.osoba.wiek == null))) {
        if (realneKlucze.has(c.klucz)) { c.realny = true; c.osoba.realna = true; } // ta sama osoba (DNA + imię i nazwisko) raz realna — zawsze realna
        // wpisy bez id (historia, kariera) prawdziwego zawodnika — realne po nazwisku; zawodnik (id) — tylko z własnej flagi
        if (!c.id && realniZ.has(c.osoba.seed)) { c.realny = true; c.osoba.realna = true; }
        if (c.id) { const a = dnaId.get(c.id); if (a != null && a !== c.osoba.dna) blad(`${lg.nazwa}: ${c.osoba.seed} (id ${c.id}) zmienił DNA w dniu ${d}`); dnaId.set(c.id, c.osoba.dna!); }
        const { p, h } = odcisk(c.osoba);
        const wiekEf = c.osoba.wiek ?? Math.floor(p.wiek); // wpis bez wieku (historia, kadry) — wiek z rejestru DNA (ta sama osoba się starzeje)
        const st = stan.get(c.klucz), hist = c.osoba.dna != null && historiaOsoby(c.osoba.dna) ? kluczHistorii(c.osoba.dna) : "";
        if (st) {
          porownan++;
          if (st.wiek === wiekEf && st.rola === c.osoba.rola && st.kraj === c.osoba.kraj) {
            if (st.h !== h && tylkoSladUrazu(st, { p, h, hist })) sladow++;
            else if (st.h !== h) { zmianBezPowodu++; if (zmianBezPowodu <= 5) { const rozne = Object.keys(p).filter((k) => JSON.stringify((p as unknown as Record<string, unknown>)[k]) !== JSON.stringify((st.p as unknown as Record<string, unknown>)[k])); blad(`${lg.nazwa}: ${c.osoba.seed} — inna twarz w dniu ${d} bez zmiany wieku/roli/kraju (${rozne.slice(0, 4).join(", ") || `klucz portretu: ${st.h.split("§")[1].slice(0, 300)} → ${h.split("§")[1].slice(0, 300)}`}; ${c.zrodlo ?? ""}${c.realny ? ", realny" : ""})`); } }
          } else if (st.wiek !== wiekEf) {
            urodzin++;
            const dk = Math.max(...KSZTALT.filter((m) => !(m === "nos_garb" && p.blizna === 3 && st.p.blizna !== 3)) /* złamany nos z kariery (historia urazów) ma zmienić garb nosa */.map((m) => Math.abs((st.p.morfy[m] ?? 0) - (p.morfy[m] ?? 0))));
            maxKsztalt = Math.max(maxKsztalt, dk);
            // zmiana kraju (np. zmiana obywatelstwa/federacji) albo roli w tym samym dniu to uzasadniona zmiana karnacji i rysów — nie „skok”
            if (dk > 0.25 && Math.abs(wiekEf - (st.wiek ?? 0)) <= 1 && st.kraj === c.osoba.kraj && st.rola === c.osoba.rola) blad(`${lg.nazwa}: ${c.osoba.seed} — skok kształtu twarzy ${dk.toFixed(2)} po urodzinach (${st.wiek}→${c.osoba.wiek}, ${st.kraj}/${st.rola}→${c.osoba.kraj}/${c.osoba.rola}; ${c.zrodlo ?? ""}${c.realny ? ", realny" : ""}; ${Object.keys(p).filter((k) => JSON.stringify((p as unknown as Record<string, unknown>)[k]) !== JSON.stringify((st.p as unknown as Record<string, unknown>)[k])).slice(0, 6).join(", ")})`);
          }
        }
        if (c.realny) realneKlucze.add(c.klucz);
        stan.set(c.klucz, { wiek: wiekEf, rola: c.osoba.rola, kraj: c.osoba.kraj, h, hist, p });
        // osoby generowane nie mogą być imiennikami realnych osób ani nosić ich cech (cechy tylko z flagi realna)
        const real = CECHY_REALNYCH[normNazwy(c.osoba.seed)];
        if (!c.realny && cechyRealne(c.osoba)) { przecieki++; if (przecieki <= 5) blad(`${lg.nazwa}: ${c.osoba.seed} — osoba generowana dostała cechy realnej osoby`); }
        if (!policzeni.has(c.klucz)) {
          policzeni.add(c.klucz);
          if (c.realny) { realnych++; if (real) realneZDanymi++; if (real && !cechyRealne(c.osoba)) bezCech++; }
          else if (czyRealnaOsoba(c.osoba.seed, "")) { // klucz „imię nazwisko” (kluczOsoby)
            // rozmówcy z generatora rozmów (dziennikarze konferencji) — moduł agenta rozmów: hak osobowosc.osobaZKlucza (uwaga, nie błąd)
            if (HAK_ROZMOW.test(c.zrodlo ?? "") || OSOBY_ROZMOW.test(c.oid ?? "")) { kolizjeHak++; if (kolizjePrzyklady.length < 14) kolizjePrzyklady.push(`${c.osoba.seed} (${c.zrodlo}${c.oid ? " " + c.oid : ""} — hak generatora rozmów)`); }
            else {
              kolizje++; if (real) kolizjeZCechami++; if (d === 0) kolizjeStart++;
              if (kolizjePrzyklady.length < 14) kolizjePrzyklady.push(`${c.osoba.seed} (${c.osoba.rola} — ${c.zrodlo || "?"}, poziom ${c.poziom ?? "—"}, dzień ${d}${c.id ? ", id " + c.id : ""})`);
            }
          }
        }
        if (d === 0 || koniec) { sprawdzonych2d++; const e = spojnosc2d3d(c, p); if (e) { niespojne++; if (niespojne <= 5) blad(`${lg.nazwa}: ${c.osoba.seed} — ${e}`); } }
      }
    }
  };
  kontrola(false);
  // kilka pełnych sezonów: dni do końca sezonu, potem nowySezon (wiek +1, transfery, awanse/spadki, nowe osoby) — kontrola co CO dni i po każdym sezonie
  while (sezonow < SEZONY) {
    let w = 0;
    while (!s.koniecSezonu && w++ < 800) {
      s.zarzad = Math.max(s.zarzad, 70); s.zwolniony = false;
      cisza(() => dalejDzien(s)); d++;
      if (d % CO === 0) kontrola(false);
    }
    cisza(() => { nowySezon(s); zapewnijDna(s); }); sezonow++; d++;
    kontrola(sezonow === SEZONY);
  }
  const dni = d;
  console.log(`\n── ${lg.nazwa} (poziom ${lg.poziom}), ${SEZONY} sez. = ${dni} dni gry, kontrola co ${CO} dni (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
  console.log(`  osób śledzonych: ${stan.size}; porównań dzień↔dzień: ${porownan}; zmian twarzy bez zmiany wieku/roli/kraju: ${zmianBezPowodu}; ślady urazów (nos, blizna): ${sladow}`);
  console.log(`  urodziny (zmiana wieku): ${urodzin}; największa zmiana kształtu twarzy po urodzinach: ${maxKsztalt.toFixed(3)}`);
  console.log(`  realne osoby w świecie: ${realnych} (z cechami z danych: ${realneZDanymi}, bez cech mimo flagi: ${bezCech}); generowani imiennicy realnych osób: ${kolizje} (w tym z cechami w danych: ${kolizjeZCechami})${kolizjePrzyklady.length ? " — " + kolizjePrzyklady.join(", ") : ""}; przecieki cech do generowanych: ${przecieki}`);
  console.log(`  spójność 2D ↔ 3D: ${sprawdzonych2d} sprawdzeń, niespójnych ${niespojne}`);
  if (zmianBezPowodu) blad(`${lg.nazwa}: ${zmianBezPowodu} zmian twarzy bez powodu`);
  // start świata (odrealnijKluby) i osoby dogenerowane w trakcie gry (bariera w generatorach + osobyGenerowane/straz.odrealnijImiennikow po sezonie) — błąd
  if (kolizjeStart) blad(`${lg.nazwa}: ${kolizjeStart} osób generowanych na starcie z imieniem i nazwiskiem realnej osoby`);
  if (kolizje - kolizjeStart) blad(`${lg.nazwa}: ${kolizje - kolizjeStart} osób dogenerowanych w trakcie gry (kolejne sezony) to imiennicy realnych osób`);
  if (kolizjeHak) console.log(`  ⚠ uwaga: ${kolizjeHak} rozmówców z generatora rozmów to imiennicy realnych osób — hak: engine/generatorRozmow/osobowosc.ts osobaZKlucza (bariera osobyGenerowane/bariera.imiennikRealnej); twarzy to nie dotyczy (cechy tylko z flagi realna)`);
  if (bezCech) blad(`${lg.nazwa}: ${bezCech} realnych osób z danymi bez cech (flaga realna nie dotarła)`);
}
console.log(bledy ? `\n✗ ${bledy} błędów` : "\n✔ OK — 0 błędów");
process.exit(bledy ? 1 : 0);
