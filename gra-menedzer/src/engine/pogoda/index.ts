// MECHANIZM POGODY KARIERY — fasada dla gry (StanGry) nad generatorem pogody (engine/generatorPogody: klimat 16 województw,
// ciągłość dzień po dniu z frontami, boisko, decyzja sędziego) i zjawiskami (./zjawiska: grad, przymrozek, szron, upał,
// pierwszy śnieg, termiczne pory roku). Jedno miejsce, z którego UI, wiadomości dnia, konferencje i sceny 3D biorą pogodę:
//   pogodaDniaKlubu(s, klubId?, data?)  — dzisiejsza aura w mieście klubu (temp. teraz/min/max, zjawiska, pora roku)
//   pogodaKolejki(s, kolejka, klubId?)  — temperatura i aura meczu kolejki do terminarza: wynik (rozegrany), prognoza (≤ 10 dni)
//                                          albo norma klimatyczna (dalej — uczciwie: nikt nie zna pogody za miesiąc)
//   wiadomosciPogodyDnia(s, data)       — newsy: pierwszy śnieg, grad, przymrozek, upał (przerwa na schłodzenie), orkan, odwilż…
//   komentarzPogodyPoMeczu(s)           — wypowiedź trenera rywala / asystenta na konferencji po meczu w trudnych warunkach
//   sezonSceny(...)                     — wskazówki dla 3D: liście, czapki kibiców, szron i śnieg na trybunach, grad
// DETERMINISTYCZNY z ziarna kariery (s.ziarnoPogody), miejsca i daty — ten sam dzień zawsze wygląda tak samo.
import type { StanGry, Klub } from "../types";
import type { Pogoda } from "../pogoda";
import { dataGry } from "../extranet";
import { lokalizacjaKlubu, nrDaty, nrDniaMeczu, pogodaDnia, tempOGodzinie, warunkiMeczuKlubu, ziarnoPogody, type DzienPogody } from "../generatorPogody";
import { normaDnia, przebieg } from "../generatorPogody/przebieg";
import { hashTekstu, u01 } from "../generatorPogody/szum";
import { wMiejscowosci } from "../audyt2026/miejsce";
import { dopKlubu } from "../odmiana";
import type { Lokalizacja } from "../generatorPogody/klimat";
import { NAZWA_PORY4, NAZWA_PORY_TERM, poraRoku4, poraTermiczna, przerwaNaSchlodzenie, tMinGrunt, zjawiskaDnia, odczuwalna, grad, type PoraRoku4, type PoraTermiczna, type Zjawisko } from "./zjawiska";

export * from "./zjawiska";

const IKONA_DNIA = (d: DzienPogody): string =>
  d.rodzaj === "burza" ? "⛈️" : d.rodzaj === "snieg" || d.rodzaj === "sniezyca" ? "🌨️" : d.rodzaj === "deszczSnieg" || d.rodzaj === "marznacy" ? "🌨️"
  : d.opad >= 1 ? "🌧️" : d.mgla >= 1 && d.mglaCalyDzien ? "🌫️" : d.porywy >= 60 ? "🌬️" : d.zachm < 0.35 ? (d.tMax >= 28 ? "🥵" : "☀️") : d.zachm < 0.65 ? "⛅" : "☁️";

const SLOWO_OPADU: Record<string, string> = { mzawka: "mżawka", deszcz: "deszcz", przelotny: "przelotny deszcz", ulewa: "ulewa", burza: "burza", deszczSnieg: "deszcz ze śniegiem", snieg: "śnieg", sniezyca: "śnieżyca", marznacy: "marznący deszcz" };

export interface PogodaDnia {
  data: Date; nr: number; miasto: string;
  dzien: DzienPogody;
  /** temperatura teraz (o podanej godzinie), minimum i maksimum dobowe [°C] */ temp: number; tMin: number; tMax: number;
  /** przy gruncie o świcie (przymrozki przygruntowe) */ tGrunt: number;
  odczuwalna: number;
  ikona: string; nazwa: string;
  pora: PoraRoku4; poraNazwa: string; poraTerm: PoraTermiczna; poraTermNazwa: string;
  zjawiska: Zjawisko[];
  /** jedno zdanie: „Białystok: −3…1°C, pochmurno, rano szron” */ opis: string;
}

function lokKlubu(s: StanGry, klubId?: string): { k: Klub | undefined; lok: Lokalizacja } {
  const k = s.kluby[klubId ?? s.mojKlub];
  return { k, lok: lokalizacjaKlubu(k ?? { miasto: "Warszawa" }) };
}
function dataBiezaca(s: StanGry): Date { try { return dataGry(s); } catch { return new Date(); } }

/** Aura dnia w mieście klubu (domyślnie: klub gracza, dzień gry, godz. 12). */
export function pogodaDniaKlubu(s: StanGry, klubId?: string, data?: Date, godz = 12): PogodaDnia {
  const { k, lok } = lokKlubu(s, klubId);
  const dt = data ?? dataBiezaca(s), nr = nrDaty(dt), z = ziarnoPogody(s);
  const d = pogodaDnia(lok, z, nr);
  const temp = tempOGodzinie(d, godz);
  const zj = zjawiskaDnia(lok, z, d, { godz });
  const pt = poraTermiczna(lok, z, nr), p4 = poraRoku4(dt);
  const op = d.rodzaj === "brak" ? (d.zachm < 0.35 ? "pogodnie" : d.zachm < 0.65 ? "przejaśnienia" : "pochmurno") : SLOWO_OPADU[d.rodzaj] ?? "opady";
  const g = grad(lok, z, d);
  const nazwa = g.grad ? "burza z gradem" : op;
  const cz = [`${Math.round(d.tMin)}…${Math.round(d.tMax)}°C`, nazwa];
  for (const x of zj.slice(0, 2)) if (!cz.includes(x.opis) && x.kod !== "grad" && x.kod !== "burza") cz.push(x.opis);
  if (d.pokrywa >= 1) cz.push(`śniegu ${Math.round(d.pokrywa)} cm`);
  return {
    data: dt, nr, miasto: k?.miasto ?? lok.miasto, dzien: d, temp, tMin: Math.round(d.tMin), tMax: Math.round(d.tMax), tGrunt: Math.round(tMinGrunt(d)),
    odczuwalna: Math.round(odczuwalna(temp, d.wiatr, d.zachm, d.opad)), ikona: g.grad ? "🌨️" : IKONA_DNIA(d), nazwa,
    pora: p4, poraNazwa: NAZWA_PORY4[p4], poraTerm: pt.pora, poraTermNazwa: NAZWA_PORY_TERM[pt.pora], zjawiska: zj,
    opis: `${k?.miasto ?? lok.miasto}: ${cz.join(", ")}`,
  };
}

export interface PogodaKolejki {
  kolejka: number; nr: number; dom: string;
  /** temperatura w godzinie meczu (wynik / prognoza) albo norma klimatyczna o tej porze */ temp: number;
  ikona: string; nazwa: string;
  typ: "rozegrany" | "prognoza" | "norma";
  /** krótko do wiersza terminarza: „3°C ☁️”, „śr. 5°C” */ krotko: string;
  /** ryzyko odwołania (tylko prognoza) */ zagrozony?: boolean;
}

/** Aura meczu danej kolejki dla klubu (terminarz, kalendarz). Prognoza tylko na ≤ 10 dni naprzód; dalej norma klimatyczna. */
export function pogodaKolejki(s: StanGry, kolejka: number, klubId = s.mojKlub): PogodaKolejki | null {
  const k = s.kluby[klubId]; if (!k) return null;
  const lg = s.ligi[k.poziom - 1];
  const para = lg?.terminarz[kolejka]?.find(([a, b]) => a === klubId || b === klubId);
  if (!para) return null;
  const dom = para[0];
  const nr = nrDniaMeczu(s, dom, kolejka);
  const dzis = nrDaty(dataBiezaca(s));
  const dalej = nr - dzis;
  if (dalej > 10) {
    const lok = lokalizacjaKlubu(s.kluby[dom] ?? k), n = normaDnia(lok, nr);
    const t = Math.round(n.tSr + (n.tMax - n.tSr) * 0.75); // popołudnie
    return { kolejka, nr, dom, temp: t, ikona: "🌡️", nazwa: "norma klimatyczna", typ: "norma", krotko: `śr. ${t}°C` };
  }
  const w = warunkiMeczuKlubu(s, dom, { kolejka, zTerminem: false, nr });
  const typ = dalej < 0 || kolejka < s.kolejka ? "rozegrany" : "prognoza";
  return { kolejka, nr, dom, temp: w.temp, ikona: w.ikona, nazwa: w.nazwa, typ, krotko: `${w.temp}°C ${w.ikona}`, zagrozony: typ === "prognoza" && !w.decyzja.odbywa };
}

// ——————————————————————— wiadomości dnia ———————————————————————
const wez = <T,>(h: number, l: T[]): T => l[h % l.length];
const wMiescie = (m: string) => wMiejscowosci(m); // „w Białymstoku”, „we Wrocławiu”; niepewne → „w miejscowości X”

/** Wiadomości pogodowe dnia dla klubu gracza (0–2, tylko gdy coś się dzieje). */
export function wiadomosciPogodyDnia(s: StanGry, data?: Date): string[] {
  const k = s.kluby[s.mojKlub]; if (!k) return [];
  const p = pogodaDniaKlubu(s, s.mojKlub, data);
  const h = hashTekstu(`wiad|${p.nr}|${k.id}`);
  const out: string[] = [];
  const naw = k.murawa ?? (k.poziom <= 2 ? "podgrzewana" : k.poziom <= 4 ? "naturalna" : "sztuczna");
  const kier = k.poziom <= 3 ? "kierownik ds. murawy" : k.poziom <= 6 ? "gospodarz obiektu" : "pan Zdzisiu od boiska";
  const lok = lokalizacjaKlubu(k), zz = ziarnoPogody(s);
  const wczesniej = (dni: number) => przebieg(lok, zz, p.nr - dni, p.nr - 1);
  for (const z of p.zjawiska) {
    if (out.length >= 2 || z.waga < 0.4) break;
    // epizody, nie codzienność: upał — pierwszy dzień fali; przymrozek — pierwszy od tygodnia (jesienią: pierwszy w sezonie)
    if ((z.kod === "upal" || z.kod === "skwar") && wczesniej(1).some((d) => d.tMax >= (z.kod === "skwar" ? 33 : 30))) continue;
    if (z.kod === "przymrozek" || z.kod === "przymrozekGrunt") {
      const m = p.data.getMonth() + 1, ile = m >= 9 ? Math.max(7, p.nr - nrDaty(new Date(p.data.getFullYear(), 7, 15))) : 7;
      if (wczesniej(ile).some((d) => tMinGrunt(d) <= 0)) continue;
    }
    if (z.kod === "mrozSiarczysty" && wczesniej(5).some((d) => d.tMin <= -15)) continue;
    if ((z.kod === "upal" || z.kod === "skwar") && wczesniej(7).some((d) => d.tMax >= 30)) continue; // łowca N15: fala upałów — komunikat raz, nie co kilka dni
    switch (z.kod) {
      case "pierwszySnieg":
        out.push(`❄️ Pierwszy śnieg tej zimy ${wMiescie(p.miasto)}! ${wez(h, [
          naw === "podgrzewana" ? "Podgrzewanie murawy włączone na stałe — płyta zostaje zielona, wokół biało." : naw === "sztuczna" ? "Na sztucznym boisku odśnieżarka poszła w ruch, trening bez zmian." : `${kier[0].toUpperCase()}${kier.slice(1)} wyciąga łopaty, a do magazynu trafia komplet pomarańczowych piłek.`,
          "Zawodnicy po treningu urządzili bitwę na śnieżki, a magazynier wydał rękawiczki i kominiarki.",
          "W szatni od razu temat: kiedy przerwa zimowa i dokąd na obóz.",
        ])}`); break;
      case "grad":
        out.push(`🌨️ ${z.opis[0].toUpperCase()}${z.opis.slice(1)} przeszła nad okolicą. ${naw === "sztuczna" ? "Sztuczna trawa przetrwała, ale grad wybił dziurę w daszku nad ławką rezerwowych." : `Grad posiekał murawę — ${kier} ocenia straty, trening przeniesiony na boisko boczne.`}`); break;
      case "skwar": case "upal": {
        const cb = przerwaNaSchlodzenie(p.dzien, 17);
        out.push(`🥵 ${z.kod === "skwar" ? "Skwar" : "Upał"} ${wMiescie(p.miasto)}: do ${p.tMax}°C. ${wez(h, ["Trening przesunięty na wieczór, przy linii skrzynki wody i izotoniki.", "Zajęcia o 7:00 rano, zanim słońce rozgrzeje płytę — po południu tylko odnowa.", "Krótszy trening, częste przerwy na picie, a kierownik rozwiesił siatki cieniujące przy ławce.", "Zraszacze chodzą od świtu, sztab mierzy wagę zawodników przed i po zajęciach.", "Trening w dwóch turach: rano taktyka, wieczorem gierki — w środku dnia cisza w szatni."])}${cb.jest ? " Przy takiej temperaturze sędzia zarządzi w meczu przerwy na schłodzenie (ok. 30. i 75. minuty)." : ""}`); break;
      }
      case "przymrozek": case "przymrozekGrunt": case "zimniOgrodnicy":
        out.push(`🌡️ ${z.kod === "zimniOgrodnicy" ? `Zimni ogrodnicy nie odpuszczają — ` : ""}${z.opis[0].toUpperCase()}${z.opis.slice(1)}. ${wez(h, ["Rano murawa biała od szronu — trening dopiero od 11:00, żeby nie niszczyć zmrożonej trawy.", "Greenkeeper prosi, by nie wchodzić na płytę przed odmarznięciem — zmrożone źdźbła łamią się pod korkami.", "Rozgrzewka w kurtkach, potem i tak wszyscy w krótkich rękawkach."])}`); break;
      case "golodz":
        out.push(`🧊 Gołoledź ${wMiescie(p.miasto)} — dojazd na trening jak po lodowisku, ${naw === "naturalna" ? "na boisko nikt dziś nie wejdzie" : "zajęcia przeniesione na siłownię i halę"}.`); break;
      case "mrozSiarczysty":
        out.push(`🥶 Siarczysty mróz (${p.tMin}°C). ${naw === "podgrzewana" ? "Podgrzewanie murawy pracuje pełną mocą — rachunek za gaz będzie słony." : "Grunt przemarznięty na kamień, zajęcia w hali i na siłowni."}`); break;
      case "orkan": case "halny":
        out.push(`🌪️ ${z.nazwa} ${wMiescie(p.miasto)}: ${z.opis}. ${wez(h, ["Bramki treningowe przywiązane do płotu, siatki zdjęte.", "Wiatr zerwał baner sponsora z ogrodzenia — porządkowi zbierają go z parkingu.", "Trening skrócony: piłki odlatywały za piłkochwyty."])}`); break;
      case "odwilz":
        out.push(`💧 Odwilż po mroźnych dniach — ${naw === "naturalna" ? "wierzch murawy rozmarza w błoto na zmarzniętym gruncie, boisko zamknięte do odwołania" : "śnieg zamienia się w breję, odśnieżarka zbiera wodę z narożników"}.`); break;
      case "ulewa": case "sniezyca":
        if (z.waga >= 0.6) out.push(`${z.kod === "ulewa" ? "🌧️" : "🌨️"} ${z.opis[0].toUpperCase()}${z.opis.slice(1)} ${wMiescie(p.miasto)} — ${z.kod === "ulewa" ? (naw === "naturalna" ? "kałuże w polach karnych, trening na boisku bocznym" : "drenaż ledwo nadąża") : "do jutra płyta pod śniegiem, prace odśnieżania od świtu"}.`); break;
      default: break;
    }
  }
  return out;
}

// ——————————————————————— konferencja / wypowiedzi po meczu ———————————————————————
/** Wypowiedź z konferencji po meczu rozegranym w trudnych warunkach (trener rywala albo asystent). null = warunki normalne. */
export function komentarzPogodyPoMeczu(s: StanGry, p: Pogoda | undefined, rywalId?: string): string | null {
  const w = wypowiedzRywalaOPogodzie(s, p, rywalId);
  if (!w || (w.h >>> 9) % 100 >= 60) return null; // nie po każdym meczu — tylko gdy dziennikarze o to zapytają
  return `🎙 ${w.kto} ${w.gdzie}: „${w.cytat}”`;
}

/** Pogoda ostatniego meczu gracza (ustalona w dniu meczu), jeśli mecz był przed chwilą — do konferencji pomeczowej. */
export function pogodaOstatniegoMeczu(s: StanGry): Pogoda | undefined {
  const x = s.prognoza;
  if (!x || !x.final || x.sezon !== s.sezon || (x.kolejka !== s.kolejka && x.kolejka !== s.kolejka - 1)) return undefined;
  return x.final;
}
/** Oznacz pogodę ostatniego meczu jako skomentowaną (konferencja podjęła temat — bez powtórki w wiadomościach). */
export function oznaczPogodeSkomentowana(s: StanGry): void { if (s.prognoza) s.prognoza.skomentowana = true; }

/** Wypowiedź trenera rywala o warunkach (bez losowania „czy w ogóle”) — dla konferencji pomeczowej i wiadomości. */
export function wypowiedzRywalaOPogodzie(s: StanGry, p: Pogoda | undefined, rywalId?: string): { kto: string; trener: string; gdzie: string; cytat: string; kod: string; mroz: boolean; upal: boolean; h: number } | null {
  if (!p || p.odbywa === false || p.nazwa === "Termin rezerwowy") return null;
  const kod = p.kod ?? "", boisko = p.kodBoiska ?? "", t = p.temp;
  const trudne = ["deszcz", "sztorm", "snieg", "mroz", "mgla", "upal", "wiatr"].includes(kod) || /zmroz|zasniez|kaluze|blotnista|oblodz|rozmarz|zalana|ciezka/.test(boisko) || (t != null && (t <= -3 || t >= 29));
  if (!trudne) return null;
  const ryw = rywalId ? s.kluby[rywalId] : undefined;
  const h = hashTekstu(`konf|${s.sezon}|${s.kolejka}|${s.mojKlub}|${kod}`);
  const poziom = s.kluby[s.mojKlub]?.poziom ?? 1;
  const kto = ryw?.trenerNazwisko ? `${ryw.trenerNazwisko} (trener ${dopKlubu(ryw.nazwa)})` : ryw ? `Trener ${dopKlubu(ryw.nazwa)}` : "Trener rywali";
  const trener = ryw?.trenerNazwisko ? `trener ${ryw.trenerNazwisko}` : ryw ? `trener ${dopKlubu(ryw.nazwa)}` : "trener rywali";
  // konferencje prasowe są w ligach centralnych i III lidze; niżej — lokalny portal albo rozmowa przy linii
  const gdzie = poziom <= 4 ? "na konferencji" : poziom <= 6 ? "w rozmowie z lokalnym portalem" : "po meczu, jeszcze przy linii";
  const tt = t != null ? `${t}` : "";
  const warunek: Record<string, string[]> = {
    deszcz: ["Na takim boisku nie da się grać kombinacyjnie — piłka stawała w kałużach.", "Lało od pierwszej minuty, to była bardziej walka niż piłka.", "Mokra murawa, śliska piłka — kto lepiej to zniósł, ten wygrał pojedynki."],
    sztorm: ["Przy takim wietrze każde wybicie to była loteria.", "Wiatr robił z piłką, co chciał — w drugiej połowie nie dało się dograć do skrzydła."],
    wiatr: ["Wiatr bardzo przeszkadzał, długie piłki lądowały za linią.", "Graliśmy połowę pod wiatr i to było czuć w nogach."],
    snieg: ["Na śniegu każdy kontakt z piłką to niespodzianka — dobrze, że była pomarańczowa piłka, bo białej byśmy nie widzieli.", "Śnieg sypał cały mecz, linie trzeba było odśnieżać w przerwie. W takich warunkach liczy się charakter."],
    mroz: [`Przy minus ${tt.replace("-", "")} stopniach murawa była twarda jak beton, piłka skakała na wysokość kolan.`, "Mróz robi swoje — mięśnie sztywne, łatwo o uraz. Dobrze, że obyło się bez kontuzji."],
    mgla: ["Momentami z ławki nie widziałem, co się dzieje pod drugą bramką.", "W tej mgle nawet sędzia miał problem — dobrze, że w ogóle zagraliśmy."],
    upal: [`W ${tt} stopniach trudno grać pressingiem przez dziewięćdziesiąt minut — przerwy na schłodzenie bardzo pomogły.`, "Upał zabrał nam siły w drugiej połowie, zmiany musiały wejść wcześniej."],
  };
  const boiskoZd: [RegExp, string[]][] = [
    [/zmroz|oblodz/, ["Boisko było zmrożone, piłka odbijała się nieprzewidywalnie.", "Na takiej nawierzchni ryzyko kontuzji jest ogromne — zawodnicy grali z dużą ostrożnością."]],
    [/zasniez/, ["Na zaśnieżonym boisku nie było mowy o graniu po ziemi."]],
    [/kaluze|zalana|blotnista/, ["Błoto w polach karnych — piłka nie toczyła się nawet metr.", "Boisko było w fatalnym stanie, ale warunki były takie same dla obu drużyn."]],
    [/rozmarz|ciezka/, ["Ciężkie, grząskie boisko — nogi zapadały się w murawę, siły uciekały szybciej niż zwykle."]],
  ];
  let l = warunek[kod] ?? [];
  for (const [re, z] of boiskoZd) if (re.test(boisko)) { l = [...z, ...l]; break; }
  if (!l.length) l = t != null && t <= -3 ? warunek.mroz : t != null && t >= 29 ? warunek.upal : [];
  if (!l.length) return null;
  const zakonczenie = wez(h >>> 4, ["", " Ale nie szukam wymówek.", " Takie warunki to też część piłki.", " Nie chcę się tłumaczyć pogodą."]);
  return { kto, trener, gdzie, cytat: `${wez(h, l)}${zakonczenie}`, kod, mroz: t != null && t <= -3 || kod === "mroz", upal: t != null && t >= 29 || kod === "upal", h };
}

/** Hak dzienny (dzien.ts): dzień po meczu gracza w trudnych warunkach — wypowiedź z konferencji (raz na mecz). */
export function komentarzPoMeczuDnia(s: StanGry): string | null {
  const x = s.prognoza;
  if (!x || !x.final || !x.finalGen || x.skomentowana || x.sezon !== s.sezon || x.kolejka !== s.kolejka - 1) return null;
  x.skomentowana = true;
  const k = s.kluby[s.mojKlub], para = k ? s.ligi[k.poziom - 1]?.terminarz[x.kolejka]?.find((p) => p.includes(s.mojKlub)) : undefined;
  const ryw = para ? (para[0] === s.mojKlub ? para[1] : para[0]) : undefined;
  return komentarzPogodyPoMeczu(s, x.final, ryw);
}

// ——————————————————————— wskazówki dla scen 3D ———————————————————————
export interface SezonSceny {
  pora: PoraRoku4;
  /** spadające liście (0..1; jesień, wiatr zwiększa) */ liscie: number;
  /** liście leżące przy liniach (0..1) */ liscieNaZiemi: number;
  /** udział kibiców w czapkach zimowych (0..1) */ czapki: number;
  /** szron na trybunach i dachach (0..1, rano / przy mrozie) */ szronTrybun: number;
  /** śnieg na trybunach, dachach i barierkach (0..1 — z pokrywy śnieżnej) */ sniegTrybun: number;
  /** grad w czasie burzy */ grad: boolean;
  /** para z ust (temperatura ≤ 7°C) */ para: boolean;
}

/** Wskazówki sezonowe do sceny (czysta funkcja: dzień pogody, data, godzina i temperatura w godzinie sceny). */
export function sezonSceny(lok: Lokalizacja, ziarno: number, d: DzienPogody | undefined, data: Date, godz: number, temp: number, kategoria: "slonce" | "deszcz" | "snieg" | "mgla"): SezonSceny {
  const m = data.getMonth() + 1, dz = data.getDate(), pora = poraRoku4(data);
  // liście: od ok. 20 września (pierwsze żółte), szczyt w październiku, do ok. 20 listopada; wiatr strąca
  const faza = m === 9 ? Math.max(0, (dz - 18) / 12) * 0.35 : m === 10 ? 0.55 + (dz / 31) * 0.45 : m === 11 ? Math.max(0, 1 - dz / 22) : 0;
  const wiatr = d ? Math.min(1, d.wiatr / 30) : 0.3;
  const sniegLezy = (d?.pokrywa ?? 0) >= 1;
  const liscie = sniegLezy ? 0 : Math.min(1, faza * (0.45 + 0.75 * wiatr));
  const liscieNaZiemi = sniegLezy ? 0 : Math.min(1, faza * 1.1);
  const czapki = temp <= 0 ? 0.78 : temp <= 4 ? 0.55 : temp <= 8 ? 0.28 : temp <= 11 && (m >= 10 || m <= 3) ? 0.1 : 0;
  const tg = d ? tMinGrunt(d) : 5;
  const szronTrybun = !d || kategoria === "deszcz" || sniegLezy ? 0 : tg <= -1 && (godz < 12 || (temp <= 0 && d.zachm < 0.6)) ? Math.min(0.85, 0.35 + (-tg) * 0.06) : temp <= -3 ? 0.3 : 0;
  const sniegTrybun = sniegLezy && (m >= 11 || m <= 3) ? Math.min(1, 0.35 + (d!.pokrywa / 14)) : kategoria === "snieg" ? 0.45 : 0;
  const g = d ? grad(lok, ziarno, d) : { grad: false, krupa: false };
  const gradTeraz = kategoria === "deszcz" && (g.grad || g.krupa) && u01(ziarno, 404, d!.nr, lok.id) < 0.7;
  return { pora, liscie, liscieNaZiemi, czapki, szronTrybun, sniegTrybun, grad: gradTeraz, para: temp <= 7 };
}
