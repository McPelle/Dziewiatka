// Zdarzenia z transferami małoletnich w akademii klubu gracza (RSTP FIFA art. 19 — zasady w maloletni.ts):
//  1) wyjazd z rodzicami (wyjątek „rodzice”) — rodzina emigruje do pracy, junior zostaje zarejestrowany w klubie za granicą;
//     ocena art. 19 z maloletni.ts, od 10 lat zgoda Izby ds. Statusu Zawodników FIFA; klub nie dostaje teraz pieniędzy —
//     rekompensata za wyszkolenie przysługuje dopiero przy pierwszym kontrakcie zawodowym (RSTP art. 20 i zał. 4);
//  2) strefa przygraniczna „50 + 50” — klub z miasta przy granicy: junior zza granicy chce trenować w akademii (mieszka
//     z rodzicami, zgoda obu federacji) albo junior z akademii przechodzi do klubu po drugiej stronie.
// Częstotliwość — MODEL (emigracja zarobkowa rodzin; w miastach granicznych dzieci z obu stron granicy w tych samych klubach).
import type { StanGry } from "../types";
import { Los } from "../generatorSwiata/los";
import { imieINazwisko } from "../odmiana";
import { zapiszTransfer } from "../rejestrTransferow";
import { MIASTA_PRZYGRANICZNE, notaMaloletniego, ocenaArt19, obywatelstwaZawodnika } from "./maloletni";
import { przepisyStan } from "./typy";

const KRAJE_EMIGRACJI: [string, string, string][] = [ // [kraj, „gdzie”, praca rodziców]
  ["Niemcy", "pod Dortmundem", "tata dostał pracę w firmie budowlanej"], ["Niemcy", "w Bawarii", "mama — opiekunka w domu opieki, tata — kierowca"],
  ["Holandia", "pod Rotterdamem", "rodzice pracują w centrum logistycznym"], ["Anglia", "w okolicach Birmingham", "tata — elektryk na kontrakcie"],
  ["Irlandia", "w Dublinie", "mama — pielęgniarka, tata — informatyk"], ["Norwegia", "pod Bergen", "tata — spawacz w stoczni"],
  ["Szkocja", "w Edynburgu", "rodzice prowadzą tam firmę remontową"], ["Belgia", "pod Antwerpią", "tata — operator dźwigu w porcie"],
  ["Szwecja", "pod Göteborgiem", "mama dostała posadę w szpitalu"], ["Islandia", "w Reykjavíku", "tata — praca w przetwórni ryb"],
];
const DOP_KRAJU: Record<string, string> = { Niemcy: "Niemiec", Holandia: "Holandii", Anglia: "Anglii", Irlandia: "Irlandii", Norwegia: "Norwegii", Szkocja: "Szkocji", Belgia: "Belgii", Szwecja: "Szwecji", Islandia: "Islandii", Czechy: "Czech", Słowacja: "Słowacji", Litwa: "Litwy", Ukraina: "Ukrainy" };

/** Po kolejce gracza: raz w sezonie (połowa rundy jesiennej i wiosennej) szansa na zdarzenie. */
export function maloletniPoKolejce(s: StanGry, r: number, n: number): string[] {
  const k = s.kluby[s.mojKlub]; if (!k || n < 6) return [];
  const st = przepisyStan(s); const m = (st.maloletni ??= {});
  const out: string[] = [];
  const pol = Math.floor(n / 2);
  // 1) wyjazd z rodzicami — w przerwie zimowej albo po sezonie szkolnym (połowa i koniec terminarza)
  if ((r === pol - 1 || r === n - 2) && m.rodzice !== s.sezon) {
    const los = new Los("maloletni-rodzice", s.sezon, r, k.id);
    const p = k.poziom <= 2 ? 0.14 : k.poziom <= 5 ? 0.18 : 0.22;
    // kariera zawodnika: o wyjeździe zawodnika gracza decyduje tylko gracz (jak chronieniZawodnicy w swiat.ts) — wcześniej
    // losowanie mogło wskazać jego samego, usuwało go ze świata, a strażnik kariery odtwarzał go z kopii
    const kzId = s.karieraZawodnika?.zawodnikId;
    const jun = (k.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && z.id !== kzId && z.wiek >= 9 && z.wiek <= 17);
    if (jun.length && los.szansa(p)) {
      m.rodzice = s.sezon;
      const z = los.z(jun); const [kraj, gdzie, praca] = los.z(KRAJE_EMIGRACJI);
      const o = ocenaArt19({ wiek: z.wiek, obywatelstwa: obywatelstwaZawodnika(z), krajZ: "Polska", krajDo: kraj, rodzicePrzeprowadzka: true });
      k.juniorzy = (k.juniorzy ?? []).filter((id) => id !== z.id);
      zapiszTransfer(s, z, k.nazwa, `wyjazd z rodzicami (${kraj})`, "rozwiazanie");
      if (s.kapitan === z.id) s.kapitan = null;
      delete s.zawodnicy[z.id];
      out.push(`✈️ Akademia: ${imieINazwisko(z)} (${z.wiek} l.) wyjeżdża z rodzicami do ${DOP_KRAJU[kraj] ?? kraj}, ${gdzie} — ${praca}. Będzie grał w tamtejszym klubie młodzieżowym.${notaMaloletniego(z, o) || " To przeprowadzka rodziny niezwiązana z piłką — taki transfer jest dozwolony."} Klub nie dostaje teraz pieniędzy; o rekompensatę za wyszkolenie upomni się, jeśli chłopak podpisze tam pierwszy kontrakt zawodowy przed 23. urodzinami.`);
    }
  }
  // 2) strefa przygraniczna „50 + 50”
  const gr = MIASTA_PRZYGRANICZNE[k.miasto];
  if (gr && r === 2 && m.strefa !== s.sezon) {
    const los = new Los("maloletni-strefa", s.sezon, k.id);
    if (los.szansa(0.35)) {
      m.strefa = s.sezon;
      const [kmGr, sasiad, miastoSas] = gr;
      const domGr = los.int(1, 20), klubGr = kmGr;
      const o = ocenaArt19({ wiek: 14, obywatelstwa: [sasiad], krajZ: sasiad, krajDo: "Polska", strefa: [domGr, klubGr, domGr + klubGr + los.int(0, 8)], zgodaObuFederacji: true });
      if (o.dozwolony) out.push(`🛂 Akademia: zgłosili się rodzice 14-latka z ${miastoSas} — chłopak mieszka ${domGr} km od granicy i chce trenować u Was (klub leży ${klubGr} km od granicy). To dozwolone dla dzieci ze strefy przygranicznej: dalej mieszka w domu, a zgodę wydają oba związki — PZPN i federacja ${DOP_KRAJU[sasiad] ?? sasiad} — oraz FIFA. Trener rocznika zaprasza go na testy.`);
    }
  }
  return out;
}
