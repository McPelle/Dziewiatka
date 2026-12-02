# Generator rekwizytów kibiców: atlas flag na drzewcach (4 klatki łopotania × 4 wzory) i flag wywieszanych na płocie
# (8 wzorów, z fałdami i ugięciem) — jako MASKI DO BARWIENIA: R = cieniowanie tkaniny (fałdy, łopot), G = udział barwy 1,
# B = udział barwy 2, A = krycie. Kolory klubu nakłada shader (src/ui/three/zasoby/flagi.ts) — jeden atlas na wszystkie kluby.
# Wynik: src/ui/three/zasoby/flagiDane.ts (WebP 1024×512 bezstratny alfa).
import os, math
import numpy as np
from PIL import Image
from wspolne import rng, szum, do_u8, webp, data_url, zapisz_ts, podglad, ZASOBY_3D

S = 4  # nadpróbkowanie


def wzor_flagi(k, u, v):
    """Udział barwy 2 (0/1) w punkcie (u, v) płótna — proste, „kibicowskie” układy bez herbów."""
    if k == 0: return (v > 0.5).astype(np.float32)                         # pół na pół poziomo
    if k == 1: return ((u > 1 / 3) & (u < 2 / 3)).astype(np.float32)       # trzy pionowe pasy
    if k == 2: return (np.abs(u - v) < 0.18).astype(np.float32)            # ukośny pas
    return (((u - 0.5) * 1.5) ** 2 + (v - 0.5) ** 2 < 0.07).astype(np.float32)  # koło na środku


def wzor_plotu(k, u, v):
    if k == 0: return (np.floor(v * 3) % 2 == 1).astype(np.float32)        # trzy pasy poziome
    if k == 1: return (np.abs(((u * 6) % 1) - 0.5) * 2 > np.abs(v - 0.5) * 2).astype(np.float32)  # jodełka / szewrony
    if k == 2: return ((np.floor(u * 8) + np.floor(v * 3)) % 2).astype(np.float32)  # szachownica
    if k == 3: return ((u < 0.06) | (u > 0.94) | (v < 0.12) | (v > 0.88)).astype(np.float32)  # obramowanie
    if k == 4: return (u > 0.5).astype(np.float32)                         # połówki pionowe
    if k == 5: return (v < 0.25 + u * 0.5).astype(np.float32)              # skos
    if k == 6: return (np.floor(u * 10) % 2).astype(np.float32)            # pasy pionowe
    return (np.abs(v - 0.5) < 0.17).astype(np.float32)                     # pas przez środek


def rysuj(w, h, punkty_u, punkty_v, x, y, cien, waga2, maska_plotna=None):
    """Rozsmarowuje gęstą siatkę (u, v) → (x, y) w buforze nadpróbkowanym (bez z-bufora — płótno nie zakrywa się mocno)."""
    W, Hh = w * S, h * S
    buf = np.zeros((Hh, W, 4), np.float32)
    xi = np.clip((x * S).astype(int), 0, W - 1); yi = np.clip((y * S).astype(int), 0, Hh - 1)
    buf[yi, xi, 0] = cien; buf[yi, xi, 1] = 1 - waga2; buf[yi, xi, 2] = waga2; buf[yi, xi, 3] = 1
    if maska_plotna is not None:
        buf[yi, xi, 1] *= maska_plotna; buf[yi, xi, 2] *= maska_plotna
    # wypełnienie dziur rozsmarowania (dylatacja o 1 piksel)
    for dy, dx in ((0, 1), (1, 0), (1, 1)):
        sh = np.roll(np.roll(buf, dy, 0), dx, 1)
        puste = buf[..., 3] == 0
        buf[puste] = sh[puste]
    img = Image.fromarray(do_u8(buf), 'RGBA')
    # premnożenie przez alfę przy zmniejszaniu (bez ciemnych obwódek)
    a = np.asarray(img, np.float32) / 255
    pre = a.copy(); pre[..., :3] *= pre[..., 3:4]
    m = np.asarray(Image.fromarray(do_u8(pre)).resize((w, h), Image.BOX), np.float32) / 255
    al = m[..., 3:4]
    m[..., :3] = np.where(al > 0.01, m[..., :3] / np.maximum(al, 1e-3), 0)
    return m


def flaga(k, klatka, r, w=128, h=128):
    n = 260
    u, v = np.meshgrid(np.linspace(0, 1, n * 2), np.linspace(0, 1, n), indexing='xy')
    faza = klatka / 4 * 2 * math.pi
    L, Hf = 0.66 * w, 0.42 * h
    x0, y0 = 0.14 * w, 0.1 * h
    amp = 0.09 * h * u ** 1.2
    fala = np.sin(u * 2 * math.pi * 1.6 - faza) + 0.35 * np.sin(u * 2 * math.pi * 3.1 - faza * 2 + 1)
    dy = amp * fala
    skrot = 1 - 0.13 * u * (0.5 + 0.5 * np.cos(u * 2 * math.pi * 1.6 - faza))  # płótno „ucieka” w głąb przy fałdzie
    x = x0 + u * L * skrot
    y = y0 + v * Hf + dy + u * 0.06 * h  # lekkie opadanie końca
    nach = np.gradient(dy, axis=1) * n * 2 / L
    cien = np.clip(0.62 + 0.4 * np.tanh(-nach * 1.8) + 0.05 * (szum(r, n, 6, 40, 1.0, m=n * 2) - 0.5), 0.15, 1.0)
    cien *= 1 - 0.25 * (v < 0.03) - 0.25 * (v > 0.97)  # obszycie
    m = rysuj(w, h, u, v, x, y, cien, wzor_flagi(k, u, v))
    # drzewce (neutralne: G = B = 0)
    xs = int(0.12 * w);
    for yy in range(int(0.06 * h), h):
        for xx in range(xs - 1, xs + 2):
            m[yy, xx] = [0.55 + 0.25 * (xx - xs), 0, 0, 1]
    return m


def plot(k, r, w=256, h=128):
    n = 300
    u, v = np.meshgrid(np.linspace(0, 1, n * 2), np.linspace(0, 1, n), indexing='xy')
    L, Hp = 0.94 * w, 0.55 * h
    x0, y0 = 0.03 * w, 0.2 * h
    ugiecie = 0.06 * h * np.sin(u * math.pi * 3) ** 2 * (1 - v) * 0.6  # zwis między punktami mocowania (górna krawędź)
    zmarszcz = 0.03 * h * np.sin(u * 2 * math.pi * 7 + 3 * szum(r, n, 1, 3, 1.0, m=n * 2)) * v  # dół faluje
    x = x0 + u * L
    y = y0 + v * Hp + ugiecie + zmarszcz
    f = np.sin(u * 2 * math.pi * 7 + 3 * szum(r, n, 1, 3, 1.0, m=n * 2))
    cien = np.clip(0.72 + 0.22 * f * v + 0.08 * (szum(r, n, 8, 50, 1.0, m=n * 2) - 0.5) - 0.18 * np.sin(u * math.pi * 3) ** 2 * (1 - v) * 0.5, 0.2, 1)
    return rysuj(w, h, u, v, x, y, cien, wzor_plotu(k, u, v))


def generuj():
    r = rng('flagi')
    atlas = np.zeros((512, 1024, 4), np.float32)
    for k in range(4):
        for kl in range(4):
            i = k * 4 + kl
            atlas[(i // 8) * 128:(i // 8 + 1) * 128, (i % 8) * 128:(i % 8 + 1) * 128] = flaga(k, kl, r)
    for k in range(8):
        atlas[256 + (k // 4) * 128:256 + (k // 4 + 1) * 128, (k % 4) * 256:(k % 4 + 1) * 256] = plot(k, r)
    img = Image.fromarray(do_u8(atlas), 'RGBA')
    b = webp(img, 90, bezstratnie=True)
    rozm = zapisz_ts(os.path.join(ZASOBY_3D, 'flagiDane.ts'),
                     'Rekwizyty kibiców (generator scripts/generatory/flagi.py): maski do barwienia R cień, G barwa 1, B barwa 2, A krycie.\n'
                     'Atlas 1024×512: wiersze 0–1 flagi na drzewcach 128 px (4 wzory × 4 klatki łopotania), wiersze 2–3 flagi na płot 256×128 (8 wzorów).',
                     [('FLAGI_ATLAS', f'"{data_url(b)}"')])
    # podgląd z barwami przykładowego klubu (czerwono-biały) na ciemnym tle
    c1, c2 = np.array([0.8, 0.07, 0.1]), np.array([0.95, 0.95, 0.93])
    sz = 1 - atlas[..., 1:2] - atlas[..., 2:3]
    kol = (atlas[..., 1:2] * c1 + atlas[..., 2:3] * c2 + np.clip(sz, 0, 1) * 0.6) * atlas[..., 0:1] * 1.25
    tlo = np.array([0.12, 0.14, 0.17])
    pg = kol * atlas[..., 3:4] + tlo * (1 - atlas[..., 3:4])
    p = podglad('flagi.png', Image.fromarray(do_u8(np.clip(pg, 0, 1))))
    return {'plik': 'src/ui/three/zasoby/flagiDane.ts', 'bajty': rozm, 'szczegoly': {'atlas': len(b)}, 'podglady': [p]}


if __name__ == '__main__':
    print(generuj())
