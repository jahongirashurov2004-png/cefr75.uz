#!/usr/bin/env python3
"""Split an ElevenLabs recording at long pauses (written as <break time="2.5s" />).
Usage: split.py input.mp3 out_prefix expected_count
Writes out_prefix_01.wav ... and fails loudly if the number of pieces is not as expected."""
import re, subprocess, sys

src, prefix, expected = sys.argv[1], sys.argv[2], int(sys.argv[3])
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", "silencedetect=noise=-40dB:d=1.6", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src],
                           capture_output=True, text=True).stdout)
# speech segments = between silences (pad 0.12s so words are not clipped)
cuts, t = [], 0.0
for s, e in zip(starts, ends):
    if s - t > 0.2:
        cuts.append((max(0, t - 0.12), s + 0.12))
    t = e
if dur - t > 0.2:
    cuts.append((max(0, t - 0.12), dur))
if len(cuts) != expected:
    sys.exit(f"ERROR {src}: found {len(cuts)} pieces, expected {expected}: {[(round(a,2), round(b,2)) for a,b in cuts]}")
for i, (a, b) in enumerate(cuts, 1):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ss", f"{a:.3f}", "-to", f"{b:.3f}",
                    "-ar", "44100", "-ac", "1", f"{prefix}_{i:02d}.wav"], check=True)
print(f"OK {src}: {expected} pieces")
