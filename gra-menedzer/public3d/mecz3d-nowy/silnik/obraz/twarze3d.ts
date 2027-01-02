// Twarze osób na boisku i przy boisku: kto w tej chwili ma jaki wyraz (silnik/emocje/twarze.ts). Ten sam sposób dla zawodnika, rezerwowego, trenera, sztabu i sędziego, więc nikt nie stoi z kamienną twarzą, gdy pada gol.
import type { Postac } from "../../../../src/ui/three/zawodnik3d";
import { chwilaMeczu, wyrazTwarzy, type OsobaZTwarza } from "../emocje/twarze";
import { poOstatniejScenie } from "./koniecSceny";

const moje = new WeakMap<Postac, string>(), obce = new WeakMap<Postac, number>(), MOCNE = /^(gol|radosc|krzyk|kartka|porazka|rozpacz|frustracja|bol|zlosc)$/;
poOstatniejScenie(() => { chwilaMeczu.zd = []; chwilaMeczu.koniec = -1; chwilaMeczu.t = 0; });
/** Co klatkę dla osoby blisko kamery. Wyraz ustawiony przez scenę (zbliżenie po golu, kartka) zostaje na swoje 5 s. */
export function zyjTwarz(p: Postac, o: OsobaZTwarza, t = chwilaMeczu.t): void {
  if (!p.twarzM || (p.g.userData.lodAkt as number | undefined) === 2) return; const byl = moje.get(p) ?? ""; if (p.emocjaT && p.emocjaT !== byl && MOCNE.test(p.emocjaT)) { const od = obce.get(p); if (od === undefined || od > t) { obce.set(p, t); return; } if (t - od < 5) return; } obce.delete(p);
  const w = wyrazTwarzy(o, t, p.emocjaT === byl ? byl : ""); if (!w) return; moje.set(p, w.klucz); p.emocjaT = w.klucz; p.twarzM.ustawEmocje(w.e, w.czas);
}
