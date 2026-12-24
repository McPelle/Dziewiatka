#!/usr/bin/env python3
"""Wyciąg rozmowy z pliku .jsonl Claude Code: wiadomości gracza, odpowiedzi asystenta,
streszczenia kompaktowania i wiadomości od innych sesji. Bez wyników narzędzi.
Użycie: python3 -I wyciag_rozmowy.py WEJ.jsonl WYJ.md"""
import json, re, sys
SEKRETY = [r"gh[pousr]_[A-Za-z0-9]{20,}", r"github_pat_[A-Za-z0-9_]{20,}", r"sk-[A-Za-z0-9_\-]{20,}",
           r"AKIA[0-9A-Z]{16}", r"(?i)(password|hasło|haslo|token|api[_-]?key|secret)\s*[:=]\s*\S+",
           r"eyJ[A-Za-z0-9_\-]{20,}\.[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{10,}"]
def czysc(t):
    for w in SEKRETY: t = re.sub(w, "[USUNIĘTO-SEKRET]", t)
    return t
def tekst(c):
    if isinstance(c, str): return c
    out = []
    for b in c or []:
        if isinstance(b, dict) and b.get("type") == "text": out.append(b.get("text", ""))
    return "\n".join(out)
wej, wyj = sys.argv[1], sys.argv[2]
n = 0
with open(wej, encoding="utf-8", errors="replace") as f, open(wyj, "w", encoding="utf-8") as o:
    for linia in f:
        try: e = json.loads(linia)
        except Exception: continue
        typ = e.get("type")
        if typ not in ("user", "assistant"): continue
        m = e.get("message") or {}
        c = m.get("content")
        if typ == "user" and isinstance(c, list) and any(isinstance(b, dict) and b.get("type") == "tool_result" for b in c):
            continue
        t = tekst(c).strip()
        if not t: continue
        if typ == "user" and t.startswith("<system-reminder>") and "cross-session-message" not in t and "summary" not in t.lower()[:400]:
            continue
        kto = "GRACZ / SYSTEM" if typ == "user" else "CLAUDE"
        if e.get("isCompactSummary") or "This session is being continued from a previous conversation" in t: kto = "STRESZCZENIE (kompaktowanie)"
        o.write(f"\n\n### {kto} · {e.get('timestamp','')}\n\n{czysc(t)}\n"); n += 1
print(wyj, n, "wiadomości")
