// Silnik ruchu 1.7 — pęd całego ciała w akcjach z kontaktem z murawą (wślizg, upadek po faulu). Klipy są „w miejscu”
// (miednica przesuwa się w nich najwyżej ~0,4 m), więc ruch postaci po boisku nadaje scena. Dawniej: przy wślizgu ciało dalej
// sterowało do celu z prędkością biegu — także w fazie wstawania (klęczący zawodnik „jechał” po trawie), a po faulu
// biegnący zatrzymywał się w miejscu w jednej klatce i padał pionowo. Teraz profil prędkości wzdłuż kierunku z chwili
// rozpoczęcia akcji, w fazach klipu:
//   • wślizg: wybicie (utrzymanie prędkości, min. 4 m/s), ślizg po trawie z tarciem μ≈0,75 (≈7,4 m/s²), w fazie wstawania stoi;
//   • upadek: ciało leci z pędem i hamuje wykładniczo (τ≈0,22 s → ok. 1,3 m przy 6 m/s), potem leży bez ruchu.
// Moduł czysty (bez three.js) — testowany w scripts/silnik-ruchu/tester.ts, wspólny dla meczu oglądanego i meczu z oczu zawodnika.

export type RodzajPedu = "wslizg" | "upadek";
export interface Ped { rodzaj: RodzajPedu; t: number; v0: number; kx: number; kz: number; v: number }

const TARCIE = 0.75 * 9.81; // ciało (biodro, udo) na trawie: μ ≈ 0,7–0,8

/** Nowy pęd: prędkość (vx, vz) w chwili rozpoczęcia akcji; kierunek z ruchu, a przy prawie stojącym — z obrotu ciała `kat`. */
export function nowyPed(rodzaj: RodzajPedu, vx: number, vz: number, kat: number): Ped {
  const v0 = Math.hypot(vx, vz), kx = v0 > 0.5 ? vx / v0 : Math.sin(kat), kz = v0 > 0.5 ? vz / v0 : Math.cos(kat);
  return { rodzaj, t: 0, v0, kx, kz, v: rodzaj === "wslizg" ? Math.max(v0, 4) : v0 };
}

/** Krok pędu: zwraca przesunięcie [dx, dz] w tym kroku. `dl` — długość klipu akcji [s] (fazy wślizgu skalowane z klipem). */
export function krokPedu(p: Ped, dt: number, dl = 1.3): [number, number] {
  if (dt <= 0) return [0, 0];
  const t0 = p.t; p.t += dt;
  if (p.rodzaj === "wslizg") {
    const odbicie = 0.22 * dl, wstaje = 0.72 * dl;
    if (p.t <= odbicie) p.v = Math.max(p.v0, 4); // wybicie z nogi: bez hamowania
    else if (t0 < wstaje) p.v = Math.max(0, p.v - TARCIE * dt); // ślizg: tarcie o murawę
    else p.v = Math.max(0, p.v - 4 * TARCIE * dt); // wstawanie przez kolano: resztka pędu gaśnie szybko
  } else p.v *= Math.exp(-dt / 0.22);
  if (p.v < 0.05) p.v = 0;
  return [p.kx * p.v * dt, p.kz * p.v * dt];
}
