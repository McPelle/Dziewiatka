// Zachowanie tłumu: głośność i nastrój trybun wg wyniku i minuty, derbów/kosy/zgody, frekwencji (wypełnienie
// stadionu), pogody, siły sceny kibicowskiej i stawki. Wynik to liczby (dla silnika/3D) i opis (dla relacji).
import type { Klub, StanGry } from "../types";
import { Los } from "./los";
import { relacjaMeczu } from "./relacje";
import { czysc } from "./tekst";
import { silaSceny } from "./tozsamosc";
import type { Atmosfera, RelacjaMeczu } from "./typy";

export interface StanTrybun { widzowie: number; wynik?: number /* bramki gosp. − gości */; min?: number; pogoda?: string; relacja?: RelacjaMeczu; stawka?: number /* 0–1 */; seria?: number /* forma: + wygrane, − porażki */ }

export function atmosferaMeczu(s: StanGry, kd: Klub, kg: Klub, st: StanTrybun): Atmosfera {
  const L = new Los(`atm:${kd.id}:${kg.id}:${s.sezon}:${s.kolejka}:${st.min ?? 0}:${st.wynik ?? 0}`);
  const rel = st.relacja ?? relacjaMeczu(s, kd, kg);
  const wyp = Math.max(0, Math.min(1, st.widzowie / Math.max(1, kd.pojemnosc)));
  const sila = silaSceny(s, kd), w = st.wynik ?? 0, min = st.min ?? 0;
  const czynniki: string[] = [];
  let g = 25 + sila * 30 + wyp * 25; czynniki.push(`scena ${Math.round(sila * 100)}%`, `wypełnienie ${Math.round(wyp * 100)}%`);
  if (rel.typ === "derby" || rel.typ === "kosa") { g += 18 * rel.napiecie; czynniki.push(rel.typ === "kosa" ? "kosa" : "derby"); }
  if (rel.typ === "zgoda") { g += 10; czynniki.push("mecz przyjaźni — wspólny doping"); }
  const pog = st.pogoda;
  if (pog === "deszcz" || pog === "sztorm") { g -= 6; czynniki.push("deszcz"); } else if (pog === "snieg" || pog === "mroz") { g -= 4; czynniki.push("mróz/śnieg"); } else if (pog === "upal") { g -= 3; czynniki.push("upał"); } else if (pog === "slonce") g += 2;
  if (st.widzowie < 60) { g -= 12; czynniki.push("garstka widzów"); }
  // wynik i czas
  let nastroj: Atmosfera["nastroj"];
  if (rel.typ === "zgoda" && Math.abs(w) <= 1) nastroj = "przyjazn";
  else if (w >= 3) { nastroj = "euforia"; g += 15; }
  else if (w > 0) { nastroj = min > 80 ? "nerwy" : "wsparcie"; g += min > 80 ? 12 : 8; }
  else if (w === 0) { nastroj = min > 75 ? "nerwy" : min < 3 && (((rel.typ === "derby" || rel.typ === "kosa") && wyp > 0.5) || wyp > 0.9) ? "swieto" : sila < 0.12 ? "piknik" : "wsparcie"; if (min > 75) g += 6; }
  else if (w >= -1) { nastroj = min > 70 ? "zniecierpliwienie" : "wsparcie"; g += min > 70 ? 4 : 0; }
  else if (w >= -2) { nastroj = "gwizdy"; g -= 6; }
  else { nastroj = sila > 0.3 && (st.seria ?? 0) <= -3 ? "protest" : wyp < 0.3 ? "cisza" : "gwizdy"; g -= 12; }
  if (st.stawka) { g += st.stawka * 10; czynniki.push(`stawka ${Math.round(st.stawka * 100)}%`); }
  const glosnosc = Math.round(Math.max(3, Math.min(100, g + L.zakres(-4, 4))));
  const atut = Math.max(-0.1, Math.min(0.1, ((glosnosc - 45) / 550) * (nastroj === "gwizdy" || nastroj === "protest" ? -1 : 1)));
  return { glosnosc, nastroj, wypelnienie: wyp, napiecie: rel.napiecie, atutDopingu: Math.round(atut * 1000) / 1000, czynniki, opis: opisAtmosfery(L, kd, st.widzowie, wyp, nastroj, glosnosc, pog, rel, sila) };
}

function opisAtmosfery(L: Los, k: Klub, widzowie: number, wyp: number, n: Atmosfera["nastroj"], g: number, pog: string | undefined, rel: RelacjaMeczu, sila0: number): string {
  const sila = widzowie < 100 ? Math.min(sila0, 0.1) : sila0; // garstka widzów = bez młyna
  const frek = widzowie < 40 ? L.jeden(["Na trybunach garstka ludzi — słychać każde słowo trenera.", "Kilkadziesiąt osób przy barierce: rodzina, znajomi, paru emerytów z ławki pod wiatą.", "Pustawo — kibice znają się z imienia."])
    : wyp > 0.95 ? L.jeden(["Komplet! Bilety rozeszły się na kilka dni przed meczem.", "Stadion wypełniony po brzegi — nie ma gdzie szpilki wcisnąć.", `Komplet widzów (${widzowie.toLocaleString("pl")}).`])
    : wyp > 0.7 ? L.jeden([`Bardzo dobra frekwencja: ${widzowie.toLocaleString("pl")} widzów.`, "Trybuny wypełnione w trzech czwartych.", "Ludzi sporo — kolejki do kas jeszcze kwadrans przed gwizdkiem."])
    : wyp > 0.35 ? L.jeden([`Na trybunach ${widzowie.toLocaleString("pl")} widzów.`, "Frekwencja przyzwoita, choć wolnych krzesełek nie brakuje.", "Połowa stadionu zajęta — młyn pełny, reszta luźno."])
    : L.jeden([`Tylko ${widzowie.toLocaleString("pl")} widzów — sporo pustych miejsc.`, "Frekwencja słaba, puste sektory straszą.", "Pustawo — część kibiców bojkotuje ceny biletów."]);
  const mlyn = sila < 0.15 ? "przy barierce" : "w młynie";
  const pogT = pog === "deszcz" ? L.jeden([`Leje — ${mlyn} peleryny przeciwdeszczowe w barwach, reszta chowa się pod daszkiem.`, sila < 0.15 ? "Deszcz nie odpuszcza, ale kibice przy barierce stoją pod parasolami i nie odpuszczają." : "Deszcz nie odpuszcza, ale młyn stoi bez kurtek i śpiewa."])
    : pog === "snieg" ? L.jeden(["Pada śnieg — trybuny przysypane na biało, kibice w czapkach i szalikach po same oczy.", "Śnieżyca: gospodarze odśnieżali sektory przed meczem."])
    : pog === "mroz" ? L.jeden(["Mróz trzyma — z termosów paruje herbata, z gardeł para.", "Zimno jak w psiarni, kibice podskakują, żeby się rozgrzać."])
    : pog === "upal" ? L.jeden([`Upał — ${mlyn} koszulki w dłoniach, ktoś rozdaje wodę.`, "Skwar, więc kibice szukają cienia pod dachem trybuny."])
    : pog === "wiatr" || pog === "sztorm" ? L.jeden(["Wieje tak, że flagi na płocie trzeba było dowiązać drugi raz.", "Wiatr szarpie flagami — kibice trzymają je z całych sił."])
    : pog === "mgla" ? sila < 0.15 ? "Mgła — z ławki rezerwowych ledwo widać drugą bramkę." : "Mgła — z drugiego końca stadionu widać tylko zarys młyna, ale słychać go doskonale." : "";
  const relT = rel.typ === "zgoda" ? L.jeden(["Mecz przyjaźni: szaliki obu klubów na jednej trybunie, wspólne przyśpiewki.", "Zgoda — obie strony witają się brawami, flagi wiszą obok siebie."])
    : rel.typ === "uklad" ? "Układ kibicowski — bez wrogości, kibice bili sobie brawo na powitanie."
    : rel.typ === "kosa" ? L.jeden(["Mecz podwyższonego ryzyka — między sektorami kordon stewardów i policji.", "Atmosfera gęsta: na trybunach więcej służb niż zwykle, kibice gości w klatce pod obserwacją kamer."])
    : rel.typ === "derby" ? L.jeden(["Derby! Miasto żyło tym meczem od tygodnia.", "Derbowa gorączka — w młynie pełna mobilizacja."]) : "";
  const nT: Record<Atmosfera["nastroj"], string[]> = {
    swieto: sila < 0.15 ? ["Pół okolicy na meczu — atmosfera święta.", "Ludzie przyszli jak na festyn — głośno i wesoło."] : ["Atmosfera święta — trybuny gotowe na wielki mecz.", "Od pierwszej minuty doping na dwie trybuny."],
    euforia: ["Na trybunach euforia — śpiewa cały stadion, nie tylko młyn.", "Kibice bawią się na całego, „ole” przy każdym podaniu."],
    wsparcie: sila < 0.15 ? ["Kibice dopingują po swojemu — oklaski i pojedyncze okrzyki.", "Doping skromny, ale szczery."] : ["Doping równy i głośny, młyn prowadzi resztę stadionu.", "Trybuny niosą drużynę."],
    nerwy: ["Nerwówka — co chwilę ktoś zerka na zegar.", "Kibice obgryzają paznokcie, doping przechodzi w nerwowe okrzyki."],
    zniecierpliwienie: ["Zniecierpliwienie — coraz więcej pretensji po nieudanych podaniach.", "Kibice tracą cierpliwość, słychać pierwsze pomruki."],
    gwizdy: ["Gwizdy po każdej stracie piłki.", "Trybuny gwiżdżą — drużyna nie dostaje dziś kredytu zaufania."],
    protest: ["Protest: kibice milkną i odwracają się plecami do boiska.", "Kibice zwijają flagi — czytelny sygnał dla zawodników i zarządu."],
    cisza: ["Cisza — słychać tylko piłkarzy i sędziego.", "Trybuny zamilkły."],
    piknik: ["Piknikowo: kiełbaska z grilla, dzieciaki przy płocie, ktoś komentuje każdą akcję.", "Spokojna, rodzinna atmosfera — kibice bardziej rozmawiają, niż śpiewają."],
    przyjazn: ["Doping na zmianę dla obu drużyn.", "Obie grupy śpiewają razem."],
  };
  const glT = g >= 85 ? " Ogłuszająco." : g <= 15 ? " Prawie nic nie słychać." : "";
  return czysc([frek, pogT, relT, L.jeden(nT[n]) + glT, sila < 0.1 && widzowie < 100 ? L.jeden(["Na ławce pod wiatą stali bywalcy z komentarzem do każdej akcji.", ""]) : ""].filter(Boolean).join(" "));
}
