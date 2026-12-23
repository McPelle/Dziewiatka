// JEDNA funkcja nazw lig w tekstach gry (audyt 2026, uwaga 307). Wewnętrzne nazwy lig z danych („IV liga TEXOM małopolska”,
// „V liga (zachód)”, „Klasa A — Bydgoszcz I”) służą silnikowi i NIGDY nie trafiają do gracza. Każde miejsce tekstu mówi
// tylko, CZYM jest (komunikat, tabela, nagroda, awans, cel, rozmowa…) — a o formie decyduje ta funkcja:
//   • miejsca oficjalne (komunikaty związku, tabela, nagłówki, nagrody, awanse i spadki, baraże, raport sezonu, wieści
//     z boisk) → oficjalna nazwa ze sponsorem tytularnym: „TEXOM Małopolska 4. Liga”, „Betclic 3. Liga, gr. II”;
//   • miejsca potoczne (cele zarządu, rozmowy, kronika, historia klubu) → zwykła nazwa szczebla: „IV liga”, „klasa A”.
// Odmiana (dopełniacz „awans do …”, miejscownik „w …”) działa dla obu form, także dla nazw ze sponsorem z przodu
// („Macron 4. Liga” → „Macron 4. Ligi” / „w Macron 4. Lidze”) i z miastem przed dwukropkiem („Kraków: Klasa A …” →
// „Klasy A … (Kraków)”). `ujednolicNazwyLig` poprawia gotowe teksty (skrzynka wiadomości): wewnętrzna nazwa → oficjalna.
// Bez importów z silnika (tylko dane) — bez cykli.
import { nazwaLigi } from "../data/nazwyLigOficjalne";

export type Przypadek = "M" | "D" | "Ms";
/** Gdzie pada nazwa ligi. Decyzja oficjalna/zwykła zapada w `formaNazwyLigi` — nie w miejscu wywołania. */
export type MiejsceNazwyLigi =
  | "tabela" | "naglowek" | "komunikat" | "wiesci" | "nagroda" | "awans" | "spadek" | "baraz" | "raport" | "licencja"
  | "cel" | "rozmowa" | "kronika" | "historia" | "potocznie";

const OFICJALNE: ReadonlySet<MiejsceNazwyLigi> = new Set(["tabela", "naglowek", "komunikat", "wiesci", "nagroda", "awans", "spadek", "baraz", "raport", "licencja"]);

/** Oficjalna (ze sponsorem) czy zwykła nazwa w danym miejscu. */
export function formaNazwyLigi(m: MiejsceNazwyLigi): "oficjalna" | "zwykla" {
  return OFICJALNE.has(m) ? "oficjalna" : "zwykla";
}

const ZWYKLE_POZIOMY = ["Ekstraklasa", "I liga", "II liga", "III liga", "IV liga", "klasa okręgowa", "klasa A", "klasa B", "klasa C"];
/** Szczebel z JEDNEJ nazwy (wewnętrznej albo oficjalnej); null — nie rozpoznano. Śląski ZPN od 2025/26 nazywa swoje ligi
 *  „I/II/III Liga Śląska” (= IV liga, V liga, klasa okręgowa) — te nazwy trzeba rozpoznać PRZED „I liga” / „II liga” / „III liga”. */
function szczebelZNazwy(n: string): string | null {
  const sl = /\b(III|II|I) Liga Śląska/i.exec(n);
  if (sl) return { I: "IV liga", II: "V liga", III: "klasa okręgowa" }[sl[1].toUpperCase() as "I" | "II" | "III"];
  if (/ekstraklasa/i.test(n)) return "Ekstraklasa";
  // Pomorski ZPN: szczebel pod IV ligą to oficjalnie „Klasa okręgowa” (nazwy oficjalne w danych, typ OKR w regulyZpn) — wewnętrzna
  // nazwa danych „V liga pomorska (…)” to tylko etykieta; w tekstach potocznych ma być to samo co w tabeli
  if (/^V liga pomorska/.test(n)) return "klasa okręgowa";
  if (/\b4\.\s*liga|\bIV liga/i.test(n)) return "IV liga";
  if (/\b5\.\s*liga|\bV liga/i.test(n)) return "V liga";
  if (/\b1\.\s*liga|\bI liga/i.test(n)) return "I liga";
  if (/\b2\.\s*liga|\bII liga/i.test(n)) return "II liga";
  if (/\b3\.\s*liga|\bIII liga/i.test(n)) return "III liga";
  if (/okręgow/i.test(n)) return "klasa okręgowa";
  if (/klasa a\b|\ba klasa/i.test(n)) return "klasa A";
  if (/klasa b\b|\bb klasa/i.test(n)) return "klasa B";
  if (/klasa c\b|\bc klasa/i.test(n)) return "klasa C";
  return null;
}
/** Zwykła nazwa szczebla: „Ekstraklasa”, „I liga”… „IV liga”, „V liga”, „klasa okręgowa”, „klasa A/B/C”. Najpierw nazwa
 *  wewnętrzna z danych (jednoznaczna), dopiero potem oficjalna (sponsor, regionalne nazwy szczebli jak „I Liga Śląska”). */
export function zwyklaNazwaLigi(nazwa: string | undefined, poziom?: number): string {
  const z = nazwa ? szczebelZNazwy(nazwa) ?? szczebelZNazwy(nazwaLigi(nazwa)) : null;
  if (z) return z;
  if (poziom) return ZWYKLE_POZIOMY[Math.min(8, Math.max(0, poziom - 1))];
  return nazwa ?? "";
}

// ——— odmiana ———
const GLOWA: Record<string, [string, string]> = {
  Ekstraklasa: ["Ekstraklasy", "Ekstraklasie"], Liga: ["Ligi", "Lidze"], liga: ["ligi", "lidze"], Klasa: ["Klasy", "Klasie"], klasa: ["klasy", "klasie"],
};
/** Przymiotnik żeński w dopełniaczu/miejscowniku (te same końcówki): małopolska → małopolskiej, Okręgowa → Okręgowej, Wschodnia → Wschodniej. */
const PRZYM = /^[A-ZĄĆĘŁŃÓŚŹŻ]?[a-ząćęłńóśźż-]*(?:sk|ck|dzk|zk|ow|ew|ni)a$/;
const przym = (w: string) => (/[kg]a$/.test(w) ? w.slice(0, -1) + "iej" : w.slice(0, -1) + "ej");

/** Odmiana gotowej nazwy (oficjalnej albo zwykłej). Zwraca null, gdy nazwa nie ma rzeczownika „liga/klasa/Ekstraklasa”. */
export function odmienNazweLigi(nazwa: string, p: Przypadek): string | null {
  if (p === "M") return nazwa;
  let x = nazwa;
  // „Kraków: Klasa A „Keeza Grupa 1”” → „Klasa A „Keeza Grupa 1” (Kraków)” — w zdaniu miasto idzie na koniec
  const dw = /^([^:„"(]{2,40}):\s+(.+)$/.exec(x);
  if (dw) x = `${dw[2]} (${dw[1]})`;
  const slowa = x.split(" ");
  const i = slowa.findIndex((w) => GLOWA[w.replace(/[,.;:]+$/, "")] !== undefined);
  if (i < 0) return null;
  const rdzen = slowa[i].replace(/[,.;:]+$/, ""), ogon = slowa[i].slice(rdzen.length);
  slowa[i] = GLOWA[rdzen][p === "D" ? 0 : 1] + ogon;
  // przymiotnik tuż przed („Małopolska 4. Liga”: przed liczebnikiem porządkowym też) i tuż po („IV liga śląska”, „Klasa okręgowa”)
  const przed = i >= 2 && /^\d+\.$/.test(slowa[i - 1]) ? i - 2 : i - 1;
  if (przed >= 0 && PRZYM.test(slowa[przed])) slowa[przed] = przym(slowa[przed]);
  if (i + 1 < slowa.length) {
    const w = slowa[i + 1].replace(/[,.;:]+$/, ""), o = slowa[i + 1].slice(w.length);
    if (PRZYM.test(w)) slowa[i + 1] = przym(w) + o;
  }
  return slowa.join(" ");
}

/** Nazwa ligi w tekście dla gracza: forma wg miejsca (oficjalna/zwykła), przypadek wg zdania.
 *  nazwaLigiTekst("IV liga TEXOM małopolska", "awans", "D") → „TEXOM Małopolskiej 4. Ligi”;
 *  nazwaLigiTekst("IV liga TEXOM małopolska", "cel", "D") → „IV ligi”. */
export function nazwaLigiTekst(nazwa: string | undefined, miejsce: MiejsceNazwyLigi, p: Przypadek = "M", poziom?: number): string {
  if (!nazwa) return "";
  const ofic = formaNazwyLigi(miejsce) === "oficjalna";
  const baza = ofic ? nazwaLigi(nazwa) : zwyklaNazwaLigi(nazwa, poziom);
  // liga bez nazwy oficjalnej w danych (np. województwo bez komunikatu ZPN): opisowa nazwa z małej litery w zdaniu
  // (nazwa z danych bywa już oficjalna — „PKO BP Ekstraklasa”, „Betclic 3. Liga, gr. II” — wtedy zwykła odmiana, ze sponsorem)
  if (ofic && baza === nazwa && p !== "M" && !/^(PKO BP|Betclic) /.test(nazwa)) { const d = dopOpisowej(nazwa); if (d) return p === "D" ? d : msOpisowej(d); }
  const o = odmienNazweLigi(baza, p);
  if (o != null) return o;
  // nazwa bez rzeczownika (ligi juniorskie, zagraniczne): „rozgrywek …” / „rozgrywkach …” — bez złej odmiany
  return p === "D" ? `rozgrywek: ${baza}` : `rozgrywkach: ${baza}`;
}

/** Dopełniacz nazwy opisowej (wewnętrznej) — dawne generatorAwansowSpadkow/tekst.dopLigi: „Klasa A — dolnośląska (Wrocław 1)” →
 *  „klasy A — dolnośląskiej (Wrocław 1)”, „IV liga śląska” → „IV ligi śląskiej”. Null, gdy nie rozpoznaje głowy nazwy. */
function dopOpisowej(nazwa: string): string | null {
  let x = nazwa.replace(/^(PKO BP |Betclic )/, "");
  const przed = x;
  x = x.replace(/^Ekstraklasa/, "Ekstraklasy")
    .replace(/^(\d\.) Liga/, "$1 Ligi")
    .replace(/^([IV]+) liga/, "$1 ligi")
    .replace(/^Klasa okręgowa/, "klasy okręgowej")
    .replace(/^Klasa ([ABC])\b/, "klasy $1");
  if (x === przed) return null;
  // pierwszy przymiotnik regionu (po głowie i ew. sponsorze, przed nawiasem; „grupa” to nie przymiotnik)
  return x.replace(/^((?:klasy okręgowej|klasy [ABC]|[IV]+ ligi)(?: —)? (?:[A-ZŁŚŻ0-9]{2,} )?)(?!grupa\b)([a-ząćęłńóśźż-]+a)\b/, (_m, a: string, b: string) => a + przym(b));
}
const msOpisowej = (d: string) => d.replace(/^Ekstraklasy/, "Ekstraklasie").replace(/^(\d\.) Ligi/, "$1 Lidze").replace(/^([IV]+) ligi/, "$1 lidze").replace(/^klasy /, "klasie ");

/** „w IV lidze”, „w TEXOM Małopolskiej 4. Lidze”, „w Betclic 3. Lidze, gr. II”. */
export function wLidzeTekst(nazwa: string | undefined, miejsce: MiejsceNazwyLigi, poziom?: number): string {
  return `w ${nazwaLigiTekst(nazwa, miejsce, "Ms", poziom)}`;
}

// ——— poprawianie gotowych tekstów (skrzynka wiadomości, raporty) ———
let _wzor: { klucz: string; w: { re: RegExp; mapa: Map<string, string> } | null } | null = null;
function wzorDla(ligi: readonly { nazwa: string }[]): { re: RegExp; mapa: Map<string, string> } | null {
  const klucz = ligi.map((l) => `${l.nazwa}→${nazwaLigi(l.nazwa)}`).join("\u0001"); // nazwy zmieniają się w karierze (sponsor tytularny, reorganizacja)
  if (_wzor?.klucz === klucz) return _wzor.w;
  const mapa = new Map<string, string>();
  for (const l of ligi) { const o = nazwaLigi(l.nazwa); if (l.nazwa && o !== l.nazwa) mapa.set(l.nazwa, o); }
  const klucze = [...mapa.keys()].sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const w = klucze.length ? { re: new RegExp(`(${klucze.join("|")})(?![\\p{L}\\p{N}])`, "gu"), mapa } : null;
  _wzor = { klucz, w };
  return w;
}

/** Zamienia w tekście wewnętrzne nazwy lig (z `ligi`) na oficjalne. Idempotentne: nazwa już oficjalna nie jest ruszana. */
export function ujednolicNazwyLig(tekst: string, ligi: readonly { nazwa: string }[] | undefined): string {
  if (!tekst || !ligi?.length) return tekst;
  const w = wzorDla(ligi);
  if (!w) return tekst;
  return tekst.replace(w.re, (m: string, _g: string, i: number) => {
    const o = w.mapa.get(m)!;
    const off = o.indexOf(m); // oficjalna zawiera wewnętrzną („KEEZA Klasa okręgowa”) i tekst już ją ma — bez zmian
    if (off >= 0 && tekst.slice(i - off, i - off + o.length) === o) return m;
    return o;
  });
}

/** Skrzynka wiadomości: najnowsze wpisy z wewnętrznymi nazwami lig → nazwy oficjalne (po każdym dniu; stare zapisy też). */
export function ujednolicSkrzynke(s: { ligi?: readonly { nazwa: string }[]; wiadomosci?: { tekst: string }[] }, ile = 40): void {
  const l = s.wiadomosci; if (!l?.length || !s.ligi?.length) return;
  for (let i = 0; i < Math.min(ile, l.length); i++) { const t = ujednolicNazwyLig(l[i].tekst, s.ligi); if (t !== l[i].tekst) l[i].tekst = t; }
}
