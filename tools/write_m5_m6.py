import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lessons_m5_m6 import LESSONS_M5, LESSONS_M6

base_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "content", "ccna", "modules")

# M5
m5_dir = os.path.join(base_dir, "m05-seguridad")
os.makedirs(m5_dir, exist_ok=True)
print(f"Writing {len(LESSONS_M5)} lessons to m05-seguridad...")
for l in LESSONS_M5:
    p = os.path.join(m5_dir, l["filename"])
    with open(p, "w", encoding="utf-8") as f:
        f.write(l["content"].strip() + "\n")
    print(f"  Wrote {l['filename']}")

# M6
m6_dir = os.path.join(base_dir, "m06-automatizacion")
os.makedirs(m6_dir, exist_ok=True)
print(f"Writing {len(LESSONS_M6)} lessons to m06-automatizacion...")
for l in LESSONS_M6:
    p = os.path.join(m6_dir, l["filename"])
    with open(p, "w", encoding="utf-8") as f:
        f.write(l["content"].strip() + "\n")
    print(f"  Wrote {l['filename']}")
