// Kariera zawodnika — weteran i koniec kariery (2.0.0 → 2.0.5). Bez sztywnego limitu wieku: w niższych ligach (IV liga,
// okręgówka, klasy A–C) gra się realnie i po 40., a atrybuty słabną przez ten sam mechanizm co u wszystkich (spadekWiekowy).
// 2.0.5: decyzję ocenia WSPÓLNY moduł engine/koniecKariery (ta sama `ocenaKonca` co dla zawodników świata i kadry
// menedżera) — u postaci gracza wynik to sugestia i propozycja zarządu (rozmowa z generatora rozmów); kończy zawsze gracz.
// Zakończenie: ceremonia (wspólna z klubem menedżera), podsumowanie kariery, życie po karierze (s.poKarierze — ścieżki,
// kursy PZPN, przejście w karierę menedżera tą samą osobą).
import type { StanGry } from "../types";
import { zakresUmiej } from "../swiat";
import { dalejDzien } from "../dzien";
import { przelomSezonuWspolny } from "../przelomSezonu";
import { dzisData, dataWpisu, kzStan, mojZawodnik, wpisDziennika } from "./wspolne";
import { przeniesDoKlubu, zapamietajZawodnika } from "./straznik";
import { wierszeKarieryZawodnika } from "./statystyki";
import { galeriaWygladu } from "./selektory";
import { rynekKonca, ceremoniaPozegnania, dorobekWKlubie, ocenaKonca, OPIS_CZYNNIKA, podsumowanieKariery, postepDniaPoKarierze, postepSezonuPoKarierze, rolaWSztabie, rozmowaZarzadu, rozpocznijPoKarierze, statusZasluzonego, type OcenaKonca, type PowodKonca } from "../koniecKariery";
import type { RaportDnia } from "./typy";
import { pilnujSwiata } from "./dzien";

/** Próg „brak ofert”: OVR poniżej dolnej granicy ligi o tyle punktów. */
const PROG_ZEJSCIA = 7, WIEK_WETERANA = 33;

export function czyKoniecKariery(s: StanGry): boolean { return !!s.karieraZawodnika?.koniec; }

const POWOD_Z_CZYNNIKA: Record<string, PowodKonca> = { wiek: "wiek", kontuzje: "kontuzje", forma: "forma", oferty: "brakOfert", rodzina: "rodzina" };
const OPIS_POWODU: Record<PowodKonca, string> = { wybor: "decyzja zawodnika", wiek: "wiek", kontuzje: "kontuzje", forma: "spadek formy", brakOfert: "brak ofert", rodzina: "rodzina i praca", orzeczenie: "orzeczenie lekarza", propozycjaKlubu: "propozycja klubu" };

/** Ocena końca kariery postaci gracza — TA SAMA funkcja, której świat używa dla zawodników AI (engine/koniecKariery). */
export function ocenaKoncaZawodnika(s: StanGry, sezon = s.sezon): OcenaKonca {
  const z = mojZawodnik(s); const k = s.kluby[s.mojKlub];
  return ocenaKonca(z, k?.poziom ?? s.ligi.length, sezon, { najnizszy: (k?.poziom ?? 0) >= s.ligi.length, rynek: rynekKonca(s, z) });
}

/** Gracz kończy karierę (z wyboru albo przyjmując propozycję zarządu). Ceremonia, podsumowanie, życie po karierze. */
export function zakonczKariereZawodnika(s: StanGry, powod: PowodKonca = "wybor"): void {
  const kz = kzStan(s); if (kz.koniec) return;
  const z = mojZawodnik(s); const k = s.kluby[s.mojKlub];
  if (kz.druzyna === "seniorzy" && k) (kz.poziomy ??= {})[s.sezon] = k.poziom;
  const cer = k ? ceremoniaPozegnania(s, z, k, { biezacy: true }) : undefined;
  const galeria = (() => { try { return galeriaWygladu(s, false); } catch { return []; } })();
  const wiersze = (() => { try { return wierszeKarieryZawodnika(s); } catch { return []; } })();
  const p = podsumowanieKariery(s, z, { powod, wiersze, poziomy: kz.poziomy, ceremonia: cer, startSezon: kz.start.sezon, galeria,
    os: [{ sezon: kz.start.sezon, ikona: "✍️", tekst: `Początek kariery: ${kz.start.klub} (${kz.start.typ === "amator" ? "seniorzy" : "akademia"}).`, rodzaj: "start" },
      ...(kz.debiutSeniorzy ? [{ sezon: Number(kz.debiutSeniorzy.data.slice(-4)) || s.sezon, ikona: "🌟", tekst: `Debiut w seniorach: ${kz.debiutSeniorzy.klub} — ${kz.debiutSeniorzy.rywal}.`, rodzaj: "debiut" as const }] : [])] });
  const opisPowodu = OPIS_POWODU[powod];
  kz.koniec = { data: dataWpisu(dzisData(s)), sezon: s.sezon, wiek: z.wiek, powod, opis: `${z.imie} ${z.nazwisko} kończy karierę w wieku ${z.wiek} lat — ${opisPowodu}.` };
  kz.propozycjaKonca = undefined;
  wpisDziennika(s, "👟", kz.koniec.opis, undefined, "inne", 3);
  for (const t of cer?.opisy ?? []) wpisDziennika(s, "🎇", t, undefined, "inne", 2);
  // zawodnik schodzi z boiska: poza kadrą (świat gra dalej), kopia zostaje w s.poKarierze
  zapamietajZawodnika(s);
  for (const kl of Object.values(s.kluby)) { if (kl.zawodnicy.includes(z.id)) kl.zawodnicy = kl.zawodnicy.filter((x) => x !== z.id); if (kl.juniorzy?.includes(z.id)) kl.juniorzy = kl.juniorzy.filter((x) => x !== z.id); }
  s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== z.id); if (s.taktyka.lawka) s.taktyka.lawka = s.taktyka.lawka.filter((x) => x !== z.id);
  z.klubId = null;
  const pk = rozpocznijPoKarierze(s, z, p, kz.poziomy);
  pk.os.push({ sezon: s.sezon, data: kz.koniec.data, ikona: "👟", tekst: kz.koniec.opis, rodzaj: "koniec" });
}

/** Przełom sezonu (po nowySezon): weteran za słaby na obecną ligę schodzi szczebel niżej (punkt zaczepienia transferu —
 *  2.0.2); od wieku progu wspólna ocena końca kariery — gdy wypada „koniec”, zarząd proponuje zakończenie (gracz decyduje).
 *  `ocenaPrzed` — ocena policzona tuż po nowySezon (sezon zamknięty, minuty sezonu). Zwraca opisy zmian. */
export function weteranPoSezonie(s: StanGry, ocenaPrzed?: OcenaKonca): string | null {
  const kz = kzStan(s); if (kz.koniec || kz.druzyna !== "seniorzy") return null;
  const z = mojZawodnik(s);
  const k = s.kluby[s.mojKlub]; if (!k) return null;
  const opisy: string[] = [];
  // propozycja zarządu: ta sama ocena co u zawodników świata (u AI ona kończy karierę — tu pyta gracza)
  if (ocenaPrzed?.konczy) {
    const st = statusZasluzonego(z, k); const w = dorobekWKlubie(z, k);
    const rola = rolaWSztabie(st.zasluzony ? "trener" : "skaut", z);
    const oferta = st.zasluzony ? `mecz pożegnalny przy pełnych trybunach i miejsce w sztabie (${rola === "bramkarzyAkademii" ? "trener bramkarzy w akademii" : "trener w akademii"})` : "pożegnanie przed meczem i pomoc przy kursie trenerskim";
    const glowny = ocenaPrzed.twardy === "orzeczenie" ? "kontuzje" : ocenaPrzed.glowny;
    let tekst = "";
    try { tekst = rozmowaZarzadu(s, z, k, { lat: w.lat, mecze: w.mecze, powod: OPIS_CZYNNIKA[glowny], oferta }); } catch { tekst = `Zarząd proponuje zakończenie kariery: ${oferta}.`; }
    kz.propozycjaKonca = { sezon: s.sezon, szansa: Math.round(ocenaPrzed.szansa * 100) / 100, powod: POWOD_Z_CZYNNIKA[glowny] ?? "wiek", tekst, oferta };
    wpisDziennika(s, "🗂", `Rozmowa w klubie o końcu kariery: ${tekst}`, undefined, "inne", 2);
    opisy.push(`🗂 Zarząd proponuje zakończenie kariery (${OPIS_CZYNNIKA[glowny]}). Decyzja należy do Ciebie.`);
  } else if (kz.propozycjaKonca && kz.propozycjaKonca.sezon < s.sezon) kz.propozycjaKonca = undefined; // propozycja wygasła
  if (z.wiek >= WIEK_WETERANA) {
    const min = zakresUmiej(k.poziom)[0];
    if (z.umiej < min - PROG_ZEJSCIA) {
      // klub o szczebel niżej (ta sama ścieżka) — pierwsza liga piramidy niżej z klubem, który nie jest rezerwą
      for (let p = k.poziom + 1; p <= s.ligi.length; p++) {
        const l = s.ligi[p - 1]; const cel = l?.kluby.find((id) => id !== k.id && !s.kluby[id]?.rezerwaDla);
        if (!cel) continue;
        if (z.umiej >= zakresUmiej(p)[0] - PROG_ZEJSCIA || p === s.ligi.length) {
          przeniesDoKlubu(s, cel, "seniorzy", "weteran: gra szczebel niżej");
          const t = `Weteran (${z.wiek} l.): w klubie ${k.nazwa} coraz mniej minut. ${s.kluby[cel].nazwa} (${l.nazwa}) chętnie by Cię wziął — zmiana klubu będzie możliwa z transferami.`;
          wpisDziennika(s, "🧳", t);
          opisy.push(t);
          break;
        }
      }
    }
  }
  return opisy.length ? opisy.join(" ") : null;
}

/** Dzień po zakończeniu kariery: świat liczy się dalej TYM SAMYM silnikiem (dzien.ts/sezon.ts), a postać gracza idzie
 *  swoją ścieżką (kursy, egzaminy, praca — engine/koniecKariery). */
export function dalejDzienPoKarierze(s: StanGry): RaportDnia {
  const kz = kzStan(s); if (!kz.koniec || !s.poKarierze) throw new Error("Kariera zawodnika trwa — użyj dalejDzienZawodnika.");
  const d = dataWpisu(dzisData(s));
  if (s.koniecSezonu) {
    przelomSezonuWspolny(s, "zawodnik"); pilnujSwiata(s); // łatka 1.14: wspólny przełom sezonu (engine/przelomSezonu.ts)
    const w = postepSezonuPoKarierze(s);
    return { data: d, typ: "nowySezon", tytul: `Nowy sezon ${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}`, wpisy: w.length ? w : ["Nowy sezon — piłka toczy się dalej, już bez Ciebie na boisku."] };
  }
  dalejDzien(s); pilnujSwiata(s);
  const w = postepDniaPoKarierze(s);
  for (const t of w) wpisDziennika(s, [...t][0] ?? "•", t.replace(/^\S+\s/, ""), undefined, "inne", 2);
  return { data: d, typ: s.okres ? "okres" : "wolne", tytul: "Życie po karierze", wpisy: w };
}
