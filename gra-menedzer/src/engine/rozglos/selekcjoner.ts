// P106 — rozmowa z selekcjonerem (oba tryby; jeden moduł, warstwa odczytu nad generatorem reprezentacji).
//  • Kariera zawodnika: gracz-piłkarz pyta selekcjonera o szanse powołania albo o to, czemu go pominięto; selekcjoner
//    odpowiada z werdyktu sztabu (generatorReprezentacji/powolania.ts → werdyktSztabu), czyli TĄ SAMĄ oceną, którą wybiera
//    kadrę (pula.ts → ocenaKandydata / skladnikiOceny): forma, gra w klubie (mecze w sezonie), szczebel ligi, umiejętności na
//    tle konkurentów na pozycji, wiek/rocznik i potencjał (kadry młodzieżowe), uraz, kwalifikacja (obywatelstwo, federacja).
//  • Kariera menedżera: selekcjoner dzwoni do trenera klubu w sprawie jego zawodnika — informuje o powołaniu i zasadach
//    zwolnienia albo pyta o zawodnika z szerokiej listy obserwowanych; przy zgrupowaniu poza oknem FIFA klub może poprosić
//    o pozostawienie zawodnika (akcja istniejąca: zwolnienia.ts → zatrzymajWKlubie / puscNaKadre, rozglos/kadra.ts).
// Rozmowa niczego nie zmienia w stanie gry (poza idempotentnym zasianiem wirtualnych roczników puli — jak rankingKadry);
// teksty są deterministyczne z ziarna kariery, zawodnika, daty i tematu (losStaly). Bez Math.random.
//
// Przepisy (tylko oficjalne; numery artykułów wg wydania RSTP 2024/2025 i RGAS 2020):
//  • FIFA Regulations on the Status and Transfer of Players (RSTP), zał. 1 „Release of players to association teams”:
//    – art. 1 ust. 1–2: klub MUSI zwolnić zawodnika powołanego przez federację, do której reprezentowania jest uprawniony —
//      w oknach z międzynarodowego kalendarza meczów i na turnieje finałowe (MŚ, mistrzostwa kontynentalne kadr A);
//    – art. 1 ust. 3: na mecze w terminach spoza kalendarza zwolnienie nie jest obowiązkowe;
//    – art. 1: zawodnik wraca do klubu najpóźniej 24 h po zakończeniu okresu zwolnienia (48 h, gdy kadra grała w innej
//      konfederacji niż ta, w której zarejestrowany jest klub);
//    – art. 2: klub nie dostaje rekompensaty za zwolnienie; ubezpieczenie zawodnika na czas zwolnienia zapewnia federacja;
//    – art. 3: zawodnika grającego za granicą federacja powołuje na piśmie co najmniej 15 dni przed oknem (klub dostaje kopię);
//    – art. 4: zawodnik, który z powodu urazu nie może przyjąć powołania, poddaje się na wniosek federacji badaniu jej lekarza;
//    – art. 5: zawodnik, który nie stawił się na powołanie, nie gra w klubie przez okres zwolnienia i kolejne 5 dni
//      (gra nie modeluje odmowy zawodnika — tylko informacja w rozmowie).
//  • FIFA Regulations Governing the Application of the Statutes (RGAS), art. 5–9 — kwalifikacja do reprezentacji (obywatelstwo,
//    jednorazowa zmiana federacji): lista2Reszta/obywatelstwo.ts.
//  • Kadry młodzieżowe — rocznik kategorii z regulaminów UEFA (generatorReprezentacji/dane.ts, regulaminy.ts).
//  • Zwalnianie zawodników polskich klubów na kadry młodzieżowe poza oknem FIFA — zasada MODELU gry (zwolnienia.ts: do
//    weryfikacji uchwała PZPN).
import type { StanGry, Zawodnik } from "../types";
import { KADRY, SZTABY } from "../generatorReprezentacji/dane";
import { zKrajem } from "../generatorReprezentacji/kraje";
import { werdyktSztabu, type WerdyktSztabu } from "../generatorReprezentacji/powolania";
import type { SkladnikiOceny } from "../generatorReprezentacji/pula";
import { polak } from "../generatorReprezentacji/pula";
import { losStaly, plusDni } from "../generatorReprezentacji/rozgrywki";
import { stanReprezentacji } from "../generatorReprezentacji/studio";
import type { Kat, StanReprezentacji, ZgrupowanieR } from "../generatorReprezentacji/typy";
import { POWOD_ODMOWY_KLUBU, decydujeKlubAI, klubMozeZatrzymac } from "../generatorReprezentacji/zwolnienia";
import { maObywatelstwoPolskie } from "../lista2Reszta/obywatelstwo";
import { rokJesieni } from "../kalendarz";
import { imieP, nazwiskoP } from "../generatorRozmow/odmiana";
import { plecOsoby } from "../generatorRozmow/meczZawodnika";
import { plecTrenera } from "../generatorRozmow/szatnia";
import type { LiniaRozmowy } from "../generatorRozmow/szatnia";
import { kategorieZawodnika, nazwaKadry } from "./kadra";
import { dzisIso, krotko } from "./stan";

const DNI_PO = 21; // MODEL: ile dni po zgrupowaniu rozmowa dotyczy jeszcze tego zgrupowania
const pz = (s: StanGry): StanReprezentacji | null => (s as StanGry & { reprezentacjePZPN?: StanReprezentacji }).reprezentacjePZPN ?? null;
const termin = (zg: Pick<ZgrupowanieR, "od" | "do">) => `${krotko(zg.od)}–${krotko(zg.do)}`;

export type TematSelekcjonera = "szanse" | "pominiecie";
export interface BrakKadrowy { co: keyof SkladnikiOceny; ile: number; rada: string }
export interface AnalizaSelekcjonera {
  kat: Kat; kadra: string; selekcjoner: string; werdykt: WerdyktSztabu | null;
  zg: Pick<ZgrupowanieR, "id" | "od" | "do" | "obowiazkowe" | "ogloszenie"> | null; prognoza: boolean;
  braki: BrakKadrowy[]; kwalifikacja: { ok: boolean; powod: string };
  /** gracz sam jest selekcjonerem tej kadry (kariera menedżera) — rozmowa nie ma sensu */ graczSelekcjonerem: boolean;
}

/** Rady sztabu do składników oceny (kolejność — od największego braku). */
const RADA: Record<keyof SkladnikiOceny, string> = {
  umiej: "umiejętności na tle konkurentów na pozycji — praca na treningu",
  forma: "forma w ostatnich meczach",
  gra: "regularna gra w klubie — mecze w tym sezonie",
  szczebel: "poziom rozgrywek — gra na wyższym szczeblu",
  doswiadczenie: "doświadczenie w tej kadrze — przychodzi z kolejnymi powołaniami",
  potencjal: "rozwój — w kadrach młodzieżowych sztab patrzy też na potencjał",
  wojewodzka: "występy w kadrze wojewódzkiej (droga do kadr centralnych)",
};

/** Braki względem ostatniego powołanego na pozycji (tylko składniki, w których zawodnik przegrywa; MODEL: próg 0,05). */
export function brakiKadrowe(w: WerdyktSztabu | null): BrakKadrowy[] {
  if (!w?.skladniki || !w.prog) return [];
  const out: BrakKadrowy[] = [];
  for (const k of Object.keys(RADA) as (keyof SkladnikiOceny)[]) { const d = w.prog[k] - w.skladniki[k]; if (d > 0.05) out.push({ co: k, ile: Math.round(d * 10) / 10, rada: RADA[k] }); }
  return out.sort((a, b) => b.ile - a.ile || a.co.localeCompare(b.co)).slice(0, 3);
}

/** Kwalifikacja do kadr PZPN (RGAS art. 5–9: obywatelstwo, wybór federacji) i wiek (najmłodszy wiek powołania w grze). */
export function kwalifikacjaDoKadry(s: StanGry, z: Zawodnik): { ok: boolean; powod: string } {
  if (!maObywatelstwoPolskie(z)) return { ok: false, powod: "bez obywatelstwa polskiego nie można grać w reprezentacji Polski (FIFA: kwalifikacja z obywatelstwa)" };
  if (!polak(z)) return { ok: false, powod: `wybrana inna federacja${(z as Zawodnik & { federacja?: string }).federacja ? ` (${(z as Zawodnik & { federacja?: string }).federacja})` : ""} — powrót tylko przy jednorazowej zmianie federacji (FIFA)` };
  if (!kategorieZawodnika(s, z).length) return { ok: false, powod: "za młody na kadry centralne (od U-15)" };
  return { ok: true, powod: "" };
}

/** Zgrupowanie, o którym się rozmawia: ogłoszone (do 21 dni po), inaczej najbliższe planowane (prognoza), inaczej termin „dziś”. */
function zgDla(st: StanReprezentacji, kat: Kat, dzis: string): { zg: ZgrupowanieR; prognoza: boolean } {
  const granica = plusDni(dzis, -DNI_PO);
  const kadry = st.zgrupowania.filter((x) => x.kat === kat);
  const ogl = kadry.filter((x) => x.powolani && x.ogloszenie <= dzis && x.do >= granica).sort((a, b) => b.od.localeCompare(a.od))[0];
  if (ogl) return { zg: ogl, prognoza: false };
  const nast = kadry.filter((x) => x.od >= dzis).sort((a, b) => a.od.localeCompare(b.od))[0];
  if (nast) return { zg: nast, prognoza: true };
  return { zg: { id: `prognoza-${kat}`, kat, od: dzis, do: dzis, ogloszenie: dzis, mecze: [], obowiazkowe: false }, prognoza: true };
}

/** Analiza selekcjonera dla zawodnika (oba tryby). `kat` — wybrana kadra; bez niej: najstarsza, w której zawodnik jest
 *  powołany lub na liście rezerwowej, potem najstarsza, w której jest w szerokim gronie (miejsce ≤ 4 × limit — MODEL),
 *  wreszcie najmłodsza dostępna wiekiem. */
export function analizaSelekcjonera(s: StanGry, zid: string, kat?: Kat): AnalizaSelekcjonera | null {
  const z = s.zawodnicy[zid]; if (!z) return null;
  const st = pz(s) ? stanReprezentacji(s) : null; if (!st) return null;
  const dzis = dzisIso(s); const rJ = rokJesieni(s.sezon);
  const kw = kwalifikacjaDoKadry(s, z);
  const kats = kategorieZawodnika(s, z);
  const wynik = (k: Kat, w: WerdyktSztabu | null, zg: ZgrupowanieR | null, prognoza: boolean): AnalizaSelekcjonera => ({
    kat: k, kadra: nazwaKadry(k), selekcjoner: st.selekcjonerzy?.[k] ?? SZTABY[k].selekcjoner, werdykt: w,
    zg: zg ? { id: zg.id, od: zg.od, do: zg.do, obowiazkowe: zg.obowiazkowe, ogloszenie: zg.ogloszenie } : null, prognoza,
    braki: w && w.status !== "powolany" ? brakiKadrowe(w) : [], kwalifikacja: kw, graczSelekcjonerem: !s.karieraZawodnika && st.gracz?.kat === k,
  });
  if (!kw.ok) return wynik(kat ?? "A", null, null, true);
  const lista = kat ? [kat] : [...kats].reverse(); // od najstarszej
  const oceny = lista.map((k) => { const { zg, prognoza } = zgDla(st, k, dzis); return { k, zg, prognoza, w: werdyktSztabu(s, st, zg, rJ, zid) }; });
  const wyb = oceny.find((o) => o.w.status === "powolany" || o.w.status === "rezerwa")
    ?? oceny.find((o) => o.w.miejsce != null && o.w.miejsce <= o.w.limit * 4)
    ?? oceny[oceny.length - 1];
  return wynik(wyb.k, wyb.w, wyb.zg, wyb.prognoza);
}

// ——— teksty ———
const wybierz = (s: StanGry, klucz: string, t: readonly string[]) => losStaly(s, `p106|${klucz}`).wybierz(t);
const wolacz = (imie: string, plec: "M" | "K") => imieP(imie, "W", plec) ?? imie;
const rywaleZg = (st: StanReprezentacji, zgId: string) => {
  const zg = st.zgrupowania.find((x) => x.id === zgId); if (!zg) return "";
  const r = [...new Set(zg.mecze.map((id) => st.mecze[id]).filter(Boolean).map((m) => (m.dom === "Polska" ? m.gosc : m.dom)).filter((n) => n && n !== "Polska"))];
  return r.length ? ` Gramy ${r.length > 1 ? `${r.slice(0, -1).map(zKrajem).join(", ")} i ${zKrajem(r[r.length - 1])}` : zKrajem(r[0])}.` : "";
};
/** Uzasadnienie selekcjonera; `doZawodnika` — mówi do zawodnika (2. osoba), inaczej o nim do trenera klubu (3. osoba). */
function zdanieBrakow(a: AnalizaSelekcjonera, doZawodnika: boolean): string {
  const w = a.werdykt; if (!w) return "";
  if (w.status === "niedostepny") return w.powod === "kontuzja" ? "Najpierw zdrowie — kontuzjowanych nie powołujemy, lekarz kadry musi dać zielone światło."
    : `W tym terminie ${doZawodnika ? "jesteś potrzebny" : "jest potrzebny"} w starszej kadrze — dwóch zgrupowań naraz się nie da.`;
  if (w.status === "pozaPula") return `${doZawodnika ? "Nie ma cię" : "Nie ma go"} w puli tej kadry — rocznik albo klub poza naszymi rozgrywkami.`;
  const poz = w.miejsce ? `Na ${doZawodnika ? "twojej" : "jego"} pozycji powołujemy około ${w.limit}, ${doZawodnika ? "ty jesteś" : "on jest"} teraz ${w.miejsce}. na ${w.naPozycji}.` : "";
  const br = a.braki.length ? ` Co poprawić: ${a.braki.map((b) => b.rada).join("; ")}.` : "";
  return `${poz}${br}`.trim();
}

/** Kariera zawodnika: gracz-piłkarz rozmawia z selekcjonerem. Zwraca linie rozmowy albo powód, czemu rozmowa się nie odbędzie. */
export function rozmowaZSelekcjonerem(s: StanGry, zid: string, temat: TematSelekcjonera = "szanse", kat?: Kat): { linie: LiniaRozmowy[]; analiza: AnalizaSelekcjonera } | string {
  const z = s.zawodnicy[zid]; if (!z) return "Brak zawodnika.";
  const a = analizaSelekcjonera(s, zid, kat); if (!a) return "Reprezentacje jeszcze nie ruszyły w tym zapisie.";
  const st = stanReprezentacji(s); const dzis = dzisIso(s);
  const sel = a.selekcjoner; const plS = plecOsoby(sel.split(" ")[0]); const plZ = plecOsoby(z.imie);
  const k = `${zid}|${dzis}|${temat}|${a.kat}`;
  const panie = plS === "K" ? "Pani selekcjoner" : `Panie ${wybierz(s, `${k}|z`, ["trenerze", "selekcjonerze"])}`;
  const ja = wolacz(z.imie, plZ);
  const linie: LiniaRozmowy[] = [{ kto: "narracja", tekst: `Telefon do sztabu kadry ${a.kadra} — rozmowa z selekcjonerem (${sel}).` }];
  const S = (t: string) => linie.push({ kto: "rozmowca", mowca: sel, tekst: t });
  const Z = (t: string) => linie.push({ kto: "zawodnik", tekst: t });
  if (!a.kwalifikacja.ok) { Z(`${panie}, czy mogę liczyć na powołanie?`); S(`${ja}, przykro mi — ${a.kwalifikacja.powod}.`); return { linie, analiza: a }; }
  const w = a.werdykt!;
  if (temat === "pominiecie") Z(wybierz(s, `${k}|p`, [`${panie}, nie ma mnie na liście ${a.kadra}. Dlaczego?`, `${panie}, ${plZ === "K" ? "chciałabym" : "chciałbym"} zrozumieć, czemu tym razem nie ${plZ === "K" ? "dostałam" : "dostałem"} powołania.`, `${panie}, co muszę zrobić, żeby wrócić do kadry?`]));
  else Z(wybierz(s, `${k}|s`, [`${panie}, jakie mam szanse na powołanie do ${a.kadra === "Polska" ? "reprezentacji" : `kadry ${a.kadra.replace("Polska ", "")}`}?`, `${panie}, czy jestem w planach na najbliższe zgrupowanie?`, `${panie}, jak sztab ocenia moją grę?`]));
  const kiedy = a.zg && a.zg.id.startsWith("prognoza") ? "" : a.zg ? ` (${termin(a.zg)})` : "";
  if (w.status === "powolany") S(`${ja}, ${a.prognoza ? `dziś ${plZ === "K" ? "byłabyś" : "byłbyś"} w kadrze` : "jesteś na liście"}${kiedy}.${a.zg ? rywaleZg(st, a.zg.id) : ""} ${wybierz(s, `${k}|pw`, ["Graj tak dalej w klubie.", `${plZ === "K" ? "Zasłużyłaś" : "Zasłużyłeś"} na to grą w klubie.`, "Liczę na ciebie, ale miejsce trzeba utrzymać formą."])}`);
  else if (w.status === "rezerwa") S(`${ja}, ${a.prognoza ? `dziś ${plZ === "K" ? "byłabyś" : "byłbyś"}` : "jesteś"} na liście rezerwowej${kiedy} — wskakujesz, jeśli ktoś wypadnie. ${zdanieBrakow(a, true)}`.trim());
  else S(`${ja}, ${a.prognoza ? "na dziś cię nie ma w kadrze" : "tym razem cię nie powołałem"}${kiedy}. ${zdanieBrakow(a, true)} ${wybierz(s, `${k}|pm`, ["Oglądamy wszystkie ligi, drzwi są otwarte.", "Patrzymy na każdy mecz — odpowiedz na boisku.", "To nie jest decyzja na zawsze."])}`.replace(/\s+/g, " ").trim());
  Z(wybierz(s, `${k}|o`, ["Rozumiem. Dziękuję za szczerość.", "Dobrze. Wezmę to do siebie.", `Dziękuję, będę ${plZ === "K" ? "pracowała" : "pracował"}.`]));
  return { linie, analiza: a };
}

/** Zasady zwolnienia zawodnika na zgrupowanie (FIFA RSTP, zał. 1) — teksty do rozmowy z klubem, bez źródeł w treści.
 *  Podstawy kolejno: art. 1 (obowiązek i terminy), art. 1 (powrót 24/48 h), art. 2 (bez rekompensaty, ubezpieczenie),
 *  art. 4–5 (uraz, zakaz gry i 5 dni). */
export function zasadyZwolnienia(zg: Pick<ZgrupowanieR, "obowiazkowe" | "kat">): string[] {
  const out: string[] = [];
  if (zg.obowiazkowe || zg.kat === "A") out.push("Termin w oknie z kalendarza FIFA albo turniej finałowy — klub musi zwolnić zawodnika.");
  else out.push("Termin poza kalendarzem FIFA — zwolnienie nie jest obowiązkowe; klub może poprosić o pozostawienie zawodnika na mecze o punkty, do startu zgrupowania.");
  out.push("Zawodnik wraca do klubu najpóźniej 24 godziny po zakończeniu zwolnienia, 48 godzin, gdy kadra grała w innej konfederacji.");
  out.push("Za zwolnienie klubowi nie przysługuje rekompensata, a ubezpieczenie zawodnika na ten czas zapewnia federacja.");
  out.push("Zawodnik, który nie stawi się na powołanie, nie może grać w klubie przez czas zwolnienia i kolejne 5 dni; przy urazie federacja może zlecić badanie lekarzowi kadry.");
  return out;
}

/** Kariera menedżera: selekcjoner w sprawie zawodnika klubu (powołanie, lista rezerwowa, obserwacja). Akcje zatrzymania /
 *  zwolnienia — istniejące (rozglos/kadra.ts: zatrzymajNaMecze / zwolnijNaKadre); tu tylko flagi, czy są dostępne. */
export function rozmowaSelekcjoneraZKlubem(s: StanGry, zid: string, kat?: Kat): { linie: LiniaRozmowy[]; analiza: AnalizaSelekcjonera; zasady: string[]; zgId?: string; mozeZatrzymac: boolean; mozePuscic: boolean } | string {
  const z = s.zawodnicy[zid]; if (!z) return "Brak zawodnika.";
  if (s.karieraZawodnika || z.klubId !== s.mojKlub) return "Selekcjoner rozmawia o zawodniku z trenerem jego klubu.";
  const a = analizaSelekcjonera(s, zid, kat); if (!a) return "Reprezentacje jeszcze nie ruszyły w tym zapisie.";
  if (!a.kwalifikacja.ok) return `Kadry PZPN: ${a.kwalifikacja.powod}.`;
  if (a.graczSelekcjonerem) return `Jesteś selekcjonerem kadry ${a.kadra} — o powołaniu decydujesz sam (Reprezentacje → Selekcjoner).`;
  const st = stanReprezentacji(s); const dzis = dzisIso(s); const w = a.werdykt!;
  const sel = a.selekcjoner; const plT = plecTrenera(s);
  const k = `${zid}|${dzis}|klub|${a.kat}`;
  const kto = `${z.imie} ${z.nazwisko}`; const ktoB = `${imieP(z.imie, "B", plecOsoby(z.imie)) ?? z.imie} ${nazwiskoP(z.nazwisko, "B", plecOsoby(z.imie)) ?? z.nazwisko}`;
  const trener = plT === "K" ? "Pani trener" : "Panie trenerze";
  const linie: LiniaRozmowy[] = [{ kto: "narracja", tekst: `Dzwoni selekcjoner kadry ${a.kadra} — ${sel}.` }];
  const S = (t: string) => linie.push({ kto: "rozmowca", mowca: sel, tekst: t });
  const T = (t: string) => linie.push({ kto: "trener", tekst: t });
  const zg = a.zg && !a.prognoza ? st.zgrupowania.find((x) => x.id === a.zg!.id) : undefined;
  const zw = zg?.zwolnieni?.find((x) => x.id === zid);
  const menedzer = !decydujeKlubAI(s, z);
  const mozeZatrzymac = !!zg && menedzer && w.status === "powolany" && !zw && klubMozeZatrzymac(zg) && dzis < zg.od;
  const mozePuscic = !!zg && menedzer && zw?.powod === POWOD_ODMOWY_KLUBU && dzis < zg.od;
  let zasady: string[] = [];
  if (zg && w.status === "powolany" && !a.prognoza) {
    zasady = zasadyZwolnienia(zg);
    S(`${trener}, dzień dobry. Powołałem ${ktoB} na zgrupowanie ${termin(zg)}.${rywaleZg(st, zg.id)} ${wybierz(s, `${k}|i`, ["Jak u niego ze zdrowiem i obciążeniem?", "Proszę o informację o jego zdrowiu przed wyjazdem.", "Chciałbym wiedzieć, w jakim jest stanie."])}`);
    T(z.kontuzja > 0 ? "Ma uraz — wyślemy dokumentację lekarzowi kadry." : `Zdrowy. W tym sezonie ${z.mecze} ${z.mecze === 1 ? "mecz" : "meczów"}${z.forma >= 1 ? ", jest w dobrej formie" : z.forma <= -1 ? ", forma ostatnio słabsza" : ""}.`);
    if (zw) S(zw.powod === POWOD_ODMOWY_KLUBU ? "Przyjmuję decyzję klubu — termin jest poza oknem FIFA, więc klub ma do niej prawo." : `Odnotowane: ${zw.powod}.`);
    else S(zasady[0].replace(/ \(FIFA RSTP.*$/, ".") + (mozeZatrzymac ? ` Jeśli klub chce go zatrzymać na mecze o punkty, proszę o decyzję przed ${krotko(zg.od)}.` : ""));
  } else if (w.status === "rezerwa" && !a.prognoza && zg) {
    S(`${trener}, ${kto} jest na liście rezerwowej na zgrupowanie ${termin(zg)}. Jeśli ktoś wypadnie, zadzwonię — proszę, żeby był gotowy.`);
    T(wybierz(s, `${k}|r`, ["Będzie gotowy.", "Rozumiem, damy znać, gdyby coś się działo ze zdrowiem."]));
  } else if (w.status === "powolany" || w.status === "rezerwa" || (w.miejsce != null && w.miejsce <= w.limit * 4)) {
    S(`${trener}, obserwujemy ${ktoB}${a.zg && !a.zg.id.startsWith("prognoza") ? ` przed zgrupowaniem ${termin(a.zg)}` : ""}. ${wybierz(s, `${k}|o`, ["Jak wygląda jego rola w zespole?", "Ile gra i jak się prowadzi?", "Proszę o kilka słów o nim."])}`);
    T(`${z.mecze} ${z.mecze === 1 ? "mecz" : "meczów"} w sezonie${z.kontuzja > 0 ? ", teraz leczy uraz" : ""}${z.forma >= 1 ? ", forma rośnie" : z.forma <= -1 ? ", forma w dołku" : ""}.`);
    S(w.status === "powolany" || w.status === "rezerwa" ? "Jest blisko kadry — zobaczymy przy najbliższych powołaniach." : zdanieBrakow(a, false) || "Jest w szerokim gronie.");
  } else {
    linie[0] = { kto: "narracja", tekst: `Dzwonisz do selekcjonera kadry ${a.kadra} (${sel}) w sprawie zawodnika.` };
    T(`Dzień dobry, chciałbym zapytać o ${ktoB} — czy jest w orbicie kadry?`);
    S(`Na razie nie. ${zdanieBrakow(a, false)} Oglądamy wszystkie ligi.`.replace(/\s+/g, " ").trim());
  }
  return { linie, analiza: a, zasady, zgId: zg?.id, mozeZatrzymac, mozePuscic };
}
