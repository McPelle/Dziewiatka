// S2 (2.1.18) — przebieg meczu u spikera: powitanie, składy (kibice odkrzykują nazwiska swoich), sędziowie, wyjście drużyn,
// gol (spiker podaje numer i imię → trybuny nazwisko), zmiany, doliczony czas, frekwencja, zawodnik meczu, pożegnanie.
// Kwestie są listą (spiker / chór kibiców) — UI (ui/spiker) mówi je po kolei głosem roli „spiker” i pokazuje napisy.
// Deterministyczne (ziarno meczu + spiker), styl i pamięć spikera z osoba.ts. Liczby tylko z silnika gry.
// Zwyczaj i wymogi (README): UEFA Stadium Infrastructure Regulations art. 23 (system nagłośnienia), UEFA Safety and Security
// Regulations art. 46 (zatrzymanie kibiców — komunikat przez nagłośnienie w ich języku, powtórzony przed końcem meczu),
// regulamin 1.–3. Ligi PZPN 2026/27 art. 19 ust. 2 (spiker wśród obowiązków organizatora).
import type { MeczLive, ScenGol } from "../meczNaZywo";
import type { StanGry, Zawodnik } from "../types";
import { dopKlubu } from "../odmiana";
import { odm } from "../losuj";
import { haszDna, losDna } from "../dna";
import { bilansZRywalem } from "../zywySwiat";
import { sedziaNaZywo } from "../generatorSedziow/obsada";
import { spikerKlubu, spikerObcy, warunkiNaglosnienia, type SpikerKlubu, type StylSpikera } from "./osoba";
import { gospodarzZaGranica, jezykGosci, kwestieHymnow, mlodziezowy, obceDoliczony, obceFrekwencja, obceGol, obcePowitanie, obcePozegnanie, obceSklady, obceZmiana } from "./zagranica";
import { JEZYKI } from "./jezyki";

export interface KwestiaSpikera { kto: "spiker" | "kibice"; tekst: string; emocje: number; /** pauza przed kwestią (ms) */ po: number; /** S7: język kwestii (BCP 47), gdy nie polski */ jezyk?: string; /** S7: polskie tłumaczenie (napisy) */ pl?: string }
const K = (tekst: string, emocje = 0.3, po = 400): KwestiaSpikera => ({ kto: "spiker", tekst: tekst.replace(/\s+/g, " ").trim(), emocje, po });
const C = (tekst: string, po = 250): KwestiaSpikera => ({ kto: "kibice", tekst, emocje: 1, po });
const idMeczu = (s: StanGry, m: MeczLive) => `${s.sezon}|${s.kolejka}|${m.dom.klubId}|${m.gosc.klubId}`;
const los = (s: StanGry, m: MeczLive, sp: SpikerKlubu, t: string) => losDna(haszDna(`spiker-kw:${sp.dna}|${idMeczu(s, m)}|${t}`));
const cz = <T,>(r: () => number, t: readonly T[]) => t[Math.floor(r() * t.length) % t.length];
const imieNaz = (z?: Zawodnik) => (z ? `${z.imie} ${z.nazwisko}`.trim() : "");
// Sesja 7: repertuar spikera z DNA — własny zwrot z osoba.ts zostaje (pierwszy), do tego 2–3 inne z puli stylu wybrane z DNA;
// na meczu jeden z nich (ziarno meczu). Okrzyk przy golu zostaje stałym znakiem rozpoznawczym spikera.
const PULA: Record<"doping" | "pozegnanie" | "brawa", Record<StylSpikera, string[]>> = {
  doping: {
    showman: ["Niech ten stadion zadrży!", "Chcę was usłyszeć — wszyscy!", "Pokażmy, kto tu gra u siebie!", "Głośno, głośniej, najgłośniej!", "Głośniej! Niech nas słychać w całym mieście!"],
    klasyczny: ["Gorąco zachęcamy do dopingu.", "Szanowni Państwo, wspierajmy naszych zawodników.", "Prosimy o głośny, sportowy doping.", "Pomóżmy drużynie z trybun.", "Wspierajmy naszą drużynę!"],
    rzeczowy: ["Zachęcamy do kulturalnego dopingu.", "Prosimy o wsparcie drużyny.", "Wspierajmy zespół.", "Zachęcamy do dopingu."],
    ludowy: ["No to co, ludzie — pokrzyczymy?", "Gardła w górę, panie i panowie!", "Kto żyw — dopinguje!", "Dalej, dalej, nie śpimy na ławkach!", "No, kochani, pomóżmy chłopakom!"],
    kibic: ["Razem do końca — śpiewamy!", "Ręce w górę, gramy u siebie!", "Słychać was? Głośniej!", "Wszyscy razem: {kd}!", "Nie siadamy, śpiewamy!"],
  },
  pozegnanie: {
    showman: ["To był wieczór! Do zobaczenia!", "Dziękuję wam, jesteście najlepsi!", "Wracajcie na kolejny mecz — czekamy!", "Dziękuję, byliście wspaniali!"],
    klasyczny: ["Dziękujemy za obecność i zapraszamy ponownie.", "Szanowni Państwo, dziękujemy i do zobaczenia.", "Zapraszamy na kolejny mecz na naszym stadionie.", "Dziękujemy i zapraszamy na kolejne spotkanie."],
    rzeczowy: ["Dziękujemy za uwagę.", "Prosimy o bezpieczny powrót do domu.", "Do zobaczenia na kolejnym meczu.", "Dziękujemy. Do zobaczenia."],
    ludowy: ["No to do domu, ostrożnie na drodze!", "Dzięki, żeście byli — do następnego!", "Zdrowia i do zobaczenia przy następnym meczu!", "Bezpiecznego powrotu, do następnego!"],
    kibic: ["Dzięki, że jesteście z nami — do następnego!", "Zawsze razem z {kd}!", "Do zobaczenia na trybunach!", "Do następnego meczu — jak zawsze razem!"],
  },
  brawa: {
    showman: ["Oklaski, Proszę Państwa!", "Wielkie oklaski!", "Wielkie brawa!"],
    klasyczny: ["Podziękujmy brawami.", "Brawa dla zawodnika.", "Podziękujmy oklaskami."],
    rzeczowy: ["Dziękujemy.", "Oklaski.", ""],
    ludowy: ["Klaśnijmy porządnie!", "Brawa, brawa!", "No to brawka dla niego!"],
    kibic: ["Oklaski dla naszego!", "Brawa, zasłużył!", "Brawa dla naszego!"],
  },
};
const PODPIS = ["Przy mikrofonie był{a} {kto}.", "Mówił{a} do Państwa {kto}.", "Z Państwem był{a} {kto}.", "Spikerem zawodów był{a} {kto}."];
/** 2.1.23: eksport dla spikera hali i plaży (meczFP.ts) — bez zmian dla 11 × 11. */
export function repertuar(sp: SpikerKlubu, rodzaj: keyof typeof PULA): string[] {
  const rr = losDna(haszDna(`spiker-rep:${sp.dna}|${rodzaj}`)), pula = PULA[rodzaj][sp.styl] ?? [];
  const wlasny = sp.zwroty[rodzaj], reszta = pula.filter((x) => x !== wlasny).map((x) => ({ x, w: rr() })).sort((a, b) => a.w - b.w).map((o) => o.x);
  return [wlasny, ...reszta.slice(0, 2 + Math.floor(rr() * 2))];
}
/** Zwrot z repertuaru: rotacja wg numeru meczu domowego w sezonie (kolejne mecze — kolejne zwroty, bez powtórki pod rząd);
 *  bez licznika frekwencji — z ziarna meczu. */
const zwrot = (s: StanGry, m: MeczLive, sp: SpikerKlubu, rodzaj: keyof typeof PULA, r: () => number) => {
  const rep = repertuar(sp, rodzaj), f = s.frekwencjaSezonu, nr = f && f.klubId === m.dom.klubId ? f.mecze : -1;
  const t = nr >= 0 ? rep[(nr + (sp.dna % rep.length)) % rep.length] : cz(r, rep);
  return t.replace("{kd}", s.kluby[m.dom.klubId]?.nazwa ?? "");
};
export const podpis = (sp: SpikerKlubu) => { const rr = losDna(haszDna(`spiker-podpis:${sp.dna}`)); return PODPIS[Math.floor(rr() * PODPIS.length)].replace("{a}", sp.plec === "K" ? "a" : "").replace("{kto}", `${sp.imie} ${sp.nazwisko}`); };

/** Spiker meczu = spiker stadionu gospodarza (S1); za granicą — miejscowy w języku kraju (S7). Nagłośnienie tego meczu
 *  (filtr głosu) i ton meczu młodzieżowego (S8). */
export function spikerMeczu(s: StanGry, m: MeczLive): SpikerKlubu {
  const ob = gospodarzZaGranica(s, m);
  const sp = ob ? spikerObcy(s, ob.klucz, ob.kraj, ob.jezyk, m.dom.klubId) : spikerKlubu(s, m.dom.klubId, m.poziom);
  return { ...sp, naglosnienie: ob ? "pelne" : warunkiNaglosnienia(s, m.poziom, m.puchar).naglosnienie, mlodziez: mlodziezowy(s, m) };
}
const zaGranica = (s: StanGry, m: MeczLive) => !!gospodarzZaGranica(s, m);

/** Powitanie: spiker się przedstawia, wita gości, pamięć (od kiedy przy mikrofonie, ostatni mecz z rywalem). */
export function kwestiePowitania(s: StanGry, m: MeczLive): KwestiaSpikera[] {
  const sp = spikerMeczu(s, m), r = los(s, m, sp, "powitanie");
  if (sp.jezyk) return obcePowitanie(s, m, sp);
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId]; if (!kd || !kg) return [];
  const w = warunkiNaglosnienia(s, m.poziom, m.puchar);
  const przy = sp.wolontariusz ? `Przy megafonie ${sp.imie} ${sp.nazwisko}.` : cz(r, [`Przy mikrofonie ${sp.imie} ${sp.nazwisko}.`, `Mówi ${sp.imie} ${sp.nazwisko}, spiker zawodów.`, `Witam Państwa — ${sp.imie} ${sp.nazwisko} przy mikrofonie.`]);
  const staz = sp.od != null && s.sezon - sp.od >= 3 && sp.cechy.gadatliwosc >= 10 ? ` To mój ${s.sezon - sp.od + 1}. sezon przy tym mikrofonie.` : "";
  const obiekt = kd.stadion ? (/^stadion/i.test(kd.stadion) ? `na obiekcie ${kd.stadion}` : `na stadionie ${kd.stadion}`) : `na stadionie w miejscowości ${kd.miasto}`;
  const rozg = m.puchar ? `spotkanie ${m.puchar.nazwa}` : `mecz ${s.kolejka + 1}. kolejki ${s.ligi[m.poziom - 1]?.nazwa ?? "ligi"}`;
  let pamiec = "";
  if (m.dom.klubId === s.mojKlub) { const b = bilansZRywalem(s, kg.nazwa); if (b.ostatni && sp.cechy.gadatliwosc >= 8) pamiec = ` Ostatnio z tym rywalem: ${b.ostatni.my} do ${b.ostatni.oni}${b.ostatni.my > b.ostatni.oni ? " dla nas" : ""}. Pamiętamy!`; }
  const goscie = cz(r, [`Witamy kibiców ${dopKlubu(kg.nazwa)}.`, `Gorące powitanie dla drużyny gości — ${kg.nazwa}!`, `Witamy przyjezdnych z miejscowości ${kg.miasto}.`]);
  return [K(`${cz(r, ["Dzień dobry Państwu!", "Witamy serdecznie!", "Drodzy kibice!"])} ${przy}${staz} Witamy ${obiekt} na meczu, w którym ${kd.nazwa} podejmuje ${kg.nazwa} — ${rozg}. ${goscie}${pamiec}`, 0.5, 0),
    ...(w.telebim ? [K("Zapraszamy do śledzenia powtórek na telebimie.", 0.2)] : [])];
}

/** Składy: najpierw goście (krótko), potem gospodarze — spiker numer i imię, kibice nazwisko (polski zwyczaj). */
export function kwestieSkladow(s: StanGry, m: MeczLive, o: { odzew: boolean } = { odzew: true }): KwestiaSpikera[] {
  const sp = spikerMeczu(s, m), r = los(s, m, sp, "sklady");
  if (sp.jezyk) return obceSklady(s, m, sp);
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId]; if (!kd || !kg) return [];
  const xi = (ids: string[]) => ids.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z).sort((a, b) => (a.poz === "BR" ? -1 : 0) - (b.poz === "BR" ? -1 : 0) || (a.numer ?? 99) - (b.numer ?? 99));
  const out: KwestiaSpikera[] = [];
  const g = xi(m.gosc.start.length ? m.gosc.start : m.gosc.naBoisku);
  if (g.length) out.push(K(`Skład drużyny gości, ${kg.nazwa}: ${g.map((z) => `${z.numer ?? ""} ${imieNaz(z)}`.trim()).join(", ")}.`, 0.1, 600));
  out.push(K(cz(r, [`A teraz skład gospodarzy! ${kd.nazwa}!`, `Proszę Państwa, skład naszej drużyny!`, `Skład ${dopKlubu(kd.nazwa)} — pomóżcie mi!`]), 0.6, 800));
  for (const z of xi(m.dom.start.length ? m.dom.start : m.dom.naBoisku)) {
    out.push(K(`Z numerem ${z.numer ?? ""}… ${z.imie}…`, 0.6, 300));
    if (o.odzew) out.push(C(`${z.nazwisko}!`));
  }
  const [ti, tn] = kd.trenerImie && kd.trenerNazwisko ? [kd.trenerImie, kd.trenerNazwisko] : kd.id === s.mojKlub && s.trener ? [s.trener.split(" ")[0], s.trener.split(" ").slice(1).join(" ")] : ["", ""];
  if (ti && tn) { out.push(K(cz(r, ["Trener —", "Szkoleniowiec gospodarzy —", "Pierwszy trener —"]) + ` ${ti}…`, 0.5, 300)); if (o.odzew) out.push(C(`${tn}!`)); }
  return out;
}

/** Sędziowie zawodów (z obsady meczu — ta sama co w silniku i na planszy). */
export function kwestieSedziow(s: StanGry, m: MeczLive): KwestiaSpikera[] {
  if (zaGranica(s, m)) return []; // brak zestawu zdań o sędziach w innych językach — spiker gospodarza ich nie przedstawia
  try {
    const o = sedziaNaZywo(s, m).obsada;
    const as = o.asystenci.filter((a) => a.imie || a.nazwisko).map((a) => `${a.imie} ${a.nazwisko}`.trim());
    return [K(`Sędzią głównym zawodów jest ${o.glowny.imie} ${o.glowny.nazwisko}${as.length ? `, asystują ${as.join(" i ")}` : ""}${o.techniczny ? `, sędzia techniczny — ${o.techniczny.imie} ${o.techniczny.nazwisko}` : ""}.`, 0.1, 500)];
  } catch { return []; }
}

/** Wyjście drużyn na murawę. */
export function kwestieWyjscia(s: StanGry, m: MeczLive): KwestiaSpikera[] {
  const sp = spikerMeczu(s, m), r = los(s, m, sp, "wyjscie");
  if (sp.jezyk) return [];
  return [K(`${cz(r, ["Proszę Państwa — drużyny wychodzą na boisko!", "Na murawę wychodzą obie drużyny!", "Powitajmy zawodników!", "Proszę Państwa, na boisko wychodzą zespoły!", "Zawodnicy wchodzą na murawę!", "Oto drużyny!"])} ${zwrot(s, m, sp, "doping", r)}`, 0.8, 300)];
}

/** Gol: gospodarze — numer i imię, trybuny nazwisko (showman powtarza); goście — rzeczowo; zawsze stan meczu. */
export function kwestieGola(s: StanGry, m: MeczLive, g: ScenGol): KwestiaSpikera[] {
  const sp = spikerMeczu(s, m), nrG = m.gole.indexOf(g), r = los(s, m, sp, `gol|${nrG}`);
  if (sp.jezyk) return obceGol(s, m, sp, g);
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId], z = s.zawodnicy[g.strzelec]; if (!kd || !kg) return [];
  const dotad = m.gole.slice(0, nrG + 1), gd = dotad.filter((x) => x.klubId === m.dom.klubId).length, gg = dotad.length - gd; // stan po tej bramce (samobój liczony w klubId beneficjenta)
  const stan = K(`Stan meczu: ${kd.nazwa} ${nrG >= 0 ? gd : m.gd}, ${kg.nazwa} ${nrG >= 0 ? gg : m.gg}.`, 0.2, 900);
  const dom = g.klubId === m.dom.klubId;
  if (g.typ === "samoboj" || !z) return [K(`Bramka ${g.typ === "samoboj" ? "samobójcza" : ""} — gol dla ${dom ? dopKlubu(kd.nazwa) : "gości"}, ${g.min}. minuta.`, dom ? 0.6 : 0.1, 0), stan];
  if (!dom) return [K(`Bramkę dla ${dopKlubu(kg.nazwa)} w ${g.min}. minucie zdobył ${imieNaz(z)}.`, 0, 0), stan];
  const out: KwestiaSpikera[] = [K(sp.zwroty.gol, 0.95, 0)];
  // dokładność: spiker z niską dokładnością czasem myli numer i od razu się poprawia
  if (sp.cechy.dokladnosc <= 4 && r() < 0.35 && z.numer) out.push(K(`Bramkę zdobył zawodnik z numerem ${z.numer + 1}… przepraszam, z numerem ${z.numer}!`, 0.8, 300));
  else out.push(K(`Bramkę dla ${dopKlubu(kd.nazwa)} zdobył zawodnik z numerem ${z.numer ?? ""}…`, 0.9, 300));
  const razy = sp.styl === "showman" || sp.styl === "kibic" ? 3 : sp.styl === "rzeczowy" ? 1 : 2;
  for (let i = 0; i < razy; i++) { out.push(K(`${z.imie}…`, 0.95, 250)); out.push(C(`${z.nazwisko}!`)); }
  const ile = m.gole.filter((x) => x.strzelec === g.strzelec && x.typ !== "samoboj" && m.gole.indexOf(x) <= nrG).length;
  if (ile >= 2) out.push(K(ile === 3 ? "Hat-trick! Trzecia bramka tego zawodnika!" : `To jego ${ile === 2 ? "druga" : `${ile}.`} bramka w tym meczu!`, 0.8, 300));
  out.push(stan);
  return out;
}

/** Zmiana zawodnika. */
export function kwestieZmiany(s: StanGry, m: MeczLive, klubId: string, schodzi: string, wchodzi: string, licznik: number): KwestiaSpikera[] {
  const sp = spikerMeczu(s, m), r = los(s, m, sp, `zmiana|${licznik}`);
  if (sp.jezyk) return obceZmiana(s, m, sp, klubId, schodzi, wchodzi);
  const gosp = klubId === m.dom.klubId, kl = s.kluby[klubId], zs = s.zawodnicy[schodzi], zw = s.zawodnicy[wchodzi]; if (!zs || !zw || !kl) return [];
  const wst = cz(r, [`Zmiana w drużynie ${gosp ? "gospodarzy" : "gości"}.`, `Zmiana w zespole ${dopKlubu(kl.nazwa)}.`, `${gosp ? "Gospodarze" : "Goście"} dokonują zmiany.`, `Uwaga, zmiana w ${gosp ? "naszej drużynie" : "drużynie gości"}.`, `Zmiana zawodnika w zespole ${dopKlubu(kl.nazwa)}.`]);
  if (!gosp) return [K(`${wst} Schodzi ${imieNaz(zs)}, wchodzi ${imieNaz(zw)}.`, 0, 0)];
  return [K(`${wst} Boisko opuszcza zawodnik z numerem ${zs.numer ?? ""}, ${imieNaz(zs)}. ${zwrot(s, m, sp, "brawa", r)}`, 0.4, 0), K(`W jego miejsce — z numerem ${zw.numer ?? ""}… ${zw.imie}…`, 0.6, 500), C(`${zw.nazwisko}!`)];
}

/** Doliczony czas (z silnika). */
export function kwestieDoliczonego(s: StanGry, m: MeczLive, minut: number, polowa: number): KwestiaSpikera[] {
  if (minut <= 0) return [];
  const sp = spikerMeczu(s, m), r = los(s, m, sp, `dolicz|${polowa}`);
  if (sp.jezyk) return obceDoliczony(sp, minut);
  return [K(cz(r, [`Sędzia doliczył ${odm(minut, "minutę", "minuty", "minut")}.`, `Do ${polowa === 1 ? "pierwszej" : "drugiej"} połowy doliczono ${odm(minut, "minutę", "minuty", "minut")}.`]), 0.3, 0)];
}

/** Frekwencja (2. połowa) — pamięć: porównanie ze średnią sezonu klubu gracza, gdy znana. */
export function kwestieFrekwencji(s: StanGry, m: MeczLive, widzowie: number): KwestiaSpikera[] {
  if (widzowie <= 0) return [];
  const sp = spikerMeczu(s, m), r = los(s, m, sp, "frekwencja");
  if (sp.jezyk) return obceFrekwencja(sp, widzowie);
  const liczba = String(Math.round(widzowie)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const f = s.frekwencjaSezonu; const sr = f && f.klubId === m.dom.klubId && f.mecze >= 2 ? f.suma / f.mecze : 0;
  const por = sr && widzowie > sr * 1.15 ? " " + cz(r, ["To więcej niż średnio w tym sezonie — dziękujemy!", "Dziękujemy, że jest Was dziś więcej niż zwykle!", "Takiej frekwencji dawno nie było — brawo, kibice!", "Więcej niż średnia sezonu — dziękujemy za obecność!"]) : "";
  return [K(`${cz(r, [`Dzisiejsze spotkanie ogląda ${liczba} widzów.`, `Oficjalna frekwencja: ${liczba} widzów.`, `Na trybunach zasiadło dziś ${liczba} widzów.`])}${por}`, 0.3, 0)];
}

/** Zawodnik meczu — najwyższa ocena gry (oceny silnika). */
export function zawodnikMeczu(s: StanGry, m: MeczLive): Zawodnik | undefined {
  let best: string | undefined, bo = -1;
  for (const id of [...m.dom.zagrali, ...m.gosc.zagrali, ...m.dom.naBoisku, ...m.gosc.naBoisku]) { const o = m.oceny?.[id] ?? -1; if (o > bo || (o === bo && best && id < best)) { bo = o; best = id; } }
  return best && bo > 0 ? s.zawodnicy[best] : undefined;
}
export function kwestieZawodnikaMeczu(s: StanGry, m: MeczLive): KwestiaSpikera[] {
  const z = zawodnikMeczu(s, m); if (!z || zaGranica(s, m)) return [];
  const dom = [...m.dom.zagrali, ...m.dom.naBoisku].includes(z.id), kl = s.kluby[dom ? m.dom.klubId : m.gosc.klubId];
  const out = [K(`Zawodnikiem meczu został ${imieNaz(z)}${kl ? `, ${kl.nazwa}` : ""}.`, dom ? 0.6 : 0.2, 1200)];
  if (dom) out.push(C(`${z.nazwisko}!`));
  return out;
}

/** Pożegnanie: wynik, zawodnik meczu, komunikat dla sektora gości (UEFA art. 46 — powtórzenie), własne pożegnanie spikera. */
export function kwestiePozegnania(s: StanGry, m: MeczLive, o: { sektorGosci: boolean; karne?: [number, number] }): KwestiaSpikera[] {
  const sp = spikerMeczu(s, m), r = los(s, m, sp, "koniec");
  if (sp.jezyk) return obcePozegnanie(s, m, sp, o);
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId]; if (!kd || !kg) return [];
  const out = [K(`Koniec meczu! ${kd.nazwa} ${m.gd}, ${kg.nazwa} ${m.gg}${o.karne ? `, w rzutach karnych ${o.karne[0]} do ${o.karne[1]}` : ""}.`, m.gd > m.gg ? 0.8 : 0.2, 0), ...kwestieZawodnikaMeczu(s, m)];
  if (o.sektorGosci) out.push(K(cz(r, ["Kibiców gości prosimy o pozostanie w sektorze do czasu komunikatu służb porządkowych.", "Sektor gości zostanie otwarty po opuszczeniu stadionu przez kibiców gospodarzy."]), 0, 800));
  const jg = jezykGosci(s, m); // S7: goście z zagranicy — ten sam komunikat w ich języku (UEFA SSR art. 46)
  if (o.sektorGosci && jg !== "pl" && JEZYKI[jg]) out.push({ kto: "spiker", tekst: JEZYKI[jg].zostan, jezyk: JEZYKI[jg].kod, pl: JEZYKI.pl.zostan, emocje: 0, po: 600 });
  // pożegnanie: własny zwrot spikera (znak rozpoznawczy, jak okrzyk gola) — bez rotacji; podpis w jego stałej wersji
  out.push(K(`${sp.zwroty.pozegnanie} ${sp.wolontariusz ? "" : podpis(sp)}`, 0.3, 800));
  return out;
}

/** Komplet przedmeczowy (S2): powitanie → składy → sędziowie → wyjście drużyn. */
export function kwestiePrzedmeczowe(s: StanGry, m: MeczLive, o: { odzew: boolean } = { odzew: true }): KwestiaSpikera[] {
  return [...kwestiePowitania(s, m), ...kwestieSkladow(s, m, o), ...kwestieSedziow(s, m), ...kwestieWyjscia(s, m), ...kwestieHymnow(s, m, spikerMeczu(s, m))];
}
