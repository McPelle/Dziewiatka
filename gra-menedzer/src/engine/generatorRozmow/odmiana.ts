// Odmiana przez przypadki na potrzeby generatora rozmów: imiona, nazwiska, kluby, miejscowości, zdrobnienia, ksywki.
// Zasada: odmieniamy tylko to, czego jesteśmy pewni. Gdy wzorzec jest niepewny, funkcja zwraca null —
// gramatyka wybierze wtedy inny wariant zdania (z mianownikiem), zamiast wstawić złą końcówkę.

export type Przyp = "M" | "D" | "C" | "B" | "N" | "Ms" | "W";
type Formy = [string, string, string, string, string]; // D, C, B, N, Ms
const IDX: Record<Exclude<Przyp, "M" | "W">, number> = { D: 0, C: 1, B: 2, N: 3, Ms: 4 };

// ——— imiona ———
const IMIONA_M: Record<string, Formy & { w?: string }> = {} as never;
const IM: Record<string, [string, string, string, string, string, string]> = {
  // D, C, B, N, Ms, W
  Paweł: ["Pawła", "Pawłowi", "Pawła", "Pawłem", "Pawle", "Pawle"],
  Marek: ["Marka", "Markowi", "Marka", "Markiem", "Marku", "Marku"],
  Jacek: ["Jacka", "Jackowi", "Jacka", "Jackiem", "Jacku", "Jacku"],
  Bartek: ["Bartka", "Bartkowi", "Bartka", "Bartkiem", "Bartku", "Bartku"],
  Franek: ["Franka", "Frankowi", "Franka", "Frankiem", "Franku", "Franku"],
  Antek: ["Antka", "Antkowi", "Antka", "Antkiem", "Antku", "Antku"],
  Tomek: ["Tomka", "Tomkowi", "Tomka", "Tomkiem", "Tomku", "Tomku"],
  Wojtek: ["Wojtka", "Wojtkowi", "Wojtka", "Wojtkiem", "Wojtku", "Wojtku"],
  Janek: ["Janka", "Jankowi", "Janka", "Jankiem", "Janku", "Janku"],
  Maciek: ["Maćka", "Maćkowi", "Maćka", "Maćkiem", "Maćku", "Maćku"],
  Kuba: ["Kuby", "Kubie", "Kubę", "Kubą", "Kubie", "Kuba"],
  Jerzy: ["Jerzego", "Jerzemu", "Jerzego", "Jerzym", "Jerzym", "Jerzy"],
  Antoni: ["Antoniego", "Antoniemu", "Antoniego", "Antonim", "Antonim", "Antoni"],
  Ignacy: ["Ignacego", "Ignacemu", "Ignacego", "Ignacym", "Ignacym", "Ignacy"],
  Ksawery: ["Ksawerego", "Ksaweremu", "Ksawerego", "Ksawerym", "Ksawerym", "Ksawery"],
  Józef: ["Józefa", "Józefowi", "Józefa", "Józefem", "Józefie", "Józefie"],
  Piotr: ["Piotra", "Piotrowi", "Piotra", "Piotrem", "Piotrze", "Piotrze"],
  Lew: ["Lwa", "Lwu", "Lwa", "Lwem", "Lwie", "Lwie"],
};
void IMIONA_M;

/** Miejscownik/wołacz rdzenia męskiego zakończonego spółgłoską (Adam → Adamie, Wiktor → Wiktorze, Kamil → Kamilu). */
function msMeski(t: string): string | null {
  if (/(k|g|ch)$/.test(t)) return t + "u";
  if (/(cz|sz|rz|ż|dż|dz|c|j|l)$/.test(t)) return t + "u";
  if (/ń$/.test(t)) return t.slice(0, -1) + "niu";
  if (/ś$/.test(t)) return t.slice(0, -1) + "siu";
  if (/ć$/.test(t)) return t.slice(0, -1) + "ciu";
  if (/ź$/.test(t)) return t.slice(0, -1) + "ziu";
  if (/st$/.test(t)) return t.slice(0, -2) + "ście";
  if (/zd$/.test(t)) return t.slice(0, -2) + "ździe";
  if (/sł$/.test(t)) return t.slice(0, -2) + "śle";
  if (/t$/.test(t)) return t.slice(0, -1) + "cie";
  if (/d$/.test(t)) return t.slice(0, -1) + "dzie";
  if (/r$/.test(t)) return t.slice(0, -1) + "rze";
  if (/ł$/.test(t)) return t.slice(0, -1) + "le";
  if (/s$/.test(t)) return t.slice(0, -1) + "sie";
  if (/z$/.test(t)) return t.slice(0, -1) + "zie";
  if (/[nmpbwf]$/.test(t)) return t + "ie";
  return null;
}
/** Rdzeń z „ruchomym e” (Marek → Mark-, Wieczorek → Wieczork-, Krawiec → Krawc-). */
function rdzenRuchome(w: string): string {
  // pkt 47 (Morfeusz 2/SGJP): Olek → Olka, Biniek → Bińka, Kosiek → Kośka, Chowaniec → Chowańca, Wróbel → Wróbla, Sopel → Sopla
  const MIEKKIE: Record<string, string> = { n: "ń", s: "ś", c: "ć", z: "ź" };
  if (/[nscz]iek$/.test(w) && w.length > 4) return w.slice(0, -4) + MIEKKIE[w[w.length - 4]] + "k";
  if (/niec$/.test(w) && w.length > 5) return w.slice(0, -4) + "ńc";
  if (/[bp]el$/.test(w) && w.length > 4) return w.slice(0, -2) + "l";
  if (/[^aeiouyąęó]ek$/.test(w) && w.length >= 4) return w.slice(0, -2) + "k";
  if (/ieł$/.test(w)) return w.slice(0, -3) + "ł";
  if (/[^i]eł$/.test(w) && w.length > 4) return w.slice(0, -2) + "ł";
  if (/[^i]ec$/.test(w) && w.length > 4) return w.slice(0, -2) + "c";
  if (/iec$/.test(w) && w.length > 5) return w.slice(0, -3) + "c";
  if (/ó[bcdfghjkłmnprstwzż]$/.test(w) && w.length <= 6 && !/^(Król|Wójt|Gród)$/.test(w)) return w.replace(/ó([^ó]*)$/, "o$1"); // Mróz → Mroza; Król → Króla (bez wymiany)
  return w;
}
/** Odmiana rzeczownika męskiego zakończonego spółgłoską (osoba): D, C, B, N, Ms. */
function meskiOsobowy(w: string): Formy | null {
  if (/(ą|ę)[^aeiouyąęó]$/.test(w)) return null; // Dąb, Gołąb — wymiany ą→ę: nie ryzykujemy
  const r = rdzenRuchome(w);
  const ms = msMeski(r) ?? (/[bcdfghjklłmnprstvwxzčřšžťďňľ]$/i.test(r) ? "" : null);
  if (ms == null) return null;
  const n = /(k|g)$/.test(r) ? r + "iem" : r + "em";
  const c = /(ń)$/.test(r) ? r.slice(0, -1) + "niowi" : /ś$/.test(r) ? r.slice(0, -1) + "siowi" : /ź$/.test(r) ? r.slice(0, -1) + "ziowi" : /ć$/.test(r) ? r.slice(0, -1) + "ciowi" : r + "owi";
  const d = /ń$/.test(r) ? r.slice(0, -1) + "nia" : /ś$/.test(r) ? r.slice(0, -1) + "sia" : /ć$/.test(r) ? r.slice(0, -1) + "cia" : /ź$/.test(r) ? r.slice(0, -1) + "zia" : r + "a";
  const nn = /ń$/.test(r) ? r.slice(0, -1) + "niem" : /ś$/.test(r) ? r.slice(0, -1) + "siem" : /ć$/.test(r) ? r.slice(0, -1) + "ciem" : /ź$/.test(r) ? r.slice(0, -1) + "ziem" : n;
  return [d, c, d, nn, ms];
}
/** Celownik / miejscownik rzeczownika na -a (Anna → Annie, Monika → Monice, Zawisza → Zawiszy). */
function cmsA(w: string): string | null {
  const t = w.slice(0, -1);
  if (/(n|c|s|z)ia$/.test(w)) return t; // zmiękczenie zapisane „i”: Bochnia → Bochni, Kania → Kani (Morfeusz 2/SGJP — pkt 47)
  if (/[aeiouyąęó]ja$/.test(w)) return w.slice(0, -2) + "i"; // Soja → Soi, Zieja → Ziei, Suleja → Sulei (SGJP)
  if (/(ia|ja)$/.test(w)) return w.endsWith("ja") ? t + "i" : t + "i";
  if (/(cz|sz|rz|ż|dż|dz|c|l|j|ń|ś|ć|ź)a$/.test(w)) return t.replace(/ń$/, "ni").replace(/ś$/, "si").replace(/ć$/, "ci").replace(/ź$/, "zi") + (/(l|j)$/.test(t) ? "i" : /[ńśćź]$/.test(t) ? "" : "y");
  if (/ka$/.test(w)) return t.slice(0, -1) + "ce";
  if (/ga$/.test(w)) return t.slice(0, -1) + "dze";
  if (/cha$/.test(w)) return t.slice(0, -2) + "sze";
  if (/sta$/.test(w)) return t.slice(0, -2) + "ście";
  if (/sła$/.test(w)) return t.slice(0, -2) + "śle";
  if (/ta$/.test(w)) return t.slice(0, -1) + "cie";
  if (/da$/.test(w)) return t.slice(0, -1) + "dzie";
  if (/ra$/.test(w)) return t.slice(0, -1) + "rze";
  if (/ła$/.test(w)) return t.slice(0, -1) + "le";
  if (/sa$/.test(w)) return t.slice(0, -1) + "sie";
  if (/za$/.test(w)) return t.slice(0, -1) + "zie";
  if (/[nmpbwf]a$/.test(w)) return t + "ie";
  return null;
}
/** Dopełniacz rzeczownika na -a (Anna → Anny, Monika → Moniki, Maria → Marii). */
function dopA(w: string): string {
  const t = w.slice(0, -1);
  if (/(n|c|s|z)ia$/.test(w)) return t; // Bochnia → Bochni, Spójnia → Spójni (nie „Spójnii”)
  if (/[aeiouyąęó]ja$/.test(w)) return w.slice(0, -2) + "i"; // Soja → Soi (nie „Soji”)
  if (/(ia|ja)$/.test(w)) return t + "i";
  if (/[kg]a$/.test(w)) return t + "i";
  if (/(l|j)a$/.test(w)) return t + "i";
  if (/[ńśćź]a$/.test(w)) return t.replace(/ń$/, "ni").replace(/ś$/, "si").replace(/ć$/, "ci").replace(/ź$/, "zi");
  return t + "y";
}
function rzeczownikA(w: string): Formy | null {
  const cms = cmsA(w);
  if (!cms) return null;
  const t = w.slice(0, -1);
  return [dopA(w), cms, t + "ę", t + "ą", cms];
}

/** Polskie imiona męskie na -y — odmiana przymiotnikowa (Cezary, Cezarego, Cezaremu, Cezarym); pozostałe na -y to obce (Jeremy'ego). */
const POLSKIE_NA_Y = new Set(["Cezary", "Ignacy", "Jerzy", "Bonifacy", "Hilary", "Makary", "Walery", "Ksawery", "Teodozy", "Gerwazy", "Protazy"]);

const SLOWO = /^[A-ZŁŚŻŹĆÓĄĘŃČŘŠŽÁÉÍÚ][a-ząćęłńóśźżéáíóúčřšžěůňťďý]+$/;

/** Odmiana imienia. Zwraca null, gdy niepewna. */
export function imieP(imie: string, p: Przyp, plec: "M" | "K" = "M"): string | null {
  if (p === "M") return imie;
  const w = imie.trim().split(/\s+/)[0];
  const sl = IM[w];
  if (sl) return p === "W" ? sl[5] : sl[IDX[p]];
  if (!SLOWO.test(w)) return p === "W" ? w : null;
  if (plec === "K") {
    if (!w.endsWith("a")) return w; // Carmen, Ingrid — nieodmienne
    const f = rzeczownikA(w);
    if (!f) return null;
    if (p === "W") return w.slice(0, -1) + (/(ia|ja)$/.test(w) ? "o" : "o");
    return f[IDX[p]];
  }
  if (POLSKIE_NA_Y.has(w)) { const r = w.slice(0, -1); const f: Formy = [r + "ego", r + "emu", r + "ego", r + "ym", r + "ym"]; return p === "W" ? w : f[IDX[p]]; } // Cezary → Cezarego (SGJP)
  if (/y$/.test(w)) { const f: Formy = [w + "'ego", w + "'emu", w + "'ego", w + "m", w + "m"]; return p === "W" ? w : f[IDX[p]]; } // Jeremy'ego, Danny'emu
  if (/li$/.test(w)) { const r = w.slice(0, -1); const f: Formy = [r + "ego", r + "emu", r + "ego", w + "m", w + "m"]; return p === "W" ? w : f[IDX[p]]; } // Marceli → Marcelego (SGJP)
  if (/i$/.test(w)) { const f: Formy = [w + "ego", w + "emu", w + "ego", w + "m", w + "m"]; return p === "W" ? w : f[IDX[p]]; }
  if (/a$/.test(w)) { const f = rzeczownikA(w); if (!f) return null; return p === "W" ? w : f[IDX[p]]; }
  if (/[eouáéíóú]$/.test(w)) return w; // Dante, Mario, Hugo — nieodmienne w mowie
  const f = meskiOsobowy(w);
  if (!f) return null;
  if (p === "W") return f[4] || w;
  return f[IDX[p]] || null;
}

/** Odmiana nazwiska (także obcych zakończonych spółgłoską — tak mówi się w szatni i w mediach). */
export function nazwiskoP(nazwisko: string, p: Przyp, plec: "M" | "K" = "M"): string | null {
  if (p === "M") return nazwisko;
  if (nazwisko.includes("-")) {
    const cz = nazwisko.split("-").map((x) => nazwiskoP(x, p, plec));
    return cz.some((x) => x == null) ? null : cz.join("-");
  }
  const w = nazwisko.trim();
  if (!/^[A-ZŁŚŻŹĆÓĄĘŃČŘŠŽÁÉÍÚÖÜ][a-ząćęłńóśźżéáíóúöüäåøæčřšžěůňťďľĺý]+$/.test(w)) return p === "W" ? w : null;
  if (plec === "K") {
    if (/(ska|cka|dzka)$/.test(w)) { const t = w.slice(0, -1); const f: Formy = [t + "iej", t + "iej", t + "ą", t + "ą", t + "iej"]; return p === "W" ? w : f[IDX[p]]; }
    if (/(na|wa|ła)$/.test(w) && /(owa|ewa|na)$/.test(w)) { const t = w.slice(0, -1); const f: Formy = [t + "ej", t + "ej", t + "ą", t + "ą", t + "ej"]; return p === "W" ? w : f[IDX[p]]; }
    if (w.endsWith("a")) { const f = rzeczownikA(w); return f ? (p === "W" ? w : f[IDX[p]]) : null; }
    return w; // nazwiska żeńskie na spółgłoskę — nieodmienne
  }
  if (p === "W") return w; // do mężczyzn po nazwisku mówi się w mianowniku („Nowak, chodź tu”)
  if (/(ski|cki|dzki)$/.test(w)) { const t = w.slice(0, -1); const f: Formy = [t + "iego", t + "iemu", t + "iego", w + "m", w + "m"]; return f[IDX[p]]; }
  if (/[^aeiouy](ny|ty|ły|wy|ry|ży|chy|dy|by)$/.test(w) && w.length >= 4) { const t = w.slice(0, -1); const f: Formy = [t + "ego", t + "emu", t + "ego", t + "ym", t + "ym"]; return f[IDX[p]]; }
  if (/[eiouy]$/.test(w)) return w; // Moutinho, Yegbe, Rossi — nieodmienne
  if (w.endsWith("a")) { const f = rzeczownikA(w); return f ? f[IDX[p]] : null; }
  if (/(x|q)$/.test(w)) return null;
  const f = meskiOsobowy(w);
  return f && f[IDX[p]] ? f[IDX[p]] : null;
}

// ——— zdrobnienia i ksywki (szatnia) ———
const ZDROBNIENIA: Record<string, string[]> = {
  Mateusz: ["Mati", "Mateo"], Jakub: ["Kuba", "Kuba"], Bartłomiej: ["Bartek"], Bartosz: ["Bartek", "Bartuś"], Krzysztof: ["Krzysiek", "Krzychu"],
  Tomasz: ["Tomek"], Łukasz: ["Łuki", "Łukasz"], Wojciech: ["Wojtek"], Szymon: ["Szymek", "Szymon"], Piotr: ["Piotrek"], Paweł: ["Paweł", "Pawełek"],
  Sebastian: ["Seba"], Przemysław: ["Przemek"], Grzegorz: ["Grzesiek", "Grzechu"], Maciej: ["Maciek"], Radosław: ["Radek"], Sławomir: ["Sławek"],
  Jarosław: ["Jarek"], Mirosław: ["Mirek"], Zbigniew: ["Zbyszek"], Stanisław: ["Staszek"], Aleksander: ["Olek"], Antoni: ["Antek"],
  Franciszek: ["Franek"], Arkadiusz: ["Arek"], Dariusz: ["Darek"], Ireneusz: ["Irek"], Tadeusz: ["Tadek"], Jan: ["Janek"], Józef: ["Józek"],
  Michał: ["Michał", "Misiek"], Kamil: ["Kamil", "Kamyk"], Dawid: ["Dawid", "Dawidek"], Patryk: ["Patryk", "Patryś"], Dominik: ["Domi", "Dominik"],
  Wiktor: ["Wiktor", "Wiki"], Karol: ["Karol", "Karolek"], Adrian: ["Adi", "Adrian"], Daniel: ["Danny", "Daniel"], Kacper: ["Kacper", "Kacpi"],
  Marcin: ["Marcin", "Marcinek"], Rafał: ["Rafał", "Rafi"], Robert: ["Robert", "Robo"], Hubert: ["Hubert", "Hubi"], Filip: ["Filip", "Fifi"],
  Mikołaj: ["Mikołaj", "Miki"], Igor: ["Igor"], Oskar: ["Oskar", "Oski"], Krystian: ["Krystian", "Krycha"], Damian: ["Damian", "Dami"], Eryk: ["Eryk"],
  Marek: ["Marek", "Mareczek"], Andrzej: ["Andrzej", "Jędrek"], Artur: ["Artur", "Arti"], Konrad: ["Konrad", "Koni"], Norbert: ["Norbi"],
  Anna: ["Ania"], Katarzyna: ["Kasia"], Magdalena: ["Magda"], Agnieszka: ["Aga"], Aleksandra: ["Ola"], Joanna: ["Asia"], Małgorzata: ["Gosia"], Monika: ["Monia"],
};
/** Zdrobnienie imienia (stałe dla osoby — wybór po `n`). */
export function zdrobnienie(imie: string, n = 0): string {
  const z = ZDROBNIENIA[imie.split(/\s+/)[0]];
  return z ? z[Math.abs(n) % z.length] : imie;
}
const KSYWKI: [RegExp, string][] = [
  [/^Kowal/, "Kowal"], [/^Nowak/, "Nowy"], [/^Wiśniew/, "Wiśnia"], [/^Zieli/, "Zielu"], [/^Lewandow/, "Lewy"], [/^Wójci/, "Wójt"], [/^Kamiń/, "Kamyk"],
  [/^Szyma/, "Szymek"], [/^Woźni/, "Woźny"], [/^Kaczmar/, "Kaczor"], [/^Grabow/, "Grabek"], [/^Zając/, "Zając"], [/^Pawlak/, "Pawlak"], [/^Michalak/, "Misiek"],
  [/^Jankow/, "Janek"], [/^Wojciechow/, "Wojtas"], [/^Krawczyk/, "Krawiec"], [/^Piotrow/, "Piotruś"], [/^Mazur/, "Mazur"], [/^Krupa/, "Krupa"], [/^Wróbl/, "Wróbel"],
  [/^Majewsk/, "Maja"], [/^Olszew/, "Olcha"], [/^Jaworsk/, "Jawor"], [/^Malinow/, "Malina"], [/^Dąbrow/, "Dąbek"], [/^Stępie/, "Stepa"], [/^Górsk/, "Góral"],
  [/^Rutkow/, "Rudy"], [/^Michalsk/, "Michał"], [/^Sikor/, "Sikor"], [/^Baran/, "Baran"], [/^Duda/, "Duda"], [/^Szewczyk/, "Szewc"], [/^Tomaszew/, "Tomas"],
  [/^Pietrzak/, "Pietrek"], [/^Wieczor/, "Wieczór"], [/^Jasiń/, "Jasiu"], [/^Zawadz/, "Zawada"], [/^Bąk/, "Bączek"], [/^Chmiel/, "Chmiel"], [/^Wilk/, "Wilku"],
];
/** Ksywka z szatni (z nazwiska, gdy jest naturalna; inaczej zdrobnienie albo nazwisko). */
export function ksywka(imie: string, nazwisko: string, n = 0): string {
  for (const [re, k] of KSYWKI) if (re.test(nazwisko)) return k;
  if (nazwisko.length <= 6 && n % 3 === 0) return nazwisko;
  return zdrobnienie(imie, n);
}

// ——— kluby ———
const KLUBY: Record<string, Formy> = {
  Lech: ["Lecha", "Lechowi", "Lecha", "Lechem", "Lechu"], Legia: ["Legii", "Legii", "Legię", "Legią", "Legii"], Wisła: ["Wisły", "Wiśle", "Wisłę", "Wisłą", "Wiśle"],
  Górnik: ["Górnika", "Górnikowi", "Górnika", "Górnikiem", "Górniku"], Raków: ["Rakowa", "Rakowowi", "Raków", "Rakowem", "Rakowie"],
  Pogoń: ["Pogoni", "Pogoni", "Pogoń", "Pogonią", "Pogoni"], Jagiellonia: ["Jagiellonii", "Jagiellonii", "Jagiellonię", "Jagiellonią", "Jagiellonii"],
  Śląsk: ["Śląska", "Śląskowi", "Śląsk", "Śląskiem", "Śląsku"], Zagłębie: ["Zagłębia", "Zagłębiu", "Zagłębie", "Zagłębiem", "Zagłębiu"],
  Korona: ["Korony", "Koronie", "Koronę", "Koroną", "Koronie"], Motor: ["Motoru", "Motorowi", "Motor", "Motorem", "Motorze"],
  Widzew: ["Widzewa", "Widzewowi", "Widzew", "Widzewem", "Widzewie"], Piast: ["Piasta", "Piastowi", "Piasta", "Piastem", "Piaście"],
  Radomiak: ["Radomiaka", "Radomiakowi", "Radomiaka", "Radomiakiem", "Radomiaku"], Cracovia: ["Cracovii", "Cracovii", "Cracovię", "Cracovią", "Cracovii"],
  Wieczysta: ["Wieczystej", "Wieczystej", "Wieczystą", "Wieczystą", "Wieczystej"], Chrobry: ["Chrobrego", "Chrobremu", "Chrobrego", "Chrobrym", "Chrobrym"],
  Polonia: ["Polonii", "Polonii", "Polonię", "Polonią", "Polonii"], Ruch: ["Ruchu", "Ruchowi", "Ruch", "Ruchem", "Ruchu"], Miedź: ["Miedzi", "Miedzi", "Miedź", "Miedzią", "Miedzi"],
  Puszcza: ["Puszczy", "Puszczy", "Puszczę", "Puszczą", "Puszczy"], Odra: ["Odry", "Odrze", "Odrę", "Odrą", "Odrze"], Stal: ["Stali", "Stali", "Stal", "Stalą", "Stali"],
  Lechia: ["Lechii", "Lechii", "Lechię", "Lechią", "Lechii"], Arka: ["Arki", "Arce", "Arkę", "Arką", "Arce"], Termalica: ["Termaliki", "Termalice", "Termalikę", "Termaliką", "Termalice"],
  Unia: ["Unii", "Unii", "Unię", "Unią", "Unii"], Warta: ["Warty", "Warcie", "Wartę", "Wartą", "Warcie"], Podbeskidzie: ["Podbeskidzia", "Podbeskidziu", "Podbeskidzie", "Podbeskidziem", "Podbeskidziu"],
  Olimpia: ["Olimpii", "Olimpii", "Olimpię", "Olimpią", "Olimpii"], Sandecja: ["Sandecji", "Sandecji", "Sandecję", "Sandecją", "Sandecji"], Podhale: ["Podhala", "Podhalu", "Podhale", "Podhalem", "Podhalu"],
  Chojniczanka: ["Chojniczanki", "Chojniczance", "Chojniczankę", "Chojniczanką", "Chojniczance"], Rekord: ["Rekordu", "Rekordowi", "Rekord", "Rekordem", "Rekordzie"],
  Hutnik: ["Hutnika", "Hutnikowi", "Hutnika", "Hutnikiem", "Hutniku"],
  // pkt 47 (bramka LanguageTool „z Hetman Zamość”): formy wygenerowane słownikiem Morfeusz 2 (SGJP), dwuznaczny biernik rozstrzygnięty ręcznie
  Hetman: ["Hetmana", "Hetmanowi", "Hetmana", "Hetmanem", "Hetmanie"], Przebój: ["Przeboju", "Przebojowi", "Przebój", "Przebojem", "Przeboju"],
  Podlasie: ["Podlasia", "Podlasiu", "Podlasie", "Podlasiem", "Podlasiu"], Glinik: ["Glinika", "Glinikowi", "Glinik", "Glinikiem", "Gliniku"],
  Lubań: ["Lubania", "Lubaniowi", "Lubań", "Lubaniem", "Lubaniu"], Poprad: ["Popradu", "Popradowi", "Poprad", "Popradem", "Popradzie"],
  Tempo: ["Tempa", "Tempu", "Tempo", "Tempem", "Tempie"], Sportowiec: ["Sportowca", "Sportowcowi", "Sportowca", "Sportowcem", "Sportowcu"],
  Partyzant: ["Partyzanta", "Partyzantowi", "Partyzanta", "Partyzantem", "Partyzancie"], Jastrzębiec: ["Jastrzębca", "Jastrzębcowi", "Jastrzębiec", "Jastrzębcem", "Jastrzębcu"],
  Podgórze: ["Podgórza", "Podgórzu", "Podgórze", "Podgórzem", "Podgórzu"], Milenium: ["Milenium", "Milenium", "Milenium", "Milenium", "Milenium"],
  Lesisko: ["Lesiska", "Lesisku", "Lesisko", "Lesiskiem", "Lesisku"], Kabel: ["Kabla", "Kablowi", "Kabel", "Kablem", "Kablu"], Ekler: ["Eklera", "Eklerowi", "Ekler", "Eklerem", "Eklerze"], Świt: ["Świtu", "Świtowi", "Świt", "Świtem", "Świcie"], Resovia: ["Resovii", "Resovii", "Resovię", "Resovią", "Resovii"],
  Sokół: ["Sokoła", "Sokołowi", "Sokoła", "Sokołem", "Sokole"], Znicz: ["Znicza", "Zniczowi", "Znicz", "Zniczem", "Zniczu"], Zawisza: ["Zawiszy", "Zawiszy", "Zawiszę", "Zawiszą", "Zawiszy"],
  Avia: ["Avii", "Avii", "Avię", "Avią", "Avii"], Tęcza: ["Tęczy", "Tęczy", "Tęczę", "Tęczą", "Tęczy"], Granit: ["Granitu", "Granitowi", "Granit", "Granitem", "Granicie"],
  Naprzód: ["Naprzodu", "Naprzodowi", "Naprzód", "Naprzodem", "Naprzodzie"], Iskra: ["Iskry", "Iskrze", "Iskrę", "Iskrą", "Iskrze"],
  Zieloni: ["Zielonych", "Zielonym", "Zielonych", "Zielonymi", "Zielonych"], Błękitni: ["Błękitnych", "Błękitnym", "Błękitnych", "Błękitnymi", "Błękitnych"],
  Czarni: ["Czarnych", "Czarnym", "Czarnych", "Czarnymi", "Czarnych"], Biali: ["Białych", "Białym", "Białych", "Białymi", "Białych"],
  Wiślanie: ["Wiślan", "Wiślanom", "Wiślan", "Wiślanami", "Wiślanach"], Dąb: ["Dębu", "Dębowi", "Dąb", "Dębem", "Dębie"],
  Płomień: ["Płomienia", "Płomieniowi", "Płomień", "Płomieniem", "Płomieniu"], Promień: ["Promienia", "Promieniowi", "Promień", "Promieniem", "Promieniu"],
  Strażak: ["Strażaka", "Strażakowi", "Strażaka", "Strażakiem", "Strażaku"], Huragan: ["Huraganu", "Huraganowi", "Huragan", "Huraganem", "Huraganie"],
  Zorza: ["Zorzy", "Zorzy", "Zorzę", "Zorzą", "Zorzy"], Jutrzenka: ["Jutrzenki", "Jutrzence", "Jutrzenkę", "Jutrzenką", "Jutrzence"], Zryw: ["Zrywu", "Zrywowi", "Zryw", "Zrywem", "Zrywie"],
  Start: ["Startu", "Startowi", "Start", "Startem", "Starcie"], Orzeł: ["Orła", "Orłowi", "Orła", "Orłem", "Orle"], Rozwój: ["Rozwoju", "Rozwojowi", "Rozwój", "Rozwojem", "Rozwoju"],
  Lotnik: ["Lotnika", "Lotnikowi", "Lotnika", "Lotnikiem", "Lotniku"], Burza: ["Burzy", "Burzy", "Burzę", "Burzą", "Burzy"], Sparta: ["Sparty", "Sparcie", "Spartę", "Spartą", "Sparcie"],
  Grom: ["Gromu", "Gromowi", "Grom", "Gromem", "Gromie"], Victoria: ["Victorii", "Victorii", "Victorię", "Victorią", "Victorii"], Gwardia: ["Gwardii", "Gwardii", "Gwardię", "Gwardią", "Gwardii"],
  Garbarnia: ["Garbarni", "Garbarni", "Garbarnię", "Garbarnią", "Garbarni"], Bóbr: ["Bobra", "Bobrowi", "Bobra", "Bobrem", "Bobrze"], Gryf: ["Gryfa", "Gryfowi", "Gryfa", "Gryfem", "Gryfie"],
  Bałtyk: ["Bałtyku", "Bałtykowi", "Bałtyk", "Bałtykiem", "Bałtyku"], Beskid: ["Beskidu", "Beskidowi", "Beskid", "Beskidem", "Beskidzie"], Karpaty: ["Karpat", "Karpatom", "Karpaty", "Karpatami", "Karpatach"],
  Kolejarz: ["Kolejarza", "Kolejarzowi", "Kolejarza", "Kolejarzem", "Kolejarzu"], Włókniarz: ["Włókniarza", "Włókniarzowi", "Włókniarza", "Włókniarzem", "Włókniarzu"],
  Rolnik: ["Rolnika", "Rolnikowi", "Rolnika", "Rolnikiem", "Rolniku"], Pilica: ["Pilicy", "Pilicy", "Pilicę", "Pilicą", "Pilicy"], Mazur: ["Mazura", "Mazurowi", "Mazura", "Mazurem", "Mazurze"],
  Wybrzeże: ["Wybrzeża", "Wybrzeżu", "Wybrzeże", "Wybrzeżem", "Wybrzeżu"], Pomorze: ["Pomorza", "Pomorzu", "Pomorze", "Pomorzem", "Pomorzu"], Concordia: ["Concordii", "Concordii", "Concordię", "Concordią", "Concordii"],
  Ślęza: ["Ślęzy", "Ślęzie", "Ślęzę", "Ślęzą", "Ślęzie"], Wierzyca: ["Wierzycy", "Wierzycy", "Wierzycę", "Wierzycą", "Wierzycy"], Granica: ["Granicy", "Granicy", "Granicę", "Granicą", "Granicy"],
  Tatry: ["Tatr", "Tatrom", "Tatry", "Tatrami", "Tatrach"], Orkan: ["Orkana", "Orkanowi", "Orkana", "Orkanem", "Orkanie"], Zenit: ["Zenitu", "Zenitowi", "Zenit", "Zenitem", "Zenicie"],
  Pogoria: ["Pogorii", "Pogorii", "Pogorię", "Pogorią", "Pogorii"], Wisłoka: ["Wisłoki", "Wisłoce", "Wisłokę", "Wisłoką", "Wisłoce"], Sola: ["Soły", "Sole", "Sołę", "Sołą", "Sole"],
};
const AKRONIM = /^[A-ZŁŚŻ]{2,5}$/;
const RZYMSKIE = /^(I{1,3}|IV|V)$/;

export interface NazwaKlubu { pelna: string; rdzen: string; miasto: string; akronim?: string }
/** Rozbiór nazwy klubu: „LKS Tęcza Toporzysko” → rdzeń „Tęcza”; „GKS Katowice” → rdzeń „GKS”. */
export function rozbierzKlub(nazwa: string, miasto?: string): NazwaKlubu {
  let sl = nazwa.split(/\s+/).filter((w) => !RZYMSKIE.test(w));
  const m = miasto ?? "";
  if (m && sl.join(" ").endsWith(m) && sl.join(" ") !== m) sl = sl.join(" ").slice(0, -m.length).trim().split(/\s+/);
  let akronim: string | undefined;
  while (sl.length > 1 && AKRONIM.test(sl[0])) akronim = sl.shift();
  if (sl.length === 1 && AKRONIM.test(sl[0])) return { pelna: nazwa, rdzen: sl[0], miasto: m, akronim: sl[0] };
  // „Bruk-Bet Termalica” → „Termalica”
  const ostatni = sl[sl.length - 1] ?? nazwa;
  const rdzen = KLUBY[ostatni] ? ostatni : KLUBY[sl[0]] ? sl[0] : sl.join(" ");
  return { pelna: nazwa, rdzen: rdzen || nazwa, miasto: m, akronim };
}

/** Rdzeń klubu w przypadku (null = niepewne). */
export function rdzenP(rdzen: string, p: Przyp): string | null {
  if (p === "M" || p === "W") return rdzen;
  if (AKRONIM.test(rdzen)) { // GKS → GKS-u, GKS-owi, GKS, GKS-em, GKS-ie
    const f: Formy = [rdzen + "-u", rdzen + "-owi", rdzen, rdzen + "-em", rdzen + "-ie"];
    return f[IDX[p]];
  }
  const f = KLUBY[rdzen];
  if (f) return f[IDX[p]];
  if (/^[A-ZŁŚŻŹĆ][a-ząćęłńóśźż]+a$/.test(rdzen) && !/(owa|ska|cka|na)$/.test(rdzen)) { const r = rzeczownikA(rdzen); return r ? r[IDX[p]] : null; }
  return null;
}

/** Nazwa klubu w przypadku: krótko („Lechowi”, „z Tęczą”) albo pełna („Lecha Poznań”). Dla nieznanych z akronimem — pełna, nieodmieniona (tak pisze prasa). */
export function klubP(nazwa: string, miasto: string | undefined, p: Przyp, krotko = true): string | null {
  const k = rozbierzKlub(nazwa, miasto);
  const r = rdzenP(k.rdzen, p);
  if (krotko) {
    if (r) return r;
    return k.akronim && p !== "M" ? nazwa : p === "M" ? k.rdzen : null;
  }
  if (p === "M") return nazwa;
  if (!r) return k.akronim ? nazwa : null;
  if (k.akronim && k.akronim !== k.rdzen) return nazwa; // „LKS Tęcza Toporzysko” — w pełnej formie zostaje mianownik
  // człon sponsora przed rdzeniem też się odmienia (prasa: „do Bruk-Betu Termaliki Nieciecza”, „z Bruk-Betem Termaliką”)
  let out = nazwa.replace(k.rdzen, r);
  if (p !== "W") for (const [pre, f] of Object.entries(PRZED_RDZENIEM)) if (out.startsWith(pre + " ")) out = f[IDX[p]] + out.slice(pre.length);
  return out;
}
const PRZED_RDZENIEM: Record<string, Formy> = { "Bruk-Bet": ["Bruk-Betu", "Bruk-Betowi", "Bruk-Bet", "Bruk-Betem", "Bruk-Becie"] };

// ——— miejscowości: miejscownik („w Krakowie”) ———
const MIASTA_MS: Record<string, string> = {
  Warszawa: "Warszawie", Kraków: "Krakowie", Łódź: "Łodzi", Wrocław: "Wrocławiu", Poznań: "Poznaniu", Gdańsk: "Gdańsku", Szczecin: "Szczecinie",
  Bydgoszcz: "Bydgoszczy", Lublin: "Lublinie", Białystok: "Białymstoku", Katowice: "Katowicach", Gdynia: "Gdyni", Częstochowa: "Częstochowie",
  Radom: "Radomiu", Kielce: "Kielcach", Zabrze: "Zabrzu", Gliwice: "Gliwicach", Chorzów: "Chorzowie", Bytom: "Bytomiu", Rzeszów: "Rzeszowie",
  Opole: "Opolu", Płock: "Płocku", Lubin: "Lubinie", Legnica: "Legnicy", Mielec: "Mielcu", Siedlce: "Siedlcach", Nieciecza: "Niecieczy",
  Niepołomice: "Niepołomicach", Skierniewice: "Skierniewicach", "Bielsko-Biała": "Bielsku-Białej", Grudziądz: "Grudziądzu", "Nowy Sącz": "Nowym Sączu",
  "Nowy Targ": "Nowym Targu", Chojnice: "Chojnicach", "Stalowa Wola": "Stalowej Woli", Łęczna: "Łęcznej", Pruszków: "Pruszkowie", Tychy: "Tychach",
  "Zielona Góra": "Zielonej Górze", Świdnik: "Świdniku", Kleczew: "Kleczewie", Głogów: "Głogowie", "Grodzisk Mazowiecki": "Grodzisku Mazowieckim",
  Olsztyn: "Olsztynie", Elbląg: "Elblągu", Toruń: "Toruniu", "Gorzów Wielkopolski": "Gorzowie Wielkopolskim", Sosnowiec: "Sosnowcu", Rybnik: "Rybniku",
  Tarnów: "Tarnowie", Koszalin: "Koszalinie", Słupsk: "Słupsku", Puławy: "Puławach", "Nowa Wieś": "Nowej Wsi", "Stara Wieś": "Starej Wsi", "Wielka Wieś": "Wielkiej Wsi",
  "Wola Górna": "Woli Górnej", Bystra: "Bystrej", Dobra: "Dobrej", Mszana: "Mszanie", Wiśniowa: "Wiśniowej", Laskowa: "Laskowej", Borowa: "Borowej",
  Klucze: "Kluczach", "Książ Wielki": "Książu Wielkim", Pcim: "Pcimiu", Gdów: "Gdowie", Kłaj: "Kłaju", Maków: "Makowie", Dąbrowa: "Dąbrowie",
  Lanckorona: "Lanckoronie", Kalwaria: "Kalwarii", Tymbark: "Tymbarku", Jordanów: "Jordanowie", Chrzanów: "Chrzanowie", Limanowa: "Limanowej",
  Skawina: "Skawinie", Miechów: "Miechowie", Bolesław: "Bolesławiu", Alwernia: "Alwerni", Libiąż: "Libiążu", Sułkowice: "Sułkowicach",
  Zielonki: "Zielonkach", Dobczyce: "Dobczycach", Proszowice: "Proszowicach", Trzebinia: "Trzebini", Krzeszowice: "Krzeszowicach", Słomniki: "Słomnikach",
  "Nowe Brzesko": "Nowym Brzesku", Wolbrom: "Wolbromiu", Rogóźno: "Rogóźnie", Zabierzów: "Zabierzowie", Łapanów: "Łapanowie", Jasionka: "Jasionce",
  Sopot: "Sopocie", Wałbrzych: "Wałbrzychu", "Jelenia Góra": "Jeleniej Górze", Włocławek: "Włocławku", Inowrocław: "Inowrocławiu", Ełk: "Ełku", Suwałki: "Suwałkach",
};
/** Miejscownik nazwy miejscowości (null = niepewne). */
export function miastoMs(m: string): string | null {
  if (!m) return null;
  if (MIASTA_MS[m]) return MIASTA_MS[m];
  if (/\s/.test(m)) return null;
  if (/ów$/.test(m)) return m.slice(0, -2) + "owie"; // Lubaczów → Lubaczowie (ó → o)
  if (/(ice|yce)$/.test(m)) return m.slice(0, -1) + "ach";
  if (/ki$/.test(m)) return m.slice(0, -1) + "ach"; // Zielonki → Zielonkach
  if (/ń$/.test(m)) return m.slice(0, -1) + "niu";
  if (/[bcdfghjklłmnprstwz]ek$/.test(m) && m.length > 5) return m.slice(0, -2) + "ku"; // ruchome e: Chełmek → Chełmku, Bobrek → Bobrku
  if (/(sk|ck|k|g)$/.test(m)) return m + "u";
  if (/(sko|cko|ko)$/.test(m)) return m.slice(0, -1) + "u";
  if (/no$/.test(m)) return m.slice(0, -1) + "ie";
  if (/(cz|sz|rz|ż|dz|j)$/.test(m)) return m + "u";
  if (/(in|yn)$/.test(m)) return m + "ie";
  if (/aw$/.test(m)) return m + "iu";
  if (/om$/.test(m)) return m + "iu"; // Bytom → Bytomiu; inne -m (Chełm → Chełmie, Oświęcim → Oświęcimiu) — niepewne
  if (/(owa|ewa|ska|cka|na|ra)$/.test(m)) return null; // przymiotnikowe/niepewne
  if (/a$/.test(m)) return cmsA(m);
  return null;
}
/** „w Krakowie” / „we Wrocławiu” (null = niepewne). */
export function wMiescie(m: string): string | null {
  const ms = miastoMs(m);
  if (!ms) return null;
  return (/^[WwFf][^aeiouyąęó]/.test(ms) ? "we " : "w ") + ms;
}

/** Odmiana liczebnikowa: 1 mecz, 2 mecze, 5 meczów. */
export function odmL(n: number, jeden: string, dwa: string, piec: string): string {
  const a = Math.abs(n);
  if (a === 1) return jeden;
  const d = a % 10, s = a % 100;
  if (d >= 2 && d <= 4 && (s < 12 || s > 14)) return dwa;
  return piec;
}
/** Liczba słownie dla małych liczb (mowa potoczna: „dwa tygodnie”, „trzy mecze”). */
export function slownie(n: number, rodzaj: "m" | "z" | "n" = "m"): string {
  const M = ["zero", "jeden", "dwa", "trzy", "cztery", "pięć", "sześć", "siedem", "osiem", "dziewięć", "dziesięć"];
  if (n === 1) return rodzaj === "z" ? "jedna" : rodzaj === "n" ? "jedno" : "jeden";
  if (n === 2 && rodzaj === "z") return "dwie";
  return n >= 0 && n <= 10 ? M[n] : String(n);
}

/** Pkt 47 (LanguageTool: PREP_CASUS): imię i nazwisko w przypadku („od Maksymiliana Soi”, „zastępuje Piotra Plewnię”); gdy
 *  odmiana niepewna — mianownik (lepszy niż zła forma). */
export function osobaP(imie: string, nazwisko: string, p: Przyp, plec: "M" | "K" = "M"): string {
  if (p === "M") return `${imie} ${nazwisko}`.trim();
  const a = imieP(imie, p, plec), b = nazwiskoP(nazwisko, p, plec);
  return a && b ? `${a} ${b}` : `${imie} ${nazwisko}`.trim();
}
/** Pełne imię i nazwisko z jednego napisu („Piotr Plewnia”) — płeć z imienia (żeńskie na -a; Kuba, Barnaba — męskie). */
export function osobaZNapisuP(pelne: string, p: Przyp): string {
  const [imie, ...r] = pelne.trim().split(/\s+/);
  if (!r.length) return pelne;
  const plec = /a$/.test(imie) && !/^(Kuba|Barnaba|Bonawentura|Jarema)$/.test(imie) ? "K" : "M";
  return osobaP(imie, r.join(" "), p, plec);
}
/** Przyimek „z” albo „ze” przed formą (LanguageTool Z_ZE): „ze Śląska”, „ze Stali”, „ze Wisły”, ale „z Sokoła”. */
export const zZe = (forma: string): string => (/^[SsZzŚśŹźŻżWw][^aeiouyąęóAEIOUYĄĘÓ]/.test(forma) ? "ze" : "z");
