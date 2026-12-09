// Punkt 45: raport dyrektora sportowego „Mój klub na tle ligi” — raz na rundę wiadomość + ekran (Sztab → Personel → Raport).
// Wszystko z liczb, które gra już ma: pensje (zł/kolejkę), wartość rynkowa (swiat.wartosc), siła składu (silaKlubu),
// budżet klubu (generatorFinansow → budzetKlubu), frekwencja i xG (agregaty statystykLigowych), tabela, wiek, wychowankowie,
// obcokrajowcy, młodzieżowcy. Autor raportu: dyrektor sportowy z personelu (generatorSztabu), a gdy klub go nie ma —
// kierownik drużyny albo prezes (niższe ligi). Komentarz składany z puli zdań bez powtórek (ziarno: sezon + runda + klub).
import { silaKlubu, tabelaLigi, wartosc, jestMlodziezowcem } from "../swiat";
import { budzetKlubu } from "../generatorFinansow/budzet";
import { personelOdczyt } from "../generatorSztabu/stan";
import { imieINazwisko } from "../odmiana";
import type { StanGry } from "../types";
import { LK } from "./typy";
import { stanStatystykOdczyt } from "./rejestr";

export type KluczMiary = "place" | "sredniaPensja" | "wartosc" | "sila" | "budzet" | "frekwencja" | "wiek" | "wychowankowie" | "obcokrajowcy" | "mlodziezowcy" | "xg" | "pojemnosc";
export interface Miara { klucz: KluczMiary; nazwa: string; moja: number; srednia: number; maks: number; min: number; miejsce: number; z: number; liderId: string; jednostka: "zl" | "liczba" | "proc" | "lata" | "xg"; wiecejLepiej: boolean }
export interface RaportDS {
  autor: string; rola: string; runda: "jesienna" | "wiosenna"; miejsce: number; druzyn: number;
  miary: Miara[]; komentarz: string[]; efektywnosc: { pktNaMlnPlac: number; miejsceEfekt: number };
}

const NAZWY: Record<KluczMiary, [string, Miara["jednostka"], boolean]> = {
  place: ["Płace na kolejkę", "zl", false], sredniaPensja: ["Średnia pensja", "zl", false], wartosc: ["Wartość kadry", "zl", true],
  sila: ["Siła składu", "liczba", true], budzet: ["Budżet sezonu", "zl", true], frekwencja: ["Średnia frekwencja", "liczba", true],
  wiek: ["Średni wiek kadry", "lata", false], wychowankowie: ["Wychowankowie w kadrze", "liczba", true], obcokrajowcy: ["Obcokrajowcy", "liczba", false],
  mlodziezowcy: ["Młodzieżowcy", "liczba", true], xg: ["Bilans xG", "xg", true], pojemnosc: ["Pojemność stadionu", "liczba", true],
};

function los(ziarno: string) { let h = 2166136261; for (const c of ziarno) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; }; }
const wybierz = <T,>(r: () => number, t: T[]): T => t[Math.floor(r() * t.length) % t.length];

export function raportDyrektora(s: StanGry): RaportDS | null {
  const moj = s.kluby[s.mojKlub]; if (!moj) return null;
  const liga = s.ligi[moj.poziom - 1]; if (!liga) return null;
  const sl = stanStatystykOdczyt(s);
  const kluby = liga.kluby.filter((id) => s.kluby[id]);
  const wart: Record<KluczMiary, Record<string, number>> = { place: {}, sredniaPensja: {}, wartosc: {}, sila: {}, budzet: {}, frekwencja: {}, wiek: {}, wychowankowie: {}, obcokrajowcy: {}, mlodziezowcy: {}, xg: {}, pojemnosc: {} };
  for (const id of kluby) {
    const k = s.kluby[id]; const zs = k.zawodnicy.map((x) => s.zawodnicy[x]).filter(Boolean);
    const place = zs.reduce((a, z) => a + (z.pensja ?? 0), 0);
    wart.place[id] = place; wart.sredniaPensja[id] = zs.length ? Math.round(place / zs.length) : 0;
    wart.wartosc[id] = zs.reduce((a, z) => a + wartosc(z), 0);
    wart.sila[id] = Math.round(silaKlubu(s, id) * 10) / 10;
    try { wart.budzet[id] = Math.round(budzetKlubu(s, k).przychodyRazem); } catch { wart.budzet[id] = 0; }
    const a = sl?.kluby[id];
    wart.frekwencja[id] = a && a[LK.mDom] ? Math.round(a[LK.widzSuma] / a[LK.mDom]) : 0;
    wart.wiek[id] = zs.length ? Math.round((zs.reduce((x, z) => x + z.wiek, 0) / zs.length) * 10) / 10 : 0;
    wart.wychowankowie[id] = zs.filter((z) => z.wychowanek && z.wychowanek === k.nazwa).length;
    wart.obcokrajowcy[id] = zs.filter((z) => z.kraj && z.kraj !== "Polska").length;
    wart.mlodziezowcy[id] = zs.filter((z) => jestMlodziezowcem(z)).length;
    wart.xg[id] = a ? Math.round((a[LK.xgZa] - a[LK.xgPrz])) / 10 : 0;
    wart.pojemnosc[id] = k.pojemnosc ?? 0;
  }
  const miary: Miara[] = (Object.keys(NAZWY) as KluczMiary[]).filter((kl) => !(kl === "frekwencja" && !Object.values(wart.frekwencja).some(Boolean)) && !(kl === "xg" && !sl) && !(kl === "budzet" && !Object.values(wart.budzet).some(Boolean))).map((kl) => {
    const [nazwa, jednostka, wiecejLepiej] = NAZWY[kl];
    const v = wart[kl]; const lista = kluby.map((id) => v[id] ?? 0);
    const posort = [...kluby].sort((a, b) => (v[b] ?? 0) - (v[a] ?? 0));
    return { klucz: kl, nazwa, jednostka, wiecejLepiej, moja: v[moj.id] ?? 0, srednia: lista.reduce((a, b) => a + b, 0) / Math.max(1, lista.length), maks: Math.max(...lista), min: Math.min(...lista), miejsce: posort.indexOf(moj.id) + 1, z: kluby.length, liderId: posort[0] };
  });
  const tab = tabelaLigi(s, liga); const miejsce = tab.findIndex((w) => w.klubId === moj.id) + 1;
  // efektywność: punkty na milion zł płac sezonu (pensja × kolejki)
  const kol = liga.terminarz.length;
  const efekt = tab.map((w) => ({ id: w.klubId, v: w.pkt / Math.max(0.05, ((wart.place[w.klubId] ?? 0) * kol) / 1e6) })).sort((a, b) => b.v - a.v);
  const pktNaMln = Math.round((efekt.find((x) => x.id === moj.id)?.v ?? 0) * 10) / 10;
  // autor
  const st = personelOdczyt(s);
  const ds = st?.osoby.find((o) => o.rola === "dyrektorSportowy" || o.funkcje?.includes("dyrektorSportowy"));
  const kier = st?.osoby.find((o) => o.rola === "kierownik");
  const autor = ds ? imieINazwisko(ds) : kier ? imieINazwisko(kier) : moj.poziom >= 5 ? "Prezes klubu" : "Asystent trenera";
  const rola = ds ? "dyrektor sportowy" : kier ? "kierownik drużyny" : moj.poziom >= 5 ? "zarząd" : "sztab";
  const pol = Math.ceil(kol / 2);
  const runda = s.kolejka >= pol ? "wiosenna" : "jesienna";
  const r = los(`ds:${s.sezon}:${runda}:${moj.id}`);
  const m = (k: KluczMiary) => miary.find((x) => x.klucz === k);
  const kom: string[] = [];
  const place = m("place"), sila = m("sila"), wartM = m("wartosc"), frek = m("frekwencja"), wiek = m("wiek"), wych = m("wychowankowie"), xg = m("xg");
  if (place && miejsce) {
    const roz = miejsce - place.miejsce; // > 0: gramy poniżej płac
    if (roz >= 4) kom.push(wybierz(r, [`Płacimy ${place.miejsce}. pensje w lidze, a jesteśmy ${miejsce}. w tabeli — przy tej liście płac zarząd będzie pytał o efektywność.`, `Lista płac to ${place.miejsce}. miejsce w lidze, tabela pokazuje ${miejsce}. Pieniądze nie grają — trzeba to odwrócić w tej rundzie.`, `Na papierze stać nas na czołówkę (${place.miejsce}. budżet płacowy), w tabeli ${miejsce}. pozycja. To najgorszy stosunek wydatków do wyniku od dawna.`]));
    else if (roz <= -4) kom.push(wybierz(r, [`Robimy dużo za mało: ${place.miejsce}. lista płac w lidze, a w tabeli ${miejsce}. miejsce. Inni nam tego zazdroszczą.`, `Jesteśmy ${miejsce}. przy ${place.miejsce}. płacach w lidze — ${pktNaMln.toLocaleString("pl-PL")} pkt na milion złotych płac, jedna z najlepszych efektywności w lidze.`, `Gramy ponad stan: płacimy jak ${place.miejsce}. drużyna, punktujemy jak ${miejsce}. Kluczowe teraz — utrzymać ten skład przed oknem.`]));
    else kom.push(wybierz(r, [`Wynik zgodny z budżetem: ${place.miejsce}. płace, ${miejsce}. miejsce. Bez rewolucji, ale i bez nadwyżki.`, `Tabela odpowiada pieniądzom (${place.miejsce}. lista płac, ${miejsce}. pozycja). Różnicę zrobią detale: stałe fragmenty i ławka.`]));
  }
  if (sila && wartM) kom.push(sila.miejsce <= 3 ? `Kadra należy do najmocniejszych w lidze (${sila.miejsce}. siła składu, ${wartM.miejsce}. wartość rynkowa).` : sila.miejsce > sila.z - 3 ? `Siła składu to dopiero ${sila.miejsce}. miejsce w lidze — rekomenduję wzmocnienia w najbliższym oknie, priorytet: oś boiska.` : `Siłą składu jesteśmy w środku stawki (${sila.miejsce}./${sila.z}), wartość kadry — ${wartM.miejsce}. w lidze.`);
  if (wiek) kom.push(wiek.moja >= wiek.srednia + 1.5 ? `Najstarsza kadra w czubie ligi (śr. ${wiek.moja.toLocaleString("pl-PL")} lat) — za rok-dwa część umów trzeba będzie zastąpić młodszymi.` : wiek.moja <= wiek.srednia - 1.5 ? `Mamy jedną z najmłodszych kadr (śr. ${wiek.moja.toLocaleString("pl-PL")} lat) — dobry kierunek, ale w końcówkach meczów brakuje ogrania.` : `Wiek kadry w normie ligowej (śr. ${wiek.moja.toLocaleString("pl-PL")} lat).`);
  if (wych && wych.moja > 0) kom.push(wych.miejsce <= 3 ? `Wychowankowie: ${wych.moja} w kadrze — ${wych.miejsce}. wynik w lidze, kibice to doceniają.` : `Wychowanków mamy ${wych.moja} (liga: śr. ${Math.round(wych.srednia * 10) / 10}). Akademia powinna dostarczać więcej.`);
  if (frek && frek.moja > 0) kom.push(frek.miejsce <= 3 ? `Frekwencja to nasz atut: ${frek.moja.toLocaleString("pl-PL")} widzów średnio (${frek.miejsce}. w lidze).` : `Średnio ${frek.moja.toLocaleString("pl-PL")} widzów — ${frek.miejsce}. wynik w lidze; dział marketingu ma pole do poprawy.`);
  if (xg && Math.abs(xg.moja) >= 2) kom.push(xg.moja > 0 ? `Statystyki zaawansowane po naszej stronie: bilans xG +${xg.moja.toLocaleString("pl-PL")} — wyniki powinny iść za grą.` : `Bilans xG ${xg.moja.toLocaleString("pl-PL")} — rywale stwarzają więcej sytuacji niż my; tabela może jeszcze nas zweryfikować.`);
  return { autor, rola, runda, miejsce, druzyn: tab.length, miary, komentarz: kom, efektywnosc: { pktNaMlnPlac: pktNaMln, miejsceEfekt: efekt.findIndex((x) => x.id === moj.id) + 1 } };
}

/** Wiadomość raz na rundę (po 2. kolejce jesieni i po 2. kolejce wiosny). */
export function raportDSDnia(s: StanGry): string | null {
  const st = s.statyLigowe; const moj = s.kluby[s.mojKlub]; if (!st || !moj || s.koniecSezonu || s.okres) return null;
  const liga = s.ligi[moj.poziom - 1]; if (!liga) return null;
  const pol = Math.ceil(liga.terminarz.length / 2);
  const runda = s.kolejka >= pol + 2 ? "W" : s.kolejka >= 2 && s.kolejka < pol ? "J" : null;
  if (!runda) return null;
  const klucz = `${s.sezon}:${runda}`; if (st.raportDS === klucz) return null;
  st.raportDS = klucz;
  const r = raportDyrektora(s); if (!r) return null;
  return `📊 Raport ${r.rola === "dyrektor sportowy" ? "dyrektora sportowego" : r.rola === "kierownik drużyny" ? "kierownika drużyny" : r.rola === "zarząd" ? "zarządu" : "sztabu"} (${r.autor}) — runda ${r.runda}: ${r.komentarz.slice(0, 3).join(" ")} Pełne zestawienie: Sztab → Personel → Raport.`;
}
