import { dwumecz, rozstrzygnij } from "./rozstrzygniecie";
import { dopKlubu, narzKlubu, zKlubem } from "./odmiana";
// Europejskie puchary — format OBOWIĄZUJĄCY OD SEZONU 2024/25 (reforma UEFA).
// LM = Liga Mistrzów, LE = Liga Europy, LK = Liga Konferencji Europy.
// Przebieg: eliminacje (dwumecze) → FAZA LIGOWA 36 drużyn (LM/LE 8 meczów, LK 6) → ranking 1–36:
//   1–8  → prosto do 1/8 finału,  9–24 → runda play-off fazy pucharowej (dwumecz),  25–36 → odpadają.
// Dalej 1/8 finału → ćwierćfinał → półfinał (dwumecze) → FINAŁ (jeden mecz, neutralny stadion).
// Silnik liczy mecze SIŁĄ klubu (realna klasa), nie pojedynczymi zawodnikami. Rywale: realne kluby z europa-kluby.ts.
import { EURO_NIZSZE, EURO_SREDNIE, EURO_TOP, type EuroKlub } from "../data/europa-kluby";
import { los, poisson, szansa, wybierz, zl } from "./losuj";
import { silaKlubu } from "./swiat";
import { dateKolejki, kalendarzSzczebla } from "./kalendarz";
import { obsadaMiedzynarodowa } from "../data/sedziowie";
import { obsadaUefa, opisObsadyUefa } from "./generatorSedziow/uefa";
import { kibiceUefa } from "./trybunyKibicow/uefa";
import type { Europa, EuroRywal, MeczLigowy, StanGry } from "./types";
import { przytnijSkrzynke } from "./skrzynka";

type TypEtapu = "kwal" | "liga" | "ko" | "final";
interface Etap { nazwa: string; typ: TypEtapu }

/** Pełna realna obsada międzynarodowa (komplet UEFA: główny + 2 asyst. + 4. + VAR + AVAR) do opisu meczu. */
function sedziaIntl(r: Europa["rozgrywki"], etap?: string, rywal?: EuroKlub, klucz?: string): string {
  // studio sędziów: realni sędziowie z list UEFA 2026/27, neutralni wobec obu krajów, zespół z jednej federacji (generatorSedziow/uefa.ts)
  const u = etap && rywal ? obsadaUefa({ rozgrywki: r, etap, krajDom: "Polska", krajGosc: rywal.kraj, klucz: klucz ?? `${etap}:${rywal.nazwa}`, tylkoRealni: true /* gracz 17.12: sędziowie w Europie tylko prawdziwi */ }) : undefined;
  if (u) return opisObsadyUefa(u);
  const o = obsadaMiedzynarodowa({ nasz: "Polska", ranga: r });
  return `${o.glowny} · asyst.: ${o.asystenci.join(", ")}${o.techniczny ? ` · 4.: ${o.techniczny}` : ""}${o.varSedzia ? ` · VAR: ${o.varSedzia}` : ""}${o.avarSedzia ? ` · AVAR: ${o.avarSedzia}` : ""}`;
}

export const NAZWA_ROZGRYWEK: Record<Europa["rozgrywki"], string> = { LM: "Ligi Mistrzów", LE: "Ligi Europy", LK: "Ligi Konferencji" };
const NAZWA_ROZG: Record<Europa["rozgrywki"], string> = { LM: "Liga Mistrzów", LE: "Liga Europy", LK: "Liga Konferencji" };

/** Pełna sekwencja etapów danych rozgrywek (eliminacje → faza ligowa → faza pucharowa). */
function etapy(r: Europa["rozgrywki"]): Etap[] {
  const koniec: Etap[] = [
    { nazwa: "Runda play-off fazy pucharowej", typ: "ko" },
    { nazwa: "1/8 finału", typ: "ko" },
    { nazwa: "Ćwierćfinał", typ: "ko" },
    { nazwa: "Półfinał", typ: "ko" },
    { nazwa: "FINAŁ", typ: "final" },
  ];
  // R162: lista dostępu 2026/27 dla Polski — wszystkie polskie drużyny zaczynają od II rundy eliminacji (LM, LE, LK)
  if (r === "LM")
    return [{ nazwa: "2. runda eliminacji", typ: "kwal" }, { nazwa: "3. runda eliminacji", typ: "kwal" }, { nazwa: "Runda play-off eliminacji", typ: "kwal" }, { nazwa: "Faza ligowa", typ: "liga" }, ...koniec];
  if (r === "LE")
    return [{ nazwa: "2. runda eliminacji", typ: "kwal" }, { nazwa: "3. runda eliminacji", typ: "kwal" }, { nazwa: "Runda play-off eliminacji", typ: "kwal" }, { nazwa: "Faza ligowa", typ: "liga" }, ...koniec];
  return [{ nazwa: "2. runda eliminacji", typ: "kwal" }, { nazwa: "3. runda eliminacji", typ: "kwal" }, { nazwa: "Runda play-off eliminacji", typ: "kwal" }, { nazwa: "Faza ligowa", typ: "liga" }, ...koniec]; // LK
}

/** Lista nazw etapów do drabinki w UI. */
export function drabinkaEuropy(e: Europa): string[] { return etapy(e.rozgrywki).map((x) => x.nazwa); }

/** Liczba meczów fazy ligowej: LK = 6, pozostałe = 8. */
function meczeLigowe(r: Europa["rozgrywki"]): number { return r === "LK" ? 6 : 8; }

/** Pula realnych rywali wg rozgrywek i etapu — im dalej, tym mocniejsze kluby. */
function pulaRywali(r: Europa["rozgrywki"], runda: number): EuroKlub[] {
  if (r === "LM") return runda >= 4 ? EURO_TOP : runda >= 2 ? [...EURO_TOP, ...EURO_SREDNIE] : EURO_SREDNIE;
  if (r === "LE") return runda >= 4 ? [...EURO_TOP.slice(8), ...EURO_SREDNIE] : runda >= 2 ? EURO_SREDNIE : [...EURO_SREDNIE, ...EURO_NIZSZE];
  return runda >= 5 ? EURO_SREDNIE : EURO_NIZSZE; // LK
}
function silaRywala(k: EuroKlub): number { return k.sila + los(-3, 3); }
function daneRywala(k: EuroKlub): EuroRywal {
  return { nazwa: k.nazwa, kraj: k.kraj, miasto: k.miasto, stadion: k.stadion, pojemnosc: k.pojemnosc, zalozony: k.zalozony, kolor: k.kolor, kolor2: k.kolor2 };
}

/** Jeden mecz: moja siła (z atutem u siebie) vs siła rywala → bramki (Poisson). */
function graj(mojaSila: number, rSila: number, atut: number): [number, number, number] {
  const przewaga = (mojaSila + atut - rSila) / 9;
  const moje = Math.min(6, poisson(Math.max(0.3, 1.25 + przewaga)));
  const ich = Math.min(6, poisson(Math.max(0.3, 1.25 - przewaga)));
  return [moje, ich, przewaga];
}

/** Faza ligowa 36 drużyn: rozgrywam swoje mecze, liczę punkty i szacuję miejsce w tabeli. */
function symulujFazeLigowa(s: StanGry, e: Europa) {
  const n = meczeLigowe(e.rozgrywki);
  const pula = pulaRywali(e.rozgrywki, e.runda);
  const bazaSila = silaKlubu(s, s.mojKlub);
  const mecze: MeczLigowy[] = [];
  const uzyci = new Set<string>();
  let pkt = 0, z = 0, r = 0, p = 0;
  for (let i = 0; i < n; i++) {
    let k = wybierz(pula);
    let g = 0;
    while (uzyci.has(k.nazwa) && g++ < 25) k = wybierz(pula);
    uzyci.add(k.nazwa);
    const uSiebie = i % 2 === 0;
    const [moje, ich] = graj(bazaSila, silaRywala(k), uSiebie ? 2 : 0);
    if (moje > ich) { pkt += 3; z++; } else if (moje === ich) { pkt += 1; r++; } else p++;
    mecze.push({ przeciwnik: k.nazwa, wynik: `${moje}:${ich}`, uSiebie, dane: daneRywala(k), sedzia: sedziaIntl(e.rozgrywki, "Faza ligowa", k, `${s.sezon}:${e.rozgrywki}:liga:${i}:${k.nazwa}`) });
  }
  // Realne progi (przybliżenie tabeli 36 drużyn): top 8 bezpośrednio, 9–24 play-off, 25–36 odpadają.
  const max = n * 3;
  const progTop8 = e.rozgrywki === "LK" ? 13 : 16;
  const progPlay = e.rozgrywki === "LK" ? 7 : 11;
  let miejsce: number;
  if (pkt >= progTop8) miejsce = Math.max(1, Math.round(8 - ((pkt - progTop8) / Math.max(1, max - progTop8)) * 7));
  else if (pkt >= progPlay) miejsce = Math.round(24 - ((pkt - progPlay) / Math.max(1, progTop8 - 1 - progPlay)) * 15);
  else miejsce = Math.round(36 - (pkt / Math.max(1, progPlay - 1)) * 11);
  miejsce = Math.min(36, Math.max(1, miejsce));
  return { pkt, z, r, p, miejsce, mecze, top8: pkt >= progTop8, playoff: pkt >= progPlay && pkt < progTop8 };
}

/** Dwumecz UEFA (u siebie + wyjazd): liczy się suma bramek — gole na wyjeździe bez znaczenia (od 2021/22);
 *  przy remisie w dwumeczu dogrywka 2×15 na koniec rewanżu, a potem rzuty karne. */
function symulujDwumecz(s: StanGry, k: EuroKlub): { wynik: string; awans: boolean } {
  const r = dwumecz(silaKlubu(s, s.mojKlub), silaRywala(k));
  return { wynik: r.tekst, awans: r.zwyciezcaA };
}

/** Finał: jeden mecz na neutralnym stadionie; remis → dogrywka 2×15, potem rzuty karne. */
function symulujFinal(s: StanGry, k: EuroKlub): { wynik: string; awans: boolean } {
  const r = rozstrzygnij(silaKlubu(s, s.mojKlub), silaRywala(k), { dogrywka: true, neutralny: true });
  return { wynik: r.tekst, awans: r.zwyciezca === "dom" };
}

// R168: premie UEFA 2025–2027 (rozdział przychodów UEFA; kwoty w euro przeliczone po ok. 4,25 zł):
// faza ligowa — udział LM 18,62 mln €, LE 4,31 mln €, LK 3,17 mln €; wygrana 2,1 mln / 0,45 mln / 0,4 mln €,
// remis 0,7 mln / 0,15 mln / 0,133 mln €; faza pucharowa — LM: 1/8 11 mln, ćwierćfinał 12,5, półfinał 15, finał 18,5
// (+6,5 za triumf); LE: 1/8 1,75, ćwierćfinał 2,5, półfinał 4,5, finał 7 (+6); LK: 1/8 0,8, ćwierćfinał 1,3,
// półfinał 2,5, finał 4 (+3). Eliminacje i play-off fazy pucharowej — kwoty orientacyjne (nie potwierdzone).
const EUR = 4.25;
const PREMIE: Record<Europa["rozgrywki"], { udzial: number; wyg: number; rem: number; ko: Record<string, number>; triumf: number }> = {
  LM: { udzial: 18.62, wyg: 2.1, rem: 0.7, ko: { "1/8 finału": 11, "Ćwierćfinał": 12.5, "Półfinał": 15, "FINAŁ": 18.5 }, triumf: 6.5 },
  LE: { udzial: 4.31, wyg: 0.45, rem: 0.15, ko: { "1/8 finału": 1.75, "Ćwierćfinał": 2.5, "Półfinał": 4.5, "FINAŁ": 7 }, triumf: 6 },
  LK: { udzial: 3.17, wyg: 0.4, rem: 0.133, ko: { "1/8 finału": 0.8, "Ćwierćfinał": 1.3, "Półfinał": 2.5, "FINAŁ": 4 }, triumf: 3 },
};
function nagrodaEtapu(r: Europa["rozgrywki"], etap: Etap, wyn?: { z: number; r: number }, triumf = false): number {
  const p = PREMIE[r]; const mln = (x: number) => Math.round(x * 1_000_000 * EUR / 100_000) * 100_000;
  if (triumf) return mln(p.triumf);
  if (etap.typ === "liga") return mln(p.udzial + (wyn?.z ?? 0) * p.wyg + (wyn?.r ?? 0) * p.rem);
  const ko = p.ko[etap.nazwa];
  if (ko != null) return mln(ko);
  // eliminacje i play-off fazy pucharowej: dawne kwoty orientacyjne gry
  const mn = r === "LM" ? 1 : r === "LE" ? 0.45 : 0.25;
  const baza = etap.typ === "kwal" ? 3_000_000 : 12_000_000;
  return Math.round((baza * mn) / 100_000) * 100_000;
}

/** Kwalifikacja europejska — lista dostępu UEFA dla Polski na 2026/27 (15. miejsce w rankingu krajowym UEFA po sezonie
 *  2024/25 → 5 drużyn): mistrz i wicemistrz — eliminacje Ligi Mistrzów (od II rundy), zdobywca Pucharu Polski — Liga Europy,
 *  dwie kolejne drużyny tabeli — Liga Konferencji. R162/R163: gdy zdobywca PP jest w czołowej dwójce, jego miejsce w LE
 *  przechodzi na 3. drużynę, a LK na 4. i 5. (tak było w 2026/27: Górnik — wicemistrz i zdobywca PP; LE Jagiellonia,
 *  LK Raków i GKS Katowice). Gdy zdobywca PP jest na 3.–4. miejscu, LK dostają kolejne drużyny. Zdobywca PP z niższej ligi
 *  też gra w LE (SIL-078; np. Wisła Kraków 2024). Gra przyjmuje tę listę dostępu na kolejne sezony (rankingu UEFA nie symuluje). */
export function kwalifikacjaEuropejska(poziom: number, miejsce: number, zdobywcaPP: boolean, miejsceZdobywcyPP?: number): Europa["rozgrywki"] | null {
  if (zdobywcaPP && !(poziom === 1 && miejsce <= 2)) return "LE";
  if (poziom !== 1) return null; // z ligi — tylko Ekstraklasa
  if (miejsce <= 2) return "LM";
  const ppWCzolowce = miejsceZdobywcyPP === 1 || miejsceZdobywcyPP === 2;
  const sloty: Europa["rozgrywki"][] = ppWCzolowce ? ["LE", "LK", "LK"] : ["LK", "LK"];
  let i = 0;
  for (let poz = 3; i < sloty.length; poz++) {
    if (poz === miejsceZdobywcyPP) continue; // zdobywca PP ma już miejsce w LE
    if (poz === miejsce) return sloty[i];
    i++;
  }
  return null;
}

/** Tworzy europejską kampanię na nowy sezon (rozkłada etapy na kolejki). */
export function nowaEuropa(s: StanGry, rozgrywki: Europa["rozgrywki"]): Europa {
  const et = etapy(rozgrywki);
  // R164: etapy w realnych terminach UEFA (rozstrzygnięcie = rewanż / ostatni mecz etapu): II runda el. koniec lipca,
  // III runda połowa sierpnia, play-off koniec sierpnia, faza ligowa wrzesień–styczeń (LK do połowy grudnia),
  // play-off fazy pucharowej koniec lutego, 1/8 marzec, ćwierćfinały kwiecień, półfinały początek maja, finał koniec maja.
  // Mecz europejski przypisany jest do pierwszej kolejki ligowej po tym terminie.
  const lg = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1] ?? s.ligi[0];
  const kolejek = lg.terminarz.length;
  const kal = kalendarzSzczebla(lg.nazwa, lg.poziom);
  const rJ = s.sezon;
  const termin: Record<string, [number, number, number]> = {
    "2. runda eliminacji": [rJ, 7, 29], "3. runda eliminacji": [rJ, 8, 12], "Runda play-off eliminacji": [rJ, 8, 26],
    "Faza ligowa": rozgrywki === "LK" ? [rJ, 12, 17] : [rJ + 1, 1, 28],
    "Runda play-off fazy pucharowej": [rJ + 1, 2, 25], "1/8 finału": [rJ + 1, 3, 18], "Ćwierćfinał": [rJ + 1, 4, 15],
    "Półfinał": [rJ + 1, 5, 6], "FINAŁ": [rJ + 1, 5, 26],
  };
  const daty = Array.from({ length: kolejek }, (_, k) => dateKolejki(s.sezon, kolejek, k, kal).getTime());
  const harmonogram: number[] = [];
  for (const e of et) {
    const [r, m, d] = termin[e.nazwa] ?? [rJ + 1, 5, 26];
    const t = new Date(r, m - 1, d).getTime();
    let k = daty.findIndex((x) => x >= t); if (k < 0) k = kolejek - 1;
    const poprz = harmonogram[harmonogram.length - 1];
    if (poprz != null && k <= poprz) k = Math.min(kolejek - 1, poprz + 1);
    harmonogram.push(k);
  }
  return { rozgrywki, faza: "w_toku", runda: 0, przeciwnik: null, nazwaRundy: et[0].nazwa, harmonogram, sciezka: [] };
}

/** Czy na tę kolejkę przypada etap europejski. */
export function europaNaKolejke(s: StanGry): boolean {
  const e = s.europa;
  return !!e && !e.zGeneratora && e.faza === "w_toku" && e.runda < etapy(e.rozgrywki).length && e.harmonogram.includes(s.kolejka); // zGeneratora: mecze gra generatorPucharowEuropejskich (po datach)
}

export function rundaEuropy(s: StanGry): { rozegrano: boolean; wynik?: string } {
  const e = s.europa;
  if (!e || e.faza !== "w_toku") return { rozegrano: false };
  const et = etapy(e.rozgrywki);
  if (e.runda >= et.length) return { rozegrano: false };
  const etap = et[e.runda];
  const nazwaR = NAZWA_ROZG[e.rozgrywki];
  if (!e.sciezka) e.sciezka = [];

  // ——— FAZA LIGOWA (36 drużyn) ———
  if (etap.typ === "liga") {
    const w = symulujFazeLigowa(s, e);
    e.fazaLigowa = w.mecze;
    e.pktLigowe = w.pkt;
    e.miejsceLigowe = w.miejsce;
    const nagroda = nagrodaEtapu(e.rozgrywki, etap, { z: w.z, r: w.r });
    s.kluby[s.mojKlub].kasa += nagroda;
    s.kluby[s.mojKlub].renoma = Math.min(1, s.kluby[s.mojKlub].renoma + 0.02);
    const bilans = `${w.z}Z ${w.r}R ${w.p}P · ${w.pkt} pkt · ${w.miejsce}. miejsce`;
    if (w.top8) {
      e.sciezka.push({ nazwa: "Faza ligowa", przeciwnik: "36 drużyn", wynik: `${bilans} → 1/8`, awans: true, uSiebie: true });
      e.sciezka.push({ nazwa: "Runda play-off fazy pucharowej", przeciwnik: "—", wynik: "awans bezpośredni (top 8)", awans: true, uSiebie: false });
      wiadomosc(s, `${nazwaR}: faza ligowa zakończona — ${bilans}. Top 8 → prosto do 1/8 finału! Premia ${zl(nagroda)}.`);
      s.zarzad = Math.min(100, s.zarzad + 6);
      e.runda += 2; // pomiń rundę play-off fazy pucharowej
    } else if (w.playoff) {
      e.sciezka.push({ nazwa: "Faza ligowa", przeciwnik: "36 drużyn", wynik: `${bilans} → play-off`, awans: true, uSiebie: true });
      wiadomosc(s, `${nazwaR}: faza ligowa — ${bilans}. Gracie rundę play-off fazy pucharowej. Premia ${zl(nagroda)}.`);
      s.zarzad = Math.min(100, s.zarzad + 3);
      e.runda += 1;
    } else {
      e.sciezka.push({ nazwa: "Faza ligowa", przeciwnik: "36 drużyn", wynik: `${bilans} — odpadacie`, awans: false, uSiebie: true });
      e.faza = "odpadl";
      wiadomosc(s, `${nazwaR}: faza ligowa zakończona — ${bilans}. Koniec w tym sezonie (miejsca 25–36 odpadają). Premia ${zl(nagroda)}.`);
      return { rozegrano: true, wynik: `${w.miejsce}. miejsce` };
    }
    e.nazwaRundy = et[Math.min(e.runda, et.length - 1)].nazwa;
    return { rozegrano: true, wynik: `${w.miejsce}. miejsce` };
  }

  // ——— MECZ(E) Z JEDNYM RYWALEM (eliminacje / faza pucharowa / finał) ———
  const klubR = wybierz(pulaRywali(e.rozgrywki, e.runda));
  const dane = daneRywala(klubR);
  e.przeciwnik = klubR.nazwa;
  e.przeciwnikDane = dane;
  const finalowy = etap.typ === "final";
  const mecz = finalowy ? symulujFinal(s, klubR) : symulujDwumecz(s, klubR);
  { // łatka 1.10: kibice w pucharach — kary UEFA, częściowe zamknięcie trybuny, zakaz wyjazdu (oba tryby, wspólny moduł)
    const mn = s.kluby[s.mojKlub]?.nazwa ?? "";
    const nogi: [string | undefined, string | undefined][] = finalowy ? [[undefined, s.mojKlub]] : [[s.mojKlub, undefined], [undefined, s.mojKlub]];
    nogi.forEach(([d, g], i) => { for (const t of kibiceUefa(s, { id: `${e.rozgrywki}|${etap.nazwa}|${i}`, dom: d, gosc: g, domNazwa: d ? mn : klubR.nazwa, goscNazwa: g ? mn : klubR.nazwa, final: finalowy, pirotechnika: true })) wiadomosc(s, t); });
  }
  const nagroda = nagrodaEtapu(e.rozgrywki, etap);
  s.kluby[s.mojKlub].kasa += nagroda;
  s.kluby[s.mojKlub].renoma = Math.min(1, s.kluby[s.mojKlub].renoma + 0.01);
  e.sciezka.push({ nazwa: etap.nazwa, przeciwnik: klubR.nazwa, wynik: mecz.wynik, awans: mecz.awans, uSiebie: !finalowy, dane, sedzia: sedziaIntl(e.rozgrywki, etap.nazwa, klubR, `${s.sezon}:${e.rozgrywki}:${etap.nazwa}:${klubR.nazwa}`) });

  if (finalowy && mecz.awans) {
    e.faza = "zdobyty";
    const zaTriumf = nagrodaEtapu(e.rozgrywki, etap, undefined, true); s.kluby[s.mojKlub].kasa += zaTriumf; // premia UEFA za triumf
    s.kluby[s.mojKlub].renoma = Math.min(1, s.kluby[s.mojKlub].renoma + 0.1);
    s.zarzad = Math.min(100, s.zarzad + 25);
    wiadomosc(s, `🏆🌍 ZDOBYLIŚCIE ${NAZWA_ROZGRYWEK[e.rozgrywki].toUpperCase()}! Finał ${zKlubem(klubR.nazwa)} wygrany ${mecz.wynik} — historyczny triumf i ${zl(zaTriumf)} premii UEFA za zwycięstwo!`);
    s.historia.push({ sezon: s.sezon, liga: NAZWA_ROZG[e.rozgrywki], miejsce: 1, wynik: "mistrz" });
    return { rozegrano: true, wynik: mecz.wynik };
  }
  if (!mecz.awans) {
    e.faza = "odpadl";
    const gdzie = finalowy ? `Przegraliście FINAŁ ${zKlubem(klubR.nazwa)} (${mecz.wynik})` : `Odpadliście ${zKlubem(klubR.nazwa)} (${mecz.wynik}) — ${etap.nazwa}`;
    wiadomosc(s, `${nazwaR}: ${gdzie}. Premia ${zl(nagroda)}.`);
    return { rozegrano: true, wynik: mecz.wynik };
  }
  s.zarzad = Math.min(100, s.zarzad + 3);
  wiadomosc(s, `${nazwaR}: ${etap.nazwa} — ${mecz.wynik} ${zKlubem(klubR.nazwa)}, awans dalej! Premia ${zl(nagroda)}.`);
  e.runda += 1;
  e.nazwaRundy = et[Math.min(e.runda, et.length - 1)].nazwa;
  return { rozegrano: true, wynik: mecz.wynik };
}

function wiadomosc(s: StanGry, tekst: string) {
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
  przytnijSkrzynke(s);
}
