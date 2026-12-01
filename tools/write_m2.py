import os
import sys

# Add tools to sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lessons_m2 import LESSONS_M2

out_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "content", "ccna", "modules", "m02-acceso-a-la-red")
os.makedirs(out_dir, exist_ok=True)

print(f"Found {len(LESSONS_M2)} lessons in LESSONS_M2")
for l in LESSONS_M2:
    p = os.path.join(out_dir, l["filename"])
    with open(p, "w", encoding="utf-8") as f:
        f.write(l["content"].strip() + "\n")
    print(f"Wrote {l['filename']}")
