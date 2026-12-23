# Sędzia, asystent, ławka i trener. Gesty sędziów wg Przepisów Gry (IFAB, „Wskazówki dla sędziów”):
#  • rzut wolny bezpośredni — ręka wyprostowana poziomo w kierunku ataku; pośredni — ręka uniesiona pionowo;
#  • rzut karny — ręka wskazuje punkt karny (w dół-przód); korzyść — obie ręce wyprostowane do przodu; kartka — ręka pionowo w górę;
#  • asystent: spalony — chorągiewka pionowo w górę, potem w kierunku miejsca (daleko — 45° w górę, środek — poziomo, blisko — 45°
#    w dół); bieg bokiem twarzą do boiska (krok dostawny, stopy się nie krzyżują).
# Ławka: siedzisko 0,43 m (WYS_SIEDZISKA w grze) — miednica ~0,47 m nad murawą, uda poziomo, stopy przed kolanami.
from mathutils import Vector
from klipy import krok_boczny
from szkielet import Q, X, Y, Z
from pozy_pilkarz import Kat, koniec, lot_balistyczny, STOI

SIEDZI = dict(pz=-0.47, ppitch=-4, s_pitch=6, L_gy=-0.46, R_gy=-0.46, L_gx=0.15, R_gx=-0.15, L_pitch=0, R_pitch=0, L_kpe=55, R_kpe=55,
              L_abd=48, R_abd=48, L_sw=-25, R_sw=-25, L_el=55, R_el=55, h_pitch=4)


def ramie(st, abd, sw, el=4, tw=0):
    S = 'L' if st == 'l' else 'R'
    return {S + '_abd': abd, S + '_sw': sw, S + '_el': el, S + '_tw': tw}


def wskazanie():
    """Rzut wolny: prawa ręka poziomo w przód-bok (kierunek ataku), krótkie zatrzymanie, powrót."""
    return [(0.0, dict()), (0.22, dict(ramie('r', -20, -75), s_yaw=-6, h_yaw=-10)), (0.75, dict(ramie('r', -22, -78), s_yaw=-6)), (1.0, koniec())]


def karny():
    return [(0.0, dict()), (0.18, dict(pz=-0.03, s_pitch=6, **ramie('r', 30, -60, 2))), (0.30, dict(**ramie('r', 22, -55, 2), h_pitch=14)),
            (0.80, dict(**ramie('r', 22, -56, 2), h_pitch=12)), (1.0, koniec())]


def kartka():
    return [(0.0, dict()),
            (0.18, dict(**ramie('r', 45, -35, 125, 35), h_pitch=10)),  # dłoń do kieszonki na piersi
            (0.32, dict(**ramie('r', -150, -18, 3, 0), s_pitch=-3, h_pitch=-6)),  # kartka w górę
            (0.80, dict(**ramie('r', -155, -16, 3))), (1.0, koniec())]


def gwizdek():
    return [(0.0, dict()), (0.25, dict(**ramie('r', 35, -60, 145, 25), h_pitch=-6, stab=0.6)),
            (0.40, dict(s_pitch=-4, pz=-0.02)), (0.55, dict(s_pitch=2, pz=-0.01)), (0.75, dict(R_el=146)), (1.0, koniec())]


def korzysc():
    return [(0.0, dict()), (0.22, dict(**ramie('l', -10, -80, 6), **ramie('r', -10, -80, 6), s_pitch=4, h_pitch=-4)),
            (0.55, dict(**ramie('l', -14, -76, 6), **ramie('r', -14, -76, 6))), (0.80, dict(L_sw=-70, R_sw=-70)), (1.0, koniec())]


def chorag_gora():
    return [(0.0, dict()), (0.20, dict(**ramie('r', -160, -8, 2), h_yaw=-20)), (0.85, dict(**ramie('r', -162, -6, 2))), (1.0, koniec())]


def spalony():
    """Asystent: chorągiewka w górę, potem poziomo (środek boiska) w kierunku boiska (w lewo postaci, bo stoi bokiem)."""
    return [(0.0, dict()), (0.15, dict(**ramie('r', -160, -8, 2))), (0.45, dict(**ramie('r', -162, -6, 2))),
            (0.60, dict(**ramie('r', -40, -50, 2), s_yaw=-10, h_yaw=-25)), (0.88, dict(**ramie('r', -42, -52, 2))), (1.0, koniec())]



# ——— studio sędziów (3.12): pozostałe sygnały IFAB (Przepisy Gry, „Sygnały sędziego i sędziów asystentów”) i rozgrzewka ———
# Uwaga do osi (z póz wyżej): abd 52 = ręka swobodnie, ok. −35 = poziomo w bok, −150…−165 = pionowo w górę; sw −75…−80 = w przód.

def posredni():
    """Rzut wolny pośredni: ręka pionowo nad głową — trzymana do wykonania i dotknięcia piłki przez innego zawodnika."""
    return [(0.0, dict()), (0.15, dict(**ramie('r', -158, -10, 3), h_pitch=-4)), (0.90, dict(**ramie('r', -160, -9, 3))), (1.0, koniec())]


def rozny():
    """Rzut rożny: ręka skośnie w górę w kierunku chorągiewki rożnej."""
    return [(0.0, dict()), (0.20, dict(**ramie('r', -95, -35, 3), s_yaw=-8, h_yaw=-14)), (0.80, dict(**ramie('r', -97, -36, 3))), (1.0, koniec())]


def od_bramki():
    """Rzut od bramki: ręka wskazuje pole bramkowe (lekko w dół, w przód)."""
    return [(0.0, dict()), (0.20, dict(**ramie('r', -2, -72, 3), s_yaw=-12, h_yaw=-16, h_pitch=6)), (0.80, dict(**ramie('r', -4, -73, 3))), (1.0, koniec())]


def var_sprawdzenie():
    """„Check” VAR: palec przy słuchawce (ucho), druga ręka wyciągnięta przed siebie — wstrzymanie gry."""
    return [(0.0, dict()), (0.20, dict(**ramie('l', -80, -5, 140, 20), **ramie('r', -12, -80, 6), h_yaw=8)),
            (0.85, dict(**ramie('l', -82, -5, 142, 20), **ramie('r', -14, -78, 6))), (1.0, koniec())]


def var_ekran():
    """Weryfikacja VAR / OFR: obiema rękami „rysuje” zarys ekranu telewizora (prostokąt)."""
    return [(0.0, dict()),
            (0.15, dict(**ramie('l', -60, -72, 30), **ramie('r', -60, -72, 30), h_pitch=-2)),   # dłonie razem na wysokości oczu
            (0.40, dict(**ramie('l', -55, -38, 25), **ramie('r', -55, -38, 25))),               # rozsuwa poziomo
            (0.62, dict(**ramie('l', -15, -40, 25), **ramie('r', -15, -40, 25))),               # w dół (boki ekranu)
            (0.84, dict(**ramie('l', -18, -70, 30), **ramie('r', -18, -70, 30))),               # do środka (dolna krawędź)
            (1.0, koniec())]


def asystent_kierunek(abd, sw):
    return [(0.0, dict()), (0.20, dict(**ramie('r', abd, sw, 2), h_yaw=-12)), (0.85, dict(**ramie('r', abd - 2, sw, 2))), (1.0, koniec())]


def asystent_zmiana():
    """Zmiana zawodnika: chorągiewka trzymana oburącz poziomo nad głową."""
    return [(0.0, dict()), (0.22, dict(**ramie('l', -162, -6, 38), **ramie('r', -162, -6, 38), h_pitch=-4)),
            (0.85, dict(**ramie('l', -164, -6, 36), **ramie('r', -164, -6, 36))), (1.0, koniec())]


def asystent_karny():
    """Rzut karny (asystent bez łączności): chorągiewka poziomo w poprzek klatki piersiowej."""
    return [(0.0, dict()), (0.25, dict(**ramie('r', 20, -55, 118, 10), **ramie('l', 30, -40, 100), h_yaw=-10)),
            (0.85, dict(**ramie('r', 20, -56, 120, 10))), (1.0, koniec())]


def rozgrzewka_krazenia():
    """Rozgrzewka (pętla): krążenia ramion w przód — obie ręce, pełny obrót barku."""
    return [(0.0, dict(**ramie('l', 52, 0, 10), **ramie('r', 52, 0, 10))),
            (0.25, dict(**ramie('l', -20, -82, 8), **ramie('r', -20, -82, 8))),
            (0.50, dict(**ramie('l', -150, -10, 6), **ramie('r', -150, -10, 6), h_pitch=-3)),
            (0.75, dict(**ramie('l', 10, 40, 8), **ramie('r', 10, 40, 8))),
            (1.0, dict(**ramie('l', 52, 0, 10), **ramie('r', 52, 0, 10)))]


def rozgrzewka_skretoskl():
    """Rozgrzewka (pętla): skręty tułowia z łokciami w bok."""
    rece = dict(**ramie('l', -35, -15, 95), **ramie('r', -35, -15, 95))
    return [(0.0, dict(rece)), (0.25, dict(rece, s_yaw=32, h_yaw=18, pyaw=6)), (0.5, dict(rece, s_yaw=0, h_yaw=0, pyaw=0)),
            (0.75, dict(rece, s_yaw=-32, h_yaw=-18, pyaw=-6)), (1.0, dict(rece, s_yaw=0, h_yaw=0, pyaw=0))]


def rozgrzewka_wymachy():
    """Rozgrzewka (pętla): wymachy prawej nogi przód–tył, lewa ręka w bok dla równowagi."""
    b = dict(**ramie('l', -30, 0, 10), **ramie('r', 40, 0, 20))
    return [(0.0, dict(b, R_gy=-0.13, R_lift=0.0)), (0.25, dict(R_gy=-0.48, R_lift=0.34, R_pitch=-8, s_pitch=-4)),
            (0.5, dict(R_gy=-0.10, R_lift=0.06, R_pitch=0, s_pitch=2)), (0.75, dict(R_gy=0.28, R_lift=0.16, R_pitch=20, s_pitch=6)),
            (1.0, dict(R_gy=-0.13, R_lift=0.0, R_pitch=0, s_pitch=2))]


def lawka_radosc(T):
    pozy = [(0.0, dict(SIEDZI)),
            (0.20, dict(pz=-0.42, ppitch=24, s_pitch=24, L_gy=-0.34, R_gy=-0.34, L_abd=30, R_abd=30, L_sw=10, R_sw=10, h_pitch=-10)),
            (0.34, dict(pz=-0.18, ppitch=10, s_pitch=6, L_gy=-0.30, R_gy=-0.30, L_kpe=0, R_kpe=0, L_abd=-60, R_abd=-60, L_el=30, R_el=30)),
            (0.44, dict(pz=-0.03, ppitch=-2, s_pitch=-12, L_abd=-150, R_abd=-150, L_el=10, R_el=10, L_piesc=1, R_piesc=1, h_pitch=-24, stab=0.0, L_pitch=30, R_pitch=30)),
            (0.66, dict(pz=-0.03, L_pitch=0, R_pitch=0)),
            (0.76, dict(pz=-0.14, ppitch=8, L_abd=-120, R_abd=-120, L_el=40, R_el=40)),
            (1.00, koniec(L_gy=-0.30, R_gy=-0.30, L_abd=-130, R_abd=-130, L_el=30, R_el=30, L_piesc=1, R_piesc=1, h_pitch=-15))]
    return pozy, lot_balistyczny(0.44, 0.66, T, z0=-0.03, stopy=0.0)


def za_glowe():
    rece = dict(**ramie('l', -95, -25, 135), **ramie('r', -95, -25, 135))  # dłonie na głowie (FK — łokieć zawsze w zawiasie)
    return [(0.0, dict()), (0.18, dict(rece, s_pitch=-10, h_pitch=-20, stab=0.3, py=0.04)), (0.40, dict(s_pitch=-14, h_pitch=-26, pyaw=10, s_yaw=6)),
            (0.62, dict(s_pitch=8, h_pitch=20, pyaw=-6, s_yaw=-4, L_el=138, R_el=138)), (0.85, dict(s_pitch=4, h_pitch=10, pyaw=0, s_yaw=0)), (1.0, koniec())]


def siedzi_nerwy():
    """Siedzi na ławce (pętla): łokcie na kolanach, splecione dłonie, podryg prawej nogi."""
    b = dict(SIEDZI, ppitch=8, s_pitch=30, h_pitch=-24, stab=0.0, L_ik=1, R_ik=1, L_hx=0.03, R_hx=-0.03, L_hy=-0.42, R_hy=-0.42, L_hz=0.72, R_hz=0.72,
             L_ex=1, R_ex=-1, L_ez=-0.8, R_ez=-0.8)
    return [(0.0, b), (0.125, dict(R_pitch=25)), (0.25, dict(R_pitch=0)), (0.375, dict(R_pitch=25)), (0.5, dict(R_pitch=0, h_yaw=8)),
            (0.625, dict(R_pitch=25)), (0.75, dict(R_pitch=0)), (0.875, dict(R_pitch=25, h_yaw=0)), (1.0, dict(R_pitch=0))]


def kucniecie():
    """Trener w kucki przy linii (pętla): przedramiona na udach, wzrok na boisko."""
    b = dict(pz=-0.56, ppitch=18, s_pitch=22, L_gy=-0.22, R_gy=-0.10, L_gx=0.18, R_gx=-0.18, L_pitch=5, R_pitch=40, L_kp=20, R_kp=-20,
             L_abd=40, R_abd=40, L_sw=-45, R_sw=-45, L_el=70, R_el=70, h_pitch=-22, stab=0.0)
    return [(0.0, b), (0.5, dict(px=0.01, h_yaw=12)), (1.0, dict(px=0.0, h_yaw=0))]


def dyryguje():
    """Trener dyryguje (pętla): prawa ręka wskazuje, lewa macha „do przodu”."""
    return [(0.0, dict(**ramie('r', -30, -70, 8), **ramie('l', 30, -20, 80), h_yaw=-10)),
            (0.25, dict(**ramie('r', -34, -72, 8), **ramie('l', -10, -60, 100), s_yaw=6)),
            (0.5, dict(**ramie('r', -20, -80, 10), **ramie('l', 30, -20, 80), s_yaw=-4, h_yaw=10)),
            (0.75, dict(**ramie('r', -34, -72, 8), **ramie('l', -10, -60, 100), s_yaw=6)),
            (1.0, dict(**ramie('r', -30, -70, 8), **ramie('l', 30, -20, 80), s_yaw=0, h_yaw=-10))]


def bieg_bokiem(nazwa, styl, kier, chor=False):
    """Bieg bokiem sędziego/asystenta: krok dostawny generatora + głowa i tułów zwrócone ku akcji; asystent z ręką z chorągiewką."""
    c = krok_boczny(nazwa, styl, kier)
    stara = c.poza
    def poza(sz, t, dt):
        r = stara(sz, t, dt)
        sz.wzgledny('neck_01', Q((Z, 14 * kier))); sz.wzgledny('head', Q((Z, 14 * kier)))
        if chor: sz.reka_fk('r', 34, -26, 0, 12)  # chorągiewka trzymana w dół-przód
        return r
    c.poza = poza; c.opis = ('asystent' if chor else 'sędzia') + ': bieg bokiem (krok dostawny), wzrok na akcję'
    return c


# ——— sesja 4 (23.12): sygnały brakujące w meczu 3D (lista AI sędziów sesji 6, engine/aiSedziow3d/sygnaly.ts) i futsal ———
def aut():
    """Sędzia: rzut z autu — ręka poziomo w bok, w kierunku wrzutu (drużyny wykonującej)."""
    return [(0.0, dict()), (0.20, dict(**ramie('r', -36, -38, 3), s_yaw=-6, h_yaw=-14)), (0.80, dict(**ramie('r', -38, -40, 3))), (1.0, koniec())]


def asystent_faul():
    """Asystent: faul — chorągiewka w górę, machnięcie (kilka ruchów nadgarstka/przedramienia), potem kierunek rzutu wolnego."""
    return [(0.0, dict()), (0.12, dict(**ramie('r', -160, -8, 2))),
            (0.22, dict(**ramie('r', -158, -2, 14))), (0.30, dict(**ramie('r', -158, -14, 4))),
            (0.38, dict(**ramie('r', -158, -2, 14))), (0.46, dict(**ramie('r', -158, -14, 4))),
            (0.62, dict(**ramie('r', -36, -40, 2), s_yaw=-8, h_yaw=-20)), (0.88, dict(**ramie('r', -38, -42, 2))), (1.0, koniec())]


def spalony_strona(abd):
    """Asystent: spalony — chorągiewka w górę, potem w kierunku miejsca: dalsza część boiska 45° w górę, bliższa 45° w dół (IFAB)."""
    return [(0.0, dict()), (0.15, dict(**ramie('r', -160, -8, 2))), (0.45, dict(**ramie('r', -162, -6, 2))),
            (0.60, dict(**ramie('r', abd, -50, 2), s_yaw=-10, h_yaw=-25)), (0.88, dict(**ramie('r', abd - 2, -52, 2))), (1.0, koniec())]


def tablica_w_gore():
    """Sędzia techniczny: tablica zmian / doliczonego czasu trzymana oburącz nad głową, zwrócona ku boisku."""
    return [(0.0, dict()), (0.25, dict(**ramie('l', -140, -20, 40), **ramie('r', -140, -20, 40), h_pitch=-6)),
            (0.85, dict(**ramie('l', -142, -20, 38), **ramie('r', -142, -20, 38))), (1.0, koniec())]


def odliczanie(n):
    """Widoczne odliczanie (bramkarz trzyma piłkę — 11 × 11: ostatnie 5 s; futsal: 4 s): ręka uniesiona, rytmiczne „odliczenia”."""
    kl = [(0.0, dict()), (0.08, dict(**ramie('r', -150, -18, 6), h_pitch=-4))]
    for i in range(n):
        a = 0.08 + (i + 0.5) * 0.84 / n; b = 0.08 + (i + 1) * 0.84 / n
        kl += [(a, dict(**ramie('r', -146, -22, 12))), (b, dict(**ramie('r', -150, -18, 6)))]
    return kl + [(1.0, koniec())]


def futsal_czas():
    """Futsal: przerwa na żądanie — dłonie w kształt litery „T” przed klatką piersiową (lewa pionowo, prawa poziomo na górze)."""
    return [(0.0, dict()), (0.22, dict(**ramie('l', -20, -70, 95, 0), **ramie('r', -55, -72, 100, 70), h_pitch=4)),
            (0.85, dict(**ramie('l', -22, -70, 96, 0), **ramie('r', -56, -72, 100, 70))), (1.0, koniec())]


def futsal_piaty_faul():
    """Futsal, 5. faul akumulowany (Przepisy Futsalu 2025/26 s. 127): ręka wysoko w górę z otwartą dłonią (5 palców),
    druga wskazuje ławkę drużyny, która faulowała (wariant L/P — strona ławki)."""
    return [(0.0, dict()), (0.22, dict(**ramie('r', -158, -10, 3), **ramie('l', 10, 40, 4), s_yaw=6, h_yaw=18)),
            (0.85, dict(**ramie('r', -160, -9, 3), **ramie('l', 8, 42, 4), s_yaw=6, h_yaw=18)), (1.0, koniec())]


def futsal_faul_po_korzysci():
    """Futsal, faul akumulowany po korzyści (s. 129): kroki I–II — przedramiona poziomo jedno nad drugim, ruch góra–dół;
    krok III — uniesiony palec wskazujący (wariant L/P)."""
    gora = dict(**ramie('r', -62, -72, 100, 0), **ramie('l', -34, -72, 100, 0), h_pitch=4)
    dol = dict(**ramie('r', -50, -72, 100, 0), **ramie('l', -46, -72, 100, 0), h_pitch=4)
    return [(0.0, dict()), (0.14, gora), (0.24, dol), (0.34, gora), (0.44, dol), (0.54, gora),
            (0.62, dict(**ramie('r', -90, -45, 45, 30), **ramie('l', 30, -30, 40, 20), h_pitch=0)),
            (0.72, dict(**ramie('r', -158, -10, 3), R_wskaz=1, **ramie('l', 52, 0, 14), h_pitch=-4)),
            (0.90, dict(**ramie('r', -160, -9, 3), R_wskaz=1)), (1.0, koniec())]


def katalog_sedzia_lawka(styl, sfx):
    k = Kat(styl, sfx)
    for kier, s_ in ((1, 'L'), (-1, 'P')):
        c = bieg_bokiem('sedziaBiegBokiem' + s_ + sfx, styl, kier); c.grupa = 'sedzia'; k.K.append(c)
        c = bieg_bokiem('asystentBiegBokiem' + s_ + sfx, styl, kier, chor=True); c.grupa = 'sedzia'; k.K.append(c)
    k.a('sedziaWskazanie', 40, wskazanie(), 'sedzia', 'sędzia: rzut wolny — ręka poziomo w kierunku ataku')
    k.a('sedziaKarny', 45, karny(), 'sedzia', 'sędzia: rzut karny — wskazanie punktu karnego')
    k.a('sedziaKartka', 50, kartka(), 'sedzia', 'sędzia: kartka — dłoń do kieszonki, ręka pionowo w górę')
    k.a('sedziaGwizdek', 30, gwizdek(), 'sedzia', 'sędzia: gwizdek przy ustach')
    k.a('sedziaKorzysc', 45, korzysc(), 'sedzia', 'sędzia: korzyść — obie ręce do przodu')
    k.a('asystentChoragiewka', 50, chorag_gora(), 'sedzia', 'asystent: chorągiewka pionowo w górę')
    k.a('asystentSpalony', 60, spalony(), 'sedzia', 'asystent: spalony — chorągiewka w górę, potem poziomo (środek boiska)')
    k.a('sedziaPosredni', 60, posredni(), 'sedzia', 'sędzia: rzut wolny pośredni — ręka pionowo nad głową')
    k.a('sedziaRozny', 40, rozny(), 'sedzia', 'sędzia: rzut rożny — ręka skośnie w górę ku chorągiewce')
    k.a('sedziaOdBramki', 40, od_bramki(), 'sedzia', 'sędzia: rzut od bramki — wskazanie pola bramkowego')
    k.a('sedziaVarSluchawka', 60, var_sprawdzenie(), 'sedzia', 'sędzia: sprawdzenie VAR — palec przy słuchawce, ręka wstrzymuje grę')
    k.a('sedziaVarEkran', 50, var_ekran(), 'sedzia', 'sędzia: weryfikacja VAR — zarys ekranu obiema rękami')
    k.a('asystentWrzut', 50, asystent_kierunek(-80, -8), 'sedzia', 'asystent: rzut z autu — chorągiewka skośnie w górę w kierunku ataku', lustrzane=True)
    k.a('asystentRozny', 50, asystent_kierunek(8, -10), 'sedzia', 'asystent: rzut rożny — chorągiewka skośnie w dół ku chorągiewce rożnej')
    k.a('asystentOdBramki', 50, asystent_kierunek(-35, -60), 'sedzia', 'asystent: rzut od bramki — chorągiewka poziomo ku polu bramkowemu')
    k.a('asystentZmiana', 60, asystent_zmiana(), 'sedzia', 'asystent: zmiana zawodnika — chorągiewka oburącz nad głową')
    k.a('asystentKarny', 60, asystent_karny(), 'sedzia', 'asystent: rzut karny — chorągiewka w poprzek klatki piersiowej')
    k.a('sedziaRozgrzewkaKrazenia', 40, rozgrzewka_krazenia(), 'sedzia', 'rozgrzewka sędziów (pętla): krążenia ramion', petla=True)
    k.a('sedziaRozgrzewkaSkrety', 48, rozgrzewka_skretoskl(), 'sedzia', 'rozgrzewka sędziów (pętla): skręty tułowia', petla=True)
    k.a('sedziaRozgrzewkaWymachy', 40, rozgrzewka_wymachy(), 'sedzia', 'rozgrzewka sędziów (pętla): wymachy nóg przód–tył', petla=True)
    k.a('sedziaAut', 40, aut(), 'sedzia', 'sędzia: rzut z autu — ręka poziomo w kierunku wrzutu')
    k.a('asystentFaul', 70, asystent_faul(), 'sedzia', 'asystent: faul — chorągiewka w górę, machnięcie, kierunek rzutu wolnego')
    k.a('asystentSpalonyDalsza', 60, spalony_strona(-80), 'sedzia', 'asystent: spalony na dalszej części boiska — chorągiewka 45° w górę')
    k.a('asystentSpalonyBlizsza', 60, spalony_strona(5), 'sedzia', 'asystent: spalony na bliższej części boiska — chorągiewka 45° w dół')
    k.a('technicznyTablica', 80, tablica_w_gore(), 'sedzia', 'sędzia techniczny: tablica oburącz nad głową')
    k.a('sedziaOdliczanie', 165, odliczanie(5), 'sedzia', 'sędzia: widoczne odliczanie 5 s (bramkarz trzyma piłkę)')
    k.a('futsalOdliczanie', 135, odliczanie(4), 'sedzia', 'futsal: odliczanie 4 s (wznowienie, bramkarz)')
    k.a('futsalCzas', 60, futsal_czas(), 'sedzia', 'futsal: przerwa na żądanie — dłonie w „T”')
    k.a('futsalPiatyFaul', 70, futsal_piaty_faul(), 'sedzia', 'futsal: 5. faul akumulowany — ręka w górę z otwartą dłonią, druga ku ławce', lustrzane=True)
    k.a('futsalFaulPoKorzysci', 110, futsal_faul_po_korzysci(), 'sedzia', 'futsal: faul akumulowany po korzyści — przedramiona góra–dół, potem palec wskazujący', lustrzane=True)
    p, f = lawka_radosc(1.5); k.a('lawkaRadosc', 45, p, 'lawka', 'ławka: zerwanie się z ławki, wyskok, ręce w górę', nadpisz=f)
    k.a('lawkaZaGlowe', 50, za_glowe(), 'lawka', 'ławka/trener: złapanie się za głowę (niewykorzystana sytuacja)')
    k.a('lawkaNerwy', 48, siedzi_nerwy(), 'lawka', 'ławka: nerwowe siedzenie (pętla) — łokcie na kolanach, podryg nogi', petla=True)
    k.a('trenerKucki', 60, kucniecie(), 'lawka', 'trener w kucki przy linii (pętla)', petla=True)
    k.a('trenerDyryguje', 48, dyryguje(), 'lawka', 'trener dyryguje (pętla): wskazanie i ponaglanie', petla=True)
    return k.K
