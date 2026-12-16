// 18 — Kursy trenerskie PZPN w trakcie kariery (2.0.6 B). NIE duplikuje 2.0.5: drabina licencji, warunki (staż 5 lat
// III ligi → od razu UEFA B, 7 lat Ekstraklasy/I ligi → B+A), czas i koszt kursów pochodzą z engine/koniecKariery
// (`nastepnyKurs`, `stazZawodniczy`, `KURSY_TRENERA`). Tu: czynny zawodnik zapisuje się na kurs, zjazdy weekendowe
// kolidują z meczami (obecność 100%, do 10% do odrobienia — inaczej kurs się wydłuża), egzamin, uprawnienie. Zdobyte
// licencje przechodzą do życia po karierze (`uprawnieniaKariery` → koniecKariery/poKarierze.ts: rozpocznijPoKarierze).
import type { StanGry, Zawodnik } from "../types";
import { potracZPortfela } from "../kontrakty/portfel"; // saldo nigdy poniżej zera (wspólne potrącenie)
import { nastepnyKurs, stazZawodniczy, licencjaTrenera } from "../koniecKariery/sciezki";
import { KURSY_TRENERA, NAZWA_LIC } from "../koniecKariery/zasady";
import type { Uprawnienie } from "../koniecKariery/typy";
import { rozwinUmiejetnosc } from "../umiejetnosci";
import { cl, dataB, decydujeGracz, dzienB, klubZ, logB, losB, odczytB, osobaB, pelne, wSeniorach } from "./stan";
import { tekstB } from "./rozmowy";
import type { OsobaB } from "./typy";

export const WIEK_KURSU = 18; // warunek formalny: świadectwo szkoły średniej (model: od 18 lat)
const PROG_EGZAMINU = 0.88;   // jak w koniecKariery/poKarierze.ts (model)

/** Uprawnienia zdobyte w trakcie kariery (do przeniesienia w życie po karierze). */
export function uprawnieniaKariery(s: StanGry, zid: string): Uprawnienie[] { return [...(odczytB(s)?.osoby[zid]?.uprawnienia ?? [])]; }

/** Kurs dostępny dla czynnego zawodnika (ta sama reguła co po karierze). */
export function kursDostepny(s: StanGry, z: Zawodnik): { kod: keyof typeof KURSY_TRENERA; nazwa: string; powod: string; czekajDo?: number; blokada?: string } | null {
  const o = odczytB(s)?.osoby[z.id];
  if (z.wiek < WIEK_KURSU) return { kod: "C", nazwa: KURSY_TRENERA.C.nazwa, powod: "", blokada: `od ${WIEK_KURSU} lat (świadectwo szkoły średniej)` };
  if (o?.kurs) return { kod: o.kurs.kod.slice(4) as keyof typeof KURSY_TRENERA, nazwa: o.kurs.nazwa, powod: "w toku", blokada: "kurs w toku" };
  const n = nastepnyKurs(o?.uprawnienia ?? [], stazZawodniczy(s, z), s.sezon);
  if (!n) return null;
  return { kod: n.kod, nazwa: KURSY_TRENERA[n.kod].nazwa, powod: n.powod, czekajDo: n.czekajDo, ...(n.czekajDo ? { blokada: `od ${n.czekajDo} r.` } : {}) };
}

export function zapiszNaKursCzynny(s: StanGry, zid: string): string {
  const z = s.zawodnicy[zid]; const o = osobaB(s, zid); const n = kursDostepny(s, z);
  if (!n) return "Masz już najwyższą licencję.";
  if (n.blokada) return `${n.nazwa}: ${n.blokada}.`;
  const K = KURSY_TRENERA[n.kod];
  o.kurs = { kod: `lic-${n.kod}`, nazwa: K.nazwa, startDzien: dzienB(s), dni: K.tygodnie * 7, koszt: K.koszt, sezon: s.sezon, nieob: 0, zjazdy: 0 };
  potracZPortfela(s, zid, K.koszt);
  logB(s, o, 18, "🎓", tekstB(s, "kurs_start", `kurs|${zid}|${s.sezon}|${n.kod}`, { imie: pelne(z), kurs: K.nazwa }), 2);
  return `${K.nazwa}: ${n.powod}. Zjazdy co dwa tygodnie w weekendy, koszt ${K.koszt} zł.`;
}

function decyzjaAI(s: StanGry, z: Zawodnik, o: OsobaB) {
  if (o.kurs || decydujeGracz(s, z.id) || z.wiek < 27 || !s.okres || s.okres.rodzaj !== "lato" || s.okres.dzien !== 3) return;
  const lic = licencjaTrenera(o.uprawnienia);
  const r = losB(s, "kursAI", z.id, s.sezon);
  const p = cl(0.04 + (z.wiek - 27) * 0.025 + (z.cechy?.includes("lider") ? 0.12 : 0) - (lic ? 0.05 : 0), 0, 0.4);
  if (r.szansa(p)) { const n = kursDostepny(s, z); if (n && !n.blokada) zapiszNaKursCzynny(s, z.id); }
}

/** Zjazd w weekend: w sezonie koliduje z meczem — zawodnik (gracz w karierze zawodnika, AI w karierze menedżera) wybiera mecz.
 *  Nieobecność ponad 10% zjazdów — kurs przedłuża się o dwa tygodnie na każdą zaległość. */
export function kursDnia(s: StanGry, z: Zawodnik, o: OsobaB): void {
  decyzjaAI(s, z, o);
  const k = o.kurs; if (!k) return;
  const d = dataB(s); const dz = dzienB(s);
  if (d.getDay() === 6 && Math.floor((dz - k.startDzien) / 7) % 2 === 0 && dz < k.startDzien + k.dni) {
    k.zjazdy++;
    const mecz = !s.okres && wSeniorach(s, z) && (klubZ(s, z)?.poziom ?? 9) <= 8;
    if (mecz) { k.nieob++; logB(s, o, 18, "📋", tekstB(s, "kurs_kolizja", `kursK|${z.id}|${dz}`, { imie: pelne(z) })); }
    else { if (losB(s, "zjazd", z.id, dz).szansa(0.5)) logB(s, o, 18, "📒", tekstB(s, "kurs_zjazd", `kursZ|${z.id}|${dz}`, { imie: pelne(z) })); rozwinUmiejetnosc(z, "przyw", 0.06); rozwinUmiejetnosc(z, "wizja", 0.03); }
    const limit = Math.max(1, Math.floor(k.zjazdy * 0.1));
    if (k.nieob - limit > (k.ext ?? 0)) {
      k.ext = (k.ext ?? 0) + 1; k.dni += 14; logB(s, o, 18, "⏳", `${k.nazwa}: za dużo nieobecności (${k.nieob} z ${k.zjazdy} zjazdów) — odrabianie, kurs dłuższy o dwa tygodnie.`, 2);
    }
  }
  if (dz < k.startDzien + k.dni) return;
  const proba = o.uprawnienia.filter((u) => u.kod === `nzal-${k.kod}`).length;
  const zdal = losB(s, "egz", z.id, k.kod, k.sezon, proba).f() < PROG_EGZAMINU || proba >= 2;
  o.kurs = undefined;
  if (!zdal) { o.uprawnienia.push({ kod: `nzal-${k.kod}`, nazwa: `${k.nazwa} — egzamin niezaliczony`, od: s.sezon }); o.kurs = { ...k, startDzien: dz, dni: 60, nieob: 0, zjazdy: 0 }; logB(s, o, 18, "❌", `${k.nazwa}: egzamin niezaliczony — poprawka za dwa miesiące.`, 2); return; }
  const daje = KURSY_TRENERA[k.kod.slice(4) as keyof typeof KURSY_TRENERA].daje;
  o.uprawnienia.push({ kod: `lic-${daje}`, nazwa: `Licencja ${NAZWA_LIC[daje]}`, od: s.sezon, data: `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`, wazneDo: s.sezon + 3 });
  z.morale = cl(z.morale + 3, 0, 100);
  logB(s, o, 18, "🎓", `${pelne(z)} zdaje egzamin — licencja ${NAZWA_LIC[daje]}. Uprawnienie przejdzie na życie po karierze.`, 3);
}
