#!/usr/bin/env python3
"""Kalibracja krzywej i barw kadru na buforze HDR sceny (sesja.mjs /hdr): ten sam wzór co three/tv/kompozytorTV.ts (FRAG_KONIEC),
bez okluzji i blasku. python3 krzywa.py wejscie wyjscie.jpg [eksp=1.4 nas=1 ton=1,1,1 kontr=0.15 gain=1,1,1 lift=0,0,0]"""
import sys, json, numpy as np
from PIL import Image
A, B, C, D, E, F = 0.24, 0.30, 0.10, 0.22, 0.012, 0.30
kr = lambda x: ((x * (A * x + C * B) + D * E) / (x * (A * x + B) + D * F)) - E / F
def film(c, biel=7.5):
    l = np.maximum(1e-4, c @ np.array([0.2126, 0.7152, 0.0722]))[..., None]; m = c.max(-1, keepdims=True); b = kr(biel)
    lp = l * 0.65 + m * 0.35; t = kr(lp * 2) / b; wsp = c * (t / np.maximum(lp, 1e-6)); kan = kr(c * 2) / b; w = wsp * 0.55 + kan * 0.45
    n = w.max(-1, keepdims=True); k = np.clip((1 - 1 / np.maximum(n, 1e-6)) * 1.4, 0, 1); return np.where(n > 1, (w / np.maximum(n, 1e-6)) * (1 - k) + k, w)
srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** 0.41666 - 0.055)
def wczytaj(p):
    j = json.load(open(p + ".json")); return np.frombuffer(open(p + ".hdr", "rb").read(), np.float16).reshape(j["h"], j["w"], 4)[::-1, :, :3].astype(np.float32), j
def obraz(h, eksp=1.0, nas=1.0, ton=(1, 1, 1), kontr=0.0, gain=(1, 1, 1), lift=(0, 0, 0), win=0.0):
    c = np.clip(srgb(np.clip(film(np.maximum(0, h * eksp * np.array(ton, np.float32))), 0, 1)), 0, 1)
    c = np.maximum(0, c * np.array(gain) + np.array(lift) * (1 - c)); c = c * (1 - kontr) + c * c * (3 - 2 * c) * kontr
    l = (c @ np.array([0.2126, 0.7152, 0.0722]))[..., None]; return np.clip(l + (c - l) * nas, 0, 1)
if __name__ == "__main__":
    h, j = wczytaj(sys.argv[1]); o = {k: (tuple(map(float, v.split(","))) if "," in v else float(v)) for k, v in (a.split("=") for a in sys.argv[3:])}
    o.setdefault("eksp", j["eksp"]); Image.fromarray((obraz(h, **o) * 255).astype(np.uint8)).save(sys.argv[2], quality=90)
