// Stroje meczu kadry dla sceny 3D (Mecz3D): komplety zapisane w meczu (MeczR.stroje — kompletNaMecz, kontrast z rywalem)
// → format StrojeMeczu generatora strojów 3D. Polska: komplety 2026 (herb, bez reklam); rywal: komplet z modułu rywali
// (rejestrujStrojeRywali) albo barwy flagi. Sędzia i kolizje — z bazowego doboru sceny.
import { KOMPLETY_2026, kompletyBramkarzy, strojeRywala, type KompletR, type MeczR, type StrojRywala } from "../../engine/generatorReprezentacji";
import type { Kit, StrojeMeczu, Wzor } from "../strojeDane";
import { kolnierzeKadry } from "../../engine/generatorKolnierzy/kadry";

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
  const brR = sr.bramkarze?.[0] ? zRywala(sr.bramkarze[0], `${rywal} — bramkarz`, kolR(sr.bramkarze[0])) : zKompletu(kompletyBramkarzy(m.kat).find((k) => k.id !== gk.id) ?? gk, String(m.kat));
  const polska = { pole: zKompletu(pl, String(m.kat)), br: zKompletu(gk, String(m.kat)) }, oni = { pole: zRywala(ich, rywal, kolR(ich)), br: brR };
  return { ...baza, dom: m.dom === "Polska" ? polska : oni, gosc: m.dom === "Polska" ? oni : polska, kolizja: false };
}
