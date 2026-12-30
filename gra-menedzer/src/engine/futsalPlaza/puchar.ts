// Puchar Polski w futsalu (H1) i w piłce nożnej plażowej (H3), 2.1.17, wersja STRESZCZONA: rozgrywki w tle (losowania,
// wyniki, drabinka), wpisy w raporcie dnia osób, które grają w drużynie z pucharu, i podgląd w zakładce „Hala i plaża”.
// Bez grafiki 3D. Zawsze symulowane, jeden silnik dla obu trybów (wołane z futsalPlazaDnia).
// Format futsalu — Regulamin Rozgrywek o Puchar Polski w Futsalu Mężczyzn na sezon 2025/2026 i następne (uchwała Zarządu PZPN
// nr II/29 z 11.08.2025): etap I w wojewódzkich ZPN (16 zdobywców), etap II PZPN: I runda (32 drużyny II ligi + 16 z ZPN,
// makroregiony, gospodarz z niższej klasy) → 1/32 (+24 I ligi, +16 Ekstraklasy, makroregiony) → 1/16 i 1/8 (północ/południe)
// → 1/4 (bez podziału) → 1/2 i finał w dwumeczach (punkty, bilans bramek, dogrywka 2×5, karne); finał 1 i 3 maja.
// Puchar plażowy — formułę ustala co sezon Komisja ds. Futsalu i Piłki Plażowej PZPN (regulamin 2026, uchwała II/29 z 19.02.2026);
// gra stosuje model (README): turniej 16 drużyn, 4 grupy, ćwierćfinały, półfinały, mecz o 3. miejsce i finał; punktacja z art. 8.
// 2.1.23 (b) audyt: istnienie ✓ (II/29 art. 1 ust. 1 c „Pucharu Polski w Piłce Nożnej Plażowej Mężczyzn”, art. 2 ust. 3 pkt 4), faza grupowa
// i kolejne fazy ✓ (art. 10 ust. 3), termin i Gdańsk ✓ (Pomorski ZPN, 22.07.2026 — rundyPlazy); uczestnicy — kluby zgłoszone do 18.05
// (art. 5 ust. 2, 4 b; wpisowe 500 zł), więc 10 drużyn Ekstraklasy + 6 z 1 Ligi i 16 drużyn — MODEL (liczby drużyn źródła 2026 nie podają).
// Osobny los (losFP „pucharFP”) — ligi i mecze ligowe (liga.ts) bez zmian.
import type { StanGry, Zawodnik } from "../types";
import { dataB, isoB, logB, osobaB, pelne, dzienB } from "../smaczkiB/stan";
import { losFP, stanFP } from "./stan";
import { sezonDaty } from "./zgoda";
import { tekstFP } from "./rozmowy";
import type { Dyscyplina, OsobaFP } from "./typy";
import { piramidaKlubow } from "./piramidaKlubow";

export interface DruzynaPP { nazwa: string; miasto: string; woj: string; poz: number /* 1 Ekstraklasa, 2 I liga, 3 II liga, 4 liga ZPN (plaża: 1 Ekstraklasa, 2 1 Liga) */; sila: number }
export interface MeczPP { a: number; b: number; ga: number; gb: number; dogr?: boolean; karne?: [number, number] }
export interface RundaPP {
  kod: string; nazwa: string; daty: string[];
  losowanie: "woj" | "makro" | "pnpd" | "wolne" | "grupy" | "drabinka";
  wchodza?: number[];          // poziomy rozgrywek, które wchodzą w tej rundzie
  pary?: [number, number][];   // [gospodarz, gość] (plaża: mecz na neutralnym obiekcie)
  mecze?: (MeczPP[] | null)[]; // wyniki per mecz dwumeczu / dzień grupy
  awans?: number[];
}
export interface PucharPP { key: string; dysc: Dyscyplina; sezon: number; nazwa: string; druzyny: DruzynaPP[]; rundy: RundaPP[]; grupy?: number[][]; zwyciezca?: number; finalista?: number; trzeci?: number }

export const NAZWA_PP: Record<Dyscyplina, string> = { futsal: "Puchar Polski w futsalu", plaza: "Puchar Polski w piłce nożnej plażowej" };
/** Regulamin PZPN (futsal) — makroregiony losowania I rundy i 1/32 finału. */
export const MAKROREGIONY: Record<string, number> = {
  mazowieckie: 1, łódzkie: 1, "warmińsko-mazurskie": 1, podlaskie: 1,
  zachodniopomorskie: 2, pomorskie: 2, "kujawsko-pomorskie": 2, wielkopolskie: 2,
  śląskie: 3, dolnośląskie: 3, opolskie: 3, lubuskie: 3,
  świętokrzyskie: 4, lubelskie: 4, podkarpackie: 4, małopolskie: 4,
};
/** Model gry: „północ” = makroregiony I–II, „południe” = III–IV (regulamin nie wymienia województw). */
const polnoc = (woj: string) => (MAKROREGIONY[woj] ?? 1) <= 2;
const WOJ = Object.keys(MAKROREGIONY);
export const MIASTA: Record<string, string[]> = {
  mazowieckie: ["Warszawa", "Radom", "Płock", "Siedlce", "Ostrołęka", "Ciechanów", "Pruszków", "Legionowo"], łódzkie: ["Łódź", "Piotrków Trybunalski", "Pabianice", "Tomaszów Mazowiecki", "Bełchatów", "Zgierz", "Skierniewice", "Kutno"],
  "warmińsko-mazurskie": ["Olsztyn", "Elbląg", "Ełk", "Ostróda", "Iława", "Giżycko", "Kętrzyn", "Mrągowo"], podlaskie: ["Białystok", "Suwałki", "Łomża", "Augustów", "Bielsk Podlaski", "Zambrów", "Grajewo", "Hajnówka"],
  zachodniopomorskie: ["Szczecin", "Koszalin", "Stargard", "Kołobrzeg", "Świnoujście", "Szczecinek", "Police", "Wałcz"], pomorskie: ["Gdańsk", "Gdynia", "Słupsk", "Tczew", "Starogard Gdański", "Wejherowo", "Chojnice", "Malbork"],
  "kujawsko-pomorskie": ["Bydgoszcz", "Toruń", "Włocławek", "Grudziądz", "Inowrocław", "Brodnica", "Świecie", "Chełmno"], wielkopolskie: ["Poznań", "Kalisz", "Konin", "Piła", "Ostrów Wielkopolski", "Gniezno", "Leszno", "Śrem"],
  śląskie: ["Katowice", "Gliwice", "Bytom", "Zabrze", "Rybnik", "Tychy", "Chorzów", "Bielsko-Biała"], dolnośląskie: ["Wrocław", "Wałbrzych", "Legnica", "Jelenia Góra", "Lubin", "Głogów", "Świdnica", "Bolesławiec"],
  opolskie: ["Opole", "Kędzierzyn-Koźle", "Nysa", "Brzeg", "Kluczbork", "Prudnik", "Strzelce Opolskie", "Namysłów"], lubuskie: ["Zielona Góra", "Gorzów Wielkopolski", "Nowa Sól", "Żary", "Żagań", "Świebodzin", "Międzyrzecz", "Kostrzyn nad Odrą"],
  świętokrzyskie: ["Kielce", "Ostrowiec Świętokrzyski", "Starachowice", "Skarżysko-Kamienna", "Sandomierz", "Końskie", "Busko-Zdrój", "Jędrzejów"], lubelskie: ["Lublin", "Zamość", "Chełm", "Biała Podlaska", "Puławy", "Świdnik", "Kraśnik", "Łuków"],
  podkarpackie: ["Rzeszów", "Przemyśl", "Stalowa Wola", "Mielec", "Tarnobrzeg", "Krosno", "Dębica", "Sanok"], małopolskie: ["Kraków", "Tarnów", "Nowy Sącz", "Oświęcim", "Chrzanów", "Olkusz", "Nowy Targ", "Bochnia"],
};
const MORZE = ["Gdańsk", "Gdynia", "Sopot", "Kołobrzeg", "Ustka", "Władysławowo", "Łeba", "Międzyzdroje", "Darłowo", "Hel", "Łódź", "Warszawa", "Poznań", "Wrocław", "Szczecin", "Białystok", "Kraków", "Lublin", "Katowice", "Bydgoszcz"];
const RDZEN: Record<Dyscyplina, string[]> = { futsal: ["Parkiet", "Kometa", "Iskra Hala", "Sprint", "Odlot", "Bandy", "Tempo", "Rykoszet", "Zryw", "Halny", "Akademia Hali", "Torpeda"], plaza: ["Piasek", "Fala", "Mewa", "Bryza", "Wydma", "Muszla", "Latarnia", "Mola", "Przypływ", "Słońce", "Sztorm", "Bosa Stopa"] };
const KOD_POZ: Record<string, number> = { fEkstra: 1, fI: 2, fII: 3, fZPN: 4, pEkstra: 1, pI: 2 };
const LICZBA_FUTSAL = { 1: 16, 2: 24, 3: 32 } as Record<number, number>;
const ZPN_NA_WOJ = 8; // model: 8 drużyn w pucharze wojewódzkim (regulaminy ZPN różne)

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dzienTyg = (r: number, m: number, d: number, dt: number, plus = 0) => { const x = new Date(r, m - 1, d); while (x.getDay() !== dt) x.setDate(x.getDate() + 1); x.setDate(x.getDate() + plus); return iso(x); };

/** Rundy pucharu futsalu (sezon R/R+1). Daty etapu I i rund do 1/2 — model gry; finał 1 i 3 maja — regulamin PZPN (pkt 10.3). */
export function rundyFutsalu(R: number): RundaPP[] {
  const sob = (m: number, d: number, r = R) => dzienTyg(r, m, d, 6);
  return [
    { kod: "w1", nazwa: "Puchar ZPN — 1/4 finału", daty: [sob(9, 19)], losowanie: "woj", wchodza: [4] },
    { kod: "w2", nazwa: "Puchar ZPN — 1/2 finału", daty: [sob(10, 3)], losowanie: "woj" },
    { kod: "w3", nazwa: "Puchar ZPN — finał", daty: [sob(10, 17)], losowanie: "woj" },
    { kod: "r1", nazwa: "I runda", daty: [sob(11, 7)], losowanie: "makro", wchodza: [3] },
    { kod: "r32", nazwa: "1/32 finału", daty: [sob(11, 28)], losowanie: "makro", wchodza: [2, 1] },
    { kod: "r16", nazwa: "1/16 finału", daty: [sob(1, 16, R + 1)], losowanie: "pnpd" },
    { kod: "r8", nazwa: "1/8 finału", daty: [sob(2, 6, R + 1)], losowanie: "pnpd" },
    { kod: "r4", nazwa: "1/4 finału", daty: [sob(3, 6, R + 1)], losowanie: "wolne" },
    { kod: "r2", nazwa: "1/2 finału", daty: [sob(3, 28, R + 1), sob(4, 11, R + 1)], losowanie: "wolne" },
    { kod: "f", nazwa: "finał", daty: [`${R + 1}-05-01`, `${R + 1}-05-03`], losowanie: "wolne" },
  ];
}
/** Puchar plażowy (rok R): turniej 16 drużyn w lipcu (model gry — formułę co sezon ustala Komisja PZPN). */
// 2.1.23 (b): termin i miejsce — Pomorski ZPN (pomorski-zpn.pl, „Ekstraklasa beach soccera w Gdańsku-Brzeźnie…”, 22.07.2026):
//   „Puchar Polski mężczyzn, który zostanie rozegrany w Gdańsku w dniach 23-26 lipca” (czwartek–niedziela, tydzień po drugim
//   turnieju Ekstraklasy: „W ubiegły weekend w Gdańsku rozegraliśmy drugi turniej Ekstraklasy”). Wcześniej: czwartek od 9.07, 5 dni.
//   MODEL: kolejne lata — czwartek od 23.07 (zawsze pierwszy czwartek po drugim turnieju Ekstraklasy z rozgrywki.terminy, przed MP),
//   podział na dni (3. kolejka grup i ćwierćfinał w sobotę, półfinały i finał w niedzielę — do 2 meczów dziennie, II/29 art. 10 ust. 7).
export function rundyPlazy(R: number): RundaPP[] {
  const czw = (plus: number) => dzienTyg(R, 7, 23, 4, plus);
  return [
    { kod: "g1", nazwa: "faza grupowa — 1. kolejka", daty: [czw(0)], losowanie: "grupy", wchodza: [1, 2] },
    { kod: "g2", nazwa: "faza grupowa — 2. kolejka", daty: [czw(1)], losowanie: "grupy" },
    { kod: "g3", nazwa: "faza grupowa — 3. kolejka", daty: [czw(2)], losowanie: "grupy" },
    { kod: "qf", nazwa: "ćwierćfinał", daty: [czw(2)], losowanie: "drabinka" },
    { kod: "sf", nazwa: "półfinał", daty: [czw(3)], losowanie: "drabinka" },
    { kod: "f", nazwa: "finał i mecz o 3. miejsce", daty: [czw(3)], losowanie: "drabinka" },
  ];
}

function sila(poz: number, f: number, dysc: Dyscyplina) { return Math.round((dysc === "futsal" ? [0, 72, 60, 50, 40][poz] : [0, 66, 52][poz]) + (f - 0.5) * 16); }

/** Drużyny osób w lidze z pucharu (kod → poziom), z województwem klubu macierzystego. */
function druzynyOsob(s: StanGry, osoby: { z: Zawodnik; o: OsobaFP }[], dysc: Dyscyplina, sezon: number) {
  const out: { nazwa: string; miasto: string; woj: string; poz: number }[] = [];
  for (const { z, o } of osoby) {
    const u = o.udzial[dysc]; if (!u || u.sezon !== sezon) continue;
    const L = stanFP(s).ligi[u.ligaKey]; const poz = L ? KOD_POZ[L.kod] : undefined; if (!poz) continue;
    const k = z.klubId ? s.kluby[z.klubId] : undefined;
    const d = L!.druzyny.find((x) => x.nazwa === u.druzyna);
    const woj = (k?.woj ?? k?.przynaleznosc?.woj ?? "").toLowerCase();
    out.push({ nazwa: u.druzyna, miasto: d?.miasto ?? k?.miasto ?? "", woj: MAKROREGIONY[woj] ? woj : WOJ.find((w) => MIASTA[w].includes(d?.miasto ?? "")) ?? "mazowieckie", poz });
  }
  return out;
}

function nowyPuchar(s: StanGry, dysc: Dyscyplina, sezon: number): PucharPP {
  const key = `pp|${dysc}|${sezon}`; const r = losFP(s, "pucharFP", key, "druzyny");
  const uzyte = new Set<string>(); const druzyny: DruzynaPP[] = [];
  const nowa = (poz: number, woj: string, miasta: string[]) => {
    let nazwa = "", m = "";
    for (let p = 0; p < 40 && (!nazwa || uzyte.has(nazwa)); p++) { m = r.wybierz(miasta); nazwa = `${r.wybierz(RDZEN[dysc])} ${m}`; }
    if (uzyte.has(nazwa)) nazwa = `${nazwa} II`;
    uzyte.add(nazwa); druzyny.push({ nazwa, miasto: m, woj, poz, sila: sila(poz, r.f(), dysc) });
  };
  const pir = piramidaKlubow(s, dysc, sezon) ?? []; // 2.2.0 (FP1): prawdziwe kluby także w kolejnych sezonach
  // drużyny lig z gry (jeśli ktoś w nich gra) — te same nazwy co w tabeli
  for (const L of Object.values(stanFP(s).ligi)) {
    const poz = KOD_POZ[L.kod]; if (!poz || L.dysc !== dysc || L.sezon !== sezon || L.poziom > 1) continue;
    for (const d of L.druzyny) if (!uzyte.has(d.nazwa)) { uzyte.add(d.nazwa); const woj = pir.find((k) => k.n === d.nazwa)?.w ?? WOJ.find((w) => MIASTA[w].includes(d.miasto)) ?? r.wybierz(WOJ); druzyny.push({ nazwa: d.nazwa, miasto: d.miasto, woj, poz, sila: sila(poz, r.f(), dysc) }); }
  }
  // 2.2.0 (FP1): kluby wszystkich szczebli z piramidy, od najwyższego
  for (const k of pir) { const poz = KOD_POZ[k.k], ile = dysc === "futsal" ? LICZBA_FUTSAL[poz] : poz === 1 ? 10 : 6; if (!poz || uzyte.has(k.n) || (ile && druzyny.filter((d) => d.poz === poz).length >= ile) || (poz === 4 && druzyny.filter((d) => d.poz === 4 && d.woj === k.w).length >= ZPN_NA_WOJ)) continue; uzyte.add(k.n); druzyny.push({ nazwa: k.n, miasto: k.m, woj: MAKROREGIONY[k.w] ? k.w : r.wybierz(WOJ), poz, sila: sila(poz, r.f(), dysc) }); }
  if (dysc === "futsal") {
    for (const poz of [1, 2, 3]) while (druzyny.filter((d) => d.poz === poz).length < LICZBA_FUTSAL[poz]) {
      // II liga: brakujące miejsca w makroregionie, w którym jest najmniej drużyn (I runda grana w makroregionach)
      const ile = (m: number) => druzyny.filter((d) => d.poz === 3 && MAKROREGIONY[d.woj] === m).length, mk = [1, 2, 3, 4].sort((a, b) => ile(a) - ile(b) || a - b)[0], WM = poz === 3 ? WOJ.filter((w) => MAKROREGIONY[w] === mk) : WOJ;
      const w = WM[druzyny.filter((d) => d.poz === poz).length % WM.length]; nowa(poz, w, MIASTA[w]); }
    for (const w of WOJ) while (druzyny.filter((d) => d.poz === 4 && d.woj === w).length < ZPN_NA_WOJ) nowa(4, w, MIASTA[w]);
  } else {
    while (druzyny.filter((d) => d.poz === 1).length < 10) nowa(1, r.wybierz(WOJ), MORZE);
    while (druzyny.filter((d) => d.poz === 2).length < 6) nowa(2, r.wybierz(WOJ), MORZE);
  }
  return { key, dysc, sezon, nazwa: NAZWA_PP[dysc], druzyny, rundy: dysc === "futsal" ? rundyFutsalu(sezon) : rundyPlazy(sezon) };
}

/** Drużyny osób trafiają do pucharu (zastępują drużynę tego samego szczebla i województwa, która jeszcze nie grała). */
function wstawDruzynyOsob(P: PucharPP, osobyD: ReturnType<typeof druzynyOsob>) {
  const grali = new Set(P.rundy.flatMap((x) => (x.pary ?? []).flat()));
  for (const d of osobyD) {
    if (P.druzyny.some((x) => x.nazwa === d.nazwa)) continue;
    const kand = P.druzyny.findIndex((x, i) => x.poz === d.poz && !grali.has(i) && (d.poz !== 4 || x.woj === d.woj) && !osobyD.some((o) => o.nazwa === x.nazwa));
    if (kand >= 0) P.druzyny[kand] = { ...P.druzyny[kand], nazwa: d.nazwa, miasto: d.miasto || P.druzyny[kand].miasto, woj: d.poz === 4 ? P.druzyny[kand].woj : d.woj };
  }
}

const poisson = (r: ReturnType<typeof losFP>, lam: number) => { let k = 0, p = 1; const e = Math.exp(-lam); do { k++; p *= r.f(); } while (p > e); return k - 1; };
/** Mecz pucharowy (model: Poisson jak w lidze, własny los). `rozstrzygnij` — dogrywka (futsal 2×5, plaża 3 min) i karne. */
export function meczPP(s: StanGry, P: PucharPP, rk: string, leg: number, a: number, b: number, o: { dom: boolean; rozstrzygnij: boolean; doGoli?: [number, number] }): MeczPP {
  const r = losFP(s, "pucharFP", P.key, rk, leg, a, b);
  const lam = P.dysc === "futsal" ? 3 : 4; const sa = P.druzyny[a].sila + (o.dom ? 3 : 0), sb = P.druzyny[b].sila;
  const ga = poisson(r, lam * Math.exp((sa - sb) / 45)), gb = poisson(r, lam * Math.exp((sb - sa) / 45));
  const m: MeczPP = { a, b, ga, gb };
  const [ta, tb] = o.doGoli ?? [0, 0]; // dwumecz: bilans z pierwszego meczu (z perspektywy a/b tego meczu)
  if (!o.rozstrzygnij || ga + ta !== gb + tb) return m;
  const d = (P.dysc === "futsal" ? 10 / 40 : 3 / 36) * lam;
  m.dogr = true; m.ga += poisson(r, d * Math.exp((sa - sb) / 45)); m.gb += poisson(r, d * Math.exp((sb - sa) / 45));
  if (m.ga + ta !== m.gb + tb) return m;
  const wygrA = r.szansa(Math.min(0.75, Math.max(0.25, 0.5 + (sa - sb) / 200)));
  const k = r.int(3, 5), kz = k - 1 - (r.szansa(0.4) ? 1 : 0);
  m.karne = wygrA ? [k, Math.max(0, kz)] : [Math.max(0, kz), k];
  return m;
}
const zwyciezca = (m: MeczPP) => (m.karne ? (m.karne[0] > m.karne[1] ? m.a : m.b) : m.ga > m.gb ? m.a : m.b);

/** Losowanie par z podziałem na grupy (makroregiony / północ-południe / województwa); nieparzyste reszty łączone między grupami. */
function losujPary(s: StanGry, P: PucharPP, R: RundaPP, uczestnicy: number[]): [number, number][] {
  const r = losFP(s, "pucharFP", P.key, R.kod, "losowanie");
  const klucz = (i: number) => R.losowanie === "woj" ? P.druzyny[i].woj : R.losowanie === "makro" ? String(MAKROREGIONY[P.druzyny[i].woj] ?? 1) : R.losowanie === "pnpd" ? (polnoc(P.druzyny[i].woj) ? "N" : "S") : "*";
  const grupy = new Map<string, number[]>();
  for (const i of uczestnicy) { const k = klucz(i); (grupy.get(k) ?? grupy.set(k, []).get(k)!).push(i); }
  const pary: [number, number][] = []; const reszta: number[] = [];
  const paruj = (l: number[]) => { const t = r.tasuj([...l]); for (let i = 0; i + 1 < t.length; i += 2) pary.push([t[i], t[i + 1]]); if (t.length % 2) reszta.push(t[t.length - 1]); };
  for (const k of [...grupy.keys()].sort()) paruj(grupy.get(k)!);
  paruj(reszta.splice(0));
  if (reszta.length) pary.push([reszta[0], -1]); // wolny los (tylko przy nieparzystej liczbie — w formacie PZPN nie występuje)
  // gospodarz: drużyna z niższej klasy; ta sama klasa — wylosowana jako pierwsza (regulamin, pkt 4.3–8.3)
  return pary.map(([a, b]) => (b >= 0 && P.druzyny[b].poz > P.druzyny[a].poz ? [b, a] : [a, b]));
}

function rundaFutsalu(s: StanGry, P: PucharPP, ri: number, dzis: string): boolean {
  const R = P.rundy[ri]; const prev = ri ? P.rundy[ri - 1] : undefined;
  if (prev && !prev.awans) return false;
  if (!R.pary) {
    if (R.daty[0] > dzis) return false;
    const wch = (R.wchodza ?? []).flatMap((p) => P.druzyny.map((d, i) => (d.poz === p ? i : -1)).filter((i) => i >= 0));
    R.pary = losujPary(s, P, R, [...(prev?.awans ?? []), ...wch]); R.mecze = R.daty.map(() => null);
  }
  for (let leg = 0; leg < R.daty.length; leg++) {
    if (R.mecze![leg] || R.daty[leg] > dzis) continue;
    const ost = leg === R.daty.length - 1;
    R.mecze![leg] = R.pary.filter(([, b]) => b >= 0).map(([a, b]) => {
      if (!leg) return meczPP(s, P, R.kod, 0, a, b, { dom: true, rozstrzygnij: ost });
      // rewanż: gospodarzem drużyna z drugiego miejsca pary; o awansie punkty (3/1/0), potem bilans, dogrywka, karne
      const m1 = R.mecze![0]!.find((m) => m.a === a && m.b === b)!;
      const pts = (x: number, y: number) => (x > y ? 3 : x === y ? 1 : 0);
      const m2a = meczPP(s, P, R.kod, 1, b, a, { dom: true, rozstrzygnij: false });
      const pb = pts(m1.gb, m1.ga) + pts(m2a.ga, m2a.gb), pa = pts(m1.ga, m1.gb) + pts(m2a.gb, m2a.ga);
      if (pa !== pb) return m2a;
      return meczPP(s, P, R.kod, 1, b, a, { dom: true, rozstrzygnij: true, doGoli: [m1.gb, m1.ga] });
    });
  }
  if (R.mecze!.some((x) => !x)) return false;
  R.awans = R.pary.map(([a, b]) => {
    if (b < 0) return a;
    if (R.daty.length === 1) return zwyciezca(R.mecze![0]!.find((m) => m.a === a && m.b === b)!);
    const m1 = R.mecze![0]!.find((m) => m.a === a && m.b === b)!, m2 = R.mecze![1]!.find((m) => m.a === b && m.b === a)!;
    if (m2.karne) return zwyciezca(m2);
    if (m2.dogr) return m1.ga + m2.gb > m1.gb + m2.ga ? a : b; // dogrywka po remisie w dwumeczu
    const pts = (x: number, y: number) => (x > y ? 3 : x === y ? 1 : 0);
    const pa = pts(m1.ga, m1.gb) + pts(m2.gb, m2.ga), pb = pts(m1.gb, m1.ga) + pts(m2.ga, m2.gb);
    if (pa !== pb) return pa > pb ? a : b;
    return m1.ga + m2.gb >= m1.gb + m2.ga ? a : b;
  });
  if (R.kod === "f") { P.zwyciezca = R.awans[0]; const [a, b] = R.pary[0]; P.finalista = P.zwyciezca === a ? b : a; }
  return true;
}

/** Tabela grupy plażowej: 3 pkt — zwycięstwo, 2 — po dogrywce, 1 — po karnych (regulamin 2026, art. 8). */
export function tabelaGrupyPP(P: PucharPP, g: number[]): { i: number; pkt: number; bz: number; bs: number }[] {
  const t = new Map(g.map((i) => [i, { i, pkt: 0, bz: 0, bs: 0 }]));
  for (const R of P.rundy.filter((x) => x.losowanie === "grupy")) for (const m of (R.mecze ?? []).flat()) {
    if (!m || !t.has(m.a) || !t.has(m.b)) continue;
    const A = t.get(m.a)!, B = t.get(m.b)!; A.bz += m.ga; A.bs += m.gb; B.bz += m.gb; B.bs += m.ga;
    const w = zwyciezca(m) === m.a ? A : B; w.pkt += m.karne ? 1 : m.dogr ? 2 : 3;
  }
  return [...t.values()].sort((x, y) => y.pkt - x.pkt || (y.bz - y.bs) - (x.bz - x.bs) || y.bz - x.bz || x.i - y.i);
}

function rundaPlazy(s: StanGry, P: PucharPP, ri: number, dzis: string): boolean {
  const R = P.rundy[ri]; const prev = ri ? P.rundy[ri - 1] : undefined;
  if (prev && !prev.awans) return false;
  if (R.daty[0] > dzis) return false;
  if (!P.grupy) { // losowanie grup: koszyk 1 — 4 najlepsze drużyny Ekstraklasy (model), reszta losowo
    const r = losFP(s, "pucharFP", P.key, "grupy");
    const wg = P.druzyny.map((_, i) => i).sort((x, y) => P.druzyny[x].poz - P.druzyny[y].poz || P.druzyny[y].sila - P.druzyny[x].sila);
    const kosz1 = wg.slice(0, 4), reszta = r.tasuj(wg.slice(4));
    P.grupy = kosz1.map((i, g) => [i, ...reszta.slice(g * 3, g * 3 + 3)]);
  }
  if (R.losowanie === "grupy") {
    const n = Number(R.kod.slice(1)) - 1; const UKL = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
    R.pary = P.grupy.flatMap((g) => UKL[n].map(([x, y]) => [g[x], g[y]] as [number, number]));
    R.mecze = [R.pary.map(([a, b]) => meczPP(s, P, R.kod, 0, a, b, { dom: false, rozstrzygnij: true }))];
    R.awans = R.kod === "g3" ? P.grupy.flatMap((g) => tabelaGrupyPP(P, g).slice(0, 2).map((x) => x.i)) : [];
    return true;
  }
  const A = prev!.awans!;
  if (R.kod === "qf") R.pary = [[A[0], A[3]], [A[2], A[1]], [A[4], A[7]], [A[6], A[5]]]; // 1. grupy A — 2. grupy B itd.
  else if (R.kod === "sf") R.pary = [[A[0], A[1]], [A[2], A[3]]];
  else { const sf = P.rundy.find((x) => x.kod === "sf")!; const prz = sf.pary!.map(([a, b]) => (A.includes(a) ? b : a)); R.pary = [[A[0], A[1]], [prz[0], prz[1]]]; }
  R.mecze = [R.pary.map(([a, b], i) => meczPP(s, P, R.kod, i, a, b, { dom: false, rozstrzygnij: true }))];
  R.awans = R.mecze[0]!.map(zwyciezca);
  if (R.kod === "f") { P.zwyciezca = R.awans[0]; P.finalista = R.pary[0][0] === P.zwyciezca ? R.pary[0][1] : R.pary[0][0]; P.trzeci = R.awans[1]; R.awans = [R.awans[0]]; }
  return true;
}

const wynikTxt = (m: MeczPP, my: number) => { const [x, y] = m.a === my ? [m.ga, m.gb] : [m.gb, m.ga]; const k = m.karne ? (m.a === my ? m.karne : [m.karne[1], m.karne[0]]) : null; return `${x}:${y}${m.dogr && !k ? " po dogrywce" : ""}${k ? `, karne ${k[0]}:${k[1]}` : ""}`; };

/** Dzień pucharów (wołane z futsalPlazaDnia): tworzy puchar sezonu, przeprowadza losowania i rundy z datą ≤ dziś,
 *  wpisy w raporcie dnia dla osób, których drużyna gra; trofeum w gablocie (1. i 2. miejsce). */
export function pucharyDnia(s: StanGry, osoby: { z: Zawodnik; o: OsobaFP }[]): void {
  const dt = dataB(s); const dzis = isoB(dt);
  const sezF = sezonDaty(dt), rokP = dt.getFullYear();
  for (const [dysc, sezon] of [["futsal", sezF], ["plaza", rokP]] as [Dyscyplina, number][]) postepPucharu(s, dysc, sezon, dzis, osoby);
  // zapis gry: zostają puchary bieżącego i poprzedniego sezonu
  const pp = stanFP(s).puchary ?? {};
  for (const k of Object.keys(pp)) { const P = pp[k]; if (P.sezon < (P.dysc === "futsal" ? sezF : rokP) - 1) delete pp[k]; }
}

/** Postęp pucharu do dnia `dzis` (ISO): utworzenie w oknie sezonu, losowania i rundy z datą ≤ dziś, wpisy osób. */
export function postepPucharu(s: StanGry, dysc: Dyscyplina, sezon: number, dzis: string, osoby: { z: Zawodnik; o: OsobaFP }[]): PucharPP | undefined {
  const pp = (stanFP(s).puchary ??= {});
  {
    const key = `pp|${dysc}|${sezon}`;
    const okno = dysc === "futsal" ? dzis >= `${sezon}-09-01` && dzis <= `${sezon + 1}-06-30` : dzis >= `${sezon}-05-01` && dzis <= `${sezon}-09-30`;
    if (!pp[key] && !okno) return undefined;
    const P = (pp[key] ??= nowyPuchar(s, dysc, sezon));
    if (P.zwyciezca !== undefined) return P;
    const od = druzynyOsob(s, osoby, dysc, sezon);
    for (let ri = 0; ri < P.rundy.length; ri++) {
      const R = P.rundy[ri]; if (R.awans) continue;
      if (!R.pary) wstawDruzynyOsob(P, od);
      const ok = dysc === "futsal" ? rundaFutsalu(s, P, ri, dzis) : rundaPlazy(s, P, ri, dzis);
      if (!ok) break;
      const aw = (R as RundaPP).awans; // ustawione w rundzie (narrowing TS sprzed wywołania)
      for (const { z, o } of osoby) {
        const u = o.udzial[dysc]; const my = u ? P.druzyny.findIndex((d) => d.nazwa === u.druzyna) : -1; if (my < 0) continue;
        for (const m of (R.mecze ?? []).flat()) {
          if (!m || (m.a !== my && m.b !== my)) continue;
          const rywal = P.druzyny[m.a === my ? m.b : m.a].nazwa;
          logB(s, osobaB(s, z.id), 31, dysc === "futsal" ? "🏆" : "🏖", tekstFP(s, "puchar_mecz", `pp|${z.id}|${P.key}|${R.kod}|${m.a}|${m.b}`, { imie: pelne(z), druzyna: u!.druzyna, rywal, wynik: wynikTxt(m, my), runda: R.nazwa, puchar: P.nazwa }), 2);
        }
        const gral = (R.pary ?? []).some(([a, b]) => a === my || b === my);
        if (gral && aw && !aw.includes(my) && R.kod !== "f" && R.losowanie !== "grupy")
          logB(s, osobaB(s, z.id), 31, "📕", tekstFP(s, "puchar_odpada", `ppo|${z.id}|${P.key}|${R.kod}`, { imie: pelne(z), druzyna: u!.druzyna, runda: R.nazwa, puchar: P.nazwa }), 2);
        if (R.kod === "g3" && P.grupy?.some((g) => g.includes(my)) && !aw?.includes(my))
          logB(s, osobaB(s, z.id), 31, "📕", tekstFP(s, "puchar_odpada", `ppo|${z.id}|${P.key}|g`, { imie: pelne(z), druzyna: u!.druzyna, runda: "faza grupowa", puchar: P.nazwa }), 2);
        // 2.1.19 (H9): etap wojewódzki — zdobywca i finalista pucharu ZPN w gablocie (zdobywca przechodzi do etapu PZPN)
        if (R.kod === "w3" && aw) { const para = (R.pary ?? []).find(([a, b]) => a === my || b === my);
          if (para) { const miejsce = aw.includes(my) ? 1 : 2; const woj = P.druzyny[my].woj;
            o.turnieje.unshift({ d: dzienB(s), nazwa: `${nazwaPucharuZPN(woj)} ${sezon}/${String(sezon + 1).slice(2)}`, miejsce, dysc }); if (o.turnieje.length > 20) o.turnieje.length = 20;
            logB(s, osobaB(s, z.id), 31, miejsce === 1 ? "🏆" : "🥈", tekstFP(s, miejsce === 1 ? "puchar_zdobyty" : "puchar_final", `ppzpn|${z.id}|${P.key}`, { imie: pelne(z), druzyna: u!.druzyna, puchar: nazwaPucharuZPN(woj), miejsce }), 3); } }
        if (P.zwyciezca !== undefined && [P.zwyciezca, P.finalista, P.trzeci].includes(my)) {
          const miejsce = my === P.zwyciezca ? 1 : my === P.finalista ? 2 : 3;
          const sezTxt = dysc === "futsal" ? `${sezon}/${String(sezon + 1).slice(2)}` : String(sezon);
          o.turnieje.unshift({ d: dzienB(s), nazwa: `${P.nazwa} ${sezTxt}`, miejsce, dysc }); if (o.turnieje.length > 20) o.turnieje.length = 20;
          logB(s, osobaB(s, z.id), 31, miejsce === 1 ? "🏆" : "🥈", tekstFP(s, miejsce === 1 ? "puchar_zdobyty" : "puchar_final", `ppz|${z.id}|${P.key}`, { imie: pelne(z), druzyna: u!.druzyna, puchar: `${P.nazwa} ${sezTxt}`, miejsce }), 3);
        }
      }
    }
    return P;
  }
}

/** 2.1.19 (H9): nazwa etapu wojewódzkiego (etap I Pucharu Polski prowadzą wojewódzkie ZPN — uchwała PZPN II/29 z 11.08.2025). */
export const nazwaPucharuZPN = (woj: string) => `Puchar Polski w futsalu — etap wojewódzki (${woj})`;
/** 2.1.19 (H9): zdobywcy i finaliści pucharów ZPN (16 województw) — kto przeszedł do etapu PZPN. */
export function zdobywcyZPN(P: PucharPP | undefined): { woj: string; zdobywca: string; finalista: string; wynik: string }[] {
  const R = P?.rundy.find((r) => r.kod === "w3"); if (!P || !R?.awans || !R.pary) return [];
  return R.pary.filter(([, b]) => b >= 0).map(([a, b]) => { const w = R.awans!.find((x) => x === a || x === b)!; const m = R.mecze?.[0]?.find((x) => x.a === a && x.b === b);
    return { woj: P.druzyny[a].woj, zdobywca: P.druzyny[w].nazwa, finalista: P.druzyny[w === a ? b : a].nazwa, wynik: m ? `${m.ga}:${m.gb}${m.karne ? ` (k. ${m.karne[0]}:${m.karne[1]})` : m.dogr ? " (dogr.)" : ""}` : "" }; })
    .sort((x, y) => x.woj.localeCompare(y.woj, "pl"));
}

/** Widok pucharu dla zakładki „Hala i plaża” (stan rozgrywek, ścieżka drużyny osoby, zdobywca). */
export function widokPucharu(P: PucharPP | undefined, druzyna?: string) {
  if (!P) return undefined;
  const my = druzyna ? P.druzyny.findIndex((d) => d.nazwa === druzyna) : -1;
  const rozegrane = P.rundy.filter((r) => r.awans);
  const nast = P.rundy.find((r) => !r.awans);
  const sciezka = my < 0 ? [] : P.rundy.flatMap((r) => (r.mecze ?? []).flat().filter((m): m is MeczPP => !!m && (m.a === my || m.b === my)).map((m) => ({ runda: r.nazwa, rywal: P.druzyny[m.a === my ? m.b : m.a].nazwa, wynik: wynikTxt(m, my) })));
  const odpadl = P.rundy.some((r) => r.awans && (r.losowanie === "grupy" ? r.kod === "g3" && !!P.grupy?.some((g) => g.includes(my)) : (r.pary ?? []).some(([a, b]) => a === my || b === my)) && !r.awans.includes(my));
  const wGrze = my >= 0 && !odpadl && (P.zwyciezca === undefined || P.zwyciezca === my);
  const final = P.rundy.find((r) => r.kod === "f");
  return {
    nazwa: P.nazwa, sezon: P.dysc === "futsal" ? `${P.sezon}/${String(P.sezon + 1).slice(2)}` : String(P.sezon), dysc: P.dysc,
    druzyn: P.druzyny.length, etap: nast ? `${nast.nazwa} (${nast.daty[0]})` : "zakończony", rozegrane: rozegrane.length, rund: P.rundy.length,
    zwyciezca: P.zwyciezca !== undefined ? P.druzyny[P.zwyciezca].nazwa : undefined, finalista: P.finalista !== undefined ? P.druzyny[P.finalista].nazwa : undefined,
    final: final?.mecze?.[0]?.[0] ? final.mecze.flatMap((x) => x ?? []).slice(0, P.dysc === "futsal" ? 2 : 1).map((m) => `${P.druzyny[m.a].nazwa} — ${P.druzyny[m.b].nazwa} ${m.ga}:${m.gb}${m.karne ? ` (k. ${m.karne[0]}:${m.karne[1]})` : m.dogr ? " (dogr.)" : ""}`) : [],
    druzyna: my >= 0 ? P.druzyny[my].nazwa : undefined, wGrze: my >= 0 ? wGrze : undefined, sciezka,
    zpn: P.dysc === "futsal" ? zdobywcyZPN(P) : [], // 2.1.19 (H9)
  };
}
