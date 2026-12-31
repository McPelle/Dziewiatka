// Generator butów piłkarskich zawodnika — deterministycznie z DNA/ID, szczebla, sezonu i dnia kalendarza.
// Realia (szczegóły i źródła: README.md, zrodla.ts):
//  • Ekstraklasa i elita zagraniczna: kontrakty sprzętowe (darmowe pary + u najlepszych premia), nowe kolorystyki co pakiet
//    (~4 razy w sezonie), kilka par w szafce (FG, SG na deszcz, AG/TF na trening);
//  • 1./2. Liga: część z kontraktem sprzętowym, reszta kupuje sama modele „pro/akademia” raz na sezon;
//  • od III ligi w dół: zakupy co 1–3 sezony, modele klubowe i z marketu, korki uniwersalne MG, sponsor-sklep lokalny,
//    juniorzy w butach po starszym bracie, sklejanie taśmą; na sztucznych boiskach AG/TF;
//  • przesądni: „szczęśliwe buty” noszone do rozpadu; spór kontraktowy: buty innej marki zamalowane na czarno.
import { profilWygladu } from "../dna";
import { wygladOsoby, wyborSprzetu } from "../wygladOsoby"; // 2.0.0: ulubiona marka korków z edytora wyglądu; P21: kolorystyka
import { MARKI, MARKA, GIGANCI_REKAWIC, CENA_POZIOMU, type Marka, type Linia, type Poziom, type KategoriaLinii, type Kroj, type Material } from "./marki";
import { pakiet, klasyczne, budzetowe, wlasnaEdycja, nazwaBarwy, hsl, h32, u01, wybierz, komorkaKoloru, WZORY, jasnosc, type WzorCholewki } from "./kolory";
import type { OsobaSprzetu, KontekstSprzetu, SprzetButow, KontraktButowy, Zuzycie, Kolorystyka, Personalizacja, Podeszwa, NawierzchniaMeczu, Edycja, DetalButa } from "./typy";
import { przyNowejGrze } from "../resetModulow";
import { cechyWygladu } from "../wygladDodatki";

const ROK_DNI = 365;
/** Dzień sezonu (0 = 1 lipca) — pakiety kolorystyczne i zużycie. Brak daty: połowa października (typowy mecz jesieni). */
export function dzienSezonu(sezon: number, data?: Date): number {
  if (!data) return 105;
  const start = Date.UTC(sezon, 6, 1), t = Date.UTC(data.getFullYear(), data.getMonth(), data.getDate());
  return Math.max(0, Math.min(ROK_DNI - 1, Math.floor((t - start) / 86400000)));
}
const klucz = (o: OsobaSprzetu) => `${o.dna ?? ""}:${o.id}`;
const U = (o: OsobaSprzetu, c: string) => u01(`${klucz(o)}|${c}`);
const poziomOs = (o: OsobaSprzetu) => Math.max(0, Math.min(10, o.poziom ?? 4));

/** Udziały segmentów modeli (elita/pro/akademia/klub/market) wg szczebla — z cenników i obserwacji szatni (README). */
function rozkladPoziomow(p: number, umiej: number, wiek: number): [Poziom, number][] {
  const t: Record<number, number[]> = { 0: [80, 18, 2, 0, 0], 1: [62, 30, 8, 0, 0], 2: [42, 40, 16, 2, 0], 3: [24, 44, 26, 6, 0], 4: [10, 34, 36, 16, 4], 5: [5, 22, 36, 25, 12], 6: [4, 18, 34, 28, 16], 7: [2, 12, 28, 30, 28], 8: [1, 9, 24, 32, 34], 9: [1, 7, 22, 32, 38], 10: [1, 6, 20, 32, 41] };
  const w = [...(t[p] ?? t[8])];
  if (umiej >= 75) { w[0] += 15; w[1] += 5; } else if (umiej < 40 && p >= 4) { w[3] += 8; w[4] += 8; }
  if (wiek <= 16) { w[0] *= 0.4; w[3] += 10; }
  return (["elita", "pro", "akademia", "klub", "market"] as Poziom[]).map((x, i) => [x, w[i]]);
}
const wazony = <T>(t: [T, number][], x: number): T => { const s = t.reduce((a, [, w]) => a + Math.max(0, w), 0); let r = x * s; for (const [v, w] of t) { r -= Math.max(0, w); if (r <= 0) return v; } return t[t.length - 1][0]; };

/** 2.0.4: umowy sprzętowe zawodników z modułu rozgłosu (rozglos/sponsor.ts — sponsor sprzętowy wybrany przez zawodnika albo jego
 *  agenta) — mają pierwszeństwo przed kontraktem wyliczonym z szczebla. `sygnowana` — w umowie jest edycja z nazwiskiem zawodnika. */
export type UmowaSprzetowa = KontraktButowy & { sygnowana?: boolean };
const UMOWY_SPRZETOWE = new Map<string, UmowaSprzetowa>();
przyNowejGrze(() => UMOWY_SPRZETOWE.clear()); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (umowy sprzętowe — odtwarzane ze stanu (synchronizujSprzet))
let WERSJA_UMOW = 0;
/** 2.1.14: licznik zmian umów sprzętowych (pamięć marki umowy na buty po DNA — portret, opaska na włosy). */
export function wersjaUmowSprzetowych(): number { return WERSJA_UMOW; }
export function ustawUmoweSprzetowa(id: string, k: UmowaSprzetowa | null): void { WERSJA_UMOW++; if (k) UMOWY_SPRZETOWE.set(id, k); else UMOWY_SPRZETOWE.delete(id); }
/** Umowa sprzętowa osoby (dane pary w zapisie gry). */
export const umowaSprzetowa = (id: string): UmowaSprzetowa | undefined => UMOWY_SPRZETOWE.get(id);
/** Liczy z podaną umową osoby (para wybrana przed podpisaniem albo po jej końcu), potem przywraca bieżącą. */
export function zUmowa<T>(id: string, k: UmowaSprzetowa | undefined, f: () => T): T {
  const b = UMOWY_SPRZETOWE.get(id); if (k) UMOWY_SPRZETOWE.set(id, k); else UMOWY_SPRZETOWE.delete(id);
  try { return f(); } finally { if (b) UMOWY_SPRZETOWE.set(id, b); else UMOWY_SPRZETOWE.delete(id); }
}
export function wyczyscUmowySprzetowe(): void { WERSJA_UMOW++; UMOWY_SPRZETOWE.clear(); }

/** Kontrakt butowy wg szczebla, umiejętności i wieku. Ciągłość: kontrakty 2–4 sezony, 60% odnowień u tej samej marki. */
export function kontraktButowy(o: OsobaSprzetu, ctx: KontekstSprzetu): KontraktButowy {
  const u = UMOWY_SPRZETOWE.get(o.id); if (u && u.od <= ctx.sezon && ctx.sezon <= u.do) return u;
  const p = poziomOs(o), um = o.umiej ?? 50, wiek = o.wiek ?? 24;
  const dl = 2 + (h32(klucz(o) + "|kdl") % 3), faza = h32(klucz(o) + "|kfz") % dl;
  const nr = Math.floor((ctx.sezon + faza) / dl), od = nr * dl - faza, doS = od + dl - 1;
  const x = u01(`${klucz(o)}|kontrakt|${nr}`);
  // prawdopodobieństwo kontraktu sprzętowego
  const pK = p === 0 ? 0.9 : p === 1 ? 0.55 + (um >= 70 ? 0.3 : 0) : p === 2 ? 0.18 + (um >= 65 ? 0.2 : 0) : p === 3 ? 0.07 : 0.01;
  const markaK = (n: number): string => {
    let m = wybierzMarke(o, ctx.sezon, "elita", `k${n}`);
    for (let i = 1; i <= 5; i++) { if (u01(`${klucz(o)}|wiern|${n - i}`) >= 0.6) break; m = wybierzMarke(o, ctx.sezon, "elita", `k${n - i}`); }
    return m.id;
  };
  if (x < pK && wiek >= 16) {
    const marka = markaK(nr), gw = (p === 0 && um >= 80) || (p <= 1 && um >= 84) || (!!o.reprezentant && um >= 78);
    const premia = gw ? Math.round((p === 0 ? 400 + um * 30 : 120 + (um - 70) * 18) * 1000 / 1000) * 1000 : (p <= 1 && um >= 70 ? Math.round(10 + (um - 60) * 2.2) * 1000 : 0);
    const spor = !umowaBramkarza(o, ctx.sezon) && u01(`${klucz(o)}|spor|${nr}`) < (p <= 1 ? 0.035 : 0.02); // bramkarz z umową „jedna marka” — bez sporu
    const rodzaj = gw ? "gwiazda" : premia > 0 ? "sprzetowyPremia" : "sprzetowy";
    const m = MARKA[marka];
    const opis = rodzaj === "gwiazda" ? `umowa indywidualna z marką ${m.nazwa}: edycje sygnowane, premia ${zl(premia)} rocznie, sesje zdjęciowe` : rodzaj === "sprzetowyPremia" ? `umowa sprzętowa z marką ${m.nazwa}: ${p === 0 ? 10 : 6} par na sezon i premia ${zl(premia)}` : `umowa sprzętowa z marką ${m.nazwa}: darmowe pary w zamian za noszenie butów w meczach`;
    return { rodzaj, marka, premia, par: rodzaj === "gwiazda" ? 14 : p === 0 ? 10 : 6, od, do: doS, wymog: true, spor, opis: spor ? `${opis} — spór o przedłużenie: gra w innych butach zamalowanych na czarno` : opis };
  }
  // niższe ligi: lokalny sklep sportowy daje rabat albo pary dla kilku zawodników (sponsor „w naturze”)
  if (p >= 3 && u01(`${klucz(o)}|sklep|${nr}`) < (p >= 5 ? 0.12 : 0.08)) {
    const sklep = sklepLokalny(o.klubId ?? o.id);
    return { rodzaj: "sklepLokalny", marka: null, sklep, premia: 0, par: 1, od, do: doS, wymog: false, spor: false, opis: `${sklep} daje parę butów na sezon w zamian za baner przy boisku` };
  }
  if (p <= 3 && u01(`${klucz(o)}|rabat|${nr}`) < 0.25) return { rodzaj: "rabat", marka: null, premia: 0, par: 0, od, do: doS, wymog: false, spor: false, opis: "rabat w sklepie partnerskim klubu (−20–30%)" };
  return { rodzaj: "brak", marka: null, premia: 0, par: 0, od, do: doS, wymog: false, spor: false, opis: "kupuje buty sam" };
}
const zl = (n: number) => `${n.toLocaleString("pl-PL")} zł`;
const SKLEPY_A = ["Sport", "Gol", "Kopacz", "Bramka", "Trafienie", "Rzut Wolny", "Spalony", "Kanonier", "Rogal", "Słupek", "Poprzeczka", "Okienko"];
const SKLEPY_B = ["Sklep sportowy", "Sklep", "Hurtownia sportowa", "Salon sportowy", "Sklep piłkarski"];
const WLASCICIELE = ["u Zbyszka", "u Mirka", "u Henia", "u Grażyny", "u Kazika", "u Wieśka", "u Basi", "u Tadka", "u Rysia", "u Stasia"];
/** Lokalny sklep-sponsor (wymyślony, z nazwą jak z polskiego miasteczka). */
export function sklepLokalny(kl: string): string {
  const x = h32(`sklep|${kl}`);
  return x % 3 === 0 ? `${SKLEPY_B[x % SKLEPY_B.length]} „${SKLEPY_A[(x >>> 4) % SKLEPY_A.length]}”` : x % 3 === 1 ? `${SKLEPY_B[(x >>> 7) % SKLEPY_B.length]} ${WLASCICIELE[(x >>> 3) % WLASCICIELE.length]}` : `„${SKLEPY_A[(x >>> 5) % SKLEPY_A.length]}-Sport”`;
}

/** Marka wg poziomu modelu i udziałów rynkowych (elita: premium; market: budżetowe). */
function wybierzMarke(o: OsobaSprzetu, sezon: number, poziom: Poziom, sol: string): Marka {
  const dz = (o.wiek ?? 24) <= 13;
  const kand = MARKI.filter((m) => m.linie.some((l) => l.poziomy.includes(poziom)) && (dz || m.segment !== "dzieciecy") && (!dz || m.segment !== "premium" || poziom !== "market"));
  const idx = poziom === "elita" ? 0 : poziom === "pro" ? 1 : 2;
  // 1.6.3: prywatny kontrakt/wybór niezależny od umowy klubu na stroje — tylko udziały rynkowe szczebla (zbieżność z marką klubu przypadkowa)
  return wazony(kand.map((m) => [m, m.udzial[idx] + (m.segment === "dzieciecy" && dz ? 20 : 0) + 0.05] as [Marka, number]), u01(`${klucz(o)}|marka|${sol}|${poziom}`));
}

/** Preferencje kategorii (pozycja, wiek, DNA) — obrońca woli siłę/stabilność, skrzydłowy szybkość, rozgrywający kontrolę. */
function wagaKategorii(o: OsobaSprzetu, k: KategoriaLinii): number {
  const poz = (o.poz ?? "").toUpperCase(), wiek = o.wiek ?? 24;
  let w = 1;
  if (k === "szybkosc") w = poz === "NAP" ? 2.2 : poz === "POM" ? 1.4 : poz === "OBR" ? 0.8 : 0.5;
  if (k === "kontrola") w = poz === "POM" ? 2.2 : poz === "BR" ? 1.4 : 1;
  if (k === "sila") w = poz === "OBR" ? 1.8 : poz === "NAP" ? 1.2 : 0.7;
  if (k === "komfort") w = poz === "BR" ? 1.8 : wiek >= 31 ? 1.8 : 0.7;
  if (k === "klasyka") w = wiek >= 30 ? 2 : 0.6 + (U(o, "klasyk") < 0.12 ? 2 : 0);
  if (k === "dziecieca") w = wiek <= 13 ? 6 : 0;
  if (k === "budzet") w = 1;
  return w;
}

/** Okres użytkowania pary: zawodowcy z kontraktem — pakiet (~91 dni), reszta — zakup co 1–3 sezony. */
function okres(o: OsobaSprzetu, ctx: KontekstSprzetu, k: KontraktButowy, szcz: boolean, poBracie: boolean): { sezon: number; pakiet: number; dni: number; dl: number; powod: string; /** para zmienia się z pakietem producenta (co ~91 dni) */ zmienna?: boolean } {
  const d = dzienSezonu(ctx.sezon, ctx.data), p = poziomOs(o), wiek = o.wiek ?? 24;
  if (szcz) { // szczęśliwe buty: ta sama para od 2 sezonów (do rozpadu)
    const f = h32(klucz(o) + "|szf") % 2, s0 = Math.floor((ctx.sezon + f) / 2) * 2 - f;
    return { sezon: s0, pakiet: 0, dni: (ctx.sezon - s0) * ROK_DNI + d, dl: 2 * ROK_DNI, powod: "szczęśliwe buty — gra w nich, odkąd strzelił w nich ważnego gola" };
  }
  if (k.rodzaj === "gwiazda" || k.rodzaj === "sprzetowy" || k.rodzaj === "sprzetowyPremia") {
    const wierny = U(o, "wiernyPak") < 0.22; // część zawodników zostaje przy ulubionej parze z początku sezonu
    const nr = wierny ? 0 : Math.min(3, Math.floor(d / 91));
    return { sezon: ctx.sezon, pakiet: nr, dni: d - nr * 91, dl: 91, zmienna: !wierny, powod: wierny ? "nowe kolorystyki dostaje, ale gra w ulubionej parze z początku sezonu" : nr === 0 ? "nowy sezon — nowa kolekcja producenta" : "nowy pakiet kolorystyczny producenta" };
  }
  const C = poBracie ? 3 : wiek <= 18 ? 1 : p <= 3 ? 1 : p <= 6 ? 1 + (h32(klucz(o) + "|cyk") % 2) : 2 + (h32(klucz(o) + "|cyk") % 2);
  const faza = h32(klucz(o) + "|fz") % C, nrO = Math.floor((ctx.sezon + faza) / C), s0 = nrO * C - faza;
  const pak = h32(`${klucz(o)}|pakZak|${nrO}`) % 4;
  return { sezon: s0, pakiet: pak, dni: (ctx.sezon - s0) * ROK_DNI + d, dl: C * ROK_DNI, powod: poBracie ? "buty po starszym bracie" : wiek <= 18 ? "noga rośnie — nowe buty co sezon" : C === 1 ? "nowa para przed sezonem" : `kupuje nowe co ${C} sezony — te z sezonu ${s0}/${String((s0 + 1) % 100).padStart(2, "0")}` };
}

function zuzycieZ(dni: number, dl: number, pro: boolean, szcz: boolean, poBracie: boolean, o: OsobaSprzetu): Zuzycie {
  const f = Math.max(0, Math.min(1, dni / Math.max(1, dl)));
  let poziom = pro ? 0.04 + f * 0.45 : 0.06 + f * 0.9;
  if (szcz) poziom = Math.max(poziom, 0.86); if (poBracie) poziom = Math.max(poziom, 0.55 + f * 0.4);
  poziom = Math.min(1, poziom + (U(o, "zuz") - 0.5) * 0.08);
  const stan = poziom < 0.12 ? "nowe" : poziom < 0.55 ? "rozchodzone" : poziom < 0.85 ? "zuzyte" : "sklejone";
  const mecze = Math.round(dni / 7 * (pro ? 1.1 : 0.9));
  const opis = stan === "nowe" ? (dni < 6 ? "prosto z pudełka — jeszcze nierozchodzone" : "nowe, dopiero się układają") : stan === "rozchodzone" ? "rozchodzone, idealnie leżą" : stan === "zuzyte" ? "wytarte na nosku, kołki starte" : szcz ? "sklejone taśmą, ale „szczęśliwe” — nie odda" : "podeszwa odkleja się przy nosku, sklejone taśmą";
  return { poziom, stan, dni, mecze, opis };
}

/** Pary w szafce zawodnika (typy podeszew). */
function szafka(o: OsobaSprzetu, k: KontraktButowy, p: number, dom: NawierzchniaMeczu | undefined): Podeszwa[] {
  const sz = new Set<Podeszwa>(), domSzt = dom === "sztuczna" || (dom == null && p >= 5);
  if (k.rodzaj === "gwiazda" || k.rodzaj === "sprzetowy" || k.rodzaj === "sprzetowyPremia" || p <= 1) { sz.add("FG"); sz.add("SG"); sz.add("AG"); if (U(o, "tf") < 0.6) sz.add("TF"); return [...sz]; }
  if (p <= 3) { sz.add(domSzt ? "AG" : "FG"); if (U(o, "sg") < 0.8) sz.add("SG"); if (U(o, "ag2") < 0.85) sz.add("AG"); if (U(o, "tf") < 0.35) sz.add("TF"); return [...sz]; }
  // amatorzy: zwykle jedna para meczowa + turfy/halówki na zimę
  const x = U(o, "glowna");
  sz.add(domSzt ? (x < 0.55 ? "AG" : x < 0.8 ? "MG" : x < 0.92 ? "TF" : "FG") : x < 0.45 ? "FG" : x < 0.86 ? "MG" : x < 0.94 ? "AG" : "TF"); // same wkręty amator ma najwyżej jako drugą parę
  if (U(o, "druga") < (p <= 6 ? 0.45 : 0.22)) sz.add(domSzt ? "FG" : U(o, "druga2") < 0.5 ? "SG" : "AG");
  if (U(o, "zima") < 0.6) sz.add(U(o, "hala") < 0.3 ? "IC" : "TF"); // zima: orlik i hala — turfy albo halówki
  return [...sz];
}

const IMIONA_DZIECI = ["Ola", "Zosia", "Antek", "Kuba", "Lena", "Staś", "Hania", "Franek", "Maja", "Tosia", "Igor", "Lila", "Nela", "Wojtek", "Lidka", "Jaś", "Mila", "Tymek", "Ala", "Kostek"];
const FLAGI: Record<string, string> = { POL: "flaga Polski", ESP: "flaga Hiszpanii", POR: "flaga Portugalii", BRA: "flaga Brazylii", UKR: "flaga Ukrainy", SVK: "flaga Słowacji", CZE: "flaga Czech", SRB: "flaga Serbii", CRO: "flaga Chorwacji", GER: "flaga Niemiec", NED: "flaga Holandii" };
function personalizacja(o: OsobaSprzetu, poz: Poziom, k: KontraktButowy): Personalizacja | null {
  const x = U(o, "pers"), pro = k.rodzaj === "gwiazda" || k.rodzaj.startsWith("sprzetowy");
  const p = pro ? (k.rodzaj === "gwiazda" ? 0.95 : 0.55) : poz === "elita" || poz === "pro" ? 0.12 : 0.04;
  if (x >= p) return null;
  const y = U(o, "persR"), wiek = o.wiek ?? 24, ini = `${(o.imie ?? "")[0] ?? ""}${(o.nazwisko ?? "")[0] ?? ""}`.toUpperCase();
  if (!pro) return ini.length === 2 ? { rodzaj: "inicjaly", tekst: `${ini} (markerem na języku)`, miejsce: "jezyk" } : null;
  if (wiek >= 26 && y < 0.3) return { rodzaj: "imieDziecka", tekst: wybierz(IMIONA_DZIECI, klucz(o) + "|dz"), miejsce: "pieta" };
  if (y < 0.5 && o.kraj && FLAGI[o.kraj.toUpperCase()]) return { rodzaj: "flaga", tekst: FLAGI[o.kraj.toUpperCase()], miejsce: "pieta" };
  if (y < 0.65 && o.numer) return { rodzaj: "numer", tekst: `${o.numer}`, miejsce: "pieta" };
  if (y < 0.75) return { rodzaj: "napis", tekst: wybierz(["Mama", "Tata", "Dziadek", "Dla Babci", "Rodzina"], klucz(o) + "|np"), miejsce: "jezyk" };
  return ini.length === 2 ? { rodzaj: "inicjaly", tekst: ini, miejsce: "pieta" } : null;
}

/** Wzory dostępne dla poziomu modelu (budżetowe — proste). */
const WZORY_POZ: Record<Poziom, WzorCholewki[]> = { elita: WZORY, pro: WZORY, akademia: ["gladki", "gradient", "kropki", "plaster", "szachownica", "topografia"], klub: ["gladki", "gradient", "kropki", "szachownica"], market: ["gladki", "gladki", "kropki", "gradient"] };

function kolorystyka(o: OsobaSprzetu, ctx: KontekstSprzetu, m: Marka, poz: Poziom, kat: KategoriaLinii, k: KontraktButowy, ok: { sezon: number; pakiet: number }, ed0: Edycja | null, w: number): Kolorystyka {
  const s = `${klucz(o)}|kol|${ok.sezon}|${ok.pakiet}|${w}`, wz = WZORY_POZ[poz];
  const wzor0 = wybierz(wz, s + "|wz");
  const sila = 0.35 + u01(s + "|sila") * 0.55;
  const kolnierzZ = (baza: string, akc: string) => { const x = u01(s + "|koln"); return x < 0.45 ? baza : x < 0.75 ? akc : "#151515"; };
  // edycje specjalne
  if (ed0 === "zamalowana") { // markerem po całości — spod farby prześwituje kolor podeszwy i faktura cholewki
    const ak = ["#111111", "#2a2a2a", "#3d3d3d", "#565656", "#1d2733", "#33231d"][w % 6], wzz = (["gladki", "plaster", "kropki", "dzianinaPrazki", "topografia", "szachownica"] as WzorCholewki[])[(h32(s + "|zw") + Math.floor(w / 6)) % 6];
    return { nazwa: "zamalowane na czarno (spór kontraktowy)", edycja: "zamalowana", styl: "personalny", baza: "#111111", akcent: ak, podeszwa: u01(s + "|zp") < 0.5 ? "#1a1a1a" : "#f0f0f0", kolnierz: "#111111", znak: "#111111", wzor: wzz, sila: 0.25 };
  }
  // P21: kolorystyka korków wybrana w kreatorze (marka zostaje z kontraktu); wariant `w` zmienia akcent/odcień — unikalność w drużynie
  const wk = wyborSprzetu(o.dna).korkiKolor;
  if (wk) {
    const i = (h32(s + "|wkk") + w) >>> 0, AK = ["#f2f2f2", "#d4ff1e", "#c9a227", "#e53935", "#1e88e5", "#ff5a1f", "#14c8c0", "#ff3d8b"];
    if (wk === "czarna") { const ak = AK[i % AK.length]; return { nazwa: "klasyczne czarne (wybór zawodnika)", edycja: "seryjna", styl: "personalny", baza: "#111111", akcent: ak, podeszwa: i % 3 === 0 ? "#f0f0f0" : "#161616", kolnierz: "#111111", znak: ak, wzor: wzor0, sila: sila * 0.6 }; }
    if (wk === "biala") { const ak = ["#111111", "#1e88e5", "#e53935", "#c9a227", "#2e9d4b", "#6a2cd8", "#ff5a1f"][i % 7]; return { nazwa: "białe (wybór zawodnika)", edycja: "seryjna", styl: "personalny", baza: "#f2f2f2", akcent: ak, podeszwa: i % 3 === 0 ? ak : "#f0f0f0", kolnierz: "#f2f2f2", znak: ak, wzor: wzor0, sila: sila * 0.6 }; }
    if (wk === "barwy" && ctx.barwyKlubu) { const [b1, b2] = ctx.barwyKlubu; const ak = Math.abs(jasnosc(b1) - jasnosc(b2)) > 0.15 ? b2 : jasnosc(b1) > 0.5 ? "#111111" : "#f2f2f2"; return { nazwa: "w barwach klubu (wybór zawodnika)", edycja: "seryjna", styl: "personalny", baza: b1, akcent: w ? AK[(i + 1) % AK.length] : ak, podeszwa: ak, kolnierz: b1, znak: ak, wzor: wzor0, sila }; }
    if (wk === "barwy") { // 2.1.10: klub bez barw w rejestrze — stonowane (grafit / granat / butelkowa zieleń), nie jaskrawe
      const baza = ["#22262d", "#1c2638", "#1f2f27", "#2e2a26"][i % 4], ak = ["#d9dde3", "#b9bec4", "#e8e2d4"][(i >>> 3) % 3];
      return { nazwa: "stonowane (klub bez barw w rejestrze)", edycja: "seryjna", styl: "personalny", baza, akcent: ak, podeszwa: (i >>> 5) % 2 ? "#1a1a1a" : ak, kolnierz: baza, znak: ak, wzor: wzor0, sila: sila * 0.5 };
    }
    const baza = hsl([60, 75, 15, 320, 190][i % 5] + ((i >>> 3) % 9) - 4, 1, 0.5), ak = ["#111111", "#f2f2f2", "#1b1b1b", "#1e88e5"][(i >>> 4) % 4];
    return { nazwa: "jaskrawe (wybór zawodnika)", edycja: "seryjna", styl: "personalny", baza, akcent: ak, podeszwa: ak, kolnierz: baza, znak: ak, wzor: wzor0, sila };
  }
  if (ed0 === "sygnowana") {
    const hh = (h32(`${klucz(o)}|syg|${ok.sezon}`) + w * 47) % 360, baza = u01(s + "|sb") < 0.3 ? "#f2f2f2" : hsl(hh, 0.75, 0.42 + u01(s + "|sl") * 0.15);
    return { nazwa: `edycja sygnowana ${o.nazwisko ?? ""}`.trim(), edycja: "sygnowana", styl: "personalny", baza, akcent: "#c9a227", podeszwa: u01(s + "|sp") < 0.5 ? "#c9a227" : "#161616", kolnierz: kolnierzZ(baza, "#c9a227"), znak: "#c9a227", wzor: wzor0, sila };
  }
  if (ed0 === "derby" && ctx.barwy) {
    const [b1, b2] = ctx.barwy;
    return { nazwa: "edycja w barwach klubu na derby", edycja: "derby", styl: "personalny", baza: b1, akcent: b2, podeszwa: b2, kolnierz: b1, znak: b2, wzor: wzor0, sila };
  }
  if (kat === "klasyka" && w > 0) { // klasyka w innej barwie skóry — gdy seryjną czarną ma już kto inny
    const baza = wybierz(["#101010", "#101010", "#17191d", "#f2f2f2", "#ece6d6", "#3e2a1e", "#5a3a22", "#1c2440", "#451420", "#4d5259"], s + "|kb"), ak = wybierz(["#f4f4f4", "#c9a227", "#c62828", "#1e63b8", "#2e7d32", "#b9bec4", "#e8d9b5", "#e8701a", "#111111", "#7fb2d9"].filter((c) => komorkaKoloru(c) !== komorkaKoloru(baza)), s + "|ka");
    return { nazwa: `klasyczne ${nazwaBarwy(baza)} z ${nazwaBarwy(ak, "nim")}`, edycja: "klasyczna", styl: "klasyczny", baza, akcent: ak, podeszwa: wybierz(["#1a1a1a", "#f0f0f0", ak], s + "|kp"), kolnierz: baza, znak: ak, wzor: wybierz(["gladki", "gladki", "kropki", "dzianinaPrazki", "topografia", "gradient"] as WzorCholewki[], s + "|wk"), sila: sila * 0.5 };
  }
  if (kat === "klasyka") {
    const c = klasyczne(s); const wzk = wybierz(["gladki", "gladki", "kropki", "dzianinaPrazki"] as WzorCholewki[], s + "|wk");
    return { nazwa: c.baza === "#101010" ? "klasyczne czarne" : c.baza === "#f2f2f2" ? "klasyczne białe" : "brązowa skóra retro", edycja: "klasyczna", styl: "klasyczny", baza: c.baza, akcent: c.akcent, podeszwa: c.podeszwa, kolnierz: c.baza, znak: c.akcent, wzor: wzk, sila: sila * 0.5 };
  }
  if (poz === "market" || poz === "klub" || m.segment === "budzet" || m.segment === "dzieciecy") {
    const b = w > 0 ? wlasnaEdycja(s, true) : budzetowe(m.id, ok.sezon, s);
    return { nazwa: b.nazwa, edycja: ed0 === "poBracie" ? "poBracie" : "budzetowa", styl: "budzetowy", baza: b.baza, akcent: b.akcent, podeszwa: b.podeszwa, kolnierz: b.baza, znak: b.akcent, wzor: wzor0, sila: sila * 0.7 };
  }
  if (w > 3) { // cztery pakiety sezonu zajęte przez innych — własna edycja z konfiguratora marki
    const e = wlasnaEdycja(s, false), jz = jasnosc(e.baza), zn = Math.abs(jasnosc(e.akcent) - jz) > 0.25 ? e.akcent : jz > 0.5 ? "#111111" : "#f4f4f4";
    return { nazwa: `edycja własna: ${e.nazwa}`, edycja: ed0 === "szczesliwe" ? "szczesliwe" : ed0 === "poBracie" ? "poBracie" : "seryjna", styl: "personalny", baza: e.baza, akcent: e.akcent, podeszwa: e.podeszwa, kolnierz: kolnierzZ(e.baza, e.akcent), znak: zn, wzor: wzor0, sila };
  }
  const pk = pakiet(m.id, ok.sezon, (ok.pakiet + w) % 4);
  const akc = pk.akcenty[h32(s + "|ak") % pk.akcenty.length];
  let pod = pk.podeszwy[h32(s + "|pd") % pk.podeszwy.length];
  if (pod === pk.baza && jasnosc(pod) > 0.3) pod = akc;
  const znak = jasnosc(pk.baza) > 0.6 ? (jasnosc(akc) < 0.5 ? akc : "#111111") : akc === pk.baza ? "#f4f4f4" : akc;
  return { nazwa: pk.styl === "blackout" ? pk.nazwa : `kolekcja „${pk.nazwa}”`, edycja: pk.styl === "blackout" ? "blackout" : ed0 === "szczesliwe" ? "szczesliwe" : ed0 === "poBracie" ? "poBracie" : "seryjna", styl: pk.styl, baza: pk.baza, akcent: akc, podeszwa: pod, kolnierz: kolnierzZ(pk.baza, akc), znak, wzor: pk.styl === "blackout" ? "gladki" : wzor0, sila };
}

/** Buty zawodnika — pełny opis (marka, model, krój, kolorystyka, kontrakt, zużycie, szafka). `ctx.wariant` z rejestru drużyny. */
/** 1.6.3: umowa bramkarza — „jedna marka” (gigant: korki i rękawice tej samej marki; ok. 58% w Ekstraklasie/UEFA, 40% w I–II lidze,
 *  18% niżej) albo osobne umowy (rękawice zwykle u specjalisty, korki z osobnego wyboru). Okres umowy: 2 sezony. Niezależna od
 *  producenta strojów klubu. Zwraca id giganta albo null. */
export function umowaBramkarza(o: OsobaSprzetu, sezon: number): string | null {
  if (!o.bramkarz) return null;
  const p = poziomOs(o), okres = Math.floor(sezon / 2), pJ = p <= 1 ? 0.58 : p <= 3 ? 0.4 : 0.18;
  if (u01(`${klucz(o)}|umowaGK|${okres}`) >= pJ) return null;
  const idx = p <= 1 ? 0 : p <= 3 ? 1 : 2;
  return wazony(GIGANCI_REKAWIC.map((id) => [id, MARKA[id].udzial[idx] + 0.05] as [string, number]), u01(`${klucz(o)}|umowaGKm|${okres}`));
}
const SZNUROWKI = ["#ffffff", "#111111", "#e53935", "#fdd835", "#1e88e5", "#43a047", "#fb8c00", "#d81b60", "#9e9e9e", "#00acc1", "#8e24aa", "#c6ff00", "#ff80ab", "#795548"];
const WKLADKI = ["#111111", "#e0e0e0", "#1565c0", "#c62828", "#2e7d32", "#f9a825", "#6a1b9a", "#ef6c00", "#00838f", "#4e342e"];
/** Drobne cechy pary (1.6.3) — z DNA/ID, sezonu i pakietu (nowa para = nowe detale); krój bez sznurówek → sznurowanie „brak”. */
function detalButa(o: OsobaSprzetu, sezon: number, pakiet: number, w: number, kroj: Kroj, poz: Poziom, baza: string, stopa = o): DetalButa {
  const k = `${klucz(o)}|det|${sezon}|${pakiet}|${w}`, R = (c: string) => u01(`${k}|${c}`);
  const szn = R("sz") < 0.45 ? baza : SZNUROWKI[Math.floor(R("szk") * SZNUROWKI.length)];
  const sznurowanie = kroj === "bezSznurowek" ? "brak" : (["krzyzowe", "krzyzowe", "drabinka", "pominieteOczko", "podwojnyWezel"] as const)[Math.floor(R("sw") * 5)];
  const wykonczenie = (["mat", "polysk", "metalik", "perla"] as const)[Math.floor(R("wk") * (poz === "elita" || poz === "pro" ? 4 : 2))];
  return { sznurowki: szn, sznurowanie, wykonczenie, kolki: (["okragle", "ostrza", "mieszane", "hybryda"] as const)[Math.floor(R("ko") * 4)],
    odcien: Math.round((R("od") - 0.5) * 48), wkladka: WKLADKI[Math.floor(R("wl") * WKLADKI.length)], przeszycia: SZNUROWKI[Math.floor(R("pr") * SZNUROWKI.length)],
    rozmiar: 39 + Math.floor(u01(`${klucz(stopa)}|rozmiar`) * 18) / 2 };
}
export function butyZawodnika(o: OsobaSprzetu, ctx: KontekstSprzetu): SprzetButow { return paraZawodnika(o, ctx)(ctx.wariant ?? 0); }
/** Wszystko, co w parze nie zależy od wariantu kolorystyki, liczone raz; zwrócona funkcja składa parę w wariancie `w` (rejestr szuka wolnego wyglądu).
 *  `hala`: osobna para halowa — ta sama marka (umowa), własny model, krój i kolory. */
export function paraZawodnika(o: OsobaSprzetu, ctx: KontekstSprzetu, hala = false): (w: number) => SprzetButow {
  const p = poziomOs(o), um = o.umiej ?? (p <= 1 ? 62 : p <= 3 ? 52 : 40), wiek = o.wiek ?? 24, oh: OsobaSprzetu = hala ? { ...o, id: `${o.id}|hala` } : o;
  const k = kontraktButowy(o, ctx);
  const zw = o.dna != null ? profilWygladu(o.dna >>> 0, "zawodnik").zwyczaje : null;
  const szcz = U(o, "szczesc") < ((zw?.rytual ?? 0) === 0 ? 0.12 : 0.03) && k.rodzaj !== "gwiazda";
  const poBracie = !szcz && wiek <= 18 && p >= 4 && U(o, "brat") < 0.22;
  const ok = okres(o, ctx, k, szcz, poBracie);
  const sezZak = poBracie ? ok.sezon - 3 : ok.sezon;
  // poziom modelu
  let poz: Poziom = k.rodzaj === "gwiazda" ? "elita" : k.rodzaj.startsWith("sprzetowy") ? (u01(`${klucz(o)}|pozK|${ok.sezon}`) < 0.75 ? "elita" : "pro")
    : wazony(rozkladPoziomow(p, um, wiek), u01(`${klucz(o)}|poz|${ok.sezon}|${ok.pakiet}`));
  if (poBracie && (poz === "elita")) poz = "pro";
  // marka: kontrakt → marka kontraktu (spór: inna marka, zamalowana); bez kontraktu — wierność 55% marce poprzedniej pary
  let m: Marka;
  if (k.marka && !k.spor) m = MARKA[k.marka];
  else if (k.spor) { const inne = MARKI.filter((x) => x.segment === "premium" && x.id !== k.marka); m = inne[h32(klucz(o) + "|sporM") % inne.length]; }
  else { m = wybierzMarke(o, sezZak, poz, `z${ok.sezon}`); if (U(o, `wierny|${ok.sezon}`) < 0.55) { const m0 = wybierzMarke(o, sezZak - 1, poz, `z${ok.sezon - 1}`); if (m0.linie.some((l) => l.poziomy.includes(poz))) m = m0; } }
  // bramkarz z umową „jedna marka”: korki tej samej marki co rękawice (1.6.3)
  const gkU = umowaBramkarza(o, ctx.sezon); if (gkU && !k.spor) m = MARKA[gkU];
  // 2.0.0: ulubiona marka z kreatora zawodnika — gdy nie wiąże go kontrakt butowy ani umowa bramkarza
  { const ul = wygladOsoby(o.dna)?.v.korki; const mu = ul != null && ul >= 1 ? MARKI[Math.round(ul) - 1] : undefined; if (mu && !k.marka && !gkU) m = mu; }
  // dziecko — marka dziecięca często
  if (wiek <= 13 && !gkU && U(o, "dziecko") < 0.5) m = MARKA.kolibro;
  let linie = m.linie.filter((l) => l.poziomy.includes(poz));
  if (!linie.length) { linie = m.linie; poz = m.linie[0].poziomy[0]; }
  const linia = wazony(linie.map((l) => [l, wagaKategorii(o, l.kategoria) + 0.05] as [Linia, number]), u01(`${klucz(oh)}|linia|${m.id}`));
  const gen = Math.max(1, 1 + Math.floor((sezZak - linia.start) / linia.cykl));
  const sufiks = { elita: "Elita", pro: "Pro", akademia: "Akademia", klub: "Klub", market: "" }[poz];
  const model = `${m.nazwa} ${linia.nazwa} ${gen}${sufiks && linia.kategoria !== "budzet" && linia.kategoria !== "dziecieca" ? " " + sufiks : ""}${hala ? " Hala" : ""}`;
  const ch = cechyWygladu(o.dna).cholewka; // 2.1.10: cholewka z kreatora (z kołnierzem-skarpetą / bez) — reszta modelu bez zmian
  const kroj: Kroj = ch === "kolnierz" ? "skarpeta" : ch === "bez" ? (linia.kroje.find((k) => k !== "skarpeta") ?? "niski") : wybierz(linia.kroje, `${klucz(oh)}|kroj|${linia.nazwa}`) ;
  const material: Material = poz === "elita" ? linia.material[0] : wybierz(linia.material, `${klucz(oh)}|mat|${sezZak}`);
  // edycja
  let ed: Edycja | null = null;
  if (k.spor) ed = "zamalowana";
  else if ((k as UmowaSprzetowa).sygnowana || (k.rodzaj === "gwiazda" && u01(`${klucz(o)}|sygP|${ok.sezon}|${ok.pakiet}`) < 0.55)) ed = "sygnowana";
  else if (ctx.derby && ctx.barwy && k.rodzaj !== "brak" && k.marka && U(o, "derby") < 0.3) ed = "derby";
  else if (szcz) ed = "szczesliwe"; else if (poBracie) ed = "poBracie";
  const pro = k.rodzaj !== "brak" && k.rodzaj !== "rabat" && k.rodzaj !== "sklepLokalny";
  const zu = zuzycieZ(ok.dni, ok.dl, pro, szcz, poBracie, o);
  const [c0, c1] = CENA_POZIOMU[poz];
  const cena = Math.round((c0 + (c1 - c0) * u01(`${m.id}|${linia.nazwa}|${gen}|cena`)) / 10) * 10 - 1;
  const pers = personalizacja(o, poz, k);
  const zawszeWkrety = (p <= 2 || pro) && U(o, "wkrety") < 0.06;
  const sz: Podeszwa[] = hala ? ["IC"] : szafka(o, k, p, ctx.nawierzchniaDomowa);
  return (w) => {
  const kol = kolorystyka(oh, ctx, m, poz, linia.kategoria, k, ok, ed, w);
  const odciskWizualny = `${m.znak}${m.pelny ? "+" : "-"}|${komorkaKoloru(kol.baza)}|${komorkaKoloru(kol.akcent)}|${kol.wzor}`;
  const odcisk = `${odciskWizualny}|${model}|${kroj}|${komorkaKoloru(kol.podeszwa)}|${komorkaKoloru(kol.kolnierz)}|${material}|${pers?.tekst ?? ""}`;
  const detal = detalButa(oh, ok.sezon, ok.pakiet, w, kroj, poz, kol.baza, o);
  const sygnatura = `${odcisk}|${detal.sznurowki}|${detal.sznurowanie}|${detal.wykonczenie}|${detal.kolki}|${detal.odcien}|${detal.wkladka}|${detal.przeszycia}|${detal.rozmiar}`;
  return {
    detal, sygnatura,
    id: o.id, marka: m, linia, model, poziom: poz, kategoria: linia.kategoria, kroj, material, generacja: gen, kolorystyka: kol, personalizacja: pers, kontrakt: k,
    zuzycie: zu, szafka: sz, cena: k.rodzaj === "sklepLokalny" ? Math.min(cena, 259) : cena,
    szczesliwe: szcz, poBracie, zawszeWkrety, od: { sezon: sezZak, pakiet: ok.pakiet, powod: ok.powod, ...(ok.zmienna ? { zmienna: true } : {}) }, odcisk, odciskWizualny, wariant: w,
  };
  };
}
