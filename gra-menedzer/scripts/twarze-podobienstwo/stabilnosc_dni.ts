// Twarze na podobieństwo (#52) — tester stabilności i spójności w czasie gry (kilka sezonów, Ekstraklasa, III liga, klasa B):
//  1. stabilność: ta sama osoba (DNA + imię i nazwisko) w tym samym wieku, roli i kraju ma IDENTYCZNE parametry twarzy i klucz
//     portretu każdego dnia (sprawdzane co tydzień); DNA zawodnika (po id) nigdy się nie zmienia; po urodzinach twarz zmienia się
//     tylko o starzenie (kształt — morfy tożsamości — prawie bez zmian);
//  2. osoby generowane (od III ligi w dół, kluby bez prawdziwych składów) nie dostają cech realnych osób (kolizja imienia
//     i nazwiska z mapą CECHY_REALNYCH), a realne osoby E–II liga dostają je tylko z danych;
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
import { kluczPortretu, normNazwy, parametryTwarzy, type OsobaTwarzy, type ParametryTwarzy } from "../../src/ui/three/twarzParametry";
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

interface Czlowiek { klucz: string; osoba: OsobaTwarzy; poziom: number | null; realny: boolean; id?: string }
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
      const juz = out.get(k); if (juz) { if (o.realny) juz.realny = true; } // ta sama osoba w kilku miejscach stanu (np. historia) — realny, gdy którykolwiek wpis jest realny (spadek klubu nie zmienia osoby)
      else out.set(k, { klucz: k, poziom: poziomKlubu(o.klubId ?? o.klub), realny: !!o.realny, id: sc.startsWith("zawodnicy") ? String(o.id) : undefined,
        osoba: { dna, seed: `${imie} ${nazwisko}`, wiek: typeof o.wiek === "number" ? Math.floor(o.wiek) : undefined, kraj, rola } });
    }
    for (const [kl, v] of Object.entries(o)) if (v && typeof v === "object") idz(v, gl === 0 ? kl : sc, gl + 1);
  };
  idz(s, "", 0);
  for (const kl of Object.values(s.kluby)) {
    const t = kl as unknown as { trenerImie?: string; trenerNazwisko?: string; trenerKraj?: string; trenerDna?: number; trenerReal?: boolean; poziom: number };
    if (!t.trenerNazwisko) continue;
    const seed = `${t.trenerImie ?? ""} ${t.trenerNazwisko}`.trim(), dna = t.trenerDna ?? haszDna(kluczDna("trener", seed));
    out.set(`${dna}|${seed}`, { klucz: `${dna}|${seed}`, poziom: t.poziom, realny: !!t.trenerReal, osoba: { dna, seed, kraj: t.trenerKraj || "Polska", rola: "trener", wiek: 48 } });
  }
  return [...out.values()];
}

const odcisk = (o: OsobaTwarzy) => { const p = parametryTwarzy(o); return { p, h: JSON.stringify(p) + "§" + kluczPortretu(o) }; };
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
  const stan = new Map<string, { wiek?: number; rola?: string; kraj?: string; h: string; p: ParametryTwarzy }>();
  const dnaId = new Map<string, number>();
  let porownan = 0, zmianBezPowodu = 0, urodzin = 0, maxKsztalt = 0, kolizje = 0, kolizjeStart = 0, realneZDanymi = 0, realnych = 0, niespojne = 0, sprawdzonych2d = 0;
  const kolizjePrzyklady: string[] = [], policzeni = new Set<string>();
  let d = 0, sezonow = 0;
  const kontrola = (koniec: boolean) => {
    {
      // prawdziwi zawodnicy (realny) — także ci, których klub spadł do III ligi i niżej (pozostają prawdziwymi osobami)
      const realniZ = new Set(Object.values(s.zawodnicy).filter((z) => z.realny).map((z) => `${z.imie.trim()} ${z.nazwisko.trim()}`));
      for (const c of ludzie(s)) {
        if (realniZ.has(c.osoba.seed)) c.realny = true;
        if (c.id) { const a = dnaId.get(c.id); if (a != null && a !== c.osoba.dna) blad(`${lg.nazwa}: ${c.osoba.seed} (id ${c.id}) zmienił DNA w dniu ${d}`); dnaId.set(c.id, c.osoba.dna!); }
        const { p, h } = odcisk(c.osoba);
        const st = stan.get(c.klucz);
        if (st) {
          porownan++;
          if (st.wiek === c.osoba.wiek && st.rola === c.osoba.rola && st.kraj === c.osoba.kraj) {
            if (st.h !== h) { zmianBezPowodu++; if (zmianBezPowodu <= 5) blad(`${lg.nazwa}: ${c.osoba.seed} — inna twarz w dniu ${d} bez zmiany wieku/roli/kraju`); }
          } else if (st.wiek !== c.osoba.wiek) {
            urodzin++;
            const dk = Math.max(...KSZTALT.map((m) => Math.abs((st.p.morfy[m] ?? 0) - (p.morfy[m] ?? 0))));
            maxKsztalt = Math.max(maxKsztalt, dk);
            if (dk > 0.25 && Math.abs((c.osoba.wiek ?? 0) - (st.wiek ?? 0)) <= 1) blad(`${lg.nazwa}: ${c.osoba.seed} — skok kształtu twarzy ${dk.toFixed(2)} po urodzinach`);
          }
        }
        stan.set(c.klucz, { wiek: c.osoba.wiek, rola: c.osoba.rola, kraj: c.osoba.kraj, h, p });
        // osoby generowane nie mogą nosić cech realnej osoby
        const real = CECHY_REALNYCH[normNazwy(c.osoba.seed)];
        if (!policzeni.has(c.klucz)) {
          policzeni.add(c.klucz);
          if (c.realny) { realnych++; if (real) realneZDanymi++; }
          else if (real && c.poziom != null && c.poziom >= 4) { kolizje++; if (d === 0) kolizjeStart++; if (kolizjePrzyklady.length < 5) kolizjePrzyklady.push(`${c.osoba.seed} (poziom ${c.poziom}, dzień ${d}${c.id ? ", id " + c.id : ""})`); }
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
  console.log(`  osób śledzonych: ${stan.size}; porównań dzień↔dzień: ${porownan}; zmian twarzy bez zmiany wieku/roli/kraju: ${zmianBezPowodu}`);
  console.log(`  urodziny (zmiana wieku): ${urodzin}; największa zmiana kształtu twarzy po urodzinach: ${maxKsztalt.toFixed(3)}`);
  console.log(`  realne osoby w świecie: ${realnych} (z cechami z danych: ${realneZDanymi}); generowani (III liga↓) z imieniem i nazwiskiem realnej osoby z danymi: ${kolizje}${kolizjePrzyklady.length ? " — " + kolizjePrzyklady.join(", ") : ""}`);
  console.log(`  spójność 2D ↔ 3D: ${sprawdzonych2d} sprawdzeń, niespójnych ${niespojne}`);
  if (zmianBezPowodu) blad(`${lg.nazwa}: ${zmianBezPowodu} zmian twarzy bez powodu`);
  // start świata (swiat.ts/odrealnijKluby) — błąd; osoby dogenerowane w trakcie gry (nowe sezony) — uwaga dla właściciela generatora (hak w raporcie #52)
  if (kolizjeStart) blad(`${lg.nazwa}: ${kolizjeStart} osób generowanych na starcie z imieniem i nazwiskiem realnej osoby`);
  else if (kolizje) console.log(`  ⚠ uwaga: ${kolizje} osób dogenerowanych w trakcie gry nosi imię i nazwisko realnej osoby z danymi (twarz dziedziczy jej cechy) — generator nowych osób sezonu bez bariery czyRealnaOsoba`);
}
console.log(bledy ? `\n✗ ${bledy} błędów` : "\n✔ OK — 0 błędów");
process.exit(bledy ? 1 : 0);
