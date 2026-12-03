"""Lista reprezentacji: 55 federacji UEFA + uczestnicy MŚ 2026 spoza UEFA (en.wikipedia „2026 FIFA World Cup”, sekcja Teams).
[nazwa w grze (PL, jak engine/generatorReprezentacji/kraje.ts), tytuł bazowy en.wikipedii, kod FIFA, konfederacja, artykuł kadry A]."""
UEFA = [
    ("Albania", "Albania", "ALB"), ("Andora", "Andorra", "AND"), ("Armenia", "Armenia", "ARM"), ("Austria", "Austria", "AUT"),
    ("Azerbejdżan", "Azerbaijan", "AZE"), ("Białoruś", "Belarus", "BLR"), ("Belgia", "Belgium", "BEL"), ("Bośnia i Hercegowina", "Bosnia and Herzegovina", "BIH"),
    ("Bułgaria", "Bulgaria", "BUL"), ("Chorwacja", "Croatia", "CRO"), ("Cypr", "Cyprus", "CYP"), ("Czechy", "Czech Republic", "CZE"), ("Dania", "Denmark", "DEN"),
    ("Anglia", "England", "ENG"), ("Estonia", "Estonia", "EST"), ("Wyspy Owcze", "Faroe Islands", "FRO"), ("Finlandia", "Finland", "FIN"), ("Francja", "France", "FRA"),
    ("Gruzja", "Georgia", "GEO"), ("Niemcy", "Germany", "GER"), ("Gibraltar", "Gibraltar", "GIB"), ("Grecja", "Greece", "GRE"), ("Węgry", "Hungary", "HUN"),
    ("Islandia", "Iceland", "ISL"), ("Izrael", "Israel", "ISR"), ("Włochy", "Italy", "ITA"), ("Kazachstan", "Kazakhstan", "KAZ"), ("Kosowo", "Kosovo", "KVX"),
    ("Łotwa", "Latvia", "LVA"), ("Liechtenstein", "Liechtenstein", "LIE"), ("Litwa", "Lithuania", "LTU"), ("Luksemburg", "Luxembourg", "LUX"), ("Malta", "Malta", "MLT"),
    ("Mołdawia", "Moldova", "MDA"), ("Czarnogóra", "Montenegro", "MNE"), ("Holandia", "Netherlands", "NED"), ("Macedonia Północna", "North Macedonia", "MKD"),
    ("Irlandia Północna", "Northern Ireland", "NIR"), ("Norwegia", "Norway", "NOR"), ("Polska", "Poland", "POL"), ("Portugalia", "Portugal", "POR"),
    ("Irlandia", "Republic of Ireland", "IRL"), ("Rumunia", "Romania", "ROU"), ("Rosja", "Russia", "RUS"), ("San Marino", "San Marino", "SMR"), ("Szkocja", "Scotland", "SCO"),
    ("Serbia", "Serbia", "SRB"), ("Słowacja", "Slovakia", "SVK"), ("Słowenia", "Slovenia", "SVN"), ("Hiszpania", "Spain", "ESP"), ("Szwecja", "Sweden", "SWE"),
    ("Szwajcaria", "Switzerland", "SUI"), ("Turcja", "Turkey", "TUR"), ("Ukraina", "Ukraine", "UKR"), ("Walia", "Wales", "WAL"),
]
MS2026 = [  # uczestnicy MŚ 2026 spoza UEFA (kolejność jak na en.wikipedii)
    ("Australia", "Australia", "AUS", "AFC", "Australia men's national soccer team"), ("Iran", "Iran", "IRN", "AFC", None), ("Irak", "Iraq", "IRQ", "AFC", None),
    ("Japonia", "Japan", "JPN", "AFC", None), ("Jordania", "Jordan", "JOR", "AFC", None), ("Katar", "Qatar", "QAT", "AFC", None), ("Arabia Saudyjska", "Saudi Arabia", "KSA", "AFC", None),
    ("Korea Południowa", "South Korea", "KOR", "AFC", None), ("Uzbekistan", "Uzbekistan", "UZB", "AFC", None),
    ("Algieria", "Algeria", "ALG", "CAF", None), ("Republika Zielonego Przylądka", "Cape Verde", "CPV", "CAF", None), ("DR Konga", "DR Congo", "COD", "CAF", None),
    ("Egipt", "Egypt", "EGY", "CAF", None), ("Ghana", "Ghana", "GHA", "CAF", None), ("Wybrzeże Kości Słoniowej", "Ivory Coast", "CIV", "CAF", None), ("Maroko", "Morocco", "MAR", "CAF", None),
    ("Senegal", "Senegal", "SEN", "CAF", None), ("RPA", "South Africa", "RSA", "CAF", None), ("Tunezja", "Tunisia", "TUN", "CAF", None),
    ("Kanada", "Canada", "CAN", "CONCACAF", "Canada men's national soccer team"), ("Curaçao", "Curaçao", "CUW", "CONCACAF", None), ("Haiti", "Haiti", "HAI", "CONCACAF", None),
    ("Meksyk", "Mexico", "MEX", "CONCACAF", None), ("Panama", "Panama", "PAN", "CONCACAF", None),
    ("Stany Zjednoczone", "United States", "USA", "CONCACAF", "United States men's national soccer team"),
    ("Argentyna", "Argentina", "ARG", "CONMEBOL", None), ("Brazylia", "Brazil", "BRA", "CONMEBOL", None), ("Kolumbia", "Colombia", "COL", "CONMEBOL", None),
    ("Ekwador", "Ecuador", "ECU", "CONMEBOL", None), ("Paragwaj", "Paraguay", "PAR", "CONMEBOL", None), ("Urugwaj", "Uruguay", "URU", "CONMEBOL", None),
    ("Nowa Zelandia", "New Zealand", "NZL", "OFC", "New Zealand men's national football team"),
]
UCZESTNICY_MS2026_UEFA = ["AUT", "BEL", "BIH", "CRO", "CZE", "ENG", "FRA", "GER", "NED", "NOR", "POR", "SCO", "ESP", "SWE", "SUI", "TUR"]
KAT = {"A": None, "U21": "under-21", "U20": "under-20", "U19": "under-19", "U18": "under-18", "U17": "under-17", "U16": "under-16", "U15": "under-15"}


def kraje():
    w = [dict(pl=p, en=e, kod=k, konf="UEFA", art=f"{e} national football team") for p, e, k in UEFA]
    w += [dict(pl=p, en=e, kod=k, konf=c, art=a or f"{e} national football team") for p, e, k, c, a in MS2026]
    for x in w:
        x["ms2026"] = x["konf"] != "UEFA" or x["kod"] in UCZESTNICY_MS2026_UEFA
        soccer = "soccer" in x["art"]
        men = "men's " if "men's" in x["art"] else ""
        x["mlodz"] = {kat: f"{x['en']} {men}national {suf} {'soccer' if soccer else 'football'} team" for kat, suf in KAT.items() if suf}
    return w


if __name__ == "__main__":
    k = kraje(); print(len(k), sum(x["ms2026"] for x in k))
