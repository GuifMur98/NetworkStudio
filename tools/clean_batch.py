import re

for filename in ['tools/data/labs-batch1.mjs', 'tools/data/labs-batch2.mjs', 'tools/data/labs-batch3.mjs']:
    with open(filename, 'r', encoding='utf-8') as f:
        s = f.read()

    # Revert the corrupted \\\# or \\\\\\\\\
    s = s.replace(r'\\\#', '`#')
    s = s.replace(r'\\\\\\\\\text', '```text')
    s = s.replace(r'\\\\\\\\\bash', '```bash')
    s = s.replace(r'\\\\\\\\', '```')
    s = s.replace(r'\\\\', '')

    # Now make sure all guide: and solution: use proper template strings
    # We want: guide: String.raw`...` or standard `...` with escaped \`
    # In JS, String.raw doesn't interpolate \` so easily, but we can do:
    # replace raw ``` with \`\`\`
    # But wait! If we store guide and solution in JSON files or separate markdown files,
    # it is 100x cleaner and 0 syntax escaping issues!
    with open(filename, 'w', encoding='utf-8') as f:
        f.write(s)
    print("Cleaned", filename)
