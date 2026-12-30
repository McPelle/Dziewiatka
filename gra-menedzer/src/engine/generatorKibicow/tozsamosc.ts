// Tożsamość klubu na trybunach — z czego kibice robią oprawy: herb, rok założenia, przydomek, miasto, barwy,
// motyw z nazwy klubu (Górnik → kilof, Stal → hutnik, Wisła → fale rzeki…) i motyw regionu (wszystkie 16 województw;
// województwo z klubu albo z regiony.ts — nowe województwa/ścieżki działają automatycznie, w razie braku: motywy ogólne).
import { barwyKlubu } from "../../data/barwy";
import { rokZalozenia } from "../../data/zalozenie";
import { kulturaTrybun } from "../flagi";
import { wojKlubu, type Woj } from "../regiony";
import { motywyWlasne } from "./motywyKlubow";
import type { Klub, StanGry } from "../types";
import { D, dopMiasta, krotka, nazwaBarw, przydomekKlubu, rodzajNazwy, type Rodzaj } from "./tekst";

export interface Motyw { emoji: string; opis: string; zrodlo: "klub" | "herb" | "rok" | "przydomek" | "miasto" | "region" | "nazwa" | "barwy" | "kibice" | "okazja" | "legenda"; ksztalt: KsztaltMotywu }
/** Kształt rysowany przez renderer (gdy nie ma obrazka): prosta ikonografia, którą da się narysować na płótnie. */
export type KsztaltMotywu = "herb" | "liczba" | "litery" | "sylweta_miasta" | "zwierze" | "narzedzie" | "fale" | "gory" | "las" | "korona" | "serce" | "gwiazda" | "postac" | "pilka" | "plomien" | "slonce" | "znicz" | "puchar" | "statek" | "budowla" | "szalik"
  /* 2.2.0: znaki klubów i miast (motywyKlubow, rysunki: ui/three/zasoby/malowaneMotywyKlubow) */
  | "lokomotywa" | "koziolki" | "koziol" | "syrena" | "gryf" | "smok" | "lajkonik" | "neptun" | "zuraw" | "spodek" | "pszczola" | "slon" | "sledz" | "scyzoryk" | "radiostacja" | "krasnal" | "iglica" | "rycerzKonny" | "lewKlucze" | "lodzHerb" | "zaglowiec" | "okret" | "smiglowiec" | "samolot" | "kopalnia" | "gornik" | "hutnik" | "rafineria" | "zebata" | "nici" | "zubr" | "wilk" | "byk" | "orzelPol" | "winogrona";

export interface TozsamoscKlubu {
  K: string; KD: string; rodzaj: Rodzaj; miasto: string; miastoD: string | null; rok?: number; wiek?: number;
  przydomek?: string; barwy: [string, string]; barwyNazwa: string; woj?: Woj; motywy: Motyw[]; sila: number; maskotka?: string; motto?: string;
}

const M = (emoji: string, opis: string, zrodlo: Motyw["zrodlo"], ksztalt: KsztaltMotywu): Motyw => ({ emoji, opis, zrodlo, ksztalt });

/** Motywy regionów — po kilka na każde z 16 województw (krajobraz, tradycja, symbol). */
export const MOTYWY_REGIONU: Record<Woj, Motyw[]> = {
  "małopolskie": [M("🏔", "panorama Tatr", "region", "gory"), M("🏰", "zamkowe mury", "region", "budowla"), M("⛰", "beskidzkie grzbiety", "region", "gory")],
  "pomorskie": [M("⚓", "kotwica i bałtycka fala", "region", "statek"), M("🌊", "bałtyckie fale", "region", "fale"), M("⛵", "żaglowiec", "region", "zaglowiec"), M("🐟", "bałtyckie śledzie", "region", "sledz")],
  "zachodniopomorskie": [M("🦅", "gryf pomorski", "region", "gryf"), M("⚓", "portowe dźwigi", "region", "statek"), M("🌊", "morski brzeg", "region", "fale"), M("🏰", "zamek nad Odrą", "region", "budowla")],
  "kujawsko-pomorskie": [M("🌾", "kujawskie pola", "region", "las"), M("🏰", "krzyżackie mury", "region", "budowla"), M("⭐", "gwiazdy nad Wisłą", "region", "gwiazda"), M("🌊", "zakole Wisły", "region", "fale")],
  "wielkopolskie": [M("🦅", "orzeł z Gniezna", "region", "zwierze"), M("👑", "piastowska korona", "region", "korona"), M("🐐", "wielkopolskie koziołki", "region", "koziolki"), M("🏰", "kolebka państwa", "region", "budowla")],
  "świętokrzyskie": [M("⛰", "Góry Świętokrzyskie", "region", "gory"), M("🧹", "łysogórskie legendy", "region", "postac"), M("⛏", "kamieniołomy", "region", "narzedzie"), M("🌲", "jodłowa puszcza", "region", "las")],
  "podkarpackie": [M("🏔", "Bieszczady", "region", "gory"), M("🐻", "niedźwiedź z połonin", "region", "zwierze"), M("✈️", "samolot z lotniczej doliny", "region", "samolot"), M("🌲", "karpackie lasy", "region", "las")],
  "lubelskie": [M("🐐", "koziołek z herbu", "region", "koziol"), M("🌾", "lubelskie pola", "region", "las"), M("🏰", "zamek na wzgórzu", "region", "budowla"), M("🌅", "wschodnia granica świtu", "region", "slonce")],
  "mazowieckie": [M("🌊", "mazowiecka Wisła", "region", "fale"), M("🌳", "wierzby nad rzeką", "region", "las"), M("🏛", "miejskie kamienice", "region", "budowla")],
  "łódzkie": [M("🏭", "fabryczne kominy", "region", "budowla"), M("🛶", "łódź z herbu", "region", "lodzHerb"), M("🧵", "włókiennicze tradycje", "region", "nici"), M("🌳", "łódzkie parki", "region", "las")],
  "podlaskie": [M("🦬", "żubr z puszczy", "region", "zubr"), M("🌲", "Puszcza Białowieska", "region", "las"), M("🦢", "bociany nad Biebrzą", "region", "zwierze"), M("❄️", "biegun zimna", "region", "gwiazda")],
  "warmińsko-mazurskie": [M("🌊", "tysiąc jezior", "region", "fale"), M("⛵", "mazurskie żagle", "region", "statek"), M("🏰", "warmińskie zamki", "region", "budowla"), M("🦌", "jeleń z mazurskich lasów", "region", "zwierze")],
  "dolnośląskie": [M("🏔", "Karkonosze", "region", "gory"), M("🦁", "lew z herbu", "region", "zwierze"), M("🏰", "zamek na skale", "region", "budowla"), M("⛏", "górnicze tradycje", "region", "narzedzie")],
  "lubuskie": [M("🍇", "winne grona", "region", "winogrona"), M("🌲", "lubuskie bory", "region", "las"), M("🌉", "most nad Odrą", "region", "budowla"), M("🦌", "jeleń z puszczy", "region", "zwierze")],
  "opolskie": [M("🦅", "złoty orzeł Piastów", "region", "orzelPol"), M("🏰", "wieża piastowska", "region", "budowla"), M("🎶", "festiwalowa scena", "region", "gwiazda"), M("🌊", "Odra", "region", "fale")],
  "śląskie": [M("⛏", "górnicze kilofy", "region", "narzedzie"), M("🏭", "szyby i hałdy", "region", "kopalnia"), M("🔥", "hutniczy żar", "region", "plomien"), M("⛑", "górnik w czaku", "region", "gornik")],
};
const MOTYWY_OGOLNE: Motyw[] = [
  M("🧣", "kibic z szalikiem nad głową", "kibice", "szalik"), M("🔥", "płonące serce w barwach", "kibice", "serce"), M("⚔️", "rycerz z tarczą w barwach", "kibice", "postac"),
  M("👨‍👦", "ojciec z synem na trybunie", "kibice", "postac"), M("🏟", "stary stadion z dawnych lat", "kibice", "budowla"), M("🌅", "słońce wschodzące nad miastem", "kibice", "slonce"),
  M("👑", "korona nad herbem", "kibice", "korona"), M("⭐", "gwiazdy nad trybuną", "kibice", "gwiazda"), M("⚽", "stara skórzana piłka", "kibice", "pilka"),
];
/** Motyw z rdzenia nazwy klubu (Górnik, Stal, Orzeł, Wisła…). */
const MOTYWY_NAZWY: [RegExp, Motyw][] = [
  [/Górnik|Szombierki|Kopalnia/, M("⛏", "górnik z lampką i kilofem", "nazwa", "gornik")], [/Stal|Hutnik|Huta/, M("🔥", "hutnik przy piecu", "nazwa", "hutnik")],
  [/Orzeł|Orlęta|Orły/, M("🦅", "orzeł z rozpostartymi skrzydłami", "nazwa", "zwierze")], [/Sokół|Sokoły/, M("🦅", "sokół w locie", "nazwa", "zwierze")],
  [/Wisła|Odra|Warta|Pilica|Nida|Bóbr|Wierzyca|San\b|Bug|Narew|Drwęca|Brda|Raba|Soła|Skawa/, M("🌊", "nurt rzeki z nazwy klubu", "nazwa", "fale")],
  [/Kolejarz|Lokomotiv|Kolej/, M("🚂", "parowóz", "nazwa", "lokomotywa")], [/Grom|Huragan|Orkan|Burza|Błyskawica/, M("⚡", "piorun", "nazwa", "plomien")],
  [/Iskra|Płomień|Znicz|Ogniwo/, M("🔥", "płomień", "nazwa", "plomien")], [/Lotnik|Avia|Skrzydła/, M("✈️", "skrzydła", "nazwa", "samolot")],
  [/Rolnik|Plon|Kłos|Zryw/, M("🌾", "snopy zboża", "nazwa", "las")], [/Gryf/, M("🦅", "gryf", "nazwa", "gryf")], [/Lew|Lwy|Lwów/, M("🦁", "lew", "nazwa", "zwierze")], [/Pogoń/, M("🐎", "jeździec w pogoni", "nazwa", "rycerzKonny")],
  [/Dąb|Jodła|Sosna|Puszcza|Leśnik|Las\b/, M("🌳", "potężny dąb", "nazwa", "las")], [/Tatry|Beskid|Karpaty|Podhale|Gorce|Babia/, M("🏔", "górskie szczyty", "nazwa", "gory")],
  [/Bałtyk|Arka|Flota|Pogoń Szczecin|Morze|Kotwica/, M("⚓", "kotwica", "nazwa", "statek")], [/Korona|Królewscy/, M("👑", "korona", "nazwa", "korona")],
  [/Czarni|Czarne/, M("🖤", "czarne serce", "nazwa", "serce")], [/Gwiazda|Zenit|Słońce/, M("⭐", "gwiazda", "nazwa", "gwiazda")], [/Sparta|Spartakus/, M("🛡", "spartański hełm", "nazwa", "postac")],
  [/Rycerz|Zawisza|Chrobry|Piast|Mieszko|Bolesław/, M("⚔️", "średniowieczny rycerz", "nazwa", "postac")], [/Unia|Zgoda|Jedność/, M("🤝", "splecione dłonie", "nazwa", "postac")],
  [/Start|Rakieta|Naprzód|Postęp/, M("🚀", "strzała w górę", "nazwa", "gwiazda")], [/Włókniarz|Tkacz/, M("🧵", "szpula nici", "nazwa", "nici")],
  [/Energetyk|Elektryk|Chemik|Azoty/, M("⚙️", "koło zębate", "nazwa", "zebata")], [/Granica/, M("🗻", "słupy graniczne", "nazwa", "budowla")], [/Wilk|Wilki/, M("🐺", "wilk", "nazwa", "wilk")],
  [/Niedźwiedź|Miś/, M("🐻", "niedźwiedź", "nazwa", "zwierze")], [/Jastrząb/, M("🦅", "jastrząb", "nazwa", "zwierze")], [/Żubr/, M("🦬", "żubr", "nazwa", "zubr")],
];

/** Siła sceny kibicowskiej 0–1 (wg kultury trybun z flagi.ts: szczebel × renoma). */
export function silaSceny(s: StanGry, k: Klub): number {
  try { return Math.max(0.03, Math.min(1, kulturaTrybun(s, k).pirotechnika / 0.9)); } catch { return Math.max(0.03, 1 - (k.poziom - 1) * 0.12); }
}

const _cache = new WeakMap<Klub, { klucz: string; tz: TozsamoscKlubu }>();
export function tozsamosc(s: StanGry, k: Klub): TozsamoscKlubu {
  const klucz = `${s.sezon}|${k.nazwa}|${k.poziom}|${k.renoma}|${k.miasto}|${k.barwyWlasne?.join() ?? ""}|${k.tozsamosc?.przydomek ?? ""}`;
  const c = _cache.get(k); if (c && c.klucz === klucz) return c.tz;
  const tz = liczTozsamosc(s, k); _cache.set(k, { klucz, tz }); return tz;
}
function liczTozsamosc(s: StanGry, k: Klub): TozsamoscKlubu {
  const K = krotka(k), rok = rokZalozenia(k.nazwa), barwy = (k.barwyWlasne ?? barwyKlubu(k.nazwa)) as [string, string];
  const woj = wojKlubu(k), prz = przydomekKlubu(k), wiek = rok ? s.sezon - rok : undefined;
  const motywy: Motyw[] = [M("🛡", "herb klubu", "herb", "herb")];
  if (rok) motywy.push(M("📅", `rok założenia ${rok}`, "rok", "liczba"));
  if (prz) motywy.push(M("🔠", `przydomek „${prz}”`, "przydomek", "litery"));
  { const md = dopMiasta(k.miasto); motywy.push(M("🏙", md ? `panorama ${md}` : `panorama miasta z napisem „${k.miasto}”`, "miasto", "sylweta_miasta")); }
  motywy.push(...motywyWlasne(k.nazwa));
  for (const [re, m] of MOTYWY_NAZWY) if (re.test(k.nazwa)) { motywy.push(m); break; }
  motywy.push(...(woj ? MOTYWY_REGIONU[woj] ?? [] : []));
  motywy.push(...MOTYWY_OGOLNE);
  if (k.tozsamosc?.maskotka) motywy.push(M("🧸", `maskotka klubu: ${k.tozsamosc.maskotka}`, "kibice", "zwierze"));
  return { K, KD: D(k), rodzaj: rodzajNazwy(K), miasto: k.miasto, miastoD: dopMiasta(k.miasto), rok, wiek, przydomek: prz, barwy, barwyNazwa: nazwaBarw(barwy), woj, motywy, sila: silaSceny(s, k), maskotka: k.tozsamosc?.maskotka, motto: k.tozsamosc?.motto };
}
