// Teksty kroniki: nagłówek + lead + medium z (ziarno świata, wpis). Kompozycja z klocków (formy czasowników wg rodzaju
// nazwy klubu, odmiana nazw klubów i osób, liczebniki porządkowe, cytaty ludzi klubu) — bez skończonej listy artykułów.
import { odm } from "../losuj";
import { dopKlubu, dopOsoby, narzKlubu, zKlubu, zZe, imieINazwisko } from "../odmiana";
import type { StanGry } from "../types";
import { historiaKlubu, postacieKlubu } from "./historia";
import { Los } from "./los";
import { stanSwiata, type WpisKroniki } from "./stan";
import { tekstEpoki } from "../generatorEpoki/teksty";

export interface TekstWpisu { ikona: string; medium: string; naglowek: string; lead: string; kiedy: string }

// ——— Gramatyka pomocnicza ———
type Rodzaj = "m" | "z" | "n" | "mn";
const MNOGIE = /^(Czarni|Błękitni|Zieloni|Biali|Wiślanie|Górale|Kolejarze|Hutnicy|Górnicy|Sokoły|Orły|Rolnicy|Strażacy|Leśnicy|Pogórzanie|Kurpie|Karpaty|Tatry|Bory)$/;
/** Rodzaj gramatyczny nazwy klubu (wg pierwszego „prawdziwego” wyrazu; skróty LKS/KS → „klub” = m). */
export function rodzajKlubu(nazwa: string): Rodzaj {
  const w = nazwa.split(" ")[0] ?? "";
  if (/^[A-ZŁŚŻ0-9.\-]{2,}$/.test(w)) return "m";
  if (MNOGIE.test(w)) return "mn";
  if (/a$/.test(w) && !/^(Kuba|Zawisza|Wisła)$/.test(w)) return "z";
  if (w === "Wisła") return "z";
  if (/e$/.test(w) && /(ie|ze|łe|ce)$/.test(w)) return "n";
  return "m";
}
const cz = (r: Rodzaj, poj: string, mn: string) => (r === "mn" ? mn : poj);
const przesz = (r: Rodzaj, rdzen: string, mn: string) => (r === "mn" ? mn : r === "z" ? `${rdzen}a` : r === "n" ? `${rdzen}o` : rdzen); // „wygrał/wygrała/wygrało/wygrali”
const ORD_N = ["", "pierwsze", "drugie", "trzecie", "czwarte", "piąte", "szóste", "siódme", "ósme", "dziewiąte", "dziesiąte", "jedenaste", "dwunaste", "trzynaste", "czternaste", "piętnaste"];
const ORD_Z = ["", "pierwsza", "druga", "trzecia", "czwarta", "piąta", "szósta", "siódma", "ósma", "dziewiąta", "dziesiąta", "jedenasta", "dwunasta", "trzynasta", "czternasta", "piętnasta"];
const ordN = (n: number) => ORD_N[n] ?? `${n}.`;
const ordZ = (n: number) => ORD_Z[n] ?? `${n}.`;
const wielka = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const osoba = (pelne: string) => { const i = pelne.indexOf(" "); return { imie: pelne.slice(0, i), nazwisko: pelne.slice(i + 1) }; };
const dopO = (pelne: string) => (pelne.startsWith("~") ? pelne.slice(1) : pelne.includes(" ") ? dopOsoby(osoba(pelne)) : pelne);
const nazw = (pelne: string) => pelne.replace(/^~/, "").slice(pelne.replace(/^~/, "").indexOf(" ") + 1);
/** Miejscownik nazwy szczebla: „w klasie A”, „w IV lidze”, „w klasie okręgowej”. */
export const miejLigi = (l: string) => l.replace(/^klasa okręgowa$/, "klasie okręgowej").replace(/^klasa /, "klasie ").replace(/ liga$/, " lidze").replace(/^Ekstraklasa$/, "Ekstraklasie");
const dopLigi = (l: string) => l.replace(/^klasa okręgowa$/, "klasy okręgowej").replace(/^klasa /, "klasy ").replace(/ liga$/, " ligi").replace(/^Ekstraklasa$/, "Ekstraklasy");
/** „z Spartą” → „ze Spartą”, „w Wrocławiu” → „we Wrocławiu” (przyimki przed zbitką spółgłosek). */
export const przyimki = (t: string) => t.replace(/(^|[\s(„])([zZ]) (?=[SsZzŚśŹźŻż][^aeiouyąęóAEIOUYĄĘÓ\s])/g, "$1$2e ").replace(/(^|[\s(„])([wW]) (?=[WwFf][^aeiouyąęóAEIOUYĄĘÓ\s])/g, "$1$2e ");
const sez = (r: number) => `${r}/${String((r + 1) % 100).padStart(2, "0")}`;

const IKONY: Record<string, string> = {
  wynik: "⚽", pogrom: "💥", derby: "🔥", seria: "📈", seriaP: "📉", lider: "👑", rocznica: "🎂", jubileuszM: "🎖", jubileuszG: "🎯", jubileuszK: "🎖",
  powrot: "🔙", transfer: "✍️", odejscie: "👋", rekordM: "🏅", rekordG: "🏅", rekordW: "📜", debiut: "🌱", trener: "🧢", awans: "⬆️", spadek: "⬇️", mistrz: "🏆", tradycja: "🎪",
};

// ——— Cytaty ludzi klubu ———
const CYTATY: Record<"plus" | "minus" | "remis" | "wspomnienie" | "duma", string[]> = {
  plus: [
    "Takiej gry nie widziałem od lat. Chłopaki zostawili na boisku serce",
    "W szatni było tak głośno, że sąsiedzi myśleli, że to wesele",
    "Mówiłem w czwartek, że będzie dobrze. Nikt nie wierzył",
    "Linie wymalowane, murawa przycięta, wynik jest — tak ma być w każdą sobotę",
    "Herbata w przerwie musiała być dobra",
    "Jak grają tak dalej, to trzeba będzie dostawić ławki",
    "Dawno nie wracałem z meczu tak zadowolony. Żona mówi, że uśmiechałem się przez sen",
    "Tak się gra w piłkę! Niech wszyscy w okolicy to zobaczą",
    "Zasłużyli. Trenowali w deszczu, w błocie, po ciemku — należało im się",
    "Na następny mecz biorę wnuka. Niech zobaczy, jak się wygrywa",
  ],
  minus: [
    "Bywały gorsze dni. Ale nie pamiętam kiedy",
    "Trzeba to przespać i w poniedziałek wziąć się do roboty",
    "Chłopaki wiedzą, co zawalili. Nie trzeba im mówić dwa razy",
    "Na treningu wszystko wychodzi, a w sobotę jakby ktoś zabrał im nogi",
    "Kibic ma prawo być zły. Ja też jestem",
    "Nie będę owijał w bawełnę — to był słaby mecz",
    "Głowy do góry. Liga jest długa, a w sobotę kolejny mecz",
    "Ja tu jestem od lat i wiem jedno: po takim meczu trzeba porozmawiać w szatni po męsku",
  ],
  remis: [
    "Punkt to punkt — w tabeli też się liczy",
    "Mogło być lepiej, mogło być gorzej. Szanujemy",
    "Remis na tym boisku to nie wstyd",
    "Ani radości, ani rozpaczy. Taki mecz, jak pogoda",
    "Lepszy punkt niż nic, ale apetyty były większe",
  ],
  wspomnienie: [
    "Pamiętam, jak przychodził na trening z siatką piłek pod pachą. Już wtedy było widać, że to ktoś",
    "Takich ludzi klub potrzebuje — mniej gadania, więcej roboty",
    "Jak się słyszy takie liczby, to człowiekowi aż się ciepło robi",
    "W kronice mam dla niego osobną stronę. Teraz trzeba będzie dokleić następną",
    "Chłopak z charakterem. Nigdy nie odpuścił treningu, nawet jak padał śnieg",
    "Pamiętam jego pierwszy mecz. Trząsł się jak osika, a teraz proszę",
    "Takich zawodników nie kupuje się za pieniądze. Takich się wychowuje",
    "Należy mu się porządny tort i oklaski całych trybun",
  ],
  duma: [
    "To nie jest klub jednego pokolenia. To jest klub całej okolicy",
    "Przez ten klub przeszli nasi ojcowie, teraz przechodzą nasze dzieci",
    "Zdjęcia z dawnych lat wiszą w szatni. Niech młodzi wiedzą, czyje koszulki noszą",
    "Ile tu było meczów w błocie, ile wyjazdów furgonetką… Warto było",
    "Klub to ludzie. Jak długo są ludzie, tak długo jest piłka",
  ],
};
function cytat(s: StanGry, los: Los, klubId: string, nastroj: keyof typeof CYTATY): string {
  // tylko postacie klubu (= historiaKlubu(...).postacie) — bez generowania całej historii przy każdym wpisie kroniki
  // (klucz jej pamięci zmienia się co kolejkę; to był główny koszt kroniki świata w dniu meczowym — scripts/wydajnosc)
  const k = s.kluby[klubId];
  const postacie = k ? postacieKlubu(s, k) : [];
  const kto = postacie.length ? los.z(postacie) : null;
  const t = los.z(CYTATY[nastroj]);
  if (!kto) return ` „${t}” — mówi jeden z kibiców.`;
  return ` „${t}” — ${los.z(["mówi", "komentuje", "kwituje", "przyznaje"])} ${kto.potocznie}.`;
}

/** Tekst wpisu (deterministyczny). `n` = licznik unikalności (zmienia dobór klocków). */
export function tekstWpisu(s: StanGry, w: WpisKroniki): TekstWpisu {
  if (w.t === "epoka") return tekstEpoki(s, w); // zdarzenia epoki: nowe kluby, nazwy, stadiony, legendy (generatorEpoki)
  const st = stanSwiata(s);
  const los = new Los(st.ziarno, "tekst", w.k, w.s, w.kol, w.t, JSON.stringify(w.d), w.n);
  const d = w.d as Record<string, string | number | undefined>;
  const K = String(d.kn ?? s.kluby[w.k]?.nazwa ?? "Klub"), R = String(d.rn ?? "");
  const rK = rodzajKlubu(K), rR = rodzajKlubu(R || "Klub");
  const Kd = dopKlubu(K), Kn = narzKlubu(K), Rd = R ? dopKlubu(R) : "", Rn = R ? narzKlubu(R) : "";
  const a = Number(d.a ?? 0), b = Number(d.b ?? 0);
  const zn = String(d.zn ?? ""), zD = zn ? (d.zo ? zn : dopO(zn)) : "";
  const n = Number(d.n ?? 0);
  const medium = String(d.m ?? historiaKlubu(s, w.k)?.media.gazeta ?? "Kronika klubu");
  const kiedy = w.kol > 0 ? `${sez(w.s)} · ${w.kol}. kolejka` : `${sez(w.s)} · przerwa`;
  let nag = "", lead = "";
  const str = String(d.str ?? "").split(";").filter(Boolean);
  const strzelcy = () => {
    if (!str.length) return "";
    const licz = new Map<string, number>(); for (const x of str) licz.set(x, (licz.get(x) ?? 0) + 1);
    return ` Bramki: ${[...licz].map(([x, c]) => `${nazw(x)}${c > 1 ? ` ${c}` : ""}`).join(", ")}.`;
  };
  const top = (() => { const l = new Map<string, number>(); for (const x of str) l.set(x, (l.get(x) ?? 0) + 1); return [...l].sort((x, y) => y[1] - x[1])[0]; })();
  const dom = Number(d.dom ?? 1) === 1;

  switch (w.t) {
    case "wynik": case "pogrom": case "derby": {
      const roz = a - b;
      const derby = d.dn ? String(d.dn) : "";
      if (w.t === "derby" || derby) {
        nag = roz > 0 ? los.z([`Derby dla ${Kd}!`, `${K} ${cz(rK, "wygrywa", "wygrywają")} derby ${zZe(Rn)}`, `Okolica należy do ${Kd} — ${a}:${b} ${zZe(Rn)}`, `Prestiżowa wygrana ${Kd} ${zZe(Rn)}`, `Derby po myśli ${Kd}: ${a}:${b}`, `Lokalny prestiż dla ${Kd}`, `Duma okolicy: ${K} – ${R} ${a}:${b}`, `${derby || "Derby"}: ${a}:${b} i radość w ${cz(rK, "obozie", "obozie")} ${Kd}`])
          : roz === 0 ? los.z([`Derby bez zwycięzcy: ${K} – ${R} ${a}:${b}`, `Remis w derbach ${zZe(Rn)}`, `Nikt nie ustąpił. ${a}:${b} w derbach`, `Podział punktów w derbach ${zZe(Rn)}`, `Derby na remis: ${a}:${b} ${zZe(Rn)}`, `Sąsiedzi bez rozstrzygnięcia — ${a}:${b}`])
          : los.z([`Derby dla ${Rd}`, `${K} ${cz(rK, "przegrywa", "przegrywają")} derby ${zZe(Rn)}`, `Bolesne derby: ${a}:${b} ${zZe(Rn)}`, `${R} ${cz(rR, "rządzi", "rządzą")} w okolicy — ${b}:${a}`, `Przegrane derby. Kibice ${Kd} spuszczają głowy`, `Sąsiedzi górą: ${K} – ${R} ${a}:${b}`, `Derby nie dla ${Kd}`, `Lokalny prestiż dla ${Rd}`]);
        lead = `${derby ? `${derby}. ` : ""}${dom ? "Na własnym boisku" : "Na wyjeździe"} ${K} ${roz > 0 ? przesz(rK, "wygrał", "wygrali") + " z " + Rn : roz < 0 ? przesz(rK, "przegrał", "przegrali") + " z " + Rn : przesz(rK, "zremisował", "zremisowali") + " z " + Rn} ${a}:${b}.${strzelcy()}`;
        lead += cytat(s, los, w.k, roz > 0 ? "plus" : roz < 0 ? "minus" : "remis");
        break;
      }
      if (roz >= 4) {
        nag = los.z([
          `Pogrom w meczu ${zZe(Rn)}: ${a}:${b}!`, `${K} bez litości dla ${Rd}`, `Kanonada! ${a}:${b} w meczu ${Kd} ${zZe(Rn)}`,
          `Worek z bramkami rozwiązany — ${K} ${cz(rK, "strzela", "strzelają")} ${odm(a, "gola", "gole", "goli")}`, `Lanie dla ${Rd}. ${K} ${cz(rK, "wygrywa", "wygrywają")} ${a}:${b}`,
          `Popis ${Kd}: ${odm(a, "gol", "gole", "goli")} w jednym meczu`, ...(top && top[1] >= 3 ? [`${top[1] === 3 ? "Hat-trick" : `${odm(top[1], "gol", "gole", "goli")}`} ${dopO(top[0])}! ${K} ${cz(rK, "rozbija", "rozbijają")} rywala ${a}:${b}`] : []),
        ]);
      } else if (roz > 0) {
        nag = los.z([
          `${K} ${cz(rK, "wygrywa", "wygrywają")} ${zZe(Rn)} ${a}:${b}`, `Trzy punkty dla ${Kd}`, `${K} górą w starciu ${zZe(Rn)}`, `Udany weekend ${Kd}`,
          `${a}:${b}! ${K} ${cz(rK, "zgarnia", "zgarniają")} komplet punktów`, dom ? `Twierdza nie pada — ${K} ${cz(rK, "wygrywa", "wygrywają")} u siebie` : `Cenne zwycięstwo ${Kd} na wyjeździe`,
          ...(d.pozno ? [`Gol w końcówce! ${K} ${cz(rK, "wygrywa", "wygrywają")} ${zZe(Rn)}`, `Do ostatniego gwizdka — zwycięstwo ${Kd}`] : []),
          ...(top ? [`${top[1] >= 2 ? "Dublet" : "Gol"} ${dopO(top[0])} na wagę trzech punktów`, `${nazw(top[0])} bohaterem meczu ${zZe(Rn)}`] : []),
        ]);
      } else if (roz === 0) {
        nag = a === 0 ? los.z([`Bez goli w meczu ${Kd} ${zZe(Rn)}`, `Bezbramkowy remis ${zZe(Rn)}`, `0:0 — bramkarze górą`])
          : a >= 3 ? los.z([`Szalony remis ${a}:${b}!`, `Grad goli i podział punktów: ${K} – ${R} ${a}:${b}`])
          : los.z([`Podział punktów w meczu ${Kd} ${zZe(Rn)}`, `Remis ${a}:${b} ${zZe(Rn)}`, `${K} i ${R} bez rozstrzygnięcia`, dom ? "Tylko punkt u siebie" : `Punkt wywieziony z boiska ${Rd}`]);
      } else {
        nag = roz <= -4 ? los.z([`Blamaż ${Kd}: ${a}:${b} ${zZe(Rn)}`, `Klęska w meczu ${zZe(Rn)}`, `Czarny dzień ${Kd}`, `${b} straconych goli w meczu ${zZe(Rn)}`])
          : los.z([`Porażka ${Kd} ${zZe(Rn)}`, `${K} ${cz(rK, "przegrywa", "przegrywają")} ${zZe(Rn)} ${a}:${b}`, `${R} za ${rR === "z" ? "mocna" : rR === "mn" ? "mocni" : rR === "n" ? "mocne" : "mocny"} dla ${Kd}`, `Bez punktów w meczu ${zZe(Rn)}`, `Zabrakło niewiele — ${a}:${b} ${zZe(Rn)}`]);
      }
      lead = `${los.z([dom ? "Na własnym boisku" : "Na wyjeździe", `W ${w.kol}. kolejce${dom ? " u siebie" : " na wyjeździe"}`])} ${K} ${roz > 0 ? przesz(rK, "wygrał", "wygrali") + " z " + Rn : roz < 0 ? przesz(rK, "przegrał", "przegrali") + " z " + Rn : przesz(rK, "zremisował", "zremisowali") + " z " + Rn} ${a}:${b}.${strzelcy()}`;
      if (los.szansa(0.7)) lead += cytat(s, los, w.k, roz > 0 ? "plus" : roz < 0 ? "minus" : "remis");
      break;
    }
    case "seria":
      nag = n >= 7 ? los.z([`Nikt nie potrafi zatrzymać ${Kd}! ${wielka(odm(n, "zwycięstwo", "zwycięstwa", "zwycięstw"))} z rzędu`, `Niesamowita seria ${Kd}: ${odm(n, "wygrana", "wygrane", "wygranych")} z rzędu`, `${wielka(ordN(n))} zwycięstwo z rzędu. ${K} ${cz(rK, "jest", "są")} w transie`])
        : los.z([`${wielka(ordN(n))} zwycięstwo z rzędu ${Kd}`, `${K} ${cz(rK, "łapie", "łapią")} wiatr w żagle — ${odm(n, "wygrana", "wygrane", "wygranych")} z rzędu`, `Seria trwa! ${K} ${cz(rK, "wygrywa", "wygrywają")} po raz ${n === 3 ? "trzeci" : n === 4 ? "czwarty" : n === 5 ? "piąty" : n === 6 ? "szósty" : `${n}.`} z rzędu`, `${K} w gazie: ${n} na ${n}`]);
      lead = `${n} ostatnich meczów ligowych — ${odm(n, "zwycięstwo", "zwycięstwa", "zwycięstw")}. ${los.z(["W szatni nikt nie chce mówić o awansie, ale kibice już liczą punkty.", "Trener studzi nastroje: „Gramy od meczu do meczu”.", "Takiej passy nie było w klubie od dawna."])}${los.szansa(0.5) ? cytat(s, los, w.k, "plus") : ""}`;
      break;
    case "seriaP":
      nag = los.z([`Czarna seria ${Kd} trwa — ${odm(n, "porażka", "porażki", "porażek")} z rzędu`, `${wielka(ordZ(n))} porażka z rzędu. Co dalej ${zZe(Kn)}?`, `Alarm w klubie: ${odm(n, "przegrany mecz", "przegrane mecze", "przegranych meczów")} z rzędu`, `Kibice ${Kd} tracą cierpliwość`]);
      lead = `${K} ${przesz(rK, "przegrał", "przegrali")} ${n} kolejnych spotkań ligowych. ${los.z(["Zarząd zwołał zebranie po treningu.", "W tabeli robi się nerwowo.", "Na trybunach coraz więcej pustych miejsc."])}${cytat(s, los, w.k, "minus")}`;
      break;
    case "lider":
      nag = los.z([`${K} na fotelu lidera`, `Zmiana na szczycie: ${K} ${cz(rK, "prowadzi", "prowadzą")} w tabeli`, `${K} liderem ${dopLigi(String(d.liga))} po ${w.kol}. kolejce`, `Widok z góry tabeli — ${K} ${cz(rK, "wyprzedza", "wyprzedzają")} wszystkich`]);
      lead = `Po ${w.kol}. kolejce ${K} ${cz(rK, "otwiera", "otwierają")} tabelę ${dopLigi(String(d.liga))} z dorobkiem ${odm(Number(d.pkt ?? 0), "punktu", "punktów", "punktów")}.${los.szansa(0.5) ? cytat(s, los, w.k, "plus") : ""}`;
      break;
    case "rocznica": {
      const lat = n, rok = Number(d.rok);
      nag = lat === 100 ? los.z([`Sto lat, sto lat! ${K} ${cz(rK, "świętuje", "świętują")} stulecie`, `Wiek piłki: 100-lecie ${Kd}`])
        : los.z([`${lat} lat ${Kd}! Jubileusz klubu założonego w ${rok} roku`, `Od ${rok} roku na boisku — ${K} ${cz(rK, "obchodzi", "obchodzą")} ${lat}-lecie`, `${lat}-lecie ${Kd}: wystawa zdjęć i mecz byłych zawodników`, `Jubileusz ${Kd} — ${odm(lat, "rok", "lata", "lat")} historii`]);
      const h = historiaKlubu(s, w.k);
      const leg = h?.legendy[0];
      lead = `W ${rok} roku powstał klub, który dziś gra ${miejLigi(String(d.liga ?? h?.fakty.ligaOgolna ?? ""))}. ${leg ? `Na uroczystość zaproszono byłych zawodników — honorowym gościem ${imieINazwisko(leg.osoba)}${leg.przydomek ? ` „${leg.przydomek}”` : ""} (kronika gry).` : "Na uroczystość zaproszono byłych zawodników i działaczy."}${cytat(s, los, w.k, "duma")}`;
      break;
    }
    case "jubileuszM":
      nag = n === 100 ? los.z([`Setka ${zD}!`, `${zn}: sto meczów w barwach ${Kd}`, `Okrągła setka — ${n}. mecz ${zD} dla ${Kd}`])
        : los.z([`${n}. mecz ${zD} w barwach ${Kd}`, `Jubileusz ${zD}: ${odm(n, "występ", "występy", "występów")} dla klubu`, `${zn} — ${n} meczów i ani myśli kończyć`, `${nazw(zn)} z jubileuszem: ${n} spotkań dla ${Kd}`]);
      lead = `${zn} rozegrał ${n}. mecz w barwach ${Kd}. ${los.z(["Przed spotkaniem dostał pamiątkową koszulkę z numerem jubileuszowym.", "Kibice przygotowali transparent z gratulacjami.", "Kierownik drużyny wręczył mu pamiątkowy dyplom."])}${cytat(s, los, w.k, "wspomnienie")}`;
      break;
    case "jubileuszG":
      nag = n === 50 ? los.z([`Pół setki goli ${zD}`, `${zn} z 50. golem dla ${Kd}`]) : n === 100 ? los.z([`Setka! ${zn} ze 100. golem w barwach ${Kd}`, `Sto goli ${zD} dla klubu`])
        : los.z([`${n}. gol ${zD} dla ${Kd}`, `${zn} z jubileuszowym trafieniem`, `Jubileuszowy gol ${zD} — to już ${n} trafień`]);
      lead = `${zn} ma już ${odm(n, "gola", "gole", "goli")} w barwach ${Kd}.${cytat(s, los, w.k, "wspomnienie")}`;
      break;
    case "jubileuszK":
      nag = los.z([`${n}. mecz w karierze ${zD}`, `Okrągły jubileusz: ${zn} rozegrał ${n}. mecz w karierze`, `${zn} — ${n} meczów w seniorskiej piłce`]);
      lead = `${zn} (${K}) rozegrał ${n}. mecz ligowy w karierze. ${los.z(["Zaczynał jeszcze jako nastolatek.", "Mówi, że nogi jeszcze niosą.", "Szatnia przygotowała mu tort w kształcie piłki."])}`;
      break;
    case "powrot":
      nag = los.z([`${zn} wraca do ${Kd}!`, `Powrót po latach: ${zn} znów w barwach ${Kd}`, `Syn marnotrawny wraca — ${zn} ponownie w ${cz(rK, "drużynie", "drużynie")} ${Kd}`, `${nazw(zn)}: „Wracam do domu”`]);
      lead = `${zn} ${d.lat ? `po ${odm(Number(d.lat), "roku", "latach", "latach").replace(/^1 roku$/, "roku")} przerwy ` : ""}ponownie zagra dla ${Kd}${d.z ? `; ostatnio grał w barwach ${dopKlubu(String(d.z))}` : ""}.${cytat(s, los, w.k, "wspomnienie")}`;
      break;
    case "transfer":
      nag = los.z([`${zn} nowym zawodnikiem ${Kd}`, `Wzmocnienie ${Kd}: ${zn}${d.z ? ` ${zKlubu(String(d.z))}` : ""}`, `${K} ${cz(rK, "sięga", "sięgają")} po ${zD}`, `Nowa twarz w szatni ${Kd}`]);
      lead = `${zn} (${String(d.poz ?? "zawodnik")}, ${odm(Number(d.wiek ?? 25), "rok", "lata", "lat")}) ${d.z ? `przechodzi ${zKlubu(String(d.z))}` : "dołącza jako wolny zawodnik"}${d.kw ? ` za ${Number(d.kw).toLocaleString("pl-PL")} zł` : ""}.`;
      break;
    case "odejscie":
      if (d.lista) {
        const l = String(d.lista).split(";");
        nag = los.z([`Porządki w kadrze ${Kd}: odchodzi ${odm(l.length, "zawodnik", "zawodników", "zawodników").replace(/^(\d+) zawodników$/, "$1 zawodników")}`, `${l.length} pożegnań w ${cz(rK, "drużynie", "drużynie")} ${Kd}`, `Zmiany w szatni ${Kd} — ${l.length} zawodników odchodzi`]);
        lead = `Z klubem żegnają się: ${l.join(", ")}. ${los.z(["Umowy wygasły i nie zostały przedłużone.", "Trener zapowiada, że na ich miejsce przyjdą nowi.", "Kierownik drużyny już szuka następców."])}`;
        break;
      }
      nag = los.z([`${zn} odchodzi z ${Kd}`, `${zn} żegna się ${zZe(Kn)}`, `Strata ${Kd}: ${zn}${d.do ? ` przenosi się do ${dopKlubu(String(d.do))}` : " odchodzi"}`]);
      lead = `${zn} ${d.do ? `przechodzi do ${dopKlubu(String(d.do))}` : "kończy przygodę z klubem"}${d.kw ? ` (kwota transferu: ${Number(d.kw).toLocaleString("pl-PL")} zł)` : ""}.`;
      break;
    case "rekordM": case "rekordG": {
      const co = w.t === "rekordM" ? "występów" : "goli";
      const leg = String(d.leg ?? "");
      nag = los.z([`Nowy rekordzista ${Kd}! ${zn} wyprzedza ${dopO(leg)}`, `Rekord ${dopO(leg)} pobity po latach`, `${zn} z rekordem ${co} w historii ${Kd}`, `Historyczna chwila: ${zn} najlepszy w historii klubu`]);
      lead = `${zn} ma już ${n} ${w.t === "rekordM" ? "meczów" : "goli"} w barwach ${Kd} — o ${n - Number(d.stary ?? 0)} więcej niż dotychczasowy rekordzista ${leg} (${d.stary}, kronika gry).${cytat(s, los, w.k, "wspomnienie")}`;
      break;
    }
    case "rekordW":
      nag = los.z([`Najwyższe zwycięstwo w historii ${Kd}!`, `Historyczne ${a}:${b}. Rekord kroniki pobity`, `${a}:${b} — kronikarz ${Kd} dopisuje nowy rekord`]);
      lead = `${a}:${b} ${zZe(Rn)} to najwyższa wygrana w kronice klubu${d.stary ? ` (dotąd: ${String(d.stary)})` : ""}.${cytat(s, los, w.k, "plus")}`;
      break;
    case "debiut":
      nag = los.z([`${n}-latek debiutuje w barwach ${Kd}`, `Debiut ${zD} — ma dopiero ${odm(n, "rok", "lata", "lat")}`, `Nowa nadzieja ${Kd}: ${zn}`]);
      lead = `${zn} zadebiutował w pierwszej drużynie ${Kd}. ${los.z(["Wychował się na tym boisku.", "Trener zapowiada, że to dopiero początek.", "Na trybunach płakała cała rodzina."])}`;
      break;
    case "trener":
      nag = los.z([`${String(d.tn)} nowym trenerem ${Kd}`, `Zmiana na ławce ${Kd}`, `${K} ${cz(rK, "ma", "mają")} nowego szkoleniowca`]);
      lead = `${d.st ? `${String(d.st)} nie jest już trenerem ${Kd}. ` : ""}Drużynę przejmuje ${String(d.tn)}.${cytat(s, los, w.k, "remis")}`;
      break;
    case "awans":
      nag = los.z([`Awans! ${K} ${cz(rK, "zagra", "zagrają")} w ${miejLigi(String(d.liga))}`, `${K} ${cz(rK, "melduje", "meldują")} się w ${miejLigi(String(d.liga))}`, `Szampan na boisku — ${K} ${cz(rK, "awansuje", "awansują")}`]);
      lead = `Od sezonu ${sez(w.s)} ${K} ${cz(rK, "gra", "grają")} w ${miejLigi(String(d.liga))}.${cytat(s, los, w.k, "duma")}`;
      break;
    case "spadek":
      nag = los.z([`${K} ${cz(rK, "spada", "spadają")} do ${dopLigi(String(d.liga))}`, `Bolesny spadek ${Kd}`, `Krok w tył: ${K} w ${miejLigi(String(d.liga))}`]);
      lead = `Od sezonu ${sez(w.s)} ${K} ${cz(rK, "zagra", "zagrają")} w ${miejLigi(String(d.liga))}.${cytat(s, los, w.k, "minus")}`;
      break;
    case "mistrz":
      nag = los.z([`${K} ${cz(rK, "mistrzem", "mistrzami")} ${dopLigi(String(d.liga))}!`, `Mistrzostwo dla ${Kd}! Fetowanie do białego rana`, `Złoto dla ${Kd}`]);
      lead = `${K} ${przesz(rK, "zakończył", "zakończyli")} sezon ${sez(w.s)} na pierwszym miejscu ${dopLigi(String(d.liga))} z dorobkiem ${odm(Number(d.pkt ?? 0), "punktu", "punktów", "punktów")}.${cytat(s, los, w.k, "plus")}`;
      break;
    case "tradycja":
      nag = los.z([`${String(d.nazwa)} ${Kd} przyciągnął tłumy`, `Tak się bawi okolica: ${String(d.nazwa).toLowerCase()} ${Kd}`, `${String(d.nazwa)} — klub i kibice razem`]);
      lead = `${String(d.opis ?? "")}${cytat(s, los, w.k, "duma")}`;
      break;
  }
  if (w.n >= 20) nag = `${nag} (${kiedy})`; // ostateczność: nagłówek z datą — zawsze unikalny
  return { ikona: IKONY[w.t] ?? "📰", medium, naglowek: przyimki(nag), lead: przyimki(lead.trim()), kiedy };
}
