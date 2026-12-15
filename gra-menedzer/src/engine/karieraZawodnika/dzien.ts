// Dzień po dniu w karierze zawodnika: ten sam kalendarz i silnik co kariera menedżera (dzien.ts: dalejDzien — świat, ligi,
// puchary, mecze klubu zawodnika symulowane silnikiem meczu), plus warstwa zawodnika: zajęcia 1:1, decyzja trenera, rejestr
// meczu (nota 1–10, gole, asysty, minuty), strażnik zawodnika, przełom sezonu (nowySezon) bez decyzji menedżerskich.
import type { StanGry, Zawodnik } from "../types";
import { dalejDzien, dzisiaj } from "../dzien";
import { nowySezon } from "../sezon";
import { statySezonu } from "../statystykiLigowe/odczyt";
import { LZ } from "../statystykiLigowe/typy";
import { nadajNumerNowemu } from "../swiat";
import type { DecyzjaTrenera, Druzyna, MeczZawodnika, RaportDnia } from "./typy";
import { dzisData, fmtData, isoData, kzStan, mojZawodnik, wpisDziennika } from "./wspolne";
import { decyzjaTrenera, kategoriaGry, powolanieZAkademii } from "./trener";
import { zajeciaDodatkowe } from "./trening";
import { opisNoty, suma, zamknijSezonStatystyk, zapiszMecz } from "./statystyki";
import { noweCeleSezonu, postepCelow } from "./cele";
import { WIEK_KONCA_AKADEMII, opisUmowy } from "./przepisy";
import { pilnujZawodnika, przeniesDoKlubu, zapamietajZawodnika } from "./straznik";
import { odm } from "../losuj";
import { asystentTaktyki } from "../generatorTaktyki";
import { autoSklad } from "../mecz";

/** Migawka liczników zawodnika przed dniem (różnica po dniu = jego mecz). */
interface Migawka { sezon: number; min: number; mecze: number; gole: number; asysty: number; zolte: number; mk: number; gk: number; jun?: { sezon: number; kat: string; m: number; g: number; a: number; oc: number } }
function migawka(s: StanGry, z: Zawodnik): Migawka {
  const r = statySezonu(s, z).razem;
  return { sezon: s.sezon, min: r[LZ.min], mecze: r[LZ.mecze], gole: r[LZ.gole], asysty: r[LZ.asysty], zolte: r[LZ.zolte], mk: z.meczeKariera ?? 0, gk: z.goleKariera ?? 0, jun: z.jun ? { ...z.jun } : undefined };
}

/** Pilnuje „menedżera” świata w trybie zawodnika: trener AI nie jest zwalniany, skład ustala asystent AUTO. */
function pilnujSwiata(s: StanGry) {
  s.taktyka.auto = true;
  if ((s.trenerKontraktDo ?? 0) < s.sezon + 2) s.trenerKontraktDo = s.sezon + 3;
  if (s.zarzad < 35) s.zarzad = 35;
  if (s.zwolniony) { s.zwolniony = false; s.powodWolny = undefined; }
  s.oferty = s.oferty.filter((o) => o.zawodnikId !== kzStan(s).zawodnikId); // transfery zawodnika — 2.0.2
  // Losowe nieobecności amatorów (praca, wesele, impreza — sezon.ts / generatorZywegoSwiata) nie dotyczą zawodnika gracza:
  // o swoim życiu decyduje gracz. Zostają powody formalne (badania, karta, zgłoszenie, kadra). Trener AI ustala skład od nowa.
  const id = kzStan(s).zawodnikId; const pw = s.niedostepni[id];
  if (pw && !/bada|kart|zgłosz|kadr|zgrupow|ITC|uprawn|licencj|lekar/i.test(pw)) {
    delete s.niedostepni[id];
    if (!s.okres) { try { if (!asystentTaktyki(s)) s.taktyka.sklad = autoSklad(s, s.mojKlub, s.taktyka.formacja); } catch { /* skład zostaje */ } }
  }
}

const wynikMeczu = (s: StanGry, w: { dom: string; gosc: string; gd: number; gg: number }) => {
  const dom = w.dom === s.mojKlub; const my = dom ? w.gd : w.gg, oni = dom ? w.gg : w.gd;
  return { dom, rywal: s.kluby[dom ? w.gosc : w.dom]?.nazwa ?? "rywal", wynik: `${my}:${oni}`, rezultat: (my > oni ? "W" : my < oni ? "P" : "R") as "W" | "R" | "P" };
};

/** Mecz seniorów dnia z perspektywy zawodnika (null = drużyna nie grała). */
function meczSeniorow(s: StanGry, z: Zawodnik, m0: Migawka, typDnia: string, kolejka0: number, xi0: boolean, lawka0: boolean, data: Date, decyzja?: DecyzjaTrenera): MeczZawodnika | null {
  let w: { dom: string; gosc: string; gd: number; gg: number } | undefined; let rozgrywki = "Liga";
  if (typDnia === "mecz") {
    const liga = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1];
    w = liga?.wyniki[kolejka0]?.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub);
    if (!w) for (const l of s.ligi) { w = l.wyniki[kolejka0]?.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub); if (w) break; }
  } else if (s.relacjaPuchar && s.relacjaPuchar.licznik === s.licznikDni) { w = s.relacjaPuchar.w; rozgrywki = s.relacjaPuchar.nazwa; }
  if (!w) return null;
  const r = statySezonu(s, z).razem; const ten = m0.sezon === s.sezon;
  let minuty = ten ? r[LZ.min] - m0.min : r[LZ.min];
  const zagral = (z.meczeKariera ?? 0) > m0.mk || minuty > 0;
  if (zagral && minuty <= 0) minuty = xi0 ? 90 : 20;
  const gole = Math.max(ten ? r[LZ.gole] - m0.gole : 0, (z.goleKariera ?? 0) - m0.gk);
  const asysty = ten ? Math.max(0, r[LZ.asysty] - m0.asysty) : 0;
  const kartki = ten ? Math.max(0, r[LZ.zolte] - m0.zolte) : 0;
  const rola: MeczZawodnika["rola"] = zagral ? (xi0 ? "XI" : "zLawki") : lawka0 ? "lawka" : decyzja && ["kontuzja", "zawieszenie", "zaMlody", "niedostepny"].includes(decyzja.status) ? "niedostepny" : "pozaKadra";
  const nota = zagral ? Math.max(1, Math.min(10, Math.round((z.ocenaMeczu ?? 6) * 10) / 10)) : null;
  return { data: fmtData(data), sezon: s.sezon, kolejka: kolejka0 + 1, rozgrywki, druzyna: "seniorzy", klubId: s.mojKlub, ...wynikMeczu(s, w), rola, minuty: Math.max(0, Math.round(minuty)), gole: Math.max(0, gole), asysty, kartki, nota, ...(nota != null ? { opisNoty: opisNoty(nota) } : {}) };
}

/** Mecz juniorów dnia (liga juniorów rozgrywana w kolejce seniorów — ligaJuniorow.ts). */
function meczJuniorow(s: StanGry, z: Zawodnik, m0: Migawka, data: Date, kolejka0: number, decyzja?: DecyzjaTrenera): MeczZawodnika | null {
  const mj = (s.meczeJun ?? []).filter((x) => x.sezon === s.sezon && x.kolejka === kolejka0);
  if (!mj.length) return null;
  const j = z.jun, p = m0.jun && j && m0.jun.sezon === j.sezon && m0.jun.kat === j.kat ? m0.jun : undefined;
  const zagral = !!j && j.sezon === s.sezon && j.m > (p?.m ?? 0);
  const kat = zagral ? j!.kat : (decyzja?.druzyna === "U17" ? "U17" : "U19");
  const m = mj.find((x) => x.kat === kat) ?? mj[0];
  const gole = zagral ? j!.g - (p?.g ?? 0) : 0, asysty = zagral ? j!.a - (p?.a ?? 0) : 0;
  const nota = zagral ? Math.round((j!.oc - (p?.oc ?? 0)) * 10) / 10 : null;
  return {
    data: fmtData(data), sezon: s.sezon, kolejka: kolejka0 + 1, rozgrywki: m.kat === "U17" ? "Liga juniorów U-17" : "Liga juniorów U-19", druzyna: m.kat as Druzyna, klubId: s.mojKlub,
    rywal: m.rywal, dom: m.dom, wynik: `${m.moje}:${m.ich}`, rezultat: m.moje > m.ich ? "W" : m.moje < m.ich ? "P" : "R",
    rola: zagral ? "XI" : z.kontuzja > 0 ? "niedostepny" : "lawka", minuty: zagral ? 90 : 0, gole, asysty, kartki: 0, nota, ...(nota != null ? { opisNoty: opisNoty(nota) } : {}),
  };
}

/** Morale i forma zawodnika po meczu (drobne, ponad to, co robi silnik). */
function poMeczu(s: StanGry, z: Zawodnik, m: MeczZawodnika) {
  if (m.nota != null) { z.morale = Math.max(0, Math.min(100, z.morale + (m.nota >= 7.5 ? 3 : m.nota >= 6.5 ? 1 : m.nota < 5.5 ? -2 : 0))); }
  else if (m.rola === "pozaKadra") z.morale = Math.max(0, z.morale - 1);
  const kz = kzStan(s);
  if (m.druzyna === "seniorzy" && m.minuty > 0 && !kz.debiutSeniorzy) {
    kz.debiutSeniorzy = { data: m.data, klub: s.kluby[m.klubId]?.nazwa ?? "", rywal: m.rywal };
    wpisDziennika(s, "🌟", `Debiut w seniorach! ${m.rozgrywki}: ${m.wynik} z ${m.rywal} — ${m.minuty} min, nota ${m.nota != null ? String(m.nota).replace(".", ",") : "—"}.`);
  }
}

/** Przejdź do następnego dnia kariery zawodnika. Zwraca raport dnia (UI pokazuje trening / mecz / decyzję trenera). */
export function dalejDzienZawodnika(s: StanGry): RaportDnia {
  const kz = kzStan(s);
  pilnujZawodnika(s); pilnujSwiata(s);
  if (s.koniecSezonu) return przelomSezonu(s);
  let z = mojZawodnik(s);
  const data = dzisData(s);
  const dz = s.okres ? null : dzisiaj(s);
  const typDnia = s.okres ? "okres" : dz!.typ;
  const meczowy = typDnia === "mecz" || typDnia === "puchar" || typDnia === "europa";
  if (kz.druzyna !== "seniorzy") kz.druzyna = kategoriaGry(s, z);
  const decyzja = meczowy || typDnia === "odprawa" ? decyzjaTrenera(s) : undefined;
  if (decyzja) kz.ostatniaDecyzja = decyzja;
  const m0 = migawka(s, z); const kolejka0 = s.kolejka;
  const xi0 = s.taktyka.sklad.includes(z.id), lawka0 = (s.taktyka.lawka ?? []).includes(z.id);
  const tyt = s.okres ? (s.okres.dzien < s.okres.dniUrlopu ? "Urlop" : "Okres przygotowawczy") : dz!.tytul;
  const trening = s.okres ? s.okres.dzien >= s.okres.dniUrlopu : typDnia === "trening";
  const akt = kz.planDni?.[isoData(data)] ?? kz.aktywnosc;
  if (kz.planDni) delete kz.planDni[isoData(data)];

  dalejDzien(s);

  pilnujZawodnika(s); pilnujSwiata(s);
  z = mojZawodnik(s);
  const wpisy: string[] = [];
  const raport: RaportDnia = { data: fmtData(data), typ: s.okres || typDnia === "okres" ? "okres" : (typDnia as RaportDnia["typ"]), tytul: tyt, wpisy, ...(decyzja ? { decyzja } : {}) };
  // mecz drużyny zawodnika
  let mecz: MeczZawodnika | null = null;
  if (meczowy) mecz = kz.druzyna === "seniorzy" ? meczSeniorow(s, z, m0, typDnia, kolejka0, xi0, lawka0, data, decyzja) : (typDnia === "mecz" ? meczJuniorow(s, z, m0, data, kolejka0, decyzja) : null);
  if (mecz) {
    zapiszMecz(s, mecz); poMeczu(s, z, mecz); raport.mecz = mecz; raport.typ = "mecz";
    wpisy.push(mecz.minuty > 0
      ? `⚽ ${mecz.rozgrywki}: ${mecz.dom ? "" : "@ "}${mecz.rywal} ${mecz.wynik} — ${mecz.rola === "XI" ? "w pierwszym składzie" : "wszedłeś z ławki"}, ${mecz.minuty} min${mecz.gole ? `, gole: ${mecz.gole}` : ""}${mecz.asysty ? `, asysty: ${mecz.asysty}` : ""}, nota ${String(mecz.nota ?? "—").replace(".", ",")} (${mecz.opisNoty ?? ""}).`
      : `🪑 ${mecz.rozgrywki}: ${mecz.rywal} ${mecz.wynik} — ${mecz.rola === "lawka" ? "cały mecz na ławce" : mecz.rola === "niedostepny" ? "nie mogłeś zagrać" : "poza kadrą meczową"}.`);
    if (mecz.minuty > 0 && (mecz.gole || (mecz.nota ?? 0) >= 8)) wpisDziennika(s, mecz.gole ? "⚽" : "⭐", `${mecz.rozgrywki}: ${mecz.wynik} z ${mecz.rywal}${mecz.gole ? ` — ${mecz.gole === 1 ? "gol" : `${mecz.gole} gole`}` : ""}, nota ${String(mecz.nota).replace(".", ",")}.`, data);
  }
  // zajęcia dodatkowe (po zajęciach drużyny)
  if (!meczowy) {
    const t = zajeciaDodatkowe(s, z, akt, trening);
    if (t) { raport.trening = t; wpisy.push(t.opis); }
    else if (trening) wpisy.push("Zajęcia z drużyną.");
    else wpisy.push(typDnia === "regeneracja" ? "Regeneracja po meczu." : s.okres ? "Przerwa w rozgrywkach." : "Dzień bez zajęć.");
  }
  // poniedziałek: trener pierwszego zespołu przegląda akademię
  if (!s.okres && (s.dzien ?? 0) === 0 && kz.druzyna !== "seniorzy" && powolanieZAkademii(s)) wpisy.push("⬆ Powołanie do pierwszego zespołu!");
  if (raport.decyzja && !mecz) wpisy.push(`🧑‍🏫 ${raport.decyzja.trener}: ${statusTekst(raport.decyzja)}.`);
  zapamietajZawodnika(s);
  return raport;
}

export function statusTekst(d: DecyzjaTrenera): string {
  return ({ XI: `pierwszy skład${d.pozycja ? ` (${d.pozycja.toLowerCase()})` : ""}`, lawka: "ławka rezerwowych", pozaKadra: "poza kadrą meczową", kontuzja: "leczysz uraz", zawieszenie: "pauza za kartki", zaMlody: "za młody na seniorów", niedostepny: "niedostępny" } as Record<string, string>)[d.status] ?? d.status;
}

/** Przełom sezonu w karierze zawodnika: rozliczenie celów, koniec wieku juniora, nowySezon świata, nowe cele i umowa. */
function przelomSezonu(s: StanGry): RaportDnia {
  const kz = kzStan(s); let z = mojZawodnik(s);
  const stary = s.sezon;
  const wyniki = postepCelow(s);
  (kz.celeHist ??= []).push({ sezon: stary, wyniki });
  const t = suma(kz.biezace.filter((w) => w.sezon === stary));
  wpisDziennika(s, "📊", `Sezon ${stary}/${String((stary + 1) % 100).padStart(2, "0")}: ${odm(t.mecze, "mecz", "mecze", "meczów")}, ${t.minuty} min, ${odm(t.gole, "gol", "gole", "goli")}, ${odm(t.asysty, "asysta", "asysty", "asyst")}${t.srNota != null ? `, średnia not ${t.srNota.toFixed(2).replace(".", ",")}` : ""}. Cele: ${wyniki.filter((w) => w.ok).length}/${wyniki.length}.`);
  zamknijSezonStatystyk(s);
  // koniec wieku juniora: silnik usuwa z akademii zawodników > 19 l. bez miejsca w kadrze — zawodnik idzie do seniorów
  if (kz.druzyna !== "seniorzy" && z.wiek >= WIEK_KONCA_AKADEMII) {
    if (!powolanieZAkademii(s, true)) przeniesDoKlubu(s, s.mojKlub, "seniorzy");
  }
  zapamietajZawodnika(s);
  nowySezon(s);
  pilnujZawodnika(s); pilnujSwiata(s);
  // klub wypadł z piramidy (wycofanie / rozgrywki spoza gry) — zawodnik szuka gry w najniższej klasie ścieżki (2.0.2: transfery)
  const wLidze = s.ligi.some((l) => l.kluby.includes(s.mojKlub));
  if (!wLidze) {
    const najn = s.ligi[s.ligi.length - 1];
    const cel = najn.kluby.find((id) => !s.kluby[id]?.rezerwaDla) ?? najn.kluby[0];
    przeniesDoKlubu(s, cel, kz.druzyna === "seniorzy" ? "seniorzy" : "seniorzy");
    wpisDziennika(s, "🧳", `Twój klub nie gra w tym sezonie w rozgrywkach — przechodzisz jako amator do klubu ${s.kluby[cel]?.nazwa ?? "klub"}.`);
  }
  z = mojZawodnik(s);
  if (kz.druzyna !== "seniorzy") kz.druzyna = kategoriaGry(s, z);
  // umowa: deklaracja gry amatora na sezon; umowa szkoleniowa trwa do 18. roku życia
  if (kz.umowa.do < s.sezon || kz.umowa.klubId !== s.mojKlub) {
    const typ = kz.druzyna !== "seniorzy" && s.kluby[s.mojKlub].poziom <= 4 && z.wiek < 18 ? "umowaSzkoleniowa" : "deklaracjaAmatora";
    const doS = typ === "umowaSzkoleniowa" ? s.sezon + Math.max(0, 18 - z.wiek) : s.sezon;
    kz.umowa = { typ, klubId: s.mojKlub, od: s.sezon, do: doS, opis: opisUmowy(typ, s.kluby[s.mojKlub].nazwa, doS) };
    wpisDziennika(s, "✍️", `${kz.umowa.opis}.`);
  }
  if (kz.druzyna === "seniorzy" && !z.numer) nadajNumerNowemu(s, s.kluby[s.mojKlub], z);
  kz.ovrStartSezonu = z.umiej;
  kz.cele = noweCeleSezonu(s);
  zapamietajZawodnika(s);
  return { data: fmtData(dzisData(s)), typ: "nowySezon", tytul: `Nowy sezon ${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}`, wpisy: [`Cele na sezon: ${kz.cele.map((c) => c.tekst).join("; ")}.`] };
}

/** „Szybki mecz”: przewija dni do najbliższego meczu drużyny zawodnika i go rozgrywa (silnik meczu). Zwraca raporty dni. */
export function doNastepnegoMeczu(s: StanGry, maxDni = 120): { raporty: RaportDnia[]; mecz?: MeczZawodnika } {
  const raporty: RaportDnia[] = [];
  for (let i = 0; i < maxDni; i++) {
    const r = dalejDzienZawodnika(s); raporty.push(r);
    if (r.mecz) return { raporty, mecz: r.mecz };
    if (r.typ === "nowySezon") break;
  }
  return { raporty };
}
