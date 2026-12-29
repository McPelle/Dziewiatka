// Zmiany w src/, których potrzebuje nowy silnik — nakładane tylko przy budowaniu strony (src/ zostaje bez zmian).
// Każda łatka: dokładny fragment (musi wystąpić raz) → nowy fragment. Lista do przeniesienia do gry: DO_PODPIECIA.md.
import path from "node:path";
const TU = path.dirname(new URL(import.meta.url).pathname);
const HAK = path.join(TU, "hakBoiska"), DOTYK = path.join(TU, "wieloDotyk"), CIALO3D = path.join(TU, "../silnik/obraz/cialo3d");
export const LATY = {
  "src/ui/mecz3d/hud/Sterowanie.tsx": [ // dwa palce naraz (gałka + przycisk); wygląd bez zmian. Ten sam błąd jest w wydanej grze
    { opis: "import wielodotyku", szukaj: "export function Galka({ onZmiana }", zamien: `import { useWieloDotyk } from ${JSON.stringify(DOTYK)};\nexport function Galka({ onZmiana }` },
    { opis: "gałka: własny palec", szukaj: "  const S = (R + 10) * 2, C = R + 10, w = Math.min(1,", zamien: "  const dotykG = useWieloDotyk({ start: start as never, ruch: ruch as never, koniec });\n  const S = (R + 10) * 2, C = R + 10, w = Math.min(1," },
    { opis: "gałka: zdarzenia wskaźnika zamiast respondera", szukaj: "onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderGrant={start} onResponderMove={ruch} onResponderRelease={koniec} onResponderTerminate={koniec}", zamien: "ref={dotykG as never}" },
    { opis: "gałka: bez ucięcia przy pełnym wychyleniu", szukaj: "<Svg width={S} height={S}>", zamien: '<Svg width={S} height={S} style={{ overflow: "visible" }}>' },
    { opis: "przycisk: własny palec", szukaj: "  const r = D / 2, obw = 2 * Math.PI * (r - 2);", zamien: "  const dotykP = useWieloDotyk({ start: wcisk, koniec: pusc, czynny: !nieaktywny });\n  const r = D / 2, obw = 2 * Math.PI * (r - 2);" },
    { opis: "przycisk: zdarzenia wskaźnika zamiast respondera", szukaj: "onStartShouldSetResponder={() => !nieaktywny} onResponderGrant={wcisk} onResponderRelease={pusc} onResponderTerminate={pusc}", zamien: "ref={dotykP as never}" },
  ],
  "src/ui/three/trybuny3d.ts": [ // dach narożnika kończył się 1,8 m bliżej boiska niż dach trybun (głębokich > 20 m): ząbki w rogu i schodkowy cień na murawie
    { opis: "dach narożnika: ta sama krawędź co dach trybun", szukaj: "const ds = dachSegi(otok && tylOtoku > 20 ? 2 : 0.2, (otok", zamien: "const ds = dachSegi((otok ? tylOtoku : r.prz.uTyl) > 20 ? 2 : 0.2, (otok" },
    { opis: "światło pod dachem narożnika: ta sama krawędź", szukaj: "const zacR = widocznoscNieba(r.prz, r.dach ? { uF: 0.2,", zamien: "const zacR = widocznoscNieba(r.prz, r.dach ? { uF: r.prz.uTyl > 20 ? 2 : 0.2," },
  ],
  "src/ui/jakosc4k/profil.ts": [ // trybuny: komplet widzów ma wyglądać jak komplet (kibic = 2 trójkąty i ~116 B; ruch liczy karta graficzna)
    { opis: "więcej rysowanych kibiców na lekkim profilu (9000 → 24 000)", szukaj: "if (lekka) return { ...PARAMETRY.slaby.tlum };", zamien: "if (lekka) return { ...PARAMETRY.slaby.tlum, maks: 24000 };" },
    { opis: "więcej rysowanych kibiców na wysokim profilu (32 000 → 48 000)", szukaj: ": { ...p.tlum }; // ręcznie", zamien: ": { ...p.tlum, maks: Math.max(p.tlum.maks, 48000) }; // ręcznie" },
  ],
  "src/engine/meczNaZywo.ts": [
    { opis: "import haka", szukaj: "export function krokMinuty(s: StanGry, m: MeczLive): boolean {", zamien: `import { boisko as boisko2, podlaczBoisko as podlaczBoisko2 } from ${JSON.stringify(HAK)};\nexport function krokMinuty(s: StanGry, m: MeczLive): boolean {` },
    { opis: "minuta trwa na boisku / zapis pilny (gol, czerwona)", szukaj: "  if (!m.varUst) ustalVar(s, m);\n", zamien: `  if (!m.varUst) ustalVar(s, m);
  const b2m = boisko2(m), min2 = Math.max(1, m.polowa === 1 ? Math.min(45, m.min) : m.polowa === 3 ? Math.min(105, m.min) : m.polowa === 4 ? Math.min(120, m.min) : m.min), txt2 = tekstMinuty(m), api2 = { zapiszGol, dajKartke, ocena };
  if (b2m && !b2m.gotowa) return false;
  if (b2m && !m.karne && b2m.pilne()) { m.wazne = null; const r2 = b2m.akcja(s, m, api2, min2, txt2); for (const p of r2.sek) dotknij(m, p.nosnik); m.sekwencja = r2.sek; if (m.oczy) { sledzOczu(s, m, txt2); m.oczy.moment = undefined; } return r2.gol; }
` },
    { opis: "akcja minuty z boiska", szukaj: "  akcjaMinuty: {\n", zamien: "  akcjaMinuty: {\n  if (b2m) { const r2 = b2m.akcja(s, m, api2, min2, txt2); sek.push(...r2.sek); gol = r2.gol; break akcjaMinuty; }\n" },
    { opis: "posiadanie z boiska", szukaj: "m.staty.posD += 10 * t; m.staty.posN += 10; }", zamien: "m.staty.posD += 10 * (b2m ? b2m.posiadanie() : t); m.staty.posN += 10; }" },
    { opis: "mapa ciepła wg drużyny zawodnika", szukaj: "arr[gy * 12 + gx]++; } }", zamien: "(b2m && p.nosnik ? (m.dom.naBoisku.includes(p.nosnik) ? c.dom : c.gosc) : arr)[gy * 12 + gx]++; } }" },
    { opis: "faule tylko z boiska", szukaj: "const faulTeraz = szansa(", zamien: "const faulTeraz = !b2m && szansa(" },
    { opis: "bez losowej korzyści", szukaj: "if (faulTeraz) m.staty.faule[j]++; else {", zamien: "if (faulTeraz) m.staty.faule[j]++; else if (!b2m) {" },
    { opis: "żółte tylko z boiska", szukaj: "if (szansa(0.0175 * zSzczebla", zamien: "if (!b2m && szansa(0.0175 * zSzczebla" },
    { opis: "czerwone tylko z boiska", szukaj: "} else if (szansa(KAL.kartkiNaZywo.czerwonaNaMinute", zamien: "} else if (!b2m && szansa(KAL.kartkiNaZywo.czerwonaNaMinute" },
    { opis: "bez pauzy na decyzję (gracz gra sam)", szukaj: "  if (m.oczy) sledzOczu(s, m, minTxt); // 2.0.3", zamien: "  if (m.oczy) sledzOczu(s, m, minTxt); if (b2m && m.oczy) m.oczy.moment = undefined; // 2.0.3" },
    { opis: "seria karnych z boiska", szukaj: "const r = rnd(), gol = r < pG, obrona", zamien: "const k2 = boisko2(m)?.karny(), r = k2 ? (k2.gol ? -1 : k2.obrona ? pG + 1e-9 : 2) : rnd(), gol = r < pG, obrona" },
    { opis: "dogranie meczu bez boiska", szukaj: "export function dograjDoKonca(s: StanGry, m: MeczLive, doPrzerwy = false) {\n", zamien: "export function dograjDoKonca(s: StanGry, m: MeczLive, doPrzerwy = false) {\n  podlaczBoisko2(m, null);\n" },
  ],
  "src/ui/mecz3d/MeczGrany3D.tsx": [
    { opis: "narzędzia: stały czas gry na klatkę (testy na wolnym rysowaniu programowym)", szukaj: 'const ck = typeof o.czasNaKlatke === "function" ? o.czasNaKlatke() : o.czasNaKlatke;', zamien: 'const ck = (typeof o.czasNaKlatke === "function" ? o.czasNaKlatke() : o.czasNaKlatke) ?? (window as unknown as { __czasNaKlatke?: number }).__czasNaKlatke;' },
    { opis: "narzędzia: dostęp do sceny (pomiar buforów)", szukaj: "      narz.rozbicie = () => {", zamien: "      (window as unknown as { __scena?: THREE.Scene }).__scena = scena;\n      narz.rozbicie = () => {" },
    { opis: "powtórka akcji z zapisu — dotychczasowy odgrywacz", szukaj: 'odgrywaczMeczu(s, m, { tryb: "skrot", ', zamien: 'odgrywaczMeczu(s, m, { tryb: "skrot", ...(o.powtorkaAkcji ? { klasyczny: true } : {}), ' },
    { opis: "znacznik idzie za zawodnikiem wybranym przez silnik", szukaj: "        if (autoSter.current && !oRef.current.sterowany && !s.karieraZawodnika && (autoT -= dt) <= 0) {", zamien: `        const od2 = od as unknown as { silnik2?: true; sterujacy?: string | null; akcjaObrazu?: (id: string) => { poza: string; za?: number; t?: number; zostalo: number; kier?: 1 | -1; wysoka?: boolean; typStrzalu?: string; noga?: "l" | "r" } | null; obrazCiala?: (id: string) => Parameters<typeof obrazCiala>[1] | null };
        if (od2.silnik2 && autoSter.current && !oRef.current.sterowany && od2.sterujacy && od2.sterujacy !== st.id && od.sterowany === st.id) { st.id = od2.sterujacy; setSter(od2.sterujacy); }
        else if (autoSter.current && !oRef.current.sterowany && !s.karieraZawodnika && (autoT -= dt) <= 0 && !(od2.silnik2 && st.id)) {` },
    { opis: "obraz ciała: import", szukaj: 'import { kontaktKlipu, ladujRuchStudio } from "../three/ruchStudio";', zamien: `import { kontaktKlipu, ladujRuchStudio } from "../three/ruchStudio";\nimport { KONTAKT_STOPY, nowaKlatka, obrazCiala, policzPoze, przedAnimacja, wyprostuj } from ${JSON.stringify(CIALO3D)};` },
    { opis: "klip akcji z silnika (przed animacją), stopa w piłce, krok w rytmie dotknięć, pochylenie ciała", szukaj: "          animuj(p, Math.hypot(c.v[0], c.v[1]), dt);\n          // wysokość:", zamien: `          const ak = od2.akcjaObrazu?.(id) ?? null, ob2 = od2.obrazCiala?.(id) ?? null; let lot2 = 0;
          if (ak) { p.poza = ak.poza as Postac["poza"]; p.pozaT = Math.max(p.pozaT, Math.min(ak.zostalo, 0.6)); if (ak.kier) p.kierParady = ak.kier; if (ak.typStrzalu) p.g.userData.typStrzalu = ak.typStrzalu; if (ak.wysoka !== undefined) p.g.userData.paradaWysoka = ak.wysoka; }
          if (!ak && p.poza === "lezy") { p.poza = "stoi"; p.pozaT = 0; } // poza „leży” sama się nie kończyła: faulowany grał dalej na leżąco
          if (ob2) przedAnimacja(p, ak?.noga, pilka.position);
          animuj(p, Math.hypot(c.v[0], c.v[1]), dt); if (ob2) obrazCiala(p, ob2, f, dt);
          if (ak && p.rig?.jednorazowa) { const j2 = p.rig.jednorazowa.replace(/@.*$/, ""), a2 = p.rig.akcje[p.rig.jednorazowa]; const t2 = ak.za !== undefined ? (KONTAKT_STOPY[j2] ?? (/^glowka/.test(j2) ? KLIP_GLOWKI.szczyt : kontaktKlipu(j2)) ?? (/^aut/.test(j2) ? 0.5 : /^przyjecie/.test(j2) ? 0.3 : /^parada/.test(j2) ? 0.62 : 0.4)) - ak.za : ak.t; if (a2 && t2 !== undefined) { a2.timeScale = 1; a2.time = Math.max(0, Math.min(t2, a2.getClip().duration - 0.01)); lot2 = /^glowka/.test(j2) ? lotKlipuGlowki(a2.time, p.rig.syl?.skok ?? 0) : 0; } }
          // wysokość:` },
    { opis: "powtórka: ciało prosto", szukaj: "animuj(p, vq, dt * (powt?.odtw.tempo ?? 1)); continue; }", zamien: "animuj(p, vq, dt * (powt?.odtw.tempo ?? 1)); wyprostuj(p); policzPoze(p, kamera); continue; }" },
    { opis: "poza liczona przed rysowaniem: numer klatki", szukaj: "        raf = requestAnimationFrame(petla);\n", zamien: "        raf = requestAnimationFrame(petla); nowaKlatka();\n" },
    { opis: "poza liczona przed rysowaniem: zawodnicy", szukaj: "          if (tauG < 0 && p.g.userData.przyjecie === \"glowa\") delete p.g.userData.przyjecie;\n", zamien: "          if (tauG < 0 && p.g.userData.przyjecie === \"glowa\") delete p.g.userData.przyjecie;\n          if (od2.silnik2) policzPoze(p, kamera);\n" },
    { opis: "sędziowie patrzą na piłkę, stopy bez ślizgania", szukaj: "          animuj(p, vs, dt);\n", zamien: "          if (p.rig) { p.rig.patrz = pilka.position; p.rig.stopyIK = true; } animuj(p, vs, dt); if (od2.silnik2) policzPoze(p, kamera);\n" },
    { opis: "bez sztucznego przesuwania piłki przy nodze (robi to silnik)", szukaj: "const cp = !kl && od.przy ? od.ciala.get(od.przy) : undefined;", zamien: "const cp = !kl && od.przy && !od2.silnik2 ? od.ciala.get(od.przy) : undefined;" },
    { opis: "główka z silnika: wyskok z ciała, bez podwójnego lotu klipu", szukaj: "p.g.position.y = Math.max(-0.25, c.y - (a ? lotKlipuGlowki(tauG, r.syl?.skok ?? 0) : 0));", zamien: "p.g.position.y = Math.max(-0.25, c.y - (a ? lotKlipuGlowki(tauG, r.syl?.skok ?? 0) : lot2));" },
    { opis: "piłka w dłoniach (aut, chwyt i wyrzut bramkarza)", szukaj: "else pilka.position.set(bp[0] * f, bp[1] + R_PILKI * 0.6, bp[2] * f);", zamien: `else { pilka.position.set(bp[0] * f, bp[1] + R_PILKI * 0.6, bp[2] * f);
          const wr = (od as unknown as { wDloniach?: string | null }).wDloniach, kr = wr ? postacie.get(wr)?.rig?.kosci : undefined; if (kr?.hand_l && kr.hand_r) { const A = kr.hand_l.getWorldPosition(new THREE.Vector3()), B = kr.hand_r.getWorldPosition(new THREE.Vector3()); if (A.distanceTo(B) < 0.75) pilka.position.lerp(A.add(B).multiplyScalar(0.5), 0.85); } }` },
    { opis: "przyciski kopnięcia zawsze czynne", szukaj: "setKopniecie(!!m.oczy?.moment ||", zamien: "setKopniecie(!!od2.silnik2 || !!m.oczy?.moment ||" },
    { opis: "ZMIANA przez silnik", szukaj: '    if (a === "zmiana" && od) {', zamien: '    if (a === "zmiana" && (od as unknown as { zmienSterowanego?: () => void } | null)?.zmienSterowanego) { if (sterRef.current.id) { (od as unknown as { zmienSterowanego: () => void }).zmienSterowanego(); return; } }\n    if (a === "zmiana" && od) {' },
  ],
};
/** Nakłada łatki na tekst pliku; brak fragmentu albo dwa wystąpienia = błąd budowania (źródło się zmieniło). */
export function naloz(plik, tekst) {
  for (const l of LATY[plik] ?? []) { const n = tekst.split(l.szukaj).length - 1; if (n !== 1) throw new Error(`Łatka „${l.opis}” (${plik}): fragment występuje ${n} razy zamiast 1`); tekst = tekst.replace(l.szukaj, () => l.zamien); }
  return tekst;
}
