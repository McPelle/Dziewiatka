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
const BRANZE_DUZE = [
  "deweloper", "producent okien", "sieć hurtowni budowlanych", "producent mebli", "firma logistyczna", "producent żywności",
  "zakłady mięsne", "producent opakowań", "firma energetyczna", "sieć stacji paliw", "producent maszyn rolniczych", "bank spółdzielczy",
  "operator telekomunikacyjny", "producent napojów", "sieć marketów", "producent stali", "firma informatyczna", "producent kosmetyków",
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

/** Większa firma regionalna/krajowa (wymyślona marka) — sponsor strategiczny klubów centralnych. */
export function firmaDuza(...klucz: (string | number)[]): Firma {
  const los = new Los("firma-duza", ...klucz);
  const rdzen = los.z(RDZENIE) + los.z(KONCOWKI.filter((k) => !k.includes("-")));
  const forma = los.z(FORMY_DUZE);
  const nazwa = forma === "Grupa" || forma === "Holding" ? `${forma} ${rdzen}` : `${rdzen} ${forma}`;
  return { nazwa, branza: los.z(BRANZE_DUZE) };
}
