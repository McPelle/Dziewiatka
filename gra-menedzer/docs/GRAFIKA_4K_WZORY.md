# Wzory z natury (grafika 4K)

Krótko: jak to wygląda naprawdę, zanim powstanie w grze. Własne słowa, bez zdjęć i bez wzorów prawdziwych producentów.
„?” — liczba z jednego źródła albo z oceny, niepotwierdzona.

## Podeszwy butów (5.8, 5.14)
- **Obrys:** szeroki przód, wyraźnie węższy łuk (talia 65–70% przodu — wymóg odbioru), pięta węższa od przodu, czubek przesunięty ku dużemu palcowi.
  Najszersze miejsce ok. 64% długości od pięty, środek pięty ok. 25% (?). [US 5661864 — kopyto obuwnicze](https://patents.google.com/patent/US5661864), [opis punktów kopyta](https://www.slideshare.net/slideshow/last-instruction-final-completion-teddy/4487410) (?)
- **FG (sucha trawa):** 10–14 lanych kołków, stożki i ostrza, pod przodem stopy i pod piętą; 10–12 mm (?).
  **SG (mokra, miękka):** 6–8 metalowych wkrętów, bywa mieszany z lanymi; metal zakazany na wielu sztucznych boiskach.
  **AG (sztuczna):** dużo krótkich, wydrążonych stożków, 8–10 mm (?). [Podeszwy](https://www.footballboots.co.uk/soleplate.html), [kołki](https://www.footballboots.co.uk/studs.html), [przewodnik po podeszwach](https://www.sportsdirect.com/the-zone/football/which-soleplate-gives-the-best-grip), [kołki na sztuczną](https://www.unisportstore.com/blog/33041-stud-configuration-guide-football-boots-for-artificial-grass-ag) (?)
- **TF:** kilkadziesiąt gumowych ząbków. **Halówki:** płaska guma, koło obrotu pod przodem stopy, rowki zgięcia, jodełka albo sześciokąty; guma karmelowa, biała lub czarna.
  [Badanie 100 par halówek](https://update.library.uitm.edu.my/Record/2-s2.0-85139171640/Details), [projekt podeszwy](https://futbolemotion.com/en/guiamaterialdeportivo/zapatillas/suela/diseno)
- **W grze:** `engine/generatorKorkow/podeszwaModelu.ts` — układ na model buta, kolory na parę; siatka `ui/three/podeszwy4k.ts`.

## Brwi i spokojna mina (3.8, 6.3)
- Męska brew jest **płaska i niska**, leży na brzegu oczodołu; szczyt w zewnętrznych 2/3 szerokości, szerokość ok. 47 mm. [Badanie 300 modeli](https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_miscellaneous_2771635744)
- **Niski początek brwi i wysoki szczyt z boku dają gniewną minę** — to był błąd dawnej farby brwi. [Kształt i położenie brwi](https://pubmed.ncbi.nlm.nih.gov/25348339/), [pożądany kształt u mężczyzn](https://vivo.weill.cornell.edu/display/pubid20231595)
- Wysokość środka brwi u mężczyzn ok. 19 mm od dolnego brzegu rogówki (?).
- **W grze:** początek brwi prawie na wysokości łuku, ogon niżej; kąt, łuk i nawykowe mrużenie z DNA; głowa w pozach spoczynkowych patrzy przed siebie.

## Fryzury piłkarzy (4.1–4.6)
- Najczęściej cieniowane boki (od skóry do kilku mm) i dłuższa, teksturowana albo kręcona góra 5–7 cm; do tego maszynka, przedziałek, zaczes, warkoczyki przy głowie i dredy.
  [Fryzury mundialu 2026](https://modernbarber.co.uk/top-football-world-cup-hairstyles-2026), [przewodnik po cięciach](https://haircutinspiration.com/soccer-haircuts), [trendy, w tym warkoczyki](https://www.mrporter.com/en-om/journal/grooming/hair-microtrends-men-25467668) (długości ?)
- Włosy rozchodzą się od **wiru na czubku**, tył i boki leżą w dół; długość rośnie **płynnie** od karku i skroni ku górze — brak półki. Włosy zbiegają się w kępki, brzeg nad czołem jest nierówny.
- **W grze:** `wlosy/fryzKrotka.ts` (cechy fryzury z DNA), `wlosy/karty.ts` (kępki, warstwy, loki, dredy i warkoczyki jako bryły, afro ze sprężynek), ruch długich włosów `ruchWlosow`.

## Koszulka i spodenki: brzeg, długość, układ na ciele (5.5–5.7)
- Dół dzianiny wykańcza się **pojedynczym podwinięciem ze szwem na dwie igły**: na prawej stronie dwie równoległe linie ściegu, na lewej splot podobny do owerloku.
  [Maszyna do ściegu drabinkowego](https://www.seamwork.com/articles/a-guide-to-coverstitch-machines), [podwijanie koszulki](https://www.brother-usa.com/blogs/stitching-sewcial/coverstitch-hems-for-shirts); w strojach piłkarskich dwie igły na dołach i miejscach obciążonych: [o szyciu strojów](https://xteamwear.com/blogs/decoration/the-invisible-strength-why-stitching-is-the-secret-to-a-long-lasting-soccer-kit). Szerokość podwinięcia ok. 2 cm i odstęp igieł 6 mm (?).
- Koszulka meczowa w wersji zawodniczej bywa z tyłu dłuższa: [poradnik produkcji strojów](https://ystarwear.com/?p=10833). U nas dół jest równy.
- Spodenki piłkarskie sprzedaje się z nogawką **5–7 cali od kroku** (13–18 cm): 5 cali to połowa uda, 7 cali kończy się kilka cali nad kolanem. [Spodenki 7 cali](https://www.soccer.com/buy/7-inch-inseam-athletic-shorts), [przewodnik długości](https://amundsen.com/en-GB/highlights/field-short-lenght-guide). Osobnej długości dla futsalu i plaży nie znalazłem (?).
- Tkanina **rozpina się między wypukłościami ciała**: widać barki, klatkę i brzuch jako całość, nie widać pępka, mięśni brzucha ani sutków. Na podniesionym udzie dół koszulki leży na nodze i marszczy się, nie wchodzi pod spodenki.
- **W grze:** `strojGladki4k.ts` — filtr morfów budowy na stroju (fala poniżej ok. 8 cm znika), rant 2,2 mm, dwie nitki 17 i 23 mm od brzegu, długość nogawki z dyscypliny, kroju kompletu i osoby (boisko 62–76% uda, hala i plaża 52–66%), dół koszulki układany na udzie w shaderze.

## Pot, para z ust, dłonie (3.9, 6.1)
- **Pot na twarzy:** najwięcej na czole (ok. 1710 g/m²/h przy dużym wysiłku), dużo mniej na brodzie (ok. 300) i policzkach (ok. 280). Najpierw błyszczący film, potem krople na czole i skroniach, na końcu strużki.
  [Mapa potu u sportowców](https://figshare.com/articles/journal_contribution/Body_mapping_of_sweating_patterns_in_male_athletes_in_mild_exercise-induced_hyperthermia/9348062), [streszczenie](https://pubmed.ncbi.nlm.nih.gov/21153660/)
- **Para z ust:** widać ją poniżej ok. 7°C, mocniej w wilgotnym powietrzu; obłok żyje 1–2 s, rusza z ust i zostaje za biegnącym. [Dlaczego widać oddech](https://www.mentalfloss.com/article/611491/why-you-can-see-your-breath), [warunki](https://sciencenotes.org/why-do-you-see-your-breath-when-its-cold/)
- **Luźna dłoń (2.4.0):** kształt zależy od ciążenia. Bez niego palce są zgięte o ok. 40° w nasadzie, 50° w stawie środkowym i 35° w końcowym; w dłoni zwisającej przy udzie tylko o ok. 20°, 20–25° i 1–12°, bo ciężar palców je prostuje. Palce leżą prawie równolegle, kciuk blisko wskazującego.
  [Neff, Seidel, Modeling Relaxed Hand Shape for Character Animation (AMDO 2006, tabela 2)](https://www.cs.ucdavis.edu/~neff/papers/amdo_06_NeffSeidel.pdf) — jedna badana osoba; ten sam artykuł podaje za NASA rozrzut między ludźmi 21–60°. Nadgarstek lekko wyprostowany (ok. 16°): [pozycja spoczynkowa dłoni](https://yadda.icm.edu.pl/baztech/element/bwmeta1.element.baztech-785f4b91-56ad-477b-8b98-36d5dc7e344c/c/Lee.pdf).
- **Dłoń w geście i na czymś (?):** bieg ze zgiętym łokciem — półzamknięta; ręka uniesiona — otwarta; na biodrze palce obejmują przód kurtki, kciuk idzie w górę wzdłuż pasa; na udzie płasko, na kolanie palce opadają za rzepkę. Sędzia trzyma kartkę jak klucz (kciuk na boku wskazującego), asystent chorągiewkę prawie wzdłuż przedramienia, gwizdek siedzi na palcu i trafia do ust dłonią zwróconą do twarzy. Kąty tych ułożeń to ocena ze zdjęć meczowych.
- Wnętrze dłoni ciemnej skóry jest wyraźnie jaśniejsze i bardziej różowe niż grzbiet (?).
- **W grze:** `twarzSkora4k.ts` (film, krople, strużki), `skoraJednolita.ts` (połysk rąk i nóg, wnętrze dłoni), `pogodaSwiatlo/paraZUst.ts` (9 miękkich kłębków na wydech), ułożenie dłoni `dlonie.ts`, przedmioty w dłoniach `chwyty.ts`.

## Nawierzchnia pod butem i piłką (2, 5.8, etap „żywa nawierzchnia”)
- **Trawa:** nacisk kładzie źdźbła w stronę ruchu; zużycie to zgniecenie, rozdarcie i ścięcie blaszek. [Badania zużycia, Rutgers](https://turf.rutgers.edu/wp-content/uploads/2023/03/proceedings-2010-245.pdf). Czasu, po jakim wstaje jedno źdźbło, nie znalazłem: sucha ok. 3 s, mokra ok. 7 s to ocena (?).
- **Wyrwana darń:** na boisku na piasku ze wzmocnieniem włóknem dziury są rzadkie, zostają **płytkie rysy i bruzdy**; po meczu wciska się je z powrotem. [Boisko Preston](https://www.pitchcare.com/blogs/news/a-new-surface-at-preston-north-end), [naprawa płyty](https://footballfoundation.org.uk/support-article/pitch-repairs-and-quick-fixes-problem-solving-for-groundskeepers). U nas: wślizg zostawia bruzdę z przebłyskami ziemi, na mokro ciemniejszą.
- **Sztuczna:** zasypka to najczęściej czarny granulat gumowy, a jego **rozprysk ma osobną próbę FIFA**. [Podręcznik prób](https://www.sporteimpianti.it/wp-content/uploads/2024/04/FIFA-TTM-I-Layout-v8.pdf), [badanie zasypek](https://link.springer.com/article/10.1007/s12283-026-00542-x). Wysokość rozprysku 5–15 cm to ocena (?).
- **Piasek:** co najmniej 40 cm, przesiany, bez kamyków. [FIFA o plaży](https://inside.fifa.com/news/brief-guide-to-beach-soccer-rules). Dołek po stopie 3–5 cm z wałem dookoła, świeże dno ciemniejsze, bo spod wierzchu wychodzi wilgotny piasek (?).
- **Parkiet:** pot zmniejsza przyczepność, więc **mokre miejsca wyciera się od razu ręcznikiem albo mopem**. [Parkiet w meczu](https://www.hoopsking.com/how-to-clean-a-gym-floor), [mopy do potu](https://h2igroup.com/products/sweat-mops/); gumowe podeszwy zostawiają osad i smugi: [podłogi sportowe](https://www.kaercher.com/us/en/commercial/know-how/cleaning-sports-facilities-c5535).
- **W grze:** `ui/three/zywaNawierzchnia/` — jedna mapa śladów na całe boisko (bez losowania, z dziennikiem dla powtórek), cząstki liczone z czasu meczu, odciski kołków w układzie podeszwy tej pary; podgląd `scripts/grafika4k/nawierzchnia3d.ts`, test `scripts/grafika4k/nawierzchnia.ts`.

## Sylwetka: wzrost i waga (OD55, barki, proporcje głowy)
- Dane: ANSUR II (4082 mężczyzn, 1986 kobiet, publiczne: https://www.openlab.psu.edu/datasets/ansur2/) — z nich własne wzory „miara = M · (wzrost/180)^a · (waga/75)^b” w `src/engine/miaryCiala.ts`; rozrzut osobniczy 3–7%.
- Mężczyzna 180 cm / 75 kg: barki 48,5 cm, klatka 98, biodra 33 (szerokość), udo pod pośladkiem 57, łydka 37, szyja 38, głowa 15,2 × 19,9 cm. Barki rosną z wagą (waga^0,36), prawie nie ze wzrostem — wysoki i lekki ma je wąskie.
- Piłkarze Serie A (n = 184, https://pmc.ncbi.nlm.nih.gov/articles/PMC10975034/): 183,9 cm, 79,2 kg, pas 75,9, biodra 93,4, udo 54,8, łydka 37,5, ramię 29,0 (napięte 32,5) — przy tej samej wadze węższy pas i smuklejsze ramiona.
- Model przed poprawką (184 cm / 79 kg): barki 57,4 cm (+17%), ramię 37,2 (+24%), szerokość bioder 40,2 (+22%), stawy biodrowe 24 cm od siebie (u człowieka ok. 17). Po: wszystko w granicach kilku procent.
- Dłoń w staniu wisi 1–4 cm od uda; kąt ramienia zależy od szerokości bioder i barków. (?)
- Sprawdzian: `npx tsx scripts/grafika4k/miary.ts`; arkusz: `node scripts/grafika4k/arkusz3d.mjs osoby <plik> --sylwetki 1`.

## Twarz: miary, brwi, usta, oczy, krótkie włosy (3.8, 4.4, 4.5)
- **Mężczyźni ok. 22 lat (mm, zdjęcia 3D, n = 50):** nos 36,6 ± 3,3 szer. i 56,9 ± 4,5 wys., usta 51,1 ± 4,8, żuchwa 113,5 ± 6,2, siodełko nosa–broda 120,4 ± 8,2, oczy 32,5 między wewnętrznymi i 90,4 między zewnętrznymi kącikami. **Kobiety (n = 50):** nos 31,2, usta 47,3, żuchwa 107,6, oczy 31,4 i 86,6. [Badanie z Granady, tabela 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC6714104/)
- **ANSUR II, do 34 lat:** policzki 142,2 ± 6,3 (kobiety 133,6 ± 5,5), siodełko nosa–broda 122,4 (112,8), ucho 63,4 (58,9). [Dane publiczne](https://www.openlab.psu.edu/datasets/ansur2/)
- **Brew mężczyzny jest płaska i niska:** dolny brzeg 11,2 mm, górny 19,8 mm nad źrenicą. [Goldstein, Katowitz 2005](https://read.qxmd.com/read/16052142/). Długość 47,3 ± 4,6 mm. [Badanie modeli](https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_proquest_miscellaneous_2771635744). Kobieca brew ok. 2 mm wyżej i bardziej łukowata (?).
- **Otwarcie oczu:** brzeg górnej powieki 3,66 ± 0,89 mm nad środkiem źrenicy, dolnej 5,24 ± 1,22 mm pod nim, szpara 8,9 ± 1,5 mm (dorośli, śr. 59 lat; młodsi szerzej (?)). [Badanie z Adelajdy, tabela 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC11697500/) W modelu powieka wisiała 1,5 mm nad źrenicą i każdy wyglądał na smutnego.
- **Typy twarzy** (owalna, kwadratowa, okrągła, pociągła, serce, diament, gruszka) rozróżnia stosunek szerokości czoła, policzków i żuchwy oraz długość brody. [Opis miar](https://bespokeunit.com/face-shapes/) Jak często się zdarzają (?). Obrys od policzków do żuchwy jest wypukły; zwężenie zaczęte pod kośćmi policzkowymi daje klin.
- **Zarost:** wąsy sięgają brzegu wargi i schodzą obok kącików ust do brody, pod dolną wargą po bokach kępki są rzadsze miejsca, policzki rzadsze niż broda, brzeg rzednie na 2–3 cm (?).
- **Łysienie:** włosy rzedną ku czubkowi na kilku centymetrach, nie kończą się równym paskiem (?). **Włosy upięte:** linia czoła z cienkich włosków, coraz gęstszych i dłuższych ku tyłowi (?).
- **Rzęsy mężczyzn** są krótsze i cieńsze niż w makijażu; z bliska widać pojedyncze włoski, nie wachlarz (?).
- **Usta w spoczynku są zamknięte,** oddycha się nosem; otwarte usta dopiero przy zadyszce.
- **Przedziałek** to cienka linia skóry (2–3 mm), włosy odchodzą od niej na obie strony (?).
- **Włosy cięte maszynką** (3–6 mm): widać pojedyncze włosy w jednym kierunku, przy czole rzadsze i cieńsze, bez kępek i płytek (?).
- **Plaster na nosie** leży na środku nosa, tuż nad skrzydełkami, i przylega do obu boków (?).
- **Model przed poprawką:** żuchwa 130 mm u każdego, brwi 25 mm nad źrenicą, suwak ust zmieniał je o 1 mm; u ok. 11% osób skóra pod okiem wchodziła w gałkę. Po: wszystkie miary w granicach normy, rozrzut jak u ludzi.
- **W grze:** `twarzMeczu/ksztaltTwarzy4k.ts` (poprawka bryły, typy twarzy, powieki, światło z kształtu osoby, zamknięte usta, skóra przed gałką), `twarzParametry.ts` (`WYRAZ`, `KOBIECE`), `wlosy/karty.ts` (krótki włos z odcinka pasma o swojej długości). Sprawdzian: `npx tsx scripts/grafika4k/miaryTwarzy.ts`.

## Oczy, piegi, opalenizna, loki, kołnierz (uwagi z 30.12.2026)
- **Kolory oczu Polaków** (1020 dorosłych): niebieskie i szare 52,5%, piwne 21,4%, brązowe 13,7%, zielone 12,5%. [Pośpiech i in. 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4912978). Południe Europy i Afryka: przewaga brązu (?).
- **Oko z bliska:** tęczówka ma ciemny brzeg, górną część przykrywa cień powieki i rzęs, białko nie jest białe (szarokremowe), blik jest mały i jeden (?).
- **Piegi** 1–3 mm, gęściej na nosie i policzkach, o różnej sile; **pieprzyki** 2–5 mm (?). **Mocna opalenizna** przyciemnia jasną skórę o kilkanaście procent i ociepla ją, ciemną prawie wcale (?).
- **Włosy afro i kręcone** (zdjęcia piłkarzy na Wikimedia Commons, tylko do porównania): gęsta, ciemna w głębi masa bez prześwitów skóry, loki widać na jej powierzchni i na obrysie; w kręconych pasma skręcają się po kilkanaście włosów razem w luźne zwoje 1–2 cm, w afro zwoje mają kilka milimetrów (?).
- **Kołnierz** przylega do szyi na całym obwodzie, bez widocznej skóry pod nim (ustalenie gracza).

## Barwa włosów, oko w słońcu, okulary, tarcza (30.12.2026)

- **Barwa włosów w pomiarach** (CIELAB): czarne L* 17,3, a* 1,8, b* 1,6; jasny brąz L* 32,6, a* 6,9, b* 14,4 — włos jest dużo mniej nasycony, niż się wydaje ([J. Soc. Cosmet. Chem. 46/4, tabela I](https://library.scconline.org/v046n04/3)). Nasz jasny brąz miał b* 27, więc szatyni w słońcu wyglądali na rudych. Rude zostają wyraźnie cieplejsze (?).
- **Oko na dworze:** słońce z góry zatrzymują brew, powieka i rzęsy, więc białko ma jasność skóry w cieniu, a nie bieli; niebo odbija się w tęczówce tylko w wąskiej szparze (?).
- **Okulary:** szkło ok. 50 mm szerokości, mostek ok. 18 mm, oprawka z tworzywa ok. 2 mm, metalowa ok. 1 mm; szkło węższe u dołu i ścięte od strony nosa (?).
- **Prewencja:** przezroczysta tarcza ok. 0,56 × 0,98 m trzymana pionowo przed lewą stroną ciała na przedramieniu, pałka w prawej garści, w kasku ciemna wyściółka między skorupą i głową, szyba sięga pod brodę (?).
- **W grze:** `twarzParametry.barwaWlosow3D`, `twarzMeczu/oslonaOka.ts`, `twarz3d.zbudujOkulary`, `rynsztunek3d.ts`.

## Twarz w świetle dziennym — porównanie z portretami (30.12.2026)
Zdjęcia CC0 ze StockSnap (tylko do porównania, nie ma ich w repo): młody mężczyzna w słońcu, mężczyzna o ciemnej karnacji w świetle rozproszonym, mężczyzna z pełną brodą, profil w świetle z boku.
- Usta: kąciki na jednej wysokości, linia ust cienka i miękka; spód górnej wargi w słońcu ciemniejszy, ale nadal czerwony (światło odbite od dolnej wargi).
- Oczy: w słońcu przymrużone, tęczówka ciemna, białko przygaszone cieniem powieki; blik mały albo niewidoczny.
- Skóra: odblask na nosie i czole szeroki i miękki, nie kreska. Szorstkość skóry 0,45–0,6 — liczby orientacyjne „?”.
- Włosy strzyżone maszynką: zarys gęsty od pierwszych 2–5 mm, prześwituje skóra głowy, kolor szarobrązowy, nie czarny.
- Krótka broda: rzadsza na policzkach, przerwa pośrodku wąsów (rynienka), pasemka jaśniejsze i ciemniejsze.

## Wargi z profilu, cień skóry w słońcu, najciemniejsza skóra (30.12.2026)
- Profil warg (18 lat, mężczyźni i kobiety, odległość od prostej podstawa nosa–broda): górna warga +4,0 mm, dolna +3,0 mm, bruzda pod dolną wargą ok. −3 mm. Źródło: PMC8683052 („Longitudinal study of cephalometric soft tissue profile traits between the ages of 6 and 18 years”). W modelu było +3,9 / −1,0 / −5,1, a styk warg leżał 7 mm za górną — dlatego górna warga ginęła w cieniu, a dolna świeciła jak półka. Samo przesuwanie dolnej wargi do normy dawało usta „w dzióbek”, bo prawdziwy błąd był w bryle: górna warga była daszkiem (brzeg 7,7 mm przed stykiem), dolna miała szpic „V”, a linia ust była prosta. Teraz brzeg górnej jest cofnięty, jej dół i styk wysunięte: +2,3 / −0,3 / −3,4, styk 3 mm za górną (300 Polaków z DNA).
- Wysokość czerwieni dolnej wargi 9,5 ± 1,7 mm (PMC6714104, tabela 2); w grze 10,0 ± 1,4.
- Cień na jasnej twarzy w słońcu: ta sama barwa co w świetle, tylko ciemniejsza — ani zielona, ani ceglasta. Nasycenie spada razem z jasnością (granica w teście `kolorSkory`: nasycenie w słońcu × (L cienia + 16) / (L słońca + 16) + 1), kąt barwy 30–68°. Na zdjęciach cień bywa chłodniejszy od niebieskiego nieba, odbicie trawy widać najwyżej pod brodą „?” (ocena ze zdjęć, bez pomiaru).
- Najciemniejsza skóra (przedramię od wewnątrz, 101 osób „Black or African American”): L 47,3 ± 7,7, a 9,4 ± 1,1, b 20,1 ± 2,1 — kąt barwy ok. 65°, więc brąz, nie rudy i nie szary. Źródło: PMC3465481.
- Krótkie boki i jasny zarost: włos 0,05–0,1 mm, z 1–2 m widać cienkie pasma w kierunku włosa i skórę między nimi, nie plamki „?”.

## Tęczówka, proporcje twarzy, plaster na nosie, czarne włosy (30.12.2026)
- **Tęczówka w dzień:** kolor widać z odległości rozmowy i na zbliżeniu telewizyjnym; ciemny jest tylko wąski brzeg (rąbek) i źrenica. Źrenica w słońcu ma 2–4 mm przy tęczówce ok. 12 mm, wieczorem przy reflektorach jest większa (?). Kolory Polaków: wyżej, „Kolory oczu Polaków”.
- **Kształt ust z przodu** (zdjęcia CC0 ze StockSnap, tylko do porównania): linia styku faluje — guzek górnej wargi opada pośrodku, obok linia się podnosi; jest miękkim cieniem, nie krawędzią. Górna czerwień to łagodny łuk z łukiem Kupidyna, nieco niższa i ciemniejsza od dolnej. Dolny brzeg dolnej wargi to łuk „U” zwężony ku kącikom.
- **Linia włosów z bliska:** włosy nie zaczynają się równo — pierwsze 2–3 mm to pojedyncze, cienkie włoski (?).
- **Niebieskie oczy** są szaroniebieskie, zielone — szarozielone; czysty błękit wygląda jak szkła kontaktowe.
- **Usta w spoczynku:** wargi luźno zamknięte, szerokość mniej więcej do środka źrenic (w grze 54 ± 4 mm), kąciki prosto albo do 2 mm w górę lub w dół, u każdego inaczej (?).
- **Zęby (korony widoczne nad dziąsłem, 412 odlewów dorosłych):** siekacz przyśrodkowy górny 8,7 × 10,2 mm, boczny 6,8 × 8,6, kieł 7,8 × 9,9 (szerokość × wysokość). Źródło: [PubMed 25858215](https://pubmed.ncbi.nlm.nih.gov/25858215/). Dwójka krótsza od jedynki o ok. 1 mm, kieł ostry, rogi siekaczy zaokrąglone.
- **Ile zębów widać:** mężczyźni ok. 22 l. przy rozchylonych wargach 3,7 ± 2,7 mm górnych siekaczy ([Angle Orthodontist 86/4](https://angle-orthodontist.kglmeridian.com/downloadpdf/view/journals/angl/86/4/article-p631.pdf)). W uśmiechu dolna warga idzie wzdłuż brzegu górnych zębów; w krzyku widać oba łuki, język leży na dnie jamy ust, nad nim ciemno (?).
- **W grze:** `twarzMeczu/usta4k.ts` (korony, dziąsło, język, wnętrze ust, miny ust).
- **Proporcje twarzy mężczyzny** (średnie z PMC6714104 i ANSUR II, rozrzut stosunków „?”): żuchwa / policzki 0,80 ± 0,035, wysokość nosa / nos–broda 0,45 ± 0,022, szerokość policzków / nos–broda 1,14 ± 0,065. Skrajne połączenia z losowania zbliżają się do średniej (`twarzParametry.proporcjeWNormie`), osoby w normie bez zmian. W grze (300 Polaków): 0,801 ± 0,038, 0,448 ± 0,023, 1,143 ± 0,070.
- **Plaster na nosie** leży w poprzek miękkiej części nosa, tuż nad skrzydełkami, i nie zasłania nozdrzy ani nasady między oczami (tak pokazują instrukcje na opakowaniach „?”).
- **Czarne włosy** to bardzo ciemny brąz (L* ok. 17, tabela wyżej), z szerokim, słabym odblaskiem i widocznymi pasmami.
- **Barwa warg względem skóry tej samej osoby** (jasna skóra): L* niżej o 11–14, a* wyżej o ok. 10, b* niżej o ok. 4 ([J. Soc. Cosmet. Chem. 46/4](https://library.scconline.org/v046n04/3)); na zdjęciach w słońcu górna warga bywa ciemniejsza o 20 i więcej, bo patrzy w dół. Ciemna skóra: górna warga ciemniejsza od skóry, dolna różowawa i jaśniejsza (?).
- **Kącik ust:** czerwień zwęża się i blednie w ostatnich 4–5 mm, w samym kąciku jest mały, miękki cień; skóra tuż nad i tuż pod kącikiem leży prawie w jednej płaszczyźnie, ok. 1 mm różnicy (?).

## Portret piłkarza: obiektyw, usta, powieki, linia włosów (31.12.2026)
Źródło miar: 28 oficjalnych portretów jednej drużyny z sezonu 2026/27 ([lechpoznan.pl, pierwsza drużyna](https://www.lechpoznan.pl/lech-poznan-pierwsza-druzyna,11.html)). Zdjęcia tylko obejrzane i zmierzone, nie ma ich w repo ani w grze. Punkty twarzy liczył program MediaPipe Face Mesh (Apache 2.0, tylko narzędzie pomiarowe); te same punkty policzone na naszych awatarach.
- **Obiektyw i wysokość kamery** decydują o minie. Portret klubowy robi się z ok. 3 m dłuższym obiektywem, z wysokości piersi: twarz jest względem kamery ok. 12° bardziej „od dołu” niż na wprost. Z 1,3 m i na wprost nos i usta wychodzą za duże, usta wyglądają na wydęte, broda jest krótka, a spojrzenie „spode łba”.
- **Linia ust:** kąciki leżą niżej niż środek linii o 3,7 ± 4,1% szerokości ust. U nas były wyżej — stąd grymas.
- **Powieki:** górna 0,68 ± 0,12 promienia tęczówki nad jej środkiem, dolna 0,87 ± 0,09 pod nim. Otwarcie oka (wysokość do szerokości) 0,32 ± 0,03.
- **Usta:** szerokość 0,77 ± 0,08 rozstawu źrenic, warga górna 0,13 ± 0,03 i dolna 0,18 ± 0,03 szerokości ust — ludzie różnią się tu bardziej, niż różniły się nasze twarze.
- **Brew:** 0,19 ± 0,03 rozstawu źrenic nad powieką, na zewnątrz opada o 9,9 ± 2,7°.
- **Linia włosów na czole:** nierówna, z pojedynczych włosów, które gęstnieją na ok. 1–1,5 cm; przy krótkich bokach długość rośnie płynnie ku czubkowi (ocena ze zdjęć „?”).
- **W grze:** `obraz3d/portret.ts` (`DALEJ`, `Z_DOLU`), `ksztaltTwarzy4k.ts` (`LINIA_UST`, `POWIEKI`), `twarzParametry.ts` (`WYRAZ`, `SPOKOJ`), `wlosyModelu.ts` (`liniaF`), `karty.ts` (pas czoła).
- Ucho na tych samych 28 portretach (0 — środek brwi, 1 — podstawa nosa; odczyt z linijki): góra 0,38 ± 0,15, dół 1,23 ± 0,19, czyli od wysokości oczu do połowy między nosem a ustami; oczy leżą na 0,30, linia ust na 1,34. Rozrzut jest duży, bo każdy trzyma głowę inaczej (od 0,12–1,00 do 0,67–1,55).
- Usta z bliska: górna warga ma dwa szczyty ok. 6 mm od środka i opada prosto do kącików, linia ust jest prawie prosta, dolna warga jaśnieje ku dołowi bez ostrej granicy; kilka osób na 28 lekko się uśmiecha.

## Dziecko 7–14 lat: proporcje głowy (31.12.2026)

- Średnie z 85 dzieci (PMC8156684, tabela 2, mm): nos–broda 87,6 (5–6,5 roku), 100,1 (10–11,5), 105,2 (13–14,5); nasada nosa–podnosie 36,1 / 45,5 / 44,6; szerokość nosa 27,3 / 30,4 / 30,3; policzki 116,9 / 126,2 / 129,4; usta 36,8 / 43,1 / 44,1.
- Dorosły mężczyzna w tych samych miarach (nasze normy wyżej): nos–broda ok. 122, nos ok. 54, policzki ok. 139, usta ok. 53. Dziewięciolatek ma więc twarz niższą o ok. 22%, nos krótszy o ok. 23%, usta węższe o ok. 22%, policzki węższe o ok. 11%.
- Czaszka i oczy rosną najwcześniej: w wieku 7–12 lat ok. 94–97% wymiaru dorosłego, nos 83–88%, usta 86–90% (PMC4841054, zestawienie „?”). Stąd wrażenie dużych oczu i wysokiego czoła.
- Na boisku: dzieci z eskorty mają zwykle 6–10 lat, podający piłki 11–16; dziewczynki grają w związanych włosach „?”.

## Szyja, brwi, usta: ludzie różnią się bardziej (2.3.0, 31.12.2026)
Miary z tych samych 28 oficjalnych portretów co wyżej (tylko obejrzane i zmierzone, nie ma ich w repo). W nawiasie nasz awatar przed zmianą → po zmianie.
- **Szyja:** szerokość zarysu szyi 0,857 szerokości twarzy (0,779 → 0,857). U piłkarza szyja jest prawie tak szeroka jak żuchwa.
- **Żuchwa** na 30, 60 i 90% drogi od ucha do brody: 0,815 / 0,656 / 0,355 szerokości twarzy (0,758 / 0,593 / 0,316 → 0,801 / 0,633 / 0,345). Krawędź żuchwy widać dzięki wklęsłości pod nią, a nie dzięki wąskiej szyi.
- **Brwi:** odstęp między nimi 35,5 mm (32,2 → 35,2); grubość na 1/4, 1/2 i 3/4 długości 6,5 / 6,6 / 5,9 mm (7,4 / 6,0 / 4,2 → 6,9 / 7,2 / 5,1). Skóra między brwiami jest jaśniejsza od czoła albo taka sama: ciemny pas nad nosem udaje zrośnięte brwi.
- **Dolna powieka** 0,87 promienia tęczówki pod jej środkiem (0,76 → 0,82).
- **Usta:** rozrzut kształtu linii ust między ludźmi 0,65 → 0,69 prawdziwego, przechylenie na bok 0,57 → 0,75.
- **Usta spokojnej twarzy — poprawka na aparat.** Na portretach kąciki leżą 3,7 ± 4,2% szerokości ust niżej niż środek linii, ale aparat stoi wyraźnie poniżej twarzy (te same proporcje nosa i brody daje u nas kamera 15° niżej), a środek ust jest o ok. 12 mm bliżej obiektywu niż kąciki. Zmierzone na tych samych 22 naszych twarzach: na wprost kąciki 1,1% wyżej niż środek, z 15° poniżej — 5,9% niżej, więc sam aparat robi ok. 7%. Porównywać trzeba zawsze z tej samej wysokości. Kilka osób na portretach się uśmiecha, więc spokojna twarz w grze ma kąciki odrobinę niżej niż ich średnia.
- **Nasze twarze i portrety z tej samej wysokości** (22 zawodników wobec 28 portretów): szerokość ust 0,783 / 0,769 rozstawu źrenic, górna warga 0,130 / 0,126 i dolna 0,191 / 0,182 szerokości ust, szerokość nosa 0,617 / 0,610, długość nosa 0,294 / 0,293 wysokości twarzy, brwi opadają na zewnątrz o 10,9 / 9,9°. Rozrzut łuku ust między ludźmi 0,81 prawdziwego (przed zmianą 0,66).
- **Czerwień wzdłuż ust** (15, 27, 40 i 50% szerokości od kącika, w % szerokości ust; w nawiasie nasza): górna 5,9 / 10,6 / 15,5 / 12,9 (5,5 / 9,9 / 15,0 / 12,7), dolna 9,8 / 15,2 / 18,3 / 18,9 (10,3 / 15,3 / 18,6 / 18,9).
- **Usta kobiet** (8 zdjęć CC0, tylko do porównania): górna warga 0,120, dolna 0,210 szerokości ust; u nas było 0,150 i 0,277, jest 0,125 i 0,211.
- **Nos od przodu:** kostna nasada ma 70–80% szerokości skrzydełek ([metoda 10-7-5](https://pmc.ncbi.nlm.nih.gov/articles/PMC7159929)). Grzbiet przechodzi w czubek płynnie, bez „talii” nad nim. Rowek skrzydełka biegnie łukiem nad płatkiem, od boku czubka do policzka, a nie pionowo wzdłuż grzbietu (28 portretów, ocena).

## Kok i włosy zaczesane do tyłu u mężczyzn (2.3.0, 31.12.2026)
Zdjęcia tylko obejrzane: [FashionBeans](https://www.fashionbeans.com/article/man-bun-guide/), [TheTrendSpotter](https://www.thetrendspotter.net/man-bun-hairstyle/).
- Węzeł leży z tyłu głowy, od czubka do wysokości uszu, u każdego gdzie indziej; ma ok. 4,5–6,5 cm, jest pełny i skręcony z kilku splotów, z krótkimi luźnymi końcami (wymiar ocena „?”).
- Pasma biegną prosto od linii włosów do gumki. Grzebień zostawia rowki, sąsiednie pasma różnią się jasnością nawet dwukrotnie; wierzch jest jaśniejszy, boki i kark ciemniejsze.
- Zarys głowy nie jest gładki: kilkadziesiąt pojedynczych włosów wystaje kilka milimetrów. Gładka, jednobarwna kopuła wygląda jak hełm albo czepek.
- Ucho jest całe odsłonięte, włosy omijają je górą i tyłem.

## Zwykłe stanie: trener, sztab, służby (2.3.0, 31.12.2026)
- Człowiek stojący swobodnie: staw biodrowy 6,2 cm, a kolanowy 2,4 cm przed kostką (136 zdrowych dorosłych, zdjęcia rentgenowskie i platforma: biodro 1,4 cm przed linią ciężkości, kolano 2,4 cm i kostka 4,8 cm za nią). Źródło: [PMC5382592](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5382592/).
- Podczas godziny stania jedna noga niesie chwilami do ok. 80% ciężaru ciała, a ciężar przechodzi z nogi na nogę (9 osób, [CDC](https://stacks.cdc.gov/view/cdc/224979)). Równo na obu nogach stoi mało kto.
- Gotowość sportowca (kolana ugięte 15–20°, biodra za kostkami, głowa daleko z przodu) u trenera wygląda jak przysiad.
- Spodnie dresowe mają w biodrach ok. 1 cm luzu z każdej strony (ocena ze zdjęć „?”), lampas biegnie prosto bokiem od pasa do kostki.
- Kieszeń kurtki jest skośna: górny koniec bliżej zamka, dolny na zewnątrz ([Permanent Style](https://www.permanentstyle.com/2012/03/henri-urban-pockets-sartoria-vergallo.html), kąt „?”).

## Nadgarstek z bliska (2.3.0, 31.12.2026)
- Po stronie dłoni widać dwie poprzeczne bruzdy zgięcia; bliższa łokcia leży mniej więcej na wysokości stawu nadgarstka ([opis powierzchni ręki](https://bookdome.com/health/anatomy/Surface-Markings-Human-Body/The-Region-Of-The-Wrist-And-Hand.html)). Trzecia, 2 cm dalej, bywa niepełna „?”. Bruzdy nie są równe: falują o 1–3 mm i u każdego biegną inaczej „?”.
- Na grzbiecie nie ma jednej linii, tylko krótkie, płytkie zmarszczki w poprzek „?”. Z wiekiem bruzdy są głębsze „?”.
- Przy ciemnej skórze wnętrze dłoni jest wyraźnie jaśniejsze, a przejście zaczyna się przy bruździe i trwa kilka centymetrów „?” — ostra granica wygląda jak rękawiczka.
- Zdjęć w wolnych zbiorach nie udało się tym razem obejrzeć (limit zapytań), dlatego szczegóły bez źródła mają „?”.

## Barwa i bryła warg (2.4.0, 31.12.2026)
Miary z tych samych 28 oficjalnych portretów co wyżej (tylko obejrzane i zmierzone, nie ma ich w repo), w tym samym świetle, względem czoła i policzków (CIELAB).
- **Jasna skóra:** górna warga ciemniejsza o 21 L*, o 13 a* bardziej czerwona i o 3 b* mniej żółta; dolna odpowiednio 11, 14 i 6. Z połową tej różnicy usta wyglądały jak silikon.
- **Ciemna skóra:** górna ciemniejsza o 12 L*, o 5 a* mniej czerwona i o 10 b* mniej żółta; dolna tej samej jasności, o 3 a* bardziej czerwona i o 4 b* mniej żółta. Różowa warga przy ciemnej skórze i czarnej brodzie wygląda jak doklejona.
- **Śniada skóra:** górna wyraźnie ciemniejsza, zwłaszcza pośrodku.
- **Barwa przyjęta w grze (1.01.2027):** różnice z pomiaru wpisane wprost dawały na ekranie chłodny róż, jak pomadka. W grze nasycenie warg jest o ok. 17% mniejsze, a odcień o ok. 10° bliżej odcienia skóry tej osoby; jasność jak z pomiaru.
- **Bryła:** warga i skóra wokół niej to jedna gładka powierzchnia. Uskok pod dolną wargą (u nas 4,5 mm) albo grzbiet nad górną (2 mm) rzuca cień jak kreska i robi z ust „dziubek”.
- **Zarost** tuż przy czerwieni warg jest rzadszy i krótszy „?” (ocena, bez pomiaru).
- **W grze:** `ksztaltTwarzy4k.ts` (`przekrojGornej`, `przekrojDolnej`, `gladkieWargi`), `twarzSkora4k.ts` (`kolW`), `twarzModelu.ts` (`usta_gorna`, `usta_dolna`).

## Wejście do gry: ekran tytułowy i menu główne (EW1, 2.4.0, 31.12.2026)
Zrzuty tylko obejrzane; niczego nie kopiujemy, wspólny jest sam układ.
- EA FC 26: menu gry to zakładki na górze i mała siatka kafli pod każdą; pierwsza zakładka wraca do ostatniej gry („Continue Playing”). Ciemnogranatowe, rozmyte tło, duże białe nagłówki. Źródła: [RealSport101](https://realsport101.com/article/fc-26s-new-ui-a-deep-dive-into-the-redesigned-ultimate-team-menu), [FIFAUTeam](https://fifauteam.com/fc-26-screenshots/).
- EA FC 27: do gry dochodzi otwarty świat The Grounds jako miejsce spotkań; czy zastąpi ekran startowy, nie wiadomo „?”. Źródło: [Dexerto](https://www.dexerto.com/ea-sports-fc/ea-fc-27-revealed-with-new-open-world-mode-the-grounds-thats-full-of-minigames-3390449/).
- UFL: menu opisywane jako czyste i oszczędne; kadry promocyjne mają niską kamerę przy trawie, jednego bohatera i mocno rozmyty stadion. Źródła: [Pure Xbox](https://purexbox.com/features/ufl-open-beta-review-xbox-a-surprisingly-fun-football-game-with-a-lot-of-potential), [Gematsu](https://www.gematsu.com/gallery/ufl/august-6-2024/).
- Football Manager 26: ekrany z kafli i kart, sześć działów na górze. Źródło: [footballmanager.com](https://www.footballmanager.com/fm26/features/fm26s-reimagined-user-interface).
- Zrzutów samego ekranu tytułowego EA FC 27, eFootball i FC Mobile nie udało się znaleźć „?”.
- Wniosek dla nas: jeden bohater i ciemne tło zamiast wielu małych obrazków, „Kontynuuj” jako pierwszy i największy kafel, najwyżej pięć głównych kafli, reszta mniejsza pod spodem.

## Krótkie włosy po maszynce (2.4.0, 1.01.2027)

- Z odległości portretu pojedynczego włosa (0,06–0,1 mm) nie widać; widać drobne, matowe ziarno i miękki, gęsty kontur wysoki na 2–4 mm (ocena ze zdjęć „?”).
- Włosy na bokach leżą pod kątem ok. 25°, na czubku stoją ukośnie (30–45°). Prostopadłe włoski w konturze wyglądają jak szczotka.
- Przy uszach i na karku włosy robią się stopniowo krótsze i rzadsze na 2–3 cm; u brunetów prześwituje tam skóra, więc dół jest brązowawy, nie czarny.
- Bok ma tę samą barwę co góra, tylko trochę ciemniejszą. Czarny, gładki bok przy brązowej górze wygląda jak czapka.

## Długie i upięte włosy kobiet (2.4.0, 1.01.2027)

- Brzeg fryzury przylega do twarzy: ok. 6,8 cm od osi twarzy na wysokości oczu, 5,8 cm przy ustach, 5,2 cm przy brodzie, 3–4,7 cm na szyi. Zewnętrzny obrys: 8 cm przy linii włosów, 10,5 cm przy oczach, 11,5 cm przy ustach. Pomiar z jednego zdjęcia CC0 ([StockSnap](https://stocksnap.io)), więc jako norma „?”.
- Między twarzą a zewnętrznym obrysem jest pełna masa włosów, bez prześwitów. Uszy są zakryte albo całe odsłonięte (włosy za uchem), nie wystają w połowie.
- Łuk nad czołem jest zaokrąglony: od przedziałka skosem przez skroń. Przedziałek to jasna linia ok. 1–2 mm.
- Włosy do ramion rozdzielają się na barku: bliższe twarzy spadają do przodu, dalsze na plecy (ocena ze zdjęć „?”).
- Fala: sąsiednie pasma wyginają się razem co 6–8 cm. Losowe wygięcia każdego pasma wyglądają jak słoma.
- Upięte włosy kobiet na boisku to najczęściej niski kok, kucyk albo warkocz z przedziałkiem (ocena „?”).
- Kobieca twarz to mała żuchwa, mniejszy nos i łuk brwi; same średnie miary bez tych trzech cech dają twarz męską (porównanie trzech wersji tych samych sześciu kobiet).
- Czoło: wysokość u kobiet 58 ± 7 mm, u mężczyzn 61 ± 10 mm ([doi 10.1007/s00276-016-1771-1](https://link.springer.com/doi/10.1007/s00276-016-1771-1)). Linia włosów kobiety jest łukiem bez zakoli, przy końcu brwi włosy zaczynają się ok. 2 cm od niej (ocena ze zdjęć „?”).
- Szyja: obwód 32,4 ± 1,0 cm u kobiet, 35,9 ± 1,6 cm u mężczyzn ([PMC5349392](https://pmc.ncbi.nlm.nih.gov/articles/PMC5349392/table/table1-1941738116678615)); przy tym samym wzroście szyja kobiety jest o 9–16% mniejsza ([PubMed 17706225](https://pubmed.ncbi.nlm.nih.gov/17706225/)).
- Kucyk i warkocz piłkarek (zdjęcia: [The Star](https://www.thestar.com.my/lifestyle/style/2022/08/20/female-soccer-players-are-the-latest-inspo-for-back-to-school-hairstyles), [Hello!](https://www.hellomagazine.com/healthandbeauty/hair/846903/chloe-kelly-snatched-sporty-ponytail-how-to), [Girls Soccer Network](https://girlssoccernetwork.com/nwsl-hairstyles/), [Ulike](https://uk.ulike.com/blogs/news/best-football-hairstyles-girl)): włosy na głowie gładko w stronę gumki, także na karku; kitka przy gumce 2,5–3 cm, niżej 5–7 cm, na końcu w osobnych pasmach. Wymiary z oka, więc „?”.
- Przed uchem i na skroni zostają pojedyncze cienkie włosy 1–3 cm; grubsze i równe wyglądają jak ząbki piły.
- Skroń kobiety: od zewnętrznego kącika oka do włosów jest w poziomie 4,2 cm (2–7 cm, 334 osoby, [PMC8367035](https://pmc.ncbi.nlm.nih.gov/articles/PMC8367035/)); najbardziej wysunięty punkt skroni leży 3,5 cm nad kącikiem i 2,5 cm za nim ([PMC4727698](https://pmc.ncbi.nlm.nih.gov/articles/PMC4727698/)). Włosy schodzą przed ucho, dolny róg jest zaokrąglony i kończy się tuż pod szczytem małżowiny (zdjęcia piłkarek wyżej, ocena „?”). Jeden skos od czoła do ucha wygląda jak zakola.
- Luźny kosmyk to kilka pasemek różnej długości, które schodzą się w cienki koniec. Kilkanaście osobnych, równo rozstawionych włosów wygląda jak kreski pisakiem.
- Przedziałek nie obniża zarysu głowy: z przodu czubek jest równym łukiem, a linia ma 1–2 mm.
- Siwizna u krótko strzyżonych to pojedyncze włosy. Plamki szersze niż ok. 0,4 mm wyglądają z bliska jak rysy na skórze.

## Garnitur i płaszcz (2.4.0, 1.01.2027)

Liczby pochodzą ze streszczeń wyszukiwania, stron nie otwierałem po kolei, więc jako norma „?”.
- Klapa ma 7,5–9 cm w najszerszym miejscu, a krawat podobną szerokość. Wcięcie dzieli ją od kołnierza pod kątem ok. 60–90°. Źródła: [Gentleman's Gazette](https://www.gentlemansgazette.com/the-anatomy-suit-jacket/), [The Rake](https://therake.com/stories/the-noble-ninefold-path-to-suit-enlightenment-steps-iv-and-v-the-lapels-gorge-and-chest).
- Górny guzik leży w najwęższym miejscu tułowia, dół marynarki zakrywa pośladki, a poły pod guzikiem rozchodzą się łukiem. Źródło: [A Tailored Suit](https://atailoredsuit.com/proper-proportion-mens-clothing.html).
- Mankiet koszuli wystaje spod rękawa 1–1,5 cm, kołnierzyk nad kołnierzem marynarki na karku podobnie (ocena ze zdjęć „?”).
- Płaszcz na garnitur kończy się przy kolanie. Źródła: [Real Men Real Style](https://www.realmenrealstyle.com/long-vs-short-overcoat/), [Harry Rosen](https://www.harryrosen.com/en/editorial/how-long-should-your-winter-coat-be).
- Spodnie: kant biegnie środkiem nogawki z przodu i z tyłu, nogawka ma ok. 21 cm w kolanie i 19 cm u dołu (płasko, „?”), a dół jest podszyty bez widocznej nici.
- **W grze:** `three/marynarka4k.ts` (`KROJ_MARYNARKI`, `KROJ_PLASZCZA`).

## Ślad stopy w piasku (1.01.2027)
Kąt zsypu suchego piasku to ok. 34° (https://en.wikipedia.org/wiki/Angle_of_repose), ściany krateru 35–39° (https://cushman.host.dartmouth.edu/books/PracticalFM/Chap16.pdf); mokry trzyma ściany bardziej strome. Dlatego dołek ma osypane zbocze, a nie pionową ścianę. Głębokość 3–5 cm i proporcje stopy: MODEL (?).
Boisko w trakcie meczu: jasny, drobny piasek, cały zryty w miękkie, nieregularne dołki i garby po 10–30 cm; pojedyncze stare stopy ledwo widać, nigdzie nie ma wałów w kształcie pierścieni, a ciemny jest tylko piasek dopiero co wykopany. Obejrzane zdjęcia: [Al Jazeera](https://www.aljazeera.com/gallery/2009/11/23/beach-football-world-cup), [Deadspin](https://deadspin.com/beach-soccer-looks-exhausting-1794722809/).

## Ikona aplikacji (1.01.2027)
- **iPhone:** kwadrat 1024×1024, tło pełne i nieprzezroczyste, rogi zaokrągla system, więc w pliku mają być ostre; treść w środku, tekst tylko wtedy, gdy jest niezbędny ([Apple HIG](https://developer.apple.com/design/human-interface-guidelines/app-icons)). Gra dodana z przeglądarki do ekranu głównego bierze `apple-touch-icon`, na nowych telefonach 180×180 ([Apple, Safari](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html), dokument archiwalny).
- **Android:** osobno przód i tło po 108×108 dp, znak w bezpiecznym polu 66×66 dp i nie mniejszy niż 48 dp, warstwy bez masek i cieni; od Androida 13 dodatkowo wersja jednobarwna ([Android](https://developer.android.com/develop/ui/compose/system/icon_design_adaptive)).
- **PWA:** ikona maskowalna nieprzezroczysta, znak w kole o promieniu 40% szerokości; zwykła i maskowalna jako osobne pliki ([web.dev](https://web.dev/articles/maskable-icon), [MDN](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Define_app_icons)). **Sklep Google:** 512×512, pełny kwadrat bez cienia i przezroczystości ([Google Play](https://developer.android.com/distribute/google-play/resources/icon-design-specifications)).
- **Inni (obejrzane w App Store, nic nie skopiowane):** FC Mobile to zawodnik w strzale na ciemnym stadionie z logo i małym napisem, który w 60 px znika ([App Store](https://apps.apple.com/app/id1094930513)); FC 27 Companion to same wielkie cyfry na granatowozielonym tle, najczytelniejsze w małej wielkości ([App Store](https://apps.apple.com/us/app/-/id1127108818)); eFootball to dwie gwiazdy i neonowe koła. Ikony UFL nie udało się obejrzeć (?).
- **Wniosek dla nas:** jeden duży znak, zero drobnego tekstu, spokojne tło; „9” ma zajmować co najmniej 45% wysokości ikony.
