"""Reproduce the installable folder, with the same parser used by BhuMitra."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_STORED
import io
import sys

target = Path('docs/bhumitra-jamabandi.zip')
buf = io.BytesIO()
with ZipFile(buf, 'w', compression=ZIP_STORED) as z:
    for path in map(Path, ['extension/manifest.json','docs/jamabandi.js','extension/bridge.js']):
        info = ZipInfo(path.name, (2026, 12, 31, 0, 0, 0))
        info.external_attr = 0o644 << 16
        z.writestr(info, path.read_bytes())
if '--check' in sys.argv:
    if target.read_bytes()!=buf.getvalue():
        raise SystemExit('Rebuild the extension with python tools/pack-jamabandi.py')
else:
    target.write_bytes(buf.getvalue())
