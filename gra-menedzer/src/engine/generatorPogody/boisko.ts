// Stan boiska w dniu meczu: zależy od nawierzchni (podgrzewana / naturalna / sztuczna), drenażu i zaplecza klubu
// (szczebel + indywidualny charakter obiektu), a przede wszystkim od pogody z ostatnich dni — nasiąkniętej gleby,
// przemarzniętego gruntu, pokrywy śnieżnej. Wynik: kod stanu, opis po polsku, „grywalność" (0–1, podstawa decyzji
// sędziego) oraz wpływ na grę (gole, kontuzje, atut gospodarza znającego swoje „kartoflisko").
import type { DzienPogody } from "./przebieg";
import { hashTekstu, u01 } from "./szum";

export type Nawierzchnia = "podgrzewana" | "naturalna" | "sztuczna";
export type KodBoiska = "idealna" | "dobra" | "twarda" | "miekka" | "ciezka" | "blotnista" | "kaluze" | "zalana" | "rozmarzajaca" | "zmrozona" | "zasniezona" | "oblodzona" | "nagrzana" | "mokra";

export interface ProfilBoiska {
  nawierzchnia: Nawierzchnia;
  /** jakość odwodnienia 0..1 (Ekstraklasa ~0,95, B-klasa ~0,25) */ drenaz: number;
  /** zaplecze do odśnieżania i pielęgnacji */ sprzet: "ciezki" | "podstawowy" | "brak";
  /** zraszacze (latem murawa nie wysycha na kamień) */ zraszanie: boolean;
  /** dostęp do zastępczego boiska ze sztuczną nawierzchnią w okolicy (orlik / boisko gminne) */ zastepczeSztuczne: boolean;
  /** klub-gospodarz (do korekty z murawy klubu gracza — engine/murawa) */ klubId?: string;
}

/** Hak: korekta profilu i stanu boiska z modułu murawy (engine/murawa/boiskoHak.ts rejestruje się przy imporcie). */
export interface KorektaBoiska { profil?: (klubId: string, pr: ProfilBoiska) => Partial<ProfilBoiska> | null; stan?: (pr: ProfilBoiska, poziom: number, b: StanBoiska) => StanBoiska }
let _korekta: KorektaBoiska | null = null;
export function zarejestrujKorekteBoiska(k: KorektaBoiska | null): void { _korekta = k; }

export interface StanBoiska {
  kod: KodBoiska; nazwa: string; opis: string;
  /** 0 = nie do gry, 1 = idealnie */ grywalnosc: number;
  snieg: number; // cm śniegu na płycie w chwili meczu (po odśnieżaniu)
  mokro: boolean;
  /** mnożnik ryzyka kontuzji (do silnika meczu) */ kontuzje: number;
  /** mnożnik goli (ciężkie boisko = mniej składnych akcji) */ gole: number;
  /** mnożnik atutu gospodarza (swoje „kartoflisko" zna najlepiej) */ atut: number;
  /** dodatkowy ubytek kondycji po meczu (punkty) */ zmeczenie: number;
}

// Drenaż wg szczebla (Ekstraklasa … klasa B): profesjonalne systemy → płyty gminne bez odwodnienia.
const DRENAZ = [0.95, 0.85, 0.72, 0.6, 0.5, 0.42, 0.35, 0.3, 0.26];

/** Domyślna nawierzchnia wg szczebla (jak w silniku sezonu — dla starych zapisów bez pola `murawa`). */
export const nawierzchniaDomyslna = (poziom: number): Nawierzchnia => (poziom <= 2 ? "podgrzewana" : poziom <= 4 ? "naturalna" : "sztuczna");

/** Profil boiska klubu: deterministyczny z id klubu (każdy obiekt ma swój charakter: jeden zawsze pływa, inny trzyma się dobrze). */
export function profilBoiska(klubId: string, poziom: number, murawa?: Nawierzchnia): ProfilBoiska {
  const naw = murawa ?? nawierzchniaDomyslna(poziom);
  const h = hashTekstu(`boisko|${klubId}`), u = (k: number) => u01(h, k);
  const p = Math.max(1, Math.min(9, poziom));
  let drenaz = DRENAZ[p - 1] + (u(1) - 0.5) * 0.26;
  if (naw === "podgrzewana") drenaz = Math.max(drenaz, 0.86);
  if (naw === "sztuczna") drenaz = Math.max(drenaz, 0.72 + u(2) * 0.2);
  drenaz = Math.max(0.08, Math.min(0.99, drenaz));
  const sprzet = p <= 3 ? "ciezki" : p <= 6 ? (u(3) < 0.75 ? "podstawowy" : "ciezki") : u(3) < 0.45 ? "podstawowy" : "brak";
  const pr: ProfilBoiska = { nawierzchnia: naw, drenaz, sprzet, zraszanie: p <= 4 || u(4) < 0.35, zastepczeSztuczne: naw !== "sztuczna" && (p >= 4 ? u(5) < 0.6 : u(5) < 0.3), klubId };
  const kor = _korekta?.profil?.(klubId, pr);
  return kor ? { ...pr, ...kor } : pr;
}

const NAZWY: Record<KodBoiska, string> = {
  idealna: "murawa idealna", dobra: "murawa w dobrym stanie", twarda: "twarde, przesuszone boisko", miekka: "miękka, nasiąknięta murawa",
  ciezka: "ciężkie, grząskie boisko", blotnista: "błoto w polach karnych", kaluze: "kałuże na boisku", zalana: "boisko pod wodą",
  rozmarzajaca: "rozmarzająca murawa — błoto na zmarzniętym gruncie", zmrozona: "zmrożona, twarda i nierówna murawa",
  zasniezona: "boisko pod śniegiem", oblodzona: "oblodzona nawierzchnia", nagrzana: "rozgrzana sztuczna trawa", mokra: "mokra, szybka nawierzchnia",
};

/**
 * Stan boiska w dniu meczu.
 * @param d pogoda dnia meczu (z historią: gleba, mróz w gruncie, pokrywa)
 * @param odsniezone czy przed meczem odśnieżono płytę (akcja kibiców / firma)
 */
export function stanBoiska(pr: ProfilBoiska, d: DzienPogody, poziom: number, odsniezone = false): StanBoiska {
  const b = stanBoiskaPogody(pr, d, poziom, odsniezone);
  return _korekta?.stan && pr.klubId ? _korekta.stan(pr, poziom, b) : b;
}
function stanBoiskaPogody(pr: ProfilBoiska, d: DzienPogody, poziom: number, odsniezone: boolean): StanBoiska {
  const naw = pr.nawierzchnia;
  // śnieg na płycie w chwili meczu: pokrywa z rana + część dzisiejszego opadu
  let snieg = Math.max(0, d.pokrywa - d.swiezySnieg * 0.5);
  const odsniez = odsniezone || pr.sprzet === "ciezki" || (pr.sprzet === "podstawowy" && snieg < 12);
  if (naw === "podgrzewana") snieg = d.rodzaj === "sniezyca" ? 2 : 0;
  else if (odsniez && snieg > 0) snieg = Math.min(snieg, d.swiezySnieg > 3 ? 2 : 0.5) * (odsniezone ? 0.5 : 1);
  // woda w wierzchniej warstwie: gleba + deszcz dnia (część przed meczem) + seria opadów
  const woda = d.gleba * 0.75 + Math.min(1.2, (d.opad * 0.6) / 22) + d.opad3 / 90;
  const efekt = woda * (1.35 - pr.drenaz);
  const mr = d.mrozGleby;
  const s = (kod: KodBoiska, grywalnosc: number, x: Partial<StanBoiska> = {}): StanBoiska => ({
    kod, nazwa: NAZWY[kod], opis: x.opis ?? NAZWY[kod], grywalnosc: Math.max(0, Math.min(1, grywalnosc)), snieg: Math.round(snieg * 10) / 10,
    mokro: x.mokro ?? false, kontuzje: x.kontuzje ?? 1, gole: x.gole ?? 1, atut: x.atut ?? 1, zmeczenie: x.zmeczenie ?? 0,
  });
  const nisko = poziom >= 5;

  if (naw === "podgrzewana") {
    if (snieg > 0) return s("zasniezona", 0.75, { opis: "śnieg sypie w trakcie meczu — mimo podgrzewania płyta bieleje, linie odśnieżane w przerwie", gole: 0.9, kontuzje: 1.05 });
    if (efekt > 0.95 && d.opad >= 30) return s("kaluze", 0.4, { opis: "nawałnica — nawet nowoczesny drenaż nie nadąża, piłka staje w kałużach", mokro: true, gole: 0.85, kontuzje: 1.1 });
    if (d.opad >= 2) return s("mokra", 0.97, { opis: "mokra, równa murawa — piłka szybko chodzi po trawie", mokro: true, gole: 1.02 });
    return s(poziom <= 2 ? "idealna" : "dobra", 1, { gole: 1.02, kontuzje: 0.92 });
  }

  if (naw === "sztuczna") {
    if (snieg >= 3) return s("zasniezona", Math.max(0, 1 - snieg / 9), { opis: `${Math.round(snieg)} cm śniegu na sztucznej trawie — bez odśnieżarki nie da się wyznaczyć linii`, gole: 0.85, kontuzje: 1.15, zmeczenie: 4 });
    const sniezy = d.rodzaj === "snieg" || d.rodzaj === "sniezyca";
    if (d.tMin < -1 && d.tMax < 2 && ((d.opad > 0.5 && !sniezy) || (d.gleba > 0.65 && d.swiezySnieg < 1))) return s("oblodzona", 0.3, { opis: "woda zamarzła między włóknami — sztuczna trawa jak lodowisko", kontuzje: 1.4, gole: 0.88 });
    if (d.tMax >= 28) return s("nagrzana", 0.95, { opis: `sztuczna trawa nagrzana w słońcu do ok. ${Math.round(d.tMax * 1.9)}°C — parzy przez korki`, kontuzje: 1.1, zmeczenie: 4 });
    if (d.opad >= 2) return s("mokra", 0.98, { opis: "mokra sztuczna trawa — piłka ślizga się i przyspiesza", mokro: true, gole: 1.03 });
    return s("dobra", 1, { opis: "równa sztuczna nawierzchnia", kontuzje: 1.02 });
  }

  // —— naturalna trawa bez podgrzewania ——
  if (snieg >= 3) return s("zasniezona", 1 - snieg / 9, { opis: `${Math.round(snieg)} cm śniegu na murawie${pr.sprzet === "brak" ? " — klub nie ma czym odśnieżyć" : ""}`, gole: 0.82, kontuzje: 1.2, zmeczenie: 5, atut: 1.04 });
  if (mr < -3 && d.tMin < 0 && (d.rodzaj === "marznacy" || (d.opad > 1 && d.tMax < 1.5 && (d.rodzaj === "deszcz" || d.rodzaj === "deszczSnieg" || d.rodzaj === "mzawka")))) return s("oblodzona", 0.2, { opis: d.rodzaj === "marznacy" ? "marznący deszcz — murawa pokryta szklanką lodu" : "deszcz na zmarznięty grunt — murawa pokryta skorupą lodu", kontuzje: 1.5, gole: 0.85 });
  if (mr < -8 && d.tMax < 3) {
    const g = 0.62 - (-mr - 8) / 28;
    return s("zmrozona", g, { opis: mr < -16 ? "grunt przemarznięty na kamień — koleiny i grudy jak beton" : "zmrożona murawa — twarda, nierówna, piłka skacze", kontuzje: 1.35, gole: 0.9, atut: 1.03 });
  }
  if (mr < -2.5 && d.tMax > 3) return s("rozmarzajaca", 0.58 - (nisko ? 0.05 : 0), { opis: "odwilż — wierzch murawy rozmarzł, pod spodem lód; woda nie wsiąka, korki grzęzną", mokro: true, kontuzje: 1.25, gole: 0.88, atut: 1.05, zmeczenie: 4 });
  if (efekt > 1.12) return s("zalana", 0.08, { opis: "boisko pod wodą — piłka nie toczy się nawet metr", mokro: true, kontuzje: 1.3, gole: 0.75 });
  if (efekt > 0.9) return s("kaluze", 0.36, { opis: "kałuże w polach karnych i na środku — piłka staje w wodzie", mokro: true, kontuzje: 1.2, gole: 0.82, atut: 1.06, zmeczenie: 6 });
  if (efekt > 0.72) return s("blotnista", 0.64, { opis: "błoto w polach karnych i na środku, murawa zryta korkami", mokro: true, kontuzje: 1.15, gole: 0.88, atut: 1.06, zmeczenie: 5 });
  if (efekt > 0.55) return s("ciezka", 0.82, { opis: "ciężkie, grząskie boisko — nogi zapadają się w murawie", mokro: true, kontuzje: 1.08, gole: 0.93, atut: 1.04, zmeczenie: 4 });
  if (efekt > 0.42) return s("miekka", 0.93, { opis: "miękka, nasiąknięta murawa", mokro: true, gole: 0.97, atut: 1.02, zmeczenie: 2 });
  if (d.gleba < 0.12 && d.mies >= 5 && d.mies <= 7 && !pr.zraszanie) return s("twarda", 0.9, { opis: "wypalona słońcem, twarda jak klepisko murawa — piłka kozłuje nieprzewidywalnie", kontuzje: 1.15, gole: 0.97, atut: 1.03 });
  if (d.opad >= 1.5) return s("mokra", 0.96, { opis: "mokra murawa — piłka nabiera prędkości", mokro: true, gole: 1.0 });
  return s(poziom <= 3 && pr.drenaz > 0.8 ? "idealna" : "dobra", 1, { kontuzje: poziom >= 7 ? 1.08 : 1 });
}
