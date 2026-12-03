"""Wspólne: katalog danych, import modułu wiki.py z pipeline'u klubów europejskich (cache, odstęp, Retry-After)."""
import os, sys
TU = os.path.dirname(os.path.abspath(__file__))
B = os.environ.get("RZ_DANE") or os.path.join(TU, ".dane")
os.makedirs(B, exist_ok=True)
os.environ["KE_DANE"] = B
sys.path.insert(0, os.path.join(TU, "..", "kluby-europejskie"))
import wiki  # noqa: E402
GRA = os.environ.get("GRA") or os.path.abspath(os.path.join(TU, "..", ".."))
