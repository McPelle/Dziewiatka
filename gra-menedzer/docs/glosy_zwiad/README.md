# Zwiad polskich głosów TTS (24.12.2026) — próbki do odsłuchu dla gracza

Nic nie jest wymienione w grze — to tylko porównanie. Każdy plik: te same 3 zdania (powitanie, zmiana, gol), głośność wyrównana do −16 LUFS.
Oceny z pomiarów automatycznych (UTMOS22 — naturalność, CER z transkrypcji Whisper), nie z odsłuchu — **decyduje ucho gracza**.
Próbki wygenerowane z modeli wymienionych niżej; autorstwo i licencje modeli — w linkach.

| Plik | Model | Licencja modelu | Rozmiar modelu | Głosy | UTMOS |
|---|---|---|---|---|---|
| piper_gosia / piper_darkman / piper_mc | obecne w grze — Piper ([rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices)) | MIT | 63 MB / głos | 3 | 3,2 |
| matcha_int8_female / _male | [Matcha-TTS-PL-Edge-v2](https://huggingface.co/machinekind/Matcha-TTS-PL-Edge-v2) | CC BY-SA 4.0 ([LICENSE](https://huggingface.co/machinekind/Matcha-TTS-PL-Edge-v2/blob/main/LICENSE), [ATTRIBUTION](https://huggingface.co/machinekind/Matcha-TTS-PL-Edge-v2/blob/main/ATTRIBUTION.md)) | ~25 MB (int8) | 2 + 18 stylów, barwa przesuwalna | 3,7 |
| supertonic3_F1 / _M1 | [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) | BigScience Open RAIL-M ([LICENSE](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE)) — ograniczenia użycia | 398 MB (≈140 MB wersja społeczności) | 10 | 3,8–4,3 |
| canora_model_quantized_zofia / _jakub | [Canora Polish](https://huggingface.co/empiriolabsai/canora-polish) (Kokoro-82M) | Apache-2.0 ([LICENSE](https://huggingface.co/empiriolabsai/canora-polish/blob/main/LICENSE)) | 115 MB (int8) | 2 | 3,7–3,9 (fp32) |

Uwagi: Supertonic czyta „Ishak” jak „Isiak” i czyta surowy tekst (bez fonetyki gry — „Cracovia” przez „c”); Canora wymaga przeniesienia G2P
z Pythona do przeglądarki i jest wolna; Matcha — CC BY-SA: uznanie autorstwa i ta sama licencja dla przerobionego modelu (kwantyzacja).
Odrzucone licencyjnie (NC / research / płatne): facebook/mms-tts-pol, lion-ai/wilga, gradium/phonon-40m-pl, cekal/hlas-1, shefowl/neutts-nano-polish, F5, XTTS.
Zasada gry bez zmian: każda osoba ma jeden własny głos (rozsuwanie barwy z DNA).
