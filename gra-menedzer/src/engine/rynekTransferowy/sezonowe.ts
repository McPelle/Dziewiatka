// Krok dzienny i rozliczenia po sezonie modułu transferów gracza:
//  • odpowiedzi klubów na propozycje (sprzedaż, wypożyczenia z warunkami, wymiany) — w dniu zamknięcia okna od ręki
//    („transfery last minute”: dokumenty do północy),
//  • prawo pierwokupu: gdy klub, któremu sprzedałeś zawodnika, chce go sprzedać dalej — masz 3 dni na wyrównanie oferty,
//  • okno w mediach: otwarcie (daty), ostatni dzień (gorączka AI), zamknięcie (podsumowanie okna w Twojej lidze),
//  • po sezonie: klauzule gry (kara za zbyt mało meczów), warunkowe obowiązki wykupu (utrzymanie / awans / mecze),
//    raty należne Twojemu klubowi, wygasanie praw z umów,
//  • wyjazd za granicę zawodnika gracza: rekompensata za wyszkolenie FIFA i wkład solidarnościowy.
import { przegladKadrAI } from "../kadryLimity/ai";
import { stanRynku } from "../generatorRynku/stan";
import { zrodloPlotki } from "../generatorRynku/plotki";
import { rynekAI, strefyTabeli, wiadomosc } from "../sezon";
import { tabelaLigi } from "../swiat";
import { wpisyTransferow } from "../rejestrTransferow";
import { bierOsoby, imieINazwisko, dopKlubu } from "../odmiana";
import { zl, odm } from "../losuj";
import { kalendarzOkien, dataTxt, kategoriaFIFA, rekompensataFIFA, stanOkna, wkladSolidarnosciowy } from "./przepisy";
import { prawoGracza, rozpatrzPropozycje } from "./operacje";
import { dzisTr, losTr, stanRynkuTr } from "./stan";
import type { StanGry, Zawodnik } from "../types";
import { czTer } from "../audyt2026/rodzaj";

function kronika(s: StanGry, t: string, poziom: number, waga = 2, wiad = true): void {
  const st = stanRynkuTr(s);
  const { zr } = zrodloPlotki(poziom, losTr(s, "kron"), true);
  st.kron.unshift({ d: dzisTr(s), s: s.sezon, t, zr: zr === "z otoczenia agenta" ? "serwis klubowy" : zr, w: waga });
  st.kron = st.kron.slice(0, 40);
  if (wiad) wiadomosc(s, `🗞 ${t}`);
}

/** Codzienny krok (hak: generatorRynku → dzienRynku, przed licytacjami). */
export function dzienRynkuTr(s: StanGry): void {
  const m = s.kluby[s.mojKlub]; if (!m) return;
  try { przegladKadrAI(s); } catch (e) { console.warn("kadryLimity — przegląd kadr AI", e); } // limity kadr: AI zwalnia, wypożycza, przesuwa do rezerw
  const st = stanRynkuTr(s);
  const ok = stanOkna(s);
  // ostatni dzień okna: kluby odpowiadają od ręki
  if (ok.ostatniDzien) for (const p of st.prop) if (p.st === "czeka" && p.typ !== "pierwokup") p.odp = Math.min(p.odp, dzisTr(s));
  rozpatrzPropozycje(s);
  pierwokupDnia(s);
  oknoWMediach(s, ok);
}

function pierwokupDnia(s: StanGry): void {
  const st = stanRynkuTr(s); const dzis = dzisTr(s);
  for (const l of stanRynku(s).lic) {
    if (l.faza !== "oferty" || !l.of.length || st.prop.some((p) => p.typ === "pierwokup" && p.lic === l.id)) continue;
    const pr = prawoGracza(s, l.z, "pierwokup"); if (!pr || pr.u !== l.sprz) continue;
    const z = s.zawodnicy[l.z]; const u = s.kluby[l.sprz]; if (!z || !u) continue;
    const naj = [...l.of].sort((a, b) => b.kw - a.kw)[0];
    l.rozstrz = Math.max(l.rozstrz, dzis + 3); // klub musi poczekać na Twoją decyzję
    st.prop.push({ id: `pk${dzis.toString(36)}${(st.n++).toString(36)}`, typ: "pierwokup", z: z.id, k: u.id, kw: naj.kw, lic: l.id, dz: dzis, odp: dzis + 3, st: "czeka" });
    wiadomosc(s, `✋ Prawo pierwokupu: ${u.nazwa} ${czTer(u.nazwa, "chce", "chcą")} sprzedać ${bierOsoby(z)} — najlepsza oferta ${zl(naj.kw)}${s.kluby[naj.k] ? ` (${s.kluby[naj.k].nazwa})` : ""}. Masz 3 dni, żeby ją wyrównać (Transfery).`);
  }
}

function oknoWMediach(s: StanGry, ok: ReturnType<typeof stanOkna>): void {
  const st = stanRynkuTr(s); const m = s.kluby[s.mojKlub];
  const klucz = `${s.sezon}|${ok.nazwa ?? "-"}`;
  const bylo = st.okno;
  if (ok.otwarte && (!bylo || !bylo.otw || bylo.klucz !== klucz)) {
    const b = ok.biezace;
    kronika(s, `Rusza ${ok.nazwa === "zimowe" ? "zimowe" : "letnie"} okno transferowe${b ? ` — potrwa do ${dataTxt(b.do)}` : ""}. Kluby ${m.poziom <= 3 ? "szczebla centralnego" : "z Twojej ligi"} szukają wzmocnień, agenci dzwonią.`, m.poziom, 2);
    st.okno = { klucz, otw: true };
    return;
  }
  if (ok.otwarte && ok.ostatniDzien && st.okno && !st.okno.dd) {
    st.okno.dd = true;
    const przed = wpisyTransferow(s).length;
    rynekAI(s, 0.5); // gorączka ostatniego dnia: kluby AI domykają transfery do północy
    const nowe = wpisyTransferow(s).length - przed;
    kronika(s, `Ostatni dzień okna! Faksy i Extranet pracują do północy — ${nowe > 0 ? `${odm(nowe, "transfer", "transfery", "transferów")} w kilka godzin` : "kluby czekają do ostatniej minuty"}. Po zamknięciu podpiszesz już tylko wolnych zawodników.`, m.poziom, 3);
    return;
  }
  if (!ok.otwarte && bylo?.otw) {
    st.okno = { klucz: bylo.klucz, otw: false };
    podsumowanieOkna(s, bylo.klucz.split("|")[1] === "zimowe" ? "Z" : "L");
  }
}

/** Podsumowanie okna: Twoje przyjścia i odejścia, saldo, największe transfery Twojej ligi. */
export function podsumowanieOkna(s: StanGry, okno: "L" | "Z", wiad = true): string {
  const m = s.kluby[s.mojKlub];
  const sez = okno === "Z" ? s.sezon : s.sezon; // rejestr: sezon w zapisie = bieżący
  const ligaKluby = new Set((s.ligi[m.poziom - 1]?.kluby ?? []).map((id) => s.kluby[id]?.nazwa));
  const wpisy = wpisyTransferow(s).filter((w) => w.s === sez && w.o === okno && w.t !== "powrot" && w.t !== "koniec");
  const przyszli = wpisy.filter((w) => w.do === m.nazwa), odeszli = wpisy.filter((w) => w.od === m.nazwa);
  const saldo = odeszli.reduce((a, w) => a + (w.t === "wypozyczenie" ? 0 : w.k ?? 0), 0) - przyszli.reduce((a, w) => a + (w.t === "wypozyczenie" ? 0 : w.k ?? 0), 0);
  const top = wpisy.filter((w) => (ligaKluby.has(w.do ?? "") || ligaKluby.has(w.od ?? "")) && (w.k ?? 0) > 0).sort((a, b) => (b.k ?? 0) - (a.k ?? 0)).slice(0, 3);
  const t = `Okno ${okno === "Z" ? "zimowe" : "letnie"} zamknięte. ${m.nazwa}: ${odm(przyszli.length, "przyjście", "przyjścia", "przyjść")}, ${odm(odeszli.length, "odejście", "odejścia", "odejść")}, saldo ${saldo >= 0 ? "+" : "−"}${zl(Math.abs(saldo))}.${top.length ? ` Najdroższe w lidze: ${top.map((w) => `${w.n} (${w.od ?? "?"} → ${w.do ?? "?"}, ${zl(w.k ?? 0)})`).join("; ")}.` : ""}`;
  if (wiad) kronika(s, t, m.poziom, 3);
  return t;
}

/** Po sezonie (hak: generatorRynku → koniecSezonuRynku, przed wykupami AI i zerowaniem statystyk). */
export function koniecSezonuRynkuTr(s: StanGry): void {
  const st = stanRynkuTr(s);
  // klauzule gry i warunkowe obowiązki wykupu
  for (const g of st.gra) {
    if (g.s !== s.sezon) continue;
    const z = s.zawodnicy[g.z]; const wl = s.kluby[g.wl], pl = s.kluby[g.pl];
    if (!z || !wl || !pl || z.klubId !== pl.id) continue;
    const kol = Math.max(1, s.ligi[pl.poziom - 1]?.terminarz.length ?? 30);
    const proc = Math.round(100 * (z.mecze ?? 0) / kol);
    if (g.proc > 0 && proc < g.proc && g.kara > 0) {
      pl.kasa -= g.kara; wl.kasa += g.kara;
      if (wl.id === s.mojKlub || pl.id === s.mojKlub) wiadomosc(s, `📄 Klauzula gry: ${imieINazwisko(z)} zagrał w ${proc}% meczów (wymagane ${g.proc}%) — ${pl.nazwa} ${czTer(pl.nazwa, "płaci", "płacą")} ${dopKlubu(wl.nazwa)} karę ${zl(g.kara)}.`);
    }
    if (g.war && z.wykup?.obowiazek) {
      const spelniony = warunekSpelniony(s, z, g.war, pl.id);
      if (!spelniony) { z.wykup.obowiazek = false; if (wl.id === s.mojKlub || pl.id === s.mojKlub) wiadomosc(s, `🔁 Obowiązek wykupu ${imieINazwisko(z)} nie wszedł w życie (warunek niespełniony) — zostaje opcja.`); }
    }
  }
  st.gra = st.gra.filter((g) => g.s > s.sezon);
  // raty należne klubom (sprzedaż na raty)
  for (const n of st.nal) {
    const od = s.kluby[n.od], dla = s.kluby[n.dla]; if (!od || !dla) { n.ile = 0; continue; }
    od.kasa -= n.kw; dla.kasa += n.kw; n.ile--;
    if (dla.id === s.mojKlub) wiadomosc(s, `💳 ${od.nazwa} ${czTer(od.nazwa, "przelewa", "przelewają")} ratę za transfer: ${zl(n.kw)}${n.ile > 0 ? ` (zostało rat: ${n.ile})` : " — ostatnia"}.`);
  }
  st.nal = st.nal.filter((n) => n.ile > 0);
  st.prawa = st.prawa.filter((p) => p.doS > s.sezon && s.zawodnicy[p.z]);
}

function warunekSpelniony(s: StanGry, z: Zawodnik, war: "utrzymanie" | "awans" | "mecze", klubId: string): boolean {
  const k = s.kluby[klubId]; const liga = s.ligi[k.poziom - 1]; if (!liga) return true;
  if (war === "mecze") return (z.mecze ?? 0) >= Math.ceil(liga.terminarz.length / 2);
  const tab = tabelaLigi(s, liga); const poz = tab.findIndex((w) => w.klubId === klubId) + 1; const n = tab.length;
  const str = strefyTabeli(s, k.poziom, n);
  return war === "awans" ? poz > 0 && poz <= Math.max(1, str.awans) : poz > 0 && poz <= n - str.spadek;
}

/** Wyjazd zawodnika gracza za granicę: rekompensata za wyszkolenie (młody, wyszkolony u Ciebie) i wkład solidarnościowy
 *  dla innych klubów z gry, które go szkoliły (potrącany z kwoty). Hak: generatorRynku → przyjmijOferteRynku (zagr). */
export function rozliczWyjazdFIFA(s: StanGry, z: Zawodnik, kwota: number, kierunek: string): string {
  const m = s.kluby[s.mojKlub]; const out: string[] = [];
  const wiekW = (sezon: number) => z.wiek - (s.sezon - sezon);
  const lataW = (nazwa: string) => (z.kariera ?? []).filter((w) => w.klub === nazwa && !w.wypozyczenie).map((w) => [wiekW(w.od), wiekW(w.do ?? s.sezon)] as const);
  const kat = kwota >= 4_000_000 ? 1 : kwota >= 1_000_000 ? 2 : 3; // kategoria klubu nabywcy (FIFA/UEFA) — szacunek gry po skali transferu
  void kierunek;
  // rekompensata dla Ciebie (zawodnik do 23 lat, szkolony u Ciebie w wieku 12–21)
  if (z.wiek <= 23) {
    const zakresy = z.wychowanek === m.nazwa ? [[12, Math.min(21, z.wiek)] as const] : lataW(m.nazwa);
    const kw = zakresy.reduce((a, [o, d]) => a + rekompensataFIFA(z.wiek, o, d, kat), 0);
    if (kw > 0) { m.kasa += kw; out.push(`rekompensata za wyszkolenie od klubu zagranicznego ${zl(kw)}`); }
  }
  // wkład solidarnościowy (5% kwoty) — dla innych klubów z gry, które szkoliły zawodnika w wieku 12–23
  if (kwota > 0) {
    let razem = 0;
    const kluby = new Set((z.kariera ?? []).map((w) => w.klub).filter((n) => n && n !== m.nazwa));
    if (z.wychowanek && z.wychowanek !== m.nazwa) kluby.add(z.wychowanek);
    for (const nazwa of kluby) {
      const k = Object.values(s.kluby).find((x) => x.nazwa === nazwa); if (!k) continue;
      const zakresy = nazwa === z.wychowanek && !lataW(nazwa).length ? [[12, 16] as const] : lataW(nazwa);
      const kw = zakresy.reduce((a, [o, d]) => a + wkladSolidarnosciowy(kwota, o, d), 0);
      if (kw > 0) { k.kasa += kw; razem += kw; }
    }
    if (razem > 0) { m.kasa -= razem; out.push(`wkład solidarnościowy dla klubów szkolących ${zl(razem)} (potrącony z kwoty)`); }
  }
  void kategoriaFIFA; void kalendarzOkien;
  const t = out.length ? `🌍 Rozliczenie FIFA za ${imieINazwisko(z)}: ${out.join("; ")}.` : "";
  if (t) wiadomosc(s, t);
  return t;
}
