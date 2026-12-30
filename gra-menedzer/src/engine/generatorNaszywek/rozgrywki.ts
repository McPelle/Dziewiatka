// Rozpoznanie rozgrywek KONKRETNEGO meczu (liga / baraż / STS PP / PP ZPN / Superpuchar / UEFA / reprezentacja / sparing)
// z opisu meczu używanego w grze: MeczLive (poziom + puchar.nazwa), nazwa z terminarza albo opis jawny.
// Szczebel ligi zawsze z ŻYWEGO stanu (klub.poziom w bieżącym sezonie) — po awansie/spadku naszywka zmienia się sama.
import { nazwaLigi } from "../../data/nazwyLigOficjalne";
import type { StanGry } from "../types";
import type { FazaUefa, MeczOpis, PucharUefa, Rozgrywki } from "./typy";
import { kontekstReprezentacji, reprZNazwy } from "./reprezentacje";
import { krajKlubuZagranicznego, LIGI_ZAGRANICZNE } from "./zagraniczne";
import { rolaWSuperpucharzeUefa } from "../superpucharUefa/rola";

/** Nazwa ligi klubu (wewnętrzna) w bieżącym sezonie: liga piramidy, w której klub gra. */
export function ligaKlubuWSezonie(s: Pick<StanGry, "ligi" | "kluby">, klubId: string): { nazwa: string; poziom: number } {
  const k = s.kluby[klubId];
  const poziom = k?.poziom ?? 9;
  const l = s.ligi.find((x) => x.kluby.includes(klubId)) ?? s.ligi[poziom - 1];
  return { nazwa: l?.nazwa ?? "", poziom: l?.poziom ?? poziom };
}

const UEFA_RE: [RegExp, PucharUefa][] = [[/Liga Mistrz|Champions|\bLM\b|\bUCL\b/i, "LM"], [/Liga Europy|Europa League|\bLE\b|\bUEL\b/i, "LE"], [/Liga Konferencji|Conference|\bLK\b|\bUECL\b/i, "LK"]];

/** Faza pucharu UEFA z nazwy rundy (europa.ts: „2. runda eliminacji”, „Runda play-off eliminacji”, „Faza ligowa”, …). */
export function fazaUefaZNazwy(t: string): FazaUefa {
  if (/Superpuchar UEFA|UEFA Super Cup/i.test(t)) return "superpuchar";
  if (/play-?off.*elimin|elimin.*play-?off/i.test(t)) return "playoff";
  if (/elimin|kwalifik|qualif/i.test(t)) return "eliminacje";
  if (/faza ligowa|league phase/i.test(t)) return "ligowa";
  if (/^\s*fina[łl]|— fina[łl]|\bfina[łl]\b(?!u)/i.test(t) && !/1\/|ćwierć|pół/i.test(t)) return "final";
  return "pucharowa";
}

const ROK = (s: Pick<StanGry, "sezon">) => s.sezon;

/** Rozgrywki meczu z perspektywy klubu `klubId`. */
export function rozgrywkiMeczu(s: Pick<StanGry, "ligi" | "kluby" | "sezon">, mecz: MeczOpis, klubId: string): Rozgrywki {
  // klub zagraniczny (kluby europejskie: „euro:ENG-…”): jego liga krajowa, nie polska piramida (dawniej s.ligi[8] — klasa C)
  const zagr = krajKlubuZagranicznego(klubId, !!s.kluby[klubId]);
  const liga = zagr ? { nazwa: LIGI_ZAGRANICZNE[zagr]?.nazwa ?? "Liga krajowa", poziom: 1 } : ligaKlubuWSezonie(s, klubId);
  const o = typeof mecz === "string" ? { nazwa: mecz } : mecz ?? {};
  const nazwaP = o.nazwa ?? o.puchar?.nazwa ?? "";
  const poziom = liga.poziom;
  const baza = { poziom, nazwaLigi: liga.nazwa, sezon: ROK(s), ...(zagr ? { krajKlubu: zagr } : {}) };
  const ligowe = (): Rozgrywki => ({ ...baza, rodzaj: "liga", nazwa: zagr ? liga.nazwa : nazwaLigi(liga.nazwa), organizator: zagr ? "klub" : poziom === 1 ? "Ekstraklasa S.A." : poziom <= 4 ? "PZPN" : "ZPN" });
  // 2.2.0: mecz juniorów na żywo (karieraZawodnika/mecz.ts → m.juniorzy) — znak rozgrywek JUNIORSKICH, nie ligi seniorów klubu: Centralna
  // Liga Juniorów — PZPN, ligi i puchary niższe — wojewódzki ZPN klubu (te same podziały co ligaJuniorow.organizatorLigiJun; CLJ nie ma własnego pliku znaku)
  const jun = (o as { juniorzy?: { liga: string; puchar?: string } }).juniorzy;
  if (jun && !zagr) { const clj = !jun.puchar && /^Centralna Liga Juniorów/.test(jun.liga);
    return jun.puchar ? { ...baza, rodzaj: "pucharZPN", poziom: 6, nazwaLigi: jun.liga, nazwa: jun.puchar, organizator: "ZPN" } : { ...baza, rodzaj: "liga", poziom: clj ? 5 : 6, nazwaLigi: jun.liga, nazwa: jun.liga, organizator: clj ? "PZPN" : "ZPN" }; }
  // świat meczu reprezentacji („Obejrzyj” w 3D): kluby podmienione na kadry — rozgrywki z kontekstu (bez zmian w Mecz3D)
  const kr = kontekstReprezentacji(s);
  if (kr && !o.rodzaj) {
    const z = nazwaP ? reprZNazwy(nazwaP) : null;
    return { ...baza, rodzaj: "reprezentacja", repr: kr.repr === "ligaNarodow" && z === "ligaNarodowFinaly" ? z : kr.repr, kraj: kr.kraje[klubId], kat: kr.kat, rok: kr.rok, skrot: kr.skrot, konf: kr.konf, nazwa: nazwaP || kr.nazwa || "Mecz reprezentacji", organizator: /^(turniejMS|msU)/.test(kr.repr) ? "FIFA" : "UEFA" };
  }
  // opis jawny
  if (o.rodzaj) {
    if (o.rodzaj === "liga" || o.rodzaj === "baraz") return { ...ligowe(), rodzaj: o.rodzaj };
    if (o.rodzaj === "uefa") { const u = o.uefa ?? "LM"; return { ...baza, rodzaj: "uefa", uefa: u, fazaUefa: o.fazaUefa ?? fazaUefaZNazwy(nazwaP), nazwa: nazwaP || { LM: "Liga Mistrzów UEFA", LE: "Liga Europy UEFA", LK: "Liga Konferencji UEFA" }[u], organizator: "UEFA" }; }
    if (o.rodzaj === "reprezentacja") { const repr = o.repr ?? reprZNazwy(nazwaP) ?? "towarzyski"; return { ...baza, rodzaj: "reprezentacja", repr, kraj: o.kraj, kat: o.kat, rok: o.rok, skrot: o.skrot, konf: o.konf, nazwa: nazwaP || "Mecz reprezentacji", organizator: /^(turniejMS|msU)/.test(repr) ? "FIFA" : "UEFA" }; }
    return { ...baza, rodzaj: o.rodzaj, nazwa: nazwaP || o.rodzaj, cwiercfinalPlus: o.cwiercfinalPlus, organizator: o.rodzaj === "pucharPolski" || o.rodzaj === "superpuchar" ? "PZPN" : o.rodzaj === "sparing" ? "klub" : "ZPN" };
  }
  if (!nazwaP) return ligowe();
  if (/sparing|towarzysk|szybki mecz/i.test(nazwaP)) return { ...baza, rodzaj: "sparing", nazwa: nazwaP, organizator: "klub" };
  for (const [re, u] of UEFA_RE) if (re.test(nazwaP)) return { ...baza, rodzaj: "uefa", uefa: u, fazaUefa: o.fazaUefa ?? fazaUefaZNazwy(nazwaP), nazwa: nazwaP, organizator: "UEFA" };
  if (/reprezentac|Liga Narodów|eliminacje (ME|MŚ|Mistrzostw)|Mistrzostwa (Europy|Świata)|\bEURO \d{4,}/i.test(nazwaP)) { const repr = reprZNazwy(nazwaP) ?? "towarzyski"; return { ...baza, rodzaj: "reprezentacja", repr, kraj: o.kraj, kat: o.kat, nazwa: nazwaP, organizator: /^(turniejMS|msU)/.test(repr) ? "FIFA" : "UEFA" }; }
  // paczka P3: Superpuchar UEFA (przed krajowym — „Superpuchar” bez „UEFA” to STS Superpuchar Polski albo regionalny ZPN)
  if (/Superpuchar UEFA|UEFA Super Cup/i.test(nazwaP)) return { ...baza, rodzaj: "uefa", uefa: rolaWSuperpucharzeUefa(s, klubId) ?? "LM", fazaUefa: "superpuchar", nazwa: "Superpuchar UEFA", organizator: "UEFA" };
  if (/Superpuchar/i.test(nazwaP)) return { ...baza, rodzaj: /Superpuchar Polski/i.test(nazwaP) ? "superpuchar" : "superpucharZPN", nazwa: nazwaP, organizator: /Superpuchar Polski/i.test(nazwaP) ? "PZPN" : "ZPN" };
  const cw = /ćwierćfina|1\/4|półfina|1\/2|fina[łl]/i.test(nazwaP);
  if (/STS Puchar|Puchar Polski/i.test(nazwaP) && !/\(ZPN\)|ZPN|wojewódzk|podokręg|okręgow/i.test(nazwaP)) return { ...baza, rodzaj: "pucharPolski", nazwa: nazwaP, cwiercfinalPlus: cw, organizator: "PZPN" };
  if (/Puchar/i.test(nazwaP)) return { ...baza, rodzaj: "pucharZPN", nazwa: nazwaP, cwiercfinalPlus: cw, organizator: "ZPN" };
  if (/Baraż/i.test(nazwaP)) return { ...ligowe(), rodzaj: "baraz", nazwa: `${nazwaLigi(liga.nazwa)} — ${nazwaP}` };
  return ligowe();
}
