# Scala barwy znalezione w źródłach (wynik/barwy_90minut.json, wynik/barwy_zrodla.json — Wikipedia) w plik danych gry
# src/data/barwyZeZrodel.ts (WYGENEROWANY — nie edytować ręcznie):
#  • BARWY_ZE_ZRODEL — klubom bez barw w danych (E14); gra uzupełnia nimi BARWY_KLUBOW (pierwszeństwo przed barwami z herbu),
#  • KOREKTY_ZE_ZRODEL — E04: źródło potwierdza kolor prawdziwego kompletu domowego, a dotychczasowe barwy były inne/odcień
#    obok — barwy = odcienie z kompletu (słowa ze źródła w komentarzu). Lista ręczna poniżej, każda z uzasadnieniem.
# Zgodność z herbem: gdy klub ma oryginalny herb (eksport_herbow.ts), co najmniej jedna barwna (nie biała/czarna) barwa ze
# źródła musi występować w herbie (ta sama metryka co barwy_z_herbow.py); inaczej dane są sprzeczne → nie wstawiamy
# (gra zostaje przy barwach z herbu) i klub trafia do wynik/barwy_sprzeczne.txt.
# Użycie: npx tsx scripts/stroje-audyt/eksport_herbow.ts > /tmp/h.json && python3 -I scripts/stroje-audyt/barwy_scal.py /tmp/h.json
import importlib.util, json, os, sys
TU = os.path.dirname(os.path.abspath(__file__))
G = os.path.join(TU, "..", "..")

KOREKTY = {  # nazwa: (barwy, uzasadnienie)
    "Darłovia Darłowo": (["#2350b8", "#ffffff"], "90minut: niebiesko-biało-czerwone; komplet domowy niebieski (było szaroniebieskie)"),
    "Korona Kielce": (["#efd83b", "#cb3942"], "90minut (Korona III): żółto-czerwone; komplet domowy 2026/27 żółto-czerwony (było bordowo-złote)"),
    "Proch Pionki": (["#29a684", "#ffffff"], "90minut: biało-zielone; odcień zieleni z kompletu domowego"),
    "Polonia Chodzież": (["#003fff", "#ff0000"], "90minut: niebiesko-czerwono-żółte; odcienie z kompletu domowego"),
    "Jedność 32 Przyszowice": (["#f2d22e", "#1f4fa3"], "herb żółto-niebieski = komplet domowy żółto-niebieski (90minut: zielono-czerwone — sprzeczne z herbem)"),
    "Rozwój Katowice": (["#c8f03c", "#1a1a1a"], "90minut: zielono-żółto-czarne; herb seledynowo-czarny = komplet domowy"),
}


_s = importlib.util.spec_from_file_location("bzh", os.path.join(TU, "barwy_z_herbow_paleta.py"))
bzh = importlib.util.module_from_spec(_s); _s.loader.exec_module(bzh)
_s = importlib.util.spec_from_file_location("bz", os.path.join(TU, "barwy_zrodla.py"))
bz = importlib.util.module_from_spec(_s); _s.loader.exec_module(bz)  # słownik słów → kolory


def rodzina(c):
    """Rodzina barwy (jak w opisie słownym): biały/czarny/szary albo odcień z koła barw; granat i błękit = niebieski."""
    import colorsys
    h, l, sat = colorsys.rgb_to_hls(*[x / 255 for x in c])
    if l > 0.85 and sat < 0.5 or l > 0.93: return "biały"
    if l < 0.16: return "czarny"
    if sat < 0.2: return "szary"
    h *= 360
    if l < 0.3 and 15 < h < 50: return "brązowy"
    for gr, n in ((12, "czerwony"), (40, "pomarańczowy"), (70, "żółty"), (165, "zielony"), (255, "niebieski"), (330, "fioletowy"), (361, "czerwony")):
        if h < gr: return n


def zgodne_z_herbem(slowa, herb):
    p = bzh.paleta(herb)
    if not p: return True, "herb bez kolorów"
    herbowe = {rodzina(x[0]) for x in p}
    kol, _ = bz.kolory_z(slowa)
    zrodlowe = {rodzina(bzh.rgb(h)) for h in kol}
    barwne = zrodlowe - {"biały", "czarny", "szary"}
    if not herbowe - {"biały", "czarny", "szary"}:  # herb bez barw (grafitowy/biało-czarny) — nie przeczy opisowi
        return True, "herb bez barw: " + ", ".join(sorted(herbowe))
    ok = bool(barwne & herbowe) if barwne else bool(zrodlowe & herbowe)
    return ok, "herb: " + ", ".join(sorted(herbowe))


# Rezerwy o nazwie innej niż „<pierwszy zespół> II” — dziedziczą barwy pierwszego zespołu (gra: barwy.ts).
REZERWY = {
    "Kolejarz/Prokocim II Kraków": "Prokocim Kraków",
    "Tuchovia II Tuchów/Biała Lubaszowa": "Tuchovia Tuchów",
}


def main():
    herby = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else {}
    zr = {}
    # barwy_stadiony_m90.json — barwy z kart 90minut zebrane przez agenta stadionów (te same karty, inne parowanie)
    for f, etyk in (("barwy_zrodla.json", "Wikipedia"), ("barwy_stadiony_m90.json", "90minut"), ("barwy_90minut.json", "90minut")):  # 90minut nadpisuje (karta klubu)
        p = os.path.join(TU, "wynik", f)
        if os.path.exists(p):
            for n, v in json.load(open(p)).items():
                zr[n] = (v["barwy"], f"{etyk}: {v['slowa']}")
    for n in KOREKTY: zr.pop(n, None)
    sprzeczne = []
    for n in list(zr):
        if n in herby:
            ok, opis = zgodne_z_herbem(zr[n][1].split(": ", 1)[1], herby[n]["herb"])
            if not ok: sprzeczne.append(f"{n}\t{zr[n][1]}\t{opis}"); zr.pop(n)
    open(os.path.join(TU, "wynik", "barwy_sprzeczne.txt"), "w").write("\n".join(sprzeczne) + "\n")
    wiersz = lambda n, b, k: f'  {json.dumps(n, ensure_ascii=False)}: ["{b[0]}", "{b[1]}"], // {k}\n'
    ts = ("// WYGENEROWANE przez scripts/stroje-audyt/barwy_scal.py — nie edytuj ręcznie (README tamże).\n"
          "// Prawdziwe barwy klubów z opisów w publicznych źródłach (karta klubu 90minut.pl, infoboks Wikipedii; odcienie przybliżone\n"
          "// wg słów). Pierwsza barwa = tło, druga = akcent („biało-zielone” → zielony z białym).\n"
          "export const BARWY_ZE_ZRODEL: Record<string, [string, string]> = {\n"
          + "".join(wiersz(n, b, k) for n, (b, k) in sorted(zr.items())) + "};\n"
          "export const KOREKTY_ZE_ZRODEL: Record<string, [string, string]> = {\n"
          + "".join(wiersz(n, b, k) for n, (b, k) in sorted(KOREKTY.items())) + "};\n"
          "export const REZERWY_O_INNEJ_NAZWIE: Record<string, string> = " + json.dumps(REZERWY, ensure_ascii=False) + ";\n")
    open(os.path.join(G, "src", "data", "barwyZeZrodel.ts"), "w").write(ts)
    print(f"barwy ze źródeł: {len(zr)}, korekty: {len(KOREKTY)}, sprzeczne z herbem (nie wstawione): {len(sprzeczne)}")


if __name__ == "__main__":
    main()
