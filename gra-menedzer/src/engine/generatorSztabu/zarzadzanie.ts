// Zarządzanie personelem: rynek kandydatów (deterministyczny na tydzień), negocjacje (oczekiwania z osobowości i szczebla),
// zatrudnienie, przedłużenie, zwolnienie z odprawą (wg formy umowy), przydział zadań, kursy licencyjne i doszkalanie,
// „trener w protokole” (asystent z licencją, gdy trener gracza jej nie ma).
import { KURSY } from "../licencje";
import { Los } from "../generatorSwiata/los";
import type { Pracownik, StanGry } from "../types";
import { obsadaSzczebla } from "./obsada";
import { charakterCzlonka, kontekstKlubu, nowyCzlonek, pensjaRoli } from "./osoby";
import { DEF, nazwaKw, nazwaRoli, ROLE } from "./role";
import { doPracownika, personelOdczyt, przelicz, rdzenRoli, stanPersonelu, zLicencjaPierwszego } from "./stan";
import type { CzlonekSztabu, FormaUmowy, KandydatSztabu, RolaPersonelu, StanPersonelu } from "./typy";
import { poziomZAtr } from "./osoby";
import { limitRoli, roleZLimitem, zgodaNaEtat } from "./etaty";
import { imieINazwisko } from "../odmiana";

const wiad = (s: StanGry, tekst: string) => s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
export const tydzienGry = (s: StanGry) => Math.floor((s.licznikDni ?? 0) / 7);
export { LIMIT_ROLI } from "./etaty";

/** Kandydaci z rynku na rolę (5 osób, odświeżani co tydzień). Mocniejsi chcą więcej i dłuższej umowy. */
export function rynekRoli(s: StanGry, rola: RolaPersonelu): KandydatSztabu[] {
  const st = stanPersonelu(s);
  const k = s.kluby[s.mojKlub];
  const klucz = `${s.sezon}:${tydzienGry(s)}:${rola}`;
  if (st.rynek?.klucz === klucz) return st.rynek.lista;
  const ctx = kontekstKlubu(k);
  const sufit = Math.min(5, (k.poziom <= 2 ? 5 : k.poziom <= 4 ? 4 : 3) + 1);
  const mo = obsadaSzczebla(k.poziom).find((m) => m.rola === rola);
  const forma: FormaUmowy = mo?.forma ?? (k.poziom <= 2 ? "kontrakt" : k.poziom <= 4 ? "zlecenie" : "spolecznie");
  const lista: KandydatSztabu[] = [];
  const ile = k.poziom <= 1 ? 7 : k.poziom <= 3 ? 6 : k.poziom <= 5 ? 5 : 4; // rynek pracy sztabu: szerszy wyżej
  for (let i = 0; i < ile; i++) {
    const kl = `rynek:${s.mojKlub}:${klucz}:${i}`;
    const los = new Los("rynek-sztab", kl);
    const jak = Math.max(1, Math.min(sufit, Math.round(1 + los.f() * sufit)));
    const c = nowyCzlonek(s, ctx, rola, kl, { jakosc: jak, forma: forma === "spolecznie" && jak >= 3 ? "zlecenie" : forma, zrodlo: "rynek", od: s.sezon, tylkoMecze: mo?.tylkoMecze });
    if (c.byly) c.byly = undefined; // były bramkarz klubu tylko w obsadzie klubu (z kroniki)
    c.smaczki = c.smaczki.filter((x) => x.kod !== "bylyZawodnik" && x.kod !== "legenda" && x.kod !== "wnukPrezesa");
    const ch = charakterCzlonka(s, c, k.poziom);
    const baza = pensjaRoli(rola, poziomZAtr(c.atr), k.poziom, c.forma);
    const oczekiwania = c.forma === "spolecznie" ? 0 : Math.round((baza * (0.95 + ch.ambicja * 0.35 + (los.f() - 0.5) * 0.2)) / 10) * 10;
    const skad = los.z([
      `ostatnio: ${nazwaRoli(rola, c.plec).toLowerCase()} w klubie ${los.z(["IV ligi", "III ligi", "okręgówki", "2. Ligi", "z sąsiedniego województwa", "akademii piłkarskiej"])}`,
      `bez pracy od ${los.z(["lata", "zimy", "zwolnienia całego sztabu", "spadku poprzedniego klubu"])}`,
      `wraca z ${los.z(["zagranicy", "kursu", "pracy w szkole", "urlopu zdrowotnego", "pracy w akademii"])}`,
      `polecony przez ${los.z(["znajomego trenera", "kierownika drużyny", "kolegę z kursu", "dyrektora szkoły", "byłego zawodnika klubu"])}`,
    ]);
    lista.push({ ...c, pensja: oczekiwania, oczekiwania, minLata: jak >= 4 ? 2 : 1, skad });
  }
  st.rynek = { klucz, lista };
  return lista;
}

export type WynikNegocjacji = { wynik: "przyjmuje" | "kontra" | "odmowa"; pensja: number; tekst: string };
/** Negocjacje: oferta pensji i długości umowy. Kandydat ocenia ofertę wg oczekiwań, ambicji i szczebla klubu. */
export function negocjuj(s: StanGry, kand: KandydatSztabu, oferta: { pensja: number; lata: number }): WynikNegocjacji {
  const k = s.kluby[s.mojKlub];
  const ch = charakterCzlonka(s, kand, k.poziom);
  if (kand.oczekiwania === 0) return { wynik: "przyjmuje", pensja: 0, tekst: `${imieINazwisko(kand)}: „Pieniądze nieważne — byle klub żył”.` };
  if (oferta.lata < kand.minLata) return { wynik: "kontra", pensja: kand.oczekiwania, tekst: `${imieINazwisko(kand)} chce co najmniej ${kand.minLata} ${kand.minLata === 1 ? "rok" : "lata"} umowy — przy krótszej nie zmienia pracy.` };
  const r = oferta.pensja / Math.max(1, kand.oczekiwania);
  const prog = 0.9 - ch.lojalnosc * 0.06 + ch.ambicja * 0.05 - (oferta.lata >= 3 ? 0.05 : 0);
  if (r >= prog) return { wynik: "przyjmuje", pensja: oferta.pensja, tekst: `${imieINazwisko(kand)} przyjmuje warunki: ${oferta.pensja.toLocaleString("pl")} zł/tydz., ${oferta.lata} ${oferta.lata === 1 ? "rok" : "lata"}.` };
  if (r >= prog - 0.25) { const kontra = Math.round((kand.oczekiwania * (prog + 0.03)) / 10) * 10; return { wynik: "kontra", pensja: kontra, tekst: `${imieINazwisko(kand)}: „Za ${kontra.toLocaleString("pl")} zł tygodniowo — podpisuję”.` }; }
  return { wynik: "odmowa", pensja: kand.oczekiwania, tekst: `${imieINazwisko(kand)} dziękuje — ${ch.temperament > 0.6 ? "oferta wręcz go obraziła" : "to za mało, szuka dalej"}.` };
}

/** Zatrudnienie (po udanej negocjacji). Na etacie głównym zastępuje dotychczasową osobę (odprawa). Premia za podpis = 2 tyg. pensji. */
export function zatrudnij(s: StanGry, kand: KandydatSztabu, warunki: { pensja: number; lata: number; odprawaMies?: number }): string | null {
  const st = stanPersonelu(s);
  const k = s.kluby[s.mojKlub];
  const rola = kand.rola;
  if (rola === "greenkeeper" && s.murawa) return "Greenkeepera zatrudniasz w zakładce Murawa (tam są jego umiejętności i plan zabiegów).";
  const premia = warunki.pensja * 2;
  if (k.kasa < premia) return `Brakuje na premię za podpis (${premia.toLocaleString("pl")} zł).`;
  const limit = limitRoli(k.poziom, rola);
  const obecni = st.osoby.filter((o) => o.rola === rola);
  if (obecni.length >= limit && limit > 1) return `Limit na tym szczeblu: ${limit} ${limit < 5 ? "osoby" : "osób"} na tym stanowisku. Najpierw kogoś zwolnij.`;
  const zastepuje = obecni.length >= limit ? obecni[0] : undefined;
  const odm0 = zgodaNaEtat(s, st, rola, warunki.pensja, zastepuje); if (odm0) return odm0;
  if (zastepuje) { const b = zwolnij(s, zastepuje.id, { cicho: true }); if (b) return b; }
  k.kasa -= premia;
  const { oczekiwania: _o, minLata: _m, skad: _s, ...c0 } = kand;
  const c: CzlonekSztabu = { ...c0, pensja: warunki.pensja, umowaDo: kand.forma === "spolecznie" || kand.forma === "dyzur" ? undefined : s.sezon + Math.max(1, warunki.lata) - 1, odprawaMies: warunki.odprawaMies, od: s.sezon, zadowolenie: 75, relacjaTrener: 55, zrodlo: "rynek" };
  const rd = rdzenRoli(rola);
  if (rd) { c.rdzen = rd; k.sztab ??= {}; k.sztab[rd] = doPracownika(c); }
  st.osoby.push(c);
  st.rynek = st.rynek ? { ...st.rynek, lista: st.rynek.lista.filter((x) => x.id !== kand.id) } : undefined;
  if (rola === "psycholog" && s.planTreningu) s.planTreningu.psycholog = true;
  wiad(s, `🤝 ${nazwaRoli(rola, c.plec)}: ${imieINazwisko(c)} (${nazwaKw(rola, c.kw)}) podpisał${c.plec === "K" ? "a" : ""} umowę${c.umowaDo ? ` do ${c.umowaDo + 1} r.` : ""}.`);
  przelicz(s, st);
  return null;
}

/** Odprawa przy zwolnieniu (zł) — wg formy umowy i negocjacji. */
export function odprawa(s: StanGry, c: CzlonekSztabu): number {
  const mies = c.pensja * 4.3;
  if (c.forma === "spolecznie" || c.forma === "dyzur") return 0;
  if (c.forma === "zaMecz" || c.forma === "zlecenie") return Math.round(c.pensja * (c.forma === "zlecenie" ? 2 : 1));
  const zostalo = c.umowaDo != null ? Math.max(0, c.umowaDo - s.sezon) * 12 + 4 : 3;
  return Math.round(mies * Math.min(zostalo, c.odprawaMies ?? (c.forma === "etat" ? 3 : 6)));
}

/** Zwolnienie (z odprawą). Wierny kierownik / zaufany asystent — szatnia to odczuje. */
export function zwolnij(s: StanGry, id: string, o: { cicho?: boolean } = {}): string | null {
  const st = stanPersonelu(s);
  const k = s.kluby[s.mojKlub];
  const c = st.osoby.find((x) => x.id === id); if (!c) return "Nie ma takiej osoby.";
  if (c.zrodlo === "murawa") return "Greenkeepera zwalniasz w zakładce Murawa.";
  const kwota = odprawa(s, c);
  k.kasa -= kwota;
  st.osoby = st.osoby.filter((x) => x !== c); st.pamiec[`out:${c.id}`] = s.sezon;
  if (c.rdzen && k.sztab?.[c.rdzen]?.id === c.id) {
    const pr = k.sztab[c.rdzen]!; delete k.sztab[c.rdzen];
    s.sztabWolni ??= []; s.sztabWolni.push({ ...pr, kontraktDo: undefined, kontraktTyp: undefined } as Pracownik);
    if (s.sztabWolni.length > 30) s.sztabWolni = s.sztabWolni.slice(-30);
  }
  if (c.rola === "psycholog" && s.planTreningu) s.planTreningu.psycholog = false;
  if (s.personel?.figurant === c.id) s.personel.figurant = undefined;
  const wierny = s.sezon - c.od >= 20 || c.smaczki.some((x) => x.kod === "wierny");
  if (wierny || c.zTrenerem) for (const x of st.osoby) x.zadowolenie = Math.max(0, x.zadowolenie - (wierny ? 8 : 4));
  if (!o.cicho || kwota) wiad(s, `👋 ${nazwaRoli(c.rola, c.plec)} ${imieINazwisko(c)} odchodzi z klubu${kwota ? ` — odprawa ${kwota.toLocaleString("pl")} zł` : c.forma === "spolecznie" ? " — podziękowanie, oprawiona koszulka z podpisami drużyny i grawerton od zarządu" : ""}.${wierny ? " W szatni cisza — dla wielu to był „człowiek-instytucja”." : ""}`);
  przelicz(s, st);
  return null;
}

/** Przedłużenie umowy (premia 1 tydz. pensji, nowa pensja z negocjacji). */
export function przedluz(s: StanGry, id: string, lata: number, pensja?: number): string | null {
  const st = stanPersonelu(s);
  const k = s.kluby[s.mojKlub];
  const c = st.osoby.find((x) => x.id === id); if (!c) return "Nie ma takiej osoby.";
  if (c.forma === "spolecznie") return "Działa społecznie — umowy nie trzeba przedłużać.";
  const nowa = pensja ?? c.pensja;
  if (k.kasa < nowa) return "Brak środków na premię za przedłużenie.";
  const ch = charakterCzlonka(s, c, k.poziom);
  if (c.zadowolenie < 30 && nowa < c.pensja * 1.15) return `${imieINazwisko(c)} nie chce przedłużać na tych warunkach — oczekuje wyraźnej podwyżki.`;
  if (c.kuszony && nowa < c.kuszony.pensja * (0.9 - ch.lojalnosc * 0.15)) return `${imieINazwisko(c)} ma lepszą ofertę (${c.kuszony.klub}). Musisz się zbliżyć do ${c.kuszony.pensja.toLocaleString("pl")} zł/tydz.`;
  k.kasa -= nowa;
  c.pensja = nowa; c.umowaDo = Math.max(c.umowaDo ?? s.sezon, s.sezon) + Math.max(1, lata);
  c.zadowolenie = Math.min(100, c.zadowolenie + 12); c.kuszony = undefined;
  if (c.rdzen && k.sztab?.[c.rdzen]) { k.sztab[c.rdzen]!.pensja = nowa; k.sztab[c.rdzen]!.kontraktDo = c.umowaDo; }
  przelicz(s, st);
  return null;
}

/** Przydział zadania (katalog roli). */
export function przydzielZadanie(s: StanGry, id: string, kod: string | null): string | null {
  const st = stanPersonelu(s);
  const c = st.osoby.find((x) => x.id === id); if (!c) return "Nie ma takiej osoby.";
  if (kod && !DEF[c.rola].zadania.some((z) => z.kod === kod)) return "To zadanie nie pasuje do tej roli.";
  if (kod === "dron" && !c.smaczki.some((x) => x.kod === "dron")) return "Analityk nie ma drona ani uprawnień operatora.";
  c.zadanie = kod ?? undefined;
  przelicz(s, st);
  return null;
}

// ——— kursy licencyjne i doszkalanie ———
export interface OfertaKursu { cel: number; nazwa: string; koszt: number; tygodnie: number; zjazdyDni: number }
/** Następny kurs w drabinie roli (trenerzy: kursy PZPN/ZPN; reszta: kursy zawodowe). */
export function kursDla(s: StanGry, c: CzlonekSztabu): OfertaKursu | null {
  const d = DEF[c.rola];
  if (c.kw >= d.kw.length - 1) return null;
  const cel = c.kw + 1, nazwa = d.kw[cel];
  if (d.trener && d.kw.length === 6) {
    const lic = (["", "GC", "C", "B", "A", "PRO"] as const)[cel];
    if (lic === "B" || lic === "A" || lic === "PRO") return { cel, nazwa: `Kurs ${nazwa}`, koszt: KURSY[lic].koszt, tygodnie: KURSY[lic].tygodnie, zjazdyDni: lic === "PRO" ? 21 : 14 };
    return { cel, nazwa: `Kurs ${nazwa}`, koszt: lic === "C" ? 3500 : 1200, tygodnie: lic === "C" ? 10 : 4, zjazdyDni: 7 };
  }
  const koszt = Math.round((1500 + cel * 2500) * (c.rola === "lekarz" ? 2.5 : c.rola === "bramkarzy" ? 1.6 : 1));
  return { cel, nazwa: c.rola === "bramkarzy" ? `Kurs ${nazwa}` : `Kurs/specjalizacja: ${nazwa}`, koszt, tygodnie: 6 + cel * 4, zjazdyDni: 14 };
}
export function wyslijNaKurs(s: StanGry, id: string): string | null {
  const st = stanPersonelu(s);
  const k = s.kluby[s.mojKlub];
  const c = st.osoby.find((x) => x.id === id); if (!c) return "Nie ma takiej osoby.";
  if (c.kurs) return "Już jest na kursie.";
  const kr = kursDla(s, c); if (!kr) return "Najwyższy stopień w tej specjalności.";
  if (k.kasa < kr.koszt) return `Klub nie ma ${kr.koszt.toLocaleString("pl")} zł na kurs.`;
  k.kasa -= kr.koszt;
  c.kurs = { cel: kr.cel, nazwa: kr.nazwa, dniZostalo: kr.tygodnie * 7, koszt: kr.koszt, zjazdyDni: kr.zjazdyDni, zaplacono: true };
  c.zadowolenie = Math.min(100, c.zadowolenie + 10); c.relacjaTrener = Math.min(100, c.relacjaTrener + 5);
  wiad(s, `🎓 ${imieINazwisko(c)} (${nazwaRoli(c.rola, c.plec).toLowerCase()}) rozpoczyna ${kr.nazwa} — ${kr.tygodnie} tyg., zjazdy co ${kr.zjazdyDni} dni (wtedy nieobecn${c.plec === "K" ? "a" : "y"} w klubie). Klub pokrywa ${kr.koszt.toLocaleString("pl")} zł.`);
  return null;
}

/** „Trener w protokole”: asystent z wymaganą licencją wpisany jako pierwszy trener (gdy Twoja licencja jest za niska). */
export function ustawFiguranta(s: StanGry, id: string | null): string | null {
  const st = stanPersonelu(s);
  if (!id) { st.figurant = undefined; return null; }
  const c = zLicencjaPierwszego(s, st).find((x) => x.id === id);
  if (!c) return "Ta osoba nie ma licencji wymaganej na tym szczeblu.";
  st.figurant = id;
  wiad(s, `📝 W protokołach meczowych jako pierwszy trener figuruje ${imieINazwisko(c)} (${nazwaKw(c.rola, c.kw)}). Ty prowadzisz zespół — Komisja może się temu przyjrzeć.`);
  return null;
}

/** Wszystkie role, które klub może obsadzić (z limitem). */
export function roleDoObsadzenia(st: StanPersonelu, poziom = 1): { rola: RolaPersonelu; jest: number; limit: number }[] {
  return roleZLimitem(st, poziom);
}
export { personelOdczyt };

// ——— staże (rozbudowa #1153): wyjazd do klubu zagranicznego / Szkoły Trenerów — nieobecność, potem premia do atrybutu ———
const STAZE: { gdzie: string; dni: number; koszt: number; minPoziom: number }[] = [
  { gdzie: "staż w klubie Bundesligi", dni: 10, koszt: 9000, minPoziom: 1 },
  { gdzie: "staż w akademii klubu holenderskiej Eredivisie", dni: 10, koszt: 8000, minPoziom: 1 },
  { gdzie: "staż w klubie portugalskiej Primeira Liga", dni: 9, koszt: 7000, minPoziom: 2 },
  { gdzie: "staż w klubie czeskiej ligi", dni: 7, koszt: 4000, minPoziom: 3 },
  { gdzie: "warsztaty w Szkole Trenerów PZPN", dni: 3, koszt: 1500, minPoziom: 5 },
  { gdzie: "staż w klubie Ekstraklasy", dni: 5, koszt: 1200, minPoziom: 9 },
];
/** Oferty staży dla osoby (wg szczebla klubu — im wyżej, tym dalej). */
export function stazeDla(s: StanGry, c: CzlonekSztabu): { gdzie: string; dni: number; koszt: number }[] {
  const p = s.kluby[s.mojKlub]?.poziom ?? 9;
  if (!["trenerzy", "medyczni", "skauting"].includes(DEF[c.rola].grupa)) return [];
  return STAZE.filter((x) => p <= x.minPoziom && !(x.gdzie.includes("Ekstraklasy") && p <= 1)).slice(0, 3).map((x) => ({ gdzie: x.gdzie, dni: x.dni, koszt: Math.round(x.koszt * (p <= 2 ? 1 : 0.7)) }));
}
export function wyslijNaStaz(s: StanGry, id: string, gdzie: string): string | null {
  const st = stanPersonelu(s);
  const k = s.kluby[s.mojKlub];
  const c = st.osoby.find((x) => x.id === id); if (!c) return "Nie ma takiej osoby.";
  if (c.staz || c.kurs) return "Ta osoba jest już na stażu albo kursie.";
  const o = stazeDla(s, c).find((x) => x.gdzie === gdzie); if (!o) return "Nie ma takiej oferty stażu.";
  if (k.kasa < o.koszt) return `Klub nie ma ${o.koszt.toLocaleString("pl")} zł na staż.`;
  k.kasa -= o.koszt;
  const atr = [...DEF[c.rola].atr].sort((a, b) => (c.atr[a] ?? 0) - (c.atr[b] ?? 0))[0];
  c.staz = { gdzie: o.gdzie, dniZostalo: o.dni, atr, koszt: o.koszt };
  c.zadowolenie = Math.min(100, c.zadowolenie + 6);
  wiad(s, `${imieINazwisko(c)} (${nazwaRoli(c.rola, c.plec).toLowerCase()}) wyjeżdża: ${o.gdzie} — ${o.dni} dni. Klub pokrywa ${o.koszt.toLocaleString("pl")} zł.`);
  przelicz(s, st);
  return null;
}
