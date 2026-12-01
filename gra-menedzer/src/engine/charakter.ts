// Charakter każdej generowanej osoby (sztab, trenerzy, działacze) — stały, wynika z tożsamości (imię+nazwisko+id),
// więc nie wymaga zmian w zapisie gry. Każdy ma inny temperament, styl pracy, mocną stronę i słabość.
const TEMPERAMENT = ["spokojny", "wybuchowy", "pogodny", "zamknięty w sobie", "porywczy, ale szybko odpuszcza", "flegmatyczny", "nerwowy przed meczami", "żartowniś szatni", "surowy", "ciepły, ojcowski"];
const STYL = ["perfekcjonista od szczegółów", "praktyk — mniej gadania, więcej pracy", "analityk z laptopem", "motywator", "tradycjonalista „starej szkoły”", "nowinkarz — śledzi trendy", "pedagog, dobrze tłumaczy", "wymagający, trzyma dyscyplinę", "elastyczny, dogaduje się z każdym", "pracoholik — pierwszy na obiekcie, ostatni wychodzi"];
const MOCNA = ["świetny kontakt z młodzieżą", "zna wszystkich w regionie", "dobre oko do talentów", "dba o atmosferę", "punktualny i zorganizowany", "spokój w kryzysie", "zna języki obce", "sprytnie gospodaruje budżetem", "doświadczenie z wyższych lig", "lojalny wobec klubu"];
const SLABA = ["unika konfliktów", "zbyt krytyczny wobec zawodników", "słabo z nowymi technologiami", "spóźnia się", "obraża się na krytykę", "gadatliwy w mediach", "uparty — trudno go przekonać", "chaotyczny w papierach", "zbyt ufny wobec agentów", "faworyzuje starszych zawodników"];
function hash(t: string) { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export interface Charakter { temperament: string; styl: string; mocna: string; slaba: string }
export function charakterOsoby(o: { imie: string; nazwisko: string; id?: string }): Charakter {
  const h = hash(`${o.imie}|${o.nazwisko}|${o.id ?? ""}`);
  return { temperament: TEMPERAMENT[h % TEMPERAMENT.length], styl: STYL[(h >>> 4) % STYL.length], mocna: MOCNA[(h >>> 9) % MOCNA.length], slaba: SLABA[(h >>> 14) % SLABA.length] };
}
