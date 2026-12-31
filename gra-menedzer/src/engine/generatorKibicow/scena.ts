// OP1 / OD51 (2.4.0): WIELKA SCENA oprawy — jeden obraz złożony z wielu różnych postaci na wspólnym tle, dobrany do okazji (derby, kosa, zgoda, puchar, finał, awans, jubileusz, pożegnanie…).
// WZÓR (odczyt 31.12.2026): legionisci.com/news/70545 „Oprawy kibiców na meczach Lecha z Legią” — wielkie malowane postacie na całą sektorówkę, dwa pola barw, hasło na osobnym pasie pod obrazem,
// płótno z zasłużonymi graczami; gol24.pl (Lech, 2025) — „Wiara Lecha” z dwiema postaciami, po płótnie race. Obsada, ustawienia i dobór do okazji — MODEL (własne postacie, bez wizerunków prawdziwych osób).
// Czysty TS: dane zapisuje projekt (render.scena.wielka), rysuje ui/three/zasoby/malowanaGromada.
import { krajobrazMiasta, type Krajobraz } from "../../data/krajobrazMiast"; import { hasz, type Los } from "./los";
import type { Okazja, TypOkazji } from "./typy";
import type { TozsamoscKlubu } from "./tozsamosc";

/** Kto stoi w scenie. Każda osoba ma inny strój, nakrycie głowy i rekwizyt. */
export const OBSADA = ["kibic", "kibicka", "dziadek", "dziecko", "bebniarz", "prowadzacy", "chorazy", "trebacz", "pilkarz", "bramkarz", "kapitan", "trener", "malarz", "tata", "babcia", "podroznik", "piekarz", "listonosz", "student", "muzyk",
  "rycerz", "krol", "gornik", "hutnik", "marynarz", "rybak", "kolejarz", "goral", "krakowiak", "wlokniarka", "lotnik", "lesnik", "rolnik", "ulan", "stoczniowiec", "pszczelarz", "winiarz", "mechanik"] as const;
export type Kto = (typeof OBSADA)[number];
/** kibice i ludzie z boiska: pasują wszędzie; zawody i postacie historyczne tylko tam, gdzie naprawdę należą */
const OGOLNI: Kto[] = ["kibic", "kibicka", "dziadek", "dziecko", "bebniarz", "prowadzacy", "chorazy", "tata", "babcia", "student", "podroznik"];
const BOISKO: Kto[] = ["pilkarz", "bramkarz", "kapitan", "trener"];
/** Postacie z nazwy klubu i jego znaków (motywyKlubow). */
const Z_NAZWY: [RegExp, Kto[]][] = [[/Górni|Zagłębie|Concordia/i, ["gornik"]], [/Hutnik|Stal\b|Huta/i, ["hutnik"]], [/Kolejarz|Lokomot|Kolejorz|parow/i, ["kolejarz"]], [/Portow|Flota|Bałtyk|okręt|żaglow|Fregat/i, ["marynarz"]], [/śledz|Rybak/i, ["rybak"]], [/Lajkonik/i, ["krakowiak"]], [/Włókniarz|szpul/i, ["wlokniarka"]], [/samolot|śmigłow|Lotnik/i, ["lotnik"]],
  [/puszcz|żubr|Leśnik/i, ["lesnik"]], [/Rolnik|Plon|Zryw|kłos/i, ["rolnik"]], [/Rycerz|Zawisza|Gryf|Hetman/i, ["rycerz"]], [/Piast|Chrobry|Mieszko|Korona\b/i, ["krol", "rycerz"]], [/jeźdź?ie?c|jeździec/i, ["ulan"]], [/Stoczniow/i, ["stoczniowiec"]], [/pszczół/i, ["pszczelarz"]], [/winogron|Bachus/i, ["winiarz"]], [/rafiner|Nafciarz|Chemik|Azoty|Petro|Motor\b|Ursus|Warta Sieradz/i, ["mechanik"]]];
/** Miasta i to, z czym naprawdę się kojarzą: port, stocznia, kopalnia, huta, tkalnie, lotnictwo, hejnał, góry, puszcza, wino, zamek, kawaleria. Miasto bez wpisu ma samych kibiców i piłkarzy.
 *  ŹRÓDŁA (motywyKlubow.ts, odczyt 30–31.12.2026) i wiedza ogólna o miastach: Kraków — hejnał z wieży mariackiej, strój krakowski, Wawel; Gdańsk, Gdynia, Szczecin — porty i stocznie; Górny Śląsk, Lubin, Łęczna, Wałbrzych — górnictwo; Stalowa Wola, Ostrowiec, Dąbrowa — hutnictwo; Łódź, Pabianice, Zgierz, Bielsko, Żyrardów — włókiennictwo;
 *  Mielec, Świdnik, Rzeszów, Dęblin — lotnictwo; Grudziądz — dawne szkolnictwo kawalerii; Malbork, Gniezno — zamek i pierwsza stolica; Zielona Góra — winobranie; Podhale, Beskidy — góralszczyzna. */
const MIASTA_SCENY: [RegExp, Kto[], TloSceny?][] = [[/^(Gdańsk|Gdynia|Szczecin)$/, ["marynarz", "stoczniowiec", "rybak"], "morze"], [/^(Świnoujście|Kołobrzeg|Ustka|Łeba|Hel|Puck|Władysławowo|Darłowo|Sopot|Elbląg|Police)$/, ["marynarz", "rybak"], "morze"], [/^Kraków$/, ["trebacz", "krakowiak", "krol"], "miasto"],
  [/^(Katowice|Zabrze|Bytom|Ruda Śląska|Tychy|Rybnik|Jastrzębie-Zdrój|Wodzisław Śląski|Żory|Knurów|Mysłowice|Jaworzno|Sosnowiec|Lubin|Polkowice|Łęczna|Wałbrzych|Bełchatów|Konin|Bogdanka|Brzeszcze|Libiąż|Czerwionka-Leszczyny|Radlin|Pszów)$/, ["gornik"], "fabryka"], [/^(Chorzów|Dąbrowa Górnicza|Stalowa Wola|Ostrowiec Świętokrzyski|Świętochłowice|Gliwice|Częstochowa|Zawiercie|Siemianowice Śląskie)$/, ["hutnik"], "fabryka"],
  [/^(Łódź|Pabianice|Zgierz|Żyrardów|Tomaszów Mazowiecki|Zduńska Wola|Ozorków)$/, ["wlokniarka"], "fabryka"], [/^(Bielsko-Biała)$/, ["wlokniarka", "goral"], "gory"], [/^(Mielec|Świdnik|Rzeszów|Dęblin|Kalisz)$/, ["lotnik", "mechanik"]], [/^(Nowy Targ|Zakopane|Nowy Sącz|Limanowa|Żywiec|Szaflary|Poronin|Wisła|Ustroń|Rabka-Zdrój)$/, ["goral"], "gory"], [/^(Jelenia Góra|Sanok|Krosno|Karpacz|Kłodzko)$/, [], "gory"],
  [/^(Białystok|Hajnówka|Bielsk Podlaski|Niepołomice|Supraśl|Augustów|Suwałki)$/, ["lesnik"], "las"], [/^Zielona Góra$/, ["winiarz"]], [/^(Malbork|Kwidzyn|Toruń|Będzin|Ogrodzieniec|Lidzbark Warmiński|Kętrzyn|Bolków|Sandomierz|Zamość)$/, ["rycerz"], "mury"], [/^(Gniezno|Poznań|Kruszwica)$/, ["krol"], "miasto"], [/^Grudziądz$/, ["ulan"], "mury"], [/^(Płock|Tarnów|Puławy|Kędzierzyn-Koźle|Włocławek|Radom)$/, ["mechanik"], "fabryka"], [/^(Poznań|Ostrów Wielkopolski|Skarżysko-Kamienna|Iława|Tarnowskie Góry)$/, ["kolejarz"]], [/^(Nieciecza|Łowicz|Kutno|Sieradz)$/, ["rolnik"], "pola"], [/^(Giżycko|Mikołajki|Mrągowo|Ełk|Ruciane-Nida)$/, ["rybak"], "morze"], [/^(Siedlce|Ciechanów|Białobrzegi|Ostrołęka)$/, ["ulan"]]];

/** Ustawienie postaci na płachcie. */
export const USTAWIENIA = ["wokol", "pochod", "piramida", "mur", "schody", "dwa-obozy", "powitanie", "pokolenia", "pozegnanie", "puchar", "przeciaganie", "olbrzym", "widok-na-boisko", "warsztat", "brama", "orkiestra"] as const;
export type Ustawienie = (typeof USTAWIENIA)[number];
export const TLA_SCENY = ["promienie", "miasto", "stadion", "gory", "morze", "las", "fabryka", "dwa-pola", "noc", "chmury", "mury", "pola"] as const;
export type TloSceny = (typeof TLA_SCENY)[number];
export interface OsobaSceny { kto: Kto; /** 0–7: ułożenie rąk */ poza: number; /** barwy rywala albo przyjaciela (zgoda, derby) */ obcy?: boolean }
export interface WielkaScena { /** styl rysunku (od 2.4.0; brak = gromada) */ rys?: Rysownik; u: Ustawienie; tlo: TloSceny; obsada: OsobaSceny[]; /** 0–5: światło i kolejność barw */ swiatlo: number; /** miejsce hasła */ napis: "dol" | "gora" | "wstega"; /** okolica w panoramie: prawdziwa zabudowa miasta (data/krajobrazMiast) */ pan?: Krajobraz; /** numer na plecach (pożegnanie) albo liczba (jubileusz) */ liczba?: string; /** pożegnanie: zawodnik, którego twarz jest na płótnie */ legenda?: { nazwa: string; dna?: number; realna?: boolean; wiek: number; kraj?: string }; /** barwy drugiego klubu */ obce?: [string, string]; ziarno: number }

const NA_OKAZJE: Partial<Record<TypOkazji, Ustawienie[]>> = {
  derby: ["dwa-obozy", "przeciaganie", "mur", "olbrzym", "brama"], zgoda: ["powitanie"], puchar: ["puchar", "piramida", "schody", "wokol"], jubileusz: ["pokolenia", "warsztat", "wokol", "orkiestra"], pozegnanie_legendy: ["pozegnanie"],
  awans: ["schody", "piramida"], mistrzostwo: ["puchar", "piramida", "orkiestra"], utrzymanie: ["mur"], start_sezonu: ["pochod", "brama", "warsztat", "widok-na-boisko", "orkiestra"], koniec_sezonu: ["widok-na-boisko", "orkiestra", "pochod"], wielki_mecz: ["olbrzym", "brama", "mur", "wokol"],
  prezentacja: ["wokol", "pochod", "mur", "olbrzym", "widok-na-boisko", "warsztat", "brama", "orkiestra", "schody"],
};
/** Ustawienia dopasowane do okazji (finał: puchar w środku). */
export const ustawieniaOkazji = (ok: Pick<Okazja, "typ" | "opis">): Ustawienie[] => (/^finał/i.test(ok.opis) ? ["puchar", "piramida"] : NA_OKAZJE[ok.typ] ?? NA_OKAZJE.prezentacja!);
/** Ile osób mieści ustawienie: [najmniej, najwięcej]. */
export const ILE_OSOB: Record<Ustawienie, [number, number]> = { wokol: [6, 9], pochod: [7, 10], piramida: [6, 9], mur: [7, 10], schody: [6, 8], "dwa-obozy": [8, 10], powitanie: [6, 8], pokolenia: [6, 9], pozegnanie: [6, 9], puchar: [6, 9], przeciaganie: [8, 10], olbrzym: [5, 8], "widok-na-boisko": [6, 9], warsztat: [5, 7], brama: [6, 8], orkiestra: [6, 9] };

/** Postacie pasujące do klubu i miasta (tylko prawdziwe skojarzenia). */
export function postacieKlubu(tz: Pick<TozsamoscKlubu, "motywy" | "K" | "miasto">): Kto[] {
  const o = new Set<Kto>(), tekst = [tz.K, ...tz.motywy.filter((m) => m.zrodlo === "klub" || m.zrodlo === "nazwa" || m.zrodlo === "przydomek").map((m) => m.opis)]; for (const x of tekst) for (const [r, l] of Z_NAZWY) if (r.test(x)) l.forEach((k) => o.add(k)); for (const [r, l] of MIASTA_SCENY) if (r.test(tz.miasto)) l.forEach((k) => o.add(k)); return [...o];
}
const tlaMiasta = (m: string): TloSceny[] => MIASTA_SCENY.flatMap(([r, , t]) => (t && r.test(m) ? [t] : []));
/** Kto rysował: jedenaście stylów (ui/three/zasoby/malowaneStyle; „gromada” — scena z wielu postaci w kilku planach). */
export const RYSOWNICY = ["portret", "komiks", "drzeworyt", "witraz", "plakat", "sylwetki", "panorama", "litery3d", "stwor", "graffiti", "gromada"] as const;
export type Rysownik = (typeof RYSOWNICY)[number];
/** Trzy ulubione style klubu, stałe przez całą karierę. */
export function styleKlubu(klub: string): Rysownik[] { const z = hasz(`rysownik:${klub}`), l = RYSOWNICY.filter((x) => x !== "stwor"); return [0, 1, 2].map((i) => l[(z + i * (3 + (z >>> 8) % 3)) % l.length]).filter((x, i, a) => a.indexOf(x) === i); }
const STWORY = new Set(["zwierze", "gryf", "smok", "wilk", "byk", "zubr", "lewKlucze", "koziol", "slon", "pszczola", "orzelPol", "syrena", "sledz"]);
const STYL_OKAZJI: Partial<Record<TypOkazji, Partial<Record<Rysownik, number>>>> = { derby: { stwor: 2.2, komiks: 1.6, graffiti: 1.6, sylwetki: 1.3 }, zgoda: { gromada: 4, stwor: 0.3, portret: 0.6 }, puchar: { gromada: 2, plakat: 1.8, litery3d: 1.4 }, jubileusz: { portret: 1.8, panorama: 1.8, witraz: 1.8, litery3d: 1.5 }, pozegnanie_legendy: { gromada: 3, plakat: 2, portret: 1.5, stwor: 0 }, awans: { gromada: 2, sylwetki: 1.5, litery3d: 1.5 }, mistrzostwo: { gromada: 2, plakat: 1.6, witraz: 1.5 } };
/** Styl oprawy: ulubione klubu najczęściej, ale nigdy ten sam co w dwóch ostatnich; stwór tylko wtedy, gdy klub ma zwierzę albo stwora wśród swoich znaków. */
export function wybierzStyl(L: Los, klub: string, ok: Pick<Okazja, "typ">, ksztalt: string, ostatnie: readonly string[], maHaslo: boolean): Rysownik { const ul = styleKlubu(klub), wo = STYL_OKAZJI[ok.typ] ?? {}; return L.wazony(RYSOWNICY.map((x): [Rysownik, number] => [x, ostatnie.includes(x) || (x === "stwor" && !STWORY.has(ksztalt)) ? 0 : (x === "stwor" ? 7 : ul.includes(x) ? 4 : 1) * (wo[x] ?? 1) * (x === "litery3d" && !maHaslo ? 0.4 : 1)])); }
/** Styl zapisany w podpisie oprawy ("" — starsza albo bez sceny). */
export const stylZPodpisu = (p: string) => { const w = (p.split("|")[6] ?? "").split("~"); return w.length > 4 ? w[0] : ""; };
/** Projekt sceny: ustawienie z okazji, tło z regionu albo ogólne, obsada bez powtórzonej postaci. */
export function wielkaScena(L: Los, tz: TozsamoscKlubu, ok: Okazja, obce?: [string, string], w: { klub?: string; ksztalt?: string; ostatnie?: readonly string[]; haslo?: string } = {}): WielkaScena {
  const u = L.jeden(ustawieniaOkazji(ok)), swoi = L.tasuj(postacieKlubu(tz)), [a, b] = ILE_OSOB[u], ile = L.int(a, b), reg = tlaMiasta(tz.miasto), rys = wybierzStyl(L, w.klub ?? tz.K, ok, w.ksztalt ?? "", w.ostatnie ?? [], !!w.haslo);
  const tla: TloSceny[] = ["promienie", "miasto", "stadion", "noc", "chmury", "dwa-pola"], tlo = u === "dwa-obozy" || u === "powitanie" ? L.jeden(["dwa-pola", "dwa-pola", "stadion", "miasto"] as const) : u === "widok-na-boisko" ? "stadion" : reg.length && L.szansa(0.5) ? L.jeden(reg) : L.jeden(tla);
  const lista: Kto[] = [], dodaj = (k: Kto | undefined) => { if (k && !lista.includes(k) && lista.length < ile) lista.push(k); };
  if (u === "orkiestra") ["bebniarz", "trebacz", "muzyk"].forEach((k) => dodaj(k as Kto)); if (u === "pozegnanie") { dodaj("pilkarz"); dodaj("dziecko"); } if (u === "pokolenia") ["dziadek", "tata", "dziecko", "babcia"].forEach((k) => dodaj(k as Kto)); if (u === "puchar" || u === "piramida") dodaj("kapitan"); if (u === "warsztat") dodaj("malarz");
  if (L.szansa(0.78)) swoi.slice(0, L.int(1, 3)).forEach(dodaj); if (L.szansa(0.6)) dodaj(L.jeden(BOISKO)); for (const k of L.tasuj([...OGOLNI, ...OGOLNI.slice(0, 2), ...BOISKO])) dodaj(k);
  const obsada = (u === "pozegnanie" || u === "puchar" || u === "piramida" || u === "pokolenia" ? lista : L.tasuj(lista)).map((kto, i, l): OsobaSceny => ({ kto, poza: L.int(0, 7), ...(obce && (u === "dwa-obozy" || u === "powitanie" || u === "przeciaganie") && i >= l.length / 2 ? { obcy: true } : {}) }));
  return { rys, u, tlo, obsada, pan: krajobrazMiasta(tz.miasto), swiatlo: L.int(0, 5), napis: L.jeden(["dol", "dol", "gora", "wstega"] as const), ...(obce ? { obce } : {}), ...(ok.typ === "pozegnanie_legendy" && ok.legenda ? { ...(ok.legenda.numer ? { liczba: String(ok.legenda.numer) } : {}), legenda: { nazwa: `${ok.legenda.imie} ${ok.legenda.nazwisko}`, wiek: 36, ...(ok.legenda.osoba ?? {}) } } : ok.typ === "jubileusz" && ok.lat ? { liczba: String(ok.lat) } : {}), ziarno: L.int(1, 2 ** 30) };
}
/** Krótki zapis sceny do podpisu oprawy (strażnik podobieństwa). */
export const odciskSceny = (w: WielkaScena) => `${w.rys ?? "gromada"}~${w.rys && w.rys !== "gromada" ? `gl ${w.obsada[0]?.kto}` : w.u}~${w.tlo}~${w.obsada.map((x) => x.kto).sort().join("+")}~${w.swiatlo}~${w.napis}`;
const PO: Record<Kto, string> = { kibic: "kibic z szalikiem", kibicka: "kibicka", dziadek: "dziadek w kaszkiecie", dziecko: "dziecko na barana", bebniarz: "bębniarz", prowadzacy: "prowadzący doping", chorazy: "chorąży z flagą", trebacz: "trębacz", pilkarz: "piłkarz", bramkarz: "bramkarz", kapitan: "kapitan", trener: "trener", malarz: "malarz z pędzlem", tata: "ojciec", babcia: "babcia w szaliku", podroznik: "wędrowiec z plecakiem", piekarz: "piekarz", listonosz: "listonosz", student: "student", muzyk: "akordeonista",
  rycerz: "rycerz", krol: "król", gornik: "górnik", hutnik: "hutnik", marynarz: "marynarz", rybak: "rybak", kolejarz: "kolejarz", goral: "góral", krakowiak: "krakowiak", wlokniarka: "włókniarka", lotnik: "lotnik", lesnik: "leśnik", rolnik: "rolnik", ulan: "ułan", stoczniowiec: "stoczniowiec", pszczelarz: "pszczelarz", winiarz: "winiarz", mechanik: "mechanik" };
const JAK: Record<Ustawienie, string> = { wokol: "wielka scena", pochod: "pochód przez miasto", piramida: "drużyna na ramionach", mur: "mur ramię w ramię", schody: "wspinaczka po stopniach", "dwa-obozy": "dwie strony naprzeciw siebie", powitanie: "powitanie przyjaciół", pokolenia: "pokolenia kibiców", pozegnanie: "pożegnanie na murawie", puchar: "ręce wyciągnięte po puchar", przeciaganie: "przeciąganie liny", olbrzym: "olbrzym nad trybuną", "widok-na-boisko": "widok z młyna na boisko", warsztat: "malowanie oprawy", brama: "wejście przez bramę", orkiestra: "orkiestra trybuny" };
const RYS: Record<Rysownik, string> = { portret: "wielki malowany portret", komiks: "kadr jak z komiksu", drzeworyt: "wielki drzeworyt", witraz: "witraż z szkiełek", plakat: "plakat filmowy", sylwetki: "sylwetki pod światło", panorama: "panorama miasta", litery3d: "ogromne litery z cieniem", stwor: "wielka głowa na ciemnym tle", graffiti: "graffiti na murze", gromada: "" };
/** Opis sceny do relacji. */
export const opisSceny = (w: WielkaScena) => w.rys && w.rys !== "gromada" ? (w.rys === "litery3d" || w.rys === "stwor" || w.rys === "panorama" ? RYS[w.rys] : `${RYS[w.rys]} — ${PO[w.obsada[0].kto]}`) : `${JAK[w.u]} — ${w.obsada.slice(0, 3).map((x) => PO[x.kto]).join(", ")}${w.obsada.length > 3 ? " i inni" : ""}`;
