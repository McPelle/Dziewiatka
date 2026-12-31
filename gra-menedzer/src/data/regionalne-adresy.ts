// Realne stadiony i adresy klubów niższych lig (IV liga → klasa B) wszystkich 4 województw.
// Źródła (URL przy każdym wpisie u agentów): 90minut.pl (skarb.php, przez WebSearch), regiowyniki.pl (indeks stadionów),
// pl.wikipedia.org, stadiumdb.com/stadiony.net, strony gmin/OSiR, rejestry (KRS — adres siedziby klubu).
// Część adresów to siedziba klubu, nie sam stadion; wiele bez kodu pocztowego. Tylko dane potwierdzone na realnej
// stronie — brak = gra generuje adres zastępczy. Nie nadpisuje pól już wpisanych gdzie indziej.
import type { KlubDane } from "./kluby";

export const REGIONALNE_DANE: Record<string, { stadion?: string; adres?: string }> = {
  "AF Brzoza": { stadion: "Stadion KS Brzoza", adres: "Powstańców Wielkopolskich 37, Brzoza" },
  "AKS 1947 Busko Zdrój": { stadion: "Stadion Miejski", adres: "Kusocińskiego 1, 28-100 Busko-Zdrój" },
  "AKS Ujanowice": { stadion: "Stadion AKS Ujanowice", adres: "Ujanowice 121, 34-603 Ujanowice" },
  "AP GKS II Kowale": { stadion: "Stadion GKS Kowale", adres: "Glazurowa 1, Kowale" },
  "AP Kmita II Zabierzów": { stadion: "Gminny Stadion Sportowy", adres: "Sportowa 2, Zabierzów" },
  "AP Kmita Zabierzów": { stadion: "Gminny Stadion Sportowy", adres: "Sportowa 2, Zabierzów" },
  "KKS Koleczkowo": { stadion: "Stadion piłkarski KKS Koleczkowo", adres: "Sportowa 2, Koleczkowo" },
  "AP Kotwica II Kołobrzeg": { stadion: "Miejski Stadion Piłkarski im. Sebastiana Karpiniuka", adres: "ul. Śliwińskiego 10, 78-100 Kołobrzeg" },
  "AP Kotwica Kołobrzeg": { stadion: "Miejski Stadion Piłkarski im. Sebastiana Karpiniuka", adres: "ul. Śliwińskiego 10, 78-100 Kołobrzeg" },
  "AP GKS Kowale": { stadion: "Stadion GKS Kowale", adres: "Glazurowa 1, Kowale" },
  "Merchel Kolbudy": { stadion: "Stadion GOKiR", adres: "Polna 55, Kolbudy" },
  "AP Olimpia Grudziądz": { stadion: "Boisko GKS Olimpia", adres: "Słowackiego 12, Grudziądz" },
  "AP FilSport Przywidz": { stadion: "GTS Przywidz stadion" },
  "AP Szczecinek": { stadion: "Stadion Miejski im. Czesława Lisa", adres: "Piłsudskiego 3, 78-400 Szczecinek" }, // stadion: https://regiowyniki.pl/mecz/304203/Pilka_Nozna/Zachodniopomorskie/Klasa_B/
  "Agricola Klimontów": { stadion: "Boisko Klimontów", adres: "Klimontów 180" },
  "Ajax Leśniewo": { stadion: "Boisko piłkarskie", adres: "Kamienna 1, Leśniewo" },
  "Amator II Kiełpino": { stadion: "Boisko KS Amator", adres: "Długa 78a, Kiełpino" },
  "Amator Kiełpino": { stadion: "Boisko KS Amator", adres: "Długa 78a, Kiełpino" },
  "Amatorka Mikołajki Pomorskie": { stadion: "Stadion Klubu Amatorka Mikołajki Pomorskie", adres: "Kościuszki 74, Mikołajki Pomorskie" },
  "Anioły II Garczegorze": { stadion: "Stadion Gminny \"Sahara", adres: "Garczegorze 38, Garczegorze" },
  "Arka Babice": { stadion: "Boisko Arka Babice", adres: "Zakopiańska 23, Babice" },
  "Arka Prusewo": { stadion: "Stadion \"Wembley\" Prusewo", adres: "Słoneczna 12, Prusewo" },
  "Arkadia Malechowo": { stadion: "Boisko KS Arkadia", adres: "Malechowo 65B" },
  "Astra Ustronie Morskie": { stadion: "Stadion NKS Astra", adres: "ul. Wojska Polskiego, 78-111 Ustronie Morskie" }, // stadion: https://regiowyniki.pl/mecz/303534/Pilka_Nozna/Zachodniopomorskie/4_Liga/
  "Ava Grądy": { stadion: "Boisko piłkarskie", adres: "Grądy 99" },
  "Babia Góra Lipnica Wielka": { stadion: "Stadion KS Babia Góra", adres: "Lipnica Wielka 560A" },
  "Babia Góra Sucha Beskidzka": { stadion: "Stadion MKS Babia Góra Sucha Beskidzka", adres: "Adama Mickiewicza 9, Sucha Beskidzka" },
  "Barca Bolszewo": { stadion: "Boisko GKP Barca", adres: "Leśna 35, Bolszewo" },
  "Barciczanka Barcice": { stadion: "Stadion LKS Barciczanka", adres: "Barcice Dolne 29, 33-342 Barcice" }, // stadion: https://regiowyniki.pl/mecz/290706/Pilka_Nozna/Malopolskie/Liga_okregowa/
  "Barton Barcino": { stadion: "Stadion Bartonu Barcino" },
  "Bałtyk Gostyń": { stadion: "Boisko LKS Bałtyk", adres: "Gostyń 82c/2, 72-405 Świerzno" },
  "Bałtyk II Gdynia": { stadion: "Narodowy Stadion Rugby", adres: "ul. Kazimierza Górskiego 10, 81-538 Gdynia" },
  "Bałtyk II Koszalin": { stadion: "Stadion ZOS Bałtyk Koszalin", adres: "ul. Andersa 16, 75-015 Koszalin" },
  "Beskid Tokarnia": { stadion: "Stadion Beskid Tokarnia" },
  "Beskid Żegocina": { stadion: "Boisko KS Beskid" },
  "Biali Sądów": { stadion: "Boisko Sportowe w Sądowie", adres: "Sądów 6, Sądów (gm. Dębno, pow. myśliborski)" },
  "Biała Brunary": { stadion: "Stadion LKS Biała Brunary", adres: "Brunary 122" },
  "Bibiczanka Bibice": { stadion: "KS Bibiczanka Bibice", adres: "Sportowa 2, Bibice" },
  "Biegoniczanka Nowy Sącz": { stadion: "Stadion KS Biegoniczanka", adres: "Elektrodowa 49, 33-300 Nowy Sącz" },
  "Bizon Cerkwica": { stadion: "Boisko GKS Bizon", adres: "Boczna 7, 72-342 Cerkwica" },
  "Borek Kraków": { stadion: "Stadion KS Borek", adres: "Żywiecka 12, Kraków" },
  "Borkowianka Borek": { stadion: "Boisko Borkowianka Borek", adres: "Borek 204" },
  "Borowiak II Czersk": { stadion: "Stadion Miejski", adres: "21 Lutego 2a, Czersk" },
  "Brda Przechlewo": { stadion: "Stadion OSiR", adres: "Szkolna 23, Przechlewo" },
  "Temis-Brda Wielkie Chełmy": { stadion: "Stadion Sportowy Wielkie Chełmy", adres: "Wielkie Chełmy 35, Wielkie Chełmy" },
  "Bronowicki KS Kraków": { stadion: "Stadion KS Bronowicki Kraków", adres: "Jasnogórska 151, Kraków" },
  "Bryza Reńsko": { stadion: "Boisko piłkarskie", adres: "Reńsko 26, 74-201 Warnice" },
  "Brzezina Osiek": { stadion: "Stadion LKS Brzezina", adres: "Główna 94, Osiek" },
  "Brzoza Brzezówka": { stadion: "Boisko LKS Brzoza Brzezówka", adres: "Brzezówka 72, 33-230 Szczucin" },
  "Brzoza II Brzezówka": { stadion: "Boisko LKS Brzoza Brzezówka", adres: "Brzezówka 72, 33-230 Szczucin" },
  "Brzózki Brzozowo": { stadion: "Stadion Sportowy Brzozowo", adres: "Miodowa 22, Brzozowo" },
  "Budowlani Jazowsko": { stadion: "Stadion KS Budowlani Jazowsko", adres: "Jazowsko 427" },
  "Burza Nowa Wieś Wielka": { stadion: "Boisko sportowe w Nowej Wsi Wielkiej", adres: "Bydgoska 28, 86-060 Nowa Wieś Wielka" },
  "Bytovia II Bytów": { stadion: "Stadion MOSiR w Bytowie", adres: "ul. Mickiewicza 13, 77-100 Bytów" },
  "Bytyń Nakielno": { stadion: "Boisko w Nakielnie", adres: "Nakielno, 78-600 Wałcz" },
  "Błonie Barwice": { stadion: "Stadion MGLKS Błonie", adres: "Wojska Polskiego 72a, Barwice" },
  "Błyskawica Kluki": { stadion: "Boisko Błyskawica Kluki", adres: "Kluki 10, 74-210 Przelewice" },
  "Błyskawica Myślachowice": { stadion: "Boisko UKS Błyskawica Myślachowice", adres: "Trzebińska 15, Myślachowice" },
  "Błyskawica Proszówki": { stadion: "Boisko KS Błyskawica", adres: "Sportowa 404, Proszówki" },
  "Błękit Pniewo": { stadion: "Stadion Błękit Pniewo", adres: "Gryfińska 8, Pniewo" },
  "Błękitni Bodzanów": { stadion: "Boisko KS Błękitni", adres: "Bodzanów 129, 32-020 Wieliczka" },
  "Błękitni Czułówek": { stadion: "LKS Błękitni Czułówek", adres: "Błękitna 14, Czułówek" },
  "Błękitni Główczyce": { stadion: "Boisko Piłkarskie", adres: "Skórzyńska 5, Główczyce" },
  "Błękitni II Modlnica": { stadion: "Boisko LKS Błękitni", adres: "Sportowa 19, Modlnica" },
  "Błękitni II Stargard": { stadion: "Stadion Miejski w Stargardzie", adres: "ul. Ceglana 1, 73-110 Stargard" },
  "Błękitni Krzeczów": { stadion: "Boisko LZS Błękitni Krzeczów", adres: "Krzeczów 179, 32-700 Bochnia" },
  "Błękitni Modlnica": { stadion: "Boisko LKS Błękitni", adres: "Sportowa 19, Modlnica" },
  "Błękitni Ostrowice": { stadion: "Boisko piłkarskie w Ostrowicach", adres: "Ostrowice, 78-506" },
  "Błękitni Podwiesk": { stadion: "Błękitni Podwiesk Stadion" },
  "Błękitni Pomierzyn": { stadion: "Boisko sportowe Pomierzyn", adres: "DW175, 78-540 Pomierzyn" },
  "Błękitni Stary Jarosław": { stadion: "Boisko piłkarskie Błękitni Stary Jarosław", adres: "Stary Jarosław 71, 76-150" },
  "Błękitni Trzygłów": { stadion: "Boisko LZS Błękitni", adres: "Trzygłów 51b/1, 72-300 Trzygłów (poczta Gryfice)" }, // stadion: https://regiowyniki.pl/mecz/305177/Pilka_Nozna/Zachodniopomorskie/Klasa_A/
  "Calisia Kalisz Pomorski": { stadion: "Stadion Miejski" },
  "Cartusia II Kartuzy": { stadion: "Stadion Miejski w Kartuzach", adres: "ul. 3 Maja 39, 83-300 Kartuzy" },
  "Ceramik Łubiana": { stadion: "Boisko sportowe Ceramik Łubiana", adres: "ul. Szkolna, 83-407 Łubiana" },
  "Ceramika Muchówka": { stadion: "Boisko KS Ceramika", adres: "Muchówka 183, 32-722 Królówka" },
  "Chemik II Police": { stadion: "Stadion OSiR w Policach", adres: "ul. Siedlecka 1" },
  "Chemik III Police": { stadion: "Stadion OSiR w Policach", adres: "ul. Siedlecka 1" },
  "Chełminianka Chełmno": { stadion: "Stadion Miejski", adres: "Park Słowackiego, 86-200 Chełmno" },
  "Chrobry Boleszkowice": { stadion: "Stadion Sportowy im. Henryka Łosia", adres: "Sportowa 1, 74-407 Boleszkowice" },
  "Chrobry Drzonowo": { stadion: "Boisko Gminne" },
  "Chrobry Lisie Pole": { stadion: "Stadion UKS Chrobry", adres: "Lisie Pole 14, 74-506" },
  "Cis Cekcyn": { stadion: "Kompleks Boisk Sportowych", adres: "Sportowa 1, Cekcyn" },
  "Ciężkowianka Jaworzno": { stadion: "Boisko LKS Ciężkowianka", adres: "Ciężkowicka 68, 43-600 Jaworzno" }, // stadion: https://regiowyniki.pl/mecz/300324/Pilka_Nozna/Malopolskie/Klasa_A/
  "Clavia Świątniki Górne": { stadion: "Klub Sportowy „Clavia” Świątniki Górne", adres: "Sportowa 52, Świątniki Górne" },
  "Clepardia Kraków": { stadion: "Stadion piłkarski KS Clepardia", adres: "ul. Fieldorfa Nila 5, 31-209 Kraków" },
  "Cobra Wężerów": { stadion: "Boisko Wężerów", adres: "Wężerów 78, 32-090 Słomniki" },
  "Cracovia II": { stadion: "Stadion Cracovii", adres: "ul. Józefa Kałuży 1, 30-962 Kraków" },
  "Cukrownik Tuczno": { stadion: "LKS Cukrownik Tuczno", adres: "Lipowa 88, Tuczno" },
  "Cyklon Kończewice": { stadion: "Stadion Gminy Chełmża w Kończewicach" },
  "Cyrhla Krzczonów": { stadion: "Boisko imienia Filipa Spyrki w Krzczonowie", adres: "Krzczonów 349" },
  "Czapla Czaple Małe": { stadion: "Stadion Sportowy w Czaplach Małych", adres: "Czaple Małe 61, 32-075 Gołcza" },
  "Czapla Czaplinek": { stadion: "Stadion Miejski", adres: "Parkowa 2, Czaplinek" },
  "Czarni Czarny Dunajec": { stadion: "Stadion Wisła Czarny Dunajec", adres: "Targowa 36, 34-470 Czarny Dunajec" }, // stadion: https://regiowyniki.pl/mecz/300486/Pilka_Nozna/Malopolskie/Liga_okregowa/
  "Czarni Czarnówko": { stadion: "Boisko Piłkarskie w Czarnówku", adres: "Czarnówko, 74-120 Widuchowa" },
  "Czarni Grzegorzowice": { stadion: "Gminne Boisko Sportowe w Biskupicach", adres: "Grzegorzowice 31, 32-095 Iwanowice Włościańskie" },
  "Czarni II Lubanowo": { stadion: "Boisko KS Czarni", adres: "Lubanowo, 74-111" },
  "Czarni II Pruszcz Gdański": { stadion: "Stadion Miejski (MOSiR) w Pruszczu Gdańskim", adres: "ul. Chopina 34, Pruszcz Gdański" },
  "Czarni II Szczecin": { stadion: "Stadion na", adres: "ul. Hoża 6 Szczecin" },
  "Czarni Kobyle": { stadion: "Stadion KS Czarni Kobyle", adres: "Kobyle 356" },
  "Czarni Lniano": { stadion: "Stadion Sportowy LZS \"Czarni Lniano\"", adres: "Sportowa 35, Lniano" },
  "Czarni Lubanowo": { stadion: "Boisko KS Czarni", adres: "Lubanowo, 74-111" },
  "Czarni Marianowo": { stadion: "Boisko LKS Czarni", adres: "Jeziorna 16/1, 73-121 Marianowo" },
  "Czarni Piece": { stadion: "Boisko sportowe w Piecach", adres: "Wschodnia 10, Piece" },
  "Czarni Połaniec": { stadion: "Stadion MKS Czarni Połaniec", adres: "Sportowa 1, 28-230 Połaniec" }, // stadion: https://sporteden.com/en-US/football/venue/3853/stadion-mks-czarni-polaniec/fixtures ; https://footballgroundmap.com/ground/stadion-mks-czarni-polaniec/czarni-polaniec
  "Czarni Przemysław": { stadion: "Boisko Czarni", adres: "Przemysław 52, 82-103" }, // stadion: https://regiowyniki.pl/mecz/305503/Pilka_Nozna/Pomorskie/Klasa_A/
  "Czarni Smęgorzów": { stadion: "Stadion Czarni Smęgorzów", adres: "Smęgorzów 13" },
  "Czarni Szczecin": { stadion: "Stadion na", adres: "ul. Hoża 6 Szczecin" },
  "Czarni Wierzchosławice": { stadion: "Stadion w Wierzchosławicach", adres: "55, Wierzchosławice" },
  "Czcibor Bielin": { stadion: "Stadion Czcibor Bielin" },
  "Czcibor Cedynia": { stadion: "Boisko UKS Czcibor", adres: "pl. Wolności 1 (adres klubu), 74-520 Cedynia" },
  "Supra Kwidzyn": { stadion: "Stadion Miejski KCSiR Kwidzyn" },
  "Dalin Myślenice": { stadion: "Stadion KS Dalin", adres: "Zdrojowa 7a, 32-400 Myślenice" },
  "Darłovia Darłowo": { stadion: "Stadion Miejski", adres: "Sportowa 1, Darłowo" },
  "Delta Miłoradz": { stadion: "Stadion Gminny", adres: "Szkolna 1, Miłoradz" },
  "Derby Ulikowo": { stadion: "Boisko Wiejskie w Ulikowie", adres: "Ulikowo 15/1, 73-131 Pęzino" },
  "Diament Trzebielino": { stadion: "Stadion Gminny", adres: "Sportowa 14, Trzebielino" },
  "Dobrzanka Dobra": { stadion: "Stadion w Dobrej", adres: "Dobra 200" },
  "Dolina Speranda Niepoględzie": { stadion: "Boisko KS Dolina Speranda" },
  "LZS Dragon Bojano": { stadion: "Boisko LZS Dragon", adres: "Warszawska 17, Bojano" },
  "LZS Dragon II Bojano": { stadion: "Boisko LZS Dragon", adres: "Warszawska 17, Bojano" },
  "Dragon Szczyglice": { stadion: "Boisko sportowe Dragon Szczyglice", adres: "Sportowa 32, Szczyglice" },
  "Drawa Drawno": { stadion: "Boisko sportowe Drawno", adres: "Szkolna 23/3, 73-220 Drawno" },
  "Drwęca Golub-Dobrzyń": { stadion: "Stadion MKS Drwęca", adres: "Sportowa 8, Golub-Dobrzyń" },
  "Drzewiarz Krosino": { stadion: "Boisko LZS Drzewiarz", adres: "Długa 1, Krosino" },
  "Drzewiarz Świerczyna": { stadion: "Stadion Leśny w Świerczynie" },
  "Dunajec Konary": { stadion: "Boisko piłkarskie", adres: "Błonia 2, 33-240 Żabno" }, // stadion: https://regiowyniki.pl/mecz/299400/Pilka_Nozna/Malopolskie/Klasa_A/
  "Dunajec Nowy Sącz": { stadion: "Boisko PWSZ", adres: "Kościuszki 1, 33-300 Nowy Sącz" }, // stadion: https://regiowyniki.pl/mecz/300701/Pilka_Nozna/Malopolskie/5_Liga/
  "Dunajec Ujście Jezuickie": { stadion: "Boisko sportowe Dunajec Ujście Jezuickie", adres: "Ujście Jezuickie 1" },
  "Dunajec Zakliczyn": { stadion: "Kompleks Sportowo-Rekreacyjny Kamieniec", adres: "Kamieniec 17, 32-840 Zakliczyn" }, // stadion: https://regiowyniki.pl/mecz/300181/Pilka_Nozna/Malopolskie/Liga_okregowa/
  "Dunajec Zbylitowska Góra": { stadion: "Stadion LKS Dunajec", adres: "Sportowa 1, Zbylitowska Góra" },
  "Dziecanovia Dziekanowice": { stadion: "Stadion LKS Dziecanovia", adres: "Rudnik 1, Dziekanowice" },
  "Dąb Barcin": { stadion: "Stadion Miejski", adres: "Jakuba Wojciechowskiego 10, Barcin" },
  "Dąb Bąkowo/Dąbrowa Biskupia": { stadion: "Stadion sportowy", adres: "Topolowa 2, Dąbrowa Biskupia" },
  "Dąb Dębice": { stadion: "Boisko UKS Dąb", adres: "Dębice 29" },
  "Dąb II Dębno": { stadion: "Stadion Sportowy im. Henryka Witkowskiego w Dębnie", adres: "ul. Gorzowska 7, 74-400 Dębno" },
  "Dąb Potulice": { stadion: "Stadion w Potulicach", adres: "Szkolna 4, 89-120 Potulice" },
  "Dąbrovia Dąbrowa Tarnowska": { stadion: "Stadion MLKS Dąbrovia", adres: "Sportowa 4, Dąbrowa Tarnowska" },
  "Dąbrovia II Dąbrowa Tarnowska": { stadion: "Stadion MLKS Dąbrovia", adres: "Sportowa 4, Dąbrowa Tarnowska" },
  "Dąbrovia Stara Dąbrowa": { stadion: "Stadion Gminny", adres: "Stara Dąbrowa 20, 73-112" },
  "Dąbrovia Wielogłowy": { stadion: "Stadion Dąbrovia Wielogłowy", adres: "Dąbrowa 95, 33-311 Wielogłowy" },
  "Dęby Rogowo": { stadion: "Boisko LZS Dęby" },
  "Echo Biesowice": { stadion: "Boisko Piłkarskie", adres: "Biesowice 38, Biesowice" },
  "Ehrle Dobra Szczecińska": { stadion: "Boisko LZS Dobra", adres: "Sportowa 9, Dobra Szczecińska" },
  "Ekler Baranówka": { stadion: "Boisko UKS Ekler Baranówka", adres: "Chlebowa 10, Baranówka" },
  "Energetyk Gryfino": { stadion: "Stadion Miejski w Gryfinie", adres: "ul. Sportowa 1, 74-100 Gryfino" },
  "Energetyk II Gryfino": { stadion: "Stadion Miejski w Gryfinie", adres: "ul. Sportowa 1, 74-100 Gryfino" },
  "FA Mezar Nakło n/ Notecią": { stadion: "Stadion Miejski im. Klemensa Biniakowskiego", adres: "Armii Krajowej 4, Nakło nad Notecią" },
  "FC Gowidlino": { stadion: "Boisko sportowe GOWIDLINO", adres: "Prymasa Wyszyńskiego 5, GOWIDLINO" },
  "FC Pawęzów": { stadion: "Boisko FC Pawęzów" },
  "FPT Banino": { stadion: "Kompleks sportowy", adres: "Tuchomska 15, Banino" },
  "MKS Fablok II Chrzanów": { adres: "ul. Szpitalna 78a, 32-500 Chrzanów" },
  "Fala Hen Gąski": { stadion: "Stadion KS Fala Hen", adres: "Morska 1, Gąski" },
  "Fala Międzyzdroje": { stadion: "Stadion Miejski", adres: "Gryfa Pomorskiego 61b, Międzyzdroje" },
  "Fala Świekatowo": { stadion: "Stadion Gminny", adres: "Sportowa 2, Świekatowo" },
  "Feniks Mechowo": { stadion: "Boisko w Mechowie", adres: "Jana Drzeżdżona 1, Mechowo" },
  "Feniks Łasin": { stadion: "Boisko piłkarskie", adres: "Tysiąclecia 3, Łasin" },
  "Flisak Złotoria": { stadion: "Boisko piłkarskie", adres: "Sportowa 4, Złotoria" },
  "Flota II Świnoujście": { stadion: "Stadion im. Leszka Zakrzewskiego", adres: "Matejki 22, 72-600 Świnoujście" },
  "Fregata Polanowice": { stadion: "Boisko lzs fregata Polanowice", adres: "Polanowice 22/1, 88-150 Kruszwica" },
  "Fuks Wielowicz": { stadion: "Boisko Fuks Wielowicz" },
  "GKS Baruchowo": { stadion: "Stadion GOKSiR", adres: "32, Baruchowo" },
  "GKS Drwinia": { stadion: "Stadion GKS Drwinia", adres: "Grobla 146, 32-709 Drwinia" },
  "GKS Fabianki": { stadion: "Stadion w Chełmicy", adres: "Chełmica 19, Chełmica (gm. Fabianki)" },
  "GKS Gardeja": { stadion: "Boisko sportowe", adres: "Sportowa 13a, Gardeja" },
  "GKS Golenice": { stadion: "Boisko GKS Golenice", adres: "Golenice 25a, 74-312" },
  "GKS Górsk": { stadion: "Boisko GKS Górsk" },
  "GKS II Drwinia": { stadion: "Stadion GKS Drwinia", adres: "Grobla 146, 32-709 Drwinia" },
  "GKS II Kołbacz": { stadion: "Stadion Sportowy", adres: "Anny Jagiellonki, 74-106 Kołbacz" },
  "GKS II Kołbaskowo/Przecław": { stadion: "Stadion SKF Zryw", adres: "Kołbaskowo 87g, 72-001" },
  "GKS II Żukowo": { stadion: "Stadion w Żukowie", adres: "Gdańska 48, 83-330 Żukowo" }, // stadion: https://regiowyniki.pl/mecz/303771/Pilka_Nozna/Pomorskie/Klasa_B/
  "GKS Kołbacz": { stadion: "Stadion Sportowy", adres: "Anny Jagiellonki, 74-106 Kołbacz" },
  "GKS Kołbaskowo/Przecław": { stadion: "Stadion SKF Zryw", adres: "Kołbaskowo 87g, 72-001" },
  "GKS Kołczygłowy": { stadion: "Stadion Piłkarski", adres: "ul. 22 Lipca 3, 77-140 Kołczygłowy" },
  "GKS Manowo": { stadion: "Stadion Gminny", adres: "Sportowa 1, 76-015 Manowo" },
  "Czarni Straszewo": { stadion: "Czarni Straszewo", adres: "Straszewo 68a, Straszewo" },
  "GKS Waganiec": { stadion: "Stadion Gminny", adres: "Zbrachlin 66, Waganiec" },
  "GKS Wierzchosławice": { stadion: "Stadion Sportowy w Wierzchosławicach", adres: "Wierzchosławice 348a" },
  "GKS Żukowo": { stadion: "Stadion w Żukowie", adres: "ul. 3 Maja 9B, 83-330 Żukowo" }, // stadion: https://regiowyniki.pl/mecz/303724/Pilka_Nozna/Pomorskie/Klasa_B/
  "GLKS Dobrcz": { stadion: "Boisko sportowe (Dobrcz)", adres: "Długa 33, 86-022 Dobrcz" },
  "GLKS Gromnik": { stadion: "Boisko GKS Gromnik", adres: "Sportowa 2, Gromnik" },
  "GLKS Różyny": { stadion: "Boisko GLKS Różyny" },
  "GLZS Sadki": { stadion: "Boisko GLZS Sadki", adres: "Strażacka 11, Sadki" },
  "GTS Czarna Dąbrówka": { stadion: "Stadion \"Przy Słupskiej", adres: "Słupska 26, Czarna Dąbrówka" },
  "GTS Juszkowo": { stadion: "Boisko im. Marcina Gortata Goszyn", adres: "Raduńska 54, 83-000 Pruszcz Gdański" }, // stadion: https://regiowyniki.pl/mecz/302771/Pilka_Nozna/Pomorskie/Klasa_B/
  "GTS Rotmanka": { stadion: "Boisko do piłki nożnej Rotmanka", adres: "Sportowa 1, Rotmanka" },
  "Galicja Nowy Sącz": { stadion: "Boisko Sportowe KS Galicja Nowy Sącz", adres: "Tarnowska 155, Nowy Sącz" },
  "Galicja Raciborowice": { stadion: "Stadion LKS Galicja Raciborowice", adres: "Jana Długosza 56, Raciborowice" },
  "Gavia Choszczno": { stadion: "Stadion Miejski", adres: "Sportowa 1, Choszczno" },
  "Gdovia Gdów": { stadion: "LKS Gdovia Gdów", adres: "Szkolna 8, Gdów" },
  "Gedania III Gdańsk": { stadion: "Centrum Sportu i Edukacji GKS Gedania 1922", adres: "al. gen. Józefa Hallera 201, 80-416 Gdańsk" },
  "Gol Brodnica": { stadion: "Stadion Miejski", adres: "Królowej Jadwigi 5, Brodnica" },
  "Gopło II Kruszwica": { stadion: "Stadion KP Gopło", adres: "Poznańska 17, Kruszwica" },
  "Gopło Kruszwica": { stadion: "Stadion KP Gopło", adres: "Poznańska 17, Kruszwica" },
  "Gorce Kamienica": { stadion: "Stadion LKS Gorce Kamienica", adres: "Kamienica 985" },
  "Gościbia Sułkowice": { stadion: "Boisko piłkarskie", adres: "Sportowa 45, 32-440 Sułkowice" },
  "Grab Grabowo": { stadion: "Stadion Sportowy Grabowo", adres: "Grabowo 50" },
  "Granit Koczała": { stadion: "LKS Granit Koczała", adres: "ul. Człuchowska 27, 77-220 Koczała" },
  "Grodzisko Raciechowice": { stadion: "Stadion Grodzisko Raciechowice", adres: "Raciechowice 140" },
  "Grom II Nowy Staw": { stadion: "Stadion OSiR", adres: "Sportowa 5, Nowy Staw" },
  "Grom II Osie": { stadion: "Boisko GZLZS Grom", adres: "Sportowa 4, Osie" },
  "Grom Kleszczewo": { stadion: "Boisko w Kleszczewie", adres: "Parkowa 4, Kleszczewo" },
  "Grom Leśno": { stadion: "Boisko sportowe Grom Leśno", adres: "Klonowa 21, 89-634 Leśno" },
  "Grom Nakla": { stadion: "Boisko KS Grom", adres: "Szkolna 3, Nakla" },
  "Grom Osie": { stadion: "Boisko GZLZS Grom", adres: "Sportowa 4, Osie" },
  "Grom Płonno": { stadion: "Stadion w Płonnie", adres: "Płonno 29D" },
  "Grom Więcbork": { stadion: "Stadion Miejski", adres: "Sportowa 1, Więcbork" },
  "Grot Gardno": { stadion: "Boisko LKS Grot", adres: "Niepodległości 51, Gardno" },
  "Grot Gorawino": { stadion: "Boisko LUKS Grot", adres: "Gorawino 63, 78-124" },
  "Grot Kowalki": { stadion: "Stadion LKS Grot Kowalki", adres: "Kowalki 29, 87-500 Rypin" },
  "Gryf Chronów": { stadion: "Boisko LKS Chronów", adres: "Chronów 234" },
  "Gryf Dobrowo": { adres: "Dobrowo 171, 78-220 Dobrowo" },
  "Gryf Goręczyno": { stadion: "Boisko KS Gryf", adres: "Sportowa 30, Goręczyno" },
  "Gryf II Wejherowo": { stadion: "Stadion WKS Gryf Wejherowo", adres: "ul. Wzgórze Wolności 1, 84-200 Wejherowo" },
  "Gryf Maszewo": { stadion: "Stadion Miejski", adres: "Sportowa 10, Maszewo" },
  "Gryf Polanów": { stadion: "Miejski Stadion Sportowy w Polanowie", adres: "Polna 4 (adres klubu), 76-010 Polanów" },
  "Gryf Sicienko": { stadion: "Stadion Gminny", adres: "Sportowa 2, Sicienko" },
  "KS Gryf Słupsk": { stadion: "Stadion przy ul. Zielonej 9 w Słupsku", adres: "ul. Zielona 9, 76-200 Słupsk" },
  "Gród Podegrodzie": { stadion: "Boisko LKS Gród", adres: "Podegrodzie 535" },
  "Grębałowianka Kraków": { stadion: "Stadion KS Grębałowianka", adres: "Grębałowska 12, Kraków" },
  "Gwardia II Koszalin": { stadion: "Stadion im. Stanisława Figasa", adres: "ul. Fałata 34, 75-431 Koszalin" },
  "Gwiazda Brzegi": { stadion: "​Klub Sportowy Gwiazda Brzegi", adres: "Brzegi 175" },
  "Gwiazda Bukowiec": { stadion: "Boisko KWTS Gwiazda", adres: "Owocowa, 86-122 Bukowiec" },
  "Gwiazda Karsin": { stadion: "Boisko sportowe", adres: "Kolejowa 12, Karsin" },
  "Gwiazda Starogród": { stadion: "Stadion Gwiazdy Tartak Starogród", adres: "34, Starogród" },
  "Gwiazda Sypniewo": { stadion: "Boisko piłkarskie w Sypniewie", adres: "Dworcowa 1, Sypniewo" },
  "Gwiazda Ściejowice": { stadion: "Boisko LKS Gwiazda", adres: "Ściejowice 260" },
  "Gwiazda Żalęcino": { stadion: "Boisko KS Gwiazda", adres: "Żalęcino 32/5, 73-115 Dolice" }, // stadion: https://regiowyniki.pl/mecz/300931/Pilka_Nozna/Zachodniopomorskie/Klasa_B/
  "Górka Szczereż": { stadion: "Stadion LKS Górka Szczereż" },
  "Górki Myślenice": { stadion: "Boisko sportowe w Myślenicach", adres: "3-go Maja 102C, 32-400 Myślenice" }, // stadion: https://regiowyniki.pl/mecz/298712/Pilka_Nozna/Malopolskie/Klasa_A/
  "Górnik Siedlec": { stadion: "Estadio la Siedlec", adres: "Siedlec 47" },
  "Górnik Wieliczka": { stadion: "Stadion Górnika Wieliczka", adres: "ul. Daniłowicza 6, 32-020 Wieliczka" },
  "Górzanka Nawojowa Góra": { stadion: "Boisko sportowe LKS Górzanka Nawojowa Góra", adres: "Nawojowa Góra, 32-065 Krzeszowice" }, // stadion: https://regiowyniki.pl/mecz/302303/Pilka_Nozna/Malopolskie/Klasa_B/
  "Głaz Tychowo": { stadion: "Stadion Gminny", adres: "Leśna 21 (adres klubu), 78-220 Tychowo" },
  "Halniak Maków Podhalański": { stadion: "Stadion Miejski MKS Halniak", adres: "Sportowa 2, Maków Podhalański" },
  "Halniak Targanice": { stadion: "Boisko Sportowe Halniak", adres: "Floriańska 2, Targanice" },
  "Hanza Goleniów": { stadion: "Stadion Miejski", adres: "Sportowa 25, Goleniów" },
  "Harnaś II Tymbark": { stadion: "Stadion KS Harnaś Tymbark", adres: "Tymbark 249, 34-650 Tymbark" },
  "Hejnał Krzyszkowice": { stadion: "Boisko piłkarskie w Krzyszkowicach", adres: "Krzyszkowice 7, 32-445 Krzyszkowice" },
  "Helena Nowy Sącz": { stadion: "Stadion KS Helena", adres: "Starowiejska 18, Nowy Sącz" },
  "Hubertus Biały Bór": { stadion: "Stadion Miejski", adres: "Sportowa 8, Biały Bór" },
  "Huragan Inwałd": { stadion: "LKS Huragan Inwałd", adres: "Kolejowa 27, Inwałd" },
  "Huragan Smolno": { stadion: "Stadion Huragan Smolno", adres: "ul. Jana Pawła II, Smolno, 84-100 Puck" },
  "Huragan Waksmund": { stadion: "Boisko LKS Huragan", adres: "Nowotarska 212, 34-431 Waksmund" },
  "Husaria Łapczyca": { stadion: "Boisko Sportowe na Smykowie", adres: "Łapczyca 139, 32-744 Łapczyca" },
  "Hutnik II Kraków": { stadion: "Stadion Miejski Hutnik", adres: "ul. Tadeusza Ptaszyckiego 4, 31-979 Kraków" },
  "Hutnik Szczecin": { stadion: "MOSRiR Szczecin \"N69\"", adres: "ul. Nehringa 69, 71-836 Szczecin" },
  "Hutnik Tur": { stadion: "Boisko sportowe KS Hutnik Hutnik Tur" },
  "Ikar II Odporyszów": { stadion: "Stadion LKS Ikar", adres: "Jana Pawła II 5, Odporyszów" },
  "Ikar Krosino": { stadion: "Boisko LZS Drzewiarz", adres: "Długa 1, Krosino" },
  "Ikar Odporyszów": { stadion: "Stadion LKS Ikar", adres: "Jana Pawła II 5, Odporyszów" },
  "Ina Goleniów": { stadion: "Stadion Miejski w Goleniowie", adres: "ul. Sportowa 25, Goleniów" },
  "Ina II Goleniów": { stadion: "Stadion Miejski w Goleniowie", adres: "ul. Sportowa 25, Goleniów" },
  "Ina II Ińsko": { stadion: "Stadion Miejski", adres: "Armii Krajowej 29, Ińsko" },
  "Ina Ińsko": { stadion: "Stadion Miejski", adres: "Armii Krajowej 29, Ińsko" },
  "Ina Nadarzyn": { stadion: "Stadion Gminnego Ośrodka Sportu w Nadarzynie", adres: "Żółwińska 20, Nadarzyn" },
  "Ina Recz": { stadion: "Stadion Miejski - Recz", adres: "Promenada 4a, Recz" },
  "Ina Stradzewo": { stadion: "Boisko w Stradzewie" },
  "Iskierka II Szczecin": { adres: "stadion przy ul. Topolowej (dz. Śmierdnica); biuro ul. Nauczycielska 30, 70-892 Szczecin-Śmierdnica" },
  "Iskierka Szczecin": { stadion: "Obiekt Sportowy Jezierzyce", adres: "stadion przy ul. Topolowej (dz. Śmierdnica); biuro ul. Nauczycielska 30, 70-892 Szczecin-Śmierdnica" }, // stadion: https://regiowyniki.pl/mecz/303456/Pilka_Nozna/Zachodniopomorskie/4_Liga/
  "Iskra Banie": { stadion: "Stadion BKP Iskra", adres: "Sportowa 1a, 74-110 Banie" },
  "Iskra Białogard": { stadion: "Stadion Miejski", adres: "Moniuszki 49, Białogard" },
  "Iskra Brzączowice": { stadion: "Boisko imienia Filipa Spyrki", adres: "Brzączowice 419" },
  "Iskra Ciechocin": { stadion: "Gminny Kompleks Sportowy w Elgiszewie", adres: "Elgiszewo 115, 87-408 Ciechocin" },
  "Iskra Czułów": { stadion: "Boisko LKS Iskra Czułów", adres: "Czułów 444" },
  "Iskra Golczewo": { stadion: "Stadion Miejski", adres: "Krótka 5, Golczewo" },
  "Iskra Głogoczów": { stadion: "Boisko piłkarskie LKS Iskra Głogoczów", adres: "Głogoczów 743" },
  "Iskra Kłanino": { stadion: "Boisko LUKS Iskra" },
  "Iskra Lutówko": { stadion: "Boisko KS Iskra", adres: "Lutówko 16/4, 74-320 Barlinek" },
  "Iskra Pomień": { stadion: "Stadion Miejski", adres: "Pomień 10, 73-210" },
  "Iskra Radwanowice": { stadion: "Boisko Iskra Radwanowice", adres: "Radwanowice 1" },
  "Iskra Zakrzów": { stadion: "Boisko KS Iskra", adres: "Zakrzów 145" },
  "Iskra Zamość-Rynarzewo": { stadion: "Stadion im. Jana Krzyżanowskiego" },
  "JKS Zelków": { stadion: "Stadion JKS Zelków" },
  "Jadowniczanka Jadowniki": { stadion: "Stadion LKS Jadowniczanka", adres: "Sportowa 24, Jadowniki" },
  "Jaguar III Gdańsk": { stadion: "Stadion KP Jaguar", adres: "Budowlanych 49, Gdańsk" },
  "Jaguar IV Gdańsk": { stadion: "Stadion KP Jaguar", adres: "Budowlanych 49, Gdańsk" },
  "Jantar Dziwnów": { stadion: "Stadion Miejski", adres: "Dziwna 1, Dziwnów" },
  "Jantar II Ustka": { stadion: "Stadion (lekkoatletyczno-piłkarski) przy ul. Sportowej w Ustce", adres: "Sportowa 17, 76-270 Ustka" },
  "Jantar Pawłowo": { stadion: "TKF Jantar Pawłowo", adres: "Tucholska 16, Pawłowo" },
  "Jantar Siemyśl": { stadion: "Boisko KS Jantar", adres: "Sportowa 2, 78-123 Siemyśl" },
  "Jantaria Pobłocie": { stadion: "Boisko KS Jantaria", adres: "Pobłocie 31, Pobłocie" },
  "LZS Domatowo": { stadion: "Boisko piłkarskie", adres: "Strażacka 1, Domatowo" },
  "Jastrząb Łosośnica": { stadion: "Boisko LKS Jastrząb", adres: "Łosośnica 29, 72-315 Resko" }, // stadion: https://regiowyniki.pl/mecz/300220/Pilka_Nozna/Zachodniopomorskie/Klasa_B/
  "Jastrzębiec Książ Wielki": { stadion: "Stadion Piłkarski Klubu SKS Jastrzębiec Książ Wielki", adres: "Książ Wielki 17" },
  "Jawor Jawornik": { stadion: "Boisko LKS Jawor", adres: "Jawornik, 32-400 Myślenice" },
  "Jedność Przewłoki": { stadion: "Boisko piłkarskie", adres: "Przewłoki, 73-116" },
  "Jedność Tuczno": { stadion: "Boisko piłkarskie", adres: "Wolności, 78-640 Tuczno" }, // stadion: https://regiowyniki.pl/mecz/302009/Pilka_Nozna/Zachodniopomorskie/Klasa_A/
  "Jeziorak II Szczecin": { adres: "Produkcyjna 25/10 (dz. Załom), 70-895 Szczecin" },
  "Jeziorak Szczecin": { stadion: "Obiekt Sportowy Szczecin-Załom", adres: "Produkcyjna 25/10, 70-895 Szczecin" }, // stadion: https://regiowyniki.pl/mecz/303861/Pilka_Nozna/Zachodniopomorskie/Klasa_okregowa/
  "Jeziorak Zbiczno": { stadion: "Boisko sportowe", adres: "Szosa Brodnicka 77, Zbiczno" },
  "Jordan Jordanów": { stadion: "Stadion Miejski", adres: "Kolejowa 79, Jordanów" },
  "Jordan Sum II Zakliczyn": { stadion: "Boisko KS Jordan", adres: "Podlesie 63, Zakliczyn" },
  "Jordan Sum Zakliczyn": { stadion: "Boisko KS Jordan", adres: "Podlesie 63, Zakliczyn" },
  "Jutrzenka Giebułtów": { stadion: "Stadion LKS Jutrzenka", adres: "Sportowa 3, Giebułtów" },
  "Jutrzenka Ostrężnica": { stadion: "Boisko Jutrzenka Ostrężnica", adres: "Ostrężnica 249" },
  "Juvenia Prandocin": { stadion: "Stadion Prandocin", adres: "Prandocin 70, 32-090 Słomniki" },
  "KPT Nawojowa": { stadion: "Stadion Nawojowa", adres: "Lipowa 3, Nawojowa" },
  "KR Jodłówka": { stadion: "Boisko KR Jodłówka", adres: "Jodłówka 21" },
  "KS Bobowa": { stadion: "Boisko piłkarskie KS Bobowa", adres: "Sportowa 2, Bobowa" },
  "KS Brzoza": { stadion: "Stadion KS Brzoza", adres: "Powstańców Wielkopolskich 37, Brzoza" },
  "KS Bytonia": { stadion: "Boisko Sportowe", adres: "Kasztelańska 3, 83-210 Bytonia" },
  "KS Chwaszczyno": { stadion: "Toyota Arena", adres: "ul. Żeromskiego 7, 80-209 Chwaszczyno" },
  "KS Czernin": { stadion: "LAStadion Czernin" },
  "KS Damnica": { stadion: "Stadion Gminny", adres: "Wincentego Witosa 11, Damnica" },
  "Kaliszanka Dziemiany": { adres: "ul. 8 Marca 3, 83-425 Dziemiany" },
  "KS Grabiny Zameczek": { adres: "Zameczek 92, 83-022 Suchy Dąb" },
  "KS Gwda Wielka": { stadion: "Boisko Szkolne", adres: "Polna 26, 78-422 Gwda Wielka" },
  "KS II Wołczkowo-Bezrzecze": { adres: "Lipowa 13, 72-003 Wołczkowo (gm. Dobra)" },
  "KS Mściszewice": { stadion: "KS Mściszewice", adres: "Sportowa 5, Mściszewice" },
  "KS Niwka": { stadion: "Stadion LKS Niwka", adres: "Niwka 25" },
  "KS Ropa": { stadion: "Stadion Ropa", adres: "Ropa 780" },
  "KS Skorzewo": { stadion: "Boisko KS Skorzewo", adres: "Fr. Peplińskiego 21, Skorzewo" },
  "KS Sulmin": { stadion: "Boisko w Sulminie", adres: "Św. Floriana 16, Sulmin" },
  "KS Wołczkowo-Bezrzecze": { stadion: "Boisko w Wołczkowie", adres: "Lipowa 13, 72-003 Wołczkowo (gm. Dobra)" }, // stadion: https://regiowyniki.pl/mecz/304006/Pilka_Nozna/Zachodniopomorskie/Klasa_okregowa/
  "KS Wójcina": { stadion: "Boisko piłkarskie LZS Wójcina" },
  "KS Włynkówko": { stadion: "Stadion Piłkarski" },
  "KS Zakopane": { stadion: "Stadion COS", adres: "Orkana 2, 34-500 Zakopane" }, // stadion: https://regiowyniki.pl/mecz/302197/Pilka_Nozna/Malopolskie/Liga_okregowa/
  "KS Zaleskie": { stadion: "Boisko Piłkarskie" },
  "KS Żalno": { stadion: "Boisko Żalno", adres: "Sportowa 1, Żalno" },
  "Kalwarianka II Kalwaria Zebrzydowska": { stadion: "Stadion MKS Kalwarianka", adres: "Mickiewicza 16, Kalwaria Zebrzydowska" },
  "Kalwarianka Kalwaria Zebrzydowska": { stadion: "Stadion MKS Kalwarianka", adres: "Mickiewicza 16, Kalwaria Zebrzydowska" },
  "Kamionka Kamień Krajeński": { stadion: "Stadion LKS Kamionka", adres: "Szkolna, 89-430 Kamień Krajeński" },
  "Kasta Szczecin Majowe": { stadion: "Boisko OKS Kasta Majowe", adres: "Prosta 1, Szczecin" },
  "Kaszowianka Kaszów": { stadion: "Boisko LKS Kaszowianka", adres: "Kaszów 500" },
  "Kasztelan Papowo Biskupie": { stadion: "Stadion Kasztelan", adres: "Firlus 32, 86-221" },
  "Kaszubia II Studzienice": { stadion: "Stadion KS Kaszubia", adres: "Brzozowa 5, Studzienice" },
  "Kaszubia Studzienice": { stadion: "Stadion KS Kaszubia", adres: "Brzozowa 5, Studzienice" },
  "Kikolanka-Ogończyk Kikół": { stadion: "Stadion Sportowy Kikół", adres: "Kasztelańska 1, Kikół" },
  "Klon Krzymów": { stadion: "Boisko sportowe w Krzymowie", adres: "Nawodna, 74-506 Krzymów" },
  "Klon Krzęcin": { stadion: "Stadion w Krzęcinie", adres: "Jeziorna 5 (nowszy; starszy: Tylna 7), 73-231 Krzęcin" }, // stadion: https://regiowyniki.pl/mecz/305337/Pilka_Nozna/Zachodniopomorskie/Klasa_okregowa/
  "Kluczevia II Stargard": { stadion: "Stadion ZKS Kluczevia", adres: "stadion ul. Niemcewicza; klub ul. Broniewskiego 23, 73-102 Stargard" },
  "Kolejarz II Chojnice": { stadion: "Stadion Miejski „Kolejarz”", adres: "ul. Lichnowska 1, Chojnice" },
  "Kolorowi Krusza Zamkowa": { stadion: "Boisko sportowe w Kruszy Zamkowej", adres: "Gruszczyńskiego 2/32, 88-100 Inowrocław" },
  "Koral Mostkowo": { stadion: "Boisko KS Koral Mostkowo", adres: "Mostkowo 37b" },
  "Korona Brzeźnica": { stadion: "Boisko piłkarskie", adres: "Kościelna 10, Brzeźnica" },
  "Korona Cedry Małe": { stadion: "Boisko piłkarskie Cedry Wielkie", adres: "Żuławska 51, 83-020 Cedry Wielkie" }, // stadion: https://regiowyniki.pl/mecz/304325/Pilka_Nozna/Pomorskie/Klasa_A/
  "Korona Człopa": { stadion: "Stadion Miejski", adres: "Strzelecka 2, Człopa" },
  "Korona II Kielce": { adres: "ul. Ściegiennego 8, 25-033 Kielce" },
  "Korona Lgota": { stadion: "Boisko sportowe Lgota", adres: "Sportowa, 32-543 Myślachowice Lgota" },
  "Korona Mętków": { stadion: "Stadion KS Korona Mętków", adres: "Nadwiślańska 32, Mętków" },
  "Korona Raduń": { stadion: "Boisko piłkarskie", adres: "Raduń 57, 73-200 Choszczno" },
  "Korona Rywałd": { stadion: "Boisko Sportowe w Rywałdzie", adres: "Szkolna 6, Rywałd" },
  "Korona Stuchowo": { stadion: "Boisko GKS Korona", adres: "Stuchowo 62b, 72-405" },
  "Kosynierzy Łuczyce": { stadion: "Stadion LKS Kosynierzy", adres: "Pod Lipami 2, Łuczyce" },
  "Kotwica II Kołobrzeg": { stadion: "Miejski Stadion Piłkarski im. Sebastiana Karpiniuka", adres: "ul. Śliwińskiego 10, 78-100 Kołobrzeg" },
  "Krajna Sępólno Krajeńskie": { stadion: "Stadion MLKS Krajna", adres: "Chojnicka 19, Sępólno Krajeńskie" },
  "Krokus II Przyszowa": { adres: "Przyszowa 25, 34-604 Przyszowa" },
  "Krokus Przyszowa": { stadion: "Stadion w Świdniku", adres: "Przyszowa 25, 34-604 Przyszowa" }, // stadion: https://regiowyniki.pl/mecz/297342/Pilka_Nozna/Malopolskie/Klasa_A/
  "Królovia Królowa Górna": { stadion: "Boisko piłkarskie Lks Królovia Królowa Górna", adres: "Królowa Górna 22" },
  "Kujawiak Kowal": { stadion: "Stadion Miejski im. Kazimierza Górskiego", adres: "Dobiegniewska 16, Kowal" },
  "Kujawiak Kruszyn": { stadion: "Stadion LZS Kujawiak", adres: "Sportowa 4, Kruszyn" },
  "Kujawiak Sukowy": { stadion: "Boisko Sukowy" },
  "Kujawianka Izbica Kujawska": { stadion: "Stadion Miejsko-Gminny", adres: "Sportowa 1a, Izbica Kujawska" },
  "Kujawianka Strzelno": { stadion: "Stadion Miejski im. Ludwika Woźnicy", adres: "Sportowa 12, Strzelno" },
  "Kujawskie Pogranicze Jeziora Wielkie": { stadion: "Stadion Kujawskie Pogranicze Jeziora Wielkie", adres: "Jeziora Wielkie 104" },
  "Kujawy Markowice": { stadion: "Boisko Kujawy Markowice", adres: "16B, Markowice" },
  "Kłos II Pełczyce": { stadion: "Stadion Miejski", adres: "Bolesława Chrobrego 5b, Pełczyce" },
  "Kłos Kamienny Jaz": { stadion: "Boisko w Kamiennym Jazie", adres: "Kamienny Jaz bn, 74-500" },
  "Kłos Pełczyce": { stadion: "Stadion Miejski", adres: "Bolesława Chrobrego 5b, Pełczyce" },
  "Kłos Słupiec": { stadion: "Stadion piłkarski KŁOS Słupiec", adres: "Słupiec 24" },
  "LKP Nowa Karczma": { adres: "ul. Gdańska 6, 83-404 Nowa Karczma" },
  "LKS Bobrek": { stadion: "Stadion LKS Bobrek", adres: "Jarzębinowa 2, Bobrek" },
  "LKS Bystra": { stadion: "Boisko sportowe", adres: "Bystra 150, 38-300 Gorlice" }, // stadion: https://regiowyniki.pl/mecz/295558/Pilka_Nozna/Malopolskie/Klasa_A/
  "LKS Dąbrowa Chełmińska": { stadion: "Stadion LKS Dąbrowa Chełmińska", adres: "Sportowa 1, Dąbrowa Chełmińska" },
  "LKS Gorzów": { stadion: "Stadion LKS Gorzów", adres: "Sportowa 2, Gorzów" },
  "LKS Jodłownik": { stadion: "Boisko sportowe", adres: "Jodłownik 126" },
  "LKS Kobylanka": { stadion: "Boisko LKS Kobylanka", adres: "Kobylanka 413" },
  "LKS Mogilany": { stadion: "Boisko LKS Mogilany", adres: "Sportowa 31, Mogilany" },
  "LKS Mordarka": { stadion: "Stadion LKS Mordarka", adres: "Mordarka 145, 34-600 Mordarka" },
  "LKS Niedźwiedź": { stadion: "Stadion LKS Niedźwiedź", adres: "Niedźwiedź 3, 32-090 Słomniki" }, // stadion: https://regiowyniki.pl/mecz/298582/Pilka_Nozna/Malopolskie/Liga_okregowa/
  "LKS Nowa Jastrząbka": { stadion: "Stadion KS Nowa Jastrząbka", adres: "Nowa Jastrząbka 33a, 33-151 Nowa Jastrząbka" }, // stadion: https://regiowyniki.pl/mecz/303631/Pilka_Nozna/Malopolskie/5_Liga/
  "LKS Polanowice": { stadion: "Boisko LKS Polanowice", adres: "Polanowice 126/2, 32-090 Słomniki" },
  "LKS Poręba Wielka": { stadion: "Stadion LKS Poręba", adres: "Wykręt 1, Poręba Wielka" },
  "LKS Rajsko": { stadion: "Stadion LKS Rajsko", adres: "Szeroka 13, Rajsko" },
  "LKS Rupniów": { stadion: "Stadion Sportowy Rupniów", adres: "Rupniów 247" },
  "LKS Rybie": { stadion: "Stadion im. Romana Szumilasa", adres: "Stare Rybie 11, 34-652 Nowe Rybie" }, // stadion: https://regiowyniki.pl/mecz/295119/Pilka_Nozna/Malopolskie/Klasa_B/
  "LKS Szaflary": { stadion: "Stadion LKS Szaflary", adres: "Suskiego 164b, Szaflary" },
  "LKS Szymbark": { stadion: "Stadion Piłkarski W Szymbarku-im. Kazimierza Szury", adres: "Szymbark 703" },
  "LKS Uście Gorlickie": { stadion: "Boisko LKS Uście Gorlickie", adres: "Uście Gorlickie 296" },
  "LKS Waplewo Wielkie": { stadion: "Stadion LKS Waplewo Wielkie", adres: "Waplewo Wielkie, 82-410 Stary Targ" }, // stadion: https://regiowyniki.pl/mecz/303605/Pilka_Nozna/Pomorskie/Klasa_B/
  "LKS Wietrzychowice": { stadion: "Stadion LKS Wietrzychowice", adres: "Wietrzychowice 38" },
  "LKS Wójtowa": { stadion: "Stadion Piłkarski LKS Wójtowa", adres: "Wójtowa 54" },
  "LKS Zagórzany": { stadion: "Stadion LKS Zagórzany", adres: "Zagórzany 713" },
  "LKS Ładna": { stadion: "Boisko LKS Ładna", adres: "Ładna 49a, 33-156 Skrzyszów" },
  "LKS Łebunia": { stadion: "Stadion Gminny w Cewicach", adres: "Łebunia 22, 84-312 Cewice" }, // stadion: https://www.europlan-online.de/stadion-gminny-w-cewicach/stadion-82513.html
  "LKS Łużna": { stadion: "Stadion Sportowy", adres: "Łużna 623" },
  "LKS Łęka": { stadion: "LKS ŁĘKA STADION", adres: "Łęka 50, 33-322 Korzenna" },
  "LKS Śledziejowice": { stadion: "Stadion LKS Śledziejowice", adres: "Niedzielskich 28, Śledziejowice" },
  "LKS Świniarsko": { stadion: "Stadion LKS Świniarsko", adres: "Świniarsko 1" },
  "LKS Żarki": { stadion: "Stadion LKS Żarki", adres: "Klubowa 5, Żarki" },
  "LTP II Lubanie": { stadion: "Stadion LTP Lubanie", adres: "87-732 Lubanie" },
  "LTP Lubanie": { stadion: "Stadion LTP Lubanie", adres: "87-732 Lubanie" },
  "LUKS Krzywin": { stadion: "Boisko piłkarskie", adres: "Widuchowska 14, Krzywin" },
  "LUKS Skrzyszów": { stadion: "Boisko LUKS Skrzyszów", adres: "Skrzyszów 410, 33-156 Skrzyszów" },
  "LUKS Wola Radłowska": { stadion: "Stadion LUKSu Woli Radłowskiej", adres: "Wola Radłowska 67" },
  "LZS Bobrowo": { stadion: "Stadion Gminny", adres: "28, Bobrowo" },
  "LZS Grochowiska Księże": { stadion: "Stadion LZS Grochowiska Księże", adres: "Grochowiska Księże 10a, 88-420 Rogowo" },
  "LZS Kowalewice": { stadion: "Stadion Wiejski/Gminny w Kowalewicach", adres: "Kowalewice 34/10, 76-150 Kowalewice (gm. Darłowo, poczta Darłowo)" },
  "LZS Kościelec": { stadion: "Stadion LZS Kościelec Kujawski", adres: "Kościelec, 88-170 Pakość" },
  "KS Kębłowo": { stadion: "Stadion LZS Kębłowo", adres: "gen. Andersa 32, Kębłowo" },
  "LZS Luszowice": { stadion: "Stadion Miejski w Luszowicach" },
  "LZS Mędrzechów": { stadion: "Stadion sportowy LZS Mędrzechów", adres: "Rynek 15, 33-221 Mędrzechów" },
  "LZS Wałdowo": { stadion: "Boisko LZS Wałdowo", adres: "90, Wałdowo" },
  "KS Więckowy": { stadion: "Boisko Sołeckie w Więckowach", adres: "Więckowy 65, 83-250 Skarszewy" },
  "Laskovia Laskowa": { stadion: "Stadion Klubu Laskovia", adres: "Laskowa 512, 34-602 Laskowa" },
  "Latarnik Choczewo": { stadion: "Boisko Sportowe w Choczewie", adres: "Janusza Kusocińskiego 7, Choczewo" },
  "Latarnik II Choczewo": { stadion: "Boisko Sportowe w Choczewie", adres: "Janusza Kusocińskiego 7, Choczewo" },
  "Lech Czaplinek": { stadion: "Stadion Miejski", adres: "Parkowa 2, Czaplinek" },
  "Lech Dobre": { stadion: "Stadion MGKS Lech Dobre", adres: "Szkolna 7, 88-210, 88-210 Dobre" },
  "Legion Strączno": { stadion: "Strączno Arena", adres: "Strączno 103, 78-642" },
  "Leśnik II Kliniska Wielkie": { stadion: "Boisko UKS Leśnik", adres: "Anny Jagiellonki 1, Kliniska WIelkie" },
  "Leśnik Kliniska Wielkie": { stadion: "Boisko UKS Leśnik", adres: "Anny Jagiellonki 1, Kliniska WIelkie" },
  "Lider Włocławek": { stadion: "Boisko sportowe (ul. Chopina)", adres: "Chopina 8, 87-800 Włocławek" },
  "Lipniczanka Lipnica": { stadion: "Boisko Piłkarskie", adres: "Polna 1, Lipnica" },
  "Lipno Stęszew": { stadion: "Boisko Lipno Stęszew", adres: "ul. Trzebawska 15, Stęszew" },
  "Lisovia Lisewo": { stadion: "stadion przy ul. Wyzwolenia 15, Lisewo Malborskie", adres: "Niepodległości 3, 82-224 Lisewo Malborskie" },
  "Liszczanka Liszki": { stadion: "Boisko Liszczanka Liszki", adres: "Księdza Baścika 24, Liszki" },
  "Lotnik Kryspinów": { stadion: "Stadion Lotnik Kryspinów", adres: "Sportowa 1, Kryspinów" },
  "Lubań II Maniowy/Kluszkowce": { stadion: "Stadion LKS Lubań", adres: "Gorczańska 6a, Maniowy" },
  "Lubań Maniowy": { stadion: "Stadion LKS Lubań", adres: "Gorczańska 6a, Maniowy" },
  "Lubań Tylmanowa": { stadion: "Bisko KS Lubań", adres: "Kozielce 296, Tylmanowa" },
  "Lubomir Wiśniowa": { stadion: "Stadion Gminny w Poznachowicach Dolnych" },
  "MGKS Lubraniec": { stadion: "Stadion Sportowy MGKS Lubraniec", adres: "Sportowa 8, Lubraniec" },
  "MKP Szlachta": { stadion: "Stadion Gminny Im. Włodzimierza Kuchty W Szlachcie", adres: "Boczna 5, 83-243 Szlachta" },
  "MKS Debrzno": { stadion: "Stadion Miejski", adres: "ul. Traugutta 2, 77-310 Debrzno" },
  "MKS Fablok Chrzanów": { stadion: "Boisko MKS Fablok", adres: "ul. Szpitalna 78a, 32-500 Chrzanów" }, // stadion: https://regiowyniki.pl/mecz/298616/Pilka_Nozna/Malopolskie/Klasa_A/
  "MKS II Trzebinia": { stadion: "Stadion MKS Trzebinia", adres: "ulica Kościuszki 33, 32-540 Trzebinia" },
  "MKS II Władysławowo": { stadion: "Stadion Miejski, ul. Żwirowa, 84-120 Władysławowo" },
  "MKS Libiąż": { stadion: "Stadion Miejski", adres: "Piłsudskiego 10, Libiąż" },
  "MZKS Alwernia": { stadion: "Stadion Miejski", adres: "Zygmunta Zięby 1, Alwernia" },
  "MZKS II Alwernia": { stadion: "Stadion Miejski", adres: "Zygmunta Zięby 1, Alwernia" },
  "Macierz Lipnica Murowana": { stadion: "Boisko LKS Macierz", adres: "Lipnica Dolna 276, 32-724 Lipnica Murowana" }, // stadion: https://regiowyniki.pl/mecz/299287/Pilka_Nozna/Malopolskie/Klasa_A/
  "Masovia Maszewo": { stadion: "Stadion Miejski", adres: "Sportowa 10, Maszewo" },
  "Maszycanka Maszyce": { stadion: "LKS Maszycanka Maszyce", adres: "Maszyce 22, 32-077 Smardzowice" }, // stadion: https://regiowyniki.pl/mecz/300571/Pilka_Nozna/Malopolskie/Klasa_B/
  "Mechanik Bobolice": { stadion: "Stadion Miejski w Bobolicach", adres: "ul. Mickiewicza 20, 76-020 Bobolice" },
  "Mechanik Warnice": { stadion: "Boisko GLKS Mechanik", adres: "Warnice 66, 74-201" }, // stadion: https://regiowyniki.pl/mecz/303287/Pilka_Nozna/Zachodniopomorskie/Klasa_okregowa/
  "Meteor Pinczyn": { stadion: "Boisko KS Meteor", adres: "Semlińska 17, Pinczyn" },
  "Mewa Resko": { stadion: "Stadion Miejski", adres: "aleja Wolności 4b, Resko" },
  "Michałowianka II Michałowice": { stadion: "KS Michałowianka" },
  "Michałowianka Michałowice": { stadion: "KS Michałowianka" },
  "Mierzynianka Mierzyn": { stadion: "Boisko GKS Mierzynianka", adres: "Długa 20c, Mierzyn" },
  "Mieszko Mieszkowice": { stadion: "Stadion Piłkarski", adres: "Janusza Kusocińskiego 1, Mieszkowice" },
  "Mikrus Szadłowice": { stadion: "Boisko piłkarskie", adres: "8, Szadłowice" },
  "Milenium Radziemice": { stadion: "Boisko Wężerów", adres: "Radziemice 74, 32-107 Radziemice" }, // stadion: https://regiowyniki.pl/mecz/304243/Pilka_Nozna/Malopolskie/Klasa_B/
  "Mirstal Mirosławiec": { stadion: "Stadion KS Mirstal", adres: "Parkowa 8, Mirosławiec" },
  "Moravia Morawica": { stadion: "Stadion Gminny", adres: "Kielecka 38, 26-026 Morawica" },
  "Morzycko II Moryń": { stadion: "Stadion Miejski", adres: "Odrzańska 2f, Moryń" },
  "Morzycko Moryń": { stadion: "Stadion Miejski", adres: "Odrzańska 2f, Moryń" },
  "Moszczanka Moszczenica": { stadion: "Stadion Moszczanka Moszczenica", adres: "Średnie 6, Moszczenica" },
  "Motława Suchy Dąb": { stadion: "Boisko sportowe", adres: "Sportowa 41A, Suchy Dąb" },
  "Mustang II Ostaszewo": { stadion: "Stadion LZS Mustang", adres: "16/18, Ostaszewo" },
  "Mustang Ostaszewo": { stadion: "Stadion LZS Mustang", adres: "16/18, Ostaszewo" },
  "Myśla Dargomyśl": { stadion: "Boisko KS Myśla", adres: "Dargomyśl 49" },
  "Myśliwiec Gostycyn": { stadion: "Stadion CSR", adres: "Sępoleńska 12a, Gostycyn" },
  "Myśliwiec Tuchomie": { stadion: "Stadion Gminny w Tuchomiu", adres: "ul. Sobieskiego 18, 77-133 Tuchomie" },
  "Nadwiślanin Gromiec": { stadion: "Boisko LKS Nadwiślanin", adres: "Broniewskiego 15, Gromiec" },
  "Nadwiślanka II Okleśna": { stadion: "Boisko LKS Nadwiślanka", adres: "Relaksowa 3, Okleśna" },
  "Nadwiślanka Okleśna": { stadion: "Boisko LKS Nadwiślanka", adres: "Relaksowa 3, Okleśna" },
  "Nafta Kryg": { stadion: "Stadion LKS Nafta Kryg", adres: "Kryg 253" },
  "Naprzód II Jabłonowo Pomorskie": { stadion: "Stadion Miejski", adres: "Słoneczna 3, 87-330 Jabłonowo Pomorskie" },
  "Naprzód Jabłonowo Pomorskie": { stadion: "Stadion Miejski", adres: "Słoneczna 3, 87-330 Jabłonowo Pomorskie" },
  "Naprzód Sobolów": { stadion: "Boisko LKS Naprzód", adres: "Sobolów 23" },
  "Naroże Juszczyn": { stadion: "Boisko LKS Naroże" },
  "Niegoszowianka Niegoszowice": { stadion: "Stadion LKS \"Niegoszowianka\"", adres: "Kochanów 60, Niegoszowice" },
  "Nieszkowianka Nieszkowice Małe": { stadion: "Boisko piłkarskie", adres: "Nieszkowice Małe 85" },
  "Niwa Nowa Wieś": { stadion: "Stadion LKS Niwa", adres: "Św. Floriana 68, Nowa Wieś" },
  "Nogat Malbork": { stadion: "Stadion Miejski w Malborku", adres: "Kasprowicza 3A/1, 82-200 Malbork" }, // stadion: https://regiowyniki.pl/mecz/305240/Pilka_Nozna/Pomorskie/Klasa_B/
  "Noteć Czarnków": { stadion: "Stadion OSiR w Czarnkowie (Stadion Noteci)", adres: "ul. Nowa 8, 64-700 Czarnków" },
  "Noteć Gębice": { stadion: "Stadion KS Noteć", adres: "Wolności 19, Gębice" },
  "Noteć Inowrocław": { stadion: "Stadion Miejski III", adres: "Rakowicza 93, 88-101 Inowrocław" }, // stadion: https://regiowyniki.pl/mecz/305243/Pilka_Nozna/Kujawsko-Pomorskie/Klasa_B/
  "Noteć Łabiszyn": { stadion: "Stadion Miejski", adres: "Żnińska, 89-210 Łabiszyn" },
  "Novi Narama": { stadion: "Boisko w Naramie" },
  "Novi/Rzezawianka Rzezawa": { stadion: "Stadion GOSiR", adres: "Wiśniowa 68, Rzezawa" },
  "Nowi Nowa Cerkiew": { stadion: "Boisko sportowe Nowi Nowa Cerkiew", adres: "18 Pułku Ułanów Pomorskich 7, Nowa Cerkiew" },
  "Odra Chojna": { stadion: "Stadion Miejski Chojna", adres: "ul. Wojska Polskiego 16, 74-500 Chojna" },
  "Odra II Chojna": { stadion: "Stadion Miejski Chojna", adres: "ul. Wojska Polskiego 16, 74-500 Chojna" },
  "Odrzanka Radziszewo": { stadion: "Stadion LZS Odrzanka", adres: "Sportowa 1, 74-107 Radziszewo (gm. Gryfino, poczta Daleszewo)" }, // stadion: https://regiowyniki.pl/mecz/300413/Pilka_Nozna/Zachodniopomorskie/Klasa_A/
  "Ogień Sękowa": { stadion: "Stadion Gminny", adres: "Sękowa 406" },
  "Ogniwo Babinek": { stadion: "Boisko KS Ogniwo", adres: "Babinek 28" },
  "Ogniwo Dzwonowo": { stadion: "Boisko sportowe", adres: "Droga Stargardzka 56, Dzwonowo" },
  "Ogniwo II Babinek": { stadion: "Boisko KS Ogniwo", adres: "Babinek 28" },
  "Ogniwo Piwniczna-Zdrój": { stadion: "Boisko KS Ogniwo", adres: "Krynicka 2, Piwniczna-Zdrój" },
  "Ogniwo Sopot": { stadion: "Stadion Miejski MKS Ogniwo", adres: "Jana z Kolna 18, Sopot" },
  "Ogniwo Zegartowice": { stadion: "Stadion KS Ogniwo Zegartowice" },
  "Okocimski KS Brzesko": { stadion: "Stadion OKS Brzesko", adres: "ul. Okocimska 34, 32-800 Brzesko" },
  "Okocimski KS II Brzesko": { stadion: "Stadion OKS Brzesko", adres: "ul. Okocimska 34, 32-800 Brzesko" },
  "Oldboys Kwidzyn": { stadion: "Stadion Miejski", adres: "ul. Chopina 21, 82-500 Kwidzyn" }, // stadion: https://regiowyniki.pl/mecz/300924/Pilka_Nozna/Pomorskie/Klasa_B/
  "Olimp Gościno": { stadion: "Stadion Miejski", adres: "IV Dywizji Wojska Polskiego 68, Gościno" },
  "Olimp Złocieniec": { stadion: "Stadion Miejski w Złocieńcu", adres: "Połczyńska 1, 78-520 Złocieniec" },
  "Olimpia Biskupice Radłowskie": { stadion: "LKS \"OLIMPIA\" Biskupice Radłowskie", adres: "Sportowa 1, Biskupice Radłowskie, 33-130 Radłów" },
  "Olimpia Chocznia": { stadion: "Boisko LKS Olimpia", adres: "Kościelna 1, Chocznia" },
  "Olimpia Czaple Wielkie": { stadion: "LKS Olimpia Czaple Wielkie" },
  "Olimpia Dąbrowa": { stadion: "GLZS\"Olimpia\" Dąbrowa", adres: "Sportowa 9, Dąbrowa" },
  "Olimpia Osowa": { stadion: "Klub Sportowy Olimpia Osowa piłka nożna", adres: "Profesora Michała Siedleckiego 14, Gdańsk" },
  "Olimpia Pisarzowa": { stadion: "Stadion Olimpia Pisarzowa", adres: "Pisarzowa 1" },
  "Olimpia Wtelno": { stadion: "Boisko WKS Olimpia", adres: "Szkolna 7, Wtelno" },
  "Olimpijczyk Racławice": { stadion: "Stadion LKS Racławice", adres: "Racławice 103" },
  "Opatrunki Toruń": { stadion: "Stadion TKP Elana", adres: "Żółkiewskiego 20/26, 87-100 Toruń" }, // stadion: https://regiowyniki.pl/mecz/303913/Pilka_Nozna/Kujawsko-Pomorskie/Klasa_B/
  "Orawa Jabłonka": { stadion: "Boisko LKS Orawa", adres: "1 Maja 5, Jabłonka" },
  "Orkan Dalewo": { stadion: "Boisko LZS Orkan", adres: "Dalewo 60a, 73-121 Marianowo" },
  "Orkan Gostkowo": { stadion: "Stadion w Gostkowie", adres: "Gostkowo 20, Gostkowo" },
  "Orkan Huta Brusy": { stadion: "Stadion Sportowy Orkan Huta" },
  "Orkan Niedźwiedź": { stadion: "Boisko Orkan Niedźwiedź", adres: "Niedźwiedź 233" },
  "Orkan Raba Wyżna": { stadion: "Boisko LKS Orkan", adres: "Raba Wyżna 294, 34-721 Raba Wyżna" },
  "Orkan Rumia": { stadion: "Stadion MOSiR w Rumi", adres: "ul. Mickiewicza 49, 84-230 Rumia" },
  "Orkan Suchań": { stadion: "Stadion Suchań Sportowa", adres: "Sportowa 1, Suchań" },
  "Orkan Szczyrzyc": { stadion: "Stadion LKS Orkan", adres: "Szczyrzyc 23, 34-623 Szczyrzyc" },
  "Orlik II Przodkowo": { stadion: "Stadion Gminny", adres: "Sportowa 1, Przodkowo" },
  "Orlik Przodkowo": { stadion: "Stadion Gminny", adres: "Sportowa 1, Przodkowo" },
  "Orlęta Aleksandrów Kujawski": { stadion: "Stadion Miejski", adres: "Władysława Sikorskiego 8, Aleksandrów Kujawski" },
  "Orlęta II Reda": { stadion: "Stadion MOSiR w Redzie", adres: "ul. Łąkowa 59, 84-240 Reda" },
  "Orlęta Rudawa": { stadion: "Stadion LKS Orlęta", adres: "Legionów Polskich 3, Rudawa" },
  "Orzeł Balin": { stadion: "Boisko Orzeł Balin", adres: "Spółdzielców 32, Balin" },
  "Orzeł Bierzwnik": { stadion: "Stadion Gminny", adres: "Szkolna 18, Bierzwnik" },
  "Orzeł Bębło": { stadion: "Stadion LKS Orzeł", adres: "Sportowa 14, Bębło" },
  "Orzeł Cikowice": { stadion: "Boisko KS Orzeł", adres: "Cikowice 71, 32-700 Bochnia" },
  "Orzeł Dobra": { stadion: "Stadion Miejski", adres: "Sportowa 1, Dobra" },
  "Orzeł Dębno": { stadion: "Boisko LKS Orzeł", adres: "Wola Dębińska 216, Dębno" },
  "Orzeł Gołubie": { stadion: "Boisko sportowe KS Orzeł Gołubie", adres: "Sambora II 17, Gołubie" },
  "Orzeł Grzędzice": { stadion: "Boisko LZS Orzeł", adres: "Lipowa 33, 73-110 Grzędzice" },
  "Orzeł Głogowo": { stadion: "Boisko piłkarskie", adres: "Sportowa 40, Głogowo" },
  "Orzeł II Kcynia": { stadion: "Boisko MLKS Orzeł", adres: "Poznańska 31, Kcynia" },
  "Orzeł II Trzcińsko-Zdrój": { stadion: "Stadion Miejski im. Ryszarda Wierzbińskiego", adres: "ul. Polna, 74-510 Trzcińsko-Zdrój" },
  "Orzeł II Wałcz": { adres: "ul. Wojska Polskiego 25A, 78-600 Wałcz" },
  "Orzeł Iwanowice": { stadion: "Stadion Gminny w Biskupicach", adres: "Poskwitów 136a, 32-095 Iwanowice" },
  "Orzeł Kcynia": { stadion: "Boisko MLKS Orzeł", adres: "Poznańska 31, Kcynia" },
  "Orzeł Małkocin": { stadion: "Boisko KP Orzeł", adres: "Małkocin, 73-110" },
  "Orzeł Miechowice Małe": { stadion: "Stadion sportowy Miechowice Małe" },
  "Orzeł Mrzeżyno": { stadion: "Stadion OSiR", adres: "Jednostka Wojskowa 3346, 72-331 Mrzeżyno" }, // stadion: https://regiowyniki.pl/mecz/305442/Pilka_Nozna/Zachodniopomorskie/Klasa_A/
  "Orzeł Myślenice": { stadion: "Stadion LKS Orzeł", adres: "Andrzeja Marka 7, Myślenice" },
  "Orzeł Nowa Wieś": { stadion: "Boisko UKS Orzeł", adres: "Nowa Wieś 41" },
  "Orzeł Osowo": { stadion: "Stadion Sportowy KS Orzeł Osowo", adres: "Wielewska 46, Osowo" },
  "Orzeł Piaski Wielkie (Kraków)": { stadion: "Stadion im. ks. Franciszka Dźwigońskiego", adres: "Niebieska 2, 30-685 Kraków" },
  "Orzeł Przyłęki": { stadion: "Boisko LKS Orzeł", adres: "Zabytkowa 5, Przyłęki" },
  "Orzeł Ptaszkowa": { stadion: "Stadion Sportowy w Cieniawie", adres: "Ptaszkowa 271, 33-333 Ptaszkowa" },
  "Orzeł Pęzino": { stadion: "Stadion Orzeł Pęzino", adres: "Pęzino 77, 73-131" },
  "Orzeł Ryczów": { stadion: "Stadion LKS Orzeł", adres: "Stadionowa 23, Ryczów" },
  "Orzeł Służewo": { stadion: "Stadion Orzeł Służewo", adres: "Aleja 1000-lecia, Służewo" },
  "Orzeł Trzcińsko-Zdrój": { stadion: "Stadion Miejski im. Ryszarda Wierzbińskiego w Trzcińsku-Zdroju", adres: "ul. Polna, 74-510 Trzcińsko-Zdrój" },
  "Orzeł Trąbki Wielkie": { stadion: "Stadion KS Orzeł", adres: "Sportowa 2, Trąbki Wielkie" },
  "Orzeł Łożnica": { stadion: "Boisko KS Orzeł", adres: "Łożnica 50/6, 72-122" }, // stadion: https://regiowyniki.pl/mecz/305296/Pilka_Nozna/Zachodniopomorskie/Klasa_A/
  "Orzeł Łubowo": { stadion: "Stadion przy ul. Sportowej w Łubowie", adres: "Kościuszki 2, 78-445 Łubowo" },
  "Orłowianka Orłowo": { stadion: "LKS Orłowianka Orłowo", adres: "40, Orłowo" },
  "Osadnik II Myślibórz": { stadion: "Stadion miejski w Myśliborzu", adres: "ul. 11 Listopada 1 a, 74-300 Myślibórz" },
  "Osadnik Myślibórz": { stadion: "Stadion miejski w Myśliborzu", adres: "ul. 11 Listopada 1 a, 74-300 Myślibórz" },
  "Osiczanka II Osice": { stadion: "Boisko KS Osiczanka", adres: "Osice 29, 83-022 Suchy Dąb" },
  "Osiczanka Osice": { stadion: "Boisko KS Osiczanka", adres: "Osice 29, 83-022 Suchy Dąb" },
  "Pagen Gnojnik": { stadion: "Stadion Park", adres: "Gnojnik 363" },
  "Parsęta Rościęcino": { adres: "Rościęcino 17A, 78-102 Kołobrzeg" },
  "Partyzant Dojazdów": { stadion: "Boisko LKS Partyzant", adres: "Dworska 1, Dojazdów" },
  "Passat Bukowo Morskie": { stadion: "Passat Bukowo Morskie", adres: "Bukowo Morskie bn, 76-156" },
  "Pasternik Ochojno": { stadion: "Stadion Gminny w Ochojnie", adres: "Lwowska 91, 32-040 Ochojno" },
  "Pałuczanka Żnin": { stadion: "Stadion Miejski im. Michała Joachimowskiego", adres: "Gnieźnieńska 7, Żnin" },
  "Pcimianka Pcim": { stadion: "Stadion KS Pcimianka", adres: "Pcim 1302" },
  "Perła Czyczkowy": { stadion: "Boisko piłkarskie", adres: "Bernarda Bukowskiego 1, Czyczkowy" },
  "Piaski Bydgoszcz": { stadion: "Stadion Piaski", adres: "Mochelska 1, Bydgoszcz" },
  "Piast Bądkowo": { stadion: "Stadion Piast Bądkowo", adres: "Sportowa 3, Bądkowo" },
  "Piast Chociwel": { stadion: "Stadion LKS Piast", adres: "Armii Krajowej 52, Chociwel" },
  "Piast Człuchów": { stadion: "Stadion OSiR", adres: "Szkolna 1, Człuchów" },
  "Piast II Wołowice": { stadion: "Boisko LKS Piast", adres: "Wołowice 527" },
  "Piast Karsko": { stadion: "Stadion KS Piast", adres: "Pionierów 14/7, 74-305 Karsko (gm. Nowogródek Pomorski)" },
  "Piast Kolin": { stadion: "Boisko KS Piast", adres: "Kolin 74a/1, 73-116 Kolin (gm. Chociwel)" },
  "Piast Kołodziejewo": { stadion: "Stadion LZS Piast", adres: "Szkolna 7, Kołodziejewo" },
  "Piast Piaseczno": { stadion: "Boisko KS Piast Piaseczno", adres: "Piaseczno 16/1, 74-510 Piaseczno (poczta Trzcińsko-Zdrój)" },
  "Piast Wołowice": { stadion: "Boisko LKS Piast", adres: "Wołowice 527" },
  "Piast Złotniki Kujawskie": { stadion: "Boisko sportowe", adres: "Szosa Bydgoska, 88-180 Złotniki Kujawskie" },
  "Piast Łasin": { stadion: "Boisko piłkarskie", adres: "Tysiąclecia 3, Łasin" },
  "Piliczanka Pilica": { stadion: "Boisko GMLKS Piliczanka", adres: "Zamkowa 4b, Pilica" },
  "Pionier Borne Sulinowo": { stadion: "Stadion Miejski", adres: "Sportowa 1, Borne Sulinowo" },
  "Pionier Żarnowo": { stadion: "Boisko LKS Pionier", adres: "Kościelna 6 (nowszy; starszy: Studencka 23a), 72-111 Żarnowo (gm. Goleniów)" }, // stadion: https://regiowyniki.pl/mecz/300173/Pilka_Nozna/Zachodniopomorskie/Klasa_A/
  "Piłkarz Podłęże": { stadion: "Stadion KS Piłkarz", adres: "Trawniki 517, Podłęże" },
  "Podhalanin Biecz": { stadion: "Stadion Miejski", adres: "Załawie 102, Biecz" },
  "Podhale II Nowy Targ": { stadion: "Stadion Miejski im. Józefa Piłsudskiego", adres: "ul. Kolejowa 161, 34-400 Nowy Targ" },
  "Pogoń Barlinek": { stadion: "Stadion Sportowy im. Bronisława Bagińskiego w Barlinku", adres: "ul. Sportowa 2, 74-320 Barlinek" },
  "Pogoń II Barlinek": { stadion: "Stadion Sportowy im. Bronisława Bagińskiego w Barlinku", adres: "ul. Sportowa 2, 74-320 Barlinek" },
  "Pogoń II Lębork": { stadion: "Stadion Miejski w Lęborku", adres: "ul. Kusocińskiego 56, Lębork" },
  "Pogoń II Prabuty": { stadion: "Stadion MKS Pogoń", adres: "Jagiełły 34, Prabuty" },
  "Pogoń II Skotniki": { adres: "Baczyńskiego 13, 30-396 Kraków" },
  "Pogoń II Szczecin": { stadion: "Stadion Miejski im. Floriana Krygiera", adres: "ul. Karłowicza 28, 71-102 Szczecin" },
  "Pogoń Kraków": { stadion: "Stadion OSKF Pogoń-Skotniki", adres: "Baczyńskiego 13, Kraków" },
  "Pogoń Miechów": { stadion: "Stadion Miejski", adres: "Marii Konopnickiej 19, Miechów" },
  "Pogoń Mogilno": { stadion: "Stadion Miejski im. Michała Olszewskiego", adres: "Mickiewicza 42, Mogilno" },
  "Pogoń Połczyn-Zdrój": { stadion: "Stadion Miejski", adres: "Szczecinecka 25, Połczyn-Zdrój" },
  "Pogoń Prabuty": { stadion: "Stadion MKS Pogoń", adres: "Jagiełły 34, Prabuty" },
  "Pogoń Smętowo": { stadion: "Stadion GOKSiR w Smętowie", adres: "Sportowa 7, 83-230 Smętowo" },
  "Pogoń-Sokół Lubaczów": { adres: "Sportowa 2, 37-600 Lubaczów" },
  "Polan II Żabno": { stadion: "Stadion Miejski", adres: "Świętego Jana 1, 33-240 Żabno" },
  "Polan Żabno": { stadion: "Stadion Miejski", adres: "Świętego Jana 1, 33-240 Żabno" },
  "Polanka Nieszkowice Wielkie": { stadion: "Boisko Sportowe", adres: "Nieszkowice Wielkie 32" },
  "Polonia Giżyn": { stadion: "Boisko KS Polonia", adres: "Giżyn 58, 74-304 Nowogródek Pomorski" },
  "Polonia Kłyż": { stadion: "Stadion Sportowy w Kłyżu", adres: "Kłyż 110" },
  "Polonia Luszowice": { stadion: "Stadion LKS Polonia Luszowice", adres: "Dąbrowa 1, Luszowice" },
  "Polonia Płoty": { stadion: "Stadion Miejski", adres: "Koszalińska 1, Płoty" },
  "Polonia Wyżyce": { stadion: "Boisko Sportowe", adres: "Wyżyce 1" },
  "Pomorzanin Cychry": { stadion: "Boisko Sportowe", adres: "Jana Pawła II 85, Cychry" },
  "Pomorzanin Nowogard": { stadion: "Stadion Miejski", adres: "Wojska Polskiego 41, Nowogard" },
  "Pomorzanin Przybiernów": { stadion: "Boisko KS Pomorzanin", adres: "Kościuszki 24, 72-110 Przybiernów" },
  "Pomorzanin Serock": { stadion: "Boisko piłkarskie LKS Pomorzanin Serock", adres: "Wyzwolenia 33B, Serock" },
  "Pomorzanin Zamęcin": { stadion: "Boisko sportowe Zamęcin", adres: "Zamęcin 88, 73-200 Choszczno" }, // stadion: https://regiowyniki.pl/mecz/301930/Pilka_Nozna/Zachodniopomorskie/Klasa_B/
  "Pomorzanka Jarosławsko": { stadion: "Stadion w Jarosławsku", adres: "Jarosławsko 49, 73-261" },
  "Pomorzanka Skórcz": { stadion: "Stadion Pomorzanki Skórcz", adres: "Leśna 1, Skórcz" },
  "Pomorze Potęgowo": { stadion: "Stadion TS Pomorze", adres: "ul. Racławicka 20, 76-230 Potęgowo" },
  "Pomowiec Kijewo Królewskie": { stadion: "Stadion Pomowiec", adres: "Chełmińska 9C, Kijewo Królewskie" },
  "Poprad Muszyna": { stadion: "Stadion Popradzki", adres: "Słoneczna 1, Muszyna" },
  "Poprad Rytro": { stadion: "Stadion KS Poprad", adres: "Rytro 401" },
  "Portowiec Gdańsk": { stadion: "Boisko przy Szkole Morskiej (Gdańsk-Nowy Port)" },
  "Potok Pszczółki": { stadion: "Stadion im. 700-Lecia Pszczółek", adres: "Sportowa 27, Pszczółki" },
  "Potok Więckowice": { stadion: "Stadion LKS Potok Więckowice", adres: "Sportowa 1, Więckowice" },
  "Power Chodecz": { stadion: "Stadion Miejski im. rotmistrza Witolda Pileckiego", adres: "Warszawska 17, Chodecz" },
  "Powiśle Bolesław": { stadion: "Boisko sportowe w Bolesławie", adres: "Bolesław 22" },
  "Prawobrzeże Świnoujście": { stadion: "Stadion OSiR", adres: "Białoruska 2, 72-602 Świnoujście" }, // stadion: https://regiowyniki.pl/mecz/305169/Pilka_Nozna/Zachodniopomorskie/Klasa_okregowa/
  "Promień II Kowalewo Pomorskie": { stadion: "Stadion LKS Promień", adres: "Chopina 26, Kowalewo Pomorskie" },
  "Promień Kowalewo Pomorskie": { stadion: "Stadion LKS Promień", adres: "Chopina 26, Kowalewo Pomorskie" },
  "Promień Mikluszowice": { stadion: "Boisko piłkarskie", adres: "Mikluszowice 32, 32-708 Mikluszowice" }, // stadion: https://regiowyniki.pl/mecz/298052/Pilka_Nozna/Malopolskie/Klasa_B/
  "Promień Mosty": { stadion: "Stadion w Mostach", adres: "Mosty 49, 72-132" },
  "Promień Szczepanowo": { stadion: "Stadion LKS Promień Szczepanowo" },
  "Promyk Bolęcin": { stadion: "Boisko Sportowe \"Promyk Bolęcin\"" },
  "Proszowianka Proszowice": { stadion: "Stadion Miejski w Proszowicach", adres: "ul. Parkowa 10, 32-100 Proszowice" },
  "Przebój II Wolbrom": { stadion: "Stadion Przeboju Wolbrom", adres: "ul. Leśna 2, 32-340 Wolbrom" },
  "Przebój Wolbrom": { stadion: "Stadion Przeboju Wolbrom", adres: "ul. Leśna 2, 32-340 Wolbrom" },
  "Przemsza Klucze": { stadion: "Stadion GLKS Przemsza", adres: "Rudnicka 5, Klucze" },
  "Prądniczanka Kraków": { stadion: "Stadion Miejski im. Władysława Kawuli", adres: "ul. św. Andrzeja Boboli 5, 31-408 Kraków" },
  "Puszcza II Niepołomice": { stadion: "Stadion Miejski w Niepołomicach", adres: "ul. Janusza Kusocińskiego 2, 32-005 Niepołomice" },
  "Płomień II Limanowa": { stadion: "Boisko LKS Płomień", adres: "Michała Dudka 12, Limanowa" },
  "Płomień Kostrze": { stadion: "Boisko piłkarskie KKS Płomień Kostrze", adres: "Krzewowa, 30-380 Kraków" }, // stadion: https://regiowyniki.pl/mecz/299252/Pilka_Nozna/Malopolskie/Liga_okregowa/
  "Płomień Kościelec": { stadion: "Stadion LKS Płomień Kościelec", adres: "Kościelec 130" },
  "Płomień Limanowa": { stadion: "Boisko LKS Płomień", adres: "Michała Dudka 12, Limanowa" },
  "Płomień Myślino": { stadion: "Stadion Gminny Myślino", adres: "Myślino 2, 78-120" },
  "Raba Dobczyce": { stadion: "Stadion KS Raba", adres: "Podgórska 3, Dobczyce" },
  "Raba II Książnice": { stadion: "Boisko LKS Raba Książnice", adres: "Książnice 3, 32-013 Niegowić" }, // stadion: https://regiowyniki.pl/mecz/301649/Pilka_Nozna/Malopolskie/Klasa_B/
  "Raba Książnice": { stadion: "Boisko LKS Raba Książnice", adres: "Książnice 3, 32-013 Niegowić" }, // stadion: https://regiowyniki.pl/mecz/301637/Pilka_Nozna/Malopolskie/Klasa_A/
  "Radew Białogórzyno": { stadion: "Boisko LZS Radew", adres: "Białogórzyno 71, 78-200" },
  "Radowia Radowo Małe": { stadion: "Boisko LKS Radowia", adres: "Radowo Małe 96, 72-314" },
  "Radunia II Stężyca": { stadion: "Arena Radunia", adres: "ul. Abrahama 11, 83-322 Stężyca" },
  "Radziszowianka Radziszów": { stadion: "Stadion LKS Radziszowianka", adres: "Skawińska 3, Radziszów" },
  "Radzynianka Radzyń Chełmiński": { stadion: "Boisko sportowe", adres: "Sady 1, Radzyń Chełmiński" },
  "Radłovia Radłów": { stadion: "Stadion LUKS Radłovia", adres: "Biskupska 22, Radłów" },
  "Rawys Raciąż": { stadion: "Stadion Leśny", adres: "Wrzosowa 20, Raciąż" },
  "Real Myszewo": { stadion: "Stadion OSiR", adres: "Myszewo 2, 82-230 Nowy Staw" }, // stadion: https://regiowyniki.pl/mecz/303537/Pilka_Nozna/Pomorskie/Klasa_B/
  "Redłovia Redło": { stadion: "Boisko LKS Redłovia", adres: "Redło 83/1, 78-325 Redło" },
  "Rega Trzebiatów": { stadion: "Stadion Miejski w Trzebiatowie", adres: "Sportowa 19, 72-320 Trzebiatów" },
  "Relax Ryjewo": { stadion: "Boisko Leśne", adres: "Grunwaldzka 33/7, 82-420 Ryjewo" },
  "Remus Mirachowo": { stadion: "Stadion Sportowy Mirachowo" },
  "Rokita Kornatka": { stadion: "Boisko LKS Rokita", adres: "Kornatka 353" },
  "Rolpol Chlebowo": { stadion: "Boisko Sportowe", adres: "Chlebowo 6/5 (lub Rosowo 4), 73-112 Chlebowo (gm. Stara Dąbrowa, poczta Stara Dąbrowa)" },
  "Rowokół Smołdzino": { stadion: "Boisko \"Rowokół Smołdzino", adres: "Bohaterów Warszawy 48, Smołdzino" },
  "Ruch Gościszewo": { stadion: "Stadion KP Ruch Gościszewo", adres: "Gościszewo 100A, Gościszewo" },
  "Rurzyca Nawodna": { stadion: "Boisko UKS Różyca", adres: "Nawodna, 74-506" },
  "Rybak Trzebież": { stadion: "Boisko LKS Rybak", adres: "ul.Rybacka 26, 72-020 Trzebież" }, // stadion: https://regiowyniki.pl/mecz/303334/Pilka_Nozna/Zachodniopomorskie/Klasa_okregowa/
  "Rylovia Rylowa": { stadion: "Stadion LKS Rylovia", adres: "Rylowa 99" },
  "SPRiN Regulice": { stadion: "Boisko SPRiN Regulice", adres: "Chrzanowska 1, Regulice" },
  "SPZŻ GTS Przejazdowo": { stadion: "Boisko w Przejazdowie" },
  "Sad Chwiram": { stadion: "Boisko Chwiram", adres: "Chwiram 40, 78-627" },
  "Sadownik Waganiec": { stadion: "Stadion Gminny", adres: "Zbrachlin 66, Waganiec" },
  "Salos Szczecin": { adres: "stadion ul. Tenisowa 38; klub ul. Witkiewicza 64, 71-125 Szczecin" },
  "Sankowia Sanka": { stadion: "Stadion Sankowia Sanka", adres: "Sanka 58" },
  "Santana Wielki Klincz": { stadion: "Stadion Sportowy Santana Wielki Klincz", adres: "Kościerska 2/1, 83-423 Wielki Klincz" }, // stadion: https://regiowyniki.pl/mecz/303834/Pilka_Nozna/Pomorskie/Klasa_B/
  "Santos Kłębowiec": { stadion: "Boisko WSS Santos", adres: "Kłębowiec, 78-600" },
  "Sarmata Dobra": { stadion: "Stadion Miejski", adres: "Sportowa 1, Dobra" },
  "Saturn Mielno": { stadion: "Stadion Miejski", adres: "Olimpijska 11, Mielno" },
  "Sekwoja Brwice": { stadion: "Boisko UKS Sekwoja", adres: "Brwice, 74-500" },
  "Siarka Tarnobrzeg": { stadion: "Stadion Miejski w Tarnobrzegu", adres: "al. Niepodległości 2, 39-400 Tarnobrzeg" },
  "Skalnik Kamionka Wielka": { stadion: "Stadion LKS Skalnik", adres: "Kamionka Wielka 442, 33-334 Kamionka Wielka" }, // stadion: https://regiowyniki.pl/mecz/287636/Pilka_Nozna/Malopolskie/Liga_okregowa/
  "Skalnik Trzemeśnia": { stadion: "Stadion LKS Skalnik Trzemeśnia", adres: "Trzemeśnia 658" },
  "Skawa Wadowice": { stadion: "Stadion im. Czesława Panczakiewicza", adres: "ul. Błonie 2, 34-100 Wadowice" },
  "Skompensis Skępe": { stadion: "Boisko Skępe \"Rolnik\"", adres: "Wymiślińska 1, Skępe" },
  "Skotawia II Dębnica Kaszubska": { stadion: "Stadion KS Skotawia", adres: "Skarszewska 43, Dębnica Kaszubska" },
  "Skra Kończewice": { stadion: "Stadion w Kończewicach" },
  "Skra Paterek": { stadion: "Boisko LZS Skra", adres: "Kcyńska 6a, Paterek" },
  "Skrwa Skrwilno": { stadion: "Boisko gminne", adres: "Bieżuńska 16, Skrwilno" },
  "Skrzydlaci Będargowo": { stadion: "Boisko KS Skrzydlaci", adres: "Będargowo 32" },
  "Sobieski Gniew": { stadion: "KS Sobieski Gniew", adres: "Kusocińskiego 10, Gniew" },
  "Sokół Borzęcin": { stadion: "Gminny Stadion w Borzęcinie-Borku", adres: "Borzęcin Górny 561, 32-825 Borzęcin" },
  "Sokół Bożepole Wielkie": { stadion: "KS Sokół Arena", adres: "Sportowa 2, Bożepole Wielkie" },
  "Sokół Ełganowo": { stadion: "Boisko Ełganowo", adres: "ul. Asfaltowa, 83-042 Ełganowo" },
  "Sokół Granowo": { stadion: "Stadion Sokół Granowo", adres: "Szeroka 42, Granowo" },
  "Sokół Grzywna": { stadion: "Boisko piłkarskie w Grzywnej", adres: "Grzywna 97, 87-140 Chełmża" },
  "Sokół II Bożepole Wielkie": { stadion: "KS Sokół Arena", adres: "Sportowa 2, Bożepole Wielkie" },
  "Sokół II Pyrzyce": { stadion: "Stadion Miejski", adres: "Sportowa 5, Pyrzyce" },
  "Sokół Karlino": { stadion: "Stadion Miejski", adres: "Tadeusza Kościuszki 30, Karlino" },
  "Sokół Kocmyrzów Baranówka": { stadion: "Stadion LKS Sokół", adres: "Kocmyrzów 192, 32-010 Kocmyrzów" }, // stadion: https://regiowyniki.pl/mecz/303147/Pilka_Nozna/Malopolskie/5_Liga/
  "Sokół Kolbuszowa Dolna": { adres: "Nad Nilem 6, 36-100 Kolbuszowa" },
  "Sokół Lubichowo": { stadion: "Stadion KS Sokół Lubichowo", adres: "Dworcowa 22, 83-240 Lubichowo" },
  "Sokół Lulewice": { stadion: "Sokolik w Lulewiczkach", adres: "Lulewice 20, 78-200 Białogard" },
  "Sokół Maszkienice": { stadion: "Boisko LKS Sokół", adres: "Maszkienice 391" },
  "Sokół Pyrzyce": { stadion: "Stadion Miejski", adres: "Sportowa 5, Pyrzyce" },
  "Sokół Radomin": { stadion: "Boisko KS Sokół", adres: "36, Radomin" },
  "Sokół Rybna": { stadion: "Boisko piłkarskie LKS Sokół Rybna" },
  "Sokół Różańsko": { stadion: "Boisko sportowe w Różańsku", adres: "Różańsko 75A, 74-311" },
  "Sokół Sokoliniec": { stadion: "Stadion UKS Sokół Sokoliniec", adres: "Sokoliniec, 73-210" },
  "Sokół Stary Sącz": { stadion: "Stadion MKS Sokół", adres: "Bandurskiego 14a, Stary Sącz" },
  "Sokół Staszkówka": { stadion: "Park Arena", adres: "Sportowa 3, Staszkówka" },
  "Sokół Suliszewo": { stadion: "Boisko wielofunkcyjne", adres: "Suliszewo 23" },
  "Sokół Szczypkowice": { stadion: "Stadion GTS Sokół Szczypkowice", adres: "Szczypkowice 17, Szczypkowice" },
  "Sokół Słopnice": { stadion: "Stadion KS Sokół", adres: "Słopnice 38" },
  "Sokół Wyczechy": { stadion: "Boisko LKS Sokół", adres: "Wyczechy 42, Wyczechy" },
  "Sokół Zblewo": { stadion: "Boisko Sportowe w Zblewie", adres: "ul. Kościerska 36a, 83-210 Zblewo" }, // stadion: https://regiowyniki.pl/mecz/303602/Pilka_Nozna/Pomorskie/Klasa_A/
  "SAP Sopot": { stadion: "Boisko piłkarskie", adres: "23 Marca 98, SOPOT" },
  "Sowianka Sowno": { stadion: "Boisko KS Sowianka", adres: "Golczewska 1, 72-310 Płoty" },
  "Sparta II Gryfice": { stadion: "Stadion Miejski im. Karola Kucharskiego w Gryficach", adres: "ul. Sportowa 1, 72-300 Gryfice" },
  "Sparta II Sycewice": { stadion: "Stadion KS Sparta", adres: "Szkolna 1, Sycewice" },
  "Sparta Janowiec Wielkopolski": { stadion: "Boisko piłkarskie", adres: "Strzelecka 29, Janowiec Wielkopolski" },
  "Sparta Konarzyny": { stadion: "Stadion GKS Sparta Konarzyny", adres: "ul. Spacerowa, 89-607 Konarzyny" },
  "Sparta Przysiersk": { stadion: "Boisko LKS Sparta", adres: "Sportowa 1, Przysiersk" },
  "Sparta Skrzeszowice": { stadion: "Stadion Sparta Skrzeszowice", adres: "Skrzeszowice 38" },
  "Sparta Węgorzyno": { stadion: "Stadion Miejski", adres: "Kościuszki 1, 73-155 Węgorzyno" },
  "Spartak Charsznica": { stadion: "Stadion Sportowy w Charsznicy", adres: "Sportowa, 32-250 Charsznica" },
  "Spartakus Radgoszcz": { stadion: "Stadion RKS Radgoszcz", adres: "Jagiellońska 11, Radgoszcz" },
  "Sporting Leźno": { stadion: "Boisko KS Sporting", adres: "Leźno, 80-298 Gdańsk" },
  "Sportis Łochowo": { stadion: "Gminny Stadion Piłkarski", adres: "Dębowa 17D, Łochowo" },
  "Sportowiec Modlniczka": { stadion: "Sportowiec Modlniczka", adres: "Wrzosy 3, Modlniczka" },
  "Spójnia Białe Błota": { stadion: "Gminny Klub Sportowy \"Spójnia\" Białe Błota", adres: "Gronowa 6, Białe Błota" },
  "Spójnia Osiek-Zimnodół": { stadion: "Boisko LKS Spójnia", adres: "Osiek 165, 32-300 Olkusz" }, // stadion: https://regiowyniki.pl/mecz/300383/Pilka_Nozna/Malopolskie/Liga_okregowa/
  "Spójnia Sadlinki": { stadion: "Stadion Gminny", adres: "Lipowa 2, Sadlinki" },
  "Spójnia Świdwin": { stadion: "Stadion Miejski", adres: "Żeromskiego 29, 78-300 Świdwin" },
  "Spółdzielca Grabno": { stadion: "Boisko LKS Spółdzielca", adres: "Grabno 352" },
  "Stal II Jezierzyce": { stadion: "Boisko TKKF Stal", adres: "Olimpijska 1, Jezierzyce" },
  "Stal II Lipiany": { stadion: "Stadion Miejski im. Jana Roli", adres: "Lipowa 9, Lipiany" },
  "Stal Jezierzyce": { stadion: "Boisko TKKF Stal", adres: "Olimpijska 1, Jezierzyce" },
  "Stal Lipiany": { stadion: "Stadion Miejski im. Jana Roli", adres: "Lipowa 9, Lipiany" },
  "Start Kamień": { stadion: "Stadion LKS Start Kamień", adres: "Sportowa 1, Kamień" },
  "Start Pruszcz": { stadion: "Stadion SLKS Start", adres: "Sportowa 8, Pruszcz" },
  "Start Radziejów": { stadion: "Stadion MKS Start Radziejów", adres: "Sportowa 1, Radziejów" },
  "Start Stawki": { stadion: "Boisko GKS Start", adres: "Szkolna 1a, Stawki, 87-700 Aleksandrów Kujawski" },
  "Start Toruń": { stadion: "Boisko KS Pomorzanin (sztuczna nawierzchnia)", adres: "Szosa Chełmińska 75, 87-100 Toruń" },
  "Start Warlubie": { stadion: "Stadion GLKS Start", adres: "Szkolna 20a, Warlubie" },
  "Start Łeba": { stadion: "Stadion Miejski (ul. Westerplatte)", adres: "Turystyczna 1, 84-360 Łeba" },
  "Start Łebień": { stadion: "Centrum Rekreacyjno-Wypoczynkowe w Łebieniu" },
  "Starówka Stara Wieś": { stadion: "Stadion “STARÓWKA” Stara Wieś", adres: "Stara Wieś 564" },
  "Staw Polanka": { stadion: "Boisko piłkarskie Staw Polanka", adres: "Polanka 186, 32-400 Myślenice" }, // stadion: https://regiowyniki.pl/mecz/300838/Pilka_Nozna/Malopolskie/Klasa_B/
  "Stoczniowiec II Gdańsk": { stadion: "Stadion Stoczniowca Gdańsk", adres: "ul. Marynarki Polskiej 177, 80-868 Gdańsk" },
  "Stolem II Gniewino": { stadion: "Stadion Arena Mistrzów", adres: "Sportowa 1, Gniewino" },
  "Stolem III Gniewino": { stadion: "Stadion Arena Mistrzów", adres: "Sportowa 1, Gniewino" },
  "Stradomka Skrzydlna": { stadion: "Stadion Stradomka Skrzydlna", adres: "Skrzydlna 62" },
  "Strażak Goszcza": { stadion: "Stadion Gminny w Goszczy", adres: "Goszcza 15, 32-010 Goszcza" },
  "Strażak Karsy": { stadion: "Boisko LZS \"Strażak\"", adres: "Karsy 83" },
  "Strażak Przechowo": { stadion: "Klub Sportowy LZS \"Strażak Przechowo\"", adres: "Sportowa 16, Świecie" },
  "Strzała Płotno": { stadion: "Stadion w Płotnie", adres: "Płotno, 73-236" },
  "Styna Godziszewo": { stadion: "Boisko LZS Styna", adres: "Gdańska 22, Godziszewo" },
  "Styna II Godziszewo": { stadion: "Boisko LZS Styna", adres: "Gdańska 22, Godziszewo" },
  "Szansa Siemianice": { stadion: "Boisko Piłkarskie" },
  "Szczebel Lubień": { stadion: "Boisko Szczebel Lubień", adres: "Lubień 892, 32-433 Lubień" },
  "Szpak Skórcz": { stadion: "Boisko sportowe Wielki Bukowiec", adres: "Walental 68, 83-213 Paczewo" }, // stadion: https://regiowyniki.pl/mecz/302545/Pilka_Nozna/Pomorskie/Klasa_B/
  "Szreniawa Koszyce": { stadion: "Boisko KS Szreniawa Koszyce", adres: "Topolowa 2, Koszyce" },
  "Szreniawa Nowy Wiśnicz": { stadion: "Stadion Podzamcze", adres: "Podzamcze, 32-720 Nowy Wiśnicz" }, /* sesja 7, 24.12: adres — https://nw.nowywisnicz.pl/?location=stadion-sportowy-wks-szreniawa&lang=pl (archiwalna strona UMiG Nowy Wiśnicz — „Stadion sportowy WKS Szreniawa”) */
  "Sztorm Kosakowo": { stadion: "Boisko GKS Sztorm", adres: "ul. Żeromskiego 69, 81-198 Kosakowo" },
  "Szubinianka Szubin": { stadion: "Stadion Miejski", adres: "Jana Pawła II 14, Szubin" },
  "Sęp Brzesko": { stadion: "Boisko LZS Sęp", adres: "Brzesko 114, 74-211 Brzesko" },
  "Sława Sławno": { stadion: "Stadion Miejski w Sławnie", adres: "Plac Sportowy 2 (adres klubu), 76-100 Sławno" },
  "Słomka Siekierczyna": { stadion: "Stadion LKS Słomka Siekierczyna", adres: "Siekierczyna 1" },
  "Słomniczanka Słomniki": { stadion: "Stadion LKS Słomniczanka", adres: "Tadeusza Kościuszki 80, Słomniki" },
  "Słupia II Kobylnica": { stadion: "Stadion Gminny", adres: "Wodna 23, Kobylnica" },
  "Słupia II Sulęczyno": { stadion: "Boisko piłkarskie w Sulęczynie", adres: "Letnia 2, Sulęczyno" },
  "Słupia Sulęczyno": { stadion: "Boisko piłkarskie w Sulęczynie", adres: "Letnia 2, Sulęczyno" },
  "TKP Tuchola": { stadion: "Stadion Miejski", adres: "Warszawska 17, Tuchola" },
  "TS Węgrzce": { stadion: "Boisko piłkarskie TS Węgrzce", adres: "Węgrzce 400, 32-086 Węgrzce" },
  "Tarant Wójcin": { stadion: "Boisko Sportowe Klubu LZS Tarant Wójcin", adres: "Wójcin, 88-324 Jeziora Wielkie" },
  "Tarnavia Tarnawa": { stadion: "Boisko sportowe", adres: "Tarnawa 173" },
  "Tarpan Mrocza": { stadion: "Stadion Miejski", adres: "Sportowa 1, Mrocza" },
  "Tempo Białka": { stadion: "Boisko WKS Tempo", adres: "Białka, 34-220 Maków Podhalański" },
  "Tempo Płaza": { stadion: "Stadion Sportowy Płaza", adres: "Korczaka 32, 32-552 Płaza" },
  "Tempo Rzeszotary": { stadion: "Stadion LKS Tempo", adres: "Podlesie 7, Rzeszotary" },
  "Termalica Bruk-Bet II Nieciecza": { stadion: "Stadion Sportowy Bruk-Bet Termalica", adres: "Nieciecza 199, 33-240 Żabno" },
  "Tonianka Tonie (Kraków)": { stadion: "Boisko LKS Tonianka", adres: "Skotnica 1, 31-335 Kraków" }, // stadion: https://regiowyniki.pl/mecz/301388/Pilka_Nozna/Malopolskie/Klasa_B/
  "Topór Aleksandrowice": { stadion: "Boisko KS Topór Aleksandrowice", adres: "Aleksandrowice 133, 32-084 Aleksandrowice" },
  "Topór Tenczyn": { stadion: "Topór Tenczyn", adres: "Tenczyn 316, 32-433 Lubień" }, // stadion: https://regiowyniki.pl/mecz/297672/Pilka_Nozna/Malopolskie/Klasa_A/
  "Tor Laskowice Pomorskie": { stadion: "Boisko GLKS Tor", adres: "Sportowa 50, Laskowice" },
  "Tramwaj Kraków": { stadion: "Stadion TS Tramwaj", adres: "Praska 61a, Kraków" },
  "Trątnowianka Trątnowice": { stadion: "Boisko sportowe w Trątnowicach", adres: "Trątnowice 61A" },
  "Tucholanka Tuchola": { stadion: "Stadion Miejski", adres: "Warszawska 17, Tuchola" },
  "Tuchovia Tuchów": { stadion: "Stadion Miejski", adres: "Żeromskiego 3a, Tuchów" },
  "Turbacz II Mszana Dolna": { stadion: "Stadion KS Turbacz", adres: "Orkana 5, 34-730 Mszana Dolna" },
  "Turbacz Mszana Dolna": { stadion: "Stadion KS Turbacz", adres: "Orkana 5, 34-730 Mszana Dolna" },
  "Tymon Tymowa": { stadion: "Stadion Tymon Tymowa", adres: "Tymowa 432" },
  "Tytan Mrocza": { stadion: "Stadion Miejski", adres: "Sportowa 1, Mrocza" },
  "Tęcza II Brusy": { stadion: "Stadion Miejski", adres: "Armii Krajowej 1, Brusy" },
  "Tęcza Piekary": { stadion: "Stadion LKS Tęcza Piekary", adres: "Piekary 383" },
  "Tęcza Szropy": { stadion: "Boisko sportowe Szropy", adres: "Szropy 21, 82-410 Stary Targ" },
  "Tęcza Tenczynek": { stadion: "Stadion Tęcza Tenczynek", adres: "Sportowa 4, Tenczynek" },
  "Tęcza Topólka": { stadion: "Stadion GKS Tęcza Topólka", adres: "Dębianki 26, Topólka" },
  "Tęcza Wiąg": { stadion: "Boisko piłkarskie w Wiągu", adres: "67a, Wiąg" },
  "Tłuchovia Tłuchowo": { stadion: "Stadion GZS Tłuchowia", adres: "Sportowa, 87-605 Tłuchowo" },
  "ULKS Korzenna": { stadion: "Stadion ULKS Korzenna", adres: "Korzenna 342" },
  "ULKS Przydonica": { adres: "Przydonica 295, 33-318 Gródek nad Dunajcem" },
  "Ulani Skępsk": { stadion: "Boisko Drużyny - FC Skępsk" },
  "Unia Dolice": { stadion: "Stadion Gminny", adres: "stadion ul. Kolejowa; klub ul. Ogrodowa 16, 73-115 Dolice" },
  "Unia Gniewkowo": { stadion: "Stadion Miejski im. Mariana Teppera", adres: "Parkowa 2b, Gniewkowo" },
  "Unia II Dolice": { stadion: "Stadion Gminny", adres: "stadion ul. Kolejowa; klub ul. Ogrodowa 16, 73-115 Dolice" },
  "Unia II Gniewkowo": { stadion: "Stadion Miejski im. Mariana Teppera", adres: "Parkowa 2b, Gniewkowo" },
  "Unia II Tarnów": { stadion: "Stadion Sportowy TOSiR", adres: "ul. Traugutta 5a, 33-101 Tarnów" }, // stadion: https://regiowyniki.pl/mecz/299629/Pilka_Nozna/Malopolskie/Liga_okregowa/
  "Unia Klawkowo": { stadion: "Boisko Unia Klawkowo", adres: "Dębowa (Boisko przy ul. Leśnej) 3, Klawkowo" },
  "Unia Leszcze": { stadion: "Boisko sportowe KS Unia Leszcze", adres: "Jerzyce 1, Leszcze" },
  "Unia Niedomice": { stadion: "KS ŚKS Unia Niedomice", adres: "Osiedle 30, Niedomice" },
  "Unia Oświęcim": { stadion: "Stadion MOSiR w Oświęcimiu", adres: "Legionów 11, 32-600 Oświęcim" },
  "Unia Sieciemin": { stadion: "Stadion Sieciemin", adres: "Sieciemin 54, 76-004" },
  "Unia Swochowo": { stadion: "Boisko w Swochowie", adres: "Swochowo 52b" },
  "Unifreeze Górzno": { stadion: "Boisko KS Unifreeze Miesiączkowo", adres: "Miesiączkowo 110, Miesiączkowo (gm. Górzno)" },
  "Unislavia Unisław": { stadion: "Unisław Training Center", adres: "Chełmińska 67A, Unisław" },
  "Unison Machowino": { stadion: "Boisko KS Unison" },
  "Uran Łukowica": { stadion: "Stadion w Świdniku", adres: "Łukowica 22" },
  "Urania Udorpie": { stadion: "Boisko sportowe KS Urania Udorpie", adres: "Orla 6, Udorpie" },
  "Victoria 1918 II Jaworzno": { stadion: "Stadion GKS Victorii Jaworzno w Jaworznie - Jeleniu", adres: "Celników 3, 43-608 Jaworzno" }, // stadion: https://regiowyniki.pl/mecz/301523/Pilka_Nozna/Malopolskie/Klasa_B/
  "Victoria 1918 Jaworzno": { stadion: "Stadion Miejski w Jaworznie", adres: "ul. Krakowska 8, 43-600 Jaworzno" },
  "Victoria Czernikowo": { stadion: "Stadion Gminny", adres: "Gimnazjalna 1, Czernikowo" },
  "Victoria Dąbrówka": { stadion: "Stadion Victoria Dąbrówka", adres: "Dąbrówka 36B, Dąbrówka" },
  "Victoria II/KS Skibno": { stadion: "Stadion Sportowy Skibno", adres: "Skibno 24a, 76-003" },
  "Victoria Kaliska": { stadion: "Stadion Gminny", adres: "Długa 53, Kaliska" },
  "Victoria Koronowo": { stadion: "Stadion Miejski", adres: "Klasztorna 11, Koronowo" },
  "Victoria Kołaczkowo": { stadion: "LZS Victoria Kołaczkowo", adres: "Ułańska 13, 89-200 Kołaczkowo (gm. Szubin)" },
  "Victoria Lisewo": { stadion: "Stadion LKS Victoria", adres: "Toruńska 13, Lisewo" },
  "Victoria Sianów": { stadion: "Gminny Stadion w Sianowie", adres: "ul. Strzelecka 11, 76-004 Sianów" },
  "Victoria Smólnik": { stadion: "Boisko piłkarskie", adres: "Smólnik 24, 87-815 Smólnik" },
  "Victoria Zalas": { stadion: "LKS Victoria Zalas", adres: "Sportowa 32, Zalas" },
  "Vielgovia Szczecin": { stadion: "Boisko OKS Vielgovia", adres: "ul. Bałtycka 36, 70-880 Szczecin" },
  "Viking Aleksandrów Kujawski": { stadion: "Stadion Miejski", adres: "Władysława Sikorskiego 8, Aleksandrów Kujawski" },
  "Vimobilia Będzino": { stadion: "Boisko Gminne", adres: "Będzino, 76-037" },
  "Vineta Wolin": { stadion: "Stadion Miejski", adres: "ul. Gryfitów 3 (nowszy wpis; starsze: Świerczewskiego 3), 72-510 Wolin" },
  "Virtus Witosław": { stadion: "Stadion Sportowy w Witosławiu", adres: "47, Witosław" },
  "WKS Lignowy Szlacheckie": { stadion: "Stadion Sportowy Lignowy Szlacheckie", adres: "Lignowy Szlacheckie 37, Lignowy Szlacheckie" },
  "WKS Nożyno": { stadion: "Boisko sportowe Nożyno" },
  "WODR Barzkowice": { stadion: "Boisko piłkarskie", adres: "Barzkowice, 73-134" },
  "Wanda Kraków": { stadion: "Stadion KS Wanda", adres: "Odmogile 1b, Kraków" },
  "Watra Białka Tatrzańska": { stadion: "Stadion LKS Watra", adres: "Środkowa 183, Białka Tatrzańska" },
  "Wawrzynianka Wawrzeńczyce": { stadion: "Boisko sportowe KS Nowa Wawrzynianka", adres: "Wawrzeńczyce 446" },
  "Wda Czarna Woda": { stadion: "Stadion Sportowy", adres: "Mickiewicza 3, Czarna Woda" },
  "Wiarus Żółtnica": { stadion: "Boisko LZS Wiarus", adres: "Zazdrosna 5, 78-423 Żółtnica" }, // stadion: https://regiowyniki.pl/mecz/299424/Pilka_Nozna/Zachodniopomorskie/Klasa_A/
  "Wiarusy Igołomia": { stadion: "Wiejski Ośrodek Sportu i Rekreacji w Igołomi", adres: "Igołomia 269" },
  "Wicher Brojce": { stadion: "Boisko LKS Wicher", adres: "Długa 19, 72-304 Brojce" },
  "Wicher Mogilno": { stadion: "Boisko KS Wicher\" Mogilno", adres: "Mogilno 198, 33-326 Mogilno" },
  "Wicher Przelewice": { stadion: "WICHER Przelewice", adres: "PRZELEWICE 1B" },
  "Wicher Reptowo": { stadion: "Boisko KS Wicher", adres: "Reptowo 96a" },
  "Wicher Rąbino": { stadion: "Boisko LUKS Wicher", adres: "Rąbino, 78-331" },
  "Wicher Steklno": { stadion: "Boisko piłkarskie Klubu Sportowego Wicher Steklno", adres: "Aleja Czereśni, 74-105 Steklno" },
  "Wicher Stróża": { stadion: "LKS \"WICHER\" STRÓŻA", adres: "Stróża 1" },
  "Wicher Wielgie": { stadion: "Boisko piłkarskie (Teodorowo)", adres: "Teodorowo 8, Teodorowo (gm. Wielgie)" },
  "Wieczysta II Kraków": { stadion: "Stadion Wieczystej", adres: "ul. Kazimierza Chałupnika 16, 31-462 Kraków" },
  "Wierchy Pasierbiec": { stadion: "Boisko LKS Wierchy", adres: "Pasierbiec 130" },
  "Wierchy Rabka-Zdrój": { stadion: "Stadion im. A. Materny", adres: "Jana Pawła II 57, Rabka-Zdrój" },
  "Wierzbowianka Wierzbno": { stadion: "Boisko Wierzbowianka Wierzbno" },
  "Wierzyca Stara Kiszewa": { stadion: "Gminne Boisko Sportowe", adres: "Wyzwolenia 11, Stara Kiszewa" },
  "Wietcisa II Skarszewy": { stadion: "Stadion Miejski", adres: "Wybickiego 10, Skarszewy" },
  "Wieża Postomino": { stadion: "Stadion im. Zbigniewa Galka", adres: "Postomino 15c, 76-113" },
  "Wikęd III Luzino": { stadion: "Stadion Gminny", adres: "Adama Mickiewicza 22, Luzino" },
  "Wilga Koźmice Wielkie": { stadion: "Las Arena", adres: "Koźmice Wielkie 658" },
  "Wisełka Solec Kujawski": { stadion: "Stadion OSiR", adres: "Sportowa 1, Solec Kujawski" },
  "Wisła Borusowa": { stadion: "Boisko sportowe Wisła Borusowa", adres: "DW973, Borusowa" },
  "Wisła Czarny Dunajec": { stadion: "Stadion Wisła Czarny Dunajec", adres: "Targowa 55, Czarny Dunajec" },
  "Wisła Dobrzyń nad Wisłą": { stadion: "Stadion MLKS Wisła", adres: "Sportowa 9, Dobrzyń nad Wisłą" },
  "Wisła Długie Pole": { stadion: "Centrum Sportowo - Rekreacyjne w Długim Polu", adres: "Długie Pole, 83-020 Cedry Wielkie" },
  "Wisła Fordon": { stadion: "ul. Piwnika Ponurego, Bydgoszcz", adres: "Sielska 12b, 85-790 Bydgoszcz" },
  "Wisła Gruczno": { stadion: "Boisko LZS Wisła", adres: "Świecka 21, Gruczno" },
  "Wisła II Dobrzyń nad Wisłą": { stadion: "Stadion MLKS Wisła", adres: "Sportowa 9, Dobrzyń nad Wisłą" },
  "Wisła II Kraków": { adres: "ul. Władysława Reymonta 20, 30-059 Kraków" },
  "Wisła II Szczucin": { stadion: "Stadion LKS Wisła", adres: "Witosa 5, Szczucin" },
  "Wisła Jankowice": { stadion: "Boisko LKS Wisła", adres: "Sportowa 2, Jankowice" },
  "Wisła Jeziorzany": { stadion: "Boisko sportowe LKS Wisła Jeziorzany", adres: "Jeziorzany 147" },
  "Wisła Nowe": { stadion: "Stadion Miejski w Nowych", adres: "Sportowa, 86-170 Nowe" },
  "Wisła Pędzewo": { stadion: "Stadion Wisły Pędzewo", adres: "Topolowa 6/1, 87-134 Zławieś Mała" },
  "Wisła Rząska": { stadion: "Boisko w Rząsce", adres: "Oświecenia, 30-199, Rząska" },
  "Wisła Strzelce Górne": { stadion: "Boisko sportowe" },
  "Wisła Szczucin": { stadion: "Stadion LKS Wisła", adres: "Witosa 5, Szczucin" },
  "Wisłoka Dębica": { stadion: "Park Arena", adres: "ul. Parkowa 1, 39-200 Dębica" }, /* sesja 7, 24.12: stadion — https://www.wislokadebica.pl/wisloka-debica/stadion/ (strona klubu) */
  "Witniczanka Witnica": { stadion: "Boisko LUKS Witniczanka", adres: "Moryńska 15 (nowszy; starszy: Chojeńska 8/2), 74-503 Witnica (gm. Moryń, poczta Moryń)" }, // stadion: https://regiowyniki.pl/mecz/303170/Pilka_Nozna/Zachodniopomorskie/Klasa_A/
  "Witów Mszana Górna": { stadion: "Stadion Sportowy w Mszanie Górnej", adres: "Mszana Górna 491" },
  "Wiślanie Skawina": { stadion: "Stadion Milenium", adres: "Skawińska 32, 32-050 Skawina" },
  "Wiślanie Wola Przemykowska": { stadion: "Boisko piłkarskie LKS Wiślanie Wola Przemykowska", adres: "Wola Przemykowska 115" },
  "Wiślanin Bobrowniki": { stadion: "Boisko sportowe Bobrowniki", adres: "Nieszawska 1, Bobrowniki" },
  "Wojownik Wabcz": { stadion: "Stadion K.S. Wojownik Wabcz", adres: "79, Wabcz" },
  "Wolania Wola Rzędzińska": { stadion: "Stadion LKS Wolania", adres: "Wola Rzędzińska 459c" },
  "Wolania Wola Żelichowska": { stadion: "Boisko sportowe", adres: "Wola Żelichowska 9" },
  "Wolanka Wola Filipowska": { stadion: "Stadion LKS Wolanka Wola Filipowska", adres: "Sportowa 1, Wola Filipowska" },
  "Wolni Kłaj": { stadion: "Boisko TS Wolni", adres: "Sportowa 6, 32-015 Kłaj" },
  "Wrzos Borne Sulinowo": { stadion: "Stadion Miejski", adres: "Sportowa 1, Borne Sulinowo" },
  "Wrzos II Borne Sulinowo": { stadion: "Stadion Miejski", adres: "Sportowa 1, Borne Sulinowo" },
  "Wrzos Wrześnica": { stadion: "Stadion Sportowy Wrześnica", adres: "Wrześnica 95/2, 76-100 Sławno" }, // stadion: https://regiowyniki.pl/mecz/305307/Pilka_Nozna/Zachodniopomorskie/Klasa_A/
  "Wrzos Wrzosowo": { stadion: "Stadion Gminny we Wrzosowie" },
  "Wróblowianka Kraków": { stadion: "Centrum Sportu Wróblowianka", adres: "Wróblowicka 58, Kraków" },
  "Wspólni Różewo": { stadion: "Boisko LKS Wspólni", adres: "Różewo 98" },
  "Wybrzeże Biesiekierz": { stadion: "Stadion Gminny", adres: "Biesiekierz, 76-039" },
  "Wybrzeże Objazda": { stadion: "Boisko Piłkarskie przy Zespole Szkół", adres: "Objazda 95, Objazda" },
  "Wzgórze Raciążek": { stadion: "Boisko piłkarskie", adres: "Wysoka 4, Raciążek" },
  "Węgrowianka Węgrowo": { stadion: "Boisko piłkarskie Węgrowianki Węgrowo" },
  "Węgrzcanka Węgrzce Wielkie": { stadion: "Stadion LKS Węgrzcanka", adres: "Węgrzce Wielkie 359" },
  "Włókniarz Toruń": { stadion: "Ośrodek Sportowy im. Teodora Długokińskiego, Toruń", adres: "Przy Skarpie 17, 87-100 Toruń" },
  "Zabełcze Nowy Sącz": { stadion: "Stadion Piłkarski KS Zabełcze w Nowym Sączu", adres: "Tarnowska 155, 33-300 Nowy Sącz" },
  "Zagórzanka Zagórze": { stadion: "GOSiR w Zagórzu", adres: "Wieczysta 72, Zagórze" },
  "Zalesianka Zalesie": { stadion: "Boisko LKS Zalesianka", adres: "Zalesie 290" },
  "Zalew Stepnica": { stadion: "Boisko UKS Zalew", adres: "Sportowa, 72-112 Stepnica" },
  "Zamczysko Marcinkowice": { stadion: "Boisko Klubu sportowego \"Zamczysko\" Marcinkowice", adres: "Marcinkowice 489" },
  "Zamek Zamek Bierzgłowski": { stadion: "Boisko StS Zamek" },
  "Zatoka 95 Puck": { stadion: "Stadion MOKSiR", adres: "Lipowa 3, Puck" },
  "Zawada II Nowy Sącz": { adres: "Sportowa 12, Nowy Sącz" },
  "Zawisza Grzmiąca": { stadion: "Stadion Zawisza Grzmiąca", adres: "Sportowa 4, Grzmiąca" },
  "Zawisza Rożnów": { stadion: "GKS Zawisza Rożnów", adres: "Rożnów 686" },
  "Zawisza Sulechów": { stadion: "Boisko piłkarskie", adres: "Sulechów 9" },
  "Zefir Wyszewo": { stadion: "Stadion im. Bogdana Walaszka", adres: "76-015 Wyszewo" }, // stadion: https://regiowyniki.pl/mecz/305418/Pilka_Nozna/Zachodniopomorskie/Klasa_okregowa/
  "Zenit Kasinka Mała": { stadion: "Stadion Zenit Kasinka Mała", adres: "Kasinka Mała 432" },
  "Zenit Łęczyce": { stadion: "Zenit Arena", adres: "Sportowa 5, Łęczyce" },
  "Zgoda Byczyna": { stadion: "Boisko LKS Zgoda", adres: "Kaczeńców 1, 43-607 Jaworzno" }, // stadion: https://regiowyniki.pl/mecz/302812/Pilka_Nozna/Malopolskie/Klasa_B/
  "Zieleńczanka II Zielonki": { stadion: "Stadion LKS Zieleńczanka", adres: "Do Cegielni, 32-087 Zielonki" },
  "Zieleńczanka Zielonki": { stadion: "Stadion LKS Zieleńczanka", adres: "Do Cegielni, 32-087 Zielonki" },
  "Zieloni II Zielin": { adres: "Krótka 10, 74-505 Zielin (gm. Mieszkowice)" },
  "Zieloni Zalesie": { stadion: "Stadion w Zalesiu" },
  "Zieloni Zielin": { stadion: "Boisko LZS Zieloni", adres: "Krótka 10, 74-505 Zielin (gm. Mieszkowice, poczta Mieszkowice)" }, // stadion: https://regiowyniki.pl/mecz/305484/Pilka_Nozna/Zachodniopomorskie/Klasa_A/
  "Zieloni Łąg": { stadion: "Stadion Sportowy KS Zieloni Łąg", adres: "Długa 48, 89-652 Łąg" },
  "Zielonka Wrząsowice": { stadion: "Boisko LKS Zielonka", adres: "Sportowa Polanka 16, Wrząsowice" },
  "Zjednoczeni Branice": { stadion: "Boisko LKS Zjednoczeni", adres: "Tokarzewskiego 32, 31-985 Kraków" }, // stadion: https://regiowyniki.pl/mecz/302201/Pilka_Nozna/Malopolskie/Liga_okregowa/
  "Zjednoczeni Kurzycko": { stadion: "Boisko LZS Zjednoczeni", adres: "Kurzycko 13, 74-505" },
  "Zjednoczeni Piotrków Kujawski": { stadion: "Stadion Miejski", adres: "Kaliska 61, Piotrków Kujawski" },
  "Znicz Niedźwiedź": { stadion: "Boisko GZS Znicz", adres: "Niedźwiedź 7, 73-108 Niedźwiedź (gm. Kobylanka, poczta Kobylanka)" },
  "Znicz Rojewo": { stadion: "Boisko sportowe w Rojewie", adres: "88-111 Rojewo" },
  "Znicz Wysoka Kamieńska": { stadion: "Boisko LKS Znicz", adres: "Spółdzielcza 12, 72-410 Wysoka Kamieńska" }, // stadion: https://regiowyniki.pl/mecz/297095/Pilka_Nozna/Zachodniopomorskie/Klasa_B/
  "Zootechnik Kołuda Wielka": { stadion: "Boisko KS Zootechnik", adres: "Wesoła 4, Kołuda Wielka" },
  "Zorza Dobrzany": { stadion: "Stadion Miejski im. D. Stąpóra", adres: "Sportowa 4, Dobrzany" },
  "Zorza II Dobrzany": { stadion: "Stadion Miejski im. D. Stąpóra", adres: "Sportowa 4, Dobrzany" },
  "Zorza Zaczarnie": { stadion: "Boisko WKS Zorza", adres: "Zaczarnie 317d" },
  "Zryw Brodła": { stadion: "Stadion LKS Zryw Brodła", adres: "św. Floriana 2, Brodła" },
  "Zryw Góralice": { stadion: "Boisko w Góralicach", adres: "Góralice 108A, 74-510" },
  "Zryw Książki": { stadion: "GKS ZRYW KSIĄŻKI", adres: "Szkolna 6, Książki" },
  "Zryw Wielki Lubień": { stadion: "Stadion Zryw Wielki Lubień", adres: "Wielki Lubień 31, 86-134 Dragacz" },
  "Zyndram Łącko": { stadion: "Stadion KS Zyndarm", adres: "Łącko 525, 33-390 Łącko" },
  "Łabędź Widuchowa": { stadion: "Stadion Gminny w Widuchowej", adres: "Tatrzańska 11a, 74-120 Widuchowa" },
  "Łokietek Brześć Kujawski": { stadion: "Stadion Miejski im. Czesława Wasielewskiego", adres: "Traugutta 28, Brześć Kujawski" },
  "Łokietek II Brześć Kujawski": { stadion: "Stadion Miejski im. Czesława Wasielewskiego", adres: "Traugutta 28, Brześć Kujawski" },
  "Łokietek Wierzchucin Królewski": { stadion: "Boisko Piłkarskie w Wierzchucinie Królewskim", adres: "86-017 Wierzchucin Królewski" },
  "Łosoś Łososina Dolna": { stadion: "Stadion LKS Łosoś", adres: "Bilsko 165, 33-314 Łososina Dolna" },
  "Łukovia Łukowa": { stadion: "Stadion KS Łukovia Łukowa", adres: "Łukowa 83a" },
  "Łęgovia II Łęg Tarnowski": { stadion: "Stadion LKS Łęgovia", adres: "Sportowa 2, Łęg Tarnowski" },
  "Łęgovia Łęg Tarnowski": { stadion: "Stadion LKS Łęgovia", adres: "Sportowa 2, Łęg Tarnowski" },
  "Śnieżnica Kasina Wielka": { stadion: "Stadion LKS Śnieżnica", adres: "Kasina Wielka 590" },
  "Światowid 63 Łobez": { stadion: "Stadion XX-lecia (ul. Siewna 1)", adres: "Siewna 9 (klub); stadion przy ul. Siewna 1, 73-150 Łobez" },
  "Świt Barnimie": { stadion: "Stadion Sportowy Świtu Barnimie", adres: "Barnimie bn, 73-220" },
  "Świt II Szczecin": { stadion: "MOSRiR w Szczecinie, obiekt Skolwin", adres: "ul. Stołczyńska 100, 71-831 Szczecin" },
  "Świt III Szczecin": { stadion: "MOSRiR w Szczecinie, obiekt Skolwin", adres: "ul. Stołczyńska 100, 71-831 Szczecin" },
  "Świt Krzeszowice": { adres: "pl. Kulczyckiego 2, 32-065 Krzeszowice" },
  "Świt Radostowo": { stadion: "KP SWIT Radostowo Boisko Sportowe w Radostowie", adres: "Pielgrzymów 10, Radostowo" },
  "Żelki Żelkowo": { stadion: "Stadion Sportowy w Żelkowie", adres: "Żelkowo 26, Żelkowo" },
  "Żubr Gawłówek": { stadion: "Boisko piłkarskie", adres: "Gawłówek 63, 32-708 Dziewin" },
  "Żuraw Krzeszów": { stadion: "Boisko LKS Żuraw", adres: "Krzeszów 82A" },
  "Żuławy II Nowy Dwór Gdański": { stadion: "Stadion Miejski w Nowym Dworze Gdańskim", adres: "Warszawska 22, 82-100 Nowy Dwór Gdański" }, // stadion: https://www.europlan-online.de/stadion-miejski-w-nowy-dw%25C3%25B3r-gda%25C5%2584ski/stadion-79338.html
  // audyt danych klubów (runda 10 woj.)
  "Orzeł Szlichtyngowa": {stadion: "Boisko w Szlichtyngowej", adres: "Szkolna 1, 67-407 Szlichtyngowa"},
  "Pomorzanin Toruń": {stadion: "Stadion Miejski im. Grzegorza Duneckiego", adres: "ul. Gen. J. Bema 23/29, 87-100 Toruń"},
  "Wataha Kolno": {stadion: "Stadion Miejski w Kolnie boczne boisko", adres: "Wojska Polskiego 40, 18-500 Kolno"},
  "Czarni Czarne": {stadion: "Stadion Miejski w Czarnem", adres: "Moniuszki 12, 77-330 Czarne"},
  "Słupia Kobylnica": {stadion: "Stadion w Kobylnicy", adres: "Wodna 15, 76-251 Kobylnica"},
  "Granit Kończewo": {stadion: "Boisko w Kończewie", adres: "Główna, 76-251 Kończewo"},
  "Centrum Pelplin": {stadion: "Stadion Miejski Pelplin", adres: "Czarneckiego 8, 83-130 Pelplin"},
  "Salos Rumia": {stadion: "Stadion MOSiR", adres: "Mickiewicza 43, 84-230 Rumia"},
  "GKS Sierakowice": {stadion: "Boisko w Sierakowicach", adres: "Kubusia Puchatka 5, 83-340 Sierakowice"},
  "Orzeł Żeńsko": {stadion: "Stadion Narodowy Orła Żeńsko", adres: "73-231 Żeńsko"},
  "Orzeł Wałcz": {stadion: "Stadion Miejski w Wałczu", adres: "ul. Wojska Polskiego 25A, 78-600 Wałcz"},
  "Rodło Trzciano": {stadion: "Boisko Rodła w Trzcianie (centrum wsi, płyta 94x48 m)", adres: "Trzciano, gm. Ryjewo (adres klubu: Trzciano 20, 82-420 Ryjewo)"},
  "Polonia Raczki": {stadion: "Stadion Sportowy", adres: "ul. Zielona, 16-420 Raczki"},
  "Hattrick Białystok": {stadion: "Hattrick Arena", adres: "ul. Akacjowa, 15-635 Klepacze"},
  "Tęcza Brusy": {stadion: "Stadion Piłkarski w Brusach", adres: "ul. Armii Krajowej 1, 89-632 Brusy"},
  "Borowiak Czersk": {stadion: "Stadion MLKS Borowiak Czersk", adres: "ul. Lutego 2a, 89-650 Czersk"},
  "AS Kolbudy": {stadion: "Stadion GOKiR Kolbudy", adres: "ul. Polna 55, 83-050 Kolbudy"},
  "Lew Lębork": {stadion: "Stadion Miejski w Lęborku boczne boisko", adres: "ul. Kusocińskiego 56, 84-300 Lębork"},
  "GTS Mokry Dwór": {stadion: "Boisko GTS Rokitnica", adres: "ul. Bałtycka 3, 83-021 Rokitnica"},
  "Brda Rytel": {stadion: "Stadion Rytel", adres: "ul. Sportowa, 89-642 Rytel"},
  "Wietcisa Skarszewy": {stadion: "Stadion Miejski w Skarszewach", adres: "ul. Wybickiego 10, 83-250 Skarszewy"},
  "Błękitni Stare Pole": {stadion: "Stadion GKS Błękitni Stare Pole", adres: "ul. gen. Józefa Bema 7, 82-220 Stare Pole"},
  "Sztorm Szczecin": {stadion: "Stadion ul. Kresowa", adres: "ul. Kresowa, 70-953 Szczecin"},
  "MUKS CWZS Bydgoszcz": {stadion: "Boisko za Sztuczna nawierzchnią", adres: "Gdańska 163 85-631 Bydgoszcz"},
  "SKS Dąbrowa": {stadion: "Obiekt SSKF KS Dąbrowa", adres: "ul. Ciepielowicka 2, Dąbrowa"},
  "Leśna Białystok": {stadion: "Boczne Boisko Jagiellonii", adres: "Słoneczna 1 15-085 Białystok"},
  "GKS Stawiski": {stadion: "Stadion Miejski Stawiski", adres: "Cedrowska 17 18-520 Stawiski"},
  "Skotawia Dębnica Kaszubska": {stadion: "Stadion Piłkarski w Dębnicy Kaszubskiej", adres: "Skarszewska 16 76-248 Dębnica Kaszubska"},
  "Sokół Kuleszewo": {stadion: "Boisko Piłkarskie w Kuleszewie", adres: "Kuleszewo b/n"},
  "Wembley Mosty": {stadion: "Stadion Anioły Garczegorze", adres: "Garczegorze 38 84-351 Nowa Wieś Lęborska"},
  "Kaszubia Starzyno": {stadion: "Stadion Kaszubia Starzyno", adres: "ul. Głuszewska 2b, Starzyno"},
  "Sparta Sycewice": {stadion: "Stadion Szkolny w Sycewicach", adres: "Szkolna 1 76-256 Sycewice"},
  "Getbol Podjuchy": {stadion: "Boisko MOSiR Bukowe-Klęskowo", adres: "Beżowa 12 71-899 Bukowe-Klęskowo"},
  "Sokół Spore": {stadion: "Boisko w Trzcinnie", adres: "Trzcinno 78-400 Szczecinek"},
  "AP Żaki Szczecin": {stadion: "Boisko MOSiR Bukowe-Klęskowo", adres: "Beżowa 12 71-899 Bukowe-Klęskowo"},
  "Odra Szczecin": {stadion: "Stadion ul. Kresowa", adres: "Kresowa 70-953 Szczecin"},
  "Pogoń Wierzchowo": {stadion: "Stadion im. Mc Majera", adres: "78-411 Wierzchowo"},
  "Orzeł Otyń": {stadion: "Boisko w Otyniu", adres: "ul. Żeromskiego 3, 67-106 Otyń"},
  "Gryf Stargard": {stadion: "Stadion Miejski – boczne boisko", adres: "ul. Ceglana 1, 73-110 Stargard"},
  "Strażak-Pajda Rączna": {stadion: "Baza treningowa KS Cracovia (boisko w Rącznej)", adres: "Rączna 466, 32-060 Rączna"},
  "Wisła Korzeniewo": {stadion: "Stadion LKS Wisła", adres: "ul. Sportowa 12, 82-500 Korzeniewo"},
  "Start Mrzezino": {stadion: "Boisko w Połchowie", adres: "ul. Dworcowa 28, 84-123 Połchowo"},
  "Żuławy Nowy Dwór Gdański": {stadion: "Stadion Miejski w Nowym Dworze Gdańskim", adres: "ul. Warszawska 22, 82-100 Nowy Dwór Gdański"},
  "Orzeł Straszyn": {stadion: "Boisko w Straszynie", adres: "ul. Starogardzka 48, 83-010 Straszyn"},
  "Okręt Szczecin": {stadion: "Stadion przy ul. Kresowej", adres: "ul. Kresowa, 70-953 Szczecin"},
  "Mechanik Turowo": {stadion: "Boisko w Turowie", adres: "Turowo 104A, 78-431 Turowo"},
  "Strong Zielenica": {stadion: "Boisko w Zielenicy", adres: "Zielenica 3, 76-142 Zielenica"},
  // audyt danych klubów (runda 10 woj.)
  "Podgórze Kraków": {stadion: "Stadion KS Podgórze", adres: "ul. Dekerta 21, 30-703 Kraków"},
  "LUKS Zalipie": {stadion: "Boisko LUKS Zalipie", adres: "Zalipie 162A, 33-263 Zalipie"},
  "LZS Racławiczki": {stadion: "Boisko w Racławiczkach", adres: "Leśna 12, 47-370 Racławiczki"},
  "Kolejarz Chojnice": {stadion: "Stadion Kolejarza Chojnice", adres: "Lichnowska 1, 89-600 Chojnice"},
  "UKS Klukowo": {stadion: "Boisko Sportowe w Klukowie", adres: "Radarowa 53, 80-980 Gdansk"},
  "Garbarnia Kępice": {stadion: "Stadion Miejski w Kępicach", adres: "Kochanowskiego 15, 77-200 Kępice"},
  "Wda Lipusz": {stadion: "Stadion Gminny w Lipuszu", adres: "Sosnowa 1, 83-424 Lipusz"},
  "Mady Ostaszewo": {stadion: "Stadion GDKiS MADY Ostaszewo", adres: "Ostaszewo 28, 82-112 Ostaszewo"},
  "GTS Pruszcz Gdański": {stadion: "Stadion Piłkarski w Rusocinie", adres: "Rataja 3, 83-031 Rusocin"},
  "Orzeł Subkowy": {stadion: "Boisko w Subkowych", adres: "Sportowa 3a, 83-120 Subkowy"},
  "Olimpia Sztum": {stadion: "Stadion Miejski w Sztumie", adres: "Tadeusza Kościuszki 2, 82-400 Sztum"},
  "Grom Szwecja": {stadion: "Stadion LKS GROM Szwecja", adres: "Cmentarna 5, 78-611 Szwecja"},
  "Zorza Żarowo": {stadion: "Boisko w Żarowie", adres: "Sportowa, 73-110 Żarowo"},
  // audyt danych klubów (runda 10 woj.)
  "KS Bytów": {stadion: "Stadion Lekkoatletyczny w Bytowie", adres: "ul. Brzozowa 12, 77-100 Bytów"},
  "AP KP Gdynia": {stadion: "Gdyńskie Centrum Sportu", adres: "ul. Olimpijska 5/9, 81-538 Gdynia"},
  "Wicher Lichnowy": {stadion: "Boisko Sportowe przy SP w Lichnowach", adres: "ul. Szkolna 15, 89-620 Lichnowy"},
  "Błękitni Motarzyno": {stadion: "Boisko w Motarzynie", adres: "Motarzyno 68/1, 77-112 Motarzyno"},
  "Pionier Szczecin": {stadion: "PionArena", adres: "ul. Tenisowa 33, 71-899 Szczecin"},
  "Hajka Zegrze Pomorskie": {stadion: "Boisko w Zegrzu Pomorskim", adres: "76-022 Zegrze Pomorskie"},
  "Gwiazda Bydgoszcz": {stadion: "Stadion KS Gwiazda (boisko im. Idziego Świtały)", adres: "ul. Nakielska 84, Bydgoszcz"},
  // audyt województw — grudzień 2026 (scripts/audyt-wojewodztw; źródło przy wpisie)
  "AP Malbork": { stadion: "Stadion Miejski w Malborku", adres: "Toruńska 60, Malbork" }, // https://regiowyniki.pl/mecz/304048/Pilka_Nozna/Pomorskie/Klasa_B/
  "Baza 44 Siemirowice": { stadion: "Stadion Gminny", adres: "osiedle 40-lecia PRL 16, Cewice" }, // https://regiowyniki.pl/mecz/305469/Pilka_Nozna/Pomorskie/Klasa_B/
  "Bałtyk Sztutowo": { stadion: "Stadion Centralny Sztutowo", adres: "Obozowa 16, Sztutowo" }, // https://regiowyniki.pl/mecz/305526/Pilka_Nozna/Pomorskie/Klasa_B/
  "Błyskawica Postolin": { stadion: "Postolin Arena", adres: "19, Postolin" }, // https://regiowyniki.pl/mecz/305363/Pilka_Nozna/Pomorskie/Klasa_A/
  "Chełmianka Gdańsk": { stadion: "Stadion CSAPG", adres: "Aleja Zwycięstwa 12, Gdańsk" }, // https://regiowyniki.pl/mecz/303779/Pilka_Nozna/Pomorskie/Klasa_B/
  "FASE Szczecin": { stadion: "Miejski Obiekt Sportowy", adres: "Kresowa 42, Szczecin" }, // https://regiowyniki.pl/mecz/305415/Pilka_Nozna/Zachodniopomorskie/Klasa_okregowa/
  "Fairant Kraków": { stadion: "Stadion \"Strumyk\" Zarzecze", adres: "Sportowa 40, Zarzecze" }, // https://regiowyniki.pl/mecz/303788/Pilka_Nozna/Malopolskie/Klasa_A/
  "GKS Bobowo": { stadion: "Boisko Gminne", adres: "Gdańska 19, Bobowo" }, // https://regiowyniki.pl/mecz/303542/Pilka_Nozna/Pomorskie/Klasa_A/
  "Huragan Nowe Polaszki": { stadion: "KS „Huragan” Nowe Polaszki Stadion", adres: "71, Nowe Polaszki" }, // https://regiowyniki.pl/mecz/305499/Pilka_Nozna/Pomorskie/Klasa_B/
  "Iskra Dąbrówki Breńskie": { stadion: "Stadion Iskra Dąbrówki Breńskie", adres: "Dąbrówki Breńskie 62, Olesno" }, // https://regiowyniki.pl/mecz/299328/Pilka_Nozna/Malopolskie/Liga_okregowa/
  "KS Bodzanów-Nowy Świętów": { stadion: "Stadion KS Bodzanów-Nowy Świętów", adres: "Bodzanów" }, // https://regiowyniki.pl/mecz/295023/Pilka_Nozna/Opolskie/Klasa_A/
  "KS Bystra (k. Wadowic)": { stadion: "KS Bystra Stadion", adres: "Bystra Podhalańska" }, // https://regiowyniki.pl/mecz/303561/Pilka_Nozna/Malopolskie/Liga_okregowa/
  "KS Kamienica Królewska": { stadion: "Boisko KS Kamienica", adres: "Jana Pawła, Kamienica Królewska" }, // https://regiowyniki.pl/mecz/305453/Pilka_Nozna/Pomorskie/Klasa_B/
  "LKS Rudnik (k. Myślenic)": { stadion: "Stadion LKS Rudnik", adres: "247, Biertowice" }, // https://regiowyniki.pl/mecz/299277/Pilka_Nozna/Malopolskie/Klasa_A/
  "LKS Trzebunia": { stadion: "LKS \"WICHER\" STRÓŻA", adres: "1, Stróża" }, // https://regiowyniki.pl/mecz/303317/Pilka_Nozna/Malopolskie/Klasa_A/
  "Lesisko Kraków": { stadion: "Klub Sportowy Albertus Kraków", adres: "Biskupa Piotra Tomickiego, Kraków" }, // https://regiowyniki.pl/mecz/301636/Pilka_Nozna/Malopolskie/Klasa_B/
  "Morena Gdańsk": { stadion: "Las Arena", adres: "Ferdynanda Magellana 1, Gdańsk" }, // https://regiowyniki.pl/mecz/303414/Pilka_Nozna/Pomorskie/Klasa_B/
  "Piątkovia Łęg": { stadion: "Boisko LKS Piątkovia Łęg", adres: "211, Piątkowa" }, // https://regiowyniki.pl/mecz/296329/Pilka_Nozna/Malopolskie/Klasa_B/
  "Polonez Bobrowniki": { stadion: "Boisko ZS Polonez Bobrowniki", adres: "42, Damno" }, // https://regiowyniki.pl/mecz/303193/Pilka_Nozna/Pomorskie/Klasa_A/
  "Pomorzanin Gdynia": { stadion: "Stadion AWFiS", adres: "Kazimierza Górskiego 1, Gdańsk" }, // https://regiowyniki.pl/mecz/303450/Pilka_Nozna/Pomorskie/Klasa_A/
  "Pomorzanin Sławoborze": { stadion: "Boisko GLKS Pomorzanin", adres: "Kołobrzeska 1, Sławoborze" }, // https://regiowyniki.pl/mecz/293388/Pilka_Nozna/Zachodniopomorskie/Klasa_okregowa/
  "Raba Niedary": { stadion: "Boisko sportowe w Starych Niedarach", adres: "Stare Niedary" }, // https://regiowyniki.pl/mecz/302037/Pilka_Nozna/Malopolskie/Klasa_B/
  "Radwan Skomielna Czarna": { stadion: "Boisko sportowe w Skomielnej Czarnej", adres: "267, Skomielna Czarna" }, // https://regiowyniki.pl/mecz/300286/Pilka_Nozna/Malopolskie/Klasa_B/
  "Snajper Rogowo": { stadion: "Stadion LZS Grochowiska Księże", adres: "Grochowiska Księże" }, // https://regiowyniki.pl/mecz/296025/Pilka_Nozna/Kujawsko-Pomorskie/Klasa_B/
  "Sokół Borzęta": { stadion: "Boisko sportowe w Brzączowicach", adres: "45, Brzączowice" }, // https://regiowyniki.pl/mecz/300668/Pilka_Nozna/Malopolskie/Klasa_B/
  "Sparta Łubianka": { stadion: "Boisko sportowe", adres: "św. Andrzeja Boboli, Pigża" }, // https://regiowyniki.pl/mecz/300164/Pilka_Nozna/Kujawsko-Pomorskie/Klasa_B/
  "Sęp Droginia": { stadion: "LKS Sęp Droginia", adres: "Droginia 314, Myślenice" }, // https://regiowyniki.pl/mecz/300496/Pilka_Nozna/Malopolskie/Klasa_B/
  "Zryw Królówka": { stadion: "Boisko LKS Naprzód", adres: "23, Sobolów" }, // https://regiowyniki.pl/mecz/301064/Pilka_Nozna/Malopolskie/Klasa_A/
  "Arka II Gdynia": { stadion: "Narodowy Stadion Rugby", adres: "Kazimierza Górskiego 10, Gdynia" }, // https://regiowyniki.pl/mecz/305502/Pilka_Nozna/Pomorskie/4_Liga/
  "Jurand Lasowice Wielkie": { stadion: "Boisko LKS Jurand", adres: "117, Lasowice Wielkie" }, // https://regiowyniki.pl/mecz/305161/Pilka_Nozna/Pomorskie/Klasa_A/
  "LKS II Niedźwiedź": { stadion: "Stadion LKS Niedźwiedź", adres: "3A, Niedźwiedź" }, // https://regiowyniki.pl/mecz/299325/Pilka_Nozna/Malopolskie/Klasa_B/
  "Lew II Lębork": { stadion: "Stadion Miejski w Lęborku — boczne boisko", adres: "Kusocińskiego 56, 84-300 Lębork" }, // https://www.europlan-online.de/stadion-miejski-w-l%25C4%2599borku-obok/stadion-99968.html
  "Tylko Lechia Gdańsk": { stadion: "Stadion MOSiR — boczne boisko", adres: "ul. Traugutta 29, 80-221 Gdańsk" }, // https://www.europlan-online.de/stadion-mosir-w-gda%25C5%2584sku-obok/stadion-99493.html
  "Tylko Lechia II Gdańsk": { stadion: "Stadion MOSiR — boczne boisko", adres: "ul. Traugutta 29, 80-221 Gdańsk" }, // https://www.europlan-online.de/stadion-mosir-w-gda%25C5%2584sku-obok/stadion-99493.html
  // uzupełnienia potwierdzone — grudzień 2026 (scripts/stadiony-dane: 90minut.pl / Wikidane; źródło przy wpisie)
  "KSZO Ostrowiec Świętokrzyski": { stadion: "Miejski Stadion Sportowy KSZO", adres: "Świętokrzyska 11, 27-400 Ostrowiec Świętokrzyski" }, // https://www.openstreetmap.org/way/296050342 // sesja 7, 24.12: adres — https://kszo1929.pl/kontakt (strona klubu, adres klubu) /* sesja 7, 24.12: stadion — https://kszo1929.pl/stadion (strona klubu) */
  "Pychowianka Kraków": { stadion: "Uczelniane Centrum Sportowo - Rekreacyjne UJ", adres: "ul. Gronostajowa 12, 30-387 Kraków" }, // https://www.openstreetmap.org/way/590333692
  "Victoria Porąbka Uszewska": { stadion: "Stadion LKS Victoria Porąbka Uszewska" }, // https://www.openstreetmap.org/way/174698932
  "Westovia Tarnów": { stadion: "Stadion żużlowo-piłkarski \"Jaskółcze Gniazdo\"", adres: "ul. Zbylitowska 7, 33-110 Tarnów" }, // https://www.openstreetmap.org/way/663165731
  "Bieżanowianka Kraków": { stadion: "Centrum Sportu Bieżanowianka", adres: "ul. Wojciecha Lipowskiego 5, 30-898 Kraków" }, // https://www.openstreetmap.org/way/124811265 // stadion: https://regiowyniki.pl/mecz/300297/Pilka_Nozna/Malopolskie/Klasa_A/
  "Jedność Nowy Sącz": { stadion: "Boisko LKS Jedność", adres: "ul. Lwowska, 33-300 Nowy Sącz" }, // https://www.openstreetmap.org/way/329172758 // stadion: https://regiowyniki.pl/mecz/300337/Pilka_Nozna/Malopolskie/Klasa_A/
  "Skawinka Skawina": { stadion: "Stadion Miejski w Skawinie", adres: "ul. Mickiewicza, 32-050 Skawina" }, /* sesja 7, 24.12 (decyzja: klub wygrywa z wartością bez oficjalnego źródła): https://skawinka.pl/ (klub — „Stadion przy ul. Mickiewicza”); było „ul. Torowa” (OSM) */
  "Sokół Frydrychowice": { adres: "ul. Centralna, 34-108 Frydrychowice" }, // https://www.openstreetmap.org/way/304468143
  "Soła Łęki": { stadion: "Boisko Sportowe w Łękach", adres: "ul. Sportowa 22, 32-651 Łęki" }, // https://www.openstreetmap.org/way/244347219 // stadion: http://www.90minut.pl/skarb.php?id_klub=6659&id_sezon=109
  "Albertus Kraków": { stadion: "Stadion Philip Morris", adres: "Śniadeckich 12b" }, // http://www.90minut.pl/skarb.php?id_klub=10125&id_sezon=109
  "Alfa Siedliska": { stadion: "Stadion Stawiska w Siedliskach", adres: "Siedliska 202, 33-172 Siedliska" }, // http://www.90minut.pl/skarb.php?id_klub=4618&id_sezon=109
  "Burza Roczyny": { stadion: "Stadion w Roczynach", adres: "Sportowa 14, 34-120 Andrychów" }, // http://www.90minut.pl/skarb.php?id_klub=3566&id_sezon=109
  "Chełm Stryszów": { stadion: "Stadion Chełmu Stryszów", adres: "Stryszów 542, 34-146 Stryszów" }, // http://www.90minut.pl/skarb.php?id_klub=7309&id_sezon=109
  "Czarni Staniątki": { stadion: "Stadion im.Tadeusza Szybińskiego", adres: "Sportowa 50, 32-005 Staniątki" }, // http://www.90minut.pl/skarb.php?id_klub=3593&id_sezon=109
  "Dąb Zabierzów Bocheński": { stadion: "Stadion Dębowy", adres: "Zabierzów Bocheński 399, 32-007 Zabierzów Bocheński" }, // http://www.90minut.pl/skarb.php?id_klub=3632&id_sezon=109
  "Dłubnia Trzyciąż/Jangrot": { stadion: "Stadion Gminny w Trzyciążu", adres: "Trzyciąż 99, 32-353 Trzyciąż" }, // http://www.90minut.pl/skarb.php?id_klub=15659&id_sezon=109
  "Grom Grzechynia": { stadion: "Stadion Sportowy w Grzechyni", adres: "Grzechynia 163, 34-220 Maków Podhalański" }, // http://www.90minut.pl/skarb.php?id_klub=7313&id_sezon=109
  "Grybovia Grybów": { stadion: "Stadion Miejski", adres: "Grunwaldzka 47, 33-330 Grybów" }, // http://www.90minut.pl/skarb.php?id_klub=107&id_sezon=109
  "Gród Grodzisko": { stadion: "Stadion Miejski", adres: "Grodzisko, 32-640 Zator" }, // http://www.90minut.pl/skarb.php?id_klub=7318&id_sezon=109
  "Hejnał Kęty": { stadion: "Stadion Miejski w Kętach", adres: "Sobieskiego 36, 32-650 Kęty" }, // http://www.90minut.pl/skarb.php?id_klub=117&id_sezon=109
  "Iva Iwkowa": { stadion: "Stadion LKS Iva Iwkowa", adres: "Iwkowa 482, 32-861 Iwkowa" }, // http://www.90minut.pl/skarb.php?id_klub=4599&id_sezon=109
  "Jałowiec Stryszawa": { stadion: "Stadion GOSiR w Stryszawie", adres: "Stryszawa 278b, 34-205 Stryszawa" }, // http://www.90minut.pl/skarb.php?id_klub=7304&id_sezon=109
  "KS Chabówka": { stadion: "Stadion Sportowy w Chabówce", adres: "Chabówka 224, 34-720 Chabówka" }, // http://www.90minut.pl/skarb.php?id_klub=13567&id_sezon=109
  "Krzczonovia Krzczonów": { stadion: "Stadion Gminny", adres: "Spokojna 5, 23-110 Krzczonów" }, // http://www.90minut.pl/skarb.php?id_klub=6065&id_sezon=109
  "LKS Palczowice": { stadion: "Stadion Miejski w Palczowicach", adres: "Palczowice, 32-640 Zator" }, // http://www.90minut.pl/skarb.php?id_klub=6655&id_sezon=109
  "LKS Uszew": { stadion: "Stadion Miejski", adres: "Uszew 147, 32-865 Uszew" }, // http://www.90minut.pl/skarb.php?id_klub=5304&id_sezon=109
  "Lachy Lachowice": { stadion: "Stadion w Lachowicach", adres: "Lachowice 232, 34-232 Lachowice" }, // http://www.90minut.pl/skarb.php?id_klub=3571&id_sezon=109
  "Legion Bydlin": { stadion: "Stadion Miejski", adres: "Legionów 28, Bydlin, 32-310 Klucze" }, // http://www.90minut.pl/skarb.php?id_klub=4410&id_sezon=109
  "Nadwiślan Kraków": { stadion: "Stadion Piłkarski im. braci Kotlarczyków", adres: "Koletek 20, 31-069 Kraków" }, // http://www.90minut.pl/skarb.php?id_klub=3584&id_sezon=109
  "Nadwiślanka Brzeźnica": { stadion: "Stadion Gminny", adres: "Brzeźnica 278, 34-114 Brzeźnica" }, // http://www.90minut.pl/skarb.php?id_klub=3570&id_sezon=109
  "Olimpia Bucze": { stadion: "Boisko Wiejskie w Buczu", adres: "Okulicka 11, 32-800 Bucze" }, // http://www.90minut.pl/skarb.php?id_klub=4608&id_sezon=109
  "Orzeł Kwaśniów Górny": { stadion: "Ludowy Stadion Sportowy w Kwaśniowie", adres: "Sportowa, Kwaśniów Górny, 32-310 Gmina Klucze" }, // http://www.90minut.pl/skarb.php?id_klub=9939&id_sezon=109
  "Orzeł Lisia Góra": { stadion: "Stadion Miejski w Lisiej Górze", adres: "1 Maja 4, 33-140 Lisia Góra" }, // http://www.90minut.pl/skarb.php?id_klub=4626&id_sezon=109
  "Piast Czchów": { stadion: "Miejski w Czchowie", adres: "Rynek 12, 32-860 Czchów" }, // http://www.90minut.pl/skarb.php?id_klub=12092&id_sezon=109
  "Pogoria Pogórska Wola": { stadion: "Leśny w Pogórskiej Woli", adres: "Pogórska Wola 362, 33-152 Pogórska Wola" }, // http://www.90minut.pl/skarb.php?id_klub=5289&id_sezon=109
  "Pogórze Pleśna": { stadion: "Stadion Pogórza w Pleśnej", adres: "Łowczówek 63, 33-171 Pleśna" }, // http://www.90minut.pl/skarb.php?id_klub=1443&id_sezon=109
  "Polany Berest": { stadion: "Stadion Miejski w Polanach", adres: "Berest 26, 33-380 Krynica Zdrój" }, // http://www.90minut.pl/skarb.php?id_klub=11835&id_sezon=109
  "Prądnik Sułoszowa": { stadion: "Stadion LKS Prądnik Sułoszowa", adres: "Szkolna 9, 32-045 Sułoszowa" }, // http://www.90minut.pl/skarb.php?id_klub=4411&id_sezon=109
  "Płomień Sosnowice": { stadion: "Stadion Wiejski w Sosnowicach", adres: "Sosnowice, 34-113 Paszkówka" }, // http://www.90minut.pl/skarb.php?id_klub=8960&id_sezon=109
  "Relaks Wysoka": { stadion: "Stadion Miejski w Wysokiej", adres: "34-105 Wysoka" }, // http://www.90minut.pl/skarb.php?id_klub=3577&id_sezon=109
  "Santos Piwoda": { stadion: "Stadion Sportowy w Piwodzie", adres: "Piwoda, 37-522 Wiązownica" }, // http://www.90minut.pl/skarb.php?id_klub=11892&id_sezon=109
  "Sokół Zwierzyniec": { stadion: "Stadion Miejski", adres: "Armii Krajowej 18, 22-470 Zwierzyniec" }, // http://www.90minut.pl/skarb.php?id_klub=1591&id_sezon=109
  "Soła Oświęcim": { stadion: "Stadion im. braci Kisielińskich", adres: "Przeczna 2a, 32-600 Oświęcim" }, // http://www.90minut.pl/skarb.php?id_klub=3565&id_sezon=109
  "Start Biadoliny Szlacheckie": { stadion: "Stadion Startu w Biadolinach Szlacheckich", adres: "Biadoliny Szlacheckie 165, 32-828 Biadoliny" }, // http://www.90minut.pl/skarb.php?id_klub=5272&id_sezon=109
  "Strumyk Zarzecze": { stadion: "Boisko Sportowe w Zarzeczu", adres: "Sportowa, Zarzecze, 32-340 Wolbrom" }, // http://www.90minut.pl/skarb.php?id_klub=4416&id_sezon=109
  "Strzelec Budzów": { stadion: "Stadion w Budzowie", adres: "34-211 Budzów" }, // http://www.90minut.pl/skarb.php?id_klub=7347&id_sezon=109
  "Sygnał Włosienica": { stadion: "Stadion Wiejski we Włosienicy", adres: "Myśliwska 12, 32-642 Włosienica" }, // http://www.90minut.pl/skarb.php?id_klub=4652&id_sezon=109
  "Temida Złota": { stadion: "Stadion Temidy w Złotej", adres: "Złota 114, 32-859 Złota" }, // http://www.90minut.pl/skarb.php?id_klub=5297&id_sezon=109
  "Wisłoka Borowa": { stadion: "Stadion Miejski w Borowej", adres: "39-305 Borowa" }, // http://www.90minut.pl/skarb.php?id_klub=9279&id_sezon=109
  "Zaborzanka Zaborze": { stadion: "Stadion Ludowy", adres: "Grojecka 5, 32-600 Oświęcim-Zaborze" }, // http://www.90minut.pl/skarb.php?id_klub=4657&id_sezon=109
  "Zatorzanka Zator": { stadion: "Stadion Miejski w Zatorze", adres: "Parkowa 4, 32-640 Zator" }, // http://www.90minut.pl/skarb.php?id_klub=177&id_sezon=109
  "Zwierzyniecki KS Kraków": { stadion: "Stadion Sportowy im. Mieczysława Wawrzusiaka", adres: "Na Błoniach 1, 30-213 Kraków" }, // http://www.90minut.pl/skarb.php?id_klub=1869&id_sezon=109
  "Agra Zawada (k. Opola)": { adres: "Kolanowska 3, Zawada, 46-022 Luboszyce" }, // http://www.90minut.pl/skarb.php?id_klub=10732&id_sezon=109
  "Amator Babica": { stadion: "Boisko sportowe w Babicy", adres: "Babica 60, 34-103 Witanowice" }, // http://www.90minut.pl/skarb.php?id_klub=7361&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300354/Pilka_Nozna/Malopolskie/Klasa_A/
  "Amator Paszyn": { stadion: "Stadion KS Amator", adres: "Paszyn 77, 33-326 Mogilno" }, // http://www.90minut.pl/skarb.php?id_klub=5169&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/302689/Pilka_Nozna/Malopolskie/Klasa_A/
  "Astra Spytkowice": { stadion: "Boisko LKS Astra", adres: "Zamkowa 52, 34-116 Spytkowice" }, // http://www.90minut.pl/skarb.php?id_klub=3575&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/301550/Pilka_Nozna/Malopolskie/Klasa_A/
  "Batory Wola Batorska": { stadion: "Boisko KS Batory", adres: "Wola Batorska 734a, 32-007 Zabierzów Bocheński" }, // http://www.90minut.pl/skarb.php?id_klub=9001&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300209/Pilka_Nozna/Malopolskie/Klasa_B/
  "Biali Biały Dunajec": { stadion: "Stadion Biali Biały Dunajec", adres: "Jana Pawła II 363, 34-425 Biały Dunajec" }, // http://www.90minut.pl/skarb.php?id_klub=5202&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/298833/Pilka_Nozna/Malopolskie/Klasa_B/
  "Bolesław Bukowno": { stadion: "Stadion MOSiR", adres: "Spacerowa 1, 32-332 Bukowno" }, // http://www.90minut.pl/skarb.php?id_klub=76&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/303298/Pilka_Nozna/Malopolskie/Klasa_A/
  "Borowik Bachowice": { stadion: "Stadion LKS „Borowik” Bachowice", adres: "Gołby 155, Bachowice" }, // http://www.90minut.pl/skarb.php?id_klub=7317&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300356/Pilka_Nozna/Malopolskie/Klasa_A/
  "Bratniak Kraków": { adres: "Reymonta 11, 30-059 Kraków" }, // http://www.90minut.pl/skarb.php?id_klub=10128&id_sezon=109
  "Bór Dębno": { stadion: "Stadion Bór Dębno", adres: "Jana Pawła II 35, 34-435 Dębno" }, // http://www.90minut.pl/skarb.php?id_klub=6643&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/301506/Pilka_Nozna/Malopolskie/Klasa_A/
  "Błysk Zederman": { stadion: "Boisko Błysk Zederman", adres: "Zederman 246 32-300 Olkusz" }, // http://www.90minut.pl/skarb.php?id_klub=4413&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300235/Pilka_Nozna/Malopolskie/Klasa_A/
  "Błyskawica Wyciąże": { adres: "Podstawie 6a, 31-988 Kraków" }, // http://www.90minut.pl/skarb.php?id_klub=3174&id_sezon=109
  "Błękitni 1947 Tarnów": { adres: "Piłsudskiego 32" }, // http://www.90minut.pl/skarb.php?id_klub=21745&id_sezon=109
  "Cedron Brody": { adres: "Brody 112, 34-130 Kalwaria Zebrzydowska" }, // http://www.90minut.pl/skarb.php?id_klub=7345&id_sezon=109
  "Cedronka Wola Radziszowska": { stadion: "Boisko PKS Cedronka", adres: "Wola Radziszowska 6, 32-053 Wola Radziszowska" }, // http://www.90minut.pl/skarb.php?id_klub=3149&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/301985/Pilka_Nozna/Malopolskie/Klasa_A/
  "Centuria Chechło": { adres: "Leśna" }, // http://www.90minut.pl/skarb.php?id_klub=6925&id_sezon=109
  "Chruślice Nowy Sącz": { adres: "Chruślicka 22, 33-300 Nowy Sacz" }, // http://www.90minut.pl/skarb.php?id_klub=6436&id_sezon=109
  "Ciężkowianka Ciężkowice": { stadion: "Stadion Sportowy Ciężkowianki Ciężkowice", adres: "Bossowskiego 9, 33-190 Ciężkowice" }, // http://www.90minut.pl/skarb.php?id_klub=885&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/299655/Pilka_Nozna/Malopolskie/Klasa_A/
  "Contra Sułków": { adres: "Sułków 61, 32-020 Wieliczka" }, // http://www.90minut.pl/skarb.php?id_klub=3235&id_sezon=109
  "Delta Pieniążkowice": { adres: "Pieniążkowice 18, 34-408 Pieniążkowice" }, // http://www.90minut.pl/skarb.php?id_klub=5200&id_sezon=109
  "Dunajec Mikołajowice": { stadion: "Stadion LKS Dunajec Mikołajowice", adres: "Mikołajowice 199, 32-121 Bogumiłowice" }, // http://www.90minut.pl/skarb.php?id_klub=3622&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/288203/Pilka_Nozna/Malopolskie/Klasa_B/
  "Dunajec Ostrowsko": { stadion: "Boisko sportowe Ostrowsko Dunajec", adres: "plac św. Floriana 3, 34-431 Ostrowsko" }, // http://www.90minut.pl/skarb.php?id_klub=4582&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/299974/Pilka_Nozna/Malopolskie/Klasa_B/
  "Dąb Paszkówka": { stadion: "Boisko LKS Dąb", adres: "34-113 Paszkówka" }, // http://www.90minut.pl/skarb.php?id_klub=3569&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/299170/Pilka_Nozna/Malopolskie/Klasa_A/
  "Dąb Sidzina": { stadion: "Boisko KS Dąb", adres: "34-236 Sidzina" }, // http://www.90minut.pl/skarb.php?id_klub=9896&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/301348/Pilka_Nozna/Malopolskie/Klasa_B/
  "Dąb Tomice": { stadion: "Boisko LKS Dąb", adres: "Tomice, 34-100 Wadowice" }, // http://www.90minut.pl/skarb.php?id_klub=3568&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/302617/Pilka_Nozna/Malopolskie/Klasa_A/
  "Dąbski KS Kraków": { adres: "Dąbska 1a, 31-572 Kraków" }, // http://www.90minut.pl/skarb.php?id_klub=3098&id_sezon=109
  "Garbarz Zembrzyce": { stadion: "Stadion LKS Garbarz", adres: "księdza Kobyłeckiego 583, 34-210 Zembrzyce" }, // http://www.90minut.pl/skarb.php?id_klub=75&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300206/Pilka_Nozna/Malopolskie/Klasa_A/
  "Gorc Ochotnica": { stadion: "Stadion Sportowy KS Gorc Ochotnica", adres: "Holobówka 173b, 34-452 Ochotnica Dolna" }, // http://www.90minut.pl/skarb.php?id_klub=5179&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/298053/Pilka_Nozna/Malopolskie/Klasa_A/
  "Granit Czarna Góra": { stadion: "Boisko LKS Granit", adres: "Zagóra 165, 34-532 Czarna Góra" }, // http://www.90minut.pl/skarb.php?id_klub=4587&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/297198/Pilka_Nozna/Malopolskie/Klasa_A/
  "Grom Sufczyn": { stadion: "Stadion Grom Sufczyn", adres: "Sufczyn 210, 32-852 Dębno" }, // http://www.90minut.pl/skarb.php?id_klub=11146&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/301458/Pilka_Nozna/Malopolskie/Klasa_A/
  "Gronik Gronków": { stadion: "Stadion Sportowy Gronków", adres: "Gronków 210, 34-400 Nowy Targ" }, // http://www.90minut.pl/skarb.php?id_klub=4590&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/298110/Pilka_Nozna/Malopolskie/Klasa_A/
  "Górnik Brzeszcze": { stadion: "Stadion KS Górnik", adres: "Ofiar Oświęcimia 68, 32-620 Brzeszcze" }, // http://www.90minut.pl/skarb.php?id_klub=87&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/299306/Pilka_Nozna/Malopolskie/Klasa_A/
  "Hart Tęgoborze": { stadion: "Stadion KS Hart", adres: "Tęgoborze 222, 33-312 Tęgoborze" }, // http://www.90minut.pl/skarb.php?id_klub=4491&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/301977/Pilka_Nozna/Malopolskie/Klasa_A/
  "Hetman Dłużec": { adres: "Dłużec, 32-340 Wolbrom" }, // http://www.90minut.pl/skarb.php?id_klub=19236&id_sezon=109
  "Huragan Skawica": { stadion: "Boisko LKS Huragan", adres: "Skawica 278, 34-221 Skawica" }, // http://www.90minut.pl/skarb.php?id_klub=7307&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/296371/Pilka_Nozna/Malopolskie/Klasa_B/
  "Iskra Brzezinka": { stadion: "Stadion LKS Iskra", adres: "Sportowa 9, Brzezinka, 32-600 Oświęcim" }, // http://www.90minut.pl/skarb.php?id_klub=4650&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/295007/Pilka_Nozna/Malopolskie/Klasa_B/
  "Iskra Klecza Dolna": { stadion: "Boisko LKS Iskra", adres: "34-124 Klecza Dolna" }, // http://www.90minut.pl/skarb.php?id_klub=1041&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/302120/Pilka_Nozna/Malopolskie/Klasa_B/
  "Iskra Krzęcin": { stadion: "Boisko Sportowe RKS Iskra Krzęcin", adres: "Krzęcin 361, 32-051 Wielkie Drogi" }, // http://www.90minut.pl/skarb.php?id_klub=3560&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/303319/Pilka_Nozna/Malopolskie/Klasa_A/
  "Iskra Tarnów": { adres: "Krzyska 116, 33-103 Tarnów" }, // http://www.90minut.pl/skarb.php?id_klub=4622&id_sezon=109
  "Iskra Łęki": { stadion: "Boisko KS Iskra", adres: "Łęki 80A, 32-823 Szczepanów" }, // http://www.90minut.pl/skarb.php?id_klub=4607&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/304370/Pilka_Nozna/Malopolskie/Klasa_B/
  "Janosik Sieniawa": { adres: "Sieniawa 319, 34-723 Sieniawa" }, // http://www.90minut.pl/skarb.php?id_klub=5183&id_sezon=109
  "Jarmuta Szczawnica": { adres: "Szlachtowska 75b" }, // http://www.90minut.pl/skarb.php?id_klub=5188&id_sezon=109
  "Jastrząb Łoniowa": { stadion: "Boisko LKS Jastrząb", adres: "Równia 23, Łoniowa, 32-854 Porąbka Uszewska" }, // http://www.90minut.pl/skarb.php?id_klub=5300&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/301987/Pilka_Nozna/Malopolskie/Klasa_B/
  "Jubilat Izdebnik": { stadion: "Boisko LKS Jubilat", adres: "Izdebnik 540, 34-144 Izdebnik" }, // http://www.90minut.pl/skarb.php?id_klub=7306&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/298199/Pilka_Nozna/Malopolskie/Klasa_B/
  "KS Koszyce Wielkie": { adres: "Kędronia 9, 33-111 Koszyce Wielkie" }, // http://www.90minut.pl/skarb.php?id_klub=7032&id_sezon=109
  "KS Radlna": { stadion: "Boisko sportowe w Radlnej", adres: "Radlna 78, 33-112 Tarnowiec" }, // http://www.90minut.pl/skarb.php?id_klub=4624&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/299107/Pilka_Nozna/Malopolskie/Klasa_A/
  "KS Rożnowa": { adres: "Kopernika 82, 32-020 Wieliczka" }, // http://www.90minut.pl/skarb.php?id_klub=3597&id_sezon=109
  "KS Ryglice": { adres: "Władysława Łokietka 1, 33-160 Ryglice" }, // http://www.90minut.pl/skarb.php?id_klub=5290&id_sezon=109
  "KS Rzepiennik Strzyżewski": { stadion: "Stadion KS Rzepiennik Strzyżewski", adres: "Rzepiennik Strzyżewski 2, 33-163 Rzepiennik Strzyżewski" }, // http://www.90minut.pl/skarb.php?id_klub=5288&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/295328/Pilka_Nozna/Malopolskie/Klasa_B/
  "KS Tarnowiec": { adres: "Sanguszki 13, 33-112 Tarnowiec" }, // http://www.90minut.pl/skarb.php?id_klub=4628&id_sezon=109
  "KS US Śmigno": { stadion: "Stadion Sportowy Ks.Us. Śmigno", adres: "Śmigno 76a, 33-140 Lisia Góra" }, // http://www.90minut.pl/skarb.php?id_klub=5282&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/294124/Pilka_Nozna/Malopolskie/Klasa_B/
  "KS Łękawica": { stadion: "Stadion KS Łękawica", adres: "Łękawica 52a, 33-156 Skrzyszów" }, // http://www.90minut.pl/skarb.php?id_klub=15276&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/291179/Pilka_Nozna/Malopolskie/Klasa_B/
  "Korona Harmęże": { stadion: "Boisko LKS Korona", adres: "Borowskiego 31, 32-600 Harmęże" }, // http://www.90minut.pl/skarb.php?id_klub=6650&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/290638/Pilka_Nozna/Malopolskie/Klasa_B/
  "Krakus Swoszowice": { stadion: "Stadion WLKS Krakus Swoszowice", adres: "Kazimierza Moszyńskiego 9, 30-698 Kraków" }, // http://www.90minut.pl/skarb.php?id_klub=3613&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/303145/Pilka_Nozna/Malopolskie/Klasa_B/
  "Kłos Łysa Góra": { stadion: "Stadion LKS Kłos Łysa Góra", adres: "Sufczyn 396, 32-852 Dębno" }, // http://www.90minut.pl/skarb.php?id_klub=4614&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/293382/Pilka_Nozna/Malopolskie/Klasa_B/
  "LKS Bieńkówka": { adres: "34-212 Bieńkówka" }, // http://www.90minut.pl/skarb.php?id_klub=7352&id_sezon=109
  "LKS Bulowice": { stadion: "Stadion LKS Bulowice", adres: "Sportowa 3, 32-652 Bulowice" }, // http://www.90minut.pl/skarb.php?id_klub=4655&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/291342/Pilka_Nozna/Malopolskie/Klasa_B/
  "LKS Jawiszowice": { stadion: "Stadion LKS Jawiszowice", adres: "Kusocińskiego 2, 32-626 Jawiszowice" }, // http://www.90minut.pl/skarb.php?id_klub=1187&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/301587/Pilka_Nozna/Malopolskie/Klasa_A/
  "LKS Mszalnica-Kamionka Wielka": { stadion: "Stadion LKS Mszalnica", adres: "Mszalnica 166, 34-334 Kamionka Wielka" }, // http://www.90minut.pl/skarb.php?id_klub=16017&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/297911/Pilka_Nozna/Malopolskie/Klasa_A/
  "LKS Olszyny (k. Ołpin)": { adres: "Olszyny 235, 33-164 Olszyny" }, // http://www.90minut.pl/skarb.php?id_klub=10643&id_sezon=109
  "LKS Piotrowice": { stadion: "Stadion Sportowy LKS Piotrowice", adres: "Kościelna 10, Piotrowice, 32-641 Przeciszów" }, // http://www.90minut.pl/skarb.php?id_klub=4656&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/292819/Pilka_Nozna/Malopolskie/Klasa_B/
  "LKS Poręba Spytkowska": { stadion: "Boisko LKS Poręba Spytkowska", adres: "Kasztelana Spytka, Poręba Spytkowska" }, // http://www.90minut.pl/skarb.php?id_klub=4605&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/302184/Pilka_Nozna/Malopolskie/Klasa_A/
  "LKS Rzuchowa": { stadion: "Boisko KS Rzuchowa", adres: "Rzuchowa 17" }, // http://www.90minut.pl/skarb.php?id_klub=7033&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300543/Pilka_Nozna/Malopolskie/Klasa_A/
  "LKS Szynwałd": { stadion: "Boisko LKS Szynwałd", adres: "Szynwałd 34, 33-158 Szynwałd" }, // http://www.90minut.pl/skarb.php?id_klub=4627&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/303762/Pilka_Nozna/Malopolskie/Klasa_A/
  "LKS Trzciana 2000": { adres: "Rdzawa, 32-733 Trzciana" }, // http://www.90minut.pl/skarb.php?id_klub=3194&id_sezon=109
  "LKS Zgłobice": { stadion: "Stadion LKS Zgłobice", adres: "Zgłobicka 8, 33-113 Zgłobice" }, // http://www.90minut.pl/skarb.php?id_klub=5278&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/299103/Pilka_Nozna/Malopolskie/Klasa_A/
  "LZS Olesno": { stadion: "Stadion Piłkarski w Oleśnie", adres: "Konopki, 33-210 Olesno" }, // http://www.90minut.pl/skarb.php?id_klub=5318&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/302064/Pilka_Nozna/Malopolskie/Klasa_B/
  "Laskowianka Laski": { stadion: "Boisko GLKS Laskowianka", adres: "Leśna 2, Laski, 32-329 Bolesław" }, // http://www.90minut.pl/skarb.php?id_klub=4403&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/303502/Pilka_Nozna/Malopolskie/Klasa_A/
  "Lepietnica Klikuszowa": { stadion: "Stadion LKS Lepietnica Klikuszowa", adres: "Klikuszowa 196a, 34-405 Klikuszowa" }, // http://www.90minut.pl/skarb.php?id_klub=4584&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/303702/Pilka_Nozna/Malopolskie/Klasa_B/
  "Leskowiec Rzyki": { adres: "os. Szczęśniaki 1, 34-125 Sułkowice" }, // http://www.90minut.pl/skarb.php?id_klub=1137&id_sezon=109
  "Leńczanka Leńcze": { adres: "34-142 Leńcze" }, // http://www.90minut.pl/skarb.php?id_klub=6806&id_sezon=109
  "Luboń Skomielna Biała": { stadion: "Stadion KS Luboń Skomielna Biała im. Antoniego Masłowskiego", adres: "Skomielna Biała 330, 32-434 Skomielna Biała" }, // http://www.90minut.pl/skarb.php?id_klub=17121&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/298536/Pilka_Nozna/Malopolskie/Klasa_A/
  "Miazga Brójce": { adres: "Górna, 95-006 Bukowiec" }, // http://www.90minut.pl/skarb.php?id_klub=8196&id_sezon=109
  "Nadwiślanka Nowe Brzesko": { stadion: "Stadion Sportowy LKS Nadwiślanka", adres: "Niecała 1, 32-120 Nowe Brzesko" }, // http://www.90minut.pl/skarb.php?id_klub=3595&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/299671/Pilka_Nozna/Malopolskie/Klasa_A/
  "Naprzód Ochmanów": { stadion: "Stadion LKS Naprzód Ochmanów", adres: "Ochmanów 124b, 32-003 Podłęże" }, // http://www.90minut.pl/skarb.php?id_klub=3594&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/296228/Pilka_Nozna/Malopolskie/Klasa_B/
  "Nawoj Nawojowa": { adres: "Gminny Ośrodek KSiR, 33-335 Nawojowa" }, // http://www.90minut.pl/skarb.php?id_klub=4483&id_sezon=109
  "Olimpia Kąty": { stadion: "Stadion sportowy Olimpia Kąty", adres: "Porąbka Iwkowska 53, 32-862 Porąbka Iwkowska" }, // http://www.90minut.pl/skarb.php?id_klub=7035&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/302150/Pilka_Nozna/Malopolskie/Klasa_A/
  "Olimpia Wojnicz": { adres: "Nowa 2/36, 32-830 Wojnicz" }, // http://www.90minut.pl/skarb.php?id_klub=4615&id_sezon=109
  "Olimpik Powroźnik": { stadion: "Stadion Olimpik Powroźnik", adres: "Powroźnik 140a, 33-370 Muszyna" }, // http://www.90minut.pl/skarb.php?id_klub=6630&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/301624/Pilka_Nozna/Malopolskie/Klasa_A/
  "Olszynka Ołpiny": { stadion: "Stadion piłkarski LKS Olszynka Ołpiny im. Józefa Jarka", adres: "38-247 Ołpiny 623" }, // http://www.90minut.pl/skarb.php?id_klub=5285&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300140/Pilka_Nozna/Malopolskie/Klasa_A/
  "Opatkowianka Opatkowice": { stadion: "Boisko OSS Opatkowianka", adres: "Inicjatywy Lokalnej 5, 30-499 Kraków" }, // http://www.90minut.pl/skarb.php?id_klub=3603&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/304056/Pilka_Nozna/Malopolskie/Klasa_B/
  "Orlik Szczurowa": { stadion: "Boisko GLKS Orlik", adres: "Lwowska 2, 32-820 Szczurowa" }, // http://www.90minut.pl/skarb.php?id_klub=5264&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/301492/Pilka_Nozna/Malopolskie/Klasa_B/
  "Orzeł Niedzica": { adres: "Kanada 9, 34-441 Niedzica" }, // http://www.90minut.pl/skarb.php?id_klub=5186&id_sezon=109
  "Orzeł Radocza": { stadion: "Boisko sportowe LKS Orzeł", adres: "Radocza 263, 34-100 Wadowice" }, // http://www.90minut.pl/skarb.php?id_klub=7363&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/299521/Pilka_Nozna/Malopolskie/Klasa_B/
  "Orzeł Stróże": { stadion: "Stadion Orzeł Stróże", adres: "Stróże 96, 32-840 Zakliczyn" }, // http://www.90minut.pl/skarb.php?id_klub=5302&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/303869/Pilka_Nozna/Malopolskie/Klasa_B/
  "Orzeł Wieprz": { stadion: "Stadion LKS „Orzeł” Wieprz", adres: "34-122 Wieprz" }, // http://www.90minut.pl/skarb.php?id_klub=7316&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300405/Pilka_Nozna/Malopolskie/Klasa_A/
  "Orzeł Witkowice": { adres: "Witkowice, 32-650 Kęty" }, // http://www.90minut.pl/skarb.php?id_klub=6652&id_sezon=109
  "Orzeł Wojnarowa": { stadion: "Boisko LKS Orzeł", adres: "Wojnarowa 278, 33-322 Korzenna" }, // http://www.90minut.pl/skarb.php?id_klub=1365&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300655/Pilka_Nozna/Malopolskie/Klasa_A/
  "Ospel Wierbka": { stadion: "Boisko LTS Ospel", adres: "Szkolna 2, Wierbka, 42-436 Pilica" }, // http://www.90minut.pl/skarb.php?id_klub=4125&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300090/Pilka_Nozna/Malopolskie/Klasa_A/
  "Piast Nowosielce": { adres: "Nowosielce 358, 37-200 Przeworsk" }, // http://www.90minut.pl/skarb.php?id_klub=5387&id_sezon=109
  "Piast Łapanów": { stadion: "Boisko LKS Piast", adres: "Łapanów 313, 32-740 Łapanów" }, // http://www.90minut.pl/skarb.php?id_klub=4595&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/301725/Pilka_Nozna/Malopolskie/Klasa_A/
  "Podgórki Krauszów": { stadion: "Boisko sportowe „Podgórki Krauszów”", adres: "Krauszów 97, 34-471 Krauszów" }, // http://www.90minut.pl/skarb.php?id_klub=5195&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/302011/Pilka_Nozna/Malopolskie/Klasa_B/
  "Pogoń Biadoliny Radłowskie": { stadion: "Boisko LKS Pogoń", adres: "Biadoliny Radłowskie 348, 32-828 Biadoliny Szlacheckie" }, // http://www.90minut.pl/skarb.php?id_klub=1423&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/298126/Pilka_Nozna/Malopolskie/Klasa_A/
  "Pogórze Husów": { adres: "37-121 Husów" }, // http://www.90minut.pl/skarb.php?id_klub=7544&id_sezon=109
  "Prokocim Kraków": { stadion: "Stadion KS Kolejarz Prokocim", adres: "Na Wrzosach, 30-819 Kraków" }, // http://www.90minut.pl/skarb.php?id_klub=1491&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300097/Pilka_Nozna/Malopolskie/Klasa_A/
  "Promień Przeginia": { stadion: "Boisko LKS Promień", adres: "32-049 Przeginia" }, // http://www.90minut.pl/skarb.php?id_klub=4398&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/303632/Pilka_Nozna/Malopolskie/Klasa_A/
  "Przeciszovia Przeciszów": { stadion: "Stadion Przeciszovia Przeciszów", adres: "Podlesie 94, 32-641 Przeciszów" }, // http://www.90minut.pl/skarb.php?id_klub=4649&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/299382/Pilka_Nozna/Malopolskie/Klasa_A/
  "Przełęcz Łopuszna": { stadion: "Stadion LKS Przełęcz", adres: "Podhalańska 15, 34-432 Łopuszna" }, // http://www.90minut.pl/skarb.php?id_klub=4592&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/298051/Pilka_Nozna/Malopolskie/Klasa_B/
  "Puls Broszkowice": { stadion: "Stadion Puls Broszkowice", adres: "Łąkowa 6, 32-600 Broszkowice" }, // http://www.90minut.pl/skarb.php?id_klub=4651&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300114/Pilka_Nozna/Malopolskie/Klasa_A/
  "Racławia Racławice Śląskie": { adres: "48-250 Głogówek" }, // http://www.90minut.pl/skarb.php?id_klub=6624&id_sezon=109
  "Skalni Zaskale": { stadion: "Stadion LKS Skalni Zaskale", adres: "Kardynała Karola Wojtyły 67, 34-424 Zaskale" }, // http://www.90minut.pl/skarb.php?id_klub=5201&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300525/Pilka_Nozna/Malopolskie/Klasa_A/
  "Skawianin Skawa": { adres: "Skawa 110a, 34-713 Skawa" }, // http://www.90minut.pl/skarb.php?id_klub=5198&id_sezon=109
  "Skałka Rogoźnik-Stare Bystre": { stadion: "Stadion Sportowy w Rogoźniku", adres: "Osiedle za Torem 20a, 34-471 Rogoźnik" }, // http://www.90minut.pl/skarb.php?id_klub=5194&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/302220/Pilka_Nozna/Malopolskie/Klasa_B/
  "Sokolica Krościenko nad Dunajcem": { stadion: "Stadion Sokolica Krościenko", adres: "Jagiellońska 86, 34-450 Krościenko nad Dunajcem" }, // http://www.90minut.pl/skarb.php?id_klub=5184&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/297493/Pilka_Nozna/Malopolskie/Klasa_A/
  "Sokół Przytkowice": { stadion: "Boisko LKS Sokół", adres: "Przytkowice 496, 34-141 Przytkowice" }, // http://www.90minut.pl/skarb.php?id_klub=7364&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/299184/Pilka_Nozna/Malopolskie/Klasa_A/
  "Solavia Grojec": { stadion: "Stadion Solavia Grojec", adres: "Aleja Sportowa 39A, 32-615 Grojec" }, // http://www.90minut.pl/skarb.php?id_klub=4654&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300577/Pilka_Nozna/Malopolskie/Klasa_A/
  "Spartak Skawce": { stadion: "Stadion LKS Spartak Skawce", adres: "Skawce 12, 34-106 Mucharz" }, // http://www.90minut.pl/skarb.php?id_klub=7312&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/298096/Pilka_Nozna/Malopolskie/Klasa_B/
  "Spartak Wielkanoc-Gołcza": { adres: "Wielkanoc 86, 32-075 Gołcza" }, // http://www.90minut.pl/skarb.php?id_klub=3178&id_sezon=109
  "Spisz Krempachy": { adres: "Kamieniec 65, Krempachy, 34-433 Nowa Biała" }, // http://www.90minut.pl/skarb.php?id_klub=5178&id_sezon=109
  "Spływ Sromowce Wyżne": { adres: "Sromowce Wyżne 1, 34-443 Sromowce Wyżne" }, // http://www.90minut.pl/skarb.php?id_klub=5192&id_sezon=109
  "Start Brzezie": { adres: "Brzezie 152, 32-015 Kłaj" }, // http://www.90minut.pl/skarb.php?id_klub=3224&id_sezon=109
  "Start Świątkowice": { adres: "Świątkowice 59, 98-360 Lututów" }, // http://www.90minut.pl/skarb.php?id_klub=4560&id_sezon=109
  "Strażak Kokotów": { stadion: "Stadion Strażak Kokotów", adres: "Kokotów, 32-020 Wieliczka" }, // http://www.90minut.pl/skarb.php?id_klub=1655&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/298373/Pilka_Nozna/Malopolskie/Klasa_A/
  "Strażak Mokrzyska": { stadion: "Stadion LKS Strażak", adres: "Kościelna 1, Mokrzyska, 32-800 Brzesko" }, // http://www.90minut.pl/skarb.php?id_klub=1656&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/298754/Pilka_Nozna/Malopolskie/Klasa_A/
  "Strumień Polanka Wielka": { stadion: "Stadion LKS Strumień", adres: "Sportowa 3, 32-607 Polanka Wielka" }, // http://www.90minut.pl/skarb.php?id_klub=1658&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300896/Pilka_Nozna/Malopolskie/Klasa_A/
  "Szarotka Rokiciny Podhalańskie": { stadion: "Stadion KS Szarotka", adres: "Rokiciny Podhalańskie 129b, 34-721 Raba Wyżna" }, // http://www.90minut.pl/skarb.php?id_klub=5177&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/305059/Pilka_Nozna/Malopolskie/Klasa_B/
  "Targowianka Targowisko": { stadion: "Boisko LKS Targowianka", adres: "Targowisko 423, 32-015 Kłaj" }, // http://www.90minut.pl/skarb.php?id_klub=4790&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300589/Pilka_Nozna/Malopolskie/Klasa_B/
  "Trzebol Wielkie Drogi": { stadion: "Boisko LKS Trzebol", adres: "Wielkie Drogi 79, 32-051 Wielkie Drogi" }, // http://www.90minut.pl/skarb.php?id_klub=3163&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/303590/Pilka_Nozna/Malopolskie/Klasa_A/
  "Trzy Korony Żarnowiec": { stadion: "Stadion LKS Trzy Korony", adres: "Miechowska 4, 42-439 Żarnowiec" }, // http://www.90minut.pl/skarb.php?id_klub=3964&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300907/Pilka_Nozna/Malopolskie/Klasa_A/
  "Tęcza Słomiróg": { adres: "Słomiróg, 32-005 Niepołomice" }, // http://www.90minut.pl/skarb.php?id_klub=3630&id_sezon=109
  "Unia Jaroszowiec": { stadion: "Stadion Unia 1962 Jaroszowiec im. Marcina Grojca", adres: "Kolejowa 20, 32-312 Jaroszowiec" }, // http://www.90minut.pl/skarb.php?id_klub=1715&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/293858/Pilka_Nozna/Malopolskie/Klasa_B/
  "Victoria Bielcza": { stadion: "Boisko LKS Victoria", adres: "Bielcza 120, 38-824 Bielcza" }, // http://www.90minut.pl/skarb.php?id_klub=5271&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/303482/Pilka_Nozna/Malopolskie/Klasa_B/
  "Victoria Koszyce Małe": { adres: "Główna 20, 33-111 Koszyce Wielkie" }, // http://www.90minut.pl/skarb.php?id_klub=5280&id_sezon=109
  "Victoria Witowice Dolne": { stadion: "Stadion Victoria Witowice Dolne", adres: "Witowice Dolne 96, 33-314 Witowice Dolne" }, // http://www.90minut.pl/skarb.php?id_klub=1752&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/301444/Pilka_Nozna/Malopolskie/Klasa_A/
  "WKS Siemiechów": { stadion: "Stadion Sportowy Siemiechów", adres: "Siemiechów 282, 33-181 Siemiechów" }, // http://www.90minut.pl/skarb.php?id_klub=5287&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/294224/Pilka_Nozna/Malopolskie/Klasa_B/
  "Wawel Kraków": { stadion: "Stadion WKS Wawel Kraków", adres: "Podchorążych 3, 30-084 Kraków" }, // http://www.90minut.pl/skarb.php?id_klub=416&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/299226/Pilka_Nozna/Malopolskie/Klasa_B/
  "Wiatr Ludźmierz": { stadion: "Stadion LKS Wiatr", adres: "Jana Pawła II 118, 34-471 Ludźmierz" }, // http://www.90minut.pl/skarb.php?id_klub=5180&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/302071/Pilka_Nozna/Malopolskie/Klasa_A/
  "Wieliczanka Wieliczka": { adres: "Sadowa 1a, 32-020 Wieliczka" }, // http://www.90minut.pl/skarb.php?id_klub=3218&id_sezon=109
  "Wielmożanka Wielmoża": { stadion: "Boisko SSL Wielmożanka", adres: "Wielmoża 185, 32-045 Sułoszowa" }, // http://www.90minut.pl/skarb.php?id_klub=3180&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/303242/Pilka_Nozna/Malopolskie/Klasa_A/
  "Wierchy Lasek": { adres: "Lasek 65a, 34-404 Lasek" }, // http://www.90minut.pl/skarb.php?id_klub=5182&id_sezon=109
  "Wikliniarz Woźniki": { stadion: "Boisko LKS Wikliniarz", adres: "Woźniki, 34-103 Witanowice" }, // http://www.90minut.pl/skarb.php?id_klub=7356&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/299258/Pilka_Nozna/Malopolskie/Klasa_A/
  "Wisła Łączany": { stadion: "Boisko LKS Wisła", adres: "Wiślana 37, 34-115 Łączany" }, // http://www.90minut.pl/skarb.php?id_klub=3572&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/300953/Pilka_Nozna/Malopolskie/Klasa_A/
  "ZOR Frydman": { stadion: "Zor Frydman Boisko", adres: "Jana III Sobieskiego 1, 34-435 Frydman" }, // http://www.90minut.pl/skarb.php?id_klub=5175&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/298979/Pilka_Nozna/Malopolskie/Klasa_B/
  "Zaskawianka Zaskawie (Wadowice)": { stadion: "Boisko piłkarskie KS Zaskawianka Wadowice", adres: "Zygmunta I Starego 43, 34-100 Wadowice" }, // http://www.90minut.pl/skarb.php?id_klub=7314&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/298555/Pilka_Nozna/Malopolskie/Klasa_B/
  "Zawada Nowy Sącz": { adres: "Sportowa 12, 33-300 Nowy Sącz" }, // http://www.90minut.pl/skarb.php?id_klub=192&id_sezon=109
  "Zawrat Bukowina Tatrzańska": { adres: "Kościuszki 1, 34-530 Bukowina Tatrzańska" }, // http://www.90minut.pl/skarb.php?id_klub=7043&id_sezon=109
  "Zgoda Malec": { stadion: "Stadion Zgoda Malec", adres: "Malec, 32-651 Nowa Wieś" }, // http://www.90minut.pl/skarb.php?id_klub=1848&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/299562/Pilka_Nozna/Malopolskie/Klasa_A/
  "Zieloni Niegowić": { adres: "Niegowić, 32-420 Gdów" }, // http://www.90minut.pl/skarb.php?id_klub=3223&id_sezon=109
  "Zryw Lanckorona": { adres: "Rynek 113, 34-143 Lanckorona" }, // http://www.90minut.pl/skarb.php?id_klub=7350&id_sezon=109
  "Zryw Szarów": { stadion: "Boisko LKS Zryw", adres: "Szarów 346, 32-014 Brzezie" }, // http://www.90minut.pl/skarb.php?id_klub=3217&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/298971/Pilka_Nozna/Malopolskie/Klasa_A/
  "Zryw Wielka Wieś": { stadion: "Boisko LKS Zryw", adres: "Wielka Wieś, 32-830 Wojnicz" }, // http://www.90minut.pl/skarb.php?id_klub=5276&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/301772/Pilka_Nozna/Malopolskie/Klasa_B/
  "Łęgi Nowa Biała": { stadion: "Stadion Łęgi Nowa Biała", adres: "Św. Katarzyny 58, 34-433 Nowa Biała" }, // http://www.90minut.pl/skarb.php?id_klub=5185&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/294227/Pilka_Nozna/Malopolskie/Klasa_B/
  "Żarek Barwałd Górny": { stadion: "Stadion WKS Żarek Barwałd", adres: "Barwałd Górny 65, 34-130 Kalwaria Zebrzydowska" }, // http://www.90minut.pl/skarb.php?id_klub=1871&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/299692/Pilka_Nozna/Malopolskie/Klasa_A/
  "Żarek Stronie": { stadion: "Boisko LKS Żarek", adres: "34-145 Stronie" }, // http://www.90minut.pl/skarb.php?id_klub=7308&id_sezon=109 // stadion: https://regiowyniki.pl/mecz/301111/Pilka_Nozna/Malopolskie/Klasa_B/
  "AM Cracovia": { stadion: "Centrum treningowe MKS Cracovia", adres: "Wielicka 101, Kraków" }, // https://regiowyniki.pl/mecz/303971/Pilka_Nozna/Malopolskie/Klasa_B/
  "ATP Binczarowa": { stadion: "Boisko sportowe w Binczarowej", adres: "Binczarowa 142" }, // https://regiowyniki.pl/mecz/297570/Pilka_Nozna/Malopolskie/Klasa_A/
  "Arkadia Olszyny": { stadion: "Boisko LKS Arkadia" }, // https://regiowyniki.pl/mecz/299099/Pilka_Nozna/Malopolskie/Klasa_A/
  "BCS Zawoja": { stadion: "Stadion BCS Zawoja", adres: "Zawoja 1" }, // https://regiowyniki.pl/mecz/300956/Pilka_Nozna/Malopolskie/Klasa_A/
  "Borkowianka Borek Szlachecki": { stadion: "Boisko LKS Borkowianka", adres: "Szkolna 246, Borek Szlachecki" }, // https://regiowyniki.pl/mecz/300937/Pilka_Nozna/Malopolskie/Klasa_B/
  "Błyskawica Marcówka": { stadion: "Boisko LKS Błyskawica", adres: "Marcówka 156" }, // https://regiowyniki.pl/mecz/300311/Pilka_Nozna/Malopolskie/Klasa_B/
  "Błękitni Przyborów": { stadion: "Błękitni Arena", adres: "Przyborów 278a" }, // https://regiowyniki.pl/mecz/302245/Pilka_Nozna/Malopolskie/Klasa_B/
  "Czarni Koziniec": { stadion: "Boisko LKS Czarni", adres: "Świnna Poręba 216, Koziniec" }, // https://regiowyniki.pl/mecz/296673/Pilka_Nozna/Malopolskie/Klasa_B/
  "Gronie Zagórnik": { stadion: "Boisko LKS Gronie", adres: "Rekreacyjna 31, Zagórnik" }, // https://regiowyniki.pl/mecz/298590/Pilka_Nozna/Malopolskie/Klasa_B/
  "Jastrzębianka Jastrzębia": { stadion: "Boisko LKS Jastrzębianka" }, // https://regiowyniki.pl/mecz/299466/Pilka_Nozna/Malopolskie/Klasa_A/
  "Jedność Paleśnica": { stadion: "Stadion PKS Jedność Paleśnica", adres: "Paleśnica 141" }, // https://regiowyniki.pl/mecz/299159/Pilka_Nozna/Malopolskie/Klasa_A/
  "KS Olkusz": { stadion: "Stadion MOSiR", adres: "29 Listopada 10, Olkusz" }, // https://regiowyniki.pl/mecz/295935/Pilka_Nozna/Malopolskie/Klasa_B/
  "KS Łapsze Niżne": { stadion: "Stadion GKS Łapsze Niżne", adres: "Długa 90, Łapsze Niżne" }, // https://regiowyniki.pl/mecz/300421/Pilka_Nozna/Malopolskie/Klasa_B/
  "Korona Niedzieliska": { stadion: "Boisko GLKS Korona" }, // https://regiowyniki.pl/mecz/300460/Pilka_Nozna/Malopolskie/Klasa_A/
  "Korona Skawinki": { stadion: "Stadion LKS Korona Skawinki", adres: "Rekreacyjna 98, Skawinki" }, // https://regiowyniki.pl/mecz/294574/Pilka_Nozna/Malopolskie/Klasa_A/
  "Olimpia Zebrzydowice": { stadion: "Boisko LKS Olimpia" }, // https://regiowyniki.pl/mecz/302192/Pilka_Nozna/Malopolskie/Klasa_B/
  "Pogórze Gierałtowice": { stadion: "Boisko KS Pogórze Gierałtowice" }, // https://regiowyniki.pl/mecz/300868/Pilka_Nozna/Malopolskie/Klasa_A/
  "Przełęcz Kossowa": { stadion: "Stadion LKS Przełęcz", adres: "Zygmunta Jaworskiego 3, Kossowa" }, // https://regiowyniki.pl/mecz/298704/Pilka_Nozna/Malopolskie/Klasa_B/
  "Rzozovia Rzozów": { stadion: "Boisko piłkarskie Rzozovia Rzozów", adres: "Rzozów 89" }, // https://regiowyniki.pl/mecz/300230/Pilka_Nozna/Malopolskie/Klasa_B/
  "Skawa Jaroszowice": { stadion: "Stadion LKS Skawa", adres: "Jaroszowice 322" }, // https://regiowyniki.pl/mecz/301959/Pilka_Nozna/Malopolskie/Klasa_B/
  "Sosnowianka Stanisław Dolny": { stadion: "Boisko KS Sosnowianka", adres: "Stanisław Dolny 253" }, // https://regiowyniki.pl/mecz/301004/Pilka_Nozna/Malopolskie/Klasa_A/
  "Trzy Buki Wierzchowisko": { stadion: "Boisko piłkarskie Wierzchowisko", adres: "Wierzchowisko 32B" }, // https://regiowyniki.pl/mecz/294847/Pilka_Nozna/Malopolskie/Klasa_B/
  "Unia Naprawa": { stadion: "Stadion Unia Naprawa", adres: "Naprawa 700" }, // https://regiowyniki.pl/mecz/300268/Pilka_Nozna/Malopolskie/Klasa_A/
  "Victoria Nidek": { stadion: "Boisko LKS Victoria" }, // https://regiowyniki.pl/mecz/299719/Pilka_Nozna/Malopolskie/Klasa_B/
  "Znicz Sułkowice Bolęcina": { stadion: "Stadion LKS Znicz Sułkowice", adres: "Os. Kierczaki 25, Rzyki" }, // https://regiowyniki.pl/mecz/300441/Pilka_Nozna/Malopolskie/Klasa_A/
  "Świt Osielec": { stadion: "Boisko GKS Świt", adres: "Osielec 500" }, // https://regiowyniki.pl/mecz/296502/Pilka_Nozna/Malopolskie/Klasa_B/
  "Naprzód Jędrzejów": { stadion: "Stadion im. Pawła Świerkowskiego", adres: "Sportowa 1, 28-300 Jędrzejów" }, // https://www.wikidata.org/wiki/Q6965131 // sesja 7, 24.12: adres — https://www.naprzodjedrzejow.pl/ (strona klubu, stopka) /* sesja 7, 24.12: stadion — https://naprzodjedrzejow.pl/stadion/ (strona klubu) */
  "Chełmianka Chełm": { stadion: "Stadion Miejski", adres: "I Pułku Szwoleżerów 15a, Chełm" }, // sesja 7, 24.12: https://mosir.chelm.pl/stadion-miejski (MOSiR Chełm, stadion miejski)
  "Podlasie Biała Podlaska": { adres: "Piłsudskiego 38, 21-500 Biała Podlaska" }, // sesja 7, 24.12: https://mkspodlasie1957.pl/ (strona klubu, stopka)
  "Star Starachowice": { adres: "Szkolna 14, 27-200 Starachowice" }, // sesja 7, 24.12: http://star1926.pl/ (strona klubu, stopka)
  "Glinik Gorlice": { stadion: "Stadion Sportowy OSiR", adres: "Sportowa 9, 38-300 Gorlice" }, // sesja 7, 24.12: https://osir.gorlice.pl/obiekty/stadion-sportowy (OSiR Gorlice — stadion GKS Glinik)
  "Limanovia Limanowa": { adres: "Józefa Marka 34, 34-600 Limanowa" }, // sesja 7, 24.12: http://www.limanovia.net/klub/stadion.html (strona klubu)
  "Unia Tarnów": { adres: "Traugutta 5a, 33-100 Tarnów" }, // sesja 7, 24.12: https://zksuniatarnow.pl/kontakt/ (strona klubu, siedziba)
  "Hetman Zamość": { adres: "ul. Królowej Jadwigi 8, 22-400 Zamość" }, // sesja 7, 24.12: https://osir.zamosc.pl//page/12-stadion (OSiR Zamość — operator stadionu)
  "JKS 1909 Jarosław": { adres: "ul. Bandurskiego 2, 37-500 Jarosław" }, // sesja 7, 24.12: https://mosir.jaroslaw.pl/obiekty/stadion-pilkarski (MOSiR Jarosław — stadion piłkarski)
  "BKS Bochnia": { adres: "ul. Kazimierza Wielkiego, Bochnia" }, // sesja 7, 24.12: https://mosir.bochnia.pl/obiekty/stadion-miejski-im-dr-w-krupy/ (MOSiR Bochnia — Stadion Miejski im. dr. W. Krupy; strona nie podaje numeru)
  "Garbarnia Kraków": { adres: "ul. Rydlówka 23, Kraków" }, // sesja 7, 24.12: https://garbarnia.krakow.pl/stadion (strona klubu)
  "KS Chełmek": { adres: "ul. Krakowska 22, Chełmek" }, // sesja 7, 24.12: https://moksir.chelmek.pl/centrum-sportowe/ (MOKSiR Chełmek — Centrum Sportowe)
  "Kabel Kraków": { stadion: "Centrum Sportu Parkowa", adres: "ul. Parkowa 12a, 30-538 Kraków" }, // sesja 7, 24.12: https://zis.krakow.pl/centrum-sportu-parkowa?parent=baza-obiektow-sportowych (ZIS Kraków; dzierżawca: KS Kabel Kraków)
  "Dragoons Kraków": { stadion: "Boisko KS Nadwiślan", adres: "ul. Koletek 20, Kraków" }, /* sesja 7, 24.12: https://zis.krakow.pl/klub-sportowy-dragoons?parent=baza-klubow-sportowych (ZIS Kraków — rozgrywki ligowe seniorów: „Nadwiślan, ul. Koletek 20”) */
};

export function nalozRegionalne(kluby: KlubDane[]): void {
  for (const kl of kluby) {
    const d = REGIONALNE_DANE[kl.nazwa];
    if (!d) continue;
    if (!kl.stadion && d.stadion) kl.stadion = d.stadion;
    if (!kl.adres && d.adres) kl.adres = d.adres;
  }
}
