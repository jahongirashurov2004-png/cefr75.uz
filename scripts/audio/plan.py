#!/usr/bin/env python3
"""Groups the audio lines of a listening content file by voice.
Prints one prompt per voice (lines joined with 2.5s breaks) and writes plan.json mapping lines to pieces."""
import json, sys
src, out = sys.argv[1], sys.argv[2]
skip = set(sys.argv[3].split(",")) if len(sys.argv) > 3 else set()   # lines already generated, e.g. "Question one."
data = json.load(open(src))
batches = {}            # voice -> [text,...]
plan = []               # per group: list of (voice, index)
for g in data["groups"]:
    seq = []
    for voice, text in g["audio"]:
        key = f"{voice}|{text}"
        lines = batches.setdefault(voice, [])
        if text not in lines:
            lines.append(text)
        seq.append([voice, lines.index(text) + 1])
    plan.append({"slug": g["slug"], "part": g["exam_part"], "seq": seq})
json.dump({"batches": batches, "plan": plan}, open(out, "w"), ensure_ascii=False, indent=1)
total = 0
for v, lines in batches.items():
    prompt = ' <break time="2.5s" /> '.join(lines)
    total += len(prompt)
    print(f"{v}: {len(lines)} lines, {len(prompt)} chars")
print("TOTAL chars:", total, "≈ credits (flash 0.5/char):", round(total * 0.5))
