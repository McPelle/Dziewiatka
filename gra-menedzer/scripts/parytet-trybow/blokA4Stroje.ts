// Sekcja 56, blok A4 (łatka 2.1.11): przegląd strojów WSZYSTKICH drużyn gry + jakość 1:1 + marka producenta od A do Z.
//  A4.1 przegląd rejestru (przegladStrojow.ts, S01–S10) — seniorzy Ekstraklasa…klasa C, rezerwy, juniorzy, UEFA, kadry wszystkich kategorii;
//       2.1.12: także zespoły sędziowskie wszystkich meczów rejestru (główny, asystenci, techniczny; ligi, puchary, LM/LE/LK, kadry;
//       kolegia PZPN, 16 ZPN, UEFA, FIFA) — ta sama lista co zawodnicy + S09 zasady sędziów;
//  A4.2 włosy: każdy styl kart w LOD sceny (0,35) i portretu (1) — bez NaN, zdegenerowanych trójkątów i „kolców”; kolor w sRGB; wzrost modelu;
//  A4.3 lamówka rękawa: cięcie BRZEG_REKAWA tuż za brzegiem siatki rękawa (z krawędzi brzegowych GLB) — lamówka ciągła;
//  A4.4 ławka: wierzch na spodenkach, znak producenta i herb na kurtkach/bluzach/znacznikach, znaczniki ≠ sędzia;
//  A4.5 marka = aktualny producent z umowy (każda liga; sędziowie: partner kolegium), bez wyjątku „starszej kolekcji”;
//  A4.6 zmiana umowy sprzętowej (dzień przed / po) i zmiana klubu menedżera — wszystko naraz;
//  A4.7 jakość 1:1: pierwszy skład = rezerwowi = juniorzy = sztab = menedżer (te same opcje modelu, materiały, rozdzielczość znaków).
type Ok = (w: boolean, opis: string) => void;

export async function blokA4Stroje(ok: Ok, czytaj: (p: string) => string): Promise<void> {
  // ——— A4.1 przegląd wszystkich drużyn ———
  {
    const { przegladRownolegle } = await import("./przegladStrojow"); // 2.2.0: cały rejestr w 4 procesach naraz
    const w = await przegladRownolegle(4, { krok: Number(process.env.KROK_PRZEGLADU ?? 1), rywali: 2 });
    const typy = ["seniorzy szczebel centralny", "rezerwy", "seniorzy ZPN (IV liga – klasa C)", "junior U19", "junior U17", "junior U15", "UEFA", ...["A", "U21", "U20", "U19", "U18", "U17", "U16", "U15"].map((k) => `reprezentacja ${k}`)];
    const brak = typy.filter((t) => !(w.druzyn[t] > 0));
    const suma = Object.values(w.druzyn).reduce((a, b) => a + b, 0);
    ok(!brak.length, `przegląd strojów: ${suma} drużyn każdego typu (${Object.entries(w.druzyn).map(([t, n]) => `${t} ${n}`).join(", ")})${brak.length ? ` — brak: ${brak.join(", ")}` : ""}; ${w.kompletow} kompletów, ${w.ubiorow} ubiorów, ${w.meczow} meczów`);
    const OPIS: Record<string, string> = { S01: "lajkry = spodenki, termo = koszulka", S02: "taśma i skarpeta w kolorze getra", S03: "komin/czapki/rękawice zgodnie z przepisami", S04: "jeden pas pod ochraniaczem, ochraniacz zakryty", S05: "rezerwowi: kurtka w chłodzie, znacznik na rozgrzewce", S06: "3+3 komplety, bramkarz ≠ pole", S07: "mecz: drużyny/bramkarze/sędzia/znaczniki/sztab bez kolizji", S08: "marka = aktualny producent z umowy" };
    OPIS.S10 = "2.1.14: skarpeta antypoślizgowa w marce butów z umowy osobistej (sędziowie — ich buty), bandaż bez marki w kolorze termo";
    OPIS.S09 = "sędziowie: rękaw całego zespołu, getry klasyczne ze stopą, lajkry tylko długie, bez czapki/rękawic bramkarskich, buty";
    { // 2.1.12: sędziowie — wszystkie rozgrywki i kolegia muszą być w przeglądzie (brak grupy = czerwone)
      const sd = w.sedziowie, chce = ["PZPN", "UEFA", "FIFA"], brakO = chce.filter((x) => !sd.organy.has(x)), zpn = [...sd.organy].filter((x) => / ZPN$/.test(x)).length;
      const roz = ["ekstraklasa", "1liga", "2liga", "3liga", "4liga", "5liga", "okregowa", "A", "B", "LM", "LE", "LK", "repr UEFA", "repr FIFA", "ekstraklasa/polski"].filter((x) => !sd.rozgrywki.has(x));
      ok(sd.meczow > 0 && sd.ubiorow >= sd.meczow * 4 && !brakO.length && zpn >= 16 && !roz.length, `przegląd sędziów: ${sd.meczow} meczów, ${sd.ubiorow} ubiorów (główny, 2 asystentów, techniczny × pogody), kolegia ${sd.organy.size} (ZPN: ${zpn})${brakO.length ? ` — brak organu: ${brakO.join(", ")}` : ""}${roz.length ? ` — brak rozgrywek: ${roz.join(", ")}` : ""}`);
    }
    for (const [k, o] of Object.entries(OPIS)) { const l = w.bledy[k] ?? []; ok(l.length === 0, `${k} ${o}: błędów ${l.length}${l.length ? ` (${l.slice(0, 3).join("; ")})` : ""}`); }
  }
  // ——— A4.2 włosy (zgłoszenie: ciemne kolce na głowie zawodnika) i wzrost modelu ———
  {
    const { daneGlowy, maskaWlosow } = await import("../../src/ui/three/twarz3d");
    const { kartyWlosow, STYLE_KART } = await import("../../src/ui/three/wlosy/karty");
    const { parametryTwarzy } = await import("../../src/ui/three/twarzParametry");
    const LIM: Record<string, number> = { afroK: 0.095, kreconeM: 0.08, afro: 0.07, kok: 0.08, kokM: 0.06, dlugie: 0.07, fale: 0.07, krecone: 0.06, bob: 0.055, bobPodw: 0.055 };
    const d = daneGlowy(), g = { base: d.base, nBaza: d.nBaza, idx: d.idx, nSk: d.grupy[0][1] };
    const C = [0, 0.012, -0.072], NE = 24, NA = 48, R = new Float32Array(NE * NA);
    const bin = (x: number, y: number, z: number) => { const r = Math.hypot(x, y, z); const e = Math.min(NE - 1, Math.floor((Math.asin(y / r) / Math.PI + 0.5) * NE)); const a = Math.min(NA - 1, Math.floor((Math.atan2(z, x) / (2 * Math.PI) + 0.5) * NA)); return e * NA + a; };
    for (let t = 0; t < g.nSk; t++) { const v = g.idx[t]; const x = d.base[v * 3] - C[0], y = d.base[v * 3 + 1] - C[1], z = d.base[v * 3 + 2] - C[2]; const b = bin(x, y, z); R[b] = Math.max(R[b], Math.hypot(x, y, z)); }
    const zle: string[] = []; let warianty = 0;
    for (const st of Object.keys(STYLE_KART) as (keyof typeof STYLE_KART)[]) for (const lod of [0.35, 1]) {
      warianty++; let nan = 0, deg = 0, kolce = 0;
      for (let i = 0; i < 6; i++) {
        const p = parametryTwarzy({ seed: `wl${i}`, dna: 1000 + i * 7777 } as never);
        const w = kartyWlosow(g, st, { maska: (x, y, z) => maskaWlosow(x, y, z, p), ziarno: p.ziarno, gestosc: p.gestosc, dlugosc: 1, lod });
        for (let k = 0; k < w.nV; k++) { const x = w.base[k * 3] - C[0], y = w.base[k * 3 + 1] - C[1], z = w.base[k * 3 + 2] - C[2]; if (![x, y, z].every(Number.isFinite)) { nan++; continue; } const rs = R[bin(x, y, z)]; if (rs > 0 && y > -0.02 && Math.hypot(x, y, z) - rs > (LIM[st] ?? 0.045)) kolce++; }
        for (let t = 0; t < w.idx.length; t += 3) { const a = w.idx[t] * 3, b = w.idx[t + 1] * 3, c = w.idx[t + 2] * 3; const ux = w.base[b] - w.base[a], uy = w.base[b + 1] - w.base[a + 1], uz = w.base[b + 2] - w.base[a + 2], vx = w.base[c] - w.base[a], vy = w.base[c + 1] - w.base[a + 1], vz = w.base[c + 2] - w.base[a + 2]; if (!(Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2 > 1e-10)) deg++; }
      }
      if (nan || deg || kolce) zle.push(`${st} LOD ${lod}: NaN ${nan}, zdegenerowane ${deg}, kolce ${kolce}`);
    }
    ok(zle.length === 0, `włosy: ${warianty} wariantów (style × LOD 0,35/1) bez geometrii poza obrysem głowy i bez zdegenerowanych trójkątów${zle.length ? ` — ${zle.join("; ")}` : ""}`);
    ok(/odlOdOdcinka\(cel, p, np\) < 0\.012/.test(czytaj("src/ui/three/wlosy/karty.ts")), "włosy: punkt wiązania przyciągany do odcinka (nie tylko końca) — bez kolców w LOD sceny");
    const wm = czytaj("src/ui/three/wlosy/wlosyModelu.ts");
    ok(/teksturaWlosowModelu\(\); if \(!tex\) return null;/.test(wm) && /t\.colorSpace = THREE\.SRGBColorSpace/.test(wm), "włosy modeli w scenach: atlas pasm w przestrzeni sRGB (bez wyblakłego koloru); portret zostaje przy własnym shaderze");
    // wzrost: korona skóry modelu GLB = KORONA_MODELU (skala ciała z wzrostu co do cm); nadwyżka w scenie to tylko włosy i podeszwa
    const { PILKARZ_GLB } = await import("../../src/ui/three/modelPilkarza");
    const b = Buffer.from(PILKARZ_GLB, "base64"), L = b.readUInt32LE(12), js = JSON.parse(b.subarray(20, 20 + L).toString("utf8"));
    const yMax = (n: string) => { const pr = js.meshes[0].primitives.find((p: { material: number }) => js.materials[p.material].name === n); return js.accessors[pr.attributes.POSITION].max[1] as number; };
    const syl = czytaj("src/ui/three/sylwetka3d.ts"), kor = Number(/KORONA_MODELU = ([\d.]+)/.exec(syl)?.[1]), pod = Number(/PODESZWA = ([\d.]+)/.exec(syl)?.[1]);
    ok(Math.abs(yMax("Skora") - kor) < 0.002 && pod <= 0.015 && /const k = \(H \/ KORONA_MODELU\) \* dlNog/.test(syl), `wzrost modelu: czubek głowy (skóra ${yMax("Skora").toFixed(3)} m) = KORONA_MODELU ${kor} — skala ciała z wzrostu co do cm; ponad wzrost tylko podeszwa ${pod * 100} cm i objętość fryzury`);
  }
  // ——— A4.3 lamówka rękawa ciągła: cięcie tuż za brzegiem siatki rękawa ———
  {
    const { PILKARZ_GLB } = await import("../../src/ui/three/modelPilkarza");
    const { brzegRekawa } = await import("../../src/ui/three/bielizna3d");
    const b = Buffer.from(PILKARZ_GLB, "base64"), L = b.readUInt32LE(12), js = JSON.parse(b.subarray(20, 20 + L).toString("utf8")), bin = b.subarray(20 + L + 8);
    const pr = js.meshes[0].primitives.find((p: { material: number }) => js.materials[p.material].name === "Koszulka");
    const a = js.accessors[pr.attributes.POSITION], bv = js.bufferViews[a.bufferView], st = bv.byteStride ?? 12, off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const P: number[][] = []; for (let i = 0; i < a.count; i++) P.push([bin.readFloatLE(off + i * st), bin.readFloatLE(off + i * st + 4), bin.readFloatLE(off + i * st + 8)]);
    const ia = js.accessors[pr.indices], ibv = js.bufferViews[ia.bufferView], ioff = (ibv.byteOffset ?? 0) + (ia.byteOffset ?? 0);
    const rd = (i: number) => ia.componentType === 5125 ? bin.readUInt32LE(ioff + i * 4) : bin.readUInt16LE(ioff + i * 2);
    const kan = new Map<string, number>(), id = P.map((p, i) => { const k = p.map((v) => v.toFixed(5)).join(","); if (!kan.has(k)) kan.set(k, i); return kan.get(k)!; });
    const E = new Map<string, number>(); for (let t = 0; t < ia.count; t += 3) { const v = [id[rd(t)], id[rd(t + 1)], id[rd(t + 2)]]; for (let e = 0; e < 3; e++) { const x = v[e], y = v[(e + 1) % 3]; const k = x < y ? `${x}_${y}` : `${y}_${x}`; E.set(k, (E.get(k) ?? 0) + 1); } }
    const ramie = (x: number, y: number, z: number) => { const q = [Math.abs(x) - 0.417, y - 1.278, z - 0.088]; const t = q[0] * 0.587 - q[1] * 0.567 + q[2] * 0.578; const x1 = q[0] * 0.404 + q[1] * 0.824 + q[2] * 0.398, x2 = -q[0] * 0.702 + q[2] * 0.713; return { t, r: Math.hypot(x1, x2), a: Math.atan2(x2, x1) }; };
    const NB = 144; let zle = 0, n = 0, min = 9, max = -9;
    for (const zn of [1, -1]) {
      const hem = Array(NB).fill(9);
      for (const [k, c] of E) { if (c !== 1) continue; const [i, j] = k.split("_").map(Number), A = P[i], B = P[j]; if (A[0] * zn < 0.2 || B[0] * zn < 0.2) continue; const qa = ramie(A[0], A[1], A[2]); if (qa.r > 0.2 || qa.t < -0.3) continue;
        for (let s = 0; s <= 40; s++) { const f = s / 40, q = ramie(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f), bb = Math.floor(((q.a + Math.PI) / (2 * Math.PI)) * NB) % NB; hem[bb] = Math.min(hem[bb], q.t); } }
      for (let bb = 0; bb < NB; bb++) { if (hem[bb] >= 9) continue; n++; const al = -Math.PI + (bb + 0.5) * 2 * Math.PI / NB, dd = (brzegRekawa(al) - hem[bb]) * 1000; min = Math.min(min, dd); max = Math.max(max, dd); if (dd < -1 || dd > 5) zle++; }
    }
    ok(n > 200 && zle === 0, `lamówka rękawa: cięcie ${min.toFixed(1)}…${max.toFixed(1)} mm względem brzegu siatki (dopuszczalne −1…5 mm) w ${n} kierunkach (oba rękawy) — ciągła, bez przerw (błędów ${zle})`);
  }
  // ——— A4.4 ławka: wierzch na spodenkach, znaki na odzieży, znaczniki ———
  {
    const U = await import("../../src/ui/ubior3d");
    const ub3 = czytaj("src/ui/ubior3d.ts"), m3 = czytaj("src/ui/three/Mecz3D.tsx");
    const nw = ub3.slice(ub3.indexOf("export function nalozWierzch"), ub3.indexOf("export const ZNAKI_WIERZCHU")), zw = ub3.slice(ub3.indexOf("export function zdejmijWierzch"), ub3.indexOf("export function zdejmijWierzch") + 600);
    ok(/koszulkaPodWierzchem\(rig, true\)/.test(nw) && /znakiWierzchu\(rig, w, herb\)/.test(nw) && /usunZnakiWierzchu\(rig\)/.test(zw) && /koszulkaPodWierzchem\(rig, false\)/.test(zw),
      "wierzch rezerwowego: kurtka/znacznik na spodenkach (nie wpuszczone), znaki naszyte przy założeniu i zdjęte przy wejściu na boisko");
    const k = { rodzaj: "kurtka" as const, kolor: "#c8102e", dodatek: "#fff", herb: true, dlugi: false, rekaw: "dlugi" as const, marka: "Kolos" };
    const p1 = U.planZnakowWierzchu(k, "data:herb"), p2 = U.planZnakowWierzchu({ ...k, rodzaj: "znacznik", herb: false }, "data:herb"), p3 = U.planZnakowWierzchu({ ...k, rodzaj: "parka" }, "data:herb");
    ok(p1.logo === "Kolos" && p1.herb === "data:herb" && p3.logo === "Kolos" && p3.herb === "data:herb" && p2.logo === "Kolos" && p2.herb === null, "znaki: kurtka/parka/bluza — znak producenta (prawa pierś) i herb (lewa); znacznik — znak producenta");
    const wywolania = m3.split("\n").filter((l) => /nalozWierzch\(p\.rig,/.test(l));
    ok(wywolania.length >= 3 && wywolania.every((x) => /uriHerbuKlubu|odzSd\(sdW?\)\?\.herb/.test(x.slice(x.indexOf("nalozWierzch(p.rig,")))), `Mecz3D: każde założenie wierzchu (ławka, wyjście, rozgrzewka: ${wywolania.length}) z herbem klubu`);
    ok(/znacznikiMeczu\([^;]*stroje\.sedzia\.baza/.test(m3) && /pod: zz\.pod, marka: prodKl\[sd\]/.test(m3), "znaczniki ≠ sędzia; znacznik i bluza rozgrzewki w marce producenta z umowy");
  }
  // ——— A4.5 marka od A do Z ———
  {
    const G = await import("../../src/engine/generatorUbioru");
    const { wierzchLawki } = await import("../../src/ui/three/otoczenieMeczu");
    const { producentKlubu } = await import("../../src/engine/generatorReklamStroju/sponsorzyKlubu");
    const U = await import("../../src/ui/ubior3d");
    const src = czytaj("src/engine/generatorUbioru/index.ts"), i0 = src.indexOf("export function markaOdziezyKlubu"), f = src.slice(i0, src.indexOf("\n}", i0));
    ok(i0 > 0 && !/poziom ?\?\?|odzStara|starsza: true/.test(f), "markaOdziezyKlubu: bez wyjątku „starszej kolekcji” — zawsze aktualny producent (każda liga)");
    let zle = 0, n = 0, bezUmowy = 0; const ST = { koszulka: "#c8102e", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#c8102e" };
    for (let poz = 1; poz <= 10; poz++) for (let i = 0; i < 30; i++) {
      const P = producentKlubu(null, { id: `k${poz}-${i}`, nazwa: `Klub Próbny ${poz}-${i}`, poziom: poz }); if (!P) { bezUmowy++; continue; }
      const st = { ...ST, producent: P };
      for (const wiek of [15, 17, 19, 27]) for (const w of [{ temp: -6, opad: "snieg" as const, poziom: poz }, { temp: 8, poziom: poz }, { temp: 20, poziom: poz }]) {
        const os = { id: `o${poz}-${i}-${wiek}`, dna: (poz * 7919 + i * 31 + wiek) >>> 0, wiek };
        for (const rola of ["pole", "bramkarz", "rezerwowy", "rezerwowyBramkarz", "rozgrzewka"] as const) {
          const u = G.ubiorZawodnika(os, w, st, rola); n++;
          const lw = rola === "rezerwowy" ? wierzchLawki(u.wierzch, { lawka: { kurtkiWlasne: poz >= 8, progKurtki: 16 } } as never, os.id, w.temp, [ST.koszulka, ST.dodatek]) : u.wierzch;
          for (const x of [u.termo, u.lajkry, u.spodnieBramkarza, u.rekawiczki?.bramkarskie ? null : u.rekawiczki, u.wierzch, lw]) if (x && (x as { marka?: string }).marka !== P) zle++;
        }
      }
    }
    ok(zle === 0 && bezUmowy === 0, `marka termo, lajkr, spodni bramkarza, rękawiczek, kurtek ławki i znaczników = aktualny producent: Ekstraklasa…klasa C × juniorzy/seniorzy × pogoda × rola (${n} ubiorów): błędów ${zle}, klubów bez umowy sprzętowej ${bezUmowy}`);
    ok(G.zasadaZnacznika({ temp: 8, organizator: "ZPN", poziom: 10 }, "x").znacznik && G.zasadaZnacznika({ temp: 8, organizator: "towarzyski", poziom: 9 }, "y").znacznik, "znaczniki rozgrzewki w każdym klubie (także klasa B/C i sparing)");
    const kit = { koszulka: "#141414", spodenki: "#141414", getry: "#141414", producent: "Arbiter" };
    let zs = 0; for (let i = 0; i < 60; i++) { const o = U.opcjeSedziego3d({ id: `sd${i}`, dna: i * 13 }, { temp: -4 + (i % 10), organizator: "PZPN", poziom: 1 + (i % 10) }, kit); if ((o.termoMarka && o.termoMarka !== "Arbiter") || (o.lajkryMarka && o.lajkryMarka !== "Arbiter") || (o.rekawiceMarka && o.rekawiceMarka !== "Arbiter")) zs++; }
    ok(zs === 0, `sędziowie: termo, lajkry i rękawiczki w marce partnera technicznego kolegium (błędów ${zs})`);
    const { kompletyRozgrywek } = await import("../../src/engine/generatorSedziow/stroje");
    const kr = ["okregowa", "A", "B", "C"].map((sz) => kompletyRozgrywek({ typ: "pzpn", szczebel: sz, zpn: "Mazowiecki ZPN", sezon: 2028 } as never)[0]);
    ok(kr.every((x) => x?.sezonKompletu === 2028), "sędziowie okręgówki i klas A–C w kompletach z aktualnej umowy kolegium (bez starszych kolekcji)");
  }
  // ——— A4.6 zmiana umowy sprzętowej i zmiana klubu menedżera ———
  {
    const G = await import("../../src/engine/generatorUbioru");
    const { producentKlubu } = await import("../../src/engine/generatorReklamStroju/sponsorzyKlubu");
    const { wyjscieDruzyny } = await import("../../src/engine/generatorUbioru/wyjscie");
    const { opcjePostaciSztabu } = await import("../../src/ui/ubiorSztabu3d");
    const klub = { id: "moj", nazwa: "Klub Gracza", poziom: 6 };
    const sp = (nazwa: string, sezonDo: number) => ({ nazwa, typ: "producent" as const, wartosc: 1, sezonDo });
    const przed = { mojKlub: "moj", sezon: 2027, sponsorzy: [sp("Kolos", 2027)] }, po = { mojKlub: "moj", sezon: 2028, sponsorzy: [sp("Kolos", 2027), sp("Sportivo", 2030)] };
    const pA = producentKlubu(przed as never, klub), pB = producentKlubu(po as never, klub);
    const wszystko = (P: string) => { const st = { koszulka: "#1e5bff", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#1e5bff", producent: P }; const m: (string | undefined)[] = [];
      for (const wiek of [15, 18, 26]) for (const rola of ["pole", "bramkarz", "rezerwowy", "rezerwowyBramkarz", "rozgrzewka"] as const) { const u = G.ubiorZawodnika({ id: `z${wiek}${rola}`, dna: wiek * 99, wiek }, { temp: -5, opad: "snieg", poziom: 6 }, st, rola); for (const x of [u.termo, u.lajkry, u.spodnieBramkarza, u.rekawiczki?.bramkarskie ? null : u.rekawiczki, u.wierzch]) if (x) m.push((x as { marka?: string }).marka); }
      const lw = G.lawkaDruzyny({ klubId: "moj", barwy: [st.koszulka, st.dodatek], stroj: st, rywal: { koszulka: "#ffd200", dodatek: "#111111", spodenki: "#111111", getry: "#ffd200" }, sedziowie: ["#141414"], warunki: { temp: -5, poziom: 6 }, szczebel: "okregowa" } as never);
      m.push(lw.marka); m.push(wyjscieDruzyny({ klubId: "moj", klucz: "k", kadra: true, hymn: true }, { temp: 2, poziom: 6 }, st).wierzch?.marka);
      for (const os of lw.sztab) { const o = opcjePostaciSztabu(os.ubior, { marka: lw.marka, herb: "h", nazwa: "Klub" }); if (o.odziez) m.push(o.odziez.marka); }
      return m; };
    const mA = wszystko(pA!), mB = wszystko(pB!);
    ok(pA === "Kolos" && pB === "Sportivo" && mA.every((x) => x === "Kolos") && mB.every((x) => x === "Sportivo") && mA.length === mB.length,
      `zmiana umowy sprzętowej (dzień przed / po): zawodnicy z pola, bramkarze, rezerwowi, juniorzy, rozgrzewka, wyjście, sztab — ${mA.length} elementów ${pA} → ${pB} naraz (marka czytana na żywo z umowy, bez migracji)`);
    let zm = 0, zleAi = 0; const ai = { id: "ai1", nazwa: "Klub Testowy AI", poziom: 9 };
    for (let sz = 2026; sz < 2042; sz++) { const a = producentKlubu({ mojKlub: "x", sezon: sz } as never, ai), b = producentKlubu({ mojKlub: "x", sezon: sz + 1 } as never, ai); if (a && b && a !== b) { zm++; if (!wszystko(b).every((x) => x === b)) zleAi++; } }
    ok(zm > 0 && zleAi === 0, `klub AI klasy B: umowa sprzętowa zmienia się okresowo (${zm} zmian w 16 sezonach), cała odzież w nowej marce od razu`);
    const m3 = czytaj("src/ui/three/Mecz3D.tsx"), us = czytaj("src/ui/ubiorSztabu3d.ts");
    ok(/const odzSd = \(sd: "dom" \| "gosc"\) => \{ const kl = s\.kluby\[m\[sd\]\.klubId\]; return kl \? \{ marka: prodKl\[sd\], herb: uriHerbuKlubu\(kl\)/.test(m3) && /const prodKl = \{ dom: producentKlubu\(s, kd\), gosc: producentKlubu\(s, kg\) \}/.test(m3) && /ubiorSztabuSd\(sd, "trener", kTr === s\.mojKlub \? "trener-moj"/.test(m3) && /export function ubiorSztabuKlubu\(s: StanGry \| null \| undefined, klub: Klub/.test(us),
      "menedżer i trenerzy AI: odzież z klubu, który AKTUALNIE prowadzą (barwy, herb, producent z umowy) — zmiana klubu zmienia wszystko od następnego meczu");
  }
  // ——— A4.7 jakość 1:1 ———
  {
    const m3 = czytaj("src/ui/three/Mecz3D.tsx"), ub3 = czytaj("src/ui/ubior3d.ts"), pm = czytaj("src/ui/three/pilkarzModel.ts");
    const czesci = m3.split("stworzPostac({").slice(1).map((x) => x.slice(0, 1500));
    const osoby = czesci.filter((x) => !/chlopiec-/.test(x.slice(0, 200)) && (/^ \.\.\.wyglad3D\(z/.test(x) || /^[\s\S]{0,400}rola: "trener", osoba/.test(x) || /^[\s\S]{0,400}rola: "sztab", osoba: (`sztab-|id,)/.test(x)));
    ok(osoby.length >= 3 && osoby.every((x) => /model: true/.test(x) && /lekka: ust\.lekka/.test(x.slice(0, 1500))), `Mecz3D: pierwszy skład, rezerwowi, trenerzy i sztab — ten sam model z rigiem i ten sam przełącznik jakości urządzenia (${osoby.length} miejsc)`);
    ok(/lawka\.slice\(0, 7\)\.forEach\(\(id, i\) => posadz\(postac\(id, sd\), sd, i\)\)/.test(m3), "rezerwowi budowani tą samą funkcją co pierwszy skład (postac) — ten sam krój, materiały, numery, nazwiska");
    const rozdz = (t: string, od: string) => { const x = t.slice(t.indexOf(od)); return /c\.width = c\.height = (\d+)/.exec(x)?.[1]; };
    const rW = rozdz(ub3, "function znakiWierzchu"), rS = rozdz(pm, "if (o.odziez && typeof Image");
    ok(!!rW && rW === rS, `znaki producenta i herbu: wierzch rezerwowych ${rW} px = odzież sztabu/menedżera ${rS} px (ta sama rozdzielczość i filtr)`);
    const pliki = ["src/ui/three/pilkarzModel.ts", "src/ui/three/bielizna3d.ts", "src/ui/three/krojStroju.ts", "src/ui/three/wzorStroju.ts", "src/ui/three/teksturaLogo.ts", "src/ui/three/wlosy/wlosyModelu.ts"];
    const deg = pliki.filter((p) => czytaj(p).split("\n").some((l) => !/^\s*(\/\/|\*|\/\*)/.test(l) && /\b(o|opcje|ctx|w)\.(poziom|szczebel|junior|rezerwowy|amator)\b/.test(l)));
    ok(deg.length === 0, `3D bez obniżania jakości wg poziomu ligi, wieku i roli (model, materiały, tekstury, krój)${deg.length ? `: ${deg.join(", ")}` : ""}`);
    const lw = czytaj("src/ui/three/otoczenieMeczu/lawka.ts"), pl = czytaj("src/ui/three/otoczenieMeczu/plan.ts");
    ok(!/KURTKI_WLASNE/.test(lw) && /kurtkiWlasne: false/.test(pl), "ławka klasy A/B/C: klubowa odzież z herbem i marką jak w Ekstraklasie (bez „własnych kurtek”)");
    const zd = czytaj("src/ui/zdjecie/scena3d.ts");
    ok(/odziez: odzSztabu/.test(zd) && /opcjePostaciSztabu\([^;]*odzSztabu\)/.test(zd), "zdjęcie drużyny: sztab ze znakiem producenta, herbem i nazwą klubu jak na meczu");
  }
}
