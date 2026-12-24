#!/bin/bash
# Render soundtracku: kompozytor.py (MIDI) → FluidSynth + FluidR3_GM (MIT) → głośność −16 LUFS → MP3 64 kb/s (lame).
#   bash scripts/generatory/muzyka/buduj.sh [katalog_wyjscia=muzyka-pliki] [katalog_midi]
# Wymaga: apt fluidsynth fluid-soundfont-gm ffmpeg, python3 + mido. Pod flock i nice (nie zjada CPU testów).
set -euo pipefail
TU="$(cd "$(dirname "$0")" && pwd)"; GRA="$(cd "$TU/../../.." && pwd)"
WY="${1:-$GRA/muzyka-pliki}"; MID="${2:-$(mktemp -d)}"; SF=/usr/share/sounds/sf2/FluidR3_GM.sf2
mkdir -p "$WY" "$MID"
exec 9>"$MID/.blokada"; flock 9
python3 "$TU/kompozytor.py" "$MID"
python3 "$TU/pilot_menu.py" "$MID" >/dev/null; python3 "$TU/pilot_mecz_trofeum.py" "$MID" >/dev/null
cp "$MID/motyw_menu.mid" "$MID/menu-glowne.mid"; cp "$MID/motyw_przed_meczem.mid" "$MID/przed-meczem.mid"; cp "$MID/motyw_trofeum.mid" "$MID/puchar-ceremonia.mid"
for m in "$MID"/*.mid; do
  id="$(basename "$m" .mid)"; case "$id" in motyw_*) continue;; esac
  [ -s "$WY/$id.mp3" ] && [ -z "${PRZEBUDUJ:-}" ] && continue
  nice -n 15 fluidsynth -ni -q -g 0.6 -r 44100 -R 1 -C 1 -F "$MID/$id.wav" "$SF" "$m" >/dev/null 2>&1
  # głośność: pomiar EBU R128 (integrated), wzmocnienie do −16 LUFS i limiter −1 dBFS (jednoprzebiegowy loudnorm zostawiał −33…−18)
  I=$(nice -n 15 ffmpeg -hide_banner -nostats -i "$MID/$id.wav" -af ebur128 -f null - 2>&1 | grep -A1 "Integrated loudness" | grep -o "I: *[-0-9.]*" | grep -o "[-0-9.]*$")
  G=$(python3 -c "print(round(-16 - float('$I'), 2))")
  nice -n 15 ffmpeg -loglevel error -y -i "$MID/$id.wav" -af "areverse,silenceremove=start_periods=1:start_silence=0.6:start_threshold=-55dB,areverse,volume=${G}dB,alimiter=limit=0.89:level=false" -ar 44100 -codec:a libmp3lame -b:a 64k "$WY/$id.mp3"
  rm -f "$MID/$id.wav"; echo "$id"
done
cp "$MID/lista.json" "$WY/lista.json"
echo "gotowe: $(ls "$WY"/*.mp3 | wc -l) plików, $(du -sh "$WY" | cut -f1)"
