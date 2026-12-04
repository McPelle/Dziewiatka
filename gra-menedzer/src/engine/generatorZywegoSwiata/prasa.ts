// Lokalna prasa — generator kompozycyjny (deterministyczny z sezonu, kolejki i klubu), oparty na żywym stanie gry:
//  • relacjaPoMeczu — tytuł, lead i 3–5 zdań: przebieg (pierwszy gol, odwrócenie wyniku, gol w końcówce, hat-trick,
//    czerwona kartka, czyste konto), bohater meczu (nota), seria, miejsce w tabeli, odrobina klimatu trybun.
//  • zapowiedzMeczu — przed kolejką: miejsca w tabeli, forma obu drużyn, bilans spotkań, godzina, nieobecni.
//  • felietonTygodnia — komentarz redakcji: tabela vs. oczekiwania, nastroje kibiców, kasa, młodzież.
// Autorzy i redakcje — pula dziennikarzy klubu z generatora rozmów (każdy ma DNA, redakcje wyłącznie wymyślone).
// Szczebel decyduje o mediach: Ekstraklasa — ogólnopolskie, IV liga — regionalne, klasy A–C — powiatowe/gminne.
import { dziennikarzeKlubu, type Dziennikarz } from "../generatorRozmow/konferencja";
import { odm } from "../losuj";
import { nazwiskoP } from "../generatorRozmow/odmiana";
import { rodzajKlubu } from "../generatorSwiata/teksty";
/** Audyt 2026: czasownik zgodny z rodzajem nazwy klubu („Legia zremisowała”, „Czarni pokonali”). */
const czKl = (nazwa: string, m: string, mn: string) => { const r = rodzajKlubu(nazwa); return r === "mn" ? mn : r === "z" ? `${m}a` : r === "n" ? `${m}o` : m; };
import { wMiesciePewny as wMiescie } from "../audyt2026/miejsce";
import { dopKlubu, narzKlubu, zKlubem, zZe, imieINazwisko, bierKlubu } from "../odmiana";
import { tabelaLigi } from "../swiat";
import type { StanGry, Wynik } from "../types";
import { czy, hasz, losZ, wez, zdanie, type Los } from "./los";

export type RodzajArtykulu = "relacja" | "zapowiedz" | "felieton";
export interface ArtykulGen { sezon: number; kolejka: number; gazeta: string; tytul: string; lead: string; ocena: number; gwiazda?: string; rodzaj?: RodzajArtykulu; autor?: string; tresc?: string[] }

const nz = (s: StanGry, id?: string) => { const z = id ? s.zawodnicy[id] : undefined; return z ? `${z.imie} ${z.nazwisko}` : ""; };
const nazw = (s: StanGry, id?: string) => (id ? s.zawodnicy[id]?.nazwisko ?? "" : "");
/** Nazwisko w dopełniaczu („po golu Sadowskiego”); null, gdy odmiana niepewna — wtedy zdanie budujemy inaczej. */
const nazwD = (s: StanGry, id?: string) => { const z = id ? s.zawodnicy[id] : undefined; return z ? nazwiskoP(z.nazwisko, "D") : null; };
const gole = (n: number) => `${n} ${n === 1 ? "gol stracony" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "gole stracone" : "goli straconych"}`;
const ligaKlubu = (s: StanGry, id: string) => s.ligi.find((l) => l.kluby.includes(id));
const miejsce = (s: StanGry, id: string) => { const l = ligaKlubu(s, id); if (!l) return null; const t = tabelaLigi(s, l); const i = t.findIndex((w) => w.klubId === id); return i < 0 ? null : { m: i + 1, pkt: t[i].pkt, z: t.length }; };

/** Miejsce w tabeli z doliczonym bieżącym wynikiem (tabela ligi aktualizuje się po całej kolejce). */
function miejscePoMeczu(s: StanGry, id: string, pkt: number, bil: number) {
  const l = ligaKlubu(s, id); if (!l) return null;
  const t = tabelaLigi(s, l).map((w) => ({ id: w.klubId, pkt: w.pkt + (w.klubId === id ? pkt : 0), bil: (w.bz - w.bs) + (w.klubId === id ? bil : 0), bz: w.bz }));
  t.sort((a, b) => b.pkt - a.pkt || b.bil - a.bil || b.bz - a.bz);
  const i = t.findIndex((w) => w.id === id); return i < 0 ? null : { m: i + 1, pkt: t[i].pkt, z: t.length };
}
/** Autor artykułu: dziennikarz z puli klubu (stały dla klubu i szczebla) — rotuje co kolejkę. */
function autor(s: StanGry, r: Los): Dziennikarz | null {
  try { const p = dziennikarzeKlubu(s); return p.length ? p[Math.floor(r() * p.length)] : null; } catch { return null; }
}

/** Forma drużyny z wyników ligi (ostatnie n meczów, od najnowszego): „W”, „R”, „P”. */
export function formaDruzyny(s: StanGry, id: string, n = 5): string[] {
  const l = ligaKlubu(s, id); if (!l) return [];
  const out: string[] = [];
  for (let k = l.wyniki.length - 1; k >= 0 && out.length < n; k--) {
    const w = l.wyniki[k]?.find((x) => x && (x.dom === id || x.gosc === id)); if (!w || w.anulowany) continue;
    const a = w.dom === id ? w.gd : w.gg, b = w.dom === id ? w.gg : w.gd;
    out.push(a > b ? "W" : a === b ? "R" : "P");
  }
  return out;
}
/** Seria Twojej drużyny z archiwum meczów (przed bieżącym meczem). */
function seria(s: StanGry): { typ: "W" | "bez" | "P" | null; n: number } {
  const a = s.archiwumMeczow ?? []; if (!a.length) return { typ: null, n: 0 };
  let w = 0, bez = 0, p = 0;
  for (let i = a.length - 1; i >= 0; i--) { if (a[i].my > a[i].oni) w++; else break; }
  for (let i = a.length - 1; i >= 0; i--) { if (a[i].my >= a[i].oni) bez++; else break; }
  for (let i = a.length - 1; i >= 0; i--) { if (a[i].my < a[i].oni) p++; else break; }
  return w >= 3 ? { typ: "W", n: w } : bez >= 4 ? { typ: "bez", n: bez } : p >= 3 ? { typ: "P", n: p } : { typ: null, n: 0 };
}

/** Przebieg meczu z osi zdarzeń: pierwszy gol, odwrócenie wyniku, gol na wagę zwycięstwa w końcówce, hat-trick, czerwone. */
function przebieg(s: StanGry, w: Wynik) {
  const ja = s.mojKlub; const zd = (w.zdarzenia ?? []).slice().sort((a, b) => a.min - b.min);
  let a = 0, b = 0, przegr = false, prowadz = false; let pierwszy: { min: number; nasz: boolean; kto: string } | null = null;
  let decydujacy: { min: number; kto: string } | null = null;
  const strz = new Map<string, number>();
  for (const e of zd) {
    if (e.typ !== "gol") continue;
    const nasz = e.klubId === ja;
    if (nasz) { a++; strz.set(e.zawodnikId, (strz.get(e.zawodnikId) ?? 0) + 1); } else b++;
    if (!pierwszy) pierwszy = { min: e.min, nasz, kto: e.zawodnikId };
    if (a < b) przegr = true; if (a > b) prowadz = true;
    if (nasz && a === b + 1) decydujacy = { min: e.min, kto: e.zawodnikId };
  }
  const hattrick = [...strz].find(([, n]) => n >= 3)?.[0];
  const czerwNasze = zd.filter((e) => e.typ === "czerwona" && e.klubId === ja).map((e) => e.zawodnikId);
  const czerwIch = zd.filter((e) => e.typ === "czerwona" && e.klubId !== ja).length;
  const karne = zd.filter((e) => e.typ === "karny").length;
  return { pierwszy, przegr, prowadz, decydujacy, hattrick, czerwNasze, czerwIch, karne, strz };
}

const TYTULY = {
  pogrom: ["Pogrom! {MY} rozbija {RYW_B}", "Koncert {MY_D}", "{W}! Kanonada w meczu z {RYW_N}", "Grad goli, {MY} bezlitosny", "{RYW} bez szans. {W} dla {MY_D}", "Lekcja futbolu: {W}"],
  zwyciestwo: ["{MY} lepszy od {RYW_D}", "Trzy punkty zostają {GDZIE}", "Ważna wygrana {MY_D}", "{MY} wygrywa z {RYW_N}", "Komplet punktów dla {MY_D}", "Zasłużone zwycięstwo {MY_D}", "{W} i trzy punkty"],
  koncowka: ["Dramat w doliczonym czasie!", "Zwycięski gol w końcówce — {MY} wygrywa", "{KTO} w ostatnich minutach! {MY} górą", "Do ostatniego gwizdka. {W} po golu w końcówce"],
  zwrot: ["Z 0:1 na zwycięstwo! {MY} odwraca losy meczu", "Charakter! {MY} przegrywał, a wygrał {W}", "Pogoń zakończona sukcesem — {W} z {RYW_N}"],
  hattrick: ["Hat-trick! {KTO} i {W} dla {MY_D}", "{KTO} trzy razy! Wieczór jednego aktora", "Klasyczny hat-trick i {W}"],
  remis: ["Podział punktów", "Remis z {RYW_N}", "Ani to wygrana, ani porażka", "Po punkcie dla każdego", "{W} — sprawiedliwy remis?", "Remis, który niczego nie rozstrzyga"],
  remisZwrot: ["Uratowany punkt z {RYW_N}", "Pogoń dała remis {W}", "Punkt wyszarpany w końcówce"],
  porazka: ["Porażka z {RYW_N}", "Zabrakło niewiele", "{MY} bez punktów", "{RYW} zabiera punkty {GDZIE2}", "Gorzki wieczór dla {MY_D}", "{W}. Trzeba szybko się podnieść"],
  blamaz: ["Blamaż! {MY} rozbity", "Czarny dzień {MY_D}", "{ONI_GOLE} — co się dzieje?", "Bolesna lekcja od {RYW_D}", "Klęska {MY_D}: {W}"],
  derby: ["Derby nasze! {MY} górą", "Derby dla {MY_D}! {W}", "Miasto należy do {MY_D}"],
  derbyP: ["Derby dla rywala. {W}", "Bolesna porażka w derbach", "Derby nie dla nas — {W}"],
};
const fill = (t: string, m: Record<string, string>) => t.replace(/(?<![\p{L}])([zZ]) \{RYW_N\}/gu, (_, z: string) => zZe(m.RYW_N ?? "", z === "Z")).replace(/\{([A-Z_0-9]+)\}/g, (_, k) => m[k] ?? "");

/** Artykuł po meczu Twojej drużyny (relacja). Deterministyczny z (sezon, kolejka, klub). */
export function relacjaPoMeczu(s: StanGry, w: Wynik, derby: string | null): ArtykulGen {
  const r = losZ(hasz(`relacja:${s.sezon}:${s.kolejka}:${s.mojKlub}:${w.gd}:${w.gg}`));
  const moj = s.kluby[s.mojKlub]; const dom = w.dom === s.mojKlub;
  const rywK = s.kluby[dom ? w.gosc : w.dom];
  const my = dom ? w.gd : w.gg, oni = dom ? w.gg : w.gd, roz = my - oni;
  const ryw = rywK?.nazwa ?? "rywal";
  const pb = przebieg(s, w);
  const gwiazda = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z?.ocenaMeczu).sort((a, b) => (b.ocenaMeczu ?? 0) - (a.ocenaMeczu ?? 0))[0];
  const gdzieDom = wMiescie(moj.miasto) ?? "na naszym stadionie";
  const m: Record<string, string> = {
    MY: moj.nazwa, MY_D: dopKlubu(moj.nazwa), RYW: ryw, RYW_D: dopKlubu(ryw), RYW_N: narzKlubu(ryw), RYW_B: ryw,
    W: `${my}:${oni}`, ONI: String(oni), ONI_GOLE: zdanie(gole(oni)), GDZIE: gdzieDom, GDZIE2: dom ? gdzieDom : (wMiescie(rywK?.miasto ?? "") ?? "u siebie"),
    KTO: nazw(s, pb.hattrick ?? pb.decydujacy?.kto),
  };
  const kat: keyof typeof TYTULY =
    derby && roz > 0 ? "derby" : derby && roz < 0 ? "derbyP" :
    roz > 0 && pb.hattrick ? "hattrick" :
    roz >= 3 ? "pogrom" :
    roz > 0 && pb.przegr ? "zwrot" :
    roz > 0 && pb.decydujacy && pb.decydujacy.min >= 85 ? "koncowka" :
    roz > 0 ? "zwyciestwo" :
    roz === 0 && pb.przegr && my > 0 ? "remisZwrot" : roz === 0 ? "remis" :
    roz <= -3 ? "blamaz" : "porazka";
  const tytul = fill(wez(r, TYTULY[kat]), m);
  const strzelcy = [...pb.strz].map(([id, n]) => `${nazw(s, id)}${n > 1 ? ` ×${n}` : ""}`).filter(Boolean);
  const lead = `${derby ? `${derby}! ` : ""}${dom ? "Na własnym stadionie" : "Na wyjeździe"} ${moj.nazwa} ${roz > 0 ? `${czKl(moj.nazwa, "pokonał", "pokonali")} ${bierKlubu(ryw)}` : `${czKl(moj.nazwa, roz < 0 ? "przegrał" : "zremisował", roz < 0 ? "przegrali" : "zremisowali")} ${zKlubem(ryw)}`} ${my}:${oni}.` +
    (strzelcy.length ? ` Bramki dla naszych: ${strzelcy.join(", ").replace(/\.$/, "")}.` : "") +
    (gwiazda ? ` Najlepszy na boisku: ${nz(s, gwiazda.id)} (nota ${gwiazda.ocenaMeczu?.toFixed(1).replace(".", ",")}).` : "");
  const tresc: string[] = [];
  if (pb.pierwszy) tresc.push(pb.pierwszy.nasz
    ? wez(r, [`Wynik otworzył w ${pb.pierwszy.min}. minucie ${nz(s, pb.pierwszy.kto)}.`, `Pierwszy cios zadali nasi — w ${pb.pierwszy.min}. minucie trafił ${nazw(s, pb.pierwszy.kto)}.`, nazwD(s, pb.pierwszy.kto) ? `Od ${pb.pierwszy.min}. minuty prowadziliśmy po golu ${nazwD(s, pb.pierwszy.kto)}.` : `Prowadzenie od ${pb.pierwszy.min}. minuty — strzelcem ${nz(s, pb.pierwszy.kto)}.`])
    : wez(r, [`Zaczęło się źle — w ${pb.pierwszy.min}. minucie gola stracił nasz zespół.`, `Pierwszy gol padł dla ${dopKlubu(ryw)} (${pb.pierwszy.min}. min).`, `Rywal otworzył wynik w ${pb.pierwszy.min}. minucie.`]));
  else tresc.push(wez(r, ["Bramek nie było, ale emocji nie brakowało.", "Dużo walki w środku pola, mało sytuacji podbramkowych.", "Bramkarze mieli spokojne popołudnie."]));
  if (pb.przegr && roz >= 0) tresc.push(wez(r, ["Drużyna pokazała charakter — przegrywała, a nie spuściła głów.", "Zmiany w przerwie odmieniły obraz gry.", "Pogoń za wynikiem dała efekt, trybuny poniosły zespół."]));
  if (pb.decydujacy && pb.decydujacy.min >= 85 && roz === 1) tresc.push(`Decydujący gol padł w ${pb.decydujacy.min}. minucie — strzelił ${nz(s, pb.decydujacy.kto)}.`);
  if (pb.hattrick) tresc.push(`${nz(s, pb.hattrick)} trafił do siatki ${pb.strz.get(pb.hattrick) ?? 3} razy — takie mecze pamięta się latami.`);
  if (pb.czerwNasze.length) tresc.push(`Czerwoną kartkę obejrzał ${nz(s, pb.czerwNasze[0])} — ${roz >= 0 ? "mimo osłabienia wynik udało się utrzymać" : "w dziesiątkę było już bardzo trudno"}.`);
  else if (pb.czerwIch) tresc.push(`Rywal kończył w osłabieniu po czerwonej kartce.`);
  if (oni === 0 && my > 0) tresc.push(wez(r, ["Czyste konto — obrona zagrała bez zarzutu.", "Z tyłu zero, a to w tej lidze sztuka.", "Bramkarz mógł spokojnie oglądać grę z dystansu."]));
  if (gwiazda && (gwiazda.ocenaMeczu ?? 0) >= 7.5) tresc.push(wez(r, [`Najwyższą notę w naszej redakcji dostaje ${nz(s, gwiazda.id)} (${gwiazda.ocenaMeczu?.toFixed(1).replace(".", ",")}).`, `${nz(s, gwiazda.id)} był wszędzie — ${gwiazda.ocenaMeczu?.toFixed(1).replace(".", ",")} w skali redakcji.`]));
  const sr = seria(s);
  if (roz > 0 && sr.typ === "W") tresc.push(`To już ${sr.n + 1}. zwycięstwo z rzędu.`);
  else if (roz >= 0 && sr.typ === "bez") tresc.push(`Seria bez porażki trwa — ${odm(sr.n + 1, "mecz", "mecze", "meczów")}.`);
  else if (roz < 0 && sr.typ === "P") tresc.push(`${sr.n + 1}. porażka z rzędu — w szatni musi być poważna rozmowa.`);
  else if (roz > 0 && sr.typ === "P") tresc.push(`Koniec złej passy: po ${sr.n} porażkach znów jest powód do radości.`);
  const msc = miejscePoMeczu(s, s.mojKlub, roz > 0 ? 3 : roz === 0 ? 1 : 0, my - oni);
  if (msc) tresc.push(msc.m === 1 ? `Po tym meczu ${moj.nazwa} jest liderem z ${msc.pkt} pkt — przynajmniej do końca kolejki.` : msc.m > msc.z - 3 ? `W tabeli na razie strefa spadkowa: ${msc.m}. miejsce, ${msc.pkt} pkt.` : `Po tym meczu: ${msc.pkt} pkt i ${msc.m}. miejsce w tabeli (przed pozostałymi meczami kolejki).`);
  if (moj.poziom >= 6 && czy(r, 0.5)) tresc.push(wez(r, ["Przy linii jak zwykle komplet stałych bywalców, a kiełbaski z grilla rozeszły się do przerwy.", "Kibice dopisali, choć wiało tak, że flagi trzeba było trzymać we dwóch.", "Na trybunie zasiadł wójt — po meczu gratulował w szatni.", "Mecz obejrzało kilka pokoleń kibiców, od dziadków po trampkarzy."]));
  const a = autor(s, r);
  const gazeta = a?.redakcja ?? "redakcja lokalna";
  return { sezon: s.sezon, kolejka: s.kolejka, gazeta, tytul, lead, ocena: Math.max(1, Math.min(10, Math.round(6 + roz * 1.2 + (r() - 0.5) * 2))), gwiazda: gwiazda?.id, rodzaj: "relacja", autor: a ? `${a.imie} ${a.nazwisko}` : undefined, tresc };
}

/** Zapowiedź najbliższego meczu ligowego (czysta funkcja — do widoku prasy). `godz`/`pogoda` — opcjonalnie z UI. */
export function zapowiedzMeczu(s: StanGry, o: { godz?: string; pogoda?: string } = {}): ArtykulGen | null {
  const moj = s.kluby[s.mojKlub]; const l = ligaKlubu(s, s.mojKlub);
  const para = l?.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  if (!moj || !l || !para || s.koniecSezonu) return null;
  const dom = para[0] === s.mojKlub; const rywId = dom ? para[1] : para[0]; const ryw = s.kluby[rywId]; if (!ryw) return null;
  const r = losZ(hasz(`zapowiedz:${s.sezon}:${s.kolejka}:${s.mojKlub}`));
  const mA = miejsce(s, s.mojKlub), mB = miejsce(s, rywId);
  const fA = formaDruzyny(s, s.mojKlub), fB = formaDruzyny(s, rywId);
  const h2h = (s.archiwumMeczow ?? []).filter((x) => x.rywal === ryw.nazwa);
  const derbyMiasta = ryw.miasto === moj.miasto;
  const tytul = derbyMiasta ? `Derby po sąsiedzku: ${dom ? `${moj.nazwa} – ${ryw.nazwa}` : `${ryw.nazwa} – ${moj.nazwa}`}` : mA && mB && Math.abs(mA.m - mB.m) <= 2 && Math.min(mA.m, mB.m) <= 3 ? wez(r, [`Mecz na szczycie: ${moj.nazwa} – ${ryw.nazwa}`, `Hit kolejki ${dom ? wMiescie(moj.miasto) ?? "u nas" : wMiescie(ryw.miasto) ?? "na wyjeździe"}`])
    : mA && mB && mA.m > mA.z - 3 && mB.m > mB.z - 3 ? `Mecz o sześć punktów: ${moj.nazwa} – ${ryw.nazwa}`
    : wez(r, [`Przed meczem: ${dom ? `${moj.nazwa} – ${ryw.nazwa}` : `${ryw.nazwa} – ${moj.nazwa}`}`, `${zdanie(dom ? "u siebie" : "na wyjeździe")} ${zKlubem(ryw.nazwa)}`, `Zapowiedź kolejki: ${moj.nazwa} ${dom ? `podejmuje ${ryw.nazwa}` : `w gościach u ${dopKlubu(ryw.nazwa)}`}`]);
  const ff = (f: string[]) => (f.length ? f.join("-") : "brak meczów");
  const lead = `${s.kolejka + 1}. kolejka${o.godz ? `, początek o ${o.godz}` : ""}. ${mA ? `${moj.nazwa}: ${mA.m}. miejsce (${mA.pkt} pkt)` : moj.nazwa}, ${mB ? `${ryw.nazwa}: ${mB.m}. miejsce (${mB.pkt} pkt)` : ryw.nazwa}.`;
  const tresc: string[] = [`Forma — ${moj.nazwa}: ${ff(fA)}; ${ryw.nazwa}: ${ff(fB)}.`];
  if (h2h.length) { const w = h2h.filter((x) => x.my > x.oni).length, rr = h2h.filter((x) => x.my === x.oni).length, p = h2h.length - w - rr; const ost = h2h[h2h.length - 1]; tresc.push(`Bilans pod Twoją wodzą: ${odm(w, "zwycięstwo", "zwycięstwa", "zwycięstw")}, ${odm(rr, "remis", "remisy", "remisów")}, ${odm(p, "porażka", "porażki", "porażek")}; ostatnio ${ost.my}:${ost.oni}.`); }
  else tresc.push("Pierwszy mecz tych drużyn pod obecnym trenerem.");
  const kadra = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const brak = kadra.filter((z) => z.kontuzja > 0 || z.zawieszenie > 0 || s.niedostepni[z.id]);
  if (brak.length) tresc.push(`Nie zagrają najpewniej: ${brak.slice(0, 4).map((z) => z.nazwisko).join(", ")}${brak.length > 4 ? ` i jeszcze ${brak.length - 4}` : ""}.`);
  const snajperRyw = ryw.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.gole - a.gole)[0];
  if (snajperRyw && snajperRyw.gole >= 3) tresc.push(`Uwaga na ${imieINazwisko(snajperRyw)} — ${snajperRyw.gole} ${snajperRyw.gole % 10 >= 2 && snajperRyw.gole % 10 <= 4 && (snajperRyw.gole % 100 < 12 || snajperRyw.gole % 100 > 14) ? "gole" : "goli"} w sezonie.`);
  if (o.pogoda) tresc.push(`Prognoza: ${o.pogoda}.`);
  const a = autor(s, r);
  return { sezon: s.sezon, kolejka: s.kolejka, gazeta: a?.redakcja ?? "redakcja lokalna", tytul, lead, ocena: 0, rodzaj: "zapowiedz", autor: a ? `${a.imie} ${a.nazwisko}` : undefined, tresc };
}

/** Felieton tygodnia — komentarz redakcji o klubie (czysta funkcja). */
export function felietonTygodnia(s: StanGry): ArtykulGen | null {
  const moj = s.kluby[s.mojKlub]; if (!moj || s.kolejka < 2) return null;
  const r = losZ(hasz(`felieton:${s.sezon}:${s.kolejka}:${s.mojKlub}`));
  const msc = miejsce(s, s.mojKlub); const f = formaDruzyny(s, s.mojKlub, 5);
  const pkt = f.reduce((a, x) => a + (x === "W" ? 3 : x === "R" ? 1 : 0), 0);
  const zauf = s.zaufanieKibicow ?? 60;
  const mlodzi = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.wiek <= 21 && z.mecze >= 3);
  const watki: [string, string][] = [];
  if (msc && msc.m <= 2) watki.push([wez(r, ["Nie zachłyśnijmy się", "Apetyt rośnie w miarę jedzenia", "Na szczycie wieje mocniej"]), `${moj.nazwa} na ${msc.m}. miejscu — miasto zaczyna mówić o awansie, ale sezon jest długi, a każdy rywal gra z liderem jak o życie.`]);
  if (msc && msc.m > msc.z - 3) watki.push([wez(r, ["Czas na konkrety", "Alarm w tabeli", "Nie ma już czasu"]), `Strefa spadkowa to nie miejsce dla tego klubu. Potrzeba punktów, a nie tłumaczeń — i to już w najbliższej kolejce.`]);
  if (pkt >= 12) watki.push(["Forma, której zazdroszczą", `${pkt} punktów w pięciu meczach. Zespół gra z pomysłem, a szatnia wygląda na zgraną.`]);
  if (f.length >= 4 && pkt <= 3) watki.push(["Gdzie zgubiliśmy formę?", `Tylko ${pkt} ${pkt === 1 ? "punkt" : "punkty"} w pięciu meczach. Kibice pytają, trener szuka odpowiedzi.`]);
  if (zauf < 40) watki.push(["Trybuny tracą cierpliwość", "Na trybunach coraz głośniej o zmianach. Zaufanie trzeba odbudować wynikami i postawą na boisku."]);
  if (zauf > 80) watki.push(["Kibice znów wierzą", "Dawno na stadionie nie było takiej atmosfery. Drużyna oddaje na boisku to, co dostaje z trybun."]);
  if (mlodzi.length >= 2) watki.push(["Młodzież puka do drzwi", `${mlodzi.slice(0, 3).map((z) => z.nazwisko).join(", ")} — młodzi dostają szansę i ją wykorzystują. Tak buduje się klub na lata.`]);
  if (moj.kasa < 0) watki.push(["Pieniądze nie grają, ale…", "Konto klubu na minusie. Bez nowych sponsorów i pomocy samorządu trudno będzie spiąć budżet do końca rundy."]);
  if (!watki.length) watki.push(["Środek tabeli to też wyzwanie", "Ani euforii, ani dramatu. Taki sezon to dobry moment, by budować coś na dłużej — wprowadzać młodych i szukać stylu."]);
  const [tytul, tekst] = wez(r, watki);
  const a = autor(s, losZ(hasz(`felietonAutor:${s.sezon}:${s.mojKlub}`)));
  return { sezon: s.sezon, kolejka: s.kolejka, gazeta: a?.redakcja ?? "redakcja lokalna", tytul, lead: tekst, ocena: 0, rodzaj: "felieton", autor: a ? `${a.imie} ${a.nazwisko}` : undefined };
}
