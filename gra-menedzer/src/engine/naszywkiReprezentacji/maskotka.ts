// RYSUNEK MASKOTKI edycji (tożsamość edycji, #1162 E, GP1): cała postać w stylu maskotek turniejowych — głowa z cechami gatunku
// (grzywa, pręgi, cętki, poroże, dziób, trąba, skorupa…), strój w barwach edycji (koszulka z numerem roku, spodenki, getry, korki),
// piłka w barwach edycji, światłocień z gradientów. Układ, wzór koszulki, nakrycie głowy, mina i poza wynikają z ziarna edycji.
// Bez tła, deterministyczne (ta sama maskotka → ten sam SVG). Oryginalne — nie kopiuje żadnej prawdziwej maskotki.
import { jasnosc, najkontrastowsza } from "./motywy";
import type { Maskotka } from "./tozsamosc";

const f = (n: number) => (Math.round(n * 10) / 10).toString();
const rgb = (c: string) => { const x = c.replace("#", ""); const n = parseInt(x.length === 3 ? x.split("").map((z) => z + z).join("") : x.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
/** Mieszanie z bielą (a > 0) albo z ciemnym granatem (a < 0). */
const ton = (c: string, a: number) => { const d = a > 0 ? [255, 255, 255] : [16, 14, 30], k = Math.abs(a); return "#" + rgb(c).map((v, i) => Math.round(v + (d[i] - v) * k).toString(16).padStart(2, "0")).join(""); };

export interface RysunekMaskotki { svg: string; uri: string; w: number; h: number }

const W = 180, H = 252, CX = 90, CY = 74;
const ell = (x: number, y: number, a: number, b: number, fill: string, r = "") => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(a)}" ry="${f(b)}" fill="${fill}"${r}/>`;
const sc = (d: string, fill: string, r = "") => `<path d="${d}" fill="${fill}"${r}/>`;
/** Kształt i jego lustrzane odbicie względem osi postaci. */
const para = (t: string) => t + `<g transform="translate(${2 * CX} 0) scale(-1 1)">${t}</g>`;

type Cechy = { tyl: string; naGlowie: string; twarz: string; ogon: string; ex: number; ey: number; rx: number; ry: number; usta: boolean; policzki: boolean };

/** Cechy gatunku: uszy, rogi, grzywa, ogon, pysk albo dziób. `fu` — wypełnienie głowy, `F` — kolor sierści, `o` — obrys. */
function cechy(m: Maskotka, F: string, fu: string, o: string, akc: string): Cechy {
  const g = m.gatunek, ciem = ton(F, jasnosc(F) < 0.12 ? 0.22 : -0.42), jas = jasnosc(F) > 0.62 ? "#ffffff" : ton(F, 0.62), roz = "#e98a97", rog = "#e9dcbc", ro = ` stroke="${ton(rog, -0.5)}" stroke-width="1.6" stroke-linejoin="round"`;
  const c: Cechy = { tyl: "", naGlowie: "", twarz: "", ogon: "", ex: 15.5, ey: 68, rx: 41, ry: 37, usta: true, policzki: true };
  const nos = (y: number, k = "#2a1c22") => sc(`M83,${y} C83,${y - 4} 97,${y - 4} 97,${y} C97,${y + 5} 92,${y + 7} 90,${y + 7} C88,${y + 7} 83,${y + 5} 83,${y} Z`, k) + ell(87.4, y - 0.6, 2.2, 1.1, "#ffffff", ' opacity="0.55"');
  const pysk = (y: number, a: number, b: number) => ell(CX, y, a, b, jas, ` stroke="${ton(jas, -0.18)}" stroke-width="1"`);
  switch (m.typ) {
    case "kot": {
      const lew = /lew/.test(g), okr = lew || /tygrys|jaguar|lampart|gepard|pantera|irbis/.test(g);
      if (lew) { const gr = ton(F, -0.38); c.tyl += Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return ell(CX + Math.cos(a) * 45, CY + 1 + Math.sin(a) * 41, 14, 14, i % 2 ? gr : ton(gr, 0.12), o); }).join("") + ell(CX, CY, 47, 44, gr); }
      c.tyl += okr ? para(ell(57, 41, 13, 13, fu, o) + ell(57.5, 42, 7.5, 7.5, roz, ' opacity="0.8"')) : para(sc("M52,56 C46,38 46,22 50,16 C60,20 70,30 76,42 Z", fu, o) + sc("M55,48 C51,38 51,30 53,25 C59,29 65,35 69,42 Z", roz, ' opacity="0.8"'));
      if (/ryś/.test(g)) c.tyl += para(sc("M50,17 L46,4 L54,18 Z", "#241c20")) + para(sc("M54,92 L42,108 L62,103 Z", jas, o));
      if (/tygrys/.test(g)) c.naGlowie += para(sc("M50,66 L64,69 L51,73 Z M51,80 L63,80 L54,86 Z M72,40 L77,51 L69,43 Z", "#241c20")) + sc("M86,37 L90,52 L94,37 Z", "#241c20");
      if (/jaguar|lampart|gepard|irbis|ryś/.test(g)) c.naGlowie += para([[63, 48, 3.4], [73, 43, 2.8], [55, 60, 3], [54, 78, 2.8], [61, 90, 2.4], [82, 41, 2.3]].map(([x, y, r]) => ell(x, y, r, r * 0.8, "none", ` stroke="${/irbis/.test(g) ? "#5b626c" : "#4a3019"}" stroke-width="2.2"`)).join(""));
      c.twarz = para(ell(82, 91, 11, 9, jas)) + ell(CX, 98, 9, 6, jas) + nos(82, lew || okr ? "#3a2226" : "#d8707f") + para(`<path d="M75,90 L46,86 M75,93.5 L47,96" stroke="${ton(jas, -0.5)}" stroke-width="1" opacity="0.7" fill="none"/>`);
      c.ogon = `<path d="M116,170 C146,176 152,150 143,136" fill="none" stroke="${ton(F, -0.45)}" stroke-width="11" stroke-linecap="round"/><path d="M116,170 C146,176 152,150 143,136" fill="none" stroke="${F}" stroke-width="8" stroke-linecap="round"/>` + (lew ? ell(142, 131, 8, 10, ton(F, -0.4), o) : ""); break;
    }
    case "psowate": {
      c.tyl = para(sc("M54,58 C42,36 40,14 44,6 C58,14 72,28 78,42 Z", fu, o) + sc("M57,50 C49,36 47,24 48,17 C57,23 66,32 71,42 Z", roz, ' opacity="0.7"'));
      c.naGlowie = para(sc("M50,80 C54,66 72,68 78,84 C80,96 74,104 66,102 C56,98 50,90 50,80 Z", jas));
      c.twarz = pysk(92, 17, 13) + nos(83); c.ogon = sc("M114,172 C140,186 168,166 158,132 C150,146 136,150 118,156 Z", F, o) + sc("M158,132 C166,150 158,162 150,167 C152,154 150,146 146,143 Z", jas); break;
    }
    case "mis": {
      const panda = /panda/.test(g), u = panda ? "#26242c" : fu;
      c.tyl = para(ell(55, 43, 14.5, 14.5, u, o) + ell(56, 44, 8, 8, panda ? "#4a4752" : ton(F, 0.3)));
      if (panda) c.naGlowie = para(`<ellipse cx="73" cy="71" rx="12" ry="14.5" fill="#26242c" transform="rotate(24 73 71)"/>`);
      if (/leniwiec/.test(g)) c.naGlowie = ell(CX, 78, 33, 27, jas) + para(`<ellipse cx="70" cy="73" rx="14" ry="7.5" fill="${ciem}" transform="rotate(-18 70 73)"/>`);
      if (/goryl/.test(g)) c.naGlowie = sc("M56,70 C56,54 80,52 90,60 C100,52 124,54 124,70 C124,92 110,106 90,106 C70,106 56,92 56,70 Z", ton(F, 0.35));
      c.twarz = pysk(92, 17, 13) + nos(83) + (/bóbr|świstak/.test(g) ? `<rect x="85" y="101" width="10" height="9" rx="2" fill="#ffffff" stroke="#b9b3a4" stroke-width="1"/><path d="M90,101 V110" stroke="#b9b3a4"/>` : "");
      c.ogon = /bóbr/.test(g) ? `<ellipse cx="138" cy="176" rx="24" ry="12" fill="${ton(F, -0.45)}"${o} transform="rotate(-28 138 176)"/>` : ell(122, 170, 9, 9, F, o); break;
    }
    case "ptak": {
      const pioro = (x: number, y: number, k: number, s: number, col: string) => `<path d="M0,0 C-7,-12 -6,-26 0,-34 C6,-26 7,-12 0,0 Z" fill="${col}"${o} transform="translate(${x} ${y}) rotate(${k}) scale(${s})"/>`;
      const drap = /orzeł|bielik|sokół|harpia|kondor|sęp|turul|fregata/.test(g), dl = /żuraw|bocian|łabędź|ibis|kagu|kiwi|pelikan|nandu|ostrygojad|koliber/.test(g), pap = /^ara|tukan|motmot|kwezal|trogon/.test(g);
      const dz = /łabędź|pelikan|ibis/.test(g) ? "#e8643c" : /bocian|ostrygojad/.test(g) ? "#d8322a" : /kiwi|żuraw|nandu/.test(g) ? "#c9b48a" : "#f2a92e", do_ = ` stroke="${ton(dz, -0.45)}" stroke-width="1.6" stroke-linejoin="round"`;
      if (/kogut/.test(g)) { c.tyl = [[-26, 0.9], [-6, 1.08], [14, 1], [34, 0.78]].map(([k, s], i) => pioro(80 + i * 7, 44, k, s, "#e0242e")).join(""); }
      else if (/sowa/.test(g)) { c.tyl = para(sc("M52,54 C46,38 47,24 50,18 C60,26 70,34 76,40 Z", fu, o)); c.naGlowie = para(ell(73, 70, 19, 19, jas, ` stroke="${ciem}" stroke-width="1.4"`)); }
      else if (/kiwi/.test(g)) c.tyl = "";
      else c.tyl = [[-34, 0.72], [-14, 0.95], [6, 1.05], [26, 0.8]].map(([k, s], i) => pioro(78 + i * 8, 44, k, s, i % 2 ? akc : drap ? ton(F, -0.2) : ton(F, 0.15))).join("");
      if (/rajski|koliber|kwezal|ara|trogon|motmot/.test(g)) c.naGlowie += para(sc("M50,72 C52,58 66,56 74,62 C68,72 62,88 60,98 C53,92 49,82 50,72 Z", ton(akc, 0.12), ' opacity="0.9"'));
      if (/żuraw/.test(g)) c.naGlowie += sc("M72,41 C82,34 98,34 108,41 C100,48 80,48 72,41 Z", "#d8262e");
      if (/bielik/.test(g)) c.tyl = [[-34, 0.72], [-14, 0.95], [6, 1.05], [26, 0.8]].map(([k, s], i) => pioro(78 + i * 8, 44, k, s, "#ffffff")).join("");
      if (dl) c.twarz = /kiwi/.test(g) ? sc("M85,80 C87,76 93,76 95,80 C96,96 94,112 89,122 C86,112 84,96 85,80 Z", dz, do_) : sc("M80,82 C84,76 96,76 100,82 C98,94 94,106 90,114 C86,106 82,94 80,82 Z", dz, do_) + `<path d="M82,87 C87,90 93,90 98,87" fill="none" stroke="${ton(dz, -0.45)}" stroke-width="1.4"/>`;
      else if (pap) c.twarz = sc("M74,80 C76,68 104,68 106,80 C108,94 100,108 90,112 C84,106 72,94 74,80 Z", /tukan/.test(g) ? "#f2932e" : "#2b2a33", /tukan/.test(g) ? do_ : o) + sc("M80,78 C84,73 96,73 100,78 C96,81 84,81 80,78 Z", "#ffffff", ' opacity="0.3"');
      else if (drap) c.twarz = sc("M76,82 C80,74 100,74 104,82 C104,90 98,95 95,97 C96,103 93,108 90,111 C87,107 86,102 86,97 C81,94 76,90 76,82 Z", dz, do_) + para(`<path d="M59,57 L80,63" stroke="${ton(F, -0.55)}" stroke-width="4.6" stroke-linecap="round" fill="none"/>`);
      else c.twarz = sc("M77,83 C82,77 98,77 103,83 C98,89 94,91 90,91.5 C86,91 82,89 77,83 Z", dz, do_) + sc("M80,87 C84,93 87,100 90,101 C93,100 96,93 100,87 C96,91 84,91 80,87 Z", ton(dz, -0.18), do_);
      if (/kogut/.test(g)) c.twarz += para(sc("M86,97 C80,100 79,110 84,112 C89,112 90,104 89,97 Z", "#e0242e", o));
      c.usta = false; c.policzki = !drap; c.ogon = [0, 1, 2].map((i) => `<path d="M112,168 C130,${158 + i * 9} 150,${146 + i * 13} 160,${136 + i * 17} C156,${156 + i * 14} 138,${172 + i * 8} 114,${176} Z" fill="${i === 1 ? akc : ton(F, i ? 0.12 : -0.12)}"${o}/>`).join(""); break;
    }
    case "rogaty": {
      const krowa = /żubr|bizon|bawół|jak/.test(g);
      if (/łoś/.test(g)) c.tyl = para(sc("M66,46 C52,42 44,36 38,28 C24,30 10,22 6,6 C14,12 18,12 20,12 L18,-2 L28,10 L32,-4 L38,10 L46,2 C48,18 58,30 72,36 Z", rog, ro));
      else if (/jeleń|huemul/.test(g)) c.tyl = para(`<path d="M70,44 C56,34 48,20 48,2 M58,32 C46,30 36,24 32,12 M51,18 C58,14 62,8 62,-2" fill="none" stroke="${ton(rog, -0.5)}" stroke-width="8.4" stroke-linecap="round"/><path d="M70,44 C56,34 48,20 48,2 M58,32 C46,30 36,24 32,12 M51,18 C58,14 62,8 62,-2" fill="none" stroke="#c9a877" stroke-width="5.4" stroke-linecap="round"/>`);
      else if (/jednorożec/.test(g)) c.tyl = sc("M81,42 L90,-6 L99,42 Z", "#f4cf62", ro) + `<path d="M83,32 L96,26 M85,20 L94,14 M87.5,9 L92,6" stroke="#b98a22" stroke-width="2"/>`;
      else if (/muflon/.test(g)) c.tyl = para(`<path d="M70,44 C44,24 18,44 28,70 C32,82 44,82 46,72" fill="none" stroke="${ton(rog, -0.55)}" stroke-width="15" stroke-linecap="round"/><path d="M70,44 C44,24 18,44 28,70 C32,82 44,82 46,72" fill="none" stroke="#cdb48a" stroke-width="11.5" stroke-linecap="round" stroke-dasharray="0.1 9"/>`);
      else if (krowa) c.tyl = para(sc("M62,52 C44,50 30,40 32,20 C40,30 52,36 70,40 Z", rog, ro));
      else c.tyl = para(sc(/oryks/.test(g) ? "M68,44 C62,24 58,6 58,-8 C66,6 74,24 80,40 Z" : "M68,44 C56,30 52,14 58,0 C62,14 70,28 80,40 Z", "#4d4038", ` stroke="#241c1a" stroke-width="1.6"`));
      c.tyl += para(`<ellipse cx="44" cy="62" rx="15" ry="8" fill="${fu}"${o} transform="rotate(22 44 62)"/><ellipse cx="45" cy="62.5" rx="9" ry="4" fill="${roz}" opacity="0.7" transform="rotate(22 45 62.5)"/>`);
      if (krowa) c.naGlowie = [70, 80, 90, 100, 110].map((x, i) => ell(x, 43 + Math.abs(i - 2) * 2, 9, 9, ciem)).join("") + ell(CX, 49, 16, 8, ciem);
      if (/oryks/.test(g)) c.naGlowie = sc("M82,40 L98,40 L95,66 L85,66 Z", "#4a4038") + para(sc("M58,60 C62,72 64,84 66,94 L72,92 C70,82 68,70 66,60 Z", "#4a4038"));
      if (/jednorożec/.test(g)) c.naGlowie = [66, 76, 104, 114].map((x, i) => ell(x, 42 + (i % 3) * 2, 10, 8, i % 2 ? akc : ton(akc, 0.35))).join("");
      c.twarz = `<path d="M66,92 C66,80 78,77 90,77 C102,77 114,80 114,92 C114,103 104,109 90,109 C76,109 66,103 66,92 Z" fill="${krowa ? ton(F, 0.45) : jas}" stroke="${ton(jas, -0.2)}" stroke-width="1"/>` + para(ell(81, 86.5, 3.1, 2.3, ton(F, -0.6)));
      c.ogon = `<path d="M116,168 C134,170 142,158 146,146" fill="none" stroke="${ton(F, -0.3)}" stroke-width="5" stroke-linecap="round"/>` + ell(147, 142, 5, 8, ciem); break;
    }
    case "slon": {
      c.tyl = para(sc("M60,46 C38,26 8,38 8,68 C8,96 28,112 46,104 C56,98 60,88 60,78 Z", fu, o) + sc("M54,54 C38,40 18,48 18,69 C18,88 30,98 42,94 C50,88 53,80 53,72 Z", ton(roz, 0.25), ' opacity="0.75"'));
      c.twarz = sc("M77,78 C80,72 100,72 103,78 C104,92 104,104 100,116 C97,126 86,130 78,124 C74,120 77,114 82,116 C87,118 88,112 87,106 C83,98 76,90 77,78 Z", fu, o) + `<path d="M84,88 C90,90 96,90 101,88 M86,97 C91,99 96,99 101,97 M88,106 C92,108 96,108 100,106" fill="none" stroke="${ton(F, -0.35)}" stroke-width="1.4"/>` + para(sc("M72,96 C68,104 64,108 58,109 C62,103 64,98 65,93 Z", "#fffbf0", ro));
      c.usta = false; c.ogon = `<path d="M116,168 C132,172 138,164 142,154" fill="none" stroke="${F}" stroke-width="5" stroke-linecap="round"/>`; break;
    }
    case "dlugouchy": {
      if (/pszczoła/.test(g)) { c.tyl = para(`<path d="M76,44 C70,26 62,16 52,12" fill="none" stroke="#2a2420" stroke-width="3.4" stroke-linecap="round"/>` + ell(51, 11, 5.5, 5.5, "#2a2420")); c.naGlowie = sc("M54,54 C66,42 114,42 126,54 L128,61 C112,51 68,51 52,61 Z", "#2a2420"); }
      else if (/koń|zebra/.test(g)) {
        c.tyl = para(sc("M62,48 C52,34 52,18 56,8 C66,16 74,28 78,42 Z", fu, o) + sc("M64,42 C58,33 58,24 60,18 C65,24 70,32 73,40 Z", roz, ' opacity="0.7"'));
        c.naGlowie = [74, 83, 92, 101, 108].map((x, i) => `<path d="M${x},34 C${x - 8},46 ${x - 5},58 ${x + 2},${62 - i * 2} C${x + 8},52 ${x + 10},42 ${x},34 Z" fill="${/zebra/.test(g) ? "#26242c" : ciem}"/>`).join("");
        if (/zebra/.test(g)) c.naGlowie += para(sc("M50,64 L66,68 L51,73 Z M51,80 L64,81 L55,88 Z M58,50 L70,57 L62,47 Z", "#26242c"));
      } else {
        const kr = /lama|wikunia|kangur/.test(g);
        c.tyl = para(kr ? `<ellipse cx="60" cy="26" rx="10" ry="25" fill="${fu}"${o} transform="rotate(-20 60 26)"/><ellipse cx="60.5" cy="27" rx="5" ry="17" fill="${roz}" opacity="0.7" transform="rotate(-20 60 27)"/>` : `<ellipse cx="66" cy="16" rx="11" ry="33" fill="${fu}"${o} transform="rotate(-10 66 16)"/><ellipse cx="66.5" cy="18" rx="5.5" ry="24" fill="${roz}" opacity="0.7" transform="rotate(-10 66 18)"/>`);
        if (/lama|wikunia/.test(g)) c.naGlowie = [70, 80, 90, 100, 110].map((x, i) => ell(x, 42 + Math.abs(i - 2) * 2.4, 10, 9.5, ton(F, 0.35), ` stroke="${ton(F, -0.15)}" stroke-width="0.9"`)).join("");
      }
      c.twarz = pysk(92, 18, 13) + (/koń|zebra|lama|wikunia/.test(g) ? para(ell(83, 88, 2.8, 2.1, ton(F, -0.6))) : nos(83)); if (/zając/.test(g)) c.twarz += `<rect x="85" y="101" width="10" height="8" rx="2" fill="#ffffff" stroke="#b9b3a4"/><path d="M90,101 V109" stroke="#b9b3a4"/>`;
      c.ogon = /kangur/.test(g) ? `<path d="M112,168 C142,196 160,188 166,176 C150,182 138,164 122,154 Z" fill="${F}"${o}/>` : /koń|zebra/.test(g) ? sc("M114,164 C140,160 154,176 150,200 C142,186 128,180 114,176 Z", ciem, o) : ell(121, 170, 10, 10, ton(F, 0.4), o); break;
    }
    case "gad": {
      c.rx = 45; c.ry = 33; c.ey = 52; c.ex = 21; const delf = /delfin/.test(g);
      if (/żółw/.test(g)) c.ogon = ell(CX, 146, 47, 44, ton(F, -0.38), o) + ell(CX, 145, 40, 37, ton(F, -0.1)) + `<path d="M58,120 L122,120 M50,146 H130 M58,172 L122,172" stroke="${ton(F, -0.4)}" stroke-width="3"/>`;
      if (/smok|legwan|waran|krokodyl/.test(g)) c.tyl = [66, 78, 90, 102, 114].map((x, i) => sc(`M${x - 8},46 L${x},${22 + Math.abs(i - 2) * 6} L${x + 8},46 Z`, /smok/.test(g) ? "#f2b52e" : ton(F, 0.28), o)).join("");
      if (/smok/.test(g)) c.ogon += para(sc("M52,132 C30,108 12,106 2,114 C12,120 10,130 8,140 C18,136 24,142 26,152 C34,146 44,148 54,154 Z", ton(F, -0.25), o));
      if (/aksolotl/.test(g)) c.tyl = para([-34, -8, 18].map((k) => `<path d="M0,0 C-10,-6 -26,-8 -36,-2 C-26,6 -10,8 0,6 Z" fill="#d8527a"${o} transform="translate(52 ${78 + k * 0.45}) rotate(${-k})"/>`).join(""));
      if (delf) { c.ey = 66; c.ex = 19; c.rx = 41; c.tyl = sc("M78,42 C82,22 98,12 110,12 C102,24 102,34 104,44 Z", F, o); c.twarz = `<path d="M66,90 C70,80 110,80 114,90 C112,104 102,110 90,110 C78,110 68,104 66,90 Z" fill="${jas}"/><path d="M68,92 C80,100 100,100 112,92" fill="none" stroke="${ton(F, -0.5)}" stroke-width="2.2" stroke-linecap="round"/>`; c.usta = false; }
      else { c.tyl += para(ell(69, 47, 16, 16, fu, o)); c.naGlowie = ell(CX, 94, 33, 12, jas, ' opacity="0.75"'); c.twarz = para(ell(83, 76, 1.9, 1.4, ton(F, -0.6))); if (/krokodyl|waran/.test(g)) c.twarz += [66, 78, 102, 114].map((x) => sc(`M${x - 4},${91 + (Math.abs(x - 90) < 15 ? 3 : 0)} L${x},${99} L${x + 4},${91 + (Math.abs(x - 90) < 15 ? 3 : 0)} Z`, "#ffffff")).join(""); }
      if (!c.ogon) c.ogon = `<path d="M112,166 C140,184 160,172 164,150 C152,160 138,156 122,148 Z" fill="${ton(F, -0.08)}"${o}/>`;
      break;
    }
  }
  return c;
}

/** Wzór koszulki (pole x 58–122, y 112–170, przycięty do tułowia). */
function wzorKoszulki(w: number, b: string, c: string): string {
  switch (w) {
    case 1: return [64, 80, 96, 112].map((x) => `<rect x="${x}" y="108" width="8" height="66" fill="${b}"/>`).join("");
    case 2: return [120, 136, 152].map((y) => `<rect x="40" y="${y}" width="100" height="8" fill="${b}"/>`).join("");
    case 3: return `<path d="M52,104 L76,104 L132,164 L132,184 L122,184 Z" fill="${b}"/><path d="M50,108 L122,186" stroke="${c}" stroke-width="2.4"/>`;
    case 4: return `<rect x="90" y="104" width="50" height="72" fill="${b}"/>`;
    case 5: return `<path d="M40,122 L90,146 L140,122 V134 L90,158 L40,134 Z" fill="${b}"/>`;
    case 6: return [0, 1, 2, 3].flatMap((i) => [0, 1, 2, 3].map((j) => ((i + j) % 2 ? "" : `<rect x="${56 + i * 17}" y="${106 + j * 17}" width="17" height="17" fill="${b}" opacity="0.85"/>`))).join("");
    case 7: return `<path d="M40,158 C60,146 76,170 96,158 S128,148 142,156 V180 H40 Z" fill="${b}"/><path d="M40,152 C60,140 76,164 96,152 S128,142 142,150" stroke="${c}" stroke-width="3" fill="none"/>`;
  }
  return `<rect x="40" y="160" width="100" height="5" fill="${b}"/>`;
}
/** Nakrycie głowy kibica (nie przy grzebieniu koguta i wysokich rogach pojedynczych). */
function nakrycie(n: number, a: string, b: string, o: string, y: number): string {
  const t = (d: string, k: string) => `<path d="${d}" fill="${k}"${o}/>`;
  const s = n === 1 ? t("M50,58 C62,45 118,45 130,58 L131,67 C116,55 64,55 49,67 Z", a) + `<path d="M50,62.5 C64,50.5 116,50.5 130,62.5" stroke="${b}" stroke-width="2.4" fill="none"/>`
    : n === 2 ? t("M56,50 C56,20 124,20 124,50 C108,43 72,43 56,50 Z", a) + t("M58,49 C76,40 118,42 146,58 C136,62 120,58 104,55 C88,52 70,52 58,49 Z", b) + ell(CX, 27, 3.4, 2.4, b) + `<path d="M90,28 V44" stroke="${b}" stroke-width="1.6"/>`
      : n === 3 ? t("M62,44 C62,14 118,14 118,44 Z", a) + t("M61,36 H119 V44 H61 Z", b) + t("M36,50 C54,36 126,36 144,50 C126,58 54,58 36,50 Z", a)
        : n === 4 ? t("M55,50 C54,14 126,14 125,50 Z", a) + [66, 82, 98, 114].map((x) => `<path d="M${x},${x === 66 || x === 114 ? 32 : 25} V44" stroke="${b}" stroke-width="5"/>`).join("") + t("M52,43 C70,37 110,37 128,43 V55 C110,48 70,48 52,55 Z", b) + ell(CX, 17, 9, 9, b, o)
          : "";
  return s ? `<g transform="translate(0 ${y})">${s}</g>` : "";
}
/** Piłka w barwach edycji (środek x, y, promień r). */
function pilka(id: string, x: number, y: number, r: number, a: string, b: string): string {
  const pt = (k: number, q: number) => `${f(Math.cos(k) * q)},${f(Math.sin(k) * q)}`, K5 = [0, 1, 2, 3, 4].map((i) => -Math.PI / 2 + (i * 2 * Math.PI) / 5);
  return `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#ffffff" stroke="#23222b" stroke-width="1.6"/><clipPath id="${id}p"><circle r="${r - 0.8}"/></clipPath><g clip-path="url(#${id}p)">` +
    `<path d="M${K5.map((k) => pt(k, r * 0.42)).join(" L")} Z" fill="${a}"/>` + K5.map((k) => `<path d="M${pt(k, r * 0.42)} L${pt(k, r * 0.7)}" stroke="#3a3944" stroke-width="1.1"/><path d="M${pt(k - 0.36, r * 1.05)} L${pt(k - 0.24, r * 0.74)} L${pt(k, r * 0.66)} L${pt(k + 0.24, r * 0.74)} L${pt(k + 0.36, r * 1.05)} Z" fill="${b}"/>`).join("") +
    `</g><circle r="${r}" fill="url(#${id}c)"/></g>`;
}

/** SVG maskotki (180 × 252). `paleta` — barwy gospodarza (koszulka, dodatki, piłka), `nr` — numer na koszulce. */
export function rysujMaskotke(m: Maskotka, paleta: string[], nr: string): RysunekMaskotki {
  const z = m.ziarno ?? 0, id = `m${(z % 1679616).toString(36)}${nr}`;
  const p0 = paleta[0] ?? "#c8102e", p1 = paleta.find((c) => c !== p0) ?? "#ffffff", p2 = paleta.find((c) => c !== p0 && c !== p1) ?? (jasnosc(p0) > 0.5 ? "#1d2333" : "#ffffff");
  const F = m.futro, o = ` stroke="${jasnosc(F) > 0.7 ? "#8d8f9c" : ton(F, -0.58)}" stroke-width="1.8" stroke-linejoin="round"`, os = ` stroke="${ton(p0, jasnosc(p0) > 0.7 ? -0.42 : -0.5)}" stroke-width="1.8" stroke-linejoin="round"`;
  const od = ` stroke="#23222b" stroke-width="1.6" stroke-linejoin="round"`, fu = `url(#${id}f)`;
  const akc = p0 === "#ffffff" ? p1 : p0;
  const c = cechy(m, F, fu, o, akc);
  const wz = z % 8, czapkaN = (z >>> 5) % 5, mina = (z >>> 9) % 3, poza = (z >>> 12) % 3, szal = (z >>> 15) % 3 === 0, spod = (z >>> 18) % 2 ? p1 : p0, brew = (z >>> 20) % 3;
  const defs = `<defs><radialGradient id="${id}f" cx="0.38" cy="0.28" r="0.85"><stop offset="0" stop-color="${ton(F, 0.24)}"/><stop offset="0.55" stop-color="${F}"/><stop offset="1" stop-color="${ton(F, -0.24)}"/></radialGradient>` +
    `<radialGradient id="${id}c" cx="0.35" cy="0.28" r="0.8"><stop offset="0" stop-color="#ffffff" stop-opacity="0.35"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#0b0a18" stop-opacity="0.34"/></radialGradient>` +
    `<linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0.35"><stop offset="0" stop-color="#ffffff" stop-opacity="0.22"/><stop offset="0.45" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#0b0a18" stop-opacity="0.3"/></linearGradient>` +
    `<clipPath id="${id}t"><path d="${TULOW}"/></clipPath></defs>`;
  // nogi: noga, getra w barwach, but z podeszwą
  const but = najkontrastowsza([p0, "#f4f4f6", "#20222c"], p1);
  const noga = sc("M69,184 L68,206 L84,206 L86,184 Z", fu, o) + sc("M67,200 C67,197 86,197 86,200 L85,224 H69 Z", p1, od) + `<path d="M67.6,204.5 H85.6" stroke="${p0}" stroke-width="3.2"/>` +
    sc("M68,222 C68,218 86,218 87,223 L87,234 C87,238 84,239 80,239 H52 C46,239 46,231 52,229 C60,227 64,226 68,222 Z", but, od) + `<path d="M48,236.4 H87" stroke="#20222c" stroke-width="3.6" stroke-linecap="round"/><path d="M61,229.5 L66,233 M66,226.5 L71,230.5" stroke="${najkontrastowsza(["#ffffff", "#20222c"], but)}" stroke-width="1.8" stroke-linecap="round"/>`;
  const spodenki = `<path d="M61,166 H119 L124,193 C114,198 100,197 94,194 L90,182 L86,194 C80,197 66,198 56,193 Z" fill="${spod}"${od}/><path d="M61,166 H119 L124,193 C114,198 100,197 94,194 L90,182 L86,194 C80,197 66,198 56,193 Z" fill="url(#${id}s)"/><path d="M63,170 L59,193 M117,170 L121,193" stroke="${spod === p0 ? p1 : p0}" stroke-width="3.2"/>`;
  // tułów z wzorem, cieniem i kołnierzem
  const nrKol = najkontrastowsza(["#ffffff", "#14161f"], wz === 6 || wz === 1 || wz === 2 || wz === 4 ? ton(p0, 0) : p0), nrOb = nrKol === "#ffffff" ? "#14161f" : "#ffffff";
  const tulow = `<path d="${TULOW}" fill="${p0}"/><g clip-path="url(#${id}t)">${wzorKoszulki(wz, p1, p2)}<rect x="40" y="100" width="100" height="80" fill="url(#${id}s)"/></g><path d="${TULOW}" fill="none"${os}/>` +
    `<text x="90" y="158" text-anchor="middle" font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900" font-size="${nr.length > 2 ? 20 : 31}" fill="${nrKol}" stroke="${nrOb}" stroke-width="3.4" paint-order="stroke" stroke-linejoin="round">${nr}</text>`;
  // ręka: rękaw, ramię, dłoń (rysowana po lewej stronie, prawa — odbicie)
  const reka = (typ: 0 | 1 | 2) => {
    const d = typ === 0 ? "M62,122 C46,128 36,142 32,154" : typ === 1 ? "M62,122 C44,122 30,108 26,90" : "M62,122 C44,130 42,144 54,154";
    const [hx, hy] = typ === 0 ? [31, 159] : typ === 1 ? [25, 83] : [60, 157];
    const palce = typ === 1 ? [-30, -8, 14].map((k) => `<ellipse cx="${hx}" cy="${hy - 10}" rx="4" ry="7.5" fill="${fu}"${o} transform="rotate(${k} ${hx} ${hy})"/>`).join("") + `<ellipse cx="${hx + 9}" cy="${hy + 1}" rx="6.5" ry="3.8" fill="${fu}"${o} transform="rotate(-24 ${hx + 9} ${hy})"/>` : "";
    const rk = typ === 1 ? "M70,112 C56,108 44,110 38,116 L43,130 C52,128 60,132 68,136 Z" : "M70,112 C56,112 46,120 41,131 L53,141 C58,134 64,132 70,132 Z";
    return `<path d="${d}" fill="none" stroke="${ton(F, jasnosc(F) > 0.7 ? -0.4 : -0.58)}" stroke-width="15" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${F}" stroke-width="11.6" stroke-linecap="round"/>${palce}` + ell(hx, hy, 9.5, 9, fu, o) + sc(rk, p1, od) + `<path d="${typ === 1 ? "M39.5,117.5 L44,129" : "M42.5,130.5 L53.5,139"}" stroke="${p0}" stroke-width="3"/>`;
  };
  const lustro = (t: string) => `<g transform="translate(${2 * CX} 0) scale(-1 1)">${t}</g>`;
  // poza: 0 — macha i trzyma piłkę, 1 — ręka na biodrze, piłka przy nodze, 2 — obie ręce w górze, piłka przy nodze
  const lewa = reka(poza === 0 ? 1 : poza === 1 ? 2 : 1), prawa = lustro(reka(poza === 2 ? 1 : 0));
  const pil = poza === 0 ? pilka(id, 152, 166, 17, p0 === "#ffffff" ? p1 : p0, p1 === "#ffffff" ? p2 === "#ffffff" ? p0 : p2 : p1) : pilka(id, 138, 222, 19, p0 === "#ffffff" ? p1 : p0, p1 === "#ffffff" ? p2 === "#ffffff" ? p0 : p2 : p1);
  // oczy, brwi, usta
  const teczowka = ["#5a3a1e", "#2f6f9f", "#3f7d3a", "#8a5a12"][(z >>> 22) % 4], ex = c.ex, ey = c.ey;
  const oko = para(ell(CX - ex, ey, 9.6, 11.4, "#ffffff", od) + ell(CX - ex + 1.4, ey + 1.2, 6.2, 7.4, teczowka) + ell(CX - ex + 1.6, ey + 1.6, 3.8, 4.8, "#14121a") + ell(CX - ex + 3.6, ey - 2.4, 2.3, 2.7, "#ffffff") + ell(CX - ex - 0.6, ey + 4.4, 1.2, 1.3, "#ffffff", ' opacity="0.8"'));
  const by = ey - 16, brwi = m.typ === "gad" || /oryks|panda/.test(m.gatunek) ? "" : para(`<path d="${brew === 0 ? `M${CX - ex - 9},${by + 2} Q${CX - ex},${by - 4} ${CX - ex + 8},${by + 1}` : brew === 1 ? `M${CX - ex - 9},${by - 1} L${CX - ex + 8},${by + 2.4}` : `M${CX - ex - 8},${by + 2.6} L${CX - ex + 8},${by - 1.4}`}" fill="none" stroke="${jasnosc(F) > 0.7 ? "#70727e" : ton(F, -0.6)}" stroke-width="3" stroke-linecap="round"/>`);
  const ny = m.typ === "gad" ? 84 : 94, sz = m.typ === "gad" ? 22 : 10;
  const usta = !c.usta ? "" : mina === 0 ? `<path d="M${CX - sz},${ny} Q${CX},${ny + 5} ${CX + sz},${ny} Q${CX + sz * 0.7},${ny + 12} ${CX},${ny + 12.6} Q${CX - sz * 0.7},${ny + 12} ${CX - sz},${ny} Z" fill="#7a1f2b" stroke="#2a1218" stroke-width="1.5" stroke-linejoin="round"/><path d="M${CX - sz * 0.5},${ny + 9.6} Q${CX},${ny + 5.6} ${CX + sz * 0.5},${ny + 9.6} Q${CX},${ny + 13} ${CX - sz * 0.5},${ny + 9.6} Z" fill="#f0808c"/>`
    : mina === 1 ? `<path d="M${CX - sz},${ny} Q${CX},${ny + 11} ${CX + sz},${ny}" fill="none" stroke="#2a1218" stroke-width="2.4" stroke-linecap="round"/>`
      : `<path d="M${CX - sz},${ny + 1} Q${CX - 2},${ny + 9} ${CX + sz + 2},${ny - 2}" fill="none" stroke="#2a1218" stroke-width="2.4" stroke-linecap="round"/><path d="M${CX + sz},${ny - 4} q3,1.6 3.6,4.6" fill="none" stroke="#2a1218" stroke-width="1.8" stroke-linecap="round"/>`;
  const pol = c.policzki ? para(ell(59, 86, 6.4, 4.2, "#ff7d92", ' opacity="0.34"')) : "";
  const farba = (z >>> 24) % 3 === 0 ? para(`<path d="M52,82 L62,84" stroke="${p0}" stroke-width="3.4" stroke-linecap="round"/><path d="M52.6,87.6 L62,88.6" stroke="${p1}" stroke-width="3.4" stroke-linecap="round"/>`) : "";
  const glowa = `<ellipse cx="${CX}" cy="${CY}" rx="${c.rx}" ry="${c.ry}" fill="${fu}"${o}/>` + (jasnosc(F) < 0.9 ? `<ellipse cx="${CX - 13}" cy="${CY - 24}" rx="15" ry="6.5" fill="#ffffff" opacity="0.16" transform="rotate(-18 ${CX - 13} ${CY - 24})"/>` : "");
  const bezCzapki = m.typ === "gad" || /kogut|jednorożec|żubr|bizon|bawół|jak|lama|wikunia|koń|zebra|żuraw|pszczoła|sowa/.test(m.gatunek) && czapkaN > 1;
  const cz = nakrycie(bezCzapki ? (m.typ === "gad" ? 0 : 1) : czapkaN, akc, p1 === akc ? p2 : p1, od, 0);
  const szalik = szal ? sc("M62,106 C74,116 106,116 118,106 L121,117 C106,128 74,128 59,117 Z", p1, od) + sc("M108,117 L118,114 L124,136 L114,139 Z", p1, od) + `<path d="M66,110 L70,121 M80,114 L81,125 M97,114.6 L96,125.6 M112,110.6 L110,121.6 M111,127 L121,124" stroke="${p0}" stroke-width="4"/>` + `<path d="M115.5,139 L116.8,143.6 M118.8,138 L120,142.6 M122.2,137 L123.4,141.6" stroke="${p1}" stroke-width="2.4"/>`
    : `<path d="M74,109 C80,117 100,117 106,109 L109,113 C102,122.6 78,122.6 71,113 Z" fill="${p1}"${od}/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 -8 ${W} ${H}">${defs}${ell(CX, 239, 50, 4.6, "#10121c", ' opacity="0.22"')}${c.ogon}${poza === 1 ? "" : lewa}${prawa}${para(noga)}${spodenki}${tulow}${poza === 1 ? lewa : ""}${szalik}${c.tyl}${glowa}${c.naGlowie}${pol}${farba}${c.twarz}${oko}${brwi}${usta}${cz}${pil}</svg>`;
  return { svg, uri: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg), w: W, h: H };
}
const TULOW = "M64,110 C74,106 106,106 116,110 C121,114 122,122 121,132 L120,170 C106,175 74,175 60,170 L59,132 C58,122 59,114 64,110 Z";
