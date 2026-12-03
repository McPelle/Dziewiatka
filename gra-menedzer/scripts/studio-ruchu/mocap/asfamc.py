# Parser ASF/AMC (format bazy CMU Graphics Lab Motion Capture) + kinematyka prosta (numpy, bez Blendera).
# Konwencja ASF/AMC: w pozie zerowej (wszystkie kąty 0) obrót globalny KAŻDEJ kości = macierz jednostkowa, więc macierz globalna
# kości to od razu jej „delta od spoczynku”. Lokalnie: L = C · Rz·Ry·Rx(dof) · C⁻¹ (C — oś kości z pola `axis`).
import math, re
import numpy as np

CAL_NA_M = 0.0254 / 0.45  # jednostka długości CMU: `length 0.45` → 1/0.45 cala


def _rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def _ry(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def _rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
_ROT = {'X': _rx, 'Y': _ry, 'Z': _rz}


def euler(katy_st, kolejnosc='XYZ'):
    """Obroty o stałe osie w podanej kolejności (pierwsza wykonana pierwsza) → R = R_n ··· R_1."""
    R = np.eye(3)
    for k, a in zip(kolejnosc, katy_st): R = _ROT[k](math.radians(a)) @ R
    return R


class ASF:
    def __init__(self, tekst):
        self.kosci = {}; self.rodzic = {}; self.dzieci = {'root': []}
        self.kosci['root'] = {'dir': np.zeros(3), 'len': 0.0, 'C': np.eye(3), 'dof': ['tx', 'ty', 'tz', 'rx', 'ry', 'rz']}
        sek = None; b = None
        linie = tekst.splitlines(); i = 0
        while i < len(linie):
            l = linie[i].strip(); i += 1
            if not l or l.startswith('#'): continue
            if l.startswith(':'):
                sek = l.split()[0][1:]
                if sek == 'root': pass
                continue
            if sek == 'root':
                p = l.split()
                if p[0] == 'order': self.kosci['root']['dof'] = [x.lower() for x in p[1:]]
            elif sek == 'bonedata':
                p = l.split()
                if p[0] == 'begin': b = {'dof': []}
                elif p[0] == 'end': self.kosci[b['name']] = b; b = None
                elif p[0] == 'name': b['name'] = p[1]
                elif p[0] == 'direction': b['dir'] = np.array([float(x) for x in p[1:4]])
                elif p[0] == 'length': b['len'] = float(p[1])
                elif p[0] == 'axis': b['C'] = euler([float(x) for x in p[1:4]], p[4] if len(p) > 4 else 'XYZ')
                elif p[0] == 'dof': b['dof'] = p[1:]
            elif sek == 'hierarchy':
                p = l.split()
                if p[0] in ('begin', 'end'): continue
                for d in p[1:]: self.rodzic[d] = p[0]; self.dzieci.setdefault(p[0], []).append(d); self.dzieci.setdefault(d, [])
        self.kolejnosc = []
        stos = ['root']
        while stos:
            n = stos.pop(0); self.kolejnosc.append(n); stos = self.dzieci.get(n, []) + stos


def czytaj_amc(tekst):
    klatki = []; biez = None
    for l in tekst.splitlines():
        l = l.strip()
        if not l or l.startswith(('#', ':')): continue
        if re.fullmatch(r'\d+', l):
            biez = {}; klatki.append(biez); continue
        p = l.split(); biez[p[0]] = [float(x) for x in p[1:]]
    return klatki


def fk(asf, klatka):
    """→ (pozycje końców kości {nazwa: xyz [m]}, obroty globalne {nazwa: 3×3}); 'root' — pozycja korzenia."""
    poz = {}; rot = {}; koniec = {}
    for n in asf.kolejnosc:
        b = asf.kosci[n]; w = klatka.get(n, [])
        katy = {'rx': 0.0, 'ry': 0.0, 'rz': 0.0}; t = np.zeros(3)
        for d, v in zip(b['dof'], w):
            if d in katy: katy[d] = v
            elif d in ('tx', 'ty', 'tz'): t['xyz'.index(d[1])] = v
        M = euler([katy['rx'], katy['ry'], katy['rz']], 'XYZ')
        L = b['C'] @ M @ b['C'].T
        if n == 'root':
            rot[n] = L; poz[n] = t * CAL_NA_M; koniec[n] = poz[n]
        else:
            p = asf.rodzic[n]; rot[n] = rot[p] @ L
            poz[n] = koniec[p]  # początek kości = koniec rodzica
            koniec[n] = poz[n] + rot[n] @ (b['dir'] * b['len'] * CAL_NA_M)
    return koniec, rot
