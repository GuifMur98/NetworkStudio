import os

for root, dirs, files in os.walk("."):
    if "node_modules" in root or ".git" in root:
        continue
    for f in files:
        p = os.path.join(root, f)
        try:
            with open(p, "r", encoding="utf-8") as fp:
                lines = fp.readlines()
                if len(lines) >= 4:
                    line4 = lines[3] # 0-indexed line 4 is lines[3]
                    # Check position 53 or char 6
                    # print if it looks like json or config
                    if any(f.endswith(ext) for ext in [".json", ".js", ".mjs", ".ts", ".tsx", ".yaml", ".yml"]):
                        pass
        except Exception:
            pass
