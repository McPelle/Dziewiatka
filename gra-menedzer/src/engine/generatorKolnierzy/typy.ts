// Generator kołnierzy — typy. Czysty TypeScript (bez three/DOM): silnik, testery i warstwa 3D (ui/three/kolnierz3d.ts) czytają to samo.

/** Krój kołnierza. Kody 0–4 = dawne kroje kolnierz3d.ts (zgodność starych danych i haków), 5–11 — nowe. */
export type TypKroju =
  | "okragly" // 0 okrągły (crew) — ściągacz dookoła szyi
  | "V" // 1 dekolt w serek (płytki / głęboki)
  | "polo" // 2 kołnierz polo z listwą i 1–3 guzikami
  | "henley" // 3 okrągły z listwą i guzikami („grandad”, „henley”)
  | "stojka" // 4 polo bez guzików / stójka z listwą
  | "zakladka" // 5 serek z zakładką („wrap-over”: lewe ramię ściągacza zachodzi na prawe)
  | "mandaryn" // 6 niska stójka dookoła z rozcięciem z przodu
  | "kopertowy" // 7 okrągły z kopertową zakładką na środku (skrzyżowany ściągacz)
  | "sznurowany" // 8 retro: rozcięcie w serek ze sznurowaniem
  | "szpicWstawka" // 9 serek z trójkątną wstawką w dole szpica
  | "wyciecie" // 10 okrągły z małym wycięciem (klinem) z przodu
  | "podwojny"; // 11 podwójny ściągacz (dwa pasy dzianiny z przerwą w kolorze koszulki)

export const TYPY_KROJU: TypKroju[] = ["okragly", "V", "polo", "henley", "stojka", "zakladka", "mandaryn", "kopertowy", "sznurowany", "szpicWstawka", "wyciecie", "podwojny"];
export const KOD_TYPU: Record<TypKroju, number> = Object.fromEntries(TYPY_KROJU.map((t, i) => [t, i])) as Record<TypKroju, number>;

/** Wstawka pod szyją z tyłu (taśma na karku): 0 brak, 1 flaga (2–3 pasy), 2 barwy (2 pasy), 3 napis (taśma z drobnym napisem). */
export type Wstawka = 0 | 1 | 2 | 3;

/** Kolor w szablonie: indeks w palecie kompletu (0 dodatek, 1 baza, dalej neutralne: biel, czerń, granat, złoto — bez
 *  powtórzeń, patrz paleta.ts) albo kolor bezwzględny „#rrggbb” (dane realne, flaga). */
export type KolorSzablonu = number | string;

/** Szablon kołnierza drużyny (krój + kolory jako role) — jeden na grupę kompletów (pole / trzeci / bramkarz). */
export interface SzablonKolnierza {
  typ: TypKroju;
  /** szerokość ściągacza [mm] */ szer: number;
  /** głębokość dekoltu / długość listwy / wycięcia [mm] (0 — nie dotyczy) */ glab: number;
  /** guziki na listwie 0–3 */ guziki: number;
  /** wąskie pasy w ściągaczu 0–3 */ pasy: number;
  /** ułożenie pasów: 0 środek, 1 przy szwie, 2 przy krawędzi */ uklad: number;
  /** lamówka (cienka krawędź w kolorze c3) */ lam: boolean;
  wst: Wstawka;
  /** dzianina gładka (true) / prążkowana */ gladki: boolean;
  /** guziki: 0 w tonie ściągacza, 1 kontrastowe (biel/czerń), 2 w kolorze pasa */ gs: number;
  /** kolory: ściągacz, pas 1 (sznurowanie, taśma 1), pas 2 (lamówka, wstawka trójkątna, taśma 2), taśma 3 */
  c1: KolorSzablonu; c2: KolorSzablonu; c3: KolorSzablonu; c4: KolorSzablonu;
}

/** Kołnierz konkretnego kompletu (szablon + kolory rozwiązane na hex). Kod tekstowy: kod.ts (`koduj`/`dekoduj`). */
export interface OpisKolnierza extends Omit<SzablonKolnierza, "c1" | "c2" | "c3" | "c4"> { c1: string; c2: string; c3: string; c4: string }

/** Kroje bazowe układu przodu (ui/three/ukladPiersi.ts KOLNIERZ_PRZOD — te same nazwy co wzorStroju.KrojKolnierza). */
export type KrojBazowy = "okragly" | "V" | "polo" | "guzik" | "stojka";

/** Rodzaj drużyny (ziarno, profil producenta, szczebel). */
export interface DruzynaKolnierza {
  /** stały identyfikator: nazwa klubu w grze, `repr:<kraj>:<kat>` (reprezentacje), juniorzy: `<klub>|U19` */ id: string;
  /** 1 Ekstraklasa … 10 klasa C; 0 — kluby UEFA / reprezentacje A */ poziom: number;
  /** podpowiedź kroju z danych (Wikipedia kit: "okragly" | "v" | "polo" | "stojka") */ wskazowka?: string;
  /** barwy drużyny / flagi (taśma „barwy” i „flaga”) */ barwy?: string[];
  /** reprezentacja (flaga) */ kraj?: string;
}
/** Grupa kompletów: pole (domowy + wyjazdowy), trzeci, bramkarz. */
export type GrupaKompletu = "pole" | "trzeci" | "bramkarz";
export type RolaKompletuK = "dom" | "wyj" | "trzeci" | "br";
