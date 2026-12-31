"""Pack reviewed RoR selector exports without joining across administrative boundaries."""
import gzip
import json
import re
import sys
from pathlib import Path

if len(sys.argv) < 2:
    raise SystemExit("Supply one or more mauja.json exports")
groups = {}
for source in sys.argv[1:]:
    for d, division, circle, entries in json.loads(Path(source).read_text(encoding='utf-8')):
        key = (d, division, circle)
        if not all(isinstance(x, str) and x.strip() for x in key) or not entries:
            raise ValueError(f"Empty RoR location {key}")
        # Some source cells contain only question marks. Never invent a mauja name.
        entries = [[name, number] for name, number in entries if any(c.isalpha() for c in name)]
        if not entries:
            continue
        for name, number in entries:
            if not name.strip() or not re.fullmatch(r'[0-9०-९]+(?:[/.-][0-9०-९]+)?', number):
                raise ValueError(f"Invalid RoR entry in {key}")
        if key in groups and entries != groups[key]:
            raise ValueError(f"Conflicting exports for {key}")
        groups[key] = entries

if not groups:
    raise ValueError("No revenue entries")
rows = [[*key, groups[key]] for key in sorted(groups)]
print(len({x[0] for x in groups}), 'districts,', len({x[:2] for x in groups}), 'subdivisions,',
      len(groups), 'circles,', sum(map(len, groups.values())), 'entries')
raw = json.dumps(rows, ensure_ascii=False, separators=(',', ':')).encode()
Path('docs/data/revenue.bin').write_bytes(gzip.compress(raw, mtime=0))
