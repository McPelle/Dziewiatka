// Ochrona małoletnich przy transferach międzynarodowych — RSTP FIFA art. 19 (stan z lutego 2024, tekst odczytany 9.12.2026
// z wydania udostępnianego przez federację angielską; źródła tylko w kodzie):
//  • ust. 1 — transfer międzynarodowy dopuszczalny dopiero, gdy zawodnik ma ukończone 18 lat;
//  • ust. 2 — pięć wyjątków:
//    a) rodzice przeprowadzają się do kraju nowego klubu z przyczyn niezwiązanych z piłką;
//    b) zawodnik ma 16–18 lat i transfer odbywa się w obrębie UE/EOG (albo między dwiema federacjami tego samego państwa);
//       nowy klub musi zapewnić szkolenie na najwyższym krajowym poziomie, naukę szkolną/zawodową, opiekę (rodzina
//       zastępcza albo internat klubu, mentor) i przedstawić dowody federacji przy rejestracji;
//    c) „50 + 50”: zawodnik mieszka najwyżej 50 km od granicy, klub po drugiej stronie też leży najwyżej 50 km od niej,
//       dom–siedziba klubu najwyżej 100 km; zawodnik dalej mieszka w domu, obie federacje wyrażają wyraźną zgodę;
//    d) uchodźca / osoba wymagająca ochrony, która uciekła bez rodziców (uznany uchodźca — także klub zawodowy;
//       ubiegający się o azyl — tylko klub czysto amatorski do 18 lat);
//    e) wymiana uczniowska bez rodziców — tylko klub czysto amatorski bez powiązań z zawodowym, najwyżej rok;
//  • ust. 3 — te same zasady przy pierwszej rejestracji cudzoziemca, który nie mieszkał w kraju nieprzerwanie 5 lat;
//  • ust. 4–6 — od 10. roku życia każdy taki transfer / pierwszą rejestrację zatwierdza Izba ds. Statusu Zawodników
//    Trybunału Piłkarskiego FIFA (przed wnioskiem o ITC); poniżej 10 lat sprawdza federacja rejestrująca.
// DO POTWIERDZENIA (wariant ostrożny w grze): wyjątek b) dotyczy tylko obywateli UE/EOG — gra stosuje go wyłącznie do nich.
// Wielka Brytania (Anglia, Szkocja, Walia, Irlandia Płn.) od brexitu nie jest w UE/EOG; Szwajcaria nie należy do EOG —
// tekst art. 19 jej nie wymienia, więc gra traktuje ją jak kraj spoza UE/EOG (wariant ostrożny).
// Agenci: kontakt z niepełnoletnim najwcześniej 6 miesięcy przed 15. urodzinami, za zgodą opiekunów (Regulamin Agentów
// Piłkarskich PZPN 2023, art. 7) — zob. generatorRynku/agenciFifa.ts.

/** Państwa UE (27) i EOG (+ Norwegia, Islandia, Liechtenstein) w nazewnictwie gry. */
export const UE_EOG = new Set([
  "Polska", "Niemcy", "Francja", "Hiszpania", "Włochy", "Portugalia", "Holandia", "Belgia", "Luksemburg", "Austria", "Czechy", "Słowacja",
  "Węgry", "Słowenia", "Chorwacja", "Rumunia", "Bułgaria", "Grecja", "Cypr", "Malta", "Irlandia", "Dania", "Szwecja", "Finlandia",
  "Estonia", "Łotwa", "Litwa", "Norwegia", "Islandia", "Liechtenstein",
]);
export const wUeEog = (kraj: string | undefined) => UE_EOG.has(kraj || "Polska");

export type WyjatekArt19 = "pelnoletni" | "ueEog" | "rodzice" | "strefa50" | "uchodzca" | "wymiana";
export const OPIS_WYJATKU: Record<WyjatekArt19, string> = {
  pelnoletni: "zawodnik pełnoletni",
  ueEog: "transfer w Unii Europejskiej (16–17 lat) — klub zapewnia szkołę, internat lub rodzinę zastępczą i opiekuna",
  rodzice: "rodzice przeprowadzają się z przyczyn niezwiązanych z piłką",
  strefa50: "strefa przygraniczna — dom i klub do 50 km od granicy, zawodnik dalej mieszka z rodzicami, zgoda obu federacji",
  uchodzca: "ochrona międzynarodowa — zawodnik bez rodziców uciekł z kraju",
  wymiana: "wymiana uczniowska — najwyżej rok, tylko klub amatorski",
};

export interface SprawaMaloletniego {
  wiek: number;
  obywatelstwa: string[];       // np. ["Polska"] albo ["Polska", "Niemcy"]
  krajZ: string;                // federacja odstępująca
  krajDo: string;               // federacja pozyskująca
  rodzicePrzeprowadzka?: boolean;
  /** strefa przygraniczna: [dom–granica, klub–granica, dom–klub] w km */
  strefa?: [number, number, number];
  zgodaObuFederacji?: boolean;
  uchodzca?: "uznany" | "azyl";
  wymianaSzkolna?: boolean;
  klubAmatorski?: boolean;      // czysto amatorski, bez powiązań z klubem zawodowym
  klubSpelniaObowiazki?: boolean; // wyjątek b) — szkoła, internat, mentor (domyślnie tak — kluby z rynku gry)
}
export interface OcenaArt19 { dozwolony: boolean; wyjatek?: WyjatekArt19; powod: string; zatwierdzenieFifa: boolean; tylkoAmatorski?: boolean }

/** Czy transfer międzynarodowy (albo pierwsza rejestracja cudzoziemca) jest dopuszczalny — art. 19 RSTP. */
export function ocenaArt19(p: SprawaMaloletniego): OcenaArt19 {
  const krajowy = p.krajZ === p.krajDo;
  if (krajowy) return { dozwolony: true, powod: "transfer krajowy — przepis o transferach małoletnich nie dotyczy", zatwierdzenieFifa: false };
  if (p.wiek >= 18) return { dozwolony: true, wyjatek: "pelnoletni", powod: OPIS_WYJATKU.pelnoletni, zatwierdzenieFifa: false };
  const fifa = p.wiek >= 10; // ust. 4: od 10 lat zgoda Izby ds. Statusu Zawodników
  if (p.rodzicePrzeprowadzka) return { dozwolony: true, wyjatek: "rodzice", powod: OPIS_WYJATKU.rodzice, zatwierdzenieFifa: fifa };
  if (p.wiek >= 16 && wUeEog(p.krajZ) && wUeEog(p.krajDo) && p.obywatelstwa.some((k) => wUeEog(k)) && p.klubSpelniaObowiazki !== false)
    return { dozwolony: true, wyjatek: "ueEog", powod: OPIS_WYJATKU.ueEog, zatwierdzenieFifa: fifa };
  if (p.strefa && p.strefa[0] <= 50 && p.strefa[1] <= 50 && p.strefa[2] <= 100 && p.zgodaObuFederacji)
    return { dozwolony: true, wyjatek: "strefa50", powod: OPIS_WYJATKU.strefa50, zatwierdzenieFifa: fifa };
  if (p.uchodzca === "uznany") return { dozwolony: true, wyjatek: "uchodzca", powod: OPIS_WYJATKU.uchodzca, zatwierdzenieFifa: fifa };
  if (p.uchodzca === "azyl" && p.klubAmatorski) return { dozwolony: true, wyjatek: "uchodzca", powod: `${OPIS_WYJATKU.uchodzca} (do 18 lat tylko klub amatorski)`, zatwierdzenieFifa: fifa, tylkoAmatorski: true };
  if (p.wymianaSzkolna && p.klubAmatorski) return { dozwolony: true, wyjatek: "wymiana", powod: OPIS_WYJATKU.wymiana, zatwierdzenieFifa: fifa, tylkoAmatorski: true };
  const powod = p.wiek < 16 ? "przed 16. urodzinami transfer za granicę jest możliwy tylko z rodzicami albo w strefie przygranicznej"
    : !wUeEog(p.krajDo) || !wUeEog(p.krajZ) ? "16–17 lat: tylko w obrębie Unii Europejskiej i EOG — ten kierunek jest poza nimi"
    : !p.obywatelstwa.some((k) => wUeEog(k)) ? "16–17 lat: wyjątek unijny dotyczy obywateli UE/EOG"
    : "klub nie zapewnia szkoły i opieki wymaganej przy transferze niepełnoletniego";
  return { dozwolony: false, powod, zatwierdzenieFifa: fifa };
}

/** Obywatelstwa zawodnika gry (kraj + ewentualne drugie). */
export const obywatelstwaZawodnika = (z: { kraj?: string; obywatelstwo2?: string }): string[] => [z.kraj || "Polska", ...(z.obywatelstwo2 ? [z.obywatelstwo2] : [])];

/** Skrót dla rynku: czy zawodnik klubu polskiego może wyjechać do kraju `krajDo` (bez wyjątków rodzinnych/przygranicznych). */
export function mozeWyjechac(z: { wiek: number; kraj?: string; obywatelstwo2?: string }, krajDo: string): OcenaArt19 {
  return ocenaArt19({ wiek: z.wiek, obywatelstwa: obywatelstwaZawodnika(z), krajZ: "Polska", krajDo });
}

/** Dopisek do komunikatu o transferze niepełnoletniego (UI, bez numerów przepisów). */
export function notaMaloletniego(z: { wiek: number }, o: OcenaArt19): string {
  if (z.wiek >= 18 || !o.dozwolony || !o.wyjatek || o.wyjatek === "pelnoletni") return "";
  return ` To transfer niepełnoletniego (${z.wiek} l.): ${o.powod}; zgodę wydaje FIFA przed wysłaniem certyfikatu transferowego.`;
}

// ——— strefa przygraniczna: miasta klubów przy granicy (km do granicy, kraj sąsiada, miasto po drugiej stronie) ———
// Odległości przybliżone (MODEL — wartości orientacyjne z mapy), dobór przykładów: miasta graniczne i ich bliźniacze ośrodki.
export const MIASTA_PRZYGRANICZNE: Record<string, [number, string, string]> = {
  Cieszyn: [1, "Czechy", "Czeskiego Cieszyna"], Zgorzelec: [1, "Niemcy", "Görlitz"], Słubice: [1, "Niemcy", "Frankfurtu nad Odrą"],
  Gubin: [1, "Niemcy", "Guben"], "Kostrzyn nad Odrą": [2, "Niemcy", "Küstrina-Kietz"], Świnoujście: [3, "Niemcy", "Heringsdorfu"],
  "Kudowa-Zdrój": [2, "Czechy", "Náchodu"], Głuchołazy: [2, "Czechy", "Mikulovic"], Racibórz: [10, "Czechy", "Opawy"],
  "Jastrzębie-Zdrój": [8, "Czechy", "Karwiny"], Wodzisław: [9, "Czechy", "Bogumina"], "Wodzisław Śląski": [9, "Czechy", "Bogumina"],
  Bogatynia: [2, "Czechy", "Frydlantu"], "Szklarska Poręba": [3, "Czechy", "Harrachova"], "Jelenia Góra": [30, "Czechy", "Harrachova"],
  Zakopane: [8, "Słowacja", "Trsteny"], "Nowy Targ": [15, "Słowacja", "Trsteny"], Sejny: [10, "Litwa", "Łoździej"], Suwałki: [25, "Litwa", "Mariampola"],
  Przemyśl: [12, "Ukraina", "Mościsk"], Hrubieszów: [5, "Ukraina", "Włodzimierza"], Chełm: [25, "Ukraina", "Kowla"],
  Krosno: [30, "Słowacja", "Svidníka"], Sanok: [35, "Słowacja", "Medzilaborców"], "Ustrzyki Dolne": [8, "Ukraina", "Chyrowa"],
  Gryfino: [10, "Niemcy", "Gartz"], Szczecin: [12, "Niemcy", "Pasewalku"], Police: [15, "Niemcy", "Pasewalku"],
  Żary: [30, "Niemcy", "Forst"], Lubsko: [15, "Niemcy", "Forst"], Kłodzko: [25, "Czechy", "Náchodu"], Nysa: [20, "Czechy", "Jesionika"],
  Prudnik: [3, "Czechy", "Krnova"], Głubczyce: [5, "Czechy", "Krnova"], Ustroń: [12, "Czechy", "Trzyńca"], Wisła: [10, "Czechy", "Trzyńca"],
};
