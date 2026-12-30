// 2.1.12 (jeden organizm — zawodnicy, sztab, sędziowie): ubiór SĘDZIEGO (główny, asystent związkowy, techniczny) z TEGO SAMEGO
// generatora co zawodnicy (ubiorZawodnika: nawyk z DNA + pogoda) i z tych samych zasad nóg (kompletMeczowy/getry: krój getra
// z WYSOKOSC_GETRA, ochraniacz cały pod getrem, jeden pas pod ochraniaczem — zakresOchraniacza/pozycjeOpasek). Różnice wyłącznie
// z Postanowień PZPN dla sędziów (pkt 37) i przepisów UEFA dla zespołów sędziowskich:
//   • cały zespół ta sama długość rękawa (decyduje główny); termo tylko pod krótkim, w kolorze rękawa; lajkry w kolorze spodenek,
//     wyłącznie długie (do kostki) — w chłodzie;
//   • getry klasyczne ze stopą (bez cięcia i skarpet antypoślizgowych), nigdy zrolowane — do kolana albo nad kolano (nawyk);
//   • 2.2.0: getr gładki — bez ochraniaczy i opasek na nich (IFAB, Przepis 5: wyposażenie sędziego to gwizdek, zegarek, kartki i notatnik; ochraniacze
//     z Przepisu 4 dotyczą zawodników); dane nóg zostają wspólne z zawodnikiem, model ich u sędziego nie rysuje;
//   • marka termo, lajkr i rękawiczek = partner techniczny kolegium (KompletSedziego.producent — umowa organu), jak u klubu;
//   • buty: ciemna para przypisana OSOBIE sędziego (generatorKorkow.butySedziego — rejestr globalny „sedzia”).
// Korzystają: ui/ubior3d.opcjeSedziego3d + warstwyPoUtworzeniu (Mecz3D, rozgrzewka sędziów), testy przeglądu strojów (S01–S08).
import { ubiorZawodnika, type OsobaUbioru, type StrojUbioru, type Ubior, type WarunkiUbioru } from "./index";
import { nogiZawodnika, wariantGetrow } from "../kompletMeczowy/getry";
import { butySedziego } from "../generatorKorkow";
import { kolorKontrastowy } from "./rekawiczki";

/** Ubiór sędziego na mecz. `st` — strój kompletu sędziowskiego z `producent` = partner kolegium; `zespol` — sędzia główny (długość
 *  rękawa całego zespołu). */
export function ubiorSedziego(o: OsobaUbioru, w: WarunkiUbioru, st: StrojUbioru, zespol?: OsobaUbioru): Ubior {
  const ub = ubiorZawodnika(o, w, st, "pole");
  const glowny = zespol && zespol.id !== o.id ? ubiorZawodnika(zespol, w, st, "pole") : ub;
  const dlugi = glowny.koszulka.rekaw === "dlugi";
  ub.koszulka = { ...ub.koszulka, rekaw: dlugi ? "dlugi" : "krotki" };
  if (dlugi) ub.termo = null;
  const P = st.producent;
  if (ub.termo && P) ub.termo = { ...ub.termo, marka: P };
  // lajkry sędziego wyłącznie długie (do kostki, pkt 37): tam, gdzie zawodnik w tej pogodzie wkłada dłuższe niż krótkie; krótkie
  // (kończące się z nogawką) sędziemu niepotrzebne — w cieple bez lajkr
  ub.lajkry = ub.lajkry && ub.lajkry.dlugosc !== "krotkie" ? { ...ub.lajkry, dlugosc: "lydka", marka: P ?? ub.lajkry.marka } : null;
  // rękawiczki zimowe: czarne (przy czarnym rękawie — białe), marka partnera kolegium
  if (ub.rekawiczki) ub.rekawiczki = { kolor: kolorKontrastowy([], [ub.koszulka.kolorRekawa, ub.termo?.kolor ?? ""]), bramkarskie: false, marka: P ?? ub.rekawiczki.marka };
  ub.czapka = null; ub.opaskaRamie = null; ub.bandaz = null; ub.tejpy = null; ub.tejpyWidoczne = false; ub.wierzch = null; ub.akcesoria = [];
  // nogi: ten sam silnik co zawodnik; sędzia nie roluje getra (zrolowany → do kolana)
  const g = wariantGetrow(o.id, o.dna, { temp: w.temp }, false, o.wiek);
  const nogi = nogiZawodnika(o, { temp: w.temp, opad: w.opad, nawierzchnia: w.nawierzchnia, poziom: w.poziom, organizator: w.organizator }, st.getry, false, st.getryDol, g.wariant === "zrolowane" ? "doKolana" : g.wariant);
  const dol = st.getryDol ?? st.getry;
  const b = butySedziego({ id: o.dna != null ? `sedzia-dna-${o.dna}` : o.id, dna: o.dna });
  // 2.1.14: skarpety (i frotki/opaska) sędziego idą za marką JEGO butów (osobista umowa), nie partnera kolegium
  nogi.skarpety = { styl: "klasyczne", kolor: dol, wlasny: dol, tasma: false, przepisKoloru: true, opis: "klasyczne getry sędziowskie ze stopą", marka: b.marka };
  nogi.buty = { ...nogi.buty, kolor: b.kolor, akcent: b.akcent, wzor: b.wzor, marka: b.marka, model: b.model, opis: `${b.marka} ${b.model}` };
  ub.nogi = nogi; ub.sedzia = true;
  ub.getry = { kolor: st.getry, bezStopy: false, tasma: null };
  ub.skarpety = { ...ub.skarpety, kolor: dol, widoczne: false, styl: "klasyczne", wlasny: dol, tasma: false, marka: b.marka };
  ub.uwagi = [...ub.uwagi.filter((x) => !/czapka|bramkarz/.test(x)), "strój sędziego wg Postanowień PZPN (pkt 37)"];
  return ub;
}
