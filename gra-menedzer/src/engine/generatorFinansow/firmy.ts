// Wymyślone firmy-sponsorzy (kompozycyjnie: branża × rdzeń × forma prawna) — żadnych prawdziwych marek.
// Deterministycznie z ziarna (klub, slot umowy, „epoka” umowy) — ta sama firma przez cały okres kontraktu (2–4 sezony),
// potem w slocie pojawia się nowy partner.
import { Los } from "../generatorSwiata/los";

const RDZENIE = [
  "Kal", "Wod", "Drew", "Kam", "Bud", "Ter", "Mar", "Lan", "Rol", "Sad", "Mlek", "Kur", "Ziem", "Bor", "Gaj", "Tar", "Stal", "Elek",
  "Hyd", "Pias", "Wiśl", "Odr", "Bug", "San", "Narw", "Warm", "Gór", "Dol", "Łęg", "Pol", "Las", "Łan", "Zboż", "Miod", "Brzoz",
  "Jod", "Cis", "Klon", "Dęb", "Kos", "Sok", "Rys", "Wilk", "Orl", "Żur", "Krem", "Glin", "Wap", "Węgl", "Opał",
];
const KONCOWKI = ["ex", "mar", "pol", "bud", "tex", "met", "kom", "trans", "rol", "an", "ax", "on", "ik", "ia", "ex-Bis", "lux", "ster", "plast", "chem", "san"];
const FORMY_DUZE = ["S.A.", "sp. z o.o.", "Grupa", "Holding"];
const FORMY_MALE = ["sp. z o.o.", "s.c.", "sp.j.", "", "", ""];

/** Branże lokalnych firm (prosty opis działalności + typowa nazwa). */
const BRANZE_LOKALNE: readonly { branza: string; wzory: readonly string[] }[] = [
  { branza: "piekarnia", wzory: ["Piekarnia „{N}”", "Piekarnia i Cukiernia {Nazwisko}"] },
  { branza: "transport", wzory: ["Usługi Transportowe {Nazwisko}", "{R}-Trans {forma}", "Przewóz Osób „{N}”"] },
  { branza: "stolarstwo", wzory: ["Zakład Stolarski „{R}-{K2}”", "Meble {Nazwisko}"] },
  { branza: "budowlanka", wzory: ["Firma Budowlana „{R}bud”", "{Nazwisko} Budownictwo {forma}", "Usługi Remontowo-Budowlane {Nazwisko}"] },
  { branza: "motoryzacja", wzory: ["Auto-Serwis „{N}”", "Stacja Kontroli Pojazdów {Nazwisko}", "Wulkanizacja „{N}”"] },
  { branza: "rolnictwo", wzory: ["Gospodarstwo Ogrodnicze {Nazwisko}", "Ferma Drobiu „{N}”", "Agro-{R}{K} {forma}", "Skup Zbóż „{N}”"] },
  { branza: "handel", wzory: ["Market „{N}”", "Hurtownia {R}{K}", "Sklep Wielobranżowy „{N}”", "Delikatesy „{N}”"] },
  { branza: "gastronomia", wzory: ["Pizzeria „{N}”", "Restauracja „{N}”", "Karczma „{N}”", "Bar „{N}”"] },
  { branza: "usługi", wzory: ["Biuro Rachunkowe {Nazwisko}", "Kancelaria Ubezpieczeniowa „{N}”", "Zakład Pogrzebowy „{N}”", "Studio Fryzjerskie „{N}”"] },
  { branza: "instalacje", wzory: ["Instalacje Sanitarne {Nazwisko}", "Elektro-{R}{K} {forma}", "Fotowoltaika „{R}{K}”"] },
  { branza: "kamieniarstwo", wzory: ["Kamieniarstwo {Nazwisko}", "Skład Opału „{N}”", "Żwirownia „{N}”"] },
  { branza: "zdrowie", wzory: ["Apteka „{N}”", "Gabinet Rehabilitacji „{N}”", "Przychodnia „{N}”"] },
];
const NAZWY_WLASNE = [
  "Złoty Kłos", "Pod Lipą", "Kłosek", "Promyk", "Jutrzenka", "Pod Dębem", "Na Rogu", "Sąsiad", "Nadzieja", "Familia", "Rodzinna",
  "Zielony Gaj", "Pod Kasztanem", "Słoneczko", "Wiarus", "Kmicic", "Bystrzak", "Zorza", "Polana", "Stokrotka", "Bratek", "Jaskółka",
  "Pod Wierzbą", "Dobry Smak", "Złota Rybka", "Kogucik", "Mazurek", "Krakowiak", "Iskra", "Tęcza", "Pszczółka", "Na Skarpie",
];
const NAZWISKA_FIRM = [
  "Nowak", "Wójcik", "Kowalczyk", "Mazur", "Krawczyk", "Kaczmarek", "Pawlak", "Michalak", "Sikora", "Baran", "Duda", "Wróbel",
  "Szewczyk", "Dudek", "Walczak", "Stępień", "Górecki", "Pietrzak", "Wieczorek", "Jabłoński", "Król", "Majewski", "Olszewski",
  "Jaworski", "Malinowski", "Adamczyk", "Dziedzic", "Kubiak", "Sowa", "Czarnecki", "Nowicki", "Zając", "Lis", "Wilczek",
];

export interface Firma { nazwa: string; branza: string }

const wypelnij = (los: Los, wzor: string): string => {
  const R = los.z(RDZENIE);
  return wzor
    .replace("{N}", los.z(NAZWY_WLASNE))
    .replace("{Nazwisko}", los.z(NAZWISKA_FIRM))
    .replace("{R}", R).replace("{K}", los.z(KONCOWKI)).replace("{K2}", los.z(["Mar", "Pol", "Drew", "Bis", "Lux"]))
    .replace("{forma}", los.z(FORMY_MALE)).replace(/\s+/g, " ").trim();
};

/** Firma lokalna (piekarnia, transport, warsztat…) — sponsorzy klubów amatorskich i drobni partnerzy wyższych lig. */
export function firmaLokalna(...klucz: (string | number)[]): Firma {
  const los = new Los("firma-lok", ...klucz);
  const b = los.z(BRANZE_LOKALNE);
  return { nazwa: wypelnij(los, los.z(b.wzory)), branza: b.branza };
}

/** Branże dużych sponsorów: rdzenie i końcówki pasujące do branży (nazwa ma „brzmieć” jak firma z tej branży). */
const BRANZE_DUZE_RDZ: readonly { branza: string; r: readonly string[]; k: readonly string[] }[] = [
  { branza: "deweloper", r: ["Dom", "Osiedl", "Archi", "Kamien", "Mur"], k: ["bud", "invest", "dom", "park"] },
  { branza: "producent okien i drzwi", r: ["Okn", "Szyb", "Fasad", "Prog"], k: ["plast", "tech", "pol", "lux"] },
  { branza: "firma logistyczna", r: ["Spedi", "Kargo", "Ład", "Tranz"], k: ["log", "trans", "pol", "ex"] },
  { branza: "producent żywności", r: ["Sad", "Zboż", "Miod", "Smak", "Kłos"], k: ["pol", "mar", "ex", "ia"] },
  { branza: "firma energetyczna", r: ["Ener", "Volt", "Słon", "Hydro", "Prąd"], k: ["gia", "tech", "pol", "ex"] },
  { branza: "producent maszyn rolniczych", r: ["Agro", "Pług", "Bron", "Siew"], k: ["mech", "tech", "pol", "met"] },
  { branza: "operator telekomunikacyjny", r: ["Fal", "Sygn", "Zasięg", "Łącz"], k: ["net", "link", "kom", "fon"] },
  { branza: "producent wody i napojów", r: ["Źródl", "Zdrój", "Kropl", "Rosa"], k: ["vita", "an", "ia", "ex"] },
  { branza: "firma informatyczna", r: ["Algo", "Kod", "Bajt", "Pikse"], k: ["soft", "sys", "tech", "logic"] },
  { branza: "producent mebli", r: ["Mebl", "Dęb", "Jod", "Sosn"], k: ["form", "lux", "mar", "pol"] },
  { branza: "huta i przetwórstwo stali", r: ["Kuź", "Wal", "Odlew", "Hart"], k: ["met", "stal", "pol", "ex"] },
  { branza: "producent opakowań", r: ["Pak", "Karton", "Foli"], k: ["pak", "plast", "pol", "ex"] },
  { branza: "sieć hurtowni budowlanych", r: ["Cegł", "Bet", "Pustak", "Dach"], k: ["bud", "mat", "pol", "skład"] },
  { branza: "producent kosmetyków", r: ["Lili", "Kwiat", "Ziel", "Rumian"], k: ["cos", "ia", "an", "lux"] },
];
/** Prawdziwe marki, z którymi wygenerowana nazwa nie może się pokryć (odrzucamy i losujemy dalej). */
const ZAKAZANE = /orlen|lotos|netia|telekom|polsat|biedronk|lidl|żabk|fortuna|betclic|superbet|enea|energa|tauron|pge|kghm|comarch|asseco|budimex|mlekpol|hortex|tymbark|wedel|atlas|drutex|oknoplast|fakro|selena|kross|cersanit|grupa azoty|amica|inpost|allegro|pzu|warta|plus|play/i;

/** Większa firma regionalna/krajowa (wymyślona marka, nazwa zgodna z branżą) — sponsor strategiczny klubów centralnych. */
export function firmaDuza(...klucz: (string | number)[]): Firma {
  const los = new Los("firma-duza", ...klucz);
  for (let proba = 0; ; proba++) {
    const b = los.z(BRANZE_DUZE_RDZ);
    const rdzen = los.z(b.r) + los.z(b.k);
    const forma = los.z(FORMY_DUZE);
    const nazwa = forma === "Grupa" || forma === "Holding" ? `${forma} ${rdzen}` : `${rdzen} ${forma}`;
    if (!ZAKAZANE.test(nazwa) || proba > 8) return { nazwa, branza: b.branza };
  }
}

/** Partner o określonej roli w klubie centralnym (techniczny = marka sprzętu, medyczny = sieć klinik, …). */
export function firmaRoli(rola: string, ...klucz: (string | number)[]): Firma {
  const los = new Los("firma-rola", rola, ...klucz);
  const R = los.z(RDZENIE);
  if (rola === "partner techniczny") return { nazwa: los.z(["Kolos", "Vigor", "Atleta", "Orkan", "Kondor", "Tarcza", "Grom", "Impuls"]) + los.z(["", " Sport", " Pro", " Team"]), branza: "producent odzieży sportowej" };
  if (rola === "partner medyczny") return { nazwa: `${los.z(["Centrum Medyczne", "Klinika", "Sieć Przychodni"])} „${los.z(["Ortomed", "Sanus", "Vitalis", "Kinezis", "Medikor", "Arteria"])}”`, branza: "ochrona zdrowia" };
  if (rola === "dostawca") return { nazwa: `${R}${los.z(["catering", "gastro", "food"])} ${los.z(FORMY_MALE.filter(Boolean))}`.trim(), branza: "catering" };
  return firmaDuza(rola, ...klucz);
}
