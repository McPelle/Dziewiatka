# Tester rozbudowy sztabu (#1153)

`npx tsx scripts/sztab-rozbudowa/tester.ts [probka|wplyw|migracja|sezony|wszystko] [--sezony N] [--ziarna 7,11]`

- probka: obsada 6 szczebli (Ekstraklasa → klasa B), hierarchia, widełki etatów, limity ról, wymogi licencyjne,
  wpływ, sztaby klubów AI, rynek (DNA), trenerzy grup młodzieżowych; brak NaN i angielskich wtrąceń.
- wplyw: malejące zwroty, staże, odmowa ponad limit; migracja: stary zapis v1 → v2 (zapisZTekstu, determinizm/hotseat);
  sezony: bot kilku sezonów ze statystyką zdarzeń.

Etap 2 (łatka 1.7):
- probka/migracja/sezony sprawdzają spójność kadry akademii z modułem licencji (lista2Reszta): I trenerzy grup objętych
  wymogami (Ekstraklasa, CLJ) to te same osoby (id, DNA, licencja), koordynator szkolenia = koordynator akademii w sztabie;
  kadra istnieje od startu kariery i po wczytaniu zapisu sprzed 1.7.
- wplyw: krzywa I trenera grupy i kolejnych asystentów (malejące zwroty), kurs licencyjny (rok praktyki, czas, koszt)
  na trzech szczeblach.
- sezony: zliczenia nowych zdarzeń — kartkaTrenera/asystentNaLawce, podwyzka (po serii zwycięstw), awansAkademia,
  kursAkademii, goscReprezentant.
Długie przebiegi: przez `kolejka.sh ciezka` (np. `sezony --sezony 2 --ziarna 7,11,23`).
