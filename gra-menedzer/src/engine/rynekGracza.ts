// Rynek wokół klubu gracza: oferty wypożyczenia za wystawionych, licytacje (kilka klubów), oferty za amatorów
// (ekwiwalent za wyszkolenie / zgoda na zmianę barw), odrzucenie i kontroferta. Realia PZPN: zmiana barw tylko w oknie,
// amator — bez kwoty transferowej, ale z ekwiwalentem za wyszkolenie dla młodzieżowców (uchwała PZPN o ekwiwalencie).
import { ligaKlubuZawodnika } from "./sezon";
import { los, szansa, wybierz, wybierzWazone, zl } from "./losuj";
import { wycenaTransferowa } from "./rynekTransferowy/wycena";
import { blokadaZgloszenia } from "./kadryLimity/zgloszenie";
import { ekwiwalentPZPN, oknoOtwarte, wiadomosc, wypozyczDoKlubu } from "./sezon";
import { bierOsoby, dopKlubu, dopOsoby, imieINazwisko } from "./odmiana";
import type { StanGry, Zawodnik } from "./types";
import { czTer } from "./audyt2026/rodzaj";
import { odrzuconaWPotrzebie } from "./przepisyTransferowe/sprzedaz";

const okolica = (s: StanGry, a: string, b: string) => { const ka = s.kluby[a], kb = s.kluby[b]; return ka && kb && (ka.woj ?? "") === (kb.woj ?? "") ? 2 : 1; };

/** Co kolejkę w oknie: oferty wypożyczenia za wystawionych na wypożyczenie i licytacja o wystawionych na sprzedaż. */
export function ofertyRynkuGracza(s: StanGry, dzienny = false) {
  // SIL-080: oferta wygasa także po 14 dniach (w okresie przygotowawczym kolejka stoi przez 30–70 dni)
  if (dzienny && s.oferty.length) {
    const dzis = s.licznikDni ?? 0;
    for (const o of s.oferty) o.odDnia ??= dzis;
    const stare = s.oferty.filter((o) => dzis - (o.odDnia ?? dzis) > 14);
    for (const o of stare.slice(0, 2)) { const z = s.zawodnicy[o.zawodnikId]; if (z) wiadomosc(s, `⌛ Oferta ${dopKlubu(s.kluby[o.klubId]?.nazwa ?? "klubu")} za ${bierOsoby(z)} wygasła bez odpowiedzi.` /* audyt 45 pkt 10: biernik */); }
    if (stare.length) s.oferty = s.oferty.filter((o) => !stare.includes(o));
  }
  const moj = s.kluby[s.mojKlub]; if (!moj || !oknoOtwarte(s)) return;
  const m = dzienny ? 0.3 : 1; // wołane też codziennie (okres przygotowawczy = większość okna) — mniejsza szansa na dzień
  const kadra: Zawodnik[] = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  // 1) wystawieni na wypożyczenie — kluby 0–2 szczeble niżej (i równe), chętniej młodzi i ograni
  for (const z of kadra.filter((x) => x.wystawionyWyp && !x.macierzysty)) {
    if (s.oferty.some((o) => o.zawodnikId === z.id && o.typ === "wypozyczenie")) continue;
    if (!szansa((z.wiek <= 23 ? 0.6 : 0.45) * m)) continue;
    const kand = Object.values(s.kluby).filter((k) => !k.pozaLiga && !k.pozaPiramida && !k.wycofany && k.id !== moj.id && k.rezerwaDla !== moj.id && k.poziom >= moj.poziom && k.poziom <= moj.poziom + 2 && !blokadaZgloszenia(s, k.id, z));
    if (!kand.length) continue;
    const k = wybierzWazone(kand, (x) => okolica(s, moj.id, x.id) * (x.poziom === moj.poziom + 1 ? 2 : 1));
    const proc = Math.round((k.poziom === moj.poziom ? los(70, 100) : los(30, 80)) / 10) * 10;
    s.oferty.push({ zawodnikId: z.id, klubId: k.id, kwota: 0, typ: "wypozyczenie", procPensji: proc, waznaDo: s.kolejka + 2 });
    wiadomosc(s, `🔁 ${k.nazwa} (${s.ligi[k.poziom - 1]?.nazwa ?? ""}) chce wypożyczyć ${imieINazwisko(z)} do końca sezonu — pokryje ${proc}% pensji. Decyzja w zakładce Transfery.`);
  }
  // 2) licytacja: gdy na wystawionego jest już oferta, drugi klub może przebić (5–15%)
  for (const o of [...s.oferty].filter((x) => (x.typ ?? "kupno") === "kupno")) {
    const z = s.zawodnicy[o.zawodnikId]; if (!z || !(z.wystawiony ?? 0) || !szansa(0.18 * m)) continue;
    if (s.oferty.filter((x) => x.zawodnikId === z.id).length >= 3) continue;
    const kand = Object.values(s.kluby).filter((k) => !k.pozaLiga && !k.pozaPiramida && !k.wycofany && !k.rezerwaDla && k.id !== moj.id && k.id !== o.klubId && Math.abs(k.poziom - moj.poziom) <= 1 && k.kasa > o.kwota * 1.2);
    if (!kand.length) continue;
    const k = wybierz(kand); const kw = Math.round(o.kwota * los(1.05, 1.15) / 100) * 100;
    s.oferty.push({ zawodnikId: z.id, klubId: k.id, kwota: kw, waznaDo: s.kolejka + 2 });
    wiadomosc(s, `🔨 Licytacja o ${imieINazwisko(z)}: ${k.nazwa} przebija ofertę — ${zl(kw)}.`);
  }
  // 2b) wystawieni na sprzedaż (zawodowcy/półzawodowcy) — w okresie przygotowawczym oferty przychodzą codziennie
  if (dzienny) for (const z of kadra.filter((x) => (x.wystawiony ?? 0) > 0 && x.kontraktTyp !== "amator" && !x.macierzysty)) {
    if (s.oferty.some((o) => o.zawodnikId === z.id)) continue;
    const rynkowa = Math.max(1, wycenaTransferowa(s, z)); const stos = z.wystawiony! / rynkowa;
    if (!szansa(0.3 * (stos <= 1 ? 1.2 : stos <= 1.3 ? 0.85 : stos <= 1.6 ? 0.45 : 0.22))) continue;
    const kand = Object.values(s.kluby).filter((k) => !k.pozaLiga && !k.pozaPiramida && !k.wycofany && !k.rezerwaDla && k.id !== moj.id && k.poziom <= moj.poziom + 1 && k.poziom >= moj.poziom - 2 && !blokadaZgloszenia(s, k.id, z) && k.kasa > Math.min(z.wystawiony!, rynkowa) * 0.5);
    if (!kand.length) continue;
    const k = wybierzWazone(kand, (x) => okolica(s, moj.id, x.id));
    const kw = Math.min(Math.round(k.kasa * 0.9 / 100) * 100, Math.round(z.wystawiony! * (stos <= 1 ? los(0.9, 1) : stos <= 1.3 ? los(0.8, 0.96) : los(0.65, 0.85)) / 100) * 100);
    if (kw < rynkowa * 0.4 || kw < (moj.poziom <= 3 ? 1000 : 50)) continue;
    s.oferty.push({ zawodnikId: z.id, klubId: k.id, kwota: kw, waznaDo: s.kolejka + 2 });
    wiadomosc(s, `🏷 ${k.nazwa} (${s.ligi[k.poziom - 1]?.nazwa ?? ""}) oferuje ${zl(kw)} za wystawionego na sprzedaż ${bierOsoby(z)} — wywoławcza ${zl(z.wystawiony!)}.`);
  }
  // 3) amatorzy wystawieni „za zgodą na odejście” — sąsiedzi oferują symboliczną kwotę / ekwiwalent
  for (const z of kadra.filter((x) => (x.wystawiony ?? 0) > 0 && x.kontraktTyp === "amator")) {
    if (s.oferty.some((o) => o.zawodnikId === z.id) || !szansa(0.4 * m)) continue;
    const kand = Object.values(s.kluby).filter((k) => !k.pozaLiga && !k.pozaPiramida && !k.wycofany && !k.rezerwaDla && k.id !== moj.id && Math.abs(k.poziom - moj.poziom) <= 1 && k.kasa > 200);
    if (!kand.length) continue;
    const k = wybierzWazone(kand, (x) => okolica(s, moj.id, x.id));
    // R006: młody amator — kwota = ekwiwalent za wyszkolenie wg uchwały PZPN V/88 (kategoria klubu pozyskującego)
    const ekw = z.wiek <= 23 ? ekwiwalentPZPN(z.wiek, k.poziom, s.ligi[k.poziom - 1]?.nazwa ?? "", ligaKlubuZawodnika(s, z)) : 0;
    const kw = ekw > 0 ? ekw : Math.max(50, Math.round(Math.min(z.wystawiony!, wycenaTransferowa(s, z) * los(0.6, 1.1)) / 50) * 50);
    s.oferty.push({ zawodnikId: z.id, klubId: k.id, kwota: kw, waznaDo: s.kolejka + 2 });
    wiadomosc(s, `🤝 ${k.nazwa} ${czTer(k.nazwa, "prosi", "proszą")} o zgodę na przejście amatora ${dopOsoby(z)}${ekw > 0 ? " — zapłaci ekwiwalent za wyszkolenie" : ""}: ${zl(kw)}.`);
  }
}

/** Przyjęcie oferty wypożyczenia. */
export function przyjmijWypozyczenie(s: StanGry, idx: number): string | null {
  const o = s.oferty[idx]; if (!o) return "Oferta wygasła.";
  const b = wypozyczDoKlubu(s, o.zawodnikId, o.klubId, o.procPensji ?? 50);
  if (b) return b;
  const z = s.zawodnicy[o.zawodnikId]; if (z) z.wystawionyWyp = false;
  s.oferty = s.oferty.filter((x) => x.zawodnikId !== o.zawodnikId);
  return null;
}

/** Odrzucenie oferty (klub może jeszcze wrócić z lepszą — rzadko). */
export function odrzucOferteZa(s: StanGry, idx: number): string {
  const o = s.oferty[idx]; if (!o) return "Oferta wygasła.";
  s.oferty.splice(idx, 1);
  const z = s.zawodnicy[o.zawodnikId];
  if (z && (o.typ ?? "kupno") === "kupno" && szansa(0.25)) { const kw = Math.round(o.kwota * los(1.08, 1.2) / 100) * 100; s.oferty.push({ ...o, kwota: kw, waznaDo: s.kolejka + 1, odDnia: s.licznikDni, kontra: true }); return `${s.kluby[o.klubId]?.nazwa} nie odpuszcza — wraca z lepszą ofertą: ${zl(kw)}.`; }
  if (z && z.prosiOTransfer) z.morale = Math.max(0, z.morale - 4);
  const zarz = z && (o.typ ?? "kupno") === "kupno" ? odrzuconaWPotrzebie(s, o.kwota, wycenaTransferowa(s, z)) : ""; // 2.1.20 (P78): presja zarządu
  return `Oferta ${dopKlubu(s.kluby[o.klubId]?.nazwa ?? "klubu")} odrzucona.${z?.prosiOTransfer ? ` ${imieINazwisko(z)} liczył na odejście — morale spada.` : ""}${zarz}`;
}

/** Kontroferta: żądasz więcej (sprzedaż) albo większego udziału w pensji (wypożyczenie). */
export function kontrofertaZa(s: StanGry, idx: number): string {
  const o = s.oferty[idx]; if (!o) return "Oferta wygasła.";
  if (o.kontra) return "Klub już odpowiedział na kontrofertę — to jego ostatnie słowo.";
  o.kontra = true;
  const k = s.kluby[o.klubId];
  if (o.typ === "wypozyczenie") {
    if (szansa(0.6)) { o.procPensji = Math.min(100, (o.procPensji ?? 50) + 20); return `${k?.nazwa} zgadza się pokryć ${o.procPensji}% pensji.`; }
    s.oferty.splice(idx, 1); return `${k?.nazwa} rezygnuje z wypożyczenia.`;
  }
  const x = Math.random();
  if (x < 0.5 && k && k.kasa > o.kwota * 1.15) { o.kwota = Math.round(o.kwota * los(1.08, 1.15) / 100) * 100; o.waznaDo = s.kolejka + 1; o.odDnia = s.licznikDni; return `${k.nazwa} podnosi ofertę do ${zl(o.kwota)}.`; }
  if (x < 0.75) return `${k?.nazwa}: „${zl(o.kwota)} to nasza ostateczna propozycja.”`;
  s.oferty.splice(idx, 1); return `${k?.nazwa} wycofuje ofertę — za drogo.`;
}

/** Wystawienie / zdjęcie z listy wypożyczeń. */
export function przelaczWypozyczenie(s: StanGry, zId: string): string | null {
  const z = s.zawodnicy[zId]; const moj = s.kluby[s.mojKlub];
  if (!z || z.klubId !== moj.id) return "To nie jest Twój zawodnik.";
  if (z.macierzysty) return "Zawodnik jest u Was na wypożyczeniu.";
  z.wystawionyWyp = !z.wystawionyWyp;
  wiadomosc(s, z.wystawionyWyp ? `🔁 ${imieINazwisko(z)} dostępny do wypożyczenia — kluby mogą składać oferty (w oknie transferowym).` : `${imieINazwisko(z)} zdjęty z listy wypożyczeń.`);
  return null;
}
