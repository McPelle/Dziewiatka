// Katalog sklepu kibica: szablony produktów od Ekstraklasy (oficjalny sklep, online, megastore) do klasy B
// (stolik przy wejściu, szaliki od kibica, wlepki, kalendarz, cegiełki). Nazwy składane z tożsamości klubu.
// Ceny referencyjne = rząd wielkości cen w sklepach klubów Ekstraklasy 2025/26 (replika ~300 zł, szalik ~60–80 zł,
// personalizacja ~60–80 zł); niżej skalowane szczeblem. Koszty: hurt producenta ~40–45% ceny repliki, gadżety 20–35%.
// Żadnych prawdziwych marek. Żadnej pirotechniki, alkoholu ani treści politycznych/obraźliwych (zasady.ts).
import type { KategoriaProduktu, SzablonProduktu } from "./typy";

export const NAZWY_KATEGORII: Record<KategoriaProduktu, { nazwa: string; ikona: string }> = {
  koszulki: { nazwa: "Koszulki meczowe", ikona: "👕" },
  odziez: { nazwa: "Odzież", ikona: "🧥" },
  szaliki: { nazwa: "Szaliki", ikona: "🧣" },
  czapki: { nazwa: "Czapki", ikona: "🧢" },
  flagi: { nazwa: "Flagi i proporczyki", ikona: "🚩" },
  dom: { nazwa: "Dom i biuro", ikona: "☕" },
  gadzety: { nazwa: "Gadżety", ikona: "🔑" },
  dzieci: { nazwa: "Dla dzieci", ikona: "🧸" },
  kolekcje: { nazwa: "Kolekcje i pamiątki", ikona: "📚" },
  limitowane: { nazwa: "Edycje limitowane", ikona: "⭐" },
  vouchery: { nazwa: "Vouchery i bilety", ikona: "🎟" },
  wsparcie: { nazwa: "Wsparcie klubu", ikona: "🧱" },
};
export const KOLEJNOSC_KATEGORII: KategoriaProduktu[] = ["koszulki", "szaliki", "odziez", "czapki", "flagi", "dzieci", "dom", "gadzety", "kolekcje", "limitowane", "vouchery", "wsparcie"];

const P = (id: string, kat: KategoriaProduktu, nazwa: string, opis: string, koszt: number, cena: number, popyt: number, od: number, doP: number, naklad: number, dostawa: number, meczowy: number, x: Partial<SzablonProduktu> = {}): SzablonProduktu =>
  ({ id, kat, nazwa, opis, koszt, cena, popyt, od, do: doP, naklad, dostawa, meczowy, ...x });

/** Stały katalog szablonów (produkty dynamiczne — edycje, konkurs, pamiątki — tworzy smaczki.ts). */
export const KATALOG: SzablonProduktu[] = [
  // ——— koszulki ———
  P("kosz-dom", "koszulki", "Koszulka domowa {S} — replika", "Replika koszulki meczowej w barwach domowych, z herbem i naszywką ligi.", 125, 299, 34, 1, 6, 300, 75, 0.25, { koszulka: "dom", personalizacja: true, sezonowy: true, okazje: ["start", "swieta", "mikolajki"] }),
  P("kosz-wyj", "koszulki", "Koszulka wyjazdowa {S} — replika", "Replika kompletu wyjazdowego.", 125, 299, 16, 1, 4, 200, 75, 0.2, { koszulka: "wyj", personalizacja: true, sezonowy: true, okazje: ["start", "swieta"] }),
  P("kosz-trzeci", "koszulki", "Koszulka rezerwowa {S}", "Trzeci komplet — krótka seria dla kolekcjonerów.", 125, 299, 6, 1, 2, 150, 75, 0.15, { koszulka: "trzeci", personalizacja: true, sezonowy: true }),
  P("kosz-autentyk", "koszulki", "Koszulka meczowa {S} — wersja zawodnicza", "Ten sam krój i materiał co na boisku (wersja „authentic”), dopasowana.", 190, 449, 4, 1, 2, 100, 75, 0.1, { koszulka: "dom", personalizacja: true, sezonowy: true }),
  P("kosz-br", "koszulki", "Koszulka bramkarska {S} — replika", "Dla młodych bramkarzy i fanów numeru 1.", 120, 279, 3, 1, 3, 60, 75, 0.15, { koszulka: "br", personalizacja: true, sezonowy: true }),
  P("kosz-trening", "koszulki", "Koszulka treningowa {S}", "Taka, w jakiej drużyna trenuje i rozgrzewa się przed meczem.", 55, 169, 10, 1, 4, 150, 60, 0.15, { koszulka: "treningowa", sezonowy: true }),
  P("kosz-kibica", "koszulki", "Koszulka kibica „{K}” (nadruk z lokalnej drukarni)", "Bawełniana koszulka z herbem — zamawiana u miejscowej drukarni, sitodruk.", 30, 79, 45, 4, 12, 30, 10, 0.55, { koszulka: "kibica" }),
  P("kosz-retro", "koszulki", "Koszulka retro „{K}” — reedycja", "Krój z kołnierzykiem polo i herbem z dawnych lat — hit wśród starszych kibiców.", 80, 249, 7, 1, 5, 100, 60, 0.1, { koszulka: "retro", okazje: ["swieta"] }),
  // ——— szaliki ———
  P("szal-klas", "szaliki", "Szalik klasyczny „{K}”", "Szalik żakardowy w barwach klubu (dziewiarnia, podwójny splot).", 17, 69, 55, 1, 12, 100, 30, 0.6, { okazje: ["zima", "swieta"] }),
  P("szal-letni", "szaliki", "Szalik letni „{M}”", "Cienki, satynowy — na sierpniowe mecze i wyjazdy.", 11, 49, 14, 1, 6, 100, 25, 0.6, { okazje: ["lato", "start"] }),
  P("szal-przydomek", "szaliki", "Szalik „{P}”", "Szalik z przydomkiem drużyny i rokiem założenia.", 17, 69, 15, 1, 8, 100, 30, 0.6, { okazje: ["zima", "swieta"] }),
  P("szal-kibic", "szaliki", "Szalik od kibica (robiony na drutach)", "Ręcznie robiony przez kibica — sprzedawany przy stoliku, każdy trochę inny.", 22, 45, 20, 6, 12, 5, 14, 0.85, { okazje: ["zima"] }),
  P("szal-dzieci", "szaliki", "Szalik dziecięcy „{K}”", "Krótszy, miękki, z maskotką lub herbem.", 11, 45, 8, 1, 7, 100, 30, 0.5, { dzieci: true, okazje: ["mikolajki", "swieta", "dzienDziecka"] }),
  // ——— odzież ———
  P("bluza", "odziez", "Bluza z kapturem „{K}”", "Bawełna z poliestrem, herb haftowany.", 70, 229, 14, 1, 6, 100, 45, 0.15, { okazje: ["zima", "swieta"] }),
  P("kurtka", "odziez", "Kurtka zimowa klubowa", "Taka jak na ławce rezerwowych — ocieplana, z herbem.", 150, 449, 3, 1, 3, 50, 60, 0.05, { okazje: ["zima", "swieta"] }),
  P("dres", "odziez", "Dres reprezentacyjny {S}", "Komplet bluza + spodnie, w którym drużyna wychodzi na rozgrzewkę i wyjazdy.", 120, 349, 4, 1, 4, 50, 60, 0.05, { sezonowy: true }),
  P("tshirt-herb", "odziez", "T-shirt z herbem", "Codzienna koszulka z dużym herbem.", 22, 99, 22, 1, 8, 100, 30, 0.35, { okazje: ["lato"] }),
  P("tshirt-miasto", "odziez", "T-shirt „{M} to my”", "Napis z nazwą miasta i rokiem założenia klubu.", 22, 89, 10, 1, 8, 100, 30, 0.35, { okazje: ["lato"] }),
  P("polo", "odziez", "Koszulka polo „{K}”", "Na co dzień i do biura — dyskretny haft.", 45, 159, 5, 1, 4, 80, 40, 0.1),
  P("skarpety", "odziez", "Skarpetki klubowe (3 pary)", "W barwach klubu, z herbem na kostce.", 9, 39, 10, 1, 5, 150, 30, 0.2, { okazje: ["swieta", "mikolajki"] }),
  // ——— czapki ———
  P("czapka-zima", "czapki", "Czapka zimowa z pomponem", "Dzianina w barwach klubu.", 15, 69, 22, 1, 10, 100, 30, 0.6, { okazje: ["zima", "swieta"] }),
  P("czapka-daszek", "czapki", "Czapka z daszkiem", "Haftowany herb, regulacja z tyłu.", 18, 79, 12, 1, 8, 100, 30, 0.4, { okazje: ["lato", "start"] }),
  P("czapka-mikolaj", "czapki", "Czapka mikołajkowa w barwach klubu", "Na grudniowe mecze, firmowe wigilie i sektor rodzinny.", 6, 29, 6, 1, 8, 100, 20, 0.4, { okazje: ["mikolajki", "swieta"] }),
  // ——— flagi ———
  P("flaga", "flagi", "Flaga klubowa 150×90 cm", "Z atestem trudnopalności — taką można wnieść na stadion (bez drzewca).", 24, 99, 8, 1, 10, 50, 30, 0.5, { zasada: "Flaga z atestem trudnopalności; drzewca i kije — tylko zgodnie z regulaminem obiektu." }),
  P("flaga-auto", "flagi", "Flaga samochodowa", "Na szybę na wyjazd — mała, z herbem.", 7, 35, 6, 1, 8, 100, 30, 0.4),
  P("proporczyk", "flagi", "Proporczyk klubowy", "Taki, jakim kapitanowie wymieniają się przed meczem.", 9, 39, 6, 1, 12, 50, 21, 0.5),
  P("wlepki", "flagi", "Wlepki klubowe (zestaw 20 szt.)", "Naklejki z herbem i barwami — bez treści obraźliwych i politycznych.", 2, 10, 30, 1, 12, 200, 7, 0.7, { zasada: "Tylko herb, barwy i hasła klubowe — żadnych obraźliwych treści wobec rywali ani polityki." }),
  // ——— dom ———
  P("kubek", "dom", "Kubek z herbem", "Ceramiczny, 330 ml — klasyk prezentów.", 9, 39, 18, 1, 12, 72, 21, 0.3, { okazje: ["swieta", "mikolajki"] }),
  P("kubek-termo", "dom", "Kubek termiczny „{K}”", "Na zimowe mecze — trzyma ciepło przez cały mecz.", 25, 89, 6, 1, 5, 50, 30, 0.3, { okazje: ["zima", "swieta"], zasada: "Na trybunę wnoszenie kubków i termosów zależy od regulaminu obiektu." }),
  P("bidon", "dom", "Bidon sportowy", "Plastikowy, z herbem — na trening, nie na trybunę.", 9, 39, 5, 1, 6, 100, 30, 0.2, { zasada: "Butelek i bidonów zwykle nie wolno wnosić na trybuny." }),
  P("poduszka", "dom", "Poduszka „{K}”", "Do pokoju młodego kibica.", 22, 79, 4, 1, 4, 50, 30, 0.1, { okazje: ["swieta"] }),
  P("koc", "dom", "Koc polarowy w barwach", "Na zimowe mecze i kanapę.", 35, 129, 4, 1, 4, 50, 30, 0.15, { okazje: ["zima", "swieta"] }),
  P("recznik", "dom", "Ręcznik plażowy „{K}”", "Na wakacje w barwach klubu.", 30, 99, 3, 1, 3, 50, 30, 0.05, { okazje: ["lato"] }),
  P("parasol", "dom", "Parasol z herbem", "Duży, automatyczny — uwaga: parasoli nie wolno wnosić na trybunę.", 35, 119, 2, 1, 3, 50, 30, 0.1, { zasada: "Parasoli nie wolno wnosić na trybuny (regulamin obiektu) — to prezent na co dzień." }),
  P("bombka", "dom", "Bombka choinkowa z herbem", "Ręcznie malowana szklana bombka — hit grudnia.", 8, 29, 8, 1, 5, 100, 45, 0.3, { okazje: ["swieta", "mikolajki"] }),
  P("kalendarz-adw", "dom", "Kalendarz adwentowy „{K}”", "24 okienka ze zdjęciami zawodników.", 18, 59, 4, 1, 2, 200, 45, 0.1, { okazje: ["mikolajki"], dzieci: true }),
  // ——— gadżety ———
  P("smycz", "gadzety", "Smycz klubowa", "Do kluczy i identyfikatora.", 3, 19, 18, 1, 12, 200, 14, 0.6),
  P("brelok", "gadzety", "Brelok z herbem", "Metalowy, emaliowany.", 4, 19, 16, 1, 12, 100, 21, 0.6),
  P("magnes", "gadzety", "Magnes na lodówkę", "Z herbem i stadionem.", 2, 15, 10, 1, 12, 100, 14, 0.5),
  P("przypinka", "gadzety", "Przypinka (pin) z herbem", "Kolekcjonerska — co sezon nowy wzór.", 3, 15, 10, 1, 10, 100, 21, 0.6, { sezonowy: true }),
  P("plecak", "gadzety", "Plecak „{K}”", "Na trening i do szkoły.", 40, 149, 5, 1, 4, 50, 45, 0.1, { okazje: ["szkola"] }),
  P("worek", "gadzety", "Worek na buty", "Z herbem — dla dzieci z akademii i kibiców.", 7, 39, 8, 1, 10, 100, 21, 0.3, { okazje: ["szkola"], dzieci: true }),
  // korki (generatorKorkow, #1156): oryginalne repliki — bez logotypów prawdziwych producentów
  P("brelok-korki", "gadzety", "Brelok — mini korek w barwach „{K}”", "Miniaturowy but piłkarski (6 cm) z herbem na pięcie — własny projekt klubu.", 4, 29, 12, 1, 10, 200, 21, 0.4, { dzieci: true, okazje: ["mikolajki", "swieta"] }),
  P("korki-derby", "limitowane", "Korki w barwach klubu — edycja derby {S}", "Krótka seria butów partnera technicznego w barwach klubu, z herbem na pięcie — takich jak zawodnicy na derbach.", 210, 499, 2, 1, 3, 40, 75, 0.1, { sezonowy: true }),
  P("pilka", "gadzety", "Piłka klubowa (rozm. 5)", "Z herbem i barwami klubu.", 35, 129, 5, 1, 6, 50, 45, 0.3),
  P("pilka-mini", "gadzety", "Piłka mini (rozm. 1)", "Do kolekcji i na autografy.", 12, 49, 5, 1, 6, 100, 30, 0.4),
  // ——— dzieci ———
  P("minikit", "dzieci", "Mini komplet {S} (koszulka + spodenki)", "Dla najmłodszych kibiców — wersja domowa.", 70, 199, 9, 1, 5, 100, 75, 0.2, { dzieci: true, koszulka: "dom", sezonowy: true, personalizacja: true, okazje: ["mikolajki", "swieta", "dzienDziecka"] }),
  P("body", "dzieci", "Body niemowlęce „Mały kibic”", "Pierwszy strój w barwach klubu.", 18, 79, 4, 1, 6, 50, 30, 0.1, { dzieci: true, okazje: ["swieta"] }),
  P("pizama", "dzieci", "Piżama dziecięca w barwach", "Do snu o bramkach.", 30, 99, 3, 1, 3, 50, 45, 0.05, { dzieci: true, okazje: ["mikolajki", "swieta"] }),
  P("rekawice", "dzieci", "Rękawice bramkarskie dziecięce", "Rozmiary 4–7, z herbem.", 30, 89, 3, 1, 4, 50, 30, 0.2, { dzieci: true, okazje: ["dzienDziecka", "mikolajki"] }),
  P("pluszak", "dzieci", "Maskotka pluszowa „{Ma}”", "Pluszowa maskotka klubu — największa gwiazda sektora rodzinnego.", 18, 69, 10, 1, 8, 50, 45, 0.4, { dzieci: true, wymaga: "maskotka", okazje: ["mikolajki", "swieta", "dzienDziecka"] }),
  P("puzzle", "dzieci", "Puzzle „Stadion {K}” (500 el.)", "Panorama stadionu w dniu meczu.", 20, 69, 2, 1, 3, 50, 45, 0.05, { okazje: ["swieta"] }),
  P("kolorowanka", "dzieci", "Kolorowanka „Mój klub”", "Z herbem, stadionem i maskotką.", 3, 15, 6, 1, 8, 100, 14, 0.4, { dzieci: true, okazje: ["dzienDziecka", "mikolajki"] }),
  // ——— kolekcje ———
  P("program", "kolekcje", "Program meczowy", "Drukowany program dnia meczowego — składy, wywiady, tabela.", 3, 10, 40, 1, 4, 300, 4, 1),
  P("gazetka", "kolekcje", "Gazetka meczowa (ksero)", "Składy, tabela i słowo prezesa — robiona przez kierownika drużyny.", 0.5, 3, 60, 5, 12, 50, 2, 1),
  P("kalendarz", "kolekcje", "Kalendarz klubowy {R}", "Zdjęcia drużyny, terminarz rundy wiosennej i logotypy sponsorów.", 9, 35, 18, 1, 12, 100, 21, 0.4, { okazje: ["swieta", "mikolajki"] }),
  P("karty", "kolekcje", "Karty kolekcjonerskie zawodników (saszetka)", "Pięć kart w saszetce — wymieniaj się na trybunie.", 1.2, 6, 60, 1, 3, 1000, 45, 0.4, { dzieci: true, sezonowy: true }),
  P("album-kart", "kolekcje", "Album na karty {S}", "Na całą kadrę sezonu.", 6, 25, 6, 1, 3, 200, 45, 0.3, { dzieci: true, sezonowy: true }),
  P("monografia", "kolekcje", "Album „Historia {K}”", "Monografia klubu — zdjęcia, wyniki, legendy.", 45, 149, 2, 1, 6, 100, 90, 0.1, { okazje: ["swieta"] }),
  P("plakat", "kolekcje", "Plakat drużyny {S}", "Zdjęcie drużyny w formacie A2.", 3, 25, 6, 1, 10, 100, 14, 0.4, { sezonowy: true }),
  P("pocztowka", "kolekcje", "Pocztówka z autografem", "Zdjęcie zawodnika z autografem — z sesji podpisów.", 1, 10, 6, 1, 8, 100, 7, 0.7),
  P("replika-pucharu", "kolekcje", "Miniatura trofeum klubu", "Replika zdobytego pucharu (12 cm) — w muzeum i sklepie.", 30, 99, 2, 1, 8, 50, 60, 0.2, { wymaga: "trofea", okazje: ["swieta"] }),
  // ——— vouchery ———
  P("wycieczka", "vouchery", "Voucher: wycieczka po stadionie", "Szatnia, tunel, ławka rezerwowych i muzeum z przewodnikiem.", 8, 49, 10, 1, 3, 1, 0, 0.05, { okazje: ["swieta", "mikolajki"], wymaga: "muzeum" }),
  P("voucher", "vouchery", "Karta podarunkowa sklepu (100 zł)", "Prezent dla kibica — do wykorzystania w sklepie i online.", 72, 100, 4, 1, 3, 1, 0, 0, { okazje: ["swieta", "mikolajki"], wymaga: "online", zasada: "Wartość karty to przedpłata na towar — liczymy koszt towaru, jaki kibic za nią kupi." }),
  P("trening-akademia", "vouchery", "Voucher: trening z akademią", "Godzina zajęć z trenerem akademii dla dziecka.", 20, 99, 2, 1, 6, 1, 0, 0.05, { dzieci: true, okazje: ["mikolajki", "swieta", "dzienDziecka"] }),
  // ——— wsparcie ———
  P("cegielka", "wsparcie", "Cegiełka na rzecz klubu (20 zł)", "Dobrowolne wsparcie — na sprzęt dla juniorów i dojazdy na mecze.", 0.5, 20, 40, 4, 12, 1, 0, 0.75, { wsparcie: true, zasada: "Zbiórka publiczna zgłoszona do ministerstwa zgodnie z ustawą o zbiórkach publicznych; sprawozdanie po zakończeniu." }),
  P("los", "wsparcie", "Los loterii fantowej na festynie (5 zł)", "Fanty od sponsorów i kibiców — co trzeci los wygrywa.", 1, 5, 50, 5, 12, 1, 0, 0.9, { wsparcie: true, okazje: ["lato"], zasada: "Loteria fantowa zgłoszona w urzędzie celno-skarbowym (wartość puli poniżej progu zezwolenia)." }),
];

/** Szablon po id (katalog + produkty dynamiczne). */
export function szablon(id: string, dyn?: Record<string, SzablonProduktu>): SzablonProduktu | undefined {
  return dyn?.[id] ?? KATALOG.find((p) => p.id === id);
}

// ——— ceny i koszty wg szczebla ———
const i = (p: number) => Math.max(0, Math.min(11, p - 1));
/** Mnożnik ceny wg szczebla (Ekstraklasa = 1). */
export const MN_CENY = [1, 0.72, 0.58, 0.47, 0.38, 0.34, 0.31, 0.29, 0.27, 0.26, 0.26, 0.26];
/** Mały nakład = drożej za sztukę (dziewiarnia/drukarnia liczy setki, nie tysiące). */
export const MN_NAKLADU = [1, 1.04, 1.12, 1.22, 1.32, 1.4, 1.45, 1.5, 1.55, 1.6, 1.6, 1.6];

/** Cena referencyjna produktu na szczeblu (zł, „ładna” końcówka 9). */
export function cenaRef(sz: SzablonProduktu, poziom: number): number {
  if (sz.wsparcie || sz.kat === "vouchery" && sz.id === "voucher") return sz.cena;
  const surowa = sz.cena * MN_CENY[i(poziom)];
  const kJ = sz.koszt * Math.pow(MN_CENY[i(poziom)], 0.85) * MN_NAKLADU[i(poziom)];
  const min = Math.max(sz.cena * 0.2, kJ * 1.5, 2);
  const c = Math.max(min, surowa);
  return c < 12 ? Math.round(c) : c < 100 ? Math.round(c / 5) * 5 - 1 : Math.round(c / 10) * 10 - 1;
}
/** Koszt jednostkowy na szczeblu (mniejsze nakłady, ale prostsze wykonanie). */
export function kosztJedn(sz: SzablonProduktu, poziom: number, hurtProducenta?: number): number {
  if (sz.koszulka && sz.koszulka !== "kibica" && sz.koszulka !== "retro" && hurtProducenta) return Math.round(cenaRef(sz, poziom) * hurtProducenta);
  return Math.max(0.3, Math.round(sz.koszt * Math.pow(MN_CENY[i(poziom)], 0.85) * MN_NAKLADU[i(poziom)] * 10) / 10);
}
/** Minimalny nakład na szczeblu (niższe ligi zamawiają małe partie). */
export function nakladMin(sz: SzablonProduktu, poziom: number): number {
  if (sz.naklad <= 5) return sz.naklad;
  const m = poziom <= 2 ? 1 : poziom <= 4 ? 0.4 : poziom <= 6 ? 0.2 : 0.1;
  return Math.max(5, Math.round(sz.naklad * m / 5) * 5);
}
