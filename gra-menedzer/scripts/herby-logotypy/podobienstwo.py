"""Podobieństwo dwóch herbów (czy to ten sam znak w innej rozdzielczości) — kontrola przy zamianie herbu 100 px na ostrzejszy."""
import io
import numpy as np
from PIL import Image


def _wektor(im: Image.Image, n=40):
    im = im.convert("RGBA")
    a = np.array(im)
    ys, xs = np.where(a[..., 3] > 20)
    if len(ys) == 0:
        return None
    im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    tlo = Image.new("RGBA", im.size, (128, 128, 128, 255)); tlo.alpha_composite(im)
    return np.asarray(tlo.convert("RGB").resize((n, n), Image.LANCZOS)).astype(float), im.width / im.height


def podobienstwo(a: Image.Image, b: Image.Image) -> float:
    """0..1 (1 = identyczne): korelacja pikseli po wyrównaniu kadru i rozmiaru, kara za różne proporcje."""
    wa, wb = _wektor(a), _wektor(b)
    if wa is None or wb is None:
        return 0.0
    (x, pa), (y, pb) = wa, wb
    x = x - x.mean(); y = y - y.mean()
    kor = float((x * y).sum() / (np.sqrt((x * x).sum() * (y * y).sum()) + 1e-9))
    prop = min(pa, pb) / max(pa, pb)
    if prop < 0.92:  # inny kadr (np. ucięty napis) — to nie jest ta sama wersja znaku
        return 0.0
    return max(0.0, kor) * prop
