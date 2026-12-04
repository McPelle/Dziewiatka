// Płynność przewijania list z portretami (Skład, Transfery, Tabela): na czas przewijania wstrzymujemy kolejkę renderów
// portretów 3D (twarz3d: każdy render to readPixels z GPU, 1 render ≈ kilka–kilkadziesiąt ms na telefonie). Kolejka rusza
// ~220 ms po ostatnim zdarzeniu przewijania. Silnik twarzy NIE jest tu wczytywany na zapas — włączane tylko w karierze, gdzie
// portrety i tak są na każdym ekranie.
import { zaladujTwarz3d } from "../leniwe/twarz3d";
import { WEB } from "./tokeny";

export function wlaczPauzePortretow(): () => void {
  if (!WEB || typeof document === "undefined") return () => undefined;
  let silnik: { wstrzymajPortrety3d: (tak: boolean) => void } | null = null, t: ReturnType<typeof setTimeout> | null = null, wstrzymane = false;
  const wznow = () => { t = null; wstrzymane = false; silnik?.wstrzymajPortrety3d(false); };
  const przewijanie = () => {
    if (!silnik) { zaladujTwarz3d().then((m) => { silnik = m; }, () => undefined); return; }
    if (!wstrzymane) { wstrzymane = true; silnik.wstrzymajPortrety3d(true); }
    if (t) clearTimeout(t); t = setTimeout(wznow, 220);
  };
  document.addEventListener("scroll", przewijanie, { capture: true, passive: true });
  return () => { document.removeEventListener("scroll", przewijanie, { capture: true }); if (t) clearTimeout(t); if (wstrzymane) silnik?.wstrzymajPortrety3d(false); };
}
