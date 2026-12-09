// STUDIO POGODY I ŚWIATŁA — plan sceny (czysta logika, bez WebGL): z DATY GRY, godziny meczu, położenia miasta klubu
// (szerokość i długość geograficzna z generatora pogody), aury dnia z engine/generatorPogody i danych obiektu
// (maszty oświetleniowe, nawierzchnia, szczebel) wylicza wszystko, czego potrzebuje render: słońce (wysokość, azymut,
// pora), zachmurzenie, opad (rodzaj, natężenie), wiatr (siła, porywy, kierunek w układzie sceny), mgłę (także jesienną
// w dolinach i kotlinach), stan murawy (mokro, kałuże, szron, śnieg, odśnieżona sztuczna), jupitery (tylko gdy obiekt ma
// oświetlenie), ekspozycję i profil jakości (telefon / komputer / lekki).
// DETERMINISTYCZNY: „DNA dnia meczu” = hasz(ziarno pogody świata, nr dnia, obiekt) — ten sam mecz zawsze wygląda tak samo
// (chmury, kierunek wiatru, rozkład kałuż, płaty mgły), a pogoda zgadza się z prognozą, relacją i wynikiem.
// Śnieg pada TYLKO zimą wg daty gry (grudzień–luty; listopad i marzec — gdy jest mróz); poza tym opad zamienia się w deszcz.
import type { Klub, StanGry } from "../../../engine/types";
import { lokalizacjaKlubu, nrDaty, pogodaDnia, profilBoiska, stanBoiska, tempOGodzinie, ziarnoPogody, type DzienPogody } from "../../../engine/generatorPogody";
import { sezonSceny, type SezonSceny } from "../../../engine/pogoda/index";
import { godzinaDziesietna, orientacjaBoiska, polozenieSlonca, poraZeSlonca, type PolozenieSlonca, type Pora } from "../tv/slonce";

export type KategoriaPogody = "slonce" | "deszcz" | "snieg" | "mgla";
export type NazwaProfilu = "telefon" | "komputer" | "lekki";

/** Profil jakości efektów pogody — telefon: mniej cząsteczek, cień ≤ 1024, prostsze chmury. */
export interface ProfilJakosci {
  nazwa: NazwaProfilu;
  /** maks. liczba kropli / płatków (przy pełnym natężeniu) */ krople: number; platki: number;
  /** rozbryzgi kropli na murawie */ rozbryzgi: number;
  /** oktawy szumu chmur w shaderze nieba */ oktawy: number;
  /** maks. rozdzielczość mapy cieni */ cienMaks: number;
  /** zaspy przy liniach bocznych (instancje) */ zaspy: number;
}
export const PROFILE: Record<NazwaProfilu, ProfilJakosci> = {
  komputer: { nazwa: "komputer", krople: 7000, platki: 9000, rozbryzgi: 700, oktawy: 5, cienMaks: 2048, zaspy: 64 },
  telefon: { nazwa: "telefon", krople: 1800, platki: 4000, rozbryzgi: 160, oktawy: 3, cienMaks: 1024, zaspy: 32 },
  lekki: { nazwa: "lekki", krople: 1200, platki: 1800, rozbryzgi: 0, oktawy: 2, cienMaks: 1024, zaspy: 16 },
};

export interface PlanPogodySwiatla {
  /** DNA dnia meczu (stałe dla obiektu i daty) */ dna: number;
  data: Date; godz: number; lat: number; lon: number; miasto: string;
  slonce: PolozenieSlonca; pora: Pora; /** wysokość słońca [°] */ wysSt: number;
  /** kategoria do reszty sceny (po regule „śnieg tylko zimą”) */ pogoda: KategoriaPogody;
  temp: number; /** zachmurzenie 0..1 */ zachm: number;
  opad: { rodzaj: "brak" | "deszcz" | "snieg"; /** 0..1 */ natezenie: number; mzawka: boolean };
  wiatr: { kmh: number; porywy: number; /** skąd wieje [°] (meteorologicznie) */ zKierunku: number; /** dokąd wieje, układ sceny (x, z), znormalizowany */ kier: [number, number] };
  mgla: { gestosc: number; /** mgła radiacyjna w dolinie/kotlinie (przy ziemi) */ dolina: boolean; /** zasięg widzenia [m] */ widocznosc: number };
  murawa: { kod: string; mokro: number; kaluze: boolean; szron: number; sniegPole: boolean; sniegWokol: boolean; sztuczna: boolean; /** nawierzchnia nadpisana (studio) — render ma ją wymusić */ nadpisana: boolean; odsniezona: boolean; pokrywaCm: number };
  jupitery: { obiektMa: boolean; wlaczone: boolean; /** moc wg szczebla 0..1 */ moc: number };
  ekspozycja: number;
  profil: ProfilJakosci;
  /** ziarno chmur 0..1 (przesunięcie pola szumu) */ chmuryZiarno: number;
  /** pory roku (mechanizm pogody engine/pogoda): liście, czapki kibiców, szron/śnieg na trybunach, grad */ sezon?: SezonSceny;
  opis: string;
}

export interface WejsciePlanu {
  data: Date; godz?: string | number;
  klub: Pick<Klub, "nazwa" | "miasto" | "poziom"> & { id?: string; woj?: string; murawa?: Klub["murawa"]; oswietlenie?: boolean };
  /** ziarno pogody świata (ziarnoPogody(s)); brak = z nazwy klubu */ ziarno?: number;
  /** kategoria wymuszona przez mecz (MeczNaZywo.warunki — ta sama co w relacji); brak = z generatora */ pogoda?: KategoriaPogody;
  /** mecz pod światłami wg terminarza (ust.noc) */ noc?: boolean;
  telefon?: boolean; lekka?: boolean;
  /** nadpisania testowe (studio): nawierzchnia, oświetlenie obiektu */ nadpisz?: { murawa?: Klub["murawa"]; oswietlenie?: boolean };
  /** gotowy dzień pogody (tester) — inaczej z generatora */ dzien?: DzienPogody;
}

const RAD = Math.PI / 180;
const fnv = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
/** Liczba 0..1 z DNA dnia i kanału. */
export const losDnia = (dna: number, kanal: number) => { let h = Math.imul(dna ^ Math.imul(kanal + 0x9e37, 0x85ebca6b), 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const ogr = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

const RODZAJ_DESZCZU: Record<string, number> = { mzawka: 0.22, deszcz: 0.55, przelotny: 0.5, ulewa: 0.88, burza: 1, deszczSnieg: 0.5, marznacy: 0.45 };
const RODZAJ_SNIEGU: Record<string, number> = { snieg: 0.55, sniezyca: 1, deszczSnieg: 0.4 };

/** Czy wg daty gry może padać śnieg (zima meteorologiczna; listopad i marzec tylko przy mrozie). */
export function sniegDozwolony(data: Date, temp: number): boolean {
  const m = data.getMonth() + 1;
  if (m === 12 || m <= 2) return temp <= 2.5;
  if (m === 11 || m === 3) return temp <= 0.5;
  return false;
}

export function planPogodySwiatla(w: WejsciePlanu): PlanPogodySwiatla {
  const k = w.klub, miasto = k.miasto || "Warszawa";
  const lok = lokalizacjaKlubu({ miasto, woj: k.woj });
  const nr = nrDaty(w.data);
  const ziarno = w.ziarno ?? fnv("pogoda|" + k.nazwa);
  const dna = fnv(`dzien-meczu|${ziarno}|${nr}|${k.id ?? k.nazwa}`);
  const godz = typeof w.godz === "number" ? w.godz : godzinaDziesietna(w.godz);
  let d: DzienPogody | undefined = w.dzien;
  if (!d) { try { d = pogodaDnia(lok, ziarno, nr); } catch { d = undefined; } }
  const slonce = polozenieSlonca(w.data, godz, orientacjaBoiska(k.nazwa), lok.lat, lok.lon);
  const wysSt = slonce.wys / RAD;
  let pora = poraZeSlonca(slonce.wys);

  // ——— temperatura i kategoria (śnieg tylko zimą) ———
  let temp = d ? tempOGodzinie(d, godz) : 12;
  const zGen: KategoriaPogody = !d ? "slonce" : d.opad >= 1 && (d.rodzaj === "snieg" || d.rodzaj === "sniezyca") ? "snieg" : d.opad >= 1 && d.rodzaj !== "brak" ? "deszcz" : d.mgla >= 1 && (d.mglaCalyDzien || godz < 12 || godz >= 17) ? "mgla" : "slonce";
  let pogoda: KategoriaPogody = w.pogoda ?? zGen;
  if (pogoda === "snieg") { if (sniegDozwolony(w.data, Math.min(temp, 0.5))) temp = Math.min(temp, 0.5 - losDnia(dna, 3) * 2.5); else pogoda = "deszcz"; }

  // ——— zachmurzenie ———
  // szczegóły generatora tylko, gdy zgadzają się z kategorią meczu (inaczej — np. wymuszone „słońce” w deszczowy dzień — z DNA dnia)
  const zgodny = zGen === pogoda;
  const zGenZachm = d && (zgodny || pogoda !== "slonce") ? d.zachm : 0.08 + losDnia(dna, 1) * 0.32;
  const zachm = pogoda === "deszcz" ? Math.max(0.86, zGenZachm) : pogoda === "snieg" ? Math.max(0.9, zGenZachm) : pogoda === "mgla" ? 1 : zGenZachm <= 0.6 ? zGenZachm : 0.42 + (zGenZachm - 0.6) * 0.4; // „słońce” z warunków meczu: najwyżej przejaśnienia

  // ——— opad ———
  let opad: PlanPogodySwiatla["opad"] = { rodzaj: "brak", natezenie: 0, mzawka: false };
  if (pogoda === "deszcz") {
    const z = d && d.rodzaj !== "brak" ? RODZAJ_DESZCZU[d.rodzaj] ?? 0.5 : 0.4 + losDnia(dna, 4) * 0.3;
    opad = { rodzaj: "deszcz", natezenie: ogr(z * (0.85 + losDnia(dna, 5) * 0.3)), mzawka: d?.rodzaj === "mzawka" };
  } else if (pogoda === "snieg") {
    const z = d && RODZAJ_SNIEGU[d.rodzaj] != null ? RODZAJ_SNIEGU[d.rodzaj] : 0.45 + losDnia(dna, 6) * 0.3;
    opad = { rodzaj: "snieg", natezenie: ogr(z * (0.85 + losDnia(dna, 7) * 0.3)), mzawka: false };
  }

  // ——— wiatr: siła z generatora, kierunek z DNA (w Polsce przeważa zachodni i południowo-zachodni) ———
  const kmh = d ? Math.max(3, d.wiatr) : 8 + losDnia(dna, 8) * 14;
  const porywy = d ? Math.max(kmh * 1.3, d.porywy) : kmh * 1.6;
  const zKierunku = (((d?.halny ? 190 : 255) + (losDnia(dna, 9) - 0.5) * 130) % 360 + 360) % 360;
  const doA = (zKierunku + 180) * RAD, odch = orientacjaBoiska(k.nazwa);
  // północ = −x, wschód = −z (jak w tv/slonce), obrót o odchyłkę osi boiska
  const nx = -Math.cos(doA), ez = -Math.sin(doA);
  const kier: [number, number] = [nx * Math.cos(odch) + ez * Math.sin(odch), -nx * Math.sin(odch) + ez * Math.cos(odch)];

  // ——— mgła: kategoria „mgła” albo jesienna mgła radiacyjna w dolinach i kotlinach (rano / po zmroku) ———
  const mies = w.data.getMonth() + 1;
  const nizina = lok.dolina || lok.kotlina;
  let gestosc = 0, dolina = false;
  if (pogoda === "mgla") { gestosc = ogr(0.5 + (nizina ? 0.22 : 0) + (d?.mglaCalyDzien ? 0.14 : 0) + (d?.mgla === 2 ? 0.1 : 0) + (losDnia(dna, 10) - 0.5) * 0.12, 0.35, 1); dolina = nizina; }
  else if (nizina && mies >= 9 && mies <= 11 && pogoda !== "snieg" && (d?.mgla ?? 0) >= 1 && (godz < 11 || wysSt < 6)) { gestosc = 0.22 + losDnia(dna, 11) * 0.12; dolina = true; }
  else if (pogoda === "deszcz") gestosc = 0.12 + opad.natezenie * 0.15;
  else if (pogoda === "snieg") gestosc = 0.15 + opad.natezenie * 0.2;
  // mecz w mgle trwa, dopóki sędzia ze środka widzi obie bramki — zasięg widzenia meczu ≥ ~250 m (gęściej: mecz by przerwano)
  const widocznosc = Math.round(pogoda === "mgla" ? 560 - gestosc * 340 : gestosc > 0 ? 900 - gestosc * 1400 : 4000);

  // ——— murawa: stan boiska z generatora (ten sam co w relacji i silniku meczu) ———
  const naw = w.nadpisz?.murawa ?? k.murawa;
  const pr = profilBoiska(k.id ?? k.nazwa, k.poziom, naw);
  const sb = d ? stanBoiska(pr, d, k.poziom) : undefined;
  const sztuczna = pr.nawierzchnia === "sztuczna";
  const pokrywaCm = Math.round(d?.pokrywa ?? 0);
  const zimaDaty = sniegDozwolony(w.data, -5); // grudzień–marzec (z listopadem) — śnieg może leżeć
  const sniegWokol = zimaDaty && (pogoda === "snieg" || pokrywaCm >= 2);
  const sniegNaPlycie = sb ? sb.snieg >= 1.5 : pogoda === "snieg" && !sztuczna && pr.nawierzchnia !== "podgrzewana";
  const odsniezona = sniegWokol && !sniegNaPlycie;
  const mokreKody = new Set(["mokra", "miekka", "ciezka", "blotnista", "kaluze", "zalana", "rozmarzajaca"]);
  let mokro = pogoda === "deszcz" ? 0.55 + opad.natezenie * 0.45 : sb && mokreKody.has(sb.kod) ? 0.45 : pogoda === "mgla" ? 0.25 : 0;
  if (pogoda === "snieg" && !sniegNaPlycie) mokro = 0.3;
  if (pogoda === "slonce") mokro *= zgodny ? 0.6 : 0; // po porannym deszczu murawa przesycha do meczu
  const kaluze = (sb ? sb.kod === "kaluze" || sb.kod === "zalana" || (sb.kod === "blotnista" && opad.natezenie > 0.5) : false) || (pogoda === "deszcz" && opad.natezenie > 0.75 && pr.drenaz < 0.7);
  const szron = !sniegNaPlycie && temp <= 1 && pogoda !== "deszcz" && (wysSt < 10 || pogoda === "mgla") ? ogr(0.35 + (1 - temp) * 0.08) : 0;

  // ——— jupitery: tylko gdy obiekt ma maszty (klasa B przy dziennym świetle) ———
  const obiektMa = w.nadpisz?.oswietlenie ?? k.oswietlenie ?? k.poziom <= 3;
  const ciemno = !!w.noc || wysSt < 9 || (wysSt < 22 && (zachm > 0.85 || gestosc > 0.3));
  const wlaczone = obiektMa && ciemno;
  const moc = k.poziom <= 1 ? 1 : k.poziom <= 3 ? 0.85 : k.poziom <= 5 ? 0.65 : 0.5;
  if (pora === "noc" && !wlaczone) pora = "zmierzch"; // bez świateł nikt nie gra po zmroku — najwyżej szarówka
  if (pora === "noc" && !w.noc && wysSt > -10) pora = "zmierzch";

  // ——— ekspozycja (ACES): pochmurno jaśniej, słońce w zenicie ciemniej, zmierzch podniesiony, śnieg odbija ———
  let ekspozycja = pora === "dzien" ? 0.94 + zachm * 0.2 : pora === "zlota" ? 1.1 + zachm * 0.1 : pora === "zmierzch" ? (wlaczone ? 1.08 : 1.2) : wlaczone ? 1.02 : 1.25;
  if (sniegWokol && pora === "dzien") ekspozycja -= 0.08;
  if (pogoda === "mgla") ekspozycja += 0.04;

  const profil = PROFILE[w.lekka ? "lekki" : w.telefon ? "telefon" : "komputer"];
  const opis = [
    `${miasto} (${lok.lat.toFixed(2)}°N)`, `słońce ${wysSt.toFixed(0)}° (${pora})`, `${Math.round(temp)}°C`,
    pogoda === "slonce" ? (zachm < 0.3 ? "pogodnie" : "przejaśnienia") : pogoda === "deszcz" ? (opad.mzawka ? "mżawka" : opad.natezenie > 0.8 ? "ulewa" : "deszcz") : pogoda === "snieg" ? (opad.natezenie > 0.8 ? "śnieżyca" : "śnieg") : "mgła",
    `zachm. ${Math.round(zachm * 100)}%`, `wiatr ${Math.round(kmh)} km/h (porywy ${Math.round(porywy)}) z ${Math.round(zKierunku)}°`,
    gestosc > 0 ? `mgła ${dolina ? "w dolinie " : ""}${Math.round(gestosc * 100)}% (widać ~${widocznosc} m)` : "",
    `murawa: ${pogoda === "deszcz" && !(sb && mokreKody.has(sb.kod)) ? "mokra murawa" : pogoda === "slonce" && !zgodny && sb?.mokro ? "przeschnięta" : sb?.nazwa ?? "—"}${kaluze ? ", kałuże" : ""}${odsniezona ? ", odśnieżona" : ""}${sniegWokol ? `, śnieg wokół${pokrywaCm ? ` ${pokrywaCm} cm` : ""}` : ""}`,
    obiektMa ? (wlaczone ? "jupitery włączone" : "jupitery wyłączone") : "brak masztów — dzienne światło",
  ].filter(Boolean).join(" · ");

  return {
    dna, data: w.data, godz, lat: lok.lat, lon: lok.lon, miasto, slonce, pora, wysSt, pogoda, temp, zachm, opad,
    wiatr: { kmh, porywy, zKierunku, kier }, mgla: { gestosc, dolina, widocznosc },
    murawa: { kod: sb?.kod ?? "dobra", mokro: ogr(mokro), kaluze, szron, sniegPole: sniegNaPlycie, sniegWokol, sztuczna, nadpisana: !!w.nadpisz?.murawa, odsniezona, pokrywaCm },
    jupitery: { obiektMa, wlaczone, moc }, ekspozycja, profil, chmuryZiarno: losDnia(dna, 12), opis,
    sezon: (() => { try { return sezonSceny(lok, ziarno, d, w.data, godz, temp, pogoda); } catch { return undefined; } })(),
  };
}

/** Plan dla meczu w grze: stan gry → ziarno świata; kategoria i pora z warunków meczu (MeczNaZywo). */
export function planMeczu(s: StanGry, klub: Klub, data: Date, godz: string | undefined, o: { pogoda?: KategoriaPogody; noc?: boolean; telefon?: boolean; lekka?: boolean; nadpisz?: WejsciePlanu["nadpisz"] }): PlanPogodySwiatla {
  let ziarno: number | undefined;
  try { ziarno = ziarnoPogody({ ...s } as StanGry); } catch { ziarno = undefined; } // kopia — widok niczego nie zapisuje w stanie
  return planPogodySwiatla({ data, godz, klub, ziarno, ...o });
}

/** Pogoda meczu dla ubioru (stroje 3D: termoaktywne koszulki, legginsy, rękawiczki, przerwy na nawodnienie).
 *  Stabilne API: ten sam mecz (klub gospodarza + data GRY + godzina) → zawsze te same wartości. Ziarno pogody świata
 *  zapisywane w stanie gry (`s.ziarnoPogody`, tworzone przy pierwszym użyciu przez generatorPogody.ziarnoPogody). */
export interface PogodaUbioru {
  /** temperatura powietrza [°C] w godzinie meczu */ temp: number;
  /** temperatura odczuwalna [°C]: chłód wiatru (≤ 10°C, wiatr > 4,8 km/h) albo upał z wilgotnością */ odczuwalna: number;
  opad: "brak" | "deszcz" | "snieg"; /** natężenie opadu 0..1 */ natezenie: number;
  /** wiatr średni i porywy [km/h] */ wiatr: number; porywy: number;
  /** IFAB/PZPN: przerwa na nawodnienie (odczuwalna ≥ 32°C) */ przerwaNaNawodnienie: boolean;
  /** nisko stojące, razące słońce (pogodnie, wysokość 2–35°) — czapka bramkarza (generatorUbioru) */ slonceNisko?: boolean;
  kategoria: KategoriaPogody;
}
export function pogodaUbioruMeczu(s: StanGry, klub: Klub, data: Date, godz?: string, pogoda?: KategoriaPogody): PogodaUbioru {
  let ziarno: number | undefined;
  try { ziarno = ziarnoPogody(s); } catch { ziarno = undefined; } // zapis ziarna w stanie gry — determinizm między sesjami
  const p = planPogodySwiatla({ data, godz, klub, ziarno, pogoda });
  const t = p.temp, v = p.wiatr.kmh;
  let odcz = t;
  if (t <= 10 && v > 4.8) odcz = 13.12 + 0.6215 * t - 11.37 * Math.pow(v, 0.16) + 0.3965 * t * Math.pow(v, 0.16); // wind chill (JAG/TI)
  else if (t >= 26) odcz = t + (p.pogoda === "slonce" ? (1 - p.zachm) * 3 : 1) + Math.max(0, t - 30) * 0.4; // słońce i parność
  odcz = Math.round(odcz * 10) / 10;
  return { temp: Math.round(t * 10) / 10, odczuwalna: odcz, opad: p.opad.rodzaj, natezenie: p.opad.natezenie, wiatr: Math.round(v), porywy: Math.round(p.wiatr.porywy), przerwaNaNawodnienie: odcz >= 32, kategoria: p.pogoda, slonceNisko: p.pogoda === "slonce" && p.zachm < 0.5 && p.wysSt > 2 && p.wysSt < 35 };
}
