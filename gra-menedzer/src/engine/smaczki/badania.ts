// Punkt 8 — badania i antydoping. Orzeczenie lekarskie (wspólny Extranet: ważność, przypomnienie przed wygaśnięciem),
// kontrola antydopingowa po meczu (częstość wg szczebla — model), suplementy (brak / certyfikowane / z niepewnego sklepu —
// ryzyko skażenia), choroba i lek wymagający wyłączenia dla celów terapeutycznych (wniosek), wynik pozytywny →
// tymczasowe zawieszenie, postępowanie, kara skrócona przy skażonym suplemencie (model), utrata popularności i morale.
import type { StanGry, Zawodnik } from "../types";
import { cl, dzienS, dataTxtS, dzisData, logS, losS, niedawno, poziomOsoby } from "./stan";
import { sankcja, szansaKontroli, wynikProby, type RodzajKontroli } from "../antydoping"; // P61: wspólny moduł antydopingu
import { hakDecyzji, nowaDecyzja } from "./decyzje";
import { zastosujSkutki } from "./wplyw";
import { slotyOsoby, tekstS } from "./rozmowy";
import { zarejestrujSmaczek, type KontekstDnia, type KontekstOsoby } from "./rejestr";
import type { OsobaS } from "./typy";
import { personelOdczyt } from "../generatorSztabu/stan";
import { nrDnia } from "../extranet";

function initBadania(_s: StanGry, _z: Zawodnik, o: OsobaS) { o.badania = { kontrole: [], ostrzezenia: 0 }; }

export function lekarzKlubu(s: StanGry, z: Zawodnik): string {
  if (z.klubId !== s.mojKlub) return "Lekarz";
  try { const p = personelOdczyt(s)?.osoby.find((x) => x.rola === "lekarz"); if (p) return `${p.plec === "K" ? "Lekarka" : "Lekarz"} ${p.imie} ${p.nazwisko}`; } catch { /* personel */ }
  return "Lekarz";
}
/** Ważność orzeczenia lekarskiego z Extranetu (dni do końca; null = brak danych). */
export function dniOrzeczenia(s: StanGry, z: Zawodnik): number | null {
  const k = (s as StanGry & { extranet?: { karty: Record<string, { badaniaDo: number }> } }).extranet?.karty?.[z.id];
  if (!k) return null;
  return k.badaniaDo - nrDnia(dzisData(s));
}

hakDecyzji("suplement", (_s, _z, o, _d, op) => { o.dieta.suple = op.kod === "cert" ? "certyfikowane" : op.kod === "net" ? "niepewne" : "brak"; });
hakDecyzji("tue", (s, _z, o, _d, op) => {
  if (op.kod === "wniosek") o.badania.tue = { lek: "lek na receptę", do: dzienS(s) + 30 };
  if (op.kod === "bez") (o.ext ??= {}).ryzykoLeku = dzienS(s) + 10;
});

function dzienBadan(s: StanGry, z: Zawodnik, o: OsobaS, c: KontekstDnia, k: KontekstOsoby) {
  const b = o.badania; const r = losS(s, "badania", z.id, c.d);
  // trwające zawieszenie: zawodnik nie gra (wspólne pole z.zawieszenie — kolejki)
  if (b.zawieszenieDo != null) {
    if (dzienS(s) < b.zawieszenieDo) z.zawieszenie = Math.max(z.zawieszenie, 1);
    else { b.zawieszenieDo = undefined; logS(s, o, "badania", "✅", "Koniec zawieszenia — znów można grać. Od teraz każda tabletka przez lekarza klubowego.", 3); }
  }
  // orzeczenie: przypomnienie 14 dni przed końcem
  const dni = dniOrzeczenia(s, z);
  if (dni != null && dni <= 14 && dni > 0 && !niedawno(s, o, "orzeczenie", 30)) logS(s, o, "badania", "🩺", `Orzeczenie lekarskie traci ważność za ${dni} dni — trzeba umówić badania w poradni medycyny sportowej.`, 2);
  // kontrola po meczu i (P61) poza zawodami — wspólny moduł engine/antydoping (Kodeks, Lista zabroniona, TUE, kary)
  const rodzaj: RodzajKontroli | null = k.mecz ? "poMeczu" : c.dzienMies === 1 ? "pozaZawodami" : null;
  if (rodzaj) {
    const p = szansaKontroli(poziomOsoby(s, z), rodzaj, { reprezentant: !!z.reprezentant });
    if (r.f() < p) {
      // co jest w organizmie: lek na przeziębienie bez wniosku o TUE (stymulant S6 — zabroniony w zawodach), odżywka z niepewnego
      // sklepu (ryzyko skażenia środkiem anabolicznym S1) — prawdopodobieństwa jak dotąd (model)
      const lekBezTue = ((o.ext?.ryzykoLeku as number | undefined) ?? 0) > dzienS(s) && r.f() < 0.5;
      const skazona = o.dieta.suple === "niepewne" && r.f() < 0.14;
      const wynik = wynikProby({ kategorie: [...(skazona ? ["S1"] : []), ...(lekBezTue ? ["S6"] : [])], tue: b.tue && b.tue.do > dzienS(s) ? ["S6"] : [], rodzaj });
      const pozytywny = wynik.pozytywny;
      b.kontrole.unshift({ d: dzienS(s), data: dataTxtS(s), wynik: pozytywny ? "pozytywny" : "negatywny", po: k.mecz ? `${k.mecz.rywal} ${k.mecz.wynik}` : "kontrola poza zawodami" });
      if (b.kontrole.length > 20) b.kontrole.length = 20;
      logS(s, o, "badania", "🧪", rodzaj === "pozaZawodami" ? `Kontrola antydopingowa poza zawodami — ${pozytywny ? "wynik przyjdzie za kilka dni" : "wynik negatywny, wszystko w porządku"}.` : tekstS(s, "badania_kontrola", `${z.id}|${c.d}`, slotyOsoby(z, { wynik: pozytywny ? "wynik przyjdzie za kilka dni" : "wynik negatywny, wszystko w porządku" })), 2);
      if (pozytywny) {
        const sk = sankcja(wynik.kategoria === "S1" && skazona ? "skazonyProdukt" : "okreslona");
        const dniZaw = Math.max(sk.min, Math.min(sk.max, r.int(90, 240))); // model w widełkach Kodeksu (stopień winy)
        b.zawieszenieDo = dzienS(s) + dniZaw; b.ostrzezenia++;
        z.zawieszenie = Math.max(z.zawieszenie, Math.ceil(dniZaw / 7));
        logS(s, o, "badania", "⛔", `${tekstS(s, "badania_pozytywny", `${z.id}|${c.d}`, slotyOsoby(z))} Przerwa w grze: ok. ${Math.round(dniZaw / 30)} mies. (${sk.opis}).`, 3);
        zastosujSkutki(s, z, o, { morale: -25, pop: -15, stres: 30, relTrener: -10 }, c.iso, "badania");
      }
    }
  }
  // suplementy: kolega poleca odżywkę (raz na kilka miesięcy)
  if (c.dow === 3 && !niedawno(s, o, "suplement", 110, false) && r.f() < 0.05) {
    o.ost.suplement = c.d;
    nowaDecyzja(s, z, o, { kod: "badania", rodzaj: "suplement", tytul: "Odżywki i suplementy", opis: tekstS(s, "badania_suplement", `${z.id}|${c.d}`, slotyOsoby(z, { lekarz: lekarzKlubu(s, z) })), dni: 3, opcje: [
      { kod: "cert", tekst: "Tylko certyfikowane, przez lekarza klubu (ok. 120 zł/mies.)", skutki: { forma: 0.05, stres: -2 } },
      { kod: "net", tekst: "Biorę tanie z internetu — wszyscy biorą", skutki: { forma: 0.08, kasa: -60 } },
      { kod: "brak", tekst: "Żadnych odżywek — jedzenie wystarczy", skutki: {} },
    ] });
  }
  // choroba i lek (1–2 razy w roku): wniosek o wyłączenie terapeutyczne
  if ((c.mies <= 3 || c.mies >= 10) && c.dow === 1 && !niedawno(s, o, "tue", 150, false) && r.f() < 0.035) {
    o.ost.tue = c.d;
    nowaDecyzja(s, z, o, { kod: "badania", rodzaj: "tue", tytul: "Choroba i lek z recepty", opis: tekstS(s, "badania_tue", `${z.id}|${c.d}`, slotyOsoby(z, { lekarz: lekarzKlubu(s, z) })), dni: 1, opcje: [
      { kod: "wniosek", tekst: "Wniosek o wyłączenie terapeutyczne, leczę się zgodnie z zasadami", skutki: { stres: 2, kondycja: -6 } },
      { kod: "lek-inny", tekst: "Lekarz dobiera lek dozwolony — słabszy, dłużej choruję", skutki: { kondycja: -12, forma: -0.2 } },
      { kod: "bez", tekst: "Biorę lek i gram, „jakoś to będzie”", skutki: { kondycja: -3 } },
    ] });
  }
  void cl;
}

zarejestrujSmaczek({ kod: "badania", nazwa: "Badania i antydoping", ikona: "🧪", punkt: 8, init: initBadania, dzien: dzienBadan });
