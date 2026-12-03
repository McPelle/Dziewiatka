// Relacje i konflikty w klubie: każda para ludzi ma stosunek (−100…100) wynikający z charakterów (DNA), naturalnych
// napięć między funkcjami (skarbnik ↔ prezes o wydatki, gospodarz ↔ trener o murawę…) i wspólnej historii
// (szwagrowie, sąsiedzi, razem grali w drużynie). Wydarzenia i decyzje gracza przesuwają relacje (stan: s.zycieKlubu.relacje).
import { haszDna } from "../dna";
import { Los } from "../generatorSwiata/los";
import type { OsobaKlubu, RelacjaOsob, RolaZycia, StanZyciaKlubu, TypRelacji } from "./typy";

export const kluczPary = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Naturalne napięcia między funkcjami (+ = współpraca, − = tarcia) i ich powody. */
const NAPIECIA: [RolaZycia, RolaZycia, number, string[]][] = [
  ["prezes", "skarbnik", -16, ["spór o wydatki — {b} pilnuje każdej złotówki, a {a} obiecuje, że „jakoś się znajdzie”", "{b} nie chce podpisać faktury, którą {a} zamówił bez uchwały zarządu", "o pieniądze na premie — {b} mówi, że kasa świeci pustkami"]],
  ["gospodarz", "trener", -14, ["o treningi na głównej płycie przy mokrej murawie", "{a} nie daje kluczy do szatni przed 17:00", "o to, kto ma rozstawiać bramki na trening"]],
  ["gospodarz", "kierownik", -6, ["kto ma posprzątać szatnię gości po meczu", "o pranie i suszenie strojów w kotłowni"]],
  ["kierownik", "sekretarz", -8, ["o papiery do ZPN — każde zgłoszenie „ktoś inny miał wysłać”", "kto zapomniał o badaniach lekarskich juniorów"]],
  ["prezes", "wiceprezes", -6, ["ciche rywalizowanie o to, kto będzie prezesem po następnych wyborach", "o kierunek klubu: stawiać na swoich czy brać zawodników z miasta"]],
  ["prezes", "wlasciciel", -8, ["kto naprawdę rządzi klubem — prezes czy pieniądze właściciela", "o tempo budowy kadry"]],
  ["dyrektorSportowy", "trener", -10, ["o transfery — {a} sprowadza, {b} nie widzi miejsca w składzie", "o to, kto decyduje o kontraktach"]],
  ["rzecznik", "prezes", -5, ["o wpisy w sieci — {b} chciałby czytać tylko dobre wiadomości", "o wywiady udzielane „od siebie”"]],
  ["stroje", "kierownik", 10, ["razem pilnują sprzętu od lat — komplet zawsze w torbie", "dogadują się bez słów"]],
  ["gospodarz", "linie", 14, ["razem przygotowują boisko w sobotę rano", "dzielą jedną kanciapę z narzędziami"]],
  ["kierownik", "trener", 8, ["prawa ręka trenera w sprawach organizacyjnych"]],
  ["skarbnik", "sekretarz", 6, ["prowadzą razem biuro w dawnej świetlicy", "razem rozliczają dotację z gminy"]],
  ["dzialacz", "dzialacz", 0, ["stary spór o to, kto zawalił zgłoszenie drużyny lata temu", "kłócą się o każdy mecz, ale bez siebie nie wytrzymają"]],
  ["bufet", "gospodarz", 6, ["kawa z bufetu dla gospodarza zawsze „na kreskę”"]],
  ["dyrektorAkademii", "trener", -4, ["o promowanie juniorów do pierwszej drużyny", "o boisko w godzinach treningów młodzieży"]],
  ["trenerMlodziezy", "gospodarz", -6, ["o dzieci, które po treningu zostawiają bałagan w szatni"]],
  ["fizjo", "trener", -3, ["o obciążenia po kontuzjach — {a} hamuje powroty"]],
];
/** Wspólna historia (losowana dla części par) — powody przyjaźni lub chłodu „z życia”. */
const HISTORIA_PLUS = ["znają się od podstawówki", "razem grali w drużynie seniorów", "są szwagrami", "sąsiedzi z jednej ulicy", "jeżdżą razem na ryby", "razem budowali klubową wiatę", "chrzestny dziecka drugiej osoby", "razem zakładali drużynę oldbojów", "wspólnie prowadzą zbiórki na sprzęt"];
const HISTORIA_MINUS = ["poróżnili się przy podziale działek pod budowę", "nie zapomnieli sobie dawnych wyborów w klubie", "pokłócili się o czerwoną kartkę syna", "konkurują ze sobą w biznesie", "spór o miedzę sprzed lat", "ktoś komuś nie oddał pożyczonej przyczepy", "dawny konflikt w radzie gminy"];

function typ(w: number): TypRelacji { return w >= 45 ? "przyjazn" : w >= 15 ? "wspolpraca" : w > -15 ? "neutralna" : w > -40 ? "chlod" : "konflikt"; }
export const NAZWA_RELACJI: Record<TypRelacji, string> = { przyjazn: "przyjaźń", wspolpraca: "dobra współpraca", neutralna: "poprawne stosunki", chlod: "chłodno", konflikt: "konflikt" };

/** Relacja dwóch osób (bazowa z charakterów i ról + przesunięcia ze stanu). */
export function relacjaOsob(a: OsobaKlubu, b: OsobaKlubu, st?: StanZyciaKlubu | null): RelacjaOsob {
  const los = new Los("relacja", kluczPary(a.id, b.id));
  const ca = a.charakter, cb = b.charakter;
  let w = 8;
  w += (ca.ugodowosc + cb.ugodowosc - 1) * 30;                // ugodowi dogadują się z każdym
  w -= Math.abs(ca.temperament - cb.temperament) * 14;        // różne temperamenty
  w -= Math.max(0, ca.temperament + cb.temperament - 1.2) * 40; // dwóch „wybuchowych” = iskry
  w += (1 - Math.abs(ca.humor - cb.humor)) * 6;
  w -= Math.abs(ca.skrupulatnosc - cb.skrupulatnosc) * 10;
  let powod = "";
  const nap = NAPIECIA.find(([x, y]) => (x === a.rola && y === b.rola) || (x === b.rola && y === a.rola));
  if (nap) {
    w += nap[2];
    const [pa, pb] = nap[0] === a.rola ? [a, b] : [b, a];
    powod = los.z(nap[3]).replace("{a}", pa.potocznie).replace("{b}", pb.potocznie);
  }
  if (los.szansa(0.22)) { w += 22; if (!powod || w > 20) powod = los.z(HISTORIA_PLUS); }
  else if (los.szansa(0.12)) { w -= 26; if (!powod || w < -10) powod = los.z(HISTORIA_MINUS); }
  w += (los.f() - 0.5) * 24;
  w += st?.relacje[kluczPary(a.id, b.id)] ?? 0;
  w = Math.max(-100, Math.min(100, Math.round(w)));
  const t = typ(w);
  if (!powod) powod = t === "przyjazn" ? los.z(["nadają na tych samych falach", "po meczu zawsze razem przy grillu", "ufają sobie bez umów i podpisów"])
    : t === "wspolpraca" ? los.z(["dobrze się uzupełniają", "zawsze mogą na siebie liczyć przy organizacji meczu", "rzadko się kłócą"])
    : t === "neutralna" ? los.z(["mijają się na obiekcie", "rozmawiają głównie o sprawach klubu", "różnie bywa"])
    : t === "chlod" ? los.z(["różnica charakterów — jedno lubi porządek, drugie improwizację", "drobne urazy narosłe przez lata", "nie przepadają za sobą"])
    : los.z(["iskrzy przy każdym zebraniu zarządu", "potrafią się pokłócić o kolor pachołków", "nie podają sobie ręki od ostatniego walnego"]);
  return { a: a.id, b: b.id, wartosc: w, typ: t, powod };
}

/** Osoby, między którymi relacje mają znaczenie (bez wolontariuszy i sztabu specjalistów w dużych klubach). */
export function rdzen(osoby: OsobaKlubu[]): OsobaKlubu[] {
  return osoby.filter((o) => o.grupa !== "wolontariusze" && !["analityk", "skaut", "kondycja", "masazysta", "kitman", "ksiegowa", "bezpieczenstwo"].includes(o.rola)).slice(0, 18);
}

/** Wszystkie relacje w rdzeniu klubu (posortowane od najsilniejszych emocji). */
export function relacjeKlubu(osoby: OsobaKlubu[], st?: StanZyciaKlubu | null): RelacjaOsob[] {
  const r = rdzen(osoby); const out: RelacjaOsob[] = [];
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) out.push(relacjaOsob(r[i], r[j], st));
  return out.sort((x, y) => Math.abs(y.wartosc) - Math.abs(x.wartosc));
}

/** Stosunek osoby do trenera (gracza) — z charakteru + skutków decyzji (stan.sympatia). 0–100. */
export function sympatiaDoTrenera(o: OsobaKlubu, st?: StanZyciaKlubu | null): number {
  const h = (haszDna(`sympatia:${o.id}`) % 21) - 10;
  const baza = 52 + (o.charakter.ugodowosc - 0.5) * 24 + (o.charakter.lojalnosc - 0.5) * 10 + h;
  return Math.max(0, Math.min(100, Math.round(baza + (st?.sympatia[o.id] ?? 0))));
}

/** Najostrzejszy konflikt w klubie (do spraw dnia i decyzji). */
export function najostrzejszyKonflikt(osoby: OsobaKlubu[], st?: StanZyciaKlubu | null): RelacjaOsob | undefined {
  return relacjeKlubu(osoby, st).filter((r) => r.wartosc < -15).sort((a, b) => a.wartosc - b.wartosc)[0];
}

/** Atmosfera w klubie 0–100 (średnia relacji rdzenia + nastrój ze stanu). */
export function atmosfera(osoby: OsobaKlubu[], st?: StanZyciaKlubu | null): number {
  const rel = relacjeKlubu(osoby, st);
  const sr = rel.length ? rel.reduce((a, r) => a + r.wartosc, 0) / rel.length : 0;
  const n = st?.nastroj ?? 60;
  return Math.max(0, Math.min(100, Math.round(50 + sr * 0.6 + (n - 60) * 0.6)));
}
