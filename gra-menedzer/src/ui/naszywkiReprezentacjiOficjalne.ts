// Prawdziwe pliki logo rozgrywek reprezentacji (#1162 C) → rejestr silnika (engine/naszywkiReprezentacji/oficjalne.ts).
// Silnik nie ładuje obrazów; tu (warstwa UI, bundler) zamieniamy require("…png") na uri i rejestrujemy wpisy. Import z efektem
// ubocznym w src/ui/naszywkiObraz.ts — każdy obraz naszywki/logo reprezentacji przechodzi przez obrazEdycji, które sprawdza rejestr.
//
// Dodanie pliku (tylko z licencją pozwalającą na użycie w grze; źródło i licencja → scripts/naszywki/ZRODLA_REPREZENTACJE.md):
//   1. zapisz PNG bez tła w assets/naszywki/<id>.png;
//   2. dopisz do PLIKI: { id, klucze: ["uefa:ln"], lata?: [2028], tryb?: "logo" | "naszywka", prop: szer/wys, src: require(…) }.
// Stan 9.12.2026: lista pusta — oficjalne pliki UEFA/FIFA są udostępniane wyłącznie do użytku redakcyjnego mediów (warunki
// „Use of UEFA's marks” w paczkach UEFA Media download, FIFA WC26 brand kit „editorial purposes only”), a wolne wersje z Wikimedia
// Commons (PD-textlogo: słowne znaki EURO 2028 i LN) nie dały się pobrać (429 z Retry-After 600 s). Do tego czasu — rysunek generatora.
import { rejestrujLogaOficjalne, type LogoOficjalne } from "../engine/naszywkiReprezentacji";
import { uriZasobu } from "./uriZasobu";

type Plik = LogoOficjalne & { src: unknown };
const PLIKI: Plik[] = [];

let gotowe = false;
/** Rejestruje adresy plików w silniku (idempotentne). */
export function zarejestrujLogaReprezentacji(): void {
  if (gotowe) return; gotowe = true;
  const adresy: Record<string, string | undefined> = {};
  for (const p of PLIKI) adresy[p.id] = uriZasobu(p.src);
  rejestrujLogaOficjalne(adresy, PLIKI.map(({ src: _src, ...w }) => w));
}
zarejestrujLogaReprezentacji();
