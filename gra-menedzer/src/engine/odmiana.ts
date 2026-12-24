// Odmiana nazw klubów (i lig) w zdaniach: dopełniacz („kibice Olimpii Godzięcin”) i narzędnik („mecz z Olimpią Godzięcin”).
// Odmieniamy tylko pierwszy wyraz nazwy (rdzeń klubu), miejscowość zostaje w mianowniku — jak w mowie potocznej i prasie.
// Skróty (LKS, KS, GKS…), liczby i nazwy nieznane zostają bez zmian (bezpieczniej niż zła końcówka).

/** Wyjątki i rdzenie męskie/mnogie: [dopełniacz, narzędnik]. */
const SLOWNIK: Record<string, [string, string]> = {
  Górnik: ["Górnika", "Górnikiem"], Ruch: ["Ruchu", "Ruchem"], Lech: ["Lecha", "Lechem"], Start: ["Startu", "Startem"],
  Sokół: ["Sokoła", "Sokołem"], Orzeł: ["Orła", "Orłem"], Piast: ["Piasta", "Piastem"], Hutnik: ["Hutnika", "Hutnikiem"],
  Zryw: ["Zrywu", "Zrywem"], Grom: ["Gromu", "Gromem"], Huragan: ["Huraganu", "Huraganem"], Orkan: ["Orkana", "Orkanem"],
  Znicz: ["Znicza", "Zniczem"], Jagiellonia: ["Jagiellonii", "Jagiellonią"], Widzew: ["Widzewa", "Widzewem"], Raków: ["Rakowa", "Rakowem"],
  Motor: ["Motoru", "Motorem"], Zagłębie: ["Zagłębia", "Zagłębiem"], Podbeskidzie: ["Podbeskidzia", "Podbeskidziem"], Śląsk: ["Śląska", "Śląskiem"],
  Ślęza: ["Ślęzy", "Ślęzą"], Pogoń: ["Pogoni", "Pogonią"], Stal: ["Stali", "Stalą"], Lechia: ["Lechii", "Lechią"],
  Czarni: ["Czarnych", "Czarnymi"], Błękitni: ["Błękitnych", "Błękitnymi"], Zieloni: ["Zielonych", "Zielonymi"], Biali: ["Białych", "Białymi"],
  Lotnik: ["Lotnika", "Lotnikiem"], Rolnik: ["Rolnika", "Rolnikiem"], Kolejarz: ["Kolejarza", "Kolejarzem"], Włókniarz: ["Włókniarza", "Włókniarzem"],
  Gwardia: ["Gwardii", "Gwardią"], Polonia: ["Polonii", "Polonią"], Olimpia: ["Olimpii", "Olimpią"], Victoria: ["Victorii", "Victorią"],
  Unia: ["Unii", "Unią"], Sparta: ["Sparty", "Spartą"], Wisła: ["Wisły", "Wisłą"], Odra: ["Odry", "Odrą"], Warta: ["Warty", "Wartą"],
  Iskra: ["Iskry", "Iskrą"], Korona: ["Korony", "Koroną"], Arka: ["Arki", "Arką"], Legia: ["Legii", "Legią"], Cracovia: ["Cracovii", "Cracovią"],
  Wierzyca: ["Wierzycy", "Wierzycą"], Pilica: ["Pilicy", "Pilicą"], Nida: ["Nidy", "Nidą"], Bóbr: ["Bobra", "Bobrem"], Dąb: ["Dębu", "Dębem"],
  Jeziorak: ["Jezioraka", "Jeziorakiem"], Chrobry: ["Chrobrego", "Chrobrym"], Wybrzeże: ["Wybrzeża", "Wybrzeżem"], Karpaty: ["Karpat", "Karpatami"],
  Zenit: ["Zenitu", "Zenitem"], Gryf: ["Gryfa", "Gryfem"], Bałtyk: ["Bałtyku", "Bałtykiem"], Radomiak: ["Radomiaka", "Radomiakiem"], Rekord: ["Rekordu", "Rekordem"],
  Wieczysta: ["Wieczystej", "Wieczystą"], Puszcza: ["Puszczy", "Puszczą"], Termalica: ["Termaliki", "Termaliką"], Garbarnia: ["Garbarni", "Garbarnią"], Granica: ["Granicy", "Granicą"],
  Płomień: ["Płomienia", "Płomieniem"], Promień: ["Promienia", "Promieniem"], Wicher: ["Wichru", "Wichrem"], Strzelec: ["Strzelca", "Strzelcem"],
  Żbik: ["Żbika", "Żbikiem"], Żubr: ["Żubra", "Żubrem"], Tur: ["Tura", "Turem"], Orlęta: ["Orląt", "Orlętami"], Sztorm: ["Sztormu", "Sztormem"],
  Jantar: ["Jantaru", "Jantarem"], Halny: ["Halnego", "Halnym"], Kujawiak: ["Kujawiaka", "Kujawiakiem"], Kormoran: ["Kormorana", "Kormoranem"],
  Lubuszanin: ["Lubuszanina", "Lubuszaninem"], Pomorzanin: ["Pomorzanina", "Pomorzaninem"], Sztygar: ["Sztygara", "Sztygarem"], Granit: ["Granitu", "Granitem"],
  Naprzód: ["Naprzodu", "Naprzodem"], Rozwój: ["Rozwoju", "Rozwojem"], Strażak: ["Strażaka", "Strażakiem"], Krakus: ["Krakusa", "Krakusem"], Jordan: ["Jordanu", "Jordanem"],
  Dunajec: ["Dunajca", "Dunajcem"], Gorce: ["Gorców", "Gorcami"], Sudety: ["Sudetów", "Sudetami"], Karkonosze: ["Karkonoszy", "Karkonoszami"], Kaszuby: ["Kaszub", "Kaszubami"],
  Mamry: ["Mamr", "Mamrami"], Talent: ["Talentu", "Talentem"], Progres: ["Progresu", "Progresem"], Gol: ["Gola", "Golem"], Junior: ["Juniora", "Juniorem"],
  Supraśl: ["Supraśla", "Supraślem"], Bug: ["Bugu", "Bugiem"], San: ["Sanu", "Sanem"], Wisłok: ["Wisłoka", "Wisłokiem"], Tanew: ["Tanwi", "Tanwią"], Wieprz: ["Wieprza", "Wieprzem"], Legion: ["Legionu", "Legionem"], Ner: ["Neru", "Nerem"], Świt: ["Świtu", "Świtem"], Granat: ["Granatu", "Granatem"],
  Tatry: ["Tatr", "Tatrami"], Beskid: ["Beskidu", "Beskidem"], Pomorze: ["Pomorza", "Pomorzem"], Mazur: ["Mazura", "Mazurem"], Zawisza: ["Zawiszy", "Zawiszą"],
  // Audyt 2026: nazwy, które wzorzec pomijał (końcówka -ina jak przymiotnik, liczba mnoga)
  Carina: ["Cariny", "Cariną"], Szombierki: ["Szombierek", "Szombierkami"], Wigry: ["Wigier", "Wigrami"], Żubry: ["Żubrów", "Żubrami"],
  Orły: ["Orłów", "Orłami"], Sokoły: ["Sokołów", "Sokołami"], Lwy: ["Lwów", "Lwami"], Wilki: ["Wilków", "Wilkami"], Rysie: ["Rysiów", "Rysiami"],
  Concordia: ["Concordii", "Concordią"], Kamionka: ["Kamionki", "Kamionką"], Szczakowianka: ["Szczakowianki", "Szczakowianką"],
  Noteć: ["Noteci", "Notecią"], Drwęca: ["Drwęcy", "Drwęcą"], Gwda: ["Gwdy", "Gwdą"], Rega: ["Regi", "Regą"], Wel: ["Welu", "Welem"],
  Ekolog: ["Ekologa", "Ekologiem"], Zamek: ["Zamku", "Zamkiem"], Błysk: ["Błysku", "Błyskiem"], Barycz: ["Baryczy", "Baryczą"], Igloopol: ["Igloopolu", "Igloopolem"], Wikęd: ["Wikędu", "Wikędem"],
  Stomil: ["Stomilu", "Stomilem"], Wilczek: ["Wilczka", "Wilczkiem"], Lewart: ["Lewartu", "Lewartem"],
  Szerszeń: ["Szerszenia", "Szerszeniem"], // Audyt 2026 r5
  Leśnik: ["Leśnika", "Leśnikiem"], Energetyk: ["Energetyka", "Energetykiem"], Stilon: ["Stilonu", "Stilonem"], Lider: ["Lidera", "Liderem"],
  Polonez: ["Poloneza", "Polonezem"], Ogniwo: ["Ogniwa", "Ogniwem"], Kłos: ["Kłosa", "Kłosem"], Jedność: ["Jedności", "Jednością"], Pionier: ["Pioniera", "Pionierem"],
  Zjednoczeni: ["Zjednoczonych", "Zjednoczonymi"], Budowlani: ["Budowlanych", "Budowlanymi"], Kryształ: ["Kryształu", "Kryształem"], Wiking: ["Wikinga", "Wikingiem"], Grunwald: ["Grunwaldu", "Grunwaldem"],
  Izolator: ["Izolatora", "Izolatorem"], Zdrój: ["Zdroju", "Zdrojem"], Strug: ["Strugu", "Strugiem"],
  Chrząszcz: ["Chrząszcza", "Chrząszczem"], Powiślak: ["Powiślaka", "Powiślakiem"], Małapanew: ["Małejpanwi", "Małąpanwią"],
  Chemik: ["Chemika", "Chemikiem"], Hetman: ["Hetmana", "Hetmanem"], Miedź: ["Miedzi", "Miedzią"], Star: ["Staru", "Starem"], Pogórze: ["Pogórza", "Pogórzem"],
  // Audyt 2026 r4: rdzenie klubów, które zostawały w mianowniku („z Podhale Nowy Targ”, „z Wiraż Chłopice”)
  Podhale: ["Podhala", "Podhalem"], "Bruk-Bet": ["Bruk-Betu", "Bruk-Betem"], "Pogoń-Sokół": ["Pogoni-Sokoła", "Pogonią-Sokołem"], Podlasie: ["Podlasia", "Podlasiem"], Wiślanie: ["Wiślan", "Wiślanami"], Lipno: ["Lipna", "Lipnem"], Pelikan: ["Pelikana", "Pelikanem"], Tempo: ["Tempa", "Tempem"],
  Poprad: ["Popradu", "Popradem"], Gwarek: ["Gwarka", "Gwarkiem"], Ursus: ["Ursusa", "Ursusem"], Lubań: ["Lubania", "Lubaniem"], "Polonia-Stal": ["Polonii-Stali", "Polonią-Stalą"], Dalin: ["Dalinu", "Dalinem"], Partyzant: ["Partyzanta", "Partyzantem"], Mieszko: ["Mieszka", "Mieszkiem"],
  Jaguar: ["Jaguara", "Jaguarem"], Broń: ["Broni", "Bronią"], Oskar: ["Oskara", "Oskarem"], Meblorz: ["Meblorza", "Meblorzem"], Gród: ["Grodu", "Grodem"], Powiśle: ["Powiśla", "Powiślem"], Amator: ["Amatora", "Amatorem"], Rodło: ["Rodła", "Rodłem"],
  Przebój: ["Przeboju", "Przebojem"], Narew: ["Narwi", "Narwią"], Przyszłość: ["Przyszłości", "Przyszłością"], Orion: ["Oriona", "Orionem"], Turbacz: ["Turbacza", "Turbaczem"], Zamczysko: ["Zamczyska", "Zamczyskiem"], Anioły: ["Aniołów", "Aniołami"], Góral: ["Górala", "Góralem"],
  Kabel: ["Kabla", "Kablem"], Łosoś: ["Łososia", "Łososiem"], Jastrząb: ["Jastrzębia", "Jastrzębiem"], Dolina: ["Doliny", "Doliną"], Mustang: ["Mustanga", "Mustangiem"], Łokietek: ["Łokietka", "Łokietkiem"], Parasol: ["Parasola", "Parasolem"], Drukarz: ["Drukarza", "Drukarzem"],
  Tygrys: ["Tygrysa", "Tygrysem"], Potok: ["Potoku", "Potokiem"], Ikar: ["Ikara", "Ikarem"], Kasztelan: ["Kasztelana", "Kasztelanem"], Dozamet: ["Dozametu", "Dozametem"], Plon: ["Plonu", "Plonem"], Proch: ["Prochu", "Prochem"], Spartak: ["Spartaka", "Spartakiem"],
  Szczyt: ["Szczytu", "Szczytem"], Żuławy: ["Żuław", "Żuławami"], Wrzos: ["Wrzosu", "Wrzosem"], Polesie: ["Polesia", "Polesiem"], Źródło: ["Źródła", "Źródłem"], Pasjonat: ["Pasjonata", "Pasjonatem"], Pniówek: ["Pniówka", "Pniówkiem"], Łęg: ["Łęgu", "Łęgiem"],
  Wierchy: ["Wierchów", "Wierchami"], Sygnał: ["Sygnału", "Sygnałem"], Przełęcz: ["Przełęczy", "Przełęczą"], Łużyce: ["Łużyc", "Łużycami"], Gladiator: ["Gladiatora", "Gladiatorem"], Słowianin: ["Słowianina", "Słowianinem"], Bór: ["Boru", "Borem"], Feniks: ["Feniksa", "Feniksem"],
  Błękit: ["Błękitu", "Błękitem"], Bizon: ["Bizona", "Bizonem"], Przełom: ["Przełomu", "Przełomem"], Bieszczady: ["Bieszczadów", "Bieszczadami"], Las: ["Lasu", "Lasem"], Żuraw: ["Żurawia", "Żurawiem"], Uran: ["Uranu", "Uranem"], Rybak: ["Rybaka", "Rybakiem"],
  Olimp: ["Olimpu", "Olimpem"], Gopło: ["Gopła", "Gopłem"], Twardy: ["Twardego", "Twardym"], Tajfun: ["Tajfunu", "Tajfunem"], Widok: ["Widoku", "Widokiem"], Cisy: ["Cisów", "Cisami"], Mazowsze: ["Mazowsza", "Mazowszem"], Okęcie: ["Okęcia", "Okęciem"],
  Złoci: ["Złotych", "Złotymi"], Koziołek: ["Koziołka", "Koziołkiem"], Przemysław: ["Przemysława", "Przemysławem"], Wiarusy: ["Wiarusów", "Wiarusami"], Sęp: ["Sępa", "Sępem"], Harnaś: ["Harnasia", "Harnasiem"], Wawel: ["Wawelu", "Wawelem"], Jurand: ["Juranda", "Jurandem"],
  Lew: ["Lwa", "Lwem"], Okręt: ["Okrętu", "Okrętem"], Grot: ["Grota", "Grotem"], Klon: ["Klonu", "Klonem"], Zalew: ["Zalewu", "Zalewem"], Drzewiarz: ["Drzewiarza", "Drzewiarzem"], Tytan: ["Tytana", "Tytanem"], Cyklon: ["Cyklonu", "Cyklonem"],
  Podgórki: ["Podgórek", "Podgórkami"], Skawianin: ["Skawianina", "Skawianinem"], // audyt r7 (poz. 292)
  Rapid: ["Rapidu", "Rapidem"], Opolanin: ["Opolanina", "Opolaninem"], Ślimak: ["Ślimaka", "Ślimakiem"], Herkules: ["Herkulesa", "Herkulesem"], Neptun: ["Neptuna", "Neptunem"], Wiraż: ["Wirażu", "Wirażem"],
};

const PRZYMIOTNIKI = new Set(["Nowa", "Stara", "Wielka", "Mała", "Biała", "Czarna", "Zielona", "Górna", "Dolna", "Polska", "Złota", "Wola", "Ruda", "Rawa", "Nowy", "Stary"]);

/** Odmiana jednego wyrazu (gdy nie ma go w słowniku): tylko pewne wzorce rzeczowników żeńskich na -a. */
function wzorzec(w: string): [string, string] | null {
  if (SLOWNIK[w]) return SLOWNIK[w];
  // przymiotniki („Nowa Huta", „Biała Podlaska", „Polska…") — odmieniałyby się inaczej, więc zostawiamy
  if (PRZYMIOTNIKI.has(w) || /(owa|ska|cka|zka|ina|yna)$/.test(w)) return null;
  // Audyt 2026: pewne wzorce męskie — „-iak” (Paszczyniak → Paszczyniaka, -iakiem) i „-owiec” (Borowiec → Borowca, Borowcem)
  if (/^[A-ZŁŚŻŹĆ][a-ząćęłńóśźż]+iak$/.test(w)) return [w + "a", w + "iem"];
  if (/^[A-ZŁŚŻŹĆ][a-ząćęłńóśźż]+[iy]k$/.test(w)) return [w + "a", w + "iem"]; // Skalnik, Kurpik, Energetyk
  if (/^[A-ZŁŚŻŹĆ][a-ząćęłńóśźż]+owiec$/.test(w)) return [w.slice(0, -3) + "ca", w.slice(0, -3) + "cem"];
  if (/^[A-ZŁŚŻŹĆ][a-ząćęłńóśźż]+anin$/.test(w)) return [w + "a", w + "em"]; // audyt r7: Skawianin, Opolanin, Lubuszanin → -a, -em
  if (!/^[A-ZŁŚŻŹĆŃÓ][a-ząćęłńóśźż]+a$/.test(w)) return null; // tylko „Wyraz…a" (rzeczownik żeński)
  const narz = w.slice(0, -1) + "ą";
  const dop = /[ij]a$/.test(w) ? w.slice(0, -1) + "i" : /[kg]a$/.test(w) ? w.slice(0, -1) + "i" : /(cz|sz|rz|ż|c|dz|j|l)a$/.test(w) ? w.slice(0, -1) + "y" : w.slice(0, -1) + "y";
  return [dop, narz];
}

function odmien(nazwa: string, i: 0 | 1): string {
  if (!nazwa) return nazwa;
  const sl = nazwa.split(" ");
  // pomiń skróty/liczby na początku (LKS, KS, GKS, MKS, „1920"…) — odmieniamy pierwszy „prawdziwy" wyraz, jeśli to rdzeń klubu
  // sesja 7 (2.1.23, zgłoszenie S3): przedrostek dyscypliny „Futsal” traktujemy jak skrót — „dla Futsal Wiary Lecha” (rdzeń się odmienia)
  let k = 0; while (k < sl.length - 1 && (/^[A-ZŁŚŻ0-9.\-]{2,}$/.test(sl[k]) || /^\d/.test(sl[k]) || sl[k] === "Futsal")) k++;
  // 2.1.20 (bramka LanguageTool): skrót zostaje, rdzeń po nim się odmienia — „dla MKS Gromu Michałowice”, „z TS Wisłą Limanowa”
  // (jak w prasie: „zawodnik MKS Pogoni Siedlce”); rdzeń nieznany („LKS Wińsko”, „GKS Katowice”) — bez zmian
  if (k > 0) { const w = wzorzec(sl[k]); if (!w || PRZYMIOTNIKI.has(sl[k])) return nazwa; sl[k] = w[i]; return sl.join(" "); }
  if (sl[0] === "Biały" && sl[1] === "Orzeł") { sl[0] = i === 0 ? "Białego" : "Białym"; sl[1] = i === 0 ? "Orła" : "Orłem"; return sl.join(" "); }
  if (sl[0] === "Białe" && sl[1] === "Orły") { sl[0] = i === 0 ? "Białych" : "Białymi"; sl[1] = i === 0 ? "Orłów" : "Orłami"; return sl.join(" "); }
  // audyt r8: przymiotnik na początku („Okocimski KS Brzesko”) — „kibice Okocimskiego KS Brzesko”, „z Okocimskim KS Brzesko”
  if (sl.length > 1 && /^\p{Lu}\p{Ll}+(sk|ck|dzk)i$/u.test(sl[0])) { sl[0] = sl[0].slice(0, -1) + (i === 0 ? "iego" : "im"); return sl.join(" "); }
  const w = wzorzec(sl[0]);
  if (!w) return nazwa;
  // Audyt 2026: „Orzeł Biały” / „Biały Orzeł” — przymiotnik odmienia się razem z rdzeniem
  if (sl[0] === "Orzeł" && sl[1] === "Biały") { sl[0] = w[i]; sl[1] = i === 0 ? "Białego" : "Białym"; return sl.join(" "); }
  const pierwszy = sl[0];
  sl[0] = w[i];
  if (pierwszy === "Bruk-Bet" && sl[1] === "Termalica") sl[1] = SLOWNIK.Termalica[i]; // „z Bruk-Betem Termaliką Nieciecza”
  // „Klasa okręgowa”, „Liga juniorów” — przymiotnik po rzeczowniku też się odmienia
  if ((pierwszy === "Klasa" || pierwszy === "Liga") && sl[1] && /^[a-ząćęłńóśźż]+a$/.test(sl[1])) sl[1] = sl[1].slice(0, -1) + (i === 0 ? "ej" : "ą");
  return sl.join(" ");
}
/** Dopełniacz nazwy klubu: „kibice Olimpii Godzięcin”, „do Wisły Kraków”. */
export const dopKlubu = (nazwa: string) => odmien(nazwa, 0);
/** Narzędnik nazwy klubu: „mecz z Olimpią Godzięcin”, „przewaga nad Koroną Kielce”. */
export const narzKlubu = (nazwa: string) => odmien(nazwa, 1);
/** Przyimek „z/ze” przed narzędnikiem: „ze Stalą”, „ze Szczecinem”, „ze Zniczem”, ale „z Wisłą”, „z Szerszeniem” (sz + samogłoska), „z Legią” (PWN: „ze” przed s-, z-, ś-, ź-, ż- + spółgłoska i przed mn-). */
export const zZe = (wyraz: string, duza = false) => {
  const ze = (/^sz/i.test(wyraz) ? /^sz[^aeiouyąęó\s.-]/i.test(wyraz) : /^(s|z|ś|ż|ź)[^aeiouyąęó\s.-]/i.test(wyraz)) || /^(mn|lw)/i.test(wyraz); // „ze Lwem”, „ze mną”
  return `${duza ? (ze ? "Ze" : "Z") : ze ? "ze" : "z"} ${wyraz}`;
};
/** „z Legią Warszawa” / „ze Stalą Mielec” — narzędnik nazwy klubu z właściwym przyimkiem. */
export const zKlubem = (nazwa: string, duza = false) => zZe(narzKlubu(nazwa), duza);
/** „z Legii Warszawa” / „ze Stali Mielec” — dopełniacz nazwy klubu z właściwym przyimkiem (skąd?). */
export const zKlubu = (nazwa: string, duza = false) => zZe(dopKlubu(nazwa), duza);

// ——— Odmiana imion i nazwisk (mężczyźni: zawodnicy, trenerzy, działacze) ———
// Odmieniamy tylko polskie, pewne wzorce; nazwiska obce i nieregularne zostają w mianowniku (bezpieczniej niż zła końcówka).
const IMIE_WYJ: Record<string, [string, string]> = {
  Paweł: ["Pawła", "Pawłem"], Marek: ["Marka", "Markiem"], Jacek: ["Jacka", "Jackiem"], Bartek: ["Bartka", "Bartkiem"], Franek: ["Franka", "Frankiem"],
  Antek: ["Antka", "Antkiem"], Józef: ["Józefa", "Józefem"], Karol: ["Karola", "Karolem"], Wojciech: ["Wojciecha", "Wojciechem"], Bogusław: ["Bogusława", "Bogusławem"],
  Jerzy: ["Jerzego", "Jerzym"], Antoni: ["Antoniego", "Antonim"], Ignacy: ["Ignacego", "Ignacym"], Kuba: ["Kuby", "Kubą"], Lew: ["Lwa", "Lwem"],
};
function odmienImie(w: string, i: 0 | 1): string {
  if (IMIE_WYJ[w]) return IMIE_WYJ[w][i];
  if (/^[A-ZŁŚŻŹĆ][a-ząćęłńóśźż]+$/.test(w) === false) return w;
  if (/a$/.test(w)) return w; // imiona na -a (rzadkie u mężczyzn, częste u kobiet) — bez zmian
  if (/[yi]$/.test(w)) return i === 0 ? w + "ego" : w + "m";
  // ruchome e w zdrobnieniach i imionach na -ek: Czesiek → Cześka, Rysiek → Ryśka, Heniek → Heńka, Zdzisiek → Zdziśka
  { const m = /^(.*?)(dz|[szcn])iek$/.exec(w); if (m) { const r = m[1] + MIEKCZ[m[2]] + "k"; return i === 0 ? r + "a" : r + "iem"; } }
  // Leszek → Leszka, Marek → Marka, Jacek → Jacka, Franciszek → Franciszka, Wojtek → Wojtka, Zbyszek → Zbyszka
  if (/[^aeiouyąęó]ek$/.test(w) && w.length > 3) { const r = w.slice(0, -2) + "k"; return i === 0 ? r + "a" : r + "iem"; }
  if (/[kg]$/.test(w)) return i === 0 ? w + "a" : w + "iem";
  if (/[bcćdfhjlłmnńprsśtwzźż]$/.test(w)) return i === 0 ? w + "a" : w + "em";
  return w;
}
/** Nazwiska nieregularne (ruchome e z wymianą, ą→ę): [dopełniacz, narzędnik]. */
const NAZW_WYJ: Record<string, [string, string]> = {
  Dąb: ["Dęba", "Dębem"], Gołąb: ["Gołębia", "Gołębiem"], Jastrząb: ["Jastrzębia", "Jastrzębiem"], Ząb: ["Zęba", "Zębem"], Lew: ["Lwa", "Lwem"],
  Wróbel: ["Wróbla", "Wróblem"], Węgiel: ["Węgla", "Węglem"], Kozioł: ["Kozła", "Kozłem"], Kocioł: ["Kotła", "Kotłem"], Kowal: ["Kowala", "Kowalem"],
  Kwiecień: ["Kwietnia", "Kwietniem"], Pierścień: ["Pierścienia", "Pierścieniem"], Jeleń: ["Jelenia", "Jeleniem"], Kisiel: ["Kisiela", "Kisielem"],
  Szczygieł: ["Szczygła", "Szczygłem"], Wieprzek: ["Wieprzka", "Wieprzkiem"], Owies: ["Owsa", "Owsem"], Pies: ["Psa", "Psem"], Mech: ["Mchu", "Mchem"],
  Orzeł: ["Orła", "Orłem"], Kocieł: ["Kotła", "Kotłem"], Mróz: ["Mroza", "Mrozem"], Sokół: ["Sokoła", "Sokołem"], Kłós: ["Kłosa", "Kłosem"],
  Bór: ["Bora", "Borem"], Dziób: ["Dzioba", "Dziobem"], Gród: ["Grodu", "Grodem"], Wół: ["Wołu", "Wołem"], Dół: ["Doła", "Dołem"],
};
const MIEKCZ: Record<string, string> = { s: "ś", z: "ź", c: "ć", n: "ń", dz: "dź" };
/** Ruchome e w nazwiskach: -ień, -ieł/-eł, -iec/-ec. null — wzorzec nie pasuje. */
function ruchomeE(w: string): { d: string; n: string } | null {
  let m = /^(.*[^aeiouyąęól])ień$/.exec(w); // Stępień → Stępnia, Grzesień → Grześnia
  if (m) { const r = m[1].replace(/(dz|[szcn])$/, (x) => MIEKCZ[x] ?? x) + "n"; return { d: r + "ia", n: r + "iem" }; }
  m = /^(.*[^aeiouyąęó])i?eł$/.exec(w); // Kozieł → Kozła, Orzeł → Orła, Gaweł → Gawła
  if (m && w.length > 3) return { d: m[1] + "ła", n: m[1] + "łem" };
  m = /^(.*[^aeiouyąęó])iec$/.exec(w); // Kosiec → Kośca, Marciniec → Marcińca
  if (m) { const r = m[1].replace(/(dz|[szcn])$/, (x) => MIEKCZ[x] ?? x); return { d: r + "ca", n: r + "cem" }; }
  m = /^(.*[^aeiouyąęó])ec$/.exec(w); // Kowalec → Kowalca, Szwec → Szwca
  if (m && w.length > 3) return { d: m[1] + "ca", n: m[1] + "cem" };
  return null;
}
function odmienNazwisko(w: string, i: 0 | 1): string {
  if (w.includes("-")) return w.split("-").map((x) => odmienNazwisko(x, i)).join("-");
  if (!/^[A-ZŁŚŻŹĆ][a-ząćęłńóśźż]+$/.test(w)) return w;
  if (/(ski|cki|dzki)$/.test(w)) return i === 0 ? w.slice(0, -1) + "iego" : w + "m";
  if (NAZW_WYJ[w]) return NAZW_WYJ[w][i];
  if (/[^aeiouyąęó][yi]$/.test(w) && w.length > 3) return i === 0 ? w.slice(0, -1) + (/[kg]i$/.test(w) ? "iego" : "ego") : w + "m"; // przymiotnikowe: Wesoły → Wesołego, Długi → Długiego
  // ruchome e: Stępień → Stępnia, Grzesień → Grześnia, Kozieł → Kozła, Orzeł → Orła, Kowalec → Kowalca, Kosiec → Kośca
  { const r = ruchomeE(w); if (r) return i === 0 ? r.d : r.n; }
  if (/(ew|ąb|ęb)$/.test(w)) return w; // Lew, Dąb… (pewne formy tylko ze słownika NAZW_WYJ)
  if (/ów$/.test(w)) return w; // Pawłów… — bez ryzyka (wymiany ó→o: Mróz → Mroza, Sokół → Sokoła — tylko ze słownika NAZW_WYJ; Król → Króla bez wymiany)
  // miękkie zakończenia: Kmieć → Kmiecia, Łabędź → Łabędzia, Jeleń → Jelenia, Gąś → Gąsia
  { const m = /(dź|ć|ń|ś|ź)$/.exec(w); if (m) { const rdz = w.slice(0, -m[1].length) + ({ "dź": "dzi", "ć": "ci", "ń": "ni", "ś": "si", "ź": "zi" } as Record<string, string>)[m[1]]; return i === 0 ? rdz + "a" : rdz + "em"; } }
  if (/ia$/.test(w)) return i === 0 ? w.slice(0, -1) : w.slice(0, -1) + "ą"; // Kandzia → Kandzi, Kandzią
  if (/[kg]a$/.test(w)) return i === 0 ? w.slice(0, -1) + "i" : w.slice(0, -1) + "ą"; // Kamińska? (żeńskie -ska wyżej), Wilga → Wilgi
  if (/[lj]a$/.test(w)) return i === 0 ? w.slice(0, -1) + "i" : w.slice(0, -1) + "ą"; // Kubala → Kubali
  if (/[^i]a$/.test(w)) return i === 0 ? w.slice(0, -1) + "y" : w.slice(0, -1) + "ą"; // Zawisza → Zawiszy, Kubala → Kubali? (zostaje -y) // ruchome e / wymiany (Kozieł, Wróbel…) — bez ryzyka
  if (/[^aeiouyąęó]ek$/.test(w)) { const rdz = w.slice(0, -2) + "k"; return i === 0 ? rdz + "a" : rdz + "iem"; } // Wieczorek → Wieczorka
  if (/[kg]$/.test(w)) return i === 0 ? w + "a" : w + "iem";
  if (/(cz|sz|rz|ż|dż|c|dz)$/.test(w)) return i === 0 ? w + "a" : w + "em";
  if (/[bdfhjlłmnprstwz]$/.test(w)) return i === 0 ? w + "a" : w + "em";
  return w;
}
type Osoba = { imie: string; nazwisko: string; kraj?: string };
/** Odmiana obcego imienia/nazwiska (audyt r7, poz. 292: „Licytację o Marco Komenda”): tylko pewne wzorce w samych literach
 *  łacińskich — końcówka -a (Komenda → Komendy/Komendą/Komendę), -o po spółgłosce poza -io (Marco → Marca, Pablo → Pablem)
 *  i spółgłoska twarda (Smith → Smitha/Smithem). Końcówki samogłoskowe (-e, -i, -y, -u, -io), znaki diakrytyczne — bez zmian.
 *  p: 0 = dopełniacz, 1 = narzędnik, 2 = biernik. */
function odmienObce(w: string, p: 0 | 1 | 2): string {
  if (!/^[A-Z][a-z]+$/.test(w) || w.length < 3) return w;
  if (/[^aeouy]a$/.test(w)) { const r = w.slice(0, -1); return p === 2 ? r + "ę" : p === 1 ? r + "ą" : r + (/[kglj]$|i$/.test(r) ? "i" : "y"); }
  if (/[^aeiouy]o$/.test(w) && w.length >= 4) { const r = w.slice(0, -1); return p === 1 ? (/[ckg]$/.test(r) ? r.replace(/c$/, "k") + "iem" : r + "em") : r + "a"; }
  if (/[bdfhklmnprstvwxz]$/.test(w)) return p === 1 ? w + (/[kg]$/.test(w) ? "iem" : "em") : w + "a";
  return w;
}
const obca = (o: Osoba) => !!o.kraj && o.kraj !== "Polska";
const odmienObca = (o: Osoba, p: 0 | 1 | 2) => {
  const n = o.nazwisko.split("-").map((x) => odmienObce(x, p)).join("-");
  return n === o.nazwisko ? dwa(o.imie, o.nazwisko) : dwa(o.imie ? odmienObce(o.imie, p) : "", n); // nieodmienne nazwisko (Novák) — całość w mianowniku
};
// Audyt 2026: pseudonim bez imienia (imie = "", np. „Nono”) — bez podwójnej spacji („Licytację o  Nono”).
const dwa = (a: string, b: string) => (a ? `${a} ${b}` : b);
const odmienOsobe = (o: Osoba, i: 0 | 1) => obca(o) ? odmienObca(o, i) : dwa(o.imie ? odmienImie(o.imie, i) : "", odmienNazwisko(o.nazwisko, i));
/** Dopełniacz imienia i nazwiska: „transfer Jana Wieczorka”. Cudzoziemcy — tylko pewne wzorce (odmienObce). */
export const dopOsoby = (o: Osoba) => odmienOsobe(o, 0);
/** Narzędnik imienia i nazwiska: „rozmowy z Janem Wieczorkiem”. Cudzoziemcy — tylko pewne wzorce (odmienObce). */
export const narzOsoby = (o: Osoba) => odmienOsobe(o, 1);
/** Biernik („licytacja o Michała Kozajdę”, „oferta za Kubę Zawiszę”): u mężczyzn = dopełniacz, poza wyrazami na -a (Kozajda → Kozajdę). */
const bier1 = (w: string, nazw: boolean): string => {
  if (nazw && w.includes("-")) return w.split("-").map((x) => bier1(x, true)).join("-");
  if (/^[A-ZŁŚŻŹĆ][a-ząćęłńóśźż]+a$/.test(w) && !/(ska|cka|dzka)$/.test(w)) return w.slice(0, -1) + "ę";
  return nazw ? odmienNazwisko(w, 0) : odmienImie(w, 0);
};
export const bierOsoby = (o: Osoba) => obca(o) ? odmienObca(o, 2) : dwa(o.imie ? bier1(o.imie, false) : "", bier1(o.nazwisko, true));

/** „Jan Kowalski”, a dla zawodników z jednym członem (pseudonimy: Josema, Luquinhas — imie = "") samo „Josema” — bez podwójnej spacji. */
export const imieINazwisko = (o: { imie?: string | null; nazwisko?: string | null }): string => [o.imie?.trim(), o.nazwisko?.trim()].filter(Boolean).join(" "); // Audyt 2026: pseudonim z imieniem " " dawał „Powrót:  Luquinhas”
/** „J. Kowalski”; pseudonim bez inicjału („Josema”, nie „undefined. Josema”). */
export const inicjalINazwisko = (o: { imie?: string | null; nazwisko?: string | null }): string => (o.imie ? `${o.imie[0]}. ${o.nazwisko ?? ""}`.trim() : o.nazwisko ?? "");

/** Biernik nazwy klubu („pokonał Swornicę Czarnowąsy”, „Legię Warszawa”): pewny tylko dla rdzeni żeńskich na -a (odmienianych w narzędniku na -ą);
 *  męskie i mnogie zostają w mianowniku („pokonał Raków”, „Wigry”) — bezpieczniej niż „Rakowa”. */
export const bierKlubu = (nazwa: string): string => {
  const [w, ...r] = nazwa.split(" ");
  if (/^[A-ZŁŚŻŹĆ][a-ząćęłńóśźż]+a$/.test(w) && narzKlubu(nazwa).split(" ")[0].endsWith("ą")) return [w.slice(0, -1) + "ę", ...r].join(" ");
  return nazwa;
};
