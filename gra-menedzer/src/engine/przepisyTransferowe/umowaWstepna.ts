// P72 — umowa wstępna w ostatnich 6 miesiącach kontraktu (RSTP FIFA art. 18 ust. 3): zawodnik może zawrzeć umowę z innym
// klubem, gdy jego kontrakt wygasł albo wygaśnie w ciągu 6 miesięcy; klub, który chce rozmawiać, musi wcześniej pisemnie
// zawiadomić obecny klub zawodnika. Jedna reguła dla wszystkich: menedżer (transfery.ts → zlozOferte), kluby AI (tu:
// wstepneKlubowAI), zawodnik kariery (kontrakty/oferty.ts → oferta „wolny” z flagą wstepna). Przejście: 1 lipca, wolny transfer.
import type { Klub, StanGry, Zawodnik } from "../types";
import type { WarunkiKontraktu } from "../transfery";
import type { TypKontraktu } from "../kontrakty/typy";
import { latDoKonca, wiadomosc } from "../sezon";
import { chronieniZawodnicy, kontraktTyp, koniecUmowy, dlugoscKontraktu, pensjaDla, nadajNumerNowemu, przejscieDoKlubu } from "../swiat";
import { zapiszTransfer } from "../rejestrTransferow";
import { zakresUmiej } from "../zakresUmiej";
import { imieINazwisko, dopKlubu } from "../odmiana";
import { czTer } from "../audyt2026/rodzaj";
import { losPT } from "./los";

const liczbaKolejek = (s: StanGry, poziom: number) => s.ligi[poziom - 1]?.terminarz.length ?? 30;

/** Ostatnie 6 miesięcy kontraktu (od rundy wiosennej sezonu, w którym umowa wygasa). */
export function ostatniePolRoku(s: StanGry, z: Zawodnik): boolean {
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  if (!k || s.koniecSezonu || z.kontraktTyp === "amator") return false;
  return latDoKonca(s, z) === 0 && s.kolejka >= Math.ceil(liczbaKolejek(s, k.poziom) / 2);
}

/** Pisemne zawiadomienie obecnego klubu (art. 18 ust. 3) — klub gracza dostaje wiadomość, zawodnik kariery wieść. */
export function zawiadomKlub(s: StanGry, z: Zawodnik, nowy: Klub): void {
  const k = z.klubId ? s.kluby[z.klubId] : undefined; if (!k) return;
  if (k.id === s.mojKlub && !s.karieraZawodnika) wiadomosc(s, `📝 ${nowy.nazwa} ${czTer(nowy.nazwa, "zawiadamia", "zawiadamiają")} pisemnie o umowie wstępnej z ${imieINazwisko(z)} — kontrakt kończy się 30 czerwca, od 1 lipca zawodnik przejdzie do ${dopKlubu(nowy.nazwa)}.`);
}

/** Zapis umowy wstępnej (wspólny dla wszystkich ścieżek). */
export function zapiszUmoweWstepna(s: StanGry, z: Zawodnik, nowy: Klub, warunki: WarunkiKontraktu, kontrakt?: TypKontraktu): void {
  z.przyszlyKlub = { klubId: nowy.id, warunki, ...(kontrakt ? { kontrakt } : {}), sezon: s.sezon };
  zawiadomKlub(s, z, nowy);
}

/** Kluby AI: raz na kolejkę podpisują umowy wstępne z zawodnikami w ostatnich 6 miesiącach kontraktu (także z zawodnikami klubu
 *  gracza — obecny klub zostaje zawiadomiony). Zawodnik kariery dostaje to samo jako ofertę (decyzja gracza). */
export function wstepneKlubowAI(s: StanGry): void {
  const chron = chronieniZawodnicy(s);
  const kariera = s.karieraZawodnika?.zawodnikId;
  const kluby = Object.values(s.kluby).filter((k) => k.id !== s.mojKlub || !!s.karieraZawodnika);
  for (const z of Object.values(s.zawodnicy)) {
    if (!z.klubId || z.przyszlyKlub || z.macierzysty || z.id === kariera || chron.has(z.id) || !ostatniePolRoku(s, z)) continue;
    const stary = s.kluby[z.klubId]; if (!stary) continue;
    const r = losPT(s, "wstepnaAI", z.id, s.sezon, s.kolejka);
    if (!r.szansa(0.01 + Math.max(0, z.umiej - zakresUmiej(stary.poziom)[0]) * 0.001)) continue;
    const cel = kluby.filter((k) => k.id !== stary.id && k.poziom <= stary.poziom && k.poziom >= stary.poziom - 1 && k.zawodnicy.length < 30 && z.umiej >= zakresUmiej(k.poziom)[0]);
    const nowy = r.wybierz(cel); if (!nowy) continue;
    const lata = dlugoscKontraktu(nowy.poziom, false, z.wiek);
    const w: WarunkiKontraktu = { pensja: Math.max(z.pensja ?? 0, pensjaDla(z.umiej, nowy.poziom)), lata, premia: 0, bonusGol: 0, bonusMecz: 0, klauzula: 0, rola: "rotacja" };
    zapiszUmoweWstepna(s, z, nowy, w);
  }
}

/** Realizacja umowy wstępnej z klubem innym niż klub menedżera (1 lipca): wolny transfer na warunkach z umowy. */
export function realizujWstepnaInnegoKlubu(s: StanGry, z: Zawodnik, klubId: string, w: WarunkiKontraktu, kontrakt?: TypKontraktu,
  poKarierze?: (z: Zawodnik, k: Klub, w: WarunkiKontraktu, kontrakt?: TypKontraktu) => void): boolean {
  const nowy = s.kluby[klubId]; if (!nowy || z.klubId === klubId) return false;
  const stary = z.klubId ? s.kluby[z.klubId] : undefined;
  if (stary) { stary.zawodnicy = stary.zawodnicy.filter((x) => x !== z.id); stary.juniorzy = (stary.juniorzy ?? []).filter((x) => x !== z.id); }
  if (stary?.id === s.mojKlub && !s.karieraZawodnika) { s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== z.id); if (s.kapitan === z.id) s.kapitan = null; }
  s.wolni = s.wolni.filter((x) => x !== z.id);
  zapiszTransfer(s, z, stary?.nazwa, nowy.nazwa, "wolny");
  z.klubId = nowy.id; if (!nowy.zawodnicy.includes(z.id)) nowy.zawodnicy.push(z.id);
  przejscieDoKlubu(s, z, nowy.nazwa); nadajNumerNowemu(s, nowy, z);
  if (z.id === s.karieraZawodnika?.zawodnikId && poKarierze) poKarierze(z, nowy, w, kontrakt);
  else { z.pensja = w.pensja; z.kontraktTyp = kontraktTyp(nowy.poziom); z.kontraktDo = koniecUmowy(s, w.lata, z.wiek); delete z.klauzula; }
  if (stary?.id === s.mojKlub && !s.karieraZawodnika) wiadomosc(s, `✈️ ${imieINazwisko(z)} odchodzi do ${dopKlubu(nowy.nazwa)} na mocy umowy wstępnej (wolny transfer).`);
  return true;
}
