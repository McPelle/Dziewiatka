// Wychowanek „od środka”: szkoła i oceny, matura, rodzice, dojazdy/internat, wiek biologiczny, efekt daty urodzenia,
// testy motoryczne, ścieżka rozwoju. Wszystko deterministycznie z ziarna zawodnika (DNA) + sezonu i żywego stanu gry —
// nic z tego nie jest zapisywane.
import { haszDna } from "../dna";
import { dataUrodzenia, jestMlodziezowcem } from "../swiat";
import { um } from "../umiejetnosci";
import { ziarnoZawodnika } from "../generatorTalentow/profil";
import { indeksTalentow, losT, wez } from "../generatorTalentow/pochodzenie";
import { km, polozenieKlubu } from "../generatorKarier/miejsca";
import { kategoriaZawodnika, etykietaKategorii, statusMlodego } from "../generatorTalentow/kategorie";
import type { Klub, StanGry, Zawodnik } from "../types";
import type { TypSzkoly } from "./realia";
import type { StanAkademii } from "./typy";
import { dopKlubu, imieINazwisko } from "../odmiana";
import { wMiejscowosci } from "../generatorKarier/miejsca";
import { odm } from "../losuj";

const R = (z: Zawodnik, klucz: string) => losT(ziarnoZawodnika(z), `akad:${klucz}`);
const klamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const f1 = (x: number) => x.toFixed(1).replace(".", ",");
const f2 = (x: number) => x.toFixed(2).replace(".", ",");

// ————————————————————————————— data urodzenia i efekt względnego wieku —————————————————————————————
/** Kwartał urodzenia (1–4) z prawdziwej albo wygenerowanej daty urodzenia. */
export function kwartalUrodzenia(s: StanGry, z: Zawodnik): 1 | 2 | 3 | 4 {
  const m = Number(dataUrodzenia(z, s.sezon).split(".")[1]);
  return (Number.isFinite(m) && m >= 1 ? Math.min(4, Math.ceil(m / 3)) : 2) as 1 | 2 | 3 | 4;
}
/** Rozkład kwartałów urodzenia w akademii (RAE) — [I, II, III, IV]. */
export function rozkladRae(s: StanGry, zs: Zawodnik[]): [number, number, number, number] {
  const t: [number, number, number, number] = [0, 0, 0, 0];
  for (const z of zs) t[kwartalUrodzenia(s, z) - 1]++;
  return t;
}

// ————————————————————————————— wiek biologiczny (PHV) —————————————————————————————
export interface WiekBio { metrykalny: number; biologiczny: number; phv: number; faza: "przed skokiem" | "w skoku wzrostowym" | "po skoku"; opis: string }
/** Wiek biologiczny: wcześnie dojrzewający są „starsi” od metryki, późno dojrzewający — młodsi. */
export function wiekBiologiczny(z: Zawodnik): WiekBio {
  const r = R(z, "bio");
  const rw = z.tal?.rw ?? "n";
  const off = rw === "w" ? 0.8 + r() * 1.1 : rw === "p" ? -(0.8 + r() * 1.1) : (r() - 0.5) * 1.0;
  const metrykalny = z.wiek + 0.5;
  const biologiczny = metrykalny + (z.wiek >= 19 ? off * 0.2 : z.wiek >= 17 ? off * 0.5 : off);
  const phv = 13.8 - off;
  const faza = metrykalny < phv - 0.7 ? "przed skokiem" : metrykalny <= phv + 1.0 ? "w skoku wzrostowym" : "po skoku";
  const opis = rw === "w" ? "dojrzewa wcześnie — fizycznie wyprzedza rówieśników, ale przewaga zniknie, gdy inni urosną"
    : rw === "p" ? "dojrzewa późno — dziś przegrywa pojedynki siłowe, a po skoku wzrostowym może wystrzelić"
    : "dojrzewa w typowym tempie";
  return { metrykalny, biologiczny, phv, faza, opis };
}

// ————————————————————————————— testy motoryczne —————————————————————————————
export interface WynikTestu { nazwa: string; wynik: string; centyl: number; lepiejWiecej: boolean }
type KluczFiz = "szyb" | "przysp" | "wytrz" | "sila" | "zwin" | "dryb";
export type NormaFiz = Record<KluczFiz, number>;
const KLUCZE_FIZ: KluczFiz[] = ["szyb", "przysp", "wytrz", "sila", "zwin", "dryb"];
/** Norma akademii: średnie cech motorycznych juniorów klubu w wieku ±1 rok (centyle „wobec rocznika w akademii”). */
export function normaAkademii(s: StanGry, z: Zawodnik): NormaFiz {
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const grupa = (k?.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter((x): x is Zawodnik => !!x && Math.abs(x.wiek - z.wiek) <= 1);
  const lista = grupa.length >= 3 ? grupa : [z];
  const n = Object.fromEntries(KLUCZE_FIZ.map((kk) => [kk, lista.reduce((a, x) => a + um(x, kk), 0) / lista.length])) as NormaFiz;
  return n;
}
/** Bateria testów motorycznych (jak w akademiach i kadrach wojewódzkich): sprint 5 i 30 m, skok w dal z miejsca, Yo-Yo IR1,
 *  slalom z piłką. Wynik bezwzględny zależy od cech i dojrzałości (amatorzy są wolniejsi), centyl — od normy rocznika w akademii. */
export function testyMotoryczne(z: Zawodnik, norma?: NormaFiz): WynikTestu[] {
  const r = R(z, `testy${z.wiek}`);
  const bio = wiekBiologiczny(z);
  const szum = [0, 0, 0, 0, 0].map(() => r() - 0.5);
  const wyniki = (c: NormaFiz, dojrz: number, zSzumem: boolean) => {
    const sz = (k: KluczFiz) => (c[k] - 55) * 0.6; // skala cech gry → różnice w testach (łagodnie)
    const q = (i: number) => (zSzumem ? szum[i] : 0);
    return [
      1.30 - dojrz * 0.025 - sz("przysp") * 0.0035 + q(0) * 0.04,
      4.95 - dojrz * 0.13 - sz("szyb") * 0.011 + q(1) * 0.08,
      1.88 + dojrz * 0.075 + (sz("sila") + sz("przysp")) * 0.0028 + q(2) * 0.06,
      700 + dojrz * 170 + sz("wytrz") * 22 + q(3) * 120,
      13.2 - dojrz * 0.25 - (sz("dryb") + sz("zwin")) * 0.018 + q(4) * 0.3,
    ];
  };
  const wlasne = Object.fromEntries(KLUCZE_FIZ.map((kk) => [kk, um(z, kk)])) as NormaFiz;
  const v = wyniki(wlasne, klamp(bio.biologiczny - 13, 0, 6), true);
  const n = wyniki(norma ?? wlasne, klamp(z.wiek + 0.5 - 13, 0, 6), false);
  const cen = (i: number, sd: number, wiecej: boolean) => klamp(Math.round(50 + ((wiecej ? v[i] - n[i] : n[i] - v[i]) / sd) * 30), 1, 99);
  return [
    { nazwa: "Sprint 5 m", wynik: `${f2(v[0])} s`, centyl: cen(0, 0.06, false), lepiejWiecej: false },
    { nazwa: "Sprint 30 m", wynik: `${f2(v[1])} s`, centyl: cen(1, 0.2, false), lepiejWiecej: false },
    { nazwa: "Skok w dal z miejsca", wynik: `${f2(v[2])} m`, centyl: cen(2, 0.12, true), lepiejWiecej: true },
    { nazwa: "Yo-Yo IR1", wynik: `${Math.max(160, Math.round(v[3] / 40) * 40)} m`, centyl: cen(3, 260, true), lepiejWiecej: true },
    { nazwa: "Slalom z piłką", wynik: `${f1(v[4])} s`, centyl: cen(4, 0.7, false), lepiejWiecej: false },
  ];
}

// ————————————————————————————— szkoła, oceny, matura —————————————————————————————
export interface SzkolaJuniora { typ: TypSzkoly; nazwa: string; klasa: string; srednia: number; zachowanie: string; matura?: { rok: number; wynik: string; zdana: boolean }; uwaga: string }
const ZACHOWANIE = ["wzorowe", "bardzo dobre", "dobre", "poprawne", "nieodpowiednie"];
/** Próby sprawności fizycznej do SMS (szybkość, przyspieszenie, zwinność, wytrzymałość, równowaga) — wynik zawodnika. */
export const PROBY_SMS = ["przysp", "szyb", "zwin", "wytrz", "rown"] as const;
export const wynikProbSms = (z: Zawodnik) => PROBY_SMS.reduce((a, x) => a + um(z, x), 0) / PROBY_SMS.length;
/** Udział kandydatów z akademii przyjmowanych do klas SMS (miejsca ograniczone; ranking wg prób — art. 137 ust. 2). MODEL. */
export const MIEJSCA_SMS = 0.7;
/** Czy junior mieści się w limicie miejsc SMS wg wyników prób na tle juniorów swojego klubu (art. 137 Prawa oświatowego). */
export function zdalProbySms(s: StanGry, z: Zawodnik, k: Klub): boolean {
  const pula = (k.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter((x): x is Zawodnik => !!x && x.id !== z.id);
  if (!pula.length) return true;
  const w = wynikProbSms(z);
  const lepszych = pula.filter((x) => wynikProbSms(x) > w).length;
  return lepszych < Math.ceil((pula.length + 1) * MIEJSCA_SMS);
}
/** Szkoła juniora i oceny (średnia ocen zmienia się z sezonem; matura w maju klasy maturalnej). */
export function szkolaJuniora(s: StanGry, z: Zawodnik, st?: StanAkademii): SzkolaJuniora {
  const r = R(z, "szkola");
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  // SMS: nabór wg Prawa oświatowego art. 137 — orzeczenie lekarskie, zgoda rodziców i POZYTYWNE próby sprawności fizycznej
  // na warunkach polskiego związku sportowego (PZPN); przy nadmiarze chętnych decydują wyniki prób (ust. 2) → zdalProbySms
  const sms = !!st?.polityka.sms && (k?.poziom ?? 9) <= 4 && (!k || zdalProbySms(s, z, k));
  const x = r();
  let typ: TypSzkoly;
  if (z.wiek <= 14) typ = sms && x < 0.45 ? "sms" : "sp";
  else typ = sms && x < 0.6 ? "sms" : x < 0.5 ? "lo" : x < 0.85 ? "tech" : "branz";
  const miasto = k?.miasto ?? z.tal?.m ?? "";
  const nr = 1 + Math.floor(r() * (miasto.length > 8 ? 9 : 4));
  const patron = wez(r, ["im. Jana Pawła II", "im. Mikołaja Kopernika", "im. Adama Mickiewicza", "im. Tadeusza Kościuszki", "im. Marii Konopnickiej", "im. Henryka Sienkiewicza", "im. Polskich Olimpijczyków", "im. Kazimierza Górskiego", "im. Bolesława Chrobrego"]);
  const nazwa = typ === "sms" ? `Szkoła Mistrzostwa Sportowego${k ? ` — klasy piłkarskie ${dopKlubu(k.nazwa)}` : ""}`
    : typ === "sp" ? `Szkoła Podstawowa nr ${nr} ${patron}${z.tal?.m && z.tal.m !== miasto ? ` ${wMiejscowosci(z.tal.m)}` : ""}`
    : typ === "lo" ? `${["I", "II", "III", "IV", "V"][nr % 5]} Liceum Ogólnokształcące ${patron}`
    : typ === "tech" ? `Technikum nr ${nr} (${wez(r, ["informatyk", "mechatronik", "technik logistyk", "technik budownictwa", "technik żywienia", "technik ekonomista"])})`
    : `Branżowa Szkoła I stopnia nr ${nr} (${wez(r, ["mechanik pojazdów", "elektryk", "stolarz", "kucharz"])})`;
  const klasaN = z.wiek <= 14 ? Math.min(8, z.wiek - 6) : z.wiek - 14;
  const klasa = z.wiek <= 14 ? `${klasaN}. klasa` : z.wiek >= 19 && typ !== "tech" ? "absolwent" : `${Math.min(typ === "tech" ? 5 : typ === "branz" ? 3 : 4, klasaN)}. klasa`;
  const baza = 3.0 + (um(z, "prof") - 40) * 0.018 + (um(z, "ambic") - 50) * 0.008 + (r() - 0.4) * 1.4 + (typ === "sms" ? 0.15 : 0);
  const rs = losT(haszDna(`${ziarnoZawodnika(z)}|oceny|${s.sezon}`), "s");
  const srednia = Math.round(klamp(baza + (rs() - 0.5) * 0.5, 2.2, 5.6) * 100) / 100;
  const zachowanie = ZACHOWANIE[klamp(Math.floor((5.2 - srednia) * 1.3 + (um(z, "temper") - 50) / 40), 0, 4)];
  // matura: liceum/SMS w 4. klasie (19 l.), technikum w 5. klasie (20 l.) — maj
  let matura: SzkolaJuniora["matura"];
  const wiekMatury = typ === "tech" ? 20 : 19;
  if ((typ === "lo" || typ === "sms" || typ === "tech") && z.wiek >= wiekMatury) {
    const rok = s.sezon + 1 - (z.wiek - wiekMatury);
    const rm = losT(haszDna(`${ziarnoZawodnika(z)}|matura`), "m");
    const proc = Math.round(klamp((srednia - 2) * 24 + 16 + (rm() - 0.5) * 26, 14, 96));
    const zdana = proc >= 30; // próg zdania matury: 30% z każdego przedmiotu obowiązkowego
    matura = { rok, zdana, wynik: zdana ? `zdana — średnio ${proc}% z przedmiotów obowiązkowych` : `poprawka w sierpniu (matematyka ${Math.round(18 + rm() * 11)}%)` };
  }
  const uwaga = srednia >= 4.75 ? "świadectwo z czerwonym paskiem — wzór dla rocznika" : srednia >= 4 ? "radzi sobie dobrze, godzi naukę z treningami"
    : srednia >= 3.2 ? "przeciętnie — przy obozach i wyjazdach zaległości rosną" : "zagrożony z kilku przedmiotów — rodzice grożą przerwą od piłki";
  return { typ, nazwa, klasa, srednia, zachowanie, matura, uwaga };
}

// ————————————————————————————— rodzice —————————————————————————————
export interface RodzinaJuniora { ojciec: { imie: string; nazwisko: string; dna: number; zawod: string }; matka: { imie: string; nazwisko: string; dna: number; zawod: string }; typ: string; opis: string; wplyw: number; dojazd: string; km: number; internat: boolean }
const IM_OJ = ["Tomasz", "Krzysztof", "Piotr", "Marcin", "Paweł", "Michał", "Grzegorz", "Dariusz", "Robert", "Rafał", "Łukasz", "Adam", "Jacek", "Sebastian", "Mariusz", "Artur", "Wojciech", "Marek"];
const IM_MA = ["Anna", "Agnieszka", "Katarzyna", "Monika", "Magdalena", "Joanna", "Justyna", "Ewa", "Beata", "Aleksandra", "Karolina", "Marta", "Dorota", "Sylwia", "Iwona", "Małgorzata"];
const ZAWODY_OJ = ["kierowca zawodowy", "elektryk", "mechanik", "rolnik", "informatyk", "sprzedawca", "policjant", "budowlaniec", "magazynier", "ratownik medyczny", "przedsiębiorca (mała firma)", "nauczyciel WF", "operator maszyn", "strażak"];
const ZAWODY_MA = ["nauczycielka", "pielęgniarka", "księgowa", "fryzjerka", "urzędniczka", "sprzedawczyni", "farmaceutka", "kosmetyczka", "informatyczka", "położna", "prowadzi sklep", "kucharka", "pracownica biura rachunkowego", "przedszkolanka"];
const TYPY_RODZICOW: [string, string, number][] = [
  ["wspierający", "wożą na każdy trening, nie wtrącają się w skład — najlepsze, co może spotkać trenera", 2],
  ["ambitny ojciec", "ojciec krzyczy z trybun podpowiedzi sprzeczne z trenerem i co tydzień pyta, czemu syn nie gra w podstawie", -2],
  ["nadopiekuńcza mama", "mama boi się kontuzji i pilnuje, żeby nauka była najważniejsza — przy złych ocenach zabiera z treningów", -1],
  ["rodzice za granicą", "rodzice pracują za granicą, chłopak mieszka z dziadkami — brakuje kogoś, kto przypilnuje regeneracji i szkoły", -1],
  ["rodzic-działacz", "ojciec pomaga przy klubie: wozi stroje, kosi boisko, jeździ busem na wyjazdy rocznika", 1],
  ["spokojni", "rodzice z dala od szatni — przychodzą na mecze, kibicują, nie robią problemów", 1],
  ["były piłkarz", "ojciec grał kiedyś w okręgówce — zna realia, ale porównuje syna do siebie", 0],
];
export function rodzinaJuniora(s: StanGry, z: Zawodnik, st?: StanAkademii): RodzinaJuniora {
  const r = R(z, "rodzina");
  const nazwisko = z.nazwisko;
  const nazwiskoM = /ski$|cki$|dzki$/.test(nazwisko) ? nazwisko.replace(/i$/, "a") : nazwisko;
  const [typ, opis, wplyw] = wez(r, TYPY_RODZICOW);
  const ojciec = { imie: wez(r, IM_OJ), nazwisko, dna: haszDna(`rodzic:${z.id}:ojciec`), zawod: typ === "rodzice za granicą" ? "pracuje za granicą" : typ === "były piłkarz" ? "były piłkarz, dziś " + wez(r, ["kierowca", "mechanik", "przedsiębiorca"]) : wez(r, ZAWODY_OJ) };
  const matka = { imie: wez(r, IM_MA), nazwisko: nazwiskoM, dna: haszDna(`rodzic:${z.id}:matka`), zawod: typ === "rodzice za granicą" ? "pracuje za granicą" : wez(r, ZAWODY_MA) };
  // dojazd z miejscowości rodzinnej
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  let odl = 0;
  if (k && z.tal?.m && z.tal.m !== k.miasto) {
    const ix = indeksTalentow(s); const m = ix.poNazwie.get(z.tal.m); const pk = polozenieKlubu(ix, k);
    if (m && pk && m.lat != null && pk.lat != null) odl = Math.round(km(m, pk));
  }
  // internat: polityka klubu (koszt w finanse.ts) albo — dla ucznia SMS spoza miejsca zamieszkania — z mocy § 15
  // rozporządzenia MEN z 27.03.2017 (t.j. Dz.U. 2026 poz. 1534): zakwaterowanie w internacie/bursie i całodzienne wyżywienie
  // zapewnia szkoła (organ prowadzący), nie klub
  const internat = odl >= 35 && ((!!st?.polityka.internat && z.wiek >= 14) || (!!st && szkolaJuniora(s, z, st).typ === "sms"));
  const dojazd = odl < 4 ? "mieszka blisko — na trening chodzi pieszo albo jeździ rowerem"
    : internat ? `${odl} km od domu — mieszka w internacie, do domu wraca w weekendy`
    : odl >= 35 ? `${odl} km od domu — codziennie dojeżdża busem i pociągiem, w domu po 21:00`
    : `${odl} km — dowożą rodzice albo jeździ autobusem`;
  return { ojciec, matka, typ, opis, wplyw, dojazd, km: odl, internat };
}

// ————————————————————————————— ścieżka rozwoju —————————————————————————————
export interface EtapSciezki { ikona: string; tytul: string; opis: string; stan: "zrobione" | "teraz" | "przed" | "pominiete" }
/** Ścieżka rozwoju wychowanka: od pierwszego klubu do pierwszej drużyny (i dalej). */
export function sciezkaRozwoju(s: StanGry, z: Zawodnik, st?: StanAkademii): EtapSciezki[] {
  const t = z.tal;
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const moj = s.kluby[s.mojKlub];
  const wAkademii = !!moj?.juniorzy?.includes(z.id);
  const wPierwszej = !!moj?.zawodnicy.includes(z.id);
  const e = (kod: string) => t?.e?.find((w) => w[1] === kod);
  const lata = (sez: number) => `${sez}/${String((sez + 1) % 100).padStart(2, "0")}`;
  const out: EtapSciezki[] = [];
  const kat = kategoriaZawodnika(s, z);
  out.push({ ikona: "⚽", tytul: "Pierwsze treningi", opis: t?.sz ? `${t.sz}${t.m ? ` (${t.m})` : ""}` : "podwórko i orlik", stan: "zrobione" });
  if (t) out.push({ ikona: "🎓", tytul: `Szkolenie w klubie ${z.wychowanek ?? moj?.nazwa ?? ""}`.trim(), opis: `od ${lata(t.s0)} (${t.w0} l.)`, stan: wAkademii ? "teraz" : "zrobione" });
  const kw = e("kw");
  out.push({ ikona: "🎽", tytul: "Kadra wojewódzka", opis: kw ? `powołanie ${kw[2] ?? ""} w sezonie ${lata(kw[0])}` : z.wiek <= 15 ? "selekcja do kadr U-13 – U-15" : "bez powołania — w kadrach U-14 wygrywają często najwcześniej dojrzali", stan: kw ? "zrobione" : z.wiek <= 15 ? "przed" : "pominiete" });
  const jun = z.jun && z.jun.m > 0;
  out.push({ ikona: "🏆", tytul: "Rozgrywki juniorów", opis: jun ? `${z.jun!.kat === "U19" ? "U-19" : "U-17"}: ${odm(z.jun!.m, "mecz", "mecze", "meczów")}, ${odm(z.jun!.g, "gol", "gole", "goli")} w sezonie` : wAkademii ? `${etykietaKategorii(kat)}` : "—", stan: wAkademii ? "teraz" : "zrobione" });
  const um_ = st?.umowy[z.id];
  out.push({ ikona: "✍️", tytul: "Umowa z klubem", opis: um_ ? (um_.typ === "zawodowa" ? `pierwszy kontrakt zawodowy do ${um_.do}` : `umowa szkoleniowa do ${um_.do}`) : z.wiek >= 16 && wAkademii ? "czeka na pierwszy kontrakt" : "—", stan: um_ ? "zrobione" : wAkademii && z.wiek >= 16 ? "teraz" : "przed" });
  if (z.juniorMacierzysty || z.wypozyczenieDo != null) out.push({ ikona: "🧳", tytul: "Wypożyczenie po minuty", opis: k ? `gra w ${k.nazwa}` : "w seniorach niższej ligi", stan: "teraz" });
  if (k?.rezerwaDla) out.push({ ikona: "🅱️", tytul: "Rezerwy", opis: `${k.nazwa} — pomost między juniorami a pierwszą drużyną`, stan: "teraz" });
  const deb = e("deb");
  out.push({ ikona: "🎉", tytul: "Debiut w seniorach", opis: deb ? `${lata(deb[0])}, w wieku ${deb[2]} lat` : z.wiek >= 16 ? "uprawniony do gry w seniorach" : "od 16 lat (15 — wyjątkowo, za zgodą lekarza i rodziców)", stan: deb ? "zrobione" : "przed" });
  const ml = jestMlodziezowcem(z);
  out.push({ ikona: "🧒", tytul: "Młodzieżowiec", opis: ml ? "liczy się do wymogu młodzieżowca — atut przy ustalaniu składu" : "status młodzieżowca już za nim", stan: ml ? (wPierwszej ? "teraz" : "przed") : "zrobione" });
  out.push({ ikona: "⭐", tytul: "Pierwsza drużyna", opis: wPierwszej ? `${odm(z.mecze ?? 0, "mecz", "mecze", "meczów")} w sezonie` : z.klubId && z.klubId !== s.mojKlub && !z.juniorMacierzysty ? `dziś: ${k?.nazwa ?? "inny klub"}` : "cel szkolenia", stan: wPierwszej ? "teraz" : z.klubId && z.klubId !== s.mojKlub && !z.juniorMacierzysty ? "zrobione" : "przed" });
  return out;
}

// ————————————————————————————— karta wychowanka (zbiorczo do UI) —————————————————————————————
export interface KartaWychowanka {
  naglowek: string; status: string[]; bio: WiekBio; kwartal: number; testy: WynikTestu[]; szkola: SzkolaJuniora; rodzina: RodzinaJuniora;
  sciezka: EtapSciezki[]; umowa?: { typ: string; opis: string }; agent?: { kto: string; presja: number; klub?: string };
}
export function kartaWychowanka(s: StanGry, z: Zawodnik, st?: StanAkademii): KartaWychowanka {
  const sm = statusMlodego(s, z);
  const bio = wiekBiologiczny(z);
  const u = st?.umowy[z.id];
  const ag = st?.agenci.find((a) => a.zid === z.id);
  return {
    naglowek: `${imieINazwisko(z)} · rocznik ${sm.rocznik} · ${etykietaKategorii(sm.kategoria)}`,
    status: sm.opis, bio, kwartal: kwartalUrodzenia(s, z), testy: testyMotoryczne(z, normaAkademii(s, z)), szkola: szkolaJuniora(s, z, st), rodzina: rodzinaJuniora(s, z, st),
    sciezka: sciezkaRozwoju(s, z, st),
    umowa: u ? { typ: u.typ, opis: u.typ === "zawodowa" ? `Pierwszy kontrakt zawodowy ${u.od}–${u.do}${u.stypendium ? `, ${u.stypendium.toLocaleString("pl-PL")} zł miesięcznie` : ""}` : `Umowa szkoleniowa z rodzicami ${u.od}–${u.do} (bez wynagrodzenia)` } : undefined,
    agent: ag ? { kto: `${ag.imie} ${ag.nazwisko}`, presja: Math.round(ag.presja), klub: ag.klub ?? (ag.zagr ? `akademia klubu ${ag.zagr}` : undefined) } : undefined,
  };
}

/** Wszyscy wychowankowie klubu gracza w świecie gry (akademia, pierwsza drużyna, wypożyczeni, sprzedani). */
export function wychowankowieKlubu(s: StanGry, k: Klub): Zawodnik[] {
  const nazwa = k.nazwa;
  const out: Zawodnik[] = [];
  for (const z of Object.values(s.zawodnicy)) if (z && (z.wychowanek === nazwa || (z.macierzysty === k.id && z.juniorMacierzysty))) out.push(z);
  return out.sort((a, b) => b.umiej - a.umiej);
}
