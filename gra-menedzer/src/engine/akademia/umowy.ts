// Umowy wychowanków (umowa szkoleniowa z rodzicami, pierwszy kontrakt zawodowy — ceremonia), agenci podbierający
// talenty i odejścia juniorów do większych klubów (za ekwiwalentem za wyszkolenie wg uchwały PZPN V/88).
// Kontrakt małoletniego najwyżej na 3 lata (RSTP FIFA art. 18 ust. 2), podpisują też rodzice.
import { haszDna, losDna } from "../dna";
import { nowaTozsamosc } from "../osobyGenerowane/osoby";
import { zapiszTransfer } from "../rejestrTransferow";
import { kontraktTyp, nadajNumerNowemu, pensjaDla, przejscieDoKlubu } from "../swiat";
import { dopKlubu } from "../odmiana";
import type { StanGry, Zawodnik } from "../types";
import { stypendiumSzczebla } from "./realia";
import { kronika, ksiega } from "./stan";
import type { AgentJuniora, StanAkademii } from "./typy";
import { rodzinaJuniora } from "./zawodnik";
import { wojKlubu } from "../regiony";

/** Funkcja ekwiwalentu (engine/sezon.ts → ekwiwalentPZPN) — przekazywana, by uniknąć cyklu importów. */
export type FunkcjaEkwiwalentu = (wiek: number, poziomNabywcy: number, nazwaLigiNabywcy?: string) => number;

const czyMoj = (s: StanGry, id: string) => !!s.kluby[s.mojKlub]?.juniorzy?.includes(id) || !!s.kluby[s.mojKlub]?.zawodnicy.includes(id);

/** Umowa szkoleniowa (od 12 lat, z rodzicami, bez wynagrodzenia) — zmniejsza presję agentów o połowę. */
export function podpiszUmoweSzkoleniowa(s: StanGry, st: StanAkademii, id: string): string | null {
  const z = s.zawodnicy[id];
  if (!z || !czyMoj(s, id)) return "To nie jest zawodnik Twojej akademii.";
  if (st.umowy[id]) return "Zawodnik ma już umowę z klubem.";
  if (z.wiek < 12) return "Umowy szkoleniowe podpisuje się z rodzicami od kategorii młodzika.";
  st.umowy[id] = { typ: "szkoleniowa", od: s.sezon, do: s.sezon + Math.min(3, Math.max(1, 19 - z.wiek)), stypendium: 0 };
  const rod = rodzinaJuniora(s, z, st);
  kronika(s, st, "📝", `${z.imie} ${z.nazwisko} i rodzice (${rod.ojciec.imie} i ${rod.matka.imie}) podpisali umowę szkoleniową z akademią do ${st.umowy[id].do} r.`);
  return null;
}

/** Pierwszy kontrakt zawodowy (od 16 lat, maks. 3 lata dla niepełnoletnich) — ceremonia w klubie, stypendium miesięczne. */
export function podpiszPierwszyKontrakt(s: StanGry, st: StanAkademii, id: string, lata = 3): string | null {
  const z = s.zawodnicy[id];
  const k = s.kluby[s.mojKlub];
  if (!z || !czyMoj(s, id)) return "To nie jest zawodnik Twojej akademii.";
  if (z.wiek < 16) return "Pierwszy kontrakt zawodowy wychowanek może podpisać od 16. roku życia.";
  if (st.umowy[id]?.typ === "zawodowa") return "Zawodnik ma już kontrakt zawodowy.";
  const maks = z.wiek < 18 ? 3 : 4;
  const l = Math.max(1, Math.min(maks, lata));
  const stypendium = stypendiumSzczebla(k.poziom) * (z.potencjal >= 70 ? 1.5 : 1);
  if (stypendium > 0 && k.kasa < stypendium * 3) return `Brakuje pieniędzy na stypendium (${Math.round(stypendium).toLocaleString("pl-PL")} zł miesięcznie).`;
  st.umowy[id] = { typ: "zawodowa", od: s.sezon, do: s.sezon + l, stypendium: Math.round(stypendium / 100) * 100 };
  st.agenci = st.agenci.filter((a) => a.zid !== id);
  z.morale = Math.min(100, (z.morale ?? 60) + 10);
  const rod = rodzinaJuniora(s, z, st);
  const r = losDna(haszDna(`ceremonia|${id}|${s.sezon}`));
  const miejsce = ["w sali konferencyjnej klubu", "na murawie przed meczem pierwszej drużyny", "w klubowym muzeum, pod gablotą z pucharami", "w szatni pierwszej drużyny"][Math.floor(r() * 4)];
  kronika(s, st, "✍️", `Ceremonia ${miejsce}: ${z.imie} ${z.nazwisko} (${z.wiek} l.) podpisał pierwszy kontrakt zawodowy do ${s.sezon + l} r. Obok rodzice — ${rod.ojciec.imie} i ${rod.matka.imie} ${rod.matka.nazwisko}${z.tal?.sz ? ` — i trener z ${z.tal.sz}, w którym zaczynał` : ""}. Zdjęcie w klubowej koszulce z numerem z akademii obiegło media klubu.`);
  return null;
}

/** Rozmowa z rodzicami juniora, którym interesuje się agent (co najwyżej raz na 4 tygodnie na zawodnika). */
export function rozmowaZRodzicami(s: StanGry, st: StanAkademii, id: string): string | null {
  const ag = st.agenci.find((a) => a.zid === id);
  const z = s.zawodnicy[id];
  if (!ag || !z) return "Nikt teraz nie kręci się przy tym zawodniku.";
  if ((ag as AgentJuniora & { rozm?: number }).rozm != null && st.tyg - (ag as AgentJuniora & { rozm?: number }).rozm! < 4) return "Rozmawialiście niedawno — rodzice potrzebują czasu.";
  const rod = rodzinaJuniora(s, z, st);
  const efekt = 18 + rod.wplyw * 6;
  ag.presja = Math.max(0, ag.presja - efekt);
  (ag as AgentJuniora & { rozm?: number }).rozm = st.tyg;
  kronika(s, st, "☕", `Rozmowa z rodzicami ${z.imie} ${z.nazwisko} (${rod.typ}): pokazaliście plan rozwoju — szkoła, minuty w juniorach, ścieżka do pierwszej drużyny. ${efekt >= 20 ? "Wyszli przekonani." : "Słuchali uprzejmie, ale agent dalej dzwoni."}`);
  return null;
}

/** Co tydzień: agenci zaczepiają zdolnych juniorów bez kontraktu, presja rośnie (umowa szkoleniowa ją spowalnia). */
export function tydzienAgentow(s: StanGry, st: StanAkademii, r: () => number): void {
  const k = s.kluby[s.mojKlub];
  for (const a of st.agenci) {
    const u = st.umowy[a.zid];
    a.presja = Math.min(100, a.presja + (u?.typ === "szkoleniowa" ? 1.2 : 2.6) * (0.6 + r() * 0.8));
  }
  st.agenci = st.agenci.filter((a) => s.zawodnicy[a.zid] && k.juniorzy?.includes(a.zid) && st.umowy[a.zid]?.typ !== "zawodowa");
  if (st.ostAgent != null && st.tyg - st.ostAgent < 6) return;
  const prog = k.poziom <= 2 ? 74 : k.poziom <= 4 ? 64 : 56;
  const kand = (k.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && z.wiek >= 14 && z.potencjal >= prog && st.umowy[z.id]?.typ !== "zawodowa" && !st.agenci.some((a) => a.zid === z.id));
  if (!kand.length || r() > 0.14) return;
  const z = kand.sort((a, b) => b.potencjal - a.potencjal)[0];
  const t = nowaTozsamosc(s, k, `akademia:agent:${k.id}:${++st.licznik}`, { wiek: 30 + Math.floor(r() * 25), rola: "sztab" });
  const wieksze = Object.values(s.kluby).filter((c) => c.poziom < k.poziom && !c.rezerwaDla && !c.pozaLiga && !c.wycofany);
  const blisko = wieksze.filter((c) => wojKlubu(c) === wojKlubu(k));
  const pula = blisko.length ? blisko : wieksze;
  const klub = pula.length ? pula[Math.floor(r() * pula.length)].nazwa : k.poziom <= 2 ? "klub z Bundesligi" : undefined;
  st.agenci.push({ id: `akad:agent:${st.licznik}`, imie: t.imie, nazwisko: t.nazwisko, dna: t.dna, zid: z.id, od: st.tyg, presja: 25 + r() * 15, klub });
  st.ostAgent = st.tyg;
  kronika(s, st, "🕴️", `Menedżer ${t.imie} ${t.nazwisko} kręci się przy ${z.wiek}-letnim ${z.imie} ${z.nazwisko} — zaczepia rodziców po meczach juniorów${klub ? `, podobno w imieniu ${dopKlubu(klub)}` : ""}. Umowa z klubem albo rozmowa z rodzicami może go zatrzymać.`);
}

/** Po sezonie: juniorzy „wyciągnięci” przez agentów odchodzą do większych klubów; klub dostaje ekwiwalent. */
export function odejsciaPoSezonie(s: StanGry, st: StanAkademii, ekw: FunkcjaEkwiwalentu): void {
  const k = s.kluby[s.mojKlub];
  for (const a of [...st.agenci]) {
    const z = s.zawodnicy[a.zid];
    if (!z || !k.juniorzy?.includes(z.id) || st.umowy[z.id]?.typ === "zawodowa" || a.presja < 70) continue;
    const cel = Object.values(s.kluby).find((c) => c.nazwa === a.klub && c.zawodnicy.length < 30);
    const kwota = cel ? ekw(z.wiek, cel.poziom, s.ligi[cel.poziom - 1]?.nazwa ?? "") : 0;
    k.juniorzy = k.juniorzy.filter((id) => id !== z.id);
    st.agenci = st.agenci.filter((x) => x !== a);
    delete st.umowy[z.id];
    z.odsprzedaz = { klubId: k.id, proc: 10 };
    if (cel) {
      cel.zawodnicy.push(z.id); z.klubId = cel.id; przejscieDoKlubu(s, z, cel.nazwa);
      zapiszTransfer(s, z, k.nazwa, cel.nazwa, "ekwiwalent", kwota);
      z.kontraktTyp = kontraktTyp(cel.poziom); z.kontraktDo = s.sezon + Math.min(3, z.wiek < 18 ? 3 : 4); z.pensja = Math.round(pensjaDla(z.umiej, cel.poziom) * 0.5);
      nadajNumerNowemu(s, cel, z);
      k.kasa += kwota; ksiega(st, s.sezon).ekwiwalenty += kwota;
    } else { z.klubId = null; if (!s.wolni.includes(z.id)) s.wolni.push(z.id); }
    (st.odejscia ??= []).unshift({ id: z.id, n: `${z.imie} ${z.nazwisko}`, sezon: s.sezon, do: cel?.nazwa ?? a.klub ?? "za granicę", kwota, powod: `agent ${a.imie} ${a.nazwisko}` });
    if (st.odejscia.length > 30) st.odejscia.length = 30;
    s.zaufanieKibicow = Math.max(0, (s.zaufanieKibicow ?? 60) - 1);
    kronika(s, st, "💔", `${z.imie} ${z.nazwisko} (${z.wiek} l.) odchodzi z akademii do ${dopKlubu(cel?.nazwa ?? a.klub ?? "zagranicznego klubu")} — rodzice posłuchali menedżera ${a.imie} ${a.nazwisko}. ${kwota ? `Ekwiwalent za wyszkolenie: ${kwota.toLocaleString("pl-PL")} zł + 10% od przyszłego transferu.` : "Klub zastrzegł 10% od przyszłego transferu."}`);
  }
  // umowy wygasłe
  for (const [id, u] of Object.entries(st.umowy)) if (u.do < s.sezon || !s.zawodnicy[id]) delete st.umowy[id];
}

/** Czy junior ma umowę zawodową z akademią (chroni przed podkupieniem). */
export function maKontraktAkademii(s: StanGry, id: string): boolean {
  return s.akademiaKlubu?.klubId === s.mojKlub && s.akademiaKlubu.umowy[id]?.typ === "zawodowa";
}
