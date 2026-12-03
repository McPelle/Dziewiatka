// Stroje meczu kadry dla sceny 3D (Mecz3D): komplety zapisane w meczu (MeczR.stroje — kompletNaMecz, kontrast z rywalem)
// → format StrojeMeczu generatora strojów 3D. Polska: komplety 2026 (herb, bez reklam); rywal: komplet z modułu rywali
// (rejestrujStrojeRywali) albo barwy flagi. Sędzia i kolizje — z bazowego doboru sceny.
import { KOMPLETY_2026, kompletyBramkarzy, strojeRywala, type KompletR, type MeczR, type StrojRywala } from "../../engine/generatorReprezentacji";
import type { Kit, StrojeMeczu, Wzor } from "../strojeDane";

const wz = (w?: string): Wzor => (w === "pasy" || w === "rekaw" ? w : "jednolity");
const zKompletu = (k: KompletR): Kit => ({ nazwa: k.nazwa, baza: k.baza, dodatek: k.dodatek, wzor: wz(k.wzor), spodenki: k.spodenki, getry: k.getry, kolnierz: k.kolnierz.includes("serek") ? "v" : "okragly" });
const zRywala = (r: StrojRywala, nazwa: string): Kit => ({ nazwa, baza: r.baza, dodatek: r.dodatek ?? r.spodenki, wzor: wz(r.wzor), spodenki: r.spodenki, getry: r.getry ?? r.baza });

/** Podmienia stroje sceny na komplety meczu kadry. Bez `m.stroje` — zwraca bazę bez zmian. */
export function strojeMeczuKadry(m: MeczR, baza: StrojeMeczu): StrojeMeczu {
  if (!m.stroje) return baza;
  const pl = KOMPLETY_2026.find((k) => k.id === m.stroje!.pl), gk = KOMPLETY_2026.find((k) => k.id === m.stroje!.gk);
  if (!pl || !gk) return baza;
  const rywal = m.dom === "Polska" ? m.gosc : m.dom;
  const sr = strojeRywala(rywal, m.kat);
  const ich = (m.stroje.rywal === "wyjazdowy" ? sr.wyj : m.stroje.rywal === "trzeci" ? sr.trzeci : sr.dom) ?? sr.dom;
  // bramkarz rywala: z modułu rywali (najbardziej różny od obu kompletów z pola) albo zapasowy bramkarski komplet kadry
  const brR = sr.bramkarze?.[0] ? zRywala(sr.bramkarze[0], `${rywal} — bramkarz`) : zKompletu(kompletyBramkarzy(m.kat).find((k) => k.id !== gk.id) ?? gk);
  const polska = { pole: zKompletu(pl), br: zKompletu(gk) }, oni = { pole: zRywala(ich, rywal), br: brR };
  return { ...baza, dom: m.dom === "Polska" ? polska : oni, gosc: m.dom === "Polska" ? oni : polska, kolizja: false };
}
