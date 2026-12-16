// Zwolnienie zawodnika przez klub na zgrupowanie (łatka 2.0.4) — JEDNA reguła dla obu trybów.
// • Okno FIFA albo turniej finałowy (zg.obowiazkowe) i kadra A: klub MUSI zwolnić zawodnika (zał. 1 RSTP FIFA) — bez wyjątków.
// • Kadry młodzieżowe poza oknem FIFA: klub może zatrzymać zawodnika, gdy w terminie zgrupowania gra mecze o punkty.
//   W grze decyduje: klub AI (każdy klub w karierze zawodnika, także klub gracza-piłkarza) — regułą niżej; klub menedżera — gracz
//   (domyślnie zwalnia; „zatrzymajWKlubie” przed startem zgrupowania). Do weryfikacji: uchwała PZPN o obowiązku zwalniania
//   zawodników polskich klubów na zgrupowania kadr młodzieżowych poza oknem (gra przyjmuje, że klub może o to wnioskować, a PZPN
//   godzi się, gdy zawodnik gra regularnie w meczach o punkty) — patrz rozglos/README.md.
import type { StanGry, Zawodnik } from "../types";
import { losStaly, zIso } from "./rozgrywki";
import type { StanReprezentacji, ZgrupowanieR } from "./typy";
import { KADRY } from "./dane";

export const POWOD_ODMOWY_KLUBU = "klub nie zwolnił zawodnika (termin poza oknem FIFA, mecze o punkty)";

/** Czy klub w ogóle może zatrzymać zawodnika (kadra młodzieżowa poza oknem FIFA i poza turniejem finałowym). */
export const klubMozeZatrzymac = (zg: Pick<ZgrupowanieR, "obowiazkowe" | "kat">) => !zg.obowiazkowe && zg.kat !== "A";

/** Czy w terminie zgrupowania klub gra o punkty (weekend w trakcie rundy: sierpień–listopad, marzec–czerwiec). */
export function kolizjaZLiga(zg: Pick<ZgrupowanieR, "od" | "do">): boolean {
  const a = zIso(zg.od), b = zIso(zg.do);
  for (const d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) {
    const m = d.getMonth(), dz = d.getDay();
    const runda = (m >= 7 && m <= 10) || (m >= 2 && m <= 5) || (m === 6 && d.getDate() >= 25);
    if (runda && (dz === 6 || dz === 0)) return true;
  }
  return false;
}

/** Kto decyduje o zwolnieniu: klub AI (true) czy gracz-menedżer (false — zawodnik jego klubu w karierze menedżera). */
export const decydujeKlubAI = (s: StanGry, z: Pick<Zawodnik, "klubId">) => !!s.karieraZawodnika || z.klubId !== s.mojKlub;

/** Regularność gry w klubie (wspólna dla decyzji AI i podpowiedzi dla menedżera). */
export function graRegularnie(s: StanGry, z: Zawodnik): "senior" | "junior" | null {
  const k = z.klubId ? s.kluby[z.klubId] : undefined; if (!k) return null;
  if (k.zawodnicy.includes(z.id)) return (z.mecze ?? 0) >= 3 ? "senior" : null;
  if (k.juniorzy?.includes(z.id)) return (z.jun?.m ?? 0) >= 3 ? "junior" : null;
  return null;
}

/** Decyzja klubu AI (deterministyczna z ziarna kariery): powód odmowy albo null (zwalnia). */
export function decyzjaKlubuAI(s: StanGry, zg: ZgrupowanieR, z: Zawodnik): string | null {
  if (!klubMozeZatrzymac(zg) || !kolizjaZLiga(zg)) return null;
  const gra = graRegularnie(s, z); if (!gra) return null;
  const k = s.kluby[z.klubId!];
  // klub wyższej ligi częściej broni składu; akademia rzadko zatrzymuje juniora (liga juniorów ma przerwy na kadry)
  const p = gra === "junior" ? 0.1 : k.poziom <= 2 ? 0.38 : k.poziom <= 4 ? 0.3 : 0.2;
  return losStaly(s, `zwolnienie|${zg.id}|${z.id}`).szansa(p) ? POWOD_ODMOWY_KLUBU : null;
}

/** Po ogłoszeniu powołań (studio.powolaj): kluby AI decydują o zwolnieniu zawodników z polskich klubów świata gry. */
export function decyzjeKlubowPoPowolaniu(s: StanGry, st: StanReprezentacji, zg: ZgrupowanieR): void {
  if (!klubMozeZatrzymac(zg) || !zg.powolani) return;
  const zw = (zg.zwolnieni ??= []);
  for (const p of zg.powolani) {
    if (p.rez || zw.some((x) => x.id === p.id)) continue;
    const z = s.zawodnicy[p.id]; if (!z?.klubId || !decydujeKlubAI(s, z)) continue;
    const pw = decyzjaKlubuAI(s, zg, z); if (pw) zw.push({ id: p.id, powod: pw });
  }
  void st;
}

/** Akcja menedżera: zatrzymaj zawodnika swojego klubu (przed startem zgrupowania kadry młodzieżowej poza oknem). Zwraca błąd albo null. */
export function zatrzymajWKlubie(s: StanGry, st: StanReprezentacji, zgId: string, zid: string, dzisIso: string): string | null {
  const zg = st.zgrupowania.find((x) => x.id === zgId); const z = s.zawodnicy[zid];
  if (!zg || !z || !zg.powolani?.some((p) => p.id === zid && !p.rez)) return "Zawodnik nie jest powołany na to zgrupowanie.";
  if (decydujeKlubAI(s, z)) return "O zwolnieniu decyduje klub zawodnika.";
  if (!klubMozeZatrzymac(zg)) return `${KADRY[zg.kat].nazwa}: zgrupowanie w oknie FIFA albo turniej — klub musi zwolnić zawodnika.`;
  if (dzisIso >= zg.od) return "Zgrupowanie już się zaczęło.";
  if ((zg.zwolnieni ?? []).some((x) => x.id === zid)) return "Zawodnik już zostaje w klubie.";
  (zg.zwolnieni ??= []).push({ id: zid, powod: POWOD_ODMOWY_KLUBU });
  z.morale = Math.max(0, z.morale - 5); z.relacja = Math.max(0, (z.relacja ?? 60) - 4);
  return null;
}
/** Cofnięcie decyzji menedżera (przed startem zgrupowania). */
export function puscNaKadre(s: StanGry, st: StanReprezentacji, zgId: string, zid: string, dzisIso: string): string | null {
  const zg = st.zgrupowania.find((x) => x.id === zgId); const z = s.zawodnicy[zid];
  if (!zg || !z) return "Brak zgrupowania.";
  if (decydujeKlubAI(s, z)) return "O zwolnieniu decyduje klub zawodnika.";
  if (dzisIso >= zg.od) return "Zgrupowanie już się zaczęło.";
  const i = (zg.zwolnieni ?? []).findIndex((x) => x.id === zid && x.powod === POWOD_ODMOWY_KLUBU); if (i < 0) return "Zawodnik jedzie na zgrupowanie.";
  zg.zwolnieni!.splice(i, 1); z.morale = Math.min(100, z.morale + 3); z.relacja = Math.min(100, (z.relacja ?? 60) + 2);
  return null;
}
