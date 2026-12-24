# Jasność i nasycenie całego kadru oraz pasa trybun/nieba (górne 30% wysokości) — porównanie z Gra B (FILMY_ANALIZA, N4 nocą:
# 2:06 L kadru 0,347 / pas 0,145; 1:10 0,264 / 0,052; 1:52 0,456 / 0,312). Użycie: python3 -I jasnosc_kadru.py zrzut.jpg [...]
import sys
import numpy as np
from PIL import Image
for f in sys.argv[1:]:
    a = np.asarray(Image.open(f).convert("RGB")).astype(float) / 255.0
    lum = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    mx = a.max(2); mn = a.min(2); sat = np.where(mx > 1e-6, (mx - mn) / np.maximum(mx, 1e-6), 0)
    h = a.shape[0]
    print(f"{f.split('/')[-1]}: L kadru {lum.mean():.3f}, nasycenie {sat.mean():.3f}, pas 0–30% L {lum[:int(h * 0.3)].mean():.3f}")
