# Jedno wejście do wszystkich generatorów grafiki (deterministyczne — te same bajty przy każdym uruchomieniu).
# Użycie (z katalogu gra-menedzer):
#   python3 scripts/generatory/generuj.py                 # wszystko
#   python3 scripts/generatory/generuj.py --tylko murawa  # jeden (albo kilka po przecinku: tkaniny,reklamy)
# Podglądy PNG trafiają do katalogu $PODGLAD (domyślnie scratchpad sesji — zob. wspolne.py).
import argparse, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tkaniny, murawa, reklamy, flagi, nawierzchnie, niebaHdri, konstrukcjePH, blachaTrapezACG  # noqa: E402

GENERATORY = {'tkaniny': tkaniny, 'murawa': murawa, 'reklamy': reklamy, 'flagi': flagi, 'nawierzchnie': nawierzchnie, 'niebaHdri': niebaHdri, 'konstrukcjePH': konstrukcjePH, 'blachaTrapezACG': blachaTrapezACG}
BUDZET = 3 * 1024 * 1024  # łączny budżet bajtów dodanych do paczki


def main():
    ap = argparse.ArgumentParser(description='Generatory grafiki gry Dziewiątka')
    ap.add_argument('--tylko', help='lista generatorów po przecinku: ' + ', '.join(GENERATORY))
    a = ap.parse_args()
    wybrane = [x.strip() for x in a.tylko.split(',')] if a.tylko else list(GENERATORY)
    for w in wybrane:
        if w not in GENERATORY: sys.exit(f'nieznany generator: {w} (dostępne: {", ".join(GENERATORY)})')
    suma = 0
    for w in wybrane:
        t0 = time.time()
        wynik = GENERATORY[w].generuj()
        suma += wynik['bajty']
        print(f'[{w}] {wynik["plik"]}: {wynik["bajty"] / 1024:.1f} KB ({time.time() - t0:.1f} s)  {wynik["szczegoly"]}')
        for p in wynik['podglady']: print(f'      podgląd: {p}')
    print(f'Razem: {suma / 1024:.1f} KB' + ('' if a.tylko else f' (budżet {BUDZET / 1024 / 1024:.0f} MB{" — PRZEKROCZONY!" if suma > BUDZET else ""})'))


if __name__ == '__main__':
    main()
