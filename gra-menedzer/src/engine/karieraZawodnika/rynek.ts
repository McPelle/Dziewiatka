// Rynek w karierze zawodnika (2.0.2): kontrakty i transfery z WSPÓLNEGO modułu engine/kontrakty (oferty klubów, testy,
// negocjacje, zgoda klubu, ekwiwalent, badania, okna, wypożyczenia, spory, agent, portfel) — tu tylko warstwa trybu:
//  • świat „menedżera” przechodzi za zawodnikiem po transferze / wypożyczeniu (przejdzDoKlubu z zachowaniem umowy),
//  • oferty z licytacji rynku menedżera (s.oferty) zamieniają się w oferty dla zawodnika (decyzja gracza, nie trenera),
//  • legalne zmiany klubu z silnika świata (powrót z wypożyczenia, wygaśnięcie kontraktu, rozwiązanie przed izbą)
//    przepuszczamy; pozostałe (moduły świata działające „na ślepo”) strażnik cofa jak w 2.0.0,
//  • wiadomości modułu kontraktów trafiają do dziennika i raportu dnia.
import type { StanGry, Zawodnik } from "../types";
import { zlozOferteZawodnikowi, klubPlaci, odbierzWiesci, ofertaZRynku, podpiszJakoWolny, przegladRynku, dzienOfert, rozliczPortfel, typKontraktu, ustawHakZmianyKlubu, zamknijSezonPortfela } from "../kontrakty";
import type { Druzyna } from "./typy";
import { losK } from "../kontrakty/stan";
import { kzStan, wpisDziennika } from "./wspolne";
import { przejdzDoKlubu } from "./straznik";

/** Hak modułu kontraktów: zawodnik kariery zmienił klub (transfer, wolny, wypożyczenie) — świat gry idzie za nim. */
ustawHakZmianyKlubu((s, z, klubId, typ) => {
  if (!s.karieraZawodnika || z.id !== s.karieraZawodnika.zawodnikId || !klubId || klubId === s.mojKlub) return;
  przejdzDoKlubu(s, klubId, druzynaPoTransferze(s, z), { zachowajUmowe: true });
  if (typ === "wypozyczenie") wpisDziennika(s, "🔁", `Wypożyczenie do klubu ${s.kluby[klubId]?.nazwa ?? "klub"} do końca sezonu.`, undefined, "nowyKlub", 2);
  else wpisDziennika(s, "✍️", `Nowy klub: ${s.kluby[klubId]?.nazwa ?? "klub"}.`, undefined, "nowyKlub", 3);
});

function druzynaPoTransferze(s: StanGry, z: Zawodnik): Druzyna {
  const kz = kzStan(s);
  if (kz.druzyna === "seniorzy" || z.wiek >= 18 || typKontraktu(z) !== "amator") return "seniorzy";
  return z.wiek > 17 ? "U19" : "U17";
}

/** Czy zmiana klubu zawodnika (względem kopii sprzed dnia) jest legalna: powrót z wypożyczenia albo koniec umowy. */
export function legalnaZmiana(s: StanGry): "powrot" | "wolny" | null {
  const kz = kzStan(s); const z = s.zawodnicy[kz.zawodnikId]; const k0 = kz.kopia;
  if (!z || !k0 || z.klubId === s.mojKlub) return null;
  if (z.klubId && k0.macierzysty && z.klubId === k0.macierzysty && !z.macierzysty) return "powrot";
  if (!z.klubId && typKontraktu(k0) !== "amator") return "wolny"; // kontrakt wygasł (Bosman) albo rozwiązany (izba / przyczyna sportowa)
  return null;
}

/** Po dniu świata (przed strażnikiem): legalne zmiany klubu, oferty rynku, przegląd ofert, portfel, wiadomości. */
export function rynekPoDniu(s: StanGry, wpisy?: string[]): void {
  const kz = kzStan(s); let z = s.zawodnicy[kz.zawodnikId]; if (!z) return;
  const stary = s.mojKlub;
  const leg = legalnaZmiana(s);
  if (leg === "powrot" && z.klubId) {
    przejdzDoKlubu(s, z.klubId, "seniorzy", { zachowajUmowe: true });
    wpisDziennika(s, "🔁", `Koniec wypożyczenia — wracasz do klubu ${s.kluby[s.mojKlub]?.nazwa ?? "klub"}.`, undefined, "nowyKlub", 2);
  } else if (leg === "wolny") {
    wpisDziennika(s, "📄", `Jesteś wolnym zawodnikiem — umowa z klubem ${s.kluby[stary]?.nazwa ?? "klub"} wygasła albo została rozwiązana.`, undefined, "odejscie", 2);
    const k = podpiszJakoWolny(s, z.id, stary) ?? podpiszJakoWolny(s, z.id);
    if (!k) {
      // nikt nie chce — zawodnik zostaje w dotychczasowym klubie na deklaracji amatora (bez pensji)
      const mk = s.kluby[stary]; z.klubId = stary; s.wolni = s.wolni.filter((x) => x !== z!.id);
      if (mk && !mk.zawodnicy.includes(z.id)) mk.zawodnicy.push(z.id);
      z.kontraktTyp = "amator"; z.pensja = 0; z.klauzula = 0; z.bonusy = undefined; z.kontraktDo = s.sezon + 1;
      wpisDziennika(s, "⚠", `Żaden klub nie dał umowy — zostajesz w klubie ${mk?.nazwa ?? ""} jako amator (deklaracja gry).`);
    }
  }
  z = s.zawodnicy[kz.zawodnikId];
  // punkt zaczepienia z 2.0.0 (klub poza rozgrywkami, weteran szczebel niżej, brak miejsca po akademii) → oferta klubu
  const hak = kz.hakTransferu;
  if (hak && z.klubId === s.mojKlub && hak.klubId !== s.mojKlub && s.kluby[hak.klubId]) {
    delete kz.hakTransferu;
    const o = zlozOferteZawodnikowi(s, z, hak.klubId, "transfer", 0, "zarzad", losK(s, "hak", z.id));
    if (o) o.dziennik.unshift(`Powód: ${hak.powod}.`);
  }
  // licytacje rynku menedżera o „mojego zawodnika” → oferty dla zawodnika (decyduje gracz)
  const zRynku = s.oferty.filter((o) => o.zawodnikId === z.id);
  if (zRynku.length) { s.oferty = s.oferty.filter((o) => o.zawodnikId !== z.id); for (const o of zRynku) ofertaZRynku(s, o); }
  if (z.klubId === s.mojKlub) przegladRynku(s, z.id);
  dzienOfert(s, z.id);
  z = s.zawodnicy[kz.zawodnikId];
  if (z.klubId) rozliczPortfel(s, z);
  for (const w of odbierzWiesci(s, z.id)) { wpisDziennika(s, w.ikona, w.tekst); wpisy?.push(`${w.ikona} ${w.tekst}`); }
}

/** Przełom sezonu — przed nowySezon: zamknięcie portfela; informacja o kończącej się umowie. */
export function rynekPrzedNowymSezonem(s: StanGry): void {
  const kz = kzStan(s); const z = s.zawodnicy[kz.zawodnikId]; if (!z) return;
  zamknijSezonPortfela(s, z.id, s.sezon);
  if (typKontraktu(z) !== "amator" && z.kontraktDo <= s.sezon && !z.macierzysty)
    wpisDziennika(s, "📄", `Twoja umowa z klubem ${s.kluby[s.mojKlub]?.nazwa ?? "klub"} wygasa 30 czerwca — bez nowej umowy odchodzisz jako wolny zawodnik.`, undefined, "kontrakt", 1);
  if (!klubPlaci(s, s.mojKlub) && typKontraktu(z) !== "amator") wpisDziennika(s, "💸", "Klub zalega z pensjami — możesz złożyć wniosek do izby (zakładka Kontrakt).");
}
