import os
import json

base_dirs = [".", "content", "data", "app"]

for root, dirs, files in os.walk("."):
    if "node_modules" in root or ".next" in root or ".git" in root:
        continue
    for f in files:
        if f.endswith(".json"):
            p = os.path.join(root, f)
            try:
                with open(p, "r", encoding="utf-8") as fp:
                    json.load(fp)
            except Exception as e:
                print(f"ERROR in {p}: {e}")
