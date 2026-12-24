// Most: zdarzenia silnika 3D → dźwięk meczu (łatka 1.8). Każdy dźwięk boiska gra w chwili, gdy to widać: kopnięcie
// w klatce kontaktu stopy z piłką i z jej MIEJSCA (x, z — PannerNode liczy głośność i kierunek z odległości od kamery),
// słupek / poprzeczka / siatka / odbicie od murawy z kontaktu fizyki wolnej piłki (siła z prędkości uderzenia), a reakcje
// trybun (okazja, pudło, parada, słupek, gol, faul, karny, kartki, zmiany, przerwa, koniec) ze scenariuszy przestrzen/reakcje
// — gospodarze, klatka gości, cisza przed karnym. Relacja minutowa (relacja.ts) nie dubluje wtedy tych reakcji.
// Wspólne dla kariery menedżera i zawodnika: zależy tylko od szyny zdarzeń 3D.
import { sluchajZdarzen3D, type Zdarzenie3D } from "../three/zdarzenia3d";
import { dzwiekMeczu } from "./dzwiekMeczu";
import type { RodzajKopniecia } from "./efekty";

const RODZAJ: Record<string, RodzajKopniecia> = { strzal: "strzal", podanie: "podanie", dlugie: "wybicie", prowadzenie: "przyjecie", glowka: "glowka", wybicie: "wybicie" };
const zakres = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Podłącza dźwięk do szyny zdarzeń 3D; zwraca odpięcie. `derby` — mocniejsze reakcje. */
export function podlaczDzwiek3D(o: { derby?: boolean; /** gwizdki sędziego gra scena (MeczGrany3D: gwizdek rdzenia) — tu bez gwizdków ze scenariuszy reakcji */ bezGwizdka?: boolean } = {}): () => void {
  let wynik = 0, min = 0, ostMurawa = -1e9;
  const ak = (r: Parameters<typeof dzwiekMeczu.akcja>[0], nasi: boolean) => dzwiekMeczu.akcja(r, { nasi, wynik, min, derby: !!o.derby }, o.bezGwizdka);
  // gwizdki sędziego: w nowej scenie gra je sama scena (gwizdek rdzenia) — most nie gwiżdże drugi raz
  const gw = (rodzaj: string) => { if (!o.bezGwizdka) dzwiekMeczu.zdarzenie("gwizdek", { rodzaj } as never); };
  const ostOdc = new Map<string, number>();
  const pilka = (x: number, z: number) => dzwiekMeczu.ustawPilke(zakres(x / 52.5, -1, 1), zakres(z / 34, -1, 1));
  const f = (e: Zdarzenie3D, t: number) => {
    if (!dzwiekMeczu.aktywny) return;
    switch (e.typ) {
      case "minuta":
        wynik = e.gd - e.gg; min = e.min; dzwiekMeczu.ustawMinute(e.min);
        if (e.wazne === "przerwa") ak("przerwa", true); else if (e.wazne === "koniec") ak("koniec", true);
        return;
      case "kopniecie":
        pilka(e.x, e.z);
        dzwiekMeczu.zdarzenie("kopniecie", { rodzaj: RODZAJ[e.rodzaj] ?? "podanie", sila: zakres(e.sila, 0.15, 1.3), x: zakres(e.x / 52.5, -1, 1) });
        return;
      case "kontakt": {
        pilka(e.x, e.z);
        const sila = zakres(e.v / 24, 0.15, 1.2);
        if (e.powierzchnia === "murawa") { if (e.v < 5 || t - ostMurawa < 250) return; ostMurawa = t; } // tylko wyraźne odbicia, bez „terkotu” toczenia
        dzwiekMeczu.zdarzenie("odbicie", { powierzchnia: e.powierzchnia, sila, x: zakres(e.x / 52.5, -1, 1) });
        return;
      }
      case "okazja": ak("okazja", e.strona === "dom"); return;
      case "odcinek": {
        const nasi = e.strona === "dom";
        // to samo zdarzenie odcinka (strzał obok, faul, róg…) nadane dwa razy w ułamku sekundy — reakcja raz (test w przeglądarce 24.12)
        { const kl = `${e.zd}|${e.strona ?? ""}`, tt = Date.now(); if (tt - (ostOdc.get(kl) ?? -1e9) < 1500) return; ostOdc.set(kl, tt); }
        switch (e.zd) {
          case "strzal": ak("strzalObok", nasi); return;
          case "obrona": pilka(e.x, e.z); dzwiekMeczu.zdarzenie("odbicie", { powierzchnia: "rekawice", sila: 0.9, x: zakres(e.x / 52.5, -1, 1) }); ak("obrona", nasi); return;
          case "slupek": ak("slupek", nasi); return;
          case "faul": ak("faul", nasi); return; // nasi = sfaulowany gospodarz → gwizdy na rywala
          case "rozny": ak("rozny", nasi); return;
          case "karny": ak("karny", nasi); setTimeout(() => ak("karnyStrzal", nasi), 2200); return;
          case "wolny": case "spalony": gw("krotki"); return;
        }
        return;
      }
      case "gol": wynik = e.gd - e.gg; ak(e.karny ? "karnyGol" : "gol", e.strona === "dom"); gw("krotki"); return;
      case "kartka": if (!e.sztab) ak(e.kolor === "czerwona" ? "czerwona" : "zolta", e.strona === "dom"); else gw("przewinienie"); return;
      case "zmiana": ak(e.kontuzja ? "kontuzja" : "zmiana", e.strona === "dom"); return;
      case "gwizdek": if (e.rodzaj === "start") gw("dlugi"); return;
    }
  };
  return sluchajZdarzen3D(f);
}
