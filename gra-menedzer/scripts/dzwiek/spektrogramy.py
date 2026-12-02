# Spektrogramy WAV-ów z testera (ocena wzrokowa: harmoniczne głosów, modulacja kulki gwizdka, zanik słupka).
# Użycie: python3 scripts/dzwiek/spektrogramy.py <katalog> [filtr]
import sys, os, wave
import numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from scipy.signal import spectrogram
kat = sys.argv[1]; filtr = sys.argv[2] if len(sys.argv) > 2 else ""
for f in sorted(os.listdir(kat)):
    if not f.endswith(".wav") or filtr not in f: continue
    w = wave.open(os.path.join(kat, f)); sr = w.getframerate(); d = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, 2).mean(axis=1) / 32768
    fr, t, S = spectrogram(d, sr, nperseg=1024, noverlap=768)
    fig, ax = plt.subplots(2, 1, figsize=(10, 6), gridspec_kw={"height_ratios": [3, 1]})
    ax[0].pcolormesh(t, fr, 10 * np.log10(S + 1e-12), vmin=-120, vmax=-30, shading="auto", cmap="magma"); ax[0].set_ylim(0, 8000 if "gwizd" not in f else 12000); ax[0].set_title(f)
    ax[1].plot(np.arange(len(d)) / sr, d, lw=0.3); ax[1].set_xlim(0, len(d) / sr)
    fig.tight_layout(); fig.savefig(os.path.join(kat, f[:-4] + ".png"), dpi=70); plt.close(fig)
    print("ok", f)
