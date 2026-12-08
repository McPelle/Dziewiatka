# Akcje meczu „AAA” (zadanie #56): wślizgi, ślizg na kolanach po golu, interwencje bramkarza 1 na 1 — model biomechaniczny
# (pozy kluczowe, te same konwencje co pozy_pilkarz.py: miednica px/py/pz, stopy gx/gy/lift albo tryb „względem miednicy” _w
# z bx/by/bz w osiach miednicy, ręce FK abd/sw/el albo IK dłoni hx/hy/hz). Ruch oryginalny — bez nagrań i bez gotowych animacji.
#
# Parametry z literatury i obserwacji meczów (wartości przybliżone):
#  • wślizg boczny (sliding tackle): ostatni krok wydłużony, odbicie z nogi postawnej, miednica opada do ~0,2 m w 0,25–0,3 s,
#    ślizg na boku uda i pośladka nogi podwiniętej (0,4–0,6 s, 1,5–3 m), noga atakująca wyprostowana, stopa zwrócona podeszwą
#    lub wewnętrzną częścią do piłki, ręka po stronie ślizgu podpiera / hamuje; zawodnik wstaje „z rozpędu” przez kolano;
#  • wślizg blokujący (block tackle na strzał): ślizg na plecach i pośladkach, obie nogi wyprostowane i złączone, tułów odchylony
#    — duża powierzchnia blokująca, ręce przy ciele lub za plecami (przepisy: ręka odsunięta od ciała = ryzyko karnego);
#  • ślizg na kolanach po golu: z biegu ~5–6 m/s opad na oba kolana (golenie płasko), tułów odchylony do tyłu 20–35°, ręce
#    szeroko i w górę, ślizg 2–4 m na mokrej murawie;
#  • bramkarz 1 na 1 — „gwiazda” (spread / star block): krok do napastnika, szeroki wykrok (stopy ~1,3–1,5 m), ręce w bok na
#    wysokości barków, ciało zwrócone do piłki, kontakt ~0,35 s po decyzji; obrona nogą: wykrok w bok z wyprostowaną nogą
#    po murawie, stopa zwrócona podeszwą do piłki, ręka po tej samej stronie w dół.
from pozy_pilkarz import Kat, koniec, lot_balistyczny, STOI
from pozy_bramkarz import GOTOWY

BIEG = dict(pz=-0.05, ppitch=12, s_pitch=8, py=0.0, L_gy=-0.34, L_lift=0.04, L_pitch=4, R_gy=0.22, R_lift=0.14, R_pitch=34,
            L_sw=28, R_sw=-30, L_el=70, R_el=70, h_pitch=10)


def wslizg_bok(T):
    """Wślizg boczny prawą nogą (ślizg na lewym boku), wstanie przez kolano."""
    pozy = [
        (0.00, dict(BIEG)),
        (0.12, dict(pz=-0.18, ppitch=2, s_pitch=6, L_gy=-0.30, L_lift=0, L_pitch=-8, R_w=0.6, R_bx=-0.16, R_by=-0.30, R_bz=-0.62, R_pitch=6,
                    L_sw=0, R_sw=-10, h_pitch=18, stab=0.6)),
        (0.24, dict(pz=-0.55, ppitch=-22, proll=14, s_pitch=14, s_roll=-6, py=-0.10,
                    L_w=1, L_bx=0.26, L_by=0.16, L_bz=-0.46, L_pitch=40, L_kp=30,
                    R_w=1, R_bx=-0.22, R_by=-0.42, R_bz=-0.70, R_pitch=-20, R_yaw=-30, R_kpe=10,
                    L_ik=1, L_hx=0.42, L_hy=0.05, L_hz=0.30, L_ex=1.0, L_ez=0.2, R_abd=-25, R_sw=-25, R_el=35, h_pitch=26, stab=0.4)),
        (0.36, dict(pz=-0.84, ppitch=-44, proll=22, s_pitch=24, s_roll=-10, py=-0.18,
                    L_bx=0.30, L_by=0.18, L_bz=-0.42, R_bx=-0.32, R_by=-0.36, R_bz=-0.82, R_pitch=-28, R_yaw=-45,
                    L_hx=0.46, L_hy=0.12, L_hz=0.05, R_abd=-40, R_sw=-20, R_el=25, h_pitch=34)),   # kontakt: stopa przy piłce
        (0.56, dict(pz=-0.86, ppitch=-48, proll=20, s_pitch=26, py=-0.30, R_bx=-0.20, R_by=-0.30, R_bz=-0.86, R_yaw=-25,
                    L_hy=0.18, L_hz=0.04, R_abd=-10, R_sw=-10, h_pitch=30)),                           # ślizg
        (0.70, dict(pz=-0.72, ppitch=-14, proll=10, s_pitch=32, s_roll=0, py=-0.32,
                    L_bx=0.18, L_by=0.30, L_bz=-0.40, L_pitch=55, R_bx=-0.18, R_by=-0.05, R_bz=-0.58, R_pitch=10, R_yaw=-6, R_kpe=40,
                    L_hx=0.36, L_hy=-0.05, L_hz=0.06, R_abd=20, R_sw=-30, R_el=60, h_pitch=16)),          # podwinięcie, podpór
        (0.84, dict(pz=-0.34, ppitch=22, proll=0, s_pitch=14, py=-0.34, L_w=0, R_w=0, L_gx=0.20, L_gy=0.0, L_pitch=34, L_lift=0,
                    R_gx=-0.16, R_gy=-0.44, R_pitch=0, R_lift=0, R_yaw=-6, R_kpe=0, L_ik=0, L_abd=30, L_sw=10, L_el=40, R_abd=35, R_sw=-20, R_el=40, h_pitch=8, stab=0.8)),
        (1.00, koniec(py=-0.36, pz=-0.06, ppitch=10, L_gy=-0.10, R_gy=-0.44, L_sw=20, R_sw=-20, L_el=60, R_el=60, h_pitch=6)),
    ]
    return pozy


def wslizg_blok(T):
    """Wślizg blokujący (na strzał / dośrodkowanie): ślizg na plecach, obie nogi złączone i wyprostowane, ręce przy ciele."""
    pozy = [
        (0.00, dict(BIEG)),
        (0.14, dict(pz=-0.22, ppitch=0, L_gy=-0.26, L_lift=0, L_pitch=-10, R_w=0.5, R_bx=-0.08, R_by=-0.35, R_bz=-0.62, h_pitch=16, stab=0.6, L_sw=0, R_sw=0)),
        (0.28, dict(pz=-0.62, ppitch=-34, s_pitch=16, py=-0.12, L_w=1, R_w=1, L_bx=0.08, R_bx=-0.08, L_by=-0.40, R_by=-0.42, L_bz=-0.72, R_bz=-0.74,
                    L_pitch=-15, R_pitch=-15, L_abd=40, R_abd=40, L_sw=30, R_sw=30, L_el=30, R_el=30, h_pitch=28, stab=0.3)),
        (0.42, dict(pz=-0.86, ppitch=-58, s_pitch=26, py=-0.22, L_by=-0.36, R_by=-0.36, L_bz=-0.84, R_bz=-0.84, L_bx=0.07, R_bx=-0.07,
                    L_abd=46, R_abd=46, L_sw=40, R_sw=40, L_el=20, R_el=20, h_pitch=36)),                # blok: nogi złączone
        (0.62, dict(pz=-0.87, ppitch=-62, py=-0.34, L_bz=-0.86, R_bz=-0.86, h_pitch=32)),
        (0.76, dict(pz=-0.70, ppitch=-18, s_pitch=34, py=-0.36, L_by=0.28, L_bz=-0.42, L_pitch=55, L_bx=0.16, R_by=-0.10, R_bz=-0.60, R_kpe=40,
                    L_ik=1, L_hx=0.38, L_hy=-0.10, L_hz=0.05, L_ex=1.0, L_ez=0.2, h_pitch=14)),
        (0.88, dict(pz=-0.32, ppitch=22, s_pitch=12, py=-0.38, L_w=0, R_w=0, L_gx=0.18, L_gy=0.0, L_pitch=30, R_gx=-0.16, R_gy=-0.42, R_pitch=0, R_kpe=0,
                    L_ik=0, L_abd=30, R_abd=30, L_sw=0, R_sw=0, L_el=40, R_el=40, h_pitch=8, stab=0.8)),
        (1.00, koniec(py=-0.40, pz=-0.06, ppitch=8, L_gy=-0.10, R_gy=-0.44, h_pitch=6)),
    ]
    return pozy


def radosc_slizg_kolana(T):
    """Ślizg na kolanach po golu: z biegu na oba kolana, odchylenie tułowia, ręce szeroko i w górę, pięści."""
    kolana = dict(L_w=1, R_w=1, L_bx=0.15, R_bx=-0.15, L_by=0.45, R_by=0.45, L_bz=-0.44, R_bz=-0.44, L_pitch=75, R_pitch=75)
    return [
        (0.00, dict(BIEG, ppitch=14)),
        (0.10, dict(pz=-0.22, ppitch=8, L_gy=-0.16, L_lift=0, L_pitch=10, R_w=0.7, R_bx=-0.15, R_by=0.32, R_bz=-0.50, R_pitch=60, h_pitch=0, stab=0.5)),
        (0.20, dict(kolana, pz=-0.50, ppitch=-4, s_pitch=-8, py=-0.10, L_abd=-30, R_abd=-30, L_sw=-10, R_sw=-10, L_el=20, R_el=20, h_pitch=-10)),
        (0.36, dict(pz=-0.51, ppitch=-6, s_pitch=-26, py=-0.24, L_abd=-95, R_abd=-95, L_sw=-25, R_sw=-25, L_el=12, R_el=12, L_piesc=1, R_piesc=1, h_pitch=-30, stab=0.0)),
        (0.60, dict(s_pitch=-32, py=-0.30, L_abd=-120, R_abd=-120, L_sw=-20, R_sw=-20, h_pitch=-40)),
        (0.80, dict(s_pitch=-30, L_abd=-145, R_abd=-145, L_sw=-8, R_sw=-8, L_el=8, R_el=8, h_pitch=-38)),
        (1.00, dict(s_pitch=-28, L_abd=-150, R_abd=-150, h_pitch=-36)),
    ]


def bramkarz_gwiazda(T):
    """Bramkarz 1 na 1 — „gwiazda”: krok do piłki, szeroki wykrok, ręce w bok na wysokości barków, ciało do piłki."""
    pozy = [
        (0.00, dict(GOTOWY)),
        (0.18, dict(pz=-0.22, py=-0.20, ppitch=16, L_gy=-0.42, L_pitch=0, R_gy=-0.05, R_pitch=20, h_pitch=4, stab=0.7)),
        (0.34, dict(pz=-0.30, py=-0.30, ppitch=8, s_pitch=6, L_gx=0.66, R_gx=-0.66, L_gy=-0.40, R_gy=-0.36, L_pitch=0, R_pitch=0,
                    L_yaw=30, R_yaw=-30, L_roll=-14, R_roll=14, L_kp=30, R_kp=-30,
                    L_abd=-30, R_abd=-30, L_sw=-12, R_sw=-12, L_el=12, R_el=12, L_tw=0, R_tw=0, h_pitch=6)),       # gwiazda (kontakt)
        (0.56, dict(pz=-0.32, L_gx=0.70, R_gx=-0.70, L_abd=-34, R_abd=-34)),
        (0.76, dict(pz=-0.22, ppitch=12, L_gx=0.36, R_gx=-0.36, L_gy=-0.36, R_gy=-0.30, L_roll=0, R_roll=0, L_kp=14, R_kp=-14,
                    L_abd=20, R_abd=20, L_sw=-40, R_sw=-40, L_el=50, R_el=50)),
        (1.00, dict(GOTOWY, py=-0.30, L_gy=-0.44, R_gy=-0.44)),
    ]
    return pozy


def bramkarz_noga(T):
    """Obrona nogą w lewo: odbicie z prawej, lewa wyprostowana po murawie w bok (podeszwa do piłki), lewa ręka w dół."""
    return [
        (0.00, dict(GOTOWY)),
        (0.16, dict(pz=-0.26, px=-0.04, proll=-6, R_kp=-24, L_pitch=0, stab=0.6)),
        (0.34, dict(pz=-0.46, px=0.06, proll=-18, s_roll=10, pyaw=8, L_gx=0.92, L_gy=-0.24, L_yaw=78, L_roll=-30, L_pitch=-12, L_kp=0,
                    R_gx=-0.20, R_gy=-0.12, R_pitch=30, R_kp=-40, L_abd=10, L_sw=-30, L_el=10, R_abd=-10, R_sw=-20, R_el=40, h_pitch=20, h_yaw=18)),   # kontakt
        (0.54, dict(pz=-0.50, px=0.10, L_gx=1.02, L_gy=-0.22, proll=-20)),
        (0.74, dict(pz=-0.30, px=0.08, proll=-6, s_roll=0, pyaw=0, L_gx=0.42, L_gy=-0.18, L_yaw=12, L_roll=0, L_pitch=6, R_gx=-0.20, R_gy=-0.15,
                    R_pitch=8, R_kp=-14, L_abd=30, R_abd=30, L_sw=-48, R_sw=-48, L_el=55, R_el=55, h_yaw=0, h_pitch=0, stab=0.8)),
        (1.00, dict(GOTOWY, px=0.10)),
    ]


def katalog_aaa(styl, sfx):
    k = Kat(styl, sfx)
    kk = k.a('wslizgBok', 40, wslizg_bok(1.33), 'pojedynek', 'wślizg boczny: ślizg na boku, noga atakująca wyprostowana, podpór ręką, wstanie przez kolano',
             lustrzane=True, kontakt=0.36, slizg_dozwolony=True)
    for x in k.K[-2:]: x.lezy = True; x.prog_skoku = 70
    kk = k.a('wslizgBlok', 42, wslizg_blok(1.4), 'pojedynek', 'wślizg blokujący: ślizg na plecach, nogi złączone, ręce przy ciele', kontakt=0.42, slizg_dozwolony=True)
    kk.lezy = True; kk.prog_skoku = 70
    kk = k.a('radoscSlizgKolana', 60, radosc_slizg_kolana(2.0), 'cieszynka', 'cieszynka: ślizg na kolanach, odchylenie, ręce w górę', slizg_dozwolony=True)
    kk.lezy = True
    k.a('bramkarzGwiazda', 30, bramkarz_gwiazda(1.0), 'bramkarz', 'bramkarz 1 na 1: „gwiazda” — szeroki wykrok, ręce w bok', kontakt=0.34)
    k.a('bramkarzNoga', 28, bramkarz_noga(0.93), 'bramkarz', 'obrona nogą: wykrok w bok, noga po murawie, podeszwa do piłki', lustrzane=True, kontakt=0.34)
    return k.K
