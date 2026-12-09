// RYSUNEK MASKOTKI edycji (tożsamość edycji, #1162 E): wektorowa postać w stylu maskotek turniejowych — głowa wg typu gatunku
// (kot, psowate, miś, ptak, rogaty, słoń, gad, długouchy), duże oczy, uśmiech, szalik i koszulka w barwach gospodarza z numerem
// roku edycji. Bez tła (przezroczyste), deterministyczne (ta sama maskotka → ten sam SVG). Oryginalne — nie kopiuje żadnej
// prawdziwej maskotki.
import { jasnosc, najkontrastowsza } from "./motywy";
import type { Maskotka } from "./tozsamosc";

const f = (n: number) => (Math.round(n * 100) / 100).toString();
const jasniej = (c: string, a: number) => {
  const x = c.replace("#", ""); const n = parseInt(x.length === 3 ? x.split("").map((z) => z + z).join("") : x.slice(0, 6), 16);
  const m = (v: number) => Math.round(v + (255 - v) * a).toString(16).padStart(2, "0");
  return `#${m((n >> 16) & 255)}${m((n >> 8) & 255)}${m(n & 255)}`;
};

export interface RysunekMaskotki { svg: string; uri: string; w: number; h: number }

/** SVG maskotki (100 × 124). `paleta` — barwy gospodarza (koszulka, szalik), `nr` — numer na koszulce. */
export function rysujMaskotke(m: Maskotka, paleta: string[], nr: string): RysunekMaskotki {
  const K = "#1b1b1f", sw = `stroke="${K}" stroke-width="2.2" stroke-linejoin="round"`;
  const fu = m.futro, pysk = jasniej(fu, jasnosc(fu) > 0.6 ? 0 : 0.55), ucho = jasniej(fu, 0.35);
  const p0 = paleta[0] ?? "#c8102e", p1 = paleta.find((c) => c !== p0) ?? "#ffffff";
  const panda = /panda/.test(m.gatunek);
  let tyl = "", glowa = "", przod = "";
  const cx = 50, cy = 44, R = 25;
  switch (m.typ) {
    case "kot": tyl = `<path d="M28,30 L26,8 L44,22 Z" fill="${fu}" ${sw}/><path d="M72,30 L74,8 L56,22 Z" fill="${fu}" ${sw}/><path d="M30,26 L29,14 L39,22 Z M70,26 L71,14 L61,22 Z" fill="${ucho}"/>`;
      przod = `<path d="M34,52 L18,49 M34,56 L18,58 M66,52 L82,49 M66,56 L82,58" stroke="${K}" stroke-width="1.3"/>`; break;
    case "psowate": tyl = `<path d="M30,32 L22,4 L46,22 Z" fill="${fu}" ${sw}/><path d="M70,32 L78,4 L54,22 Z" fill="${fu}" ${sw}/><path d="M31,26 L27,12 L40,22 Z M69,26 L73,12 L60,22 Z" fill="${ucho}"/>`; break;
    case "mis": tyl = `<circle cx="29" cy="24" r="10" fill="${panda ? K : fu}" ${sw}/><circle cx="71" cy="24" r="10" fill="${panda ? K : fu}" ${sw}/><circle cx="29" cy="24" r="5" fill="${panda ? "#444" : ucho}"/><circle cx="71" cy="24" r="5" fill="${panda ? "#444" : ucho}"/>`; break;
    case "ptak": tyl = `<path d="M50,22 C44,10 46,2 50,0 C54,2 56,10 50,22 Z M44,22 C36,12 34,6 37,3 C42,6 46,14 44,22 Z M56,22 C64,12 66,6 63,3 C58,6 54,14 56,22 Z" fill="${p0}" ${sw}/>`; break;
    case "rogaty": tyl = `<path d="M34,28 C22,24 14,14 18,4 C22,12 28,16 38,20 Z" fill="#efe3c6" ${sw}/><path d="M66,28 C78,24 86,14 82,4 C78,12 72,16 62,20 Z" fill="#efe3c6" ${sw}/><ellipse cx="24" cy="38" rx="9" ry="5" fill="${fu}" ${sw} transform="rotate(-20 24 38)"/><ellipse cx="76" cy="38" rx="9" ry="5" fill="${fu}" ${sw} transform="rotate(20 76 38)"/>`; break;
    case "slon": tyl = `<ellipse cx="22" cy="44" rx="16" ry="20" fill="${fu}" ${sw}/><ellipse cx="78" cy="44" rx="16" ry="20" fill="${fu}" ${sw}/><ellipse cx="22" cy="44" rx="10" ry="13" fill="${ucho}"/><ellipse cx="78" cy="44" rx="10" ry="13" fill="${ucho}"/>`; break;
    case "dlugouchy": tyl = `<ellipse cx="38" cy="14" rx="7" ry="18" fill="${fu}" ${sw} transform="rotate(-12 38 14)"/><ellipse cx="62" cy="14" rx="7" ry="18" fill="${fu}" ${sw} transform="rotate(12 62 14)"/><ellipse cx="38" cy="14" rx="3.5" ry="12" fill="${ucho}" transform="rotate(-12 38 14)"/><ellipse cx="62" cy="14" rx="3.5" ry="12" fill="${ucho}" transform="rotate(12 62 14)"/>`; break;
    case "gad": tyl = `<circle cx="37" cy="26" r="9" fill="${fu}" ${sw}/><circle cx="63" cy="26" r="9" fill="${fu}" ${sw}/>`; break;
  }
  // tułów: koszulka w barwach gospodarza, rękawy, numer
  const nrKol = najkontrastowsza(["#ffffff", "#111111", p1], p0);
  const tulow = `<path d="M26,84 C26,74 34,68 50,68 C66,68 74,74 74,84 L72,122 H28 Z" fill="${p0}" ${sw}/>` +
    `<path d="M26,84 L12,98 L20,106 L30,96 Z M74,84 L88,98 L80,106 L70,96 Z" fill="${p1}" ${sw}/>` +
    `<circle cx="16" cy="104" r="6" fill="${fu}" ${sw}/><circle cx="84" cy="104" r="6" fill="${fu}" ${sw}/>` +
    `<text x="50" y="108" text-anchor="middle" font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900" font-size="22" fill="${nrKol}" stroke="${nrKol === "#111111" ? "#ffffff" : "#111111"}" stroke-width="1.2" paint-order="stroke">${nr}</text>`;
  // głowa
  const gl = m.typ === "gad" ? `<ellipse cx="${cx}" cy="${cy + 2}" rx="${R + 4}" ry="${R - 3}" fill="${fu}" ${sw}/>` : `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${fu}" ${sw}/>`;
  glowa = gl;
  // pysk / dziób / trąba
  let twarz = "";
  if (m.typ === "ptak") twarz = `<path d="M42,52 L58,52 L50,64 Z" fill="#f2a33a" ${sw}/>`;
  else if (m.typ === "slon") twarz = `<path d="M45,50 C44,62 46,72 40,78 C44,80 50,76 53,68 C56,60 56,54 55,50 Z" fill="${fu}" ${sw}/>`;
  else if (m.typ === "psowate") twarz = `<ellipse cx="50" cy="57" rx="12" ry="9" fill="${pysk}" ${sw}/><ellipse cx="50" cy="52" rx="4.5" ry="3.2" fill="${K}"/>`;
  else if (m.typ === "rogaty") twarz = `<ellipse cx="50" cy="57" rx="15" ry="10" fill="${pysk}" ${sw}/><circle cx="44" cy="56" r="2" fill="${K}"/><circle cx="56" cy="56" r="2" fill="${K}"/>`;
  else if (m.typ === "gad") twarz = "";
  else twarz = `<ellipse cx="50" cy="56" rx="11" ry="8" fill="${pysk}" ${sw}/><path d="M46,51 L54,51 L50,55 Z" fill="${m.typ === "kot" ? "#e07a8a" : K}"/>`;
  // oczy (panda — łaty)
  const ey = m.typ === "gad" ? 27 : 40, ex = m.typ === "gad" ? 13 : 9;
  const laty = panda ? `<ellipse cx="${50 - ex}" cy="${ey + 1}" rx="7" ry="8.5" fill="${K}" transform="rotate(20 ${50 - ex} ${ey})"/><ellipse cx="${50 + ex}" cy="${ey + 1}" rx="7" ry="8.5" fill="${K}" transform="rotate(-20 ${50 + ex} ${ey})"/>` : "";
  const oko = (x: number) => `<ellipse cx="${f(x)}" cy="${ey}" rx="5.4" ry="6.4" fill="#ffffff" ${sw}/><circle cx="${f(x + 0.8)}" cy="${ey + 1}" r="3.1" fill="${K}"/><circle cx="${f(x + 1.8)}" cy="${ey - 0.6}" r="1.1" fill="#ffffff"/>`;
  const usmiech = m.typ === "ptak" || m.typ === "slon" ? "" : m.typ === "gad" ? `<path d="M30,48 Q50,62 70,48" fill="none" stroke="${K}" stroke-width="2.4" stroke-linecap="round"/>` : `<path d="M43,61 Q50,67 57,61" fill="none" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/>`;
  const policzki = `<circle cx="33" cy="54" r="3.6" fill="#ff8fa3" opacity="0.55"/><circle cx="67" cy="54" r="3.6" fill="#ff8fa3" opacity="0.55"/>`;
  // szalik w barwach gospodarza (frędzle)
  const szalik = `<path d="M30,66 C40,72 60,72 70,66 L70,73 C60,79 40,79 30,73 Z" fill="${p1}" ${sw}/><path d="M60,74 L64,90 L56,90 L54,76 Z" fill="${p1}" ${sw}/><path d="M56,90 L56,94 M58.5,90 L58.5,94 M61,90 L61,94 M63.5,90 L63.5,94" stroke="${K}" stroke-width="1.2"/>` +
    `<path d="M38,70 L44,72 M48,73 L54,73 M58,72 L64,70" stroke="${p0}" stroke-width="2.4"/>`;
  przod += m.typ === "slon" ? "" : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="124" viewBox="0 0 100 124">${tulow}${tyl}${glowa}${laty}${twarz}${oko(50 - ex)}${oko(50 + ex)}${usmiech}${m.typ === "gad" || m.typ === "ptak" ? "" : policzki}${przod}${szalik}</svg>`;
  return { svg, uri: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg), w: 100, h: 124 };
}
