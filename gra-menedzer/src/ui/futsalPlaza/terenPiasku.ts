// 2.1.19 (sesja 3) — teren piasku areny plażowej: piasek zryty grą (dołki po stopach z wałem wokół, kopki, koleiny), gęściej przy
// bramkach i w środku boiska, poza boiskiem — wydmy i zmarszczki wiatrowe. Przepis 1 plaży wymaga piasku wyrównanego przed meczem
// (głębokość ≥ 40 cm) — nierówności to stan w trakcie gry / po treningach (MODEL wizualny: wielkości i liczba odcisków bez źródła
// liczbowego, opisane w README). Deterministycznie z ziarna areny.
export type Teren = (x: number, z: number) => number;

const los = (z: number) => () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };

export const TEREN = { odciski: 5200, rOdcisku: [0.09, 0.2] as [number, number], glebOdcisku: [0.04, 0.105] as [number, number], kopki: 700, wysKopki: [0.045, 0.13] as [number, number], rKopki: [0.22, 0.62] as [number, number], wydmy: 0.35 };

/** Funkcja wysokości piasku (m) dla areny L × S (ziarno — wariant areny). */
export function terenPiasku(L: number, S: number, ziarno = 1, o: { odciski?: number; kopki?: number } = {}): Teren {
  const r = los(ziarno ^ 0x7e11); const K = 1.0; // komórka siatki przyspieszającej (m)
  const siatka = new Map<number, number[]>(); const dane: number[] = []; // [x, z, r, h, typ]
  const klucz = (i: number, j: number) => (i + 512) * 1024 + (j + 512);
  const dodaj = (x: number, z: number, rr: number, h: number, typ: number) => { const id = dane.length; dane.push(x, z, rr, h, typ);
    for (let i = Math.floor((x - rr * 1.6) / K); i <= Math.floor((x + rr * 1.6) / K); i++) for (let j = Math.floor((z - rr * 1.6) / K); j <= Math.floor((z + rr * 1.6) / K); j++) { const k = klucz(i, j); let a = siatka.get(k); if (!a) siatka.set(k, (a = [])); a.push(id); } };
  // rozkład gry: mieszanka — pola karne (przy bramkach), środek, reszta boiska równomiernie
  const punkt = (): [number, number] => { const u = r();
    if (u < 0.45) { const k = r() < 0.5 ? -1 : 1; return [k * (L / 2 - Math.pow(r(), 1.5) * 10), (r() - 0.5) * (S * 0.7) * Math.pow(r(), 0.5)]; }
    if (u < 0.62) return [(r() - 0.5) * 12, (r() - 0.5) * 12];
    if (u < 0.88) return [(r() - 0.5) * (L + 2), (r() - 0.5) * (S + 2)];
    return [(r() - 0.5) * (L + 11), (r() - 0.5) * (S + 11)]; }; // także poza liniami (rozgrzewka, sędziowie, ławki) — rzadziej
  for (let n = 0; n < (o.odciski ?? TEREN.odciski); n++) { const [x, z] = punkt(); const rr = TEREN.rOdcisku[0] + r() * (TEREN.rOdcisku[1] - TEREN.rOdcisku[0]); dodaj(x, z, rr, -(TEREN.glebOdcisku[0] + r() * (TEREN.glebOdcisku[1] - TEREN.glebOdcisku[0])), 0); }
  for (let n = 0; n < (o.kopki ?? TEREN.kopki); n++) { const [x, z] = punkt(); const rr = TEREN.rKopki[0] + r() * (TEREN.rKopki[1] - TEREN.rKopki[0]); dodaj(x, z, rr, TEREN.wysKopki[0] + r() * (TEREN.wysKopki[1] - TEREN.wysKopki[0]), 1); }
  const f0 = r() * 6.28, f1 = r() * 6.28, f2 = r() * 6.28;
  return (x: number, z: number) => {
    // poza boiskiem: wydmy (łagodne, do ~0,35 m) i zmarszczki wiatrowe (~8 cm długości fali, mm wysokości — w mapie normalnych)
    const dx = Math.max(0, Math.abs(x) - L / 2 - 1), dz = Math.max(0, Math.abs(z) - S / 2 - 1); const poza = Math.min(1, Math.hypot(dx, dz) / 6);
    let h = (Math.sin(x * 0.21 + f0 + Math.sin(z * 0.17 + f1) * 1.4) * 0.6 + Math.sin(z * 0.29 - x * 0.11 + f2) * 0.4) * TEREN.wydmy * poza;
    // całe pole: niewyrównany piasek (fale 1–4 m, kilka cm)
    h += (Math.sin(x * 1.9 + Math.sin(z * 1.1 + f1) * 2) * Math.cos(z * 1.6 + Math.sin(x * 0.8 + f0) * 2) * 0.025 + Math.sin(x * 3.7 - z * 2.9 + f2) * 0.012) * (1 + poza);
    const a = siatka.get(klucz(Math.floor(x / K), Math.floor(z / K)));
    if (a) for (const id of a) { const ox = dane[id], oz = dane[id + 1], rr = dane[id + 2], hh = dane[id + 3], ex = x - ox, ez = z - oz; if (ex * ex + ez * ez > 2.561 * rr * rr) continue; const d = Math.hypot(ex, ez) / rr; if (d > 1.6) continue;
      if (dane[id + 4] === 0) h += d < 1 ? hh * (1 - d * d) * (1 - d * d) : -hh * 0.35 * Math.sin((d - 1) / 0.6 * Math.PI); // dołek + wał wyrzuconego piasku
      else h += d < 1.6 ? hh * Math.exp(-d * d * 2.2) : 0; } // kopka
    return h;
  };
}
