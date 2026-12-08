# Katalog klipów studia ruchu. Dwa źródła:
#  (1) wzorce mocap (CMU, wolna licencja — zrodla.json) przeniesione na rig gry (retarget.py),
#  (2) model biomechaniczny: pozy kluczowe z parametrami z literatury biomechaniki sportu (pozy_*.py), interpolacja monotoniczna
#      (akcje.py z generatora silnika). Każdy klip w wariantach stylu: neutralny (bez przyrostka), @dynamiczny, @oszczedny, @dnaN.
from retarget import KlipMocap
from pozy_pilkarz import katalog_pilkarz
from pozy_bramkarz import katalog_bramkarz
from pozy_sedzia import katalog_sedzia_lawka
from pozy_aaa import katalog_aaa  # #56: wślizgi, ślizg na kolanach, bramkarz 1 na 1


def katalog(styl, nazwa_stylu):
    sfx = '' if nazwa_stylu == 'neutralny' else '@' + nazwa_stylu
    K = []
    def M(nazwa, wz, grupa, opis, kontakt=None, **kw):
        st = dict(styl, kadencja=1.0) if kontakt else styl  # klipy z kontaktem piłki: tempo stałe (gra czeka na kontakt po 0,43 s)
        k = KlipMocap(nazwa + sfx, wz, styl=st, opis=opis, **kw); k.grupa = grupa; K.append(k)
        k.kontakt_s = (kontakt / k.T) if kontakt else None
        if kontakt: k.prog_skoku = 70  # stopa przy kontakcie ~12–13 m/s (nagranie): duże obroty stopy na klatkę są prawdziwe
        return k
    # —— strzały: trzy wykonania z nagrań (różni wykonawcy) — gra wybiera z DNA
    M('strzalPodbicie', 'strzal_10_02', 'strzal', 'strzał podbiciem — mocap: ostatni krok, noga postawna obok piłki, zamach, kontakt, wybrzmienie', kontakt=0.43)
    M('strzalPodbicieB', 'strzal_10_05', 'strzal', 'strzał podbiciem — szybszy rozbieg (drugie wykonanie)', kontakt=0.43)
    M('strzalPodbicieC', 'strzal_11_01', 'strzal', 'strzał podbiciem — inny wykonawca', kontakt=0.43)
    # —— zmiana kierunku w biegu
    M('zmianaKierunkuL', 'zmiana_l', 'drybling', 'bieg ze zmianą kierunku w lewo — odbicie z nogi zewnętrznej (mocap)')
    M('zmianaKierunkuP', 'zmiana_p', 'drybling', 'bieg ze zmianą kierunku w prawo (mocap)')
    M('hamowanieNagle', 'hamowanie_nagle', 'lokomocja', 'nagłe zatrzymanie z truchtu (mocap)')
    # —— pojedynki: wstawanie po upadku
    k = M('wstawanieBrzuch', 'wstawanie_brzuch', 'pojedynek', 'wstawanie z leżenia na brzuchu (mocap, tempo ×1,6 — piłkarz wstaje szybko)', slizg_dozwolony=True, tempo=1.6); k.lezy = True
    k = M('wstawaniePlecy', 'wstawanie_plecy', 'pojedynek', 'wstawanie z leżenia na plecach (mocap, tempo ×1,6)', slizg_dozwolony=True, tempo=1.6); k.lezy = True
    # —— ławka, trener
    M('lawkaWstaje', 'lawka_wstaje', 'lawka', 'wstawanie z ławki (mocap)', tempo=1.15)
    M('trenerZlosc', 'zlosc', 'lawka', 'trener/rezerwowy: gestykulacja ze złością (mocap)')
    # —— cieszynki
    M('radoscGwiazda', 'gwiazda', 'cieszynka', 'cieszynka: gwiazda (mocap)', slizg_dozwolony=True); K[-1].prog_skoku = 90; K[-1].lezy = True
    K += katalog_pilkarz(styl, sfx)
    K += katalog_bramkarz(styl, sfx)
    K += katalog_sedzia_lawka(styl, sfx)
    K += katalog_aaa(styl, sfx)
    for k in K:
        if not hasattr(k, 'v_proj'): k.v_proj = 0.0
    return K
