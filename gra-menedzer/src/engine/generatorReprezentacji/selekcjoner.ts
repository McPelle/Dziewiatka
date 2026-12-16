// Tryb selekcjonera: PZPN oferuje graczowi prowadzenie kadry (A albo młodzieżowej), gdy zwolni się stanowisko,
// a trener ma wymaganą licencję (A/U-21/U-20/U-19 — UEFA Pro; U-18…U-15 — UEFA A) i dorobek (renoma).
// Gracz-selekcjoner sam powołuje kadrę (UI), dostaje cele PZPN, ocenę (media, zarząd PZPN) i może zostać zwolniony.
// Selekcjonerzy AI: zmiany po nieudanych eliminacjach (kadra A — jak w rzeczywistości po porażkach) i rotacja w kadrach
// młodzieżowych (trenerzy odchodzą do klubów). Nowi selekcjonerzy mają imię i nazwisko z generatora osób (DNA z id „sel:<kat>:<data>”).
import { Los } from "../generatorSwiata/los";
import { nowaOsoba } from "../generatorSwiata/osoby";
import { dataGry } from "../extranet";
import type { StanGry } from "../types";
import { KADRY, PREZES_PZPN, SZTABY } from "./dane";
import { losStaly, plusDni } from "./rozgrywki";
import type { Kat, MeczR, OfertaPZPN, RozgrywkiR, StanReprezentacji } from "./typy";
import { przytnijSkrzynke } from "../skrzynka";

/** Dorobek trenera (tytuły + awanse) — jak ofertyPracy.dorobekTrenera (bez importu: ofertyPracy → sezon → cykl). */
const dorobekTrenera = (s: StanGry) => (s.trenerKariera ?? []).reduce((a, w) => a + (w.tytuly ?? 0) + (w.awanse ?? 0), 0);
const RANGA: Record<string, number> = { C: 0, B: 1, A: 2, PRO: 3 };
const isoD = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const nazwaSel = (st: StanReprezentacji, kat: Kat) => st.selekcjonerzy?.[kat] ?? SZTABY[kat].selekcjoner;

/** Łatka 1.19 (pkt 19, łowca N35): selekcjoner reprezentacji A pracuje wyłącznie dla PZPN (umowa z federacją) — nie
 *  prowadzi równocześnie klubu. Kadry młodzieżowe zostają pracą łączoną z klubem (jak dotąd). */
export const KADRA_A_WYLACZNOSC = "selekcjoner kadry A pracuje tylko dla PZPN — nie można łączyć tej funkcji z prowadzeniem klubu";
/** Czy gracz (trener) prowadzi teraz klub. W karierze zawodnika gracz nie jest trenerem — false. */
export function prowadziKlub(s: StanGry): boolean { return !s.karieraZawodnika && !!s.mojKlub && !!s.kluby[s.mojKlub] && !s.zwolniony; }
/** Imiona i nazwiska trenerów klubów (do kontroli: selekcjoner AI kadry A nie jest jednocześnie trenerem klubu). */
export function trenerzyKlubow(s: StanGry): Set<string> {
  const out = new Set<string>();
  for (const k of Object.values(s.kluby)) if (k.trenerNazwisko && !k.id.startsWith("kadra-")) out.add(`${k.trenerImie ?? ""} ${k.trenerNazwisko}`.trim()); // drużyny meczowe kadr (naZywo) to nie kluby
  return out;
}

/** Czy gracz może dostać ofertę PZPN na daną kadrę (licencja + renoma z dorobku i szczebla klubu). */
export function moznaProwadzic(s: StanGry, kat: Kat): { ok: boolean; powod: string } {
  if (kat === "A" && prowadziKlub(s)) return { ok: false, powod: KADRA_A_WYLACZNOSC };
  const lic = s.trenerLicencja ?? "C";
  if (RANGA[lic] < RANGA[KADRY[kat].licencja]) return { ok: false, powod: `wymagana licencja UEFA ${KADRY[kat].licencja === "PRO" ? "Pro" : "A"} (masz ${lic === "PRO" ? "Pro" : lic})` };
  const dor = dorobekTrenera(s); const poz = s.kluby[s.mojKlub]?.poziom ?? 9;
  const prog: Record<Kat, [number, number]> = { A: [4, 1], U21: [2, 2], U20: [1, 3], U19: [1, 3], U18: [0, 3], U17: [0, 4], U16: [0, 4], U15: [0, 5] };
  const [minDor, maxPoz] = prog[kat];
  if (dor < minDor && poz > maxPoz) return { ok: false, powod: `za mała renoma (dorobek ${dor}, wymagane ${minDor} trofeów/awansów albo praca na szczeblu ${maxPoz} lub wyżej)` };
  return { ok: true, powod: "" };
}

function celeKadry(st: StanReprezentacji, kat: Kat): string[] {
  const trwa = Object.values(st.rozgrywki).filter((r) => r.kat === kat && r.stan !== "koniec" && r.rodzaj !== "TOW");
  const c: string[] = [];
  for (const r of trwa) {
    if (r.rodzaj === "LN") c.push(`Liga Narodów: utrzymanie w Dywizji ${r.dywizja ?? "B"} (awans — premia)`);
    else if (r.rodzaj === "EL_EURO" || r.rodzaj === "EL_MS") c.push(`${r.skrot}: awans na turniej (co najmniej baraże)`);
    else if (r.typ === "turniej") c.push(`${r.skrot}: wyjście z grupy`);
    else if (r.typ === "eliminacje") c.push(`${r.skrot}: awans do kolejnej rundy`);
  }
  if (kat !== "A" && kat !== "U21") c.push("Rozwój: co najmniej 6 debiutantów w sezonie i zawodnicy z różnych województw");
  return c.length ? c : ["Budowa kadry na kolejny cykl eliminacji"];
}

function nowyNazwisko(s: StanGry, kat: Kat, data: string): string {
  // łatka 1.19: nowy selekcjoner nie może nosić imienia i nazwiska trenera, który prowadzi klub (ta sama osoba w dwóch rolach)
  const zajete = trenerzyKlubow(s);
  let nazwa = "";
  for (let p = 0; p < 12; p++) {
    const id = p ? `sel:${kat}:${data}:${p}` : `sel:${kat}:${data}`; const los = new Los("selekcjoner", id);
    const o = nowaOsoba(los, id, { rokUr: los.int(1968, 1984) });
    nazwa = `${o.imie} ${o.nazwisko}`; if (!zajete.has(nazwa)) break;
  }
  return nazwa;
}

/** Wakat → oferta dla gracza (jeśli spełnia wymagania) albo nowy selekcjoner. Zwraca wiadomość. */
function wakat(s: StanGry, st: StanReprezentacji, kat: Kat, powod: string): string {
  const d = isoD(dataGry(s)); const m = moznaProwadzic(s, kat);
  const stary = nazwaSel(st, kat);
  if (m.ok && !st.gracz && !st.oferta) {
    st.oferta = { kat, data: d, wazna: plusDni(d, 14), pensja: 0, cele: celeKadry(st, kat), powod } as OfertaPZPN;
    return `📞 PZPN: prezes ${PREZES_PZPN} dzwoni z propozycją — ${powod} Federacja chce, żebyś poprowadził ${KADRY[kat].pelna.toLowerCase().replace(/^reprezentacja/, "reprezentację")} (praca łączona z klubem). Decyzja w ciągu 14 dni (ekran Reprezentacje → Selekcjoner).`;
  }
  const nowy = nowyNazwisko(s, kat, d);
  (st.selekcjonerzy ??= {})[kat] = nowy;
  return `🔁 PZPN: ${stary} nie jest już selekcjonerem kadry ${KADRY[kat].nazwa}. ${powod} Nowym szkoleniowcem został ${nowy}.`;
}

/** Po zakończeniu rozgrywek: ocena selekcjonera (gracza albo AI) i ewentualna zmiana. */
export function decyzjePZPN(s: StanGry, st: StanReprezentacji, roz: RozgrywkiR): string | null {
  const w = roz.wynik ?? ""; const porazka = /bez awansu|przegrany|spadek|odpadnięcie po fazie grupowej/.test(w); const sukces = /awans|MISTRZ|wygrany/.test(w);
  const r = losStaly(s, `decyzja|${roz.id}`);
  if (st.gracz?.kat === roz.kat) {
    const g = st.gracz;
    g.ocena = Math.max(0, Math.min(100, g.ocena + (sukces ? 15 : porazka ? -20 : 2)));
    if (porazka && g.ocena < 40) {
      st.gracz = undefined; (st.selekcjonerzy ??= {})[roz.kat] = nowyNazwisko(s, roz.kat, isoD(dataGry(s)));
      return `📰 PZPN rozwiązuje umowę: po rozgrywkach „${roz.nazwa}” (${w}) nie jesteś już selekcjonerem ${KADRY[roz.kat].nazwa}. Bilans: ${g.w}-${g.r}-${g.p}.`;
    }
    return sukces ? `👏 Zarząd PZPN chwali selekcjonera: ${w} Ocena pracy: ${Math.round(g.ocena)}/100.` : porazka ? `📰 Media: „Czas na zmiany w kadrze ${KADRY[roz.kat].nazwa}?” — ${w} Ocena pracy: ${Math.round(g.ocena)}/100.` : null;
  }
  if (!porazka) return null;
  const waga = roz.kat === "A" ? (roz.rodzaj === "EL_EURO" || roz.rodzaj === "EL_MS" || roz.rodzaj === "BARAZ" ? 0.7 : roz.rodzaj === "LN_BARAZ" || roz.rodzaj === "LN_KO" ? 0.2 : 0) : roz.typ === "eliminacje" || roz.typ === "turniej" ? 0.2 : 0;
  if (!r.szansa(waga)) return null;
  return wakat(s, st, roz.kat, roz.kat === "A" ? `Po nieudanych rozgrywkach (${w.replace(/\.$/, "")}) federacja szuka nowego selekcjonera.` : `Po rozgrywkach „${roz.nazwa}” zmiana trenera kadry.`);
}

/** Zmiana sezonu: rotacja trenerów kadr młodzieżowych, wygasanie ofert. */
export function sezonSelekcjonera(s: StanGry, st: StanReprezentacji): string | null {
  const rozdz = rozdzielKadreAOdKlubu(s, st); if (rozdz) return rozdz;
  if (st.oferta && st.oferta.wazna < `${st.sezon}-07-01`) odrzucOfertePZPN(s, st);
  const r = losStaly(s, `rotacja|${st.sezon}`);
  for (const kat of ["U20", "U19", "U18", "U17", "U16", "U15"] as Kat[]) {
    if (st.gracz?.kat === kat) continue;
    if (r.szansa(0.07)) return wakat(s, st, kat, "Dotychczasowy trener przechodzi do pracy w klubie.");
  }
  return null;
}

/** Łatka 1.19: stary zapis, w którym gracz prowadzi kadrę A i klub naraz (albo czeka oferta na kadrę A) — PZPN kończy
 *  łączenie funkcji: oferta wygasa, a praca w kadrze A przechodzi na nowego selekcjonera. Zwraca wiadomość albo null. */
export function rozdzielKadreAOdKlubu(s: StanGry, st: StanReprezentacji): string | null {
  if (!prowadziKlub(s)) return null;
  if (st.oferta?.kat === "A") { odrzucOfertePZPN(s, st); return `📞 PZPN wycofuje ofertę prowadzenia kadry A: ${KADRA_A_WYLACZNOSC}.`; }
  if (st.gracz?.kat !== "A") return null;
  const g = st.gracz; st.gracz = undefined; (st.selekcjonerzy ??= {}).A = nowyNazwisko(s, "A", isoD(dataGry(s)));
  return `📰 PZPN: ${KADRA_A_WYLACZNOSC}. Kończysz pracę w kadrze A (bilans ${g.w}-${g.r}-${g.p}) — zostajesz w klubie.`;
}

/** Gracz przyjmuje ofertę PZPN. */
export function przyjmijOfertePZPN(s: StanGry, st: StanReprezentacji): string | null {
  const o = st.oferta; if (!o) return null;
  if (o.kat === "A" && prowadziKlub(s)) return rozdzielKadreAOdKlubu(s, st);
  st.oferta = undefined;
  st.gracz = { kat: o.kat, od: isoD(dataGry(s)), cele: o.cele, mecze: 0, w: 0, r: 0, p: 0, ocena: 60, reczne: {} };
  (st.selekcjonerzy ??= {})[o.kat] = s.trener || "Ty";
  return `✍ Zostajesz selekcjonerem kadry ${KADRY[o.kat].nazwa}! Cele PZPN: ${o.cele.join("; ")}.`;
}
export function odrzucOfertePZPN(s: StanGry, st: StanReprezentacji): string | null {
  const o = st.oferta; if (!o) return null;
  st.oferta = undefined;
  const nowy = nowyNazwisko(s, o.kat, o.data); (st.selekcjonerzy ??= {})[o.kat] = nowy;
  return `PZPN przyjął odmowę — selekcjonerem kadry ${KADRY[o.kat].nazwa} został ${nowy}.`;
}
/** Rezygnacja gracza z funkcji selekcjonera. */
export function rezygnujZKadry(s: StanGry, st: StanReprezentacji): string | null {
  const g = st.gracz; if (!g) return null;
  st.gracz = undefined; (st.selekcjonerzy ??= {})[g.kat] = nowyNazwisko(s, g.kat, isoD(dataGry(s)));
  return `Złożyłeś rezygnację z prowadzenia kadry ${KADRY[g.kat].nazwa} (bilans ${g.w}-${g.r}-${g.p}).`;
}
/** Ręczne powołania gracza-selekcjonera na zgrupowanie (przed ogłoszeniem albo przed startem zgrupowania). */
export function ustawPowolania(s: StanGry, st: StanReprezentacji, zgId: string, ids: string[]): string {
  const g = st.gracz; const zg = st.zgrupowania.find((z) => z.id === zgId);
  if (!g || !zg || zg.kat !== g.kat) return "To nie Twoja kadra.";
  const dzis = isoD(dataGry(s)); if (dzis >= zg.od) return "Zgrupowanie już trwa — powołania zamknięte.";
  (g.reczne ??= {})[zgId] = ids.slice(0, KADRY[zg.kat].kadra);
  if (zg.powolani) zg.powolani = undefined; // przeliczone przy najbliższym dniu (ogłoszenie minęło → od razu)
  return `Lista powołanych (${g.reczne[zgId].length}) zapisana.`;
}

/** Po meczu kadry prowadzonej przez gracza: bilans, ocena, presja mediów. */
export function poMeczuSelekcjonera(s: StanGry, st: StanReprezentacji, m: MeczR, pl: number, ry: number) {
  const g = st.gracz; if (!g || g.kat !== m.kat) return;
  g.mecze++; if (pl > ry) g.w++; else if (pl < ry) g.p++; else g.r++;
  g.ocena = Math.max(0, Math.min(100, g.ocena + (pl > ry ? 3 : pl < ry ? -4 : 0.5) + (pl - ry) * 0.5));
  if (g.ocena < 30) { const t = `📰 Presja mediów: „${s.trener || "Selekcjoner"} na wylocie?” — kadra ${KADRY[g.kat].nazwa} rozczarowuje (ocena ${Math.round(g.ocena)}/100).`; s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); przytnijSkrzynke(s); }
}

/** Tematy rozmów o kadrze (dla generatora rozmów — hak opisany w README): zawodnik/dziennikarz/prezes. */
export function tematyKadry(s: StanGry, st: StanReprezentacji, zawodnikId?: string): string[] {
  const out: string[] = [];
  const z = zawodnikId ? s.zawodnicy[zawodnikId] : undefined;
  if (z) {
    const zg = st.zgrupowania.filter((x) => x.powolani?.some((p) => p.id === z.id)).slice(-1)[0];
    if (zg) out.push(`powołanie do kadry ${KADRY[zg.kat].nazwa} (${zg.od})`);
    else if ((z.kadry ?? []).length) out.push(`powrót do kadry — ${z.kadry![z.kadry!.length - 1].druzyna}`);
    if (z.tal?.e?.some((w) => w[1] === "kw")) out.push("kadra wojewódzka — szansa na kadrę centralną");
  }
  if (st.gracz) out.push(`Twoja praca w kadrze ${KADRY[st.gracz.kat].nazwa} (bilans ${st.gracz.w}-${st.gracz.r}-${st.gracz.p})`);
  out.push(`ranking FIFA: Polska ${st.ranking.miejsce}. (${Math.round(st.ranking.pkt)} pkt)`);
  return out;
}
