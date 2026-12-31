// PK35: napięcie wokół sektora gości na derbach i meczach z kosą — jeden wpis z parkingu i jeden z trybuny. Same obserwacje: bez kar, szkód i nazw grup (zawsze „kibice” klubu).
// WZÓR: zasady przyjmowania grup kibiców gości (wmzpn.pl, 2025): wydzielony parking, dojście pod nadzorem służb, zabezpieczony sektor. MODEL: dobór zdań.
import type { Los } from "./los";
export interface DaneNapiecia { /** dopełniacz gospodarzy i gości */ D: string; G: string; ilu: number }
const PARKING = ["Autokary kibiców {G} stają na wydzielonym parkingu jeden za drugim", "Parking gości zapełnia się godzinę przed meczem", "Kolumna z kibicami {G} wjeżdża na parking pod eskortą", "Na parkingu gości stoją barierki i wozy służb", "Kibice {G} wysiadają na parkingu i ustawiają się w długą kolejkę"],
  PARKING_2 = ["do bramy prowadzi ich szpaler służb", "zza ogrodzenia słychać już gwizdy gospodarzy", "służby sprawdzają bagażniki i flagi", "do sektora wchodzą dziesiątkami, bramka po bramce", "ulica obok jest zamknięta dla ruchu", "pierwsze przyśpiewki lecą jeszcze przed bramą", "stewardzi pilnują, żeby nikt nie skręcił w stronę kas gospodarzy", "śmigłowiec krąży nad okolicą"];
const TRYBUNA = ["Między sektorem gości a trybuną {D} zostaje pusty pas krzesełek", "Najbliższe płotu rzędy obu stron stoją przez cały czas", "Służby zakładają kaski i podchodzą bliżej sektora gości", "Spiker prosi, żeby nie wspinać się na ogrodzenie", "Kibice {G} podchodzą do samego płotu"],
  TRYBUNA_2 = ["obie strony przekrzykują się bez przerwy", "stewardzi zagęszczają szereg", "delegat obserwuje sektor przez lornetkę", "gwizdy zagłuszają na chwilę spikera", "kamery monitoringu odwracają się w tę stronę", "po minucie robi się spokojniej", "nikt nie siada nawet w przerwie w grze"];
const zloz = (a: string[], b: string[], x: DaneNapiecia) => a.flatMap((p) => b.map((q) => `${p.replace("{D}", x.D).replace("{G}", x.G)} – ${q}.`));
/** Wpisy na mecz: [minuta, tekst]. `uzyte` — zdania z wcześniejszych meczów klubu gracza, nie wracają. */
export function napiecieMeczu(L: Los, x: DaneNapiecia, uzyte?: ReadonlySet<string>): [number, string][] {
  const wez = (z: string, l: string[]) => { const w = l.map((t) => `${z} ${t}`), n = w.filter((t) => !uzyte?.has(t)); return L.jeden(n.length ? n : w); };
  return [[0, wez("🅿️", zloz(PARKING, PARKING_2, x))], [L.int(8, 75), wez("👀", zloz(TRYBUNA, TRYBUNA_2, x))]];
}
export const ZDANIA_NAPIECIA = (x: DaneNapiecia): string[] => [...zloz(PARKING, PARKING_2, x), ...zloz(TRYBUNA, TRYBUNA_2, x)];
