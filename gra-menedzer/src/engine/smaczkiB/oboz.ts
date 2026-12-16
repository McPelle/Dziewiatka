// 16 — Obóz klubu z perspektywy zawodnika (2.0.6 B). Klub wybiera obóz w okresie przygotowawczym
// (generatorOkresuPrzygotowawczego: krajowe ośrodki COS OPO — Wałcz, Spała, Zakopane, Szklarska Poręba, Cetniewo — i inne
// bazy). Tu: przydział pokoi (współlokator z relacji w szatni), dzień zgrupowania, integracja (relacje w szatni),
// kary do kasy drużyny, archiwum obozów zawodnika. Oba tryby — ten sam przydział i te same zdarzenia dla każdej osoby.
import type { StanGry, Zawodnik } from "../types";
import { relacja, zmienRelacje } from "../szatnia/relacje";
import { MIEJSCA } from "../generatorOkresuPrzygotowawczego/osrodki";
import { cl, czyKarieraZawodnika, dzienB, logB, losB, pelne, stanB } from "./stan";
import { tekstB } from "./rozmowy";
import type { OsobaB } from "./typy";

/** Kariera zawodnika: klub postaci prowadzi AI — obóz wybierany tą samą logiką szczebla co u klubów AI (ośrodki z
 *  generatora okresu przygotowawczego: krajowe COS OPO i inne bazy; szansa i długość wg szczebla). Menedżer wybiera sam. */
function obozAI(s: StanGry): { id: string; od: number; dni: number; miasto: string; obiekt: string } | null {
  const ok = s.okres; const k = s.kluby[s.mojKlub]; if (!ok || !k || !czyKarieraZawodnika(s)) return null;
  const r = losB(s, "obozAI", k.id, s.sezon, ok.rodzaj);
  const p = k.poziom; const szansa = (p <= 3 ? 0.9 : p === 4 ? 0.6 : p === 5 ? 0.45 : 0.25) * (ok.rodzaj === "zima" ? 0.7 : 1);
  if (!r.szansa(szansa)) return null;
  const kand = MIEJSCA.filter((m) => m.pory.includes(ok.rodzaj as never) && p >= m.minPoziom && p <= m.maxPoziom && (p <= 2 || m.kraj === "Polska"));
  if (!kand.length) return null;
  const m = r.wybierz(kand); const przyg = ok.dniPrzygotowan ?? 28;
  const dni = Math.max(3, Math.min(przyg - 8, r.int(p <= 3 ? 7 : 4, p <= 3 ? 11 : 7)));
  return { id: `ai-${m.id}`, od: (ok.dniUrlopu ?? 0) + Math.min(8, Math.max(3, Math.floor(przyg * 0.3))), dni, miasto: m.miasto || k.miasto, obiekt: m.obiekt };
}
/** Obóz klubu trwający dziś (dzień okresu w przedziale obozu) albo null. */
export function obozDzis(s: StanGry): { klucz: string; miasto: string; obiekt: string; dzien: number; dni: number; sklad?: string[] } | null {
  const ok = s.okres; if (!ok) return null;
  const g = ok.gen; const ob = ok.oboz ?? obozAI(s); if (!ob) return null;
  if (ok.dzien < ob.od || ok.dzien >= ob.od + ob.dni) return null;
  const of = ok.oboz ? g?.oboz : undefined; const ai = ok.oboz ? null : (ob as { miasto?: string; obiekt?: string });
  return { klucz: `${s.sezon}|${ok.rodzaj}|${ob.id}`, miasto: ai?.miasto || of?.miasto || "ośrodek klubu", obiekt: ai?.obiekt || of?.baza || of?.nazwa || "baza treningowa", dzien: ok.dzien - ob.od, dni: ob.dni, sklad: ok.oboz ? g?.skladObozu : undefined };
}

/** Współlokator: kolega z najlepszą relacją (rówieśnicy, rodacy) — przydział kierownika, deterministyczny. */
export function wspollokator(s: StanGry, z: Zawodnik, sklad: string[]): string | undefined {
  const kand = sklad.filter((id) => id !== z.id && s.zawodnicy[id]);
  if (!kand.length) return undefined;
  const r = losB(s, "pokoj", z.id, s.sezon);
  return kand.map((id) => ({ id, w: relacja(s, z.id, id) + r.f() * 20 })).sort((a, b) => b.w - a.w || (a.id < b.id ? -1 : 1))[0].id;
}

export function obozDnia(s: StanGry, z: Zawodnik, o: OsobaB): void {
  const ob = obozDzis(s); const k = z.klubId ? s.kluby[z.klubId] : undefined;
  if (!ob || !k) { if (o.oboz) zamknijOboz(s, z, o); return; }
  const sklad = ob.sklad?.length ? ob.sklad : k.zawodnicy;
  if (!sklad.includes(z.id)) return; // nie pojechał (akademia, uraz, kadra)
  if (!o.oboz || o.oboz.klucz !== ob.klucz) {
    if (o.oboz) zamknijOboz(s, z, o);
    const w = wspollokator(s, z, sklad);
    o.oboz = { klucz: ob.klucz, miasto: ob.miasto, obiekt: ob.obiekt, wspollokator: w, dzien: 0, dni: ob.dni, integracja: 0, kary: 0, wydarzenia: [] };
    logB(s, o, 16, "🏨", tekstB(s, "oboz_przyjazd", `oboz|${z.id}|${ob.klucz}`, { imie: pelne(z), miasto: ob.miasto, kolega: w ? pelne(s.zawodnicy[w]) : "nikt (pokój jednoosobowy)" }), 2);
    return;
  }
  const ob0 = o.oboz; ob0.dzien = ob.dzien;
  const r = losB(s, "obozDzien", z.id, ob.klucz, ob.dzien);
  if (ob0.wspollokator && s.zawodnicy[ob0.wspollokator]) zmienRelacje(s, z.id, ob0.wspollokator, 1);
  const kol = ob0.wspollokator ? pelne(s.zawodnicy[ob0.wspollokator]) : "kolega z drużyny";
  if (r.szansa(0.3)) { const t = tekstB(s, "oboz_dzien", `obozD|${z.id}|${ob.klucz}|${ob.dzien}`, { imie: pelne(z), kolega: kol }); ob0.wydarzenia.push(t); logB(s, o, 16, "🏃", t); }
  if (r.szansa(0.22)) {
    ob0.integracja++;
    const inni = sklad.filter((x) => x !== z.id && s.zawodnicy[x]); const x = inni.length ? inni[r.int(0, inni.length - 1)] : undefined;
    if (x) zmienRelacje(s, z.id, x, 3);
    z.morale = cl(z.morale + 1, 0, 100);
    const t = tekstB(s, "oboz_integracja", `obozI|${z.id}|${ob.klucz}|${ob.dzien}`, { imie: pelne(z) }); ob0.wydarzenia.push(t); logB(s, o, 16, "🎲", t);
  }
  const ryzyko = (z.wiek <= 21 ? 0.05 : 0.025) + (z.cechy?.includes("nerwowy") ? 0.03 : 0) - (z.cechy?.includes("profesjonalista") ? 0.02 : 0);
  if (r.szansa(ryzyko)) {
    const kwota = k.poziom <= 2 ? 500 : k.poziom <= 4 ? 100 : 20;
    ob0.kary++; wplacDoKasy(s, k.id, kwota, `kara na obozie: ${pelne(z)}`);
    const t = tekstB(s, "oboz_kara", `obozK|${z.id}|${ob.klucz}|${ob.dzien}`, { kwota }); ob0.wydarzenia.push(t); logB(s, o, 16, "⏰", t, 2);
  }
  if (ob0.wydarzenia.length > 12) ob0.wydarzenia.splice(0, ob0.wydarzenia.length - 12);
}

function zamknijOboz(s: StanGry, z: Zawodnik, o: OsobaB) {
  const ob = o.oboz!; const [sez, rodzaj] = ob.klucz.split("|");
  o.obozy.unshift({ sezon: Number(sez), rodzaj, miasto: ob.miasto, wspollokator: ob.wspollokator ? pelne(s.zawodnicy[ob.wspollokator] ?? { imie: "", nazwisko: "" }) : undefined, integracja: ob.integracja, kary: ob.kary, wydarzenia: ob.wydarzenia.slice(-4) });
  if (o.obozy.length > 12) o.obozy.length = 12;
  if (ob.integracja >= 2) z.morale = cl(z.morale + 2, 0, 100);
  logB(s, o, 16, "🚌", `Powrót z obozu (${ob.miasto}): ${ob.integracja ? `${ob.integracja}× wieczór integracyjny` : "sama praca"}${ob.kary ? `, kary: ${ob.kary}` : ""}.`, 1);
  o.oboz = undefined;
}

/** Kasa drużyny (wspólna dla klubu) — kary wewnętrzne i wpłaty. */
export function wplacDoKasy(s: StanGry, klubId: string, kwota: number, tekst: string) {
  const st = stanB(s); const k = (st.kasaDruzyny[klubId] ??= { saldo: 0, wplywy: [] });
  k.saldo += kwota; k.wplywy.unshift({ d: dzienB(s), tekst, kwota }); if (k.wplywy.length > 30) k.wplywy.length = 30;
}
