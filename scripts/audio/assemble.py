#!/usr/bin/env python3
"""Assembles split lines into one recording per part, using plan.json (from plan.py).
Usage: assemble.py plan.json pieces_dir out_dir"""
import json, os, subprocess, sys
plan_file, pieces, out_dir = sys.argv[1:4]
plan = json.load(open(plan_file))["plan"]

def piece(voice, idx):
    if voice == "NAR":   # narrator lines 1-8 ("Question one…") were generated first, 9+ in a second batch
        return f"{pieces}/l1_q_{idx:02d}.wav" if idx <= 8 else f"{pieces}/NAR2_{idx - 8:02d}.wav"
    return f"{pieces}/{voice}_{idx:02d}.wav"

def silence(sec):
    path = f"{pieces}/sil_{sec:.2f}.wav"
    if not os.path.exists(path):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", f"{sec}", path], check=True)
    return path

os.makedirs(out_dir, exist_ok=True)
for g in plan:
    seq, parts, prev = g["seq"], [silence(0.6)], None
    for i, (voice, idx) in enumerate(seq):
        nxt = seq[i + 1][0] if i + 1 < len(seq) else None
        parts.append(piece(voice, idx))
        if voice == "NAR":
            parts.append(silence(0.7))                       # after "Question one." / "Speaker one."
        elif nxt == "NAR" or nxt is None:
            parts.append(silence(3.0 if g["part"] == "L1" else 2.0))   # time to answer
        else:
            parts.append(silence(0.35))                      # turn-taking in a dialogue
    lst = f"{pieces}/{g['part']}.txt"
    open(lst, "w").write("".join(f"file '{os.path.abspath(p)}'\n" for p in parts))
    out = f"{out_dir}/{g['part']}.mp3"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst,
                    "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "44100", "-ac", "1", "-b:a", "96k", out], check=True)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out],
                               capture_output=True, text=True).stdout)
    print(f"{g['part']}: {dur:.1f}s, {os.path.getsize(out)//1024} KB")
