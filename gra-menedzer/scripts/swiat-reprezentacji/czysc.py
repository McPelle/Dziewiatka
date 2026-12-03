"""Pomocnik: wypisz oczyszczony fragment artykułu (bez przypisów) od nagłówka/tekstu. python3 czysc.py plik [fraza] [ile]"""
import re, sys
t = open(sys.argv[1]).read()
t = re.sub(r"<ref[^>]*/>", "", t); t = re.sub(r"<ref[^>]*>.*?</ref>", "", t, flags=re.S); t = re.sub(r"<!--.*?-->", "", t, flags=re.S)
f = sys.argv[2] if len(sys.argv) > 2 else ""; n = int(sys.argv[3]) if len(sys.argv) > 3 else 4000
i = t.find(f) if f else 0
print(t[max(0, i):i + n])
