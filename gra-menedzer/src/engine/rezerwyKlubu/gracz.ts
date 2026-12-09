// Rezerwy w rękach gracza: kto z kadry pierwszego zespołu schodzi do rezerw na mecz (plan na kolejkę), stałe przesunięcia
// między zespołami klubu (z limitem kadry, listą zgłoszeń i oknem), dziennik meczów rezerw. Zasady gry w niższej drużynie —
// rezerwy.ts (blokadaPowolania) i przepisy.ts; zasada klubu (najwyżej 5 z góry, w tym 3 starszych) — limitPolitykiKlubu.
import { blokadaPowolania, limitPolitykiKlubu, nrZespolu, ponadLige, statusPrzepisow, wiekWRokuKonca, zespolyKlubu, type StatusPrzepisow } from "../rezerwy";
import { blokadaZgloszenia, przepisyKadry, przesunDoRezerw, synchronizujZgloszenie } from "../kadryLimity";
import { oknoSzczebla } from "../generatorRynku/okna";
import { nadajNumerNowemu, jestMlodziezowcem } from "../swiat";
import { sluchaczeMeczu } from "./sluchacze";
import { imieINazwisko } from "../odmiana";
import { przepisyRezerw, POLITYKA_KLUBU } from "./przepisy";
import { stanRezerw } from "./minuty";
import type { Klub, StanGry, Zawodnik } from "../types";

/** Zespoły klubu gracza niższe od zespołu, który prowadzi (rezerwy, III zespół). */
export function nizszeZespoly(s: StanGry): Klub[] {
  const moj = s.kluby[s.mojKlub]; if (!moj) return [];
  return zespolyKlubu(s, moj.id).filter((k) => k.id !== moj.id && nrZespolu(k) > nrZespolu(moj) && !k.wycofany);
}
/** Zespoły klubu gracza wyższe od prowadzonego (gdy gracz jest trenerem rezerw). */
export function wyzszeZespoly(s: StanGry): Klub[] {
  const moj = s.kluby[s.mojKlub]; if (!moj) return [];
  return zespolyKlubu(s, moj.id).filter((k) => k.id !== moj.id && nrZespolu(k) < nrZespolu(moj));
}
/** Pierwszy niższy zespół (rezerwy) — tu trafiają zawodnicy z planu na kolejkę. */
export const rezerwyGracza = (s: StanGry): Klub | undefined => nizszeZespoly(s)[0];

export function trybRezerw(s: StanGry): "asystent" | "reczny" { return s.rezerwyKlubu?.tryb ?? "asystent"; }
export function ustawTrybRezerw(s: StanGry, tryb: "asystent" | "reczny") { stanRezerw(s).tryb = tryb; }
export function planRezerw(s: StanGry): string[] {
  const p = s.rezerwyKlubu?.plan?.doRezerw ?? [];
  const moj = s.kluby[s.mojKlub];
  return p.filter((id) => moj?.zawodnicy.includes(id));
}

export interface WierszKandydata { z: Zawodnik; status: StatusPrzepisow; blokada: string | null; wPlanie: boolean; wXI: boolean; mlody: boolean }
/** Kadra pierwszego zespołu z oceną, kto może zejść do rezerw na najbliższy mecz. */
export function kandydaciDoRezerw(s: StanGry): WierszKandydata[] {
  const moj = s.kluby[s.mojKlub]; const rez = rezerwyGracza(s); if (!moj || !rez) return [];
  const plan = planRezerw(s); const P = przepisyRezerw(s);
  return moj.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).map((z) => {
    const wXI = s.taktyka.sklad.includes(z.id);
    const blok = wXI ? "Jest w wyjściowej jedenastce pierwszego zespołu — po ponad 45 minutach nie zagra w rezerwach w tej kolejce (zasada 48 godzin)."
      : s.niedostepni[z.id] ? `Niedostępny: ${s.niedostepni[z.id]}.` : blokadaPowolania(s, z, rez.id);
    return { z, status: statusPrzepisow(s, z, moj), blokada: blok, wPlanie: plan.includes(z.id), wXI, mlody: wiekWRokuKonca(s, z) <= P.centralny.wiekBezLimitu };
  }).sort((a, b) => Number(b.wPlanie) - Number(a.wPlanie) || Number(!!a.blokada) - Number(!!b.blokada) || Number(b.mlody) - Number(a.mlody) || a.z.mecze - b.z.mecze);
}

/** Skieruj zawodnika pierwszego zespołu do rezerw na najbliższy mecz (gracz przejmuje decyzje od asystenta). */
export function kierujDoRezerw(s: StanGry, zId: string): string | null {
  const moj = s.kluby[s.mojKlub]; const rez = rezerwyGracza(s); const z = s.zawodnicy[zId];
  if (!moj || !rez) return "Klub nie ma drużyny rezerw.";
  if (!z || !moj.zawodnicy.includes(zId)) return "To nie jest zawodnik pierwszego zespołu.";
  if (s.taktyka.sklad.includes(zId)) return "Jest w wyjściowej jedenastce — najpierw wyjmij go ze składu (zasada 48 godzin).";
  if (s.niedostepni[zId]) return `Niedostępny: ${s.niedostepni[zId]}.`;
  const plan = planRezerw(s);
  if (plan.includes(zId)) return null;
  const b = blokadaPowolania(s, z, rez.id) ?? limitPolitykiKlubu(s, rez.id, plan, z);
  if (b) return b;
  const st = stanRezerw(s);
  st.plan = { sezon: s.sezon, kolejka: s.kolejka, doRezerw: [...plan, zId] };
  st.tryb = "reczny";
  return null;
}
export function cofnijZRezerw(s: StanGry, zId: string) {
  const st = stanRezerw(s);
  st.plan = { sezon: s.sezon, kolejka: s.kolejka, doRezerw: planRezerw(s).filter((x) => x !== zId) };
  st.tryb = "reczny";
}
/** Propozycja asystenta (bez losowania): młodzi bez minut, potem seniorzy bez gry — w granicach przepisów i zasady klubu. */
export function propozycjaAsystenta(s: StanGry): string[] {
  const rez = rezerwyGracza(s); if (!rez) return [];
  const out: string[] = [];
  const kand = kandydaciDoRezerw(s).filter((w) => !w.blokada).sort((a, b) => Number(b.mlody) - Number(a.mlody) || a.z.mecze - b.z.mecze || (jestMlodziezowcem(b.z) ? 1 : 0) - (jestMlodziezowcem(a.z) ? 1 : 0));
  const moj = s.kluby[s.mojKlub]; const { prog, maks } = ponadLige(s, rez, moj); let ponad = 0;
  for (const w of kand) {
    if (out.length >= POLITYKA_KLUBU.maksZPierwszej) break;
    if (!w.mlody && w.z.mecze > 4) continue; // grający regularnie senior zostaje z pierwszym zespołem
    const pl = w.z.umiej > prog; if (pl && ponad >= maks) continue; // „klasa ponad ligę” — jak AI klubów
    if (!limitPolitykiKlubu(s, rez.id, out, w.z)) { out.push(w.z.id); if (pl) ponad++; }
  }
  return out;
}
export function przyjmijPropozycje(s: StanGry): number {
  const p = propozycjaAsystenta(s); const st = stanRezerw(s);
  st.plan = { sezon: s.sezon, kolejka: s.kolejka, doRezerw: p }; st.tryb = "reczny";
  return p.length;
}

function zapiszRuch(s: StanGry, z: Zawodnik, z_: Klub, do_: Klub, stale: boolean) {
  const st = stanRezerw(s);
  (st.ruchy ??= []).push({ sezon: s.sezon, kolejka: s.kolejka, zId: z.id, z: z_.nazwa, do: do_.nazwa, stale });
  if (st.ruchy.length > 30) st.ruchy = st.ruchy.slice(-30);
}

/** Na stałe do kadry rezerw (zwalnia miejsce w kadrze i na liście zgłoszeń pierwszego zespołu). */
export function przesunNaStaleDoRezerw(s: StanGry, zId: string): string | null {
  const moj = s.kluby[s.mojKlub]; const z = s.zawodnicy[zId]; const rez = rezerwyGracza(s);
  const b = przesunDoRezerw(s, zId);
  if (b) return b;
  if (moj && z && rez) { zapiszRuch(s, z, moj, s.kluby[z.klubId!] ?? rez, true); stanRezerw(s).plan = { sezon: s.sezon, kolejka: s.kolejka, doRezerw: planRezerw(s).filter((x) => x !== zId) }; }
  return null;
}

/** Na stałe z rezerw do kadry pierwszego zespołu. Ten sam klub — bez transferu i bez okna, ale: limit kadry, lista zgłoszeń;
 *  w lidze z listą A (Ekstraklasa) dopisanie do listy A tylko w oknie transferowym, młodzieżowiec (lista B) — w każdej chwili
 *  (lista B w trakcie sezonu — do potwierdzenia; stosujemy ostrożnie tylko dla wieku listy B). */
export function przesunDoPierwszej(s: StanGry, zId: string): string | null {
  const moj = s.kluby[s.mojKlub]; const z = s.zawodnicy[zId];
  if (!moj || !z || !z.klubId) return "Brak zawodnika.";
  const zr = s.kluby[z.klubId];
  if (!zr || !nizszeZespoly(s).some((k) => k.id === zr.id)) return "Zawodnik nie gra w niższej drużynie Twojego klubu.";
  if (z.macierzysty) return "Wypożyczony do rezerw — o jego grze w pierwszym zespole decyduje umowa wypożyczenia.";
  if (z.wiek < 16) return "Za młody na grę w seniorach (16 lat; wyjątki zatwierdza związek).";
  const p = przepisyKadry(s, moj.poziom);
  if (p.listaA && z.wiek > (p.listaB?.wiekMax ?? 21) && !oknoSzczebla(s, moj.poziom)) return "Listę A zmienisz tylko w oknie transferowym — teraz do pierwszego zespołu przesuniesz jedynie młodzieżowca (lista B).";
  const b = blokadaZgloszenia(s, moj.id, z);
  if (b) return b;
  zr.zawodnicy = zr.zawodnicy.filter((x) => x !== zId);
  moj.zawodnicy.push(zId); z.klubId = moj.id; nadajNumerNowemu(s, moj, z);
  s.powolaniKlubowi = (s.powolaniKlubowi ?? []).filter((x) => x !== zId);
  delete s.niedostepni[zId];
  synchronizujZgloszenie(s);
  zapiszRuch(s, z, zr, moj, true);
  return null;
}

/** Zawodnicy niższych zespołów klubu gracza (do przesunięcia w górę). */
export function kadryNizszych(s: StanGry): { zespol: Klub; zawodnicy: Zawodnik[] }[] {
  return nizszeZespoly(s).map((k) => ({ zespol: k, zawodnicy: k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej) }));
}

// ——— dziennik meczów rezerw klubu gracza (słuchacz meczów) ———
sluchaczeMeczu.push((m) => {
  const s = m.s; if (!s || !s.mojKlub) return;
  const moj = s.kluby[s.mojKlub]; if (!moj || (!moj.rezerwaId && !moj.rezerwaDla)) return;
  for (const [id, rywal, dom] of [[m.dom, m.gosc, true], [m.gosc, m.dom, false]] as const) {
    if (id === s.mojKlub) continue;
    const k = s.kluby[id]; if (!k) continue;
    const rodzina = moj.rezerwaId === id || k.rezerwaDla === s.mojKlub || moj.rezerwaDla === id || (!!moj.rezerwaDla && k.rezerwaDla === moj.rezerwaDla);
    if (!rodzina) continue;
    const zGory = [...(m.naBoisku[id] ?? [])].filter((zid) => { const z = s.zawodnicy[zid]; const zk = z?.klubId ? s.kluby[z.klubId] : undefined; return !!zk && zk.id !== id && nrZespolu(zk) < nrZespolu(k); });
    const st = stanRezerw(s);
    (st.mecze ??= []).push({ sezon: s.sezon, kolejka: s.kolejka, zespol: id, rywal: s.kluby[rywal]?.nazwa ?? "?", dom, my: dom ? m.gd : m.gg, oni: dom ? m.gg : m.gd, zGory });
    if (st.mecze.length > 40) st.mecze = st.mecze.slice(-40);
    // plan gracza: kto z planu NIE zagrał (zasada 48 h po wejściu z ławki, kontuzja) — krótka informacja
    if (moj.rezerwaId === id && st.tryb === "reczny") {
      const nie = planRezerw(s).filter((zid) => !zGory.includes(zid));
      if (nie.length) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🔁 ${k.nazwa}: z planu nie zagrali w rezerwach — ${nie.map((zid) => imieINazwisko(s.zawodnicy[zid])).join(", ")} (minuty w pierwszym zespole, uraz albo przepisy).` });
    }
  }
});

/** Opis zasad dla UI (bez źródeł): przepisy ZPN świata gracza + zasada klubu. */
export function opisZasadRezerw(s: StanGry): string[] {
  const P = przepisyRezerw(s); const moj = s.kluby[s.mojKlub];
  const najwyzszy = moj ? Math.min(...zespolyKlubu(s, moj.id).map((k) => k.poziom)) : 9;
  const rok = s.sezon + 1;
  const out: string[] = [];
  out.push("W górę — bez ograniczeń: zawodnik rezerw może zagrać w pierwszym zespole w każdej kolejce.");
  out.push(`Zasada 48 godzin: kto zagrał ponad ${P.progMinut48h} minut w meczu jednej drużyny klubu, nie zagra w meczu innej drużyny w ciągu 48 godzin (w grze: w tej samej kolejce). Do ${P.progMinut48h} minut — może. Bramkarz, który gra tylko w bramce, jest z tej zasady zwolniony.`);
  if (najwyzszy <= 3) {
    out.push(`Zawodnicy kończący w ${rok} r. ${P.centralny.wiekBezLimitu} lata lub mniej (rocznik ${rok - P.centralny.wiekBezLimitu} i młodsi) grają w rezerwach bez limitu.`);
    out.push(`Starsi: po ${P.centralny.minutyPolrocze} minutach w pierwszym zespole w półroczu (lipiec–grudzień albo od stycznia; liga i puchar razem) nie zagrają w rezerwach do końca półrocza.`);
  } else {
    out.push(`Po rozegraniu 2/3 oficjalnych meczów wyższej drużyny w sezonie zawodnik traci prawo gry w niższej${P.regionalny.liczPuchary ? "" : " (liczą się tylko mecze ligowe)"}${P.regionalny.zwolnieniDoWieku ? `; zawodnicy do ${P.regionalny.zwolnieniDoWieku} lat są z tego zwolnieni` : ""}.`);
  }
  out.push("Po zakończeniu rozgrywek wyższej drużyny w niższej zagrają tylko ci, którzy rozegrali w niej ponad połowę meczów.");
  out.push(`Zasada klubu: w meczu rezerw najwyżej ${POLITYKA_KLUBU.maksZPierwszej} zawodników kadry pierwszego zespołu, w tym ${POLITYKA_KLUBU.maksStarszych} starszych (gdy rezerwy grają tylko szczebel niżej — ${POLITYKA_KLUBU.maksStarszychNaJedenPoziom}). Rezerwy mają ogrywać młodych.`);
  out.push("Rezerwy nie mogą grać w tej samej lidze co pierwszy zespół ani wyżej; spadek pierwszego zespołu może zepchnąć rezerwy klasę niżej.");
  if (P.zgloszenieRezerw && moj) out.push(`Zgłoszenie rezerw w tym związku: przy pierwszym zespole w ${s.ligi[najwyzszy - 1]?.nazwa ?? "tej lidze"} — najwyżej ${s.ligi[P.zgloszenieRezerw(najwyzszy) - 1]?.nazwa ?? "niższa liga"}.`);
  return out;
}
