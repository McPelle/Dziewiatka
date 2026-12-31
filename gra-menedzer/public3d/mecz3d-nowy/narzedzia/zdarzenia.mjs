#!/usr/bin/env node
// node narzedzia/zdarzenia.mjs [--co=glowka,wslizg,…] [--hash=…] [--okno=640x360] [--klatek=3] [--katalog=/tmp/mecz3d-zdarzenia] [--limit=170] — zrzuty wybranych chwil meczu z bliska:
// silnik zatrzymuje się w kroku 1/60 s, w którym zdarzenie się zaczyna; potem kolejne klatki co `krok` sekund. Między zdarzeniami gra jest przewijana.
import fs from "node:fs"; import { otworz, UA } from "./przegladarka.mjs";
const arg = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, [w, h] = arg("okno", "640x360").split("x").map(Number), KAT = arg("katalog", "/tmp/mecz3d-zdarzenia"), N = Number(arg("klatek", "3")), t0 = Date.now(), T = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + " s ", ...x); fs.mkdirSync(KAT, { recursive: true });
/** warunek na stan silnika g (zwraca zawodnika, na którego patrzy kamera) i odstęp klatek */
const Z = {
  podanie: ["g.zaw.find(z=>z.a?.r==='kop'&&/podanie|prostopadle/.test(z.a.plan?.typ)&&z.a.t>z.a.kontakt-0.05&&!z.a.zrobione)", 0.08], strzal: ["g.zaw.find(z=>z.a?.r==='kop'&&/strzal|technicznie/.test(z.a.plan?.typ)&&z.a.t>z.a.kontakt-0.06&&!z.a.zrobione)", 0.08],
  glowka: ["g.zaw.find(z=>z.a?.r==='glowka'&&!z.a.zrobione&&z.a.t>z.a.kontakt-0.12&&g.odl(z,g.b.p[0],g.b.p[2])<1.6)", 0.07], wslizg: ["g.zaw.find(z=>z.a?.r==='wslizg'&&z.a.t>0.2)", 0.2], odbior: ["g.zaw.find(z=>z.a?.r==='odbior'&&z.a.t>0.05)", 0.09], faul: ["g.zaw.find(z=>z.a?.r==='upadek'&&z.a.t>0.15)", 0.35], parada: ["g.zaw.find(z=>z.a?.r==='parada'&&z.a.t>0.12)", 0.16],
  chwyt: ["g.zaw.find(z=>z.a?.r==='chwyt'&&z.a.t>0.05)", 0.2], zwod: ["g.zaw.find(z=>z.a?.r==='zwod'&&z.a.t>0.15)", 0.15], klatka: ["g.zaw.find(z=>z.a?.r==='przyjecie'&&z.a.t>0.05)", 0.15], aut: ["g.wzn?.typ==='aut'&&g.wzn.kto.a?.r==='kop'&&g.wzn.kto.a.t>0.25?g.wzn.kto:null", 0.12],
  rozny: ["g.wzn?.typ==='rozny'&&g.wzn.gotowy&&g.t-g.wzn.od>1?{c:{p:[Math.sign(g.wzn.x)*44,0],h:[0,1]},sd:g.wzn.sd,pole:1}:null", 0.5], wolny: ["g.wzn?.typ==='wolny'&&g.wzn.dg<30&&g.wzn.gotowy&&g.t-g.wzn.od>1.2?g.wzn.kto:null", 0.4], karny: ["g.wzn?.typ==='karny'&&g.wzn.gotowy&&g.t-g.wzn.od>1?g.wzn.kto:null", 0.4],
  gol: ["g.faza==='gol'&&g.tFazy>1.6?g.golKto:null", 0.9], srodek: ["g.wzn?.typ==='srodek'&&g.wzn.gotowy?g.wzn.kto:null", 0.4],
}, CO = arg("co", "glowka,wslizg,faul,parada,rozny,aut,gol,klatka,odbior,chwyt").split(",");
const s = await otworz({ hash: "tylko=scena&profil=slaby&" + arg("hash", "para=Legia Warszawa|Jagiellonia Białystok"), ua: UA.iphone, okno: { width: w, height: h } }), p = s.p, brak = new Set(CO);
try {
  await p.evaluate(({ Z, CO }) => {
    const f = Object.fromEntries(CO.map((k) => [k, new Function("g", "return (" + Z[k][0] + ")")])), S = window.__zd = { czekaja: new Set(CO), jest: null, daj: 0, po: 0, krok: 0.1 }; let klatka = 0, stop = -1, opak = null;
    Object.defineProperty(window, "__czasNaKlatke", { configurable: true, get() { klatka++; const od = window.__boisko, u = window.__rdzen; if (!od || !u) return 0.2;
      if (opak !== od) { opak = od; const k0 = od.krok.bind(od); od.krok = (dt) => { if (S.jest && klatka === stop) return; k0(dt); if (!S.jest && od.t > 0.3) for (const k of S.czekaja) { let z = null; try { z = f[k](od.g); } catch (e) { S.blad = k + ": " + e; } if (z) { S.jest = k; stop = klatka; const [x, y] = z.c.p, d = z.pole ? 15 : k === "gol" ? 6.5 : 4.6, kx = od.g.dr[z.sd].kier, fl = od.o.m.polowa === 2 || od.o.m.polowa === 4 ? -1 : 1; S.kam = { poz: [(x - kx * d * 0.75) * fl, z.pole ? 6 : 1.9, (y + d * (y > 26 ? -0.8 : 0.8)) * fl], cel: [(x + kx * 0.6) * fl, z.pole ? 1 : 0.95, y * fl], fov: 45 }; break; } } }; }
      if (!S.jest) { u.narz.kamera = null; return 0.6; } u.narz.kamera = S.kam; if (S.daj > 0) { S.daj--; S.po = 3; return S.krok; } S.po--; return 0.0001; } });
  }, { Z, CO });
  await p.waitForFunction(() => window.__boisko?.t > 0, null, { timeout: 100000 }); T("gra ruszyła"); const LIM = Number(arg("limit", "170")) * 1000;
  while (brak.size && Date.now() - t0 < LIM) {
    const k = await p.waitForFunction(() => window.__zd.jest || (window.__boisko.o.m.koniec && "koniec"), null, { timeout: 60000 }).then((x) => x.jsonValue()); if (k === "koniec") { T("koniec meczu"); break; }
    for (let i = 0; i < N; i++) { await p.evaluate(({ n, krok }) => { __zd.krok = krok; __zd.po = 3; __zd.daj = n; }, { n: i ? 1 : 0, krok: Z[k][1] }); await p.waitForFunction(() => !__zd.daj && __zd.po <= 0, null, { timeout: 30000 }); await p.screenshot({ path: `${KAT}/${k}_${i}.jpg`, type: "jpeg", quality: 82, timeout: 30000 }); }
    brak.delete(k); T(k, await p.evaluate(() => `${__boisko.o.m.min}' ${__boisko.o.m.gd}:${__boisko.o.m.gg}`)); await p.evaluate((x) => { __zd.czekaja.delete(x); __zd.jest = null; }, k);
  }
} catch (e) { T("BŁĄD", String(e).slice(0, 200), await p.evaluate(() => window.__zd?.blad).catch(() => "")); }
T("nie wystąpiło:", [...brak].join(", ") || "—"); console.log("błędy strony:", s.bledy.length, s.bledy.slice(0, 3)); await s.zamknij();
