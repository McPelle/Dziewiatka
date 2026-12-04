// Parser ścieżek SVG mapy gry (granice województw w km) na kontury — dla makiety 3D (Mapa3D) i testera.
/** Ścieżka SVG mapy (M/m/L/l/H/h/V/v/Z/z, współrzędne w km) → kontury (tablice punktów). */
export function konturySciezki(d: string): [number, number][][] {
  const out: [number, number][][] = []; let akt: [number, number][] = [];
  let x = 0, y = 0, sx = 0, sy = 0;
  const tok = d.match(/[MmLlHhVvZz]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [];
  let cmd = "M", i = 0;
  const num = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    if (/[A-Za-z]/.test(tok[i])) { cmd = tok[i++]; if (cmd === "Z" || cmd === "z") { if (akt.length > 2) out.push(akt); akt = []; x = sx; y = sy; continue; } }
    switch (cmd) {
      case "M": x = num(); y = num(); if (akt.length > 2) out.push(akt); akt = [[x, y]]; sx = x; sy = y; cmd = "L"; break;
      case "m": x += num(); y += num(); if (akt.length > 2) out.push(akt); akt = [[x, y]]; sx = x; sy = y; cmd = "l"; break;
      case "L": x = num(); y = num(); akt.push([x, y]); break;
      case "l": x += num(); y += num(); akt.push([x, y]); break;
      case "H": x = num(); akt.push([x, y]); break;
      case "h": x += num(); akt.push([x, y]); break;
      case "V": y = num(); akt.push([x, y]); break;
      case "v": y += num(); akt.push([x, y]); break;
      default: i++;
    }
  }
  if (akt.length > 2) out.push(akt);
  return out;
}
