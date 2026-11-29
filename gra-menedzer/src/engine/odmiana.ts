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
  Tatry: ["Tatr", "Tatrami"], Beskid: ["Beskidu", "Beskidem"], Pomorze: ["Pomorza", "Pomorzem"], Mazur: ["Mazura", "Mazurem"], Zawisza: ["Zawiszy", "Zawiszą"],
};

const PRZYMIOTNIKI = new Set(["Nowa", "Stara", "Wielka", "Mała", "Biała", "Czarna", "Zielona", "Górna", "Dolna", "Polska", "Złota", "Wola", "Ruda", "Rawa", "Nowy", "Stary"]);

/** Odmiana jednego wyrazu (gdy nie ma go w słowniku): tylko pewne wzorce rzeczowników żeńskich na -a. */
function wzorzec(w: string): [string, string] | null {
  if (SLOWNIK[w]) return SLOWNIK[w];
  // przymiotniki („Nowa Huta", „Biała Podlaska", „Polska…") — odmieniałyby się inaczej, więc zostawiamy
  if (PRZYMIOTNIKI.has(w) || /(owa|ska|cka|zka|ina|yna)$/.test(w)) return null;
  if (!/^[A-ZŁŚŻŹĆŃÓ][a-ząćęłńóśźż]+a$/.test(w)) return null; // tylko „Wyraz…a" (rzeczownik żeński)
  const narz = w.slice(0, -1) + "ą";
  const dop = /ia$/.test(w) ? w.slice(0, -1) + "i" : /[kg]a$/.test(w) ? w.slice(0, -1) + "i" : /(cz|sz|rz|ż|c|dz|j|l)a$/.test(w) ? w.slice(0, -1) + "y" : w.slice(0, -1) + "y";
  return [dop, narz];
}

function odmien(nazwa: string, i: 0 | 1): string {
  if (!nazwa) return nazwa;
  const sl = nazwa.split(" ");
  // pomiń skróty/liczby na początku (LKS, KS, GKS, MKS, „1920"…) — odmieniamy pierwszy „prawdziwy" wyraz, jeśli to rdzeń klubu
  let k = 0; while (k < sl.length - 1 && (/^[A-ZŁŚŻ0-9.\-]{2,}$/.test(sl[k]) || /^\d/.test(sl[k]))) k++;
  if (k > 0) return nazwa; // „LKS Wińsko", „KS Sparta" — zostawiamy (skrót jest nieodmienny, a resztę i tak czyta się poprawnie)
  const w = wzorzec(sl[0]);
  if (!w) return nazwa;
  const pierwszy = sl[0];
  sl[0] = w[i];
  // „Klasa okręgowa”, „Liga juniorów” — przymiotnik po rzeczowniku też się odmienia
  if ((pierwszy === "Klasa" || pierwszy === "Liga") && sl[1] && /^[a-ząćęłńóśźż]+a$/.test(sl[1])) sl[1] = sl[1].slice(0, -1) + (i === 0 ? "ej" : "ą");
  return sl.join(" ");
}
/** Dopełniacz nazwy klubu: „kibice Olimpii Godzięcin”, „do Wisły Kraków”. */
export const dopKlubu = (nazwa: string) => odmien(nazwa, 0);
/** Narzędnik nazwy klubu: „mecz z Olimpią Godzięcin”, „przewaga nad Koroną Kielce”. */
export const narzKlubu = (nazwa: string) => odmien(nazwa, 1);
