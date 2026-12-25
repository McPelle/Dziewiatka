// 2.1.26: kamizelka GPS zawodników w nowej scenie MeczGrany3D — PODŁĄCZONE z gotowych modułów starej sceny Mecz3D (bez nowego kodu ubioru):
// decyzja engine/generatorUbioru/gps (kamizelkaGps: Ekstraklasa, 1. Liga, puchary UEFA, kadry; część bramkarzy bez), bryła ui/ubior3d
// (kamizelkaGps3d) — przez hak postaci sesji 4 (mecz3d/haki.zarejestrujHakPostaci), ta sama reguła co Mecz3D (l. „1.19 C: GPS w meczu”).
import { zarejestrujHakPostaci } from "../../mecz3d/haki";
import { kamizelkaGps } from "../../../engine/generatorUbioru/gps";
import { kamizelkaGps3d } from "../../ubior3d";
import { KADRA_PL, KADRA_RYWAL } from "../../../engine/spiker/zagranica";

zarejestrujHakPostaci((p, k) => {
  if (k.hala || !p.rig) return; // hala / plaża — bez GPS w meczu (jak Mecz3D: tylko 11 × 11)
  const { s, m } = k, sd = k.sd === 0 ? "dom" : "gosc", kl = s.kluby[m[sd].klubId];
  const kadra = [m.dom.klubId, m.gosc.klubId].some((id) => id === KADRA_PL || id === KADRA_RYWAL);
  const org = /Liga (Mistrzów|Europy|Konferencji)|UEFA/.test(m.puchar?.nazwa ?? "") ? "UEFA" : m.poziom >= 5 ? "ZPN" : "PZPN";
  const kg = kamizelkaGps({ id: k.id, poziom: (kl?.poziom ?? 9) <= 2 || org === "UEFA" || kadra ? 3 : 0, scena: "mecz", bramkarz: k.bramkarz, szczebel: kl?.poziom, kadra, organizator: org });
  if (kg.nosi) kamizelkaGps3d(p.rig, kg, k.lekka);
});
