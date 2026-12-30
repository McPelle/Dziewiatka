import { nowePrzegraneKlubu, zlozSpor } from "./kontrakty/spory";
import { zglosOdszkodowanie } from "./kontrakty/odszkodowanie";
import { tydzienNadzoru, zakazRejestracji } from "./nadzorFinansowy";
import { rozmowaKontraktowa, sygnaturaIzby } from "./generatorRozmow/kontrakty";
// Wydział Gier, Kolegium Sędziów i Izba ds. Rozwiązywania Sporów Sportowych PZPN — sprawy „przy zielonym stoliku”:
//  • #82 protesty: po meczu klub może złożyć protest (np. rywal wystawił nieuprawnionego zawodnika); opłata protestowa,
//    decyzja po kilku dniach (kolejna kolejka) — walkower 3:0 i kara dla rywala albo odrzucenie (opłata przepada);
//  • #83 ocena sędziego: obserwator ocenia arbitra (skala ocen kolegium ~6,0–9,0), kontrowersje; skarga do Kolegium
//    Sędziów — sędzia odsunięty od meczów albo skarga oddalona (i nagana za „atak na sędziów”);
//  • #85/#129 zaległości płacowe: po ~miesiącu niepłacenia morale spada, po >2 miesiącach zawodnicy zawodowi kierują sprawy
//    do Izby PZPN (zakaz transferów do spłaty) i mogą rozwiązać umowę z winy klubu; amatorzy po prostu odchodzą.
// Uproszczenia gry: kwoty opłat orientacyjne wg szczebla; jedna kolejka ≈ tydzień.
import type { StanGry, Wynik, Zawodnik } from "./types";
import { dopKlubu, narzKlubu, zKlubem, imieINazwisko } from "./odmiana";
import { autoSklad, zagrajMecz } from "./mecz";
import { ocenaObserwatora } from "./generatorSedziow/oceny";
import { zapiszTransfer } from "./rejestrTransferow";
import { wpisKarieryOtwarty, naliczSezonDoKariery } from "./swiat";
import { wrocZWypozyczenia } from "./sezon";

const los = () => Math.random(); // przez odwołanie przy KAŻDYM losowaniu: referencja pobrana przy imporcie omijała ziarno (testy-gry/srodowisko, zLosem) — niedeterminizm
const pick = <T,>(a: T[]) => a[Math.floor(los() * a.length)];
const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;
const msg = (s: StanGry, tekst: string) => { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst }); };

export interface OkazjaProtestu { id: string; kolejka: number; liga: number; rywal: string; dom: boolean; wynik: string; zawodnik: string; powod: string; dowody: number; prawda: boolean; wazneDo: number; status: "mozliwy" | "zlozony" | "uwzgledniony" | "odrzucony" | "przepadl"; decyzja?: number; oplata: number }
export interface OcenaSedziego { kolejka: number; sedzia: string; rywal: string; ocena: number; uwagi: string[]; skarga?: "zlozona" | "uznana" | "oddalona"; decyzja?: number; odsunietyDo?: number; sezonKary?: number }
export interface StanWydzialu { protesty: OkazjaProtestu[]; sedziowie: OcenaSedziego[]; zaleglosci: number; izba?: { zawodnik: string; decyzja: number }[]; zakazTransferow?: boolean }

export const wydzial = (s: StanGry): StanWydzialu => ((s as unknown as { wydzial?: StanWydzialu }).wydzial ??= { protesty: [], sedziowie: [], zaleglosci: 0 });
// 1.–3. Liga: kaucja protestowa 1000 zł, zwracana po uwzględnieniu protestu; protest do 48 h po meczu (Regulamin 1., 2., 3. Ligi 2026/27 — VI/78, art. 3 ust. 12–13)
export const oplataProtestu = (poziom: number) => (poziom <= 1 ? 5000 : poziom <= 4 ? 1000 : poziom <= 6 ? 500 : 300);
export const oplataSkargi = (poziom: number) => (poziom <= 2 ? 2000 : poziom <= 4 ? 800 : 200);
/** Czy klub ma zakaz transferów (Izba PZPN — zaległości wobec zawodników). */
export const zakazTransferow = (s: StanGry) => !!wydzial(s).zakazTransferow || !!zakazRejestracji(s, s.mojKlub); // 2.1.18: nadzorFinansowy — RSTP art. 24 / PLE 6.2.4 b, te same reguły co dla AI

const POWODY = [
  { p: "zagrał mimo pauzy za cztery żółte kartki", pr: 0.8 },
  { p: "nie był uprawniony do gry — brak potwierdzenia w Extranecie", pr: 0.7 },
  { p: "wpisany do protokołu pod innym nazwiskiem", pr: 0.45 },
  { p: "pauzował za czerwoną kartkę z rezerw, a zagrał w pierwszym zespole", pr: 0.6 },
  { p: "zagrał, choć drużyna przekroczyła limit zawodników spoza UE", pr: 0.65 },
  { p: "zgłoszony po terminie okna transferowego", pr: 0.55 },
  { p: "bez ważnych badań lekarskich", pr: 0.5 },
];

/** Po moim meczu (już rozliczonym): czasem kierownik drużyny zauważa nieprawidłowość u rywala. */
export function poMeczuWydzial(s: StanGry, w: Wynik, ligaIdx: number, kolejka: number) {
  const W = wydzial(s); const mk = s.kluby[s.mojKlub];
  const dom = w.dom === s.mojKlub; const my = dom ? w.gd : w.gg, oni = dom ? w.gg : w.gd;
  const rywalId = dom ? w.gosc : w.dom; const rywal = s.kluby[rywalId]; if (!rywal) return;
  // ocena sędziego
  if (w.sedzia?.glowny) {
    // ocena obserwatora z generatora sędziów (profil i forma arbitra, przebieg meczu); realni sędziowie KS PZPN — neutralnie, bez uwag
    const { ocena, uwagi } = ocenaObserwatora(s, w, kolejka);
    W.sedziowie.unshift({ kolejka, sedzia: w.sedzia.glowny, rywal: rywal.nazwa, ocena: Math.max(5.8, Math.min(9.2, ocena)), uwagi });
    W.sedziowie = W.sedziowie.slice(0, 12);
  }
  // nieprawidłowość u rywala — tylko gdy nie wygraliśmy (inaczej protest nie ma sensu)
  if (my > oni) return;
  const p = mk.poziom >= 6 ? 0.035 : mk.poziom >= 4 ? 0.018 : 0.006;
  if (los() > p) return;
  const kadra = rywal.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const z = kadra.length ? pick(kadra) : null; if (!z) return;
  // #44 błąd techniczny sędziego (naruszenie przepisów gry, nie ocena sytuacji) — uwzględniony protest = powtórzenie meczu
  const techniczny = w.sedzia?.glowny && !w.sedzia.real && los() < 0.25; // realnym sędziom (KS PZPN) gra nie przypisuje błędów
  const pw = techniczny ? pick([{ p: "dopuścił do zmiany ponad limit regulaminowy", pr: 0.8 }, { p: "zakończył mecz przed upływem regulaminowego czasu gry", pr: 0.75 }, { p: "nie zarządził powtórzenia rzutu karnego mimo naruszenia przepisów przez bramkarza", pr: 0.4 }]) : pick(POWODY);
  const dowody = Math.round((0.35 + los() * 0.6) * 100) / 100;
  const o: OkazjaProtestu = { id: `pr${s.sezon}_${kolejka}`, kolejka, liga: ligaIdx, rywal: rywalId, dom, wynik: `${my}:${oni}`, zawodnik: techniczny ? `sędzia ${w.sedzia!.glowny}` : `${z.imie} ${z.nazwisko}`, powod: pw.p, dowody, prawda: los() < pw.pr * (0.5 + dowody / 2), wazneDo: s.kolejka + 2, status: "mozliwy", oplata: oplataProtestu(mk.poziom) };
  W.protesty.unshift(o); W.protesty = W.protesty.slice(0, 10);
  msg(s, `📋 Kierownik drużyny po meczu ${zKlubem(rywal.nazwa)} (${o.wynik}): „${o.zawodnik} ${o.powod}”. Dowody: ${dowody >= 0.75 ? "mocne" : dowody >= 0.55 ? "średnie" : "słabe"}. Możesz złożyć protest do Wydziału Gier (opłata ${zl(o.oplata)}) — Więcej → Wydział Gier.`);
}

export function zlozProtest(s: StanGry, id: string): string {
  const W = wydzial(s); const o = W.protesty.find((x) => x.id === id); const mk = s.kluby[s.mojKlub];
  if (!o || o.status !== "mozliwy") return "Ten protest nie jest już możliwy.";
  if (s.kolejka > o.wazneDo) { o.status = "przepadl"; return "Minął termin na złożenie protestu."; }
  mk.kasa -= o.oplata; o.status = "zlozony"; o.decyzja = s.kolejka + 1;
  return `📨 Protest złożony (opłata ${zl(o.oplata)}). Wydział Gier rozpatrzy sprawę w ciągu kilku dni.`;
}

export function zlozSkarge(s: StanGry, idx: number): string {
  const W = wydzial(s); const o = W.sedziowie[idx]; const mk = s.kluby[s.mojKlub];
  if (!o || o.skarga) return "Skarga już złożona.";
  mk.kasa -= oplataSkargi(mk.poziom); o.skarga = "zlozona"; o.decyzja = s.kolejka + 1;
  return `📨 Skarga na sędziego ${o.sedzia} trafiła do Kolegium Sędziów (opłata ${zl(oplataSkargi(mk.poziom))}).`;
}

/** Co kolejkę: decyzje Wydziału Gier i Kolegium, zaległości płacowe i Izba PZPN. */
export function tydzienWydzialu(s: StanGry) {
  const W = wydzial(s); const mk = s.kluby[s.mojKlub];
  for (const o of W.protesty) {
    if (o.status === "mozliwy" && s.kolejka > o.wazneDo) o.status = "przepadl";
    if (o.status !== "zlozony" || (o.decyzja ?? 0) > s.kolejka) continue;
    const rywal = s.kluby[o.rywal];
    if ((o as { odwolanie?: boolean }).odwolanie) { // drugi stopień: Związkowa Komisja Odwoławcza
      (o as { odwolanie?: boolean }).odwolanie = false;
      if (o.prawda && Math.random() < 0.7) { o.status = "zlozony"; o.decyzja = s.kolejka; (o as { wygrane?: boolean }).wygrane = true; }
      else { o.status = "odrzucony"; msg(s, `⚖️ Związkowa Komisja Odwoławcza utrzymała decyzję Wydziału Gier w sprawie meczu ${zKlubem(rywal?.nazwa)} — orzeczenie jest prawomocne.`); continue; }
    }
    const wygrane = !!(o as { wygrane?: boolean }).wygrane || (o.prawda && Math.random() < 0.85); // I instancja może się pomylić
    if (o.prawda && wygrane && o.zawodnik.startsWith("sędzia ")) {
      // błąd techniczny sędziego: Wydział Gier unieważnia wynik i zarządza powtórzenie meczu (rozegrane w najbliższym terminie)
      o.status = "uwzgledniony"; mk.kasa += o.oplata;
      const w = s.ligi[o.liga]?.wyniki[o.kolejka]?.find((x) => (x.dom === s.mojKlub && x.gosc === o.rywal) || (x.gosc === s.mojKlub && x.dom === o.rywal));
      if (w) {
        const sk = (id: string) => ({ klubId: id, sklad: id === s.mojKlub ? s.taktyka.sklad : autoSklad(s, id, "4-4-2"), formacja: id === s.mojKlub ? s.taktyka.formacja : "4-4-2", nastawienie: "zrownowazone" as const });
        const nowy = zagrajMecz(s, sk(w.dom), sk(w.gosc), false);
        const stary = `${w.gd}:${w.gg}`; w.gd = nowy.gd; w.gg = nowy.gg;
        const my = w.dom === s.mojKlub ? w.gd : w.gg, oni = w.dom === s.mojKlub ? w.gg : w.gd;
        const a = (s.archiwumMeczow ?? []).find((m) => m.sezon === s.sezon && m.kolejka === o.kolejka && m.rywal === rywal?.nazwa); if (a) { a.my = my; a.oni = oni; }
        msg(s, `⚖️ Wydział Gier UWZGLĘDNIŁ protest: ${o.zawodnik} ${o.powod} (błąd techniczny). Wynik ${stary} unieważniony, mecz ${zKlubem(rywal?.nazwa)} powtórzono w tygodniu — ${my}:${oni}. Opłata protestowa zwrócona, sędzia odsunięty od prowadzenia meczów.`);
      }
      continue;
    }
    if (o.prawda && wygrane) {
      o.status = "uwzgledniony"; mk.kasa += o.oplata; // opłata zwrócona
      const w = s.ligi[o.liga]?.wyniki[o.kolejka]?.find((x) => (x.dom === s.mojKlub && x.gosc === o.rywal) || (x.gosc === s.mojKlub && x.dom === o.rywal));
      if (w) { w.gd = w.dom === s.mojKlub ? 3 : 0; w.gg = w.dom === s.mojKlub ? 0 : 3; }
      const a = (s.archiwumMeczow ?? []).find((m) => m.sezon === s.sezon && m.kolejka === o.kolejka && m.rywal === rywal?.nazwa); if (a) { a.my = 3; a.oni = 0; }
      if (rywal) rywal.kasa -= o.oplata * 2;
      msg(s, `⚖️ Wydział Gier UWZGLĘDNIŁ protest: mecz ${zKlubem(rywal?.nazwa)} zweryfikowany jako walkower 3:0 dla Was (${o.zawodnik} ${o.powod}). Rywal ukarany grzywną, opłata protestowa zwrócona.`);
    } else if (o.prawda && o.dowody >= 0.6 && mk.kasa >= o.oplata) {
      // klub odwołuje się do Związkowej Komisji Odwoławczej (opłata od odwołania), decyzja w kolejnej kolejce
      mk.kasa -= o.oplata; (o as { odwolanie?: boolean }).odwolanie = true; o.decyzja = s.kolejka + 1;
      msg(s, `⚖️ Wydział Gier oddalił protest w sprawie meczu ${zKlubem(rywal?.nazwa)}, ale dowody są mocne — klub składa odwołanie do Związkowej Komisji Odwoławczej (opłata ${zl(o.oplata)}). Decyzja za tydzień.`);
    } else {
      o.status = "odrzucony";
      msg(s, `⚖️ Wydział Gier ODDALIŁ protest w sprawie meczu ${zKlubem(rywal?.nazwa)} — ${pick(["zawodnik był uprawniony do gry", "brak wystarczających dowodów", "protest złożony z uchybieniem formalnym", "kartki z innych rozgrywek nie sumują się"])}. Opłata ${zl(o.oplata)} przepada.`);
    }
  }
  for (const o of W.sedziowie) {
    if (o.skarga !== "zlozona" || (o.decyzja ?? 0) > s.kolejka) continue;
    if (o.ocena < 7.4 || (o.ocena < 7.8 && los() < 0.5)) { o.skarga = "uznana"; const ile = 1 + Math.floor(los() * 3); o.odsunietyDo = s.kolejka + ile; o.sezonKary = s.sezon; msg(s, `🧑‍⚖️ Kolegium Sędziów przyznało rację: ${o.sedzia} (ocena obserwatora ${o.ocena.toFixed(1).replace(".", ",")}) odsunięty od prowadzenia meczów na ${ile} ${ile === 1 ? "kolejkę" : "kolejki"} — w tym czasie nie dostanie obsady.`); }
    else { o.skarga = "oddalona"; const kara = Math.round(oplataSkargi(mk.poziom) / 2); mk.kasa -= kara; msg(s, `🧑‍⚖️ Kolegium oddaliło skargę na ${o.sedzia} — ocena obserwatora ${o.ocena.toFixed(1).replace(".", ",")}. Komisja Dyscyplinarna: upomnienie i ${zl(kara)} kary za publiczną krytykę sędziów.`); }
  }
  tydzienNadzoru(s); // 2.1.18 (P24/P83/P82): wezwanie → decyzja → 45 dni → zakaz rejestracji; kontrola licencyjna; niewypłacalność — wszystkie kluby
  // zaległości płacowe (kasa pod kreską = pensje nie są wypłacane na czas)
  // pensje nie są wypłacane, gdy dług przekracza ~2 tygodnie płac (mały minus to bieżąca płynność, nie zaległość)
  const place = mk.zawodnicy.reduce((a, id) => a + (s.zawodnicy[id]?.pensja ?? 0), 0);
  if (mk.kasa < -Math.max(3000, place * 2)) W.zaleglosci++; else if (W.zaleglosci > 0 && mk.kasa >= 0) {
    if (W.zakazTransferow) msg(s, "✅ Zaległości wobec zawodników spłacone — Izba PZPN zdjęła zakaz transferów.");
    W.zaleglosci = 0; W.zakazTransferow = false; W.izba = [];
  }
  const kadra = mk.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  if (W.zaleglosci === 0) return;
  if (W.zaleglosci === 4) { msg(s, "💸 Miesiąc zaległości w wypłatach — szatnia jest wściekła, morale spada. Spłać pensje, zanim sprawy trafią do PZPN."); }
  if (W.zaleglosci >= 4) for (const z of kadra) z.morale = Math.max(0, z.morale - 2);
  if (W.zaleglosci >= 9) { // ponad 2 miesiące
    const kz = s.karieraZawodnika?.zawodnikId; // 2.0.2: zawodnik kariery sam decyduje o wniosku (kontrakty/spory.ts)
    const zawodowi = kadra.filter((z) => z.kontraktTyp !== "amator" && z.id !== kz && !(s.kontrakty?.spory ?? []).some((x) => x.zid === z.id && x.st === "toczy"));
    if (zawodowi.length && los() < 0.3) {
      const z = pick(zawodowi);
      // 2.0.2: ten sam wniosek i ta sama izba co w karierze zawodnika (kontrakty/spory.ts)
      zlozSpor(s, z.id, "zaleglosci", { kwota: Math.round(z.pensja * 9), bezOplaty: true });
      msg(s, `📑 ${rozmowaKontraktowa(s, "izbaWniosekZawodnika", { z, klub: mk, kwota: Math.round(z.pensja * 9), sygn: sygnaturaIzby(z.id, s.sezon), sluchacz: "menedzer" })}`);
    }
    const amatorzy = kadra.filter((z) => z.kontraktTyp === "amator" && z.id !== kz);
    if (amatorzy.length && los() < 0.2) { const z = pick(amatorzy); odejdz(s, z); msg(s, `🚪 ${imieINazwisko(z)} (umowa amatorska) odchodzi z klubu — „nikt nie płaci za dojazdy od dwóch miesięcy”.`); }
  }
  for (const sp of nowePrzegraneKlubu(s, mk.id)) { // 2.0.2: decyzje izby ze wspólnego modułu (kontrakty/spory.ts)
    const z = s.zawodnicy[sp.zid]; if (!z || z.klubId !== s.mojKlub) continue;
    // 2.1.18: zakaz rejestracji nie od razu — 45 dni na zapłatę od decyzji (RSTP art. 24 ust. 4), wspólnie dla wszystkich klubów (nadzorFinansowy)
    if (z.id !== s.karieraZawodnika?.zawodnikId && los() < 0.5) { odejdz(s, z); msg(s, `📄 ${rozmowaKontraktowa(s, "izbaOdejscie", { z, klub: mk, sygn: sygnaturaIzby(sp.id, s.sezon), sluchacz: "menedzer" })}`); }
  }
}

/** Odejście zawodnika decyzją Izby / z powodu zaległości (amator). Łatka 21.22 (B1): wcześniej tylko filtrowało kadrę
 *  i zerowało klubId — zawodnik znikał z rynku, wypożyczony zachowywał klub macierzysty, brak wpisu w rejestrze.
 *  Teraz: wypożyczony wraca do klubu macierzystego (ta sama funkcja co przy końcu wypożyczenia — sezon.ts),
 *  pozostali rozwiązują umowę jak przy zwolnieniu (zwolnijZawodnika): koniec etapu kariery, rejestr, lista wolnych. */
function odejdz(s: StanGry, z: Zawodnik) {
  const mk = s.kluby[s.mojKlub];
  if (z.macierzysty && z.macierzysty !== s.mojKlub && s.kluby[z.macierzysty]) {
    wrocZWypozyczenia(s, z); // usuwa z kadry, zapisuje „powrot”, przywraca pensję i etap kariery
  } else {
    { const o = wpisKarieryOtwarty(z); if (o) { naliczSezonDoKariery(z); o.do = s.sezon; } } // zamknij etap kariery
    mk.zawodnicy = mk.zawodnicy.filter((id) => id !== z.id);
    zapiszTransfer(s, z, mk.nazwa, undefined, "rozwiazanie");
    zglosOdszkodowanie(s, z, mk.id, true); // P73: rozwiązanie z winy klubu (zaległości) — odszkodowanie wg RSTP art. 17 ust. 1 pkt ii
    z.klubId = null; z.kontraktDo = s.sezon; z.wystawiony = undefined; z.klauzula = undefined;
    z.macierzysty = undefined; z.wypozyczenieDo = undefined; z.wykup = undefined; z.juniorMacierzysty = undefined;
    if (z.pensjaPelna != null) { z.pensja = z.pensjaPelna; z.pensjaPelna = undefined; z.doplataMacierzystego = undefined; }
    if (!s.wolni.includes(z.id)) s.wolni.push(z.id);
  }
  mk.zawodnicy = mk.zawodnicy.filter((id) => id !== z.id);
  if (s.kapitan === z.id) s.kapitan = null;
  s.taktyka.sklad = s.taktyka.sklad.filter((id) => id !== z.id);
  if ((s.taktyka as { rezerwowi?: string[] }).rezerwowi) (s.taktyka as { rezerwowi?: string[] }).rezerwowi = (s.taktyka as { rezerwowi?: string[] }).rezerwowi!.filter((id) => id !== z.id);
}

/** Sędzia odsunięty decyzją Kolegium Sędziów (skarga uznana) — do końca kary nie może prowadzić meczów. */
export function sedziaOdsuniety(s: StanGry, nazwisko: string): boolean {
  return wydzial(s).sedziowie.some((o) => o.skarga === "uznana" && o.sedzia === nazwisko && o.sezonKary === s.sezon && (o.odsunietyDo ?? 0) > s.kolejka);
}
