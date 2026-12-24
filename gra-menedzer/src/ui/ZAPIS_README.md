# Zapis gry (ui/zapis.ts + ui/zapisOdporny.ts)

KROK 0 — źródła: funkcja techniczna (zapis stanu gry), bez przepisów piłkarskich; nic w grze się nie zmienia.

* Format zapisu bez zmian: czysty JSON `StanGry` (autozapis, sloty, plik eksportu). Stare zapisy wczytują się jak dotąd.
* **P117 (2.1.18)** — `zapisOdporny.ts` (magazyn abstrakcyjny: IndexedDB na webie, AsyncStorage natywnie, pamięć w testach):
  * zapis z potwierdzeniem: `…-nowy` (roboczy) → klucz główny → `…-znacznik` (długość + suma FNV-1a) → usunięcie roboczego;
  * odczyt: główny (znacznik zgodny albo brak znacznika i poprawny JSON) → roboczy → pierścień autozapisów → dawna kopia;
  * pierścień: co 10. autozapis kopia do jednego z 3 miejsc (`menedzer-auto-0…2` / `zawodnik-auto-0…2`, indeks `…-auto-indeks`);
    w „Wczytaj grę” lista „Wcześniejsze autozapisy”; tryb „jeden zapis” (Legendarny) odmawia wczytania jak przy slocie;
  * uszkodzony indeks slotów → odbudowa z kluczy `menedzer-slot-*` / `zawodnik-slot-*`;
  * eksport dowolnego slotu do pliku z listy (bez wczytywania gry); import jak dotąd (plik / schowek).
* Kariera menedżera i zawodnika (mecz symulowany i grany) — te same funkcje, inny prefiks kluczy. Parytet: sekcja 91.
