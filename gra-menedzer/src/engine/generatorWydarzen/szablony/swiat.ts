// Świat wokół: kłopoty klubu AI w Twojej lidze (zaległości → walkower → wycofanie wg regulaminu ZPN), rozmowy fuzyjne
// sąsiadów (zwykle kończą się niczym — jak w życiu). Wycofanie korzysta z mechanizmu realia5 (_lista2i.wycof), więc
// walkowery/anulowanie wyników liczy jedna, istniejąca ścieżka.
import { zpnGracza } from "../../zpn";
import { wojKlubu } from "../../regiony";
import { tabelaLigi } from "../../swiat";
import { firma, zl, kwota } from "../teksty";
import type { Kontekst, Szablon } from "../typy";
import { wMiejscowosci } from "../../audyt2026/miejsce";
import { zKlubem, dopKlubu } from "../../odmiana";
import { czKlubu } from "../../audyt2026/rodzaj";

type Wycof = { id: string; sezon: number; od: number; jesien: boolean };
const pam9 = (c: Kontekst) => ((c.s as unknown as { _lista2i?: { wycof?: Wycof } })._lista2i ??= {});
const mojaLiga = (c: Kontekst) => c.s.ligi.find((l) => l.kluby.includes(c.k.id));

export const klubWKlopotach: Szablon = {
  id: "klubWKlopotach", kategoria: "swiat", ikona: "📉", cooldownDni: 160, ciezar: 4, swiat: true,
  waga: (c) => (c.poziom >= 5 && !c.okres && c.frac > 0.1 && c.frac < 0.6 && pam9(c).wycof?.sezon !== c.s.sezon ? 1 : 0),
  obsada: (c, r) => {
    const l = mojaLiga(c); if (!l) return null;
    // pozaboiskowe kłopoty wyłącznie dla klubów wygenerowanych przez grę (prawdziwym klubom nie przypisujemy fikcyjnych afer)
    const kand = l.kluby.map((id) => c.s.kluby[id]).filter((k) => k && k.id !== c.k.id && !k.rezerwaDla && !k.wycofany && !k.prawdziwy && !k.wlasny);
    const k = r.wazone(kand, (x) => (x.kasa < 0 ? 4 : 1) * (1.2 - x.renoma)); if (!k) return null;
    return { klub: k.id, sponsor: firma(c.s, "amatorski", r, k.miasto).nazwa };
  },
  etapy: {
    start: (c, l, r) => {
      const k = c.s.kluby[String(l.dane.klub)]; if (!k) return { koniec: true };
      return { tekst: `📉 Z ligi: w ${k.nazwa} źle się dzieje — główny sponsor (${l.dane.sponsor}) wycofał się, zawodnicy od dwóch miesięcy bez ${c.poziom >= 7 ? "zwrotów za dojazdy" : "pieniędzy"}, ${r.wybierz(["trener zrezygnował po treningu, na który przyszło sześciu zawodników", "kilku podstawowych graczy przeszło do sąsiadów", "zarząd klubu podał się do dymisji"])}.`, dalej: { etap: "walkower", zaDni: r.int(7, 16) } };
    },
    walkower: (c, l, r) => {
      const k = c.s.kluby[String(l.dane.klub)]; const liga = mojaLiga(c); if (!k || !liga) return { koniec: true };
      const rr = c.s.kolejka - 1; const w = liga.wyniki[rr]?.find((x) => (x.dom === k.id || x.gosc === k.id) && x.dom !== c.k.id && x.gosc !== c.k.id && !x.walkower);
      if (!w || r.szansa(0.35)) return { tekst: `🩹 ${k.nazwa} na razie się trzyma — na mecz pojechało ${r.int(11, 13)} zawodników, w bramce stanął ${r.wybierz(["kierownik drużyny", "junior", "obrońca"])}.`, dalej: r.szansa(0.5) ? { etap: "rozstrzygniecie", zaDni: r.int(14, 28) } : undefined, koniec: true };
      const wDomu = w.dom === k.id; const rywal = c.s.kluby[wDomu ? w.gosc : w.dom];
      w.gd = wDomu ? 0 : 3; w.gg = wDomu ? 3 : 0; w.walkower = true; w.zdarzenia = [];
      k.kasa -= c.poziom >= 8 ? 400 : 700;
      return { tekst: `📋 Wydział Gier ${zpnGracza(c.s).skrot}: ${k.nazwa} ${wDomu ? `nie zebrał składu na mecz ${rywal ? zKlubem(rywal.nazwa) : "z rywalem"}` : `nie stawił się na mecz ${wMiejscowosci(rywal?.miasto ?? "")}`} — walkower 3:0 dla ${dopKlubu(rywal?.nazwa ?? "rywala")}, grzywna i zwrot kosztów organizacji meczu.`, dalej: { etap: "rozstrzygniecie", zaDni: r.int(12, 25) } };
    },
    rozstrzygniecie: (c, l, r) => {
      const k = c.s.kluby[String(l.dane.klub)]; const liga = mojaLiga(c); if (!k || !liga) return { koniec: true };
      const p = pam9(c); const n = liga.terminarz.length; const pol = Math.ceil(n / 2);
      if (p.wycof?.sezon === c.s.sezon || c.s.kolejka >= n - 2 || !r.szansa(0.45)) {
        k.kasa += kwota(5000 + r.f() * 10000);
        return { tekst: `🙏 ${k.nazwa} uratowany: ${r.wybierz(["lokalny przedsiębiorca spłacił zaległości", "gmina przyznała dotację celową", "byli zawodnicy zrzucili się na wypłaty i opłaty sędziowskie"])} — drużyna dogra sezon do końca.`, koniec: true };
      }
      const jesien = c.s.kolejka < pol;
      p.wycof = { id: k.id, sezon: c.s.sezon, od: c.s.kolejka, jesien };
      if (jesien) for (const kol of liga.wyniki) for (const w of kol) if (w.dom === k.id || w.gosc === k.id) { w.gd = 0; w.gg = 0; w.walkower = true; w.anulowany = true; }
      return { tekst: `📉 ${k.nazwa} ${czKlubu(k.nazwa, "wycofał", "wycofali")} się z rozgrywek. Wydział Gier ${zpnGracza(c.s).skrot}: ${jesien ? "w rundzie jesiennej — wszystkie wyniki z udziałem drużyny anulowane" : "w rundzie wiosennej — pozostałe mecze zweryfikowane jako walkowery 3:0 dla rywali"}. Klub zapowiada odbudowę od najniższej klasy.`, koniec: true, pamiec: { [`wycofany:${k.id}`]: c.s.sezon } };
    },
  },
};

export const rozmowyFuzyjne: Szablon = {
  id: "rozmowyFuzyjne", kategoria: "swiat", ikona: "🤝", cooldownDni: 300, ciezar: 2, swiat: true,
  waga: (c) => (c.poziom >= 5 && !c.okres && c.frac > 0.55 ? 0.35 : 0),
  obsada: (c, r) => {
    const woj = wojKlubu(c.k);
    const lok = Object.values(c.s.kluby).filter((k) => k.id !== c.k.id && k.poziom >= 6 && !k.prawdziwy && !k.wlasny && !k.wycofany && !k.rezerwaDla && !k.rezerwaId && !k.pozaPiramida && wojKlubu(k) === woj);
    const wgMiasta = new Map<string, typeof lok>(); for (const k of lok) (wgMiasta.get(k.miasto) ?? wgMiasta.set(k.miasto, []).get(k.miasto)!).push(k);
    const pary = [...wgMiasta.values()].filter((x) => x.length >= 2); const p = r.wybierz(pary); if (!p) return null;
    const [a, b] = r.tasuj(p); return { a: a.id, b: b.id };
  },
  etapy: {
    start: (c, l, r) => {
      const a = c.s.kluby[String(l.dane.a)], b = c.s.kluby[String(l.dane.b)]; if (!a || !b) return { koniec: true };
      return { tekst: `🤝 Lokalnie głośno o rozmowach w sprawie połączenia ${a.nazwa} i ${b.nazwa} (oba kluby z miejscowości ${a.miasto}) — „dwa kluby na jedną miejscowość to za dużo, brakuje ludzi i pieniędzy”. Walne zebrania mają się odbyć po sezonie.`, dalej: { etap: "wynik", zaDni: r.int(20, 45) } };
    },
    wynik: (c, l, r) => {
      const a = c.s.kluby[String(l.dane.a)], b = c.s.kluby[String(l.dane.b)]; if (!a || !b) return { koniec: true };
      return { tekst: `🧱 Rozmowy fuzyjne ${a.nazwa} i ${b.nazwa} zerwane — ${r.wybierz(["nie porozumiano się co do nazwy i barw", "kibice jednego z klubów zebrali podpisy przeciw fuzji", "spór o to, czyje boisko będzie główne", "jeden z klubów znalazł nowego sponsora"])}. Na razie oba grają dalej osobno.`, koniec: true };
    },
  },
};
void tabelaLigi; void zl;
