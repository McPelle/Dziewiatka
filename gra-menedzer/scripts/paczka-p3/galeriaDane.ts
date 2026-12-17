// Dane galerii P3 — naszywki liczone tym samym generatorem co mecz (naszywkiDlaRozgrywek).
import { naszywkiDlaRozgrywek, type Naszywka, type Rozgrywki } from "../../src/engine/generatorNaszywek";
import { mapaOznaczen, CZESCI_MAPY } from "../../src/engine/generatorNaszywek/mapa";

const sw = { ligi: [], sezon: 2026, kluby: { k: { id: "k", nazwa: "Klub", miasto: "", poziom: 1, zawodnicy: [] } } } as never;
const R = (p: Partial<Rozgrywki>): Rozgrywki => ({ rodzaj: "uefa", nazwa: "Liga Mistrzów — Faza ligowa", poziom: 1, organizator: "UEFA", sezon: 2026, uefa: "LM", fazaUefa: "ligowa", ...p });
export function naszywkaMeczu(): [string, Naszywka][] {
  const out: [string, Naszywka][] = [];
  const sup = naszywkiDlaRozgrywek(sw, R({ fazaUefa: "superpuchar", nazwa: "Superpuchar UEFA" }), "k").naszywki;
  for (const n of sup) out.push([`Superpuchar UEFA (zwycięzca LM): ${n.nazwa}`, n]);
  const supLe = naszywkiDlaRozgrywek(sw, R({ uefa: "LE", fazaUefa: "superpuchar", nazwa: "Superpuchar UEFA" }), "k").naszywki;
  out.push([`Superpuchar UEFA (zwycięzca LE): ${supLe[0].nazwa}`, supLe[0]]);
  const zw = naszywkiDlaRozgrywek(sw, R({}), "k").naszywki.find((n) => n.miejsce === "rekawPrawy")!;
  out.push(["Liga Mistrzów 2026/27 — zwykła odznaka", zw]);
  const deb = naszywkiDlaRozgrywek(sw, R({}), "k", { debiutLM: true }).naszywki.find((n) => n.miejsce === "rekawPrawy")!;
  out.push(["Liga Mistrzów 2026/27 — odznaka debiutanta (DEBUT)", deb]);
  const fin = naszywkiDlaRozgrywek(sw, R({ fazaUefa: "final", nazwa: "Liga Mistrzów — Finał" }), "k", { miastoFinalu: "Madryt", data: new Date(2027, 4, 29), druzynyFinalu: ["LECH", "PSG"] }).naszywki.find((n) => n.miejsce === "piersNadHerbem")!;
  out.push(["Finał LM — opis meczu na piersi (art. 34.01)", fin]);
  const pp = naszywkiDlaRozgrywek(sw, { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski", poziom: 1, organizator: "PZPN", sezon: 2026 }, "k").naszywki.find((n) => n.miejsce === "rekawPrawy")!;
  out.push(["STS Puchar Polski — logo na rękawie", pp]);
  return out;
}
export function mapaOznaczenDlaGalerii(): string {
  const m = mapaOznaczen(); const c: Record<string, number> = {};
  for (const p of m) c[p.czesc] = (c[p.czesc] ?? 0) + 1;
  return Object.entries(CZESCI_MAPY).map(([k, v]) => `${k} — ${v}: ${c[k] ?? 0} pozycji`).join("\n");
}
