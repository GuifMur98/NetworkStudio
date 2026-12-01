import os
import re

for root, dirs, files in os.walk("."):
    if "node_modules" in root or ".next" in root:
        continue
    for f in files:
        if f.endswith(".tsx"):
            p = os.path.join(root, f)
            with open(p, "r", encoding="utf-8") as fp:
                lines = fp.readlines()
            for i, line in enumerate(lines):
                # Search for > that is not a tag closing or arrow or inside quotes
                # E.g. > followed by = or space or number outside quotes
                if re.search(r'>\s*=\s*\d+', line) and not re.search(r'["\'].*>.*["\']', line):
                    print(f"{p}:{i+1}: {line.strip()}")
