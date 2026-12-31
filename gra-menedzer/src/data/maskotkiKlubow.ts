// MAS1: prawdziwe maskotki klubów. Tylko to, co potwierdza źródło; cecha niewidoczna na zdjęciu jest opisana jako MODEL. Zdjęcia oglądane lokalnie, nie w repo.
// Nie dopisywać klubów „z pamięci”: brak źródła = brak wpisu (na liście w docs/LUKI_KIBICE_220.md).
import type { Cechy } from "../ui/three/maskotka3d";
export interface MaskotkaKlubu { /** zwierzę i imię, jak w grze */ nazwa: string; futro?: string; pysk?: string; brzuch?: string; akcent?: string; cechy?: Partial<Cechy>; zrodlo: string }
export const MASKOTKI_KLUBOW: Record<string, MaskotkaKlubu> = {
  "Legia Warszawa": { nazwa: "Miś Kazek", futro: "#6a3a1c", brzuch: "#8a5630", pysk: "#e8d6b6", cechy: { oko: "male", brwi: 2, usmiech: "bok", ucho: "nadgryzione", nos: "#4a2a1c", buty: "trampki", butyKol: ["#f2f2ef", "#2f9a56", "#c8202f"], spodenki: false, rece: "lapy", tusza: 1.08, faktura: "krotkie", glowa: [0.98, 1.06, 0.98] },
    zrodlo: "https://sklep.legia.com/?s=kazek&post_type=product (Maskotka Miś Kazek, Pin Miś Kazek: brązowy niedźwiedź, grube czarne brwi, jasny pysk, uśmiech w bok, nadgryzione ucho, biała koszulka z herbem, bez spodenek, białe buty z zieloną podeszwą i czerwonym wstawką)" },
  "Lech Poznań": { nazwa: "Miś Leszek", futro: "#a9713a", brzuch: "#c89a64", pysk: "#b07a42", cechy: { oko: "guzik", brwi: 0, usmiech: "maly", nos: "#5a3420", buty: "lapy", spodenki: false, rece: "lapy", tusza: 1.0, faktura: "dlugie", glowa: [1.04, 0.92, 0.98] },
    zrodlo: "https://sklep.lechpoznan.pl/maskotka-mis-leszek (karmelowy miś z długim włosem, małe czarne oczy, pysk w kolorze futra, jasne podeszwy łap, niebieska koszulka z herbem; w sklepie pluszak, wyjście na murawę nie jest potwierdzone)" },
  "Lechia Gdańsk": { nazwa: "Lew", futro: "#b98148", brzuch: "#e6c79c", pysk: "#ecd0ab", akcent: "#b5681f", cechy: { oko: "guzik", brwi: 0, usmiech: "szeroki", kropki: true, nos: "#3a2114", nosSkala: 1.7, pyskSkala: 1.18, buty: "lapy", spodenki: false, rece: "lapy", tusza: 0.98, faktura: "dlugie", grzywa: "pelna", glowa: [0.96, 1.06, 1] },
    zrodlo: "https://sklep.lechia.pl/product/maskotka-lew-lechia-gdansk/ (ruda, długa grzywa wokół głowy, jasna twarz, duży ciemny nos, kropki na pysku, szeroki uśmiech, biała koszulka z herbem); lew na imprezach dla dzieci: trojmiasto.pl/sport n181925" },
  "Wisła Kraków": { nazwa: "Smok Henio", cechy: { oko: "duze", faktura: "luski" },
    zrodlo: "https://blog.etoto.pl/wisla-krakow-pokazala-swiateczne-prezenty-smok-skradnie-show/ (Smok Henio); wislakrakow.com/en/blogs/news/lk-liczby-marketingowe-za-rok-2024-2024-12-29 (Wiślacki Smok na akcjach klubu); wygląd stroju: MODEL" },
  "Arka Gdynia": { nazwa: "Śledzik", zrodlo: "https://www.trojmiasto.pl/sport/Maskotki-trojmiejskich-klubow-Leon-Treflik-Sledzik-czy-Tygrys-Znasz-wszystkie-n181925.html (maskotka Arki, sektor rodzinny i murawa, macha klubową flagą — opis z wyszukiwarki, strona odmawia); wygląd stroju: MODEL", cechy: { flaga: true } },
  "Ruch Chorzów": { nazwa: "Orzeł Adlerek", zrodlo: "gol24.pl „Maskotki T-Mobile Ekstraklasy: orzeł Adlerek, Ruch Chorzów” i en.everybodywiki.com „Adler (mascot)” (tytuły z wyszukiwarki, obie strony odmawiają); wygląd stroju: MODEL" },
};
