# Soundtrack „Dziewiątki” — 50 własnych utworów (sesja 7, werdykt gracza 23.12.2026: styl pilotów FluidSynth + FluidR3_GM).
# Każdy utwór to osobna kompozycja z ziarna: własny motyw (melodia z rytmem), tonacja, skala, tempo, metrum i obsada
# instrumentów według przeznaczenia (menu, przed meczem, przerwa, wygrana, porażka, awans, spadek, puchar, transfery,
# sezon, święta, hala, plaża…). Trzy piloty zaakceptowane przez gracza (menu, przed meczem, trofeum) są na liście jako
# osobne pozycje (pilot_menu.py, pilot_mecz_trofeum.py). Unikalność pilnuje sam kompozytor: żadne dwa utwory nie mają
# wspólnego ciągu 6 interwałów z rytmem w melodii (inaczej nowe ziarno) ani tej samej pary tonacja + tempo + obsada.
#   python3 kompozytor.py <katalog_midi> [--tylko id,id]   → pliki .mid + lista.json (metadane dla gry)
# Renderowanie: buduj.sh (FluidSynth → MP3 64 kb/s). Licencja dźwięków: FluidR3_GM (MIT) — LICENCJE/MAPA.md.
import json, sys, random
import mido
from mido import Message, MidiFile, MidiTrack, MetaMessage

T = 480
SKALE = {"dur": [0, 2, 4, 5, 7, 9, 11], "moll": [0, 2, 3, 5, 7, 8, 10], "dor": [0, 2, 3, 5, 7, 9, 10], "mix": [0, 2, 4, 5, 7, 9, 10], "harm": [0, 2, 3, 5, 7, 8, 11]}
PROG = {
    "dur": [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 4], [5, 3, 0, 4], [0, 2, 3, 4], [0, 4, 3, 4], [3, 4, 0, 0], [0, 5, 1, 4], [0, 3, 0, 4], [3, 0, 4, 5]],
    "moll": [[0, 5, 2, 6], [0, 6, 5, 4], [0, 3, 4, 0], [0, 5, 3, 4], [0, 2, 5, 4], [5, 6, 0, 0], [0, 3, 6, 2], [0, 6, 3, 4]],
}
PROG["mix"] = [[0, 6, 3, 0], [0, 3, 6, 3], [0, 4, 6, 3]]; PROG["dor"] = [[0, 3, 0, 3], [0, 1, 3, 0], [0, 6, 3, 4]]; PROG["harm"] = PROG["moll"]

# Obsady (program GM 0–127): melodia, akompaniament, bas, pad / druga linia, kontrapunkt; wzorce akompaniamentu, basu i perkusji
STYLE = {
    "orkiestra": dict(mel=60, comp=48, bas=43, pad=49, kontra=71, wzComp="ostinato8", wzBas="root4", wzPerk="marsz", rytm="marsz"),
    "hymn":      dict(mel=61, comp=52, bas=43, pad=48, kontra=14, wzComp="sustain", wzBas="whole", wzPerk="kotly", rytm="hymn"),
    "poprock":   dict(mel=27, comp=29, bas=33, pad=16, kontra=0, wzComp="strum", wzBas="root8", wzPerk="rock", rytm="pop"),
    "elektro":   dict(mel=81, comp=89, bas=38, pad=90, kontra=80, wzComp="arp16", wzBas="oktawy8", wzPerk="four", rytm="pop"),
    "synth":     dict(mel=80, comp=88, bas=39, pad=95, kontra=98, wzComp="stab", wzBas="root8", wzPerk="four", rytm="pop"),
    "lofi":      dict(mel=4, comp=4, bas=32, pad=89, kontra=11, wzComp="lofi", wzBas="walking", wzPerk="lofi", rytm="swing"),
    "jazz":      dict(mel=65, comp=0, bas=32, pad=61, kontra=56, wzComp="jazz", wzBas="walking", wzPerk="swing", rytm="swing"),
    "ambient":   dict(mel=73, comp=88, bas=42, pad=91, kontra=0, wzComp="sustain", wzBas="whole", wzPerk="brak", rytm="wolny"),
    "dramat":    dict(mel=42, comp=0, bas=43, pad=49, kontra=40, wzComp="ballada", wzBas="whole", wzPerk="brak", rytm="wolny"),
    "funk":      dict(mel=61, comp=7, bas=36, pad=17, kontra=66, wzComp="stab", wzBas="funk", wzPerk="funk", rytm="funk"),
    "epicki":    dict(mel=60, comp=48, bas=43, pad=52, kontra=57, wzComp="staccato", wzBas="root8", wzPerk="taiko", rytm="marsz"),
    "rock":      dict(mel=30, comp=29, bas=34, pad=19, kontra=62, wzComp="power", wzBas="root8", wzPerk="rock", rytm="pop"),
    "latin":     dict(mel=114, comp=24, bas=32, pad=12, kontra=73, wzComp="montuno", wzBas="samba", wzPerk="samba", rytm="latin"),
    "reggae":    dict(mel=22, comp=17, bas=33, pad=24, kontra=11, wzComp="offbeat", wzBas="reggae", wzPerk="reggae", rytm="latin"),
    "indie":     dict(mel=26, comp=25, bas=33, pad=0, kontra=13, wzComp="strum", wzBas="root8", wzPerk="rock", rytm="pop"),
    "folk":      dict(mel=40, comp=21, bas=32, pad=73, kontra=72, wzComp="walc", wzBas="walc", wzPerk="walc", rytm="walc"),
    "pastoralka": dict(mel=73, comp=46, bas=32, pad=48, kontra=9, wzComp="walc", wzBas="walc", wzPerk="dzwonki", rytm="walc"),
    "koleda":    dict(mel=52, comp=19, bas=43, pad=48, kontra=14, wzComp="sustain", wzBas="whole", wzPerk="brak", rytm="hymn"),
    "walc":      dict(mel=40, comp=48, bas=43, pad=60, kontra=72, wzComp="walc", wzBas="walc", wzPerk="brak", rytm="walc"),
    "bigband":   dict(mel=56, comp=0, bas=32, pad=61, kontra=65, wzComp="jazz", wzBas="walking", wzPerk="swing", rytm="swing"),
    "bebny":     dict(mel=52, comp=48, bas=43, pad=61, kontra=56, wzComp="sustain", wzBas="root4", wzPerk="mlyn", rytm="hymn"),
}

# 47 kompozycji + 3 piloty = 50. (id, tytuł, wykonawca (fikcyjny), przeznaczenie, styl, skala, tonika MIDI, BPM, metrum, ziarno)
L = [
    ("menu-glowne", "Dziewiątka", "Orkiestra Dziewiątki", "menu", "PILOT", "dur", 62, 104, 4, 0),
    ("menu-noc", "Neon nad Bałtykiem", "Kapitan Retro", "menu", "synth", "moll", 57, 100, 4, 11),
    ("menu-poranek", "Stadion o świcie", "Biała Linia", "menu", "indie", "dur", 64, 126, 4, 12),
    ("menu-klub", "Klubowy korytarz", "Funk Okręgówki", "menu", "funk", "dor", 62, 108, 4, 13),
    ("przed-meczem", "Wyjście z tunelu", "Orkiestra Dziewiątki", "przed meczem", "PILOT", "moll", 57, 124, 4, 0),
    ("przed-meczem-rock", "Rozgrzewka", "Młyn", "przed meczem", "rock", "moll", 52, 138, 4, 21),
    ("przed-meczem-epicki", "Wieczór meczowy", "Sektorówka", "przed meczem", "epicki", "moll", 50, 132, 4, 22),
    ("przed-meczem-elektro", "Odliczanie", "DJ Orlik", "przed meczem", "elektro", "moll", 53, 128, 4, 23),
    ("przed-meczem-bebny", "Trybuna Północ", "Trybuna Północ", "przed meczem", "bebny", "dur", 55, 112, 4, 24),
    ("przerwa-lofi", "Szatnia o 22:00", "Lo-Fi Ławka", "przerwa", "lofi", "dur", 62, 82, 4, 31),
    ("przerwa-jazz", "Herbata w przerwie", "Kwartet Ławki", "przerwa", "jazz", "dur", 65, 96, 4, 32),
    ("przerwa-ambient", "Kwadrans", "Mgła nad Wodą", "przerwa", "ambient", "dur", 60, 72, 4, 33),
    ("wygrana-funk", "Złota bramka", "Funk Okręgówki", "wygrana", "funk", "dur", 62, 112, 4, 41),
    ("wygrana-poprock", "Trzy punkty", "Biała Linia", "wygrana", "poprock", "dur", 67, 132, 4, 42),
    ("wygrana-latin", "Taniec przy chorągiewce", "Sol y Gol", "wygrana", "latin", "dur", 60, 120, 4, 43),
    ("wygrana-synth", "Pod jupiterami", "Kapitan Retro", "wygrana", "synth", "dur", 64, 124, 4, 44),
    ("porazka-ambient", "Pusta trybuna", "Mgła nad Wodą", "porażka", "ambient", "moll", 57, 70, 4, 51),
    ("porazka-fortepian", "Powrót autokarem", "Trio Kalendarz", "porażka", "dramat", "moll", 55, 76, 4, 52),
    ("porazka-lofi", "Kawa z prezesem", "Lo-Fi Ławka", "porażka", "lofi", "moll", 59, 78, 4, 53),
    ("remis", "Punkt na wyjeździe", "Trampki", "remis", "indie", "mix", 62, 110, 4, 61),
    ("awans-epicki", "Noc awansu", "Baraż", "awans", "epicki", "dur", 62, 128, 4, 71),
    ("awans-hymn", "Wyżej", "Chór Kibiców", "awans", "hymn", "dur", 58, 92, 4, 72),
    ("spadek-dramat", "Ostatnia kolejka", "Trio Kalendarz", "spadek", "dramat", "harm", 50, 66, 4, 81),
    ("spadek-ambient", "Po sezonie", "Mgła nad Wodą", "spadek", "ambient", "moll", 52, 60, 4, 82),
    ("puchar-final", "Finał", "Sektorówka", "puchar", "epicki", "moll", 55, 140, 4, 91),
    ("puchar-ceremonia", "Ceremonia", "Orkiestra Dziewiątki", "puchar", "PILOT", "dur", 63, 88, 4, 0),
    ("puchar-runda", "Puchar na wsi", "Spalony", "puchar", "rock", "dur", 57, 134, 4, 93),
    ("transfery-elektro", "Okno transferowe", "Klauzula", "transfery", "elektro", "moll", 62, 126, 4, 101),
    ("transfery-funk", "Negocjacje", "Funk Okręgówki", "transfery", "funk", "mix", 57, 104, 4, 102),
    ("sezon-start", "Pierwsza kolejka", "Orkiestra Dziewiątki", "sezon", "orkiestra", "dur", 60, 120, 4, 111),
    ("sezon-podsumowanie", "Kronika sezonu", "Chór Kibiców", "sezon", "hymn", "dur", 65, 84, 4, 112),
    ("sezon-oboz", "Przedsezonowy obóz", "Dwa Treningi", "sezon", "funk", "moll", 64, 100, 4, 113),
    ("sezon-zima", "Zimowa przerwa", "Kalendarz", "sezon", "pastoralka", "dur", 67, 90, 3, 114),
    ("swieta-pastoralka", "Opłatek w szatni", "Kapela Spod Trybuny", "święta", "pastoralka", "dur", 65, 96, 3, 121),
    ("swieta-koleda", "Cicha szatnia", "Chór Kibiców", "święta", "koleda", "dur", 60, 72, 3, 122),
    ("swieta-walc", "Śnieg na murawie", "Orkiestra Dziewiątki", "święta", "walc", "dur", 62, 150, 3, 123),
    ("hala-elektro", "Parkiet", "DJ Orlik", "hala", "elektro", "moll", 57, 128, 4, 131),
    ("hala-synth", "Pięciu na pięciu", "Kapitan Retro", "hala", "synth", "dur", 60, 120, 4, 132),
    ("hala-rock", "Bandy", "Spalony", "hala", "rock", "mix", 64, 146, 4, 133),
    ("plaza-samba", "Piasek", "Sol y Gol", "plaża", "latin", "dur", 65, 104, 4, 141),
    ("plaza-reggae", "Promenada", "Bryza", "plaża", "reggae", "dur", 67, 92, 4, 142),
    ("plaza-tropik", "Bałtycka plaża", "Sol y Gol", "plaża", "latin", "mix", 62, 116, 4, 143),
    ("derby-rock", "Derby", "Młyn", "derby", "rock", "moll", 52, 150, 4, 151),
    ("derby-epicki", "Miasto na dwa kolory", "Sektorówka", "derby", "epicki", "harm", 57, 136, 4, 152),
    ("kadra-hymn", "Z orłem na piersi", "Orkiestra Dziewiątki", "kadra", "orkiestra", "dur", 58, 100, 4, 161),
    ("kadra-mazurek", "Mazurek trybun", "Kapela Spod Trybuny", "kadra", "folk", "dur", 62, 132, 3, 162),
    ("puchary-noc", "Europejska noc", "Sektorówka", "puchary europejskie", "epicki", "moll", 53, 120, 4, 171),
    ("akademia", "Wiosna w akademii", "Trampki", "akademia", "indie", "dur", 67, 128, 4, 181),
    ("gala", "Gala Dziewiątki", "Big Band Ławka", "gala i nagrody", "bigband", "dur", 58, 132, 4, 191),
    ("kronika", "Dawne mecze", "Trio Kalendarz", "historia klubu", "dramat", "dor", 50, 80, 4, 201),
]
PILOTY = {"menu-glowne": "motyw_menu", "przed-meczem": "motyw_przed_meczem", "puchar-ceremonia": "motyw_trofeum"}


def akord(skala, ton, st, siodma=False):
    sk = SKALE[skala]
    def s(k): return ton + sk[k % 7] + 12 * (k // 7)
    n = [s(st), s(st + 2), s(st + 4)]
    if siodma: n.append(s(st + 6))
    return n


def melodia(r, skala, ton, prog, takty, metrum, rytm, gora):
    """Motyw 2 takty → wariant (sekwencja wg harmonii) → odpowiedź z kadencją. Zwraca [(start, dl, nuta)]."""
    sk = SKALE[skala]
    KOM = {  # komórki rytmiczne (ćwierćnuty) na takt
        "marsz": [[1, .5, .5, 1, 1], [1.5, .5, 1, 1], [.5, .5, 1, 2], [1, 1, 1, .5, .5]],
        "hymn": [[2, 1, 1], [1, 1, 2], [3, 1], [1.5, .5, 2], [4]],
        "pop": [[.5, 1, .5, 1, 1], [1, .5, .5, 2], [.5, .5, .5, .5, 2], [1.5, 1.5, 1]],
        "swing": [[1, .5, .5, 1, 1], [.5, 1, .5, 2], [1.5, .5, 1, 1], [.5, .5, 1, .5, 1.5]],
        "wolny": [[4], [2, 2], [3, 1], [2, 1, 1]],
        "funk": [[.5, .25, .25, .5, .5, 1, 1], [.75, .75, .5, 2], [.5, .5, .25, .75, 2], [1, .5, .5, .5, 1.5]],
        "latin": [[.75, .75, .5, 1, 1], [1, .5, 1, .5, 1], [.5, 1, .5, .5, 1.5], [1.5, 1, 1.5]],
        "walc": [[1, 1, 1], [2, 1], [1.5, .5, 1], [3]],
    }[rytm]
    if metrum == 3: KOM = [k for k in KOM if abs(sum(k) - 3) < 1e-6] or [[1, 1, 1], [2, 1], [1.5, .5, 1], [3]]
    else: KOM = [k for k in KOM if abs(sum(k) - 4) < 1e-6]
    def stopien_nuty(st): return ton + 12 + sk[st % 7] + 12 * (st // 7)
    out = []; poz = 4 + r.randint(-1, 2)  # stopień w skali (od toniki +1 okt.)
    motyw = []
    for t in range(2):  # motyw
        kom = r.choice(KOM); cz = 0
        for i, d in enumerate(kom):
            ak = prog[t % len(prog)]
            if i == 0: poz = min([ak, ak + 2, ak + 4, ak + 7, ak + 9], key=lambda x: abs(x - poz) + r.random() * 1.5)
            else: poz += r.choice([-2, -1, -1, 1, 1, 2, 3, -3])
            poz = max(1, min(gora, poz)); motyw.append((t * metrum + cz, d, poz)); cz += d
    zrodlo = motyw
    for t0 in range(0, takty, 2):
        blok = (t0 // 2) % 4
        if blok == 0: fr = zrodlo
        elif blok == 1: przes = prog[(t0) % len(prog)] - prog[0]; fr = [(s, d, max(1, min(gora, p + przes))) for (s, d, p) in zrodlo]  # sekwencja
        elif blok == 2:  # odpowiedź: odwrócenie konturu
            o = zrodlo[0][2]; fr = [(s, d, max(1, min(gora, o - (p - o) + r.choice([0, 0, 1])))) for (s, d, p) in zrodlo]
        else:  # kadencja: rytm motywu, zejście do toniki
            n = len(zrodlo); fr = [(s, d, max(1, min(gora, zrodlo[0][2] - round(i * (zrodlo[0][2] - 7) / max(1, n - 1))))) for i, (s, d, _) in enumerate(zrodlo)]
            s0, d0, _ = fr[-1]; fr[-1] = (s0, d0, 7)
        for (s, d, p) in fr: out.append((t0 * metrum + s, d, stopien_nuty(p)))
    return out


def odcisk(mel):
    return [(mel[i + 1][2] - mel[i][2], round(mel[i][1] * 4)) for i in range(len(mel) - 1)]


def ngramy(mel, n=6):
    o = odcisk(mel); return {tuple(o[i:i + n]) for i in range(len(o) - n + 1)}


def komponuj(spec, ziarno_dod=0):
    id_, tytul, wyk, przezn, styl, skala, ton, bpm, metrum, ziarno = spec
    r = random.Random(ziarno * 7919 + ziarno_dod * 104729)
    S = STYLE[styl]
    pA = r.choice(PROG.get(skala, PROG["dur"])); pB = r.choice([p for p in PROG.get(skala, PROG["dur"]) if p != pA] or [pA])
    siodma = styl in ("lofi", "jazz", "bigband", "funk", "synth")
    gora = 11 if styl in ("hymn", "koleda", "ambient", "dramat") else 13
    melA = melodia(r, skala, ton, pA, 8, metrum, S["rytm"], gora); melB = melodia(r, skala, ton, pB, 8, metrum, S["rytm"], gora + 1)
    plan = [("intro", pA, 4, .55), ("A", pA, 8, .75), ("B", pB, 8, .9), ("A2", pA, 8, 1.0), ("outro", pA, 4, .7)]
    tory = {k: [] for k in ("mel", "comp", "bas", "pad", "kontra", "perk")}
    b = 0.0; M = metrum
    swing = S["rytm"] == "swing"
    def sw(x): return x + (0.17 if swing and abs((x * 2) % 2 - 1) < 1e-6 else 0)  # ósemki swingowane
    for nazwa, prog, takty, en in plan:
        for t in range(takty):
            st = b + t * M; ak = akord(skala, ton, prog[t % len(prog)], siodma); g = int(52 + 58 * en)
            # pad: cały takt
            if nazwa != "intro" or styl in ("ambient", "hymn", "koleda", "dramat"):
                for n in ak[:3]: tory["pad"].append((st, M, n + 12, int(g * .55)))
            wz = S["wzComp"]
            if wz == "sustain": [tory["comp"].append((st, M, n + 12, int(g * .8))) for n in ak]
            elif wz == "ostinato8": [tory["comp"].append((st + k * .5, .5, ak[[0, 1, 2, 1][k % 4]] + 12, g - 8 + (10 if k % 2 == 0 else 0))) for k in range(M * 2)]
            elif wz == "arp16": [tory["comp"].append((st + k * .25, .25, (ak + [ak[0] + 12])[k % 4] + 12, g - 15)) for k in range(M * 4)]
            elif wz == "strum": [tory["comp"].append((st + k * .5, .45, n, g - (0 if k in (0, 4) else 18))) for k in range(M * 2) if k not in (3,) for n in ak]
            elif wz == "power": [tory["comp"].append((st + k * .5, .45, n, g)) for k in range(M * 2) for n in (ak[0], ak[0] + 7, ak[0] + 12)]
            elif wz == "stab": [tory["comp"].append((st + k, .25, n + 12, g - 5)) for k in (0.5, 1.75, 2.5, 3.5) if k < M for n in ak]
            elif wz == "offbeat": [tory["comp"].append((st + k + .5, .3, n + 12, g - 10)) for k in range(M) for n in ak]
            elif wz == "staccato": [tory["comp"].append((st + k * .25, .2, ak[0] + 12 + (12 if k % 8 == 6 else 0), g - (0 if k % 4 == 0 else 20))) for k in range(M * 4)]
            elif wz == "montuno": [tory["comp"].append((st + k * .5, .4, ak[[0, 2, 1, 2, 0, 1, 2, 1][k % 8]] + 12, g - 12)) for k in range(M * 2) if k not in (2, 5)]
            elif wz == "walc": tory["comp"].extend([(st + k, .8, n + 12, g - 15) for k in range(1, M) for n in ak])
            elif wz == "ballada": [tory["comp"].append((st + k, 1, (ak + [ak[0] + 12])[k % 4] + 12, g - 10)) for k in range(M)]
            elif wz == "jazz": [tory["comp"].append((sw(st + k), .6, n + 12, g - 18)) for k in (0, 1.5, 2.5) if k < M for n in ak]
            elif wz == "lofi": [tory["comp"].append((st + k, 1.8, n + 12, g - 22)) for k in (0, 2) if k < M for n in ak]
            wb = S["wzBas"]; rb = ak[0] - 12 if ak[0] >= 52 else ak[0]
            if wb == "root4": [tory["bas"].append((st + k, 1, rb, g)) for k in range(M)]
            elif wb == "root8": [tory["bas"].append((st + k * .5, .45, rb, g - (0 if k % 2 == 0 else 12))) for k in range(M * 2)]
            elif wb == "oktawy8": [tory["bas"].append((st + k * .5, .45, rb + (12 if k % 2 else 0), g)) for k in range(M * 2)]
            elif wb == "whole": tory["bas"].append((st, M, rb, g))
            elif wb == "walking": [tory["bas"].append((sw(st + k), .9, rb + [0, 4 if skala in ("dur", "mix") else 3, 7, 5][k % 4], g - 5)) for k in range(M)]
            elif wb == "funk": [tory["bas"].append((st + k, .2, rb + o, g)) for k, o in ((0, 0), (.75, 12), (1.5, 0), (2, 7), (2.75, 10), (3.5, 12)) if k < M]
            elif wb == "samba": [tory["bas"].append((st + k, .4, rb + o, g)) for k, o in ((0, 0), (1.5, 7), (2, 0), (3.5, 7)) if k < M]
            elif wb == "reggae": [tory["bas"].append((st + k, .4, rb + o, g)) for k, o in ((0, 0), (.75, 0), (1.5, 7), (2.5, 5), (3, 3)) if k < M]
            elif wb == "walc": tory["bas"].append((st, 1, rb + (7 if t % 2 else 0), g))
            # perkusja (kanał 10)
            wp = S["wzPerk"]; P = tory["perk"]
            if nazwa == "intro" and wp not in ("brak", "kotly", "dzwonki"): wp = "intro"
            if wp == "rock": [P.append((st + k, .25, 36 if k % 2 == 0 else 38, g)) for k in range(M)]; [P.append((st + k * .5, .25, 42, g - 25)) for k in range(M * 2)]
            elif wp == "four": [P.append((st + k, .25, 36, g)) for k in range(M)]; [P.append((st + k + .5, .25, 46 if en > .8 else 42, g - 30)) for k in range(M)]; [P.append((st + k, .25, 39, g - 20)) for k in (1, 3) if k < M]
            elif wp == "marsz": [P.append((st + k, .25, 38, 60 + (25 if k % 2 else 0))) for k in range(M)]; P.append((st, 1, 36, g)); [P.append((st + 3.5 + k * .125, .125, 38, 50)) for k in range(4) if t % 4 == 3]
            elif wp == "kotly": P.append((st, 1, 41, g - 10)) if t % 2 == 0 else None
            elif wp == "funk": [P.append((st + k, .25, 36, g)) for k in (0, 1.75, 2.5) if k < M]; [P.append((st + k, .25, 38, g)) for k in (1, 3) if k < M]; [P.append((st + k * .25, .2, 42, g - 30 + (15 if k % 2 == 0 else 0))) for k in range(M * 4)]
            elif wp == "swing": [P.append((sw(st + k), .3, 51, g - 25)) for k in (0, 1, 1.5, 2, 3, 3.5) if k < M]; [P.append((st + k, .2, 44, g - 30)) for k in (1, 3) if k < M]
            elif wp == "lofi": [P.append((st + k, .25, 36, g - 10)) for k in (0, 2.5) if k < M]; [P.append((st + k, .25, 37, g - 15)) for k in (1, 3) if k < M]; [P.append((st + k * .5 + (.06 if k % 2 else 0), .2, 42, g - 40)) for k in range(M * 2)]
            elif wp == "samba": [P.append((st + k, .2, 36, g - 10)) for k in (0, 1.5, 2, 3.5) if k < M]; [P.append((st + k * .25, .2, 70, g - 35)) for k in range(M * 4)]; [P.append((st + k, .2, 63 if i % 2 else 64, g - 20)) for i, k in enumerate((0.5, 1.25, 2.5, 3, 3.25)) if k < M]
            elif wp == "reggae": [P.append((st + k, .25, 36, g)) for k in (2,) if k < M]; [P.append((st + k, .25, 37, g - 10)) for k in (2,) if k < M]; [P.append((st + k * .5, .2, 42, g - 30)) for k in range(M * 2)]
            elif wp == "taiko": [P.append((st + k, .3, 41 if k % 2 == 0 else 43, g)) for k in range(M)]; [P.append((st + 3 + k * .25, .2, 45, g - 15)) for k in range(4) if t % 2 == 1]
            elif wp == "walc": P.append((st, .3, 36, g - 15)); [P.append((st + k, .2, 42, g - 30)) for k in range(1, M)]
            elif wp == "dzwonki": P.append((st, .5, 81, g - 30)) if t % 2 == 0 else None
            elif wp == "mlyn": [P.append((st + k, .3, 36, g)) for k in range(M)]; [P.append((st + k, .3, 39, g - 5)) for k in (1, 3) if k < M]; P.append((st + 3.5, .25, 41, g - 10))
            elif wp == "intro": P.append((st, .3, 36, g - 20))
            if t == 0 and nazwa in ("A", "A2") and S["wzPerk"] != "brak": P.append((st, 2, 49, g))
        # melodia: A i A2 — motyw A, B — motyw B; kontrapunkt w A2 (tercja niżej), w intro bez melodii
        if nazwa in ("A", "A2", "B"):
            mel = melA if nazwa != "B" else melB
            for (s, d, n) in mel: tory["mel"].append((b + s, d * (.92 if styl not in ("hymn", "koleda", "ambient") else 1), n, int(70 + 45 * en)))
            if nazwa == "A2" or (nazwa == "B" and styl in ("hymn", "orkiestra", "epicki")):
                for (s, d, n) in mel[::2]: tory["kontra"].append((b + s, d * 2, n - (3 if skala in ("moll", "dor", "harm") else 4) - 12 + 12, int(50 + 35 * en)))
        b += takty * M
    # zakończenie: akord toniki + talerz
    for n in akord(skala, ton, 0): tory["comp"].append((b, M * 1.5, n + 12, 100)); tory["pad"].append((b, M * 1.5, n + 12, 80))
    tory["bas"].append((b, M * 1.5, ton - 12 if ton >= 52 else ton, 105)); tory["mel"].append((b, M * 1.5, ton + 12 if styl != "hymn" else ton + 24, 100))
    if S["wzPerk"] != "brak": tory["perk"].append((b, 3, 49, 100))
    return dict(tory=tory, melA=melA, melB=melB, pA=pA, pB=pB, takty=int(b / M) + 2, bpm=bpm, metrum=M, styl=S)


def zapisz(sciezka, wynik, bpm, metrum):
    mid = MidiFile(ticks_per_beat=T); meta = MidiTrack(); mid.tracks.append(meta)
    meta.append(MetaMessage("set_tempo", tempo=mido.bpm2tempo(bpm))); meta.append(MetaMessage("time_signature", numerator=metrum, denominator=4))
    S = wynik["styl"]; kan = {"mel": 0, "comp": 1, "bas": 2, "pad": 3, "kontra": 4, "perk": 9}
    gl = {"mel": 100, "comp": 78, "bas": 96, "pad": 62, "kontra": 70, "perk": 88}
    for k, nuty in wynik["tory"].items():
        if not nuty: continue
        tr = MidiTrack(); mid.tracks.append(tr); ch = kan[k]
        if ch != 9: tr.append(Message("program_change", channel=ch, program=S[k], time=0))
        tr.append(Message("control_change", channel=ch, control=7, value=gl[k], time=0))
        tr.append(Message("control_change", channel=ch, control=91, value=50 if k in ("pad", "mel", "kontra") else 30, time=0))
        tr.append(Message("control_change", channel=ch, control=10, value={"mel": 64, "comp": 44, "bas": 64, "pad": 84, "kontra": 76, "perk": 64}[k], time=0))
        ev = []
        for (s, d, n, v) in nuty:
            n = max(0, min(127, int(n))); v = max(1, min(127, int(v)))
            ev.append((int(s * T), 1, n, v)); ev.append((max(int(s * T) + 1, int((s + d) * T) - 1), 0, n, 0))
        ev.sort(key=lambda e: (e[0], e[1])); now = 0
        for (tt, on, n, v) in ev: tr.append(Message("note_on" if on else "note_off", channel=ch, note=n, velocity=v, time=tt - now)); now = tt
    mid.save(sciezka)


def main():
    out = sys.argv[1]; tylko = set(sys.argv[sys.argv.index("--tylko") + 1].split(",")) if "--tylko" in sys.argv else None
    lista = []; zebrane = []  # (id, ngramy) dla unikalności
    obsady = set()
    for spec in L:
        id_, tytul, wyk, przezn, styl, skala, ton, bpm, metrum, ziarno = spec
        wpis = dict(id=id_, tytul=tytul, wykonawca=wyk, przeznaczenie=przezn, styl=styl if styl != "PILOT" else "orkiestra", skala=skala, tonika=ton, bpm=bpm, metrum=metrum, plik=f"{id_}.mp3")
        if styl == "PILOT":
            wpis.update(pilot=PILOTY[id_], progresja=[0, 4, 5, 3] if skala == "dur" else [0, 5, 6, 4]); lista.append(wpis); continue
        klucz = (ton % 12, bpm, styl)
        assert klucz not in obsady, f"ta sama tonacja + tempo + styl: {id_}"; obsady.add(klucz)
        for proba in range(40):
            w = komponuj(spec, proba); ng = ngramy(w["melA"]) | ngramy(w["melB"])
            kolizja = next((i for (i, g) in zebrane if g & ng), None)
            if kolizja is None: break
        else: raise SystemExit(f"{id_}: nie udało się uniknąć wspólnego motywu z {kolizja}")
        zebrane.append((id_, ng))
        wpis.update(progresja=w["pA"], proba=proba, taktow=w["takty"], sekund=round(w["takty"] * metrum * 60 / bpm))
        if tylko is None or id_ in tylko: zapisz(f"{out}/{id_}.mid", w, bpm, metrum)
        lista.append(wpis)
    assert len(lista) == 50, len(lista)
    json.dump(lista, open(f"{out}/lista.json", "w"), ensure_ascii=False, indent=1)
    print(f"ok: {len(lista)} utworów, {len(zebrane)} kompozycji bez wspólnych motywów (6 interwałów z rytmem)")


if __name__ == "__main__":
    main()
