# Mapa licencji zasobów zewnętrznych (WSPOLNE_ZASADY: każdy plik z otwartego źródła — licencja i źródło)

| Zasób w grze | Plik w repo | Źródło (oficjalne) | Licencja | Pobranie / przetworzenie |
|---|---|---|---|---|
| Niebo HDRI do odbić i oświetlenia otoczenia: dzień `kloofendal_48d_partly_cloudy_puresky`, pochmurno `kloofendal_overcast_puresky`, zmierzch `belfast_sunset_puresky`, noc `kloppenheim_07_puresky` | `src/ui/three/zasoby/niebaHdriDane.ts` (ładowany przez `zasoby/niebaHdri.ts`) | Poly Haven — https://polyhaven.com/hdris (API `api.polyhaven.com/files/<nazwa>`, plik `dl.polyhaven.org`, wersja 1k .hdr) | CC0 1.0 — https://polyhaven.com/license | `scripts/generatory/niebaHdri.py`: MD5 zgodne z API, zmniejszenie uśrednianiem do 256×128, normalizacja natężenia górnej półkuli, płaskie RGBE w base64 (sesja 7, 23.12) |
