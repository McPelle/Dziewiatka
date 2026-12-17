// System nagród: trofea zespołowe (mistrzostwa wszystkich szczebli, awanse, puchary centralne i ZPN, superpuchary),
// medale dla zawodników, nagrody indywidualne (Gala Ekstraklasy, nagrody miesięczne, plebiscyt „Piłki Nożnej”, plebiscyty
// regionalne), premie finansowe — wszystko wg katalogów z danymi i źródłami: data/nagrodyCentralne.ts i data/nagrodyZpn.ts.
// Zapis: s.trofeaKlubow (historia trofeów każdego klubu), s.trofeaTrenera (gablota kariery), s.galeriaSlaw (nagrody indywidualne),
// z.nagrody (profil zawodnika). Wszystkie pola opcjonalne — stare zapisy działają (gablota uzupełnia się z s.historia).
import { NAGRODY_IND_CENTRALNE, PREMIE_PP_CENTRALNY, TROFEA_CENTRALNE, type KodNagrodyInd, type TrofeumKatalog } from "../data/nagrodyCentralne";
import { nagrodyZpnKod, type NagrodaLigiZpn, type NagrodyZpn, type SzczebelReg } from "../data/nagrodyZpn";
import { dateKolejki, kalendarzSzczebla, rokJesieni } from "./kalendarz";
import { podokregLigi, wojKlubu } from "./regiony";
import { modelTrofeumP3 } from "./projektyTrofeow";
import { jestMlodziezowcem, tabelaLigi } from "./swiat";
import type { Historia, Liga, StanGry, WpisNagrody, WpisTrofeum, Zawodnik } from "./types";
import { ZPN, zpnGracza, zpnZnany, podokregSciezki } from "./zpn";
import { odm } from "./losuj";

/** Nazwa ligi w dopełniaczu na początku („Klasa A podlaska” → „klasy A podlaska”, „IV liga” → „IV ligi”, „Betclic 3. Liga” → „Betclic 3. Ligi”). */
export function ligaWDopelniaczu(nazwa: string): string {
  return nazwa
    .replace(/^Klasa okręgowa/, "klasy okręgowej")
    .replace(/^Liga okręgowa/, "ligi okręgowej")
    .replace(/^Klasa /, "klasy ")
    .replace(/^((?:[IVX]+|Betclic \d\.|\d\.) )(L|l)iga\b/, (_m, a: string, l: string) => `${a}${l}igi`)
    // przymiotnik województwa zaraz po nazwie: „IV ligi pomorska” → „IV ligi pomorskiej”, „klasy A zachodniopomorska” → „…pomorskiej”
    .replace(/^((?:klasy [ABC]|klasy okręgowej|ligi okręgowej|(?:[IVX]+|Betclic \d\.|\d\.) [Ll]igi)(?: —)? [a-ząćęłńóśźż-]+)(sk|ck|dzk)a\b/, (_m, a: string, b: string) => `${a}${b}iej`);
}

const MIES = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];
export const sezonNagrody = (sezon: number) => { const r = rokJesieni(sezon); return `${r}/${String((r + 1) % 100).padStart(2, "0")}`; };

function wiadomosc(s: StanGry, tekst: string) {
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
  s.wiadomosci = s.wiadomosci.slice(0, 60);
}

/** Szczebel ligi: centralne „E”, „1”, „2”, „3” albo regionalny (IV, V, okręgowa, A, B, C). */
export function szczebelLigi(nazwa: string, poziom: number): "E" | "1" | "2" | "3" | SzczebelReg {
  if (poziom <= 1 || /ekstraklasa/i.test(nazwa)) return "E";
  if (poziom === 2) return "1";
  if (poziom === 3) return "2";
  if (poziom === 4) return "3";
  if (/^IV liga|IV liga/i.test(nazwa) && poziom === 5) return "IV";
  if (/^V liga/i.test(nazwa)) return "V";
  if (/okręgow/i.test(nazwa)) return "OKR";
  if (/klasa A|A klasa/i.test(nazwa)) return "A";
  if (/klasa B|B klasa/i.test(nazwa)) return "B";
  if (/klasa C|C klasa/i.test(nazwa)) return "C";
  return poziom === 5 ? "IV" : "OKR";
}

/** Dane nagród ZPN gracza (po ścieżce). */
export function nagrodyZpnGracza(s: StanGry): NagrodyZpn | undefined { return nagrodyZpnKod(zpnZnany(s.sciezka)?.kod ?? (s.sciezka ? undefined : zpnGracza(s).kod)); }

/** Podokręg ligi/klubu gracza (do danych podokręgów). */
function podokregDla(s: StanGry, nazwaLigi: string): string {
  return podokregLigi(nazwaLigi) ?? podokregSciezki(s.sciezka) ?? "";
}

/** Nagroda za 1. miejsce w lidze regionalnej wg danych ZPN (z dopasowaniem podokręgu); brak — undefined. */
export function nagrodaLigiZpn(s: StanGry, nazwaLigi: string, poziom: number): NagrodaLigiZpn | undefined {
  const nz = nagrodyZpnGracza(s); if (!nz) return undefined;
  const sz = szczebelLigi(nazwaLigi, poziom); const pod = podokregDla(s, nazwaLigi);
  const pasuje = nz.ligi.filter((l) => (l.szczebel as string[]).includes(sz));
  return pasuje.find((l) => l.podokreg && new RegExp(l.podokreg, "i").test(pod) || l.podokreg && new RegExp(l.podokreg, "i").test(nazwaLigi)) ?? pasuje.find((l) => !l.podokreg);
}

/** Opis trofeum za mistrzostwo danej ligi (katalog centralny albo ZPN). */
export function trofeumMistrza(s: StanGry, nazwaLigi: string, poziom: number): { kod: string; nazwa: string; model3d: string | null; forma: string; medale?: TrofeumKatalog["medale"]; pewnosc: string; voucher?: number } {
  const sz = szczebelLigi(nazwaLigi, poziom);
  const kat = sz === "E" ? TROFEA_CENTRALNE["ekstraklasa-1"] : sz === "1" ? TROFEA_CENTRALNE["liga1-1"] : sz === "2" ? TROFEA_CENTRALNE["liga2-1"] : sz === "3" ? TROFEA_CENTRALNE["liga3-1"] : undefined;
  if (kat) return { kod: kat.kod, nazwa: kat.nazwa, model3d: kat.model3d, forma: kat.forma, medale: kat.medale, pewnosc: kat.pewnosc };
  const l = nagrodaLigiZpn(s, nazwaLigi, poziom);
  if (l) return { kod: "zpn-liga", nazwa: l.nazwa, model3d: l.model3d, forma: l.forma, medale: l.medale ? { kolor: "zloty" } : undefined, pewnosc: l.pewnosc, voucher: l.voucher };
  // brak danych ZPN: tytuł mistrzowski + typowy katalogowy puchar ZPN (archetyp z relacji kilku ZPN — „prawdopodobne”)
  return { kod: "zpn-liga", nazwa: `Mistrzostwo — ${nazwaLigi}`, model3d: "zpn", forma: "tytul", pewnosc: "brak-danych" };
}

/** Dopisuje trofeum do historii klubu (i gabloty trenera, gdy to klub gracza prowadzony w tej chwili). */
export function dodajTrofeum(s: StanGry, klubId: string, t: Omit<WpisTrofeum, "klub"> & { klub?: string }): WpisTrofeum | null {
  const k = s.kluby[klubId]; if (!k) return null;
  const wpis: WpisTrofeum = { ...t, klub: t.klub ?? k.nazwa };
  // P3 (pkt 49): wspólny model „zpn” / brakujący „pp_<woj>” → własny projekt trofeum związku i rozgrywek (engine/projektyTrofeow)
  if (wpis.model3d === "zpn" || wpis.model3d?.startsWith("pp_")) {
    const w = wojKlubu(k); const z = (w ? Object.values(ZPN).find((x) => x.woj === w) : undefined) ?? zpnZnany(s.sciezka) ?? (klubId === s.mojKlub ? zpnGracza(s) : undefined);
    wpis.model3d = modelTrofeumP3(wpis.model3d, wpis.kod, wpis.rozgrywki, z);
  }
  s.trofeaKlubow ??= {};
  const lista = (s.trofeaKlubow[klubId] ??= []);
  if (lista.some((x) => x.sezon === wpis.sezon && x.kod === wpis.kod && x.rozgrywki === wpis.rozgrywki)) return null; // idempotentnie
  lista.push(wpis);
  if (klubId === s.mojKlub && !s.zwolniony) { wpis.trener = s.trener; (s.trofeaTrenera ??= []).push(wpis); }
  return wpis;
}

/** Medale dla kadry klubu (zawodnicy z występami; przy braku statystyk — cała kadra). */
export function medaleDlaKadry(s: StanGry, klubId: string, kolor: "zloty" | "srebrny" | "brazowy", rozgrywki: string, sezon = s.sezon) {
  const k = s.kluby[klubId]; if (!k) return;
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const grali = kadra.filter((z) => z.mecze > 0);
  const txt = kolor === "zloty" ? "Złoty medal" : kolor === "srebrny" ? "Srebrny medal" : "Brązowy medal";
  for (const z of grali.length ? grali : kadra) dodajNagrodeZawodnika(z, { sezon, kod: `medal-${kolor}`, nazwa: `${txt} — ${rozgrywki}`, kto: `${z.imie} ${z.nazwisko}`, klub: k.nazwa });
}

function dodajNagrodeZawodnika(z: Zawodnik, n: WpisNagrody) {
  z.nagrody ??= [];
  if (z.nagrody.some((x) => x.sezon === n.sezon && x.kod === n.kod && x.nazwa === n.nazwa && x.miesiac === n.miesiac)) return;
  z.nagrody.push({ sezon: n.sezon, kod: n.kod, nazwa: n.nazwa, klub: n.klub, miesiac: n.miesiac, kto: "" });
}

/** Nagroda indywidualna: Galeria Sław (cała historia świata gry, z limitem), profil zawodnika, wyróżnienia klubu gracza. */
export function przyznajNagrode(s: StanGry, kod: KodNagrodyInd | string, nazwa: string, z: Zawodnik | null, opcje: { rozgrywki?: string; opis?: string; miesiac?: string; trener?: string; klubId?: string } = {}): WpisNagrody {
  const klubId = z?.klubId ?? opcje.klubId ?? null;
  const klub = klubId ? s.kluby[klubId]?.nazwa : undefined;
  const moj = !!klubId && klubId === s.mojKlub;
  const wpis: WpisNagrody = { sezon: s.sezon, kod, nazwa, kto: z ? `${z.imie} ${z.nazwisko}` : opcje.trener ?? "", zawodnikId: z?.id, klub, poz: z?.poz, opis: opcje.opis, miesiac: opcje.miesiac, rozgrywki: opcje.rozgrywki, moj: moj || undefined };
  s.galeriaSlaw ??= [];
  s.galeriaSlaw.push(wpis);
  if (s.galeriaSlaw.length > 600) s.galeriaSlaw = s.galeriaSlaw.filter((w) => w.moj || w.kod.startsWith("eks-") && !w.miesiac || w.kod.startsWith("pn-")).slice(-600);
  if (z) dodajNagrodeZawodnika(z, wpis);
  if (!z && moj && opcje.trener) (s.nagrodyTrenera ??= []).push(wpis);
  return wpis;
}

const ocenaSezonu = (z: Zawodnik) => z.umiej + z.gole * 0.8 + z.asysty * 0.6 + z.czysteKonta * 0.7 + Math.min(z.mecze, 20) * 0.2;
const polak = (z: Zawodnik) => !z.kraj || z.kraj === "Polska";

// ———————————————————————————— KONIEC SEZONU: trofea zespołowe ————————————————————————————

/** Trofea i medale za sezon ligowy we WSZYSTKICH ligach świata gry. Wołane po ustaleniu awansów (s.kluby[].poziom = nowy szczebel),
 *  przed s.sezon++. `tabele[i]` — końcowa kolejność ligi i (sprzed awansów). Zwraca trofea klubu gracza z tego sezonu. */
export function trofeaKoncaSezonu(s: StanGry, tabele: string[][]): WpisTrofeum[] {
  const moje: WpisTrofeum[] = [];
  const nz = nagrodyZpnGracza(s);
  s.ligi.forEach((liga, i) => {
    const t = tabele[i]; if (!t?.length) return;
    const poziom = i + 1; const sz = szczebelLigi(liga.nazwa, poziom);
    const mistrz = t[0];
    const tm = trofeumMistrza(s, liga.nazwa, poziom);
    const w = dodajTrofeum(s, mistrz, { sezon: s.sezon, kod: tm.kod, nazwa: tm.nazwa, rozgrywki: liga.nazwa, model3d: tm.model3d, forma: tm.forma, miejsce: 1, medal: tm.medale ? "zloty" : undefined, pewnosc: tm.pewnosc });
    if (w && mistrz === s.mojKlub) moje.push(w);
    if (tm.medale) medaleDlaKadry(s, mistrz, "zloty", liga.nazwa);
    if (tm.voucher && mistrz === s.mojKlub) { s.kluby[mistrz].kasa += tm.voucher; wiadomosc(s, `🎟 Voucher sponsora ligi za zwycięstwo (${liga.nazwa}): ${tm.voucher.toLocaleString("pl-PL")} zł — wręczany razem z pucharem.`); }
    if (sz === "E") for (const [m, kod, kolor] of [[1, "ekstraklasa-2", "srebrny"], [2, "ekstraklasa-3", "brazowy"]] as const) {
      const id = t[m]; if (!id) continue; const kat = TROFEA_CENTRALNE[kod];
      const w2 = dodajTrofeum(s, id, { sezon: s.sezon, kod, nazwa: kat.nazwa, rozgrywki: liga.nazwa, model3d: null, forma: "medale", miejsce: m + 1, medal: kolor, pewnosc: kat.pewnosc });
      if (w2 && id === s.mojKlub) moje.push(w2);
      medaleDlaKadry(s, id, kolor, liga.nazwa);
    }
    // Patera PZPN „z okazji awansu” — Betclic 1. Liga (2. miejsce i zwycięzca baraży; mistrz dostaje puchar).
    if (sz === "1") for (const id of t.slice(1)) {
      if ((s.kluby[id]?.poziom ?? 99) >= poziom) continue;
      const kat = TROFEA_CENTRALNE["liga1-awans"];
      const w3 = dodajTrofeum(s, id, { sezon: s.sezon, kod: kat.kod, nazwa: kat.nazwa, rozgrywki: liga.nazwa, model3d: kat.model3d, forma: kat.forma, pewnosc: kat.pewnosc });
      if (w3 && id === s.mojKlub) moje.push(w3);
    }
    // Osobny puchar za awans (dane ZPN, np. Podokręg Zabrze) — dla awansujących z ligi regionalnej.
    if (poziom >= 5 && nz) {
      const l = nagrodaLigiZpn(s, liga.nazwa, poziom);
      if (l?.pucharZaAwans) for (const id of t) {
        if ((s.kluby[id]?.poziom ?? 99) >= poziom || id === mistrz && false) continue;
        const w4 = dodajTrofeum(s, id, { sezon: s.sezon, kod: "zpn-awans", nazwa: `Puchar za awans (${l.nazwa.replace(/ za mistrzostwo.*/, "")})`, rozgrywki: liga.nazwa, model3d: "zpn", forma: "puchar", pewnosc: l.pewnosc });
        if (w4 && id === s.mojKlub) moje.push(w4);
      }
    }
  });
  // Juniorzy (tytuł mistrza ligi juniorów — wg tabel lig juniorskich)
  return moje;
}

/** Tytuł mistrza ligi juniorów (zapis w historii klubu); wołane z awansów/spadków juniorów. */
export function tytulJuniorow(s: StanGry, klubId: string, nazwaLigi: string) {
  const clj = /Centralna Liga Juniorów/.test(nazwaLigi);
  const kat = clj ? TROFEA_CENTRALNE[/U-17/.test(nazwaLigi) ? "clj-u17" : "clj-u19"] : undefined;
  const w = dodajTrofeum(s, klubId, { sezon: s.sezon, kod: kat?.kod ?? "jun-liga", nazwa: kat?.nazwa ?? `Mistrzostwo — ${nazwaLigi}`, rozgrywki: nazwaLigi, model3d: null, forma: "tytul", miejsce: 1, pewnosc: "brak-danych", juniorzy: true });
  if (w && klubId === s.mojKlub) wiadomosc(s, `🏅 Juniorzy z tytułem: ${w.nazwa} (${sezonNagrody(s.sezon)}) — wpis w historii trofeów klubu.`);
}
/** Zdobywca pucharu juniorów ZPN. */
export function pucharJuniorow(s: StanGry, klubId: string, nazwa: string) {
  dodajTrofeum(s, klubId, { sezon: s.sezon, kod: "jun-puchar", nazwa, rozgrywki: nazwa, model3d: null, forma: "tytul", miejsce: 1, pewnosc: "brak-danych", juniorzy: true });
}

// ———————————————————————————— PUCHARY ————————————————————————————

/** Trofeum i medale za puchar. `rodzaj`: glowny (STS PP), region (PP na szczeblu ZPN), podokreg (etap I), superpuchar, superpucharRegionu. */
export function trofeumPucharu(s: StanGry, rodzaj: "glowny" | "region" | "podokreg" | "superpuchar" | "superpucharRegionu", zwyciezca: string, finalista?: string, sezon = s.sezon): WpisTrofeum | null {
  const nz = nagrodyZpnGracza(s);
  let wpis: WpisTrofeum | null = null;
  if (rodzaj === "glowny") {
    const kat = TROFEA_CENTRALNE["pp-zdobywca"];
    wpis = dodajTrofeum(s, zwyciezca, { sezon, kod: kat.kod, nazwa: kat.nazwa, rozgrywki: "STS Puchar Polski", model3d: kat.model3d, forma: kat.forma, miejsce: 1, medal: "zloty", premia: kat.premia, pewnosc: kat.pewnosc });
    medaleDlaKadry(s, zwyciezca, "zloty", "STS Puchar Polski", sezon);
    if (finalista) { const kf = TROFEA_CENTRALNE["pp-finalista"]; dodajTrofeum(s, finalista, { sezon, kod: kf.kod, nazwa: kf.nazwa, rozgrywki: "STS Puchar Polski", model3d: null, forma: "medale", miejsce: 2, medal: "srebrny", premia: kf.premia, pewnosc: kf.pewnosc }); medaleDlaKadry(s, finalista, "srebrny", "STS Puchar Polski", sezon); }
  } else if (rodzaj === "region") {
    const pw = nz?.pucharWoj; const nazwa = pw?.nazwa ?? `Puchar Polski na szczeblu ${zpnGracza(s).dop}`;
    wpis = dodajTrofeum(s, zwyciezca, { sezon, kod: "pp-woj", nazwa, rozgrywki: nazwa, model3d: pw?.model3d ?? "zpn", forma: "puchar", miejsce: 1, medal: pw?.medaleZwyciezca ? "zloty" : undefined, pewnosc: pw?.pewnosc ?? "brak-danych" });
    if (pw?.medaleZwyciezca) medaleDlaKadry(s, zwyciezca, "zloty", nazwa, sezon);
    if (finalista) {
      const w2 = dodajTrofeum(s, finalista, { sezon, kod: "pp-woj-finalista", nazwa: pw?.pucharFinalista ? `Puchar dla finalisty — ${nazwa}` : `Finalista — ${nazwa}`, rozgrywki: nazwa, model3d: pw?.pucharFinalista ? "zpn" : null, forma: pw?.pucharFinalista ? "puchar" : pw?.medaleFinalista ? "medale" : "tytul", miejsce: 2, medal: pw?.medaleFinalista ? "srebrny" : undefined, pewnosc: pw?.pewnosc ?? "brak-danych" });
      if (w2 && pw?.medaleFinalista) medaleDlaKadry(s, finalista, "srebrny", nazwa, sezon);
    }
  } else if (rodzaj === "podokreg") {
    const pod = podokregSciezki(s.sciezka);
    const d = nz?.podokregi?.find((p) => new RegExp(p.wzor, "i").test(pod));
    const nazwa = d?.nazwa ?? `Puchar Polski na szczeblu podokręgu${pod ? ` ${pod}` : ""}`;
    wpis = dodajTrofeum(s, zwyciezca, { sezon, kod: "pp-podokreg", nazwa, rozgrywki: nazwa, model3d: d?.model3d ?? "zpn", forma: d ? "puchar" : "tytul", miejsce: 1, medal: d?.medale ? "zloty" : undefined, premia: d?.premiaZwyciezca, pewnosc: d?.pewnosc ?? "brak-danych" });
    if (d?.medale) medaleDlaKadry(s, zwyciezca, "zloty", nazwa, sezon);
    if (finalista && d?.pucharDlaFinalisty) dodajTrofeum(s, finalista, { sezon, kod: "pp-podokreg-finalista", nazwa: `Finalista — ${nazwa}`, rozgrywki: nazwa, model3d: "zpn", forma: "puchar", miejsce: 2, medal: d.medale ? "srebrny" : undefined, premia: d.premiaFinalista, pewnosc: d.pewnosc });
  } else if (rodzaj === "superpuchar") {
    const kat = TROFEA_CENTRALNE.superpuchar;
    wpis = dodajTrofeum(s, zwyciezca, { sezon, kod: kat.kod, nazwa: `${kat.nazwa} ${rokJesieni(sezon)}`, rozgrywki: kat.nazwa, model3d: kat.model3d, forma: kat.forma, miejsce: 1, premia: 0, pewnosc: kat.pewnosc });
  } else {
    const sp = nz?.superpuchar; if (!sp) return null;
    wpis = dodajTrofeum(s, zwyciezca, { sezon, kod: "superpuchar-woj", nazwa: `${sp.nazwa} ${rokJesieni(sezon)}`, rozgrywki: sp.nazwa, model3d: sp.model3d, forma: "patera", miejsce: 1, medal: sp.medale ? "zloty" : undefined, pewnosc: sp.pewnosc });
    if (sp.medale) medaleDlaKadry(s, zwyciezca, "zloty", sp.nazwa, sezon);
  }
  return wpis;
}

/** STS Puchar Polski: nagroda finansowa (regulamin PZPN pkt 14.3) dla klubu, który odpadł w rundzie `runda` (indeks NAZWY_GLOWNY). */
export function premiaOdpadniecieCentralny(runda: number): number { return PREMIE_PP_CENTRALNY.przegranyWRundzie[runda] ?? 0; }
/** Puchar ZPN: nagrody dla zdobywcy / finalisty / półfinalisty (dane ZPN, w razie braku — kwoty PZPN z regulaminu PP). */
export function premiePucharuWoj(s: StanGry): { zwyciezca: number; finalista: number; polfinalista: number; inneFinalista?: string } {
  const pw = nagrodyZpnGracza(s)?.pucharWoj;
  return { zwyciezca: pw?.premiaZwyciezca ?? PREMIE_PP_CENTRALNY.zdobywcaWzpn, finalista: pw?.premiaFinalista ?? PREMIE_PP_CENTRALNY.finalistaWzpn, polfinalista: pw?.premiaPolfinalista ?? 0, inneFinalista: pw?.inneFinalista };
}
/** Nagrody etapu podokręgu (np. Śl. ZPN: 2 500 / 1 500 zł). */
export function premiePodokregu(s: StanGry): { zwyciezca: number; finalista: number; nazwa?: string } | null {
  const pod = podokregSciezki(s.sciezka);
  const d = nagrodyZpnGracza(s)?.podokregi?.find((p) => new RegExp(p.wzor, "i").test(pod));
  return d ? { zwyciezca: d.premiaZwyciezca ?? 0, finalista: d.premiaFinalista ?? 0, nazwa: d.nazwa } : null;
}

// ———————————————————————————— NAGRODY INDYWIDUALNE: sezon ————————————————————————————

/** Nagrody indywidualne po sezonie dla ligi gracza (i Ekstraklasy, jeśli to inna liga — Gala Ekstraklasy dzieje się zawsze).
 *  Zwraca wyróżnienia klubu gracza (do Historia.wyroznienia). */
export function nagrodyIndywidualneSezonu(s: StanGry, ligaMoja: Liga, tabMoja: { klubId: string }[]): string[] {
  const laury: string[] = [];
  const zaw = (l: Liga) => l.kluby.flatMap((kid) => (s.kluby[kid]?.zawodnicy ?? []).map((id) => s.zawodnicy[id])).filter(Boolean);
  const nazwaKlubu = (z: Zawodnik) => s.kluby[z.klubId ?? ""]?.nazwa ?? "?";
  const moj = (z?: Zawodnik | null) => !!z && z.klubId === s.mojKlub;
  const eks = s.ligi.find((l) => l.poziom === 1 || /ekstraklasa/i.test(l.nazwa));
  const galaZbiorczo: string[] = []; // gracz spoza Ekstraklasy: wyniki Gali w jednej wiadomości
  const dodaj = (z: Zawodnik | null, kod: KodNagrodyInd, nazwa: string, tekst: string, opis?: string, ikona = "🏅") => {
    przyznajNagrode(s, kod, nazwa, z, { rozgrywki: kod.startsWith("eks-") && eks ? eks.nazwa : ligaMoja.nazwa, opis });
    if (z && moj(z)) { laury.push(`${ikona} ${nazwa}: ${z.imie} ${z.nazwisko}${opis ? ` (${opis})` : ""}`); z.morale = Math.min(100, z.morale + 6); }
    if (kod.startsWith("eks-") && eks !== ligaMoja && !moj(z)) galaZbiorczo.push(tekst.replace(/^\S+ Gala Ekstraklasy — /, "").replace(/ \(głosują piłkarze ligi\)| \(spośród Młodzieżowców Miesiąca\)/, "").replace(/\.$/, ""));
    else wiadomosc(s, tekst);
  };
  // —— Gala Ekstraklasy (kategorie realne: Piłkarz, Trener, Bramkarz, Obrońca, Pomocnik, Napastnik, Młodzieżowiec Sezonu, Król strzelców)
  if (eks && eks.kluby.length) {
    const zE = zaw(eks);
    const krol = [...zE].sort((a, b) => b.gole - a.gole)[0];
    if (krol && krol.gole > 0) dodaj(krol, "eks-krol", NAGRODY_IND_CENTRALNE["eks-krol"]!.nazwa, `👟 Gala Ekstraklasy — Król strzelców: ${krol.imie} ${krol.nazwisko} (${nazwaKlubu(krol)}, ${odm(krol.gole, "gol", "gole", "goli")}).`, odm(krol.gole, "gol", "gole", "goli"), "👟");
    const naPoz = (poz: Zawodnik["poz"]) => [...zE].filter((z) => z.poz === poz && z.mecze >= 10).sort((a, b) => ocenaSezonu(b) - ocenaSezonu(a))[0];
    const naj = [...zE].filter((z) => z.mecze >= 10).sort((a, b) => ocenaSezonu(b) - ocenaSezonu(a))[0];
    if (naj) dodaj(naj, "eks-pilkarz", NAGRODY_IND_CENTRALNE["eks-pilkarz"]!.nazwa, `🏆 Gala Ekstraklasy — Piłkarz Sezonu (głosują piłkarze ligi): ${naj.imie} ${naj.nazwisko} (${nazwaKlubu(naj)}).`, undefined, "🏆");
    for (const [poz, kod, ik] of [["BR", "eks-bramkarz", "🧤"], ["OBR", "eks-obronca", "🛡"], ["POM", "eks-pomocnik", "🎯"], ["NAP", "eks-napastnik", "⚽"]] as const) {
      const z = naPoz(poz); if (!z) continue;
      dodaj(z, kod, NAGRODY_IND_CENTRALNE[kod]!.nazwa, `${ik} Gala Ekstraklasy — ${NAGRODY_IND_CENTRALNE[kod]!.nazwa.replace(" PKO BP Ekstraklasy", "")}: ${z.imie} ${z.nazwisko} (${nazwaKlubu(z)}).`, undefined, ik);
    }
    // Młodzieżowiec Sezonu — wybierany spośród Młodzieżowców Miesiąca (regulamin nagrody); gdy brak — najlepszy młodzieżowiec-Polak
    const mm = (s.galeriaSlaw ?? []).filter((w) => w.sezon === s.sezon && w.kod === "eks-mlodziezowiec-miesiaca" && w.zawodnikId).map((w) => s.zawodnicy[w.zawodnikId!]).filter(Boolean);
    const mlodz = (mm.length ? mm : zE.filter((z) => jestMlodziezowcem(z) && polak(z) && z.mecze >= 8)).sort((a, b) => ocenaSezonu(b) - ocenaSezonu(a))[0];
    if (mlodz) dodaj(mlodz, "eks-mlodziezowiec", NAGRODY_IND_CENTRALNE["eks-mlodziezowiec"]!.nazwa, `🌟 Gala Ekstraklasy — Młodzieżowiec Sezonu (spośród Młodzieżowców Miesiąca): ${mlodz.imie} ${mlodz.nazwisko} (${nazwaKlubu(mlodz)}).`, undefined, "🌟");
    // Trener Sezonu — wynik ponad oczekiwania (renoma) w Ekstraklasie
    const tabE = eks === ligaMoja ? tabMoja : tabelaLigi(s, eks);
    if (tabE) {
      const oczek = [...tabE].sort((a, b) => (s.kluby[b.klubId]?.renoma ?? 0) - (s.kluby[a.klubId]?.renoma ?? 0)).map((w) => w.klubId);
      const przeb = (kid: string) => oczek.indexOf(kid) - tabE.findIndex((w) => w.klubId === kid) + (tabE[0]?.klubId === kid ? 3 : 0);
      const kid = [...tabE].map((w) => w.klubId).sort((a, b) => przeb(b) - przeb(a))[0];
      if (kid) {
        const k = s.kluby[kid]; const mojT = kid === s.mojKlub;
        const kto = mojT ? s.trener : `${k?.trenerImie ?? ""} ${k?.trenerNazwisko ?? ""}`.trim() || `trener ${k?.nazwa}`;
        przyznajNagrode(s, "eks-trener", NAGRODY_IND_CENTRALNE["eks-trener"]!.nazwa, null, { rozgrywki: eks.nazwa, trener: kto, klubId: kid });
        if (eks === ligaMoja) wiadomosc(s, `🎖 Gala Ekstraklasy — Trener Sezonu: ${kto} (${k?.nazwa}).`); else galaZbiorczo.push(`Trener Sezonu: ${kto} (${k?.nazwa})`);
        if (mojT) { s.zarzad = Math.min(100, s.zarzad + 6); laury.push(`🎖 Trener Sezonu PKO BP Ekstraklasy: ${s.trener}`); }
      }
    }
    // Jedenastka sezonu (wybór mediów) — tylko gdy gracz gra w Ekstraklasie (lista do wiadomości)
    if (eks === ligaMoja) {
      const na = (poz: Zawodnik["poz"], n: number) => zE.filter((z) => z.poz === poz && z.mecze >= 8).sort((a, b) => ocenaSezonu(b) - ocenaSezonu(a)).slice(0, n);
      const XI = [...na("BR", 1), ...na("OBR", 4), ...na("POM", 4), ...na("NAP", 2)];
      if (XI.length === 11) {
        for (const z of XI) przyznajNagrode(s, "xi-sezonu", NAGRODY_IND_CENTRALNE["xi-sezonu"]!.nazwa, z, { rozgrywki: eks.nazwa });
        wiadomosc(s, `⭐ Jedenastka sezonu PKO BP Ekstraklasy (wybór mediów): ${XI.map((z) => z.nazwisko).join(", ")}.`);
        const moi = XI.filter(moj); if (moi.length) { laury.push(`⭐ Jedenastka sezonu (media): ${moi.map((z) => z.nazwisko).join(", ")}`); for (const z of moi) z.morale = Math.min(100, z.morale + 4); }
      }
    }
  }
  if (galaZbiorczo.length) wiadomosc(s, `🎤 Gala Ekstraklasy (${sezonNagrody(s.sezon)}): ${galaZbiorczo.join(" · ")}.`);
  // —— Król strzelców ligi gracza (poza Ekstraklasą — tytuł z klasyfikacji strzelców)
  if (ligaMoja !== eks) {
    const zL = zaw(ligaMoja);
    const krol = [...zL].sort((a, b) => b.gole - a.gole || b.mecze - a.mecze)[0];
    if (krol && krol.gole > 0) dodaj(krol, "krol-strzelcow", `Król strzelców — ${ligaMoja.nazwa}`, `👟 Król strzelców ${ligaWDopelniaczu(ligaMoja.nazwa)}: ${krol.imie} ${krol.nazwisko} (${nazwaKlubu(krol)}, ${odm(krol.gole, "gol", "gole", "goli")}) — tytuł z klasyfikacji strzelców.`, odm(krol.gole, "gol", "gole", "goli"), "👟");
  }
  // —— Plebiscyty regionalne (tylko potwierdzone w danych ZPN)
  const nz = nagrodyZpnGracza(s);
  for (const pl of nz?.plebiscyty ?? []) {
    const pod = podokregSciezki(s.sciezka);
    if (pl.zasieg === "podokreg" && !(pl.wzorPodokregu && new RegExp(pl.wzorPodokregu, "i").test(pod + " " + ligaMoja.nazwa))) continue;
    if (pl.perLiga) { // osobne kategorie dla lig regionalnych — liga gracza
      if (ligaMoja.poziom < 5) continue;
      const zL = zaw(ligaMoja).filter((z) => z.mecze >= 8);
      const best = [...zL].sort((a, b) => ocenaSezonu(b) - ocenaSezonu(a))[0];
      if (best) dodaj(best, "podokreg-plebiscyt", `${pl.nazwa} — kategoria ${ligaMoja.nazwa}`, `🗳 ${pl.nazwa} (${ligaMoja.nazwa}): najlepszy piłkarz — ${best.imie} ${best.nazwisko} (${nazwaKlubu(best)}). Gala: ${pl.kiedy}.`, undefined, "🗳");
      continue;
    }
    // cały region: wszyscy zawodnicy klubów z województwa gracza (od Ekstraklasy po klasę B) — kluby regionu = ligi poziom ≥ 5 + kluby woj. z lig centralnych
    const wzor = zpnGracza(s);
    const regZaw = s.ligi.flatMap((l) => l.kluby).filter((kid) => { const k = s.kluby[kid]; return !!k && (k.poziom >= 5 || (k.woj ?? "").toLowerCase() === wzor.woj.toLowerCase()); })
      .flatMap((kid) => s.kluby[kid].zawodnicy.map((id) => s.zawodnicy[id])).filter((z) => z && z.mecze >= 8);
    const best = [...regZaw].sort((a, b) => ocenaSezonu(b) - ocenaSezonu(a))[0];
    if (best && pl.kategorie.includes("pilkarz")) dodaj(best, "region-plebiscyt", `${pl.nazwa} — piłkarz`, `🗳 ${pl.nazwa}: piłkarz — ${best.imie} ${best.nazwisko} (${nazwaKlubu(best)}). Organizator: ${pl.organizator}.`, undefined, "🗳");
  }
  return laury;
}

// ———————————————————————————— NAGRODY MIESIĘCZNE ————————————————————————————

/** Okres nagrody „miesiąca” dla każdej kolejki (N13). Zwykle miesiąc kalendarzowy, ale samotna końcówka rundy
 *  na początku miesiąca (wszystkie kolejki ≤ 10. dnia, potem przerwa > 30 dni albo koniec sezonu) dołącza do poprzedniego
 *  miesiąca („listopad–grudzień 2026”), a samotny początek rundy pod koniec miesiąca (wszystkie ≥ 20. dnia, przed nim
 *  przerwa > 30 dni albo start sezonu) — do następnego („styczeń–luty 2027”). Tak jak w realnych plebiscytach Ekstraklasy. */
export function miesiaceKolejek(daty: Date[]): string[] {
  const DZ = 86400000;
  const mk = (d: Date) => d.getFullYear() * 12 + d.getMonth();
  // grupy kolejnych kolejek w tym samym miesiącu
  const grupy: { od: number; do: number }[] = [];
  for (let i = 0; i < daty.length; i++) {
    const g = grupy[grupy.length - 1];
    if (g && mk(daty[g.do]) === mk(daty[i])) g.do = i; else grupy.push({ od: i, do: i });
  }
  const etyk = (d: Date) => `${MIES[d.getMonth()]} ${d.getFullYear()}`;
  const scal: { od: number; do: number; nazwa: string }[] = grupy.map((g) => ({ ...g, nazwa: etyk(daty[g.od]) }));
  for (let gi = 0; gi < scal.length; gi++) {
    const g = scal[gi];
    const poGap = g.do + 1 >= daty.length || daty[g.do + 1].getTime() - daty[g.do].getTime() > 30 * DZ;
    const przedGap = g.od === 0 || daty[g.od].getTime() - daty[g.od - 1].getTime() > 30 * DZ;
    const wszystkieWczesne = daty.slice(g.od, g.do + 1).every((d) => d.getDate() <= 10);
    const wszystkiePozne = daty.slice(g.od, g.do + 1).every((d) => d.getDate() >= 20);
    const pop = scal[gi - 1], nast = scal[gi + 1];
    if (wszystkieWczesne && poGap && !przedGap && pop && mk(daty[pop.do]) === mk(daty[g.od]) - 1) {
      const p = daty[pop.od], k = daty[g.do];
      pop.nazwa = p.getFullYear() === k.getFullYear() ? `${MIES[p.getMonth()]}–${MIES[k.getMonth()]} ${k.getFullYear()}` : `${etyk(p)} – ${etyk(k)}`;
      pop.do = g.do; scal.splice(gi, 1); gi--;
    } else if (wszystkiePozne && przedGap && !poGap && nast && mk(daty[nast.od]) === mk(daty[g.do]) + 1) {
      const p = daty[g.od], k = daty[nast.do];
      nast.nazwa = p.getFullYear() === k.getFullYear() ? `${MIES[p.getMonth()]}–${MIES[k.getMonth()]} ${k.getFullYear()}` : `${etyk(p)} – ${etyk(k)}`;
      nast.od = g.od; scal.splice(gi, 1); gi--;
    }
  }
  const out: string[] = [];
  for (const g of scal) for (let i = g.od; i <= g.do; i++) out[i] = g.nazwa;
  return out;
}

/** Piłkarz/Młodzieżowiec Miesiąca PKO BP Ekstraklasy i Piłkarz Miesiąca Betclic 1. Ligi — po ostatniej kolejce miesiąca kalendarzowego
 *  (data kolejki z kalendarza szczebla). Dorobek liczony od migawki z poprzedniego miesiąca. Wołane po każdej kolejce gracza. */
export function nagrodyMiesieczne(s: StanGry, r: number, liczbaKolejek: number) {
  for (const liga of s.ligi.filter((l) => l.poziom <= 2)) {
    const kal = kalendarzSzczebla(liga.nazwa, liga.poziom);
    const n = liga.terminarz.length || liczbaKolejek;
    if (r >= n) continue;
    const daty = Array.from({ length: n }, (_, i) => dateKolejki(s.sezon, n, i, kal));
    const grupy = miesiaceKolejek(daty);
    if (r + 1 < n && grupy[r + 1] === grupy[r]) continue; // miesiąc (okres nagrody) jeszcze trwa
    const mies = grupy[r];
    s.miesiacLigi ??= {};
    const klucz = liga.poziom === 1 ? "E" : "L1";
    const snap = s.miesiacLigi[klucz]?.sezon === s.sezon ? s.miesiacLigi[klucz].snap : {};
    if (s.miesiacLigi[klucz]?.ostatni === `${s.sezon}-${mies}`) continue;
    const zL = liga.kluby.flatMap((kid) => (s.kluby[kid]?.zawodnicy ?? []).map((id) => s.zawodnicy[id])).filter(Boolean);
    const wynik = (z: Zawodnik) => z.gole * 2 + z.asysty * 1.2 + z.czysteKonta * 1.5 + z.mecze * 0.4;
    const nowy: Record<string, number> = {};
    for (const z of zL) nowy[z.id] = wynik(z);
    const delta = (z: Zawodnik) => nowy[z.id] - (snap[z.id] ?? 0) + z.umiej / 200;
    const best = [...zL].sort((a, b) => delta(b) - delta(a))[0];
    s.miesiacLigi[klucz] = { sezon: s.sezon, snap: nowy, ostatni: `${s.sezon}-${mies}` };
    if (!best || delta(best) < 1.5) continue;
    const kodP = liga.poziom === 1 ? "eks-pilkarz-miesiaca" : "l1-pilkarz-miesiaca";
    const kat = NAGRODY_IND_CENTRALNE[kodP]!;
    przyznajNagrode(s, kodP, kat.nazwa, best, { rozgrywki: liga.nazwa, miesiac: mies });
    if (best.klubId === s.mojKlub) best.morale = Math.min(100, best.morale + 5);
    if (liga.kluby.includes(s.mojKlub)) wiadomosc(s, `📅 ${kat.nazwa} (${mies}): ${best.imie} ${best.nazwisko} (${s.kluby[best.klubId!]?.nazwa}).`);
    if (liga.poziom === 1) {
      const ml = [...zL].filter((z) => jestMlodziezowcem(z) && polak(z) && z.mecze > 0).sort((a, b) => delta(b) - delta(a))[0];
      if (ml && delta(ml) >= 0.8) {
        const km = NAGRODY_IND_CENTRALNE["eks-mlodziezowiec-miesiaca"]!;
        przyznajNagrode(s, "eks-mlodziezowiec-miesiaca", km.nazwa, ml, { rozgrywki: liga.nazwa, miesiac: mies });
        if (ml.klubId === s.mojKlub) ml.morale = Math.min(100, ml.morale + 5);
        if (liga.kluby.includes(s.mojKlub)) wiadomosc(s, `📅 ${km.nazwa} (${mies}): ${ml.imie} ${ml.nazwisko} (${s.kluby[ml.klubId!]?.nazwa}).`);
      }
    }
  }
}

// ———————————————————————————— PLEBISCYT „PIŁKI NOŻNEJ” (za rok kalendarzowy, na przerwie zimowej) ————————————————————————————

/** Plebiscyt tygodnika „Piłka Nożna” za mijający rok kalendarzowy (gala na początku roku — w grze: przerwa zimowa).
 *  Kategorie modelowane: Trener Roku, Odkrycie Roku, Ligowiec Roku, Obcokrajowiec Roku, Pierwszoligowiec Roku, Drużyna Roku. */
export function plebiscytPilkiNoznej(s: StanGry) {
  const rok = rokJesieni(s.sezon);
  if (s.plebiscytRok === rok) return;
  const eks = s.ligi.find((l) => l.poziom === 1); if (!eks) return;
  s.plebiscytRok = rok;
  const zE = eks.kluby.flatMap((kid) => (s.kluby[kid]?.zawodnicy ?? []).map((id) => s.zawodnicy[id])).filter((z) => z && z.mecze >= 6);
  const top = (lista: Zawodnik[]) => [...lista].sort((a, b) => ocenaSezonu(b) - ocenaSezonu(a))[0];
  const linie: string[] = [];
  const nadaj = (kod: KodNagrodyInd, z: Zawodnik | undefined) => {
    if (!z) return; const kat = NAGRODY_IND_CENTRALNE[kod]!;
    przyznajNagrode(s, kod, `${kat.nazwa} ${rok}`, z, { rozgrywki: "Plebiscyt „Piłki Nożnej”" });
    linie.push(`${kat.nazwa.split(" — ")[0]}: ${z.imie} ${z.nazwisko} (${s.kluby[z.klubId!]?.nazwa})`);
    if (z.klubId === s.mojKlub) z.morale = Math.min(100, z.morale + 6);
  };
  nadaj("pn-ligowiec", top(zE.filter(polak)));
  nadaj("pn-obcokrajowiec", top(zE.filter((z) => !polak(z))));
  const lig = (s.galeriaSlaw ?? []).filter((w) => w.kod === "pn-ligowiec" && w.nazwa.endsWith(String(rok))).map((w) => w.zawodnikId);
  nadaj("pn-odkrycie", top(zE.filter((z) => z.wiek <= 21 && !lig.includes(z.id))));
  const l1 = s.ligi.find((l) => l.poziom === 2);
  if (l1) nadaj("pn-pierwszoligowiec", top(l1.kluby.flatMap((kid) => (s.kluby[kid]?.zawodnicy ?? []).map((id) => s.zawodnicy[id])).filter((z) => z && z.mecze >= 6)));
  // Drużyna Roku i Trener Roku — lider Ekstraklasy na półmetku (+ mistrz poprzedniego sezonu, jeśli w lidze)
  const tab = eks.kluby.map((kid) => ({ kid, pkt: pktLigi(eks, kid) })).sort((a, b) => b.pkt - a.pkt);
  const druz = tab[0]?.kid;
  if (druz) {
    const k = s.kluby[druz];
    przyznajNagrode(s, "pn-druzyna", `Drużyna Roku ${rok} — Plebiscyt „Piłki Nożnej”`, null, { rozgrywki: "Plebiscyt „Piłki Nożnej”", trener: k.nazwa, klubId: druz });
    if (druz === s.mojKlub) dodajTrofeum(s, druz, { sezon: s.sezon, kod: "pn-druzyna", nazwa: `Drużyna Roku ${rok} (Plebiscyt „Piłki Nożnej”)`, rozgrywki: "Plebiscyt „Piłki Nożnej”", model3d: "statuetka", forma: "statuetka", pewnosc: "brak-danych" });
    const kto = druz === s.mojKlub ? s.trener : `${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}`.trim() || `trener ${k.nazwa}`;
    przyznajNagrode(s, "pn-trener", `Trener Roku ${rok} — Plebiscyt „Piłki Nożnej”`, null, { rozgrywki: "Plebiscyt „Piłki Nożnej”", trener: kto, klubId: druz });
    linie.push(`Drużyna Roku: ${k.nazwa}`, `Trener Roku: ${kto}`);
    if (druz === s.mojKlub) s.zarzad = Math.min(100, s.zarzad + 4);
  }
  if (linie.length) wiadomosc(s, `🗞 Plebiscyt tygodnika „Piłka Nożna” za ${rok}: ${linie.join(" · ")}.`);
}
function pktLigi(l: Liga, kid: string): number {
  let p = 0;
  for (const kol of l.wyniki ?? []) for (const w of kol ?? []) {
    if (w.dom === kid) p += w.gd > w.gg ? 3 : w.gd === w.gg ? 1 : 0;
    else if (w.gosc === kid) p += w.gg > w.gd ? 3 : w.gd === w.gg ? 1 : 0;
  }
  return p;
}

// ———————————————————————————— ODCZYT (UI) ————————————————————————————

/** Trofea z historii sprzed systemu nagród (stare zapisy) — odtworzone z s.historia. */
export function trofeaZHistorii(h: Historia[], klub = ""): WpisTrofeum[] {
  const out: WpisTrofeum[] = [];
  for (const x of h) {
    if (x.wynik === "mistrz" && !/puchar/i.test(x.liga)) out.push({ sezon: x.sezon, kod: "hist-mistrz", nazwa: `Mistrzostwo — ${x.liga}`, rozgrywki: x.liga, klub, miejsce: 1, model3d: null, forma: "puchar" });
    else if (x.wynik === "awans") out.push({ sezon: x.sezon, kod: "hist-awans", nazwa: `Awans z ${x.liga}`, rozgrywki: x.liga, klub, model3d: null, forma: "tytul" });
    if (x.puchar === "glowny") out.push({ sezon: x.sezon, kod: "pp-zdobywca", nazwa: "STS Puchar Polski", rozgrywki: "STS Puchar Polski", klub, model3d: "pp", forma: "puchar" });
    else if (x.puchar === "region") out.push({ sezon: x.sezon, kod: "pp-woj", nazwa: "Puchar Polski na szczeblu ZPN", rozgrywki: "Puchar ZPN", klub, model3d: null, forma: "puchar" });
  }
  return out;
}
/** Gablota trenera: zapisane trofea + odtworzone z historii dla sezonów sprzed systemu. */
export function gablotaTrenera(s: StanGry): WpisTrofeum[] {
  const zap = s.trofeaTrenera ?? [];
  const sezZap = new Set(zap.map((t) => t.sezon));
  return [...trofeaZHistorii((s.historia ?? []).filter((h) => !sezZap.has(h.sezon))), ...zap].sort((a, b) => a.sezon - b.sezon);
}
/** Historia trofeów klubu. */
export function gablotaKlubu(s: StanGry, klubId: string): WpisTrofeum[] { return [...(s.trofeaKlubow?.[klubId] ?? [])].sort((a, b) => a.sezon - b.sezon); }
/** Trofea klubu gracza z danego sezonu (do ceremonii). */
export function trofeaSezonuGracza(s: StanGry, sezon: number): WpisTrofeum[] { return (s.trofeaTrenera ?? []).filter((t) => t.sezon === sezon); }
/** Najważniejsze trofeum (do fety): puchar > statuetka > patera; mistrzostwo przed pucharem regionu. */
export function glowneTrofeum(lista: WpisTrofeum[]): WpisTrofeum | undefined {
  const waga = (t: WpisTrofeum) => (t.kod === "ekstraklasa-1" ? 100 : t.kod === "pp-zdobywca" ? 90 : t.kod === "liga1-1" ? 80 : t.kod.startsWith("liga") ? 70 : t.kod === "superpuchar" ? 60 : t.kod === "pp-woj" ? 50 : t.kod === "zpn-liga" ? 45 : 10) + (t.model3d ? 5 : 0);
  return [...lista].sort((a, b) => waga(b) - waga(a))[0];
}
