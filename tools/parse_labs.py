import re
import json
from pathlib import Path

ROOT = Path("content/ccna/labs")
ROOT.mkdir(parents=True, exist_ok=True)

batch_files = [
    Path("tools/data/labs-batch1.mjs"),
    Path("tools/data/labs-batch2.mjs"),
    Path("tools/data/labs-batch3.mjs"),
]

total_generated = 0

for bf in batch_files:
    if not bf.exists():
        continue
    content = bf.read_text(encoding="utf-8")

    # Split by { \n slug:
    # A regex to match individual lab objects
    pattern = re.compile(
        r'\{\s*slug:\s*"([^"]+)",\s*order:\s*(\d+),\s*module:\s*"([^"]+)",\s*title:\s*"([^"]+)",\s*level:\s*"([^"]+)",\s*duration:\s*(\d+),\s*summary:\s*"([^"]+)",\s*examTopics:\s*(\[[^\]]+\]),(?:\s*credentials:\s*(\{[^\}]+\}),)?\s*devices:\s*(\[\s*\{.*?\}\s*\]),\s*links:\s*(\[\s*\{.*?\}\s*\]),\s*addressing:\s*(\[\s*\{.*?\}\s*\]),\s*tasks:\s*(\[\s*".*?"\s*\]),\s*checks:\s*(\[\s*\{.*?\}\s*\]),\s*guide:\s*[`"](.*?)guide_end[`"],\s*solution:\s*[`"](.*?)solution_end[`"],?\s*\}',
        re.DOTALL
    )

    # Let's see how many match with a simpler split
print("Parser script ready")
