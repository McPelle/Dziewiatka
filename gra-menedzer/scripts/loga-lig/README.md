# Emblematy lig regionalnych (IV liga → klasa C, 16 województw)

```bash
cd gra-menedzer
npx tsx scripts/loga-lig/lista.ts [--woj małopolskie] [--braki] [--krotko] [--json]   # każda liga/grupa: skąd emblemat
python3 scripts/loga-lig/arkusz.py KATALOG [woj …]                                   # arkusz kontrolny (ciemne + jasne tło)
```

`lista.ts` czyta ligi z `src/data/sciezki.ts` i dobiera emblemat dokładnie jak gra (`src/ui/logaLigGen.ts` → klucze
`src/ui/logoKlucz.ts`). Kategorie: **oryginał ligi** (oficjalny emblemat rozgrywek), **znak podokręgu** (oficjalny znak
organizatora grupy — podokręgu/OZPN), **znak ZPN** (rozgrywki bez własnego emblematu — znak wojewódzkiego związku),
**generowany** (brak oryginału; dziś tylko ścieżka domyślna „IV liga”/„Klasa A”… — plakietka w `LogoLigi.tsx`).
`--json` zapisuje `lista.json` (atomowo) dla `arkusz.py`.

Nowe oryginały dopisuje się w tabeli `EMBLEMATY` w `scripts/herby-logotypy/logotypy.py` (pobranie z pamięcią
podręczną, wycięcie tła, zapis atomowy `assets/ligi/*.png`, wygenerowanie `src/ui/logaLigGen.ts`, źródła w
`scripts/herby-logotypy/dane/zrodla_logotypow.json`). Emblemat z `logaLigGen.ts` ma w grze pierwszeństwo przed znakiem ZPN.

## Gdzie szukano (2026-12)

Strony ZPN i ich biblioteki mediów (publiczne `wp-json/wp/v2/media?search=…`): mzpn.pl, wielkopolskizpn.pl, szpnkielce.pl,
slzpn.pl, podkarpackizpn.pl, malopolskizpn.pl + 14 podokręgów *.malopolskizpn.pl, lubuskizpn.pl (+ strony 6 podokręgów),
lzpn.pl (Lublin), lzpn.org (Łódź), kpzpn.pl, wmzpn.pl, pomorski-zpn.pl, zzpn.pl, podlaskizpn.org; wyszukiwarka WWW.
Bez Facebooka, bez logowania, uczciwy User-Agent (`scripts/wojewodztwa/wspolne.py`), pamięć podręczna i odstępy.
Odrzucone: herby miast na stronach podokręgów LZPN (to nie znaki rozgrywek, 150 px), sam znak firmy sponsora
(np. Bank Spółdzielczy w Bielsku Podlaskim — logotyp banku, nie emblemat ligi), grafiki-banery z tabelami.

## Kontrast emblematów (logo nigdy nie zlewa się z tłem)

```bash
python3 -I scripts/loga-lig/kontrast.py [--raport] [--arkusz KATALOG] [--sprawdz]
npx tsx scripts/loga-lig/test-kontrast.ts      # każda liga w grze ma wpis
```

Decyzja gracza: emblematy lig i ZPN w UI są ZAWSZE BEZ TŁA (bez kafelków). Generator dla każdego `assets/ligi/*.png`
liczy kolory sylwetki (pierścień ~3 px przy krawędzi alfy) i całego logo i sprawdza kontrast WCAG z ciemnym tłem UI
(`#0f1a2e`). Gdy sylwetka ma < 3:1 (np. czarny napis „1 LIGA” śląska), logo dostaje jasną poświatę `halo` o sile
`hs` 1–3 (na webie `(hs+1) × drop-shadow 0,7 px`). Dodatkowo dobiera tło/obrys plakietki (kość słoniowa/biel/granat/grafit,
≥ 3:1) — używane tylko przez naszywki na strojach (`tloNaszywki` w `src/ui/naszywkiObraz.ts`). Zapis:
`src/data/kontrastLogoLig.ts` (atomowo) + mapy nazwa ligi / wzór / klucz zasobu → plik. Uruchamiany automatycznie na końcu
`scripts/herby-logotypy/logotypy.py`. W grze: `<LogoLigi … plakietka />` (w `LogoLigi.tsx` plakietka = samo logo bez kafelka, pilnuje strażnik „herb-tlo” → samo logo
+ poświata); logo bez wpisu mierzone w przeglądarce canvasem (`src/ui/kontrastLogo.ts`, cache), a gdy się nie da — jasna poświata.
`--arkusz` rysuje każde logo na granacie UI bez i z poświatą.
