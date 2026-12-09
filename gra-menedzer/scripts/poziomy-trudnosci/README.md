# Poziomy trudności — tester i zrzuty (#1159)

- `nice -n 15 env NODE_OPTIONS=--max-old-space-size=3500 npx tsx scripts/poziomy-trudnosci/tester.ts [--sezony 1] [--ziarna 11,22,33] [--szczeble 1,4,9] [--poziomy latwy,legendarny]`
  — kariery botem (`scripts/testy-gry`: startKariery + Bot) na każdym poziomie i ziarnie, szczeble Ekstraklasa / III liga /
  najniższa klasa. Wypisuje pkt/mecz, kasę start→koniec, średnie zaufanie zarządu i kibiców, zwolnienia, awanse, liczbę
  wiadomości smaczków; sprawdza NaN, zapis i wczytanie, migrację „normalny” → „sredni”, obniżanie (tylko w dół) oraz
  monotoniczność średnich (trudniej ⇒ mniejszy budżet, niższe zaufanie, nie więcej punktów). `--probka` — szybkie sprawdzenie (40 dni).
- `bash scripts/studio-grafiki/szybki.sh $S/poziomy-trudnosci/szybki && node scripts/poziomy-trudnosci/zrzuty.mjs [--profil iphone|android]`
  — zrzuty DPR 2: wybór poziomu w nowej karierze (Średni, Legendarny z „jeden zapis”, tabela różnic, Łatwy) i panel w Więcej
  (przed i po obniżeniu) → `$S/poziomy-trudnosci/<profil>/`.
