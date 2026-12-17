// Zasady sklepu kibica: czego nie wolno sprzedawać, co wolno nadrukować, prawa do wizerunku zawodników,
// licencja na logo ligi, znak towarowy herbu, zbiórki publiczne i podatek od zysku.
// Podstawy (tylko w komentarzu, nie w UI): ustawa o bezpieczeństwie imprez masowych (zakaz wnoszenia materiałów
// pirotechnicznych — art. 54 i regulaminy obiektów), ustawa o wychowaniu w trzeźwości (reklama alkoholu),
// regulaminy PZPN/ESA i UEFA (zakaz treści politycznych, rasistowskich i obraźliwych), prawo autorskie art. 81
// (wizerunek — zgoda; u niepełnoletnich — przedstawiciel ustawowy), prawo własności przemysłowej (znak towarowy, UPRP),
// ustawa o zbiórkach publicznych (cegiełki), ustawa o grach hazardowych (loteria fantowa — zgłoszenie),
// ustawa o CIT art. 17 ust. 1 pkt 4 (zwolnienie dochodów organizacji przeznaczonych na cele statutowe, w tym sport).
import { dozwolony, maWulgaryzm } from "../generatorKibicow/tekst";
import { wlascicielKlubu } from "../generatorFinansow/budzet";
import type { Klub, StanGry, Zawodnik } from "../types";

/** Produkty, których sklep NIGDY nie wprowadzi (próba → odmowa z wyjaśnieniem). */
export const ZAKAZANE_PRODUKTY: { wzor: RegExp; powod: string }[] = [
  { wzor: /rac[aey]|raca|pirotech|petard|świec\w* dymn|swiec\w* dymn|stroboskop|flar|granat dym|ognie sztuczne|fajerwerk/i, powod: "Pirotechnika na stadionie jest zakazana — klub nie sprzedaje rac, petard ani świec dymnych w żadnej formie (także „kolekcjonerskiej”)." },
  { wzor: /piw[oa]|wódk|wodk|nalewk|alkohol|whisk|wino\b|likier|bimber|kufel\s+piw/i, powod: "Sklep klubowy nie sprzedaje alkoholu ani gadżetów go promujących — sprzedaż piwa na meczu to sprawa cateringu i zezwoleń." },
  { wzor: /kij|pałk|palk|kastet|nóż|noz\b|scyzoryk|gaz pieprz|kominiarka|kominiark/i, powod: "Przedmiotów, które służą do zakrywania twarzy albo mogą posłużyć jako broń, klub nie sprzedaje (regulamin obiektu i ustawa o imprezach masowych)." },
];

export function zakazanyProdukt(nazwa: string): string | null {
  for (const z of ZAKAZANE_PRODUKTY) if (z.wzor.test(nazwa)) return z.powod;
  return null;
}

/** Kontrola napisu na gadżecie (szalik, koszulka kibica): wulgaryzmy, polityka, obelgi wobec rywali. Zwraca powód odrzucenia albo null. */
export function kontrolaNapisu(napis: string, rywale: string[] = []): string | null {
  const t = napis.trim();
  if (!t) return null;
  if (t.length > 28) return "Napis jest za długi — na szaliku mieści się do 28 znaków.";
  if (maWulgaryzm(t)) return "Napis zawiera wulgaryzm — taki towar nie przejdzie przez dział marketingu ani przez komisję ligi.";
  if (!dozwolony(t)) return "Napis narusza zasady (polityka, religia, obelgi, dyskryminacja, przemoc, narkotyki albo alkohol) — klubowi grozi kara dyscyplinarna.";
  const low = t.toLowerCase();
  if (/(śmierć|smierc|zgiń|zgin|wypierd|precz|nienawi|hwdp|jebać|jebac|j\*\*\*ć|kurw)/i.test(low)) return "Napis jest obraźliwy — klub nie sprzeda gadżetu obrażającego kogokolwiek.";
  if (rywale.some((r) => r && low.includes(r.toLowerCase())) && /(gor|nie|anty|bez|won|out)/i.test(low)) return "Napis wymierzony w rywala — edycje derbowe tak, obrażanie sąsiada nie.";
  return null;
}

/** Czy wolno nadrukować nazwisko zawodnika (wizerunek). */
export function zgodaNaNazwisko(s: StanGry, z: Zawodnik): { ok: boolean; powod?: string } {
  if (z.klubId !== s.mojKlub) return { ok: false, powod: `${z.nazwisko} nie jest już zawodnikiem klubu — umowa o wizerunku wygasła, nowych nadruków nie robimy.` };
  if (z.wiek < 18) return { ok: true, powod: `${z.nazwisko} jest niepełnoletni — nadruk za zgodą rodziców (podpisana przy umowie).` };
  return { ok: true };
}

/** Kanał „punkty partnerskie” i karta kibica — tylko tam, gdzie to realne (Ekstraklasa–II liga). */
export const moznaPunkty = (k: Klub) => k.poziom <= 3;
export const moznaKarteKibica = (k: Klub) => k.poziom <= 3;
/** Licencja na logo ligi na gadżetach: Ekstraklasa i ligi centralne (ESA/PZPN) — niżej bez sensu. */
export const kosztLicencjiLigi = (k: Klub) => (k.poziom === 1 ? 60_000 : k.poziom === 2 ? 15_000 : k.poziom === 3 ? 6_000 : 0);
/** Rejestracja herbu jako znaku towarowego (opłaty urzędowe za kilka klas + rzecznik patentowy). */
export const kosztZnakuTowarowego = (k: Klub) => (k.poziom <= 2 ? 6_500 : k.poziom <= 4 ? 3_200 : 1_400);

/** Stawka podatku od zysku sklepu i opis (szacunek gry — w rzeczywistości podatek liczy się od dochodu całego klubu). */
export function podatekSklepu(k: Klub, przychodyKlubu: number): { stawka: number; opis: string } {
  const w = wlascicielKlubu(k);
  if (w === "stowarzyszenie") return { stawka: 0, opis: "Stowarzyszenie: zysk ze sklepu przeznaczony na cele statutowe (sport) — zwolniony z podatku dochodowego." };
  const maly = przychodyKlubu < 8_500_000; // mały podatnik (próg ok. 2 mln euro przychodu)
  return maly
    ? { stawka: 0.09, opis: "Spółka — mały podatnik: 9% podatku dochodowego od zysku ze sprzedaży." }
    : { stawka: 0.19, opis: "Spółka: 19% podatku dochodowego od zysku ze sprzedaży." };
}

/** Teksty zasad do zakładki „Zasady” (bez źródeł i numerów artykułów). */
export function zasadySklepu(k: Klub): { tytul: string; tekst: string }[] {
  const out = [
    { tytul: "Bez pirotechniki", tekst: "Rac, petard, świec dymnych i stroboskopów klub nie sprzedaje w żadnej postaci — ich wnoszenie na stadion jest przestępstwem, a klub płaci kary za każdy incydent." },
    { tytul: "Bez alkoholu", tekst: "Sklep nie sprzedaje alkoholu ani gadżetów go reklamujących. Piwo na meczu (tam, gdzie wolno) to osobne zezwolenie cateringu." },
    { tytul: "Bez polityki i obelg", tekst: "Na szalikach, koszulkach i wlepkach — tylko herb, barwy, nazwa, miasto i hasła klubowe. Treści polityczne, dyskryminujące czy obrażające rywala oznaczają kary od komisji ligi i UEFA." },
    { tytul: "Wizerunek zawodników", tekst: "Nazwisko i numer na koszulce — w ramach umowy zawodnika z klubem. Niepełnoletni: zgoda rodziców. Po odejściu zawodnika nowych nadruków nie robimy, zapas idzie na wyprzedaż." },
    { tytul: "Bezpieczeństwo na stadionie", tekst: "Flagi tylko z atestem trudnopalności; parasoli, butelek i kijów nie wolno wnosić na trybuny — sprzedawca o tym przypomina." },
    { tytul: "Herb to znak towarowy", tekst: "Zarejestrowany herb pozwala skutecznie ścigać podróbki z bazaru i internetu." },
  ];
  if (k.poziom <= 3) out.push({ tytul: "Logo ligi", tekst: "Logo rozgrywek na gadżetach wymaga licencji od organizatora ligi. Bez niej sprzedajesz tylko produkty z własnym herbem." });
  if (k.poziom >= 4) out.push({ tytul: "Cegiełki i loteria", tekst: "Cegiełki to zbiórka publiczna — zgłasza się ją przed startem i rozlicza sprawozdaniem. Loteria fantowa na festynie wymaga zgłoszenia w urzędzie skarbowym." });
  out.push({ tytul: "Podatek", tekst: podatekSklepu(k, 0).opis });
  return out;
}
