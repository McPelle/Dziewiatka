// ŁAWKA REZERWOWYCH I SZTAB — część generatora ubioru. Ten sam jeden moduł mówi: ilu rezerwowych i osób funkcyjnych siedzi
// na ławce (regulamin rozgrywek), ilu rezerwowych rozgrzewa się naraz i w jakich znacznikach, w co ubrany jest każdy członek
// sztabu (trener: garnitur/płaszcz/dres, asystenci: dres sztabu, lekarz i fizjoterapeuta: oznaczenie medyczne i torba),
// jak wygląda ławka (wiata, krzesełka, podgrzewane fotele, koce, bidony, tablet analityka) i jakie są zasady strefy
// technicznej (jedna osoba naraz instruuje, kartki dla sztabu, odesłanie na trybuny). Deterministycznie z osoby i meczu.
//
// Źródła (zrodla.ts): IFAB 1.9 (strefa techniczna), 4.5 (komunikacja elektroniczna), 5.3 (kartki dla osób funkcyjnych),
// UEFA LM 2026/27 art. 57 (ławka 12+15, rozgrzewka 5/3), UEFA Equipment 44 (odzież niemeczowa: herb ≤100 cm²), 47 (znaczniki),
// Regulamin Ekstraklasy art. 29 (9 rezerwowych + trener + 6, rozgrzewka 3–7 + trener), PZPN 1.–3. Liga 2025/26 art. 6,
// regulamin ZPN (przykład: Lubuski ZPN 2025/26 — 9 rezerwowych + 7 osób).
import { producentOdziezy } from "./index";
import type { WarunkiUbioru, StrojUbioru, OsobaUbioru, Organizator } from "./index";
import { temperaturaOdczuwalna, kolorZnacznika } from "./index";
import { zrodloUbioru, type KluczZrodlaUbioru } from "./zrodla";
import { h32, jasnosc, roznica } from "./wspolne";
import { odm } from "../losuj";
import { przyNowejGrze } from "../resetModulow";

const u = (id: string, cecha: string) => (h32(`${id}:${cecha}`) % 10000) / 10000;

// ————————————————————————————— regulamin ławki —————————————————————————————
export type RozgrywkiLawki = "uefa" | "reprezentacja" | "ekstraklasa" | "1liga" | "2liga" | "3liga" | "zpn" | "sparing";
export interface RegulaminLawki {
  rozgrywki: RozgrywkiLawki;
  /** rezerwowi wpisani do protokołu */ rezerwowych: number;
  /** osoby funkcyjne na ławce łącznie z trenerem */ osobFunkcyjnych: number;
  /** dodatkowe miejsca dla sztabu za zgodą sędziego (poza strefą, ≥5 m) */ dodatkoweMiejsca: number;
  /** rezerwowi rozgrzewający się jednocześnie (zasada) i maksimum, gdy sędzia pozwoli */ rozgrzewkaNaraz: number; rozgrzewkaMaks: number;
  /** kto z rozgrzewającymi */ trenerRozgrzewki: string;
  /** zmiana z tablicą sędziego technicznego (niższe klasy — bez tablicy, sędzia pokazuje ręką) */ tablica: boolean;
  /** tablet analityka na ławce (komunikacja elektroniczna wg IFAB 4.5) — typowo w rozgrywkach zawodowych */ tablet: boolean;
  zrodlo: string; pewnosc: "wysoka" | "srednia" | "niska"; uwagi: string[];
}

/** Rozgrywki z kontekstu meczu (szczebel jak w obsadaSedziowska: ekstraklasa, 1liga… okregowa, A, B, C). */
export function rozgrywkiLawki(szczebel: string, o: { uefa?: boolean; reprezentacja?: boolean; sparing?: boolean } = {}): RozgrywkiLawki {
  if (o.reprezentacja) return "reprezentacja"; if (o.uefa) return "uefa"; if (o.sparing) return "sparing";
  return szczebel === "ekstraklasa" || szczebel === "1liga" || szczebel === "2liga" || szczebel === "3liga" ? szczebel : "zpn";
}

export function regulaminLawki(r: RozgrywkiLawki): RegulaminLawki {
  const z = (k: KluczZrodlaUbioru) => zrodloUbioru(k);
  switch (r) {
    case "uefa": return { rozgrywki: r, rezerwowych: 12, osobFunkcyjnych: 15, dodatkoweMiejsca: 0, rozgrzewkaNaraz: 5, rozgrzewkaMaks: 5, trenerRozgrzewki: "trener przygotowania fizycznego z protokołu", tablica: true, tablet: true, zrodlo: z("uefaLM57"), pewnosc: "wysoka", uwagi: ["sędzia może ograniczyć rozgrzewkę do 3 na drużynę", "rezerwowi i lekarz drużyny siedzą na ławce", "znaczniki bez fluorescencyjnej żółci i pomarańczu"] };
    case "reprezentacja": return { rozgrywki: r, rezerwowych: 12, osobFunkcyjnych: 15, dodatkoweMiejsca: 0, rozgrzewkaNaraz: 5, rozgrzewkaMaks: 5, trenerRozgrzewki: "trener przygotowania fizycznego", tablica: true, tablet: true, zrodlo: z("uefaLM57"), pewnosc: "srednia", uwagi: ["mecze reprezentacji: limity jak w pucharach europejskich"] }; // EURO/LN mają własne regulaminy — przyjęto limity UEFA klubowe
    case "ekstraklasa": return { rozgrywki: r, rezerwowych: 9, osobFunkcyjnych: 7, dodatkoweMiejsca: 3, rozgrzewkaNaraz: 3, rozgrzewkaMaks: 7, trenerRozgrzewki: "jeden z trenerów wpisanych do protokołu", tablica: true, tablet: true, zrodlo: z("ekstraklasa29"), pewnosc: "srednia", uwagi: ["9 rezerwowych, trener i 6 osób funkcyjnych"] }; // regulamin Ekstraklasy 2020/21 art. 29 = regulamin 1./2. Ligi 2025/26 art. 6
    case "1liga": case "2liga": return { rozgrywki: r, rezerwowych: 9, osobFunkcyjnych: 7, dodatkoweMiejsca: 5, rozgrzewkaNaraz: 3, rozgrzewkaMaks: 7, trenerRozgrzewki: "jeden z trenerów wpisanych do protokołu", tablica: true, tablet: r === "1liga", zrodlo: z("pzpnLigi123"), pewnosc: "wysoka", uwagi: ["liczbę rozgrzewających ustala sędzia na odprawie przedmeczowej"] }; // regulamin 1.–3. Ligi nie podaje liczby — przyjęto 3–7 jak w Ekstraklasie
    case "3liga": return { rozgrywki: r, rezerwowych: 9, osobFunkcyjnych: 7, dodatkoweMiejsca: 0, rozgrzewkaNaraz: 3, rozgrzewkaMaks: 5, trenerRozgrzewki: "trener lub asystent", tablica: false, tablet: false, zrodlo: z("pzpnLigi123"), pewnosc: "wysoka", uwagi: ["III liga bez sędziego technicznego — zmiany sygnalizuje sędzia asystent / główny"] };
    case "zpn": return { rozgrywki: r, rezerwowych: 9, osobFunkcyjnych: 7, dodatkoweMiejsca: 0, rozgrzewkaNaraz: 3, rozgrzewkaMaks: 9, trenerRozgrzewki: "zwykle nikt — rezerwowi sami za bramką", tablica: false, tablet: false, zrodlo: z("zpnLubuski"), pewnosc: "srednia", uwagi: ["9 rezerwowych i 7 osób funkcyjnych"] }; // regulaminy wojewódzkich ZPN różnią się — wzór: Lubuski ZPN 2025/26 (9 + 7)
    default: return { rozgrywki: "sparing", rezerwowych: 14, osobFunkcyjnych: 8, dodatkoweMiejsca: 4, rozgrzewkaNaraz: 6, rozgrzewkaMaks: 14, trenerRozgrzewki: "trener przygotowania fizycznego", tablica: false, tablet: false, zrodlo: "sparing — limity ustalają kluby i sędzia przed meczem", pewnosc: "niska", uwagi: ["w sparingach często zmiany hokejowe i szersze ławki"] };
  }
}

// ————————————————————————————— znaczniki rozgrzewki —————————————————————————————
/** Znaczniki obu drużyn: każdy w kolorze wyraźnie innym od koszulek obu drużyn, obu bramkarzy, sędziów i znaczników rywala.
 *  W UEFA bez fluorescencyjnej żółci i pomarańczu (art. 47.04). */
export function znacznikiMeczu(dom: StrojUbioru, gosc: StrojUbioru, unikaj: string[], org: Organizator | undefined): { dom: string; gosc: string } {
  const uefa = org === "UEFA";
  // 2.1.11 (przegląd strojów): szersza paleta (dawniej 7/10 kolorów — przy dwóch kolorowych drużynach drugi znacznik bywał o krok
  // od koszulki rywala) i wybór znacznika gości z pełną oceną (odległość od wszystkich strojów na boisku ORAZ od znacznika gospodarzy)
  const kand = uefa ? ["#1e88e5", "#2e7d32", "#6a1b9a", "#c62828", "#37474f", "#00838f", "#ad1457", "#90caf9", "#f48fb1", "#9e9e9e", "#ffffff", "#212121", "#4e342e", "#283593", "#00695c"]
    : ["#d4ff1e", "#ff6d00", "#1e88e5", "#ff3d8b", "#2e7d32", "#6a1b9a", "#00b8d4", "#ffd600", "#ff1744", "#00e676", "#ffffff", "#212121", "#7b1fa2", "#8d6e63"];
  const wszystkie = [dom.koszulka, dom.dodatek, gosc.koszulka, gosc.dodatek, ...unikaj];
  const ocena = (k: string) => Math.min(...wszystkie.map((x) => roznica(k, x)));
  const ranking = [...kand].sort((a, b) => ocena(b) - ocena(a) || kand.indexOf(a) - kand.indexOf(b));
  const d = ranking[0];
  const ocenaG = (k: string) => Math.min(ocena(k), roznica(k, d) - 60); // znacznik gości wyraźnie inny niż gospodarzy (≥ ~150)
  const g = [...kand].filter((k) => k !== d).sort((a, b) => ocenaG(b) - ocenaG(a) || kand.indexOf(a) - kand.indexOf(b))[0];
  return { dom: d, gosc: g };
}
export { kolorZnacznika };

/** Kto się rozgrzewa (indeksy ławki): z regulaminu, rośnie po przerwie; deterministycznie od minuty (bez losowania w klatce). */
export function rozgrzewajacy(lawka: string[], minuta: number, reg: RegulaminLawki, zmianyZostalo = 5): string[] {
  if (minuta < 30 || zmianyZostalo <= 0) return [];
  const ile = Math.min(lawka.length, minuta < 45 ? Math.min(2, reg.rozgrzewkaNaraz) : minuta < 60 ? reg.rozgrzewkaNaraz : Math.min(reg.rozgrzewkaMaks, reg.rozgrzewkaNaraz + 1), zmianyZostalo + 1);
  return lawka.slice(0, Math.max(0, ile));
}

// ————————————————————————————— sztab —————————————————————————————
export type RolaSztabuLawki = "trener" | "asystent" | "asystent2" | "trenerBramkarzy" | "trenerPrzygotowania" | "analityk" | "lekarz" | "fizjoterapeuta" | "masazysta" | "kierownik" | "sprzetowy";
export const NAZWA_ROLI_SZTABU: Record<RolaSztabuLawki, string> = { trener: "trener", asystent: "asystent trenera", asystent2: "drugi asystent", trenerBramkarzy: "trener bramkarzy", trenerPrzygotowania: "trener przygotowania fizycznego", analityk: "analityk", lekarz: "lekarz", fizjoterapeuta: "fizjoterapeuta", masazysta: "masażysta", kierownik: "kierownik drużyny", sprzetowy: "kierownik sprzętu" };
/** Kolejność obsady ławki (lista a–j regulaminu PZPN; w ZPN: trener, asystent, kierownik, lekarz, masażysta). */
const KOLEJNOSC: RolaSztabuLawki[] = ["trener", "asystent", "lekarz", "kierownik", "fizjoterapeuta", "trenerBramkarzy", "trenerPrzygotowania", "asystent2", "analityk", "masazysta", "sprzetowy"];
const KOLEJNOSC_ZPN: RolaSztabuLawki[] = ["trener", "asystent", "kierownik", "masazysta", "lekarz", "trenerBramkarzy", "sprzetowy"];

/** Skład sztabu na ławce w limicie regulaminu. W ZPN część klubów nie ma lekarza ani trenera bramkarzy (z hasza klubu). */
export function sztabNaLawce(klubId: string, reg: RegulaminLawki): RolaSztabuLawki[] {
  const lista = reg.rozgrywki === "zpn" || reg.rozgrywki === "3liga" ? KOLEJNOSC_ZPN : KOLEJNOSC;
  const out = lista.filter((r) => !(reg.rozgrywki === "zpn" && ((r === "lekarz" && u(klubId, "lekarz") < 0.55) || (r === "trenerBramkarzy" && u(klubId, "trBr") < 0.6) || (r === "sprzetowy" && u(klubId, "sprz") < 0.7))));
  // analityk na ławce tylko tam, gdzie jest tablet (rozgrywki zawodowe) — w niższych siedzi na trybunie, jeśli w ogóle jest
  return out.filter((r) => r !== "analityk" || reg.tablet).slice(0, reg.osobFunkcyjnych);
}

export type GoraSztabu = "garnitur" | "plaszcz" | "kurtkaSztabu" | "dres" | "bluzaSztabu" | "polo" | "kamizelkaMedyczna" | "kurtkaMedyczna";
export interface UbiorSztabu {
  rola: RolaSztabuLawki;
  gora: GoraSztabu; kolor: string; dodatek: string; spodnie: string;
  /** herb na piersi (odzież niemeczowa — UEFA 44.02) */ herb: boolean;
  /** napis identyfikujący (np. LEKARZ / FIZJOTERAPEUTA na kamizelce) */ napis?: string;
  czapka: "brak" | "zimowa" | "z daszkiem";
  /** barwy klubu (czapka zimowa: korpus w barwie bardziej kolorowej, pompon w drugiej) */ barwyKlubu?: [string, string];
  /** czapka zimowa z pomponem (domyślnie tak; kreator menedżera: „Z pomponem” / „Bez pompona”) */ pompon?: boolean;
  szalik: boolean; rekawiczki: boolean;
  akcesoria: ("torbaMedyczna" | "tablet" | "notatnik" | "bidony" | "koc" | "parasol" | "tablicaTaktyczna")[];
  /** krawat do garnituru (kolor), gdy garnitur */ krawat?: string;
  zrodla: string[];
}

/** Najmniejszy kontrast odzieży sztabu do strojów na boisku (przegladStrojow). */
const PROG_SZTABU = 120;
/** Kolor odzieży sztabu: barwy klubu, ale wyraźnie inny od koszulek zawodników (obu drużyn i bramkarzy) i sędziów — żeby
 *  sędziowie i transmisja nie pomylili osoby funkcyjnej z zawodnikiem (zasada rozróżnialności IFAB 4 / UEFA 9.01 — przepisy nie
 *  podają koloru stroju sztabu wprost; przyjęto kontrast ≥ 160 w sumie RGB, inaczej klubowy granat/grafit/czerń). */
export function kolorSztabu(barwy: [string, string], zawodnicy: string[], sedziowie: string[]): { kolor: string; dodatek: string; barwy: [string, string] } {
  const ciemny = (h: string) => { const x = h.replace("#", ""); const n = parseInt(x.slice(0, 6), 16) || 0; const f = (v: number) => Math.round(v * 0.45).toString(16).padStart(2, "0"); return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`; };
  // 2.1.11 (przegląd strojów): gdy barwy klubu i klasyczny granat/grafit/czerń są zajęte przez zawodników lub sędziów (np. czarny
  // sędzia, granatowi goście, grafitowy bramkarz) — neutralne kolory odzieży sztabu (biel, szarość, butelkowa zieleń, bordo, śliwka)
  const kand = [ciemny(barwy[0]), ciemny(barwy[1]), "#1b2233", "#2a2d33", "#111317", barwy[0], barwy[1], "#f2f2f2", "#8a9099", "#1f4d3a", "#5c1f2e", "#3d2b56", "#1e4f7a", "#6b4f2a", "#c77800", "#ad1457", "#4a148c"];
  const unikaj = [...zawodnicy, ...sedziowie];
  // 2.2.0 (zgłoszenie: sztab w szarym): najpierw ciemny odcień PRAWDZIWEJ barwy klubu — bez przyciemnionej bieli (szarość) i żółci (oliwka) —
  // potem granat, grafit i czerń z dodatkiem w barwie klubu. Pełny kontrast 160, dalej co najmniej PROG_SZTABU (kurtka i długie spodnie też
  // odróżniają sztab od stroju meczowego — MODEL). Dopiero na końcu kolory spoza klubu.
  const barwna = (h: string) => { const n = parseInt(h.replace("#", "").slice(0, 6), 16) || 0, r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255, mx = Math.max(r, g, b); return mx - Math.min(r, g, b) > 50 && !(r > 150 && g > 0.55 * r && b < 0.6 * g); };
  const naj = (k: string) => Math.min(...unikaj.map((x) => roznica(k, x))), odcien = (h: string, f: number, jas = 0) => { const n = parseInt(h.replace("#", "").slice(0, 6), 16) || 0; return `#${[n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => Math.round(v * f + jas * 255 * (1 - f)).toString(16).padStart(2, "0")).join("")}`; };
  const bw = barwy.filter(barwna), klubowe = [...bw.map(ciemny), "#1b2233", "#2a2d33", "#111317", ...bw.flatMap((h) => [odcien(h, 0.3), odcien(h, 0.65), h]), ...barwy], jasne = bw.map((h) => odcien(h, 0.6, 1)); // 2.2.0: rozbielony odcień (róż, błękit) dopiero, gdy żaden ciemny ani czysty kolor się nie odróżnia — sztaby noszą granat, czerń, grafit albo barwę klubu
  // kurtka i długie spodnie odróżniają sztab od zawodnika samym krojem — ciemna odzież wystarczy wyraźnie inna od koszulki własnej drużyny, a od rywala i sędziego w podobnej
  // czerni o odcień (granat przy czarnym rywalu jest na ławkach codziennością). MODEL: progi — przepisu o kolorze odzieży sztabu nie znaleziono.
  const ciemneKl = [...bw.map(ciemny), "#1b2233", "#2a2d33"];
  const ok = klubowe.find((k) => naj(k) >= 160) ?? klubowe.find((k) => naj(k) >= PROG_SZTABU) ?? ciemneKl.find((k) => roznica(k, zawodnicy[0] ?? "#ffffff") >= 140 && naj(k) >= 55) ?? jasne.find((k) => naj(k) >= PROG_SZTABU) ?? kand.filter((k) => k !== ciemny("#ffffff") && k !== "#8a9099").find((k) => naj(k) >= PROG_SZTABU) ?? kand.reduce((a, b) => (naj(b) > naj(a) ? b : a));
  const dod = [barwy[0], barwy[1], "#f2f2f2"].find((k) => roznica(k, ok) > 150) ?? "#f2f2f2";
  return { kolor: ok, dodatek: dod, barwy: [barwy[0], barwy[1]] };
}

// ——— łatka 1.12: preferencje stroju trenera gracza z kreatora menedżera (rejestr po id osoby — „trener-moj”) ———
/** Strój na ławkę wybrany w kreatorze menedżera. „auto” = jak dotąd (szczebel, osoba, pogoda). */
export interface PreferencjaStrojuTrenera { gora: "auto" | "garnitur" | "dres" | "kurtka" | "plaszcz"; czapka: "auto" | "brak" | "zimowa" | "z daszkiem"; szalik: "auto" | "tak" | "nie";
  /** czapka zimowa: z pomponem (domyślnie) albo bez */ pompon?: "tak" | "nie" }
const PREF_STROJU = new Map<string, PreferencjaStrojuTrenera>();
przyNowejGrze(() => PREF_STROJU.clear()); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (strój trenera — odtwarzany z zapisu (zarejestrujMenedzera))
export function ustawPreferencjeStrojuTrenera(id: string, p: PreferencjaStrojuTrenera | null | undefined) { if (p) PREF_STROJU.set(id, { ...p }); else PREF_STROJU.delete(id); }
export const preferencjeStrojuTrenera = (id: string) => PREF_STROJU.get(id);
/** Nakłada preferencję na ubiór z generatora: wybór gracza wygrywa, ale pogoda dalej ma głos — w deszczu i mrozie dres
 *  zamienia się w kurtkę sztabu (tak jak u każdego trenera), w upale garnitur/płaszcz traci marynarkę (polo). */
function zPreferencja(ub: UbiorSztabu, p: PreferencjaStrojuTrenera, T: number, deszcz: boolean, upal: boolean, kolory: { kolor: string; dodatek: string }, id: string): UbiorSztabu {
  const o: UbiorSztabu = { ...ub, akcesoria: [...ub.akcesoria] };
  const formalny = ["#1c1f26", "#2b2f38", "#14161b", "#3a3530"][h32(id) % 4];
  if (p.gora === "garnitur") Object.assign(o, upal ? { gora: "polo", kolor: kolory.kolor, herb: true } : { gora: "garnitur", kolor: formalny, spodnie: "#1c1f26", herb: false, krawat: o.krawat ?? kolory.dodatek });
  else if (p.gora === "plaszcz") Object.assign(o, upal ? { gora: "polo", kolor: kolory.kolor, herb: true } : { gora: "plaszcz", kolor: formalny, spodnie: "#1c1f26", herb: false });
  else if (p.gora === "dres") Object.assign(o, deszcz || T < 2 ? { gora: "kurtkaSztabu" } : upal ? { gora: "polo" } : { gora: "dres" }, { kolor: kolory.kolor, spodnie: kolory.kolor, herb: true });
  else if (p.gora === "kurtka") Object.assign(o, { gora: upal ? "polo" : "kurtkaSztabu", kolor: kolory.kolor, spodnie: kolory.kolor, herb: true });
  if (o.gora !== "garnitur") delete o.krawat;
  if (p.czapka !== "auto") o.czapka = p.czapka;
  if (p.szalik !== "auto") o.szalik = p.szalik === "tak";
  if (p.pompon) o.pompon = p.pompon === "tak";
  return o;
}

/** Ubiór członka sztabu. Trener w Ekstraklasie i pucharach UEFA: garnitur albo płaszcz (z osoby i pogody), część w dresie
 *  klubowym; w niższych ligach dres klubowy / kurtka. Asystenci, trener bramkarzy, analityk: dres lub kurtka sztabu. Lekarz i
 *  fizjoterapeuta: kamizelka (zawodowe rozgrywki) albo kurtka sztabu z napisem i torba medyczna. Kierownik: kurtka sztabu, notatnik. */
export function ubiorSztabu(osoba: OsobaUbioru, rola: RolaSztabuLawki, w: WarunkiUbioru, reg: RegulaminLawki, kolory: { kolor: string; dodatek: string; barwy?: [string, string] }): UbiorSztabu {
  const T = temperaturaOdczuwalna(w), x = u(osoba.id, "styl"), y = u(osoba.id, "warstwa");
  const zawodowe = reg.rozgrywki === "uefa" || reg.rozgrywki === "reprezentacja" || reg.rozgrywki === "ekstraklasa";
  const zimno = T < 6, chlodno = T < 13, upal = w.temp >= 26, deszcz = w.opad === "deszcz";
  const zr = [zrodloUbioru("uefa44")];
  const baza = (gora: GoraSztabu, k = kolory.kolor): UbiorSztabu => ({ rola, gora, kolor: k, dodatek: kolory.dodatek, ...(kolory.barwy ? { barwyKlubu: kolory.barwy } : {}), spodnie: k, herb: true, czapka: zimno && y < (T < 2 ? 0.8 : 0.45) ? "zimowa" : "brak", szalik: zimno && y < 0.3, rekawiczki: T < 2 && y < 0.75, akcesoria: [], zrodla: zr });
  let ub: UbiorSztabu;
  if (rola === "trener") {
    if (zawodowe && x < 0.62) { // garnitur (krawat albo bez), w zimnie płaszcz na garnitur
      const plaszcz = chlodno && y < 0.8;
      ub = !plaszcz && upal ? baza("polo") : { ...baza(plaszcz ? "plaszcz" : "garnitur", ["#1c1f26", "#2b2f38", "#14161b", "#3a3530"][h32(osoba.id) % 4]), herb: false, spodnie: "#1c1f26" };
      if (!plaszcz && !upal && u(osoba.id, "krawat") < 0.45) ub.krawat = kolory.dodatek;
    } else if (zawodowe && x < 0.8) ub = baza(zimno ? "kurtkaSztabu" : upal ? "polo" : "bluzaSztabu");
    else ub = baza(zimno || deszcz ? "kurtkaSztabu" : upal ? "polo" : "dres");
    if (x > 0.9 && !zimno) ub.czapka = "z daszkiem";
    ub.akcesoria = u(osoba.id, "tablica") < 0.2 ? ["tablicaTaktyczna"] : [];
  } else if (rola === "lekarz" || rola === "fizjoterapeuta" || rola === "masazysta") {
    // 2.2.0: w chłodzie (< 13 °C), deszczu i śniegu kurtka z tym samym napisem — kamizelka zostawiała gołe ręce na mrozie (MODEL)
    const napis = rola === "lekarz" ? "LEKARZ" : rola === "fizjoterapeuta" ? "FIZJOTERAPEUTA" : "MASAŻYSTA";
    ub = { ...baza(zimno || deszcz || w.opad === "snieg" || (chlodno && zawodowe && rola !== "masazysta") ? "kurtkaMedyczna" : T >= 18 ? "polo" : zawodowe && rola !== "masazysta" ? "kamizelkaMedyczna" : "dres"), napis }; // 2.2.0: w cieple koszulka z napisem funkcji zamiast pikowanej kamizelki
    ub.akcesoria = rola === "masazysta" ? ["bidony"] : ["torbaMedyczna"];
  } else if (rola === "analityk") { ub = baza(chlodno ? "kurtkaSztabu" : "bluzaSztabu"); ub.akcesoria = reg.tablet ? ["tablet"] : ["notatnik"]; }
  else if (rola === "kierownik") { ub = baza(chlodno || deszcz ? "kurtkaSztabu" : "polo"); ub.akcesoria = ["notatnik"]; }
  else if (rola === "sprzetowy") { ub = baza(chlodno ? "kurtkaSztabu" : "dres"); ub.akcesoria = ["bidony"]; }
  else { ub = baza(zimno || deszcz ? "kurtkaSztabu" : upal ? "polo" : "dres"); if (rola === "asystent" && u(osoba.id, "notes") < 0.6) ub.akcesoria = reg.tablet && u(osoba.id, "tab") < 0.4 ? ["tablet"] : ["notatnik"]; }
  if (deszcz && (rola === "trener" || rola === "kierownik") && ub.gora !== "plaszcz" && ub.gora !== "kurtkaSztabu" && ub.gora !== "kurtkaMedyczna") { ub.gora = "kurtkaSztabu"; ub.kolor = kolory.kolor; ub.herb = true; delete ub.krawat; }
  if (T < -2 && rola !== "trener") ub.akcesoria.push("koc");
  const pref = rola === "trener" ? PREF_STROJU.get(osoba.id) : undefined;
  if (pref) ub = zPreferencja(ub, pref, T, deszcz, upal, kolory, osoba.id);
  if (ub.gora === "kamizelkaMedyczna" || ub.gora === "kurtkaMedyczna") ub.zrodla = [...zr]; // oznaczenie personelu medycznego: praktyka (UEFA art. 57.01 — lekarz na ławce); przepisu o kolorze kamizelki nie znaleziono
  return ub;
}

// ————————————————————————————— ławka (wyposażenie wg stadionu) —————————————————————————————
export interface WyposazenieLawki {
  typ: "lawkaDrewniana" | "wiataProsta" | "wiataAkrylowa" | "foteleStadionowe";
  zadaszona: boolean; podgrzewane: boolean; miejsc: number;
  koce: number; bidony: number; tablet: boolean; skrzynkaNapojow: boolean;
  opis: string;
}
/** Ławka wg rozgrywek i pogody: Ekstraklasa/UEFA — akrylowa wiata z kubełkowymi fotelami (w mrozie podgrzewane), niższe
 *  ligi — prosta wiata z ławką, w klasach okręgowych bywa ławka bez dachu (regulaminy ZPN wymagają zadaszonych miejsc). */
export function wyposazenieLawki(reg: RegulaminLawki, w: WarunkiUbioru, klucz: string): WyposazenieLawki {
  const T = temperaturaOdczuwalna(w), miejsc = reg.rezerwowych + reg.osobFunkcyjnych;
  const zaw = reg.rozgrywki === "uefa" || reg.rozgrywki === "reprezentacja" || reg.rozgrywki === "ekstraklasa";
  const typ: WyposazenieLawki["typ"] = zaw ? "foteleStadionowe" : reg.rozgrywki === "1liga" || reg.rozgrywki === "2liga" ? "wiataAkrylowa" : reg.rozgrywki === "zpn" && u(klucz, "lawka") < 0.25 ? "lawkaDrewniana" : "wiataProsta";
  const podgrzewane = zaw && T < 8;
  const koce = T < 3 ? Math.round(reg.rezerwowych * (podgrzewane ? 0.35 : 0.7)) : 0;
  const bidony = w.temp >= 25 ? reg.rezerwowych + 4 : Math.max(6, Math.round(reg.rezerwowych * 0.8));
  const opis = `${typ === "foteleStadionowe" ? `wiata z kubełkowymi fotelami${podgrzewane ? " (podgrzewane)" : ""}` : typ === "wiataAkrylowa" ? "akrylowa wiata z krzesełkami" : typ === "wiataProsta" ? "prosta wiata z ławką" : "drewniana ławka"}, ${odm(miejsc, "miejsce", "miejsca", "miejsc")}${koce ? `, ${odm(koce, "koc", "koce", "koców")}` : ""}, ${odm(bidony, "bidon", "bidony", "bidonów")}${reg.tablet ? ", tablet analityka" : ""}`;
  return { typ, zadaszona: typ !== "lawkaDrewniana", podgrzewane, miejsc, koce, bidony, tablet: reg.tablet, skrzynkaNapojow: true, opis };
}

// ————————————————————————————— strefa techniczna —————————————————————————————
export const ZASADY_STREFY = [
  { zasada: "Tylko jedna osoba naraz może przekazywać wskazówki taktyczne ze strefy technicznej.", zrodlo: "ifab1_9" as KluczZrodlaUbioru },
  { zasada: "Strefa sięga 1 m za siedziska z boków i do 1 m od linii bocznej; liczbę osób określa regulamin rozgrywek.", zrodlo: "ifab1_9" as KluczZrodlaUbioru },
  { zasada: "Sędzia karze osoby funkcyjne żółtą i czerwoną kartką (od 2019/20); wykluczony idzie na trybuny. Gdy winnego nie da się wskazać, kartkę dostaje pierwszy trener.", zrodlo: "ifab5" as KluczZrodlaUbioru },
  { zasada: "Komunikacja elektroniczna osób funkcyjnych dozwolona w sprawach zdrowia zawodników i taktyki — tylko małe urządzenia (tablet, słuchawki).", zrodlo: "ifab4_5" as KluczZrodlaUbioru },
  { zasada: "Zmiana przy linii środkowej; w rozgrywkach z sędzią technicznym — z elektroniczną tablicą, niżej sygnalizuje sędzia.", zrodlo: "ifab1_9" as KluczZrodlaUbioru },
] as const;

/** Kto instruuje w danej chwili (jedna osoba naraz — IFAB 1.9): zwykle trener, czasem asystent (gdy trener siedzi/rozmawia). */
export function instruujacy(klubId: string, minuta: number): "trener" | "asystent" {
  return u(klubId, `instr${Math.floor(minuta / 6)}`) < 0.82 ? "trener" : "asystent";
}

/** Zdarzenie ze strefy (deterministyczne z meczu i minuty, rzadkie): upomnienie, żółta lub czerwona kartka dla sztabu. */
export function zdarzenieStrefy(klucz: string, klubId: string, minuta: number, emocje = 0.5): { typ: "upomnienie" | "zolta" | "czerwona"; kto: RolaSztabuLawki; tekst: string; zrodlo: string } | null {
  const x = u(`${klucz}:${klubId}`, `strefa${minuta}`);
  const p = 0.0016 + emocje * 0.0024; if (x >= p) return null;
  const y = x / p, kto: RolaSztabuLawki = u(klucz, `kto${minuta}`) < 0.7 ? "trener" : "asystent";
  const typ = y < 0.12 ? "czerwona" : y < 0.55 ? "zolta" : "upomnienie";
  const kt = NAZWA_ROLI_SZTABU[kto];
  const tekst = typ === "czerwona" ? `${kt[0].toUpperCase() + kt.slice(1)} wyrzucony ze strefy technicznej — czerwona kartka, mecz dokończy z trybun.` : typ === "zolta" ? `Żółta kartka dla ${kto === "trener" ? "trenera" : "asystenta trenera"} za wyjście ze strefy technicznej i protesty.` : `Sędzia technik upomina ławkę — tylko jedna osoba może instruować ze strefy.`;
  return { typ, kto, tekst, zrodlo: zrodloUbioru("ifab5") };
}

/** Pełny opis ławki jednej drużyny na mecz (do 3D, zdjęcia drużyny i transmisji). */
export interface LawkaDruzyny {
  regulamin: RegulaminLawki; sztab: { rola: RolaSztabuLawki; id: string; ubior: UbiorSztabu }[];
  kolorSztabu: { kolor: string; dodatek: string }; znacznik: string; wyposazenie: WyposazenieLawki; /** 1.6.3: marka odzieży sztabu i ławki (dresy, kurtki, puchówki) = producent z umowy klubu */ marka: string;
}
export function lawkaDruzyny(o: { klubId: string; barwy: [string, string]; stroj: StrojUbioru; rywal: StrojUbioru; sedziowie: string[]; bramkarze?: string[]; warunki: WarunkiUbioru; szczebel: string; uefa?: boolean; reprezentacja?: boolean; sparing?: boolean; uSiebie?: boolean; klucz?: string; osobySztabu?: Partial<Record<RolaSztabuLawki, { id: string; wiek?: number; dna?: number }>> }): LawkaDruzyny {
  const reg = regulaminLawki(rozgrywkiLawki(o.szczebel, o));
  const zaw = [o.stroj.koszulka, o.rywal.koszulka, ...(o.bramkarze ?? [])];
  const ks = kolorSztabu(o.barwy, zaw, o.sedziowie);
  const zn = znacznikiMeczu(o.uSiebie === false ? o.rywal : o.stroj, o.uSiebie === false ? o.stroj : o.rywal, [...o.sedziowie, ...(o.bramkarze ?? [])], o.warunki.organizator);
  const sztab = sztabNaLawce(o.klubId, reg).map((rola) => { const os = o.osobySztabu?.[rola] ?? { id: `${o.klubId}:${rola}` }; return { rola, id: os.id, ubior: ubiorSztabu(os, rola, o.warunki, reg, ks) }; });
  return { regulamin: reg, sztab, kolorSztabu: ks, marka: producentOdziezy(o.stroj), znacznik: o.uSiebie === false ? zn.gosc : zn.dom, wyposazenie: wyposazenieLawki(reg, o.warunki, o.klucz ?? o.klubId) };
}

/** Jasność koloru (pomocniczo dla UI: kolor napisu na kamizelce). */
export const napisNaKolorze = (k: string) => (jasnosc(k) > 0.55 ? "#111111" : "#f4f4f4");
