// 2.1.23 (sesja 2): komplet modułów silnika, które przy imporcie rejestrują haki (ustawHak…, zarejestruj…, sluchacze….push,
// przyNowejGrze …). Wynik dnia i meczu zależy od tego, czy hak jest zarejestrowany (np. silnikSymulacja: mecze tła), więc
// wszystkie muszą być wczytane, zanim gra zasymuluje pierwszy dzień — każdą drogą: Kontynuuj, nowa kariera menedżera,
// kreator zawodnika, wczytanie z pliku. Każda z nich ładuje najpierw ui/silnikGry.ts, który importuje ten plik.
// Większość haków jest już w domknięciu silnikGry przez sezon/zapis; tu są te, które wcześniej wczytywał dopiero ekran
// albo osobna ścieżka. Strażnik: tester, sekcja 279 (graf importów — każdy moduł z hakiem w domknięciu ui/silnikGry.ts).
import "./karieraZawodnika/rynek"; // ustawHakZmianyKlubu — zmiana klubu zawodnika (karieraZawodnika/dzien, klubyUefa)
import "./karuzelaTrenerska/bezPracy"; // ustawHakBezPracy — trener bez pracy po upadłości klubu (nadzorFinansowy/trener.ts)
import "./generatorRozmow/charakter"; // przyNowejGrze — pamięć charakteru rozmów
import "./generatorRozmow/tematyOsobiste"; // przyNowejGrze — pamięć tematów osobistych
import "./porownanieZawodnikow"; // przyNowejGrze — lista porównania
import "./wyszukiwarka"; // przyNowejGrze — ostatnie wyszukiwanie
