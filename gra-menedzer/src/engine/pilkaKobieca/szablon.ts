// Decyzja zarządu: sekcja kobieca (reżyser wydarzeń — karta „Do decyzji”). Raz na kilka sezonów, gdy klubu nie ma sekcji.
import type { Szablon } from "../generatorWydarzen/typy";
import type { StanGry } from "../types";
import { skutki, zarzad, kibice } from "../generatorWydarzen/efekty";
import { zl } from "../generatorWydarzen/teksty";
import { KOSZT_SEZONU, nazwaLigiKobiet, stanKobiecy, zalozSekcje } from "./index";
// wpłata/wydatek klubu — do czasu wejścia księgi finansów (ksiegaFinansow/ksiega.wplac, ta sama sygnatura)
const wplac = (s: StanGry, klubId: string, kwota: number, _kat: string): void => { const k = s.kluby[klubId]; if (k && kwota && Number.isFinite(kwota)) k.kasa += kwota; };

export const sekcjaKobieca: Szablon = {
  id: "sekcjaKobieca", kategoria: "zarzad", ikona: "👩", cooldownDni: 400, ciezar: 6,
  waga: (c) => (stanKobiecy(c.s).sekcja ? 0 : (c.okres ? 1.2 : 0.25) * ((stanKobiecy(c.s).dziewczeta?.ile ?? 0) >= 6 ? 1.6 : 1) * (c.poziom <= 2 ? 1.5 : 1)),
  obsada: (c, r) => ({ kto: r.wybierz(["grupa rodziców dziewcząt z akademii", "nauczycielka WF z miejscowej szkoły", "wiceprezes ds. młodzieży", "radna z komisji sportu"]), dot: Math.round((c.poziom <= 4 ? r.int(10, 30) : r.int(5, 15)) * 1000) }),
  etapy: {
    start: (c, l) => {
      const koszt = KOSZT_SEZONU[3];
      return {
        decyzja: {
          tytul: "Sekcja kobieca w klubie?", etap: "decyzja",
          tekst: `Na posiedzeniu zarządu ${l.dane.kto} przedstawia projekt: drużyna kobieca w ${nazwaLigiKobiet(c.s, 4)} i grupy dziewcząt w akademii. Koszt ok. ${zl(koszt)} na sezon (stroje, sędziowie, wyjazdy, trenerka), na start dotacja z programów dla klubów i od samorządu ok. ${zl(Number(l.dane.dot))}. Kobieca piłka w Polsce rośnie — reprezentacja grała już na wielkim turnieju, a coraz więcej dziewcząt trenuje w akademiach.`,
          opcje: [
            { id: "tak", etykieta: "Zakładamy sekcję kobiecą", opis: "Koszt co tydzień, dotacja na start, wizerunek i zainteresowanie mediów." },
            { id: "dziewczeta", etykieta: "Na razie tylko grupy dziewcząt w akademii", opis: "Taniej. Do sekcji wrócimy za rok lub dwa." },
            { id: "nie", etykieta: "Nie teraz", opis: "Pieniądze potrzebne gdzie indziej." },
          ], domyslna: "dziewczeta", terminDni: 5,
        },
      };
    },
    decyzja: (c, l, r, o) => {
      if (o === "tak") {
        zalozSekcje(c.s); wplac(c.s, c.s.mojKlub, Number(l.dane.dot), "dotacje");
        return { tekst: `👩 Klub zakłada sekcję kobiecą — start w ${nazwaLigiKobiet(c.s, 4)}. Na pierwsze treningi przyszło ${r.int(14, 26)} zawodniczek, a dotacja ${zl(Number(l.dane.dot))} wpłynęła na konto.${skutki(zarzad(c.s, 2), kibice(c.s, 3))}`, moment: { tytul: "Powstała sekcja kobieca", waga: 2, ikona: "👩" }, koniec: true };
      }
      if (o === "dziewczeta") return { tekst: `👧 Akademia otwiera grupy dziewcząt (żaczki, orliczki, młodziczki). Sekcja seniorek — może za rok.${skutki(kibice(c.s, 1))}`, koniec: true };
      return { tekst: `📋 Zarząd odkłada sekcję kobiecą. Rodzice dziewcząt z akademii nie kryją rozczarowania.${skutki(kibice(c.s, -1))}`, koniec: true };
    },
  },
};
