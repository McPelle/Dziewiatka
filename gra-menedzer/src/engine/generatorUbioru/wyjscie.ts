// Łatka 1.19 C — dresy i kurtki przy wyjściu z tunelu, zdejmowane przy hymnie. Czysta logika (kto, w czym, kiedy zdejmuje);
// Mecz3D zakłada i zdejmuje wierzch wg tej decyzji. Wspólne dla kariery menedżera, kariery zawodnika i kadr (ten sam mecz 3D).
//
// Realia (bez źródeł w grze):
//  • mecze reprezentacji: drużyny wychodzą w bluzach „hymnowych” (zapinanych, w barwach kadry) i zdejmują je po hymnach,
//    przed zdjęciem drużynowym — kierownik sprzętu zbiera je przy linii;
//  • puchary europejskie: w chłodzie część drużyn wychodzi w bluzach przedmeczowych i zdejmuje je przy hymnie rozgrywek;
//  • ligi krajowe: bez hymnu; w mrozie część zawodników wychodzi w kurtkach i oddaje je przy linii, przy powitaniu.
// Zawodnik gra zawsze bez wierzchu (Przepis 4) — wierzch znika najpóźniej przed losowaniem stron.
import { h32 } from "./wspolne";
import { kolorWierzchu, producentOdziezy, temperaturaOdczuwalna, type StrojUbioru, type WarunkiUbioru, type Wierzch } from "./index";

export type MomentZdjecia = "poHymnie" | "przyPowitaniu";
export interface WyjscieDruzyny {
  /** wierzch drużyny przy wyjściu (null — wychodzą w samych koszulkach meczowych) */ wierzch: Wierzch | null;
  /** kto: cała drużyna (bluzy hymnowe) albo tylko część (kurtki w mrozie) */ kto: "wszyscy" | "czesc";
  zdejmuja: MomentZdjecia;
}
const u = (k: string) => (h32(k) % 10000) / 10000;

/** Decyzja dla drużyny. `hymn` — czy w ceremonii jest hymn (rozgrywek albo narodowe: plan oprawy stadionu). */
export function wyjscieDruzyny(o: { klubId: string; klucz: string; kadra?: boolean; hymn: boolean }, w: WarunkiUbioru, st: StrojUbioru): WyjscieDruzyny {
  const T = temperaturaOdczuwalna(w), k = kolorWierzchu(st);
  const bluza = (rodzaj: Wierzch["rodzaj"]): Wierzch => ({ rodzaj, kolor: k.kolor, dodatek: k.dodatek, herb: true, dlugi: false, rekaw: "dlugi", marka: producentOdziezy(st) }); // 2.11.1: marka aktualnego producenta z umowy
  const x = u(`wyjscie|${o.klubId}|${o.klucz}`);
  if (o.kadra && w.temp < 30) return { wierzch: bluza("bluza"), kto: x < 0.85 ? "wszyscy" : "czesc", zdejmuja: o.hymn ? "poHymnie" : "przyPowitaniu" };
  if (o.hymn && w.organizator === "UEFA" && T < 10 && x < 0.6) return { wierzch: bluza(T < 3 ? "kurtka" : "bluza"), kto: "wszyscy", zdejmuja: "poHymnie" };
  if (T < 3 && x < 0.7) return { wierzch: bluza("kurtka"), kto: "czesc", zdejmuja: o.hymn ? "poHymnie" : "przyPowitaniu" };
  return { wierzch: null, kto: "wszyscy", zdejmuja: o.hymn ? "poHymnie" : "przyPowitaniu" };
}

/** Czy ten zawodnik wychodzi w wierzchu (przy „czesc” — zmarzluchy i część pozostałych, stałe z osoby). */
export function wychodziWWierzchu(d: WyjscieDruzyny, osoba: { id: string; typ?: "zmarzluch" | "twardziel" | "zwykly" }): boolean {
  if (!d.wierzch) return false;
  if (d.kto === "wszyscy") return true;
  if (osoba.typ === "twardziel") return false;
  return osoba.typ === "zmarzluch" || u(`wyjZaw|${osoba.id}`) < 0.4;
}

/** Faza wyjścia 3D, w której wierzch jest zdejmowany (0 — marsz z tunelu, 1 — przy linii: hymn i powitanie, 2 — rozbiegnięcie). */
export function fazaZdjecia(d: WyjscieDruzyny, czasDoKonca: number): boolean {
  // przy linii stoją od 6 s do 2,4 s przed końcem wyjścia: hymn trwa do ok. 3,6 s, powitanie — do końca postoju
  return d.zdejmuja === "poHymnie" ? czasDoKonca <= 3.6 : czasDoKonca <= 2.4;
}
