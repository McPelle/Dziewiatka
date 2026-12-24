// 2.1.20 (sesja 3) — kadry drużyn hali i plaży z PRAWDZIWYCH osób świata gry (poziom „podstawowy”): ta sama osoba w 11 × 11 i w hali
// (DNA → twarz, głos, charakter; imię i nazwisko na plecach). Kolejność: osoby świata grające w tej drużynie (udział w dyscyplinie),
// potem pełnoletni zawodnicy klubów z miasta drużyny, potem z województwa (futsal i plaża w Polsce to przede wszystkim zawodnicy
// amatorskich i półzawodowych klubów z regionu — MODEL doboru). Każda osoba gra w lidze tylko w jednej drużynie, numery w drużynie się
// nie powtarzają (Futsal Ekstraklasa art. 32.2: stałe numery 1–99), bramkarz pierwszy. Deterministycznie (hasz), bez losowania świata.
// Juniorzy poniżej 18 lat nie trafiają do kadr (zasada gry: bez twarzy juniorów).
import type { StanGry } from "../types";
import type { Dyscyplina, LigaFP } from "./typy";
import { odczytFP } from "./stan";
import { piatkaAuto } from "./asystentFP";
import { wojKlubu } from "../regiony";
import { GRUPY_I_LIGI, GRUPY_II_LIGI, normWoj, regionLigi } from "./piramida";

/** 2.1.20 (rynek FP bez duplikatów): każdy pełnoletni zawodnik klubu 11 × 11 ma JEDNĄ ligę preferowaną w danej dyscyplinie, więc w sezonie gra
 *  w jednej drużynie tej dyscypliny (VII/104 art. 4). Futsal: kluby regionalne wg szczebla (IV liga → I liga futsalu, V → II liga, niżej → III liga
 *  ZPN) i województwa (grupa ligi); kluby szczebla centralnego (Ekstraklasa–III liga, bez pełnej piramidy regionu) — hasz osoby rozdziela je
 *  między FE i ligi swojego województwa. Plaża: niższe kluby → 1 Liga, centralne — hasz (co trzeci do Ekstraklasy). MODEL doboru. */
function ligaPreferowana(s: StanGry, id: string, d: Dyscyplina): string | undefined {
  const z = s.zawodnicy[id]; const k = z?.klubId ? s.kluby[z.klubId] : undefined; if (!k) return undefined;
  const p = k.poziom ?? 9, w = normWoj(wojKlubu(k) ?? k.woj), h = h32(`pref|${d}|${id}`);
  if (d === "plaza") return p >= 7 || h % 3 ? `pI|${normWoj("PL")}` : `pEkstra|${normWoj("PL")}`;
  const lvl = p >= 5 ? Math.min(4, p - 3) : 1 + (h % 4); const kod = ["fEkstra", "fI", "fII", "fZPN"][lvl - 1];
  return `${kod}|${normWoj(regionLigi(kod, lvl, w).id)}`;
}

const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const CACHE = new WeakMap<object, Map<string, { sig: string; k: string[][] }>>();
const SCHEMAT_FP = ["fEkstra", "fI", "fII", "fZPN", "pEkstra", "pI"];
/** Rozmiar kadry meczowej (protokół: 5 na boisku + rezerwowi — przepisyMeczu.PROTOKOL; tu 5 + 7). */
export const KADRA_FP = 12;

/** Kadry wszystkich drużyn ligi `L` (indeks drużyny → id zawodników, [0] = bramkarz). */
export function kadryLigiFP(s: StanGry, L: LigaFP): string[][] {
  let m = CACHE.get(s.zawodnicy); if (!m) { m = new Map(); CACHE.set(s.zawodnicy, m); }
  const d = L.dysc as Dyscyplina; const uzyte = new Set<string>();
  const osoby = Object.entries(odczytFP(s)?.osoby ?? {}) as [string, { udzial?: Partial<Record<Dyscyplina, { druzyna?: string; ligaKey?: string }>> }][];
  // 2.1.23 (d, sonda 10 sezonów): pamięć kadr ważna, dopóki nie zmienią się udziały osób w dyscyplinie (dołączenie, przejście, koniec) —
  // wcześniej kadra policzona przed dołączeniem osoby zostawała bez niej do końca sesji, a osoba mogła stać też w kadrze innej ligi
  const sig = osoby.flatMap(([id, o]) => (o.udzial?.[d]?.druzyna ? [`${id}:${o.udzial[d]!.ligaKey ?? ""}:${o.udzial[d]!.druzyna}`] : [])).join(",");
  // … i dopóki wszystkie osoby kadry są w świecie (sonda: kadra z pamięci z osobą usuniętą ze świata po przełomie sezonu)
  const kl = `${L.key}|${L.sezon ?? s.sezon}`; const jest = m.get(kl); if (jest && jest.sig === sig && jest.k.every((k) => k.every((id) => !!s.zawodnicy[id]))) return jest.k;
  const wojMiasta = new Map<string, string | undefined>(); for (const k of Object.values(s.kluby)) if (k.miasto && !wojMiasta.has(k.miasto)) wojMiasta.set(k.miasto, k.woj);
  const doroslyZ = (k: { zawodnicy: string[] }) => k.zawodnicy.filter((id) => { const z = s.zawodnicy[id]; return z && (z.wiek ?? 0) >= 18 && !uzyte.has(id); });
  const mojaPref = `${L.kod}|${normWoj(L.key.split("|")[2] ?? "")}`;
  // ligi piramidy — pula z ligi preferowanej; turnieje spoza piramidy (amatorskie, letnie) — jak dawniej, bez podziału; III liga ZPN bez
  // województwa (klucz „PL”, starsze zapisy) — każdy zawodnik z ligą preferowaną w III lidze ZPN
  const wSchemacie = ["fEkstra", "fI", "fII", "fZPN", "pEkstra", "pI"].includes(L.kod), zpnPL = L.kod === "fZPN" && mojaPref === `fZPN|${normWoj("PL")}`;
  const pasuje = (id: string) => { if (!wSchemacie) return true; const p = ligaPreferowana(s, id, d); return p === mojaPref || (zpnPL && !!p?.startsWith("fZPN|")); };
  // 2.1.23 (d): udział w tej lidze — po kluczu ligi udziału (sonda 10 sezonów: ta sama nazwa drużyny w Ekstraklasie i 1 Lidze plażowej dawała
  // osobę w kadrach obu lig); udziały bez klucza (stare zapisy) — po nazwie drużyny jak dawniej
  const wTej = (u?: { druzyna?: string; ligaKey?: string }) => !!u?.druzyna && (u.ligaKey ? u.ligaKey === L.key : L.druzyny.some((x) => x.nazwa === u.druzyna));
  const zajeci = new Set(osoby.filter(([, o]) => !!o.udzial?.[d]?.druzyna && !wTej(o.udzial[d])).map(([id]) => id));
  // 2.1.23 (d): ligi piramidy tej dyscypliny i sezonu istniejące naraz (stanFP.ligi) — osoby z ich policzonych kadr są zajęte (uzupełnienia
  // z innych pul — I/II liga z III ligi ZPN, ZPN „PL”, rezerwa niżej — nie dają już tej samej osoby w dwóch ligach), a ich ligi preferowane
  // są w rezerwie ostatniej kolejności (najpierw osoby, których liga preferowana w świecie nie powstała)
  const istnieja = new Set<string>();
  if (wSchemacie) for (const L2 of Object.values(odczytFP(s)?.ligi ?? {})) {
    if (L2.key === L.key || L2.dysc !== d || (L2.sezon ?? s.sezon) !== (L.sezon ?? s.sezon) || !SCHEMAT_FP.includes(L2.kod)) continue;
    istnieja.add(`${L2.kod}|${normWoj(L2.key.split("|")[2] ?? "")}`);
    const c = m.get(`${L2.key}|${L2.sezon ?? s.sezon}`); if (c && c.sig === sig) for (const k of c.k) for (const id of k) zajeci.add(id);
  }
  const kk = `${L.kod}|${L.key.split("|")[2] ?? ""}`; // klucz kolejności bez sezonu: ci sami zawodnicy zostają w drużynie, dopóki są w puli (przedłużenia)
  const out = L.druzyny.map((dr, i) => {
    const kadra: string[] = []; const numery = new Set<number>();
    const dodaj = (id: string) => { const z = s.zawodnicy[id]; if (!z || uzyte.has(id) || kadra.length >= KADRA_FP) return; const nr = z.numer ?? 0; if (nr && numery.has(nr)) return; uzyte.add(id); kadra.push(id); if (nr) numery.add(nr); };
    for (const [id, o] of osoby) if (o.udzial?.[d]?.druzyna === dr.nazwa && wTej(o.udzial[d]) && (s.zawodnicy[id]?.wiek ?? 0) >= 18) dodaj(id);
    const woj = wojMiasta.get(dr.miasto);
    for (const krok of [(k: { miasto: string }) => k.miasto === dr.miasto, (k: { woj?: string }) => !!woj && k.woj === woj, () => true]) {
      if (kadra.length >= KADRA_FP) break;
      const kand = Object.values(s.kluby).filter((k) => krok(k as never)).flatMap(doroslyZ).filter((id) => !zajeci.has(id) && pasuje(id))
        .sort((a, b) => h32(`${kk}|${dr.nazwa}|${a}`) - h32(`${kk}|${dr.nazwa}|${b}`));
      const br = kand.find((id) => s.zawodnicy[id].poz === "BR"); if (br && !kadra.some((x) => s.zawodnicy[x].poz === "BR")) dodaj(br);
      for (const id of kand) { if (kadra.length >= KADRA_FP) break; if (s.zawodnicy[id].poz !== "BR") dodaj(id); }
    }
    // pula wyczerpana (grupa regionu bez pełnej piramidy w świecie gry): uzupełnienie zawodnikami, których ligą preferowaną jest III liga ZPN
    // województw tej grupy — tam drużyny powstają tylko z udziałem osób, więc kolizja jest rzadka (MODEL)
    const bezBR = () => !kadra.some((x) => s.zawodnicy[x].poz === "BR");
    if ((kadra.length < KADRA_FP || bezBR()) && (L.kod === "fI" || L.kod === "fII")) {
      const zpn = new Set((regionLigi(L.kod, L.poziom, L.key.split("|")[2]).woj ?? []).map((w) => `fZPN|${normWoj(w)}`));
      const g = L.kod === "fI" ? GRUPY_I_LIGI.find((x) => x.id === L.key.split("|")[2]) : GRUPY_II_LIGI.find((x) => x.id === L.key.split("|")[2]); for (const w of g?.woj ?? []) zpn.add(`fZPN|${normWoj(w)}`);
      const kand = Object.values(s.kluby).flatMap(doroslyZ).filter((id) => !zajeci.has(id) && zpn.has(ligaPreferowana(s, id, d) ?? "")).sort((a, b) => h32(`${kk}|${dr.nazwa}|${a}`) - h32(`${kk}|${dr.nazwa}|${b}`));
      const br = kand.find((id) => s.zawodnicy[id].poz === "BR"); if (br && bezBR()) { if (kadra.length >= KADRA_FP) { const x = kadra.pop()!; uzyte.delete(x); numery.delete(s.zawodnicy[x].numer ?? 0); } dodaj(br); }
      for (const id of kand) { if (kadra.length >= KADRA_FP) break; if (s.zawodnicy[id].poz !== "BR") dodaj(id); }
    }
    // 2.1.23 (d): pula nadal wyczerpana (III liga ZPN województwa, w którym świat gry ma pojedyncze kluby — sonda 10 sezonów: drużyny z 0–3
    // osobami, bez bramkarza) — rezerwa: pełnoletni zawodnicy klubów regionu ligi, potem całego świata; najpierw ci, których liga
    // preferowana w tym sezonie nie istnieje. MODEL doboru (świat gry nie ma pełnej piramidy klubów każdego województwa).
    if (wSchemacie && (kadra.length < KADRA_FP || bezBR())) {
      const rg = regionLigi(L.kod, L.poziom, L.key.split("|")[2]); const wr = new Set((rg.woj ?? [rg.id]).map((w) => normWoj(w))); const cala = wr.has(normWoj("PL"));
      const kand = Object.values(s.kluby).flatMap((k) => { const r = cala || wr.has(normWoj(wojKlubu(k) ?? k.woj)) ? 0 : 1; return doroslyZ(k).map((id) => ({ id, r })); })
        .filter((x) => !zajeci.has(x.id)).map((x) => ({ ...x, p: istnieja.has(ligaPreferowana(s, x.id, d) ?? "") ? 1 : 0, h: h32(`${kk}|${dr.nazwa}|rez|${x.id}`) }))
        .sort((a, b) => a.p - b.p || a.r - b.r || a.h - b.h).map((x) => x.id);
      // bramkarz z numerem wolnym w drużynie (dodaj pomija powtórzony numer — wcześniej pełna kadra traciła osobę i zostawała bez bramkarza)
      if (bezBR()) { if (kadra.length >= KADRA_FP) { const x = kadra.pop()!; uzyte.delete(x); numery.delete(s.zawodnicy[x].numer ?? 0); }
        for (const id of kand) { if (!bezBR()) break; if (s.zawodnicy[id].poz === "BR") dodaj(id); } }
      for (const id of kand) { if (kadra.length >= KADRA_FP) break; if (s.zawodnicy[id].poz !== "BR") dodaj(id); }
    }
    const b = kadra.findIndex((x) => s.zawodnicy[x].poz === "BR"); if (b > 0) kadra.unshift(...kadra.splice(b, 1));
    return kadra;
  });
  m.set(kl, { sig, k: out }); return out;
}

/** Piątka meczowa drużyny (bramkarz + 4) i ławka — z kadry ligi. */
export function skladMeczowyFP(s: StanGry, L: LigaFP, i: number): { piatka: string[]; lawka: string[] } {
  const k = kadryLigiFP(s, L)[i] ?? []; return piatkaAuto(s, k, L.dysc as Dyscyplina); // 2.1.20: asystent AUTO (asystentFP) — najlepsza piątka, gracz i AI tak samo
}
