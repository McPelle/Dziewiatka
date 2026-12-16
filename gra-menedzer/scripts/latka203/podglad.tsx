// Podgląd do zrzutów łatki 2.0.3 (zrzuty.mjs, esbuild + react-native-web, bez expo export):
//   #kz  — PRAWDZIWY ekran kariery zawodnika w dniu meczu (przycisk „👁 Zagraj mecz” → mecz z oczu zawodnika),
//   #men — PRAWDZIWY mecz na żywo menedżera (rząd „👁 Śledź zawodnika” — ta sama kamera i podświetlenie).
import { createRoot } from "react-dom/client";
import { useReducer } from "react";
import { View } from "react-native";
import { KarieraZawodnika } from "../../src/ui/zawodnik/KarieraZawodnika";
import { MeczNaZywo } from "../../src/ui/MeczNaZywo";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika, mojZawodnik, meczNaZywoDnia } from "../../src/engine/karieraZawodnika";
import { paraMojegoMeczu } from "../../src/engine/meczNaZywo";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { SCIEZKI } from "../../src/data/sciezki";
import { wczytajDaneGry } from "../../src/ui/zapis";
import type { StanGry } from "../../src/engine/types";

// stałe ziarno — ten sam świat na iPhonie i Androidzie (zrzuty porównywalne)
let ziarno = 2031; Math.random = () => { ziarno = (ziarno + 0x6d2b79f5) | 0; let x = Math.imul(ziarno ^ (ziarno >>> 15), 1 | ziarno); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };

declare global { interface Window { __gotowe?: boolean; __koniec?: boolean } }

function swiatKZ(): StanGry {
  const s = swiatDlaKreatora("krakow-i"); const kl = klubyStartowe(s, "amator");
  stworzKariereZawodnika(s, { imie: "Adam", nazwisko: "Kowal", dataUr: `01.03.${s.sezon - 23}`, pozS: "NAP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl[0].klubId } as never);
  for (let d = 0; d < 60; d++) { const md = meczNaZywoDnia(s); if (md && !md.puchar && md.rola === "XI" && mojZawodnik(s).kontuzja <= 0) break; dalejDzienZawodnika(s); }
  return s;
}

function KZ() {
  const [s] = useReducer((x: StanGry) => x, null, swiatKZ);
  const [, odswiez] = useReducer((x: number) => x + 1, 0);
  window.__gotowe = true;
  return <View style={{ height: "100vh" as unknown as number }}><KarieraZawodnika s={s} odswiez={odswiez} onMenu={() => {}} /></View>;
}

function Men() {
  const [s] = useReducer((x: StanGry) => x, null, () => {
    const s = nowaGra("Trener Oczu", SCIEZKI.find((x) => x.id === "krakow-i")!);
    rozpocznijKariere(s, s.ligi[Math.min(3, s.ligi.length - 1)].kluby[0]); s.taktyka.auto = true; return s;
  });
  const para = paraMojegoMeczu(s)!;
  window.__gotowe = true;
  return <View style={{ height: "100vh" as unknown as number }}><MeczNaZywo s={s} para={para} onKoniec={() => { window.__koniec = true; }} onAnuluj={() => {}} /></View>;
}

void wczytajDaneGry().then(() => createRoot(document.getElementById("root")!).render(location.hash === "#men" ? <Men /> : <KZ />));
