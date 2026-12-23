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
        galka = r < OKO_R_GALKI * 1.6  # 2.1.20: białko także poza dyskiem (boczne białko sięga w UV dalej — bez ostrej granicy tła)
        if k: galka &= (r < np.sqrt((x - OKO_SRODKI[0][0]) ** 2 + (y - OKO_SRODKI[0][1]) ** 2))  # bliżej swojego dysku
        # białko: lekko różowe ku brzegom (kąciki), naczynka (żyłki jako cienkie linie szumu kierunkowego)
        q = np.clip(r / OKO_R_GALKI - 0.45, 0, 0.6) ** 2
        bial = np.stack([0.94 - 0.03 * q, 0.93 - 0.08 * q, 0.91 - 0.1 * q], -1)
        zyl = szum(N, N, 40, ziarno + 10 + k, 3)
        zyl = np.clip(1 - np.abs(zyl - 0.5) * 60, 0, 1) * np.clip((r - OKO_R_TECZ * 1.6) / (OKO_R_GALKI * 0.6), 0, 1) * 0.35
        bial = bial * (1 - zyl[..., None] * np.array([0.1, 0.55, 0.6]))
        rgb[galka] = bial[galka]
        t = r / OKO_R_TECZ
        # tęczówka (anatomia: włókna zrębu biegną promieniście i lekko falują, krypty Fuchsa — ciemne zatoki, kołnierz
        # (krezka) — zygzakowaty pierścień ~0,4–0,55 promienia, brzeg źrenicy — ciemna obwódka barwnikowa, rąbek — miękki ciemny
        # pierścień przy białku). Pole w układzie biegunowym (kąt × promień), bez symetrii i bez regularnych pasów.
        A_K, A_R = 2048, 384
        rngp = np.random.default_rng(ziarno + 100 + k)
        def polar(nk, nr, okt, amp0=1.0):
            out = np.zeros((A_R, A_K), np.float32); amp = amp0; s_ = 0
            for o in range(okt):
                g = rngp.random((nr * 2 ** o + 1, nk * 2 ** o)).astype(np.float32); g = np.concatenate([g, g[:, :1]], 1)
                im = np.asarray(Image.fromarray(g).resize((A_K + A_K // (nk * 2 ** o), A_R), Image.BICUBIC))[:, :A_K]
                out += im * amp; s_ += amp; amp *= 0.55
            return out / s_
        wl = polar(220, 2, 3)                       # włókna: drobne po kącie, długie po promieniu
        fal = polar(12, 3, 2)                       # falowanie włókien
        pl = polar(30, 6, 3)                        # plamy barwnika
        tt = np.linspace(0, 1, A_R)[:, None]
        przes = ((fal - 0.5) * 0.018 * A_K).astype(np.int32)
        idx = (np.arange(A_K)[None, :] + przes) % A_K
        wl = np.take_along_axis(wl, idx, 1)
        jasP = 0.42 + 0.55 * (wl - 0.5) * 1.6 + 0.18 * (pl - 0.5)
        # kołnierz: zygzak promienia 0,46 ± 0,05
        rk = 0.46 + 0.05 * (polar(40, 1, 2)[0:1, :] - 0.5) * 2
        jasP += 0.16 * np.exp(-((tt - rk) / 0.025) ** 2)
        jasP -= 0.08 * (tt < rk)                    # strefa źreniczna nieco ciemniejsza (barwnik)
        # krypty: ciemne zatoki (elipsy w biegunowych)
        for _ in range(26):
            ck, cr = rngp.random() * A_K, 0.5 + rngp.random() * 0.35; sk, sr = 18 + rngp.random() * 40, 0.025 + rngp.random() * 0.04
            dk = np.minimum(np.abs(np.arange(A_K)[None, :] - ck), A_K - np.abs(np.arange(A_K)[None, :] - ck))
            jasP -= 0.32 * np.exp(-(dk / sk) ** 2 - ((tt - cr) / sr) ** 2)
        jasP -= 0.55 * np.clip((tt - 0.84) / 0.16, 0, 1) ** 1.5   # rąbek tęczówki
        t = r / OKO_R_TECZ
        tecz = t < 1.0
        ki = (((kat + np.pi) / (2 * np.pi)) * A_K).astype(np.int32) % A_K
        ri = np.clip((t - OKO_R_ZRENICA) / (1 - OKO_R_ZRENICA), 0, 1)
        jas = jasP[np.clip((ri * (A_R - 1)).astype(np.int32), 0, A_R - 1), ki]
        jas -= 0.45 * np.exp(-((t - OKO_R_ZRENICA) / 0.035) ** 2)  # obwódka barwnikowa przy źrenicy
        g_ = np.clip(jas, 0.02, 1)
        # B = 1 − promień w tęczówce (1 przy źrenicy, 0 przy rąbku): przy brzegu maski kodowany teksel jest prawie czarny (jak rąbek),
        # więc filtrowanie i kompresja nie dają barwnej obwódki; źrenica należy do maski (B = 1, jasność 0)
        rgb[tecz, 0] = g_[tecz]; rgb[tecz, 1] = g_[tecz]; rgb[tecz, 2] = 1 - ri[tecz]
        A[tecz] = np.clip((1.0 - t[tecz]) / 0.025, 0, 1)
        # rąbek: ciemny pierścień z miękkim przejściem w białko; białko ciemnieje ku powiekom (okluzja oczodołu)
        limb = np.exp(-((t - 1.0) / 0.08) ** 2)
        poza = galka & ~tecz
        rgb[poza] *= (1 - 0.5 * limb[poza])[:, None]
        okl = np.clip((r / OKO_R_GALKI - 0.55) / 0.45, 0, 1) ** 1.5
        rgb[poza] *= (1 - 0.12 * okl[poza])[:, None]  # słabo: cień powiek daje shader (okluzja oczodołu)
        rgb[poza] *= 0.92  # białko nie jaśniejsze niż L ≈ 225 (K8)
        zr = t < OKO_R_ZRENICA
        rgb[zr] = (0.0, 0.0, 1.0)  # źrenica: w masce tęczówki, shader ją wygasza (B = 1)
    img = Image.fromarray(np.dstack([np.clip(rgb, 0, 1) * 255, A * 255]).astype(np.uint8), "RGBA")
    return img


if __name__ == "__main__":
    wy = sys.argv[1]
    os.makedirs(wy, exist_ok=True)
    o = oko(); o.save(os.path.join(wy, "oko_2048.png")); o.resize((512, 512), Image.LANCZOS).save(os.path.join(wy, "oko_512.webp"), lossless=True)
    print("oko ok")
