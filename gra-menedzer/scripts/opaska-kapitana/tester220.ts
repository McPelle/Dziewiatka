// 2.2.0: opaska kapitana i naszywki — barwy aktualnego kompletu, wykończenie klubu, herb klubu z kreatora, proporcje „C” na rękawie, przekazanie opaski.
//   npx tsx scripts/opaska-kapitana/tester220.ts     (wywołuje go też tester.ts; kod 1 = błąd)
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import "../naszywki-meczu/atrapaRN";
console.warn = () => {};
let bl = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bl++; };
(async () => {
  const { startKariery } = await import("../testy-gry/kariera"); const { strojMeczu } = await import("../../src/ui/naszywkiObraz"); const { kity } = await import("../../src/ui/strojeDane");
  const { uriHerbuGenerowanego } = await import("../../src/ui/herbGenSvg"); const { opaskaNaBoisku, przekazanieOpaski } = await import("../../src/engine/kapitanowie");
  ustawZiarno(4242); const s = startKariery({ nr: 0, ziarno: 4242, woj: "", sciezkaId: "slaskie-c-zabrze", poziom: 99, typ: "wlasny", tryb: "kariera", klubIdx: 0 }); const id = s.mojKlub, k = s.kluby[id];
  const st = (kit?: { baza: string; dodatek: string }) => strojMeczu(s as never, null as never, id, { kit, bezEdycji: true });
  const pole = kity(k).pole, d = st(pole[0]), kap = d.opaski(true)!.kapitan!;
  ok(/sla_pod_zab/.test(d.projekt.prawy[0]?.uri ?? "") && kap.znaki?.znakR?.uri === d.projekt.prawy[0].uri, "klub z kreatora, śląska klasa C: znak podokręgu Zabrze na rękawie i ten sam na opasce");
  ok(!k.herbWlasny && kap.znaki?.herb?.uri === uriHerbuGenerowanego(k) && kap.znaki.herb.tryb === "wodny", "klub z kreatora bez pliku: herb z menu jako znak wodny opaski");
  for (const p of pole) ok(st(p).kapitan.tlo?.join() === [p.baza, p.dodatek].join(), `opaska w barwach kompletu „${p.nazwa}” (${p.baza}/${p.dodatek})`);
  ok(st({ baza: "#ffffff", dodatek: "#fefefe" }).kapitan.tlo?.join() === k.barwyWlasne!.join(), "komplet jednobarwny → barwy klubu");
  ok(kap.wariant === undefined, "stary zapis bez wyboru: wykończenie domyślne"); k.opaskaWariant = "C"; ok(st(pole[0]).opaski(true)!.kapitan!.wariant === "C", "wykończenie wybrane przez klub trafia na opaskę"); delete k.opaskaWariant;
  { // zmiana, uraz, czerwona: opaska zawsze na kimś z boiska, nowy kapitan ma tę samą opaskę (barwy kompletu)
    const xi = k.zawodnicy.slice(0, 11); for (const powod of ["zmiana", "uraz", "czerwona"] as const) { const z = { klubId: id, naBoisku: [...xi], opaska: opaskaNaBoisku(s, id, xi) ?? undefined }; const stary = z.opaska!;
      z.naBoisku = xi.filter((x) => x !== stary); przekazanieOpaski(s, z, stary, powod); ok(!!z.opaska && z.opaska !== stary && z.naBoisku.includes(z.opaska), `${powod} kapitana: opaska przechodzi na zawodnika z boiska`); } }
  { // proporcje: „C” i znak nierozciągnięte na prawdziwej bryle (źródło: model gry)
    const { wczytajGlb } = await import("../silnik-ruchu/glbNode"), M = await import("../../src/ui/three/modelPilkarza"), KR = await import("../../src/ui/three/krojStroju"), W = await import("../../src/ui/three/wyglad3d2110");
    const gl = await wczytajGlb(M.PILKARZ_GLB); KR.dopasujKrojStroju(gl.scene); let ko: import("three").SkinnedMesh | undefined;
    gl.scene.traverse((x) => { const m = x as import("three").SkinnedMesh; if (m.isSkinnedMesh && (m.material as import("three").Material).name === "Koszulka") ko ??= m; });
    const g = W.geometriaOpaskiNaRamie(ko!, 1)!, sx = W.rozciagniecieOpaski(g); const P = g.getAttribute("position"), U = g.getAttribute("uv");
    const pt = (u: number, v: number) => { let b = 0, bd = 9; for (let i = 0; i < P.count; i++) { const e = Math.hypot(U.getX(i) - u, U.getY(i) - v); if (e < bd) { bd = e; b = i; } } return [P.getX(b), P.getY(b), P.getZ(b), U.getX(b), U.getY(b)]; };
    const a = pt(0.22, 0.5), c = pt(0.28, 0.5), e = pt(0.25, 0.25), f = pt(0.25, 0.75), od = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    const szer = (od(a, c) / (Math.abs(a[3] - c[3]) * 2048)) * sx, wys = od(e, f) / (Math.abs(e[4] - f[4]) * 256);
    ok(Math.abs(szer / wys - 1) < 0.08, `„C” i znak na ramieniu w proporcjach oryginału: szerokość/wysokość ${(szer / wys).toFixed(2)} (sx ${sx})`); }
  { // herb wodny czytelny na KAŻDEJ barwie klubu gry; długi rękaw (doszyta siatka bez atrybutu taśmy) nie bierze barwy opaski
    const { tonHerbu, KONTRAST_HERBU } = await import("../../src/ui/three/opaskaZnaki"), { kontrastKolorow } = await import("../../src/ui/naszywkiWektorowe"), { BARWY } = await import("../../src/data/barwy") as unknown as { BARWY?: Record<string, [string, string]> };
    const kol = new Set(Object.values(s.kluby).flatMap((x) => kity(x).pole.flatMap((p) => [p.baza, p.dodatek])).concat(Object.values(BARWY ?? {}).flat()).map((x) => x.toLowerCase()));
    const zle = [...kol].filter((x) => /^#[0-9a-f]{6}$/.test(x) && Math.min(kontrastKolorow(x, tonHerbu(x, false)), kontrastKolorow(x, tonHerbu(x, true))) < KONTRAST_HERBU); ok(kol.size > 50 && !zle.length, `herb wodny ≥ ${KONTRAST_HERBU} : 1 na ${kol.size} barwach klubów ${zle.slice(0, 5).join(" ")}`);
    const { readFileSync } = await import("node:fs"); ok(/bzMal = [^;]*vBzOpM\.y < 0\.5/.test(readFileSync(new URL("../../src/ui/three/bielizna3d.ts", import.meta.url), "utf8")), "nadruk opaski tylko na siatce z położeniem taśmy (długi rękaw bramkarza w swojej barwie)"); }
  { // spodenki i getry z danych kompletu w obu scenach meczu (Podhale wyjazd: niebieskie, nie białe); liga halowa ma własne logo, nie Ekstraklasy 11 × 11
    const { readFileSync } = await import("node:fs"); const cz = (f: string) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
    const ph = kity({ nazwa: "Podhale Nowy Targ" } as never).pole; ok((ph[0].spodenki ?? ph[0].dodatek) === "#ffffff" && ph[1].spodenki === "#0d45a5", `Podhale: spodenki domowe ${ph[0].spodenki ?? ph[0].dodatek}, wyjazdowe ${ph[1].spodenki}`);
    ok(/spodenki: k\.kit\.spodenki \|\| k\.kit\.dodatek/.test(cz("src/ui/mecz3d/ubiorPostaci.ts")) && !/spodenki: k\.dodatek/.test(cz("src/ui/three/Mecz3D.tsx")), "obie sceny meczu 3D biorą spodenki i getry z kompletu");
    ok(strojMeczu(s as never, { rodzaj: "reprezentacja", repr: "eliminacjeMS", kraj: "POL", nazwa: "El. MŚ" } as never, id).herb === (await import("../../src/engine/generatorReprezentacji/stroje")).herbKadryUri() && d.herb === kap.znaki?.herb?.uri
      && /herb: smSd\[sd\]\.herb/.test(cz("src/ui/three/Mecz3D.tsx")) && /herb: sm\.herb/.test(cz("src/ui/mecz3d/ubiorPostaci.ts")), "herb na koszulce w obu scenach meczu = herb opaski; kadra: godło, nie flaga");
    const W2 = cz("src/ui/three/wyglad3d2110.ts"); ok(/opaskaPlanow\(rig, sm, g, tex, o\.kolor, nazwa\)/.test(W2) && /for \(const n of \[1, 2\] as const\)/.test(W2) && /Plan\[12\]\$/.test(W2), "opaska jest też na planie średnim i dalekim (kamera TV) i znika z ramienia razem z bryłą");
    { const z = cz("src/ui/mecz3d/MeczGrany3D.tsx").split("\n").find((l) => /opaskaKapitana3D\(p\.rig, id === kapitanowie\[c\.sd\]/.test(l)) ?? ""; ok(/if \(p\.rig && \(ZALOBA \|\| id === kapitanowie\[c\.sd\]\)\)/.test(z) && !/!br|bramkarz/.test(z.split("try")[0]), "bramkarz-kapitan też nosi opaskę"); } // warunek bez wyłączenia bramkarzy; opaska żałobna u wszystkich
    const { kluczLogoLigi } = await import("../../src/ui/logoKlucz"); ok(kluczLogoLigi("futsal:fEkstra|2026|pl", 5) === "futsalEkstra" && kluczLogoLigi("plaza:pEkstra|2026|pl", 5) === null && kluczLogoLigi("PKO BP Ekstraklasa", 1) === "ekstraklasa", "Futsal Ekstraklasa: własne logo; plaża bez logo ligi → znak PZPN; Ekstraklasa bez zmian"); }
  { // Futsal Ekstraklasa: znak w dwóch odmianach (Księga znaku: kolorowa na jasnym, biała na ciemnym); inne ligi bez drugiej odmiany
    const N = await import("../../src/ui/naszywkiObraz"); const n = (klucz: string) => N.naszywkaProjektu({ id: "x", emblemat: { typ: "zasob", klucz } } as never)?.warianty?.map((w) => w.kolor).join(); ok(n("futsalEkstra") === "#002d5c,#ffffff" && n("ekstraklasaRekaw") === undefined, `naszywka Futsal Ekstraklasy: odmiany ${n("futsalEkstra")}`); }
  console.log(`${bl} błędów`); process.exit(bl ? 1 : 0);
})();
