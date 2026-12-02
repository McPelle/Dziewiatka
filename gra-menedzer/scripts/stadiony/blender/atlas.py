# Składa atlas elewacji (512×512, 2×2) z renderów Blendera + maska okien w kanale alfa (okno = 0,5) → WebP base64 → zasoby/fasady.ts
import sys, base64, io
from PIL import Image
D = sys.argv[1]; OUT = sys.argv[2]
im = Image.new('RGBA', (512, 512))
okna = {0: (3.2, 3.0, 1.6 - 0.8, 1.6 + 0.8, 1.55 - 0.75, 1.55 + 0.75), 1: (4.0, 3.0, 2 - 0.65, 2 + 0.65, 1.6 - 0.7, 1.6 + 0.7)}
for i in range(4):
    t = Image.open(f'{D}/f{i}.png').convert('RGB').resize((256, 256), Image.LANCZOS).convert('RGBA')
    px = t.load()
    if i in okna:
        W, H, x0, x1, z0, z1 = okna[i]
        for y in range(256):
            for x in range(256):
                u = x / 256 * W; z = (1 - y / 256) * H
                px[x, y] = px[x, y][:3] + ((128,) if x0 <= u <= x1 and z0 <= z <= z1 else (255,))
    im.paste(t, ((i % 2) * 256, (i // 2) * 256))
b = io.BytesIO(); im.save(b, 'WEBP', quality=82, method=6)
open(OUT, 'w').write('// Atlas elewacji budynków (Blender, Cycles): blok z wielkiej płyty, dom z tynkiem, cegła, blacha falista; alfa = maska okien.\n'
                     '// Generowane skryptem (otocz/blender/fasady.py + atlas.py) — nie edytować ręcznie.\nexport const FASADY_TEX = "data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode() + '";\n')
print('webp', len(b.getvalue()))
