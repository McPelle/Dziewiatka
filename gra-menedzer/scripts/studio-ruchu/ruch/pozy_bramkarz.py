# Bramkarz — pozy kluczowe. Parametry z biomechaniki bramkarza i rzutu:
#  • wyrzut górny (Fleisig i in. 1996, rzut nad ramieniem): krok wykroczny przeciwną nogą, rotacja miednicy → tułowia → ramienia
#    (sekwencja proksymalno-dystalna ~50 ms odstępu), maksymalna rotacja zewnętrzna barku tuż przed wyrzutem, wyprost łokcia,
#    wybrzmienie w poprzek ciała; dłoń ~12–15 m/s;
#  • wykop z ręki (punt): dwa kroki, upuszczenie piłki z wyprostowanych rąk, kontakt podbiciem na wysokości kolana, wysokie
#    wybrzmienie (biodro > 90°), ręce w bok;
#  • piąstkowanie / wyjście do dośrodkowania: odbicie z jednej nogi (lewej), kolano prawej w górę (ochrona), wyprost rąk nad głową
#    w kierunku piłki, lądowanie na obie nogi z amortyzacją; parada z przerzuceniem nad poprzeczką — krok odstawny w tył, wyskok
#    z odchyleniem, ręka po przekątnej.
from akcje import lustro
from pozy_pilkarz import Kat, koniec, lot_balistyczny, STOI

GOTOWY = dict(pz=-0.17, ppitch=12, s_pitch=16, L_gx=0.23, R_gx=-0.23, L_gy=-0.15, R_gy=-0.15, L_pitch=8, R_pitch=8, L_yaw=12, R_yaw=-12,
              L_kp=14, R_kp=-14, L_abd=30, R_abd=30, L_sw=-48, R_sw=-48, L_el=55, R_el=55, L_tw=-10, R_tw=-10, h_pitch=-2)


def pilka_w_rekach(y=-0.34, z=1.02, x=0.11):
    return dict(L_ik=1, R_ik=1, L_hx=x, R_hx=-x, L_hy=y, R_hy=y, L_hz=z, R_hz=z, L_ex=1.0, R_ex=-1.0, L_ez=-0.6, R_ez=-0.6)


def wykop():
    return [
        (0.00, dict(py=0.20, pz=-0.03, R_gy=0.18, R_pitch=20, L_gy=-0.02, L_lift=0.08, **pilka_w_rekach())),
        (0.20, dict(py=0.06, pz=-0.05, L_gy=-0.24, L_lift=0, L_pitch=-8, R_gy=0.14, R_pitch=40, **pilka_w_rekach(-0.42, 1.08))),
        (0.34, dict(py=-0.02, pz=-0.09, ppitch=-4, s_pitch=-6, pyaw=-10, L_pitch=0, R_gy=0.26, R_lift=0.30, R_pitch=55, R_gx=-0.11,
                    L_ik=0.6, R_ik=0.6, L_hy=-0.46, R_hy=-0.46, L_hz=0.95, R_hz=0.95, h_pitch=26, stab=0.5)),  # upuszczenie piłki
        (0.44, dict(L_ik=0, R_ik=0, L_abd=-30, R_abd=10, L_sw=-25, R_sw=30, L_el=20, R_el=30, R_gy=0.0, R_lift=0.20, R_pitch=60)),
        (0.50, dict(py=-0.10, pyaw=6, ppitch=-8, s_pitch=-12, R_gy=-0.30, R_gx=-0.10, R_lift=0.28, R_pitch=45, R_kpe=40, h_pitch=20)),  # kontakt
        (0.64, dict(py=-0.14, pz=-0.02, R_gy=-1.10, R_lift=1.05, R_pitch=25, R_kpe=80, L_pitch=30, s_pitch=-18, L_abd=-40, R_abd=-10, R_sw=-10, h_pitch=-6, stab=0.8)),
        (0.82, dict(py=-0.16, pz=-0.06, R_gy=-0.44, R_lift=0, R_pitch=-6, R_gx=-0.13, R_kpe=0, L_pitch=34, s_pitch=4)),
        (0.92, dict(L_gy=-0.38, L_lift=0.05, L_pitch=5)),
        (1.00, koniec(py=-0.14, L_gy=-0.40, R_gy=-0.44)),
    ]


def wyrzut_gorny():
    return [
        (0.00, dict(pz=-0.04, **pilka_w_rekach(-0.30, 1.20))),
        (0.20, dict(pz=-0.06, pyaw=35, s_yaw=25, proll=-4, L_gy=-0.10, R_gy=0.10, R_pitch=10, R_ik=0, R_abd=-75, R_sw=55, R_tw=10, R_el=95,
                    L_ik=0, L_abd=10, L_sw=-70, L_el=20, h_yaw=-35, stab=0.5)),  # zamach: piłka z tyłu, lewa ręka celuje
        (0.36, dict(pz=-0.09, py=-0.04, L_gy=-0.48, L_gx=0.16, L_lift=0, L_pitch=-10, R_pitch=30, R_abd=-95, R_sw=70, R_el=100)),  # krok lewą
        (0.46, dict(pyaw=5, s_yaw=-5, L_pitch=0, R_abd=-110, R_sw=40, R_el=90, L_abd=30, L_sw=10, L_el=60, h_yaw=-10)),  # rotacja miednicy → tułowia
        (0.54, dict(py=-0.10, pyaw=-20, s_yaw=-25, ppitch=8, s_pitch=14, R_abd=-100, R_sw=-50, R_el=10, R_pitch=40, h_yaw=0)),  # wyrzut
        (0.70, dict(py=-0.14, pyaw=-28, s_yaw=-30, s_pitch=20, R_abd=0, R_sw=-30, R_tw=-30, R_el=30, R_lift=0.06, R_gy=-0.02, L_abd=40, L_sw=30)),
        (0.86, dict(R_lift=0, R_gy=-0.30, R_pitch=0, pyaw=-10, s_yaw=-10, s_pitch=8)),
        (1.00, koniec(py=-0.14, L_gy=-0.46, R_gy=-0.32)),
    ]


def wyrzut_dolny():
    return [
        (0.00, dict(pz=-0.05, **pilka_w_rekach(-0.30, 1.05))),
        (0.22, dict(pz=-0.12, ppitch=14, s_pitch=14, R_ik=0, R_abd=40, R_sw=60, R_el=15, L_ik=0, L_abd=30, L_sw=-30, L_el=40, R_gy=0.12, R_pitch=20, h_pitch=10)),
        (0.42, dict(pz=-0.38, py=-0.10, ppitch=30, s_pitch=24, L_gy=-0.58, L_lift=0, L_pitch=-6, L_gx=0.16, R_gy=0.20, R_pitch=55, R_lift=0, R_sw=20, h_pitch=24, stab=0.6)),
        (0.54, dict(pz=-0.45, R_sw=-35, R_abd=45, R_el=10)),  # piłka puszczona tuż nad murawą
        (0.70, dict(pz=-0.30, R_sw=-70, R_el=20, s_pitch=16)),
        (1.00, koniec(py=-0.16, L_gy=-0.48, R_gy=-0.18)),
    ]


def piastkowanie(T):
    pozy = [
        (0.00, dict(GOTOWY)),
        (0.18, dict(pz=-0.10, ppitch=6, s_pitch=6, L_gy=-0.30, L_gx=0.14, R_gx=-0.14, R_gy=0.05, R_pitch=25, L_pitch=0, L_abd=40, R_abd=40, L_sw=20, R_sw=20, L_el=60, R_el=60, L_tw=0, R_tw=0)),
        (0.30, dict(pz=-0.20, ppitch=10, L_pitch=0, R_lift=0.05, R_gy=-0.10, L_piesc=1, R_piesc=1)),
        (0.40, dict(pz=0.0, ppitch=-2, s_pitch=-6, R_w=1, R_bx=-0.12, R_by=-0.40, R_bz=-0.40, R_pitch=40, R_kpe=50, L_pitch=40,
                    L_ik=1, R_ik=1, L_hx=0.10, R_hx=-0.10, L_hy=-0.25, R_hy=-0.25, L_hz=1.55, R_hz=1.55, L_ex=1, R_ex=-1, L_ez=-0.5, R_ez=-0.5, h_pitch=-30, stab=0.0)),
        (0.50, dict(L_hy=-0.55, R_hy=-0.55, L_hz=2.35, R_hz=2.35, s_pitch=-12, h_pitch=-36)),  # uderzenie pięściami
        (0.64, dict(L_ik=0.6, R_ik=0.6, L_hy=-0.40, R_hy=-0.40, L_hz=1.9, R_hz=1.9, R_bz=-0.55)),
        (0.74, dict(R_w=0, R_gy=-0.10, R_gx=-0.16, R_lift=0, R_pitch=0, R_kpe=0, L_pitch=0, pz=-0.02)),
        (0.84, dict(pz=-0.16, ppitch=10, L_ik=0, R_ik=0, L_abd=35, R_abd=35, L_sw=-20, R_sw=-20, L_el=50, R_el=50, h_pitch=0, stab=0.8)),
        (1.00, dict(GOTOWY, L_piesc=0, R_piesc=0, L_gy=-0.28, R_gy=-0.12)),
    ]
    return pozy, lot_balistyczny(0.38, 0.74, T, z0=-0.02, stopy=0.0)


def wyjscie_do_dosrodkowania(T):
    pozy = [
        (0.00, dict(GOTOWY)),
        (0.14, dict(pz=-0.08, ppitch=6, s_pitch=6, R_gy=-0.20, R_gx=-0.14, L_gx=0.14, R_pitch=0, L_gy=0.02, L_pitch=20, L_abd=40, R_abd=40, L_sw=10, R_sw=10, L_el=40, R_el=40, L_tw=0, R_tw=0, h_pitch=-20, stab=0.4)),
        (0.28, dict(pz=-0.18, L_gy=-0.36, L_pitch=0, R_pitch=25, L_sw=30, R_sw=30)),
        (0.38, dict(pz=0.0, ppitch=-2, s_pitch=-8, R_w=1, R_bx=-0.12, R_by=-0.42, R_bz=-0.36, R_pitch=40, R_kpe=55, L_pitch=40,
                    L_ik=1, R_ik=1, L_hx=0.12, R_hx=-0.12, L_hy=-0.30, R_hy=-0.30, L_hz=2.25, R_hz=2.25, L_ex=1, R_ex=-1, L_ez=-0.2, R_ez=-0.2, h_pitch=-40, stab=0.0)),
        (0.50, dict(L_hy=-0.38, R_hy=-0.38, L_hz=2.45, R_hz=2.45, L_hx=0.08, R_hx=-0.08)),  # chwyt w najwyższym punkcie
        (0.64, dict(L_hy=-0.28, R_hy=-0.28, L_hz=1.40, R_hz=1.40, L_hx=0.10, R_hx=-0.10, R_bz=-0.55, h_pitch=0)),  # piłka do klatki
        (0.72, dict(R_w=0, R_gy=-0.12, R_gx=-0.16, R_lift=0, R_pitch=0, R_kpe=0, L_pitch=0, pz=-0.02)),
        (0.84, dict(pz=-0.18, ppitch=12, s_pitch=14, L_hz=1.25, R_hz=1.25, h_pitch=14, stab=0.8)),
        (1.00, koniec(L_gy=-0.38, R_gy=-0.14, **pilka_w_rekach(-0.26, 1.25))),
    ]
    return pozy, lot_balistyczny(0.36, 0.72, T, z0=-0.02, stopy=0.0)


def parada_przerzut(T):
    """W lewo-w górę za siebie: krok odstawny, wyskok z odchyleniem, lewa ręka po przekątnej nad poprzeczkę."""
    pozy = [
        (0.00, dict(GOTOWY)),
        (0.16, dict(pz=-0.14, py=0.05, L_gy=-0.02, L_gx=0.30, R_pitch=20, proll=6, h_pitch=-30, stab=0.0)),
        (0.30, dict(pz=-0.22, py=0.10, ppitch=0, s_pitch=-4, L_pitch=0, R_gy=0.02, L_abd=-40, L_sw=-20, L_el=30)),
        (0.42, dict(pz=0.0, py=0.18, proll=14, ppitch=-14, s_pitch=-18, s_roll=10, R_w=1, R_bx=-0.14, R_by=-0.30, R_bz=-0.55, R_pitch=40, R_kpe=40, L_pitch=40,
                    L_abd=-160, L_sw=-10, L_el=8, R_abd=-30, R_el=40, h_pitch=-40, h_roll=10)),
        (0.54, dict(py=0.26, proll=20, ppitch=-24, L_abd=-170, L_sw=15, L_tw=10)),  # dotknięcie piłki nad poprzeczką
        (0.70, dict(py=0.30, pz=-0.04, R_w=0, R_gy=0.12, R_gx=-0.16, R_lift=0, R_pitch=0, R_kpe=0, L_gy=0.10, L_pitch=0, proll=6, ppitch=-6, L_abd=-60, h_pitch=-10)),
        (0.84, dict(pz=-0.18, py=0.30, ppitch=8, s_pitch=6, proll=0, s_roll=0, L_abd=30, R_abd=30, L_sw=-20, R_sw=-20, L_el=50, R_el=50, h_roll=0, stab=0.8)),
        (1.00, dict(GOTOWY, py=0.28, L_gy=0.12, R_gy=0.12)),
    ]
    return pozy, lot_balistyczny(0.40, 0.70, T, z0=-0.02, stopy=0.0)


def chwyt_niski():
    """Chwyt piłki toczącej się: przyklęk na prawe kolano za piłką (zapora), dłonie zgarniają piłkę do klatki."""
    return [
        (0.00, dict(GOTOWY)),
        (0.22, dict(pz=-0.40, ppitch=30, s_pitch=26, L_gy=-0.22, L_pitch=0, R_gy=0.12, R_pitch=50, R_yaw=-40, h_pitch=30, stab=0.5,
                    L_ik=1, R_ik=1, L_hx=0.10, R_hx=-0.10, L_hy=-0.46, R_hy=-0.46, L_hz=0.20, R_hz=0.20, L_ex=1, R_ex=-1, L_ez=-0.2, R_ez=-0.2)),
        (0.40, dict(pz=-0.48, R_w=0.8, R_bx=-0.10, R_by=0.30, R_bz=-0.40, R_pitch=70, L_hy=-0.40, R_hy=-0.40, L_hz=0.14, R_hz=0.14)),  # kontakt
        (0.58, dict(pz=-0.40, ppitch=24, s_pitch=10, L_hy=-0.22, R_hy=-0.22, L_hz=0.95, R_hz=0.95, L_hx=0.08, R_hx=-0.08, h_pitch=18)),
        (0.78, dict(pz=-0.12, ppitch=8, s_pitch=10, R_w=0, R_gy=-0.10, R_gx=-0.14, R_pitch=0, R_yaw=-6, L_hy=-0.24, R_hy=-0.24, L_hz=1.20, R_hz=1.20, h_pitch=8)),
        (1.00, koniec(**pilka_w_rekach(-0.24, 1.25))),
    ]


def chwyt_klatka():
    return [
        (0.00, dict(GOTOWY)),
        (0.25, dict(pz=-0.12, ppitch=8, s_pitch=10, L_ik=1, R_ik=1, L_hx=0.14, R_hx=-0.14, L_hy=-0.45, R_hy=-0.45, L_hz=1.30, R_hz=1.30, L_ex=1, R_ex=-1, L_ez=-0.7, R_ez=-0.7, h_pitch=6)),
        (0.42, dict(py=0.04, s_pitch=4, L_hy=-0.30, R_hy=-0.30, L_hx=0.10, R_hx=-0.10)),  # kontakt — amortyzacja
        (0.58, dict(py=0.06, s_pitch=18, pz=-0.14, L_hy=-0.18, R_hy=-0.18, L_hz=1.22, R_hz=1.22, h_pitch=26)),  # piłka „zawinięta” w klatkę
        (1.00, koniec(**pilka_w_rekach(-0.24, 1.25))),
    ]


def katalog_bramkarz(styl, sfx):
    k = Kat(styl, sfx)
    k.a('bramkarzWykop', 26, wykop(), 'bramkarz', 'wykop z ręki: dwa kroki, upuszczenie piłki, kontakt podbiciem, wysokie wybrzmienie', kontakt=0.50)
    k.a('bramkarzWyrzut', 24, wyrzut_gorny(), 'bramkarz', 'wyrzut górny: krok wykroczny, rotacja miednica→tułów→ramię, wybrzmienie w poprzek ciała', kontakt=0.54)
    k.a('bramkarzWyrzutDolny', 32, wyrzut_dolny(), 'bramkarz', 'wyrzut dolny (toczony): wykrok, wahadło ręki tuż nad murawą', kontakt=0.54)
    p, f = piastkowanie(1.2); kk = k.a('bramkarzPiastkowanie', 36, p, 'bramkarz', 'piąstkowanie: odbicie z lewej, kolano w górę, wyprost rąk z pięściami', nadpisz=f, kontakt=0.50); kk.prog_skoku = 70
    p, f = wyjscie_do_dosrodkowania(1.3); kk = k.a('bramkarzWyjscie', 39, p, 'bramkarz', 'wyjście do dośrodkowania: chwyt w najwyższym punkcie, piłka do klatki, lądowanie', nadpisz=f, kontakt=0.50); kk.prog_skoku = 70
    p, f = parada_przerzut(1.2); kk = k.a('paradaPrzerzut', 36, p, 'bramkarz', 'parada: przerzucenie nad poprzeczką', nadpisz=f, lustrzane=True, kontakt=0.54)
    for x in k.K[-2:]: x.prog_skoku = 70
    k.a('bramkarzChwytNiski', 32, chwyt_niski(), 'bramkarz', 'chwyt piłki toczącej się: przyklęk (zapora), zgarnięcie do klatki', kontakt=0.40)
    k.a('bramkarzChwytKlatka', 26, chwyt_klatka(), 'bramkarz', 'chwyt na wysokości klatki: dłonie w „W”, amortyzacja, zawinięcie piłki', kontakt=0.42)
    return k.K
