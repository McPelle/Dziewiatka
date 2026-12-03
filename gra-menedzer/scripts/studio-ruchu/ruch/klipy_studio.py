# Katalog klipów studia ruchu. Dwa źródła:
#  (1) wzorce mocap (CMU, wolna licencja — zrodla.json) przeniesione na rig gry (retarget.py),
#  (2) model biomechaniczny: pozy kluczowe z parametrami z literatury biomechaniki sportu (pozy_*.py), interpolacja monotoniczna
#      (akcje.py z generatora silnika). Każdy klip w wariantach stylu: neutralny (bez przyrostka), @dynamiczny, @oszczedny, @dnaN.
from retarget import KlipMocap
from pozy_pilkarz import katalog_pilkarz
from pozy_bramkarz import katalog_bramkarz
from pozy_sedzia import katalog_sedzia_lawka


def katalog(styl, nazwa_stylu):
    sfx = '' if nazwa_stylu == 'neutralny' else '@' + nazwa_stylu
    K = []
    def M(nazwa, wz, grupa, opis, **kw):
        k = KlipMocap(nazwa + sfx, wz, styl=styl, opis=opis, **kw); k.grupa = grupa; K.append(k); return k
    # —— strzały: trzy wykonania z nagrań (różni wykonawcy) — gra wybiera z DNA
    M('strzalPodbicie', 'strzal_10_02', 'strzal', 'strzał podbiciem — mocap: rozbieg, noga postawna obok piłki, zamach, kontakt, wybrzmienie')
    M('strzalPodbicieB', 'strzal_10_05', 'strzal', 'strzał podbiciem — szybszy rozbieg (drugie wykonanie)')
    M('strzalPodbicieC', 'strzal_11_01', 'strzal', 'strzał podbiciem — inny wykonawca (krótszy zamach)')
    # —— zmiana kierunku w biegu
    M('zmianaKierunkuL', 'zmiana_l', 'drybling', 'bieg ze zmianą kierunku w lewo — odbicie z nogi zewnętrznej (mocap)')
    M('zmianaKierunkuP', 'zmiana_p', 'drybling', 'bieg ze zmianą kierunku w prawo (mocap)')
    M('hamowanieNagle', 'hamowanie_nagle', 'lokomocja', 'nagłe zatrzymanie z truchtu (mocap)')
    # —— pojedynki: wstawanie po upadku
    k = M('wstawanieBrzuch', 'wstawanie_brzuch', 'pojedynek', 'wstawanie z leżenia na brzuchu (mocap)', slizg_dozwolony=True); k.lezy = True
    k = M('wstawaniePlecy', 'wstawanie_plecy', 'pojedynek', 'wstawanie z leżenia na plecach (mocap)', slizg_dozwolony=True); k.lezy = True
    # —— ławka, trener
    M('lawkaWstaje', 'lawka_wstaje', 'lawka', 'wstawanie z ławki (mocap)')
    M('trenerZlosc', 'zlosc', 'lawka', 'trener/rezerwowy: gestykulacja ze złością (mocap)')
    # —— cieszynki
    M('radoscGwiazda', 'gwiazda', 'cieszynka', 'cieszynka: gwiazda (mocap)', slizg_dozwolony=True)
    K += katalog_pilkarz(styl, sfx)
    K += katalog_bramkarz(styl, sfx)
    K += katalog_sedzia_lawka(styl, sfx)
    for k in K:
        if not hasattr(k, 'v_proj'): k.v_proj = 0.0
    return K
