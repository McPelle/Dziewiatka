// Charakter każdej generowanej osoby (sztab, trenerzy, działacze) — stały, wynika z DNA osoby (bez DNA: id, imię+nazwisko),
// więc nie wymaga zmian w zapisie gry. Każdy ma inny temperament, styl pracy, mocną stronę i słabość.
const TEMPERAMENT = ["spokojny", "wybuchowy", "pogodny", "zamknięty w sobie", "porywczy, ale szybko odpuszcza", "flegmatyczny", "nerwowy przed meczami", "żartowniś szatni", "surowy", "ciepły, ojcowski"];
const STYL = ["perfekcjonista od szczegółów", "praktyk — mniej gadania, więcej pracy", "analityk z laptopem", "motywator", "tradycjonalista „starej szkoły”", "nowinkarz — śledzi trendy", "pedagog, dobrze tłumaczy", "wymagający, trzyma dyscyplinę", "elastyczny, dogaduje się z każdym", "pracoholik — pierwszy na obiekcie, ostatni wychodzi"];
const MOCNA = ["świetny kontakt z młodzieżą", "zna wszystkich w regionie", "dobre oko do talentów", "dba o atmosferę", "punktualny i zorganizowany", "spokój w kryzysie", "zna języki obce", "sprytnie gospodaruje budżetem", "doświadczenie z wyższych lig", "lojalny wobec klubu"];
const SLABA = ["unika konfliktów", "zbyt krytyczny wobec zawodników", "słabo z nowymi technologiami", "spóźnia się", "obraża się na krytykę", "gadatliwy w mediach", "uparty — trudno go przekonać", "chaotyczny w papierach", "zbyt ufny wobec agentów", "faworyzuje starszych zawodników"];
function hash(t: string) { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
/** liczby — wektor charakteru z DNA (0–100): opanowanie, ambicja, otwartość, pracowitość; unikalność osób liczona po nim
 *  (etykiety z puli mogą się powtarzać). opis — etykiety + 3 cechy liczbowe (różne opisy osób jednego klubu; 2 dawały zbieżność w świecie testowym). */
export interface Charakter { temperament: string; styl: string; mocna: string; slaba: string; liczby: [number, number, number, number]; opis: string }
/** Charakter z DNA osoby (każda osoba unikalna — nadrzędne gracza 23.12); bez DNA ze stałego id, w ostateczności z imienia
 *  i nazwiska (stare zapisy). Dwie osoby o tym samym nazwisku mają różne DNA, więc różny charakter. */
export function charakterOsoby(o: { imie: string; nazwisko: string; id?: string; dna?: number }): Charakter {
  const h = hash(o.dna != null ? `dna|${o.dna >>> 0}` : o.id ? `id|${o.id}` : `${o.imie}|${o.nazwisko}|`);
  const h2 = hash(`liczby|${h}`), h3 = hash(`liczby2|${h}`);
  const h4 = hash(`liczby3|${h}`), h5 = hash(`liczby4|${h}`), d = (x: number) => (x % 1001) / 10; // rozdzielczość 0,1
  const liczby: [number, number, number, number] = [d(h2), d(h3), d(h4), d(h5)];
  const temperament = TEMPERAMENT[h % TEMPERAMENT.length], styl = STYL[(h >>> 4) % STYL.length];
  return { temperament, styl, mocna: MOCNA[(h >>> 9) % MOCNA.length], slaba: SLABA[(h >>> 14) % SLABA.length], liczby,
    opis: `${temperament}, ${styl} — opanowanie ${Math.round(liczby[0])}/100, ambicja ${Math.round(liczby[1])}/100, otwartość ${Math.round(liczby[2])}/100` };
}
