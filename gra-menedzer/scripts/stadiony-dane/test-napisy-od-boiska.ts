// TEST: napisy i logo na stadionie czytają się od strony boiska — nigdy w lustrzanym odbiciu (zgłoszenie sesji 7: tablica
// sponsora telebimu nad trybuną główną widziana z kamery TV od tyłu, napis w lustrze — zrzut S4 cienie_dzien_przed_po, kadr
// „dzien_szeroki”). Buduje PEŁNĄ scenę meczu tymi samymi funkcjami co nowa scena MeczGrany3D (przygotujUbiorStadionu →
// zbudujStadion → zaloz: stadion, sponsorzy, detale, bandy, oprawa rozgrywek) na atrapie DOM/canvas, bez przeglądarki.
// Dla każdego pionowego trójkąta z teksturą (map) poza otoczeniem miasta liczy normalną świata z nawinięcia (strona przednia
// dla GPU) i skrętność UV (czy napis na stronie przedniej czyta się wprost, czy w lustrze), oraz kierunek do środka boiska:
//   ✗ strona przednia zwrócona do boiska, a napis na niej w lustrze (UV odwrócone),
//   ✗ DoubleSide na napisie — tył zawsze w lustrze i widać go z kamer za obiektem (kamera główna stoi za trybuną S);
//     wolno tylko obiektom z założenia dwustronnym / symetrycznym (siatki bramek, flagi na masztach, kartoniada, akredytacje)
//     albo oznaczonym userData.dwustronny.
// Napisy od ulicy (elewacja, tył trybuny) mają być FrontSide — strona przednia od boiska odwrócona, z boiska niewidoczne.
//   npx tsx scripts/stadiony-dane/test-napisy-od-boiska.ts [--klub "Lech Poznań"] [--glosno]
import { ustawZiarno } from "../testy-gry/srodowisko";
import "../naszywki-meczu/atrapaRN"; // ubiór meczu → oprawa → LogoLigi → styl (RN tylko dla stylów)
import "../studio-grafiki/generatory/stadiony/atrapaDom";
import * as THREE from "three";
{ const d = (globalThis as unknown as { document: Record<string, unknown> }).document; d.addEventListener ??= () => {}; d.removeEventListener ??= () => {}; d.visibilityState ??= "visible"; d.getElementById ??= () => ({}); d.querySelector ??= () => null;
  (globalThis as unknown as { ImageData: unknown }).ImageData ??= class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} }; }

const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const GLOSNO = process.argv.includes("--glosno");
const cisza = async <W>(f: () => W | Promise<W>): Promise<W> => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return await f(); } finally { console.log = l; console.warn = w; } };
/** obiekty z założenia dwustronne / symetryczne (napis nie gra roli albo z tyłu też ma być — flaga) */
const DWUSTRONNE = /(^|\/)(siatka\w*|flag\w*|kartoniada\w*|akredytacja|kibice\w*|szalik\w*|transparent\w*)($|\/)/i;

interface Blad { klub: string; obiekt: string; opis: string; trojkaty: number; srodek: string; normalna: string }

(async () => {
  const zb = await import("../../src/ui/three/zasobyBlender");
  await cisza(async () => { await zb.ladujZasobyOtoczenia(); await new Promise((r) => setTimeout(r, 2500)); });
  const { zbudujStadion } = await import("../../src/ui/three/stadion3d");
  const { przygotujUbiorStadionu } = await import("../../src/ui/three/ubiorStadionuMeczu");
  const { nowaGra, PAUZA } = await import("../../src/engine/swiat");
  const { rozpocznijMeczNaZywo } = await import("../../src/engine/meczNaZywo");
  ustawZiarno(2026); // ten sam świat (kluby niższych lig) przy każdym uruchomieniu
  const s = await cisza(() => nowaGra("Napisy od boiska")) as never as { kluby: Record<string, { id: string; nazwa: string; poziom: number }>; ligi: { kluby: string[]; terminarz: [string, string][][] }[] };
  const po = (n: string) => Object.values(s.kluby).find((k) => k.nazwa === n);
  // niższa liga: pierwszy gospodarz klasy okręgowej (poziom 6) i klasy B (poziom 8) ze świata gry
  const nizej = [5, 7].map((p) => s.ligi[p]?.kluby[0]).filter(Boolean).map((id) => s.kluby[id!].nazwa);
  const lista = arg("--klub") ? [arg("--klub")!] : ["Lech Poznań", "Lechia Gdańsk", "Legia Warszawa", ...nizej];
  const bledy: Blad[] = []; let sprawdzone = 0;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nf = new THREE.Vector3(), sr = new THREE.Vector3();
  for (const nazwa of lista) {
    const kd = po(nazwa); if (!kd) { console.log(`✗ brak klubu ${nazwa} w świecie gry`); process.exitCode = 1; continue; }
    const liga = s.ligi.find((l) => l.kluby.includes(kd.id))!;
    const para = liga.terminarz.flat().find(([d, g]) => d === kd.id && g !== PAUZA) ?? [kd.id, liga.kluby.find((k) => k !== kd.id)!];
    const scena = new THREE.Scene();
    await cisza(() => {
      const m = rozpocznijMeczNaZywo(s as never, para[0], para[1]);
      const prep = przygotujUbiorStadionu(s as never, m);
      const obiekt = prep.obiekt(s.kluby[m.dom.klubId] as never);
      const st = zbudujStadion(s as never, obiekt, { noc: false, snieg: false, deszcz: false, widzowie: 0, lekka: false, tablica: prep.tablica });
      scena.add(st.grupa);
      try { prep.zaloz(scena, st, { lekka: false, noc: false }); } catch { /* oprawa to dodatek */ }
    });
    scena.updateMatrixWorld(true);
    const sciezka = (o: THREE.Object3D) => { const t: string[] = []; for (let p: THREE.Object3D | null = o; p && p !== scena; p = p.parent) t.unshift(p.name || p.type); return t.join("/"); };
    const wKlubie = new Map<string, Blad>();
    scena.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh) return;
      const sc = sciezka(m); if (/otoczenie|miniMiasto|niebo/i.test(sc)) return; // miasto wokół stadionu: szyldy od ulicy, nie z kadru boiska
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const geo = m.geometry, P = geo.attributes.position, U = geo.attributes.uv; if (!P || !U) return;
      const idx = geo.index, nT = Math.floor((idx ? idx.count : P.count) / 3);
      const grupyMat = Array.isArray(m.material) && geo.groups.length ? geo.groups : [{ start: 0, count: nT * 3, materialIndex: 0 }];
      for (const gr of grupyMat) {
        const mt = mats[gr.materialIndex ?? 0] as THREE.MeshStandardMaterial | undefined; if (!mt?.map || !mt.visible) continue;
        const dwu = mt.side === THREE.DoubleSide, wolno = DWUSTRONNE.test(sc) || !!m.userData.dwustronny || !!mt.userData.dwustronny;
        for (let t = gr.start / 3; t < (gr.start + gr.count) / 3 && t < nT; t++) {
          const ii = [0, 1, 2].map((k) => idx ? idx.getX(t * 3 + k) : t * 3 + k);
          A.fromBufferAttribute(P, ii[0]).applyMatrix4(m.matrixWorld); B.fromBufferAttribute(P, ii[1]).applyMatrix4(m.matrixWorld); C.fromBufferAttribute(P, ii[2]).applyMatrix4(m.matrixWorld);
          e1.subVectors(B, A); e2.subVectors(C, A); nf.crossVectors(e1, e2); if (nf.length() < 1e-6) continue; nf.normalize();
          if (Math.abs(nf.y) > 0.6) continue; // poziome (maty, koło środkowe, dachy) — z kamery czytane z góry
          const du1 = U.getX(ii[1]) - U.getX(ii[0]), dv1 = U.getY(ii[1]) - U.getY(ii[0]), du2 = U.getX(ii[2]) - U.getX(ii[0]), dv2 = U.getY(ii[2]) - U.getY(ii[0]);
          const wyzn = du1 * dv2 - du2 * dv1; if (Math.abs(wyzn) < 1e-12) continue;
          // skrętność: UV „prawoskrętne” względem nawinięcia → napis na stronie przedniej czyta się wprost (flipY tekstury odwraca v)
          const wprost = (wyzn > 0) === (mt.map.flipY !== false);
          sr.copy(A).add(B).add(C).divideScalar(3); const dx = -sr.x, dz = -sr.z, dl = Math.hypot(dx, dz) || 1, dot = (nf.x * dx + nf.z * dz) / dl;
          sprawdzone++;
          let opis = "";
          if (dwu && !wolno) opis = "DoubleSide na napisie — tył w lustrze, widoczny z kamer za obiektem";
          else if (!dwu && mt.side === THREE.FrontSide && dot > 0.15 && !wprost) opis = "strona do boiska z napisem w lustrze (UV odwrócone)";
          else if (mt.side === THREE.BackSide && dot < -0.15 && wprost) opis = "BackSide: od boiska widać tył napisu w lustrze";
          if (!opis) continue;
          const k = sc + "|" + opis; const im = mt.map.image as { width?: number; height?: number } | undefined; const b = wKlubie.get(k) ?? { klub: nazwa, obiekt: sc + (GLOSNO ? ` <${mt.type}, ${geo.type}, tekstura ${im?.width ?? "?"}×${im?.height ?? "?"}${geo.parameters ? " " + JSON.stringify(geo.parameters) : ""}>` : ""), opis, trojkaty: 0, srodek: sr.toArray().map((v) => v.toFixed(1)).join(", "), normalna: nf.toArray().map((v) => v.toFixed(2)).join(", ") };
          b.trojkaty++; wKlubie.set(k, b);
        }
      }
    });
    bledy.push(...wKlubie.values());
    const nos = (scena.getObjectByName("sponsorzyStadionu")?.userData.plan as { nosniki?: { rodzaj: string }[] } | undefined)?.nosniki ?? [];
    console.log(`${wKlubie.size ? "✗" : "✓"} ${nazwa} (poziom ${kd.poziom}): ${wKlubie.size ? wKlubie.size + " obiektów z napisem w lustrze" : "napisy czytelne od boiska"}${GLOSNO ? " · nośniki: " + [...new Set(nos.map((n) => n.rodzaj))].join(", ") : ""}`);
    for (const b of wKlubie.values()) console.log(`    ${b.obiekt} — ${b.opis} [${b.trojkaty} tr., środek (${b.srodek}), normalna (${b.normalna})]`);
    scena.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
  }
  if (GLOSNO) console.log(`sprawdzone trójkąty z teksturą: ${sprawdzone}`);
  console.log(bledy.length || process.exitCode ? `✗ ${bledy.length} błędów (napisy w lustrze)` : `✓ wszystkie napisy czytają się od strony boiska (${lista.length} stadionów, ${sprawdzone} trójkątów)`);
  process.exit(bledy.length || process.exitCode ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
