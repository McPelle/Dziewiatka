// GENERATOR TAKTYKI — asystent AUTO decyduje o wszystkim przed meczem: ustawienie (ranking formacji wg dostępnych
// zawodników, zgrania i rywala), najlepsza jedenastka tygodnia (forma z treningu, kondycja, wellness, morale, kartki,
// powroty po urazach, przepisy o młodzieżowcu i cudzoziemcach), role i zadania, ławka wg szczebla, kapitan, stałe
// fragmenty (wykonawcy, krycie przy rożnych, słupki), mentalność i instrukcje zespołowe, instrukcje pod rywala (krycie
// gwiazdy, gra na słabą stronę), plany na wynik i plan zmian — z uzasadnieniem po polsku.
// Silnik dostaje parametry przez istniejące pola taktyki (engine/taktyka.ts, data/role.ts, s.wykonawcy) — model wyniku
// meczu się nie zmienia. Szczegóły: README.md w tym katalogu.
//   planAsystenta(s, { formacja?, rywalId? }): PlanAsystenta      — czysty plan (bez zmian stanu)
//   zastosujPlan(s, plan, zakres)                                   — zapis do s.taktyka / s.wykonawcy
//   asystentTaktyki(s): string[] | null                             — hak przed kolejką (sezon.ts), null = stary automat
//   bledySkladu(s, klubId, xi, lawka)                               — kontrola przepisów (tester)
import { autoSklad, FORMACJE, FORMACJE_SLOTY, silaSkladu } from "../mecz";
import { dostepnaOpcja, najgrozniejszy, poziomOpcji, siatkaFormacji, starcieKsztaltow, zgranieTaktyczne } from "../taktyka";
import { hierarchiaKapitanow, opaskaNaBoisku } from "../kapitanowie";
import { hakMurawyMeczu } from "../murawa/hak";
import { bierOsoby, imieINazwisko, narzKlubu, zZe } from "../odmiana";
import { liczySieJakoMlodziezowiec, wymogMlodziezowca } from "../swiat";
import { dopasowanieDoSlotu } from "../../data/pozycje";
import { detale, IDX } from "../umiejetnosci";
import { formacjeAsystenta, opisFormacji, zarejestrujWarianty, WARIANTY } from "./formacje";
import { dostepniNaMecz, ocenaTygodnia, wybierzJedenastke, wybierzLawke } from "./wybor";
import { dobierzRole, instrukcjeZRol, nazwaRoli } from "./role";
import { analizujRywala, najblizszyRywal, opisStarcia, przewidywanaXI } from "./rywal";
import { obsadaSfg, ocenaWolnego, wariantRoznych } from "./sfg";
import { instrukcjeZespolu, mentalnosc, planyNaWynik } from "./instrukcje";
import { bledySkladu, przepisyMeczu, rezerwowiWProtokole } from "./przepisy";
import type { Nastawienie, PozycjaSzczegolowa, StanGry, Zawodnik } from "../types";
import type { AnalizaRywala, InstrukcjaRywal, MiejsceXI, PlanAsystenta, StanAsystenta, ZakresAuto } from "./typy";

export type { PlanAsystenta, StanAsystenta, ZakresAuto, MiejsceXI, AnalizaRywala, ObsadaSfg, Zadanie } from "./typy";
export { bledySkladu, przepisyMeczu } from "./przepisy";
export { formacjeAsystenta, opisFormacji, zarejestrujWarianty, WARIANTY } from "./formacje";
export { nazwaRoli, NAZWA_ZADANIA } from "./role";

/** Formacje „proste” — wszystko, co asystent zaproponuje trenerowi bez licencji i sztabu (klasy A/B/C). */
const PROSTE = ["4-4-2", "4-5-1", "4-3-3", "4-2-3-1", "4-4-1-1", "3-5-2", "5-3-2", "4-1-4-1"];
const NAST_TXT: Record<Nastawienie, string> = { autobus: "autobus", obronne: "obronne", zrownowazone: "zrównoważone", ofensywne: "ofensywne" };
const nz = (s: StanGry, id?: string) => (id && s.zawodnicy[id] ? imieINazwisko(s.zawodnicy[id]) : "—");
const nzw = (s: StanGry, id?: string) => (id && s.zawodnicy[id] ? s.zawodnicy[id].nazwisko : "—");
const sr = (x: number[]) => (x.length ? x.reduce((a, b) => a + b, 0) / x.length : 0);

export interface OpcjePlanu { formacja?: string; rywalId?: string; uSiebie?: boolean; puchar?: boolean }

/** Pełny plan asystenta na najbliższy mecz (bez zmian stanu gry). */
/** Plan bez ryzyka wyjątku (UI, narzędzia): przy nietypowym stanie świata zwraca null zamiast rzucać. */
export function planAsystentaBezpieczny(s: StanGry, o: OpcjePlanu = {}): PlanAsystenta | null {
  try { return planAsystenta(s, o); } catch (e) { console.warn("generatorTaktyki: plan", e); return null; }
}

export function planAsystenta(s: StanGry, o: OpcjePlanu = {}): PlanAsystenta {
  zarejestrujWarianty();
  const klubId = s.mojKlub; const k = s.kluby[klubId];
  const poziom = k?.poziom ?? 1;
  const pula = dostepniNaMecz(s, klubId, s.powolaniKlubowi ?? []);
  const oceny = new Map<string, number>(); const powodyZ = new Map<string, string[]>(); const ryzyko = new Set<string>();
  for (const z of pula) { const x = ocenaTygodnia(s, z); oceny.set(z.id, x.ocena); powodyZ.set(z.id, x.powody); if (x.ryzyko) ryzyko.add(z.id); }
  const t = s.taktyka;
  const obecna = FORMACJE[t.formacja] ? t.formacja : "4-4-2";
  // rywal i jego analiza (na tle naszej jedenastki w obecnym ustawieniu)
  const nr = o.rywalId ? { klubId: o.rywalId, uSiebie: o.uSiebie ?? true, puchar: !!o.puchar } : najblizszyRywal(s);
  const wstepna = wybierzJedenastke(s, klubId, obecna, oceny, pula);
  const rywal: AnalizaRywala | undefined = nr && s.kluby[nr.klubId] ? analizujRywala(s, nr, wstepna.sklad.map((id) => s.zawodnicy[id])) : undefined;
  const rywalXi = rywal ? przewidywanaXI(s, rywal.klubId).xi : [];
  const ment = mentalnosc(rywal);
  const nast = ment.nastawienie;
  const wA = nast === "ofensywne" ? 0.56 : nast === "obronne" ? 0.42 : nast === "autobus" ? 0.32 : 0.5, wO = 1 - wA;
  // ranking formacji
  const P = poziomOpcji(s);
  const kandydaci = o.formacja ? [o.formacja] : formacjeAsystenta().filter((f) => (P >= 3 ? true : P === 2 ? !WARIANTY[f] : PROSTE.includes(f)) || f === obecna);
  const ranking: PlanAsystenta["rankingFormacji"] = [];
  const wybory = new Map<string, ReturnType<typeof wybierzJedenastke>>();
  for (const f of kandydaci) {
    if (!FORMACJE_SLOTY[f]) continue;
    const w = wybierzJedenastke(s, klubId, f, oceny, pula); wybory.set(f, w);
    const sila = silaSkladu(s, w.sklad, f, w.sklad.length === 11);
    const zg = zgranieTaktyczne(s, f);
    let wynik = sila.atak * wA + sila.obrona * wO + zg / 100 * 2;
    const czesci: string[] = [];
    if (rywal) { const st = starcieKsztaltow(f, rywal.formacja); wynik += (st.atak - 1) * 60 * wA - (st.przeciek - 1) * 60 * wO; if (st.atak > 1.01) czesci.push("dobrze wypada na tle ustawienia rywala"); }
    const op = opisFormacji(f);
    const obronny = nast === "obronne" || nast === "autobus";
    if (obronny && op.styl.includes("obrona")) { wynik += 0.6; czesci.push("zwarta w obronie"); }
    if (obronny && op.styl.includes("kontra")) wynik += 0.3;
    if (nast === "ofensywne" && (op.styl.includes("pressing") || op.styl.includes("posiadanie"))) { wynik += 0.4; czesci.push("pozwala narzucić grę"); }
    if (f === obecna) { wynik += 1; czesci.push("zespół ją zna"); }
    else if (zg >= 60) czesci.push(`zgranie ${zg}%`);
    const dopasSr = sr(w.dopas);
    if (dopasSr >= 0.97) czesci.push("każdy gra na swojej pozycji");
    else if (dopasSr < 0.88) { wynik -= 0.5; czesci.push("kilku zawodników poza pozycją"); }
    if (w.sklad.length < 11) wynik -= 50;
    ranking.push({ nazwa: f, wynik: Math.round(wynik * 10) / 10, zgranie: zg, powod: czesci.slice(0, 3).join(", ") || op.opis });
  }
  ranking.sort((a, b) => b.wynik - a.wynik);
  const formacja = ranking[0]?.nazwa ?? obecna;
  const wyb = wybory.get(formacja) ?? wybierzJedenastke(s, klubId, formacja, oceny, pula);
  let skladIds = wyb.sklad;
  const sloty = (FORMACJE_SLOTY[formacja] ?? FORMACJE_SLOTY["4-4-2"]) as PozycjaSzczegolowa[];
  const bledy: string[] = [];
  // strażnik: wynik niezgodny z przepisami → stary dobór silnika (ten sam, którego używa AI)
  if (bledySkladu(s, klubId, skladIds).length) { skladIds = autoSklad(s, klubId, formacja, s.powolaniKlubowi); bledy.push(...bledySkladu(s, klubId, skladIds)); }
  const xi = skladIds.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  // instrukcje zespołowe (z „słupem”, murawą, szczeblem)
  const slup = xi.some((z) => z.poz === "NAP" && (detale(z)[IDX.glow] + detale(z)[IDX.sila]) / 2 >= z.umiej + 6);
  const dom = rywal ? (rywal.uSiebie ? klubId : rywal.klubId) : klubId;
  const murawaSlaba = hakMurawyMeczu(s, dom, rywal ? (rywal.uSiebie ? rywal.klubId : klubId) : undefined).gole < 0.975;
  const { ins, powody: powodyIns } = instrukcjeZespolu(s, xi, formacja, nast, rywal, { slup, murawaSlaba, poziom });
  // role i zadania
  const { role, zadania } = dobierzRole(s, xi, { formacja, sloty, nastawienie: nast, wysokaLinia: ins.liniaObrony === "wysoka", slabaStronaRywala: rywal?.slabaStrona });
  const siatka = siatkaFormacji(null, formacja);
  const miejsca: MiejsceXI[] = xi.map((z, i) => ({ slot: sloty[i] ?? (z.pozS ?? "SP"), slotId: siatka[i] ?? "", id: z.id, rola: role[i], zadanie: zadania[i], dopas: wyb.dopas[i] ?? 1, ocena: Math.round((oceny.get(z.id) ?? 0) * 10) / 10 }));
  // stałe fragmenty
  const sfg = obsadaSfg(s, xi, rywalXi, rywal, poziom);
  const naszeGlowki = xi.filter((z) => sfg.doPolaKarnego.includes(z.id)).length >= 3 && sfg.rozneStyl === "wykrecane";
  const instrukcjeZaw = dostepnaOpcja(s, "instrukcjeZaw") ? instrukcjeZRol(xi, sloty, role, zadania, { slabyBramkarz: !!rywal?.slabyBramkarz, slabyWPowietrzu: !!rywal?.slabyWPowietrzu, naszeGlowki, slabaStronaRywala: rywal?.slabaStrona }) : {};
  // krycie gwiazdy rywala
  const instrukcjeRywal: InstrukcjaRywal[] = [];
  let kryjNaj: PlanAsystenta["kryjNaj"];
  const gw = rywalXi.length ? najgrozniejszy(rywalXi) : undefined;
  const ovrR = sr(rywalXi.map((z) => z.umiej));
  if (gw && rywal) {
    const wyrozniaSie = gw.umiej >= ovrR + 5;
    const strona = gw.pozS === "LS" || gw.pozS === "LP" ? ["PO", "PWA"] : gw.pozS === "PS" || gw.pozS === "PP" ? ["LO", "LWA"] : ["DP", "SP", "SO"];
    const kandydat = miejsca.filter((m) => strona.includes(m.slot)).map((m) => s.zawodnicy[m.id]).sort((a, b) => kryc(b) - kryc(a))[0];
    if (wyrozniaSie && kandydat && dostepnaOpcja(s, "kryjNaj")) {
      kryjNaj = { cel: gw.id, kryjacy: kandydat.id };
      instrukcjeRywal.push({ kod: "kryjGwiazde", tekst: `${nz(s, kandydat.id)} kryje indywidualnie ${bierOsoby(gw)} (${gw.pozS ?? gw.poz}) — nie odstępuje go na krok, także przy stałych fragmentach.` });
    } else if (wyrozniaSie) instrukcjeRywal.push({ kod: "podwajaj", tekst: `Na ${bierOsoby(gw)} podwajamy krycie przy piłce — najbliższy zawodnik doskakuje, drugi asekuruje.` });
  }
  if (rywal?.slabaStrona) instrukcjeRywal.push({ kod: "slabaStrona", tekst: `Gramy na ${rywal.slabaStrona === "lewa" ? "lewą" : "prawą"} stronę rywala (naszą ${rywal.slabaStrona === "lewa" ? "prawą" : "lewą"}) — tam jego obrona jest słabsza, przenosimy tam ciężar ataków.` });
  if (rywal?.slabyWPowietrzu) instrukcjeRywal.push({ kod: "powietrze", tekst: "Rywal przegrywa pojedynki w powietrzu — dośrodkowania i rożne na dalszy słupek." });
  if (rywal?.wolniObroncy) instrukcjeRywal.push({ kod: "zaPlecy", tekst: "Jego obrońcy są wolniejsi od naszych napastników — prostopadłe piłki za linię obrony." });
  if (rywal?.slabyBramkarz) instrukcjeRywal.push({ kod: "dystans", tekst: "Bramkarz rywala to słabszy punkt — uderzać z dystansu i dobijać." });
  if (rywal?.wysokiPressing) instrukcjeRywal.push({ kod: "pressing", tekst: ins.wznowienie === "dlugo" ? "Rywal pressuje wysoko — omijamy pressing długą piłką od bramkarza." : "Rywal pressuje wysoko — szybka wymiana podań i przerzut na wolną stronę." });
  if (rywal) { const st = opisStarcia(formacja, rywal.formacja); if (st) instrukcjeRywal.push({ kod: "starcie", tekst: `Rywal gra ${rywal.formacja}: ${st}.` }); }
  if (rywal?.derby) instrukcjeRywal.push({ kod: "derby", tekst: `${/ryzyka/i.test(rywal.derby) ? "Mecz podwyższonego ryzyka" : "Derby"}: dużo emocji i ostrych wejść — zawodnicy zagrożeni pauzą unikają dyskusji z sędzią.` });
  // ławka i plan zmian
  const lawka = wybierzLawke(s, klubId, skladIds, oceny, pula, rezerwowiWProtokole(s));
  const planZmian = zaplanujZmiany(s, miejsca, lawka, oceny, ryzyko, ins.pressing === "wysoki");
  // kapitan
  const kapitanowie = k ? hierarchiaKapitanow(s, klubId) : [];
  const opaska = k ? opaskaNaBoisku(s, klubId, skladIds) : null;
  const plany = planyNaWynik(s, nast, rywal);
  const przepisy = przepisyMeczu(s, skladIds, lawka, !!rywal?.puchar);
  const uwagi: string[] = [];
  for (const id of skladIds) if (ryzyko.has(id)) uwagi.push(`${nz(s, id)}: ${(powodyZ.get(id) ?? []).join(", ")} — plan na ok. 60 minut.`);
  const wBramce = skladIds.find((id, i) => FORMACJE_SLOTY[formacja]?.[i] === "BR" && s.zawodnicy[id]?.poz !== "BR");
  if (wBramce) uwagi.push(`Żaden bramkarz nie jest zdolny do gry — w bramce stanie ${nz(s, wBramce)}. Pilnie potrzebny bramkarz (transfer, wypożyczenie albo junior).`);
  else if (!lawka.some((id) => s.zawodnicy[id]?.poz === "BR")) uwagi.push("Brak rezerwowego bramkarza w protokole — w razie urazu do bramki stanie zawodnik z pola.");
  if (pula.length < 11) uwagi.push(`Tylko ${pula.length} zdolnych do gry — brakuje zawodników na pełną jedenastkę.`);
  const plan: PlanAsystenta = {
    formacja, rankingFormacji: ranking.slice(0, 6), xi: miejsca, lawka, nastawienie: nast, instrukcje: ins, instrukcjeZaw, kryjNaj, sfg, kapitanowie, opaska,
    rywal, instrukcjeRywal, planZmian, plany, przepisy, raport: [], uwagi, poprawny: false, bledy,
  };
  plan.bledy = bledySkladu(s, klubId, skladIds, lawka);
  plan.poprawny = plan.bledy.length === 0;
  plan.raport = raportPlanu(s, plan, { obecna, ment: ment.powod, powodyIns, powodyZ, przed: t.sklad });
  return plan;
}

const kryc = (z: Zawodnik) => { const d = detale(z); return d[IDX.kryc] + d[IDX.konc] + d[IDX.przysp]; };

/** Plan zmian: zawodnicy z ryzykiem (kondycja, powrót po urazie, obciążenia) i — przy wysokim pressingu — skrzydłowi
 *  schodzą ok. 60.–80. minuty; zmiennik na tę samą pozycję; młodzieżowiec tylko za młodzieżowca. Maks. 3 okienka. */
function zaplanujZmiany(s: StanGry, xi: MiejsceXI[], lawka: string[], oceny: Map<string, number>, ryzyko: Set<string>, pressing: boolean): PlanAsystenta["planZmian"] {
  const p = s.kluby[s.mojKlub]?.poziom ?? 1;
  const wym = wymogMlodziezowca(p, s.sciezka, s.ligi[p - 1]?.nazwa);
  const mlody = (id: string) => !!s.zawodnicy[id] && liczySieJakoMlodziezowiec(s.zawodnicy[id], p, s.sciezka);
  const ileM = xi.filter((m) => mlody(m.id)).length;
  const kand = xi.filter((m) => m.slot !== "BR").map((m) => {
    const z = s.zawodnicy[m.id]; let w = 0; let powod = "";
    if (ryzyko.has(m.id)) { w = 3; powod = z.kondycja < 70 ? "oszczędzanie sił" : "powrót po urazie / obciążenia"; }
    else if (z.kondycja < 82) { w = 2; powod = "zmęczenie"; }
    else if (pressing && ["LS", "PS", "LP", "PP", "NAP"].includes(m.slot)) { w = 1; powod = "świeże nogi do pressingu"; }
    else if (z.wiek >= 33) { w = 1; powod = "doświadczony — zmiana w końcówce"; }
    return { m, w, powod };
  }).filter((x) => x.w > 0).sort((a, b) => b.w - a.w);
  const wolni = [...lawka]; const out: PlanAsystenta["planZmian"] = []; const minuty = [60, 70, 80];
  for (const c of kand) {
    if (out.length >= 3) break;
    const musiMlody = mlody(c.m.id) && ileM <= wym;
    const best = wolni.filter((id) => s.zawodnicy[id] && s.zawodnicy[id].poz !== "BR" && (!musiMlody || mlody(id)))
      .map((id) => ({ id, w: (oceny.get(id) ?? 0) * dopas(s.zawodnicy[id], c.m.slot) })).sort((a, b) => b.w - a.w)[0];
    if (!best || best.w < (oceny.get(c.m.id) ?? 0) * 0.55) continue;
    wolni.splice(wolni.indexOf(best.id), 1);
    out.push({ minuta: minuty[out.length], schodzi: c.m.id, wchodzi: best.id, powod: c.powod });
  }
  return out;
}
const dopas = (z: Zawodnik, slot: PozycjaSzczegolowa) => dopasowanieDoSlotu(z, slot);

/** Uzasadnienie po polsku: zdania raportu asystenta. */
function raportPlanu(s: StanGry, p: PlanAsystenta, c: { obecna: string; ment: string; powodyIns: string[]; powodyZ: Map<string, string[]>; przed: string[] }): string[] {
  const out: string[] = [];
  const r = p.rywal;
  const top = p.rankingFormacji[0];
  const mecz = r ? `Na mecz ${zZe(narzKlubu(r.nazwa))} (${r.puchar ? "puchar, " : ""}${r.uSiebie ? "u siebie" : "na wyjeździe"})` : "Na najbliższy mecz";
  out.push(`${mecz} ustawiam ${p.formacja}${p.formacja !== c.obecna ? ` zamiast ${c.obecna}` : ""}${top?.powod ? ` — ${top.powod}` : ""}.`);
  const drugi = p.rankingFormacji[1];
  if (drugi && top && top.wynik - drugi.wynik < 0.6) out.push(`Rozważałem też ${drugi.nazwa}, ale różnica jest niewielka — ${p.formacja} daje odrobinę więcej.`);
  out.push(`Nastawienie ${NAST_TXT[p.nastawienie]}: ${c.ment}.`);
  if (r) out.push(`Rywal: ${r.styl}${r.silaWzgl > 2 ? ", na papierze słabszy od nas" : r.silaWzgl < -2 ? ", na papierze mocniejszy" : ", siły wyrównane"}.`);
  // zmiany w składzie
  const nowi = p.xi.filter((m) => c.przed.length === 11 && !c.przed.includes(m.id));
  const odpada = c.przed.filter((id) => !p.xi.some((m) => m.id === id));
  if (nowi.length && nowi.length <= 5) out.push(`Zmiany w składzie: ${nowi.map((m) => `${nz(s, m.id)}${(c.powodyZ.get(m.id) ?? [])[0] ? ` (${c.powodyZ.get(m.id)![0]})` : ""}`).join(", ")} ${nowi.length === 1 ? "wchodzi" : "wchodzą"} do jedenastki${odpada.length ? `; ${odpada.map((id) => nzw(s, id)).join(", ")} ${odpada.length === 1 ? "siada" : "siadają"} na ławce lub ${odpada.length === 1 ? "pauzuje" : "pauzują"}` : ""}.`);
  else if (c.przed.length === 11 && !nowi.length) out.push("Bez zmian w jedenastce — gra ten sam skład co w poprzednim meczu.");
  // ciekawsze role
  const ciekawe = p.xi.filter((m) => ["falszywa9", "rozgrywajacy", "regista", "libero", "slup", "odwrocony_obr", "mezzala", "cien", "pressujacy"].includes(m.rola)).slice(0, 3);
  for (const m of ciekawe) out.push(`${nz(s, m.id)} zagra jako ${nazwaRoli(s.zawodnicy[m.id], m.rola).toLowerCase()} (zadanie: ${m.zadanie}).`);
  const ataki = p.xi.filter((m) => ["LO", "PO", "LWA", "PWA"].includes(m.slot) && m.zadanie === "atak");
  if (ataki.length === 1) out.push(`Do ataku podłącza się ${nz(s, ataki[0].id)}, drugi boczny zostaje z tyłu — nie zostawiamy dziury na obu skrzydłach.`);
  // młodzieżowiec-bramkarz
  const pz = s.kluby[s.mojKlub]?.poziom ?? 1;
  const br = p.xi.find((m) => m.slot === "BR");
  if (br && wymogMlodziezowca(pz, s.sciezka, s.ligi[pz - 1]?.nazwa) > 0 && liczySieJakoMlodziezowiec(s.zawodnicy[br.id], pz, s.sciezka)) out.push(`W bramce młodzieżowiec ${nz(s, br.id)} — gra pełne 90 minut, więc wszystkie zmiany mamy wolne.`);
  if (p.opaska) out.push(`Opaskę kapitana założy ${nz(s, p.opaska)}${p.kapitanowie[0] && p.kapitanowie[0] !== p.opaska ? ` (kapitan ${nzw(s, p.kapitanowie[0])} nie gra od początku)` : ""}${p.kapitanowie[1] && p.kapitanowie[1] !== p.opaska ? `; wicekapitan — ${nzw(s, p.kapitanowie[1])}` : ""}.`);
  // SFG
  const f = p.sfg;
  if (f.karne.length) out.push(`Karne: ${nzw(s, f.karne[0])}${f.karne[1] ? `, potem ${nzw(s, f.karne[1])}` : ""}${f.karne[2] ? ` i ${nzw(s, f.karne[2])}` : ""}. Wolne bezpośrednie: ${nzw(s, f.wolneStrzal)}.`);
  if (f.rozneLewa || f.rozneP) out.push(`${f.rozneLewa === f.rozneP ? `Rożne z obu stron bije ${nzw(s, f.rozneLewa)}` : `Rożne z lewej: ${nzw(s, f.rozneLewa)}, z prawej: ${nzw(s, f.rozneP)}`} — ${f.rozneStyl === "dokrecane" ? "dokręcane do bramki" : f.rozneStyl === "wykrecane" ? "wykręcane od bramki, nasi wbiegają na piłkę" : "na zmianę dokręcane i wykręcane"}.`);
  out.push(`W obronie rożnych krycie ${f.obronaRoznych === "strefowe" ? "strefowe" : f.obronaRoznych === "indywidualne" ? "indywidualne" : "mieszane (strefa + krycie najgroźniejszych)"}${f.slupekBliski ? `, przy bliższym słupku ${nzw(s, f.slupekBliski)}` : ", bez zawodników przy słupkach"}${f.slupekDaleki ? `, przy dalszym ${nzw(s, f.slupekDaleki)}` : ""}${f.naKontre ? `; ${nzw(s, f.naKontre)} zostaje z przodu do kontry` : "; wszyscy wracają pod bramkę"}.`);
  if (f.wrzutAutu) out.push(`${nz(s, f.wrzutAutu)} wyrzuca piłkę z autu daleko w pole karne — to nasz dodatkowy stały fragment.`);
  for (const t of c.powodyIns.slice(0, 3)) out.push(`${t[0].toUpperCase()}${t.slice(1)}.`);
  for (const ir of p.instrukcjeRywal.slice(0, 3)) out.push(ir.tekst);
  if (p.planZmian.length) out.push(`Plan zmian: ${p.planZmian.map((z) => `${z.minuta}' ${nzw(s, z.schodzi)} → ${nzw(s, z.wchodzi)}`).join(", ")} (do korekty w trakcie meczu).`);
  return out;
}

/** Zapisuje plan w stanie gry. `zakres` = "sklad": tylko jedenastka i ławka; "wszystko": także formacja, role, instrukcje,
 *  SFG, plany i krycie. Role/instrukcje dotyczą wyłącznie zawodników z XI (pozostałe wpisy gracza zostają). */
export function zastosujPlan(s: StanGry, p: PlanAsystenta, zakres: ZakresAuto = "wszystko"): void {
  const t = s.taktyka;
  if (zakres === "wszystko") t.formacja = p.formacja;
  t.sklad = p.xi.map((m) => m.id);
  t.reczneSloty = t.sklad.length === 11 && t.formacja === p.formacja;
  t.lawka = [...p.lawka];
  const st: StanAsystenta = { ...(t.asystent ?? {}), raport: p.raport, uwagi: p.uwagi, przepisy: p.przepisy, planZmian: p.planZmian, ranking: p.rankingFormacji, klucz: `${s.sezon}-${s.kolejka}`, rywal: p.rywal, instrukcjeRywal: p.instrukcjeRywal, sfg: p.sfg };
  st.tygodnieWFormacji = t.asystent?.klucz && t.formacja === p.formacja ? (t.asystent.tygodnieWFormacji ?? 0) + (t.asystent.klucz !== st.klucz ? 1 : 0) : 1;
  if (zakres === "wszystko") {
    t.nastawienie = p.nastawienie;
    const i = p.instrukcje;
    Object.assign(t, { pressing: i.pressing, liniaPressingu: i.liniaPressingu, liniaObrony: i.liniaObrony, pulapka: i.pulapka, szerokosc: i.szerokosc, tempo: i.tempo, rozegranie: i.rozegranie, kanal: i.kanal, kontry: i.kontry, przejscie: i.przejscie, wznowienie: i.wznowienie, krycie: i.krycie });
    t.stylAtaku = undefined;
    t.role = { ...(t.role ?? {}) }; for (const m of p.xi) if (m.rola) t.role[m.id] = m.rola;
    t.instrukcjeZaw = { ...(t.instrukcjeZaw ?? {}) }; for (const m of p.xi) { if (p.instrukcjeZaw[m.id]?.length) t.instrukcjeZaw[m.id] = [...p.instrukcjeZaw[m.id]]; else delete t.instrukcjeZaw[m.id]; }
    t.kryjNaj = p.kryjNaj ? { aktywne: true, kryjacy: p.kryjNaj.kryjacy } : { aktywne: false };
    if (dostepnaOpcja(s, "sfg")) {
      const ws = p.sfg.wolneStrzal ? s.zawodnicy[p.sfg.wolneStrzal] : undefined;
      const sredn = sr(p.xi.map((m) => s.zawodnicy[m.id]?.umiej ?? 0));
      t.sfg = { rozne: wariantRoznych(p.sfg, p.xi.map((m) => s.zawodnicy[m.id])), obronaRoznych: p.sfg.obronaRoznych, mur: p.sfg.mur, wolne: ws && ocenaWolnego(ws) >= sredn + 6 ? "strzal" : "mieszane" };
    }
    t.plany = Object.keys(p.plany).length ? { prowadzimy: p.plany.prowadzimy, przegrywamy: p.plany.przegrywamy } : t.plany;
    s.wykonawcy = { karne: p.sfg.karne[0], wolne: p.sfg.wolneStrzal, rozne: p.sfg.rozneLewa ?? p.sfg.rozneP };
    st.zadania = Object.fromEntries(p.xi.map((m) => [m.id, m.zadanie]));
  }
  t.asystent = st;
}

/** Hak przed kolejką (sezon.ts, gdy włączony asystent AUTO). Zwraca wiadomość dla gracza albo null, gdy generator nie dał
 *  poprawnego składu (wtedy działa stary automat silnika). */
export function asystentTaktyki(s: StanGry): string[] | null {
  try {
    const t = s.taktyka; if (!t?.auto || !s.kluby[s.mojKlub]) return null;
    const zakres: ZakresAuto = t.asystent?.zakres ?? "sklad";
    const plan = planAsystenta(s, zakres === "sklad" ? { formacja: FORMACJE[t.formacja] ? t.formacja : "4-4-2" } : {});
    if (!plan.poprawny || plan.xi.length < Math.min(11, s.kluby[s.mojKlub].zawodnicy.length)) return null;
    zastosujPlan(s, plan, zakres);
    const pilne = plan.uwagi.filter((u) => u.startsWith("Żaden bramkarz"));
    return [...(zakres === "wszystko" ? plan.raport.slice(0, 7) : []), ...pilne];
  } catch (e) { console.warn("generatorTaktyki", e); return null; }
}

/** Opis zakresu do UI. */
export const OPIS_ZAKRESU: Record<ZakresAuto, string> = {
  sklad: "Asystent wybiera tylko jedenastkę i ławkę — ustawienie, role i instrukcje zostają Twoje.",
  wszystko: "Asystent decyduje o wszystkim: ustawienie, jedenastka, ławka, role i zadania, kapitan, stałe fragmenty, instrukcje pod rywala.",
};
