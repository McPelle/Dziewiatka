// OP1 / OD51 (2.4.0): WIELKA SCENA oprawy — jeden obraz złożony z wielu różnych postaci na wspólnym tle, dobrany do okazji (derby, kosa, zgoda, puchar, finał, awans, jubileusz, pożegnanie…).
// WZÓR (odczyt 31.12.2026): legionisci.com/news/70545 „Oprawy kibiców na meczach Lecha z Legią” — wielkie malowane postacie na całą sektorówkę, dwa pola barw, hasło na osobnym pasie pod obrazem,
// płótno z zasłużonymi graczami; gol24.pl (Lech, 2025) — „Wiara Lecha” z dwiema postaciami, po płótnie race. Obsada, ustawienia i dobór do okazji — MODEL (własne postacie, bez wizerunków prawdziwych osób).
// Czysty TS: dane zapisuje projekt (render.scena.wielka), rysuje ui/three/zasoby/malowanaGromada.
import type { Los } from "./los";
import type { Okazja, TypOkazji } from "./typy";
import type { TozsamoscKlubu } from "./tozsamosc";

/** Kto stoi w scenie. Każda osoba ma inny strój, nakrycie głowy i rekwizyt. */
export const OBSADA = ["kibic", "kibicka", "dziadek", "dziecko", "bebniarz", "prowadzacy", "chorazy", "trebacz", "pilkarz", "bramkarz", "kapitan", "trener", "malarz", "tata", "babcia", "podroznik", "piekarz", "listonosz", "student", "muzyk",
  "rycerz", "krol", "gornik", "hutnik", "marynarz", "rybak", "kolejarz", "goral", "krakowiak", "wlokniarka", "lotnik", "lesnik", "rolnik", "ulan", "stoczniowiec", "pszczelarz", "winiarz", "mechanik"] as const;
export type Kto = (typeof OBSADA)[number];
const OGOLNI: Kto[] = ["kibic", "kibicka", "dziadek", "dziecko", "bebniarz", "prowadzacy", "chorazy", "trebacz", "tata", "babcia", "malarz", "podroznik", "piekarz", "listonosz", "student", "muzyk"];
const BOISKO: Kto[] = ["pilkarz", "bramkarz", "kapitan", "trener"];
/** Postacie z nazwy klubu, miasta i regionu. */
const Z_MOTYWU: [RegExp, Kto[]][] = [[/górni|szyb|kopaln|hałd|kilof/i, ["gornik"]], [/hut|stal|piec|zębat/i, ["hutnik", "mechanik"]], [/lokomot|kolej|parow/i, ["kolejarz"]], [/żagl|statk|okręt|kotw|port|Neptun|Fregat|morsk|bałtyc/i, ["marynarz", "stoczniowiec"]], [/śledz|jezior|ryb/i, ["rybak", "marynarz"]], [/Tatr|beskid|Bieszczad|Karkonosz|gór(y|ski)/i, ["goral"]], [/Lajkonik|krakow|smok/i, ["krakowiak"]],
  [/szpul|włókien|fabrycz/i, ["wlokniarka", "mechanik"]], [/samolot|śmigł|lotni/i, ["lotnik"]], [/puszcz|las|bor(y|ów)|żubr|jele|niedźw/i, ["lesnik"]], [/pol(a|e)\b|kłos/i, ["rolnik"]], [/zam(e|k)|mur|rycer|kolebk|gryf|lew/i, ["rycerz", "krol"]], [/koron|orz(e|ł)/i, ["krol", "rycerz"]], [/jeźdz|pogoń|ułan/i, ["ulan"]], [/dźwig|stocz/i, ["stoczniowiec"]], [/pszcz|ul\b/i, ["pszczelarz"]], [/wino|Bachus/i, ["winiarz"]], [/miedz|kamienioł|narzędz|warszt|rafiner/i, ["mechanik"]]];

/** Ustawienie postaci na płachcie. */
export const USTAWIENIA = ["wokol", "pochod", "piramida", "mur", "schody", "dwa-obozy", "powitanie", "pokolenia", "pozegnanie", "puchar", "przeciaganie", "olbrzym", "widok-na-boisko", "warsztat", "brama", "orkiestra"] as const;
export type Ustawienie = (typeof USTAWIENIA)[number];
export const TLA_SCENY = ["promienie", "miasto", "stadion", "gory", "morze", "las", "fabryka", "dwa-pola", "noc", "chmury", "mury", "pola"] as const;
export type TloSceny = (typeof TLA_SCENY)[number];
export interface OsobaSceny { kto: Kto; /** 0–7: ułożenie rąk */ poza: number; /** barwy rywala albo przyjaciela (zgoda, derby) */ obcy?: boolean }
export interface WielkaScena { u: Ustawienie; tlo: TloSceny; obsada: OsobaSceny[]; /** 0–5: światło i kolejność barw */ swiatlo: number; /** miejsce hasła */ napis: "dol" | "gora" | "wstega"; /** numer na plecach (pożegnanie) albo liczba (jubileusz) */ liczba?: string; /** barwy drugiego klubu */ obce?: [string, string]; ziarno: number }

const NA_OKAZJE: Partial<Record<TypOkazji, Ustawienie[]>> = {
  derby: ["dwa-obozy", "przeciaganie", "mur", "olbrzym", "brama"], zgoda: ["powitanie"], puchar: ["puchar", "piramida", "schody", "wokol"], jubileusz: ["pokolenia", "warsztat", "wokol", "orkiestra"], pozegnanie_legendy: ["pozegnanie"],
  awans: ["schody", "piramida"], mistrzostwo: ["puchar", "piramida", "orkiestra"], utrzymanie: ["mur"], start_sezonu: ["pochod", "brama", "warsztat", "widok-na-boisko", "orkiestra"], koniec_sezonu: ["widok-na-boisko", "orkiestra", "pochod"], wielki_mecz: ["olbrzym", "brama", "mur", "wokol"],
  prezentacja: ["wokol", "pochod", "mur", "olbrzym", "widok-na-boisko", "warsztat", "brama", "orkiestra", "schody"],
};
/** Ustawienia dopasowane do okazji (finał: puchar w środku). */
export const ustawieniaOkazji = (ok: Pick<Okazja, "typ" | "opis">): Ustawienie[] => (/^finał/i.test(ok.opis) ? ["puchar", "piramida"] : NA_OKAZJE[ok.typ] ?? NA_OKAZJE.prezentacja!);
/** Ile osób mieści ustawienie: [najmniej, najwięcej]. */
export const ILE_OSOB: Record<Ustawienie, [number, number]> = { wokol: [6, 9], pochod: [7, 10], piramida: [6, 9], mur: [7, 10], schody: [6, 8], "dwa-obozy": [8, 10], powitanie: [6, 8], pokolenia: [6, 9], pozegnanie: [6, 9], puchar: [6, 9], przeciaganie: [8, 10], olbrzym: [5, 8], "widok-na-boisko": [6, 9], warsztat: [5, 7], brama: [6, 8], orkiestra: [6, 9] };

/** Postacie pasujące do klubu, miasta i regionu. */
export function postacieKlubu(tz: Pick<TozsamoscKlubu, "motywy" | "K">): Kto[] {
  const o = new Set<Kto>(); for (const m of tz.motywy) for (const [r, l] of Z_MOTYWU) if (r.test(m.opis)) l.forEach((x) => o.add(x)); for (const [r, l] of Z_MOTYWU) if (r.test(tz.K)) l.forEach((x) => o.add(x)); return [...o];
}
const TLO_REGIONU: [RegExp, TloSceny][] = [[/Tatr|beskid|Bieszczad|Karkonosz|Góry/i, "gory"], [/morsk|bałtyc|port|jezior|żagl|Neptun|śledz/i, "morze"], [/puszcz|las|bory|jele|żubr/i, "las"], [/fabryk|fabrycz|kopaln|szyb|hut|komin|rafiner|zakład|zębat/i, "fabryka"], [/zam(e|k)|mur|koleb/i, "mury"], [/pola|kłos/i, "pola"]];
/** Projekt sceny: ustawienie z okazji, tło z regionu albo ogólne, obsada bez powtórzonej postaci. */
export function wielkaScena(L: Los, tz: TozsamoscKlubu, ok: Okazja, obce?: [string, string]): WielkaScena {
  const u = L.jeden(ustawieniaOkazji(ok)), swoi = L.tasuj(postacieKlubu(tz)), [a, b] = ILE_OSOB[u], ile = L.int(a, b), reg = tz.motywy.flatMap((m) => TLO_REGIONU.filter(([r]) => r.test(m.opis)).map(([, t]) => t));
  const tla: TloSceny[] = ["promienie", "miasto", "stadion", "noc", "chmury", "dwa-pola"], tlo = u === "dwa-obozy" || u === "powitanie" ? L.jeden(["dwa-pola", "dwa-pola", "stadion", "miasto"] as const) : u === "widok-na-boisko" ? "stadion" : reg.length && L.szansa(0.5) ? L.jeden(reg) : L.jeden(tla);
  const lista: Kto[] = [], dodaj = (k: Kto | undefined) => { if (k && !lista.includes(k) && lista.length < ile) lista.push(k); };
  if (u === "orkiestra") ["bebniarz", "trebacz", "muzyk"].forEach((k) => dodaj(k as Kto)); if (u === "pozegnanie") { dodaj("pilkarz"); dodaj("dziecko"); } if (u === "pokolenia") ["dziadek", "tata", "dziecko", "babcia"].forEach((k) => dodaj(k as Kto)); if (u === "puchar" || u === "piramida") dodaj("kapitan"); if (u === "warsztat") dodaj("malarz");
  swoi.slice(0, L.int(1, 3)).forEach(dodaj); if (L.szansa(0.6)) dodaj(L.jeden(BOISKO)); for (const k of L.tasuj([...OGOLNI, ...OGOLNI.slice(0, 2), ...BOISKO])) dodaj(k);
  const obsada = (u === "pozegnanie" || u === "puchar" || u === "piramida" || u === "pokolenia" ? lista : L.tasuj(lista)).map((kto, i, l): OsobaSceny => ({ kto, poza: L.int(0, 7), ...(obce && (u === "dwa-obozy" || u === "powitanie" || u === "przeciaganie") && i >= l.length / 2 ? { obcy: true } : {}) }));
  return { u, tlo, obsada, swiatlo: L.int(0, 5), napis: L.jeden(["dol", "dol", "gora", "wstega"] as const), ...(obce ? { obce } : {}), ...(ok.typ === "pozegnanie_legendy" && ok.legenda?.numer ? { liczba: String(ok.legenda.numer) } : ok.typ === "jubileusz" && ok.lat ? { liczba: String(ok.lat) } : {}), ziarno: L.int(1, 2 ** 30) };
}
/** Krótki zapis sceny do podpisu oprawy (strażnik podobieństwa). */
export const odciskSceny = (w: WielkaScena) => `${w.u}~${w.tlo}~${w.obsada.map((x) => x.kto).sort().join("+")}~${w.swiatlo}~${w.napis}`;
const PO: Record<Kto, string> = { kibic: "kibic z szalikiem", kibicka: "kibicka", dziadek: "dziadek w kaszkiecie", dziecko: "dziecko na barana", bebniarz: "bębniarz", prowadzacy: "prowadzący doping", chorazy: "chorąży z flagą", trebacz: "trębacz", pilkarz: "piłkarz", bramkarz: "bramkarz", kapitan: "kapitan", trener: "trener", malarz: "malarz z pędzlem", tata: "ojciec", babcia: "babcia w szaliku", podroznik: "wędrowiec z plecakiem", piekarz: "piekarz", listonosz: "listonosz", student: "student", muzyk: "akordeonista",
  rycerz: "rycerz", krol: "król", gornik: "górnik", hutnik: "hutnik", marynarz: "marynarz", rybak: "rybak", kolejarz: "kolejarz", goral: "góral", krakowiak: "krakowiak", wlokniarka: "włókniarka", lotnik: "lotnik", lesnik: "leśnik", rolnik: "rolnik", ulan: "ułan", stoczniowiec: "stoczniowiec", pszczelarz: "pszczelarz", winiarz: "winiarz", mechanik: "mechanik" };
const JAK: Record<Ustawienie, string> = { wokol: "wielka scena", pochod: "pochód przez miasto", piramida: "drużyna na ramionach", mur: "mur ramię w ramię", schody: "wspinaczka po stopniach", "dwa-obozy": "dwie strony naprzeciw siebie", powitanie: "powitanie przyjaciół", pokolenia: "pokolenia kibiców", pozegnanie: "pożegnanie na murawie", puchar: "ręce wyciągnięte po puchar", przeciaganie: "przeciąganie liny", olbrzym: "olbrzym nad trybuną", "widok-na-boisko": "widok z młyna na boisko", warsztat: "malowanie oprawy", brama: "wejście przez bramę", orkiestra: "orkiestra trybuny" };
/** Opis sceny do relacji. */
export const opisSceny = (w: WielkaScena) => `${JAK[w.u]} — ${w.obsada.slice(0, 3).map((x) => PO[x.kto]).join(", ")}${w.obsada.length > 3 ? " i inni" : ""}`;
