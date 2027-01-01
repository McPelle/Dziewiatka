// Stroje meczu kadry dla sceny 3D (Mecz3D): komplety zapisane w meczu (MeczR.stroje — kompletNaMecz, kontrast z rywalem)
// → format StrojeMeczu generatora strojów 3D. Polska: komplety 2026 (herb, bez reklam); rywal: komplet z modułu rywali
// (rejestrujStrojeRywali) albo barwy flagi. Sędzia i kolizje — z bazowego doboru sceny.
import { KOMPLETY_2026, strojeRywala, type KompletR, type MeczR, type StrojRywala } from "../../engine/generatorReprezentacji";
import { zlewaSie, type Kit, type StrojeMeczu, type Wzor } from "../strojeDane";
import { zKompletemSedziow } from "../three/strojSedziego3d";
import { kolnierzeKadry } from "../../engine/generatorKolnierzy/kadry";
import { bramkarzeZ, bramkarzMeczuZ, paraBramkarzyZ } from "./strojeReprezentacji";
import type { KompletGry } from "../../engine/klubyEuropejskieRealne";

const wz = (w?: string): Wzor => (w === "pasy" || w === "rekaw" ? w : "jednolity");
// kołnierze (#1155): unikalne w świecie, z generatora kołnierzy (Polska — krój z opisu kompletu 2026, rywal — z jego kompletów)
const kolnierzPolski = (k: KompletR, kat: string) => kolnierzeKadry("Polska", kat, KOMPLETY_2026)[Math.max(0, KOMPLETY_2026.indexOf(k))];
const zKompletu = (k: KompletR, kat = "A"): Kit => ({ nazwa: k.nazwa, baza: k.baza, dodatek: k.dodatek, wzor: wz(k.wzor), spodenki: k.spodenki, getry: k.getry, kolnierz: kolnierzPolski(k, kat) });
const zRywala = (r: StrojRywala, nazwa: string, kolnierz?: string): Kit => ({ nazwa, baza: r.baza, dodatek: r.dodatek ?? r.spodenki, wzor: wz(r.wzor), spodenki: r.spodenki, getry: r.getry ?? r.baza, ...(kolnierz ? { kolnierz } : {}) });
/** Kołnierze kompletów rywala: [dom, wyj, trzeci, bramkarze…]. */
function kolnierzeRywala(kraj: string, kat: string, sr: { dom: StrojRywala; wyj?: StrojRywala; trzeci?: StrojRywala; bramkarze?: StrojRywala[] }) {
  const lista = [{ rola: "dom", ...sr.dom }, ...(sr.wyj ? [{ rola: "wyj", ...sr.wyj }] : []), ...(sr.trzeci ? [{ rola: "trzeci", ...sr.trzeci }] : []), ...(sr.bramkarze ?? []).map((b) => ({ rola: "br", ...b }))];
  const kody = kolnierzeKadry(kraj, kat, lista);
  return (x: StrojRywala | undefined) => { const i = lista.findIndex((l) => l.baza === x?.baza && l.spodenki === x?.spodenki); return i >= 0 ? kody[i] : undefined; };
}

/** Podmienia stroje sceny na komplety meczu kadry. Bez `m.stroje` — zwraca bazę bez zmian. */
export function strojeMeczuKadry(m: MeczR, baza: StrojeMeczu): StrojeMeczu {
  if (!m.stroje) return baza;
  const pl = KOMPLETY_2026.find((k) => k.id === m.stroje!.pl), gk = KOMPLETY_2026.find((k) => k.id === m.stroje!.gk);
  if (!pl || !gk) return baza;
  const rywal = m.dom === "Polska" ? m.gosc : m.dom;
  const sr = strojeRywala(rywal, m.kat);
  const ich = (m.stroje.rywal === "wyjazdowy" ? sr.wyj : m.stroje.rywal === "trzeci" ? sr.trzeci : sr.dom) ?? sr.dom;
  // bramkarz rywala: z modułu rywali (najbardziej różny od obu kompletów z pola) albo zapasowy bramkarski komplet kadry
  const kolR = kolnierzeRywala(rywal, String(m.kat), sr);
  // KROK 1 „stroje ULTRA”: bramkarz rywala w JEGO kompletach bramkarskich (dawniej — zapasowy komplet bramkarski Polski), dobrany
  // tak, by odróżniał się od obu drużyn i od bramkarza Polski (Prawidło 4); bramkarz Polski — tak samo (zapasowy, gdy żaden nie pasuje)
  const gry = (r: StrojRywala, nazwa: string): KompletGry => ({ nazwa, baza: r.baza, dodatek: r.dodatek ?? r.spodenki, wzor: wz(r.wzor), spodenki: r.spodenki, getry: r.getry ?? r.baza, zrodlo: "realny" });
  const poleR = [gry(sr.dom, "Domowy"), ...(sr.wyj ? [gry(sr.wyj, "Wyjazdowy")] : []), ...(sr.trzeci ? [gry(sr.trzeci, "Trzeci")] : [])];
  const plG = gry({ baza: pl.baza, dodatek: pl.dodatek, wzor: pl.wzor, spodenki: pl.spodenki, getry: pl.getry }, pl.nazwa), ichG = gry(ich, rywal);
  const gkPl = KOMPLETY_2026.filter((k) => k.bramkarz);
  const listaR = sr.bramkarze?.length ? sr.bramkarze.map((b, i) => gry(b, `${rywal} — bramkarz ${i + 1}`)) : bramkarzeZ(rywal, poleR, String(m.kat));
  const listaPl = [gk, ...gkPl.filter((k) => k !== gk)].map((k) => ({ ...gry({ baza: k.baza, dodatek: k.dodatek, wzor: k.wzor, spodenki: k.spodenki, getry: k.getry }, k.nazwa), id: k.id }));
  const para = paraBramkarzyZ(listaPl, listaR, [plG, ichG]), gkWybor = para?.[0] ?? bramkarzMeczuZ(listaPl, [plG, ichG], [], "Polska"), brRG = para?.[1] ?? bramkarzMeczuZ(listaR, [plG, ichG], [gkWybor], rywal);
  const gkK = KOMPLETY_2026.find((k) => k.id === (gkWybor as { id?: string }).id);
  const brPl: Kit = gkK ? zKompletu(gkK, String(m.kat)) : { ...zKompletu(gk, String(m.kat)), baza: gkWybor.baza, dodatek: gkWybor.dodatek, wzor: "rekaw", spodenki: gkWybor.spodenki, getry: gkWybor.getry, nazwa: gkWybor.nazwa, bezZrodla: true };
  const brR: Kit = { nazwa: `${rywal} — bramkarz`, baza: brRG.baza, dodatek: brRG.dodatek, wzor: wz(brRG.wzor), spodenki: brRG.spodenki, getry: brRG.getry, ...(brRG.kolnierz ? { kolnierz: brRG.kolnierz } : kolR(sr.bramkarze?.[0]) ? { kolnierz: kolR(sr.bramkarze?.[0]) } : {}), ...(brRG.zrodlo === "generowany" ? { bezZrodla: true as const } : {}) };
  const polska = { pole: zKompletu(pl, String(m.kat)), br: brPl }, oni = { pole: zRywala(ich, rywal, kolR(ich)), br: brR };
  const wynik: StrojeMeczu = { ...baza, dom: m.dom === "Polska" ? polska : oni, gosc: m.dom === "Polska" ? oni : polska, kolizja: false };
  // sędziowie: komplet wybrany dla bazowych strojów sceny mógł zlewać się z kompletami kadr — wtedy komplet FIFA dobrany do
  // strojów meczu kadry razem z bramkarzami (Prawidło 4: bramkarz odmienny od drużyn i sędziów)
  return [wynik.dom.pole, wynik.gosc.pole, wynik.dom.br, wynik.gosc.br].some((x) => zlewaSie(wynik.sedzia, x)) ? zKompletemSedziow(wynik, "", 1, undefined, true) : wynik;
}
