# Tester rozbudowy sztabu (#1153)

`npx tsx scripts/sztab-rozbudowa/tester.ts [probka|wplyw|migracja|sezony|wszystko] [--sezony N] [--ziarna 7,11]`

- probka: obsada 6 szczebli (Ekstraklasa → klasa B), hierarchia, widełki etatów, limity ról, wymogi licencyjne,
  wpływ, sztaby klubów AI, rynek (DNA), trenerzy grup młodzieżowych; brak NaN i angielskich wtrąceń.
- wplyw: malejące zwroty, staże, odmowa ponad limit; migracja: stary zapis v1 → v2 (zapisZTekstu, determinizm/hotseat);
  sezony: bot kilku sezonów ze statystyką zdarzeń.
Długie przebiegi: przez `kolejka.sh ciezka`.
