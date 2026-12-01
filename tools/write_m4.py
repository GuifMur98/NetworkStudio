import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lessons_m4 import LESSONS_M4

out_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "content", "ccna", "modules", "m04-servicios-ip")
os.makedirs(out_dir, exist_ok=True)

print(f"Found {len(LESSONS_M4)} lessons in LESSONS_M4")
for l in LESSONS_M4:
    p = os.path.join(out_dir, l["filename"])
    with open(p, "w", encoding="utf-8") as f:
        f.write(l["content"].strip() + "\n")
    print(f"Wrote {l['filename']}")
