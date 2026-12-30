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
