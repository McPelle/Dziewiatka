// Zarząd i prezes: ultimatum z rozliczeniem w czasie, ingerencja w skład (protegowany prezesa / sponsora).
import { tabelaLigi } from "../../swiat";
import { odm } from "../../losuj";
import { kasa, morale, moraleDruzyny, skutki, zarzad, kibice } from "../efekty";
import { bier, dop, pelne, zaw } from "../pomoc";
import { kwota, prezes, zl } from "../teksty";
import type { Kontekst, Szablon } from "../typy";

const punkty = (c: Kontekst) => { const l = c.s.ligi.find((x) => x.kluby.includes(c.k.id)); return l ? tabelaLigi(c.s, l).find((w) => w.klubId === c.k.id)?.pkt ?? 0 : 0; };
const kap = (t: string) => t[0].toUpperCase() + t.slice(1);

export const ultimatumZarzadu: Szablon = {
  id: "ultimatumZarzadu", kategoria: "zarzad", ikona: "🏛", cooldownDni: 70, ciezar: 25,
  waga: (c) => (c.okres || c.frac < 0.2 || c.frac > 0.88 || c.zarzad >= 38 ? 0 : (c.seria <= -2 || c.rozczarowanie >= 3 ? 2.2 : 0.4) * (c.zarzad < 25 ? 1.8 : 1)),
  obsada: (c) => (((c.s as unknown as { rezyser?: { pamiec: Record<string, number> } }).rezyser?.pamiec[`ultimatum:${c.s.sezon}`] ?? 0) >= 1 ? null : { pkt0: punkty(c), k0: c.s.kolejka }),
  etapy: {
    start: (c, l) => {
      const cel = c.szczebel === "amatorski" ? 6 : 5;
      l.dane.cel = cel;
      return {
        decyzja: {
          tytul: `${kap(prezes(c.k, c.szczebel))} wzywa na rozmowę`, etap: "reakcja",
          tekst: `${kap(prezes(c.k, c.szczebel))} nie owija w bawełnę: ${c.miejsce}. miejsce${c.seria < 0 ? ` i ${-c.seria} ${-c.seria === 1 ? "porażka" : -c.seria < 5 ? "porażki" : "porażek"} z rzędu` : ""} to nie jest to, na co się umawialiście. „${c.szczebel === "amatorski" ? "Ludzie we wsi pytają mnie w sklepie, co się dzieje z drużyną." : c.szczebel === "polzawodowy" ? "Sponsorzy dzwonią, radni pytają. Potrzebuję odpowiedzi." : "Rada nadzorcza oczekuje reakcji. Ja też."}” Czego oczekujesz od zarządu i co obiecujesz?`,
          opcje: [
            { id: "obietnica", etykieta: `Obiecaj ${cel} pkt w 3 kolejnych meczach`, opis: "Dotrzymasz — zyskasz dużo. Nie dotrzymasz — będzie gorąco." },
            { id: "wzmocnienia", etykieta: "Poproś o pieniądze na wzmocnienia", opis: "Prezes może dołożyć, ale zapamięta." },
            { id: "plan", etykieta: "Przedstaw plan i poproś o czas" },
            { id: "blef", etykieta: "Postaw sprawę jasno: „Jak nie ufacie — rozwiążmy umowę”" },
          ], domyslna: "plan", terminDni: 3,
        },
        pamiec: { [`ultimatum:${c.s.sezon}`]: 1 },
        moment: { tytul: "Ultimatum zarządu", opis: `${c.miejsce}. miejsce, zaufanie zarządu ${Math.round(c.zarzad)}%.`, waga: 2, ikona: "🏛" },
      };
    },
    reakcja: (c, l, r, o) => {
      l.dane.pkt0 = punkty(c); l.dane.k0 = c.s.kolejka;
      if (o === "obietnica") return { tekst: `🤝 Słowo padło: ${odm(Number(l.dane.cel), "punkt", "punkty", "punktów")} w trzech meczach. Zarząd zapisał to w protokole.${skutki(zarzad(c.s, 3))}`, dalej: { etap: "rozliczenie", zaDni: 14 } };
      if (o === "wzmocnienia") {
        if (r.szansa(c.zarzad > 20 ? 0.6 : 0.35)) {
          const k = kwota(Math.max(1500, c.placeTyg * r.int(3, 6)));
          l.dane.cel = Number(l.dane.cel) - 1;
          return { tekst: `💼 ${kap(prezes(c.k, c.szczebel))} wyłożył ${zl(k)} na wzmocnienia — „ale za miesiąc rozmawiamy o wynikach”.${skutki(kasa(c.s, k), zarzad(c.s, -3))}`, dalej: { etap: "rozliczenie", zaDni: 14 } };
        }
        return { tekst: `🚪 „Pieniędzy nie ma, są wymówki” — zarząd odmówił.${skutki(zarzad(c.s, -4))}`, dalej: { etap: "rozliczenie", zaDni: 14 } };
      }
      if (o === "blef") {
        if (r.szansa(0.7)) return { tekst: `😮 Zapadła cisza, potem ${prezes(c.k, c.szczebel)} machnął ręką: „Nikt tu pana nie zwalnia. Ale chcę widzieć zmianę.”${skutki(zarzad(c.s, 5))}`, koniec: true };
        return { tekst: `🧊 „Proszę nas nie szantażować” — zarząd przyjął to bardzo chłodno. Masz dwa, trzy mecze.${skutki(zarzad(c.s, -6))}`, dalej: { etap: "rozliczenie", zaDni: 14 } };
      }
      return r.szansa(0.55) ? { tekst: `📋 Plan został przyjęty — zarząd daje Ci czas, ale będzie patrzył na ręce.${skutki(zarzad(c.s, 2))}`, koniec: true } : { tekst: `📋 Zarząd wysłuchał planu bez entuzjazmu: „Plany mieliśmy też rok temu”.${skutki(zarzad(c.s, -2))}`, dalej: { etap: "rozliczenie", zaDni: 14 } };
    },
    rozliczenie: (c, l, r) => {
      if (c.s.kolejka < Number(l.dane.k0) + 3) return { dalej: { etap: "rozliczenie", zaDni: 2 } };
      const zdobyte = punkty(c) - Number(l.dane.pkt0); const cel = Number(l.dane.cel);
      if (zdobyte >= cel) return { tekst: `✅ Rozliczenie z zarządem: ${zdobyte} pkt w trzech meczach (cel: ${cel}). ${kap(prezes(c.k, c.szczebel))} publicznie wyraża zaufanie.${skutki(zarzad(c.s, 10), kibice(c.s, 2))}`, koniec: true, moment: { tytul: "Ultimatum wytrzymane", opis: `${zdobyte} pkt w 3 meczach.`, waga: 2, ikona: "✅" } };
      return { tekst: `⚠️ Rozliczenie z zarządem: tylko ${zdobyte} pkt w trzech meczach (cel: ${cel}). „To ostatnie ostrzeżenie” — ${r.wybierz(["mówi prezes", "pada na posiedzeniu zarządu", "słyszysz w gabinecie"])}.${skutki(zarzad(c.s, -12))}`, koniec: true };
    },
  },
};

export const protegowanyPrezesa: Szablon = {
  id: "protegowanyPrezesa", kategoria: "zarzad", ikona: "🎩", cooldownDni: 110, ciezar: 12,
  waga: (c) => (c.okres ? 0.4 : 1) * (c.szczebel === "amatorski" ? 1 : c.szczebel === "polzawodowy" ? 0.7 : 0.4),
  obsada: (c, r) => {
    const sr = c.kadra.reduce((a, z) => a + z.umiej, 0) / Math.max(1, c.kadra.length);
    const kand = c.kadra.filter((z) => z.kontuzja === 0 && z.mecze <= 2 && z.umiej < sr && !c.s.taktyka.sklad.includes(z.id));
    const z = r.wybierz(kand.length ? kand : [undefined as never]); if (!z) return null;
    const kim = c.szczebel === "zawodowy" ? (z.kontraktOd === c.s.sezon ? "nowy nabytek, którego właściciel osobiście „wybrał na nagraniach”" : "zawodnik, w którego klub zainwestował") : z.wiek <= 21 ? r.wybierz(["syn głównego sponsora", "bratanek członka zarządu", "syn radnego, który załatwił klubowi nowe bramki"]) : r.wybierz(["szwagier wiceprezesa", "kolega prezesa z pracy", "syn właściciela firmy, która dowozi drużynę na mecze"]);
    return { z1: z.id, kim, mecze0: z.mecze };
  },
  etapy: {
    start: (c, l) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      return {
        decyzja: {
          tytul: `${kap(prezes(c.k, c.szczebel))} ma „prośbę” w sprawie składu`, etap: "reakcja",
          tekst: `${kap(prezes(c.k, c.szczebel))} wpada po treningu „na słówko”. Chodzi o ${bier(z)}. To ${l.dane.kim}. „Niech chłopak w końcu pogra, przecież nie jest gorszy od innych.” Wszyscy w szatni wiedzą, o co chodzi.`,
          opcje: [
            { id: "zgoda", etykieta: "Zgoda — zagra w najbliższym meczu" },
            { id: "kompromis", etykieta: "Wpuszczę go na końcówkę, jeśli wynik pozwoli" },
            { id: "odmowa", etykieta: "Odmów — skład ustala trener" },
          ], domyslna: "kompromis", terminDni: 3,
        },
      };
    },
    reakcja: (c, l, r, o) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      l.dane.obietnica = o ?? "kompromis"; l.dane.mecze0 = z.mecze;
      if (o === "odmowa") return { tekst: `🧱 Odmówiłeś. Działacz wyszedł bez słowa, za to szatnia doceniła, że skład ustala trener.${skutki(zarzad(c.s, -6), moraleDruzyny(c.s, 2, [z.id]), morale(z, -4))}`, koniec: true };
      return { tekst: o === "zgoda" ? `🤝 Obiecałeś, że ${pelne(z)} zagra w najbliższym meczu. Na górze zadowolenie, część szatni kręci nosem.${skutki(zarzad(c.s, 4), moraleDruzyny(c.s, -2, [z.id]), morale(z, 6))}` : `🤝 Kompromis: ${pelne(z)} dostanie szansę, „jeśli wynik pozwoli”. Zarząd przyjął to bez entuzjazmu.${skutki(zarzad(c.s, 1))}`, dalej: { etap: "sprawdzenie", zaDni: 7 } };
    },
    sprawdzenie: (c, l) => {
      const z = zaw(c, l); if (!z) return { koniec: true };
      const zagral = z.mecze > Number(l.dane.mecze0);
      if (zagral) return { tekst: `🎩 ${pelne(z)} zagrał — po meczu słyszysz z loży: „Widzi pan? Da się.”${skutki(zarzad(c.s, l.dane.obietnica === "zgoda" ? 3 : 4))}`, koniec: true };
      return { tekst: `🎩 ${pelne(z)} nie podniósł się z ławki. Na górze ${l.dane.obietnica === "zgoda" ? "czuje się oszukany — „umawialiśmy się inaczej”" : "zauważył, ale nic nie powiedział. Na razie"}.${skutki(zarzad(c.s, l.dane.obietnica === "zgoda" ? -7 : -2))}`, koniec: true };
    },
  },
};
