// Model zaufania kibiców klubu gracza — zrównoważony, z punktem równowagi i wyjaśnieniami.
//
// Dawniej: dziesiątki stałych premii +2…+4 bez wygaszania (zaufanie przyklejało się do 100 albo spadało do kilku punktów).
// Teraz zaufanie z = punkt równowagi E + wstrząsy, które wygasają:
//   • E (punkt równowagi) = baza szczebla + tabela względem OCZEKIWAŃ (prestiż klubu w lidze, cel zarządu, poprzedni sezon)
//     + forma + ceny biletów i karnety + wychowankowie w XI + zarząd (długi, inwestycje, model własności, naming, kary)
//     + pamięci, które z czasem gasną (derby, transfery, rozliczenie sezonu, sondaże, „nowa miotła”);
//   • codziennie z wraca do E (szybciej w Ekstraklasie — media i tłum; wolniej w klasie B i przy dużej liczbie karnetów);
//   • wynik meczu działa przez NIESPODZIANKĘ: punkty − punkty oczekiwane z siły rywala i boiska (symetrycznie dla serii
//     zwycięstw i porażek), derby ×1,8 i z pamięcią; malejący zwrot przy wysokim (lub niskim) poziomie;
//   • zmiany z innych modułów (akcje, wydarzenia, media, sklep…) są „pochłaniane” — z malejącym zwrotem i tygodniowym
//     limitem nasycenia, więc drobne gesty nie pompują zaufania do 100;
//   • rozliczenie sezonu względem celu: niezrealizowany cel obniża zaufanie i zostaje w pamięci kibiców na jesień.
import { BILET, CEL_PUCHARY, WIDZOWIE, silaKlubu, tabelaLigi, widzowiePoziomu } from "../swiat";
import { jestDerby } from "../derby";
import { dopKlubu, narzKlubu } from "../odmiana";
import type { Klub, Liga, StanGry, Wynik, Zawodnik } from "../types";
import { korektaKibicow } from "../trudnosc/haki";
import { przyNowejGrze } from "../resetModulow";
import type { KatZmiany, PamiecZaufania, SezonZaufania, Skladnik, StanZaufania } from "./typy";
import { swojDlaKlubu } from "../tozsamosc/pochodzenie"; // 2.1.10
import { podpisKlubow } from "../podpisKlubow";

type Z = StanGry & { kibiceZaufanie?: StanZaufania };

const cl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const r1 = (x: number) => Math.round(x * 10) / 10;
const idx = (p: number, n: number) => cl(p, 1, n) - 1;

/** Neutralna baza zaufania wg szczebla (poziom 1 = Ekstraklasa). Niżej — więcej „swoich”, mniej roszczeń. */
const BAZA = [50, 52, 54, 55, 57, 58, 59, 60, 60, 61, 61, 61];
/** Zmienność nastrojów wg szczebla: Ekstraklasa — tłum, media, portale; klasa B — sąsiedzi, którzy przyjdą i tak. */
const ZMIENNOSC = [1.25, 1.15, 1.05, 1.0, 0.95, 0.9, 0.85, 0.8, 0.8, 0.75, 0.75, 0.75];
export const bazaSzczebla = (p: number) => BAZA[idx(p, BAZA.length)];
export const zmiennosc = (p: number) => ZMIENNOSC[idx(p, ZMIENNOSC.length)];

/** Dzienne wygasanie pamięci (półokres w dniach ≈ ln 2 / (1 − f)). */
const ZANIK: Record<keyof PamiecZaufania, number> = { derby: 0.99, transfery: 0.985, sezon: 0.992, sondaze: 0.99, zarzad: 0.985, miotla: 0.97 };
const PAMIEC0: PamiecZaufania = { derby: 0, transfery: 0, sezon: 0, sondaze: 0, zarzad: 0, miotla: 0 };

export function ligaGracza(s: StanGry): Liga | undefined {
  const k = s.kluby[s.mojKlub]; if (!k) return undefined;
  return s.ligi.find((l) => l.kluby.includes(k.id)) ?? s.ligi[k.poziom - 1];
}

function nowySezonZ(s: StanGry, z: number): SezonZaufania {
  return { sezon: s.sezon, liga: ligaGracza(s)?.nazwa ?? "", start: r1(z), koniec: r1(z), min: r1(z), max: r1(z), cel: s.cel ?? "", suma: {} };
}

/** Stan modelu (leniwie). Zmiana klubu = nowy stan: kibice nowego klubu nie znają trenera, ale dają mu kredyt („nowa miotła”). */
export function stanZaufania(s: StanGry): StanZaufania {
  const x = s as Z;
  const z0 = s.zaufanieKibicow ?? 60;
  if (!x.kibiceZaufanie || x.kibiceZaufanie.v !== 1 || x.kibiceZaufanie.klubId !== s.mojKlub) {
    const stary = x.kibiceZaufanie;
    x.kibiceZaufanie = {
      v: 1, klubId: s.mojKlub, ostatnia: z0, rownowaga: z0, skladniki: [], oczekiwane: 0,
      pamiec: { ...PAMIEC0, miotla: stary ? 5 : 0 }, cena: s.cenaBiletu ?? 1, karnety: s.karnety ?? 0,
      kadra: [...(s.kluby[s.mojKlub]?.zawodnicy ?? [])], obceTydz: 0, tydz: Math.floor((s.licznikDni ?? 0) / 7),
      dziennik: [], sez: nowySezonZ(s, z0), historia: stary?.historia ?? [], sondaze: stary?.sondaze ?? [], licznik: stary?.licznik ?? 0,
    };
    if (stary && s.kluby[s.mojKlub]) {
      // kibice nowego klubu: połowa drogi między „czystą kartą” a punktem równowagi ich klubu
      const st = x.kibiceZaufanie; przeliczRownowage(s, st, true);
      const z = r1(z0 * 0.5 + st.rownowaga * 0.5); s.zaufanieKibicow = z; st.ostatnia = z; st.sez = nowySezonZ(s, z);
      zapisz(s, st, 0, "klub", `Nowy klub: kibice ${dopKlubu(s.kluby[s.mojKlub].nazwa)} dają kredyt zaufania „nowej miotle”`);
    }
  }
  const st = x.kibiceZaufanie;
  st.pamiec = { ...PAMIEC0, ...st.pamiec }; st.dziennik ??= []; st.historia ??= []; st.sondaze ??= []; st.skladniki ??= [];
  return st;
}

/** Dopisuje zmianę do dziennika (łączy powtarzalne wpisy tej samej kategorii z bieżącego tygodnia). */
export function zapisz(s: StanGry, st: StanZaufania, d: number, kat: KatZmiany, t: string): void {
  const dz = s.licznikDni ?? 0;
  st.sez.suma[kat] = r1((st.sez.suma[kat] ?? 0) + d);
  const p = st.dziennik[0];
  if (p && p.kat === kat && p.t === t && dz - p.dz < 7) { p.d = r1(p.d + d); return; }
  if (Math.abs(d) < 0.05 && kat !== "klub" && kat !== "sondaz") return;
  st.dziennik.unshift({ dz, se: s.sezon, ko: s.kolejka, d: r1(d), kat, t });
  if (st.dziennik.length > 60) st.dziennik.length = 60;
}

/** Malejący zwrot: dodatnie zmiany słabną przy wysokim zaufaniu, ujemne — przy niskim (symetrycznie). */
export function zwrot(z: number, d: number): number {
  if (d >= 0) return d * cl(Math.pow((100 - z) / 45, 1.3), 0.04, 1.25);
  return d * cl(Math.pow(z / 45, 1.3), 0.04, 1.25);
}

/** Bezpośrednia zmiana z opisem (dla modułów, które chcą, żeby gracz widział powód) — z malejącym zwrotem. */
export function zmienZaufanie(s: StanGry, d: number, kat: KatZmiany, opis: string, pelna = false): number {
  d = korektaKibicow(s, d); // engine/trudnosc (#1159): kibice wyrozumiali (Łatwy) … bezlitośni (Legendarny)
  const st = stanZaufania(s);
  pochlonObce(s, st);
  const z = s.zaufanieKibicow ?? 60;
  const ef = pelna ? d : zwrot(z, d);
  const nz = cl(z + ef, 0, 100);
  s.zaufanieKibicow = r1(nz); st.ostatnia = s.zaufanieKibicow;
  zapisz(s, st, nz - z, kat, opis);
  statSezonu(st, nz);
  return nz - z;
}

function statSezonu(st: StanZaufania, z: number) {
  st.sez.koniec = r1(z); st.sez.min = Math.min(st.sez.min, r1(z)); st.sez.max = Math.max(st.sez.max, r1(z));
}

// ——— Oczekiwania ———

/** Prestiż w lidze (jak cel zarządu): siła XI + renoma (historia, marka). */
const prestiz = (s: StanGry, id: string) => (s.kluby[id] ? silaKlubu(s, id) + (s.kluby[id].renoma ?? 0.3) * 15 : 0);

/** Miejsce, którego kibice oczekują: prestiż klubu w lidze, cel zarządu i to, gdzie klub skończył poprzedni sezon. */
export function oczekiwaneMiejsce(s: StanGry, liga?: Liga): number {
  const k = s.kluby[s.mojKlub]; liga ??= ligaGracza(s);
  if (!k || !liga) return 8;
  const ids = liga.kluby.filter((id) => s.kluby[id] && !s.kluby[id].wycofany);
  const n = Math.max(2, ids.length);
  const rank = ids.slice().sort((a, b) => prestiz(s, b) - prestiz(s, a)).indexOf(k.id) + 1 || Math.ceil(n / 2);
  const cel = s.cel === "Awans" ? 1.6 : s.cel === CEL_PUCHARY ? 3 : /Górna/.test(s.cel ?? "") ? n * 0.3 : n * 0.62;
  const ost = s.historia?.[s.historia.length - 1];
  const tenSam = ost && ost.liga === liga.nazwa ? ost.miejsce : undefined;
  // klub z historią (renoma wyraźnie ponad średnią ligi) — trybuny pamiętają lepsze czasy i chcą więcej
  const srRen = ids.reduce((a, id) => a + (s.kluby[id]?.renoma ?? 0.3), 0) / n;
  const tradycja = cl(((k.renoma ?? 0.3) - srRen) * 6, -1, 2.5);
  const w = tenSam != null ? [0.45, 0.3, 0.25] : [0.55, 0.45, 0];
  return cl(rank * w[0] + cel * w[1] + (tenSam ?? 0) * w[2] - tradycja, 1, n);
}

/** Punkty oczekiwane w meczu (0–3) z prestiżu obu klubów i boiska. */
export function punktyOczekiwane(s: StanGry, liga: Liga, mojId: string, rywalId: string, uSiebie: boolean): number {
  const ids = liga.kluby.filter((id) => s.kluby[id]);
  const n = Math.max(2, ids.length);
  const pr = ids.slice().sort((a, b) => prestiz(s, b) - prestiz(s, a));
  const rm = pr.indexOf(mojId), rr = pr.indexOf(rywalId);
  const d = rm < 0 || rr < 0 ? 0 : (rr - rm) / (n - 1);
  return cl(1.38 + 1.3 * Math.tanh(1.7 * (d + (uSiebie ? 0.1 : -0.1))), 0.15, 2.75);
}

// ——— Punkt równowagi ———

function wychowankowieWXI(s: StanGry, k: Klub): number {
  const xi = (s.taktyka?.sklad ?? []).filter((id) => k.zawodnicy.includes(id));
  const lista = (xi.length >= 7 ? xi : k.zawodnicy).map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  if (!lista.length) return 0;
  return lista.filter((z) => z.wychowanek === k.nazwa || swojDlaKlubu(z, k)).length / lista.length; // 2.1.10: także „swoi” z miasta / klubu młodzieżowego
}

/** Przelicza punkt równowagi i jego składniki. `tabela` — także człony tabeli i formy (po kolejce / przy starcie). */
export function przeliczRownowage(s: StanGry, st: StanZaufania, tabela: boolean): number {
  const k = s.kluby[s.mojKlub]; if (!k) return st.rownowaga;
  const p = k.poziom; const liga = ligaGracza(s);
  const sk: Skladnik[] = [];
  if (tabela && liga) {
    const tab = tabelaLigi(s, liga); const n = Math.max(2, tab.length);
    const oczek = oczekiwaneMiejsce(s, liga); st.oczekiwane = r1(oczek);
    const i = tab.findIndex((w) => w.klubId === k.id);
    const rozegrane = i >= 0 ? tab[i].m : 0;
    const nKol = Math.max(1, liga.terminarz.length);
    const waga = cl(rozegrane / (nKol * 0.3), 0, 1);
    if (i >= 0 && waga > 0) {
      const delta = (oczek - (i + 1)) / Math.max(4, n - 1);
      const v = 26 * Math.tanh(2.4 * delta) * waga;
      sk.push({ kat: "tabela", v: r1(v), t: `${i + 1}. miejsce przy oczekiwanym ok. ${Math.max(1, Math.round(oczek))}.` });
      const f = tab[i].forma.slice(-5);
      if (f.length >= 3) {
        const ppm = f.reduce((a, x) => a + (x === "Z" ? 3 : x === "R" ? 1 : 0), 0) / f.length;
        const oczPpm = 1 + (1 - (oczek - 1) / (n - 1));
        const vf = cl((ppm - oczPpm) * 7, -9, 9);
        sk.push({ kat: "forma", v: r1(vf), t: `forma ${f.join("")} (${ppm.toFixed(1).replace(".", ",")} pkt/mecz)` });
      }
    } else sk.push({ kat: "tabela", v: 0, t: s.okres || rozegrane === 0 ? "przed sezonem: kibice czekają na pierwsze mecze" : "za wcześnie na ocenę tabeli" });
  } else sk.push(...st.skladniki.filter((x) => x.kat === "tabela" || x.kat === "forma"));
  const tabV = sk.filter((x) => x.kat === "tabela").reduce((a, x) => a + x.v, 0);

  // ceny biletów: podwyżka boli (niżej bardziej — bilet to wydatek z domowego budżetu), wyniki ją łagodzą
  const c = s.cenaBiletu ?? 1;
  if (Math.abs(c - 1) >= 0.02) {
    const sens = p <= 1 ? 0.9 : p <= 4 ? 1 : 1.15;
    const v = c > 1 ? -22 * (c - 1) * sens * (tabV > 10 ? 0.7 : 1) : 10 * (1 - c);
    sk.push({ kat: "ceny", v: r1(v), t: c > 1 ? `bilety drożej o ${Math.round((c - 1) * 100)}%` : `bilety taniej o ${Math.round((1 - c) * 100)}%` });
  }
  const kar = s.karnety ?? 0;
  if (kar >= 0.05) sk.push({ kat: "karnety", v: r1(Math.min(4, kar * 8)), t: `${Math.round(kar * 100)}% miejsc w karnetach — wierni bywalcy` });

  // wychowankowie: niżej „swoi” znaczą więcej
  const u = wychowankowieWXI(s, k);
  const vw = cl((u - 0.15) * (p >= 5 ? 16 : 9), -3, p >= 5 ? 8 : 5);
  if (Math.abs(vw) >= 0.3) sk.push({ kat: "wychowankowie", v: r1(vw), t: `wychowankowie w składzie: ${Math.round(u * 100)}%` });

  // zarząd i klub
  const skala = widzowiePoziomu(s, idx(p, WIDZOWIE.length) + 1) * BILET[idx(p, BILET.length)] * 10;
  if (k.kasa < 0) sk.push({ kat: "zarzad", v: k.kasa < -skala ? -7 : -4, t: k.kasa < -skala ? "klub głęboko pod kreską — kibice boją się o licencję" : "klub na minusie — niepokój o finanse" });
  const ob = k.obiekty ?? ({} as Klub["obiekty"]);
  const inw = (ob.strefaKibica ?? 0) + (ob.zadaszenie ?? 0) * 0.8 + (ob.toalety ?? 0) * 0.6 + (ob.gastronomia ?? 0) * 0.3;
  if (inw >= 1) sk.push({ kat: "zarzad", v: r1(Math.min(4, inw * 0.6)), t: "infrastruktura dla kibiców (strefa, dach, sanitariaty)" });
  if ((s.budowy ?? []).length) sk.push({ kat: "zarzad", v: 1.5, t: "na stadionie trwa budowa — „coś się dzieje”" });
  if (k.wlasciciel === "stowarzyszenie") sk.push({ kat: "zarzad", v: 2, t: "klub stowarzyszenie — kibice to członkowie" });
  else if (k.wlasciciel === "inwestor") sk.push({ kat: "zarzad", v: tabV > 5 ? 0.5 : -1.5, t: "prywatny inwestor — trybuny patrzą mu na ręce" });
  if ((s.zakazTrybun ?? 0) > 0) sk.push({ kat: "zarzad", v: -3, t: "kara: zamknięte trybuny" });
  const naming = (s.sponsorzy ?? []).some((x) => x.typ === "stadionowy");
  const stary = k.zalozony ? s.sezon - k.zalozony >= 60 : false;
  if (naming && stary && p <= 5) {
    const zg = zgodaSondazu(s, "naming");
    sk.push({ kat: "zarzad", v: zg === true ? -0.5 : zg === false ? -5 : -3, t: zg === true ? "komercyjna nazwa stadionu (kibice zgodzili się w sondażu)" : zg === false ? "komercyjna nazwa stadionu WBREW sondażowi" : "komercyjna nazwa stadionu w klubie z tradycją" });
  }

  // pamięci
  const pm = st.pamiec;
  const opPam: [keyof PamiecZaufania, KatZmiany, string, string][] = [
    ["derby", "derby", "pamięć wygranych derbów", "pamięć przegranych derbów"],
    ["transfery", "transfer", "nadzieja po transferach", "żal po odejściach"],
    ["sezon", "sezon", "dobre wspomnienie poprzedniego sezonu", "niedosyt po poprzednim sezonie"],
    ["sondaze", "sondaz", "klub słucha trybun (sondaże)", "decyzje wbrew sondażom"],
    ["zarzad", "zarzad", "gesty zarządu wobec kibiców", "wpadki zarządu"],
    ["miotla", "klub", "kredyt dla nowego trenera", "kredyt dla nowego trenera"],
  ];
  for (const [kl, kat, plus, minus] of opPam) if (Math.abs(pm[kl]) >= 0.3) sk.push({ kat, v: r1(pm[kl]), t: pm[kl] > 0 ? plus : minus });

  const E = cl(bazaSzczebla(p) + sk.reduce((a, x) => a + x.v, 0), 8, 93);
  st.skladniki = sk; st.rownowaga = r1(E);
  return E;
}

// ——— Pochłanianie zmian z innych modułów ———

/** Opis źródła zmiany z innych modułów: najnowsza wiadomość o kibicach od ostatniego przeliczenia. */
function opisObcej(s: StanGry, d: number): string {
  const w = (s.wiadomosci ?? []).slice(0, 12).find((x) => /kibic|trybun|zaufanie/i.test(x.tekst ?? ""));
  if (w) {
    const t = w.tekst.replace(/^[^\p{L}„"]+/u, "").replace(/\s*\(?zaufanie[^)]*\)?\.?$/i, "").trim();
    return t.length > 90 ? t.slice(0, 88).replace(/\s+\S*$/, "") + "…" : t;
  }
  return d > 0 ? "drobne sprawy klubu (akcje, wydarzenia, media)" : "drobne zgrzyty wokół klubu";
}

export function pochlonObce(s: StanGry, st: StanZaufania): void {
  const z = s.zaufanieKibicow ?? 60;
  const raw = z - st.ostatnia;
  if (Math.abs(raw) < 0.05) { st.ostatnia = z; return; }
  const tydz = Math.floor((s.licznikDni ?? 0) / 7);
  if (tydz !== st.tydz) { st.tydz = tydz; st.obceTydz = 0; }
  let ef: number;
  if (raw > 0) {
    const limit = Math.max(0, 3 - st.obceTydz);
    const a = Math.min(raw, limit), b = raw - a;
    ef = zwrot(st.ostatnia, a * 0.75 + b * 0.2);
    st.obceTydz += raw;
  } else {
    // poważne sprawy (np. kara za nieprawidłowe zgłoszenie, sprzedaż wychowanka) bolą zawsze — przynajmniej w 60%
    const f = cl(Math.pow(st.ostatnia / 45, 1.3), raw <= -8 ? 0.6 : 0.04, 1.25);
    ef = raw * f;
  }
  const nz = cl(st.ostatnia + ef, 0, 100);
  zapisz(s, st, nz - st.ostatnia, "inne", opisObcej(s, raw));
  s.zaufanieKibicow = r1(nz); st.ostatnia = s.zaufanieKibicow;
}

// ——— Dzień ———

function wykryjTransfery(s: StanGry, st: StanZaufania, k: Klub) {
  const teraz = k.zawodnicy; const bylo = new Set(st.kadra);
  const nowi = teraz.filter((id) => !bylo.has(id)).map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const tSet = new Set(teraz);
  const odeszli = st.kadra.filter((id) => !tSet.has(id)).map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  st.kadra = [...teraz];
  if (!nowi.length && !odeszli.length) return;
  const top = teraz.map((id) => s.zawodnicy[id]?.umiej ?? 0).sort((a, b) => b - a);
  const prog = top[Math.min(4, top.length - 1)] ?? 50; // poziom 5. najlepszego
  const sr11 = top.slice(0, 11).reduce((a, b) => a + b, 0) / Math.max(1, Math.min(11, top.length));
  const vol = zmiennosc(k.poziom);
  for (const z of nowi) {
    if ((k.juniorzy ?? []).includes(z.id) || z.wychowanek === k.nazwa && z.wiek <= 19) continue; // awans z akademii — osobno
    const nad = z.umiej - sr11;
    const rywal = klubRywalaZ(s, k, z);
    if (rywal) {
      const zg = zgodaSondazu(s, "transfer", z.id);
      const d = zg === true ? -1.5 : zg === false ? -9 : -6;
      st.pamiec.transfery += d * 0.6;
      zmienZaufanie(s, d * vol, "transfer", `${z.imie} ${z.nazwisko} przychodzi z ${dopKlubu(rywal)} — ${zg === true ? "trybuny po sondażu przełknęły ten ruch" : zg === false ? "wbrew sondażowi, kibice czują się zlekceważeni" : "trybuny wrą: „z wrogiego obozu?”"}`, true);
    } else if (nad >= 2 || z.umiej >= prog + 1) {
      const d = cl(1 + nad * 0.35, 0.8, 4) * vol;
      st.pamiec.transfery += d * 0.8;
      zmienZaufanie(s, d, "transfer", `wzmocnienie: ${z.imie} ${z.nazwisko} (${Math.round(z.umiej)} OVR)`);
    }
  }
  for (const z of odeszli) {
    if (z.wychowanek === k.nazwa) continue; // sprzedaż wychowanka liczy rynek (sezon.ts) — tu bez dubla
    if (z.umiej >= prog && z.klubId) {
      const d = -cl(1.2 + (z.umiej - sr11) * 0.35, 1, 4) * vol;
      st.pamiec.transfery += d * 0.8;
      zmienZaufanie(s, d, "transfer", `odchodzi lider: ${z.imie} ${z.nazwisko}${z.klubId && s.kluby[z.klubId] ? ` (do ${dopKlubu(s.kluby[z.klubId].nazwa)})` : ""}`);
    }
  }
}

/** Klub rywala (derby / kosa), z którego zawodnik przychodzi (ostatni klub kariery), albo null. */
export function klubRywalaZ(s: StanGry, k: Klub, z: Zawodnik): string | null {
  const kar = z.kariera ?? [];
  const ost = [...kar].reverse().find((x) => x?.klub && x.klub !== k.nazwa)?.klub;
  if (!ost) return null;
  const rid = idKlubu(s, ost); if (!rid || rid === k.id) return null;
  try { return jestDerby(s, k.id, rid) ? ost : null; } catch { return null; }
}

let _nazwy: { n: string; m: Map<string, string> } | undefined;
przyNowejGrze(() => { _nazwy = undefined; }); // resetModulow: mapa nazw klubów poprzedniego świata
export function idKlubu(s: StanGry, nazwa: string): string | undefined {
  const n = podpisKlubow(s.kluby); // sesja 2: podpis klubów (zmiana nazwy klubu = nowa mapa), nie ich liczba
  if (!_nazwy || _nazwy.n !== n) { const m = new Map<string, string>(); for (const k of Object.values(s.kluby)) m.set(k.nazwa, k.id); _nazwy = { n, m }; }
  return _nazwy.m.get(nazwa);
}

/** Czy kibice zgodzili się w ostatnim ważnym sondażu na dany ruch (true/false), albo undefined (nie pytano). */
export function zgodaSondazu(s: StanGry, temat: string, klucz?: string): boolean | undefined {
  const st = (s as Z).kibiceZaufanie; if (!st) return undefined;
  const p = st.sondaze.find((x) => x.temat === temat && x.zwyciezca && (x.wazneDo ?? x.sezon) >= s.sezon && (!klucz || x.dane?.zawodnik === klucz));
  if (!p) return undefined;
  const zgoda = p.opcje[0]?.id; // pierwsza opcja każdego sondażu = „tak / zgoda na ruch”
  return p.zwyciezca === zgoda || (p.temat === "naming" && p.zwyciezca === "podwojna");
}

/** Wołane raz na dzień (dzien.ts → dalejDzien). Idempotentne w obrębie dnia. */
export function kibiceDzien(s: StanGry): void {
  const k = s.kluby[s.mojKlub]; if (!k || s.zwolniony) return;
  const st = stanZaufania(s);
  const dz = s.licznikDni ?? 0;
  if (st.ostatniDzien === dz) return;
  st.ostatniDzien = dz;
  pochlonObce(s, st);
  // ceny i karnety (zmiana z ekranu klubu lub z decyzji) — nagła podwyżka to wstrząs, stały poziom liczy równowaga
  const c = s.cenaBiletu ?? 1;
  if (Math.abs(c - st.cena) >= 0.01) {
    const dc = c - st.cena; st.cena = c;
    const d = dc > 0 ? -25 * dc * zmiennosc(k.poziom) : 10 * -dc;
    zmienZaufanie(s, d, "ceny", dc > 0 ? `podwyżka cen biletów (+${Math.round(dc * 100)}%)` : `obniżka cen biletów (−${Math.round(-dc * 100)}%)`);
  }
  const kar = s.karnety ?? 0;
  if (Math.abs(kar - st.karnety) >= 0.01) st.karnety = kar;
  wykryjTransfery(s, st, k);
  // wygasanie pamięci
  for (const kl of Object.keys(ZANIK) as (keyof PamiecZaufania)[]) { st.pamiec[kl] *= ZANIK[kl]; if (Math.abs(st.pamiec[kl]) < 0.05) st.pamiec[kl] = 0; }
  // powrót do równowagi
  const klucz = `${s.sezon}|${s.kolejka}`;
  const E = przeliczRownowage(s, st, st.ostatniaKolejka !== klucz);
  st.ostatniaKolejka = klucz;
  const z = s.zaufanieKibicow ?? 60;
  const rDzien = 0.02 * zmiennosc(k.poziom) * (1 - 0.5 * cl(kar, 0, 0.6));
  const d = (E - z) * rDzien;
  if (Math.abs(d) > 0.001) {
    const nz = cl(z + d, 0, 100);
    s.zaufanieKibicow = Math.round(nz * 100) / 100; st.ostatnia = s.zaufanieKibicow;
    zapisz(s, st, d, "rownowaga", d > 0 ? "nastroje wracają do normy (odbicie)" : "euforia opada — kibice wracają na ziemię");
  }
  statSezonu(st, s.zaufanieKibicow ?? 60);
}

// ——— Kolejka ———

/** Wynik kolejki (sezon.ts → tydzien): niespodzianka względem oczekiwań, derby, rozmiar wyniku. */
export function kibiceKolejka(s: StanGry, wyn: Wynik | undefined): void {
  const k = s.kluby[s.mojKlub]; if (!k || !wyn || s.zwolniony) return;
  const st = stanZaufania(s);
  pochlonObce(s, st);
  const liga = ligaGracza(s); if (!liga) return;
  const uSiebie = wyn.dom === k.id;
  const rywalId = uSiebie ? wyn.gosc : wyn.dom; const ryw = s.kluby[rywalId];
  const my = uSiebie ? wyn.gd : wyn.gg, oni = uSiebie ? wyn.gg : wyn.gd;
  const pkt = my > oni ? 3 : my === oni ? 1 : 0;
  const oczek = punktyOczekiwane(s, liga, k.id, rywalId, uSiebie);
  const vol = zmiennosc(k.poziom);
  let d = (pkt - oczek) * 2.0 * vol;
  const roznica = my - oni;
  if (roznica >= 3) d += 0.8 * vol; else if (roznica <= -3) d -= 1.3 * vol;
  let derby: string | null = null;
  try { derby = ryw ? jestDerby(s, wyn.dom, wyn.gosc) : null; } catch { derby = null; }
  // prawdziwe derby (miasto, region, historyczne) ważą najwięcej; „mecz podwyższonego ryzyka” (kosa, wrogie obozy) — mniej
  const kosa = !!derby && /^Mecz podwyższonego ryzyka/.test(derby);
  if (derby) {
    d *= kosa ? 1.3 : 1.8;
    const pd = (pkt === 3 ? 5 : pkt === 0 ? -5 : 0.5) * (kosa ? 0.4 : 1);
    st.pamiec.derby = cl(st.pamiec.derby * 0.8 + pd, -10, 10);
  }
  const wynTxt = `${my}:${oni}`;
  const nazwa = ryw?.nazwa ?? "rywal";
  const opis = derby && !kosa
    ? `${pkt === 3 ? "Wygrane" : pkt === 1 ? "Zremisowane" : "Przegrane"} derby z ${narzKlubu(nazwa)} ${wynTxt}`
    : kosa ? `${pkt === 3 ? "Wygrana" : pkt === 1 ? "Remis" : "Porażka"} w meczu podwyższonego ryzyka z ${narzKlubu(nazwa)} ${wynTxt}`
    : `${pkt === 3 ? "Wygrana" : pkt === 1 ? "Remis" : "Porażka"} ${uSiebie ? "u siebie" : "na wyjeździe"} z ${narzKlubu(nazwa)} ${wynTxt} (oczekiwano ok. ${oczek.toFixed(1).replace(".", ",")} pkt)`;
  zmienZaufanie(s, d, derby && !kosa ? "derby" : "wynik", opis);
  przeliczRownowage(s, st, true);
}

// ——— Sezon ———

export interface RozliczenieSezonu {
  stan: "przekroczony" | "spelniony" | "niespelniony";
  miejsce: number; n: number; wynik: "mistrz" | "awans" | "spadek" | "utrzymanie"; beniaminek?: boolean;
}

/** Rozliczenie sezonu względem celu (sezon.ts, po ocenie zarządu). Zwraca komunikat dla gracza. */
export function rozliczSezonKibicow(s: StanGry, r: RozliczenieSezonu): string {
  const k = s.kluby[s.mojKlub]; if (!k) return "";
  const st = stanZaufania(s);
  pochlonObce(s, st);
  const vol = zmiennosc(k.poziom);
  const oczek = st.oczekiwane || oczekiwaneMiejsce(s);
  const gap = (r.miejsce - oczek) / Math.max(4, r.n - 1); // + = gorzej niż oczekiwano
  let d = 0, pam = 0; const powody: string[] = [];
  if (r.stan === "przekroczony") { d += 5 + Math.max(0, -gap) * 8; pam += 7; powody.push(`cel „${s.cel}” przekroczony`); }
  else if (r.stan === "spelniony") { d += 2; pam += 3; powody.push(`cel „${s.cel}” zrealizowany`); }
  else { d -= 7 + Math.max(0, gap) * 14; pam -= 8 + Math.max(0, gap) * 8; powody.push(`cel „${s.cel}” niezrealizowany (${r.miejsce}. miejsce)`); }
  if (r.wynik === "mistrz") { d += 8; pam += 6; powody.push("mistrzostwo"); }
  else if (r.wynik === "awans") { d += 6; pam += 5; powody.push("awans"); }
  else if (r.wynik === "spadek") { d -= r.beniaminek ? 4 : 10; pam -= r.beniaminek ? 3 : 8; powody.push(r.beniaminek ? "spadek beniaminka (kibice to wybaczą szybciej)" : "spadek"); }
  st.pamiec.sezon = cl(st.pamiec.sezon * 0.3 + pam, -16, 14);
  const ef = zmienZaufanie(s, d * vol, "sezon", `Rozliczenie sezonu: ${powody.join(", ")}`, r.stan === "niespelniony" || r.wynik === "spadek");
  st.sez.stan = r.stan; st.sez.miejsce = r.miejsce; st.sez.cel = s.cel;
  st.historia.unshift({ ...st.sez, koniec: r1(s.zaufanieKibicow ?? 60) });
  if (st.historia.length > 12) st.historia.length = 12;
  st.sez = nowySezonZ(s, s.zaufanieKibicow ?? 60); st.sez.sezon = s.sezon + 1;
  const z = Math.round(s.zaufanieKibicow ?? 60);
  return `❤ Kibice po sezonie: ${powody.join(", ")} — zaufanie ${ef >= 0 ? "+" : "−"}${Math.abs(Math.round(ef))} (teraz ${z}/100, ${nastroj(z).toLowerCase()}).`;
}

// ——— Słowa dla gracza ———

export function nastroj(z: number): string {
  return z >= 85 ? "Euforia" : z >= 70 ? "Duma i zadowolenie" : z >= 57 ? "Spokój" : z >= 45 ? "Cierpliwość" : z >= 33 ? "Niepokój" : z >= 20 ? "Frustracja" : "Bunt na trybunach";
}
