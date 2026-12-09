// Ścieżki programu i danych gry. `--gra <katalog>` (albo DZ_GRA) wskazuje drzewo, w którym program CZYTA i ZAPISUJE dane gry —
// domyślnie gra-menedzer; do prób `--zastosuj` używaj kopii (np. w scratchpadzie), patrz README.
import { join, resolve } from "path";

export const KATALOG_PROGRAMU = resolve(__dirname, "..");
export const KORZEN_REPO = resolve(KATALOG_PROGRAMU, "../..");

let gra = process.env.DZ_GRA ? resolve(process.env.DZ_GRA) : KORZEN_REPO;
export const ustawGre = (k: string) => { gra = resolve(k); };
export const GRA = () => gra;
/** Czy pracujemy na głównym drzewie (wtedy testy gry mają sens; na kopii — tylko walidacja plików). */
export const naGlownymDrzewie = () => gra === KORZEN_REPO;

/** Pliki danych gry, które program może zmienić (kopia zapasowa obejmuje wszystkie, które zmienia przebieg). */
export const PLIKI = {
  rostery: "assets/rostery-pelne.json",
  trenerzy: "src/data/trenerzy.ts",
  kluby: "src/data/kluby.ts",
  nazwyLig: "src/data/nazwyLigOficjalne.ts",
  aktualizacja: "src/data/aktualizacjaSwiata.ts",
} as const;
export const plikGry = (rel: string) => join(gra, rel);

let wyjscie = process.env.DZ_AKTUALIZACJA ? resolve(process.env.DZ_AKTUALIZACJA) : join(KATALOG_PROGRAMU, "dane");
export const ustawWyjscie = (k: string) => { wyjscie = resolve(k); };
/** Katalog trwałych wyników: migawki, różnice, raporty, kopie zapasowe. */
export const WYJ = () => wyjscie;

// ——— Sezon bieżącego polecenia (zawsze parametr: --sezon albo z daty) — wyniki, migawki, kopie i raporty per sezon ———
let sezon = "";
export const ustawSezon = (s: string) => { sezon = s; };
export const SEZON = () => sezon;
/** <WYJ>/<RRRR-RR>/ — migawki, różnice, raporty, kopie zapasowe i dane trybu sezon danego sezonu. */
export const WYJ_SEZONU = (s = sezon) => (s ? join(wyjscie, s.replace("/", "-")) : wyjscie);
