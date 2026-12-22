// S5 i S6 (2.1.18) — życie klubu i trybuny u spikera.
// S5: minuta ciszy (pamięć zmarłego kibica — okazja z generatora kibiców), minuta aplauzu przy pożegnaniu legendy, jubileusz
//     (rok założenia z danych klubu), awans / mistrzostwo z historii, zbiórka charytatywna (akcja kibiców z silnika meczu),
//     partnerzy klubu (marki z gry), konkurs w przerwie, sklep kibica.
// S6: zapowiedź oprawy (sektorówka i inne — plan opraw meczu), doping „spiker kontra trybuna”, derby: spokojniejszy ton i apel.
// KROK 0 (README): brak przepisu dla tych komunikatów — zdania neutralne, bez kar i liczb spoza silnika gry.
// Unikalność: każdy spiker ma własny repertuar (konkurs, okrzyk z odzewem, słowa przy minucie ciszy i aplauzu, zapowiedź oprawy,
// podziękowanie partnerom) — przydzielany raz, różny od repertuaru każdego innego spikera (s.spikerzy.repertuar).
import type { MeczLive } from "../meczNaZywo";
import type { PokazOprawy } from "../oprawy";
import type { StanGry } from "../types";
import { haszDna, losDna } from "../dna";
import { dopKlubu } from "../odmiana";
import { okazjeMeczu } from "../generatorKibicow/okazje";
import { warunkiNaglosnienia, type SpikerKlubu, type StylSpikera } from "./osoba";
import { kwestiePrzedmeczowe, spikerMeczu, type KwestiaSpikera } from "./przebieg";
import { gospodarzZaGranica } from "./zagranica";
/** S7: za granicą życie klubu i doping gospodarza — bez danych o klubie zagranicznym, więc spiker o nich nie mówi. */
const obcy = (s: StanGry, m: MeczLive) => !!gospodarzZaGranica(s, m);

const K = (tekst: string, emocje = 0.3, po = 400): KwestiaSpikera => ({ kto: "spiker", tekst: tekst.replace(/\s+/g, " ").trim(), emocje, po });
const C = (tekst: string, po = 250): KwestiaSpikera => ({ kto: "kibice", tekst, emocje: 1, po });
const idMeczu = (s: StanGry, m: MeczLive) => `${s.sezon}|${s.kolejka}|${m.dom.klubId}|${m.gosc.klubId}`;
const los = (s: StanGry, m: MeczLive, sp: SpikerKlubu, t: string) => losDna(haszDna(`spiker-zycie:${sp.dna}|${idMeczu(s, m)}|${t}`));

// ——— repertuar (unikalny dla każdego spikera) ———
const KONKURSY = [
  "strzał z połowy boiska do pustej bramki", "trafienie piłką w poprzeczkę z linii pola karnego", "rzut karny na bramkę strzeżoną przez naszą maskotkę",
  "slalom z piłką między pachołkami na czas", "żonglerka — kto dłużej utrzyma piłkę w powietrzu", "podanie do obręczy zawieszonej w bramce",
  "strzał z rzutu rożnego prosto do bramki", "trzy strzały, trzy różne rogi bramki",
] as const;
const OKRZYKI: Record<StylSpikera, readonly [string, "klub" | "my" | "miasto"][]> = {
  showman: [["Kto wygra ten mecz?!", "klub"], ["Kto tu dziś rządzi?!", "my"], ["Nie słyszę! Kto gra u siebie?!", "klub"], ["Czyj to stadion?!", "klub"]],
  klasyczny: [["A teraz razem: kto jest u siebie?", "klub"], ["Szanowni Państwo, kogo dopingujemy?", "klub"], ["Skąd jest nasza drużyna?", "miasto"], ["Kto zagra dziś do końca?", "my"]],
  rzeczowy: [["Doping dla gospodarzy — kto gra u siebie?", "klub"], ["Kogo wspieramy?", "klub"], ["Kto jest dwunastym zawodnikiem?", "my"], ["Jakie miasto dziś gra?", "miasto"]],
  ludowy: [["Kto jest najlepszy w okolicy?", "klub"], ["A kto tu dziś przyszedł?", "my"], ["Czyja to wieś, czyje miasto?", "miasto"], ["Komu kibicujemy, kochani?", "klub"]],
  kibic: [["Kto?!", "klub"], ["Kto jest pan tu?!", "my"], ["Całe miasto — kto?!", "miasto"], ["Głośno: kto?!", "klub"]],
};
const CISZA = [
  "Prosimy o powstanie. Minutą ciszy uczcimy pamięć zmarłego kibica naszego klubu.",
  "Szanowni Państwo, prosimy o chwilę skupienia — minuta ciszy dla zmarłego kibica, który był z nami na tych trybunach.",
  "Proszę wstać. Minutą ciszy żegnamy naszego kibica.",
  "Prosimy o uszanowanie minuty ciszy. Wspominamy kibica, który odszedł.",
] as const;
const APLAUZ = [
  "Prosimy o minutę aplauzu dla legendy naszego klubu!", "Wstańmy i podziękujmy oklaskami — minuta aplauzu!",
  "Cały stadion — minuta braw na pożegnanie!", "Oklaski, Szanowni Państwo, należą się jak nikomu!",
] as const;
const OPRAWA = [
  "Prosimy spojrzeć na trybunę gospodarzy — kibice przygotowali", "Uwaga! Kibice gospodarzy rozwijają",
  "Kibice przygotowali dziś coś specjalnego —", "Zwróćcie uwagę na młyn — kibice pokazują",
] as const;
const PARTNERZY = [
  "Dziękujemy partnerom klubu", "Ten mecz wspierają partnerzy klubu", "Podziękowania dla partnerów, bez których nie byłoby tego meczu",
  "Brawa dla partnerów klubu",
] as const;
export interface RepertuarSpikera { konkurs: number; okrzyk: number; cisza: number; aplauz: number; oprawa: number; partnerzy: number }
const POLA: [keyof RepertuarSpikera, number][] = [["konkurs", KONKURSY.length], ["okrzyk", 4], ["cisza", CISZA.length], ["aplauz", APLAUZ.length], ["oprawa", OPRAWA.length], ["partnerzy", PARTNERZY.length]];
const podpis = (r: RepertuarSpikera) => POLA.map(([k]) => r[k]).join(".");
const rejestr = (s: StanGry): Record<string, RepertuarSpikera> => {
  const x = s as StanGry & { spikerzy?: { profile: Record<string, unknown>; repertuar?: Record<string, RepertuarSpikera> } };
  return ((x.spikerzy ??= { profile: {} }).repertuar ??= {});
};
/** Repertuar spikera — z DNA, przydzielony raz; ponowne losowanie, dopóki pokrywa się z repertuarem innego spikera. */
export function repertuarSpikera(s: StanGry, sp: SpikerKlubu): RepertuarSpikera {
  const reg = rejestr(s); const z = reg[sp.kto]; if (z) return z;
  const zajete = new Set(Object.values(reg).map(podpis));
  let r: RepertuarSpikera = { konkurs: 0, okrzyk: 0, cisza: 0, aplauz: 0, oprawa: 0, partnerzy: 0 };
  for (let n = 0; n < 400; n++) {
    const L = losDna(haszDna(`spiker-repertuar:${sp.dna}#${n}`));
    r = Object.fromEntries(POLA.map(([k, ile]) => [k, Math.floor(L() * ile) % ile])) as unknown as RepertuarSpikera;
    if (!zajete.has(podpis(r))) break;
  }
  reg[sp.kto] = r; return r;
}

/** Krótka nazwa do odzewu trybun (pierwsze słowo nazwy bez skrótów organizacyjnych: „Wisła Kraków” → „Wisła”). */
export function okrzykKlubu(nazwa: string): string {
  const sl = nazwa.split(/\s+/).filter((w) => w && !/^(KS|MKS|GKS|LKS|RKS|TS|UKS|GLKS|KP|SKS|MLKS|GMKS|LZS|FC|Klub|Sportowy|Piłkarski|Miejski|Gminny|Ludowy)$/i.test(w) && !/^\d/.test(w) && !/^[A-ZŁŚŻŹĆŃÓĘĄ]{2,5}$/.test(w));
  return sl[0] ?? nazwa;
}

// ——— S5: życie klubu ———
/** Okazje meczu u spikera (po wyjściu drużyn): jubileusz, minuta ciszy, minuta aplauzu, awans/mistrzostwo, start sezonu. */
export function kwestieZyciaKlubu(s: StanGry, m: MeczLive): KwestiaSpikera[] {
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId]; if (!kd || !kg || obcy(s, m)) return [];
  const sp = spikerMeczu(s, m), rep = repertuarSpikera(s, sp), r = los(s, m, sp, "okazje");
  let ok: ReturnType<typeof okazjeMeczu> = [];
  try { ok = okazjeMeczu(s, kd, kg, { puchar: !!m.puchar, kolejka: s.kolejka }); } catch { /* stare zapisy */ }
  const out: KwestiaSpikera[] = [];
  const jest = (t: string) => ok.find((o) => o.typ === t);
  const pam = jest("pamiec");
  if (pam) out.push(K(CISZA[rep.cisza], 0, 900));
  const leg = jest("pozegnanie_legendy")?.legenda;
  if (leg) {
    const dor = leg.mecze ? ` ${leg.mecze} meczów w naszych barwach${leg.sezony ? `, ${leg.sezony} sezonów` : ""}.` : "";
    out.push(K(`Dziś ostatni mecz u siebie ${leg.kapitan ? "naszego kapitana" : "naszego zawodnika"}${leg.numer ? ` z numerem ${leg.numer}` : ""} — ${leg.imie} ${leg.nazwisko}.${dor}`, 0.6, 900));
    out.push(K(APLAUZ[rep.aplauz], 0.8, 400)); out.push(C(`Dziękujemy! ${leg.nazwisko}!`, 300));
  }
  const jub = jest("jubileusz");
  if (jub?.lat) out.push(K(sp.styl === "showman" || sp.styl === "kibic" ? `${jub.lat} lat! W tym sezonie nasz klub świętuje ${jub.lat}-lecie — sto lat, sto lat!` : `W tym sezonie ${kd.nazwa} obchodzi ${jub.lat}-lecie istnienia. Dziękujemy wszystkim, którzy tworzyli ten klub.`, 0.6, 700));
  const aw = jest("mistrzostwo") ?? jest("awans");
  if (aw) out.push(K(aw.typ === "mistrzostwo" ? `Po raz pierwszy u siebie jako mistrz: ${aw.liga ?? "rozgrywek"}! Brawa dla drużyny!` : `Pierwszy mecz u siebie po awansie (${aw.liga ?? "nowa liga"}). Witamy w nowej lidze!`, 0.7, 600));
  else if (jest("start_sezonu") && sp.cechy.gadatliwosc >= 8) out.push(K(r() < 0.5 ? "Witamy w nowym sezonie! Cieszymy się, że znów jesteście z nami." : "Pierwszy mecz sezonu u siebie — witamy z powrotem!", 0.4, 600));
  return out;
}

/** Komplet przed meczem: S2 (powitanie → składy → sędziowie → wyjście) + S5 (okazje) + S6 (derby). */
export function kwestiePrzedmeczoweZycie(s: StanGry, m: MeczLive, o: { odzew: boolean } = { odzew: true }): KwestiaSpikera[] {
  const sp = obcy(s, m) ? undefined : spikerMeczu(s, m);
  const mlodz = sp?.mlodziez ? [K("Witamy na meczu drużyn młodzieżowych. Prosimy o życzliwy doping dla młodych zawodników obu drużyn.", 0, 700)] : []; // S8: spokojny ton
  return [...kwestiePrzedmeczowe(s, m, o), ...mlodz, ...kwestieZyciaKlubu(s, m), ...kwestieDerby(s, m)];
}

/** Przerwa (S5): partnerzy klubu (marki z gry), konkurs dla kibiców, sklep kibica, podziękowanie za zbiórkę. */
export function kwestiePrzerwy(s: StanGry, m: MeczLive): KwestiaSpikera[] {
  const kd = s.kluby[m.dom.klubId]; if (!kd || obcy(s, m)) return [];
  const sp = spikerMeczu(s, m), rep = repertuarSpikera(s, sp), r = los(s, m, sp, "przerwa");
  const w = warunkiNaglosnienia(s, m.poziom, m.puchar);
  const out: KwestiaSpikera[] = [];
  const marki = m.dom.klubId === s.mojKlub ? (s.sponsorzy ?? []).filter((x) => x.typ !== "techniczny" && x.typ !== "producent").map((x) => x.nazwa).filter(Boolean).slice(0, 3) /* marki z gry (bez katalogu marek strojów) */ : [];
  if (marki.length) out.push(K(`${PARTNERZY[rep.partnerzy]}: ${marki.join(", ")}.`, 0.2, 0));
  else if (w.naglosnienie !== "megafon") out.push(K(`${PARTNERZY[rep.partnerzy]}.`, 0.2, 0));
  if ((m.bezp?.widzowie ?? 1) > 0) {
    const udany = haszDna(`konkurs|${sp.dna}|${idMeczu(s, m)}`) % 4 === 0;
    out.push(K(`W przerwie konkurs dla kibiców: ${KONKURSY[rep.konkurs]}.${sp.cechy.humor >= 12 ? " Trzymamy kciuki, a bramkarzy prosimy o litość!" : ""}`, 0.4, 700));
    out.push(K(udany ? "Udało się! Brawo — nagroda od partnerów klubu trafia do kibica!" : r() < 0.5 ? "Niestety obok — ale za odwagę brawa!" : "Tym razem nie wyszło. Zapraszamy na kolejny konkurs!", udany ? 0.8 : 0.3, 3500));
    if (udany && sp.styl !== "rzeczowy") out.push(C("Brawo!"));
  }
  if (w.naglosnienie === "pelne") out.push(K(r() < 0.5 ? `Zapraszamy do sklepu kibica ${dopKlubu(kd.nazwa)} — szaliki i koszulki czekają.` : "Sklep kibica jest otwarty w przerwie i po meczu.", 0.2, 900));
  out.push(...kwestieZbiorki(s, m, 1));
  return out;
}

/** Zbiórka charytatywna (akcja kibiców gospodarzy w silniku meczu, ❤️ w relacji) — podziękowanie spikera; raz na połowę. */
export function kwestieZbiorki(s: StanGry, m: MeczLive, polowa: 1 | 2): KwestiaSpikera[] {
  const jest = (m.komentarz ?? []).some((c) => c.typ === "kibice" && c.tekst.startsWith("❤️") && /zbiórk/.test(c.tekst) && (polowa === 1 ? !/^(4[6-9]|[5-9]\d|1\d\d)/.test(c.min) : /^(4[6-9]|[5-9]\d|1\d\d)/.test(c.min)));
  if (!jest || obcy(s, m)) return [];
  const sp = spikerMeczu(s, m);
  return [K(sp.styl === "rzeczowy" ? "Dziękujemy za udział w zbiórce na trybunach." : "Z całego serca dziękujemy za każdy grosz wrzucony do puszek — to jest nasza drużyna poza boiskiem!", 0.5, 800)];
}

// ——— S6: trybuny ———
/** Zapowiedź oprawy (sektorówka, kartoniada…) — tylko trybuna gospodarzy i bez pirotechniki (race: komunikaty S3). */
export function kwestieOprawy(s: StanGry, m: MeczLive, p: PokazOprawy): KwestiaSpikera[] {
  if (p.o.pirotechnika || p.o.rodzaj === "pirotechniczna" || obcy(s, m)) return [];
  const sp = spikerMeczu(s, m), rep = repertuarSpikera(s, sp);
  if (p.sektor === "gosci") return sp.styl === "klasyczny" || sp.styl === "rzeczowy" ? [K("Brawa również dla kibiców gości za przygotowaną oprawę.", 0.2, 1500)] : [];
  const co = p.o.rodzaj === "sektorowka" || p.o.rodzaj === "dwupoziomowa" ? "sektorówkę" : p.o.rodzaj === "kartoniada" ? "kartoniadę" : p.o.rodzaj === "szaliki" ? "choreografię z szalikami" : p.o.rodzaj === "flagi_na_kijach" ? "flagi na kijach" : p.o.rodzaj === "folie" ? "oprawę z folii" : "oprawę";
  const haslo = p.o.haslo && sp.cechy.lokalnosc >= 10 ? ` Hasło: „${p.o.haslo}”.` : "";
  const t = `${OPRAWA[rep.oprawa]} ${co}!`;
  return [K(`${t}${haslo}`, 0.7, 0), C(sp.zwroty.brawa ? "Brawo!" : "", 2500)].filter((k) => k.tekst);
}

/** Minuta dopingu „spiker kontra trybuna” — deterministyczna dla meczu (druga połowa, 55.–79. min). */
export const minutaDopingu = (s: StanGry, m: MeczLive) => 55 + (haszDna(`doping|${idMeczu(s, m)}`) % 25);

/** Doping „spiker kontra trybuna”: okrzyk spikera i odzew kibiców (3×); na derbach zamiast tego apel o sportowy doping. */
export function kwestieDopingu(s: StanGry, m: MeczLive): KwestiaSpikera[] {
  const kd = s.kluby[m.dom.klubId]; if (!kd || (m.bezp?.widzowie ?? 1) <= 0 || obcy(s, m)) return [];
  const sp = spikerMeczu(s, m), rep = repertuarSpikera(s, sp);
  if (sp.mlodziez) return []; // S8: mecz młodzieżowy — bez okrzyków „spiker kontra trybuna”
  if (m.derby || m.bezp?.derby) return [K(sp.styl === "kibic" || sp.styl === "showman" ? "Gorąco, ale sportowo! Wspieramy swoich, rywala szanujemy." : "Prosimy o sportowy doping. Derby wygrywa się na boisku.", 0.15, 0)];
  const [okrzyk, odzew] = OKRZYKI[sp.styl][rep.okrzyk];
  const od = odzew === "klub" ? `${okrzykKlubu(kd.nazwa)}!` : odzew === "miasto" ? `${kd.miasto}!` : "My!";
  const out: KwestiaSpikera[] = [];
  const ile = sp.cechy.temperament >= 14 ? 3 : 2;
  for (let i = 0; i < ile; i++) { out.push(K(i ? (i === ile - 1 ? "Głośniej!" : "Jeszcze raz!") : okrzyk, 0.9, i ? 300 : 0)); out.push(C(od)); }
  out.push(K(sp.zwroty.doping, 0.7, 400));
  return out;
}

/** Derby (S6): osobny, spokojniejszy ton i apel o spokój przed meczem. */
export function kwestieDerby(s: StanGry, m: MeczLive): KwestiaSpikera[] {
  if (!(m.derby || m.bezp?.derby) || obcy(s, m)) return [];
  const kg = s.kluby[m.gosc.klubId]; if (!kg) return [];
  const sp = spikerMeczu(s, m), r = los(s, m, sp, "derby");
  return [K(`Szanowni Państwo, przed nami derby. ${r() < 0.5 ? `Witamy także kibiców ${dopKlubu(kg.nazwa)}.` : "To święto dla obu stron."} Prosimy o doping bez obrażania rywala, o spokój na trybunach i wykonywanie poleceń służb porządkowych.`, 0.1, 900)];
}
