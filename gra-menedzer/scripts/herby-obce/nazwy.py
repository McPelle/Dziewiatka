"""Normalizacja nazw klubów do porównań (port skrócony z src/ui/herbZNazwy.ts: zlozNazwe / bezRezerwKlucz / luznyKlucz)."""
from __future__ import annotations

import re, unicodedata

ZNAKI = {"ł": "l", "ø": "o", "æ": "ae", "ß": "ss", "đ": "d", "ı": "i", "þ": "th", "ð": "d", "œ": "oe", "ŀ": "l", "ħ": "h"}
REZ = {"ii", "iii", "iv", "b", "c", "2", "3", "u17", "u18", "u19", "u20", "u21", "u22", "u23", "castilla", "atletic", "jong", "reserves",
       "res", "am", "primavera", "juniorzy", "mlodziez", "academy", "akademia", "juvenil", "youth", "talang", "reserve", "reserva", "reservas",
       "next", "gen", "futures", "promesas", "mestalla", "fabril", "development", "squad", "team", "and", "under", "juniors", "junior", "sub", "u16", "u15"}
OGOLNE = {"pfk", "krc", "kaa", "rsca", "ksc", "kas", "cks", "mzks", "kulubu", "kulubu", "koninklijke", "ao", "ae", "aps", "gs", "ags", "pae", "mgs", "asd",
          "polisportiva", "vbv", "dvv", "kvv", "cs", "csm", "acs", "kfc", "rsc", "tsg", "fc", "fk", "sk", "sc", "cf", "cd", "ud", "sd", "ac", "as", "us",
          "if", "bk", "nk", "hnk", "afc", "ss", "kv", "kvc", "rc", "sv", "vfl", "vfb", "tsv", "ks", "mks", "klub", "club", "calcio", "futbol", "football",
          "fotball", "fodbold", "fotboll", "de", "cp", "sfp", "gfs", "pfc", "ofk", "fsv", "sp", "spvgg", "1", "f", "c", "ik", "ff", "kf", "sa",
          "ssd", "srl", "spa", "the", "lks", "gks", "fotbal", "futebol", "clube", "esporte", "y", "e", "do", "da", "del", "la", "el", "le", "les", "of", "al", "s", "a", "d", "ca", "ec", "se", "fotbollsforening", "idrottsforening", "idrettslag", "il", "bv", "fv", "jk", "pk", "tj", "sfc", "cfc", "fci", "fcv", "1fc", "ksv", "ssc", "ssv",
          "sv", "ffc", "ifk", "nk", "rfk", "sad", "afc", "soccer", "sc", "ltd", "sae"}


def zloz(n: str) -> str:
    n = n.lower().replace("[[", "").replace("]]", "")
    n = re.sub(r"\b(?:u|under)[- ]?(\d\d)s?\b", r"u\1", n)
    n = "".join(ZNAKI.get(c, c) for c in n)
    n = unicodedata.normalize("NFD", n)
    n = "".join(c for c in n if unicodedata.category(c) != "Mn")
    n = re.sub(r"(?<![a-z0-9])([a-z]{1,2})\.(?=[a-z]\.)", r"\1", n)
    return re.sub(r"[^a-z0-9]+", " ", n).strip()


def bez_rezerw(k: str) -> str:
    t = k.split()
    return " ".join(x for i, x in enumerate(t) if x not in REZ or (i == 0 and x not in ("jong",)))


def rezerwa(n: str) -> bool:
    k = zloz(n)
    return bez_rezerw(k) != k or bool(re.search(r"\b(B|II|2)$", n.strip()))


def tokeny(n: str) -> list[str]:
    """Znaczące tokeny nazwy: bez rezerw, skrótów ogólnych i roku."""
    t = [x for x in bez_rezerw(zloz(n)).split() if x not in OGOLNE and not re.fullmatch(r"(18|19|20)\d\d", x)]
    return t or bez_rezerw(zloz(n)).split()


def luzny(n: str) -> str:
    return " ".join(tokeny(n))


DOPISEK = re.compile(r"\s+(?:Reserves and (?:Youth )?Academy|Development Squad and Academy|B Team and Academy|Youth Academy|Youth Sector|Academy|"
                     r"Junior Team|Development Squad|Reserves|Castilla|Atlètic|Mestalla|Next Gen|Futures|Promesas|Under-?\d\ds?|U-?\d\ds?|II|B|2|Primavera|Juvenil(?: A| B)?|Youth)$")


def bez_dopisku(n: str) -> str:
    p = None
    while p != n:
        p = n; n = DOPISEK.sub("", n).strip()
    n = re.sub(r"^Jong\s+", "", n)
    return n
