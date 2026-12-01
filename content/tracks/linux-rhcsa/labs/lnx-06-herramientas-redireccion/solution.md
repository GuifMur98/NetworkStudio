```bash
find /etc -maxdepth 2 -type f 2>/dev/null | tee /tmp/etc_files.txt | wc -l
```
