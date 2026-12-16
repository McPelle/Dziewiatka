// Zdjęcie drużyny 3D — składanie danych sceny ze stanu gry (bez three.js; w paczce startowej) i klucz pamięci podręcznej.
import { budowaPracownika, budowaTreneraGracza } from "../../engine/budowaGra";
import { dnaOsoby } from "../../engine/dna";
import type { Klub, Pracownik, StanGry } from "../../engine/types";
import type { OsobaNaZdjeciu, ZdjecieDruzyny } from "../../engine/zdjeciaDruzyny";
import { barwyKlubu } from "../barwy";
import { wizerunekPoDna } from "../wizerunek"; // zdjęcie gracza na twarzy (trener, własni zawodnicy) — zmiana zdjęcia = nowy obraz
import { uriHerbu } from "../Herb";
import { strojMeczu } from "../naszywkiObraz";
import { kity } from "../strojeDane";
import { sponsorzyStroju } from "../sponsorzyStroju";
import type { FunkcjaSztabu, MiejsceNaZdjeciu, SztabNaZdjeciu3D, WejscieZdjecia3D } from "./typy";
import { imieINazwisko } from "../../engine/odmiana";
import { pilkaLigiKlubu } from "../../engine/pilki";

export const WERSJA_ZDJECIA_3D = 10; // 10: numer na piersi z ukladPiersi (pod sponsorem, bez kolizji), śliniak nad linią herbu; 9: 9: ubiór z generatora ubioru (lajkry, skarpety, getry z nagolennikiem), kołnierz przy szyi; 8: tło — trybuna główna stadionu klubu, cienie; wspólny renderer offscreen (obraz3d)
/** Układ ustawienia (metry): rozstaw w rzędach stojących i na ławce. */
export const UKLAD = { SP: 0.6, SP_PRZOD: 0.66 } as const;
/** Połowa szerokości grupy (m) z liczności rzędów (z zapasem na barki skrajnych). */
export function polSzerokosci(nT: number, nS: number, nP: number): number {
  return Math.max((nT - 1) * UKLAD.SP / 2 + UKLAD.SP / 2, (nS - 1) * UKLAD.SP / 2 + UKLAD.SP / 2, (nP - 1) * UKLAD.SP_PRZOD / 2, 1) + 0.42;
}
/** Proporcja zdjęcia (wysokość / szerokość): grupa (z podestem ~2,9 m) zajmuje ~3/4 kadru, nad nią baner z herbem. */
export function proporcjaZdjecia(nT: number, nS: number, nP: number): number {
  return Math.min(0.78, Math.max(0.38, 3.0 / 0.86 / (2 * polSzerokosci(nT, nS, nP))));
}
const sezTxt = (r: number) => `${r}/${String((r + 1) % 100).padStart(2, "0")}`;

const FUNKCJE: [RegExp, FunkcjaSztabu][] = [[/^asystent/, "asystent"], [/bramkarzy/, "bramkarzy"], [/przygotowania|kondycj/, "kondycja"], [/fizjo|masaż|lekarz/, "fizjo"], [/analityk/, "analityk"], [/skaut/, "skaut"]];
const funkcja = (rola: string): FunkcjaSztabu => FUNKCJE.find(([r]) => r.test(rola))?.[1] ?? "inna";

/** Osoby sztabu z DNA i budową ciała (pracownik ze stanu gry, gdy jest — ta sama twarz co w biurze i na ławce). */
export function sztabZdjecia(s: StanGry, z: ZdjecieDruzyny): SztabNaZdjeciu3D[] {
  const k = s.kluby[z.klubId];
  const pracownicy = Object.values(k?.sztab ?? {}).filter(Boolean) as Pracownik[];
  const moj = z.trener === s.trener;
  const [imT, ...nzT] = z.trener.split(" ");
  const trener: SztabNaZdjeciu3D = {
    klucz: moj ? "trener-moj" : `trener:${z.trener}`, imie: imT ?? "", nazwisko: nzT.join(" "), funkcja: "trener",
    dna: moj ? dnaOsoby("trener", s.trenerSeed ?? s.trener ?? "trener", s.trenerDna) : dnaOsoby("trener", z.trener),
    budowa: moj ? (() => { try { return budowaTreneraGracza(s); } catch { return undefined; } })() : undefined,
  };
  return [trener, ...z.sztab.map((o): SztabNaZdjeciu3D => {
    const p = pracownicy.find((x) => x.imie === o.imie && x.nazwisko === o.nazwisko);
    const id = p?.id ?? `${imieINazwisko(o)}`;
    let budowa; try { budowa = p ? budowaPracownika(p) : undefined; } catch { budowa = undefined; }
    return { klucz: `sztab:${id}`, imie: o.imie, nazwisko: o.nazwisko, funkcja: funkcja(o.rola), dna: dnaOsoby("sztab", id, p?.dna), budowa, wiek: p?.wiek, kraj: p?.kraj, pracownik: p };
  })];
}

/** Dane sceny: rzędy (trener i pierwszy asystent siedzą na skrajach pierwszego rzędu, reszta sztabu stoi po bokach środkowego). */
export function wejscieZdjecia3D(s: StanGry, z: ZdjecieDruzyny, rzedy: { tyl: OsobaNaZdjeciu[]; srodek: OsobaNaZdjeciu[]; przod: OsobaNaZdjeciu[] }, szerPx: number): WejscieZdjecia3D {
  const klub: Klub = s.kluby[z.klubId] ?? ({ id: z.klubId, nazwa: z.klubNazwa, poziom: 9 } as Klub);
  const k = kity(klub);
  const kol = barwyKlubu(klub.nazwa) as [string, string];
  let sm: ReturnType<typeof strojMeczu> | null = null;
  try { sm = strojMeczu(s, null, klub.id, { kit: k.pole[0], bezEdycji: true }); } catch { sm = null; }
  let sponsorzy; try { sponsorzy = sm?.reklamy.naKoszulce ?? sponsorzyStroju(s, klub); } catch { sponsorzy = undefined; }
  const zaw = (o: OsobaNaZdjeciu): MiejsceNaZdjeciu => ({ typ: "zawodnik", o, z: s.zawodnicy[o.id] });
  const sz = sztabZdjecia(s, z).map((p): MiejsceNaZdjeciu => ({ typ: "sztab", p }));
  const przodS = sz.slice(0, 2), srodekS = sz.slice(2);
  const lewo = <T,>(l: T[]) => l.filter((_, i) => i % 2 === 0), prawo = <T,>(l: T[]) => l.filter((_, i) => i % 2 === 1);
  let opaska; try { opaska = sm?.opaski(true); } catch { opaska = undefined; }
  const tyl = rzedy.tyl.map(zaw), srodek = [...lewo(srodekS), ...rzedy.srodek.map(zaw), ...prawo(srodekS)], przod = [...lewo(przodS), ...rzedy.przod.map(zaw), ...prawo(przodS)];
  let pilka; try { pilka = pilkaLigiKlubu(s, klub.id); } catch { pilka = undefined; }
  return {
    pilka,
    szer: Math.round(szerPx), wys: Math.round(szerPx * proporcjaZdjecia(tyl.length, srodek.length, przod.length)), klubNazwa: z.klubNazwa, podpisSezonu: sezTxt(z.sezon), podpisLigi: z.liga, herb: uriHerbu(klub), kolory: kol,
    pole: k.pole[0], bramkarz: k.bramkarz[0], sponsorzy, naszywki: sm?.projekt, opaskaKapitana: opaska, poziom: klub.poziom,
    stadion: { klubNazwa: klub.nazwa, nazwa: klub.stadion ?? "", pojemnosc: klub.pojemnosc ?? 500, zadaszenie: klub.obiekty?.zadaszenie ?? 0, poziom: klub.poziom ?? 9 },
    tyl, srodek, przod,
  };
}

/** Klucz obrazu: tylko to, co widać na zdjęciu (wersja sceny, wymiary, stroje, osoby z wyglądem) — inne zmiany stanu go nie psują. */
export function kluczZdjecia3D(we: WejscieZdjecia3D): string {
  const os = (m: MiejsceNaZdjeciu) => m.typ === "zawodnik"
    ? [m.o.id, m.o.numer, m.o.poz, m.o.kapitan ? 1 : 0, m.z?.dna, m.z?.wiek, m.z?.wzrost, m.z?.waga, m.z?.kraj, JSON.stringify(m.o.twarz ?? m.z?.twarz ?? ""), wizerunekPoDna(m.z?.dna)?.klucz ?? ""].join(",")
    : [m.p.klucz, m.p.funkcja, m.p.dna, m.p.budowa?.wzrost, m.p.budowa?.waga, m.p.wiek, wizerunekPoDna(m.p.dna)?.klucz ?? ""].join(",");
  const tekst = JSON.stringify([WERSJA_ZDJECIA_3D, we.szer, we.wys, we.klubNazwa, we.podpisSezonu, we.podpisLigi, we.kolory, we.pole, we.bramkarz, we.sponsorzy ?? null, we.naszywki ?? null, we.opaskaKapitana ?? null, we.herb ?? "", we.stadion ?? null, we.pilka ? [we.pilka.id, we.pilka.marka.id] : null,
    we.tyl.map(os), we.srodek.map(os), we.przod.map(os)]);
  let h1 = 2166136261, h2 = 5381;
  for (let i = 0; i < tekst.length; i++) { const c = tekst.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = (Math.imul(h2, 33) + c) | 0; }
  return `z3d${WERSJA_ZDJECIA_3D}-${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}-${tekst.length}`;
}
