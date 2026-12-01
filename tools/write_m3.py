import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lessons_m3 import LESSONS_M3

out_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "content", "ccna", "modules", "m03-conectividad-ip")
os.makedirs(out_dir, exist_ok=True)

print(f"Found {len(LESSONS_M3)} lessons in LESSONS_M3")
for l in LESSONS_M3:
    p = os.path.join(out_dir, l["filename"])
    with open(p, "w", encoding="utf-8") as f:
        f.write(l["content"].strip() + "\n")
    print(f"Wrote {l['filename']}")
