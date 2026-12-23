# Pomiar wydajności AI 3D (G6-66)

```
npx tsx scripts/mecz3d-ai/wydajnosc/przygotuj.mts SCENA.json   # scena: 60 migawek, 22 zawodników + sędziowie
node scripts/mecz3d-ai/wydajnosc/uruchom.cjs SCENA.json         # Chromium: komputer ×1, iPhone ×4, Android ×6
```

Rozgrzewka 500 ticków (odrzucone), potem 5 przebiegów, wynik = mediana (+ rozrzut min–max). A/B: ta sama SCENA.json dla obu
wersji kodu, przebiegi na zmianę, pod `flock`.

Pomiar 23.12 (fa6f06924…185ae3477, 3 uruchomienia), mediana ms/tick zawodników:

| | komputer ×1 | iPhone ×4 | Android ×6 |
|---|---|---|---|
| bez rozgrzewki, 1 przebieg (wcześniej) | 0,21–0,39 | 0,74–1,48 | 0,89–2,13 |
| z rozgrzewką, mediana z 5 | 0,08–0,12 | 0,39–0,68 | 0,53–0,59 |

Sędziowie: 0,004–0,033 ms/tick. Dławienie CPU w Chromium daje na ×4 większy rozrzut niż na ×6. Do porównań A/B najlepiej
nadaje się Android ×6.
