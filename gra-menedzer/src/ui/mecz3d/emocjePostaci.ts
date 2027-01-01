// 2.1.24 [postac] (sesja 5): emocje twarzy w NOWEJ scenie meczu (MeczGrany3D, właściciel: sesja 4) — przez haki sesji 4
// (mecz3d/haki.ts: hak postaci → mapa id → postać, hak zdarzeń → emocja), bez edycji sceny. Zasada gracza: podłączamy gotowe —
// ta sama funkcja co stara scena (zawodnik3d.emocja → twarzModelu.ustawEmocje → przebieg emocji gol / pudło / kontuzja,
// twarzMeczu/przebiegEmocji) i te same reakcje co three/Mecz3D (strzelec „gol”, koledzy „radość”, rywale „porażka”, kontuzja „ból”).
// W powtórce (z.powtorka) reakcji nie ma. Bez rnd() silnika; błąd nie zatrzymuje meczu. Koszt: tylko przy
// zdarzeniu (kilkanaście postaci), nic co klatkę — przebieg i wygaszenie robi twarz.
import { zarejestrujHakPostaci, zarejestrujHakZdarzen, type ZdarzenieHaka } from "./haki";
import { emocja, type Postac } from "../three/zawodnik3d";
import { oddajPoMeczu } from "../mecz2/silnik/obraz/koniecSceny";

interface Uczestnik { p: Postac; sd: 0 | 1; bramkarz: boolean }
const postacieMeczu = new WeakMap<object, Map<string, Uczestnik>>();
const powrot = new WeakMap<Postac, ReturnType<typeof setTimeout>>();

/** Po czasie twarz wraca do neutralnej (emocje bez własnego przebiegu: radość, porażka, skupienie). */
function chwilowa(p: Postac, nazwa: string, czas: number, wrocPo: number): void {
  emocja(p, nazwa, czas);
  const t = powrot.get(p); if (t) clearTimeout(t);
  powrot.set(p, setTimeout(() => { if (p.emocjaT === nazwa) emocja(p, "neutralna", 1.2); }, wrocPo * 1000));
}

/** Reakcja twarzy na zdarzenie meczu — jak w starej scenie (Mecz3D: gol, pudło, kontuzja, kartka, koniec). */
export function emocjaZdarzenia(z: ZdarzenieHaka, uczestnicy: Map<string, Uczestnik>): void {
  const ja = z.id ? uczestnicy.get(z.id) : undefined;
  switch (z.rodzaj) {
    case "gol":
      for (const [id, u] of uczestnicy) {
        if (id === z.id) chwilowa(u.p, "gol", 0.25, 7);
        else chwilowa(u.p, u.sd === z.sd ? "radosc" : "porazka", 0.4, 6);
      }
      break;
    case "strzalObok": if (ja) chwilowa(ja.p, "frustracja", 0.25, 5); break; // pudło strzelca: okrzyk → grymas → wydech → rozczarowanie
    case "obrona": if (ja) chwilowa(ja.p, "skupienie", 0.3, 3); break;
    case "faul": { const of = z.ofiara ? uczestnicy.get(z.ofiara) : undefined; if (of) chwilowa(of.p, "bol", 0.2, 3); break; }
    case "kontuzja": if (ja) chwilowa(ja.p, "bol", 0.2, 10); break;
    case "kartka": if (ja) chwilowa(ja.p, "frustracja", 0.3, 4); break;
    case "koniec": {
      const gd = z.m.gd, gg = z.m.gg; // strona 0 = gospodarze rdzenia (jak sd w haku postaci)
      for (const u of uczestnicy.values()) {
        const moje = u.sd === 0 ? gd : gg, ich = u.sd === 0 ? gg : gd;
        chwilowa(u.p, moje > ich ? "radosc" : moje < ich ? "rozpacz" : "neutralna", 0.6, 12);
      }
      break;
    }
  }
}

let zarejestrowane = false;
/** Rejestracja haków (raz). Wołane przy imporcie modułu. */
export function zarejestrujEmocjePostaci(): void {
  if (zarejestrowane) return; zarejestrowane = true;
  zarejestrujHakPostaci((p, k) => {
    let mapa = postacieMeczu.get(k.m); if (!mapa) { mapa = new Map(); postacieMeczu.set(k.m, mapa); }
    oddajPoMeczu(mapa); mapa.set(k.id, { p, sd: k.sd, bramkarz: k.bramkarz }); // wchodzący z ławki — nowa postać pod tym samym id zastępuje starą
  });
  zarejestrujHakZdarzen((z) => { if (z.powtorka) return; /* powtórka gola — bez drugiej reakcji twarzy (pole S4 cd7a47eac) */ const mapa = postacieMeczu.get(z.m); if (mapa) emocjaZdarzenia(z, mapa); });
}
zarejestrujEmocjePostaci();
