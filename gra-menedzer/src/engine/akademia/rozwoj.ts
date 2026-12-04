// Wpływ akademii na rozwój juniorów: certyfikat i zaplecze, legendarny trener, morale, szkoła (sesja, matura, SMS),
// dojazdy/internat, rodzice, kontuzje wzrostowe — oraz trening wg etapu szkolenia PZPN (API agenta treningu:
// generatorTreningu/szkoleniePzpn.etapPzpn) i HAK dla agenta sztabu (zarejestrujWplywSztabuAkademii).
import { etapPzpn } from "../generatorTreningu/szkoleniePzpn";
import { rozwinUmiejetnosc } from "../umiejetnosci";
import type { StanGry, Zawodnik } from "../types";
import { GWIAZDKI_CERT } from "./realia";
import { legendaAkademii } from "./stan";
import type { StanAkademii } from "./typy";
import { rodzinaJuniora, szkolaJuniora } from "./zawodnik";
import { imieINazwisko } from "../odmiana";

/** Hak dla agenta sztabu: funkcja zwracająca mnożnik rozwoju juniora (≈0,85–1,2) z jakości sztabu akademii
 *  (np. trener przygotowania motorycznego młodzieży, psycholog, analityk akademii). Rejestracja raz, przy imporcie modułu sztabu. */
export type WplywSztabuAkademii = (s: StanGry, z: Zawodnik) => number;
const _haki: WplywSztabuAkademii[] = [];
export function zarejestrujWplywSztabuAkademii(f: WplywSztabuAkademii): void { if (!_haki.includes(f)) _haki.push(f); }

export interface SkladnikRozwoju { nazwa: string; wplyw: number }

/** Składniki mnożnika rozwoju juniora (do UI karty wychowanka i do rozwojJuniorow). */
export function skladnikiRozwoju(s: StanGry, z: Zawodnik, st: StanAkademii | undefined, miesiac: number): SkladnikRozwoju[] {
  const out: SkladnikRozwoju[] = [];
  if (!st) return out;
  const g = GWIAZDKI_CERT[st.cert.poziom];
  if (g) out.push({ nazwa: `certyfikat PZPN (${"★".repeat(g)})`, wplyw: g * 0.02 });
  const leg = legendaAkademii(st);
  if (leg && z.wiek <= 16) out.push({ nazwa: `trener ${imieINazwisko(leg)} (szkolił tu pokolenia)`, wplyw: 0.05 });
  const mor = Math.max(-0.05, Math.min(0.05, ((z.morale ?? 60) - 60) / 600));
  if (Math.abs(mor) >= 0.02) out.push({ nazwa: mor > 0 ? "dobre samopoczucie" : "słabe morale", wplyw: Math.round(mor * 100) / 100 });
  const sz = szkolaJuniora(s, z, st);
  if (sz.typ === "sms") out.push({ nazwa: "szkoła mistrzostwa sportowego (plan lekcji pod treningi)", wplyw: 0.04 });
  if (sz.srednia < 3.2 && (miesiac === 1 || miesiac === 6)) out.push({ nazwa: "zaległości w szkole przed końcem semestru", wplyw: -0.05 });
  if (sz.matura && sz.matura.rok === s.sezon + 1 && (miesiac === 4 || miesiac === 5)) out.push({ nazwa: "przygotowania do matury", wplyw: -0.06 });
  const rod = rodzinaJuniora(s, z, st);
  if (rod.wplyw) out.push({ nazwa: `rodzice: ${rod.typ}`, wplyw: rod.wplyw * 0.015 });
  if (rod.km >= 35) out.push(rod.internat ? { nazwa: "internat zamiast codziennych dojazdów", wplyw: 0.02 } : { nazwa: `codzienne dojazdy (${rod.km} km)`, wplyw: -0.05 });
  for (const f of _haki) { const m = f(s, z); if (Number.isFinite(m) && m !== 1) out.push({ nazwa: "sztab akademii", wplyw: Math.max(-0.15, Math.min(0.2, m - 1)) }); }
  return out;
}

/** Mnożnik rozwoju juniora z akademii (0,7–1,3). */
export function mnoznikAkademii(s: StanGry, z: Zawodnik, st: StanAkademii | undefined, miesiac: number): number {
  const wz = st?.wzrostowe?.[z.id]; if (wz && wz[1] > st!.tyg) return 0.35; // kontuzja wzrostowa — tylko rehabilitacja
  const m = 1 + skladnikiRozwoju(s, z, st, miesiac).reduce((a, x) => a + x.wplyw, 0);
  return Math.max(0.7, Math.min(1.3, m));
}

/** Trening wg etapu PZPN: drobny akcent na umiejętnościach priorytetowych kategorii (etapPzpn — agent treningu). */
export function treningEtapu(z: Zawodnik, r: () => number, mn: number): void {
  const e = etapPzpn(z.wiek);
  if (!e?.um.length || z.umiej >= z.potencjal) return;
  const k = e.um[Math.floor(r() * e.um.length) % e.um.length];
  rozwinUmiejetnosc(z, k, 0.05 * mn * (0.6 + r() * 0.8));
}
