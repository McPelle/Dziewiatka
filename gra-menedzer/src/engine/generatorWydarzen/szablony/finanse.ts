// Finanse: zaległe wypłaty (protest drużyny), komornik (wierzyciel — wymyślona firma), zbiórki i apele do samorządu.
import { kasa, kibice, moraleDruzyny, relacja, skutki, zarzad } from "../efekty";
import { pelne } from "../pomoc";
import { firma, kwota, prezes, zl } from "../teksty";
import type { Szablon } from "../typy";

const kap = (t: string) => t[0].toUpperCase() + t.slice(1);
const pam = (s: unknown) => (s as { rezyser?: { pamiec: Record<string, number> } }).rezyser?.pamiec ?? {};

export const zaleglePensje: Szablon = {
  id: "zaleglePensje", kategoria: "finanse", ikona: "💸", cooldownDni: 60, ciezar: 18,
  waga: (c) => (c.kasa < 0 && c.placeTyg > 0 ? 1.6 * (c.kasa < -c.placeTyg * 4 ? 1.6 : 1) : 0),
  obsada: (c) => ({ kap: c.s.kapitan && c.s.zawodnicy[c.s.kapitan]?.klubId === c.k.id ? c.s.kapitan : c.liderzy[0]?.id ?? "" }),
  etapy: {
    start: (c, l) => {
      const kp = c.s.zawodnicy[String(l.dane.kap)];
      const co = c.szczebel === "amatorski" ? "zwrotów za dojazdy i premii meczowych" : c.szczebel === "polzawodowy" ? "pensji za ostatni miesiąc i premii" : "pensji za ostatni miesiąc";
      return {
        decyzja: {
          tytul: "Drużyna pyta o pieniądze", etap: "reakcja",
          tekst: `W szatni coraz głośniej o pieniądzach: zawodnicy nie dostali ${co}. ${kp ? `${pelne(kp)} przychodzi w imieniu drużyny` : "Starszyzna drużyny przychodzi do Ciebie"} — „trenerze, my chcemy grać, ale ludzie mają raty i rodziny”. Na koncie klubu: ${zl(c.kasa)}.`,
          opcje: [
            { id: "plan", etykieta: "Harmonogram spłat razem z prezesem", opis: "Uczciwie, ale bez pieniędzy od ręki." },
            { id: "prezes", etykieta: "Przekonaj prezesa, by dołożył z własnej kieszeni", opis: "Pieniądze teraz — dług wobec prezesa później." },
            { id: "premie", etykieta: "Obetnij premie, żeby wypłacić podstawę", opis: "Kasa się zgodzi, nastroje nie." },
            { id: "nic", etykieta: "„Pieniądze będą, skupmy się na grze”" },
          ], domyslna: "nic", terminDni: 3,
        },
      };
    },
    reakcja: (c, l, r, o) => {
      if (o === "plan") return r.szansa(0.7) ? { tekst: `📅 Harmonogram spłat podpisany przez ${prezes(c.k, c.szczebel, "d")}. Drużyna przyjęła to z rezerwą, ale gra dalej.${skutki(moraleDruzyny(c.s, -2), zarzad(c.s, 1))}`, koniec: true } : { tekst: "📅 Harmonogram spłat… pierwsza rata się spóźniła.", dalej: { etap: "protest", zaDni: r.int(5, 10) } };
      if (o === "prezes") {
        const k = kwota(Math.max(800, c.placeTyg * r.int(2, 4)));
        return { tekst: `💼 ${kap(prezes(c.k, c.szczebel))} pożyczył klubowi ${zl(k)} — zaległości częściowo spłacone. Wróci po swoje, gdy w kasie będzie lepiej.${skutki(kasa(c.s, k), zarzad(c.s, -3), moraleDruzyny(c.s, 3))}`, pamiec: { dlugPrezesa: (pam(c.s).dlugPrezesa ?? 0) + k }, dalej: { etap: "zwrot", zaDni: 30 } };
      }
      if (o === "premie") return { tekst: `✂️ Premie i dodatki obcięte do odwołania — podstawa wypłacona. W szatni nikt się nie uśmiecha.${skutki(kasa(c.s, kwota(c.placeTyg * 0.6)), moraleDruzyny(c.s, -6), ...c.liderzy.slice(0, 2).map((z) => relacja(z, -3)))}`, koniec: true };
      return r.szansa(0.55) ? { tekst: `🤷 „Pieniądze będą” — drużyna słyszała to już nie raz.${skutki(moraleDruzyny(c.s, -4))}`, dalej: { etap: "protest", zaDni: r.int(4, 9) } } : { tekst: "🤷 Drużyna przyjęła wyjaśnienia — na razie.", koniec: true };
    },
    protest: (c, l, r) => {
      if (c.k.kasa >= 0) return { tekst: "💵 Zaległości wyrównane — temat protestu upadł.", koniec: true };
      const t = c.szczebel === "amatorski" ? `🚷 Protest w drużynie: na wtorkowy trening przyszło ${r.int(5, 8)} zawodników — reszta „nie przyjedzie za darmo”.` : `🚷 Protest drużyny: zawodnicy odmówili udziału w treningu do czasu wypłaty zaległości. ${r.szansa(0.5) ? "Sprawą zainteresowały się media." : "Na razie sprawa nie wyszła poza klub."}`;
      return { tekst: t + skutki(moraleDruzyny(c.s, -4), zarzad(c.s, -3), kibice(c.s, -2)), koniec: true, moment: { tytul: "Protest drużyny — zaległe wypłaty", waga: 1, ikona: "🚷" } };
    },
    zwrot: (c) => {
      const d = pam(c.s).dlugPrezesa ?? 0; if (d <= 0) return { koniec: true };
      if (c.k.kasa < d * 2) return { dalej: { etap: "zwrot", zaDni: 14 } };
      return { tekst: `🧾 Klub oddał ${prezes(c.k, c.szczebel, "c")} pożyczkę: ${zl(d)}.${skutki(kasa(c.s, -d), zarzad(c.s, 2))}`, pamiec: { dlugPrezesa: 0 }, koniec: true };
    },
  },
};

const ZA_CO = ["remont szatni", "wymianę oświetlenia", "przewozy na mecze wyjazdowe", "dostawę sprzętu meczowego", "naprawę murawy", "catering na mecze", "ochronę meczów"];
export const komornik: Szablon = {
  id: "komornik", kategoria: "finanse", ikona: "⚖️", cooldownDni: 150, ciezar: 22,
  waga: (c) => (c.poziom >= 3 && c.kasa < -(c.placeTyg * 6 + (c.szczebel === "amatorski" ? 3000 : 25000)) ? 1.4 : 0),
  obsada: (c, r) => { const f = firma(c.s, c.szczebel === "amatorski" ? "polzawodowy" : c.szczebel, r); return { firma: f.nazwa, zaCo: r.wybierz(ZA_CO), dlug: kwota(Math.max(2000, -c.kasa * (0.15 + r.f() * 0.2))) }; },
  etapy: {
    start: (c, l) => ({
      tekst: `⚖️ Komornik zajął rachunek ${c.k.nazwa}. Wierzyciel: ${l.dane.firma} — nieopłacone faktury za ${l.dane.zaCo} (${zl(Number(l.dane.dlug))} z odsetkami).${skutki(zarzad(c.s, -4), kibice(c.s, -2))}`,
      decyzja: {
        tytul: "Komornik na koncie klubu", etap: "reakcja",
        tekst: `Dopóki zajęcie trwa, klub nie zapłaci za nic przelewem. ${kap(prezes(c.k, c.szczebel))} pyta, którą drogą idziecie.`,
        opcje: [
          { id: "ugoda", etykieta: "Ugoda ratalna z wierzycielem", opis: `Pierwsza rata od razu (${zl(kwota(Number(l.dane.dlug) * 0.3))}).` },
          { id: "zbiorka", etykieta: "Zbiórka wśród kibiców", opis: "Zależy od tego, jak bardzo kibice wierzą w klub." },
          { id: "samorzad", etykieta: c.szczebel === "amatorski" ? "Apel do wójta i rady gminy" : "Apel do władz miasta" },
          { id: "nic", etykieta: "Przeczekać — „jakoś to będzie”" },
        ], domyslna: "nic", terminDni: 4,
      },
      moment: { tytul: "Komornik w klubie", opis: `Wierzyciel: ${l.dane.firma}.`, waga: 2, ikona: "⚖️" },
    }),
    reakcja: (c, l, r, o) => {
      const dlug = Number(l.dane.dlug);
      if (o === "ugoda") return { tekst: `🤝 Ugoda z ${l.dane.firma}: rozłożenie długu na raty, zajęcie zdjęte.${skutki(kasa(c.s, -kwota(dlug * 0.3)), zarzad(c.s, 2))}`, koniec: true };
      if (o === "zbiorka") {
        const stawka = c.szczebel === "zawodowy" ? 30 : c.szczebel === "polzawodowy" ? 15 : 8;
        const k = kwota((c.k.pojemnosc ?? 500) * (c.kibice / 100) * stawka * (0.4 + r.f() * 0.5));
        return { tekst: `🫶 Zbiórka „Ratujmy ${c.k.nazwa}”: kibice zebrali ${zl(k)}${k >= dlug ? " — dług spłacony w całości!" : ". Reszta w ratach."}${skutki(kasa(c.s, k - Math.min(k, dlug)), kibice(c.s, 4))}`, koniec: true, moment: { tytul: "Kibice ratują klub", opis: `Zbiórka: ${zl(k)}.`, waga: 2, ikona: "🫶" } };
      }
      if (o === "samorzad") {
        const ok = r.szansa(c.k.wlasciciel === "samorzad" ? 0.7 : c.szczebel === "amatorski" ? 0.5 : 0.3);
        return ok ? { tekst: `🏛 Rada ${c.szczebel === "amatorski" ? "gminy" : "miasta"} przegłosowała dotację celową — ${zl(dlug)} na spłatę wierzyciela.${skutki(zarzad(c.s, 3))}`, koniec: true } : { tekst: `🏛 Władze odmówiły: „Nie będziemy spłacać długów prywatnego podmiotu”.${skutki(zarzad(c.s, -2))}`, dalej: { etap: "licytacja", zaDni: r.int(10, 20) } };
      }
      return { dalej: { etap: "licytacja", zaDni: r.int(8, 16) } };
    },
    licytacja: (c, l) => {
      const dlug = Number(l.dane.dlug);
      c.k.renoma = Math.max(0, c.k.renoma - 0.01);
      return { tekst: `🔨 Komornik ściągnął należność z wpływów klubu (bilety, sponsorzy) — ${zl(dlug)} plus koszty egzekucji. Wierzyciel zapowiada, że więcej z klubem nie współpracuje.${skutki(kasa(c.s, -kwota(dlug * 1.1)), zarzad(c.s, -3))}`, koniec: true };
    },
  },
};
