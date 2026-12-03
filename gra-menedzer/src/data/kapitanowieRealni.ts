// Prawdziwa hierarchia kapitanów (kapitan, wicekapitan, 3. kapitan) klubów Ekstraklasy, 1. i 2. Ligi — stan początkowy 2026/27.
// Wygenerowane: python3 scripts/kapitanowie/pobierz.py && python3 scripts/kapitanowie/buduj.py (nie edytuj ręcznie).
// Źródła (tylko tutaj, nigdy w UI): składy w artykułach Wikipedii (en: szablony Fs player „captain/vice-captain/third captain”,
// pl: „Skład piłkarski … inne=kapitan / Wicekapitan”). Pusty wpis = rola nieznana (dobiera AI). Klucz = nazwa klubu w grze.
export const KAPITANOWIE_REALNI: Record<string, string[]> = {
  "Lech Poznań": ["Mikael Ishak", "Radosław Murawski", "Antoni Kozubal"], // https://en.wikipedia.org/wiki/Lech Poznań ; https://pl.wikipedia.org/wiki/Lech Poznań
  "Górnik Zabrze": ["Erik Janža"], // https://en.wikipedia.org/wiki/Górnik Zabrze ; https://pl.wikipedia.org/wiki/Górnik Zabrze
  "Jagiellonia Białystok": ["Taras Romanczuk"], // https://en.wikipedia.org/wiki/Jagiellonia Białystok ; https://pl.wikipedia.org/wiki/Jagiellonia Białystok
  "Raków Częstochowa": ["Fran Tudor", "Stratos Svarnas"], // https://en.wikipedia.org/wiki/Raków Częstochowa ; https://pl.wikipedia.org/wiki/Raków Częstochowa
  "GKS Katowice": ["Arkadiusz Jędrych"], // https://en.wikipedia.org/wiki/GKS Katowice ; https://pl.wikipedia.org/wiki/GKS Katowice
  "Legia Warszawa": ["Bartosz Kapustka", "Rafał Augustyniak", "Paweł Wszołek"], // https://en.wikipedia.org/wiki/Legia Warsaw ; https://pl.wikipedia.org/wiki/Legia Warszawa
  "Zagłębie Lubin": ["Damian Dąbrowski"], // https://en.wikipedia.org/wiki/Zagłębie Lubin ; https://pl.wikipedia.org/wiki/Zagłębie Lubin
  "Wisła Płock": ["Łukasz Sekulski"], // https://en.wikipedia.org/wiki/Wisła Płock ; https://pl.wikipedia.org/wiki/Wisła Płock
  "Pogoń Szczecin": ["Kamil Grosicki", "Patryk Dziczek"], // https://en.wikipedia.org/wiki/Pogoń Szczecin ; https://pl.wikipedia.org/wiki/Pogoń Szczecin
  "Radomiak Radom": ["Rafał Wolski"], // https://en.wikipedia.org/wiki/Radomiak Radom ; https://pl.wikipedia.org/wiki/Radomiak Radom
  "Korona Kielce": ["Mariusz Stępiński", "Nono", "Dawid Błanik"], // https://en.wikipedia.org/wiki/Korona Kielce ; https://pl.wikipedia.org/wiki/Korona Kielce
  "Motor Lublin": ["Karol Czubak", "Ivo Rodrigues"], // https://en.wikipedia.org/wiki/Motor Lublin ; https://pl.wikipedia.org/wiki/Motor Lublin
  "Cracovia": ["Otar Kakabadze"], // https://en.wikipedia.org/wiki/MKS Cracovia ; https://pl.wikipedia.org/wiki/Cracovia (piłka nożna)
  "Widzew Łódź": ["Juljan Shehu", "Bartłomiej Drągowski"], // https://en.wikipedia.org/wiki/Widzew Łódź ; https://pl.wikipedia.org/wiki/Widzew Łódź
  "Piast Gliwice": ["Jakub Czerwiński"], // https://en.wikipedia.org/wiki/Piast Gliwice ; https://pl.wikipedia.org/wiki/Piast Gliwice
  "Wisła Kraków": ["Alan Uryga", "Ángel Rodado", "Kacper Duda"], // https://en.wikipedia.org/wiki/Wisła Kraków ; https://pl.wikipedia.org/wiki/Wisła Kraków
  "Śląsk Wrocław": ["Piotr Samiec-Talar"], // https://en.wikipedia.org/wiki/Śląsk Wrocław ; https://pl.wikipedia.org/wiki/Śląsk Wrocław
  "Wieczysta Kraków": ["Mikkel Maigaard"], // https://en.wikipedia.org/wiki/Wieczysta Kraków ; https://pl.wikipedia.org/wiki/Wieczysta Kraków
  "Chrobry Głogów": ["Robert Mandrysz"], // https://en.wikipedia.org/wiki/Chrobry Głogów ; https://pl.wikipedia.org/wiki/Chrobry Głogów
  "ŁKS Łódź": ["Sebastian Rudol"], // https://en.wikipedia.org/wiki/ŁKS Łódź ; https://pl.wikipedia.org/wiki/ŁKS Łódź
  "Polonia Warszawa": ["Mateusz Kuchta"], // https://en.wikipedia.org/wiki/Polonia Warsaw ; https://pl.wikipedia.org/wiki/Polonia Warszawa
  "Ruch Chorzów": ["Szymon Szymański"], // https://en.wikipedia.org/wiki/Ruch Chorzów ; https://pl.wikipedia.org/wiki/Ruch Chorzów
  "Miedź Legnica": ["Mateusz Grudziński"], // https://en.wikipedia.org/wiki/Miedź Legnica ; https://pl.wikipedia.org/wiki/Miedź Legnica
  "Puszcza Niepołomice": ["Konrad Stępień"], // https://en.wikipedia.org/wiki/Puszcza Niepołomice ; https://pl.wikipedia.org/wiki/Puszcza Niepołomice
  "Polonia Bytom": ["Kamil Wojtyra"], // https://en.wikipedia.org/wiki/Polonia Bytom ; https://pl.wikipedia.org/wiki/Polonia Bytom
  "Pogoń Grodzisk Mazowiecki": ["Damian Jaroń"], // https://en.wikipedia.org/wiki/Pogoń Grodzisk Mazowiecki ; https://pl.wikipedia.org/wiki/Pogoń Grodzisk Mazowiecki
  "Odra Opole": ["Jiří Piroch"], // https://en.wikipedia.org/wiki/Odra Opole ; https://pl.wikipedia.org/wiki/Odra Opole
  "Stal Mielec": ["Maciej Domański", "Piotr Wlazło", "Krystian Getinger"], // https://en.wikipedia.org/wiki/Stal Mielec ; https://pl.wikipedia.org/wiki/Stal Mielec
  "Pogoń Siedlce": ["Damian Szuprytowski"], // https://en.wikipedia.org/wiki/MKP Pogoń Siedlce ; https://pl.wikipedia.org/wiki/Pogoń Siedlce
  "Lechia Gdańsk": ["Rifet Kapić"], // https://en.wikipedia.org/wiki/Lechia Gdańsk ; https://pl.wikipedia.org/wiki/Lechia Gdańsk
  "Arka Gdynia": ["Vladislavs Gutkovskis"], // https://en.wikipedia.org/wiki/Arka Gdynia ; https://pl.wikipedia.org/wiki/Arka Gdynia
  "Bruk-Bet Termalica Nieciecza": ["Kamil Zapolnik"], // https://en.wikipedia.org/wiki/Bruk-Bet Termalica Nieciecza ; https://pl.wikipedia.org/wiki/Bruk-Bet Termalica Nieciecza
  "Unia Skierniewice": ["Mateusz Stępień"], // https://en.wikipedia.org/wiki/Unia Skierniewice ; https://pl.wikipedia.org/wiki/Unia Skierniewice
  "Warta Poznań": ["Leo Przybylak"], // https://en.wikipedia.org/wiki/Warta Poznań ; https://pl.wikipedia.org/wiki/Warta Poznań
  "Podbeskidzie Bielsko-Biała": ["Konrad Forenc"], // https://en.wikipedia.org/wiki/Podbeskidzie Bielsko-Biała ; https://pl.wikipedia.org/wiki/Podbeskidzie Bielsko-Biała
  "Olimpia Grudziądz": ["Dominik Frelek"], // https://en.wikipedia.org/wiki/Olimpia Grudziądz ; https://pl.wikipedia.org/wiki/Olimpia Grudziądz
  "Sandecja Nowy Sącz": ["Kamil Słaby"], // https://en.wikipedia.org/wiki/Sandecja Nowy Sącz ; https://pl.wikipedia.org/wiki/Sandecja Nowy Sącz
  "Chojniczanka Chojnice": ["Valērijs Šabala"], // https://en.wikipedia.org/wiki/Chojniczanka Chojnice ; https://pl.wikipedia.org/wiki/Chojniczanka Chojnice
  "Stal Stalowa Wola": ["Łukasz Furtak"], // https://en.wikipedia.org/wiki/Stal Stalowa Wola ; https://pl.wikipedia.org/wiki/Stal Stalowa Wola
  "Hutnik Kraków": ["Dawid Burka"], // https://en.wikipedia.org/wiki/Hutnik Kraków ; https://pl.wikipedia.org/wiki/Hutnik Kraków
  "Świt Szczecin": ["Kacper Wojdak"], // https://en.wikipedia.org/wiki/Świt Szczecin ; https://pl.wikipedia.org/wiki/Świt Szczecin
  "Sokół Kleczew": ["Jan Andrzejewski", "Adrian Lis"], // https://en.wikipedia.org/wiki/Sokół Kleczew ; https://pl.wikipedia.org/wiki/Sokół Kleczew
  "Górnik Łęczna": ["Paweł Jaroszyński"], // https://en.wikipedia.org/wiki/Górnik Łęczna ; https://pl.wikipedia.org/wiki/Górnik Łęczna
  "Znicz Pruszków": ["Jarosław Jach"], // https://en.wikipedia.org/wiki/Znicz Pruszków ; https://pl.wikipedia.org/wiki/Znicz Pruszków
  "GKS Tychy": ["Igor Łasicki", "Damian Kądzior"], // https://en.wikipedia.org/wiki/GKS Tychy ; https://pl.wikipedia.org/wiki/GKS Tychy
  "Zawisza Bydgoszcz": ["Maciej Kona"], // https://en.wikipedia.org/wiki/Zawisza Bydgoszcz ; https://pl.wikipedia.org/wiki/Zawisza Bydgoszcz
  "Lechia Zielona Góra": ["Jakub Bursztyn"], // https://en.wikipedia.org/wiki/Lechia Zielona Góra ; https://pl.wikipedia.org/wiki/Lechia Zielona Góra
  "Avia Świdnik": ["Wojciech Kalinowski", "Damian Zbozień", "Rafał Kursa"], // https://en.wikipedia.org/wiki/Avia Świdnik ; https://pl.wikipedia.org/wiki/Avia Świdnik
};
