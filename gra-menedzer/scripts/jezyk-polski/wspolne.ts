// Język polski — wspólne reguły skanera szablonów (skaner.ts) i kontroli tekstów z kariery (kariery.ts).
// Reguły są celowo „podejrzliwe”: wynik czyta człowiek (raport), a nie automat poprawiający kod.

/** Rzeczowniki policzalne: [forma 1, forma 2–4, forma 5+]. Klucz = każda z form. */
export const RZECZOWNIKI: [string, string, string][] = [
  ["gol", "gole", "goli"], ["bramka", "bramki", "bramek"], ["mecz", "mecze", "meczów"], ["punkt", "punkty", "punktów"],
  ["zawodnik", "zawodnicy", "zawodników"], ["zawodniczka", "zawodniczki", "zawodniczek"], ["piłkarz", "piłkarze", "piłkarzy"],
  ["kibic", "kibice", "kibiców"], ["widz", "widzowie", "widzów"], ["minuta", "minuty", "minut"], ["dzień", "dni", "dni"],
  ["tydzień", "tygodnie", "tygodni"], ["miesiąc", "miesiące", "miesięcy"], ["rok", "lata", "lat"], ["sezon", "sezony", "sezonów"],
  ["kolejka", "kolejki", "kolejek"], ["asysta", "asysty", "asyst"], ["kartka", "kartki", "kartek"], ["zwycięstwo", "zwycięstwa", "zwycięstw"],
  ["porażka", "porażki", "porażek"], ["remis", "remisy", "remisów"], ["miejsce", "miejsca", "miejsc"], ["osoba", "osoby", "osób"],
  ["junior", "juniorzy", "juniorów"], ["klub", "kluby", "klubów"], ["drużyna", "drużyny", "drużyn"], ["trofeum", "trofea", "trofeów"],
  ["tytuł", "tytuły", "tytułów"], ["występ", "występy", "występów"], ["spotkanie", "spotkania", "spotkań"], ["transfer", "transfery", "transferów"],
  ["oferta", "oferty", "ofert"], ["zespół", "zespoły", "zespołów"], ["sędzia", "sędziowie", "sędziów"], ["strzał", "strzały", "strzałów"],
  ["rzut", "rzuty", "rzutów"], ["faul", "faule", "fauli"], ["sponsor", "sponsorzy", "sponsorów"], ["zmiana", "zmiany", "zmian"],
  ["trening", "treningi", "treningów"], ["godzina", "godziny", "godzin"], ["kontuzja", "kontuzje", "kontuzji"], ["nagroda", "nagrody", "nagród"],
  ["medal", "medale", "medali"], ["awans", "awanse", "awansów"], ["spadek", "spadki", "spadków"], ["mistrzostwo", "mistrzostwa", "mistrzostw"],
  ["krok", "kroki", "kroków"], ["kandydat", "kandydaci", "kandydatów"], ["trener", "trenerzy", "trenerów"], ["skaut", "skauci", "skautów"],
  ["raport", "raporty", "raportów"], ["dzieci", "dzieci", "dzieci"], ["sekunda", "sekundy", "sekund"], ["stopień", "stopnie", "stopni"],
  ["procent", "procent", "procent"], ["obcokrajowiec", "obcokrajowcy", "obcokrajowców"], ["młodzieżowiec", "młodzieżowcy", "młodzieżowców"],
  ["pozycja", "pozycje", "pozycji"], ["zgłoszenie", "zgłoszenia", "zgłoszeń"], ["mecz", "mecze", "meczów"], ["kara", "kary", "kar"],
  ["pkt", "pkt", "pkt"], ["krzesełko", "krzesełka", "krzesełek"], ["krzesło", "krzesła", "krzeseł"], ["etat", "etaty", "etatów"],
];
const FORMY = new Map<string, { trzy: [string, string, string]; f: 0 | 1 | 2 }>();
for (const t of RZECZOWNIKI) t.forEach((w, i) => { if (!FORMY.has(w) || i === 0) FORMY.set(w, { trzy: t, f: i as 0 | 1 | 2 }); });
export { FORMY };

/** Która forma po liczbie n: 0 = „1 gol”, 1 = „2 gole”, 2 = „5 goli”. */
export function formaLiczby(n: number): 0 | 1 | 2 {
  const a = Math.abs(Math.round(n)), d = a % 10, s = a % 100;
  return a === 1 ? 0 : d >= 2 && d <= 4 && !(s >= 12 && s <= 14) ? 1 : 2;
}
/** Rzeczowniki męskoosobowe: przy 2–4 poprawne są obie formy („dwaj zawodnicy” / „dwóch zawodników” → „2 zawodników”). */
const MESKOOSOBOWE = new Set(["zawodnik", "piłkarz", "kibic", "widz", "junior", "sędzia", "trener", "skaut", "kandydat", "sponsor", "obcokrajowiec", "młodzieżowiec"]);
/** Forma zgodna z liczbą? (uwzględnia formy identyczne, np. „dni”, „procent”). */
export function zgodna(n: number, slowo: string): boolean {
  const e = FORMY.get(slowo); if (!e) return true;
  const f = formaLiczby(n);
  if (e.trzy[f] === slowo) return true;
  return f === 1 && MESKOOSOBOWE.has(e.trzy[0]) && slowo === e.trzy[2];
}
/** Dopełniacz po przyimku / liczebniku nieokreślonym — „z 5 meczów”, „od 2 dni”, „ponad 3 tygodni” — nie oceniamy. */
export const PRZED_DOPELNIACZ = /\b(z|ze|od|do|bez|około|ok\.|ponad|spośród|dla|u|wśród|blisko|kilku|z ostatnich|w ciągu|seria|serię|serii|passa|passę|passy|bilans|po|w|we|przez|na|za|niż|o|przy|limit|limitu|limit:|maks\.|max|min\.|wieku|udziałem|spośród|oprócz|zamiast|łącznie z|razem z|wraz z)\s*$/i;

/** Angielskie wtrącenia w tekście dla gracza (całe wyrazy). Terminy przyjęte w polszczyźnie (mecz, faul, aut, VAR, OVR) pomijamy. */
export const ANGIELSKIE = /\b(Loading|Save|Saved|Cancel|Error|Settings|Back|Next|Player|Players|Team|Teams|Match|Matches|Home|Away|Score|Goal|Goals|Free kick|Corner|Offside|Penalty|Coach|Staff|Squad|Lineup|Line-up|Starting XI|Bench|Kick-off|Kickoff|Full time|Half time|Fulltime|Halftime|Yellow card|Red card|Substitute|Sub|Injury|Injured|Transfer window|Deadline day|Training|Fixtures|Results|Table|Standings|League|Cup|Season|Week|Day|Click|Tap|Swipe|Continue|Start game|New game|Load|Delete|Edit|Done|Close|Open|Submit|Confirm|Yes|No|Search|Filter|Sort|Loading\.\.\.|Please|Warning|Info|Success|Failed|Unknown|Default|Preview|Download|Upload|Share|Like|Follow|Followers|Highlights|Replay|Live|Stats|Rating|Overall|Manager|Chairman|Board|Fans|Supporters|Attendance|Budget|Wage|Wages|Salary|Contract|Release clause|Scout|Scouting|Report|Tactics|Formation|Width|Mentality|Captain|Kit|Home kit|Away kit|Sponsor deal|Merch|Store|Shop|Ticket|Tickets|Season ticket|Breaking|News|Update|Patch|Version|Feedback|Bug|Fix|Hotfix)\b/;
/** Wyrazy z listy ANGIELSKIE, które w polskim tekście są poprawne (homonimy, nazwy własne, skróty). */
export const ANG_WYJATKI = /^(Live|Start|Report|Cup|Sponsor deal|Info|Kit|Fix|No|Bug|Team|Match|Sub|Board|Store|Shop|Update|Scout|Scouting|League|Stats|Rating|Like|Box)$/;

/** Terminologia (PZPN / Przepisy gry): [wzorzec, zalecana forma]. */
export const TERMINOLOGIA: [RegExp, string][] = [
  [/\brzut(?:u|em|y|ów)? z karnego\b/i, "rzut karny / rzut karny wykorzystany"],
  [/\bkarnego rzutu\b/i, "rzutu karnego"],
  [/\brzut(?:u|em)? z rogu\b/i, "rzut rożny"],
  [/\boffside\b|\bofsajd(?!ow)/i, "spalony / pozycja spalona"],
  [/\bsędzi(?:a|ego|emu|ą|owie|ów) liniow/i, "sędzia asystent (Przepisy gry: „sędziowie asystenci”)"],
    [/\bkartonik/i, "kartka (żółta/czerwona) — kartonik dopuszczalny w relacji"],
  [/\bżółtko\b|\bżółtk(?:a|iem)\b/i, "żółta kartka"],
  [/\bzastępc(?:a|y|ę|ą) (?:zawodnika|piłkarza)\b/i, "zawodnik rezerwowy / zmiennik"],
  [/\bjedenast(?:ka|ki|kę|ką) (?:karn)/i, "rzut karny"],
  [/\bbramk(?:a|i|ę|ą) samobój/i, "gol samobójczy (statystyki PZPN: „gol samobójczy”)"],
  [/\bbramkarz(?:a|em)? rezerw\w* zawodnik/i, "rezerwowy bramkarz"],
  [/\bpole karne\b/i, "pole karne — OK"],
  [/\bwykop(?:u|em)? od bramki\b/i, "rzut od bramki"],
  [/\bwyrzut(?:u|em)? z autu\b|\bwyrzut z boku\b/i, "wrzut z autu"],
  [/\brzut(?:u|em)? z autu\b/i, "wrzut z autu"],
  [/\bdogrywk(?:a|i|ę|ą) karn/i, "rzuty karne (seria rzutów karnych)"],
  [/\bkarne (?:po|w) dogrywce\b/i, "rzuty karne po dogrywce"],
  [/\bgolkiper/i, "bramkarz (golkiper dopuszczalny w prasie)"],
  [/\bstoper(?:a|em|zy|ów)?\b/i, "środkowy obrońca (stoper dopuszczalny potocznie)"],
  [/\bspalonym? pozycj/i, "pozycja spalona"],
  [/\bfaul taktyczn/i, "faul taktyczny — OK"],
  [/\bA-klas[aąęiy]\b|\bB-klas[aąęiy]\b|\bC-klas[aąęiy]\b/, "klasa A / klasa B / klasa C (pisownia ZPN; „A-klasa” potocznie)"],
  [/\bV Liga\b|\bIV Liga\b|\bIII Liga\b(?! (?:gr|grupa|Śląska))/, "IV liga / V liga (mała litera; III liga oficjalnie „Betclic 3. Liga”)"],
  [/\bKlasa Okręgowa\b|\bLiga Okręgowa\b/, "klasa okręgowa / liga okręgowa (małą literą w zdaniu)"],
];
export const TERMIN_OK = /— OK|dopuszczalny/;

/** Przyimki rządzące dopełniaczem/narzędnikiem/miejscownikiem, po których nazwa w mianowniku jest błędem. */
export const PRZYIMKI_NAZWA = /(?:^|[\s(„])(z|ze|do|od|dla|u|bez|przeciwko|wobec|spod|obok|według|około|nad|przed|pod|w|we|o|przy|po|z udziałem)\s+$/i;
