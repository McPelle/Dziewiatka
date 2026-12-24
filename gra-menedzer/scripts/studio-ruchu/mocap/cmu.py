# Wolne dane ruchu (CMU mocap, licencja w zrodla.json) → wzorce ruchu w osiach rigu gry.
#   python3 cmu.py pobierz            — pobiera ASF/AMC z listy zrodla.json (sprawdza licencję na stronie FAQ) do katalogu roboczego
#   python3 cmu.py przeglad 10_02     — tabela co 0,1 s: wysokość miednicy, prędkości stóp/dłoni, kontakty (do wyboru okien)
#   python3 cmu.py wzorce             — wycina okna z OKNA i zapisuje wzorce/*.json (trajektorie w osiach rigu, 30 kl./s)
import json, math, os, re, subprocess, sys
import numpy as np
TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, TU)
from asfamc import ASF, czytaj_amc, fk

KORZEN = os.path.dirname(TU)
ZRODLA = json.load(open(os.path.join(KORZEN, 'zrodla.json')))
SCR = os.environ.get("DZ_SCRATCH", "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad")
TMP = os.environ.get('STUDIO_TMP') or (os.path.join(SCR, 'studio_ruchu') if os.path.isdir(SCR) else '/tmp/studio_ruchu')
SUROWE = os.path.join(TMP, 'cmu')
FPS = 30

# Okna (sekundy w nagraniu) i nazwy wzorców. Wybrane po przeglądzie (`cmu.py przeglad ID`): zdarzenia opisane w polu „zd”.
OKNA = {}


def pobierz():
    faq = subprocess.run(['curl', '-s', '-m', '30', 'http://mocap.cs.cmu.edu/faqs.php'], capture_output=True, text=True).stdout
    faq = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', faq))
    if 'may be copied, modified, or redistributed without permission' not in faq:
        sys.exit('Nie udało się potwierdzić licencji CMU (FAQ) — przerywam, nic nie pobieram.')
    print('licencja CMU potwierdzona:', ZRODLA['licencja'][:90], '…')
    os.makedirs(SUROWE, exist_ok=True)
    for p in ZRODLA['proby']:
        s = p['id'].split('_')[0]
        for nazwa in (f'{s}.asf', f"{p['id']}.amc"):
            cel = os.path.join(SUROWE, nazwa)
            if os.path.exists(cel) and os.path.getsize(cel) > 1000: continue
            url = f'http://mocap.cs.cmu.edu/subjects/{s}/{nazwa}'
            r = subprocess.run(['curl', '-s', '-f', '-m', '120', '-o', cel, url])
            print(('OK  ' if r.returncode == 0 else 'BŁĄD'), url, os.path.getsize(cel) if os.path.exists(cel) else 0)


def wczytaj(id_):
    s = id_.split('_')[0]
    asf = ASF(open(os.path.join(SUROWE, f'{s}.asf')).read())
    kl = czytaj_amc(open(os.path.join(SUROWE, f'{id_}.amc')).read())
    fps0 = next((p.get('fps', 120) for p in ZRODLA['proby'] if p['id'] == id_), 120)
    krok = max(1, round(fps0 / FPS))
    out = []
    for k in kl[::krok]:
        poz, rot = fk(asf, k); out.append((poz, rot))
    return asf, out


def podloga(kl):
    z = [min(p['ltoes'][1], p['rtoes'][1], p['lfoot'][1], p['rfoot'][1]) for p, _ in kl]
    return float(np.percentile(z, 3))


def przeglad(id_):
    asf, kl = wczytaj(id_); f0 = podloga(kl)
    print(f'{id_}: {len(kl)} kl. @30, podłoga {f0:.3f} m; t | miednica_y | v_miedn | v_stopaL v_stopaP | v_dłońL v_dłońP | stopy (L,P) nad podłogą')
    prev = None
    for i, (p, r) in enumerate(kl):
        if i % 3: continue
        if prev is not None:
            pp = prev; dt = 3 / FPS
            v = lambda n: np.linalg.norm(p[n] - pp[n]) / dt
            print(f"{i / FPS:5.1f} {p['root'][1] - f0:5.2f} {v('root'):5.2f} | {v('ltoes'):5.2f} {v('rtoes'):5.2f} | {v('lhand'):5.2f} {v('rhand'):5.2f} | {p['lfoot'][1] - f0:5.2f} {p['rfoot'][1] - f0:5.2f}")
        prev = p


if __name__ == '__main__':
    k = sys.argv[1] if len(sys.argv) > 1 else ''
    if k == 'pobierz': pobierz()
    elif k == 'przeglad': przeglad(sys.argv[2])
    elif k == 'wzorce':
        import wzorce; wzorce.zapisz_wszystkie()
    else: print(__doc__ if __doc__ else 'pobierz | przeglad ID | wzorce')
