// Media zawodnika (2.0.4): konto w serwisie Kibicownik (obserwujący, wpisy kibiców po meczach, własne wpisy), wywiad po meczu
// z wyborem tonu (skutki: morale, zaufanie do trenera, popularność), plotki z giełdy plotek (generatorRynku — 2.0.2) i wycena
// w serwisie Rynkoskop (wartość rynkowa i rankingi). Teksty: generatorRozmow/rozglos (strażnik unikalności). Oba tryby.
import type { Klub, StanGry, Zawodnik } from "../types";
import { autorKibic } from "../generatorSpolecznosci/autorzy";
import { handle } from "../generatorSpolecznosci/autorzy";
import { stanSwiata } from "../generatorSwiata/stan";
import { stanRynku } from "../generatorRynku/stan";
import { zapamietajTekst } from "../generatorRozmow/unikat";
import {
  wpisKibica, komentarzKibica, wpisWlasny, wpisPlotki, pytanieWywiadu, odpowiedziWywiadu, NAZWA_TONU_WYWIADU,
  type FaktyRozglosu, type TonWpisu, type TonWywiadu,
} from "../generatorRozmow/rozglos";
import { plecOsoby } from "../generatorRozmow/meczZawodnika";
import { wartosc } from "../swiat";
import { cl, dataTxt, decydujeGracz, dzienR, losR, logR, nowyIdR, obserwujacy, osobaR, popBazowa, poziomMediow, stanRozglosu } from "./stan";
import type { OsobaR, TypWpisuR, WpisR, WywiadR } from "./typy";
import { charakterZawodnika } from "../tozsamosc/rdzen"; // 2.1.10: charakter — ton wywiadów

export const SERWIS = "Kibicownik";
export const SERWIS_WYCEN = "Rynkoskop";

/** Fakty o zawodniku do tekstów (klub, miasto, numer, pozycja, obserwujący, marka sponsora). */
export function faktyOsoby(s: StanGry, z: Zawodnik): FaktyRozglosu {
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const o = (s as StanGry & { rozglos?: { osoby: Record<string, OsobaR> } }).rozglos?.osoby[z.id];
  const sp = o?.sponsor;
  return { imie: z.imie, nazwisko: z.nazwisko, klub: k?.nazwa ?? "klub", miasto: k?.miasto, numer: z.numer, poz: z.poz, wiek: z.wiek, obs: o?.obs,
    marka: sp?.marka, markaD: sp?.lokalny ? `sklepu ${sp.marka.replace(/^Sklep (sportowy |piłkarski )?/i, "")}` : undefined, markaN: sp?.lokalny ? `sklepem ${sp.marka.replace(/^Sklep (sportowy |piłkarski )?/i, "")}` : undefined,
    ziarno: z.id };
}

const ziarnoSw = (s: StanGry) => { try { return stanSwiata(s).ziarno; } catch { return 0; } };
/** Autor wpisu kibica (ta sama pula autorów co kanał klubu w generatorSpolecznosci). */
function kibic(s: StanGry, k: Klub, n: number) { return autorKibic(s, ziarnoSw(s), k, n); }

/** Nowy wpis w serwisie (z polubieniami i komentarzami). */
export function nowyWpis(s: StanGry, z: Zawodnik, o: OsobaR, typ: TypWpisuR, tekst: string, opt: { ziarno: string; plus?: boolean; wlasny?: boolean; ton?: TonWpisu; klub?: Klub; bezKomentarzy?: boolean }): WpisR {
  const r = losR(s, "wpis", z.id, opt.ziarno);
  const k = opt.klub ?? (z.klubId ? s.kluby[z.klubId] : undefined);
  const zasieg = Math.max(8, o.obs * (opt.wlasny ? 0.09 : 0.03));
  const a = opt.wlasny || !k ? null : kibic(s, k, r.int(0, 59));
  const w: WpisR = {
    id: nowyIdR(s, "w"), d: dzienR(s), data: dataTxt(s), typ, autor: opt.wlasny ? `${z.imie} ${z.nazwisko}` : a?.nick ?? "kibic", podpis: opt.wlasny ? handle(`${z.imie}${z.nazwisko}${z.numer || ""}`) : a?.podpis,
    tekst, serca: Math.round(zasieg * (0.6 + r.f() * 0.9) * (opt.plus === false ? 0.5 : 1)), udost: Math.round(zasieg * 0.05 * r.f()), kom: [], wlasny: opt.wlasny, ton: opt.ton,
  };
  if (!opt.bezKomentarzy && k) {
    const ile = r.int(0, opt.wlasny ? 2 : 1);
    for (let i = 0; i < ile; i++) {
      const ak = kibic(s, k, r.int(0, 199));
      w.kom.push({ nick: ak.nick, tekst: komentarzKibica(s, { ...faktyOsoby(s, z), ziarno: `${w.id}|k${i}` }, opt.plus !== false || r.szansa(0.5)), serca: r.int(0, Math.max(2, Math.round(zasieg * 0.15))) });
    }
  }
  o.wpisy.unshift(w); if (o.wpisy.length > 30) o.wpisy.length = 30;
  return w;
}

export interface MeczDlaMediow { rywal: string; rywalMiasto?: string; wynik: string; rez: "W" | "R" | "P"; nota: number | null; gole: number; asysty: number; minuty: number; junior: boolean; klucz: string }

/** Skutki tonu wywiadu (czyste): popularność, zaufanie do trenera, morale. */
export function skutekTonu(ton: TonWywiadu, rez: "W" | "R" | "P", nota: number | null | undefined): { pop: number; relacja: number; morale: number } {
  const dobry = (nota ?? 6) >= 7;
  switch (ton) {
    case "skromnie": return { pop: 1, relacja: 1, morale: 0 };
    case "pewnie": return { pop: dobry ? 3 : -2, relacja: -1, morale: dobry ? 1 : 0 };
    case "krytycznie": return rez === "P" ? { pop: 2, relacja: -3, morale: -1 } : { pop: -2, relacja: -2, morale: -1 };
    default: return { pop: 0, relacja: 1, morale: 0 };
  }
}
const znak = (n: number) => (n > 0 ? `+${n}` : `${n}`);
/** Ton, który wybiera AI zawodnika (kariera menedżera; w karierze zawodnika — gdy gracz nie odpowie w 3 dni). */
export function tonAI(s: StanGry, z: Zawodnik, w: Pick<WywiadR, "id" | "rez" | "nota">): TonWywiadu {
  const r = losR(s, "tonAI", z.id, w.id);
  const ch = charakterZawodnika(z);
  const wagi: Record<TonWywiadu, number> = { skromnie: 3 + (z.wiek < 21 ? 2 : 0) + (ch === "cichy" ? 2.5 : 0), pewnie: 1 + ((w.nota ?? 6) >= 7.5 ? 2 : 0) + (z.umiej >= 70 ? 1 : 0) + (ch === "showman" ? 2.5 : 0), krytycznie: (w.rez === "P" ? 1.2 : 0.15) * (ch === "porywczy" ? 2.5 : 1), dyplomatycznie: 2.2 + (ch === "lider" ? 1.5 : 0) };
  return r.wazone(Object.keys(wagi) as TonWywiadu[], (t) => wagi[t]) ?? "dyplomatycznie";
}

const REDAKCJE = ["Radio Sport", "Gazeta Regionalna", "tygodnik „Futbolówka”", "telewizja regionalna", "portal lokalny", "kanał klubowy"];
const REPORTERZY = ["Magdalena Kamińska", "Tomasz Wilczek", "Joanna Sowa", "Paweł Różański", "Katarzyna Lis", "Michał Bednarz", "Anna Pietrzak", "Grzegorz Mazur"];
/** Nowy wywiad po meczu: pytanie + 4 odpowiedzi do wyboru. Gracz-piłkarz wybiera sam; w karierze menedżera odpowiada AI zawodnika. */
export function nowyWywiad(s: StanGry, z: Zawodnik, o: OsobaR, m: MeczDlaMediow): WywiadR {
  const r = losR(s, "wywiad", z.id, m.klucz);
  const f: FaktyRozglosu = { ...faktyOsoby(s, z), rywal: m.rywal, rywalMiasto: m.rywalMiasto, wynik: m.wynik, rez: m.rez, nota: m.nota, gole: m.gole, ziarno: `wy|${z.id}|${m.klucz}` };
  const w: WywiadR = { id: nowyIdR(s, "i"), d: dzienR(s), data: dataTxt(s), mecz: `${m.rywal} ${m.wynik}`, rez: m.rez, reporter: r.wybierz(REPORTERZY), redakcja: m.junior ? "portal lokalny" : r.wybierz(REDAKCJE), pytanie: pytanieWywiadu(s, f), opcje: odpowiedziWywiadu(s, f), nota: m.nota, gole: m.gole };
  // poprzedni nieodpowiedziany wywiad przepada — odpowiada za gracza AI (agent zawodnika)
  for (const x of o.wywiady) if (!x.wybor) odpowiedzNaWywiad(s, z.id, x.id, tonAI(s, z, x), true);
  o.wywiady.unshift(w); if (o.wywiady.length > 12) o.wywiady.length = 12;
  if (decydujeGracz(s, z.id)) logR(s, o, "🎤", `${w.redakcja.charAt(0).toUpperCase()}${w.redakcja.slice(1)} prosi o wywiad po meczu (${w.mecz}) — odpowiedz w zakładce „Media”.`, 2);
  else odpowiedzNaWywiad(s, z.id, w.id, tonAI(s, z, w), true);
  return w;
}
/** Odpowiedź na wywiad (gracz albo AI). Zwraca błąd albo null. */
export function odpowiedzNaWywiad(s: StanGry, zid: string, wid: string, ton: TonWywiadu, auto = false): string | null {
  const z = s.zawodnicy[zid]; if (!z) return "Brak zawodnika.";
  const o = osobaR(s, z); const w = o.wywiady.find((x) => x.id === wid);
  if (!w) return "Nie ma takiego wywiadu."; if (w.wybor) return "Na ten wywiad już odpowiedziano.";
  const op = w.opcje.find((x) => x.ton === ton); if (!op) return "Nie ma takiej odpowiedzi.";
  zapamietajTekst(s, op.tekst); // opublikowana odpowiedź trafia do strażnika (pozostałe były tylko podglądem)
  const e = skutekTonu(ton, w.rez, w.nota);
  o.pop = cl(o.pop + e.pop, 0, 100); z.relacja = cl((z.relacja ?? 60) + e.relacja, 0, 100); z.morale = cl(z.morale + e.morale, 0, 100);
  w.wybor = ton; w.auto = auto || undefined;
  w.skutek = `popularność ${znak(e.pop)}, zaufanie trenera ${znak(e.relacja)}, morale ${znak(e.morale)}`;
  logR(s, o, "🎤", `Wywiad (${w.redakcja}, ${w.mecz}) — ${NAZWA_TONU_WYWIADU[ton].toLowerCase()}${auto ? " (odpowiedział agent)" : ""}: ${w.skutek}.`, 1);
  return null;
}
/** Wywiady czekające na odpowiedź dłużej niż 3 dni — odpowiada AI (agent). */
export function przeterminowaneWywiady(s: StanGry, z: Zawodnik, o: OsobaR) {
  for (const w of o.wywiady) if (!w.wybor && dzienR(s) - w.d > 3) odpowiedzNaWywiad(s, z.id, w.id, tonAI(s, z, w), true);
}

/** Własny wpis zawodnika w serwisie. Gracz-piłkarz: raz dziennie; AI (agent) — po meczach i wpisy z marką. */
export function opublikujWpis(s: StanGry, zid: string, ton: TonWpisu, auto = false): string | null {
  const z = s.zawodnicy[zid]; if (!z) return "Brak zawodnika.";
  const o = osobaR(s, z);
  if (o.wpisy.some((w) => w.wlasny && w.d === dzienR(s))) return "Dzisiejszy wpis już jest — kolejny jutro.";
  if (ton === "marka" && !o.sponsor) return "Nie masz sponsora sprzętowego.";
  const ost = o.wpisy.find((w) => w.typ === "kibic" && dzienR(s) - w.d <= 2);
  const wy = ost ? o.wywiady.find((x) => x.d === ost.d) : undefined;
  const m = wy ? { rywal: wy.mecz.replace(/ \d+:\d+.*$/, ""), wynik: wy.mecz.match(/\d+:\d+/)?.[0] } : {};
  const t = wpisWlasny(s, { ...faktyOsoby(s, z), ...m, ziarno: `wl|${z.id}|${dzienR(s)}|${ton}` }, ton);
  nowyWpis(s, z, o, "wlasny", t, { ziarno: `wl|${dzienR(s)}`, wlasny: true, ton, plus: true });
  const dp = ton === "podziekowanie" || ton === "rodzina" ? 1 : ton === "marka" ? 0 : 0.5;
  o.pop = cl(o.pop + dp, 0, 100); o.obs = Math.round(o.obs * 1.004) + 1;
  if (ton === "marka" && o.sponsor) o.sponsor.postyWMies++;
  if (!auto) logR(s, o, "📱", `Nowy wpis w serwisie ${SERWIS} (${ton === "marka" ? `z marką ${o.sponsor?.marka}` : "własny"}).`, 1);
  return null;
}

/** Po meczu zawodnika (rozglos/dzien.ts): popularność, obserwujący, wpis kibica, wywiad, wpis agenta. */
export function poMeczuMedia(s: StanGry, z: Zawodnik, o: OsobaR, m: MeczDlaMediow, opt: { limitWpisow: { n: number } }) {
  const gracz = decydujeGracz(s, z.id);
  const nota = m.nota ?? 6;
  const d = cl(((nota - 6.4) * 1.8 + m.gole * 2 + m.asysty * 0.8) * (m.junior ? 0.6 : 1), -4, 7);
  o.pop = cl(Math.round((o.pop + d) * 10) / 10, 0, 100);
  o.obs = Math.max(o.obs, obserwujacy(s, z, o.pop)) + Math.max(0, Math.round(d * 2));
  const r = losR(s, "poMeczu", z.id, m.klucz);
  const godny = m.gole > 0 || nota >= 7.5 || nota <= 5;
  const f: FaktyRozglosu = { ...faktyOsoby(s, z), rywal: m.rywal, rywalMiasto: m.rywalMiasto, wynik: m.wynik, rez: m.rez, nota: m.nota, gole: m.gole, asysty: m.asysty, minuty: m.minuty, ziarno: `kib|${z.id}|${m.klucz}` };
  if ((gracz || godny) && opt.limitWpisow.n > 0) { opt.limitWpisow.n--; nowyWpis(s, z, o, "kibic", wpisKibica(s, f), { ziarno: `kib|${m.klucz}`, plus: nota >= 6.2 }); }
  const pz = poziomMediow(s, z); // im niższy szczebel, tym rzadziej ktoś przychodzi z mikrofonem
  const pW = (pz >= 8 ? 0.45 : pz >= 6 ? 0.7 : 1) * (m.junior ? 0.2 : 0.35) + m.gole * 0.22 + (nota >= 7.5 ? 0.2 : 0) + (m.rez === "P" && nota < 5.5 ? 0.15 : 0);
  if ((gracz || godny) && r.szansa(Math.min(0.9, pW))) nowyWywiad(s, z, o, m);
  if (o.autoMedia && (!gracz || r.szansa(0.5)) && (gracz || godny) && r.szansa(0.45)) opublikujWpis(s, z.id, m.rez === "W" ? "podziekowanie" : m.rez === "P" ? "praca" : r.szansa(0.5) ? "praca" : "zart", true);
}

/** Plotki o zawodniku z giełdy plotek (generatorRynku, 2.0.2) → reakcja kibiców w serwisie (najwyżej jedna dziennie). */
export function plotkiDnia(s: StanGry, z: Zawodnik, o: OsobaR) {
  if (!s.rynekGen) return;
  const nowe = stanRynku(s).pl.filter((p) => p.z === z.id && !o.plotki.includes(p.id));
  if (!nowe.length) return;
  for (const p of nowe) { o.plotki.push(p.id); if (o.plotki.length > 60) o.plotki.shift(); }
  const p = nowe[nowe.length - 1];
  const lic = p.lic ? stanRynku(s).lic.find((l) => l.id === p.lic) : undefined;
  const kl = lic?.kl.find((x) => x && x !== z.klubId); const klub = kl ? s.kluby[kl]?.nazwa : lic?.zg;
  nowyWpis(s, z, o, "plotka", wpisPlotki(s, { ...faktyOsoby(s, z), plotkaKlub: klub ?? undefined, ziarno: `pl|${p.id}` }), { ziarno: `pl|${p.id}`, plus: true });
  o.pop = cl(o.pop + (p.w ?? 2) * 0.4, 0, 100);
  logR(s, o, "🗞", `Plotka: ${p.t}`, 1);
}

// ——— Rynkoskop: wycena i rankingi ———
export interface Rynkoskop { serwis: string; zl: number; zmiana: number | null; historia: { m: string; zl: number }[]; rankingi: { nazwa: string; miejsce: number; z: number }[]; top: { nazwa: string; klub: string; zl: number; ja: boolean }[] }
/** Wycena zawodnika w serwisie Rynkoskop: wartość rynkowa (swiat.wartosc), trend z miesięcznych migawek, miejsca w rankingach. */
export function rynkoskop(s: StanGry, zid: string): Rynkoskop | null {
  const z = s.zawodnicy[zid]; if (!z) return null;
  const o = stanRozglosu(s).osoby[zid];
  const zl = wartosc(z);
  const hist = o?.wycena ?? [];
  const pop = hist.length ? hist[hist.length - 1].zl : null;
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const liga = k ? s.ligi.find((l) => l.kluby.includes(k.id)) : undefined;
  const wLidze = liga ? liga.kluby.flatMap((id) => s.kluby[id]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean) : [];
  const rocznik = (x: Zawodnik) => x.dataUr?.slice(-4) ?? String(s.sezon - x.wiek);
  const mojR = rocznik(z);
  const rowiesnicy = Object.values(s.zawodnicy).filter((x) => x && rocznik(x) === mojR && (!x.kraj || x.kraj === "Polska"));
  const miejsce = (lista: Zawodnik[]) => 1 + lista.filter((x) => x.id !== z.id && wartosc(x) > zl).length;
  const rankingi = [
    ...(liga ? [{ nazwa: `${liga.nazwa} — wszyscy`, miejsce: miejsce(wLidze), z: wLidze.length }, { nazwa: `${liga.nazwa} — ${({ BR: "bramkarze", OBR: "obrońcy", POM: "pomocnicy", NAP: "napastnicy" } as Record<string, string>)[z.poz] ?? "pozycja"}`, miejsce: miejsce(wLidze.filter((x) => x.poz === z.poz)), z: wLidze.filter((x) => x.poz === z.poz).length }] : []),
    { nazwa: `Rocznik ${mojR} w Polsce`, miejsce: miejsce(rowiesnicy), z: rowiesnicy.length },
  ];
  const top = [...wLidze].sort((a, b) => wartosc(b) - wartosc(a)).slice(0, 5).map((x) => ({ nazwa: `${x.imie} ${x.nazwisko}`, klub: s.kluby[x.klubId ?? ""]?.nazwa ?? "", zl: wartosc(x), ja: x.id === z.id }));
  return { serwis: SERWIS_WYCEN, zl, zmiana: pop != null && pop > 0 ? Math.round(((zl - pop) / pop) * 1000) / 10 : null, historia: hist.slice(-12), rankingi, top };
}
/** Miesięczna migawka wyceny (wołane codziennie — działa raz w miesiącu). */
export function wycenaMiesiaca(s: StanGry, z: Zawodnik, o: OsobaR, mies: string) {
  if (o.wycena.length && o.wycena[o.wycena.length - 1].m === mies) return;
  o.wycena.push({ m: mies, zl: wartosc(z) }); if (o.wycena.length > 36) o.wycena.shift();
}

// ——— widok dla ekranu ———
export interface WidokMediow {
  serwis: string; handle: string; obs: number; pop: number; opisPop: string; popBaza: number; autoMedia: boolean; gracz: boolean;
  czeka: WywiadR | null; wywiady: WywiadR[]; wpisy: WpisR[]; plotki: { t: string; zr: string; w: number; st?: string }[];
  fanklub: OsobaR["fanklub"] | null; przysp: string[]; log: OsobaR["log"];
}
export const opisPopularnosci = (p: number) => (p >= 80 ? "ulubieniec trybun" : p >= 60 ? "bardzo lubiany" : p >= 40 ? "rozpoznawalny" : p >= 20 ? "znany w klubie" : "anonimowy");
export function widokMediow(s: StanGry, zid: string): WidokMediow | null {
  const z = s.zawodnicy[zid]; if (!z) return null;
  const o = stanRozglosu(s).osoby[zid];
  const pop = o?.pop ?? popBazowa(s, z);
  const pl = s.rynekGen ? stanRynku(s).pl.filter((p) => p.z === zid).slice(-8).reverse().map((p) => ({ t: p.t, zr: p.zr, w: p.w ?? 2, st: p.st === "potw" ? "potwierdzona" : p.st === "dem" ? "zdementowana" : undefined })) : [];
  return {
    serwis: SERWIS, handle: handle(`${z.imie}${z.nazwisko}${z.numer || ""}`), obs: o?.obs ?? obserwujacy(s, z, pop), pop: Math.round(pop), opisPop: opisPopularnosci(pop), popBaza: popBazowa(s, z),
    autoMedia: o?.autoMedia ?? true, gracz: decydujeGracz(s, zid), czeka: o?.wywiady.find((w) => !w.wybor) ?? null, wywiady: o?.wywiady ?? [], wpisy: o?.wpisy ?? [], plotki: pl,
    fanklub: o?.fanklub ?? null, przysp: o?.przysp ?? [], log: o?.log ?? [],
  };
}
export function ustawAutoMedia(s: StanGry, zid: string, wl: boolean) { const z = s.zawodnicy[zid]; if (z) osobaR(s, z).autoMedia = wl; }
export { plecOsoby, poziomMediow };
