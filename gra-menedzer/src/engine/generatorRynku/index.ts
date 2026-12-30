// GENERATOR RYNKU TRANSFEROWEGO — żywy rynek w całym świecie gry (Ekstraklasa → klasa B, wszystkie województwa).
// Rozbudowuje istniejące moduły (transfery.ts, rynekRealia.ts, rynekGracza.ts, rejestrTransferow.ts, sezon.ts: rynekAI),
// zamiast je dublować:
//   agenci.ts     — wymyśleni agenci i agencje: osobowość, interes, prowizje, przecieki
//   amatorzy.ts   — zmiana klubu amatora wg PZPN (deklaracja gry, zgoda klubu, ekwiwalent, wypożyczenie)
//   umowy.ts      — kwoty AI zgodne z kalibracją + klauzule (sell-on, raty, bonusy, odstępne), wykupy z wypożyczeń
//   licytacje.ts  — kilka klubów o jednego zawodnika (także o zawodników gracza)
//   plotki.ts     — plotki prawdziwe i fałszywe, potwierdzenia i dementi, presja plotek w negocjacjach
//   zagranica.ts  — wyjazdy za granicę, cudzoziemcy, emigracja zarobkowa amatorów i powroty
//   okna.ts       — okna transferowe wg daty kalendarza dla każdego szczebla
//   stan.ts       — stan w zapisie, budżet wiadomości (bez spamu), migracja starych zapisów
import { blokadaOdejsciaPolaka } from "../mecz"; // B3
import { wolnoRejestrowac } from "../nadzorFinansowy";
import { chronieniZawodnicy } from "../swiat";
import { zapiszTransfer } from "../rejestrTransferow";
import { oknoOtwarte, przyjmijOferte, wiadomosc, wyplacOdsprzedaz } from "../sezon";
import { kontrofertaZa, odrzucOferteZa } from "../rynekGracza";
import { KALIBRACJA, zSzczebla } from "../kalibracja";
import { dopKlubu, zKlubu, imieINazwisko, bierOsoby, dopOsoby } from "../odmiana";
import { zl } from "../losuj";
import { losRynku, type Rng } from "./los";
import { migrujRynek, stanRynku, wiesc } from "./stan";
import { typAgenta, WPLYW_AGENTA } from "../tozsamosc/rdzen"; // 2.1.10
import { noweLicytacjeDnia, postepLicytacji } from "./licytacje";
import { dementujStare, dodajPlotke, tekstPrzecieku, tekstZainteresowania, tekstWyjazdu, zrodloPlotki } from "./plotki";
import { dalszeTransferyZagranica, doKierunku, emigracja, etykietaZagr, kandydaciWyjazdu, kierunekWyjazdu, kwotaZagraniczna, odsprzedazZagr, powrotZEmigracji, przyjazdZZagranicy, ruchWyjazdu, wyjazdZaGranice } from "./zagranica";
import { koncowkaOkna, oknoSzczebla } from "./okna";
import { opcjaWykupuAI, rozliczBonusy, rozliczWykupyAI, warunkiAI, wykonajTransferAI } from "./umowy";
import { profilAgenta } from "./agenci";
import { cenaKupna } from "../sezon";
import type { StanGry, Zawodnik } from "../types";
import { dzienRynkuTr, koniecSezonuRynkuTr, rozliczWyjazdFIFA } from "../rynekTransferowy/sezonowe";
import { wczytajDaneRynkuUefa } from "../klubyUefa/rynek";
import { propozycjeZagrDnia } from "../klubyUefa/propozycje";
import { mozeWyjechac, notaMaloletniego } from "../przepisyPzpn/maloletni";
import { czTer } from "../audyt2026/rodzaj";
import { chronionyBramkarzAI } from "../kadryLimity/bramkarze"; // B5
import { koniecWypozyczenZZagr, umowaZawodnika, wypozyczenieZZagrAI } from "../przepisyKadrowe/wypozyczenia";
import { etykietaUefa } from "../klubyUefa/rynek";
import { dzienSprzedazyZPrzymusu } from "../aiKlubu/sprzedazZPrzymusu";

export { profilAgenta, nowyAgent, prowizjaAgentaDla, stylNegocjacji, agencjaAgenta } from "./agenci";
export { deklaracjaWazna, zgodaNaZmiane, ZASADY_AMATORA, jestAmatorem } from "./amatorzy";
export { presjaPlotek } from "./plotki";
export { oknoSzczebla } from "./okna";
export { migrujRynek, stanRynku } from "./stan";
export { warunkiAI, wykonajTransferAI, opcjaWykupuAI };
export type { Plotka, Licytacja, ProfilAgenta, StanRynku } from "./typy";

/** Los dla haków w sezon.ts (rynekAI, wypożyczenia AI) — deterministyczny, z licznikiem rynku. */
export const losAI = (s: StanGry, ctx: string): Rng => losRynku(s, stanRynku(s), ctx);

const PRZEDZIAL_MOJA = (s: StanGry) => s.kluby[s.mojKlub]?.poziom ?? 1;

/** Codzienny krok rynku (wołany z dzien.ts → dalejDzien). */
export function dzienRynku(s: StanGry): void {
  const st = stanRynku(s);
  const dzis = s.licznikDni ?? 0;
  if (st.dz === dzis) return; st.dz = dzis;
  dzienRynkuTr(s); // rynekTransferowy: odpowiedzi na propozycje gracza, pierwokup, okno w mediach
  rozliczBonusy(s);
  postepLicytacji(s);
  noweLicytacjeDnia(s);
  zagranicaDnia(s);
  dzienSprzedazyZPrzymusu(s); // P78: dług / zaległości / licencja → klub AI sprzedaje w oknie (gracz: ostrzeżenie zarządu)
  falszywePlotkiDnia(s);
  opcjeWykupuWOfertach(s);
  dementujStare(s, losRynku(s, st, "dementi"));
}

/** Po sezonie (sezon.ts → nowySezonWlasciwy, po ostatniej kolejce, zanim wyzerują się statystyki). */
export function koniecSezonuRynku(s: StanGry): void {
  koniecSezonuRynkuTr(s); // rynekTransferowy: klauzule gry, warunkowe obowiązki wykupu, raty dla gracza, wygasanie praw
  const st = stanRynku(s);
  for (const t of rozliczWykupyAI(s, losRynku(s, st, "wykupy")).slice(0, 2)) wiesc(s, "sw", t);
  rozliczBonusy(s, true);
  koniecWypozyczenZZagr(s); // FIFA RSTP art. 10: wypożyczenia z zagranicy (kluby AI i gracza) kończą się z sezonem — powrót albo wykup
  dalszeTransferyZagranica(s, losRynku(s, st, "zagr-dalej")); // RSTP zał. 5: solidarność z dalszych transferów wychowanków za granicą
  st.pl = st.pl.filter((p) => p.s >= s.sezon - 1);
  for (const l of st.lic) if (l.faza !== "koniec") { l.faza = "koniec"; l.wyn = "zostaje"; }
}

function zagranicaDnia(s: StanGry): void {
  const st = stanRynku(s);
  const r = losRynku(s, st, "zagranica");
  const moj = s.kluby[s.mojKlub];
  // prawdziwi zawodnicy klubów LM/LE/LK (kadry leniwie, w tle) — przyjazdy i propozycje dla gracza (engine/klubyUefa)
  void wczytajDaneRynkuUefa();
  propozycjeZagrDnia(s, losRynku(s, st, "zagrUefa"), !!(moj && oknoSzczebla(s, moj.poziom)));
  // 1) wyjazdy z Ekstraklasy / I ligi (~12–15 na sezon)
  if ((oknoSzczebla(s, 1) || oknoSzczebla(s, 2)) && r.szansa(0.13 + (koncowkaOkna(s, 1) ? 0.15 : 0))) {
    const kand = kandydaciWyjazdu(s).filter((z) => !!oknoSzczebla(s, s.kluby[z.klubId!]!.poziom));
    const z = r.wazone(kand, (x) => Math.max(0.2, x.umiej - 70) * (x.wiek <= 24 ? 1.6 : 1) * (x.prosiOTransfer ? 1.5 : 1) * (x.agent || x.mandat ? WPLYW_AGENTA[typAgenta(x)].zagranica : 1)); // 2.1.10: agent z kontaktami za granicą
    if (z) {
      const k = kierunekWyjazdu(z, r);
      const kw = kwotaZagraniczna(s, z, k, r);
      if (z.klubId === s.mojKlub) {
        if (!s.oferty.some((o) => o.zawodnikId === z.id) && kw > 0) {
          const ods = odsprzedazZagr(s, z, s.kluby[z.klubId]!.poziom); // sell-on w ofercie zagranicznej — ta sama reguła co przy wyjeździe z klubu AI
          s.oferty.push({ zawodnikId: z.id, klubId: "", zagr: etykietaZagr(k), kwota: kw, waznaDo: s.kolejka + 2, odDnia: s.licznikDni, ...(ods ? { odsprzedazProc: ods } : {}) });
          (z.tozsamosc ??= {}).zainteresowanieZagr = true; // etap celu kariery „Kariera międzynarodowa”
          wiesc(s, "g", `🌍 Oferta z zagranicy: ${etykietaZagr(k)} chce ${bierOsoby(z)} — ${zl(kw)}. Decyzja w zakładce Transfery.${notaMaloletniego(z, mozeWyjechac(z, k.kraj))}`, true);
        }
      } else {
        const od = s.kluby[z.klubId!]!;
        const { zr, w } = zrodloPlotki(1, r, true);
        dodajPlotke(s, { z: z.id, t: tekstWyjazdu(s, z, od, doKierunku(k), kw, r), zr, p: true, st: "potw", w });
        const nota = notaMaloletniego(z, mozeWyjechac(z, k.kraj)); // RSTP FIFA art. 19 (przepisyPzpn/maloletni.ts)
        const solid = wyjazdZaGranice(s, z, k, kw);
        const t = `🌍 ${[z.imie, z.nazwisko].filter(Boolean).join(" ")} (${Math.floor(z.umiej)}) odchodzi ${zKlubu(od.nazwa)} ${doKierunku(k)}${kw > 0 ? ` za ${zl(kw)}` : " (koniec kontraktu)"}.${solid}${nota}`;
        if (solid) wiadomosc(s, t); else if (od.poziom === PRZEDZIAL_MOJA(s)) wiesc(s, "l", t); else wiesc(s, "sw", t);
      }
    }
  }
  // 2) przyjazdy cudzoziemców (szczebel centralny)
  if (r.szansa(0.12)) {
    const kl = Object.values(s.kluby).filter((k) => k.poziom <= 3 && k.id !== s.mojKlub && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !k.wycofany
      && !!oknoSzczebla(s, k.poziom) && k.zawodnicy.length < zSzczebla(KALIBRACJA.kadraAI, k.poziom) + 1 && k.kasa > 0 && wolnoRejestrowac(s, k.id)); // 2.1.19: zakaz rejestracji
    const k = r.wazone(kl, (x) => 4 - x.poziom);
    if (k) { const z = przyjazdZZagranicy(s, k, r); if (z && k.poziom === PRZEDZIAL_MOJA(s)) wiesc(s, "l", `🛬 ${k.nazwa} ${czTer(k.nazwa, "sprowadza", "sprowadzają")} ${bierOsoby(z)} (${z.kraj}, ${z.wiek} l.) — ${(z.realny ? stanRynku(s).zagr.find((x) => x.z === z.id)?.od : z.kariera[z.kariera.length - 2]?.klub) ?? "z zagranicy"}.`); } // audyt r7: klub, z którego przychodzi (dotąd z.kariera[0] — u realnych zawodników klub juniorski)
  }
  // 2b) wypożyczenia Z zagranicy do klubów AI Ekstraklasy / I ligi (przepisyKadrowe/wypozyczenia — ten sam kod co klub gracza)
  {
    const z = wypozyczenieZZagrAI(s, losRynku(s, st, "wypZagrAI"));
    const k = z?.klubId ? s.kluby[z.klubId] : undefined; const u = z ? umowaZawodnika(s, z.id)?.zagr : undefined;
    if (z && k && u) wiesc(s, k.poziom === PRZEDZIAL_MOJA(s) ? "l" : "sw", `🔁 ${k.nazwa} ${czTer(k.nazwa, "wypożycza", "wypożyczają")} ${bierOsoby(z)} (${z.kraj ?? "zagranica"}, ${z.wiek} l.) z ${etykietaUefa(u)} — do końca sezonu.`);
  }
  // 3) emigracja zarobkowa (okręgówka i niżej, okna amatorskie) i powroty
  if (oknoSzczebla(s, 6) && r.szansa(0.18)) {
    const chron = chronieniZawodnicy(s);
    const kl = Object.values(s.kluby).filter((k) => k.poziom >= 6 && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !k.wycofany && k.zawodnicy.length >= 17);
    const k = r.wazone(kl, (x) => (x.id === s.mojKlub ? 0.3 : 1));
    const kand = k ? k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.wiek >= 20 && z.wiek <= 32 && !z.macierzysty && !chron.has(z.id) && s.kapitan !== z.id && !chronionyBramkarzAI(s, k, z) /* B5 */) : [];
    const z = r.wazone(kand, (x) => (x.prosiOTransfer ? 2 : 1) * (x.morale < 50 ? 1.5 : 1));
    if (z && k) {
      const t = emigracja(s, z, r);
      if (t && k.id === s.mojKlub) wiesc(s, "g", t, true);
    }
  }
  if (oknoSzczebla(s, 6) && r.szansa(0.08)) {
    const poz = s.ligi.map((l) => l.poziom).filter((p) => p >= 6);
    if (poz.length) powrotZEmigracji(s, r.wybierz(poz), r);
  }
  void moj;
}

/** Fałszywe plotki: przecieki agentów (przed rozmowami o kontrakcie) i medialne „kaczki”. */
function falszywePlotkiDnia(s: StanGry): void {
  const st = stanRynku(s);
  const r = losRynku(s, st, "kaczki");
  if (!r.szansa(0.3)) return;
  const mojP = PRZEDZIAL_MOJA(s);
  // kandydaci: zawodnicy z agentem z szczebla gracza ±1 (to, co czyta gracz); częściej z końcówką kontraktu
  const kl = Object.values(s.kluby).filter((k) => Math.abs(k.poziom - mojP) <= 1 && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida);
  const k = r.wybierz(kl); if (!k) return;
  const kand = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.agent);
  const z = r.wazone(kand, (x) => profilAgenta(x.agent!).plotkarz * (x.kontraktDo <= s.sezon + 1 ? 2 : 1) * (1 + Math.max(0, x.umiej - 50) / 20));
  if (!z) return;
  if (st.pl.some((p) => p.z === z.id && !p.st)) return;
  let t: string;
  if (r.szansa(profilAgenta(z.agent!).plotkarz)) t = tekstPrzecieku(s, z, r).t;
  else {
    const wyzej = Object.values(s.kluby).filter((x) => x.poziom < k.poziom && x.poziom >= k.poziom - 1 && !x.rezerwaDla && !x.pozaLiga);
    const kk = r.wybierz(wyzej.length ? wyzej : kl.filter((x) => x.id !== k.id)); if (!kk) return;
    t = tekstZainteresowania(s, z, kk, r, false, "sondaz");
  }
  const { zr, w } = zrodloPlotki(k.poziom, r, false);
  const moj = z.klubId === s.mojKlub;
  dodajPlotke(s, { z: z.id, t, zr, p: false, w, ...(moj ? { moj: true } : {}) });
  if (moj) { wiesc(s, "g", `🗞 ${zr[0].toUpperCase()}${zr.slice(1)}: ${t}`); if (z.morale > 30 && r.szansa(0.4)) z.morale = Math.max(0, z.morale - 2); } // „głowa gdzie indziej”
}

/** Część ofert wypożyczenia za zawodników gracza przychodzi z opcją wykupu (decyzja kupującego po sezonie). */
function opcjeWykupuWOfertach(s: StanGry): void {
  const r = losRynku(s, stanRynku(s), "opcje");
  for (const o of s.oferty) {
    if (o.typ !== "wypozyczenie" || o.opcjaWykupu != null) continue;
    const z = s.zawodnicy[o.zawodnikId]; const k = s.kluby[o.klubId];
    if (!z || !k || z.kontraktTyp === "amator" || z.wiek < 19 || !r.szansa(0.3)) { o.opcjaWykupu = 0; continue; }
    o.opcjaWykupu = Math.max(500, Math.round(cenaKupna(s, z.id) * zSzczebla(KALIBRACJA.cenaTransferuAI, k.poziom) * (0.9 + r.f() * 0.4) / 100) * 100);
  }
}

// ——— Decyzje gracza w sprawie ofert (UI: Transfery) ———

/** Przyjęcie oferty z rynku: zwykła (sezon.przyjmijOferte) + klauzule (sell-on, bonus, opcja wykupu) albo oferta zagraniczna. */
export function przyjmijOferteRynku(s: StanGry, idx: number): string | null {
  const o = s.oferty[idx]; if (!o) return "Oferta wygasła.";
  const z = s.zawodnicy[o.zawodnikId]; const moj = s.kluby[s.mojKlub];
  if (o.zagr) {
    if (!z || z.klubId !== moj.id) { s.oferty.splice(idx, 1); return "Oferta nieaktualna."; }
    if (!oknoOtwarte(s)) return "Okno transferowe jest zamknięte — sprzedaż możliwa w następnym oknie.";
    if (moj.zawodnicy.length <= 14) return "Za mała kadra, żeby sprzedawać (min 14).";
    if (z.przyszlyKlub) return `${z.nazwisko} podpisał już umowę wstępną z innym klubem — latem odejdzie za darmo, sprzedać go już nie można.`; // 2.1.28
    { const bp = blokadaOdejsciaPolaka(s, moj.id, z); if (bp) return `⛔ ${bp} Najpierw pozyskaj innego zawodnika z polskim obywatelstwem.`; } // B3: VIII/124 § 35 ust. 8 — jak kluby AI
    wyplacOdsprzedaz(s, z, o.kwota, moj.id, null);
    moj.kasa += o.kwota; rozliczWyjazdFIFA(s, z, o.kwota, o.zagr); moj.zawodnicy = moj.zawodnicy.filter((x) => x !== z.id); // rynekTransferowy: rekompensata FIFA i wkład solidarnościowy
    s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== z.id); if (s.kapitan === z.id) s.kapitan = null;
    zapiszTransfer(s, z, moj.nazwa, o.zagr, "kupno", o.kwota);
    stanRynku(s).zagr.push(ruchWyjazdu(s, z, moj, o.zagr, o.zagr.match(/\(([^)]+)\)$/)?.[1] ?? "", o.kwota, o.odsprzedazProc)); // dalsze transfery za granicą: solidarność FIFA i sell-on
    if (o.odsprzedazProc && o.kwota > 0) wiadomosc(s, `📄 W umowie: ${o.odsprzedazProc}% od następnego transferu ${imieINazwisko(z)} (za granicą) trafi do Was.`);
    s.oferty = s.oferty.filter((x) => x.zawodnikId !== z.id);
    wiadomosc(s, `🌍 Sprzedano ${imieINazwisko(z)} za granicę — ${o.zagr}, ${zl(o.kwota)}.`);
    z.klubId = null; delete s.zawodnicy[z.id];
    return null;
  }
  const ods = o.odsprzedazProc, bonus = o.bonus, opcja = o.typ === "wypozyczenie" ? o.opcjaWykupu : 0, kupiec = o.klubId;
  const b = przyjmijOferte(s, idx);
  if (b || !z) return b;
  if (ods && (!z.odsprzedaz || z.odsprzedaz.proc < ods)) { z.odsprzedaz = { klubId: moj.id, proc: ods }; wiadomosc(s, `📄 W umowie: ${ods}% od następnego transferu ${imieINazwisko(z)} trafi do Was.`); }
  if (bonus) stanRynku(s).bon.push({ z: z.id, dla: moj.id, pl: kupiec, kw: bonus.kwota, war: bonus.war, prog: bonus.prog, pz: s.kluby[kupiec]?.poziom ?? 9, do: (s.koniecSezonu ? s.sezon + 1 : s.sezon) + (bonus.war === "awans" ? 1 : 0) });
  if (opcja && opcja > 0) { z.wykup = { kwota: opcja, obowiazek: false, klubId: moj.id }; wiadomosc(s, `🔁 ${s.kluby[kupiec]?.nazwa} ${czTer(s.kluby[kupiec]?.nazwa ?? "", "ma", "mają")} opcję wykupu ${dopOsoby(z)} po sezonie za ${zl(opcja)}.`); }
  return null;
}
export function kontrofertaRynku(s: StanGry, idx: number): string {
  const o = s.oferty[idx]; if (!o) return "Oferta wygasła.";
  if (!o.zagr) return kontrofertaZa(s, idx);
  if (o.kontra) return `${o.zagr}: to ostatnie słowo klubu.`;
  o.kontra = true;
  const r = losRynku(s, stanRynku(s), `kontra|${o.zawodnikId}`);
  const x = r.f();
  if (x < 0.5) { o.kwota = Math.round(o.kwota * (1.08 + r.f() * 0.1) / 10_000) * 10_000; o.waznaDo = s.kolejka + 1; o.odDnia = s.licznikDni; return `${o.zagr} podnosi ofertę do ${zl(o.kwota)}.`; }
  if (x < 0.8) return `${o.zagr}: „${zl(o.kwota)} to nasza ostateczna propozycja”.`;
  s.oferty.splice(idx, 1); return `${o.zagr} wycofuje ofertę — za drogo.`;
}
export function odrzucOferteRynku(s: StanGry, idx: number): string {
  const o = s.oferty[idx]; if (!o) return "Oferta wygasła.";
  if (!o.zagr) return odrzucOferteZa(s, idx);
  s.oferty.splice(idx, 1);
  const z = s.zawodnicy[o.zawodnikId];
  if (z) z.morale = Math.max(0, z.morale - (z.prosiOTransfer ? 8 : 4)); // wyjazd za granicę to marzenie — odmowa boli
  return `Oferta odrzucona (${o.zagr}).${z ? ` ${imieINazwisko(z)} liczył na wyjazd — morale spada.` : ""}`;
}
/** Nazwa oferenta do UI (klub z gry albo zagraniczny). */
export const oferentOferty = (s: StanGry, o: { klubId: string; zagr?: string }) => o.zagr ?? s.kluby[o.klubId]?.nazwa ?? "klub";
/** Klauzule oferty jako tekst do UI. */
export function klauzuleOferty(o: { odsprzedazProc?: number; bonus?: { kwota: number; war: "mecze" | "awans"; prog?: number }; opcjaWykupu?: number; typ?: string }): string {
  return [o.odsprzedazProc ? `+${o.odsprzedazProc}% od następnego transferu` : "", o.bonus ? `+ bonus ${zl(o.bonus.kwota)} (${o.bonus.war === "awans" ? "za awans kupującego" : `po ${o.bonus.prog ?? 15} występach`})` : "",
    o.typ === "wypozyczenie" && o.opcjaWykupu ? `opcja wykupu ${zl(o.opcjaWykupu)}` : ""].filter(Boolean).join(" · ");
}

/** Hak dla sezon.ts → rynekAI: warunki + wykonanie transferu AI (zwraca kwotę albo null, gdy do transferu nie dochodzi). */
export function transferRynkuAI(s: StanGry, z: Zawodnik, sprzedajacy: import("../types").Klub, kupiec: import("../types").Klub): number | null {
  const r = losAI(s, "rynekAI");
  if (!wolnoRejestrowac(s, kupiec.id, z)) return null; // 2.1.19: zakaz rejestracji (nadzorFinansowy)
  const w = warunkiAI(s, z, sprzedajacy, kupiec, r);
  if (!w) return null;
  if (kupiec.kasa < w.kwota / Math.max(1, w.raty ?? 1)) return null;
  wykonajTransferAI(s, z, sprzedajacy, kupiec, w, r);
  return w.kwota;
}
/** Hak dla sezon.ts → wypozyczenieAI: opcja / obowiązek wykupu. */
export function wypozyczenieRynkuAI(s: StanGry, z: Zawodnik, sprzedajacy: import("../types").Klub, kupiec: import("../types").Klub): void {
  opcjaWykupuAI(s, z, sprzedajacy, kupiec, losAI(s, "wypAI"));
}
/** Wiadomość z rynku AI przez budżet (zamiast bezpośredniego wiadomosc w sezon.ts). */
export function wiescRynku(s: StanGry, tekst: string, kluby: (import("../types").Klub | undefined)[]): void {
  const p = PRZEDZIAL_MOJA(s);
  wiesc(s, kluby.some((k) => k?.poziom === p) ? "l" : "sw", tekst);
}
export { migrujRynek as migracjaRynku };
