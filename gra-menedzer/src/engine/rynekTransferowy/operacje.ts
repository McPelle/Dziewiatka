// Operacje transferowe gracza wprost z profilu zawodnika: sprzedaż do wybranego klubu (z klauzulami: % od następnego
// transferu, raty, prawo pierwokupu, klauzula odkupu), wypożyczenie z warunkami (udział w pensji, opłata, opcja /
// obowiązek wykupu — także warunkowy, klauzula gry) w obie strony, wymiana zawodników z dopłatą, rozwiązanie umowy
// (jednostronne albo za porozumieniem stron), odkup i pierwokup. Kluby AI odpowiadają po 1–2 dniach (przyjęcie,
// kontroferta, odmowa) wg potrzeb kadrowych, budżetu szczebla i realiów polskiej piłki (rynekRealia, generatorRynku).
import { resztaUmowy } from "../kontrakty/odszkodowanie";
import { blokadaOdejsciaPolaka } from "../mecz"; // B3
import { zlMies } from "../przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import { ekwiwalentKlubu } from "../sezon";
import { KALIBRACJA, zSzczebla } from "../kalibracja";
import { kwotaAI, sufitAmatorski } from "../generatorRynku/umowy";
import { przyjmijOferteRynku } from "../generatorRynku";
import { oknoSzczebla } from "../generatorRynku/okna";
import { stanRynku } from "../generatorRynku/stan";
import { jestAmatorem } from "../generatorRynku/amatorzy";
import { bogatyKlub, miejsceWKadrze, realnyPozaCentralnym, realnyTransfer } from "../rynekRealia";
import { cenaWywolawcza, ekwiwalentPZPN, oknoOtwarte, oplataWypozyczenia, wiadomosc, wyplacOdsprzedaz, wypozyczDoKlubu, wypozyczDoSiebie, zadaniePlacowe, zwolnijZawodnika, zakonczWypozyczenieTeraz } from "../sezon";
import { dlugoscKontraktu, koniecUmowy, kontraktTyp, nadajNumerNowemu, pensjaDla, przejscieDoKlubu, wartosc, zakresUmiej } from "../swiat";
import { zapiszTransfer } from "../rejestrTransferow";
import { autoSklad } from "../mecz";
import { uzupelnijZPlanu } from "../poprawkiGracza/sklad";
import { zakazTransferow } from "../wydzialGier";
import { bierOsoby, dopKlubu, dopOsoby, imieINazwisko, zZe, zKlubem, zKlubu } from "../odmiana";
import { zl } from "../losuj";
import { limitWypozyczenPro } from "./przepisy";
import { wycenaTransferowa } from "./wycena";
import { premieUmowyBezNegocjacji } from "../aiKlubu/premieUmowy";
import { blokadaZgloszenia } from "../kadryLimity/zgloszenie";
import { dzisTr, losStalyTr, losTr, stanRynkuTr } from "./stan";
import type { Propozycja, WarunkiWypozyczenia } from "./typy";
import type { Klub, StanGry, Zawodnik } from "../types";
import { czTer } from "../audyt2026/rodzaj";

const aktywny = (k?: Klub) => !!k && !k.pozaLiga && !k.pozaPiramida && !k.wycofany && !k.rezerwaDla;
const r100 = (x: number) => Math.round(x / 100) * 100;
const tydzien = (s: StanGry) => Math.floor(dzisTr(s) / 7);
const moj = (s: StanGry) => s.kluby[s.mojKlub];
const nowyId = (s: StanGry) => { const st = stanRynkuTr(s); st.n = (st.n + 1) >>> 0; return `p${dzisTr(s).toString(36)}${st.n.toString(36)}`; };
const wToku = (s: StanGry, zId: string) => stanRynkuTr(s).prop.some((p) => p.z === zId && (p.st === "czeka" || p.st === "kontra") && p.typ !== "pierwokup");

/** Budżet transferowy klubu AI (część kasy wg szczebla; kluby amatorskie — sufit z gminy i od sponsora). */
export function budzetTransferowyAI(k: Klub): number {
  const udz = [0.45, 0.4, 0.35, 0.3, 0.25, 0.2][Math.min(6, Math.max(1, k.poziom)) - 1];
  return Math.max(0, Math.min(Math.round(k.kasa * udz), sufitAmatorski(k)));
}
/** Próg kasy, od którego klub AI w ogóle kupuje za gotówkę (hak sezon.ts → rynekAI; wcześniej 60 000 zł na każdym szczeblu). */
export function progZakupuAI(poziom: number): number { return [400_000, 150_000, 60_000, 25_000, 8_000, 3_000, 1_500, 1_000, 800][Math.min(9, Math.max(1, poziom)) - 1]; }

/** Jak bardzo klub potrzebuje zawodnika na tej pozycji (miejsce w hierarchii jego kadry po przyjściu). */
function potrzeba(s: StanGry, k: Klub, z: Zawodnik): number {
  const lepsi = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.poz === z.poz && x.umiej > z.umiej).length;
  const sloty = ({ BR: 1, OBR: 4, POM: 4, NAP: 2 } as Record<string, number>)[z.poz] ?? 3;
  return lepsi < sloty * 0.5 ? 1.2 : lepsi < sloty ? 1.05 : lepsi < sloty * 2 ? 0.8 : 0.5;
}

export interface Chetny { klub: Klub; kwota: number; opis: string; amator: boolean }
/** Kwota, jaką klub AI realnie zapłaci za zawodnika gracza (0 = nie chce / nie stać). Deterministyczna w danym tygodniu. */
export function ofertaKlubuZa(s: StanGry, z: Zawodnik, k: Klub): number {
  const m = moj(s);
  const r = losStalyTr(`chetny|${k.id}|${z.id}|${tydzien(s)}`);
  if (jestAmatorem(z)) { // amator: zamiast odstępnego — ekwiwalent za wyszkolenie albo „porozumienie” (kilkaset złotych)
    const ekw = z.wiek <= 23 ? ekwiwalentKlubu(s, z, k) : 0;
    return ekw > 0 ? ekw : r.int(2, 12) * 100;
  }
  const baza = kwotaAI(s, z, m, k) * potrzeba(s, k, z) * (0.9 + r.f() * 0.2);
  return Math.max(0, Math.min(r100(baza), r100(budzetTransferowyAI(k))));
}
/** Kluby AI zainteresowane kupnem zawodnika gracza (w oknie ich szczebla, realny kierunek, budżet). */
export function chetniNaZawodnika(s: StanGry, zId: string, ile = 8): Chetny[] {
  const z = s.zawodnicy[zId]; const m = moj(s); if (!z || !m) return [];
  const amator = jestAmatorem(z);
  const out: Chetny[] = [];
  for (const k of Object.values(s.kluby)) {
    if (!aktywny(k) || k.id === m.id || blokadaZgloszenia(s, k.id, z)) continue; // kadryLimity: limit kadry / lista A
    if (k.poziom < m.poziom - 2 || k.poziom > m.poziom + 2) continue;
    if (m.poziom >= 5 && (k.woj ?? "") !== (m.woj ?? "")) continue; // od V ligi w dół rynek regionalny (ten sam ZPN)
    if (!oknoSzczebla(s, k.poziom)) continue;
    if (realnyTransfer(s, z, m, k) !== "kupno" && !(k.poziom > m.poziom && z.wiek >= 29 && !realnyPozaCentralnym(z, k))) continue;
    const pot = potrzeba(s, k, z); if (pot < 0.8) continue;
    const kwota = ofertaKlubuZa(s, z, k);
    if (!amator && kwota < Math.max(500, wycenaTransferowa(s, z) * 0.15)) continue;
    const opis = [k.poziom < m.poziom ? "wyższa liga" : k.poziom > m.poziom ? "niższa liga" : "ta sama liga", pot >= 1.2 ? `pilnie szuka: ${z.pozS ?? z.poz}` : pot >= 1.05 ? `szuka do składu (${z.pozS ?? z.poz})` : "do rotacji",
      (k.woj ?? "") === (m.woj ?? "") ? "z regionu" : "", bogatyKlub(s, k) ? "bogaty sponsor" : ""].filter(Boolean).join(" · ");
    out.push({ klub: k, kwota, opis, amator });
  }
  return out.sort((a, b) => b.kwota - a.kwota).slice(0, ile);
}

function wspolneSprzedazy(s: StanGry, z: Zawodnik | undefined): string | null {
  const m = moj(s);
  if (!z || z.klubId !== m.id) return "To nie jest zawodnik Twojego klubu.";
  if (z.macierzysty) return "Zawodnik jest u Was na wypożyczeniu — należy do innego klubu.";
  if (!oknoOtwarte(s)) return "Okno transferowe jest zamknięte — sprzedaż, wypożyczenie i wymiana tylko w oknie.";
  if (wToku(s, z.id)) return "W sprawie tego zawodnika czekasz już na odpowiedź klubu.";
  return null;
}

export interface OpcjeSprzedazy { ods?: number; odkup?: number; pierwokup?: boolean; raty?: number }
/** Propozycja sprzedaży zawodnika wybranemu klubowi (odpowiedź po 1–2 dniach). */
export function zaproponujSprzedaz(s: StanGry, zId: string, klubId: string, kwota: number, o: OpcjeSprzedazy = {}): string | null {
  const z = s.zawodnicy[zId]; const k = s.kluby[klubId];
  const b = wspolneSprzedazy(s, z); if (b) return b;
  if (!aktywny(k)) return "Ten klub nie bierze udziału w rozgrywkach.";
  if (moj(s).zawodnicy.length <= 14) return "Za mała kadra, żeby sprzedawać (min 15).";
  if (!(kwota >= 0)) return "Podaj kwotę.";
  if (jestAmatorem(z!) && (o.odkup || o.pierwokup || (o.raty ?? 1) > 1)) return "Amator: odejście za zgodą klubu i ekwiwalentem — bez klauzul odkupu, pierwokupu i rat.";
  const r = losTr(s, `sprz|${zId}`);
  stanRynkuTr(s).prop.push({ id: nowyId(s), typ: "sprzedaz", z: zId, k: klubId, kw: r100(kwota), ...(o.ods ? { ods: o.ods } : {}), ...(o.odkup ? { odkup: r100(o.odkup) } : {}), ...(o.pierwokup ? { pierwokup: true } : {}), ...((o.raty ?? 1) > 1 ? { raty: o.raty } : {}), dz: dzisTr(s), odp: dzisTr(s) + r.int(1, 2), st: "czeka" });
  return null;
}

/** Ile klub kupujący „odejmuje” w głowie za klauzule (sell-on, odkup, pierwokup) i dodaje za raty. */
function korektaKlauzul(p: Propozycja): number {
  return 1 - (p.ods ?? 0) / 200 - (p.odkup ? 0.08 : 0) - (p.pierwokup ? 0.03 : 0) + Math.max(0, (p.raty ?? 1) - 1) * 0.04;
}

function rozpatrzSprzedaz(s: StanGry, p: Propozycja): void {
  const z = s.zawodnicy[p.z], k = s.kluby[p.k], m = moj(s);
  if (!z || !k || z.klubId !== m.id) { p.st = "odrzucona"; p.tekst = "Nieaktualne — zawodnik nie jest już w klubie."; return; }
  const maks = ofertaKlubuZa(s, z, k) * korektaKlauzul(p);
  const chce = realnyTransfer(s, z, m, k) === "kupno" || (k.poziom > m.poziom && z.wiek >= 29 && !realnyPozaCentralnym(z, k));
  if (!chce || maks <= 0) { p.st = "odrzucona"; p.tekst = `${k.nazwa}: „Dziękujemy, ale nie szukamy teraz zawodnika na tę pozycję”.`; wiadomosc(s, `❌ ${p.tekst}`); return; }
  if (p.kw <= maks) { wykonajSprzedaz(s, p, p.kw); return; }
  if (p.kw <= maks * 1.2) {
    p.st = "kontra"; p.kontra = r100(maks); p.odp = dzisTr(s) + 5;
    p.tekst = `${k.nazwa} ${czTer(k.nazwa, "proponuje", "proponują")} ${zl(p.kontra)} za ${imieINazwisko(z)} (z Twoimi klauzulami). Oferta ważna 5 dni.`;
    wiadomosc(s, `↩ ${p.tekst}`); return;
  }
  p.st = "odrzucona"; p.tekst = `${k.nazwa} ${czTer(k.nazwa, "odrzuca", "odrzucają")} — ${zl(p.kw)} to dla nich za dużo (stać ich najwyżej na ok. ${zl(r100(maks))}).`; wiadomosc(s, `❌ ${p.tekst}`);
}

function wykonajSprzedaz(s: StanGry, p: Propozycja, kwota: number): string | null {
  const z = s.zawodnicy[p.z], k = s.kluby[p.k], m = moj(s);
  if (!z || !k || z.klubId !== m.id) { p.st = "odrzucona"; return "Nieaktualne."; }
  if (!oknoOtwarte(s)) { p.st = "wygasla"; p.tekst = "Okno się zamknęło przed finalizacją."; return p.tekst; }
  s.oferty.push({ zawodnikId: z.id, klubId: k.id, kwota, waznaDo: s.kolejka + 1, odDnia: s.licznikDni, ...(p.ods ? { odsprzedazProc: p.ods } : {}) });
  const b = przyjmijOferteRynku(s, s.oferty.length - 1);
  if (b) { s.oferty = s.oferty.filter((o) => !(o.zawodnikId === z.id && o.klubId === k.id && o.kwota === kwota)); p.st = "odrzucona"; p.tekst = b; wiadomosc(s, `⚠ Sprzedaż ${imieINazwisko(z)} nie doszła do skutku: ${b}`); return b; }
  const raty = Math.max(1, p.raty ?? 1);
  if (raty > 1 && kwota > 0) { // kupujący płaci 1. ratę teraz, resztę w kolejnych sezonach (należność Twojego klubu)
    const teraz = Math.ceil(kwota / raty / 100) * 100, reszta = kwota - teraz;
    m.kasa -= reszta; k.kasa += reszta;
    stanRynkuTr(s).nal.push({ od: k.id, dla: m.id, kw: r100(reszta / (raty - 1)), ile: raty - 1, z: z.id });
  }
  const st = stanRynkuTr(s);
  if (p.odkup) st.prawa.push({ z: z.id, dla: m.id, u: k.id, typ: "odkup", kw: p.odkup, doS: s.sezon + 2 });
  if (p.pierwokup) st.prawa.push({ z: z.id, dla: m.id, u: k.id, typ: "pierwokup", doS: s.sezon + 3 });
  p.st = "wykonana";
  const kl = [p.ods ? `${p.ods}% od następnego transferu` : "", raty > 1 ? `${raty} raty` : "", p.odkup ? `odkup za ${zl(p.odkup)} (2 sezony)` : "", p.pierwokup ? "prawo pierwokupu" : ""].filter(Boolean).join(", ");
  p.tekst = `Sprzedany do ${dopKlubu(k.nazwa)} za ${zl(kwota)}${kl ? ` (${kl})` : ""}.`;
  if (kl) wiadomosc(s, `📄 Umowa ${zKlubem(k.nazwa)}: ${kl}.`);
  return null;
}

// ——— Wypożyczenia z warunkami ———
export interface Gotowosc { chce: boolean; proc: number; oplata: number; wykupMax: number; graMax: number; powod: string }
/** Gotowość klubu AI do wypożyczenia zawodnika gracza (ile % pensji pokryje, jaka opłata, wykup). */
export function gotowoscWypozyczenia(s: StanGry, z: Zawodnik, k: Klub): Gotowosc {
  const m = moj(s); const d = k.poziom - m.poziom;
  const r = losStalyTr(`wyp|${k.id}|${z.id}|${tydzien(s)}`);
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej);
  const prog = kadra[Math.min(13, kadra.length - 1)]?.umiej ?? 0;
  const zagra = z.umiej >= prog - 2 || (z.wiek <= 21 && z.potencjal >= zakresUmiej(k.poziom)[1]);
  const zaDobry = z.umiej > zakresUmiej(k.poziom)[1] + 8 && z.wiek > 23;
  const pelna = !!blokadaZgloszenia(s, k.id, z); // kadryLimity
  const chce = zagra && !zaDobry && d >= -1 && !pelna;
  const proc = Math.round(Math.max(0, Math.min(100, (d <= 0 ? 90 : d === 1 ? 65 : d === 2 ? 45 : 30) + r.int(-10, 10))) / 5) * 5;
  const oplata = jestAmatorem(z) ? 0 : r100(Math.min(wycenaTransferowa(s, z) * (d <= 0 ? 0.12 : 0.06), Math.max(0, k.kasa) * 0.08));
  const wykupMax = jestAmatorem(z) ? 0 : r100(kwotaAI(s, z, m, k) * 1.3);
  return { chce, proc, oplata, wykupMax, graMax: zagra ? 60 : 30, powod: !zagra ? "nie widzą go w składzie" : zaDobry ? "za drogi i za dobry na ich ligę" : d < -1 ? "to za wysoko" : pelna ? "kadra pełna (limit zgłoszeń)" : "" };
}
/** Kluby, które przyjmą zawodnika gracza na wypożyczenie (z ich gotowością). */
export function klubyDoWypozyczenia(s: StanGry, zId: string, ile = 8): { klub: Klub; g: Gotowosc }[] {
  const z = s.zawodnicy[zId]; const m = moj(s); if (!z) return [];
  const out: { klub: Klub; g: Gotowosc }[] = [];
  for (const k of Object.values(s.kluby)) {
    if (!aktywny(k) || k.id === m.id || k.rezerwaDla === m.id) continue;
    if (k.poziom < m.poziom - 1 || k.poziom > m.poziom + 3) continue;
    if (m.poziom >= 5 && (k.woj ?? "") !== (m.woj ?? "")) continue;
    const g = gotowoscWypozyczenia(s, z, k); if (!g.chce) continue;
    out.push({ klub: k, g });
  }
  return out.sort((a, b) => (b.g.proc - a.g.proc) || (a.klub.poziom - b.klub.poziom)).slice(0, ile);
}

function sprawdzWarunki(w: WarunkiWypozyczenia): string | null {
  if (w.proc < 0 || w.proc > 100) return "Udział w pensji: od 0 do 100%.";
  if (w.oplata < 0) return "Opłata nie może być ujemna.";
  if (w.obowiazek && !w.wykup) return "Obowiązek wykupu wymaga kwoty wykupu.";
  if (w.gra && (w.gra.proc < 10 || w.gra.proc > 90)) return "Klauzula gry: od 10 do 90% meczów.";
  return null;
}
/** Wypożycz SWOJEGO zawodnika do wybranego klubu z warunkami (odpowiedź po 1–2 dniach). */
export function zaproponujWypozyczenie(s: StanGry, zId: string, klubId: string, w: WarunkiWypozyczenia): string | null {
  const z = s.zawodnicy[zId]; const k = s.kluby[klubId]; const m = moj(s);
  const b = wspolneSprzedazy(s, z) ?? sprawdzWarunki(w); if (b) return b;
  if (!aktywny(k)) return "Ten klub nie bierze udziału w rozgrywkach.";
  if (m.zawodnicy.length <= 15) return "Za mała kadra, żeby wypożyczać (min 15).";
  { const l = limitWypozyczenPro(s, m.id, k.id, z!, "z"); if (l) return l; }
  if (jestAmatorem(z!) && (w.wykup || w.oplata)) return "Amator: wypożyczenie bez opłat i wykupu (karta zawodnika wraca po sezonie).";
  stanRynkuTr(s).prop.push({ id: nowyId(s), typ: "wypOut", z: zId, k: klubId, kw: 0, w: { ...w }, dz: dzisTr(s), odp: dzisTr(s) + losTr(s, "wypOut").int(1, 2), st: "czeka" });
  return null;
}
/** Wypożycz CUDZEGO zawodnika do siebie z warunkami (odpowiedź klubu macierzystego po 1–2 dniach). */
export function zaproponujWypozyczenieDoSiebie(s: StanGry, zId: string, w: WarunkiWypozyczenia): string | null {
  const z = s.zawodnicy[zId]; const m = moj(s);
  if (zakazTransferow(s)) return "⛔ Zakaz transferów (Izba PZPN) — najpierw spłać zaległości wobec zawodników.";
  if (!z || !z.klubId || z.klubId === m.id) return "Tego zawodnika nie można wypożyczyć.";
  if (z.macierzysty) return `${imieINazwisko(z)} jest już na wypożyczeniu — dalsze podnajęcie jest zabronione.`;
  if (!oknoOtwarte(s)) return "Okno transferowe jest zamknięte.";
  { const bl = blokadaZgloszenia(s, m.id, z); if (bl) return `⛔ ${bl}`; }
  if (wToku(s, zId)) return "Już czekasz na odpowiedź w sprawie tego zawodnika.";
  const b = sprawdzWarunki(w); if (b) return b;
  { const l = limitWypozyczenPro(s, m.id, z.klubId, z, "do"); if (l) return l; }
  stanRynkuTr(s).prop.push({ id: nowyId(s), typ: "wypIn", z: zId, k: z.klubId, kw: 0, w: { ...w }, dz: dzisTr(s), odp: dzisTr(s) + losTr(s, "wypIn").int(1, 2), st: "czeka" });
  return null;
}

function rozpatrzWypOut(s: StanGry, p: Propozycja): void {
  const z = s.zawodnicy[p.z], k = s.kluby[p.k], w = p.w!;
  if (!z || !k || z.klubId !== s.mojKlub) { p.st = "odrzucona"; p.tekst = "Nieaktualne."; return; }
  const g = gotowoscWypozyczenia(s, z, k);
  if (!g.chce) { p.st = "odrzucona"; p.tekst = `${k.nazwa} ${czTer(k.nazwa, "nie weźmie", "nie wezmą")} ${dopOsoby(z)} — ${g.powod}.`; wiadomosc(s, `❌ ${p.tekst}`); return; }
  const okW = !w.wykup || (w.obowiazek ? w.wykup <= g.wykupMax * 0.85 : w.wykup <= g.wykupMax * 1.6);
  const okG = !w.gra || (w.gra.proc <= g.graMax && w.gra.kara <= Math.max(0, k.kasa) * 0.05);
  if (w.proc <= g.proc && w.oplata <= g.oplata && okW && okG) { wykonajWypOut(s, p, w); return; }
  const kw: WarunkiWypozyczenia = { proc: Math.min(w.proc, g.proc), oplata: Math.min(w.oplata, g.oplata), ...(w.wykup && okW ? { wykup: w.wykup, obowiazek: w.obowiazek, warunek: w.warunek } : w.wykup && g.wykupMax > 0 ? { wykup: g.wykupMax } : {}), ...(w.gra && okG ? { gra: w.gra } : {}) };
  p.st = "kontra"; p.kontraW = kw; p.odp = dzisTr(s) + 5;
  p.tekst = `${k.nazwa}: pokryjemy ${kw.proc}% pensji${kw.oplata ? `, opłata ${zl(kw.oplata)}` : ", bez opłaty"}${kw.wykup ? `, opcja wykupu ${zl(kw.wykup)}${kw.obowiazek ? " (obowiązek)" : ""}` : ""}${w.gra && !okG ? " — bez klauzuli gry" : ""}.`;
  wiadomosc(s, `↩ Wypożyczenie ${imieINazwisko(z)} — ${p.tekst}`);
}
function wykonajWypOut(s: StanGry, p: Propozycja, w: WarunkiWypozyczenia): string | null {
  const z = s.zawodnicy[p.z], k = s.kluby[p.k], m = moj(s);
  if (!z || !k || z.klubId !== m.id || z.macierzysty) { p.st = "odrzucona"; p.tekst = "Nieaktualne — zawodnik nie jest już w klubie."; return p.tekst; }
  const b = wypozyczDoKlubu(s, p.z, p.k, w.proc);
  if (!b && / wypożyczony do /.test(s.wiadomosci[0]?.tekst ?? "")) s.wiadomosci.shift(); // zastąpiony pełnym komunikatem z warunkami
  if (b) { p.st = "odrzucona"; p.tekst = b; wiadomosc(s, `⚠ Wypożyczenie ${imieINazwisko(z)} nie doszło do skutku: ${b}`); return b; }
  if (w.oplata > 0) { k.kasa -= w.oplata; m.kasa += w.oplata; }
  if (w.wykup) z.wykup = { kwota: w.wykup, obowiazek: !!w.obowiazek, klubId: m.id };
  const st = stanRynkuTr(s);
  if (w.gra || (w.obowiazek && w.warunek)) st.gra.push({ z: z.id, wl: m.id, pl: k.id, proc: w.gra?.proc ?? 0, kara: w.gra?.kara ?? 0, s: s.sezon, ...(w.obowiazek && w.warunek ? { war: w.warunek } : {}) });
  p.st = "wykonana"; p.w = w;
  p.tekst = `Wypożyczony do ${dopKlubu(k.nazwa)}: pokrywają ${w.proc}% pensji${w.oplata ? `, opłata ${zl(w.oplata)}` : ""}${w.wykup ? `, ${w.obowiazek ? `obowiązek wykupu${w.warunek ? ` (${OPIS_WARUNKU[w.warunek]})` : ""}` : "opcja wykupu"} ${zl(w.wykup)}` : ""}${w.gra ? `, klauzula gry ${w.gra.proc}% meczów (kara ${zl(w.gra.kara)})` : ""}.`;
  wiadomosc(s, `🔁 ${imieINazwisko(z)} — ${p.tekst}`);
  return null;
}
export const OPIS_WARUNKU = { utrzymanie: "przy utrzymaniu w lidze", awans: "przy awansie", mecze: "po połowie meczów ligowych" } as const;

function rozpatrzWypIn(s: StanGry, p: Propozycja): void {
  const z = s.zawodnicy[p.z], wl = s.kluby[p.k], m = moj(s), w = p.w!;
  if (!z || !wl || z.klubId !== wl.id) { p.st = "odrzucona"; p.tekst = "Nieaktualne — zawodnik zmienił klub."; return; }
  const kluczowy = miejsceWKadrze(s, z) <= ({ BR: 1, OBR: 3, POM: 3, NAP: 1 } as Record<string, number>)[z.poz] && z.wiek > 21;
  if (kluczowy) { p.st = "odrzucona"; p.tekst = `${wl.nazwa}: „Nie wypożyczamy podstawowego zawodnika”.`; wiadomosc(s, `❌ ${p.tekst}`); return; }
  if (m.poziom + 1 < wl.poziom) { p.st = "odrzucona"; p.tekst = `${imieINazwisko(z)} gra za wysoko, żeby zejść do Was na wypożyczenie.`; return; }
  const r = losStalyTr(`wypIn|${wl.id}|${z.id}|${tydzien(s)}`);
  const d = m.poziom - wl.poziom; // >0: biorę z wyższej ligi
  const dopMax = Math.min(85, (d <= 0 ? 0 : 35 + d * 20) + (z.wiek <= 23 ? 15 : 0) + r.int(-5, 10)); // ile % pensji gotowi dopłacać
  const oplMin = jestAmatorem(z) ? 0 : d > 0 ? 0 : r100(oplataWypozyczenia(s, z) * 0.7);
  const cena = cenaWywolawcza(s, z.id);
  const okW = !w.wykup || w.wykup >= cena * (w.obowiazek ? 0.8 : 0.95);
  if (100 - w.proc <= dopMax && w.oplata >= oplMin && okW) { wykonajWypIn(s, p, w); return; }
  const kw: WarunkiWypozyczenia = { proc: Math.max(w.proc, 100 - dopMax), oplata: Math.max(w.oplata, oplMin), ...(w.wykup ? { wykup: Math.max(w.wykup, r100(cena * (w.obowiazek ? 0.8 : 0.95))), obowiazek: w.obowiazek, warunek: w.warunek } : {}), ...(w.gra ? { gra: w.gra } : {}) };
  p.st = "kontra"; p.kontraW = kw; p.odp = dzisTr(s) + 5;
  p.tekst = `${wl.nazwa}: Wy płacicie ${kw.proc}% pensji${kw.oplata ? `, opłata ${zl(kw.oplata)}` : ""}${kw.wykup ? `, wykup ${zl(kw.wykup)}` : ""}.`;
  wiadomosc(s, `↩ Wypożyczenie ${imieINazwisko(z)} — ${p.tekst}`);
}
function wykonajWypIn(s: StanGry, p: Propozycja, w: WarunkiWypozyczenia): string | null {
  const z = s.zawodnicy[p.z], wl = s.kluby[p.k], m = moj(s);
  if (!z || !wl || z.klubId !== wl.id || z.macierzysty) { p.st = "odrzucona"; p.tekst = "Nieaktualne — zawodnik zmienił klub."; return p.tekst; }
  const domyslna = wl.poziom < m.poziom ? 0 : oplataWypozyczenia(s, z);
  if (m.kasa < Math.max(domyslna, w.oplata)) { p.st = "odrzucona"; p.tekst = `Brakuje na opłatę (${zl(w.oplata)}).`; return p.tekst; }
  const b = wypozyczDoSiebie(s, p.z);
  if (!b && /^Wypożyczono /.test(s.wiadomosci[0]?.tekst ?? "")) s.wiadomosci.shift(); // komunikat z domyślną opłatą — zastąpiony pełnym (niżej)
  if (b) { p.st = "odrzucona"; p.tekst = b; wiadomosc(s, `⚠ Wypożyczenie ${imieINazwisko(z)} nie doszło do skutku: ${b}`); return b; }
  m.kasa += domyslna - w.oplata; wl.kasa += w.oplata; // uzgodniona opłata trafia do klubu macierzystego
  const pelna = z.pensjaPelna ?? z.pensja;
  z.doplataMacierzystego = Math.round(pelna * (100 - w.proc) / 100 / 10) * 10;
  z.pensja = Math.max(0, pelna - z.doplataMacierzystego);
  if (w.wykup) z.wykup = { kwota: w.wykup, obowiazek: !!w.obowiazek, klubId: wl.id };
  if (w.gra || (w.obowiazek && w.warunek)) stanRynkuTr(s).gra.push({ z: z.id, wl: wl.id, pl: m.id, proc: w.gra?.proc ?? 0, kara: w.gra?.kara ?? 0, s: s.sezon, ...(w.obowiazek && w.warunek ? { war: w.warunek } : {}) });
  p.st = "wykonana"; p.w = w;
  p.tekst = `Wypożyczony ${zKlubu(wl.nazwa)}: płacisz ${w.proc}% pensji (${zlMies(s, z.pensja, wl.poziom)})${w.oplata ? `, opłata ${zl(w.oplata)}` : ""}${w.wykup ? `, ${w.obowiazek ? "obowiązek" : "opcja"} wykupu ${zl(w.wykup)}` : ""}${w.gra ? `, klauzula gry ${w.gra.proc}%` : ""}.`;
  wiadomosc(s, `🔁 ${imieINazwisko(z)} — ${p.tekst}`);
  return null;
}

// ——— Wymiana zawodników ———
/** Propozycja wymiany: Twój zawodnik za zawodnika innego klubu, z dopłatą (kw > 0 — dopłacasz Ty, kw < 0 — partner). */
export function zaproponujWymiane(s: StanGry, mojZId: string, ichZId: string, doplata: number): string | null {
  const mz = s.zawodnicy[mojZId], tz = s.zawodnicy[ichZId], m = moj(s);
  const b = wspolneSprzedazy(s, mz); if (b) return b;
  if (zakazTransferow(s)) return "⛔ Zakaz transferów (Izba PZPN).";
  if (!tz || !tz.klubId || tz.klubId === m.id) return "Wybierz zawodnika innego klubu.";
  if (tz.macierzysty) return `${imieINazwisko(tz)} jest na wypożyczeniu — nie może być częścią wymiany.`;
  if (jestAmatorem(mz!) !== jestAmatorem(tz)) return "Wymiana amatora za zawodowca nie przejdzie — inne zasady zmiany klubu.";
  if (doplata > 0 && m.kasa < doplata) return `Brakuje na dopłatę (${zl(doplata)}).`;
  if (wToku(s, ichZId)) return "Już czekasz na odpowiedź w sprawie tego zawodnika.";
  stanRynkuTr(s).prop.push({ id: nowyId(s), typ: "wymiana", z: mojZId, z2: ichZId, k: tz.klubId, kw: r100(doplata), dz: dzisTr(s), odp: dzisTr(s) + losTr(s, "wym").int(1, 2), st: "czeka" });
  return null;
}
/** Wartość wymiany w oczach partnera: (ile wart dla nich Twój zawodnik + Twoja dopłata) − (ile chcą za swojego). */
export function bilansWymiany(s: StanGry, mojZId: string, ichZId: string): { dlaNich: number; ich: number; brakuje: number } {
  const mz = s.zawodnicy[mojZId], tz = s.zawodnicy[ichZId]; const k = tz?.klubId ? s.kluby[tz.klubId] : undefined;
  if (!mz || !tz || !k) return { dlaNich: 0, ich: 0, brakuje: 0 };
  const dlaNich = jestAmatorem(mz) ? 0 : r100(kwotaAI(s, mz, moj(s), k) * potrzeba(s, k, mz));
  const ich = jestAmatorem(tz) ? 0 : cenaWywolawcza(s, tz.id);
  return { dlaNich, ich, brakuje: r100(Math.max(0, ich * 0.95 - dlaNich)) };
}
function rozpatrzWymiane(s: StanGry, p: Propozycja): void {
  const mz = s.zawodnicy[p.z], tz = s.zawodnicy[p.z2!], k = s.kluby[p.k], m = moj(s);
  if (!mz || !tz || !k || mz.klubId !== m.id || tz.klubId !== k.id) { p.st = "odrzucona"; p.tekst = "Nieaktualne."; return; }
  const zgodaMoj = realnyTransfer(s, mz, m, k) === "kupno" || k.poziom <= m.poziom;
  const zgodaIch = m.poziom - k.poziom <= 1;
  if (!zgodaMoj || !zgodaIch) { p.st = "odrzucona"; p.tekst = !zgodaIch ? `${imieINazwisko(tz)} nie zejdzie aż tak nisko.` : `${imieINazwisko(mz)} nie chce przechodzić do ${dopKlubu(k.nazwa)}.`; wiadomosc(s, `❌ Wymiana: ${p.tekst}`); return; }
  const bw = bilansWymiany(s, p.z, p.z2!);
  if (bw.dlaNich <= 0 && p.kw <= 0) { p.st = "odrzucona"; p.tekst = `${k.nazwa} ${czTer(k.nazwa, "nie potrzebuje", "nie potrzebują")} ${dopOs(mz)}.`; wiadomosc(s, `❌ Wymiana: ${p.tekst}`); return; }
  if (p.kw >= bw.brakuje) { wykonajWymiane(s, p, p.kw); return; }
  if (bw.brakuje - p.kw <= Math.max(5000, bw.ich * 0.2)) {
    p.st = "kontra"; p.kontra = bw.brakuje; p.odp = dzisTr(s) + 5;
    p.tekst = `${k.nazwa} ${czTer(k.nazwa, "zgodzi się", "zgodzą się")} na wymianę przy dopłacie ${zl(bw.brakuje)} z Waszej strony.`; wiadomosc(s, `↩ Wymiana: ${p.tekst}`); return;
  }
  p.st = "odrzucona"; p.tekst = `${k.nazwa}: „To nie jest równa wymiana” — oczekują ok. ${zl(bw.brakuje)} dopłaty.`; wiadomosc(s, `❌ Wymiana: ${p.tekst}`);
}
const dopOs = (z: Zawodnik) => dopOsoby(z);
function wykonajWymiane(s: StanGry, p: Propozycja, doplata: number): string | null {
  const mz = s.zawodnicy[p.z], tz = s.zawodnicy[p.z2!], k = s.kluby[p.k], m = moj(s);
  if (!mz || !tz || !k || mz.klubId !== m.id || tz.klubId !== k.id || mz.macierzysty || tz.macierzysty) { p.st = "odrzucona"; p.tekst = "Nieaktualne — któryś z zawodników zmienił klub."; return p.tekst; }
  if (!oknoOtwarte(s)) { p.st = "wygasla"; p.tekst = "Okno się zamknęło."; return p.tekst; }
  if (doplata > 0 && m.kasa < doplata) { p.st = "odrzucona"; p.tekst = `Brakuje na dopłatę (${zl(doplata)}).`; return p.tekst; }
  if (k.kasa < -doplata) { p.st = "odrzucona"; p.tekst = `${k.nazwa} ${czTer(k.nazwa, "nie ma", "nie mają")} pieniędzy na dopłatę.`; return p.tekst; }
  m.kasa -= doplata; k.kasa += doplata;
  const bw = bilansWymiany(s, p.z, p.z2!);
  // Twój → do partnera
  m.zawodnicy = m.zawodnicy.filter((x) => x !== mz.id); k.zawodnicy = k.zawodnicy.filter((x) => x !== tz.id);
  zapiszTransfer(s, mz, m.nazwa, k.nazwa, "wymiana", bw.dlaNich || undefined);
  mz.klubId = k.id; k.zawodnicy.push(mz.id); przejscieDoKlubu(s, mz, k.nazwa);
  mz.pensja = Math.max(mz.pensja, pensjaDla(mz.umiej, k.poziom, s)); mz.kontraktTyp = kontraktTyp(k.poziom);
  mz.kontraktDo = koniecUmowy(s, dlugoscKontraktu(k.poziom, false, mz.wiek), mz.wiek); delete mz.wystawiony; mz.wystawionyWyp = false; delete mz.klauzula;
  nadajNumerNowemu(s, k, mz);
  // zawodnik partnera → do Ciebie
  zapiszTransfer(s, tz, k.nazwa, m.nazwa, "wymiana", bw.ich || undefined);
  tz.klubId = m.id; m.zawodnicy.push(tz.id); przejscieDoKlubu(s, tz, m.nazwa);
  tz.pensja = zadaniePlacowe(s, tz, m.poziom); tz.kontraktTyp = kontraktTyp(m.poziom);
  tz.kontraktDo = koniecUmowy(s, dlugoscKontraktu(m.poziom, false, tz.wiek), tz.wiek); delete tz.klauzula; delete tz.wystawiony;
  nadajNumerNowemu(s, m, tz);
  s.oferty = s.oferty.filter((o) => o.zawodnikId !== mz.id);
  uzupelnijSklad(s);
  p.st = "wykonana";
  p.tekst = `Wymiana: ${imieINazwisko(mz)} ↔ ${imieINazwisko(tz)}${doplata > 0 ? `, dopłacasz ${zl(doplata)}` : doplata < 0 ? `, ${k.nazwa} ${czTer(k.nazwa, "dopłaca", "dopłacają")} ${zl(-doplata)}` : ", bez dopłat"}.`;
  wiadomosc(s, `🔄 ${p.tekst}`);
  return null;
}
function uzupelnijSklad(s: StanGry): void {
  const m = moj(s);
  s.taktyka.sklad = s.taktyka.sklad.filter((id) => m.zawodnicy.includes(id));
  if (s.kapitan && !m.zawodnicy.includes(s.kapitan)) s.kapitan = null;
  if (s.taktyka.sklad.length !== 11 && !uzupelnijZPlanu(s)) { s.taktyka.sklad = autoSklad(s, s.mojKlub, s.taktyka.formacja); s.taktyka.reczneSloty = false; }
}

// ——— Odpowiedzi na kontroferty ———
export function przyjmijKontre(s: StanGry, propId: string): string | null {
  const p = stanRynkuTr(s).prop.find((x) => x.id === propId);
  if (!p || p.st !== "kontra") return "Kontroferta nieaktualna.";
  if (!oknoOtwarte(s)) { p.st = "wygasla"; return "Okno transferowe jest zamknięte."; }
  if (p.typ === "sprzedaz") return wykonajSprzedaz(s, p, p.kontra ?? p.kw);
  if (p.typ === "wypOut") return wykonajWypOut(s, p, p.kontraW ?? p.w!);
  if (p.typ === "wypIn") return wykonajWypIn(s, p, p.kontraW ?? p.w!);
  if (p.typ === "wymiana") return wykonajWymiane(s, p, p.kontra ?? p.kw);
  return null;
}
export function odrzucPropozycje(s: StanGry, propId: string): void {
  const p = stanRynkuTr(s).prop.find((x) => x.id === propId);
  if (p && (p.st === "czeka" || p.st === "kontra")) { p.st = "odrzucona"; p.tekst = p.typ === "pierwokup" ? "Nie skorzystałeś z prawa pierwokupu." : "Wycofałeś propozycję."; }
}

// ——— Prawa z umów: odkup i pierwokup ———
export function prawoGracza(s: StanGry, zId: string, typ?: "pierwokup" | "odkup") {
  return stanRynkuTr(s).prawa.find((p) => p.z === zId && p.dla === s.mojKlub && (!typ || p.typ === typ) && p.doS >= s.sezon && s.zawodnicy[zId]?.klubId === p.u);
}
/** Zawodnik objęty prawem gracza (odkup/pierwokup) — kluby AI nie podkupują go „po cichu” (hak sezon.ts → rynekAI). */
export const maPrawoGracza = (s: StanGry, zId: string) => !!s.rynekTr?.prawa.some((p) => p.z === zId && p.doS >= s.sezon);
/** Klauzula odkupu: płacisz ustaloną kwotę, zawodnik wraca (w oknie, do końca terminu). */
export function wykonajOdkup(s: StanGry, zId: string): string | null {
  const pr = prawoGracza(s, zId, "odkup"); const z = s.zawodnicy[zId]; const m = moj(s);
  if (!pr || !z) return "Nie masz klauzuli odkupu tego zawodnika.";
  const u = s.kluby[pr.u];
  if (!oknoOtwarte(s)) return "Odkup tylko w oknie transferowym.";
  { const bl = blokadaZgloszenia(s, m.id, z); if (bl) return `⛔ ${bl}`; }
  if (zakazTransferow(s)) return "⛔ Zakaz transferów (Izba PZPN).";
  if (m.kasa < (pr.kw ?? 0)) return `Brakuje ${zl((pr.kw ?? 0) - m.kasa)}.`;
  if (z.macierzysty) return "Zawodnik jest teraz na wypożyczeniu — odkup po jego powrocie.";
  { const bp = blokadaOdejsciaPolaka(s, u.id, z); if (bp) return `${u.nazwa} nie puści ${bierOsoby(z)}: ${bp.charAt(0).toLowerCase()}${bp.slice(1)}`; } // B3: klub zostaje z 8 Polakami (VIII/124 § 35 ust. 8)
  m.kasa -= pr.kw ?? 0; u.kasa += pr.kw ?? 0;
  wyplacOdsprzedaz(s, z, pr.kw ?? 0, u.id, m.id); // sell-on (np. klubu-wychowawcy) także od kwoty odkupu
  u.zawodnicy = u.zawodnicy.filter((x) => x !== z.id);
  zapiszTransfer(s, z, u.nazwa, m.nazwa, "odkup", pr.kw);
  z.klubId = m.id; m.zawodnicy.push(z.id); przejscieDoKlubu(s, z, m.nazwa);
  z.pensja = Math.max(z.pensja, zadaniePlacowe(s, z, m.poziom)); z.kontraktTyp = kontraktTyp(m.poziom);
  z.kontraktDo = koniecUmowy(s, dlugoscKontraktu(m.poziom, false, z.wiek), z.wiek); delete z.klauzula; delete z.wystawiony; premieUmowyBezNegocjacji(s, z, m); // P67
  nadajNumerNowemu(s, m, z);
  stanRynkuTr(s).prawa = stanRynkuTr(s).prawa.filter((p) => p.z !== zId);
  wiadomosc(s, `↩️ Klauzula odkupu: ${imieINazwisko(z)} wraca do klubu — zapłaciliście ${dopKlubu(u.nazwa)} ${zl(pr.kw ?? 0)}.`);
  return null;
}
/** Prawo pierwokupu: wyrównujesz najlepszą ofertę z licytacji i zawodnik przechodzi do Ciebie. */
export function skorzystajZPierwokupu(s: StanGry, propId: string): string | null {
  const p = stanRynkuTr(s).prop.find((x) => x.id === propId && x.typ === "pierwokup");
  if (!p || p.st !== "czeka") return "Termin minął.";
  const z = s.zawodnicy[p.z], u = s.kluby[p.k], m = moj(s);
  if (!z || !u || z.klubId !== u.id) { p.st = "wygasla"; return "Zawodnik zmienił już klub."; }
  if (!oknoOtwarte(s)) return "Okno transferowe jest zamknięte.";
  { const bl = blokadaZgloszenia(s, m.id, z); if (bl) return `⛔ ${bl}`; }
  if (m.kasa < p.kw) return `Brakuje ${zl(p.kw - m.kasa)}.`;
  { const bp = blokadaOdejsciaPolaka(s, u.id, z); if (bp) return `${u.nazwa} nie puści ${bierOsoby(z)}: ${bp.charAt(0).toLowerCase()}${bp.slice(1)}`; } // B3: klub zostaje z 8 Polakami (VIII/124 § 35 ust. 8)
  m.kasa -= p.kw; u.kasa += p.kw;
  wyplacOdsprzedaz(s, z, p.kw, u.id, m.id); // sell-on od kwoty wyrównanej oferty
  u.zawodnicy = u.zawodnicy.filter((x) => x !== z.id);
  zapiszTransfer(s, z, u.nazwa, m.nazwa, "kupno", p.kw);
  z.klubId = m.id; m.zawodnicy.push(z.id); przejscieDoKlubu(s, z, m.nazwa);
  z.pensja = Math.max(z.pensja, zadaniePlacowe(s, z, m.poziom)); z.kontraktTyp = kontraktTyp(m.poziom);
  z.kontraktDo = koniecUmowy(s, dlugoscKontraktu(m.poziom, false, z.wiek), z.wiek); delete z.wystawiony; delete z.klauzula; premieUmowyBezNegocjacji(s, z, m); // P67
  nadajNumerNowemu(s, m, z);
  const l = stanRynku(s).lic.find((x) => x.id === p.lic); if (l) { l.faza = "koniec"; l.wyn = m.id; }
  stanRynkuTr(s).prawa = stanRynkuTr(s).prawa.filter((x) => x.z !== z.id);
  p.st = "wykonana"; p.tekst = `Prawo pierwokupu wykorzystane — ${imieINazwisko(z)} wraca za ${zl(p.kw)}.`;
  wiadomosc(s, `✋ ${p.tekst}`);
  return null;
}

// ——— Rozwiązanie umowy ———
export interface WarunkiRozwiazania { pelna: number; porozumienie: number; zgoda: boolean; opis: string }
/** Rozwiązanie jednostronne (wypłata reszty kontraktu) albo za porozumieniem stron (niższa odprawa, jeśli zawodnik chce). */
export function warunkiRozwiazania(s: StanGry, zId: string): WarunkiRozwiazania {
  const z = s.zawodnicy[zId]; if (!z) return { pelna: 0, porozumienie: 0, zgoda: false, opis: "" };
  const pelna = resztaUmowy(s, z); // P73: jednostronnie — pozostała wartość umowy (RSTP art. 17 ust. 1), zasądza izba
  const r = losStalyTr(`rozw|${z.id}|${s.sezon}`);
  const chceOdejsc = !!z.prosiOTransfer || z.morale < 40 || miejsceWKadrze(s, z) > 3;
  const frac = z.prosiOTransfer ? 0.3 : chceOdejsc ? 0.45 : z.wiek >= 32 ? 0.55 : 0.7;
  const zgoda = chceOdejsc || z.wiek >= 31 || r.szansa(0.35);
  return { pelna, porozumienie: Math.round(pelna * frac / 100) * 100, zgoda,
    opis: !pelna ? "Umowa amatorska — rozwiązanie bez odprawy, zawodnik dostaje kartę na wolny transfer." : zgoda ? (chceOdejsc ? "Zawodnik i tak chce odejść — zgodzi się na niższą odprawę." : "Zawodnik zgodzi się odejść za porozumieniem, jeśli dostanie część pieniędzy od razu.") : "Zawodnik nie chce odchodzić — możesz rozwiązać umowę tylko jednostronnie (z wypłatą całości)." };
}
export function rozwiazZaPorozumieniem(s: StanGry, zId: string): string | null {
  const w = warunkiRozwiazania(s, zId); const m = moj(s);
  if (!w.zgoda) return "Zawodnik nie zgadza się na rozwiązanie za porozumieniem.";
  const b = zwolnijZawodnika(s, zId, w.porozumienie); // odprawa uzgodniona — płatna od razu, bez roszczenia z art. 17
  if (b) return b;
  const z = s.zawodnicy[zId];
  wiadomosc(s, `✂️ ${imieINazwisko(z)}: rozwiązanie umowy za porozumieniem stron — odprawa ${zl(w.porozumienie)} zamiast ${zl(w.pelna)}.`);
  return null;
}

// ——— Lista transferowa / wypożyczeń (z profilu) ———
export function naListeTransferowa(s: StanGry, zId: string, kwota: number | null): string | null {
  const z = s.zawodnicy[zId];
  if (!z || z.klubId !== s.mojKlub) return "To nie jest zawodnik Twojego klubu.";
  if (z.macierzysty) return "Zawodnik jest u Was na wypożyczeniu.";
  if (kwota == null) { delete z.wystawiony; wiadomosc(s, `${imieINazwisko(z)} zdjęty z listy transferowej.`); return null; }
  if (!(kwota > 0)) return "Podaj kwotę wywoławczą.";
  z.wystawiony = r100(kwota);
  wiadomosc(s, `🏷 ${imieINazwisko(z)} na liście transferowej — cena wywoławcza ${zl(z.wystawiony)}. Kluby będą składać oferty w oknie.`);
  return null;
}

// ——— Odwołanie z wypożyczenia (z profilu) ———
export { zakonczWypozyczenieTeraz };

/** Mnożnik cen AI wg szczebla (do UI: „rynkowa” kwota dla klubu z danej ligi). */
export const mnoznikSzczebla = (poziom: number) => zSzczebla(KALIBRACJA.cenaTransferuAI, poziom);

/** Codzienne rozpatrywanie propozycji gracza (wołane z dzienRynkuTr). */
export function rozpatrzPropozycje(s: StanGry): void {
  const dzis = dzisTr(s); const st = stanRynkuTr(s);
  for (const p of st.prop) {
    if (p.st === "kontra" && dzis > p.odp) { p.st = "wygasla"; p.tekst = "Kontroferta wygasła."; continue; }
    if (p.st !== "czeka" || p.odp > dzis) continue;
    if (p.typ === "pierwokup") { p.st = "wygasla"; p.tekst = "Termin na wyrównanie oferty minął."; continue; }
    if (!oknoOtwarte(s)) { p.st = "wygasla"; p.tekst = "Okno się zamknęło, zanim klub odpowiedział."; continue; }
    if (p.typ === "sprzedaz") rozpatrzSprzedaz(s, p);
    else if (p.typ === "wypOut") rozpatrzWypOut(s, p);
    else if (p.typ === "wypIn") rozpatrzWypIn(s, p);
    else if (p.typ === "wymiana") rozpatrzWymiane(s, p);
  }
  st.prop = st.prop.filter((p) => p.st === "czeka" || p.st === "kontra" || dzis - p.odp < 10).slice(-40);
}
