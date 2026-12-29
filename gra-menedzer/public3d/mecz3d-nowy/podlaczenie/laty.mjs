// Zmiany w src/, których potrzebuje nowy silnik — nakładane tylko przy budowaniu strony (src/ zostaje bez zmian).
// Każda łatka: dokładny fragment (musi wystąpić raz) → nowy fragment. Lista do przeniesienia do gry: DO_PODPIECIA.md.
import path from "node:path";
const TU = path.dirname(new URL(import.meta.url).pathname);
const HAK = path.join(TU, "hakBoiska"), DOTYK = path.join(TU, "wieloDotyk"), CIALO3D = path.join(TU, "../silnik/obraz/cialo3d"), POWTORKI = path.join(TU, "../silnik/obraz/powtorki"), PRZERWY = path.join(TU, "../silnik/przerwy"), POMOC = path.join(TU, "../silnik/obraz/pomocMedyczna");
export const LATY = {
  "src/ui/mecz3d/hud/Sterowanie.tsx": [ // dwa palce naraz (gałka + przycisk); wygląd bez zmian. Ten sam błąd jest w wydanej grze
    { opis: "import wielodotyku", szukaj: "export function Galka({ onZmiana }", zamien: `import { useWieloDotyk } from ${JSON.stringify(DOTYK)};\nexport function Galka({ onZmiana }` },
    { opis: "gałka: własny palec", szukaj: "  const S = (R + 10) * 2, C = R + 10, w = Math.min(1,", zamien: "  const dotykG = useWieloDotyk({ start: start as never, ruch: ruch as never, koniec });\n  const S = (R + 10) * 2, C = R + 10, w = Math.min(1," },
    { opis: "gałka: zdarzenia wskaźnika zamiast respondera", szukaj: "onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderGrant={start} onResponderMove={ruch} onResponderRelease={koniec} onResponderTerminate={koniec}", zamien: "ref={dotykG as never}" },
    { opis: "gałka: bez ucięcia przy pełnym wychyleniu", szukaj: "<Svg width={S} height={S}>", zamien: '<Svg width={S} height={S} style={{ overflow: "visible" }}>' },
    { opis: "przycisk: własny palec", szukaj: "  const r = D / 2, obw = 2 * Math.PI * (r - 2);", zamien: "  const dotykP = useWieloDotyk({ start: wcisk, koniec: pusc, czynny: !nieaktywny });\n  const r = D / 2, obw = 2 * Math.PI * (r - 2);" },
    { opis: "przycisk: zdarzenia wskaźnika zamiast respondera", szukaj: "onStartShouldSetResponder={() => !nieaktywny} onResponderGrant={wcisk} onResponderRelease={pusc} onResponderTerminate={pusc}", zamien: "ref={dotykP as never}" },
  ],
  "src/ui/three/ruchStudio.ts": [ // klipy studia także na samą górę ciała (gest w biegu: ręce na głowie po pudle, wołanie o piłkę)
    { opis: "klip studia do warstwy górnej", szukaj: "function akcja(r: Rig, baza: string)", zamien: "export function akcja(r: Rig, baza: string)" }, // wysoka parada: z upadkiem albo przerzucenie piłki — wybiera silnik (dotąd co trzecia losowo)
    { opis: "rodzaj wysokiej parady z silnika", szukaj: '(ud.parada === "przerzut" || los(3, 5) === 0)', zamien: '(ud.parada === "przerzut" || (ud.parada !== "bok" && los(3, 5) === 0))' },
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
    { opis: "znacznik idzie za zawodnikiem wybranym przez silnik", szukaj: "        if (autoSter.current && !oRef.current.sterowany && !s.karieraZawodnika && (autoT -= dt) <= 0) {", zamien: `        const od2 = od as unknown as { silnik2?: true; sterujacy?: string | null; akcjaObrazu?: (id: string) => Parameters<typeof ruchZSilnika>[1]; obrazCiala?: (id: string) => Parameters<typeof ruchZSilnika>[2]; ruchZapisany?: (id: string, t: number, kat: number, v: number) => { ak: Parameters<typeof ruchZSilnika>[1]; ob: NonNullable<Parameters<typeof ruchZSilnika>[2]> } | null; sedziaZapisany?: (id: string, t: number) => { p: [number, number]; v: [number, number]; h: [number, number] } | null; ostStrzal?: { kmh: number } | null; wezPowtorke?: () => ZleceniePowtorki | null; przerwy?: Przerwy; nrS?: Record<string, number> };
        if (od2.silnik2 && autoSter.current && !oRef.current.sterowany && od2.sterujacy && od2.sterujacy !== st.id && od.sterowany === st.id) { st.id = od2.sterujacy; setSter(od2.sterujacy); }
        else if (autoSter.current && !oRef.current.sterowany && !s.karieraZawodnika && (autoT -= dt) <= 0 && !(od2.silnik2 && st.id)) {` },
    { opis: "obraz ciała: import", szukaj: 'import { kontaktKlipu, ladujRuchStudio } from "../three/ruchStudio";', zamien: `import { kontaktKlipu, ladujRuchStudio } from "../three/ruchStudio";\nimport { ciecie as cieciePozy, nowaKlatka as nowaKlatkaCial, plynnaKlatka, poCieciu, policzPoze, ruchZSilnika, skalaPilki, wyprostuj } from ${JSON.stringify(CIALO3D)};\nimport { RealizacjaPowtorek, type ZleceniePowtorki } from ${JSON.stringify(POWTORKI)};\nimport { kadrPrzerwy, type Przerwy } from ${JSON.stringify(PRZERWY)};\nimport { PomocMedyczna } from ${JSON.stringify(POMOC)};` },
    { opis: "klip akcji z silnika (przed animacją), stopa w piłce, krok w rytmie dotknięć, pochylenie ciała", szukaj: "          animuj(p, Math.hypot(c.v[0], c.v[1]), dt);\n          // wysokość:", zamien: `          const lot2 = od2.silnik2 ? ruchZSilnika(p, od2.akcjaObrazu!(id), od2.obrazCiala!(id), Math.hypot(c.v[0], c.v[1]), dt, f, pilka.position) : (animuj(p, Math.hypot(c.v[0], c.v[1]), dt), 0);
          // wysokość:` },
    { opis: "piłka: prawdziwy rozmiar w zbliżeniach i powtórkach", szukaj: "kamera.fov = ujK.fov; kamera.updateProjectionMatrix(); }", zamien: "kamera.fov = ujK.fov; kamera.updateProjectionMatrix(); }\n        { const rol = (ujK as { rol?: number }).rol; if (rol) kamera.rotateZ(rol); }\n        { const sP = skalaPilki(kamera, pilka.position, R_PILKI); pilka.scale.setScalar(sP / 1.6); pilka.position.y -= R_PILKI * (1.6 - sP); ustawCien(cienP, pilka.position, R_PILKI * sP, sP); }" },
    { opis: "powtórka: prawdziwe kopnięcia, parady i upadki z zapisu ruchu", szukaj: "            animuj(p, vq, dt * (powt?.odtw.tempo ?? 1)); continue; }", zamien: `            const dtQ = dt * (powt?.odtw.tempo ?? 1), zr = ogI < 0 ? od2.ruchZapisany?.(id, kl.t, q[3] - (f < 0 ? Math.PI : 0), vq) ?? null : null; if (p.rig) p.rig.skalaCzasu = powt?.odtw.tempo ?? 1;
            if (zr) { zr.ob.nrC = -1 - (powt?.odtw.ujI ?? 0); const l = ruchZSilnika(p, zr.ak, zr.ob, vq, dtQ, f, pilka.position); p.g.position.y = Math.max(-0.25, q[1] - l); } else { animuj(p, vq, dtQ); wyprostuj(p); }
            policzPoze(p, kamera); if (p.rig) p.rig.skalaCzasu = 1; continue; }` },
    { opis: "powtórka: płynne zwolnienie (klatki pośrednie)", szukaj: "kl = bufor.odczyt(ogI >= 0 ? powt.ostR : nrOdtw, klBuf);", zamien: "kl = plynnaKlatka(bufor, ogI >= 0 ? powt.ostR : nrOdtw, ogI >= 0 ? 0 : O.i - Math.floor(O.i), powt.ostR, klBuf, klBuf2);" },
    { opis: "powtórka: druga klatka do łączenia", szukaj: "klBuf = nowaKlatka(bufor);", zamien: "klBuf = nowaKlatka(bufor), klBuf2 = nowaKlatka(bufor);" },
    { opis: "powtórka: wygładzanie pozy biegnie też, gdy gra stoi", ile: 2, szukaj: "inr.krok(r.kosci, od.t);", zamien: "inr.krok(r.kosci, od.t + czasPowt.t);" },
    { opis: "powtórka: czas wygładzania", szukaj: "O.krok(dtR); powt.tR += dtR;", zamien: "O.krok(dtR); powt.tR += dtR; czasPowt.t += dtR;" },
    { opis: "zapis ruchu do powtórek włączony, gdy jest scena", szukaj: "      const postacie = new Map<string, Postac>(); narz.postacie = postacie;", zamien: "      const czasPowt = { t: 0 }, real = new RealizacjaPowtorek(s, m, scena, u!.renderer.domElement.parentElement), pomocMed = new PomocMedyczna(s, m, scena, lekka, dataSceny); (od as unknown as { nagrywaj?: boolean }).nagrywaj = true;\n      const postacie = new Map<string, Postac>(); narz.postacie = postacie;" },
    { opis: "poza liczona przed rysowaniem: numer klatki", szukaj: "        raf = requestAnimationFrame(petla);\n", zamien: "        raf = requestAnimationFrame(petla); nowaKlatkaCial();\n" },
    { opis: "poza liczona przed rysowaniem: zawodnicy", szukaj: "          if (tauG < 0 && p.g.userData.przyjecie === \"glowa\") delete p.g.userData.przyjecie;\n", zamien: "          if (tauG < 0 && p.g.userData.przyjecie === \"glowa\") delete p.g.userData.przyjecie;\n          if (od2.silnik2) policzPoze(p, kamera);\n" },
    { opis: "sędziowie patrzą na piłkę, stopy bez ślizgania", szukaj: "          animuj(p, vs, dt);\n", zamien: "          if (p.rig) { p.rig.patrz = pilka.position; p.rig.stopyIK = true; } { const cie = !!od2.silnik2 && cieciePozy(p, vs, klS ? -1 - (powt?.odtw.ujI ?? 0) : od2.nrS?.[id] ?? 0); animuj(p, vs, dt * tempoS); if (cie) poCieciu(p); } if (od2.silnik2) policzPoze(p, kamera);\n" },
    { opis: "powtórka gola: widok sędziego i prędkość strzału", szukaj: "strzal: nS >= 0 ? nS : gol - 42 });\n", zamien: `strzal: nS >= 0 ? nS : gol - 42 });
            if (od2.silnik2) real.gol(plan, { bufor, f: fs, ciala: od.ciala.keys(), sedzia: (t) => od2.sedziaZapisany!("S", t), pierwszy, ostatni, gol, strzal: nS >= 0 ? nS : gol - 42, kmh: nS >= 0 ? od2.ostStrzal?.kmh : undefined });\n` },
    { opis: "krótkie powtórki w przerwie w grze (obrona, pudło, faul, spalony)", szukaj: "        } if (n === nMax) acc = 0;\n", zamien: `        } if (n === nMax) acc = 0;
        if (!powt && golZa <= 0 && od2.wezPowtorke) { const zl = od2.wezPowtorke(), kr = zl ? real.krotka(zl, { bufor, f: flip(), ciala: od.ciala.keys(), sedzia: (t) => od2.sedziaZapisany!("S", t) }) : null; if (kr) { powt = { odtw: new OdtwarzaczPowtorki(kr.plan), xBramki: kr.xBramki, zGolu: kr.zGolu, kam: nowyStanKamery(), tkaniny: stanTkanin(siatki), tR: 0, wrocila: false, ostR: kr.ostatni, ogon: new Float64Array(0) }; acc = 0; } }\n` },
    { opis: "powtórka: własne kadry (sędzia, faul, linia spalonego)", szukaj: "(kl && powt ? kameraUjecia(powt.odtw.odcinek!.uj,", zamien: "(kl && powt ? real.kadr(powt.odtw.odcinek!.uj, powt.odtw.i, kl, rez.bok, dtR, powt.odtw.ciecie) ?? kameraUjecia(powt.odtw.odcinek!.uj," },
    { opis: "scenki w przerwach w grze: kamera (kartka, zmiana, zbliżenia)", szukaj: "powt.kam, dtR, powt.odtw.ciecie) : uj);", zamien: "powt.kam, dtR, powt.odtw.ciecie) : (powt ? null : kadrPrzerwy(od2, f)) ?? uj);" },
    { opis: "scenki: bez wycinania otoczenia kamery TV", szukaj: 'klinTV?.ustaw(uj.rodzaj === "tv" ? kamera.position : null);', zamien: 'klinTV?.ustaw(uj.rodzaj === "tv" && !od2.przerwy?.wScence ? kamera.position : null);' },
    { opis: "scenki: ekspozycja jak w zbliżeniach", szukaj: 'ekspozycjaKadru(ujK.poz, ujK.cel, !!narz.kamera ||', zamien: 'ekspozycjaKadru(ujK.poz, ujK.cel, !!narz.kamera || (!powt && !!od2.przerwy?.wScence) ||' },
    { opis: "scenki: przyciski schowane", szukaj: 'setWPowtorce(!!powt || (rez.', zamien: 'setWPowtorce(!!powt || !!od2.przerwy?.wScence || (rez.' },
    { opis: "scenki: dotknięcie pomija", szukaj: "const pomin = () => { powt?.odtw.pomin(); };", zamien: "const pomin = () => { if (powt) powt.odtw.pomin(); else (od as unknown as { przerwy?: Przerwy }).przerwy?.pomin(); };" },
    { opis: "powtórka: podpis ujęcia", szukaj: 'napis = "POWTÓRKA"; napisT = 0.5;', zamien: 'napis = real.podpis(O.odcinek!.uj); napisT = 0.5;' },
    { opis: "powtórka: licznik km/h i linia spalonego", szukaj: "        const f = flip();\n        for (const [id, p] of postacie) {\n          if (kl) {", zamien: "        const f = flip(); real.klatka(kl && powt ? powt.odtw.odcinek!.uj : null, powt?.odtw.i ?? 0);\n        for (const [id, p] of postacie) {\n          if (kl) {" },
    { opis: "powtórka: sędziowie biegają jak w grze (z zapisu), a sędzia z kamerą nie zasłania sobie obrazu", szukaj: "        for (const [id, c] of od.sedziowie) {\n          const p = sedziowie3d.get(id) ?? dodajSedziego(id), it = od.intencjeSedziow.get(id), vs", zamien: `        const klS = kl, tempoS = kl ? powt?.odtw.tempo ?? 1 : 1; for (const [id, cZ] of od.sedziowie) {
          const c = (klS && od2.sedziaZapisany?.(id, klS.t) as typeof cZ | null | undefined) || cZ, p = sedziowie3d.get(id) ?? dodajSedziego(id), it = klS ? undefined : od.intencjeSedziow.get(id), oczyS = !!klS && id === "S" && (powt?.odtw.odcinek?.uj as string) === "widokSedziego";
          if (oczyS !== !!p.g.userData.oczyS) { p.g.userData.oczyS = oczyS; p.g.visible = !oczyS && !bezPostaci; } const vs` },
    { opis: "lekarz i fizjoterapeuta przy kontuzjowanym", szukaj: "        const bp = od.pilka.p; if (kl) obrazPilki(kl, pilka.position);", zamien: "        pomocMed.klatka(od2 as never, f, dt, !klS && !bezPostaci, kamera);\n        const bp = od.pilka.p; if (kl) obrazPilki(kl, pilka.position);" },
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
  for (const l of LATY[plik] ?? []) { const n = tekst.split(l.szukaj).length - 1, ile = l.ile ?? 1; if (n !== ile) throw new Error(`Łatka „${l.opis}” (${plik}): fragment występuje ${n} razy zamiast ${ile}`); tekst = tekst.split(l.szukaj).join(l.zamien); }
  return tekst;
}
