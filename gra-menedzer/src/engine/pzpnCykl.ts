// Haki cyklu gry dla realiów PZPN: Extranet/badania/ITC (#79, #126), zgłoszenie drużyny i wycofania (#133),
// obsada sędziowska po meczu (#135). Wszystkie tanie (tylko kadra Twojego klubu + jeden mecz), wołane z sezon.ts/dzien.ts.
import { aktualizujExtranet, powodNieuprawnienia } from "./extranet";
import { autoSklad, dostepny, skladZPlanu } from "./mecz";
import { obsadaPoMeczu } from "./obsadaSedziowska";
import { sedziowiePoKolejce } from "./generatorSedziow/cykl";
import { zgloszeniePoKolejce, zgloszeniePrzedKolejka } from "./zgloszenie";
import { przepisyPoKolejce } from "./przepisyPzpn";
import { synchronizujZgloszenie } from "./kadryLimity/zgloszenie";
import type { StanGry } from "./types";
import { odm } from "./losuj";
import { przytnijSkrzynke } from "./skrzynka";

const wiad = (s: StanGry, t: string) => { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); przytnijSkrzynke(s); };

/** Codziennie (dalejDzien): wyniki badań, decyzje ITC, potwierdzenia w Extranecie, wpisy do s.niedostepni. */
export function pzpnDzien(s: StanGry) { aktualizujExtranet(s); synchronizujZgloszenie(s); } // kadryLimity: zawodnicy spoza listy zgłoszeń

/** W przygotujKolejke — po wylosowaniu s.niedostepni, PRZED kontrolą składu (`const zle = …`). */
export function pzpnPrzedSkladem(s: StanGry) { aktualizujExtranet(s); synchronizujZgloszenie(s); }

/** Na początku zagrajKolejke: termin opłaty wpisowej + ostatnia kontrola uprawnień (badania mogły wygasnąć w tygodniu). */
export function pzpnPrzedKolejka(s: StanGry) {
  if (s.zwolniony || !s.kluby[s.mojKlub]) return;
  aktualizujExtranet(s); synchronizujZgloszenie(s);
  zgloszeniePrzedKolejka(s);
  // Ostatnia kontrola w dniu meczu: uprawnienia w Extranecie, ale też urazy/kartki z tygodnia i zawodnicy, którzy odeszli.
  const kadra = new Set(s.kluby[s.mojKlub].zawodnicy);
  const zle = s.taktyka.sklad.filter((id) => { const z = s.zawodnicy[id]; return !z || !kadra.has(id) || !dostepny(s, z) || !!powodNieuprawnienia(s, z); });
  if (!zle.length && s.taktyka.sklad.length === 11) return;
  const przed = s.taktyka.sklad.length;
  const ext = zle.filter((id) => s.zawodnicy[id] && powodNieuprawnienia(s, s.zawodnicy[id]));
  if (s.taktyka.auto) s.taktyka.sklad = autoSklad(s, s.mojKlub, s.taktyka.formacja); // asystent układa od nowa (przepisy o młodzieżowcu i cudzoziemcach)
  else {
    // ręczny skład: zastępstwo na tej samej pozycji (bramkarz za bramkarza), jak przy zapisanym planie
    const { sklad } = skladZPlanu(s, { formacja: s.taktyka.formacja, sklad: s.taktyka.sklad, reczneSloty: s.taktyka.reczneSloty });
    s.taktyka.sklad = sklad.length === 11 ? sklad : autoSklad(s, s.mojKlub, s.taktyka.formacja);
  }
  // 2.1.23: żaden bramkarz kadry nie jest uprawniony → kierownik dopisuje bramkarza z drużyny juniorów klubu (uprawnionego
  // w Extranecie), zamiast stawiać w bramce zawodnika z pola; dopiero gdy i takiego nie ma, gra zawodnik z pola
  if (!s.taktyka.sklad.some((id) => s.zawodnicy[id]?.poz === "BR")) {
    const jun = (s.kluby[s.mojKlub].juniorzy ?? []).filter((id) => { const z = s.zawodnicy[id]; return !!z && z.poz === "BR" && dostepny(s, z) && !powodNieuprawnienia(s, z); });
    if (jun.length) { s.taktyka.sklad = autoSklad(s, s.mojKlub, s.taktyka.formacja, jun); s.taktyka.reczneSloty = false; }
  }
  if (!s.taktyka.auto) s.taktyka.reczneSloty = s.taktyka.sklad.length === 11 && !!s.taktyka.reczneSloty;
  if (!zle.length) { wiad(s, `📋 Kierownik drużyny przed meczem: ${przed < 11 ? `w zgłoszonym składzie było tylko ${odm(przed, "nazwisko", "nazwiska", "nazwisk")} — skład uzupełniony do jedenastki` : "skład poprawiony do jedenastu nazwisk"}.`); return; }
  wiad(s, `📋 Kierownik drużyny przed meczem: ${zle.map((id) => s.zawodnicy[id]?.nazwisko ?? "zawodnik, który odszedł").join(", ")} — ${ext.length ? "brak uprawnień w Extranecie (badania / ITC / potwierdzenie)" : "niedostępni (uraz, kartki lub odejście w tygodniu)"}. Skład uzupełniony na tych samych pozycjach.`);
}

/** Na końcu zagrajKolejke (s.kolejka wskazuje już następną kolejkę). */
export function pzpnPoKolejce(s: StanGry) {
  const r = s.kolejka - 1;
  const liga = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 0) - 1];
  const w = liga?.wyniki[r]?.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub);
  obsadaPoMeczu(s, w, (t) => wiad(s, t));
  sedziowiePoKolejce(s, w, r); // generator sędziów: historia obsad (rotacja, bilans z arbitrem), ocena do rankingu kolegium
  zgloszeniePoKolejce(s);
  przepisyPoKolejce(s, (t) => wiad(s, t)); // przepisy PZPN: licencja, kartki, mecz przerwany, cennik dnia meczowego
}
