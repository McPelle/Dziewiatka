// Hasła opraw — WYMYŚLONE, kompozycyjne (szablon × sloty × pas dolny), bez wulgaryzmów i polityki. Sloty biorą
// tożsamość klubu (krótka nazwa, przydomek, miasto, rok założenia, barwy) i okazję (lata, legenda, rywal).
// Szablon, którego slotu nie da się pewnie wypełnić (np. brak dopełniacza miasta), jest pomijany — bez złych końcówek.
import { dopKlubu } from "../odmiana";
import type { Klub, StanGry } from "../types";
import type { Los } from "./los";
import { dopMiasta, duza, lat, rzymskie, wg } from "./tekst";
import type { TozsamoscKlubu } from "./tozsamosc";
import type { Okazja, TypOkazji } from "./typy";

export interface Sloty { [k: string]: string | number | undefined | null }

/** Wypełnia szablon; zwraca null, gdy któregoś slotu brak. */
export function wypelnij(szablon: string, sl: Sloty): string | null {
  let brak = false;
  const t = szablon.replace(/\{(\w+)\}/g, (_, k: string) => { const v = sl[k]; if (v == null || v === "") { brak = true; return ""; } return String(v); });
  return brak ? null : t;
}

/** Dopełniacz pełnej nazwy klubu — tylko gdy pewny (odmiana.ts zmieniła nazwę albo nazwa zaczyna się od skrótu). */
export function dopPewny(k: Pick<Klub, "nazwa">): string | null {
  const d = dopKlubu(k.nazwa);
  if (d !== k.nazwa) return d;
  return /^[A-ZŁŚŻ]{2,}\b/.test(k.nazwa) ? k.nazwa : null; // „GKS Tychy”, „KS Wiązownica” — nieodmienne
}

export function slotyKlubu(s: StanGry, k: Klub, tz: TozsamoscKlubu, rywal?: Klub, rtz?: TozsamoscKlubu, ok?: Okazja): Sloty {
  const r = tz.rodzaj;
  return {
    K: tz.K, KD: dopPewny(k), M: tz.miasto, MD: tz.miastoD, P: tz.przydomek, ROK: tz.rok, LAT: tz.wiek && tz.wiek > 0 ? tz.wiek : undefined,
    LATW: tz.wiek && tz.wiek > 0 ? `${tz.wiek} ${lat(tz.wiek)}` : undefined, RZYM: tz.wiek && tz.wiek > 0 && tz.wiek <= 150 && tz.wiek % 10 === 0 ? rzymskie(tz.wiek) : undefined,
    BARWY: tz.barwyNazwa.includes("-") ? tz.barwyNazwa : undefined, BARWYD: tz.barwyNazwa.includes("-") ? duza(tz.barwyNazwa) : undefined,
    TERAZ: s.sezon, SEZON: `${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}`,
    nasz: wg(r, "nasz", "nasza", "nasze", "nasi"), Nasz: wg(r, "Nasz", "Nasza", "Nasze", "Nasi"), ukochany: wg(r, "ukochany", "ukochana", "ukochane", "ukochani"),
    jedyny: wg(r, "jedyny", "jedyna", "jedyne", "jedyni"), wielki: wg(r, "wielki", "wielka", "wielkie", "wielcy"), gra: wg(r, "gra", "gra", "gra", "grają"),
    R: rtz?.K, RD: rywal ? dopPewny(rywal) : undefined, MR: rywal?.miasto, MRD: rywal ? dopMiasta(rywal.miasto) : undefined,
    LIMIE: ok?.legenda?.imie, LNAZW: ok?.legenda?.nazwisko, NR: ok?.legenda?.numer, LMECZE: ok?.legenda?.mecze, LSEZONY: ok?.legenda?.sezony,
    LIGA: ok?.liga,
  };
}

// ——— banki szablonów ———
const OGOLNE = [
  "{K} — duma {MD}", "Jedno serce, jeden klub — {K}", "Zawsze wierni — {K}", "{K} ponad wszystko", "Gdzie {K}, tam my", "Ta miłość nie zna ligi", "Liga nieważna — ważne barwy",
  "Wierni barwom od {ROK}", "{ROK} — tu zaczęła się nasza historia", "Tu rodzi się wiara", "Kochamy Cię, {K}", "{P} — to brzmi dumnie", "{M} pamięta, {M} śpiewa",
  "Barwy {KD} — barwy naszego życia", "Dla {KD} do ostatniego tchu", "Z ojca na syna — {K}", "Nasz klub, nasze miasto, nasza historia", "Bez względu na pogodę i tabelę",
  "Nie dla sławy — dla barw", "Wszędzie z Tobą, {K}", "Trybuna pamięta każdą minutę", "Stąd jesteśmy, tu zostaniemy", "Jesteśmy głosem {MD}", "Wiara, która nie zna spadków",
  "Naszą siłą jest wierność", "Sercem i gardłem — {K}", "Herb na sercu, {M} w duszy", "{BARWYD} — kolory naszej wiary", "Od {ROK} roku w tych samych barwach",
  "{LATW} wiary i ani dnia przerwy", "{Nasz} {K}, nasza duma", "Jesteśmy, byliśmy, będziemy — {K}", "Trybuna to nasz drugi dom", "Kto raz pokochał, ten zostaje — {K}",
  "Śpiewamy dla Ciebie, {K}", "{M}, {ROK}, {K} — reszta to szczegóły", "Mała ojczyzna, wielka miłość", "Na dobre i na złe — {K}", "Wiara silniejsza niż wynik",
  "Ten herb się nosi z dumą", "Każda kolejka to nasze święto", "Pokolenia trybun — jedna pieśń", "{P} na zawsze", "Ziemia {MD} — serce {KD}", "Tylko {K}, tylko {M}",
];
const START = ["Nowy sezon — ta sama miłość", "Znów razem — ruszamy po swoje", "Pierwszy gwizdek, ta sama wiara", "Jedziemy z tym, {K}!", "Wakacje się skończyły — {K} wraca",
  "Czekaliśmy całe lato", "Od zera, z pełnym sercem", "Nowe rozdanie, stare barwy"];
const KONIEC = ["Dziękujemy za ten sezon", "Do zobaczenia latem — {K} zawsze", "Sezon się kończy, miłość nie", "Każdy mecz z Wami był świętem", "Dziękujemy, chłopaki — do sierpnia!",
  "Do zobaczenia w sierpniu"];
const DERBY_MIASTO = ["To nasze miasto, nasze derby", "Derby wygrywa serce", "Dziś liczy się tylko jedno", "Derby to nie mecz — to rozliczenie", "Historia nie wybacza słabości",
  "Na derby tylko zwycięstwo", "Całe miasto patrzy — nie zawiedźcie", "Rok czekania na ten jeden wieczór", "{M} ma jedne prawdziwe barwy", "Dziś śpiewamy za dwa sezony",
  "Derby {MD} — honor nie na sprzedaż", "Pół miasta czeka na ten mecz, całe miasto go zapamięta"];
const DERBY_REGION = ["Region ma jednego króla — {K}", "{M} czy {MR}? Wszyscy wiedzą, kto tu rządzi", "Derby regionu — honor nie na sprzedaż", "Dziś liczy się tylko jedno",
  "Na derby tylko zwycięstwo", "Historia nie wybacza słabości", "Derby wygrywa serce", "Ta ziemia pamięta nasze zwycięstwa", "{M}! Dziś patrzy cała okolica"];
/** Mecz podwyższonego ryzyka (kosa) — bez słowa „derby”. */
const KOSA = ["Mecz o honor", "Dziś nie ma sentymentów — liczy się tylko wynik", "Nasza ziemia, nasze zasady", "Tu się nie przegrywa", "Honor i barwy — reszta się nie liczy",
  "Na ten mecz czekaliśmy cały sezon", "Nie oddamy ani metra", "{M} nie zapomina", "Dziś gramy o coś więcej niż trzy punkty"];
const DERBY_WYJAZD = ["Dziś {M} gra na wyjeździe, ale śpiewa jak u siebie", "Z {MD} po zwycięstwo", "Daleko od domu, blisko serca", "Wasz stadion, nasz głos"];
/** Hasła sportowej rywalizacji na derbach — od łatki 1.10 TYLKO neutralne i pozytywne (bez docinków wobec rywala). */
const DOCINKI = ["Szacunek dla rywala, serce dla barw", "Derby to święto całego regionu", "Niech dziś wygra futbol — i nasze barwy", "{M} śpiewa od pierwszej minuty",
  "Rywalizacja na boisku, kultura na trybunach", "Derby mają historię — dziś piszemy jej nowy rozdział", "Na derby całym sercem", "Walczcie o każdy metr — my śpiewamy za was",
  "Dziś cały stadion w naszych barwach", "Wielki mecz zasługuje na wielki doping"];
const JUBILEUSZ = ["{LATW} {KD}", "{ROK}–{TERAZ}: {LATW} historii", "{LATW} i ani dnia bez wiary", "Sto lat, {K}!", "Pokolenia przemijają — {K} trwa", "{RZYM} — {LATW} legendy",
  "Od {ROK} roku w tych samych barwach", "Urodziny {KD} — świętuje całe miasto", "{LATW} — a my dopiero się rozkręcamy", "{LATW} na karku, jeden herb w sercu",
  "Wszystkiego najlepszego, {K}!", "{ROK} — {TERAZ}. Ciąg dalszy nastąpi"];
const AWANS = ["Wróciliśmy tam, gdzie nasze miejsce", "Awans to dopiero początek", "Nowa liga, ta sama wiara", "Wyżej i wyżej — {K}", "Dziękujemy za awans — teraz po więcej",
  "Liga wyżej, gardła głośniej", "Szczebel wyżej, serce to samo"];
const MISTRZ = ["Mistrzowie! Ten tytuł jest nasz", "Na tę chwilę czekaliśmy latami", "Mistrz jest jeden — {K}", "Złoty sezon, złote serca"];
const LEGENDA = ["Dziękujemy, {LIMIE} {LNAZW}!", "{LIMIE} {LNAZW} — legenda {KD}", "{LMECZE} meczów w naszych barwach — dziękujemy", "Numer {NR} zostaje w naszych sercach",
  "Legendy nie odchodzą — {LNAZW} na zawsze", "{LSEZONY} sezonów, jedno serce — {LNAZW}", "Twoja koszulka, nasza historia — {LNAZW}", "Dziękujemy za każdy metr murawy, {LIMIE}!",
  "{NR} — numer, który znaczy więcej", "Odchodzisz z boiska, nie z trybun — {LNAZW}"];
const LEGENDA_KAPITAN = ["Kapitanie, dziękujemy!", "Opaska zostaje w sercach — dzięki, Kapitanie {LNAZW}"];
const ZGODA = ["{K} & {R} — zgoda na wieki", "Przyjaźń ponad kilometrami", "Dwa kluby, jedna rodzina", "Bracia z {MRD} — witamy w domu", "Razem od lat — {M} i {MR}",
  "Szaliki pół na pół, serca na całość", "Zgoda nie zna tabeli", "Przyjaciół poznaje się na wyjazdach", "{M} i {MR} — jedna trybuna", "Witajcie, przyjaciele z {MRD}!"];
const WIELKI = ["Dziś piszemy historię", "Na takie mecze czeka się latami", "Nie boimy się nikogo", "Faworyt? U nas nie ma faworytów", "{M} wita gości — ale punktów nie oddaje",
  "Dawid też miał procę", "Mały klub, wielkie serce", "Pokażcie im, jak gra {M}"];
const PUCHAR = ["Puchar ma swoją magię", "Dziś piszemy historię", "Jeden mecz, jedno marzenie", "Puchar to nasza szansa — {K} nie pęka", "Na takie mecze czeka się latami",
  "Z pucharem w sercu", "Następna runda jest nasza"];
const PAMIEC = ["[*] Zawsze z nami na trybunie", "Twój głos wciąż tu słychać", "Odszedłeś z trybuny, nie z naszych serc", "[*] Pamiętamy — {K} pamięta", "Twoje miejsce w młynie czeka"];

const PAS_DOLNY = ["Kibice {KD}", "{M} • {ROK}", "Zawsze wierni", "Wierni do końca", "Wspólnie od pokoleń", "My jesteśmy {K}", "Trybuna {MD}",
  "{BARWYD} serca", "Gdzie {K}, tam my", "Bez względu na wynik", "{P}", "Śpiewa cała trybuna", "Razem silniejsi", "Dla miasta, dla barw", "Ta wiara nie gaśnie"];

const BANK: Record<TypOkazji, string[]> = {
  derby: [], jubileusz: JUBILEUSZ, awans: AWANS, pozegnanie_legendy: LEGENDA, start_sezonu: START, koniec_sezonu: KONIEC, zgoda: ZGODA, wielki_mecz: WIELKI, puchar: PUCHAR,
  pamiec: PAMIEC, mistrzostwo: MISTRZ, utrzymanie: ["Zostajemy! Walczcie do końca", "Utrzymanie to nasz cel — gramy do ostatniej kolejki"], prezentacja: OGOLNE,
};

/** 2.2.0: hasła składane z historii i miasta klubu — zapas, gdy gotowe się skończą (żadne hasło nie wraca). Trzy człony, każdy poprawny z każdym. */
const POCZ = ["Od {ROK} roku", "Przez {LATW}", "Z ojca na syna", "W deszczu i w słońcu", "Od dziecka", "Na dobre i na złe", "W każdej lidze", "Po ostatni gwizdek", "Dzień po dniu", "Całym sercem", "Jednym głosem", "U siebie i na wyjeździe", "Mimo wszystko", "Kolejka po kolejce", "Ramię w ramię", "Bez wielkich słów", "Pod jednym herbem", "Zimą i latem", "Na każdym stadionie", "Dopóki starczy sił", "Gdy cichnie stadion", "Zawsze razem", "Od pierwszej minuty", "Pokolenie po pokoleniu"];
const RDZEN = ["wierni barwom", "śpiewamy dla {KD}", "z herbem na sercu", "razem z drużyną", "stoimy za Wami", "niesiemy tę samą pieśń", "piszemy tę historię", "kochamy te barwy", "budujemy tę trybunę", "bronimy honoru {MD}", "nosimy ten herb", "wierzymy w ten klub", "wracamy na trybuny", "pamiętamy o tych przed nami", "zdzieramy gardła", "jedziemy za drużyną", "strzeżemy tej tradycji", "czekamy na gola", "nie odpuszczamy", "gramy razem z Wami", "trzymamy ten płot", "bijemy w bębny", "dodajemy sił", "jesteśmy z Wami"];
const FINAL = [" — dziś i zawsze", " — {M}", " — tak nas wychowano", " — głośniej niż wczoraj", " — do końca", " — za miasto", " — dla tych barw", " — i jeszcze dalej"];
/** Hasło z członów, z których żaden nie padł w tym klubie w tym sezonie; gdy zapas się skończy — null (oprawa jest samym obrazem). */
function zlozone(L: Los, sl: Sloty, uzyte: Set<string>, czlony: Set<string>): WybraneHaslo | null { const P = L.tasuj(POCZ).filter((x) => !czlony.has(x)), R = L.tasuj(RDZEN).filter((x) => !czlony.has(x)), F = ["", ...L.tasuj(FINAL).filter((x) => !czlony.has(x))]; for (const a of P) for (const b of R.slice(0, 6)) { const c = L.szansa(0.45) ? F[1] ?? "" : "", t = wypelnij(`${a} ${b}${c}`, sl); if (t && !uzyte.has(t)) return { glowne: t, docinka: false, szablon: t, czlony: [a, b, c].filter(Boolean) }; } return null; }

export interface WybraneHaslo { glowne: string; pas?: string; docinka: boolean; szablon: string; /** 2.2.0: człony (szablony) zużyte w sezonie klubu */ czlony?: string[] }

/** 2.2.0: powiedzenie bez nazwy klubu dostaje podpis (klub, miasto, przydomek albo rok), więc to samo płótno nie stanie na dwóch stadionach. */
function podpisane(L: Los, w: string, sl: Sloty): string {
  const p = L.tasuj(["{K}", "{M}", "{P}", "od {ROK} roku"]).map((x) => wypelnij(x, sl)).find((x) => !!x && !w.includes(x) && w.length + x.length <= 54); if (!p) return w; /* długie hasło zostaje bez podpisu — musi się zmieścić na płótnie */
  return /[!?.]$/.test(w) ? `${w} ${duza(p)}!` : / — /.test(w) ? `${w}. ${duza(p)}!` : `${w} — ${p}`;
}
/** Hasła już użyte — z podpisem i bez niego (to samo powiedzenie z innym podpisem też jest powtórką). */
function bezPodpisow(uzyte: Set<string>, sl: Sloty): Set<string> {
  const o = new Set(uzyte), p = ["{K}", "{M}", "{P}", "od {ROK} roku"].map((x) => wypelnij(x, sl)).filter((x): x is string => !!x), kon = p.flatMap((x) => [` — ${x}`, `. ${duza(x)}!`, ` ${duza(x)}!`]);
  for (const u of uzyte) for (const k of kon) if (u.endsWith(k)) o.add(u.slice(0, -k.length)); return o;
}
/** Losuje hasło dla okazji (z pasem dolnym albo bez). `uzyte` — podpisy haseł już pokazanych przez klub. */
export function haslo(L: Los, okazja: Okazja, sl: Sloty, o: { wyjazd?: boolean; tenSamOsrodek?: boolean; docinki?: boolean; pas?: boolean; uzyte?: Set<string>; /** człony użyte przez klub w tym sezonie — nie wracają */ czlony?: Set<string>; /** udział opraw bez hasła (sam obraz, herb, barwy) */ bezHasla?: number }): WybraneHaslo {
  const czl = o.czlony ?? new Set<string>();
  let pula: string[] = []; const uz = bezPodpisow(o.uzyte ?? new Set(), sl);
  let docinka = false;
  if (okazja.typ === "derby") {
    const kosa = /ryzyka|kosa|zerwana/i.test(okazja.opis);
    if (o.docinki && L.szansa(0.35)) { pula = DOCINKI.filter((x) => !kosa || !/derb/i.test(x)); docinka = true; }
    else if (kosa) pula = o.wyjazd ? [...KOSA, "Daleko od domu, blisko serca", "Wasz stadion, nasz głos"] : KOSA;
    else pula = o.wyjazd ? [...DERBY_WYJAZD, ...DERBY_REGION] : o.tenSamOsrodek ? DERBY_MIASTO : DERBY_REGION;
  } else if (okazja.typ === "pozegnanie_legendy") pula = okazja.legenda?.kapitan ? [...LEGENDA, ...LEGENDA_KAPITAN] : LEGENDA;
  else pula = BANK[okazja.typ] ?? OGOLNE;
  // dorzucamy trochę haseł tożsamości, żeby okazja nie zawsze brzmiała tak samo
  if (!docinka && (okazja.typ === "start_sezonu" || okazja.typ === "koniec_sezonu" || okazja.typ === "wielki_mecz") && L.szansa(0.25)) pula = [...pula, ...OGOLNE];
  const wolne = L.tasuj(pula).map((t) => ({ t, w: wypelnij(t, sl) })).filter((x): x is { t: string; w: string } => !!x.w);
  const swieze = wolne.filter((x) => !uz.has(x.w) && !czl.has(x.t));
  const bez = !!o.bezHasla && okazja.typ !== "pozegnanie_legendy" && okazja.typ !== "pamiec" && L.szansa(o.bezHasla), wlasne = L.szansa(0.7) ? swieze.find((x) => x.t.includes("{")) : undefined /* 2.2.0: częściej z nazwą, miastem albo rokiem klubu — wspólne powiedzenia rzadziej stoją na kilku stadionach */, sz = bez ? undefined : wlasne ?? swieze[0], zl = bez || sz ? null : zlozone(L, sl, uz, czl); // gotowe hasła zużyte — nowe z niewykorzystanych członów
  const wyb = sz ? { t: sz.t, w: sz.t.includes("{") ? sz.w : podpisane(L, sz.w, sl) } : (zl ? { t: zl.szablon, w: podpisane(L, zl.glowne, sl) } : { t: "", w: "" }); // bez hasła: sam obraz
  let pas: string | undefined, pasT: string | undefined;
  if (o.pas) {
    const q = L.tasuj(PAS_DOLNY).filter((t) => !czl.has(t)).map((t) => ({ t, w: wypelnij(t, sl) })).find((x) => !!x.w && x.w !== wyb.w);
    if (q) { pas = q.w!; pasT = q.t; }
  }
  return { glowne: wyb.w, pas, docinka, szablon: wyb.t, czlony: [...(zl?.czlony ?? (wyb.t ? [wyb.t] : [])), ...(pasT ? [pasT] : [])] };
}
