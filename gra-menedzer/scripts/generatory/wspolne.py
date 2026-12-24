# Wspólne narzędzia generatorów grafiki: ziarniste RNG, szum kafelkowalny (synteza widmowa), mapy normalnych,
# kodowanie WebP → base64, zapis modułów TS i podglądów. Wszystko deterministyczne (stałe ziarno = te same bajty).
import base64, io, os, zlib
import numpy as np
from PIL import Image

G = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # katalog gra-menedzer
ZASOBY_3D = os.path.join(G, 'src', 'ui', 'three', 'zasoby')
PODGLAD = os.environ.get('PODGLAD', os.environ.get("DZ_SCRATCH", "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + '/generatory_podglad')


def rng(nazwa: str, ziarno: int = 0) -> np.random.Generator:
    """RNG zależny od nazwy zasobu (crc32) — zmiana jednego generatora nie przesuwa losowania w innych."""
    return np.random.default_rng((zlib.crc32(nazwa.encode()) ^ (ziarno * 2654435761)) & 0xFFFFFFFF)


def szum(r: np.random.Generator, n: int, f0: float, f1: float, beta: float = 1.0, aniz=(1.0, 1.0), m: int | None = None) -> np.ndarray:
    """Szum kafelkowalny (n×m) z widma: pasmo częstotliwości [f0, f1] (cykli na kafel), nachylenie 1/f^beta,
    anizotropia (sx, sy) rozciąga strukturę wzdłuż osi. Wynik znormalizowany do 0..1. Okresowy z definicji (FFT)."""
    m = m or n
    fy = np.fft.fftfreq(n)[:, None] * n * aniz[1]
    fx = np.fft.fftfreq(m)[None, :] * m * aniz[0]
    f = np.sqrt(fx * fx + fy * fy)
    okno = np.clip((f - f0) / max(1e-6, f0 * 0.5), 0, 1) * np.clip((f1 - f) / max(1e-6, f1 * 0.25), 0, 1)
    amp = np.where(f > 0, okno / np.maximum(f, 1e-6) ** beta, 0)
    faza = r.uniform(0, 2 * np.pi, (n, m))
    s = np.real(np.fft.ifft2(amp * np.exp(1j * faza)))
    s -= s.min(); s /= max(1e-9, s.max())
    return s


def gladz(a: np.ndarray, sigma: float) -> np.ndarray:
    """Rozmycie Gaussa z zawijaniem (przez FFT) — zachowuje kafelkowalność."""
    n, m = a.shape
    fy = np.fft.fftfreq(n)[:, None]; fx = np.fft.fftfreq(m)[None, :]
    k = np.exp(-2 * (np.pi * sigma) ** 2 * (fx * fx + fy * fy))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * k))


def normalne(h: np.ndarray, sila: float) -> np.ndarray:
    """Mapa normalnych (konwencja OpenGL, +Y w górę jak w three.js) z mapy wysokości, różnice centralne z zawijaniem."""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 * sila
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5 * sila
    nz = np.ones_like(h)
    nx, ny = -dx, dy  # wiersze obrazu rosną w dół → oś Y tekstury odwrócona
    d = np.sqrt(nx * nx + ny * ny + nz * nz)
    return np.stack([nx / d, ny / d, nz / d], -1)


def do_u8(a: np.ndarray) -> np.ndarray:
    return np.clip(np.round(a * 255), 0, 255).astype(np.uint8)


def normalne_u8(nrm: np.ndarray) -> np.ndarray:
    return do_u8(nrm * 0.5 + 0.5)


def webp(img: Image.Image, jakosc: int = 85, bezstratnie: bool = False) -> bytes:
    b = io.BytesIO()
    img.save(b, 'WEBP', quality=jakosc, lossless=bezstratnie, method=6, exact=True)
    return b.getvalue()


def data_url(dane: bytes, mime: str = 'image/webp') -> str:
    return f'data:{mime};base64,' + base64.b64encode(dane).decode()


def zapisz_ts(sciezka: str, naglowek: str, wpisy: list[tuple[str, str]]) -> int:
    """Zapisuje moduł TS z danymi (stałe `export const`). `wpisy` = [(nazwa, wyrażenie TS)]. Zwraca rozmiar pliku w bajtach."""
    linie = [f'// {l}' for l in naglowek.strip().split('\n')]
    linie.append('// Plik generowany skryptem scripts/generatory/generuj.py — nie edytować ręcznie.')
    for k, v in wpisy:
        linie.append(f'export const {k} = {v};')
    tekst = '\n'.join(linie) + '\n'
    os.makedirs(os.path.dirname(sciezka), exist_ok=True)
    with open(sciezka, 'w', encoding='utf-8') as f:
        f.write(tekst)
    return len(tekst.encode())


def podglad(nazwa: str, img: Image.Image) -> str:
    os.makedirs(PODGLAD, exist_ok=True)
    p = os.path.join(PODGLAD, nazwa)
    img.save(p)
    return p


def kafelki(img: Image.Image, nx: int = 2, ny: int = 2) -> Image.Image:
    """Podgląd powtarzalności: kafel nx×ny (szwy kafelka byłyby od razu widoczne)."""
    w, h = img.size
    o = Image.new(img.mode, (w * nx, h * ny))
    for i in range(nx):
        for j in range(ny):
            o.paste(img, (i * w, j * h))
    return o


def oswietl(nrm: np.ndarray, albedo: np.ndarray | None = None, kier=(-0.5, 0.6, 0.62)) -> np.ndarray:
    """Szybkie cieniowanie Lamberta do podglądów (światło z lewej-góry)."""
    l = np.array(kier, dtype=np.float32); l /= np.linalg.norm(l)
    d = np.clip((nrm * l).sum(-1), 0, 1)[..., None] * 0.85 + 0.15
    a = albedo if albedo is not None else np.full(nrm.shape[:2] + (3,), 0.75)
    return np.clip(a * d, 0, 1)
