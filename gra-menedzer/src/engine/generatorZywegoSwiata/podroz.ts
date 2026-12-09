// Wyjazdy na mecze: środek transportu wg szczebla, czas jazdy, zbiórka, nocleg, koszt i zmęczenie.
//  • Ekstraklasa / 1. Liga — autokar klubowy; daleko (> 330 km) wyjazd dzień wcześniej i hotel (koszt liczy sezon.ts).
//  • 2. Liga / III liga — wynajęty autokar; > 300 km nocleg przed meczem (hotel ~ 160 zł/os.).
//  • IV liga / okręgówka — bus 20-osobowy albo dwa busy 9-osobowe.
//  • klasy A–C — busy 9-osobowe albo prywatne samochody zawodników (zwrot za paliwo), zbiórka pod stadionem.
// Amatorzy jadą w dniu meczu: długa jazda i przygody po drodze (korek, objazd, awaria) kosztują siły przed meczem.
// Deterministyczne z (sezon, kolejka, klub) — ten sam wyjazd po wczytaniu gry.
import { odlegloscDrogowa } from "../../data/miasta";
import { narzKlubu, zKlubem } from "../odmiana";
import type { StanGry } from "../types";
import { czy, hasz, hhmm, losZ, wez, zakres } from "./los";

export interface PlanWyjazdu {
  km: number;
  czasMin: number;           // jazda w jedną stronę (z postojem)
  srodek: string;            // „bus 20-osobowy”, „wynajęty autokar”, …
  nocleg: boolean;
  zbiorka: string;           // godzina zbiórki (dzień meczu albo dzień wcześniej przy noclegu)
  miejsceZbiorki: string;
  koszt: number;             // zł (tam i z powrotem; z noclegiem) — 0 dla Ekstraklasy/1. Ligi (liczone w sezon.ts)
  zmeczenie: number;         // punkty kondycji zabrane wyjściowej jedenastce PRZED meczem
  przygoda?: string;         // korek, awaria, objazd…
  tekst: string;             // komunikat do skrzynki
}

/** Koszt transportu niższych lig (tam i z powrotem): zł/km wg szczebla — bus, kierowca, paliwo, opłaty drogowe.
 *  Łatka 1.4: klasa A i niżej — dwa busy 9-osobowe zwykle użyczone (gmina, OSP, sponsor) i prowadzone przez działaczy:
 *  klub płaci paliwo i drobny ryczałt (~1,75 zł/km za busa), a nie stawkę przewoźnika (jak w planie AI „Dojazdy na mecze”). */
export function kosztBusa(poziom: number, km: number): number {
  const stawka = poziom <= 4 ? 9 : poziom <= 6 ? 6 : poziom <= 7 ? 4.5 : 3.5;
  return Math.round(km * 2 * stawka / 10) * 10;
}

const MIEJSCA = ["pod stadionem", "pod klubem", "na parkingu przy stadionie", "pod szkołą", "pod remizą", "przy kościele", "na rynku", "przy stacji paliw na wylotówce"];

/** Plan wyjazdu drużyny `goscId` (domyślnie klub gracza) do gospodarza `domId`; `godzMeczu` — „HH:MM”. */
export function planWyjazdu(s: StanGry, domId: string, godzMeczu = "15:00", goscId = s.mojKlub): PlanWyjazdu | null {
  const ja = s.kluby[goscId], dom = s.kluby[domId];
  if (!ja || !dom || domId === goscId) return null;
  const km = odlegloscDrogowa(ja.miasto, dom.miasto, ja.woj, dom.woj);
  if (!km || km < 3) return null;
  const p = ja.poziom;
  const r = losZ(hasz(`wyjazd:${s.sezon}:${s.kolejka}:${goscId}:${domId}`));
  const nawyk = losZ(hasz(`wyjazdKlubu:${goscId}`))();
  // średnia prędkość: dalej = więcej dróg szybkich; lokalnie — powiatowe i przez wsie
  const v = km > 200 ? 78 : km > 80 ? 66 : 52;
  const postoj = km > 250 ? 30 : km > 120 ? 15 : 0;
  const czasMin = Math.round(km / v * 60 + postoj);
  let srodek: string, nocleg = false, koszt = 0, miejsce: string;
  if (p <= 2) { srodek = "autokar klubowy"; nocleg = km > 330; miejsce = "pod stadionem"; }
  else if (p <= 4) { srodek = km > 60 || nawyk < 0.6 ? "wynajęty autokar" : "bus 20-osobowy"; nocleg = km > 300; miejsce = "pod stadionem"; koszt = kosztBusa(p, km) + (nocleg ? 20 * 160 : 0); }
  else if (p <= 6) { srodek = nawyk < 0.55 ? "bus 20-osobowy" : "dwa busy 9-osobowe"; miejsce = wez(losZ(hasz(`miejsce:${goscId}`)), MIEJSCA.slice(0, 4)); koszt = kosztBusa(p, km); }
  else {
    const auta = km < 45 && nawyk < 0.5;
    srodek = auta ? "prywatne samochody zawodników" : "busy 9-osobowe";
    miejsce = wez(losZ(hasz(`miejsce:${goscId}`)), MIEJSCA);
    koszt = auta ? Math.round(km * 2 * 4 * 0.9 / 10) * 10 : kosztBusa(p, km); // 4 auta, zwrot ~0,90 zł/km
  }
  // zbiórka: zawodowcy 90 min przed meczem na stadionie, amatorzy ok. 60–75 min (przebranie, rozgrzewka)
  const przyjazd = p <= 4 ? 90 : 70;
  const startMin = Number(godzMeczu.slice(0, 2)) * 60 + Number(godzMeczu.slice(3, 5));
  const zbiorkaMin0 = nocleg ? 11 * 60 + zakres(losZ(hasz(`nocleg:${goscId}:${s.kolejka}`)), 0, 6) * 30 : startMin - przyjazd - czasMin - (p >= 5 ? 15 : 0);
  const zbiorkaMin = Math.floor(zbiorkaMin0 / 15) * 15; // zbiórki umawia się na pełne kwadranse
  // zmęczenie: amatorzy jadą w dniu meczu (po pracy/nocce), długa jazda „siedzi w nogach”
  let zmeczenie = nocleg || p <= 2 ? 0 : Math.max(0, Math.round((czasMin - 90) / 45));
  let przygoda: string | undefined;
  const pPrzygody = p <= 2 ? 0.03 : km > 120 ? 0.14 : 0.07;
  if (czy(r, pPrzygody)) {
    przygoda = wez(r, p >= 7
      ? ["jedno auto złapało gumę — dojechało na kwadrans przed meczem", "bramkarz zapomniał rękawic, trzeba było wracać", "korek przez roboty drogowe na krajówce", "zamknięty przejazd kolejowy, pociąg towarowy bez końca", "kierowca pomylił wioski i pojechał do sąsiedniej gminy"]
      : ["korek na obwodnicy — rozgrzewka w biegu", "awaria busa, zastępczy przyjechał po godzinie", "objazd przez remont mostu", "wypadek na trasie, stanie w korku", "zamknięty przejazd kolejowy"]);
    zmeczenie += zakres(r, 2, 4);
  }
  zmeczenie = Math.min(8, zmeczenie);
  const zl = (n: number) => `${n.toLocaleString("pl")} zł`;
  const czasTxt = czasMin >= 60 ? `${Math.floor(czasMin / 60)} h ${czasMin % 60} min` : `${czasMin} min`;
  const tekst = `🚌 Wyjazd na mecz ${zKlubem(dom.nazwa)} (${dom.miasto}, ${km} km, ok. ${czasTxt} jazdy): ${srodek}` +
    (nocleg ? `, wyjazd dzień wcześniej o ${hhmm(zbiorkaMin)} i nocleg w hotelu` : `, zbiórka o ${hhmm(zbiorkaMin)} ${miejsce}`) +
    (koszt ? ` — koszt ${zl(koszt)}.` : ".") +
    (przygoda ? ` Po drodze: ${przygoda}.` : "") +
    (zmeczenie >= 3 ? ` Zawodnicy wysiedli ${/auta|samochody/.test(srodek) ? "z aut" : /autokar/.test(srodek) ? "z autokaru" : "z busa"} zmęczeni podróżą.` : "");
  return { km, czasMin, srodek, nocleg, zbiorka: hhmm(zbiorkaMin), miejsceZbiorki: miejsce, koszt, zmeczenie, przygoda, tekst };
}
