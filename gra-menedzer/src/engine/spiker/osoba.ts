// S1 (2.1.18) — spiker każdego klubu: wymyślona osoba (ludzie świata, funkcja „spiker”), stała dla stadionu gospodarza.
// Unikalność jak u komentatorów (KOMENTATORZY_PLAN §9): stałe DNA, cechy w skali 1–20, styl, własne powiedzonka, pamięć
// (z danych gry: od kiedy przy mikrofonie, bilans z rywalem, frekwencja sezonu). Warunki nagłośnienia wg szczebla.
// Filtr prawdziwych nazwisk: imię i nazwisko spikera nie może się pokryć z prawdziwą osobą w danych gry (realni zawodnicy,
// trenerzy, sędziowie i obserwatorzy ZPN) — wtedy wymyślony zastępca z generatora osób. Czysty silnik (oba tryby, 4 kariery).
import type { StanGry } from "../types";
import { haszDna, losDna } from "../dna";
import { osobaSwiata, zapewnijLudziKlubu, type OsobaSwiata } from "../ludzieSwiata";
import { imieZSzerokiejPuli, osobaZKlucza } from "../generatorRozmow/osobowosc";
import { indeksImion } from "../osobyGenerowane/indeks";
import { wolneImieWSwiecie } from "../osobyGenerowane/unikalnosc";
import { szczebelPoziomu, type Szczebel } from "../obsadaSedziowska";
import { OBSERWATORZY_ZPN, REALNI_ZPN } from "../../data/sedziowieZpnRealni";
import { NARODOWOSCI } from "../../data/narodowosci";
import { JEZYK_KRAJU as JEZYK_KRAJU_OS } from "./jezyki";
import { zajetaWSwiecie, zajmijWSwiecie, zarejestrujZrodloOsob } from "../osobyGenerowane/indeks";

export type StylSpikera = "showman" | "klasyczny" | "rzeczowy" | "ludowy" | "kibic";
export type Naglosnienie = "pelne" | "skromne" | "megafon";
export interface CechySpikera { temperament: number; humor: number; gadatliwosc: number; dokladnosc: number; patos: number; lokalnosc: number }
export interface SpikerKlubu {
  klubId: string; kto: string; imie: string; nazwisko: string; plec: "M" | "K"; wiek: number; dna: number; region?: string;
  od?: number; cechy: CechySpikera; styl: StylSpikera;
  /** własne zwroty (składane z DNA — nikt nie mówi identycznie): okrzyk przy golu, prośba o doping, pożegnanie */
  zwroty: { gol: string; doping: string; pozegnanie: string; brawa: string };
  /** wolontariusz klubu (najniższa klasa) */ wolontariusz: boolean;
  /** głos: stałe przesunięcie wysokości i tempa (ponad profil osoby z generatora głosów) */ glos: { ton: number; tempo: number };
  /** S7: spiker gospodarza za granicą — miejscowy, mówi w języku kraju (klucz zestawu z jezyki.ts) */ jezyk?: string; kraj?: string;
  /** S8 / test głosu: nagłośnienie tego meczu (filtr głosu) i mecz młodzieżowy (spokojny ton) — ustawia spikerMeczu */ naglosnienie?: Naglosnienie; mlodziez?: boolean;
}
export interface WarunkiNaglosnienia { naglosnienie: Naglosnienie; telebim: boolean; opis: string }

const STYLE: StylSpikera[] = ["showman", "klasyczny", "rzeczowy", "ludowy", "kibic"];
export const NAZWA_STYLU: Record<StylSpikera, string> = { showman: "showman", klasyczny: "klasyczny, z patosem", rzeczowy: "rzeczowy", ludowy: "swojski, z humorem", kibic: "kibic z mikrofonem" };

/** Warunki wg szczebla (model gry z regulaminów — README): Ekstraklasa i puchary — pełne nagłośnienie i telebim; ligi centralne —
 *  pełne nagłośnienie; ligi regionalne — skromne głośniki; klasa C — wolontariusz z megafonem. */
export function warunkiNaglosnienia(s: StanGry, poziom: number, puchar?: { nazwa: string }): WarunkiNaglosnienia {
  let sz: Szczebel = "ekstraklasa"; try { sz = szczebelPoziomu(s, poziom); } catch { /* świat bez lig */ }
  const pucharDuzy = !!puchar && /Liga (Mistrzów|Europy|Konferencji)|Superpuchar|Puchar Polski/.test(puchar.nazwa) && (sz === "ekstraklasa" || sz === "1liga" || /Liga /.test(puchar.nazwa));
  if (sz === "ekstraklasa" || pucharDuzy) return { naglosnienie: "pelne", telebim: true, opis: "pełne nagłośnienie stadionu i telebim" };
  if (sz === "1liga" || sz === "2liga" || sz === "3liga") return { naglosnienie: "pelne", telebim: false, opis: "nagłośnienie stadionu" };
  if (sz === "C") return { naglosnienie: "megafon", telebim: false, opis: "wolontariusz z megafonem" };
  return { naglosnienie: "skromne", telebim: false, opis: "kilka głośników na słupach" };
}

const _real = new WeakMap<object, Set<string>>();
const norm = (i: string, n: string) => `${i} ${n}`.toLocaleLowerCase("pl").replace(/\s+/g, " ").trim();
/** Zbiór prawdziwych osób w danych gry (imię + nazwisko). */
export function prawdziweOsoby(s: StanGry): Set<string> {
  const c = _real.get(s); if (c) return c;
  const z = new Set<string>();
  for (const l of Object.values(REALNI_ZPN)) for (const x of l) z.add(norm(x.i, x.n));
  for (const l of Object.values(OBSERWATORZY_ZPN)) for (const x of l) z.add(norm(x.i, x.n));
  for (const p of Object.values(s.zawodnicy ?? {})) if (p.realny) z.add(norm(p.imie, p.nazwisko));
  for (const k of Object.values(s.kluby ?? {})) if (k.trenerReal && k.trenerImie && k.trenerNazwisko) z.add(norm(k.trenerImie, k.trenerNazwisko));
  _real.set(s, z); return z;
}
export const nazwiskoPrawdziwe = (s: StanGry, imie: string, nazwisko: string) => prawdziweOsoby(s).has(norm(imie, nazwisko));

const cz = <T,>(r: () => number, t: readonly T[]) => t[Math.floor(r() * t.length) % t.length];
const cecha = (r: () => number) => 1 + Math.floor(r() * 20);

function zwrotySpikera(r: () => number, styl: StylSpikera, kd: string) {
  const golA = { showman: ["Gooool! Gooool!", "Jest! Jest! Jest!", "Co za gol, Proszę Państwa!"], klasyczny: ["Proszę Państwa, bramka!", "Szanowni Państwo, gol!"], rzeczowy: ["Bramka.", "Gol dla gospodarzy."], ludowy: ["No i jest, panie, jest!", "Siedzi w siatce!"], kibic: ["Jeeest! Nasi strzelają!", "Gol! Cały stadion, w górę ręce!"] }[styl];
  const dop = { showman: ["Głośniej! Niech nas słychać w całym mieście!", "Cały stadion — brawa!"], klasyczny: ["Prosimy o gorący, sportowy doping.", "Wspierajmy naszą drużynę!"], rzeczowy: ["Prosimy o sportowy doping.", "Zachęcamy do dopingu."], ludowy: ["Krzyczymy, ile sił w płucach, sąsiad też!", "No, kochani, pomóżmy chłopakom!"], kibic: [`Cały stadion: ${kd}!`, "Nie siadamy, śpiewamy!"] }[styl];
  const poz = { showman: ["Do zobaczenia przy kolejnym meczu — będzie się działo!", "Dziękuję, byliście wspaniali!"], klasyczny: ["Dziękujemy i zapraszamy na kolejne spotkanie.", "Do zobaczenia, Szanowni Państwo."], rzeczowy: ["Dziękujemy. Do zobaczenia.", "Prosimy o spokojne opuszczanie obiektu."], ludowy: ["Szerokiej drogi do domu i do zobaczenia!", "Bezpiecznego powrotu, do następnego!"], kibic: [`Zawsze z ${kd}! Do zobaczenia!`, "Do następnego meczu — jak zawsze razem!"] }[styl];
  const br = { showman: ["Wielkie brawa!", "Owacja na stojąco!"], klasyczny: ["Brawa dla schodzącego.", "Podziękujmy oklaskami."], rzeczowy: ["Dziękujemy za grę.", ""], ludowy: ["Klaszczemy, nie żałujemy rąk!", "Brawa, brawa!"], kibic: ["Brawa dla naszego!", "Cały stadion dziękuje!"] }[styl];
  return { gol: cz(r, golA), doping: cz(r, dop), pozegnanie: cz(r, poz), brawa: cz(r, br) };
}

const _cache = new WeakMap<object, Map<string, SpikerKlubu>>();
/** Minimalna odległość (suma różnic 6 cech 1–20) między charakterami dwóch spikerów — nikt nie ma „prawie takiego samego” charakteru. */
export const ODLEGLOSC_CHARAKTERU = 4;
export const CECHY_SPIKERA: (keyof CechySpikera)[] = ["temperament", "humor", "gadatliwosc", "dokladnosc", "patos", "lokalnosc"];
export const odlegloscCech = (a: CechySpikera, b: CechySpikera) => CECHY_SPIKERA.reduce((x, c) => x + Math.abs(a[c] - b[c]), 0);
interface ProfilSpikera { cechy: CechySpikera; n: number; imie: string; nazwisko: string }
/** Zapis gry: przydzielone profile spikerów (klucz: id osoby świata albo „k:<klubId>”) — raz przydzielony charakter jest stały. */
const profile = (s: StanGry): Record<string, ProfilSpikera> => (((s as StanGry & { spikerzy?: { profile: Record<string, ProfilSpikera> } }).spikerzy ??= { profile: {} }).profile);
const cechyZ = (dna: number, n: number): CechySpikera => { const r = losDna(haszDna(`spiker-charakter:${dna}${n ? `#${n}` : ""}`)); return { temperament: cecha(r), humor: cecha(r), gadatliwosc: cecha(r), dokladnosc: cecha(r), patos: cecha(r), lokalnosc: cecha(r) }; };

/** Wspólna ścieżka imienia NOWEGO spikera (11×11, hala, plaża — sesja 7 + S3, 2.1.23): wąska pula zastępców (osobaZKlucza) →
 *  szeroka pula (imieZSzerokiejPuli) → wolneImieWSwiecie. Spiker, któremu wystarczy wąska pula, ma imię jak dotąd; `tylkoWaska` —
 *  dopisywany profil starego zapisu (bez szerokiej puli, imię jak wcześniej). */
function wolneImieSpikera(s: StanGry, baza: string, start: { imie: string; nazwisko: string; plec: "M" | "K" }, zajete: (i: string, n: string) => boolean, kluczWolnego: string, tylkoWaska = false): { imie: string; nazwisko: string } {
  let imie = start.imie, nazwisko = start.nazwisko;
  for (let n = 1; n < 200 && zajete(imie, nazwisko); n++) { const z = osobaZKlucza(`${baza}:zastepca:${n}`, start.plec === "K" ? 1 : 0); imie = z.imie; nazwisko = z.nazwisko; }
  if (tylkoWaska || !zajete(imie, nazwisko)) return { imie, nazwisko };
  for (let n = 1; n < 400 && zajete(imie, nazwisko); n++) { const z = imieZSzerokiejPuli(`${baza}:szer:${n}`, start.plec); imie = z.imie; nazwisko = z.nazwisko; }
  if (zajete(imie, nazwisko)) { const w = wolneImieWSwiecie(s, kluczWolnego, { imie, nazwisko, plec: start.plec }); if (w && !zajete(w.imie, w.nazwisko)) { imie = w.imie; nazwisko = w.nazwisko; } }
  return { imie, nazwisko };
}

/** Spiker stadionu klubu — ta sama osoba przy każdym meczu u siebie (oba tryby gry). Imię i nazwisko oraz charakter unikalne
 *  w całym świecie: nowy spiker dostaje profil różny od wszystkich już przydzielonych (nazwisko: także od prawdziwych osób). */
export function spikerKlubu(s: StanGry, klubId: string, poziom?: number): SpikerKlubu {
  let mp = _cache.get(s); if (!mp) { mp = new Map(); _cache.set(s, mp); }
  const k = s.kluby?.[klubId];
  let os: OsobaSwiata | undefined;
  try { zapewnijLudziKlubu(s, klubId); os = osobaSwiata(s, klubId, "spiker"); } catch { /* bez rejestru ludzi */ }
  const pid = os?.id ?? `k:${klubId}`, P = profile(s);
  const o: { imie: string; nazwisko: string; plec: "M" | "K"; wiek: number; dna: number; od?: number } = os ?? { ...osobaZKlucza(`spiker:${klubId}`, 0.15) };
  let pr = P[pid];
  if (!pr) {
    const inni = Object.entries(P).filter(([id]) => id !== pid).map(([, x]) => x);
    const nazwy = new Set(inni.map((x) => norm(x.imie, x.nazwisko)));
    let imie = o.imie, nazwisko = o.nazwisko;
    // sesja 7 (2.1.23, zgłoszenie S3): imię jedyne w CAŁYM świecie (indeks osobyGenerowane), nie tylko wśród spikerów i osób
    // prawdziwych — siebie poznaje po DNA; wąska pula zastępców → szeroka pula (imieZSzerokiejPuli) → wolneImieWSwiecie. Tylko przy
    // narodzinach profilu (stare kariery: profil już jest — bez zmian imion).
    const ind = indeksImion(s), ja = `d:${o.dna >>> 0}`, wSwiecie = (im: string, na: string) => { if (os && im === os.imie && na === os.nazwisko) return false; const kto = ind.get(`${im} ${na}`); return kto !== undefined && kto !== ja; }; // osoba z rejestru ludzi świata ma imię już jedyne (zajmijL)
    const zajete = (im: string, na: string) => nazwiskoPrawdziwe(s, im, na) || nazwy.has(norm(im, na)) || wSwiecie(im, na);
    ({ imie, nazwisko } = wolneImieSpikera(s, `spiker:${klubId}`, { imie, nazwisko, plec: o.plec }, zajete, `spiker:${klubId}`));
    let n = 0, cechy = cechyZ(o.dna, 0);
    while (n < 500 && inni.some((x) => odlegloscCech(x.cechy, cechy) < ODLEGLOSC_CHARAKTERU)) cechy = cechyZ(o.dna, ++n);
    pr = P[pid] = { cechy, n, imie, nazwisko };
  }
  // filtr na rejestrze ludzi świata: zmieniamy wyłącznie dane osobowe tego spikera (inni ludzie bez zmian)
  if (os && (os.imie !== pr.imie || os.nazwisko !== pr.nazwisko)) { os.imie = pr.imie; os.nazwisko = pr.nazwisko; }
  o.imie = pr.imie; o.nazwisko = pr.nazwisko;
  const klucz = `${klubId}|${o.dna}|${pid}|${poziom ?? k?.poziom ?? ""}`;
  const c = mp.get(klucz); if (c && c.imie === o.imie) return c;
  const cechy = pr.cechy, r = losDna(haszDna(`spiker-styl:${o.dna}#${pr.n}`));
  const styl: StylSpikera = cechy.temperament >= 15 && cechy.humor >= 8 ? "showman" : cechy.patos >= 15 ? "klasyczny" : cechy.lokalnosc >= 15 ? "kibic" : cechy.humor >= 13 ? "ludowy" : cechy.gadatliwosc <= 7 ? "rzeczowy" : STYLE[Math.floor(r() * STYLE.length)];
  let sz: Szczebel | undefined; try { sz = szczebelPoziomu(s, poziom ?? k?.poziom ?? 1); } catch { /* */ }
  const sp: SpikerKlubu = {
    klubId, kto: `spiker:${klubId}:${o.dna >>> 0}`, imie: o.imie, nazwisko: o.nazwisko, plec: o.plec, wiek: o.wiek, dna: o.dna >>> 0, region: k?.woj, od: o.od,
    cechy, styl, zwroty: zwrotySpikera(r, styl, k?.nazwa ?? "gospodarze"), wolontariusz: sz === "C",
    glos: { ton: Math.round(((cechy.temperament - 10.5) / 9.5) * 0.25 * 100) / 100, tempo: Math.round(((cechy.gadatliwosc - 10.5) / 9.5) * 0.08 * 100) / 100 },
  };
  mp.set(klucz, sp); return sp;
}

/** S7: spiker gospodarza za granicą — miejscowy (imię i nazwisko z puli kraju: dane narodowości gry, a gdy ich brak — imiona
 *  i nazwiska zawodników tego kraju w świecie gry, łączone krzyżowo), z filtrem prawdziwych nazwisk i tą samą unikalnością
 *  imienia i charakteru co spikerzy polskich klubów (wspólny rejestr profili). `klucz` — stadion/kadra gospodarza. */
export function spikerObcy(s: StanGry, klucz: string, kraj: string, jezyk: string, klubId: string): SpikerKlubu {
  const pid = `obcy:${klucz}`, P = profile(s), dna = haszDna(`spiker-obcy:${klucz}`) >>> 0;
  let pr = P[pid];
  if (!pr) {
    // pule coraz szersze: dane narodowości kraju → zawodnicy kraju → zawodnicy krajów tego samego języka → zawodnicy z zagranicy
    const zaw = Object.values(s.zawodnicy ?? {}) as { kraj?: string; imie: string; nazwisko: string }[];
    const pula = (f: (k?: string) => boolean): [string[], string[]] => { const zz = zaw.filter((z) => f(z.kraj)); return [[...new Set(zz.map((z) => z.imie).filter(Boolean))], [...new Set(zz.map((z) => z.nazwisko).filter(Boolean))]]; };
    const nar = NARODOWOSCI.find((x) => x.kraj === kraj && x.imiona.length && x.nazwiska.length);
    const pule: [string[], string[]][] = [...(nar ? [[nar.imiona, nar.nazwiska] as [string[], string[]]] : []), pula((k) => k === kraj),
      pula((k) => !!k && k !== "Polska" && JEZYK_KRAJU_OS[k] === jezyk), pula((k) => !!k && k !== "Polska")].filter(([a, b]) => a.length && b.length);
    const inni = Object.entries(P).filter(([id]) => id !== pid).map(([, x]) => x);
    const nazwy = new Set(inni.map((x) => norm(x.imie, x.nazwisko)));
    let imie = "—", nazwisko = "—", jest = false;
    for (const [pi, [im, na]] of pule.entries()) {
      for (let n = 0; n < 200 && !jest; n++) {
        const r = losDna(haszDna(`spiker-obcy-imie:${klucz}#${pi}#${n}`));
        imie = im[Math.floor(r() * im.length) % im.length]; nazwisko = na[Math.floor(r() * na.length) % na.length];
        jest = !nazwiskoPrawdziwe(s, imie, nazwisko) && !nazwy.has(norm(imie, nazwisko));
      }
      if (jest) break;
    }
    let n = 0, cechy = cechyZ(dna, 0);
    while (n < 500 && inni.some((x) => odlegloscCech(x.cechy, cechy) < ODLEGLOSC_CHARAKTERU)) cechy = cechyZ(dna, ++n);
    pr = P[pid] = { cechy, n, imie, nazwisko };
  }
  const cechy = pr.cechy, r = losDna(haszDna(`spiker-styl:${dna}#${pr.n}`));
  const styl: StylSpikera = cechy.temperament >= 15 && cechy.humor >= 8 ? "showman" : cechy.patos >= 15 ? "klasyczny" : cechy.gadatliwosc <= 7 ? "rzeczowy" : STYLE[Math.floor(r() * STYLE.length) % STYLE.length];
  return {
    klubId, kto: `spiker-obcy:${klucz}:${dna}`, imie: pr.imie, nazwisko: pr.nazwisko, plec: "M", wiek: 30 + (dna % 25), dna, od: undefined,
    cechy, styl, zwroty: zwrotySpikera(r, styl, s.kluby[klubId]?.nazwa ?? kraj), wolontariusz: false,
    glos: { ton: Math.round(((cechy.temperament - 10.5) / 9.5) * 0.25 * 100) / 100, tempo: Math.round(((cechy.gadatliwosc - 10.5) / 9.5) * 0.08 * 100) / 100 },
    jezyk, kraj,
  };
}

/** 2.1.23 (spiker FP): spiker obiektu drużyny hali / plaży — drużyny hali nie są klubami świata gry, więc osoba powstaje z klucza
 *  obiektu (dyscyplina + drużyna gospodarzy) tym samym generatorem co spiker klubu (DNA → cechy, styl, własne zwroty, głos), z filtrem
 *  prawdziwych nazwisk. MODEL: bez wpisu do zapisu gry (`spikerzy.profile`) — czysty odczyt, więc unikalność charakteru względem
 *  spikerów 11 × 11 nie jest wymuszana; ta sama osoba przy każdym meczu drużyny u siebie. Nagłośnienie: hala — pełne w dwóch
 *  najwyższych ligach, niżej skromne; plaża — skromne nagłośnienie areny w plenerze (MODEL szczebla). */
export function spikerObiektuFP(s: StanGry, klucz: string, o: { nazwa: string; dysc: "futsal" | "plaza"; poziom?: number }): SpikerKlubu {
  const b = osobaZKlucza(`spiker:fp:${klucz}`, 0.15);
  let imie = b.imie, nazwisko = b.nazwisko;
  for (let n = 1; n < 200 && nazwiskoPrawdziwe(s, imie, nazwisko); n++) { const z = osobaZKlucza(`spiker:fp:${klucz}:zastepca:${n}`, b.plec === "K" ? 1 : 0); imie = z.imie; nazwisko = z.nazwisko; }
  const pr = profilSpikeraFP(s, klucz); if (pr) { imie = pr.imie; nazwisko = pr.nazwisko; } // 2.1.23 (rejestr spikerów FP): osoba z rejestru (zarejestrujSpikeraFP)
  const dna = b.dna >>> 0, cechy = pr?.cechy ?? cechyZ(dna, 0), r = losDna(haszDna(`spiker-styl:${dna}#${pr?.n ?? 0}`));
  const styl: StylSpikera = cechy.temperament >= 15 && cechy.humor >= 8 ? "showman" : cechy.patos >= 15 ? "klasyczny" : cechy.lokalnosc >= 15 ? "kibic" : cechy.humor >= 13 ? "ludowy" : cechy.gadatliwosc <= 7 ? "rzeczowy" : STYLE[Math.floor(r() * STYLE.length) % STYLE.length];
  return {
    klubId: `fp:${klucz}`, kto: `spiker-fp:${klucz}:${dna}`, imie, nazwisko, plec: b.plec, wiek: b.wiek, dna, cechy, styl,
    zwroty: zwrotySpikera(r, styl, o.nazwa), wolontariusz: false,
    glos: { ton: Math.round(((cechy.temperament - 10.5) / 9.5) * 0.25 * 100) / 100, tempo: Math.round(((cechy.gadatliwosc - 10.5) / 9.5) * 0.08 * 100) / 100 },
    naglosnienie: o.dysc === "futsal" && (o.poziom ?? 1) <= 2 ? "pelne" : "skromne",
  };
}

// 2.1.23 (rejestr spikerów FP) — spiker hali i plaży we wspólnym rejestrze spikerów (`spikerzy.profile`, klucz „fp:<dyscyplina>|<drużyna>”),
// jak spiker stadionu 11 × 11: narodziny przy pierwszej obsadzie obiektu (pierwszy mecz drużyny u siebie rozegrany przez silnik hali —
// futsalPlaza/dzien.ts, ten sam w każdym trybie gry), imię i nazwisko w indeksie osób świata (zajmijWSwiecie; źródło osób poniżej —
// indeks po wczytaniu zapisu też je zna). Nowy spiker: imię bez prawdziwej osoby, bez osoby świata (zajetaWSwiecie) i bez innego spikera
// hali / plaży (pętla zastępców tego samego generatora co spikerObiektuFP — imię bez kolizji zostaje to samo), charakter (a z nim
// głos: ton i tempo z cech) w odległości ≥ ODLEGLOSC_CHARAKTERU od każdego profilu w rejestrze (jak spikerKlubu). Stary zapis (`dopisz`):
// spiker, który już występował (mecz drużyny u siebie w zapisie sprzed rejestru), dostaje profil z tym samym imieniem, nazwiskiem
// i charakterem, które liczył spikerObiektuFP — nic się nie zmienia, profil jest tylko dopisany. Bez losowania (hasz DNA jak 11 × 11).
// MODEL: unikalność imienia liczona względem danych niezależnych od trybu (indeks świata, prawdziwe osoby, spikerzy hali i plaży) —
// profile 11 × 11 powstają przy oglądaniu meczu, więc imię spikera FP (wchodzi do indeksu świata) od nich nie zależy; spikerzy
// stadionów 11 × 11 są w indeksie jako ludzie świata.
const PREF_FP = "fp:";
/** Profil spikera obiektu hali / plaży z rejestru (undefined — jeszcze nie zarejestrowany: spikerObiektuFP liczy go jak dotąd). */
export const profilSpikeraFP = (s: StanGry, klucz: string): ProfilSpikera | undefined => (s as StanGry & { spikerzy?: { profile?: Record<string, ProfilSpikera> } }).spikerzy?.profile?.[PREF_FP + klucz];
/** Rejestracja spikera obiektu hali / plaży (`klucz` jak w spikerMeczuFP: „<dyscyplina>|<drużyna gospodarzy>”). `dopisz` — stary zapis:
 *  spiker już występował, profil = dotychczasowy spikerObiektuFP. Zwraca true, gdy profil dopisano. */
export function zarejestrujSpikeraFP(s: StanGry, klucz: string, o: { dopisz?: boolean } = {}): boolean {
  const P = profile(s), pid = PREF_FP + klucz; if (P[pid]) return false;
  const b = osobaZKlucza(`spiker:fp:${klucz}`, 0.15), dna = b.dna >>> 0;
  const nazwyFP = new Set(o.dopisz ? [] : Object.entries(P).filter(([id]) => id.startsWith(PREF_FP)).map(([, x]) => norm(x.imie, x.nazwisko)));
  const zajete = (i: string, n: string) => nazwiskoPrawdziwe(s, i, n) || (!o.dopisz && (nazwyFP.has(norm(i, n)) || zajetaWSwiecie(s, i, n)));
  // 2.1.23 (pełny parytet, sekcja 100): w gęstym świecie wąska pula się wyczerpuje — wspólna ścieżka wolneImieSpikera (jak 11×11)
  const { imie, nazwisko } = wolneImieSpikera(s, `spiker:fp:${klucz}`, { imie: b.imie, nazwisko: b.nazwisko, plec: b.plec }, zajete, `spiker-fp:${klucz}`, !!o.dopisz);
  let n = 0, cechy = cechyZ(dna, 0);
  if (!o.dopisz) { const inni = Object.entries(P).filter(([id]) => id !== pid).map(([, x]) => x); while (n < 500 && inni.some((x) => odlegloscCech(x.cechy, cechy) < ODLEGLOSC_CHARAKTERU)) cechy = cechyZ(dna, ++n); }
  P[pid] = { cechy, n, imie, nazwisko };
  zajmijWSwiecie(s, imie, nazwisko, `spiker-fp:${klucz}`);
  return true;
}
/** Spikerzy hali i plaży jako osoby świata (indeks unikalności osobyGenerowane/indeks — stałe, nie przemianowywane). */
export function osobySpikerowFP(s: object): { imie: string; nazwisko: string }[] {
  const P = (s as { spikerzy?: { profile?: Record<string, ProfilSpikera> } }).spikerzy?.profile ?? {};
  return Object.entries(P).filter(([id]) => id.startsWith(PREF_FP)).map(([, x]) => ({ imie: x.imie, nazwisko: x.nazwisko }));
}
zarejestrujZrodloOsob(osobySpikerowFP);
