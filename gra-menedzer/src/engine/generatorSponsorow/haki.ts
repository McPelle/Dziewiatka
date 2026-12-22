// Haki silnika (BEZ importu sezon.ts — sezon.ts i dzien.ts importują ten plik):
//  • dzienSponsorow(s, data)            — dzien.ts: zgłoszenia strojów, wyniki meczów (derby, forma), tydzień (satysfakcja,
//                                          sprawy, oferty przychodzące), miesiąc (raport ekwiwalentu, barter, upadłości, koszulka bez sponsora)
//  • meczDomowySponsorow(s, widzowie, derby, tv) — sezon.ts: frekwencja i transmisja meczu u siebie
//  • przelomSezonuSponsorow(s, wynik)  — sezon.ts (przed wygaśnięciem umów): premie z warunków, klauzule spadek/awans,
//                                          przedłużenia zadowolonych sponsorów, historia, wierzytelności
//  • umowaNaStroju(sp)                  — generatorReklamStroju: umowa oczekująca na zatwierdzenie wzoru stroju nie trafia na koszulkę
import { dopKlubu } from "../odmiana";
import { jestDerby } from "../derby";
import { zapiszWplyw } from "../poprawkiGracza/sponsorzy";
import { tabelaLigi } from "../swiat";
import type { Sponsor, SponsorTyp, StanGry } from "../types";
import { aktywniS, miesiacObslugi, odzyskWierzytelnosci, rozliczSwiadczenia, tydzienObslugi, umowaS, zapewnijWarunki, zmienSat } from "./obsluga";
import { atrakcyjnosc, generujOferte } from "./oferty";
import { sprawaDerby, sprawaSkandalKlubu, terminySpraw, tydzienSpraw } from "./sprawy";
import { centralny } from "./szczebel";
import { dzienGry, losS, mojKlub, stanSponsoringu, szczebelKlubu, wiad, zaokr, zlS } from "./stan";

/** Umowa widoczna na stroju meczowym (zgłoszenie wzoru zatwierdzone albo niepotrzebne). */
export const umowaNaStroju = (sp: Pick<Sponsor, "umowa">) => sp.umowa?.zgloszenie?.stan !== "oczekuje";

const kluczMiesiaca = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

export function dzienSponsorow(s: StanGry, data: Date): void {
  const k = mojKlub(s); if (!k || s.zwolniony) return;
  const st = stanSponsoringu(s);
  const d = dzienGry(s);
  if (d <= st.dzien && st.dzien !== 0) return;
  const pierwszy = st.dzien === 0;
  st.dzien = d;
  ustawMiesiacGry(s, data);
  zapewnijWarunki(s);
  if (st.frekwencja.sezon !== s.sezon) st.frekwencja = { sezon: s.sezon, suma: 0, mecze: 0, tv: 0 };
  // zgłoszenia wzoru stroju
  for (const sp of aktywniS(s)) {
    const z = sp.umowa?.zgloszenie;
    if (z?.stan === "oczekuje" && d >= z.doDnia) { z.stan = "zatwierdzone"; wiad(s, `✅ Organizator rozgrywek zatwierdził wzór stroju z nowym sponsorem — ${sp.nazwa} od najbliższego meczu na koszulce.`); }
  }
  // wyniki meczów ligowych
  skanujWyniki(s);
  terminySpraw(s);
  // oferty po terminie
  for (const of of st.oferty) if ((of.status === "otwarta" || of.status === "kontra") && of.wazna < d) { of.status = "wycofana"; of.ostatniaOdpowiedz = "Oferta wygasła — firma przeznaczyła budżet gdzie indziej."; }
  st.oferty = st.oferty.filter((o) => o.status === "otwarta" || o.status === "kontra" || o.wazna >= d - 30).slice(0, 40);
  // tydzień
  if (pierwszy || d - (st.flagi.tydzien ?? -99) >= 7) {
    st.flagi.tydzien = d;
    try { const l = s.ligi?.[k.poziom - 1]; if (l) st.flagi.miejsce = tabelaLigi(s, l).findIndex((w) => w.klubId === k.id) + 1; } catch { /* tabela */ }
    tydzienObslugi(s);
    skanujSkandale(s);
    if (!pierwszy) { tydzienSpraw(s); ofertyPrzychodzace(s); }
  }
  // miesiąc
  const km = kluczMiesiaca(data);
  if (st.flagi[`m:${km}`] == null) { st.flagi[`m:${km}`] = 1; if (!pierwszy) { const pm = new Date(data.getFullYear(), data.getMonth() - 1, 1); miesiacObslugi(s, kluczMiesiaca(pm)); } }
  // sprzątanie flag liczników miesięcznych (stare)
  if (d % 50 === 0) for (const key of Object.keys(st.flagi)) if (/^(fm|tv|m):\d{4}-\d{2}$/.test(key) && key.slice(-7) < kluczMiesiaca(new Date(data.getFullYear() - 1, data.getMonth(), 1))) delete st.flagi[key];
}

function skanujWyniki(s: StanGry): void {
  const k = mojKlub(s)!; const st = stanSponsoringu(s);
  const l = s.ligi?.[k.poziom - 1]; if (!l?.wyniki) return;
  for (let r = l.wyniki.length - 1; r >= 0; r--) {
    const w = (l.wyniki[r] ?? []).find((x) => x && (x.dom === k.id || x.gosc === k.id));
    if (!w) continue;
    const klucz = `${s.sezon}-${r}`;
    if (st.ostatniMecz === klucz) return;
    st.ostatniMecz = klucz;
    const uS = w.dom === k.id; const moje = uS ? w.gd : w.gg, ich = uS ? w.gg : w.gd;
    const rywal = s.kluby[uS ? w.gosc : w.dom];
    const delta = moje > ich ? 1 : moje < ich ? -1 : 0;
    st.flagi.forma = (st.flagi.forma ?? 0) + delta;
    for (const sp of aktywniS(s)) { const u = umowaS(s, sp); zmienSat(u, delta * 1.2 + (moje - ich <= -3 ? -2 : 0)); }
    let derby: string | null = null; try { derby = jestDerby(s, w.dom, w.gosc); } catch { derby = null; }
    if (derby && moje < ich && rywal) sprawaDerby(s, rywal.nazwa);
    if (derby && moje > ich) for (const sp of aktywniS(s)) zmienSat(umowaS(s, sp), 4);
    return;
  }
}

/** Skandal po stronie klubu: wykrywany w świeżych wiadomościach (kary, zamknięte trybuny, burdy, walkower). */
function skanujSkandale(s: StanGry): void {
  const st = stanSponsoringu(s);
  const ostatnia = st.wiadomosciWidziane;
  const nowe: string[] = [];
  for (const w of s.wiadomosci ?? []) { const id = `${w.sezon}|${w.kolejka}|${w.tekst.slice(0, 40)}`; if (id === ostatnia) break; nowe.push(w.tekst); }
  const pierwsza = s.wiadomosci?.[0]; if (pierwsza) st.wiadomosciWidziane = `${pierwsza.sezon}|${pierwsza.kolejka}|${pierwsza.tekst.slice(0, 40)}`;
  if (!ostatnia) return;
  const re = /zamknięci[ea] (stadionu|trybun|sektora)|zakaz wyjazdów|burd|zadym|walkower.{0,30}(z winy|naszego)|korupc|doping .*pozytywn|ukarany .*grzywn|wtargnięci/i;
  // 2.1.20: tylko afery WŁASNEGO klubu — wcześniej klauzulę etyczną uruchamiało szkolenie z uczciwości rozgrywek („korupcja”
  // w treści) i zamknięty stadion rywala, na którym klub gracza grał jako gość (ekonomia-rownowaga: Ekstraklasa −11,5%).
  const k = s.kluby[s.mojKlub];
  const swoje = (x: string) => x.startsWith("📜 Komunikat") || (!!k && (x.includes(k.nazwa) || x.includes(dopKlubu(k.nazwa)) || (!!k.stadion && x.includes(k.stadion)) || /(^|[^\p{L}])(nasz|naszego|naszej|naszych|u siebie)([^\p{L}]|$)/iu.test(x)));
  const t = nowe.find((x) => re.test(x) && !x.startsWith("🤝") && !x.startsWith("🎓") && swoje(x));
  if (t && (st.flagi.ostatniSkandal ?? -99) < dzienGry(s) - 30) {
    st.flagi.ostatniSkandal = dzienGry(s);
    const opis = t.replace(/^[^\p{L}]+/u, "").slice(0, 90);
    sprawaSkandalKlubu(s, opis);
  }
}

/** Oferty przychodzące (raz w tygodniu): wolne sloty, forma, frekwencja — od agencji, firm, lokalnych przedsiębiorców. */
function ofertyPrzychodzace(s: StanGry): void {
  const k = mojKlub(s)!; const st = stanSponsoringu(s); const sz = szczebelKlubu(s);
  if (k.rezerwaDla) return; // rezerwy = sekcja klubu macierzystego — firmy rozmawiają z klubem-matką (rezerwyKlubu)
  const otwarte = st.oferty.filter((o) => o.status === "otwarta" || o.status === "kontra").length; if (otwarte >= 6) return;
  const los = losS(s, "przychodzace", dzienGry(s));
  const atr = atrakcyjnosc(s).f;
  const zajete = new Set(aktywniS(s).map((x) => x.typ));
  const wolne: SponsorTyp[] = (["glowny", "rekaw", "plecy", "spodenki", "bandy", "napoje", "medyczny", "motoryzacyjny", "finansowy", "bukmacher", "medialny", "akademia", "treningowy", "przewoznik", "techniczny"] as SponsorTyp[])
    .filter((t) => !zajete.has(t) && !(t === "bukmacher" && k.poziom > 6) && !(t === "medialny" && k.poziom > 6) && !(t === "napoje" && !k.obiekty?.gastronomia));
  const p = (wolne.length ? 0.18 : 0.06) + atr * 0.15 + Math.max(0, (st.flagi.forma ?? 0)) * 0.03;
  if (!los.szansa(p)) return;
  const typ = wolne.length ? los.z(wolne) : los.z(["glowny", "rekaw", "bandy"] as SponsorTyp[]);
  const zrodlo = !centralny(sz) && los.szansa(0.25) ? "bylyZawodnik" : undefined;
  const of = generujOferte(s, typ, `in|${dzienGry(s)}`, { zrodlo, branza: typ === "napoje" && los.szansa(0.35) ? "piwo" : undefined, konkurencja: zajete.has(typ) });
  st.oferty.unshift(of);
  const kto = of.sponsor.umowa.zrodlo === "bylyZawodnik" ? `były zawodnik klubu, dziś właściciel firmy ${of.sponsor.nazwa}` : of.sponsor.umowa.agencja ? `agencja ${of.sponsor.umowa.agencja.nazwa} w imieniu ${of.sponsor.nazwa}` : of.sponsor.nazwa;
  wiad(s, `📨 Zapytanie sponsorskie: ${kto} — ${zlS(of.sponsor.wartosc)}/sezon${of.sponsor.umowa.barter ? ` + ${of.sponsor.umowa.barter.opis}` : ""}. Szczegóły: Sponsorzy → Oferty.`);
}

/** Mecz u siebie (sezon.ts): frekwencja do premii i raportów; transmisja TV. */
export function meczDomowySponsorow(s: StanGry, widzowie: number, derby: boolean, tv: boolean): void {
  if (!mojKlub(s)) return;
  const st = stanSponsoringu(s);
  if (st.frekwencja.sezon !== s.sezon) st.frekwencja = { sezon: s.sezon, suma: 0, mecze: 0, tv: 0 };
  st.frekwencja.suma += Math.max(0, widzowie); st.frekwencja.mecze++;
  const klucz = kluczZDniaGry(s);
  st.flagi[`fm:${klucz}`] = (st.flagi[`fm:${klucz}`] ?? 0) + widzowie;
  const sz = szczebelKlubu(s);
  const transmisja = tv || centralny(sz) || (s.tvRegion?.sezon === s.sezon && s.tvRegion.kolejka === s.kolejka);
  st.flagi[`tv:${klucz}`] = (st.flagi[`tv:${klucz}`] ?? 0) + (transmisja ? 2 : 1); // u siebie + (zwykle) wyjazd w tym okresie
  if (transmisja) st.frekwencja.tv++;
  for (const sp of aktywniS(s)) { realizacja1(s, sp); if (derby) zmienSat(umowaS(s, sp), 1); }
  if (widzowie > 0 && mojKlub(s)!.pojemnosc && widzowie >= mojKlub(s)!.pojemnosc * 0.95) for (const sp of aktywniS(s)) zmienSat(umowaS(s, sp), 2);
}
function realizacja1(s: StanGry, sp: Sponsor) { const st = stanSponsoringu(s); const id = umowaS(s, sp).id; const r = st.realizacja[id]; if (r && r.sezon === s.sezon) { r.mecze++; if (umowaS(s, sp).wymogi.lozaVip > 0 && (mojKlub(s)!.obiekty?.loze ?? 0) > 0) r.loza++; } }
/** Klucz miesiąca z daty gry zapamiętanej przez dzienSponsorow (bez importu dzien.ts). */
function kluczZDniaGry(s: StanGry): string { const st = stanSponsoringu(s); return st.flagi.km != null ? `${Math.floor(st.flagi.km / 100)}-${String(st.flagi.km % 100).padStart(2, "0")}` : `${s.sezon}-01`; }

/** Przełom sezonu (sezon.ts, przed wygaśnięciem umów). `wynik`: mistrz/awans/spadek/utrzymanie. */
export function przelomSezonuSponsorow(s: StanGry, wynik: string, puchar: boolean): void {
  const k = mojKlub(s); if (!k) return;
  const st = stanSponsoringu(s); zapewnijWarunki(s);
  const braki = rozliczSwiadczenia(s);
  if (braki.length) wiad(s, `📋 Rozliczenie świadczeń sponsorskich: ${braki.slice(0, 3).join("; ")} — partnerzy odnotowali braki.`);
  const frek = st.frekwencja.mecze ? st.frekwencja.suma / st.frekwencja.mecze : 0;
  // premie z warunków (te, których nie wypłaca sezon.ts przez sp.premia)
  for (const sp of aktywniS(s)) {
    const u = umowaS(s, sp); const P = u.premie; const wyplaty: [string, number][] = [];
    const wSp = sp.premia?.cel;
    if (P.mistrzostwo && wynik === "mistrz") wyplaty.push(["mistrzostwo", P.mistrzostwo]);
    if (P.europa && s.europa && (s.europa.faza !== "odpadl" || (s.europa.sciezka ?? []).some((x) => x.awans))) wyplaty.push(["puchary europejskie", P.europa]);
    if (P.frekwencja && frek >= P.frekwencja.prog) wyplaty.push([`frekwencję (śr. ${Math.round(frek)})`, P.frekwencja.kwota]);
    if (P.awans && wSp !== "awans" && (wynik === "awans" || wynik === "mistrz")) wyplaty.push(["awans", P.awans]);
    if (P.utrzymanie && wSp !== "utrzymanie" && wynik === "utrzymanie") wyplaty.push(["utrzymanie", P.utrzymanie]);
    if (P.puchar && wSp !== "puchar" && puchar) wyplaty.push(["puchar", P.puchar]);
    for (const [co, kw] of wyplaty) { k.kasa += kw; zapiszWplyw(s, sp.nazwa, kw, "premia"); wiad(s, `💰 ${sp.nazwa}: premia za ${co} — ${zlS(kw)}.`); }
    // satysfakcja po sezonie
    zmienSat(u, wynik === "mistrz" ? 15 : wynik === "awans" ? 12 : wynik === "spadek" ? -15 : 0);
  }
  // klauzule spadkowe / awansowe (umowy trwające dalej)
  for (const sp of aktywniS(s)) {
    if (sp.sezonDo <= s.sezon) continue;
    const u = umowaS(s, sp);
    if (wynik === "spadek" && u.klauzule.spadekObnizka) { const stara = sp.wartosc; sp.wartosc = zaokr(sp.wartosc * (1 - u.klauzule.spadekObnizka)); wiad(s, `📉 Klauzula spadkowa: ${sp.nazwa} obniża kwotę z ${zlS(stara)} do ${zlS(sp.wartosc)} za sezon.`); }
    if ((wynik === "awans" || wynik === "mistrz") && u.klauzule.awansPodwyzka) { const stara = sp.wartosc; sp.wartosc = zaokr(sp.wartosc * (1 + u.klauzule.awansPodwyzka)); wiad(s, `📈 Klauzula awansowa: ${sp.nazwa} podnosi kwotę z ${zlS(stara)} do ${zlS(sp.wartosc)} za sezon.`); }
  }
  // przedłużenia: kończące się umowy zadowolonych sponsorów
  const bonus = wynik === "mistrz" ? 1.2 : wynik === "awans" ? 1.15 : wynik === "spadek" ? 0.75 : 1;
  for (const sp of aktywniS(s)) {
    if (sp.sezonDo > s.sezon) continue;
    const u = umowaS(s, sp);
    const los = losS(s, "przedluzenie", sp.nazwa);
    const szansa = u.nieprzedluzy ? 0 : u.klauzule.opcjaPrzedluzenia ? 1 : Math.max(0, Math.min(0.95, (u.satysfakcja - 35) / 45));
    if (los.szansa(szansa)) {
      const stara = sp.wartosc; const mn = bonus * (0.95 + (u.satysfakcja - 60) / 400) * (u.klauzule.opcjaPrzedluzenia ? 1 : 1);
      sp.wartosc = zaokr(sp.wartosc * mn); u.kwotaStala = sp.wartosc; sp.sezonDo = s.sezon + los.int(1, 2); u.zrodlo = "przedluzenie";
      u.klauzule.opcjaPrzedluzenia = false;
      wiad(s, `✍️ ${sp.nazwa} przedłuża umowę do ${sp.sezonDo}: ${zlS(stara)} → ${zlS(sp.wartosc)} za sezon (satysfakcja ${Math.round(u.satysfakcja)}/100).`);
    } else {
      st.historia.unshift({ nazwa: sp.nazwa, typ: sp.typ, branza: u.branza, od: u.odSezonu, do: s.sezon, wartosc: sp.wartosc, powod: u.nieprzedluzy ? "sponsor nie przedłużył (relacje)" : u.satysfakcja < 45 ? "niezadowolenie sponsora" : "koniec umowy", satysfakcja: Math.round(u.satysfakcja) });
    }
  }
  if (st.historia.length > 120) st.historia.length = 120;
  odzyskWierzytelnosci(s);
  st.flagi.miesiacSezonu = 0;
  st.flagi.bezSponsora = 0;
}

/** Zapamiętanie bieżącego miesiąca gry (dla haka meczu bez importu dzien.ts). */
export function ustawMiesiacGry(s: StanGry, data: Date): void { stanSponsoringu(s).flagi.km = data.getFullYear() * 100 + data.getMonth() + 1; }
