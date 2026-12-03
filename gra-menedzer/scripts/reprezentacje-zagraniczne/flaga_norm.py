"""Normalizacja flag SVG (Wikimedia Commons) pod react-native-svg (SvgXml) — bez zmiany wyglądu:
  * viewBox zawsze obecny (z width/height, gdy go brak) — bez niego SvgXml ze stałym rozmiarem pokazywał lewy górny róg
    pliku (jednolity prostokąt: Hiszpania, Francja, Japonia…); width/height korzenia usunięte,
  * CSS z <style> (klasy) wpisany w atrybuty elementów (SvgXml nie obsługuje arkuszy stylów),
  * xlink:href → href (z zachowaniem xlink:href), metadane/komentarze usunięte.
Sprawdzenie wzrokowe i liczbowe: tester_flag.py (render oryginału vs render po normalizacji, w rozmiarze jak w grze)."""
import re

_JED = re.compile(r"^\s*([\d.]+(?:e[+-]?\d+)?)\s*(px|pt|mm|cm|in)?\s*$", re.I)


def _liczba(v):
    m = _JED.match(v or "")
    if not m:
        return None
    x = float(m.group(1))
    return x * {"pt": 1.25, "mm": 3.543307, "cm": 35.43307, "in": 90}.get(m.group(2) or "", 1)


def _css(styl):
    """{klasa: {wlasnosc: wartosc}} z prostych reguł .A{...} (także .A,.B{...})."""
    out = {}
    styl = styl.replace("<![CDATA[", "").replace("]]>", "")
    for sel, cialo in re.findall(r"([^{}]+)\{([^{}]*)\}", styl):
        decl = {}
        for d in cialo.split(";"):
            if ":" in d:
                k, v = d.split(":", 1)
                decl[k.strip()] = v.strip()
        for s in sel.split(","):
            s = s.strip()
            if re.fullmatch(r"\.[\w-]+", s):
                out.setdefault(s[1:], {}).update(decl)
            elif re.fullmatch(r"[a-zA-Z]+\.[\w-]+", s):  # path.A — traktuj jak klasę
                out.setdefault(s.split(".")[1], {}).update(decl)
    return out


def normalizuj(sv):
    sv = re.sub(r"<\?xml.*?\?>|<!DOCTYPE.*?>|<!--.*?-->|<metadata.*?</metadata>|<title>.*?</title>|<desc>.*?</desc>", "", sv, flags=re.S)
    sv = re.sub(r"<sodipodi:[^>]*?/>|<sodipodi:.*?</sodipodi:[^>]*>|\s(?:sodipodi|inkscape):[a-z-]+=\"[^\"]*\"", "", sv, flags=re.S)
    # CSS → atrybuty
    style = "".join(re.findall(r"<style[^>]*>(.*?)</style>", sv, flags=re.S))
    sv = re.sub(r"<style[^>]*>.*?</style>|<style[^>]*/>", "", sv, flags=re.S)
    if style:
        reg = _css(style)

        def wstaw(m):
            tag, attrs = m.group(1), m.group(2)
            kl = re.search(r'\sclass="([^"]*)"', attrs)
            if not kl:
                return m.group(0)
            decl = {}
            for c in kl.group(1).split():
                decl.update(reg.get(c, {}))
            attrs = attrs.replace(kl.group(0), "")
            for k, v in decl.items():
                if not re.search(r'\s%s="' % re.escape(k), attrs):
                    attrs += f' {k}="{v}"'
            return f"<{tag}{attrs}"
        sv = re.sub(r"<([a-zA-Z][\w:]*)(\s[^<>]*?)(?=/?>)", wstaw, sv)
    # korzeń: viewBox + bez width/height
    m = re.search(r"<svg\b[^>]*>", sv)
    if m:
        root = m.group(0)
        w = re.search(r'\swidth="([^"]*)"', root)
        h = re.search(r'\sheight="([^"]*)"', root)
        nowy = root
        if "viewBox" not in root and w and h and _liczba(w.group(1)) and _liczba(h.group(1)):
            nowy = nowy.replace("<svg", f'<svg viewBox="0 0 {_liczba(w.group(1)):g} {_liczba(h.group(1)):g}"', 1)
        nowy = re.sub(r'\s(width|height)="[^"]*"', "", nowy)
        nowy = re.sub(r'\spreserveAspectRatio="[^"]*"', "", nowy)
        sv = sv.replace(root, nowy, 1)
    sv = re.sub(r'(\s)xlink:href="([^"]*)"', r'\1href="\2" xlink:href="\2"', sv)
    if "xlink:href" in sv and "xmlns:xlink" not in sv[:500]:
        sv = sv.replace("<svg", '<svg xmlns:xlink="http://www.w3.org/1999/xlink"', 1)
    # (bez zaokrąglania liczb: pliki ze skalą typu scale(0.00296) tracą wtedy kształt — Chorwacja)
    return re.sub(r">\s+<", "><", sv).strip()


def proporcja(sv):
    m = re.search(r'viewBox="\s*[-\d.e]+[ ,]+[-\d.e]+[ ,]+([\d.e]+)[ ,]+([\d.e]+)', sv)
    return float(m.group(1)) / float(m.group(2)) if m else 1.5
