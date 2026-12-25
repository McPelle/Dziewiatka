// Stan akademii klubu gracza — tworzony leniwie przy pierwszym użyciu (stare zapisy bez migracji też działają).
import { haszDna, losDna } from "../dna";
import { nowaTozsamosc } from "../osobyGenerowane/osoby";
import { poziomAkad } from "../generatorTalentow/roczniki";
import type { Klub, StanGry } from "../types";
import type { KsiegaAkademii, OsobaAkademii, PoziomCertyfikatu, StanAkademii, WpisKroniki } from "./typy";
import { typowaSkladka } from "./realia";
import { gminaKlubu } from "../generatorFinansow/gminy";

export const MAX_KRONIKA = 60;

export function nowaKsiega(sezon: number): KsiegaAkademii {
  return { sezon, certyfikat: 0, granty: 0, skladki: 0, obozy: 0, stypendia: 0, internat: 0, kary: 0, ekwiwalenty: 0 };
}

/** Duże miasto (gmina 100 tys.+) — wyższe składki, więcej dzieci chętnych. */
export function duzeMiasto(k: Klub): boolean {
  const g = gminaKlubu(k.miasto);
  return g.tys >= 100;
}

/** Startowy poziom certyfikatu — deterministycznie z klubu (większość klubów z akademią ma certyfikat). */
function certStartowy(k: Klub): PoziomCertyfikatu {
  const a = poziomAkad(k);
  const r = losDna(haszDna(`certStart|${k.nazwa}|${k.miasto}`));
  const x = r();
  if (k.poziom >= 8) return x < 0.5 ? "brak" : "zielony";
  if (k.poziom >= 7) return x < 0.35 ? "brak" : x < 0.8 ? "zielony" : "brazowy";
  if (k.poziom >= 5) return a >= 4 && x < 0.4 ? "srebrny" : x < 0.25 ? "zielony" : "brazowy";
  if (k.poziom >= 3) return a >= 4 ? (x < 0.5 ? "zloty" : "srebrny") : x < 0.6 ? "srebrny" : "brazowy";
  return a >= 3 || x < 0.7 ? "zloty" : "srebrny";
}

/** Legendarny trener juniorów — część klubów ma „pana od orlików”, który prowadzi grupy od dekad. */
function legenda(s: StanGry, k: Klub, st: StanAkademii): OsobaAkademii | undefined {
  const r = losDna(haszDna(`legendaAkad|${k.nazwa}|${k.miasto}`));
  if (r() > (k.poziom <= 4 ? 0.6 : 0.5)) return undefined;
  const wiek = 56 + Math.floor(r() * 17);
  const lat = 18 + Math.floor(r() * Math.min(30, wiek - 40));
  const t = nowaTozsamosc(s, k, `akademia:legenda:${k.id}`, { wiek, rola: "trener" });
  return { id: `akad:${k.id}:legenda`, imie: t.imie, nazwisko: t.nazwisko, dna: t.dna, rola: "legenda", wiek, od: s.sezon - lat };
  void st;
}

/** Stan akademii klubu gracza (undefined bez klubu). Zmiana klubu = nowa akademia. */
export function stanAkademii(s: StanGry): StanAkademii | undefined {
  const k = s.mojKlub ? s.kluby[s.mojKlub] : undefined;
  if (!k) return undefined;
  let st = s.akademiaKlubu;
  if (!st || st.klubId !== k.id) {
    const cert = certStartowy(k);
    st = {
      wersja: 1, klubId: k.id, tyg: 0,
      cert: { poziom: cert, od: s.sezon - 1, wizyty: 0 },
      polityka: { skladka: typowaSkladka(k.poziom, duzeMiasto(k)), korektaRae: false, obozy: k.poziom <= 6, internat: k.poziom <= 2, sms: k.poziom <= 3, uksPartnerzy: k.poziom <= 2 ? 6 : k.poziom <= 4 ? 3 : k.poziom <= 6 ? 1 : 0, naborDyrektor: s.kadrySam !== true }, // 2.1.20: dyrektor naboru włączony, chyba że gracz prowadzi kadry sam (stare kariery po migracji: engine/dyrektorzy.ts)
      umowy: {}, agenci: [], osoby: [], ksiega: [nowaKsiega(s.sezon)], kronika: [], zdjecia: [], puchary: [], licznik: 0,
    };
    s.akademiaKlubu = st;
    const l = legenda(s, k, st);
    if (l) st.osoby.push(l);
  }
  return st;
}

/** Bieżąca księga sezonu (tworzy nową na nowy sezon; trzyma 6 ostatnich). */
export function ksiega(st: StanAkademii, sezon: number): KsiegaAkademii {
  let kk = st.ksiega[st.ksiega.length - 1];
  if (!kk || kk.sezon !== sezon) { kk = nowaKsiega(sezon); st.ksiega.push(kk); if (st.ksiega.length > 6) st.ksiega = st.ksiega.slice(-6); }
  return kk;
}

/** Wpis do kroniki akademii (+ opcjonalnie wiadomość dla gracza). */
export function kronika(s: StanGry, st: StanAkademii, ikona: string, tekst: string, wiadomosc = true): void {
  const w: WpisKroniki = { sezon: s.sezon, tyg: st.tyg, ikona, tekst };
  st.kronika.unshift(w);
  if (st.kronika.length > MAX_KRONIKA) st.kronika.length = MAX_KRONIKA;
  if (wiadomosc) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `${ikona} ${tekst}` });
}

/** Legendarny trener (jeśli jest). */
export const legendaAkademii = (st: StanAkademii | undefined) => st?.osoby.find((o) => o.rola === "legenda");

/** Migracja (ui/zapis.ts): sprząta umowy i agentów po zawodnikach, których już nie ma; nic nie tworzy na siłę. */
export function migrujAkademie(s: StanGry): void {
  const st = s.akademiaKlubu; if (!st) return;
  st.umowy ??= {}; st.agenci ??= []; st.osoby ??= []; st.ksiega ??= []; st.kronika ??= []; st.zdjecia ??= []; st.puchary ??= [];
  st.polityka ??= { skladka: 120, korektaRae: false, obozy: true, internat: false, sms: false, uksPartnerzy: 1 };
  sprzatnijNieobecnych(s);
}

/** Umowy i agenci po zawodnikach, których nie ma już w świecie gry (sprzedaż za granicę, koniec kariery): znikają na koniec dnia,
 *  a nie dopiero po wczytaniu zapisu — inaczej zapis i gra bez przerwy miały inny stan (i inne losy tygodnia agentów). */
export function sprzatnijNieobecnych(s: StanGry): void {
  const st = s.akademiaKlubu; if (!st) return;
  for (const id of Object.keys(st.umowy ?? {})) if (!s.zawodnicy[id]) delete st.umowy[id];
  if (st.agenci?.some((a) => !s.zawodnicy[a.zid])) st.agenci = st.agenci.filter((a) => s.zawodnicy[a.zid]);
}
