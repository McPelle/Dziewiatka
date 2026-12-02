# Generator transmisji i komentarza — tester

Moduł: `src/engine/generatorTransmisji/`.

| Plik | Co robi |
|---|---|
| `typy.ts` | typy: medium, głosy, stan transmisji, studio, pamięć fraz |
| `media.ts` | kto transmituje (wg szczebla) i kto komentuje (deterministycznie z ziarna) |
| `frazy.ts` | bank fragmentów zdań (okrzyki, opisy goli, konteksty, reakcje ekspertów, wypełniacze) |
| `los.ts` | losowanie z pamięcią fraz: bez powtórek w meczu i w kolejnych meczach |
| `kontekst.ts` | odmiana nazwisk i drużyn (`odmiana.ts`), tabela, seria, fakty i ciekawostki |
| `komentarz.ts` | komentarz na żywo: czyta przyrost zdarzeń meczu i składa wypowiedzi dwóch głosów |
| `statystyki.ts` | plansze statystyk TV |
| `studio.ts` | studio przed meczem (zapowiedź, składy, klucz, typ) i po meczu (oceny, zawodnik meczu, analiza, nagłówki) |

## Media wg szczebla

- **Ekstraklasa**: ogólnopolska telewizja (wymyślona stacja: „Murawa Sport”, „Kanał Stadion” albo „TV Narożnik”; stacja zmienia się z sezonem), sprawozdawca i ekspert.
- **I liga**: regionalne „Pasmo <Województwo>”.
- **II–III liga**: stream klubowy gospodarza, z sympatią dla „naszych”.
- **IV liga, V liga, okręgówka**: lokalne radio („Radio <Słowo> <Miasto>”). Część okręgówek prowadzi zamiast tego relację tekstową.
- **Klasa A**: relacja tekstowa na profilu klubu, pod nią komentarze kibiców (wulgaryzmy maskowane).
- **Klasa B i C**: kibic z telefonem spod barierki, obok niego szwagier.

Osobowości: sprawozdawca może być emocjonalny, rzeczowy, poeta albo gawędziarz. Ekspert może być taktykiem, zrzędą, luzakiem, byłym napastnikiem albo byłym bramkarzem. Każdy ma swoje powiedzonko, którego używa oszczędnie.

## Uruchomienie

```
npx tsx scripts/transmisja/test.ts [poziomy=1,4,5,7,8] [meczów=2] [--cicho]
DEBUG=1 npx tsx scripts/transmisja/test.ts 1,2,3,4,5,6,7,8,9 4 --cicho   # lista powtórzeń między kolejnymi meczami
```

W każdej serii drugi mecz po 60. minucie jest dogrywany hurtem, tak jak przycisk „Dograj do końca”.

## Integracja

- `src/ui/MeczNaZywo.tsx` ma zakładkę „🎙 Transmisja”. `startTransmisji` jest wołane przy otwarciu ekranu, a `krokTransmisji` po każdej minucie i po dograniu meczu.
- Stan transmisji jest zapisywany w `MeczLive.transmisja`, więc przeżywa zapis i wznowienie meczu.
- Pamięć fraz między meczami jest w `StanGry.transmisja`. Migracja w `zapis.ts` to krok „transmisja”; dla starych zapisów pamięć tworzy się pusta.
