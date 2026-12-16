// Generator smaczków poziomu trudności (#1159): presja mediów po porażkach, pamięć kibiców (rewanż za klęskę, derby),
// ultimatum prezesa, sponsor wstrzymujący premię, mecenas z gminy i wyrozumiały prezes na Łatwym.
// Kompozycyjnie: nagłówek × ton × dopowiedź × kontekst (seria, rywal, tabela, szczebel) — media wymyślone, stałe dla klubu
// (generatorSwiata/fakty: mediaKlubu). Deterministycznie z ziarna kariery, kolejki i typu; pamięć ostatnio użytych szablonów.
// Realia (tylko komentarz): dotacje celowe gmin na rozwój sportu — ustawa o sporcie z 25.06.2010, art. 27–28 (uchwała rady
// gminy, konkurs); w niższych ligach to podstawowe źródło budżetu klubu. Prezesi klubów amatorskich to społecznicy z
// gminy — „mecenas” = lokalny przedsiębiorca / kibic od dziecka. Ultimatum i „wotum zaufania” — codzienność polskich
// ławek trenerskich (średni staż trenera w Ekstraklasie ok. roku).
import { Los } from "../generatorSwiata/los";
import { faktyKlubu, mediaKlubu } from "../generatorSwiata/fakty";
import { dopKlubu, narzKlubu } from "../odmiana";
import { odm } from "../losuj";
import type { StanGry } from "../types";
import type { StanTrudnosci } from "./stan";

const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;
export interface Smaczek { klucz: string; tekst: string }

function media(s: StanGry): { gazeta: string; portal: string; radio: string; kibice: string } {
  const k = s.kluby[s.mojKlub];
  try { return mediaKlubu(s, faktyKlubu(s, k)); } catch { return { gazeta: "lokalny tygodnik", portal: "portal sportowy regionu", radio: "radio regionalne", kibice: "forum kibiców" }; }
}

/** Losuje szablon z puli bez powtórek ostatnio użytych (pamięć w stanie trudności). */
function wybierzBezPowtorek<T extends { id: string }>(los: Los, st: StanTrudnosci, pula: T[]): T {
  const wolne = pula.filter((x) => !st.uzyte.includes(x.id));
  const x = los.z(wolne.length ? wolne : pula);
  st.uzyte.push(x.id); if (st.uzyte.length > 40) st.uzyte.splice(0, st.uzyte.length - 40);
  return x;
}

export interface KontekstPorazki { rywal: string; wynik: string; seria: number; miejsce?: number; liczba?: number; uSiebie: boolean; derby?: boolean; wysoka?: boolean }

/** Presja mediów po porażce (Średni i trudniejsze). */
export function presjaMediow(s: StanGry, st: StanTrudnosci, c: KontekstPorazki, ranga: number): Smaczek {
  const los = new Los(st.idKariery ?? s.trener, "media", s.sezon, s.kolejka, c.rywal);
  const m = media(s);
  const k = s.kluby[s.mojKlub];
  const kto = los.z([m.gazeta, m.portal, m.radio, `felietonista ${m.gazeta}`, `komentator ${m.radio}`]);
  const seriaTxt = c.seria <= -2 ? los.z([`${-c.seria}. porażka z rzędu`, `seria ${-c.seria} porażek`, `${odm(-c.seria, "mecz", "mecze", "meczów")} bez punktu` /* łatka 1.14: „5 meczów”, nie „5 mecze” */]) : los.z(["kolejna wpadka", "bolesna porażka", "zimny prysznic"]);
  const miejsceTxt = c.miejsce && c.liczba ? los.z([`${c.miejsce}. miejsce w tabeli`, `dopiero ${c.miejsce}. lokata`, `${c.miejsce}. pozycja na ${c.liczba} drużyn`]) : "";
  const pula = [
    { id: "m1", t: () => `📰 ${kto}: „${k.nazwa} — ${seriaTxt}. ${c.wynik} ${c.uSiebie ? "przed własną publicznością" : "na wyjeździe"} z ${narzKlubu(c.rywal)}${miejsceTxt ? `, ${miejsceTxt}` : ""}.”` },
    { id: "m2", t: () => `📰 ${kto} pyta: „Ile jeszcze cierpliwości ma zarząd ${dopKlubu(k.nazwa)}?” — po ${c.wynik} z ${narzKlubu(c.rywal)} wraca temat ławki trenerskiej.` },
    { id: "m3", t: () => `📻 W audycji ${m.radio} słuchacze dzwonią po ${c.wynik} z ${narzKlubu(c.rywal)}: ${los.z(["„Gdzie jest plan na ten zespół?”", "„Taktyka z poprzedniej epoki”", "„Zmiany za późno, jak zwykle”", "„Ławka nie reaguje”"])}` },
    { id: "m4", t: () => `💬 ${m.kibice}: ${los.z(["ankieta „Czy trener powinien zostać?” — wynik niepokojący", "wątek „Plan B istnieje?” bije rekordy odsłon", "kibice wyliczają stracone punkty z prowadzeniem", "memy po meczu z " + narzKlubu(c.rywal) + " krążą po sieci"])}.` },
    { id: "m5", t: () => `📰 ${kto}: „${los.z(["Szatnia milczy, trener tłumaczy", "Słowa nie wystarczą — potrzebne punkty", "Kryzys ma swoje imię", "Alarm w " + k.miasto])}” — ${seriaTxt}${miejsceTxt ? `, ${miejsceTxt}` : ""}.` },
    { id: "m6", t: () => `🎙 Na konferencji po meczu ${los.z(["dziennikarz", "reporter", "korespondent"])} ${m.gazeta} przypomina Twoje słowa sprzed sezonu — ${los.z(["„będziemy walczyć o czołówkę”", "„ten zespół stać na więcej”", "„jestem spokojny o wyniki”"])}. Niezręczna cisza na sali.` },
  ];
  if (c.derby) pula.push({ id: "m7", t: () => `📰 ${kto}: „Derby dla ${dopKlubu(c.rywal)}. ${c.wynik} — tego w ${k.miasto} długo nie zapomną.”` });
  if (c.wysoka) pula.push({ id: "m8", t: () => `📰 ${kto} wylicza: najwyższa porażka ${dopKlubu(k.nazwa)} od lat — ${c.wynik} z ${narzKlubu(c.rywal)}. ${ranga >= 3 ? "Prezes nie odbiera telefonów od dziennikarzy." : ""}`.trim() });
  const x = wybierzBezPowtorek(los, st, pula);
  return { klucz: x.id, tekst: x.t() };
}

/** Kibice pamiętają klęskę — przed rewanżem z tym samym rywalem. */
export function pamiecKibicow(s: StanGry, st: StanTrudnosci, p: { rywal: string; wynik: string; sezon: number; derby?: boolean }): Smaczek {
  const los = new Los(st.idKariery ?? s.trener, "pamiec", s.sezon, s.kolejka, p.rywal);
  const m = media(s);
  const kiedy = p.sezon === s.sezon ? "z rundy jesiennej" : p.sezon === s.sezon - 1 ? "z zeszłego sezonu" : `z sezonu ${p.sezon}/${String((p.sezon + 1) % 100).padStart(2, "0")}`;
  const pula = [
    { id: "p1", t: () => `🧣 Kibice pamiętają ${p.wynik} ${kiedy} — przed meczem z ${narzKlubu(p.rywal)} na płocie stadionu zawisła kartka „Rewanż albo nie wracajcie”.` },
    { id: "p2", t: () => `💬 ${m.kibice}: przed meczem z ${narzKlubu(p.rywal)} wraca wspomnienie ${p.wynik} ${kiedy}. „Tym razem bez wymówek”.` },
    { id: "p3", t: () => `🧣 Starsi kibice przy bufecie: „${p.wynik} ${kiedy} — tego się nie zapomina”. Mecz z ${narzKlubu(p.rywal)} urasta do meczu o honor.` },
    { id: "p4", t: () => `📰 ${m.gazeta} przypomina ${p.wynik} ${kiedy}${p.derby ? " w derbach" : ""} — zapowiedź meczu z ${narzKlubu(p.rywal)} pod tytułem „Czas na rewanż”.` },
  ];
  const x = wybierzBezPowtorek(los, st, pula);
  return { klucz: x.id, tekst: x.t() };
}

/** Ultimatum prezesa po serii porażek (Trudny i wyżej — wcześniej niż standardowe ultimatum realiów). */
export function ultimatum(s: StanGry, st: StanTrudnosci, seria: number): Smaczek {
  const los = new Los(st.idKariery ?? s.trener, "ultimatum", s.sezon, s.kolejka);
  const pula = [
    { id: "u1", t: () => `📞 Prezes dzwoni wieczorem: „${-seria} porażki z rzędu. Następny mecz musi być wygrany — inaczej siadamy do rozmowy o Twojej przyszłości.”` },
    { id: "u2", t: () => `🤵 Nadzwyczajne posiedzenie zarządu: trener dostaje „wotum zaufania” na dwa najbliższe mecze. Wszyscy wiedzą, co to w piłce znaczy.` },
    { id: "u3", t: () => `🤵 Wiceprezes w lokalnym radiu: „Trener ma nasze wsparcie… na razie”. W klubie atmosfera jak przed burzą.` },
    { id: "u4", t: () => `📞 Telefon od prezesa w drodze z meczu: „Nie interesują mnie tłumaczenia. Interesują mnie punkty — i to szybko.”` },
  ];
  const x = wybierzBezPowtorek(los, st, pula);
  return { klucz: x.id, tekst: x.t() };
}

/** Sponsor wstrzymuje premię za wyniki (Legendarny, seria porażek). */
export function sponsorWstrzymuje(s: StanGry, st: StanTrudnosci, kwota: number): Smaczek {
  const los = new Los(st.idKariery ?? s.trener, "sponsor", s.sezon, s.kolejka);
  const firma = los.z(["Sponsor główny", "Partner strategiczny", "Firma z banera nad trybuną", "Sponsor tytularny"]);
  return { klucz: "s1", tekst: `💼 ${firma} wstrzymuje premię za wyniki (${zl(kwota)}) — w umowie jest zapis o „miejscu w tabeli adekwatnym do potencjału”. Dopóki seria się nie skończy, pieniędzy nie będzie.` };
}

/** Łatwy: mecenas z gminy / lokalny przedsiębiorca dokłada do budżetu na start sezonu. */
export function mecenas(s: StanGry, st: StanTrudnosci, kwota: number): Smaczek {
  const k = s.kluby[s.mojKlub];
  const los = new Los(st.idKariery ?? s.trener, "mecenas", s.sezon);
  let sam = "wójt"; try { sam = faktyKlubu(s, k).samorzad || sam; } catch { /* */ }
  const pula = k.poziom <= 3
    ? [
      { id: "c1", t: () => `🏛 Miasto ${k.miasto} podpisuje z klubem umowę promocyjną — ${zl(kwota)} za herb miasta na koszulkach i na stadionie.` },
      { id: "c2", t: () => `💼 Lokalny przedsiębiorca, kibic ${dopKlubu(k.nazwa)} od dziecka, przelewa ${zl(kwota)} „na wzmocnienia”. Bez rozgłosu, bez logo — po prostu pomaga.` },
    ]
    : [
      { id: "c3", t: () => `🏛 ${sam[0].toUpperCase()}${sam.slice(1)} ogłasza dodatkową dotację celową na sport — ${dopKlubu(k.nazwa)} trafia ${zl(kwota)} na sprzęt, transport i opłaty ZPN.` },
      { id: "c4", t: () => `💼 Mecenas z gminy — właściciel tartaku, piekarni i stacji paliw w jednym — dorzuca ${zl(kwota)}: „Niech chłopaki mają na autokar i piłki”.` },
      { id: "c5", t: () => `🏛 Rada gminy przyjęła uchwałę o wsparciu klubu: ${zl(kwota)} na start sezonu. ${sam[0].toUpperCase()}${sam.slice(1)} przyjdzie na pierwszy mecz u siebie.` },
      { id: "c6", t: () => `🚜 Spółdzielnia z okolicy i sołtys zrzucili się na klub — ${zl(kwota)} na stroje, wodę i paliwo do wyjazdów.` },
    ];
  const x = wybierzBezPowtorek(los, st, pula);
  return { klucz: x.id, tekst: x.t() };
}

/** Łatwy: wyrozumiała reakcja po porażce. */
export function wyrozumialosc(s: StanGry, st: StanTrudnosci, rywal: string): Smaczek {
  const los = new Los(st.idKariery ?? s.trener, "spokoj", s.sezon, s.kolejka);
  const m = media(s);
  const pula = [
    { id: "w1", t: () => `🤵 Prezes po meczu z ${narzKlubu(rywal)}: „Głowa do góry, trenerze. Jedna porażka niczego nie przekreśla.”` },
    { id: "w2", t: () => `💬 ${m.kibice}: „Dajmy trenerowi czas — widać, że zespół idzie w dobrą stronę”.` },
    { id: "w3", t: () => `📰 ${m.gazeta}: „Porażka, ale z charakterem. Kibice oklaskiwali drużynę po końcowym gwizdku.”` },
    { id: "w4", t: () => `🧣 Kibice po meczu z ${narzKlubu(rywal)} zostali na trybunie i zaśpiewali drużynie — „przegrać można, poddać się nie”.` },
  ];
  const x = wybierzBezPowtorek(los, st, pula);
  return { klucz: x.id, tekst: x.t() };
}

/** Cel zarządu dopasowany do poziomu (komunikat). */
export function tekstCelu(s: StanGry, przed: string, po: string, legenda: boolean, najnizsza: boolean): string {
  const k = s.kluby[s.mojKlub];
  if (legenda && najnizsza && po === "Awans") return `🤵 Zarząd ${dopKlubu(k.nazwa)} na pierwszym zebraniu: „W tej klasie nie będziemy się męczyć latami. Awans w tym sezonie — to warunek.” Cel sezonu: Awans.`;
  if (po === przed) return "";
  const wyzej = ["Utrzymanie", "Miejsce", "Górna połowa tabeli", "Awans", "Europejskie puchary"];
  const r = (c: string) => wyzej.findIndex((x) => c.startsWith(x));
  return r(po) > r(przed)
    ? `🤵 Zarząd podnosi poprzeczkę: zamiast „${przed}” — cel sezonu „${po}”. „Stać nas na więcej i tego oczekujemy.”`
    : `🤵 Zarząd daje czas na budowę zespołu: zamiast „${przed}” — cel sezonu „${po}”. „Spokojnie, krok po kroku.”`;
}
