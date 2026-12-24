// Silnik rozmów: scena (miejsce, kto zaczyna, powitanie), tematy z faktów gry, drzewo dialogowe z eskalacją,
// dopytaniem i wątkiem pobocznym, odbiór odpowiedzi wg osobowości/zaufania/pamięci, skutki (morale, zaufanie,
// sympatia, szatnia, zarząd, kasa, prasa), zamknięcie i zapis w pamięci. Każda rozmowa ma ziarno
// (DNA osoby × data × licznik rozmów) i przechodzi przez strażnika unikalności.
import { zlMies } from "../przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import { tekstZnany } from "./unikat";
import { linieRozmowy } from "./rejestr";
import { haszDna, plecZImienia } from "../dna";
import { polski, rozumienie, tlumaczDla, jezykZawodnika, wypowiedz, type Kat } from "../jezyki";
import type { StanGry, Zawodnik } from "../types";
import { pauzaEmocji } from "./emocje";
import type { Ctx, DefOpcji, DefTematu, DefWezla } from "./definicje";
import { charakterDla, MARZENIA, SPOSOB_OPIS } from "./charakter";
import { GRAM_OSOBISTE, TEMATY_OSOBISTE, tematyUkryte } from "./tematyOsobiste";
import { Generator, pamiecGlobalna, popraw, type Gramatyka, type WartoscSlotu } from "./gramatyka";
import { slotyKontekstu, zbudujKontekst, type Kontekst } from "./kontekst";
import { czy, losGry, losZ, tasujL, wazone, wez, type Los } from "./los";
import { imieP, klubP, ksywka, nazwiskoP, odmL, rozbierzKlub, slownie, zdrobnienie } from "./odmiana";
import {
  czyKsztaltSwiezy, dodajEcho, dodajFakt, ile, kiedy, kolNr, ksztalt, otwarcieZbytPodobne, pamiecOsoby, swiezeEcha, usunFakt, zaliczTemat, zapamietaj, zmienRelacje,
  zapewnijPamiecRozmow, zapiszKsztalt, zapiszOtwarcie, zmienSympatie, zmienSzatnie, sympatia, type Echo,
} from "./pamiec";
import { biernikPani, gwara, intencjaZEmocji, lamanyPolski, naKobiete, naPania, polamPolski, przeklenstwo, wtracenia, zawahania } from "./styl";
import { GRAM_SZTAB, TEMATY_SZTAB } from "./tematySztab";
import { GRAM_ZAWODNIK, TEMATY_ZAWODNIK } from "./tematyZawodnik";
import { GRAM_KADRA, TEMATY_KADRA } from "./tematyKadry";
import type { Bilans, Emocja, Kwestia, Odbior, OpcjaDialogu, Rozmowca, Scena, Skutki, TonOdp, Wezel } from "./typy";
import { GODZINY, MIEJSCA, POWITANIA, PRZERYWACZE, REJESTRY, SMALLTALK, WSPOLNE, ZAMKNIECIA, type Miejsce, type TypPowitania, type TypZamkniecia } from "./wspolne";

export const WSZYSTKIE_TEMATY: DefTematu[] = [...TEMATY_ZAWODNIK, ...TEMATY_SZTAB, ...TEMATY_OSOBISTE, ...TEMATY_KADRA];
const tematPoId = (id: string) => WSZYSTKIE_TEMATY.find((t) => t.id === id);

const cl = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v));

// ——— gramatyka scalona (cache wg rejestru) ———
const cacheGram = new Map<string, Gramatyka>();
function gramatykaDla(rej: keyof typeof REJESTRY): Gramatyka {
  let g = cacheGram.get(rej);
  if (!g) { g = { ...WSPOLNE, ...SMALLTALK, ...PRZERYWACZE, ...GRAM_ZAWODNIK, ...GRAM_SZTAB, ...GRAM_OSOBISTE, ...GRAM_KADRA, ...DIALOG, ...REJESTRY[rej] }; cacheGram.set(rej, g); }
  return g;
}

/** Jak rozmówca zwraca się do trenera (z płcią trenera). */
function zwrotDoTrenera(kod: string, plecTrenera: "M" | "K"): string {
  if (plecTrenera === "M") return kod;
  return ({ trenerze: "pani trener", "panie trenerze": "pani trener", trener: "pani trener", szefie: "szefowo", coach: "coach" } as Record<string, string>)[kod] ?? "pani trener";
}
/** Jak trener zwraca się do rozmówcy. */
function zwrotDoNpc(r: Rozmowca): string {
  const n = r.dna % 7;
  switch (r.rola) {
    case "zawodnik": return n < 3 ? zdrobnienie(r.imie, n) : n < 5 ? ksywka(r.imie, r.nazwisko, n) : r.kraj && r.kraj !== "Polska" ? r.imie : (n === 5 ? r.nazwisko : zdrobnienie(r.imie, 0));
    case "prezes": return r.plec === "K" ? "pani prezes" : n < 4 ? "prezesie" : "panie prezesie";
    case "lekarz": return zdrobnienie(r.imie, n);
    case "agent": return r.plec === "K" ? `pani ${r.imie}` : `panie ${imieP(r.imie, "W", "M") ?? r.imie}`;
    case "dziennikarz": return r.plec === "K" ? "pani redaktor" : "panie redaktorze";
    default: return zdrobnienie(r.imie, n);
  }
}
function zZ(nazwa: string | null | undefined): string | null { if (!nazwa) return null; return (/^(s|z|ś|ż|ź)[^aeiouyąęó]/i.test(nazwa) || /^mn/i.test(nazwa) ? "ze " : "z ") + nazwa; }
function czasDni(d: number): string {
  if (d <= 0) return "kilka dni";
  if (d <= 10) return `${slownie(d, "m")} ${odmL(d, "dzień", "dni", "dni")}`;
  const t = Math.round(d / 7);
  if (t <= 6) return `${t === 1 ? "tydzień" : slownie(t, "m") + " " + odmL(t, "tydzień", "tygodnie", "tygodni")}`;
  const m = Math.round(d / 30);
  return m <= 1 ? "miesiąc" : `${slownie(m, "m")} ${odmL(m, "miesiąc", "miesiące", "miesięcy")}`;
}
function czasMies(m: number): string {
  if (m <= 1) return "za miesiąc";
  if (m === 6) return "za pół roku";
  if (m === 12) return "za rok";
  return `za ${slownie(m, "m")} ${odmL(m, "miesiąc", "miesiące", "miesięcy")}`;
}
const PORZ_MS = ["pierwszym", "drugim", "trzecim", "czwartym", "piątym", "szóstym", "siódmym", "ósmym", "dziewiątym", "dziesiątym", "jedenastym", "dwunastym", "trzynastym", "czternastym", "piętnastym", "szesnastym", "siedemnastym", "osiemnastym", "dziewiętnastym", "dwudziestym"];
const POZ_OPIS: Record<string, string> = { BR: "bramkarz", OBR: "obrońca", POM: "pomocnik", NAP: "napastnik", LO: "lewy obrońca", PO: "prawy obrońca", SO: "stoper", DP: "defensywny pomocnik", SP: "środkowy pomocnik", OP: "ofensywny pomocnik", LS: "lewoskrzydłowy", PS: "prawoskrzydłowy", DN: "cofnięty napastnik", LP: "lewy pomocnik", PP: "prawy pomocnik", LWA: "lewy wahadłowy", PWA: "prawy wahadłowy" };

/** Sloty osoby w przypadkach: {X}, {XB}, {XD}, {XC}, {XN}, {XMs}. */
function slotyOsoby(pref: string, z: { imie: string; nazwisko: string; kraj?: string } | undefined, plec: "M" | "K" = "M"): Record<string, WartoscSlotu> {
  if (!z) return {};
  const im = (p: "D" | "C" | "B" | "N" | "Ms") => { const a = imieP(z.imie, p, plec), b = nazwiskoP(z.nazwisko, p, plec); return a && b ? `${a} ${b}` : null; };
  return { [pref]: `${z.imie} ${z.nazwisko}`, [pref + "D"]: () => im("D"), [pref + "C"]: () => im("C"), [pref + "B"]: () => im("B"), [pref + "N"]: () => im("N"), [pref + "Ms"]: () => im("Ms"), [pref + "Nazw"]: z.nazwisko };
}

function slotyRozmowy(s: StanGry, r: Rozmowca, kx: Kontekst, cel: Record<string, string>, plecTrenera: "M" | "K"): Record<string, WartoscSlotu> {
  const k = slotyKontekstu(kx);
  const z = kx.z;
  const sztab = s.kluby[s.mojKlub]?.sztab ?? {};
  const kierownik = `kierownik ${(haszDna("kierownik:" + s.mojKlub) % 2) ? "Zbyszek" : "Mirek"}`;
  const o: Record<string, WartoscSlotu> = {
    ...k,
    zOst: zZ(k.ostRywalN as string), zNast: zZ(k.nastRywalN as string),
    zwrot: zwrotDoTrenera(r.os.zwrot, plecTrenera), zdrob: zwrotDoNpc(r), imie: r.imie, nazwisko: r.nazwisko,
    wtr1: r.os.wtracenia[0], wtr2: r.os.wtracenia[1] ?? r.os.wtracenia[0],
    rozmowcaPelne: `${r.imie} ${r.nazwisko}${r.opis ? ` (${r.opis})` : ""}`,
    asystentImie: r.rola === "asystent" ? null : sztab.asystent ? zdrobnienie(sztab.asystent.imie) : "asystent", kierownikImie: r.rola === "kierownik" ? null : kierownik,
    hej: r.rola === "zawodnik" && r.wiek < 28 && (r.os.rejestr === "potoczny" || r.os.rejestr === "prosty") ? "[Siema|Cześć|Dzień dobry]" : ["prezes", "agent", "dziennikarz", "lekarz"].includes(r.rola) ? "Dzień dobry" : "[Dzień dobry|Cześć]",
    doZobaczenia: r.rola === "zawodnik" ? "[Do jutra.|Widzimy się na treningu.|Nie zawiodę.]" : r.rola === "prezes" ? "[Powodzenia w sobotę.|Będę na trybunie.|Trzymam kciuki.]" : r.rola === "agent" ? "[Będziemy w kontakcie.|Odezwę się.]" : "[Do jutra.|Widzimy się na zajęciach.|To do roboty.]",
    klubC: klubP(kx.klub, kx.miasto, "C"),
    pozycjaM: ["pierwsze", "drugie", "trzecie", "czwarte", "piąte", "szóste", "siódme", "ósme", "dziewiąte", "dziesiąte", "jedenaste", "dwunaste", "trzynaste", "czternaste", "piętnaste", "szesnaste", "siedemnaste", "osiemnaste"][kx.pozycja - 1] ?? null,
    pozycjaMs: PORZ_MS[kx.pozycja - 1] ?? `${kx.pozycja}.`,
    prezesNastroj: s.zarzad >= 70 || kx.strefa === "awans" ? "[Jestem zadowolony, ale apetyt rośnie.|Ludzie w mieście są zachwyceni — oby tak dalej.|Na meczach coraz więcej ludzi.]" : s.zarzad < 45 || kx.strefa === "spadek" || kx.strefa === "dol" ? "[Cierpliwość zarządu nie jest z gumy.|Ludzie w mieście gadają, a ja muszę coś odpowiadać.|Sponsor pyta, czy to ma sens.]" : "[Nie jest źle, ale nie jest też dobrze.|Muszę wiedzieć, czy idziemy w dobrą stronę.|Środek tabeli nikogo nie rozgrzewa.]",
    godzina: kx.szczebel === "amator" ? wez(losGry, ["17:30", "18:00", "18:30", "19:00"]) : wez(losGry, GODZINY),
    celZarzadu: s.cel, celZarzaduKrotko: celZarzaduKrotko(s.cel),
    strataLiczba: String(9 + (haszDna(String(kx.kolejka)) % 9)),
    wiek: r.wiek,
    poraOpis: ({ zima: "[Na zewnątrz sypie śnieg.|Mróz szczypie w uszy.|Szyby zaparowane od zimna.|Z dachu kapie roztopiony śnieg.]", wiosna: "[Pachnie świeżo skoszoną trawą.|Kwietniowe słońce przebija się przez chmury.|Za płotem kwitną mirabelki.]", lato: "[Upał nie odpuszcza nawet wieczorem.|Muchy brzęczą przy oknie.|Asfalt na parkingu jeszcze grzeje.]", jesien: "[Liście zalegają przy bandach.|Mgła wisi nad boiskiem.|Robi się szaro już po siedemnastej.|Wiatr szarpie flagami przy trybunie.]" } as Record<string, string>)[kx.poraRoku],
    wyzejCel: kx.poziom === 1 ? "[grę za granicą|reprezentację|dużo więcej niż polska liga]" : kx.poziom <= 3 ? "[Ekstraklasę|grę na najwyższym poziomie]" : "[wyższą ligę|grę kilka szczebli wyżej]",
  };
  if (z) Object.assign(o, {
    mecze: z.mecze ? `${z.mecze} ${odmL(z.mecze, "mecz", "mecze", "meczów")}` : null,
    meczeZdanie: z.mecze === 0 ? "[[@W tym sezonie nie zagrałem jeszcze ani minuty.|W tym sezonie nie mam jeszcze ani minuty.|W tym sezonie jeszcze ani minuty na boisku.|Ani minuty w tym sezonie, jeszcze ani jednej.]|Zero meczów w tym sezonie. Zero.]" : z.mecze <= 3 ? `[${z.mecze === 1 ? "Jeden mecz" : slownie(z.mecze) + " mecze"} w sezonie to dla mnie za mało.|Zagrałem ${z.mecze === 1 ? "raz" : slownie(z.mecze) + " razy"} — i to w końcówkach.]` : `Uzbierałem ${z.mecze} ${odmL(z.mecze, "mecz", "mecze", "meczów")}, ale głównie ogony.`, gole: `${z.gole} ${odmL(z.gole, "gol", "gole", "goli")}`,
    gol: kx.ostatni?.gole ? (kx.ostatni.gole === 1 ? "[Gol|Bramka|Trafienie] w sobotę" : `${slownie(kx.ostatni.gole, kx.ostatni.gole === 2 ? "m" : "m")} gole w sobotę`) : null,
    kontuzjaCzas: z.kontuzjaDni > 0 ? czasDni(z.kontuzjaDni) : null, urazTyp: z.urazTyp ?? null,
    kontraktZa: czasMies(Math.max(1, z.kontraktMies)), kontraktIle: czasMies(Math.max(1, z.kontraktMies)).replace(/^za /, ""),
    kontraktZostalo: (() => { const m = Math.max(1, z.kontraktMies); const ile = czasMies(m).replace(/^za /, ""); return m === 1 ? `został mi ${ile}` : m >= 2 && m <= 4 ? `zostały mi ${ile}` : `zostało mi ${ile}`; })(),
    samopoczucieOtw: z.morale < 40 ? "[Szczerze? Ostatnio coś mi ciąży.|Nie najlepiej, nie będę ściemniał.|Bywało lepiej.] [Atmosfera nie ta.|Czuję się trochę z boku.|Głowa nie tam, gdzie trzeba.]" : z.morale > 72 ? "[Jest świetnie!|Dobrze mi tu.|Najlepiej od dawna.] [[@Czuję, że jestem na swoim miejscu.|Czuję, że tu jest moje miejsce.|Mam poczucie, że trafiłem na swoje miejsce.|Czuję się tu jak u siebie.]|Fajna ekipa, fajny klub.]" : "[Jest w porządku.|Dobrze, nie narzekam.|Jakoś leci.] [Może być lepiej, ale jest okej.|Chłopaki fajni, <a:trener|trenerka>… też.]", pensja: `${Math.round(z.pensja).toLocaleString("pl-PL")} zł`,
    praca: z.praca ?? null, dojazd: z.dojazdKm ? `${z.dojazdKm} km` : null, rodzina: z.rodzina ?? null,
    zaint1: z.zainteresowani[0] ? rozbierzKlub(z.zainteresowani[0]).rdzen : null, zaint1D: z.zainteresowani[0] ? klubP(z.zainteresowani[0], undefined, "D") : null, zaint1N: z.zainteresowani[0] ? klubP(z.zainteresowani[0], undefined, "N") : null,
  });
  // cel rozmowy (zawodnik, o którym mowa)
  const cz = cel.zaw ? s.zawodnicy[cel.zaw] : undefined;
  if (cz) {
    const so = { ...slotyOsoby("cel", cz), zCelN: () => { const n = imieP(cz.imie, "N"), m = nazwiskoP(cz.nazwisko, "N"); return n && m ? zZ(`${n} ${m}`) : null; } };
    Object.assign(o, so, {
      cel: `${cz.imie} ${cz.nazwisko}`, celWiek: cz.wiek, celPoz: POZ_OPIS[cz.pozS ?? cz.poz] ?? "zawodnik", celKond: Math.round(cz.kondycja),
      celUraz: cz.uraz?.typ ?? (cz.kontuzja > 0 ? "uraz" : null), celDni: cz.kontuzja > 0 ? czasDni(Math.max(1, cz.kontuzja * 7)) : null,
    });
  }
  if (cel.srKond) o.srKond = cel.srKond;
  // v2: szczegóły tematów własnych (s_*) i osoby z relacji w szatni (kumpel / wrog)
  for (const [k, v] of Object.entries(cel)) if (k.startsWith("s_")) o[k] = v;
  for (const pref of ["kumpel", "wrog"] as const) {
    const x = cel[pref] ? s.zawodnicy[cel[pref]] : undefined;
    if (x) { Object.assign(o, slotyOsoby(pref, x)); o["z" + pref.charAt(0).toUpperCase() + pref.slice(1) + "N"] = () => { const n = imieP(x.imie, "N"), m = nazwiskoP(x.nazwisko, "N"); return n && m ? zZ(`${n} ${m}`) : null; }; }
  }
  return o;
}

// ——— wypowiedzi ———
/** Wydziel didaskalia: „(odwraca wzrok) Tekst” → gest + tekst. */
function didaskalia(t: string): { tekst: string; gest?: string } {
  const gesty: string[] = [];
  let tekst = t.replace(/\(([^()]{2,80})\)|\*([^*]{2,60})\*/g, (_, a, b) => { gesty.push((a ?? b).trim()); return " "; });
  tekst = popraw(tekst);
  return { tekst, gest: gesty.length ? gesty.join("; ").replace(/^\p{Lu}/u, (x) => x.toLowerCase()) : undefined };
}
const GESTY: Partial<Record<Emocja, string[]>> = {
  zlosc: ["uderza dłonią w stół", "zaciska szczękę", "podnosi głos", "wstaje gwałtownie"],
  frustracja: ["przeczesuje włosy dłonią", "kręci głową", "wzdycha ciężko", "patrzy w sufit"],
  smutek: ["patrzy w podłogę", "zwiesza ramiona", "milknie na chwilę"],
  rozczarowanie: ["odwraca wzrok", "uśmiecha się krzywo", "wzrusza ramionami"],
  niepewnosc: ["drapie się po karku", "bawi się zamkiem bluzy", "unika wzroku"],
  zawstydzenie: ["czerwieni się", "uśmiecha się nerwowo", "spuszcza głowę"],
  radosc: ["szeroko się uśmiecha", "klaszcze w dłonie", "prostuje się"],
  wdziecznosc: ["kiwa głową z wdzięcznością", "kładzie dłoń na sercu"],
  duma: ["unosi brodę", "prostuje plecy"],
  ulga: ["wypuszcza powietrze", "rozluźnia ramiona"],
  ironia: ["unosi brew", "parska krótkim śmiechem"],
  chlod: ["krzyżuje ręce na piersi", "patrzy chłodno"],
  rozbawienie: ["parska śmiechem", "kręci głową z uśmiechem"],
  determinacja: ["zaciska pięść", "patrzy prosto w oczy"],
  niepokoj: ["przestępuje z nogi na nogę", "zerka na drzwi"],
};

function wypowiedzNpc(c: Ctx, szablony: readonly string[], emocja: Emocja, o: { przerywa?: boolean; bezStylu?: boolean; intencja?: string; ogon?: "fakt" | "reakcja" } = {}): Kwestia | null {
  let raw = c.gN.jedno(szablony, "npc");
  if (raw != null && o.ogon && c.r.rola === "zawodnik" && raw.length < 140 && czy(c.los, o.ogon === "fakt" ? 0.3 + c.r.os.gadatliwosc * 0.3 : 0.25 + c.r.os.gadatliwosc * 0.2)) {
    const og = c.gN.jedno([o.ogon === "fakt" ? "#ogonFaktu#" : "#ogonReakcji#"], "ogon");
    if (og) raw = popraw(raw + " " + og);
  }
  if (raw == null || !raw.trim()) return null;
  let rawE = raw;
  const tag = rawE.match(/^~(\p{L}+)~\s*/u);
  if (tag) { emocja = tag[1] as Emocja; rawE = rawE.slice(tag[0].length); }
  const { tekst: t0, gest: g0 } = didaskalia(rawE);
  let tekst = t0;
  const os = c.r.os;
  if (!o.bezStylu && os.polski >= 80) {
    const przedW = tekst;
    if (emocja !== "zlosc") tekst = wtracenia(tekst, os, c.los);
    tekst = gwara(tekst, os, c.los);
    if (tekst === przedW) tekst = zawahania(tekst, emocja, os, c.los);
    tekst = przeklenstwo(tekst, emocja, os, c.los, c.publicznie);
    tekst = popraw(tekst);
    tekst = stylCharakteru(c, tekst, emocja);
  }
  if (c.gN.pa === "K") tekst = naPania(biernikPani(tekst));
  if (c.r.plec === "K") tekst = naKobiete(tekst);
  let gest = g0;
  if (!gest && czy(c.los, 0.45)) { const g = GESTY[emocja]; if (g) gest = wez(c.los, g); }
  const k: Kwestia = { kto: "npc", tekst, emocja, gest, pauza: pauzaEmocji(emocja, os.gadatliwosc), przerywa: o.przerywa };
  // cudzoziemiec: łamany polski albo przez tłumacza
  if (os.polski < 55 && c.r.z) {
    if (os.polski >= 25) { k.tekst = polamPolski(tekst, os.polski, c.los); if (k.tekst !== tekst && (k.tekst.length > 90 || czy(c.los, 0.25))) k.tlumaczenie = tekst; if (k.tekst.length > 110) k.tekst = lamanyPolski(o.intencja ?? intencjaZEmocji(emocja), c.los); }
    else {
      const KAT: Record<string, Kat[]> = { zgoda: ["ok", "tak", "postaram"], radosc: ["dziekuje", "gotowy", "zostac"], zal: ["zly", "nie"], zlosc: ["nie", "zly"], pytanie: ["nierozumiem", "ok"], zart: ["tak", "pizza"], pozegnanie: ["tak", "gotowy"], prosba: ["gotowy", "lawka"], kontuzja: ["postaram", "zly"], powitanie: ["ok", "tak"] };
      const w = wypowiedz(c.s, c.r.z, tekst, { kat: wez(c.los, KAT[o.intencja ?? intencjaZEmocji(emocja)] ?? KAT.zgoda), ton: emocjaWalencja(emocja) >= 0 ? "plus" : "minus" });
      k.tekst = w.tekst; k.tlumaczenie = tekst; k.glos = w.glos; k.tlumacz = w.tlumaczNazwa ?? (tlumaczDla(c.s, jezykZawodnika(c.r.z)) ? "tłumacz" : undefined);
    }
  }
  return k;
}
/** v2: sposób mówienia z charakteru (konkretny skraca, gawędziarz robi dygresje, nerwus podnosi głos, żartowniś dorzuca uśmiech) i osobiste powiedzonka. */
function stylCharakteru(c: Ctx, t: string, e: Emocja): string {
  if (c.r.rola === "dziennikarz" || c.r.rola === "agent") return t;
  let ch; try { ch = charakterDla(c.s, c.r); } catch { return t; }
  const zd = t.split(/(?<=[.!?…])\s+/);
  // konkretny / cichy: długie wypowiedzi skraca (bez wstępu — zostaje sedno: pierwsze i dwa ostatnie zdania)
  if ((ch.sposob === "konkretny" || ch.sposob === "cichy") && zd.length >= 4 && czy(c.los, ch.sposob === "cichy" ? 0.6 : 0.45)) t = [zd[0], ...zd.slice(-2)].join(" ");
  if (ch.sposob === "cichy" && czy(c.los, 0.3)) t = t.replace(/,\s/, "… ");
  if (ch.sposob === "gawedziarz" && t.length > 50 && !t.includes("?") && !/(?<!\p{L})Ale(?!\p{L})/u.test(t) && czy(c.los, 0.14)) { const d = c.gN.jedno(["#dygresja#"], "dyg"); if (d) t = t + " " + d; }
  if (ch.sposob === "nerwus" && (e === "zlosc" || e === "frustracja" || e === "niepokoj") && czy(c.los, 0.45)) t = t.replace(/\.(\s|$)/, "!$1");
  if (ch.sposob === "ironista" && (e === "chlod" || e === "rozczarowanie") && czy(c.los, 0.3)) t = wez(c.los, ["No pięknie. ", "Ależ oczywiście. ", "Jasne, jasne. "]) + t;
  if (!c.powUz && t.length > 25 && e !== "zlosc" && czy(c.los, 0.05 + c.r.os.gadatliwosc * 0.08)) { const p = c.gN.rozwin(wez(c.los, ch.powiedzonka)); if (p) { t = t + " " + p; c.powUz = true; } }
  if (ch.sposob === "zartownis" && emocjaWalencja(e) >= 0 && !/[😄😆]/u.test(t) && czy(c.los, 0.18)) t = t + " 😄";
  return popraw(t);
}
const emocjaWalencja = (e: Emocja) => (["radosc", "duma", "ulga", "wdziecznosc", "rozbawienie", "determinacja"].includes(e) ? 1 : ["neutralna", "zaskoczenie"].includes(e) ? 0 : -1);

/** Trener mówi „per pani” do kobiety na stanowisku (prezes, agentka, dziennikarka). */
function formalnaK(c: Ctx, t: string): string {
  if (c.r.plec !== "K" || !["prezes", "agent", "dziennikarz"].includes(c.r.rola)) return t;
  return naPania(biernikPani(t.replace(/(?<!\p{L})[Pp]anie prezesie(?!\p{L})/gu, "Pani prezes").replace(/(?<!\p{L})([Pp])rezesie(?!\p{L})/gu, "$1ani prezes")));
}
function wypowiedzTrenera(c: Ctx, szablony: readonly string[]): Kwestia | null {
  const raw = c.gT.jedno(szablony, "trener");
  if (raw == null) return null;
  const d = didaskalia(raw);
  const gest = d.gest;
  const tekst = formalnaK(c, c.gT.pm === "K" ? naKobiete(d.tekst) : d.tekst);
  return { kto: "trener", tekst, emocja: "neutralna", gest };
}
function narracja(c: Ctx, szablony: readonly string[]): Kwestia | null {
  // sesja 7: opis sceny widzi gracz (trener) — pamięć narracji po jego DNA, nie rozmówcy (ten sam gabinet nie opisany 70 razy tak samo)
  const raw = c.gN.dla({ osoba: c.gT.osoba }).jedno(szablony, "narr");
  if (raw == null) return null;
  return { kto: "narrator", tekst: popraw(raw.replace(/^\(|\)$/g, "")), emocja: "neutralna" };
}

// ——— dialog: węzły generyczne (eskalacja, dopytanie, poboczny) ———
const DIALOG: Gramatyka = {
  eskalacjaOgolna: ["[Wie pan co? Mam dość takich tekstów!|Serio? Tak pan to załatwia?|[@Nie, tak się ze mną nie rozmawia!|Nie, w ten sposób się ze mną nie rozmawia!|Tak to się ze mną nie gada!|Nie, tym tonem to nie!]|To jest jakiś żart?!] [[@Ja tu traktuję sprawę poważnie.|Dla mnie to poważna sprawa.|Ja do tego podchodzę na serio.|Ja tu mówię poważnie.]|[@Nie jestem dzieciakiem z juniorów.|Nie jestem już juniorem.|Nie mam piętnastu lat.|Nie jestem chłopcem do pouczania.]|[@Oczekiwałem rozmowy, a nie kazania.|Przyszedłem pogadać, a nie słuchać kazań.|Liczyłem na rozmowę, nie na wykład.|Chciałem rozmawiać, a dostaję kazanie.]]"],
  deeskaluj: ["[Spokojnie.|Hej, hej.|Usiądź.|Oddychaj.] [Porozmawiajmy jak dorośli ludzie.|Nikt tu z nikim nie walczy.|Rozumiem, że jesteś wkurzony — ja też bym był.|Krzykiem nic nie załatwimy.]"],
  twardo: ["[Dość.|Stop.|Koniec.] [Nie podnoś na mnie głosu.|Wyjdź i ochłoń.|Jeszcze jedno słowo i trenujesz z rezerwami.|W tym gabinecie się nie krzyczy.]"],
  ustap: ["[Dobra.|Okej, słyszę cię.|Masz trochę racji.] [Przemyślę to jeszcze raz.|Może faktycznie przesadziłem.|Dam ci szansę, żebyś mi udowodnił, że się mylę.]"],
  poDeeskalacji: ["[…Przepraszam, poniosło mnie.|Dobra… sorry, {zwrot}.|(oddycha ciężko) No dobra.|Przepraszam. To nie do pana.] [Po prostu mi zależy.|Nerwy.|[@Ostatnio wszystko mnie wkurza.|Ostatnio wszystko mnie denerwuje.|Ostatnio byle co mnie wkurza.|Ostatnio wszystko działa mi na nerwy.]]"],
  bezDeeskalacji: ["[Nie, nie uspokoję się!|Łatwo panu mówić!|Nie będę spokojny!] [Mam tego dość.|[@Pogadamy, jak pan zacznie mnie słuchać.|Pogadamy, jak mnie pan zacznie słuchać.|Porozmawiamy, jak pan mnie wysłucha.|Wrócimy do tego, jak pan zacznie mnie słuchać.]]"],
  poTwardo: ["[Dobra.|Jasne. Jak pan chce.|Rozumiem.|…] [Nie ma sprawy.|Zapamiętam.|]"],
  poUstapieniu: ["[No… dzięki.|Dobra. Tylko tego chciałem.|To jest jakaś rozmowa.] [Nie zawiodę.|Zobaczy pan.|Dzięki, że pan wysłuchał.]"],
  wymijajaco: ["[Zobaczymy.|Wszystko zależy od treningów.|Nie mogę ci nic obiecać.|Będę patrzył na cały tydzień.]"],
  szczerze: ["[Szczerze? Na dziś nie jesteś w planach na sobotę.|Powiem wprost: jesteś trzeci w kolejce.|Uczciwie — musisz jeszcze sporo poprawić.]"],
  poKonkret: ["[No. To rozumiem.|Dzięki. Tego potrzebowałem.|Konkret. Dzięki, {zwrot}.]"],
  poWymijajaco: ["[Czyli nic.|Znowu „zobaczymy”.|Rozumiem… czyli nie.|Jasne. Jak zawsze.]"],
  poSzczerze: ["[Przynajmniej uczciwie.|Dobra. Wolę to niż ściemę.|Hm. Okej. Dzięki za szczerość.]"],
  poSzczerzeZle: ["[Super. Dzięki.|No to pięknie.|Trzeci w kolejce… ładnie.] [To ja już wiem, co mam robić.|Zapamiętam.]"],
  wstepPoboczny: ["[A jeszcze jedno…|Skoro już tu jestem…|Aha, i jeszcze…|Zanim wyjdę —|I jeszcze jedna sprawa.|[@Jeszcze jedno, skoro rozmawiamy…|Skoro już rozmawiamy, to jeszcze jedno…|Jeszcze jedna rzecz, skoro już siedzimy…|Jak już rozmawiamy, to jeszcze jedno…]|Przy okazji, trenerze…|Mam jeszcze małą sprawę.|Nie zajmę dużo czasu, ale…|Póki pana łapię —]"],
  eskalacjaOf: ["[To jest jakiś żart?!|Proszę mi nie grozić!|Tak się nie rozmawia z partnerem!] [Mój klient się o tym dowie.|Zanotowałem to sobie.|Oczekiwałem profesjonalizmu.]"],
  deeskalujOf: ["[Spokojnie.|Proszę się nie unosić.|Chwileczkę.] [Porozmawiajmy rzeczowo.|Krzykiem nic nie załatwimy.|Obu stronom zależy na tym samym.]"],
  twardoOf: ["[Proszę nie podnosić głosu.|Ta rozmowa jest skończona.|Nie będę tego słuchał w ten sposób.] [Do widzenia.|Wrócimy do tematu, jak emocje opadną.|]"],
  echoObietnica: ["[Słyszałem, że {echo} dostał od <a:pana|pani> słowo, że zagra.|[@Chłopaki mówią, że {echo} ma od <a:pana|pani> obietnicę gry.|W szatni mówią, że {echo} ma od <a:pana|pani> obietnicę gry.|Podobno {echo} dostał od <a:pana|pani> obietnicę, że zagra.|Chłopaki gadają, że {echo} ma od <a:pana|pani> słowo, że zagra.]] [[@To ja też chciałbym wiedzieć, na czym stoję.|To ja też chcę wiedzieć, na czym stoję.|Ja też chciałbym wiedzieć, jak to u mnie wygląda.|To niech pan i mnie powie, na czym stoję.]|Nie żebym zazdrościł, ale…|[@Każdy by chciał takiej rozmowy.|Każdy chciałby takiej rozmowy.|Każdy by chciał tak porozmawiać z trenerem.|Takiej rozmowy każdy by chciał.]]"],
  echoAwantura: ["[[@Cała szatnia słyszała, jak było z {echoN}.|Cała szatnia wie, jak było z {echoN}.|W szatni wszyscy słyszeli, jak było z {echoN}.|Wszyscy w szatni słyszeli tę historię z {echoN}.]|[@Słyszeliśmy tę rozmowę z {echoN} przez ścianę.|Przez ścianę było słychać tę rozmowę z {echoN}.|Słyszeliśmy przez ścianę, jak było z {echoN}.|Rozmowę z {echoN} było słychać przez ścianę.]] [Trochę nas to ruszyło.|[@Nie wszyscy są po pana stronie, mówię szczerze.|Mówię szczerze: nie wszyscy trzymają z panem.|Powiem uczciwie — nie każdy jest po pana stronie.|Szczerze? Część chłopaków nie stoi za panem.]|Atmosfera siadła.]"],
  echoPochwala: ["[{echo} chodzi dumny jak paw po tym, jak go pan pochwalił.|{echo} opowiada wszystkim, co pan mu powiedział.] [Należało mu się.|Haha.|Fajnie, że pan docenia.]"],
  echoPodwyzka: ["[Podobno {echo} dostał podwyżkę.|Szatnia huczy, że {echo} ma nowe pieniądze.] [Ja nie zazdroszczę, ale…|Czyli jednak się da?]"],
  echoKapitan: ["[Opaska dla {echoD}… dobry wybór.|{echo} kapitanem — zaskoczył pan wszystkich.]"],
  echoGrozba: ["[Chłopaki mówią, że pan ostro pojechał po {echoMs}.|Słyszałem, co pan powiedział {echoC}.] [Wszyscy teraz chodzą jak w zegarku.|Część się przestraszyła, część wkurzyła.]"],
  echoTransfer: ["[Słyszałem, że {echo} chce odejść.|Mówią, że {echo} już się pakuje.] [Prawda?|To coś zmienia dla mnie?]"],
  echoZlamana: ["[[@{echo} chodzi wkurzony.|{echo} chodzi zły jak osa.|{echo} jest wściekły.|{echo} chodzi nabuzowany.] [@Mówi, że pan mu coś obiecał i nic.|Mówi, że pan mu coś obiecał i na tym się skończyło.|Twierdzi, że miał obietnicę, a nic z tego nie wyszło.|Mówi, że obietnica była, a efektu brak.]|[@{echo} twierdzi, że pan nie dotrzymał słowa.|{echo} mówi, że pan złamał słowo.|{echo} uważa, że pan nie dotrzymał obietnicy.|{echo} twierdzi, że obietnica poszła w las.]] [Ludzie to widzą.|Trochę to psuje zaufanie.]"],
};

// ——— odbiór ———
const BAZA_TONU: Record<TonOdp, number> = { wspierajacy: 0.45, stanowczy: 0.22, zartobliwy: 0.12, obietnica: 0.5, grozba: -0.15, krytyczny: -0.08, neutralny: 0.15 };
function powagaTematu(t: DefTematu, c: Ctx): number { return typeof t.powaga === "function" ? t.powaga(c) : t.powaga ?? 0.4; }
/** Cel zarządu w formie do zdania „do końca rundy będziemy {celZarzaduKrotko}” (łatka 1.3: także cel miejsca w najniższej
 *  klasie — „Miejsce w pierwszej ósemce” → „w pierwszej ósemce” — i puchary w Ekstraklasie). */
export function celZarzaduKrotko(cel: string | undefined): string {
  const c = (cel ?? "").trim();
  const miejsce = /^miejsce\s+(w\s+.+)$/i.exec(c);
  if (miejsce) return miejsce[1].charAt(0).toLowerCase() + miejsce[1].slice(1);
  if (/puchar|europ/i.test(c)) return "w strefie pucharowej";
  if (/awans/i.test(c)) return "w strefie awansu";
  if (/utrzym/i.test(c)) return "nad kreską";
  if (/podium|czołow|top/i.test(c)) return "w czołówce";
  return "w górnej połowie";
}

export function ocenOdbior(c: Ctx, t: DefTematu | undefined, ton: TonOdp): { odbior: Odbior; wynik: number } {
  const os = c.r.os, pw = t ? powagaTematu(t, c) : 0.4;
  const zaufanie = (c.r.z?.relacja ?? 60) / 100, sym = sympatia(c.s, c.r.klucz);
  let x = BAZA_TONU[ton];
  if (ton === "wspierajacy") x += -0.45 * (os.ego - 0.5) * (pw > 0.5 ? 1 : 0.3);
  if (ton === "stanowczy") x += 0.5 * (os.profesjonalizm - 0.5) - 0.35 * (os.ego - 0.5);
  if (ton === "zartobliwy") x += 0.85 * (os.humor - 0.5) - 0.75 * pw + (os.rejestr === "potoczny" || os.rejestr === "prosty" ? 0.12 : -0.05);
  if (ton === "obietnica") x += -0.35 * ile(c.po, "zlamana") - 0.6 * (0.6 - zaufanie);
  if (ton === "grozba") x += -0.6 * (os.ego - 0.5) - 0.6 * (os.temperament - 0.5) + 0.5 * (os.profesjonalizm - 0.5) - 0.15 * pw;
  if (ton === "krytyczny") x += -0.45 * (os.ego - 0.5) - 0.4 * (os.temperament - 0.5) + 0.45 * (os.profesjonalizm - 0.5);
  x += (sym - 55) / 160 + (zaufanie - 0.6) / 2.5;
  if (t?.odbior) x += t.odbior(c, ton);
  x += (c.los() - 0.5) * 0.5;
  let odbior: Odbior = x >= 0.28 ? "przyjal" : x >= -0.06 ? "chlodno" : "odrzucil";
  const mozeEskalowac = ton === "grozba" || ton === "krytyczny" || (ton === "zartobliwy" && pw > 0.5) || (ton === "stanowczy" && os.temperament > 0.75);
  if (odbior === "odrzucil" && mozeEskalowac && (x < -0.62 || (os.temperament > 0.6 && x < -0.22))) odbior = "eskalacja";
  return { odbior, wynik: x };
}
function emocjaReakcji(ton: TonOdp, o: Odbior, os: Rozmowca["os"], los: Los): Emocja {
  if (o === "eskalacja") return "zlosc";
  if (o === "odrzucil") return os.temperament > 0.6 ? "frustracja" : ton === "zartobliwy" ? "ironia" : "rozczarowanie";
  if (o === "chlodno") return wez(los, ["chlod", "niepewnosc", "rozczarowanie"] as Emocja[]);
  return ({ wspierajacy: wez(los, ["wdziecznosc", "radosc", "ulga"] as Emocja[]), stanowczy: "determinacja", zartobliwy: "rozbawienie", obietnica: wez(los, ["ulga", "radosc"] as Emocja[]), grozba: os.ego > 0.5 ? "determinacja" : "niepokoj", krytyczny: os.ego > 0.55 ? "determinacja" : "zawstydzenie", neutralny: "neutralna" } as Record<TonOdp, Emocja>)[ton];
}

// ——— sesja ———
export type Etap = "glowny" | "eskalacja" | "dopytanie" | "poboczny" | "watek" | "koniec";
export interface Sesja {
  id: string;
  r: Rozmowca;
  scena: Scena;
  plan: string[];
  idx: number;
  etap: Etap;
  wezel: Wezel;
  historia: Kwestia[];
  bilans: Bilans;
  zakonczona: boolean;
  ksztaltCz: string[];
  ostatniOdbior?: Odbior;
  /** wewnętrzny kontekst (nie zapisywać) */ c: Ctx;
}

export interface OpcjeRozmowy { temat?: string; los?: Los; inicjatywa?: "npc" | "trener"; miejsce?: string; zapisz?: boolean; cel?: Record<string, string> }

function nowyCtx(s: StanGry, r: Rozmowca, los: Los, cel: Record<string, string>, publicznie = false): Ctx {
  const kx = zbudujKontekst(s, r.z);
  const plecT = plecZImienia((s.trener ?? "Jan").split(" ")[0]);
  const gram = gramatykaDla(r.os.rejestr);
  const po = pamiecOsoby(s, r.klucz);
  const c = { s, r, kx, po, los, teraz: kolNr(s), publicznie, cel } as Ctx;
  const sloty = slotyRozmowy(s, r, kx, cel, plecT);
  // sesja 7: idiolekt z DNA — rozmówca (zawodnik, prezes, lekarz…) i trener gracza mówią „swoimi” zwrotami i nie powtarzają się
  c.gN = new Generator({ r: los, gram, sloty, plecMowiacego: r.plec, plecAdresata: plecT, pamiec: pamiecGlobalna, osoba: r.dna });
  c.gT = new Generator({ r: los, gram: gramatykaDla("potoczny"), sloty, plecMowiacego: plecT, plecAdresata: r.plec, pamiec: pamiecGlobalna, osoba: s.trenerDna ?? haszDna(`trener:${s.trener ?? ""}`) });
  return c;
}
function odswiezSloty(c: Ctx) {
  const plecT = plecZImienia((c.s.trener ?? "Jan").split(" ")[0]);
  const sl = slotyRozmowy(c.s, c.r, c.kx, c.cel, plecT);
  c.gN.sloty = { ...c.gN.sloty, ...sl }; c.gT.sloty = { ...c.gT.sloty, ...sl };
}

/** Tematy dostępne dla rozmówcy (do listy w UI), posortowane wg pilności. */
export function tematyDostepne(s: StanGry, r: Rozmowca, cel: Record<string, string> = {}): { id: string; etykieta: string; ikona: string; pilnosc: number; grupa: "sport" | "prywatne" | "szatnia" | "praca" }[] {
  zapewnijPamiecRozmow(s);
  const c = nowyCtx(s, r, losZ(r.klucz + kolNr(s)), { ...cel });
  return WSZYSTKIE_TEMATY.filter((t) => t.role.includes(r.rola)).filter((t) => { try { return t.dostepny(c); } catch { return false; } })
    .map((t) => { let et = t.etykieta; try { if (t.etykietaF) { t.dostepny(c); et = t.etykietaF(c); } } catch { /* */ } return { id: t.id, etykieta: et, ikona: t.ikona, pilnosc: t.pilnosc(c), grupa: t.grupa ?? "sport" }; }).sort((a, b) => b.pilnosc - a.pilnosc);
}

/** v2: karta charakteru rozmówcy (UI) + tematy ukryte (zwierzenia przy zaufaniu). */
export function kartaRozmowcy(s: StanGry, r: Rozmowca): { cechy: string[]; sposob: string; powiedzonko?: string; pasje: string[]; marzenie?: string; lek?: string; przyjaciel?: string; konflikt?: string; ukryte: string[]; rozmow: number } {
  const c = nowyCtx(s, r, losZ(r.klucz + ":karta"), {});
  const ch = charakterDla(s, r);
  const zw = (id?: string) => { const x = id ? s.zawodnicy[id] : undefined; return x ? `${x.imie} ${x.nazwisko}` : undefined; };
  const pas = ch.pasje.map((p) => { const t = tematPoId("p:" + p.id); if (!t) return p.id; try { t.dostepny(c); return `${t.ikona} ${t.etykietaF ? t.etykietaF(c).replace(/ · .*$/, "") : t.etykieta}`; } catch { return t.etykieta; } });
  const pw = ch.powiedzonka[0] ? c.gN.rozwin(ch.powiedzonka[0]) ?? undefined : undefined;
  return { cechy: ch.cechy, sposob: SPOSOB_OPIS[ch.sposob], powiedzonko: pw ? popraw(pw) : undefined, pasje: pas, marzenie: MARZENIA.find((m) => m.id === ch.marzenie)?.nazwa, lek: undefined, przyjaciel: zw(ch.przyjaciel), konflikt: zw(ch.konflikt), ukryte: tematyUkryte(s, r, c), rozmow: c.po.n ?? 0 };
}

function wybierzMiejsce(c: Ctx, wyklucz: Set<string>, wymus?: string): Miejsce {
  const sz = c.kx.szczebel === "zawodowy" ? "z" : c.kx.szczebel === "polprof" ? "p" : "a";
  const DOZW: Partial<Record<string, string[]>> = { prezes: ["biuroPrezesa", "kawiarnia", "telefon", "gabinet", "trybuna", "klubowka"], agent: ["kawiarnia", "telefon"], dziennikarz: ["kawiarnia", "telefon", "korytarz", "trybuna"], lekarz: ["gabinetFizjo", "gabinet", "telefon", "korytarz"] };
  const dz = DOZW[c.r.rola];
  const pula = MIEJSCA.filter((m) => (!m.role || m.role.includes(c.r.rola)) && (!m.szczeble || m.szczeble.includes(sz)) && (!dz || dz.includes(m.id)));
  if (wymus) { const m = pula.find((x) => x.id === wymus); if (m) return m; }
  const rola = c.r.rola;
  const waga = (m: Miejsce) => (wyklucz.has(m.id) ? 0.05 : 1) * (m.waga ?? 1) * (m.telefon ? (rola === "agent" ? 4 : rola === "prezes" || rola === "skaut" ? 1.5 : 0.6) : 1)
    * (m.role ? 2.2 : 1) * (rola !== "zawodnik" && ["korytarz", "szatniaPusta"].includes(m.id) ? 0.5 : 1) * (c.kx.z && c.kx.z.kontuzjaDni > 0 && m.id === "gabinetFizjo" ? 3 : 1);
  return wazone(c.los, pula, waga);
}
function typPowitania(c: Ctx, m: Miejsce, kto: "npc" | "trener", emocja: Emocja): TypPowitania {
  if (m.telefon) return kto === "npc" ? "telefonNpc" : "telefonTrener";
  if (kto === "trener") return ["prezes", "agent", "dziennikarz"].includes(c.r.rola) ? "oficjalnie" : "wzywa";
  const silna = ["zlosc", "frustracja", "radosc"].includes(emocja);
  if (["prezes", "agent", "dziennikarz"].includes(c.r.rola)) return wazone(c.los, [["umowione", 3], ["zMarszu", 1], ["smalltalk", 1]] as [TypPowitania, number][], (x) => x[1])[0];
  const opcje: [TypPowitania, number][] = [
    ["puka", ["gabinet", "gabinetFizjo", "biuroPrezesa", "magazyn", "salaOdpraw"].includes(m.id) ? 3 : 0],
    ["zaczepia", ["korytarz", "boisko", "parking", "silownia", "szatniaPusta", "trybuna", "autokar", "bus", "klubowka"].includes(m.id) ? 3 : 0.4],
    ["zMarszu", silna ? 2.5 : 0.6],
    ["smalltalk", silna ? 0.2 : 1.4 * (0.5 + c.r.os.gadatliwosc)],
    ["umowione", ["kawiarnia", "biuroPrezesa"].includes(m.id) || ["prezes", "agent", "dziennikarz"].includes(c.r.rola) ? 2.5 : 0.1],
  ];
  return wazone(c.los, opcje, (x) => x[1])[0];
}

function kwestieEcha(c: Ctx): { k: Kwestia | null; e?: Echo } {
  if (c.r.rola !== "zawodnik" || !czy(c.los, 0.4)) return { k: null };
  const echa = swiezeEcha(c.s, c.r.klucz);
  if (!echa.length) return { k: null };
  const e = wez(c.los, echa);
  const zid = e.z.startsWith("z:") ? e.z.slice(2) : "";
  const ez = c.s.zawodnicy[zid];
  if (!ez) return { k: null };
  c.gN.sloty = { ...c.gN.sloty, ...slotyOsoby("echo", ez) };
  const sym = ({ obietnica: "echoObietnica", awantura: "echoAwantura", pochwala: "echoPochwala", podwyzka: "echoPodwyzka", kapitan: "echoKapitan", grozba: "echoGrozba", transfer: "echoTransfer", zlamana: "echoZlamana" } as Record<string, string>)[e.t];
  if (!sym) return { k: null };
  const em: Emocja = e.t === "pochwala" || e.t === "kapitan" ? "rozbawienie" : e.t === "obietnica" || e.t === "podwyzka" ? "niepewnosc" : "niepokoj";
  return { k: wypowiedzNpc(c, ["#" + sym + "#"], em), e };
}

function instancjaOpcji(c: Ctx, t: DefTematu): OpcjaDialogu[] { return instancjaOpcjiZ(c, t.id, t.opcje); }
function instancjaOpcjiZ(c: Ctx, pref: string, lista: readonly DefOpcji[]): OpcjaDialogu[] {
  const dost = lista.filter((o) => { try { return !o.warunek || o.warunek(c); } catch { return false; } });
  // maks. 4 opcje, różne tony, kolejność losowa (inny „układ” odpowiedzi za każdym razem)
  let wyb = tasujL(c.los, dost);
  const priorytet = wyb.filter((o) => o.akcja === "przeprosiny" || o.id === "dotrzymaj");
  wyb = [...priorytet, ...wyb.filter((o) => !priorytet.includes(o))].slice(0, 4);
  const out: OpcjaDialogu[] = [];
  c.defy = {};
  for (const o of wyb) {
    const tk = c.gT.jedno(o.t, "opt:" + pref + o.id);
    if (!tk) continue;
    const id = pref + ":" + o.id;
    c.defy[id] = o;
    out.push({ id, ton: o.ton, tekst: formalnaK(c, c.gT.pm === "K" ? naKobiete(didaskalia(tk).tekst) : didaskalia(tk).tekst), skutki: o.sk, akcja: o.akcja, uwaga: o.uwaga });
  }
  return out;
}

/** v2: zejście w głąb drzewa (węzeł dynamiczny zależny od odpowiedzi i pamięci). */
function wejdzWWezel(ses: Sesja, w: DefWezla, nowe: Kwestia[]): void {
  const c = ses.c;
  c.wezel = w; c.glebokosc = (c.glebokosc ?? 0) + 1;
  const k = wypowiedzNpc(c, w.npc, w.emocja); if (k) nowe.push(k);
  if (w.npc2) { const k2 = wypowiedzNpc(c, w.npc2, w.emocja); if (k2 && k2.tekst.trim()) nowe.push(k2); }
  const opcje = instancjaOpcjiZ(c, `${ses.plan[ses.idx]}~${w.id}`, w.opcje);
  ses.ksztaltCz.push("w:" + w.id);
  if (!opcje.length) { c.wezel = undefined; c.glebokosc = 0; nastepnyLubKoniec(ses, nowe); return; }
  ses.etap = "watek"; ses.wezel = { kwestie: nowe, opcje };
}
/** v2: fakt z rozmowy w pamięci osoby (zaproszenie, dotrzymane słowo, żart, zbycie, wsparcie…). */
function zapiszFakt(c: Ctx, tematId: string, f: string): void {
  if (f === "dotrzymane") usunFakt(c.po, tematId, "zapr");
  usunFakt(c.po, tematId, f);
  dodajFakt(c.po, tematId, kolNr(c.s), f);
}

/** Rozpocznij rozmowę. Zwraca sesję z pierwszym węzłem (kwestie otwarcia + opcje odpowiedzi). */
/** System rozmów (rejestr) dla roli rozmówcy — sztab, zarząd, agent, media, kibice albo rozmowa 1:1 z zawodnikiem. */
function systemRoli(rola: Rozmowca["rola"]): import("./rejestr").SystemRozmowy {
  return rola === "prezes" ? "zarzad" : rola === "agent" ? "agent" : rola === "dziennikarz" ? "media" : rola === "kibic" ? "kibice" : rola === "zawodnik" || rola === "sedzia" || rola === "rywalTrener" ? "rozmowa1na1" : "sztab";
}

export function rozpocznijRozmowe(s: StanGry, r: Rozmowca, o: OpcjeRozmowy = {}): Sesja {
  const pam = zapewnijPamiecRozmow(s);
  const ziarno = `${r.dna}|${kolNr(s)}|${s.dzien ?? 0}|${pam.licz}|${o.temat ?? ""}`;
  const los = o.los ?? losZ(ziarno + "|" + Math.floor(Math.random() * 1e9));
  const cel = { ...(o.cel ?? {}) };
  let najlepsza: Sesja | null = null;
  const wykluczMiejsca = new Set<string>();
  for (let proba = 0; proba < 8; proba++) {
    const ses = probaOtwarcia(s, r, los, cel, o, wykluczMiejsca);
    if (!ses) break;
    const kszt = ksztalt(ses.ksztaltCz);
    const otw = ses.wezel.kwestie.filter((k) => k.kto !== "narrator").map((k) => k.tlumaczenie ?? k.tekst).join(" ");
    const pelny = ses.wezel.kwestie.map((k) => k.tekst).join("\n"); // tekst widoczny (u cudzoziemca łamany — tłumaczenie bywa różne przy tej samej kwestii)
    const swiezy = czyKsztaltSwiezy(s, r.klucz, kszt) && !otwarcieZbytPodobne(r.klucz, otw) && !tekstZnany(s, pelny); // łatka 2.0.1: pełny tekst nowy w zapisie
    najlepsza = ses;
    if (swiezy) break;
    wykluczMiejsca.add(ses.scena.miejsce);
  }
  if (!najlepsza) throw new Error("Brak tematu rozmowy");
  // łatka 2.0.1: strażnik unikalności (rejestr rozmów) — otwarcie, a więc i cała rozmowa, nie powtarza się w zapisie;
  // gdy wszystkie próby już padły, rama kontekstowa (miejsce, pora, tabela) trafia do pierwszej kwestii
  if (o.zapisz !== false) { const kw = najlepsza.wezel.kwestie; const nowe = linieRozmowy(s, systemRoli(r.rola), `${ziarno}|${r.klucz}`, kw.map((k) => ({ ...k }))); if (nowe[0] && nowe[0].tekst !== kw[0].tekst) kw[0] = { ...kw[0], tekst: nowe[0].tekst, tlumaczenie: undefined }; } // klucz = tekst widoczny dla gracza (łamana polszczyzna cudzoziemca: różne tłumaczenia → ta sama kwestia)
  zapiszOtwarcie(r.klucz, najlepsza.wezel.kwestie.filter((k) => k.kto !== "narrator").map((k) => k.tlumaczenie ?? k.tekst).join(" "));
  if (o.zapisz !== false) zapiszKsztalt(s, r.klucz, ksztalt(najlepsza.ksztaltCz));
  return najlepsza;
}

function probaOtwarcia(s: StanGry, r: Rozmowca, los: Los, cel: Record<string, string>, o: OpcjeRozmowy, wyklucz: Set<string>): Sesja | null {
  const c = nowyCtx(s, r, los, { ...cel });
  const dost = WSZYSTKIE_TEMATY.filter((t) => t.role.includes(r.rola)).filter((t) => { try { return t.dostepny(c); } catch { return false; } });
  if (!dost.length) return null;
  const glowny = (o.temat && dost.find((t) => t.id === o.temat)) || wazone(los, dost, (t) => 0.05 + t.pilnosc(c) ** 2);
  glowny.dostepny(c); // cel rozmowy (np. zawodnik, o którym mowa) — z głównego tematu
  odswiezSloty(c);
  // wątek poboczny (rozmówca sam go podnosi) — nie zawsze
  const reszta = dost.filter((t) => t.id !== glowny.id && (t.poboczny || t.pilnosc(c) > 0.3));
  const plan = [glowny.id];
  if (reszta.length && czy(los, 0.32 + r.os.gadatliwosc * 0.2)) plan.push(wazone(los, reszta, (t) => 0.1 + t.pilnosc(c)).id);
  const m = wybierzMiejsce(c, wyklucz, o.miejsce);
  c.publicznie = !!m.publicznie;
  const PRZYW: Record<string, [string, string]> = {
    gabinet: ["[Siadaj|Usiądź|Zamknij drzwi i siadaj]", "[siadaj na chwilę|zamknij drzwi]"], biuroPrezesa: ["[Siadaj|Usiądź]", "siadaj"], gabinetFizjo: ["[Poczekaj chwilę|Zostań na moment]", "[zostań na moment|poczekaj chwilę]"],
    autokar: ["[Przesiądź się do mnie|Chodź, siadaj obok]", "[przesiądź się na chwilę do przodu|chodź tu do przodu]"], bus: ["[Przesiądź się do mnie|Chodź, siadaj obok]", "[chodź tu do przodu|przesiądź się na chwilę]"],
    korytarz: ["[Poczekaj|Zatrzymaj się na moment]", "[poczekaj chwilę|chodź na słowo]"], boisko: ["[Zostań chwilę|Poczekaj]", "[zostań chwilę|nie uciekaj jeszcze]"], parking: ["[Poczekaj|Zaczekaj]", "[zaczekaj chwilę|nie odjeżdżaj jeszcze]"],
    klubowka: ["[Siadaj|Przysiądź się]", "[przysiądź się na chwilę|chodź tu na moment]"], kawiarnia: ["[Siadaj|Usiądź]", "siadaj"], silownia: ["[Odłóż to na chwilę|Zrób przerwę]", "[odłóż sztangę na chwilę|zrób przerwę]"],
  };
  const pw0 = PRZYW[m.id] ?? ["[Masz chwilę|Słuchaj]", "[masz chwilę|chodź na moment]"];
  c.gT.sloty = { ...c.gT.sloty, przywolanie: pw0[0], przywolanieM: pw0[1] };
  const pil = glowny.pilnosc(c);
  const kto: "npc" | "trener" = o.inicjatywa ?? (czy(los, 0.25 + pil * 0.6) ? "npc" : "trener");
  const em0 = glowny.emocja(c);
  const pw = typPowitania(c, m, kto, em0);
  const scena: Scena = { miejsce: m.id, opisMiejsca: "", ktoZaczyna: kto, powitanie: pw, telefon: !!m.telefon };
  const kw: Kwestia[] = [];
  const nar = narracja(c, m.opis.map((x) => x + " #detalOtoczenia#")); if (nar) { kw.push(nar); scena.opisMiejsca = nar.tekst; }
  const P = POWITANIA[pw];
  const ksz: string[] = [m.id, pw, kto, ...plan];
  const dodaj = (k: Kwestia | null) => { if (k) kw.push(k); };
  if (kto === "npc") {
    const oficj = ["prezes", "agent", "dziennikarz"].includes(r.rola);
    if (P.npc && pw !== "zMarszu") { dodaj(wypowiedzNpc(c, P.npc, "neutralna")); const odp = oficj ? (P.trenerOdpOficjalnie ?? P.trenerOdp) : P.trenerOdp; if (odp) dodaj(wypowiedzTrenera(c, odp)); }
  } else if (P.trener) { dodaj(wypowiedzTrenera(c, P.trener)); }
  const ech = kto === "npc" ? kwestieEcha(c) : { k: null as Kwestia | null };
  if (ech.k && "e" in ech && ech.e) { kw.push(ech.k); ech.e.u = (ech.e.u ?? 0) + 1; ksz.push("echo:" + ech.e.t); }
  // pamięć (wspomnienie)
  const wsp = glowny.pamiec?.(c) ?? [];
  const wspK = wsp.length && czy(los, 0.8) ? wypowiedzNpc(c, wsp, em0 === "neutralna" ? "ironia" : em0) : null;
  if (kto === "npc") {
    if (wspK) { kw.push(wspK); ksz.push("pam"); }
    dodaj(wypowiedzNpc(c, glowny.npcZaczyna, em0, { ogon: powagaTematu(glowny, c) >= 0.5 ? "fakt" : undefined }));
  } else {
    if (!P.trener) dodaj(wypowiedzTrenera(c, glowny.trenerZaczyna));
    else {
      const zd = c.gT.sloty.zdrob; c.gT.sloty.zdrob = "§";
      const t2 = wypowiedzTrenera(c, glowny.trenerZaczyna);
      c.gT.sloty.zdrob = zd;
      if (t2) { t2.tekst = popraw(t2.tekst.replace(/\s*§,?/g, "")); const ost = kw[kw.length - 1]; if (ost && ost.kto === "trener") ost.tekst = popraw(ost.tekst + " " + t2.tekst); else kw.push(t2); }
    }
    if (P.npcOdp && r.rola === "zawodnik" && czy(los, 0.2)) dodaj(wypowiedzNpc(c, P.npcOdp, "niepewnosc"));
    dodaj(wypowiedzNpc(c, glowny.npcOdp ?? glowny.npcZaczyna, em0));
    if (wspK) { kw.push(wspK); ksz.push("pam"); }
  }
  const opcje = instancjaOpcji(c, glowny);
  const ses: Sesja = {
    id: `${r.klucz}:${kolNr(s)}:${Math.floor(los() * 1e6)}`, r, scena, plan, idx: 0, etap: "glowny",
    wezel: { kwestie: kw, opcje }, historia: [...kw], bilans: { morale: 0, relacja: 0, sympatia: 0, szatnia: 0, zarzad: 0, kibice: 0, kasa: 0, uwagi: [] },
    zakonczona: false, ksztaltCz: ksz, c,
  };
  return ses;
}

// ——— skutki ———
function zastosujSkutki(ses: Sesja, sk: Skutki, odbior: Odbior, ton: TonOdp): void {
  const c = ses.c, s = c.s, z = c.r.z;
  const powt = z && z.ostatniaRozmowa === kolNr(s) && ses.idx === 0 && ses.etap === "glowny" ? 0.4 : 1;
  const mn = (v: number | undefined) => {
    if (!v) return 0;
    if (odbior === "przyjal") return v >= 0 ? v : v * 0.6;
    if (odbior === "chlodno") return v >= 0 ? v * 0.4 : v;
    if (odbior === "odrzucil") return v >= 0 ? -Math.abs(v) * 0.3 : v * 1.3;
    return -Math.abs(v) * 1.1 - 2;
  };
  let roz = 1;
  if (z && polski(z) < 80) { const kad = (s.kluby[s.mojKlub]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[]; roz = rozumienie(s, z, kad); }
  const dm = Math.round(mn(sk.morale) * powt * roz + (c.los() - 0.5) * 2);
  const dr = Math.round(((sk.relacja ?? Math.sign(sk.morale ?? 0)) * (odbior === "eskalacja" ? -1 : odbior === "odrzucil" ? -0.6 : odbior === "chlodno" ? 0.4 : 1) - (odbior === "eskalacja" ? 4 : 0)) * powt);
  const ds = Math.round((sk.sympatia ?? 0) * (odbior === "przyjal" ? 1 : odbior === "chlodno" ? 0.3 : -0.8) + (ton === "zartobliwy" && odbior === "przyjal" ? 1 : 0) - (odbior === "eskalacja" ? 3 : 0));
  if (z) { z.morale = cl(z.morale + dm); z.relacja = cl((z.relacja ?? 60) + dr); z.ostatniaRozmowa = kolNr(s); }
  else if (c.r.p || c.r.rola === "prezes" || c.r.rola === "agent") { /* sztab/prezes: sympatia w pamięci */ }
  zmienSympatie(s, c.r.klucz, ds);
  const dsz = (sk.szatnia ?? 0) * (odbior === "przyjal" || odbior === "chlodno" ? 1 : 0.5) - (odbior === "eskalacja" && c.publicznie ? 2 : 0);
  if (dsz) zmienSzatnie(s, dsz);
  if (sk.zarzad) s.zarzad = cl(s.zarzad + Math.round(sk.zarzad * (odbior === "przyjal" ? 1 : odbior === "chlodno" ? 0.5 : -0.5)));
  if (sk.kibice) s.zaufanieKibicow = cl((s.zaufanieKibicow ?? 60) + sk.kibice);
  if (sk.kasa) { const k = s.kluby[s.mojKlub]; const skala = [8, 5, 3, 2, 1.4, 1, 1, 0.8, 0.8][Math.min(8, (k?.poziom ?? 6) - 1)]; const kw = Math.round(sk.kasa * skala); if (k) k.kasa += kw; ses.bilans.kasa += kw; }
  if (sk.motywacja) s.motywacjaMeczu = Math.max(-0.05, Math.min(0.05, (s.motywacjaMeczu ?? 0) + sk.motywacja));
  ses.bilans.morale += dm; ses.bilans.relacja += z ? dr : 0; ses.bilans.sympatia += ds; ses.bilans.szatnia += dsz; ses.bilans.zarzad += sk.zarzad ?? 0;
  if (z && roz < 0.95 && dm) ses.bilans.uwagi.push(tlumaczDla(s, jezykZawodnika(z)) ? "przez tłumacza — część sensu ginie" : "zrozumiał tylko część");
}

function zastosujAkcje(ses: Sesja, akcja: string | undefined, odbior: Odbior): void {
  if (!akcja) return;
  const c = ses.c, s = c.s, z = c.r.z, teraz = kolNr(s), ok = odbior !== "eskalacja";
  const u = (t: string) => ses.bilans.uwagi.push(t);
  const cz = c.cel.zaw ? s.zawodnicy[c.cel.zaw] : undefined;
  switch (akcja) {
    case "obietnica_minuty": case "obietnica_kontrakt": {
      const typ = akcja === "obietnica_minuty" ? "minuty" : "kontrakt";
      const zz = z ?? cz;
      if (zz) {
        zz.obietnica = { typ, doKolejki: teraz + (typ === "minuty" ? 4 : 10), mecze: zz.mecze, kontraktDo: zz.kontraktDo };
        zapamietaj(s, "z:" + zz.id, "obietnica", typ);
        dodajEcho(s, { t: "obietnica", z: "z:" + zz.id, im: `${zz.imie} ${zz.nazwisko}`, pr: czy(c.los, 0.15) ? 1 : 0, d: typ });
        u(typ === "minuty" ? "🤞 obietnica minut — rozliczenie za 4 kolejki" : "🤞 obietnica nowej umowy — rozliczenie za 10 kolejek");
      }
      break;
    }
    case "obietnica_zarzad": zapamietaj(s, c.r.klucz, "obietnica", "cel"); u("Zarząd zapamięta tę deklarację."); break;
    case "podwyzka15": if (z && ok) { z.pensja = Math.round(z.pensja * 1.15); u(`Pensja wzrosła do ${zlMies(s, z.pensja)}.`); zapamietaj(s, c.r.klucz, "podwyzka"); dodajEcho(s, { t: "podwyzka", z: c.r.klucz, im: `${z.imie} ${z.nazwisko}`, pr: czy(c.los, 0.3) ? 1 : 0 }); } break;
    case "nauka_pozycji": if (z && !z.naukaPozycji) u("Wybierz nową pozycję do nauki w Centrum treningu."); break;
    case "kapitan": if (z && ok) { s.kapitan = z.id; u(`${z.imie} ${z.nazwisko} jest teraz kapitanem.`); dodajEcho(s, { t: "kapitan", z: c.r.klucz, im: `${z.imie} ${z.nazwisko}`, pr: czy(c.los, 0.6) ? 1 : 0 }); } break;
    case "zostaje": if (z && odbior === "przyjal" && z.morale >= 45) { z.prosiOTransfer = false; u("Zostaje w klubie — wycofał prośbę o transfer."); } break;
    case "przeprosiny": if (z) { zapamietaj(s, c.r.klucz, "przeprosiny"); z.relacja = cl((z.relacja ?? 60) + 3); u("Przeprosiny — zaufanie częściowo odbudowane."); } break;
    case "kara": if (z) { zapamietaj(s, c.r.klucz, "grozba", "kara"); } break;
    case "trening_indyw": if (z) u("Zaplanuj trening indywidualny w Centrum treningu."); break;
    case "morale_cel_plus": if (cz && ok) { cz.morale = cl(cz.morale + 3); u(`${cz.nazwisko}: morale +3 (usłyszy, że ktoś się za nim wstawił).`); } break;
    case "odprawa": if (ok) for (const id of s.kluby[s.mojKlub]?.zawodnicy ?? []) { const x = s.zawodnicy[id]; if (x) x.morale = cl(x.morale + 1); } u("Odprawa: morale całej kadry +1."); break;
    case "przyspiesz": if (cz && cz.kontuzja > 1 && odbior === "przyjal") { cz.kontuzja -= 1; cz.podatnosc = Math.min(2, (cz.podatnosc ?? 1) + 0.1); u(`${cz.nazwisko} wróci tydzień szybciej — kosztem większej podatności na urazy.`); } break;
    case "sprzet": u("Zakupiono sprzęt do rehabilitacji."); break;
    case "odpoczynek": if (cz) { cz.kondycja = Math.min(100, cz.kondycja + 10); u(`${cz.nazwisko}: lżejsze dni, kondycja +10.`); } break;
    case "intensywnosc_lekki": s.treningIntensywnosc = "lekki"; u("Intensywność treningu: lekka."); break;
    case "intensywnosc_normalny": s.treningIntensywnosc = "normalny"; u("Intensywność treningu: normalna."); break;
    case "intensywnosc_intensywny": s.treningIntensywnosc = "intensywny"; u("Intensywność treningu: intensywna."); break;
    case "obserwuj": if (cz) { s.obserwowani = [...new Set([...(s.obserwowani ?? []), cz.id])]; u(`${cz.imie} ${cz.nazwisko} na liście obserwowanych.`); } break;
    case "motywacja": u("Analiza na odprawie: lekka premia motywacyjna na mecz."); break;
    // ——— v2: akcje tematów osobistych ———
    case "wolne": if (z && ok) { z.kondycja = Math.min(100, (z.kondycja ?? 80) + 8); u("Dzień wolny: kondycja +8 (opuści jeden trening)."); } break;
    case "praca_pomoc": if (ok) { zapamietaj(s, c.r.klucz, "obietnica", "praca"); u("🤞 Obiecałeś pomoc w sprawie pracy — zawodnik to zapamięta."); } break;
    case "wizyta_rodziny": if (ok) { const k = s.kluby[s.mojKlub]; if (k) k.kasa -= 800; ses.bilans.kasa -= 800; u("Klub opłaci przyjazd rodziny (−800 zł)."); } break;
    case "kumpel_morale": { const x = c.cel.kumpel ? s.zawodnicy[c.cel.kumpel] : undefined; if (x && ok) { x.morale = cl(x.morale + 3); u(`${x.nazwisko}: morale +3 (kumpel go pociągnie).`); } break; }
    case "pogodzenie": { const x = c.cel.wrog ? s.zawodnicy[c.cel.wrog] : undefined; if (x && ok) { zmienRelacje(s, c.r.klucz, "z:" + x.id, odbior === "przyjal" ? 45 : 28); x.morale = cl(x.morale + 2); if (z) z.morale = cl(z.morale + 2); zmienSzatnie(s, 1.5); u(`${z ? z.nazwisko + " i " : ""}${x.nazwisko} podali sobie ręce — konflikt wygaszony.`); } break; }
    case "sami_wyjasnijcie": { const x = c.cel.wrog ? s.zawodnicy[c.cel.wrog] : undefined; if (x) { zmienRelacje(s, c.r.klucz, "z:" + x.id, ok ? 15 : 5); u(`Spór z kolegą (${x.nazwisko}): mają się dogadać sami.`); } break; }
    case "biore_strone": { const x = c.cel.wrog ? s.zawodnicy[c.cel.wrog] : undefined; if (x) { zmienRelacje(s, c.r.klucz, "z:" + x.id, -10); x.morale = cl(x.morale - 4); x.relacja = cl((x.relacja ?? 60) - 3); u(`${x.nazwisko}: morale −4, zaufanie −3 (wziąłeś stronę kolegi).`); } break; }
    case "prosba_kasa": if (odbior === "przyjal" && s.zarzad >= 55) { const k = s.kluby[s.mojKlub]; const kw = Math.round(5000 * [20, 10, 5, 3, 1.6, 1, 0.6, 0.4, 0.3][Math.min(8, (k?.poziom ?? 6) - 1)]); if (k) k.kasa += kw; ses.bilans.kasa += kw; u(`Prezes dorzucił do budżetu ${kw.toLocaleString("pl-PL")} zł.`); } break;
  }
}

function zapiszWPamieci(ses: Sesja, ton: TonOdp, odbior: Odbior, tematId: string): void {
  const c = ses.c, s = c.s, k = c.r.klucz;
  const im = `${c.r.imie} ${c.r.nazwisko}`;
  if (odbior === "eskalacja") {
    zapamietaj(s, k, "awantura", tematId);
    if (c.r.rola === "zawodnik") dodajEcho(s, { t: "awantura", z: k, im, pr: czy(c.los, c.publicznie ? 0.55 : 0.25) ? 1 : 0, d: tematId });
    return;
  }
  if (ton === "grozba") { zapamietaj(s, k, "grozba", tematId); if (c.r.rola === "zawodnik" && czy(c.los, 0.5)) dodajEcho(s, { t: "grozba", z: k, im, pr: czy(c.los, 0.15) ? 1 : 0 }); }
  else if (ton === "krytyczny") zapamietaj(s, k, "krytyka", tematId);
  else if (ton === "zartobliwy" && odbior === "przyjal") zapamietaj(s, k, "zart", tematId);
  else if (ton === "wspierajacy") zapamietaj(s, k, tematId === "pochwala" ? "pochwala" : "wsparcie", tematId);
  if (tematId === "pochwala" && odbior === "przyjal" && czy(c.los, 0.35)) dodajEcho(s, { t: "pochwala", z: k, im, pr: 0 });
  if (tematId === "transfer" && odbior !== "przyjal") dodajEcho(s, { t: "transfer", z: k, im, pr: czy(c.los, 0.5) ? 1 : 0 });
}

const tonZOpcjiId = (ses: Sesja, id: string) => ses.wezel.opcje.find((o) => o.id === id);

/** Odpowiedź trenera: zwraca nowe kwestie (trener + reakcje) i ustawia kolejny węzeł albo kończy rozmowę. */
export function odpowiedzWRozmowie(s: StanGry, ses: Sesja, opcjaId: string): Kwestia[] {
  if (ses.zakonczona) return [];
  const c = ses.c; c.s = s;
  const op = tonZOpcjiId(ses, opcjaId);
  if (!op) return [];
  const nowe: Kwestia[] = [];
  const tr: Kwestia = { kto: "trener", tekst: op.tekst, emocja: op.ton === "grozba" || op.ton === "krytyczny" ? "chlod" : op.ton === "zartobliwy" ? "rozbawienie" : op.ton === "wspierajacy" ? "wdziecznosc" : "neutralna" };
  nowe.push(tr);
  const t = tematPoId(ses.plan[ses.idx]);
  if (ses.etap === "glowny" || ses.etap === "poboczny") {
    const { odbior } = ocenOdbior(c, t, op.ton);
    ses.ostatniOdbior = odbior;
    zastosujSkutki(ses, op.skutki, odbior, op.ton);
    zastosujAkcje(ses, op.akcja, odbior);
    zapiszWPamieci(ses, op.ton, odbior, t?.id ?? "");
    const em = emocjaReakcji(op.ton, odbior, c.r.os, c.los);
    const przerywa = odbior === "eskalacja" && c.r.os.temperament > 0.6;
    if (przerywa) { const sl = tr.tekst.split(" "); if (sl.length > 5) tr.tekst = sl.slice(0, Math.ceil(sl.length * 0.6)).join(" ").replace(/[,.!?…]$/, "") + "—"; }
    const reakcja = t ? reakcjaTematu(c, t, op.ton, odbior, op.akcja) : null;
    const rk = reakcja ?? [odbior === "przyjal" ? "#krotkaZgoda#" : odbior === "chlodno" ? "#krotkiChlod#" : "#krotkiZal#"];
    const k = wypowiedzNpc(c, odbior === "eskalacja" ? (t?.eskalacja ?? [["prezes", "agent", "dziennikarz"].includes(c.r.rola) ? "#eskalacjaOf#" : "#eskalacjaOgolna#"]) : rk, em, { przerywa, ogon: odbior === "przyjal" ? "reakcja" : undefined });
    if (k) nowe.push(k);
    // v2: pamięć wątku i fakty; drzewo dynamiczne
    const def = c.defy?.[op.id];
    if (t) zaliczTemat(c.po, t.id);
    if (def?.fakt && odbior !== "eskalacja") zapiszFakt(c, t?.id ?? "", def.fakt);
    let nast: DefWezla | null = null;
    if (odbior !== "eskalacja" && def?.dalej) { try { nast = def.dalej(c, odbior); } catch { nast = null; } }
    // dalszy przebieg
    if (odbior === "eskalacja") { ses.etap = "eskalacja"; ses.wezel = { kwestie: nowe, opcje: opcjeEskalacji(c, t) }; }
    else if (nast) wejdzWWezel(ses, nast, nowe);
    else if (odbior === "chlodno" && t?.dopytanie && op.ton !== "obietnica" && c.r.os.ambicja > 0.45 && czy(c.los, 0.75) && ses.etap === "glowny") {
      const d = wypowiedzNpc(c, t.dopytanie, "niepewnosc"); if (d) nowe.push(d);
      ses.etap = "dopytanie"; ses.wezel = { kwestie: nowe, opcje: opcjeDopytania(c, t) };
    } else nastepnyLubKoniec(ses, nowe);
  } else if (ses.etap === "eskalacja") {
    zastosujSkutki(ses, op.skutki, "przyjal", op.ton);
    if (op.id === "esk:deeskaluj") {
      const uda = c.r.os.temperament < 0.85 && czy(c.los, 0.75);
      const k = wypowiedzNpc(c, [uda ? "#poDeeskalacji#" : "#bezDeeskalacji#"], uda ? "zawstydzenie" : "zlosc"); if (k) nowe.push(k);
      ses.ostatniOdbior = uda ? "chlodno" : "eskalacja";
      if (uda) zapamietaj(s, c.r.klucz, "przeprosiny", "npc");
    } else if (op.id === "esk:twardo") {
      const k = wypowiedzNpc(c, ["#poTwardo#"], c.r.os.ego > 0.6 ? "chlod" : "zawstydzenie"); if (k) nowe.push(k);
      ses.ostatniOdbior = "odrzucil"; zapamietaj(s, c.r.klucz, "grozba", "awantura");
    } else {
      zastosujAkcje(ses, op.akcja, "przyjal");
      const k = wypowiedzNpc(c, ["#poUstapieniu#"], "ulga"); if (k) nowe.push(k);
      ses.ostatniOdbior = "przyjal";
    }
    ses.plan = ses.plan.slice(0, ses.idx + 1); // po awanturze nie ma wątków pobocznych
    nastepnyLubKoniec(ses, nowe);
  } else if (ses.etap === "watek" && c.wezel) {
    const w = c.wezel; const def = c.defy?.[op.id];
    const tt = t ? { ...t, powaga: w.powaga ?? 0.3 } : undefined;
    let { odbior } = ocenOdbior(c, tt, op.ton);
    if (odbior === "eskalacja") odbior = "odrzucil";
    ses.ostatniOdbior = odbior;
    zastosujSkutki(ses, op.skutki, odbior, op.ton);
    zastosujAkcje(ses, op.akcja, odbior);
    if (def?.fakt) zapiszFakt(c, t?.id ?? "", def.fakt);
    const rk = w.reakcje[`${op.ton}.${odbior}`] ?? w.reakcje[odbior] ?? [odbior === "przyjal" ? "#krotkaZgoda#" : odbior === "chlodno" ? "#krotkiChlod#" : "#krotkiZal#"];
    const k = wypowiedzNpc(c, rk, emocjaReakcji(op.ton, odbior, c.r.os, c.los)); if (k) nowe.push(k);
    let nast: DefWezla | null = null;
    if (def?.dalej && (c.glebokosc ?? 0) < 4) { try { nast = def.dalej(c, odbior); } catch { nast = null; } }
    if (nast) wejdzWWezel(ses, nast, nowe);
    else { c.wezel = undefined; c.glebokosc = 0; nastepnyLubKoniec(ses, nowe); }
  } else if (ses.etap === "dopytanie") {
    let odb: Odbior = "chlodno";
    if (op.id === "dop:konkret") { odb = "przyjal"; zastosujAkcje(ses, op.akcja, "przyjal"); const k = wypowiedzNpc(c, ["#poKonkret#"], "ulga"); if (k) nowe.push(k); }
    else if (op.id === "dop:wymijajaco") { odb = "odrzucil"; const k = wypowiedzNpc(c, ["#poWymijajaco#"], "rozczarowanie"); if (k) nowe.push(k); }
    else { const dobrze = c.r.os.profesjonalizm + (1 - c.r.os.ego) > 1; odb = dobrze ? "chlodno" : "odrzucil"; const k = wypowiedzNpc(c, [dobrze ? "#poSzczerze#" : "#poSzczerzeZle#"], dobrze ? "chlod" : "frustracja"); if (k) nowe.push(k); }
    zastosujSkutki(ses, op.skutki, odb, op.ton);
    ses.ostatniOdbior = odb;
    nastepnyLubKoniec(ses, nowe);
  }
  ses.historia.push(...nowe);
  return nowe;
}

function reakcjaTematu(c: Ctx, t: DefTematu, ton: TonOdp, o: Odbior, akcja?: string): readonly string[] | null {
  const r = t.reakcje;
  if (akcja === "przeprosiny" && r["wspierajacy.przeprosiny"]) return r["wspierajacy.przeprosiny"]!;
  return r[`${ton}.${o}`] ?? (o === "eskalacja" ? r[`${ton}.odrzucil`] : undefined) ?? r[o] ?? (o === "eskalacja" ? r.odrzucil : undefined) ?? null;
}
const jT = (c: Ctx, l: readonly string[]) => { const w = c.gT.jedno(l); return w == null ? null : c.gT.pm === "K" ? naKobiete(w) : w; };
function opcjeEskalacji(c: Ctx, t: DefTematu | undefined): OpcjaDialogu[] {
  const of = ["prezes", "agent", "dziennikarz"].includes(c.r.rola);
  const ob = t?.opcje.find((o) => o.ton === "obietnica");
  const ustTekst = ob ? jT(c, ["#ustap#"]) + " " + (jT(c, ob.t) ?? "") : jT(c, ["#ustap#"]);
  return tasujL(c.los, [
    { id: "esk:deeskaluj", ton: "wspierajacy" as TonOdp, tekst: jT(c, [of ? "#deeskalujOf#" : "#deeskaluj#"]) ?? "Spokojnie.", skutki: { morale: 2, relacja: 2 } },
    { id: "esk:twardo", ton: "grozba" as TonOdp, tekst: jT(c, [of ? "#twardoOf#" : "#twardo#"]) ?? "Dość.", skutki: { morale: -3, relacja: -4, szatnia: -1 }, uwaga: "autorytet kosztem relacji" },
    { id: "esk:ustap", ton: (ob ? "obietnica" : "wspierajacy") as TonOdp, tekst: popraw(ustTekst ?? "Dobra."), skutki: { morale: 3, relacja: 1, szatnia: -0.3 }, akcja: ob?.akcja, uwaga: ob ? "ustępujesz — obietnica do rozliczenia" : "ustępujesz" },
  ]);
}
function opcjeDopytania(c: Ctx, t: DefTematu): OpcjaDialogu[] {
  const ob = t.opcje.find((o) => o.ton === "obietnica");
  const lista: OpcjaDialogu[] = [
    { id: "dop:wymijajaco", ton: "neutralny", tekst: jT(c, ["#wymijajaco#"]) ?? "Zobaczymy.", skutki: { morale: -1 } },
    { id: "dop:szczerze", ton: "stanowczy", tekst: jT(c, ["#szczerze#"]) ?? "Szczerze? Nie.", skutki: { morale: -2, relacja: 2 } },
  ];
  if (t.konkret) lista.push({ id: "dop:konkret", ton: "obietnica", tekst: jT(c, t.konkret) ?? "Tak.", skutki: { morale: 4, relacja: 2 }, akcja: ob?.akcja, uwaga: "konkretna obietnica" });
  return tasujL(c.los, lista);
}

function nastepnyLubKoniec(ses: Sesja, nowe: Kwestia[]) {
  const c = ses.c;
  // v2: rozmowa może zejść na sprawy osobiste — po dobrze przyjętej odpowiedzi rozmówca sam się otwiera
  if (ses.idx + 1 >= ses.plan.length && ses.ostatniOdbior === "przyjal" && c.r.rola !== "agent" && c.r.rola !== "dziennikarz" && !ses.plan.some((id) => /^(p:|pr:|rel_|rodzina|marzenie|lek)/.test(id)) && czy(c.los, 0.18 + c.r.os.gadatliwosc * 0.18)) {
    const kand = TEMATY_OSOBISTE.filter((t) => t.role.includes(c.r.rola) && !ses.plan.includes(t.id) && (() => { try { return t.dostepny(c); } catch { return false; } })());
    if (kand.length) { const t = wazone(c.los, kand, (x) => 0.1 + x.pilnosc(c)); ses.plan.push(t.id); ses.ksztaltCz.push("zwrot:" + t.id); }
  }
  if (ses.idx + 1 < ses.plan.length && ses.ostatniOdbior !== "eskalacja") {
    ses.idx++;
    const t = tematPoId(ses.plan[ses.idx])!;
    const celPrzed = { ...c.cel };
    let ok = false; try { ok = t.dostepny(c); } catch { ok = false; }
    odswiezSloty(c);
    const wst = wypowiedzNpc(c, ["#wstepPoboczny#"], "neutralna", { bezStylu: true });
    const otw = wypowiedzNpc(c, t.npcZaczyna, t.emocja(c));
    const opcje = ok && otw ? instancjaOpcji(c, t) : [];
    if (ok && otw && opcje.length) {
      if (wst && c.r.os.polski >= 80) { const nazwa = /^\p{Lu}[\p{Ll}'-]+ \p{Lu}/u.test(otw.tekst); otw.tekst = popraw(wst.tekst + " " + (nazwa ? otw.tekst : otw.tekst.charAt(0).toLowerCase() + otw.tekst.slice(1))); if (otw.tlumaczenie) otw.tlumaczenie = popraw(wst.tekst + " " + otw.tlumaczenie); }
      nowe.push(otw);
      ses.etap = "poboczny";
      ses.wezel = { kwestie: nowe, opcje };
      return;
    }
    c.cel = celPrzed; ses.plan = ses.plan.slice(0, ses.idx); ses.idx--;
  }
  nowe.push(...zakonczenie(ses));
  ses.etap = "koniec"; ses.zakonczona = true; ses.wezel = { kwestie: nowe, opcje: [] };
  zapamietaj(c.s, c.r.klucz, "rozmowa", ses.plan.join("+"));
}

function zakonczenie(ses: Sesja): Kwestia[] {
  const c = ses.c;
  const oficjalny = ["prezes", "agent", "dziennikarz", "sedzia"].includes(c.r.rola);
  const plus = ses.bilans.morale + ses.bilans.sympatia >= 0 && ses.ostatniOdbior !== "eskalacja" && ses.ostatniOdbior !== "odrzucil";
  let typ: TypZamkniecia;
  if (ses.scena.telefon) typ = "telefon";
  else if (czy(c.los, 0.12)) typ = "przerwanie";
  else if (!plus) typ = ses.ostatniOdbior === "eskalacja" && c.r.os.temperament > 0.55 ? "trzask" : wez(c.los, ["cisza", "logistyka"] as TypZamkniecia[]);
  else typ = wazone(c.los, ["uscisk", "zart", "podziekowanie", "logistyka", "przypomnienie"] as TypZamkniecia[], (t) => (t === "zart" ? c.r.os.humor * 2 : t === "podziekowanie" ? 1 - c.r.os.ego : 1) * (oficjalny && (t === "zart" || t === "logistyka" || t === "przypomnienie") ? 0 : 1) * (c.r.rola !== "zawodnik" && t === "przypomnienie" ? 0 : 1));
  if (oficjalny && typ === "logistyka") typ = "uscisk";
  ses.ksztaltCz.push("z:" + typ);
  const Z = ZAMKNIECIA[typ];
  const out: Kwestia[] = [];
  const em: Emocja = plus ? (typ === "zart" ? "rozbawienie" : ses.ostatniOdbior === "przyjal" ? "radosc" : "neutralna") : typ === "trzask" ? "zlosc" : "chlod";
  if (Z.trener && (typ === "logistyka" || typ === "przypomnienie" || typ === "zart")) { const t = wypowiedzTrenera(c, Z.trener); if (t) out.push(t); }
  if (Z.npc) { const k = wypowiedzNpc(c, Z.npc, em, { intencja: plus ? "pozegnanie" : "zgoda" }); if (k) out.push(k); }
  if (Z.narracja) { const n = narracja(c, Z.narracja); if (n) out.push(n); }
  if (typ === "zart" && Z.trener && out.length && out[0].kto === "trener") out.push(out.shift()!);
  return out;
}

/** Zamknij rozmowę przed czasem (np. gracz wychodzi). */
export function przerwijRozmowe(ses: Sesja): Kwestia[] {
  if (ses.zakonczona) return [];
  const nowe = zakonczenie(ses);
  ses.zakonczona = true; ses.etap = "koniec"; ses.historia.push(...nowe);
  return nowe;
}

export { kiedy };
