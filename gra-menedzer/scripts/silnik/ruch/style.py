# Style ruchu = profilWygladu(dna).ruch z src/engine/dna.ts (te same pola: krok, kadencja, rece, biodra, barki, podskok,
# pochylenieBieg) + pola wyprowadzone (duty, ugięcie kolan, wymach, łokieć, głowa) dla wariantu zmęczenia.
STYLE = {
    'neutralny': dict(krok=1.0, kadencja=1.0, rece=1.0, biodra=1.0, barki=1.0, podskok=1.0, pochylenieBieg=1.0),
    'dynamiczny': dict(krok=1.08, kadencja=1.05, rece=1.25, biodra=0.8, barki=1.25, podskok=1.2, pochylenieBieg=1.15, lokiec=1.05),
    'oszczedny': dict(krok=0.93, kadencja=0.96, rece=0.75, biodra=1.3, barki=0.75, podskok=0.78, pochylenieBieg=0.9, lokiec=0.92),
    # zmęczenie (końcówka meczu): krótszy i cięższy krok, dłuższy podpór, głębsze ugięcie, niższy prześwit stopy,
    # mniejszy wymach rąk (łokcie opadają), tułów i głowa bardziej w przód
    'zmeczony': dict(krok=0.9, kadencja=0.93, rece=0.65, biodra=1.15, barki=0.8, podskok=0.62, pochylenieBieg=1.35,
                     duty=1.12, ugiecie=1.5, wymach=0.72, lokiec=0.82, glowa=8, szer=1.25),
}


def _imul(a, b): return (a * b) & 0xffffffff


def los_dna(dna):
    st = [dna & 0xffffffff]
    def r():
        st[0] = (st[0] + 0x6d2b79f5) & 0xffffffff; t = st[0]
        t = _imul(t ^ (t >> 15), t | 1)
        t = (t ^ ((t + _imul(t ^ (t >> 7), t | 61)) & 0xffffffff)) & 0xffffffff
        return ((t ^ (t >> 14)) & 0xffffffff) / 4294967296
    return r


def styl_z_dna(dna):
    """Port profilWygladu(dna).ruch (dna.ts): 47 losowań g() przed polem ruch (twarz 32, mimika 5, postura 10)."""
    r = los_dna(dna)
    g = lambda: (r() + r() + r()) / 3
    w = lambda a, b: a + (b - a) * g()
    for _ in range(47): g()
    p = dict(krok=w(0.9, 1.1), kadencja=w(0.92, 1.08), rece=w(0.7, 1.3), biodra=w(0.6, 1.4), barki=w(0.6, 1.4), podskok=w(0.6, 1.4),
             pochylenieBieg=w(0.85, 1.2))
    return p
