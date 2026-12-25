// 2.1.20 (sesja 3) — kadry drużyn hali i plaży z PRAWDZIWYCH osób świata gry (poziom „podstawowy”): ta sama osoba w 11 × 11 i w hali
// (DNA → twarz, głos, charakter; imię i nazwisko na plecach). Kolejność: osoby świata grające w tej drużynie (udział w dyscyplinie),
// potem pełnoletni zawodnicy klubów z miasta drużyny, potem z województwa (futsal i plaża w Polsce to przede wszystkim zawodnicy
// amatorskich i półzawodowych klubów z regionu — MODEL doboru). Każda osoba gra w lidze tylko w jednej drużynie, numery w drużynie się
// nie powtarzają (Futsal Ekstraklasa art. 32.2: stałe numery 1–99), bramkarz pierwszy. Deterministycznie (hasz), bez losowania świata.
// Juniorzy poniżej 18 lat nie trafiają do kadr (zasada gry: bez twarzy juniorów).
import type { StanGry, Zawodnik } from "../types";
import type { Dyscyplina, LigaFP, MeczFP } from "./typy";
import { LIMITY_PROTOKOLU, PROTOKOL, brakMlodziezowcow, kolejnoscKarnych, mlodziezowiec, polacyNaBoisku, sprawdzProtokol, type ZawodnikProtokolu } from "./przepisyMeczu";
import { narodowoscKraju } from "../../data/narodowosci";
import { maObywatelstwoPolskie } from "../lista2Reszta/obywatelstwo";
import { ocenaDyscypliny } from "./kategorieMMP";
import { ROTACJA_FP, naBoiskuAuto, piatkaAuto } from "./asystentFP";
import { odczytFP } from "./stan";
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
/** Sesja 2 (2.1.26, zapis = gra bez przerwy): kadry lig zapisane w lidze (stan gry), nie w pamięci modułu. Dotąd WeakMap kluczowana
 *  obiektem s.zawodnicy: w grze bez przerwy kadra z pierwszego wywołania w sezonie, po wczytaniu — liczona od nowa z bieżącego świata
 *  (wiek, kluby, numery), a od 2.1.26 skład z dnia meczu (MeczFP.sklady) idzie do zapisu → zapis ≠ gra ciągła (4 kariery: własny klub,
 *  2026-11). Kadra ustalana raz na sezon ligi; potem podmieniane tylko osoby, które odeszły ze świata, są niepełnoletnie albo zmieniły
 *  udział w dyscyplinie (zawodnik nie przechodzi między drużynami bez transferu). Pole opcjonalne — stare zapisy: kadra przy pierwszym użyciu. */
export type KadryLigiFP = { sig: string; k: string[][]; /** nazwy drużyn (indeks jak k) — podmiana drużyny w lidze = nowa kadra tej drużyny */ dr: string[] };
const zapisKadr = (L: LigaFP) => L as LigaFP & { kadryFP?: KadryLigiFP };
const SCHEMAT_FP = ["fEkstra", "fI", "fII", "fZPN", "pEkstra", "pI"];
/** Rozmiar kadry meczowej (protokół: 5 na boisku + rezerwowi — przepisyMeczu.PROTOKOL; tu 5 + 7). */
export const KADRA_FP = 12;

/** Kadry wszystkich drużyn ligi `L` (indeks drużyny → id zawodników, [0] = bramkarz). */
export function kadryLigiFP(s: StanGry, L: LigaFP): string[][] {
  const d = L.dysc as Dyscyplina; const uzyte = new Set<string>();
  const osoby = Object.entries(odczytFP(s)?.osoby ?? {}) as [string, { udzial?: Partial<Record<Dyscyplina, { druzyna?: string; ligaKey?: string }>> }][];
  // 2.1.23 (d, sonda 10 sezonów): pamięć kadr ważna, dopóki nie zmienią się udziały osób w dyscyplinie (dołączenie, przejście, koniec) —
  // wcześniej kadra policzona przed dołączeniem osoby zostawała bez niej do końca sesji, a osoba mogła stać też w kadrze innej ligi
  const sig = osoby.flatMap(([id, o]) => (o.udzial?.[d]?.druzyna ? [`${id}:${o.udzial[d]!.ligaKey ?? ""}:${o.udzial[d]!.druzyna}`] : [])).join(",");
  // … i dopóki wszystkie osoby kadry są w świecie (sonda: kadra z pamięci z osobą usuniętą ze świata po przełomie sezonu)
  const jest = zapisKadr(L).kadryFP;
  const tenSam = (i: number) => jest?.dr?.[i] === L.druzyny[i]?.nazwa;
  if (jest && jest.sig === sig && jest.k.length === L.druzyny.length && L.druzyny.every((_, i) => tenSam(i)) && jest.k.every((k) => k.every((id) => !!s.zawodnicy[id]))) return jest.k;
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
    const c = zapisKadr(L2).kadryFP; if (c) for (const k of c.k) for (const id of k) zajeci.add(id); // kadry zapisane innych lig (stan gry — niezależnie od kolejności wywołań)
  }
  const kk = `${L.kod}|${L.key.split("|")[2] ?? ""}`; // klucz kolejności bez sezonu: ci sami zawodnicy zostają w drużynie, dopóki są w puli (przedłużenia)
  // kadra zapisana: zostają ci, którzy są w świecie, pełnoletni, nie zajęci gdzie indziej i (osoba gry) z udziałem w tej drużynie
  const udzialOsoby = new Map(osoby.filter(([, o]) => !!o.udzial?.[d]?.druzyna).map(([id, o]) => [id, o.udzial![d]!]));
  const zostaja = L.druzyny.map((dr, i) => (tenSam(i) ? jest?.k[i] ?? [] : []).filter((id) => { const z = s.zawodnicy[id]; if (!z || (z.wiek ?? 0) < 18 || zajeci.has(id)) return false;
    const u = udzialOsoby.get(id); return !u || (u.druzyna === dr.nazwa && wTej(u)); }));
  for (const k of zostaja) for (const id of k) uzyte.add(id); // zarezerwowani dla swojej drużyny — inne drużyny ich nie dobierają
  const out = L.druzyny.map((dr, i) => {
    const kadra: string[] = []; const numery = new Set<number>(); const moi = new Set(zostaja[i]);
    const dodaj = (id: string) => { const z = s.zawodnicy[id]; if (!z || (uzyte.has(id) && !moi.has(id)) || kadra.includes(id) || kadra.length >= KADRA_FP) return; const nr = z.numer ?? 0; if (nr && numery.has(nr)) return; uzyte.add(id); kadra.push(id); if (nr) numery.add(nr); };
    for (const [id, o] of osoby) if (o.udzial?.[d]?.druzyna === dr.nazwa && wTej(o.udzial[d]) && (s.zawodnicy[id]?.wiek ?? 0) >= 18) dodaj(id);
    for (const id of zostaja[i]) dodaj(id); // kadra zapisana (w jej kolejności)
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
  zapisKadr(L).kadryFP = { sig, k: out, dr: L.druzyny.map((x) => x.nazwa) }; return out;
}

/** Piątka meczowa drużyny (bramkarz + 4) i ławka — z protokołu meczu (2.1.25: limity P124, protokolMeczuFP). */
export function skladMeczowyFP(s: StanGry, L: LigaFP, i: number): { piatka: string[]; lawka: string[] } {
  const p = protokolMeczuFP(s, L, i); return { piatka: p.piatka, lawka: p.lawka }; // 2.1.20: asystent AUTO (asystentFP) — najlepsza piątka, gracz i AI tak samo
}

// ——— 2.1.25: przepisy meczowe (przepisyMeczu.ts, P124 / P135) podłączone do protokołu meczu ———
/** Zawodnik świata w protokole (P124): Polak — obywatelstwo polskie (lista2Reszta/obywatelstwo.maObywatelstwoPolskie); UE — ta sama
 *  reguła co mecz.czyUE w 11 × 11 (kraj z UE/EOG albo obywatelstwo polskie; dane: data/narodowosci). Rok urodzenia z daty (DD.MM.RRRR),
 *  inaczej z wieku. Obywatele Ukrainy liczą się do limitu spoza UE: wyjątek uchwały XI/200 dotyczy piłki 11-osobowej — regulaminy FE
 *  (art. 32.6), II/25 (art. 10 ust. 8) i II/29 (art. 6 ust. 5) go nie powtarzają (MODEL, README). */
export function zawodnikProtokolu(z: Zawodnik): ZawodnikProtokolu {
  const polak = maObywatelstwoPolskie(z); const ur = Number(z.dataUr?.split(".")[2]);
  return { id: z.id, wiek: z.wiek ?? 0, ...(Number.isFinite(ur) && ur > 1900 ? { rokUr: ur } : {}), polak, ue: polak || !z.kraj || (narodowoscKraju(z.kraj)?.ue ?? true), ...(z.poz === "BR" ? { bramkarz: true } : {}) };
}
export interface ProtokolMeczuFP { piatka: string[]; lawka: string[]; /** błędy protokołu po ułożeniu (sprawdzProtokol + plaża: 3 Polaków na boisku) */ bledy: string[];
  /** zawodnicy kadry poza protokołem z powodu przepisu (P124) */ poza: { id: string; powod: string }[]; /** mniej niż 3 zawodników — mecz nie może się rozpocząć (P122/P123/P143) */ brak: boolean }
/** Protokół meczu drużyny `i` (P122, P124, P140): kadra ligi (kadryLigiFP) w kolejności asystenta AUTO (piatkaAuto), potem przepisy
 *  z przepisyMeczu: najwyżej `spozaUE` zawodników spoza UE (LIMITY_PROTOKOLU — nadmiarowi, najsłabsi, poza protokołem), miejsca
 *  w protokole PROTOKOL.max minus brakujący młodzieżowcy (brakMlodziezowcow — z protokołu wypadają najsłabsi nie-młodzieżowcy),
 *  na plaży co najmniej 3 Polaków na boisku (polacyNaBoisku — w piątce i w drugiej czwórce zmian hokejowych asystenta), na koniec
 *  kontrola sprawdzProtokol. Bez losowania (kolejność z oceny i hasza kadr) — ten sam protokół w symulacji, relacji i scenie 3D. */
export function protokolMeczuFP(s: StanGry, L: LigaFP, i: number): ProtokolMeczuFP {
  const d = L.dysc as Dyscyplina; const ctx = { kod: L.kod, sezon: L.sezon }; const lim = LIMITY_PROTOKOLU[L.kod];
  const k0 = piatkaAuto(s, kadryLigiFP(s, L)[i] ?? [], d); const zp = new Map<string, ZawodnikProtokolu>();
  for (const id of [...k0.piatka, ...k0.lawka]) { const z = s.zawodnicy[id]; if (z) zp.set(id, zawodnikProtokolu(z)); }
  const poza: ProtokolMeczuFP["poza"] = []; let lista = [...zp.keys()];
  if (lim) { let n = 0; lista = lista.filter((id) => { if (zp.get(id)!.ue || n++ < lim.spozaUE) return true; poza.push({ id, powod: `limit zawodników spoza UE (${lim.spozaUE})` }); return false; }); }
  const max = PROTOKOL[d].max - brakMlodziezowcow(d, lista.map((id) => zp.get(id)!), ctx);
  while (lista.length > max) { let j = lista.length - 1; while (j > 0 && mlodziezowiec(zp.get(lista[j])!, ctx, d)) j--; if (j <= 0) break;
    poza.push({ id: lista[j], powod: `brak młodzieżowców — ${max} miejsc w protokole` }); lista.splice(j, 1); }
  let { piatka, lawka } = piatkaAuto(s, lista, d); const bledy: string[] = [];
  if (lim?.polakowNaBoisku) {
    const pol = (id: string) => !!zp.get(id)?.polak; const ilu = (b: string[]) => b.filter(pol).length;
    // piątka: obcokrajowiec z pola (od najsłabszego) ustępuje najlepszemu Polakowi z ławki
    for (let j = piatka.length - 1; j >= 1 && ilu(piatka) < lim.polakowNaBoisku; j--) { if (pol(piatka[j])) continue;
      const x = lawka.findIndex((id) => pol(id) && s.zawodnicy[id]?.poz !== "BR"); if (x < 0) break; [piatka[j], lawka[x]] = [lawka[x], piatka[j]]; piatka = [...piatka]; lawka = [...lawka]; }
    // druga czwórka (naBoiskuAuto): Polak z dalszej ławki przed obcokrajowca z pierwszej czwórki ławki
    const blok = () => naBoiskuAuto(s, piatka, lawka, ROTACJA_FP.pierwsza);
    for (let p = 0; p < lawka.length && ilu(blok()) < lim.polakowNaBoisku; p++) { const b = blok(); const obcy = lawka.findIndex((id) => b.includes(id) && !pol(id));
      const pl = lawka.findIndex((id) => !b.includes(id) && pol(id) && s.zawodnicy[id]?.poz !== "BR"); if (obcy < 0 || pl < 0) break; lawka = [...lawka]; [lawka[obcy], lawka[pl]] = [lawka[pl], lawka[obcy]]; }
    // nadal za mało Polaków w drugiej czwórce: Polacy z pola piątki zostają na boisku (naBoiskuAuto przy niepełnej czwórce zostawia pierwszych
    // z piątki), a obcokrajowcy z ławki, przez których rotacja łamałaby przepis, wypadają z protokołu (od najsłabszego)
    if (ilu(blok()) < lim.polakowNaBoisku) { const pole = piatka.slice(1); piatka = [piatka[0], ...pole.filter(pol), ...pole.filter((id) => !pol(id))];
      for (let j = lawka.length - 1; j >= 0 && ilu(blok()) < lim.polakowNaBoisku; j--) { const id = lawka[j]; if (pol(id) || s.zawodnicy[id]?.poz === "BR" || !blok().includes(id)) continue;
        poza.push({ id, powod: `co najmniej ${lim.polakowNaBoisku} Polaków na boisku — poza rotacją` }); lawka = lawka.filter((x) => x !== id); } }
    for (const b of [piatka, blok()]) { const w = polacyNaBoisku(L.kod, b.map((id) => zp.get(id)!).filter(Boolean)); if (!w.ok && b.length) { bledy.push(w.powod!); break; } }
  }
  const w = sprawdzProtokol(d, [...piatka, ...lawka].map((id) => zp.get(id)!).filter(Boolean), ctx);
  return { piatka, lawka, bledy: [...w.bledy, ...bledy], poza, brak: piatka.length + lawka.length < PROTOKOL[d].min };
}

/** Zawodnik wykluczony czerwoną kartką (ten sam wybór co minutaFP — scena 3D: hasz klucza meczu w polu piątki). */
export function wykluczonyFP(L: LigaFP, kol: number, m: MeczFP, kto: 0 | 1, piatka: string[]): string | undefined {
  const pole = piatka.slice(1); return pole.length ? pole[h32(`${L.key}|${kol}|${m.a}|${m.b}|cz`) % pole.length] : undefined;
}
/** P135: kolejność wykonawców serii rzutów karnych meczu (kolejnoscKarnych z przepisyMeczu): uprawnieni — protokół obu drużyn bez
 *  wykluczonego czerwoną kartką (wykluczonyFP); liczba rzutów — dłuższa seria wyniku (`m.karne`), co najmniej 3 (seria plaży w symulacji). */
export function karneMeczuFP(s: StanGry, L: LigaFP, kol: number, m: MeczFP): { a: string[]; b: string[]; uprawnionych: number } | undefined {
  if (!m.karne) return undefined; const d = L.dysc as Dyscyplina;
  const wyk = ([m.a, m.b] as const).map((i, j) => { const p = protokolMeczuFP(s, L, i); const cz = m.czerw?.[j] ? wykluczonyFP(L, kol, m, j as 0 | 1, p.piatka) : undefined;
    return [...p.piatka, ...p.lawka].flatMap((id) => { const z = s.zawodnicy[id]; return z ? [{ id, ocena: ocenaDyscypliny(z, d), ...(z.poz === "BR" ? { bramkarz: true } : {}), ...(id === cz ? { wykluczony: true } : {}) }] : []; }); });
  if (!wyk[0].length || !wyk[1].length) return undefined;
  return kolejnoscKarnych(wyk[0], wyk[1], Math.max(3, m.karne[0], m.karne[1]));
}
