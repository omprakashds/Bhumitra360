"""Pack the reviewed action artifact into local-only search files."""
import gzip
import json
import re
import sys
from pathlib import Path

root = Path(sys.argv[1])
target = Path('docs/data')
target.mkdir(exist_ok=True)

def pack(name, data):
    raw = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode()
    (target / (name+'.bin')).write_bytes(gzip.compress(raw, mtime=0))

villages = []
for path in sorted(root.glob('lgd-*.json')):
    d, circles = json.loads(path.read_text())
    for s, rows in circles.items():
        for name, code, native, status in rows:
            assert code.isdecimal()
            villages.append([d,s,name,code])
assert len(villages) == 48927
print('Village entries',len(villages))
pack('villages',villages)

cases = [{} for _ in range(10)]
for year in [2024,2025,2026]:
    for key, date in json.loads((root / f'hc-{year}.json').read_text()):
        assert re.fullmatch(r'BRHC01[0-9]{10}', key) and date.startswith(str(year))
        dates = cases[int(key[-5])].setdefault(key[6:], [])
        if date not in dates:
            dates.append(date)
for i, group in enumerate(cases):
    pack('case-'+str(i),group)
print('CNRs',sum(map(len,cases)), 'date pairs',sum(len(x) for group in cases for x in group.values()))
