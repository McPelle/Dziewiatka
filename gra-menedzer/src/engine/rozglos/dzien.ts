// Rozgłos (2.0.4) — hak dnia: engine/dzien.ts → dalejDzien (oba tryby, po meczach i kadrach dnia). Dla każdej śledzonej osoby:
// transfer (reakcja kibiców), kadra (powołania, decyzja klubu, mecze), mecz klubu (media, kibice, wywiad, premie), plotki,
// sponsor (raty, sesje, oferty), raz w tygodniu dryf popularności i fan-klub, raz w miesiącu wycena w serwisie Rynkoskop.
import type { StanGry, Wynik, Zawodnik } from "../types";
import { naKadrze } from "../generatorReprezentacji/powolaniaApi";
import { dodajWiadomosc } from "../skrzynka";
import { cl, dzienR, dzisIso, logR, osobaR, osobyRozglosu, stanRozglosu } from "./stan";
import { kadraDnia } from "./kadra";
import { plotkiDnia, poMeczuMedia, przeterminowaneWywiady, wycenaMiesiaca, type MeczDlaMediow } from "./media";
import { poGoluKibice, transferKibice, tydzienKibicow } from "./kibice";
import { ofertyDnia, premiaZaGole, sponsorDnia, synchronizujSprzet } from "./sponsor";
import type { OsobaR } from "./typy";
import { rozliczCelKariery } from "../tozsamosc/cele"; // 2.1.10: cel kariery (etapy i nagrody)
import { golWazny, tekstCieszynki } from "../tozsamosc/cieszynki"; // 2.1.10: cieszynki po golu

/** Ostatni mecz drużyny seniorów klubu (dzień meczu): relacja pucharu z dziś albo bieżąca kolejka ligi. */
function meczSeniorow(s: StanGry, klubId: string): Wynik | null {
  if (s.relacjaPuchar && s.relacjaPuchar.licznik === s.licznikDni && (s.relacjaPuchar.w.dom === klubId || s.relacjaPuchar.w.gosc === klubId)) return s.relacjaPuchar.w;
  const l = s.ligi.find((x) => x.kluby.includes(klubId));
  return l?.wyniki[Math.max(0, s.kolejka - 1)]?.find((w) => w.dom === klubId || w.gosc === klubId) ?? null;
}
function meczDnia(s: StanGry, z: Zawodnik, o: OsobaR): MeczDlaMediow | null {
  const mk = z.meczeKariera ?? 0, gk = z.goleKariera ?? 0;
  const j = z.jun; const jm = j?.m ?? 0, jg = j?.g ?? 0; const jsez = j?.sezon ?? 0;
  const senior = mk > o.mk; const junior = !senior && j && (jsez !== o.jsez ? jm > 0 : jm > o.jm);
  const dG = senior ? Math.max(0, gk - o.gk) : junior ? Math.max(0, jg - (jsez !== o.jsez ? 0 : o.jg)) : 0;
  o.mk = mk; o.gk = gk; o.jm = jm; o.jg = jg; o.jsez = jsez;
  if (!z.klubId) return null;
  if (senior) {
    const w = meczSeniorow(s, z.klubId); if (!w) return null;
    const dom = w.dom === z.klubId; const my = dom ? w.gd : w.gg, oni = dom ? w.gg : w.gd; const rk = s.kluby[dom ? w.gosc : w.dom];
    const nota = w.oceny?.find((x) => x.id === z.id)?.ocena ?? z.ocenaMeczu ?? null;
    return { rywal: rk?.nazwa ?? "rywal", rywalMiasto: rk?.miasto, wynik: `${my}:${oni}`, rez: my > oni ? "W" : my < oni ? "P" : "R", nota: nota != null ? Math.round(nota * 10) / 10 : null, gole: dG, asysty: 0, minuty: 90, junior: false, klucz: `${s.sezon}|${s.licznikDni}|S` };
  }
  if (junior) {
    const m = (s.meczeJun ?? []).filter((x) => x.sezon === s.sezon && x.xi?.includes(z.id)).sort((a, b) => b.kolejka - a.kolejka)[0];
    if (!m) return null;
    const nota = m.oceny?.[z.id] ?? null;
    return { rywal: m.rywal, wynik: `${m.moje}:${m.ich}`, rez: m.moje > m.ich ? "W" : m.moje < m.ich ? "P" : "R", nota, gole: dG, asysty: (m.asysty ?? []).filter((x) => x === z.id).length, minuty: 90, junior: true, klucz: `${s.sezon}|${s.licznikDni}|J` };
  }
  return null;
}

/** Łatka 1.9 (kibiceRelacje/transfer): transfer do klubu z kosą trybuna klubu gracza zgłosiła już w skrzynce (transparent, gwizdy) —
 *  jedna wiadomość o jednym transferze; popularność i dziennik rozgłosu liczą się jak zwykle. */
const zglosilaTrybuna = (s: StanGry, id: string, od: string, doK: string) =>
  !!s.kibiceRelacje?.transfery?.some((t) => t.z === id && t.od === od && t.do === doK && t.sezon === s.sezon);

/** Hak dnia (oba tryby). Lekki: teksty powstają tylko przy wydarzeniach. */
export function rozglosDnia(s: StanGry) {
  if (s.koniecSezonu) return;
  synchronizujSprzet(s);
  const st = stanRozglosu(s);
  const sledzeni = osobyRozglosu(s);
  const zbior = new Set(sledzeni);
  const kz = !!(s as StanGry & { karieraZawodnika?: unknown }).karieraZawodnika;
  // osoby, które wypadły z trybu (menedżer: zawodnik odszedł z klubu) — reakcja kibiców i porządki
  for (const id of Object.keys(st.osoby)) {
    if (zbior.has(id)) continue;
    const o = st.osoby[id]; const z = s.zawodnicy[id];
    if (z && z.klubId && o.klub && z.klubId !== o.klub) { const zKosy = zglosilaTrybuna(s, id, o.klub, z.klubId); transferKibice(s, z, o, o.klub); const t = o.log[0]; if (!kz && !zKosy && t && t.waga >= 3) dodajWiadomosc(s, `${t.ikona} ${t.tekst}`); }
    delete st.osoby[id];
  }
  const d = dzienR(s); const iso = dzisIso(s); const tydzien = d % 7 === 3; const mies = iso.slice(0, 7);
  const limit = { n: kz ? 99 : 3 };
  for (const id of sledzeni) {
    const z = s.zawodnicy[id]; if (!z) continue;
    const nowy = !st.osoby[id]; // pierwszy dzień śledzenia: migawki liczników dopiero powstają
    const o = osobaR(s, z);
    if (z.klubId && o.klub && z.klubId !== o.klub) transferKibice(s, z, o, o.klub);
    else if (z.klubId && !o.klub) o.klub = z.klubId;
    kadraDnia(s, z, o);
    const m = meczDnia(s, z, o);
    if (m && !nowy) {
      poMeczuMedia(s, z, o, m, { limitWpisow: limit });
      if (m.gole) { premiaZaGole(s, z, o, m.gole); poGoluKibice(s, z, o, m.klucz); if (!kz) logR(s, o, "🎉", tekstCieszynki(z, { wazny: golWazny(m), klucz: m.klucz }).replace(/^🎉 /, ""), 1); }
    }
    przeterminowaneWywiady(s, z, o);
    plotkiDnia(s, z, o);
    let naK = false; try { naK = !!naKadrze(s, z.id, iso); } catch { naK = false; }
    sponsorDnia(s, z, o, naK);
    ofertyDnia(s, z, o);
    if (tydzien) tydzienKibicow(s, z, o);
    wycenaMiesiaca(s, z, o, mies);
    for (const t of rozliczCelKariery(s, z, (d) => { o.pop = cl(o.pop + d, 0, 100); })) logR(s, o, "🎯", t, 3);
    o.pop = cl(o.pop, 0, 100);
    // kariera menedżera: najważniejsze sprawy osobiste zawodników klubu trafiają do skrzynki (sponsor, fan-klub, transfer)
    if (!kz) for (const w of o.log.slice(0, o.nowe)) if (w.waga >= 3 && /^(✍️|✂️|🎉|💔|🎯|🏠)$/.test(w.ikona)) dodajWiadomosc(s, `${w.ikona} ${z.imie} ${z.nazwisko}: ${w.tekst}`);
    if (!kz) o.nowe = 0;
  }
}
