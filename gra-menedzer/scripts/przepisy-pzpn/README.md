# Przepisy PZPN — tester

Moduł `src/engine/przepisyPzpn/` zbiera realia przepisów PZPN i ZPN na sezon 2026/27, których wcześniej w grze brakowało albo były tylko opisane:

| Plik | Co robi |
|---|---|
| `reformaPkr.ts` | Reforma lig na Podkarpaciu od 2027/28: V liga w dwóch grupach między IV ligą a czterema okręgówkami (okręgówka Dębica znika). Szczebel jest wstawiany przy przełomie sezonów 2026/27 → 2027/28 (hak w `sezon.ts`). Skład V ligi tworzą spadkowicze z IV ligi i miejsca 2–6 okręgówek, a z Dębicy dwie najlepsze drużyny z powiatów danej grupy. Później obowiązują stałe zasady: z IV ligi spadają 16.–18., a z V ligi i okręgówki 15.–16. |
| `licencjaCykl.ts` | Procedura licencyjna na obecny szczebel (Ekstraklasa, 1., 2. i 3. Liga): wniosek do 31 marca, decyzja komisji pod koniec kwietnia (licencja bez nadzoru, z nadzorem infrastrukturalnym lub finansowym, albo odmowa), odwołanie w maju. Licencja warunkowa oznacza 5 punktów ujemnych w nowym sezonie. |
| `kartki.ts` | Kierownik drużyny ostrzega, komu kolejna żółta kartka da pauzę. Progi pochodzą z generatora dyscypliny. |
| `przerwany.ts` | Mecz przerwany przez sędziego (burza, mgła, śnieg, ulewa, awaria światła) jest dokończony od minuty przerwania. Koszt ponosi gospodarz, a decyzję podejmuje DRK PZPN albo wydział gier ZPN. |
| `ekonomia.ts` | Cennik dnia meczowego: bilety ulgowe i rodzinne oraz piwo do 3,5% (nie na meczach podwyższonego ryzyka). Rozbicie płac na składki ZUS, składkę zdrowotną i PIT. |
| `rejestr.ts` | Rejestr wszystkich przepisów z punktów A i B planu (gdzie są w kodzie, źródło, czy pewne) oraz teksty dla gracza do ekranu „Przepisy i regulaminy” (bez źródeł). |
| `index.ts` | Hak po kolejce, wołany z `pzpnCykl.pzpnPoKolejce`. |

Poza modułem:

- **Tabela 1., 2. i 3. Ligi** (`swiat.ts`, funkcja `tabelaLigi`): mecze bezpośrednie liczą się dopiero po rozegraniu wszystkich meczów między zainteresowanymi drużynami (Regulamin rozgrywek 1./2./3. Ligi, art. 10 ust. 3 pkt 3).
- **Kaucja protestu** (`wydzialGier.ts`): 1000 zł w 1.–3. Lidze.
- **Ekran** `src/ui/przepisy/PrzepisyPzpn.tsx` (Więcej → Rozgrywki → Przepisy i regulaminy).
- **Migracja zapisu** (`ui/zapis.ts`, krok „przepisy pzpn”).

## Uruchomienie

```
npx tsx scripts/przepisy-pzpn/tester.ts [--sezony 3] [--sciezek N] [--ziarno 4242]
```

Tester sprawdza:

1. **Reformę na Podkarpaciu.** Na wszystkich 21 ścieżkach podkarpackich symuluje sezony 2026/27–2029/30 i sprawdza:
   - V liga jest na 6. szczeblu i ma 16 drużyn, a okręgówka ma około 16;
   - lig jest o jedną więcej;
   - poziom każdego klubu odpowiada szczeblowi jego ligi i żaden klub nie gra w dwóch ligach;
   - `wymiana` i `rozmiaryStart` zgadzają się z liczbą lig;
   - reguły granic IV→V i V→okręgówka są poprawne;
   - reforma zostaje nałożona tylko raz.
2. **Tabelę.** W 2. Lidze przed rewanżem decyduje bilans bramek, a po komplecie meczów bezpośrednich decydują te mecze. W Ekstraklasie i ligach ZPN mecze bezpośrednie liczą się od razu.
3. **Licencję.** Klub bez długów przechodzi przez wszystkie etapy i dostaje licencję. Klub zadłużony dostaje odmowę, potem licencję warunkową i 5 punktów ujemnych w nowym sezonie (nałożonych raz). Klub z ligi ZPN nie przechodzi procedury PZPN.
4. **Ostrzeżenia kartkowe.** Pojawiają się przy 3 i 7 żółtych kartkach i nie powtarzają się.
5. **Mecz przerwany.**
   - Zdarza się rzadko (około 0,5%) i deterministycznie.
   - Wynik w chwili przerwania nie przekracza wyniku końcowego.
   - Koszt ponosi tylko gospodarz.
   - Ta sama kolejka nie jest rozliczana dwa razy.
6. **Cennik.** Piwo jest zakazane w derbach, a ulgi zmniejszają wpływy.
7. **Rejestr.** Każdy plik z `REJESTR` istnieje, a teksty dla gracza na każdym szczeblu nie zawierają źródeł, URL-i, numerów uchwał ani pustych wartości (wzorce z `scripts/bez-zrodel`).

Kod wyjścia 1 oznacza błędy. Uzupełnia go `scripts/regulaminy-zpn/tester.ts --woj podkarpackie --sezony 4`, który sprawdza awanse i spadki po reformie. Sezon przejściowy jest tam pomijany.
