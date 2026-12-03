import { RELACJE_KIBICOW_GEN, dolozPary } from "./wojewodztwaGenDane";
import { stosujRelacje } from "./kibiceSiec";
// Relacje kibicowskie (zgody, układy, kosy) — tylko potwierdzone w źródłach (stadionowioprawcy.net, Wikipedia, prasa).
// Kosa = mecz podwyższonego ryzyka; zgoda/układ = mecz przyjaźni (wspólne oprawy, wymiana szalików).
export interface RelacjaKibicow { a: string; b: string; typ: "zgoda" | "uklad" | "kosa"; nazwa?: string }
export const RELACJE_KIBICOW: RelacjaKibicow[] = [
 {
  "a": "Arka Gdynia",
  "b": "Cracovia",
  "typ": "zgoda",
  "nazwa": "Zgoda Arka Gdynia – Cracovia [Wielka Triada (Arka–Lech–Cracovia)]"
 },
 {
  "a": "Arka Gdynia",
  "b": "Gwardia Koszalin",
  "typ": "zgoda",
  "nazwa": "Zgoda Arka Gdynia – Gwardia Koszalin [od 1989]"
 },
 {
  "a": "Arka Gdynia",
  "b": "KSZO Ostrowiec Świętokrzyski",
  "typ": "zgoda",
  "nazwa": "Zgoda Arka Gdynia – KSZO Ostrowiec Świętokrzyski [od 2004]"
 },
 {
  "a": "Arka Gdynia",
  "b": "Lech Poznań",
  "typ": "zgoda",
  "nazwa": "Zgoda Arka Gdynia – Lech Poznań [Wielka Triada (Arka–Lech–Cracovia)]"
 },
 {
  "a": "Arka Gdynia",
  "b": "Polonia Bytom",
  "typ": "zgoda",
  "nazwa": "Zgoda Arka Gdynia – Polonia Bytom [od 1974]"
 },
 {
  "a": "Arka Gdynia",
  "b": "Zagłębie Lubin",
  "typ": "zgoda",
  "nazwa": "Zgoda Arka Gdynia – Zagłębie Lubin [od 1983]"
 },
 {
  "a": "Chełmianka Chełm",
  "b": "Górnik Łęczna",
  "typ": "zgoda",
  "nazwa": "Zgoda Chełmianka Chełm – Górnik Łęczna"
 },
 {
  "a": "Chojniczanka Chojnice",
  "b": "Gryf Słupsk",
  "typ": "zgoda",
  "nazwa": "Zgoda Chojniczanka Chojnice – Gryf Słupsk [od 31.07.2021]"
 },
 {
  "a": "Chojniczanka Chojnice",
  "b": "KP Starogard Gdański",
  "typ": "zgoda",
  "nazwa": "Zgoda Chojniczanka Chojnice – KP Starogard Gdański"
 },
 {
  "a": "Cracovia",
  "b": "GKS Tychy",
  "typ": "zgoda",
  "nazwa": "Zgoda Cracovia – GKS Tychy [od 1982]"
 },
 {
  "a": "Cracovia",
  "b": "Lech Poznań",
  "typ": "zgoda",
  "nazwa": "Zgoda Cracovia – Lech Poznań [Wielka Triada (Arka–Lech–Cracovia)]"
 },
 {
  "a": "Cracovia",
  "b": "Sandecja Nowy Sącz",
  "typ": "zgoda",
  "nazwa": "Zgoda Cracovia – Sandecja Nowy Sącz [od 1985]"
 },
 {
  "a": "Cracovia",
  "b": "Tarnovia Tarnów",
  "typ": "zgoda",
  "nazwa": "Zgoda Cracovia – Tarnovia Tarnów [od 1993]"
 },
 {
  "a": "Dąb Dębno",
  "b": "Energetyk Gryfino",
  "typ": "zgoda",
  "nazwa": "Zgoda Dąb Dębno – Energetyk Gryfino"
 },
 {
  "a": "Dąb Dębno",
  "b": "Odra Chojna",
  "typ": "zgoda",
  "nazwa": "Zgoda Dąb Dębno – Odra Chojna"
 },
 {
  "a": "Elana Toruń",
  "b": "KKS 1925 Kalisz",
  "typ": "zgoda",
  "nazwa": "Zgoda Elana Toruń – KKS 1925 Kalisz [od 19.05.2019]"
 },
 {
  "a": "Elana Toruń",
  "b": "Widzew Łódź",
  "typ": "zgoda"
 },
 {
  "a": "Energetyk Gryfino",
  "b": "Odra Chojna",
  "typ": "zgoda",
  "nazwa": "Zgoda Energetyk Gryfino – Odra Chojna"
 },
 {
  "a": "Energetyk Gryfino",
  "b": "Pogoń Barlinek",
  "typ": "zgoda",
  "nazwa": "Zgoda Energetyk Gryfino – Pogoń Barlinek"
 },
 {
  "a": "GKS Tychy",
  "b": "Sandecja Nowy Sącz",
  "typ": "zgoda",
  "nazwa": "Zgoda GKS Tychy – Sandecja Nowy Sącz"
 },
 {
  "a": "GKS Tychy",
  "b": "Zawisza Bydgoszcz",
  "typ": "zgoda",
  "nazwa": "Zgoda GKS Tychy – Zawisza Bydgoszcz [trójca ŁKS–Tychy–Zawisza]"
 },
 {
  "a": "GKS Tychy",
  "b": "ŁKS Łódź",
  "typ": "zgoda",
  "nazwa": "Zgoda GKS Tychy – ŁKS Łódź [trójca ŁKS–Tychy–Zawisza]"
 },
 {
  "a": "Garbarnia Kraków",
  "b": "Puszcza Niepołomice",
  "typ": "zgoda",
  "nazwa": "Zgoda Garbarnia Kraków – Puszcza Niepołomice"
 },
 {
  "a": "Gryf Słupsk",
  "b": "Lechia Gdańsk",
  "typ": "zgoda",
  "nazwa": "Zgoda Gryf Słupsk – Lechia Gdańsk"
 },
 {
  "a": "Gryf Słupsk",
  "b": "Pomezania Malbork",
  "typ": "zgoda",
  "nazwa": "Zgoda Gryf Słupsk – Pomezania Malbork"
 },
 {
  "a": "Gryf Wejherowo",
  "b": "Gwardia Koszalin",
  "typ": "zgoda",
  "nazwa": "Zgoda Gryf Wejherowo – Gwardia Koszalin"
 },
 {
  "a": "Gryf Wejherowo",
  "b": "Kaszubia Kościerzyna",
  "typ": "zgoda",
  "nazwa": "Zgoda Gryf Wejherowo – Kaszubia Kościerzyna"
 },
 {
  "a": "Gryf Wejherowo",
  "b": "Orkan Rumia",
  "typ": "zgoda",
  "nazwa": "Zgoda Gryf Wejherowo – Orkan Rumia MKS"
 },
 {
  "a": "Gryf Wejherowo",
  "b": "Polonia Bytom",
  "typ": "zgoda",
  "nazwa": "Zgoda Gryf Wejherowo – Polonia Bytom [od 19.06.2026]"
 },
 {
  "a": "Górnik Zabrze",
  "b": "Wisłoka Dębica",
  "typ": "zgoda",
  "nazwa": "Zgoda Górnik Zabrze – Wisłoka Dębica"
 },
 {
  "a": "Hetman Zamość",
  "b": "Motor Lublin",
  "typ": "zgoda",
  "nazwa": "Zgoda Hetman Zamość – Motor Lublin [od 04.07.2026, wcześniej układ od 28.04.2018]"
 },
 {
  "a": "KKS 1925 Kalisz",
  "b": "Kotwica Kołobrzeg",
  "typ": "zgoda",
  "nazwa": "Zgoda KKS 1925 Kalisz – Kotwica Kołobrzeg [od 28.05.2023]"
 },
 {
  "a": "KSZO Ostrowiec Świętokrzyski",
  "b": "Lech Poznań",
  "typ": "zgoda",
  "nazwa": "Zgoda KSZO Ostrowiec Świętokrzyski – Lech Poznań"
 },
 {
  "a": "Kotwica Kołobrzeg",
  "b": "Sokół Karlino",
  "typ": "zgoda",
  "nazwa": "Zgoda Kotwica Kołobrzeg – Sokół Karlino"
 },
 {
  "a": "Kujawiak Kowal",
  "b": "Start Pruszcz",
  "typ": "zgoda",
  "nazwa": "Zgoda Kujawiak Kowal – Start Pruszcz"
 },
 {
  "a": "Lech Poznań",
  "b": "ŁKS Łódź",
  "typ": "zgoda",
  "nazwa": "Zgoda Lech Poznań – ŁKS Łódź [od 30.09.2017]"
 },
 {
  "a": "Lechia Gdańsk",
  "b": "Śląsk Wrocław",
  "typ": "zgoda",
  "nazwa": "Zgoda Lechia Gdańsk – Śląsk Wrocław [najstarsza zgoda w Polsce, od 1977]"
 },
 {
  "a": "Legia Chełmża",
  "b": "Sparta Brodnica",
  "typ": "zgoda",
  "nazwa": "Zgoda Legia Chełmża – Sparta Brodnica"
 },
 {
  "a": "Legia Warszawa",
  "b": "Radomiak Radom",
  "typ": "zgoda",
  "nazwa": "Zgoda Legia Warszawa – Radomiak Radom [od 26.11.2017]"
 },
 {
  "a": "MKS Fablok Chrzanów",
  "b": "Victoria 1918 Jaworzno",
  "typ": "zgoda",
  "nazwa": "Zgoda MKS Fablok Chrzanów – Victoria 1918 Jaworzno"
 },
 {
  "a": "Miedź Legnica",
  "b": "Śląsk Wrocław",
  "typ": "zgoda",
  "nazwa": "Zgoda Miedź Legnica – Śląsk Wrocław"
 },
 {
  "a": "Motor Lublin",
  "b": "Śląsk Wrocław",
  "typ": "zgoda",
  "nazwa": "Zgoda Motor Lublin – Śląsk Wrocław"
 },
 {
  "a": "Odra Chojna",
  "b": "Pogoń Barlinek",
  "typ": "zgoda",
  "nazwa": "Zgoda Odra Chojna – Pogoń Barlinek"
 },
 {
  "a": "Odra Opole",
  "b": "Polonia Bytom",
  "typ": "zgoda",
  "nazwa": "Zgoda Odra Opole – Polonia Bytom"
 },
 {
  "a": "Odra Opole",
  "b": "Zagłębie Lubin",
  "typ": "zgoda",
  "nazwa": "Zgoda Odra Opole – Zagłębie Lubin"
 },
 {
  "a": "Pogoń Grodzisk Mazowiecki",
  "b": "Znicz Pruszków",
  "typ": "zgoda",
  "nazwa": "Zgoda Pogoń Grodzisk Mazowiecki – Znicz Pruszków"
 },
 {
  "a": "Pogoń Lębork",
  "b": "Zawisza Bydgoszcz",
  "typ": "zgoda",
  "nazwa": "Zgoda Pogoń Lębork – Zawisza Bydgoszcz"
 },
 {
  "a": "Ruch Chorzów",
  "b": "Widzew Łódź",
  "typ": "zgoda"
 },
 {
  "a": "Ruch Chorzów",
  "b": "Wisła Kraków",
  "typ": "zgoda"
 },
 {
  "a": "Sandecja Nowy Sącz",
  "b": "Stal Mielec",
  "typ": "zgoda",
  "nazwa": "Zgoda Sandecja Nowy Sącz – Stal Mielec"
 },
 {
  "a": "Siarka Tarnobrzeg",
  "b": "Wisłoka Dębica",
  "typ": "zgoda",
  "nazwa": "Zgoda Siarka Tarnobrzeg – Wisłoka Dębica [od 10.11.2007]"
 },
 {
  "a": "Zagłębie Lubin",
  "b": "Zawisza Bydgoszcz",
  "typ": "zgoda",
  "nazwa": "Zgoda Zagłębie Lubin – Zawisza Bydgoszcz"
 },
 {
  "a": "Zawisza Bydgoszcz",
  "b": "ŁKS Łódź",
  "typ": "zgoda",
  "nazwa": "Zgoda Zawisza Bydgoszcz – ŁKS Łódź [trójca ŁKS–Tychy–Zawisza]"
 },
 {
  "a": "Chojniczanka Chojnice",
  "b": "Wierzyca Pelplin",
  "typ": "uklad",
  "nazwa": "Układ Chojniczanka Chojnice – Wierzyca Pelplin"
 },
 {
  "a": "Drawa Drawsko Pomorskie",
  "b": "Sokół Karlino",
  "typ": "uklad",
  "nazwa": "Układ Drawa Drawsko Pomorskie – Sokół Karlino"
 },
 {
  "a": "GKS Katowice",
  "b": "JKS 1909 Jarosław",
  "typ": "uklad",
  "nazwa": "Układ GKS Katowice – JKS 1909 Jarosław"
 },
 {
  "a": "Gryf Słupsk",
  "b": "Kotwica Kołobrzeg",
  "typ": "uklad",
  "nazwa": "Układ Gryf Słupsk – Kotwica Kołobrzeg [od 07.06.2026]"
 },
 {
  "a": "Hutnik Kraków",
  "b": "Wisła Płock",
  "typ": "uklad",
  "nazwa": "Układ Hutnik Kraków – Wisła Płock"
 },
 {
  "a": "KKS 1925 Kalisz",
  "b": "Widzew Łódź",
  "typ": "uklad",
  "nazwa": "Układ KKS 1925 Kalisz – Widzew Łódź [od 09.06.2018]"
 },
 {
  "a": "Kaszubia Kościerzyna",
  "b": "Orkan Rumia",
  "typ": "uklad",
  "nazwa": "Układ Kaszubia Kościerzyna – Orkan Rumia MKS"
 },
 {
  "a": "Korona Kielce",
  "b": "Naprzód Jędrzejów",
  "typ": "uklad",
  "nazwa": "Układ Korona Kielce – Naprzód Jędrzejów"
 },
 {
  "a": "Kujawiak Kowal",
  "b": "Włocłavia Włocławek",
  "typ": "uklad",
  "nazwa": "Układ Kujawiak Kowal – Włocłavia Włocławek [dobre relacje]"
 },
 {
  "a": "Lechia Gdańsk",
  "b": "Raków Częstochowa",
  "typ": "uklad",
  "nazwa": "Układ Lechia Gdańsk – Raków Częstochowa"
 },
 {
  "a": "Podlasie Biała Podlaska",
  "b": "Pogoń Siedlce",
  "typ": "uklad",
  "nazwa": "Układ Podlasie Biała Podlaska – Pogoń Siedlce"
 },
 {
  "a": "Polonia Bytom",
  "b": "Zagłębie Lubin",
  "typ": "uklad",
  "nazwa": "Układ Polonia Bytom – Zagłębie Lubin"
 },
 {
  "a": "Stal Rzeszów",
  "b": "Stal Stalowa Wola",
  "typ": "zgoda"
 },
 {
  "a": "Widzew Łódź",
  "b": "Wisła Kraków",
  "typ": "uklad"
 },
 {
  "a": "Arka Gdynia",
  "b": "Bałtyk Gdynia",
  "typ": "kosa",
  "nazwa": "Kosa Arka Gdynia – Bałtyk Gdynia"
 },
 {
  "a": "Arka Gdynia",
  "b": "Chojniczanka Chojnice",
  "typ": "kosa",
  "nazwa": "Kosa Arka Gdynia – Chojniczanka Chojnice"
 },
 {
  "a": "Arka Gdynia",
  "b": "Gryf Słupsk",
  "typ": "kosa",
  "nazwa": "Kosa Arka Gdynia – Gryf Słupsk"
 },
 {
  "a": "Arka Gdynia",
  "b": "Jagiellonia Białystok",
  "typ": "kosa",
  "nazwa": "Kosa Arka Gdynia – Jagiellonia Białystok"
 },
 {
  "a": "Arka Gdynia",
  "b": "Lechia Gdańsk",
  "typ": "kosa",
  "nazwa": "Kosa Arka Gdynia – Lechia Gdańsk (Derby Trójmiasta)"
 },
 {
  "a": "Arka Gdynia",
  "b": "Legia Warszawa",
  "typ": "kosa",
  "nazwa": "Kosa Arka Gdynia – Legia Warszawa"
 },
 {
  "a": "Arka Gdynia",
  "b": "Motor Lublin",
  "typ": "kosa",
  "nazwa": "Kosa Arka Gdynia – Motor Lublin"
 },
 {
  "a": "Arka Gdynia",
  "b": "Pogoń Szczecin",
  "typ": "kosa",
  "nazwa": "Kosa Arka Gdynia – Pogoń Szczecin"
 },
 {
  "a": "Arka Gdynia",
  "b": "Pomezania Malbork",
  "typ": "kosa",
  "nazwa": "Kosa Arka Gdynia – Pomezania Malbork"
 },
 {
  "a": "Arka Gdynia",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Arka Gdynia – Wisła Kraków"
 },
 {
  "a": "Arka Gdynia",
  "b": "Wisła Płock",
  "typ": "kosa",
  "nazwa": "Kosa Arka Gdynia – Wisła Płock"
 },
 {
  "a": "Arka Gdynia",
  "b": "ŁKS Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Arka Gdynia – ŁKS Łódź"
 },
 {
  "a": "Arka Gdynia",
  "b": "Śląsk Wrocław",
  "typ": "kosa",
  "nazwa": "Kosa Arka Gdynia – Śląsk Wrocław"
 },
 {
  "a": "Avia Świdnik",
  "b": "Chełmianka Chełm",
  "typ": "kosa",
  "nazwa": "Kosa Avia Świdnik – Chełmianka Chełm"
 },
 {
  "a": "Avia Świdnik",
  "b": "Górnik Łęczna",
  "typ": "kosa",
  "nazwa": "Kosa Avia Świdnik – Górnik Łęczna"
 },
 {
  "a": "Avia Świdnik",
  "b": "Hetman Zamość",
  "typ": "kosa",
  "nazwa": "Kosa Avia Świdnik – Hetman Zamość"
 },
 {
  "a": "Avia Świdnik",
  "b": "Motor Lublin",
  "typ": "kosa",
  "nazwa": "Kosa Avia Świdnik – Motor Lublin"
 },
 {
  "a": "Bałtyk Gdynia",
  "b": "Kaszubia Kościerzyna",
  "typ": "kosa",
  "nazwa": "Kosa Bałtyk Gdynia – Kaszubia Kościerzyna"
 },
 {
  "a": "Beskid Andrychów",
  "b": "Glinik Gorlice",
  "typ": "kosa",
  "nazwa": "Kosa Beskid Andrychów – Glinik Gorlice"
 },
 {
  "a": "Beskid Andrychów",
  "b": "Podhale Nowy Targ",
  "typ": "kosa",
  "nazwa": "Kosa Beskid Andrychów – Podhale Nowy Targ"
 },
 {
  "a": "Beskid Andrychów",
  "b": "Unia Oświęcim",
  "typ": "kosa",
  "nazwa": "Kosa Beskid Andrychów – Unia Oświęcim"
 },
 {
  "a": "Beskid Andrychów",
  "b": "Unia Tarnów",
  "typ": "kosa",
  "nazwa": "Kosa Beskid Andrychów – Unia Tarnów"
 },
 {
  "a": "Beskid Andrychów",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Beskid Andrychów – Wisła Kraków"
 },
 {
  "a": "Bytovia Bytów",
  "b": "Kaszubia Kościerzyna",
  "typ": "kosa",
  "nazwa": "Kosa Bytovia Bytów – Kaszubia Kościerzyna"
 },
 {
  "a": "Błękitni Stargard",
  "b": "Energetyk Gryfino",
  "typ": "kosa",
  "nazwa": "Kosa Błękitni Stargard – Energetyk Gryfino"
 },
 {
  "a": "Błękitni Stargard",
  "b": "Kotwica Kołobrzeg",
  "typ": "kosa",
  "nazwa": "Kosa Błękitni Stargard – Kotwica Kołobrzeg"
 },
 {
  "a": "Cartusia Kartuzy",
  "b": "Kaszubia Kościerzyna",
  "typ": "kosa",
  "nazwa": "Kosa Cartusia Kartuzy – Kaszubia Kościerzyna (Derby Kaszub)"
 },
 {
  "a": "Chełmianka Chełm",
  "b": "Hetman Zamość",
  "typ": "kosa",
  "nazwa": "Kosa Chełmianka Chełm – Hetman Zamość"
 },
 {
  "a": "Chełmianka Chełm",
  "b": "Podlasie Biała Podlaska",
  "typ": "kosa",
  "nazwa": "Kosa Chełmianka Chełm – Podlasie Biała Podlaska"
 },
 {
  "a": "Chełmianka Chełm",
  "b": "Pogoń Siedlce",
  "typ": "kosa",
  "nazwa": "Kosa Chełmianka Chełm – Pogoń Siedlce"
 },
 {
  "a": "Chełmianka Chełm",
  "b": "Stal Stalowa Wola",
  "typ": "kosa",
  "nazwa": "Kosa Chełmianka Chełm – Stal Stalowa Wola"
 },
 {
  "a": "Chełmianka Chełm",
  "b": "Widzew Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Chełmianka Chełm – Widzew Łódź"
 },
 {
  "a": "Chełminianka Chełmno",
  "b": "Unia Wąbrzeźno",
  "typ": "kosa",
  "nazwa": "Kosa Chełminianka Chełmno – Unia Wąbrzeźno"
 },
 {
  "a": "Chojniczanka Chojnice",
  "b": "Olimpia Grudziądz",
  "typ": "kosa",
  "nazwa": "Kosa Chojniczanka Chojnice – Olimpia Grudziądz"
 },
 {
  "a": "Chojniczanka Chojnice",
  "b": "Pogoń Lębork",
  "typ": "kosa",
  "nazwa": "Kosa Chojniczanka Chojnice – Pogoń Lębork"
 },
 {
  "a": "Chrobry Głogów",
  "b": "Miedź Legnica",
  "typ": "kosa",
  "nazwa": "Kosa Chrobry Głogów – Miedź Legnica (Derby Dolnego Śląska)"
 },
 {
  "a": "Chrobry Głogów",
  "b": "Zagłębie Lubin",
  "typ": "kosa",
  "nazwa": "Kosa Chrobry Głogów – Zagłębie Lubin (Derby Dolnego Śląska)"
 },
 {
  "a": "Chrobry Głogów",
  "b": "Śląsk Wrocław",
  "typ": "kosa",
  "nazwa": "Kosa Chrobry Głogów – Śląsk Wrocław"
 },
 {
  "a": "Cracovia",
  "b": "Glinik Gorlice",
  "typ": "kosa",
  "nazwa": "Kosa Cracovia – Glinik Gorlice"
 },
 {
  "a": "Cracovia",
  "b": "Hutnik Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Cracovia – Hutnik Kraków (Derby Krakowa)"
 },
 {
  "a": "Cracovia",
  "b": "Jagiellonia Białystok",
  "typ": "kosa",
  "nazwa": "Kosa Cracovia – Jagiellonia Białystok"
 },
 {
  "a": "Cracovia",
  "b": "Lechia Gdańsk",
  "typ": "kosa",
  "nazwa": "Kosa Cracovia – Lechia Gdańsk"
 },
 {
  "a": "Cracovia",
  "b": "Legia Warszawa",
  "typ": "kosa",
  "nazwa": "Kosa Cracovia – Legia Warszawa"
 },
 {
  "a": "Cracovia",
  "b": "Motor Lublin",
  "typ": "kosa",
  "nazwa": "Kosa Cracovia – Motor Lublin"
 },
 {
  "a": "Cracovia",
  "b": "Okocimski KS Brzesko",
  "typ": "kosa",
  "nazwa": "Kosa Cracovia – Okocimski KS Brzesko"
 },
 {
  "a": "Cracovia",
  "b": "Podhale Nowy Targ",
  "typ": "kosa",
  "nazwa": "Kosa Cracovia – Podhale Nowy Targ"
 },
 {
  "a": "Cracovia",
  "b": "Pogoń Szczecin",
  "typ": "kosa",
  "nazwa": "Kosa Cracovia – Pogoń Szczecin"
 },
 {
  "a": "Cracovia",
  "b": "Ruch Chorzów",
  "typ": "kosa",
  "nazwa": "Kosa Cracovia – Ruch Chorzów"
 },
 {
  "a": "Cracovia",
  "b": "Unia Tarnów",
  "typ": "kosa",
  "nazwa": "Kosa Cracovia – Unia Tarnów"
 },
 {
  "a": "Cracovia",
  "b": "Widzew Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Cracovia – Widzew Łódź"
 },
 {
  "a": "Cracovia",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Cracovia – Wisła Kraków (Święta Wojna (Derby Krakowa))"
 },
 {
  "a": "Cracovia",
  "b": "Śląsk Wrocław",
  "typ": "kosa",
  "nazwa": "Kosa Cracovia – Śląsk Wrocław"
 },
 {
  "a": "Czarni Połaniec",
  "b": "Star Starachowice",
  "typ": "kosa",
  "nazwa": "Kosa Czarni Połaniec – Star Starachowice"
 },
 {
  "a": "Elana Toruń",
  "b": "Goplania Inowrocław",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Goplania Inowrocław"
 },
 {
  "a": "Elana Toruń",
  "b": "Górnik Zabrze",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Górnik Zabrze"
 },
 {
  "a": "Elana Toruń",
  "b": "Kujawiak Kowal",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Kujawiak Kowal"
 },
 {
  "a": "Elana Toruń",
  "b": "Lech Poznań",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Lech Poznań"
 },
 {
  "a": "Elana Toruń",
  "b": "Lechia Gdańsk",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Lechia Gdańsk"
 },
 {
  "a": "Elana Toruń",
  "b": "Legia Chełmża",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Legia Chełmża"
 },
 {
  "a": "Elana Toruń",
  "b": "Miedź Legnica",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Miedź Legnica"
 },
 {
  "a": "Elana Toruń",
  "b": "Motor Lublin",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Motor Lublin"
 },
 {
  "a": "Elana Toruń",
  "b": "Olimpia Grudziądz",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Olimpia Grudziądz"
 },
 {
  "a": "Elana Toruń",
  "b": "Polonia Bydgoszcz",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Polonia Bydgoszcz (Derby kujawsko-pomorskie (Toruń–Bydgoszcz))"
 },
 {
  "a": "Elana Toruń",
  "b": "Raków Częstochowa",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Raków Częstochowa"
 },
 {
  "a": "Elana Toruń",
  "b": "Resovia",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Resovia"
 },
 {
  "a": "Elana Toruń",
  "b": "Sparta Brodnica",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Sparta Brodnica"
 },
 {
  "a": "Elana Toruń",
  "b": "Włocłavia Włocławek",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Włocłavia Włocławek"
 },
 {
  "a": "Elana Toruń",
  "b": "Zagłębie Lubin",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Zagłębie Lubin [tylko Wikipedia, brak na stadionowioprawcy.net]"
 },
 {
  "a": "Elana Toruń",
  "b": "Zawisza Bydgoszcz",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – Zawisza Bydgoszcz (Derby kujawsko-pomorskie (Bydgoszcz–Toruń))"
 },
 {
  "a": "Elana Toruń",
  "b": "ŁKS Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Elana Toruń – ŁKS Łódź"
 },
 {
  "a": "Energetyk Gryfino",
  "b": "Flota Świnoujście",
  "typ": "kosa",
  "nazwa": "Kosa Energetyk Gryfino – Flota Świnoujście"
 },
 {
  "a": "Energetyk Gryfino",
  "b": "Gwardia Koszalin",
  "typ": "kosa",
  "nazwa": "Kosa Energetyk Gryfino – Gwardia Koszalin"
 },
 {
  "a": "Flota Świnoujście",
  "b": "Gryf Wejherowo",
  "typ": "kosa",
  "nazwa": "Kosa Flota Świnoujście – Gryf Wejherowo"
 },
 {
  "a": "Flota Świnoujście",
  "b": "Gwardia Koszalin",
  "typ": "kosa",
  "nazwa": "Kosa Flota Świnoujście – Gwardia Koszalin"
 },
 {
  "a": "Flota Świnoujście",
  "b": "Kotwica Kołobrzeg",
  "typ": "kosa",
  "nazwa": "Kosa Flota Świnoujście – Kotwica Kołobrzeg"
 },
 {
  "a": "Flota Świnoujście",
  "b": "Odra Chojna",
  "typ": "kosa",
  "nazwa": "Kosa Flota Świnoujście – Odra Chojna"
 },
 {
  "a": "GKS Katowice",
  "b": "GKS Tychy",
  "typ": "kosa",
  "nazwa": "Kosa GKS Katowice – GKS Tychy (Derby Śląska)"
 },
 {
  "a": "GKS Katowice",
  "b": "Legia Warszawa",
  "typ": "kosa",
  "nazwa": "Kosa GKS Katowice – Legia Warszawa"
 },
 {
  "a": "GKS Katowice",
  "b": "Odra Opole",
  "typ": "kosa",
  "nazwa": "Kosa GKS Katowice – Odra Opole"
 },
 {
  "a": "GKS Katowice",
  "b": "Piast Gliwice",
  "typ": "kosa",
  "nazwa": "Kosa GKS Katowice – Piast Gliwice (Derby Śląska)"
 },
 {
  "a": "GKS Katowice",
  "b": "Polonia Bytom",
  "typ": "kosa",
  "nazwa": "Kosa GKS Katowice – Polonia Bytom (Derby Śląska)"
 },
 {
  "a": "GKS Katowice",
  "b": "Ruch Chorzów",
  "typ": "kosa",
  "nazwa": "Kosa GKS Katowice – Ruch Chorzów (Derby Śląska)"
 },
 {
  "a": "GKS Katowice",
  "b": "Widzew Łódź",
  "typ": "kosa",
  "nazwa": "Kosa GKS Katowice – Widzew Łódź"
 },
 {
  "a": "GKS Tychy",
  "b": "Górnik Zabrze",
  "typ": "kosa",
  "nazwa": "Kosa GKS Tychy – Górnik Zabrze (Derby Śląska)"
 },
 {
  "a": "GKS Tychy",
  "b": "Legia Warszawa",
  "typ": "kosa",
  "nazwa": "Kosa GKS Tychy – Legia Warszawa"
 },
 {
  "a": "GKS Tychy",
  "b": "Radomiak Radom",
  "typ": "kosa",
  "nazwa": "Kosa GKS Tychy – Radomiak Radom"
 },
 {
  "a": "GKS Tychy",
  "b": "Ruch Chorzów",
  "typ": "kosa",
  "nazwa": "Kosa GKS Tychy – Ruch Chorzów (Derby Śląska)"
 },
 {
  "a": "GKS Tychy",
  "b": "Widzew Łódź",
  "typ": "kosa",
  "nazwa": "Kosa GKS Tychy – Widzew Łódź"
 },
 {
  "a": "GKS Tychy",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa GKS Tychy – Wisła Kraków"
 },
 {
  "a": "Glinik Gorlice",
  "b": "Okocimski KS Brzesko",
  "typ": "kosa",
  "nazwa": "Kosa Glinik Gorlice – Okocimski KS Brzesko"
 },
 {
  "a": "Glinik Gorlice",
  "b": "Sandecja Nowy Sącz",
  "typ": "kosa",
  "nazwa": "Kosa Glinik Gorlice – Sandecja Nowy Sącz"
 },
 {
  "a": "Glinik Gorlice",
  "b": "Tarnovia Tarnów",
  "typ": "kosa",
  "nazwa": "Kosa Glinik Gorlice – Tarnovia Tarnów"
 },
 {
  "a": "Goplania Inowrocław",
  "b": "Legia Chełmża",
  "typ": "kosa",
  "nazwa": "Kosa Goplania Inowrocław – Legia Chełmża"
 },
 {
  "a": "Goplania Inowrocław",
  "b": "Polonia Bydgoszcz",
  "typ": "kosa",
  "nazwa": "Kosa Goplania Inowrocław – Polonia Bydgoszcz"
 },
 {
  "a": "Goplania Inowrocław",
  "b": "Sparta Brodnica",
  "typ": "kosa",
  "nazwa": "Kosa Goplania Inowrocław – Sparta Brodnica"
 },
 {
  "a": "Goplania Inowrocław",
  "b": "Unia Gniewkowo",
  "typ": "kosa",
  "nazwa": "Kosa Goplania Inowrocław – Unia Gniewkowo [Goplania Inowrocław podaje kosę; profil Unii Gniewkowo sprzecznie wpisuje ten klub w „Zgody” (prawdopodobny błąd SO)]"
 },
 {
  "a": "Goplania Inowrocław",
  "b": "Unia Wąbrzeźno",
  "typ": "kosa",
  "nazwa": "Kosa Goplania Inowrocław – Unia Wąbrzeźno"
 },
 {
  "a": "Gryf Słupsk",
  "b": "Gryf Wejherowo",
  "typ": "kosa",
  "nazwa": "Kosa Gryf Słupsk – Gryf Wejherowo"
 },
 {
  "a": "Gryf Słupsk",
  "b": "Gwardia Koszalin",
  "typ": "kosa",
  "nazwa": "Kosa Gryf Słupsk – Gwardia Koszalin"
 },
 {
  "a": "Gryf Słupsk",
  "b": "KKS 1925 Kalisz",
  "typ": "kosa",
  "nazwa": "Kosa Gryf Słupsk – KKS 1925 Kalisz"
 },
 {
  "a": "Gryf Słupsk",
  "b": "Pogoń Lębork",
  "typ": "kosa",
  "nazwa": "Kosa Gryf Słupsk – Pogoń Lębork (Derby Pomorza Środkowego)"
 },
 {
  "a": "Gryf Słupsk",
  "b": "Pogoń Szczecin",
  "typ": "kosa",
  "nazwa": "Kosa Gryf Słupsk – Pogoń Szczecin"
 },
 {
  "a": "Gryf Słupsk",
  "b": "Zawisza Bydgoszcz",
  "typ": "kosa",
  "nazwa": "Kosa Gryf Słupsk – Zawisza Bydgoszcz"
 },
 {
  "a": "Gryf Wejherowo",
  "b": "Kotwica Kołobrzeg",
  "typ": "kosa",
  "nazwa": "Kosa Gryf Wejherowo – Kotwica Kołobrzeg"
 },
 {
  "a": "Gryf Wejherowo",
  "b": "Lechia Gdańsk",
  "typ": "kosa",
  "nazwa": "Kosa Gryf Wejherowo – Lechia Gdańsk"
 },
 {
  "a": "Gryf Wejherowo",
  "b": "Pogoń Lębork",
  "typ": "kosa",
  "nazwa": "Kosa Gryf Wejherowo – Pogoń Lębork"
 },
 {
  "a": "Gwardia Koszalin",
  "b": "Kotwica Kołobrzeg",
  "typ": "kosa",
  "nazwa": "Kosa Gwardia Koszalin – Kotwica Kołobrzeg"
 },
 {
  "a": "Gwardia Koszalin",
  "b": "Lechia Gdańsk",
  "typ": "kosa",
  "nazwa": "Kosa Gwardia Koszalin – Lechia Gdańsk"
 },
 {
  "a": "Gwardia Koszalin",
  "b": "Odra Chojna",
  "typ": "kosa",
  "nazwa": "Kosa Gwardia Koszalin – Odra Chojna"
 },
 {
  "a": "Gwardia Koszalin",
  "b": "Pogoń Lębork",
  "typ": "kosa",
  "nazwa": "Kosa Gwardia Koszalin – Pogoń Lębork"
 },
 {
  "a": "Gwardia Koszalin",
  "b": "Pogoń Szczecin",
  "typ": "kosa",
  "nazwa": "Kosa Gwardia Koszalin – Pogoń Szczecin"
 },
 {
  "a": "Gwardia Koszalin",
  "b": "Sokół Karlino",
  "typ": "kosa",
  "nazwa": "Kosa Gwardia Koszalin – Sokół Karlino"
 },
 {
  "a": "Górnik Zabrze",
  "b": "Legia Warszawa",
  "typ": "kosa",
  "nazwa": "Kosa Górnik Zabrze – Legia Warszawa"
 },
 {
  "a": "Górnik Zabrze",
  "b": "Odra Opole",
  "typ": "kosa",
  "nazwa": "Kosa Górnik Zabrze – Odra Opole"
 },
 {
  "a": "Górnik Zabrze",
  "b": "Piast Gliwice",
  "typ": "kosa",
  "nazwa": "Kosa Górnik Zabrze – Piast Gliwice (Derby Śląska)"
 },
 {
  "a": "Górnik Zabrze",
  "b": "Polonia Bytom",
  "typ": "kosa",
  "nazwa": "Kosa Górnik Zabrze – Polonia Bytom (Derby Śląska)"
 },
 {
  "a": "Górnik Zabrze",
  "b": "Raków Częstochowa",
  "typ": "kosa",
  "nazwa": "Kosa Górnik Zabrze – Raków Częstochowa"
 },
 {
  "a": "Górnik Zabrze",
  "b": "Ruch Chorzów",
  "typ": "kosa",
  "nazwa": "Kosa Górnik Zabrze – Ruch Chorzów (Wielkie Derby Śląska)"
 },
 {
  "a": "Górnik Zabrze",
  "b": "Widzew Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Górnik Zabrze – Widzew Łódź"
 },
 {
  "a": "Górnik Zabrze",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Górnik Zabrze – Wisła Kraków"
 },
 {
  "a": "Górnik Łęczna",
  "b": "Podlasie Biała Podlaska",
  "typ": "kosa",
  "nazwa": "Kosa Górnik Łęczna – Podlasie Biała Podlaska"
 },
 {
  "a": "Górnik Łęczna",
  "b": "Pogoń Siedlce",
  "typ": "kosa",
  "nazwa": "Kosa Górnik Łęczna – Pogoń Siedlce"
 },
 {
  "a": "Górnik Łęczna",
  "b": "Stal Stalowa Wola",
  "typ": "kosa",
  "nazwa": "Kosa Górnik Łęczna – Stal Stalowa Wola"
 },
 {
  "a": "Hetman Zamość",
  "b": "Podlasie Biała Podlaska",
  "typ": "kosa",
  "nazwa": "Kosa Hetman Zamość – Podlasie Biała Podlaska"
 },
 {
  "a": "Hetman Zamość",
  "b": "Stal Stalowa Wola",
  "typ": "kosa",
  "nazwa": "Kosa Hetman Zamość – Stal Stalowa Wola"
 },
 {
  "a": "Hutnik Kraków",
  "b": "KSZO Ostrowiec Świętokrzyski",
  "typ": "kosa",
  "nazwa": "Kosa Hutnik Kraków – KSZO Ostrowiec Świętokrzyski"
 },
 {
  "a": "Hutnik Kraków",
  "b": "Korona Kielce",
  "typ": "kosa",
  "nazwa": "Kosa Hutnik Kraków – Korona Kielce [tylko Wikipedia, brak na stadionowioprawcy.net]"
 },
 {
  "a": "Hutnik Kraków",
  "b": "Resovia",
  "typ": "kosa",
  "nazwa": "Kosa Hutnik Kraków – Resovia [tylko Wikipedia, brak na stadionowioprawcy.net]"
 },
 {
  "a": "Hutnik Kraków",
  "b": "Stal Stalowa Wola",
  "typ": "kosa",
  "nazwa": "Kosa Hutnik Kraków – Stal Stalowa Wola"
 },
 {
  "a": "Hutnik Kraków",
  "b": "Unia Tarnów",
  "typ": "kosa",
  "nazwa": "Kosa Hutnik Kraków – Unia Tarnów"
 },
 {
  "a": "Hutnik Kraków",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Hutnik Kraków – Wisła Kraków (Derby Krakowa)"
 },
 {
  "a": "Iskra Białogard",
  "b": "Sokół Karlino",
  "typ": "kosa",
  "nazwa": "Kosa Iskra Białogard – Sokół Karlino"
 },
 {
  "a": "JKS 1909 Jarosław",
  "b": "Stal Mielec",
  "typ": "kosa",
  "nazwa": "Kosa JKS 1909 Jarosław – Stal Mielec"
 },
 {
  "a": "JKS 1909 Jarosław",
  "b": "Stal Rzeszów",
  "typ": "kosa",
  "nazwa": "Kosa JKS 1909 Jarosław – Stal Rzeszów"
 },
 {
  "a": "JKS 1909 Jarosław",
  "b": "Stal Stalowa Wola",
  "typ": "kosa",
  "nazwa": "Kosa JKS 1909 Jarosław – Stal Stalowa Wola"
 },
 {
  "a": "JKS 1909 Jarosław",
  "b": "Wisłoka Dębica",
  "typ": "kosa",
  "nazwa": "Kosa JKS 1909 Jarosław – Wisłoka Dębica"
 },
 {
  "a": "Jagiellonia Białystok",
  "b": "Lechia Gdańsk",
  "typ": "kosa",
  "nazwa": "Kosa Jagiellonia Białystok – Lechia Gdańsk"
 },
 {
  "a": "Jagiellonia Białystok",
  "b": "Legia Warszawa",
  "typ": "kosa",
  "nazwa": "Kosa Jagiellonia Białystok – Legia Warszawa"
 },
 {
  "a": "Jagiellonia Białystok",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Jagiellonia Białystok – Wisła Kraków"
 },
 {
  "a": "KKS 1925 Kalisz",
  "b": "Lech Poznań",
  "typ": "kosa",
  "nazwa": "Kosa KKS 1925 Kalisz – Lech Poznań"
 },
 {
  "a": "KKS 1925 Kalisz",
  "b": "Motor Lublin",
  "typ": "kosa",
  "nazwa": "Kosa KKS 1925 Kalisz – Motor Lublin"
 },
 {
  "a": "KP Starogard Gdański",
  "b": "Kaszubia Kościerzyna",
  "typ": "kosa",
  "nazwa": "Kosa KP Starogard Gdański – Kaszubia Kościerzyna"
 },
 {
  "a": "KP Starogard Gdański",
  "b": "Zawisza Bydgoszcz",
  "typ": "kosa",
  "nazwa": "Kosa KP Starogard Gdański – Zawisza Bydgoszcz"
 },
 {
  "a": "KSZO Ostrowiec Świętokrzyski",
  "b": "Korona Kielce",
  "typ": "kosa",
  "nazwa": "Kosa KSZO Ostrowiec Świętokrzyski – Korona Kielce"
 },
 {
  "a": "KSZO Ostrowiec Świętokrzyski",
  "b": "Naprzód Jędrzejów",
  "typ": "kosa",
  "nazwa": "Kosa KSZO Ostrowiec Świętokrzyski – Naprzód Jędrzejów"
 },
 {
  "a": "KSZO Ostrowiec Świętokrzyski",
  "b": "Radomiak Radom",
  "typ": "kosa",
  "nazwa": "Kosa KSZO Ostrowiec Świętokrzyski – Radomiak Radom"
 },
 {
  "a": "KSZO Ostrowiec Świętokrzyski",
  "b": "Stal Stalowa Wola",
  "typ": "kosa",
  "nazwa": "Kosa KSZO Ostrowiec Świętokrzyski – Stal Stalowa Wola"
 },
 {
  "a": "KSZO Ostrowiec Świętokrzyski",
  "b": "Star Starachowice",
  "typ": "kosa",
  "nazwa": "Kosa KSZO Ostrowiec Świętokrzyski – Star Starachowice"
 },
 {
  "a": "Kaszubia Kościerzyna",
  "b": "Lechia Gdańsk",
  "typ": "kosa",
  "nazwa": "Kosa Kaszubia Kościerzyna – Lechia Gdańsk"
 },
 {
  "a": "Korona Kielce",
  "b": "Legia Warszawa",
  "typ": "kosa",
  "nazwa": "Kosa Korona Kielce – Legia Warszawa"
 },
 {
  "a": "Korona Kielce",
  "b": "Motor Lublin",
  "typ": "kosa",
  "nazwa": "Kosa Korona Kielce – Motor Lublin [tylko Wikipedia, brak na stadionowioprawcy.net]"
 },
 {
  "a": "Korona Kielce",
  "b": "Radomiak Radom",
  "typ": "kosa",
  "nazwa": "Kosa Korona Kielce – Radomiak Radom (Derby regionu świętokrzysko-radomskiego)"
 },
 {
  "a": "Korona Kielce",
  "b": "Stal Stalowa Wola",
  "typ": "kosa",
  "nazwa": "Kosa Korona Kielce – Stal Stalowa Wola"
 },
 {
  "a": "Korona Kielce",
  "b": "Star Starachowice",
  "typ": "kosa",
  "nazwa": "Kosa Korona Kielce – Star Starachowice"
 },
 {
  "a": "Korona Kielce",
  "b": "Widzew Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Korona Kielce – Widzew Łódź"
 },
 {
  "a": "Korona Kielce",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Korona Kielce – Wisła Kraków"
 },
 {
  "a": "Kujawiak Kowal",
  "b": "Legia Chełmża",
  "typ": "kosa",
  "nazwa": "Kosa Kujawiak Kowal – Legia Chełmża"
 },
 {
  "a": "Kujawiak Kowal",
  "b": "Polonia Bydgoszcz",
  "typ": "kosa",
  "nazwa": "Kosa Kujawiak Kowal – Polonia Bydgoszcz"
 },
 {
  "a": "Kujawiak Kowal",
  "b": "Sparta Brodnica",
  "typ": "kosa",
  "nazwa": "Kosa Kujawiak Kowal – Sparta Brodnica"
 },
 {
  "a": "Kujawiak Kowal",
  "b": "Unia Gniewkowo",
  "typ": "kosa",
  "nazwa": "Kosa Kujawiak Kowal – Unia Gniewkowo [Kujawiak Kowal podaje kosę; profil Unii Gniewkowo sprzecznie wpisuje ten klub w „Zgody” (prawdopodobny błąd SO)]"
 },
 {
  "a": "Kujawiak Kowal",
  "b": "Unia Wąbrzeźno",
  "typ": "kosa",
  "nazwa": "Kosa Kujawiak Kowal – Unia Wąbrzeźno"
 },
 {
  "a": "Kujawiak Kowal",
  "b": "Wisła Dobrzyń nad Wisłą",
  "typ": "kosa",
  "nazwa": "Kosa Kujawiak Kowal – Wisła Dobrzyń nad Wisłą"
 },
 {
  "a": "Lech Poznań",
  "b": "Lechia Gdańsk",
  "typ": "kosa",
  "nazwa": "Kosa Lech Poznań – Lechia Gdańsk"
 },
 {
  "a": "Lech Poznań",
  "b": "Legia Warszawa",
  "typ": "kosa",
  "nazwa": "Kosa Lech Poznań – Legia Warszawa (Hit Ekstraklasy)"
 },
 {
  "a": "Lech Poznań",
  "b": "Pogoń Szczecin",
  "typ": "kosa",
  "nazwa": "Kosa Lech Poznań – Pogoń Szczecin"
 },
 {
  "a": "Lech Poznań",
  "b": "Ruch Chorzów",
  "typ": "kosa",
  "nazwa": "Kosa Lech Poznań – Ruch Chorzów"
 },
 {
  "a": "Lech Poznań",
  "b": "Widzew Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Lech Poznań – Widzew Łódź"
 },
 {
  "a": "Lech Poznań",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Lech Poznań – Wisła Kraków"
 },
 {
  "a": "Lech Poznań",
  "b": "Śląsk Wrocław",
  "typ": "kosa",
  "nazwa": "Kosa Lech Poznań – Śląsk Wrocław"
 },
 {
  "a": "Lechia Gdańsk",
  "b": "Legia Warszawa",
  "typ": "kosa",
  "nazwa": "Kosa Lechia Gdańsk – Legia Warszawa"
 },
 {
  "a": "Lechia Gdańsk",
  "b": "Pogoń Szczecin",
  "typ": "kosa",
  "nazwa": "Kosa Lechia Gdańsk – Pogoń Szczecin (Derby Pomorza)"
 },
 {
  "a": "Lechia Gdańsk",
  "b": "Ruch Chorzów",
  "typ": "kosa",
  "nazwa": "Kosa Lechia Gdańsk – Ruch Chorzów"
 },
 {
  "a": "Lechia Gdańsk",
  "b": "Widzew Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Lechia Gdańsk – Widzew Łódź"
 },
 {
  "a": "Lechia Gdańsk",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Lechia Gdańsk – Wisła Kraków"
 },
 {
  "a": "Lechia Gdańsk",
  "b": "Zagłębie Lubin",
  "typ": "kosa",
  "nazwa": "Kosa Lechia Gdańsk – Zagłębie Lubin"
 },
 {
  "a": "Lechia Gdańsk",
  "b": "Zawisza Bydgoszcz",
  "typ": "kosa",
  "nazwa": "Kosa Lechia Gdańsk – Zawisza Bydgoszcz"
 },
 {
  "a": "Legia Chełmża",
  "b": "Olimpia Grudziądz",
  "typ": "kosa",
  "nazwa": "Kosa Legia Chełmża – Olimpia Grudziądz"
 },
 {
  "a": "Legia Chełmża",
  "b": "Unia Gniewkowo",
  "typ": "kosa",
  "nazwa": "Kosa Legia Chełmża – Unia Gniewkowo [Legia Chełmża podaje kosę; profil Unii Gniewkowo sprzecznie wpisuje ten klub w „Zgody” (prawdopodobny błąd SO)]"
 },
 {
  "a": "Legia Chełmża",
  "b": "Unia Wąbrzeźno",
  "typ": "kosa",
  "nazwa": "Kosa Legia Chełmża – Unia Wąbrzeźno"
 },
 {
  "a": "Legia Chełmża",
  "b": "Włocłavia Włocławek",
  "typ": "kosa",
  "nazwa": "Kosa Legia Chełmża – Włocłavia Włocławek"
 },
 {
  "a": "Legia Chełmża",
  "b": "Zawisza Bydgoszcz",
  "typ": "kosa",
  "nazwa": "Kosa Legia Chełmża – Zawisza Bydgoszcz"
 },
 {
  "a": "Legia Warszawa",
  "b": "Polonia Warszawa",
  "typ": "kosa",
  "nazwa": "Kosa Legia Warszawa – Polonia Warszawa (Derby Warszawy)"
 },
 {
  "a": "Legia Warszawa",
  "b": "Ruch Chorzów",
  "typ": "kosa",
  "nazwa": "Kosa Legia Warszawa – Ruch Chorzów"
 },
 {
  "a": "Legia Warszawa",
  "b": "Sandecja Nowy Sącz",
  "typ": "kosa",
  "nazwa": "Kosa Legia Warszawa – Sandecja Nowy Sącz"
 },
 {
  "a": "Legia Warszawa",
  "b": "Widzew Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Legia Warszawa – Widzew Łódź"
 },
 {
  "a": "Legia Warszawa",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Legia Warszawa – Wisła Kraków"
 },
 {
  "a": "Legia Warszawa",
  "b": "Wisła Płock",
  "typ": "kosa",
  "nazwa": "Kosa Legia Warszawa – Wisła Płock"
 },
 {
  "a": "Legia Warszawa",
  "b": "Zagłębie Lubin",
  "typ": "kosa",
  "nazwa": "Kosa Legia Warszawa – Zagłębie Lubin"
 },
 {
  "a": "Legia Warszawa",
  "b": "Zawisza Bydgoszcz",
  "typ": "kosa",
  "nazwa": "Kosa Legia Warszawa – Zawisza Bydgoszcz"
 },
 {
  "a": "Legia Warszawa",
  "b": "ŁKS Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Legia Warszawa – ŁKS Łódź"
 },
 {
  "a": "Legia Warszawa",
  "b": "Śląsk Wrocław",
  "typ": "kosa",
  "nazwa": "Kosa Legia Warszawa – Śląsk Wrocław"
 },
 {
  "a": "Miedź Legnica",
  "b": "Odra Opole",
  "typ": "kosa",
  "nazwa": "Kosa Miedź Legnica – Odra Opole"
 },
 {
  "a": "Miedź Legnica",
  "b": "Ruch Chorzów",
  "typ": "kosa",
  "nazwa": "Kosa Miedź Legnica – Ruch Chorzów"
 },
 {
  "a": "Miedź Legnica",
  "b": "Unia Tarnów",
  "typ": "kosa",
  "nazwa": "Kosa Miedź Legnica – Unia Tarnów"
 },
 {
  "a": "Miedź Legnica",
  "b": "Widzew Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Miedź Legnica – Widzew Łódź"
 },
 {
  "a": "Miedź Legnica",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Miedź Legnica – Wisła Kraków"
 },
 {
  "a": "Miedź Legnica",
  "b": "Zagłębie Lubin",
  "typ": "kosa",
  "nazwa": "Kosa Miedź Legnica – Zagłębie Lubin (Derby Dolnego Śląska)"
 },
 {
  "a": "Motor Lublin",
  "b": "Podlasie Biała Podlaska",
  "typ": "kosa",
  "nazwa": "Kosa Motor Lublin – Podlasie Biała Podlaska"
 },
 {
  "a": "Motor Lublin",
  "b": "Pogoń Siedlce",
  "typ": "kosa",
  "nazwa": "Kosa Motor Lublin – Pogoń Siedlce"
 },
 {
  "a": "Motor Lublin",
  "b": "Radomiak Radom",
  "typ": "kosa",
  "nazwa": "Kosa Motor Lublin – Radomiak Radom"
 },
 {
  "a": "Motor Lublin",
  "b": "Ruch Chorzów",
  "typ": "kosa",
  "nazwa": "Kosa Motor Lublin – Ruch Chorzów"
 },
 {
  "a": "Motor Lublin",
  "b": "Stal Rzeszów",
  "typ": "kosa",
  "nazwa": "Kosa Motor Lublin – Stal Rzeszów"
 },
 {
  "a": "Motor Lublin",
  "b": "Stal Stalowa Wola",
  "typ": "kosa",
  "nazwa": "Kosa Motor Lublin – Stal Stalowa Wola"
 },
 {
  "a": "Motor Lublin",
  "b": "Widzew Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Motor Lublin – Widzew Łódź"
 },
 {
  "a": "Motor Lublin",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Motor Lublin – Wisła Kraków"
 },
 {
  "a": "Naprzód Jędrzejów",
  "b": "Star Starachowice",
  "typ": "kosa",
  "nazwa": "Kosa Naprzód Jędrzejów – Star Starachowice"
 },
 {
  "a": "Odra Chojna",
  "b": "Olimp Złocieniec",
  "typ": "kosa",
  "nazwa": "Kosa Odra Chojna – Olimp Złocieniec"
 },
 {
  "a": "Odra Opole",
  "b": "Raków Częstochowa",
  "typ": "kosa",
  "nazwa": "Kosa Odra Opole – Raków Częstochowa"
 },
 {
  "a": "Odra Opole",
  "b": "Śląsk Wrocław",
  "typ": "kosa",
  "nazwa": "Kosa Odra Opole – Śląsk Wrocław"
 },
 {
  "a": "Okocimski KS Brzesko",
  "b": "Podhale Nowy Targ",
  "typ": "kosa",
  "nazwa": "Kosa Okocimski KS Brzesko – Podhale Nowy Targ"
 },
 {
  "a": "Okocimski KS Brzesko",
  "b": "Sandecja Nowy Sącz",
  "typ": "kosa",
  "nazwa": "Kosa Okocimski KS Brzesko – Sandecja Nowy Sącz"
 },
 {
  "a": "Okocimski KS Brzesko",
  "b": "Tarnovia Tarnów",
  "typ": "kosa",
  "nazwa": "Kosa Okocimski KS Brzesko – Tarnovia Tarnów"
 },
 {
  "a": "Olimpia Grudziądz",
  "b": "Rodło Kwidzyn",
  "typ": "kosa",
  "nazwa": "Kosa Olimpia Grudziądz – Rodło Kwidzyn"
 },
 {
  "a": "Olimpia Grudziądz",
  "b": "Sparta Brodnica",
  "typ": "kosa",
  "nazwa": "Kosa Olimpia Grudziądz – Sparta Brodnica"
 },
 {
  "a": "Olimpia Grudziądz",
  "b": "Unia Skierniewice",
  "typ": "kosa",
  "nazwa": "Kosa Olimpia Grudziądz – Unia Skierniewice"
 },
 {
  "a": "Olimpia Grudziądz",
  "b": "Unia Wąbrzeźno",
  "typ": "kosa",
  "nazwa": "Kosa Olimpia Grudziądz – Unia Wąbrzeźno"
 },
 {
  "a": "Olimpia Grudziądz",
  "b": "Włocłavia Włocławek",
  "typ": "kosa",
  "nazwa": "Kosa Olimpia Grudziądz – Włocłavia Włocławek"
 },
 {
  "a": "Piast Gliwice",
  "b": "Polonia Bytom",
  "typ": "kosa",
  "nazwa": "Kosa Piast Gliwice – Polonia Bytom (Derby Śląska)"
 },
 {
  "a": "Piast Gliwice",
  "b": "Raków Częstochowa",
  "typ": "kosa",
  "nazwa": "Kosa Piast Gliwice – Raków Częstochowa"
 },
 {
  "a": "Podbeskidzie Bielsko-Biała",
  "b": "Znicz Pruszków",
  "typ": "kosa",
  "nazwa": "Kosa Podbeskidzie Bielsko-Biała – Znicz Pruszków"
 },
 {
  "a": "Podhale Nowy Targ",
  "b": "Sandecja Nowy Sącz",
  "typ": "kosa",
  "nazwa": "Kosa Podhale Nowy Targ – Sandecja Nowy Sącz"
 },
 {
  "a": "Podhale Nowy Targ",
  "b": "Tarnovia Tarnów",
  "typ": "kosa",
  "nazwa": "Kosa Podhale Nowy Targ – Tarnovia Tarnów"
 },
 {
  "a": "Podhale Nowy Targ",
  "b": "Unia Oświęcim",
  "typ": "kosa",
  "nazwa": "Kosa Podhale Nowy Targ – Unia Oświęcim"
 },
 {
  "a": "Podlasie Biała Podlaska",
  "b": "Siarka Tarnobrzeg",
  "typ": "kosa",
  "nazwa": "Kosa Podlasie Biała Podlaska – Siarka Tarnobrzeg"
 },
 {
  "a": "Pogoń Grodzisk Mazowiecki",
  "b": "Polonia Warszawa",
  "typ": "kosa",
  "nazwa": "Kosa Pogoń Grodzisk Mazowiecki – Polonia Warszawa"
 },
 {
  "a": "Pogoń Grodzisk Mazowiecki",
  "b": "Widzew Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Pogoń Grodzisk Mazowiecki – Widzew Łódź"
 },
 {
  "a": "Pogoń Prabuty",
  "b": "Rodło Kwidzyn",
  "typ": "kosa",
  "nazwa": "Kosa Pogoń Prabuty – Rodło Kwidzyn"
 },
 {
  "a": "Pogoń Siedlce",
  "b": "Polonia Warszawa",
  "typ": "kosa",
  "nazwa": "Kosa Pogoń Siedlce – Polonia Warszawa"
 },
 {
  "a": "Polonia Bydgoszcz",
  "b": "Widzew Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Polonia Bydgoszcz – Widzew Łódź"
 },
 {
  "a": "Polonia Bydgoszcz",
  "b": "Włocłavia Włocławek",
  "typ": "kosa",
  "nazwa": "Kosa Polonia Bydgoszcz – Włocłavia Włocławek"
 },
 {
  "a": "Polonia Bydgoszcz",
  "b": "Zawisza Bydgoszcz",
  "typ": "kosa",
  "nazwa": "Kosa Polonia Bydgoszcz – Zawisza Bydgoszcz (Derby Bydgoszczy)"
 },
 {
  "a": "Polonia Bydgoszcz",
  "b": "ŁKS Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Polonia Bydgoszcz – ŁKS Łódź"
 },
 {
  "a": "Polonia Bytom",
  "b": "Ruch Chorzów",
  "typ": "kosa",
  "nazwa": "Kosa Polonia Bytom – Ruch Chorzów (Derby Śląska) [tylko Wikipedia, brak na stadionowioprawcy.net]"
 },
 {
  "a": "Polonia Warszawa",
  "b": "Radomiak Radom",
  "typ": "kosa",
  "nazwa": "Kosa Polonia Warszawa – Radomiak Radom"
 },
 {
  "a": "Polonia Warszawa",
  "b": "Wisła Płock",
  "typ": "kosa",
  "nazwa": "Kosa Polonia Warszawa – Wisła Płock"
 },
 {
  "a": "Polonia Warszawa",
  "b": "Znicz Pruszków",
  "typ": "kosa",
  "nazwa": "Kosa Polonia Warszawa – Znicz Pruszków"
 },
 {
  "a": "Pomezania Malbork",
  "b": "Rodło Kwidzyn",
  "typ": "kosa",
  "nazwa": "Kosa Pomezania Malbork – Rodło Kwidzyn"
 },
 {
  "a": "Radomiak Radom",
  "b": "Resovia",
  "typ": "kosa",
  "nazwa": "Kosa Radomiak Radom – Resovia"
 },
 {
  "a": "Raków Częstochowa",
  "b": "Ruch Chorzów",
  "typ": "kosa",
  "nazwa": "Kosa Raków Częstochowa – Ruch Chorzów"
 },
 {
  "a": "Raków Częstochowa",
  "b": "Widzew Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Raków Częstochowa – Widzew Łódź"
 },
 {
  "a": "Raków Częstochowa",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Raków Częstochowa – Wisła Kraków"
 },
 {
  "a": "Resovia",
  "b": "Ruch Chorzów",
  "typ": "kosa",
  "nazwa": "Kosa Resovia – Ruch Chorzów"
 },
 {
  "a": "Resovia",
  "b": "Stal Rzeszów",
  "typ": "kosa",
  "nazwa": "Kosa Resovia – Stal Rzeszów (Derby Rzeszowa)"
 },
 {
  "a": "Resovia",
  "b": "Stal Stalowa Wola",
  "typ": "kosa",
  "nazwa": "Kosa Resovia – Stal Stalowa Wola (Derby Podkarpacia)"
 },
 {
  "a": "Resovia",
  "b": "Widzew Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Resovia – Widzew Łódź"
 },
 {
  "a": "Ruch Chorzów",
  "b": "Włocłavia Włocławek",
  "typ": "kosa",
  "nazwa": "Kosa Ruch Chorzów – Włocłavia Włocławek"
 },
 {
  "a": "Ruch Chorzów",
  "b": "Zagłębie Lubin",
  "typ": "kosa",
  "nazwa": "Kosa Ruch Chorzów – Zagłębie Lubin"
 },
 {
  "a": "Ruch Chorzów",
  "b": "Zawisza Bydgoszcz",
  "typ": "kosa",
  "nazwa": "Kosa Ruch Chorzów – Zawisza Bydgoszcz"
 },
 {
  "a": "Ruch Chorzów",
  "b": "ŁKS Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Ruch Chorzów – ŁKS Łódź"
 },
 {
  "a": "Ruch Chorzów",
  "b": "Śląsk Wrocław",
  "typ": "kosa",
  "nazwa": "Kosa Ruch Chorzów – Śląsk Wrocław"
 },
 {
  "a": "Sandecja Nowy Sącz",
  "b": "Unia Tarnów",
  "typ": "kosa",
  "nazwa": "Kosa Sandecja Nowy Sącz – Unia Tarnów"
 },
 {
  "a": "Sandecja Nowy Sącz",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Sandecja Nowy Sącz – Wisła Kraków"
 },
 {
  "a": "Sandecja Nowy Sącz",
  "b": "Wisłoka Dębica",
  "typ": "kosa",
  "nazwa": "Kosa Sandecja Nowy Sącz – Wisłoka Dębica"
 },
 {
  "a": "Siarka Tarnobrzeg",
  "b": "Stal Mielec",
  "typ": "kosa",
  "nazwa": "Kosa Siarka Tarnobrzeg – Stal Mielec"
 },
 {
  "a": "Siarka Tarnobrzeg",
  "b": "Stal Rzeszów",
  "typ": "kosa",
  "nazwa": "Kosa Siarka Tarnobrzeg – Stal Rzeszów"
 },
 {
  "a": "Siarka Tarnobrzeg",
  "b": "Stal Stalowa Wola",
  "typ": "kosa",
  "nazwa": "Kosa Siarka Tarnobrzeg – Stal Stalowa Wola"
 },
 {
  "a": "Sparta Brodnica",
  "b": "Unia Wąbrzeźno",
  "typ": "kosa",
  "nazwa": "Kosa Sparta Brodnica – Unia Wąbrzeźno"
 },
 {
  "a": "Sparta Brodnica",
  "b": "Włocłavia Włocławek",
  "typ": "kosa",
  "nazwa": "Kosa Sparta Brodnica – Włocłavia Włocławek"
 },
 {
  "a": "Stal Mielec",
  "b": "Stal Rzeszów",
  "typ": "kosa",
  "nazwa": "Kosa Stal Mielec – Stal Rzeszów (Derby Podkarpacia)"
 },
 {
  "a": "Stal Mielec",
  "b": "Stal Stalowa Wola",
  "typ": "kosa",
  "nazwa": "Kosa Stal Mielec – Stal Stalowa Wola (Derby Podkarpacia)"
 },
 {
  "a": "Stal Mielec",
  "b": "Wisłoka Dębica",
  "typ": "kosa",
  "nazwa": "Kosa Stal Mielec – Wisłoka Dębica"
 },
 {
  "a": "Stal Rzeszów",
  "b": "Wisłoka Dębica",
  "typ": "kosa",
  "nazwa": "Kosa Stal Rzeszów – Wisłoka Dębica"
 },
 {
  "a": "Stal Rzeszów",
  "b": "ŁKS Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Stal Rzeszów – ŁKS Łódź"
 },
 {
  "a": "Stal Stalowa Wola",
  "b": "Wisłoka Dębica",
  "typ": "kosa",
  "nazwa": "Kosa Stal Stalowa Wola – Wisłoka Dębica"
 },
 {
  "a": "Tarnovia Tarnów",
  "b": "Unia Tarnów",
  "typ": "kosa",
  "nazwa": "Kosa Tarnovia Tarnów – Unia Tarnów (Derby Tarnowa)"
 },
 {
  "a": "Tarnovia Tarnów",
  "b": "Wisła Kraków",
  "typ": "kosa",
  "nazwa": "Kosa Tarnovia Tarnów – Wisła Kraków"
 },
 {
  "a": "Unia Skierniewice",
  "b": "ŁKS Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Unia Skierniewice – ŁKS Łódź"
 },
 {
  "a": "Unia Tarnów",
  "b": "Wisłoka Dębica",
  "typ": "kosa",
  "nazwa": "Kosa Unia Tarnów – Wisłoka Dębica"
 },
 {
  "a": "Unia Wąbrzeźno",
  "b": "Zawisza Bydgoszcz",
  "typ": "kosa",
  "nazwa": "Kosa Unia Wąbrzeźno – Zawisza Bydgoszcz"
 },
 {
  "a": "Widzew Łódź",
  "b": "Włocłavia Włocławek",
  "typ": "kosa",
  "nazwa": "Kosa Widzew Łódź – Włocłavia Włocławek"
 },
 {
  "a": "Widzew Łódź",
  "b": "Zagłębie Lubin",
  "typ": "kosa",
  "nazwa": "Kosa Widzew Łódź – Zagłębie Lubin"
 },
 {
  "a": "Widzew Łódź",
  "b": "Zawisza Bydgoszcz",
  "typ": "kosa",
  "nazwa": "Kosa Widzew Łódź – Zawisza Bydgoszcz"
 },
 {
  "a": "Widzew Łódź",
  "b": "ŁKS Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Widzew Łódź – ŁKS Łódź (Derby Łodzi)"
 },
 {
  "a": "Widzew Łódź",
  "b": "Śląsk Wrocław",
  "typ": "kosa",
  "nazwa": "Kosa Widzew Łódź – Śląsk Wrocław"
 },
 {
  "a": "Wisła Kraków",
  "b": "Wisła Płock",
  "typ": "kosa",
  "nazwa": "Kosa Wisła Kraków – Wisła Płock"
 },
 {
  "a": "Wisła Kraków",
  "b": "Włocłavia Włocławek",
  "typ": "kosa",
  "nazwa": "Kosa Wisła Kraków – Włocłavia Włocławek"
 },
 {
  "a": "Wisła Kraków",
  "b": "Zagłębie Lubin",
  "typ": "kosa",
  "nazwa": "Kosa Wisła Kraków – Zagłębie Lubin"
 },
 {
  "a": "Wisła Kraków",
  "b": "Zawisza Bydgoszcz",
  "typ": "kosa",
  "nazwa": "Kosa Wisła Kraków – Zawisza Bydgoszcz"
 },
 {
  "a": "Wisła Kraków",
  "b": "ŁKS Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Wisła Kraków – ŁKS Łódź"
 },
 {
  "a": "Wisła Kraków",
  "b": "Śląsk Wrocław",
  "typ": "kosa",
  "nazwa": "Kosa Wisła Kraków – Śląsk Wrocław"
 },
 {
  "a": "Wisła Płock",
  "b": "Zawisza Bydgoszcz",
  "typ": "kosa",
  "nazwa": "Kosa Wisła Płock – Zawisza Bydgoszcz"
 },
 {
  "a": "Wisła Płock",
  "b": "Znicz Pruszków",
  "typ": "kosa",
  "nazwa": "Kosa Wisła Płock – Znicz Pruszków"
 },
 {
  "a": "Zagłębie Lubin",
  "b": "ŁKS Łódź",
  "typ": "kosa",
  "nazwa": "Kosa Zagłębie Lubin – ŁKS Łódź"
 },
 {
  "a": "Zagłębie Lubin",
  "b": "Śląsk Wrocław",
  "typ": "kosa",
  "nazwa": "Kosa Zagłębie Lubin – Śląsk Wrocław (Derby Dolnego Śląska)"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "Polonia Bydgoszcz",
  "typ": "zgoda"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "Wisła Płock",
  "typ": "zgoda"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "Lechia Gdańsk",
  "typ": "uklad"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "Hutnik Kraków",
  "typ": "uklad"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "ŁKS Łomża",
  "typ": "uklad"
 },
 {
  "a": "Olimpia Elbląg",
  "b": "Legia Warszawa",
  "typ": "zgoda"
 },
 {
  "a": "Olimpia Elbląg",
  "b": "Zagłębie Sosnowiec",
  "typ": "zgoda"
 },
 {
  "a": "Wigry Suwałki",
  "b": "Granica Kętrzyn",
  "typ": "zgoda"
 },
 {
  "a": "MKS Mazur Ełk",
  "b": "Jagiellonia Białystok",
  "typ": "zgoda"
 },
 {
  "a": "MKS Mazur Ełk",
  "b": "Warmia Grajewo",
  "typ": "zgoda"
 },
 {
  "a": "Wigry Suwałki",
  "b": "Jagiellonia Białystok",
  "typ": "kosa"
 },
 {
  "a": "Wigry Suwałki",
  "b": "ŁKS Łomża",
  "typ": "kosa"
 },
 {
  "a": "Wigry Suwałki",
  "b": "Sparta Augustów",
  "typ": "kosa"
 },
 {
  "a": "Wigry Suwałki",
  "b": "MKS Mazur Ełk",
  "typ": "kosa"
 },
 {
  "a": "Olimpia Elbląg",
  "b": "Stomil Olsztyn",
  "typ": "kosa"
 },
 {
  "a": "Olimpia Elbląg",
  "b": "Jeziorak Iława",
  "typ": "kosa"
 },
 {
  "a": "Olimpia Elbląg",
  "b": "Arka Gdynia",
  "typ": "kosa"
 },
 {
  "a": "Wigry Suwałki",
  "b": "Olimpia Grudziądz",
  "typ": "zgoda"
 },
 {
  "a": "ŁKS Łomża",
  "b": "Sparta 1951 Szepietowo",
  "typ": "zgoda"
 },
 {
  "a": "ŁKS Łomża",
  "b": "FK Voždovac Belgrad",
  "typ": "zgoda"
 },
 {
  "a": "Motor Lubawa",
  "b": "Błękitni Orneta",
  "typ": "zgoda"
 },
 {
  "a": "Orzeł Kolno",
  "b": "KS Śniadowo",
  "typ": "zgoda"
 },
 {
  "a": "Mazur Pisz",
  "b": "Mławianka Mława",
  "typ": "zgoda"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "Raków Częstochowa",
  "typ": "uklad"
 },
 {
  "a": "Olimpia Elbląg",
  "b": "Widzew Łódź",
  "typ": "kosa"
 },
 {
  "a": "Olimpia Elbląg",
  "b": "Ruch Chorzów",
  "typ": "kosa"
 },
 {
  "a": "Olimpia Elbląg",
  "b": "Śląsk Wrocław",
  "typ": "kosa"
 },
 {
  "a": "Olimpia Elbląg",
  "b": "Lechia Gdańsk",
  "typ": "kosa"
 },
 {
  "a": "Olimpia Elbląg",
  "b": "Wisła Płock",
  "typ": "kosa"
 },
 {
  "a": "Olimpia Elbląg",
  "b": "Olimpia Grudziądz",
  "typ": "kosa"
 },
 {
  "a": "Olimpia Elbląg",
  "b": "Pomezania Malbork",
  "typ": "kosa"
 },
 {
  "a": "Olimpia Elbląg",
  "b": "ŁKS Łomża",
  "typ": "kosa"
 },
 {
  "a": "Olimpia Elbląg",
  "b": "MKS Mazur Ełk",
  "typ": "kosa"
 },
 {
  "a": "Olimpia Elbląg",
  "b": "Sokół Ostróda",
  "typ": "kosa"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "Legia Warszawa",
  "typ": "kosa"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "Widzew Łódź",
  "typ": "kosa"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "Arka Gdynia",
  "typ": "kosa"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "Zawisza Bydgoszcz",
  "typ": "kosa"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "Jagiellonia Białystok",
  "typ": "kosa"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "Górnik Zabrze",
  "typ": "kosa"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "Olimpia Grudziądz",
  "typ": "kosa"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "Wigry Suwałki",
  "typ": "kosa"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "Granica Kętrzyn",
  "typ": "kosa"
 },
 {
  "a": "Stomil Olsztyn",
  "b": "MKS Mazur Ełk",
  "typ": "kosa"
 },
 {
  "a": "Jagiellonia Białystok",
  "b": "ŁKS Łomża",
  "typ": "kosa"
 },
 {
  "a": "ŁKS Łomża",
  "b": "MKS Mazur Ełk",
  "typ": "kosa"
 },
 {
  "a": "ŁKS Łomża",
  "b": "Warmia Grajewo",
  "typ": "kosa"
 },
 {
  "a": "ŁKS Łomża",
  "b": "Granica Kętrzyn",
  "typ": "kosa"
 },
 {
  "a": "Wigry Suwałki",
  "b": "Warmia Grajewo",
  "typ": "kosa"
 },
 {
  "a": "MKS Mazur Ełk",
  "b": "Sparta Augustów",
  "typ": "kosa"
 },
 {
  "a": "MKS Mazur Ełk",
  "b": "Granica Kętrzyn",
  "typ": "kosa"
 },
 {
  "a": "MKS Mazur Ełk",
  "b": "Sokół Ostróda",
  "typ": "kosa"
 },
 {
  "a": "MKS Mazur Ełk",
  "b": "Mazur Pisz",
  "typ": "kosa"
 },
 {
  "a": "Warmia Grajewo",
  "b": "Granica Kętrzyn",
  "typ": "kosa"
 },
 {
  "a": "Warmia Grajewo",
  "b": "Sparta Augustów",
  "typ": "kosa"
 },
 {
  "a": "Warmia Grajewo",
  "b": "Sparta 1951 Szepietowo",
  "typ": "kosa"
 },
 {
  "a": "Warmia Grajewo",
  "b": "Sokół Ostróda",
  "typ": "kosa"
 },
 {
  "a": "Warmia Grajewo",
  "b": "Mazur Pisz",
  "typ": "kosa"
 },
 {
  "a": "Warmia Grajewo",
  "b": "Orzeł Kolno",
  "typ": "kosa"
 },
 {
  "a": "Sokół Ostróda",
  "b": "Drwęca Nowe Miasto Lubawskie",
  "typ": "kosa"
 },
 {
  "a": "Sokół Ostróda",
  "b": "Motor Lubawa",
  "typ": "kosa"
 },
 {
  "a": "Sokół Ostróda",
  "b": "Granica Kętrzyn",
  "typ": "kosa"
 },
 {
  "a": "Sokół Ostróda",
  "b": "Olimpia Grudziądz",
  "typ": "kosa"
 },
 {
  "a": "Jeziorak Iława",
  "b": "Motor Lubawa",
  "typ": "kosa"
 },
 {
  "a": "Jeziorak Iława",
  "b": "Arka Gdynia",
  "typ": "kosa"
 },
 {
  "a": "Jeziorak Iława",
  "b": "Zatoka Braniewo",
  "typ": "kosa"
 },
 {
  "a": "Jeziorak Iława",
  "b": "Granica Kętrzyn",
  "typ": "kosa"
 },
 {
  "a": "Drwęca Nowe Miasto Lubawskie",
  "b": "Motor Lubawa",
  "typ": "kosa"
 },
 {
  "a": "Drwęca Nowe Miasto Lubawskie",
  "b": "Sparta Brodnica",
  "typ": "kosa"
 },
 {
  "a": "Drwęca Nowe Miasto Lubawskie",
  "b": "Świt Nowy Dwór Mazowiecki",
  "typ": "kosa"
 },
 {
  "a": "Motor Lubawa",
  "b": "Granica Kętrzyn",
  "typ": "kosa"
 },
 {
  "a": "Motor Lubawa",
  "b": "Zatoka Braniewo",
  "typ": "kosa"
 },
 {
  "a": "Motor Lubawa",
  "b": "Czarni Olecko",
  "typ": "kosa"
 },
 {
  "a": "Mazur Pisz",
  "b": "Znicz Biała Piska",
  "typ": "kosa"
 },
 {
  "a": "Mazur Pisz",
  "b": "Orlęta Reszel",
  "typ": "kosa"
 },
 {
  "a": "Orzeł Kolno",
  "b": "Tur Bielsk Podlaski",
  "typ": "kosa"
 },
 {
  "a": "Orzeł Kolno",
  "b": "Olimpia Zambrów",
  "typ": "kosa"
 },
 {
  "a": "Orzeł Kolno",
  "b": "Ruch Wysokie Mazowieckie",
  "typ": "kosa"
 },
 {
  "a": "Orzeł Kolno",
  "b": "Sparta Augustów",
  "typ": "kosa"
 },
 {
  "a": "Granica Kętrzyn",
  "b": "Mazur Ełk",
  "typ": "kosa"
 },
 {
  "a": "Sokół Ostróda",
  "b": "Mazur Ełk",
  "typ": "kosa"
 },
 {
  "a": "Mazur Pisz",
  "b": "Mazur Ełk",
  "typ": "kosa"
 },
 {
  "a": "Warmia Grajewo",
  "b": "Mazur Ełk",
  "typ": "zgoda"
 },
 {
  "a": "Warmia Grajewo",
  "b": "Sparta Szepietowo",
  "typ": "kosa"
 },
 {
  "a": "Mazovia Mińsk Mazowiecki",
  "b": "Pogoń Siedlce",
  "typ": "zgoda"
 },
 {
  "a": "Mazovia Mińsk Mazowiecki",
  "b": "Podlasie Biała Podlaska",
  "typ": "zgoda"
 },
 {
  "a": "Mazovia Mińsk Mazowiecki",
  "b": "Polonia Warszawa",
  "typ": "kosa"
 },
 {
  "a": "Pelikan Łowicz",
  "b": "Unia Skierniewice",
  "typ": "zgoda"
 },
 {
  "a": "Lechia Tomaszów Mazowiecki",
  "b": "Pelikan Łowicz",
  "typ": "zgoda"
 },
 {
  "a": "Lechia Tomaszów Mazowiecki",
  "b": "Unia Skierniewice",
  "typ": "zgoda"
 },
 {
  "a": "Pelikan Łowicz",
  "b": "Świt Nowy Dwór Mazowiecki",
  "typ": "kosa"
 },
 {
  "a": "Unia Skierniewice",
  "b": "Świt Nowy Dwór Mazowiecki",
  "typ": "kosa"
 },
 {
  "a": "Lechia Tomaszów Mazowiecki",
  "b": "Świt Nowy Dwór Mazowiecki",
  "typ": "kosa"
 },
 {
  "a": "Polonia Warszawa",
  "b": "Świt Nowy Dwór Mazowiecki",
  "typ": "kosa"
 },
 {
  "a": "Legia Warszawa",
  "b": "Pelikan Łowicz",
  "typ": "kosa"
 },
 {
  "a": "Pelikan Łowicz",
  "b": "Radomiak Radom",
  "typ": "kosa"
 },
 {
  "a": "Lechia Gdańsk",
  "b": "Polonia Bytom",
  "typ": "kosa"
 },
 {
  "a": "GKS Katowice",
  "b": "Lechia Gdańsk",
  "typ": "kosa"
 },
 {
  "a": "Górnik Zabrze",
  "b": "Lechia Gdańsk",
  "typ": "kosa"
 },
 {
  "a": "Legia Warszawa",
  "b": "Polonia Bytom",
  "typ": "kosa"
 },
 {"a": "Noteć Łabiszyn", "b": "Unia Gniewkowo", "typ": "kosa"},
 {"a": "Zgoda Byczyna", "b": "Szczakowianka Jaworzno", "typ": "zgoda"},
 {"a": "KS Wasilków", "b": "Supraślanka Supraśl", "typ": "kosa"},
 {"a": "KS Wasilków", "b": "Olimpia Zambrów", "typ": "kosa"},
 {"a": "KS Wasilków", "b": "Wissa Szczuczyn", "typ": "kosa"},
 {"a": "Tur Bielsk Podlaski", "b": "ŁKS Łomża", "typ": "kosa"},
 {"a": "Tur Bielsk Podlaski", "b": "Sparta Szepietowo", "typ": "kosa"},
 {"a": "Ruch Wysokie Mazowieckie", "b": "Sparta Szepietowo", "typ": "kosa"},
 {"a": "Ruch Wysokie Mazowieckie", "b": "ŁKS Łomża", "typ": "kosa"},
 {"a": "Wissa Szczuczyn", "b": "Jagiellonia Białystok", "typ": "kosa"},
 {"a": "Wissa Szczuczyn", "b": "Ruch Wysokie Mazowieckie", "typ": "kosa"},
 {"a": "Pogoń Łapy", "b": "ŁKS Łomża", "typ": "kosa"},
 {"a": "Cresovia Siemiatycze", "b": "Tur Bielsk Podlaski", "typ": "kosa"},
 {"a": "Cresovia Siemiatycze", "b": "Husar Nurzec", "typ": "kosa"},
 {"a": "Sparta Augustów", "b": "Jagiellonia Białystok", "typ": "kosa"},
 {"a": "Sparta Augustów", "b": "Sparta Szepietowo", "typ": "kosa"},
 {"a": "Sparta Augustów", "b": "Mazur Ełk", "typ": "kosa"},
 {"a": "Sparta Augustów", "b": "ŁKS Łomża", "typ": "kosa"},
 {"a": "Sparta 1951 Szepietowo", "b": "Ruch Wysokie Mazowieckie", "typ": "kosa"},
 {"a": "Sparta 1951 Szepietowo", "b": "Tur Bielsk Podlaski", "typ": "kosa"},
 {"a": "Sparta 1951 Szepietowo", "b": "Sparta Augustów", "typ": "kosa"},
 {"a": "Sparta 1951 Szepietowo", "b": "Wigry Suwałki", "typ": "kosa"},
 {"a": "Sparta 1951 Szepietowo", "b": "Olimpia Zambrów", "typ": "kosa"},
 {"a": "Sparta 1951 Szepietowo", "b": "Mazur Ełk", "typ": "kosa"},
 {"a": "Sparta 1951 Szepietowo", "b": "Orlęta Czyżew", "typ": "kosa"},
 {"a": "Sparta 1951 Szepietowo", "b": "Granica Kętrzyn", "typ": "kosa"},
 {"a": "Sparta 1951 Szepietowo", "b": "Jagiellonia Białystok", "typ": "kosa"},
 {"a": "Orlęta Czyżew", "b": "Sparta Szepietowo", "typ": "kosa"},
 {"a": "Wisła Dobrzyń nad Wisłą", "b": "Kasztelan Sierpc", "typ": "zgoda"},
 {"a": "Wisła Dobrzyń nad Wisłą", "b": "Tłuchovia Tłuchowo", "typ": "kosa"},
 {"a": "Wisła Dobrzyń nad Wisłą", "b": "Włocłavia Włocławek", "typ": "kosa"},
 {"a": "Wisła Dobrzyń nad Wisłą", "b": "Ziemowit Osięciny", "typ": "kosa"},
 {"a": "Pogoń Mogilno", "b": "Pałuczanka Żnin", "typ": "kosa"},
 {"a": "Pogoń Mogilno", "b": "Notecianka Pakość", "typ": "kosa"},
 {"a": "Pogoń Mogilno", "b": "Legia Chełmża", "typ": "kosa"},
 {"a": "Pogoń Mogilno", "b": "Elana Toruń", "typ": "kosa"},
 {"a": "Pogoń Mogilno", "b": "Chełminianka Chełmno", "typ": "kosa"},
 {"a": "Pogoń Mogilno", "b": "Unia Wąbrzeźno", "typ": "kosa"},
 {"a": "Pogoń Mogilno", "b": "Unia Gniewkowo", "typ": "kosa"},
 {"a": "Pogoń Mogilno", "b": "Polonia Bydgoszcz", "typ": "kosa"},
 {"a": "Pogoń Mogilno", "b": "Cuiavia Inowrocław", "typ": "kosa"},
 {"a": "Lech Rypin", "b": "Mień Lipno", "typ": "kosa"},
 {"a": "Lech Rypin", "b": "Sparta Brodnica", "typ": "kosa"},
 {"a": "Lech Rypin", "b": "Gopło Kruszwica", "typ": "kosa"},
 {"a": "Chełminianka Chełmno", "b": "Wda Świecie", "typ": "kosa"},
 {"a": "Chełminianka Chełmno", "b": "Goplania Inowrocław", "typ": "kosa"},
 {"a": "Chełminianka Chełmno", "b": "Pałuczanka Żnin", "typ": "kosa"},
 {"a": "Chełminianka Chełmno", "b": "Gopło Kruszwica", "typ": "kosa"},
 {"a": "Chełminianka Chełmno", "b": "Elana Toruń", "typ": "kosa"},
 {"a": "Chełminianka Chełmno", "b": "Polonia Bydgoszcz", "typ": "kosa"},
 {"a": "Victoria Koronowo", "b": "Elana Toruń", "typ": "kosa"},
 {"a": "Victoria Koronowo", "b": "Gwiazda Bydgoszcz", "typ": "kosa"},
 {"a": "Victoria Koronowo", "b": "Notecianka Pakość", "typ": "kosa"},
 {"a": "Victoria Koronowo", "b": "Wda Świecie", "typ": "kosa"},
 {"a": "Victoria Koronowo", "b": "Legia Chełmża", "typ": "kosa"},
 {"a": "Victoria Koronowo", "b": "Start Radziejów", "typ": "kosa"},
 {"a": "Victoria Koronowo", "b": "Pałuczanka Żnin", "typ": "kosa"},
 {"a": "Victoria Koronowo", "b": "Górnik Konin", "typ": "kosa"},
 {"a": "Wisła Nowe", "b": "Start Warlubie", "typ": "kosa"},
 {"a": "Wisła Nowe", "b": "Zawisza Bydgoszcz", "typ": "kosa"},
 {"a": "Wisła Nowe", "b": "Olimpia Elbląg", "typ": "kosa"},
 {"a": "Wisła Nowe", "b": "Rodło Kwidzyn", "typ": "kosa"},
 {"a": "Wisła Nowe", "b": "Wda Świecie", "typ": "kosa"},
 {"a": "Wisła Nowe", "b": "Gopło Kruszwica", "typ": "kosa"},
 {"a": "Pałuczanka Żnin", "b": "Legia Chełmża", "typ": "kosa"},
 {"a": "Pałuczanka Żnin", "b": "Sparta Brodnica", "typ": "kosa"},
 {"a": "Pałuczanka Żnin", "b": "Lech Rypin", "typ": "kosa"},
 {"a": "Pałuczanka Żnin", "b": "Goplania Inowrocław", "typ": "kosa"},
 {"a": "Pałuczanka Żnin", "b": "Gopło Kruszwica", "typ": "kosa"},
 {"a": "Pałuczanka Żnin", "b": "Dąb Barcin", "typ": "kosa"},
 {"a": "Pałuczanka Żnin", "b": "Szubinianka Szubin", "typ": "kosa"},
 {"a": "Pałuczanka Żnin", "b": "Unia Gniewkowo", "typ": "kosa"},
 {"a": "Gopło Kruszwica", "b": "Start Radziejów", "typ": "kosa"},
 {"a": "Gopło Kruszwica", "b": "Elana Toruń", "typ": "kosa"},
 {"a": "Gopło Kruszwica", "b": "Unia Gniewkowo", "typ": "kosa"},
 {"a": "Gopło Kruszwica", "b": "Unia Wąbrzeźno", "typ": "kosa"},
 {"a": "Gopło Kruszwica", "b": "Legia Chełmża", "typ": "kosa"},
 {"a": "Gopło Kruszwica", "b": "Sparta Brodnica", "typ": "kosa"},
 {"a": "Notecianka Pakość", "b": "Zagłębie Piechcin", "typ": "zgoda"},
 {"a": "Notecianka Pakość", "b": "Dąb Barcin", "typ": "kosa"},
 {"a": "Notecianka Pakość", "b": "Unia Janikowo", "typ": "kosa"},
 {"a": "Notecianka Pakość", "b": "Goplania Inowrocław", "typ": "kosa"},
 {"a": "Notecianka Pakość", "b": "Noteć Inowrocław", "typ": "kosa"},
 {"a": "Notecianka Pakość", "b": "Kujawiak Włocławek", "typ": "kosa"},
 {"a": "Notecianka Pakość", "b": "Sparta Brodnica", "typ": "kosa"},
 {"a": "Notecianka Pakość", "b": "Kujawianka Izbica Kujawska", "typ": "kosa"},
 {"a": "Szubinianka Szubin", "b": "Dąb Barcin", "typ": "zgoda"},
 {"a": "Szubinianka Szubin", "b": "Zagłębie Piechcin", "typ": "kosa"},
 {"a": "Dąb Barcin", "b": "Noteć Łabiszyn", "typ": "kosa"},
 {"a": "Zdrój Ciechocinek", "b": "Jagiellonka Nieszawa", "typ": "kosa"},
 {"a": "Zdrój Ciechocinek", "b": "Start Radziejów", "typ": "kosa"},
 {"a": "Unia Janikowo", "b": "Elana Toruń", "typ": "kosa"},
 {"a": "Unia Janikowo", "b": "Zagłębie Piechcin", "typ": "kosa"},
 {"a": "Unia Janikowo", "b": "Unia Gniewkowo", "typ": "kosa"},
 {"a": "Unia Janikowo", "b": "Unia Wąbrzeźno", "typ": "kosa"},
 {"a": "Unia Janikowo", "b": "KKS Kalisz", "typ": "kosa"},
 {"a": "Unia Janikowo", "b": "Legia Chełmża", "typ": "kosa"},
 {"a": "Unia Janikowo", "b": "Sparta Brodnica", "typ": "kosa"},
 {"a": "Unia Janikowo", "b": "KP Starogard Gdański", "typ": "kosa"},
 {"a": "Unia Janikowo", "b": "Pałuczanka Żnin", "typ": "kosa"},
 {"a": "Noteć Inowrocław", "b": "Astoria Bydgoszcz", "typ": "kosa"},
 {"a": "Noteć Inowrocław", "b": "Cuiavia Inowrocław", "typ": "kosa"},
 {"a": "Noteć Inowrocław", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Noteć Inowrocław", "b": "Kotwica Kołobrzeg", "typ": "kosa"},
 {"a": "Noteć Inowrocław", "b": "Spójnia Stargard", "typ": "kosa"},
 {"a": "Noteć Inowrocław", "b": "Polonia Leszno", "typ": "kosa"},
 {"a": "Cyklon Kończewice", "b": "Mustang Ostaszewo", "typ": "kosa"},
 {"a": "Czarni Nakło nad Notecią", "b": "Goplania Inowrocław", "typ": "zgoda"},
 {"a": "Czarni Nakło nad Notecią", "b": "Sokół Mogilno", "typ": "zgoda"},
 {"a": "Czarni Nakło nad Notecią", "b": "Tor Laskowice Pomorskie", "typ": "zgoda"},
 {"a": "Drwęca Golub-Dobrzyń", "b": "Unia Wąbrzeźno", "typ": "zgoda"},
 {"a": "Łokietek Brześć Kujawski", "b": "Ziemowit Osięciny", "typ": "zgoda"},
 {"a": "Noteć Gębice", "b": "Unia Janikowo", "typ": "kosa"},
 {"a": "Pomorzanin Serock", "b": "Start Pruszcz", "typ": "kosa"},
 {"a": "Pomorzanin Toruń", "b": "Rekord Bielsko-Biała", "typ": "zgoda"},
 {"a": "Start Radziejów", "b": "Ziemowit Osięciny", "typ": "kosa"},
 {"a": "Start Radziejów", "b": "Zjednoczeni Piotrków Kujawski", "typ": "kosa"},
 {"a": "Wzgórze Raciążek", "b": "Cukrownik Chełmica", "typ": "kosa"},
 {"a": "Wzgórze Raciążek", "b": "Jagiellonka Nieszawa", "typ": "kosa"},
 {"a": "Zagłębie Piechcin", "b": "Dąb Barcin", "typ": "kosa"},
 {"a": "Spójnia Świdwin", "b": "MKS Karlino", "typ": "zgoda"},
 {"a": "Spójnia Świdwin", "b": "Iskra Białogard", "typ": "kosa"},
 {"a": "Spójnia Świdwin", "b": "Gwardia Koszalin", "typ": "kosa"},
 {"a": "Spójnia Świdwin", "b": "Gryf Polanów", "typ": "kosa"},
 {"a": "Spójnia Świdwin", "b": "Ikar Krosino", "typ": "kosa"},
 {"a": "Spójnia Świdwin", "b": "Światowid Łobez", "typ": "kosa"},
 {"a": "Darłovia Darłowo", "b": "Gwardia Koszalin", "typ": "kosa"},
 {"a": "Darłovia Darłowo", "b": "Iskra Białogard", "typ": "kosa"},
 {"a": "Darłovia Darłowo", "b": "Sława Sławno", "typ": "kosa"},
 {"a": "Darłovia Darłowo", "b": "Gryf Polanów", "typ": "kosa"},
 {"a": "Pomorzanin Nowogard", "b": "Sparta Gryfice", "typ": "zgoda"},
 {"a": "Gryf Polanów", "b": "Iskra Białogard", "typ": "zgoda"},
 {"a": "Światowid 63 Łobez", "b": "Spójnia Świdwin", "typ": "kosa"},
 {"a": "Światowid 63 Łobez", "b": "Darzbór Szczecinek", "typ": "kosa"},
 {"a": "Orzeł Wałcz", "b": "Wielim Szczecinek", "typ": "kosa"},
 {"a": "Wielim Szczecinek", "b": "Darzbór Szczecinek", "typ": "kosa"},
 {"a": "Olimp Złocieniec", "b": "Pogoń Barlinek", "typ": "kosa"},
 {"a": "Olimp Złocieniec", "b": "Drawa Drawsko Pomorskie", "typ": "kosa"},
 {"a": "Olimp Złocieniec", "b": "Dąb Dębno", "typ": "kosa"},
 {"a": "Olimp Złocieniec", "b": "Energetyk Gryfino", "typ": "kosa"},
 {"a": "Osadnik Myślibórz", "b": "Dąb Dębno", "typ": "kosa"},
 {"a": "Osadnik Myślibórz", "b": "Pogoń Barlinek", "typ": "kosa"},
 {"a": "Osadnik Myślibórz", "b": "Mieszko Mieszkowice", "typ": "kosa"},
 {"a": "Osadnik Myślibórz", "b": "Stal Lipiany", "typ": "kosa"},
 {"a": "Mazur Wydminy", "b": "Pogoń Ryn", "typ": "kosa"},
 {"a": "MKS Ruciane-Nida", "b": "Mazur Pisz", "typ": "kosa"},
 {"a": "Start Kruklanki", "b": "Vęgoria Węgorzewo", "typ": "kosa"},
 {"a": "GKS Ossa Biskupiec", "b": "GKS Wikielec", "typ": "zgoda"},
 {"a": "Syrena Młynary", "b": "Błękitni Orneta", "typ": "zgoda"},
 {"a": "Syrena Młynary", "b": "Wałsza Pieniężno", "typ": "kosa"},
 {"a": "Syrena Młynary", "b": "Zatoka Braniewo", "typ": "kosa"},
 {"a": "GKS Stawiguda", "b": "SKS Gwardia Szczytno", "typ": "zgoda"},
 {"a": "Czarni Olecko", "b": "Rominta Gołdap", "typ": "kosa"},
 {"a": "Iskra Narzym", "b": "Polonia Iłowo", "typ": "kosa"},
 {"a": "Mamry Giżycko", "b": "Granica Kętrzyn", "typ": "kosa"},
 {"a": "Mrągowia Mrągowo", "b": "Granica Kętrzyn", "typ": "kosa"},
 {"a": "Polonia Pasłęk", "b": "Błękitni Orneta", "typ": "kosa"},
 {"a": "Wałsza Pieniężno", "b": "Błękitni Orneta", "typ": "kosa"},
 {"a": "Błękitni Orneta", "b": "Zatoka Braniewo", "typ": "kosa"},
 {"a": "Błękitni Orneta", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "Błękitni Orneta", "b": "DKS Dobre Miasto", "typ": "kosa"},
 {"a": "Błękitni Orneta", "b": "Polonia Lidzbark Warmiński", "typ": "kosa"},
 {"a": "DKS Dobre Miasto", "b": "Olimpia Elbląg", "typ": "kosa"},
 {"a": "DKS Dobre Miasto", "b": "Mazur Ełk", "typ": "kosa"},
 {"a": "DKS Dobre Miasto", "b": "Granica Kętrzyn", "typ": "kosa"},
 {"a": "DKS Dobre Miasto", "b": "Drwęca Nowe Miasto Lubawskie", "typ": "kosa"},
 {"a": "DKS Dobre Miasto", "b": "Arka Gdynia", "typ": "kosa"},
 {"a": "DKS Dobre Miasto", "b": "Zatoka Braniewo", "typ": "kosa"},
 {"a": "Polonia Iłowo", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "Polonia Iłowo", "b": "Mławianka Mława", "typ": "kosa"},
 {"a": "Rominta Gołdap", "b": "Pogoń Banie Mazurskie", "typ": "zgoda"},
 {"a": "Tęcza Biskupiec", "b": "Granica Kętrzyn", "typ": "kosa"},
 {"a": "Unia Susz", "b": "Drwęca Nowe Miasto Lubawskie", "typ": "kosa"},
 {"a": "Unia Susz", "b": "Pogoń Prabuty", "typ": "kosa"},
 {"a": "Zatoka Braniewo", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "Zatoka Braniewo", "b": "Olimpia Elbląg", "typ": "kosa"},
 {"a": "Zatoka Braniewo", "b": "Lechia Gdańsk", "typ": "kosa"},
 {"a": "Znicz Biała Piska", "b": "Wissa Szczuczyn", "typ": "kosa"},
 {"a": "Stolem Gniewino", "b": "Sokół Bożepole Wielkie", "typ": "zgoda"},
 {"a": "Stolem Gniewino", "b": "Bałtyk Gdynia", "typ": "kosa"},
 {"a": "Stolem Gniewino", "b": "Chojniczanka Chojnice", "typ": "kosa"},
 {"a": "Wybrzeże Rewalskie Rewal", "b": "Flota Świnoujście", "typ": "kosa"},
 {"a": "BKS Bochnia", "b": "Hutnik Kraków", "typ": "kosa"},
 {"a": "BKS Bochnia", "b": "Beskid Andrychów", "typ": "kosa"},
 {"a": "BKS Bochnia", "b": "Cracovia", "typ": "kosa"},
 {"a": "BKS Bochnia", "b": "Tarnovia Tarnów", "typ": "kosa"},
 {"a": "Orzeł Dębno", "b": "Jadowniczanka Jadowniki", "typ": "zgoda"},
 {"a": "Orzeł Dębno", "b": "Pagen Gnojnik", "typ": "kosa"},
 {"a": "Orzeł Dębno", "b": "Tarnovia Tarnów", "typ": "kosa"},
 {"a": "Orzeł Dębno", "b": "Polan Żabno", "typ": "kosa"},
 {"a": "Przebój Wolbrom", "b": "KS Olkusz", "typ": "kosa"},
 {"a": "Wisła Szczucin", "b": "Tarnovia Tarnów", "typ": "kosa"},
 {"a": "Wisła Szczucin", "b": "Okocimski Brzesko", "typ": "kosa"},
 {"a": "Wisła Szczucin", "b": "Dąbrovia Dąbrowa Tarnowska", "typ": "kosa"},
 {"a": "Wisła Szczucin", "b": "Tuchovia Tuchów", "typ": "kosa"},
 {"a": "Wisła Szczucin", "b": "Polan Żabno", "typ": "kosa"},
 {"a": "MKS Libiąż", "b": "KS Chełmek", "typ": "zgoda"},
 {"a": "MKS Libiąż", "b": "Fablok Chrzanów", "typ": "kosa"},
 {"a": "MKS Libiąż", "b": "Górnik Brzeszcze", "typ": "kosa"},
 {"a": "MKS Libiąż", "b": "Victoria Jaworzno", "typ": "kosa"},
 {"a": "MKS Libiąż", "b": "Szczakowianka Jaworzno", "typ": "kosa"},
 {"a": "MKS Libiąż", "b": "Unia Oświęcim", "typ": "kosa"},
 {"a": "MKS Libiąż", "b": "KS Olkusz", "typ": "kosa"},
 {"a": "MKS Libiąż", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "MKS Libiąż", "b": "BKS Stal Bielsko-Biała", "typ": "kosa"}, { "a": "Stilon Gorzów Wielkopolski", "b": "Chrobry Głogów", "typ": "zgoda"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Sporting Charleroi", "typ": "zgoda"},
 { "a": "Polmo Kożuchów", "b": "BKS Bolesławiec", "typ": "uklad"},
 { "a": "Polmo Kożuchów", "b": "Chojnowianka Chojnów", "typ": "uklad"},
 { "a": "Polmo Kożuchów", "b": "Stal Chocianów", "typ": "uklad"},
 { "a": "Promień Żary", "b": "Miedź Legnica", "typ": "zgoda"},
 { "a": "Promień Żary", "b": "Stal Jasień", "typ": "uklad"},
 { "a": "Stal Jasień", "b": "Promień Żary", "typ": "uklad"},
 { "a": "Róża Różanki", "b": "Uran Trzebicz", "typ": "zgoda"},
 { "a": "Odra Opole", "b": "FC Sopron", "typ": "zgoda"},
 { "a": "Chemik Kędzierzyn-Koźle", "b": "Raków Częstochowa", "typ": "zgoda"},
 { "a": "Stal Brzeg", "b": "Fortuna Głogówek", "typ": "zgoda"},
 { "a": "Stal Brzeg", "b": "Włókniarz Pabianice", "typ": "zgoda"},
 { "a": "Włókniarz Kietrz", "b": "WTS Odra Wodzisław Śląski", "typ": "zgoda"},
 { "a": "Fortuna Głogówek", "b": "Stal Brzeg", "typ": "zgoda"},
 { "a": "Uran Trzebicz", "b": "Róża Różanki", "typ": "zgoda"},
 { "a": "Stal Chocianów", "b": "Polmo Kożuchów", "typ": "zgoda"},
 { "a": "Chrobry Głogów", "b": "Stilon Gorzów Wielkopolski", "typ": "zgoda"},
 { "a": "Sporting Charleroi", "b": "Stilon Gorzów Wielkopolski", "typ": "zgoda"},
 { "a": "Miedź Legnica", "b": "Promień Żary", "typ": "zgoda"},
 { "a": "WTS Odra Wodzisław Śląski", "b": "Włókniarz Kietrz", "typ": "zgoda"},
 { "a": "BKS Bolesławiec", "b": "Polmo Kożuchów", "typ": "uklad"},
 { "a": "Chojnowianka Chojnów", "b": "Polmo Kożuchów", "typ": "uklad"},
 { "a": "FC Sopron", "b": "Odra Opole", "typ": "zgoda"},
 { "a": "Raków Częstochowa", "b": "Chemik Kędzierzyn-Koźle", "typ": "zgoda"},
 { "a": "Włókniarz Pabianice", "b": "Stal Brzeg", "typ": "zgoda"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Dozamet Nowa Sól", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Dąb Dębno", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Energetyk Gryfino", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Flota Świnoujście", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Gwardia Koszalin", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Górnik Konin", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Karkonosze Jelenia Góra", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Kotwica Kołobrzeg", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Lechia Gdańsk", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Miedź Legnica", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Odra Chojna", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "WTS Odra Wodzisław Śląski", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Pogoń Barlinek", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Pogoń Szczecin", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Pogoń Świebodzin", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Polmo Kożuchów", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Polonia Bytom", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Wisła Kraków", "typ": "kosa"},
 { "a": "Stilon Gorzów Wielkopolski", "b": "Zagłębie Lubin", "typ": "kosa"},
 { "a": "Carina Gubin", "b": "Chrobry Głogów", "typ": "kosa"},
 { "a": "Carina Gubin", "b": "Karkonosze Jelenia Góra", "typ": "kosa"},
 { "a": "Carina Gubin", "b": "Lechia Zielona Góra", "typ": "kosa"},
 { "a": "Celuloza Kostrzyn", "b": "Ilanka Rzepin", "typ": "kosa"},
 { "a": "Czarni Żagań", "b": "Dozamet Nowa Sól", "typ": "kosa"},
 { "a": "Czarni Żagań", "b": "Górnik Wałbrzych", "typ": "kosa"},
 { "a": "Czarni Żagań", "b": "Miedź Legnica", "typ": "kosa"},
 { "a": "Czarni Żagań", "b": "Polmo Kożuchów", "typ": "kosa"},
 { "a": "Czarni Żagań", "b": "Promień Żary", "typ": "kosa"},
 { "a": "Dozamet Nowa Sól", "b": "Chrobry Głogów", "typ": "kosa"},
 { "a": "Dozamet Nowa Sól", "b": "Czarni Żagań", "typ": "kosa"},
 { "a": "Dozamet Nowa Sól", "b": "Karkonosze Jelenia Góra", "typ": "kosa"},
 { "a": "Dozamet Nowa Sól", "b": "Miedź Legnica", "typ": "kosa"},
 { "a": "Dozamet Nowa Sól", "b": "Pogoń Świebodzin", "typ": "kosa"},
 { "a": "Dozamet Nowa Sól", "b": "Promień Żary", "typ": "kosa"},
 { "a": "Dozamet Nowa Sól", "b": "Stal Jasień", "typ": "kosa"},
 { "a": "Dozamet Nowa Sól", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Lechia Zielona Góra", "b": "Carina Gubin", "typ": "kosa"},
 { "a": "Lubniewiczanka Lubniewice", "b": "KS Glisno", "typ": "kosa"},
 { "a": "Lubuszanin Drezdenko", "b": "Łucznik Strzelce Krajeńskie", "typ": "kosa"},
 { "a": "Orzeł Międzyrzecz", "b": "Ilanka Rzepin", "typ": "kosa"},
 { "a": "Pogoń Skwierzyna", "b": "Budowlani Murzynowo", "typ": "kosa"},
 { "a": "Pogoń Skwierzyna", "b": "Warta Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Pogoń Świebodzin", "b": "Dozamet Nowa Sól", "typ": "kosa"},
 { "a": "Pogoń Świebodzin", "b": "Rokita Brzeg Dolny", "typ": "kosa"},
 { "a": "Pogoń Świebodzin", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Polmo Kożuchów", "b": "Czarni Żagań", "typ": "kosa"},
 { "a": "Polmo Kożuchów", "b": "Meblarz Nowe Miasteczko", "typ": "kosa"},
 { "a": "Polmo Kożuchów", "b": "Miedź Legnica", "typ": "kosa"},
 { "a": "Polmo Kożuchów", "b": "Promień Żary", "typ": "kosa"},
 { "a": "Polmo Kożuchów", "b": "Sprotavia Szprotawa", "typ": "kosa"},
 { "a": "Polmo Kożuchów", "b": "Stal Jasień", "typ": "kosa"},
 { "a": "Polmo Kożuchów", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Polonia Słubice", "b": "Ilanka Rzepin", "typ": "kosa"},
 { "a": "Promień Żary", "b": "Chrobry Głogów", "typ": "kosa"},
 { "a": "Promień Żary", "b": "Czarni Żagań", "typ": "kosa"},
 { "a": "Promień Żary", "b": "Dozamet Nowa Sól", "typ": "kosa"},
 { "a": "Promień Żary", "b": "Górnik Wałbrzych", "typ": "kosa"},
 { "a": "Promień Żary", "b": "Polmo Kożuchów", "typ": "kosa"},
 { "a": "Promień Żary", "b": "Polonia Świdnica", "typ": "kosa"},
 { "a": "Promień Żary", "b": "Unia Kunice Żary", "typ": "kosa"},
 { "a": "Promień Żary", "b": "Zagłębie Lubin", "typ": "kosa"},
 { "a": "Stal Jasień", "b": "Dozamet Nowa Sól", "typ": "kosa"},
 { "a": "Stal Jasień", "b": "Polmo Kożuchów", "typ": "kosa"},
 { "a": "Ilanka Rzepin", "b": "Celuloza Kostrzyn", "typ": "kosa"},
 { "a": "Ilanka Rzepin", "b": "Orzeł Międzyrzecz", "typ": "kosa"},
 { "a": "Ilanka Rzepin", "b": "Polonia Słubice", "typ": "kosa"},
 { "a": "Łucznik Strzelce Krajeńskie", "b": "Lubuszanin Drezdenko", "typ": "kosa"},
 { "a": "Łucznik Strzelce Krajeńskie", "b": "Róża Różanki", "typ": "kosa"},
 { "a": "Róża Różanki", "b": "Łucznik Strzelce Krajeńskie", "typ": "kosa"},
 { "a": "Iskra Gorzów Wielkopolski", "b": "PUKS Maksymilian Gorzów", "typ": "kosa"},
 { "a": "Iskra Gorzów Wielkopolski", "b": "Polonia Lipki Wielkie", "typ": "kosa"},
 { "a": "PUKS Maksymilian Gorzów", "b": "Iskra Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Spartak Deszczno", "b": "Piast Karnin", "typ": "kosa"},
 { "a": "Polonia Lipki Wielkie", "b": "Iskra Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Budowlani Murzynowo", "b": "Pogoń Skwierzyna", "typ": "kosa"},
 { "a": "Kasztelania Santok", "b": "Warta Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Warta Gorzów Wielkopolski", "b": "Kasztelania Santok", "typ": "kosa"},
 { "a": "Warta Gorzów Wielkopolski", "b": "Pogoń Skwierzyna", "typ": "kosa"},
 { "a": "Unia Kunice Żary", "b": "Promień Żary", "typ": "kosa"},
 { "a": "Meblarz Nowe Miasteczko", "b": "Odra Bytom Odrzański", "typ": "kosa"},
 { "a": "Meblarz Nowe Miasteczko", "b": "Polmo Kożuchów", "typ": "kosa"},
 { "a": "Sprotavia Szprotawa", "b": "Polmo Kożuchów", "typ": "kosa"},
 { "a": "KS Glisno", "b": "Lubniewiczanka Lubniewice", "typ": "kosa"},
 { "a": "Odra Opole", "b": "BKS Stal Bielsko-Biała", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Chemik Kędzierzyn-Koźle", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Chojniczanka Chojnice", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Chrobry Głogów", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Elana Toruń", "typ": "kosa"},
 { "a": "Odra Opole", "b": "GKS 62 Jastrzębie", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Lechia Gdańsk", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Legia Warszawa", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Motor Lublin", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Piast Gliwice", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Podbeskidzie Bielsko-Biała", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Pogoń Szczecin", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Polonia Nysa", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Polonia Warszawa", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Ruch Chorzów", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Ruch Radzionków", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Ruch Zdzieszowice", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Stal Brzeg", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Stal Stalowa Wola", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Start Namysłów", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Stomil Olsztyn", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Widzew Łódź", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Wisła Kraków", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Włókniarz Kietrz", "typ": "kosa"},
 { "a": "Odra Opole", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 { "a": "Chemik Kędzierzyn-Koźle", "b": "Górnik Zabrze", "typ": "kosa"},
 { "a": "Chemik Kędzierzyn-Koźle", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Chemik Kędzierzyn-Koźle", "b": "Polonia Bytom", "typ": "kosa"},
 { "a": "Chemik Kędzierzyn-Koźle", "b": "ROW Rybnik", "typ": "kosa"},
 { "a": "Chemik Kędzierzyn-Koźle", "b": "Ruch Chorzów", "typ": "kosa"},
 { "a": "MKS Kluczbork", "b": "Ruch Zdzieszowice", "typ": "kosa"},
 { "a": "Polonia Nysa", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Ruch Zdzieszowice", "b": "LZS Leśnica", "typ": "kosa"},
 { "a": "Ruch Zdzieszowice", "b": "MKS Kluczbork", "typ": "kosa"},
 { "a": "Ruch Zdzieszowice", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Stal Brzeg", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Stal Brzeg", "b": "Olimpia Lewin Brzeski", "typ": "kosa"},
 { "a": "Stal Brzeg", "b": "Stal Chocianów", "typ": "kosa"},
 { "a": "Start Namysłów", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Unia Krapkowice", "b": "Unia Tułowice", "typ": "kosa"},
 { "a": "Włókniarz Kietrz", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Włókniarz Kietrz", "b": "Ruch Chorzów", "typ": "kosa"},
 { "a": "Włókniarz Kietrz", "b": "Unia Racibórz", "typ": "kosa"},
 { "a": "Olimpia Lewin Brzeski", "b": "Stal Brzeg", "typ": "kosa"},
 { "a": "Unia Tułowice", "b": "Unia Krapkowice", "typ": "kosa"},
 { "a": "LZS Leśnica", "b": "Ruch Zdzieszowice", "typ": "kosa"},
 { "a": "Piast Karnin", "b": "Spartak Deszczno", "typ": "kosa"},
 { "a": "Odra Bytom Odrzański", "b": "Meblarz Nowe Miasteczko", "typ": "kosa"},
 { "a": "Stal Chocianów", "b": "Stal Brzeg", "typ": "kosa"},
 { "a": "Chrobry Głogów", "b": "Carina Gubin", "typ": "kosa"},
 { "a": "Chrobry Głogów", "b": "Dozamet Nowa Sól", "typ": "kosa"},
 { "a": "Chrobry Głogów", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Chrobry Głogów", "b": "Promień Żary", "typ": "kosa"},
 { "a": "Dąb Dębno", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Energetyk Gryfino", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Flota Świnoujście", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Gwardia Koszalin", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Górnik Konin", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Karkonosze Jelenia Góra", "b": "Carina Gubin", "typ": "kosa"},
 { "a": "Karkonosze Jelenia Góra", "b": "Dozamet Nowa Sól", "typ": "kosa"},
 { "a": "Karkonosze Jelenia Góra", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Kotwica Kołobrzeg", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Lechia Gdańsk", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Lechia Gdańsk", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Miedź Legnica", "b": "Czarni Żagań", "typ": "kosa"},
 { "a": "Miedź Legnica", "b": "Dozamet Nowa Sól", "typ": "kosa"},
 { "a": "Miedź Legnica", "b": "Polmo Kożuchów", "typ": "kosa"},
 { "a": "Miedź Legnica", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Odra Chojna", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "WTS Odra Wodzisław Śląski", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Pogoń Barlinek", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Pogoń Szczecin", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Pogoń Szczecin", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Polonia Bytom", "b": "Chemik Kędzierzyn-Koźle", "typ": "kosa"},
 { "a": "Polonia Bytom", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Wisła Kraków", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Wisła Kraków", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Zagłębie Lubin", "b": "Promień Żary", "typ": "kosa"},
 { "a": "Zagłębie Lubin", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 { "a": "Widzew Łódź", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Górnik Wałbrzych", "b": "Czarni Żagań", "typ": "kosa"},
 { "a": "Górnik Wałbrzych", "b": "Promień Żary", "typ": "kosa"},
 { "a": "Polonia Świdnica", "b": "Promień Żary", "typ": "kosa"},
 { "a": "Ruch Radzionków", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Rokita Brzeg Dolny", "b": "Pogoń Świebodzin", "typ": "kosa"},
 { "a": "BKS Stal Bielsko-Biała", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Chojniczanka Chojnice", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Elana Toruń", "b": "Odra Opole", "typ": "kosa"},
 { "a": "GKS 62 Jastrzębie", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Górnik Zabrze", "b": "Chemik Kędzierzyn-Koźle", "typ": "kosa"},
 { "a": "Legia Warszawa", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Motor Lublin", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Piast Gliwice", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Podbeskidzie Bielsko-Biała", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Polonia Warszawa", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Ruch Chorzów", "b": "Chemik Kędzierzyn-Koźle", "typ": "kosa"},
 { "a": "Ruch Chorzów", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Ruch Chorzów", "b": "Włókniarz Kietrz", "typ": "kosa"},
 { "a": "Stal Stalowa Wola", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Stomil Olsztyn", "b": "Odra Opole", "typ": "kosa"},
 { "a": "Zagłębie Sosnowiec", "b": "Odra Opole", "typ": "kosa"},
 { "a": "ROW Rybnik", "b": "Chemik Kędzierzyn-Koźle", "typ": "kosa"},
 { "a": "Unia Racibórz", "b": "Włókniarz Kietrz", "typ": "kosa"},
 {"a": "Pogoń II Świebodzin", "b": "Dozamet Nowa Sól", "typ": "kosa"},
 {"a": "Pogoń II Świebodzin", "b": "Rokita Brzeg Dolny", "typ": "kosa"},
 {"a": "Pogoń II Świebodzin", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 {"a": "Carina II Gubin", "b": "Chrobry Głogów", "typ": "kosa"},
 {"a": "Carina II Gubin", "b": "Karkonosze Jelenia Góra", "typ": "kosa"},
 {"a": "Carina II Gubin", "b": "Lechia Zielona Góra", "typ": "kosa"},
 {"a": "Czarni II Żagań", "b": "Dozamet Nowa Sól", "typ": "kosa"},
 {"a": "Czarni II Żagań", "b": "Górnik Wałbrzych", "typ": "kosa"},
 {"a": "Czarni II Żagań", "b": "Miedź Legnica", "typ": "kosa"},
 {"a": "Czarni II Żagań", "b": "Polmo Kożuchów", "typ": "kosa"},
 {"a": "Czarni II Żagań", "b": "Promień Żary", "typ": "kosa"},
 {"a": "Korona II Kożuchów", "b": "Czarni Żagań", "typ": "kosa"},
 {"a": "Korona II Kożuchów", "b": "Meblarz Nowe Miasteczko", "typ": "kosa"},
 {"a": "Korona II Kożuchów", "b": "Miedź Legnica", "typ": "kosa"},
 {"a": "Korona II Kożuchów", "b": "Promień Żary", "typ": "kosa"},
 {"a": "Korona II Kożuchów", "b": "Sprotavia Szprotawa", "typ": "kosa"},
 {"a": "Korona II Kożuchów", "b": "Stal Jasień", "typ": "kosa"},
 {"a": "Korona II Kożuchów", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 {"a": "Sprotavia II Szprotawa", "b": "Polmo Kożuchów", "typ": "kosa"},
 {"a": "Celuloza Kostrzyn nad Odrą", "b": "Ilanka Rzepin", "typ": "kosa"},
 {"a": "Lubuszanin Drezdenko", "b": "Łucznik Strzelce", "typ": "kosa"},
 {"a": "Orzeł Międzyrzecz", "b": "Stal Gorzów Wlkp.", "typ": "kosa"},
 {"a": "Czarni Browar Witnica", "b": "Iskra Gorzów Wielkopolski", "typ": "zgoda"},
 {"a": "Maksymilian Gorzów Wielkopolski", "b": "Iskra Gorzów Wielkopolski", "typ": "kosa"},
 {"a": "Lubniewiczanka Lubniewice", "b": "Stal Gorzów Wlkp.", "typ": "kosa"},
 {"a": "Zagłębie Sosnowiec", "b": "Legia Warszawa", "typ": "zgoda"},
 {"a": "Zagłębie Sosnowiec", "b": "GKS Katowice", "typ": "kosa"},
 {"a": "Górnik Polkowice", "b": "Chrobry Głogów", "typ": "kosa"},
 {"a": "ROW 1964 Rybnik", "b": "Wisłoka Dębica", "typ": "zgoda"},
 {"a": "ROW 1964 Rybnik", "b": "GKS 62 Jastrzębie", "typ": "kosa"},
 {"a": "Barycz Sułów", "b": "PKS Wołów", "typ": "zgoda"},
 {"a": "Barycz Sułów", "b": "Polonia Świdnica", "typ": "kosa"},
 {"a": "Karkonosze Jelenia Góra", "b": "Olimpia Kowary", "typ": "zgoda"},
 {"a": "Karkonosze Jelenia Góra", "b": "Górnik Wałbrzych", "typ": "kosa"},
 {"a": "Stilon Gorzów Wielkopolski", "b": "Chrobry Głogów (1985-1995 i od 2012 r.)", "typ": "zgoda"},
 {"a": "Stal II Brzeg", "b": "Fortuna Głogówek", "typ": "zgoda"},
 {"a": "Stal II Brzeg", "b": "Włókniarz Pabianice", "typ": "zgoda"},
 {"a": "Stal II Brzeg", "b": "Olimpia Lewin Brzeski", "typ": "kosa"},
 {"a": "Start II Namysłów", "b": "Odra Opole", "typ": "kosa"},
 {"a": "GLKS Kietrz", "b": "WTS Odra Wodzisław Śląski", "typ": "zgoda"},
 {"a": "GLKS Kietrz", "b": "Odra Opole", "typ": "kosa"},
 {"a": "GLKS Kietrz", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "GLKS Kietrz", "b": "Unia Racibórz", "typ": "kosa"},
 {"a": "Korona Kożuchów", "b": "Promień Żary", "typ": "kosa"},
 {"a": "Korona Kożuchów", "b": "Sprotavia Szprotawa", "typ": "kosa"},
 {"a": "Korona Kożuchów", "b": "Stilon Gorzów Wielkopolski", "typ": "kosa"},
 {"a": "Korona Kożuchów", "b": "Czarni Żagań", "typ": "kosa"},
 {"a": "Korona Kożuchów", "b": "MKS Nowe Miasteczko", "typ": "kosa"},
 {"a": "AP Cassubian Bolszewo", "b": "Stolem Gniewino", "typ": "zgoda"},
 {"a": "AP Cassubian Bolszewo", "b": "Gryf Tczew", "typ": "zgoda"},
 {"a": "AP Cassubian Bolszewo", "b": "Bałtyk Gdynia", "typ": "kosa"},
 {"a": "Brda Rytel", "b": "Chojniczanka Chojnice", "typ": "kosa"},
 {"a": "Czarni Pruszcz Gdański", "b": "Orlęta Reda", "typ": "kosa"},
 {"a": "Gryf Tczew", "b": "Gedania Gdańsk", "typ": "kosa"},
 {"a": "KS Bytów", "b": "Myśliwiec Tuchomie", "typ": "kosa"},
 {"a": "KS Bytów", "b": "Kaszubia Kościerzyna", "typ": "kosa"},
 {"a": "KS Kębłowo", "b": "Wikęd Luzino", "typ": "zgoda"},
 {"a": "MKS Debrzno", "b": "Skotawia Dębnica Kaszubska", "typ": "kosa"},
 {"a": "Myśliwiec Tuchomie", "b": "Start Miastko", "typ": "kosa"},
 {"a": "Myśliwiec Tuchomie", "b": "Chojniczanka Chojnice", "typ": "kosa"},
 {"a": "Orzeł Gołubie", "b": "Radunia Stężyca", "typ": "kosa"},
 {"a": "Orlęta Reda", "b": "Piast Człuchów", "typ": "zgoda"},
 {"a": "Orlęta Reda", "b": "Zatoka Braniewo", "typ": "zgoda"},
 {"a": "Pogoń Prabuty", "b": "Amatorka Mikołajki Pomorskie", "typ": "zgoda"},
 {"a": "Pogoń Prabuty", "b": "Relax Ryjewo", "typ": "kosa"},
 {"a": "Sokół Bożepole Wielkie", "b": "Bałtyk Gdynia", "typ": "kosa"},
 {"a": "Start Miastko", "b": "Piast Człuchów", "typ": "kosa"},
 {"a": "Wietcisa Skarszewy", "b": "Rodło Kwidzyn", "typ": "kosa"},
 {"a": "Wietcisa Skarszewy", "b": "Kaszubia Kościerzyna", "typ": "kosa"},
 {"a": "Wikęd Luzino", "b": "Bałtyk Gdynia", "typ": "kosa"},
 {"a": "Wikęd Luzino", "b": "Lechia Gdańsk", "typ": "kosa"},
 {"a": "Żuławy Nowy Dwór Gdański", "b": "Arka Gdynia", "typ": "kosa"},
 {"a": "Żuławy Nowy Dwór Gdański", "b": "Olimpia Elbląg", "typ": "kosa"},
 {"a": "Czarni Lubanowo", "b": "Grot Gardno", "typ": "zgoda"},
 {"a": "Drawa Drawsko Pomorskie", "b": "Sparta Węgorzyno", "typ": "kosa"},
 {"a": "GKS Kołbacz", "b": "Orzeł Trzcińsko-Zdrój", "typ": "kosa"},
 {"a": "Gryf Polanów", "b": "Olimp Złocieniec", "typ": "zgoda"},
 {"a": "Ina Goleniów", "b": "Gryf Maszewo", "typ": "zgoda"},
 {"a": "Ina Goleniów", "b": "Masovia Maszewo", "typ": "kosa"},
 {"a": "Orzeł Małkocin", "b": "Orzeł Pęzino", "typ": "kosa"},
 {"a": "Orzeł Wałcz", "b": "Olimp Złocieniec", "typ": "zgoda"},
 {"a": "Sowianka Sowno", "b": "Sparta Gryfice", "typ": "zgoda"},
 {"a": "Sowianka Sowno", "b": "Gryf Kamień Pomorski", "typ": "zgoda"},
 {"a": "Sowianka Sowno", "b": "Świt Szczecin", "typ": "zgoda"},
 {"a": "Zieloni Zielin", "b": "Mieszko Mieszkowice", "typ": "kosa"},
 {"a": "Syrena Młynary", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "Wissa Szczuczyn", "b": "ŁKS II Łomża", "typ": "uklad"},
 {"a": "Sparta Brodnica", "b": "Mławianka Mława", "typ": "zgoda"},
 {"a": "AKS 1947 Busko Zdrój", "b": "Korona Kielce", "typ": "kosa"},
 {"a": "AKS 1947 Busko Zdrój", "b": "Naprzód Jędrzejów", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "BKS Stal Bielsko-Biała", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Brda Przechlewo", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Bytovia Bytów", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Chrobry Głogów", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Elana Toruń", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Flota Świnoujście", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "GKS Katowice", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Grom Nowy Staw", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Górnik Zabrze", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Górnik Łęczna", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Hetman Zamość", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "KKS 1925 Kalisz", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "KP Starogard Gdański", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Korona Kielce", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Kotwica Kołobrzeg", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Miedź Legnica", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Moto Jelcz Oława", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Pelikan Łowicz", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Piast Gliwice", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Pogoń Siedlce", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Polonia Warszawa", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Raków Częstochowa", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Rodło Kwidzyn", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Unia Tarnów", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Arka Gdynia", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Avia Świdnik", "b": "Hutnik Kraków", "typ": "kosa"},
 {"a": "Avia Świdnik", "b": "JKS 1909 Jarosław", "typ": "kosa"},
 {"a": "Avia Świdnik", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "Avia Świdnik", "b": "Podlasie Biała Podlaska", "typ": "kosa"},
 {"a": "Avia Świdnik", "b": "Pogoń Siedlce", "typ": "kosa"},
 {"a": "Avia Świdnik", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "Avia Świdnik", "b": "Resovia", "typ": "kosa"},
 {"a": "Avia Świdnik", "b": "Siarka Tarnobrzeg", "typ": "kosa"},
 {"a": "Avia Świdnik", "b": "Wisłoka Dębica", "typ": "kosa"},
 {"a": "Avia Świdnik", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "BKS Bolesławiec", "b": "Karkonosze Jelenia Góra", "typ": "kosa"},
 {"a": "BKS Bolesławiec", "b": "Nysa Zgorzelec", "typ": "kosa"},
 {"a": "BKS Bolesławiec", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Concordia Knurów", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Elana Toruń", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "GKS 62 Jastrzębie", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "GKS Katowice", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "GKS Tychy", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Góral 1956 Żywiec", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Górnik Zabrze", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Jagiellonia Białystok", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Lech Poznań", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Podbeskidzie Bielsko-Biała", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Polonia Bytom", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Polonia Warszawa", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "ROW 1964 Rybnik", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Unia Oświęcim", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Unia Tarnów", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Zagłębie Lubin", "typ": "kosa"},
 {"a": "BKS Stal Bielsko-Biała", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Barycz Sułów", "b": "Górnik Wałbrzych", "typ": "kosa"},
 {"a": "Barycz Sułów", "b": "Lechia Dzierżoniów", "typ": "kosa"},
 {"a": "Barycz Sułów", "b": "Polonia-Stal Świdnica", "typ": "kosa"},
 {"a": "Bałtyk Gdynia", "b": "Chojniczanka Chojnice", "typ": "kosa"},
 {"a": "Bałtyk Gdynia", "b": "Elana Toruń", "typ": "kosa"},
 {"a": "Bałtyk Gdynia", "b": "Gryf Słupsk", "typ": "kosa"},
 {"a": "Bałtyk Gdynia", "b": "Gryf Wejherowo", "typ": "kosa"},
 {"a": "Bałtyk Gdynia", "b": "Gwardia Koszalin", "typ": "kosa"},
 {"a": "Bałtyk Gdynia", "b": "Jantar Ustka", "typ": "kosa"},
 {"a": "Bałtyk Gdynia", "b": "KP Starogard Gdański", "typ": "kosa"},
 {"a": "Bałtyk Gdynia", "b": "Kotwica Kołobrzeg", "typ": "kosa"},
 {"a": "Bałtyk Gdynia", "b": "Orkan Rumia", "typ": "kosa"},
 {"a": "Bałtyk Gdynia", "b": "Piast Człuchów", "typ": "kosa"},
 {"a": "Bałtyk Gdynia", "b": "Pogoń Lębork", "typ": "kosa"},
 {"a": "Bałtyk Gdynia", "b": "Zawisza Bydgoszcz", "typ": "kosa"},
 {"a": "Beskid Andrychów", "b": "Cracovia", "typ": "kosa"},
 {"a": "Beskid Andrychów", "b": "GKS Katowice", "typ": "kosa"},
 {"a": "Beskid Andrychów", "b": "Górnik Zabrze", "typ": "kosa"},
 {"a": "Beskid Andrychów", "b": "MKS Fablok Chrzanów", "typ": "kosa"},
 {"a": "Beskid Andrychów", "b": "Podbeskidzie Bielsko-Biała", "typ": "kosa"},
 {"a": "Beskid Andrychów", "b": "ROW 1964 Rybnik", "typ": "kosa"},
 {"a": "Beskid Andrychów", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Beskid Andrychów", "b": "Skawa Wadowice", "typ": "kosa"},
 {"a": "Beskid Andrychów", "b": "Victoria 1918 Jaworzno", "typ": "kosa"},
 {"a": "Beskid Skoczów", "b": "CKS Piast Cieszyn", "typ": "kosa"},
 {"a": "Beskid Skoczów", "b": "Tempo Puńców", "typ": "kosa"},
 {"a": "Bielawianka Bielawa", "b": "Górnik Wałbrzych", "typ": "kosa"},
 {"a": "Bielawianka Bielawa", "b": "Lechia Dzierżoniów", "typ": "kosa"},
 {"a": "Bielawianka Bielawa", "b": "Odra Ścinawa", "typ": "kosa"},
 {"a": "Bielawianka Bielawa", "b": "Polonia-Stal Świdnica", "typ": "kosa"},
 {"a": "Bielawianka Bielawa", "b": "Zagłębie Lubin", "typ": "kosa"},
 {"a": "Brda Przechlewo", "b": "Czarni Czarne", "typ": "kosa"},
 {"a": "Brda Przechlewo", "b": "MKS Debrzno", "typ": "kosa"},
 {"a": "Brda Przechlewo", "b": "Piast Człuchów", "typ": "kosa"},
 {"a": "Brda Przechlewo", "b": "Wielim Szczecinek", "typ": "kosa"},
 {"a": "Bytovia Bytów", "b": "Gryf Wejherowo", "typ": "kosa"},
 {"a": "Bytovia Bytów", "b": "Myśliwiec Tuchomie", "typ": "kosa"},
 {"a": "Błękitni Stargard", "b": "Gryf Słupsk", "typ": "kosa"},
 {"a": "Błękitni Stargard", "b": "Kluczevia Stargard", "typ": "kosa"},
 {"a": "Błękitni Stargard", "b": "Odra Chojna", "typ": "kosa"},
 {"a": "Błękitni Stargard", "b": "Pogoń Barlinek", "typ": "kosa"},
 {"a": "Błękitni Stargard", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "Błękitni Stargard", "b": "Rega Trzebiatów", "typ": "kosa"},
 {"a": "CKS Czeladź", "b": "GKS Katowice", "typ": "kosa"},
 {"a": "CKS Czeladź", "b": "Górnik Zabrze", "typ": "kosa"},
 {"a": "CKS Czeladź", "b": "MKS Myszków", "typ": "kosa"},
 {"a": "CKS Czeladź", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "CKS Czeladź", "b": "Ruch Radzionków", "typ": "kosa"},
 {"a": "CKS Czeladź", "b": "Szombierki Bytom", "typ": "kosa"},
 {"a": "CKS Piast Cieszyn", "b": "Victoria Hażlach", "typ": "kosa"},
 {"a": "Cartusia Kartuzy", "b": "Gryf Wejherowo", "typ": "kosa"},
 {"a": "Cartusia Kartuzy", "b": "Orkan Rumia", "typ": "kosa"},
 {"a": "Centrum Pelplin", "b": "Gryf Tczew", "typ": "kosa"},
 {"a": "Chemik Kędzierzyn-Koźle", "b": "ROW 1964 Rybnik", "typ": "kosa"},
 {"a": "Chełmianka Chełm", "b": "Elana Toruń", "typ": "kosa"},
 {"a": "Chełmianka Chełm", "b": "GKS 62 Jastrzębie", "typ": "kosa"},
 {"a": "Chełmianka Chełm", "b": "KKS 1925 Kalisz", "typ": "kosa"},
 {"a": "Chełmianka Chełm", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "Chełmianka Chełm", "b": "Olimpia Grudziądz", "typ": "kosa"},
 {"a": "Chełmianka Chełm", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "Chełmianka Chełm", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "Chełmianka Chełm", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Chełmianka Chełm", "b": "Stal Rzeszów", "typ": "kosa"},
 {"a": "Chełmianka Chełm", "b": "Unia Tarnów", "typ": "kosa"},
 {"a": "Chełmianka Chełm", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Chełmianka Chełm", "b": "Wisłoka Dębica", "typ": "kosa"},
 {"a": "Chełmianka Chełm", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "Czarni Czarne", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "Elana Toruń", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "Gryf Wejherowo", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "Gwardia Koszalin", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "KKS 1925 Kalisz", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "Kaszubia Kościerzyna", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "Olimpia Elbląg", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "Orkan Rumia", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "Piast Człuchów", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "Polonia Bytom", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "Wielim Szczecinek", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Chojniczanka Chojnice", "b": "Zawisza Bydgoszcz", "typ": "kosa"},
 {"a": "Chojnowianka Chojnów", "b": "Miedź Legnica", "typ": "kosa"},
 {"a": "Chrobry Głogów", "b": "Gwardia Koszalin", "typ": "kosa"},
 {"a": "Chrobry Głogów", "b": "Górnik Wałbrzych", "typ": "kosa"},
 {"a": "Chrobry Głogów", "b": "Karkonosze Jelenia Góra", "typ": "kosa"},
 {"a": "Chrobry Głogów", "b": "Motor Lublin", "typ": "kosa"},
 {"a": "Chrobry Głogów", "b": "Polonia Bytom", "typ": "kosa"},
 {"a": "Chrobry Głogów", "b": "Polonia-Stal Świdnica", "typ": "kosa"},
 {"a": "Chrobry Głogów", "b": "WTS Odra Wodzisław Śląski", "typ": "kosa"},
 {"a": "Chrobry Głogów", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "Elana Toruń", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "GKS 62 Jastrzębie", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "KKS 1925 Kalisz", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "MKS Myszków", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "Odra Opole", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "Piast Gliwice", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "Polonia Bytom", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "Raków Częstochowa", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "Ruch Radzionków", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "Szombierki Bytom", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "Unia Oświęcim", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "Unia Racibórz", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "WTS Odra Wodzisław Śląski", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Concordia Knurów", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Constract Lubawa", "b": "Motor Lubawa", "typ": "kosa"},
 {"a": "Cracovia", "b": "Elana Toruń", "typ": "kosa"},
 {"a": "Cracovia", "b": "GKS Katowice", "typ": "kosa"},
 {"a": "Cracovia", "b": "Hetman Zamość", "typ": "kosa"},
 {"a": "Cracovia", "b": "KKS 1925 Kalisz", "typ": "kosa"},
 {"a": "Cracovia", "b": "Kotwica Kołobrzeg", "typ": "kosa"},
 {"a": "Cracovia", "b": "MKS Fablok Chrzanów", "typ": "kosa"},
 {"a": "Cracovia", "b": "Miedź Legnica", "typ": "kosa"},
 {"a": "Cracovia", "b": "Pelikan Łowicz", "typ": "kosa"},
 {"a": "Cracovia", "b": "Piast Gliwice", "typ": "kosa"},
 {"a": "Cracovia", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "Cracovia", "b": "Raków Częstochowa", "typ": "kosa"},
 {"a": "Cracovia", "b": "Resovia", "typ": "kosa"},
 {"a": "Cracovia", "b": "Stal Rzeszów", "typ": "kosa"},
 {"a": "Cracovia", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "Cracovia", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "Cracovia", "b": "Unia Oświęcim", "typ": "kosa"},
 {"a": "Cracovia", "b": "Wisłoka Dębica", "typ": "kosa"},
 {"a": "Cracovia", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Cuiavia Inowrocław", "b": "Goplania Inowrocław", "typ": "kosa"},
 {"a": "Czarni Czarne", "b": "Gryf Słupsk", "typ": "kosa"},
 {"a": "Czarni Czarne", "b": "MKS Debrzno", "typ": "kosa"},
 {"a": "Czarni Czarne", "b": "Piast Człuchów", "typ": "kosa"},
 {"a": "Czarni Czarne", "b": "Pomezania Malbork", "typ": "kosa"},
 {"a": "Czarni Pruszcz Gdański", "b": "Gryf Wejherowo", "typ": "kosa"},
 {"a": "Czarni Pruszcz Gdański", "b": "Pogoń Lębork", "typ": "kosa"},
 {"a": "DKS Dobre Miasto", "b": "MKS Mazur Ełk", "typ": "kosa"},
 {"a": "Darłovia Darłowo", "b": "Wielim Szczecinek", "typ": "kosa"},
 {"a": "Drwęca Nowe Miasto Lubawskie", "b": "Jeziorak Iława", "typ": "kosa"},
 {"a": "Drwęca Nowe Miasto Lubawskie", "b": "Legia Chełmża", "typ": "kosa"},
 {"a": "Dąb Dębno", "b": "Flota Świnoujście", "typ": "kosa"},
 {"a": "Dąb Dębno", "b": "Gwardia Koszalin", "typ": "kosa"},
 {"a": "Dąb Dębno", "b": "Sarmata Dobra", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Flota Świnoujście", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "GKS Katowice", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "GKS Tychy", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Gryf Słupsk", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Gwardia Koszalin", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Góral 1956 Żywiec", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Górnik Wałbrzych", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Górnik Łęczna", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Hetman Zamość", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Hutnik Kraków", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "JKS 1909 Jarosław", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "KSZO Ostrowiec Świętokrzyski", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Korona Kielce", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Olimpia Elbląg", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Pogoń Lębork", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Polonia Bytom", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Polonia Środa Wielkopolska", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "ROW 1964 Rybnik", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Siarka Tarnobrzeg", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Tarnovia Tarnów", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Wielim Szczecinek", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Wisła Płock", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Wisłoka Dębica", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Elana Toruń", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Flota Świnoujście", "b": "KKS 1925 Kalisz", "typ": "kosa"},
 {"a": "Flota Świnoujście", "b": "Pogoń Barlinek", "typ": "kosa"},
 {"a": "Flota Świnoujście", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "Flota Świnoujście", "b": "Rega Trzebiatów", "typ": "kosa"},
 {"a": "Flota Świnoujście", "b": "Stolem Gniewino", "typ": "kosa"},
 {"a": "Flota Świnoujście", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Flota Świnoujście", "b": "Świt Szczecin", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "GKS Katowice", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "GKS Tychy", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Góral 1956 Żywiec", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Górnik Zabrze", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Górnik Łęczna", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Hetman Zamość", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Hutnik Kraków", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "KKS 1925 Kalisz", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "KSZO Ostrowiec Świętokrzyski", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Korona Kielce", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Lech Poznań", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Miedź Legnica", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Motor Lublin", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Podbeskidzie Bielsko-Biała", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Polonia Bytom", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Resovia", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Siarka Tarnobrzeg", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Stal Mielec", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "WTS Odra Wodzisław Śląski", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "GKS 62 Jastrzębie", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Gwardia Koszalin", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Górnik Piaski", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Górnik Wałbrzych", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Hetman Zamość", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Hutnik Kraków", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "KKS 1925 Kalisz", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "MKS Myszków", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Motor Lublin", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Olimpia Elbląg", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Polonia Warszawa", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Raków Częstochowa", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Stal Mielec", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Stal Rzeszów", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Unia Oświęcim", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Unia Skierniewice", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "WTS Odra Wodzisław Śląski", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Zagłębie Lubin", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "GKS Katowice", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "KKS 1925 Kalisz", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Kotwica Kołobrzeg", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Lechia Gdańsk", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "MKS Kluczbork", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Miedź Legnica", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Motor Lublin", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Olimpia Elbląg", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Piast Gliwice", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "ROW 1964 Rybnik", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Resovia", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Stal Rzeszów", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Stoczniowiec Gdańsk", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Unia Oświęcim", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Unia Tarnów", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "GKS Tychy", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Glinik Gorlice", "b": "JKS 1909 Jarosław", "typ": "kosa"},
 {"a": "Glinik Gorlice", "b": "Motor Lublin", "typ": "kosa"},
 {"a": "Glinik Gorlice", "b": "Siarka Tarnobrzeg", "typ": "kosa"},
 {"a": "Glinik Gorlice", "b": "Wisłoka Dębica", "typ": "kosa"},
 {"a": "Granica Kętrzyn", "b": "Jagiellonia Białystok", "typ": "kosa"},
 {"a": "Granica Kętrzyn", "b": "Polonia Lidzbark Warmiński", "typ": "kosa"},
 {"a": "Grom Nowy Staw", "b": "Gryf Wejherowo", "typ": "kosa"},
 {"a": "Grom Nowy Staw", "b": "Noteć Czarnków", "typ": "kosa"},
 {"a": "Grom Nowy Staw", "b": "Pogoń Lębork", "typ": "kosa"},
 {"a": "Grom Nowy Staw", "b": "Rodło Kwidzyn", "typ": "kosa"},
 {"a": "Grunwald Ruda Śląska", "b": "Slavia Ruda Śląska", "typ": "kosa"},
 {"a": "Grunwald Ruda Śląska", "b": "Wawel Wirek", "typ": "kosa"},
 {"a": "Gryf Kamień Pomorski", "b": "Gwardia Koszalin", "typ": "kosa"},
 {"a": "Gryf Kamień Pomorski", "b": "Vineta Wolin", "typ": "kosa"},
 {"a": "Gryf Słupsk", "b": "Kaszubia Kościerzyna", "typ": "kosa"},
 {"a": "Gryf Słupsk", "b": "Olimpia Grudziądz", "typ": "kosa"},
 {"a": "Gryf Słupsk", "b": "Orkan Rumia", "typ": "kosa"},
 {"a": "Gryf Słupsk", "b": "Piast Człuchów", "typ": "kosa"},
 {"a": "Gryf Słupsk", "b": "Wielim Szczecinek", "typ": "kosa"},
 {"a": "Gryf Tczew", "b": "Wierzyca Pelplin", "typ": "kosa"},
 {"a": "Gryf Wejherowo", "b": "KP Starogard Gdański", "typ": "kosa"},
 {"a": "Gryf Wejherowo", "b": "Pomezania Malbork", "typ": "kosa"},
 {"a": "Gwardia Koszalin", "b": "Jantar Ustka", "typ": "kosa"},
 {"a": "Gwardia Koszalin", "b": "KKS 1925 Kalisz", "typ": "kosa"},
 {"a": "Gwardia Koszalin", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "Gwardia Koszalin", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "Gwardia Koszalin", "b": "Rega Trzebiatów", "typ": "kosa"},
 {"a": "Gwardia Koszalin", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Gwardia Koszalin", "b": "Sparta Gryfice", "typ": "kosa"},
 {"a": "Gwardia Koszalin", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "Gwardia Koszalin", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Gwardia Koszalin", "b": "Wielim Szczecinek", "typ": "kosa"},
 {"a": "Gwardia Koszalin", "b": "ŁKS Łomża", "typ": "kosa"},
 {"a": "Gwardia Koszalin", "b": "Świt Szczecin", "typ": "kosa"},
 {"a": "Gwarek Tarnowskie Góry", "b": "Ruch Radzionków", "typ": "kosa"},
 {"a": "Góral 1956 Żywiec", "b": "MRKS Czechowice-Dziedzice", "typ": "kosa"},
 {"a": "Góral 1956 Żywiec", "b": "Podbeskidzie Bielsko-Biała", "typ": "kosa"},
 {"a": "Góral 1956 Żywiec", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Góral 1956 Żywiec", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Góral 1956 Żywiec", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Góral 1956 Żywiec", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Górnik 09 Mysłowice", "b": "Niwka Sosnowiec", "typ": "kosa"},
 {"a": "Górnik 09 Mysłowice", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Górnik 09 Mysłowice", "b": "Zagłębie Dąbrowa Górnicza", "typ": "kosa"},
 {"a": "Górnik 09 Mysłowice", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Górnik Piaski", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Górnik Polkowice", "b": "Karkonosze Jelenia Góra", "typ": "kosa"},
 {"a": "Górnik Polkowice", "b": "Miedź Legnica", "typ": "kosa"},
 {"a": "Górnik Polkowice", "b": "Rokita 1946 Brzeg Dolny", "typ": "kosa"},
 {"a": "Górnik Pszów", "b": "Naprzód Rydułtowy", "typ": "kosa"},
 {"a": "Górnik Pszów", "b": "WTS Odra Wodzisław Śląski", "typ": "kosa"},
 {"a": "Górnik Radlin", "b": "Naprzód Rydułtowy", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Górnik Zabrze", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Kotwica Kołobrzeg", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Kryształ Stronie Śląskie", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Lechia Dzierżoniów", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Lechia Gdańsk", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "MKP Wołów", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Miedź Legnica", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Moto Jelcz Oława", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Motor Lublin", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Nysa Zgorzelec", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Olimpia Kowary", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Orzeł Ząbkowice Śląskie", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Piast Nowa Ruda", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Pogoń Pieszyce", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Polonia Bystrzyca Kłodzka", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Rokita 1946 Brzeg Dolny", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Trojan Lądek Zdrój", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Zagłębie Wałbrzych", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Zamek Kamieniec Ząbkowicki", "typ": "kosa"},
 {"a": "Górnik Wałbrzych", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Górnik Wojkowice", "b": "Szombierki Bytom", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Hetman Zamość", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Hutnik Kraków", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "KKS 1925 Kalisz", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "MKS Myszków", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Miedź Legnica", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Motor Lublin", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Olimpia Elbląg", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Ruch Radzionków", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Stal Mielec", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Stal Rzeszów", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Szombierki Bytom", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Unia Oświęcim", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Unia Tarnów", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "WTS Odra Wodzisław Śląski", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Wisła Płock", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Zagłębie Lubin", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Górnik Zabrze", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Górnik Łęczna", "b": "Korona Kielce", "typ": "kosa"},
 {"a": "Górnik Łęczna", "b": "Lech Poznań", "typ": "kosa"},
 {"a": "Górnik Łęczna", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "Górnik Łęczna", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "Górnik Łęczna", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "Górnik Łęczna", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Górnik Łęczna", "b": "Stal Rzeszów", "typ": "kosa"},
 {"a": "Górnik Łęczna", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Górnik Łęczna", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Górnik Łęczna", "b": "Świt Nowy Dwór Mazowiecki", "typ": "kosa"},
 {"a": "Hetman Białystok", "b": "Jagiellonia Białystok", "typ": "kosa"},
 {"a": "Hetman Zamość", "b": "JKS 1909 Jarosław", "typ": "kosa"},
 {"a": "Hetman Zamość", "b": "Lech Poznań", "typ": "kosa"},
 {"a": "Hetman Zamość", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "Hetman Zamość", "b": "Polonia Warszawa", "typ": "kosa"},
 {"a": "Hetman Zamość", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "Hetman Zamość", "b": "Resovia", "typ": "kosa"},
 {"a": "Hetman Zamość", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Hetman Zamość", "b": "Stal Rzeszów", "typ": "kosa"},
 {"a": "Hetman Zamość", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Hetman Zamość", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Hutnik Kraków", "b": "Kotwica Kołobrzeg", "typ": "kosa"},
 {"a": "Hutnik Kraków", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "Hutnik Kraków", "b": "Olimpia Elbląg", "typ": "kosa"},
 {"a": "Hutnik Kraków", "b": "ROW 1964 Rybnik", "typ": "kosa"},
 {"a": "Hutnik Kraków", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Hutnik Kraków", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "Hutnik Kraków", "b": "Siarka Tarnobrzeg", "typ": "kosa"},
 {"a": "Hutnik Kraków", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Hutnik Kraków", "b": "Wisłoka Dębica", "typ": "kosa"},
 {"a": "Iskra Białogard", "b": "Kotwica Kołobrzeg", "typ": "kosa"},
 {"a": "Iskra Białogard", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "Iskra Białogard", "b": "Wielim Szczecinek", "typ": "kosa"},
 {"a": "JKS 1909 Jarosław", "b": "KKS 1925 Kalisz", "typ": "kosa"},
 {"a": "JKS 1909 Jarosław", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "JKS 1909 Jarosław", "b": "Motor Lublin", "typ": "kosa"},
 {"a": "JKS 1909 Jarosław", "b": "Pogoń-Sokół Lubaczów", "typ": "kosa"},
 {"a": "JKS 1909 Jarosław", "b": "Polonia Bytom", "typ": "kosa"},
 {"a": "JKS 1909 Jarosław", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "JKS 1909 Jarosław", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "JKS 1909 Jarosław", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "JKS 1909 Jarosław", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Jagiellonia Białystok", "b": "Korona Kielce", "typ": "kosa"},
 {"a": "Jagiellonia Białystok", "b": "Olimpia Elbląg", "typ": "kosa"},
 {"a": "Jagiellonia Białystok", "b": "Pelikan Łowicz", "typ": "kosa"},
 {"a": "Jagiellonia Białystok", "b": "Podlasie Biała Podlaska", "typ": "kosa"},
 {"a": "Jagiellonia Białystok", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "Jagiellonia Białystok", "b": "Polonia Warszawa", "typ": "kosa"},
 {"a": "Jagiellonia Białystok", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "Jagiellonia Białystok", "b": "Resovia", "typ": "kosa"},
 {"a": "Jagiellonia Białystok", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "Jagiellonia Białystok", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Jagiellonia Białystok", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Jagiellonia Białystok", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Jagiellonia Białystok", "b": "Świt Nowy Dwór Mazowiecki", "typ": "kosa"},
 {"a": "Jantar Ustka", "b": "Pogoń Lębork", "typ": "kosa"},
 {"a": "Jeziorak Iława", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Lechia Gdańsk", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Miedź Legnica", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Olimpia Elbląg", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Polonia Środa Wielkopolska", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "ROW 1964 Rybnik", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Resovia", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Siarka Tarnobrzeg", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Stolem Gniewino", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Tarnovia Tarnów", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Unia Janikowo", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Victoria Września", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Warta Poznań", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Włocłavia Włocławek", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Zawisza Bydgoszcz", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "KKS 1925 Kalisz", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "KP Starogard Gdański", "b": "Olimpia Elbląg", "typ": "kosa"},
 {"a": "KP Starogard Gdański", "b": "Pogoń Lębork", "typ": "kosa"},
 {"a": "KP Starogard Gdański", "b": "Rodło Kwidzyn", "typ": "kosa"},
 {"a": "KP Starogard Gdański", "b": "Stolem Gniewino", "typ": "kosa"},
 {"a": "KS Chełmek", "b": "MKS Fablok Chrzanów", "typ": "kosa"},
 {"a": "KSZO Ostrowiec Świętokrzyski", "b": "Lechia Gdańsk", "typ": "kosa"},
 {"a": "KSZO Ostrowiec Świętokrzyski", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "KSZO Ostrowiec Świętokrzyski", "b": "Motor Lublin", "typ": "kosa"},
 {"a": "KSZO Ostrowiec Świętokrzyski", "b": "Pelikan Łowicz", "typ": "kosa"},
 {"a": "KSZO Ostrowiec Świętokrzyski", "b": "Polonia Warszawa", "typ": "kosa"},
 {"a": "KSZO Ostrowiec Świętokrzyski", "b": "Raków Częstochowa", "typ": "kosa"},
 {"a": "KSZO Ostrowiec Świętokrzyski", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "KSZO Ostrowiec Świętokrzyski", "b": "Stal Rzeszów", "typ": "kosa"},
 {"a": "KSZO Ostrowiec Świętokrzyski", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "KSZO Ostrowiec Świętokrzyski", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "KSZO Ostrowiec Świętokrzyski", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Karkonosze Jelenia Góra", "b": "Lechia Dzierżoniów", "typ": "kosa"},
 {"a": "Karkonosze Jelenia Góra", "b": "Legia Warszawa", "typ": "kosa"},
 {"a": "Karkonosze Jelenia Góra", "b": "Polonia Bytom", "typ": "kosa"},
 {"a": "Karkonosze Jelenia Góra", "b": "Polonia-Stal Świdnica", "typ": "kosa"},
 {"a": "Karkonosze Jelenia Góra", "b": "Zagłębie Lubin", "typ": "kosa"},
 {"a": "Kaszubia Kościerzyna", "b": "Kotwica Kołobrzeg", "typ": "kosa"},
 {"a": "Kaszubia Kościerzyna", "b": "Pomezania Malbork", "typ": "kosa"},
 {"a": "Kaszubia Kościerzyna", "b": "Rodło Kwidzyn", "typ": "kosa"},
 {"a": "Kaszubia Kościerzyna", "b": "Żuławy Nowy Dwór Gdański", "typ": "kosa"},
 {"a": "Kolejarz Stróże", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "Kolejarz Stróże", "b": "Tarnovia Tarnów", "typ": "kosa"},
 {"a": "Korona Kielce", "b": "Lech Poznań", "typ": "kosa"},
 {"a": "Korona Kielce", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "Korona Kielce", "b": "Polonia Warszawa", "typ": "kosa"},
 {"a": "Korona Kielce", "b": "Raków Częstochowa", "typ": "kosa"},
 {"a": "Korona Kielce", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Korona Kielce", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "Korona Kielce", "b": "Wisła Płock", "typ": "kosa"},
 {"a": "Korona Kielce", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Korona Kielce", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Kotwica Kołobrzeg", "b": "Lech Poznań", "typ": "kosa"},
 {"a": "Kotwica Kołobrzeg", "b": "Motor Lublin", "typ": "kosa"},
 {"a": "Kotwica Kołobrzeg", "b": "Pogoń Lębork", "typ": "kosa"},
 {"a": "Kotwica Kołobrzeg", "b": "Polonia Bytom", "typ": "kosa"},
 {"a": "Kotwica Kołobrzeg", "b": "Raków Częstochowa", "typ": "kosa"},
 {"a": "Kotwica Kołobrzeg", "b": "Wielim Szczecinek", "typ": "kosa"},
 {"a": "Kotwica Kołobrzeg", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Kotwica Kołobrzeg", "b": "Zawisza Bydgoszcz", "typ": "kosa"},
 {"a": "Kotwica Kołobrzeg", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Kryształ Stronie Śląskie", "b": "Lechia Dzierżoniów", "typ": "kosa"},
 {"a": "Kryształ Stronie Śląskie", "b": "Nysa Kłodzko", "typ": "kosa"},
 {"a": "Kryształ Stronie Śląskie", "b": "Polonia-Stal Świdnica", "typ": "kosa"},
 {"a": "Kryształ Stronie Śląskie", "b": "Trojan Lądek Zdrój", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Miedź Legnica", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Motor Lublin", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Olimpia Elbląg", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Pelikan Łowicz", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Piast Gliwice", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Podlasie Biała Podlaska", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Polonia Warszawa", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Raków Częstochowa", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Resovia", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Stal Rzeszów", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Unia Oświęcim", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Unia Tarnów", "typ": "kosa"},
 {"a": "Lech Poznań", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Lechia Dzierżoniów", "b": "Miedź Legnica", "typ": "kosa"},
 {"a": "Lechia Dzierżoniów", "b": "Moto Jelcz Oława", "typ": "kosa"},
 {"a": "Lechia Dzierżoniów", "b": "Orzeł Ząbkowice Śląskie", "typ": "kosa"},
 {"a": "Lechia Dzierżoniów", "b": "Piast Nowa Ruda", "typ": "kosa"},
 {"a": "Lechia Dzierżoniów", "b": "Piast Żmigród", "typ": "kosa"},
 {"a": "Lechia Dzierżoniów", "b": "Polonia Bystrzyca Kłodzka", "typ": "kosa"},
 {"a": "Lechia Dzierżoniów", "b": "Polonia-Stal Świdnica", "typ": "kosa"},
 {"a": "Lechia Dzierżoniów", "b": "Rokita 1946 Brzeg Dolny", "typ": "kosa"},
 {"a": "Lechia Dzierżoniów", "b": "Zagłębie Lubin", "typ": "kosa"},
 {"a": "Lechia Dzierżoniów", "b": "Zamek Kamieniec Ząbkowicki", "typ": "kosa"},
 {"a": "Lechia Dzierżoniów", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Lechia Gdańsk", "b": "Orkan Rumia", "typ": "kosa"},
 {"a": "Lechia Gdańsk", "b": "Pelikan Łowicz", "typ": "kosa"},
 {"a": "Lechia Gdańsk", "b": "Piast Człuchów", "typ": "kosa"},
 {"a": "Lechia Gdańsk", "b": "Podbeskidzie Bielsko-Biała", "typ": "kosa"},
 {"a": "Lechia Gdańsk", "b": "Pogoń Lębork", "typ": "kosa"},
 {"a": "Lechia Gdańsk", "b": "Polonia Warszawa", "typ": "kosa"},
 {"a": "Lechia Gdańsk", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "Lechia Gdańsk", "b": "Rodło Kwidzyn", "typ": "kosa"},
 {"a": "Lechia Gdańsk", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "Lechia Gdańsk", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "Lechia Gdańsk", "b": "Stolem Gniewino", "typ": "kosa"},
 {"a": "Lechia Gdańsk", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Lechia Gdańsk", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Legia Chełmża", "b": "Polonia Warszawa", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "MKS Mazur Ełk", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "MKS Myszków", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "Miedź Legnica", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "Motor Lublin", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "Raków Częstochowa", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "Resovia", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "Siarka Tarnobrzeg", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "Stal Mielec", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "Tarnovia Tarnów", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "Unia Oświęcim", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "Unia Skierniewice", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "Unia Tarnów", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "Warta Sieradz", "typ": "kosa"},
 {"a": "Legia Warszawa", "b": "ŁKS Łomża", "typ": "kosa"},
 {"a": "Legsad Kościelec", "b": "Odra Ścinawa", "typ": "kosa"},
 {"a": "MKP Wołów", "b": "Zagłębie Lubin", "typ": "kosa"},
 {"a": "MKS Debrzno", "b": "Wielim Szczecinek", "typ": "kosa"},
 {"a": "MKS Mazur Ełk", "b": "Podlasie Biała Podlaska", "typ": "kosa"},
 {"a": "MKS Mazur Ełk", "b": "Sparta 1951 Szepietowo", "typ": "kosa"},
 {"a": "MKS Myszków", "b": "Motor Lublin", "typ": "kosa"},
 {"a": "MKS Myszków", "b": "Naprzód Jędrzejów", "typ": "kosa"},
 {"a": "MKS Myszków", "b": "ROW 1964 Rybnik", "typ": "kosa"},
 {"a": "MKS Myszków", "b": "Raków Częstochowa", "typ": "kosa"},
 {"a": "MKS Myszków", "b": "Ruch Radzionków", "typ": "kosa"},
 {"a": "MKS Myszków", "b": "Warta Zawiercie", "typ": "kosa"},
 {"a": "MKS Myszków", "b": "Wisłoka Dębica", "typ": "kosa"},
 {"a": "MKS Myszków", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "MKS Myszków", "b": "Zawisza Bydgoszcz", "typ": "kosa"},
 {"a": "MKS Myszków", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "MRKS Czechowice-Dziedzice", "b": "Podbeskidzie Bielsko-Biała", "typ": "kosa"},
 {"a": "Mazovia Mińsk Mazowiecki", "b": "Motor Lublin", "typ": "kosa"},
 {"a": "Mazovia Mińsk Mazowiecki", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Miedź Legnica", "b": "Pelikan Łowicz", "typ": "kosa"},
 {"a": "Miedź Legnica", "b": "Podbeskidzie Bielsko-Biała", "typ": "kosa"},
 {"a": "Miedź Legnica", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "Miedź Legnica", "b": "Polonia Bytom", "typ": "kosa"},
 {"a": "Miedź Legnica", "b": "Polonia-Stal Świdnica", "typ": "kosa"},
 {"a": "Miedź Legnica", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "Miedź Legnica", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "Miedź Legnica", "b": "Stal Mielec", "typ": "kosa"},
 {"a": "Miedź Legnica", "b": "Stal Rzeszów", "typ": "kosa"},
 {"a": "Miedź Legnica", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "Miedź Legnica", "b": "Zawisza Bydgoszcz", "typ": "kosa"},
 {"a": "Mieszko Mieszkowice", "b": "Odra Chojna", "typ": "kosa"},
 {"a": "Mieszko Mieszkowice", "b": "Orzeł Trzcińsko-Zdrój", "typ": "kosa"},
 {"a": "Moto Jelcz Oława", "b": "Polonia-Stal Świdnica", "typ": "kosa"},
 {"a": "Moto Jelcz Oława", "b": "Zagłębie Lubin", "typ": "kosa"},
 {"a": "Motor Lubawa", "b": "Polonia Pasłęk", "typ": "kosa"},
 {"a": "Motor Lublin", "b": "Pelikan Łowicz", "typ": "kosa"},
 {"a": "Motor Lublin", "b": "Piast Gliwice", "typ": "kosa"},
 {"a": "Motor Lublin", "b": "Pogoń Grodzisk Mazowiecki", "typ": "kosa"},
 {"a": "Motor Lublin", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "Motor Lublin", "b": "Polonia Bytom", "typ": "kosa"},
 {"a": "Motor Lublin", "b": "Polonia Warszawa", "typ": "kosa"},
 {"a": "Motor Lublin", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "Motor Lublin", "b": "Unia Oświęcim", "typ": "kosa"},
 {"a": "Motor Lublin", "b": "Unia Tarnów", "typ": "kosa"},
 {"a": "Motor Lublin", "b": "Zagłębie Lubin", "typ": "kosa"},
 {"a": "Motor Lublin", "b": "Zawisza Bydgoszcz", "typ": "kosa"},
 {"a": "Motor Lublin", "b": "Znicz Pruszków", "typ": "kosa"},
 {"a": "Motor Lublin", "b": "ŁKS Łomża", "typ": "kosa"},
 {"a": "Motor Lublin", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Naprzód Jędrzejów", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Naprzód Jędrzejów", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Naprzód Jędrzejów", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Naprzód Rydułtowy", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Naprzód Rydułtowy", "b": "Unia Racibórz", "typ": "kosa"},
 {"a": "Noteć Czarnków", "b": "Orzeł Wałcz", "typ": "kosa"},
 {"a": "Nysa Kłodzko", "b": "Piast Nowa Ruda", "typ": "kosa"},
 {"a": "Nysa Kłodzko", "b": "Polonia Bystrzyca Kłodzka", "typ": "kosa"},
 {"a": "Nysa Zgorzelec", "b": "Polonia-Stal Świdnica", "typ": "kosa"},
 {"a": "Odra Opole", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Odra Ścinawa", "b": "Rokita 1946 Brzeg Dolny", "typ": "kosa"},
 {"a": "Okocimski KS Brzesko", "b": "Unia Tarnów", "typ": "kosa"},
 {"a": "Okocimski KS Brzesko", "b": "Wisła Szczucin", "typ": "kosa"},
 {"a": "Olimp Złocieniec", "b": "Wielim Szczecinek", "typ": "kosa"},
 {"a": "Olimpia Elbląg", "b": "Podbeskidzie Bielsko-Biała", "typ": "kosa"},
 {"a": "Olimpia Elbląg", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "Olimpia Elbląg", "b": "Polonia Bydgoszcz", "typ": "kosa"},
 {"a": "Olimpia Elbląg", "b": "Polonia Warszawa", "typ": "kosa"},
 {"a": "Olimpia Elbląg", "b": "Raków Częstochowa", "typ": "kosa"},
 {"a": "Olimpia Elbląg", "b": "Resovia", "typ": "kosa"},
 {"a": "Olimpia Elbląg", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "Olimpia Elbląg", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Olimpia Elbląg", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Olimpia Grudziądz", "b": "Podbeskidzie Bielsko-Biała", "typ": "kosa"},
 {"a": "Olimpia Grudziądz", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Olimpia Kowary", "b": "Polonia-Stal Świdnica", "typ": "kosa"},
 {"a": "Olimpia Zambrów", "b": "ŁKS Łomża", "typ": "kosa"},
 {"a": "Orzeł Iwanowice", "b": "Pogoń Miechów", "typ": "kosa"},
 {"a": "Orzeł Wałcz", "b": "Pogoń Barlinek", "typ": "kosa"},
 {"a": "Orzeł Ząbkowice Śląskie", "b": "Polonia-Stal Świdnica", "typ": "kosa"},
 {"a": "Pelikan Łowicz", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Pelikan Łowicz", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Piast Człuchów", "b": "Wielim Szczecinek", "typ": "kosa"},
 {"a": "Piast Gliwice", "b": "Podbeskidzie Bielsko-Biała", "typ": "kosa"},
 {"a": "Piast Gliwice", "b": "Pogoń Szczecin", "typ": "kosa"},
 {"a": "Piast Gliwice", "b": "ROW 1964 Rybnik", "typ": "kosa"},
 {"a": "Piast Gliwice", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "Piast Gliwice", "b": "WTS Odra Wodzisław Śląski", "typ": "kosa"},
 {"a": "Piast Gliwice", "b": "Wisłoka Dębica", "typ": "kosa"},
 {"a": "Piast Gliwice", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Piast Gliwice", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Piast Gliwice", "b": "ŁTS Łabędy", "typ": "kosa"},
 {"a": "Piast Nowa Ruda", "b": "Polonia-Stal Świdnica", "typ": "kosa"},
 {"a": "Piast Nowa Ruda", "b": "Stal Chocianów", "typ": "kosa"},
 {"a": "Piast Nowa Ruda", "b": "Trojan Lądek Zdrój", "typ": "kosa"},
 {"a": "Piast Nowa Ruda", "b": "Zagłębie Lubin", "typ": "kosa"},
 {"a": "Piast Żmigród", "b": "Polonia Trzebnica", "typ": "kosa"},
 {"a": "Piast Żmigród", "b": "Polonia-Stal Świdnica", "typ": "kosa"},
 {"a": "Podbeskidzie Bielsko-Biała", "b": "Polonia Bytom", "typ": "kosa"},
 {"a": "Podbeskidzie Bielsko-Biała", "b": "Rekord Bielsko-Biała", "typ": "kosa"},
 {"a": "Podbeskidzie Bielsko-Biała", "b": "Resovia", "typ": "kosa"},
 {"a": "Podbeskidzie Bielsko-Biała", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Podbeskidzie Bielsko-Biała", "b": "Unia Oświęcim", "typ": "kosa"},
 {"a": "Podbeskidzie Bielsko-Biała", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Podbeskidzie Bielsko-Biała", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Podlasie Biała Podlaska", "b": "Polonia Warszawa", "typ": "kosa"},
 {"a": "Pogoń Barlinek", "b": "Sarmata Dobra", "typ": "kosa"},
 {"a": "Pogoń Grodzisk Mazowiecki", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Pogoń Grodzisk Mazowiecki", "b": "Unia Skierniewice", "typ": "kosa"},
 {"a": "Pogoń Lębork", "b": "Polonia Bydgoszcz", "typ": "kosa"},
 {"a": "Pogoń Lębork", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Pogoń Lębork", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "Pogoń Lębork", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Pogoń Miechów", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Pogoń Pieszyce", "b": "Zamek Kamieniec Ząbkowicki", "typ": "kosa"},
 {"a": "Pogoń Siedlce", "b": "Polonia Bytom", "typ": "kosa"},
 {"a": "Pogoń Siedlce", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Pogoń Siedlce", "b": "Wisła Płock", "typ": "kosa"},
 {"a": "Pogoń Szczecin", "b": "Polonia Bytom", "typ": "kosa"},
 {"a": "Pogoń Szczecin", "b": "Radomiak Radom", "typ": "kosa"},
 {"a": "Pogoń Szczecin", "b": "Raków Częstochowa", "typ": "kosa"},
 {"a": "Pogoń Szczecin", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "Pogoń Szczecin", "b": "Stal Mielec", "typ": "kosa"},
 {"a": "Pogoń Szczecin", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "Pogoń Szczecin", "b": "Wielim Szczecinek", "typ": "kosa"},
 {"a": "Pogoń Szczecin", "b": "Wisła Płock", "typ": "kosa"},
 {"a": "Pogoń Szczecin", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Pogoń Szczecin", "b": "Zawisza Bydgoszcz", "typ": "kosa"},
 {"a": "Pogoń Szczecin", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Pogoń Szczecin", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Pogoń Świebodzin", "b": "Rokita 1946 Brzeg Dolny", "typ": "kosa"},
 {"a": "Polonia Bystrzyca Kłodzka", "b": "Polonia-Stal Świdnica", "typ": "kosa"},
 {"a": "Polonia Bystrzyca Kłodzka", "b": "Trojan Lądek Zdrój", "typ": "kosa"},
 {"a": "Polonia Bytom", "b": "ROW 1964 Rybnik", "typ": "kosa"},
 {"a": "Polonia Bytom", "b": "Raków Częstochowa", "typ": "kosa"},
 {"a": "Polonia Bytom", "b": "Ruch Radzionków", "typ": "kosa"},
 {"a": "Polonia Bytom", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "Polonia Bytom", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "Polonia Bytom", "b": "Szombierki Bytom", "typ": "kosa"},
 {"a": "Polonia Bytom", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Polonia Bytom", "b": "Wisłoka Dębica", "typ": "kosa"},
 {"a": "Polonia Bytom", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Polonia Bytom", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Polonia Warszawa", "b": "Raków Częstochowa", "typ": "kosa"},
 {"a": "Polonia Warszawa", "b": "Sparta Brodnica", "typ": "kosa"},
 {"a": "Polonia Warszawa", "b": "Unia Tarnów", "typ": "kosa"},
 {"a": "Polonia Warszawa", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Polonia Warszawa", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Polonia Warszawa", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Polonia-Stal Świdnica", "b": "Promień Żary", "typ": "kosa"},
 {"a": "Polonia-Stal Świdnica", "b": "Rokita 1946 Brzeg Dolny", "typ": "kosa"},
 {"a": "Polonia-Stal Świdnica", "b": "Trojan Lądek Zdrój", "typ": "kosa"},
 {"a": "Polonia-Stal Świdnica", "b": "Zagłębie Wałbrzych", "typ": "kosa"},
 {"a": "Polonia-Stal Świdnica", "b": "Zamek Kamieniec Ząbkowicki", "typ": "kosa"},
 {"a": "Polonia-Stal Świdnica", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Prochowiczanka Prochowice", "b": "Stal Chocianów", "typ": "kosa"},
 {"a": "Przemsza Siewierz", "b": "Znicz Kłobuck", "typ": "kosa"},
 {"a": "ROW 1964 Rybnik", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "ROW 1964 Rybnik", "b": "Stal Mielec", "typ": "kosa"},
 {"a": "ROW 1964 Rybnik", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "ROW 1964 Rybnik", "b": "Unia Racibórz", "typ": "kosa"},
 {"a": "ROW 1964 Rybnik", "b": "Unia Tarnów", "typ": "kosa"},
 {"a": "ROW 1964 Rybnik", "b": "WTS Odra Wodzisław Śląski", "typ": "kosa"},
 {"a": "ROW 1964 Rybnik", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "ROW 1964 Rybnik", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "ROW 1964 Rybnik", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Radomiak Radom", "b": "Raków Częstochowa", "typ": "kosa"},
 {"a": "Radomiak Radom", "b": "Ruch Chorzów", "typ": "kosa"},
 {"a": "Radomiak Radom", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "Radomiak Radom", "b": "Stal Mielec", "typ": "kosa"},
 {"a": "Radomiak Radom", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "Radomiak Radom", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "Radomiak Radom", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Radomiak Radom", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Radomiak Radom", "b": "Wisła Płock", "typ": "kosa"},
 {"a": "Radomiak Radom", "b": "Zawisza Bydgoszcz", "typ": "kosa"},
 {"a": "Radomiak Radom", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Radomiak Radom", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Raków Częstochowa", "b": "Resovia", "typ": "kosa"},
 {"a": "Raków Częstochowa", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "Raków Częstochowa", "b": "Unia Tarnów", "typ": "kosa"},
 {"a": "Raków Częstochowa", "b": "Zagłębie Lubin", "typ": "kosa"},
 {"a": "Raków Częstochowa", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Rega Trzebiatów", "b": "Sarmata Dobra", "typ": "kosa"},
 {"a": "Rega Trzebiatów", "b": "Vineta Wolin", "typ": "kosa"},
 {"a": "Resovia", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "Resovia", "b": "Stal Mielec", "typ": "kosa"},
 {"a": "Resovia", "b": "Tarnovia Tarnów", "typ": "kosa"},
 {"a": "Resovia", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Resovia", "b": "Wisła Płock", "typ": "kosa"},
 {"a": "Resovia", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Rodło Kwidzyn", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Ruch Chorzów", "b": "Sandecja Nowy Sącz", "typ": "kosa"},
 {"a": "Ruch Chorzów", "b": "Siarka Tarnobrzeg", "typ": "kosa"},
 {"a": "Ruch Chorzów", "b": "Slavia Ruda Śląska", "typ": "kosa"},
 {"a": "Ruch Chorzów", "b": "Tarnovia Tarnów", "typ": "kosa"},
 {"a": "Ruch Chorzów", "b": "WTS Odra Wodzisław Śląski", "typ": "kosa"},
 {"a": "Ruch Chorzów", "b": "Wisła Płock", "typ": "kosa"},
 {"a": "Ruch Chorzów", "b": "Wisłoka Dębica", "typ": "kosa"},
 {"a": "Ruch Chorzów", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Ruch Radzionków", "b": "Szombierki Bytom", "typ": "kosa"},
 {"a": "Ruch Radzionków", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Sandecja Nowy Sącz", "b": "Siarka Tarnobrzeg", "typ": "kosa"},
 {"a": "Sandecja Nowy Sącz", "b": "Stal Rzeszów", "typ": "kosa"},
 {"a": "Sandecja Nowy Sącz", "b": "Stal Stalowa Wola", "typ": "kosa"},
 {"a": "Sandecja Nowy Sącz", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "Sandecja Nowy Sącz", "b": "Unia Oświęcim", "typ": "kosa"},
 {"a": "Sandecja Nowy Sącz", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Sandecja Nowy Sącz", "b": "Wisła Płock", "typ": "kosa"},
 {"a": "Sandecja Nowy Sącz", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Sandecja Nowy Sącz", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Sarmata Dobra", "b": "Sparta Gryfice", "typ": "kosa"},
 {"a": "Sarmata Dobra", "b": "Świt Szczecin", "typ": "kosa"},
 {"a": "Siarka Tarnobrzeg", "b": "Star Starachowice", "typ": "kosa"},
 {"a": "Siarka Tarnobrzeg", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Siarka Tarnobrzeg", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Siarka Tarnobrzeg", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Slavia Ruda Śląska", "b": "Urania Ruda Śląska", "typ": "kosa"},
 {"a": "Sparta Brodnica", "b": "Zawisza Bydgoszcz", "typ": "kosa"},
 {"a": "Sparta Gryfice", "b": "Wielim Szczecinek", "typ": "kosa"},
 {"a": "Stal Mielec", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "Stal Mielec", "b": "Unia Tarnów", "typ": "kosa"},
 {"a": "Stal Mielec", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Stal Mielec", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Stal Mielec", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Stal Rzeszów", "b": "Tarnovia Tarnów", "typ": "kosa"},
 {"a": "Stal Rzeszów", "b": "Unia Tarnów", "typ": "kosa"},
 {"a": "Stal Rzeszów", "b": "Wisła Kraków", "typ": "kosa"},
 {"a": "Stal Rzeszów", "b": "Wisła Płock", "typ": "kosa"},
 {"a": "Stal Rzeszów", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Stal Rzeszów", "b": "Zawisza Bydgoszcz", "typ": "kosa"},
 {"a": "Stal Rzeszów", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Stal Stalowa Wola", "b": "Stomil Olsztyn", "typ": "kosa"},
 {"a": "Stal Stalowa Wola", "b": "Tarnovia Tarnów", "typ": "kosa"},
 {"a": "Stal Stalowa Wola", "b": "Unia Tarnów", "typ": "kosa"},
 {"a": "Stal Stalowa Wola", "b": "Wisła Płock", "typ": "kosa"},
 {"a": "Stal Stalowa Wola", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Stal Stalowa Wola", "b": "Zawisza Bydgoszcz", "typ": "kosa"},
 {"a": "Stal Stalowa Wola", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Stal Stalowa Wola", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Star Starachowice", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Stomil Olsztyn", "b": "Unia Skierniewice", "typ": "kosa"},
 {"a": "Stomil Olsztyn", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Stomil Olsztyn", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Szombierki Bytom", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Tarnovia Tarnów", "b": "Widzew Łódź", "typ": "kosa"},
 {"a": "Unia Gniewkowo", "b": "Włocłavia Włocławek", "typ": "kosa"},
 {"a": "Unia Oświęcim", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Unia Racibórz", "b": "WTS Odra Wodzisław Śląski", "typ": "kosa"},
 {"a": "Unia Tarnów", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Unia Tarnów", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Unia Tarnów", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "Urania Ruda Śląska", "b": "Wawel Wirek", "typ": "kosa"},
 {"a": "Warta Sieradz", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Widzew Łódź", "b": "Wisła Płock", "typ": "kosa"},
 {"a": "Widzew Łódź", "b": "Wisłoka Dębica", "typ": "kosa"},
 {"a": "Widzew Łódź", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Wisła Kraków", "b": "Wisłoka Dębica", "typ": "kosa"},
 {"a": "Wisła Kraków", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Wisła Płock", "b": "Zagłębie Lubin", "typ": "kosa"},
 {"a": "Wisła Płock", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Wisła Płock", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Wisła Płock", "b": "Świt Nowy Dwór Mazowiecki", "typ": "kosa"},
 {"a": "Zagłębie Lubin", "b": "Zagłębie Sosnowiec", "typ": "kosa"},
 {"a": "Zagłębie Sosnowiec", "b": "Zawisza Bydgoszcz", "typ": "kosa"},
 {"a": "Zagłębie Sosnowiec", "b": "ŁKS Łódź", "typ": "kosa"},
 {"a": "Zawisza Bydgoszcz", "b": "Śląsk Wrocław", "typ": "kosa"},
 {"a": "BKS Bolesławiec", "b": "Stal Chocianów", "typ": "uklad"},
 {"a": "Bielawianka Bielawa", "b": "Rokita 1946 Brzeg Dolny", "typ": "uklad"},
 {"a": "Błyskawica Kończyce Wielkie", "b": "CKS Piast Cieszyn", "typ": "uklad"},
 {"a": "Chojniczanka Chojnice", "b": "Moto Jelcz Oława", "typ": "uklad"},
 {"a": "Czarni Połaniec", "b": "Siarka Tarnobrzeg", "typ": "uklad"},
 {"a": "GKS Katowice", "b": "ROW 1964 Rybnik", "typ": "uklad"},
 {"a": "Gwardia Koszalin", "b": "Kaszubia Kościerzyna", "typ": "uklad"},
 {"a": "KKS 1925 Kalisz", "b": "Unia Oświęcim", "typ": "uklad"},
 {"a": "MKS Myszków", "b": "Urania Ruda Śląska", "typ": "uklad"},
 {"a": "Sparta Gryfice", "b": "Światowid 63 Łobez", "typ": "uklad"},
 {"a": "BKS Bolesławiec", "b": "Chojnowianka Chojnów", "typ": "zgoda"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Miedź Legnica", "typ": "zgoda"},
 {"a": "BKS Stal Bielsko-Biała", "b": "Zagłębie Sosnowiec", "typ": "zgoda"},
 {"a": "Barycz Sułów", "b": "MKP Wołów", "typ": "zgoda"},
 {"a": "Barycz Sułów", "b": "Piast Żmigród", "typ": "zgoda"},
 {"a": "Bielawianka Bielawa", "b": "Moto Jelcz Oława", "typ": "zgoda"},
 {"a": "Bielawianka Bielawa", "b": "Orzeł Ząbkowice Śląskie", "typ": "zgoda"},
 {"a": "Bielawianka Bielawa", "b": "Piast Nowa Ruda", "typ": "zgoda"},
 {"a": "Borowianka Borowa", "b": "ZKS Polar Wrocław", "typ": "zgoda"},
 {"a": "CKS Czeladź", "b": "Górnik Wojkowice", "typ": "zgoda"},
 {"a": "CKS Piast Cieszyn", "b": "Cukrownik Chybie", "typ": "zgoda"},
 {"a": "Chojnowianka Chojnów", "b": "Stal Chocianów", "typ": "zgoda"},
 {"a": "Chrobry Drzonowo", "b": "Rega Trzebiatów", "typ": "zgoda"},
 {"a": "Concordia Knurów", "b": "ROW 1964 Rybnik", "typ": "zgoda"},
 {"a": "Concordia Knurów", "b": "ŁTS Łabędy", "typ": "zgoda"},
 {"a": "Czarni Czarne", "b": "Wielim Szczecinek", "typ": "zgoda"},
 {"a": "Dąb Dębno", "b": "Pogoń Barlinek", "typ": "zgoda"},
 {"a": "Elana Toruń", "b": "MKS Myszków", "typ": "zgoda"},
 {"a": "GKS 62 Jastrzębie", "b": "Piast Gliwice", "typ": "zgoda"},
 {"a": "GKS 62 Jastrzębie", "b": "Stal Stalowa Wola", "typ": "zgoda"},
 {"a": "GKS Tychy", "b": "Górnik Wałbrzych", "typ": "zgoda"},
 {"a": "Grunwald Ruda Śląska", "b": "Urania Ruda Śląska", "typ": "zgoda"},
 {"a": "Gryf Kamień Pomorski", "b": "Świt Szczecin", "typ": "zgoda"},
 {"a": "Góral 1956 Żywiec", "b": "Polonia Bytom", "typ": "zgoda"},
 {"a": "Górnik Piaski", "b": "RKS Grodziec", "typ": "zgoda"},
 {"a": "Górnik Wałbrzych", "b": "Polonia-Stal Świdnica", "typ": "zgoda"},
 {"a": "Górnik Wałbrzych", "b": "Zawisza Bydgoszcz", "typ": "zgoda"},
 {"a": "Kluczevia Stargard", "b": "Świt Szczecin", "typ": "zgoda"},
 {"a": "Kryształ Stronie Śląskie", "b": "Piast Nowa Ruda", "typ": "zgoda"},
 {"a": "Kryształ Stronie Śląskie", "b": "Polonia Bystrzyca Kłodzka", "typ": "zgoda"},
 {"a": "Lechia Dzierżoniów", "b": "Pogoń Pieszyce", "typ": "zgoda"},
 {"a": "Moto Jelcz Oława", "b": "Rokita 1946 Brzeg Dolny", "typ": "zgoda"},
 {"a": "Niwy Brudzowice", "b": "Przemsza Siewierz", "typ": "zgoda"},
 {"a": "Odra Chobienia", "b": "Odra Ścinawa", "typ": "zgoda"},
 {"a": "Odra Ścinawa", "b": "Stal Chocianów", "typ": "zgoda"},
 {"a": "Olimpia Kowary", "b": "Piast Żmigród", "typ": "zgoda"},
 {"a": "Orkan Rumia", "b": "Orlęta Reda", "typ": "zgoda"},
 {"a": "Orzeł Ząbkowice Śląskie", "b": "Zamek Kamieniec Ząbkowicki", "typ": "zgoda"},
 {"a": "Piast Chociwel", "b": "Sarmata Dobra", "typ": "zgoda"},
 {"a": "Piast Nowa Ruda", "b": "Polonia Bystrzyca Kłodzka", "typ": "zgoda"},
 {"a": "Piast Nowa Ruda", "b": "Rokita 1946 Brzeg Dolny", "typ": "zgoda"},
 {"a": "Podbeskidzie Bielsko-Biała", "b": "Ruch Radzionków", "typ": "zgoda"},
 {"a": "Podhale Nowy Targ", "b": "Stoczniowiec Gdańsk", "typ": "zgoda"},
 {"a": "Pogoń Miechów", "b": "Wierchy Rabka-Zdrój", "typ": "zgoda"},
 {"a": "Pogoń Oleśnica", "b": "ZKS Polar Wrocław", "typ": "zgoda"},
 {"a": "Pomezania Malbork", "b": "Żuławy Nowy Dwór Gdański", "typ": "zgoda"},
 {"a": "Rega Trzebiatów", "b": "Wybrzeże Rewalskie Rewal", "typ": "zgoda"},
 {"a": "Slavia Ruda Śląska", "b": "ŁTS Łabędy", "typ": "zgoda"},
 {"a": "Sparta Ziębice", "b": "Trojan Lądek Zdrój", "typ": "zgoda"},
 {"a": "Sparta Ziębice", "b": "Zamek Kamieniec Ząbkowicki", "typ": "zgoda"},

];
dolozPary(RELACJE_KIBICOW, RELACJE_KIBICOW_GEN); // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
/** Stan przed relacjami z sieci — wejście dla scripts/kibice (lista.ts → scal.py). */
export const RELACJE_KIBICOW_BAZA: readonly RelacjaKibicow[] = RELACJE_KIBICOW.slice();
stosujRelacje(RELACJE_KIBICOW); // Relacje z całego kraju (scripts/kibice, stan 2026): byłe usunięte, nowe dopisane, rezerwy dziedziczą
