// Piłka meczowa wg rozgrywek — łatka 1.11.2: dane i reguły w engine/pilkaRozgrywek (katalog piłek 2026/27, przypisanie
// producent → nasza marka, piłki ZPN). Ten moduł to wejście „z meczu”: tożsamość rozgrywek (ta sama co oprawa transmisji i
// stadionu) + gospodarz (producent jego strojów) → piłka. Jedno wywołanie dla sceny 3D, relacji, podglądu i obu karier.
import type { MeczLive } from "./meczNaZywo";
import type { StanGry } from "./types";
import { tozsamoscMeczu } from "./realizmMeczu/oprawaRozgrywek";
import { producentKlubu } from "./generatorReklamStroju/sponsorzyKlubu";
import { PILKI, markaPilki, pilkaRozgrywek, type HerbPilki, type PilkaMeczu, type TozsamoscPilki } from "./pilkaRozgrywek";
import { pilkaEdycji, pilkaZGenami } from "./pilkaRozgrywek/edycje";
import { pilkaZwiazku } from "./pilkaRozgrywek/zwiazki";
import { ZPN } from "./zpn";
import { pilkaUmowyFP } from "./pilkaRozgrywek/edycje";
export { umowaPilki, kluczUmowy } from "./pilkaRozgrywek/umowy";
export { pilkaEdycji, pilkaWpisu } from "./pilkaRozgrywek/edycje";
export { pilkaRozgrywek, barwyNaMecz, idPilkiRozgrywek, PILKI, PILKI_ZPN, decyzjaPilkiZimowej, czyPilkaZimowa, type PilkaMeczu, type DecyzjaPilkiZimowej } from "./pilkaRozgrywek";

type MeczP = Pick<MeczLive, "dom" | "gosc" | "poziom" | "puchar">;

/** Piłka meczu (deterministyczna; bez zależności od trybu gry — menedżer i zawodnik dostają tę samą). */
export function pilkaDlaMeczu(s: StanGry, m: MeczP): PilkaMeczu {
  return pilkaDlaTozsamosci(s, tozsamoscMeczu(s, m), m.dom.klubId);
}

/** Piłka dla gotowej tożsamości rozgrywek (scena 3D liczy ją raz — także mecze świata reprezentacji) i gospodarza. */
export function pilkaDlaTozsamosci(s: StanGry, t: TozsamoscPilki, klubDomId?: string): PilkaMeczu {
  try { const e = pilkaEdycji(s, t); if (e) return e; } catch { /* bez danych edycji — piłka z katalogu */ }
  const kd = klubDomId ? s.kluby[klubDomId] : undefined;
  let producent: string | undefined; try { producent = kd ? producentKlubu(s, kd) : undefined; } catch { producent = undefined; }
  return pilkaZGenami(pilkaRozgrywek(t, { nazwa: kd?.nazwa, producent }), t, s.sezon, klubDomId ?? t.nazwa);
}

/** Piłka ligi klubu (zdjęcie drużyny, sesje): mecz ligowy na własnym stadionie — ta sama reguła co mecz. */
export function pilkaLigiKlubu(s: StanGry, klubId: string): PilkaMeczu {
  const k = s.kluby[klubId];
  return pilkaDlaMeczu(s, { dom: { klubId }, gosc: { klubId }, poziom: k?.poziom ?? 9, puchar: undefined } as unknown as MeczP);
}

/** Piłka meczu hali (rozmiar 4 — Przepisy Gry w Futsal, Przepis 2) albo plaży (rozmiar 5): własna dla każdej ligi i pucharu; liga ZPN — piłka
 *  związku. Znak: liga centralna hali — własne logo, liga ZPN — związek, reszta — PZPN. `klucz` — LigaFP.key (region ligi). */
export function pilkaFP(o: { dysc: "futsal" | "plaza"; poziom: number; nazwa: string; klucz: string; faza?: string; /** rok startu sezonu — umowa na piłki */ sezon?: number }): PilkaMeczu {
  const z = o.dysc === "futsal" && o.poziom >= 4 ? Object.values(ZPN).find((x) => o.klucz.toLowerCase().split(/[:|]/).includes(x.woj)) : undefined, f = o.faza ?? "liga";
  const id = z ? pilkaZwiazku(z.kod, "liga") : /^puchar/.test(f) ? `${o.dysc}:puchar` : f === "superpuchar" && o.dysc === "futsal" ? "futsal:superpuchar" : o.dysc === "plaza" ? (f === "turniejMP" || f === "final" ? "plaza:final" : `plaza:${Math.min(2, Math.max(1, o.poziom))}`) : `futsal:${Math.min(3, Math.max(1, o.poziom))}`;
  const d = PILKI[id], m = markaPilki(d.producent), herby: HerbPilki[] = z ? [{ nazwa: z.mian }] : id === "futsal:1" ? [{ nazwa: "Futsal Ekstraklasa" }, { pzpn: true }] : [{ pzpn: true }];
  const p: PilkaMeczu = { id, nazwa: `${m.nazwa} ${d.model} — oficjalna piłka: ${o.nazwa}`, marka: { id: m.id, nazwa: m.nazwa }, model: d.model, wzor: d.wzor, barwy: d.barwy, zimowa: d.zimowa, zimowaProducenta: false, oficjalna: true, pewnosc: d.pewnosc,
    napis: d.napis, rozmiar: o.dysc === "futsal" ? 4 : 5, herby, baza: d.barwy.baza, pas1: d.barwy.p1, pas2: d.barwy.p2, szwy: d.barwy.linia };
  return pilkaUmowyFP(p, o.sezon ?? 2026, o.nazwa, `${id}|${z?.kod ?? ""}|fp|${o.dysc}:${o.poziom}:${f}|`);
}
