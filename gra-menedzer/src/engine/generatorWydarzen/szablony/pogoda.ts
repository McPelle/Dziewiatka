// Pogoda: akcja odśnieżania przed meczem u siebie (naturalna murawa, prognozowany śnieg/mróz) — realnie wpływa
// na decyzję o rozegraniu meczu (pogoda dnia meczu w sezon.ts czyta s.prognoza.final).
import { prognozaMeczu } from "../../pogoda";
import { ileKolejek } from "../../sezon";
import { kasa, kibice, moraleDruzyny, skutki } from "../efekty";
import { kwota, zl } from "../teksty";
import { odm } from "../../losuj";
import type { Kontekst, Szablon } from "../typy";

const prognozaZima = (c: Kontekst) => {
  if (c.okres || !c.uSiebie || c.dniDoMeczu == null || c.dniDoMeczu < 1 || c.dniDoMeczu > 2) return null;
  if ((c.k.murawa ?? (c.poziom <= 2 ? "podgrzewana" : c.poziom <= 4 ? "naturalna" : "sztuczna")) !== "naturalna") return null;
  const p = prognozaMeczu(c.s, c.k.miasto, c.s.kolejka, ileKolejek(c.s));
  return p.p.kod === "snieg" || p.p.kod === "mroz" ? p : null;
};
export const odsniezanie: Szablon = {
  id: "odsniezanie", kategoria: "pogoda", ikona: "❄️", cooldownDni: 20, ciezar: 6,
  waga: (c) => (prognozaZima(c) ? 4 : 0),
  obsada: (c) => { const p = prognozaZima(c); return p ? { kod: String(p.p.kod), temp: p.temp } : null; },
  etapy: {
    start: (c, l) => ({
      decyzja: {
        tytul: "Śnieg na boisku przed meczem", etap: "reakcja",
        tekst: `Prognoza na mecz u siebie: ${l.dane.kod === "snieg" ? "intensywne opady śniegu" : "silny mróz"} (${l.dane.temp}°C). Na naturalnej murawie zalega ${l.dane.kod === "snieg" ? "warstwa śniegu" : "zmarznięta skorupa"} — sędzia może uznać boisko za niezdatne do gry, a wtedy mecz zostanie przełożony na termin zastępczy w środku tygodnia.`,
        opcje: [
          { id: "akcja", etykieta: "Akcja odśnieżania z kibicami i strażakami", opis: "Łopaty, gorąca herbata, linie malowane na czerwono." },
          { id: "firma", etykieta: "Wynajmij firmę z ciężkim sprzętem" },
          { id: "sedzia", etykieta: "Zostaw decyzję sędziemu", opis: "Jeśli mecz przełożą — zaległy mecz w środę zmęczy drużynę." },
        ], domyslna: "sedzia", terminDni: 1,
      },
    }),
    reakcja: (c, l, r, o) => {
      const x = c.s.prognoza;
      const odsniez = () => { if (x) x.final = { ...x.p, nazwa: `${x.p.nazwa} (boisko odśnieżone)`, frek: Math.max(0.75, x.p.frek), gole: Math.max(0.88, x.p.gole) }; };
      if (o === "akcja") { odsniez(); const k = kwota(c.szczebel === "amatorski" ? r.int(150, 400) : r.int(500, 1500)); return { tekst: `❄️ W piątek po południu ${odm(r.int(25, 90), "osoba", "osoby", "osób")} z łopatami — kibice, juniorzy z rodzicami, druhowie z OSP. Linie pomalowane na czerwono, boisko gotowe do gry.${skutki(kasa(c.s, -k), kibice(c.s, 4), moraleDruzyny(c.s, 2))}`, koniec: true }; }
      if (o === "firma") { odsniez(); const k = kwota(c.szczebel === "amatorski" ? r.int(800, 1600) : r.int(2500, 6000)); return { tekst: `🚜 Firma odśnieżyła boisko ładowarką i dmuchawą — koszt ${zl(k)}. Murawa trochę ucierpiała, ale da się grać.${skutki(kasa(c.s, -k))}`, koniec: true }; }
      return { tekst: "🌨 Decyzja należy do sędziego — rano przed meczem komisja oceni stan boiska.", koniec: true };
    },
  },
};
