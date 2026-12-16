// Rejestr przepisów PZPN/ZPN/UEFA/FIFA w grze — „mapa” dwóch punktów planu (przepisy/ekonomia/boisko oraz realia PZPN):
// dla każdego przepisu: gdzie żyje w silniku (moduły — sprawdza tester scripts/przepisy-pzpn) i skąd pochodzi (pole `zrodlo`
// — NIGDY nie trafia do UI). Do tego `przepisyKlubu(s)` — teksty dla gracza liczone z żywego stanu gry (bez źródeł).
import type { StanGry } from "../types";
import { regulaGranicy, typLigi } from "../regulyZpn";
import { opisObsady, szczebelPoziomu, obsadaCentralna } from "../obsadaSedziowska";
import { OPLATA_WPISOWA } from "../zgloszenie";
import { zpnSciezki } from "../zpn";
import { oknoSzczebla } from "../generatorRynku/okna";
import { wymogMlodziezowca } from "../swiat";
import { NAZWA_WYNIKU, brakiLicencyjne, licencjaCyklAktywny } from "./licencjaCykl";
import { zagrozeniPauza } from "./kartki";
import { cennik, obciazeniaPlac, piwoDozwolone, PROG_IMPREZY_MASOWEJ } from "./ekonomia";
import { stanReformyPkr, SEZON_REFORMY_PKR } from "./reformaPkr";
import { przepisyStanBez } from "./typy";
import { klasyfikacjaM20, PROGI_M20, PULE_M20 } from "../mlodziezowiec20";
import { pojemnoscMeczowa } from "../licencjaKlubu";
import { zKlubem } from "../odmiana";

export interface WpisRejestru { id: string; punkt: "A" | "B"; nazwa: string; gdzie: string[]; zrodlo: string; pewne: boolean }

/** Wszystkie przepisy dwóch punktów planu (A — przepisy/ekonomia/boisko, B — realia PZPN). `gdzie` — pliki silnika. */
export const REJESTR: WpisRejestru[] = [
  // ——— A ———
  { id: "licencje", punkt: "A", nazwa: "Licencje klubowe: terminy, nadzory, odwołanie", gdzie: ["src/engine/przepisyPzpn/licencjaCykl.ts", "src/engine/licencjaKlubu.ts"], zrodlo: "Podręczniki licencyjne PZPN 2026/27 (VI/133, I/5, I/6, IV/67) — wnioski do 31.03; decyzje KdsLK kwiecień 2026, odwołania maj 2026", pewne: true },
  { id: "extranet", punkt: "A", nazwa: "Karty zawodników, badania, potwierdzenie i ITC w Extranecie", gdzie: ["src/engine/extranet.ts", "src/engine/pzpnCykl.ts"], zrodlo: "VIII/124 §30 (ITC), VI/78 art. 5 i 6 ust. 8–9 (uprawnienie w Extranecie, orzeczenia lekarskie, sprawozdanie 75 min przed meczem)", pewne: true },
  { id: "okna", punkt: "A", nazwa: "Okna transferowe wg PZPN", gdzie: ["src/engine/generatorRynku/okna.ts", "src/engine/kalendarz.ts"], zrodlo: "VIII/124 §23 (t.j. 23.10.2026): letnie wg DRK, zimowe III liga i niżej 1.02 – start rundy wiosennej, do lat 16: 1.07–30.09 i 1.02–start wiosny", pewne: true },
  { id: "mlodziezowiec", punkt: "A", nazwa: "Przepis o młodzieżowcu i walkower za jego naruszenie", gdzie: ["src/engine/sezon.ts", "src/engine/mecz.ts", "src/engine/lista2Reszta/mlodziezowiec.ts"], zrodlo: "VI/78 art. 5 ust. 4 (1. Liga 1, 2./3. Liga 2; rocznik 2006 i młodsi; gra bez wymaganej liczby = nieuprawniony zawodnik), regulaminy ZPN", pewne: true },
  { id: "protesty", punkt: "A", nazwa: "Protesty i weryfikacja meczu", gdzie: ["src/engine/wydzialGier.ts", "src/engine/generatorDyscypliny/index.ts"], zrodlo: "VI/78 art. 3 ust. 12–13 (48 h, kaucja 1000 zł), art. 10 ust. 7 (weryfikacja 0:3 wg IX/140 §7)", pewne: true },
  { id: "ocenaSedziego", punkt: "A", nazwa: "Ocena sędziego przez obserwatora, skarga do kolegium", gdzie: ["src/engine/wydzialGier.ts", "src/engine/generatorSedziow/oceny.ts"], zrodlo: "Konwencja Sędziowska PZPN; komunikaty kolegiów", pewne: true },
  { id: "budzet", punkt: "A", nazwa: "Budżet uzgadniany z zarządem", gdzie: ["src/engine/budzetZarzadu.ts", "src/engine/generatorFinansow/budzet.ts"], zrodlo: "praktyka klubów (plan roczny, kwartalne rozliczenie)", pewne: false },
  { id: "zaleglosci", punkt: "A", nazwa: "Zaległości płacowe i Izba ds. Rozwiązywania Sporów Sportowych PZPN", gdzie: ["src/engine/wydzialGier.ts", "src/engine/realia5.ts"], zrodlo: "RSTP FIFA art. 12bis i 14bis (2 miesiące zaległości = uzasadniona przyczyna), Regulamin Izby PZPN", pewne: true },
  { id: "tvNagrody", punkt: "A", nazwa: "Prawa TV i nagrody wg szczebla", gdzie: ["src/engine/generatorFinansow/rozliczenie.ts", "src/engine/sezon.ts", "src/engine/generatorPucharow/silnik.ts"], zrodlo: "PP 2026/27 VI/79 (pkt 14.3 i 14.5: nagrody rund, 50 000 / 25 000 zł zdobywca/finalista PP ZPN); ligi — szacunek gry", pewne: false },
  { id: "bilety", punkt: "A", nazwa: "Bilety ulgowe i rodzinne", gdzie: ["src/engine/przepisyPzpn/ekonomia.ts"], zrodlo: "praktyka klubów; stopień ulgi przyjęty", pewne: false },
  { id: "catering", punkt: "A", nazwa: "Catering — piwo tylko tam, gdzie prawo pozwala", gdzie: ["src/engine/przepisyPzpn/ekonomia.ts", "src/engine/sezon.ts"], zrodlo: "ustawa o bezpieczeństwie imprez masowych art. 8a (do 3,5%, nie na imprezie podwyższonego ryzyka), art. 3 (próg 1000 miejsc); ustawa o wychowaniu w trzeźwości art. 18¹", pewne: true },
  { id: "ubezpieczenia", punkt: "A", nazwa: "Ubezpieczenia NNW i OC organizatora", gdzie: ["src/engine/generatorFinansow/stawki.ts", "src/engine/realia5.ts"], zrodlo: "regulaminy ZPN (obowiązek NNW zawodników), ustawa o bezpieczeństwie imprez masowych (OC organizatora)", pewne: true },
  { id: "podatki", punkt: "A", nazwa: "Podatki i ZUS od płac", gdzie: ["src/engine/przepisyPzpn/ekonomia.ts", "src/engine/realia5.ts"], zrodlo: "stawki ZUS 2026, PIT 12%/32%; zaświadczenia o niezaleganiu w licencji", pewne: true },
  { id: "strefa", punkt: "A", nazwa: "Strefa techniczna (ławka, sztab, zakaz palenia)", gdzie: ["src/engine/realizmMeczu/lawkaLive.ts", "src/engine/generatorUbioru/lawka.ts"], zrodlo: "VI/78 art. 6 ust. 5–7 (9 rezerwowych, trener + 6 osób, +5 za zgodą sędziego; 3. Liga — 7 osób; zakaz palenia w strefie technicznej); Przepis 12 IFAB", pewne: true },
  { id: "kapitan", punkt: "A", nazwa: "Kapitan (opaska, losowanie, podpis protokołu)", gdzie: ["src/engine/kapitanowie/index.ts"], zrodlo: "Przepisy Gry IFAB 8.1; VI/78 art. 6 ust. 9 (wydruk sprawozdania podpisują kapitan i kierownik)", pewne: true },
  { id: "graNaCzas", punkt: "A", nazwa: "Gra na czas", gdzie: ["src/engine/taktyka.ts", "src/engine/meczNaZywo.ts"], zrodlo: "Przepisy Gry IFAB 12 (opóźnianie wznowienia — napomnienie)", pewne: true },
  { id: "sfg", punkt: "A", nazwa: "Warianty stałych fragmentów gry", gdzie: ["src/engine/generatorAkcji/stale.ts", "src/engine/taktyka.ts"], zrodlo: "taktyka — bez przepisu", pewne: true },
  { id: "polecenia", punkt: "A", nazwa: "Polecenia indywidualne zawodnikom", gdzie: ["src/engine/taktyka.ts"], zrodlo: "taktyka — bez przepisu", pewne: true },
  { id: "ostrzezenieKartki", punkt: "A", nazwa: "Ostrzeżenie przed pauzą za kartki", gdzie: ["src/engine/przepisyPzpn/kartki.ts", "src/engine/generatorDyscypliny/przepisy.ts"], zrodlo: "RD PZPN art. 58 § 1 (4./8. ŻK — 1 mecz, 12./16. — 2); VI/78 art. 5 ust. 2 (klub prowadzi ewidencję kartek)", pewne: true },
  { id: "przerwany", punkt: "A", nazwa: "Mecz przerwany i dokończony", gdzie: ["src/engine/przepisyPzpn/przerwany.ts"], zrodlo: "VI/78 art. 8 (dokończenie, dzień następny przy świetle dziennym, koszty gospodarza); IX/140 — dokończenie od minuty przerwania (brzmienie nieodczytane)", pewne: true },
  { id: "boiskoZastepcze", punkt: "A", nazwa: "Boisko (stadion) zastępcze", gdzie: ["src/engine/licencjaKlubu.ts", "src/engine/realia5.ts"], zrodlo: "podręczniki licencyjne (umowa na korzystanie ze stadionu); zgoda organu prowadzącego rozgrywki", pewne: true },
  // ——— B ———
  { id: "baraze", punkt: "B", nazwa: "Baraże wg regulaminów", gdzie: ["src/engine/regulyZpn.ts", "src/engine/generatorAwansowSpadkow/index.ts", "src/engine/sezon.ts"], zrodlo: "VI/78 art. 11–13, regulaminy 16 ZPN 2026/27", pewne: true },
  { id: "tabela", punkt: "B", nazwa: "Kolejność przy równej liczbie punktów (mecze bezpośrednie)", gdzie: ["src/engine/swiat.ts"], zrodlo: "VI/78 art. 10 ust. 3 (a–f; mała tabela; a–b tylko po rozegraniu wszystkich meczów między drużynami)", pewne: true },
  { id: "kibice", punkt: "B", nazwa: "Kary za pirotechnikę i burdy", gdzie: ["src/engine/kibice.ts", "src/engine/generatorDyscypliny/index.ts", "src/engine/zadyma.ts"], zrodlo: "RD PZPN (kary zasadnicze: mecz bez publiczności, zakaz wyjazdów); taryfikatora pirotechniki 2026/27 nie opublikowano — kwoty orientacyjne wg orzeczeń Komisji Ligi (25–30 tys. zł)", pewne: false },
  { id: "walkowery", punkt: "B", nazwa: "Walkowery i wykluczenie z rozgrywek", gdzie: ["src/engine/generatorAwansowSpadkow/wydarzenia.ts", "src/engine/zgloszenie.ts"], zrodlo: "IX/140 §7 ust. 6 (0:3), §19 (wycofanie)", pewne: true },
  { id: "ekwiwalent", punkt: "B", nazwa: "Ekwiwalent za wyszkolenie i mechanizm solidarności", gdzie: ["src/engine/sezon.ts", "src/engine/transfery.ts", "src/engine/generatorRynku/zagranica.ts"], zrodlo: "V/88 (E = L×W×M), RSTP FIFA zał. 5 (5% solidarność)", pewne: true },
  { id: "itc", punkt: "B", nazwa: "Certyfikat ITC dla zawodników z zagranicy", gdzie: ["src/engine/extranet.ts"], zrodlo: "VIII/124 §30 ust. 5–6, §27 ust. 1 lit. g", pewne: true },
  { id: "wypozyczenia", punkt: "B", nazwa: "Limity wypożyczeń", gdzie: ["src/engine/transfery.ts", "src/engine/rynekGracza.ts"], zrodlo: "VIII/124 §26 (8 z klubu / 8 do klubu, wyjątek młodych, min. runda, max rok, zakaz dalszego wypożyczenia)", pewne: true },
  { id: "amatorzy", punkt: "B", nazwa: "Zmiana barw amatorów", gdzie: ["src/engine/generatorRynku/amatorzy.ts", "src/engine/rynekGracza.ts"], zrodlo: "VIII/124 §27 ust. 4–5 (wolny amator do 31.03), §26 ust. 1 pkt 5", pewne: true },
  { id: "kontrakty", punkt: "B", nazwa: "Ochrona kontraktów i rozwiązanie z winy klubu", gdzie: ["src/engine/wydzialGier.ts", "src/engine/realia5.ts"], zrodlo: "RSTP FIFA art. 13–17 (okres chroniony), 14bis; VIII/124 §27 ust. 1 lit. d", pewne: true },
  { id: "pucharPolski", punkt: "B", nazwa: "Puchar Polski szczebla centralnego ze zdobywcami pucharów ZPN", gdzie: ["src/engine/generatorPucharow/centralny.ts", "src/engine/puchar.ts"], zrodlo: "VI/79 (2026/27)", pewne: true },
  { id: "superpuchar", punkt: "B", nazwa: "Superpuchar Polski", gdzie: ["src/engine/sezon.ts", "src/engine/superpucharNaZywo.ts"], zrodlo: "V/81 (2017), VII/92 (16.07.2026)", pewne: true },
  { id: "europa", punkt: "B", nazwa: "Puchary europejskie wg rankingu UEFA", gdzie: ["src/engine/generatorPucharowEuropejskich/dostep.ts", "src/engine/generatorPucharowEuropejskich/wspolczynniki.ts"], zrodlo: "regulaminy UEFA 2026/27 (lista dostępu wg współczynnika federacji)", pewne: true },
  { id: "zgloszenie", punkt: "B", nazwa: "Zgłoszenie drużyny, wpisowe, wycofanie", gdzie: ["src/engine/zgloszenie.ts"], zrodlo: "tabele opłat ZPN 2025/26; szczebel centralny — szacunek", pewne: false },
  { id: "reorganizacja", punkt: "B", nazwa: "Reorganizacje lig (Podkarpacie: V liga od 2027/28)", gdzie: ["src/engine/przepisyPzpn/reformaPkr.ts", "src/engine/reorganizacja.ts"], zrodlo: "Regulamin Podkarpackiego ZPN 2026/27 zał. 15; komunikat 17.07.2026", pewne: true },
  { id: "obsada", punkt: "B", nazwa: "Obsada sędziowska wg szczebla", gdzie: ["src/engine/obsadaSedziowska.ts", "src/engine/generatorSedziow/zasady.ts"], zrodlo: "Konwencja Sędziowska PZPN, Postanowienia art. 6 pkt 10", pewne: true },
  { id: "maloletni", punkt: "B", nazwa: "Zakaz transferów międzynarodowych małoletnich i wyjątki", gdzie: ["src/engine/przepisyPzpn/maloletni.ts", "src/engine/przepisyPzpn/maloletniZdarzenia.ts", "src/engine/generatorRynku/zagranica.ts"], zrodlo: "FIFA RSTP art. 19 (wyd. 02.2024): 18 lat; wyjątki a) rodzice, b) 16–18 UE/EOG, c) strefa 50+50 km / 100 km, d) uchodźcy, e) wymiana szkolna; zgoda Izby Statusu Zawodnika od 10 lat. Warunek obywatelstwa przy b) — wariant ostrożny", pewne: false },
  { id: "delegat", punkt: "B", nazwa: "Delegat meczowy: obsada i koszty", gdzie: ["src/engine/przepisyPzpn/delegat.ts", "src/engine/generatorSedziow/zapowiedz.ts"], zrodlo: "Regulamin rozgrywek 1., 2. i 3. Ligi 2025/26 art. 3 ust. 4–5 (koszty sędziów, obserwatorów i delegatów pokrywa PZPN), art. 19 ust. 2 g (nagranie w 10 h, inaczej zwrot kosztów delegowania); Ekstraklasa — wariant ostrożny; delegat ZPN na mecze podwyższonego ryzyka — model", pewne: false },
  { id: "obserwatorzy", punkt: "B", nazwa: "Obserwator sędziów wg szczebla (rzadko w klasach A–C)", gdzie: ["src/engine/generatorSedziow/obserwacje.ts", "src/engine/generatorSedziow/oceny.ts", "src/engine/generatorSedziow/cykl.ts"], zrodlo: "K-PZPN i WZPN — zasady klasyfikacji sędziów (minima obserwacji IV liga i okręgówka, brak minimum w A–C, ocena łamana); odsetki dla A–C — model", pewne: false },
  { id: "agenci", punkt: "B", nazwa: "Agenci z licencją FIFA: limity wynagrodzeń, małoletni", gdzie: ["src/engine/generatorRynku/agenciFifa.ts", "src/engine/generatorRynku/agenci.ts", "src/engine/generatorRynku/umowy.ts"], zrodlo: "Regulamin Agentów Piłkarskich PZPN (VII/116, 8.08.2023, od 1.10.2023): 5%/3% ponad 800 tys. zł, podwójna 10%/6%, zwalniający 10%, płaci klient (klub do 800 tys. zł — 200 000 USD), małoletni; zawieszenie limitów przez FIFA — wariant ostrożny", pewne: false },
  { id: "mlodziezowiec20", punkt: "B", nazwa: "Młodzieżowiec 2.0: realne minuty w lidze, PP, UEFA i kadrach", gdzie: ["src/engine/mlodziezowiec20/index.ts", "src/engine/mlodziezowiec20/zasady.ts", "src/engine/sezon.ts"], zrodlo: "Uchwała Zarządu PZPN V/65 z 19.05.2025 (pule E 10 mln, 1L 12 mln, 2L 6 mln; mnożniki; progi 270/5 i 450/10; wypożyczenia +20%; spadkowicz 50%)", pewne: true },
];

export interface SekcjaPrzepisow { klucz: string; tytul: string; wiersze: string[] }
const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;

/** Teksty dla gracza — żywy stan gry, bez źródeł i numerów przepisów. */
export function przepisyKlubu(s: StanGry): SekcjaPrzepisow[] {
  const k = s.kluby[s.mojKlub]; if (!k) return [];
  const p = k.poziom, liga = s.ligi[p - 1]?.nazwa ?? "";
  const sz = szczebelPoziomu(s, p); const centralna = obsadaCentralna(sz) || p === 1;
  const zpn = zpnSciezki(s.sciezka); const typ = typLigi(liga);
  const out: SekcjaPrzepisow[] = [];

  // — Twoja liga —
  const L: string[] = [];
  L.push(`Rozgrywki prowadzi ${centralna ? "PZPN (szczebel centralny)" : zpn.mian}. Wpisowe za drużynę: ${zl(OPLATA_WPISOWA[sz] ?? 0)}.`);
  L.push(`Przy równej liczbie punktów decydują: punkty w meczach między zainteresowanymi, różnica bramek w tych meczach (przy więcej niż dwóch drużynach — mała tabela), potem różnica bramek i bramki zdobyte w całym sezonie, liczba zwycięstw i zwycięstw na wyjeździe.${p >= 2 && p <= 4 ? " Mecze bezpośrednie liczą się dopiero wtedy, gdy wszystkie spotkania między tymi drużynami zostały rozegrane." : ""}`);
  const gora = p >= 2 ? regulaGranicy(s, p - 2) : null, dol = regulaGranicy(s, p - 1);
  if (gora) L.push(`Między Twoją ligą a ligą wyżej: ${gora.opis}`);
  if (dol) L.push(`Między Twoją ligą a ligą niżej: ${dol.opis}`);
  L.push(`Obsada sędziowska: ${opisObsady(s, p)}`);
  const mw = wymogMlodziezowca(p, s.sciezka, liga);
  L.push(mw > 0 ? `Młodzieżowiec: przez cały mecz na boisku co najmniej ${mw} ${mw === 1 ? "zawodnik młodzieżowy" : "zawodników młodzieżowych"} z polskim obywatelstwem (rocznik ${s.sezon - 20} i młodsi). Gra pełną jedenastką bez nich to walkower 0:3.` : "Młodzieżowiec: w tej klasie brak obowiązku gry młodzieżowcem.");
  const typZ = typ === "V" ? "OKR" : typ === "C" ? "B" : typ;
  const spozaUE = p === 1 ? null : p <= 4 ? 2 : typZ ? (zpn.spozaUE as Record<string, number> | undefined)?.[typZ] : undefined;
  L.push(p === 1 ? "Cudzoziemcy spoza UE: bez limitu na boisku." : spozaUE == null ? "Cudzoziemcy spoza UE: limit na boisku według regulaminu związku wojewódzkiego (obywatele Ukrainy nie wliczają się do limitu)." : `Cudzoziemcy spoza UE: jednocześnie na boisku najwyżej ${spozaUE} (obywatele Ukrainy nie wliczają się do limitu); w każdym zespole co najmniej 8 zawodników z polskim obywatelstwem.`);
  if (p >= 2 && p <= 4) L.push("Protokół: do 20 zawodników (9 rezerwowych), stałe numery dla 20 podstawowych zawodników; skład wpisany w Extranecie, wydruk podpisany przez kapitana i kierownika drużyny 75 minut przed meczem. Pięć zmian w trzech przerwach w grze.");
  out.push({ klucz: "liga", tytul: `Twoja liga — ${liga}`, wiersze: L });

  // — Licencja —
  if (p <= 4) {
    const st = przepisyStanBez(s)?.licencja; const b = brakiLicencyjne(s);
    const W: string[] = ["Procedura co roku: wniosek i dokumenty do 31 marca, decyzja Komisji ds. Licencji Klubowych pod koniec kwietnia, w maju odwołania. Kryteria: prawne, sportowe (drużyny młodzieżowe), infrastrukturalne, kadrowe i finansowe — braki w części z nich kończą się nadzorem zamiast odmowy."];
    if (st && st.sezon === s.sezon && st.wynik) W.push(`W tym sezonie: ${NAZWA_WYNIKU[st.wynik]}${st.odwolanie ? ` (po odwołaniu: ${st.odwolanie === "uwzglednione" ? "uwzględnione" : "licencja warunkowa z karą punktową"})` : ""}.`);
    else if (licencjaCyklAktywny(s)) W.push(`Etap: ${!st || st.sezon !== s.sezon ? "procedura ruszy w styczniu" : st.etap === "wniosek" ? "kompletowanie wniosku (do 31 marca)" : st.etap === "zlozony" ? "wniosek złożony — czekamy na decyzję" : "procedura zakończona"}.`);
    const braki = [...b.infra, ...b.fin, ...b.personel];
    W.push(braki.length ? `Dziś komisja zakwestionowałaby: ${braki.join("; ")}.` : "Dziś klub spełnia kryteria bez zastrzeżeń.");
    out.push({ klucz: "licencja", tytul: "Licencja klubowa", wiersze: W });
  }

  // — Rynek —
  const okno = oknoSzczebla(s, p);
  out.push({ klucz: "rynek", tytul: "Okna transferowe i zmiany barw", wiersze: [
    `Okno: ${okno === "letnie" ? "trwa okno letnie" : okno === "zimowe" ? "trwa okno zimowe" : "zamknięte"}. ${p <= 3 ? "Terminy okien wyznacza co roku PZPN; po terminie nowego zawodnika można uprawnić tylko w wyjątkowych sytuacjach (np. wolny zawodnik bez gry od roku, rozwiązanie kontraktu z winy klubu)." : "Zimą okno trwa od 1 lutego do startu rundy wiosennej; wolny zawodnik (bez umowy) może zmienić barwy do 31 marca."}`,
    "Do lat 16: zmiana klubu od 1 lipca do 30 września i od 1 lutego do startu wiosny.",
    "Wypożyczenia: najwyżej 8 zawodowców wypożyczonych z klubu i 8 do klubu, z jednym klubem najwyżej 4 w każdą stronę (zawodnicy do końca sezonu, w którym kończą 21 lat — poza limitem 8); najkrócej runda, najdłużej rok; wypożyczonego nie można wypożyczyć dalej. Amator — od rundy do końca sezonu.",
    "Zawodnik z zagranicy gra dopiero po nadejściu certyfikatu transferowego (ITC); wniosek złożony przed końcem okna pozwala go uprawnić także po oknie.",
    "Ekwiwalent za wyszkolenie: gdy wolny zawodnik do 23 lat zmienia klub, nowy klub płaci za lata szkolenia (12–21 lat) z mnożnikiem zależnym od klasy nowego klubu; przy transferach międzynarodowych 5% kwoty trafia do klubów, które szkoliły zawodnika.",
    "Kontrakt: od końca sezonu do 5 lat; w okresie chronionym (3 lata, po 28. urodzinach 2 lata) zerwanie umowy bez uzasadnionej przyczyny grozi karami sportowymi. Dwie miesięczne pensje zaległości dają zawodnikowi prawo rozwiązania umowy z winy klubu.",
    "Małoletni: transfer za granicę dopiero od 18 lat. Wyjątki: przeprowadzka rodziców niezwiązana z piłką, 16–18 lat w Unii Europejskiej i EOG (klub zapewnia szkołę i opiekę), strefa przygraniczna (do 50 km od granicy, najwyżej 100 km dom–klub), uchodźcy, wymiana szkolna do roku w klubie amatorskim. Od 10 lat każdy taki ruch zatwierdza FIFA.",
    "Agenci: tylko z licencją FIFA. Wynagrodzenie do 5% pensji zawodnika (3% od nadwyżki ponad 800 tys. zł rocznie); klub płaci za zawodnika, gdy ten zarabia do 800 tys. zł rocznie, wyżej — przy podwójnej reprezentacji pokrywa najwyżej połowę. Agent klubu sprzedającego — do 10% kwoty transferu. Za niepełnoletniego bez umowy zawodowej agent nie dostaje nic.",
  ] });

  // — Pieniądze —
  const ob = obciazeniaPlac(s); const c = cennik(s); const pw = piwoDozwolone(s);
  const masowa = pojemnoscMeczowa(s, k) >= PROG_IMPREZY_MASOWEJ;
  out.push({ klucz: "pieniadze", tytul: "Płace, podatki, dzień meczowy", wiersze: [
    `Płace kadry (tydzień): ${zl(ob.brutto)} brutto — umowy o pracę ${zl(ob.umowyOPrace)}, cywilnoprawne ${zl(ob.cywilne)}, amatorzy (zwroty kosztów) ${zl(ob.amatorzy)}. Od umów o pracę klub dopłaca ZUS ok. ${zl(ob.zusPracodawcy)}; zawodnikom potrąca się składki ${zl(ob.zusPracownika)}, zdrowotną ${zl(ob.zdrowotna)} i zaliczki na podatek ${zl(ob.pit)}.`,
    `Bilety: ulgowe ${c.ulgowe ? "w sprzedaży" : "wyłączone"}, rodzinne ${c.rodzinne ? "w sprzedaży" : "wyłączone"}. Ulgi kosztują część wpływów, ale budują trybuny na lata.`,
    `Bufet: ${c.piwo ? "piwo w ofercie" : "bez piwa"} — ${pw.powod}. ${masowa ? "Mecz to impreza masowa: obowiązują ochrona, monitoring i ubezpieczenie OC organizatora." : "Obiekt poniżej progu imprezy masowej."}`,
  ] });

  // — Mecz —
  const zag = zagrozeniPauza(s);
  const przerw = przepisyStanBez(s)?.przerwane?.filter((x) => x.sezon === s.sezon) ?? [];
  out.push({ klucz: "mecz", tytul: "Boisko i mecz", wiersze: [
    zag.length ? `Zagrożeni pauzą za kartki: ${zag.map((x) => `${x.z.nazwisko} (${x.kartki})`).join(", ")}.` : "Nikt z kadry nie jest o krok od pauzy za kartki.",
    `Strefa techniczna: ${p >= 2 && p <= 3 ? "na ławce 9 rezerwowych, trener i 6 osób sztabu (za zgodą sędziego 5 dodatkowych miejsc za ławką)" : p === 4 ? "na ławce 9 rezerwowych i 7 osób sztabu" : "rezerwowi i sztab według protokołu"}; wszyscy muszą być w Extranecie, palenie (także e-papierosów) jest zakazane. Trener może dostać żółtą lub czerwoną kartkę.`,
    "Gra na czas: opóźnianie wznowienia to żółta kartka, a sędzia dolicza stracony czas.",
    p <= 4 ? `Delegat PZPN i obserwator sędziów są na każdym meczu — ich koszty pokrywa PZPN, nie gospodarz.${p >= 3 ? " Nagranie meczu trzeba wgrać w 10 godzin, inaczej klub zwraca koszty delegowania." : ""}` : "Delegat ZPN przyjeżdża tylko na mecze podwyższonego ryzyka (ryczałt płaci gospodarz). Obserwator kolegium sędziów bywa na części meczów — im niższa klasa, tym rzadziej.",
    "Mecz przerwany z przyczyn niezależnych od drużyn (burza, mgła, awaria światła, śnieg) dokańcza się od minuty przerwania z wynikiem z tej chwili — przy pogodzie zwykle następnego dnia za dnia. Koszty ponosi gospodarz.",
    ...przerw.map((x) => `W tym sezonie: mecz ${zKlubem(x.rywal)} przerwany w ${x.minuta}. minucie przy ${x.wynikPrzerwania}, dokończony ${x.dokonczenie} (${x.wynikKoncowy}).`),
    "Walkower to 0:3; trzy walkowery z własnej winy oznaczają wykluczenie z rozgrywek. Za race i burdy kibiców odpowiada klub: kary pieniężne, zamknięte sektory, mecze bez publiczności i zakazy wyjazdów.",
  ] });

  // — Młodzieżowiec 2.0 —
  if (p <= 3) {
    const prog = PROGI_M20[p]; const kl = klasyfikacjaM20(s, p); const i = kl.findIndex((x) => x.klubId === k.id);
    out.push({ klucz: "mlodziezowiec20", tytul: "Młodzieżowiec 2.0", wiersze: [
      `Pula ${zl(PULE_M20[p])} dzielona wg punktów za realne minuty młodzieżowców (polskich, kończących najwyżej 21 lat w roku zakończenia sezonu): liga i Puchar Polski ×1, wychowanek ×2 i więcej, puchary europejskie od ×0,25 w eliminacjach Ligi Konferencji do ×2 w fazie ligowej Ligi Mistrzów, kadra A do ×3.`,
      `Minuty zawodnika liczą się po przekroczeniu progu: ${prog.min} minut i ${prog.mecze} meczów w sezonie. Wejście w doliczonym czasie lub dogrywce to 1 minuta; baraże się nie liczą. Za wypożyczonego klub macierzysty dostaje dodatkowo 20% punktów, spadkowicz — połowę kwoty.`,
      i >= 0 ? `Teraz: ${Math.round(kl[i].pkt).toLocaleString("pl-PL")} pkt zaliczonych — ${i + 1}. miejsce na ${kl.length} klubów z punktami.` : "Klub nie ma jeszcze punktów zaliczonych w programie.",
    ] });
  }

  // — Puchary —
  out.push({ klucz: "puchary", tytul: "Puchary", wiersze: [
    "Puchar Polski: kluby z lig centralnych i zdobywcy 16 wojewódzkich pucharów ZPN (zawsze gospodarzami w pierwszej rundzie). Finał na Stadionie Narodowym 2 maja.",
    "Superpuchar: mistrz Polski z triumfatorem Pucharu Polski (gdy to ten sam klub — z finalistą), jeden mecz tydzień przed startem ligi, przy remisie od razu rzuty karne.",
    "Miejsca w pucharach europejskich wynikają z rankingu UEFA polskiej federacji; mistrz zaczyna od eliminacji Ligi Mistrzów, zdobywca Pucharu Polski — od eliminacji Ligi Europy.",
  ] });

  // — Reorganizacja Podkarpacia —
  if (zpn.kod === "PKR") {
    const r = stanReformyPkr(s);
    out.push({ klucz: "reforma", tytul: "Reorganizacja Podkarpackiego ZPN", wiersze: r ? [
      `Od sezonu ${r.sezon}/${String((r.sezon + 1) % 100).padStart(2, "0")} gra się w nowej strukturze: IV liga (18) → V liga w dwóch grupach (po 16) → cztery klasy okręgowe (Jarosław, Krosno, Rzeszów, Stalowa Wola) → klasy A i B.`,
      `Wasza ścieżka: ${r.vLiga} i ${r.okregowka}. Z każdej grupy V ligi awansują drużyny z miejsc 1–2, spadają 15.–16.; z IV ligi spadają 16.–18. (i więcej, gdy spadną drużyny z III ligi); z okręgówki awansują 1.–2., spadają 15.–16.`,
    ] : [
      `Od sezonu ${SEZON_REFORMY_PKR}/${String((SEZON_REFORMY_PKR + 1) % 100).padStart(2, "0")} powstanie V liga w dwóch grupach, a klas okręgowych będzie cztery — okręgówka Dębica zniknie.`,
      "Po sezonie 2026/27 do V ligi trafią spadkowicze z IV ligi (miejsca 14–18) oraz drużyny z miejsc 2–6 okręgówek; z Dębicy — dwie najlepsze z każdej części podokręgu.",
    ] });
  }
  return out;
}
