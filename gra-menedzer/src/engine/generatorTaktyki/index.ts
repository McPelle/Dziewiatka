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
import { zastosujAutoZespolu } from "../taktykaZespolu/auto"; // sesja 6: #76
import { autoSklad, FORMACJE, FORMACJE_SLOTY, silaSkladu } from "../mecz";
import { dostepnaOpcja, najgrozniejszy, poziomOpcji, siatkaFormacji, starcieKsztaltow, WAGA_KSZTALTU, zgranieTaktyczne } from "../taktyka";
import { hierarchiaKapitanow, opaskaNaBoisku, utrwalKapitanow } from "../kapitanowie";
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
import { bledySkladu, przepisyMeczu, regulyZmianMeczu, rezerwowiWProtokole } from "./przepisy";
import { kontekstMeczu, type KontekstMeczu, type RodzajMeczu } from "./kontekst";
import { korektaFormacji, korektaInstrukcji, korektaMentalnosci, kluczowiKadry, minutyZmian, ocenaWTrybie, przedHitem, zagrozeniPauzaIds, TRYBY, type KontekstTrybu, type TrybAsystenta } from "./tryby";
import { migawka, odprawaAsystenta } from "./odprawa";
import { hakiAsystenta } from "./haki";
import { druzynaZPlanu, ustawKadreAZ, type DruzynaAZ, type TrybAZ } from "./druzynaAZ";
import { zmianyAsystentaLive } from "./zmianyLive";
import { INSTRUKCJE_NEUTRALNE, ocenaModelem, silaRywala, type RywalModelu } from "./modelMeczu";
import type { Nastawienie, PozycjaSzczegolowa, StanGry, Zawodnik } from "../types";
import type { AnalizaRywala, InstrukcjaRywal, MiejsceXI, PlanAsystenta, StanAsystenta, ZakresAuto } from "./typy";

export type { PlanAsystenta, StanAsystenta, ZakresAuto, MiejsceXI, AnalizaRywala, ObsadaSfg, Zadanie } from "./typy";
export { bledySkladu, przepisyMeczu } from "./przepisy";
export { formacjeAsystenta, opisFormacji, zarejestrujWarianty, WARIANTY } from "./formacje";
export { nazwaRoli, NAZWA_ZADANIA } from "./role";
export { TRYBY, TRYBY_LISTA, type TrybAsystenta } from "./tryby";
export { kontekstMeczu, type KontekstMeczu, type RodzajMeczu } from "./kontekst";
export { regulyZmianMeczu } from "./przepisy";
export { optymalneRole, najlepszeRolePelne, wartoscRol, przydzialWegierski } from "./przydzial";
export type { Odprawa, MigawkaTaktyki } from "./odprawa";
export { ustawKadreAZ, kontrolaDruzynyAZ, type DruzynaAZ, type TrybAZ, type RoleAZ, type MiejsceAZ } from "./druzynaAZ"; // łatka 1.13: asystent AUTO A–Z

/** Formacje „proste” — wszystko, co asystent zaproponuje trenerowi bez licencji i sztabu (klasy A/B/C). */
const PROSTE = ["4-4-2", "4-5-1", "4-3-3", "4-2-3-1", "4-4-1-1", "3-5-2", "5-3-2", "4-1-4-1"];
const NAST_TXT: Record<Nastawienie, string> = { autobus: "autobus", obronne: "obronne", zrownowazone: "zrównoważone", ofensywne: "ofensywne" };
const nz = (s: StanGry, id?: string) => (id && s.zawodnicy[id] ? imieINazwisko(s.zawodnicy[id]) : "—");
const nzw = (s: StanGry, id?: string) => (id && s.zawodnicy[id] ? s.zawodnicy[id].nazwisko : "—");
const sr = (x: number[]) => (x.length ? x.reduce((a, b) => a + b, 0) / x.length : 0);

export interface OpcjePlanu {
  formacja?: string; rywalId?: string; uSiebie?: boolean; puchar?: boolean;
  /** tryb asystenta (domyślnie zapisany w s.taktyka.asystent.tryb, inaczej „auto”) */ tryb?: TrybAsystenta;
  /** rodzaj meczu (domyślnie: puchar → „puchar”, inaczej „liga”); „uefa” i „reprezentacja” — przepisy międzynarodowe */ rodzaj?: RodzajMeczu;
}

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
  const tryb: TrybAsystenta = o.tryb ?? t.asystent?.tryb ?? "auto";
  const przed = migawka(s);
  const obecna = FORMACJE[t.formacja] ? t.formacja : "4-4-2";
  // rywal i jego analiza (na tle naszej jedenastki w obecnym ustawieniu)
  const nr = o.rywalId ? { klubId: o.rywalId, uSiebie: o.uSiebie ?? true, puchar: !!o.puchar } : najblizszyRywal(s);
  const rodzaj: RodzajMeczu = o.rodzaj ?? (nr?.puchar ? "puchar" : "liga");
  const ktx: KontekstMeczu = kontekstMeczu(s, nr ? { ...nr, rodzaj } : null);
  const wstepna = wybierzJedenastke(s, klubId, obecna, oceny, pula, rodzaj);
  const rywal: AnalizaRywala | undefined = nr && s.kluby[nr.klubId] ? analizujRywala(s, nr, wstepna.sklad.map((id) => s.zawodnicy[id])) : undefined;
  if (rywal && ktx.raportSkauta?.some((x) => /słabszy punkt/.test(x))) rywal.slabyBramkarz = true; // raport skauta: bramkarz do sprawdzenia z dystansu
  const rywalXi = rywal ? przewidywanaXI(s, rywal.klubId).xi : [];
  // TRYB: korekta oceny każdego zawodnika (kogo wystawić na TEN mecz)
  const kt: KontekstTrybu = { tryb, ktx, poprzedniaXI: [...t.sklad], rywal, kluczowi: kluczowiKadry(s, pula), zagrozeni: rodzaj === "uefa" ? new Set() : zagrozeniPauzaIds(s) };
  const powodyTrybu = new Map<string, string>();
  for (const z of pula) { const x = ocenaWTrybie(s, z, oceny.get(z.id) ?? 0, kt); oceny.set(z.id, x.ocena); if (x.powod) powodyTrybu.set(z.id, x.powod); }
  const ment = korektaMentalnosci(mentalnosc(rywal).nastawienie, mentalnosc(rywal).powod, kt);
  let nast = ment.nastawienie;
  // model silnika (modelMeczu): oczekiwane punkty kandydata na tle przewidywanej XI rywala — tym samym wzorem gra mecz
  const rm: RywalModelu | null = rywal && rywalXi.length ? { klubId: rywal.klubId, uSiebie: rywal.uSiebie, puchar: rywal.puchar, xi: rywalXi, formacja: rywal.formacja } : null;
  const silaR = rm ? silaRywala(s, rm) : null;
  const model = (sklad: string[], f: string, n: Nastawienie, ti?: Partial<PlanAsystenta["instrukcje"]>) => (rm && silaR ? ocenaModelem(s, { sklad, formacja: f, nastawienie: n, t: ti }, rm, silaR).pkt : 0);
  const wA = nast === "ofensywne" ? 0.56 : nast === "obronne" ? 0.42 : nast === "autobus" ? 0.32 : 0.5, wO = 1 - wA;
  // ranking formacji
  const P = poziomOpcji(s);
  const kandydaci = o.formacja ? [o.formacja] : formacjeAsystenta().filter((f) => (P >= 3 ? true : P === 2 ? !WARIANTY[f] : PROSTE.includes(f)) || f === obecna);
  const ranking: PlanAsystenta["rankingFormacji"] = [];
  const wybory = new Map<string, ReturnType<typeof wybierzJedenastke>>();
  for (const f of kandydaci) {
    if (!FORMACJE_SLOTY[f]) continue;
    const w = wybierzJedenastke(s, klubId, f, oceny, pula, rodzaj); wybory.set(f, w);
    const sila = silaSkladu(s, w.sklad, f, w.sklad.length === 11);
    const zg = zgranieTaktyczne(s, f);
    // Z rywalem: oczekiwane punkty z modelu silnika (×10: 0,1 pkt = 1) — siła, kształt, starcie z jego formacją, zgranie.
    // Dodatki trybu, stylu i przywiązania do znanego ustawienia są małe: rozstrzygają tylko przy niemal równych formacjach.
    const mdl = rm ? 10 * model(w.sklad, f, nast) : 0;
    let wynik = rm ? mdl : sila.atak * wA + sila.obrona * wO + zg / 100 * 2;
    const sk = rm ? 0.15 : 1;
    const czesci: string[] = [];
    if (rywal) { const st = starcieKsztaltow(f, rywal.formacja); if (!rm) wynik += (st.atak - 1) * 60 * wA - (st.przeciek - 1) * 60 * wO; if (st.atak > 1 + 0.01 * WAGA_KSZTALTU) czesci.push("dobrze wypada na tle ustawienia rywala"); /* sesja 6: próg skalowany z wagą kształtu — ta sama treść odprawy przy ×1 i ×2 */ }
    const op = opisFormacji(f);
    const obronny = nast === "obronne" || nast === "autobus";
    if (obronny && op.styl.includes("obrona")) { wynik += 0.6 * sk; czesci.push("zwarta w obronie"); }
    if (obronny && op.styl.includes("kontra")) wynik += 0.3 * sk;
    if (nast === "ofensywne" && (op.styl.includes("pressing") || op.styl.includes("posiadanie"))) { wynik += 0.4 * sk; czesci.push("pozwala narzucić grę"); }
    const kf = korektaFormacji(f, obecna, kt); wynik += kf.delta * (rm ? 0.3 : 1); if (kf.powod) czesci.unshift(kf.powod);
    if (f === obecna) { wynik += rm ? 0.8 : 1; czesci.push(zg >= 50 ? "zespół ją zna" : `zostajemy przy obecnej (zgranie ${zg}%)`); } // trener nie zmienia ustawienia co tydzień dla 0,05 pkt
    else if (zg >= 60) czesci.push(`zgranie ${zg}%`);
    const dopasSr = sr(w.dopas);
    if (dopasSr >= 0.97) czesci.push("każdy gra na swojej pozycji");
    else if (dopasSr < 0.88) { wynik -= 0.5 * sk; czesci.push("kilku zawodników poza pozycją"); }
    if (w.sklad.length < 11) wynik -= 50;
    ranking.push({ nazwa: f, wynik: Math.round(wynik * 10) / 10, zgranie: zg, powod: czesci.slice(0, 3).join(", ") || op.opis });
  }
  ranking.sort((a, b) => b.wynik - a.wynik);
  const formacja = ranking[0]?.nazwa ?? obecna;
  const wyb = wybory.get(formacja) ?? wybierzJedenastke(s, klubId, formacja, oceny, pula, rodzaj);
  let skladIds = wyb.sklad;
  const sloty = (FORMACJE_SLOTY[formacja] ?? FORMACJE_SLOTY["4-4-2"]) as PozycjaSzczegolowa[];
  const bledy: string[] = [];
  // strażnik: wynik niezgodny z przepisami → stary dobór silnika (ten sam, którego używa AI)
  if (bledySkladu(s, klubId, skladIds, [], rodzaj).length && rodzaj !== "uefa" && rodzaj !== "reprezentacja") { skladIds = autoSklad(s, klubId, formacja, s.powolaniKlubowi, rodzaj === "puchar" ? "puchar" : "liga"); bledy.push(...bledySkladu(s, klubId, skladIds, [], rodzaj)); }
  const xi = skladIds.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  // nastawienie: z modelu silnika najwięcej oczekiwanych punktów (w granicach tego, na co pozwala tryb i rodzaj meczu);
  // pomysł trenera (mentalność pod rywala) zostaje, gdy różnica jest znikoma
  let powodMent = ment.powod;
  if (rm && xi.length === 11) {
    const zakazane = new Set<Nastawienie>([...(tryb === "oszczedzanie" || (rodzaj === "uefa" && !ktx.uSiebie) ? ["ofensywne" as const] : []), ...(tryb === "najmocniejszy" && (rywal?.silaWzgl ?? 0) > -8 ? ["autobus" as const, "obronne" as const] : [])]);
    const opcje = (["autobus", "obronne", "zrownowazone", "ofensywne"] as Nastawienie[]).filter((n) => !zakazane.has(n) || n === nast);
    const oc = opcje.map((n) => ({ n, pkt: model(skladIds, formacja, n) })).sort((a, b) => b.pkt - a.pkt);
    const obecnyPkt = oc.find((x) => x.n === nast)?.pkt ?? 0;
    if (oc[0] && oc[0].n !== nast && oc[0].pkt > obecnyPkt + 0.02) {
      powodMent = wybierzZdanie(POWODY_MODELU[oc[0].n], `${rywal?.klubId}|${s.kolejka}|${oc[0].n}`).replace("{pkt}", oc[0].pkt.toFixed(2).replace(".", ","));
      nast = oc[0].n;
    }
  }
  // instrukcje zespołowe (z „słupem”, murawą, szczeblem)
  const slup = xi.some((z) => z.poz === "NAP" && (detale(z)[IDX.glow] + detale(z)[IDX.sila]) / 2 >= z.umiej + 6);
  const dom = rywal ? (rywal.uSiebie ? klubId : rywal.klubId) : klubId;
  const murawaSlaba = hakMurawyMeczu(s, dom, rywal ? (rywal.uSiebie ? rywal.klubId : klubId) : undefined).gole < 0.975;
  const { ins, powody: powodyIns } = instrukcjeZespolu(s, xi, formacja, nast, rywal, { slup, murawaSlaba: murawaSlaba || !!ktx.pogoda?.ciezkie, poziom });
  // strażnik modelu: instrukcja, która wg modelu silnika kosztuje punkty (np. wysoka linia albo pressing ponad
  // możliwości wykonania przy tej licencji, sztabie i zgraniu), wraca do ustawienia neutralnego
  if (rm && xi.length === 11) {
    for (const kl of Object.keys(INSTRUKCJE_NEUTRALNE) as (keyof PlanAsystenta["instrukcje"])[]) {
      const neu = (INSTRUKCJE_NEUTRALNE as Record<string, unknown>)[kl];
      if (ins[kl] === neu || ins[kl] === undefined) continue;
      const teraz = model(skladIds, formacja, nast, ins), bez = model(skladIds, formacja, nast, { ...ins, [kl]: neu });
      if (bez > teraz + 0.01) {
        (ins as Record<string, unknown>)[kl] = neu;
        const re = WZOR_INSTR[kl]; if (re) for (let i = powodyIns.length - 1; i >= 0; i--) if (re.test(powodyIns[i])) powodyIns.splice(i, 1);
      }
    }
  }
  powodyIns.unshift(...korektaInstrukcji(ins, kt, sr(xi.map((z) => z.kondycja))));
  // role i zadania
  const { role, zadania } = dobierzRole(s, xi, { formacja, sloty, nastawienie: nast, wysokaLinia: ins.liniaObrony === "wysoka", slabaStronaRywala: rywal?.slabaStrona });
  const siatka = siatkaFormacji(null, formacja);
  const miejsca: MiejsceXI[] = xi.map((z, i) => ({ slot: sloty[i] ?? (z.pozS ?? "SP"), slotId: siatka[i] ?? "", id: z.id, rola: role[i], zadanie: zadania[i], dopas: wyb.dopas[i] ?? 1, ocena: Math.round((oceny.get(z.id) ?? 0) * 10) / 10 }));
  // stałe fragmenty
  const sfg = obsadaSfg(s, xi, rywalXi, rywal, poziom);
  const naszeGlowki = xi.filter((z) => sfg.doPolaKarnego.includes(z.id)).length >= 3 && sfg.rozneStyl === "wykrecane";
  const instrukcjeZaw = dostepnaOpcja(s, "instrukcjeZaw") ? instrukcjeZRol(xi, sloty, role, zadania, { slabyBramkarz: !!rywal?.slabyBramkarz || !!ktx.pogoda?.pada, slabyWPowietrzu: !!rywal?.slabyWPowietrzu, naszeGlowki, slabaStronaRywala: rywal?.slabaStrona }) : {};
  // zagrożeni pauzą przed hitem / w derbach: bez ryzykownych wejść — „graj bezpiecznie” zamiast dryblingu
  if (dostepnaOpcja(s, "instrukcjeZaw") && (przedHitem(ktx) || ktx.derby)) for (const id of skladIds) if (kt.zagrozeni.has(id)) { const l = (instrukcjeZaw[id] ??= []).filter((k) => k !== "drybluj"); if (!l.includes("bezpiecznie")) l.unshift("bezpiecznie"); instrukcjeZaw[id] = l.slice(0, 2); }
  // krycie gwiazdy rywala
  const instrukcjeRywal: InstrukcjaRywal[] = [];
  let kryjNaj: PlanAsystenta["kryjNaj"];
  const gw = rywalXi.length ? najgrozniejszy(rywalXi) : undefined;
  const ovrR = sr(rywalXi.map((z) => z.umiej));
  if (gw && rywal) {
    const wSkaucie = !!ktx.raportSkauta?.some((x) => x.includes(gw.nazwisko));
    const wyrozniaSie = gw.umiej >= ovrR + (tryb === "podRywala" ? 2 : wSkaucie ? 3 : 5); // tryb „Pod rywala” pilnuje lidera rywala już przy mniejszej przewadze // raport skauta wskazał go jako najgroźniejszego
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
  // tryb „Pod rywala”: zawsze konkretny plan na tego przeciwnika — gdy analiza nie znalazła wyraźnej słabości,
  // plan wynika z różnicy sił i jego ustawienia (łatka 1.5, #76: wcześniej co szósty mecz bez żadnej instrukcji)
  if (tryb === "podRywala" && rywal && !instrukcjeRywal.length) {
    instrukcjeRywal.push(rywal.silaWzgl < -2
      ? { kod: "ogolne", tekst: `Rywal jest mocniejszy i nie ma wyraźnej słabości — zagęszczamy środek, czekamy na jego błąd w rozegraniu i wychodzimy szybką kontrą.` }
      : rywal.silaWzgl > 2
        ? { kod: "ogolne", tekst: "Rywal jest słabszy, ale dobrze zorganizowany — cierpliwie rozgrywamy, przenosimy grę ze skrzydła na skrzydło i szukamy przewagi ze stałych fragmentów." }
        : { kod: "ogolne", tekst: `Siły wyrównane, rywal bez wyraźnej słabości (${rywal.formacja}) — decydują druga piłka, pojedynki w środku pola i stałe fragmenty; po odbiorze szybko do przodu.` });
  }
  if (rywal?.derby) instrukcjeRywal.push({ kod: "derby", tekst: `${/ryzyka/i.test(rywal.derby) ? "Mecz podwyższonego ryzyka" : "Derby"}: dużo emocji i ostrych wejść — zawodnicy zagrożeni pauzą unikają dyskusji z sędzią.` });
  // ławka i plan zmian
  const lawka = wybierzLawke(s, klubId, skladIds, oceny, pula, rezerwowiWProtokole(s, rodzaj), rodzaj);
  const planZmian = zaplanujZmiany(s, miejsca, lawka, oceny, ryzyko, ins.pressing === "wysoki", { tryb, rodzaj, ktx, kluczowi: kt.kluczowi, zagrozeni: kt.zagrozeni });
  // kapitan
  const kapitanowie = k ? hierarchiaKapitanow(s, klubId) : [];
  const opaska = k ? opaskaNaBoisku(s, klubId, skladIds) : null;
  const plany = planyNaWynik(s, nast, rywal);
  // puchar (jeden mecz) i Europa: prowadzenie bronimy wcześniej; przegrywając w pucharze ryzykujemy szybciej
  if (plany.prowadzimy && (rodzaj === "puchar" || rodzaj === "uefa")) plany.prowadzimy = { ...plany.prowadzimy, odMinuty: Math.min(plany.prowadzimy.odMinuty, 72) };
  if (plany.przegrywamy && rodzaj === "puchar") plany.przegrywamy = { ...plany.przegrywamy, odMinuty: Math.min(plany.przegrywamy.odMinuty, 55) };
  if (plany.prowadzimy && tryb === "oszczedzanie") plany.prowadzimy = { ...plany.prowadzimy, odMinuty: Math.min(plany.prowadzimy.odMinuty, 65) };
  const przepisy = przepisyMeczu(s, skladIds, lawka, rodzaj === "puchar", rodzaj);
  const uwagi: string[] = [];
  for (const id of skladIds) if (ryzyko.has(id)) uwagi.push(`${nz(s, id)}: ${(powodyZ.get(id) ?? []).join(", ")} — plan na ok. 60 minut.`);
  const wBramce = skladIds.find((id, i) => FORMACJE_SLOTY[formacja]?.[i] === "BR" && s.zawodnicy[id]?.poz !== "BR");
  if (wBramce) uwagi.push(`Żaden bramkarz nie jest zdolny do gry — w bramce stanie ${nz(s, wBramce)}. Pilnie potrzebny bramkarz (transfer, wypożyczenie albo junior).`);
  else if (!lawka.some((id) => s.zawodnicy[id]?.poz === "BR")) uwagi.push("Brak rezerwowego bramkarza w protokole — w razie urazu do bramki stanie zawodnik z pola.");
  if (pula.length < 11) uwagi.push(`Tylko ${pula.length} zdolnych do gry — brakuje zawodników na pełną jedenastkę.`);
  const plan: PlanAsystenta = {
    formacja, rankingFormacji: ranking.slice(0, 6), xi: miejsca, lawka, nastawienie: nast, instrukcje: ins, instrukcjeZaw, kryjNaj, sfg, kapitanowie, opaska,
    rywal, instrukcjeRywal, planZmian, plany, przepisy, raport: [], uwagi, poprawny: false, bledy, tryb, rodzaj, kontekst: ktx,
  };
  for (const id of skladIds) if (powodyTrybu.has(id) && /zagrożony pauzą/.test(powodyTrybu.get(id)!)) uwagi.push(`${nz(s, id)}: ${powodyTrybu.get(id)}.`);
  for (const id of przed.sklad) if (!skladIds.includes(id) && powodyTrybu.has(id) && pula.some((z) => z.id === id)) uwagi.push(`${nz(s, id)} poza jedenastką: ${powodyTrybu.get(id)}.`);
  plan.bledy = bledySkladu(s, klubId, skladIds, lawka, rodzaj);
  plan.poprawny = plan.bledy.length === 0;
  plan.raport = raportPlanu(s, plan, { obecna, ment: powodMent, powodyIns, powodyZ, przed: t.sklad });
  plan.odprawa = odprawaAsystenta(s, plan, { tryb, ktx, przed, powodyZ, powodyTrybu });
  return plan;
}

/** Teksty, gdy nastawienie wybrał model meczu (pule wariantów, wybór deterministyczny z ziarna meczu). */
const POWODY_MODELU: Record<Nastawienie, string[]> = {
  autobus: ["na tle tego rywala najwięcej punktów daje głęboka obrona — remis to dobry wynik", "rywal jest wyraźnie mocniejszy: zamykamy dostęp do bramki i czekamy na stały fragment", "przy tej różnicy sił każdy stracony metr kosztuje — bronimy się całym zespołem"],
  obronne: ["rachunek jest prosty: mniej goli w meczu działa na naszą korzyść", "na tego rywala najpierw zabezpieczamy tyły, a punkty przyjdą z kontry", "rywal jest groźniejszy z przodu — ostrożny początek daje więcej, niż odbiera"],
  zrownowazone: ["siły są wyrównane — bez szaleństw w żadną stronę", "najwięcej daje gra zrównoważona: nie odkrywamy się i nie oddajemy inicjatywy", "w tym meczu równowaga między atakiem a obroną to najlepszy wybór"],
  ofensywne: ["jesteśmy mocniejsi — im więcej akcji, tym bliżej trzech punktów", "przewaga jest po naszej stronie, więc narzucamy tempo i szukamy gola od początku", "na tego rywala gramy odważnie: więcej sytuacji to więcej naszych bramek"],
};
const wybierzZdanie = (pula: string[], klucz: string) => { let h = 2166136261; for (const c of klucz) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return pula[(h >>> 0) % pula.length]; };
/** Powody instrukcji do usunięcia, gdy strażnik modelu cofnie instrukcję. */
const WZOR_INSTR: Partial<Record<keyof PlanAsystenta["instrukcje"], RegExp>> = {
  pressing: /pressing/i, liniaPressingu: /pressing/i, liniaObrony: /lini[aęi] obrony|wysok[aą] lini|nisk[aą] lini|blok/i, szerokosc: /szerok|wąsk/i,
  tempo: /tempo/i, rozegranie: /podani|prościej|długie piłki|krótkie|piłka krąży/i, kanal: /skrzyd|środkiem/i, kontry: /kontr/i, przejscie: /po odbiorze|przejści/i,
  wznowienie: /wznow/i, pulapka: /pułapk|spalon|ofsajd/i, krycie: /krycie|kryj/i,
};

const kryc = (z: Zawodnik) => { const d = detale(z); return d[IDX.kryc] + d[IDX.konc] + d[IDX.przysp]; };

/** Plan zmian: zawodnicy z ryzykiem (kondycja, powrót po urazie, obciążenia), w trybie oszczędzania kluczowi i zagrożeni
 *  pauzą, przy wysokim pressingu skrzydłowi i napastnicy. Zmiennik na tę samą pozycję; młodzieżowiec tylko za
 *  młodzieżowca (rozgrywki krajowe). Liczba zmian i przerw w grze wg regulaminu meczu (PZPN/ZPN/UEFA — regulyZmianMeczu):
 *  planujemy maks. limit − 1 (jedna zmiana w zapasie na uraz), zmiany grupujemy w dozwolonych okienkach. */
function zaplanujZmiany(s: StanGry, xi: MiejsceXI[], lawka: string[], oceny: Map<string, number>, ryzyko: Set<string>, pressing: boolean,
  c: { tryb: TrybAsystenta; rodzaj: RodzajMeczu; ktx: KontekstMeczu; kluczowi: Set<string>; zagrozeni: Set<string> }): PlanAsystenta["planZmian"] {
  const p = s.kluby[s.mojKlub]?.poziom ?? 1;
  const krajowe = c.rodzaj !== "uefa" && c.rodzaj !== "reprezentacja";
  const wym = krajowe ? wymogMlodziezowca(p, s.sciezka, s.ligi[p - 1]?.nazwa) : 0;
  const mlody = (id: string) => !!s.zawodnicy[id] && liczySieJakoMlodziezowiec(s.zawodnicy[id], p, s.sciezka);
  const ileM = xi.filter((m) => mlody(m.id)).length;
  const reg = regulyZmianMeczu(s, c.rodzaj);
  const ileMax = Math.max(0, Math.min(reg.powrotne ? 5 : reg.limit - 1, 5, c.tryb === "najmocniejszy" ? 3 : 4));
  const kand = xi.filter((m) => m.slot !== "BR").map((m) => {
    const z = s.zawodnicy[m.id]; let w = 0; let powod = "";
    if (ryzyko.has(m.id)) { w = 3; powod = z.kondycja < 70 ? "oszczędzanie sił" : "powrót po urazie / obciążenia"; }
    else if (c.tryb === "oszczedzanie" && c.kluczowi.has(m.id)) { w = 2.5; powod = "kluczowy — schodzi przed następnym meczem"; }
    else if (c.zagrozeni.has(m.id) && (przedHitem(c.ktx) || c.ktx.derby)) { w = 2.2; powod = "zagrożony pauzą — zdejmujemy go, zanim złapie kartkę"; }
    else if (z.kondycja < 82) { w = 2; powod = "zmęczenie"; }
    else if (c.ktx.pogoda?.upal && (z.wiek >= 30 || ["LS", "PS", "LP", "PP"].includes(m.slot))) { w = 1.5; powod = "upał — świeże nogi"; }
    else if (pressing && ["LS", "PS", "LP", "PP", "NAP"].includes(m.slot)) { w = 1; powod = "świeże nogi do pressingu"; }
    else if (z.wiek >= 33) { w = 1; powod = "doświadczony — zmiana w końcówce"; }
    return { m, w, powod };
  }).filter((x) => x.w > 0).sort((a, b) => b.w - a.w || (a.m.id < b.m.id ? -1 : 1));
  const wolni = [...lawka]; const wybrane: { schodzi: string; wchodzi: string; powod: string }[] = [];
  let aktM = ileM; // młodzieżowcy na boisku po dotychczas zaplanowanych zmianach
  for (const k of kand) {
    if (wybrane.length >= ileMax) break;
    const musiMlody = wym > 0 && mlody(k.m.id) && aktM <= wym;
    const best = wolni.filter((id) => s.zawodnicy[id] && s.zawodnicy[id].poz !== "BR" && (!musiMlody || mlody(id)))
      .map((id) => ({ id, w: (oceny.get(id) ?? 0) * dopas(s.zawodnicy[id], k.m.slot) })).sort((a, b) => b.w - a.w || (a.id < b.id ? -1 : 1))[0];
    // rotacja (zgoda koordynatora 23.12): przy mocno zmęczonym zawodniku (kondycja < 65) asystent zgadza się na słabszego
    // zmiennika (≥ 40% zamiast 55% oceny) — oszczędza siły nawet przy równo zmęczonej kadrze (MODEL)
    const progJakosci = c.tryb === "rotacja" && (s.zawodnicy[k.m.id]?.kondycja ?? 100) < 65 ? 0.4 : 0.55;
    if (!best || best.w < (oceny.get(k.m.id) ?? 0) * progJakosci) continue;
    wolni.splice(wolni.indexOf(best.id), 1);
    wybrane.push({ schodzi: k.m.id, wchodzi: best.id, powod: k.powod });
    aktM += (mlody(best.id) ? 1 : 0) - (mlody(k.m.id) ? 1 : 0);
  }
  // okienka: maks. `okienka` różnych minut (przerwa między połowami nie wlicza się — planujemy w II połowie)
  const minuty = minutyZmian(c.tryb, !!c.ktx.pogoda?.upal);
  const okna = reg.okienka ?? wybrane.length;
  const uzyteMinuty = minuty.slice(0, Math.max(1, Math.min(okna, wybrane.length)));
  return wybrane.map((x, i) => ({ minuta: uzyteMinuty[Math.min(uzyteMinuty.length - 1, Math.floor(i * uzyteMinuty.length / Math.max(1, wybrane.length)))], ...x }));
}
const dopas = (z: Zawodnik, slot: PozycjaSzczegolowa) => dopasowanieDoSlotu(z, slot);

/** Uzasadnienie po polsku: zdania raportu asystenta. */
function raportPlanu(s: StanGry, p: PlanAsystenta, c: { obecna: string; ment: string; powodyIns: string[]; powodyZ: Map<string, string[]>; przed: string[] }): string[] {
  const out: string[] = [];
  const r = p.rywal;
  const top = p.rankingFormacji[0];
  const mecz = r ? `Na mecz ${zZe(narzKlubu(r.nazwa))} (${r.puchar ? "puchar, " : ""}${r.uSiebie ? "u siebie" : "na wyjeździe"})` : "Na najbliższy mecz";
  out.push(`${mecz} ustawiam ${p.formacja}${p.formacja !== c.obecna ? ` zamiast ${c.obecna}` : ""}${top?.powod ? ` — ${top.powod.replace(/\.$/, "")}` : ""}.`);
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
  const st: StanAsystenta = { ...(t.asystent ?? {}), tryb: p.tryb ?? t.asystent?.tryb, odprawa: p.odprawa, rodzaj: p.rodzaj, raport: p.raport, uwagi: p.uwagi, przepisy: p.przepisy, planZmian: p.planZmian, ranking: p.rankingFormacji, klucz: `${s.sezon}-${s.kolejka}`, rywal: p.rywal, instrukcjeRywal: p.instrukcjeRywal, sfg: p.sfg };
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
    t.graNaCzas = !!p.plany.prowadzimy?.graNaCzas;
    // P5 (punkt 22): komplet wykonawców — wolne bezpośrednie i pośrednie, rożne z obu stron, długie wrzuty z autu
    s.wykonawcy = { karne: p.sfg.karne[0], wolne: p.sfg.wolneStrzal, rozne: p.sfg.rozneLewa ?? p.sfg.rozneP,
      ...(p.sfg.wolneDosr ? { wolneDosr: p.sfg.wolneDosr } : {}), ...(p.sfg.rozneP ? { rozneP: p.sfg.rozneP } : {}), ...(p.sfg.wrzutAutu ? { wrzut: p.sfg.wrzutAutu } : {}) };
    st.zadania = Object.fromEntries(p.xi.map((m) => [m.id, m.zadanie]));
    // sesja 6 (#76): nowe instrukcje, krycie wskazanego rywala, pełny plan SFG (rożne, wolne, kolejka karnych, auty)
    if (dostepnaOpcja(s, "sfg") || dostepnaOpcja(s, "instrukcjeZaw")) zastosujAutoZespolu(s, p.xi.map((m) => m.id), p.rywal ? { klubId: p.rywal.klubId, formacja: p.rywal.formacja } : undefined, { tryb: p.tryb, kryjNajAktywne: !!p.kryjNaj, karne: p.sfg.karne });
    // kapitan: AUTO ustawia drużynę od A do Z — gdy klub gracza nie ma kapitana (nowa kariera, kapitan odszedł),
    // utrwala hierarchię z planu (wybór gracza w profilu zawodnika zostaje nietknięty)
    if (!s.kapitan || !s.kluby[s.mojKlub]?.zawodnicy.includes(s.kapitan)) utrwalKapitanow(s, s.mojKlub);
  }
  t.asystent = st;
}

/** Hak przed kolejką (sezon.ts, gdy włączony asystent AUTO). Zwraca wiadomość dla gracza albo null, gdy generator nie dał
 *  poprawnego składu (wtedy działa stary automat silnika). */
/** Łatka 1.13 — ASYSTENT AUTO A–Z: drużyna klubu na mecz (kariera menedżera z AUTO, kariera zawodnika — trener AI)
 *  jednym wywołaniem: plan asystenta (XI wg formy, kondycji, pozycji, kartek i urazów; ławka i zmiany wg przepisów ligi;
 *  role: kapitan, karne, rzuty wolne, rożne; taktyka pod rywala) + jednolity opis DruzynaAZ (druzynaAZ.ts) do kontroli.
 *  `zastosuj` — zapis do s.taktyka / s.wykonawcy (jak przycisk AUTO). Reprezentacja: druzynaAZ.ts → ustawKadreAZ. */
export function ustawDruzyneAZ(s: StanGry, o: { rywalId?: string; uSiebie?: boolean; rodzaj?: RodzajMeczu; zastosuj?: boolean; tryb?: TrybAZ } = {}): { druzyna: DruzynaAZ; plan: PlanAsystenta } {
  const rodzaj: RodzajMeczu = o.rodzaj ?? "liga";
  const plan = o.rywalId ? planAsystenta(s, { rywalId: o.rywalId, uSiebie: o.uSiebie ?? true, puchar: rodzaj !== "liga", rodzaj }) : planAsystenta(s, o.rodzaj ? { rodzaj } : {});
  const zdolnych = dostepniNaMecz(s, s.mojKlub, s.powolaniKlubowi ?? []).length;
  if (o.zastosuj) zastosujPlan(s, plan, "wszystko");
  return { druzyna: druzynaZPlanu(s, plan, o.tryb ?? trybAZ(s), plan.rodzaj ?? rodzaj, zdolnych), plan };
}

/** Tryb gry, w którym AUTO ustawia drużynę klubu (P5): kariera zawodnika (trener AI), własny klub, kariera menedżera. */
export function trybAZ(s: StanGry): TrybAZ {
  return s.karieraZawodnika ? "zawodnik" : s.kluby[s.mojKlub]?.wlasny ? "wlasny" : "menedzer";
}

export function asystentTaktyki(s: StanGry): string[] | null {
  try {
    const t = s.taktyka; if (!t?.auto || !s.kluby[s.mojKlub]) return null;
    // AUTO zawsze przygotowuje drużynę w CAŁOŚCI (skład, ławka, formacja, role, instrukcje, SFG, plany, zmiany) —
    // dawny zakres „tylko skład” ze starych zapisów traktujemy jak pełny (polecenie gracza 9.12)
    const zakres: ZakresAuto = "wszystko";
    const { plan } = ustawDruzyneAZ(s); // łatka 1.13: jedna droga A–Z (menedżer z AUTO i trener AI w karierze zawodnika)
    // stary automat przejmuje skład — ławka z poprzedniego planu (z zawodnikami, którzy dziś są niedostępni) nie zostaje
    if (!plan.poprawny || plan.xi.length < Math.min(11, dostepniNaMecz(s, s.mojKlub, s.powolaniKlubowi ?? []).length)) { t.lawka = undefined; return null; }
    zastosujPlan(s, plan, zakres);
    const pilne = plan.uwagi.filter((u) => u.startsWith("Żaden bramkarz"));
    const odp = plan.odprawa ? [`📋 ${plan.odprawa.tytul} (${TRYBY[plan.tryb ?? "auto"].krotko.toLowerCase()}):`, ...plan.odprawa.sekcje.filter((x) => ["Odprawa", "Dlaczego tak", "Co zmieniłem"].includes(x.naglowek)).flatMap((x) => x.zdania).slice(0, 8)] : plan.raport.slice(0, 7);
    return [...odp, ...pilne];
  } catch (e) { console.warn("generatorTaktyki", e); return null; }
}

/** Opis zakresu do UI. */
/** Hak dla meczów poza kolejką ligową (puchary UEFA, puchar krajowy rozgrywany osobno): przy AUTO asystent układa całą
 *  drużynę na TEN mecz według jego przepisów (zgłoszenie UEFA, osobne pauzy, 12 rezerwowych). Zwraca odprawę albo null. */
export function asystentMeczu(s: StanGry, o: { rywalId: string; uSiebie: boolean; rodzaj: RodzajMeczu }): string[] | null {
  try {
    const t = s.taktyka; if (!t?.auto || !s.kluby[s.mojKlub]) return null;
    const { plan } = ustawDruzyneAZ(s, { rywalId: o.rywalId, uSiebie: o.uSiebie, rodzaj: o.rodzaj }); // łatka 1.13: jedna droga A–Z
    if (!plan.poprawny || plan.xi.length < 11) return null;
    zastosujPlan(s, plan, "wszystko");
    return plan.odprawa ? plan.odprawa.sekcje.filter((x) => ["Odprawa", "Co zmieniłem"].includes(x.naglowek)).flatMap((x) => x.zdania).slice(0, 6) : [];
  } catch (e) { console.warn("generatorTaktyki: mecz", e); return null; }
}

hakiAsystenta.mecz = asystentMeczu;
hakiAsystenta.kadra = (s, ludzie, tow) => { const d = ustawKadreAZ(s, ludzie, tow); return d ? { xi: d.xi.map((m) => m.id), lawka: d.lawka, formacja: d.formacja, zdania: d.odprawa, role: d.role } : null; }; // łatka 1.13: kadra A–Z (druzynaAZ.ts)
hakiAsystenta.zmianyLive = zmianyAsystentaLive; // puchar.ts, meczNaZywo.ts (bez cyklu importów — generatorTaktyki/haki.ts)

/** Plan w danym trybie i zastosowanie go w całości (przyciski wariantów w UI). Zwraca plan albo null (przepisy). */
export function zastosujTryb(s: StanGry, tryb: TrybAsystenta, wlaczAuto = true): PlanAsystenta | null {
  const p = planAsystentaBezpieczny(s, { tryb });
  if (!p || !p.poprawny) return p;
  zastosujPlan(s, p, "wszystko");
  if (wlaczAuto) { s.taktyka.auto = true; s.taktyka.plan = undefined; s.taktyka.asystent = { ...(s.taktyka.asystent ?? {}), zakres: "wszystko", tryb }; }
  return p;
}

export const OPIS_ZAKRESU: Record<ZakresAuto, string> = {
  sklad: "Asystent wybiera tylko jedenastkę i ławkę — ustawienie, role i instrukcje zostają Twoje.",
  wszystko: "Asystent decyduje o wszystkim: ustawienie, jedenastka, ławka, role i zadania, kapitan, stałe fragmenty, instrukcje pod rywala.",
};
