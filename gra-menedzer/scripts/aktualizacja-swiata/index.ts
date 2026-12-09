// scripts/aktualizacja-swiata/ to WSPÓLNA BIBLIOTEKA dwóch osobnych programów (README.md w tym katalogu):
//   • scripts/transfery-roszady/index.ts — program transferów i roszad (Ekstraklasa, I i II liga: zawodnicy, trenerzy, sztaby)
//   • scripts/nowy-sezon/index.ts        — program nowego sezonu (awanse, spadki, baraże, nowe ligi i kluby z pełnymi danymi)
// Ten plik niczego nie uruchomi — tylko wskazuje właściwy program.
console.log(`To wspólna biblioteka. Uruchom jeden z dwóch programów:
  npx tsx scripts/transfery-roszady/index.ts pomoc   — transfery i roszady (migawki w oknie, scalenie po zamknięciu okna)
  npx tsx scripts/nowy-sezon/index.ts pomoc          — nowy sezon (--sezon 2027/28, 2028/29, …)`);
process.exit(2);
