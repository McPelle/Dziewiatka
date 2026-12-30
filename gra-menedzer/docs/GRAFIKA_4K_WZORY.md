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
- **Luźna dłoń:** nadgarstek lekko wyprostowany (ok. 16°), palce ugięte coraz mocniej ku małemu, najmocniej w środkowym stawie, kciuk odstawiony. [Pozycja spoczynkowa dłoni](https://yadda.icm.edu.pl/baztech/element/bwmeta1.element.baztech-785f4b91-56ad-477b-8b98-36d5dc7e344c/c/Lee.pdf) (kąt w kostkach: źródła podają różnie, „?”)
- Wnętrze dłoni ciemnej skóry jest wyraźnie jaśniejsze i bardziej różowe niż grzbiet (?).
- **W grze:** `twarzSkora4k.ts` (film, krople, strużki), `skoraJednolita.ts` (połysk rąk i nóg, wnętrze dłoni), `pogodaSwiatlo/paraZUst.ts` (9 miękkich kłębków na wydech), ugięcie palców w `pilkarzModel.ts`.
