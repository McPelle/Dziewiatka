// Tłum reaguje na akcję (pkt 45, sesja 7) — nowa scena meczu: emocje trybun ze zdarzeń szyny 3D (zdarzenia3d), jak w starej
// scenie (Mecz3D: emD/emG, „och”, gwizdy, doping), a nie stała wartość. Wynik idzie do stad.aktualizuj(czas, emocje, reakcje) —
// ruch liczy shader kibiców (wstawanie z progiem każdego kibica, skoki po golu, fala, szaliki w górę przy dopingu).
//  • gol: kibice strzelców skaczą (1 → gaśnie w ~12 s), drugi sektor milknie;
//  • strzał pod bramką / obrona / słupek: „och” — trybuna podrywa się na chwilę;
//  • faul na gospodarzu: gwizdy;
//  • groźna akcja (podanie/strzał w ostatnich 30 m): emocje strony atakującej rosną (siadają, gdy akcja się rozmyje);
//  • doping: fala co ~45 s (młyn), po golu do końca okresu mocniej. Deterministyczne (czas sceny), bez Math.random.
import { sluchajZdarzen3D, type Zdarzenie3D } from "./zdarzenia3d";
import type { ReakcjeTrybun } from "./stadion3d";

export interface ReakcjeTlumu { emocje: number; rk: ReakcjeTrybun }

/** 2.2.0: napięcie sektora z zadymy, incydentu i rac (otoczenieNowejSceny) — jak Mecz3D (emD / emG); ważne do następnej klatki. */
const sektory = { dom: 0, gosc: 0 };
export const napiecieSektora = (sd: "dom" | "gosc", w: number): void => { sektory[sd] = Math.max(sektory[sd], w); };

export function reakcjeTrybun(o: { dlugosc?: number } = {}): { klatka: (czas: number) => ReakcjeTlumu; zdarzenie: (z: Zdarzenie3D) => void; odlacz: () => void } {
  const X_GROZNE = (o.dlugosc ?? 105) / 2 - 30;
  let emD = 0.15, emG = 0.15, och = 0, gwizdy = 0, golD = 0, golG = 0, napD = 0, napG = 0, ost = -1; const wynik = [0, 0], /** SW1: bramka na remis albo prowadzenie — szał, przy 4:0 spokojniej (MODEL) */ waga: [number, number] = [0.8, 0.8];
  const zdarzenie = (z: Zdarzenie3D) => {
    if (z.typ === "gol") { const s = z.strona === "dom" ? 0 : 1; wynik[s]++; const r = wynik[s] - wynik[1 - s]; waga[s] = r === 0 || r === 1 ? 0.9 : r === 2 ? 0.6 : 0.4; if (z.strona === "dom") { emD = 1; golD = 1; emG = Math.min(emG, 0.05); } else { emG = 1; golG = 1; emD = Math.min(emD, 0.05); } och = 0; }
    else if (z.typ === "odcinek") {
      if (z.zd === "obrona") { och = Math.max(och, 1); if (z.strona === "dom") emG = Math.max(emG, 0.6); else emD = Math.max(emD, 0.6); }
      else if (z.zd === "slupek") { och = Math.max(och, 1.2); emD = Math.max(emD, 0.7); emG = Math.max(emG, 0.7); }
      else if (z.zd === "strzal") och = Math.max(och, 0.9);
      else if (z.zd === "faul" && z.strona === "dom") gwizdy = Math.max(gwizdy, 2);
    } else if (z.typ === "kopniecie" && Math.abs(z.x) > X_GROZNE) {
      const w = z.rodzaj === "strzal" ? 0.75 : 0.45;
      if (z.strona === "dom") napD = Math.max(napD, w); else if (z.strona === "gosc") napG = Math.max(napG, w);
    } else if (z.typ === "okazja") { if (z.strona === "dom") napD = Math.max(napD, 0.7); else napG = Math.max(napG, 0.7); }
  };
  const odlacz = sluchajZdarzen3D(zdarzenie);
  return {
    zdarzenie, odlacz,
    klatka: (czas) => {
      const dt = ost < 0 ? 0 : Math.min(0.2, Math.max(0, czas - ost)); ost = czas;
      // gasnięcie: gol ~12 s, „och” ~1,5 s, gwizdy ~2 s, napięcie akcji ~4 s; spoczynek 0,15 (siedzą, rozmawiają)
      golD = Math.max(0, golD - dt / 12); golG = Math.max(0, golG - dt / 12);
      och = Math.max(0, och - dt / 1.5); gwizdy = Math.max(0, gwizdy - dt / 2); napD = Math.max(0, napD - dt / 4); napG = Math.max(0, napG - dt / 4);
      const celD = Math.max(0.15, golD, napD, sektory.dom), celG = Math.max(0.15, golG, napG, sektory.gosc); sektory.dom = sektory.gosc = 0;
      const k = 1 - Math.exp(-dt * (emD > celD ? 0.9 : 3)); emD += (celD - emD) * k; emG += (celG - emG) * (1 - Math.exp(-dt * (emG > celG ? 0.9 : 3)));
      const fala = Math.max(0, Math.sin((czas / 45) * Math.PI * 2)); // doping młyna: co ~45 s narasta i opada
      const doping = Math.min(1, 0.25 + 0.45 * fala + 0.5 * golD), dopingG = Math.min(1, 0.3 + 0.35 * Math.max(0, Math.sin((czas / 38) * Math.PI * 2 + 1.3)) + 0.5 * golG);
      return { emocje: emD, rk: { emG, doping, dopingG, takt: 2.1, och: Math.min(1, och), gwizdy: Math.min(1, gwizdy), waga } };
    },
  };
}
