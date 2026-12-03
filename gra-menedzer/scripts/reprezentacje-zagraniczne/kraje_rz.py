"""Lista reprezentacji: wszystkie 211 federacji FIFA — 55 UEFA, uczestnicy MŚ 2026 spoza UEFA, pozostałe (RESZTA) (en.wikipedia „2026 FIFA World Cup”, sekcja Teams).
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
    ("Serbia", "Serbia", "SRB"), ("Słowacja", "Slovakia", "SVK"), ("Słowenia", "Slovenia", "SVN"), ("Hiszpania", "Spain", "ESP"), ("Szwecja", "Sweden", "SWE", "Sweden men's national football team"),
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
# Pozostałe federacje FIFA (211 członków; lista i nazwy rankingowe: Module:SportsRankings/data/FIFA World Rankings, en.wikipedia).
# [PL, tytuł bazowy en.wikipedii, kod FIFA, konfederacja, nazwa w rankingu FIFA (gdy inna), artykuł kadry A (gdy inny)]
RESZTA = [
    # CONMEBOL
    ("Wenezuela", "Venezuela", "VEN", "CONMEBOL"), ("Chile", "Chile", "CHI", "CONMEBOL"), ("Peru", "Peru", "PER", "CONMEBOL"), ("Boliwia", "Bolivia", "BOL", "CONMEBOL"),
    # CONCACAF
    ("Kostaryka", "Costa Rica", "CRC", "CONCACAF"), ("Jamajka", "Jamaica", "JAM", "CONCACAF"), ("Honduras", "Honduras", "HON", "CONCACAF"), ("Gwatemala", "Guatemala", "GUA", "CONCACAF"),
    ("Salwador", "El Salvador", "SLV", "CONCACAF"), ("Trynidad i Tobago", "Trinidad and Tobago", "TRI", "CONCACAF"), ("Surinam", "Suriname", "SUR", "CONCACAF"),
    ("Nikaragua", "Nicaragua", "NCA", "CONCACAF"), ("Dominikana", "Dominican Republic", "DOM", "CONCACAF"), ("Gujana", "Guyana", "GUY", "CONCACAF"),
    ("Saint Kitts i Nevis", "Saint Kitts and Nevis", "SKN", "CONCACAF", "St Kitts and Nevis"), ("Portoryko", "Puerto Rico", "PUR", "CONCACAF"), ("Kuba", "Cuba", "CUB", "CONCACAF"),
    ("Saint Lucia", "Saint Lucia", "LCA", "CONCACAF", "St Lucia"), ("Antigua i Barbuda", "Antigua and Barbuda", "ATG", "CONCACAF"),
    ("Saint Vincent i Grenadyny", "Saint Vincent and the Grenadines", "VIN", "CONCACAF", "St Vincent and the Grenadines"), ("Grenada", "Grenada", "GRN", "CONCACAF"),
    ("Bermudy", "Bermuda", "BER", "CONCACAF"), ("Barbados", "Barbados", "BRB", "CONCACAF"), ("Montserrat", "Montserrat", "MSR", "CONCACAF"), ("Belize", "Belize", "BLZ", "CONCACAF"),
    ("Aruba", "Aruba", "ARU", "CONCACAF"), ("Dominika", "Dominica", "DMA", "CONCACAF"), ("Kajmany", "Cayman Islands", "CAY", "CONCACAF"),
    ("Turks i Caicos", "Turks and Caicos Islands", "TCA", "CONCACAF"), ("Wyspy Dziewicze Stanów Zjednoczonych", "United States Virgin Islands", "VIR", "CONCACAF", "US Virgin Islands"),
    ("Bahamy", "Bahamas", "BAH", "CONCACAF"), ("Brytyjskie Wyspy Dziewicze", "British Virgin Islands", "VGB", "CONCACAF"), ("Anguilla", "Anguilla", "AIA", "CONCACAF"),
    # CAF
    ("Nigeria", "Nigeria", "NGA", "CAF"), ("Kamerun", "Cameroon", "CMR", "CAF"), ("Mali", "Mali", "MLI", "CAF"), ("Burkina Faso", "Burkina Faso", "BFA", "CAF"), ("Gwinea", "Guinea", "GUI", "CAF"),
    ("Angola", "Angola", "ANG", "CAF"), ("Benin", "Benin", "BEN", "CAF"), ("Gabon", "Gabon", "GAB", "CAF"), ("Uganda", "Uganda", "UGA", "CAF"), ("Zambia", "Zambia", "ZAM", "CAF"),
    ("Mozambik", "Mozambique", "MOZ", "CAF"), ("Komory", "Comoros", "COM", "CAF"), ("Libia", "Libya", "LBY", "CAF"), ("Gambia", "Gambia", "GAM", "CAF", "The Gambia"),
    ("Gwinea Równikowa", "Equatorial Guinea", "EQG", "CAF"), ("Madagaskar", "Madagascar", "MAD", "CAF"), ("Tanzania", "Tanzania", "TAN", "CAF"), ("Togo", "Togo", "TOG", "CAF"),
    ("Niger", "Niger", "NIG", "CAF"), ("Kenia", "Kenya", "KEN", "CAF"), ("Mauretania", "Mauritania", "MTN", "CAF"), ("Gwinea Bissau", "Guinea-Bissau", "GNB", "CAF"),
    ("Sudan", "Sudan", "SDN", "CAF"), ("Rwanda", "Rwanda", "RWA", "CAF"), ("Zimbabwe", "Zimbabwe", "ZIM", "CAF"), ("Namibia", "Namibia", "NAM", "CAF"), ("Malawi", "Malawi", "MWI", "CAF"),
    ("Sierra Leone", "Sierra Leone", "SLE", "CAF"), ("Kongo", "Congo", "CGO", "CAF"), ("Burundi", "Burundi", "BDI", "CAF"), ("Botswana", "Botswana", "BOT", "CAF"),
    ("Liberia", "Liberia", "LBR", "CAF"), ("Etiopia", "Ethiopia", "ETH", "CAF"), ("Lesotho", "Lesotho", "LES", "CAF"), ("Republika Środkowoafrykańska", "Central African Republic", "CTA", "CAF"),
    ("Eswatini", "Eswatini", "SWZ", "CAF"), ("Sudan Południowy", "South Sudan", "SSD", "CAF"), ("Mauritius", "Mauritius", "MRI", "CAF"), ("Czad", "Chad", "CHA", "CAF"),
    ("Erytrea", "Eritrea", "ERI", "CAF"), ("Wyspy Świętego Tomasza i Książęca", "São Tomé and Príncipe", "STP", "CAF"), ("Dżibuti", "Djibouti", "DJI", "CAF"),
    ("Somalia", "Somalia", "SOM", "CAF"), ("Seszele", "Seychelles", "SEY", "CAF"),
    # AFC
    ("Zjednoczone Emiraty Arabskie", "United Arab Emirates", "UAE", "AFC"), ("Oman", "Oman", "OMA", "AFC"), ("Syria", "Syria", "SYR", "AFC"), ("Tajlandia", "Thailand", "THA", "AFC"),
    ("Palestyna", "Palestine", "PLE", "AFC"), ("Chiny", "China", "CHN", "AFC", "China PR"), ("Bahrajn", "Bahrain", "BHR", "AFC"), ("Wietnam", "Vietnam", "VIE", "AFC"),
    ("Tadżykistan", "Tajikistan", "TJK", "AFC"), ("Kirgistan", "Kyrgyzstan", "KGZ", "AFC", "Kyrgyz Republic"), ("Liban", "Lebanon", "LBN", "AFC"), ("Indonezja", "Indonesia", "IDN", "AFC"),
    ("Korea Północna", "North Korea", "PRK", "AFC", "Korea DPR"), ("Malezja", "Malaysia", "MAS", "AFC"), ("Kuwejt", "Kuwait", "KUW", "AFC"), ("Filipiny", "Philippines", "PHI", "AFC"),
    ("Indie", "India", "IND", "AFC"), ("Turkmenistan", "Turkmenistan", "TKM", "AFC"), ("Jemen", "Yemen", "YEM", "AFC"), ("Singapur", "Singapore", "SIN", "AFC"),
    ("Hongkong", "Hong Kong", "HKG", "AFC", "Hong Kong, China"), ("Mjanma", "Myanmar", "MYA", "AFC"), ("Afganistan", "Afghanistan", "AFG", "AFC"), ("Malediwy", "Maldives", "MDV", "AFC"),
    ("Kambodża", "Cambodia", "CAM", "AFC"), ("Tajwan", "Chinese Taipei", "TPE", "AFC"), ("Nepal", "Nepal", "NEP", "AFC"), ("Bangladesz", "Bangladesh", "BAN", "AFC"),
    ("Sri Lanka", "Sri Lanka", "SRI", "AFC"), ("Laos", "Laos", "LAO", "AFC"), ("Mongolia", "Mongolia", "MNG", "AFC"), ("Bhutan", "Bhutan", "BHU", "AFC"), ("Makau", "Macau", "MAC", "AFC"),
    ("Brunei", "Brunei", "BRU", "AFC", "Brunei Darussalam"), ("Pakistan", "Pakistan", "PAK", "AFC"), ("Timor Wschodni", "Timor-Leste", "TLS", "AFC"), ("Guam", "Guam", "GUM", "AFC"),
    # OFC
    ("Wyspy Salomona", "Solomon Islands", "SOL", "OFC"), ("Fidżi", "Fiji", "FIJ", "OFC"), ("Nowa Kaledonia", "New Caledonia", "NCL", "OFC"), ("Tahiti", "Tahiti", "TAH", "OFC"),
    ("Vanuatu", "Vanuatu", "VAN", "OFC"), ("Papua-Nowa Gwinea", "Papua New Guinea", "PNG", "OFC"), ("Wyspy Cooka", "Cook Islands", "COK", "OFC"), ("Samoa", "Samoa", "SAM", "OFC"),
    ("Samoa Amerykańskie", "American Samoa", "ASA", "OFC"), ("Tonga", "Tonga", "TGA", "OFC"),
]
RANKING_NAZWA = {x[1]: x[4] for x in RESZTA if len(x) > 4 and x[4]}
UCZESTNICY_MS2026_UEFA = ["AUT", "BEL", "BIH", "CRO", "CZE", "ENG", "FRA", "GER", "NED", "NOR", "POR", "SCO", "ESP", "SWE", "SUI", "TUR"]
KAT = {"A": None, "U21": "under-21", "U20": "under-20", "U19": "under-19", "U18": "under-18", "U17": "under-17", "U16": "under-16", "U15": "under-15"}


def kraje():
    w = [dict(pl=x[0], en=x[1], kod=x[2], konf="UEFA", art=x[3] if len(x) > 3 else f"{x[1]} national football team") for x in UEFA]
    w += [dict(pl=p, en=e, kod=k, konf=c, art=a or f"{e} national football team") for p, e, k, c, a in MS2026]
    w += [dict(pl=x[0], en=x[1], kod=x[2], konf=x[3], art=x[5] if len(x) > 5 else f"{x[1]} national football team", reszta=True) for x in RESZTA]
    for x in w:
        x["ms2026"] = (x["konf"] != "UEFA" and not x.get("reszta")) or x["kod"] in UCZESTNICY_MS2026_UEFA
        soccer = "soccer" in x["art"]
        men = "men's " if "men's" in x["art"] else ""
        x["mlodz"] = {kat: f"{x['en']} {men}national {suf} {'soccer' if soccer else 'football'} team" for kat, suf in KAT.items() if suf}
        # warianty tytułu (część artykułów ma „men's” w tytule)
        x["warianty"] = {kat: [t, t.replace(" national ", " men's national ", 1)] if "men's" not in t else [t, t.replace("men's ", "")] for kat, t in x["mlodz"].items()}
    return w


if __name__ == "__main__":
    k = kraje(); print(len(k), sum(x["ms2026"] for x in k))
