// Kalendarz klubu na sezon (lipiec roku `sezon` → czerwiec roku `sezon+1`): walne zebranie (co 4 lata wyborcze),
// zgromadzenie wspólników w spółkach, jubileusz z PRAWDZIWEGO roku założenia (jeśli jest w danych gry — te same lata
// co rocznice w kronice świata), remont w przerwie, kontrola licencyjna (spójnie z procedurą licencyjną PZPN:
// wniosek zimą, decyzja Komisji wiosną — engine/licencjaKlubu.ts), konkurs ofert i rozliczenie dotacji gminy,
// wiosenny czyn społeczny i zakończenie sezonu. Deterministycznie z (klub, sezon).
import { haszDna } from "../dna";
import { wlascicielKlubu } from "../generatorFinansow";
import { rokZalozeniaKlubu } from "../generatorSwiata/fakty";
import { nazwaRocznicy } from "../generatorSwiata/fakty";
import { Los } from "../generatorSwiata/los";
import { minPojemnoscLicencji, pojemnoscMeczowa } from "../licencjaKlubu";
import type { StanGry } from "../types";
import { szczebelZycia } from "./ludzie";
import { stowarzyszenieKlubu, ustrojKlubu } from "./ustroj";
import type { KodWydarzenia, WydarzenieKlubu } from "./typy";
import { odm } from "../losuj";

const iso = (r: number, m: number, d: number) => `${r}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
export const MIESIACE_D = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
export const dataSlownie = (d: string) => { const [r, m, dd] = d.split("-").map(Number); return `${dd} ${MIESIACE_D[m - 1]} ${r}`; };
export const nrIso = (d: string) => { const [r, m, dd] = d.split("-").map(Number); return Math.round(Date.UTC(r, m - 1, dd) / 86400000); };

/** Czy klub działa jak stowarzyszenie (walne zebranie członków, wybory zarządu co 4 lata). */
export function stowarzyszenie(poziom: number, wl: string, klubId = ""): boolean { return stowarzyszenieKlubu(poziom, wl, klubId); }

/** Czy w danym roku przypada walne sprawozdawczo-wyborcze (kadencja 4 lata, przesunięta per klub). */
export function rokWyborczy(klubId: string, rok: number): boolean { return (rok + (haszDna(`kadencja:${klubId}`) % 4)) % 4 === 0; }

const _cache = new WeakMap<object, Map<string, WydarzenieKlubu[]>>();

export function kalendarzKlubu(s: StanGry, klubId: string, sezon = s.sezon): WydarzenieKlubu[] {
  const k = s.kluby[klubId]; if (!k) return [];
  const klucz = `${klubId}|${sezon}|${k.poziom}|${k.wlasciciel ?? ""}`;
  let m = _cache.get(s); if (!m) { m = new Map(); _cache.set(s, m); }
  const z = m.get(klucz); if (z) return z;
  const out = zbuduj(s, klubId, sezon);
  if (m.size > 200) m.clear();
  m.set(klucz, out);
  return out;
}

function zbuduj(s: StanGry, klubId: string, sezon: number): WydarzenieKlubu[] {
  const k = s.kluby[klubId];
  const los = new Los("zycie-kal", klubId, sezon);
  const sz = szczebelZycia(k.poziom);
  const wl = wlascicielKlubu(k);
  const R = sezon, R1 = sezon + 1;
  const out: WydarzenieKlubu[] = [];
  const dodaj = (kod: KodWydarzenia, data: string, tytul: string, opis: string, ikona: string, waga: 1 | 2 | 3 = 2) => out.push({ kod, nr: out.length, data, tytul, opis, ikona, waga });

  // ——— walne zebranie / zgromadzenie ———
  if (stowarzyszenie(k.poziom, wl, klubId)) {
    const wybory = rokWyborczy(klubId, R1);
    const d = iso(R1, los.int(3, 5), los.int(3, 26));
    dodaj(wybory ? "wybory" : "walne", d, wybory ? "Walne zebranie sprawozdawczo-wyborcze" : "Walne zebranie sprawozdawcze",
      wybory ? "Członkowie stowarzyszenia oceniają mijającą kadencję, udzielają (albo nie) absolutorium i wybierają nowy zarząd na 4 lata." : "Sprawozdanie zarządu i skarbnika za miniony rok, plan na kolejny sezon, wolne wnioski członków.", wybory ? "osoby" : "schowek", wybory ? 3 : 2);
  } else {
    const u = ustrojKlubu(s, klubId);
    const akcje = u?.organWlascicielski === "walne zgromadzenie akcjonariuszy";
    dodaj("zgromadzenie", iso(R1, 6, los.int(10, 28)), akcje ? "Zwyczajne walne zgromadzenie akcjonariuszy" : "Zwyczajne zgromadzenie wspólników",
      (u?.forma === "spolkaMiejska" ? `Jedynym ${akcje ? "akcjonariuszem" : "wspólnikiem"} jest miasto — w jego imieniu ${u.gmina.wlodarz}. ` : "") + "Zatwierdzenie sprawozdania finansowego za ubiegły rok, absolutorium dla zarządu, decyzje o kapitale na kolejny sezon.", "teczka", 2);
  }
  // ——— jubileusz z prawdziwego roku założenia (lata liczone jak rocznice w kronice świata: sezon − rok) ———
  const rok = rokZalozeniaKlubu(k, sezon);
  if (rok) {
    const lat = R - rok;
    if (lat > 0 && lat % 5 === 0) {
      const wielki = lat % 25 === 0 || lat % 10 === 0;
      dodaj("jubileusz", iso(R, los.int(8, 10), los.int(2, 27)), `Jubileusz ${nazwaRocznicy(lat)} klubu (zał. ${rok})`,
        wielki ? `Okrągła rocznica: ${odm(lat, "rok", "lata", "lat")} od założenia w ${rok} roku. Gala, mecz z udziałem legend, okolicznościowy herb na koszulkach.` : `${odm(lat, "rok", "lata", "lat")} od założenia w ${rok} roku — skromniejsze obchody, wspomnienia najstarszych członków.`, "medal", wielki ? 3 : 2);
    }
  }
  // ——— kontrola licencyjna (spójnie z licencjaKlubu.ts) ———
  if (k.poziom >= 2 && k.poziom <= 4) {
    const cel = k.poziom - 1, min = minPojemnoscLicencji(cel), ma = pojemnoscMeczowa(s, k);
    dodaj("kontrolaLicencyjna", iso(R1, los.int(2, 3), los.int(4, 25)), "Wizytacja obiektu — procedura licencyjna PZPN",
      `Przedstawiciel Komisji ds. Licencji Klubowych ogląda stadion przed decyzją w sprawie licencji (także na wyższy szczebel: wymóg ${min.toLocaleString("pl-PL")} miejsc siedzących, klub ma ${ma.toLocaleString("pl-PL")}).`, "tarcza", 2);
  } else if (k.poziom === 1) {
    dodaj("audyt", iso(R1, 3, los.int(2, 20)), "Audyt kryteriów finansowych licencji", "Biegli i Komisja ds. Licencji Klubowych sprawdzają sprawozdanie finansowe i brak zaległości wobec zawodników, pracowników i innych klubów.", "dokument", 2);
  } else {
    dodaj("kontrolaLicencyjna", iso(R1, 3, los.int(1, 20)), "Przegląd obiektu przed rundą wiosenną (ZPN)",
      "Przedstawiciele wojewódzkiego ZPN sprawdzają boisko: wymiary, ogrodzenie płyty, piłkochwyty, szatnie i zaplecze sanitarne — protokół dopuszczenia do rozgrywek.", "tarcza", 1);
  }
  // ——— dotacje gminy (konkurs ofert na wspieranie sportu) ———
  if (sz !== "elita") {
    dodaj("dotacjaRozliczenie", iso(R, 12, los.int(8, 20)), "Rozliczenie dotacji z gminy", "Sprawozdanie z realizacji zadania publicznego: faktury, listy obecności, dokumentacja zdjęciowa.", "dokument", 1);
    dodaj("dotacjaKonkurs", iso(R1, 1, los.int(12, 28)), "Konkurs ofert na wspieranie sportu", "Gmina ogłosiła otwarty konkurs ofert — trzeba złożyć wniosek z kosztorysem i harmonogramem.", "dokument", 2);
    dodaj("dotacjaWynik", iso(R1, 3, los.int(8, 28)), "Wyniki konkursu ofert", "Komisja konkursowa przyznała dotacje klubom sportowym.", "monety", 1);
  }
  // ——— remont w przerwie ———
  if (los.szansa(sz === "elita" ? 0.35 : 0.55)) {
    const zima = los.szansa(0.5);
    dodaj("remont", zima ? iso(R1, 1, los.int(5, 20)) : iso(R1, 6, los.int(12, 26)), zima ? "Remont w przerwie zimowej" : "Remont po sezonie",
      "Przerwa w rozgrywkach to jedyny czas na prace na obiekcie.", "zebatka", 2);
  }
  // ——— czyn społeczny (niższe ligi) i zakończenie sezonu ———
  if (sz === "gminny" || sz === "regionalny" || sz === "trzecia") dodaj("czynSpoleczny", iso(R1, 3, los.int(14, 31)), "Wiosenne porządki na obiekcie", "Członkowie, zawodnicy i rodzice juniorów sprzątają obiekt przed rundą.", "dom", 1);
  dodaj("zakonczenieSezonu", iso(R1, 6, los.int(14, 29)), sz === "elita" || sz === "centralny" ? "Podsumowanie sezonu z kibicami i partnerami" : "Zakończenie sezonu — grill i nagrody", "Podziękowania dla zawodników, sponsorów i ludzi klubu.", "puchar", 1);
  return out.sort((a, b) => a.data.localeCompare(b.data));
}

/** Najbliższe wydarzenia (od numeru dnia `nr`) — do UI. */
export function nadchodzace(s: StanGry, klubId: string, nr: number, ile = 4): WydarzenieKlubu[] {
  const all = [...kalendarzKlubu(s, klubId, s.sezon), ...kalendarzKlubu(s, klubId, s.sezon + 1)];
  return all.filter((w) => nrIso(w.data) >= nr).slice(0, ile);
}
