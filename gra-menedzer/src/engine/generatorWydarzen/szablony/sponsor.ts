// Sponsorzy: wycofanie partnera (negocjacje, kara umowna, spór) i nowy lokalny partner po dobrej serii (wymyślone firmy).
import type { Sponsor, SponsorTyp } from "../../types";
import { kasa, kibice, skutki, zarzad } from "../efekty";
import { firma, kwota, zl } from "../teksty";
import type { Kontekst, Szablon } from "../typy";
import { zFirma } from "../../audyt2026/firma";

const pam = (c: Kontekst) => (c.s as unknown as { rezyser?: { pamiec: Record<string, number> } }).rezyser?.pamiec ?? {};
const zwykly = (sp: Sponsor) => !/^(Dotacja —|Budżet Gminy)/.test(sp.nazwa) && sp.wartosc > 0;
const POWODY = [
  "firma ma kłopoty z płynnością i tnie wszystkie wydatki marketingowe",
  "nowy właściciel firmy zmienia strategię — „sport już nie jest priorytetem”",
  "zarząd firmy nie chce być kojarzony z drużyną, która przegrywa mecz za meczem",
  "firma przenosi produkcję i zamyka oddział w regionie",
];
const ODCZYT: Partial<Record<SponsorTyp, string>> = { glowny: "sponsor główny", techniczny: "sponsor techniczny", stadionowy: "sponsor stadionu", rekaw: "sponsor na rękawku", plecy: "sponsor na plecach", spodenki: "sponsor na spodenkach", bandy: "reklama na bandach", napoje: "partner napojowy", motoryzacyjny: "partner motoryzacyjny", medyczny: "partner medyczny", finansowy: "partner finansowy", akademia: "partner akademii" };
const opisTypu = (t: SponsorTyp) => ODCZYT[t] ?? "partner klubu";

export const sponsorSieWycofuje: Szablon = {
  id: "sponsorSieWycofuje", kategoria: "sponsor", ikona: "📉", cooldownDni: 120, ciezar: 18,
  waga: (c) => ((c.s.sponsorzy ?? []).some(zwykly) ? 0.45 * (c.seria <= -3 ? 2.2 : 1) * (c.kibice < 35 ? 1.5 : 1) * (c.kasa < 0 ? 1.3 : 1) * (c.okres ? 0.5 : 1) : 0),
  obsada: (c, r) => {
    const sp = r.wazone((c.s.sponsorzy ?? []).filter(zwykly), (x) => (x.typ === "glowny" ? 0.35 : 1) * (x.patron ? 0.3 : 1));
    return sp ? { nazwa: sp.nazwa, powod: c.seria <= -3 ? POWODY[2] : r.wybierz(POWODY.filter((_, i) => i !== 2)) } : null;
  },
  etapy: {
    start: (c, l) => {
      const sp = (c.s.sponsorzy ?? []).find((x) => x.nazwa === l.dane.nazwa); if (!sp) return { koniec: true };
      return {
        decyzja: {
          tytul: `${sp.nazwa} chce zerwać umowę`, etap: "reakcja",
          tekst: `${sp.nazwa} (${opisTypu(sp.typ)}, ${zl(sp.wartosc)} za sezon) zapowiada wcześniejsze rozwiązanie umowy: ${l.dane.powod}. Dyrektor marketingu prosi o spotkanie „w sprawie warunków rozstania”.`,
          opcje: [
            { id: "negocjuj", etykieta: "Spotkanie — walcz o utrzymanie umowy", opis: "Może się udać za niższą kwotę." },
            { id: "zgoda", etykieta: "Rozstanie za porozumieniem stron", opis: "Krótkie odstępne, bez wojny." },
            { id: "kara", etykieta: "Egzekwuj umowę i karę umowną", opis: "Pieniądze albo spór w sądzie." },
          ], domyslna: "zgoda", terminDni: 5,
        },
      };
    },
    reakcja: (c, l, r, o) => {
      const lista = c.s.sponsorzy ?? []; const sp = lista.find((x) => x.nazwa === l.dane.nazwa); if (!sp) return { koniec: true };
      const usun = () => { c.s.sponsorzy = lista.filter((x) => x !== sp); };
      if (o === "negocjuj") {
        if (r.szansa(0.55 + (c.kibice - 50) / 200)) { const stara = sp.wartosc; sp.wartosc = kwota(sp.wartosc * (0.6 + r.f() * 0.2)); return { tekst: `🤝 Udało się: ${sp.nazwa} zostaje, ale obniża kwotę z ${zl(stara)} do ${zl(sp.wartosc)} za sezon.`, koniec: true }; }
        usun(); return { tekst: `🚪 Rozmowy nic nie dały — ${sp.nazwa} odchodzi.${skutki(zarzad(c.s, -2))}`, koniec: true };
      }
      if (o === "zgoda") { usun(); return { tekst: `📄 Rozwiązanie umowy z ${zFirma(sp.nazwa, "narz")} za porozumieniem stron — odstępne ${zl(kwota(sp.wartosc * 0.1))}.${skutki(kasa(c.s, kwota(sp.wartosc * 0.1)))}`, koniec: true }; }
      usun();
      if (r.szansa(0.5)) return { tekst: `⚖️ ${zFirma(sp.nazwa, "mian")} zapłaciła karę umowną (${zl(kwota(sp.wartosc * 0.3))}), żeby nie iść do sądu. Mosty spalone.${skutki(kasa(c.s, kwota(sp.wartosc * 0.3)))}`, koniec: true };
      l.dane.wartosc = sp.wartosc;
      return { tekst: `⚖️ ${sp.nazwa} odmówił zapłaty kary umownej — klub kieruje pozew do sądu gospodarczego.${skutki(kasa(c.s, -kwota(sp.wartosc * 0.04 + 500)))}`, dalej: { etap: "sad", zaDni: r.int(40, 90) } };
    },
    sad: (c, l, r) => {
      const w = Number(l.dane.wartosc);
      return r.szansa(0.6) ? { tekst: `⚖️ Sąd przyznał klubowi rację w sporze z ${zFirma(String(l.dane.nazwa), "narz")}: kara umowna i koszty — ${zl(kwota(w * 0.35))}.${skutki(kasa(c.s, kwota(w * 0.35)))}`, koniec: true } : { tekst: `⚖️ Sąd oddalił pozew przeciwko ${zFirma(String(l.dane.nazwa), "miejsc")} — klub pokrywa koszty procesu.${skutki(kasa(c.s, -kwota(w * 0.05 + 800)), zarzad(c.s, -2))}`, koniec: true };
    },
  },
};

const WOLNE: SponsorTyp[] = ["rekaw", "plecy", "spodenki", "bandy", "napoje", "motoryzacyjny", "medyczny", "finansowy", "akademia"];
const BAZA_SEZON = [700000, 250000, 70000, 25000, 9000, 4500, 2500, 1500, 900];
export const nowySponsor: Szablon = {
  id: "nowySponsor", kategoria: "sponsor", ikona: "🤝", cooldownDni: 100, ciezar: 6,
  waga: (c) => c.k.rezerwaDla ? 0 // drużyna rezerw: umowy zawiera klub macierzysty (rezerwyKlubu/sekcja.ts)
    : (c.seria >= 3 || (c.miejsce > 0 && c.miejsce <= 3 && c.frac > 0.25) || c.kibice > 72 ? 0.9 : 0.12) * (pam(c).nowySponsorSezon === c.s.sezon ? 0.2 : 1),
  obsada: (c, r) => {
    const zajete = new Set((c.s.sponsorzy ?? []).map((x) => x.typ)); const typ = r.wybierz(WOLNE.filter((t) => !zajete.has(t))); if (!typ) return null;
    const f = firma(c.s, c.szczebel, r, c.k.miasto);
    return { nazwa: f.nazwa, branza: f.branza, typ, wartosc: kwota(BAZA_SEZON[Math.min(8, c.poziom - 1)] * (0.5 + r.f() * 0.8) * (0.7 + c.k.renoma * 0.6)) };
  },
  etapy: {
    start: (c, l) => ({
      decyzja: {
        tytul: `${l.dane.nazwa} chce wejść do klubu`, etap: "reakcja",
        tekst: `Po ostatnich wynikach odzywa się ${l.dane.nazwa} (${l.dane.branza}). Proponują umowę do końca sezonu: ${opisTypu(l.dane.typ as SponsorTyp)}, ${zl(Number(l.dane.wartosc))}. Właściciel firmy — wierny kibic od lat — chce tylko, żeby „było widać, że lokalna firma stoi za drużyną”.`,
        opcje: [
          { id: "przyjmij", etykieta: "Przyjmij ofertę" },
          { id: "negocjuj", etykieta: "Negocjuj wyższą kwotę", opis: "Ryzyko, że się wycofają." },
          { id: "odrzuc", etykieta: "Odrzuć" },
        ], domyslna: "przyjmij", terminDni: 6,
      },
      pamiec: { nowySponsorSezon: c.s.sezon },
    }),
    reakcja: (c, l, r, o) => {
      if (o === "odrzuc") return { tekst: `✋ Podziękowałeś ${l.dane.nazwa} — temat zamknięty.`, koniec: true };
      let w = Number(l.dane.wartosc);
      if (o === "negocjuj") { if (r.szansa(0.5)) w = kwota(w * 1.25); else return { tekst: `🙄 Właściciel ${zFirma(String(l.dane.nazwa), "dop")} uznał, że „klub za dużo sobie wyobraża” i wycofał ofertę.`, koniec: true }; }
      (c.s.sponsorzy ??= []).push({ nazwa: String(l.dane.nazwa), wartosc: w, typ: l.dane.typ as SponsorTyp, sezonDo: c.s.sezon, patron: c.szczebel === "amatorski" });
      return { tekst: `✍️ Umowa podpisana: ${l.dane.nazwa} — ${opisTypu(l.dane.typ as SponsorTyp)}, ${zl(w)} za sezon.${skutki(kibice(c.s, 1), zarzad(c.s, 2))}`, koniec: true, moment: { tytul: `Nowy partner: ${l.dane.nazwa}`, waga: 1, ikona: "✍️" } };
    },
  },
};
