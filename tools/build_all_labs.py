# -*- coding: utf-8 -*-
"""
Constructor maestro de los 26 Laboratorios CCNA para NetworkStudio
"""

import json
from pathlib import Path
from labs_spec_m1_m2 import LABS_M1_M2
from labs_spec_m3 import LABS_M3
from labs_spec_m4_m5_m6 import LABS_M4_M5_M6

ROOT = Path(__file__).resolve().parent.parent / "content" / "ccna" / "labs"
ROOT.mkdir(parents=True, exist_ok=True)

all_labs = LABS_M1_M2 + LABS_M3 + LABS_M4_M5_M6

print(f"[*] Construyendo {len(all_labs)} laboratorios CCNA...")

for lab in all_labs:
    slug = lab["slug"]
    lab_dir = ROOT / slug
    lab_dir.mkdir(parents=True, exist_ok=True)

    # 1. lab.json (sin guide ni solution como texto, solo referencias)
    meta = {k: v for k, v in lab.items() if k not in ("guide", "solution")}
    meta["guide"] = "guide.md"
    meta["solution"] = "solution.md"

    lab_json_path = lab_dir / "lab.json"
    with open(lab_json_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2, ensure_ascii=False)

    # 2. guide.md
    guide_path = lab_dir / "guide.md"
    with open(guide_path, "w", encoding="utf-8") as f:
        f.write(lab["guide"].strip() + "\n")

    # 3. solution.md
    solution_path = lab_dir / "solution.md"
    with open(solution_path, "w", encoding="utf-8") as f:
        f.write(lab["solution"].strip() + "\n")

    print(f"  [✓] Creado: {slug} (Orden {lab['order']})")

print(f"[+] Total de laboratorios generados: {len(all_labs)}")
