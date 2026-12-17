// Generator nazw sponsorów — kompozycyjny (rdzeń z sylab + końcówka + branża wg miejsca umowy), deterministyczny z ziarna,
// nieograniczony. Nazwy nie mogą przypominać prawdziwych firm i marek: każda propozycja przechodzi przez filtr marek
// (całe słowa i rdzenie znanych firm, banków, bukmacherów, producentów strojów, sieci handlowych, mediów, browarów…)
// oraz klubów piłkarskich (Arka, Korona, Piast…). Nie dotyczy lokalnych opisów („Piekarnia Gminna”, „Dotacja — Gmina X”).
import { haszDna, losDna } from "../dna";
import type { SponsorTyp } from "../types";
import { PRODUCENCI } from "../../data/producenciStrojow";

const R1 = ["Bor", "Wel", "Mir", "Dal", "Ster", "Kal", "Rud", "Gaj", "Jar", "Dęb", "Sok", "Kres", "Bron", "Grab", "Jaw", "Lip", "Zor", "Wol", "Brzez", "Ol", "Krzem", "Mszan", "Sad", "Wrzos", "Cis", "Klon", "Jodł", "Buk", "Głaz", "Zdrój", "Brod", "Łęg", "Kamion", "Pias", "Grań", "Strug", "Wid", "Zagaj", "Lesz", "Świer", "Modrz", "Jasion", "Orl", "Turk", "Jez", "Przes", "Wrot", "Nadr", "Podl", "Rokit"];
const R2 = ["", "o", "a", "e", "i", "y"];
const R3 = ["wal", "dex", "mar", "lit", "tech", "vit", "pak", "rol", "tom", "land", "met", "kor", "gal", "form", "flex", "nit", "san", "ros", "ten", "wit", "bis", "kan", "lan", "mex", "trop", "wer"];
const R_SPORT1 = ["Zor", "Vel", "Kar", "Tor", "Bren", "Vir", "Dar", "Mor", "Lun", "Ster", "Gal", "Nor", "Ark", "Rav", "Kest", "Fal", "Sar", "Vik", "Tam", "Rok", "Kel", "Bran"];
const R_SPORT2 = ["via", "ten", "lo", "ix", "ra", "on", "eo", "is", "ko", "ma", "ent", "ova", "ane", "ur"];
const BRANZE = ["Logistyka", "Budownictwo", "Energia", "Okna i Drzwi", "Meble", "Agro", "Serwis", "Instalacje", "Transport", "Development", "Recykling", "Ogrody", "Dachy", "Posadzki", "Elektro", "Chłodnictwo", "Kruszywa", "Druk", "Opakowania", "Stolarka"];

/** Wzorce nazw wg miejsca umowy ({R} = wymyślony rdzeń). */
const WZORCE: Partial<Record<SponsorTyp, string[]>> = {
  napoje: ["Woda {R}", "{R} Napoje", "Soki {R}", "Tłocznia {R}"],
  medyczny: ["Centrum Medyczne {R}", "{R} Rehabilitacja", "Przychodnia {R}", "Gabinety {R}"],
  motoryzacyjny: ["{R} Auto", "Salon {R}", "{R} Opony i Serwis", "Autoserwis {R}"],
  finansowy: ["Kasa {R}", "{R} Leasing", "{R} Finanse", "Faktoring {R}"],
  bukmacher: ["{R} Typy", "Zakłady {R}", "Kupon {R}"],
  medialny: ["Radio {R}", "Portal {R}", "Tygodnik {R}", "Telewizja {R}"],
  akademia: ["Fundacja {R}", "{R} Edukacja", "Szkoła Językowa {R}", "Przedszkole {R}"],
  stadionowy: ["{R} Arena", "{R} Park", "Grupa {R}"],
  przewoznik: ["Przewozy {R}", "Autokary {R}", "{R} Bus", "Biuro Podróży {R}"], // generatorSponsorow
  treningowy: ["{R} Sport", "Hurtownia Sportowa {R}", "Sklep Sportowy {R}"],
};

/** Prawdziwe firmy/marki/kluby, których nazwy (lub rdzenie) nie mogą się pojawić. */
const MARKI = ["adidas", "nike", "puma", "umbro", "macron", "joma", "erima", "kappa", "hummel", "givova", "errea", "jako", "uhlsport", "diadora", "lotto", "reebok", "asics", "castore", "mizuno", "legea", "zina", "select", "mitre", "patrick", "craft",
  "orlen", "lotos", "pko", "pzu", "fortuna", "superbet", "betclic", "totolotek", "lvbet", "etoto", "forbet", "betfan", "fuksiarz", "noblebet", "totalbet", "energa", "enea", "tauron", "budimex", "mlekovita", "żywiec", "tyskie", "lech", "allegro",
  "biedronka", "lidl", "orange", "polsat", "tvn", "kaufland", "auchan", "carrefour", "netto", "żabka", "inpost", "warta", "alior", "mbank", "santander", "pekao", "millennium", "toyota", "kghm", "azoty", "bogdanka", "pgnig", "comarch",
  "asseco", "rossmann", "stokrotka", "lewiatan", "mostostal", "polimex", "ciech", "amica", "wawel", "wedel", "tymbark", "hortex", "kubuś", "maspex", "cisowianka", "muszynianka", "kinga", "grycan", "sokołów", "animex", "indykpol",
  "fakro", "velux", "atlas", "cersanit", "paradyż", "tubądzin", "forte", "agata", "jysk", "castorama", "leroy", "bricoman", "cemex", "górażdże", "lafarge", "kronospan", "egger", "barlinek", "rockwool", "isover", "knauf", "baumit",
  "ceresit", "henkel", "tytan", "selena", "olimp", "activlab", "trec", "outhorn", "martes", "alpinus", "brubeck", "decathlon", "intersport", "tatra", "okocim", "warka", "perła", "tatra", "piast", "arka", "korona", "legia", "wisła", "cracovia",
  "pogoń", "lechia", "śląsk", "zagłębie", "górnik", "jagiellonia", "widzew", "rakow", "raków", "motor", "radomiak", "stal", "ruch", "odra", "polonia", "gwardia", "warta", "zawisza", "olimpia", "unia", "sandecja", "termalica", "bruk-bet",
  "plus", "play", "heyah", "tmobile", "vectra", "upc", "netia", "onet", "interia", "wp", "gazeta", "rmf", "zet", "eska", "radiozet", "tvp", "canal", "eleven", "viaplay", "dino", "polomarket", "eurocash", "makro", "selgros", "kghm",
  "jsw", "pge", "pkp", "lot", "pocztapolska", "orlenpaczka", "dpd", "dhl", "ups", "fedex", "gls", "raben", "fanfan", "sts", "lvbet", "ebet", "betx", "pzbuk", "comeon", "unibet", "bet365", "bwin", "williamhill", "medicover", "luxmed",
  "enelmed", "diagnostyka", "alab", "synevo", "allianz", "generali", "aviva", "ergo", "hestia", "uniqa", "compensa", "link4", "nationale", "credit", "agricole", "getin", "nest", "velo", "bnp", "citi", "ing", "bos", "bph", "idea"];
const ZAKAZANE = new Set(MARKI.map((m) => m.toLowerCase()));

/** Czy nazwa przypomina prawdziwą firmę/markę/klub (całe słowo albo dłuższy rdzeń, ≥5 liter, w środku nazwy). */
export function nazwaPodejrzana(nazwa: string): boolean {
  const n = nazwa.toLowerCase();
  const slowa = n.split(/[^a-ząćęłńóśźż0-9]+/).filter(Boolean);
  if (slowa.some((w) => ZAKAZANE.has(w))) return true;
  const zlaczona = slowa.join("");
  for (const m of ZAKAZANE) if (m.length >= 5 && zlaczona.includes(m)) return true;
  return false;
}

function rdzen(r: () => number, sportowy: boolean): string {
  const w = <T,>(t: T[]) => t[Math.floor(r() * t.length) % t.length];
  if (sportowy) return w(R_SPORT1) + w(R_SPORT2);
  let x = w(R1) + w(R2) + w(R3);
  x = x.replace(/([aeiouyąęó])\1/g, "$1"); // bez podwójnych samogłosek
  return x.charAt(0).toUpperCase() + x.slice(1).toLowerCase();
}

/** Wymyślona nazwa sponsora dla miejsca umowy `typ`. `ziarno` — kontekst (klub, sezon, licznik); `uzyte` — już zajęte nazwy. */
export function nazwaSponsoraGen(typ: SponsorTyp, uzyte: Set<string>, ziarno: string): string {
  for (let proba = 0; proba < 60; proba++) {
    const r = losDna(haszDna(`sponsor|${typ}|${ziarno}|${proba}`));
    let n: string;
    if (typ === "producent") n = rdzen(r, true);
    else {
      const wz = WZORCE[typ];
      const R = rdzen(r, false);
      if (wz && r() < 0.85) n = wz[Math.floor(r() * wz.length) % wz.length].replace("{R}", R);
      else { const v = r(); const b = BRANZE[Math.floor(r() * BRANZE.length) % BRANZE.length]; n = v < 0.4 ? R : v < 0.75 ? `${R} ${b}` : v < 0.9 ? `${b} ${R}` : `Grupa ${R}`; }
    }
    if (!uzyte.has(n) && !nazwaPodejrzana(n)) { uzyte.add(n); return n; }
  }
  const awaryjna = `Partner ${uzyte.size + 1}`; uzyte.add(awaryjna); return awaryjna;
}

/** Paczka P2 (punkt 45): marka strojów z katalogu 100 fikcyjnych producentów (data/producenciStrojow) — deterministycznie z ziarna,
 *  z pominięciem nazw zajętych i podejrzanych (filtr marek). Brak wolnej — null (wtedy generator nazw). */
export function markaStrojowZPuli(uzyte: Set<string>, ziarno: string): string | null {
  const wolne = PRODUCENCI.filter((n) => !uzyte.has(n) && !nazwaPodejrzana(n)); if (!wolne.length) return null;
  const n = wolne[haszDna(`producent|${ziarno}`) % wolne.length]; uzyte.add(n); return n;
}
/** Czy nazwa to marka sprzętu sportowego (katalog producentów albo rdzeń sportowy generatora) — styl tablic na bandach. */
export function nazwaMarkiSportowej(n: string): boolean { return PRODUCENCI.includes(n) || R_SPORT1.some((a) => n.startsWith(a) && R_SPORT2.includes(n.slice(a.length))); }
