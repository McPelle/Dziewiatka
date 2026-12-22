# Tekstury proceduralne postaci 4K (bez zdjęć, bez cudzych tekstur): oko (białko, rąbek, tęczówka w skali szarości), skóra.
# Wynik: PNG/WebP w katalogu roboczym; generuj.py osadza je w GLB, a potok KTX2 (ktx2.mjs) kompresuje wersje 4K.
import os, sys
import numpy as np
from PIL import Image, ImageFilter

# środki tęczówek w układzie UV oka MakeHuman (high-poly eyes): (u, v) w pikselach obrazu 1024 (v od góry) — dwa krążki
OKO_SRODKI = [(295 / 1024, 725 / 1024), (722 / 1024, 302 / 1024)]
OKO_R_TECZ = 118 / 1024   # promień tęczówki (UV)
OKO_R_ZRENICA = 0.36      # źrenica jako ułamek promienia tęczówki
OKO_R_GALKI = 285 / 1024  # promień krążka gałki


def szum(h, w, skala, ziarno, okt=4):
    rng = np.random.default_rng(ziarno); wyn = np.zeros((h, w), np.float32); a = 1.0; s = 0
    for o in range(okt):
        n = max(2, int(skala * 2 ** o)); g = rng.random((n + 1, n + 1)).astype(np.float32)
        im = Image.fromarray(g).resize((w, h), Image.BICUBIC); wyn += np.asarray(im) * a; s += a; a *= 0.5
    return wyn / s


def oko(N=2048, ziarno=7):
    """RGB: białko (ciepła biel, naczynka), rąbek (ciemny pierścień), tęczówka w skali szarości (włókna promieniste, krypty,
    obwódka kołnierza źrenicy); A = maska tęczówki (shader barwi ją kolorem oczu z DNA)."""
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N
    rgb = np.zeros((N, N, 3), np.float32); A = np.zeros((N, N), np.float32)
    rgb[:] = (0.88, 0.85, 0.82)
    sz = szum(N, N, 6, ziarno)
    for k, (cu, cv) in enumerate(OKO_SRODKI):
        dx, dy = x - cu, y - cv; r = np.sqrt(dx * dx + dy * dy); kat = np.arctan2(dy, dx)
        galka = r < OKO_R_GALKI * 1.05
        # białko: lekko różowe ku brzegom (kąciki), naczynka (żyłki jako cienkie linie szumu kierunkowego)
        q = np.clip(r / OKO_R_GALKI - 0.45, 0, 1) ** 2
        bial = np.stack([0.94 - 0.03 * q, 0.93 - 0.08 * q, 0.91 - 0.1 * q], -1)
        zyl = szum(N, N, 40, ziarno + 10 + k, 3)
        zyl = np.clip(1 - np.abs(zyl - 0.5) * 60, 0, 1) * np.clip((r - OKO_R_TECZ * 1.6) / (OKO_R_GALKI * 0.6), 0, 1) * 0.35
        bial = bial * (1 - zyl[..., None] * np.array([0.1, 0.55, 0.6]))
        rgb[galka] = bial[galka]
        t = r / OKO_R_TECZ
        # tęczówka: włókna promieniste (szum po kącie), krypty, kołnierz (jaśniejszy pierścień w 0,55 promienia), ciemny rąbek
        wl = szum(N, N, 3, ziarno + 20 + k, 2)
        w2 = szum(N, N, 12, ziarno + 40 + k, 3)
        fib = 0.5 + 0.35 * np.sin(kat * 140 + wl * 18 + t * 6 * w2) * np.sin(kat * 57 + wl * 9) + 0.25 * (w2 - 0.5)
        jas = 0.55 + 0.25 * fib + 0.12 * np.exp(-((t - 0.55) / 0.08) ** 2) - 0.25 * np.clip((t - 0.82) / 0.18, 0, 1)
        jas *= 0.85 + 0.3 * szum(N, N, 25, ziarno + 30 + k, 3)
        tecz = t < 1.0
        rgb[tecz] = np.repeat(np.clip(jas[tecz], 0, 1)[:, None], 3, 1)
        A[tecz] = np.clip((1.0 - t[tecz]) / 0.03, 0, 1)
        # rąbek: ciemny pierścień z miękkim przejściem w białko
        limb = np.exp(-((t - 1.0) / 0.07) ** 2)
        rgb[galka] *= (1 - 0.55 * limb[galka])[:, None]
        zr = t < OKO_R_ZRENICA
        rgb[zr] = 0.015; A[zr] = 0.0
        brz = np.exp(-((t - OKO_R_ZRENICA) / 0.03) ** 2); rgb *= (1 - 0.5 * brz)[..., None]
    img = Image.fromarray(np.dstack([np.clip(rgb, 0, 1) * 255, A * 255]).astype(np.uint8), "RGBA")
    return img


if __name__ == "__main__":
    wy = sys.argv[1]
    os.makedirs(wy, exist_ok=True)
    o = oko(); o.save(os.path.join(wy, "oko_2048.png")); o.resize((512, 512), Image.LANCZOS).save(os.path.join(wy, "oko_512.webp"), lossless=True)
    print("oko ok")
