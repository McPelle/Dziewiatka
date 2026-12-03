// Zdarzenia na treningu: wyróżnienia, słabszy dzień, konflikty i anegdoty. Spójne z pamięcią rozmów (generatorRozmow/pamiec —
// TYLKO ODCZYT): kto niedawno usłyszał krytykę albo pokłócił się z trenerem, ten łatwiej wdaje się w spięcia; pochwała i
// obietnica minut motywują. Nastrój szatni z pamięci rozmów podnosi lub obniża szansę konfliktu. Własna pamięć treningów
// (s.pamiecTreningu) pilnuje ciągłości: ta sama para kłóci się „znowu”.
import { kolNr, ostatni, type StanRozmow, type TypWpisu } from "../generatorRozmow/pamiec";
import { um } from "../umiejetnosci";
import type { StanGry, Zawodnik } from "../types";
import { czy, losZ, pl, wazone, wez, type Los } from "./los";
import type { Blok, DzienTreningu, PamiecTreningu, Sesja } from "./typy";

export function pamiecTreningu(s: StanGry): PamiecTreningu {
  const x = s as StanGry & { pamiecTreningu?: PamiecTreningu };
  const p = (x.pamiecTreningu && typeof x.pamiecTreningu === "object" ? x.pamiecTreningu : (x.pamiecTreningu = { v: 1, konf: [], wyr: {} }));
  p.v = 1; p.konf ??= []; p.wyr ??= {};
  if (p.konf.length > 12) p.konf = p.konf.slice(-12);
  const ids = Object.keys(p.wyr); if (ids.length > 60) for (const id of ids) if (!s.zawodnicy[id] || s.zawodnicy[id].klubId !== s.mojKlub) delete p.wyr[id];
  return p;
}

/** Ostatni wpis pamięci rozmów danego typu (tylko odczyt — bez tworzenia wpisów). */
function wpis(s: StanGry, id: string, t: TypWpisu | TypWpisu[], okno: number): boolean {
  const pr = (s as StanGry & { pamiecRozmow?: StanRozmow }).pamiecRozmow;
  const po = pr?.p?.["z:" + id]; if (!po) return false;
  const w = ostatni(po, t); return !!w && kolNr(s) - w.k <= okno;
}
const szatnia = (s: StanGry) => (s as StanGry & { pamiecRozmow?: StanRozmow }).pamiecRozmow?.szatnia ?? 60;
const sympatia = (s: StanGry, id: string) => (s as StanGry & { pamiecRozmow?: StanRozmow }).pamiecRozmow?.p?.["z:" + id]?.s ?? 55;

const sk = (z: Zawodnik) => (z.imie ? `${z.imie[0]}. ${z.nazwisko}` : z.nazwisko);
const glowne = (ses: Sesja[]): Blok[] => ses.flatMap((x) => x.bloki).filter((b) => !["rozgrzewka", "wyciszenie", "wideo", "odnowa", "prewencja"].includes(b.kat));
const krotko = (b: Blok) => b.nazwa.split(/ — |: | \(|, | na polu | w kwadracie /)[0].replace(/^Gierka na koniec/, "gierka").toLowerCase();
const w = (b: Blok) => (b.rodzina === "gierka_konc" ? "w gierce na koniec" : `w ćwiczeniu „${krotko(b)}”`);

/** Wyróżniony zawodnik dnia (forma, morale, profesjonalizm, dopasowanie do ćwiczeń, motywacja z rozmów). */
export function wyroznienie(s: StanGry, plan: DzienTreningu, obecni: Zawodnik[], r: Los): { z: Zawodnik; tekst: string } | null {
  const bl = glowne(plan.sesje); if (!bl.length || obecni.length < 4) return null;
  const ocena = (z: Zawodnik) => {
    let x = z.forma * 0.5 + (z.morale - 60) * 0.04 + (um(z, "prof") - 50) / 20 + (um(z, "ambic") - 50) / 30 + r() * 3.2;
    if (wpis(s, z.id, "pochwala", 2)) x += 0.8;
    if (wpis(s, z.id, "obietnica", 4)) x += 0.6;
    if (z.wiek <= 21 && z.potencjal - z.umiej >= 8) x += 0.6;
    return x;
  };
  const z = [...obecni].sort((a, b) => ocena(b) - ocena(a))[0];
  const b = wazone(r, bl.filter((x) => x.grupa !== "bramkarze" || z.poz === "BR"), (x) => (z.poz === "BR" ? (x.kat === "bramkarze" ? 6 : 0.2) : x.kat === "bramkarze" ? 0 : 1)) ?? bl[0];
  const N = sk(z);
  const ile = 2 + Math.floor(r() * 3);
  let t: string;
  switch (b.kat) {
    case "finalizacja": t = wez(r, [`${N} trafiał raz za razem — ${ile} gole ${w(b)}`, `${N} nie mylił się pod bramką ${w(b)}`, `${N}: ${ile} trafienia w okienko, bramkarze bezradni`]); break;
    case "sfg": t = wez(r, [`${N} — ${ile} gole głową po rożnych`, `${N} wykonywał stałe fragmenty z chirurgiczną precyzją`, `${N} trafił z wolnego dwa razy z rzędu`]); break;
    case "male_gry": case "duze_gry": t = wez(r, [`${N} nie do zatrzymania ${w(b)} — ${ile} gole i asysta`, `${N} wygrywał pojedynek za pojedynkiem ${w(b)}`, `${N} ciągnął grę swojej drużyny ${w(b)}`]); break;
    case "posiadanie": case "technika": t = wez(r, [`${N} w dziadku prawie nie bywał w środku`, `${N} rozdawał piłki jak na meczu ${w(b)}`, `${N} — czyste przyjęcia i podania bez straty ${w(b)}`]); break;
    case "motoryka": t = plan.szczebel === "pro" ? `${N} najszybszy na 30 m: ${pl(3.85 + (99 - um(z, "szyb")) / 90, 2)} s` : wez(r, [`${N} pierwszy na mecie w każdym biegu`, `${N} skończył biegi jako jedyny bez zadyszki`]); break;
    case "bramkarze": t = wez(r, [`${N} bronił jak w transie — trener bramkarzy tylko kręcił głową`, `${N} wybronił ${ile} sytuacje sam na sam`, `${N} pewny przy dośrodkowaniach, wyłapał wszystko`]); break;
    case "taktyka": t = wez(r, [`${N} dyrygował linią — trener stawiał go za wzór`, `${N} bezbłędny w ustawieniu, czytał akcje przed czasem`]); break;
    case "silownia": t = `${N} pobił swój rekord w przysiadzie (${Math.round(110 + um(z, "sila") * 0.6)} kg)`; break;
    default: t = `${N} wyróżnił się ${w(b)}`;
  }
  const dop = wpis(s, z.id, "pochwala", 2) ? " Pochwała z ostatniej rozmowy wyraźnie go uskrzydliła." : wpis(s, z.id, "obietnica", 4) ? " Walczy o obiecane minuty — i to widać." : wpis(s, z.id, "krytyka", 2) ? " Najlepsza odpowiedź na krytykę z ostatniej rozmowy." : "";
  return { z, tekst: `⭐ ${t}.${dop}` };
}

/** Słabszy dzień (zmęczenie po pracy/nocce, spadek formy, niskie morale). */
export function slabszyDzien(plan: DzienTreningu, obecni: Zawodnik[], wyr: string | undefined, r: Los, profil: (z: Zawodnik) => { zmiany: boolean; praca: boolean }): string | null {
  if (obecni.length < 6 || !czy(r, 0.7)) return null;
  const ocena = (z: Zawodnik) => z.forma * 0.5 + (z.morale - 60) * 0.05 + (z.kondycja - 75) * 0.05 + r() * 3 - (plan.szczebel !== "pro" && profil(z).zmiany ? 1.5 : 0);
  const z = [...obecni].filter((x) => x.id !== wyr).sort((a, b) => ocena(a) - ocena(b))[0]; if (!z) return null;
  const N = sk(z);
  if (plan.szczebel !== "pro" && profil(z).zmiany) return `😐 ${N} przyszedł prosto po nocnej zmianie — ledwo ciągnął nogi.`;
  if (z.kondycja < 70) return `😐 ${N} wyraźnie zmęczony — ${plan.szczebel === "pro" ? "sztab zmniejszył mu obciążenie" : "trener kazał mu odpuścić ostatnią serię"}.`;
  if (z.morale < 45) return `😐 ${N} bez energii, z głową gdzie indziej — trener zwrócił mu uwagę.`;
  return `😐 ${N} — ${wez(r, ["dzień bez czucia piłki, sporo strat", "pudłował z najbliższej odległości", "spóźniony w każdym doskoku", "nerwowy, kłócił się o każdy aut"])}.`;
}

/** Konflikt na treningu (para zawodników): temperament, agresja, rywalizacja o miejsce, pamięć rozmów, nastrój szatni. */
export function konflikt(s: StanGry, plan: DzienTreningu, obecni: Zawodnik[], r: Los): { a: Zawodnik; b: Zawodnik; st: number; tekst: string } | null {
  const bl = glowne(plan.sesje).filter((b) => ["male_gry", "duze_gry", "posiadanie", "technika", "taktyka", "finalizacja"].includes(b.kat) && b.grupa !== "bramkarze");
  if (!bl.length || obecni.length < 6) return null;
  const sz = szatnia(s);
  const intens = plan.intens === "intensywny" ? 1.5 : plan.intens === "lekki" ? 0.6 : 1;
  const gry = bl.some((b) => b.kat === "male_gry" || b.kat === "duze_gry") ? 1.3 : 0.8;
  const p = 0.09 * intens * gry * (sz < 45 ? 1.7 : sz > 72 ? 0.65 : 1) * (plan.szczebel === "amator" ? 1.15 : 1);
  if (!czy(r, p)) return null;
  const pam = pamiecTreningu(s);
  const iskra = (z: Zawodnik) => (100 - um(z, "temper")) / 45 + um(z, "agr") / 70 + (z.morale < 45 ? 0.8 : 0) + (wpis(s, z.id, ["krytyka", "awantura", "grozba"], 4) ? 1.3 : 0) + (sympatia(s, z.id) < 40 ? 0.5 : 0) + (z.cechy?.includes("nerwowy") ? 1 : 0);
  const a = wazone(r, obecni, (z) => iskra(z) ** 2);
  const dzisNr = Number(plan.klucz.replace(/-/g, ""));
  const stara = pam.konf.filter((k) => (k.a === a.id || k.b === a.id) && dzisNr - Number(k.d.replace(/-/g, "")) < 60).map((k) => (k.a === a.id ? k.b : k.a));
  const b = wazone(r, obecni.filter((z) => z.id !== a.id), (z) => (stara.includes(z.id) ? 4 : 1) * (z.poz === a.poz && Math.abs(z.umiej - a.umiej) < 5 ? 2.2 : 1) * (0.6 + iskra(z) / 3));
  if (!b) return null;
  const st = Math.min(3, 1 + (r() < (iskra(a) + iskra(b)) / 9 ? 1 : 0) + (r() < 0.12 * intens ? 1 : 0));
  const A = sk(a), B = sk(b);
  const blok = wez(r, bl);
  const akcja = st === 1
    ? wez(r, [`ostra wymiana zdań po spornym faulu`, `pretensje o niepodaną piłkę — „byłem wolny!”`, `kłótnia o to, czy piłka wyszła na aut`, `słowne przepychanki po straconej bramce`])
    : st === 2
      ? wez(r, [`przepychanka po ostrym wejściu — rozdzielał kapitan`, `„Patrz, gdzie wchodzisz, k***a!” — skończyło się szarpaniem za koszulki`, `po faulu od tyłu poszły w ruch łokcie, koledzy musieli ich rozdzielać`])
      : wez(r, [`wślizg na wysokości kolana, szarpanina i wyzwiska — trener przerwał grę i odesłał obu do szatni`, `po brutalnym wejściu doszło do bójki; zajęcia przerwano na kilka minut`]);
  const znowu = stara.includes(b.id) ? " To nie pierwsze spięcie tej dwójki w ostatnich tygodniach." : "";
  const tlo = wpis(s, a.id, "awantura", 4) ? ` ${a.nazwisko} wciąż chodzi nabuzowany po awanturze w gabinecie trenera.` : wpis(s, a.id, "krytyka", 3) ? ` Widać, że ${a.nazwisko} nie przetrawił jeszcze krytyki z ostatniej rozmowy.` : a.poz === b.poz && Math.abs(a.umiej - b.umiej) < 5 ? " W tle — rywalizacja o miejsce w składzie." : "";
  return { a, b, st, tekst: `💥 ${A} i ${B}: ${akcja} (${krotko(blok)}).${znowu}${tlo}` };
}

/** Anegdota dnia (szczebel, pogoda, miejsce) — kompozycyjnie. */
export function anegdota(plan: DzienTreningu, kadraN: number, r: Los, nazwiska: string[]): string | null {
  if (!czy(r, plan.szczebel === "amator" ? 0.55 : 0.35)) return null;
  const n1 = nazwiska.length ? wez(r, nazwiska) : "jeden z zawodników";
  const pogodowe: string[] = [];
  const k = plan.pogoda.kod;
  if (k === "ulewa" || k === "deszcz") pogodowe.push("Trening w strugach deszczu — w szatni potem kolejka do jedynej suszarki.", `Po zajęciach ${n1} wylewał wodę z korków.`, "Piłka po kałużach ważyła chyba kilo — podania ginęły w wodzie.");
  if (k === "snieg") pogodowe.push(plan.szczebel === "amator" ? "Przed zajęciami wszyscy chwycili za łopaty — odśnieżanie boiska jako rozgrzewka." : "Pomarańczowa piłka i odśnieżone linie — zajęcia jak na Syberii.", "Bitwa na śnieżki po treningu — trener udawał, że nie widzi.");
  if (k === "mroz") pogodowe.push("Termos z gorącą herbatą od kierownika krążył przy linii.", "Czapki, rękawiczki i kominy — trener skrócił część statyczną.");
  if (k === "upal") pogodowe.push("Zraszacze włączone w przerwie — chwila ulgi.", "Kierownik przywiózł zgrzewkę wody, zniknęła w kwadrans.");
  if (k === "wiatr") pogodowe.push("Wiatr znosił każde dośrodkowanie — stałe fragmenty wyglądały jak loteria.", "Bramka przewróciła się od podmuchu — trzeba było ją obciążyć workami z piaskiem.");
  if (k === "mgla") pogodowe.push("Mgła tak gęsta, że z jednej bramki nie było widać drugiej.");
  const ogolne: Record<string, string[]> = {
    pro: ["Prezes obserwował zajęcia z trybuny, długo rozmawiał potem z dyrektorem sportowym.", "Ekipa klubowych mediów nagrywała materiał do internetu — kilku zawodników nagle grało jak w finale.", `Juniorzy z akademii podawali piłki przy strzałach; ${n1} rozdawał im potem autografy.`, "Na trybunie pojawił się skaut zagranicznego klubu — oficjalnie „przyjechał obejrzeć ośrodek”.", "Analityk filmował gierkę dronem — po kolacji materiał trafi do tabletów zawodników.", "Kilkudziesięciu kibiców przy płocie — po zajęciach zdjęcia i autografy."],
    polpro: ["Kilku emerytów przy barierce komentowało każdą akcję głośniej niż trener.", "Kierownik nie zdążył wyprać znaczników — gierka w koszulkach na lewą stronę.", "Lokalny dziennikarz robił zdjęcia do zapowiedzi meczu.", "Prezes przyjechał prosto z firmy, w garniturze, i stał przy linii do końca.", `${n1} przywiózł ciasto od mamy — „za urodziny”.`],
    amator: ["Połowa piłek bez powietrza — kierownik obiecał kupić pompkę.", "Pies sąsiada wbiegł na boisko i przez minutę był najlepszym dryblerem.", "Sąsiad zza płotu znowu narzekał, że piłki lecą mu w ogródek.", "Gospodarz obiektu przypomniał, że o 20:30 zamyka bramę — gierkę skończyli biegiem.", "Trener sam rozkładał pachołki — asystent utknął w pracy.", `Po treningu ${n1} rozwoził połowę drużyny swoim busem.`, "Prezes przywiózł skrzynkę wody i powiedział kilka słów o niedzielnym meczu.", "Dzieci czekały przy bramce, aż seniorzy zwolnią boisko.", "Zbiórka na nowe siatki do bramek — „kto nie da dychy, ten zbiera pachołki”."],
  };
  if (plan.przeniesienie?.includes("orlik")) ogolne.amator.push("O 21:00 na orliku zgasło światło — końcówkę dograli przy reflektorach samochodów.", "Na orliku jeszcze grali chłopcy z osiedla — seniorzy wynegocjowali pół boiska.");
  if (plan.przeniesienie?.includes("sali")) ogolne.amator.push("W sali za niskie bramki do ręcznej — „strzelaj po ziemi!” krzyczał trener.", "Woźny pilnował, żeby nikt nie wchodził w korkach na parkiet.");
  if (kadraN < 10 && plan.szczebel === "amator") ogolne.amator.push(`Przyszło ledwie ${kadraN} — trener przez pół zajęć grał jako bramkarz.`);
  const pula = [...pogodowe, ...pogodowe, ...ogolne[plan.szczebel]];
  return `📝 ${wez(r, pula)}`;
}

/** Dane GPS (zawodowcy) z obciążenia sesji. */
export function gps(plan: DzienTreningu, obecni: Zawodnik[], r: Los): string | null {
  if (plan.szczebel !== "pro" || !obecni.length) return null;
  const bois = plan.sesje.filter((x) => x.typ === "boisko");
  if (!bois.length) return null;
  const min = bois.reduce((a, x) => a + x.min, 0), rpe = bois.reduce((a, x) => a + x.obc, 0) * 100 / Math.max(1, min);
  const km = min * (48 + rpe * 6) / 1000 * (0.94 + r() * 0.12);
  const sprinty = Math.round(min * rpe / 28 * (0.85 + r() * 0.3));
  const naj = [...obecni].filter((z) => z.poz !== "BR").sort((a, b) => um(b, "szyb") + um(b, "przysp") - um(a, "szyb") - um(a, "przysp"))[0];
  const vmax = naj ? 26 + um(naj, "szyb") * 0.085 + r() * 0.8 : 30;
  const pracus = [...obecni].filter((z) => z.poz !== "BR").sort((a, b) => um(b, "wytrz") + um(b, "prac") - um(a, "wytrz") - um(a, "prac"))[0];
  return `📡 GPS: średnio ${pl(km)} km na zawodnika, ${sprinty} sprintów; maks. prędkość ${pl(vmax)} km/h (${naj?.nazwisko ?? "—"}); najwięcej przebiegł ${pracus?.nazwisko ?? "—"} (${pl(km * 1.12)} km).`;
}

export { losZ };
