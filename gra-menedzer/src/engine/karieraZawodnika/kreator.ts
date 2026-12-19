// Kreator zawodnika (2.0.0): świat dla wybranej ścieżki (województwo/podokręg), lista klubów startowych (akademia U-17/U-19
// albo amatorzy klasy A–C), propozycje twarzy (unikalne DNA — strażnik engine/dna.ts, starzenie generatorStarzenia),
// walidacja danych i start kariery w tym samym świecie co kariera menedżera.
import { kotwicaZKreatora } from "../generatorKarier/biografia";
import { SCIEZKI } from "../../data/sciezki";
import { KAT_POZ } from "../../data/pozycje";
import { nowaGra, nowaGraEtapami, type EtapSwiata, nowyZawodnik, zakresUmiej, nadajNumerNowemu, zmienNumer, wiekNaStartSezonu } from "../swiat";
import { rozpocznijKariereEtapami } from "../sezon";
import { generujAtrybuty, overall, SKILL, type SkillKey } from "../atrybuty";
import { zapewnijDetale } from "../umiejetnosci";
import { haszDna, losDna, noweDna, zajeteDna } from "../dna";
import { skladJun } from "../juniorzy";
import { zpnSciezki } from "../zpn";
import { wojKlubu } from "../regiony";
import type { Klub, KatJun, StanGry, Zawodnik } from "../types";
import type { DaneKreatora, StanKarieryZawodnika, TypStartu } from "./typy";
import { OPIS_STARTU, WIEK_STARTU, opisUmowy } from "./przepisy";
import { domyslnaAktywnosc, wpisDziennika } from "./wspolne";
import { noweCeleSezonu } from "./cele";
import { stanAkademii } from "../akademia/stan";
import { podpiszUmoweSzkoleniowa } from "../akademia/umowy";
import { wplywWygladu } from "../wygladOsoby";
// tworzenie zawodnika i wygląd — wspólny moduł z kreatorem zawodnika menedżera (ui/EdytorZawodnika)
import { przyjmijNowegoZawodnika, walidujNowegoZawodnika } from "../rejestracjaZawodnika";
import { nadajWyglad, propozycjeTwarzy, walidujWyglad, wolneDna, wygladDoNadania } from "../tworzenieZawodnika";
// 2.1.10: osobowość i pochodzenie — wspólny moduł z kreatorem zawodnika menedżera (engine/tozsamosc)
import { korektaSciezki, walidujTozsamosc, zapiszTozsamosc, zastosujTozsamoscStartu } from "../tozsamosc/start";
export { propozycjeTwarzy };

/** Pula punktów cech startowych (suma rozkładu ≤ PULA_CECH; każda grupa −10…+10). */
export const PULA_CECH = 10;
export const ZAKRES_CECHY = 10;
export const WZROST_MIN = 150, WZROST_MAX = 205;

export interface SciezkaStartowa { id: string; nazwa: string; woj: string }
/** Ścieżki (województwa/podokręgi) do wyboru w kreatorze. */
export function sciezkiStartowe(): SciezkaStartowa[] {
  return SCIEZKI.map((sc) => ({ id: sc.id, nazwa: sc.nazwa, woj: sc.nazwa.split(" — ")[0].trim() }));
}

/** Świat gry dla kreatora (ta sama generacja co nowa kariera menedżera). Ciężkie (~1 s) — wołać raz po wyborze ścieżki. */
export function swiatDlaKreatora(sciezkaId: string): StanGry {
  const sc = SCIEZKI.find((x) => x.id === sciezkaId);
  if (!sc) throw new Error(`Nieznana ścieżka: ${sciezkaId}`);
  return nowaGra("Trener klubu", sc);
}

/** Świat dla kreatora etapami (ekran „Tworzę świat…”) — ten sam silnik co swiatDlaKreatora. */
export function* swiatDlaKreatoraEtapami(sciezkaId: string): Generator<EtapSwiata, StanGry, undefined> {
  const sc = SCIEZKI.find((x) => x.id === sciezkaId);
  if (!sc) throw new Error(`Nieznana ścieżka: ${sciezkaId}`);
  return yield* nowaGraEtapami("Trener klubu", sc);
}

export interface KlubStartowy { klubId: string; nazwa: string; miasto: string; poziom: number; liga: string; akademia: number; typy: TypStartu[] }

const litKlasy = (nazwa: string): "A" | "B" | "C" | null => { const m = /^Klasa ([ABC])\b/i.exec(nazwa.trim()) ?? /^([ABC]) klasa\b/i.exec(nazwa.trim()); return m ? (m[1].toUpperCase() as "A" | "B" | "C") : null; };
/** Najniższy szczebel z akademiami: klasa A (gdy jest w ścieżce), inaczej przedostatni szczebel. */
function poziomMaxAkademii(s: StanGry): number {
  const a = s.ligi.find((l) => litKlasy(l.nazwa) === "A");
  return a ? a.poziom : Math.max(1, s.ligi.length - 1);
}
const poziomAkademii = (k: Klub): number => k.akademia ?? Math.max(1, Math.min(5, Math.round(k.renoma * 5) || 1));

/** Kluby, w których można zacząć karierę danego typu. Akademia: kluby województwa ścieżki do klasy A włącznie
 *  (szczebel centralny tylko z tego województwa); amator: kluby klas A–C ścieżki. */
export function klubyStartowe(s: StanGry, typ: TypStartu): KlubStartowy[] {
  const woj = zpnSciezki(s.sciezka).woj;
  const maxA = poziomMaxAkademii(s);
  const out: KlubStartowy[] = [];
  for (const l of s.ligi) for (const id of l.kluby) {
    const k = s.kluby[id]; if (!k || k.rezerwaDla || k.pozaLiga || k.pozaPiramida || k.wycofany) continue;
    const typy: TypStartu[] = [];
    if (l.poziom <= maxA && (l.poziom >= 5 || !woj || wojKlubu(k) === woj)) typy.push("akademiaU17", "akademiaU19");
    if (litKlasy(l.nazwa)) typy.push("amator");
    if (!typy.includes(typ)) continue;
    out.push({ klubId: id, nazwa: k.nazwa, miasto: k.miasto, poziom: l.poziom, liga: l.nazwa, akademia: poziomAkademii(k), typy });
  }
  return out.sort((a, b) => a.poziom - b.poziom || b.akademia - a.akademia || a.nazwa.localeCompare(b.nazwa, "pl"));
}

/** Wiek zawodnika na 1 lipca sezonu z daty „DD.MM.RRRR” (null = zła data). */
export function wiekZDaty(dataUr: string, sezon: number): number | null {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(dataUr.trim()); if (!m) return null;
  const d = +m[1], mi = +m[2], r = +m[3];
  const dt = new Date(r, mi - 1, d);
  if (dt.getFullYear() !== r || dt.getMonth() !== mi - 1 || dt.getDate() !== d) return null;
  return wiekNaStartSezonu(`${d}.${mi}.${r}`, sezon);
}
const sumaCech = (c: Partial<Record<SkillKey, number>> | undefined) => Object.values(c ?? {}).reduce((a: number, x) => a + (x ?? 0), 0);
const IMIE_RE = /^[\p{L}][\p{L}' -]{1,29}$/u;

/** Walidacja danych kreatora — lista błędów po polsku (pusta = można startować). */
export function walidujKreator(s: StanGry, d: DaneKreatora): string[] {
  const b: string[] = [];
  if (!IMIE_RE.test((d.imie ?? "").trim())) b.push("Imię: 2–30 liter (dozwolone spacja, łącznik, apostrof).");
  if (!IMIE_RE.test((d.nazwisko ?? "").trim())) b.push("Nazwisko: 2–30 liter (dozwolone spacja, łącznik, apostrof).");
  const wiek = wiekZDaty(d.dataUr ?? "", s.sezon);
  if (wiek == null) b.push("Data urodzenia w formacie DD.MM.RRRR.");
  else { const [lo, hi] = WIEK_STARTU[d.start]; if (wiek < lo || wiek > hi) b.push(`${OPIS_STARTU[d.start]}: wiek na 1 lipca ${s.sezon} od ${lo} do ${hi} lat (wychodzi ${wiek}).`); }
  if (!KAT_POZ[d.pozS]) b.push("Wybierz pozycję.");
  if (!["prawa", "lewa", "obie"].includes(d.noga)) b.push("Wybierz lepszą nogę.");
  if (!(d.wzrost >= WZROST_MIN && d.wzrost <= WZROST_MAX)) b.push(`Wzrost od ${WZROST_MIN} do ${WZROST_MAX} cm.`);
  for (const [k, v] of Object.entries(d.cechy ?? {})) {
    if (!(SKILL as readonly string[]).includes(k)) b.push(`Nieznana cecha: ${k}.`);
    else if (!Number.isFinite(v) || Math.abs(v as number) > ZAKRES_CECHY) b.push(`Cecha ${k}: od −${ZAKRES_CECHY} do +${ZAKRES_CECHY}.`);
  }
  if (sumaCech(d.cechy) > PULA_CECH) b.push(`Suma punktów cech najwyżej ${PULA_CECH} (obniż którąś cechę, żeby podnieść inną).`);
  if (d.numer != null && !(Number.isInteger(d.numer) && d.numer >= 1 && d.numer <= 99)) b.push("Numer na koszulce od 1 do 99.");
  const kl = klubyStartowe(s, d.start).find((x) => x.klubId === d.klubId);
  if (!kl) b.push(`Ten klub nie jest dostępny dla startu „${OPIS_STARTU[d.start]}”.`);
  b.push(...walidujWyglad(s, d.dna, d.wyglad));
  if (wiek != null) b.push(...walidujTozsamosc(s, d.tozsamosc, { wiek, start: d.start, miasto: d.miasto, poz: KAT_POZ[d.pozS] }));
  if (wiek != null && kl) b.push(...walidujNowegoZawodnika({ wiek, imie: d.imie ?? "", nazwisko: d.nazwisko ?? "" }, d.rejestracja, d.napis, s.kluby[d.klubId]?.poziom ?? 9));
  return b;
}

const mediana = (t: number[]) => { if (!t.length) return NaN; const x = [...t].sort((a, b) => a - b); return x[Math.floor(x.length / 2)]; };

/** Poziom startowy (OVR) nowego zawodnika: środek jego drużyny minus trochę — o miejsce trzeba powalczyć. */
function poziomStartowy(s: StanGry, k: Klub, typ: TypStartu): number {
  if (typ === "amator") {
    const m = mediana(k.zawodnicy.map((id) => s.zawodnicy[id]?.umiej ?? NaN).filter((x) => x === x));
    return (m === m ? m : zakresUmiej(k.poziom)[0]) - 1.5;
  }
  const kat: KatJun = typ === "akademiaU17" ? "U17" : "U19";
  const m = mediana(skladJun(s, k.id, kat).slice(0, 18).map((z) => z.umiej));
  const [a, b] = zakresUmiej(k.poziom);
  const baza = ((a + b) / 2) * 0.72 - (kat === "U17" ? 3 : 0);
  return (m === m ? m : baza) - 1;
}

/** Start kariery zawodnika w świecie `s` (mutuje i zwraca ten sam stan). Rzuca błąd, gdy dane są niepoprawne. */
export function stworzKariereZawodnika(s: StanGry, d: DaneKreatora): StanGry {
  const g = stworzKariereZawodnikaEtapami(s, d);
  for (;;) { const r = g.next(); if (r.done) return r.value; }
}
/** To samo etapami (paczka P17): start kariery tym samym silnikiem co kariera menedżera (rozpocznijKariereEtapami). */
export function* stworzKariereZawodnikaEtapami(s: StanGry, d: DaneKreatora): Generator<EtapSwiata, StanGry, undefined> {
  const bledy = walidujKreator(s, d);
  if (bledy.length) throw new Error(bledy.join(" "));
  const k0 = s.kluby[d.klubId];
  // trener AI klubu prowadzi drużynę (asystent AUTO); „menedżer” świata = trener klubu zawodnika
  s.trener = `${k0.trenerImie ?? "Jan"} ${k0.trenerNazwisko ?? "Nowak"}`.trim();
  yield* rozpocznijKariereEtapami(s, d.klubId);
  const k = s.kluby[s.mojKlub];
  const wiek = wiekZDaty(d.dataUr, s.sezon)!;
  const poz = KAT_POZ[d.pozS];
  const kor = korektaSciezki(d.tozsamosc); // 2.1.10: ścieżka startowa (akademia / późny talent / powrót z zagranicy) — widełki modelu
  const L = Math.max(8, poziomStartowy(s, k, d.start) + kor.ovr);
  const z: Zawodnik = nowyZawodnik(s, k.poziom, poz, { wiek, mlody: true });
  const dna = d.dna != null ? d.dna >>> 0 : wolneDna(s);
  const atr = generujAtrybuty(poz, L, wiek);
  // wygląd z edytora: strażnik unikalności (kolizja odcisku twarzy → małe przesunięcie deterministyczne), łagodny wpływ budowy na atrybuty
  const we = { dna, wyglad: d.wyglad, noga: d.noga, bramkarz: d.pozS === "BR" };
  const wplyw = wplywWygladu(wygladDoNadania(s, we, z.id), we.bramkarz).atrybuty;
  for (const kk of SKILL) atr[kk] = Math.max(1, Math.min(99, Math.round(atr[kk] + (d.cechy?.[kk] ?? 0) + (wplyw[kk] ?? 0))));
  const r = losDna(dna);
  Object.assign(z, {
    imie: d.imie.trim(), nazwisko: d.nazwisko.trim(), pozS: d.pozS, noga: d.noga, wzrost: Math.round(d.wzrost), wiek,
    dataUr: d.dataUr.trim().replace(/^(\d)\./, "0$1.").replace(/\.(\d)\./, ".0$1."), dna, atrybuty: atr, cechy: [] as Zawodnik["cechy"],
    kontraktTyp: "amator" as const, kontraktDo: s.sezon + 1, pensja: 0, morale: 70, forma: 0, kondycja: 100,
    kariera: [{ klub: k.nazwa, od: s.sezon, do: null, mecze: 0, gole: 0 }],
  });
  delete z.kraj; delete z.agent; delete z.klauzula; delete z.at; delete z.waga; delete z.wagaMeczowa;
  nadajWyglad(s, z, we, { atrybuty: false }); // wpływ budowy już w atrybutach startowych
  z.umiej = overall(poz, atr);
  z.potencjal = Math.min(94, Math.round(z.umiej + 24 + r() * 24 + (wiek <= 16 ? 4 : 0) + kor.potencjal)); // ukryty; gracz widzi przedział
  zapewnijDetale(z); // umiejętności szczegółowe z atrybutów (OVR na pozycji szczegółowej)
  z.klubId = k.id;
  zapiszTozsamosc(s, z, d.tozsamosc, d.miasto);
  const wpisyTozs = zastosujTozsamoscStartu(s, z, k.nazwa);
  const akademia = d.start !== "amator";
  if (akademia) {
    z.numer = 0; z.wychowanek = k.nazwa; (k.juniorzy ??= []).push(z.id);
  } else {
    k.zawodnicy.push(z.id); z.numer = 0; nadajNumerNowemu(s, k, z);
    if (d.numer && d.numer !== z.numer) zmienNumer(s, z.id, d.numer, false);
  }
  const woj = zpnSciezki(s.sciezka).woj ?? s.sciezka;
  const typUmowy = akademia && k.poziom <= 4 ? "umowaSzkoleniowa" : "deklaracjaAmatora";
  const doS = typUmowy === "umowaSzkoleniowa" ? s.sezon + Math.max(0, 18 - wiek) : s.sezon;
  const kz: StanKarieryZawodnika = {
    wersja: 1,
    zawodnikId: z.id,
    start: { typ: d.start, sezon: s.sezon, klubId: k.id, klub: k.nazwa, woj, sciezka: s.sciezka },
    umowa: { typ: typUmowy, klubId: k.id, od: s.sezon, do: doS, opis: opisUmowy(typUmowy, k.nazwa, doS) },
    druzyna: akademia ? (d.start === "akademiaU17" ? "U17" : "U19") : "seniorzy",
    numerAkademii: akademia ? (d.numer ?? numerAkademiiDomyslny(d.pozS)) : undefined,
    aktywnosc: domyslnaAktywnosc(z),
    biezace: [], historia: [], mecze: [],
  };
  s.karieraZawodnika = kz;
  s.taktyka.auto = true;
  // umowa szkoleniowa: ta sama ewidencja umów akademii co u menedżera (akademia/umowy.ts)
  if (typUmowy === "umowaSzkoleniowa") { const st = stanAkademii(s); if (st) podpiszUmoweSzkoleniowa(s, st, z.id); }
  kz.ovrStartSezonu = z.umiej;
  kz.cele = noweCeleSezonu(s);
  wpisDziennika(s, "✍️", akademia
    ? `${z.imie} ${z.nazwisko} (${wiek} l.) dołącza do akademii klubu ${k.nazwa} — drużyna ${kz.druzyna === "U17" ? "U-17" : "U-19"}. ${kz.umowa.opis}.`
    : `${z.imie} ${z.nazwisko} (${wiek} l.) podpisuje deklarację gry amatora w klubie ${k.nazwa} (${s.ligi[k.poziom - 1]?.nazwa ?? "liga"}). Numer ${z.numer || "—"}.`);
  for (const w of wpisyTozs) { const i = w.indexOf(" "); wpisDziennika(s, w.slice(0, i), w.slice(i + 1)); }
  // rejestracja w Extranecie i napis na koszulce — ten sam moduł co „Stwórz zawodnika” menedżera (engine/rejestracjaZawodnika)
  const rej = przyjmijNowegoZawodnika(s, z, { rejestracja: d.rejestracja, napis: d.napis });
  if (rej) wpisDziennika(s, "📋", rej.replace(/^📋\s*/, ""));
  z.bio = kotwicaZKreatora(s, z, kz.start); // 2.1.12: biografia z kreatora od pierwszej chwili (bez obcej akademii ze strażnika)
  kz.kopia = JSON.parse(JSON.stringify(z));
  return s;
}

function numerAkademiiDomyslny(pozS: string): number {
  return ({ BR: 1, LO: 3, SO: 4, PO: 2, LWA: 3, PWA: 2, DP: 6, SP: 8, LP: 11, PP: 7, OP: 10, LS: 11, PS: 7, NAP: 9, DN: 10 } as Record<string, number>)[pozS] ?? 14;
}
