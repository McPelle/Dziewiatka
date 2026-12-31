// 2.1.26: kamizelka GPS zawodników w nowej scenie MeczGrany3D — PODŁĄCZONE z gotowych modułów starej sceny Mecz3D (bez nowego kodu ubioru):
// decyzja engine/generatorUbioru/gps (kamizelkaGps: Ekstraklasa, 1. Liga, puchary UEFA, kadry; część bramkarzy bez), bryła ui/ubior3d
// (kamizelkaGps3d) — przez hak postaci sesji 4 (mecz3d/haki.zarejestrujHakPostaci), ta sama reguła co Mecz3D (l. „1.19 C: GPS w meczu”).
import { gpsPodKoszulka } from "../gpsPodKoszulka";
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
  // 2.1.26 (klatka z tunelu 25.12): osobna bryła modułu nad koszulką wyglądała z bliska jak guz i zasłaniała nazwisko oraz napis na
  // plecach. W meczu moduł jest pod koszulką: zostaje decyzja (userData.gps), a bryła tylko dla samej kamizelki (bez koszulki na niej).
  // 2.2.0 (G104): pod koszulką — delikatne wybrzuszenie samej tkaniny pod nadrukiem (three/gpsPodKoszulka).
  if (kg.nosi) { p.g.userData.gps = kg; if (kg.widok === "naWierzchu") kamizelkaGps3d(p.rig, kg, k.lekka); else if (!k.lekka) gpsPodKoszulka(p.rig.stroj?.kosz, true); }
});
