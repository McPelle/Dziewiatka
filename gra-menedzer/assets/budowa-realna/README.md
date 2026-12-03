# Prawdziwy wzrost i waga osób (Ekstraklasa → II liga, trenerzy, sędziowie)
Pliki JSON, jeden na zakres (ekstraklasa.json, i-liga.json, ii-liga.json, trenerzy.json, sedziowie.json).
Format: { "Imię Nazwisko|DD.MM.RRRR": { "w": 183, "k": 78, "zw": "URL źródła wzrostu", "zk": "URL źródła wagi" } }
Gdy brak daty urodzenia: klucz "Imię Nazwisko|klub:<nazwa klubu w grze>" (trenerzy/zawodnicy) albo "Imię Nazwisko|sedzia".
Tylko dane pewne, z publicznego źródła. Brak pola = brak danych (gra generuje z DNA).
