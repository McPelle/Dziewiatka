// Strój osoby na portrecie (2D i 3D: twarz z koszulką na szyi, karta, podglądy) liczony W CHWILI RENDERU z bieżącego stanu gry —
// nigdy z wartości zapamiętanej przy generowaniu. Po transferze, wypożyczeniu, wolnym transferze czy powrocie z wypożyczenia
// portret sam pokazuje barwy aktualnego klubu, a klucz (osoba + klub + strój sezonu + wersja) unieważnia pamięć obrazów i tekstur.
//
// Przypadki (realia polskiej piłki):
// • zawodnik klubu — 1. komplet z pola (bramkarz — 1. bramkarski), sponsor na piersi i herb (generatorReklamStroju, sponsorzyStroju);
// • wypożyczony — barwy klubu WYPOŻYCZAJĄCEGO (tam jest zgłoszony do rozgrywek: z.klubId), nie macierzystego;
// • zespół rezerw (II/III) — strój klubu macierzystego (pierwszej drużyny): ten sam herb i komplety (uchwała PZPN IX/140 §4 —
//   zespoły jednego klubu), bez sponsorów pierwszej drużyny, jeśli ich nie ma;
// • junior akademii (Klub.juniorzy) — strój akademii: komplet treningowy klubu w odwróconych barwach, z herbem, bez sponsora;
// • wolny agent / zawodnik na testach — neutralny strój treningowy bez herbu (grafit, granat, szary — bez barw żadnego klubu);
//   weteran bez klubu (35+) — strój cywilny (sweter/polo);
// • trener i sztab — strój sztabu klubu: ciemna kurtka/polo w barwach klubu z herbem (jak na ławce i konferencji);
// • kontekst kadry (powołanie) — komplet reprezentacji: Polska — KOMPLETY_2026 (generatorReprezentacji), inne kraje — prawdziwe
//   stroje rywali (strojeRywala, dane wczytywane leniwie; do tego czasu barwy flagi). Bez reklam (UEFA Equipment Regulations).
// Moduł nie importuje react-native ani grafiki — działa w testerze CLI (scripts/awatar-transfer/tester.ts).
import type { Klub, StanGry, Zawodnik } from "../engine/types";
import { kity, type Kit, type Wzor } from "./strojeDane";
import { barwyKlubu, odcien } from "./barwy";
import { sponsorzyStroju } from "./sponsorzyStroju";
import { kompletyBramkarzy, kompletyPola, strojeRywala, rozniceBarw } from "../engine/generatorReprezentacji/stroje";
import type { Kat } from "../engine/generatorReprezentacji/typy";

/** Wersja reguł doboru stroju na portrecie — podbicie unieważnia klucze (pamięć obrazów i tekstur). */
export const WERSJA_STROJU_PORTRETU = 1;

export type RodzajStroju = "meczowy" | "bramkarski" | "rezerwy" | "akademia" | "treningowy" | "cywilny" | "sztab" | "kadra";
export interface StrojOsoby {
  kit: Kit; rodzaj: RodzajStroju;
  /** klub, którego barwy są na portrecie (rezerwy → pierwsza drużyna); null — bez klubu / kadra */
  klubStroju: Klub | null;
  /** sponsor na piersi (tylko strój meczowy klubu) */ sponsor?: string;
  /** czy na stroju ma być herb klubu (uri herbu dokłada warstwa UI — Twarz.tsx / uriHerbu) */ herbKlubu: boolean;
  /** herb federacji (kadra Polski) — uri gotowe */ herbUri?: string;
  /** klucz pamięci: osoba + klub + strój sezonu + wersja */ klucz: string;
  /** opis dla UI („strój meczowy Lecha Poznań”) */ opis: string;
}
export type KontekstStroju = { rodzaj: "klub" } | { rodzaj: "kadra"; kraj?: string; kat?: string } | { rodzaj: "trening" };

const hasz = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Neutralne stroje treningowe (wolni agenci, testy, obozy dla bezrobotnych) — bez barw klubowych. */
const NEUTRALNE: [string, string][] = [["#2b2f36", "#9aa3ad"], ["#1d2536", "#c9d1db"], ["#4a4f57", "#1a1c20"], ["#20262e", "#5f6b78"], ["#dfe3e8", "#2b2f36"], ["#3a3f46", "#d0d4d9"]];
/** Cywilne: sweter, polo, bluza (weteran bez klubu, były zawodnik). */
const CYWILNE: [string, string][] = [["#3b3f46", "#8a8f96"], ["#5a4632", "#c9b79c"], ["#24344d", "#a9b6c8"], ["#4b5320", "#c2c7a1"], ["#6b6b6b", "#d9d9d9"]];

/** Pierwsza drużyna dla zespołu rezerw (Klub.rezerwaDla; awaryjnie po nazwie bez „II/III”). */
export function pierwszaDruzyna(s: Pick<StanGry, "kluby">, k: Klub): Klub {
  if (k.rezerwaDla && s.kluby[k.rezerwaDla]) return s.kluby[k.rezerwaDla];
  const baza = k.nazwa.replace(/\s+(II|III|IV)(?=\s|\/|$)/, "").trim();
  if (baza !== k.nazwa) { const p = Object.values(s.kluby).find((x) => x.nazwa === baza && x.miasto === k.miasto); if (p) return p; }
  return k;
}
/** Klub po nazwie (historia kariery trzyma nazwy) — najpierw kluby z rozgrywek. */
export function klubPoNazwie(s: Pick<StanGry, "kluby">, nazwa: string): Klub | undefined {
  const l = Object.values(s.kluby).filter((k) => k.nazwa === nazwa);
  return l.find((k) => !k.pozaPiramida && !k.pozaLiga) ?? l[0];
}

const klucz = (osobaId: string, klubId: string | null, sezon: number | undefined, k: Kit, rodzaj: RodzajStroju, sponsor?: string) =>
  `p${WERSJA_STROJU_PORTRETU}|${osobaId}|${klubId ?? "-"}|${sezon ?? "-"}|${rodzaj}|${k.baza}${k.dodatek}${k.wzorSvg ?? k.wzor}|${sponsor ?? ""}`;

type StanStroju = Pick<StanGry, "kluby" | "mojKlub" | "sezon"> & Partial<Pick<StanGry, "sponsorzy">>;

/** Strój kadry narodowej (powołanie) — Polska z danych 2026, inni z danych rywali / barw flagi. */
export function strojKadry(kraj: string, kat: string, bramkarz: boolean): { kit: Kit; herbPolski: boolean } {
  const kk = (["A", "U21", "U20", "U19", "U18", "U17", "U16", "U15"].includes(kat) ? kat : "A") as Kat;
  if (kraj === "Polska") {
    const c = (bramkarz ? kompletyBramkarzy(kk)[0] : kompletyPola(kk)[0]) ?? kompletyPola("A")[0];
    const wz: Wzor = c.wzor === "pasy" || c.wzor === "rekaw" ? c.wzor : "jednolity";
    return { kit: { baza: c.baza, dodatek: c.dodatek, wzor: wz, nazwa: c.nazwa, spodenki: c.spodenki, getry: c.getry }, herbPolski: true };
  }
  const r = strojeRywala(kraj, kk);
  const d = r.dom;
  if (bramkarz) { // bramkarz rywala: kontrast z polem (paleta bramkarska jak w strojeReprezentacji.bramkarzeZ)
    const pal: [string, string][] = [["#1f1f24", "#9ad13a"], ["#f2d21b", "#16161a"], ["#2db84c", "#0c3b1c"], ["#ff6a13", "#1a1a1a"], ["#6a2bb8", "#f2f2f2"]];
    // 2.1.11 (przegląd strojów): wyraźny kontrast z KAŻDYM kompletem z pola (Przepis 4), nie tylko inny zapis koloru (#1f1f24 przy czarnym wyjazdowym)
    const pole = [d, r.wyj, r.trzeci].filter(Boolean).map((x) => x!.baza);
    const [b, a] = pal.find(([x]) => pole.every((p) => rozniceBarw(x, p) >= 150)) ?? [...pal].sort((p1, p2) => Math.min(...pole.map((p) => rozniceBarw(p2[0], p))) - Math.min(...pole.map((p) => rozniceBarw(p1[0], p))))[0];
    return { kit: { baza: b, dodatek: a, wzor: "jednolity", nazwa: "Bramkarski" }, herbPolski: false };
  }
  const wz: Wzor = d.wzor === "pasy" || d.wzor === "rekaw" ? d.wzor : "jednolity";
  return { kit: { baza: d.baza, dodatek: d.dodatek ?? d.spodenki, wzor: wz, nazwa: "Domowy", spodenki: d.spodenki, getry: d.getry }, herbPolski: false };
}

/** Strój zawodnika TERAZ (bieżący klub z.klubId, kontekst: klub / kadra / trening). */
export function strojZawodnikaTeraz(s: StanStroju, z: Pick<Zawodnik, "id" | "klubId" | "poz" | "wiek" | "kraj"> & Partial<Pick<Zawodnik, "kadraStat" | "test" | "macierzysty">>, kontekst: KontekstStroju = { rodzaj: "klub" }): StrojOsoby {
  const br = z.poz === "BR";
  if (kontekst.rodzaj === "kadra") {
    const kraj = kontekst.kraj ?? z.kadraStat?.kraj ?? z.kraj ?? "Polska";
    const kat = kontekst.kat ?? (z.wiek != null && z.wiek <= 21 && !(z.kadraStat?.mecze) ? "U21" : "A");
    const { kit, herbPolski } = strojKadry(kraj, kat, br);
    return { kit, rodzaj: "kadra", klubStroju: null, herbKlubu: false, ...(herbPolski ? { herbUri: "kadra" } : {}),
      klucz: klucz(z.id, `kadra:${kraj}:${kat}`, s.sezon, kit, "kadra"), opis: `strój reprezentacji (${kraj}${kat !== "A" ? ` ${kat}` : ""})` };
  }
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  if (!k || z.test) { // wolny agent / testowany: neutralny strój treningowy, weteran — cywilny
    const h = hasz(z.id);
    const cywil = !k && (z.wiek ?? 0) >= 35;
    const [b, d] = (cywil ? CYWILNE : NEUTRALNE)[h % (cywil ? CYWILNE.length : NEUTRALNE.length)];
    const kit: Kit = { baza: b, dodatek: d, wzor: cywil ? "jednolity" : h % 3 === 0 ? "rekaw" : "jednolity", nazwa: cywil ? "cywilny" : "treningowy" };
    const rodzaj: RodzajStroju = cywil ? "cywilny" : "treningowy";
    return { kit, rodzaj, klubStroju: null, herbKlubu: false, klucz: klucz(z.id, null, s.sezon, kit, rodzaj), opis: cywil ? "strój cywilny (bez klubu)" : z.test ? "strój treningowy (na testach)" : "neutralny strój treningowy (wolny zawodnik)" };
  }
  const pierwsza = pierwszaDruzyna(s, k);
  const kt = kity(pierwsza);
  if (kontekst.rodzaj === "trening" || (k.juniorzy ?? []).includes(z.id) || (pierwsza.juniorzy ?? []).includes(z.id)) {
    const p = kt.pole[0]; const akad = kontekst.rodzaj !== "trening";
    const kit: Kit = { baza: p.dodatek, dodatek: p.baza, wzor: "jednolity", nazwa: akad ? "akademia" : "treningowy" };
    // generatorSponsorow: sponsor stroju treningowego / akademii (bez bukmachera i piwa na strojach młodzieży)
    const spT = pierwsza.id === s.mojKlub ? (s.sponsorzy ?? []).find((x) => x.sezonDo >= s.sezon && x.typ === (akad ? "akademia" : "treningowy") && !["bukmacher", "piwo"].includes(x.umowa?.branza ?? ""))?.nazwa : undefined;
    return { kit, rodzaj: akad ? "akademia" : "treningowy", klubStroju: pierwsza, herbKlubu: true, sponsor: spT, klucz: klucz(z.id, pierwsza.id, s.sezon, kit, akad ? "akademia" : "treningowy", spT),
      opis: akad ? `strój akademii ${pierwsza.nazwa}` : `strój treningowy ${pierwsza.nazwa}` };
  }
  const kit = (br ? kt.bramkarz[0] : kt.pole[0]) ?? kt.pole[0];
  const rez = pierwsza.id !== k.id;
  let sponsor: string | undefined;
  try { sponsor = sponsorzyStroju(s, rez ? pierwsza : k).piers ?? undefined; } catch { sponsor = undefined; }
  const rodzaj: RodzajStroju = rez ? "rezerwy" : br ? "bramkarski" : "meczowy";
  const wyp = z.macierzysty && z.macierzysty !== k.id ? " (wypożyczenie)" : "";
  return { kit, rodzaj, klubStroju: pierwsza, sponsor, herbKlubu: true, klucz: klucz(z.id, k.id, s.sezon, kit, rodzaj, sponsor),
    opis: `${rez ? `strój ${k.nazwa} (jak pierwsza drużyna)` : `strój ${br ? "bramkarski" : "meczowy"} ${k.nazwa}`}${wyp}` };
}

/** Strój sztabu (trener, asystent, kierownik, prezes): ciemna kurtka/polo w barwach klubu, z herbem. Bez klubu — cywilny. */
export function strojSztabu(s: Pick<StanGry, "kluby" | "sezon">, klubId: string | null | undefined, osobaId: string, rola: "trener" | "sztab" | "prezes" = "sztab"): StrojOsoby {
  const k = klubId ? s.kluby[klubId] : undefined;
  if (!k) {
    const [b, d] = CYWILNE[hasz(osobaId) % CYWILNE.length];
    const kit: Kit = { baza: b, dodatek: d, wzor: "jednolity", nazwa: "cywilny" };
    return { kit, rodzaj: "cywilny", klubStroju: null, herbKlubu: false, klucz: klucz(osobaId, null, s.sezon, kit, "cywilny"), opis: "strój cywilny" };
  }
  const p = pierwszaDruzyna(s, k);
  const [k1, k2] = barwyKlubu(p.nazwa);
  // prezes — garnitur (granat/grafit) z akcentem klubowym; trener i sztab — kurtka sztabu: przyciemniony kolor klubu
  const ciemny = (hex: string) => { const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16) || 0; return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 < 90; };
  const baza = rola === "prezes" ? "#22283a" : ciemny(k1) ? k1 : ciemny(k2) ? k2 : odcien(k1, -0.42);
  const dodatek = rola === "prezes" ? k1 : baza === k1 ? k2 : k1;
  const kit: Kit = { baza, dodatek, wzor: rola === "prezes" ? "jednolity" : "rekaw", nazwa: "sztab" };
  return { kit, rodzaj: "sztab", klubStroju: p, herbKlubu: rola !== "prezes", klucz: klucz(osobaId, p.id, s.sezon, kit, "sztab"), opis: `strój sztabu ${p.nazwa}` };
}

/** Uri herbu z kluczem pamięci: fragment „#…” (ignorowany przy wczytywaniu obrazu) wiąże teksturę portretu z klubem i sezonem —
 *  po transferze, zmianie herbu albo nowym sezonie pamięć obrazów/tekstur 3D nie zwraca starego portretu. */
export function herbZKluczem(uri: string | null | undefined, st: Pick<StrojOsoby, "klubStroju">, sezon?: number): string | null {
  if (!uri) return null;
  const baza = uri.replace(/#p\d+\.[^#]*$/, "");
  if (baza.includes("#")) return baza; // surowy SVG z „#” w kolorach — fragmentu nie dokładamy
  return `${baza}#p${WERSJA_STROJU_PORTRETU}.${st.klubStroju?.id ?? "x"}.${sezon ?? ""}`;
}
