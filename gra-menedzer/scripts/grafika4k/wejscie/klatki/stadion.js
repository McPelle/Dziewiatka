// Klatki ekranu startowego i menu: stadion nocą (2.4.0, EW1). Kolejno: swiatlo.js, potem ten plik (scena.mjs --hash "tempo=1&profil=komputer&szczebel=4&staly=1&noc=1&widzowie=26000&marka=1").
// Bandy: nazwa gry w każdej komórce atlasu LED, przewijanie zatrzymane; murawa ciemniejsza; bez taśmy kinezjologicznej i opasek wylosowanych tej osobie.
await N.p.evaluate(() => {
  window.__trawa = (k) => window.__sc.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) if (/^(murawa4k|zdzbla4k)$/.test(m.name)) { m.userData.ewC ??= m.color.clone(); m.color.copy(m.userData.ewC).multiplyScalar(k); } });
  const A = document.createElement("canvas"); A.width = 4096; A.height = 256; const g = A.getContext("2d"), W = 1024, H = 128;
  for (let i = 0; i < 8; i++) { g.save(); g.translate((i % 4) * W, Math.floor(i / 4) * H); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#0a1d49"); gr.addColorStop(1, "#071334"); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = "#ffce47"; g.fillRect(0, 0, W, 5); g.fillRect(0, H - 5, W, 5); g.textBaseline = "middle"; g.textAlign = "center"; g.font = "900 74px Arial"; g.fillText("DZIEWIĄTKA", W * 0.27, H * 0.54); g.fillStyle = "#e9eef7"; g.font = "800 54px Arial"; g.fillText("PIŁKARSKI ŚWIAT", W * 0.76, H * 0.54); g.restore(); }
  const U = []; window.__sc.traverse((o) => { if (!o.isMesh || o.name !== "bandy") return; for (const m of [].concat(o.material)) { const sh = { uniforms: {}, vertexShader: "", fragmentShader: "" }; try { m.onBeforeCompile(sh, null); } catch { /* same uniformy */ } if (sh.uniforms.uPas) U.push(sh.uniforms); } });
  const led = () => { window.__sc.traverse((o) => { if (o.isMesh && o.name === "bandy") for (const m of [].concat(o.material)) for (const t of [m.map, m.emissiveMap]) if (t && t.image !== A) { t.dispose(); t.image = A; t.offset.set(0, 0); t.needsUpdate = true; } }); for (const u of U) { u.uPas.value = 1; u.uE.value = 0; if (u.uSlotA) u.uSlotA.value = 0; if (u.uSlotB) u.uSlotB.value = 1; } };
  const noc0 = window.__noc; window.__noc = (P) => { const f = noc0(P); return (sc, kam, u, T, narz) => { f(sc, kam, u, T, narz); led(); window.__rdzen.narz.postacie.get(window.__ster)?.g.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) { const w = u.renderer.properties.get(m).uniforms; if (w?.uKiM) w.uKiM.value = 0; } }); }; }; });
const czysc = (k) => N.p.evaluate((k) => { const p = window.__rdzen.narz.postacie.get(window.__ster); window.__buty(window.__ster, "#1d3c86", "#f3f4f6"); p.g.traverse((o) => { if (o.isMesh && /^opaskiP20b/.test(o.name)) o.visible = false; }); window.__trawa(k); }, k);
const st = async (o, P, krok = 14, k = 0.55) => { await N.scenka(o, krok); await czysc(k); await N.p.evaluate((P) => { window.__scenka.rys = window.__noc(P); }, P); };
// tła menu: bez zawodnika, kamera nisko (horyzont na 73% kadru — tak samo stoi kamera w src/ui/obraz3d/ujecieMenu.ts)
await st(`{ sami: true, o: {}, pilka: [9, 0.11, -9], skalaP: 0.62 }`, { b: [0, 0], sw: [[150, -3.6, 6.5, -9], [100, 5.2, 5, -8], [0, -3.6, 2.7, 5.2]], maszty: [700, 300], kib: 0.032 }, 6, 0.9);
await N.zdj("tlo-stadion.png", 2560, 1440, [-0.4, 0.42, 3.4], [-0.3, 1.05, 0], 40); await N.zdj("tlo-stadion-t.png", 1290, 1680, [-0.2, 0.42, 3.4], [-0.1, 1.2, 0], 47);
// start: ślizg na kolanach po golu
const P0 = { b: [0, 0], sw: [[340, -3.6, 6.5, -9], [280, 5.2, 5, -8], [150, -4.6, 2.4, 4.4]], maszty: [650, 140], kib: 0.032 };
await st(`{ sami: true, o: { [h]: { x: 0, z: 0, rot: 0.42, klip: "radoscSlizgKolana", t: 0.95, mina: "gol" } }, pilka: [9, 0.11, -9], skalaP: 0.62 }`, P0);
// całe klęczenie z kolanami: na szerokim ekranie nad napisem (dół postaci na 63% kadru), na telefonie w pionie między wyspą a ukośną krawędzią
await N.zdj("start-stadion.png", 1480, 2160, [-0.32, 0.48, 4.5], [0.0, 0.38, 0], 35); await N.zdj("start-stadion-t.png", 1290, 780, [-0.4, 0.8, 5.0], [0.0, 0.86, 0], 28);
// kafle: bieg z piłką, piłka na „wapnie” przed bramkarzem, światła dachu, trener przy linii
await st(`{ sami: true, o: { [h]: { x: 0, z: 0, rot: 0.3, v: 6.8, mina: "skupienie" } }, pilka: [0.5, 0.11, 1.0], skalaP: 0.62 }`, { ...P0, sw: [[340, -3.6, 6.5, -9], [280, 5.2, 5, -8], [520, -3.0, 2.3, 5.6]] }); // mocne światło z przodu: twarz i nogi czytelne także na małym kaflu; faza biegu zależy od chwili — ręce nie mogą zasłaniać twarzy
await N.zdj("kafel-zawodnik.png", 1320, 750, [-0.15, 0.75, 4.6], [-0.62, 0.86, 0], 26);
const gk = await N.p.evaluate(() => [...window.__rdzen.o.ciala.values()].find((x) => x.bramkarz && x.sd === 0)?.id);
await st(`{ sami: true, o: { ["${gk}"]: { x: 51.4, z: 0.1, rot: -Math.PI / 2, v: 0, mina: "skupienie" } }, pilka: [41.5, 0.11, 0], skalaP: 0.62 }`, { b: [41.5, 0], cy: 0.2, sw: [[200, 7, 7, -5], [120, 6, 5, 6], [95, -6, 3.5, 3]], maszty: [900, 700], kib: 0.035 }, 10, 0.8);
await N.zdj("kafel-mecz.png", 1320, 750, [39.9, 0.30, 0.15], [41.42, 0.235, -0.26], 36);
await st(`{ sami: true, o: {}, pilka: [9, 0.11, -9], skalaP: 0.62 }`, { b: [0, 0], sw: [[0, -3, 6, -9], [0, 5, 5, -8], [0, 3, 3, 6]], maszty: [700, 300], kib: 0.035, dof: 0.35, sm: 7, eksp: 0.5 }, 2);
await N.zdj("kafel-ustawienia.png", 1320, 750, [4, 1.7, 6], [0, 13, -34], 40);
await N.p.evaluate(() => { window.__tren = window.__EW.trener(8, "plaszcz", 3, 48); });
await N.scenka(`{ sami: true, o: {}, pilka: [9, 0.11, -9], skalaP: 0.62, dod: [{ p: window.__tren, x: 0, z: 27.5, rot: Math.PI - 0.3, v: 0, mina: "skupienie", wzrok: { yaw: 0.02, pitch: 0 } }] }`, 14); await N.p.evaluate((P) => { window.__scenka.rys = window.__noc(P); }, { b: [0, 27.5], str: -1, sw: [[430, 3.6, 6.5, 8], [280, -5.2, 5, 7.5], [115, 3.2, 2.5, -4.8]], maszty: [650, 170], kib: 0.035 });
await N.zdj("kafel-menedzer.png", 1320, 750, [0.34, 1.52, 25.2], [0.20, 1.46, 27.5], 24);
