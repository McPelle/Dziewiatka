// Strona meczu 3D: nasz ekran meczu (MeczNaZywo — przedmecz, scena, oprawa TV, zmiany, przerwa, statystyki) z nowym silnikiem.
// #para=Lech Poznań|Cracovia&minuty=3&poziom=1&gram=1 — mecz od razu (testy).
import { createRoot } from "react-dom/client";
import "../../../src/ui/mecz3d/ubiorPostaci";
import "../../../src/ui/mecz3d/emocjePostaci";
import "../../../src/ui/three/otoczenieNowejSceny";
import { nowaGra } from "../../../src/engine/swiat";
import { autoSklad } from "../../../src/engine/mecz";
import { MeczNaZywo } from "../../../src/ui/MeczNaZywo";
import { wczytajDaneGry } from "../../../src/ui/zapis";
import type { StanGry } from "../../../src/engine/types";
import { ustawieniaGry } from "../podlaczenie/most2";

const q = new URLSearchParams(location.hash.slice(1));
async function start() {
  await wczytajDaneGry().catch(() => undefined);
  const s = nowaGra("Mecz 3D") as StanGry, klub = (n: string) => Object.values(s.kluby).find((k) => k.nazwa === n)?.id;
  const [a, b] = (q.get("para") ?? "Lech Poznań|Cracovia").split("|"), dom = klub(a) ?? s.ligi[0].kluby[0], gosc = klub(b) ?? s.ligi[0].kluby.find((k) => k !== dom)!;
  ustawieniaGry.minuty = Number(q.get("minuty") ?? 3); ustawieniaGry.poziom = Number(q.get("poziom") ?? 1); if (q.get("stary") === "1") ustawieniaGry.nowySilnik = false;
  s.mojKlub = dom; if (!s.taktyka.sklad?.length) s.taktyka.sklad = autoSklad(s, dom, s.taktyka.formacja);
  (window as unknown as { __gra: unknown }).__gra = { s, para: [dom, gosc] };
  createRoot(document.getElementById("root")!).render(<div style={{ position: "absolute", inset: 0 }}><MeczNaZywo s={s} para={[dom, gosc]} onKoniec={() => undefined} onAnuluj={() => undefined} /></div>);
}
void start();
